/* Rancangan delapan robot di menu Portfolio. Robot 1 adalah VERONICA sendiri (kapal3d.js).
   Satuan meter: y ke hidung, z ke depan, x ke kanan. Semua berdiri tegak dengan api di bawah.
   Setelah mengubah bentuk di sini, jalankan: node alat/panggang-cahaya.js */
'use strict';
const ROBOT = (() => {
  const MERAH = [0.44, 0.012, 0.028]; const MARUN = [0.25, 0.010, 0.020];
  const PERAK = [0.42, 0.44, 0.49]; const PUTIH = [0.68, 0.70, 0.75]; const ABU = [0.20, 0.21, 0.25];
  const GELAP = [0.06, 0.066, 0.088]; const HITAM = [0.022, 0.024, 0.032];
  const ZAITUN = [0.27, 0.25, 0.10]; const LUMUT = [0.16, 0.17, 0.07]; const JINGGA = [0.80, 0.22, 0.02];
  const NILA = [0.02, 0.055, 0.30]; const EMAS = [0.72, 0.42, 0.06]; const TOSKA = [0.01, 0.24, 0.27];
  const TEMBAGA = [0.62, 0.24, 0.08]; const KUNING = [0.85, 0.52, 0.02];
  const BIRU = [0.25, 0.62, 1]; const PIJAR = [0.8, 0.95, 1]; const LAMPU = [1, 0.30, 0.10];
  const PI = Math.PI;

  /** Alat tambahan di atas alat dasar kapal3d.js. */
  function perlengkap(d) {
    const satu = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const putar = (sumbu, a) => { const c = Math.cos(a); const s = Math.sin(a); return sumbu === 'x' ? [[1, 0, 0], [0, c, s], [0, -s, c]] : sumbu === 'y' ? [[c, 0, -s], [0, 1, 0], [s, 0, c]] : [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
    const di = (x, y, z, isi) => d.pada(satu, [x, y, z], isi);
    const miring = (sumbu, a, isi) => d.pada(putar(sumbu, a), [0, 0, 0], isi);
    const kembar = (isi) => { isi(1); d.pada([[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0], () => isi(-1)); };
    const keliling = (n, isi, mulai = 0) => { for (let i = 0; i < n; i++) miring('y', mulai + i / n * 2 * PI, () => isi(i)); };

    /** Badan bersudut potong sepanjang y. cincin: [y, setengah lebar, setengah tebal, geser x, geser z] */
    function badan(cincin, warna, potong = 0.3) {
      const { depan, samping = depan, belakang = samping, sudut = samping } = Array.isArray(warna) ? { depan: warna } : warna;
      d.kulit(cincin.map(([y, w, t, x = 0, z = 0]) => {
        const b = Math.min(w, t) * potong;
        return [[w - b, t], [w, t - b], [w, b - t], [w - b, -t], [b - w, -t], [-w, b - t], [-w, t - b], [b - w, t]].map(([px, pz]) => [x + px, y, z + pz]);
      }), [sudut, samping, sudut, belakang, sudut, samping, sudut, depan], { rusuk: 0.5, sabuk: 0.4 });
    }
    /** Pelat bertepi miring di permukaan z, menghadap depan. */
    const pelat = (x0, y0, x1, y1, z, h, warna) => {
      const e = Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 0.12 + 0.01; const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)];
      const c = (k, q) => [[a + k, y0 + k, q], [b - k, y0 + k, q], [b - k, y1 - k, q], [a + k, y1 - k, q]];
      d.kulit([c(0, z - 0.04), c(0, z + h * 0.6), c(e, z + h)], warna, { rusuk: 0.4, sabuk: 0.4 });
    };
    /** Bidang datar bertepi tajam: sayap dan sirip. titik: [x, y] melingkar */
    const lempeng = (titik, tebal, warna, z = 0, ujung = 0.94) => {
      const t = [0, 1].map((k) => titik.reduce((s, p) => s + p[k], 0) / titik.length);
      const c = (f, q) => titik.map(([x, y]) => [t[0] + (x - t[0]) * f, t[1] + (y - t[1]) * f, q]);
      d.kulit([c(ujung, z - tebal), c(1, z - tebal * 0.25), c(1, z + tebal * 0.25), c(ujung, z + tebal)], warna, { rusuk: 0.4, sabuk: 0.4 });
    };
    const bola = (r, warna, { gepeng = 1, dari = 0, sampai = PI, n = 24, m = 12, nyala = 0 } = {}) => {
      d.tabung(Array.from({ length: m + 1 }, (_, i) => { const a = dari + (sampai - dari) * i / m; return [Math.cos(a) * r * gepeng, Math.max(Math.sin(a) * r, 0.01)]; }), n, warna, { halus: null, rusuk: 0, sabuk: 0, nyala });
    };
    /** Gelang mendatar mengelilingi y. */
    const gelang = (R, w, h, warna, { n = 48, nyala = 0, y = 0 } = {}) => {
      const e = Math.min(w, h) * 0.35; const p = [[-w, h - e], [e - w, h], [w - e, h], [w, h - e], [w, e - h], [w - e, -h], [e - w, -h], [-w, e - h]];
      for (let i = 0; i < n; i++) {
        const c = [i, i + 1].map((k) => { const a = k / n * 2 * PI; return p.map(([r, v]) => [Math.cos(a) * (R + r), y + v, Math.sin(a) * (R + r)]); });
        p.forEach((_, k) => { const j = (k + 1) % p.length; d.segitiga(c[0][k], c[1][k], c[0][j], warna, nyala); d.segitiga(c[1][k], c[1][j], c[0][j], warna, nyala); });
      }
    };
    /** Batang bulat dari a ke b. */
    const batang = (a, b, r, warna, r2 = r, n = 12) => {
      const v = b.map((x, i) => x - a[i]); const l = Math.hypot(...v); const y = v.map((x) => x / l);
      const q = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let x = [q[1] * y[2] - q[2] * y[1], q[2] * y[0] - q[0] * y[2], q[0] * y[1] - q[1] * y[0]]; const m = Math.hypot(...x); x = x.map((k) => k / m);
      const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      d.pada([x, y, z], a, () => d.tabung([[0, r], [l, r2]], n, warna, { rusuk: 0.2, sabuk: 0.6 }));
    };
    const sendi = (x, y, z, r, warna = ABU) => di(x, y, z, () => bola(r, warna, { n: 12, m: 6 }));
    /** Api: dua lapis kerucut, sama dengan milik VERONICA. */
    const api = (r = 1) => {
      const n = 14; const m = 12;
      for (const lapisan of [0, 1]) for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) {
        const t = (j, u) => { const s = j / n * 2 * PI; d.titikApi([0, 0, 0], [Math.cos(s) * r, 0, Math.sin(s) * r], u / m, lapisan); };
        t(i, k); t(i + 1, k); t(i, k + 1); t(i + 1, k); t(i + 1, k + 1); t(i, k + 1);
      }
    };
    /** Knalpot menghadap bawah, mulutnya di titik asal. */
    const knalpot = (r = 0.6, warna = ABU) => {
      d.tabung([[1.5, r * 0.75], [1.1, r * 1.12], [0.75, r * 1.12]], 20, PERAK, { rusuk: 0.15, sabuk: 0.6 });
      d.tabung([[0.75, r * 0.9], [0.62, r * 0.9]], 20, GELAP, { rusuk: 0, sabuk: 0.5 });
      d.tabung([[0.62, r * 0.86], [0.35, r * 1.1], [0, r * 0.95]], 20, warna, { rusuk: 0.15, sabuk: 0.7 });
      d.tabung([[0.01, r * 0.8], [-0.04, r * 0.74]], 20, BIRU, { rusuk: 0, sabuk: 0, nyala: 1 });
      di(0, 0, 0, () => api(r / 0.5));
    };
    /** Kisi pelat kecil acak, supaya permukaan terlihat seperti mesin. */
    const mesin = (x0, y0, x1, y1, z, kol, bar, warna = [ABU, PERAK, GELAP, ABU]) => {
      const w = (x1 - x0) / kol; const h = (y1 - y0) / bar;
      for (let i = 0; i < kol; i++) for (let k = 0; k < bar; k++) {
        if (d.acak() < 0.12) continue;
        pelat(x0 + i * w + w * 0.08, y0 + k * h + h * 0.08, x0 + (i + 0.6 + d.acak() * 0.34) * w, y0 + (k + 0.6 + d.acak() * 0.34) * h, z, 0.04 + d.acak() * 0.12, warna[Math.floor(d.acak() * warna.length)]);
      }
    };
    return { ...d, di, miring, kembar, keliling, badan, pelat, lempeng, bola, gelang, batang, sendi, api, knalpot, mesin };
  }

  /* ---- 2. RAMPART: kapal angkut berat tiga lambung ---- */
  function rampart(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, gelang, tabung, bola } = a;
    badan([[-4.7, 1.0, 0.75], [-4.2, 1.45, 1.05], [2.2, 1.45, 1.05], [4.2, 1.25, 0.95], [5.7, 0.95, 0.7], [6.0, 0.7, 0.5]], { depan: MARUN, samping: ABU, belakang: GELAP, sudut: MERAH }, 0.35);
    for (let i = 0; i < 6; i++) pelat(-0.85, -3.9 + i * 1.02, 0.85, -3.0 + i * 1.02, 1.05, 0.07 + (i % 2) * 0.06, i % 2 ? MERAH : MARUN);
    for (const x of [-0.98, 0.98]) for (let i = 0; i < 9; i++) pelat(x - 0.07, -3.8 + i * 0.66, x + 0.07, -3.45 + i * 0.66, 1.02, 0.1, PERAK);
    pelat(-0.7, 2.5, 0.7, 4.0, 0.98, 0.14, PUTIH); pelat(-0.5, 2.7, 0.5, 3.8, 1.08, 0.1, GELAP);
    di(0, 0.4, 1.12, () => miring('x', PI / 2, () => { gelang(0.52, 0.12, 0.1, PERAK, { n: 24 }); tabung([[0, 0.4], [0.06, 0.4]], 20, GELAP, { rusuk: 0 }); }));
    di(0, 4.35, 0.62, () => { bola(0.55, HITAM, { gepeng: 1.5 }); for (const x of [-0.3, 0.3]) pelat(x - 0.09, -0.3, x + 0.09, 0.35, 0.42, 0.08, BIRU); });
    // Penghubung bulat ke lambung samping
    for (const y of [-2.2, 1.5]) { batang([-3.4, y, -0.1], [3.4, y, -0.1], 0.62, GELAP); for (const x of [-1.9, -1.65, 1.65, 1.9]) batang([x - 0.07, y, -0.1], [x + 0.07, y, -0.1], 0.74, PERAK); }
    kembar(() => {
      badan([[-4.6, 0.62, 0.7, 3.25], [-4.1, 0.98, 1.0, 3.3], [2.4, 0.98, 1.0, 3.3], [4.0, 0.78, 0.8, 3.15], [4.7, 0.42, 0.45, 3.0]], { depan: PUTIH, samping: PERAK, belakang: ABU, sudut: PUTIH }, 0.38);
      for (let i = 0; i < 5; i++) pelat(2.78, -3.7 + i * 1.22, 3.82, -2.6 + i * 1.22, 1.0, 0.1, i === 2 ? GELAP : MERAH);
      pelat(3.0, 2.55, 3.6, 3.7, 0.86, 0.1, MARUN);
      di(4.28, 0, 0, () => miring('y', PI / 2, () => { mesin(-0.55, -3.8, 0.55, 2.2, 0, 3, 12); }));
      di(2.32, 0, 0, () => miring('y', -PI / 2, () => mesin(-0.5, -1.4, 0.5, 0.9, 0, 3, 5)));
      // Kapal bantu menempel di antara lambung
      badan([[-1.2, 0.16, 0.2, 2.0, 0.75], [-0.4, 0.3, 0.32, 2.0, 0.75], [0.7, 0.26, 0.26, 2.0, 0.75], [1.25, 0.08, 0.1, 2.0, 0.75]], PERAK);
      di(3.3, -5.9, 0, () => knalpot(0.62));
      di(0.62, -5.9, 0, () => knalpot(0.46));
      batang([3.5, 4.2, 0.2], [3.9, 6.0, 0.4], 0.035, PERAK, 0.015, 6);
    });
  }

  /* ---- 3. BASTION: kapal tempur lebar dengan meriam kembar ---- */
  function bastion(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, gelang, tabung, bola, lempeng } = a;
    badan([[-4.4, 0.9, 0.8], [-3.6, 1.4, 1.2], [0.5, 1.6, 1.3], [2.6, 1.9, 1.2], [3.6, 1.5, 0.95], [4.3, 0.9, 0.6]], { depan: LUMUT, samping: ZAITUN, belakang: GELAP, sudut: ZAITUN }, 0.4);
    for (let i = 0; i < 7; i++) for (const x of [-0.95, -0.32, 0.32, 0.95]) pelat(x - 0.28, -3.2 + i * 0.55, x + 0.28, -2.75 + i * 0.55, 1.22, 0.12, i % 3 === 1 ? PERAK : ABU);
    di(0, 1.4, 1.28, () => miring('x', PI / 2, () => { gelang(0.72, 0.13, 0.12, TEMBAGA, { n: 28 }); bola(0.45, GELAP, { gepeng: 0.6 }); gelang(0.3, 0.05, 0.3, BIRU, { n: 20, nyala: 1 }); }));
    pelat(-1.2, 2.45, 1.2, 3.35, 1.0, 0.16, ZAITUN); for (const x of [-0.8, -0.27, 0.27, 0.8]) pelat(x - 0.2, 2.62, x + 0.2, 3.1, 1.14, 0.06, [0.55, 0.85, 1]);
    pelat(-0.16, -4.0, 0.16, -3.3, 1.02, 0.5, KUNING);
    kembar(() => {
      // Bahu dan lengan
      badan([[0.6, 0.9, 0.7, 2.3], [1.2, 1.1, 0.95, 2.4], [2.5, 1.0, 0.85, 2.4], [2.9, 0.6, 0.5, 2.3]], { depan: ZAITUN, samping: LUMUT, belakang: GELAP }, 0.35);
      mesin(1.6, 0.9, 3.2, 2.5, 0.92, 4, 4, [ABU, PERAK, TEMBAGA, GELAP]);
      for (const z of [-0.35, 0.35]) batang([3.1, 1.7, z], [5.4, 1.2, z], 0.17, PERAK);
      batang([3.3, 2.2, 0], [5.2, 2.0, 0], 0.1, TEMBAGA);
      // Dudukan meriam kembar
      badan([[-1.4, 0.5, 0.65, 5.4], [-0.9, 0.72, 0.9, 5.4], [2.0, 0.72, 0.9, 5.4], [2.6, 0.5, 0.6, 5.4]], { depan: LUMUT, samping: ZAITUN, belakang: GELAP }, 0.35);
      mesin(4.95, -0.7, 5.85, 1.9, 0.9, 3, 6);
      for (const x of [5.12, 5.68]) for (const z of [-0.35, 0.4]) { batang([x, 2.4, z], [x, 5.6, z], 0.15, ABU, 0.12); batang([x, 5.3, z], [x, 6.0, z], 0.21, GELAP); batang([x, 3.4, z], [x, 3.7, z], 0.22, TEMBAGA); }
      // Turbin bulat
      di(2.9, -2.1, 0.1, () => {
        tabung([[-1.4, 0.95], [-1.1, 1.18], [1.1, 1.18], [1.5, 0.95]], 26, ZAITUN, { rusuk: 0.1, sabuk: 0.7 });
        for (const y of [-0.8, 0, 0.8]) gelang(1.2, 0.07, 0.1, y ? ABU : TEMBAGA, { n: 30, y });
        tabung([[1.45, 0.8], [1.62, 0.7]], 24, HITAM, { rusuk: 0 }); bola(0.32, TEMBAGA, { n: 14, m: 7, gepeng: 5.6, sampai: PI / 2 });
        di(0, -2.9, 0, () => knalpot(0.8));
      });
      batang([1.3, -2.0, 0.2], [2.0, -2.0, 0.2], 0.4, GELAP);
      di(5.4, -2.9, 0, () => knalpot(0.42));
      lempeng([[1.4, -3.4], [2.1, -4.2], [2.0, -5.4], [1.3, -4.6]], 0.14, LUMUT, -0.7);
    });
  }

  /* ---- 4. NOVA: penjelajah kecil di atas landasan terbang ---- */
  function nova(a) {
    const { badan, pelat, kembar, keliling, di, miring, knalpot, batang, gelang, tabung, bola, sendi } = a;
    // Landasan
    tabung([[-1.7, 1.9], [-1.3, 2.7], [-0.75, 2.9]], 8, HITAM); tabung([[-0.75, 3.25], [-0.55, 3.4], [-0.25, 3.4], [-0.1, 3.2]], 8, ABU); tabung([[-0.1, 2.9], [0.02, 2.8]], 8, GELAP);
    tabung([[0.02, 1.5], [0.12, 1.42]], 32, PERAK, { rusuk: 0 }); gelang(1.15, 0.05, 0.05, BIRU, { nyala: 1, y: 0.14, n: 36 });
    keliling(8, (i) => { pelat(-0.95, -0.52, 0.95, -0.28, 3.12, 0.12, i % 2 ? JINGGA : PERAK); pelat(-0.6, -1.25, 0.6, -0.85, 2.5, 0.14, ABU); }, PI / 8);
    // Empat kaki pendorong
    keliling(4, () => di(0, -1.2, 2.5, () => {
      sendi(0, 0, 0, 0.62, HITAM); batang([-0.75, 0, 0], [0.75, 0, 0], 0.34, PERAK);
      miring('x', -0.62, () => {
        tabung([[-0.3, 0.42], [-1.0, 0.5], [-1.25, 0.74], [-2.6, 0.8], [-3.0, 0.66]], 20, HITAM, { rusuk: 0.1, sabuk: 0.6 });
        gelang(0.8, 0.06, 0.26, JINGGA, { n: 26, y: -1.75 }); gelang(0.8, 0.04, 0.07, PERAK, { n: 26, y: -2.3 });
        for (const x of [-0.5, 0.5]) batang([x, 0.1, 0.45], [x * 1.1, -1.5, 0.72], 0.09, PERAK);
        di(0, -4.2, 0, () => knalpot(0.6));
      });
    }), PI / 4);
    // Badan penjelajah
    kembar(() => {
      batang([0.42, 0.1, 0], [0.38, 1.0, 0.02], 0.22, PUTIH, 0.2); sendi(0.38, 1.05, 0.02, 0.23, GELAP); batang([0.38, 1.1, 0.02], [0.3, 1.95, 0], 0.22, PERAK, 0.26);
      badan([[0.1, 0.27, 0.42, 0.45, 0.12], [0.32, 0.24, 0.3, 0.45, 0.05]], HITAM);
      sendi(0.86, 3.35, 0, 0.3, HITAM); batang([0.92, 3.3, 0], [1.75, 2.75, 0.25], 0.17, PUTIH); sendi(1.75, 2.75, 0.25, 0.19, GELAP); batang([1.75, 2.75, 0.25], [2.45, 3.15, 0.75], 0.18, PERAK, 0.15);
      badan([[2.95, 0.16, 0.12, 2.6, 0.85], [3.4, 0.2, 0.09, 2.72, 0.95]], HITAM); for (const q of [-0.13, 0, 0.13]) batang([2.72 + q, 3.35, 0.95], [2.76 + q * 1.5, 3.72, 1.05], 0.045, PUTIH, 0.03, 6);
    });
    badan([[1.8, 0.5, 0.36], [2.15, 0.58, 0.42], [2.4, 0.5, 0.36], [2.9, 0.78, 0.52], [3.5, 0.82, 0.54], [3.75, 0.45, 0.35]], { depan: PUTIH, samping: PERAK, belakang: ABU }, 0.45);
    pelat(-0.4, 2.85, 0.4, 3.4, 0.5, 0.1, JINGGA); di(0, 3.12, 0.6, () => miring('x', PI / 2, () => gelang(0.16, 0.04, 0.05, PIJAR, { n: 20, nyala: 1 })));
    badan([[2.2, 0.5, 0.22, 0, -0.7], [2.5, 0.6, 0.32, 0, -0.75], [3.5, 0.55, 0.3, 0, -0.75], [3.7, 0.4, 0.2, 0, -0.7]], HITAM);
    tabung([[3.7, 0.3], [3.95, 0.34]], 18, GELAP);
    di(0, 4.75, 0, () => {
      bola(0.98, PUTIH, { gepeng: 0.95, n: 32, m: 18 });
      di(0, -0.02, 0.24, () => bola(0.84, HITAM, { gepeng: 0.78, n: 32, m: 16 }));
      kembar(() => { di(0.98, 0, 0, () => miring('z', PI / 2, () => { tabung([[0.12, 0.34], [-0.1, 0.38]], 18, JINGGA, { rusuk: 0 }); gelang(0.24, 0.04, 0.15, PERAK, { n: 18, y: -0.02 }); })); di(0.3, 0.04, 1.02, () => bola(0.085, PIJAR, { n: 12, m: 6, nyala: 1 })); });
      batang([0.6, 0.72, -0.2], [0.85, 1.7, -0.3], 0.03, PERAK, 0.015, 6); sendi(0.85, 1.7, -0.3, 0.08, LAMPU);
    });
  }

  /* ---- 5. TITAN: robot tempur berkaki dua ---- */
  function titan(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, gelang, sendi, bola, lempeng } = a;
    badan([[-1.0, 0.7, 0.6], [-0.6, 1.05, 0.8], [0.2, 0.95, 0.75], [0.5, 0.7, 0.55]], { depan: EMAS, samping: GELAP, belakang: GELAP });
    pelat(-0.35, -0.8, 0.35, 0.1, 0.78, 0.2, NILA);
    badan([[0.5, 0.8, 0.6], [1.0, 1.1, 0.85], [2.2, 1.95, 1.2], [3.5, 2.05, 1.2], [4.0, 1.3, 0.8]], { depan: NILA, samping: NILA, belakang: GELAP, sudut: PERAK }, 0.35);
    kembar(() => { pelat(0.25, 2.35, 1.5, 3.4, 1.2, 0.2, EMAS); pelat(0.45, 2.55, 1.3, 3.2, 1.38, 0.08, GELAP); for (let i = 0; i < 3; i++) pelat(0.5, 2.62 + i * 0.19, 1.25, 2.73 + i * 0.19, 1.44, 0.05, PERAK); });
    di(0, 1.75, 1.12, () => miring('x', PI / 2, () => { gelang(0.42, 0.1, 0.12, PERAK, { n: 24 }); gelang(0.26, 0.06, 0.12, BIRU, { n: 24, nyala: 1 }); bola(0.18, PIJAR, { nyala: 1, n: 14, m: 8 }); }));
    // Kepala
    badan([[4.0, 0.35, 0.35], [4.2, 0.55, 0.55], [4.8, 0.6, 0.6], [5.2, 0.35, 0.4]], { depan: PERAK, samping: NILA, belakang: GELAP }); pelat(-0.42, 4.5, 0.42, 4.66, 0.57, 0.08, LAMPU); lempeng([[-0.09, 4.6], [0.09, 4.6], [0.06, 5.9], [-0.06, 5.9]], 0.3, EMAS, 0.25);
    kembar(() => {
      // Kaki
      sendi(0.85, -0.9, 0, 0.48); badan([[-3.1, 0.5, 0.55, 1.2], [-2.7, 0.66, 0.72, 1.18], [-1.3, 0.68, 0.7, 1.05], [-0.9, 0.45, 0.5, 0.95]], { depan: NILA, samping: PERAK, belakang: GELAP });
      pelat(0.75, -2.6, 1.5, -1.4, 0.7, 0.12, EMAS); sendi(1.25, -3.2, 0.05, 0.5, GELAP); pelat(0.95, -3.45, 1.55, -2.95, 0.46, 0.22, PERAK);
      badan([[-5.6, 0.72, 0.85, 1.35, 0.05], [-5.2, 0.82, 0.92, 1.34, 0.05], [-4.0, 0.76, 0.75, 1.3], [-3.4, 0.5, 0.52, 1.26]], { depan: NILA, samping: NILA, belakang: GELAP, sudut: PERAK });
      for (let i = 0; i < 4; i++) pelat(0.95, -5.1 + i * 0.4, 1.72, -4.82 + i * 0.4, 0.86 - i * 0.03, 0.08, i % 2 ? ABU : PERAK);
      badan([[-6.1, 0.8, 1.15, 1.36, 0.3], [-5.75, 0.76, 1.05, 1.36, 0.25], [-5.5, 0.6, 0.7, 1.36, 0.1]], { depan: EMAS, samping: GELAP });
      di(1.36, -6.25, -0.3, () => knalpot(0.4));
      // Bahu dan lengan
      di(2.75, 3.1, 0, () => miring('z', -0.12, () => { badan([[-0.85, 0.75, 0.85], [-0.4, 1.0, 1.1], [0.6, 1.0, 1.1], [1.05, 0.6, 0.7]], { depan: NILA, samping: NILA, belakang: GELAP, sudut: EMAS }, 0.4); mesin(-0.6, -0.4, 0.6, 0.5, 1.1, 3, 3); }));
      batang([3.0, 2.3, 0], [3.35, 0.9, 0.1], 0.4, ABU, 0.36); sendi(3.35, 0.85, 0.1, 0.46, GELAP);
      badan([[-1.7, 0.42, 0.5, 3.55, 0.45], [-1.3, 0.62, 0.68, 3.52, 0.42], [0.2, 0.58, 0.62, 3.42, 0.25], [0.6, 0.38, 0.42, 3.38, 0.15]], { depan: NILA, samping: PERAK, belakang: GELAP });
      pelat(3.15, -1.1, 3.85, 0.0, 1.02, 0.12, EMAS); badan([[-2.5, 0.34, 0.4, 3.56, 0.5], [-1.75, 0.42, 0.48, 3.55, 0.48]], GELAP);
      for (const x of [3.3, 3.55, 3.8]) batang([x, -2.45, 0.75], [x, -2.95, 0.65], 0.1, PERAK, 0.07, 8);
      // Meriam bahu
      batang([1.95, 4.1, -0.5], [1.95, 6.1, -0.2], 0.3, GELAP, 0.26); batang([1.95, 5.6, -0.28], [1.95, 6.25, -0.18], 0.36, PERAK); batang([1.95, 6.2, -0.19], [1.95, 6.27, -0.18], 0.22, LAMPU);
      // Ransel pendorong
      badan([[0.9, 0.5, 0.5, 0.85, -1.4], [1.4, 0.68, 0.65, 0.85, -1.45], [3.6, 0.62, 0.55, 0.85, -1.45], [4.2, 0.3, 0.3, 0.85, -1.4]], { depan: ABU, samping: NILA, belakang: PERAK });
      di(0.85, -0.6, -1.45, () => knalpot(0.55));
      di(0, 0, -1.2, () => lempeng([[1.3, 3.2], [4.4, 5.4], [4.0, 3.9], [2.0, 1.6]], 0.1, EMAS, -0.5));
    });
  }

  /* ---- 6. VIPER: pencegat ramping bersayap ---- */
  function viper(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, lempeng } = a;
    badan([[-4.6, 0.75, 0.55], [-3.8, 1.0, 0.75], [-1.0, 0.95, 0.8], [1.5, 0.68, 0.65], [4.2, 0.34, 0.34], [6.1, 0.07, 0.08], [6.4, 0.02, 0.02]], { depan: PUTIH, samping: PERAK, belakang: GELAP, sudut: PUTIH }, 0.5);
    badan([[-0.6, 0.18, 0.12, 0, 0.72], [0.2, 0.36, 0.34, 0, 0.7], [1.4, 0.32, 0.36, 0, 0.6], [2.7, 0.08, 0.08, 0, 0.48]], HITAM, 0.6);
    for (let i = 0; i < 5; i++) pelat(-0.42, -3.8 + i * 0.55, 0.42, -3.36 + i * 0.55, 0.76, 0.1, i % 2 ? KUNING : GELAP);
    pelat(-0.07, 2.9, 0.07, 4.6, 0.42, 0.05, KUNING);
    kembar(() => {
      lempeng([[0.7, 1.9], [1.5, 0.4], [4.9, -3.0], [5.1, -4.3], [2.9, -3.7], [0.8, -4.0]], 0.17, PUTIH, -0.05, 0.96);
      lempeng([[1.3, 0.1], [4.2, -2.75], [4.35, -3.5], [2.7, -3.2], [1.2, -3.3]], 0.22, HITAM, -0.05, 0.97);
      lempeng([[1.8, -0.7], [2.1, -1.0], [2.1, -2.9], [1.8, -2.9]], 0.27, KUNING, -0.05);
      lempeng([[0.45, 3.9], [1.7, 3.0], [1.8, 2.6], [0.5, 3.0]], 0.08, HITAM, 0.1);
      batang([4.95, -4.4, -0.05], [4.95, -1.4, -0.05], 0.15, ABU, 0.09); batang([4.95, -1.5, -0.05], [4.95, 0.4, -0.05], 0.06, PERAK, 0.04); batang([4.95, -4.5, -0.05], [4.95, -4.38, -0.05], 0.13, BIRU);
      batang([2.75, -2.7, 0.42], [2.75, 0.2, 0.42], 0.17, PUTIH); batang([2.75, 0.2, 0.42], [2.75, 0.8, 0.42], 0.17, MERAH, 0.02); batang([2.75, -2.8, 0.1], [2.75, -1.2, 0.1], 0.09, GELAP);
      di(1.15, 0, 0.1, () => { badan([[-4.9, 0.5, 0.52], [-4.2, 0.62, 0.62], [-0.9, 0.55, 0.56], [-0.3, 0.48, 0.5]], { depan: PERAK, samping: PUTIH, belakang: GELAP }, 0.45); badan([[-0.32, 0.38, 0.4], [-0.26, 0.36, 0.38]], HITAM); mesin(-0.35, -4.0, 0.35, -1.2, 0.58, 3, 8); di(0, -6.0, 0, () => knalpot(0.56)); });
      di(1.5, 0, 0.6, () => miring('y', -PI / 2 + 0.35, () => lempeng([[0, -2.6], [1.7, -4.3], [1.7, -5.3], [0, -4.7]], 0.08, KUNING)));
    });
    di(0, -5.5, 0, () => knalpot(0.36));
  }

  /* ---- 7. ORBIT: stasiun bola dengan gelang giroskop ---- */
  function orbit(a) {
    const { badan, pelat, keliling, di, miring, knalpot, batang, gelang, bola, tabung, sendi, lempeng } = a;
    bola(2.35, PUTIH, { n: 40, m: 24 });
    for (const y of [-1.2, 1.2]) gelang(Math.sqrt(2.35 ** 2 - y * y), 0.09, 0.12, EMAS, { y });
    gelang(2.34, 0.1, 0.34, GELAP); gelang(2.4, 0.07, 0.09, BIRU, { nyala: 1 });
    keliling(10, (i) => miring('x', -0.32, () => pelat(-0.34, -0.3, 0.34, 0.3, 2.3, 0.1, i % 3 ? PERAK : EMAS)), PI / 10); keliling(8, () => miring('x', 0.42, () => pelat(-0.4, -0.28, 0.4, 0.28, 2.3, 0.1, ABU)));
    // Mata
    di(0, 0.35, 2.1, () => miring('x', PI / 2 - 0.12, () => { tabung([[-0.2, 1.05], [0.3, 1.0], [0.42, 0.85]], 32, HITAM, { rusuk: 0 }); gelang(0.95, 0.09, 0.1, EMAS, { n: 36, y: 0.34 }); gelang(0.62, 0.06, 0.08, BIRU, { n: 32, y: 0.42, nyala: 1 }); bola(0.42, PIJAR, { n: 20, m: 10, nyala: 1, gepeng: 1.2 }); }));
    // Gelang giroskop
    miring('z', 0.42, () => miring('x', 0.2, () => { gelang(4.6, 0.2, 0.3, EMAS, { n: 72 }); gelang(4.6, 0.1, 0.34, GELAP, { n: 72 }); keliling(12, (i) => di(0, 0, 4.6, () => badan([[-0.46, 0.3, 0.26], [0, 0.4, 0.34], [0.46, 0.3, 0.26]], i % 3 ? PERAK : PUTIH))); }));
    miring('z', -0.75, () => { gelang(3.55, 0.13, 0.17, PERAK, { n: 60 }); keliling(6, () => di(0, 0, 3.55, () => bola(0.26, BIRU, { n: 12, m: 8, nyala: 1 }))); keliling(2, () => batang([0, 0, 2.2], [0, 0, 3.5], 0.14, GELAP)); });
    // Menara dan antena
    tabung([[2.1, 1.05], [2.6, 0.85], [2.9, 0.85], [3.1, 0.6]], 12, PERAK); tabung([[3.1, 0.35], [4.2, 0.28], [4.3, 0.42], [4.5, 0.42]], 16, EMAS); batang([0, 4.4, 0], [0, 6.2, 0], 0.07, PERAK, 0.02, 8); sendi(0, 6.2, 0, 0.1, LAMPU);
    keliling(4, () => batang([0.5, 2.8, 0.5], [0.9, 4.6, 0.9], 0.035, PERAK, 0.02, 6));
    // Pendorong bawah
    tabung([[-2.0, 1.3], [-2.7, 1.45], [-3.1, 1.3], [-3.3, 0.9]], 16, ABU); di(0, -4.7, 0, () => knalpot(0.9, EMAS));
    keliling(3, () => { lempeng([[0.8, -2.2], [2.6, -3.6], [2.9, -5.0], [2.3, -5.2], [1.0, -3.3]], 0.13, EMAS); di(2.6, -5.6, 0, () => knalpot(0.34)); }, 0.5);
  }

  /* ---- 8. KRAKEN: pemburu bertentakel ---- */
  function kraken(a) {
    const { badan, pelat, keliling, kembar, di, miring, knalpot, batang, gelang, bola, tabung, sendi } = a;
    di(0, 2.0, 0, () => bola(2.3, TOSKA, { gepeng: 1.45, sampai: PI * 0.55, n: 36, m: 18 }));
    tabung([[1.6, 2.26], [1.2, 2.4], [0.8, 2.3], [0.4, 1.7]], 28, GELAP, { rusuk: 0.1 }); gelang(2.36, 0.1, 0.14, TEMBAGA, { y: 1.5 });
    keliling(6, () => { for (let i = 0; i < 6; i++) { const t = 0.22 + i * 0.2; const y = 2.0 + Math.cos(t) * 2.3 * 1.45; const r = Math.sin(t) * 2.3; di(0, y, r, () => miring('x', -Math.atan2(Math.cos(t), Math.sin(t) * 1.45) * 0.9, () => badan([[-0.3, 0.2 + i * 0.035, 0.05], [0.24, 0.16 + i * 0.03, 0.12]], i % 2 ? TEMBAGA : ABU))); } }, PI / 6);
    // Mata
    kembar(() => { di(0.78, 2.35, 2.0, () => miring('y', 0.35, () => miring('x', PI / 2 - 0.1, () => { tabung([[-0.15, 0.56], [0.2, 0.5], [0.28, 0.4]], 24, HITAM, { rusuk: 0 }); gelang(0.5, 0.06, 0.07, TEMBAGA, { n: 24, y: 0.2 }); bola(0.3, KUNING, { n: 16, m: 8, nyala: 1, gepeng: 1.2 }); }))); });
    di(0, 1.05, 2.25, () => { for (let i = 0; i < 5; i++) pelat(-0.6 + i * 0.25, -0.3, -0.42 + i * 0.25, 0.25, 0.02, 0.12, PERAK); });
    // Delapan tentakel beruas, melengkung keluar lalu mencengkeram
    keliling(8, (n) => {
      const J = [[0, 0.7, 1.7], [0, 0.1, 2.9], [0, -1.1, 3.9], [0, -2.6, 4.25], [0, -4.0, 3.85], [0, -5.1, 3.05]];
      for (let i = 0; i < 5; i++) {
        const r = 0.42 - i * 0.055; batang(J[i], J[i + 1], r * 0.62, GELAP); sendi(...J[i], r, i ? TEMBAGA : GELAP);
        for (const f of [0.3, 0.68]) { const c = J[i].map((v, k) => v + (J[i + 1][k] - v) * f); const e = J[i].map((v, k) => v + (J[i + 1][k] - v) * (f + 0.24)); batang(c, e, r * 1.02, n % 2 ? TOSKA : PERAK, r * 0.86, 12); }
      }
      for (const s of [-1, 0, 1]) batang(J[5], [s * 0.38, -6.0, 2.6 + (s ? 0 : 0.75)], 0.13, TEMBAGA, 0.015, 8);
      sendi(0, -2.6, 4.62, 0.1, LAMPU);
    }, PI / 8);
    // Inti
    tabung([[0.6, 1.3], [-0.4, 1.5], [-1.8, 1.2], [-2.4, 0.9]], 12, ABU); gelang(1.44, 0.08, 0.12, BIRU, { y: -0.5, n: 36, nyala: 1 }); keliling(6, () => pelat(-0.35, -1.7, 0.35, -0.8, 1.22, 0.14, TOSKA));
    di(0, -3.9, 0, () => knalpot(0.85, TEMBAGA)); keliling(4, () => di(0, -3.2, 1.25, () => knalpot(0.28)));
  }

  const NAMA = ['Veronica', 'Rampart', 'Bastion', 'Nova', 'Titan', 'Viper', 'Orbit', 'Kraken'];
  const RANCANGAN = [null, rampart, bastion, nova, titan, viper, orbit, kraken].map((f) => f && ((alat) => f(perlengkap(alat))));
  // Besar relatif, supaya semua tampak seimbang di formasi
  const BESAR = [1, 1.02, 0.96, 1.06, 1, 1, 1, 0.98];

  /** Cincin landasan menyala, dibagi oleh semua robot. */
  function cincin({ segitiga }) {
    const lingkar = (r0, r1, warna, dari = 0, sampai = 72) => {
      for (let i = dari; i < sampai; i++) {
        const [p, q] = [i, i + 1].map((k) => k / 72 * 2 * PI); const t = (r, s) => [Math.cos(s) * r, 0, Math.sin(s) * r];
        segitiga(t(r0, p), t(r1, p), t(r0, q), warna, 1); segitiga(t(r1, p), t(r1, q), t(r0, q), warna, 1);
      }
    };
    lingkar(6.15, 6.42, [1, 0.22, 0.24]); lingkar(5.65, 5.71, [0.55, 0.06, 0.09]);
    for (let i = 0; i < 6; i++) lingkar(4.5, 4.75, [0.30, 0.34, 0.44], i * 12 + 2, i * 12 + 9);
    lingkar(3.2, 3.26, [0.22, 0.28, 0.40]);
  }
  return { NAMA, RANCANGAN, BESAR, cincin };
})();
