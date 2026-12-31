/* Rancangan dan gerakan delapan robot di menu Portfolio. Robot 1 adalah VERONICA sendiri (kapal3d.js).
   Semua robot memakai merah dan perak VERONICA; warna khas masing-masing hanya pendamping.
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

  /* ---- Matriks 4 x 4 per kolom, untuk bagian yang bergerak ---- */
  const SATU = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const kali = (a, b) => { const h = new Array(16); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) h[k * 4 + i] = a[i] * b[k * 4] + a[4 + i] * b[k * 4 + 1] + a[8 + i] * b[k * 4 + 2] + a[12 + i] * b[k * 4 + 3]; return h; };
  const pindah = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const RX = (a) => { const c = Math.cos(a); const s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const RY = (a) => { const c = Math.cos(a); const s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const RZ = (a) => { const c = Math.cos(a); const s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const rangkai = (...m) => m.reduce(kali);
  /** Memutar terhadap titik p. */
  const poros = (p, ...m) => rangkai(pindah(...p), ...m, pindah(-p[0], -p[1], -p[2]));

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
    const batang = (a, b, r, warna, r2 = r, n = 16) => {
      const v = b.map((x, i) => x - a[i]); const l = Math.hypot(...v); const y = v.map((x) => x / l);
      const q = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let x = [q[1] * y[2] - q[2] * y[1], q[2] * y[0] - q[0] * y[2], q[0] * y[1] - q[1] * y[0]]; const m = Math.hypot(...x); x = x.map((k) => k / m);
      const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      d.pada([x, y, z], a, () => d.tabung([[0, r], [l, r2]], n, warna, { rusuk: 0.2, sabuk: 0.6 }));
    };
    const sendi = (x, y, z, r, warna = ABU) => di(x, y, z, () => bola(r, warna, { n: 20, m: 10 }));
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
      d.tabung([[1.5, r * 0.75], [1.1, r * 1.12], [0.75, r * 1.12]], 32, PERAK, { rusuk: 0.15, sabuk: 0.6 });
      d.tabung([[0.75, r * 0.9], [0.62, r * 0.9]], 32, GELAP, { rusuk: 0, sabuk: 0.5 });
      d.tabung([[0.62, r * 0.86], [0.35, r * 1.1], [0, r * 0.95]], 32, warna, { rusuk: 0.15, sabuk: 0.7 });
      d.tabung([[0.01, r * 0.8], [-0.04, r * 0.74]], 32, BIRU, { rusuk: 0, sabuk: 0, nyala: 1 });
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
    const mulus = (K, m) => { // titik antara yang melengkung halus melewati semua titik K
      const h = [];
      for (let i = 0; i < K.length - 1; i++) for (let q = 0; q < m; q++) {
        const [a, b, c, e] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]]; const t = q / m;
        h.push(b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - e[k]) * t * t + (3 * v - a[k] - 3 * c[k] + e[k]) * t * t * t)));
      }
      h.push(K[K.length - 1]); return h;
    };
    /** Badan bulat mulus sepanjang y. cincin: [y, jari-jari x, jari-jari z, geser x, geser z]; kotak > 2 membuatnya lebih persegi */
    const lonjong = (cincin, warna, { n = 32, m = 4, kotak = 2, nyala = 0 } = {}) => {
      const e = 2 / kotak; const l = (v) => Math.sign(v) * Math.abs(v) ** e;
      d.kulit(mulus(cincin.map((c) => [c[0], c[1], c[2] ?? c[1], c[3] ?? 0, c[4] ?? 0]), m).map(([y, rx, rz, x, z]) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [x + l(Math.cos(a)) * Math.max(rx, 0.004), y, z + l(Math.sin(a)) * Math.max(rz, 0.004)]; })), warna, { rusuk: 0, sabuk: 0, nyala });
    };
    const telur = (rx, ry, rz, warna, { n = 32, m = 16, nyala = 0 } = {}) => lonjong(Array.from({ length: m + 1 }, (_, i) => { const a = PI * i / m; return [-Math.cos(a) * ry, Math.sin(a) * rx, Math.sin(a) * rz]; }), warna, { n, m: 1, nyala });
    /** Pipa melengkung melewati titik-titik. r: satu, atau satu per titik */
    const selang = (titik, r, warna, { n = 10, m = 6, tutup = false, nyala = 0 } = {}) => {
      const P = mulus(titik.map((p, i) => [...p, Array.isArray(r) ? r[i] : r]), m); const jumlah = P.length;
      const arah = P.map((p, i) => { const a = P[tutup && !i ? jumlah - 2 : Math.max(0, i - 1)]; const b = P[tutup && i === jumlah - 1 ? 1 : Math.min(jumlah - 1, i + 1)]; const v = [0, 1, 2].map((k) => b[k] - a[k]); const l = Math.hypot(...v) || 1; return v.map((x) => x / l); });
      let u = Math.abs(arah[0][1]) < 0.8 ? [0, 1, 0] : [1, 0, 0];
      const cincin = P.map((p, i) => {
        const t = arah[i]; const k = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = u.map((x, j) => x - t[j] * k); const l = Math.hypot(...u); u = u.map((x) => x / l);
        const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
        return Array.from({ length: n }, (_, j) => { const a = j / n * 2 * PI; return [0, 1, 2].map((q) => p[q] + (u[q] * Math.cos(a) + w[q] * Math.sin(a)) * p[3]); });
      });
      d.kulit(cincin, warna, { rusuk: 0, sabuk: 0, nyala });
    };
    /** Pelat melengkung, bagian dari tabung: antara sudut a0 dan a1 */
    const busur = (r0, r1, y0, y1, a0, a1, warna, { serong = 0, n = 10 } = {}) => d.kulit(Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n; const a = a0 + (a1 - a0) * t; const k = serong * Math.max(0, Math.abs(t - 0.5) * 2 - 0.55) / 0.45; const [c, q] = [Math.sin(a), Math.cos(a)];
      return [[r0, y0 + k], [r1, y0 + k + 0.03], [r1, y1], [r0, y1]].map(([r, y]) => [c * r, y, q * r]);
    }), warna, { rusuk: 0, sabuk: 0 });
    return { ...d, lonjong, telur, selang, busur, di, miring, kembar, keliling, badan, pelat, lempeng, bola, gelang, batang, sendi, api, knalpot, mesin };
  }

  /* ---- 2. RAMPART: kapal angkut berat tiga lambung. Kedua roket sampingnya bisa lepas dan punya lengan penjepit.
     Bagian: 0-1 roket samping, 2 kipas reaktor, 3-4 lengan atas, 5-6 lengan bawah, 7-8 capit, 9-10 percikan las,
     11-12 pelat perak di sisi lambung, 13-14 sirip roket. Ganjil/kanan (x positif) lebih dulu.
     Lengan, capit, dan percikan dibangun di titik asal sepanjang +y; letaknya dari gerakRampart ---- */
  const LENGAN_RAMPART = [2.5, 2.3, 1.15]; const ROKET_RAMPART = 3.35;
  function rampart(a) {
    const { badan, pelat, kembar, di, miring, batang, gelang, tabung, bola, bagian, keliling, selang, lempeng, api, segitiga, acak } = a;
    const TUA = [0.19, 0.009, 0.014]; const BATA = [0.26, 0.012, 0.018]; const BESI = [0.27, 0.285, 0.325]; const TERANG = [0.40, 0.42, 0.47]; const BAJA = [0.34, 0.36, 0.41]; const ARANG = [0.075, 0.080, 0.10]; const BARA_API = [1, 0.42, 0.12];
    const baut = (x, y, z, r = 0.05, warna = BAJA) => di(x, y, z, () => miring('x', PI / 2, () => tabung([[0, r], [r * 0.7, r * 0.8]], 8, warna, { rusuk: 0, sabuk: 0 })));
    /** Panel zirah: pelat berbaut di atas alur gelap. */
    const panel = (x0, y0, x1, y1, z, warna, { h = 0.08, b = true } = {}) => {
      pelat(x0 - 0.035, y0 - 0.035, x1 + 0.035, y1 + 0.035, z, 0.02, HITAM); pelat(x0, y0, x1, y1, z + 0.01, h, warna);
      if (b) for (const x of [x0 + 0.12, x1 - 0.12]) for (const y of [y0 + 0.12, y1 - 0.12]) baut(x, y, z + h, 0.032);
    };
    /** Kisi pendingin: bingkai baja dengan bilah miring. */
    const kisi = (x0, y0, x1, y1, z, n, warna = BAJA) => {
      pelat(x0, y0, x1, y1, z, 0.10, warna); pelat(x0 + 0.08, y0 + 0.08, x1 - 0.08, y1 - 0.08, z + 0.09, 0.03, HITAM); const l = (y1 - y0 - 0.2) / n;
      for (let i = 0; i < n; i++) di((x0 + x1) / 2, y0 + 0.1 + (i + 0.5) * l, z + 0.13, () => miring('x', 0.55, () => badan([[-l * 0.36, (x1 - x0) / 2 - 0.10, 0.018], [l * 0.36, (x1 - x0) / 2 - 0.10, 0.018]], ARANG, 0.2)));
    };
    /** Mesin roket berusuk, mulutnya di titik asal menghadap bawah. */
    const mesinRoket = (r) => a.pada([[1, 0, 0], [0, 0.80, 0], [0, 0, 1]], [0, 0, 0], () => {
      tabung([[1.75, r * 0.62], [1.55, r * 0.86], [1.30, r * 0.86]], 28, BAJA, { rusuk: 0, sabuk: 0.4 });
      for (let i = 0; i < 4; i++) { const y = 1.22 - i * 0.20; const k = 0.80 + i * 0.05; tabung([[y, r * (k - 0.06)], [y - 0.04, r * (k + 0.07)], [y - 0.13, r * (k + 0.07)], [y - 0.17, r * (k - 0.06)]], 28, i % 2 ? ARANG : ABU, { rusuk: 0, sabuk: 0 }); }
      tabung([[0.44, r * 0.86], [0.22, r * 1.02], [0.04, r * 1.05], [0, r * 1.0]], 28, ABU, { rusuk: 0, sabuk: 0.5 }); gelang(r * 1.04, 0.035, 0.05, BAJA, { n: 28, y: 0.08 });
      keliling(8, () => badan([[0.10, 0.035, 0.03, 0, r * 1.02], [0.42, 0.035, 0.03, 0, r * 0.93]], BAJA));
      tabung([[0.02, r * 0.88], [-0.02, r * 0.80]], 28, BARA_API, { rusuk: 0, sabuk: 0, nyala: 1 }); api(r / 0.5);
    });
    /** Panah kecil penanda di zirah. */
    const tanda = (x, y, z, k = 0.13) => segitiga([x - k, y + k * 0.8, z], [x, y - k * 0.8, z], [x + k, y + k * 0.8, z], [0.75, 0.72, 0.70]);

    // Lambung utama, menyempit ke hidung
    badan([[-4.75, 0.95, 0.80], [-4.25, 1.42, 1.10], [2.3, 1.46, 1.12], [3.6, 1.30, 1.04], [5.2, 0.98, 0.78], [5.95, 0.74, 0.56], [6.05, 0.62, 0.46]], { depan: TUA, samping: TUA, belakang: ARANG, sudut: BATA }, 0.36);
    // Hidung: tiga pelat menyerong mengikuti lereng muka
    di(0, 3.0, 1.10, () => miring('x', -0.135, () => { panel(-0.86, 0.10, -0.56, 1.75, 0, BATA); panel(0.56, 0.10, 0.86, 1.75, 0, BATA); pelat(-0.50, 1.62, 0.50, 2.10, 0.0, 0.10, BATA); panel(-0.58, 2.22, 0.58, 2.75, -0.05, BATA, { h: 0.07 }); tanda(0, 2.5, 0.05, 0.10);
      // Kokpit hitam dan palka di bawahnya
      pelat(-0.50, 0.02, 0.50, 1.58, -0.02, 0.12, ARANG);
      di(0, 1.12, 0.02, () => { a.lonjong([[-0.62, 0.05, 0.04], [-0.50, 0.30, 0.22], [-0.05, 0.36, 0.32], [0.34, 0.30, 0.28], [0.60, 0.05, 0.05]], HITAM, { n: 26, m: 4, kotak: 2.6 }); kembar(() => { for (let i = 0; i < 2; i++) pelat(0.34, -0.36 + i * 0.32, 0.46, -0.10 + i * 0.32, 0.10, 0.08, [0.30, 0.78, 1]); }); });
      pelat(-0.42, -0.42, 0.42, 0.40, 0.08, 0.16, ARANG); pelat(-0.31, -0.30, 0.31, 0.27, 0.23, 0.05, HITAM); kembar(() => pelat(0.36, -0.30, 0.44, 0.26, 0.20, 0.10, BAJA));
    }));
    // Pelat dada di atas dan bawah reaktor
    kembar(() => { panel(0.72, 1.92, 1.02, 2.62, 1.11, BATA); panel(1.02, 0.95, 1.30, 1.78, 1.02, BATA, { b: false }); panel(1.02, -0.70, 1.30, 0.80, 1.00, BATA, { b: false }); });
    panel(-0.62, 2.02, 0.62, 2.52, 1.11, BATA); pelat(-0.24, 2.18, 0.24, 2.30, 1.18, 0.03, [0.55, 0.52, 0.50]);
    panel(-0.92, -2.15, 0.92, -1.05, 1.10, BATA, { h: 0.11 }); tanda(0, -1.42, 1.225, 0.14); kembar(() => { pelat(0.32, -1.92, 0.80, -1.84, 1.20, 0.02, HITAM); pelat(0.72, -1.84, 0.80, -1.30, 1.20, 0.02, HITAM); });
    panel(-0.92, -3.10, -0.40, -2.28, 1.10, BATA); panel(0.40, -3.10, 0.92, -2.28, 1.10, BATA); panel(-0.92, -4.12, -0.50, -3.24, 1.08, BATA, { b: false }); panel(0.50, -4.12, 0.92, -3.24, 1.08, BATA, { b: false });
    // Pengunci besar di pangkal
    pelat(-0.34, -4.35, 0.34, -2.55, 1.10, 0.20, ARANG); pelat(-0.24, -3.55, 0.24, -2.75, 1.28, 0.10, ABU); pelat(-0.42, -4.42, 0.42, -3.75, 1.16, 0.26, ABU); kisi(-0.28, -4.30, 0.28, -3.88, 1.40, 4, BAJA); kembar(() => { batang([0.30, -2.62, 1.22], [0.30, -3.72, 1.30], 0.05, BAJA, 0.05, 10); baut(0.34, -4.08, 1.42, 0.05); });
    // Kisi menyerong di bawah, jajaran klem, dan bidang samping
    kembar(() => {
      di(1.22, 0, 0.86, () => miring('y', 0.86, () => { kisi(-0.22, -3.45, 0.22, -2.55, 0.02, 6); panel(-0.21, -2.30, 0.21, -0.95, 0.03, BATA, { b: false }); panel(-0.21, 2.35, 0.21, 3.25, -0.05, BATA, { b: false }); }));
      for (let i = 0; i < 7; i++) { const y = -2.0 + i * 0.62; pelat(1.02, y, 1.20, y + 0.24, 1.04, 0.14, ARANG); baut(1.11, y + 0.12, 1.18, 0.045); }
      di(1.44, 0, 0, () => miring('y', PI / 2, () => { panel(-0.55, 2.35, 0.55, 2.95, -0.04, BATA); panel(-0.55, -0.35, 0.55, 0.62, 0, BATA); panel(-0.55, -4.0, 0.55, -3.1, 0, BATA); kisi(-0.45, -1.4, 0.45, -0.65, 0, 5); }));
      for (const x of [0.40]) di(x, 0, -1.08, () => miring('y', PI, () => { panel(-0.34, -3.6, 0.34, -1.4, 0, TUA); panel(-0.34, -1.2, 0.34, 1.6, 0, TUA); kisi(-0.3, 1.8, 0.3, 2.9, -0.06, 6); }));
    });
    // Reaktor: sumur segi delapan, cincin berlapis, sepuluh pipa, dan kipas menyala
    di(0, 0.48, 1.10, () => {
      badan([[-1.42, 0.55, 0.07], [-0.95, 1.02, 0.08], [0.95, 1.02, 0.08], [1.42, 0.55, 0.07]], ARANG, 0.2);
      miring('x', PI / 2, () => {
        gelang(0.98, 0.07, 0.10, BAJA, { n: 48, y: 0.08 }); gelang(0.84, 0.06, 0.14, ARANG, { n: 48, y: 0.12 }); gelang(0.72, 0.07, 0.18, ABU, { n: 48, y: 0.14 }); gelang(0.61, 0.045, 0.20, BAJA, { n: 48, y: 0.17 });
        tabung([[0.02, 0.60], [0.08, 0.58]], 36, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.55, 0.02, 0.03, [1, 0.10, 0.10], { n: 44, y: 0.22, nyala: 1 });
      });
      for (let i = 0; i < 10; i++) { const s = (i + 0.5) / 10 * 2 * PI; const [c, q] = [Math.cos(s), Math.sin(s)]; if (Math.abs(q) > 0.98) continue; const t = (r, z) => [c * r, q * r, z]; selang([t(0.64, 0.20), t(0.74, 0.40), t(0.94, 0.42), t(1.10, 0.24), t(1.14, 0.0)], [0.065, 0.075, 0.075, 0.07, 0.07], BAJA, { n: 10, m: 4 }); di(...t(0.86, 0.43), () => bola(0.095, ABU, { n: 10, m: 6 })); }
      for (const y of [1.18, -1.18]) for (const x of [-0.20, 0, 0.20]) batang([x, y - 0.20, 0.13], [x, y + 0.20, 0.13], 0.055, BAJA, 0.055, 10);
    });
    bagian(2, () => di(0, 0.48, 1.24, () => miring('x', PI / 2, () => {
      keliling(18, () => { miring('x', 0, () => badan([[0.02, 0.028, 0.16, 0, 0.36], [0.07, 0.022, 0.15, 0, 0.36]], [0.85, 0.10, 0.09])); });
      keliling(18, () => badan([[0.055, 0.010, 0.13, 0, 0.36], [0.085, 0.008, 0.12, 0, 0.36]], [1, 0.16, 0.13], 0.2), PI / 18);
      gelang(0.17, 0.035, 0.09, BAJA, { n: 28, y: 0.08 }); tabung([[0.05, 0.13], [0.15, 0.11], [0.17, 0.05]], 20, ABU, { rusuk: 0, sabuk: 0 }); gelang(0.075, 0.018, 0.02, LAMPU, { n: 16, y: 0.18, nyala: 1 });
    })));
    // Penghubung berusuk ke roket samping
    kembar(() => { for (const y of [-2.15, 1.75]) {
      batang([1.35, y, 0], [2.32, y, 0], 0.46, ARANG, 0.46, 28); for (let i = 0; i < 4; i++) batang([1.50 + i * 0.21, y, 0], [1.60 + i * 0.21, y, 0], i === 1 ? 0.66 : 0.60, i % 2 ? ABU : BAJA, i === 1 ? 0.66 : 0.60, 32); batang([2.28, y, 0], [2.35, y, 0], 0.36, [1, 0.32, 0.10], 0.36, 24);
      for (let i = 0; i < 8; i++) { const s = i / 8 * 2 * PI; batang([1.40, y + Math.cos(s) * 0.52, Math.sin(s) * 0.52], [2.20, y + Math.cos(s) * 0.52, Math.sin(s) * 0.52], 0.035, BAJA, 0.035, 6); }
    } });
    // Empat mesin utama
    tabung([[-4.5, 1.02], [-4.95, 0.98], [-5.05, 0.80]], 24, ARANG, { rusuk: 0, sabuk: 0.4 }); kembar(() => { for (const z of [-0.42, 0.42]) di(0.52, -5.92, z, () => mesinRoket(0.43)); });
    // Pelat perak di antara lambung: menjulur di atas tiangnya saat roketnya lepas
    kembar((s) => bagian(s > 0 ? 11 : 12, () => {
      badan([[-1.60, 0.10, 0.16, 1.92, 0.70], [-1.15, 0.24, 0.30, 1.92, 0.70], [0.50, 0.25, 0.31, 1.92, 0.70], [1.08, 0.09, 0.14, 1.92, 0.70]], { depan: PERAK, samping: PUTIH, belakang: ABU, sudut: PERAK }, 0.3); pelat(1.82, -0.85, 2.02, 0.3, 1.0, 0.04, ABU);
      for (const y of [-0.62, 0.05]) { batang([0.9, y, 0.45], [1.9, y, 0.60], 0.085, BAJA, 0.085, 10); batang([1.20, y, 0.50], [1.45, y, 0.54], 0.13, ARANG, 0.13, 12); } di(1.62, -0.28, 0.58, () => bola(0.10, BARA_API, { n: 12, m: 8, nyala: 1 }));
    }));
    kembar((s) => {
      const X = ROKET_RAMPART;
      bagian(s > 0 ? 0 : 1, () => {
        // Badan roket: perak dengan panel merah
        badan([[-4.55, 0.60, 0.62, X], [-4.15, 0.94, 0.98, X], [2.35, 0.96, 1.0, X], [3.75, 0.74, 0.78, X - 0.03], [4.55, 0.42, 0.46, X - 0.06], [4.68, 0.34, 0.36, X - 0.06]], { depan: BESI, samping: BESI, belakang: ABU, sudut: TERANG }, 0.38);
        di(X, 0, 0, () => {
          panel(-0.54, 0.98, 0.54, 2.12, 0.99, BATA); pelat(-0.42, 1.52, 0.42, 1.57, 1.075, 0.02, TUA); panel(-0.54, 0.02, 0.54, 0.86, 0.99, BATA); kisi(-0.50, -1.12, 0.50, -0.10, 0.99, 6, ABU); panel(-0.54, -2.10, 0.54, -1.24, 0.99, BATA);
          pelat(-0.36, -3.62, 0.36, -1.95, 1.0, 0.20, TUA); pelat(-0.28, -3.40, 0.28, -2.25, 1.18, 0.10, BATA); tanda(0, -3.1, 1.29, 0.10); pelat(-0.22, -2.18, 0.22, -2.02, 1.17, 0.07, ARANG);
          kisi(-0.74, -3.50, -0.42, -2.90, 0.94, 5); pelat(0.44, -3.75, 0.62, -2.6, 0.98, 0.05, ABU);
          // Pelat merah di sudut bawah, dan garis alur di sudut atas
          kembar(() => di(0.77, 0, 0.80, () => miring('y', PI / 4, () => { panel(-0.17, -3.6, 0.17, -2.2, 0, BATA, { b: false }); panel(-0.17, -2.05, 0.17, -0.5, 0, TUA, { b: false }); pelat(-0.12, 0.2, 0.12, 0.28, 0, 0.02, HITAM); panel(-0.17, 0.5, 0.17, 1.9, 0, TERANG, { b: false, h: 0.05 }); })));
          // Asupan merah di hidung
          di(0, 2.75, 0.92, () => miring('x', -0.15, () => { pelat(-0.40, -0.10, 0.40, 1.05, 0, 0.05, ABU); pelat(-0.29, 0.0, 0.29, 0.92, 0.05, 0.22, BATA); pelat(-0.19, 0.10, 0.19, 0.66, 0.26, 0.05, TUA); kembar(() => baut(0.35, 0.86, 0.05, 0.035)); }));
          // Klem pangkal dan cincin mesin
          for (const x of [-0.46, 0, 0.46]) { pelat(x - 0.17, -4.32, x + 0.17, -3.72, 0.94, 0.16, ARANG); baut(x, -4.05, 1.10, 0.05); }
          tabung([[-4.3, 0.74], [-4.55, 0.80], [-4.78, 0.74], [-4.90, 0.62]], 28, ARANG, { rusuk: 0, sabuk: 0.4 }); gelang(0.80, 0.05, 0.07, BAJA, { n: 32, y: -4.62 }); di(0, -5.78, 0, () => mesinRoket(0.62));
          // Sisi luar: rel bergerigi; sisi dalam: panel dan dudukan penghubung
          di(0.95, 0, 0, () => miring('y', PI / 2, () => { pelat(-0.42, -3.7, 0.42, 2.3, 0, 0.06, ABU); for (let i = 0; i < 15; i++) { pelat(-0.34, -3.55 + i * 0.385, 0.34, -3.29 + i * 0.385, 0.05, 0.13, i % 5 === 2 ? BATA : ARANG); } }));
          di(-0.95, 0, 0, () => miring('y', -PI / 2, () => { panel(-0.5, -1.2, 0.5, 0.75, 0, ABU); panel(-0.5, 2.3 - 0.0, 0.5, 2.32, 0, ABU, { b: false }); }));
          for (const y of [-2.15, 1.75]) batang([-1.02, y, 0], [-0.80, y, 0], 0.60, ARANG, 0.60, 28);
          // Punggung
          di(0, 0, -1.0, () => miring('y', PI, () => { panel(-0.5, -3.4, 0.5, -0.4, 0, TUA); kisi(-0.42, -0.1, 0.42, 1.0, 0, 6); panel(-0.5, 1.2, 0.5, 2.3, 0, TUA); }));
          batang([0.30, 3.9, 0.25], [0.30, 4.6, 0.25], 0.06, ABU, 0.05, 8); batang([0.30, 4.55, 0.25], [0.30, 6.3, 0.25], 0.028, BAJA, 0.012, 6);
        });
      });
      // Sirip lipat di pangkal roket
      bagian(s > 0 ? 13 : 14, () => di(X, 0, 0, () => { for (const k of [1, -1]) { a.pada([[k, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0], () => { lempeng([[0.80, -1.9], [1.05, -2.0], [1.95, -3.75], [1.95, -4.45], [1.55, -4.40], [0.80, -3.75]], 0.09, PERAK, -0.2, 0.95); lempeng([[0.95, -2.5], [1.70, -3.85], [1.65, -4.15], [0.95, -3.55]], 0.12, BATA, -0.2, 0.95); }); } }));
    });
    // Lengan penjepit
    kembar((s) => {
      const [L1, L2, L3] = LENGAN_RAMPART; const k = s > 0 ? 0 : 1;
      const engsel = (r) => { batang([0, 0, -r * 1.05], [0, 0, r * 1.05], r, ARANG, r, 22); for (const z of [-1, 1]) { batang([0, 0, z * r * 1.03], [0, 0, z * r * 1.18], r * 0.72, BAJA, r * 0.66, 20); batang([0, 0, z * r * 1.16], [0, 0, z * r * 1.26], r * 0.30, ABU, r * 0.26, 12); } };
      bagian(3 + k, () => { engsel(0.40); badan([[0.15, 0.24, 0.24], [0.45, 0.30, 0.28], [L1 - 0.55, 0.23, 0.24], [L1 - 0.15, 0.18, 0.2]], { depan: PERAK, samping: ABU, belakang: ARANG, sudut: PERAK }, 0.35); pelat(-0.15, 0.55, 0.15, L1 - 0.75, 0.26, 0.05, BATA); batang([0.36, 0.25, 0], [0.33, L1 * 0.62, 0], 0.095, ARANG, 0.095, 12); batang([0.33, L1 * 0.55, 0], [0.22, L1 - 0.1, 0], 0.055, BAJA, 0.055, 10); selang([[-0.28, 0.2, 0.1], [-0.42, L1 * 0.45, 0.12], [-0.22, L1 - 0.1, 0.1]], 0.045, HITAM, { n: 8, m: 5 }); });
      bagian(5 + k, () => { engsel(0.33); badan([[0.12, 0.18, 0.19], [0.40, 0.24, 0.23], [L2 - 0.45, 0.17, 0.18], [L2 - 0.1, 0.14, 0.15]], { depan: ABU, samping: ARANG, belakang: ARANG, sudut: PERAK }, 0.35); for (const x of [-0.24, 0.24]) { batang([x, 0.15, 0.08], [x, L2 * 0.6, 0.08], 0.065, ARANG, 0.065, 10); batang([x, L2 * 0.5, 0.08], [x * 0.7, L2 - 0.05, 0.08], 0.04, BAJA, 0.04, 8); } gelang(0.20, 0.04, 0.06, [1, 0.30, 0.10], { n: 20, y: L2 * 0.72 }); });
      bagian(7 + k, () => { engsel(0.24); tabung([[0.05, 0.20], [0.28, 0.24], [0.36, 0.18]], 18, ABU, { rusuk: 0, sabuk: 0.4 }); for (const [x, z] of [[1, 0.0], [-1, 0.12], [-1, -0.14]]) { selang([[x * 0.13, 0.28, z], [x * 0.36, 0.52, z], [x * 0.38, 0.82, z], [x * 0.10, L3, z]], [0.085, 0.085, 0.07, 0.03], PERAK, { n: 10, m: 5 }); di(x * 0.37, 0.56, z, () => bola(0.105, ARANG, { n: 12, m: 7 })); } });
      bagian(9 + k, () => { bola(0.16, [1, 0.85, 0.6], { n: 12, m: 8, nyala: 1 }); for (let i = 0; i < 34; i++) { const s0 = acak() * 2 * PI; const y = acak() * 2 - 1; const m = Math.sqrt(1 - y * y); const v = [Math.cos(s0) * m, Math.sin(s0) * m, y * 0.5]; const r = 0.3 + acak() * 1.1; const e = 0.012 + acak() * 0.014; const l = 0.12 + acak() * 0.35; const n = [-v[1], v[0], 0]; const t = (q, w) => v.map((x, j) => x * q + n[j] * w); segitiga(t(r - l, 0), t(r, e), t(r, -e), acak() > 0.4 ? [1, 0.62, 0.22] : [1, 0.90, 0.66], 1); segitiga(t(r, e), t(r + l * 0.3, 0), t(r, -e), [1, 0.8, 0.5], 1); } });
    });
  }
  /** gaya: { roket: [kanan, kiri] berisi { p: pusat, rz, ry, k: besar }, lengan: [{ tuju, arah, u }], percik: [], sayap, pelat } dalam satuan badan. Tanpa gaya: menempel */
  const DIAM_RAMPART = {};
  function gerakRampart(T, t, f, a, gaya = DIAM_RAMPART) {
    const [L1, L2, L3] = LENGAN_RAMPART; const skala = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
    const titik = (m, p) => [0, 1, 2].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
    const kurang = (p, q) => p.map((x, i) => x - q[i]); const panjang = (v) => Math.hypot(...v) || 1e-6; const satuan = (v) => { const l = panjang(v); return v.map((x) => x / l); };
    /** Matriks batang: dari titik p ke arah y, tebal k, regang r sepanjang batangnya. Mukanya menghadap depan. */
    const batangnya = (p, y, k, r) => { const d = y[2]; let z = satuan([-y[0] * d, -y[1] * d, 1 - y[2] * d]); const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; return [...x.map((v) => v * k), 0, ...y.map((v) => v * r), 0, ...z.map((v) => v * k), 0, ...p, 1]; };
    for (const [i, s] of [[0, 1], [1, -1]]) {
      const g = gaya.roket?.[i]; const X = s * ROKET_RAMPART; const lepas = gaya.sayap || 0; const napas = 0.03 + 0.03 * Math.sin(t * 1.3 + i);
      const M = g ? rangkai(pindah(...g.p), RZ(g.rz || 0), RY(g.ry || 0), skala(g.k || 1), pindah(-X, 0, 0)) : pindah(s * (napas + a * 0.10), Math.sin(t * 1.7 + i * 2) * 0.04, 0);
      T.set(M, i * 16);
      const lipat = Math.max(0.02, lepas); T.set(rangkai(M, pindah(X, -2.0, 0), skala(0.42 + 0.58 * lipat, 0.55 + 0.45 * lipat, lipat), pindah(-X, 2.0, 0)), (13 + i) * 16);
      T.set(pindah(s * (gaya.pelat || 0) * 0.62, 0, (gaya.pelat || 0) * -0.15), (11 + i) * 16);
      const l = gaya.lengan?.[i]; const u = l ? l.u : 0;
      if (u < 0.01) { for (const n of [3, 5, 7, 9]) T.set(rangkai(pindah(...titik(M, [X, 0, 0])), skala(0.001)), (n + i) * 16); continue; }
      const k = (g?.k || 1) * Math.min(1, 0.35 + u * 0.9); const awal = titik(M, [X - s * 0.72, -0.35, 0.35]); const y3 = satuan(l.arah);
      const capit = l.tuju.map((x, q) => x - y3[q] * L3 * k); const diam = titik(M, [X - s * 1.25, 0.9, 0.35]); const C = capit.map((x, q) => diam[q] + (x - diam[q]) * u);
      // Dua ruas: sikunya menekuk ke arah lambung; kalau kurang panjang, kedua ruas memanjang seperti teleskop
      const v = kurang(C, awal); const d = panjang(v); const e = v.map((x) => x / d); const r = Math.max(1, d / ((L1 + L2) * k * 0.985)); const [A, B] = [L1 * k * r, L2 * k * r]; const c = Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)));
      const tekuk = l.siku || [-s, 0, 0]; const h = e[0] * tekuk[0] + e[1] * tekuk[1] + e[2] * tekuk[2]; const n = satuan(tekuk.map((x, q) => x - e[q] * h)); const q = Math.sqrt(1 - c * c); const siku = awal.map((x, j) => x + (e[j] * c + n[j] * q) * A);
      T.set(batangnya(awal, satuan(kurang(siku, awal)), k, k * r), (3 + i) * 16); T.set(batangnya(siku, satuan(kurang(C, siku)), k, k * r), (5 + i) * 16);
      const jepit = l.jepit ?? 1; const J = batangnya(C, y3, k, k); T.set(rangkai(J, skala(1.75 - 0.75 * jepit, 1, 1)), (7 + i) * 16);
      const w = gaya.percik?.[i] || 0; T.set(rangkai(pindah(...l.tuju), RZ(Math.floor(t * 24) * 2.4 + i), skala(Math.max(0.001, w))), (9 + i) * 16);
    }
    T.set(poros([0, 0.48, 1.24], RZ(f * 0.8)), 32);
  }
  /** Dipakai alat/panggang-cahaya.js: lengannya direntangkan bebas supaya celahnya terhitung sendiri. */
  const PANGGANG_RAMPART = { sayap: 1, pelat: 0, lengan: [1, -1].map((s) => ({ u: 1, tuju: [s * 3.2, 9.5, 6], arah: [0, 1, 0], siku: [s, 0, 0.5] })), roket: [1, -1].map((s) => ({ p: [s * ROKET_RAMPART, 0, 0] })), percik: [1, 1] };

  /* ---- 3. BASTION: kapal tempur lebar dengan meriam kembar ---- */
  function bastion(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, gelang, tabung, bola, lempeng, bagian, keliling } = a;
    badan([[-4.4, 0.9, 0.8], [-3.6, 1.4, 1.2], [0.5, 1.6, 1.3], [2.6, 1.9, 1.2], [3.6, 1.5, 0.95], [4.3, 0.9, 0.6]], { depan: MERAH, samping: ZAITUN, belakang: GELAP, sudut: MERAH }, 0.4);
    for (let i = 0; i < 7; i++) for (const x of [-0.95, -0.32, 0.32, 0.95]) pelat(x - 0.28, -3.2 + i * 0.55, x + 0.28, -2.75 + i * 0.55, 1.22, 0.12, i % 3 === 1 ? PERAK : ABU);
    di(0, 1.4, 1.28, () => miring('x', PI / 2, () => { gelang(0.72, 0.13, 0.12, PERAK, { n: 28 }); bola(0.45, GELAP, { gepeng: 0.6 }); gelang(0.3, 0.05, 0.3, BIRU, { n: 20, nyala: 1 }); }));
    pelat(-1.2, 2.45, 1.2, 3.35, 1.0, 0.16, MARUN); for (const x of [-0.8, -0.27, 0.27, 0.8]) pelat(x - 0.2, 2.62, x + 0.2, 3.1, 1.14, 0.06, [0.55, 0.85, 1]);
    pelat(-0.16, -4.0, 0.16, -3.3, 1.02, 0.5, KUNING);
    kembar((s) => {
      bagian(s > 0 ? 2 : 3, () => di(2.9, -0.3, 0.1, () => { tabung([[-0.15, 0.24], [0.1, 0.24], [0.22, 0.1]], 20, PERAK, { rusuk: 0 }); keliling(7, () => miring('z', 0.5, () => badan([[-0.05, 0.16, 0.42, 0, 0.6], [0.03, 0.13, 0.4, 0, 0.6]], ABU))); }));
      bagian(s > 0 ? 0 : 1, () => {
      // Bahu dan lengan
      badan([[0.6, 0.9, 0.7, 2.3], [1.2, 1.1, 0.95, 2.4], [2.5, 1.0, 0.85, 2.4], [2.9, 0.6, 0.5, 2.3]], { depan: ZAITUN, samping: LUMUT, belakang: GELAP }, 0.35);
      mesin(1.6, 0.9, 3.2, 2.5, 0.92, 4, 4, [ABU, PERAK, MERAH, GELAP]);
      for (const z of [-0.35, 0.35]) batang([3.1, 1.7, z], [5.4, 1.2, z], 0.17, PERAK);
      batang([3.3, 2.2, 0], [5.2, 2.0, 0], 0.1, TEMBAGA);
      // Dudukan meriam kembar
      badan([[-1.4, 0.5, 0.65, 5.4], [-0.9, 0.72, 0.9, 5.4], [2.0, 0.72, 0.9, 5.4], [2.6, 0.5, 0.6, 5.4]], { depan: MERAH, samping: MERAH, belakang: GELAP, sudut: ZAITUN }, 0.35);
      mesin(4.95, -0.7, 5.85, 1.9, 0.9, 3, 6);
      for (const x of [5.12, 5.68]) for (const z of [-0.35, 0.4]) { batang([x, 2.4, z], [x, 5.6, z], 0.15, ABU, 0.12); batang([x, 5.3, z], [x, 6.0, z], 0.21, GELAP); batang([x, 3.4, z], [x, 3.7, z], 0.22, TEMBAGA); }
      });
      // Turbin bulat
      di(2.9, -2.1, 0.1, () => {
        tabung([[-1.4, 0.95], [-1.1, 1.18], [1.1, 1.18], [1.5, 0.95]], 26, ZAITUN, { rusuk: 0.1, sabuk: 0.7 });
        for (const y of [-0.8, 0, 0.8]) gelang(1.2, 0.07, 0.1, y ? ABU : MERAH, { n: 30, y });
        tabung([[1.45, 0.8], [1.62, 0.7]], 24, HITAM, { rusuk: 0 }); bola(0.32, TEMBAGA, { n: 14, m: 7, gepeng: 5.6, sampai: PI / 2 });
        di(0, -2.9, 0, () => knalpot(0.8));
      });
      batang([1.3, -2.0, 0.2], [2.0, -2.0, 0.2], 0.4, GELAP);
      di(5.4, -2.9, 0, () => knalpot(0.42));
      lempeng([[1.4, -3.4], [2.1, -4.2], [2.0, -5.4], [1.3, -4.6]], 0.14, MERAH, -0.7);
    });
  }

  /* ---- 4. NOVA: pesawat hover yang ditunggangi berdiri. Geladak bersudut di atas, lambung mesin di bawah,
     dua mesin besar di depan, dan dua pendorong di ujung lengan. Hidungnya ke z; geladak di y = 0.
     Bagian: 0-1 pendorong lengan, 2-3 kipas mesin depan, 4 cincin leher, 6 badan ---- */
  const BARA = [1, 0.09, 0.08]; const API_NOVA = [1, 0.34, 0.05]; const LENGAN_NOVA = [5.05, -1.75, 0.9]; const MESIN_NOVA = [1.95, -2.15, 3.35];
  function nova(a) {
    const { lempeng, kembar, keliling, di, miring, batang, gelang, tabung, bola, selang, api, mesin, bagian, lonjong, kulit, badan } = a;
    const rebah = (y, isi) => di(0, y, 0, () => miring('x', PI / 2, isi)); // lempeng menjadi mendatar: [x, z]
    const hadapDepan = (isi) => miring('x', PI / 2, isi); // sumbu tabung menjadi menghadap depan
    /** Lambung simetris. sisi: [x, z] dari hidung ke ekor; lapis: [y, skala] */
    const lambung = (sisi, lapis, warna) => { const L = [...sisi, ...sisi.map(([x, z]) => [-x, z]).reverse()]; kulit(lapis.map(([y, f, dz = 0]) => L.map(([x, z]) => [x * f, y, z * f + dz])), warna, { rusuk: 0.3, sabuk: 0.4 }); };
    /** Mulut mesin menyala, menghadap y */
    const mulut = (r) => { tabung([[-0.02, r * 0.95], [0.02, r * 0.93], [0.03, r * 0.5]], 44, HITAM, { rusuk: 0, sabuk: 0 }); gelang(r * 0.86, r * 0.055, r * 0.06, BARA, { n: 44, y: 0.03, nyala: 1 }); gelang(r * 0.74, r * 0.05, r * 0.04, HITAM, { n: 40, y: 0.05 }); gelang(r * 0.44, r * 0.035, r * 0.05, API_NOVA, { n: 32, y: 0.05, nyala: 1 }); tabung([[0.0, r * 0.32], [r * 0.14, r * 0.26], [r * 0.20, r * 0.14]], 28, GELAP, { rusuk: 0, sabuk: 0 }); };
    bagian(6, () => {
      const ATAS = [[0.85, 4.7], [2.25, 3.55], [3.55, 1.15], [3.95, -0.9], [3.2, -2.9], [1.35, -3.9]];
      lambung(ATAS, [[-1.02, 0.62], [-0.80, 0.86], [-0.62, 0.97], [-0.52, 1]], HITAM);
      lambung(ATAS, [[-0.52, 1], [-0.34, 1.0]], [PERAK, PERAK, PERAK, ABU, ABU, ABU, ABU, PERAK, PERAK, PERAK, PERAK, ABU]);
      lambung(ATAS, [[-0.34, 0.985], [-0.02, 0.80]], [PUTIH, MERAH, HITAM, MERAH, HITAM, HITAM, HITAM, MERAH, HITAM, MERAH, PUTIH, HITAM]);
      lambung(ATAS, [[-0.10, 0.80], [0.0, 0.79]], HITAM);
      kembar(() => {
        // Pelat merah dan putih di atas geladak
        rebah(0.02, () => { lempeng([[1.55, 2.65], [2.55, 0.95], [2.85, -0.6], [2.05, -0.75], [1.35, 0.9]], 0.10, MERAH, 0, 0.94); lempeng([[0.35, 3.45], [1.25, 2.72], [1.02, 1.75], [0.35, 2.05]], 0.09, PUTIH, 0, 0.93); lempeng([[1.95, -1.05], [2.80, -0.92], [2.35, -2.25], [1.35, -2.75], [1.2, -1.6]], 0.09, HITAM, 0, 0.94); lempeng([[0.45, -2.35], [1.0, -2.0], [1.1, -2.85], [0.55, -3.0]], 0.10, MERAH, 0, 0.93); });
        for (const [x, z] of [[1.62, 2.2], [2.55, 0.5], [2.62, -0.4], [2.15, -1.9]]) di(x, -0.09, z, () => bola(0.05, HITAM, { n: 10, m: 5 }));
        // Lampu putih di hidung dan samping
        di(1.45, -0.44, 4.18, () => miring('y', 0.66, () => badan([[-0.10, 0.36, 0.05], [0.08, 0.32, 0.05]], [1, 0.55, 0.45], 0.4))); selang([[3.30, -0.43, 1.86], [3.72, -0.43, 0.6], [3.98, -0.43, -0.7]], 0.045, BARA, { n: 8, m: 4, nyala: 1 });
        // Pegangan melengkung di sisi geladak
        selang([[2.95, -0.12, 1.55], [3.10, 0.50, 1.25], [3.22, 0.78, 0.45], [3.28, 0.70, -0.35], [3.22, 0.36, -0.85], [3.1, -0.15, -1.05]], [0.15, 0.15, 0.14, 0.14, 0.15, 0.15], HITAM, { n: 16, m: 7 }); selang([[3.12, 0.60, 1.12], [3.22, 0.80, 0.45], [3.27, 0.74, -0.25]], 0.165, MERAH, { n: 16, m: 5 }); for (const z of [1.5, -1.0]) di(3.0, -0.08, z, () => bola(0.27, PERAK, { gepeng: 0.6, n: 20, m: 8 }));
      });
      // Tempat berdiri dan kaca depan rendah
      rebah(0.02, () => lempeng([[-0.85, 1.55], [0.85, 1.55], [1.15, 0.6], [1.0, -1.55], [-1.0, -1.55], [-1.15, 0.6]], 0.09, HITAM, 0, 0.95)); for (let i = 0; i < 5; i++) di(0, 0.10, -1.1 + i * 0.5, () => badan([[-0.02, 0.72, 0.07], [0.025, 0.69, 0.05]], i % 2 ? GELAP : ABU)); kembar(() => selang([[0.92, 0.10, 1.35], [1.08, 0.10, 0.5], [0.95, 0.10, -1.4]], 0.035, BARA, { n: 8, m: 4, nyala: 1 }));
      lonjong([[-0.02, 0.62, 0.95, 0, 2.55], [0.12, 0.56, 0.82, 0, 2.5], [0.26, 0.34, 0.48, 0, 2.35], [0.32, 0.08, 0.12, 0, 2.25]], KACA, { n: 28, m: 4, kotak: 2.6 });
      // Leher
      tabung([[-0.95, 2.0], [-1.45, 1.8]], 40, HITAM, { rusuk: 0, sabuk: 0 });
      // Lambung mesin
      const BAWAH = [[0.75, 4.0], [2.15, 3.35], [2.75, 1.0], [2.45, -1.9], [1.15, -3.0]];
      lambung(BAWAH, [[-1.32, 0.80], [-1.46, 0.96], [-1.62, 1.0], [-2.1, 0.98], [-2.65, 0.74], [-2.85, 0.5]], [GELAP, HITAM, GELAP, HITAM, GELAP, HITAM, GELAP, HITAM, GELAP, HITAM]);
      di(0, -2.05, 3.96, () => { badan([[-0.42, 0.62, 0.10], [-0.30, 0.74, 0.16], [0.28, 0.80, 0.16], [0.40, 0.70, 0.10]], GELAP, 0.4); mesin(-0.6, -0.26, 0.6, 0.24, 0.16, 5, 3, [ABU, HITAM, GELAP]); });
      kembar(() => {
        di(1.52, -1.52, 3.72, () => miring('y', 0.44, () => { badan([[-0.17, 0.70, 0.12], [-0.12, 0.76, 0.16], [0.12, 0.76, 0.16], [0.17, 0.70, 0.12]], PERAK, 0.4); lonjong([[-0.09, 0.60, 0.08, 0, 0.12], [0, 0.66, 0.10, 0, 0.12], [0.09, 0.60, 0.08, 0, 0.12]], API_NOVA, { n: 24, m: 3, kotak: 4, nyala: 1 }); }));
        di(2.68, -1.92, -0.35, () => miring('y', 1.62, () => { badan([[-0.42, 1.25, 0.08], [-0.30, 1.4, 0.14], [0.22, 1.4, 0.14], [0.32, 1.25, 0.08]], { depan: MERAH, samping: PERAK }, 0.3); mesin(-0.55, -0.22, 0.6, 0.14, 0.14, 5, 2, [ABU, GELAP, HITAM]); }));
        // Mesin besar menghadap depan
        di(MESIN_NOVA[0], MESIN_NOVA[1], MESIN_NOVA[2], () => hadapDepan(() => {
          tabung([[0.0, 0.92], [0.09, 0.96], [0.06, 1.03], [-0.22, 1.10], [-1.2, 1.12]], 44, PUTIH, { rusuk: 0, sabuk: 0 }); tabung([[-1.2, 1.06], [-1.4, 1.06]], 44, HITAM, { rusuk: 0, sabuk: 0 }); tabung([[-1.4, 1.10], [-2.7, 0.98], [-3.7, 0.72], [-3.9, 0.5]], 44, GELAP, { rusuk: 0, sabuk: 0 });
          gelang(1.115, 0.035, 0.12, MERAH, { n: 44, y: -0.62 }); keliling(4, () => di(0, -0.62, 1.10, () => badan([[-0.32, 0.26, 0.05], [-0.24, 0.32, 0.09], [0.26, 0.32, 0.09], [0.34, 0.24, 0.05]], MERAH, 0.35)), PI / 4); mulut(0.98);
        }));
        di(1.95, -3.18, 1.9, () => { tabung([[0.35, 0.5], [0.05, 0.62], [-0.12, 0.56]], 32, PERAK, { rusuk: 0, sabuk: 0 }); tabung([[-0.08, 0.5], [-0.14, 0.42]], 28, BARA, { rusuk: 0, sabuk: 0, nyala: 1 }); di(0, -0.12, 0, () => api(1.0)); });
        di(1.2, -2.75, -2.0, () => { tabung([[0.3, 0.42], [0, 0.5], [-0.12, 0.45]], 28, PERAK, { rusuk: 0, sabuk: 0 }); tabung([[-0.08, 0.4], [-0.13, 0.34]], 24, BARA, { rusuk: 0, sabuk: 0, nyala: 1 }); di(0, -0.12, 0, () => api(0.75)); });
        // Lengan ke pendorong samping
        const [X, Y, Z] = LENGAN_NOVA; for (const z of [-0.32, 0.32]) selang([[2.3, -1.25, z * 1.6], [3.3, -1.12, 0.15 + z], [4.3, -1.42, Z * 0.7 + z * 0.8], [X - 0.55, Y + 0.05, Z + z * 0.7]], [0.24, 0.22, 0.20, 0.18], HITAM, { n: 16, m: 6 });
        selang([[2.75, -0.98, 0.1], [3.4, -0.90, 0.2], [4.25, -1.16, 0.62]], [0.16, 0.24, 0.14], PERAK, { n: 14, m: 6 }); di(2.75, -1.18, 0, () => bola(0.42, GELAP, { n: 24, m: 12 })); di(X - 0.62, Y, Z, () => miring('z', PI / 2, () => { tabung([[0.25, 0.30], [-0.25, 0.34]], 28, PERAK, { rusuk: 0, sabuk: 0 }); }));
      });
    });
    for (const [no, s] of [[0, 1], [1, -1]]) bagian(no, () => di(s * LENGAN_NOVA[0], LENGAN_NOVA[1], LENGAN_NOVA[2], () => {
      hadapDepan(() => { tabung([[0.62, 0.66], [0.70, 0.74], [0.64, 0.82], [0.40, 0.88], [-0.30, 0.86]], 40, HITAM, { rusuk: 0, sabuk: 0 }); tabung([[-0.30, 0.80], [-0.75, 0.66], [-0.95, 0.40]], 40, PERAK, { rusuk: 0, sabuk: 0 }); gelang(0.875, 0.04, 0.10, MERAH, { n: 40, y: 0.12 }); di(0, 0.70, 0, () => mulut(0.74)); });
      di(0, 0.86, 0, () => badan([[-0.08, 0.34, 0.62], [0.02, 0.38, 0.66], [0.10, 0.28, 0.52]], MERAH, 0.3)); di(0, -0.85, 0, () => { tabung([[0.05, 0.34], [-0.10, 0.36], [-0.16, 0.30]], 24, PERAK, { rusuk: 0, sabuk: 0 }); di(0, -0.12, 0, () => api(0.6)); });
    }));
    for (const [no, s] of [[2, 1], [3, -1]]) bagian(no, () => di(s * MESIN_NOVA[0], MESIN_NOVA[1], MESIN_NOVA[2], () => hadapDepan(() => {
      lonjong([[0.10, 0.20], [0.26, 0.15], [0.34, 0.02]], PERAK, { n: 24, m: 4 });
      keliling(8, () => { const c = (r, l, q) => { const [p, o] = [Math.cos(q), Math.sin(q)]; return [[-l, 0.02], [l, 0.02], [l, -0.02], [-l, -0.02]].map(([u, v]) => [u * p - v * o, u * o + v * p + 0.10, r]); }; kulit([c(0.28, 0.07, 0.6), c(0.46, 0.10, 0.45), c(0.70, 0.12, 0.35)], PERAK, { rusuk: 0.4, sabuk: 0.4 }); });
    })));
    bagian(4, () => { gelang(1.92, 0.10, 0.10, PERAK, { n: 56, y: -1.17 }); keliling(12, () => di(0, -1.17, 1.98, () => badan([[-0.09, 0.16, 0.06], [0.09, 0.16, 0.06]], MERAH, 0.4))); });
  }
  const DUDUKAN = [0, 0.13, 0]; // telapak pilot di geladak
  /** Pendorong lengan mencari keseimbangan dan menunduk saat melesat (a = 1); kipas dan cincin leher berputar. */
  function gerakNova(T, t, f, a) {
    T.set(SATU, 96); T.set(RY(f * 0.5), 64);
    for (const [i, s] of [[0, 1], [1, -1]]) {
      T.set(rangkai(pindah(0, 0.07 * Math.sin(t * 1.6 + i * 1.7), 0), poros([s * LENGAN_NOVA[0], LENGAN_NOVA[1], LENGAN_NOVA[2]], RY(s * (0.12 + 0.10 * Math.sin(t * 0.9 + i))), RX(0.10 * Math.sin(t * 1.3 + i * 2) + a * 0.55))), i * 16);
      T.set(poros([s * MESIN_NOVA[0], MESIN_NOVA[1], MESIN_NOVA[2]], RZ(s * f * 4)), (2 + i) * 16);
    }
  }

  /* ---- PILOT NOVA: robot kecil berhelm besar yang menunggang pesawatnya dan menahan tepi kartu. Telapak di y = 0.
     Bagian: 0 badan, 1 kepala, 2-3 lengan kanan (x positif), 4-5 lengan kiri, 6-7 kaki kanan, 8-9 kaki kiri ---- */
  const CANGKANG = [0.70, 0.71, 0.75]; const KACA = [0.012, 0.012, 0.018];
  const BAHU = [0.72, 3.14, 0]; const SIKU = [1.04, 2.44, 0.02]; const PINGGUL = [0.40, 2.02, 0]; const LUTUT = [0.45, 1.24, 0.04];
  function pilot(a) {
    const { lonjong, telur, selang, busur, kembar, di, miring, gelang, tabung, sendi, badan, bagian } = a;
    const hitam = (cincin, o) => lonjong(cincin, HITAM, { n: 28, m: 4, kotak: 2.3, ...o });
    /** Cakram berlapis menghadap x positif, dipakai di telinga dan punggung */
    const cakram = (r) => { tabung([[0.10, r], [0.02, r * 1.08], [-0.10, r * 1.06], [-0.17, r * 0.94], [-0.16, r * 0.80]], 44, CANGKANG, { rusuk: 0, sabuk: 0 }); gelang(r * 0.86, r * 0.05, 0.03, MERAH, { n: 44, y: -0.17 }); tabung([[-0.08, r * 0.80], [-0.13, r * 0.78]], 40, HITAM, { rusuk: 0, sabuk: 0 }); gelang(r * 0.60, r * 0.075, 0.03, BARA, { n: 40, y: -0.14, nyala: 1 }); gelang(r * 0.40, r * 0.05, 0.035, ABU, { n: 32, y: -0.14 }); tabung([[-0.12, r * 0.24], [-0.18, r * 0.20]], 28, [1, 0.42, 0.36], { rusuk: 0, sabuk: 0, nyala: 1 }); };
    bagian(0, () => {
      // Rangka hitam, lalu pelindung di atasnya
      hitam([[1.80, 0.22, 0.20], [1.92, 0.44, 0.34], [2.2, 0.46, 0.38], [2.5, 0.42, 0.36], [2.9, 0.56, 0.44], [3.25, 0.5, 0.4], [3.44, 0.24, 0.24]]);
      for (const y of [2.28, 2.40, 2.52]) di(0, y, 0.02, () => lonjong([[-0.05, 0.40, 0.36], [0, 0.47, 0.42], [0.05, 0.40, 0.36]], ABU, { n: 28, m: 3, kotak: 2.4 }));
      lonjong([[2.40, 0.34, 0.16, 0, 0.20], [2.58, 0.56, 0.28, 0, 0.22], [2.86, 0.70, 0.36, 0, 0.21], [3.14, 0.68, 0.34, 0, 0.14], [3.34, 0.46, 0.22, 0, 0.08]], MERAH, { n: 40, m: 6, kotak: 2.8 });
      // Pelat dada putih berbentuk V dengan reaktor kecil
      lonjong([[2.20, 0.05, 0.05, 0, 0.42], [2.36, 0.15, 0.10, 0, 0.44], [2.62, 0.30, 0.14, 0, 0.47], [2.92, 0.45, 0.15, 0, 0.45], [3.16, 0.50, 0.14, 0, 0.34], [3.32, 0.36, 0.10, 0, 0.20]], CANGKANG, { n: 36, m: 6, kotak: 2.9 });
      kembar(() => { selang([[0.10, 2.32, 0.55], [0.33, 2.66, 0.575], [0.50, 2.98, 0.52], [0.52, 3.18, 0.40]], 0.022, HITAM, { n: 8, m: 4 }); selang([[0.60, 2.72, 0.47], [0.68, 2.92, 0.42]], 0.028, BARA, { n: 8, m: 3, nyala: 1 }); });
      di(0, 2.90, 0.58, () => miring('x', PI / 2 - 0.05, () => { tabung([[-0.02, 0.20], [0.035, 0.19], [0.04, 0.16]], 32, MERAH, { rusuk: 0, sabuk: 0 }); gelang(0.135, 0.016, 0.02, [1, 0.45, 0.40], { n: 32, y: 0.045, nyala: 1 }); tabung([[0.0, 0.11], [0.05, 0.09]], 28, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.055, 0.016, 0.018, BARA, { n: 20, y: 0.055, nyala: 1 }); }));
      // Pinggul
      lonjong([[1.62, 0.13, 0.12, 0, 0.12], [1.78, 0.25, 0.24, 0, 0.10], [2.02, 0.44, 0.38, 0, 0.05], [2.16, 0.46, 0.39, 0, 0.03], [2.22, 0.38, 0.32, 0, 0.02]], CANGKANG, { n: 32, m: 5, kotak: 2.8 }); lonjong([[1.86, 0.10, 0.05, 0, 0.36], [1.98, 0.15, 0.06, 0, 0.42], [2.1, 0.13, 0.05, 0, 0.42]], MERAH, { n: 20, m: 3, kotak: 3 });
      // Punggung dengan reaktor
      lonjong([[2.42, 0.36, 0.14, 0, -0.34], [2.58, 0.56, 0.26, 0, -0.38], [3.1, 0.56, 0.26, 0, -0.36], [3.30, 0.34, 0.14, 0, -0.28]], MERAH, { n: 32, m: 4, kotak: 3.2 }); di(0, 2.86, -0.58, () => miring('x', PI / 2, () => cakram(0.32)));
      tabung([[3.32, 0.30], [3.42, 0.35], [3.54, 0.31]], 28, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.34, 0.035, 0.03, MERAH, { y: 3.46, n: 32 });
      kembar(() => { sendi(...BAHU, 0.25, HITAM); sendi(...PINGGUL, 0.27, HITAM); });
    });
    bagian(1, () => {
      tabung([[3.5, 0.26], [3.7, 0.30], [3.86, 0.46]], 28, HITAM, { rusuk: 0, sabuk: 0 });
      const [X, Y, Z, T] = [1.16, 1.07, 1.13, 4.68]; const kulitHelm = (x, y, h = 0) => Z * Math.sqrt(Math.max(0, 1 - (x / X) ** 2 - (y / Y) ** 2)) + h;
      di(0, T, 0, () => {
        telur(X, Y, Z, CANGKANG, { n: 60, m: 34 });
        // Kaca hitam lebar yang membungkus wajah, dengan garis senyum menyala
        const tepi = (s, u) => { const c = Math.cos(s); const q = Math.sin(s); return [Math.sign(c) * Math.abs(c) ** 0.62 * 0.97 * u, -0.10 + Math.sign(q) * Math.abs(q) ** 0.74 * (q > 0 ? 0.55 : 0.50) * u]; };
        a.kulit(Array.from({ length: 11 }, (_, k) => { const u = Math.max(0.01, 1 - k / 10); return Array.from({ length: 60 }, (_, i) => { const [x, y] = tepi(i / 60 * 2 * PI, u); return [x, y, kulitHelm(x, y, 0.03 + 0.06 * Math.sqrt(1 - u * u))]; }); }), KACA, { rusuk: 0, sabuk: 0 });
        const garisKaca = (u, h, r, w, o, dari = 0, sampai = 2 * PI, n = 60) => selang(Array.from({ length: n + 1 }, (_, i) => { const [x, y] = tepi(dari + (sampai - dari) * i / n, u); return [x, y, kulitHelm(x, y, h)]; }), r, w, { n: 10, m: 1, ...o });
        garisKaca(1.03, 0.015, 0.055, HITAM, { tutup: true });
        garisKaca(0.80, 0.055, 0.026, BARA, { nyala: 1 }, PI * 1.10, PI * 1.90, 34); garisKaca(0.80, 0.066, 0.012, [1, 0.62, 0.50], { nyala: 1 }, PI * 1.16, PI * 1.84, 30);
        // Pelat helm mengikuti lengkungnya. s: sudut dari depan (0) ke atas lalu ke tengkuk
        const tambal = (x0, x1, s0, s1, h, warna, n = 20, nyala = 0) => { const P = (x, s, t) => { const k = Math.sqrt(Math.max(0, 1 - (x / X) ** 2)); return [x * (1 + t * 0.4), (Y * k + t) * Math.sin(s), (Z * k + t) * Math.cos(s)]; }; const m = 5; a.kulit(Array.from({ length: n + 1 }, (_, i) => { const s = s0 + (s1 - s0) * i / n; return [P(x0, s, -0.03), ...Array.from({ length: m + 1 }, (_, j) => P(x0 + (x1 - x0) * j / m, s, h * (j === 0 || j === m ? 0.6 : 1))), P(x1, s, -0.03)]; }), warna, { rusuk: 0, sabuk: 0, nyala }); };
        tambal(-0.26, 0.26, 0.72, 2.9, 0.045, CANGKANG, 24);
        kembar(() => { tambal(0.34, 0.80, 0.78, 2.55, 0.04, MERAH, 22); tambal(0.46, 0.62, 1.05, 1.42, 0.055, HITAM, 6); tambal(0.30, 0.325, 0.72, 2.8, 0.012, HITAM, 24); tambal(0.40, 0.72, 1.85, 2.05, 0.052, CANGKANG, 5);
          di(1.06, -0.06, -0.10, () => miring('z', PI / 2, () => { tabung([[0.22, 0.60], [0.06, 0.61]], 40, HITAM, { rusuk: 0, sabuk: 0 }); cakram(0.48); })); });
        lonjong([[-1.10, 0.30, 0.26, 0, 0.42], [-0.98, 0.46, 0.34, 0, 0.44], [-0.84, 0.42, 0.24, 0, 0.60]], ABU, { n: 28, m: 3, kotak: 3 });
      });
    });
    kembar((s) => {
      const [bahu, lengan, paha, betis] = s > 0 ? [2, 3, 6, 7] : [4, 5, 8, 9];
      bagian(bahu, () => {
        selang([BAHU, [0.90, 2.82, 0], SIKU], [0.17, 0.17, 0.15], HITAM, { n: 18 });
        di(0.86, 3.16, 0, () => miring('z', -0.35, () => { lonjong([[-0.32, 0.20, 0.28], [-0.24, 0.31, 0.38], [0.02, 0.35, 0.41], [0.24, 0.25, 0.30], [0.33, 0.06, 0.08]], MERAH, { n: 32, m: 5, kotak: 2.5 }); lonjong([[-0.30, 0.06, 0.18, 0.26], [-0.16, 0.09, 0.24, 0.29], [0.02, 0.06, 0.18, 0.31]], CANGKANG, { n: 20, m: 4, kotak: 3 }); }));
        lonjong([[2.54, 0.15, 0.17, 0.99, 0.01], [2.62, 0.21, 0.23, 0.97, 0.01], [2.78, 0.20, 0.22, 0.92, 0.0], [2.84, 0.14, 0.16, 0.9, 0]], CANGKANG, { n: 24, m: 3, kotak: 2.6 }); sendi(...SIKU, 0.19, ABU);
      });
      bagian(lengan, () => {
        selang([SIKU, [1.07, 2.05, 0.04], [1.08, 1.66, 0.05]], [0.14, 0.16, 0.13], HITAM, { n: 16 });
        lonjong([[1.76, 0.21, 0.22, 1.09, 0.05], [1.82, 0.28, 0.29, 1.09, 0.05], [2.08, 0.32, 0.33, 1.08, 0.04], [2.28, 0.27, 0.29, 1.06, 0.03], [2.36, 0.18, 0.20, 1.05, 0.03]], CANGKANG, { n: 32, m: 4, kotak: 2.8 });
        lonjong([[1.84, 0.06, 0.13, 1.35, 0.05], [1.92, 0.09, 0.19, 1.37, 0.05], [2.16, 0.09, 0.19, 1.36, 0.04], [2.26, 0.05, 0.12, 1.32, 0.03]], MERAH, { n: 20, m: 4, kotak: 3.2 }); di(1.08, 1.81, 0.05, () => gelang(0.27, 0.025, 0.025, BARA, { n: 28, nyala: 1 }));
        // Tangan: punggung tangan berpelat, jari beruas
        di(1.08, 1.52, 0.06, () => {
          telur(0.12, 0.19, 0.20, HITAM, { n: 20, m: 10 }); lonjong([[-0.12, 0.04, 0.13, 0.10], [-0.02, 0.055, 0.17, 0.11], [0.12, 0.04, 0.12, 0.09]], CANGKANG, { n: 18, m: 3, kotak: 3 });
          for (let i = 0; i < 4; i++) { const z = -0.14 + i * 0.093; selang([[0.02, -0.12, z], [0.0, -0.24, z * 1.15], [-0.05, -0.34, z * 1.2]], [0.050, 0.050, 0.040], HITAM, { n: 10, m: 3 }); di(0.01, -0.20, z * 1.1, () => telur(0.055, 0.045, 0.052, ABU, { n: 10, m: 6 })); }
          selang([[-0.03, 0.04, 0.15], [-0.07, -0.06, 0.26], [-0.10, -0.17, 0.27]], [0.055, 0.052, 0.040], HITAM, { n: 10, m: 3 });
        });
      });
      bagian(paha, () => {
        selang([PINGGUL, [0.42, 1.62, 0.02], LUTUT], [0.21, 0.22, 0.19], HITAM, { n: 20 });
        lonjong([[1.38, 0.23, 0.26, 0.44, 0.04], [1.46, 0.29, 0.32, 0.44, 0.04], [1.72, 0.33, 0.35, 0.43, 0.03], [1.92, 0.27, 0.29, 0.42, 0.02], [1.99, 0.17, 0.19, 0.41, 0.01]], CANGKANG, { n: 32, m: 4, kotak: 2.7 });
        lonjong([[1.50, 0.12, 0.04, 0.45, 0.34], [1.58, 0.17, 0.06, 0.45, 0.35], [1.78, 0.16, 0.06, 0.44, 0.33], [1.86, 0.09, 0.04, 0.43, 0.29]], MERAH, { n: 20, m: 3, kotak: 3.2 });
      });
      bagian(betis, () => {
        sendi(...LUTUT, 0.23, ABU); di(0.45, 1.24, 0.20, () => telur(0.20, 0.20, 0.13, MERAH, { n: 24, m: 12 }));
        hitam([[0.24, 0.24, 0.26, 0.48, 0.02], [0.6, 0.24, 0.26, 0.475, 0.02], [1.1, 0.19, 0.20, 0.455, 0.04]]);
        lonjong([[0.40, 0.31, 0.34, 0.48, 0.03], [0.48, 0.37, 0.40, 0.48, 0.03], [0.76, 0.37, 0.40, 0.475, 0.03], [0.98, 0.29, 0.31, 0.465, 0.04], [1.06, 0.20, 0.22, 0.46, 0.04]], CANGKANG, { n: 36, m: 5, kotak: 2.7 });
        lonjong([[0.54, 0.09, 0.03, 0.48, 0.42], [0.60, 0.13, 0.05, 0.48, 0.43], [0.84, 0.12, 0.05, 0.475, 0.41], [0.92, 0.07, 0.03, 0.47, 0.37]], BARA, { n: 18, m: 3, kotak: 4, nyala: 0 });
        // Sepatu besar bersol tebal
        lonjong([[0.0, 0.36, 0.55, 0.49, 0.18], [0.05, 0.41, 0.61, 0.49, 0.18], [0.12, 0.40, 0.60, 0.49, 0.18]], HITAM, { n: 36, m: 3, kotak: 3 });
        lonjong([[0.11, 0.37, 0.56, 0.49, 0.18], [0.18, 0.39, 0.57, 0.49, 0.17], [0.30, 0.35, 0.46, 0.485, 0.11], [0.42, 0.28, 0.32, 0.48, 0.05]], MERAH, { n: 36, m: 5, kotak: 2.7 }); lonjong([[0.14, 0.25, 0.16, 0.49, 0.60], [0.21, 0.27, 0.17, 0.49, 0.58], [0.29, 0.20, 0.13, 0.49, 0.52]], CANGKANG, { n: 24, m: 3, kotak: 3 });
      });
    });
  }

  /* Sikap pilot. Sudut ke depan dan ke luar bernilai positif. Urutan:
     badan [condong, miring, putar], kepala [putar, angguk], lengan kanan [depan, luar, siku depan, siku luar], lengan kiri [sama],
     kaki kanan [depan, lutut, luar], kaki kiri [sama], tinggi badan */
  const SIKAP = {
    berdiri: [0, 0, 0, 0, 0, 0.18, 0.42, 0.45, 0.62, 0.18, 0.42, 0.45, 0.62, 0, 0, 0.03, 0, 0, 0.03, 0],
    kanan: [0, 0, 0.08, 0.75, 0.05, 0.35, 0.62, 0.55, 0.75, 0.08, 0.06, 0.32, 0, 0, 0, 0.03, 0, 0, 0.03, 0],
    kiri: [0, 0, -0.08, -0.75, 0.05, 0.35, 0.62, 0.55, 0.75, 0.35, 0.62, 0.55, 0.75, 0, 0, 0.03, 0, 0, 0.03, 0],
    buka: [0, 0, 0, 0, -0.04, 0.35, 0.66, 0.55, 0.75, 0.35, 0.66, 0.55, 0.75, 0, 0, 0.03, 0, 0, 0.03, 0],
    jongkok: [0.55, 0, 0, 0, 0.35, -0.5, 0.5, 0.5, 0.2, -0.5, 0.5, 0.5, 0.2, 1.15, 1.75, 0.1, 1.15, 1.75, 0.1, -0.72],
    lompat: [0.30, 0, 0, 0, -0.35, -0.7, 0.35, 0.2, 0, -0.9, 0.45, 0.2, 0, -0.30, 0.45, 0.08, 0.35, 0.95, 0.08, 0],
    pegang: [-0.02, 0.06, -0.15, 0.30, 0.02, -0.15, 0.55, 0.25, 0.35, 0.25, 1.15, 0.25, 1.15, -0.05, 0.2, 0.3, 0.3, 0.55, 0.16, -0.06],
    melayang: [-0.12, 0.12, 0, 0, -0.1, 0.15, 1.25, 0.25, 0.15, 0.15, 1.25, 0.25, 0.15, 0.25, 0.45, 0.16, -0.05, 0.35, 0.16, 0],
  };
  /** Menulis matriks pilot ke tujuan. */
  function gerakPilot(tujuan, q, awal = SATU) {
    const badan = rangkai(awal, pindah(0, q[19], 0), poros([0, 2.3, 0], RY(q[2]), RZ(-q[1]), RX(q[0])));
    const taruh = (no, m) => tujuan.set(m, no * 16);
    taruh(0, badan); taruh(1, kali(badan, poros([0, 3.55, 0], RY(q[3]), RX(q[4]))));
    for (const [s, i, k, no, nk] of [[1, 5, 13, 2, 6], [-1, 9, 16, 4, 8]]) {
      const di = (p) => [p[0] * s, p[1], p[2]];
      const atas = kali(badan, poros(di(BAHU), RZ(s * q[i + 1]), RX(-q[i]))); taruh(no, atas); taruh(no + 1, kali(atas, poros(di(SIKU), RZ(s * q[i + 3]), RX(-q[i + 2]))));
      const paha = kali(badan, poros(di(PINGGUL), RZ(s * q[k + 2]), RX(-q[k]))); taruh(nk, paha); taruh(nk + 1, kali(paha, poros(di(LUTUT), RX(q[k + 1]))));
    }
  }

  /* ---- Gerakan bagian tiap robot. t: detik; f: sudut putaran mesin; a: 0 santai sampai 1 terbang ---- */
  const GERAK = [
    null,
    (...isi) => gerakRampart(...isi),
    (T, t, f, a) => { for (const [i, s] of [[0, 1], [1, -1]]) { T.set(poros([s * 2.3, 1.7, 0], RX(Math.sin(t * 0.8 + i * 1.4) * 0.13 - a * 0.1), RY(s * 0.06 * Math.sin(t * 1.1))), i * 16); T.set(poros([s * 2.9, 0, 0.1], RY(s * f * 1.6)), (2 + i) * 16); } },
    (...isi) => gerakNova(...isi),
    (T, t, f, a) => { T.set(poros([0, 4, 0], RY(Math.sin(t * 0.7) * 0.5)), 0); for (const [i, s] of [[1, 1], [2, -1]]) T.set(poros([s * 2.6, 3.1, 0], RX(-0.18 + s * Math.sin(t * 1.4) * 0.22 + a * 0.5), RZ(s * (0.08 + a * 0.3))), i * 16); for (const [i, s] of [[3, 1], [4, -1]]) T.set(poros([s * 0.85, -0.9, 0], RX(-s * Math.sin(t * 1.4) * 0.12 + a * 0.35)), i * 16); },
    (T, t, f, a) => { for (const [i, s] of [[0, 1], [1, -1]]) T.set(poros([s * 0.9, 0, 0], RY(s * (0.12 * Math.sin(t * 1.5) - 0.1 + a * 0.22)), RZ(-s * a * 0.12)), i * 16); },
    (T, t, f) => { T.set(rangkai(RZ(0.42), RX(0.2), RY(f * 0.55), RX(-0.2), RZ(-0.42)), 0); T.set(rangkai(RZ(-0.75), RY(-f * 0.9), RZ(0.75)), 16); T.set(rangkai(RY(Math.sin(t * 0.8) * 0.4), RX(Math.sin(t * 0.53) * 0.12)), 32); T.set(RY(f * 0.3), 48); },
    (...isi) => gerakKraken(...isi),
  ];

  /* ---- 5. TITAN: robot tempur berkaki dua ---- */
  function titan(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, gelang, sendi, bola, lempeng, bagian } = a;
    badan([[-1.0, 0.7, 0.6], [-0.6, 1.05, 0.8], [0.2, 0.95, 0.75], [0.5, 0.7, 0.55]], { depan: EMAS, samping: GELAP, belakang: GELAP });
    pelat(-0.35, -0.8, 0.35, 0.1, 0.78, 0.2, MERAH);
    badan([[0.5, 0.8, 0.6], [1.0, 1.1, 0.85], [2.2, 1.95, 1.2], [3.5, 2.05, 1.2], [4.0, 1.3, 0.8]], { depan: NILA, samping: NILA, belakang: GELAP, sudut: PERAK }, 0.35);
    kembar(() => { pelat(0.25, 2.35, 1.5, 3.4, 1.2, 0.2, EMAS); pelat(0.45, 2.55, 1.3, 3.2, 1.38, 0.08, GELAP); for (let i = 0; i < 3; i++) pelat(0.5, 2.62 + i * 0.19, 1.25, 2.73 + i * 0.19, 1.44, 0.05, PERAK); });
    di(0, 1.75, 1.12, () => miring('x', PI / 2, () => { gelang(0.42, 0.1, 0.12, PERAK, { n: 24 }); gelang(0.26, 0.06, 0.12, BIRU, { n: 24, nyala: 1 }); bola(0.18, PIJAR, { nyala: 1, n: 14, m: 8 }); }));
    // Kepala
    bagian(0, () => {
    badan([[4.0, 0.35, 0.35], [4.2, 0.55, 0.55], [4.8, 0.6, 0.6], [5.2, 0.35, 0.4]], { depan: PERAK, samping: NILA, belakang: GELAP }); pelat(-0.42, 4.5, 0.42, 4.66, 0.57, 0.08, LAMPU); lempeng([[-0.09, 4.6], [0.09, 4.6], [0.06, 5.9], [-0.06, 5.9]], 0.3, EMAS, 0.25);
    });
    kembar((s) => {
      bagian(s > 0 ? 3 : 4, () => {
      // Kaki
      sendi(0.85, -0.9, 0, 0.48); badan([[-3.1, 0.5, 0.55, 1.2], [-2.7, 0.66, 0.72, 1.18], [-1.3, 0.68, 0.7, 1.05], [-0.9, 0.45, 0.5, 0.95]], { depan: NILA, samping: PERAK, belakang: GELAP });
      pelat(0.75, -2.6, 1.5, -1.4, 0.7, 0.12, EMAS); sendi(1.25, -3.2, 0.05, 0.5, GELAP); pelat(0.95, -3.45, 1.55, -2.95, 0.46, 0.22, PERAK);
      badan([[-5.6, 0.72, 0.85, 1.35, 0.05], [-5.2, 0.82, 0.92, 1.34, 0.05], [-4.0, 0.76, 0.75, 1.3], [-3.4, 0.5, 0.52, 1.26]], { depan: MERAH, samping: MERAH, belakang: GELAP, sudut: PERAK });
      for (let i = 0; i < 4; i++) pelat(0.95, -5.1 + i * 0.4, 1.72, -4.82 + i * 0.4, 0.86 - i * 0.03, 0.08, i % 2 ? ABU : PERAK);
      badan([[-6.1, 0.8, 1.15, 1.36, 0.3], [-5.75, 0.76, 1.05, 1.36, 0.25], [-5.5, 0.6, 0.7, 1.36, 0.1]], { depan: EMAS, samping: GELAP });
      di(1.36, -6.25, -0.3, () => knalpot(0.4));
      });
      bagian(s > 0 ? 1 : 2, () => {
      // Bahu dan lengan
      di(2.75, 3.1, 0, () => miring('z', -0.12, () => { badan([[-0.85, 0.75, 0.85], [-0.4, 1.0, 1.1], [0.6, 1.0, 1.1], [1.05, 0.6, 0.7]], { depan: MERAH, samping: MERAH, belakang: GELAP, sudut: PERAK }, 0.4); mesin(-0.6, -0.4, 0.6, 0.5, 1.1, 3, 3); }));
      batang([3.0, 2.3, 0], [3.35, 0.9, 0.1], 0.4, ABU, 0.36); sendi(3.35, 0.85, 0.1, 0.46, GELAP);
      badan([[-1.7, 0.42, 0.5, 3.55, 0.45], [-1.3, 0.62, 0.68, 3.52, 0.42], [0.2, 0.58, 0.62, 3.42, 0.25], [0.6, 0.38, 0.42, 3.38, 0.15]], { depan: MERAH, samping: PERAK, belakang: GELAP });
      pelat(3.15, -1.1, 3.85, 0.0, 1.02, 0.12, EMAS); badan([[-2.5, 0.34, 0.4, 3.56, 0.5], [-1.75, 0.42, 0.48, 3.55, 0.48]], GELAP);
      for (const x of [3.3, 3.55, 3.8]) batang([x, -2.45, 0.75], [x, -2.95, 0.65], 0.1, PERAK, 0.07, 8);
      });
      // Meriam bahu
      batang([1.95, 4.1, -0.5], [1.95, 6.1, -0.2], 0.3, GELAP, 0.26); batang([1.95, 5.6, -0.28], [1.95, 6.25, -0.18], 0.36, PERAK); batang([1.95, 6.2, -0.19], [1.95, 6.27, -0.18], 0.22, LAMPU);
      // Ransel pendorong
      badan([[0.9, 0.5, 0.5, 0.85, -1.4], [1.4, 0.68, 0.65, 0.85, -1.45], [3.6, 0.62, 0.55, 0.85, -1.45], [4.2, 0.3, 0.3, 0.85, -1.4]], { depan: ABU, samping: NILA, belakang: PERAK });
      di(0.85, -0.6, -1.45, () => knalpot(0.55));
      di(0, 0, -1.2, () => lempeng([[1.3, 3.2], [4.4, 5.4], [4.0, 3.9], [2.0, 1.6]], 0.1, MERAH, -0.5));
    });
  }

  /* ---- 6. VIPER: pencegat ramping bersayap ---- */
  function viper(a) {
    const { badan, pelat, mesin, kembar, di, miring, knalpot, batang, lempeng, bagian } = a;
    badan([[-4.6, 0.75, 0.55], [-3.8, 1.0, 0.75], [-1.0, 0.95, 0.8], [1.5, 0.68, 0.65], [4.2, 0.34, 0.34], [6.1, 0.07, 0.08], [6.4, 0.02, 0.02]], { depan: PUTIH, samping: MERAH, belakang: GELAP, sudut: PUTIH }, 0.5);
    badan([[-0.6, 0.18, 0.12, 0, 0.72], [0.2, 0.36, 0.34, 0, 0.7], [1.4, 0.32, 0.36, 0, 0.6], [2.7, 0.08, 0.08, 0, 0.48]], HITAM, 0.6);
    for (let i = 0; i < 5; i++) pelat(-0.42, -3.8 + i * 0.55, 0.42, -3.36 + i * 0.55, 0.76, 0.1, i % 2 ? KUNING : MERAH);
    pelat(-0.07, 2.9, 0.07, 4.6, 0.42, 0.05, MERAH);
    kembar((s) => {
      bagian(s > 0 ? 0 : 1, () => {
      lempeng([[0.7, 1.9], [1.5, 0.4], [4.9, -3.0], [5.1, -4.3], [2.9, -3.7], [0.8, -4.0]], 0.17, PUTIH, -0.05, 0.96);
      lempeng([[1.3, 0.1], [4.2, -2.75], [4.35, -3.5], [2.7, -3.2], [1.2, -3.3]], 0.22, MERAH, -0.05, 0.97);
      lempeng([[1.8, -0.7], [2.1, -1.0], [2.1, -2.9], [1.8, -2.9]], 0.27, KUNING, -0.05);
      lempeng([[0.45, 3.9], [1.7, 3.0], [1.8, 2.6], [0.5, 3.0]], 0.08, MERAH, 0.1);
      batang([4.95, -4.4, -0.05], [4.95, -1.4, -0.05], 0.15, ABU, 0.09); batang([4.95, -1.5, -0.05], [4.95, 0.4, -0.05], 0.06, PERAK, 0.04); batang([4.95, -4.5, -0.05], [4.95, -4.38, -0.05], 0.13, BIRU);
      batang([2.75, -2.7, 0.42], [2.75, 0.2, 0.42], 0.17, PUTIH); batang([2.75, 0.2, 0.42], [2.75, 0.8, 0.42], 0.17, MERAH, 0.02); batang([2.75, -2.8, 0.1], [2.75, -1.2, 0.1], 0.09, GELAP);
      });
      di(1.15, 0, 0.1, () => { badan([[-4.9, 0.5, 0.52], [-4.2, 0.62, 0.62], [-0.9, 0.55, 0.56], [-0.3, 0.48, 0.5]], { depan: PERAK, samping: MERAH, belakang: GELAP }, 0.45); badan([[-0.32, 0.38, 0.4], [-0.26, 0.36, 0.38]], HITAM); mesin(-0.35, -4.0, 0.35, -1.2, 0.58, 3, 8); di(0, -6.0, 0, () => knalpot(0.56)); });
      di(1.5, 0, 0.6, () => miring('y', -PI / 2 + 0.35, () => lempeng([[0, -2.6], [1.7, -4.3], [1.7, -5.3], [0, -4.7]], 0.08, MERAH)));
    });
    di(0, -5.5, 0, () => knalpot(0.36));
  }

  /* ---- 7. ORBIT: stasiun bola dengan gelang giroskop ---- */
  function orbit(a) {
    const { badan, pelat, keliling, di, miring, knalpot, batang, gelang, bola, tabung, sendi, lempeng, bagian } = a;
    bola(2.35, PUTIH, { n: 56, m: 34 });
    for (const y of [-1.2, 1.2]) gelang(Math.sqrt(2.35 ** 2 - y * y), 0.09, 0.12, EMAS, { y });
    gelang(2.34, 0.1, 0.34, GELAP); gelang(2.4, 0.07, 0.09, BIRU, { nyala: 1 });
    bagian(3, () => keliling(10, (i) => miring('x', -0.32, () => pelat(-0.34, -0.3, 0.34, 0.3, 2.3, 0.1, i % 3 ? MERAH : EMAS)), PI / 10)); keliling(8, () => miring('x', 0.42, () => pelat(-0.4, -0.28, 0.4, 0.28, 2.3, 0.1, MERAH)));
    // Mata
    bagian(2, () => di(0, 0.35, 2.1, () => miring('x', PI / 2 - 0.12, () => { tabung([[-0.2, 1.05], [0.3, 1.0], [0.42, 0.85]], 32, HITAM, { rusuk: 0 }); gelang(0.95, 0.09, 0.1, EMAS, { n: 36, y: 0.34 }); gelang(0.62, 0.06, 0.08, BIRU, { n: 32, y: 0.42, nyala: 1 }); bola(0.42, PIJAR, { n: 20, m: 10, nyala: 1, gepeng: 1.2 }); })));
    // Gelang giroskop
    bagian(0, () => miring('z', 0.42, () => miring('x', 0.2, () => { gelang(4.6, 0.2, 0.3, MERAH, { n: 72 }); gelang(4.6, 0.1, 0.34, GELAP, { n: 72 }); keliling(12, (i) => di(0, 0, 4.6, () => badan([[-0.46, 0.3, 0.26], [0, 0.4, 0.34], [0.46, 0.3, 0.26]], i % 3 ? PERAK : PUTIH))); })));
    bagian(1, () => miring('z', -0.75, () => { gelang(3.55, 0.13, 0.17, PERAK, { n: 60 }); keliling(6, () => di(0, 0, 3.55, () => bola(0.26, BIRU, { n: 12, m: 8, nyala: 1 }))); keliling(2, () => batang([0, 0, 2.2], [0, 0, 3.5], 0.14, GELAP)); }));
    // Menara dan antena
    tabung([[2.1, 1.05], [2.6, 0.85], [2.9, 0.85], [3.1, 0.6]], 12, PERAK); tabung([[3.1, 0.35], [4.2, 0.28], [4.3, 0.42], [4.5, 0.42]], 16, EMAS); batang([0, 4.4, 0], [0, 6.2, 0], 0.07, PERAK, 0.02, 8); sendi(0, 6.2, 0, 0.1, LAMPU);
    keliling(4, () => batang([0.5, 2.8, 0.5], [0.9, 4.6, 0.9], 0.035, PERAK, 0.02, 6));
    // Pendorong bawah
    tabung([[-2.0, 1.3], [-2.7, 1.45], [-3.1, 1.3], [-3.3, 0.9]], 16, MARUN); di(0, -4.7, 0, () => knalpot(0.9, EMAS));
    keliling(3, () => { lempeng([[0.8, -2.2], [2.6, -3.6], [2.9, -5.0], [2.3, -5.2], [1.0, -3.3]], 0.13, MERAH); di(2.6, -5.6, 0, () => knalpot(0.34)); }, 0.5);
  }

  /* ---- 8. KRAKEN: pemburu laut dalam. Tempurung kepala besar, rahang, kerah bahu, dan delapan tentakel lentur.
     Kepala bagian 25, rahang 26, tentakel 35 + nomor: 0 ekor, 1-2 tentakel tebal, 3-4 lengan dari bahu, 5-6 belakang, 7 peraba depan.
     Nomor ganjil di sisi kanan (x positif). Tentakel dibangun lurus di -y, 0 sampai -9; lengkungnya dari GERAK. ---- */
  const TULANG = [0.52, 0.53, 0.56]; const SINAR = [0.10, 0.85, 0.80];
  function tentakel(a, no, jari, { ruas = 0, datar = 1, warna, ujung = 0, isap = 0, garis = null, n = 14 }) {
    const { kulit, bagian, telur, gelang, di, miring } = a; const P = 9;
    const r = (t) => { let i = 1; while (i < jari.length - 1 && t > jari[i][0]) i++; const [p, q] = [jari[i - 1], jari[i]]; const u = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0]))); return p[1] + (q[1] - p[1]) * u * u * (3 - 2 * u); };
    const cincin = (t, k) => Array.from({ length: n }, (_, i) => { const s = (i + 0.5) / n * 2 * PI; const j = r(t) * k; return [Math.cos(s) * j, -P * t, Math.sin(s) * j * datar]; });
    bagian(35 + no, () => {
      const akhir = 1 - ujung;
      // Daging gelap di dalam, utuh dari pangkal ke ujung
      kulit(Array.from({ length: ruas ? 34 : 56 }, (_, i, m = ruas ? 33 : 55) => cincin(i / m * akhir, ruas ? 0.84 : 1 + (i % 4 === 1 ? 0.06 : 0))), HITAM, { rusuk: 0, sabuk: 0 });
      for (let i = 0; i < ruas; i++) { // pelat zirah yang saling menindih
        const t0 = 0.015 + (akhir - 0.02) * i / ruas; const l = (akhir - 0.02) / ruas; const w = warna(i, ruas);
        const sisi = Array.from({ length: n }, (_, q) => (Math.sin((q + 1) / n * 2 * PI) < -0.45 ? GELAP : w)); // bagian dalam tetap gelap
        kulit([[0, 0.80], [0.05, 0.98], [0.45, 1.06], [0.86, 0.99], [0.92, 0.82]].map(([u, k]) => cincin(t0 + l * u, k)), sisi, { rusuk: 0, sabuk: 0 });
      }
      for (let i = 0; i < isap; i++) { // alat isap di sisi dalam
        const t = 0.34 + (akhir - 0.40) * i / isap; const j = r(t);
        for (const x of [-0.36, 0.36]) di(x * j, -P * t, -j * datar * 0.90, () => telur(j * 0.24, j * 0.24, j * 0.13, ABU, { n: 8, m: 4 }));
      }
      if (garis) for (let i = 0; i < 26; i++) { const t = 0.05 + (akhir - 0.1) * i / 26; const j = r(t); di(0, -P * t, j * datar * 1.02, () => telur(j * 0.10, 0.085, 0.035, garis, { n: 6, m: 4, nyala: 1 })); }
      if (ujung) { // mata tombak
        const j = r(akhir); const y = -P * akhir; di(0, y, 0, () => gelang(j * 1.15, j * 0.35, 0.09, PERAK, { n: 24 }));
        a.lonjong([[-P, 0.012, 0.012], [-P + ujung * P * 0.35, j * 0.62, j * 0.30], [-P + ujung * P * 0.7, j * 1.35, j * 0.62], [y - 0.03, j * 0.9, j * 0.7]], MERAH, { n: 16, kotak: 2.6 });
      }
    });
  }
  function kraken(a) {
    const { lonjong, telur, selang, busur, badan, pelat, keliling, kembar, di, miring, knalpot, batang, gelang, tabung, sendi, bola, bagian } = a;
    /* Kepala: tempurung lebar yang condong ke depan, cincin di puncak, cangkang samping terbuka, wajah di bawahnya */
    bagian(25, () => {
      di(0, 4.62, -1.05, () => miring('x', 0.06, () => {
        lonjong([[-0.62, 1.2, 1.5, 0, 0.1], [-0.54, 1.85, 2.15], [-0.26, 2.40, 2.72, 0, -0.1], [0.08, 2.52, 2.86, 0, -0.15], [0.52, 2.30, 2.62, 0, -0.18], [0.94, 1.80, 2.02, 0, -0.18], [1.20, 1.30, 1.40, 0, -0.18]], TULANG, { n: 52, m: 3, kotak: 2.2 });
        di(0, 0.36, -0.18, () => {
          tabung([[0.80, 1.42], [0.92, 1.36], [0.94, 1.12], [0.84, 1.08]], 56, PERAK, { rusuk: 0, sabuk: 0 }); tabung([[0.78, 1.08], [0.86, 1.02]], 48, HITAM, { rusuk: 0, sabuk: 0 });
          gelang(0.92, 0.07, 0.10, MERAH, { n: 48, y: 0.88 }); gelang(0.62, 0.05, 0.09, PERAK, { n: 40, y: 0.89 }); gelang(0.40, 0.035, 0.04, SINAR, { n: 32, y: 0.90, nyala: 1 }); telur(0.27, 0.12, 0.27, GELAP, { n: 24, m: 10 });
        });
        // Pita merah dari puncak ke dahi, dan sambungan pelat
        for (const x of [-0.62, 0.62]) selang([[x * 0.95, 1.20, 1.10], [x * 1.25, 0.90, 1.88], [x * 1.45, 0.34, 2.50], [x * 1.45, -0.06, 2.62]], [0.05, 0.13, 0.14, 0.05], MERAH, { n: 10, m: 5 });
        
        keliling(14, (i) => { if (i % 7 > 1) di(0, 0.72, 2.12, () => telur(0.07, 0.05, 0.07, HITAM, { n: 12, m: 6 })); }, 0.22);
        keliling(5, () => di(0, 0.10, 2.44, () => badan([[-0.10, 0.22, 0.05], [0.08, 0.18, 0.05]], HITAM)), PI);
        // Cangkang samping merah dengan tepi terbuka
        kembar(() => miring('z', 0.20, () => {
          busur(2.72, 2.92, -0.60, 0.46, 0.72, 2.15, MERAH, { serong: 0.42, n: 22 }); busur(2.60, 2.73, -0.50, 0.36, 0.80, 2.07, HITAM, { serong: 0.40, n: 18 });
          busur(2.90, 2.97, -0.20, -0.05, 0.90, 1.95, PERAK, { n: 16 }); busur(2.91, 2.97, 0.08, 0.15, 1.0, 1.8, GELAP, { n: 14 });
          for (const s of [0.95, 1.35, 1.75]) batang([Math.sin(s) * 2.3, -0.1, Math.cos(s) * 2.4], [Math.sin(s) * 2.75, -0.1, Math.cos(s) * 2.75], 0.13, ABU);
        }));
      }));
      // Wajah: menonjol di depan tempurung
      const BESAR_WAJAH = [[1.34, 0, 0], [0, 1.34, 0], [0, 0, 1.34]]; const LETAK_WAJAH = [0, -1.18, -0.35];
      a.pada(BESAR_WAJAH, LETAK_WAJAH, () => {
      lonjong([[2.95, 0.42, 0.40, 0, 1.15], [3.15, 0.78, 0.70, 0, 1.25], [3.45, 1.08, 0.92, 0, 1.25], [3.75, 1.22, 1.00, 0, 1.10], [3.98, 1.0, 0.8, 0, 0.9]], TULANG, { n: 32, m: 3, kotak: 2.5 });
      kembar(() => {
        di(0.50, 3.50, 2.03, () => miring('z', -0.30, () => { telur(0.38, 0.19, 0.15, HITAM, { n: 24, m: 12 }); di(0, 0, 0.09, () => telur(0.25, 0.06, 0.09, [1, 0.10, 0.05], { n: 20, m: 10, nyala: 1 })); }));
        selang([[0.10, 3.60, 2.24], [0.48, 3.80, 2.18], [0.98, 3.78, 1.80]], [0.10, 0.13, 0.07], TULANG, { n: 14 }); // alis
        selang([[0.92, 3.30, 1.75], [1.10, 3.0, 1.55], [0.95, 2.70, 1.45]], [0.17, 0.15, 0.05], PERAK, { n: 14 }); // taring pipi
        for (const x of [0.08, 0.22, 0.38]) batang([x, 3.08, 1.90 - x * 0.35], [x * 0.95, x > 0.3 ? 2.76 : 2.88, 1.98 - x * 0.35], 0.045, PERAK, 0.008, 8);
        selang([[0.75, 3.5, 0.4], [1.15, 3.1, 0.5], [0.95, 2.6, 0.3], [0.5, 2.3, 0.1]], 0.10, HITAM, { n: 12 });
      });
      di(0, 3.22, 1.98, () => badan([[-0.10, 0.12, 0.05], [0.16, 0.05, 0.10]], HITAM, 0.4));
      // Dahi merah meruncing ke hidung
      lonjong([[3.42, 0.06, 0.05, 0, 2.20], [3.62, 0.15, 0.10, 0, 2.12], [3.86, 0.26, 0.16, 0, 1.86], [4.05, 0.20, 0.18, 0, 1.45]], MERAH, { n: 20, m: 3, kotak: 2.6 });
      });
    });
    bagian(26, () => a.pada([[1.34, 0, 0], [0, 1.34, 0], [0, 0, 1.34]], [0, -1.18, -0.35], () => { // rahang
      kembar(() => { selang([[0.88, 3.35, 0.75], [0.82, 2.92, 1.25], [0.46, 2.66, 1.70], [0.0, 2.60, 1.86]], [0.12, 0.15, 0.13, 0.11], ABU, { n: 12, m: 5 }); for (const x of [0.10, 0.26, 0.42]) batang([x, 2.70, 1.84 - x * 0.4], [x, 2.88, 1.88 - x * 0.4], 0.04, PERAK, 0.008, 8); });
      di(0, 2.52, 1.72, () => telur(0.26, 0.11, 0.20, MERAH, { n: 20, m: 10 }));
    }));
    bagian(24, () => {
    /* Leher dan dada */
    for (let i = 0; i < 6; i++) gelang(0.62 - i % 2 * 0.06, 0.09, 0.07, i % 2 ? ABU : HITAM, { n: 36, y: 2.35 + i * 0.16 }); tabung([[2.2, 0.55], [3.4, 0.5]], 32, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.60, 0.05, 0.05, [1, 0.14, 0.08], { n: 36, y: 2.67, nyala: 1 });
    lonjong([[-0.35, 0.62, 0.55], [0.1, 0.92, 0.78], [0.8, 0.86, 0.72], [1.5, 1.12, 0.86], [2.05, 1.25, 0.92], [2.4, 0.75, 0.65]], GELAP, { n: 32, m: 3, kotak: 2.4 });
    for (let i = 0; i < 5; i++) kembar(() => selang([[0.06, 0.42 + i * 0.27, 0.86 + i * 0.02], [0.52, 0.52 + i * 0.29, 0.76], [0.92, 0.70 + i * 0.29, 0.32]], [0.05, 0.065, 0.03], i % 2 ? ABU : PERAK, { n: 10 })); // rusuk
    lonjong([[0.95, 0.10, 0.08, 0, 0.88], [1.25, 0.34, 0.16, 0, 0.86], [1.75, 0.62, 0.20, 0, 0.86], [2.12, 0.50, 0.14, 0, 0.80]], MERAH, { n: 28, kotak: 3 });
    di(0, 1.66, 1.06, () => miring('x', PI / 2, () => { gelang(0.20, 0.05, 0.06, PERAK, { n: 28 }); telur(0.14, 0.05, 0.14, SINAR, { n: 20, m: 8, nyala: 1 }); }));
    // Kerah bahu: dua cangkang putih melengkung dengan tepi merah
    kembar(() => {
      busur(1.62, 1.86, 1.72, 2.42, 0.30, 2.55, TULANG, { serong: 0.30, n: 26 }); busur(1.84, 1.93, 1.80, 1.98, 0.42, 2.40, MERAH, { n: 22 }); busur(1.50, 1.64, 1.62, 2.30, 0.40, 2.45, HITAM, { serong: 0.28, n: 20 });
      busur(1.85, 1.91, 2.16, 2.24, 0.60, 2.2, HITAM, { n: 18 });
      di(1.72, 2.02, 0.30, () => { sendi(0, 0, 0, 0.44, HITAM); miring('z', -PI / 2, () => { gelang(0.42, 0.08, 0.13, PERAK, { n: 32, y: 0.16 }); gelang(0.30, 0.05, 0.10, MERAH, { n: 28, y: 0.30 }); }); });
      for (const z of [-0.5, 0.75]) selang([[0.8, 1.2, z * 0.8], [1.45, 1.35, z], [1.62, 1.85, z]], 0.075, HITAM, { n: 10 });
    });
    // Pinggul: sirip pelat yang melebar di atas pangkal tentakel
    keliling(8, (i) => miring('x', -0.42, () => { busur(1.02, 1.17, -0.42, 0.52, -0.33, 0.33, i % 2 ? TULANG : MERAH, { serong: 0.24, n: 12 }); busur(1.16, 1.20, -0.16, -0.08, -0.22, 0.22, HITAM, { n: 8 }); }), PI / 8);
    tabung([[0.62, 0.98], [0.52, 1.05], [0.40, 1.0]], 44, PERAK, { rusuk: 0, sabuk: 0 }); tabung([[-0.2, 0.75], [-0.55, 0.62], [-0.7, 0.4]], 36, HITAM, { rusuk: 0, sabuk: 0 });
    di(0, -1.55, 0, () => knalpot(0.40, GELAP));
    });
    /* Tentakel */
    const zirah = (i, m) => (i === 3 || i > m - 3 ? MERAH : TULANG);
    tentakel(a, 0, [[0, 0.42], [0.10, 0.62], [0.45, 0.60], [0.85, 0.34], [1, 0.12]], { ruas: 17, datar: 0.72, n: 18, warna: (i) => (i % 5 === 1 ? MERAH : i % 5 === 3 ? ABU : GELAP), garis: SINAR });
    for (const no of [1, 2]) tentakel(a, no, [[0, 0.30], [0.06, 0.42], [0.20, 0.74], [0.42, 0.50], [0.68, 0.30], [0.90, 0.19], [1, 0.05]], { ruas: 15, datar: 0.88, n: 18, warna: zirah, isap: 10 });
    for (const no of [3, 4]) tentakel(a, no, [[0, 0.34], [0.10, 0.30], [0.5, 0.24], [0.86, 0.17], [1, 0.14]], { ujung: 0.09, garis: [0.9, 0.08, 0.05], isap: 8 });
    for (const no of [5, 6]) tentakel(a, no, [[0, 0.28], [0.14, 0.36], [0.5, 0.25], [0.86, 0.15], [1, 0.05]], { ruas: 20, n: 14, warna: (i) => (i % 4 === 1 ? PERAK : GELAP), isap: 6 });
    tentakel(a, 7, [[0, 0.20], [0.2, 0.22], [0.8, 0.12], [1, 0.10]], { ujung: 0.10, n: 12 });
  }

  /* Lengkung santai tiap tentakel: sudut mengelilingi badan, lalu delapan titik [jarak dari sumbu, tinggi] */
  const LENGAN = [[2.1, 2.05], [2.75, 1.95], [3.15, 0.75], [3.0, -0.9], [2.7, -2.5], [2.6, -4.0], [2.95, -5.2], [3.6, -5.9]];
  const TEBAL = [[0.85, 0.35], [1.55, 0.05], [2.15, -1.0], [2.05, -2.4], [1.75, -3.7], [1.85, -4.9], [2.45, -5.8], [3.3, -6.0]];
  const BELAKANG = [[0.8, 0.4], [1.7, 0.3], [2.5, -0.6], [2.6, -1.9], [2.35, -3.2], [2.4, -4.4], [3.0, -5.3], [3.8, -5.5]];
  const LENGKUNG = [
    [PI, [[0.45, 0.2], [0.75, -0.7], [0.95, -1.9], [0.80, -3.1], [0.55, -4.3], [0.60, -5.4], [1.10, -6.3], [1.95, -6.6]]],
    [0.80, TEBAL], [-0.80, TEBAL], [1.42, LENGAN], [-1.42, LENGAN], [2.45, BELAKANG], [-2.45, BELAKANG],
    [0.02, [[0.75, 0.3], [1.15, -0.1], [1.35, -0.9], [1.25, -1.7], [1.05, -2.5], [1.10, -3.2], [1.45, -3.7], [1.95, -3.8]]],
  ].map(([s, K]) => { const o = [Math.sin(s), Math.cos(s)]; return { o, K, P: K.map(([r, y]) => [o[0] * r, y, o[1] * r]), l: K.map((k, i) => (i ? Math.hypot(k[0] - K[i - 1][0], k[1] - K[i - 1][1]) : 0)) }; });
  /** Titik pada lintasan (daftar titik), u dari 0 sampai 1. */
  const diJalur = (J, u) => { const x = Math.min(J.length - 1.0001, u * (J.length - 1)); const i = Math.floor(x); return J[i].map((v, k) => v + (J[i + 1][k] - v) * (x - i)); };
  /** Gelombang gurita: merambat dari pangkal ke ujung, tiap tentakel dengan iramanya sendiri.
      gaya.ramping 0-1: dirapatkan ke belakang saat melesat. gaya.seret(titik, i): badan sudah pindah, ujungnya menyusul.
      gaya.genggam: [{ no, maju 0-1, jalur: 8 titik }] tentakel yang merayap ke kartu lalu melilitnya. */
  /** Arah samping tentakel di tiap titik kendali, dibawa sepanjang kurva tanpa terpuntir. Disimpan sebagai sudut di w titiknya. */
  function arahkan(T, awal) {
    const K = (i, k) => (i < 0 ? 2 * T[awal + k] - T[awal + 4 + k] : i > 7 ? 2 * T[awal + 28 + k] - T[awal + 24 + k] : T[awal + i * 4 + k]);
    let [ax, ay, az, wx, wy, wz] = [0, 0, 0, T[awal], 0, T[awal + 2]];
    for (let i = 0; i < 7; i++) {
      let x = K(i + 1, 0) - K(i - 1, 0); let y = K(i + 1, 1) - K(i - 1, 1); let z = K(i + 1, 2) - K(i - 1, 2); let l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const d = i ? (wx * x + wy * y + wz * z) / Math.max(1 + ax * x + ay * y + az * z, 0.02) : wx * x + wz * z;
      if (i) { wx -= d * (ax + x); wy -= d * (ay + y); wz -= d * (az + z); } else { wx -= d * x; wy -= d * y; wz -= d * z; }
      l = Math.hypot(wx, wy, wz) || 1; wx /= l; wy /= l; wz /= l; ax = x; ay = y; az = z;
      // Sudutnya terhadap dua sumbu acuan, sama dengan yang dipakai shader
      let [ux, uy, uz] = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y]; l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
      T[awal + i * 4 + 3] = Math.atan2(wx * (y * uz - z * uy) + wy * (z * ux - x * uz) + wz * (x * uy - y * ux), wx * ux + wy * uy + wz * uz);
    }
  }
  function gerakKraken(T, t, f, a, gaya = {}) {
    const ramping = gaya.ramping || 0; const halus = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
    LENGKUNG.forEach(({ o, K, P, l }, no) => {
      const irama = 1.25 + (no * 0.37 % 0.5); const awal = no * 2.4; const napas = Math.sin(t * 0.62 + no * 0.5) * 0.30; const titik = [];
      for (let i = 0; i < 8; i++) {
        const b = (i / 7) ** 1.35; const fasa = t * irama - i * 0.66 + awal;
        const keluar = b * (Math.sin(fasa) * 0.85 + Math.sin(fasa * 0.47 + 1.7) * 0.45 + napas) * (1 - ramping * 0.7);
        const samping = b * (Math.cos(fasa * 0.81 + no) * 0.75 + Math.sin(t * 0.41 + awal - i * 0.3) * 0.40) * (1 - ramping * 0.7);
        const ikal = i > 4 ? (i - 4) * 0.20 * Math.sin(t * 0.9 + awal * 1.3) : 0; // ujungnya menggulung dan membuka
        let r = K[i][0] + keluar; let y = K[i][1] + ikal + b * Math.sin(fasa + 1.2) * 0.30;
        if (ramping) { r += (K[0][0] * 0.6 + 0.28 * Math.sin(i * 0.8 - t * 9 + no) * b + 0.10 * i - r) * ramping * Math.min(1, i / 2); y += (K[0][1] - i * 1.25 - y) * ramping * Math.min(1, i / 2); }
        let q = i ? [o[0] * r + o[1] * samping, y, o[1] * r - o[0] * samping] : [...P[0]];
        if (i && gaya.seret) q = gaya.seret(q, i);
        if (i) { const s = titik[i - 1]; const v = q.map((x, k) => x - s[k]); const k = l[i] / (Math.hypot(...v) || 1); q = s.map((x, j) => x + v[j] * k); } // panjangnya tetap
        titik.push(q);
      }
      const h = gaya.genggam?.find((x) => x.no === no);
      if (h && h.maju > 0) { // ujungnya memimpin, merayap sepanjang jalur sampai melilit penuh
        const campur = halus(h.maju / 0.42); const jauh = 0.40 + 0.60 * halus((h.maju - 0.16) / 0.84);
        for (let i = 1; i < 8; i++) { const j = h.maju >= 1 ? h.jalur[i] : diJalur(h.jalur, i / 7 * jauh); const c = campur ** (1 + (7 - i) * 0.08); titik[i] = titik[i].map((x, k) => x + (j[k] - x) * c); }
      }
      titik.forEach((q, i) => T.set(q, no * 32 + i * 4)); arahkan(T, no * 32); T[no * 32 + 31] = h ? (h.puntir || 0) * halus(h.maju) : 0; // puntiran, supaya sisi luarnya menghadap depan
    });
    const k = gaya.kepala || [0, 0, 0]; // putar, angguk, miring
return [Math.sin(t * 0.55) * 0.20 + Math.sin(t * 0.23 + 1) * 0.12 + k[0], Math.sin(t * 0.8) * 0.05 + k[1], Math.sin(t * 0.43) * 0.05 + k[2],
      0.06 + Math.max(0, Math.sin(t * 0.9)) ** 4 * 0.16 + (gaya.rahang || 0)];
  }
  /** Sama dengan lentur() dan kepala() di kapal3d.js, dipakai alat/panggang-cahaya.js. */
  function lenturkan(T, ruas, p, arah) {
    const kurang = (a, b) => a.map((v, i) => v - b[i]); const kali3 = (a, k) => a.map((v) => v * k); const tambah = (...a) => [0, 1, 2].map((i) => a.reduce((s, v) => s + v[i], 0));
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const satu = (a) => kali3(a, 1 / (Math.hypot(...a) || 1)); const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (ruas < 39.5) return [p, arah]; // kepala dan rahang pada letak diam
    const no = ruas - 40; const K = Array.from({ length: 8 }, (_, i) => [...T.subarray(no * 32 + i * 4, no * 32 + i * 4 + 3)]); K.unshift(kurang(kali3(K[0], 2), K[1])); K.push(kurang(kali3(K[8], 2), K[7]));
    const t = Math.max(0, Math.min(1, -p[1] / 9)) * 7; const s = Math.min(6, Math.floor(t)); const f = t - s;
    let A = satu(kurang(K[2], K[0])); let W = [K[1][0], 0, K[1][2]]; W = satu(kurang(W, kali3(A, dot(W, A))));
    for (let i = 0; i <= s; i++) { const u = i === s ? f : 1; const v = 1 - u; const B = satu(tambah(kali3(K[i], -v * v), kali3(K[i + 1], 3 * u * u - 4 * u), kali3(K[i + 2], -3 * u * u + 2 * u + 1), kali3(K[i + 3], u * u))); W = kurang(W, kali3(tambah(A, B), dot(W, B) / Math.max(1 + dot(A, B), 0.02))); A = B; }
    W = satu(W); const Y = kali3(A, -1); const X = silang(Y, W); const v = 1 - f;
    const pusat = kali3(tambah(kali3(K[s], v ** 3), kali3(K[s + 1], 3 * f ** 3 - 6 * f * f + 4), kali3(K[s + 2], -3 * f ** 3 + 3 * f * f + 3 * f + 1), kali3(K[s + 3], f ** 3)), 1 / 6);
    return [tambah(pusat, kali3(X, p[0]), kali3(W, p[2])), tambah(kali3(X, arah[0]), kali3(Y, arah[1]), kali3(W, arah[2]))];
  }

  /* ---- Kapsul menu di halaman depan (beranda.js). Bulat, jari-jari badan 2 meter, layarnya menghadap depan (z).
     Badannya satu untuk semua menu; hiasan dan ikonnya berbeda. Bagian yang bergerak: 0 dan 1 cincin orbit,
     2 sampai 5 kelopak zirah, 6 hiasan yang berputar. ---- */
  /** Potongan cangkang bola di sekeliling sumbu z. a: sudut dari depan, b: sudut melingkar */
  const cangkang = (d, r0, r1, a0, a1, b0, b1, warna, n = 12, m = 8, serong = 0.06) => d.kulit(Array.from({ length: n + 1 }, (_, i) => {
    const di = (r, a, u) => { const b = b0 + (b1 - b0) * u; return [Math.sin(a) * Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, Math.cos(a) * r]; };
    const u = i / n; const p = Array.from({ length: m + 1 }, (_, k) => k / m); const e = serong; const tepi = i === 0 || i === n ? r1 - (r1 - r0) * 0.6 : r1;
    return [...p.map((k) => di(k === 0 || k === 1 ? tepi - e * 0.6 : tepi, a0 + (a1 - a0) * k, u)), ...p.reverse().map((k) => di(r0, a0 + (a1 - a0) * k, u))];
  }), warna, { rusuk: 0, sabuk: 0 });
  const KELOPAK = [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4];
  function kapsul(a) {
    const { bola, gelang, di, miring, tabung, bagian, batang, knalpot, kembar, telur } = a;
    bola(1.72, GELAP, { n: 28, m: 14 });
    // Layar: lensa cekung dengan bingkai baja, tempat ikon hologram
    const depan = (z, isi) => di(0, 0, z, () => miring('x', PI / 2, isi));
    depan(1.42, () => {
      tabung([[-0.2, 1.36], [0.16, 1.36], [0.30, 1.24]], 40, ABU, { rusuk: 0, sabuk: 0 });
      gelang(1.23, 0.10, 0.13, PERAK, { n: 40, y: 0.26 }); gelang(1.09, 0.035, 0.04, [1, 0.10, 0.09], { n: 40, y: 0.31, nyala: 1 });
      tabung([[0.2, 1.08], [0.29, 1.08]], 40, [0.006, 0.045, 0.13], { rusuk: 0, sabuk: 0, nyala: 1 });
      for (const [r, w] of [[0.95, 0.010], [0.60, 0.007]]) gelang(r, w, 0.005, [0.10, 0.36, 0.62], { n: 36, y: 0.30, nyala: 1 });
      for (let i = 0; i < 12; i++) miring('y', (i + 0.5) / 12 * 2 * PI, () => di(0, 0.33, 1.235, () => telur(0.045, 0.045, 0.045, HITAM, { n: 6, m: 3 }))); // baut
    });
    // Empat kelopak zirah merah, membuka saat dipilih
    KELOPAK.forEach((b, i) => bagian(2 + i, () => {
      cangkang(a, 1.80, 2.08, 0.80, 1.52, b - 0.62, b + 0.62, MERAH, 9, 5);
      cangkang(a, 2.02, 2.16, 0.90, 1.12, b - 0.40, b + 0.40, TULANG, 6, 2, 0.04);
      cangkang(a, 2.02, 2.13, 1.20, 1.25, b - 0.50, b + 0.50, HITAM, 6, 1, 0.01);
      cangkang(a, 2.02, 2.15, 1.32, 1.45, b - 0.20, b + 0.20, PERAK, 3, 2, 0.03);
      for (const s of [-0.48, 0.48]) cangkang(a, 2.03, 2.14, 1.30, 1.44, b + s - 0.06, b + s + 0.06, GELAP, 1, 1, 0.02);
    }));
    // Tulang rangka di sela kelopak, dan punggung baja
    for (let i = 0; i < 4; i++) { const b = i * PI / 2; cangkang(a, 1.68, 1.92, 0.86, 1.62, b - 0.12, b + 0.12, ABU, 2, 3); }
    for (let i = 0; i < 6; i++) cangkang(a, 1.70, 2.02, 1.66, 2.75, i * PI / 3 + 0.06, (i + 1) * PI / 3 - 0.06, i % 2 ? PERAK : GELAP, 5, 4);
    miring('x', PI / 2, () => gelang(1.90, 0.16, 0.055, PERAK, { n: 40, y: -0.03 }));
    // Penjepit di kedua sisi, poros cincin orbit
    kembar(() => di(2.05, 0, 0, () => miring('z', -PI / 2, () => { tabung([[-0.25, 0.42], [0.12, 0.42], [0.24, 0.34]], 32, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.30, 0.06, 0.05, MERAH, { n: 28, y: 0.24 }); tabung([[0.2, 0.18], [0.40, 0.14]], 24, PERAK, { rusuk: 0, sabuk: 0 }); })));
    // Pendorong roket di bawah
    di(0, -3.05, 0, () => knalpot(0.46, GELAP)); tabung([[-1.62, 0.62], [-1.80, 0.56]], 32, HITAM, { rusuk: 0, sabuk: 0 });
    for (let i = 0; i < 3; i++) miring('y', i / 3 * 2 * PI + 0.5, () => batang([0.5, -1.65, 0], [0.52, -2.35, 0], 0.05, PERAK, 0.05, 10));
    // Cincin orbit
    bagian(0, () => { gelang(2.86, 0.055, 0.13, PERAK, { n: 52 }); gelang(2.94, 0.02, 0.035, [1, 0.12, 0.10], { n: 52, nyala: 1 }); for (let i = 0; i < 3; i++) miring('y', i / 3 * 2 * PI, () => di(2.88, 0, 0, () => { telur(0.19, 0.24, 0.24, MERAH, { n: 12, m: 6 }); gelang(0.17, 0.05, 0.05, HITAM, { n: 12 }); })); });
    bagian(1, () => { gelang(3.20, 0.018, 0.018, [0.30, 0.68, 1], { n: 52, nyala: 1 }); for (let i = 0; i < 2; i++) miring('y', i * PI + 0.6, () => di(3.2, 0, 0, () => telur(0.09, 0.09, 0.09, [0.9, 0.98, 1], { n: 8, m: 5, nyala: 1 }))); });
  }

  /** Garis hologram di layar kapsul. titik: [x, y] */
  function goresan(a) {
    const z = 1.80; const C = [0.72, 0.93, 1]; const w = 0.052;
    const cakram = (x, y, r = w, n = 12) => { for (let i = 0; i < n; i++) { const t = (k) => { const s = k / n * 2 * PI; return [x + Math.cos(s) * r, y + Math.sin(s) * r, z]; }; a.segitiga([x, y, z], t(i), t(i + 1), C, 1); } };
    const garis = (titik, tutup = false) => {
      const P = tutup ? [...titik, titik[0]] : titik;
      P.forEach(([x, y], i) => {
        cakram(x, y); if (!i) return; const [p, q] = P[i - 1]; const l = Math.hypot(x - p, y - q) || 1; const [nx, ny] = [-(y - q) / l * w, (x - p) / l * w];
        const [k, m, n, o] = [[p + nx, q + ny, z], [p - nx, q - ny, z], [x - nx, y - ny, z], [x + nx, y + ny, z]]; a.segitiga(k, m, n, C, 1); a.segitiga(k, n, o, C, 1);
      });
    };
    const lengkung = (x, y, rx, ry, dari = 0, sampai = 2 * PI, miring = 0, n = 28) => { const [c, s] = [Math.cos(miring), Math.sin(miring)]; garis(Array.from({ length: n + 1 }, (_, i) => { const t = dari + (sampai - dari) * i / n; const [u, v] = [Math.cos(t) * rx, Math.sin(t) * ry]; return [x + u * c - v * s, y + u * s + v * c]; })); };
    return { garis, lengkung, cakram };
  }
  const HIASAN_KAPSUL = {
    about(a) { // lingkaran cahaya di atas tiang
      const { lengkung, garis, cakram } = goresan(a);
      cakram(0, 0.52, 0.105, 20); garis([[-0.17, 0.20], [0, 0.20], [0, -0.52]]); garis([[-0.22, -0.52], [0.22, -0.52]]); lengkung(0, 0, 0.86, 0.86, 0.35, PI - 0.35); lengkung(0, 0, 0.86, 0.86, PI + 0.35, 2 * PI - 0.35);
      a.batang([0, 1.6, -0.2], [0, 2.85, -0.2], 0.09, PERAK, 0.05); a.di(0, 1.86, -0.2, () => a.gelang(0.16, 0.08, 0.10, MERAH, { n: 24 }));
      a.bagian(6, () => a.di(0, 2.75, -0.2, () => { a.gelang(0.92, 0.05, 0.07, PERAK, { n: 56 }); a.gelang(1.0, 0.02, 0.03, [0.35, 0.75, 1], { n: 56, nyala: 1 }); for (let i = 0; i < 3; i++) a.miring('y', i / 3 * 2 * PI, () => a.batang([0, 0, 0], [0.9, 0, 0], 0.03, ABU, 0.03, 8)); }));
    },
    profile(a) { // helm: jambul dan pelindung bahu
      const { lengkung, garis } = goresan(a);
      lengkung(0, 0.28, 0.29, 0.33); lengkung(0, -0.72, 0.62, 0.62, 0.16 * PI, 0.84 * PI); garis([[-0.24, 0.30], [0.24, 0.30]]);
      a.miring('y', PI / 2, () => { a.lempeng([[-1.5, 1.62], [0.5, 1.9], [0.15, 2.35], [-1.7, 2.75], [-1.95, 2.2]], 0.10, MERAH); a.lempeng([[-1.35, 1.75], [0.25, 2.0], [0.02, 2.2], [-1.4, 2.42]], 0.16, TULANG); });
      a.kembar(() => a.di(1.55, 1.42, 0, () => a.miring('z', -0.72, () => { a.badan([[-0.25, 0.52, 0.62], [0.05, 0.62, 0.72], [0.42, 0.42, 0.50]], { depan: MERAH, samping: MARUN, belakang: GELAP }); a.pelat(-0.28, -0.05, 0.28, 0.24, 0.66, 0.08, TULANG); })));
    },
    portfolio(a) { // sayap panel surya
      const { garis } = goresan(a);
      for (const [x, y] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]]) garis([[x - 0.27, y - 0.27], [x + 0.27, y - 0.27], [x + 0.27, y + 0.27], [x - 0.27, y + 0.27]], true);
      a.kembar(() => { a.batang([2.3, 0, -0.1], [3.2, 0, -0.1], 0.09, PERAK); a.di(0, 0, -0.1, () => {
        a.pelat(3.1, -1.0, 4.9, 1.0, 0.0, 0.07, GELAP); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) a.pelat(3.2 + i * 0.555, -0.92 + k * 0.468, 3.70 + i * 0.555, -0.50 + k * 0.468, 0.07, 0.03, [0.02, 0.09, 0.34]);
        a.pelat(3.02, -1.1, 3.14, 1.1, 0.02, 0.12, MERAH); a.pelat(4.88, -1.1, 5.0, 1.1, 0.02, 0.12, PERAK); }); });
    },
    contact(a) { // piringan antena
      const { garis } = goresan(a);
      garis([[-0.62, -0.42], [0.62, -0.42], [0.62, 0.42], [-0.62, 0.42]], true); garis([[-0.60, 0.38], [0, -0.10], [0.60, 0.38]]);
      a.batang([0, 1.6, -0.3], [0, 2.2, -0.3], 0.12, PERAK);
      a.bagian(6, () => a.di(0, 2.45, -0.3, () => a.miring('x', 0.95, () => { a.tabung([[0, 0.18], [0.10, 0.55], [0.30, 0.95], [0.52, 1.18], [0.56, 1.20], [0.50, 1.10], [0.32, 0.88], [0.16, 0.50], [0.10, 0.1]], 48, TULANG, { rusuk: 0, sabuk: 0 }); a.gelang(1.19, 0.05, 0.05, MERAH, { n: 56, y: 0.55 }); a.batang([0, 0.1, 0], [0, 0.95, 0], 0.035, ABU, 0.03, 8); a.di(0, 1.0, 0, () => a.telur(0.12, 0.12, 0.12, [1, 0.30, 0.12], { n: 14, m: 8, nyala: 1 })); })));
      a.kembar(() => a.batang([1.0, 1.55, -0.4], [1.35, 2.7, -0.7], 0.035, PERAK, 0.012, 8));
    },
    multiverse(a) { // dua gelang gerbang yang bersilangan
      const { lengkung, cakram } = goresan(a);
      for (const m of [0, PI / 3, -PI / 3]) lengkung(0, 0, 0.86, 0.32, 0, 2 * PI, m, 40); cakram(0, 0, 0.13, 20);
      a.bagian(6, () => { for (const m of [PI / 4, -PI / 4]) a.miring('z', m, () => { a.gelang(2.46, 0.07, 0.17, MARUN, { n: 44 }); a.gelang(2.55, 0.02, 0.05, [1, 0.28, 0.10], { n: 44, nyala: 1 }); for (let i = 0; i < 6; i++) a.miring('y', i * PI / 3, () => a.di(2.48, 0, 0, () => a.telur(0.13, 0.22, 0.16, PERAK, { n: 8, m: 5 }))); }); });
    },
    shoutbox(a) { // delapan duri bintang
      const { lengkung, garis } = goresan(a);
      const m = PI / 4; for (const s of [-1, 1]) { lengkung(s * 0.33, s * 0.33, 0.42, 0.24, m + (s > 0 ? -0.72 * PI : 0.28 * PI) - m, m + (s > 0 ? 0.72 * PI : 1.72 * PI) - m, m); } garis([[-0.22, -0.22], [0.22, 0.22]]);
      a.bagian(6, () => { for (let i = 0; i < 8; i++) a.miring('z', i * PI / 4, () => { const p = i % 2 ? 2.75 : 3.45; a.batang([0, 2.0, -0.25], [0, 2.3, -0.25], 0.22, HITAM); a.batang([0, 2.25, -0.25], [0, p, -0.25], 0.20, i % 2 ? PERAK : MERAH, 0.015, 12); }); });
    },
  };
  const KAPSUL = [kapsul, ...Object.values(HIASAN_KAPSUL)].map((f) => (alat) => f(perlengkap(alat)));
  /** t: detik; f: sudut putaran; buka 0-1: kelopak zirah merekah; no: urutan menu */
  function gerakKapsul(T, t, f, buka, no) {
    T.set(rangkai(RZ(0.30 + 0.10 * Math.sin(t * 0.5 + no)), RX(0.34 + 0.12 * Math.sin(t * 0.37 + no * 2)), RY(f)), 0);
    T.set(rangkai(RZ(-0.52), RX(0.20 + 0.10 * Math.sin(t * 0.43 + no)), RY(-f * 0.7)), 16);
    KELOPAK.forEach((b, i) => { const j = buka * 0.55 + 0.03 * (1 + Math.sin(t * 1.1 + i * 1.6 + no)); T.set(rangkai(pindah(Math.cos(b) * j, Math.sin(b) * j, -buka * 0.22), RZ(buka * 0.16)), (2 + i) * 16); });
    T.set(no === 4 ? rangkai(RX(0.35), RY(f * 0.8)) : no === 5 ? RZ(f * 0.35) : no === 3 ? poros([0, 2.3, -0.3], RY(Math.sin(t * 0.6) * 0.9)) : poros([0, 0, -0.2], RY(f * 0.9)), 6 * 16);
  }

  const NAMA = ['Veronica', 'Rampart', 'Bastion', 'Nova', 'Titan', 'Viper', 'Orbit', 'Kraken'];
  const RANCANGAN = [null, rampart, bastion, nova, titan, viper, orbit, kraken].map((f) => f && ((alat) => f(perlengkap(alat))));
  // Besar relatif, supaya semua tampak seimbang di formasi
  const RANCANG_PILOT = (alat) => pilot(perlengkap(alat));
  const BESAR = [1, 1.02, 0.96, 1.06, 1, 1, 1, 0.98];

  /** Cincin landasan menyala, dibagi oleh semua robot. */
  /** Percikan energi: serpih menyala yang menyebar dari pusat; dibesarkan dan dipudarkan oleh beranda.js. */
  function percik({ segitiga, acak }) {
    for (let i = 0; i < 90; i++) {
      const a = acak() * 2 * PI; const y = acak() * 2 - 1; const m = Math.sqrt(1 - y * y); const v = [Math.cos(a) * m, y, Math.sin(a) * m]; const r = 0.35 + acak() * 0.65; const l = 0.05 + acak() * 0.13;
      const x = [-v[1], v[0], 0.2]; const e = 0.010 + acak() * 0.014; const di = (q, k) => v.map((n, j) => n * q + x[j] * k);
      const warna = acak() > 0.45 ? [1, 0.24, 0.20] : acak() > 0.4 ? [0.5, 0.8, 1] : [1, 0.75, 0.5]; segitiga(di(r - l, 0), di(r, e), di(r, -e), warna, 1); segitiga(di(r, e), di(r + l * 0.4, 0), di(r, -e), warna, 1);
    }
  }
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
  return { ROKET_RAMPART, PANGGANG_RAMPART, NAMA, RANCANGAN, BESAR, cincin, percik, pilot: RANCANG_PILOT, GERAK, SIKAP, gerakPilot, DUDUKAN, SATU, LENGKUNG, lenturkan, KAPSUL, gerakKapsul, perlengkap, matriks: { kali, pindah, RX, RY, RZ, rangkai, poros } };
})();
