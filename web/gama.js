/* GAMA (Gadjahmadha): zirah tempur berat hasil penyatuan Nova dan VERONICA. Hanya model dan sikap tubuhnya;
   adegan penyatuannya di fusi.js. Satuan meter, pinggul di y = 5.75, menghadap z, x positif di sisi kanan gambar.
   Bagian: 0 panggul, 1 perut, 2 kepala, 3-4 bahu, 5-6 lengan atas, 7-8 lengan bawah dan kepalan, 9-10 paha,
   11-12 betis, 13-14 kaki, 15 dada dan punggung. Nomor ganjil di sisi x positif.
   Modul lepas (rancangModul) digambar terpisah: 0-1 pod roket betis, 2-5 sirip betis, 6-11 sirip lengan, 12-13 api lengan, 14-15 api betis.
   Lengan bawah (7, 8) adalah tinju roket: bisa lepas dari siku dan terbang sendiri.
   Setelah mengubah bentuk di sini, jalankan: node alat/panggang-cahaya.js 11
   Hasilnya cahaya-gama.png, diunduh hanya saat GAMA dipanggil. */
'use strict';
const GAMA = (() => {
  const { kali, pindah, RX, RY, RZ, rangkai, poros } = ROBOT.matriks;
  const MERAH = [0.235, 0.004, 0.014]; const MARUN = [0.115, 0.004, 0.010]; const PUTIH = [0.66, 0.68, 0.73]; const PERAK = [0.42, 0.44, 0.49];
  const ABU = [0.17, 0.18, 0.215]; const GELAP = [0.055, 0.060, 0.078]; const HITAM = [0.020, 0.022, 0.030];
  const EMAS = [0.300, 0.190, 0.066]; const EMAS_TUA = [0.17, 0.105, 0.036]; const BARA = [1, 0.10, 0.05]; const PIJAR = [1, 0.62, 0.52]; const JINGGA = [1, 0.30, 0.06];
  const PI = Math.PI; const D = PI / 180;
  const TINGGI = 15.6; const PUSAT = 5.7; // titik putar tubuhnya; telapaknya di y = -2.24
  const PINGGANG = [0, 6.45, 0]; const DADA = [0, 7.6, -0.1]; const LEHER = [0, 10.75, 0.30];
  const BAHU = [2.62, 10.0, -0.05]; const PINGGUL = [1.18, 5.75, 0];
  /* Lengan dan kaki dipahat dalam ukuran pendek, lalu dipanjangkan dari sendi atasnya: o sendi di ukuran pahat, k sendi sebenarnya, S skala.
     Sendi dan porosnya sendiri digambar di luar peta supaya tetap bulat. */
  const petakan = ({ o, k, S }, p) => p.map((v, i) => k[i] + (v - o[i]) * S[i]);
  const PETA = { atas: { o: BAHU, k: BAHU, S: [1.06, 1.20, 1.08] }, paha: { o: PINGGUL, k: PINGGUL, S: [1.12, 1.41, 1.12] } };
  const SIKU = petakan(PETA.atas, [3.72, 7.75, 0]); const LUTUT = petakan(PETA.paha, [1.62, 3.55, 0.12]);
  PETA.bawah = { o: [3.72, 7.75, 0], k: SIKU, S: [1.12, 1.14, 1.12] }; PETA.betis = { o: [1.62, 3.55, 0.12], k: LUTUT, S: [1.16, 1.47, 1.16] };
  const PERGELANGAN = petakan(PETA.betis, [1.80, 1.20, -0.12]); PETA.kaki = { o: [1.80, 1.20, -0.12], k: PERGELANGAN, S: [1.20, 1.20, 1.20] };

  /** Perkakas pahat yang dipakai bersama oleh tubuh dan modul lepasnya. */
  function perkakas(alat) {
    const a = ROBOT.perlengkap(alat); const { lonjong, telur, selang, kembar, di, miring, gelang, tabung, sendi, bagian, batang, segitiga, pelat, badan, api } = a;
    const halus = (K, m) => { const h = []; for (let i = 0; i < K.length - 1; i++) for (let q = 0; q < m; q++) { const [p, b, c, e] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]]; const t = q / m; h.push(b.map((v, k) => 0.5 * (2 * v + (c[k] - p[k]) * t + (2 * p[k] - 5 * v + 4 * c[k] - e[k]) * t * t + (3 * v - p[k] - 3 * c[k] + e[k]) * t * t * t))); } h.push(K[K.length - 1]); return h; };
    /** Pelat zirah melengkung. baris: [y, jari-jari x, jari-jari z, pusat x, pusat z, sudut awal, sudut akhir]; sudut 0 di depan, positif ke x positif. */
    const zirah = (warna, baris, { belah = 0, potong = 0.13, mulus = false, ...o } = {}) => {
      // Pelat besar dibelah menjadi beberapa lempeng bercelah, tiap lempeng bersudut potong
      if (belah) { for (let i = 0; i < belah; i++) zirah(warna, baris.map((b) => { const l = b[6] - b[5]; const sela = 2.2 / Math.max(1, b[1]); return [...b.slice(0, 5), b[5] + l * i / belah + (i ? sela : 0), b[5] + l * (i + 1) / belah - (i < belah - 1 ? sela : 0)]; }), { potong, mulus, ...o, t: (o.t || 0.14) + (i % 2 ? 0.035 : 0) }); return; }
      if (mulus) { lempengan(warna, baris, o); return; }
      const campur = (p, q, u) => p.map((v, k) => v + (q[k] - v) * u); const sempit = (b) => { const c = (b[6] - b[5]) * potong; return [...b.slice(0, 5), b[5] + c, b[6] - c]; };
      const R = [...baris]; const z = R.length - 1;
      if (potong) { R.splice(z, 1, campur(R[z], R[z - 1], z > 1 ? 0.32 : 0.2), sempit(R[z])); R.splice(0, 1, sempit(R[0]), campur(baris[0], baris[1], z > 1 ? 0.32 : 0.2)); }
      lempengan(warna, R, { ...o, n: Math.max(3, Math.round((o.n || 14) * 0.42)), m: 1 });
    };
    const lempengan = (warna, baris, { t = 0.14, n = 14, m = 3, kotak = 2.4, nyala = 0, kecil = false } = {}) => {
      const e = 2 / kotak; const l = (v) => Math.sign(v) * Math.abs(v) ** e; const H = kecil ? baris : halus(baris, m); const B = kecil ? 0 : 0.045;
      const titik = ([y, rx, rz, cx, cz, s0, s1], u, d, dy = 0) => { const s = (s0 + (s1 - s0) * u) * D; return [cx + l(Math.sin(s)) * (rx + d), y + dy, cz + l(Math.cos(s)) * (rz + d)]; };
      const lebar = Math.max(0.02, Math.min(0.12, B / Math.max(0.3, Math.abs(H[H.length >> 1][6] - H[H.length >> 1][5]) * D * H[H.length >> 1][1])));
      const U = kecil ? [0, 0.5, 1] : [0, lebar, ...Array.from({ length: n - 1 }, (_, i) => (i + 1) / n).filter((u) => u > lebar * 1.5 && u < 1 - lebar * 1.5), 1 - lebar, 1];
      const R = H.length; const arah = Math.sign(H[R - 1][0] - H[0][0]) || 1;
      const luar = []; const baru = kecil ? H : [H[0], ...H, H[R - 1]];
      baru.forEach((b, j) => { const tepi = j === 0 || j === baru.length - 1; const dy = tepi ? (j ? 1 : -1) * arah * B * 0.8 : 0; luar.push(U.map((u, i) => titik(b, u, t - (tepi || i === 0 || i === U.length - 1 ? B : 0), dy))); });
      const dalam = baru.map((b, j) => { const tepi = j === 0 || j === baru.length - 1; return U.map((u) => titik(b, u, -0.02, tepi ? (j ? 1 : -1) * arah * B * 0.8 : 0)); });
      const petak = (p, q, r, s) => { segitiga(p, q, s, warna, nyala); segitiga(q, r, s, warna, nyala); };
      const J = baru.length; const I = U.length;
      for (let j = 1; j < J; j++) for (let i = 1; i < I; i++) petak(luar[j - 1][i - 1], luar[j - 1][i], luar[j][i], luar[j][i - 1]);
      for (let i = 1; i < I; i++) { petak(dalam[0][i - 1], dalam[0][i], luar[0][i], luar[0][i - 1]); petak(luar[J - 1][i - 1], luar[J - 1][i], dalam[J - 1][i], dalam[J - 1][i - 1]); }
      for (let j = 1; j < J; j++) { petak(dalam[j - 1][0], luar[j - 1][0], luar[j][0], dalam[j][0]); petak(luar[j - 1][I - 1], dalam[j - 1][I - 1], dalam[j][I - 1], luar[j][I - 1]); }
    };
    /** Poros sendi menghadap x: cakram emas beralur miring di dudukan baja */
    const poroskan = (x, y, z, r) => di(x, y, z, () => miring('z', -PI / 2, () => {
      tabung([[-0.30, r * 1.08], [0.04, r * 1.10], [0.10, r * 1.0]], 32, GELAP, { rusuk: 0, sabuk: 0 }); tabung([[0.04, r * 0.90], [0.17, r * 0.88], [0.22, r * 0.78]], 32, EMAS, { rusuk: 0, sabuk: 0 });
      gelang(r * 0.62, r * 0.045, 0.02, EMAS_TUA, { n: 28, y: 0.225 }); miring('y', 0.7, () => di(0, 0.23, 0, () => badan([[-0.02, r * 0.10, r * 0.50], [0.015, r * 0.08, r * 0.47]], GELAP)));
    }));
    /** Reaktor segi enam menghadap z */
    const reaktor = (r) => miring('x', PI / 2, () => miring('y', PI / 6, () => {
      tabung([[-0.30, r * 1.55], [0.02, r * 1.55], [0.14, r * 1.36], [0.10, r * 1.16]], 6, MERAH, { rusuk: 0, sabuk: 0 }); tabung([[0, r * 1.18], [0.13, r * 1.16], [0.10, r * 0.98]], 6, GELAP, { rusuk: 0, sabuk: 0 });
      tabung([[0.02, r * 1.0], [0.11, r * 0.94], [0.17, r * 0.62]], 6, BARA, { rusuk: 0, sabuk: 0, nyala: 1 }); tabung([[0.12, r * 0.60], [0.20, r * 0.46], [0.22, r * 0.20]], 6, PIJAR, { rusuk: 0, sabuk: 0, nyala: 1 });
    }));
    /** Corong roket menghadap ke bawah, mulutnya di y = 0 */
    const corong = (r, l = 0.7) => { tabung([[l, r * 0.62], [l * 0.62, r * 0.70], [l * 0.45, r * 0.92], [0.04, r], [0, r * 0.95], [0.02, r * 0.80], [l * 0.3, r * 0.60]], 24, ABU, { rusuk: 0, sabuk: 0 }); gelang(r * 0.98, r * 0.10, 0.05, PERAK, { n: 24, y: 0.05 }); gelang(r * 0.78, r * 0.08, 0.04, GELAP, { n: 24, y: l * 0.62 }); tabung([[l * 0.36, r * 0.66], [l * 0.30, r * 0.60], [l * 0.30, 0.02]], 20, JINGGA, { rusuk: 0, sabuk: 0, nyala: 1 }); };
    /** Batang hidrolik: tabung baja dan pistonnya */
    const piston = (p, q, R0 = 0.13) => { const m = p.map((v, k) => v + (q[k] - v) * 0.55); batang(p, m, R0, GELAP, R0, 14); batang(m, q, R0 * 0.6, PERAK, R0 * 0.6, 12); sendi(...p, R0 * 1.25, ABU); sendi(...q, R0 * 1.15, ABU); };
    /** Kisi udara: celah gelap sejajar di permukaan zirah */
    const kisi = (y0, y1, rx, rz, cx, cz, q0, q1, n, t, warna = HITAM, nyala = 0) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / n; const h = (y1 - y0) / n * 0.55; zirah(warna, [[y, rx, rz, cx, cz, q0, q1], [y + h, rx, rz, cx, cz, q0, q1]], { t, kecil: true, potong: 0, nyala }); } };
    /** Komponen kecil acak di permukaan rangka hitam. b: [y, rx, rz, cx, cz] di bawah dan di atas; sudut dari s0 ke s1 */
    const isian = (bawah, atas, s0, s1, kol, bar) => {
      for (let j = 0; j < bar; j++) for (let i = 0; i < kol; i++) {
        if (a.acak() < 0.16) continue; const [u0, u1] = [j / bar + 0.03, (j + 0.62 + a.acak() * 0.3) / bar]; const w = (s1 - s0) / kol; const q0 = s0 + i * w + w * 0.08; const q1 = s0 + (i + 0.62 + a.acak() * 0.3) * w;
        const di2 = (u) => [...bawah.map((v, k) => v + (atas[k] - v) * u), q0, q1]; const r = a.acak();
        zirah(r < 0.44 ? ABU : r < 0.70 ? GELAP : r < 0.93 ? PERAK : MARUN, [di2(u0), di2(u1)], { t: 0.05 + a.acak() * 0.09, kecil: true, potong: 0 });
      }
    };
    const baut = (x, y, z, r = 0.07) => di(x, y, z, () => miring('x', PI / 2, () => { tabung([[-0.04, r], [0.03, r * 0.9]], 10, PERAK, { rusuk: 0, sabuk: 0 }); }));

    /** Bilah pipih meruncing dari p ke q: penampang belah ketupat, lebar searah l, tebal searah t */
    const bilah = (warna, ruas, l, t) => {
      const R = ruas.map(([p, w, h]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([u, v]) => p.map((x, k) => x + l[k] * w * u + t[k] * h * v)));
      const muka = (A, B, C, pusat) => { const n = [0, 1, 2].map((k) => { const [m, o] = [(k + 1) % 3, (k + 2) % 3]; return (B[m] - A[m]) * (C[o] - A[o]) - (B[o] - A[o]) * (C[m] - A[m]); }); const luar = n.reduce((z, v, k) => z + v * (A[k] + B[k] + C[k] - 3 * pusat[k]), 0); if (luar >= 0) segitiga(A, B, C, warna); else segitiga(A, C, B, warna); };
      for (let i = 1; i < R.length; i++) { const c = ruas[i][0].map((v, k) => (v + ruas[i - 1][0][k]) / 2); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; muka(R[i - 1][k], R[i - 1][m], R[i][m], c); muka(R[i - 1][k], R[i][m], R[i][k], c); } }
      const c0 = ruas[1][0]; muka(R[0][0], R[0][1], R[0][2], c0); muka(R[0][0], R[0][2], R[0][3], c0);
    };
    const dalam = ({ o, k, S }, isi) => a.pada([[S[0], 0, 0], [0, S[1], 0], [0, 0, S[2]]], k.map((v, i) => v - S[i] * o[i]), isi);
    return { ...a, dalam, zirah, isian, poroskan, reaktor, corong, piston, kisi, baut, bilah };
  }

  function rancang(alat) {
    const a = perkakas(alat); const { lonjong, selang, kembar, di, miring, gelang, tabung, sendi, bagian, segitiga, badan, api, zirah, isian, poroskan, reaktor, corong, piston, kisi, baut, bilah, batang, dalam } = a;
    /* ---- Panggul: sabuk merah, pelat emas, dudukan pinggul dari baja ---- */
    bagian(0, () => {
      lonjong([[4.80, 0.30, 0.42], [5.1, 0.72, 0.70], [5.6, 1.08, 0.88], [6.05, 1.10, 0.88], [6.4, 0.95, 0.80]], HITAM, { n: 24, m: 2, kotak: 2.8 });
      zirah(MERAH, [[4.52, 0.26, 0.86, 0, 0.14, -58, 58], [4.95, 0.50, 1.04, 0, 0.12, -60, 60], [5.45, 0.72, 1.14, 0, 0.10, -56, 56], [5.82, 0.66, 1.14, 0, 0.08, -52, 52]], { t: 0.20, kotak: 3 });
      zirah(EMAS, [[5.50, 0.36, 1.32, 0, 0.10, -62, 62], [5.90, 0.42, 1.30, 0, 0.08, -64, 64], [6.10, 0.30, 1.22, 0, 0.06, -60, 60]], { t: 0.12, n: 8, kotak: 3 });
      zirah(MERAH, [[4.80, 0.46, 0.92, 0, -0.04, 136, 224], [5.4, 0.90, 1.06, 0, -0.02, 136, 224], [6.0, 0.98, 1.02, 0, 0, 138, 222]], { t: 0.20, n: 12, kotak: 2.8 }); zirah(EMAS, [[5.62, 0.9, 1.24, 0, 0, 164, 196], [5.92, 0.9, 1.22, 0, 0, 162, 198]], { t: 0.08, n: 6, kotak: 2.8 });
      kembar(() => {
        zirah(MERAH, [[5.72, 1.34, 1.18, 0.05, 0, 26, 84], [6.02, 1.52, 1.24, 0.05, 0, 22, 92], [6.42, 1.46, 1.18, 0.02, 0, 24, 94]], { t: 0.22, kotak: 2.8 }); zirah(MERAH, [[5.72, 1.32, 1.12, 0.05, 0, 100, 134], [6.02, 1.50, 1.18, 0.05, 0, 98, 138], [6.42, 1.44, 1.14, 0.02, 0, 98, 138]], { t: 0.22, kotak: 2.8 });
        zirah(GELAP, [[6.10, 1.74, 1.44, 0.04, 0, 52, 66], [6.30, 1.72, 1.42, 0.03, 0, 52, 66]], { t: 0.07, kecil: true, potong: 0 });
        sendi(...PINGGUL, 0.74, GELAP); di(PINGGUL[0], PINGGUL[1], PINGGUL[2], () => miring('z', -PI / 2, () => { for (const y of [0.02, 0.16, 0.30]) gelang(0.70 - y * 0.2, 0.07, 0.05, ABU, { n: 28, y }); }));
        piston([0.62, 6.35, 0.86], [1.28, 5.15, 0.80], 0.10);
      });
    });

    /* ---- Perut: lempeng merah bertingkat, rangka dan hidrolik di sisinya ---- */
    bagian(1, () => {
      lonjong([[6.1, 0.82, 0.70], [6.6, 0.98, 0.76], [7.3, 1.12, 0.84], [8.1, 1.50, 1.02], [8.8, 1.8, 1.10]], HITAM, { n: 24, m: 2, kotak: 2.6 });
      isian([6.45, 0.98, 0.76, 0, 0], [8.1, 1.50, 1.04, 0, 0], 100, 260, 10, 5); isian([6.5, 1.0, 0.78, 0, 0], [7.9, 1.42, 1.0, 0, 0], 52, 92, 3, 5); isian([6.5, 1.0, 0.78, 0, 0], [7.9, 1.42, 1.0, 0, 0], -92, -52, 3, 5);
      for (let i = 0; i < 4; i++) { const y = 6.34 + i * 0.45; const w = 0.82 + i * 0.13; const d = 0.92 + i * 0.085; // tiap lempeng menutupi yang di bawahnya
        zirah(MERAH, [[y - 0.06, w * 0.72, d + 0.06, 0, 0.02, -30, 30], [y + 0.14, w, d + 0.08, 0, 0.02, -48, 48], [y + 0.44, w + 0.10, d + 0.03, 0, 0.02, -52, 52]], { t: 0.17 + i * 0.015, n: 10, kotak: 2.8 }); }
      zirah(MERAH, [[7.0, 1.12, 0.94, 0, -0.02, 158, 202], [7.8, 1.42, 1.12, 0, -0.02, 156, 204]], { t: 0.16, n: 8, kotak: 2.8 });
      kembar(() => { piston([1.02, 6.45, 0.62], [1.62, 8.15, 0.80], 0.15); piston([1.22, 6.50, -0.10], [1.92, 8.20, 0.05], 0.15); piston([0.90, 6.45, -0.70], [1.55, 8.15, -0.80], 0.14); selang([[0.92, 6.5, 0.82], [1.10, 7.2, 1.02], [1.22, 7.95, 1.18]], [0.06, 0.07, 0.06], ABU, { n: 10 }); });
    });

    /* ---- Dada dan punggung ---- */
    bagian(15, () => {
      lonjong([[7.95, 1.50, 1.05], [8.5, 2.05, 1.30, 0, -0.05], [9.4, 2.42, 1.45, 0, -0.05], [10.2, 2.38, 1.36, 0, -0.08], [10.75, 1.7, 1.12, 0, -0.05], [11.0, 0.9, 0.8]], HITAM, { n: 24, m: 2, kotak: 2.7 });
      di(0, 9.10, 1.98, () => reaktor(0.44));
      zirah(MERAH, [[8.02, 0.44, 1.36, 0, 0.08, -34, 34], [8.36, 0.66, 1.60, 0, 0.06, -50, 50], [8.70, 0.52, 1.78, 0, 0.04, -44, 44]], { t: 0.20, n: 10, kotak: 3 }); // perisai di bawah reaktor
      zirah(MERAH, [[9.50, 0.30, 1.86, 0, 0, -40, 40], [9.80, 0.42, 1.78, 0, 0, -50, 50], [10.20, 0.50, 1.60, 0, 0, -50, 50]], { t: 0.14, n: 8, kotak: 3 });
      zirah(EMAS, [[9.62, 0.15, 2.06, 0, 0, -60, 60], [10.0, 0.20, 1.96, 0, 0, -60, 60], [10.42, 0.26, 1.74, 0, 0, -60, 60]], { t: 0.08, n: 6, kotak: 3 });
      kembar(() => {
        // Pelat dada menyudut ke reaktor
        zirah(MERAH, [[8.74, 2.30, 1.60, 0, 0.02, 30, 58], [9.02, 2.50, 1.76, 0, 0.02, 15, 62], [9.42, 2.60, 1.84, 0, 0, 14, 66], [9.86, 2.60, 1.76, 0, -0.02, 8, 66], [10.34, 2.40, 1.50, 0, -0.04, 11, 62]], { t: 0.26, n: 18, kotak: 2.7, potong: 0.06 });
        zirah(MERAH, [[8.60, 2.32, 1.56, 0, 0, 62, 84], [9.2, 2.60, 1.70, 0, 0, 67, 84], [9.9, 2.62, 1.66, 0, 0, 70, 84]], { t: 0.20, n: 8, m: 3, kotak: 2.7 });
        zirah(PUTIH, [[9.66, 2.90, 2.06, 0, 0, 42, 62], [9.74, 2.90, 2.05, 0, 0, 41, 60]], { t: 0.03, n: 8, kotak: 2.7, potong: 0 }); // garis tanda
        zirah(MARUN, [[9.12, 2.76, 2.0, 0, 0.02, 30, 52], [9.36, 2.82, 2.05, 0, 0.01, 26, 56]], { t: 0.06, n: 8, m: 1, kotak: 2.7 });
        zirah(MERAH, [[10.24, 2.30, 1.56, 0, -0.02, 9, 34], [10.52, 1.98, 1.44, 0, -0.02, 14, 46], [10.80, 1.60, 1.24, 0, -0.02, 24, 58]], { t: 0.17, n: 12, m: 3, kotak: 2.6 });
        // Lengkung emas dari kerah turun ke tengah
        zirah(EMAS, [[10.10, 0.92, 1.80, 0, 0, 13, 24], [10.42, 1.24, 1.60, 0, 0, 20, 36], [10.74, 1.42, 1.38, 0, 0, 32, 54], [10.96, 1.42, 1.24, 0, 0, 44, 70]], { t: 0.20, n: 10, m: 3, kotak: 2.5, potong: 0.05 });
        // Rusuk bawah: pelat merah dan kotak emas
        zirah(MERAH, [[8.02, 1.62, 1.28, 0, 0.04, 22, 60], [8.34, 1.96, 1.48, 0, 0.04, 20, 66], [8.62, 2.16, 1.58, 0, 0.02, 27, 68]], { t: 0.20, n: 12, m: 3, kotak: 2.6 });
        zirah(EMAS, [[8.24, 2.10, 1.66, 0, 0.04, 44, 58], [8.60, 2.32, 1.78, 0, 0.02, 44, 60]], { t: 0.10, n: 6, m: 1, kotak: 2.6 }); zirah(HITAM, [[8.34, 2.20, 1.76, 0, 0.03, 48, 53], [8.50, 2.28, 1.80, 0, 0.02, 48, 54]], { t: 0.10, kecil: true, potong: 0 });
        zirah(EMAS, [[8.32, 2.02, 1.42, 0, 0, 72, 128], [8.56, 2.20, 1.50, 0, 0, 72, 128]], { t: 0.20, n: 12, m: 1, kotak: 2.7 });
        // Kotak baja di kanan dan kiri kerah
        di(1.42, 10.80, 1.02, () => miring('x', -0.52, () => { badan([[-0.36, 0.30, 0.20], [0.34, 0.27, 0.20]], MERAH, 0.4); di(0, 0.02, 0.17, () => badan([[-0.26, 0.17, 0.09], [0.24, 0.15, 0.09]], ABU, 0.4)); di(0, -0.08, 0.27, () => badan([[-0.05, 0.08, 0.02], [0.05, 0.08, 0.02]], HITAM, 0.3)); }));
        // Kerah: cincin merah tebal dengan ruas dalam
        zirah(MERAH, [[10.60, 1.55, 1.42, 0, -0.04, 74, 176], [10.98, 1.44, 1.28, 0, -0.06, 70, 176], [11.34, 1.22, 1.06, 0, -0.08, 74, 174]], { t: 0.22, n: 16, kotak: 2.5 });
        zirah(GELAP, [[10.75, 1.05, 0.95, 0, 0.02, 40, 172], [11.18, 0.98, 0.88, 0, 0, 44, 172]], { t: 0.12, n: 14 });
        // Ransel punggung: dua pod besar, corong miring, dan antena
        di(0.98, 9.55, -1.72, () => miring('x', 0.10, () => {
          badan([[-1.15, 0.40, 0.34], [-0.85, 0.62, 0.56], [0.25, 0.68, 0.62], [0.95, 0.58, 0.50], [1.20, 0.40, 0.30]], MERAH, 0.42); di(0, 0.10, -0.60, () => badan([[-0.75, 0.30, 0.08], [0.60, 0.34, 0.10]], MARUN, 0.4)); di(0.10, 0.75, -0.55, () => badan([[-0.04, 0.24, 0.05], [0.03, 0.24, 0.05]], PUTIH, 0.3));
        }));
        di(1.42, 8.12, -2.02, () => miring('x', 0.50, () => miring('z', 0.30, () => { corong(0.48, 0.95); api(0.8); })));
        bilah(EMAS, [[[1.12, 10.55, -1.35], 0.20, 0.15], [[1.16, 11.05, -1.55], 0.19, 0.13], [[1.18, 11.35, -1.66], 0.12, 0.08]], [0, 0.35, 0.94], [1, 0, 0]);
        bilah(MERAH, [[[1.17, 11.05, -1.55], 0.16, 0.10], [[1.22, 11.7, -1.80], 0.17, 0.09], [[1.34, 13.0, -2.35], 0.03, 0.02]], [0, 0.35, 0.94], [1, 0, 0]);
        for (const y of [9.15, 9.95]) baut(2.02 - (y - 9.05) * 0.05, y, 1.58);
        sendi(BAHU[0] - 0.25, BAHU[1], BAHU[2], 0.80, GELAP); di(BAHU[0] - 0.30, BAHU[1], BAHU[2], () => miring('z', -PI / 2, () => gelang(0.92, 0.10, 0.16, ABU, { n: 32 })));
      });
      // Tulang punggung dengan kisi pembuangan
      zirah(MERAH, [[8.20, 0.55, 1.62, 0, 0, 128, 232], [9.0, 0.62, 1.96, 0, 0, 132, 228], [10.0, 0.60, 1.94, 0, 0, 134, 226], [10.7, 0.60, 1.50, 0, 0, 134, 226]], { t: 0.16, n: 8, kotak: 3 }); kisi(8.70, 9.9, 0.40, 2.12, 0, 0, 150, 210, 7, 0.06);
    });

    /* ---- Kepala menurut lembar rancangan pemilik: visor merah menyala, empat antena, bulatan telinga, rahang merah dan baja ---- */
    const BAJA = [0.34, 0.36, 0.41]; const VISOR = [1, 0.10, 0.035]; const VISOR_TERANG = [1, 0.24, 0.10];
    bagian(2, () => {
      // Leher beruas dengan selang
      tabung([[10.35, 0.66], [10.9, 0.52], [11.45, 0.54]], 28, HITAM, { rusuk: 0, sabuk: 0 }); for (const y of [10.70, 10.86, 11.02, 11.18, 11.34]) gelang(0.57 - (y - 10.70) * 0.05, 0.06, 0.045, GELAP, { n: 28, y });
      kembar(() => { selang([[0.42, 10.5, 0.52], [0.40, 10.85, 0.56], [0.34, 11.45, 0.60]], [0.07, 0.07, 0.06], BAJA, { n: 10 }); selang([[0.60, 10.5, 0.10], [0.54, 10.85, 0.12], [0.50, 11.45, 0.15]], [0.07, 0.07, 0.06], GELAP, { n: 10 }); });
      const K = 1.18;
      a.pada([[K, 0, 0], [0, K, 0], [0, 0, K]], [0, 12.12, 0.42], () => {
        lonjong([[-0.92, 0.20, 0.26, 0, 0.26], [-0.62, 0.46, 0.56, 0, 0.12], [-0.20, 0.64, 0.74, 0, 0.02], [0.24, 0.69, 0.82, 0, -0.04], [0.62, 0.56, 0.70, 0, -0.08], [0.86, 0.30, 0.42, 0, -0.12], [0.93, 0.08, 0.12, 0, -0.12]], HITAM, { n: 40, m: 5, kotak: 2.2 });
        // Tempurung: lempeng tengah lebar, garis perak, lalu lempeng samping sampai belakang
        zirah(MERAH, [[0.14, 0.72, 0.87, 0, 0, -17, 17], [0.34, 0.71, 0.86, 0, -0.04, -21, 21], [0.58, 0.60, 0.76, 0, -0.07, -24, 24], [0.80, 0.40, 0.56, 0, -0.10, -30, 30], [0.93, 0.20, 0.30, 0, -0.12, -44, 44]], { mulus: true, t: 0.11, n: 16, m: 4, kotak: 2.2 });
        zirah(MERAH, [[0.20, 0.71, 0.84, 0, -0.04, 160, 200], [0.46, 0.67, 0.80, 0, -0.06, 158, 202], [0.72, 0.49, 0.62, 0, -0.10, 154, 206], [0.93, 0.20, 0.30, 0, -0.12, 136, 224]], { mulus: true, t: 0.11, n: 16, m: 4, kotak: 2.2 });
        lonjong([[0.94, 0.30, 0.42, 0, -0.12], [1.02, 0.18, 0.28, 0, -0.12], [1.035, 0.05, 0.08, 0, -0.12]], MERAH, { n: 28, m: 2, kotak: 2.4 });
        // Paruh dahi di antara kedua mata, dengan celah sensor
        zirah(MERAH, [[-0.21, 0.70, 0.88, 0, 0.03, -4, 4], [-0.10, 0.72, 0.90, 0, 0.03, -10, 10], [0.10, 0.73, 0.90, 0, 0.0, -15, 15], [0.26, 0.72, 0.88, 0, -0.03, -11, 11]], { mulus: true, t: 0.17, n: 10, m: 2, kotak: 2.2 });
        zirah(HITAM, [[-0.04, 0.72, 0.90, 0, 0.03, -2.6, 2.6], [0.08, 0.73, 0.90, 0, 0.0, -2.2, 2.2]], { t: 0.19, kecil: true, potong: 0 });
        // Jendela kaca di atas dahi
        zirah(HITAM, [[0.42, 0.68, 0.83, 0, -0.05, -10, 10], [0.68, 0.53, 0.68, 0, -0.085, -14, 14]], { t: 0.13, n: 8, m: 3, kotak: 2.2, mulus: true }); zirah(GELAP, [[0.47, 0.66, 0.81, 0, -0.055, -7, 7], [0.64, 0.56, 0.71, 0, -0.08, -9.5, 9.5]], { t: 0.145, n: 6, m: 2, kotak: 2.2, mulus: true });
        kembar(() => {
          zirah(PERAK, [[0.10, 0.72, 0.87, 0, 0, 19, 23], [0.34, 0.71, 0.86, 0, -0.04, 23, 27], [0.58, 0.60, 0.76, 0, -0.07, 26, 31], [0.80, 0.40, 0.56, 0, -0.10, 33, 40], [0.92, 0.22, 0.32, 0, -0.12, 47, 58]], { mulus: true, t: 0.085, n: 4, m: 4, kotak: 2.2 });
          zirah(MERAH, [[0.08, 0.72, 0.86, 0, 0, 25, 66], [0.32, 0.72, 0.86, 0, -0.03, 29, 84], [0.58, 0.60, 0.75, 0, -0.07, 33, 90], [0.80, 0.40, 0.55, 0, -0.10, 43, 92], [0.92, 0.22, 0.32, 0, -0.12, 60, 94]], { mulus: true, t: 0.115, n: 16, m: 4, kotak: 2.2 });
          zirah(MERAH, [[0.22, 0.71, 0.84, 0, -0.04, 104, 156], [0.46, 0.67, 0.80, 0, -0.06, 95, 154], [0.72, 0.49, 0.62, 0, -0.10, 96, 150], [0.92, 0.22, 0.32, 0, -0.12, 98, 132]], { mulus: true, t: 0.105, n: 16, m: 4, kotak: 2.2 });
          // Alis: tepi helm yang naik ke luar seperti sayap
          zirah(MERAH, [[-0.14, 0.72, 0.89, 0, 0.03, 7, 13], [-0.02, 0.73, 0.89, 0, 0.02, 12, 38], [0.10, 0.74, 0.89, 0, 0.0, 17, 60], [0.19, 0.74, 0.88, 0, -0.01, 34, 66]], { mulus: true, t: 0.175, n: 14, m: 2, kotak: 2.2 });
          for (const [q, y] of [[40, 0.40], [70, 0.34]]) zirah(HITAM, [[y, 0.70, 0.84, 0, -0.045, q, q + 6], [y + 0.035, 0.69, 0.83, 0, -0.05, q, q + 6]], { t: 0.13, kecil: true, potong: 0 });
          // Visor menyala berbentuk V, di dalam bingkai hitam
          zirah(HITAM, [[-0.44, 0.63, 0.80, 0, 0.07, 0, 12], [-0.30, 0.67, 0.84, 0, 0.05, 0, 38], [-0.14, 0.70, 0.86, 0, 0.03, 2, 58], [0.04, 0.71, 0.86, 0, 0.01, 18, 64]], { mulus: true, t: 0.055, n: 12, m: 3, kotak: 2.2 });
          zirah(VISOR, [[-0.40, 0.64, 0.81, 0, 0.07, 0, 8], [-0.29, 0.67, 0.84, 0, 0.05, 0, 31], [-0.16, 0.70, 0.86, 0, 0.03, 2, 51], [-0.03, 0.71, 0.86, 0, 0.015, 14, 58]], { mulus: true, t: 0.085, n: 14, m: 4, kotak: 2.2, nyala: 1 });
          zirah(VISOR_TERANG, [[-0.25, 0.68, 0.845, 0, 0.045, 7, 20], [-0.18, 0.69, 0.855, 0, 0.035, 9, 40], [-0.11, 0.70, 0.86, 0, 0.025, 20, 48]], { mulus: true, t: 0.10, n: 10, m: 2, kotak: 2.2, nyala: 1 });
          // Masker baja: bidang hidung dan pipi dalam
          zirah(PUTIH, [[-0.78, 0.40, 0.60, 0, 0.16, 5, 24], [-0.58, 0.52, 0.72, 0, 0.11, 6, 40], [-0.38, 0.63, 0.80, 0, 0.07, 11, 44], [-0.30, 0.66, 0.83, 0, 0.055, 30, 50]], { mulus: true, t: 0.12, n: 10, m: 2, kotak: 2.2 });
          zirah(BAJA, [[-0.84, 0.36, 0.54, 0, 0.17, 26, 62], [-0.62, 0.50, 0.69, 0, 0.12, 42, 74], [-0.48, 0.57, 0.74, 0, 0.08, 46, 80]], { t: 0.10, n: 12, m: 2, kotak: 2.2 });
          // Pelat pipi merah yang menjulur ke depan, dan taring rahang
          zirah(MERAH, [[-0.60, 0.56, 0.72, 0, 0.11, 34, 56], [-0.42, 0.64, 0.80, 0, 0.07, 36, 72], [-0.22, 0.70, 0.85, 0, 0.03, 50, 78], [-0.10, 0.72, 0.85, 0, 0.02, 60, 78]], { t: 0.17, n: 20, m: 2, kotak: 2.2, potong: 0.08 });
          zirah(PERAK, [[-0.44, 0.65, 0.81, 0, 0.065, 50, 54], [-0.24, 0.70, 0.85, 0, 0.03, 60, 64]], { t: 0.185, kecil: true, potong: 0 });
          zirah(MERAH, [[-1.06, 0.30, 0.46, 0, 0.22, 26, 34], [-0.90, 0.37, 0.55, 0, 0.17, 22, 54], [-0.70, 0.48, 0.66, 0, 0.13, 26, 58], [-0.62, 0.52, 0.70, 0, 0.12, 36, 56]], { t: 0.16, n: 16, m: 2, kotak: 2.2, potong: 0.06 });
          // Belakang bawah: pelat baja dan lubang udara
          zirah(PUTIH, [[-0.52, 0.56, 0.62, 0, 0.0, 118, 172], [-0.24, 0.68, 0.76, 0, -0.02, 112, 172], [0.10, 0.71, 0.82, 0, -0.03, 116, 168]], { mulus: true, t: 0.10, n: 12, m: 3, kotak: 2.2 });
          zirah(HITAM, [[-0.30, 0.67, 0.74, 0, -0.02, 128, 142], [-0.16, 0.69, 0.77, 0, -0.02, 126, 142]], { t: 0.115, kecil: true, potong: 0 });
          zirah(MERAH, [[0.06, 0.72, 0.84, 0, -0.03, 122, 166], [0.20, 0.72, 0.84, 0, -0.04, 114, 168]], { t: 0.15, n: 12, m: 1, kotak: 2.2 });
          // Bulatan telinga: rumah hitam, cakram merah, alur miring
          di(0.76, -0.06, -0.14, () => miring('z', -PI / 2, () => {
            tabung([[-0.16, 0.44], [0.02, 0.44], [0.07, 0.40]], 36, GELAP, { rusuk: 0, sabuk: 0 }); gelang(0.41, 0.035, 0.05, PERAK, { n: 36, y: 0.03 });
            tabung([[0.02, 0.36], [0.13, 0.355], [0.18, 0.31]], 36, MERAH, { rusuk: 0, sabuk: 0 }); gelang(0.265, 0.018, 0.02, MARUN, { n: 32, y: 0.185 }); tabung([[0.14, 0.24], [0.20, 0.225]], 32, MERAH, { rusuk: 0, sabuk: 0 });
            miring('y', 0.75, () => di(0, 0.20, 0, () => badan([[-0.02, 0.030, 0.17], [0.015, 0.024, 0.16]], HITAM)));
          }));
          // Antena depan yang tinggi dan antena belakang dari bulatan telinga
          const L = [0.05, 0.36, 0.93]; const S = [0.995, -0.10, 0];
          bilah(GELAP, [[[0.63, 0.20, 0.24], 0.085, 0.07], [[0.665, 0.40, 0.16], 0.105, 0.075], [[0.685, 0.56, 0.095], 0.075, 0.05]], L, S);
          bilah(MERAH, [[[0.68, 0.44, 0.145], 0.115, 0.055], [[0.70, 0.62, 0.07], 0.13, 0.055], [[0.755, 1.08, -0.12], 0.095, 0.042], [[0.80, 1.60, -0.34], 0.022, 0.016]], L, S);
          bilah(PERAK, [[[0.715, 0.62, 0.115], 0.03, 0.055], [[0.765, 1.06, -0.075], 0.022, 0.045]], L, S);
          bilah(PUTIH, [[[0.88, 0.10, -0.34], 0.10, 0.07], [[0.91, 0.32, -0.46], 0.115, 0.065], [[0.93, 0.50, -0.56], 0.07, 0.045]], [0.05, 0.50, 0.86], S);
          bilah(MERAH, [[[0.925, 0.40, -0.50], 0.085, 0.05], [[0.95, 0.60, -0.62], 0.09, 0.045], [[1.02, 1.16, -0.93], 0.018, 0.014]], [0.05, 0.50, 0.86], S);
        });
        // Hidung dan dagu baja
        zirah(PUTIH, [[-0.62, 0.50, 0.71, 0, 0.13, -5, 5], [-0.46, 0.58, 0.77, 0, 0.09, -8, 8], [-0.36, 0.64, 0.81, 0, 0.07, -4, 4]], { t: 0.17, n: 8, m: 1, kotak: 2.2, potong: 0.05 });
        zirah(BAJA, [[-0.98, 0.30, 0.48, 0, 0.21, -16, 16], [-0.82, 0.38, 0.58, 0, 0.17, -24, 24], [-0.66, 0.48, 0.68, 0, 0.13, -14, 14]], { t: 0.17, n: 12, m: 2, kotak: 2.2 });
        zirah(HITAM, [[-0.86, 0.36, 0.56, 0, 0.18, -8, 8], [-0.80, 0.39, 0.59, 0, 0.165, -9, 9]], { t: 0.185, kecil: true, potong: 0 });
        // Lubang udara di tengkuk
        zirah(GELAP, [[-0.34, 0.65, 0.74, 0, -0.02, 170, 190], [0.02, 0.71, 0.81, 0, -0.03, 167, 193], [0.28, 0.71, 0.84, 0, -0.045, 171, 189]], { t: 0.18, n: 8, m: 2, kotak: 2.2 }); for (let i = 0; i < 4; i++) zirah(HITAM, [[-0.16 + i * 0.09, 0.70, 0.80, 0, -0.03, 173, 187], [-0.12 + i * 0.09, 0.70, 0.80, 0, -0.03, 173, 187]], { t: 0.20, kecil: true, potong: 0 });
      });
    });

    kembar((s) => {
      const k = s > 0 ? 0 : 1;
      /* ---- Bahu besar: kubah merah berbingkai emas ---- */
      bagian(3 + k, () => {
        const X = 3.16; const V = (y) => y + 0.12;
        lonjong([[V(9.2), 0.7, 0.8, X], [V(9.8), 1.18, 1.25, X], [V(10.6), 1.30, 1.40, X - 0.05], [V(11.3), 0.95, 1.08, X - 0.2], [V(11.62), 0.4, 0.5, X - 0.3]], HITAM, { n: 28, m: 2 });
        const kubah = (y0, y1, q0, q1, o) => zirah(o.warna || MERAH, [[9.20, 1.50, 1.46], [9.70, 1.66, 1.64], [10.25, 1.68, 1.68], [10.80, 1.52, 1.56], [11.25, 1.20, 1.28], [11.60, 0.74, 0.84]].filter(([y]) => y >= y0 && y <= y1).map(([y, rx, rz], i, d) => [V(y), rx, rz, X - Math.max(0, y - 10.2) * 0.20, 0, q0[0] + (q0[1] - q0[0]) * i / (d.length - 1), q1[0] + (q1[1] - q1[0]) * i / (d.length - 1)]), { kotak: 2.5, ...o });
        kubah(9.6, 11.7, [30, 30], [150, 150], { t: 0.24, n: 26, belah: 3 }); // atas luar
        kubah(9.6, 11.7, [-10, -44], [27, 27], { t: 0.20, n: 14 }); kubah(9.6, 11.7, [153, 153], [190, 224], { t: 0.20, n: 14 }); // depan, belakang
        zirah(MERAH, [[V(11.52), 0.90, 1.0, X - 0.27, 0, 0, 180], [V(11.82), 0.52, 0.62, X - 0.31, 0, 0, 180]], { t: 0.14, n: 20 }); zirah(MERAH, [[V(11.52), 0.90, 1.0, X - 0.27, 0, 184, 356], [V(11.82), 0.52, 0.62, X - 0.31, 0, 184, 356]], { t: 0.14, n: 20 });
        lonjong([[V(11.76), 0.62, 0.72, X - 0.30], [V(11.94), 0.42, 0.50, X - 0.30], [V(11.98), 0.1, 0.1, X - 0.30]], MERAH, { n: 20, m: 1, kotak: 3 });
        // Bingkai emas di tepi bawah, bertingkat di tengah
        zirah(EMAS, [[V(9.16), 1.58, 1.54, X + 0.02, 0, -8, 188], [V(9.52), 1.68, 1.66, X + 0.02, 0, -10, 190]], { t: 0.22, n: 40, m: 1, potong: 0.02 }); zirah(EMAS, [[V(9.40), 1.72, 1.70, X + 0.02, 0, 62, 118], [V(9.84), 1.74, 1.74, X, 0, 70, 110]], { t: 0.22, n: 14, m: 1 });
        // Lengkung emas di sisi leher, bertumpu di dua poros
        const L = Array.from({ length: 13 }, (_, i) => { const q = (-14 + i * 208 / 12) * D; return [2.10 + Math.sin(Math.max(0, q)) * 0.10, V(10.02) + Math.sin(q) * 1.66, Math.cos(q) * 1.66]; });
        selang(L, L.map(() => 0.17), EMAS, { n: 8, m: 2 });
        for (const z of [1, -1]) di(2.20, V(9.66), z * 1.60, () => miring('x', z * PI / 2, () => { tabung([[-0.30, 0.36], [0.16, 0.36], [0.22, 0.30]], 28, EMAS, { rusuk: 0, sabuk: 0 }); tabung([[0.18, 0.22], [0.25, 0.20]], 22, ABU, { rusuk: 0, sabuk: 0 }); }));
        for (const [q, w] of [[40, 56], [124, 140]]) zirah(PUTIH, [[V(10.50), 1.84, 1.86, X - 0.04, 0, q, w], [V(10.58), 1.82, 1.84, X - 0.05, 0, q, w]], { t: 0.05, kecil: true, potong: 0 });
        zirah(GELAP, [[V(9.98), 1.88, 1.86, X, 0, 82, 98], [V(10.34), 1.88, 1.88, X, 0, 82, 98]], { t: 0.08, n: 5, m: 1 }); zirah(BARA, [[V(10.08), 1.94, 1.92, X, 0, 86, 94], [V(10.24), 1.94, 1.93, X, 0, 86, 94]], { t: 0.05, n: 4, nyala: 1, potong: 0 });
        for (const q of [66, 114]) { const p = q * D; di(X - 0.06 + Math.sin(p) * 1.80, V(10.72), Math.cos(p) * 1.84, () => miring('y', p, () => baut(0, 0, 0, 0.08))); }
      });
      /* ---- Lengan atas: bisep berpelat, hidrolik, dan cincin pengunci siku ---- */
      bagian(5 + k, () => {
        dalam(PETA.atas, () => {
        selang([BAHU, [3.32, 8.95, 0], [3.72, 7.75, 0]], [0.60, 0.56, 0.46], HITAM, { n: 24, m: 5 });
        zirah(MERAH, [[8.34, 0.68, 0.72, 3.49, 0, 10, 170], [8.78, 0.78, 0.82, 3.37, 0, 6, 174], [9.25, 0.76, 0.82, 3.21, 0, 14, 166]], { t: 0.17, n: 18, belah: 2 });
        zirah(MERAH, [[8.44, 0.66, 0.72, 3.48, 0, -66, 2], [8.85, 0.76, 0.80, 3.35, 0, -62, 0], [9.2, 0.72, 0.76, 3.23, 0, -50, 4]], { t: 0.15, n: 12 });
        zirah(EMAS, [[8.92, 0.98, 1.02, 3.32, 0, 24, 66], [9.24, 0.96, 1.00, 3.22, 0, 26, 64]], { t: 0.07, n: 8, m: 1 }); zirah(HITAM, [[9.0, 1.02, 1.06, 3.30, 0, 38, 50], [9.12, 1.02, 1.06, 3.26, 0, 38, 50]], { t: 0.08, kecil: true, potong: 0 });
        piston([2.92, 9.0, 0.52], [3.28, 8.0, 0.42], 0.10); piston([2.92, 9.0, -0.52], [3.28, 8.0, -0.42], 0.10);
        for (const y of [8.10, 8.24]) di(3.59, y, 0, () => gelang(0.62, 0.07, 0.045, ABU, { n: 28 }));
        });
        sendi(...SIKU, 0.64, GELAP); poroskan(SIKU[0] + 0.66, SIKU[1] + 0.06, 0, 0.46);
        // Cincin pengunci: tertutup lengan bawah, menyala setelah tinjunya lepas
        di(SIKU[0] + 0.04, SIKU[1] - 0.46, 0, () => { gelang(0.60, 0.12, 0.12, PERAK, { n: 32 }); gelang(0.46, 0.05, 0.06, JINGGA, { n: 28, y: -0.08, nyala: 1 }); tabung([[0.04, 0.40], [-0.10, 0.34], [-0.10, 0.02]], 26, GELAP, { rusuk: 0, sabuk: 0 }); tabung([[-0.09, 0.24], [-0.15, 0.18], [-0.15, 0.02]], 22, JINGGA, { rusuk: 0, sabuk: 0, nyala: 1 }); for (let i = 0; i < 6; i++) miring('y', i * PI / 3, () => di(0, 0, 0.70, () => badan([[-0.12, 0.09, 0.07], [0.12, 0.07, 0.06]], ABU))); });
      });
      /* ---- Lengan bawah: rumah roket dengan tiga corong di pangkal, dan kepalan ---- */
      bagian(7 + k, () => dalam(PETA.bawah, () => {
        const X = 3.99; lonjong([[5.45, 0.62, 0.66, X + 0.08, 0.06], [6.0, 0.86, 0.90, X + 0.06, 0.04], [6.8, 0.94, 0.98, X, 0.02], [7.22, 0.78, 0.82, X - 0.10], [7.26, 0.2, 0.2, X - 0.10]], HITAM, { n: 22, m: 2 });
        for (let i = 0; i < 3; i++) { const q = i / 3 * 2 * PI + 0.5; di(X - 0.12 + Math.sin(q) * 0.42, 7.86, Math.cos(q) * 0.42, () => miring('x', PI, () => corong(0.31, 0.66))); }
        di(X - 0.10, 7.42, 0, () => gelang(0.92, 0.10, 0.12, PERAK, { n: 32 }));
        zirah(MERAH, [[5.98, 0.98, 1.02, X + 0.07, 0.05, 30, 150], [6.4, 1.12, 1.16, X + 0.05, 0.04, 22, 158], [7.0, 1.18, 1.20, X + 0.02, 0.02, 16, 164], [7.55, 1.06, 1.08, X - 0.04, 0, 20, 160], [8.05, 0.86, 0.86, X, -0.02, 40, 78]], { t: 0.20, n: 24, belah: 2 });
        zirah(MERAH, [[5.98, 0.96, 1.02, X + 0.07, 0.05, -66, 24], [6.5, 1.06, 1.12, X + 0.05, 0.04, -64, 14], [7.1, 1.08, 1.12, X, 0.02, -58, 8], [7.62, 0.94, 1.0, X - 0.05, 0, -46, 8]], { t: 0.18, n: 16, m: 3 });
        zirah(MERAH, [[5.98, 0.94, 0.98, X + 0.07, 0.05, 166, 286], [6.5, 1.04, 1.08, X + 0.04, 0.03, 170, 290], [7.2, 1.02, 1.04, X, 0.02, 176, 296], [7.62, 0.92, 0.96, X - 0.05, 0, 180, 290]], { t: 0.18, n: 18, m: 3 });
        zirah(MARUN, [[6.30, 1.36, 1.38, X + 0.05, 0.04, 104, 142], [7.0, 1.42, 1.42, X + 0.02, 0.02, 102, 146], [7.40, 1.32, 1.32, X - 0.03, 0, 110, 140]], { t: 0.08, n: 10, m: 3 });
        zirah(ABU, [[6.62, 1.38, 1.40, X + 0.04, 0.03, 26, 46], [7.12, 1.42, 1.42, X + 0.01, 0.02, 26, 48]], { t: 0.08, n: 6, m: 1 });
        zirah(GELAP, [[6.36, 1.36, 1.38, X + 0.05, 0.04, 60, 84], [7.16, 1.42, 1.42, X + 0.01, 0.02, 58, 84]], { t: 0.07, n: 8, m: 1 }); kisi(6.46, 7.10, 1.42, 1.43, X + 0.03, 0.03, 65, 79, 3, 0.06, JINGGA, 1); // celah inti roket
        // Manset emas di pergelangan
        zirah(EMAS, [[5.52, 0.84, 0.88, X + 0.09, 0.06, -178, 178], [5.74, 0.98, 1.02, X + 0.08, 0.05, -178, 178], [6.02, 1.02, 1.06, X + 0.07, 0.05, -178, 178]], { t: 0.20, n: 60, m: 1, potong: 0.01 }); di(X + 0.09, 5.46, 0.06, () => gelang(0.80, 0.10, 0.08, ABU, { n: 32 }));
        for (const q of [66, 114]) zirah(EMAS, [[7.56, 1.24, 1.26, X - 0.03, 0, q - 9, q + 9], [7.86, 1.08, 1.10, X - 0.02, -0.01, q - 7, q + 7]], { t: 0.10, n: 5, m: 1 });
        // Kepalan: punggung tangan berpelat dan empat jari menekuk ke dalam
        di(X + 0.12, 4.82, 0.10, () => {
          lonjong([[-0.55, 0.42, 0.55], [-0.35, 0.60, 0.72], [0.15, 0.64, 0.74], [0.60, 0.50, 0.56]], HITAM, { n: 28, kotak: 2.8 });
          zirah(MERAH, [[-0.42, 0.66, 0.74, 0, 0, 44, 136], [0.05, 0.72, 0.80, 0, 0, 36, 144], [0.50, 0.60, 0.66, 0, 0, 40, 140]], { t: 0.17, n: 12, kotak: 2.9 }); zirah(GELAP, [[-0.02, 0.86, 0.90, 0, 0, 70, 110], [0.26, 0.86, 0.88, 0, 0, 66, 114]], { t: 0.07, n: 6, m: 1, kotak: 2.9 });
          for (let i = 0; i < 4; i++) { const z = -0.57 + i * 0.38; // buku jari, ruas, lalu ujungnya di telapak
            di(0.44, -0.52, z, () => badan([[-0.24, 0.21, 0.155], [0.02, 0.27, 0.175], [0.26, 0.21, 0.155]], MERAH, 0.4)); di(0.44, -0.30, z, () => miring('x', PI / 2, () => tabung([[-0.17, 0.13], [0.17, 0.13]], 12, ABU, { rusuk: 0, sabuk: 0 }))); di(0.05, -0.75, z, () => miring('z', 0.12, () => badan([[-0.14, 0.27, 0.15], [0.10, 0.29, 0.165]], i % 2 ? ABU : GELAP, 0.4))); di(-0.42, -0.50, z * 0.96, () => badan([[-0.24, 0.14, 0.15], [0.20, 0.17, 0.16]], MERAH, 0.4)); }
          selang([[-0.30, 0.20, 0.68], [-0.42, -0.10, 0.88], [-0.40, -0.42, 0.78]], [0.20, 0.20, 0.15], ABU, { n: 14, m: 4 }); di(-0.42, -0.10, 0.96, () => miring('x', 0.25, () => badan([[-0.22, 0.20, 0.12], [0.18, 0.22, 0.14]], MERAH, 0.4)));
        });
        // Perisai emas di sisi luar: tiga lempeng bertumpuk di dudukan baja, dengan dua mulut penembak di ujung bawahnya
        zirah(ABU, [[5.36, 1.14, 1.02, X + 0.12, 0.05, 48, 132], [6.4, 1.34, 1.22, X + 0.08, 0.04, 46, 134], [7.5, 1.30, 1.18, X + 0.02, 0.02, 50, 130]], { t: 0.12, n: 12, m: 2, kotak: 3 });
        const lempeng1 = (y0, y1, d, w, warna = EMAS) => zirah(warna, [[y0, 1.30 + d, 1.10 + d, X + 0.09, 0.04, 90 - w, 90 + w], [y1, 1.30 + d, 1.10 + d, X + 0.04, 0.02, 90 - w, 90 + w]], { t: 0.18, n: 12, m: 1, kotak: 4.2, potong: 0.09 });
        lempeng1(5.02, 5.66, 0.04, 40); lempeng1(5.60, 7.16, 0.10, 46); lempeng1(7.10, 8.02, 0.04, 42); for (const y of [5.80, 6.76, 7.34]) lempeng1(y, y + 0.16, 0.17, y > 7 ? 34 : 38, EMAS_TUA);
        zirah(GELAP, [[6.08, 1.60, 1.40, X + 0.07, 0.03, 80, 100], [6.62, 1.60, 1.40, X + 0.06, 0.03, 80, 100]], { t: 0.05, kecil: true, potong: 0 }); kisi(6.16, 6.56, 1.62, 1.42, X + 0.065, 0.03, 85, 95, 2, 0.05, JINGGA, 1);
        for (const z of [-0.36, 0.44]) di(X + 1.34, 5.10, z, () => { tabung([[0.10, 0.20], [-0.10, 0.20], [-0.12, 0.15]], 16, ABU, { rusuk: 0, sabuk: 0 }); tabung([[-0.08, 0.14], [-0.13, 0.12], [-0.13, 0.02]], 14, PIJAR, { rusuk: 0, sabuk: 0, nyala: 1 }); });
      }));
      /* ---- Paha ---- */
      bagian(9 + k, () => {
        poroskan(PINGGUL[0] + 0.84, PINGGUL[1] - 0.02, 0, 0.56); dalam(PETA.paha, () => {
        selang([PINGGUL, [1.42, 4.65, 0.06], [1.62, 3.55, 0.12]], [0.64, 0.68, 0.52], HITAM, { n: 26, m: 5 });
        zirah(MERAH, [[4.10, 0.82, 0.88, 1.52, 0.08, -50, 74], [4.55, 0.96, 1.0, 1.44, 0.06, -52, 78], [5.0, 1.0, 1.02, 1.36, 0.04, -48, 78], [5.36, 0.94, 0.96, 1.32, 0.03, -34, 60]], { t: 0.20, n: 20, belah: 2 });
        zirah(MERAH, [[4.10, 0.82, 0.88, 1.52, 0.06, 84, 150], [4.7, 0.98, 1.0, 1.42, 0.05, 86, 154], [5.10, 0.98, 0.98, 1.36, 0.03, 100, 150]], { t: 0.19, n: 14, m: 4 });
        zirah(MERAH, [[4.15, 0.80, 0.86, 1.52, 0.06, 158, 226], [4.7, 0.92, 0.96, 1.42, 0.05, 160, 226], [5.2, 0.86, 0.90, 1.34, 0.02, 158, 220]], { t: 0.17, n: 12, m: 3 });
        zirah(EMAS, [[5.18, 1.02, 1.16, 1.34, 0.03, -14, 34], [5.50, 0.94, 1.08, 1.30, 0.02, -18, 38], [5.72, 0.80, 0.92, 1.28, 0.01, -10, 30]], { t: 0.12, n: 8, m: 2 }); zirah(EMAS, [[4.0, 0.84, 0.90, 1.54, 0.08, -52, 152], [4.16, 0.90, 0.96, 1.51, 0.08, -52, 152]], { t: 0.20, n: 28, m: 1, potong: 0.02 });
        zirah(MARUN, [[4.42, 1.16, 1.20, 1.46, 0.07, 28, 58], [5.0, 1.21, 1.22, 1.37, 0.04, 24, 62]], { t: 0.07, n: 8, m: 2 });
        piston([0.86, 5.05, 0.42], [1.16, 3.9, 0.46], 0.12); piston([0.86, 5.05, -0.36], [1.16, 3.9, -0.32], 0.12);
        for (const y of [3.80, 3.92]) di(1.56, y, 0.10, () => gelang(0.68, 0.07, 0.045, ABU, { n: 28 }));
        });
      });
      /* ---- Betis: rangka baja, lutut berpelindung, dan zirah depan. Belakangnya ditutup pod roket (rancangModul) ---- */
      bagian(11 + k, () => {
        sendi(...LUTUT, 0.72, GELAP); poroskan(LUTUT[0] + 0.68, LUTUT[1], LUTUT[2] - 0.05, 0.58); poroskan(PERGELANGAN[0] + 0.66, PERGELANGAN[1], PERGELANGAN[2], 0.46);
        dalam(PETA.betis, () => {
        zirah(MERAH, [[3.02, 0.52, 0.94, 1.63, 0.14, -46, 46], [3.40, 0.68, 1.04, 1.62, 0.14, -56, 56], [3.80, 0.66, 1.00, 1.60, 0.14, -54, 54], [4.12, 0.50, 0.84, 1.59, 0.14, -44, 44]], { t: 0.19, n: 14, m: 4, kotak: 2.8 }); // pelindung lutut
        zirah(EMAS, [[3.80, 0.38, 1.22, 1.60, 0.14, -60, 60], [4.08, 0.34, 1.10, 1.59, 0.14, -60, 60]], { t: 0.10, n: 6, m: 1, kotak: 3 }); zirah(ABU, [[2.98, 0.18, 1.18, 1.63, 0.14, -60, 60], [3.26, 0.18, 1.24, 1.62, 0.14, -60, 60]], { t: 0.09, n: 5, m: 1, kotak: 3 });
        // Rangka dalam yang terlihat saat podnya lepas
        lonjong([[1.1, 0.42, 0.46, 1.80, -0.06], [1.8, 0.46, 0.50, 1.77, 0.0], [2.6, 0.48, 0.52, 1.69, 0.04], [3.2, 0.52, 0.56, 1.63, 0.08]], HITAM, { n: 20, m: 2 });
        for (const x of [-0.42, 0.42]) { batang([1.80 + x, 1.35, -0.42], [1.64 + x, 3.15, -0.36], 0.12, ABU, 0.11, 12); for (let i = 0; i < 3; i++) batang([1.79 - x, 1.45 + i * 0.55, -0.42], [1.74 + x, 1.98 + i * 0.52, -0.40], 0.055, PERAK, 0.055, 8); } for (const y of [1.42, 2.0, 2.55, 3.05]) di(1.72, y, -0.10, () => gelang(0.56, 0.05, 0.05, ABU, { n: 22 }));
        zirah(EMAS, [[2.62, 0.90, 1.18, 1.70, 0.06, -20, 20], [2.86, 1.00, 1.18, 1.67, 0.07, -46, 46], [3.10, 1.02, 1.08, 1.65, 0.08, -70, 70]], { t: 0.17, n: 16, m: 2, kotak: 2.6, potong: 0.04 }); // kalung emas di bawah lutut
        zirah(MERAH, [[1.36, 0.96, 1.06, 1.80, -0.02, -58, 58], [1.8, 1.02, 1.14, 1.78, 0.0, -62, 62], [2.4, 1.02, 1.16, 1.72, 0.02, -62, 62], [2.84, 0.90, 1.06, 1.67, 0.06, -52, 52]], { t: 0.20, n: 20, belah: 2 });
        zirah(MERAH, [[1.50, 0.36, 1.34, 1.79, 0.0, -56, 56], [2.0, 0.42, 1.42, 1.75, 0.02, -56, 56], [2.55, 0.34, 1.40, 1.70, 0.04, -50, 50]], { t: 0.10, n: 8, m: 3, kotak: 3 });
        zirah(MERAH, [[1.06, 0.80, 0.92, 1.81, -0.04, -70, 70], [1.34, 0.92, 1.02, 1.80, -0.03, -76, 76]], { t: 0.17, n: 18, m: 1 }); zirah(EMAS, [[1.30, 0.95, 1.05, 1.80, -0.03, -74, 74], [1.40, 0.97, 1.08, 1.80, -0.02, -74, 74]], { t: 0.21, n: 18, m: 1, potong: 0.02 });
        });
      });
      /* ---- Kaki: jari baja, punggung kaki emas, suspensi di pergelangan ---- */
      bagian(13 + k, () => {
        const X = 1.86; sendi(...PERGELANGAN, 0.68, GELAP); dalam(PETA.kaki, () => {
        lonjong([[0.0, 0.98, 1.50, X, 0.34], [0.10, 1.08, 1.62, X, 0.34], [0.26, 1.05, 1.58, X, 0.34]], HITAM, { n: 40, m: 3, kotak: 3.6 });
        lonjong([[0.24, 0.98, 1.46, X, 0.36], [0.50, 0.92, 1.32, X, 0.28], [0.85, 0.74, 0.95, X, 0.08], [1.12, 0.56, 0.62, X, -0.05]], GELAP, { n: 32, kotak: 3 });
        for (let i = 0; i < 3; i++) { const x = X + (i - 1) * 0.64; di(x, 0.30, 1.86, () => { badan([[-0.28, 0.27, 0.34], [0.02, 0.29, 0.36], [0.26, 0.22, 0.24, 0, -0.08]], MERAH, 0.4); di(0, -0.12, 0.30, () => badan([[-0.16, 0.18, 0.20], [0.10, 0.14, 0.12, 0, -0.04]], ABU, 0.4)); }); di(x, 0.46, 1.50, () => miring('z', PI / 2, () => tabung([[-0.24, 0.17], [0.24, 0.17]], 14, GELAP, { rusuk: 0, sabuk: 0 }))); }
        zirah(MERAH, [[0.28, 1.04, 1.18, X, 0.42, -46, 46], [0.56, 1.00, 1.10, X, 0.38, -48, 48], [0.84, 0.88, 0.98, X, 0.26, -46, 46]], { t: 0.17, n: 18, kotak: 3.2 }); zirah(EMAS, [[0.62, 0.62, 1.26, X, 0.40, -56, 56], [0.90, 0.58, 1.10, X, 0.28, -56, 56], [1.10, 0.48, 0.92, X, 0.16, -50, 50]], { t: 0.13, n: 10, m: 3, kotak: 3 });
        zirah(MERAH, [[1.02, 0.80, 0.98, X, 0.08, -44, 44], [1.22, 0.74, 0.90, X, 0.03, -46, 46], [1.46, 0.70, 0.80, X - 0.02, 0, -44, 44]], { t: 0.17, n: 14, m: 3, kotak: 2.9 });
        for (const q of [1, -1]) { zirah(MERAH, [[0.26, 1.04, 1.52, X, 0.30, q * 54, q * 126], [0.60, 0.98, 1.32, X, 0.24, q * 56, q * 128], [0.92, 0.84, 0.98, X, 0.08, q * 60, q * 124]], { t: 0.17, n: 14, m: 3, kotak: 3.2 }); piston([X + q * 0.62, 0.72, 0.52], [X + q * 0.44, 1.36, 0.30], 0.09); }
        zirah(MERAH, [[0.26, 0.98, 1.50, X, 0.34, 136, 224], [0.70, 0.90, 1.20, X, 0.20, 136, 224], [1.05, 0.72, 0.86, X, 0.0, 138, 222]], { t: 0.18, n: 14, m: 3, kotak: 3 }); zirah(ABU, [[0.12, 0.62, 1.60, X, 0.32, 146, 214], [0.44, 0.58, 1.52, X, 0.28, 148, 212]], { t: 0.24, n: 8, m: 1, kotak: 3 });
        di(X, 0.02, 0.30, () => { tabung([[0.02, 0.46], [-0.03, 0.42]], 28, JINGGA, { rusuk: 0, sabuk: 0, nyala: 1 }); api(1.0); });
        });
      });
    });
  }

  /* ---- Modul lepas: pod roket betis dan semua sirip lipat. Letaknya diatur gerakModul ---- */
  const BETIS = petakan(PETA.betis, [1.74, 2.2, -0.62]); const CORONG = petakan(PETA.betis, [1.78, 1.12, -1.05]); const LUBANG = 0.48; // titik tengah pod kanan
  function rancangModul(alat) {
    const { kembar, di, miring, gelang, bagian, api, zirah, corong, kisi, lempeng, badan, lonjong, dalam } = perkakas(alat);
    kembar((s) => {
      const k = s > 0 ? 0 : 1;
      bagian(k, () => {
        dalam(PETA.betis, () => {
        lonjong([[1.62, 0.62, 0.50, 1.78, -0.42], [2.1, 0.78, 0.66, 1.75, -0.40], [2.7, 0.76, 0.62, 1.70, -0.36], [3.05, 0.50, 0.42, 1.66, -0.28]], HITAM, { n: 24, m: 2 });
        zirah(MERAH, [[1.62, 0.98, 1.02, 1.79, -0.10, 72, 132], [2.1, 1.08, 1.16, 1.75, -0.10, 70, 134], [2.65, 1.04, 1.10, 1.70, -0.06, 72, 134], [3.05, 0.82, 0.86, 1.66, -0.02, 80, 130]], { t: 0.20, n: 14 });
        zirah(MERAH, [[1.62, 0.98, 1.02, 1.79, -0.10, 228, 288], [2.1, 1.08, 1.16, 1.75, -0.10, 226, 290], [2.65, 1.04, 1.10, 1.70, -0.06, 226, 288], [3.05, 0.82, 0.86, 1.66, -0.02, 230, 280]], { t: 0.20, n: 14 });
        zirah(MERAH, [[1.95, 0.98, 1.20, 1.76, -0.16, 142, 218], [2.4, 1.04, 1.26, 1.72, -0.12, 140, 220], [2.85, 0.90, 1.06, 1.68, -0.06, 142, 218], [3.12, 0.66, 0.78, 1.66, -0.02, 146, 214]], { t: 0.20, n: 14, belah: 2 });
        zirah(EMAS, [[1.52, 0.98, 1.02, 1.79, -0.11, 76, 284], [1.70, 1.02, 1.08, 1.78, -0.11, 74, 286]], { t: 0.21, n: 32, m: 1, potong: 0.02 }); kisi(2.10, 2.60, 1.30, 1.36, 1.73, -0.08, 88, 112, 4, 0.05);
        });
        for (const x of [-LUBANG, LUBANG]) di(CORONG[0] + x, CORONG[1], CORONG[2], () => miring('x', 0.42, () => corong(0.48, 1.25)));
      });
    });
    const sirip = (l, t) => { lempeng([[0, -0.10], [l * 0.55, t * 0.35], [l, t * 0.80], [l * 1.02, t * 1.12], [0.10, t * 0.86], [0, t * 0.80]], 0.05, PERAK); lempeng([[l * 0.70, t * 0.50], [l * 1.0, t * 0.78], [l * 1.04, t * 1.14], [l * 0.74, t * 1.05]], 0.065, MERAH); di(0.02, 0.05, 0, () => badan([[-0.16, 0.09, 0.09], [0.30, 0.09, 0.09]], ABU)); };
    for (let i = 2; i < 6; i++) bagian(i, () => sirip(1.15, 1.30)); for (let i = 6; i < 12; i++) bagian(i, () => sirip(1.25, 1.45));
    for (const i of [12, 13]) bagian(i, () => { for (let j = 0; j < 3; j++) { const q = j / 3 * 2 * PI + 0.5; di(Math.sin(q) * 0.42, 0, Math.cos(q) * 0.42, () => api(0.62)); } });
    for (const i of [14, 15]) bagian(i, () => { for (const x of [-LUBANG, LUBANG]) di(x, 0, 0, () => api(0.90)); });
  }

  /* Sikap. Sudut ke depan dan ke luar bernilai positif. Urutan:
     0 badan [condong, miring, putar], 3 pinggang [condong, miring, putar], 6 kepala [putar, angguk, miring],
     9 lengan kanan [depan, luar, siku, putar], 13 lengan kiri [sama], 17 bahu [kanan, kiri] terangkat,
     19 kaki kanan [depan, lutut, luar, telapak], 23 kaki kiri [sama], 27 tinggi, 28 dada mengembang */
  const N = 29;
  const sikap = ({ b = [0, 0, 0], p = [0, 0, 0], k = [0, 0, 0], R = [0.10, 0.12, 0.42, 0.10], L = R, h = [0, 0], r = [0.05, 0.12, 0.10, 0.06], l = r, t = 0, d = 0 }) => [...b, ...p, ...k, ...R, ...L, ...h, ...r, ...l, t, d];
  const SIKAP = {
    siaga: sikap({ b: [0.02, 0, 0], p: [0.04, 0, 0], k: [0, 0.02, 0], l: [-0.06, 0.10, 0.10, 0.12] }),
    kokoh: sikap({ p: [0.10, 0, 0], k: [0, 0.10, 0], R: [0.28, 0.42, 1.15, 0.5], h: [0.25, 0.25], r: [0.14, 0.24, 0.20, 0.10], t: -0.14, d: 0.5 }), // berdiri lebar, kepalan siap
    otot: sikap({ p: [-0.04, 0, 0.10], k: [-0.10, 0.04, 0], R: [0.35, 1.42, 1.75, -1.3], L: [0.30, 1.30, 1.75, -1.3], h: [0.7, 0.7], r: [0.12, 0.20, 0.22, 0.08], t: -0.10, d: 1 }), // memamerkan kekuatan
    antar: sikap({ b: [0.02, 0, 0.12], p: [0.05, 0, 0.30], k: [0.20, 0.02, 0], R: [1.05, 0.72, 0.30, 0.2], L: [-0.10, 0.34, 1.05, 0.3], h: [0.35, 0], r: [0.22, 0.28, 0.14, 0.06], l: [-0.20, 0.14, 0.16, 0.16], t: -0.12, d: 0.4 }), // tangan terulur
    cekam: sikap({ b: [0.06, 0.05, 0.20], p: [0.12, 0, 0.34], k: [0.12, 0.06, 0], R: [1.35, 0.62, 0.55, 0.4], L: [0.75, 0.10, 1.15, 0], h: [0.4, 0.1], r: [0.30, 0.42, 0.16, 0.10], l: [-0.28, 0.24, 0.18, 0.18], t: -0.24, d: 0.3 }), // menahan tepi kartu
    reaktor: sikap({ b: [-0.04, 0, 0], p: [-0.16, 0, 0], k: [0, -0.16, 0], R: [-0.10, 0.95, 0.75, 0.2], h: [0.3, 0.3], r: [0.18, 0.30, 0.22, 0.10], t: -0.18, d: 1.6 }),
    seru: sikap({ b: [0, -0.05, 0.10], p: [-0.06, -0.06, 0.18], k: [0.10, -0.22, 0], R: [2.55, 0.32, 0.45, 0], L: [0.05, 0.40, 1.30, 0.6], h: [0.9, 0.1], r: [0.10, 0.12, 0.16, 0.06], l: [-0.08, 0.16, 0.18, 0.14], t: -0.05, d: 0.9 }), // kepalan ke langit
    jongkok: sikap({ b: [0.30, 0, 0], p: [0.28, 0, 0], k: [0, -0.35, 0], R: [-0.35, 0.40, 0.75, 0.3], r: [1.02, 1.45, 0.20, 0.42], t: -1.55 }),
    tangkap: sikap({ b: [0.05, 0, 0], p: [0.04, 0, 0.30], k: [0.40, -0.12, 0], R: [1.45, 0.75, 0.55, 0.2], L: [0.10, 0.35, 1.20, 0.4], h: [0.6, 0], r: [0.40, 0.62, 0.18, 0.20], l: [0.10, 0.40, 0.18, 0.20], t: -0.42, d: 0.4 }),
    hantam: sikap({ b: [0.10, 0, 0], p: [0.16, 0, 0], k: [0, 0.22, 0], R: [0.98, 0.30, 1.85, -0.75], h: [0.5, 0.5], r: [0.46, 0.76, 0.20, 0.28], t: -0.55, d: 1.2 }), // kedua kepalan beradu di depan reaktor
    lompat: sikap({ b: [0.22, 0, 0], p: [0.05, 0, 0], k: [0, -0.20, 0], R: [-0.65, 0.42, 0.40, 0.1], r: [-0.20, 0.42, 0.10, 0.42], l: [0.55, 1.05, 0.10, 0.35] }),
    mendarat: sikap({ b: [0.42, 0, 0], p: [0.40, 0, -0.10], k: [0, -0.55, 0], R: [1.15, 0.22, 0.12, 0], L: [-0.75, 0.85, 0.70, 0], h: [0.2, 0.5], r: [0.55, 1.75, 0.16, 1.05], l: [1.30, 1.48, 0.26, 0.15], t: -2.30 }), // satu lutut dan kepalan ke bawah
    meluncur: sikap({ b: [0, 0, 0], p: [-0.08, 0, 0], k: [0, -0.55, 0], R: [2.75, 0.12, 0.20, 0], L: [-0.18, 0.16, 0.15, 0], h: [0.6, 0], r: [-0.06, 0.12, 0.06, 0.55], l: [0.10, 0.35, 0.06, 0.55], d: 0.2 }),
    rem: sikap({ b: [0.05, 0, 0], p: [0.06, 0, 0], k: [0, 0.28, 0], R: [0.15, 0.95, 0.35, 0.2], h: [0.3, 0.3], r: [0.34, 0.58, 0.22, 0.30], l: [0.10, 0.42, 0.22, 0.34], t: 0 }),
    bidik: sikap({ b: [0.04, 0, 0.16], p: [0.02, 0, 0.34], k: [0.45, 0, 0], R: [0.75, 1.30, 0.02, 0], L: [-0.25, 0.45, 1.25, 0.4], h: [0.5, 0], r: [0.34, 0.50, 0.24, 0.16], l: [-0.16, 0.34, 0.26, 0.20], t: -0.34, d: 0.4 }), // lengan lurus ke sasaran
    injak: sikap({ b: [-0.10, 0, 0], p: [0.10, 0, 0], k: [0, 0.28, 0], R: [0.15, 1.15, 0.95, 0.2], h: [0.6, 0.6], r: [1.55, 1.75, 0.12, -0.10], l: [-0.08, 0.22, 0.12, 0.42], d: 0.6 }), // lutut terangkat, siap menghentak
    rakit: sikap({ b: [0, 0, 0], k: [0, 0.05, 0], R: [0.05, 0.72, 0.20, 0], r: [0.02, 0.06, 0.20, 0.02] }), // tangan terentang selama bagian-bagiannya mengunci
  };
  /** Sikap di samping kartu, menurut wujud VERONICA untuk menu yang sama (kapal3d.js) */
  const UNTUK = { semua: 'kokoh', login: 'otot', portfolio: 'antar', kartu: 'cekam', catatan: 'reaktor', favorit: 'seru' };
  const NAMA = { semua: 'Siaga', login: 'Kuasa', portfolio: 'Persembahan', kartu: 'Cengkeram', catatan: 'Reaktor penuh', favorit: 'Seruan' };
  /** Menukar kanan dan kiri. */
  const cermin = (q) => [q[0], -q[1], -q[2], q[3], -q[4], -q[5], -q[6], q[7], -q[8], ...q.slice(13, 17), ...q.slice(9, 13), q[18], q[17], ...q.slice(23, 27), ...q.slice(19, 23), q[27], q[28]];
  /** Tubuh seberat ini tidak pernah benar-benar diam: dada naik turun, bahu menyusul, kepala mengawasi. */
  function napas(q, t, kuat = 1) {
    const h = [...q]; const a = Math.sin(t * 1.05) * kuat; const b = Math.sin(t * 1.05 - 0.7) * kuat;
    h[28] += a * 0.35; h[17] += b * 0.10; h[18] += b * 0.10; h[3] += a * 0.014; h[9] += b * 0.022; h[13] += b * 0.022; h[11] += a * 0.03; h[15] += a * 0.03;
    h[5] += Math.sin(t * 0.37) * 0.05 * kuat; h[6] += Math.sin(t * 0.43 + 1) * 0.10 * kuat; h[7] += Math.sin(t * 0.61) * 0.03 * kuat; return h;
  }
  /** Kekakuan tiap sendi: tubuh dan kaki berat dan lambat, lengan lebih cepat, kepala paling lincah. */
  const KAKU = [34, 34, 34, 40, 40, 40, 70, 70, 70, 58, 58, 66, 66, 58, 58, 66, 66, 80, 80, 52, 52, 52, 60, 52, 52, 52, 60, 46, 90];
  function pegas(kini, laju, tuju, dt, cepat = 1) {
    for (let i = 0; i < N; i++) { const k = KAKU[i] * cepat; laju[i] += ((tuju[i] - kini[i]) * k - laju[i] * 2 * Math.sqrt(k) * 0.80) * dt; kini[i] += laju[i] * dt; }
  }
  /** Menulis 16 matriks. awal: letak dan putaran seluruh tubuh; PUSAT dipindah ke titik asal. */
  function gerak(T, q, awal = ROBOT.SATU) {
    const badan = rangkai(awal, pindah(0, q[27] * 1.44 - PUSAT, 0), poros([0, 5.75, 0], RY(q[2]), RZ(-q[1]), RX(q[0]))); const taruh = (no, m) => { T.set(m, no * 16); return m; };
    taruh(0, badan);
    const perut = taruh(1, kali(badan, poros(PINGGANG, RY(q[5] * 0.45), RZ(-q[4] * 0.5), RX(q[3] * 0.5))));
    const dada = taruh(15, rangkai(perut, poros(DADA, RY(q[5] * 0.55), RZ(-q[4] * 0.5), RX(q[3] * 0.5)), pindah(0, q[28] * 0.10, q[28] * 0.06)));
    taruh(2, kali(dada, poros(LEHER, RY(q[6]), RZ(-q[8]), RX(q[7]))));
    for (const [s, i, j, k, h] of [[1, 9, 19, 0, 17], [-1, 13, 23, 1, 18]]) {
      const di = (p) => [p[0] * s, p[1], p[2]]; const naik = q[h] + Math.max(0, q[i + 1] - 0.5) * 0.35;
      taruh(3 + k, rangkai(dada, pindah(s * (naik * 0.10 + q[28] * 0.12), naik * 0.30, 0), poros(di(BAHU), RZ(s * (q[i + 1] * 0.42 + naik * 0.25)), RX(-q[i] * 0.35))));
      const atas = taruh(5 + k, rangkai(dada, pindah(0, naik * 0.22, 0), poros(di(BAHU), RY(-s * q[i + 3] * 0.3), RZ(s * q[i + 1]), RX(-q[i]))));
      taruh(7 + k, kali(atas, poros(di(SIKU), RX(-q[i + 2]), RY(-s * q[i + 3]))));
      const paha = taruh(9 + k, kali(badan, poros(di(PINGGUL), RZ(s * q[j + 2]), RX(-q[j]))));
      const betis = taruh(11 + k, kali(paha, poros(di(LUTUT), RX(q[j + 1]))));
      taruh(13 + k, kali(betis, poros(di(PERGELANGAN), RX(q[j + 3]), RZ(-s * q[j + 2]))));
    }
  }
  const skala = (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
  /** Matriks modul lepas dari matriks tubuh T. o: sirip [kanan, kiri] lengan, siripKaki, api [kanan, kiri] lengan, apiKaki (0-1 ke atas), betis [matriks | null, sama] kalau podnya sedang lepas. */
  function gerakModul(M, T, { sirip = [0, 0], siripKaki = 0, api = [0, 0], apiKaki = [0, 0], betis = [null, null] } = {}) {
    const ambil = (no) => [...T.subarray(no * 16, no * 16 + 16)]; const taruh = (no, m) => M.set(m, no * 16);
    for (const [k, s] of [[0, 1], [1, -1]]) {
      const pod = betis[k] || ambil(11 + k); taruh(k, pod); const lengan = ambil(7 + k); const x = (v) => v * s; const di = (peta, p) => { const q = petakan(PETA[peta], p); return [q[0] * s, q[1], q[2]]; }; const putar = (q) => RY(s > 0 ? q : PI - q);
      const lipat = (induk, p, q, u, besar) => rangkai(induk, pindah(...p), putar(q), RZ((1 - u) * 1.35), skala(Math.max(0.001, besar * Math.min(1, 0.25 + u) * (u > 0.02 ? 1 : 0))));
      taruh(2 + k, lipat(pod, di('betis', [2.72, 2.0, -0.45]), 0.35, siripKaki, 1.3)); taruh(4 + k, lipat(pod, di('betis', [1.75, 2.05, -1.45]), PI / 2, siripKaki, 1.3));
      [[1.52, 0, 0], [0, 1.16, -PI / 2], [0, -1.12, PI / 2]].forEach(([dx, dz, q], i) => taruh(6 + i * 2 + k, lipat(lengan, di('bawah', [3.97 + dx, 6.62, dz]), q, sirip[k], 1.1)));
      taruh(12 + k, rangkai(lengan, pindah(...di('bawah', [3.87, 7.90, 0])), RX(PI), skala(api[k] * 1.12))); taruh(14 + k, rangkai(pod, pindah(x(CORONG[0]), CORONG[1], CORONG[2]), RX(0.42), skala(apiKaki[k])));
    }
  }
  /** Matriks tegak lurus di antara A dan B. */
  function antaraM(A, B, u) {
    const h = A.map((v, i) => v + (B[i] - v) * u); const y = [h[4], h[5], h[6]]; const ly = Math.hypot(...y) || 1; const Y = y.map((v) => v / ly); const d = h[8] * Y[0] + h[9] * Y[1] + h[10] * Y[2]; const z = [h[8] - Y[0] * d, h[9] - Y[1] * d, h[10] - Y[2] * d]; const lz = Math.hypot(...z) || 1; const Z = z.map((v) => v / lz);
    return [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0], 0, ...Y, 0, ...Z, 0, h[12], h[13], h[14], 1];
  }
  /** Matriks roket: ujung depannya (arah -y di letak diam) menghadap arah, titik pangkal ada di letak. */
  function hadapkan(pangkal, letak, arah, guling = 0) {
    const l = Math.hypot(...arah) || 1; const Y = arah.map((v) => -v / l); const q = Math.abs(Y[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]; const d = q[0] * Y[0] + q[1] * Y[1] + q[2] * Y[2]; const z = q.map((v, i) => v - Y[i] * d); const lz = Math.hypot(...z); const Z = z.map((v) => v / lz); const X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]];
    return rangkai([...X, 0, ...Y, 0, ...Z, 0, ...letak, 1], RY(guling), pindah(...pangkal.map((v) => -v)));
  }
  const PANGKAL = { lengan: SIKU, betis: BETIS };
  const KEPALAN = petakan(PETA.bawah, [4.15, 4.2, 0.1]);
  return { KEPALAN, rancang, rancangModul, SIKAP, UNTUK, NAMA, N, gerak, gerakModul, antaraM, hadapkan, PANGKAL, napas, cermin, pegas, TINGGI, PUSAT };
})();
