/* VERONICA - tampilan dan kripto. Semua enkripsi dan dekripsi terjadi di file ini, di browser. */
'use strict';

const API_URL = 'https://script.google.com/macros/s/AKfycbxXorQBIdNtBFaaKUvmRwqjcGEGRU1eHHnQz2pLd0p2WQHc2_V7kaIFMapZBlrc3CVQhQ/exec';

const ITERASI = 600000;
const ITERASI_MAKS = 5000000;
const PANJANG_MASTER_MIN = 8;

/* ===== Kripto (Web Crypto bawaan browser) ===== */

const teksKeByte = (teks) => new TextEncoder().encode(teks);

function keBase64(data) {
  let biner = '';
  for (const b of new Uint8Array(data)) biner += String.fromCharCode(b);
  return btoa(biner);
}

function dariBase64(teks) {
  return Uint8Array.from(atob(teks), (c) => c.charCodeAt(0));
}

function buatSalt() {
  return keBase64(crypto.getRandomValues(new Uint8Array(16)));
}

/**
 * Master password -> PBKDF2 -> HKDF -> dua kunci yang tidak bisa diturunkan satu dari yang lain.
 * Teks 'veronica/...' ikut menentukan kunci. Setelah ada data asli, jangan pernah diubah.
 * kunciEnkripsi tidak bisa diekspor dan tidak pernah dikirim. kunciLogin (base64) dikirim ke server.
 */
async function turunkanKunci(master, saltBase64, iterasi) {
  // Server yang diretas bisa mengirim iterasi kecil agar password mudah ditebak. Tolak.
  if (!Number.isInteger(iterasi) || iterasi < ITERASI || iterasi > ITERASI_MAKS) {
    throw new Error('Pengaturan keamanan dari server tidak wajar. Proses masuk dibatalkan.');
  }
  const salt = dariBase64(saltBase64);
  if (salt.length !== 16) {
    throw new Error('Pengaturan keamanan dari server tidak wajar. Proses masuk dibatalkan.');
  }
  // NFKC: huruf yang sama dari keyboard HP dan laptop menghasilkan byte yang sama.
  const bahan = await crypto.subtle.importKey('raw', teksKeByte(master.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const induk = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iterasi }, bahan, 256);
  const hkdf = await crypto.subtle.importKey('raw', induk, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const param = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: teksKeByte(info) });

  const kunciEnkripsi = await crypto.subtle.deriveKey(
    param('veronica/enkripsi/v1'), hkdf, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const kunciLogin = keBase64(await crypto.subtle.deriveBits(param('veronica/login/v1'), hkdf, 256));
  return { kunciEnkripsi, kunciLogin };
}

/** Mengenkripsi satu item utuh. IV selalu baru. */
async function enkripsi(kunci, isi) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kunci, teksKeByte(JSON.stringify(isi)));
  return { iv: keBase64(iv), data: keBase64(data) };
}

/** Gagal (melempar error) kalau kuncinya salah atau datanya diubah orang. */
async function dekripsi(kunci, { iv, data }) {
  const byte = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dariBase64(iv) }, kunci, dariBase64(data));
  return JSON.parse(new TextDecoder().decode(byte));
}

/* ===== Cadangan ===== */

const FORMAT_CADANGAN = 'veronica-cadangan';

/** File berdiri sendiri: cukup master password saat ekspor untuk membukanya, tanpa server. */
async function buatCadangan({ kunciEnkripsi, salt, iterasi }, daftarIsi) {
  const paket = await enkripsi(kunciEnkripsi, daftarIsi);
  return JSON.stringify({ format: FORMAT_CADANGAN, versi: 1, dibuat: new Date().toISOString(), salt, iterasi, ...paket });
}

async function bukaCadangan(teks, master) {
  let file;
  try {
    file = JSON.parse(teks);
  } catch { /* ditangani di bawah */ }
  if (!file || file.format !== FORMAT_CADANGAN || file.versi !== 1 ||
      ![file.salt, file.iv, file.data].every((v) => typeof v === 'string')) {
    throw new Error('File ini bukan cadangan VERONICA.');
  }
  const { kunciEnkripsi } = await turunkanKunci(master, file.salt, file.iterasi);
  let isi;
  try {
    isi = await dekripsi(kunciEnkripsi, file);
  } catch {
    throw new Error('Cadangan tidak bisa dibuka. Pakai master password yang berlaku saat cadangan dibuat.');
  }
  return isi.map(rapikan);
}

/** Item cadangan yang belum ada di brankas. Yang isinya sama persis dilewati. */
function itemBelumAda(cadangan, punya) {
  const ada = new Set(punya.map((i) => JSON.stringify(rapikan(i))));
  return cadangan.filter((i) => {
    const sidik = JSON.stringify(rapikan(i));
    if (ada.has(sidik)) return false;
    ada.add(sidik);
    return true;
  });
}

/* ===== Password: generator dan kekuatan ===== */

const HURUF = {
  kecil: 'abcdefghijkmnopqrstuvwxyz', // tanpa l, I, O, 0, 1 yang mudah tertukar
  besar: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  angka: '23456789',
  simbol: '!@#$%&*-_=+?',
};

/** Bilangan acak 0..batas-1 tanpa bias modulo. */
function acak(batas) {
  const maks = Math.floor(2 ** 32 / batas) * batas;
  const wadah = new Uint32Array(1);
  do crypto.getRandomValues(wadah); while (wadah[0] >= maks);
  return wadah[0] % batas;
}

/** jenis: daftar kunci HURUF. Setiap jenis yang dipilih pasti muncul. */
function buatPassword(panjang, jenis) {
  if (!jenis.length) throw new Error('Pilih minimal satu jenis karakter.');
  const semua = jenis.map((j) => HURUF[j]).join('');
  const hasil = jenis.map((j) => HURUF[j][acak(HURUF[j].length)]);
  while (hasil.length < panjang) hasil.push(semua[acak(semua.length)]);
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = acak(i + 1);
    [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
  }
  return hasil.join('');
}

const KATA_UMUM = /password|rahasia|bismillah|indonesia|qwerty|asdfgh|sayang|admin|bogor|12345678|123456|1234|abc|pmi|19\d\d|20\d\d/g;

