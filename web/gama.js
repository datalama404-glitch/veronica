/* GAMA (Gadjahmadha): zirah tempur berat hasil penyatuan Nova dan VERONICA. Hanya model dan sikap tubuhnya;
   adegan penyatuannya di fusi.js. Satuan meter, pinggul di y = 5.6, menghadap z, x positif di sisi kanan gambar.
   Bagian: 0 panggul, 1 perut, 2 kepala, 3-4 bahu, 5-6 lengan atas, 7-8 lengan bawah dan kepalan, 9-10 paha,
   11-12 betis, 13-14 kaki, 15 dada dan punggung. Nomor ganjil di sisi x positif.
   Modul lepas (rancangModul) digambar terpisah: 0-1 pod roket betis, 2-5 sirip betis, 6-11 sirip lengan, 12-13 api lengan, 14-15 api betis.
   Lengan bawah (7, 8) adalah tinju roket: bisa lepas dari siku dan terbang sendiri.
   Setelah mengubah bentuk di sini, jalankan: node alat/panggang-cahaya.js 12
   Hasilnya cahaya-gama.png, diunduh hanya saat GAMA dipanggil. */
'use strict';
const GAMA = (() => {
  const { kali, pindah, RX, RY, RZ, rangkai, poros } = ROBOT.matriks;
  const MERAH = [0.165, 0.003, 0.008]; const BAJA = [0.20, 0.21, 0.24]; const JELAGA = [0.028, 0.030, 0.037]; const MARUN = [0.095, 0.003, 0.007]; const PERAK = [0.46, 0.47, 0.51];
  const ABU = [0.17, 0.18, 0.205]; const GELAP = [0.060, 0.064, 0.078]; const HITAM = [0.020, 0.022, 0.028];
  const EMAS = [0.47, 0.285, 0.095]; const EMAS_TUA = [0.30, 0.18, 0.062]; const CYAN = [0.20, 0.86, 1]; const PUTIH_BIRU = [0.84, 0.98, 1]; const JINGGA = [1, 0.30, 0.06];
  const PI = Math.PI; const D = PI / 180;
  const TINGGI = 15.2; const PUSAT = 5.5; // titik putar tubuhnya; telapaknya di y = -2.24
  const PINGGANG = [0, 6.35, 0]; const DADA = [0, 7.5, -0.1]; const LEHER = [0, 11.15, 0.20];
  const BAHU = [3.45, 10.35, -0.05]; const PINGGUL = [1.48, 5.60, 0]; const SIKU = [4.02, 8.35, -0.05]; const LUTUT = [1.80, 2.85, 0.10]; const PERGELANGAN = [1.98, -0.92, -0.08];

  /** Perkakas pahat yang dipakai bersama oleh tubuh dan modul lepasnya. */
  function perkakas(alat) {
    const asli = ROBOT.perlengkap(alat); const a = { ...asli, gelang: (R, w, h, warna, o = {}) => asli.gelang(R, w, h, warna, { ...o, n: Math.round((o.n || 30) * 0.8) }) }; const { lonjong, selang, di, miring, gelang, tabung, sendi, batang, segitiga, badan } = a;
    const HIAS = 0.3; // tanda hiasan tipis: tidak ikut menghalangi cahaya celah (alat/panggang-cahaya.js)
    /** Permukaan acuan. baris: [y, jari-jari x, jari-jari z, pusat x, pusat z] dari bawah ke atas; semua pelat dan garis di satu bagian tubuh menempel di sini. */
    const permukaan = (baris, kotak = 2.5, potong = 0) => { // potong: irisannya segi delapan bersudut tajam, selebar itu sudutnya dipotong
      const di1 = (y) => {
        let i = 1; while (i < baris.length - 1 && y > baris[i][0]) i++;
        const [b, c] = [baris[i - 1], baris[i]]; const [p, e] = [baris[Math.max(0, i - 2)], baris[Math.min(baris.length - 1, i + 1)]]; const l = c[0] - b[0]; const t = Math.max(-0.5, Math.min(1.5, (y - b[0]) / l)); if (potong) return [1, 2, 3, 4].map((k) => (b[k] ?? 0) + ((c[k] ?? 0) - (b[k] ?? 0)) * t);
        return [1, 2, 3, 4].map((k) => { const v = (q) => q[k] ?? 0; const m0 = p === b ? v(c) - v(b) : (v(c) - v(p)) / (c[0] - p[0]) * l; const m1 = e === c ? v(c) - v(b) : (v(e) - v(b)) / (e[0] - b[0]) * l; if (t < 0) return v(b) + m0 * t; if (t > 1) return v(c) + m1 * (t - 1); const [t2, t3] = [t * t, t * t * t]; return (2 * t3 - 3 * t2 + 1) * v(b) + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * v(c) + (t3 - t2) * m1; });
      };
      const pangkat = 2 / kotak; const l = (v) => Math.sign(v) * Math.abs(v) ** pangkat;
      const g = 1 - potong; const segi = [[0, 0, 1], [33, g, 1], [57, 1, g], [123, 1, -g], [147, g, -1], [180, 0, -1]];
      const irisan = (s) => { const q = ((s + 180) % 360 + 360) % 360 - 180; const m = Math.abs(q); let i = 1; while (i < 5 && m > segi[i][0]) i++; const [a0, a1] = [segi[i - 1], segi[i]]; const t = (m - a0[0]) / (a1[0] - a0[0]); return [(q < 0 ? -1 : 1) * (a0[1] + (a1[1] - a0[1]) * t), a0[2] + (a1[2] - a0[2]) * t]; };
      const titik = (s, y, d = 0) => { const [rx, rz, cx, cz] = di1(y); if (potong) { const [u, v] = irisan(s); return [cx + u * (rx + d), y, cz + v * (rz + d)]; } return [cx + l(Math.sin(s * D)) * (rx + d), y, cz + l(Math.cos(s * D)) * (rz + d)]; };
      const normal = (s, y) => { const [u, v] = [titik(s + 1.5, y), titik(s - 1.5, y)].map((q) => q); const t = [u[0] - v[0], u[1] - v[1], u[2] - v[2]]; const [o, b] = [titik(s, y + 0.06), titik(s, y - 0.06)]; const g = [o[0] - b[0], o[1] - b[1], o[2] - b[2]]; const n = [t[1] * g[2] - t[2] * g[1], t[2] * g[0] - t[0] * g[2], t[0] * g[1] - t[1] * g[0]]; const p = Math.hypot(...n) || 1; return n.map((x) => x / p); };
      return { titik, normal, baris, potong };
    };
    /** Pelat zirah. tepi: [y, sudut awal, sudut akhir] dari bawah ke atas; sisinya boleh miring atau menyudut. Sudut 0 di depan, positif ke x positif.
        t tebalnya, b lebar tepi serongnya, d jarak alasnya dari permukaan. */
    const pelat = (P, warna, tepi, { t = 0.20, b = 0.055, d = 0, n: n0 = 10, m = 0, nyala = 0 } = {}) => {
      const [kiri, kanan] = [Math.min(...tepi.map((r) => r[1])), Math.max(...tepi.map((r) => r[2]))]; const S8 = P.potong ? [-237, -213, -147, -123, -57, -33, 33, 57, 123, 147, 213, 237, 303, 327].filter((s) => s > kiri + 1 && s < kanan - 1) : [];
      if (P.potong) { const T = [tepi[0]]; for (let i = 1; i < tepi.length; i++) { for (const [y] of P.baris) if (y > tepi[i - 1][0] + 0.08 && y < tepi[i][0] - 0.08) T.push(tepi[i - 1].map((v, j) => v + (tepi[i][j] - v) * (y - tepi[i - 1][0]) / (tepi[i][0] - tepi[i - 1][0]))); T.push(tepi[i]); } tepi = T; m = 1; }
      const n = P.potong ? S8.length + 1 : Math.max(2, Math.round(n0 * 0.72)); const kolom = (s0, s1) => (P.potong ? [s0, ...S8.map((s, k) => Math.max(s0 + (s1 - s0) * 0.01 * (k + 1), Math.min(s1 - (s1 - s0) * 0.01 * (S8.length - k), s))), s1] : Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n));
      const R = []; for (let i = 1; i < tepi.length; i++) { const k = m || Math.max(1, Math.round((tepi[i][0] - tepi[i - 1][0]) / 0.48)); for (let q = 0; q < k; q++) R.push(tepi[i - 1].map((v, j) => v + (tepi[i][j] - v) * q / k)); } R.push(tepi[tepi.length - 1]);
      const petak = (p, q, r, s) => { segitiga(p, q, s, warna, nyala); segitiga(q, r, s, warna, nyala); };
      const sempit = ([y, s0, s1]) => { const c = P.titik(s0, y); const e = P.titik(s1, y); const l = Math.max(0.05, Math.hypot(c[0] - e[0], c[2] - e[2])); const g = Math.min(0.3, b / l) * (s1 - s0); return [y, s0 + g, s1 - g]; };
      const J = R.length; const L = []; // baris luar: tepi bawah, badan, tepi atas
      const turun = Math.min(b, (R[J - 1][0] - R[0][0]) * 0.3);
      const lajur = ([y, s0, s1], tinggi) => kolom(s0, s1).map((s) => P.titik(s, y, tinggi));
      const isi = R.map((r, j) => { const q = sempit(r); q[0] += j === 0 ? turun : j === J - 1 ? -turun : 0; return q; });
      const sisi = (r, q) => [[r[1], r[0]], [r[2], r[0]]].map(([s, y]) => [P.titik(s, y, d + t - b * 1.6), P.titik(s, y, d - 0.03)]);
      for (const q of isi) L.push(lajur(q, d + t));
      for (let j = 1; j < J; j++) for (let i = 1; i <= n; i++) petak(L[j - 1][i - 1], L[j - 1][i], L[j][i], L[j][i - 1]);
      const S = R.map(sisi); for (let j = 1; j < J; j++) { const [[k0, k1], [r0, r1]] = S[j - 1]; const [[a0, a1], [c0, c1]] = S[j]; petak(k0, L[j - 1][0], L[j][0], a0); petak(k1, k0, a0, a1); petak(L[j - 1][n], r0, c0, L[j][n]); petak(r0, r1, c1, c0); }
      const kecil = b < 0.0225; const bawah = [lajur(R[0], kecil ? d - 0.02 : d + t - b * 1.6), lajur(R[0], d - 0.03)]; const atas = [lajur(R[J - 1], kecil ? d - 0.02 : d + t - b * 1.6), lajur(R[J - 1], d - 0.03)];
      for (let i = 1; i <= n; i++) { petak(bawah[0][i - 1], bawah[0][i], L[0][i], L[0][i - 1]); if (!kecil) petak(bawah[1][i - 1], bawah[1][i], bawah[0][i], bawah[0][i - 1]); petak(L[J - 1][i - 1], L[J - 1][i], atas[0][i], atas[0][i - 1]); if (!kecil) petak(atas[0][i - 1], atas[0][i], atas[1][i], atas[1][i - 1]); }
    };
    /** Bilah tipis mengikuti jalur [sudut, y] di atas permukaan: lis emas, celah cahaya, dan garis sambungan. */
    const lis = (P, warna, jalur, { l = 0.11, t = 0.07, d = 0.20, nyala = 0, rapat = 0.21, pipih = false } = {}) => {
      const T = []; for (let i = 1; i < jalur.length; i++) { const [p, q] = [P.titik(...jalur[i - 1]), P.titik(...jalur[i])]; const k = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / rapat)); for (let j = 0; j < k; j++) T.push(jalur[i - 1].map((v, c) => v + (jalur[i][c] - v) * j / k)); } T.push(jalur[jalur.length - 1]);
      const A = T.map(([s, y]) => P.titik(s, y, 0)); const irisan = T.map(([s, y], i) => {
        const n = P.normal(s, y); const arah = (p, q) => { const v = q.map((x, k) => x - p[k]); const e = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; const w = v.map((x, k) => x - n[k] * e); const g = Math.hypot(...w) || 1; return w.map((x) => x / g); };
        const u = i ? arah(A[i - 1], A[i]) : arah(A[i], A[i + 1]); const v = i < A.length - 1 ? arah(A[i], A[i + 1]) : u; const sm = (q) => [n[1] * q[2] - n[2] * q[1], n[2] * q[0] - n[0] * q[2], n[0] * q[1] - n[1] * q[0]]; const [c, e] = [sm(u), sm(v)]; const r = c.map((x, k) => x + e[k]); const g = Math.hypot(...r) || 1; const z = Math.min(1.8, 2 / g); const o = P.titik(s, y, d);
        return (pipih ? [[-1, 0], [1, 0]] : [[-1, -0.03], [-1, t * 0.5], [-0.62, t], [0.62, t], [1, t * 0.5], [1, -0.03]]).map(([w, h]) => o.map((x, k) => x + r[k] / g * w * l * 0.5 * z + n[k] * h));
      });
      for (let i = 1; i < irisan.length; i++) for (let k = 0; k < irisan[0].length - 1; k++) { const [p, q, r, s] = [irisan[i - 1][k + 1], irisan[i - 1][k], irisan[i][k], irisan[i][k + 1]]; segitiga(p, q, s, warna, nyala); segitiga(q, r, s, warna, nyala); }
      if (!pipih) for (const [c, balik] of [[irisan[0], 1], [irisan[irisan.length - 1], 0]]) for (let k = 1; k < 5; k++) { const [p, q, r] = [c[0], c[k], c[k + 1]]; if (balik) segitiga(p, q, r, warna, nyala); else segitiga(p, r, q, warna, nyala); }
    };
    const garis = (P, jalur, d = 0.20, l = 0.028) => lis(P, HITAM, jalur, { l, d: d + 0.022, nyala: HIAS, rapat: 0.13, pipih: true }); // alur sambungan di permukaan pelat
    /** Lampu celah: bingkai gelap dan garis cyan di dalamnya */
    const celah = (P, jalur, d = 0.20, l = 0.13) => { lis(P, GELAP, jalur, { l: l * 2, t: 0.045, d }); lis(P, CYAN, jalur, { l, t: 0.065, d, nyala: 1 }); };
    /** Kotak kecil di permukaan: kait, lubang, sensor */
    const keping = (P, warna, s, y, ls, ly, t, d = 0.20, nyala = 0) => pelat(P, warna, [[y - ly / 2, s - ls / 2, s + ls / 2], [y + ly / 2, s - ls / 2, s + ls / 2]], { t, d, b: 0.02, n: 3, m: 1, nyala });
    const baut = (P, s, y, d = 0.20, r = 0.07) => { const o = P.titik(s, y, d); const n = P.normal(s, y); const u = P.titik(s + 4, y, d).map((v, k) => v - o[k]); const e = Math.hypot(...u); const q = u.map((v) => v / e); const w = [n[1] * q[2] - n[2] * q[1], n[2] * q[0] - n[0] * q[2], n[0] * q[1] - n[1] * q[0]]; const c = (i, f, h) => { const g = i * PI / 4; return o.map((v, k) => v + (q[k] * Math.cos(g) + w[k] * Math.sin(g)) * r * f + n[k] * h); }; for (let i = 0; i < 8; i++) { segitiga(c(i, 1, -0.02), c(i + 1, 1, -0.02), c(i, 0.8, 0.035), PERAK, HIAS); segitiga(c(i + 1, 1, -0.02), c(i + 1, 0.8, 0.035), c(i, 0.8, 0.035), PERAK, HIAS); segitiga(c(i, 0.8, 0.035), c(i + 1, 0.8, 0.035), c(0, 0, 0.02), ABU, HIAS); } };
    /** Poros sendi menghadap x: dudukan baja, cakram gelap, dan cincin emas */
    const poroskan = (x, y, z, r) => di(x, y, z, () => miring('z', -PI / 2, () => {
      tabung([[-0.34, r * 1.10], [0.04, r * 1.12], [0.11, r * 1.0], [0.11, r * 0.86]], 32, ABU, { rusuk: 0, sabuk: 0 }); gelang(r * 0.78, r * 0.085, 0.055, EMAS, { n: 32, y: 0.11 }); tabung([[0.0, r * 0.68], [0.10, r * 0.66], [0.14, r * 0.52], [0.07, r * 0.46]], 28, GELAP, { rusuk: 0, sabuk: 0 }); tabung([[0.04, r * 0.34], [0.17, r * 0.32], [0.20, r * 0.24]], 6, PERAK, { rusuk: 0, sabuk: 0 });
      for (let i = 0; i < 6; i++) { const q = i * PI / 3; di(Math.cos(q) * r * 0.99, 0.11, Math.sin(q) * r * 0.99, () => tabung([[-0.03, r * 0.06], [0.03, r * 0.05]], 6, PERAK, { rusuk: 0, sabuk: 0 })); }
    }));
    /** Inti reaktor menghadap z: bingkai emas segi enam, kaca cyan, dan tiga bilah penahan */
    const reaktor = (r) => miring('x', PI / 2, () => {
      const pelana = { rusuk: 0, sabuk: 0 }; miring('y', PI / 6, () => {
        tabung([[-0.40, r * 1.62], [0.02, r * 1.62], [0.15, r * 1.44], [0.13, r * 1.30], [-0.10, r * 1.26]], 6, EMAS, pelana); tabung([[0.0, r * 1.30], [0.09, r * 1.26], [0.02, r * 1.10], [-0.08, r * 1.08]], 6, GELAP, pelana);
        tabung([[-0.06, r * 1.08], [0.03, r * 1.02]], 6, CYAN, { ...pelana, nyala: 1 }); });
      gelang(r * 0.90, r * 0.045, 0.05, PERAK, { n: 36, y: 0.06 });
      for (let i = 0; i < 3; i++) miring('y', i * 2 * PI / 3 + PI / 2, () => { di(r * 0.52, 0.07, 0, () => badan([[-0.06, r * 0.34, r * 0.075], [0.05, r * 0.30, r * 0.05]], ABU, 0.3)); di(-r * 0.56, 0.05, 0, () => badan([[-0.05, r * 0.16, r * 0.30], [0.035, r * 0.12, r * 0.25]], PUTIH_BIRU, 0.5)); });
      tabung([[0.0, r * 0.30], [0.10, r * 0.28], [0.13, r * 0.20]], 3, PUTIH_BIRU, { ...pelana, nyala: 1 });
    });
    /** Corong roket menghadap ke bawah, mulutnya di y = 0 */
    const corong = (r, l = 0.7) => { tabung([[l, r * 0.62], [l * 0.62, r * 0.70], [l * 0.45, r * 0.92], [0.04, r], [0, r * 0.95], [0.02, r * 0.80], [l * 0.3, r * 0.60]], 22, ABU, { rusuk: 0, sabuk: 0 }); gelang(r * 0.98, r * 0.10, 0.05, PERAK, { n: 22, y: 0.05 }); gelang(r * 0.78, r * 0.08, 0.04, GELAP, { n: 22, y: l * 0.62 }); tabung([[l * 0.36, r * 0.66], [l * 0.30, r * 0.60], [l * 0.30, 0.02]], 18, JINGGA, { rusuk: 0, sabuk: 0, nyala: 1 }); };
    /** Batang hidrolik: tabung baja dan pistonnya yang mengilap */
    const piston = (p, q, R0 = 0.13) => { const di2 = (u) => p.map((v, k) => v + (q[k] - v) * u); batang(p, di2(0.52), R0, GELAP, R0, 14); batang(di2(0.46), di2(0.54), R0 * 1.22, EMAS_TUA, R0 * 1.22, 14); batang(di2(0.52), q, R0 * 0.58, PERAK, R0 * 0.58, 12); sendi(...p, R0 * 1.3, ABU); sendi(...q, R0 * 1.2, ABU); };
    /** Komponen kecil acak di permukaan rangka hitam */
    const isian = (P, y0, y1, s0, s1, kol, bar) => {
      for (let j = 0; j < bar; j++) for (let i = 0; i < kol; i++) {
        if (a.acak() < 0.14) continue; const r = a.acak(); const h = (y1 - y0) / bar; const w = (s1 - s0) / kol; const y = y0 + j * h; const s = s0 + i * w; const [lh, lw] = [0.62 + a.acak() * 0.3, 0.62 + a.acak() * 0.3];
        pelat(P, r < 0.46 ? ABU : r < 0.74 ? GELAP : r < 0.94 ? PERAK : EMAS_TUA, [[y + h * 0.05, s + w * 0.05, s + w * lw], [y + h * lh, s + w * 0.05, s + w * lw]], { t: 0.05 + a.acak() * 0.10, b: 0.02, n: 2, m: 1 });
      }
    };
    /** Kisi udara: lubang gelap dengan bilah-bilah sejajar */
    const kisi = (P, y0, y1, s0, s1, n, d = 0.20, nyala = 0) => { pelat(P, HITAM, [[y0, s0, s1], [y1, s0, s1]], { t: 0.02, d, b: 0.008, n: 4 }); for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 0.28) / n; pelat(P, nyala ? CYAN : ABU, [[y, s0 + (s1 - s0) * 0.07, s1 - (s1 - s0) * 0.07], [y + (y1 - y0) / n * 0.46, s0 + (s1 - s0) * 0.07, s1 - (s1 - s0) * 0.07]], { t: 0.06, d, b: 0.015, n: 4, m: 1, nyala }); } };
    const inti = (P, warna, susut, o) => lonjong(P.baris.map(([y, rx, rz, cx = 0, cz = 0]) => [y, rx - susut, rz - susut, cx, cz]), warna, { n: 26, m: 2, kotak: 2.6, ...o });
    /** Rangka bersudut mengikuti permukaan segi delapan */
    const rangka = (P, warna, susut = 0.1) => alat.kulit(P.baris.map(([y]) => [33, 57, 123, 147, -147, -123, -57, -33].map((s) => P.titik(s, y, -susut))), warna, { rusuk: 0.3, sabuk: 0.2 });
    /** Lubang angin: bingkai gelap, kotak emas, dan celah hitam di tengahnya. tepi seperti pelat */
    const ventilasi = (P, tepi, d, warna = EMAS, nyala = 0) => { const ciut = (f, e = f) => { const [y0, y1] = [tepi[0][0], tepi[tepi.length - 1][0]]; return tepi.map(([y, p, q]) => [y0 + (y1 - y0) * e + (y - y0) * (1 - 2 * e), p + (q - p) * f, q - (q - p) * f]); };
      pelat(P, GELAP, tepi, { t: 0.06, d, b: 0.02, n: 4 }); pelat(P, warna, ciut(0.14, 0.08), { t: 0.11, d, b: 0.025, n: 4, nyala }); pelat(P, HITAM, ciut(0.38, 0.24), { t: 0.12, d, b: 0.01, n: 4 }); };
    /** Jari beruas: pangkalnya di titik asal, tiap ruas [panjang, sudut tekuk ke arah -x] */
    const jari = (ruas, r, warna = BAJA) => { let [x, y] = [0, 0]; for (const [i, [l, q]] of ruas.entries()) { const [s, c] = [Math.sin(q), Math.cos(q)]; const ujung = i === ruas.length - 1;
      a.pada([[c, -s, 0], [s, c, 0], [0, 0, 1]], [x, y, 0], () => { miring('x', PI / 2, () => tabung([[-r * 0.78, r * 0.40], [-r * 0.60, r * 0.84], [r * 0.60, r * 0.84], [r * 0.78, r * 0.40]], 12, HITAM, { rusuk: 0, sabuk: 0 })); badan([[-l * 0.92, r * 0.60, r * 0.66], [-r * 0.5, r * 0.66, r * 0.74]], GELAP, 0.4); badan(ujung ? [[-l * 1.05, r * 0.42, r * 0.50, r * 0.06], [-l * 0.80, r * 0.76, r * 0.82, r * 0.14], [-r * 0.66, r * 0.86, r * 0.92, r * 0.20]] : [[-l + r * 0.60, r * 0.74, r * 0.84, r * 0.24], [-l + r * 0.78, r * 0.84, r * 0.94, r * 0.26], [-r * 0.78, r * 0.88, r * 0.96, r * 0.26], [-r * 0.60, r * 0.76, r * 0.86, r * 0.24]], warna, 0.34); });
      x -= s * l; y -= c * l; } };
    return { ...a, permukaan, pelat, lis, garis, celah, keping, baut, inti, isian, poroskan, reaktor, corong, piston, kisi, jari, rangka, ventilasi };
  }

  /* Permukaan acuan lengan dan kaki kanan; dipakai tubuh dan modul lepasnya */
  const KULIT = {
    lengan: [[5.50, 0.94, 1.02, 4.42, 0.04], [5.90, 1.10, 1.20, 4.42, 0.04], [6.70, 1.32, 1.44, 4.38, 0.02], [7.60, 1.34, 1.48, 4.30, 0], [8.30, 1.16, 1.28, 4.18, -0.04], [8.85, 0.92, 1.02, 4.10, -0.08]],
    betis: [[-0.74, 0.90, 0.94, 1.98, -0.05], [-0.20, 0.90, 0.96, 1.97, -0.06], [0.60, 1.10, 1.20, 1.93, -0.06], [1.60, 1.24, 1.36, 1.88, -0.02], [2.30, 1.10, 1.22, 1.84, 0.05], [2.96, 0.86, 0.94, 1.81, 0.10]],
  };

  function rancang(alat) {
    const a = perkakas(alat); const { lonjong, selang, kembar, di, miring, gelang, tabung, sendi, bagian, badan, api, permukaan, pelat, lis, garis, celah, keping, baut, inti, isian, poroskan, reaktor, corong, piston, kisi, jari, rangka, ventilasi } = a;
    /* ---- Panggul: baji tengah berlambang, sabuk, dan pelat ekor. Rok zirahnya ikut paha supaya tidak tertembus saat melangkah ---- */
    bagian(0, () => {
      const P = permukaan([[4.60, 0.62, 0.84, 0, 0.0], [5.10, 1.10, 1.04, 0, 0.0], [5.60, 1.52, 1.20], [6.40, 1.60, 1.20]], 2.8, 0.36); rangka(P, HITAM, 0.06); isian(P, 5.0, 5.9, 40, 140, 5, 3); isian(P, 5.0, 5.9, -140, -40, 5, 3);
      const C = permukaan([[3.92, 0.20, 1.02, 0, 0.10], [4.40, 0.38, 1.44, 0, 0.10], [5.20, 0.50, 1.66, 0, 0.04], [5.66, 0.56, 1.62, 0, 0.0], [6.16, 0.66, 1.34]], 2.8, 0.40);
      pelat(C, MERAH, [[3.88, -24, 24], [4.36, -72, 72], [5.20, -76, 76], [5.58, -60, 60]], { t: 0.16, b: 0.05 }); pelat(C, JELAGA, [[4.36, -14, 14], [4.60, -29, 29], [5.10, -29, 29]], { t: 0.06, d: 0.16, b: 0.03 }); ventilasi(C, [[4.50, -11, 11], [5.04, -22, 22]], 0.22);
      pelat(C, EMAS, [[5.30, -20, 20], [5.50, -31, 31], [6.10, -31, 31]], { t: 0.20, b: 0.05 }); keping(C, CYAN, 0, 5.80, 26, 0.10, 0.04, 0.20, 1); lis(C, EMAS, [[-31, 4.42], [0, 4.02], [31, 4.42]], { d: 0.14, l: 0.09, t: 0.08 });
      pelat(P, ABU, [[6.00, 20, 340], [6.14, 20, 340]], { t: 0.16, b: 0.03 });
      // Belakang: pelat ekor
      const E = permukaan([[3.95, 0.40, 1.36, 0, -0.12], [4.70, 0.62, 1.46, 0, -0.06], [5.90, 0.72, 1.24]], 2.8, 0.36); pelat(E, MERAH, [[3.92, 166, 194], [4.40, 130, 230], [5.50, 128, 232], [5.86, 146, 214]], { t: 0.18, b: 0.05 }); ventilasi(E, [[4.50, 166, 194], [5.10, 160, 200]], 0.18); garis(E, [[150, 4.4], [150, 5.3], [210, 5.3], [210, 4.4]], 0.18);
      kembar(() => {
        pelat(P, MERAH, [[5.84, 36, 70], [6.02, 35, 90], [6.36, 38, 86]], { t: 0.28, b: 0.05 }); pelat(P, MERAH, [[5.80, 100, 140], [6.34, 98, 142]], { t: 0.26, b: 0.05 }); ventilasi(P, [[6.06, 62, 80], [6.28, 64, 82]], 0.28); baut(P, 47, 6.18, 0.28);
        sendi(...PINGGUL, 0.84, GELAP); di(...PINGGUL, () => miring('z', -PI / 2, () => { for (const y of [0.05, 0.22, 0.39]) gelang(0.82 - y * 0.22, 0.07, 0.055, ABU, { n: 28, y }); })); piston([0.66, 6.10, 0.96], [1.30, 4.90, 0.96], 0.11);
      });
    });

    /* ---- Perut: lempeng bertumpuk, rangka dan hidrolik di sisinya ---- */
    bagian(1, () => {
      const P = permukaan([[5.95, 1.52, 1.16], [6.50, 1.58, 1.24], [7.10, 1.78, 1.38, 0, 0.03], [7.70, 2.06, 1.52, 0, 0.06], [8.20, 2.20, 1.60, 0, 0.08]], 2.7); inti(P, HITAM, 0.10);
      isian(P, 6.25, 7.95, 62, 176, 9, 5); isian(P, 6.25, 7.95, -176, -62, 9, 5);
      for (let i = 0; i < 3; i++) { const y = 6.16 + i * 0.52; const w = 30 + i * 2; const d = 0.05 + i * 0.045; // tiap lempeng menutupi yang di bawahnya
        pelat(P, JELAGA, [[y - 0.10, -w * 0.58, w * 0.58], [y + 0.14, -w, w], [y + 0.56, -w, w]], { t: 0.22, d }); if (i < 2) pelat(P, GELAP, [[y + 0.14, -7, 7], [y + 0.24, -8, 8]], { t: 0.03, d: d + 0.22, b: 0.012, n: 3 });
        kembar(() => { pelat(P, JELAGA, [[y + 0.02, w + 3, w + 22], [y + 0.50, w + 3, w + 27]], { t: 0.20, d }); }); }
      kembar(() => { lis(P, EMAS, [[33, 6.24], [35, 6.84], [39, 7.50]], { d: 0.30, l: 0.09 }); pelat(P, JELAGA, [[6.20, 148, 176], [7.0, 138, 177], [7.9, 140, 177]], { t: 0.22 });
        piston([1.42, 6.35, 0.74], [2.10, 8.05, 0.86], 0.17); piston([1.62, 6.40, -0.06], [2.32, 8.10, 0.02], 0.17); piston([1.30, 6.35, -0.84], [1.98, 8.05, -0.90], 0.16); selang([[1.30, 6.3, 0.98], [1.66, 7.1, 1.22], [1.76, 7.9, 1.30]], 0.075, ABU, { n: 8 }); });
    });

    /* ---- Dada dan punggung ---- */
    bagian(15, () => {
      const P = permukaan([[7.55, 2.04, 1.50, 0, 0.06], [8.20, 2.38, 1.78, 0, 0.10], [9.00, 2.70, 2.02, 0, 0.12], [9.90, 2.86, 2.06, 0, 0.08], [10.70, 2.78, 1.86, 0, 0.02], [11.40, 2.36, 1.52, 0, -0.06], [11.95, 1.70, 1.10, 0, -0.14]], 3.3); inti(P, HITAM, 0.12, { n: 32 }); const Z = 0.34;
      di(0, 9.10, 2.34, () => reaktor(0.50));
      // Rumah reaktor: pelat merah di atas dan bawahnya, lis emas yang menyebar ke leher dan ketiak
      pelat(P, JELAGA, [[9.78, -7.5, 7.5], [10.10, -10.5, 10.5], [10.75, -11, 11], [11.20, -19, 19]], { t: Z - 0.04, n: 8 }); pelat(P, BAJA, [[10.14, -5.5, 5.5], [10.62, -6.5, 6.5]], { t: 0.05, d: Z - 0.04, n: 4 }); keping(P, HITAM, 0, 10.36, 4, 0.12, 0.02, Z);
      pelat(P, MERAH, [[7.52, -14, 14], [8.00, -20, 20], [8.34, -17, 17], [8.50, -9, 9]], { t: Z, n: 10 }); pelat(P, EMAS, [[8.02, -8, 8], [8.22, -12, 12], [8.34, -10, 10]], { t: 0.06, d: Z, n: 6 });
      kembar(() => {
        // Lempeng dada besar
        pelat(P, MERAH, [[8.98, 33, 66], [9.22, 22, 76], [9.62, 14, 79], [10.16, 14, 80], [10.52, 14.5, 79]], { t: Z, n: 16, b: 0.07 }); pelat(P, MERAH, [[10.58, 15, 78], [10.90, 16, 76], [11.26, 24, 62]], { t: Z - 0.05, n: 14, b: 0.07 });
        garis(P, [[30, 9.16], [34, 9.70], [31, 10.50]], Z); garis(P, [[38, 10.60], [41, 11.22]], Z - 0.05); garis(P, [[34, 9.70], [60, 9.60], [76, 9.86]], Z); pelat(P, MERAH, [[9.86, 40, 66], [10.26, 37, 70], [10.48, 42, 66]], { t: 0.07, d: Z, n: 10 });
        for (const [s, y] of [[44, 10.0], [63, 10.0], [52, 10.38]]) baut(P, s, y, Z + 0.07, 0.05);
        // Emas: dari sisi reaktor naik ke leher, dan turun menyamping ke ketiak
        lis(P, EMAS, [[13, 9.50], [13.6, 10.34], [14.5, 10.84], [22, 11.20], [33, 11.44]], { d: Z + 0.01, l: 0.19, t: 0.10 }); lis(P, EMAS, [[12.5, 9.42], [21, 9.14], [33, 8.90], [62, 8.90], [74, 9.14]], { d: Z + 0.01, l: 0.19, t: 0.10 });
        celah(P, [[18.5, 8.86], [25, 8.64], [31, 8.56]], 0.22, 0.14); celah(P, [[66, 8.66], [76, 8.86]], 0.20, 0.14);
        // Rusuk: dua lempeng miring bertumpuk
        pelat(P, MERAH, [[7.56, 20, 50], [7.90, 24, 60], [8.38, 32, 68], [8.56, 40, 64]], { t: 0.28, n: 10 }); garis(P, [[32, 7.72], [46, 8.48]], 0.28); pelat(P, EMAS_TUA, [[7.86, 48, 56], [8.20, 52, 61]], { t: 0.05, d: 0.28, n: 3 });
        pelat(P, GELAP, [[7.70, 66, 108], [8.90, 78, 106]], { t: 0.12, n: 8 }); kisi(P, 7.90, 8.52, 78, 98, 5, 0.12);
        // Bahu dalam: kotak merah dengan kisi, tempat lengan keluar
        di(1.90, 11.62, 0.36, () => miring('z', -0.26, () => miring('x', -0.16, () => { badan([[-0.50, 0.74, 1.02], [0.18, 0.72, 0.98], [0.34, 0.60, 0.84]], BAJA, 0.34); di(0.06, 0.34, 0.16, () => { badan([[-0.06, 0.34, 0.54], [0.03, 0.31, 0.50]], GELAP, 0.3); for (let i = 0; i < 4; i++) di(0, 0.05, -0.33 + i * 0.22, () => badan([[-0.04, 0.24, 0.055], [0.03, 0.22, 0.035]], i % 2 ? ABU : HITAM, 0.3)); }); di(0.0, -0.10, 1.00, () => { badan([[-0.22, 0.42, 0.04], [0.18, 0.38, 0.04]], GELAP, 0.3); for (const y of [-0.12, 0.0, 0.12]) di(0, y - 0.02, 0.04, () => badan([[-0.03, 0.34, 0.03], [0.025, 0.32, 0.02]], ABU, 0.3)); }); })));
        // Punuk leher di belakang kepala
        pelat(P, MERAH, [[10.80, 96, 134], [11.30, 88, 140], [11.86, 84, 142]], { t: 0.42, n: 12 }); lis(P, EMAS, [[90, 11.40], [112, 11.56], [138, 11.50]], { d: 0.42, l: 0.10 });
        // Punggung
        pelat(P, MERAH, [[7.80, 128, 160], [8.60, 112, 162], [9.80, 104, 162], [10.66, 104, 158]], { t: 0.30, n: 12 }); garis(P, [[108, 9.5], [132, 9.1], [160, 9.2]], 0.30);
        di(1.18, 9.70, -2.20, () => miring('x', 0.10, () => { badan([[-1.25, 0.46, 0.34], [-0.95, 0.72, 0.56], [0.55, 0.78, 0.60], [1.10, 0.66, 0.46], [1.34, 0.44, 0.26]], MERAH, 0.42); di(0, 0.02, -0.58, () => badan([[-0.80, 0.42, 0.08], [0.74, 0.46, 0.10]], MARUN, 0.4)); for (let i = 0; i < 4; i++) di(0, -0.50 + i * 0.28, -0.68, () => badan([[-0.07, 0.30, 0.04], [0.07, 0.30, 0.04]], i === 3 ? CYAN : GELAP, 0.3)); }));
        di(1.50, 8.10, -2.34, () => miring('x', 0.50, () => miring('z', 0.24, () => { corong(0.54, 1.05); api(0.9); })));
        sendi(BAHU[0] - 0.45, BAHU[1], BAHU[2], 1.02, GELAP); di(BAHU[0] - 0.62, BAHU[1], BAHU[2], () => miring('z', -PI / 2, () => { gelang(1.10, 0.13, 0.20, ABU, { n: 36 }); gelang(1.16, 0.05, 0.05, EMAS, { n: 36, y: 0.20 }); }));
      });
      pelat(P, MERAH, [[8.0, 170, 190], [9.0, 166, 194], [10.9, 166, 194], [11.5, 158, 202]], { t: 0.34, n: 6 }); kisi(P, 9.0, 10.5, 173, 187, 7, 0.34); pelat(P, MERAH, [[11.30, 144, 216], [11.90, 146, 214]], { t: 0.40, n: 14 });
      // Cincin leher yang menutup celah antara kepala dan dada
      di(0, 11.34, 0.30, () => { gelang(1.06, 0.20, 0.16, GELAP, { n: 36 }); });
    });

    /* ---- Kepala: helm tempur tertutup menurut gambar pemilik. Tanpa mata, hidung, dan mulut: satu kaca visor lebar, jambul tengah, pelindung pipi berkisi, modul telinga, dan dagu berlambang ---- */
    bagian(2, () => {
      tabung([[10.60, 0.78], [11.20, 0.74], [11.55, 0.66]], 28, HITAM, { rusuk: 0, sabuk: 0 }); for (const y of [10.95, 11.10, 11.25]) gelang(0.78, 0.05, 0.045, ABU, { n: 28, y });
      a.pada([[1.06, 0, 0], [0, 1.0, 0], [0, 0, 1.04]], [0, 0.46, 0.12], () => {
      const P = permukaan([[10.80, 0.42, 0.66, 0, 0.60], [11.10, 0.62, 0.84, 0, 0.54], [11.50, 0.84, 0.98, 0, 0.46], [12.00, 0.92, 1.02, 0, 0.40], [12.45, 0.82, 0.92, 0, 0.34], [12.78, 0.56, 0.66, 0, 0.28], [12.94, 0.26, 0.32, 0, 0.26]], 2.4); inti(P, HITAM, 0.03, { n: 34, m: 4, kotak: 2.4 }); const H = { b: 0.03, m: 0 };
      const ARANG = [0.034, 0.036, 0.044];
      // Jambul tengah: balok gelap bertingkat dengan panel merah dan lampu
      pelat(P, ARANG, [[12.26, -12, 12], [12.50, -15, 15], [12.74, -25, 25], [12.90, -48, 48]], { ...H, t: 0.24, n: 10 }); pelat(P, MERAH, [[12.38, -6, 6], [12.56, -9.5, 9.5], [12.76, -13, 13]], { ...H, t: 0.07, d: 0.24, n: 6 }); keping(P, CYAN, 0, 12.45, 6, 0.05, 0.04, 0.30, 1);
      lonjong([[12.84, 0.42, 0.50, 0, 0.26], [12.97, 0.36, 0.44, 0, 0.26], [13.01, 0.26, 0.34, 0, 0.25]], ARANG, { n: 28, m: 1, kotak: 2.6 }); lonjong([[13.0, 0.13, 0.30, 0, 0.22], [13.05, 0.10, 0.26, 0, 0.21]], MERAH, { n: 20, m: 1, kotak: 3.2 });
      // Palang dahi di atas visor, dengan sensor emas di tengahnya
      pelat(P, ARANG, [[12.08, -66, 66], [12.16, -68, 68], [12.27, -60, 60]], { ...H, t: 0.19, n: 30 }); pelat(P, GELAP, [[12.02, -11, 11], [12.16, -15, 15], [12.30, -11, 11]], { ...H, t: 0.25, n: 6 }); keping(P, EMAS, 0, 12.17, 13, 0.06, 0.04, 0.25);
      // Jembatan visor dan dagu: satu baji gelap dari bawah kaca sampai dagu, berlambang emas
      pelat(P, ARANG, [[11.32, -9, 9], [11.58, -13, 13], [11.76, -5, 5]], { ...H, t: 0.15, n: 6 }); pelat(P, ARANG, [[10.72, -17, 17], [10.98, -23, 23], [11.24, -18, 18], [11.36, -9, 9]], { ...H, t: 0.24, n: 10 });
      pelat(P, EMAS, [[10.88, -5, 5], [11.02, -6, 6], [11.16, -11, 11], [11.22, -10, 10]], { t: 0.05, d: 0.24, n: 6, b: 0.02 }); pelat(P, HITAM, [[11.10, -3.5, 3.5], [11.23, -5, 5]], { t: 0.065, d: 0.24, n: 3, b: 0.01 });
      pelat(P, MERAH, [[11.10, 150, 210], [11.60, 146, 214], [12.30, 146, 214], [12.86, 130, 230]], { ...H, t: 0.15, n: 14 }); kisi(P, 11.30, 11.80, 166, 194, 4, 0.15); pelat(P, ARANG, [[10.84, 110, 250], [11.08, 108, 252]], { ...H, t: 0.14, n: 20 });
      kembar((s) => {
        // Kaca visor: lebar, menukik di tengah, meruncing ke pelipis
        pelat(P, HITAM, [[11.50, 12, 54], [11.74, -1, 66], [12.14, -1, 68]], { t: 0.05, n: 14, b: 0.01 });
        pelat(P, [0.10, 0.80, 1], [[11.57, 24, 44], [11.67, 14, 53], [11.80, 3, 60], [11.96, -0.5, 63], [12.10, -0.5, 62]], { t: 0.10, n: 20, b: 0.006, nyala: 0.7 }); // 0.7: kaca menyala yang memantulkan langit (kapal3d.js)
        lis(P, EMAS, [[9, 11.70], [14, 11.60], [25, 11.49], [45, 11.49], [56, 11.64], [65, 11.84]], { d: 0.08, l: 0.055, t: 0.07 });
        // Cangkang atas: pita merah dari pelipis ke ubun-ubun, sisi gelap bertingkat
        pelat(P, MERAH, [[12.27, 20, 58], [12.42, 17, 74], [12.62, 22, 64], [12.84, 42, 76]], { ...H, t: 0.18, n: 12 }); lis(P, EMAS, [[24, 12.34], [44, 12.36], [66, 12.44]], { d: 0.18, l: 0.045, t: 0.035 }); pelat(P, MARUN, [[12.46, 26, 52], [12.60, 29, 50]], { t: 0.05, d: 0.18, n: 6, b: 0.02 });
        for (const q of [0, 1, 2]) keping(P, HITAM, 56 + q * 4.5, 12.50, 2.6, 0.10, 0.02, 0.18);
        pelat(P, ARANG, [[12.20, 76, 98], [12.50, 80, 102], [12.86, 84, 104]], { ...H, t: 0.15, n: 6 }); pelat(P, MERAH, [[11.20, 104, 144], [11.70, 102, 142], [12.30, 104, 142], [12.84, 108, 126]], { ...H, t: 0.15, n: 12 });
        // Pelindung pipi: pita merah dari telinga menyerong ke dagu, kisi napas di dalamnya
        pelat(P, MERAH, [[10.84, 24, 40], [11.08, 27, 58], [11.34, 36, 70], [11.56, 55, 78], [11.90, 68, 82], [12.06, 70, 80]], { ...H, t: 0.20, n: 10 }); pelat(P, ARANG, [[11.00, 34, 52], [11.14, 34, 60], [11.34, 44, 63]], { t: 0.045, d: 0.20, n: 6, b: 0.02 });
        for (let i = 0; i < 4; i++) { const y = 11.04 + i * 0.07; lis(P, i % 2 ? ABU : EMAS, [[37 + i * 2.4, y], [51 + i * 2.6, y + 0.03]], { d: 0.245, l: 0.032, t: 0.03 }); }
        pelat(P, ARANG, [[11.06, 21, 27], [11.30, 13, 34], [11.46, 16, 50], [11.52, 24, 46]], { ...H, t: 0.14, n: 8 }); pelat(P, MERAH, [[11.22, 15, 24], [11.42, 14, 22], [11.56, 14, 18]], { ...H, t: 0.20, n: 4 }); lis(P, EMAS, [[25, 11.20], [33, 11.38], [47, 11.44]], { d: 0.14, l: 0.04, t: 0.04 });
        // Modul telinga: rumah gelap bersudut, cakram merah, garis emas, dan antena di satu sisi
        di(1.00, 11.84, 0.34, () => { badan([[-0.44, 0.13, 0.22], [-0.26, 0.19, 0.34], [0.26, 0.19, 0.34], [0.44, 0.12, 0.22]], ARANG, 0.4); miring('z', -PI / 2, () => { tabung([[0.10, 0.27], [0.22, 0.27], [0.26, 0.23]], 28, MERAH, { rusuk: 0, sabuk: 0 }); gelang(0.17, 0.025, 0.03, EMAS, { n: 26, y: 0.26 }); tabung([[0.20, 0.12], [0.285, 0.10]], 6, CYAN, { rusuk: 0, sabuk: 0, nyala: 1 }); });
          for (const y of [-0.34, 0.34]) di(0.17, y, 0.02, () => badan([[-0.03, 0.04, 0.16], [0.03, 0.04, 0.16]], EMAS, 0.3)); if (s > 0) { di(0.16, 0.44, -0.10, () => { badan([[-0.14, 0.07, 0.09], [0.18, 0.06, 0.08]], ABU, 0.4); tabung([[0.16, 0.028], [0.80, 0.016]], 8, GELAP, { rusuk: 0, sabuk: 0 }); tabung([[0.78, 0.030], [0.86, 0.026]], 8, CYAN, { rusuk: 0, sabuk: 0, nyala: 1 }); }); } });
      });
      });
    });

    kembar((s) => {
      const k = s > 0 ? 0 : 1;
      /* ---- Bahu bulat raksasa: cangkang bercelah, lis emas di bibir bawahnya ---- */
      bagian(3 + k, () => {
        const P = permukaan([[9.00, 1.02, 1.12, 3.98], [9.45, 1.34, 1.44, 3.94], [10.10, 1.52, 1.64, 3.86], [10.80, 1.48, 1.60, 3.74], [11.40, 1.18, 1.30, 3.58], [11.85, 0.66, 0.76, 3.46], [12.00, 0.30, 0.36, 3.42]], 2.2); inti(P, HITAM, 0.10, { n: 30, m: 3, kotak: 2.2 });
        const Z = 0.22; const o = { t: Z, n: 14, b: 0.05 };
        pelat(P, MERAH, [[9.34, 28, 84], [9.90, 20, 87], [10.60, 17, 87], [11.30, 22, 86], [11.80, 30, 84]], o); pelat(P, MERAH, [[9.34, 96, 152], [9.90, 93, 160], [10.60, 93, 163], [11.30, 94, 158], [11.80, 96, 150]], o);
        pelat(P, MERAH, [[9.52, -42, 22], [9.90, -58, 15], [10.60, -66, 12], [11.30, -70, 16], [11.80, -70, 24]], o); pelat(P, MERAH, [[9.52, 158, 222], [9.90, 165, 238], [10.60, 168, 246], [11.30, 164, 250], [11.80, 156, 250]], o);
        lonjong([[11.86, 0.74, 0.86, 3.44], [12.06, 0.54, 0.64, 3.42], [12.13, 0.22, 0.28, 3.41]], BAJA, { n: 28, m: 2, kotak: 2.3 });
        // Kancing tengah di sisi luar: lempeng yang lebih tinggi dengan lampu kecil
        pelat(P, MERAH, [[10.02, 72, 108], [10.30, 66, 114], [11.06, 66, 114], [11.40, 74, 106]], { t: 0.10, d: Z, n: 10 }); keping(P, GELAP, 90, 10.70, 20, 0.34, 0.04, Z + 0.10); keping(P, CYAN, 90, 10.70, 13, 0.09, 0.07, Z + 0.10, 1);
        garis(P, [[24, 10.96], [44, 10.72], [64, 10.80]], Z); garis(P, [[-54, 10.86], [-20, 10.70], [12, 10.80]], Z); garis(P, [[116, 10.80], [140, 10.72], [158, 10.90]], Z);
        // Emas berlekuk di bibir bawah depan, seperti pada lengan
        lis(P, EMAS, [[-38, 9.66], [-6, 9.72], [14, 10.06], [32, 9.98], [44, 9.64], [84, 9.52]], { d: Z, l: 0.16, t: 0.09 }); lis(P, EMAS, [[96, 9.52], [136, 9.64], [150, 9.96], [168, 10.02], [214, 9.68]], { d: Z, l: 0.16, t: 0.09 });
        di(3.98, 9.04, 0, () => { gelang(0.98, 0.10, 0.08, ABU, { n: 30 }); gelang(0.74, 0.05, 0.05, CYAN, { n: 26, y: -0.05, nyala: 1 }); gelang(0.50, 0.12, 0.07, GELAP, { n: 24, y: -0.03 }); }); // dudukan yang terlihat saat lengannya terangkat
        pelat(P, GELAP, [[9.02, -60, 240], [9.34, -64, 244]], { t: 0.10, n: 40, m: 1 }); for (let i = 0; i < 9; i++) keping(P, ABU, -44 + i * 34, 9.18, 15, 0.16, 0.06, 0.10); for (const [q, y] of [[30, 10.3], [150, 10.3], [-30, 10.3], [36, 11.5], [-40, 11.5]]) baut(P, q, y, Z, 0.055);
      });
      /* ---- Lengan atas: rangka mesin yang terlihat di antara bahu dan lengan bawah ---- */
      bagian(5 + k, () => {
        selang([BAHU, [3.76, 9.30, -0.04], SIKU], [0.84, 0.84, 0.74], HITAM, { n: 24, m: 4 }); const P = permukaan([[8.45, 0.84, 0.90, 4.00, -0.04], [9.0, 0.96, 1.02, 3.86, -0.04], [9.6, 0.98, 1.04, 3.68, -0.04]], 2.3);
        isian(P, 8.55, 9.5, -170, 180, 16, 3); pelat(P, JELAGA, [[8.66, 46, 134], [9.5, 40, 140]], { t: 0.16, n: 14 }); pelat(P, JELAGA, [[8.70, -42, 26], [9.4, -46, 30]], { t: 0.16, n: 10 }); pelat(P, EMAS_TUA, [[8.86, -22, 8], [9.16, -22, 8]], { t: 0.05, d: 0.16, n: 5 });
        for (const z of [0.84, -0.90]) piston([3.34, 9.60, z], [3.74, 8.40, z * 0.92], 0.13); sendi(...SIKU, 0.90, GELAP); poroskan(SIKU[0] + 0.88, SIKU[1] + 0.10, SIKU[2], 0.46);
        // Cincin pengunci: tertutup lengan bawah, menyala setelah tinjunya lepas
        di(SIKU[0] + 0.06, SIKU[1] - 0.64, SIKU[2], () => { gelang(0.72, 0.14, 0.14, PERAK, { n: 32 }); gelang(0.54, 0.06, 0.07, CYAN, { n: 28, y: -0.10, nyala: 1 }); tabung([[0.04, 0.48], [-0.12, 0.40], [-0.12, 0.02]], 24, GELAP, { rusuk: 0, sabuk: 0 }); tabung([[-0.11, 0.28], [-0.17, 0.21], [-0.17, 0.02]], 20, CYAN, { rusuk: 0, sabuk: 0, nyala: 1 }); for (let i = 0; i < 6; i++) miring('y', i * PI / 3, () => di(0, 0, 0.84, () => badan([[-0.14, 0.10, 0.08], [0.14, 0.08, 0.07]], ABU))); });
      });
      /* ---- Lengan bawah: tinju roket raksasa ---- */
      bagian(7 + k, () => {
        const P = permukaan(KULIT.lengan, 2.9); const Z = 0.22; inti({ baris: [...KULIT.lengan.slice(0, 5)] }, HITAM, 0.10);
        for (let i = 0; i < 3; i++) { const q = i / 3 * 2 * PI + 0.5; di(4.16 + Math.sin(q) * 0.46, 8.62, -0.06 + Math.cos(q) * 0.46, () => miring('x', PI, () => corong(0.33, 0.66))); }
        di(4.17, 8.28, -0.05, () => gelang(1.04, 0.12, 0.10, ABU, { n: 32 }));
        // Cangkang luar naik melindungi siku; depan dan dalam dibelah mengikuti lekuk lis emas
        pelat(P, MERAH, [[5.86, 46, 86], [6.50, 34, 87], [7.10, 44, 88], [7.80, 38, 88], [8.40, 48, 87], [8.96, 62, 84]], { t: Z + 0.05, n: 12, b: 0.06 }); pelat(P, MERAH, [[5.86, 93, 134], [6.50, 92, 146], [7.80, 92, 146], [8.40, 93, 136], [8.96, 96, 120]], { t: Z + 0.05, n: 12, b: 0.06 });
        pelat(P, MERAH, [[5.82, -46, 38], [6.50, -52, 26], [7.10, -54, 36], [7.80, -50, 30], [8.14, -40, 36]], { t: Z, n: 18, b: 0.06 }); pelat(P, MERAH, [[5.86, 142, 226], [6.60, 152, 232], [7.80, 152, 230], [8.26, 144, 222]], { t: Z, n: 18, b: 0.06 }); pelat(P, JELAGA, [[5.90, 234, 306], [6.60, 238, 302], [7.80, 236, 304], [8.10, 242, 298]], { t: Z - 0.03, n: 14, b: 0.05 });
        lis(P, EMAS, [[42, 5.92], [30, 6.50], [40, 7.10], [34, 7.80], [42, 8.28]], { d: Z + 0.02, l: 0.20, t: 0.09 }); lis(P, EMAS, [[138, 5.92], [149, 6.56], [149, 7.80], [140, 8.34]], { d: Z - 0.06, l: 0.16, t: 0.10 });
        garis(P, [[-44, 7.50], [-14, 7.34], [8, 7.56], [28, 7.52]], Z); garis(P, [[-8, 7.36], [-4, 6.46]], Z); garis(P, [[154, 7.20], [190, 7.0], [228, 7.20]], Z); garis(P, [[240, 7.0], [300, 7.0]], Z - 0.03);
        // Punggung lengan: lempeng tambahan, peluncur, dan kisi pembuang panas
        pelat(P, JELAGA, [[6.10, 58, 80], [6.60, 52, 82], [7.70, 54, 82], [8.10, 62, 80]], { t: 0.10, d: Z + 0.05, n: 8 }); pelat(P, JELAGA, [[6.10, 99, 122], [6.60, 97, 130], [7.70, 97, 128], [8.10, 100, 118]], { t: 0.10, d: Z + 0.05, n: 8 }); kisi(P, 6.84, 7.46, 60, 75, 4, Z + 0.15); kisi(P, 6.84, 7.46, 104, 119, 4, Z + 0.15);
        keping(P, GELAP, 90, 6.98, 6.5, 1.5, 0.05, 0.08); celah(P, [[90, 6.35], [90, 7.62]], 0.13, 0.07); for (const [q, y] of [[-34, 6.1], [20, 6.1], [-30, 7.8], [60, 6.3], [122, 6.3], [60, 8.3], [170, 7.9], [210, 6.2]]) baut(P, q, y, Z, 0.06);
        // Pergelangan
        di(4.42, 5.56, 0.04, () => { gelang(1.00, 0.16, 0.14, GELAP, { n: 36 }); gelang(1.10, 0.07, 0.06, EMAS, { n: 36, y: 0.14 }); gelang(0.90, 0.10, 0.07, ABU, { n: 32, y: -0.18 }); });
        // Tangan: punggung berlapis, empat jari beruas, dan ibu jari
        di(4.42, 5.40, 0.06, () => a.pada([[1.22, 0, 0], [0, 1.16, 0], [0, 0, 1.22]], [0, 0, 0], () => di(0, -0.80, 0, () => {
          const Q = permukaan([[-0.52, 0.46, 0.84], [-0.10, 0.60, 0.94], [0.44, 0.60, 0.88], [0.86, 0.50, 0.68]], 3.0); inti(Q, HITAM, 0.02, { n: 24, kotak: 3 });
          pelat(Q, MERAH, [[-0.46, 50, 130], [-0.02, 42, 138], [0.52, 46, 134], [0.76, 58, 122]], { t: 0.20, n: 12 }); pelat(Q, JELAGA, [[-0.10, 68, 112], [0.34, 70, 110]], { t: 0.06, d: 0.20, n: 6 }); pelat(Q, MERAH, [[-0.30, -40, 40], [0.30, -42, 42], [0.66, -30, 30]], { t: 0.10, n: 8 }); pelat(Q, MERAH, [[-0.40, 142, 218], [0.30, 140, 220], [0.66, 150, 210]], { t: 0.10, n: 8 }); keping(Q, CYAN, 90, 0.12, 10, 0.07, 0.03, 0.26, 1); pelat(Q, ABU, [[-0.34, 236, 304], [0.50, 240, 300]], { t: 0.07, n: 8 });
          di(-0.56, 0.06, 0, () => miring('z', PI / 2, () => { tabung([[-0.10, 0.34], [0.10, 0.32], [0.10, 0.22]], 24, ABU, { rusuk: 0, sabuk: 0 }); tabung([[0.02, 0.23], [0.08, 0.21]], 20, CYAN, { rusuk: 0, sabuk: 0, nyala: 1 }); })); // pemancar di telapak
          for (let i = 0; i < 4; i++) { const z = 0.66 - i * 0.44; di(0.14, -0.58, z, () => jari([[i === 3 ? 0.52 : 0.62, 0.18 + i * 0.03], [i === 3 ? 0.40 : 0.50, 0.92 + i * 0.05], [0.42, 1.62 + i * 0.06]], 0.225)); }
          di(-0.16, 0.10, 0.90, () => miring('y', -0.55, () => miring('x', -0.55, () => { sendi(0, 0.04, 0, 0.28, GELAP); jari([[0.62, 0.05], [0.50, 0.55], [0.36, 1.05]], 0.24); })));
        })));
      });
      /* ---- Paha: kotak bersudut tajam, ditutup rok depan dan rok samping ---- */
      bagian(9 + k, () => {
        const P = permukaan([[2.96, 0.78, 0.86, 1.80, 0.10], [3.50, 0.98, 1.06, 1.77, 0.09], [4.50, 1.14, 1.22, 1.67, 0.06], [5.30, 1.06, 1.14, 1.56, 0.03], [5.90, 0.78, 0.86, 1.49, 0]], 2.9, 0.40); rangka(P, HITAM, 0.08); const Z = 0.20;
        pelat(P, JELAGA, [[3.34, -18, 18], [3.64, -46, 48], [4.60, -48, 50], [5.24, -40, 44]], { t: Z });
        for (const q of [1, -1]) { garis(P, [[q * 45, 4.5], [q * 33, 4.0], [q * 33, 3.60]], Z); baut(P, q * 42, 3.86, Z, 0.05); }
        pelat(P, JELAGA, [[3.40, 70, 104], [3.74, 58, 120], [5.10, 58, 120]], { t: Z + 0.02 }); pelat(P, BAJA, [[3.56, 78, 100], [3.90, 70, 108], [4.20, 72, 108]], { t: 0.07, d: Z + 0.02, b: 0.03 }); pelat(P, JELAGA, [[3.42, -112, -66], [3.80, -120, -58], [5.00, -118, -56]], { t: Z - 0.04 }); garis(P, [[-112, 4.3], [-84, 4.3], [-76, 3.6]], Z - 0.04);
        pelat(P, JELAGA, [[3.50, 146, 214], [3.84, 130, 230], [5.10, 130, 230]], { t: Z }); kisi(P, 3.90, 4.50, 164, 196, 4, Z); lis(P, EMAS, [[-44, 3.60], [-18, 3.32], [18, 3.32], [46, 3.60]], { d: Z - 0.06, l: 0.11, t: 0.10 });
        // Rok depan: tameng panjang meruncing dengan lubang angin emas
        const R = permukaan([[3.96, 0.90, 1.60, 1.60, 0.05], [4.50, 1.02, 1.68, 1.58, 0.05], [5.50, 0.98, 1.58, 1.53, 0.02], [5.92, 0.86, 1.36, 1.50, 0]], 2.9, 0.34);
        pelat(R, MERAH, [[3.90, -2, 20], [4.34, -32, 40], [5.40, -34, 55], [5.86, -26, 42]], { t: 0.17, b: 0.06 }); pelat(R, MERAH, [[4.20, -6, 18], [4.50, -24, 27], [5.26, -25, 28], [5.52, -14, 26]], { t: 0.08, d: 0.17, b: 0.04 });
        ventilasi(R, [[4.50, -1, 13], [5.22, 9, 24]], 0.25); garis(R, [[-23, 4.98], [-6, 4.98], [-8, 4.44]], 0.25); baut(R, -16, 5.16, 0.25, 0.05); lis(R, EMAS, [[-31, 4.38], [9, 3.94], [38, 4.38]], { d: 0.12, l: 0.10, t: 0.09 }); pelat(R, GELAP, [[4.56, 42, 54], [5.24, 42, 54]], { t: 0.20, b: 0.03 });
        // Rok samping: sayap pinggul yang melebar ke bawah
        const K = permukaan([[3.60, 1.66, 1.10, 1.58, -0.14], [4.30, 1.64, 1.26, 1.56, -0.12], [5.50, 1.42, 1.20, 1.50, -0.06], [6.00, 1.20, 1.00, 1.48, -0.02]], 2.9, 0.34);
        pelat(K, MERAH, [[3.56, 92, 110], [4.20, 62, 121], [5.44, 60, 118], [5.94, 74, 106]], { t: 0.19, b: 0.06 }); pelat(K, JELAGA, [[3.90, 90, 110], [4.30, 72, 114], [5.00, 70, 112]], { t: 0.08, d: 0.19, b: 0.04 }); ventilasi(K, [[4.30, 82, 92], [4.94, 72, 83]], 0.27); ventilasi(K, [[4.04, 97, 107], [4.80, 90, 101]], 0.27); lis(K, EMAS, [[64, 4.22], [100, 3.60], [119, 4.22]], { d: 0.13, l: 0.10, t: 0.09 });
        const B = permukaan([[3.90, 0.90, 1.44, 1.62, -0.04], [4.60, 1.00, 1.50, 1.58, -0.03], [5.50, 0.96, 1.36, 1.53, 0], [5.96, 0.80, 1.10, 1.50, 0]], 2.9, 0.34); pelat(B, MERAH, [[3.86, 158, 184], [4.30, 128, 214], [5.44, 126, 214], [5.90, 138, 206]], { t: 0.17, b: 0.06 }); pelat(B, MERAH, [[4.16, 156, 184], [4.44, 148, 206], [5.20, 148, 206]], { t: 0.08, d: 0.17, b: 0.04 }); ventilasi(B, [[4.46, 166, 180], [5.10, 158, 172]], 0.25); lis(B, EMAS, [[131, 4.30], [170, 3.90], [212, 4.30]], { d: 0.12, l: 0.10, t: 0.09 });
        poroskan(PINGGUL[0] + 1.50, PINGGUL[1] - 0.16, -0.06, 0.32); pelat(K, GELAP, [[4.40, 126, 144], [5.40, 126, 146]], { t: 0.14, b: 0.04 });
        // Di atas lutut: rangka dan piston yang terlihat
        for (const y of [3.02, 3.20]) di(1.79, y, 0.10, () => gelang(0.84, 0.09, 0.06, y > 3.1 ? PERAK : ABU, { n: 32 })); for (const x of [-0.42, 0.42]) piston([1.74 + x, 3.50, 0.92], [1.80 + x, 2.72, 0.98], 0.11); for (const x of [-0.3, 0.3]) piston([1.76 + x, 3.60, -0.86], [1.80 + x, 2.70, -0.80], 0.12);
      });
      /* ---- Betis: pelindung lutut runcing, tulang kering panjang, dan panel samping gelap berventilasi emas. Belakangnya ditutup pod roket (rancangModul) ---- */
      bagian(11 + k, () => {
        sendi(...LUTUT, 0.84, GELAP); poroskan(LUTUT[0] + 0.86, LUTUT[1] + 0.02, LUTUT[2] - 0.10, 0.50); const P = permukaan(KULIT.betis, 2.9, 0.40); const Z = 0.20; rangka(P, HITAM, 0.10);
        for (const y of [-0.1, 0.5, 1.1, 1.7]) pelat(P, ABU, [[y, 128, 232], [y + 0.16, 128, 232]], { t: 0.02, d: -0.08, b: 0.01 }); for (const x of [-0.45, 0.45]) piston([1.94 + x, -0.3, -0.72], [1.86 + x, 2.3, -0.84], 0.12);
        // Pelindung lutut: tameng bersudut, puncaknya runcing ke atas
        const L = permukaan([[1.84, 0.50, 1.44, 1.84, 0.14], [2.36, 0.70, 1.52, 1.83, 0.14], [3.00, 0.74, 1.40, 1.81, 0.14], [3.66, 0.46, 1.12, 1.79, 0.14]], 2.7, 0.44);
        pelat(L, BAJA, [[1.86, -16, 16], [2.20, -46, 46], [2.96, -60, 60], [3.30, -44, 44], [3.72, -14, 14]], { t: 0.20, b: 0.06 }); pelat(L, MERAH, [[2.22, -12, 12], [2.46, -29, 29], [3.02, -29, 29], [3.36, -12, 12]], { t: 0.09, d: 0.20, b: 0.04 }); ventilasi(L, [[2.44, -7, 7], [3.06, -12, 12]], 0.29); lis(L, EMAS, [[-55, 2.94], [-42, 2.20], [-14, 1.88], [14, 1.88], [42, 2.20], [55, 2.94]], { d: 0.14, l: 0.10, t: 0.09 });
        // Tulang kering: bilah tengah yang panjang
        const T = permukaan([[-0.66, 0.60, 1.18, 1.98, 0.02], [0.10, 0.46, 1.18, 1.95, 0.02], [1.30, 0.58, 1.48, 1.89, 0.02], [1.98, 0.66, 1.52, 1.86, 0.06]], 2.7, 0.44);
        pelat(T, MERAH, [[-0.60, -33, 33], [-0.30, -64, 64], [0.20, -56, 56], [1.30, -62, 62], [1.74, -40, 40]], { t: 0.15, b: 0.05 }); ventilasi(T, [[0.72, -15, 15], [0.92, -26, 26], [1.64, -28, 28]], 0.15); lis(T, CYAN, [[0, 0.30], [0, 0.60]], { d: 0.15, l: 0.07, t: 0.05, nyala: 1 }); garis(T, [[-30, 0.66], [-16, 0.20], [16, 0.20], [30, 0.66]], 0.15); pelat(T, JELAGA, [[-0.44, -18, 18], [-0.06, -26, 26]], { t: 0.05, d: 0.15, b: 0.02 });
        // Cangkang samping depan, panel gelap, dan dua lubang angin bertumpuk di tiap sisi
        kembarSisi((q) => { pelat(P, MERAH, [[-0.56, q(36), q(58)], [0.00, q(30), q(66)], [1.20, q(30), q(66)], [1.90, q(33), q(62)], [2.22, q(40), q(57)]].map(urut), { t: Z, b: 0.05 }); garis(P, [[q(36), 1.5], [q(55), 1.2], [q(55), 0.1]], Z); baut(P, q(50), 1.72, Z, 0.05);
          pelat(P, GELAP, [[-0.30, q(68), q(92)], [0.20, q(69), q(100)], [1.70, q(69), q(100)], [2.20, q(66), q(90)]].map(urut), { t: Z - 0.06, b: 0.04 }); ventilasi(P, [[0.94, q(72), q(92)], [1.80, q(70), q(96)]].map(urut), Z - 0.06); ventilasi(P, [[0.02, q(72), q(88)], [0.80, q(71), q(94)]].map(urut), Z - 0.06);
          lis(P, EMAS, [[q(66.5), -0.02], [q(67), 1.20], [q(63), 1.90]], { d: Z - 0.10, l: 0.09, t: 0.10 }); });
        pelat(P, ABU, [[-0.74, -180, 0], [-0.58, -180, 0]], { t: 0.12, b: 0.03 }); pelat(P, ABU, [[-0.74, 0, 180], [-0.58, 0, 180]], { t: 0.12, b: 0.03 });
      });
      /* ---- Sepatu: baji panjang berujung emas, sol gelap bertapak, tumit tinggi, dan pelindung pergelangan yang melebar ---- */
      bagian(13 + k, () => {
        const X = 2.02; sendi(...PERGELANGAN, 0.74, GELAP); poroskan(PERGELANGAN[0] + 0.74, PERGELANGAN[1] + 0.02, PERGELANGAN[2], 0.34);
        // Sumbu y setempat menunjuk ke ujung sepatu; sudut 0 di bawah dan 180 di atas
        const maju = (isi) => di(X, 0, 0, () => miring('x', PI / 2, isi)); const baris = (b) => b.map(([f, w, bawah, atas]) => [f, w, (atas - bawah) / 2, 0, -(atas + bawah) / 2]);
        maju(() => {
          const B = permukaan(baris([[-1.46, 0.60, -2.22, -1.46], [-1.10, 0.86, -2.24, -1.28], [0.00, 1.00, -2.24, -1.16], [1.10, 1.12, -2.24, -1.40], [1.96, 0.94, -2.24, -1.72], [2.96, 0.40, -2.20, -2.04]]), 2.9, 0.30); rangka(B, GELAP, 0);
          alat.kulit([-1.46, 2.96].map((f, i) => [33, 57, 123, 147, -147, -123, -57, -33].map((s) => B.titik(s, f, i ? -0.06 : -0.10))), GELAP);
          // Tapak: balok-balok sol di tepi bawah
          for (let i = 0; i < 6; i++) { const f = -1.16 + i * 0.56; for (const q of [1, -1]) pelat(B, HITAM, [[f, ...(q > 0 ? [26, 76] : [-76, -26])], [f + 0.40, ...(q > 0 ? [26, 76] : [-76, -26])]], { t: 0.10, b: 0.03 }); }
          // Ujung sepatu: baji gelap dengan sisipan emas
          pelat(B, GELAP, [[1.44, 126, 234], [1.96, 128, 232], [2.84, 134, 226]], { t: 0.09, b: 0.05 }); pelat(B, EMAS, [[2.06, 164, 196], [2.34, 153, 207], [2.74, 150, 210]], { t: 0.07, d: 0.09, b: 0.03 }); garis(B, [[180, 2.10], [180, 2.70]], 0.16); garis(B, [[146, 1.56], [156, 1.84], [204, 1.84], [214, 1.56]], 0.09);
          // Punggung kaki: cangkang merah menurun dari pergelangan ke ujung
          const U = permukaan(baris([[-0.10, 0.84, -1.9, -0.84], [0.56, 0.92, -2.0, -0.90], [1.16, 0.96, -2.0, -1.20], [1.66, 0.84, -2.0, -1.54]]), 2.9, 0.34);
          pelat(U, MERAH, [[0.40, 126, 234], [1.16, 124, 236], [1.50, 142, 218], [1.66, 160, 200]], { t: 0.15, b: 0.05 }); pelat(U, MERAH, [[0.62, 156, 204], [1.10, 152, 208], [1.36, 168, 192]], { t: 0.08, d: 0.15, b: 0.03 }); lis(U, EMAS, [[128, 1.20], [145, 1.52], [162, 1.68], [198, 1.68], [215, 1.52], [232, 1.20]], { d: 0.10, l: 0.10, t: 0.08 }); ventilasi(U, [[0.66, 170, 190], [1.02, 168, 192]], 0.23);
          for (const q of [(v) => v, (v) => 360 - v]) { pelat(B, MERAH, [[-0.50, q(84), q(140)], [0.50, q(84), q(140)], [1.20, q(88), q(130)], [1.56, q(96), q(118)]].map(urut), { t: 0.15, b: 0.05 }); pelat(B, JELAGA, [[-0.20, q(94), q(118)], [0.70, q(94), q(118)]].map(urut), { t: 0.06, d: 0.15, b: 0.03 }); baut(B, q(106), 1.12, 0.15, 0.05); lis(B, CYAN, [[q(79), -0.40], [q(79), 1.10]], { d: 0.06, l: 0.07, t: 0.05, nyala: 1 });
            pelat(B, BAJA, [[-1.40, q(92), q(142)], [-0.62, q(84), q(140)]].map(urut), { t: 0.17, b: 0.05 }); }
        });
        // Pelindung pergelangan: lempeng depan, dan sayap besar di kedua sisi
        const G = permukaan([[-1.62, 1.08, 1.30, X, -0.02], [-1.10, 1.16, 1.32, X, -0.04], [-0.46, 1.06, 1.16, X, -0.06], [-0.10, 0.98, 1.06, X - 0.02, -0.06]], 2.9, 0.40);
        pelat(G, MERAH, [[-1.16, -20, 20], [-0.92, -36, 36], [-0.50, -40, 40], [-0.28, -30, 30]], { t: 0.15, b: 0.05 }); pelat(G, BAJA, [[-0.96, -16, 16], [-0.52, -24, 24]], { t: 0.07, d: 0.15, b: 0.03 }); lis(G, EMAS, [[-34, -0.94], [-19, -1.18], [19, -1.18], [34, -0.94]], { d: 0.10, l: 0.09, t: 0.08 });
        kembarSisi((q) => { pelat(G, MERAH, [[-1.58, q(70), q(104)], [-1.16, q(48), q(124)], [-0.56, q(46), q(122)], [-0.14, q(62), q(108)]].map(urut), { t: 0.19, b: 0.06 }); pelat(G, BAJA, [[-1.30, q(72), q(106)], [-1.02, q(62), q(114)], [-0.62, q(62), q(112)]].map(urut), { t: 0.08, d: 0.19, b: 0.04 }); ventilasi(G, [[-1.12, q(80), q(90)], [-0.72, q(84), q(96)]].map(urut), 0.27); garis(G, [[q(50), -0.84], [q(60), -0.84]], 0.19); });
        // Tumit: cangkang belakang dan dua pendorong
        pelat(G, MERAH, [[-1.50, 156, 204], [-1.10, 130, 230], [-0.60, 132, 228], [-0.34, 146, 214]], { t: 0.16, b: 0.05 }); kisi(G, -1.02, -0.66, 164, 196, 3, 0.16); for (const x of [-0.26, 0.26]) di(X + x, -1.66, -1.66, () => miring('x', 0.95, () => corong(0.19, 0.42)));
        di(X, -2.26, 0.34, () => { tabung([[0.02, 0.46], [-0.03, 0.42]], 24, CYAN, { rusuk: 0, sabuk: 0, nyala: 1 }); api(1.1); });
      });
    });
  }
  /** Menggambar sisi luar dan dalam satu tungkai: q membalik sudutnya. urut menjaga sudut awal tetap yang kecil. */
  const kembarSisi = (isi) => { isi((v) => v); isi((v) => -v); }; const urut = ([y, p, q]) => (p < q ? [y, p, q] : [y, q, p]);

  /* ---- Modul lepas: pod roket betis dan semua sirip lipat. Letaknya diatur gerakModul ---- */
  const BETIS = [1.90, 1.0, -0.78]; const CORONG = [1.95, -0.62, -1.22]; const LUBANG = 0.52; // titik tengah pod kanan
  function rancangModul(alat) {
    const { kembar, di, miring, bagian, api, corong, lempeng, badan, lonjong, permukaan, pelat, lis, garis, baut, piston, ventilasi } = perkakas(alat);
    kembar((s) => {
      const k = s > 0 ? 0 : 1;
      bagian(k, () => {
        const P = permukaan(KULIT.betis, 2.9, 0.40); const Z = 0.22; lonjong([[-0.10, 0.70, 0.54, 1.95, -0.56], [0.8, 0.90, 0.72, 1.93, -0.54], [1.7, 0.90, 0.72, 1.88, -0.50], [2.3, 0.62, 0.54, 1.84, -0.38]], HITAM, { n: 20, m: 2 });
        for (const q of [(v) => v, (v) => 360 - v]) { pelat(P, MERAH, [[-0.34, q(126), q(160)], [0.30, q(104), q(177)], [1.70, q(104), q(177)], [2.30, q(120), q(168)]].map(urut), { t: Z, b: 0.06 }); pelat(P, JELAGA, [[0.20, q(136), q(160)], [0.70, q(126), q(168)], [1.50, q(126), q(168)], [1.90, q(140), q(160)]].map(urut), { t: 0.08, d: Z, b: 0.04 }); ventilasi(P, [[0.66, q(152), q(163)], [1.50, q(149), q(164)]].map(urut), Z + 0.08); baut(P, q(134), 1.30, Z + 0.08, 0.05); garis(P, [[q(108), 1.3], [q(122), 1.0], [q(122), 0.3]], Z); }
        lis(P, EMAS, [[180, 0.0], [180, 2.10]], { d: 0.12, l: 0.13, t: 0.12 }); pelat(P, ABU, [[-0.50, 106, 254], [-0.34, 106, 254]], { t: 0.16, b: 0.03 });
        // Sayap betis di sisi luar: dua bilah bertumpuk yang menjuntai ke belakang
        const W = permukaan([[-0.70, 1.34, 1.26, 1.95, -0.34], [0.60, 1.44, 1.44, 1.92, -0.24], [1.80, 1.50, 1.50, 1.88, -0.14], [2.60, 1.30, 1.34, 1.84, -0.06]], 2.9, 0.34);
        pelat(W, MERAH, [[-0.66, 112, 122], [0.20, 100, 136], [1.70, 90, 130], [2.50, 88, 104]], { t: 0.16, b: 0.06 }); pelat(W, JELAGA, [[0.30, 108, 121], [1.00, 102, 121], [1.80, 97, 119]], { t: 0.08, d: 0.16, b: 0.04 }); ventilasi(W, [[0.56, 110, 117], [1.60, 101, 112]], 0.24); lis(W, EMAS, [[101, 0.24], [91, 1.70], [89, 2.44]], { d: 0.10, l: 0.09, t: 0.08 }); for (const y of [0.9, 1.7]) piston([2.86, y, -0.50], [3.36, y, -0.62], 0.09);
        for (const x of [-LUBANG, LUBANG]) di(CORONG[0] + x, CORONG[1], CORONG[2], () => miring('x', 0.42, () => corong(0.48, 1.20)));
      });
    });
    const sirip = (l, t) => { lempeng([[0, -0.10], [l * 0.55, t * 0.35], [l, t * 0.80], [l * 1.02, t * 1.12], [0.10, t * 0.86], [0, t * 0.80]], 0.05, MERAH); lempeng([[l * 0.70, t * 0.50], [l * 1.0, t * 0.78], [l * 1.04, t * 1.14], [l * 0.74, t * 1.05]], 0.065, EMAS); di(0.02, 0.05, 0, () => badan([[-0.16, 0.09, 0.09], [0.30, 0.09, 0.09]], ABU)); };
    for (let i = 2; i < 6; i++) bagian(i, () => sirip(1.15, 1.30)); for (let i = 6; i < 12; i++) bagian(i, () => sirip(1.25, 1.45));
    for (const i of [12, 13]) bagian(i, () => { for (let j = 0; j < 3; j++) { const q = j / 3 * 2 * PI + 0.5; di(Math.sin(q) * 0.46, 0, Math.cos(q) * 0.46, () => api(0.66)); } });
    for (const i of [14, 15]) bagian(i, () => { for (const x of [-LUBANG, LUBANG]) di(x, 0, 0, () => api(0.90)); });
  }
  rancang.zirah = rancangModul.zirah = true; // bahannya memakai cat berlapis dan logam terpakai (kapal3d.js)

  /* Sikap. Sudut ke depan dan ke luar bernilai positif. Urutan:
     0 badan [condong, miring, putar], 3 pinggang [condong, miring, putar], 6 kepala [putar, angguk, miring],
     9 lengan kanan [depan, luar, siku, putar], 13 lengan kiri [sama], 17 bahu [kanan, kiri] terangkat,
     19 kaki kanan [depan, lutut, luar, telapak], 23 kaki kiri [sama], 27 tinggi, 28 dada mengembang */
  const N = 29;
  const sikap = ({ b = [0, 0, 0], p = [0, 0, 0], k = [0, 0, 0], R = [0.10, 0.12, 0.42, 0.10], L = R, h = [0, 0], r = [0.05, 0.12, 0.10, 0.06], l = r, t = 0, d = 0 }) => [...b, ...p, ...k, ...R, ...L, ...h, ...r, ...l, t, d];
  const SIKAP = {
    siaga: sikap({ b: [0.02, 0, 0], p: [0.04, 0, 0], k: [0, 0.02, 0], R: [0.12, 0.20, 0.36, 0.20], r: [0.06, 0.15, 0.13, 0.07], l: [-0.06, 0.13, 0.13, 0.12] }),
    kokoh: sikap({ p: [0.10, 0, 0], k: [0, 0.10, 0], R: [0.28, 0.42, 1.15, 0.5], h: [0.25, 0.25], r: [0.14, 0.24, 0.20, 0.10], t: -0.14, d: 0.5 }), // berdiri lebar, kepalan siap
    otot: sikap({ p: [-0.04, 0, 0.10], k: [-0.10, 0.04, 0], R: [0.35, 1.42, 1.75, -1.3], L: [0.30, 1.30, 1.75, -1.3], h: [0.7, 0.7], r: [0.12, 0.20, 0.22, 0.08], t: -0.10, d: 1 }), // memamerkan kekuatan
    antar: sikap({ b: [0.02, 0, 0.12], p: [0.05, 0, 0.30], k: [0.20, 0.02, 0], R: [1.05, 0.72, 0.30, 0.2], L: [-0.10, 0.34, 1.05, 0.3], h: [0.35, 0], r: [0.22, 0.28, 0.14, 0.06], l: [-0.20, 0.14, 0.16, 0.16], t: -0.12, d: 0.4 }), // tangan terulur
    cekam: sikap({ b: [0.06, 0.05, 0.20], p: [0.12, 0, 0.34], k: [0.12, 0.06, 0], R: [1.35, 0.62, 0.55, 0.4], L: [0.75, 0.10, 1.15, 0], h: [0.4, 0.1], r: [0.30, 0.42, 0.16, 0.10], l: [-0.28, 0.24, 0.18, 0.18], t: -0.24, d: 0.3 }), // menahan tepi kartu
    reaktor: sikap({ b: [-0.04, 0, 0], p: [-0.16, 0, 0], k: [0, -0.16, 0], R: [-0.10, 0.95, 0.75, 0.2], h: [0.3, 0.3], r: [0.18, 0.30, 0.22, 0.10], t: -0.18, d: 1.6 }),
    seru: sikap({ b: [0, -0.05, 0.10], p: [-0.06, -0.06, 0.18], k: [0.10, -0.22, 0], R: [2.55, 0.32, 0.45, 0], L: [0.05, 0.40, 1.30, 0.6], h: [0.9, 0.1], r: [0.10, 0.12, 0.16, 0.06], l: [-0.08, 0.16, 0.18, 0.14], t: -0.05, d: 0.9 }), // kepalan ke langit
    jongkok: sikap({ b: [0.30, 0, 0], p: [0.28, 0, 0], k: [0, -0.35, 0], R: [-0.35, 0.40, 0.75, 0.3], r: [1.02, 1.45, 0.20, 0.42], t: -1.55 }),
    tangkap: sikap({ b: [0.05, 0, 0], p: [0.04, 0, 0.30], k: [0.40, -0.12, 0], R: [1.45, 0.75, 0.55, 0.2], L: [0.10, 0.35, 1.20, 0.4], h: [0.6, 0], r: [0.40, 0.62, 0.18, 0.20], l: [0.10, 0.40, 0.18, 0.20], t: -0.42, d: 0.4 }),
    hantam: sikap({ b: [0.10, 0, 0], p: [0.16, 0, 0], k: [0, 0.22, 0], R: [0.12, 0.05, 1.50, 1.80], h: [0.5, 0.5], r: [0.46, 0.76, 0.20, 0.28], t: -0.55, d: 1.2 }), // kedua kepalan beradu di depan reaktor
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
  const NAMA = { semua: 'Standby', login: 'Power', portfolio: 'Offering', kartu: 'Grip', catatan: 'Full reactor', favorit: 'Rally' };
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
    const badan = rangkai(awal, pindah(0, q[27] * 1.44 - PUSAT, 0), poros([0, PINGGUL[1], 0], RY(q[2]), RZ(-q[1]), RX(q[0]))); const taruh = (no, m) => { T.set(m, no * 16); return m; };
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
      const pod = betis[k] || ambil(11 + k); taruh(k, pod); const lengan = ambil(7 + k); const x = (v) => v * s; const di = (p) => [p[0] * s, p[1], p[2]]; const putar = (q) => RY(s > 0 ? q : PI - q);
      const lipat = (induk, p, q, u, besar) => rangkai(induk, pindah(...p), putar(q), RZ((1 - u) * 1.35), skala(Math.max(0.001, besar * Math.min(1, 0.25 + u) * (u > 0.02 ? 1 : 0))));
      taruh(2 + k, lipat(pod, di([3.50, 1.1, -0.80]), 0.35, siripKaki, 1.3)); taruh(4 + k, lipat(pod, di([1.92, 1.1, -1.62]), PI / 2, siripKaki, 1.3));
      [[1.56, 0, 0], [0, 1.62, -PI / 2], [0, -1.62, PI / 2]].forEach(([dx, dz, q], i) => taruh(6 + i * 2 + k, lipat(lengan, di([4.34 + dx, 7.0, dz]), q, sirip[k], 1.1)));
      taruh(12 + k, rangkai(lengan, pindah(...di([4.16, 8.66, -0.06])), RX(PI), skala(api[k] * 1.12))); taruh(14 + k, rangkai(pod, pindah(x(CORONG[0]), CORONG[1], CORONG[2]), RX(0.42), skala(apiKaki[k])));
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
  const KEPALAN = [4.30, 3.95, 0.1];
  return { KEPALAN, rancang, rancangModul, SIKAP, UNTUK, NAMA, N, gerak, gerakModul, antaraM, hadapkan, PANGKAL, napas, cermin, pegas, TINGGI, PUSAT };
})();
