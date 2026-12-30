/* Halaman depan untuk pengunjung: enam kapsul menu melayang mengelilingi VERONICA. Kapsul yang dipilih terbang
   masuk ke reaktornya, VERONICA berubah wujud, lalu kartunya terbentang. Ditutup: semuanya berjalan mundur.
   Mesin gambar, wujud, dan pegasnya milik kapal3d.js; bentuk kapsulnya di robot.js; isi kartunya di index.html.
   Berkas ini tidak pernah menerima isi brankas. */
'use strict';
const BERANDA = (() => {
  const halaman = document.querySelector('.beranda'); const nav = halaman.querySelector('.kapsul');
  const { DATA, BENTUK, TURUN, NAMA, pegas, buatModel, buatMesin, bacaCahaya, modelUtama, suara } = KAPAL3D;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const diSamping = matchMedia('(min-width: 900px), (max-height: 480px)'); // letak kartu, sama dengan di style.css
  // Wujud VERONICA untuk tiap menu, memakai nama wujud di kapal3d.js. Urutannya: tiga di kiri, tiga di kanan
  const MENU = [['about', 'semua'], ['profile', 'login'], ['portfolio', 'portfolio'], ['contact', 'kartu'], ['multiverse', 'catatan'], ['shoutbox', 'favorit']];
  const N = MENU.length; const CINCIN = 1; const KAPSUL = 2; const HIASAN = 3; const PERCIK = HIASAN + N;
  const tombol = MENU.map(([id]) => nav.querySelector(`[data-menu="${id}"]`));
  const kartuMenu = (i) => halaman.querySelector(`[data-kartu="${MENU[i]?.[0]}"]`);

  const kanvas = document.createElement('canvas');
  kanvas.className = 'beranda-3d'; kanvas.setAttribute('aria-hidden', 'true');
  halaman.append(kanvas);
  let mesin = null; let bagian = null; let gagal = false;

  /* ---- Model: VERONICA, cincin landasan, badan kapsul, enam hiasan ---- */
  function gabung() {
    const model = [modelUtama(), buatModel(ROBOT.cincin), ...ROBOT.KAPSUL.map((f) => buatModel(f)), buatModel(ROBOT.percik)];
    const satukan = (nama, Jenis) => { const h = new Jenis(model.reduce((s, m) => s + m[nama].length, 0)); let a = 0; for (const m of model) { h.set(m[nama], a); a += m[nama].length; } return h; };
    const hasil = { bidang: satukan('bidang', Float32Array), garis: satukan('garis', Float32Array), api: satukan('api', Float32Array), tepi: satukan('tepi', Uint8Array) };
    let [a, b, c] = [0, hasil.bidang.length / DATA, (hasil.bidang.length + hasil.garis.length) / DATA];
    bagian = model.map((m) => {
      const p = { bidang: [a, m.bidang.length / DATA], garis: [b, m.garis.length / DATA], api: [c, m.api.length / DATA] };
      a += p.bidang[1]; b += p.garis[1]; c += p.api[1]; return p;
    });
    return hasil;
  }
  function cahaya(jumlah) {
    const hasil = new Uint8Array(jumlah * 2).fill(255); hasil.set(bacaCahaya(bagian[0].bidang[1]));
    const c = typeof CAHAYA_KAPAL === 'undefined' ? null : CAHAYA_KAPAL[ROBOT.RANCANGAN.length + 1]; const [awal, titik] = bagian[KAPSUL].bidang;
    if (c?.titik === titik) { const isi = atob(c.data); for (let i = 0; i < titik; i++) { const v = isi.charCodeAt(i); hasil[(awal + i) * 2] = (v >> 4) * 17; hasil[(awal + i) * 2 + 1] = (v & 15) * 17; } }
    return hasil;
  }
  function pasang() {
    if (mesin || gagal) return;
    const mati = () => { mesin = null; gagal = true; kanvas.remove(); halaman.classList.add('tanpa-3d'); };
    mesin = buatMesin(kanvas, () => ({ model: gabung(), cahaya, peta: [2048, 1536] }));
    if (!mesin) { mati(); return; }
    kanvas.addEventListener('webglcontextlost', mati);
  }

  /* ---- Keadaan ---- */
  let lebar = 0; let tinggi = 0; let ruang = 0; let susut = 1; // ruang: tinggi halaman; kanvasnya (tinggi) lebih panjang supaya apinya tidak terpotong
  let mutu = 1; let bingkai = 0; let lama = 0; let batas = 9;
  let fase = 'diam'; let waktu = 0; let dipilih = -1; let tampil = false; let kartu = null; // fase: luncur, diam, pergi, isi, pulang
  let wujud = 'semua'; const bentuk = [...BENTUK.semua]; const lajuBentuk = bentuk.map(() => 0);
  let api = 0; let cerai = 0; let turun = 0; let dekat = -1; let fokus = -1; let mata = [0, 0]; const kursor = { x: 0, y: 0, ada: false };
  let sebelum = null; let cuplikan = 3; let tertunda = 0; let ledakan = [];
  const besar = new Float32Array(N).fill(1); const buka = new Float32Array(N); const putaran = Float32Array.from({ length: N }, (_, i) => i * 1.3); const laju = new Float32Array(N).fill(0.8);
  const halus = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  const antara = (a, b, t) => a + (b - a) * t;
  /* Peluncuran saat situs dibuka: sistem menyala, modul merenggang, lalu kapsul dilontarkan satu per satu bergantian kiri dan kanan */
  const LONTAR = [0, 2, 4, 1, 3, 5].map((ke) => 1.85 + ke * 0.25); const TERBANG = 1.05; const SELESAI = 4.35; let tahan = false; let percepat = 1;
  const RENGGANG = BENTUK.semua.map((v, i) => (i === 3 ? 1.15 : i === 2 ? 0.16 : i === 5 ? 0.35 : v));
  const BUKA = 1.5; const PULANG = 1.5; const LINTAS = { portfolio: 1.75, multiverse: 2.25 }; // detik; dua menu ini membuka halaman, bukan kartu
  const ANGGUK = 0.27; const LANTAI = -7.2;

  /* ---- Letak ---- */
  const rumah = () => { const s = Math.min(ruang * 0.52 / 13, lebar * 0.42 / 11, 34); return { x: lebar / 2, y: ruang * 0.49, s }; };
  /** Tempat VERONICA berdiri selama kartu terbuka: di tepi kiri kartu, atau di atasnya pada layar tegak. */
  function samping() {
    if (diSamping.matches) { const kiri = lebar * 0.34; const s = Math.min(ruang * 0.70 / 13, kiri / 12.5, 38) * susut; return { x: kiri - s / susut * 5.2, y: ruang * 0.5, s }; }
    const atas = Math.max(96, Math.min(200, innerHeight * 0.23)); return { x: lebar / 2, y: atas * 0.50, s: Math.min(atas / 14.5, lebar / 15) };
  }
  /** Letak kapsul: mengitari VERONICA dengan ayunan orbit yang pelan. */
  function letak(i, detik) {
    const kiri = i < 3; const b = i % 3; const jari = Math.min(lebar / 2 - Math.max(56, Math.min(lebar * 0.13, 88)), Math.max(lebar * 0.27, ruang * 0.60), ruang * 0.95);
    const s = Math.min(ruang * 0.235, lebar * 0.21, 132) / 6.2; const t = tenang.matches ? 0 : detik; const f = t * 0.42 + i * 1.05; const d = Math.min(ruang, lebar) * 0.016;
    return { x: lebar / 2 + (kiri ? -1 : 1) * jari * (lebar < 600 ? [0.90, 1, 0.88] : [0.80, 1, 0.86])[b] + Math.cos(f) * d * 1.4, y: ruang * (kiri ? [0.205, 0.495, 0.80] : [0.19, 0.48, 0.785])[b] + Math.sin(f) * d + Math.sin(t * 1.1 + i * 2) * s * 0.12, s: s * (1 + 0.035 * Math.sin(f)) };
  }

  /* ---- Memilih, membuka kartu, dan kembali ---- */
  function pilih(i) {
    if (fase !== 'diam' || i < 0) return;
    dipilih = i; waktu = 0; tampil = false; kartu = null; dekat = fokus = -1;
    halaman.dataset.fase = 'pergi'; nav.inert = true; suara('part');
    const [id] = MENU[i];
    if (tenang.matches || !mesin) { ubahWujud(MENU[i][1], true); fase = 'isi'; sampai(); mulai(); return; }
    fase = 'pergi'; suara('terbang'); ledakan = [[0.60, 1], [1.38, 0.8]];
    clearTimeout(tertunda); tertunda = setTimeout(sampai, (LINTAS[id] || BUKA) * 1000); // tepat waktu walau gambarnya tersendat
    mulai();
  }
  function ubahWujud(nama, langsung = false) {
    if (wujud === nama && !langsung) return;
    wujud = nama; suara('wujud');
    if (langsung) BENTUK[nama].forEach((v, i) => { bentuk[i] = v; lajuBentuk[i] = 0; });
    halaman.querySelector('.mode').textContent = NAMA[nama];
    for (const b of halaman.querySelectorAll('[data-coba]')) b.setAttribute('aria-pressed', b.dataset.coba === nama);
  }
  /** Perubahan wujud selesai: kartunya terbentang, atau halamannya berpindah (diurus app.js). */
  function sampai() {
    if (tampil || dipilih < 0) return;
    tampil = true; const a = kartuMenu(dipilih); const [id] = MENU[dipilih];
    if (a) {
      halaman.dataset.fase = 'isi'; a.hidden = false; a.classList.remove('gulung');
      a.querySelector('.gulir').scrollTop = 0; a.querySelector('h1').focus({ preventScroll: true });
    }
    document.dispatchEvent(new CustomEvent('veronica:depan', { detail: { menu: id } }));
  }
  /** Menyembunyikan kapsul sampai luncurkan() dipanggil. false kalau peluncurannya dilewati. */
  function siagakan() {
    if (tenang.matches || gagal) return false;
    fase = 'luncur'; waktu = 0; tahan = true; nav.inert = true; halaman.dataset.fase = 'luncur'; return true;
  }
  function luncurkan() {
    if (fase !== 'luncur') return;
    if (!mesin || halaman.hidden) { selesaiLuncur(); return; }
    tahan = false; waktu = 0; percepat = 1; batas = 9; api = 0; lama = performance.now(); halaman.querySelector('.mode').textContent = 'Aktivasi';
    ledakan = [[1.28, 0.9], ...LONTAR.map((t) => [t, 0.34])]; suara('wujud'); mulai();
  }
  function selesaiLuncur() {
    fase = 'diam'; tahan = false; waktu = 0; ledakan = []; nav.inert = false; halaman.dataset.fase = 'diam'; halaman.querySelector('.mode').textContent = NAMA[wujud]; mulai();
  }
  for (const jenis of ['pointerdown', 'keydown']) halaman.addEventListener(jenis, () => { if (fase === 'luncur' && !tahan) percepat = 4; }); // tidak sabar: dipercepat
  function tutupKartu() { for (const a of halaman.querySelectorAll('[data-kartu]')) { a.hidden = true; a.classList.remove('gulung'); } }
  function pulang(langsung = false) {
    if (fase === 'luncur' && langsung && !tahan) selesaiLuncur();
    if (dipilih < 0) return;
    clearTimeout(tertunda); const i = dipilih; const a = kartuMenu(i); nav.inert = false;
    if (langsung || tenang.matches || !mesin) {
      tutupKartu(); fase = 'diam'; dipilih = -1; cerai = 0; sebelum = null; ubahWujud('semua', true); halaman.dataset.fase = 'diam';
    } else {
      if (a && !a.hidden) { a.classList.add('gulung'); tertunda = setTimeout(tutupKartu, 230); }
      if (fase === 'pergi') { tutupKartu(); }
      fase = 'pulang'; waktu = 0; halaman.dataset.fase = 'pulang'; suara('mendarat'); ledakan = [[1.12, 0.8]];
    }
    if (!langsung) tombol[i].focus({ focusVisible: false, preventScroll: true });
    mulai();
  }
  tombol.forEach((b, i) => {
    b.addEventListener('click', () => pilih(i));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') dekat = i; mulai(); });
    b.addEventListener('pointerleave', () => { dekat = -1; });
    b.addEventListener('focus', () => { fokus = b.matches(':focus-visible') ? i : -1; mulai(); });
    b.addEventListener('blur', () => { fokus = -1; });
  });
  halaman.addEventListener('pointermove', (e) => { const k = halaman.getBoundingClientRect(); kursor.x = e.clientX - k.left; kursor.y = e.clientY - k.top; kursor.ada = e.pointerType === 'mouse'; mulai(); });
  halaman.addEventListener('pointerleave', () => { kursor.ada = false; });
  // Di kartu Profile pengunjung bisa mencoba keenam wujudnya
  for (const b of halaman.querySelectorAll('[data-coba]')) b.addEventListener('click', () => {
    if (wujud === b.dataset.coba) return;
    ubahWujud(b.dataset.coba, tenang.matches); lajuBentuk[6] += 9; ledakan = [[waktu + 0.15, 0.7]]; mulai();
  });

  /* ---- Gambar ---- */
  function arah(hadap, angguk, guling) {
    const [a, b, c, d, e, f] = [Math.cos(hadap), Math.sin(hadap), Math.cos(angguk), Math.sin(angguk), Math.cos(guling), Math.sin(guling)];
    return [[a, d * b, -c * b], [0, c, d], [b, -d * a, c * a]].flatMap(([x, y, z]) => [x * e - y * f, x * f + y * e, z]);
  }
  function lintasan(K, t) {
    if (t <= K[0][0]) return K[0].slice(1);
    let i = K.findIndex((k) => k[0] >= t); if (i < 0) return K[K.length - 1].slice(1); i = Math.max(1, i);
    const [a, b] = [K[i - 1], K[i]]; const l = b[0] - a[0]; const u = (t - a[0]) / l; const p = K[i - 2]; const n = K[i + 1]; const [u2, u3] = [u * u, u * u * u];
    return a.slice(1).map((v, j) => {
      const m0 = p ? (b[j + 1] - p[j + 1]) / (b[0] - p[0]) * l : 0; const m1 = n ? (n[j + 1] - a[j + 1]) / (n[0] - a[0]) * l : 0;
      return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[j + 1] + (u3 - u2) * m1;
    });
  }

  /** VERONICA saat ini, sebagai deretan angka supaya bisa dicampur untuk blur gerak: x, y, s, hadap, angguk, guling, turun, api, cerai, lalu sembilan angka bentuk. */
  function keadaan(detik) {
    const r = rumah(); const q = samping(); const w = waktu; const ayun = tenang.matches ? 0 : 1; const id = MENU[dipilih]?.[0];
    let [x, y, s, guling, putar] = [r.x, r.y, r.s, 0, 0]; let siap = 0;
    if (fase === 'luncur') {
      [y, s] = lintasan([[0, r.y + r.s * 1.1, r.s * 0.94], [1.2, r.y + r.s * 0.5, r.s * 0.97], [1.62, r.y - r.s * 0.5, r.s * 1.04], [3.4, r.y - r.s * 0.25, r.s * 1.03], [SELESAI, r.y, r.s]], w);
      siap = Math.sin(Math.max(0, Math.min(1, (w - 0.95) / 0.75)) * Math.PI) * 0.20; putar = 2 * Math.PI * halus((w - 1.5) / 2.5) + 0.22 * Math.sin(Math.max(0, Math.min(1, (w - 0.7) / 0.8)) * 2 * Math.PI);
      LONTAR.forEach((t, i) => { const d = (w - t) / 0.34; if (d > 0 && d < 1) { x += (i < 3 ? 1 : -1) * Math.sin(d * Math.PI) * s * 0.30; guling += (i < 3 ? 1 : -1) * Math.sin(d * Math.PI) * 0.035; } }); // tersentak ke arah berlawanan
      if (w > 1.05 && w < 1.40) x += Math.sin(w * 95) * s * 0.05;
    }
    if (fase === 'pergi' && kartuMenu(dipilih)) {
      const sisi = diSamping.matches ? 1 : 0;
      [x, y, s, guling] = lintasan([[0, r.x, r.y, r.s, 0], [0.34, r.x, r.y + r.s * 0.5, r.s * 0.97, 0], [0.66, r.x, r.y - r.s * 0.35, r.s * 1.08, 0], [1.05, antara(r.x, q.x, 0.30), antara(r.y, q.y, 0.5) - r.s * 1.1, antara(r.s, q.s, 0.45), 0.24 * sisi], [1.62, q.x, q.y, q.s, 0]], w);
      putar = 2 * Math.PI * halus((w - 0.42) / 1.12);
    } else if (fase === 'pergi') { // Portfolio dan Multiverse: berubah wujud di tempat, lalu pergi ke halaman lain
      const gerbang = id === 'multiverse';
      [x, y, s] = lintasan(gerbang
        ? [[0, r.x, r.y, r.s], [0.34, r.x, r.y + r.s * 0.4, r.s * 0.97], [0.95, r.x, r.y - r.s * 2.2, r.s * 1.02], [1.32, r.x, r.y + r.s * 0.5, r.s * 1.06], [1.60, r.x, r.y, r.s * 1.06], [2.25, r.x, r.y + r.s * 1.2, r.s * 2.3]]
        : [[0, r.x, r.y, r.s], [0.34, r.x, r.y + r.s * 0.5, r.s * 0.97], [0.80, r.x, r.y - r.s * 0.5, r.s * 1.10], [1.40, r.x, r.y, r.s * 1.05], [1.75, r.x, r.y, r.s * 1.12]], w);
      putar = 2 * Math.PI * halus((w - 0.42) / 1.0);
    } else if (fase === 'isi') { if (kartuMenu(dipilih)) [x, y, s] = [q.x, q.y, q.s]; } else if (fase === 'pulang') {
      [x, y, s, guling] = lintasan([[0, q.x, q.y, q.s, 0], [0.22, q.x, q.y + q.s * 0.4, q.s, 0], [0.72, antara(q.x, r.x, 0.62), antara(q.y, r.y, 0.6) - r.s * 1.2, antara(q.s, r.s, 0.6), diSamping.matches ? -0.22 : 0], [1.12, r.x, r.y + r.s * 0.22, r.s * 1.02, 0], [PULANG, r.x, r.y, r.s, 0]], w);
      putar = -2 * Math.PI * halus((w - 0.12) / 1.0);
    }
    y += Math.sin(detik * 1.15) * s * 0.17 * ayun; x += Math.sin(detik * 0.63) * s * 0.09 * ayun;
    if (fase === 'pergi' && w > 0.30 && w < 0.72) x += Math.sin(w * 95) * s * 0.07; // bergetar saat kapsul masuk ke reaktornya
    let [hadap, angguk] = [bentuk[6] + putar + Math.sin(detik * 0.55) * 0.13 * ayun + mata[0], bentuk[7] + siap + Math.cos(detik * 0.41) * 0.04 * ayun + mata[1]];
    if (fase === 'isi' && kartuMenu(dipilih) && ayun) { // geraknya sendiri di samping kartu, menurut wujudnya
      const m = halus((w - 1.6) / 0.8);
      if (wujud === 'semua') { hadap += (0.55 + Math.sin(detik * 0.8) * 0.22) * m; angguk += Math.sin(detik * 1.2) * 0.05 * m; }
      if (wujud === 'login') { hadap += 0.42 * m; guling += Math.sin(detik * 1.5) * 0.045 * m; y += Math.abs(Math.sin(detik * 1.5)) * s * -0.14 * m; }
      if (wujud === 'favorit') guling += detik * 0.32 % (2 * Math.PI) * m;
      if (wujud === 'portfolio') angguk += Math.sin(detik * 0.9) * 0.10 * m;
    }
    return [x, y, s, hadap, angguk, guling, turun, api, cerai, ...bentuk];
  }

  /** Kapsul yang sedang dilontarkan: keluar dari sela modul, melengkung ke atas, lalu melambat di orbitnya. */
  function lontaran(p, i, w, tengah) {
    const u = (w - LONTAR[i]) / TERBANG; if (u <= 0) return null; if (u >= 1) return p;
    const r = rumah(); const e = 1 - (1 - u) ** 2.5; const v = 1 - e; const [cx, cy] = [antara(r.x, p.x, 0.62), Math.min(r.y, p.y) - ruang * 0.16];
    p.x = v * v * r.x + 2 * v * e * cx + e * e * p.x; p.y = v * v * (r.y - r.s * 0.6) + 2 * v * e * cy + e * e * p.y;
    p.s *= antara(0.34, 1, halus(e * 1.15)) * (1 + 0.16 * Math.sin(e * Math.PI)); p.hadap += (1 - e) * 4 * Math.PI * -tengah; p.guling = tengah * Math.sin(e * Math.PI) * 0.6; p.api = 1.1 + 8 * (1 - u); p.buka = halus((u - 0.45) / 0.25) * (1 - halus((u - 0.72) / 0.28));
    p.depan = e > 0.16; p.u = u; return p;
  }
  /** Letak kapsul ke-i dan keadaannya. */
  function kapsul(i, detik) {
    const p = { i, ...letak(i, detik), kuat: 1, api: 1.1 + buka[i] * 2.4, buka: buka[i], putar: putaran[i], guling: 0, detik };
    const tengah = i < 3 ? 1 : -1; const ayun = tenang.matches ? 0 : 1;
    p.s *= besar[i]; p.hadap = tengah * 0.30 + Math.sin(detik * 0.6 + i * 1.7) * 0.16 * ayun; p.angguk = 0.10 + Math.sin(detik * 0.47 + i) * 0.07 * ayun;
    if (fase === 'diam') return p;
    const w = waktu; const r = rumah();
    if (fase === 'luncur') return lontaran(p, i, w, tengah);
    if (i === dipilih) { // terbang melengkung lewat atas, menyusut, lalu masuk ke reaktor
      const u = fase === 'pergi' ? halus((w - 0.10) / 0.52) : fase === 'pulang' ? 1 - halus((w - 0.52) / 0.72) : 1;
      if (u >= 1) return null;
      const [cx, cy] = [antara(p.x, r.x, 0.62), Math.min(p.y, r.y) - tinggi * 0.13]; const v = 1 - u;
      p.x = v * v * p.x + 2 * v * u * cx + u * u * r.x; p.y = v * v * p.y + 2 * v * u * cy + u * u * r.y;
      p.s *= (1 + 0.30 * Math.sin(Math.min(1, u * 1.4) * Math.PI)) * antara(1, 0.30, u ** 2.2); p.hadap += u * u * 2 * Math.PI * tengah; p.api = 1.5 + 6 * Math.sin(u * Math.PI); p.guling = -tengah * Math.sin(u * Math.PI) * 0.55; p.buka = Math.max(p.buka, Math.sin(Math.min(1, u * 1.6) * Math.PI));
      p.depan = true; return p;
    }
    // Yang lain meredup dan menyingkir sedikit, lalu hilang selama kartu terbuka
    const redup = fase === 'pergi' ? 0.72 * halus(w / 0.35) + 0.28 * halus((w - 0.95) / 0.45) : fase === 'pulang' ? 1 - halus((w - 0.60 - (i % 3) * 0.08) / 0.55) : 1;
    p.kuat = 1 - redup; p.x -= tengah * redup * lebar * 0.05; p.s *= 1 - redup * 0.22;
    return p.kuat > 0.01 ? p : null;
  }

  const T = new Float32Array(256); for (let k = 0; k < 16; k++) T.set(ROBOT.SATU, k * 16);
  const PETAK_KAPAL = [0, 0, 0.5, 2 / 3]; const PETAK = [[2, 0], [3, 0], [2, 1], [3, 1], [2, 2], [3, 2]].map(([a, b]) => [a / 4, b / 3, 0.25, 1 / 3]); // pembagian peta bayangan
  const lepasModul = new Float32Array(16); let giliran = 0; let terisi = 0;
  /** Mode Modul lepas: keempat modul terbang ke sudut kartu dan menahannya. */
  function hitungCerai(v, r) {
    lepasModul.fill(0); const m = v[8]; if (m < 0.001 || !kartu) return;
    const S = v[2] * v[17]; const kecil = 0.60 * m; const tepi = 6;
    const sudut = [[kartu.x1 - tepi, kartu.y1 - tepi], [kartu.x1 - tepi, kartu.y0 + tepi], [kartu.x0 + tepi, kartu.y0 + tepi], [kartu.x0 + tepi, kartu.y1 - tepi]];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2; const di = (p) => [0, 1, 2].map((k) => r[k] * p[0] + r[3 + k] * p[1] + r[6 + k] * p[2]);
      const c = di([Math.sin(a) * 4.3, -0.4, Math.cos(a) * 4.3]); const b = a + v[14]; const j = 4.3 + v[12]; const q = di([Math.sin(b) * j, -0.4, Math.cos(b) * j]);
      const u = halus(m * 1.45 - [0.45, 0.30, 0, 0.15][i]); const tuju = [(sudut[i][0] - v[0]) / S, (v[1] - sudut[i][1]) / S + v[6], 1.2];
      for (let k = 0; k < 3; k++) lepasModul[i * 4 + k] = (tuju[k] - antara(q[k], c[k], kecil)) * u + (k === 2 ? Math.sin(u * Math.PI) * 5 : 0);
      lepasModul[i * 4 + 3] = 0.60 * u;
    }
  }

  function gambarkan(kini) {
    const { gl, uGerak, uKartu, uCerai, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, bayangan, peta } = mesin;
    const detik = kini / 1000; const r = kanvas.width / lebar; const kini9 = keadaan(detik); const a = kartuMenu(dipilih);
    if (a && !a.hidden) { const k = a.getBoundingClientRect(); const o = kanvas.getBoundingClientRect(); kartu = { x0: k.left - o.left, y0: k.top - o.top, x1: k.right - o.left, y1: k.bottom - o.top }; }
    const daftar = []; for (let i = 0; i < N; i++) { const p = kapsul(i, detik); if (p) daftar.push(p); }
    gl.uniform2f(uSaja, -9, -9); gl.uniform2f(uSorot, -9, -9); gl.uniform1f(uTurun, 0); gl.uniform1f(uLantai, 0); gl.uniform1f(uB, batas); gl.uniform1f(uMerah, 0.35); gl.uniform4f(uKartu, 0, 0, 0, 0);
    gl.uniform1f(uWaktu, tenang.matches ? 0 : detik % 600);
    const badan = (no) => gl.drawArrays(gl.TRIANGLES, ...bagian[no].bidang);
    const wujudKapal = (v) => { const m = arah(v[3], v[4], v[5]); gl.uniform4f(uSendi, v[9], v[10], v[11], v[12]); gl.uniform2f(uLepas, v[13], v[14]); gl.uniformMatrix3fv(uR, false, m); return m; };
    const wujudKapsul = (p) => { gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); ROBOT.gerakKapsul(T, p.detik, p.putar, p.buka, p.i); gl.uniform4fv(uGerak, T); gl.uniformMatrix3fv(uR, false, arah(p.hadap, p.angguk, p.guling)); };
    if (bayangan) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bayangan); gl.enable(gl.SCISSOR_TEST); gl.colorMask(false, false, false, false);
      gl.uniform1f(uBayang, 1); gl.uniform1f(uPilih, 2);
      const keMana = ([x, y, l, t]) => { const k = [x * 2048, y * 1536, l * 2048, t * 1536]; gl.viewport(...k); gl.scissor(...k); gl.clear(gl.DEPTH_BUFFER_BIT); };
      keMana(PETAK_KAPAL); wujudKapal(kini9); badan(0);
      // Kapsul bergerak pelan: bayangannya cukup diperbarui dua per gambar, kecuali yang sedang terbang
      giliran = (giliran + 2) % N;
      for (const p of daftar) { if (terisi > 3 && !p.depan && p.i !== giliran && p.i !== giliran + 1) continue; keMana(PETAK[p.i]); wujudKapsul(p); badan(KAPSUL); badan(HIASAN + p.i); }
      terisi++; gl.disable(gl.SCISSOR_TEST); gl.uniform1f(uBayang, 0); gl.uniform1f(uPilih, 0); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, peta);
    }
    gl.viewport(0, 0, kanvas.width, kanvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const taruh = (x, y, s, dx = 0, dy = 0) => { gl.uniform2f(uO, x / lebar * 2 - 1 + dx, 1 - y / tinggi * 2 + dy); gl.uniform2f(uS, 2 * s / lebar, 2 * s / tinggi); };
    const semburan = (no, kuat) => { if (batas > -6) return; gl.depthMask(false); gl.uniform1f(uKuat, kuat); gl.drawArrays(gl.TRIANGLES, ...bagian[no].api); gl.depthMask(true); };
    const gambarKapsul = (p, dx = 0, dy = 0) => {
      gl.clear(gl.DEPTH_BUFFER_BIT); wujudKapsul(p); taruh(p.x, p.y, p.s, dx, dy); gl.uniform4f(uPetak, ...PETAK[p.i]); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, p.api * 0.55);
      badan(KAPSUL); badan(HIASAN + p.i); if (batas > -9) { gl.drawArrays(gl.LINES, ...bagian[KAPSUL].garis); gl.drawArrays(gl.LINES, ...bagian[HIASAN + p.i].garis); } semburan(KAPSUL, p.kuat);
    };
    const gambarKapal = (v, dx = 0, dy = 0) => {
      gl.clear(gl.DEPTH_BUFFER_BIT); const m = wujudKapal(v); hitungCerai(v, m); gl.uniform4fv(uCerai, lepasModul); taruh(v[0], v[1], v[2] * v[17], dx, dy); gl.uniform1f(uTurun, v[6]);
      gl.uniform4f(uPetak, ...PETAK_KAPAL); gl.uniform1f(uKuat, 1); gl.uniform1f(uMerah, fase === 'diam' ? 1 : 0.5); gl.uniform1f(uApi, v[7]);
      if (kartu && fase === 'isi' && v[8] < 0.01) gl.uniform4f(uKartu, (kartu.x0 + 3) * r, (tinggi - kartu.y1 + 3) * r, (kartu.x1 - 3) * r, (tinggi - kartu.y0 - 3) * r);
      badan(0); if (batas > -9) gl.drawArrays(gl.LINES, ...bagian[0].garis); semburan(0, 1);
      gl.uniform4f(uKartu, 0, 0, 0, 0); gl.uniform1f(uTurun, 0); gl.uniform1f(uMerah, 0.35); lepasModul.fill(0); gl.uniform4fv(uCerai, lepasModul);
    };
    /** Cincin landasan, juga dipakai sebagai gelombang kejut saat wujudnya terkunci. */
    const cincin = (x, y, s, kuat, angguk = ANGGUK) => {
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99); gl.uniformMatrix3fv(uR, false, arah(detik * 0.12, angguk, 0)); gl.uniform1f(uKuat, kuat); taruh(x, y, s); badan(CINCIN); gl.uniform1f(uB, batas);
    };
    const R = rumah(); const [x, y, s] = kini9; const jauh = Math.hypot(x - R.x, y - R.y) / R.s;
    for (const p of daftar) if (!p.depan) gambarKapsul(p);
    const landas = halus(1 - (jauh - 0.6) / 3) * (fase === 'pergi' && waktu > 1.7 ? 1 - halus((waktu - 1.7) / 0.4) : 1);
    if (landas > 0.02) cincin(R.x, R.y - LANTAI * R.s, R.s * 1.06, landas);
    else if (fase === 'isi' && a && wujud !== 'kartu') cincin(x, y - LANTAI * s * 0.98, s * 0.94, 0.55 * halus((waktu - 1.7) / 0.5));
    const percikan = (x1, y1, s1, kuat) => { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99); gl.uniformMatrix3fv(uR, false, arah(detik * 0.8 + s1, 0.4, 0.3)); gl.uniform1f(uKuat, kuat); taruh(x1, y1, s1); badan(PERCIK); gl.uniform1f(uB, batas); };
    for (const [mulaiPada] of ledakan) { const u = (waktu - mulaiPada) / 0.8; if (u > 0 && u < 1) percikan(x, y, s * antara(1.5, 8.5, 1 - (1 - u) ** 2.2), (1 - u) ** 1.4); }
    for (const [mulaiPada, kuat] of ledakan) { const u = (waktu - mulaiPada) / 0.62; if (u > 0 && u < 1) for (const j of [0, 0.16]) if (u > j) { const e = 1 - (1 - (u - j) / (1 - j)) ** 2.4; cincin(x, y, s * antara(0.25, 2.5, e), kuat * (1 - (u - j) / (1 - j)) ** 1.6 * (j ? 0.45 : 0.9), 0.55); } }
    // Blur gerak selama perubahan wujud: beberapa saat di antara gambar lalu dan sekarang dirata-rata
    const cepat = fase !== 'diam' && !(fase === 'isi' && waktu > 2.2) && sebelum && cuplikan > 1 && !tenang.matches;
    if (!cepat) gambarKapal(kini9); else {
      const jari = Math.max(s, sebelum[2]) * 9.5 * 1.15; const d = [Math.min(x, sebelum[0]) - jari, Math.min(y, sebelum[1]) - jari, Math.max(x, sebelum[0]) + jari, Math.max(y, sebelum[1]) + jari * 1.2];
      if (cerai > 0.001 && kartu) { d[0] = Math.min(d[0], kartu.x0 - 90); d[1] = 0; d[2] = Math.max(d[2], kartu.x1 + 90); d[3] = tinggi; }
      const [x0, y0, x1, y1] = d.map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? tinggi : lebar, v)) * r)); const lalu = sebelum;
      if (x1 > x0 && y1 > y0) mesin.rekamkan(cuplikan, [x0, kanvas.height - y1, x1 - x0, y1 - y0], (u, dx, dy) => gambarKapal(kini9.map((v, i) => v + (lalu[i] - v) * u * 0.85), dx, dy));
    }
    for (const p of daftar) if (p.depan) {
      // Jejak gerak kapsul yang baru dilontarkan: beberapa letak sebelumnya, makin samar
      if (p.u && p.u < 0.6 && cuplikan > 1) for (const [mundur, kuat] of [[0.075, 0.12], [0.050, 0.20], [0.025, 0.32]]) { const j = lontaran({ i: p.i, ...letak(p.i, detik), kuat, api: 1, buka: 0, putar: p.putar, detik, hadap: 0, angguk: p.angguk }, p.i, waktu - mundur, p.i < 3 ? 1 : -1); if (j?.depan) gambarKapsul(j); }
      gambarKapsul(p);
    }
    sebelum = kini9; mesin.gambarPijar();
  }

  function letakkanTombol(detik) {
    tombol.forEach((b, i) => {
      const p = letak(i, detik); const u = p.s * 5.4;
      b.style.width = b.style.height = `${u.toFixed(1)}px`; b.style.transform = `translate(${(p.x - u / 2).toFixed(1)}px, ${(p.y - u / 2).toFixed(1)}px)`;
      b.classList.toggle('tampil', i === dekat || i === fokus);
    });
  }

  let lambat = 0; let hitung = 0; let jumlahWaktu = 0;
  function langkah(kini) {
    bingkai = 0;
    if (!mesin || !lebar || !kanvas.clientWidth) return;
    const jarak = kini - lama; const dt = Math.max(0, Math.min(0.05, jarak / 1000)); lama = kini;
    if (jarak > 0 && jarak < 1000 && batas <= -9) { // perangkat lambat: blur lalu ketajaman diturunkan
      jumlahWaktu += jarak; hitung++;
      if (jumlahWaktu > 900) { lambat = jumlahWaktu / hitung > 26 ? lambat + 1 : 0; jumlahWaktu = hitung = 0; if (lambat > 1) { lambat = 0; if (cuplikan > 1) cuplikan = cuplikan > 2 ? 2 : 1; else if (mutu > 0.5) { mutu = Math.max(0.5, mutu * 0.75); sesuaikan(); } } }
    }
    if (tenang.matches) batas = -9; else if (tahan) batas = 9; else if (batas > -9) batas -= dt * 13;
    if (fase !== 'diam' && !tahan) waktu += (fase === 'luncur' ? percepat : 1) * Math.min(0.3, Math.max(0, jarak / 1000));
    if (fase === 'pergi' && waktu > 0.58) ubahWujud(MENU[dipilih][1]);
    if (fase === 'pergi' && waktu > 1.62 && kartuMenu(dipilih)) { fase = 'isi'; }
    if (fase === 'pulang') { if (waktu > 0.16) ubahWujud('semua'); if (waktu > PULANG) { fase = 'diam'; dipilih = -1; kartu = null; halaman.dataset.fase = 'diam'; } }
    if (fase === 'luncur' && waktu > SELESAI) selesaiLuncur();
    const tujuBentuk = fase === 'luncur' && waktu > 1.55 && waktu < 3.35 ? RENGGANG : BENTUK[wujud];
    // Langkah pegas dibagi dua supaya tetap mantap di layar 30 Hz
    if (tenang.matches) BENTUK[wujud].forEach((v, i) => { bentuk[i] = v; }); else for (let i = 0; i < 2; i++) pegas(bentuk, lajuBentuk, tujuBentuk, dt / 2);
    const k = (c) => 1 - Math.exp(-c * dt); const w = waktu; susut += ((wujud === 'favorit' && diSamping.matches ? 0.82 : 1) - susut) * k(4); // bilah Mode Bintang tidak menutupi tulisan kartu
    turun += (TURUN[wujud] * (fase === 'pergi' && w < 1.2 ? 0.3 : 1) - turun) * k(6);
    const tujuApi = batas > -6 ? 0 : fase === 'luncur' ? (w < 1.3 ? 3 : w < 1.9 ? 8.5 : 5.2) : fase === 'pergi' ? (w < 0.55 ? 2 : w < 1.5 ? 9 : 5) : fase === 'pulang' ? (w < 1.1 ? 7.5 : 4.6) : 4.4; api += (tujuApi - api) * k(7);
    const tujuCerai = wujud === 'kartu' && kartu && fase === 'isi' ? 1 : 0; cerai = tenang.matches ? tujuCerai : Math.max(0, Math.min(1, cerai + Math.sign(tujuCerai - cerai) * dt / (tujuCerai ? 0.95 : 0.42)));
    // VERONICA menoleh ke kapsul yang didekati, atau mengikuti kursor
    const incar = dekat >= 0 ? dekat : fokus; const r = rumah(); let lihat = [0, 0];
    if (fase === 'diam' && !tenang.matches) { if (incar >= 0) { const p = letak(incar, kini / 1000); lihat = [(p.x - r.x) / lebar * 1.5, (p.y - r.y) / tinggi * 0.55]; } else if (kursor.ada) lihat = [(kursor.x - r.x) / lebar * 0.8, (kursor.y - r.y) / tinggi * 0.35]; }
    mata = mata.map((v, i) => v + (lihat[i] - v) * k(4));
    for (let i = 0; i < N; i++) {
      const kena = fase === 'diam' && i === incar; const pergi = fase !== 'diam' && fase !== 'isi' && i === dipilih;
      besar[i] += ((kena ? 1.16 : 1) - besar[i]) * k(9); buka[i] += ((kena || pergi ? 1 : 0) - buka[i]) * k(8);
      laju[i] += ((tenang.matches ? 0 : pergi ? 9 : kena ? 3.4 : 0.8) - laju[i]) * k(4); putaran[i] = (putaran[i] + laju[i] * dt) % (Math.PI * 400);
    }
    letakkanTombol(kini / 1000); gambarkan(kini);
    if (!tenang.matches || batas > -9) mulai();
  }
  function mulai() { if (!bingkai && mesin && !halaman.hidden) bingkai = requestAnimationFrame(langkah); }
  function sesuaikan() {
    lebar = kanvas.clientWidth; tinggi = kanvas.clientHeight; ruang = halaman.clientHeight; if (!lebar || !tinggi) return;
    const r = Math.min(2, Math.max(1.25, devicePixelRatio || 1), Math.max(1, Math.sqrt(1.9e6 / (lebar * tinggi)))) * mutu; const l = Math.round(lebar * r); const t = Math.round(tinggi * r);
    if (kanvas.width !== l || kanvas.height !== t) { kanvas.width = l; kanvas.height = t; sebelum = null; }
  }
  new ResizeObserver(() => { pasang(); sesuaikan(); lama = performance.now(); if (mesin && lebar) { mesin.rekamkan(0); letakkanTombol(lama / 1000); gambarkan(lama); mulai(); } }).observe(kanvas);

  return {
    /** Dipanggil app.js: menu dari alamat (#about) dibuka langsung tanpa penerbangan. */
    buka(id, langsung = false) {
      const i = MENU.findIndex((m) => m[0] === id); if (i < 0 || dipilih === i) return;
      if (dipilih >= 0) pulang(true);
      if (!langsung) { pilih(i); return; }
      dipilih = i; tampil = false; fase = 'isi'; waktu = 9; nav.inert = true; ubahWujud(MENU[i][1], true); sampai(); mulai();
    },
    tutup: pulang, siagakan, luncurkan,
    terbuka: () => dipilih >= 0,
  };
})();
