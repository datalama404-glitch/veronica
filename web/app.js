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

const TAMBAHAN = ['tahun', 'teknologi', 'robot', 'gambar']; // gambar: isi file base64, robot: '1' sampai '8', kapsul '9' sampai '16'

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
    err.teka = respons.teka;
    throw err;
  }
  return respons.data;
}

/** Mencari angka yang membuat SHA-256(soal:angka) diawali `bit` bit nol. Sebentar bagi orang, mahal bagi bot. */
async function pecahkanTeka({ soal, bit }) {
  if (typeof soal !== 'string' || !(bit >= 0 && bit <= 22)) throw new Error('Pemeriksaan anti-bot tidak dikenali.');
  const enc = new TextEncoder(); const batas = 2 ** (32 - bit);
  for (let awal = 0; ; awal += 512) {
    const hasil = await Promise.all(Array.from({ length: 512 }, (_, i) => crypto.subtle.digest('SHA-256', enc.encode(`${soal}:${awal + i}`))));
    const i = hasil.findIndex((h) => new DataView(h).getUint32(0) < batas);
    if (i >= 0) return { soal, jawab: awal + i };
  }
}

/** Login; kalau server sedang waspada, teka-tekinya dikerjakan dulu lalu dicoba sekali lagi. */
async function kirimLogin(username, kunciLogin) {
  try {
    return await kirim('login', [username, kunciLogin]);
  } catch (err) {
    if (err.kode !== 'TEKA' || !err.teka) throw err;
    return kirim('login', [username, kunciLogin, await pecahkanTeka(err.teka)]);
  }
}

/** Mengembalikan sesi yang hanya boleh disimpan di memori. */
async function masuk(username, master, maju = () => {}) {
  const { salt, iterasi } = await kirim('prelogin', [username]);
  maju(25, 'Menurunkan kunci enkripsi');
  const { kunciEnkripsi, kunciLogin } = await turunkanKunci(master, salt, iterasi);
  maju(45, 'Memeriksa akun');
  const { token, admin = false } = await kirimLogin(username, kunciLogin);
  return { username, token, kunciEnkripsi, salt, iterasi, admin };
}

