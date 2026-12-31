/* Menu Portfolio: delapan robot berputar pelan membentuk lingkaran. Robot yang dipilih menjauh,
   berguling mendatar di sisi kiri, lalu pilotnya melompat membentangkan panel isinya (diisi oleh app.js).
   Hanya hiasan dan tombol: berkas ini tidak menerima isi brankas. Mesin gambarnya dari kapal3d.js, bentuknya dari robot.js. */
'use strict';
(() => {
  const galeri = document.querySelector('.galeri'); const formasi = galeri.querySelector('.formasi');
  const { DATA, BENTUK, buatModel, buatMesin, bacaCahaya, modelUtama, suara, BAGIAN } = KAPAL3D;
  const N = ROBOT.NAMA.length; const PILOT = N + 1; const RAMPART = 1; const NOVA = 3; const KRAKEN = 7; const JARAK = 2 * Math.PI / N;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const kabari = (nama, detail) => document.dispatchEvent(new CustomEvent(nama, { detail }));

  /* ---- Tombol: satu per robot, mengikuti letaknya. Judulnya ditulis app.js. ---- */
  const tombol = ROBOT.NAMA.map((nama, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'robot'; b.dataset.robot = i + 1;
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
      else if (i === N) model.push(buatModel(ROBOT.cincin));
      else if (i === PILOT) model.push(buatModel(ROBOT.pilot));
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
    tentakel = Array.from({ length: 8 }, () => [0, 0]); { const v = model[KRAKEN].bidang; for (let i = v.length / DATA - 1; i >= 0; i--) { const no = v[i * DATA + 11] - 40; if (no >= 0) { tentakel[no][0] = i; tentakel[no][1]++; } } }
    let [a, b, c] = [0, hasil.bidang.length / DATA, (hasil.bidang.length + hasil.garis.length) / DATA];
    bagian = model.map((m) => {
      const p = { bidang: [a, m.bidang.length / DATA], garis: [b, m.garis.length / DATA], api: [c, m.api.length / DATA] };
      a += p.bidang[1]; b += p.garis[1]; c += p.api[1];
      return p;
    });
    return hasil;
  }
  function cahayaSemua(jumlah) {
    const hasil = new Uint8Array(jumlah * 2).fill(255);
    hasil.set(bacaCahaya(bagian[0].bidang[1]));
    for (const [r, urutan] of [...Array.from({ length: N - 1 }, (_, i) => [i + 1, i + 1]), [PILOT, N]]) { // urutan di cahaya.js
      const c = typeof CAHAYA_KAPAL === 'undefined' ? null : CAHAYA_KAPAL[urutan]; const [awal, titik] = bagian[r].bidang;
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
  const besar = new Float32Array(N).fill(1); const nyala = new Float32Array(N).fill(4);
  const putaran = new Float32Array(N); const lajuPutar = new Float32Array(N).fill(2); let cuplikan = 6; // cuplikan: untuk blur gerak
  const halus = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  const antara = (a, b, t) => a + (b - a) * t;

  /** Letak robot di formasi: x, y pusat badan (px), s px per meter, dalam 0 (depan) sampai 1 (belakang). */
  function letak(i) {
    const a = i * JARAK + sudut; const c = Math.cos(a); const dalam = (1 - c) / 2;
    const s = Math.min(tinggi * 0.46 / 13, lebar / 46) / (1 + dalam * 1.15);
    const jari = Math.min(lebar * 0.40, tinggi * 1.02);
    return { x: lebar / 2 + Math.sin(a) * jari * (1 - dalam * 0.28), y: tinggi * 0.565 - dalam * tinggi * 0.33, s, dalam, hadap: a, guling: 0 };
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
    dipilih = i; waktu = 0; sudahBuka = false; kartu = null; clearTimeout(tungguFase);
    galeri.dataset.fase = 'isi';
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
    const lepas = lamaLepas() && !langsung && !tenang.matches && mesin; pegang.akhir = [0, 1, 2].map((n) => majuGenggam(n, waktu)); pegang.roket = majuRoket(waktu); clearTimeout(tungguFase);
    // Di HP susunannya melebar saat menutup, jadi tunggu sampai kartunya selesai tergulung (sama dengan app.js)
    const tunda = langsung || tenang.matches || !mesin ? 0 : lepas ? (dipilih === KRAKEN ? 880 : 560) : sempit() ? 230 : 0;
    if (tunda) tungguFase = setTimeout(() => { galeri.dataset.fase = 'formasi'; }, tunda); else galeri.dataset.fase = 'formasi';
    waktu = 0;
    if (langsung || tenang.matches || !mesin) { fase = 'formasi'; dipilih = -1; } else { fase = 'pulang'; suara('mendarat'); }
    mulai();
  }
  document.addEventListener('veronica:pulang', ({ detail }) => pulang(detail?.langsung));
  document.addEventListener('veronica:menu', ({ detail }) => {
    if (fase !== 'formasi') pulang(true);
    if (detail.menu !== 'portfolio' || detail.diam) return;
    siapkan(true); suara('wujud'); mulai();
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
  const lamaLepas = () => (dipilih === KRAKEN ? LEPAS : dipilih === RAMPART ? LEPAS_ROKET : 0);
  const lamaTutup = () => TUTUP + lamaLepas();
  /** Kemajuan lilitan ke-n (0-1), dihitung dari detik sejak fase dimulai. */
  function majuGenggam(n, w) {
    if (tenang.matches) return 1;
    if (fase === 'pulang') return pegang.akhir[n] * (1 - halus((w - n * 0.07) / 0.95));
    return Math.max(0, Math.min(1, (w - 1.42 - n * 0.16) / 1.05));
  }

  /** Robot di formasi. */
  function diFormasi(i, kini) {
    const p = { i, ...letak(i), kuat: 1, api: nyala[i], angguk: ANGGUK, tegak: 1, aktif: 0, putar: putaran[i], detik: kini / 1000, mekar: 0 };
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
    for (let i = 0; i < N; i++) {
      if (fase !== 'formasi' && i === dipilih) { daftar.push(terpilih(kini, waktu)); continue; }
      const p = diFormasi(i, kini);
      if (fase !== 'formasi') { // yang lain menyingkir
        const t = fase === 'pergi' ? halus(waktu / 0.45) : fase === 'pulang' ? 1 - halus((waktu - 0.65 - lamaLepas()) / 0.6) : 1;
        p.kuat = 1 - t; p.y -= t * tinggi * 0.10; p.s *= 1 - t * 0.35;
      }
      if (p.kuat > 0.01) daftar.push(p);
    }
    return daftar.sort((a, b) => b.dalam - a.dalam);
  }

  const T = new Float32Array(16 * BAGIAN); const TP = new Float32Array(16 * BAGIAN);
  for (let k = 0; k < BAGIAN; k++) { T.set(ROBOT.SATU, k * 16); TP.set(ROBOT.SATU, k * 16); }
  const GELADAK = [...ROBOT.SATU]; GELADAK[13] = ROBOT.DUDUKAN[1]; GELADAK[14] = ROBOT.DUDUKAN[2]; const PUSAT = [...ROBOT.SATU]; PUSAT[13] = -2.8;
  const petak = (no) => [no % 4 * 0.25, Math.floor(no / 4) / 3, 0.25, 1 / 3];

  function gambarkan(kini) {
    const { gl, uGerak, uJatuh, uKartu, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, bayangan, peta } = mesin;
    ukurKartu(); const penuh = tinggi + dasar; // tinggi kanvas seluruhnya
    const r = kanvas.width / lebar; const daftar = susunan(kini);
    gl.uniform2f(uSaja, -9, -9); gl.uniform2f(uSorot, -9, -9); gl.uniform1f(uTurun, 0); gl.uniform1f(uLantai, 0); gl.uniform1f(uB, batas);
    gl.uniform1f(uWaktu, tenang.matches ? 0 : kini / 1000 % 600);
    const wujud = (p, kini2 = kini, w = waktu) => {
      if (p.i === KRAKEN && p.terpilih) p.gaya ??= gayaKraken(p, kini2, w); if (p.i === RAMPART && p.terpilih) p.gaya ??= gayaRampart(p, kini2, w);
      if (p.i) { gl.uniform2f(uLepas, 0, 0); const kepala = ROBOT.GERAK[p.i](T, p.detik + p.i, p.putar, p.aktif, p.gaya); gl.uniform4f(uSendi, ...(p.i === KRAKEN ? kepala : [0, 0, 0, 0])); gl.uniform4fv(uGerak, T); } else {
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
    const badan = (no) => gl.drawArrays(gl.TRIANGLES, ...bagian[no].bidang);
    // Bayangan semua robot dulu, masing-masing di petaknya sendiri. Pilot yang terbang punya petak sendiri.
    if (bayangan) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bayangan); gl.viewport(0, 0, 2048, 1536); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.uniform1f(uBayang, 1); gl.uniform1f(uPilih, 2);
      const keMana = (no) => gl.viewport(no % 4 * 512, Math.floor(no / 4) * 512, 512, 512);
      for (const p of daftar) {
        keMana(p.i); wujud(p); badan(p.i);
        const q = keadaanPilot(p, kini, waktu); if (!q) continue;
        if (!q.menempel) keMana(8);
        wujudPilot(q); badan(PILOT);
      }
      gl.uniform1f(uBayang, 0); gl.uniform1f(uPilih, 0); gl.colorMask(true, true, true, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, peta);
    }
    gl.viewport(0, 0, kanvas.width, kanvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const taruh = (x, y, s, dx = 0, dy = 0) => { gl.uniform2f(uO, x / lebar * 2 - 1 + dx, 1 - y / penuh * 2 + dy); gl.uniform2f(uS, 2 * s / lebar, 2 * s / penuh); };

    /** Satu robot beserta pilotnya, atau salah satunya saja. dx, dy: geseran sepersekian piksel */
    const satu = (p, q, dx, dy, hanya) => {
      const gambarPilot = () => {
        wujudPilot(q); if (!q.menempel) { taruh(q.x, q.y, q.s, dx, dy); gl.uniform4f(uPetak, ...petak(8)); }
        gl.uniform1f(uMerah, q.menempel ? p.tegak : 0); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, 0); badan(PILOT);
      };
      if (hanya === 'pilot') { gambarPilot(); return; }
      if (hanya && !q?.menempel) q = null;
      if (q && !q.menempel && !q.depan) { gambarPilot(); gl.clear(gl.DEPTH_BUFFER_BIT); }
      wujud(p, kini - (p.mundur || 0) * 1000, Math.max(0, waktu - (p.mundur || 0))); taruh(p.x, p.y, p.s, dx, dy);
      const melilit = p.terpilih && p.i === KRAKEN && kartu && p.gaya.genggam.some((x) => x.maju > 0.2);
      if (melilit) { // tentakel di belakang kartu tampak samar, yang di depan menjatuhkan bayangan
        gl.uniform4f(uKartu, (kartu.x0 + 3) * r, (penuh - kartu.y1 + 3) * r, (kartu.x1 - 3) * r, (penuh - kartu.y0 - 3) * r);
        gl.uniform1f(uPilih, 3); gl.uniform1f(uJatuh, 1); gl.uniform1f(uKuat, 1); gl.depthFunc(gl.LESS); for (const x of p.gaya.genggam) gl.drawArrays(gl.TRIANGLES, bagian[p.i].bidang[0] + tentakel[x.no][0], tentakel[x.no][1]);
        gl.depthFunc(gl.LEQUAL); gl.uniform1f(uJatuh, 0); gl.uniform1f(uPilih, 0); gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      gl.uniform1f(uMerah, Math.max(0, Math.min(1, p.tegak))); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, batas > -6 ? 0 : p.api * (p.i === NOVA ? 0.42 : p.i === KRAKEN ? 0.5 : 1));
      gl.uniform4f(uPetak, ...petak(p.i)); badan(p.i); if (melilit) gl.uniform4f(uKartu, 0, 0, 0, 0);
      if (batas > -9) gl.drawArrays(gl.LINES, ...bagian[p.i].garis);
      if (q?.menempel) { gambarPilot(); wujud(p); gl.uniform1f(uApi, batas > -6 ? 0 : p.api * 0.42); }
      if (batas <= -6) { gl.depthMask(false); gl.uniform1f(uKuat, p.kuat); gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].api); gl.depthMask(true); }
      if (q && !q.menempel && q.depan) { gl.clear(gl.DEPTH_BUFFER_BIT); gambarPilot(); }
    };
    for (const p of daftar) {
      gl.clear(gl.DEPTH_BUFFER_BIT); // digambar dari belakang ke depan
      // Cincin landasan tidak ikut berguling, dan memudar saat robotnya pergi
      const cincin = p.kuat * Math.max(0, Math.min(1, (p.tegak - 0.6) / 0.4)) * (p.terpilih ? 1 - halus(Math.abs(p.s / diFormasi(p.i, kini).s - 1) * 4) : 1);
      if (cincin > 0.02) {
        gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99);
        gl.uniformMatrix3fv(uR, false, arah(0, ANGGUK, 0)); gl.uniform1f(uKuat, cincin * antara(1, 0.55, Math.max(0, p.dalam)));
        taruh(p.x, p.y - LANTAI * p.s, p.s); badan(N); gl.uniform1f(uB, batas);
      }
      // Sudah tenang di samping kartu: geraknya pelan, blur tidak terlihat, jadi cukup sekali gambar
      const tenangDiKartu = fase === 'isi' && waktu > (p.i === KRAKEN ? 1.68 : 2.6);
      if (!p.terpilih || cuplikan < 2 || tenangDiKartu || tenang.matches) { satu(p, keadaanPilot(p, kini, waktu), 0, 0); continue; }
      const RANA = 0.018; // lama rana terbuka, detik
      const melesat = fase === 'pergi' && waktu > 1.26 && waktu < 1.66; // lompatan pilot: cuplikannya dirapatkan
      const q = keadaanPilot(p, kini, waktu); const sendiri = q && !q.menempel;
      // Robot dan pilot direkam terpisah, masing-masing hanya di daerahnya sendiri
      const rekam = (hanya, jumlah, x, y, jari) => {
        const [x0, y0, x1, y1] = [x - jari, y - jari, x + jari, y + jari].map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? penuh : lebar, v)) * r));
        if (x1 <= x0 || y1 <= y0) return;
        mesin.rekamkan(jumlah, [x0, kanvas.height - y1, x1 - x0, y1 - y0], (u, dx, dy) => {
          const mundur = u * RANA; const w = Math.max(0, waktu - mundur); const c = terpilih(kini - mundur * 1000, w); c.putar -= lajuPutar[c.i] * mundur; c.mundur = mundur;
          // Cuplikan bisa mundur melewati saat pilot lepas atau mendarat; keadaannya tetap mengikuti gambar ini
          let k = keadaanPilot(c, kini - mundur * 1000, w);
          if (!k || Boolean(k.menempel) !== Boolean(q?.menempel)) k = q;
          satu(c, k, dx, dy, hanya);
        });
      };
      const pilotnya = () => rekam('pilot', melesat && cuplikan > 3 ? 8 : Math.min(4, cuplikan), q.x, q.y, q.s * 4.2 + (melesat ? lebar * 0.07 : 12));
      if (sendiri && !q.depan) pilotnya();
      rekam('kapal', p.i === KRAKEN && (fase !== 'pergi' || waktu > 0.8) ? Math.min(3, cuplikan) : p.i === RAMPART || fase === 'isi' || melesat ? Math.min(4, cuplikan) : cuplikan, p.x, p.y, p.s * (p.i === KRAKEN || p.i === RAMPART ? 13.5 : 10.5));
      if (sendiri && q.depan) pilotnya();
    }
    mesin.gambarPijar();
  }

  /* ---- Tombol mengikuti robotnya ---- */
  function letakkanTombol() {
    let depan = 0;
    tombol.forEach((b, i) => {
      const p = letak(i); const s = p.s * besar[i];
      if (letak(depan).dalam > p.dalam) depan = i;
      b.style.width = `${s * 11}px`; b.style.height = `${s * 14.5}px`;
      b.style.transform = `translate(${p.x + kanvas.offsetLeft - s * 5.5}px, ${p.y - s * 6.8}px)`;
      b.style.zIndex = Math.round(20 - p.dalam * 18);
      b.classList.toggle('kiri', p.x + s * 5 + 210 > lebar && p.x > lebar / 2);
    });
    const tampil = fokus >= 0 && tombol[fokus].matches(':focus-visible') ? fokus : dekat >= 0 ? dekat : depan;
    tombol.forEach((b, i) => b.classList.toggle('tampil', i === tampil && fase === 'formasi' && batas <= -9));
  }
  function cariDekat() {
    dekat = -1;
    if (!kursor || fase !== 'formasi') return;
    let terbaik = 1;
    for (let i = 0; i < N; i++) {
      const p = letak(i); const d = Math.hypot((kursor.x - p.x) / (p.s * 7.5), (kursor.y - p.y) / (p.s * 9)) + p.dalam * 0.25;
      if (d < terbaik) { terbaik = d; dekat = i; }
    }
  }

  let lambat = 0; let hitung = 0; let jumlahWaktu = 0;
  const gambarBesar = document.getElementById('dialog-gambar');
  function langkah(kini) {
    bingkai = 0;
    if (!mesin || !lebar || !kanvas.clientWidth) return;
    if (gambarBesar.open) { lama = kini; mulai(); return; } // tertutup gambar portfolio: adegannya diam, supaya bolanya mulus
    const jarak = kini - lama; const dt = Math.max(0, Math.min(0.05, jarak / 1000)); lama = kini;
    // Komputer lambat: ketajaman diturunkan bertahap
    if (jarak > 0 && jarak < 1000 && batas <= -9) {
      jumlahWaktu += jarak; hitung++;
      if (jumlahWaktu > 900) { lambat = jumlahWaktu / hitung > 26 ? lambat + 1 : 0; jumlahWaktu = hitung = 0; if (lambat > 1) { lambat = 0; if (fase !== 'formasi' && cuplikan > 1) cuplikan = cuplikan > 3 ? 3 : 1; else if (mutu > 0.5) { mutu = Math.max(0.5, mutu * 0.75); sesuaikan(); } } }
    }
    if (tenang.matches) batas = -9; else if (batas > -9) batas -= dt * 16;
    if (fase !== 'formasi') waktu += Math.min(0.3, Math.max(0, jarak / 1000));
    if (fase === 'pergi' && waktu > 1.78) fase = 'isi';
    if (fase === 'pulang' && waktu > lamaTutup()) { fase = 'formasi'; dipilih = -1; }
    cariDekat();
    const berhenti = tenang.matches || fase !== 'formasi' || dekat >= 0 || fokus >= 0 || seret;
    lajuSudut += ((berhenti ? 0 : 0.17) - lajuSudut) * (1 - Math.exp(-(berhenti ? 7 : 2.5) * dt));
    sudut += lajuSudut * dt;
    for (let i = 0; i < N; i++) {
      const kena = fase === 'formasi' && (i === dekat || i === fokus); const k = 1 - Math.exp(-9 * dt);
      // Kaki dan baling-baling: santai di formasi, kencang saat didekati atau terbang
      const tujuLaju = tenang.matches ? 0 : i === dipilih && fase !== 'formasi' ? (fase === 'isi' ? 1.1 : 6.5) : kena ? 5 : 2.4;
      lajuPutar[i] += (tujuLaju - lajuPutar[i]) * (1 - Math.exp(-4 * dt)); putaran[i] = (putaran[i] + lajuPutar[i] * dt) % (Math.PI * 400);
      besar[i] += ((kena ? 1.12 : 1) - besar[i]) * k; nyala[i] += ((kena ? 6.5 : 3.6) - nyala[i]) * k;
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
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { seret = null; });
  // Klik di dekat robot sama dengan klik robotnya
  formasi.addEventListener('click', (e) => { if (!tergeser && !e.target.closest('.robot') && dekat >= 0) pilih(dekat); });

  function sesuaikan() {
    lebar = kanvas.clientWidth; tinggi = formasi.clientHeight; dasar = Math.max(0, kanvas.clientHeight - tinggi); if (tinggi && (galeri.dataset.fase === 'isi' || dipilih < 0)) tinggiIsi = tinggi;
    if (!lebar || !tinggi) return;
    const r = Math.min(2, Math.max(1.25, devicePixelRatio || 1), Math.max(1, Math.sqrt(1.9e6 / (lebar * (tinggi + dasar))))) * mutu;
    const l = Math.round(lebar * r); const t = Math.round((tinggi + dasar) * r);
    if (kanvas.width !== l || kanvas.height !== t) { kanvas.width = l; kanvas.height = t; }
  }
  new ResizeObserver(() => { sesuaikan(); lama = performance.now(); if (mesin && lebar) { mesin.rekamkan(1, [0, 0, 1, 1], () => {}); letakkanTombol(); gambarkan(lama); mulai(); } }).observe(kanvas);

  // Mulai menyiapkan model setelah berhasil masuk, supaya menu Portfolio langsung terbuka
  const kepala = document.getElementById('bilah');
  new MutationObserver(() => { if (!kepala.hidden && !model.length) setTimeout(() => siapkan(), 2500); }).observe(kepala, { attributeFilter: ['hidden'] });
})();