/** Perkiraan kasar, bukan jaminan. skor 0 (kosong) sampai 4. */
function kekuatan(password) {
  if (!password) return { skor: 0, label: '' };
  let ragam = 0;
  if (/[a-z]/.test(password)) ragam += 26;
  if (/[A-Z]/.test(password)) ragam += 26;
  if (/\d/.test(password)) ragam += 10;
  if (/[^A-Za-z\d]/.test(password)) ragam += 30;
  // Kata umum dihitung sebagai satu karakter, huruf berulang atau berurutan hampir tidak dihitung.
  const inti = [...password.toLowerCase().replace(KATA_UMUM, '\u0000')];
  let panjang = 0;
  inti.forEach((c, i) => {
    const jarak = i ? Math.abs(c.codePointAt(0) - inti[i - 1].codePointAt(0)) : 9;
    panjang += jarak <= 1 ? 0.25 : 1;
  });
  const bit = panjang * Math.log2(ragam);
  const skor = bit < 40 ? 1 : bit < 60 ? 2 : bit < 80 ? 3 : 4;
  return { skor, label: ['', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'][skor] };
}

/* ===== Item ===== */

const JENIS = {
  login: { nama: 'Login', isian: ['username', 'password', 'url'], label: { username: 'Username', password: 'Password' } },
  portfolio: { nama: 'Portfolio', isian: ['username', 'url'], label: { username: 'Peran atau klien', password: 'Password', catatan: 'Deskripsi' } },
  kartu: { nama: 'Kartu', isian: ['username', 'password'], label: { username: 'Nomor kartu', password: 'PIN' } },
  catatan: { nama: 'Catatan', isian: [], label: { username: 'Username', password: 'Password' } },
};

const TAMBAHAN = ['tahun', 'teknologi', 'robot', 'gambar']; // gambar: isi file base64, robot: '1' sampai '8'

/** Memastikan bentuk data, untuk berjaga kalau ada item dari versi lain. Jenis yang tidak dikenal, termasuk Wi-Fi dari versi 1.0, menjadi Login. */
function rapikan(isi) {
  const teks = (v) => (typeof v === 'string' ? v : '');
  return {
    judul: teks(isi.judul), jenis: Object.hasOwn(JENIS, isi.jenis) ? isi.jenis : 'login',
    username: teks(isi.username), password: teks(isi.password), url: teks(isi.url),
    catatan: teks(isi.catatan), favorit: isi.favorit === true,
    // Khusus portfolio; ditulis hanya kalau berisi, supaya item lain bentuknya tetap
    ...Object.fromEntries(TAMBAHAN.filter((b) => teks(isi[b])).map((b) => [b, isi[b]])),
  };
}

/** Pencarian di browser. Password sengaja tidak ikut dicari. */
function saringItem(daftar, { cari = '', jenis = '', favorit = false }) {
  const kata = cari.toLowerCase().split(/\s+/).filter(Boolean);
  return daftar
    .filter(({ isi }) => {
      // Assignments (login) juga memuat portfolio, karena di sanalah portfolio diisi
      if (jenis && isi.jenis !== jenis && !(jenis === 'login' && isi.jenis === 'portfolio')) return false;
      if (favorit && !isi.favorit) return false;
      const teks = [isi.judul, isi.username, isi.url, isi.catatan, isi.tahun, isi.teknologi].join('\n').toLowerCase();
      return kata.every((k) => teks.includes(k));
    })
    .sort((a, b) => Number(b.isi.favorit) - Number(a.isi.favorit) || a.isi.judul.localeCompare(b.isi.judul, 'id'));
}

/** Alamat http/https yang aman dijadikan tautan, atau null. */
function urlAman(teks) {
  let t = teks.trim();
  if (!t) return null;
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(t)) {
    // Alamat IP dan nama tanpa titik biasanya server internal yang belum memakai https.
    const internal = /^(\d{1,3}(\.\d{1,3}){3}|[a-z\d-]+)(:\d+)?(\/|$)/i.test(t);
    t = (internal ? 'http://' : 'https://') + t;
  }
  try {
    const u = new URL(t);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/* ===== Kunci otomatis ===== */

const DIAM_MAKS = 5 * 60 * 1000;

/** Sisa waktu (ms) sebelum brankas harus dikunci. Nol atau kurang berarti kunci sekarang. */
function sisaBuka({ kini, aktifTerakhir, sembunyiSejak, batasSembunyi }) {
  const diam = aktifTerakhir + DIAM_MAKS - kini;
  return sembunyiSejak === null ? diam : Math.min(diam, sembunyiSejak + batasSembunyi - kini);
}

/* ===== Komunikasi dengan server ===== */

async function kirim(fn, args = [], token = '') {
  if (API_URL.startsWith('GANTI')) throw new Error('API_URL di app.js belum diisi.');
  let respons;
  try {
    // text/plain supaya tidak ada preflight CORS. Cookie Google tidak perlu ikut.
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn, token, args }),
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    respons = await r.json();
  } catch {
    const err = new Error('Tidak bisa menghubungi server. Periksa koneksi internet, lalu coba lagi.');
    err.kode = 'JARINGAN';
    throw err;
  }
  if (!respons.ok) {
    const err = new Error(respons.error || 'Terjadi kesalahan di server.');
    err.kode = respons.kode;
    throw err;
  }
  return respons.data;
}

/** Mengembalikan sesi yang hanya boleh disimpan di memori. */
async function masuk(username, master) {
  const { salt, iterasi } = await kirim('prelogin', [username]);
  const { kunciEnkripsi, kunciLogin } = await turunkanKunci(master, salt, iterasi);
  const { token } = await kirim('login', [username, kunciLogin]);
  return { username, token, kunciEnkripsi, salt, iterasi };
}

async function daftarkan(username, master) {
  const salt = buatSalt();
  const { kunciEnkripsi, kunciLogin } = await turunkanKunci(master, salt, ITERASI);
  await kirim('daftar', [username, salt, ITERASI, kunciLogin]);
  const { token } = await kirim('login', [username, kunciLogin]);
  return { username, token, kunciEnkripsi, salt, iterasi: ITERASI };
}

/**
 * Menyiapkan argumen gantiMaster dari item mentah server. Setiap hasil dibuka lagi dan dibandingkan
 * sebelum dikirim. Item yang memang sudah rusak dibawa apa adanya.
 */
async function siapkanGantiMaster(sesi, masterLama, masterBaru, mentah) {
  const lama = await turunkanKunci(masterLama, sesi.salt, sesi.iterasi);
  const salt = buatSalt();
  const baru = await turunkanKunci(masterBaru, salt, ITERASI);
  const items = await Promise.all(mentah.map(async ({ id, iv, data }) => {
    let isi;
    try {
      isi = await dekripsi(sesi.kunciEnkripsi, { iv, data });
    } catch {
      return { id, ivLama: iv, iv, data };
    }
    const paket = await enkripsi(baru.kunciEnkripsi, isi);
    if (JSON.stringify(await dekripsi(baru.kunciEnkripsi, paket)) !== JSON.stringify(isi)) {
      throw new Error('Enkripsi ulang gagal diperiksa. Tidak ada yang diubah.');
    }
    return { id, ivLama: iv, ...paket };
  }));
  return {
    args: [salt, ITERASI, lama.kunciLogin, baru.kunciLogin, items],
    sesi: { username: sesi.username, kunciEnkripsi: baru.kunciEnkripsi, salt, iterasi: ITERASI },
  };
}

/** Mengembalikan pesan kesalahan, atau '' kalau master password layak dipakai. */
function periksaMaster(username, master, ulang) {
  if ([...master].length < PANJANG_MASTER_MIN) return `Master password minimal ${PANJANG_MASTER_MIN} karakter.`;
  if (new Set(master).size < 5) return 'Master password terlalu mudah ditebak. Pakai karakter yang lebih beragam.';
  if (master.toLowerCase().includes(username.toLowerCase())) return 'Master password tidak boleh memuat username.';
  if (master !== ulang) return 'Kedua master password tidak sama.';
  return '';
}

/* ===== Tampilan ===== */

function mulaiTampilan() {
  const el = (id) => document.getElementById(id);

  // CSP lewat <meta> tidak bisa melarang halaman dibingkai situs lain, jadi dicegah di sini.
  if (window.top !== window.self) {
    document.body.textContent = 'VERONICA tidak bisa dibuka di dalam halaman lain.';
    return;
  }

  // Semua ini hanya hidup di memori dan dibuang saat brankas dikunci.
  let sesi = null; // { username, token, kunciEnkripsi, salt, iterasi }
  let contoh = null; // ciphertext kecil untuk memastikan kunci setelah masuk ulang masih sama
  let items = []; // { id, isi }
  let generasi = 0; // bertambah tiap kali dikunci, supaya hasil request lama diabaikan
  let halaman = '';
  let kunjungan = 0; // bertambah tiap pindah halaman, supaya hasil request lambat tidak menggeser halaman lain
  let versiItem = 0; // bertambah tiap item berubah dari sini
  let kunciKe = 0; // bertambah tiap master password diganti dari sini
  let sibuk = false; // sedang mengganti master password, jangan pindah halaman
  let dibuka = null; // item yang sedang diubah, null untuk item baru
  let isiAwal = ''; // untuk tahu apakah form sudah diubah
  let saring = { jenis: '', favorit: false };

  let aktifTerakhir = Date.now();
  let sembunyiSejak = null;

  /* --- Bantuan --- */

  function buat(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function ikon(nama) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ikon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', `#i-${nama}`);
    svg.append(use);
    return svg;
  }

  let waktuInfo;
  function info(teks) {
    clearTimeout(waktuInfo);
    el('info-umum').textContent = teks;
    waktuInfo = setTimeout(() => { el('info-umum').textContent = ''; }, 5000);
  }

  function tampilkan(nama) {
    halaman = nama;
    kunjungan++;
    for (const h of document.querySelectorAll('[data-halaman]')) h.hidden = h.dataset.halaman !== nama;
    el('bilah').hidden = !sesi;
    for (const p of document.querySelectorAll('[role="alert"]')) p.textContent = '';
    for (const i of document.querySelectorAll('[data-rahasia]')) {
      i.value = '';
      i.type = 'password';
    }
    for (const t of document.querySelectorAll('[data-lihat]')) t.textContent = 'Lihat';
    for (const k of document.querySelectorAll('[data-kekuatan]')) tampilkanKekuatan(k);
    window.scrollTo(0, 0);
    const fokus = document.querySelector(`[data-halaman="${nama}"] [data-fokus]`);
    if (fokus) fokus.focus();
  }

  function pasangForm(idForm, teksSibuk, kerja) {
    const form = el(idForm);
    const tombol = form.querySelector('[type="submit"]');
    const pesan = form.querySelector('[role="alert"]');
    const teksAsli = tombol.textContent;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (tombol.disabled) return;
      pesan.textContent = '';
      tombol.disabled = true;
      tombol.textContent = teksSibuk;
      const g = generasi;
      try {
        await kerja();
      } catch (err) {
        if (g === generasi) pesan.textContent = err.message;
      } finally {
        tombol.disabled = false;
        tombol.textContent = teksAsli;
      }
    });
  }

  function tampilkanKekuatan(wadah) {
    const { skor, label } = kekuatan(el(wadah.dataset.kekuatan).value);
    wadah.dataset.skor = skor;
    wadah.querySelector('span').textContent = label ? `Kekuatan: ${label}` : '';
  }

  /** Dialog ya/tidak. */
  // Jawaban diambil langsung dari tombol. Event 'close' bisa datang terlambat, bahkan setelah
  // dialog yang sama dibuka lagi, jadi hanya dipakai untuk penutupan oleh browser (Esc).
  const jawabDialog = new Map();
  function bukaDialog(d) {
    d.showModal();
    return new Promise((selesai) => { jawabDialog.set(d, selesai); });
  }
  function tutupDialog(d, hasil = false) {
    if (d.open) d.close();
    const selesai = jawabDialog.get(d);
    jawabDialog.delete(d);
    if (selesai) selesai(hasil);
  }
  for (const d of document.querySelectorAll('dialog')) {
    d.addEventListener('close', () => { if (!d.open) tutupDialog(d); });
  }

  function tanya(judul, teks, ya) {
    const d = el('dialog-tanya');
    el('tanya-judul').textContent = judul;
    el('tanya-teks').textContent = teks;
    el('tanya-ya').textContent = ya;
    return bukaDialog(d);
  }
  el('tanya-ya').addEventListener('click', () => tutupDialog(el('dialog-tanya'), true));
  el('tanya-tidak').addEventListener('click', () => tutupDialog(el('dialog-tanya')));

  /* --- Sesi --- */

  async function bukaSesi(baru) {
    sesi = baru;
    items = [];
    aktifTerakhir = Date.now();
    el('nama-user').textContent = sesi.username;
    contoh = await enkripsi(sesi.kunciEnkripsi, 'contoh');
    tampilkan('brankas');
    muatItem();
  }

  function kunci(pesan = '') {
    if (!sesi) return;
    const { token, username } = sesi;
    generasi++;
    sesi = null;
    contoh = null;
    items = [];
    dibuka = null;
    isiAwal = '';
    saring = { jenis: '', favorit: false };
    kabariKapal(true);
    for (const f of document.querySelectorAll('form')) f.reset();
    pakaiGambar('');
    el('lihat-gambar').width = 0;
    gambarPortfolio();
    for (const d of document.querySelectorAll('dialog[open]')) tutupDialog(d);
    el('cari').value = '';
    el('daftar-item').replaceChildren();
    tampilkanRincian(null);
    el('tautan-url').removeAttribute('href');
    bersihkanPengaturan();
    el('nama-user').textContent = '';
    el('tanya-teks').textContent = '';
    el('info-umum').textContent = '';
    el('info-kunci').textContent = '';
    tampilkan('masuk');
    el('masuk-username').value = username;
    el('masuk-master').focus();
    el('form-masuk').querySelector('[role="alert"]').textContent = pesan;
    kirim('logout', [], token).catch(() => {});
  }

  /** Sesi server habis 30 menit setelah login. Minta master password tanpa membuang isian form. */
  async function masukUlang() {
    const d = el('dialog-ulang');
    const g = generasi;
    el('ulang-master').value = '';
    const berhasil = await bukaDialog(d);
    if (g === generasi) el('ulang-master').value = '';
    if (berhasil) return;
    if (g === generasi) kunci();
    throw new Error('');
  }
  el('ulang-batal').addEventListener('click', () => tutupDialog(el('dialog-ulang')));

  /** Request yang butuh sesi. */
  async function panggil(fn, args = []) {
    const g = generasi;
    const k = kunciKe;
    const cek = (data) => {
      if (g !== generasi) throw new Error('');
      return data;
    };
    try {
      return cek(await kirim(fn, args, sesi.token));
    } catch (err) {
      if (err.kode !== 'SESI' || g !== generasi) throw err;
    }
    // Isinya terlanjur dienkripsi dengan kunci lama, jadi tidak boleh dikirim ulang.
    if (k !== kunciKe) throw new Error('Master password baru saja diganti. Ulangi sekali lagi.');
    await masukUlang();
    return cek(await kirim(fn, args, sesi.token));
  }

  pasangForm('form-ulang', 'Membuka…', async () => {
    const g = generasi;
    const baru = await masuk(sesi.username, el('ulang-master').value);
    if (g !== generasi) return;
    try {
      await dekripsi(baru.kunciEnkripsi, contoh);
    } catch {
      kunci('Master password sudah diganti di perangkat lain. Silakan masuk lagi.');
      return;
    }
    sesi = baru;
    tutupDialog(el('dialog-ulang'), true);
  });

  pasangForm('form-masuk', 'Membuka brankas…', async () => {
    const username = el('masuk-username').value.trim().toLowerCase();
    await bukaSesi(await masuk(username, el('masuk-master').value));
    el('form-masuk').reset();
  });

  pasangForm('form-daftar', 'Membuat brankas…', async () => {
    const username = el('daftar-username').value.trim().toLowerCase();
    const master = el('daftar-master').value;
    const salah = periksaMaster(username, master, el('daftar-ulang').value);
    if (salah) throw new Error(salah);
    await bukaSesi(await daftarkan(username, master));
    el('form-daftar').reset();
  });

  el('tombol-keluar').addEventListener('click', async () => {
    if (await bolehTinggalkan()) kunci();
  });

  /* --- Daftar item --- */

  /** Mengambil dan membuka semua item terbaru dari server. */
  async function ambilItem() {
    const g = generasi;
    const mentah = await panggil('daftarItem');
    const { kunciEnkripsi } = sesi;
    const hasil = await Promise.all(mentah.map(async (m) => {
      try {
        return { id: m.id, isi: rapikan(await dekripsi(kunciEnkripsi, m)) };
      } catch {
        return null;
      }
    }));
    if (g !== generasi) throw new Error('');
    const baik = hasil.filter(Boolean);
    return { mentah, baik, rusak: hasil.length - baik.length };
  }

  async function muatItem() {
    const g = generasi;
    const status = el('status-daftar');
    el('muat-lagi').hidden = true;
    status.textContent = 'Memuat isi brankas…';
    try {
      let versi;
      let hasil;
      do { // diulang kalau ada item yang disimpan selagi memuat
        versi = versiItem;
        hasil = await ambilItem();
      } while (versi !== versiItem);
      const { baik, rusak } = hasil;
      items = baik;
      gambarDaftar();
      el('rusak').textContent = rusak ? `${rusak} item tidak bisa dibuka karena datanya rusak atau berubah di spreadsheet.` : '';
    } catch (err) {
      if (g !== generasi) return;
      status.textContent = err.message;
      el('muat-lagi').hidden = false;
    }
  }
  el('muat-lagi').addEventListener('click', muatItem);

  function gambarDaftar() {
    const tampil = saringItem(items, { ...saring, cari: el('cari').value });
    el('daftar-item').replaceChildren(...tampil.map(barisItem));
    el('status-daftar').textContent = tampil.length ? `${tampil.length} item`
      : items.length ? 'Tidak ada item yang cocok. Ubah kata pencarian atau filternya.'
        : 'Brankas masih kosong. Pilih "Tambah item" untuk menyimpan password pertama Anda.';
    for (const t of document.querySelectorAll('[data-saring]')) {
      t.setAttribute('aria-pressed', String(!saring.favorit && t.dataset.saring === saring.jenis));
    }
    el('saring-favorit').setAttribute('aria-pressed', String(saring.favorit));
    for (const t of document.querySelectorAll('[data-saring]')) t.dataset.jumlah = saringItem(items, { jenis: t.dataset.saring }).length;
    el('saring-favorit').dataset.jumlah = saringItem(items, { favorit: true }).length;
    gambarPortfolio();
    el('jumlah-item').textContent = items.length;
    const lemah = items.filter(({ isi }) => isi.jenis === 'login' && isi.password && kekuatan(isi.password).skor < 2).length;
    el('jumlah-lemah').textContent = lemah;
    el('jumlah-lemah').parentElement.classList.toggle('ada', lemah > 0);
    tampilkanRincian(null);
  }

  /** Panel samping di layar lebar. Password dan nomor kartu tidak ditampilkan, hanya kekuatannya. */
  function tampilkanRincian(item) {
    const baris = [];
    const tambah = (nama, nilai) => { if (nilai) baris.push(buat('dt', '', nama), buat('dd', '', nilai)); };
    if (item) {
      const { isi } = item;
      const label = JENIS[isi.jenis].label;
      tambah('Jenis', JENIS[isi.jenis].nama);
      if (isi.jenis !== 'kartu') tambah(label.username, isi.username);
      if (isi.jenis === 'login' && isi.password) tambah('Kekuatan password', kekuatan(isi.password).label);
      tambah('Alamat situs', isi.url);
      tambah('Catatan', isi.catatan);
    }
    el('rincian').replaceChildren(...baris);
  }

  function barisItem(item) {
    const { isi } = item;
    const label = JENIS[isi.jenis].label;
    const li = buat('li', 'item');
    const buka = buat('button', 'item-buka');
    buka.type = 'button';
    const teks = buat('span', 'item-teks');
    const judul = buat('span', 'item-judul', isi.judul);
    if (isi.favorit) {
      judul.append(ikon('bintang'));
      judul.append(buat('span', 'sr', ' (favorit)'));
    }
    // Nomor kartu tidak ditampilkan di daftar.
    const kecil = (isi.jenis !== 'kartu' && isi.username) || isi.url || JENIS[isi.jenis].nama;
    teks.append(judul, buat('span', 'item-kecil', kecil));
    buka.append(ikon(isi.jenis), teks);
    buka.addEventListener('click', () => bukaForm(item));
    li.addEventListener('pointerenter', () => tampilkanRincian(item));
    li.addEventListener('focusin', () => tampilkanRincian(item));
    li.append(buka);

    const tombolSalin = (bidang, gambar) => {
      if (!isi[bidang]) return;
      const t = buat('button', 'tombol-ikon');
      t.type = 'button';
      t.title = `Salin ${label[bidang]}`;
      t.setAttribute('aria-label', `Salin ${label[bidang]} ${isi.judul}`);
      t.append(ikon(gambar));
      t.addEventListener('click', () => salin(isi[bidang], label[bidang], bidang === 'password'));
      li.append(t);
    };
    tombolSalin('username', 'orang');
    tombolSalin('password', 'kunci');
    return li;
  }

  /** Kapal 3D (kapal3d.js) berubah bentuk mengikuti menu. Hanya nama menu yang dikirim, bukan isi brankas. */
  function kabariKapal(diam = false) {
    const menu = saring.favorit ? 'favorit' : saring.jenis || 'semua';
    tutupPortfolio(true);
    document.querySelector('.ruang').dataset.menu = menu;
    document.dispatchEvent(new CustomEvent('veronica:menu', { detail: { menu, diam } }));
  }

  el('cari').addEventListener('input', gambarDaftar);
  for (const t of document.querySelectorAll('[data-saring]')) {
    t.addEventListener('click', () => {
      saring = { jenis: t.dataset.saring, favorit: false };
      t.scrollIntoView({ block: 'nearest', inline: 'center' }); // di HP menunya bisa digeser
      gambarDaftar();
      kabariKapal();
    });
  }
  el('saring-favorit').addEventListener('click', () => {
    saring = { jenis: '', favorit: !saring.favorit };
    gambarDaftar();
    kabariKapal();
  });

  /* --- Portfolio: judul di atas robot, dan panel isinya --- */

  let robotDibuka = 0; let urutanPortfolio = 0;
  const milikRobot = (n) => saringItem(items, { jenis: 'portfolio' }).filter(({ isi }) => (Number(isi.robot) || 1) === n);

  function gambarPortfolio() {
    for (const b of document.querySelectorAll('.robot')) {
      const punya = milikRobot(Number(b.dataset.robot));
      b.querySelector('b').textContent = punya.length ? punya[0].isi.judul + (punya.length > 1 ? ` +${punya.length - 1}` : '') : 'Soon';
      b.classList.toggle('berisi', punya.length > 0);
    }
    if (robotDibuka) isiPanelPortfolio();
  }

  /** Menggambar file base64 ke kanvas. Gambar tidak pernah menjadi alamat, jadi CSP tetap ketat. */
  async function gambarKe(kanvas, base64) {
    kanvas.hidden = true;
    kanvas.dataset.sidik = base64.length;
    if (!base64) return;
    try {
      const g = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]));
      if (kanvas.dataset.sidik !== String(base64.length) || !sesi) return;
      kanvas.width = g.width;
      kanvas.height = g.height;
      kanvas.getContext('2d').drawImage(g, 0, 0);
      g.close();
      kanvas.hidden = false;
    } catch { /* gambar rusak: panel tetap tampil tanpa gambar */ }
  }

  function isiPanelPortfolio() {
    const punya = milikRobot(robotDibuka);
    urutanPortfolio = punya.length ? urutanPortfolio % punya.length : 0;
    const isi = punya[urutanPortfolio]?.isi;
    const nama = document.querySelector(`.robot[data-robot="${robotDibuka}"] small`).textContent;
    el('isi-portfolio').classList.toggle('kosong', !isi);
    el('pf-robot').textContent = `${nama}, robot ${robotDibuka} dari 8`;
    el('pf-judul').textContent = isi ? isi.judul : 'Soon';
    const baris = [];
    for (const [k, v] of isi ? [['Tahun', isi.tahun], ['Peran atau klien', isi.username], ['Teknologi', isi.teknologi], ['Alamat', isi.url]] : []) {
      if (v) baris.push(buat('dt', '', k), buat('dd', '', v));
    }
    el('pf-data').replaceChildren(...baris);
    el('pf-catatan').textContent = isi ? isi.catatan : 'Belum ada portfolio di robot ini.';
    const url = isi && urlAman(isi.url);
    el('pf-buka').hidden = !url;
    if (url) el('pf-buka').href = url; else el('pf-buka').removeAttribute('href');
    el('pf-ubah').textContent = isi ? 'Ubah' : 'Isi portfolio';
    el('pf-geser').hidden = punya.length < 2;
    el('pf-nomor').textContent = `${urutanPortfolio + 1} dari ${punya.length}`;
    el('pf-gambar').setAttribute('aria-label', isi ? `Gambar ${isi.judul}` : '');
    gambarKe(el('pf-gambar'), isi?.gambar || '');
  }

  function tutupPortfolio(langsung = false) {
    if (!robotDibuka) return;
    const n = robotDibuka;
    robotDibuka = 0;
    el('isi-portfolio').hidden = true;
    for (const b of ['pf-judul', 'pf-catatan', 'pf-robot']) el(b).textContent = '';
    el('pf-data').replaceChildren();
    el('pf-buka').removeAttribute('href');
    el('pf-gambar').width = 0;
    document.dispatchEvent(new CustomEvent('veronica:pulang', { detail: { langsung } }));
    if (!langsung) document.querySelector(`.robot[data-robot="${n}"]`).focus({ focusVisible: false });
  }

  document.addEventListener('veronica:robot', ({ detail }) => {
    if (!sesi) return;
    robotDibuka = detail;
    urutanPortfolio = 0;
    isiPanelPortfolio();
    el('isi-portfolio').hidden = false;
    el('pf-judul').focus({ preventScroll: true });
  });
  el('pf-tutup').addEventListener('click', () => tutupPortfolio());
  el('isi-portfolio').addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupPortfolio(); });
  el('pf-lanjut').addEventListener('click', () => { urutanPortfolio++; isiPanelPortfolio(); });
  el('pf-ubah').addEventListener('click', () => bukaForm(milikRobot(robotDibuka)[urutanPortfolio] || null, robotDibuka));

  /* --- Form item --- */

  // Batas satu item di server 45.000 karakter setelah dienkripsi, jadi gambar dibuat paling besar sekian karakter base64
  const GAMBAR_MAKS = 25000;
  let gambarForm = '';

  /** Mengecilkan gambar sampai muat. Hasilnya base64 tanpa awalan. */
  async function kecilkanGambar(file) {
    let g;
    try { g = await createImageBitmap(file); } catch { throw new Error('File itu bukan gambar yang bisa dibaca. Pakai JPG, PNG, atau WebP.'); }
    const kanvas = document.createElement('canvas');
    for (const lebar of [960, 800, 640, 480, 360, 240]) {
      const f = Math.min(1, lebar / Math.max(g.width, g.height));
      kanvas.width = Math.max(1, Math.round(g.width * f));
      kanvas.height = Math.max(1, Math.round(g.height * f));
      const k = kanvas.getContext('2d');
      k.fillStyle = '#fff'; // bagian tembus pandang menjadi putih
      k.fillRect(0, 0, kanvas.width, kanvas.height);
      k.drawImage(g, 0, 0, kanvas.width, kanvas.height);
      for (const mutu of [0.82, 0.68, 0.52]) {
        const isi = kanvas.toDataURL('image/webp', mutu).split(',')[1];
        if (isi.length <= GAMBAR_MAKS) { g.close(); return isi; }
      }
    }
    throw new Error('Gambar tidak bisa dikecilkan. Coba gambar lain.');
  }
  function pakaiGambar(isi) {
    gambarForm = isi;
    el('hapus-gambar').hidden = !isi;
    return gambarKe(el('lihat-gambar'), isi);
  }
  const PETUNJUK_GAMBAR = el('info-gambar').textContent;
  el('item-gambar').addEventListener('change', async () => {
    const file = el('item-gambar').files[0];
    if (!file) return;
    const k = kunjungan;
    el('info-gambar').textContent = 'Mengecilkan gambar…';
    try {
      const isi = await kecilkanGambar(file);
      if (k !== kunjungan) return;
      await pakaiGambar(isi);
      el('info-gambar').textContent = `Siap disimpan, ${Math.round(isi.length * 0.75 / 1024)} KB.`;
    } catch (err) {
      if (k === kunjungan) el('info-gambar').textContent = err.message;
    }
    el('item-gambar').value = '';
  });
  el('hapus-gambar').addEventListener('click', () => { pakaiGambar(''); el('info-gambar').textContent = PETUNJUK_GAMBAR; });
  document.querySelectorAll('.robot').forEach((b) => {
    el('item-robot').append(new Option(`${b.dataset.robot}. ${b.querySelector('small').textContent}`, b.dataset.robot));
  });

  const BIDANG = ['judul', 'username', 'password', 'url', 'catatan'];

  function bacaForm() {
    const isi = { jenis: el('item-jenis').value, favorit: el('item-favorit').checked };
    for (const b of BIDANG) isi[b] = el(`item-${b}`).value;
    for (const b of ['judul', 'username', 'url']) isi[b] = isi[b].trim();
    if (isi.jenis === 'portfolio') Object.assign(isi, { tahun: el('item-tahun').value.trim(), teknologi: el('item-teknologi').value.trim(), robot: el('item-robot').value, gambar: gambarForm });
    return isi;
  }

  const kotor = () => halaman === 'item' && isiAwal !== JSON.stringify(bacaForm());

  async function bolehTinggalkan() {
    if (!kotor()) return true;
    return tanya('Buang perubahan?', 'Perubahan di item ini belum disimpan.', 'Buang');
  }

  function aturBidang() {
    const jenis = JENIS[el('item-jenis').value];
    for (const b of ['username', 'password', 'url']) {
      // Bidang yang masih berisi tetap terlihat, supaya tidak ada data tersimpan diam-diam.
      el(`baris-${b}`).hidden = !jenis.isian.includes(b) && !el(`item-${b}`).value;
    }
    el('label-username').textContent = jenis.label.username;
    el('label-password').textContent = jenis.label.password;
    el('label-catatan').textContent = jenis.label.catatan || 'Catatan';
    const portfolio = el('item-jenis').value === 'portfolio';
    el('baris-portfolio').hidden = !portfolio;
    el('item-tahun').disabled = !portfolio; // tahun yang salah tidak menahan jenis lain
  }

  function aturTautan() {
    const url = urlAman(el('item-url').value);
    el('tautan-url').hidden = !url;
    if (url) el('tautan-url').href = url;
    else el('tautan-url').removeAttribute('href');
  }

  /** Robot pertama yang belum berisi, atau robot 1 kalau semua sudah terisi. */
  const robotKosong = () => [1, 2, 3, 4, 5, 6, 7, 8].find((n) => !milikRobot(n).length) || 1;

  function bukaForm(item, robot = 0) {
    history.pushState({ sub: true }, '');
    el('form-item').reset();
    tampilkan('item');
    dibuka = item;
    const isi = item ? item.isi : { judul: '', jenis: robot || saring.jenis === 'login' ? 'portfolio' : saring.jenis || 'login', username: '', password: '', url: '', catatan: '', favorit: false };
    el('judul-form').textContent = item ? 'Ubah item' : 'Tambah item';
    el('hapus-item').hidden = !item;
    el('item-jenis').value = isi.jenis;
    el('item-favorit').checked = isi.favorit;
    for (const b of BIDANG) el(`item-${b}`).value = isi[b];
    el('item-tahun').value = isi.tahun || '';
    el('item-teknologi').value = isi.teknologi || '';
    el('item-robot').value = isi.robot || robot || robotKosong();
    el('info-gambar').textContent = PETUNJUK_GAMBAR;
    pakaiGambar(isi.gambar || '');
    el('generator').open = false;
    el('gen-pesan').textContent = '';
    aturBidang();
    aturTautan();
    tampilkanKekuatan(document.querySelector('[data-kekuatan="item-password"]'));
    isiAwal = JSON.stringify(bacaForm());
    if (!item) el('item-judul').focus();
  }

  function keDaftar() {
    dibuka = null;
    tutupDialog(el('dialog-tanya'));
    el('form-item').reset();
    pakaiGambar('');
    tampilkan('brankas');
    gambarDaftar();
  }

  /** Kembali lewat riwayat browser, supaya tombol kembali di HP berperilaku sama. */
  function kembali() {
    isiAwal = JSON.stringify(bacaForm()); // sudah disetujui atau disimpan
    history.back();
  }

  window.addEventListener('popstate', async () => {
    if (!sesi || (halaman !== 'item' && halaman !== 'pengaturan')) return;
    if (sibuk) {
      history.pushState({ sub: true }, '');
      return;
    }
    if (kotor()) {
      history.pushState({ sub: true }, '');
      if (el('dialog-tanya').open || !(await bolehTinggalkan()) || !sesi) return;
      kembali();
      return;
    }
    keDaftar();
  });
  window.addEventListener('beforeunload', (e) => { if (sesi && kotor()) e.preventDefault(); });

  el('tambah-item').addEventListener('click', () => bukaForm(null));
  for (const t of document.querySelectorAll('[data-kembali]')) {
    t.addEventListener('click', async () => { if (await bolehTinggalkan() && sesi) kembali(); });
  }
  el('item-jenis').addEventListener('change', aturBidang);
  el('item-url').addEventListener('input', aturTautan);

  pasangForm('form-item', 'Menyimpan…', async () => {
    const isi = rapikan(bacaForm());
    if (!isi.judul) throw new Error('Judul belum diisi.');
    const lama = dibuka;
    const paket = await enkripsi(sesi.kunciEnkripsi, isi);
    if (lama) paket.id = lama.id;
    await prosesItem('disimpan', async () => {
      const { id } = await panggil('simpanItem', [paket]);
      items = items.filter((i) => i.id !== id).concat({ id, isi });
    });
  });

  /** Menjalankan perubahan item. Form dibekukan supaya ketikan baru tidak hilang saat form ditutup. */
  async function prosesItem(kata, kerja) {
    const g = generasi;
    const k = kunjungan;
    const form = el('form-item');
    form.inert = true;
    try {
      await kerja();
      versiItem++;
      info(`Item berhasil ${kata}.`);
      gambarDaftar();
      if (k === kunjungan) kembali();
    } catch (err) {
      if (g === generasi && k !== kunjungan) info(`Item gagal ${kata}. ${err.message}`);
      throw err;
    } finally {
      form.inert = false;
    }
  }

  el('hapus-item').addEventListener('click', async () => {
    const item = dibuka;
    const tombol = el('hapus-item');
    if (!(await tanya('Hapus item?', `"${item.isi.judul}" akan dihapus dari brankas Anda.`, 'Hapus')) || !sesi) return;
    const g = generasi;
    const k = kunjungan;
    tombol.disabled = true;
    try {
      await prosesItem('dihapus', async () => {
        await panggil('hapusItem', [item.id]);
        items = items.filter((i) => i.id !== item.id);
      });
    } catch (err) {
      if (g === generasi && k === kunjungan) el('form-item').querySelector('[role="alert"]').textContent = err.message;
    } finally {
      tombol.disabled = false;
    }
  });

  /* --- Generator --- */

  el('gen-panjang').addEventListener('input', () => { el('gen-nilai').textContent = el('gen-panjang').value; });
  el('gen-buat').addEventListener('click', () => {
    const jenis = Object.keys(HURUF).filter((j) => el(`gen-${j}`).checked);
    el('gen-pesan').textContent = '';
    try {
      const input = el('item-password');
      input.value = buatPassword(Number(el('gen-panjang').value), jenis);
      input.type = 'text';
      document.querySelector('[data-lihat="item-password"]').textContent = 'Tutup';
      input.dispatchEvent(new Event('input'));
    } catch (err) {
      el('gen-pesan').textContent = err.message;
    }
  });

  /* --- Clipboard --- */

  const CLIPBOARD_DETIK = 30;
  let kosongkanPada = null;

  async function salin(teks, label, rahasia) {
    try {
      await navigator.clipboard.writeText(teks);
    } catch {
      info('Browser menolak akses clipboard. Buka item, tekan Lihat, lalu salin manual.');
      return;
    }
    // Salinan baru menimpa password sebelumnya, jadi hitungan lama tidak diperlukan lagi.
    kosongkanPada = rahasia ? Date.now() + CLIPBOARD_DETIK * 1000 : null;
    el('info-clipboard').textContent = '';
    if (rahasia) urusClipboard();
    info(`${label} disalin.`);
  }

  async function urusClipboard() {
    if (kosongkanPada === null) return;
    const target = kosongkanPada;
    const sisa = Math.ceil((target - Date.now()) / 1000);
    if (sisa > 0) {
      el('info-clipboard').textContent = `Clipboard dikosongkan dalam ${sisa} detik`;
      return;
    }
    try {
      await navigator.clipboard.writeText('');
      if (kosongkanPada !== target) return;
      kosongkanPada = null;
      el('info-clipboard').textContent = '';
      info('Clipboard sudah dikosongkan.');
    } catch {
      // Browser hanya mengizinkan saat halaman ini aktif. Dicoba lagi tiap detik dan saat kembali ke sini.
      el('info-clipboard').textContent = 'Klik halaman ini untuk mengosongkan clipboard';
    }
  }
  window.addEventListener('focus', urusClipboard);

  for (const t of document.querySelectorAll('[data-salin]')) {
    t.addEventListener('click', () => {
      const bidang = t.dataset.salin;
      const nilai = el(`item-${bidang}`).value;
      if (nilai) salin(nilai, JENIS[el('item-jenis').value].label[bidang], bidang === 'password');
    });
  }

  /* --- Kunci otomatis --- */

  const KUNCI_SETELAN = 'veronica.kunciSembunyi'; // bukan rahasia, jadi boleh di localStorage
  const pilihan = el('atur-sembunyi');

  try {
    const simpanan = localStorage.getItem(KUNCI_SETELAN);
    if ([...pilihan.options].some((o) => o.value === simpanan)) pilihan.value = simpanan;
  } catch { /* penyimpanan diblokir, pakai nilai bawaan */ }
  pilihan.addEventListener('change', () => {
    try {
      localStorage.setItem(KUNCI_SETELAN, pilihan.value);
      info('Pengaturan tersimpan di perangkat ini.');
    } catch {
      info('Pengaturan berlaku sampai halaman ditutup.');
    }
  });

  function periksaKunci() {
    if (!sesi) return;
    const sisa = sisaBuka({ kini: Date.now(), aktifTerakhir, sembunyiSejak, batasSembunyi: Number(pilihan.value) * 60000 });
    if (sisa <= 0) kunci('Brankas dikunci otomatis. Masukkan master password untuk membukanya lagi.');
    else el('info-kunci').textContent = sisa <= 30000 ? `Brankas dikunci dalam ${Math.ceil(sisa / 1000)} detik` : '';
  }

  function adaAktivitas() {
    periksaKunci(); // dulu, supaya gerakan pertama setelah laptop tidur tidak memperpanjang sesi
    aktifTerakhir = Date.now();
  }
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'input', 'scroll']) {
    window.addEventListener(n, adaAktivitas, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      sembunyiSejak = Date.now();
    } else {
      periksaKunci();
      sembunyiSejak = null;
    }
  });
  window.addEventListener('pageshow', periksaKunci);
  setInterval(() => {
    periksaKunci();
    urusClipboard();
  }, 1000);

  /* --- Pengaturan: cadangan, ganti master, aktivitas --- */

  function bersihkanPengaturan() {
    el('form-pulih').reset();
    el('form-ganti').reset();
    el('hasil-ekspor').textContent = '';
    el('hasil-pulih').textContent = '';
    el('aktivitas').open = false;
    el('daftar-log').replaceChildren();
    el('status-log').textContent = '';
  }

  el('ekspor').addEventListener('click', async () => {
    const g = generasi;
    const tombol = el('ekspor');
    const hasil = el('hasil-ekspor');
    tombol.disabled = true;
    hasil.textContent = 'Menyiapkan cadangan…';
    try {
      const { baik, rusak } = await ambilItem();
      if (!baik.length) throw new Error('Belum ada item yang bisa dicadangkan.');
      const teks = await buatCadangan(sesi, baik.map((i) => i.isi));
      if (g !== generasi) return;
      const url = URL.createObjectURL(new Blob([teks], { type: 'application/json' }));
      const a = buat('a');
      a.href = url;
      a.download = `veronica-cadangan-${new Date().toLocaleDateString('sv')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      hasil.textContent = `Cadangan berisi ${baik.length} item diunduh.` + (rusak ? ` ${rusak} item rusak tidak ikut.` : '');
      panggil('catatEkspor').catch(() => {});
    } catch (err) {
      if (g === generasi) hasil.textContent = err.message;
    } finally {
      tombol.disabled = false;
    }
  });

  pasangForm('form-pulih', 'Membuka cadangan…', async () => {
    const g = generasi;
    el('hasil-pulih').textContent = '';
    const file = el('pulih-file').files[0];
    if (file.size > 50e6) throw new Error('File terlalu besar untuk cadangan VERONICA.');
    const cadangan = await bukaCadangan(await file.text(), el('pulih-master').value);
    if (g !== generasi) return;
    const { baik } = await ambilItem();
    const baru = itemBelumAda(cadangan, baik.map((i) => i.isi));
    const dilewati = cadangan.length - baru.length;
    if (!baru.length) {
      el('hasil-pulih').textContent = `Semua ${cadangan.length} item di cadangan sudah ada di brankas.`;
      return;
    }
    const lewat = dilewati ? ` ${dilewati} item yang sudah ada dilewati.` : '';
    if (!(await tanya('Pulihkan cadangan?', `${baru.length} item akan ditambahkan.${lewat} Item yang ada sekarang tidak diubah.`, 'Tambahkan'))) return;
    if (g !== generasi) return;
    const { kunciEnkripsi } = sesi;
    const paket = await Promise.all(baru.map((i) => enkripsi(kunciEnkripsi, i)));
    await panggil('imporItem', [paket]);
    versiItem++;
    items = (await ambilItem()).baik;
    el('form-pulih').reset();
    el('hasil-pulih').textContent = `${baru.length} item ditambahkan.${lewat}`;
  });

  pasangForm('form-ganti', 'Mengenkripsi ulang…', async () => {
    const lama = el('ganti-lama').value;
    const baru = el('ganti-baru').value;
    const salah = periksaMaster(sesi.username, baru, el('ganti-ulang').value)
      || (baru === lama ? 'Master password baru harus berbeda dari yang lama.' : '');
    if (salah) throw new Error(salah);
    sibuk = true;
    el('bilah').inert = true;
    el('halaman-atur').inert = true;
    try {
      await gantiMaster(lama, baru);
    } finally {
      sibuk = false;
      el('bilah').inert = false;
      el('halaman-atur').inert = false;
    }
  });

  async function gantiMaster(lama, baru) {
    const g = generasi;
    const { mentah } = await ambilItem();
    const siap = await siapkanGantiMaster(sesi, lama, baru, mentah);
    if (g !== generasi) return;
    try {
      const { token } = await panggil('gantiMaster', siap.args);
      sesi = { ...siap.sesi, token };
      kunciKe++;
    } catch (err) {
      // Server mungkin sudah menyimpan sebelum koneksi putus, jadi kunci lama tidak boleh dipakai lagi.
      if (err.kode === 'JARINGAN' && g === generasi) {
        kunci('Koneksi terputus saat mengganti master password. Coba masuk dengan yang baru. Kalau gagal, pakai yang lama.');
      }
      throw err;
    }
    contoh = await enkripsi(sesi.kunciEnkripsi, 'contoh');
    if (g !== generasi) return;
    el('form-ganti').reset();
    tampilkanKekuatan(document.querySelector('[data-kekuatan="ganti-baru"]'));
    info('Master password sudah diganti. Perangkat lain harus masuk lagi.');
  }

  const AKSI = {
    login: 'Masuk', gagal: 'Percobaan masuk gagal', daftar: 'Akun dibuat', tambah: 'Menambah item', ubah: 'Mengubah item',
    hapus: 'Menghapus item', ekspor: 'Mengunduh cadangan', impor: 'Memulihkan cadangan', ganti: 'Mengganti master password',
  };

  el('aktivitas').addEventListener('toggle', async () => {
    if (!el('aktivitas').open || !sesi) return;
    const g = generasi;
    el('daftar-log').replaceChildren();
    el('status-log').textContent = 'Memuat aktivitas…';
    try {
      const log = await panggil('daftarLog');
      el('status-log').textContent = 'Maksimal 50 aktivitas terbaru, waktu WIB.';
      el('daftar-log').replaceChildren(...log.map((l) => {
        const li = buat('li', l.aksi === 'gagal' ? 'log-gagal' : '');
        // Server hanya tahu id item. Judulnya dicocokkan di sini.
        const item = items.find((i) => i.id === l.info);
        const nama = Object.hasOwn(AKSI, l.aksi) ? AKSI[l.aksi] : l.aksi;
        li.append(buat('span', '', item ? `${nama}: ${item.isi.judul}` : nama), buat('time', '', l.waktu));
        return li;
      }));
    } catch (err) {
      if (g === generasi) el('status-log').textContent = err.message;
    }
  });

  /* --- Tombol umum --- */

  for (const t of document.querySelectorAll('[data-ke]')) {
    t.addEventListener('click', () => tampilkan(t.dataset.ke));
  }
  el('tombol-atur').addEventListener('click', async () => {
    if (halaman === 'pengaturan' || !(await bolehTinggalkan()) || !sesi) return;
    if (halaman === 'brankas') history.pushState({ sub: true }, '');
    bersihkanPengaturan();
    tampilkan('pengaturan');
  });
  for (const t of document.querySelectorAll('[data-lihat]')) {
    t.addEventListener('click', () => {
      const input = el(t.dataset.lihat);
      const terlihat = input.type === 'text';
      input.type = terlihat ? 'password' : 'text';
      t.textContent = terlihat ? 'Lihat' : 'Tutup';
    });
  }
  for (const k of document.querySelectorAll('[data-kekuatan]')) {
    el(k.dataset.kekuatan).addEventListener('input', () => tampilkanKekuatan(k));
  }

  tampilkan('masuk');
}

if (typeof document !== 'undefined') mulaiTampilan();
if (typeof module !== 'undefined') {
  module.exports = {
    ITERASI, HURUF, buatSalt, turunkanKunci, enkripsi, dekripsi, kirim, masuk, daftarkan, periksaMaster, keBase64, dariBase64,
    buatPassword, kekuatan, saringItem, urlAman, sisaBuka, rapikan,
    buatCadangan, bukaCadangan, itemBelumAda, siapkanGantiMaster,
  };
}
