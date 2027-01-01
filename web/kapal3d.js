/* Kapal VERONICA 3D di halaman Masuk, Daftar, dan isi brankas.
   WebGL bawaan browser tanpa library. Hanya hiasan: tidak membaca isian apa pun.
   Kalau WebGL tidak tersedia, gambar kapal.svg tetap tampil. */
'use strict';
const KAPAL3D = (() => {
  /* ---- Model. Satuan meter; y ke hidung kapal. Empat modul mengelilingi inti di sumbu y. ---- */
  const MERAH = [0.44, 0.012, 0.028]; const MARUN = [0.27, 0.008, 0.022];
  const PERAK = [0.42, 0.44, 0.49]; const PUTIH = [0.68, 0.70, 0.75];
  const ABU = [0.20, 0.21, 0.25]; const GELAP = [0.06, 0.066, 0.088];
  const BIRU = [0.25, 0.62, 1]; const PIJAR = [0.8, 0.95, 1];
  const DATA = 12; // angka per titik: posisi 3, arah 3, warna 3, jenis (0 biasa, 1 menyala, 2 api, -1 garis), arah modul, ruas
  // Ruas yang bisa bergerak sendiri. 5 ke atas: bagian robot lain, digerakkan matriks (robot.js)
  const RUAS_ROBOT = 5; const BAGIAN = 16;
  const INTI = 0; const RUAS_HIDUNG = 1; const RUAS_DADA = 2; const RUAS_KAKI = 3; const RUAS_PENDORONG = 4;

  /** Tanpa rancangan: VERONICA. Dengan rancangan (robot.js): robot lain, dibuat dengan alat yang sama. */
  function buatModel(rancang = null) {
    const bidang = [];
    const garis = [];
    const api = [];
    let sudut = 0; // putaran modul terhadap sumbu y
    let ruasKini = INTI;
    const letak = () => [Math.round(sudut / (Math.PI / 4)), ruasKini];
    let pindah = null; // pemindahan tambahan untuk bagian robot: { m: 3 kolom, t }
    const lurus = (p, titik) => (pindah ? [0, 1, 2].map((i) => pindah.m[0][i] * p[0] + pindah.m[1][i] * p[1] + pindah.m[2][i] * p[2] + (titik ? pindah.t[i] : 0)) : p);
    const ubah = (p, titik = true) => { const [x, y, z] = lurus(p, titik); const c = Math.cos(sudut); const s = Math.sin(sudut); return [x * c + z * s, y, z * c - x * s]; };

    const segitiga = (a, b, c, warna, nyala = 0, arah = null) => {
      const t = [a, b, c].map((p) => ubah(p));
      const u = t[1].map((v, i) => v - t[0][i]);
      const w = t[2].map((v, i) => v - t[0][i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n);
      if (l < 1e-9) return;
      t.forEach((p, i) => bidang.push(...p, ...(arah ? ubah(arah[i], false) : n.map((v) => v / l)), ...warna, nyala, ...letak()));
    };
    const ruas = (a, b, terang = 1) => { for (const p of [a, b]) garis.push(...ubah(p), 0, 0, 0, terang, 0, 0, -1, ...letak()); };
    const lingkar = (titik, terang) => titik.forEach((p, i) => ruas(p, titik[(i + 1) % titik.length], terang));
    const tutup = (titik, warna, nyala) => {
      const t = [0, 1, 2].map((k) => titik.reduce((s, p) => s + p[k], 0) / titik.length);
      titik.forEach((p, i) => segitiga(t, p, titik[(i + 1) % titik.length], warna, nyala));
    };
    // Kulit yang menyambung beberapa cincin. warna: satu, atau satu per sisi. rusuk/sabuk: terang garisnya
    const kulit = (cincin, warna, { rusuk = 1, sabuk = 1, nyala = 0, halus = null } = {}) => {
      const w = (i) => (Array.isArray(warna[0]) ? warna[i] : warna);
      cincin.forEach((c, k) => {
        if (sabuk) lingkar(c, sabuk);
        if (!k) return;
        const d = cincin[k - 1];
        c.forEach((p, i) => {
          const j = (i + 1) % c.length;
          segitiga(d[i], d[j], p, w(i), nyala, halus && [halus[i], halus[j], halus[i]]);
          segitiga(d[j], c[j], p, w(i), nyala, halus && [halus[j], halus[j], halus[i]]);
          if (rusuk) ruas(d[i], p, rusuk);
        });
      });
      tutup(cincin[0], w(0), nyala);
      tutup(cincin[cincin.length - 1], w(0), nyala);
    };
    const kotak = (x0, y0, z0, x1, y1, z1, warna, terang = 0.7) => {
      const c = (y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
      kulit([c(y0), c(y1)], warna, { rusuk: terang, sabuk: terang });
    };
    // Tabung sepanjang y: tiap bagian [y, jari-jari, jarak dari sumbu]
    const tabung = (bagian, n, warna, gaya = {}) => {
      const a = Array.from({ length: n }, (_, i) => { const s = (i + 0.5) / n * 2 * Math.PI; return [Math.cos(s), 0, Math.sin(s)]; });
      kulit(bagian.map(([y, r, z = 0]) => a.map((p) => [p[0] * r, y, z + p[2] * r])), warna, { halus: n > 8 ? a : null, ...gaya });
    };

    /* Penampang modul: [y, jarak muka luar, setengah lebar muka, setengah lebar badan, jarak sisi dalam, setengah lebar dalam] */
    const HIDUNG = [[2.72, 4.78, 1.0, 1.3, 2.9, 0.9], [3.6, 4.42, 0.92, 1.2, 2.85, 0.85], [4.6, 3.98, 0.7, 0.96, 2.8, 0.65], [5.5, 3.52, 0.42, 0.62, 2.75, 0.4], [6.1, 3.2, 0.2, 0.32, 2.8, 0.2]];
    const DADA = [[-0.4, 5.36, 1.28, 1.5, 3.5, 1.0], [-0.1, 5.5, 1.34, 1.6, 3.3, 1.1], [1.6, 5.25, 1.32, 1.58, 3.1, 1.1], [2.45, 4.9, 1.15, 1.42, 3.0, 1.0], [2.7, 4.7, 1.0, 1.25, 3.0, 0.9]];
    const KAKI = [[-5.95, 4.55, 0.78, 1.0, 3.7, 0.6], [-5.4, 4.85, 0.92, 1.28, 3.5, 0.75], [-3.4, 5.45, 1.12, 1.64, 3.1, 0.95], [-1.4, 5.78, 1.28, 1.76, 3.05, 1.05], [-0.75, 5.66, 1.3, 1.68, 3.2, 1.05], [-0.46, 5.36, 1.24, 1.46, 3.4, 1.0]];
    const di = (t, y) => {
      let k = 1;
      while (k < t.length - 1 && y > t[k][0]) k++;
      const f = (y - t[k - 1][0]) / (t[k][0] - t[k - 1][0]);
      return t[k].map((v, i) => t[k - 1][i] + (v - t[k - 1][i]) * f);
    };
    const bahu = (p) => (p[1] - p[4]) * 0.24;
    const badan = (t, muka, bevel, sisi) => kulit(t.map((p) => {
      const [y, R, f, g, r, h] = p; const b = bahu(p);
      return [[f, y, R], [g, y, R - b], [g * 0.97, y, r + b * 0.8], [h, y, r], [-h, y, r], [-g * 0.97, y, r + b * 0.8], [-g, y, R - b], [-f, y, R]];
    }), [bevel, sisi, GELAP, GELAP, GELAP, sisi, bevel, muka], { rusuk: 0.9, sabuk: 0.6 });

    // Permukaan tempat menempel detail. Muka luar: u = bagian dari lebar; sisi: u = jarak dari sumbu
    const muka = (t) => (u, y, h) => { const p = di(t, y); return [u * p[2], y, p[1] + h]; };
    const sisi = (t, s) => (u, y, h) => { const p = di(t, y); return [s * (p[3] * 0.985 + h), y, u]; };
    // Pelat menempel yang mengikuti lengkung permukaan
    const ubin = (P, u0, y0, u1, y1, h, warna, terang = 0.6) => {
      const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.6));
      const e = Math.min(Math.abs(u1 - u0) * 0.18, 0.035);
      kulit(Array.from({ length: n + 1 }, (_, i) => {
        const y = y0 + (y1 - y0) * i / n;
        return [P(u0, y, -0.05), P(u0 + e, y, h), P(u1 - e, y, h), P(u1, y, -0.05)];
      }), warna, { rusuk: terang, sabuk: 0 });
      for (const y of [y0, y1]) lingkar([P(u0, y, -0.05), P(u0 + e, y, h), P(u1 - e, y, h), P(u1, y, -0.05)], terang);
    };
    const lapis = (P, titik, h, warna, terang = 0.7) => {
      const t = [0, 1].map((k) => titik.reduce((s, p) => s + p[k], 0) / titik.length);
      kulit([titik.map(([u, y]) => P(u, y, -0.05)), titik.map(([u, y]) => P(t[0] + (u - t[0]) * 0.95, t[1] + (y - t[1]) * 0.97, h))], warna, { rusuk: terang * 0.6, sabuk: terang });
    };
    // Angka acak tetap, supaya bentuk kapal selalu sama
    let benih = 7;
    const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
    const LOGAM = [ABU, PERAK, ABU, GELAP, PERAK];

    const modul = () => {
      /* Hidung */
      ruasKini = RUAS_HIDUNG;
      badan(HIDUNG, MERAH, MERAH, MARUN);
      let P = muka(HIDUNG);
      for (const s of [-1, 1]) {
        ubin(P, s * 0.8, 2.78, s * 1.06, 5.7, 0.17, MERAH, 0.8);
        ubin(P, s * 0.62, 4.5, s * 0.74, 5.6, 0.07, PERAK);
      }
      lapis(P, [[-0.78, 2.8], [0.78, 2.8], [0.6, 3.75], [0.5, 4.35], [-0.5, 4.35], [-0.6, 3.75]], 0.09, PUTIH, 0.9);
      lapis(P, [[-0.42, 3.02], [0.42, 3.02], [0.34, 3.7], [-0.34, 3.7]], 0.12, ABU);
      for (let i = 0; i < 7; i++) ubin(P, -0.3, 4.48 + i * 0.2, 0.3, 4.61 + i * 0.2, 0.08, i % 2 ? ABU : PERAK);

      /* Dada */
      ruasKini = RUAS_DADA;
      kotak(-1.05, -0.8, 3.9, 1.05, -0.1, 4.7, GELAP); // sendi lutut, tampak saat kaki menekuk
      kotak(-0.8, 2.4, 3.3, 0.8, 3.0, 4.1, GELAP); // sendi leher
      badan(DADA, PERAK, PERAK, ABU);
      P = muka(DADA);
      for (const s of [-1, 1]) {
        ubin(P, s * 0.08, 2.2, s * 0.66, 2.6, 0.07, PUTIH);
        ubin(P, s * 0.86, 0.1, s * 1.1, 1.35, 0.13, MERAH, 0.8);
        ubin(P, s * 0.84, 1.5, s * 1.06, 2.5, 0.1, PERAK);
        for (let i = 0; i < 5; i++) {
          ubin(P, s * 0.26, 1.72 - i * 0.36, s * 0.66, 1.98 - i * 0.36, 0.06, i % 2 ? PUTIH : PERAK);
          ubin(P, s * 0.7, 1.72 - i * 0.36, s * 0.8, 1.98 - i * 0.36, 0.05, ABU);
        }
      }
      ubin(P, -0.19, 0.28, 0.19, 2.02, 0.1, PUTIH, 0.9);
      ubin(P, -0.11, 0.5, 0.11, 1.85, 0.13, ABU);
      ubin(P, -0.8, -0.32, 0.8, 0.12, 0.05, ABU);

      /* Kaki */
      ruasKini = RUAS_KAKI;
      badan(KAKI, ABU, MERAH, MERAH);
      P = muka(KAKI);
      ubin(P, -0.8, -5.5, 0.8, -1.2, 0.03, GELAP);
      for (const [a, b] of [[-0.8, -0.3], [-0.24, 0.24], [0.3, 0.8]]) ubin(P, a, -1.12, b, -0.62, 0.09, PUTIH, 0.9);
      for (const s of [-1, 1]) {
        ubin(P, s * 0.82, -5.7, s * 0.97, -0.7, 0.1, PERAK, 0.9);
        [0.62, 0.42, 0.66, 0.46, 0.6, 0.4, 0.64].forEach((b, i) => {
          ubin(P, s * 0.24, -1.62 - i * 0.37, s * b, -1.36 - i * 0.37, 0.07, i % 3 ? ABU : PERAK);
          ubin(P, s * (b + 0.05), -1.6 - i * 0.37, s * 0.76, -1.42 - i * 0.37, 0.055, ABU);
        });
      }
      ubin(P, -0.17, -4.0, 0.17, -1.3, 0.11, PERAK, 0.8);
      ubin(P, -0.08, -3.7, 0.08, -1.6, 0.14, GELAP);
      ubin(P, -0.72, -4.42, 0.72, -4.2, 0.09, PERAK, 0.8);
      ubin(P, -0.72, -5.3, 0.72, -4.55, 0.07, ABU, 0.9);
      for (const s of [-1, 1]) ubin(P, s * 0.08, -5.15, s * 0.6, -4.7, 0.1, PERAK);

      /* Kedua sisi modul */
      for (const s of [-1, 1]) {
        ruasKini = RUAS_HIDUNG;
        let S = sisi(HIDUNG, s);
        lapis(S, [[3.12, 2.85], [4.3, 2.85], [4.0, 3.5], [3.42, 4.85], [3.12, 4.85]], 0.05, PUTIH, 0.9);
        for (let i = 0; i < 5; i++) ubin(S, 3.2, 2.98 + i * 0.35, 3.95 - i * 0.15, 3.22 + i * 0.35, 0.09, LOGAM[i]);

        ruasKini = RUAS_DADA;
        S = sisi(DADA, s);
        for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
          const u = 3.52 + i * 0.27; const y = -0.2 + k * 0.4;
          if (u + 0.3 > di(DADA, y)[1] - 0.4) continue;
          ubin(S, u, y, u + 0.16 + acak() * 0.1, y + 0.18 + acak() * 0.18, 0.05 + acak() * 0.09, LOGAM[Math.floor(acak() * 5)]);
        }
        ubin(S, 3.55, 1.15, 4.9, 1.3, 0.16, PERAK, 0.8);

        ruasKini = RUAS_KAKI;
        S = sisi(KAKI, s);
        // Jendela lonjong
        lapis(S, [[4.4, -1.85], [4.56, -1.62], [4.86, -1.62], [5.0, -1.85], [4.9, -3.55], [4.76, -3.75], [4.56, -3.75], [4.44, -3.55]], 0.06, PERAK, 1);
        lapis(S, [[4.52, -1.95], [4.62, -1.8], [4.8, -1.8], [4.88, -1.95], [4.8, -3.45], [4.72, -3.56], [4.62, -3.56], [4.55, -3.45]], 0.075, GELAP);
        lapis(S, [[4.62, -2.2], [4.78, -2.2], [4.73, -3.2], [4.64, -3.2]], 0.1, ABU);
        // Sepasang belah ketupat
        for (const u of [4.28, 4.82]) {
          lapis(S, [[u - 0.27, -1.12], [u, -0.95], [u + 0.27, -1.12], [u, -1.29]], 0.035, PUTIH, 0.8);
          lapis(S, [[u - 0.17, -1.12], [u, -1.015], [u + 0.17, -1.12], [u, -1.225]], 0.045, MARUN, 0.5);
        }
        for (let i = 0; i < 10; i++) {
          ubin(S, 3.6, -1.72 - i * 0.36, 3.78 + acak() * 0.2, -1.46 - i * 0.36, 0.05 + acak() * 0.07, LOGAM[i % 5]);
          ubin(S, 4.14, -1.62 - i * 0.36, 4.19, -1.5 - i * 0.36, 0.04, PUTIH, 0.4);
        }
        lapis(S, [[3.75, -5.35], [4.45, -5.2], [4.3, -5.85], [3.95, -5.85]], 0.05, PERAK);
        // Taji di ujung kaki
        const t = (y, x, z, a, b) => [[s * (x - a), y, z - b], [s * (x + a), y, z - b], [s * (x + a), y, z + b], [s * (x - a), y, z + b]];
        kulit([t(-5.2, 0.95, 4.35, 0.2, 0.36), t(-5.9, 0.9, 4.2, 0.17, 0.28), t(-6.5, 0.78, 4.05, 0.04, 0.07)], MARUN, { rusuk: 0.9, sabuk: 0.7 });
      }
      // Sisi yang menghadap inti
      for (const [t, y0, y1, r] of [[HIDUNG, 2.9, 5.4, RUAS_HIDUNG], [DADA, -0.2, 2.6, RUAS_DADA], [KAKI, -5.5, -0.7, RUAS_KAKI]]) {
        ruasKini = r;
        const D = (u, y, h) => { const q = di(t, y); return [u * q[5], y, q[4] - h]; };
        for (let y = y0; y < y1 - 0.2; y += 0.42) for (const s of [-1, 1]) {
          ubin(D, s * 0.68, y, s * 0.94, y + 0.3, 0.05 + acak() * 0.05, LOGAM[Math.floor(acak() * 4)]);
          ubin(D, s * 0.3, y, s * 0.6, y + 0.34, 0.04, acak() > 0.5 ? ABU : GELAP);
        }
      }
      for (let i = 0; i < 7; i++) {
        ruasKini = i < 5 ? RUAS_KAKI : RUAS_DADA;
        kotak(-0.55, -4.2 + i * 0.85, 2.85 + (i < 2 ? 0.2 : 0), 0.55, -3.7 + i * 0.85, 3.4, i % 2 ? ABU : GELAP);
      }
      ruasKini = RUAS_DADA;
      // Lengan ke inti
      kotak(-0.42, 1.0, 1.2, 0.42, 1.65, 3.4, ABU); kotak(-0.42, -2.7, 1.2, 0.42, -2.1, 3.4, ABU);
      kotak(-0.62, 1.15, 1.9, 0.62, 1.5, 2.4, PERAK); kotak(-0.62, -2.55, 1.9, 0.62, -2.25, 2.4, PERAK);
    };

    const pendorong = () => {
      const g = { rusuk: 0.25, sabuk: 0.8 };
      tabung([[4.95, 0.1, 2.45], [4.8, 0.32, 2.47], [4.4, 0.52, 2.52], [3.7, 0.66, 2.6], [3.55, 0.72, 2.62]], 20, PERAK, g);
      tabung([[3.55, 0.64, 2.62], [3.4, 0.64, 2.64]], 20, GELAP, g);
      tabung([[3.4, 0.74, 2.64], [2.5, 0.76, 2.72], [1.4, 0.76, 2.82]], 20, PERAK, g);
      tabung([[1.4, 0.68, 2.82], [-0.7, 0.68, 3.0]], 20, ABU, g);
      tabung([[-0.7, 0.78, 3.0], [-1.1, 0.8, 3.03], [-1.7, 0.72, 3.08]], 20, PERAK, g);
      tabung([[-1.7, 0.56, 3.08], [-2.3, 0.56, 3.13]], 20, GELAP, g);
      tabung([[-2.3, 0.62, 3.13], [-2.9, 0.7, 3.16], [-3.5, 0.5, 3.2]], 20, ABU, g);
      tabung([[-3.49, 0.4, 3.2], [-3.54, 0.36, 3.2]], 20, BIRU, { ...g, nyala: 1 });
      // Rusuk dan pengait di sisi luar
      for (const x of [-0.3, 0, 0.3]) kotak(x - 0.07, -0.6, 3.3, x + 0.07, 1.3, 3.72 - Math.abs(x) * 0.35, x ? PERAK : GELAP);
      for (let i = 0; i < 8; i++) kotak(-0.05, -0.45 + i * 0.21, 3.7, 0.05, -0.36 + i * 0.21, 3.77, PERAK, 0.4);
      kotak(-0.42, -1.35, 3.4, 0.42, -0.85, 3.9, PUTIH, 0.9); kotak(-0.2, -1.25, 3.8, 0.2, -0.95, 3.98, ABU);
      lingkar([[-0.3, 3.3, 3.34], [0.3, 3.3, 3.34], [0.24, 2.0, 3.5], [-0.24, 2.0, 3.5]], 0.8);
      for (const x of [-0.42, 0.42]) kotak(x - 0.06, -4.3, 2.9, x + 0.06, -1.6, 3.02, ABU);
    };

    /* Api knalpot: dua lapis kerucut. Titiknya di mulut pendorong; panjang dan lebarnya dihitung di shader.
       Tempat warna dipakai untuk: jarak dari mulut (0-1), lapis (0 luar, 1 inti) */
    const semburan = () => {
      const n = 18; const m = 14;
      for (const lapisan of [0, 1]) for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) {
        const titik = (j, u) => {
          const s = j / n * 2 * Math.PI;
          api.push(...ubah([0, -3.5, 3.2]), ...ubah([Math.cos(s), 0, Math.sin(s)]), u / m, lapisan, 0, 2, ...letak());
        };
        titik(i, k); titik(i + 1, k); titik(i, k + 1); titik(i + 1, k); titik(i + 1, k + 1); titik(i, k + 1);
      }
    };

    const pada = (m, t, isi) => {
      const lama = pindah;
      pindah = lama ? { m: m.map((k) => lurus(k, false)), t: lurus(t, true) } : { m, t };
      isi(); pindah = lama;
    };
    const bagian = (no, isi) => { const lama = ruasKini; ruasKini = RUAS_ROBOT + no; isi(); ruasKini = lama; };
    if (rancang) rancang({ bagian, segitiga, kulit, kotak, tabung, pada, acak, titikApi: (p, n, u, lapisan) => api.push(...ubah(p), ...ubah(n, false), u, lapisan, 0, 2, ...letak()) });
    else for (let i = 0; i < 4; i++) {
      sudut = i * Math.PI / 2; modul();
      sudut += Math.PI / 4; ruasKini = RUAS_PENDORONG; pendorong(); semburan();
    }
    sudut = 0; ruasKini = INTI;
    /* Inti dengan reaktor segi delapan di kedua ujungnya */
    if (!rancang) {
    tabung([[3.0, 1.1], [2.6, 1.5], [-3.2, 1.5], [-3.6, 1.35]], 8, GELAP);
    for (let i = 0; i < 6; i++) tabung([[2.2 - i, 1.62], [1.8 - i, 1.62]], 8, ABU, { sabuk: 0.6, rusuk: 0.6 });
    for (const [y, a] of [[-3.6, -1], [3.0, 1]]) {
      tabung([[y, 1.42], [y + a * 0.35, 1.42], [y + a * 0.45, 1.3]], 8, PERAK);
      tabung([[y + a * 0.4, 1.08], [y + a * 0.5, 1.08]], 32, GELAP, { rusuk: 0 });
      tabung([[y + a * 0.45, 0.86], [y + a * 0.53, 0.86]], 32, BIRU, { rusuk: 0, nyala: 1 });
      tabung([[y + a * 0.5, 0.66], [y + a * 0.62, 0.62]], 32, PERAK, { rusuk: 0 });
      tabung([[y + a * 0.58, 0.44], [y + a * 0.66, 0.44]], 32, GELAP, { rusuk: 0 });
      tabung([[y + a * 0.6, 0.3], [y + a * 0.7, 0.28]], 32, PIJAR, { rusuk: 0, nyala: 1 });
      for (let i = 0; i < 12; i++) {
        const s = i * Math.PI / 6; const y1 = y + a * 0.56;
        const p = (r, q) => [r * Math.cos(s + q), y1, r * Math.sin(s + q)];
        const c = [p(0.64, -0.06), p(0.9, -0.05), p(0.9, 0.05), p(0.64, 0.06)];
        kulit([c, c.map(([x, , z]) => [x, y1 - a * 0.1, z])], ABU, { rusuk: 0.4, sabuk: 0.6 });
      }
    }
    }
    /* Haluskan arah permukaan: titik yang sama dirata-rata dengan bidang tetangga yang sudutnya landai,
       sedangkan tepi yang tajam tetap tajam. */
    const temu = new Map(); const kunci = (i) => `${Math.round(bidang[i] * 500)},${Math.round(bidang[i + 1] * 500)},${Math.round(bidang[i + 2] * 500)},${bidang[i + 10]},${bidang[i + 11]}`;
    for (let i = 0; i < bidang.length; i += DATA) { const k = kunci(i); if (temu.has(k)) temu.get(k).push(i); else temu.set(k, [i]); }
    const arahAsal = Float32Array.from(bidang);
    for (const titik of temu.values()) for (const i of titik) {
      const s = [0, 0, 0]; const [x, y, z] = [arahAsal[i + 3], arahAsal[i + 4], arahAsal[i + 5]];
      for (const j of titik) if (x * arahAsal[j + 3] + y * arahAsal[j + 4] + z * arahAsal[j + 5] > 0.76) for (let q = 0; q < 3; q++) s[q] += arahAsal[j + 3 + q];
      const l = Math.hypot(...s) || 1;
      for (let q = 0; q < 3; q++) bidang[i + 3 + q] = s[q] / l;
    }
    if (rancang?.zirah) for (let i = 9; i < bidang.length; i += DATA) if (!bidang[i]) bidang[i] = 0.25; // tanda bahan zirah untuk shader
    return { bidang: new Float32Array(bidang), garis: new Float32Array(garis), api: new Float32Array(api), tepi: tepiHalus(bidang, temu) };
  }

  /* Tepi membulat: untuk tiap titik disimpan arah rata-rata semua bidang di titik itu, dan jaraknya ke tiga sisi segitiganya.
     Shader membelokkan arah permukaan di dekat tepi tajam, sehingga tepinya menangkap cahaya seperti pelat yang ditumpulkan.
     12 byte per titik: arah 4 x Int8, jarak 4 x Uint16 (65535 = 16 meter atau bukan tepi tajam). */
  function tepiHalus(bidang, temu) {
    const titik = bidang.length / DATA; const n = titik / 3; const datar = new Float32Array(titik); const luas = new Float32Array(n);
    const no = new Int32Array(titik); let urut = 0;
    for (const t of temu.values()) { for (const i of t) no[i / DATA] = urut; urut++; }
    const v = (i, k) => bidang[i * DATA + k];
    for (let s = 0; s < n; s++) {
      const a = s * 3; const u = [0, 1, 2].map((k) => v(a + 1, k) - v(a, k)); const w = [0, 1, 2].map((k) => v(a + 2, k) - v(a, k));
      const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m) || 1;
      luas[s] = l; for (let k = 0; k < 3; k++) datar[a + k] = m[k] / l;
    }
    const sisi = new Map(); const kunciSisi = (a, b) => (a < b ? a * urut + b : b * urut + a);
    for (let s = 0; s < n; s++) for (let k = 0; k < 3; k++) { const q = kunciSisi(no[s * 3 + (k + 1) % 3], no[s * 3 + (k + 2) % 3]); if (sisi.has(q)) sisi.get(q).push(s); else sisi.set(q, [s]); }
    const isi = new ArrayBuffer(titik * 12); const arah = new Int8Array(isi); const jarak = new Uint16Array(isi);
    for (const t of temu.values()) {
      const beda = [];
      for (const i of t) { const a = Math.floor(i / DATA / 3) * 3; const m = [datar[a], datar[a + 1], datar[a + 2]]; if (!beda.some((b) => b[0] * m[0] + b[1] * m[1] + b[2] * m[2] > 0.985)) beda.push(m); }
      const r = [0, 1, 2].map((k) => beda.reduce((j, m) => j + m[k], 0)); const l = Math.hypot(...r);
      for (const i of t) for (let k = 0; k < 3; k++) arah[i / DATA * 12 + k] = Math.round((l > 0.05 ? r[k] / l : bidang[i + 3 + k]) * 127);
    }
    for (let s = 0; s < n; s++) for (let k = 0; k < 3; k++) {
      const [a, b] = [s * 3 + (k + 1) % 3, s * 3 + (k + 2) % 3]; const m = datar.subarray(s * 3, s * 3 + 3);
      const tajam = sisi.get(kunciSisi(no[a], no[b])).some((q) => q !== s && datar[q * 3] * m[0] + datar[q * 3 + 1] * m[1] + datar[q * 3 + 2] * m[2] < 0.76);
      const panjang = Math.hypot(v(a, 0) - v(b, 0), v(a, 1) - v(b, 1), v(a, 2) - v(b, 2)) || 1;
      for (let j = 0; j < 3; j++) jarak[(s * 3 + j) * 6 + 2 + k] = tajam ? (j === k ? Math.min(65535, luas[s] / panjang / 16 * 65535) : 0) : 65535;
    }
    return new Uint8Array(isi);
  }

  /* ---- Penggambar ---- */
  const VERTEKS = `attribute vec3 p; attribute vec3 n; attribute vec4 w; attribute vec2 g; attribute vec2 k; attribute vec4 e; attribute vec3 j; uniform mat3 r;
    uniform vec4 gerak[64]; // letak tiap bagian robot yang bergerak sendiri: 16 matriks, atau 8 tentakel
    uniform vec4 cerai[4]; // VERONICA: tiap modul bisa terbang sendiri. xyz geserannya di layar (meter), w pengecilannya
    uniform float jatuh; // 1 saat menggambar bayangan yang jatuh di kartu
    /* Tentakel (ruas 40 ke atas): dibangun lurus sepanjang -y, 0 sampai -9, lalu dilengkungkan mengikuti kurva halus
       lewat delapan titik kendali. w tiap titik: arah samping di titik itu, sudah dihitung robot.js; w terakhir: puntiran.
       Jangan pakai perulangan di sini: kompilasi pertamanya pernah hampir satu menit di Windows. */
    vec3 lP; mat3 lM;
    void lentur() {
      float t = clamp(-p.y / 9., 0., 1.) * 7.; float k = min(floor(t), 6.); float f = t - k; float b = floor(g.y - 39.5) * 8.;
      vec4 k1 = gerak[int(b + k + .5)]; vec3 c = k1.xyz; vec3 d = gerak[int(b + k + 1.5)].xyz;
      vec3 a = gerak[int(b + max(k - 1., 0.) + .5)].xyz; vec3 e = gerak[int(b + min(k + 2., 7.) + .5)].xyz;
      if (k < .5) a = 2. * c - d;
      if (k > 5.5) e = 2. * d - c;
      vec3 T = normalize(d - a); vec3 U = normalize(cross(T, abs(T.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
      vec3 W = U * cos(k1.w) + cross(T, U) * sin(k1.w); float v = 1. - f;
      vec3 B = normalize(-v * v * a + (3. * f * f - 4. * f) * c + (-3. * f * f + 2. * f + 1.) * d + f * f * e);
      W -= (dot(W, B) / max(1. + dot(T, B), .02)) * (T + B); T = B;
      float f2 = f * f; float f3 = f2 * f;
      lP = (v * v * v * a + (3. * f3 - 6. * f2 + 4.) * c + (-3. * f3 + 3. * f2 + 3. * f + 1.) * d + f3 * e) / 6.;
      float puntir = gerak[int(b + 7.5)].w * smoothstep(0., .28, t / 7.); W = normalize(W);
      W = W * cos(puntir) + cross(T, W) * sin(puntir); lM = mat3(cross(-T, W), -T, W);
    }
    uniform vec4 sendi; // hidung, kaki, modul, jarak mekar. KRAKEN: putar, angguk, miring kepala, rahang
    vec3 kepala(vec3 v, float titik) { // ruas 30: kepala, 31: rahang; sudutnya di sendi
      vec3 q = sendi.xyz; float r = sendi.w;
      if (g.y > 30.5) { vec3 o = vec3(0., 3.45, .7) * titik; v -= o; float c = cos(r); float s = sin(r); v = vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c) + o; }
      vec3 o = vec3(0., 2.7, 0.) * titik; v -= o; vec3 c = cos(q); vec3 s = sin(q);
      v = vec3(v.x * c.z - v.y * s.z, v.x * s.z + v.y * c.z, v.z);
      v = vec3(v.x, v.y * c.y - v.z * s.y, v.y * s.y + v.z * c.y);
      return vec3(v.x * c.x + v.z * s.x, v.y, v.z * c.x - v.x * s.x) + o;
    }
    varying vec3 vE; varying vec3 vD; // arah rata-rata di tepi, dan jarak ke ketiga sisi segitiga
    uniform float bayang; // 1 saat menggambar dari arah lampu, untuk peta bayangan
    varying vec2 vK; varying vec2 vU; // terbukanya titik ini terhadap cahaya, dan letak tekstur
    uniform vec2 lepas; // jarak pendorong, puntiran
    uniform vec2 s; uniform vec2 o;
    uniform float turun; // geser tegak, supaya semua bentuk berdiri di dalam cincin
    uniform float lantai; // tinggi lantai untuk menggambar pantulan, 0 untuk kapal aslinya
    varying vec2 vG;
    uniform float waktu; uniform float api; // api: panjang semburan
    varying float vT;
    varying vec3 vN; varying vec4 vP; varying vec3 vL; varying vec4 vW; // vP.w: menghadap inti
    // Tekuk pada sumbu mendatar modul di titik (y, z). a > 0: ujung bawah membuka ke luar
    void tekuk(inout vec3 v, vec2 poros, float a) {
      vec2 d = v.yz - poros; float c = cos(a); float s = sin(a);
      v.yz = vec2(d.x * c + d.y * s, d.y * c - d.x * s) + poros;
    }
    vec3 bentuk(vec3 v, float titik) { // titik: 1 untuk posisi, 0 untuk arah
      if (g.y < .5) return v;
      if (g.y > 39.5) return titik > .5 ? lP + lM * vec3(v.x, 0., v.z) : lM * v;
      if (g.y > 29.5) return kepala(v, titik);
      if (g.y > 28.5) return v; // badan KRAKEN
      if (g.y > 4.5) { int m = int(g.y - 4.5) * 4; return gerak[m].xyz * v.x + gerak[m + 1].xyz * v.y + gerak[m + 2].xyz * v.z + gerak[m + 3].xyz * titik; }
      float a = g.x * .7853982; float c = cos(a); float s = sin(a);
      v = vec3(v.x * c - v.z * s, v.y, v.z * c + v.x * s);
      if (g.y > 3.5) { tekuk(v, vec2(1., 1.6) * titik, sendi.z * .3); v.z += lepas.x * titik; a -= lepas.y; }
      else {
        if (g.y < 1.5) tekuk(v, vec2(2.71, 3.7) * titik, sendi.x);
        if (g.y > 2.5) tekuk(v, vec2(-.43, 4.3) * titik, sendi.y);
        tekuk(v, vec2(1.3, 1.6) * titik, sendi.z); v.z += sendi.w * titik; a += lepas.y;
      }
      c = cos(a); s = sin(a);
      return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
    }
    void main() {
      if (g.y > 39.5) lentur();
      vec3 v = p;
      if (w.a > 1.5) {
        float u = w.r; float f = waktu + g.x * 1.7; // tiap knalpot berkedip sendiri
        float jauh = api * u * (1. - .42 * w.g) * (.9 + .07 * sin(f * 37.) + .05 * sin(f * 23.));
        float lebar = .42 * (1. - .42 * w.g) * (1. + 2.4 * u) * pow(max(1. - u, 0.), .9);
        lebar *= 1. + .13 * sin(jauh * 5. - f * 42.) * u;
        v += n * lebar; v.y -= jauh;
        v.xz += vec2(sin(jauh * 2.1 - f * 19.), cos(jauh * 2.6 - f * 16.)) * .10 * u;
      }
      vec3 q = r * bentuk(v, 1.); vL = q; vN = r * bentuk(n, 0.); vT = 1.; q.y -= turun;
      if (lantai < 0.) { q.y = 2. * lantai - q.y; vT = .5 * pow(clamp(1. - (lantai - q.y) / 3.6, 0., 1.), 1.4); } vP = vec4(g.y > 39.5 ? vec3(lP.x, max(lP.y, -8.5), lP.z) : p, 0.); vW = w; vG = g; vE = r * bentuk(e.xyz, 0.); vD = j;
      if (g.y < 4.5) vP.w = max(dot(n, -normalize(vec3(p.x, 0., p.z) + 1e-4)), 0.) * (1. - smoothstep(1.4, 4.4, length(p.xz)));
      // Cahaya celah dihitung saat kapal tertutup; saat modul mekar, halangan dari bagian lain berkurang
      vK = vec2(k.x, mix(k.y, 1., clamp(abs(sendi.z) * 1.6 + sendi.w * .25 + lepas.x * .2, 0., .75) * step(g.y, 4.5)));
      float ua = g.x * .7853982; vU = vec2(p.x * cos(ua) - p.z * sin(ua) + .6 * (p.z * cos(ua) + p.x * sin(ua)), p.y);
      if (g.y > .5 && g.y < 4.5) { // pusat modul tetap, ukurannya mengecil, lalu digeser
        vec4 m = cerai[int(g.x * .5 + .01)]; float am = floor(g.x * .5 + .01) * 1.5707963; vec3 pm = r * vec3(sin(am) * 4.3, -.4, cos(am) * 4.3); pm.y -= turun;
        q = mix(q, pm, m.w) + m.xyz;
      }
      if (jatuh > .5) { q.xy += vec2(.34, -.46) * max(q.z, 0.); q.z = 0.; }
      float d = 1. - q.z / 34.;
      gl_Position = vec4(q.xy * s + o * d, -q.z / 12. * d, d);
      if (bayang > .5) gl_Position = vec4(vL.x * .8087 + vL.z * .5882, dot(vL, vec3(.3411, .8161, -.4690)), dot(vL, vec3(.48, -.58, -.66)) * .75, 10.5);
    }`;
  // batas: di atasnya kapal sudah berwarna, di bawahnya masih cetak biru
  const FRAGMEN = `#extension GL_OES_standard_derivatives : enable
    precision highp float; varying vec2 vK; varying vec2 vU; uniform sampler2D peta; uniform sampler2D tekstur; uniform float adaBayang; uniform vec4 petak; uniform float batas; uniform float pilih; uniform vec2 sorot; uniform vec2 saja; varying vec2 vG; uniform float waktu; uniform float merah; uniform float kuat; varying float vT; varying vec3 vN; varying vec4 vP; varying vec3 vL; varying vec4 vW; varying vec3 vE; varying vec3 vD;
    uniform float api;
    // Studio foto buatan yang dipantulkan permukaan: lampu kotak kiri atas, lampu panjang di atas dan kanan, cincin merah di lantai
    vec3 studio(vec3 d, float kasar) {
      float l = kasar * .55;
      // Langit di atas, cakrawala terang, lantai gelap: pembagian ini yang membuat logam terlihat halus
      vec3 e = mix(vec3(.012, .015, .028), vec3(.20, .25, .36), smoothstep(-.05 - l, .9, d.y));
      e += vec3(.95, .98, 1.08) * smoothstep(-.10 - l * .5, .10 + l * .3, d.y) * (1. - smoothstep(.12, .46 + l, d.y)) * (1. - kasar * .35) * (.45 + .55 * smoothstep(-.6, .5, -d.x + d.z * .5));
      e += vec3(3.1, 2.86, 2.48) * smoothstep(.83 - l * .75, .92 + l * .16, dot(d, normalize(vec3(-.62, .50, .60)))) * (1. - kasar * .55); // lampu utama, hangat
      e += vec3(1.5, 1.6, 1.8) * smoothstep(.66 - l * .6, .80 + l * .3, d.y) * (1. - smoothstep(.06, .22 + l * .7, abs(d.x - .22))) * (1. - kasar * .5);
      e += vec3(.40, .70, 1.35) * smoothstep(.72 - l, .92, dot(d, normalize(vec3(.95, .05, .30)))) * (1. - kasar * .4); // tepi biru di sisi gelap
      e += vec3(1.7, .10, .07) * merah * (1. - smoothstep(-.80, -.22 + l * .3, d.y)) * .42;
      return e;
    }
    // Bayangan lampu utama: 1 terang, 0 tertutup. Lima contoh supaya tepinya lembut.
    float terang(vec3 q) {
      if (adaBayang < .5) return 1.;
      vec3 b = vec3(q.x * .8087 + q.z * .5882, dot(q, vec3(.3411, .8161, -.4690)), dot(q, vec3(.48, -.58, -.66)) * .75) / 21. + .5;
      if (abs(b.x - .5) > .49 || abs(b.y - .5) > .49) return 1.;
      b.z -= .0022; float h = 0.;
      for (int i = 0; i < 5; i++) {
        float a = float(i) * 1.2566 + .4;
        h += step(b.z, texture2D(peta, petak.xy + (b.xy + vec2(cos(a), sin(a)) * .0017) * petak.zw).r);
      }
      return h * .2;
    }
    uniform vec4 kartu; // letak kartu di layar (piksel). Yang berada di belakangnya hanya tampak samar
    void main() {
      bool diKartu = gl_FragCoord.x > kartu.x && gl_FragCoord.y > kartu.y && gl_FragCoord.x < kartu.z && gl_FragCoord.y < kartu.w;
      if (pilih > 2.5) { if (!diKartu || vL.z < .02) discard; gl_FragColor = vec4(0., .004, .016, 1.) * .62 * exp(-vL.z * .42) * kuat; return; } // bayangan di kartu
      if (pilih > 1.5) { gl_FragColor = vec4(1.); return; } // peta bayangan
      if (saja.y > -.5 && abs(vG.x - saja.x) + abs(vG.y - saja.y) > .1) discard; // hanya satu bagian
      if (saja.y > 1.5 && saja.y < 2.5 && vP.y < -1.5) discard; // lengan bawah dada terpisah dari badannya
      if (pilih > .5) { gl_FragColor = vec4(vG.x / 8., vG.y / 8., 1., 1.); return; } // mencari bagian di bawah kursor
      if (vW.a > 1.5) { // api: putih di mulut, jingga, lalu merah di ujung
        float u = vW.r; float inti = vW.g;
        vec3 luar = mix(vec3(1., .58, .14), vec3(1., .13, .03), smoothstep(.05, .8, u));
        vec3 dalam = mix(vec3(.80, .92, 1.), vec3(1., .82, .38), smoothstep(0., .5, u));
        float a = pow(abs(normalize(vN).z) * .9 + .1, 1.5) * pow(max(1. - u, 0.), .75);
        a *= mix(.62, .95 + .3 * cos(u * 24.), inti); // inti bergelang seperti semburan roket
        gl_FragColor = vec4(mix(luar, dalam, inti) * a, a * mix(.45, .8, inti)) * vT * kuat;
        return;
      }
      float jadi = step(batas, vP.y);
      float tepi = exp(-abs(vP.y - batas) * 5.);
      if (vW.a < -.5) {
        vec4 biru = vec4(.86, .95, 1., 1.) * vW.r;
        vec4 celah = vec4(.010, .010, .016, 1.) * vW.r * .05; // garis sambungan tipis, bukan garis tepi gambar
        gl_FragColor = mix(biru, celah, jadi);
        return;
      }
      vec3 n = normalize(vN); float balik = n.z < 0. ? -1. : 1.; n *= balik;
      float t = max(dot(n, normalize(vec3(-.45, .55, .7))), 0.);
      vec3 cetak = mix(vec3(.008, .070, .185), vec3(.030, .190, .400), t * t);
      vec3 w = vW.rgb;
      if (vW.a < .5) {
        float logam = 1. - smoothstep(.08, .22, abs(w.r - w.b)); // 1 baja, 0 cat merah
        float jauh = length(vP.xz);
        // Zirah GAMA (w.a = .25): cat berlapis bening, emas sebagai logam, tepi aus, dan debu di kaki
        float zirah = step(.1, vW.a); float emas = zirah * step(.06, w.g - w.b); logam = max(logam, emas); float cat = zirah * (1. - logam);
        // Logam yang pernah dipakai: noda usapan, goresan halus, butiran
        vec3 bekas = texture2D(tekstur, vU * .13).rgb; float gores = texture2D(tekstur, vU * vec2(.31, .37) + .4).g;
        vec3 v = normalize(vec3(-vL.xy, 34. - vL.z));
        float kasar = mix(.08, .19, logam) + bekas.r * .15 + (bekas.b - .5) * .02 + gores * .05;
        float halus = texture2D(tekstur, vU * .47 + .2).r; // di luar percabangan, supaya kartu grafis tidak menghitungnya dua kali
        if (zirah > .5) {
          kasar = mix(.07 + .17 * bekas.r * halus, .20 + .20 * halus, logam) + gores * .04;
          float debu = smoothstep(-.9, -2.3, vP.y) * (.25 + .75 * halus); w = mix(w, vec3(.20, .185, .17), debu * .42); kasar += debu * .30;
        }
        #ifdef GL_OES_standard_derivatives
          // Lekukan yang lebih kecil dari satu piksel dihitung sebagai permukaan kasar, supaya kilaunya tidak berkedip
          vec3 nx = dFdx(n); vec3 ny = dFdy(n); kasar = min(sqrt(kasar * kasar + min((dot(nx, nx) + dot(ny, ny)) * .30, .12)), .8);
          // Tepi membulat: arahnya dibelokkan ke rata-rata bidang yang bertemu, selebar paling sedikit satu setengah piksel
          float px = length(dFdx(vL)) + length(dFdy(vL)); float lebarTepi = clamp(px * .85, .055, .17);
          float t = 1. - smoothstep(0., lebarTepi, min(vD.x, min(vD.y, vD.z)) * 16.);
          vec3 bulat = normalize(vE) * balik;
          if (t > 0.) { n = normalize(mix(n, bulat, t * .62)); kasar = min(kasar + t * .05, .8); }
          if (zirah > .5) { // cat terkelupas di tepi tajam, memperlihatkan baja di bawahnya
            float aus = (1. - smoothstep(.0, .012 + .040 * bekas.r, min(vD.x, min(vD.y, vD.z)) * 16.)) * smoothstep(.72, .98, halus * .8 + bekas.r * .35 + gores * .3) * cat;
            w = mix(w, vec3(.36, .36, .38), aus * .65); logam = mix(logam, 1., aus); kasar = mix(kasar, .38, aus); cat *= 1. - aus;
          }
        #endif
        n = normalize(n + vec3((bekas.b - .5) * .006, (gores - .2) * .010, 0.) * (.4 + .6 * logam));
        if (emas > .5) n = normalize(n + vec3(0., (gores - .2) * .05 + (bekas.b - .5) * .012, 0.)); // goresan halus di emas
        float nv = max(dot(n, v), .02);
        vec3 k = normalize(vec3(-.48, .58, .66)); float nk = max(dot(n, k), 0.); vec3 hangat = vec3(1.10, 1., .86);
        float sinar = nk > 0. ? terang(vL + n * .05) : 0.;
        // Cahaya celah hasil ray tracing (alat/panggang-cahaya.js). Celah merah ikut memantulkan merah.
        float ao = clamp(vK.x * vK.y * 1.18, 0., 1.); ao = ao * ao * (1.6 - .6 * ao);
        w *= mix(vec3(.62, .58, .56), vec3(1.), smoothstep(.05, .55, ao + bekas.r * .15)); // debu mengumpul di celah
        w *= .90 + .20 * bekas.r - gores * .05 * logam;
        vec3 celah = max(vec3(ao), ((ao * (2.0404 * w - .3324) + (-4.7951 * w + .6417)) * ao + (2.7552 * w + .6903)) * ao);
        float pantul = clamp(pow(nv + ao, exp2(-8. * kasar - 1.)) - 1. + ao, 0., 1.);
        // Cat merah: warna dasar ditambah lapisan pernis. Baja: hampir seluruhnya pantulan.
        vec3 f0 = mix(vec3(.045), min(w * 1.45, vec3(.95)), logam);
        vec3 f = (f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - kasar * .6)) * (1. - .45 * cat);
        vec3 c = w * mix(1., .30, logam) * (hangat * nk * sinar * 2.05 * mix(ao, 1., .55) + celah * ((n.y * .5 + .5) * .34 + .06));
        vec3 arah = normalize(reflect(-v, n) + clamp(vL, -12., 12.) * .045); float kotak = mix(.50, 1., sinar);
        c += studio(arah, kasar) * f * mix(1.25, 1.32, logam) * pantul * kotak;
        if (logam < .995) c += studio(arah, .75) * w * (.40 - .16 * cat) * (1. - logam) * celah * kotak; // kilau serbuk logam di bawah pernis
        if (zirah > .5) {
          c += studio(arah, .40) * w * .34 * cat * celah * kotak; // serpih logam di bawah lapisan bening
          c += w * mix(1., .6, logam) * vec3(.62, .68, .78) * max(-n.y * .8 + .1, 0.) * ao * .55; // pantulan awan dari bawah
          c += vec3(.62, .80, 1.05) * pow(1. - nv, 4.) * smoothstep(-.2, .7, n.x * .8 + n.y * .5) * ao * .45; // cahaya tepi
          vec3 kr = vP.xyz - vec3(0., 9.1, 3.1); c += vec3(.06, .55, .85) * (w + .06) * ao * 1.5 / (dot(kr, kr) * 1.4 + .35); // inti reaktor
        }
        vec3 h = normalize(k + v); float nh = max(dot(n, h), 0.); float a2 = pow(kasar + .06, 4.);
        float sebar = nh * nh * (a2 - 1.) + 1.;
        c += hangat * f * nk * sinar * min(a2 / (3.14 * sebar * sebar), 11.) * .85;
        // Cahaya reaktor mengenai sisi yang menghadap inti
        c += vec3(.05, .20, .70) * vP.w * .30;
        // Api knalpot menerangi bagian di sekitarnya, cincin landasan dari bawah
        c += vec3(1., .36, .08) * (w + .05) * min(api, 5.) * (.9 + .1 * sin(waktu * 31.)) * smoothstep(-1.8, -5., vP.y) * (1. - smoothstep(3.2, 5., jauh)) * .42;
        c += vec3(1., .07, .06) * merah * pow(max(-n.y * .85 + .15, 0.), 1.5) * (1. - smoothstep(-6., 0., vL.y)) * (.12 + w.r) * .8;
        c += vec3(1., .10, .06) * merah * pow(1. - nv, 4.) * .30;
        c *= .47 * (.80 + .20 * smoothstep(-6., 5., vL.y));
        w = pow(clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.), vec3(1. / 2.2)); // kurva film
        // Warna film: bagian terang sedikit hangat, bayangan sedikit kebiruan
        float cerah = dot(w, vec3(.2126, .7152, .0722));
        w = mix(vec3(cerah), w, 1.10) + mix(vec3(-.008, .006, .022), vec3(.020, .006, -.014), smoothstep(.12, .75, cerah));
      }
      if (vW.a > .6 && vW.a < .8) { // kaca visor GAMA: menyala dari dalam, memantulkan langit dan lampu
        vec3 d = reflect(-normalize(vec3(-vL.xy, 34. - vL.z)), n); float nv = max(n.z, 0.); float naik = smoothstep(11.55, 12.15, vP.y);
        w = vW.rgb * mix(.26, .70, naik) + vec3(.55, .9, 1.) * pow(1. - nv, 3.) * .35 + min(studio(d, .02), vec3(1.6)) * .30;
      }
      if (abs(vG.x - sorot.x) + abs(vG.y - sorot.y) < .1) w = mix(w, vec3(1., .22, .16), .20 + .5 * pow(1. - abs(n.z), 1.6));
      gl_FragColor = vec4(mix(cetak, w, jadi) + vec3(.35, .75, 1.) * tepi * .9, 1.) * vT * kuat * (diKartu && vL.z < -.02 ? .16 : 1.);
    }`;

  const POSE = { putar: -0.42, angguk: 0.16 };
  // Bentuk VERONICA untuk tiap menu: tekukan hidung, kaki, modul; jarak mekar, pendorong, puntiran; arah pandang; besar
  const BENTUK = {
    semua: [0, 0, 0, 0, 0, 0, -0.42, 0.16, 1],
    login: [-0.45, -0.85, 1.0, 0, 0.2, 0, -0.6, 0.2, 0.98], // robot berdiri di empat kaki
    portfolio: [-1.05, 0.25, -0.3, 0.2, 0.5, 0, -0.35, 0.5, 0.95], // hidung membuka seperti antena
    kartu: [0, 0, 0, 1.9, -0.1, 0.785, -0.2, 0.3, 0.86], // modul terlepas dari inti
    catatan: [0.25, 0.75, 0.3, 0, 0.1, 0.2, -0.45, 0.12, 0.95], // kaki mengembang
    favorit: [-0.2, 0.1, 1.3, 0, 0.3, 0, -0.785, 0.95, 0.72], // bintang penuh dengan reaktor terlihat
  };
  /** Satu langkah gerak pegas menuju bentuk tujuan; tiap sendi kekakuannya berbeda supaya terasa mekanis. true: masih bergerak */
  const KAKU = [90, 60, 75, 110, 110, 60, 40, 40, 70];
  function pegas(kini, laju, tuju, dt) {
    let berubah = false;
    for (let i = 0; i < 9; i++) {
      const beda = tuju[i] - kini[i];
      laju[i] += (beda * KAKU[i] - laju[i] * 2 * Math.sqrt(KAKU[i]) * 0.72) * dt;
      kini[i] += laju[i] * dt;
      if (Math.abs(beda) + Math.abs(laju[i]) > 0.002) berubah = true;
    }
    return berubah;
  }
  const NAMA = { semua: 'Standby', login: 'Robot', portfolio: 'Antenna', kartu: 'Split modules', catatan: 'Mecha legs', favorit: 'Star' };
  const TURUN = { semua: -0.6, login: 1.7, portfolio: -0.5, kartu: -0.3, catatan: 1.8, favorit: 1.2 };
  const LAMA = 1900; // lama terbang ke panel dan kembali
  const JEDA = 250; // menunggu efek loading hampir selesai, supaya penerbangannya terlihat
  let belok = Math.PI / 2; // hidung menunjuk ke arah panel terbentang: ke kanan, atau ke bawah di layar sempit
  const landai = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  // Olahan layar penuh: 1 ambil yang menyala, 2 kaburkan, 3 salin apa adanya, 4 tempel pijar
  const OLAH_V = 'attribute vec3 p; varying vec2 u; void main() { u = p.xy * .5 + .5; gl_Position = vec4(p.xy, 0., 1.); }';
  const OLAH_F = `precision highp float; varying vec2 u; uniform sampler2D asal; uniform float cara; uniform vec2 langkah; uniform vec2 lantai;
    void main() {
      if (cara < 1.5) {
        vec4 c = (texture2D(asal, u + langkah) + texture2D(asal, u - langkah) + texture2D(asal, u + langkah * vec2(1., -1.)) + texture2D(asal, u - langkah * vec2(1., -1.))) * .25;
        float t = max(c.r, max(c.g, c.b)); float pekat = t - min(c.r, min(c.g, c.b));
        gl_FragColor = vec4(c.rgb * smoothstep(.80, 1., t) * (.35 + .65 * pekat), 1.);
      } else if (cara < 2.5) { // pantulan lantai makin jauh dari cincin makin kabur
        vec2 d = langkah * (lantai.y > 0. ? mix(.5, 2.6, clamp((lantai.x - u.y) * lantai.y, 0., 1.)) : 1.);
        gl_FragColor = texture2D(asal, u) * .227 + (texture2D(asal, u + d * 1.385) + texture2D(asal, u - d * 1.385)) * .316 + (texture2D(asal, u + d * 3.231) + texture2D(asal, u - d * 3.231)) * .0705;
      } else if (cara < 3.5) gl_FragColor = texture2D(asal, u) * smoothstep(0., .09, u.y); // memudar sebelum tepi kanvas
      else if (cara > 4.5) gl_FragColor = texture2D(asal, u) * langkah.x; // salin dengan bobot, untuk blur gerak
      else { vec3 c = texture2D(asal, u).rgb * .62; gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)) * .5); }
    }`;

  /** Terbukanya tiap titik terhadap cahaya, dari cahaya.js. Kalau bentuk kapal sudah berubah, semua dianggap terbuka. */
  function bacaCahaya(jumlah) {
    const hasil = new Uint8Array(jumlah * 2).fill(255); const b = model.bidang; const titik = b.length / DATA;
    if (typeof CAHAYA_KAPAL === 'undefined' || CAHAYA_KAPAL[0]?.titik !== titik) return hasil;
    const isi = atob(CAHAYA_KAPAL[0].data); const ke = [0, 0, 0, 0]; let modul = 0; // satu hitungan per modul bersama pendorongnya
    for (let i = 0; i < titik; i++) if (b[i * DATA + 11] && b[i * DATA + 10] < 2) modul++;
    let inti = modul;
    for (let i = 0; i < titik; i++) {
      const v = isi.charCodeAt(b[i * DATA + 11] ? ke[b[i * DATA + 10] >> 1]++ : inti++);
      hasil[i * 2] = (v >> 4) * 17; hasil[i * 2 + 1] = (v & 15) * 17;
    }
    return hasil;
  }

  /** Tekstur logam 256 x 256 yang bersambung: merah noda usapan, hijau goresan, biru butiran. */
  function buatTekstur() {
    const N = 256; const isi = new Uint8Array(N * N * 4); let benih = 7;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    const noda = new Float32Array(N * N); const gores = new Float32Array(N * N);
    for (const [sel, kuat] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) {
      const kisi = Float32Array.from({ length: sel * sel }, acak); const h = (t) => t * t * (3 - 2 * t);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const [px, py] = [x / N * sel, y / N * sel]; const [i, j] = [Math.floor(px), Math.floor(py)]; const [a, b] = [h(px - i), h(py - j)];
        const di = (m, n) => kisi[(n % sel) * sel + m % sel];
        noda[y * N + x] += kuat * ((di(i, j) * (1 - a) + di(i + 1, j) * a) * (1 - b) + (di(i, j + 1) * (1 - a) + di(i + 1, j + 1) * a) * b);
      }
    }
    for (let i = 0; i < 150; i++) {
      let [x, y] = [acak() * N, acak() * N]; const a = (acak() - 0.5) * 1.1 + (acak() < 0.25 ? 1.57 : 0); const p = 12 + acak() * 60; const kuat = 0.3 + acak() * 0.7;
      for (let t = 0; t < p; t++) { x += Math.cos(a); y += Math.sin(a); const k = (Math.floor(y) & 255) * N + (Math.floor(x) & 255); gores[k] = Math.max(gores[k], kuat * Math.sin(t / p * Math.PI)); }
    }
    for (let i = 0; i < N * N; i++) { isi[i * 4] = Math.max(0, Math.min(1, (noda[i] - 0.28) * 2.2)) * 255; isi[i * 4 + 1] = gores[i] * 255; isi[i * 4 + 2] = acak() * 255; isi[i * 4 + 3] = 255; }
    return { N, isi };
  }

  let model = null; let tekstur = null;

  const suara = (nama) => document.dispatchEvent(new CustomEvent('veronica:suara', { detail: nama })); // dibunyikan suara.js

  /* ---- Bagian kapal di halaman masuk: nama saat ditunjuk, penjelasan di kolom kiri saat diklik ---- */
  const PART = { // urutan sama dengan nomor ruas
    [INTI]: ['Core reactor', 'The heart of VERONICA. Its power flows into all four modules and the thrusters.', 'your master password is the core. Only you know it, and it is never sent to the server.'],
    [RUAS_HIDUNG]: ['Module nose', 'The armored tip that cuts through the air and opens like petals in Antenna form.', 'the server only ever receives encrypted data, never the real passwords.'],
    [RUAS_DADA]: ['Main armor', 'The thickest steel plate. It shields the reactor and becomes the shoulders in Robot form.', 'every item is locked with AES-GCM 256 on your device.'],
    [RUAS_KAKI]: ['Combat legs', 'Sealed tight in flight, then folding out as supports for landing.', 'the vault closes itself after 5 minutes of inactivity.'],
    [RUAS_PENDORONG]: ['Rocket thrusters', 'Four rockets between the modules that launch VERONICA like a missile.', 'your master password is hardened with 600,000 rounds of PBKDF2, making it hard to guess.'],
  };
  // Titik tengah dan ukuran satu bagian, dihitung sekali dari modelnya
  const ukuran = {};
  function ukuranPart([arah, ruas]) {
    return ukuran[`${arah},${ruas}`] ??= (() => {
      const m = model.bidang; const min = [99, 99, 99]; const max = [-99, -99, -99];
      const tiap = (kerja) => { for (let i = 0; i < m.length; i += DATA) if (m[i + 10] === arah && m[i + 11] === ruas && (ruas !== RUAS_DADA || m[i + 1] > -1.5)) kerja(i); };
      tiap((i) => { for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], m[i + k]); max[k] = Math.max(max[k], m[i + k]); } });
      const pusat = min.map((v, k) => (v + max[k]) / 2);
      let jari = 0;
      tiap((i) => { jari = Math.max(jari, Math.hypot(m[i] - pusat[0], m[i + 2] - pusat[2])); });
      return { pusat, tinggi: max[1] - min[1], lebar: jari * 2 };
    })();
  }
  function penunjukPart(gerbang, cari, segarkan) {
    const panggung = gerbang.querySelector('.panggung'); const kiri = gerbang.querySelector('.cetak-kiri');
    const penunjuk = gerbang.querySelector('.penunjuk'); const garis = penunjuk.querySelector('polyline');
    const kotak = penunjuk.querySelector('div'); const uraian = kotak.querySelector('p');
    const isi = kiri.querySelector('.part'); const tutup = kiri.querySelector('.tutup-part');
    const layar = document.createElement('canvas'); layar.className = 'part-3d';
    kiri.querySelector('.layar-pindai svg').after(layar);
    const namaLayar = kiri.querySelector('.nama-layar');
    let kursor = null; let kena = null; let dipilih = null; let waktuCek = 0;

    function tampil(bagian, x, y, lengkap) {
      penunjuk.hidden = !bagian;
      if (!bagian) return;
      const [nama, cerita, brankas] = PART[bagian[1]];
      kotak.firstElementChild.textContent = nama;
      uraian.textContent = lengkap ? `${cerita} In the vault: ${brankas}` : '';
      const p = panggung.getBoundingClientRect(); const l = kotak.offsetWidth; const t = kotak.offsetHeight;
      const px = x - p.left; const py = y - p.top; const jarak = Math.min(130, p.width * 0.16);
      const diKiri = px < p.width / 2;
      const kx = Math.max(0, Math.min(p.width - l, diKiri ? px - jarak - l : px + jarak));
      const ky = Math.max(0, py - 70 - t);
      kotak.style.transform = `translate(${kx}px, ${ky}px)`;
      garis.setAttribute('points', `${diKiri ? kx : kx + l},${ky + t} ${diKiri ? kx + l : kx},${ky + t} ${px},${py}`);
    }
    function pilih(bagian) {
      dipilih = bagian;
      kiri.classList.toggle('ada-part', Boolean(bagian));
      isi.hidden = tutup.hidden = !bagian;
      namaLayar.textContent = bagian ? 'Blueprint' : 'Bottom view';
      if (bagian) {
        const [nama, cerita, brankas] = PART[bagian[1]];
        isi.querySelector('h2').textContent = nama; isi.querySelector('p').textContent = cerita; isi.querySelector('span').textContent = brankas;
      }
      segarkan();
    }
    tutup.addEventListener('click', () => pilih(null));
    // Di layar sentuh, sentuhan di luar kapal menutup keterangan
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.kapal, .cetak-kiri') && dipilih) { pilih(null); tampil(null); } });

    return {
      layar,
      dipilih: () => dipilih,
      sorot: () => kena || dipilih,
      tunjuk(titik) { kursor = titik; if (!titik) { kena = null; tampil(null); panggung.classList.remove('ada-bagian'); } },
      periksa(kini) {
        if (!kursor || (kini - waktuCek < 60 && !tenang.matches)) return;
        waktuCek = kini;
        const baru = cari(kursor.x, kursor.y);
        const beda = String(baru) !== String(kena);
        kena = baru; tampil(kena, kursor.x, kursor.y, false);
        panggung.classList.toggle('ada-bagian', Boolean(kena));
        if (beda) segarkan();
      },
      klik(x, y) {
        const b = cari(x, y);
        pilih(b); tampil(b, x, y, true);
        if (b) suara('part');
      },
    };
  }

  /* ---- Irama gambar: paling banyak sekitar 60 per detik di layar cepat, dan 30 selama adegannya tenang tanpa ada yang
     menyentuh, jendelanya tidak dipakai, atau kartu grafisnya tidak sanggup. Ketajaman tetap penuh. ---- */
  let sentuhan = performance.now();
  for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(n, () => { sentuhan = performance.now(); }, { passive: true, capture: true });
  function buatIrama() {
    let hemat = false; let waktu = 0; let jumlah = 0; let lambat = 0; let pelan = false; let cobaLagi = 0; let jeda = 6000;
    return {
      /** true: gambar kali ini dilewati dulu. jarak: milidetik sejak gambar terakhir */
      tunda(kini, jarak, santai) {
        if (hemat && kini > cobaLagi) { hemat = false; waktu = jumlah = lambat = 0; } // beratnya bisa hanya sebentar, misalnya karena program lain
        const beda = pelan; pelan = santai && (hemat || kini - sentuhan > 4000 || !document.hasFocus()); if (beda !== pelan) waktu = jumlah = lambat = 0;
        return jarak >= 0 && jarak < (pelan ? 25 : 11);
      },
      /** Dipanggil tiap gambar. Mengembalikan rata-rata milidetik kalau tetap berat walau sudah dihemat, selain itu 0 */
      berat(jarak) {
        if (jarak <= 0 || jarak > 1000) return 0; waktu += jarak; jumlah++; if (waktu < 900) return 0;
        const rata = waktu / jumlah; waktu = jumlah = 0; lambat = rata > (pelan ? 42 : hemat ? 26 : 19) ? lambat + 1 : 0; if (lambat < 2) return 0;
        lambat = 0; if (!hemat) { hemat = true; cobaLagi = performance.now() + jeda; jeda = Math.min(jeda * 2, 120000); return 0; } return rata;
      },
    };
  }
  /** Ketajaman baru untuk perangkat yang tetap berat: tidak pernah lebih kasar dari layarnya, kecuali geraknya sudah patah-patah */
  const turunkan = (mutu, r, rata) => Math.max(mutu * 0.8, Math.min(mutu, (rata > 70 ? 0.75 : Math.min(1.25, devicePixelRatio || 1)) / (r / mutu)));

  /** WebGL di satu kanvas: shader, data model, tekstur, bayangan, dan olahan layar. null kalau tidak didukung. */
  function buatMesin(kanvas, bahan) {
    const gl = kanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    gl.getExtension('OES_standard_derivatives');
    const susun = (...sumber) => {
      const hasil = gl.createProgram();
      sumber.forEach((isi, i) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(s, isi); gl.compileShader(s); gl.attachShader(hasil, s);
      });
      gl.bindAttribLocation(hasil, 0, 'p'); gl.linkProgram(hasil);
      if (!gl.getProgramParameter(hasil, gl.LINK_STATUS)) console.warn('VERONICA 3D:', gl.getProgramInfoLog(hasil), ...gl.getAttachedShaders(hasil).map((s) => gl.getShaderInfoLog(s)));
      return gl.getProgramParameter(hasil, gl.LINK_STATUS) ? hasil : null;
    };
    const program = susun(VERTEKS, FRAGMEN); const olah = susun(OLAH_V, OLAH_F);
    if (!program || !olah) return null;
    gl.useProgram(program);
    const { model, cahaya: nilaiCahaya, peta: [petaL, petaT] = [1024, 1024] } = bahan();
    const penyangga = [0, 1, 2].map(() => gl.createBuffer()); let layarPenuh = 0; // layarPenuh: letak satu segitiga yang menutupi layar
    /* Jalur kedalaman: untuk peta bayangan dan untuk menandai bagian terdepan. Letak titiknya dihitung dengan rumus yang sama,
       tanpa warna, dan titik yang dipakai bersama beberapa segitiga cukup dihitung sekali. */
    const penyanggaUrut = gl.getExtension('OES_element_index_uint') && gl.createBuffer();
    function urutkan(data, jumlah) {
      if (!penyanggaUrut) return;
      const urut = new Uint32Array(jumlah); const bit = new Uint32Array(data.buffer); const ingat = new Int32Array(8192).fill(-1);
      for (let i = 0; i < jumlah; i++) {
        const a = i * DATA; let h = bit[a] ^ Math.imul(bit[a + 1], 0x9e3779b1) ^ Math.imul(bit[a + 2], 0x85ebca77) ^ Math.imul(bit[a + 11], 0xc2b2ae3d); h = (h ^ (h >>> 15) ^ (h >>> 7)) & 8191;
        const b = ingat[h] * DATA; // cukup mengingat yang baru lewat: ingatan kartu grafis juga pendek
        if (b >= 0 && bit[a] === bit[b] && bit[a + 1] === bit[b + 1] && bit[a + 2] === bit[b + 2] && bit[a + 10] === bit[b + 10] && bit[a + 11] === bit[b + 11]) urut[i] = ingat[h]; else ingat[h] = urut[i] = i;
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, penyanggaUrut); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, urut, gl.STATIC_DRAW);
    }
    /** Mengisi memori kartu grafis. Boleh dipanggil lagi dengan model yang lebih lengkap. */
    function isikan(m, cahaya) {
      const semua = new Float32Array(m.bidang.length + m.garis.length + m.api.length + 3 * DATA); layarPenuh = semua.length / DATA - 3;
      semua.set([-1, -1, 0], layarPenuh * DATA); semua.set([3, -1, 0], (layarPenuh + 1) * DATA); semua.set([-1, 3, 0], (layarPenuh + 2) * DATA);
      semua.set(m.bidang); semua.set(m.garis, m.bidang.length); semua.set(m.api, m.bidang.length + m.garis.length);
      const isiTepi = new Uint8Array(semua.length / DATA * 12); isiTepi.set(m.tepi);
      urutkan(semua, m.bidang.length / DATA);
      for (const [no, isi] of [semua, cahaya(semua.length / DATA), isiTepi].entries()) { gl.bindBuffer(gl.ARRAY_BUFFER, penyangga[no]); gl.bufferData(gl.ARRAY_BUFFER, isi, gl.STATIC_DRAW); }
    }
    isikan(model, nilaiCahaya); gl.bindBuffer(gl.ARRAY_BUFFER, penyangga[0]);
    const p = gl.getAttribLocation(program, 'p'); const n = gl.getAttribLocation(program, 'n'); const w = gl.getAttribLocation(program, 'w'); const m = gl.getAttribLocation(program, 'g');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, DATA * 4, 0);
    gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, 3, gl.FLOAT, false, DATA * 4, 12);
    gl.enableVertexAttribArray(w); gl.vertexAttribPointer(w, 4, gl.FLOAT, false, DATA * 4, 24);
    gl.enableVertexAttribArray(m); gl.vertexAttribPointer(m, 2, gl.FLOAT, false, DATA * 4, 40);
    const cahaya = gl.getAttribLocation(program, 'k');
    gl.bindBuffer(gl.ARRAY_BUFFER, penyangga[1]);
    gl.enableVertexAttribArray(cahaya); gl.vertexAttribPointer(cahaya, 2, gl.UNSIGNED_BYTE, true, 0, 0);

    const [tepiE, tepiJ] = ['e', 'j'].map((n) => gl.getAttribLocation(program, n));
    gl.bindBuffer(gl.ARRAY_BUFFER, penyangga[2]);
    gl.enableVertexAttribArray(tepiE); gl.vertexAttribPointer(tepiE, 4, gl.BYTE, true, 12, 0);
    gl.enableVertexAttribArray(tepiJ); gl.vertexAttribPointer(tepiJ, 3, gl.UNSIGNED_SHORT, true, 12, 4);
    const [uGerak, uJatuh, uKartu, uCerai] = ['gerak[0]', 'jatuh', 'kartu', 'cerai[0]'].map((n) => gl.getUniformLocation(program, n));

    // Tekstur: 0 peta bayangan, 1 noda logam, 2 bahan olahan layar
    const buatGambar = (unit, l, t, isi = null, format = gl.RGBA, tipe = gl.UNSIGNED_BYTE, saring = gl.LINEAR) => {
      const g = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, g);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, l, t, 0, format, tipe, isi);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, saring], [gl.TEXTURE_MAG_FILTER, saring], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      return g;
    };
    const buatBingkai = (warna, dalam, l, t) => {
      const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, warna, 0);
      if (dalam) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dalam, 0);
      else {
        const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, l, t);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); b.dalam = r;
      }
      b.warna = warna; b.siap = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return b;
    };
    {
      const { N, isi } = tekstur ??= buatTekstur();
      buatGambar(1, N, N, isi); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }
    let peta = null; let bayangan = null;
    if (gl.getExtension('WEBGL_depth_texture')) {
      const warna = buatGambar(2, petaL, petaT);
      peta = buatGambar(0, petaL, petaT, null, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
      bayangan = buatBingkai(warna, peta);
      if (!bayangan.siap) bayangan = null;
    }
    const uPetak = gl.getUniformLocation(program, 'petak'); gl.uniform4f(uPetak, 0, 0, 1, 1);
    const uBayang = gl.getUniformLocation(program, 'bayang');
    gl.uniform1i(gl.getUniformLocation(program, 'peta'), 0); gl.uniform1i(gl.getUniformLocation(program, 'tekstur'), 1);
    gl.uniform1f(gl.getUniformLocation(program, 'adaBayang'), bayangan ? 1 : 0);
    const [uCara, uLangkah, uGaris] = ['cara', 'langkah', 'lantai'].map((n) => gl.getUniformLocation(olah, n));
    gl.useProgram(olah); gl.uniform1i(gl.getUniformLocation(olah, 'asal'), 2); gl.useProgram(program);
    const uR = gl.getUniformLocation(program, 'r'); const uS = gl.getUniformLocation(program, 's'); const uO = gl.getUniformLocation(program, 'o');
    const uB = gl.getUniformLocation(program, 'batas');
    const uSendi = gl.getUniformLocation(program, 'sendi'); const uLepas = gl.getUniformLocation(program, 'lepas');
    const uWaktu = gl.getUniformLocation(program, 'waktu'); const uApi = gl.getUniformLocation(program, 'api');
    const uPilih = gl.getUniformLocation(program, 'pilih'); const uSorot = gl.getUniformLocation(program, 'sorot'); const uSaja = gl.getUniformLocation(program, 'saja');
    gl.uniform2f(uSaja, -9, -9);
    const uTurun = gl.getUniformLocation(program, 'turun');
    const uLantai = gl.getUniformLocation(program, 'lantai'); const uMerah = gl.getUniformLocation(program, 'merah'); const uKuat = gl.getUniformLocation(program, 'kuat');
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);


    // Kanvas bantu seperempat ukuran untuk pantulan lantai dan pijar; dibuat ulang saat ukuran kanvas berubah
    let kecil = null;
    function siapkanKecil() {
      const { width: l, height: t } = kanvas;
      if (kecil?.l === l && kecil.t === t) return kecil;
      if (kecil) { for (const b of [kecil.a, kecil.b]) { gl.deleteRenderbuffer(b.dalam); gl.deleteTexture(b.warna); gl.deleteFramebuffer(b); } gl.deleteTexture(kecil.penuh); }
      const [kl, kt] = [Math.max(1, l >> 2), Math.max(1, t >> 2)];
      const [a, b] = [0, 1].map(() => buatBingkai(buatGambar(2, kl, kt), null, kl, kt));
      kecil = { l, t, kl, kt, a, b, penuh: buatGambar(2, l, t) };
      return kecil;
    }
    function olahkan(cara, asal, tujuan, dx = 0, dy = 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, tujuan);
      gl.viewport(0, 0, tujuan ? kecil.kl : kecil.l, tujuan ? kecil.kt : kecil.t);
      gl.bindTexture(gl.TEXTURE_2D, asal);
      gl.uniform1f(uCara, cara); gl.uniform2f(uLangkah, dx, dy);
      if (tujuan) gl.disable(gl.BLEND); else gl.enable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES, layarPenuh, 3);
    }
    function mulaiOlah() { gl.useProgram(olah); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE2); }
    function selesaiOlah() { gl.useProgram(program); gl.enable(gl.DEPTH_TEST); }

    // Pijar: bagian paling terang menyebar ke sekitarnya seperti di lensa kamera
    function gambarPijar() {
      const { a, b, kl, kt, l, t, penuh } = siapkanKecil();
      mulaiOlah();
      gl.bindTexture(gl.TEXTURE_2D, penuh); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, l, t);
      olahkan(1, penuh, a, 1 / l, 1 / t);
      for (const j of [1, 2.4]) { olahkan(2, a.warna, b, j / kl, 0); olahkan(2, b.warna, a, 0, j / kt); }
      olahkan(4, a.warna, null);
      selesaiOlah();
    }

    // Blur gerak seperti kamera film: beberapa cuplikan dalam satu gambar dirata-rata. Sekaligus menghaluskan semua tepi.
    let rekam = null;
    // kotak: [kiri, bawah, lebar, tinggi] dalam piksel, hanya daerah itu yang dihitung. jumlah 0: menyiapkan tempatnya saja
    function rekamkan(jumlah, kotak, gambarSatu) {
      const { width: l, height: t } = kanvas;
      if (rekam?.l !== l || rekam.t !== t) {
        if (rekam) for (const b of [rekam.a, rekam.b]) { gl.deleteRenderbuffer(b.dalam); gl.deleteTexture(b.warna); gl.deleteFramebuffer(b); }
        const [a, b] = [0, 1].map(() => buatBingkai(buatGambar(2, l, t), null, l, t)); rekam = { l, t, a, b };
      }
      if (!jumlah) return;
      const { a, b } = rekam; gl.enable(gl.SCISSOR_TEST); gl.scissor(...kotak);
      const salin = (asal, tujuan, bobot) => {
        mulaiOlah(); gl.bindFramebuffer(gl.FRAMEBUFFER, tujuan); gl.bindTexture(gl.TEXTURE_2D, asal);
        gl.uniform1f(uCara, 5); gl.uniform2f(uLangkah, bobot, 0); gl.drawArrays(gl.TRIANGLES, layarPenuh, 3); selesaiOlah();
      };
      gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.viewport(0, 0, l, t); gl.clear(gl.COLOR_BUFFER_BIT);
      for (let i = 0; i < jumlah; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // Tiap cuplikan bergeser sepersekian piksel
        gambarSatu(i / jumlah, ((i * 0.5 + 0.25) % 1 - 0.5) * 2 / l, ((i * 0.3819 + 0.2) % 1 - 0.5) * 2 / t);
        gl.blendFunc(gl.ONE, gl.ONE); salin(a.warna, b, 1 / jumlah); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      salin(b.warna, null, 1); gl.disable(gl.SCISSOR_TEST);
    }

    // Program kedalaman disusun di belakang layar; sebelum siap, program utama yang dipakai
    const serentak = gl.getExtension('KHR_parallel_shader_compile'); let dalam = null; let tempat = null; // tempat: [fungsi, letak di program kedalaman, nilai terakhir]
    if (penyanggaUrut) {
      dalam = gl.createProgram(); [[gl.VERTEX_SHADER, VERTEKS], [gl.FRAGMENT_SHADER, 'void main() { gl_FragColor = vec4(1.); }']].forEach(([jenis, isi]) => { const s = gl.createShader(jenis); gl.shaderSource(s, isi); gl.compileShader(s); gl.attachShader(dalam, s); });
      for (const a of ['p', 'n', 'w', 'g', 'k', 'e', 'j']) gl.bindAttribLocation(dalam, gl.getAttribLocation(program, a), a);
      gl.linkProgram(dalam);
    }
    const LETAK = new Map([[uR, 'r'], [uS, 's'], [uO, 'o'], [uGerak, 'gerak[0]'], [uCerai, 'cerai[0]'], [uJatuh, 'jatuh'], [uSendi, 'sendi'], [uLepas, 'lepas'], [uTurun, 'turun'], [uLantai, 'lantai'], [uWaktu, 'waktu'], [uApi, 'api'], [uBayang, 'bayang']]);
    const nilai = new Map(); // nilai terakhir yang menentukan letak titik, untuk disalin ke program kedalaman
    for (const f of ['uniform1f', 'uniform2f', 'uniform4f', 'uniform2fv', 'uniform4fv', 'uniformMatrix3fv']) { const asli = gl[f].bind(gl); gl[f] = (u, ...v) => { if (LETAK.has(u)) nilai.set(u, [asli, v]); asli(u, ...v); }; }
    function dalamSiap() {
      if (tempat) return true; if (!dalam || (serentak && !gl.getProgramParameter(dalam, serentak.COMPLETION_STATUS_KHR))) return false;
      if (!gl.getProgramParameter(dalam, gl.LINK_STATUS)) { dalam = null; return false; }
      tempat = new Map([...LETAK].map(([u, n]) => [u, gl.getUniformLocation(dalam, n)])); return true;
    }
    /** Hanya kedalaman, memakai letak dan sikap yang sedang berlaku. Warnanya harus sudah dimatikan dengan colorMask. */
    function bayangkan(mulai, jumlah) {
      if (!dalamSiap()) { gl.uniform1f(uPilih, 2); gl.drawArrays(gl.TRIANGLES, mulai, jumlah); gl.uniform1f(uPilih, 0); return; }
      gl.useProgram(dalam); for (const [u, [f, v]] of nilai) if (tempat.get(u)) f(tempat.get(u), ...v);
      gl.drawElements(gl.TRIANGLES, jumlah, gl.UNSIGNED_INT, mulai * 4); gl.useProgram(program);
    }
    /** Benda padat: kedalamannya dulu, baru warnanya. Yang tertutup tidak ikut diwarnai, hasil gambarnya sama. */
    function padat(mulai, jumlah) {
      gl.colorMask(false, false, false, false); gl.polygonOffset(1.2, 3); bayangkan(mulai, jumlah);
      gl.colorMask(true, true, true, true); gl.polygonOffset(1, 1); gl.drawArrays(gl.TRIANGLES, mulai, jumlah);
    }

    return { gl, padat, bayangkan, isikan, uGerak, uJatuh, uKartu, uCerai, rekamkan, layarPenuh, bayangan, peta, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, uGaris, siapkanKecil, olahkan, mulaiOlah, selesaiOlah, gambarPijar };
  }

  function pasang(gambar) {
    const kanvas = document.createElement('canvas');
    const mesin = buatMesin(kanvas, () => ({ model: (model ??= buatModel()), cahaya: bacaCahaya }));
    if (!mesin) return;
    const { gl, padat, bayangkan, layarPenuh, bayangan, peta, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, uGaris, siapkanKecil, olahkan, mulaiOlah, selesaiOlah, gambarPijar } = mesin;
    kanvas.className = 'kapal kapal-3d';
    kanvas.setAttribute('aria-hidden', 'true');
    gambar.replaceWith(kanvas);
    // Kapal berputar selama tombol kirim sedang memproses
    const tombol = kanvas.closest('.gerbang')?.querySelector('[type="submit"]');
    // Kalau GPU melepas konteks, kembali ke gambar biasa
    kanvas.addEventListener('webglcontextlost', () => { mati = true; if (diRuang) keterangan.textContent = ''; kanvas.replaceWith(gambar); });

    // Kapal tergambar sebagai cetak biru dulu, lalu menjadi berwarna dari hidung ke ekor
    let batas = tenang.matches ? -9 : 9; let tunda = 1.1;
    const diRuang = Boolean(kanvas.closest('.ruang-kapal'));
    let tuju = BENTUK.semua; const kini9 = [...tuju]; const laju9 = tuju.map(() => 0); // bentuk sekarang dan kecepatannya
    let dekat = 1; let terbangSampai = 0; let semburan = 0; let terbangMulai = -1e9; let guling = 0; const geser = diRuang ? 0 : -1.7; let turun = geser; let tujuTurun = TURUN.semua;
    const lantai = diRuang ? -7.34 : -5.6; // letak cincin landasan, sama dengan di style.css // dekat: 1 saat kapal di atas landasan, 0 saat terbang
    let mati = false; let bingkai = 0; let lama = 0;
    let mutu = 1; let tajam = 1; const irama = buatIrama(); const mulaiBuka = performance.now(); // tajam: piksel kanvas per piksel halaman
    let putar = POSE.putar; let angguk = POSE.angguk; let laju = 0;
    let arahX = 0; let arahY = 0; // letak kursor di atas kapal, -1 sampai 1
    let pulang = false; // langsung kembali ke arah pandang semula, tanpa menunggu
    let tekan = null; const gerbang = kanvas.closest('.gerbang');
    const part = gerbang && penunjukPart(gerbang, (x, y) => bagianDi(x, y), () => mulai());
    let seret = null; let terakhir = performance.now();

    // Api tembus pandang: digambar terakhir, tertutup badan kapal tetapi tidak menutupi satu sama lain
    function gambarApi(kuat) {
      if (semburan < 0.05) return;
      gl.uniform1f(uApi, semburan); gl.uniform1f(uKuat, kuat * Math.min(1, semburan));
      gl.uniform1f(uWaktu, tenang.matches ? 0 : lama / 1000 % 600);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, (model.bidang.length + model.garis.length) / DATA, model.api.length / DATA);
      gl.depthMask(true);
    }

    function gambarBayangan() {
      if (!bayangan) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); // tidak boleh dibaca selama ditulisi
      gl.bindFramebuffer(gl.FRAMEBUFFER, bayangan); gl.viewport(0, 0, 1024, 1024);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
      gl.uniform1f(uBayang, 1); gl.uniform1f(uLantai, 0);
      bayangkan(0, model.bidang.length / DATA);
      gl.uniform1f(uBayang, 0);
      gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, peta);
    }

    // Pantulan lantai: digambar kecil, dikaburkan, lalu ditempel
    function gambarPantulan(skala) {
      const { a, b, kl, kt } = siapkanKecil();
      gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.viewport(0, 0, kl, kt);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uLantai, lantai / kini9[8]); gl.uniform1f(uKuat, dekat);
      gl.drawArrays(gl.TRIANGLES, 0, model.bidang.length / DATA);
      gambarApi(dekat);
      mulaiOlah();
      const satuan = skala / kanvas.height / 2; // satu satuan kapal dalam bagian tinggi layar
      gl.uniform2f(uGaris, 0.5 + lantai / kini9[8] * satuan, 1 / (3.6 * satuan));
      olahkan(2, a.warna, b, 1 / kl, 0); olahkan(2, b.warna, a, 0, 1 / kt);
      gl.uniform2f(uGaris, 0, 0);
      olahkan(3, a.warna, null);
      selesaiOlah();
    }

    /* Bagian kapal di bawah titik layar: kapal digambar ke satu piksel tersembunyi, warnanya nomor bagian.
       Dipanggil setelah gambarkan(), supaya bentuk dan arahnya sama dengan yang terlihat. */
    let piksel = null;
    function bagianDi(x, y) {
      const k = kanvas.getBoundingClientRect(); const { width: l, height: t } = kanvas;
      if (!piksel) {
        piksel = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, piksel);
        const [warna, dalam] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
        gl.bindRenderbuffer(gl.RENDERBUFFER, warna); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA4, 1, 1);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, warna);
        gl.bindRenderbuffer(gl.RENDERBUFFER, dalam); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1, 1);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dalam);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, piksel);
      gl.viewport(-Math.floor((x - k.left) / k.width * l), -Math.floor((k.bottom - y) / k.height * t), l, t);
      gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(uPilih, 1);
      gl.drawArrays(gl.TRIANGLES, 0, model.bidang.length / DATA);
      const w = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, w);
      gl.uniform1f(uPilih, 0); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return w[3] ? [Math.round(w[0] / 255 * 8), Math.round(w[1] / 255 * 8)] : null; // [arah modul, ruas]
    }

    /* Cetak biru satu bagian untuk layar di kolom kiri. Digambar di kanvas kapal sebelum kapalnya,
       lalu disalin, supaya tidak perlu konteks WebGL kedua. */
    function gambarPart(kini) {
      const bagian = part?.dipilih(); const layar = part?.layar;
      if (!bagian || !layar.clientWidth) return;
      const r = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
      const l = Math.min(kanvas.width, Math.round(layar.clientWidth * r)); const t = Math.min(kanvas.height, Math.round(layar.clientHeight * r));
      if (layar.width !== l || layar.height !== t) { layar.width = l; layar.height = t; }
      const { pusat, tinggi, lebar } = ukuranPart(bagian);
      // Kemiringan yang membuat bagian tampak paling besar di layar itu
      let miring = 0; let skala = 0;
      for (let m = 0.5; m < 1.15; m += 0.05) {
        const s = Math.min(l / (tinggi * Math.sin(m) + lebar * Math.cos(m)), t / (tinggi * Math.cos(m) + lebar * Math.sin(m))) * 0.88;
        if (s > skala) { skala = s; miring = m; }
      }
      const p = 0.5 - bagian[0] * Math.PI / 4 + (tenang.matches ? 0 : kini / 2600); const q = 0.22;
      const [a, b, c, d, e, f] = [Math.cos(p), Math.sin(p), Math.cos(q), Math.sin(q), Math.cos(miring), Math.sin(miring)];
      const kolom = [[a, d * b, -c * b], [0, c, d], [b, -d * a, c * a]].map(([x, y, z]) => [x * e - y * f, x * f + y * e, z]);
      const [x, y, z] = [0, 1, 2].map((i) => kolom[0][i] * pusat[0] + kolom[1][i] * pusat[1] + kolom[2][i] * pusat[2]);
      const jauh = 1 - z / 34;
      gl.viewport(0, kanvas.height - t, l, t);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(uR, false, kolom.flat()); gl.uniform2f(uS, 2 * skala / l, 2 * skala / t);
      gl.uniform2f(uSaja, bagian[0], bagian[1]); gl.uniform2f(uSorot, -9, -9);
      gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uTurun, 0);
      gl.uniform1f(uLantai, 0); gl.uniform1f(uKuat, 1); gl.uniform1f(uB, 99);
      const ox = -2 * x * skala / l / jauh; const oy = -2 * y * skala / t / jauh;
      gl.uniform2f(uO, ox, oy);
      gl.drawArrays(gl.TRIANGLES, 0, model.bidang.length / DATA);
      gl.drawArrays(gl.LINES, model.bidang.length / DATA, model.garis.length / DATA);
      gl.uniform2f(uSaja, -9, -9);
      const kertas = layar.getContext('2d');
      kertas.clearRect(0, 0, l, t);
      kertas.drawImage(kanvas, 0, 0, l, t, 0, 0, l, t);
    }

    function gambarkan() {
      const [a, b, c, d] = [Math.cos(putar), Math.sin(putar), Math.cos(angguk), Math.sin(angguk)];
      const [e, f] = [Math.cos(guling), Math.sin(guling)];
      gl.uniformMatrix3fv(uR, false, [[a, d * b, -c * b], [0, c, d], [b, -d * a, c * a]].flatMap(([x, y, z]) => [x * e + y * f, y * e - x * f, z]));
      const { width: l, height: t } = kanvas;
      const skala = (diRuang ? Math.min(t, l) / 24.3 : Math.min(t / 19.5, kanvas.parentElement.clientWidth / kanvas.clientWidth * l / 17)) * 2 * kini9[8];
      gl.uniform2f(uS, skala / l, skala / t);
      gl.uniform2f(uO, 0, 0); gl.uniform1f(uMerah, dekat); gl.uniform1f(uTurun, turun);
      gl.uniform2fv(uSorot, part?.sorot() || [-9, -9]);
      gl.uniform1f(uB, batas);
      gl.uniform4f(uSendi, kini9[0], kini9[1], kini9[2], kini9[3]); gl.uniform2f(uLepas, kini9[4], kini9[5]);
      gl.uniform1f(uApi, semburan); gl.uniform1f(uWaktu, tenang.matches ? 0 : lama / 1000 % 600);
      gambarBayangan();
      gl.viewport(0, 0, l, t);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (dekat > 0.01) gambarPantulan(skala);
      gl.viewport(0, 0, l, t);
      gl.uniform1f(uLantai, 0); gl.uniform1f(uKuat, 1);
      padat(0, model.bidang.length / DATA);
      // Garis WebGL selalu 1 piksel; digambar dua kali bergeser supaya setebal garis cetak biru
      for (const x of batas > -9 ? [0, 1.1] : [0]) {
        gl.uniform2f(uO, x / l, x / t);
        gl.drawArrays(gl.LINES, model.bidang.length / DATA, model.garis.length / DATA);
      }
      gl.uniform2f(uO, 0, 0);
      gambarApi(1);
      gambarPijar();
    }

    function langkah(kini) {
      bingkai = 0;
      if (mati || !kanvas.clientWidth) return;
      if (irama.tunda(kini, kini - lama, !seret && !laju && batas <= -9 && kini > terbangSampai && !tombol?.disabled)) { mulai(); return; }
      if (kini - mulaiBuka > 2500) { const rata = irama.berat(kini - lama); if (rata) { mutu = turunkan(mutu, tajam, rata); sesuaikan(); } } // saat halaman baru dibuka memang tersendat
      const dt = Math.min(0.05, (kini - lama) / 1000); lama = kini;
      const diam = (kini - terakhir) / 1000;
      if (tunda > 0) tunda -= dt; else if (batas > -9) batas -= dt * 9;
      let bergerak = true;
      // Saat terbang ke panel kapal berguling mendatar, lalu tegak lagi sebelum mendarat
      const jalan = (kini - terbangMulai) / LAMA; guling = jalan < 1 ? belok * (landai((jalan - 0.08) / 0.25) - landai((jalan - 0.60) / 0.27)) : 0; // nol selama masih menunggu
      // Tiap sendi bergerak seperti pegas; urutannya sedikit berbeda supaya terasa mekanis
      let berubah = pegas(kini9, laju9, tuju, dt);
      // Mesin menyala setelah kapal selesai tergambar, dan menyembur panjang saat terbang.
      // Setelah 5 menit tanpa gerakan tinggal nyala kecil, supaya baterai tidak terkuras.
      const istirahat = tenang.matches || diam > 300;
      const tujuApi = batas > -6 ? 0 : kini < terbangSampai ? 7.5 : tombol?.disabled ? 7 : diam > 300 ? 1 : diRuang ? 4.6 : 3.8;
      semburan += (tujuApi - semburan) * (1 - Math.exp(-6 * dt));
      if (Math.abs(tujuApi - semburan) > 0.01 || !istirahat) berubah = true;
      {
        const sasaran = kini < terbangSampai ? 0 : 1;
        dekat += (sasaran - dekat) * (1 - Math.exp(-(sasaran ? 9 : 22) * dt));
        const t = tujuTurun * sasaran + geser; turun += (t - turun) * (1 - Math.exp(-6 * dt));
        if (Math.abs(t - turun) > 0.004) berubah = true;
        if (Math.abs(sasaran - dekat) > 0.004 || !sasaran) berubah = true; else dekat = sasaran;
      }
      if (!seret) {
        putar += laju * dt;
        if (tombol?.disabled && !tenang.matches) { laju += (5 - laju) * Math.min(1, dt * 4); terakhir = kini; }
        else laju *= Math.exp(-2.2 * dt);
        if (Math.abs(laju) < 0.05) {
          laju = 0;
          // Ayunan pelan, berhenti sendiri setelah 40 detik tanpa gerakan
          const ayun = tenang.matches ? 0 : Math.max(0, 1 - Math.max(0, diam - 30) / 10);
          const tujuan = kini9[6] + arahX * 0.75 + Math.sin(kini / 1900) * 0.13 * ayun;
          const tujuanAngguk = kini9[7] + arahY * 0.45 + Math.cos(kini / 2600) * 0.05 * ayun;
          // Setelah diputar, tunggu sebentar lalu kembali lewat jalan terdekat
          if (diam > 4 || arahX || arahY || pulang) {
            putar -= Math.round((putar - tujuan) / (2 * Math.PI)) * 2 * Math.PI;
            const k = 1 - Math.exp(-3.5 * dt);
            putar += (tujuan - putar) * k; angguk += (tujuanAngguk - angguk) * k;
            bergerak = berubah || ayun > 0 || batas > -9 || Math.abs(tujuan - putar) + Math.abs(tujuanAngguk - angguk) > 0.001;
          }
        }
      }
      gambarPart(kini);
      gambarkan();
      if (!seret) part?.periksa(kini);
      if (bergerak) mulai();
    }
    function mulai() { if (!bingkai && !mati) bingkai = requestAnimationFrame(langkah); }

    kanvas.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      seret = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      tekan = seret; part?.tunjuk(null);
      laju = 0; arahX = arahY = 0; pulang = false;
      kanvas.setPointerCapture(e.pointerId);
      kanvas.classList.add('diseret');
      mulai();
    });
    kanvas.addEventListener('pointermove', (e) => {
      terakhir = performance.now();
      if (seret) {
        const dx = (e.clientX - seret.x) * 0.011;
        putar += dx;
        angguk = Math.max(-1.5, Math.min(1.5, angguk + (e.clientY - seret.y) * 0.009));
        laju = tenang.matches ? 0 : Math.max(-9, Math.min(9, dx * 1000 / Math.max(8, e.timeStamp - seret.t)));
        seret = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      } else if (e.pointerType === 'mouse' && !tenang.matches && !laju) {
        const k = kanvas.getBoundingClientRect();
        part?.tunjuk({ x: e.clientX, y: e.clientY });
        arahX = (e.clientX - k.left) / k.width * 2 - 1;
        arahY = (e.clientY - k.top) / k.height * 2 - 1;
      }
      mulai();
    });
    const lepas = (e) => {
      if (!seret) return;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - tekan.x, e.clientY - tekan.y) < 7) { laju = 0; gambarkan(); part?.klik(e.clientX, e.clientY); }
      if (e.timeStamp - seret.t > 80) laju = 0;
      seret = null; terakhir = performance.now();
      kanvas.classList.remove('diseret');
      mulai();
    };
    kanvas.addEventListener('pointerup', lepas);
    kanvas.addEventListener('pointercancel', lepas);
    kanvas.addEventListener('pointerleave', () => { arahX = arahY = 0; part?.tunjuk(null); mulai(); });

    const keterangan = diRuang ? document.querySelector('.ruang-kapal .mode') : kanvas.closest('.gerbang')?.querySelector('.wujud-nama');
    if (diRuang) keterangan.textContent = NAMA.semua;
    const gantiWujud = (detail) => {
      tuju = BENTUK[detail.menu] || BENTUK.semua; tujuTurun = TURUN[detail.menu] ?? TURUN.semua;
      terakhir = performance.now(); pulang = true;
      if (tenang.matches || detail.diam) { tuju.forEach((v, i) => { kini9[i] = v; laju9[i] = 0; }); putar = tuju[6]; angguk = tuju[7]; laju = 0; turun = tujuTurun; dekat = 1; terbangSampai = 0; terbangMulai = -1e9; }
      else { laju = 9 * (laju9[0] >= 0 ? 1 : -1); if (diRuang) { terbangMulai = performance.now() + JEDA; terbangSampai = terbangMulai + LAMA * 0.93; } }
      if (keterangan) keterangan.textContent = NAMA[detail.menu] || NAMA.semua;
      mulai();
    };
    if (diRuang) document.addEventListener('veronica:menu', ({ detail }) => gantiWujud(detail));
    // Halaman masuk: tombol segi enam memilih wujud kapal
    const pilihan = kanvas.closest('.gerbang')?.querySelector('.wujud');
    if (pilihan) {
      const tombolWujud = pilihan.querySelectorAll('button');
      pilihan.hidden = false;
      for (const b of tombolWujud) b.addEventListener('click', () => {
        for (const x of tombolWujud) x.setAttribute('aria-pressed', x === b);
        gantiWujud({ menu: b.dataset.wujud });
        suara('wujud');
      });
    }
    // Setelah berhasil masuk, kapal turun dari atas dan mendarat di landasan
    if (diRuang) new MutationObserver(() => {
      if (document.getElementById('bilah').hidden || tenang.matches || !kanvas.clientWidth) return;
      batas = -9; tunda = 0; dekat = 0; turun = 0; terbangSampai = performance.now() + 1050; terakhir = performance.now();
      mendarat(kanvas);
      mulai();
    }).observe(document.getElementById('bilah'), { attributeFilter: ['hidden'] });
    document.addEventListener('pointerdown', () => { terakhir = performance.now(); mulai(); });
    if (tombol) new MutationObserver(mulai).observe(tombol, { attributeFilter: ['disabled'] });
    // Juga terpanggil saat halaman ditampilkan atau disembunyikan
    function sesuaikan() {
      // Kanvas besar digambar sedikit lebih kasar supaya tetap lancar
      const r = Math.min(2, Math.max(1.5, devicePixelRatio || 1), Math.max(1, Math.sqrt(1.9e6 / (kanvas.clientWidth * kanvas.clientHeight || 1)))) * mutu; tajam = r;
      const l = Math.round(kanvas.clientWidth * r); const t = Math.round(kanvas.clientHeight * r);
      if (!l || !t) return false;
      if (kanvas.width !== l || kanvas.height !== t) { kanvas.width = l; kanvas.height = t; }
      return true;
    }
    new ResizeObserver(() => {
      if (!sesuaikan()) return;
      lama = terakhir = performance.now();
      gambarkan(); mulai();
    }).observe(kanvas);
  }

  /* ---- Pertunjukan saat menu diklik: VERONICA terbang ke panel, berubah bentuk, membuka isinya, lalu kembali ---- */
  let gerak = [];
  const denyut = (delay) => document.querySelector('.ruang-kapal .denyut i').animate([
    { opacity: 0.9, transform: 'scale(.35)' }, { opacity: 0, transform: 'scale(1.25)' },
  ], { duration: 700, delay, easing: 'cubic-bezier(.2, .6, .3, 1)' });
  function mendarat(kapal) {
    suara('mendarat');
    for (const a of gerak) a.cancel();
    gerak = [kapal.animate([
      { transform: 'translateY(-110vh) scale(1.25)', easing: 'cubic-bezier(.15, .7, .25, 1)' }, { transform: 'none' },
    ], { duration: 1200 }), denyut(1050)];
  }
  document.addEventListener('veronica:menu', ({ detail }) => {
    for (const a of gerak) a.cancel();
    gerak = [];
    const kapal = document.querySelector('.ruang-kapal .kapal');
    const panel = document.querySelector('.bidang');
    if (detail.diam || tenang.matches || !kapal.clientWidth) return;
    suara('terbang'); suara('wujud');
    const a = kapal.getBoundingClientRect(); const b = panel.getBoundingClientRect();
    const bawah = Math.min(b.bottom, innerHeight); // panel bisa lebih panjang daripada layar
    // Kapal berhenti tepat di tepi panel: di sebelah kirinya, atau di atasnya di layar sempit
    const samping = b.left + b.width / 2 > a.left + a.width * 0.75; belok = samping ? Math.PI / 2 : Math.PI;
    const x = samping ? b.left - a.width * 0.24 - a.left - a.width / 2 : b.left + b.width / 2 - a.left - a.width / 2;
    const y = (samping ? (Math.max(b.top, 0) + bawah) / 2 : b.top - a.height * 0.20) - a.top - a.height / 2;
    const di = (px, py, s) => `translate(${px}px, ${py}px) scale(${s})`;
    gerak.push(kapal.animate([
      { transform: di(0, 0, 1), easing: 'cubic-bezier(.45, 0, .55, 1)' },
      { transform: di(x * 0.35 - 14, y * 0.4 - a.height * 0.10, 0.72), offset: 0.18, easing: 'cubic-bezier(.45, 0, .3, 1)' },
      { transform: di(x, y, 0.98), offset: 0.37, easing: 'ease-in-out' },
      { transform: di(x - (samping ? 10 : 0), y - (samping ? 0 : 6), 0.96), offset: 0.60, easing: 'cubic-bezier(.45, 0, .55, 1)' },
      { transform: di(x * 0.4, y * 0.4 - a.height * 0.12, 0.76), offset: 0.80, easing: 'cubic-bezier(.4, 0, .25, 1)' },
      { transform: di(0, 0, 1) },
    ], { duration: LAMA, delay: JEDA }));
    // Landasan meredup saat ditinggal, lalu menyala lagi saat kapal mendarat
    gerak.push(document.querySelector('.ruang-kapal .landasan img').animate([
      { opacity: 1 }, { opacity: 0.5, offset: 0.2 }, { opacity: 0.5, offset: 0.86 }, { opacity: 1 },
    ], { duration: LAMA, delay: JEDA }));
    for (const delay of [JEDA, JEDA + LAMA * 0.93]) {
      gerak.push(denyut(delay));
    }
    // Panel tergulung ke arah kapal, lalu terbentang lagi dari kapal
    const gulung = samping ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)';
    gerak.push(panel.animate([
      { clipPath: 'inset(0)', easing: 'cubic-bezier(.5, 0, .8, .5)' },
      { clipPath: gulung, offset: 0.2 }, { clipPath: gulung, offset: 0.55, easing: 'cubic-bezier(.22, .72, .25, 1)' },
      { clipPath: 'inset(0)' },
    ], { duration: 1300, delay: JEDA }));
    // Baris muncul berurutan. Isi baru disembunyikan dulu selama panel menutup.
    [...panel.querySelectorAll('.status, .item')].slice(0, 14).forEach((e, i) => {
      gerak.push(e.animate([{ opacity: 0, transform: 'translateX(-28px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: 900 + JEDA + i * 45, fill: 'backwards', easing: 'ease-out' }));
    });
  });

  for (const g of document.querySelectorAll('img.kapal')) pasang(g);
  // Dipakai bersama oleh galeri.js dan beranda.js
  return { DATA, BENTUK, NAMA, TURUN, pegas, BAGIAN, buatModel, buatMesin, bacaCahaya, buatIrama, turunkan, modelUtama: () => (model ??= buatModel()), suara };
})();