async function daftarkan(username, master, maju = () => {}) {
  const salt = buatSalt();
  const { kunciEnkripsi, kunciLogin } = await turunkanKunci(master, salt, ITERASI);
  maju(25, 'Mendaftarkan akun');
  await kirim('daftar', [username, salt, ITERASI, kunciLogin]);
  maju(45, 'Memeriksa akun');
  const { token, admin = false } = await kirimLogin(username, kunciLogin);
  return { username, token, kunciEnkripsi, salt, iterasi: ITERASI, admin };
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
    MUAT.batal();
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
    // Pengunjung tanpa akun juga melihat kepala dan kaki halaman di beranda dan galeri portfolio
    document.body.classList.toggle('tamu', !sesi);
    document.documentElement.lang = sesi ? 'id' : 'en';
    for (const [e, teks] of DUA) e.textContent = kata(teks);
    el('pf-tutup').setAttribute('aria-label', kata('Kembali ke formasi'));
    el('bilah').hidden = !sesi && !['beranda', 'brankas'].includes(nama);
    for (const p of document.querySelectorAll('[role="alert"]')) p.textContent = '';
    for (const i of document.querySelectorAll('[data-rahasia]')) {
      i.value = '';
      i.type = 'password';
    }
    for (const t of document.querySelectorAll('[data-lihat]')) t.textContent = kata('Lihat');
    for (const k of document.querySelectorAll('[data-kekuatan]')) tampilkanKekuatan(k);
    // Yang bergulir hanya isi kartunya; kepala dan kaki halaman selalu terlihat
    for (const g of document.querySelectorAll(`[data-halaman="${nama}"], [data-halaman="${nama}"] form`)) g.scrollTop = 0;
    const fokus = document.querySelector(`[data-halaman="${nama}"] [data-fokus]`);
    if (fokus) fokus.focus();
  }

  /** Untuk pengunjung bahasa Inggris, di dalam brankas bahasa Indonesia. */
  const kata = (teks) => (sesi ? teks : INGGRIS(teks));
  const DUA = [...document.querySelectorAll('[data-dua]')].map((e) => [e, e.textContent]);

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
      tombol.textContent = kata(teksSibuk);
      const g = generasi;
      try {
        await kerja();
      } catch (err) {
        if (g === generasi) pesan.textContent = kata(err.message);
      } finally {
        tombol.disabled = false;
        tombol.textContent = teksAsli;
      }
    });
  }

  function tampilkanKekuatan(wadah) {
    const { skor, label } = kekuatan(el(wadah.dataset.kekuatan).value);
    wadah.dataset.skor = skor;
    wadah.querySelector('span').textContent = label ? `${sesi ? 'Kekuatan' : 'Strength'}: ${kata(label)}` : '';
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
    const g = generasi;
    contoh = await enkripsi(sesi.kunciEnkripsi, 'contoh');
    MUAT.maju(70, 'Membuka isi brankas');
    await muatItem(); // galatnya ditulis di daftar
    // Kapal baru mendarat setelah layar memuat selesai. Brankas bisa saja terkunci selagi menunggu.
    await MUAT.penuhi();
    if (g !== generasi) return;
    if (el('bilah').hidden) aturMenu('semua'); // galeri mungkin baru saja dilihat sebagai tamu
    history.replaceState(null, '', location.pathname + location.search);
    tampilkan('brankas');
    MUAT.batal();
    if (sesi.admin) muatUmum();
  }

  /** Masuk atau daftar dengan layar memuat. Kalau gagal, form langsung terlihat lagi. */
  async function denganMuat(keterangan, kerja) {
    MUAT.mulai('penuh', keterangan, 1300);
    try {
      await bukaSesi(await kerja());
    } catch (err) {
      MUAT.batal();
      throw err;
    }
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
    bersihkanKonten();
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
    history.replaceState(null, '', '#masuk');
    tampilkan('masuk');
    el('masuk-username').value = username;
    el('masuk-master').focus();
    el('form-masuk').querySelector('[role="alert"]').textContent = kata(pesan);
    MUAT.sekejap('penuh', 'Mengunci brankas', 700);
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
    await denganMuat('Menghubungi server', () => masuk(username, el('masuk-master').value, MUAT.maju));
    el('form-masuk').reset();
  });

  pasangForm('form-daftar', 'Membuat brankas…', async () => {
    const username = el('daftar-username').value.trim().toLowerCase();
    const master = el('daftar-master').value;
    const salah = periksaMaster(username, master, el('daftar-ulang').value);
    if (salah) throw new Error(salah);
    await denganMuat('Menurunkan kunci enkripsi', () => daftarkan(username, master, MUAT.maju));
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
    el('konten-situs').hidden = !(sesi?.admin && saring.jenis === 'login' && !saring.favorit);
    gambarUmum();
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
    if (sudahUmum(isi)) judul.append(buat('span', 'umum', 'Public'));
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
    const nama = document.querySelector('.saringan [aria-pressed="true"]')?.firstChild.textContent;
    if (!diam && document.querySelector('.ruang').dataset.menu !== menu) MUAT.sekejap('menu', `Membuka ${nama}`, 600);
    tutupPortfolio(true);
    aturMenu(menu, diam);
  }
  function aturMenu(menu, diam = true) {
    document.querySelector('.ruang').dataset.menu = menu;
    document.dispatchEvent(new CustomEvent('veronica:menu', { detail: { menu, diam } }));
  }

  el('cari').addEventListener('input', gambarDaftar);
  for (const t of document.querySelectorAll('[data-saring]')) {
    t.addEventListener('click', () => {
      saring = { jenis: t.dataset.saring, favorit: false };
      el('daftar-item').scrollTop = 0;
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
  let publik = []; // portfolio untuk pengunjung, diatur admin di Konten situs
  const milikRobot = (n) => saringItem(sesi ? items : publik, { jenis: 'portfolio' }).filter(({ isi }) => (Number(isi.robot) || 1) === n);

  function gambarPortfolio() {
    for (const b of document.querySelectorAll('.robot')) {
      const punya = milikRobot(Number(b.dataset.robot));
      b.querySelector('b').textContent = punya.length ? punya[0].isi.judul + (punya.length > 1 ? ` +${punya.length - 1}` : '') : menungguKarya && !sesi ? 'Loading…' : 'Soon';
      b.classList.toggle('berisi', punya.length > 0);
    }
    if (robotDibuka) isiPanelPortfolio();
  }

  /** Menggambar file base64 ke kanvas. Gambar tidak pernah menjadi alamat, jadi CSP tetap ketat. */
  async function gambarKe(kanvas, base64) {
    const g0 = generasi;
    kanvas.hidden = true;
    kanvas.dataset.sidik = base64.length;
    if (!base64) return;
    try {
      const g = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]));
      if (kanvas.dataset.sidik !== String(base64.length) || g0 !== generasi) return;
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
    el('pf-robot').textContent = `${nama}${robotDibuka > 8 ? '' : `, robot ${robotDibuka}`} ${sesi ? 'dari' : 'of'} 8`;
    const tunggu = menungguKarya && !sesi;
    el('pf-judul').textContent = isi ? isi.judul : tunggu ? 'Loading…' : 'Soon';
    const baris = [];
    for (const [k, v] of isi ? [['Tahun', isi.tahun], ['Peran atau klien', isi.username], ['Teknologi', isi.teknologi], ['Alamat', isi.url]] : []) {
      if (v) baris.push(buat('dt', '', kata(k)), buat('dd', '', v));
    }
    el('pf-data').replaceChildren(...baris);
    el('pf-catatan').textContent = isi ? isi.catatan : tunggu ? '' : sesi ? `Belum ada portfolio di ${robotDibuka > 8 ? 'kapsul' : 'robot'} ini.` : `No portfolio in this ${robotDibuka > 8 ? 'capsule' : 'robot'} yet.`;
    const url = isi && urlAman(isi.url);
    el('pf-buka').hidden = !url;
    if (url) el('pf-buka').href = url; else el('pf-buka').removeAttribute('href');
    el('pf-ubah').hidden = !sesi;
    el('pf-ubah').textContent = isi ? 'Ubah' : 'Isi portfolio';
    el('pf-umum').hidden = !isi || !sesi?.admin || !karyaUmum;
    el('pf-umum').setAttribute('aria-pressed', String(!!isi && sudahUmum(isi)));
    el('pf-umum').textContent = isi && sudahUmum(isi) ? 'Public: nyala' : 'Public: mati';
    el('pf-geser').hidden = punya.length < 2;
    el('pf-nomor').textContent = `${urutanPortfolio + 1} ${sesi ? 'dari' : 'of'} ${punya.length}`;
    el('pf-gambar').setAttribute('aria-label', isi ? `${sesi ? 'Gambar' : 'Image of'} ${isi.judul}` : '');
    el('pf-lihat').setAttribute('aria-label', isi ? `${sesi ? 'Perbesar gambar' : 'Enlarge image of'} ${isi.judul}` : '');
    gambarKe(el('pf-gambar'), isi?.gambar || '');
    if (isi?.gambar && !BOLA.src) { BOLA.src = 'bola-robot.webp'; for (const n of ['robot', 'mata', 'capit', 'tombol', 'tombol-gelap']) new Image().src = `bingkai-${n}.webp`; } // disiapkan sebelum gambarnya diklik
  }

  let tungguTutup = 0;
  function kosongkanPanel() {
    clearTimeout(tungguTutup);
    el('isi-portfolio').hidden = true;
    el('isi-portfolio').classList.remove('gulung', 'digenggam');
    for (const id of ['pf-judul', 'pf-catatan']) el(id).textContent = '';
    el('pf-data').replaceChildren();
    el('pf-buka').removeAttribute('href');
    el('pf-gambar').width = 0;
    tutupDialog(el('dialog-gambar'));
  }
  function tutupPortfolio(langsung = false) {
    if (!robotDibuka) { if (langsung) kosongkanPanel(); return; } // mungkin sedang tergulung
    const n = robotDibuka;
    robotDibuka = 0;
    if (langsung) kosongkanPanel();
    else { const tunda = { 2: 560, 3: 560, 5: 560, 7: 560, 8: 880 }[n]; /* RAMPART, BASTION, TITAN, dan KRAKEN melepas pegangannya dulu */ el('isi-portfolio').classList.toggle('digenggam', Boolean(tunda)); el('isi-portfolio').classList.add('gulung'); tungguTutup = setTimeout(kosongkanPanel, tunda || 230); }
    document.dispatchEvent(new CustomEvent('veronica:pulang', { detail: { langsung } }));
    if (!langsung) document.querySelector(`.robot[data-robot="${n}"]`).focus({ focusVisible: false });
  }

  document.addEventListener('veronica:robot', ({ detail }) => {
    if (halaman !== 'brankas') return;
    robotDibuka = detail;
    urutanPortfolio = 0;
    kosongkanPanel();
    isiPanelPortfolio();
    el('isi-portfolio').dataset.robot = detail; el('isi-portfolio').classList.toggle('dari-kapsul', detail > 8);
    el('isi-portfolio').hidden = false;
    el('pf-judul').focus({ preventScroll: true });
  });
  el('pf-tutup').addEventListener('click', () => tutupPortfolio());
  el('isi-portfolio').addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupPortfolio(); });
  el('pf-lanjut').addEventListener('click', () => { urutanPortfolio++; isiPanelPortfolio(); });
  el('pf-ubah').addEventListener('click', () => bukaForm(milikRobot(robotDibuka)[urutanPortfolio] || null, robotDibuka));

  /* --- Gambar portfolio dalam ukuran besar --- */

  const besar = el('gambar-besar'); const gulir = el('gambar-gulir');
  /** x, y: titik yang ditekan (0 sampai 1), supaya bagian itu yang terlihat setelah didekatkan */
  function dekatkan(dekat, x = 0.5, y = 0.5) {
    gulir.classList.remove('dekat');
    const bisa = besar.width > gulir.clientWidth * 1.2; // didekatkan hanya kalau memang ada detail yang belum terlihat
    gulir.classList.toggle('bisa', bisa);
    gulir.classList.toggle('dekat', bisa && dekat);
    gulir.scrollTo(besar.clientWidth * x - gulir.clientWidth / 2, besar.clientHeight * y - gulir.clientHeight / 2);
    el('gambar-dekat').hidden = !bisa;
    el('gambar-dekat').textContent = kata(bisa && dekat ? 'Pas layar' : 'Dekatkan');
  }
  /* Bola robot keluar dari gambar kecil, terbang ke tengah layar, membuka zirahnya, lalu gambarnya membesar dari lensanya.
     Ditutup: semuanya berjalan mundur. Satu angka saja, majuBola (0 tertutup, 1 terbuka), menentukan seluruh keadaannya. */
  const jendela = el('dialog-gambar'); const bingkaiRobot = el('gambar-bingkai'); const bola = el('gambar-bola'); const gelombang = el('gambar-gelombang');
  const diamkan = matchMedia('(prefers-reduced-motion: reduce)');
  const BOLA = new Image(); // 16 gambar putaran, lalu 8 gambar kelopak membuka; 6 per baris, dipotret dari kapsul menu di robot.js
  let majuBola = 0; let arahLuncur = 0; let jamLuncur = 0; let asalBola = [0, 0]; let petakBola = -1;
  const lunak = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
  function gambarLuncur() {
    const t = majuBola; const terbang = lunak(t / 0.46); const rekah = Math.max(0, Math.min(1, (t - 0.38) / 0.18)); const mekar = lunak((t - 0.50) / 0.50);
    jendela.style.backgroundColor = `rgb(1 8 24 / ${(0.88 * lunak(t / 0.6)).toFixed(3)})`;
    const [x1, y1] = [jendela.clientWidth / 2, jendela.clientHeight / 2]; const [x0, y0] = asalBola;
    const x = x0 + (x1 - x0) * terbang; const y = y0 + (y1 - y0) * terbang - Math.sin(terbang * Math.PI) * y1 * 0.22;
    const s = lunak(t / 0.20) * (0.55 + 0.45 * terbang) * (1 + mekar * 1.4);
    bola.style.visibility = t > 0 && mekar < 0.6 ? 'visible' : 'hidden';
    bola.style.opacity = 1 - lunak(mekar / 0.6);
    bola.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(Math.sin(terbang * Math.PI) * (x1 < x0 ? -22 : 22)).toFixed(1)}deg) scale(${s.toFixed(3)})`;
    const petak = rekah > 0 ? 15 + Math.ceil(rekah * 8) : Math.round(terbang * 16) % 16;
    if (petak !== petakBola && BOLA.complete && BOLA.naturalWidth) {
      const k = bola.getContext('2d'); k.clearRect(0, 0, 256, 256); k.drawImage(BOLA, petak % 6 * 256, Math.floor(petak / 6) * 256, 256, 256, 0, 0, 256, 256); petakBola = petak;
    }
    gelombang.style.visibility = mekar > 0 && mekar < 1 ? 'visible' : 'hidden';
    gelombang.style.opacity = (1 - mekar) * 0.8;
    gelombang.style.transform = `translate(${x1}px, ${y1}px) scale(${(0.3 + mekar * 4).toFixed(3)})`;
    // Bingkai keluar dari lensa: mula-mula bulat, lalu melebar sampai bentuk aslinya
    const [l, p] = [bingkaiRobot.offsetWidth, bingkaiRobot.offsetHeight]; const penuh = Math.hypot(l, p) / 2 + 60; const awal = Math.min(l, p) / 2;
    bingkaiRobot.style.opacity = mekar > 0 ? 1 : 0; // bukan visibility: tombol Tutup harus tetap bisa menerima fokus
    bingkaiRobot.style.transform = mekar < 1 ? `scale(${(70 / (awal * 2) * (1 - mekar) + mekar).toFixed(4)})` : '';
    bingkaiRobot.style.clipPath = mekar < 1 ? `circle(${(awal + (penuh - awal) * lunak((mekar - 0.25) / 0.75)).toFixed(1)}px)` : '';
  }
  function langkahLuncur(kini) {
    if (!arahLuncur) return;
    const dt = Math.max(0, Math.min(100, kini - jamLuncur)); jamLuncur = kini;
    majuBola = Math.max(0, Math.min(1, majuBola + arahLuncur * dt / (arahLuncur > 0 ? 1150 : 950)));
    gambarLuncur();
    if (majuBola === 1 && arahLuncur > 0) arahLuncur = 0;
    else if (majuBola === 0 && arahLuncur < 0) { arahLuncur = 0; tutupDialog(jendela); } else requestAnimationFrame(langkahLuncur);
  }
  function luncurkanBola(arah) {
    const berjalan = arahLuncur !== 0; arahLuncur = arah;
    if (diamkan.matches) { arahLuncur = 0; majuBola = arah > 0 ? 1 : 0; gambarLuncur(); if (arah < 0) tutupDialog(jendela); return; }
    const k = el('pf-gambar').getBoundingClientRect();
    asalBola = [Math.max(30, Math.min(innerWidth - 30, k.x + k.width / 2)), Math.max(30, Math.min(innerHeight - 30, k.y + k.height / 2))];
    KAPAL3D.suara('part'); gambarLuncur();
    if (!berjalan) { jamLuncur = performance.now(); requestAnimationFrame(langkahLuncur); }
  }
  const tutupGambar = () => { if (jendela.open && arahLuncur >= 0) luncurkanBola(-1); };
  el('pf-lihat').addEventListener('click', () => {
    const asal = el('pf-gambar');
    if (asal.hidden || !asal.width) return;
    besar.width = asal.width;
    besar.height = asal.height;
    besar.getContext('2d').drawImage(asal, 0, 0);
    besar.setAttribute('aria-label', asal.getAttribute('aria-label'));
    gulir.style.setProperty('--w', asal.width);
    gulir.style.setProperty('--r', asal.width / asal.height);
    el('gambar-nama').textContent = el('pf-judul').textContent;
    jendela.showModal();
    dekatkan(false);
    majuBola = 0; arahLuncur = 0;
    el('gambar-tutup').focus({ focusVisible: false });
    luncurkanBola(1);
  });
  const sedangDekat = () => gulir.classList.contains('dekat');
  besar.addEventListener('click', (e) => dekatkan(!sedangDekat(), e.offsetX / besar.clientWidth, e.offsetY / besar.clientHeight));
  el('gambar-dekat').addEventListener('click', () => dekatkan(!sedangDekat()));
  el('gambar-tutup').addEventListener('click', tutupGambar);
  jendela.addEventListener('cancel', (e) => { e.preventDefault(); tutupGambar(); });
  jendela.addEventListener('click', (e) => { if (e.target === jendela) tutupGambar(); }); // di luar gambar
  jendela.addEventListener('close', () => { if (jendela.open) return; arahLuncur = 0; majuBola = 0; besar.width = 0; el('gambar-nama').textContent = ''; });
  addEventListener('resize', () => { if (el('dialog-gambar').open) dekatkan(false); });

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
  let kerjaGambar = null; // gambar yang masih dikecilkan; Simpan menunggunya
  el('item-gambar').addEventListener('change', () => {
    const file = el('item-gambar').files[0];
    if (!file) return;
    const kerja = muatGambar(file, () => kerjaGambar === kerja);
    kerjaGambar = kerja;
    kerja.finally(() => { if (kerjaGambar === kerja) kerjaGambar = null; });
  });
  /** Mengembalikan pesan galat, atau kosong kalau berhasil. */
  async function muatGambar(file, terbaru) {
    const k = kunjungan;
    el('info-gambar').textContent = 'Mengecilkan gambar…';
    try {
      const isi = await kecilkanGambar(file);
      if (k !== kunjungan || !terbaru()) return '';
      await pakaiGambar(isi);
      el('info-gambar').textContent = `Siap disimpan, ${Math.round(isi.length * 0.75 / 1024)} KB.`;
    } catch (err) {
      if (k !== kunjungan || !terbaru()) return '';
      el('info-gambar').textContent = err.message;
      return err.message;
    } finally {
      if (k === kunjungan && terbaru()) el('item-gambar').value = '';
    }
    return '';
  }
  el('hapus-gambar').addEventListener('click', () => { kerjaGambar = null; pakaiGambar(''); el('info-gambar').textContent = PETUNJUK_GAMBAR; });
  document.querySelectorAll('.robot').forEach((b) => {
    el('item-robot').append(new Option(b.dataset.robot > 8 ? `${b.querySelector('small').textContent} (portfolio lain)` : `${b.dataset.robot}. ${b.querySelector('small').textContent}`, b.dataset.robot));
  });

  const BIDANG = ['judul', 'username', 'password', 'url', 'catatan'];

  function bacaForm() {
    const isi = { jenis: el('item-jenis').value, favorit: el('item-favorit').checked };
    for (const b of BIDANG) isi[b] = el(`item-${b}`).value;
    for (const b of ['judul', 'username', 'url']) isi[b] = isi[b].trim();
    if (isi.jenis === 'portfolio') Object.assign(isi, { tahun: el('item-tahun').value.trim(), teknologi: el('item-teknologi').value.trim(), robot: el('item-robot').value, gambar: gambarForm });
    if (!el('baris-umum').hidden) isi.umum = el('item-umum').checked; // bukan bagian item; dibuang oleh rapikan()
    return isi;
  }

  const kotor = () => (halaman === 'item' && (!!kerjaGambar || isiAwal !== JSON.stringify(bacaForm())))
    || (halaman === 'konten-isi' && (!!kerjaKarya || awalKonten !== JSON.stringify(bacaKonten())));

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
    el('baris-umum').hidden = !portfolio || !sesi?.admin || !karyaUmum;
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
    el('item-umum').checked = item ? sudahUmum(isi) : true;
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
    if (!item) el('item-judul').focus({ preventScroll: true });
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
    kerjaKarya = null; awalKonten = JSON.stringify(bacaKonten());
    history.back();
  }

  window.addEventListener('popstate', async () => {
    if (!sesi) { ruteTamu(); return; }
    if (!['item', 'pengaturan', 'konten', 'konten-isi'].includes(halaman)) return;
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
    if (halaman === 'konten-isi') { gambarKonten(); return; }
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
    if (kerjaGambar && el('item-jenis').value === 'portfolio') {
      const kunjunganIni = kunjungan;
      const salah = await kerjaGambar;
      if (kunjunganIni !== kunjungan) return;
      if (salah) throw new Error(salah);
    }
    const { umum } = bacaForm();
    const isi = rapikan(bacaForm());
    if (!isi.judul) throw new Error('Judul belum diisi.');
    const lama = dibuka;
    const paket = await enkripsi(sesi.kunciEnkripsi, isi);
    if (lama) paket.id = lama.id;
    let gagalUmum = '';
    await prosesItem('disimpan', async () => {
      const { id } = await panggil('simpanItem', [paket]);
      items = items.filter((i) => i.id !== id).concat({ id, isi });
      gagalUmum = await cobaUmum(lama?.isi, umum ? isi : null);
    });
    if (gagalUmum) info(`Item disimpan, tetapi belum tampil ke pengunjung. ${gagalUmum}`);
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
    if (!(await tanya('Hapus item?', `"${item.isi.judul}" akan dihapus dari brankas Anda${sudahUmum(item.isi) ? ' dan dari portfolio pengunjung' : ''}.`, 'Hapus')) || !sesi) return;
    const g = generasi;
    const k = kunjungan;
    tombol.disabled = true;
    try {
      await prosesItem('dihapus', async () => {
        await panggil('hapusItem', [item.id]);
        items = items.filter((i) => i.id !== item.id);
        await cobaUmum(item.isi, null);
      });
    } catch (err) {
      if (g === generasi && k === kunjungan) el('form-item').querySelector('[role="alert"]').textContent = err.message;
    } finally {
      tombol.disabled = false;
    }
  });

  /* --- Konten situs: admin mengatur isi enam menu depan --- */

  let konten = null; // { menu, versi, daftar } yang sedang diatur. Isi bawaan belum punya id.
  let urutanKonten = -1; let gambarKarya = ''; let kerjaKarya = null; let awalKonten = '';
  const isianKonten = (b) => el(`konten-isian-${b}`);
  const ISIAN = KONTEN.BIDANG.filter((b) => b !== 'gambar');

  for (const [menu, { nama, wujud }] of Object.entries(KONTEN.MENU)) {
    const t = buat('button', '', ''); t.type = 'button'; t.dataset.situs = menu;
    t.append(buat('b', '', nama), buat('span', '', wujud));
    t.addEventListener('click', () => { history.pushState({ sub: true }, ''); bukaKonten(menu); });
    el('situs-menu').append(t);
  }
  for (const o of el('item-robot').options) isianKonten('robot').append(new Option(o.textContent, o.value));

  function bersihkanKonten() {
    karyaUmum = null; konten = null; urutanKonten = -1; kerjaKarya = null; pakaiKarya('');
    el('konten-daftar').replaceChildren(); el('konten-salin').replaceChildren(); el('konten-status').textContent = '';
  }
  async function bukaKonten(menu) {
    konten = null;
    tampilkan('konten');
    el('konten-judul').textContent = `Konten ${KONTEN.MENU[menu].nama}`;
    el('konten-daftar').replaceChildren(); el('konten-tambah').disabled = true; el('konten-bawaan').hidden = true;
    el('konten-status').textContent = 'Memuat isi…';
    const k = kunjungan;
    try {
      const { versi, daftar } = await panggil('kontenAdmin', [menu]);
      if (k !== kunjungan) return;
      konten = { menu, versi, daftar: daftar.length ? daftar : KONTEN.BAWAAN[menu].map((b) => ({ ...b })) };
      gambarKonten();
    } catch (err) {
      if (k === kunjungan) el('konten-status').textContent = err.message === 'Permintaan tidak valid.' ? 'Konten situs belum aktif di server. Pasang Code.gs yang baru, jalankan setup, lalu deploy versi baru.' : err.message;
    }
  }

  function gambarKonten() {
    if (halaman !== 'konten') tampilkan('konten');
    if (!konten) return;
    const { menu, daftar, versi } = konten;
    el('konten-tambah').disabled = false;
    el('konten-bawaan').hidden = versi === 'bawaan';
    el('konten-status').textContent = versi === 'bawaan' ? 'Ini isi bawaan. Begitu Anda mengubahnya, isi Anda yang tampil.' : `${daftar.length} bagian, tampil sesuai urutan ini.`;
    el('konten-daftar').replaceChildren(...daftar.map((b, i) => {
      const li = buat('li', 'item'); const buka = buat('button', 'item-buka'); buka.type = 'button';
      const teks = buat('span', 'item-teks');
      const judul = b.judul || b.isi || b.tautan;
      teks.append(buat('span', 'item-judul', judul), buat('span', 'item-kecil', [KONTEN.BENTUK[b.bentuk].nama, b.bentuk === 'karya' && (b.robot > 8 ? `kapsul ${b.robot - 8}` : `robot ${b.robot || 1}`), b.judul && b.isi].filter(Boolean).join(' · ')));
      buka.append(teks); buka.addEventListener('click', () => bukaIsian(i));
      li.append(buka);
      const tombol = (kelas, tanda, nama, kerja) => {
        const t = buat('button', kelas, tanda); t.type = 'button'; t.title = nama; t.setAttribute('aria-label', `${nama} ${judul}`); t.addEventListener('click', kerja); li.append(t); return t;
      };
      const geser = (ke) => ubahKonten(daftar.map((x, j) => (j === i ? daftar[ke] : j === ke ? daftar[i] : x)), 'Urutan disimpan.');
      tombol('tombol-ikon', '↑', 'Naikkan', () => geser(i - 1)).disabled = i === 0;
      tombol('tombol-ikon', '↓', 'Turunkan', () => geser(i + 1)).disabled = i === daftar.length - 1;
      tombol('tombol-ikon buang', '✕', 'Hapus', async () => {
        const habis = daftar.length === 1 ? ' Ini isi terakhir, jadi menu ini kembali ke isi bawaan.' : '';
        if (await tanya('Hapus isi ini?', `"${judul.slice(0, 80)}" akan hilang dari menu ${KONTEN.MENU[menu].nama} untuk semua pengunjung.${habis}`, 'Hapus') && sesi) ubahKonten(daftar.filter((_, j) => j !== i), 'Isi dihapus.');
      });
      return li;
    }));
  }

  /** Mengirim seluruh urutan. Bagian yang tidak berubah cukup id-nya. */
  async function kirimKonten(daftar, ini = konten) {
    const hasil = await panggil('aturKonten', [ini.menu, daftar.map((b) => (b.id ? { id: b.id } : b)), ini.versi]);
    const tersimpan = daftar.map((b, i) => ({ ...b, id: hasil.id[i] }));
    if (konten === ini) konten = { menu: ini.menu, versi: hasil.versi, daftar: tersimpan.length ? tersimpan : KONTEN.BAWAAN[ini.menu].map((b) => ({ ...b })) };
    KONTEN.pasang(ini.menu, tersimpan.length ? tersimpan : KONTEN.BAWAAN[ini.menu]);
    if (ini.menu === 'portfolio') { karyaDimuat = false; catatUmum(tersimpan); }
    muatKontenSitus();
  }
  async function ubahKonten(daftar, pesan) {
    const g = generasi; const { menu } = konten;
    el('konten-daftar').inert = true;
    try {
      await kirimKonten(daftar);
      info(pesan);
      if (halaman === 'konten') gambarKonten();
    } catch (err) {
      if (g !== generasi) return;
      if (err.kode === 'KONFLIK') await bukaKonten(menu);
      if (g === generasi) el('konten-status').textContent = err.message;
    } finally {
      el('konten-daftar').inert = false;
    }
  }
  el('konten-tambah').addEventListener('click', () => bukaIsian(-1));
  el('konten-bawaan').addEventListener('click', async () => {
    if (konten && await tanya('Kembalikan ke isi bawaan?', `Semua isi yang Anda atur di menu ${KONTEN.MENU[konten.menu].nama} akan dihapus.`, 'Kembalikan') && sesi) ubahKonten([], 'Menu kembali ke isi bawaan.');
  });

  function pakaiKarya(isi) {
    gambarKarya = isi;
    el('konten-hapus-gambar').hidden = !isi;
    return gambarKe(el('konten-lihat'), isi);
  }
  function aturIsian() {
    const { bidang, label = {}, maks = 3000 } = KONTEN.BENTUK[el('konten-bentuk').value];
    for (const d of document.querySelectorAll('[data-bidang]')) d.hidden = !bidang.includes(d.dataset.bidang);
    document.querySelector('[for="konten-isian-judul"]').textContent = label.judul || 'Judul';
    document.querySelector('[for="konten-isian-isi"]').textContent = label.isi || 'Isi';
    isianKonten('isi').maxLength = maks;
    el('baris-konten-salin').hidden = el('konten-bentuk').value !== 'karya' || el('konten-salin').options.length < 2;
  }
  function bacaKonten() {
    const { bidang } = KONTEN.BENTUK[el('konten-bentuk').value] || { bidang: [] };
    const isi = { bentuk: el('konten-bentuk').value };
    for (const b of ISIAN) if (bidang.includes(b) && isianKonten(b).value.trim()) isi[b] = isianKonten(b).value.trim();
    if (bidang.includes('gambar') && gambarKarya) isi.gambar = gambarKarya;
    return isi;
  }
  function isikanKonten(b) {
    for (const n of ISIAN) isianKonten(n).value = b[n] || (n === 'robot' ? '1' : '');
    el('konten-info-gambar').textContent = 'Dikecilkan otomatis. Gambar ini bisa dilihat semua pengunjung.';
    pakaiKarya(b.gambar || '');
  }
  function bukaIsian(i) {
    if (!konten) return;
    history.pushState({ sub: true }, '');
    tampilkan('konten-isi');
    urutanKonten = i; kerjaKarya = null;
    const { menu, daftar } = konten; const b = daftar[i];
    // Bentuk yang hanya boleh satu tidak ditawarkan lagi kalau sudah ada
    const boleh = KONTEN.MENU[menu].bentuk.filter((n) => n === b?.bentuk || !KONTEN.BENTUK[n].satu || !daftar.some((d) => d.bentuk === n));
    el('konten-bentuk').replaceChildren(...boleh.map((n) => new Option(KONTEN.BENTUK[n].nama, n)));
    el('konten-bentuk').value = b ? b.bentuk : boleh.find((n) => !KONTEN.BENTUK[n].satu) || boleh[0];
    el('konten-judul-form').textContent = `${b ? 'Ubah' : 'Tambah'} isi ${KONTEN.MENU[menu].nama}`;
    const karya = saringItem(items, { jenis: 'portfolio' }).filter(({ isi }) => !sudahUmum(isi)); // yang sudah public tidak ditawarkan lagi
    el('konten-salin').replaceChildren(new Option('Isi sendiri', ''), ...karya.map((k) => new Option(k.isi.judul, k.id)));
    isikanKonten(b || {});
    aturIsian();
    awalKonten = JSON.stringify(bacaKonten());
  }
  el('konten-bentuk').addEventListener('change', aturIsian);
  el('konten-salin').addEventListener('change', () => {
    const k = items.find((x) => x.id === el('konten-salin').value);
    if (k) { kerjaKarya = null; isikanKonten(KONTEN.dariItem(k.isi)); }
  });
  el('konten-hapus-gambar').addEventListener('click', () => { kerjaKarya = null; pakaiKarya(''); });
  el('konten-gambar').addEventListener('change', () => {
    const file = el('konten-gambar').files[0]; if (!file) return;
    const k = kunjungan; el('konten-info-gambar').textContent = 'Mengecilkan gambar…';
    const kerja = kecilkanGambar(file).then((isi) => {
      if (k === kunjungan && kerjaKarya === kerja) { pakaiKarya(isi); el('konten-info-gambar').textContent = `Siap disimpan, ${Math.round(isi.length * 0.75 / 1024)} KB.`; }
      return '';
    }, (err) => { if (k === kunjungan) el('konten-info-gambar').textContent = err.message; return err.message; }).finally(() => { if (kerjaKarya === kerja) kerjaKarya = null; if (k === kunjungan) el('konten-gambar').value = ''; });
    kerjaKarya = kerja;
  });

  pasangForm('form-konten', 'Menyimpan…', async () => {
    const k = kunjungan;
    if (kerjaKarya) { const salah = await kerjaKarya; if (k !== kunjungan) return; if (salah) throw new Error(salah); }
    const isi = bacaKonten(); const { wajib, bidang } = KONTEN.BENTUK[isi.bentuk];
    if (wajib && !isi[wajib]) throw new Error(wajib === 'tautan' ? 'Tautannya belum diisi.' : 'Judul belum diisi.');
    if (!bidang.some((b) => isi[b])) throw new Error('Isinya masih kosong.');
    if (isi.tautan && !/^https?:\/\//i.test(isi.tautan)) isi.tautan = `https://${isi.tautan}`;
    const { daftar } = konten;
    const form = el('form-konten'); form.inert = true;
    try {
      await kirimKonten(urutanKonten < 0 ? [...daftar, isi] : daftar.map((b, i) => (i === urutanKonten ? isi : b)));
      info('Isi disimpan dan sudah tampil untuk pengunjung.');
      if (k === kunjungan) kembali();
    } finally { form.inert = false; }
  });

  /* Portfolio di brankas dan salinannya untuk pengunjung dipasangkan lewat judulnya */
  let karyaUmum = null; // judul yang sudah tampil. null: bukan admin, belum dimuat, atau server lama
  const kunciJudul = (judul) => judul.trim().toLowerCase();
  const sudahUmum = (isi) => isi.jenis === 'portfolio' && !!karyaUmum?.has(kunciJudul(isi.judul));
  function catatUmum(daftar) {
    karyaUmum = new Set(daftar.filter((b) => b.bentuk === 'karya').map((b) => kunciJudul(b.judul)));
    gambarDaftar();
  }
  /** Tanda Public di daftar menyusul setelah status dari server diketahui. */
  const belumUmum = () => (sesi?.admin && karyaUmum ? items.filter(({ isi }) => isi.jenis === 'portfolio' && !sudahUmum(isi)) : []);
  function gambarUmum() {
    const n = belumUmum().length;
    el('belum-tampil').hidden = !n;
    el('belum-tampil').querySelector('span').textContent = `${n} portfolio di brankas belum tampil ke pengunjung.`;
  }
  async function muatUmum() {
    try { catatUmum((await panggil('kontenAdmin', ['portfolio'])).daftar); } catch { /* server lama: pilihannya tidak ditawarkan */ }
  }
  /** Mengubah portfolio pengunjung. ganti: [[isi lama atau null, isi baru atau null], ...] */
  async function aturUmum(ganti) {
    const { versi, daftar } = await panggil('kontenAdmin', ['portfolio']);
    let hasil = daftar.length ? daftar : KONTEN.BAWAAN.portfolio;
    const awal = hasil;
    for (const [lama, baru] of ganti) {
      const letak = [baru, lama].filter(Boolean).map((i) => hasil.findIndex((b) => b.bentuk === 'karya' && kunciJudul(b.judul) === kunciJudul(i.judul)));
      const ke = letak.find((n) => n >= 0) ?? -1;
      const pasang = baru ? [KONTEN.dariItem(baru)] : [];
      const buang = new Set(letak);
      hasil = ke < 0 ? [...hasil, ...pasang] : hasil.flatMap((b, n) => (n === ke ? pasang : buang.has(n) ? [] : [b]));
    }
    if (hasil.length === awal.length && hasil.every((b, n) => b === awal[n])) { catatUmum(daftar); return; }
    await kirimKonten(hasil, { menu: 'portfolio', versi });
  }
  /** Untuk dijalankan setelah item tersimpan: galatnya dikembalikan sebagai teks, karena itemnya sendiri sudah aman. */
  async function cobaUmum(lama, baru) {
    const g = generasi;
    const dulu = lama && sudahUmum(lama) ? lama : null;
    if (!karyaUmum || (!dulu && !baru)) return '';
    try { await aturUmum([[dulu, baru]]); return ''; } catch (err) { if (g !== generasi) throw err; return err.message; }
  }
  el('tampilkan-semua').addEventListener('click', async () => {
    const pilih = belumUmum(); const g = generasi; const tombol = el('tampilkan-semua');
    if (!pilih.length || !(await tanya('Tampilkan ke pengunjung?', `${pilih.map(({ isi }) => isi.judul).join(', ')}. Isinya bisa dibaca siapa saja tanpa login.`, 'Tampilkan')) || !sesi) return;
    tombol.disabled = true;
    try { await aturUmum(pilih.map(({ isi }) => [null, isi])); info('Portfolio sudah tampil untuk pengunjung.'); } catch (err) { if (g === generasi) info(err.message); } finally { tombol.disabled = false; }
  });
  el('pf-umum').addEventListener('click', async () => {
    const isi = milikRobot(robotDibuka)[urutanPortfolio]?.isi; const g = generasi; const tombol = el('pf-umum');
    if (!isi) return;
    const umum = sudahUmum(isi);
    if (!umum && (!(await tanya('Tampilkan ke pengunjung?', `"${isi.judul}" bisa dibaca siapa saja tanpa login.`, 'Tampilkan')) || !sesi)) return;
    tombol.disabled = true;
    try { await aturUmum([umum ? [isi, null] : [null, isi]]); info(umum ? 'Portfolio disembunyikan dari pengunjung.' : 'Portfolio sudah tampil untuk pengunjung.'); } catch (err) { if (g === generasi) info(err.message); } finally { tombol.disabled = false; }
  });

  /* Isi untuk pengunjung. Kalau server lama atau tidak terjangkau, isi bawaan tetap tampil. */
  function muatKontenSitus() { return kirim('daftarKonten').then((semua) => { KONTEN.samakan(semua); KONTEN.ingat(semua); }, () => {}); }
  /* Penghitung pengunjung: satu perangkat dihitung sekali. Yang diingat di perangkat hanya tanggal terakhir dihitung. */
  async function hitungPengunjung() {
    const KUNCI = 'veronica.kunjungan'; let terakhir = null; // null: penyimpanan dimatikan, jadi hanya melihat
    try { terakhir = localStorage.getItem(KUNCI) || ''; localStorage.setItem(KUNCI, terakhir); } catch { terakhir = null; }
    let k; try { k = await kirim('kunjungan', [terakhir]); } catch { return; } // server lama atau tidak terjangkau: panelnya tidak tampil
    if (k.hari) try { localStorage.setItem(KUNCI, k.hari); } catch { /* dihitung lagi lain kali */ }
    const angka = String(k.total).padStart(6, '0'); const papan = el('pengunjung-angka');
    papan.replaceChildren(...[...angka].map((_, i) => { const kotak = buat('i', i < angka.length - String(k.total).length ? 'nol' : ''); const pita = buat('b', '', '0123456789'); kotak.append(pita); return kotak; }));
    el('pengunjung-hari').textContent = `+${k.hariIni.toLocaleString('en-US')} today`;
    el('pengunjung').setAttribute('aria-label', `${k.total.toLocaleString('en-US')} visitors, ${k.hariIni.toLocaleString('en-US')} today`);
    el('pengunjung').hidden = false; void papan.offsetWidth; // digambar dari nol dulu, lalu angkanya berputar
    [...papan.children].forEach((kotak, i) => { const n = Number(angka[i]); const pita = kotak.firstChild; pita.style.transitionDelay = `${(angka.length - 1 - i) * 0.12}s`; pita.style.transform = `translateY(${-n * 10}%)`; });
  }
  /* Halaman masuk dan daftar: kedua panelnya bisa digeser ke tepi, supaya VERONICA terlihat utuh */
  const gerbang = [...document.querySelectorAll('.gerbang')];
  function aturPanel(tutup) {
    for (const g of gerbang) {
      g.classList.toggle('tertutup', tutup);
      for (const b of g.querySelectorAll('.engsel')) { b.setAttribute('aria-expanded', String(!tutup)); b.setAttribute('aria-label', INGGRIS(tutup ? 'Tampilkan panel' : 'Sembunyikan panel')); b.title = b.getAttribute('aria-label'); }
    }
  }
  for (const g of gerbang) for (const sisi of g.querySelectorAll('.cetak-kiri, .panel')) {
    const b = buat('button', 'engsel'); b.type = 'button'; b.append(buat('i')); b.addEventListener('click', () => aturPanel(!g.classList.contains('tertutup'))); sisi.append(b);
  }
  aturPanel(false);
  addEventListener('hashchange', () => aturPanel(false)); // pindah halaman: formulirnya selalu terlihat
  let karyaDimuat = false; let menungguKarya = false; // menunggu: judul robot masih "Memuat"
  async function muatKarya() {
    if (karyaDimuat || sesi) return;
    karyaDimuat = menungguKarya = true;
    gambarPortfolio();
    for (const jeda of [0, 1500, 4000]) { // Apps Script sesekali gagal menjawab, jadi dicoba lagi
      await new Promise((r) => { setTimeout(r, jeda); });
      try {
        const daftar = await kirim('daftarKarya');
        publik = (daftar || []).map((k, n) => ({ id: `publik-${n}`, isi: rapikan({ ...KONTEN.keItem(k), jenis: 'portfolio' }) }));
        menungguKarya = false;
        if (!sesi) gambarPortfolio();
        return;
      } catch (err) { if (err.kode !== 'JARINGAN') break; }
    }
    karyaDimuat = menungguKarya = false; // dicoba lagi saat galeri dibuka berikutnya
    if (!sesi) gambarPortfolio();
  }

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
    el('bagian-moderasi').hidden = !sesi?.admin;
    el('moderasi').open = false;
    el('daftar-moderasi').replaceChildren();
    el('status-moderasi').textContent = '';
    el('hasil-pulih').textContent = '';
    el('aktivitas').open = false;
    el('daftar-log').replaceChildren();
    el('status-log').textContent = '';
  }

  function unduh(teks, nama, type) {
    const url = URL.createObjectURL(new Blob([teks], { type }));
    const a = buat('a');
    a.href = url;
    a.download = nama;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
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
      unduh(teks, `veronica-cadangan-${new Date().toLocaleDateString('sv')}.json`, 'application/json');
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
      sesi = { ...siap.sesi, token, admin: sesi.admin };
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
    logout: 'Keluar', terkunci: 'Akun dikunci karena 5 kali gagal', moderasi: 'Meninjau Shoutbox', konten: 'Mengubah konten situs', curiga: 'Aktivitas mencurigakan',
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

  /* Halaman tamu punya alamat sendiri (#masuk, #portfolio, #about), supaya tombol kembali di HP berfungsi */
  const LAYAR = { masuk: 'Membuka halaman masuk', daftar: 'Membuka pendaftaran', portfolio: 'Membuka Portfolio', beranda: 'Kembali ke beranda' };
  const alamat = (nama) => (nama === 'beranda' ? location.pathname + location.search : `#${nama}`);
  /** Menampilkan halaman tamu sesuai alamat. nama kartu (about, profile, ...) dibuka di beranda. */
  function ruteTamu(pertama = false) {
    const nama = location.hash.slice(1); const kartu = ['about', 'profile', 'contact', 'shoutbox'].includes(nama);
    if (nama === 'masuk' || nama === 'daftar') { BERANDA.tutup(true); tampilkan(nama); return; }
    if (nama === 'portfolio') { BERANDA.tutup(true); bukaGaleri(); return; }
    if (halaman === 'beranda' && !kartu && !pertama) { BERANDA.tutup(); return; }
    if (halaman === 'brankas') { tutupPortfolio(true); aturMenu('semua'); }
    BERANDA.tutup(true); tampilkan('beranda'); if (kartu) BERANDA.buka(nama, true);
  }
  function bukaGaleri() { tampilkan('brankas'); aturMenu('portfolio', false); gambarPortfolio(); muatKarya(); }
  for (const t of document.querySelectorAll('[data-ke]')) {
    t.addEventListener('click', () => {
      const ke = t.dataset.ke;
      history.pushState({ tamu: ke }, '', alamat(ke));
      ruteTamu(true);
      MUAT.sekejap(ke === 'portfolio' ? 'menu' : 'penuh', LAYAR[ke], 600);
    });
  }
  /* --- Shoutbox. Semua pemeriksaan yang menentukan ada di server; di sini hanya kenyamanan --- */

  let tiket = null; // teka-teki anti-bot yang dikerjakan selagi pengunjung mengetik
  const ambilTiket = () => { tiket ??= kirim('tiketPesan').then(pecahkanTeka); tiket.catch(() => { tiket = null; }); return tiket; };
  const belumAktif = (err) => (err.message === 'Permintaan tidak valid.' ? 'Shoutbox belum aktif di server.' : err.message);

  function barisPesan({ nama, pesan, waktu }) {
    const li = buat('li');
    li.append(buat('b', '', nama), buat('time', '', waktu), buat('p', '', pesan));
    return li;
  }
  /* Pesan sendiri yang belum ditinjau hanya terlihat oleh pengirimnya, di tab ini saja */
  const RIWAYAT = 'veronica.pesan-saya';
  const pesanSaya = () => { try { const d = JSON.parse(sessionStorage.getItem(RIWAYAT)); return Array.isArray(d) ? d : []; } catch { return []; } };
  const simpanPesanSaya = (daftar) => { try { sessionStorage.setItem(RIWAYAT, JSON.stringify(daftar.slice(0, 10))); } catch { /* penyimpanan dimatikan: cukup tidak diingat */ } };
  const satuBaris = (teks) => teks.normalize('NFC').replace(/\s+/g, ' ').trim();
  let pesanTampil = [];
  function gambarPesan() {
    const menunggu = pesanSaya().filter((s) => !pesanTampil.some((p) => p.nama === s.nama && p.pesan === s.pesan));
    simpanPesanSaya(menunggu);
    el('daftar-pesan').replaceChildren(...menunggu.map((p) => {
      const li = barisPesan(p); li.dataset.status = 'tunggu'; li.append(buat('span', 'tanda', 'Awaiting review, only visible to you')); return li;
    }), ...pesanTampil.map(barisPesan));
    el('status-pesan').textContent = menunggu.length || pesanTampil.length ? '' : 'No messages yet. Be the first.';
  }
  async function muatPesan() {
    el('status-pesan').textContent = 'Loading messages…';
    try {
      pesanTampil = await kirim('daftarPesan');
      gambarPesan();
    } catch (err) {
      el('status-pesan').textContent = INGGRIS(belumAktif(err));
    }
  }
  document.addEventListener('veronica:depan', ({ detail: { menu } }) => { if (menu === 'shoutbox' && !sesi) muatPesan(); });
  el('form-pesan').addEventListener('focusin', () => { ambilTiket().catch(() => {}); });
  el('pesan-isi').addEventListener('input', () => { el('pesan-sisa').textContent = `${[...el('pesan-isi').value].length} of 280 characters, no links or contact details.`; });
  pasangForm('form-pesan', 'Mengirim…', async () => {
    const berhasil = el('form-pesan').querySelector('.berhasil'); berhasil.textContent = '';
    const isi = { nama: el('pesan-nama').value, pesan: el('pesan-isi').value, hp: el('pesan-hp').value, email: el('pesan-email').value, situs: el('pesan-situs').value };
    if (!isi.nama.trim() || !isi.pesan.trim()) throw new Error('Please fill in your name and message first.');
    const coba = async () => { try { return await kirim('kirimPesan', [{ ...isi, ...(await ambilTiket()) }]); } finally { tiket = null; } };
    try {
      await coba();
    } catch (err) {
      if (err.kode !== 'TEKA') throw new Error(belumAktif(err));
      const baru = ambilTiket(); await baru; // tiketnya kedaluwarsa atau terlalu cepat: ambil yang baru, tunggu sebentar
      await new Promise((r) => { setTimeout(r, 3200); });
      await coba();
    }
    const waktu = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 16);
    simpanPesanSaya([{ nama: satuBaris(isi.nama), pesan: satuBaris(isi.pesan), waktu }, ...pesanSaya()]);
    gambarPesan(); el('daftar-pesan').scrollTop = 0;
    el('pesan-isi').value = '';
    el('pesan-sisa').textContent = 'Up to 280 characters, no links or contact details.';
    berhasil.textContent = 'Sent. Others will see it once the admin has reviewed it.';
  });

  async function muatModerasi() {
    const g = generasi;
    el('status-moderasi').textContent = 'Memuat pesan…';
    try {
      const daftar = await panggil('pesanAdmin');
      const tunggu = daftar.filter((p) => p.status === 'tunggu').length;
      el('status-moderasi').textContent = daftar.length ? `${tunggu} menunggu ditinjau, ${daftar.length - tunggu} sudah tampil.` : 'Belum ada pesan.';
      el('daftar-moderasi').replaceChildren(...daftar.map((p) => {
        const li = barisPesan(p); li.dataset.status = p.status;
        const kontak = [p.hp && `HP: ${p.hp}`, p.email && `Email: ${p.email}`].filter(Boolean);
        if (kontak.length) li.append(buat('p', 'kontak-pengirim', kontak.join(' · ')));
        const aksi = buat('div', 'aksi');
        for (const [teks, jadi, kelas] of [p.status === 'tunggu' ? ['Setujui', 'tampil', 'biasa'] : ['Sembunyikan', 'tunggu', 'biasa'], ['Hapus', 'hapus', 'hapus']]) {
          const t = buat('button', kelas, teks); t.type = 'button';
          t.addEventListener('click', async () => {
            for (const x of aksi.children) x.disabled = true;
            try { await panggil('aturPesan', [p.id, jadi]); await muatModerasi(); } catch (err) { if (g === generasi) { el('status-moderasi').textContent = err.message; for (const x of aksi.children) x.disabled = false; } }
          });
          aksi.append(t);
        }
        li.append(aksi);
        return li;
      }));
    } catch (err) {
      if (g === generasi) el('status-moderasi').textContent = err.message;
    }
  }
  el('moderasi').addEventListener('toggle', () => { if (el('moderasi').open && sesi?.admin) muatModerasi(); });

  // Kapsul di beranda sudah selesai mengubah wujud VERONICA
  document.addEventListener('veronica:depan', ({ detail: { menu } }) => {
    if (sesi || location.hash === `#${menu}`) return; // dibuka dari alamatnya
    const tujuan = menu === 'multiverse' ? 'masuk' : menu;
    history.pushState({ tamu: tujuan }, '', alamat(tujuan));
    if (LAYAR[tujuan]) { ruteTamu(); MUAT.sekejap(tujuan === 'portfolio' ? 'menu' : 'penuh', LAYAR[tujuan], 600); }
  });
  let mundur = false; // tombol yang ditekan berkali-kali tidak boleh mundur sampai keluar dari situs
  window.addEventListener('popstate', () => { mundur = false; });
  function tutupKartuDepan() {
    if (mundur || !BERANDA.terbuka() || document.querySelector('.beranda').dataset.fase === 'pulang') return;
    if (history.state?.tamu) { mundur = true; history.back(); } // popstate yang menutupnya
    else { history.replaceState(null, '', alamat('beranda')); BERANDA.tutup(); }
  }
  for (const t of document.querySelectorAll('[data-tutup-kartu]')) t.addEventListener('click', tutupKartuDepan);
  document.querySelector('.beranda').addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.beranda').dataset.fase === 'isi') tutupKartuDepan(); });
  el('tombol-atur').addEventListener('click', async () => {
    if (halaman === 'pengaturan' || !(await bolehTinggalkan()) || !sesi) return;
    if (halaman === 'brankas') history.pushState({ sub: true }, '');
    bersihkanPengaturan();
    tampilkan('pengaturan');
    MUAT.sekejap('menu', 'Membuka Pengaturan', 600);
  });
  for (const t of document.querySelectorAll('[data-lihat]')) {
    t.addEventListener('click', () => {
      const input = el(t.dataset.lihat);
      const terlihat = input.type === 'text';
      input.type = terlihat ? 'password' : 'text';
      t.textContent = kata(terlihat ? 'Lihat' : 'Tutup');
    });
  }
  for (const k of document.querySelectorAll('[data-kekuatan]')) {
    el(k.dataset.kekuatan).addEventListener('input', () => tampilkanKekuatan(k));
  }

  const luncur = !location.hash && BERANDA.siagakan(); // kapsul menu diluncurkan dari tubuh VERONICA setelah layar memuat selesai
  ruteTamu(true);
  muatKontenSitus();
  setTimeout(hitungPengunjung, 1200);
  setTimeout(muatKarya, 2500); // supaya galeri langsung berisi saat dibuka
  MUAT.penuhi().then((ya) => { if (ya) MUAT.batal(); if (luncur) BERANDA.luncurkan(); });
}

