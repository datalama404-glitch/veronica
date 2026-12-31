/* Sutradara adegan penyatuan: Nova memanggil VERONICA, VERONICA melepaskan ketujuh belas bagiannya, semuanya
   mengejar Nova sambil terbang, mengunci satu per satu menjadi GAMA, lalu GAMA turun menembus atmosfer ke atas awan.
   Dipakai beranda.js. Letak di dunia dalam meter; titik asal adalah tempat penyatuan. Semua letak dihitung dari waktu,
   jadi adegannya bisa dilewati kapan saja tanpa meninggalkan keadaan setengah jadi. */
'use strict';
const FUSI = (() => {
  const { kali, pindah, RX, RY, RZ, rangkai } = ROBOT.matriks; const { DATA } = KAPAL3D; const PI = Math.PI;
  const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const halus = (t) => { const x = jepit(t); return x * x * (3 - 2 * x); };
  const antara = (a, b, t) => a + (b - a) * t; const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const skala = (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
  const lentur = (t) => { const x = jepit(t); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; }; // sedikit melewati tujuan, lalu mengunci
  const elemen = (nama) => document.getElementById(nama);

  /* ---- Babak, dalam detik ---- */
  const B = { panggil: 1.4, sinkron: 5.4, lepas: 7.3, pergi: 8.6, rakit: 13.0, jarak: 0.33, aktif: 19.2, turun: 21.6, awan: 24.7, rem: 26.0, selesai: 29.0 };
  const LAMA_KEMBALI = 4.6;
  const TEKS = [[0.2, 'GAMA protocol engaged'], [1.8, 'Nova is calling VERONICA'], [5.4, 'Synchronizing systems'], [7.3, 'VERONICA sheds her armor'], [9.9, 'Pursuit formation'], [13.0, 'Fusion begins'], [19.0, 'Reactor online'], [22.0, 'Entering the atmosphere'], [24.9, 'Breaking through the clouds'], [27.2, '']];
  /* Urutan mengunci: kaki dulu, kepala terakhir. [bagian GAMA, potongan VERONICA]. Potongan: modul x 4 + (0 hidung, 1 dada, 2 kaki, 3 pendorong), 16 inti */
  const PASANG = [[13, 3], [14, 7], [11, 2], [12, 6], [9, 10], [10, 14], [0, 11], [1, 15], [15, 1], [5, 9], [6, 13], [7, 8], [8, 12], [3, 5], [4, 4], [2, 0]];
  const KUNCI = PASANG.map((_, i) => B.rakit + 0.75 + i * B.jarak);
  /* Tempat tiap potongan dalam formasi kejar: dua gugus besar dan beberapa yang sendirian, di belakang dan di atas Nova */
  const FORMASI = []; [[3, -9.5, 5.2, -4], [2, -7.2, 7.0, -5], [8, -5.2, 5.4, -4.6], [9, -8.0, 3.6, -6], [13, -4.0, 7.6, -7],
    [7, 8.0, 3.4, -5], [6, 10.2, 1.8, -6], [5, 7.8, 0.2, -5.5], [4, 5.6, 2.2, -6.5], [12, 10.8, 5.2, -8], [10, 1.4, 7.4, -9], [14, 2.6, 4.4, -8], [11, -1.2, 5.0, -7], [15, 12.6, 3.6, -7], [1, 3.6, -2.4, -4], [0, -10.6, 0.6, -5], [16, 13.4, 0.4, -4]].forEach(([i, ...p]) => { FORMASI[i] = p; });

  let A = null; // alat dari beranda.js
  let fx = null; let g2 = null; let hud = null; let siapModel = false; let nomor = 0; let pusatPecah = []; let pusatGama = []; let lapisan = null;
  let arahAdegan = 1; let getar = 0; let partikel = []; let jejakAda = false; const bunyi = new Set(); const T = new Float32Array(256); const SATU = ROBOT.SATU;
  const GUMPAL = new Image(); const awan = []; let acakNo = 1; const acak = () => { acakNo = (acakNo * 16807) % 2147483647; return acakNo / 2147483647; };

  /* ---- Model: dibuat saat GAMA pertama kali dipanggil ---- */
  /** VERONICA yang bisa dilepas: ruasnya diganti menjadi bagian bermatriks. Inti di depan, enam belas potongan modul di belakangnya. */
  function pecahkan(asal, cahayaAsal) {
    const n = asal.bidang.length / DATA; const urut = []; for (const inti of [true, false]) for (let i = 0; i < n; i++) if ((asal.bidang[i * DATA + 11] < 0.5) === inti) urut.push(i);
    const b = new Float32Array(asal.bidang.length); const tepi = new Uint8Array(asal.tepi.length); const lebarTepi = asal.tepi.length / n; const cahaya = new Uint8Array(n * 2); const jumlah = Array.from({ length: 17 }, () => [0, 0, 0, 0]);
    const potongan = (x, y) => (y < 0.5 ? 16 : Math.floor(x / 2 + 0.01) * 4 + Math.round(y) - 1);
    urut.forEach((i, ke) => {
      b.set(asal.bidang.subarray ? asal.bidang.subarray(i * DATA, (i + 1) * DATA) : asal.bidang.slice(i * DATA, (i + 1) * DATA), ke * DATA); tepi.set(asal.tepi.subarray(i * lebarTepi, (i + 1) * lebarTepi), ke * lebarTepi);
      cahaya[ke * 2] = cahayaAsal[i * 2]; cahaya[ke * 2 + 1] = cahayaAsal[i * 2 + 1];
      const no = potongan(b[ke * DATA + 10], b[ke * DATA + 11]); const j = jumlah[no]; for (let k = 0; k < 3; k++) j[k] += b[ke * DATA + k]; j[3]++; b[ke * DATA + 11] = 5 + (no === 16 ? 0 : no);
    });
    const api = Float32Array.from(asal.api); for (let i = 0; i < api.length; i += DATA) { const no = potongan(api[i + 10], api[i + 11]); api[i + 11] = 5 + (no === 16 ? 0 : no); }
    return { bidang: b, garis: new Float32Array(0), api, tepi, cahaya, inti: jumlah[16][3], pusat: jumlah.map((j) => j.slice(0, 3).map((v) => v / Math.max(1, j[3]))) };
  }
  const ambilCahaya = () => new Promise((ya) => { // satu piksel per titik; kalau gagal, GAMA tetap tampil tanpa cahaya celah
    const g = new Image(); g.onload = () => { try { const k = document.createElement('canvas'); k.width = g.naturalWidth; k.height = g.naturalHeight; const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(g, 0, 0); ya(c.getImageData(0, 0, k.width, k.height).data); } catch { ya(null); } }; g.onerror = () => ya(null); g.src = 'cahaya-gama.png';
  });
  const siapkan = () => (siapModel ||= (async () => {
    GUMPAL.src = 'awan-gumpal.webp'; const gambar = await ambilCahaya(); await new Promise((r) => { setTimeout(r, 60); });
    const utama = KAPAL3D.modelUtama(); const pecah = pecahkan(utama, KAPAL3D.bacaCahaya(utama.bidang.length / DATA)); const jeda = () => new Promise((r) => { setTimeout(r, 20); });
    await jeda(); const gama = KAPAL3D.buatModel(GAMA.rancang); await jeda(); const pilot = KAPAL3D.buatModel(ROBOT.pilot); await jeda(); const pesawat = KAPAL3D.buatModel(ROBOT.RANCANGAN[3]); await jeda();
    pusatPecah = pecah.pusat; const j = Array.from({ length: 16 }, () => [0, 0, 0, 0]); const b = gama.bidang;
    for (let i = 0; i < b.length; i += DATA) { const q = j[Math.round(b[i + 11]) - 5]; if (!q) continue; for (let k = 0; k < 3; k++) q[k] += b[i + k]; q[3]++; } pusatGama = j.map((q) => q.slice(0, 3).map((v) => v / Math.max(1, q[3])));
    const dariBerkas = (no, m) => { const h = new Uint8Array(m.bidang.length / DATA * 2).fill(255); const c = typeof CAHAYA_KAPAL === 'undefined' ? null : CAHAYA_KAPAL[no]; if (c?.titik * 2 === h.length) { const s = atob(c.data); for (let i = 0; i < c.titik; i++) { const v = s.charCodeAt(i); h[i * 2] = (v >> 4) * 17; h[i * 2 + 1] = (v & 15) * 17; } } return h; };
    const modul = KAPAL3D.buatModel(GAMA.rancangModul); const terang = (m, mulai) => { const n = m.bidang.length / DATA; const h = new Uint8Array(n * 2).fill(255); if (gambar && gambar.length >= (mulai + n) * 4) for (let i = 0; i < n; i++) { const v = gambar[(mulai + i) * 4]; h[i * 2] = (v >> 4) * 17; h[i * 2 + 1] = (v & 15) * 17; } return h; };
    nomor = A.tambah([[pecah, pecah.cahaya], [gama, terang(gama, 0)], [pilot, dariBerkas(8, pilot)], [pesawat, dariBerkas(3, pesawat)], [modul, terang(modul, b.length / DATA)]]);
    const [awal] = A.bagian()[nomor].bidang; A.bagian()[nomor].inti = [awal, pecah.inti]; A.bagian()[nomor].modul = [awal + pecah.inti, pecah.bidang.length / DATA - pecah.inti];
  })());

  /* ---- Kamera: putar, angguk, titik yang dilihat, lalu lebar dan tinggi dunia yang harus muat ---- */
  const KAMERA = [
    [0, 0, 0, 0, 0, 0, 30, 24], [1.4, 0.05, 0.06, 0, 0.5, 0, 34, 24], [3.0, 0.16, 0.10, -0.5, 1, 0, 31, 19], [5.4, 0.30, 0.10, -0.8, 0.8, 0, 28, 18], [7.3, 0.20, 0.06, 2.4, 0.6, 0, 24, 18], [8.6, -0.10, 0.10, 1.0, 0.8, 0, 30, 21],
    [10.4, -0.42, 0.16, 0.4, 1.6, 0, 31, 19], [12.6, -0.62, 0.10, 0.2, 1.0, 0, 28, 18], [13.6, -0.95, 0.04, 0, 0.6, 0, 15, 13], [15.0, -2.1, 0.10, 0, -1.0, 0, 19, 19], [17.0, -4.1, 0.14, 0, 0.4, 0, 19, 19.5], [18.8, -5.75, 0.06, 0, 0.6, 0, 17, 18.5],
    [19.9, -6.12, 0.0, 0, 3.6, 0, 9, 7.5], [21.0, -6.45, -0.05, 0, 0.4, 0, 21, 20], [21.9, -6.55, 0.10, 0, 0.4, 0, 26, 21.5], [23.4, -6.95, 0.42, 0, 0, 0, 25, 20], [24.8, -6.60, 0.20, 0, 0, 0, 21, 20], [26.2, -5.70, 0.02, 0, 0, 0, 22, 20], [27.4, -6.10, 0.02, 0, 0.2, 0, 24, 21], [B.selesai, -2 * PI, 0, 0, 0, 0, 30, 24],
  ];
  let kamera = null;
  function aturKamera(t, detik) {
    const { lebar, ruang } = A.ukuran(); const r = A.rumah(); const maju = arahAdegan > 0; const [yaw, angguk, fx0, fy0, fz0, w, h] = maju ? A.lintasan(KAMERA, t) : [0, 0.03 * Math.sin(jepit(t / LAMA_KEMBALI) * PI), 0, 0, 0, 30, 24];
    const muat = Math.min(lebar / w, ruang * 0.94 / h); const dekat = maju ? Math.max(1 - halus(t / 1.6), halus((t - B.selesai + 1.7) / 1.7)) : 1; const S = antara(muat, t < 5 && maju ? r.s : A.rumahGama().s * (maju ? 1 : 0) + (maju ? 0 : r.s), dekat);
    const goyang = getar > 0.01 ? [Math.sin(detik * 91) * getar * S * 0.16, Math.cos(detik * 77) * getar * S * 0.16] : [0, 0];
    const f = antara(0.36, 1, maju ? Math.max(1 - halus(t / 1.2), halus((t - B.selesai + 1.4) / 1.4)) : 1 - 0.5 * Math.sin(jepit(t / LAMA_KEMBALI) * PI));
    kamera = { R: A.arah(yaw, angguk, 0).map((v) => v * f), f, S, s: S / f, x: r.x + goyang[0], y: antara(ruang * 0.5, r.y, dekat) + goyang[1], ke: pindah(-fx0, -fy0, -fz0), fokus: [fx0, fy0, fz0] };
  }
  /** Letak di layar dari letak di dunia. */
  function proyeksi(p) {
    const { R, s, x, y, fokus } = kamera; const a = p[0] - fokus[0]; const b = p[1] - fokus[1]; const c = p[2] - fokus[2];
    const q = [0, 1, 2].map((k) => R[k] * a + R[3 + k] * b + R[6 + k] * c); const d = 1 - q[2] / 34; return { x: x + q[0] * s / d, y: y - q[1] * s / d, m: s * kamera.f / d, z: q[2] };
  }

  /* ---- Letak para pemeran ---- */
  const VER = [[0, 0, 0, 0, -0.42, 0.16, 0], [1.4, 0, 0, 0, -0.42, 0.12, 0], [3.2, 6.6, -0.9, -1, -0.80, 0.10, -0.06], [5.4, 6.2, -0.5, 0, -1.02, 0.08, 0.02], [7.3, 5.4, 0, 0, -0.90, 0.08, 0], [9, 5.2, 0.2, 0, -0.80, 0.10, 0]];
  const letakVer = (t, detik) => { const v = A.lintasan(VER, t); const m = halus(t / 2); return [v[0], v[1] + Math.sin(detik * 1.15) * 0.17, v[2], v[3] + Math.sin(detik * 0.55) * 0.10, v[4], v[5] * m]; };
  const PESAWAT = [[1.4, -46, 20, -26, 1.25, 0.30, 0.55], [2.5, -17, 7, -8, 1.10, 0.20, 0.45], [3.4, -8.6, 0.6, 0, 0.85, 0.08, 0.10], [5.4, -7.6, 0.2, 1.0, 0.80, 0.06, -0.02], [7.9, -6.6, -0.2, 1.4, 0.70, 0.06, 0], [8.7, -7.0, -0.8, 0.6, 0.55, 0.02, -0.10], [10.2, -22, 8, -22, 0.2, -0.4, -0.7], [11.4, -60, 26, -50, 0, -0.5, -0.9]];
  const letakPesawat = (t, detik) => { const v = A.lintasan(PESAWAT, t); v[1] += Math.sin(detik * 1.3) * 0.16; v[5] += Math.sin(detik * 0.9) * 0.03; return v; };
  const NOVA = [[8.0, -6.6, 2.7, 1.4, 0.70, 0, 0], [8.7, -5.6, 5.6, 3.2, 0.65, 0.4, 0.1], [9.7, -5.2, 0.6, 6.6, 0.45, 1.20, -0.25], [11.2, -4.2, -2.2, 7.2, 0.35, 1.28, 0.16], [12.4, -2.2, -0.6, 5.2, 0.25, 1.05, -0.08], [13.3, 0, 3.6, 0.4, 0, 0.05, 0], [14, 0, 3.6, 0, 0, 0, 0]];
  const PANGGIL = [0.02, 0.04, 0.10, 0.10, -0.06, 1.55, 0.30, 0.35, 0.10, 0.10, 0.42, 0.45, 0.62, 0, 0.05, 0.05, 0, 0.05, 0.05, 0];
  const MELESAT = [0, 0, 0, 0, -0.75, -0.30, 0.28, 0.08, 0, -0.30, 0.28, 0.08, 0, -0.08, 0.10, 0.05, -0.12, 0.22, 0.05, 0]; const RENTANG = [0, 0, 0, 0, -0.05, 0.05, 1.28, 0.10, 0.10, 0.05, 1.28, 0.10, 0.10, 0.02, 0.05, 0.14, 0.02, 0.05, 0.14, 0];
  const SIKAP_NOVA = [[2.6, ROBOT.SIKAP.berdiri], [3.6, PANGGIL], [7.4, PANGGIL], [7.9, ROBOT.SIKAP.jongkok], [8.4, ROBOT.SIKAP.lompat], [9.6, MELESAT], [12.5, MELESAT], [13.3, RENTANG]];
  const SIKAP_GAMA = [[0, 'rakit'], [18.9, 'rakit'], [19.5, 'jongkok'], [20.3, 'reaktor'], [21.4, 'kokoh'], [21.9, 'jongkok'], [22.5, 'meluncur'], [25.1, 'meluncur'], [25.9, 'rem'], [26.7, 'mendarat'], [27.3, 'mendarat'], [28.5, 'siaga']];
  const padaSikap = (K, t, cari) => { let i = K.findIndex((k) => k[0] >= t); if (i < 0) return cari(K[K.length - 1][1]); if (!i) return cari(K[0][1]); return campur(cari(K[i - 1][1]), cari(K[i][1]), halus((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); };
  /** GAMA: letak, putaran, dan sikapnya. */
  const TUBUH = [[0, 0, 0, 0, 0, 0, 0], [21.6, 0, 0, 0, 0, 0, 0], [22.1, 0, -0.9, 0, 0, 0.10, 0], [22.9, 0, 0.6, 0, 0.35, 1.70, 0.10], [24.8, 0, 0, 0, 0.70, 2.05, -0.16], [25.8, 0, 1.6, 0, 0.35, 0.25, 0.05], [26.45, 0, 1.2, 0, 0.10, 0, 0], [26.9, 0, -0.5, 0, 0, 0.02, 0], [27.5, 0, 0, 0, -0.10, 0, 0], [B.selesai, 0, 0, 0, 0, 0, 0]];
  function letakGama(t, detik) {
    if (arahAdegan < 0) return { p: [0, 0, 0], q: campur(GAMA.SIKAP.siaga, GAMA.SIKAP[t < 1.15 ? 'jongkok' : 'rakit'], t < 1.15 ? halus(t / 0.5) : 1), r: [A.HADAP, 0, 0] };
    const v = A.lintasan(TUBUH, t); const akhir = halus((t - B.selesai + 1.6) / 1.6);
    return { p: [v[0], v[1], v[2]], r: [v[3] + A.HADAP * akhir, v[4], v[5] + Math.sin(detik * 9) * 0.02 * halus((t - 22.6) / 0.5) * (1 - halus((t - 25) / 0.6))], q: GAMA.napas(padaSikap(SIKAP_GAMA, t, (n) => GAMA.SIKAP[n]), detik, akhir) };
  }
  const putaran = (r) => rangkai(RZ(r[2]), RX(r[1]), RY(r[0]));

  /** Matriks potongan ke-i VERONICA. */
  function letakPotongan(i, t, detik, gamaT) {
    const c = pusatPecah[i];
    if (arahAdegan < 0) { // kembali: keluar dari GAMA, lalu mengunci lagi sebagai VERONICA
      const ke = PASANG.findIndex((x) => x[1] === i); const no = ke < 0 ? 15 : PASANG[ke][0]; const a = titikMatriks(gamaT, no); const m = 1.5 + (ke < 0 ? 0 : (15 - ke)) * 0.055; const u = halus((t - m) / 1.35);
      if (t < m) return null; const V = letakVer(0, detik); const RV = putaran(V.slice(3)); const tuju = titik(rangkai(pindah(V[0], V[1], V[2]), RV), c); const p = campur(a, tuju, u); const ln = Math.sin(u * PI) * 5; const d = Math.hypot(...a) || 1; for (let k = 0; k < 3; k++) p[k] += a[k] / d * ln;
      return { m: rangkai(pindah(...p), RV, RY((1 - u) * 2 * PI), RX((1 - u) * PI), skala(antara(0.3, 1, halus((t - m) / 0.4))), pindah(-c[0], -c[1], -c[2])), p, api: Math.sin(u * PI) };
    }
    const V = letakVer(t, detik); const RV = putaran(V.slice(3)); const badan = rangkai(pindah(V[0], V[1], V[2]), RV);
    if (t < B.lepas) return { m: badan, p: titik(badan, c), api: 0 };
    const giliran = i === 16 ? 16 : (i * 7) % 16; const kunci = B.lepas + 0.10 + giliran * 0.065; const buka = lentur((t - kunci) / 0.42); // kuncinya lepas: merenggang sambil sedikit memutar
    const jauh = Math.hypot(c[0], c[2]) || 1; const ke = [c[0] / jauh, c[1] * 0.10, c[2] / jauh]; const o = i === 16 ? [0, 0, 0] : ke.map((x) => x * (t > kunci ? buka : 0) * 1.5); const puntir = i === 16 ? 0 : (t > kunci ? buka : 0) * 0.22 * (i % 2 ? 1 : -1);
    let p = titik(badan, [c[0] + o[0], c[1] + o[1], c[2] + o[2]]); let R = kali(RV, RY(puntir)); let k = 1; let nyala = 0;
    const m1 = B.pergi + giliran * 0.075; const u1 = halus((t - m1) / 1.9);
    if (u1 > 0) { // melesat ke formasi, berputar terkendali, lalu condong searah terbang
      const F = FORMASI[i]; const f = [F[0] + Math.sin(t * 1.3 + i) * 0.45, F[1] + Math.cos(t * 1.1 + i * 2) * 0.40, F[2] + Math.sin(t * 0.9 + i) * 0.5]; const ln = Math.sin(u1 * PI);
      p = campur(p, f, u1); p[1] += ln * (i % 3 - 1) * 2.4; p[2] += ln * 3.5; R = rangkai(RV, RY(puntir + u1 * 2 * PI * (i % 2 ? 1 : -1)), RZ(Math.sin(t * 0.8 + i) * 0.30 * u1), RX(u1 * (0.9 + 0.25 * Math.sin(i * 2.1)))); nyala = 0.35 + 0.65 * ln;
    }
    const no = PASANG.findIndex((x) => x[1] === i); const akhir = no < 0 ? KUNCI[8] : KUNCI[no]; const u2 = jepit((t - akhir + 1.35) / 1.35); // menukik ke tempatnya di tubuh Nova
    if (u2 > 0) { const e = u2 * u2 * (3 - 2 * u2); const g = titikMatriks(gamaT, no < 0 ? 15 : PASANG[no][0]); const ln = Math.sin(e * PI); const sisi = [Math.cos(i * 1.9), 0.25 * Math.sin(i * 3.1), Math.sin(i * 1.9)]; p = campur(p, g, e).map((x, q) => x + sisi[q] * ln * 5.5); R = kali(R, rangkai(RY(e * PI * 2), RZ(e * PI))); k = antara(1, 0.55, e) * (1 - halus((t - akhir + 0.10) / 0.24)); nyala = (0.5 + ln * 0.8) * (1 - halus((u2 - 0.8) / 0.2)); }
    if (k < 0.01) return null;
    return { m: rangkai(pindah(...p), R, skala(k), pindah(-c[0], -c[1], -c[2])), p, api: nyala };
  }
  const titik = (m, v) => [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]);
  const titikMatriks = (t, no) => { const c = pusatGama[no]; const j = no * 16; return [0, 1, 2].map((k) => t[j + k] * c[0] + t[j + 4 + k] * c[1] + t[j + 8 + k] * c[2] + t[j + 12 + k]); };

  /* ---- Satu gambar adegan ---- */
  const TG = new Float32Array(256); const TB = new Float32Array(256); const TM = new Float32Array(256); let daftarBadan = []; let hasilPotongan = []; let nyalaApi = {};
  function susun(t, detik) {
    aturKamera(t, detik); daftarBadan = []; const K = kamera.ke; const bagian = A.bagian(); const maju = arahAdegan > 0;
    const g = letakGama(t, detik); GAMA.gerak(TG, g.q, rangkai(pindah(...g.p), putaran(g.r)));
    // GAMA: bagian yang sudah tiba mengembang dari tempatnya, menyentak ke luar, lalu mengunci
    TB.set(TG); let ada = false;
    PASANG.forEach(([no], ke) => {
      const u = maju ? (t - KUNCI[ke] + 0.16) / 0.52 : 1 - (t - 1.35 - (15 - ke) * 0.055) / 0.34; const j = no * 16;
      if (u <= 0) { TB.fill(0, j, j + 16); return; } ada = true; if (u >= 1) return;
      const c = pusatGama[no]; const k = lentur(u); const o = titikMatriks(TG, no); const l = Math.hypot(...o) || 1; const keluar = (1 - k) * 1.5;
      TB.set(rangkai(pindah(...o.map((v) => v / l * keluar)), [...TG.subarray(j, j + 16)], pindah(...c), RY((1 - k) * 1.1), skala(Math.max(0.05, antara(0.45, 1, k))), pindah(-c[0], -c[1], -c[2])), j);
    });
    hasilPotongan = Array.from({ length: 17 }, (_, i) => ((maju ? t < KUNCI[15] + 0.4 : true) ? letakPotongan(i, t, detik, TG) : null));
    const isi = (sumber) => { const h = new Float32Array(256); for (let i = 0; i < 16; i++) h.set(kali(K, [...sumber.subarray(i * 16, i * 16 + 16)]), i * 16); return h; };
    if (hasilPotongan.some(Boolean)) {
      const h = new Float32Array(256); let kuat = 0; for (let i = 0; i < 16; i++) { const q = hasilPotongan[i]; if (q) { h.set(kali(K, q.m), i * 16); kuat = Math.max(kuat, q.api); } }
      if (hasilPotongan.slice(0, 16).some(Boolean)) daftarBadan.push({ r: bagian[nomor].modul, T: h, api: bagian[nomor].api, nyala: t < B.lepas && maju ? 4.2 : 1.2 + kuat * 3.6 });
      if (hasilPotongan[16]) { const c = new Float32Array(256); c.set(kali(K, hasilPotongan[16].m), 0); daftarBadan.push({ r: bagian[nomor].inti, T: c }); }
    }
    if (ada) daftarBadan.push({ r: bagian[nomor + 1].bidang, T: isi(TB), api: (maju ? t > 20.6 : t < 1.3) ? bagian[nomor + 1].api : null, nyala: maju ? (t < 21.9 ? 3 : t < 25.4 ? 9 : t < 26.8 ? 7 : 7 - 4 * halus((t - 26.8) / 1.4)) : 3 + 6 * halus((t - 0.4) / 0.4) });
    if (ada) { // modul lepas ikut bagian yang ditempelinya; siripnya terbuka saat reaktor menyala dan selama terjun
      const sirip = maju ? halus((t - 20.2) / 0.3) * (1 - halus((t - 21.2) / 0.3)) + halus((t - 22.2) / 0.5) * (1 - halus((t - 26.7) / 0.6)) : 0; const semprot = maju ? halus((t - 21.8) / 0.3) * (1 - halus((t - 26.6) / 0.5)) * (t > 25.3 && t < 26.6 ? 1.5 : 1) : 0;
      GAMA.gerakModul(TM, TB, { sirip: [sirip, sirip], siripKaki: sirip, apiKaki: [semprot, semprot] }); daftarBadan.push({ r: bagian[nomor + 4].bidang, T: isi(TM), api: semprot > 0.05 ? bagian[nomor + 4].api : null, nyala: 6.5 });
    }
    nyalaApi.nova = null;
    if (maju && t > B.panggil && t < KUNCI[10] + 0.4 || !maju && t > 1.9 && t < 4.4) { // Nova: di geladak pesawatnya, lalu terbang sendiri
      const s = maju ? padaSikap(SIKAP_NOVA, t, (x) => x) : MELESAT; let awal; let k = 1;
      const P = letakPesawat(t, detik); const dek = rangkai(pindah(P[0], P[1], P[2]), putaran([P[3], P[4], P[5]]));
      if (!maju) { const u = halus((t - 1.9) / 2.4); awal = rangkai(pindah(-u * 34, 2 + u * 20, 4 - u * 30), putaran([-0.9, 1.0, 0.3])); k = halus((t - 1.9) / 0.3); } else { const N = A.lintasan(NOVA, t); const bebas = rangkai(pindah(N[0], N[1], N[2]), putaran([N[3], N[4], N[5]]), pindah(0, -2.8, 0)); const u = halus((t - 7.9) / 0.35); const D = kali(dek, pindah(0, ROBOT.DUDUKAN[1], ROBOT.DUDUKAN[2])); awal = u <= 0 ? D : u >= 1 ? bebas : campur(D, bebas, u); k = 1 - 0.24 * halus((t - 14.2) / 1.6) - 0.5 * halus((t - KUNCI[8] - 0.1) / 0.5); }
      const h = new Float32Array(256); for (let i = 0; i < 16; i++) h.set(SATU, i * 16); ROBOT.gerakPilot(h, s, rangkai(K, awal, pindah(0, 2.8 * (1 - k), 0), skala(k))); if (t < KUNCI[8] + 0.5 || !maju) daftarBadan.push({ r: bagian[nomor + 2].bidang, T: h });
      nyalaApi.nova = titik(awal, [0, 2.9, 0.6]); nyalaApi.kaki = titik(awal, [0, 0, 0]); nyalaApi.tangan = titik(awal, [1.0, 3.2, 1.9]);
    }
    if (maju && t > B.panggil && t < 11.4) {
      const P = letakPesawat(t, detik); const h = new Float32Array(256); for (let i = 0; i < 16; i++) h.set(SATU, i * 16); ROBOT.GERAK[3](h, detik, detik * 14 % (2 * PI), t < 3 || t > 8.6 ? 1 : 0.35, {}); const D = rangkai(K, pindah(P[0], P[1], P[2]), putaran([P[3], P[4], P[5]]));
      for (let i = 0; i < 16; i++) h.set(kali(D, [...h.subarray(i * 16, i * 16 + 16)]), i * 16); daftarBadan.push({ r: bagian[nomor + 3].bidang, T: h, api: bagian[nomor + 3].api, nyala: t < 3.2 || t > 8.7 ? 6 : 2.4 });
    }
    nyalaApi.gama = titikMatriks(TG, 15); nyalaApi.p = g.p; nyalaApi.TG = TG;
  }
  function pasangUniform(u, gl) { gl.uniform4f(u.uSendi, 0, 0, 0, 0); gl.uniform2f(u.uLepas, 0, 0); gl.uniform1f(u.uTurun, 0); gl.uniformMatrix3fv(u.uR, false, kamera.R); }
  function bayangan(u) { const { gl } = u; pasangUniform(u, gl); for (const b of daftarBadan) { gl.uniform4fv(u.uGerak, b.T); gl.drawArrays(gl.TRIANGLES, ...b.r); } }
  function warnai(u, taruh, petak) {
    const { gl } = u; gl.clear(gl.DEPTH_BUFFER_BIT); pasangUniform(u, gl); taruh(kamera.x, kamera.y, kamera.s); gl.uniform4f(u.uPetak, ...petak); gl.uniform1f(u.uMerah, 0.10); gl.uniform1f(u.uKuat, 1);
    for (const b of daftarBadan) { gl.uniform1f(u.uApi, 0); gl.uniform4fv(u.uGerak, b.T); gl.drawArrays(gl.TRIANGLES, ...b.r); }
    gl.depthMask(false); for (const b of daftarBadan) if (b.api) { gl.uniform1f(u.uApi, b.nyala * 0.62); gl.uniform4fv(u.uGerak, b.T); gl.drawArrays(gl.TRIANGLES, ...b.api); } gl.depthMask(true);
  }

  /* ---- Enam bola menu ikut terbang: orbitnya melebar, mengiringi pengejaran, lalu mengitari GAMA ---- */
  function kapsul(t, detik, buat) {
    const { lebar, ruang } = A.ukuran(); const maju = arahAdegan > 0; const akhir = maju ? B.selesai : LAMA_KEMBALI; const [tx, ty] = [lebar / 2, ruang * 0.5]; const [rx, ry] = [Math.min(lebar * 0.44, ruang * 0.95), ruang * 0.36];
    // Semuanya berputar bersama dari sudut asalnya dan genap beberapa putaran, jadi tidak saling menabrak dan pas kembali ke tempatnya
    const hasil = Array.from({ length: 6 }, (_, i) => buat(i, detik)); const sudut = hasil.map((p) => Math.atan2((p.y - ty) / ry, (p.x - tx) / rx)); const urut = [0, 1, 2, 3, 4, 5].sort((a, b) => sudut[a] - sudut[b]); const awal = sudut.reduce((a, b) => a + b, 0) / 6 - 2.5 * PI / 3;
    const w = halus((t - 0.15) / 1.6) * (1 - halus((t - akhir + 1.7) / 1.6)); const jun = maju ? halus((t - 22.3) / 0.8) * (1 - halus((t - 25.2) / 0.8)) : 0;
    for (let i = 0; i < 6; i++) {
      const p = hasil[i]; const jauh = Math.hypot((p.x - tx) / rx, (p.y - ty) / ry); const s = antara(sudut[i], awal + urut.indexOf(i) * PI / 3, w) + (maju ? 3 : 1) * 2 * PI * halus(t / akhir); const r = antara(jauh, 1, w);
      p.x = tx + Math.cos(s) * r * rx; p.y = ty + Math.sin(s) * r * ry - jun * ruang * 0.10; p.s *= antara(1, 0.40 + 0.10 * Math.sin(s), w); p.kuat = 1; p.api = 1.2 + w * 3 + jun * 5; p.putar += w * t * 1.6; p.hadap += w * Math.sin(t + i) * 0.6; p.guling = w * 0.3 * Math.sin(s + 1); p.buka = Math.max(0, Math.sin(w * PI)) * 0.6; p.depan = w > 0.05 && Math.sin(s) > -0.1;
    }
    return hasil;
  }

  /* ---- Lapisan cahaya 2D: hologram, tautan energi, percikan, plasma, dan awan yang terbelah ---- */
  const percik = (x, y, n, laju, warna, { umur = 0.7, uk = 2, berat = 260, arah = null, sebar = PI } = {}) => { if (partikel.length > 520) return; for (let i = 0; i < n; i++) { const a = arah === null ? Math.random() * 2 * PI : arah + (Math.random() - 0.5) * 2 * sebar; const v = laju * (0.25 + Math.random()); partikel.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, u: 0, umur: umur * (0.5 + Math.random()), warna, uk: uk * (0.5 + Math.random()), berat }); } };
  const SIAN = '120,215,255'; const API = '255,170,90'; const PUTIH = '235,248,255';
  const busurLingkar = (x, y, rx, ry, a0, a1, warna, tebal, putar = 0) => { g2.beginPath(); g2.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), putar, a0, a1); g2.strokeStyle = warna; g2.lineWidth = tebal; g2.stroke(); };
  const sinar = (x, y, r, warna, a) => { if (r < 1 || a < 0.01) return; const q = g2.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${warna},${a})`); q.addColorStop(0.35, `rgba(${warna},${a * 0.35})`); q.addColorStop(1, `rgba(${warna},0)`); g2.fillStyle = q; g2.fillRect(x - r, y - r, r * 2, r * 2); };
  function tautan(a, b, t, kuat) { // gelombang energi dan paket data dari a ke b
    const dx = b.x - a.x; const dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; const [nx, ny] = [-dy / l, dx / l];
    for (const [f, j, w, k] of [[1, 9, 1.6, 0.75], [-1, 9, 1.6, 0.55], [1.7, 4, 1, 0.5]]) { g2.beginPath(); for (let i = 0; i <= 44; i++) { const u = i / 44; const o = Math.sin(u * 16 * Math.abs(f) - t * 11 * f) * j * Math.sin(u * PI); g2.lineTo(a.x + dx * u + nx * o, a.y + dy * u + ny * o); } g2.strokeStyle = `rgba(${SIAN},${k * kuat})`; g2.lineWidth = w; g2.stroke(); }
    for (let i = 0; i < 9; i++) { const u = (t * 0.75 + i / 9) % 1; const x = a.x + dx * u; const y = a.y + dy * u; g2.fillStyle = `rgba(${PUTIH},${Math.sin(u * PI) * kuat})`; g2.fillRect(x - 2.5, y - 2.5, 5, 5); }
  }
  function gambarPartikel(dt) {
    partikel = partikel.filter((p) => { p.u += dt; if (p.u >= p.umur) return false; p.vy += p.berat * dt; p.vx *= 1 - 1.4 * dt; const x0 = p.x; const y0 = p.y; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.u / p.umur; g2.strokeStyle = `rgba(${p.warna},${k})`; g2.lineWidth = p.uk * k + 0.3; g2.beginPath(); g2.moveTo(x0 - p.vx * 0.016, y0 - p.vy * 0.016); g2.lineTo(p.x, p.y); g2.stroke(); return true; });
  }
  function gambarFx(t, detik, dt) {
    const { lebar, tinggi, ruang } = A.ukuran(); siapkanFx(); g2.globalCompositeOperation = 'lighter'; const maju = arahAdegan > 0; const inti = hasilPotongan[16] ? proyeksi(hasilPotongan[16].p) : null; const gama = proyeksi(nyalaApi.gama); const kini = (a, b, c = 0.4, d = 0.4) => halus((t - a) / c) * (1 - halus((t - b + d) / d));
    if (maju) {
      if (t < 1.8 && inti) { sinar(inti.x, inti.y, inti.m * (3 + t * 6), SIAN, 0.55 * kini(0, 1.8)); for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1; busurLingkar(inti.x, inti.y, inti.m * (2 + u * 13), inti.m * (0.7 + u * 4.6), 0, 7, `rgba(${SIAN},${(1 - u) * 0.7 * kini(0, 1.8)})`, 2); } }
      if (t > 7.6 && t < 13.2) { // garis kecepatan: seluruh formasi melaju
        const k = kini(8.4, 13.2, 1.2, 0.8); g2.lineWidth = 1; for (let i = 0; i < 46; i++) { const u = (i * 0.137 + t * (0.55 + (i % 5) * 0.16)) % 1; const x = lebar * (1.15 - u * 1.3 + (i % 7) * 0.02); const y = ruang * ((i * 0.618) % 1) - u * ruang * 0.16; const p = 40 + (i % 6) * 26; g2.strokeStyle = `rgba(190,222,255,${0.26 * k * Math.sin(u * PI)})`; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + p, y + p * 0.12); g2.stroke(); }
      }
      if (nyalaApi.nova && inti && t > 3.1 && t < 7.8) {
        const nova = proyeksi(nyalaApi.tangan); const k = kini(3.1, 7.8, 0.5, 0.5); const m = nova.m;
        for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; const a = Math.atan2(inti.y - nova.y, inti.x - nova.x); g2.beginPath(); g2.arc(nova.x, nova.y, m * (1 + u * 9), a - 0.55, a + 0.55); g2.strokeStyle = `rgba(${SIAN},${(1 - u) * 0.8 * k})`; g2.lineWidth = 2.2; g2.stroke(); }
        // Hologram VERONICA kecil di atas tangan Nova
        const hx = nova.x + m * 0.3; const hy = nova.y - m * 2.3; g2.fillStyle = `rgba(${SIAN},${0.10 * k})`; g2.beginPath(); g2.moveTo(nova.x, nova.y); g2.lineTo(hx - m * 1.5, hy + m * 0.6); g2.lineTo(hx + m * 1.5, hy + m * 0.6); g2.fill();
        for (let i = 0; i < 4; i++) { const a = i * PI / 2 + t * 1.4; const x = hx + Math.cos(a) * m * 0.75; const z = Math.sin(a); g2.beginPath(); g2.ellipse(x, hy, m * 0.30, m * 1.05, 0, 0, 7); g2.strokeStyle = `rgba(${SIAN},${(0.45 + z * 0.25) * k})`; g2.lineWidth = 1.2; g2.stroke(); } busurLingkar(hx, hy + m * 1.2, m * 1.3, m * 0.32, 0, 7, `rgba(${SIAN},${0.6 * k})`, 1.2);
        const jawab = kini(4.3, 7.8, 0.6, 0.5); if (jawab > 0) { tautan(nova, inti, t, jawab); sinar(inti.x, inti.y, inti.m * 5, SIAN, 0.38 * jawab); }
        // Pemindaian: cincin bertanda naik turun di tubuh VERONICA
        const pindai = kini(3.8, 7.6); const y = inti.y + Math.sin(t * 2.2) * inti.m * 5; busurLingkar(inti.x, y, inti.m * 6.4, inti.m * 1.7, 0, 7, `rgba(${SIAN},${0.75 * pindai})`, 1.6); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI + t; const c = Math.cos(a); const s = Math.sin(a); g2.beginPath(); g2.moveTo(inti.x + c * inti.m * 6.7, y + s * inti.m * 1.78); g2.lineTo(inti.x + c * inti.m * (i % 4 ? 7 : 7.5), y + s * inti.m * (i % 4 ? 1.86 : 2.0)); g2.strokeStyle = `rgba(${SIAN},${0.55 * pindai})`; g2.lineWidth = 1.2; g2.stroke(); }
        const sk = kini(5.4, 7.8); if (sk > 0) for (const o of [nova, inti]) { const p = jepit((t - 5.4) / 1.7); const j = o.m * (o === inti ? 8 : 4.6); busurLingkar(o.x, o.y, j, j, -PI / 2, -PI / 2 + p * 2 * PI, `rgba(${PUTIH},${0.85 * sk})`, 2.6); busurLingkar(o.x, o.y, j * 1.06, j * 1.06, t * 2, t * 2 + 1.1, `rgba(255,90,90,${0.8 * sk})`, 2); }
      }
      if (nyalaApi.kaki && t > 8.2 && t < 13.4) { const p = proyeksi(nyalaApi.kaki); const n = proyeksi(nyalaApi.nova); const a = Math.atan2(p.y - n.y, p.x - n.x); const k = kini(8.2, 13.4); sinar(p.x, p.y, p.m * 2.6, API, 0.7 * k); percik(p.x, p.y, 2, 260 * k, API, { arah: a, sebar: 0.16, umur: 0.4, berat: 0 }); }
      hasilPotongan.forEach((q, i) => { if (!q || q.api < 0.05) return; const p = proyeksi(q.p); sinar(p.x, p.y, p.m * 1.9, i % 3 ? API : SIAN, 0.30 * q.api); if (Math.random() < 0.35 * q.api) percik(p.x, p.y, 1, 60, i % 3 ? API : SIAN, { umur: 0.5, berat: 0, uk: 1.6 }); });
      if (t > 12.9 && t < 20) { // medan magnet penyatuan
        const k = kini(12.9, 20, 0.8, 0.8); sinar(gama.x, gama.y, gama.m * (5 + Math.sin(t * 7)), SIAN, 0.34 * k); for (let i = 0; i < 3; i++) busurLingkar(gama.x, gama.y + gama.m * (2 - i * 3.4), gama.m * 7.4, gama.m * 1.9, t * (1.5 + i * 0.4) + i, t * (1.5 + i * 0.4) + i + 2.1, `rgba(${SIAN},${0.55 * k})`, 2);
        PASANG.forEach(([no], ke) => { const u = (t - KUNCI[ke]) / 0.5; if (u < 0 || u > 1) return; const p = proyeksi(titikMatriks(TG, no)); sinar(p.x, p.y, p.m * 3.4 * (0.5 + u), PUTIH, (1 - u) ** 2 * 0.85); busurLingkar(p.x, p.y, p.m * (0.6 + u * 3.2), p.m * (0.6 + u * 3.2), 0, 7, `rgba(${SIAN},${(1 - u) * 0.9})`, 2.4 * (1 - u) + 0.4); });
      }
      if (t > 19.6 && t < 21.8) { const u = jepit((t - 20.0) / 1.2); sinar(gama.x, gama.y, gama.m * antara(3, 13, Math.sin(jepit((t - 19.6) / 1.4) * PI)), '255,92,70', 0.95 * kini(19.6, 21.8, 0.5, 0.9)); if (u > 0 && u < 1) for (const j of [0, 0.18]) if (u > j) { const e = 1 - (1 - (u - j)) ** 2.4; busurLingkar(gama.x, gama.y, e * lebar * 0.7, e * lebar * 0.22, 0, 7, `rgba(${PUTIH},${(1 - u) * 0.8})`, 5 * (1 - u) + 1); } }
      if (t > 22.3 && t < 25.3) { // selubung plasma di sisi yang menghadap bumi
        const k = kini(22.3, 25.2, 0.9, 0.6); const p = proyeksi(titikMatriks(TG, 2)); const m = p.m; const geter = 1 + Math.sin(t * 47) * 0.04;
        g2.save(); g2.translate(p.x, p.y + m * 0.6); for (const [w, lx, ly, y, a] of [['255,96,30', 8.5, 15, -5, 0.42], ['255,150,70', 5.4, 9, -2, 0.42], ['255,232,200', 3.0, 3.2, 1.2, 0.55]]) { g2.save(); g2.translate(0, m * y); g2.scale(lx / ly * geter, 1); sinar(0, 0, m * ly, w, a * k); g2.restore(); }
        for (let i = 0; i < 9; i++) { // kejutan busur di depan kepalanya, memudar ke atas
          const u = i / 8; const l1 = m * (3.0 + u * 3.4) * geter; const dalam = m * (2.0 + u * 1.7); const atas = -m * (4 + u * 9 + Math.sin(t * 31 + i * 2) * 0.8); const q = g2.createLinearGradient(0, atas, 0, dalam); q.addColorStop(0, 'rgba(255,110,40,0)'); q.addColorStop(0.7, `rgba(255,150,70,${0.16 * k * (1 - u * 0.6)})`); q.addColorStop(1, `rgba(255,236,205,${0.42 * k * (1 - u * 0.8)})`);
          g2.beginPath(); g2.moveTo(-l1 * 0.92, atas); g2.bezierCurveTo(-l1 * 1.25, dalam * 0.2, -l1 * 0.7, dalam, 0, dalam); g2.bezierCurveTo(l1 * 0.7, dalam, l1 * 1.25, dalam * 0.2, l1 * 0.92, atas); g2.strokeStyle = q; g2.lineWidth = m * (0.35 + u * 0.75); g2.stroke();
        } g2.restore();
        for (let i = 0; i < 5; i++) percik(p.x + (Math.random() - 0.5) * m * 9, p.y + m * (2 + Math.random() * 4), 1, 620 * k, Math.random() < 0.6 ? API : '255,235,200', { arah: -PI / 2, sebar: 0.12, umur: 0.7, berat: 0, uk: 2.2 });
        for (let i = 0; i < 34; i++) { const u = (i * 0.173 + t * (1.1 + (i % 4) * 0.3)) % 1; const x = lebar * ((i * 0.618) % 1); const q = 60 + (i % 5) * 50; g2.strokeStyle = `rgba(255,214,170,${0.30 * k * Math.sin(u * PI)})`; g2.lineWidth = 1.4; g2.beginPath(); g2.moveTo(x, tinggi * (1.1 - u * 1.3)); g2.lineTo(x, tinggi * (1.1 - u * 1.3) - q); g2.stroke(); }
      }
      if (t > 25.2 && t < 27.4) { const k = kini(25.2, 27.4, 0.4, 0.6); for (const no of [13, 14]) { const p = proyeksi(titikMatriks(TG, no)); sinar(p.x, p.y + p.m * 1.4, p.m * 3.4, SIAN, 0.55 * k); } }
      if (t > 26.6 && t < 28.2) { const u = (t - 26.62) / 1.4; const p = proyeksi([0, -6.5, 0]); if (u > 0 && u < 1) for (const j of [0, 0.15]) if (u > j) { const e = 1 - (1 - (u - j)) ** 2.6; busurLingkar(p.x, p.y, e * p.m * 26, e * p.m * 5.5, 0, 7, `rgba(${PUTIH},${(1 - u) * 0.55})`, 10 * (1 - u) + 1); } }
    } else {
      const k = kini(1.0, 3.4, 0.4, 0.8); sinar(gama.x, gama.y, gama.m * 8, SIAN, 0.55 * k); hasilPotongan.forEach((q, i) => { if (!q || q.api < 0.05) return; const p = proyeksi(q.p); sinar(p.x, p.y, p.m * 1.8, i % 2 ? SIAN : API, 0.35 * q.api); });
    }
    g2.lineCap = 'round';
    gambarPartikel(dt);
    g2.globalCompositeOperation = 'source-over'; gambarAwan(t, dt, maju ? kini(24.1, 25.9, 0.5, 0.8) : kini(0.55, 1.7, 0.3, 0.5), maju ? -1 : 1);
    const putih = maju ? kini(24.55, 25.25, 0.35, 0.35) : kini(0.8, 1.45, 0.25, 0.35); if (putih > 0) { g2.fillStyle = `rgba(236,242,248,${putih * 0.94})`; g2.fillRect(-tepiFx.x, -tepiFx.y, innerWidth, innerHeight); }
  }
  /** Gumpalan awan yang melewati kamera dan terbelah oleh tubuhnya. arah -1: awan naik, tubuhnya turun. */
  function gambarAwan(t, dt, kuat, arah) {
    if (kuat < 0.01 || !GUMPAL.complete || !GUMPAL.naturalWidth) { awan.length = 0; return; } const { lebar, tinggi } = A.ukuran();
    while (awan.length < 15) awan.push({ x: acak() * 2 - 1, y: acak() * 2.6 - 0.8, z: 0.35 + acak() * 1.5, r: acak() * 6.3, b: acak() < 0.5 ? -1 : 1 }); awan.sort((a, b) => a.z - b.z);
    for (const a of awan) { a.y += arah * dt * (0.9 + a.z * 1.5); if (a.y < -1 || a.y > 2) { a.y = arah < 0 ? 1.7 : -0.7; a.x = acak() * 2 - 1; } const tepi = Math.exp(-Math.abs(a.y - 0.5) * 3) * 0.45 * a.z; const x = lebar * (0.5 + (a.x + a.b * tepi) * 0.62); const u = Math.max(lebar, tinggi) * 0.55 * a.z; g2.globalAlpha = kuat * Math.min(0.95, 0.35 + a.z * 0.4); g2.setTransform(...g2ukur(x, a.y * tinggi, a.r * 0.12 * a.b)); g2.drawImage(GUMPAL, -u / 2, -u / 2, u, u * 0.8); }
    g2.globalAlpha = 1; g2.setTransform(...g2ukur(0, 0, 0));
  }
  const g2ukur = (x, y, a) => { const { r } = tepiFx; const c = Math.cos(a) * r; const s = Math.sin(a) * r; return [c, s, -s, c, (x + tepiFx.x) * r, (y + tepiFx.y) * r]; };
  /** Kanvas cahaya menutupi seluruh layar supaya cahayanya tidak terpotong di tepi halaman; titik asalnya tetap pojok halaman beranda. */
  const tepiFx = { x: 0, y: 0, r: 1 };
  function siapkanFx() {
    const r = Math.min(1.5, devicePixelRatio || 1); const [l, h] = [Math.round(innerWidth * r), Math.round(innerHeight * r)]; if (fx.width !== l || fx.height !== h) { fx.width = l; fx.height = h; }
    const k = A.halaman.getBoundingClientRect(); Object.assign(tepiFx, { x: k.left, y: k.top, r }); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, l, h); g2.setTransform(r, 0, 0, r, k.left * r, k.top * r);
  }

  /* ---- Dunia di belakangnya: bumi yang mendekat, lalu hamparan awan ---- */
  function aturDunia(t) {
    const maju = arahAdegan > 0; const p = lapisan.langit.style; const turun = maju ? halus((t - 21.8) / 3.2) : 1 - halus((t - 1.0) / 2.2); const laju = maju ? halus((t - 8.6) / 4.4) : 0;
    p.setProperty('--lz', (1 + turun * 2.1 + laju * 0.12 * (1 - turun)).toFixed(4)); p.setProperty('--ly', `${(-turun * 34 + laju * 3 * (1 - turun)).toFixed(2)}%`); p.setProperty('--lx', `${(-laju * 3.4 * (1 - turun)).toFixed(2)}%`);
    const d = maju ? halus((t - 24.75) / 0.35) : 1 - halus((t - 1.0) / 0.3); const naik = maju ? 1 - halus((t - 24.9) / 2.6) : halus(t / 1.1); lapisan.dunia.style.opacity = d.toFixed(3);
    lapisan.jauh.style.transform = `translateY(${(naik * 16).toFixed(2)}%) scale(${(1 + naik * 0.35).toFixed(4)})`; lapisan.tengah.style.transform = `translateY(${(naik * 70).toFixed(2)}%)`; lapisan.depan.style.transform = `translateY(${(naik * 120).toFixed(2)}%)`; lapisan.depan.style.opacity = d.toFixed(3);
  }
  const bersihDunia = () => { for (const n of ['--lz', '--ly', '--lx']) lapisan.langit.style.removeProperty(n); for (const n of ['dunia', 'jauh', 'tengah', 'depan']) { lapisan[n].style.opacity = ''; lapisan[n].style.transform = ''; } };

  /** Suara dan kejadian yang hanya terjadi sekali. */
  function sekali(nama, saat, t, isi) { if (t < saat || bunyi.has(nama)) return; bunyi.add(nama); if (t < saat + 0.6) isi(); }
  function kejadian(t) {
    const { suara } = A;
    if (arahAdegan < 0) { sekali('a', 0.35, t, () => suara('terbang')); sekali('b', 1.5, t, () => suara('part')); sekali('c', 3.0, t, () => { suara('kunciLogam'); getar = 0.5; }); return; }
    sekali('pesawat', 1.7, t, () => suara('terbang')); sekali('panggil', 3.2, t, () => suara('panggil')); sekali('jawab', 4.5, t, () => suara('panggil')); sekali('sinkron', 5.5, t, () => suara('sinkron')); sekali('lepas', B.lepas, t, () => suara('part'));
    for (let i = 0; i < 16; i += 1) sekali(`l${i}`, B.lepas + 0.10 + i * 0.065, t, () => { const q = hasilPotongan[(i * 7) % 16]; if (q) { const p = proyeksi(q.p); percik(p.x, p.y, 9, 190, API); } if (i % 4 === 0) suara('kunciLogam'); getar = Math.max(getar, 0.18); });
    sekali('melesat', B.pergi, t, () => suara('terbang')); sekali('inti', 13.0, t, () => suara('reaktor'));
    KUNCI.forEach((k, i) => sekali(`k${i}`, k, t, () => { const p = proyeksi(titikMatriks(TG, PASANG[i][0])); percik(p.x, p.y, 20, 330, i % 2 ? SIAN : API, { uk: 2.6 }); suara('kunciLogam'); getar = Math.max(getar, i > 7 ? 0.55 : 0.38); }));
    sekali('nyala', 19.9, t, () => { suara('reaktor'); suara('wujud'); getar = 0.9; hud.dataset.judul = 'tampil'; }); sekali('judul', 21.9, t, () => { hud.dataset.judul = ''; });
    sekali('turun', 21.9, t, () => suara('atmosfer')); sekali('awan', 24.6, t, () => { getar = 0.7; }); sekali('mendarat', 26.62, t, () => { suara('dentum'); getar = 1.3; });
  }
  /** Dipanggil tiap gambar. true: adegannya selesai. */
  function langkah(t, dt, detik) {
    getar *= Math.exp(-5.5 * dt); if (arahAdegan > 0 && t > 22.6 && t < 25.2) getar = Math.max(getar, 0.30 * halus((t - 22.6) / 0.6));
    if (arahAdegan > 0) { const k = [...TEKS].reverse().find(([s]) => t >= s); const isi = k ? k[1] : ''; const p = hud.querySelector('p'); if (p.textContent !== isi) p.textContent = isi; hud.querySelector('i').style.transform = `scaleX(${jepit(t / B.selesai).toFixed(4)})`; }
    aturDunia(t); return t >= (arahAdegan > 0 ? B.selesai : LAMA_KEMBALI);
  }

  return {
    pasang(alat) {
      A = alat; const { halaman } = alat; fx = document.createElement('canvas'); fx.className = 'beranda-fx'; fx.setAttribute('aria-hidden', 'true'); halaman.append(fx); g2 = fx.getContext('2d'); hud = elemen('fusi-hud');
      lapisan = { langit: halaman.querySelector('.langit'), dunia: halaman.querySelector('.dunia'), jauh: halaman.querySelector('.awan-jauh'), tengah: halaman.querySelector('.awan-tengah'), depan: halaman.querySelector('.awan-depan') };
    },
    siapkan, nomor: () => nomor, siap: () => nomor > 0,
    mulai(arah) { arahAdegan = arah; bunyi.clear(); partikel = []; awan.length = 0; getar = 0; hud.dataset.judul = ''; hud.dataset.arah = arah > 0 ? 'maju' : 'mundur'; hud.hidden = false; aturDunia(0); },
    susun(t, detik) { susun(t, detik); }, bayangan, warnai, kapsul, gambarFx(t, detik, dt) { kejadian(t); gambarFx(t, detik, dt); }, langkah,
    selesai() { hud.hidden = true; hud.dataset.judul = ''; partikel = []; bersihDunia(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, fx.width, fx.height); },
    /** Cahaya selama GAMA bergerak: semburan roket, percikan, dan debu awan saat mendarat. debu: { x, y, m, u } dengan u 0-1; nyala: [{ x, y, r, k, arah }] */
    gambarJejak({ debu, nyala }, dt) {
      const ada = nyala.length || partikel.length || (debu && debu.u > 0 && debu.u < 1); if (!ada && !jejakAda) return; jejakAda = ada; siapkanFx(); if (!ada) return;
      g2.lineCap = 'round'; g2.globalCompositeOperation = 'lighter';
      for (const n of nyala) { sinar(n.x, n.y, n.r, API, 0.5 * Math.min(1, n.k)); if (Math.random() < 0.8) percik(n.x, n.y, 2, n.r * 5, Math.random() < 0.3 ? '255,226,180' : API, { arah: n.arah, sebar: 0.35, umur: 0.45, berat: 0, uk: 2.2 }); }
      gambarPartikel(dt); g2.globalCompositeOperation = 'source-over'; if (!debu || debu.u <= 0 || debu.u >= 1) return;
      const { x, y, m, u: kuat } = debu; const e = 1 - (1 - kuat) ** 2.4; busurLingkar(x, y, e * m * 13, e * m * 3.2, 0, 7, `rgba(${PUTIH},${(1 - kuat) * 0.65})`, 7 * (1 - kuat) + 1); if (GUMPAL.complete && GUMPAL.naturalWidth) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; const u = m * (2.5 + e * 4); g2.globalAlpha = (1 - kuat) * 0.75 * jepit(kuat * 9); g2.drawImage(GUMPAL, x + Math.cos(a) * e * m * 9 - u / 2, y + Math.sin(a) * e * m * 1.8 - u * 0.45, u, u * 0.8); } g2.globalAlpha = 1;
    },
    percik(x, y, n, laju) { g2 && percik(x, y, n, laju, API, { uk: 2.6 }); },
  };
})();
