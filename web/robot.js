/* Rancangan dan gerakan delapan robot di menu Portfolio. Robot 1 adalah VERONICA sendiri (kapal3d.js).
   Semua robot memakai merah dan perak VERONICA; warna khas masing-masing hanya pendamping.
   NOVA dan pilotnya lebih gelap: perak, hitam, abu, marun, dengan oranye sebagai aksen.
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
    return { ...d, mulus, lonjong, telur, selang, busur, di, miring, kembar, keliling, badan, pelat, lempeng, bola, gelang, batang, sendi, api, knalpot, mesin };
  }

  const BAJA = [0.34, 0.36, 0.41]; const ARANG = [0.075, 0.080, 0.10]; const BARA_API = [1, 0.42, 0.12];
  /** Perincian zirah yang dipakai bersama RAMPART dan BASTION. */
  function zirah(a) {
    const { badan, pelat, di, miring, gelang, tabung, keliling, api } = a;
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
    return { baut, panel, kisi, mesinRoket };
  }

  /* ---- 2. RAMPART: kapal angkut berat tiga lambung. Kedua roket sampingnya bisa lepas dan punya lengan penjepit.
     Bagian: 0-1 roket samping, 2 kipas reaktor, 3-4 lengan atas, 5-6 lengan bawah, 7-8 capit, 9-10 percikan las,
     11-12 pelat perak di sisi lambung, 13-14 sirip roket. Ganjil/kanan (x positif) lebih dulu.
     Lengan, capit, dan percikan dibangun di titik asal sepanjang +y; letaknya dari gerakRampart ---- */
  const LENGAN_RAMPART = [2.5, 2.3, 1.15]; const ROKET_RAMPART = 3.35;
  function rampart(a) {
    const { badan, pelat, kembar, di, miring, batang, gelang, tabung, bola, bagian, keliling, selang, lempeng, api, segitiga, acak } = a;
    const TUA = [0.19, 0.009, 0.014]; const BATA = [0.26, 0.012, 0.018]; const BESI = [0.27, 0.285, 0.325]; const TERANG = [0.40, 0.42, 0.47];
    const { baut, panel, kisi, mesinRoket } = zirah(a);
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

  /* ---- 3. BASTION: benteng terbang bermata biru. Kedua meriamnya bisa lepas dan menjepit kartu; petir menggantikan tempatnya di bahu.
     Bagian: 0-1 meriam, 2-3 kipas turbin, 4-5 tinju pemancar, 6-7 petir, 8 cincin landasan biru, 9 inti reaktor,
     10 kabel daya di bawah kartu, 11-12 penjepit meriam, 13-14 corong meriam, 15 badan. Kanan (x positif) lebih dulu. ---- */
  const MERIAM = 5.8; const TINJU = 6.25; const BAHU_BASTION = 2.0; const ENGSEL_CORONG = -2.35;
  const bastion = (a) => a.bagian(15, () => bangunBastion(a)); // badannya bagian 15, supaya tidak terkena cahaya inti VERONICA
  function bangunBastion(a) {
    const { badan, pelat, kembar, di, miring, batang, gelang, tabung, bola, lempeng, bagian, keliling, selang, segitiga, acak } = a; const { baut, panel, kisi, mesinRoket } = zirah(a);
    const CAT = [0.37, 0.012, 0.022]; const TUA = [0.20, 0.009, 0.015]; const PERUNGGU = [0.33, 0.185, 0.066]; const KUSAM = [0.17, 0.10, 0.042]; const SIAN = [0.22, 0.66, 1]; const TERANG = [0.72, 0.93, 1];
    /** Bidang datar yang menyala. */
    const lampu = (t, z, warna = SIAN) => { for (let i = 1; i < t.length - 1; i++) segitiga([...t[0], z], [...t[i], z], [...t[i + 1], z], warna, 1); };

    // Badan: kepala lebar, menyempit ke bawah
    badan([[-4.80, 0.78, 0.52], [-4.35, 1.22, 0.90], [-1.0, 1.50, 1.18], [1.8, 1.82, 1.32], [3.3, 1.94, 1.30], [4.25, 1.55, 1.06], [4.95, 0.98, 0.72], [5.05, 0.82, 0.60]], { depan: TUA, samping: CAT, belakang: ARANG, sudut: CAT }, 0.46);
    // Kepala: ubun-ubun baja, alis, mata, pipi, dan hidung
    di(0, 3.55, 1.26, () => miring('x', -0.25, () => {
      kembar(() => { lempeng([[0.40, 0.92], [0.98, 0.72], [1.30, 0.18], [1.12, 0.10], [0.06, -0.34], [0.06, 0.30], [0.34, 0.42]], 0.15, CAT, 0.06); pelat(0.72, 0.24, 0.98, 0.32, 0.20, 0.02, HITAM); baut(0.86, 0.54, 0.19, 0.045); });
      pelat(-0.32, 0.50, 0.32, 1.06, 0.02, 0.20, BAJA); pelat(-0.20, 0.62, 0.20, 0.94, 0.20, 0.05, ABU);
    }));
    di(0, 4.62, 0.90, () => miring('x', -0.50, () => { pelat(-0.34, -0.10, 0.34, 0.40, 0, 0.14, BAJA); kembar(() => pelat(0.42, -0.14, 0.86, 0.34, 0, 0.08, CAT)); }));
    kembar(() => {
      lempeng([[0.06, 3.32], [1.24, 3.78], [1.40, 3.30], [0.95, 2.72], [0.06, 2.72]], 0.05, HITAM, 1.31);
      lampu([[0.36, 3.12], [1.14, 3.46], [1.20, 3.26], [0.54, 2.94]], 1.385); lampu([[0.44, 3.11], [1.10, 3.40], [1.13, 3.31], [0.55, 3.02]], 1.395, TERANG);
      lempeng([[0.58, 2.86], [1.24, 3.16], [1.46, 2.82], [1.40, 2.10], [1.16, 2.02], [0.84, 2.60]], 0.14, CAT, 1.36); baut(1.24, 2.62, 1.49, 0.045); batang([0.46, 2.92, 1.36], [0.82, 2.58, 1.40], 0.035, BAJA, 0.035, 8);
    });
    lempeng([[-0.20, 3.30], [0.20, 3.30], [0.42, 2.82], [0.24, 2.52], [-0.24, 2.52], [-0.42, 2.82]], 0.15, CAT, 1.38); pelat(-0.10, 2.62, 0.10, 2.95, 1.52, 0.03, TUA);
    // Reaktor
    di(0, 1.45, 1.24, () => {
      badan([[-1.22, 0.55, 0.12], [-0.60, 1.18, 0.14], [0.60, 1.18, 0.14], [1.16, 0.60, 0.12]], ARANG, 0.2);
      miring('x', PI / 2, () => {
        gelang(1.02, 0.10, 0.12, BAJA, { n: 56, y: 0.16 }); gelang(0.86, 0.06, 0.16, ARANG, { n: 56, y: 0.18 }); gelang(0.77, 0.022, 0.05, SIAN, { n: 56, y: 0.30, nyala: 1 }); gelang(0.68, 0.05, 0.12, ABU, { n: 48, y: 0.20 }); tabung([[0.10, 0.66], [0.15, 0.64]], 40, HITAM, { rusuk: 0, sabuk: 0 });
        keliling(12, (i) => { badan([[0.16, 0.085, 0.07, 0, 1.02], [0.32, 0.07, 0.055, 0, 1.02]], i % 3 ? ARANG : PERAK); });
      });
    });
    bagian(9, () => di(0, 1.45, 1.42, () => miring('x', PI / 2, () => {
      keliling(9, () => badan([[0.02, 0.055, 0.13, 0, 0.47], [0.06, 0.045, 0.12, 0, 0.47]], SIAN)); gelang(0.31, 0.03, 0.05, TERANG, { n: 32, y: 0.07, nyala: 1 }); gelang(0.60, 0.018, 0.03, SIAN, { n: 40, y: 0.06, nyala: 1 });
      tabung([[0.05, 0.27], [0.09, 0.25], [0.10, 0.01]], 28, TERANG, { rusuk: 0, sabuk: 0, nyala: 1 });
    })));
    // Lima ruas dada bertumpuk
    for (let i = 0; i < 5; i++) {
      const w = 0.94 - i * 0.055; di(0, 0.12 - i * 0.80, 1.27 - i * 0.075, () => miring('x', 0.10, () => {
        lempeng([[-w, 0], [w, 0], [w + 0.10, -0.26], [0.40, -0.76], [-0.40, -0.76], [-w - 0.10, -0.26]], 0.13, i % 2 ? [0.32, 0.011, 0.020] : CAT, 0.04, 0.93); pelat(-0.26, -0.60, 0.26, -0.54, 0.165, 0.015, HITAM); kembar(() => baut(w - 0.10, -0.16, 0.165, 0.035));
      }));
    }
    kembar(() => {
      // Rusuk serong: kisi biru, panel, dan piston
      di(1.27, -0.45, 0.94, () => miring('y', 0.80, () => { pelat(-0.27, -0.62, 0.27, 0.62, 0, 0.07, ARANG); for (let i = 0; i < 4; i++) lampu([[-0.19, -0.44 + i * 0.27], [0.19, -0.34 + i * 0.27], [0.19, -0.20 + i * 0.27], [-0.19, -0.30 + i * 0.27]], 0.085); }));
      di(1.16, -2.4, 0.84, () => miring('y', 0.80, () => miring('x', 0.07, () => { panel(-0.25, -0.35, 0.25, 1.05, 0, CAT); panel(-0.24, -1.55, 0.24, -0.45, -0.02, CAT); }))); di(1.52, 1.4, 1.0, () => miring('y', 0.80, () => { panel(-0.27, -0.95, 0.27, 0.10, 0, CAT); }));
      batang([1.00, 0.30, 1.16], [0.94, -0.45, 1.18], 0.055, BAJA, 0.055, 10);
      di(1.50, -2.0, 0, () => miring('y', PI / 2, () => miring('x', 0.08, () => { panel(-0.55, -1.7, 0.55, -0.75, -0.06, CAT); kisi(-0.5, 0.75, 0.5, 1.7, -0.02, 5, ABU); })));
      di(0.55, 0, -1.02, () => miring('y', PI, () => { panel(-0.42, -3.6, 0.42, -1.4, 0, TUA); panel(-0.42, -1.2, 0.42, 1.4, 0.14, TUA); kisi(-0.4, 1.7, 0.4, 3.2, 0.24, 6); }));
      lempeng([[1.20, -3.0], [1.95, -3.95], [2.05, -4.75], [1.80, -4.60], [1.15, -4.45]], 0.13, CAT, -0.15);
    });
    pelat(-0.24, -4.28, 0.24, -3.62, 0.98, 0.26, PERUNGGU); pelat(-0.13, -4.12, 0.13, -3.80, 1.22, 0.05, KUSAM); di(0, -4.55, 0.74, () => miring('x', 0.6, () => kisi(-0.60, -0.24, 0.60, 0.22, 0, 3, ABU)));

    kembar((s) => {
      // Bahu perunggu dengan jendela mesin
      const y0 = BAHU_BASTION; batang([1.6, y0, 0], [2.15, y0, 0], 0.70, ARANG, 0.70, 28);
      badan([[y0 - 1.30, 0.80, 0.62, 2.92], [y0 - 1.0, 1.04, 0.92, 2.92], [y0 + 0.95, 1.04, 0.92, 2.88], [y0 + 1.28, 0.78, 0.62, 2.84]], { depan: PERUNGGU, samping: PERUNGGU, belakang: KUSAM, sudut: [0.40, 0.23, 0.085] }, 0.40);
      di(2.90, y0, 0.92, () => {
        pelat(-0.70, -0.56, 0.72, 0.52, 0, 0.09, KUSAM); pelat(-0.60, -0.45, 0.62, 0.41, 0.08, 0.03, HITAM);
        for (const [y, r] of [[-0.24, 0.10], [0.02, 0.13], [0.26, 0.08]]) { batang([-0.60, y, 0.14], [0.60, y, 0.14], r, BAJA, r, 14); for (const x of [-0.34, 0.02, 0.38]) batang([x - 0.05, y, 0.14], [x + 0.05, y, 0.14], r * 1.35, ARANG, r * 1.35, 14); }
        for (const x of [-0.56, 0.58]) for (const y of [-0.78, 0.72]) baut(x, y, 0.02, 0.085, KUSAM); pelat(-0.34, 0.62, 0.34, 0.78, 0, 0.06, KUSAM); pelat(-0.34, -0.86, 0.34, -0.70, 0, 0.06, KUSAM);
      });
      for (let i = 0; i < 6; i++) di(2.42 + i * 0.18, y0 + 1.24, 0, () => badan([[-0.06, 0.055, 0.50], [0.14, 0.045, 0.44]], ARANG));
      batang([3.86, y0, 0], [4.08, y0, 0], 0.62, ARANG, 0.56, 28); batang([4.02, y0, 0], [4.12, y0, 0], 0.44, BAJA, 0.44, 28); di(4.08, y0, 0, () => bola(0.30, SIAN, { n: 18, m: 10, nyala: 1 }));

      // Turbin perunggu
      const TX = 3.12; batang([1.35, -1.95, 0.1], [2.1, -1.95, 0.1], 0.42, ARANG, 0.42, 24); for (const x of [1.55, 1.78]) batang([x, -1.95, 0.1], [x + 0.12, -1.95, 0.1], 0.54, BAJA, 0.54, 28);
      di(TX, -1.95, 0.15, () => {
        tabung([[1.58, 0.98], [1.42, 1.18], [1.10, 1.25]], 36, KUSAM, { rusuk: 0, sabuk: 0.5 }); tabung([[1.06, 1.27], [0.92, 1.33], [0.05, 1.36], [-0.55, 1.28]], 36, PERUNGGU, { rusuk: 0, sabuk: 0.6 }); tabung([[-0.60, 1.24], [-1.10, 1.06], [-1.34, 0.80]], 36, [0.44, 0.19, 0.06], { rusuk: 0, sabuk: 0.6 });
        gelang(1.30, 0.045, 0.07, ARANG, { n: 48, y: 1.08 }); gelang(1.27, 0.045, 0.06, ARANG, { n: 48, y: -0.58 }); gelang(0.95, 0.07, 0.09, BAJA, { n: 48, y: 1.58 }); tabung([[1.44, 0.90], [1.40, 0.30]], 32, HITAM, { rusuk: 0, sabuk: 0 }); gelang(0.80, 0.03, 0.03, SIAN, { n: 40, y: 1.50, nyala: 1 });
        keliling(12, () => { pelat(-0.07, 1.16, 0.07, 1.36, 1.17, 0.05, ARANG); }); keliling(6, () => { pelat(-0.42, 0.62, 0.42, 0.70, 1.345, 0.015, HITAM); baut(0.30, 0.42, 1.35, 0.045, KUSAM); }, 0.3);
        // Sirip kemudi: depan, luar, dan belakang
        for (const u of [0, PI / 2, PI]) miring('y', u + 0.12, () => { pelat(-0.26, -0.35, 0.26, 0.30, 1.32, 0.14, KUSAM); batang([-0.24, -0.02, 1.50], [0.24, -0.02, 1.50], 0.075, BAJA, 0.075, 12); di(0, -0.05, 1.46, () => miring('x', -0.20, () => { lempeng([[-0.30, 0.02], [0.30, 0.02], [0.38, -0.85], [0.16, -1.72], [-0.16, -1.72], [-0.38, -0.85]], 0.09, PERUNGGU, 0, 0.9); pelat(-0.15, -1.15, 0.15, -0.30, 0.08, 0.04, KUSAM); })); });
        keliling(10, () => batang([0, -1.22, 0.80], [0, -1.86, 0.66], 0.055, BAJA, 0.055, 8)); tabung([[-1.3, 0.70], [-1.9, 0.56]], 28, HITAM, { rusuk: 0, sabuk: 0 }); di(0, -3.22, 0, () => mesinRoket(0.76));
      });
      bagian(s > 0 ? 2 : 3, () => di(TX, -1.95, 0.15, () => { keliling(9, () => di(0, 1.50, 0, () => miring('z', 0.5, () => badan([[-0.02, 0.11, 0.26, 0, 0.56], [0.02, 0.09, 0.25, 0, 0.56]], BAJA)))); tabung([[1.42, 0.40], [1.62, 0.36], [1.88, 0.20], [2.02, 0.04]], 24, ABU, { rusuk: 0, sabuk: 0.4 }); }));

      // Meriam berlaras empat
      bagian(s > 0 ? 0 : 1, () => {
        for (const z of [-0.32, 0.32]) { batang([4.02, y0 + 0.36, z], [MERIAM - 0.6, y0 + 0.16, z], 0.12, ARANG, 0.12, 12); batang([4.5, y0 + 0.28, z], [MERIAM - 0.6, y0 + 0.16, z], 0.075, PERAK, 0.075, 10); }
        batang([4.02, y0 - 0.42, 0.1], [MERIAM - 0.5, y0 - 0.80, 0.1], 0.19, ABU, 0.17, 16); for (let i = 0; i < 4; i++) { const x = 4.25 + i * 0.22; const y = y0 - 0.42 - (x - 4.02) * 0.30; batang([x, y, 0.1], [x + 0.09, y - 0.027, 0.1], 0.25, i % 2 ? BAJA : ARANG, 0.25, 16); }
        di(MERIAM, 0, 0, () => {
          badan([[-2.45, 0.40, 0.42], [-2.0, 0.58, 0.58], [-0.5, 0.86, 0.84], [1.4, 0.94, 0.92], [2.3, 0.82, 0.80], [2.75, 0.54, 0.54]], { depan: ARANG, samping: CAT, belakang: TUA, sudut: TUA }, 0.40);
          kembar(() => {
            di(0, 1.4, 0.92, () => { lempeng([[0.10, 1.05], [0.42, 1.00], [0.76, 0.30], [0.72, -0.40], [0.34, -0.86], [0.10, -0.72]], 0.13, CAT, 0, 0.92); lampu([[0.38, 0.12], [0.60, 0.34], [0.62, 0.20], [0.42, -0.02]], 0.14); });
            di(0, -0.4, 0.88, () => miring('x', 0.14, () => { lempeng([[0.10, 0.50], [0.46, 0.62], [0.74, 0.15], [0.60, -0.80], [0.30, -1.50], [0.10, -1.50]], 0.13, CAT, 0, 0.92); baut(0.46, 0.10, 0.13, 0.04); }));
            lempeng([[0.80, 0.10], [0.98, 0.36], [0.98, -0.52], [0.76, -1.15], [0.70, -0.60]], 0.24, PERUNGGU, 0.20, 0.9); di(0.94, 1.3, 0, () => miring('y', PI / 2, () => { panel(-0.46, -0.55, 0.46, 0.62, -0.02, CAT); })); di(0.80, -0.9, 0, () => miring('y', PI / 2, () => kisi(-0.36, -0.55, 0.36, 0.25, -0.02, 4, ABU)));
          });
          pelat(-0.22, 0.12, 0.22, 0.56, 0.92, 0.20, BAJA); pelat(-0.12, 0.22, 0.12, 0.46, 1.10, 0.05, ARANG); pelat(-0.24, -2.10, 0.24, -1.92, 0.56, 0.09, ARANG); lampu([[-0.18, -2.05], [0.18, -2.05], [0.18, -1.97], [-0.18, -1.97]], 0.665);
          di(0, 0, -0.92, () => miring('y', PI, () => { panel(-0.5, -0.4, 0.5, 1.2, -0.02, CAT); kisi(-0.4, 1.35, 0.4, 2.1, -0.06, 4); }));
          tabung([[2.60, 0.62], [2.86, 0.60], [2.92, 0.50]], 28, ARANG, { rusuk: 0, sabuk: 0.4 });
          for (const x of [-0.31, 0.31]) for (const z of [-0.31, 0.31]) di(x, 0, z, () => {
            tabung([[2.7, 0.16], [3.55, 0.15]], 14, HITAM, { rusuk: 0, sabuk: 0 }); for (let i = 0; i < 5; i++) gelang(0.175, 0.035, 0.045, i % 2 ? ABU : BAJA, { n: 16, y: 2.98 + i * 0.13 });
            tabung([[3.58, 0.20], [3.66, 0.24], [3.92, 0.24], [4.0, 0.19]], 18, PERUNGGU, { rusuk: 0, sabuk: 0.4 }); tabung([[4.0, 0.105], [5.55, 0.105]], 14, SIAN, { rusuk: 0, sabuk: 0, nyala: 1 });
            keliling(3, () => batang([0, 3.95, 0.16], [0, 5.6, 0.16], 0.030, ABU, 0.030, 6), 0.5); gelang(0.16, 0.03, 0.05, ARANG, { n: 16, y: 4.75 });
            tabung([[5.50, 0.17], [5.58, 0.205], [6.02, 0.205], [6.08, 0.17], [6.42, 0.17], [6.48, 0.20], [6.72, 0.20], [6.72, 0.11], [6.40, 0.10]], 18, GELAP, { rusuk: 0, sabuk: 0.6 });
          });
        });
      });
      bagian(s > 0 ? 13 : 14, () => di(MERIAM, ENGSEL_CORONG, 0, () => { bola(0.40, ARANG, { n: 20, m: 12 }); gelang(0.40, 0.05, 0.08, BAJA, { n: 28 }); di(0, -1.28, 0, () => mesinRoket(0.46)); }));
      // Penjepit di sisi dalam meriam: rahang depan dan belakang mengapit tepi kartu
      bagian(s > 0 ? 11 : 12, () => di(MERIAM, 0.35, 0, () => {
        badan([[-0.42, 0.34, 0.42, -1.10], [0.42, 0.34, 0.42, -1.10]], { depan: ARANG, samping: ABU, sudut: BAJA }, 0.3); batang([-1.20, -0.62, 0], [-1.20, 0.62, 0], 0.17, BAJA, 0.17, 18);
        for (const z of [-0.42, 0.42]) { badan([[-0.44, 0.52, 0.10, -1.72, z], [0.44, 0.52, 0.10, -1.72, z]], { depan: PERAK, samping: ABU, sudut: PUTIH }, 0.5); } pelat(-2.12, -0.24, -1.42, 0.24, 0.52, 0.05, ARANG); lampu([[-2.02, -0.05], [-1.52, -0.05], [-1.52, 0.05], [-2.02, 0.05]], 0.585);
      }));

      // Tinju pemancar: muncul di ujung petir saat meriamnya pergi. Yang kiri punya pendorong, yang kanan menahan tepi kartu
      bagian(s > 0 ? 4 : 5, () => { // disusun dengan sisi luarnya ke bawah, supaya apinya searah; diputar oleh gerakBastion
        const P = (t) => t.map(([x, y, z]) => [y, -x, z]); selang(P([[-0.45, -0.85, 0.35], [-0.85, -1.45, 0.45], [-1.45, -1.35, 0.42], [-1.95, -0.60, 0.40]]), 0.065, HITAM, { n: 9, m: 6 }); selang(P([[-0.30, -0.95, 0.10], [-0.75, -1.75, 0.20], [-1.60, -1.60, 0.25], [-2.05, -0.55, 0.20]]), 0.05, TUA, { n: 9, m: 6 });
        miring('x', PI, () => {
          tabung([[-0.62, 0.92], [-0.50, 1.14], [0.20, 1.20], [0.72, 0.98], [1.05, 0.62], [1.12, 0.30]], 10, CAT, { rusuk: 0.6, sabuk: 0.6 }); tabung([[-0.62, 0.92], [-0.66, 0.80], [-0.36, 0.70], [-0.30, 0.02]], 30, ARANG, { rusuk: 0, sabuk: 0.4 });
          miring('x', PI, () => { gelang(0.74, 0.06, 0.08, BAJA, { n: 36, y: 0.66 }); gelang(0.52, 0.04, 0.05, SIAN, { n: 36, y: 0.48, nyala: 1 }); di(0, 0.36, 0, () => bola(0.40, TERANG, { n: 24, m: 12, gepeng: 0.6, nyala: 1 })); keliling(6, () => badan([[0.42, 0.11, 0.10, 0, 0.80], [0.84, 0.08, 0.07, 0, 0.72]], BAJA)); });
          keliling(5, () => { pelat(-0.30, -0.36, 0.30, 0.12, 1.13, 0.10, CAT); pelat(-0.16, 0.30, 0.16, 0.62, 1.04, 0.06, PERUNGGU); baut(0, -0.12, 1.22, 0.06); }, PI / 10);
          if (s < 0) { tabung([[0.95, 0.66], [1.20, 0.60]], 28, ARANG, { rusuk: 0, sabuk: 0.4 }); di(0, 2.05, 0, () => miring('x', PI, () => mesinRoket(0.50))); } else { tabung([[1.0, 0.50], [1.35, 0.42], [1.42, 0.55], [1.55, 0.55]], 28, ABU, { rusuk: 0, sabuk: 0.4 }); keliling(4, () => badan([[1.35, 0.16, 0.08, 0, 0.62], [1.85, 0.12, 0.06, 0, 0.55]], BAJA), 0.4); }
        });
      });
      // Petir: beberapa untai bergerigi, diputar acak oleh gerakBastion
      bagian(s > 0 ? 6 : 7, () => {
        const x0 = 4.15; const l = TINJU - 0.45 - x0;
        for (let i = 0; i < 9; i++) { const u0 = i / 9 * 2 * PI + acak(); const n = 8; const besar = i < 3 ? 0.20 : 0.34 + acak() * 0.30; const P = Array.from({ length: n + 1 }, (_, k) => { const u = k / n; const r = Math.sin(PI * u) ** 0.6 * besar * (0.45 + acak()); const q = u0 + (acak() - 0.5) * 1.6; return [x0 + l * (u + (k % n ? (acak() - 0.5) * 0.08 : 0)), y0 + Math.cos(q) * r, Math.sin(q) * r]; });
          for (let k = 0; k < n; k++) batang(P[k], P[k + 1], i < 3 ? 0.06 : 0.035, i < 3 ? TERANG : SIAN, i < 3 ? 0.06 : 0.035, 5); for (let k = 0; k < n; k++) { const [p, q] = [P[k], P[k + 1]]; for (const [e, z] of [[0.085, 0], [0, 0.085]]) { segitiga([p[0], p[1] - e, p[2] - z], [q[0], q[1] - e, q[2] - z], [q[0], q[1] + e, q[2] + z], i < 3 ? TERANG : SIAN, 1); segitiga([p[0], p[1] - e, p[2] - z], [q[0], q[1] + e, q[2] + z], [p[0], p[1] + e, p[2] + z], i < 3 ? TERANG : SIAN, 1); } } }
      });
    });

    // Cincin landasan biru, menyala saat BASTION berjaga di samping kartu
    bagian(8, () => {
      const lingkar = (r0, r1, warna, dari = 0, sampai = 72) => { for (let i = dari; i < sampai; i++) { const [p, q] = [i, i + 1].map((k) => k / 72 * 2 * PI); const t = (r, u) => [Math.cos(u) * r, -7.2, Math.sin(u) * r]; segitiga(t(r0, p), t(r1, p), t(r0, q), warna, 1); segitiga(t(r1, p), t(r1, q), t(r0, q), warna, 1); } };
      lingkar(5.55, 5.82, [0.16, 0.62, 1]); lingkar(5.10, 5.15, [0.10, 0.34, 0.62]); for (let i = 0; i < 6; i++) { lingkar(4.2, 4.42, [0.12, 0.36, 0.60], i * 12 + 2, i * 12 + 9); lingkar(2.3, 2.42, [0.10, 0.30, 0.52], i * 12 + 6, i * 12 + 10); } lingkar(3.3, 3.36, [0.12, 0.40, 0.70]);
    });
    // Kabel daya di bawah kartu: titik asalnya di tengah tepi bawah kartu
    bagian(10, () => {
      lempeng([[-2.3, 0.22], [2.3, 0.22], [1.7, -0.42], [-1.7, -0.42]], 0.28, ARANG, 0, 0.92); lempeng([[-1.6, 0.10], [1.6, 0.10], [1.25, -0.28], [-1.25, -0.28]], 0.12, ABU, 0.26, 0.92); lampu([[-0.9, -0.03], [0.9, -0.03], [0.8, -0.13], [-0.8, -0.13]], 0.40);
      kembar(() => {
        const P = [[1.75, -0.15, 0.05], [2.5, -0.62, 0.15], [3.5, -0.72, 0.15], [4.6, -0.40, 0.1], [6.0, -0.75, 0]]; selang(P, 0.13, SIAN, { n: 12, m: 7, nyala: 1 }); selang(P.map(([x, y, z]) => [x, y - 0.02, z - 0.03]), 0.18, ARANG, { n: 10, m: 7 });
        selang([[1.6, -0.3, 0.1], [2.6, -1.05, 0.2], [3.9, -1.15, 0.2], [5.1, -0.75, 0.15], [6.0, -0.95, 0.1]], 0.06, TUA, { n: 8, m: 6 }); for (const [x, y] of [[2.1, -0.40], [3.0, -0.70], [4.1, -0.57], [5.2, -0.50]]) batang([x - 0.10, y, 0.13], [x + 0.10, y, 0.13], 0.23, BAJA, 0.23, 16); });
    });
  }
  /** gaya: { meriam: [kanan, kiri] berisi { p, x, y, z: sumbu dalam satuan badan, k: besar, putar }, corong, jepit, tinju, petir, sentak: [,], cincin, pusat: { p, x, y, z, lebar, k } }. Tanpa gaya: menempel */
  const DIAM_BASTION = {};
  function gerakBastion(T, t, f, a, gaya = DIAM_BASTION) {
    const skala = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; const letak = (g) => [...g.x, 0, ...g.y, 0, ...g.z, 0, ...g.p, 1]; const ada = (v) => Math.max(0.001, v || 0);
    for (const [i, s] of [[0, 1], [1, -1]]) {
      const X = s * MERIAM; const g = gaya.meriam?.[i];
      const M = g ? rangkai(letak(g), skala(g.k), RY(g.putar || 0), pindah(-X, 0, 0)) : poros([s * 4, BAHU_BASTION, 0], RX(Math.sin(t * 0.8 + i * 1.4) * 0.05 - a * 0.12), RY(s * 0.05 * Math.sin(t * 1.1)));
      T.set(M, i * 16);
      T.set(rangkai(M, poros([X, ENGSEL_CORONG, 0], RZ(s * PI / 2 * (gaya.corong || 0) + (g ? 0 : Math.sin(t * 1.3 + i) * 0.05)), skala(1, 1 - 0.42 * Math.min(1, (gaya.corong || 0) * 1.5), 1))), (13 + i) * 16);
      const j = gaya.jepit || 0; const u = Math.min(1, j * 2.5); T.set(rangkai(M, poros([X - s * 0.7, 0.35, 0], skala(ada(u), ada(u), ada(u) * (1.7 - 0.7 * j)))), (11 + i) * 16);
      T.set(poros([s * 3.12, 0, 0.15], RY(s * f * 1.6)), (2 + i) * 16);
      const k = ada(gaya.tinju); const e = gaya.sentak?.[i] || 0; T.set(rangkai(pindah(s * (e - (1 - k) * 0.6), Math.sin(t * 1.9 + i * 2) * 0.05 * k, 0), pindah(s * TINJU, BAHU_BASTION, 0), RZ(s * PI / 2), skala(k)), (4 + i) * 16);
      const p = ada(gaya.petir); T.set(poros([s * 4.15, BAHU_BASTION, 0], RX(Math.floor(t * 22) * 2.4 + i), skala(p < 0.01 ? p : 1 + e * 0.6, p * (1.05 + 0.45 * Math.sin(Math.floor(t * 22) * 5.1)), p)), (6 + i) * 16);
    }
    const c = ada(gaya.cincin); T.set(rangkai(pindah(0, -7.2, 0), RY(t * 0.25), skala(c, 1, c), pindah(0, c < 0.01 ? -50 : 7.2, 0)), 8 * 16);
    T.set(poros([0, 1.45, 1.42], RZ(f * 0.5)), 9 * 16); T.set(SATU, 15 * 16);
    const q = gaya.pusat; T.set(q && q.k > 0.01 ? rangkai(letak(q), skala(q.lebar * q.k, q.k, q.k)) : rangkai(pindah(0, 0, 0), skala(0.001)), 10 * 16);
  }
  /** Dipakai alat/panggang-cahaya.js: semua bagian lepas dijauhkan dari badan, supaya celahnya terhitung sendiri. */
  const PANGGANG_BASTION = { meriam: [1, -1].map((s) => ({ p: [s * 16, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], k: 1 })), jepit: 1, tinju: 1, cincin: 1, pusat: { p: [0, 24, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], lebar: 1, k: 1 } };

  /* ---- 4. NOVA: pesawat hover yang ditunggangi berdiri. Geladak bersudut di atas, lambung mesin di bawah,
     dua mesin besar di depan, dan dua pendorong di ujung lengan. Hidungnya ke z; geladak di y = 0.
     Bagian: 0-1 pendorong lengan, 2-3 kipas mesin depan, 4 cincin leher, 6 badan ---- */
  // Warna NOVA dan pilotnya: perak, hitam, marun, abu, dan oranye sebagai aksen
  const PERAK_N = [0.36, 0.37, 0.40]; const MARUN_N = [0.145, 0.005, 0.014]; const ORANYE_C = [0.80, 0.135, 0.008]; const ORANYE_N = [1, 0.36, 0.03]; const INTI_N = [1, 0.78, 0.42];
  const BARA = ORANYE_N; const API_NOVA = INTI_N; const LENGAN_NOVA = [5.05, -1.75, 0.9]; const MESIN_NOVA = [1.95, -2.15, 3.35];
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
      lambung(ATAS, [[-0.52, 1], [-0.34, 1.0]], [PERAK_N, PERAK_N, PERAK_N, ABU, ABU, ABU, ABU, PERAK_N, PERAK_N, PERAK_N, PERAK_N, ABU]);
      lambung(ATAS, [[-0.34, 0.985], [-0.02, 0.80]], [PERAK_N, ABU, MARUN_N, HITAM, ABU, HITAM, ABU, HITAM, MARUN_N, ABU, PERAK_N, HITAM]);
      lambung(ATAS, [[-0.10, 0.80], [0.0, 0.79]], HITAM);
      kembar(() => {
        // Pelat merah dan putih di atas geladak
        rebah(0.02, () => { lempeng([[1.55, 2.65], [2.55, 0.95], [2.85, -0.6], [2.05, -0.75], [1.35, 0.9]], 0.10, MARUN_N, 0, 0.94); lempeng([[0.35, 3.45], [1.25, 2.72], [1.02, 1.75], [0.35, 2.05]], 0.09, PERAK_N, 0, 0.93); lempeng([[1.95, -1.05], [2.80, -0.92], [2.35, -2.25], [1.35, -2.75], [1.2, -1.6]], 0.09, HITAM, 0, 0.94); lempeng([[0.45, -2.35], [1.0, -2.0], [1.1, -2.85], [0.55, -3.0]], 0.10, MARUN_N, 0, 0.93); });
        for (const [x, z] of [[1.62, 2.2], [2.55, 0.5], [2.62, -0.4], [2.15, -1.9]]) di(x, -0.09, z, () => bola(0.05, HITAM, { n: 10, m: 5 }));
        // Lampu putih di hidung dan samping
        di(1.45, -0.44, 4.18, () => miring('y', 0.66, () => badan([[-0.10, 0.36, 0.05], [0.08, 0.32, 0.05]], [1, 0.55, 0.45], 0.4))); selang([[3.30, -0.43, 1.86], [3.72, -0.43, 0.6], [3.98, -0.43, -0.7]], 0.045, BARA, { n: 8, m: 4, nyala: 1 });
        // Pegangan melengkung di sisi geladak
        selang([[2.95, -0.12, 1.55], [3.10, 0.50, 1.25], [3.22, 0.78, 0.45], [3.28, 0.70, -0.35], [3.22, 0.36, -0.85], [3.1, -0.15, -1.05]], [0.15, 0.15, 0.14, 0.14, 0.15, 0.15], HITAM, { n: 16, m: 7 }); selang([[3.12, 0.60, 1.12], [3.22, 0.80, 0.45], [3.27, 0.74, -0.25]], 0.165, MARUN_N, { n: 16, m: 5 }); for (const z of [1.5, -1.0]) di(3.0, -0.08, z, () => bola(0.27, PERAK_N, { gepeng: 0.6, n: 20, m: 8 }));
      });
      kembar(() => {
        // Sayap hidung menyapu ke depan, dan dua sirip ekor tegak
        rebah(-0.42, () => { lempeng([[0.30, 4.35], [0.62, 5.55], [1.02, 5.30], [2.30, 3.95], [2.05, 3.55], [0.9, 4.2]], 0.10, PERAK_N, 0, 0.95); lempeng([[0.70, 4.75], [0.86, 5.12], [1.95, 3.98], [1.80, 3.80]], 0.13, ORANYE_C, 0, 0.95); });
        di(2.35, 0, -2.35, () => miring('z', -0.32, () => miring('y', PI / 2, () => { lempeng([[-0.95, -0.2], [0.95, -0.2], [1.75, 1.55], [1.20, 1.60], [-0.25, 0.45]], 0.09, PERAK_N, 0, 0.95); lempeng([[-0.55, -0.1], [0.55, -0.1], [0.80, 0.50], [0.05, 0.40]], 0.13, MARUN_N, 0, 0.95); lempeng([[0.98, 0.55], [1.18, 0.55], [1.58, 1.42], [1.38, 1.42]], 0.12, ORANYE_C, 0, 0.95); })));
        // Lis oranye di tepi geladak dan pelat abu di samping
        selang([[1.30, 0.03, 3.00], [2.62, 0.03, 1.02], [2.98, 0.03, -0.62]], 0.035, ORANYE_C, { n: 8, m: 1 }); rebah(0.02, () => lempeng([[1.35, 0.55], [2.05, 0.25], [2.15, -0.35], [1.35, -0.45]], 0.14, ABU, 0, 0.93));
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
        di(1.52, -1.52, 3.72, () => miring('y', 0.44, () => { badan([[-0.17, 0.70, 0.12], [-0.12, 0.76, 0.16], [0.12, 0.76, 0.16], [0.17, 0.70, 0.12]], PERAK_N, 0.4); lonjong([[-0.09, 0.60, 0.08, 0, 0.12], [0, 0.66, 0.10, 0, 0.12], [0.09, 0.60, 0.08, 0, 0.12]], API_NOVA, { n: 24, m: 3, kotak: 4, nyala: 1 }); }));
        di(2.68, -1.92, -0.35, () => miring('y', 1.62, () => { badan([[-0.42, 1.25, 0.08], [-0.30, 1.4, 0.14], [0.22, 1.4, 0.14], [0.32, 1.25, 0.08]], { depan: MARUN_N, samping: PERAK_N }, 0.3); mesin(-0.55, -0.22, 0.6, 0.14, 0.14, 5, 2, [ABU, GELAP, HITAM]); }));
        // Mesin besar menghadap depan
        di(MESIN_NOVA[0], MESIN_NOVA[1], MESIN_NOVA[2], () => hadapDepan(() => {
          tabung([[0.0, 0.92], [0.09, 0.96], [0.06, 1.03], [-0.22, 1.10], [-1.2, 1.12]], 44, PERAK_N, { rusuk: 0, sabuk: 0 }); tabung([[-1.2, 1.06], [-1.4, 1.06]], 44, HITAM, { rusuk: 0, sabuk: 0 }); tabung([[-1.4, 1.10], [-2.7, 0.98], [-3.7, 0.72], [-3.9, 0.5]], 44, GELAP, { rusuk: 0, sabuk: 0 });
          gelang(1.115, 0.035, 0.12, MARUN_N, { n: 44, y: -0.62 }); keliling(4, () => di(0, -0.62, 1.10, () => badan([[-0.32, 0.26, 0.05], [-0.24, 0.32, 0.09], [0.26, 0.32, 0.09], [0.34, 0.24, 0.05]], MARUN_N, 0.35)), PI / 4); mulut(0.98);
        }));
        di(1.95, -3.18, 1.9, () => { tabung([[0.35, 0.5], [0.05, 0.62], [-0.12, 0.56]], 32, PERAK_N, { rusuk: 0, sabuk: 0 }); tabung([[-0.08, 0.5], [-0.14, 0.42]], 28, BARA, { rusuk: 0, sabuk: 0, nyala: 1 }); di(0, -0.12, 0, () => api(1.0)); });
        di(1.2, -2.75, -2.0, () => { tabung([[0.3, 0.42], [0, 0.5], [-0.12, 0.45]], 28, PERAK_N, { rusuk: 0, sabuk: 0 }); tabung([[-0.08, 0.4], [-0.13, 0.34]], 24, BARA, { rusuk: 0, sabuk: 0, nyala: 1 }); di(0, -0.12, 0, () => api(0.75)); });
        // Lengan ke pendorong samping
        const [X, Y, Z] = LENGAN_NOVA; for (const z of [-0.32, 0.32]) selang([[2.3, -1.25, z * 1.6], [3.3, -1.12, 0.15 + z], [4.3, -1.42, Z * 0.7 + z * 0.8], [X - 0.55, Y + 0.05, Z + z * 0.7]], [0.24, 0.22, 0.20, 0.18], HITAM, { n: 16, m: 6 });
        selang([[2.75, -0.98, 0.1], [3.4, -0.90, 0.2], [4.25, -1.16, 0.62]], [0.16, 0.24, 0.14], PERAK_N, { n: 14, m: 6 }); di(2.75, -1.18, 0, () => bola(0.42, GELAP, { n: 24, m: 12 })); di(X - 0.62, Y, Z, () => miring('z', PI / 2, () => { tabung([[0.25, 0.30], [-0.25, 0.34]], 28, PERAK_N, { rusuk: 0, sabuk: 0 }); }));
      });
    });
    for (const [no, s] of [[0, 1], [1, -1]]) bagian(no, () => di(s * LENGAN_NOVA[0], LENGAN_NOVA[1], LENGAN_NOVA[2], () => {
      hadapDepan(() => { tabung([[0.62, 0.66], [0.70, 0.74], [0.64, 0.82], [0.40, 0.88], [-0.30, 0.86]], 40, HITAM, { rusuk: 0, sabuk: 0 }); tabung([[-0.30, 0.80], [-0.75, 0.66], [-0.95, 0.40]], 40, PERAK_N, { rusuk: 0, sabuk: 0 }); gelang(0.875, 0.04, 0.10, MARUN_N, { n: 40, y: 0.12 }); di(0, 0.70, 0, () => mulut(0.74)); });
      di(0, 0.86, 0, () => badan([[-0.08, 0.34, 0.62], [0.02, 0.38, 0.66], [0.10, 0.28, 0.52]], MARUN_N, 0.3)); di(0, -0.85, 0, () => { tabung([[0.05, 0.34], [-0.10, 0.36], [-0.16, 0.30]], 24, PERAK_N, { rusuk: 0, sabuk: 0 }); di(0, -0.12, 0, () => api(0.6)); });
    }));
    for (const [no, s] of [[2, 1], [3, -1]]) bagian(no, () => di(s * MESIN_NOVA[0], MESIN_NOVA[1], MESIN_NOVA[2], () => hadapDepan(() => {
      lonjong([[0.10, 0.20], [0.26, 0.15], [0.34, 0.02]], PERAK_N, { n: 24, m: 4 });
      keliling(8, () => { const c = (r, l, q) => { const [p, o] = [Math.cos(q), Math.sin(q)]; return [[-l, 0.02], [l, 0.02], [l, -0.02], [-l, -0.02]].map(([u, v]) => [u * p - v * o, u * o + v * p + 0.10, r]); }; kulit([c(0.28, 0.07, 0.6), c(0.46, 0.10, 0.45), c(0.70, 0.12, 0.35)], PERAK_N, { rusuk: 0.4, sabuk: 0.4 }); });
    })));
    bagian(4, () => { gelang(1.92, 0.10, 0.10, PERAK_N, { n: 56, y: -1.17 }); keliling(12, () => di(0, -1.17, 1.98, () => badan([[-0.09, 0.16, 0.06], [0.09, 0.16, 0.06]], MARUN_N, 0.4))); });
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

  /* ---- PILOT NOVA: robot tempur ramping yang menunggang pesawatnya dan menahan tepi kartu. Telapak di y = 0.
     Rangka hitam di dalam, zirah perak dan marun berlapis di luar, oranye hanya untuk cahaya dan garis aksen.
     Bagian: 0 badan, 1 kepala, 2-3 lengan kanan (x positif), 4-5 lengan kiri, 6-7 kaki kanan, 8-9 kaki kiri ---- */
  const KACA = [0.012, 0.012, 0.018];
  const BAHU = [1.00, 4.12, -0.02]; const SIKU = [1.20, 3.14, 0]; const PINGGUL = [0.43, 2.70, 0]; const LUTUT = [0.50, 1.50, 0.04]; const LEHER = 4.50; const PINGGANG = 3.05;
  function pilot(a) {
    const { lonjong, telur, selang, mulus, kembar, di, miring, gelang, tabung, sendi, badan, lempeng, keliling, bagian, kulit } = a;
    /** Rangka: cincin [y, rx, rz, x, z] yang dihaluskan. Pelat dan garis di bawah menempel mengikuti lengkungnya. */
    const rangka = (K, kotak = 2.5, tegas = false) => { // tegas: bidangnya lurus dan patah, bukan melengkung
      const penuh = K.map((c) => [c[0], c[1], c[2] ?? c[1], c[3] ?? 0, c[4] ?? 0]); const H = tegas ? penuh : mulus(penuh, 6); const e = 2 / kotak; const l = (v) => Math.sign(v) * Math.abs(v) ** e;
      const titik = (s, y, d = 0) => { let i = 1; while (i < H.length - 1 && H[i][0] < y) i++; const [p, q] = [H[i - 1], H[i]]; const t = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0] || 1))); const [, rx, rz, x, z] = p.map((v, k) => v + (q[k] - v) * t); return [x + l(Math.sin(s)) * (rx + d), y, z + l(Math.cos(s)) * (rz + d)]; };
      return { titik, patah: tegas ? penuh.map((c) => c[0]) : [], isi: (warna, n = 28) => lonjong(K, warna, { n, m: tegas ? 1 : 4, kotak }) };
    };
    /** Pelat zirah di atas rangka. tepi: [y, sudut awal, sudut akhir] dari bawah ke atas; sudut 0 di depan, positif ke x positif. t: tebal */
    const pelat = (R, warna, tepi, { t = 0.06, d = 0, n = 9, b = 0.022, nyala = 0 } = {}) => {
      const B = [tepi[0]]; for (let i = 1; i < tepi.length; i++) { const [p, q] = [tepi[i - 1], tepi[i]]; const di1 = (y) => p.map((v, j) => v + (q[j] - v) * (y - p[0]) / (q[0] - p[0])); const k = R.patah.length ? 1 : Math.max(1, Math.round((q[0] - p[0]) / 0.11)); const Y = R.patah.filter((y) => y > p[0] + 0.03 && y < q[0] - 0.03); for (let j = 1; j < k; j++) Y.push(p[0] + (q[0] - p[0]) * j / k); for (const y of Y) B.push(di1(y)); B.push(q); }
      // Tepinya membulat seperempat lingkaran, tiap langkah 30 derajat, supaya kilaunya halus
      const r = Math.min(b, t * 0.8); const L = [[-0.03, 0], [t - r, 0], [t - r * 0.5, r * 0.134], [t - r * 0.134, r * 0.5], [t, r]];
      const baris = ([y, s0, s1], tinggi) => { const p = R.titik(s0, y); const q = R.titik(s1, y); const l = Math.max(0.05, Math.hypot(p[0] - q[0], p[2] - q[2])); const g = L.map(([h, x]) => [Math.min(h, tinggi), Math.min(0.3, x / l) * (s1 - s0)]); const tepi1 = g[4][1];
        return [...g.slice(0, 4).map(([h, x]) => R.titik(s0 + x, y, d + h)), ...Array.from({ length: n + 1 }, (_, i) => R.titik(s0 + tepi1 + (s1 - s0 - 2 * tepi1) * i / n, y, d + tinggi)), ...g.slice(0, 4).reverse().map(([h, x]) => R.titik(s1 - x, y, d + h))]; };
      const geser = (c, y) => [c[0] + y, c[1], c[2]]; const akhir = B.length - 1;
      kulit([...L.slice(0, 4).map(([h, x]) => baris(geser(B[0], x), h)), ...B.map((c, k) => baris(k === 0 ? geser(c, r) : k === akhir ? geser(c, -r) : c, t)), ...L.slice(0, 4).reverse().map(([h, x]) => baris(geser(B[akhir], -x), h))], warna, { rusuk: 0, sabuk: 0, nyala });
    };
    /** Garis tipis mengikuti rangka. jalur: [sudut, y] */
    const garis = (R, warna, jalur, r = 0.016, d = 0.05, nyala = 1) => selang(jalur.map(([s, y]) => R.titik(s, y, d)), r, warna, { n: 8, m: 5, nyala });
    const baut = (x, y, z, r = 0.03) => di(x, y, z, () => telur(r, r, r, ARANG, { n: 8, m: 5 }));
    const hadapDepan = (isi) => miring('x', PI / 2, isi);

    bagian(0, () => {
      // Perut lentur, rongga dada, dan panggul
      const DADA = rangka([[3.28, 0.40, 0.30, 0, 0], [3.48, 0.56, 0.39, 0, 0.02], [3.78, 0.76, 0.47, 0, 0.03], [4.08, 0.84, 0.47, 0, 0.0], [4.30, 0.68, 0.38, 0, -0.03], [4.42, 0.36, 0.28, 0, -0.04]], 4.2, true);
      const PERUT = rangka([[2.72, 0.36, 0.28], [2.90, 0.36, 0.28], [3.08, 0.34, 0.26], [3.34, 0.40, 0.30]], 2.5);
      const PANGGUL = rangka([[2.40, 0.14, 0.18, 0, 0.02], [2.54, 0.32, 0.28, 0, 0.01], [2.72, 0.43, 0.32], [2.90, 0.40, 0.31], [2.96, 0.34, 0.27]], 3.8, true);
      DADA.isi(HITAM); PERUT.isi(HITAM); PANGGUL.isi(ARANG);
      for (const y of [3.00, 3.10, 3.20]) di(0, y, 0, () => lonjong([[-0.04, 0.34, 0.26], [0, 0.385, 0.305], [0.04, 0.34, 0.26]], ABU, { n: 28, m: 3, kotak: 2.5 }));
      pelat(PERUT, PERAK_N, [[2.97, -0.34, 0.34], [3.13, -0.46, 0.46]], { t: 0.085 }); pelat(PERUT, MARUN_N, [[3.16, -0.44, 0.44], [3.33, -0.58, 0.58]], { t: 0.10 });
      kembar(() => {
        // Dada: pelat perak besar berbentuk V, rusuk marun di bawahnya, tulang selangka abu
        pelat(DADA, PERAK_N, [[3.60, 0.34, 0.50], [3.74, 0.27, 0.98], [4.02, 0.24, 1.22], [4.20, 0.28, 1.16]], { t: 0.10, n: 12 });
        pelat(DADA, MARUN_N, [[3.40, 0.30, 0.62], [3.52, 0.34, 1.25], [3.68, 0.98, 1.42]], { t: 0.075, n: 9 });
        pelat(DADA, ARANG, [[4.235, 0.26, 1.10], [4.345, 0.36, 0.96]], { t: 0.085, n: 9 });
        garis(DADA, ORANYE_N, [[0.50, 3.655], [0.98, 3.76], [1.20, 3.98]], 0.018, 0.085);
        pelat(DADA, ABU, [[3.84, 0.72, 0.98], [3.90, 0.70, 1.06]], { t: 0.125, n: 4, b: 0.012 }); pelat(DADA, ABU, [[3.95, 0.68, 1.06], [4.01, 0.67, 1.06]], { t: 0.125, n: 4, b: 0.012 });
        // Samping dan punggung
        pelat(DADA, ARANG, [[3.50, 1.48, 2.0], [3.80, 1.42, 2.1], [4.02, 1.42, 2.0]], { t: 0.06 }); pelat(DADA, PERAK_N, [[3.44, 2.2, 3.05], [3.80, 2.16, 3.05], [4.26, 2.05, 3.05]], { t: 0.07 });
        // Panggul: sabuk perak dengan pelat samping marun
        pelat(PANGGUL, PERAK_N, [[2.74, 0.42, 1.35], [2.90, 0.34, 1.45]], { t: 0.06 }); pelat(PANGGUL, MARUN_N, [[2.66, 1.95, 2.95], [2.90, 1.75, 2.95]], { t: 0.05 });
        sendi(...BAHU, 0.25, ARANG); sendi(...PINGGUL, 0.25, ARANG);
        di(0.86, 4.12, -0.02, () => miring('z', PI / 2, () => tabung([[0.12, 0.22], [-0.10, 0.27]], 24, ABU, { rusuk: 0, sabuk: 0 })));
      });
      // Tulang dada dan reaktor segi enam
      lonjong([[3.36, 0.05, 0.05, 0, 0.36], [3.54, 0.13, 0.10, 0, 0.44], [3.92, 0.19, 0.12, 0, 0.52], [4.16, 0.16, 0.10, 0, 0.47], [4.28, 0.09, 0.05, 0, 0.40]], ARANG, { n: 24, m: 4, kotak: 3.4 });
      di(0, 3.93, 0.625, () => hadapDepan(() => { tabung([[-0.05, 0.215], [0.035, 0.205], [0.055, 0.175], [0.03, 0.150]], 6, PERAK_N, { rusuk: 0, sabuk: 0 }); tabung([[0.0, 0.145], [0.045, 0.125], [0.055, 0.03]], 6, ORANYE_N, { rusuk: 0, sabuk: 0, nyala: 1 }); tabung([[0.04, 0.075], [0.075, 0.06], [0.08, 0.01]], 6, INTI_N, { rusuk: 0, sabuk: 0, nyala: 1 }); }));
      // Baji panggul
      lonjong([[2.36, 0.07, 0.05, 0, 0.19], [2.52, 0.14, 0.08, 0, 0.28], [2.78, 0.19, 0.08, 0, 0.32], [2.93, 0.15, 0.06, 0, 0.32]], MARUN_N, { n: 20, m: 4, kotak: 3.4 }); di(0, 2.80, 0.405, () => hadapDepan(() => tabung([[-0.02, 0.07], [0.02, 0.06]], 6, ORANYE_N, { rusuk: 0, sabuk: 0, nyala: 1 })));
      // Kerah tinggi
      tabung([[4.34, 0.27], [4.56, 0.20], [4.72, 0.20]], 24, HITAM, { rusuk: 0, sabuk: 0 }); for (const y of [4.50, 4.58]) gelang(0.215, 0.02, 0.022, ABU, { y, n: 28 });
      { const KERAH = rangka([[4.30, 0.46, 0.36, 0, -0.04], [4.62, 0.38, 0.34, 0, -0.06]], 2.4); pelat(KERAH, MARUN_N, [[4.30, 0.95, 2 * PI - 0.95], [4.48, 1.25, 2 * PI - 1.25], [4.60, 1.95, 2 * PI - 1.95]], { t: 0.05, n: 26 }); }
      // Ransel pendorong dengan dua sayap sirip menyapu ke atas
      badan([[3.34, 0.26, 0.10, 0, -0.52], [3.48, 0.38, 0.18, 0, -0.56], [4.10, 0.44, 0.20, 0, -0.56], [4.26, 0.32, 0.12, 0, -0.50]], { depan: ARANG, samping: ABU, belakang: MARUN_N }, 0.4); badan([[3.60, 0.11, 0.05, 0, -0.75], [4.02, 0.14, 0.06, 0, -0.75]], PERAK_N, 0.4);
      kembar(() => {
        di(0.34, 3.46, -0.68, () => miring('z', 0.20, () => { tabung([[0.50, 0.10], [0.42, 0.17], [0.0, 0.19]], 24, PERAK_N, { rusuk: 0, sabuk: 0 }); gelang(0.185, 0.018, 0.03, ORANYE_C, { y: 0.10, n: 24 }); tabung([[0.0, 0.15], [-0.10, 0.19], [-0.24, 0.155]], 24, ARANG, { rusuk: 0, sabuk: 0 }); tabung([[-0.23, 0.13], [-0.25, 0.09]], 20, ORANYE_N, { rusuk: 0, sabuk: 0, nyala: 1 }); }));
        di(0.34, 4.06, -0.66, () => miring('y', -0.42, () => { lempeng([[0.0, -0.20], [0.34, -0.08], [1.06, 0.92], [0.80, 0.84], [0.10, 0.22]], 0.045, PERAK_N, 0, 0.95); lempeng([[0.14, -0.20], [0.42, -0.12], [0.98, 0.52], [0.76, 0.44]], 0.04, MARUN_N, -0.07, 0.95); lempeng([[0.50, 0.245], [0.55, 0.225], [0.98, 0.83], [0.92, 0.82]], 0.06, ORANYE_C, 0, 0.9); }));
      });
    });

    bagian(1, () => di(0, 5.05, 0.02, () => {
      // Helm ramping: tengkorak hitam, tempurung perak, jambul marun, visor kaca hitam polos
      const HELM = rangka([[-0.50, 0.15, 0.20, 0, 0.14], [-0.40, 0.27, 0.34, 0, 0.10], [-0.16, 0.39, 0.46, 0, 0.03], [0.12, 0.44, 0.52, 0, -0.01], [0.36, 0.39, 0.47, 0, -0.04], [0.54, 0.24, 0.32, 0, -0.08], [0.60, 0.06, 0.10, 0, -0.10]], 2.35);
      HELM.isi(HITAM, 36);
      // Visor: kaca hitam melengkung tanpa mata
      pelat(HELM, KACA, [[-0.13, -0.50, 0.50], [-0.04, -1.02, 1.02], [0.17, -1.16, 1.16]], { t: 0.045, n: 20 });
      kembar(() => {
        // Alis tajam, tempurung, dan pipi
        pelat(HELM, PERAK_N, [[0.135, 0.10, 0.34], [0.215, 0.10, 1.22], [0.34, 0.15, 1.30], [0.50, 0.25, 1.35]], { t: 0.085, n: 12 });
        pelat(HELM, PERAK_N, [[-0.40, 0.42, 1.0], [-0.22, 0.52, 1.42], [-0.08, 1.02, 1.50], [0.16, 1.24, 1.50]], { t: 0.075, n: 8 });
        pelat(HELM, MARUN_N, [[-0.30, 1.62, 2.3], [0.0, 1.62, 2.7], [0.34, 1.50, 2.85], [0.50, 1.55, 2.7]], { t: 0.06, n: 10 });
        for (const y of [-0.29, -0.235]) pelat(HELM, HITAM, [[y, 0.66, 0.94], [y + 0.028, 0.70, 1.02]], { t: 0.082, n: 4, b: 0.006 });
        // Telinga: cakram bersirip antena ke belakang atas
        di(0.455, 0.02, -0.06, () => { miring('z', -PI / 2, () => { tabung([[-0.06, 0.20], [0.05, 0.19], [0.085, 0.155]], 28, ARANG, { rusuk: 0, sabuk: 0 }); gelang(0.115, 0.016, 0.02, ORANYE_N, { y: 0.088, n: 24, nyala: 1 }); tabung([[0.06, 0.07], [0.11, 0.055]], 16, PERAK_N, { rusuk: 0, sabuk: 0 }); });
          di(0.05, 0, 0, () => miring('y', PI / 2, () => { lempeng([[-0.10, 0.06], [0.12, 0.10], [0.50, 0.60], [0.40, 0.62], [0.02, 0.24]], 0.032, PERAK_N, 0, 0.94); lempeng([[0.24, 0.235], [0.28, 0.24], [0.475, 0.555], [0.43, 0.56]], 0.04, ORANYE_C, 0, 0.94); })); });
      });
      pelat(HELM, ARANG, [[-0.34, 2.45, 2 * PI - 2.45], [-0.10, 2.80, 2 * PI - 2.80]], { t: 0.055, n: 10 }); pelat(HELM, ABU, [[-0.02, 2.80, 2 * PI - 2.80], [0.30, 2.94, 2 * PI - 2.94]], { t: 0.04, n: 6 });
      // Pelindung mulut dan dagu
      pelat(HELM, ABU, [[-0.44, -0.30, 0.30], [-0.20, -0.44, 0.44], [-0.155, -0.36, 0.36]], { t: 0.095, n: 10 }); for (const y of [-0.36, -0.30, -0.24]) pelat(HELM, HITAM, [[y, -0.17, 0.17], [y + 0.022, -0.18, 0.18]], { t: 0.103, n: 5, b: 0.006 });
      // Jambul dari dahi ke tengkuk
      { const J = [[0.60, 0.17], [0.56, 0.30], [0.43, 0.49], [0.16, 0.665], [-0.18, 0.70], [-0.48, 0.58], [-0.60, 0.36]]; const irisan = ([z, y], i) => { const p = J[Math.max(0, i - 1)]; const q = J[Math.min(J.length - 1, i + 1)]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const [nz, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; const s = nz * z + ny * y < 0 ? -1 : 1; const w = 0.05 + 0.035 * Math.sin(Math.PI * Math.min(1, (i + 0.6) / 6)); return [[-w, -0.16], [w, -0.16], [w, -0.01], [w * 0.55, 0.03], [-w * 0.55, 0.03], [-w, -0.01]].map(([x, h]) => [x, y + s * ny * h, z + s * nz * h]); }; kulit(J.map(irisan), MARUN_N, { rusuk: 0, sabuk: 0 }); }
      di(0, 0.265, 0.575, () => miring('x', 0.25, () => hadapDepan(() => tabung([[-0.02, 0.045], [0.03, 0.035]], 6, ORANYE_N, { rusuk: 0, sabuk: 0, nyala: 1 }))));
    }));

    kembar((s) => {
      const [bahu, lengan, paha, betis] = s > 0 ? [2, 3, 6, 7] : [4, 5, 8, 9];
      bagian(bahu, () => {
        const ATAS = rangka([[3.14, 0.14, 0.15, 1.20, 0], [3.40, 0.18, 0.19, 1.15, 0], [3.74, 0.19, 0.20, 1.09, -0.01], [4.10, 0.15, 0.16, 1.03, -0.02]], 3.4, true); ATAS.isi(HITAM, 20);
        pelat(ATAS, PERAK_N, [[3.34, -0.9, 2.3], [3.48, -1.1, 2.5], [3.66, -1.1, 2.5]], { t: 0.05, n: 16 }); pelat(ATAS, ORANYE_C, [[3.69, -1.1, 2.5], [3.725, -1.1, 2.5]], { t: 0.045, n: 14, b: 0.01 });
        // Pelindung bahu dua lapis: marun di bawah, perak di atas dengan celah menyala
        di(1.14, 4.15, -0.02, () => miring('z', -0.30, () => {
          const BAHU_L = rangka([[-0.44, 0.24, 0.30, 0.10, 0], [-0.26, 0.31, 0.38, 0.06, 0], [0.0, 0.34, 0.42, 0.01, 0], [0.20, 0.29, 0.37, -0.04, 0], [0.33, 0.16, 0.22, -0.08, 0], [0.37, 0.10, 0.14, -0.10, 0]], 4.4, true); lonjong([[-0.30, 0.25, 0.31, 0.06, 0], [0.0, 0.31, 0.39, 0.01, 0], [0.20, 0.26, 0.34, -0.04, 0], [0.34, 0.06, 0.1, -0.09, 0]], ARANG, { n: 28, m: 4, kotak: 2.9 });
          pelat(BAHU_L, MARUN_N, [[-0.46, 1.0, 2.14], [-0.32, 0.40, 2.74], [-0.15, 0.10, 3.04]], { t: 0.045, n: 16 });
          pelat(BAHU_L, PERAK_N, [[-0.10, -0.25, 3.39], [0.08, -0.55, 3.69], [0.22, -0.70, 3.84], [0.335, -0.9, 4.04]], { t: 0.075, n: 24 });
          garis(BAHU_L, ORANYE_N, [[0.16, -0.125], [0.9, -0.125], [1.57, -0.125], [2.24, -0.125], [2.98, -0.125]], 0.017, 0.052);
          pelat(BAHU_L, ABU, [[0.0, 1.20, 1.94], [0.15, 1.28, 1.86]], { t: 0.095, n: 6 }); for (const q of [0.45, 2.69]) baut(...BAHU_L.titik(q, 0.04, 0.072), 0.024);
        }));
      });
      bagian(lengan, () => {
        di(...SIKU, () => { telur(0.17, 0.17, 0.17, ARANG, { n: 20, m: 10 }); miring('z', -PI / 2, () => { tabung([[0.02, 0.15], [0.19, 0.14], [0.215, 0.11]], 20, PERAK_N, { rusuk: 0, sabuk: 0 }); tabung([[0.19, 0.06], [0.235, 0.05]], 6, ORANYE_C, { rusuk: 0, sabuk: 0 }); }); });
        // Lengan bawah besar: sarung perak, punggung marun, garis cahaya
        const BAWAH = rangka([[2.28, 0.125, 0.14, 1.25, 0.03], [2.42, 0.155, 0.17, 1.25, 0.03], [2.80, 0.205, 0.225, 1.235, 0.02], [2.99, 0.17, 0.19, 1.22, 0.01], [3.12, 0.12, 0.13, 1.205, 0]], 4, true); BAWAH.isi(HITAM, 24);
        pelat(BAWAH, PERAK_N, [[2.38, -0.85, 0.72], [2.56, -1.0, 0.80], [2.84, -0.95, 0.84], [3.04, -0.45, 0.70]], { t: 0.06, n: 10 }); pelat(BAWAH, ABU, [[2.38, 2.42, 4.6], [2.84, 2.30, 4.6], [3.00, 2.44, 4.3]], { t: 0.055, n: 10 });
        pelat(BAWAH, MARUN_N, [[2.34, 1.12, 2.02], [2.52, 0.94, 2.20], [2.90, 0.98, 2.16], [3.10, 1.34, 1.80], [3.22, 1.50, 1.64]], { t: 0.095, n: 9 }); pelat(BAWAH, ORANYE_N, [[2.56, 1.50, 1.64], [2.88, 1.50, 1.64]], { t: 0.108, n: 2, b: 0.008, nyala: 1 });
        di(1.25, 2.30, 0.03, () => { gelang(0.185, 0.022, 0.03, ABU, { n: 24 }); gelang(0.172, 0.014, 0.016, ORANYE_N, { n: 24, y: 0.05, nyala: 1 }); });
        // Tangan: punggung tangan berpelat, jari beruas
        di(1.25, 2.13, 0.04, () => {
          telur(0.095, 0.155, 0.155, HITAM, { n: 18, m: 10 }); lonjong([[-0.11, 0.03, 0.10, 0.075], [-0.02, 0.045, 0.135, 0.085], [0.10, 0.035, 0.10, 0.07]], PERAK_N, { n: 18, m: 3, kotak: 3.2 });
          for (let i = 0; i < 4; i++) { const z = -0.108 + i * 0.072; selang([[0.02, -0.10, z], [0.0, -0.20, z * 1.12], [-0.055, -0.29, z * 1.12]], [0.040, 0.038, 0.028], HITAM, { n: 8, m: 3 }); di(0.022, -0.165, z * 1.1, () => telur(0.034, 0.045, 0.034, ABU, { n: 8, m: 5 })); }
          selang([[-0.03, 0.03, 0.12], [-0.06, -0.06, 0.20], [-0.09, -0.15, 0.20]], [0.044, 0.040, 0.030], HITAM, { n: 8, m: 3 });
        });
      });
      bagian(paha, () => {
        const PAHA = rangka([[1.52, 0.17, 0.19, 0.50, 0.03], [1.80, 0.22, 0.25, 0.49, 0.02], [2.20, 0.27, 0.30, 0.47, 0.01], [2.52, 0.25, 0.28, 0.45, 0], [2.70, 0.16, 0.20, 0.43, 0]], 4, true); PAHA.isi(HITAM, 26);
        pelat(PAHA, PERAK_N, [[1.80, -0.40, 0.44], [1.98, -0.80, 0.80], [2.34, -0.72, 0.84], [2.50, -0.40, 0.70]], { t: 0.07, n: 12 }); pelat(PAHA, MARUN_N, [[1.78, 1.05, 2.0], [2.04, 0.98, 2.3], [2.40, 1.02, 2.3]], { t: 0.06, n: 10 }); pelat(PAHA, ABU, [[1.84, 2.5, 4.0], [2.34, 2.5, 4.2]], { t: 0.04, n: 10 });
        pelat(PAHA, ORANYE_N, [[2.06, 1.50, 1.64], [2.30, 1.50, 1.64]], { t: 0.073, n: 2, b: 0.008, nyala: 1 }); pelat(PAHA, ARANG, [[2.08, -0.16, 0.20], [2.20, -0.22, 0.26]], { t: 0.082, n: 4, b: 0.012 });
        // Pelat pinggul menggantung di sisi luar
        pelat(rangka([[2.34, 0.29, 0.33, 0.50, 0], [2.60, 0.28, 0.33, 0.48, 0], [2.82, 0.20, 0.26, 0.45, 0]], 4.4, true), PERAK_N, [[2.34, 1.10, 2.0], [2.50, 0.75, 2.4], [2.80, 0.85, 2.3]], { t: 0.07, n: 12 });
      });
      bagian(betis, () => {
        di(...LUTUT, () => { telur(0.19, 0.19, 0.19, ARANG, { n: 20, m: 10 }); miring('z', PI / 2, () => tabung([[-0.235, 0.10], [-0.20, 0.13], [0.20, 0.13], [0.235, 0.10]], 20, ABU, { rusuk: 0, sabuk: 0 })); });
        const BETIS = rangka([[0.34, 0.16, 0.18, 0.54, 0.0], [0.60, 0.21, 0.24, 0.535, -0.01], [0.98, 0.28, 0.31, 0.52, -0.02], [1.26, 0.24, 0.26, 0.51, 0.01], [1.42, 0.16, 0.18, 0.50, 0.03]], 4, true); BETIS.isi(HITAM, 26);
        // Tulang kering perak bersudut, lutut marun runcing, betis belakang abu
        pelat(BETIS, PERAK_N, [[0.42, -0.50, 0.55], [0.62, -0.92, 0.95], [1.10, -0.95, 1.0], [1.28, -0.55, 0.62]], { t: 0.08, n: 14 }); pelat(BETIS, MARUN_N, [[0.56, 1.20, 2.0], [0.90, 1.14, 2.2], [1.24, 1.20, 2.0]], { t: 0.065, n: 9 }); pelat(BETIS, ABU, [[0.60, 2.4, 4.2], [1.04, 2.34, 4.6], [1.24, 2.5, 4.3]], { t: 0.055, n: 12 });
        pelat(BETIS, ARANG, [[0.60, -0.05, 0.05], [0.98, -0.16, 0.16], [1.04, -0.10, 0.10]], { t: 0.095, n: 5, b: 0.012 }); pelat(BETIS, ORANYE_N, [[0.66, -0.007, 0.007], [0.96, -0.036, 0.036]], { t: 0.106, n: 3, b: 0.008, nyala: 1 });
        { const TEMPURUNG = [[1.20, 0.035, 0.03, 0.22], [1.33, 0.125, 0.11, 0.225], [1.56, 0.165, 0.13, 0.20], [1.70, 0.10, 0.06, 0.16]]; badan(TEMPURUNG.map(([y, w, z, o]) => [y, w, z, 0.50, o]), { depan: MARUN_N, samping: MARUN_N }, 0.55); badan([[1.42, 0.04, 0.02, 0.50, 0.352], [1.54, 0.055, 0.02, 0.50, 0.350]], ORANYE_C, 0.4); }
        // Sepatu: sol hitam, ujung perak, pelindung mata kaki marun
        lonjong([[0.0, 0.24, 0.43, 0.545, 0.14], [0.04, 0.275, 0.47, 0.545, 0.14], [0.10, 0.27, 0.465, 0.545, 0.14]], HITAM, { n: 30, m: 3, kotak: 3.4 }); lonjong([[0.09, 0.25, 0.44, 0.545, 0.14], [0.17, 0.25, 0.42, 0.545, 0.12], [0.30, 0.21, 0.30, 0.54, 0.04], [0.42, 0.17, 0.20, 0.54, 0.0]], ARANG, { n: 30, m: 4, kotak: 3 });
        lonjong([[0.10, 0.215, 0.15, 0.545, 0.44], [0.17, 0.22, 0.16, 0.545, 0.42], [0.25, 0.17, 0.13, 0.545, 0.35], [0.30, 0.09, 0.07, 0.545, 0.30]], PERAK_N, { n: 24, m: 4, kotak: 3.2 }); lonjong([[0.10, 0.20, 0.12, 0.545, -0.20], [0.24, 0.19, 0.11, 0.545, -0.19], [0.36, 0.13, 0.08, 0.54, -0.16]], MARUN_N, { n: 22, m: 3, kotak: 3 });
        { const SOL = rangka([[0.0, 0.275, 0.47, 0.545, 0.14], [0.2, 0.275, 0.47, 0.545, 0.14]], 3.4); garis(SOL, ORANYE_N, [[0.9, 0.075], [1.57, 0.075], [2.2, 0.075]], 0.014, 0.004); }
        di(0.54, 0.38, 0, () => miring('z', PI / 2, () => tabung([[-0.225, 0.08], [-0.20, 0.11], [0.20, 0.11], [0.225, 0.08]], 16, PERAK_N, { rusuk: 0, sabuk: 0 })));
      });
    });
  }

  /* Sikap pilot. Sudut ke depan dan ke luar bernilai positif. Urutan:
     badan [condong, miring, putar], kepala [putar, angguk], lengan kanan [depan, luar, siku depan, siku luar], lengan kiri [sama],
     kaki kanan [depan, lutut, luar], kaki kiri [sama], tinggi badan */
  const SIKAP = {
    berdiri: [-0.03, 0, 0, 0, 0.04, -0.06, 0.20, 0.42, -0.10, -0.06, 0.20, 0.42, -0.10, 0.04, 0.03, 0.13, -0.03, 0.03, 0.13, -0.02],
    kanan: [0, 0, 0.08, 0.75, 0.05, 0.35, 0.62, 0.55, 0.75, -0.04, 0.18, 0.40, -0.10, 0, 0, 0.13, 0, 0, 0.13, -0.02],
    kiri: [0, 0, -0.08, -0.75, 0.05, 0.35, 0.62, 0.55, 0.75, 0.35, 0.62, 0.55, 0.75, 0, 0, 0.13, 0, 0, 0.13, -0.02],
    buka: [0, 0, 0, 0, -0.04, 0.25, 0.48, 0.55, 0.40, 0.25, 0.48, 0.55, 0.40, 0, 0, 0.13, 0, 0, 0.13, -0.02],
    jongkok: [0.50, 0, 0, 0, 0.35, -0.5, 0.5, 0.6, 0, -0.5, 0.5, 0.6, 0, 1.15, 1.75, 0.12, 1.15, 1.75, 0.12, -1.02],
    lompat: [0.30, 0, 0, 0, -0.35, -0.7, 0.35, 0.2, 0, -0.9, 0.45, 0.2, 0, -0.30, 0.45, 0.08, 0.35, 0.95, 0.08, 0],
    pegang: [-0.02, 0.06, -0.15, 0.30, 0.02, -0.15, 0.40, 0.45, 0.05, 0.30, 0.62, 0.15, 2.20, -0.05, 0.2, 0.22, 0.3, 0.55, 0.14, -0.06],
    melayang: [-0.12, 0.12, 0, 0, -0.1, 0.15, 1.05, 0.25, 0.15, 0.15, 1.05, 0.25, 0.15, 0.25, 0.45, 0.16, -0.05, 0.35, 0.16, 0],
  };
  /** Menulis matriks pilot ke tujuan. */
  function gerakPilot(tujuan, q, awal = SATU) {
    const badan = rangkai(awal, pindah(0, q[19], 0), poros([0, PINGGANG, 0], RY(q[2]), RZ(-q[1]), RX(q[0])));
    const taruh = (no, m) => tujuan.set(m, no * 16);
    taruh(0, badan); taruh(1, kali(badan, poros([0, LEHER, 0], RY(q[3]), RX(q[4]))));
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
    (...isi) => gerakBastion(...isi),
    (...isi) => gerakNova(...isi),
    (...isi) => gerakTitan(...isi),
    (...isi) => gerakViper(...isi),
    (...isi) => gerakOrbit(...isi),
    (...isi) => gerakKraken(...isi),
  ];

  /* ---- 5. TITAN: robot tempur bersendi lengkap, supaya bisa berlagak dan bermalas-malasan.
     Bagian: 0 kepala, 1-2 bahu dan lengan atas, 3-4 lengan bawah, 5-6 tangan, 7-8 paha, 9-10 betis, 11-12 kaki,
     14 dada, 15 pinggul. Kanan (x positif) lebih dulu. ---- */
  const T_BAHU = [2.45, 3.0, 0]; const T_SIKU = [2.85, 1.0, 0]; const T_PERGELANGAN = [2.95, -1.0, 0.05]; const T_PINGGUL = [0.92, -0.75, 0]; const T_LUTUT = [1.08, -2.95, 0.05]; const T_MATAKAKI = [1.28, -5.45, 0]; const T_LEHER = [0, 4.0, 0]; const T_PINGGANG = [0, 0.35, 0];
  function titan(a) {
    const { badan, pelat, kembar, di, miring, batang, gelang, tabung, bola, lempeng, bagian, keliling, selang, segitiga, lonjong, api } = a; const { baut, panel, kisi, mesinRoket } = zirah(a);
    const LAUT = [0.022, 0.070, 0.31]; const LAUT_TUA = [0.012, 0.034, 0.15]; const CAT = [0.40, 0.014, 0.020]; const TUA = [0.20, 0.009, 0.015]; const KUNYIT = [0.66, 0.36, 0.030]; const SIAN = [0.22, 0.70, 1]; const TERANG = [0.76, 0.95, 1]; const API = [1, 0.36, 0.07];
    const lampu = (t, z, warna = SIAN) => { for (let i = 1; i < t.length - 1; i++) segitiga([...t[0], z], [...t[i], z], [...t[i + 1], z], warna, 1); };
    /** Engsel mendatar sepanjang x. */
    const engsel = (x, y, z, r, l) => { batang([x - l, y, z], [x + l, y, z], r, ARANG, r, 24); for (const k of [-1, 1]) { batang([x + k * l * 0.98, y, z], [x + k * (l + 0.10), y, z], r * 0.78, BAJA, r * 0.70, 22); batang([x + k * (l + 0.08), y, z], [x + k * (l + 0.16), y, z], r * 0.34, ABU, r * 0.30, 12); } };

    // Pinggul
    bagian(15, () => {
      badan([[-1.15, 0.45, 0.45], [-0.85, 0.95, 0.68], [-0.10, 1.12, 0.74], [0.22, 0.80, 0.60]], { depan: ARANG, samping: ABU, belakang: ARANG }, 0.35); tabung([[0.15, 0.62], [0.42, 0.56]], 24, ARANG, { rusuk: 0, sabuk: 0.4 });
      badan([[-1.55, 0.20, 0.14, 0, 0.72], [-1.25, 0.36, 0.26, 0, 0.74], [-0.35, 0.50, 0.32, 0, 0.72], [0.10, 0.42, 0.22, 0, 0.70]], { depan: CAT, samping: CAT, sudut: [0.46, 0.02, 0.025] }, 0.4); pelat(-0.20, -0.62, 0.20, -0.16, 1.03, 0.07, TUA); baut(0, -1.05, 1.02, 0.07);
      kembar(() => {
        lempeng([[0.30, 0.18], [1.12, 0.30], [1.24, -0.12], [0.86, -0.46], [0.42, -0.32]], 0.17, KUNYIT, 0.84, 0.92); baut(0.98, 0.04, 1.0, 0.055); lempeng([[0.70, -0.50], [1.18, -0.24], [1.30, -0.95], [1.02, -1.25], [0.72, -1.05]], 0.12, CAT, 0.72, 0.92);
        // Rok zirah di sisi pinggul
        di(1.52, -0.20, 0, () => miring('z', 0.16, () => { badan([[-1.55, 0.10, 0.42], [-1.15, 0.20, 0.66], [0.05, 0.22, 0.70], [0.30, 0.12, 0.50]], { depan: LAUT, samping: LAUT, belakang: LAUT_TUA, sudut: LAUT }, 0.4); di(0.20, 0, 0, () => miring('y', PI / 2, () => { panel(-0.48, -1.05, 0.48, -0.10, 0, CAT); })); pelat(-0.10, -0.95, 0.12, -0.2, 0.70, 0.05, CAT); }));
        di(0.55, -0.2, -0.72, () => miring('y', PI, () => panel(-0.42, -0.65, 0.42, 0.25, 0, LAUT)));
      });
    });

    // Dada, perut, meriam, sayap, dan ransel
    bagian(14, () => {
      lonjong([[0.30, 0.55, 0.48], [0.62, 0.66, 0.56], [1.30, 0.80, 0.64], [1.5, 0.84, 0.66]], HITAM, { n: 28, m: 2 }); for (let i = 0; i < 4; i++) tabung([[0.46 + i * 0.24, 0.62 + i * 0.05], [0.50 + i * 0.24, 0.72 + i * 0.05], [0.60 + i * 0.24, 0.72 + i * 0.05], [0.64 + i * 0.24, 0.62 + i * 0.05]], 28, i % 2 ? ARANG : ABU, { rusuk: 0, sabuk: 0 });
      badan([[1.20, 0.72, 0.62], [1.60, 1.24, 0.94], [2.50, 1.92, 1.16], [3.40, 1.96, 1.10], [3.92, 1.30, 0.78]], { depan: LAUT, samping: LAUT, belakang: LAUT_TUA, sudut: LAUT }, 0.36);
      kembar(() => {
        for (const x of [0.62, 0.84]) { batang([x, 0.40, 0.42], [x + 0.18, 1.50, 0.72], 0.10, ARANG, 0.10, 12); batang([x + 0.02, 0.55, 0.45], [x + 0.10, 1.0, 0.58], 0.13, BAJA, 0.13, 12); }
        // Kisi dada berbingkai kuning
        const L = [[0.56, 3.26], [1.62, 3.34], [1.82, 2.92], [1.60, 2.46], [0.74, 2.40], [0.50, 2.74]]; lempeng(L, 0.19, KUNYIT, 1.15, 0.94); const c = [1.14, 2.86]; const kecil = (k) => L.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]); lempeng(kecil(0.80), 0.03, HITAM, 1.335, 0.98);
        for (let i = 0; i < 5; i++) di(1.15, 2.56 + i * 0.145, 1.36, () => miring('x', 0.6, () => badan([[-0.05, 0.44 - Math.abs(i - 2) * 0.03, 0.02], [0.05, 0.44 - Math.abs(i - 2) * 0.03, 0.02]], BAJA)));
        // Pelat dada atas, kerah bertingkap lampu, dan sisipan merah
        lempeng([[0.06, 3.72], [0.60, 3.66], [0.46, 3.30], [0.40, 2.72], [0.06, 2.62]], 0.13, LAUT, 1.14, 0.93); baut(0.26, 3.42, 1.27, 0.05); baut(0.24, 2.86, 1.27, 0.04);
        di(1.12, 3.72, 0.78, () => miring('x', -0.72, () => { pelat(-0.36, -0.22, 0.36, 0.30, 0, 0.16, LAUT); pelat(-0.25, -0.12, 0.25, 0.20, 0.15, 0.03, HITAM); for (let i = 0; i < 3; i++) lampu([[-0.20, -0.06 + i * 0.09], [0.20, -0.06 + i * 0.09], [0.20, -0.02 + i * 0.09], [-0.20, -0.02 + i * 0.09]], 0.20, API); }));
        lempeng([[0.72, 1.98], [1.30, 2.24], [1.46, 1.98], [1.12, 1.52], [0.80, 1.44]], 0.13, CAT, 0.98, 0.92); lempeng([[0.10, 1.40], [0.62, 1.50], [0.70, 1.26], [0.40, 1.06], [0.10, 1.02]], 0.12, LAUT, 0.80, 0.92);
        di(1.93, 2.95, 0, () => miring('y', PI / 2, () => pelat(-0.6, -0.5, 0.6, 0.3, -0.04, 0.08, ARANG)));
        // Meriam bahu: tabung baja dengan jendela pijar
        di(1.62, 3.55, -0.62, () => miring('z', -0.05, () => miring('x', 0.05, () => {
          tabung([[-0.3, 0.46], [0.42, 0.50], [0.60, 0.42]], 28, ARANG, { rusuk: 0, sabuk: 0.4 }); tabung([[0.60, 0.37], [2.30, 0.37]], 28, ABU, { rusuk: 0, sabuk: 0.3 }); tabung([[2.25, 0.38], [2.33, 0.45], [2.78, 0.45], [2.86, 0.40], [2.86, 0.29], [2.60, 0.28]], 28, BAJA, { rusuk: 0, sabuk: 0.6 }); tabung([[2.62, 0.28], [2.60, 0.02]], 24, API, { rusuk: 0, sabuk: 0, nyala: 1 }); gelang(0.39, 0.04, 0.06, BAJA, { n: 28, y: 0.72 });
          pelat(-0.21, 0.92, 0.21, 2.08, 0.33, 0.08, ARANG); for (let i = 0; i < 7; i++) lampu([[-0.14, 0.99 + i * 0.15], [0.14, 0.99 + i * 0.15], [0.14, 1.09 + i * 0.15], [-0.14, 1.09 + i * 0.15]], 0.42, i % 2 ? [1, 0.46, 0.10] : API);
        })));
        // Sayap merah berujung baja
        lempeng([[1.75, 3.45], [3.75, 5.95], [4.02, 5.35], [3.75, 4.55], [3.35, 3.70], [2.30, 2.95]], 0.09, CAT, -1.05, 0.95); lempeng([[2.25, 3.65], [3.62, 5.45], [3.66, 5.05], [3.10, 3.95], [2.45, 3.35]], 0.13, TUA, -1.05, 0.92); batang([1.7, 3.3, -1.05], [3.70, 5.86, -1.05], 0.075, BAJA, 0.05, 10); for (const [x, y] of [[2.62, 3.86], [3.12, 4.55], [3.50, 5.12]]) baut(x, y, -0.93, 0.05);
        // Ransel pendorong
        badan([[0.95, 0.42, 0.45, 0.82, -1.35], [1.35, 0.64, 0.60, 0.82, -1.40], [3.3, 0.60, 0.52, 0.82, -1.40], [3.85, 0.32, 0.30, 0.82, -1.30]], { depan: ABU, samping: LAUT, belakang: LAUT, sudut: BAJA }, 0.35); di(0.82, 0, -1.98, () => miring('y', PI, () => { panel(-0.4, 1.7, 0.4, 3.0, -0.02, CAT); })); di(0.95, -0.35, -1.40, () => mesinRoket(0.54));
      });
      // Reaktor dada
      di(0, 2.06, 1.02, () => { badan([[-0.66, 0.36, 0.10], [-0.30, 0.68, 0.14], [0.32, 0.68, 0.14], [0.62, 0.40, 0.10]], ARANG, 0.2); miring('x', PI / 2, () => {
        gelang(0.50, 0.075, 0.10, BAJA, { n: 40, y: 0.16 }); gelang(0.40, 0.025, 0.05, SIAN, { n: 40, y: 0.20, nyala: 1 }); keliling(8, () => badan([[0.13, 0.05, 0.09, 0, 0.27], [0.18, 0.04, 0.08, 0, 0.27]], SIAN)); tabung([[0.14, 0.37], [0.15, 0.02]], 30, LAUT_TUA, { rusuk: 0, sabuk: 0 }); tabung([[0.17, 0.17], [0.20, 0.15], [0.21, 0.01]], 22, TERANG, { rusuk: 0, sabuk: 0, nyala: 1 }); }); });
      tabung([[3.70, 0.72], [3.92, 0.66], [4.02, 0.50]], 28, ABU, { rusuk: 0, sabuk: 0.5 }); di(0, 3.66, 0.74, () => miring('x', -0.5, () => pelat(-0.34, -0.12, 0.34, 0.20, 0, 0.14, BAJA)));
    });

    // Kepala
    bagian(0, () => {
      tabung([[3.86, 0.26], [4.25, 0.28]], 18, HITAM, { rusuk: 0, sabuk: 0 }); badan([[4.08, 0.34, 0.36], [4.32, 0.54, 0.56], [4.98, 0.60, 0.64], [5.36, 0.46, 0.50], [5.52, 0.24, 0.28]], { depan: LAUT, samping: LAUT, belakang: LAUT_TUA, sudut: LAUT }, 0.42);
      lempeng([[-0.34, 4.66], [0.34, 4.66], [0.36, 4.42], [0.16, 4.10], [-0.16, 4.10], [-0.36, 4.42]], 0.13, PERAK, 0.58, 0.88); for (const y of [4.26, 4.36, 4.46]) pelat(-0.13, y, 0.13, y + 0.035, 0.705, 0.012, HITAM); pelat(-0.10, 4.02, 0.10, 4.20, 0.60, 0.16, CAT);
      // Visor: satu kaca hitam melengkung tanpa mata, berbingkai abu
      { const muka = (u) => 0.74 - 0.20 * u * u; const atas = (u) => 4.945 + 0.03 * Math.abs(u); const bawah = (u) => 4.585 + 0.13 * Math.abs(u) ** 1.2; const W = 0.50;
        a.kulit(Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [u * W, bawah(u) + (atas(u) - bawah(u)) * t, muka(u) - 0.10 + 0.15 * Math.sin(PI * t) ** 0.6]; }); }), KACA, { rusuk: 0, sabuk: 0 });
        const tepi = (f) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * W, f(u), muka(u) - 0.06]; }); selang([...tepi(bawah), ...tepi(atas).reverse(), tepi(bawah)[0]], 0.028, ABU, { n: 10, m: 2, tutup: true }); }
      kembar(() => {
        lempeng([[0.30, 4.62], [0.52, 4.74], [0.56, 4.38], [0.36, 4.18]], 0.10, LAUT, 0.52, 0.9);
        lempeng([[0.0, 5.02], [0.02, 5.26], [0.56, 5.42], [0.60, 5.12], [0.36, 4.94]], 0.09, KUNYIT, 0.60, 0.9); batang([0.52, 4.74, -0.02], [0.72, 4.74, -0.02], 0.22, ABU, 0.20, 20); batang([0.70, 4.74, -0.02], [0.76, 4.74, -0.02], 0.12, BAJA, 0.12, 14); batang([0.70, 4.82, -0.06], [0.80, 6.05, -0.20], 0.035, BAJA, 0.012, 8);
      });
      badan([[4.98, 0.09, 0.10, 0, 0.66], [5.40, 0.13, 0.26, 0, 0.46], [5.86, 0.10, 0.24, 0, 0.22], [6.12, 0.05, 0.10, 0, 0.06]], { depan: KUNYIT, samping: KUNYIT, sudut: [0.76, 0.46, 0.05] }, 0.4); lampu([[0, 5.08], [0.06, 5.18], [0, 5.32], [-0.06, 5.18]], 0.80);
    });

    kembar((s) => {
      // Bahu berisi sembilan rudal, dan lengan atas
      bagian(s > 0 ? 1 : 2, () => {
        const [X, Y] = T_BAHU; bola2(X - 0.32, Y - 0.05, 0.52);
        di(X + 0.22, Y + 0.35, 0.02, () => {
          badan([[-1.08, 0.62, 0.72], [-0.76, 0.96, 0.98], [0.62, 0.98, 1.0], [0.98, 0.70, 0.76]], { depan: CAT, samping: CAT, belakang: TUA, sudut: BAJA }, 0.30);
          lempeng([[-0.66, 0.82], [0.66, 0.82], [0.90, 0.56], [0.90, -0.62], [0.66, -0.88], [-0.66, -0.88], [-0.90, -0.62], [-0.90, 0.56]], 0.14, CAT, 1.02, 0.93); pelat(-0.68, -0.68, 0.68, 0.62, 1.13, 0.05, HITAM);
          for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) di(-0.42 + i * 0.42, -0.45 + k * 0.42, 1.14, () => miring('x', PI / 2, () => { gelang(0.165, 0.022, 0.06, BAJA, { n: 20, y: 0.03 }); tabung([[0, 0.145], [0.06, 0.145], [0.13, 0.10], [0.17, 0.02]], 18, PERAK, { rusuk: 0, sabuk: 0 }); }));
          di(0.97, 0, 0, () => miring('y', PI / 2, () => { pelat(-0.72, -0.62, 0.72, 0.52, -0.02, 0.16, BAJA); pelat(-0.46, -0.40, 0.46, 0.30, 0.13, 0.05, ABU); for (const y of [-0.24, -0.05, 0.14]) pelat(-0.36, y, 0.36, y + 0.09, 0.17, 0.03, HITAM); })); di(0, 0.86, 0, () => badan([[0, 0.52, 0.56], [0.16, 0.46, 0.48]], BAJA, 0.3));
        });
        badan([[1.30, 0.30, 0.32, 2.82], [1.55, 0.42, 0.42, 2.80], [2.20, 0.44, 0.44, 2.70], [2.5, 0.34, 0.34, 2.66]], { depan: BAJA, samping: ABU, belakang: ARANG, sudut: PERAK }, 0.35); pelat(2.58, 1.62, 2.94, 2.12, 0.42, 0.07, ABU); batang([2.40, 1.35, 0.10], [2.32, 2.3, 0.10], 0.08, BAJA, 0.08, 10);
      });
      bagian(s > 0 ? 3 : 4, () => {
        engsel(T_SIKU[0], T_SIKU[1], 0, 0.36, 0.34); badan([[-0.78, 0.44, 0.48, 2.95, 0.03], [-0.40, 0.60, 0.64, 2.94, 0.03], [0.42, 0.62, 0.66, 2.90], [0.74, 0.42, 0.46, 2.87]], { depan: CAT, samping: CAT, belakang: TUA, sudut: CAT }, 0.36);
        lempeng([[2.62, 0.62], [3.16, 0.62], [3.30, 0.16], [3.10, -0.46], [2.76, -0.46], [2.56, 0.16]], 0.13, CAT, 0.68, 0.92); pelat(2.80, -0.18, 3.06, 0.40, 0.80, 0.05, TUA); lempeng([[3.30, 0.66], [3.62, 0.44], [3.60, -0.36], [3.36, -0.62], [3.24, 0.0]], 0.30, KUNYIT, 0.26, 0.90); di(3.55, 0, 0, () => miring('y', PI / 2, () => { panel(-0.42, -0.42, 0.42, 0.50, -0.02, KUNYIT); }));
        badan([[-1.02, 0.36, 0.38, 2.95, 0.04], [-0.92, 0.50, 0.52, 2.95, 0.04], [-0.70, 0.52, 0.54, 2.95, 0.04]], { depan: BAJA, samping: PERAK }, 0.36); for (const x of [2.68, 3.22]) baut(x, -0.82, 0.57, 0.05);
      });
      bagian(s > 0 ? 5 : 6, () => {
        const [X, Y] = T_PERGELANGAN; bola2(X, Y, 0.26); badan([[-1.78, 0.27, 0.15, X, 0.07], [-1.62, 0.34, 0.20, X, 0.07], [-1.24, 0.32, 0.22, X, 0.06], [-1.10, 0.22, 0.18, X, 0.05]], { depan: LAUT, samping: LAUT, belakang: ARANG, sudut: LAUT }, 0.35); pelat(X - 0.20, -1.60, X + 0.20, -1.28, 0.26, 0.05, LAUT_TUA);
        for (let i = 0; i < 4; i++) { const x = X - 0.25 + i * 0.165; const l = [0.30, 0.36, 0.34, 0.26][i]; const P = [[x, -1.76, 0.08], [x + (i - 1.5) * 0.02, -1.76 - l, 0.16], [x + (i - 1.5) * 0.02, -1.76 - l * 1.75, 0.32]]; batang(P[0], P[1], 0.080, ABU, 0.074, 10); batang(P[1], P[2], 0.074, ARANG, 0.055, 10); for (const p of P.slice(0, 2)) di(...p, () => bola(0.092, BAJA, { n: 12, m: 7 })); }
        batang([X - 0.30, -1.36, 0.12], [X - 0.46, -1.68, 0.28], 0.085, ABU, 0.08, 10); batang([X - 0.46, -1.68, 0.28], [X - 0.42, -1.98, 0.38], 0.078, ARANG, 0.055, 10); di(X - 0.46, -1.68, 0.28, () => bola(0.095, BAJA, { n: 12, m: 7 }));
      });
      // Kaki
      bagian(s > 0 ? 7 : 8, () => {
        bola2(T_PINGGUL[0], T_PINGGUL[1], 0.44); badan([[-2.72, 0.38, 0.42, 1.07, 0.02], [-2.45, 0.52, 0.56, 1.06, 0.02], [-1.35, 0.60, 0.64, 1.0], [-0.92, 0.42, 0.46, 0.95]], { depan: LAUT, samping: LAUT, belakang: LAUT_TUA, sudut: LAUT }, 0.36);
        lempeng([[0.72, -1.22], [1.32, -1.22], [1.42, -1.85], [1.24, -2.34], [0.84, -2.34], [0.66, -1.85]], 0.12, KUNYIT, 0.66, 0.92); for (const y of [-1.42, -2.16]) for (const x of [0.88, 1.20]) baut(x, y, 0.77, 0.045); di(1.60, -1.8, 0, () => miring('y', PI / 2, () => panel(-0.40, -0.45, 0.40, 0.45, -0.03, LAUT_TUA)));
        for (const z of [-0.3]) batang([1.42, -1.6, z], [1.42, -2.7, z], 0.09, BAJA, 0.09, 10);
      });
      bagian(s > 0 ? 9 : 10, () => {
        engsel(T_LUTUT[0], T_LUTUT[1], 0, 0.40, 0.46); badan([[-3.62, 0.24, 0.12, 1.10, 0.50], [-3.40, 0.40, 0.24, 1.10, 0.50], [-2.72, 0.44, 0.26, 1.09, 0.48], [-2.48, 0.26, 0.14, 1.08, 0.44]], { depan: LAUT, samping: LAUT, sudut: LAUT }, 0.42); pelat(0.90, -3.20, 1.30, -2.82, 0.73, 0.06, LAUT_TUA);
        badan([[-5.40, 0.44, 0.46, 1.27], [-5.10, 0.74, 0.76, 1.26], [-4.30, 0.72, 0.74, 1.20], [-3.45, 0.42, 0.44, 1.12]], { depan: CAT, samping: CAT, belakang: TUA, sudut: CAT }, 0.36); lempeng([[0.80, -3.72], [1.46, -3.72], [1.72, -4.40], [1.98, -5.12], [1.70, -5.36], [0.86, -5.36], [0.58, -5.12], [0.70, -4.40]], 0.17, CAT, 0.74, 0.93); pelat(1.06, -4.96, 1.48, -4.14, 0.90, 0.05, TUA); for (const x of [0.86, 1.70]) baut(x, -5.08, 0.91, 0.055);
        di(1.96, -4.62, 0, () => miring('y', PI / 2, () => { pelat(-0.56, -0.60, 0.56, 0.62, -0.10, 0.14, ARANG); for (let i = 0; i < 5; i++) di(0, -0.42 + i * 0.21, 0.06, () => miring('x', 0.5, () => badan([[-0.06, 0.44, 0.025], [0.06, 0.44, 0.025]], BAJA))); })); engsel(1.27, -5.05, -0.72, 0.27, 0.44); di(1.2, -4.3, -0.72, () => miring('y', PI, () => panel(-0.4, -0.45, 0.4, 0.5, 0, CAT)));
      });
      bagian(s > 0 ? 11 : 12, () => {
        const X = T_MATAKAKI[0] + 0.02; bola2(X, T_MATAKAKI[1], 0.34); badan([[-6.34, 0.66, 0.98, X, 0.24], [-6.20, 0.70, 1.02, X, 0.24], [-6.05, 0.66, 0.98, X, 0.24]], ARANG, 0.3); badan([[-6.08, 0.60, 0.92, X, 0.22], [-5.80, 0.56, 0.80, X, 0.16], [-5.48, 0.38, 0.42, X, 0.04]], { depan: LAUT, samping: LAUT, belakang: LAUT_TUA, sudut: LAUT }, 0.36);
        badan([[-6.24, 0.56, 0.24, X, 1.14], [-6.0, 0.54, 0.24, X, 1.06], [-5.84, 0.42, 0.14, X, 0.96]], { depan: BAJA, samping: ABU, sudut: PERAK }, 0.4); kembar2(X, () => pelat(0.12, -6.16, 0.40, -5.98, 1.36, 0.05, ARANG)); di(X, -6.40, -0.15, () => { tabung([[0.05, 0.36], [-0.02, 0.38], [-0.03, 0.30]], 20, ABU, { rusuk: 0, sabuk: 0 }); api(0.62); });
      });
    });
    function bola2(x, y, k) { di(x, y, 0, () => { bola(k, ARANG, { n: 24, m: 14 }); gelang(k * 0.98, 0.05, 0.08, BAJA, { n: 28 }); }); }
    function kembar2(x, isi) { di(x, 0, 0, () => kembar(isi)); }
  }
  /* Sikap TITAN: [0-4 badan: angguk, hadap, miring, geser x, geser y; 5-7 dada: angguk, putar, miring; 8-10 kepala: angguk, putar, miring;
     11-16 lengan kanan: depan, luar, arah tekuk, tekuk siku, tangan depan, tangan samping; 17-22 lengan kiri;
     23-27 kaki kanan: depan, luar, lutut, telapak angguk, telapak miring; 28-32 kaki kiri; 33 kantuk, tidak digambar sejak wajahnya kaca] */
  const SIKAP_TITAN = {
    siaga: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0.16, 0, 0.32, 0.1, 0, 0.05, 0.16, 0, 0.32, 0.1, 0, 0.02, 0.10, 0.06, 0.04, -0.10, 0.02, 0.10, 0.06, 0.04, -0.10, 0],
    jongkok: [0.10, 0, 0, 0, -1.35, 0.42, 0, 0, -0.35, 0, 0, -0.75, 0.45, 0, 1.25, 0.2, 0, -0.75, 0.45, 0, 1.25, 0.2, 0, 1.05, 0.22, 1.75, -0.80, -0.22, 1.05, 0.22, 1.75, -0.80, -0.22, 0],
    terbang: [0, 0, 0, 0, 0, -0.10, -0.25, 0, -0.35, 0, 0, 3.05, 0.05, 0, 0.10, 0, 0, -0.25, 0.35, 0, 1.95, 0, 0, -0.18, 0.06, 0.10, 0.75, 0, 0.75, 0.10, 1.55, 0.6, 0, 0],
    salto: [0, 0, 0, 0, 0, 0.60, 0, 0, 0.45, 0, 0, 1.15, 0.25, -0.3, 1.75, 0, 0, 1.15, 0.25, -0.3, 1.75, 0, 0, 1.85, 0.12, 2.15, 0.3, 0, 1.85, 0.12, 2.15, 0.3, 0, 0],
    tendang: [0, 0, 0, 0, 0, -0.30, 0.45, 0, 0, -0.3, 0, -0.35, 0.95, 1.0, 1.25, 0, 0, 0.55, 0.80, -0.6, 1.55, 0, 0, 1.45, 0.42, 0.05, -0.35, 0, -0.10, 0.10, 1.70, 0.5, 0, 0],
    mendarat: [0.10, 0, 0, 0, -2.45, 0.55, 0.20, 0, -0.55, -0.1, 0, 0.95, 0.10, 0, 0.35, 0, 0, -0.65, 1.25, 0, 0.45, 0, 0, 1.50, 0.20, 1.95, -0.35, -0.2, -0.05, 0.22, 1.80, 0.70, 0, 0],
    otot: [-0.06, 0, 0, 0, -0.28, -0.14, 0, 0, -0.10, 0.55, 0, 0.10, 1.50, 1.57, 2.05, 0.5, 0, 0.10, 1.50, 1.57, 2.05, 0.5, 0, 0.18, 0.30, 0.30, -0.12, -0.30, 0.18, 0.30, 0.30, -0.12, -0.30, 0],
    lemas: [0.06, 0, 0, 0, -0.45, 0.52, 0, 0.06, 0.55, 0, 0.12, 0.62, 0.02, 0, 0.15, 0.1, 0, 0.62, 0.02, 0, 0.15, 0.1, 0, 0.42, 0.10, 0.75, -0.42, -0.1, 0.42, 0.10, 0.75, -0.42, -0.1, 0.75],
    malas: [0.02, 0.10, -0.15, 0, -0.10, 0.04, -0.10, -0.03, 0.16, 0.22, -0.20, 0.10, 0.62, -0.95, 0.95, 0.25, 0.62, -0.12, 0.72, -1.40, 1.50, 0.1, 0, 0.30, -0.42, 0.34, 0.10, 0.50, -0.10, -0.12, 0.04, 0.06, 0.26, 0.62],
    kaget: [-0.10, 0, 0, 0, 0.30, -0.22, 0, 0, -0.25, 0, 0, 0.35, 1.05, 1.2, 1.55, -0.5, 0, 0.35, 1.05, 1.2, 1.55, -0.5, 0, 0.45, 0.35, 0.80, 0.3, -0.1, 0.25, 0.35, 0.60, 0.3, -0.1, 0],
    rebah: [0, 0.10, 0, 0, 0, 0, 0, -0.34, 0.08, 0.10, -0.24, 0.10, 0.05, -1.1, 0.75, 0.2, 0, 0.12, 2.30, 1.45, 2.05, 0.3, 0, 0.55, 0.34, 1.25, 0.2, 0, 0.05, 0.02, 0.10, 0.4, 0, 0.62],
  };
  /** Menulis semua matriks TITAN untuk satu sikap. */
  function gerakTitan(T, t, f, a, gaya) {
    let q = gaya?.q; if (!q) { q = [...SIKAP_TITAN.siaga]; q[5] += Math.sin(t * 1.4) * 0.018; q[4] += Math.sin(t * 1.4) * 0.03; q[9] += Math.sin(t * 0.6) * 0.35; q[12] += Math.sin(t * 1.4) * 0.025; q[18] += Math.sin(t * 1.4) * 0.025; q[14] += Math.sin(t * 0.9) * 0.06; q[20] += Math.sin(t * 0.9 + 1) * 0.06; }
    const pinggul = rangkai(pindah(q[3], q[4], 0), RZ(q[2]), RY(q[1]), RX(q[0])); T.set(pinggul, 15 * 16);
    const dada = kali(pinggul, poros(T_PINGGANG, RZ(q[7]), RY(q[6]), RX(q[5]))); T.set(dada, 14 * 16);
    const kepala = kali(dada, poros(T_LEHER, RZ(q[10]), RY(q[9]), RX(q[8]))); T.set(kepala, 0);
    for (const [s, i, j, n] of [[1, 11, 23, 0], [-1, 17, 28, 1]]) {
      const di = (p) => [p[0] * s, p[1], p[2]];
      const atas = kali(dada, poros(di(T_BAHU), RZ(s * q[i + 1]), RX(-q[i]))); T.set(atas, (1 + n) * 16); const bawah = kali(atas, poros(di(T_SIKU), RY(s * q[i + 2]), RX(-q[i + 3]))); T.set(bawah, (3 + n) * 16); T.set(kali(bawah, poros(di(T_PERGELANGAN), RZ(s * q[i + 5]), RX(-q[i + 4]))), (5 + n) * 16);
      const paha = kali(pinggul, poros(di(T_PINGGUL), RZ(s * q[j + 1]), RX(-q[j]))); T.set(paha, (7 + n) * 16); const betis = kali(paha, poros(di(T_LUTUT), RX(q[j + 2]))); T.set(betis, (9 + n) * 16); T.set(kali(betis, poros(di(T_MATAKAKI), RZ(s * q[j + 4]), RX(q[j + 3]))), (11 + n) * 16);
    }
  }
  /** Letak sebuah titik di bagian tertentu pada sikap q, dalam satuan badan. */
  const TITIK_T = new Float32Array(256);
  function titikTitan(q, daftar) { gerakTitan(TITIK_T, 0, 0, 0, { q }); return daftar.map(([no, p]) => [0, 1, 2].map((i) => TITIK_T[no * 16 + i] * p[0] + TITIK_T[no * 16 + 4 + i] * p[1] + TITIK_T[no * 16 + 8 + i] * p[2] + TITIK_T[no * 16 + 12 + i])); }
  /** Dipakai alat/panggang-cahaya.js: sendi direnggangkan sedikit, supaya lengan tidak menggelapkan badan. */
  const PANGGANG_TITAN = { q: SIKAP_TITAN.siaga.map((v, i) => ({ 12: 0.45, 18: 0.45, 33: 1 }[i] ?? v)) };

  /* ---- 6. VIPER: pesawat tempur pencegat.
     Bagian: 0-1 sirip hidung, 2-3 rudal sayap, 4-5 api rudal, 6-7 peluru beruntun, 8-9 ledakan di sasaran, 10-11 sasaran di tepi kartu,
     12-13 jejak belokan, 14 kilat laras, 15 badan. Kanan (x positif) lebih dulu. ---- */
  const RUDAL = [2.75, -0.75, 0.50]; const LARAS = [5.12, 1.0, 0];
  const viper = (a) => a.bagian(15, () => bangunViper(a));
  function bangunViper(a) {
    const { badan, pelat, kembar, di, miring, batang, gelang, tabung, bola, lempeng, bagian, keliling, lonjong, selang, segitiga, acak, api } = a; const { baut, panel, kisi, mesinRoket } = zirah(a);
    const CAT = [0.40, 0.014, 0.020]; const TUA = [0.20, 0.009, 0.015]; const KULIT = [0.52, 0.535, 0.575]; const KULIT_TUA = [0.34, 0.35, 0.385]; const SIAN = [0.22, 0.70, 1]; const TERANG = [0.76, 0.95, 1]; const API = [1, 0.46, 0.08]; const KUNYIT = [0.70, 0.40, 0.03];
    const lampu = (t, z, warna = SIAN) => { for (let i = 1; i < t.length - 1; i++) segitiga([...t[0], z], [...t[i], z], [...t[i + 1], z], warna, 1); };
    const garisPanel = (x0, y0, x1, y1, z) => pelat(Math.min(x0, x1) - 0.012, Math.min(y0, y1) - 0.012, Math.max(x0, x1) + 0.012, Math.max(y0, y1) + 0.012, z, 0.008, HITAM);

    // Badan ramping: hidung runcing, bahu melebar, ekor persegi
    lonjong([[-4.55, 0.52, 0.46], [-4.1, 0.66, 0.56], [-1.8, 0.74, 0.66], [0.6, 0.76, 0.72], [2.4, 0.72, 0.62], [4.2, 0.52, 0.46], [5.8, 0.30, 0.27], [7.0, 0.10, 0.09], [7.45, 0.012, 0.012]], KULIT, { n: 28, m: 5, kotak: 2.7 });
    for (const [y, r] of [[5.55, 0.335], [4.35, 0.505]]) gelang(r, 0.010, 0.018, HITAM, { n: 36, y });
    // Pita merah di hidung, panel, dan tanda
    di(0, 4.75, 0.415, () => miring('x', -0.125, () => { pelat(-0.095, -1.05, 0.095, 0.95, 0, 0.035, CAT); })); kembar(() => { di(0.44, 4.0, 0.26, () => miring('y', 0.85, () => miring('x', -0.12, () => { pelat(-0.13, -1.0, 0.13, 0.75, 0.03, 0.03, CAT); }))); for (const y of [3.55, 3.1]) baut(0.25, y, 0.53, 0.028, KULIT_TUA); });
    // Kanopi: kaca gelap, bingkai baja, dan pilot kecil di dalam
    lonjong([[-0.35, 0.05, 0.05, 0, 0.60], [-0.05, 0.34, 0.24, 0, 0.62], [0.9, 0.43, 0.46, 0, 0.58], [1.9, 0.38, 0.40, 0, 0.50], [2.85, 0.18, 0.17, 0, 0.44], [3.2, 0.03, 0.03, 0, 0.42]], [0.012, 0.030, 0.050], { n: 26, m: 5 });
    for (const [y, w, h, z] of [[0.35, 0.405, 0.375, 0.60], [1.45, 0.425, 0.455, 0.545], [2.45, 0.285, 0.29, 0.465]]) selang(Array.from({ length: 9 }, (_, i) => { const u = PI * i / 8; return [Math.cos(u) * w, y, z + Math.sin(u) * h]; }), 0.030, BAJA, { n: 8, m: 2 }); kembar(() => selang([[0.05, -0.38, 0.66], [0.40, 0.0, 0.62], [0.46, 0.9, 0.58], [0.41, 1.9, 0.50], [0.20, 2.85, 0.44], [0.02, 3.24, 0.44]], 0.036, ABU, { n: 8, m: 4 }));
    lampu([[-0.16, 1.72], [0.16, 1.72], [0.12, 1.88], [-0.12, 1.88]], 0.912, [0.16, 0.46, 0.75]); lampu([[-0.10, 0.62], [0.10, 0.62], [0.10, 0.70], [-0.10, 0.70]], 1.050, [0.5, 0.10, 0.08]);
    // Punggung di belakang kanopi
    pelat(-0.34, -1.75, 0.34, -0.55, 0.68, 0.06, KULIT_TUA); pelat(-0.24, -1.62, 0.24, -1.10, 0.735, 0.03, ABU); kisi(-0.24, -3.05, 0.24, -2.05, 0.60, 6, ABU); pelat(-0.40, -4.20, 0.40, -3.25, 0.50, 0.08, KULIT_TUA); kembar(() => { for (const y of [-1.35, -2.0, -2.65]) { pelat(0.44, y, 0.60, y + 0.42, 0.55, 0.05, ARANG); lampu([[0.48, y + 0.08], [0.56, y + 0.08], [0.56, y + 0.34], [0.48, y + 0.34]], 0.612); } baut(0.28, -0.72, 0.745, 0.04); pelat(0.30, -0.44, 0.48, -0.12, 0.62, 0.06, KUNYIT); });
    di(0, -5.15, 0, () => mesinRoket(0.40));

    kembar((s) => {
      // Sayap delta: kulit perak, panel merah, tepi depan baja, dan garis tanda
      lempeng([[0.62, 3.05], [1.10, 1.65], [1.70, 0.65], [5.02, -2.25], [5.02, -3.55], [4.55, -3.62], [3.20, -3.05], [0.70, -3.35]], 0.13, KULIT, -0.02, 0.975);
      lempeng([[1.55, -0.02], [4.35, -2.30], [4.40, -3.02], [3.15, -2.55], [1.55, -2.70]], 0.185, CAT, -0.02, 0.975); lempeng([[0.72, 2.75], [1.08, 1.70], [1.66, 0.76], [1.66, 0.40], [0.98, 1.25], [0.72, 2.0]], 0.17, KULIT_TUA, -0.02, 0.96);
      batang([1.72, 0.66, 0], [5.0, -2.22, 0], 0.075, BAJA, 0.065, 10); garisPanel(2.2, -2.62, 2.2, -0.60, 0.162); garisPanel(3.35, -2.6, 3.35, -1.55, 0.162); garisPanel(4.55, -3.45, 4.55, -2.05, 0.108);
      lempeng([[3.10, -2.42], [4.30, -2.86], [4.30, -2.98], [3.10, -2.54]], 0.20, KUNYIT, -0.02, 0.98); for (const [x, y] of [[1.8, -0.5], [2.6, -1.3], [3.7, -2.1], [4.15, -2.5]]) baut(x, y, 0.165, 0.035); for (let i = 0; i < 3; i++) lampu([[3.62 + i * 0.16, -2.18 - i * 0.12], [3.70 + i * 0.16, -2.24 - i * 0.12], [3.70 + i * 0.16, -2.32 - i * 0.12], [3.62 + i * 0.16, -2.26 - i * 0.12]], 0.172, API);
      lempeng([[3.30, -2.98], [4.50, -3.50], [4.46, -3.66], [3.28, -3.18]], 0.10, KULIT_TUA, -0.02); // kemudi guling
      // Celah energi segi enam di pangkal sayap
      { const H = (k) => [[0, 0.62], [0.36, 0.34], [0.36, -0.34], [0, -0.62], [-0.20, -0.42], [-0.20, 0.42]].map(([x, y]) => [2.02 + x * k, -1.05 + y * k]); lempeng(H(1.12), 0.24, ARANG, -0.02, 0.96); const [p, q] = [H(0.92), H(0.72)]; for (let i = 0; i < 6; i++) { const k = (i + 1) % 6; segitiga([...p[i], 0.232], [...p[k], 0.232], [...q[i], 0.232], SIAN, 1); segitiga([...p[k], 0.232], [...q[k], 0.232], [...q[i], 0.232], SIAN, 1); } lempeng(H(0.55), 0.25, HITAM, -0.02); }
      // Gondola mesin dengan mulut udara miring dan lampu jingga
      di(1.22, 0, 0.22, () => {
        badan([[-4.55, 0.46, 0.48], [-4.2, 0.54, 0.56], [-1.2, 0.56, 0.62], [0.05, 0.52, 0.60], [0.55, 0.46, 0.52]], { depan: ABU, samping: ARANG, belakang: ARANG, sudut: [0.27, 0.28, 0.32] }, 0.42);
        badan([[0.50, 0.50, 0.56], [0.72, 0.50, 0.56, 0, -0.02], [0.80, 0.45, 0.50, 0, -0.02]], BAJA, 0.42); badan([[0.60, 0.38, 0.42], [0.815, 0.38, 0.42, 0, -0.02]], HITAM, 0.4); for (const x of [-0.22, 0, 0.22]) pelat(x - 0.025, 0.70, x + 0.025, 0.84, -0.42, 0.80, BAJA);
        pelat(-0.34, -0.55, 0.34, 0.36, 0.60, 0.06, KULIT_TUA); pelat(-0.30, -3.05, 0.30, -0.80, 0.60, 0.08, ARANG); pelat(-0.13, -2.55, 0.13, -1.15, 0.67, 0.05, HITAM); for (let i = 0; i < 6; i++) lampu([[-0.075, -2.45 + i * 0.21], [0.075, -2.45 + i * 0.21], [0.075, -2.30 + i * 0.21], [-0.075, -2.30 + i * 0.21]], 0.728, API); kisi(-0.28, -4.0, 0.28, -3.2, 0.56, 5, ABU);
        for (const [x, y] of [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.42], [0.24, -0.42]]) baut(x, y, 0.655, 0.035); di(0.56, 0, 0, () => miring('y', PI / 2, () => { panel(-0.36, -3.9, 0.36, -2.2, -0.02, KULIT_TUA); panel(-0.36, -1.9, 0.36, -0.3, 0.02, CAT); }));
        tabung([[-4.45, 0.50], [-4.70, 0.54], [-4.80, 0.48]], 28, BAJA, { rusuk: 0, sabuk: 0.5 }); di(0, -5.75, 0, () => { mesinRoket(0.56); keliling(12, () => badan([[0.02, 0.10, 0.03, 0, 0.55], [0.55, 0.11, 0.03, 0, 0.50]], ABU)); });
      });
      // Sirip tegak miring keluar
      di(1.62, 0, 0.62, () => miring('y', -PI / 2 + 0.55, () => { lempeng([[0, -1.9], [0.30, -2.15], [1.85, -3.75], [1.95, -4.95], [1.55, -5.0], [0, -4.1]], 0.075, CAT, 0, 0.95); lempeng([[0.95, -3.0], [1.70, -3.85], [1.74, -4.55], [1.0, -4.15]], 0.095, TUA, 0, 0.94); batang([1.88, -3.75, 0], [1.96, -5.0, 0], 0.05, BAJA, 0.05, 8); }));
      // Laras panjang di ujung sayap
      { const X = LARAS[0]; batang([X, -3.85, 0], [X, -1.75, 0], 0.17, ABU, 0.15, 18); batang([X, -1.80, 0], [X, -1.62, 0], 0.20, BAJA, 0.18, 18); batang([X, -1.65, 0], [X, -0.3, 0], 0.095, ARANG, 0.085, 14); batang([X, -0.35, 0], [X, 0.95, 0], 0.052, BAJA, 0.045, 12); batang([X, 0.62, 0], [X, 1.0, 0], 0.075, ARANG, 0.075, 12); for (const y of [-3.3, -2.9, -2.5]) batang([X, y, 0], [X, y + 0.10, 0], 0.195, BAJA, 0.195, 18); batang([X, -3.98, 0], [X, -3.84, 0], 0.12, SIAN, 0.15, 14); di(X, -3.95, 0, () => bola(0.10, TERANG, { n: 12, m: 8, nyala: 1 })); pelat(X - 0.07, -2.35, X + 0.07, -1.95, 0.14, 0.05, CAT); }
      batang([RUDAL[0], -2.2, 0.12], [RUDAL[0], 0.1, 0.12], 0.11, ABU, 0.09, 10); // rel rudal

      bagian(s > 0 ? 0 : 1, () => { lempeng([[0.42, 4.65], [0.78, 4.30], [1.95, 3.42], [2.0, 3.02], [0.95, 3.32], [0.46, 3.30]], 0.075, CAT, 0.05, 0.95); batang([0.70, 4.36, 0.05], [1.94, 3.42, 0.05], 0.038, BAJA, 0.03, 8); lempeng([[0.75, 3.95], [1.55, 3.42], [1.55, 3.30], [0.80, 3.48]], 0.095, TUA, 0.05); });
      bagian(s > 0 ? 2 : 3, () => di(...RUDAL, () => {
        tabung([[-1.75, 0.13], [-1.66, 0.17], [1.05, 0.17]], 22, PUTIH, { rusuk: 0, sabuk: 0.4 }); tabung([[1.05, 0.172], [1.45, 0.145], [1.85, 0.07], [2.0, 0.01]], 22, CAT, { rusuk: 0, sabuk: 0.3 }); for (const y of [0.75, -0.35, -1.1]) gelang(0.17, 0.012, y > 0 ? 0.14 : 0.05, y > 0 ? CAT : ABU, { n: 22, y });
        keliling(4, () => { di(0, 0, 0, () => { lempeng([[0.14, -0.95], [0.46, -1.35], [0.46, -1.80], [0.14, -1.65]], 0.026, BAJA); lempeng([[0.14, 0.42], [0.34, 0.16], [0.34, -0.02], [0.14, 0.02]], 0.022, BAJA); }); }, PI / 4); tabung([[-1.74, 0.12], [-1.88, 0.14], [-1.90, 0.10]], 18, ARANG, { rusuk: 0, sabuk: 0 });
      }));
      bagian(s > 0 ? 4 : 5, () => di(RUDAL[0], RUDAL[1] - 1.88, RUDAL[2], () => api(0.36)));
      // Peluru: garis putus sepanjang satu satuan ke atas, direntangkan sampai sasaran
      bagian(s > 0 ? 6 : 7, () => { for (let i = 0; i < 5; i++) { const y = i * 0.2; batang([0, y, 0], [0, y + 0.09, 0], 0.018, SIAN, 0.045, 6); batang([0, y + 0.085, 0], [0, y + 0.115, 0], 0.045, TERANG, 0.02, 6); for (const [u, v] of [[1, 0], [0, 1]]) { segitiga([-u * 0.05, y + 0.02, -v * 0.05], [u * 0.05, y + 0.02, v * 0.05], [0, y + 0.115, 0], TERANG, 1); } } });
      // Ledakan kecil: serpih menyala ke segala arah
      bagian(s > 0 ? 8 : 9, () => { bola(0.34, [1, 0.93, 0.75], { n: 14, m: 8, nyala: 1 }); for (let i = 0; i < 46; i++) { const u = acak() * 2 * PI; const y = acak() * 2 - 1; const m = Math.sqrt(1 - y * y); const v = [Math.cos(u) * m, y, Math.sin(u) * m * 0.7]; const q = 0.4 + acak() * 1.25; const e = 0.022 + acak() * 0.03; const l = 0.2 + acak() * 0.5; const n = [-v[1], v[0], 0]; const t = (d, k) => v.map((x, j) => x * d + n[j] * k); const w = [[0.45, 0.85, 1], [1, 0.62, 0.20], [1, 0.90, 0.66]][i % 3]; segitiga(t(q - l, 0), t(q, e), t(q, -e), w, 1); segitiga(t(q, e), t(q + l * 0.35, 0), t(q, -e), w, 1); } });
      // Sasaran segi enam yang menempel di tepi kartu
      bagian(s > 0 ? 10 : 11, () => miring('x', PI / 2, () => { const segi = (r0, r1, y0, y1, w, nyala = 0) => gelang((r0 + r1) / 2, (r1 - r0) / 2, (y1 - y0) / 2, w, { n: 6, nyala, y: (y0 + y1) / 2 }); segi(0.62, 0.92, -0.10, 0.16, BAJA); segi(0.46, 0.60, 0, 0.14, SIAN, 1); segi(0.26, 0.44, -0.02, 0.10, ARANG); tabung([[0.06, 0.26], [0.10, 0.20], [0.11, 0.01]], 6, TERANG, { rusuk: 0, sabuk: 0, nyala: 1 }); }));
      // Jejak belokan: pita tipis melengkung di belakang mesin dan ujung sayap
      bagian(s > 0 ? 12 : 13, () => { const pita = (x0, y0, z, l, k, w, tebal) => { const n = 26; for (const [e, q] of [[1, 0], [0, 1]]) for (let i = 0; i < n; i++) { const t = (u) => { const v = u * l; return [x0 + k * u * u, y0 - v, z]; }; const [p, h] = [t(i / n), t((i + 1) / n)]; const [a0, a1] = [i / n, (i + 1) / n].map((u) => tebal * (1 - u) ** 1.3); const [A, B, C, D] = [[p, -a0], [p, a0], [h, a1], [h, -a1]].map(([o, d]) => [o[0] + d * e, o[1], o[2] + d * q]); segitiga(A, B, C, w, 1); segitiga(A, C, D, w, 1); } }; pita(LARAS[0], -4.1, 0, 7.5, s * -3.4, [0.24, 0.62, 1], 0.13); pita(LARAS[0] - 0.12, -4.1, 0.05, 6.0, s * -2.6, [0.42, 0.80, 1], 0.06); pita(1.22, -6.6, 0.22, 7.0, s * -3.8, [1, 0.42, 0.10], 0.12); });
    });
    bagian(14, () => kembar(() => di(LARAS[0], LARAS[1] + 0.05, 0, () => { bola(0.13, TERANG, { n: 10, m: 6, nyala: 1 }); keliling(5, () => { segitiga([-0.07, 0, 0.05], [0.07, 0, 0.05], [0, 0.28, 0.42], SIAN, 1); }); segitiga([-0.09, 0, 0], [0.09, 0, 0], [0, 0.95, 0], TERANG, 1); segitiga([0, 0, -0.09], [0, 0, 0.09], [0, 0.95, 0], TERANG, 1); })));
  }
  /** gaya: { kemudi, rudal: [{ p, x, y, z, k } atau null], apiRudal: [,], peluru: [{ dari, ke, kuat }], kena: [{ p, k }], sasaran: [{ p, x, y, z, k }], jejak, kilat } dalam satuan badan */
  const DIAM_VIPER = {};
  function gerakViper(T, t, f, a, gaya = DIAM_VIPER) {
    const skala = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; const hilang = [0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, 1]; const letak = (g) => [...g.x, 0, ...g.y, 0, ...g.z, 0, ...g.p, 1];
    for (const [i, s] of [[0, 1], [1, -1]]) {
      T.set(poros([s * 0.5, 3.9, 0.05], RX(Math.sin(t * 1.3 + i) * 0.08 + (gaya.kemudi || 0) * (i ? -1 : 1) - a * 0.10)), i * 16);
      const R = [s * RUDAL[0], RUDAL[1], RUDAL[2]]; const g = gaya.rudal?.[i]; const M = g ? rangkai(letak(g), skala(Math.max(0.001, g.k ?? 1)), pindah(-R[0], -R[1], -R[2])) : SATU; T.set(M, (2 + i) * 16);
      const n = gaya.apiRudal?.[i] || 0; const E = [R[0], R[1] - 1.88, R[2]]; T.set(n > 0.01 ? rangkai(M, poros(E, skala(0.6 + 0.4 * n, n, 0.6 + 0.4 * n))) : hilang, (4 + i) * 16);
      const b = gaya.peluru?.[i]; if (b && b.kuat > 0.02) {
        const v = b.ke.map((x, j) => x - b.dari[j]); const l = Math.hypot(...v) || 1; const y = v.map((x) => x / l); const h = y[2]; let z = [-y[0] * h, -y[1] * h, 1 - h * h]; const m = Math.hypot(...z) || 1; z = z.map((x) => x / m); const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
        T.set(rangkai([...x, 0, ...y, 0, ...z, 0, ...b.dari, 1], skala(1.5 * b.kuat, l, 1.5 * b.kuat), pindah(0, (t * 7 + i * 0.5) % 1 * 0.2, 0), skala(1, 0.86, 1)), (6 + i) * 16);
      } else T.set(hilang, (6 + i) * 16);
      const e = gaya.kena?.[i]; T.set(e && e.k > 0.02 ? rangkai(pindah(...e.p), RZ(Math.floor(t * 24) * 2.4 + i), skala(e.k)) : hilang, (8 + i) * 16);
      const q = gaya.sasaran?.[i]; T.set(q && q.k > 0.02 ? rangkai(letak(q), skala(q.k), RZ(t * 0.6)) : hilang, (10 + i) * 16);
      const j = gaya.jejak || 0; T.set(j > 0.02 ? poros([s * 3, -4.1, 0], skala(1, j, 1)) : hilang, (12 + i) * 16);
    }
    const k = gaya.kilat || 0; T.set(k > 0.02 ? poros([0, LARAS[1], 0], skala(1, k, 1)) : hilang, 14 * 16); T.set(SATU, 15 * 16);
  }
  const PANGGANG_VIPER = { sasaran: [1, -1].map((s) => ({ p: [s * 20, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], k: 1 })) };

  /* ---- 7. ORBIT: stasiun bola pemantau dengan dua cincin yang bisa lepas.
     Cincin merah tiga busur dan cincin biru dua busur, semuanya lentur seperti tentakel KRAKEN (ruas 40 + nomor: 0-2 merah, 3-4 biru).
     Bagian kaku: 10-13 kilat listrik, 14 mata, 15 badan. ---- */
  const ORBIT_R = [4.35, 3.55];
  const orbit = (a) => { bangunCincinOrbit(a); a.bagian(15, () => bangunOrbit(a)); };
  function bangunCincinOrbit(a) {
    const { kulit, bagian, telur, di, miring, pelat, segitiga, acak, gelang, tabung, keliling } = a; const KOLAR = [0.30, 0.315, 0.355]; const NYALA = [0.30, 0.68, 1];
    const kotak = (y, w, c) => [[w - c, w], [w, w - c], [w, c - w], [w - c, -w], [c - w, -w], [-w, c - w], [-w, w - c], [c - w, w]].map(([x, z]) => [x, y, z]);
    const sisi = (muka, tepi) => [tepi, muka, tepi, muka, tepi, muka, tepi, muka];
    for (const no of [0, 1, 2]) bagian(35 + no, () => {
      kulit(Array.from({ length: 31 }, (_, i) => kotak(-9 * i / 30, 0.215 + (i % 2) * 0.02, 0.08)), HITAM, { rusuk: 0, sabuk: 0 });
      const penjepit = (y0, l) => {
        kulit([[0, 0.32], [0.05, 0.42], [l * 0.32, 0.45], [l * 0.36, 0.39], [l * 0.64, 0.39], [l * 0.68, 0.45], [l - 0.05, 0.42], [l, 0.32]].map(([y, w]) => kotak(y0 - y, w, 0.13)), sisi(KOLAR, [0.44, 0.46, 0.51]), { rusuk: 0.4, sabuk: 0.4 });
        keliling(4, () => di(0, y0 - l / 2, 0.39, () => pelat(-0.17, -0.09, 0.17, 0.09, 0, 0.03, ARANG)));
      };
      for (let k = 0; k < 4; k++) {
        const y0 = -2.25 * k; penjepit(y0 - 0.004, 0.52);
        for (const [m, l] of [[0.73, 0.68], [1.425, 0.66]]) kulit([[0, 0.27], [0.02, 0.315], [l * 0.33, 0.32], [l * 0.67, 0.32], [l - 0.02, 0.315], [l, 0.27]].map(([y, w]) => kotak(y0 - m - y, w, 0.085)), sisi([0.40, 0.013, 0.020], [0.21, 0.008, 0.013]), { rusuk: 0.3, sabuk: 0.3 });
        // Lampu biru di dekat penjepit, dan alur gelap di tengah pelat merah
        keliling(4, (q) => { for (const y of [0.63, 2.15]) di(0, y0 - y, 0.235, () => telur(0.095, 0.060, 0.05, q % 2 ? NYALA : PIJAR, { n: 8, m: 4, nyala: 1 })); for (const y of [1.05, 1.73]) di(0, y0 - y, 0.318, () => { pelat(-0.035, -0.22, 0.035, 0.22, 0, 0.010, HITAM); for (const x of [-0.2, 0.2]) pelat(x - 0.02, -0.03, x + 0.02, 0.03, 0, 0.02, BAJA); }); });
      }
      if (no === 2) penjepit(-8.62, 0.37);
    });
    for (const no of [3, 4]) bagian(35 + no, () => {
      const bulat = (y, r, n = 14) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n * 2 * PI; return [Math.cos(u) * r, y, Math.sin(u) * r]; });
      const tubuh = Array.from({ length: 14 }, (_, i) => (i % 7 < 2 ? [0.80, 0.95, 1] : i % 7 < 4 ? [0.36, 0.74, 1] : [0.16, 0.44, 0.86]));
      kulit(Array.from({ length: 41 }, (_, i) => bulat(-9 * i / 40, 0.165)), tubuh, { rusuk: 0, sabuk: 0, nyala: 1 });
      for (let k = 0; k < 3; k++) { const y = -3 * k; kulit([[0.004, 0.17], [0.04, 0.25], [0.15, 0.27], [0.18, 0.225], [0.36, 0.225], [0.39, 0.27], [0.50, 0.25], [0.54, 0.17]].map(([d, r]) => bulat(y - d, r)), BAJA, { rusuk: 0, sabuk: 0 }); }
    });
    // Kilat: garis patah sepanjang satu satuan ke atas, dengan dua cabang
    for (let k = 0; k < 4; k++) bagian(10 + k, () => {
      const garis = (T, w, warna) => { for (let i = 1; i < T.length; i++) for (const [e, q] of [[1, 0], [0, 1]]) { const [p, h] = [T[i - 1], T[i]]; const t = (o, d) => [o[0] + d * e, o[1], o[2] + d * q]; segitiga(t(p, -w), t(p, w), t(h, w), warna, 1); segitiga(t(p, -w), t(h, w), t(h, -w), warna, 1); } };
      const n = 9; const T = Array.from({ length: n + 1 }, (_, i) => { const b = i && i < n ? 0.20 : 0; return [(acak() - 0.5) * b * 1.3, i / n, (acak() - 0.5) * b * 1.3]; });
      garis(T, 0.030, [0.40, 0.76, 1]); garis(T.map(([x, y, z]) => [x, y, z + 0.004]), 0.013, [1, 1, 1]);
      for (const i of [3, 6]) { const v = acak() > 0.5 ? 1 : -1; garis([T[i], [T[i][0] + v * 0.13, T[i][1] + 0.07, T[i][2]], [T[i][0] + v * 0.17, T[i][1] + 0.17, T[i][2] + 0.05], [T[i][0] + v * 0.29, T[i][1] + 0.22, T[i][2]]], 0.014, [0.55, 0.85, 1]); }
    });
    // Mata: teropong bulat bercincin emas
    bagian(14, () => di(0, 0.05, 2.24, () => miring('x', PI / 2, () => {
      tabung([[-0.5, 1.22], [0.09, 1.18], [0.17, 1.10]], 44, [0.36, 0.20, 0.035], { rusuk: 0, sabuk: 0.4 }); gelang(1.10, 0.10, 0.09, EMAS, { n: 48, y: 0.32 }); gelang(0.95, 0.05, 0.05, HITAM, { n: 40, y: 0.32 }); tabung([[0.20, 0.96], [0.24, 0.94], [0.25, 0.01]], 40, [0.012, 0.03, 0.06], { rusuk: 0, sabuk: 0 });
      keliling(12, () => di(0, 0.41, 1.10, () => telur(0.035, 0.025, 0.035, BAJA, { n: 8, m: 4 })), 0.2); gelang(0.80, 0.035, 0.03, NYALA, { n: 44, y: 0.27, nyala: 1 }); keliling(10, () => di(0, 0.27, 0.64, () => pelat(-0.12, -0.03, 0.12, 0.03, 0, 0.05, BAJA)), 0.1);
      gelang(0.50, 0.045, 0.04, [0.45, 0.80, 1], { n: 36, y: 0.30, nyala: 1 }); gelang(0.33, 0.03, 0.03, NYALA, { n: 30, y: 0.31, nyala: 1 }); keliling(3, () => di(0, 0.30, 0.42, () => telur(0.05, 0.03, 0.09, PIJAR, { n: 8, m: 4, nyala: 1 }))); telur(0.17, 0.17, 0.17, [0.92, 0.98, 1], { n: 18, m: 10, nyala: 1 });
    })));
  }
  function bangunOrbit(a) {
    const { badan, pelat, keliling, di, miring, batang, gelang, bola, tabung, sendi, api, telur } = a; const { baut, panel, kisi, mesinRoket } = zirah(a); const CAT = [0.40, 0.013, 0.020]; const TUA = [0.20, 0.008, 0.013]; const KULIT = [0.50, 0.515, 0.555]; const NYALA = [0.30, 0.68, 1]; const R = 2.42; const di2 = (y) => Math.sqrt(Math.max(0, R * R - y * y));
    const zona = (y0, y1, k, warna, n = 6) => tabung([[y1, di2(y1) * k - 0.05], ...Array.from({ length: n + 1 }, (_, i) => { const y = y1 + (y0 - y1) * i / n; return [y, di2(y) * k]; }), [y0, di2(y0) * k - 0.05]], 64, warna, { rusuk: 0, sabuk: 0.15 });
    // Kubah perak, pita atas perak, sabuk gelap bercahaya, dan mangkuk merah
    zona(1.12, 2.02, 1.0, KULIT, 8); zona(0.36, 1.02, 1.0, [0.44, 0.455, 0.495], 5); zona(-0.40, 0.36, 0.965, ARANG, 5); zona(-1.18, -0.40, 1.0, CAT, 6); zona(-2.05, -1.30, 1.0, TUA, 6); for (const [y, w] of [[1.08, 0.075], [-1.24, 0.075]]) gelang(di2(y), 0.055, w, EMAS, { n: 72, y }); for (const y of [0.20, -0.20]) gelang(2.355, 0.035, 0.045, NYALA, { n: 72, y, nyala: 1 }); gelang(2.35, 0.05, 0.07, BAJA, { n: 72, y: 0 });
    keliling(12, (i) => { const u = i / 12; if (u > 0.92 || u < 0.08) return; miring('x', -0.285, () => panel(-0.42, -0.22, 0.42, 0.22, 2.385, i % 3 === 1 ? KULIT : CAT, { h: 0.06 })); }); // depan dikosongkan untuk mata
    keliling(12, (i) => di(0, 0, 0, () => { miring('x', 0.36, () => panel(-0.46, -0.22, 0.46, 0.24, 2.37, i % 2 ? CAT : TUA, { h: 0.05 })); miring('x', 0.70, () => pelat(-0.32, -0.18, 0.32, 0.18, 2.38, 0.05, i % 4 ? CAT : ARANG)); miring('x', -0.62, () => pelat(-0.010, -0.40, 0.010, 0.44, 2.415, 0.008, HITAM)); }), PI / 12);
    keliling(6, (i) => miring('x', -0.62, () => { if (i % 2) kisi(-0.30, -0.16, 0.30, 0.16, 2.38, 4, ABU); else panel(-0.36, -0.20, 0.36, 0.22, 2.38, KULIT, { h: 0.04 }); }), PI / 6);
    // Leher, menara emas, piringan, dan antena
    tabung([[1.95, 1.42], [2.06, 1.42], [2.14, 1.30], [2.70, 0.92], [2.80, 0.92], [2.86, 0.84]], 40, KULIT, { rusuk: 0, sabuk: 0.4 }); gelang(1.37, 0.04, 0.05, CAT, { n: 48, y: 2.10 }); gelang(0.90, 0.05, 0.05, ARANG, { n: 40, y: 2.84 }); keliling(8, () => di(0, 2.40, 0, () => miring('x', -0.60, () => pelat(-0.20, -0.12, 0.20, 0.12, 0.93, 0.03, HITAM))), 0.2);
    tabung([[2.86, 0.42], [3.05, 0.42], [3.10, 0.30], [3.78, 0.24], [3.86, 0.36], [4.02, 0.38], [4.06, 0.30]], 28, EMAS, { rusuk: 0, sabuk: 0.4 }); for (const y of [3.28, 3.46, 3.64]) gelang(0.27, 0.02, 0.02, [0.36, 0.20, 0.035], { n: 28, y }); batang([0, 4.0, 0], [0, 5.75, 0], 0.035, BAJA, 0.014, 10); di(0, 5.78, 0, () => bola(0.085, LAMPU, { n: 14, m: 8, nyala: 1 }));
    const piring = (x, y, z, r, putar) => { batang([x * 0.8, y - 0.5, z * 0.8], [x, y, z], 0.03, BAJA, 0.03, 8); di(x, y, z, () => miring('z', putar, () => { tabung([[0.34 * r, r], [0.10 * r, r * 0.62], [0, r * 0.12]], 24, KULIT, { rusuk: 0, sabuk: 0.4 }); tabung([[0.35 * r, r * 0.94], [0.16 * r, r * 0.56], [0.08 * r, 0.02]], 24, ABU, { rusuk: 0, sabuk: 0 }); batang([0, 0, 0], [0, r * 0.85, 0], 0.015, BAJA, 0.015, 6); di(0, r * 0.88, 0, () => bola(0.04, LAMPU, { n: 8, m: 6, nyala: 1 })); })); };
    piring(-0.88, 3.30, 0.25, 0.34, 0.75); piring(0.30, 4.45, 0.05, 0.20, -0.8); for (const [x, z, l] of [[-0.62, -0.35, 1.5], [0.62, 0.30, 1.25], [0.78, 0.05, 1.55], [-0.30, -0.6, 1.2]]) batang([x, 2.80, z], [x * 1.42, 2.80 + l, z * 1.42], 0.030, BAJA, 0.010, 8); for (const x of [-0.2, 0.22]) batang([x, 3.95, 0.12], [x * 1.1, 4.75, 0.14], 0.016, BAJA, 0.008, 6);
    // Rok bawah segi delapan dan mesin tengah
    tabung([[-1.92, 1.30], [-2.02, 1.42], [-2.16, 1.42], [-2.95, 1.02], [-3.06, 0.96]], 8, CAT, { rusuk: 0.4, sabuk: 0.5 }); gelang(1.42, 0.05, 0.07, ARANG, { n: 40, y: -2.05 }); keliling(8, (i) => { if (i % 2) di(0, -2.55, 0, () => miring('x', 0.45, () => kisi(-0.22, -0.26, 0.22, 0.26, 1.14, 4, ABU))); });
    tabung([[-3.0, 0.72], [-3.25, 0.82], [-3.50, 0.84]], 32, ARANG, { rusuk: 0, sabuk: 0.4 }); gelang(0.88, 0.05, 0.08, EMAS, { n: 40, y: -3.42 }); di(0, -4.45, 0, () => mesinRoket(0.86)); gelang(0.93, 0.045, 0.05, EMAS, { n: 40, y: -4.28 });
    // Empat kaki berlutut, masing-masing dengan roket kecil di telapaknya
    keliling(4, () => {
      batang([-0.16, -2.35, 1.12], [-0.16, -2.95, 1.82], 0.085, BAJA, 0.085, 12); batang([0.16, -2.35, 1.12], [0.16, -2.95, 1.82], 0.085, BAJA, 0.085, 12); batang([0, -2.75, 0.95], [0, -3.40, 1.72], 0.13, ARANG, 0.10, 14); batang([0, -3.0, 1.25], [0, -3.40, 1.72], 0.065, [0.62, 0.64, 0.68], 0.065, 12);
      di(0, -2.42, 1.10, () => { batang([-0.30, 0, 0], [0.30, 0, 0], 0.16, ABU, 0.16, 18); }); di(0, -3.02, 1.90, () => { batang([-0.36, 0, 0], [0.36, 0, 0], 0.20, ABU, 0.20, 20); for (const x of [-0.37, 0.37]) batang([x - 0.015, 0, 0], [x + 0.015, 0, 0], 0.12, EMAS, 0.12, 16); });
      di(0, 0, 1.98, () => { badan([[-4.62, 0.24, 0.23], [-4.45, 0.30, 0.28], [-3.55, 0.36, 0.34], [-2.98, 0.30, 0.30, 0, -0.02], [-2.72, 0.20, 0.18, 0, -0.10]], { depan: CAT, samping: CAT, belakang: ARANG, sudut: TUA }, 0.34); panel(-0.19, -4.10, 0.19, -3.35, 0.31, TUA, { h: 0.05 }); pelat(-0.09, -3.92, 0.09, -3.80, 0.37, 0.03, EMAS); pelat(-0.16, -3.18, 0.16, -2.98, 0.26, 0.05, KULIT); baut(0, -4.32, 0.27, 0.05, EMAS); });
      di(0, -5.30, 1.98, () => { gelang(0.27, 0.05, 0.06, BAJA, { n: 24, y: 0.62 }); a.pada([[1, 0, 0], [0, 0.42, 0], [0, 0, 1]], [0, 0, 0], () => tabung([[1.6, 0.22], [1.2, 0.27], [0.5, 0.29], [0.1, 0.34], [0, 0.33]], 24, ARANG, { rusuk: 0, sabuk: 0.4 })); gelang(0.33, 0.025, 0.04, BAJA, { n: 24, y: 0.05 }); tabung([[0.01, 0.27], [-0.01, 0.22]], 22, BARA_API, { rusuk: 0, sabuk: 0, nyala: 1 }); api(0.48); });
    });
  }
  /** Titik di cincin pada letak biasanya, dalam satuan badan. no 0: merah, 1: biru. u: 0-1 mengelilingi cincin, f: putaran, lebar: pembesar */
  const POROS_ORBIT = [(f) => rangkai(RZ(0.42), RX(0.30), RY(-f * 0.42)), (f) => rangkai(RZ(-0.80), RX(0.34), RY(f * 0.75))];
  function cincinOrbit(no, f, lebar = 1) { const M = POROS_ORBIT[no](f); return (u) => { const x = u * 2 * PI + PI / 2; const [c, s] = [Math.cos(x) * ORBIT_R[no] * lebar, Math.sin(x) * ORBIT_R[no] * lebar]; return [M[0] * c + M[8] * s, M[1] * c + M[9] * s, M[2] * c + M[10] * s]; }; }
  /** Titik kendali dihitung mundur, supaya kurvanya tepat melewati titik yang diminta. */
  function pasangBusur(T, no, Q, W) {
    const c = [0]; const P = Q.map((q) => [...q]);
    for (let i = 1; i < 7; i++) { const m = 1 / (4 - c[i - 1]); c[i] = m; for (let k = 0; k < 3; k++) P[i][k] = (6 * Q[i][k] - P[i - 1][k]) * m; }
    for (let i = 6; i > 0; i--) for (let k = 0; k < 3; k++) P[i][k] -= c[i] * P[i + 1][k];
    P.forEach((q, i) => T.set(q, no * 32 + i * 4)); const akhir = arahkan(T, no * 32, W); T[no * 32 + 31] = 0; return akhir;
  }
  /** gaya: { merah(u), biru(u): titik cincinnya, tegak: [arah luar awal], kilat: [{ dari, ke, k }], mata: [putar, angguk] } dalam satuan badan */
  function gerakOrbit(T, t, f, a, gaya = {}) {
    const titik = [gaya.merah || cincinOrbit(0, f), gaya.biru || cincinOrbit(1, f)];
    let W = gaya.tegak?.[0] || titik[0](0); for (let n = 0; n < 3; n++) W = pasangBusur(T, n, Array.from({ length: 8 }, (_, i) => titik[0]((n + i / 7) / 3)), W);
    W = gaya.tegak?.[1] || titik[1](0); for (let n = 0; n < 2; n++) W = pasangBusur(T, 3 + n, Array.from({ length: 8 }, (_, i) => titik[1]((n + i / 7) / 2)), W);
    const kilat = gaya.kilat || [0, 1, 2, 3].map((i) => { // sesekali menyambar dari badan ke cincinnya
      const c = (t * 0.9 + i * 0.77) % 3.1; const k = c < 0.34 ? 1 : 0; if (!k) return null; const ke = titik[0]((i * 0.29 + Math.floor((t * 0.9 + i * 0.77) / 3.1) * 0.37) % 1); const l = Math.hypot(ke[0], ke[2]) || 1; return { dari: [ke[0] / l * 2.3, ke[1] * 0.25, ke[2] / l * 2.3], ke, k };
    });
    for (let i = 0; i < 4; i++) {
      const b = kilat[i]; if (!b || b.k < 0.02) { T.set([0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, 1], (10 + i) * 16); continue; }
      const v = b.ke.map((x, j) => x - b.dari[j]); const l = Math.hypot(...v) || 1; const y = v.map((x) => x / l); let z = [-y[0] * y[2], -y[1] * y[2], 1 - y[2] * y[2]]; const m = Math.hypot(...z) || 1; z = z.map((x) => x / m); const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; const e = Math.min(2.2, 0.5 + l * 0.45) * b.k * (0.7 + 0.3 * Math.sin(t * 61 + i * 2));
      T.set(rangkai([...x, 0, ...y, 0, ...z, 0, ...b.dari, 1], [e, 0, 0, 0, 0, l, 0, 0, 0, 0, e, 0, 0, 0, 0, 1], RY(Math.floor(t * 17 + i * 0.4) * 2.4)), (10 + i) * 16);
    }
    const [px, py] = gaya.mata || [Math.sin(t * 0.8) * 0.16, Math.sin(t * 0.53) * 0.07]; T.set(rangkai(RY(px), RX(py)), 14 * 16); T.set(SATU, 15 * 16);
  }

  /* ---- KAPSUL JADUL: penyimpan portfolio lama di sesi kedua menu Portfolio. Bulat saat diam; saat disorot kubahnya terangkat
     dan tabung kacanya memanjang. Bagian: 0 kubah, 2-3 capit, 4-6 kilat, 15 badan. Yang tembus pandang digambar terpisah: 1 kaca, 7 cahaya.
     Kaca dan kilat dibangun setinggi satu satuan ke atas, lalu direntangkan. ---- */
  const JADUL = { kaca: [-0.38, 0.90], panjang: 4.3 }; // dasar kaca, tinggi saat tertutup, tambahan saat terbuka
  function jadul(a) {
    const { badan, pelat, keliling, di, miring, batang, gelang, tabung, lempeng, bagian, kembar, telur, segitiga, acak } = a; const { baut, kisi, mesinRoket } = zirah(a);
    const KULIT = [0.56, 0.555, 0.53]; const TUA = [0.36, 0.36, 0.355]; const LOGAM = [0.15, 0.155, 0.17]; const KUSAM = [0.24, 0.245, 0.26]; const AMBER = [1, 0.60, 0.20]; const PUTIH_HANGAT = [1, 0.90, 0.66];
    const tepi = (y0, y1) => tabung([[y1 + 0.03, 2.56], [y1, 2.70], [y1 - 0.05, 2.74], [y0 + 0.05, 2.74], [y0, 2.70], [y0 - 0.03, 2.56]], 64, KULIT, { rusuk: 0, sabuk: 0.4 });
    const paku = (y, n, mulai) => keliling(n, () => di(0, y, 2.72, () => miring('x', PI / 2, () => { tabung([[0, 0.12], [0.05, 0.12], [0.06, 0.08], [0.16, 0.08], [0.18, 0.055]], 14, KUSAM, { rusuk: 0, sabuk: 0.4 }); })), mulai);
    const bingkai = (arah) => keliling(6, () => lempeng([[-0.98, 0], [-0.74, arah * 0.24], [0.74, arah * 0.24], [0.98, 0], [0.80, -arah * 0.10], [-0.80, -arah * 0.10]], 0.07, LOGAM, 2.52)); // pelat penjepit kaca
    bagian(0, () => {
      tepi(0.62, 0.98); paku(0.80, 12, PI / 12); tabung([[0.64, 2.60], [0.56, 2.58], [0.52, 2.44], [0.60, 2.36]], 56, LOGAM, { rusuk: 0, sabuk: 0.3 }); di(0, 0.54, 0, () => bingkai(-1));
      tabung([[0.60, 2.42], [0.50, 2.36], [0.46, 2.05], [0.50, 1.98]], 48, KUSAM, { rusuk: 0, sabuk: 0.3 }); tabung([[0.52, 1.99], [0.475, 1.90], [0.47, 0.01]], 40, AMBER, { rusuk: 0, sabuk: 0, nyala: 1 }); tabung([[0.472, 1.35], [0.455, 1.30], [0.45, 0.01]], 36, PUTIH_HANGAT, { rusuk: 0, sabuk: 0, nyala: 1 });
      const kubah = (d, k = 1) => [2.55 * Math.cos(d) * k, 1.0 + 1.62 * Math.sin(d) * k]; tabung(Array.from({ length: 13 }, (_, i) => { const [x, y] = kubah(1.18 * i / 12); return [y, x]; }).reverse(), 64, KULIT, { rusuk: 0, sabuk: 0.1 });
      tabung([[2.70, 0.35], [2.68, 0.86], [2.60, 1.02], [2.46, 1.06]], 48, LOGAM, { rusuk: 0, sabuk: 0.4 }); keliling(6, () => di(0, 2.68, 0.55, () => miring('x', -PI / 2, () => pelat(-0.10, -0.20, 0.10, 0.20, 0, 0.03, KUSAM))));
      // Panel lengkung di kubah: pelat tipis mengikuti garis lengkungnya
      const serong = (d, isi) => { const [x, y] = kubah(d); di(0, y, x, () => miring('x', -Math.atan2(2.55 * Math.sin(d), 1.62 * Math.cos(d)), isi)); };
      keliling(3, () => { serong(0.62, () => { lempeng([[-0.74, -0.55], [0.74, -0.55], [0.52, 0.50], [-0.52, 0.50]], 0.10, TUA, -0.04); lempeng([[-0.67, -0.49], [0.67, -0.49], [0.46, 0.44], [-0.46, 0.44]], 0.05, KULIT, 0.05); }); serong(0.74, () => { di(0, 0, 0.08, () => miring('x', PI / 2, () => { tabung([[0, 0.27], [0.06, 0.26], [0.08, 0.18], [0.16, 0.17], [0.18, 0.10]], 24, LOGAM, { rusuk: 0, sabuk: 0.5 }); gelang(0.27, 0.035, 0.03, KUSAM, { n: 24, y: 0.03 }); })); }); for (const x of [-0.50, 0.50]) serong(0.46, () => baut(x, 0, 0.10, 0.05, LOGAM)); });
      keliling(3, () => { serong(0.36, () => { pelat(-0.42, -0.34, 0.42, 0.40, -0.05, 0.10, LOGAM); kisi(-0.34, -0.26, 0.34, 0.32, 0.03, 5, KUSAM); for (const x of [-0.18, 0, 0.18]) di(x, -0.30, 0.10, () => telur(0.05, 0.03, 0.03, [0.3, 0.7, 1], { n: 8, m: 4, nyala: 1 })); }); }, PI / 3);
      keliling(12, () => { for (const d of [0.10, 0.62]) serong(d, () => pelat(-0.012, -0.24, 0.012, 0.24, -0.02, 0.028, LOGAM)); }, PI / 12);
    });
    // Badan bawah
    bagian(15, () => {
      tepi(-0.86, -0.50); paku(-0.68, 12, PI / 12); tabung([[-0.40, 2.36], [-0.36, 2.44], [-0.40, 2.58], [-0.50, 2.60]], 56, LOGAM, { rusuk: 0, sabuk: 0.3 }); di(0, -0.42, 0, () => bingkai(1)); tabung([[-0.34, 1.98], [-0.32, 2.05], [-0.36, 2.36], [-0.46, 2.42]], 48, KUSAM, { rusuk: 0, sabuk: 0.3 }); tabung([[-0.33, 0.01], [-0.335, 1.90], [-0.36, 1.99]], 40, AMBER, { rusuk: 0, sabuk: 0, nyala: 1 }); tabung([[-0.31, 0.01], [-0.315, 1.30], [-0.335, 1.35]], 36, PUTIH_HANGAT, { rusuk: 0, sabuk: 0, nyala: 1 });
      tabung([[-0.86, 2.58], [-1.05, 2.56], [-1.42, 2.36], [-1.78, 1.98], [-2.02, 1.52], [-2.08, 1.36]], 64, KULIT, { rusuk: 0, sabuk: 0.15 }); tabung([[-2.05, 1.42], [-2.16, 1.36], [-2.26, 1.05], [-2.28, 0.3]], 40, LOGAM, { rusuk: 0, sabuk: 0.4 }); di(0, -0.68, 0, () => miring('y', 0.62, () => { pelat(-0.34, -0.09, 0.34, 0.09, 2.735, 0.02, LOGAM); pelat(-0.30, -0.02, 0.10, 0.02, 2.755, 0.008, [0.85, 0.30, 0.10]); }));
      keliling(6, (i) => { // dudukan laras: pelat miring, bola sendi, dan laras berusuk
        di(0, -1.32, 2.30, () => miring('x', 0.62, () => { lempeng([[-0.62, -0.34], [0.62, -0.34], [0.72, 0.34], [-0.72, 0.34]], 0.07, LOGAM, 0.05); lempeng([[-0.50, -0.26], [0.50, -0.26], [0.58, 0.26], [-0.58, 0.26]], 0.05, TUA, 0.13); for (const x of [-0.42, 0.42]) baut(x, 0.16, 0.17, 0.045, KUSAM); }));
        const [y0, z0, y1, z1] = i ? [-1.40, 2.28, -2.55, 3.15] : [-1.35, 2.30, -2.60, 2.95]; const L = (t) => [0, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]; di(...L(0.02), () => telur(0.34, 0.34, 0.34, LOGAM, { n: 20, m: 10 })); batang(L(0.05), L(0.42), 0.21, i ? KUSAM : KULIT, 0.21, 18); batang(L(0.40), L(0.50), 0.27, LOGAM, 0.27, 18); batang(L(0.50), L(0.92), 0.22, i ? [0.40, 0.41, 0.43] : KUSAM, 0.21, 18); batang(L(0.90), L(1.0), 0.25, LOGAM, 0.25, 18); batang(L(0.99), L(1.004), 0.17, HITAM, 0.17, 16);
      });
      keliling(6, () => di(0, 0, 0, () => miring('x', 0.50, () => { pelat(-0.012, -0.55, 0.012, 0.05, 2.60, 0.02, LOGAM); })), PI / 6);
      keliling(4, () => di(0, -3.42, 0.62, () => mesinRoket(0.42)), PI / 4); batang([0, -2.2, 0], [0, -3.0, 0], 0.30, KUSAM, 0.24, 16);
      di(0, 0, -1.2, () => { batang([0, -2.0, 0], [0, -2.9, -0.3], 0.16, KUSAM, 0.14, 12); badan([[-4.0, 0.09, 0.10, 0, -0.32], [-3.4, 0.20, 0.16, 0, -0.36], [-2.8, 0.22, 0.18, 0, -0.30]], TUA); });
    });
    // Dua capit di sisi, dengan sepasang piston
    kembar((s) => bagian(s > 0 ? 2 : 3, () => {
      const B = [2.28, -1.38, 0.30]; const S = [2.98, -2.28, 0.42]; const P = [3.52, -3.02, 0.46]; const poros2 = (p, q, w) => batang([p[0], p[1], p[2] - w], [p[0], p[1], p[2] + w], q, LOGAM, q, 18); poros2(B, 0.30, 0.24); poros2(B, 0.15, 0.30);
      batang(B, S, 0.20, KULIT, 0.18, 14); batang([S[0] - 0.12, S[1] + 0.15, S[2]], [S[0] + 0.03, S[1] - 0.04, S[2]], 0.24, LOGAM, 0.24, 14); for (const z of [-0.13, 0.13]) batang([S[0], S[1], S[2] + z], [P[0], P[1], P[2] + z], 0.065, [0.55, 0.56, 0.60], 0.065, 10); poros2(S, 0.13, 0.26); poros2(P, 0.20, 0.24); poros2(P, 0.09, 0.30);
      lempeng([[3.36, -2.72], [3.74, -2.80], [3.82, -3.35], [3.46, -4.35], [3.26, -4.38], [3.20, -3.95], [3.40, -3.40]], 0.17, KULIT, P[2]); lempeng([[3.38, -3.55], [3.62, -3.60], [3.42, -4.20], [3.30, -4.22]], 0.20, LOGAM, P[2]);
    }));
    for (const k of [0, 1, 2]) bagian(4 + k, () => { const n = 11; const T = Array.from({ length: n + 1 }, (_, i) => [(acak() - 0.5) * (i && i < n ? 1.5 : 0.8), i / n, (acak() - 0.5) * 1.1]); for (const [w, c, z] of [[0.050, AMBER, 0], [0.020, [1, 0.97, 0.88], 0.01]]) for (let i = 1; i <= n; i++) for (const [e, q] of [[1, 0], [0, 1]]) { const [p, h] = [T[i - 1], T[i]]; const t = (o, d) => [o[0] + d * e, o[1], o[2] + d * q + z]; segitiga(t(p, -w), t(p, w), t(h, w), c, 1); segitiga(t(p, -w), t(h, w), t(h, -w), c, 1); } });
    // Tembus pandang, selalu paling akhir
    bagian(7, () => { for (const [r, w] of [[1.85, [1, 0.42, 0.08]], [1.30, [1, 0.52, 0.14]], [0.75, [1, 0.72, 0.34]]]) tabung([[0, r], [0.5, r * 0.9], [1, r]], 32, w, { rusuk: 0, sabuk: 0, nyala: 1 }); });
    bagian(1, () => {
      tabung([[0, 2.42], [1, 2.42]], 48, [0.50, 0.66, 0.78], { rusuk: 0, sabuk: 0 });
      keliling(9, (i) => { const x = (i * 7 % 5 - 2) * 0.05; const h = 0.30 + (i * 5 % 7) * 0.07; for (const [x0, y0, x1, y1] of [[-0.012, 0.04, 0.012, h], [x, 1 - h * 0.8, x + 0.024, 0.96], [-0.05, h, 0.05, h + 0.012]]) { const z = 2.44; segitiga([x0, y0, z], [x1, y0, z], [x1, y1, z], [0.62, 0.92, 1], 1); segitiga([x0, y0, z], [x1, y1, z], [x0, y1, z], [0.62, 0.92, 1], 1); } });
    });
  }
  /** buka: 0 bulat, 1 memanjang. capit: -1 melipat, 1 membuka. listrik: 0-1 */
  function gerakJadul(T, t, { buka = 0, capit = 0, listrik = buka } = {}) {
    const naik = Math.max(0, buka) * JADUL.panjang; const [y0, tinggi] = JADUL.kaca; const skala = (x, y) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, x, 0, 0, 0, 0, 1]; const hilang = skala(0.001, 0.001);
    T.set(rangkai(pindah(0, naik, 0), RY(buka * 0.5)), 0); T.set(rangkai(pindah(0, y0, 0), skala(1, tinggi + naik)), 16); T.set(rangkai(pindah(0, y0 + 0.05, 0), skala(1, tinggi + naik - 0.1)), 7 * 16);
    for (const [i, s] of [[0, 1], [1, -1]]) T.set(poros([s * 2.28, -1.38, 0.30], RZ(s * (capit * 0.42 + buka * 0.16 + Math.sin(t * 1.1 + i * 2) * 0.045))), (2 + i) * 16);
    for (let k = 0; k < 3; k++) { const c = (t * (1.7 + k * 0.4) + k * 0.37) % 1; T.set(listrik > 0.3 && c < 0.6 ? rangkai(pindah(0, y0 + 0.06, 0), RY(Math.floor(t * 15 + k) * 2.1), skala(0.95, tinggi + naik - 0.12)) : hilang, (4 + k) * 16); }
    T.set(SATU, 15 * 16);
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
        selang([[0.92, 3.30, 1.75], [1.10, 3.0, 1.55], [0.95, 2.70, 1.45]], [0.17, 0.15, 0.05], PERAK, { n: 14 }); // taring pipi
        for (const x of [0.08, 0.22, 0.38]) batang([x, 3.08, 1.90 - x * 0.35], [x * 0.95, x > 0.3 ? 2.76 : 2.88, 1.98 - x * 0.35], 0.045, PERAK, 0.008, 8);
        selang([[0.75, 3.5, 0.4], [1.15, 3.1, 0.5], [0.95, 2.6, 0.3], [0.5, 2.3, 0.1]], 0.10, HITAM, { n: 12 });
      });
      di(0, 3.22, 1.98, () => badan([[-0.10, 0.12, 0.05], [0.16, 0.05, 0.10]], HITAM, 0.4));
      // Wajah: satu kaca hitam melengkung tanpa mata, berbingkai baja
      { const W = 1.05; const muka = (x, y) => { const M = [[3.15, 1.95], [3.45, 2.17], [3.75, 2.10], [3.98, 1.74]]; let k = 1; while (k < 3 && y > M[k][0]) k++; const [p, q] = [M[k - 1], M[k]]; return 0.32 + 0.93 * (1 - (Math.abs(x) / 1.20) ** 2.5) ** 0.4 + p[1] + (q[1] - p[1]) * (y - p[0]) / (q[0] - p[0]) - 1.25; };
        const atas = (u) => 3.80 + 0.09 * Math.abs(u); const bawah = (u) => 3.28 + 0.24 * Math.abs(u) ** 1.2;
        a.kulit(Array.from({ length: 33 }, (_, i) => { const u = i / 16 - 1; const x = u * W; return Array.from({ length: 13 }, (_, k) => { const t = k / 12; const y = bawah(u) + (atas(u) - bawah(u)) * t; return [x, y, muka(x, y) - 0.06 + 0.19 * Math.sin(PI * t) ** 0.6]; }); }), KACA, { rusuk: 0, sabuk: 0 });
        const tepi = (f) => Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * W, f(u), muka(u * W, f(u)) + 0.02]; }); selang([...tepi(bawah), ...tepi(atas).reverse(), tepi(bawah)[0]], 0.05, ABU, { n: 10, m: 2, tutup: true }); }
      // Dahi merah meruncing ke hidung
      lonjong([[3.68, 0.05, 0.05, 0, 2.22], [3.78, 0.16, 0.10, 0, 2.16], [3.92, 0.27, 0.16, 0, 1.92], [4.07, 0.20, 0.18, 0, 1.50]], MERAH, { n: 20, m: 3, kotak: 2.6 });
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
  function arahkan(T, awal, W = [T[awal], 0, T[awal + 2]]) {
    const K = (i, k) => (i < 0 ? 2 * T[awal + k] - T[awal + 4 + k] : i > 7 ? 2 * T[awal + 28 + k] - T[awal + 24 + k] : T[awal + i * 4 + k]);
    let [ax, ay, az, wx, wy, wz] = [0, 0, 0, ...W];
    for (let i = 0; i < 7; i++) {
      let x = K(i + 1, 0) - K(i - 1, 0); let y = K(i + 1, 1) - K(i - 1, 1); let z = K(i + 1, 2) - K(i - 1, 2); let l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const d = i ? (wx * x + wy * y + wz * z) / Math.max(1 + ax * x + ay * y + az * z, 0.02) : wx * x + wy * y + wz * z;
      if (i) { wx -= d * (ax + x); wy -= d * (ay + y); wz -= d * (az + z); } else { wx -= d * x; wy -= d * y; wz -= d * z; }
      l = Math.hypot(wx, wy, wz) || 1; wx /= l; wy /= l; wz /= l; ax = x; ay = y; az = z;
      // Sudutnya terhadap dua sumbu acuan, sama dengan yang dipakai shader
      let [ux, uy, uz] = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y]; l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
      T[awal + i * 4 + 3] = Math.atan2(wx * (y * uz - z * uy) + wy * (z * ux - x * uz) + wz * (x * uy - y * ux), wx * ux + wy * uy + wz * uz);
    }
    return [wx, wy, wz];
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
  /** Cincin landasan beranda yang bergerak. Empat bagian yang diputar sendiri-sendiri: garis luar, garis dalam, cahaya yang berlari, ruas. */
  const HIDUP = [72, 144, 60, 84].map((n) => n * 6); // jumlah titik tiap bagian
  function cincinHidup({ segitiga }) {
    const ruas = (r0, r1, q0, q1, warna) => { const t = (r, q) => { const s = q / 72 * 2 * PI; return [Math.cos(s) * r, 0, Math.sin(s) * r]; }; segitiga(t(r0, q0), t(r1, q0), t(r0, q1), warna, 1); segitiga(t(r1, q0), t(r1, q1), t(r0, q1), warna, 1); };
    for (let i = 0; i < 72; i++) ruas(6.15, 6.42, i, i + 1, [1, 0.22, 0.24]);
    for (let i = 0; i < 72; i++) { ruas(5.65, 5.71, i, i + 1, [0.55, 0.06, 0.09]); ruas(3.2, 3.26, i, i + 1, [0.22, 0.28, 0.40]); }
    for (const awal of [0, 36]) for (let i = 0; i < 30; i++) { const k = ((i + 1) / 30) ** 2; const l = 0.03 + 0.20 * k; ruas(6.285 - l, 6.285 + l, awal + i * 0.8, awal + (i + 1) * 0.8, [1, 0.22 + 0.68 * k, 0.24 + 0.56 * k]); } // ekornya menipis
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { ruas(4.5, 4.75, i * 12 + 2 + j, i * 12 + 3 + j, [0.42, 0.50, 0.66]); ruas(5.05, 5.30, i * 12 + 2 + j * 1.2, i * 12 + 2.5 + j * 1.2, [0.85, 0.16, 0.20]); }
  }
  function cincin({ segitiga }, biru = false) {
    const lingkar = (r0, r1, warna, dari = 0, sampai = 72) => {
      for (let i = dari; i < sampai; i++) {
        const [p, q] = [i, i + 1].map((k) => k / 72 * 2 * PI); const t = (r, s) => [Math.cos(s) * r, 0, Math.sin(s) * r];
        segitiga(t(r0, p), t(r1, p), t(r0, q), warna, 1); segitiga(t(r1, p), t(r1, q), t(r0, q), warna, 1);
      }
    };
    lingkar(6.15, 6.42, [1, 0.22, 0.24]); lingkar(5.65, 5.71, [0.55, 0.06, 0.09]);
    for (let i = 0; i < 6; i++) lingkar(4.5, 4.75, [0.30, 0.34, 0.44], i * 12 + 2, i * 12 + 9);
    lingkar(3.2, 3.26, [0.22, 0.28, 0.40]);
    if (!biru) return;
    // Separuh kedua: cincin biru dengan bentuk yang sama, untuk robot yang sedang santai di samping kartu
    lingkar(6.15, 6.42, [0.16, 0.62, 1]); lingkar(5.65, 5.71, [0.10, 0.34, 0.62]); for (let i = 0; i < 6; i++) lingkar(4.5, 4.75, [0.12, 0.36, 0.60], i * 12 + 2, i * 12 + 9); lingkar(3.2, 3.26, [0.12, 0.40, 0.70]);
  }
  return { jadul: (alat) => jadul(perlengkap(alat)), gerakJadul, JADUL, cincinOrbit, RUDAL, LARAS, PANGGANG_VIPER, SIKAP_TITAN, titikTitan, PANGGANG_TITAN, MERIAM, ROKET_RAMPART, PANGGANG_RAMPART, PANGGANG_BASTION, NAMA, RANCANGAN, BESAR, cincin, HIDUP, cincinHidup, cincinDua: (alat) => cincin(alat, true), percik, pilot: RANCANG_PILOT, GERAK, SIKAP, gerakPilot, DUDUKAN, SATU, LENGKUNG, lenturkan, KAPSUL, gerakKapsul, perlengkap, matriks: { kali, pindah, RX, RY, RZ, rangkai, poros } };
})();
