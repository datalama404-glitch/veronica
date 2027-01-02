/* Menu Portfolio: delapan robot berputar pelan membentuk lingkaran. Robot yang dipilih menjauh,
   berguling mendatar di sisi kiri, lalu pilotnya melompat membentangkan panel isinya (diisi oleh app.js).
   Hanya hiasan dan tombol: berkas ini tidak menerima isi brankas. Mesin gambarnya dari kapal3d.js, bentuknya dari robot.js. */
'use strict';
(() => {
  const galeri = document.querySelector('.galeri'); const formasi = galeri.querySelector('.formasi');
  const { DATA, BENTUK, buatModel, buatMesin, bacaCahaya, modelUtama, suara, BAGIAN, buatIrama, turunkan } = KAPAL3D;
  const N = ROBOT.NAMA.length; const PILOT = N + 1; const KAPSUL = N + 2; const SEMUA = N * 2; /* robot 0-7, lalu kapsul jadul 8-15 */ const BASTION = 2; const TITAN = 4; const VIPER = 5; const ORBIT = 6; const RAMPART = 1; const NOVA = 3; const KRAKEN = 7; const JARAK = 2 * Math.PI / N;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const kabari = (nama, detail) => document.dispatchEvent(new CustomEvent(nama, { detail }));

  /* ---- Tombol: satu per robot, mengikuti letaknya. Judulnya ditulis app.js. ---- */
  const tombol = [...ROBOT.NAMA, ...ROBOT.NAMA.map((_, i) => `Capsule ${i + 1}`)].map((nama, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = i < N ? 'robot' : 'robot luar'; b.dataset.robot = i + 1;
    const label = document.createElement('span'); label.className = 'robot-label';
    const judul = document.createElement('b'); judul.textContent = 'Soon';
    const kecil = document.createElement('small'); kecil.textContent = nama;
    label.append(judul, kecil); b.append(label);
    b.addEventListener('click', () => { if (!tergeser) pilih(i); });
    b.addEventListener('focus', () => { fokus = i; mulai(); });
    b.addEventListener('blur', () => { fokus = -1; });
    formasi.append(b);
    return b;
  });

  /* Dua sesi: robot, dan kapsul portfolio jadul di bawahnya. Bergantian dengan menggulir, mengusap, atau tombol ini. */
  const gantiSesi = document.createElement('button'); gantiSesi.type = 'button'; gantiSesi.className = 'ganti-sesi'; galeri.append(gantiSesi);
  const lukis = (kelas, kotak, d) => { const NS = 'http://www.w3.org/2000/svg'; const g = document.createElementNS(NS, 'svg'); g.setAttribute('viewBox', kotak); g.setAttribute('class', kelas); g.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.append(p); return g; };
  const IKON_KAPSUL = 'M5 9a7 5.5 0 0 1 14 0zM4 10.6h16v2.2H4zM5.6 14.4h12.8a6.4 4.6 0 0 1-12.8 0zM5 18.2l1.5.7-1.7 4.1H3.2zM19 18.2l-1.5.7 1.7 4.1h1.6zM10.6 20h2.8v3h-2.8z';
  const IKON_ROBOT = 'M11 1h2v3h-2zM5 5h14v9H5zM8 8v3h2.6V8zM13.4 8v3H16V8zM2.4 7.5h1.6v4H2.4zM20 7.5h1.6v4H20zM7 15.4h10l1.6 7.6H5.4z';
  const tulisanSesi = document.createElement('span');
  let sesi = 0; let geser = 0; // geser: 0 robot di tengah, 1 kapsul di tengah
  function pindahSesi(ke, diam = false) {
    if (ke === sesi && !diam) return;
    sesi = ke; dekat = fokus = -1; galeri.dataset.sesi = ke; tulisanSesi.textContent = ke ? 'Back to robots' : 'More portfolios'; gantiSesi.replaceChildren(lukis('lambang', '0 0 24 24', ke ? IKON_ROBOT : IKON_KAPSUL), tulisanSesi, lukis('arah', '0 0 24 24', 'M3 3l9 7 9-7v4.4l-9 7-9-7zM3 11.5l9 7 9-7v4.4l-9 7-9-7z'));
    tombol.forEach((b, i) => b.classList.toggle('luar', (i >= N) !== Boolean(ke))); if (diam || tenang.matches) geser = ke;
    if (!diam) suara('servo'); mulai();
  }
  gantiSesi.addEventListener('click', () => pindahSesi(1 - sesi));
  let gulirKe = 0; let gulirAkhir = 0;
  galeri.addEventListener('wheel', (e) => {
    if (fase !== 'formasi' || !mesin || e.ctrlKey || !e.deltaY || (e.deltaY > 0) === Boolean(sesi)) return; // sudah di ujung: halaman boleh bergulir biasa
    e.preventDefault(); if (e.timeStamp - gulirAkhir > 400) gulirKe = 0; gulirAkhir = e.timeStamp; gulirKe += e.deltaY * (e.deltaMode ? 30 : 1);
    if (Math.abs(gulirKe) > 40 && Math.abs(geser - sesi) < 0.35) { gulirKe = 0; pindahSesi(1 - sesi); }
  }, { passive: false });
  let usap = null;
  formasi.addEventListener('touchstart', (e) => { const s = e.touches[0]; usap = e.touches.length === 1 ? { x: s.clientX, y: s.clientY } : null; }, { passive: true });
  formasi.addEventListener('touchend', (e) => {
    const s = e.changedTouches[0]; if (!usap || fase !== 'formasi' || !mesin) return;
    const [dx, dy] = [s.clientX - usap.x, s.clientY - usap.y]; usap = null; if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.4 && (dy < 0) !== Boolean(sesi)) { tergeser = true; setTimeout(() => { tergeser = false; }, 350); pindahSesi(1 - sesi); }
  }, { passive: true });

  const kanvas = document.createElement('canvas');
  kanvas.className = 'galeri-3d'; kanvas.setAttribute('aria-hidden', 'true');
  formasi.prepend(kanvas);

  /* ---- Model dibuat satu per satu saat browser senggang, supaya halaman tidak tersendat ---- */
  let bagian = null; let tentakel = null; let mesin = null; let gagal = false; const model = [];
  const senggang = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  function siapkan(sekarang = false) {
    if (mesin || gagal) return;
    do {
      const i = model.length;
      if (i < N) model.push(ROBOT.RANCANGAN[i] ? buatModel(ROBOT.RANCANGAN[i]) : modelUtama());
      else if (i === N) model.push(buatModel(ROBOT.cincinDua));
      else if (i === PILOT) model.push(buatModel(ROBOT.pilot));
      else if (i === KAPSUL) model.push(buatModel(ROBOT.jadul));
      else { pasang(); return; }
    } while (sekarang);
    senggang(() => siapkan(), { timeout: 1500 });
  }
  /** Semua model digabung menjadi satu; bagian mencatat awal dan jumlah titiknya. */
  function gabung() {
    const satukan = (nama) => {
      const semua = new Float32Array(model.reduce((s, m) => s + m[nama].length, 0)); let awal = 0;
      for (const m of model) { semua.set(m[nama], awal); awal += m[nama].length; }
      return semua;
    };
    const hasil = { bidang: satukan('bidang'), garis: satukan('garis'), api: satukan('api') };
    hasil.tepi = new Uint8Array(model.reduce((s, m) => s + m.tepi.length, 0)); let e = 0; for (const m of model) { hasil.tepi.set(m.tepi, e); e += m.tepi.length; }
    // Tiap tentakel KRAKEN: awal dan jumlah titiknya di dalam badannya
    tentakel = {}; for (const robot of [KRAKEN, ORBIT]) { tentakel[robot] = Array.from({ length: 8 }, () => [0, 0]); const v = model[robot].bidang; for (let i = v.length / DATA - 1; i >= 0; i--) { const no = v[i * DATA + 11] - 40; if (no >= 0) { tentakel[robot][no][0] = i; tentakel[robot][no][1]++; } } }
    let [a, b, c] = [0, hasil.bidang.length / DATA, (hasil.bidang.length + hasil.garis.length) / DATA];
    bagian = model.map((m) => {
      const p = { bidang: [a, m.bidang.length / DATA], garis: [b, m.garis.length / DATA], api: [c, m.api.length / DATA] };
      a += p.bidang[1]; b += p.garis[1]; c += p.api[1];
      return p;
    });
    { // kaca kapsul (bagian 7 lalu 1, selalu paling akhir) digambar terpisah karena tembus pandang
      const v = model[KAPSUL].bidang; const n = v.length / DATA; let i = n; while (i > 0 && [6, 12].includes(v[(i - 1) * DATA + 11])) i--;
      const p = bagian[KAPSUL]; p.semua = p.bidang[1]; p.kaca = [p.bidang[0] + i, n - i]; p.bidang = [p.bidang[0], i];
    }
    return hasil;
  }
  function cahayaSemua(jumlah) {
    const hasil = new Uint8Array(jumlah * 2).fill(255);
    hasil.set(bacaCahaya(bagian[0].bidang[1]));
    for (const [r, urutan] of [...Array.from({ length: N - 1 }, (_, i) => [i + 1, i + 1]), [PILOT, N], [KAPSUL, N + 2]]) { // urutan di cahaya.js
      const c = typeof CAHAYA_KAPAL === 'undefined' ? null : CAHAYA_KAPAL[urutan]; const awal = bagian[r].bidang[0]; const titik = bagian[r].semua || bagian[r].bidang[1];
      if (c?.titik !== titik) continue; // bentuknya sudah diubah: dianggap terbuka semua
      const isi = atob(c.data);
      for (let i = 0; i < titik; i++) { const v = isi.charCodeAt(i); hasil[(awal + i) * 2] = (v >> 4) * 17; hasil[(awal + i) * 2 + 1] = (v & 15) * 17; }
    }
    return hasil;
  }
  function pasang() {
    mesin = buatMesin(kanvas, () => ({ model: gabung(), cahaya: cahayaSemua, peta: [2048, 1536] }));
    model.length = 0;
    if (!mesin) { gagal = true; kanvas.remove(); galeri.classList.add('tanpa-3d'); return; }
    kanvas.addEventListener('webglcontextlost', () => { mesin = null; gagal = true; kanvas.remove(); galeri.classList.add('tanpa-3d'); });
    sesuaikan(); mulai();
  }

  /* ---- Keadaan ---- */
  let lebar = 0; let tinggi = 0; let tinggiIsi = 1; /* tinggi saat kartu terbuka, dipakai juga selama pulang */ let dasar = 0; let mutu = 1; // dasar: kelebihan kanvas di bawah formasi (HP), supaya tentakel bisa menjangkau kartu
  let kartu = null; const pegang = { mulai: 0, akhir: [0, 0, 0] }; // letak kartu di kanvas, dan seberapa jauh lilitannya saat ditutup
  let sudut = 0; let lajuSudut = 0; let bingkai = 0; let lama = 0;
  let kursor = null; let dekat = -1; let fokus = -1; let seret = null; let tergeser = false;
  let dipilih = -1; let fase = 'formasi'; let waktu = 0; let sudahBuka = false; // fase: formasi, pergi, isi, pulang
  let tungguBuka = 0; let tungguFase = 0;
  let batas = 9; // dibuka pertama kali sebagai cetak biru
  const besar = new Float32Array(SEMUA).fill(1); const nyala = new Float32Array(SEMUA).fill(4); const terbuka = new Float32Array(SEMUA); // terbuka: kapsul yang memanjang
  const putaran = new Float32Array(SEMUA); const lajuPutar = new Float32Array(SEMUA).fill(2); let cuplikan = 6; // cuplikan: untuk blur gerak
  const halus = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  const antara = (a, b, t) => a + (b - a) * t;

  /** Letak robot di formasi: x, y pusat badan (px), s px per meter, dalam 0 (depan) sampai 1 (belakang). */
  function letak(i) {
    const a = i * JARAK + sudut; const c = Math.cos(a); const dalam = (1 - c) / 2;
    if (i >= N) { // kapsul: cincin yang sama, naik dari bawah; yang belakang menyusul
      const s = Math.min(tinggi * 0.44 / 8.6, lebar / 34) / (1 + dalam * 0.85); const jari = Math.min(lebar * 0.38, tinggi * 0.98); const g = halus(geser * 1.25 - 0.25 * dalam);
      return { x: lebar / 2 + Math.sin(a) * jari * (1 - dalam * 0.22), y: tinggi * 0.63 - dalam * tinggi * 0.33 + (1 - g) * tinggi * 0.95, s, dalam, hadap: 0.25, guling: 0, tampak: halus((g - 0.10) / 0.5) };
    }
    const s = Math.min(tinggi * 0.46 / 13, lebar / 46) / (1 + dalam * 1.15);
    const jari = Math.min(lebar * 0.40, tinggi * 1.02);
    return { x: lebar / 2 + Math.sin(a) * jari * (1 - dalam * 0.28), y: tinggi * 0.565 - dalam * tinggi * 0.33 - halus(geser * 1.25 - 0.25 * (1 - dalam)) * tinggi * 0.95, s, dalam, hadap: a, guling: 0, tampak: 1 - halus(geser * 1.3) };
  }
  const sempit = () => lebar < 900;
  /** Tempat berhenti di samping panel, mendatar dengan hidung ke kanan. */
  function parkir() {
    if (sempit()) { const s = Math.min(lebar / 17, tinggiIsi / 14); return { x: lebar * 0.53, y: tinggiIsi * 0.5, s }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; // tepi kiri panel, sama dengan di style.css
    const s = Math.min(32, Math.max(kiri, 300) / 15.5, tinggiIsi / 15.5);
    return { x: kiri - s * 5.1, y: tinggiIsi * 0.5, s };
  }
  /** Tempat pilot menahan tepi kanan kartu; di layar sempit ia berdiri di samping kapal, di atas kartu. */
  function pegangan() {
    if (sempit()) { const s = tinggiIsi * 0.52 / 5.6; return { x: lebar * 0.86, y: tinggiIsi - s * 2.85, s }; }
    const s = Math.min(46, tinggiIsi * 0.078);
    return { x: galeri.clientWidth * 0.97 - 124 - kanvas.offsetLeft + s * 1.62, y: Math.min(tinggiIsi * 0.5, 230) + s * 0.6, s };
  }

  /** Letak kartu sekarang di kanvas; yang terakhir tetap diingat selama kartunya menutup. */
  const isiKartu = document.getElementById('isi-portfolio');
  function ukurKartu() {
    if (isiKartu.hidden) return;
    const k = isiKartu.getBoundingClientRect(); const o = kanvas.getBoundingClientRect(); if (!k.width) return;
    kartu = { x0: k.left - o.left, y0: k.top - o.top, x1: k.right - o.left, y1: k.bottom - o.top };
  }

  /* ---- Memilih dan melepas ---- */
  function pilih(i) {
    if (fase !== 'formasi') return;
    pegang.buka = terbuka[i]; terbuka[i] = 0; geser = sesi; dipilih = i; tataKapsul(); waktu = 0; sudahBuka = false; kartu = null; clearTimeout(tungguFase);
    galeri.dataset.robot = i + 1; galeri.dataset.fase = 'isi';
    for (const b of tombol) b.disabled = true;
    suara('part');
    if (tenang.matches || !mesin) { fase = 'isi'; buka(); mulai(); return; }
    fase = 'pergi'; suara('terbang'); mulai();
    clearTimeout(tungguBuka); tungguBuka = setTimeout(() => { if (dipilih === i && !sudahBuka) buka(); }, 1300); // tepat waktu walau gambarnya tersendat
  }
  function buka() { sudahBuka = true; kabari('veronica:robot', dipilih + 1); mulai(); }
  function pulang(langsung = false) {
    if (dipilih < 0) return;
    clearTimeout(tungguBuka);
    for (const b of tombol) b.disabled = false;
    // KRAKEN melepas lilitannya dulu; kartunya baru tergulung sesudah itu (app.js menunggu sama lama)
    const lepas = lamaLepas() && !langsung && !tenang.matches && mesin; pegang.akhir = [0, 1, 2].map((n) => majuGenggam(n, waktu)); pegang.roket = majuRoket(waktu); pegang.meriam = majuMeriam(waktu); pegang.orbit = [0, 1].map((n) => majuCincin(n, waktu)); pegang.titan = dipilih === TITAN && mesin && fase !== 'pulang' ? titanTerpilih(performance.now(), waktu) : null; clearTimeout(tungguFase);
    // Di HP susunannya melebar saat menutup, jadi tunggu sampai kartunya selesai tergulung (sama dengan app.js)
    const tunda = langsung || tenang.matches || !mesin ? 0 : lepas ? (dipilih === KRAKEN ? 880 : 560) : sempit() ? 230 : 0;
    if (tunda) tungguFase = setTimeout(() => { galeri.dataset.fase = 'formasi'; }, tunda); else galeri.dataset.fase = 'formasi';
    waktu = 0;
    if (langsung || tenang.matches || !mesin) { fase = 'formasi'; dipilih = -1; tataKapsul(); } else { fase = 'pulang'; suara('mendarat'); }
    mulai();
  }
  document.addEventListener('veronica:pulang', ({ detail }) => pulang(detail?.langsung));
  document.addEventListener('veronica:menu', ({ detail }) => {
    if (fase !== 'formasi') pulang(true);
    if (detail.menu !== 'portfolio' || detail.diam) return;
    pindahSesi(0, true); siapkan(true); suara('wujud'); mulai();
  });

  /* ---- Gambar ---- */
  function arah(hadap, angguk, guling) {
    const [a, b, c, d, e, f] = [Math.cos(hadap), Math.sin(hadap), Math.cos(angguk), Math.sin(angguk), Math.cos(guling), Math.sin(guling)];
    return [[a, d * b, -c * b], [0, c, d], [b, -d * a, c * a]].flatMap(([x, y, z]) => [x * e - y * f, x * f + y * e, z]);
  }
  const ANGGUK = 0.27; const LANTAI = -7.2;

  /** Lintasan halus melewati semua titik kunci [waktu, ...nilai]. */
  function lintasan(K, t) {
    if (t <= K[0][0]) return K[0].slice(1);
    let i = K.findIndex((k) => k[0] >= t);
    if (i < 0) return K[K.length - 1].slice(1);
    i = Math.max(1, i);
    const [a, b] = [K[i - 1], K[i]]; const l = b[0] - a[0]; const u = (t - a[0]) / l; const p = K[i - 2]; const n = K[i + 1];
    return a.slice(1).map((v, j) => {
      const m0 = p ? (b[j + 1] - p[j + 1]) / (b[0] - p[0]) * l : 0; const m1 = n ? (n[j + 1] - a[j + 1]) / (n[0] - a[0]) * l : 0;
      const [u2, u3] = [u * u, u * u * u];
      return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[j + 1] + (u3 - u2) * m1;
    });
  }
  const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const S = ROBOT.SIKAP; const sikapDiam = [...S.berdiri]; let sapa = 0;
  const TUTUP = 1.45; // lama gerakan pulang
  const LEPAS = 0.75; // KRAKEN: waktu melepas lilitan sebelum pulang
  const LEPAS_ROKET = 0.42; // RAMPART: kedua roketnya melepas kartu sebelum pulang
  const lamaLepas = () => (dipilih === KRAKEN ? LEPAS : dipilih === RAMPART || dipilih === BASTION || dipilih === TITAN || dipilih === ORBIT ? LEPAS_ROKET : 0); // BASTION dan TITAN sama lamanya
  const lamaTutup = () => TUTUP + lamaLepas();
  /** Kemajuan lilitan ke-n (0-1), dihitung dari detik sejak fase dimulai. */
  function majuGenggam(n, w) {
    if (tenang.matches) return 1;
    if (fase === 'pulang') return pegang.akhir[n] * (1 - halus((w - n * 0.07) / 0.95));
    return Math.max(0, Math.min(1, (w - 1.42 - n * 0.16) / 1.05));
  }

  /** Kapsul jadul di cincinnya. Semuanya menghadap arah yang sama, jadi yang tertutup cukup satu peta bayangan (petak 9). */
  function kapsulDiFormasi(i, kini) {
    const p = { i: KAPSUL, no: i, ...letak(i), kuat: 1, api: nyala[i] * 0.55, angguk: 0.13, tegak: 1, aktif: 0, putar: 0, detik: kini / 1000, mekar: 0, buka: terbuka[i] }; p.s *= besar[i];
    if (!tenang.matches) { p.y += Math.sin(kini / 800 + i * 1.9) * p.s * 0.13; p.hadap += Math.sin(kini / 2600) * 0.18; }
    p.petak = p.buka < 0.02 ? 9 : i % 2 ? 10 : 11;
    return p;
  }
  /** Tempat kapsul yang terbuka: kubah di atas kartu, badan di bawahnya, kartunya di tengah dan lebih besar dari kapsulnya. */
  function parkirKapsul() {
    const [W, H] = [galeri.clientWidth, galeri.clientHeight]; const isi = isiKartu.hidden ? tombol[dipilih]?.classList.contains('berisi') : !isiKartu.classList.contains('kosong'); // berisi: kartunya lebih besar lagi
    const s = isi ? Math.max(6.5, Math.min(H * 0.040, W * 0.075, (H - 170) / 7)) : Math.max(8, Math.min(H * 0.060, W * 0.115, (H - 160) / 7, 52));
    const atas = Math.round(s * 2.45 + 2); const bawah = Math.round(H - s * 4.55); const l = Math.round(Math.min(W, isi ? Math.max(W * 0.80, 940) : Math.max(W * 0.66, 820), 1180));
    const naik = (bawah - atas) / s - 0.67; // tinggi bibir kubah di layar; dibagi pembesaran perspektif saat menunduk 0.13
    return { s, x: W / 2 - kanvas.offsetLeft, y: bawah - s * 0.62, tengah: (atas + bawah) / 2 + s * 0.4, buka: (naik / (0.9916 + naik * 0.0038) - 0.72) / ROBOT.JADUL.panjang, atas, tebal: bawah - atas, l, H };
  }
  /** Kartu mengikuti letak kapsul, dan kanvasnya setinggi galeri. */
  function tataKapsul() {
    const ada = dipilih >= N; kanvas.style.height = ada ? `${galeri.clientHeight}px` : ''; if (!ada) return;
    const q = parkirKapsul(); for (const [k, v] of [['atas', q.atas], ['tebal', q.tebal], ['lebar', q.l]]) galeri.style.setProperty(`--kapsul-${k}`, `${v}px`);
  }
  new ResizeObserver(tataKapsul).observe(galeri); new MutationObserver(tataKapsul).observe(isiKartu, { attributeFilter: ['class', 'hidden'] });
  /** Kapsul yang dipilih: melipat, melesat berpilin, mengerem di tengah, lalu terbelah dan kartunya terbentang di antara kedua belahannya. */
  function kapsulTerpilih(kini, w) {
    if (tenang.matches) w = 9;
    const p = diFormasi(dipilih, kini); const [fx, fy, fs, h] = [p.x, p.y, p.s, p.hadap]; const q = parkirKapsul(); const detik = kini / 1000; const ay = tenang.matches ? 0 : Math.sin(detik * 1.3) * q.s * 0.05; const H = tinggi; let v; // x, y, besar, miring, angguk, hadap, buka (1 = selebar kartu), capit
    const y = (f) => antara(q.tengah, q.y, f);
    if (fase === 'pulang') {
      v = lintasan([[0, q.x, y(1) + ay, q.s, 0, 0.13, h, 1, 0.2], [0.26, q.x, y(0), q.s, 0, 0.18, h + 0.1, 0, -0.6], [0.70, antara(q.x, fx, 0.55), Math.min(y(0), fy) - H * 0.06, antara(q.s, fs, 0.55), (fx > q.x ? -1 : 1) * 0.40, 0.25, h + 3.4, 0, -1], [1.10, fx, fy - fs * 0.9, fs, 0, 0.05, h + 6.1, 0, 0.8], [TUTUP, fx, fy, fs, 0, 0.13, h + 2 * Math.PI, 0, 0]], w);
      p.aktif = halus(w / 0.2) * (1 - halus((w - 0.9) / 0.4)); p.api = lintasan([[0, 1.6], [0.35, 6], [0.9, 4], [1.4, nyala[p.no] * 0.55]], w)[0]; p.tegak = halus((w - 0.85) / 0.4); p.listrik = 1 - halus(w / 0.2);
    } else {
      const lengan = fx > q.x ? 1 : -1; const X = antara(fx, lebar * 0.5, 0.55); const jauh = q.s * 1.25;
      v = lintasan([[0, fx, fy, fs, 0, 0.13, h, pegang.buka || 0, 0], [0.18, fx, fy + fs * 0.7, fs, 0, 0.28, h - 0.3, 0, -1], [0.46, X, H * 0.34, fs * 0.8, lengan * 0.55, 0.10, h + 2.6, 0, -1], [0.80, q.x + lengan * q.s * 2.2, y(0) - q.s * 1.2, antara(fs, jauh, 0.7), lengan * 0.42, 0.20, h + 8.6, 0, -0.9], [1.04, q.x - lengan * q.s * 0.2, y(0) + q.s * 0.2, jauh, -lengan * 0.10, 0.16, h + 12.0, 0, 0.9], [1.24, q.x, y(0), q.s, 0, 0.13, h + 4 * Math.PI + 0.05, 0, 0.5], [1.50, q.x, y(1.03) + ay, q.s, 0, 0.13, h + 4 * Math.PI, 1.03, 0.2], [1.66, q.x, y(1) + ay, q.s, 0, 0.13, h + 4 * Math.PI, 1, 0.2]], w);
      p.aktif = halus(w / 0.2) * (1 - halus((w - 1.0) / 0.4)); p.api = lintasan([[0, nyala[p.no] * 0.55], [0.18, 1], [0.38, 7], [0.9, 5], [1.05, 3.2], [1.5, 2]], w)[0]; p.tegak = 1 - halus((w - 0.2) / 0.3); p.listrik = halus((w - 1.15) / 0.1) * (1 - halus((w - 1.75) / 0.2)); // kilatnya berhenti supaya tulisan kartu terbaca
    }
    [p.x, p.y, p.s, p.guling, p.angguk, p.hadap, p.buka, p.capit] = v; p.buka = Math.max(0, p.buka) * (fase === 'pulang' || w > 0.7 ? q.buka : 1); p.dalam = -1; p.terpilih = true; p.petak = 10; p.tampak = 1;
    const kb = tenang.matches ? 1 : fase === 'pulang' ? 1 - halus(w / 0.3) : halus((w - 1.2) / 0.35); if (kb > 0.01) p.biru = { x: q.x, y: q.H - q.s * 0.95 - 2, s: q.s * 0.5, k: kb };
    return p;
  }

  /** Robot di formasi. */
  function diFormasi(i, kini) {
    if (i >= N) return kapsulDiFormasi(i, kini);
    const p = { i, no: i, ...letak(i), kuat: 1, api: nyala[i], angguk: ANGGUK, tegak: 1, aktif: 0, putar: putaran[i], detik: kini / 1000, mekar: 0 };
    p.s *= besar[i] * ROBOT.BESAR[i];
    p.y += tenang.matches ? 0 : Math.sin(kini / 900 + i * 1.9) * p.s * 0.16;
    if (i === NOVA) p.y += p.s * 2.0; // pesawatnya pendek: diturunkan supaya melayang dekat cincinnya
    p.hadap += i === NOVA ? 0 : tenang.matches ? 0 : Math.sin(kini / 2300 + i) * 0.16;
    return p;
  }
  /* Robot yang dipilih. Urutannya: menjauh sambil miring, berguling mendatar sambil mendekat, lalu diam di samping kartu.
     w: detik sejak fase dimulai. Dihitung dari waktu saja, supaya bisa dicuplik beberapa kali untuk blur gerak. */
  function terpilih(kini, w) {
    if (dipilih === KRAKEN) return krakenTerpilih(kini, w);
    if (dipilih === NOVA) return novaTerpilih(kini, w);
    if (dipilih === RAMPART) return rampartTerpilih(kini, w);
    if (dipilih === BASTION) return bastionTerpilih(kini, w);
    if (dipilih === TITAN) return titanTerpilih(kini, w);
    if (dipilih === VIPER) return viperTerpilih(kini, w);
    if (dipilih === ORBIT) return orbitTerpilih(kini, w);
    if (dipilih >= N) return kapsulTerpilih(kini, w);
    const i = dipilih; const f = diFormasi(i, kini); const q = parkir(); const p = f;
    const [fx, fy, fs] = [f.x, f.y, f.s]; const goyang = Math.sin(kini / 700) * 4;
    const jauh = Math.max(Math.min(fs, q.s), q.s * 0.72);
    const tengah = tinggi * 0.52;
    let v;
    if (fase === 'pergi') {
      v = lintasan([
        [0, fx, fy, fs, 1, ANGGUK, 0], [0.18, fx, fy - 5, fs * 1.03, 1, 0.22, 0], [0.55, antara(fx, q.x, 0.30), antara(fy, tengah, 0.7), jauh * 0.74, 0.84, 0.62, 0.35],
        [0.82, antara(fx, q.x, 0.72), tengah + 8, jauh * 0.72, 0.48, 0.80, 0.7], [1.06, antara(fx, q.x, 0.98), q.y, q.s * 0.93, 0.10, 0.34, 0.95], [1.24, q.x - q.s * 0.25, q.y, q.s * 1.03, -0.02, 0.07, 1], [1.45, q.x, q.y + goyang, q.s, 0, 0.05, 1],
      ], w);
      p.aktif = halus(w / 0.4) * (1 - halus((w - 1.2) / 0.5) * 0.55); p.api = lintasan([[0, f.api], [0.35, 9], [1.0, 9], [1.5, 4.5]], w)[0];
      p.mekar = halus(w / 0.35) * (1 - halus((w - 0.95) / 0.4)); p.puntir = Math.PI * halus((w - 0.15) / 1.05);
    } else if (fase === 'isi') { v = [q.x, q.y + goyang, q.s, 0, 0.05, 1]; p.aktif = 0.45; p.api = 4.5; } else {
      v = lintasan([
        [0, q.x, q.y + goyang, q.s, 0, 0.05, 1], [0.2, q.x - 4, q.y, q.s, 0.03, 0.10, 0.98], [0.52, antara(q.x, fx, 0.28), antara(q.y, tengah, 0.5), q.s * 0.88, 0.32, 0.82, 0.7],
        [0.82, antara(q.x, fx, 0.74), tengah, antara(q.s, fs, 0.7) * 0.92, 0.74, 0.68, 0.3], [1.12, fx, fy + 4, fs, 1.01, 0.32, 0.02], [TUTUP, fx, fy, fs, 1, ANGGUK, 0],
      ], w);
      p.aktif = 0.8 * (1 - halus((w - 0.8) / 0.5)); p.api = lintasan([[0, 5], [0.4, 8], [0.9, 8], [1.4, f.api]], w)[0];
      p.mekar = halus((w - 0.1) / 0.35) * (1 - halus((w - 0.75) / 0.4)); p.puntir = Math.PI * (1 - halus((w - 0.1) / 1.0));
    }
    [p.x, p.y, p.s, p.tegak, p.angguk] = v;
    p.guling = -Math.PI / 2 * (1 - p.tegak);
    // Ikut berputar pada poros panjangnya
    const h0 = Math.atan2(Math.sin(f.hadap), Math.cos(f.hadap)); const samping = 0.5 + Math.sin(kini / 1700) * 0.3;
    p.hadap = antara(h0, samping + 2 * Math.PI, v[5]); p.dalam = -1; p.terpilih = true;
    return p;
  }
  /* RAMPART: merunduk mengumpulkan tenaga, melesat naik sambil berguling, melepas kedua roketnya, lalu mengerem di samping kartu. */
  function parkirRampart() {
    if (sempit()) { const s = Math.min(lebar / 17.5, tinggiIsi / 13.5); return { x: lebar * 0.50, y: tinggiIsi * 0.30, s }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(34, Math.max(kiri, 300) / 15.2, tinggiIsi / 15.6); return { x: kiri - s * 5.35, y: tinggiIsi * 0.5, s };
  }
  function rampartTerpilih(kini, w) {
    if (tenang.matches) w = 9; // tanpa adegan: langsung di samping kartu
    const f = diFormasi(RAMPART, kini); const q = parkirRampart(); const p = f; const [fx, fy, fs] = [f.x, f.y, f.s]; const detik = kini / 1000; const tengah = tinggi * 0.5; const jauh = Math.max(Math.min(fs, q.s), q.s * 0.72);
    const [ax, ay] = [Math.sin(detik * 0.9) * 2, Math.sin(detik * 1.4) * 4]; const hentak = (t0, kuat) => { const u = w - t0; return u > 0 && u < 0.6 ? Math.sin(u * 34) * Math.exp(-u * 9) * kuat : 0; };
    let v; // x, y, besar, tegak, angguk, putaran
    if (fase === 'pulang') {
      const u = Math.max(0, w - LEPAS_ROKET);
      v = lintasan([[0, q.x + ax, q.y + ay, q.s, 0, 0.04, 1], [0.22, q.x - q.s * 0.7, q.y + q.s * 0.2, q.s, 0.04, 0.10, 0.98], [0.55, antara(q.x, fx, 0.30), antara(q.y, tengah, 0.5) - fs * 1.2, q.s * 0.88, 0.34, 0.78, 0.66],
        [0.86, antara(q.x, fx, 0.78), tengah - fs, antara(q.s, fs, 0.7) * 0.92, 0.80, 0.62, 0.26], [1.14, fx, fy + fs * 0.5, fs, 1.01, 0.30, 0.02], [TUTUP, fx, fy, fs, 1, ANGGUK, 0]], u);
      p.aktif = 0.8 * halus(u / 0.2) * (1 - halus((u - 0.8) / 0.5)); p.api = lintasan([[0, 4], [0.35, 10], [0.9, 8], [1.4, f.api]], u)[0];
    } else {
      v = lintasan([[0, fx, fy, fs, 1, ANGGUK, 0], [0.20, fx, fy + fs * 1.0, fs * 0.97, 1, 0.34, -0.02], [0.46, antara(fx, q.x, 0.16), antara(fy, tengah, 0.4) - fs * 2.6, jauh * 0.86, 0.90, 0.58, 0.20], [0.78, antara(fx, q.x, 0.62), tengah - q.s * 1.6, jauh * 0.76, 0.50, 0.70, 0.62],
        [1.08, antara(fx, q.x, 1.03), q.y - q.s * 0.3, q.s * 0.95, 0.10, 0.28, 0.95], [1.30, q.x + q.s * 0.35, q.y + q.s * 0.15, q.s * 1.03, -0.02, 0.05, 1.01], [1.62, q.x, q.y, q.s, 0, 0.04, 1]], w);
      const reda = halus((w - 1.4) / 0.6); v[0] += ax * reda - Math.max(0, hentak(2.12, 5)); v[1] += ay * reda + hentak(0.62, 4) + hentak(2.12, 4);
      p.aktif = halus(w / 0.3) * (1 - halus((w - 1.2) / 0.5) * 0.7); p.api = lintasan([[0, f.api], [0.18, 2.2], [0.40, 12], [0.95, 11], [1.30, 3.2], [1.8, 4.6]], w)[0];
    }
    [p.x, p.y, p.s, p.tegak, p.angguk] = v; p.guling = -Math.PI / 2 * (1 - p.tegak);
    const h0 = Math.atan2(Math.sin(f.hadap), Math.cos(f.hadap)); p.hadap = antara(h0, 0.25 + Math.sin(detik * 0.55) * 0.10 + 2 * Math.PI, v[5]); p.dalam = -1; p.terpilih = true;
    return p;
  }
  /** Kemajuan adegan roket RAMPART: lepas dari lambung, menempati kartu, lengan terulur, capit menjepit. */
  function majuRoket(w) {
    if (tenang.matches) return { lepas: 1, tempat: 1, lengan: 1, jepit: 1, sayap: 1 };
    const pegas = (t) => { const u = Math.max(0, Math.min(1, t)); const k = 1 - u; return 1 - k * k * k * (1 - 1.1 * u * 2); };
    if (fase === 'pulang') { const a = pegang.roket; const u = w - LEPAS_ROKET; return { lepas: a.lepas * (1 - halus((u - 0.62) / 0.42)), tempat: a.tempat * (1 - halus((w - 0.22) / 0.62)), lengan: a.lengan * (1 - halus((w - 0.08) / 0.34)), jepit: a.jepit * (1 - halus(w / 0.12)), sayap: a.sayap * (1 - halus((u - 0.55) / 0.35)) }; }
    return { lepas: halus((w - 0.56) / 0.30), tempat: pegas((w - 1.22) / 0.66), lengan: halus((w - 1.60) / 0.48), jepit: halus((w - 2.04) / 0.10), sayap: halus((w - 0.74) / 0.40) };
  }
  /** Letak kedua roket dalam satuan badan RAMPART. Tempat akhirnya mengikuti letak kartu di layar. */
  function gayaRampart(p, kini, w) {
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const s = p.s; const detik = kini / 1000; const maju = majuRoket(w); const X = ROBOT.ROKET_RAMPART;
    const L = (x, y, z) => { const d = 1 - z / 34; return putarBalik(m, [(x - p.x) / s * d, (p.y - y) / s * d, z]); };
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const k = kartu || (sempit() ? { x0: 8, y0: tinggiIsi, x1: lebar - 8, y1: tinggiIsi * 1.8 } : { x0: kiri, y0: tinggiIsi * 0.06, x1: lebar, y1: tinggiIsi * 0.94 });
    const roket = []; const lengan = []; const percik = []; const putar = 2 * Math.PI * halus((w - 0.60) / 0.72) * (fase === 'pulang' ? 0 : 1);
    for (const [i, n] of [[0, 1], [1, -1]]) {
      const ayun = Math.sin(detik * 1.3 + i * 2.1); let akhir; let tuju; let ke; let besarnya = 1; let siku; let miring = 0;
      if (sempit()) { // di atas kartu, berdampingan: lengannya menjulur ke tepi atas
        besarnya = 0.62; const x = lebar * (i ? 0.22 : 0.60); const y = k.y0 - s * 2.1 + ayun * 2; akhir = L(x, y, 0.8); tuju = L(x + s * 1.8, k.y0 + 9, 1.1); ke = putarBalik(m, [0, -1, 0]); siku = putarBalik(m, [1, 0.2, 0.3]);
      } else { // roket kanan di bawah, roket kiri di atas: masing-masing di sudut kartu
        const bawah = i === 0; const jarak = Math.max(4.5, Math.min(6.6, tinggiIsi * 0.5 / s - 2.15, (bawah ? k.y1 - p.y : p.y - k.y0) / s - 0.7)); const y = p.y + (bawah ? 1 : -1) * jarak * s; akhir = L(k.x0 - s * 4.35 + Math.sin(detik * 0.9 + i) * 2, y + ayun * 2.5, 0.2);
        tuju = L(k.x0 + s * 0.62, y + (bawah ? -1 : 1) * s * 2.75, 1.0); ke = putarBalik(m, [1, 0, 0]); siku = putarBalik(m, [-0.5, bawah ? 1 : -1, 0.2]); miring = (bawah ? 1 : -1) * -0.10 + ayun * 0.012;
      }
      // Terbang berpilin mengelilingi lambung sebelum menuju kartu
      const jari = X + maju.lepas * 1.35; const a = (i ? Math.PI : 0) + putar; const naik = maju.lepas * (fase === 'pulang' ? 0.4 : 2.2); const pilin = [Math.cos(a) * jari, naik + Math.sin(a * 2) * 0.3 * maju.lepas, Math.sin(a) * jari * 0.9];
      const c = maju.tempat; const u = pilin.map((v, j) => v + (akhir[j] - v) * c);
      roket.push({ p: u, rz: miring * c + n * -0.10 * Math.sin(Math.PI * Math.min(1, maju.lepas)) * (1 - c), ry: -(putar) * (1 - Math.min(1, c)) * (putar < 6.2 ? 1 : 0), k: 1 + (besarnya - 1) * Math.max(0, Math.min(1, c)) });
      lengan.push({ u: maju.lengan, tuju, arah: ke, siku, jepit: maju.jepit });
      const las = w - 2.08 - i * 0.05; const nyala = fase === 'pulang' ? 0 : las > 0 && las < 0.9 ? (1.5 * Math.exp(-las * 2.2) + 0.25) * (0.7 + 0.3 * Math.sin(las * 90)) : las >= 0.9 && !tenang.matches ? Math.max(0, Math.sin(detik * 0.9 + i * 2.4) - 0.72) * 1.6 * (0.6 + 0.4 * Math.sin(detik * 60)) : 0;
      percik.push(nyala * besarnya * 1.3);
    }
    return { roket, lengan, percik, sayap: maju.sayap, pelat: sempit() ? maju.sayap * 0.4 : maju.sayap };
  }
  /* BASTION: menghimpun daya, meloncat sambil melontarkan kedua meriamnya, lalu mendarat tegak di samping kartu. Meriamnya
     mengitari badan, menukik ke bawah kartu, dan mendorongnya naik; di bahunya tinju pemancar tersambung oleh petir. */
  function parkirBastion() {
    if (sempit()) { const s = Math.min(lebar / 23, tinggiIsi / 15.2); return { x: lebar * 0.40, y: tinggiIsi * 0.40, s }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(34, Math.max(kiri, 300) / 16.6, tinggiIsi / 14.4); return { x: kiri - s * 7.5, y: tinggiIsi * 0.5 - s * 1.1, s };
  }
  function bastionTerpilih(kini, w) {
    if (tenang.matches) w = 9;
    const f = diFormasi(BASTION, kini); const q = parkirBastion(); const p = f; const [fx, fy, fs] = [f.x, f.y, f.s]; const detik = kini / 1000; const sisi = q.x < fx ? -1 : 1; const jauh = Math.max(Math.min(fs, q.s), q.s * 0.7);
    const ay = Math.sin(detik * 1.3) * q.s * 0.10; const hentak = (t0, kuat) => { const u = w - t0; return u > 0 && u < 0.6 ? Math.sin(u * 32) * Math.exp(-u * 8) * kuat : 0; };
    let v; // x, y, besar, guling, angguk, putaran, merahnya lantai
    if (fase === 'pulang') {
      const u = Math.max(0, w - LEPAS_ROKET);
      v = lintasan([[0, q.x, q.y + ay, q.s, 0, 0.20, 1, 0], [0.16, q.x, q.y + q.s * 0.7, q.s, 0, 0.30, 1, 0], [0.50, antara(q.x, fx, 0.34), antara(q.y, fy, 0.3) - fs * 2.6, antara(q.s, fs, 0.4), -0.42 * sisi, 0.02, 0.72, 0],
        [0.86, antara(q.x, fx, 0.90), fy - fs * 2.2, fs * 0.97, -0.20 * sisi, 0.16, 0.14, 0.4], [1.12, fx, fy + fs * 0.5, fs, 0.04 * sisi, 0.34, 0.01, 1], [TUTUP, fx, fy, fs, 0, ANGGUK, 0, 1]], u);
      p.aktif = halus(u / 0.2) * (1 - halus((u - 0.8) / 0.4)); p.api = lintasan([[0, 4], [0.14, 2], [0.36, 11], [0.9, 7], [1.4, f.api]], u)[0]; p.jauh = true;
    } else {
      v = lintasan([[0, fx, fy, fs, 0, ANGGUK, 0, 1], [0.22, fx, fy + fs * 1.1, fs * 0.98, 0.03 * sisi, 0.42, -0.02, 1], [0.50, antara(fx, q.x, 0.20), antara(fy, q.y, 0.4) - fs * 1.6, antara(fs, jauh, 0.35), 0.30 * sisi, 0.02, 0.30, 0.3], [0.84, antara(fx, q.x, 0.74), q.y + q.s * 0.1, q.s * 0.72, 0.46 * sisi, 0.10, 0.78, 0],
        [1.12, antara(fx, q.x, 1.02), q.y - q.s * 1.0, q.s * 0.97, -0.12 * sisi, 0.02, 1.02, 0], [1.34, q.x, q.y + q.s * 0.75, q.s * 1.01, 0.02 * sisi, 0.30, 1, 0], [1.66, q.x, q.y, q.s, 0, 0.20, 1, 0]], w);
      v[1] += ay * halus((w - 1.5) / 0.6) + hentak(1.70, q.s * 0.12); v[0] += hentak(1.42, q.s * 0.08);
      p.aktif = halus(w / 0.25) * (1 - halus((w - 1.1) / 0.5) * 0.6); p.api = lintasan([[0, f.api], [0.20, 1.6], [0.40, 12], [0.9, 9], [1.10, 4], [1.34, 7], [1.8, 4.2]], w)[0]; p.jauh = true;
    }
    [p.x, p.y, p.s, p.guling, p.angguk] = v; p.tegak = v[6];
    const h0 = Math.atan2(Math.sin(f.hadap), Math.cos(f.hadap)); p.hadap = antara(h0, 0.25 + 0.20 + Math.sin(detik * 0.6) * 0.07 + 2 * Math.PI, v[5]); p.dalam = -1; p.terpilih = true;
    return p;
  }
  /** Kemajuan adegan meriam BASTION: lepas, menuju kartu, corong menekuk, menjepit, lalu tinju dan petirnya menyala. */
  function majuMeriam(w) {
    if (tenang.matches) return { lepas: 1, tempat: 1, corong: 1, jepit: 1, tinju: 1, petir: 0.8, cincin: 1, kabel: 1 };
    if (fase === 'pulang') { const a = pegang.meriam; const u = w - LEPAS_ROKET; const [t, l] = [1 - halus((w - 0.18) / 0.70), 1 - halus((u - 0.55) / 0.42)]; return { lepas: a.lepas * l, tempat: a.tempat * t, corong: a.corong * (1 - halus((w - 0.40) / 0.45)), jepit: a.jepit * (1 - halus(w / 0.16)), tinju: a.tinju * (1 - halus((w - 0.20) / 0.35)), petir: a.petir * (1 - halus(w / 0.22)), cincin: a.cincin * (1 - halus(w / 0.35)), kabel: a.kabel * (1 - halus(w / 0.22)) }; }
    const pegas = (t) => { const u = Math.max(0, Math.min(1, t)); const k = 1 - u; return 1 - k * k * k * (1 - 0.8 * u * 2); };
    const kilat = w > 1.40 && w < 1.62 ? 0.9 + 0.9 * Math.abs(Math.sin(w * 70)) : 0; // sambaran pertama
    return { lepas: halus((w - 0.42) / 0.26), tempat: pegas((w - 0.98) / 0.62), corong: halus((w - 1.10) / 0.34), jepit: halus((w - 1.58) / 0.12), tinju: pegas((w - 1.10) / 0.32), petir: Math.max(kilat, halus((w - 1.40) / 0.10) * 0.8), cincin: pegas((w - 1.34) / 0.42), kabel: pegas((w - 1.62) / 0.34) };
  }
  function gayaBastion(p, kini, w) {
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const s = p.s; const detik = kini / 1000; const maju = majuMeriam(w); const X = ROBOT.MERIAM; const kecil = sempit();
    const L = (x, y, z) => { const d = 1 - z / 34; return putarBalik(m, [(x - p.x) / s * d, (p.y - y) / s * d, z]); }; const satuan = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const k = kartu || (kecil ? { x0: 8, y0: tinggiIsi, x1: lebar - 8, y1: tinggiIsi * 1.8 } : { x0: kiri, y0: 10, x1: galeri.clientWidth * 0.97 - 124 - kanvas.offsetLeft, y1: tinggiIsi - 100 });
    const besarnya = kecil ? 0.74 : 0.78; const c = maju.tempat; const meriam = []; const putar = fase === 'pulang' ? 0 : 1.35 * Math.PI * halus((w - 0.46) / 0.70); const lebarK = k.x1 - k.x0;
    for (const [i, n] of [[0, 1], [1, -1]]) {
      const ayun = Math.sin(detik * 1.5 + i * 2.1) * maju.jepit;
      // PC: di bawah kartu, larasnya ke luar. HP: di atas kartu dengan sisi jepit di bawah, jadi kiri dan kanannya bertukar
      const d = kecil ? -n : n; const x = kecil ? lebar * (i ? 0.60 : 0.20) : k.x0 + lebarK * (i ? 0.25 : 0.77); const y = kecil ? k.y0 - s * besarnya * 1.62 + 11 + ayun : k.y1 + s * besarnya * 1.62 - 5 + ayun;
      const akhir = L(x, y, 0.4); const serong = kecil ? 0.03 : -0.05; const sb = satuan([d, serong, 0]); // arah laras di layar
      const a = (i ? Math.PI : 0) + putar; const jari = X + maju.lepas * 2.0; const orbit = [Math.cos(a) * jari, maju.lepas * (fase === 'pulang' ? 0.4 : -0.3) + Math.sin(a * 2) * 0.6 * maju.lepas, Math.sin(a) * jari * 0.8];
      const lengkung = Math.sin(Math.PI * Math.min(1, Math.max(0, c))) * (kecil ? 1.5 : 3.0); const pos = orbit.map((v, j) => v + (akhir[j] - v) * c); const turun = putarBalik(m, [0, -1, 0.6]); // menukik lewat bawah
      const Y1 = putarBalik(m, sb); const y0 = [n * 0.35 * Math.sin(Math.PI * Math.min(1, maju.lepas)), 1, 0]; const q = halus(c); const Y = satuan(y0.map((v, j) => v * (1 - q) + Y1[j] * q)); const Z1 = putarBalik(m, [0, 0, 1]); const zc = [0, 0, 1].map((v, j) => v * (1 - q) + Z1[j] * q); const h = Y[0] * zc[0] + Y[1] * zc[1] + Y[2] * zc[2]; const Z = satuan(zc.map((v, j) => v - Y[j] * h));
      const Xs = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]];
      meriam.push({ p: pos.map((v, j) => v + turun[j] * lengkung), x: Xs, y: Y, z: Z, k: 1 + (besarnya - 1) * Math.max(0, Math.min(1, c)), putar: fase === 'pulang' ? 0 : n * 2 * Math.PI * halus((w - 0.55) / 0.85) });
    }
    const tengah = (kecil ? 0.40 : 0.51); const pusat = { p: kecil ? L(lebar * tengah, k.y0 - 2, 0.2) : L(k.x0 + lebarK * tengah, k.y1 + 1, 0.2), x: putarBalik(m, [1, 0, 0]), y: putarBalik(m, [0, kecil ? -1 : 1, 0]), z: putarBalik(m, [0, 0, 1]), lebar: kecil ? 1 : Math.max(0.5, (lebarK * 0.26 - s * besarnya * 1.6) / (s * besarnya * 6)), k: kecil ? 0 : maju.kabel * besarnya };
    if (kecil) pusat.y = putarBalik(m, [0, 1, 0]);
    return { meriam, corong: maju.corong * (kecil ? 0.5 : 0.66), jepit: maju.jepit * 0.999 + (maju.jepit < 1 ? 0.4 * halus((c - 0.6) / 0.3) * (1 - maju.jepit) : 0), tinju: maju.tinju, petir: maju.petir, sentak: [0, 1].map((i) => Math.sin(detik * 1.7 + i * 1.3) * 0.05 * maju.tinju), cincin: kecil ? 0 : maju.cincin, pusat };
  }
  /* TITAN: jongkok, meroket sambil bersalto, menendang, mendarat seperti pahlawan, memamerkan otot... lalu kehabisan tenaga
     dan bersandar malas di kartu. Di HP ia rebahan di atas kartu. */
  const TK = ROBOT.SIKAP_TITAN; const PUTAR = 2 * Math.PI;
  const BABAK = [[0, 'siaga'], [0.20, 'jongkok'], [0.30, 'jongkok'], [0.46, 'terbang'], [0.60, 'salto'], [0.86, 'salto'], [1.02, 'tendang'], [1.18, 'tendang'], [1.36, 'mendarat'], [1.74, 'mendarat'], [2.00, 'otot'], [2.50, 'otot'], [2.80, 'lemas'], [3.05, 'lemas'], [3.42, 'santai']];
  const BABAK_PULANG = [[0, 'awal'], [0.13, 'kaget'], [0.30, 'kaget'], [0.44, 'jongkok'], [0.62, 'terbang'], [0.78, 'salto'], [1.12, 'salto'], [1.40, 'jongkok'], [1.52, 'jongkok'], [1.86, 'siaga']];
  // Titik yang bisa menyentuh lantai: ujung depan dan belakang telapak, lutut, pinggul, siku, dan bahu
  const TAPAK = [...[1, -1].flatMap((n) => [[n > 0 ? 11 : 12, [n * 1.3, -6.34, 1.3]], [n > 0 ? 11 : 12, [n * 1.3, -6.34, -0.7]], [n > 0 ? 9 : 10, [n * 1.1, -3.05, 0.6]], [n > 0 ? 9 : 10, [n * 1.9, -5.0, 0]]]), [15, [-1.75, -0.8, 0]], [2, [-3.3, 1.0, 0]], [4, [-3.5, 0.2, 0.2]], [2, [-3.7, 2.8, 0]]];
  const SENTUH = [[1, [3.42, 1.0, 0]], [3, [3.62, 0.4, 0.2]], [3, [3.6, -0.4, 0.2]], [1, [3.75, 3.2, 0]]]; // siku, lengan, atau bahu yang menempel di tepi kartu
  const CEROBONG = [[14, [1.52, 6.5, -0.5]], [14, [-1.52, 6.5, -0.5]], [0, [0.3, 6.7, 0.8]]];
  function babak(K, w, awal, santai) {
    let i = K.findIndex((k) => k[0] > w); if (i < 0) i = K.length; const nama = (n) => (n === 'awal' ? awal : n === 'santai' ? TK[santai] : TK[n]);
    const a = K[i - 1]; const b = K[i]; return b ? campur(nama(a[1]), nama(b[1]), halus((w - a[0]) / (b[0] - a[0]))) : [...nama(a[1])];
  }
  function parkirTitan() {
    if (sempit()) { const s = Math.min(lebar * 0.62 / 13, tinggiIsi / 13.9); return { x: lebar * 0.36, s, tanah: (kartu && kartu.y0 > tinggiIsi * 0.5 ? kartu.y0 : tinggiIsi) + 3, berdiri: lebar * 0.36 }; }
    const kiri = kartu ? kartu.x0 : galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(42, Math.max(kiri, 300) / 10.4, (tinggiIsi - 14) / 14.4); return { x: 0, kiri, s, tanah: tinggiIsi - s * 1.38 - 3, /* ruang untuk separuh cincin di bawah kakinya */ berdiri: kiri - s * 5.5 };
  }
  function titanTerpilih(kini, w) {
    if (tenang.matches) w = 99;
    const p = diFormasi(TITAN, kini); const [fx, fy, fs] = [p.x, p.y, p.s]; const h0 = Math.atan2(Math.sin(p.hadap), Math.cos(p.hadap)); const g = parkirTitan(); const kecil = sempit(); const detik = kini / 1000; const pulangkah = fase === 'pulang'; const awal = pegang.titan;
    const sisi = g.berdiri < fx ? 1 : -1; const tanah0 = fy + 6.4 * fs; const q = pulangkah ? babak(BABAK_PULANG, w, awal?.gaya.q || TK.malas) : babak(BABAK, w, null, kecil ? 'rebah' : 'malas');
    let v; let tapak; let lantai; let besarCincin = 0; // v: x, y, besar, miring, angguk, putaran hadap; tapak: 1 berdiri di lantai, 0 di udara
    const tinggiBerdiri = g.tanah - 6.4 * g.s;
    if (pulangkah) {
      const [ax, ay, as, ag, aa, ah] = awal ? [awal.x, awal.y, awal.s, awal.guling, awal.angguk, awal.putaran] : [g.berdiri, tinggiBerdiri, g.s, 0, 0.12, 1];
      v = lintasan([[0, ax, ay, as, ag, aa, ah], [0.16, antara(ax, g.berdiri, 0.7), tinggiBerdiri - g.s * 1.1, g.s, ag * 0.15, 0.10, 1], [0.32, g.berdiri, tinggiBerdiri, g.s, 0, 0.12, 1], [0.48, g.berdiri, tinggiBerdiri, g.s, 0, 0.14, 1], [0.74, antara(g.berdiri, fx, 0.28), antara(tinggiBerdiri, fy, 0.3) - fs * 2.4, antara(g.s, fs, 0.35), -0.55 * sisi, 0.10, 0.8],
        [1.10, antara(g.berdiri, fx, 0.86), fy - fs * 2.6, fs, -PUTAR * 0.86 * sisi, 0.2, 0.2], [1.36, fx, fy, fs, -PUTAR * sisi, ANGGUK, 0], [1.86, fx, fy, fs, -PUTAR * sisi, ANGGUK, 0]], w);
      tapak = w < 0.6 ? halus((w - 0.22) / 0.08) * (1 - halus((w - 0.46) / 0.10)) : halus((w - 1.26) / 0.10); lantai = w < 0.8 ? g.tanah : tanah0;
      p.api = lintasan([[0, 1.6], [0.12, 7], [0.32, 2], [0.56, 10], [1.0, 8], [1.36, 6], [1.8, nyala[TITAN]]], w)[0]; p.tegak = halus((w - 1.2) / 0.4); besarCincin = 1 - halus(w / 0.3);
    } else {
      v = lintasan([[0, fx, fy, fs, 0, ANGGUK, 0], [0.30, fx, fy, fs, 0, ANGGUK, 0], [0.52, antara(fx, g.berdiri, 0.18), antara(fy, tinggiBerdiri, 0.3) - fs * 2.6, antara(fs, g.s, 0.25), 0.75 * sisi, 0.06, 0.2], [0.84, antara(fx, g.berdiri, 0.62), tinggi * 0.46, antara(fs, g.s, 0.55), PUTAR * 0.90 * sisi, 0.10, 0.6],
        [1.12, antara(fx, g.berdiri, 0.95), tinggiBerdiri - g.s * 0.7, g.s * 0.9, (PUTAR + 0.22) * sisi, 0.04, 0.9], [1.34, g.berdiri, tinggiBerdiri, g.s, PUTAR * sisi, 0.12, 1], [1.7, g.berdiri, tinggiBerdiri, g.s, PUTAR * sisi, 0.12, 1]], w);
      v[3] -= w >= 1.7 ? PUTAR * sisi : 0; tapak = 1 - halus((w - 0.28) / 0.10) + halus((w - 1.26) / 0.10); lantai = w < 0.7 ? tanah0 : g.tanah;
      p.api = lintasan([[0, nyala[TITAN]], [0.20, 1.5], [0.36, 12], [0.9, 10], [1.16, 8], [1.36, 2], [2.0, 2.4], [2.6, 0.9], [3.4, 1.3]], w)[0]; p.tegak = 1 - halus((w - 0.3) / 0.3);
      const t = w - 1.34; besarCincin = t < 0 ? 0 : halus(t / 0.12); if (t > 0 && t < 0.7) v[0] += Math.sin(t * 46) * Math.exp(-t * 9) * 5;
      // Pamer otot: lengannya memompa dua kali
      const otot = halus((w - 1.95) / 0.1) * (1 - halus((w - 2.45) / 0.15)); for (const n of [14, 20]) q[n] -= otot * 0.55 * Math.max(0, Math.sin((w - 1.95) * 22)) ** 2;
      // Santai: bernapas, mengetuk-ngetukkan kaki, terkantuk, lalu tersentak bangun
      const reda = tenang.matches ? 0 : halus((w - 3.45) / 0.7); const c = (detik % 7.5) / 7.5; const kantuk = halus((c - 0.30) / 0.34) * (1 - halus((c - 0.70) / 0.025)); const sentak = c > 0.70 ? Math.exp(-(c - 0.70) * 22) * Math.sin((c - 0.70) * 90) : 0;
      q[5] += reda * Math.sin(detik * 1.3) * 0.025; q[8] += reda * (kantuk * 0.42 - sentak * 0.30); q[10] -= reda * kantuk * 0.12; q[9] += reda * (1 - kantuk) * Math.sin(detik * 0.8) * 0.12; q[33] = antara(q[33], c > 0.70 && c < 0.80 ? 0 : 0.55 + 0.45 * kantuk, reda);
      if (!kecil) { q[26] -= reda * 0.22 * Math.max(0, Math.sin(detik * 7)) * (c < 0.28 ? 1 : 0); q[16] += reda * Math.sin(detik * 1.1) * 0.08; } else { q[25] += reda * Math.sin(detik * 1.6) * 0.16; q[23] += reda * Math.sin(detik * 1.6) * 0.05; }
      p.kantuk = reda * kantuk;
    }
    [p.x, p.y, p.s, p.guling, p.angguk] = v; p.putaran = v[5];
    const geser = pulangkah ? 0 : halus((w - 3.02) / 0.36); if (kecil && geser) p.guling += geser * Math.PI / 2 * 0.98;
    p.hadap = antara(h0, 0.25 + (kecil ? 0 : 0.10), v[5]); p.dalam = -1; p.terpilih = true; p.gaya = { q };
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const layar = (daftar) => ROBOT.titikTitan(q, daftar).map((x) => { const [X, Y, Z] = putarkan(m, x); const d = 1 - Z / 34; return [X / d, Y / d]; });
    if (tapak > 0) p.y = antara(p.y, lantai + Math.min(...layar(TAPAK).map((x) => x[1])) * p.s, Math.min(1, tapak));
    if (geser && !kecil) p.x = antara(p.x, g.kiri + 9 - Math.max(...layar(SENTUH).map((x) => x[0])) * p.s, geser);
    if (kecil && geser) p.x = antara(p.x, lebar * 0.40, geser);
    if (!kecil && besarCincin > 0) { const t = w - 1.34; const mekar = pulangkah ? 1 - 0.5 * halus(w / 0.3) : t < 0.6 ? 1 + 0.35 * Math.exp(-t * 7) * Math.cos(t * 14) - Math.exp(-t * 14) : 1; const kaki = layar([[11, [1.3, -6.3, 0.3]], [12, [-1.3, -6.3, 0.3]]]); p.biru = { x: p.x + (kaki[0][0] + kaki[1][0]) / 2 * p.s, y: g.tanah - 4, s: g.s * 0.62 * Math.max(0.05, mekar), k: besarCincin }; }
    if (!pulangkah && w > 2.6) p.asap = layar(CEROBONG).map(([X, Y]) => [p.x + X * p.s, p.y - Y * p.s]);
    return p;
  }
  /* Asap tipis dari kedua cerobong TITAN, dan "z" saat ia terkantuk. Hanya hiasan: geraknya di style.css */
  const asap = ['asap', 'asap', 'kantuk'].map((nama) => { const b = document.createElement('i'); b.className = nama; b.setAttribute('aria-hidden', 'true'); if (nama === 'kantuk') for (const z of 'zzz') { const h = document.createElement('b'); h.textContent = z; b.append(h); } galeri.append(b); return b; });
  function asapkan(p) {
    const ada = Boolean(p?.asap); asap.forEach((b, n) => { const tampil = ada && (n < 2 || p.kantuk > 0.35); if (b.classList.contains('ada') !== tampil) b.classList.toggle('ada', tampil); if (ada) { const [x, y] = p.asap[n]; b.style.transform = `translate(${(x + kanvas.offsetLeft).toFixed(1)}px, ${y.toFixed(1)}px)`; } });
  }
  /* VIPER: lepas landas tegak, berputar tajam di sisi jauh, lalu menyerbu dan memberondong kartu dengan peluru dan rudal.
     Sesudah itu ia melayang di samping kartu dan sesekali menembak lagi. */
  const TERBANG_RUDAL = 0.42; const LUNCUR = [1.50, 1.78]; const TENANG_VIPER = 5; const PUTARAN_RUDAL = 11; // detik
  /** Detik sejak rudal ke-n terakhir diluncurkan; negatif kalau belum. */
  const umurRudal = (n, w) => (w < TENANG_VIPER + n * PUTARAN_RUDAL / 2 ? w - LUNCUR[n] : (w - TENANG_VIPER - n * PUTARAN_RUDAL / 2) % PUTARAN_RUDAL);
  function parkirViper() {
    if (sempit()) { const s = Math.min(lebar / 18, tinggiIsi / 14.2); return { x: lebar * 0.40, y: tinggiIsi * 0.49, s, arahnya: 4.44 }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(38, Math.max(kiri, 300) / 12.4, tinggiIsi / 14.2); return { x: kiri - s * 5.7, y: tinggiIsi * 0.5 - s * 0.1, s, arahnya: 4.34 };
  }
  function viperTerpilih(kini, w) {
    if (tenang.matches) w = 4;
    const p = diFormasi(VIPER, kini); const [fx, fy, fs] = [p.x, p.y, p.s]; const q = parkirViper(); const detik = kini / 1000; const h0 = Math.atan2(Math.sin(p.hadap), Math.cos(p.hadap)); const g = q.arahnya; const HP = sempit(); const H = tinggi;
    const [ax, ay, ag] = [Math.sin(detik * 0.9) * q.s * 0.12, Math.sin(detik * 1.3) * q.s * 0.14, Math.sin(detik * 0.8 + 0.6) * 0.030]; let v; // x, y, besar, miring, angguk, gulingan badan
    if (fase === 'pulang') {
      v = lintasan([[0, q.x + ax, q.y + ay, q.s, g + ag, 0.10, 1], [0.18, q.x - q.s * 0.8, q.y - q.s * 0.2, q.s, g + 0.05, 0.06, 1], [0.48, antara(q.x, fx, 0.40), antara(q.y, H * 0.62, 0.8), antara(q.s, fs, 0.35), g + 0.42, 0.10, 0.62], [0.78, antara(q.x, fx, 0.96), antara(fy, H * 0.40, 0.4), antara(q.s, fs, 0.8), g + 1.35, 0.12, 0.25],
        [1.06, fx, fy - fs * 1.8, fs, 2 * Math.PI + 0.05, 0.20, 0.02], [TUTUP, fx, fy, fs, 2 * Math.PI, ANGGUK, 0]], w);
      p.aktif = halus(w / 0.2) * (1 - halus((w - 0.9) / 0.4)); p.api = lintasan([[0, 5], [0.25, 13], [0.8, 10], [1.4, nyala[VIPER]]], w)[0]; p.tegak = halus((w - 0.85) / 0.4);
    } else {
      const jauhX = HP ? lebar * 0.10 : Math.max(q.s * 4.5, q.x - q.s * 3.0);
      v = lintasan([[0, fx, fy, fs, 0, ANGGUK, 0], [0.20, fx, fy + fs * 0.9, fs, 0, 0.34, 0], [0.46, antara(fx, q.x, 0.14), H * 0.44, antara(fs, q.s, 0.3) * 0.9, 0.50, 0.02, 0.22], [0.72, antara(fx, jauhX, 0.62), H * 0.34, q.s * 0.62, 1.50, 0.05, 0.45], [0.94, jauhX, H * 0.55, q.s * 0.72, 2.85, 0.08, 0.72],
        [1.16, antara(jauhX, q.x, 0.45), q.y + q.s * 1.5, q.s * 0.98, 4.35, 0.10, 0.96], [1.36, q.x + q.s * 0.7, q.y + q.s * 0.2, q.s * 1.02, g + 0.26, 0.10, 1.03], [1.72, q.x + ax, q.y + ay, q.s, g + ag, 0.10, 1]], w);
      // Tersentak mundur setiap kali rudalnya lepas
      for (const n of [0, 1]) { const u = umurRudal(n, w); if (u > 0 && u < 0.7) { const k = Math.exp(-u * 7) * Math.sin(u * 18) * q.s * 0.22; v[0] -= k; v[1] -= k * 0.4; } }
      p.aktif = halus(w / 0.2) * (1 - halus((w - 1.1) / 0.6) * 0.8); p.api = lintasan([[0, nyala[VIPER]], [0.16, 2], [0.32, 13], [0.72, 9], [0.95, 6], [1.3, 8], [2.0, 4.6]], w)[0]; p.tegak = 1 - halus((w - 0.2) / 0.3);
    }
    [p.x, p.y, p.s, p.guling, p.angguk] = v; const goyang = 0.25 + 0.34 + Math.sin(detik * 0.8) * 0.10;
    p.hadap = antara(h0, goyang + 2 * Math.PI, v[5]); p.dalam = -1; p.terpilih = true;
    const kb = tenang.matches ? 1 : fase === 'pulang' ? 1 - halus(w / 0.4) : halus((w - 1.4) / 0.4); if (!HP && kb > 0.01) p.biru = { x: q.x - q.s * 0.3, y: tinggiIsi - q.s * 2.0 - 4, s: q.s * 0.92, k: kb };
    return p;
  }
  /** Titik sasaran ke-n di kartu, dalam piksel. */
  function sasaranViper(n) {
    const k = kartu || (sempit() ? { x0: 8, y0: tinggiIsi, x1: lebar - 8, y1: tinggiIsi * 1.8 } : { x0: galeri.clientWidth * 0.33 - kanvas.offsetLeft, y0: 10, y1: tinggiIsi * 0.95 });
    return sempit() ? [k.x0 + (k.x1 - k.x0) * (n ? 0.24 : 0.62), k.y0 + 8] : [k.x0 + 9, antara(k.y0, k.y1, n ? 0.19 : 0.80)];
  }
  function gayaViper(p, kini, w) {
    if (tenang.matches) w = 4;
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const s = p.s; const pulangkah = fase === 'pulang'; const L = (x, y, z) => { const d = 1 - z / 34; return putarBalik(m, [(x - p.x) / s * d, (p.y - y) / s * d, z]); };
    const kurang = (a, b) => a.map((x, j) => x - b[j]); const satuan = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    const sumbu = { x: putarBalik(m, [1, 0, 0]), y: putarBalik(m, [0, 1, 0]), z: putarBalik(m, [0, 0, 1]) }; const rudal = []; const apiRudal = []; const peluru = []; const kena = []; const sasaran = []; let kilat = 0;
    // Berondongan: panjang saat menyerbu, lalu satu semburan pendek setiap beberapa detik
    const c = (w - 3.2) % 5.5; const berondong = pulangkah || tenang.matches ? 0 : w < 3 ? halus((w - 1.26) / 0.05) * (1 - halus((w - 2.42) / 0.08)) : w > 3.2 && c < 0.75 ? halus(c / 0.05) * (1 - halus((c - 0.66) / 0.08)) : 0;
    for (const [n, e] of [[0, 1], [1, -1]]) {
      const [sx, sy] = sasaranViper(n); const T0 = L(sx, sy, 0.3); const [X, Y, Z] = ROBOT.RUDAL; const R = [e * X, Y, Z]; const u = pulangkah ? -1 : umurRudal(n, w);
      const pasang = { p: R, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], k: 1 };
      if (u <= 0 || tenang.matches) { rudal.push(pasang); apiRudal.push(0); } else if (u < TERBANG_RUDAL) { // lepas dari rel, menyala, lalu melesat melengkung ke sasaran
        const t = u / TERBANG_RUDAL; const maju = t * t * (0.35 + 0.65 * t); const K = [R[0] + e * 1.0, R[1] + 4.2, R[2] + 1.6]; const b = (a) => [0, 1, 2].map((j) => (1 - a) ** 2 * R[j] + 2 * a * (1 - a) * K[j] + a * a * T0[j]); const P = b(maju); const D = satuan(kurang(b(Math.min(1, maju + 0.03)), b(Math.max(0, maju - 0.01))));
        const h = D[2]; const z = satuan([-D[0] * h, -D[1] * h, 1 - h * h]); rudal.push({ p: P, x: [D[1] * z[2] - D[2] * z[1], D[2] * z[0] - D[0] * z[2], D[0] * z[1] - D[1] * z[0]], y: D, z, k: 1 + 0.25 * Math.sin(Math.PI * t) }); apiRudal.push(halus(t / 0.15) * 0.55);
      } else { const k = halus((u - 1.6) / 0.4); rudal.push({ ...pasang, p: [R[0], R[1] - (1 - k) * 1.2, R[2]], k }); apiRudal.push(0); } // rudal pengganti terpasang
      const ledak = u > TERBANG_RUDAL && u < TERBANG_RUDAL + 0.6 && !tenang.matches ? 1.55 * Math.exp(-(u - TERBANG_RUDAL) * 5.5) : 0; const kecil = berondong * (0.42 + 0.22 * Math.sin(kini * 0.09 + n * 2)); kena.push({ p: T0, k: Math.max(ledak, kecil) * (sempit() ? 1.2 : 1) });
      const [lx, ly] = ROBOT.LARAS; peluru.push({ dari: [e * lx, ly + 0.2, 0], ke: T0, kuat: berondong });
      const muncul = tenang.matches ? 1 : pulangkah ? 1 - halus(w / 0.15) : halus((w - 1.32 - n * 0.06) / 0.14); sasaran.push({ p: L(sx, sy, 0.15), ...sumbu, k: muncul * (0.62 + 0.10 * Math.min(1, ledak + berondong * 0.5)) * (sempit() ? 1.05 : 1) });
    }
    kilat = berondong * (0.55 + 0.45 * Math.sin(kini * 0.11)); const jejak = tenang.matches ? 0 : pulangkah ? halus((w - 0.1) / 0.2) * (1 - halus((w - 0.7) / 0.4)) : halus((w - 0.42) / 0.25) * (1 - 0.7 * halus((w - 1.6) / 1.1));
    return { rudal, apiRudal, peluru, kena, sasaran, kilat, jejak, kemudi: jejak * 0.35 };
  }
  /* ORBIT: berputar sambil mengitari layar, lalu melontarkan kedua cincinnya. Cincin merah terbuka dan melilit kartu seperti ular baja,
     cincin biru masuk seperti simpai; badannya menunggu di samping kartu. */
  /** Kemajuan cincin (0 merah, 1 biru) dari badan sampai terpasang di kartu. */
  function majuCincin(n, w) {
    if (tenang.matches) return 1;
    if (fase === 'pulang') return (pegang.orbit?.[n] ?? 0) * (1 - Math.max(0, Math.min(1, (w - (1 - n) * 0.06) / 0.66)));
    return Math.max(0, Math.min(1, (w - 1.12 - n * 0.22) / 1.30));
  }
  function parkirOrbit() {
    if (sempit()) { const s = Math.min(lebar / 17, tinggiIsi / 13.6); return { x: lebar * 0.38, y: 5.95 * s + 3, s }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(38, kiri / 9.5, (tinggiIsi - 16) / 14.9); return { x: Math.max(s * 3.2, kiri * 0.47), y: 5.95 * s + 10, s };
  }
  function orbitTerpilih(kini, w) {
    if (tenang.matches) w = 9;
    const p = diFormasi(ORBIT, kini); const [fx, fy, fs] = [p.x, p.y, p.s]; const q = parkirOrbit(); const detik = kini / 1000; const h0 = Math.atan2(Math.sin(p.hadap), Math.cos(p.hadap)); const H = tinggi; const HP = sempit();
    const [ax, ay] = tenang.matches ? [0, 0] : [Math.sin(detik * 0.7) * q.s * 0.07, Math.sin(detik * 1.25) * q.s * 0.10]; const hadap = 0.42 + Math.sin(detik * 0.5) * 0.12; let v; // x, y, besar, miring, angguk, hadap
    const kb = tenang.matches ? 1 : fase === 'pulang' ? 1 - halus((w - 0.2) / 0.4) : halus((w - 1.35) / 0.4); p.lebarCincin = 1;
    if (fase === 'pulang') {
      w = Math.max(0, w - LEPAS_ROKET);
      v = lintasan([[0, q.x + ax, q.y + ay, q.s, 0, 0.12, hadap], [0.22, q.x - q.s * 0.3, q.y + q.s * 0.35, q.s, 0.10, 0.20, hadap + 0.3], [0.62, antara(q.x, fx, 0.55), H * 0.46, antara(q.s, fs, 0.5), -0.38, 0.30, 3.6], [1.02, fx, fy - fs * 1.6, fs, 0.10, 0.36, h0 + 2 * Math.PI - 0.15], [TUTUP, fx, fy, fs, 0, ANGGUK, h0 + 2 * Math.PI]], w);
      p.aktif = halus(w / 0.2) * (1 - halus((w - 0.9) / 0.4)); p.api = lintasan([[0, 2.6], [0.3, 7], [0.9, 6], [1.4, nyala[ORBIT]]], w)[0]; p.tegak = halus((w - 0.85) / 0.4); p.lebarCincin = 1 + 0.3 * Math.sin(Math.PI * Math.min(1, w / 1.1));
    } else {
      const besarnya = Math.min(q.s, H / 15); const X = HP ? lebar * 0.60 : lebar * 0.52;
      v = lintasan([[0, fx, fy, fs, 0, ANGGUK, h0], [0.16, fx, fy + fs * 0.7, fs, 0, 0.40, h0 - 0.35], [0.46, antara(fx, X, 0.55), H * 0.36, fs * 0.62, -0.55, 0.05, h0 + 2.0], [0.82, X, H * 0.45, besarnya, 0.34, 0.30, h0 + 5.2], [1.12, antara(X, q.x, 0.55), H * 0.45, besarnya, 0.42, 0.22, 2 * Math.PI + hadap - 0.9], [1.42, q.x - q.s * 0.25, q.y + q.s * 0.10, q.s, -0.12, 0.10, 2 * Math.PI + hadap + 0.16], [1.78, q.x + ax, q.y + ay, q.s, 0, 0.12, 2 * Math.PI + hadap]], w);
      p.aktif = halus(w / 0.2) * (1 - halus((w - 1.2) / 0.5)); p.api = lintasan([[0, nyala[ORBIT]], [0.2, 2], [0.4, 8], [0.75, 4], [1.1, 3.4], [1.8, 2.6]], w)[0]; p.tegak = 1 - halus((w - 0.2) / 0.3); p.lebarCincin = 1 + 0.32 * halus((w - 0.35) / 0.4);
    }
    [p.x, p.y, p.s, p.guling, p.angguk, p.hadap] = v; p.dalam = -1; p.terpilih = true; p.jauh = majuCincin(0, fase === 'pulang' ? w + LEPAS_ROKET : w) > 0; p.sudutCincin = fase === 'pulang' ? w * 7 : Math.min(w, 1.8) * 6.5;
    if (!HP && kb > 0.01) p.biru = { x: q.x, y: tinggiIsi - q.s * 1.95 - 4, s: q.s * 0.92, k: kb };
    return p;
  }
  /** Jalur lilitan di kartu, dalam piksel dan kedalaman: 22 titik berjarak sama. Badannya lewat depan di bawah tulisan, lalu ke belakang kartu. */
  let jalurKartu = null;
  function lilitanOrbit(k) {
    const kunci = `${k.x0 | 0},${k.y0 | 0},${k.x1 | 0},${k.y1 | 0},${isiKartu.classList.contains('kosong')}`; if (jalurKartu?.kunci === kunci) return jalurKartu.titik;
    const [L, T] = [k.x1 - k.x0, k.y1 - k.y0]; const kosong = isiKartu.classList.contains('kosong'); const HP = sempit(); const t = HP ? 3 : 32; const b = kosong ? (HP ? 0.82 : 0.845) : 0.985; // kartu berisi: lilitannya turun ke bingkai bawah, supaya tulisannya terbaca
    const K = [[0.44, 1, 0.9, t * 0.55], [0.22, 1, 1.0, t * 0.75], [0.02, 0.985, 0.8, 0], [0, 0.88, 0.1, -t * 1.9], [0.02, 0.76, -0.9, 0], [0.25, 0.62, -1.5, 0], [0.75, 0.50, -1.5, 0], [0.98, 0.47, -0.8, 0], [1, HP ? 0.60 : 0.545, 0.1, t * 1.05], [0.965, 0.66, 0.95, 0], [0.80, antara(0.70, b, 0.72), 1.15, 0], [0.55, b, 1.2, 0], [0.30, HP && kosong ? antara(0.70, b, 0.72) : kosong ? antara(0.62, b, 0.60) : 0.98, 1.2, 0], [0.10, HP && kosong ? 0.67 : kosong ? 0.50 : 0.93, 1.05, 0], [0, HP && kosong ? 0.55 : kosong ? 0.36 : 0.62, 0.2, -t * 1.9], [0.02, 0.24, -0.8, 0], [0.22, 0.16, -1.4, 0]]
      .map(([x, y, z, g], i) => (i < 2 ? [k.x0 + L * x, k.y0 + T * y + g, z] : [k.x0 + L * x + g, k.y0 + T * y, z]));
    const halusnya = []; for (let i = 0; i <= 160; i++) halusnya.push(lintasan(K.map((q, n) => [n, ...q]), i / 160 * (K.length - 1)));
    const jauh = [0]; for (let i = 1; i <= 160; i++) jauh.push(jauh[i - 1] + Math.hypot(halusnya[i][0] - halusnya[i - 1][0], halusnya[i][1] - halusnya[i - 1][1], (halusnya[i][2] - halusnya[i - 1][2]) * 30));
    const titik = []; for (let n = 0, i = 0; n < 22; n++) { const d = jauh[160] * n / 21; while (i < 159 && jauh[i + 1] < d) i++; const u = (d - jauh[i]) / (jauh[i + 1] - jauh[i] || 1); titik.push(campur(halusnya[i], halusnya[i + 1], Math.min(1, u))); }
    jalurKartu = { kunci, titik }; return titik;
  }
  function gayaOrbit(p, kini, w) {
    if (tenang.matches) w = 9;
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const s = p.s; const detik = kini / 1000; const L = (x, y, z) => { const d = 1 - z / 34; return putarBalik(m, [(x - p.x) / s * d, (p.y - y) / s * d, z]); }; const HP = sempit(); const f = p.putar + p.sudutCincin;
    const k = kartu ? { ...kartu, y1: Math.min(kartu.y1, tinggi + dasar - 26) } : (HP ? { x0: 14, y0: tinggiIsi, x1: lebar - 14, y1: tinggiIsi + 350 } : { x0: galeri.clientWidth * 0.33 - kanvas.offsetLeft, y0: 14, x1: galeri.clientWidth * 0.97 - 124 - kanvas.offsetLeft, y1: tinggiIsi * 0.9 });
    const [cx, cy, lk, tk] = [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, k.x1 - k.x0, k.y1 - k.y0]; const asal = [0, 1].map((n) => ROBOT.cincinOrbit(n, f * (n ? 0.8 : 1), p.lebarCincin)); const [ma, mb] = [0, 1].map((n) => majuCincin(n, w)); const napas = tenang.matches ? 0 : 1;
    const lengkung = (a, b, c, t) => a.map((x, j) => (1 - t) ** 2 * x + 2 * t * (1 - t) * b[j] + t * t * c[j]); const jalur = ma > 0 ? lilitanOrbit(k) : null;
    const merah = (u) => {
      const a = asal[0](u); if (!jalur) return a;
      const c = halus(ma * 1.75 - (1 - u) * 0.75); if (c <= 0) return a; // ujung belakang (u = 1) memimpin
      const q = jalur[Math.round(u * 21)]; const g = Math.sin(detik * 1.3 + u * 9) * napas; const akhir = L(q[0] + g * 1.6, q[1] + Math.cos(detik * 1.1 + u * 7) * 1.8 * napas, q[2] + g * 0.05); if (c >= 1) return akhir;
      const t = u * 2 * Math.PI + Math.PI / 2 + ma * 3.4; const luas = HP ? 0.60 : 0.50; const tengah = L(cx + Math.cos(t) * lk * luas, cy - tk * (HP ? 0.10 : 0.02) + Math.sin(t) * tk * 0.34 - Math.cos(t) * tk * 0.20, 3.2 + Math.sin(t) * 3.2); // berputar lebar di depan kartu dulu
      return lengkung(a, tengah, akhir, c);
    };
    const biru = (u) => {
      const a = asal[1](u); if (mb <= 0) return a;
      const c = halus(mb * 1.15 - 0.15 * Math.abs(Math.sin(u * Math.PI))); const putar = u * 2 * Math.PI + (1 - halus(mb)) * 5.0; const y = -Math.cos(putar); const x = Math.sin(putar); const g = Math.sin(detik * 0.9) * napas;
      const gembung = Math.abs(x) ** 1.4 * (x > 0 ? (HP ? 0.12 : 0.215) + g * 0.006 : -0.10); // sisi depannya melengkung keluar, di antara tulisan dan tombol
      const akhir = L(k.x0 + lk * (HP ? 0.80 : 0.60) + gembung * lk, y < 0 ? cy + y * (tk * 0.5 + Math.min(38, k.y0 - 10)) : cy + y * (tk * 0.5 + (HP ? 18 : Math.max(6, Math.min(38, tinggiIsi - k.y1 - 10)))), x * 1.9); if (c >= 1) return akhir;
      const t = putar; const tengah = L(k.x0 + lk * 0.95 + Math.sin(t) * lk * 0.10, cy - tk * 0.12 - Math.cos(t) * tk * 0.62, 4.5 + Math.sin(t) * 3.4);
      return lengkung(a, tengah, akhir, c);
    };
    const terpasang = ma >= 1 && mb >= 0.95; const kilat = [null, null, null, null];
    if (ma > 0 && !tenang.matches) { // listrik: menjilat dari badan saat cincinnya lepas, lalu dari penjepit ke bingkai kartu
      const sambar = (n, laju, lama) => ((detik * laju + n * 0.61) % 1 < lama ? 1 : 0);
      if (ma < 0.75 && fase !== 'pulang') { for (const n of [0, 1]) if (sambar(n, 5, 0.55)) { const ke = merah(n ? 0.05 : 0.42); const l = Math.hypot(...ke) || 1; kilat[n] = { dari: ke.map((x) => x / l * 2.4), ke: ke.map((x) => x / l * Math.min(l, 5.5)), k: 1 }; } }
      else if (ma >= 0.95) {
        const baru = fase !== 'pulang' && w < 3; const titik = (u) => merah(Math.round(u * 21) / 21);
        if (baru || sambar(0, 0.42, 0.13)) kilat[0] = { dari: titik(0.86), ke: L(k.x0 + 6, antara(k.y0, k.y1, 0.24), 0.5), k: 0.9 }; if (baru || sambar(1, 0.36, 0.12)) kilat[1] = { dari: titik(0.19), ke: L(k.x0 + 6, antara(k.y0, k.y1, 0.74), 0.5), k: 0.9 };
        if (mb > 0.95 && (baru || sambar(2, 0.55, 0.16))) kilat[2] = { dari: titik(0.52), ke: biru(0.30), k: 0.9 }; if (mb > 0.95 && sambar(3, 0.31, 0.12)) kilat[3] = { dari: biru(0.02), ke: L(k.x0 + lk * 0.86, k.y0 + 6, 0.4), k: 0.8 };
      }
    }
    const ke = ma > 0 ? halus(ma) : 0; // arah luar awal: saat melilit, mulai dari sisi depan kartu
    const tegak = [asal[0](0), asal[1](0)].map((v, n) => { const l = Math.hypot(...v) || 1; const d = putarBalik(m, n ? [0, -1, 0] : [0, 0.3, 1]); const e = n ? mb : ke; return v.map((x, j) => x / l * (1 - e) + d[j] * e); });
    return { merah, biru, tegak, kilat: ma > 0 ? kilat : undefined, mata: ma > 0 ? [0.10 * Math.sin(detik * 0.8) + 0.12, 0.05 * Math.sin(detik * 0.6)] : undefined, genggam: ma > 0.35 ? [0, 1, 2, 3, 4].map((no) => ({ no, maju: no < 3 ? ma : mb })) : [] , terpasang };
  }
  /* Kejadian yang terasa sampai ke kartu dan terdengar: dihitung dari waktu, dijalankan sekali saat waktunya lewat. */
  let sudahLewat = 0;
  function tandai() {
    const dari = sudahLewat; const w = waktu; sudahLewat = w; if (fase === 'formasi' || fase === 'pulang' || tenang.matches || w <= dari || w - dari > 0.4) return;
    const lewat = (t) => dari < t && w >= t;
    const guncang = (kuat, miring = 0) => { if (!isiKartu.hidden) isiKartu.animate([{ transform: 'none' }, { transform: `translate(${kuat}px, ${kuat * 0.25}px) rotate(${miring}deg)` }, { transform: `translate(${-kuat * 0.45}px, 0) rotate(${-miring * 0.4}deg)` }, { transform: `translate(${kuat * 0.2}px, 0)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); };
    if (dipilih === TITAN) { if (lewat(1.36)) suara('dentum'); if (lewat(3.36)) suara('kunciLogam'); return; }
    if (dipilih >= N) { if (lewat(1.03)) { suara('kunciLogam'); suara('servo'); } if (lewat(1.2)) suara('kilat'); return; }
    if (dipilih === ORBIT) { if (lewat(0.7)) suara('servo'); if (lewat(1.14)) suara('kilat'); if (lewat(2.36)) { suara('kunciLogam'); guncang(5, 0.2); } if (lewat(2.62)) { suara('kunciLogam'); suara('kilat'); guncang(-4, -0.2); } return; }
    if (dipilih !== VIPER) return;
    if (lewat(1.28)) suara('berondong'); for (const t of [1.42, 1.56, 1.70, 2.05, 2.34]) if (lewat(t)) guncang(3);
    for (const n of [0, 1]) {
      const u = umurRudal(n, w); const u0 = umurRudal(n, dari); if (u >= TERBANG_RUDAL && u0 < TERBANG_RUDAL && u - u0 < 0.5) { const ramai = w < TENANG_VIPER; if (ramai || isiKartu.classList.contains('kosong')) guncang(ramai ? 11 : 5, (n ? -1 : 1) * (ramai ? 0.6 : 0.25)); if (ramai) suara('ledak'); }
    }
  }
  /* NOVA terbang tegak dengan pilot berdiri di geladak: menukik, berbelok miring, lalu melayang di samping kartu. */
  function novaTerpilih(kini, w) {
    const f = diFormasi(NOVA, kini); const p = f; const [fx, fy, fs] = [f.x, f.y, f.s]; const detik = kini / 1000; let q;
    if (sempit()) { const s = Math.min(lebar / 20, tinggiIsi / 11); q = { x: lebar * 0.36, y: tinggiIsi * 0.42, s }; } else {
      const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(40, kiri / 12.9, tinggiIsi / 12.5); q = { x: kiri - s * 6.35, y: tinggiIsi * 0.44, s };
    }
    const [ax, ay] = [Math.sin(detik * 0.8) * q.s * 0.14, Math.sin(detik * 1.35) * q.s * 0.18]; const arahnya = q.x < fx ? -1 : 1; const tengah = tinggi * 0.5; const goyang = 0.035 * Math.sin(detik * 0.8 + 1);
    let v; // x, y, besar, miring, angguk, hadap (0 formasi, 1 melaju, 2 parkir)
    if (fase === 'pergi') {
      v = lintasan([[0, fx, fy, fs, 0, ANGGUK, 0], [0.20, fx - arahnya * fs * 0.7, fy + fs * 0.7, fs, arahnya * -0.10, 0.16, 0.25], [0.56, antara(fx, q.x, 0.34), antara(fy, tengah, 0.6) - fs * 1.6, antara(fs, q.s, 0.35), arahnya * 0.52, 0.34, 1],
        [0.90, antara(fx, q.x, 0.86), tengah - q.s * 0.6, q.s * 0.92, arahnya * 0.40, 0.30, 1.15], [1.18, q.x + arahnya * q.s * 0.6, q.y + q.s * 0.3, q.s * 1.03, arahnya * -0.16, 0.10, 1.9], [1.46, q.x + ax, q.y + ay, q.s, goyang, 0.20, 2]], w);
      p.aktif = halus(w / 0.35) * (1 - halus((w - 1.0) / 0.4)); p.api = lintasan([[0, f.api], [0.35, 10], [0.95, 10], [1.5, 5]], w)[0];
    } else if (fase === 'isi') { v = [q.x + ax, q.y + ay, q.s, goyang, 0.20, 2]; p.aktif = 0.08; p.api = 5; } else {
      v = lintasan([[0, q.x + ax, q.y + ay, q.s, goyang, 0.20, 2], [0.22, q.x, q.y + q.s * 0.4, q.s, 0.08 * arahnya, 0.16, 1.9], [0.58, antara(q.x, fx, 0.36), antara(q.y, tengah, 0.5) - fs, antara(q.s, fs, 0.4), -0.45 * arahnya, 0.32, 1],
        [0.90, antara(q.x, fx, 0.88), antara(tengah, fy, 0.8) - fs * 0.6, fs * 0.97, -0.30 * arahnya, 0.34, 0.5], [1.16, fx, fy + fs * 0.25, fs, 0.06 * arahnya, 0.30, 0.03], [TUTUP, fx, fy, fs, 0, ANGGUK, 0]], w);
      p.aktif = halus((w - 0.1) / 0.3) * (1 - halus((w - 0.8) / 0.4)); p.api = lintasan([[0, 5], [0.4, 9], [0.9, 8], [1.4, f.api]], w)[0];
    }
    const h0 = Math.atan2(Math.sin(f.hadap), Math.cos(f.hadap)); const laju = (fase === 'pulang' ? -1 : 1) * arahnya * 1.05; const parkirnya = 0.62 + 0.10 * Math.sin(detik * 0.6);
    [p.x, p.y, p.s, p.guling, p.angguk] = v; p.tegak = 1; p.hadap = v[5] < 1 ? antara(h0, laju, v[5]) : antara(laju, parkirnya, Math.min(1, v[5] - 1)); p.dalam = -1; p.terpilih = true;
    return p;
  }
  /* KRAKEN berenang seperti cumi: kepala di depan, tentakel merapat di belakang, lalu tegak di samping kartu. */
  function krakenTerpilih(kini, w) {
    const f = diFormasi(KRAKEN, kini); const p = f; const [fx, fy, fs] = [f.x, f.y, f.s]; const detik = kini / 1000; let q;
    if (sempit()) { const s = Math.min(lebar / 21, tinggiIsi / 13.2); q = { x: lebar * 0.42, y: tinggiIsi * 0.50, s }; } else {
      const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; const s = Math.min(40, kiri / 12, tinggiIsi / 13.4); q = { x: kiri - s * 5.3, y: tinggiIsi * 0.50, s };
    }
    const ayunY = Math.sin(detik * 1.25) * q.s * 0.16; const ayunX = Math.sin(detik * 0.7) * q.s * 0.10; const tengah = tinggi * 0.5; const kiriKah = q.x < fx ? 1 : -1; const miring = 0.05 * Math.sin(detik * 0.9);
    let v; // x, y, besar, guling, angguk, campuran hadap
    if (fase === 'pergi') {
      v = lintasan([
        [0, fx, fy, fs, 0, ANGGUK, 0], [0.20, fx + kiriKah * fs * 0.5, fy + fs * 0.7, fs * 1.02, -0.18 * kiriKah, 0.30, 0.02], [0.50, antara(fx, q.x, 0.30), antara(fy, tengah, 0.6) - fs, antara(fs, q.s, 0.35) * 0.9, 1.0 * kiriKah, 0.45, 0.35],
        [0.86, antara(fx, q.x, 0.82), tengah - q.s * 0.8, q.s * 0.88, 0.92 * kiriKah, 0.34, 0.75], [1.16, q.x - kiriKah * q.s * 0.7, q.y - q.s * 0.2, q.s * 1.02, -0.20 * kiriKah, 0.06, 1], [1.46, q.x + ayunX, q.y + ayunY, q.s, miring, 0.12, 1],
      ], w);
      p.ramping = halus((w - 0.16) / 0.22) * (1 - halus((w - 0.84) / 0.30)); p.api = lintasan([[0, f.api], [0.35, 8], [0.9, 8], [1.4, 2.4]], w)[0]; p.aktif = p.ramping;
    } else if (fase === 'isi') { v = [q.x + ayunX, q.y + ayunY, q.s, miring, 0.12, 1]; p.api = 2.4; } else {
      const u = Math.max(0, w - LEPAS);
      v = lintasan([
        [0, q.x + ayunX, q.y + ayunY, q.s, miring, 0.12, 1], [0.18, q.x - kiriKah * q.s * 0.3, q.y + q.s * 0.5, q.s, 0.16 * kiriKah, 0.12, 0.95], [0.55, antara(q.x, fx, 0.42), antara(q.y, tengah, 0.5) - fs, antara(q.s, fs, 0.4) * 0.92, -0.95 * kiriKah, 0.40, 0.55],
        [0.88, antara(q.x, fx, 0.90), antara(tengah, fy, 0.8) - fs * 0.6, fs * 0.96, -0.55 * kiriKah, 0.36, 0.15], [1.14, fx, fy + fs * 0.2, fs, 0.10 * kiriKah, 0.29, 0.02], [TUTUP, fx, fy, fs, 0, ANGGUK, 0],
      ], u);
      p.ramping = halus((u - 0.12) / 0.22) * (1 - halus((u - 0.72) / 0.32)); p.api = lintasan([[0, 2.4], [0.4, 8], [0.9, 7], [1.4, f.api]], u)[0]; p.aktif = p.ramping;
    }
    [p.x, p.y, p.s, p.guling, p.angguk] = v; p.tegak = 1 - Math.min(1, Math.abs(p.guling) / 0.9);
    const h0 = Math.atan2(Math.sin(f.hadap), Math.cos(f.hadap)); p.hadap = antara(h0, (sempit() ? 0.30 : 0.62) + Math.sin(detik * 0.5) * 0.06, v[5]); p.dalam = -1; p.terpilih = true;
    return p;
  }
  const putarBalik = (m, v) => [0, 1, 2].map((i) => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]); // layar ke badan
  const putarkan = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]); // badan ke layar
  /* Lintasan lilitan dalam satuan badan. Titik layar diubah ke ruang KRAKEN, jadi selalu pas dengan letak dan ukuran kartu.
     Kartu berada di z = 0: z positif di depannya, z negatif di belakangnya. */
  function lilitan(p, m, detik) {
    if (!kartu) return [];
    const { x0, y0, x1, y1 } = kartu; const s = p.s; const px = sempit() ? 0.62 : Math.max(1, s / 30);
    const L = (x, y, z) => { const d = 1 - z / 34; return putarBalik(m, [(x - p.x) / s * d, (p.y - y) / s * d, z]); };
    // Melilit sudut: (cx, cy) sudutnya, (ix, iy) arah ke dalam kartu di layar. mendatar: datang dari sisi tegak kartu atau dari sisi atas
    const sudutnya = (no, cx, cy, ix, iy, tebal, mendatar, urut) => {
      const a = mendatar ? [ix, -iy] : [-ix, iy]; const n = [ix, iy]; const h = Math.SQRT1_2; const napas = 1 + Math.sin(detik * 1.3 + urut) * 0.07;
      // Masuk lewat tepi, lewat belakang kartu, muncul di tepi seberang, melintang di depan, lalu ujungnya mengikal di luar tepi
      return [[-1, 0, 20], [0, -1, 26], [1, 0, 33], [0, 1, 40], [-1.12, 0.25, 47]].map(([c, z, dalam], j) => {
        const akhir = j === 4; const lingkar = akhir ? 1 : 1.5; const jauh = dalam * px * (1 + 0.04 * Math.sin(detik * 1.1 + urut + j)); const ring = (jauh + tebal * s * 0.75) * napas; const ikal = akhir ? Math.sin(detik * 1.7 + urut) : 0;
        return [cx + n[0] * h * jauh + a[0] * h * ring * c * lingkar + ikal * 3, cy + n[1] * h * jauh + a[1] * h * ring * c * lingkar - ikal * 4, z * tebal * 1.5 * lingkar * napas];
      });
    };
    // angkat: [samping, tegak, depan] busur tentakel di antara badan dan kartu
    const jadi = (no, titik, angkat) => {
      const { P } = ROBOT.LENGKUNG[no]; const awal = putarkan(m, P[1]); const t = titik[0]; const akhir = [(t[0] - p.x) / s, (p.y - t[1]) / s, t[2]]; const J = [P[0]];
      const tengah = 7 - titik.length; // sisa titik kendali untuk busurnya
      for (let i = 1; i <= tengah; i++) { const u = (i - 0.35) / (tengah + 0.75); const b = 4 * u * (1 - u); const ayun = Math.sin(detik * 1.15 + no + i) * 0.20 * b; J.push(putarBalik(m, awal.map((x, q) => x + (akhir[q] - x) * u + angkat[q] * b + ayun * [0.5, 1, 0.6][q]))); }
      return [...J, ...titik.map((q) => L(...q))];
    };
    if (sempit()) return [
      { no: 4, jalur: jadi(4, sudutnya(4, x0 + 3, y0 + 3, 1, 1, 0.24, false, 0), [-1.4, 0.8, 0.6]) },
      { no: 1, jalur: jadi(1, [[p.x + s * 3.0, y0 - 26, -0.5], [p.x + s * 3.2, y0 - 5, -0.65], [p.x + s * 3.5, y0 - 9, 0.35], [p.x + s * 3.7, y0 + 8, 0.55], [p.x + s * 3.9, y0 + 13, 0.36], [p.x + s * 5.0, y0 + 11 + Math.sin(detik * 1.6) * 2, 0.32]].slice(1), [1.0, 0.8, 0.8]) },
    ];
    const tepi = y0 + (y1 - y0) * 0.52;
    return [
      { no: 3, jalur: jadi(3, sudutnya(3, x0 + 5, y0 + 5, 1, 1, 0.23, true, 0), [0.9, -1.9, 0.9]) },
      { no: 1, puntir: 3.1, jalur: jadi(1, sudutnya(1, x0 + 5, y1 - 5, 1, -1, 0.30, true, 2), [0.7, 1.7, 1.1]) },
      // Mengait tepi kiri: datang dari belakang kartu, ujungnya terkulai di depan bingkai
      { no: 5, jalur: jadi(5, [[x0 - s * 1.0, tepi + s * 0.7, -0.5], [x0 - s * 0.30, tepi + s * 0.25, -0.75], [x0 - s * 0.35, tepi - s * 0.15, 0.55], [x0 + s * 0.42, tepi - s * 0.45, 0.62], [x0 + s * 0.52, tepi - s * 1.3, 0.34], [x0 + s * (0.30 + 0.12 * Math.sin(detik * 1.4)), tepi - s * 2.3, 0.30]].slice(1), [-0.2, -1.5, -0.6]) },
    ];
  }
  /** Bahan gerak KRAKEN saat dipilih: badan pindah lebih dulu, tentakel menyusul, lalu melilit kartu. */
  function gayaKraken(p, kini, w) {
    const m = arah(p.hadap - 0.25, p.angguk, p.guling); const lalu = [];
    const seret = fase === 'isi' ? null : (q, i) => {
      const c = lalu[i] ??= (() => { const mundur = i * 0.030; const c = krakenTerpilih(kini - mundur * 1000, Math.max(0, w - mundur)); return { c, m: arah(c.hadap - 0.25, c.angguk, c.guling) }; })();
      const v = putarkan(c.m, q); return putarBalik(m, [(c.c.x + v[0] * c.c.s - p.x) / p.s, (p.y - (c.c.y - v[1] * c.c.s)) / p.s, v[2]]);
    };
    const daftar = lilitan(p, m, kini / 1000).map((x, n) => ({ ...x, maju: majuGenggam(n, w) })); const tegang = daftar.length ? daftar[0].maju : 0;
    return { ramping: p.ramping || 0, seret, genggam: daftar, kepala: [0.18 * halus(tegang), 0.05 * halus(tegang), 0], rahang: 0.22 * Math.sin(Math.PI * Math.min(1, tegang * 1.2)) };
  }
  /** Pilot: menempel di geladak NOVA, atau terbang sendiri. null kalau tidak terlihat. */
  function keadaanPilot(p, kini, w) {
    if (p.i === KAPSUL) return null;
    const nova = p.i === NOVA; const h = pegangan(); const detik = kini / 1000;
    const geladak = () => { // pusat badan pilot saat berdiri di geladak, di layar
      const m = arah(p.hadap - 0.25, p.angguk, p.guling); const [, Y, Z] = ROBOT.DUDUKAN; const v = [0, 1, 2].map((k) => m[3 + k] * (Y + 2.8) + m[6 + k] * Z); const d = 1 - v[2] / 34; return [p.x + v[0] * p.s / d, p.y - v[1] * p.s / d];
    };
    if (!p.terpilih) return nova ? { menempel: true, sikap: sikapDiam } : null;
    const hidup = campur(S.pegang, S.pegang, 0); hidup[1] += Math.sin(detik * 1.5) * 0.035; hidup[3] += Math.sin(detik * 0.7) * 0.35; hidup[4] += Math.sin(detik * 1.1) * 0.06; hidup[5] += Math.sin(detik * 1.5) * 0.12; hidup[13] += Math.sin(detik * 2.1) * 0.08; hidup[14] += Math.max(0, Math.sin(detik * 2.1)) * 0.18;
    if (sempit()) { const b = S.buka; for (let i = 5; i < 20; i++) hidup[i] = b[i] + (i < 13 ? Math.sin(detik * 1.7 + i) * 0.05 : 0); }
    const tahan = { x: h.x, y: h.y + Math.sin(detik * 1.6) * 3, s: h.s, guling: 0, hadap: sempit() ? -0.3 : -0.12, angguk: 0.03 };
    if (fase === 'isi') return { ...tahan, sikap: hidup, depan: true };
    if (fase === 'pergi') {
      if (w < 1.27) return nova ? { menempel: true, sikap: campur(sikapDiam, S.jongkok, halus((w - 0.2) / 0.4)) } : null;
      const [x0, y0] = nova ? geladak() : [p.x + p.s * 1.5, p.y]; const u = Math.min(1, (w - 1.27) / 0.44); const lari = 1 - (1 - u) ** 1.7; const s0 = nova ? p.s : h.s * 0.45;
      const naik = halus((w - 1.48) / 0.34); const miring = halus((w - 1.27) / 0.16) * 0.42;
      return { x: antara(x0, tahan.x, lari), y: antara(y0, tahan.y, lari) - Math.sin(u * Math.PI) * tinggi * 0.05, s: antara(s0, h.s, halus(u * 1.2)), guling: -(nova ? 0.85 * halus(u * 3) : Math.PI / 2 - miring) * (1 - naik), hadap: antara(0.75 * halus(u * 3), tahan.hadap, naik), angguk: 0.03,
        sikap: campur(campur(S.jongkok, S.lompat, halus(u * 3)), hidup, naik), depan: nova || u > 0.3 };
    }
    w = Math.max(0, w - lamaLepas());
    // Pulang: melayang naik, lalu mendarat lagi di geladak (atau masuk ke kapal lain)
    const u = halus((w - 0.12) / 0.86);
    if (u >= 1) return nova ? { menempel: true, sikap: campur(S.jongkok, S.berdiri, halus((w - 0.9) / 0.35) * 0.55 + 0.45) } : null;
    const [x1, y1] = nova ? geladak() : [p.x, p.y]; const layang = halus(w / 0.35);
    return { x: antara(tahan.x, x1, u), y: antara(tahan.y, y1, u) - Math.sin(u * Math.PI) * tinggi * (sempit() ? 0.05 : 0.20), s: antara(h.s, nova ? p.s : h.s * 0.2, u), guling: nova ? p.guling * halus((w - 0.55) / 0.42) : 0.6 * u, hadap: antara(tahan.hadap, nova ? p.hadap - 0.25 : 0, u), angguk: antara(0.03, nova ? p.angguk : 0.1, u),
      sikap: campur(campur(hidup, S.melayang, layang), S.jongkok, halus((w - 0.75) / 0.25) * 0.55), depan: nova || u < 0.6 };
  }

  /** Semua robot pada saat ini, dari belakang ke depan. */
  function susunan(kini) {
    const daftar = [];
    for (let i = 0; i < SEMUA; i++) {
      if (i >= N ? geser < 0.02 : geser > 0.98) continue; // sesinya sedang tidak terlihat
      if (fase !== 'formasi' && i === dipilih) { daftar.push(terpilih(kini, waktu)); continue; }
      const p = diFormasi(i, kini);
      if (fase !== 'formasi') { // yang lain menyingkir
        const t = fase === 'pergi' ? halus(waktu / 0.45) : fase === 'pulang' ? 1 - halus((waktu - 0.65 - lamaLepas()) / 0.6) : 1;
        p.kuat = 1 - t; p.y -= t * tinggi * 0.10; p.s *= 1 - t * 0.35;
      }
      p.kuat *= p.tampak; if (p.kuat > 0.01) daftar.push(p);
    }
    return daftar.sort((a, b) => b.dalam - a.dalam);
  }

  const T = new Float32Array(16 * BAGIAN); const TP = new Float32Array(16 * BAGIAN);
  for (let k = 0; k < BAGIAN; k++) { T.set(ROBOT.SATU, k * 16); TP.set(ROBOT.SATU, k * 16); }
  const GELADAK = [...ROBOT.SATU]; GELADAK[13] = ROBOT.DUDUKAN[1]; GELADAK[14] = ROBOT.DUDUKAN[2]; const PUSAT = [...ROBOT.SATU]; PUSAT[13] = -2.8;
  const petak = (no) => [no % 4 * 0.25, Math.floor(no / 4) / 3, 0.25, 1 / 3];

  let giliran = -3;
  function gambarkan(kini) {
    const { gl, uGerak, uJatuh, uKartu, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, bayangan, peta } = mesin;
    ukurKartu(); const penuh = tinggi + dasar; // tinggi kanvas seluruhnya
    const r = kanvas.width / lebar; const daftar = susunan(kini);
    gl.uniform2f(uSaja, -9, -9); gl.uniform2f(uSorot, -9, -9); gl.uniform1f(uTurun, 0); gl.uniform1f(uLantai, 0); gl.uniform1f(uB, batas);
    gl.uniform1f(uWaktu, tenang.matches ? 0 : kini / 1000 % 600);
    const wujud = (p, kini2 = kini, w = waktu) => {
      if (p.i === KRAKEN && p.terpilih) p.gaya ??= gayaKraken(p, kini2, w); if (p.i === RAMPART && p.terpilih) p.gaya ??= gayaRampart(p, kini2, w); if (p.i === BASTION && p.terpilih) p.gaya ??= gayaBastion(p, kini2, w); if (p.i === VIPER && p.terpilih) p.gaya ??= gayaViper(p, kini2, w); if (p.i === ORBIT && p.terpilih) p.gaya ??= gayaOrbit(p, kini2, w);
      if (p.i === KAPSUL) { gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); ROBOT.gerakJadul(T, tenang.matches ? 0 : p.detik + p.no, { buka: p.buka, capit: p.capit, listrik: tenang.matches ? 0 : p.listrik ?? p.buka }); gl.uniform4fv(uGerak, T); } else if (p.i) { gl.uniform2f(uLepas, 0, 0); const kepala = ROBOT.GERAK[p.i](T, p.detik + p.i, p.putar, p.aktif, p.gaya); gl.uniform4f(uSendi, ...(p.i === KRAKEN ? kepala : [0, 0, 0, 0])); gl.uniform4fv(uGerak, T); } else {
        const v = BENTUK.portfolio; const n = tenang.matches ? 0 : Math.sin(p.detik * 1.2);
        // VERONICA: modul mekar dan berputar mengelilingi inti saat terbang
        gl.uniform4f(uSendi, v[0] * (1 - p.mekar), v[1] + n * 0.10, v[2] * (1 - p.mekar) + n * 0.05, v[3] + p.mekar * 1.5); gl.uniform2f(uLepas, v[4] * (1 - p.mekar) - p.mekar * 0.1, p.puntir || 0);
      }
      gl.uniformMatrix3fv(uR, false, arah(p.hadap - (p.i ? 0.25 : 0.42), p.angguk, p.guling));
    };
    const wujudPilot = (q) => {
      gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0);
      ROBOT.gerakPilot(TP, q.sikap, q.menempel ? GELADAK : PUSAT); gl.uniform4fv(uGerak, TP);
      if (!q.menempel) gl.uniformMatrix3fv(uR, false, arah(q.hadap, q.angguk, q.guling));
    };
    const badan = (no) => mesin.padat(...bagian[no].bidang); const bayangkan = (no) => mesin.bayangkan(...bagian[no].bidang);
    // Bayangan semua robot dulu, masing-masing di petaknya sendiri. Pilot yang terbang punya petak sendiri.
    if (bayangan) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bayangan); gl.enable(gl.SCISSOR_TEST);
      gl.colorMask(false, false, false, false); gl.uniform1f(uBayang, 1);
      const sudah = new Set(); const keMana = (no) => { const k = [no % 4 * 512, Math.floor(no / 4) * 512, 512, 512]; gl.viewport(...k); gl.scissor(...k); if (!sudah.has(no)) { sudah.add(no); gl.clear(gl.DEPTH_BUFFER_BIT); } };
      // Di formasi geraknya pelan: bayangannya diperbarui bergiliran, kecuali robot yang sedang didekati
      const bergilir = fase === 'formasi' && batas <= -9 && Math.abs(geser - sesi) < 0.01; if (bergilir) giliran++; else giliran = -3; let urut = 0;
      let kapsulTertutup = false;
      for (const p of daftar) {
        if (p.petak === 9) { if (kapsulTertutup) continue; kapsulTertutup = true; }
        if (giliran > 0 && (p.petak ?? 9) === 9 && (urut++ + giliran) % 3 && p.no !== dekat && p.no !== fokus) continue;
        keMana(p.petak ?? p.i); wujud(p); bayangkan(p.i);
        const q = keadaanPilot(p, kini, waktu); if (!q) continue;
        if (!q.menempel) keMana(8);
        wujudPilot(q); bayangkan(PILOT);
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.uniform1f(uBayang, 0); gl.colorMask(true, true, true, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, peta);
    }
    gl.viewport(0, 0, kanvas.width, kanvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const taruh = (x, y, s, dx = 0, dy = 0) => { gl.uniform2f(uO, x / lebar * 2 - 1 + dx, 1 - y / penuh * 2 + dy); gl.uniform2f(uS, 2 * s / lebar, 2 * s / penuh); };

    /** Satu robot beserta pilotnya, atau salah satunya saja. dx, dy: geseran sepersekian piksel */
    const satu = (p, q, dx, dy, hanya) => {
      const gambarPilot = () => {
        wujudPilot(q); if (!q.menempel) { taruh(q.x, q.y, q.s, dx, dy); gl.uniform4f(uPetak, ...petak(8)); }
        gl.uniform1f(uMerah, q.menempel ? p.tegak * 0.4 : 0); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, 0); badan(PILOT);
      };
      if (hanya === 'pilot') { gambarPilot(); return; }
      if (hanya && !q?.menempel) q = null;
      if (q && !q.menempel && !q.depan) { gambarPilot(); gl.clear(gl.DEPTH_BUFFER_BIT); }
      wujud(p, kini - (p.mundur || 0) * 1000, Math.max(0, waktu - (p.mundur || 0))); taruh(p.x, p.y, p.s, dx, dy);
      const melilit = p.terpilih && (p.i === KRAKEN || p.i === ORBIT) && kartu && p.gaya.genggam.some((x) => x.maju > 0.2);
      if (melilit) { // tentakel di belakang kartu tampak samar, yang di depan menjatuhkan bayangan
        gl.uniform4f(uKartu, (kartu.x0 + 3) * r, (penuh - kartu.y1 + 3) * r, (kartu.x1 - 3) * r, (penuh - kartu.y0 - 3) * r);
        gl.uniform1f(uPilih, 3); gl.uniform1f(uJatuh, 1); gl.uniform1f(uKuat, 1); gl.depthFunc(gl.LESS); for (const x of p.gaya.genggam) gl.drawArrays(gl.TRIANGLES, bagian[p.i].bidang[0] + tentakel[p.i][x.no][0], tentakel[p.i][x.no][1]);
        gl.depthFunc(gl.LEQUAL); gl.uniform1f(uJatuh, 0); gl.uniform1f(uPilih, 0); gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      gl.uniform1f(uMerah, Math.max(0, Math.min(1, p.tegak)) * (p.i === NOVA ? 0.4 : 1)); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, batas > -6 ? 0 : p.api * (p.i === NOVA ? 0.42 : p.i === KRAKEN ? 0.5 : 1));
      gl.uniform4f(uPetak, ...petak(p.petak ?? p.i)); badan(p.i); if (melilit) gl.uniform4f(uKartu, 0, 0, 0, 0);
      if (batas > -9) gl.drawArrays(gl.LINES, ...bagian[p.i].garis);
      if (q?.menempel) { gambarPilot(); wujud(p); gl.uniform1f(uApi, batas > -6 ? 0 : p.api * 0.42); }
      if (p.i === KAPSUL && batas <= -6) { gl.depthMask(false); gl.uniform1f(uKuat, p.kuat * 0.17); gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].kaca); gl.depthMask(true); }
      if (batas <= -6) { gl.depthMask(false); gl.uniform1f(uKuat, p.kuat); gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].api); gl.depthMask(true); }
      if (q && !q.menempel && q.depan) { gl.clear(gl.DEPTH_BUFFER_BIT); gambarPilot(); }
    };
    for (const p of daftar) {
      gl.clear(gl.DEPTH_BUFFER_BIT); // digambar dari belakang ke depan
      // Cincin landasan tidak ikut berguling, dan memudar saat robotnya pergi
      const cincin = p.kuat * Math.max(0, Math.min(1, (p.tegak - 0.6) / 0.4)) * (p.terpilih ? 1 - halus(Math.abs(p.s / diFormasi(p.no, kini).s - 1) * 4) : 1);
      if (cincin > 0.02) {
        gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99);
        gl.uniformMatrix3fv(uR, false, arah(0, ANGGUK, 0)); gl.uniform1f(uKuat, cincin * antara(1, 0.55, Math.max(0, p.dalam)));
        if (p.i === KAPSUL) taruh(p.x, p.y + 4.7 * p.s, p.s * 0.60); else taruh(p.x, p.y - LANTAI * p.s, p.s); gl.drawArrays(gl.TRIANGLES, bagian[N].bidang[0], bagian[N].bidang[1] / 2); gl.uniform1f(uB, batas);
      }
      if (p.biru?.k > 0.02) { // cincin biru di bawah kaki TITAN
        gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99); gl.uniformMatrix3fv(uR, false, arah(0, ANGGUK, 0)); gl.uniform1f(uKuat, p.biru.k);
        taruh(p.biru.x, p.biru.y, p.biru.s); gl.drawArrays(gl.TRIANGLES, bagian[N].bidang[0] + bagian[N].bidang[1] / 2, bagian[N].bidang[1] / 2); gl.uniform1f(uB, batas); gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      // Sudah tenang di samping kartu: geraknya pelan, blur tidak terlihat, jadi cukup sekali gambar
      const tenangDiKartu = fase === 'isi' && waktu > (p.i === KRAKEN ? 1.68 : p.i === BASTION ? 2.05 : p.i === TITAN ? 1.72 : p.i === VIPER ? 1.9 : p.i === ORBIT ? 2.9 : p.i === KAPSUL ? 1.75 : 2.6);
      if (!p.terpilih || cuplikan < 2 || tenangDiKartu || tenang.matches) { satu(p, keadaanPilot(p, kini, waktu), 0, 0); continue; }
      const RANA = 0.018; // lama rana terbuka, detik
      const melesat = fase === 'pergi' && waktu > 1.26 && waktu < 1.66; // lompatan pilot: cuplikannya dirapatkan
      const q = keadaanPilot(p, kini, waktu); const sendiri = q && !q.menempel;
      // Robot dan pilot direkam terpisah, masing-masing hanya di daerahnya sendiri
      const rekam = (hanya, jumlah, x, y, jari) => {
        const [x0, y0, x1, y1] = [x - jari, y - jari, x + jari, y + jari].map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? penuh : lebar, v)) * r));
        if (x1 <= x0 || y1 <= y0) return;
        mesin.rekamkan(jumlah, [x0, kanvas.height - y1, x1 - x0, y1 - y0], (u, dx, dy) => {
          const mundur = u * RANA; const w = Math.max(0, waktu - mundur); const c = terpilih(kini - mundur * 1000, w); c.putar -= lajuPutar[c.no] * mundur; c.mundur = mundur;
          // Cuplikan bisa mundur melewati saat pilot lepas atau mendarat; keadaannya tetap mengikuti gambar ini
          let k = keadaanPilot(c, kini - mundur * 1000, w);
          if (!k || Boolean(k.menempel) !== Boolean(q?.menempel)) k = q;
          satu(c, k, dx, dy, hanya);
        });
      };
      const pilotnya = () => rekam('pilot', melesat && cuplikan > 3 ? 8 : Math.min(4, cuplikan), q.x, q.y, q.s * 4.2 + (melesat ? lebar * 0.07 : 12));
      if (sendiri && !q.depan) pilotnya();
      rekam('kapal', p.i === KRAKEN && (fase !== 'pergi' || waktu > 0.8) ? Math.min(3, cuplikan) : p.i === BASTION || p.i === TITAN || p.i === VIPER || p.i === ORBIT ? Math.min(p.i === BASTION || p.i === ORBIT ? 3 : 4, cuplikan) : p.i === RAMPART || fase === 'isi' || melesat ? Math.min(4, cuplikan) : cuplikan, p.x, p.y, (p.i === BASTION || p.i === ORBIT) && p.jauh ? Math.max(lebar, penuh) : p.s * (p.i === TITAN || p.i === VIPER ? 17 : p.i === KRAKEN || p.i === RAMPART ? 13.5 : p.i === KAPSUL ? 10.5 + p.buka * 4.3 : 10.5));
      if (sendiri && q.depan) pilotnya();
    }
    mesin.gambarPijar(); asapkan(daftar.find((p) => p.i === TITAN && p.terpilih)); tandai();
  }

  /* ---- Tombol mengikuti robotnya ---- */
  function letakkanTombol() {
    let depan = sesi * N; formasi.style.setProperty('--geser', geser);
    tombol.forEach((b, i) => {
      if ((i >= N) !== Boolean(sesi)) return; const p = letak(i); const s = p.s * besar[i];
      if (letak(depan).dalam > p.dalam) depan = i;
      const [l, t, naik] = i < N ? [11, 14.5, 6.8] : [7.4, 7.6 + terbuka[i] * 4.3, 3.0 + terbuka[i] * 4.3]; b.style.width = `${s * l}px`; b.style.height = `${s * t}px`;
      b.style.transform = `translate(${p.x + kanvas.offsetLeft - s * l / 2}px, ${p.y - s * naik}px)`;
      b.style.zIndex = Math.round(20 - p.dalam * 18);
      b.classList.toggle('kiri', p.x + s * 5 + 210 > lebar && p.x > lebar / 2);
    });
    const tampil = fokus >= 0 && tombol[fokus].matches(':focus-visible') ? fokus : dekat >= 0 ? dekat : depan;
    tombol.forEach((b, i) => b.classList.toggle('tampil', i === tampil && fase === 'formasi' && batas <= -9 && Math.abs(geser - sesi) < 0.1));
  }
  function cariDekat() {
    dekat = -1;
    if (!kursor || fase !== 'formasi' || Math.abs(geser - sesi) > 0.25) return;
    let terbaik = 1;
    for (let i = sesi * N; i < (sesi + 1) * N; i++) {
      const p = letak(i); const d = i < N ? Math.hypot((kursor.x - p.x) / (p.s * 7.5), (kursor.y - p.y) / (p.s * 9)) + p.dalam * 0.25 : Math.hypot((kursor.x - p.x) / (p.s * 4.2), (kursor.y - p.y + p.s * terbuka[i] * 2.1) / (p.s * (4.6 + terbuka[i] * 2.4))) + p.dalam * 0.2 - terbuka[i] * 0.12;
      if (d < terbaik) { terbaik = d; dekat = i; }
    }
  }

  const irama = buatIrama(); let tajam = 1;
  const gambarBesar = document.getElementById('dialog-gambar');
  function langkah(kini) {
    bingkai = 0;
    if (!mesin || !lebar || !kanvas.clientWidth) return;
    if (gambarBesar.open) { lama = kini; mulai(); return; } // tertutup gambar portfolio: adegannya diam, supaya bolanya mulus
    const jarak = kini - lama; if (irama.tunda(kini, jarak, batas <= -9 && !seret && fase === 'formasi' && Math.abs(geser - sesi) < 0.01)) { mulai(); return; }
    const dt = Math.max(0, Math.min(0.05, jarak / 1000)); lama = kini;
    // Perangkat lambat: blur gerak dulu, ketajaman paling akhir
    if (batas <= -9) { const rata = irama.berat(jarak); if (rata) { if (fase !== 'formasi' && cuplikan > 1) cuplikan = cuplikan > 3 ? 3 : 1; else if (fase === 'formasi' || cuplikan < 2) { mutu = turunkan(mutu, tajam, rata); sesuaikan(); } } }
    if (tenang.matches) batas = -9; else if (batas > -9) batas -= dt * 16;
    if (fase !== 'formasi') waktu += Math.min(0.3, Math.max(0, jarak / 1000));
    if (fase === 'pergi' && waktu > 1.78) fase = 'isi';
    if (fase === 'pulang' && waktu > lamaTutup()) { fase = 'formasi'; dipilih = -1; tataKapsul(); }
    cariDekat();
    const berhenti = tenang.matches || fase !== 'formasi' || dekat >= 0 || fokus >= 0 || seret;
    lajuSudut += ((berhenti ? 0 : 0.17) - lajuSudut) * (1 - Math.exp(-(berhenti ? 7 : 2.5) * dt));
    sudut += lajuSudut * dt; geser = tenang.matches || Math.abs(sesi - geser) < 0.002 ? sesi : geser + (sesi - geser) * (1 - Math.exp(-4.2 * dt));
    for (let i = 0; i < SEMUA; i++) {
      const kena = fase === 'formasi' && (i === dekat || i === fokus); const k = 1 - Math.exp(-9 * dt);
      // Kaki dan baling-baling: santai di formasi, kencang saat didekati atau terbang
      const tujuLaju = tenang.matches ? 0 : i === dipilih && fase !== 'formasi' ? (fase === 'isi' ? 1.1 : 6.5) : kena ? 5 : 2.4;
      lajuPutar[i] += (tujuLaju - lajuPutar[i]) * (1 - Math.exp(-4 * dt)); putaran[i] = (putaran[i] + lajuPutar[i] * dt) % (Math.PI * 400);
      besar[i] += ((kena ? 1.12 : 1) - besar[i]) * k; nyala[i] += ((kena ? 6.5 : 3.6) - nyala[i]) * k;
      if (i >= N && !(i === dipilih && fase !== 'formasi')) { const mau = fase === 'formasi' && (i === dekat || (i === fokus && tombol[i].matches(':focus-visible'))) ? 1 : 0; terbuka[i] = tenang.matches ? mau : terbuka[i] + (mau - terbuka[i]) * (1 - Math.exp(-(mau ? 8 : 6) * dt)); if (terbuka[i] < 0.004) terbuka[i] = 0; }
    }
    // Pilot sesekali mempersilakan ke kanan dan ke kiri; langsung saat didekati
    if (!tenang.matches) {
      const cepat = fase === 'formasi' && (dekat === NOVA || fokus === NOVA); if (cepat && sapa > 3.4 && sapa < 8) sapa = 0;
      sapa = (sapa + dt) % 9; const a = sapa; const tujuan = a < 0.35 || a > 3.3 ? S.berdiri : a < 1.05 ? S.kanan : a < 1.8 ? S.kiri : S.buka;
      const k = 1 - Math.exp(-8 * dt); for (let i = 0; i < 20; i++) sikapDiam[i] += (tujuan[i] - sikapDiam[i]) * k;
    }
    letakkanTombol(); gambarkan(kini);
    formasi.style.cursor = dekat >= 0 && fase === 'formasi' ? 'pointer' : '';
    if (!tenang.matches || fase === 'pergi') mulai();
  }
  pindahSesi(0, true);
  function mulai() { if (!bingkai && mesin) bingkai = requestAnimationFrame(langkah); }

  /* ---- Mouse dan sentuhan ---- */
  const titik = (e) => { const k = kanvas.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; };
  formasi.addEventListener('pointermove', (e) => {
    if (seret) {
      const dx = e.clientX - seret.x; seret.x = e.clientX; seret.jauh += Math.abs(dx);
      if (seret.jauh > 8) { tergeser = true; sudut += dx / Math.max(260, lebar * 0.4); }
    }
    kursor = e.pointerType === 'mouse' ? titik(e) : null; mulai();
  });
  formasi.addEventListener('pointerleave', () => { kursor = null; });
  formasi.addEventListener('pointerdown', (e) => { tergeser = false; if (fase === 'formasi' && !e.button) seret = { x: e.clientX, jauh: 0 }; });
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { seret = null; if (tergeser) setTimeout(() => { tergeser = false; }, 60); }); // klik dari keyboard sesudahnya tetap berlaku
  // Klik di dekat robot sama dengan klik robotnya
  formasi.addEventListener('click', (e) => { if (!tergeser && !e.target.closest('.robot') && dekat >= 0) pilih(dekat); });

  function sesuaikan() {
    lebar = kanvas.clientWidth; tinggi = formasi.clientHeight; dasar = Math.max(0, kanvas.clientHeight - tinggi); if (tinggi && (galeri.dataset.fase === 'isi' || dipilih < 0)) tinggiIsi = tinggi;
    if (!lebar || !tinggi) return;
    const r = Math.min(2, Math.max(1.25, devicePixelRatio || 1), Math.max(1, Math.sqrt(1.9e6 / (lebar * (tinggi + dasar))))) * mutu; tajam = r;
    const l = Math.round(lebar * r); const t = Math.round((tinggi + dasar) * r);
    if (kanvas.width !== l || kanvas.height !== t) { kanvas.width = l; kanvas.height = t; }
  }
  new ResizeObserver(() => { sesuaikan(); lama = performance.now(); if (mesin && lebar) { mesin.rekamkan(1, [0, 0, 1, 1], () => {}); letakkanTombol(); gambarkan(lama); mulai(); } }).observe(kanvas);

  // Mulai menyiapkan model setelah berhasil masuk, supaya menu Portfolio langsung terbuka
  const kepala = document.getElementById('bilah');
  new MutationObserver(() => { if (!kepala.hidden && !model.length) setTimeout(() => siapkan(), 2500); }).observe(kepala, { attributeFilter: ['hidden'] });
})();