/** Klik kanan memunculkan hak cipta. Kolom isian tetap memakai menu browser, supaya bisa menempel password. */
function pasangHakCipta() {
  const kartu = document.getElementById('hak-cipta'); if (!kartu.showPopover) return;
  let jeda; const tutup = () => { clearTimeout(jeda); if (kartu.matches(':popover-open')) kartu.hidePopover(); };
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    e.preventDefault(); tutup(); kartu.showPopover();
    const { offsetWidth: l, offsetHeight: t } = kartu; const muat = (x, ukuran, layar) => Math.max(8, Math.min(x, layar - ukuran - 8));
    kartu.style.left = `${muat(e.clientX + 4, l, innerWidth)}px`; kartu.style.top = `${muat(e.clientY + 4, t, innerHeight)}px`;
    jeda = setTimeout(tutup, 4000);
  });
  for (const n of ['pointerdown', 'wheel', 'keydown', 'hashchange', 'blur', 'resize']) addEventListener(n, tutup, { capture: true, passive: true });
}

if (typeof document !== 'undefined') { mulaiTampilan(); pasangHakCipta(); }
if (typeof module !== 'undefined') {
  module.exports = {
    ITERASI, HURUF, buatSalt, turunkanKunci, enkripsi, dekripsi, kirim, masuk, daftarkan, pecahkanTeka, periksaMaster, keBase64, dariBase64,
    buatPassword, kekuatan, saringItem, urlAman, sisaBuka, rapikan,
    buatCadangan, bukaCadangan, itemBelumAda, siapkanGantiMaster,
  };
}
