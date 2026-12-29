/* Menghitung cahaya celah kapal dengan ray tracing, lalu menyimpannya ke web/cahaya.js.
   Jalankan ulang setiap kali bentuk kapal di web/kapal3d.js berubah: node alat/panggang-cahaya.js
   Tiap titik memancarkan sinar ke segala arah; makin banyak yang terhalang, makin gelap. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const WEB = path.join(__dirname, '..', 'web');
const SINAR = 80;

function ambilModel() {
  const s = fs.readFileSync(path.join(WEB, 'kapal3d.js'), 'utf8');
  const awal = s.indexOf('  const MERAH'); const akhir = s.indexOf('  /* ---- Penggambar');
  if (awal < 0 || akhir < 0) throw new Error('Bagian model tidak ditemukan di kapal3d.js');
  return new Function(`${s.slice(awal, akhir)}; return { bidang: buatModel().bidang, DATA };`)();
}

function panggang({ bidang: b, DATA }) {
  const n = b.length / DATA / 3; // jumlah segitiga
  const S = new Float64Array(n * 9); const bagian = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const v = [0, 1, 2].map((k) => b.subarray((i * 3 + k) * DATA, (i * 3 + k) * DATA + 3));
    for (let k = 0; k < 3; k++) { S[i * 9 + k] = v[0][k]; S[i * 9 + 3 + k] = v[1][k] - v[0][k]; S[i * 9 + 6 + k] = v[2][k] - v[0][k]; }
    bagian[i] = b[i * 3 * DATA + 10] * 8 + b[i * 3 * DATA + 11];
  }
  // Pohon kotak pembatas
  const urut = Int32Array.from({ length: n }, (_, i) => i); const simpul = [];
  const batas = (i, k) => { const a = S[i * 9 + k]; const x = a + S[i * 9 + 3 + k]; const y = a + S[i * 9 + 6 + k]; return [Math.min(a, x, y), Math.max(a, x, y)]; };
  (function bangun(a, z) {
    const kotak = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = a; i < z; i++) for (let k = 0; k < 3; k++) { const [m, x] = batas(urut[i], k); if (m < kotak[k]) kotak[k] = m; if (x > kotak[k + 3]) kotak[k + 3] = x; }
    const no = simpul.push({ kotak, a, z, kanan: 0 }) - 1;
    if (z - a > 6) {
      const l = [0, 1, 2].map((k) => kotak[k + 3] - kotak[k]); const s = l.indexOf(Math.max(...l));
      urut.subarray(a, z).sort((x, y) => (batas(x, s)[0] + batas(x, s)[1]) - (batas(y, s)[0] + batas(y, s)[1]));
      const t = (a + z) >> 1;
      bangun(a, t); simpul[no].kanan = simpul.length; bangun(t, z);
    }
    return no;
  })(0, n);
  const tumpuk = new Int32Array(64);
  // Jarak ke penghalang terdekat: dari bagian yang sama, dan dari bagian lain
  function lacak(o, d, sendiri, hasil) {
    let ds = 3.5; let dl = 6; let puncak = 0; tumpuk[puncak++] = 0;
    while (puncak) {
      const no = tumpuk[--puncak]; const s = simpul[no]; const q = s.kotak;
      let t0 = 0; let t1 = Math.max(ds, dl);
      for (let k = 0; k < 3; k++) { const i = 1 / d[k]; let a = (q[k] - o[k]) * i; let c = (q[k + 3] - o[k]) * i; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; }
      if (t0 > t1) continue;
      if (s.kanan) { tumpuk[puncak++] = s.kanan; tumpuk[puncak++] = no + 1; continue; }
      for (let i = s.a; i < s.z; i++) {
        const j = urut[i] * 9;
        const [e1x, e1y, e1z, e2x, e2y, e2z] = [S[j + 3], S[j + 4], S[j + 5], S[j + 6], S[j + 7], S[j + 8]];
        const px = d[1] * e2z - d[2] * e2y; const py = d[2] * e2x - d[0] * e2z; const pz = d[0] * e2y - d[1] * e2x;
        const det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const tx = o[0] - S[j]; const ty = o[1] - S[j + 1]; const tz = o[2] - S[j + 2];
        const u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y; const qy = tz * e1x - tx * e1z; const qz = tx * e1y - ty * e1x;
        const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t < 1e-4) continue;
        if (bagian[urut[i]] === sendiri) { if (t < ds) ds = t; } else if (t < dl) dl = t;
      }
    }
    hasil[0] = ds / 3.5; hasil[1] = dl / 6;
  }
  const sebar = (n) => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.5) / n); const a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
  const arah = sebar(SINAR); const sedikit = sebar(14);
  const hasil = [0, 0];
  function terbuka(titik, m, no, sinar) {
    const a = Math.abs(m[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let x = [a[1] * m[2] - a[2] * m[1], a[2] * m[0] - a[0] * m[2], a[0] * m[1] - a[1] * m[0]]; const l = Math.hypot(...x); x = x.map((v) => v / l);
    const y = [m[1] * x[2] - m[2] * x[1], m[2] * x[0] - m[0] * x[2], m[0] * x[1] - m[1] * x[0]];
    const o = titik.map((v, k) => v + m[k] * 0.012);
    let sendiri = 0; let lain = 0;
    for (const s of sinar) { lacak(o, [0, 1, 2].map((k) => x[k] * s[0] + y[k] * s[1] + m[k] * s[2]), no, hasil); sendiri += Math.sqrt(hasil[0]); lain += Math.sqrt(hasil[1]); }
    return [sendiri / sinar.length, lain / sinar.length];
  }
  // Empat modul sama persis, jadi cukup modul pertama dan inti
  const jumlah = b.length / DATA; const pakai = [];
  for (let i = 0; i < jumlah; i++) if (b[i * DATA + 11] === 0 || b[i * DATA + 10] < 2) pakai.push(i);
  // Sinar dipancarkan dari bidang aslinya, lalu dirata-rata dengan bidang tetangga yang arahnya menyatu
  const keluar = Buffer.alloc(pakai.length); const ingat = new Map(); const kunci = new Array(pakai.length); const sama = new Map();
  pakai.forEach((i, ke) => {
    const s = Math.floor(i / 3); const j = i * DATA; const q = s * 9;
    let m = [S[q + 4] * S[q + 8] - S[q + 5] * S[q + 7], S[q + 5] * S[q + 6] - S[q + 3] * S[q + 8], S[q + 3] * S[q + 7] - S[q + 4] * S[q + 6]];
    const luas = Math.hypot(...m); if (luas < 1e-9) m = [b[j + 3], b[j + 4], b[j + 5]]; else m = m.map((v) => v / luas);
    const titik = [b[j], b[j + 1], b[j + 2]];
    kunci[ke] = [...titik, b[j + 3], b[j + 4], b[j + 5]].map((v) => Math.round(v * 200)).join();
    const no = b[j + 10] * 8 + b[j + 11];
    const satu = [...titik, ...m].map((v) => Math.round(v * 200)).join();
    let nilai = sama.get(satu);
    if (!nilai) {
      const geser = titik.map((v, k) => v + ((3 * S[q + k] + S[q + 3 + k] + S[q + 6 + k]) / 3 - v) * 0.06);
      // Arah bidang tidak selalu ke luar, jadi pakai sisi yang lebih terbuka
      const balik = m.map((v) => -v); const nilaiSisi = (x) => { const [p, l] = terbuka(geser, x, no, sedikit); return p * l; };
      nilai = terbuka(geser, nilaiSisi(m) > nilaiSisi(balik) ? m : balik, no, arah);
      sama.set(satu, nilai);
    }
    const isi = ingat.get(kunci[ke]) || [0, 0, 0]; isi[0] += nilai[0]; isi[1] += nilai[1]; isi[2]++; ingat.set(kunci[ke], isi);
  });
  kunci.forEach((k, ke) => { const [p, l, n] = ingat.get(k); keluar[ke] = (Math.round(p / n * 15) << 4) | Math.round(l / n * 15); });
  return keluar;
}

if (require.main === module) {
  const mulai = Date.now();
  const model = ambilModel(); const data = panggang(model);
  fs.writeFileSync(path.join(WEB, 'cahaya.js'), `/* Dibuat oleh alat/panggang-cahaya.js. Jangan diubah dengan tangan.\n   Satu byte per titik: 4 bit terbukanya dari bagian sendiri, 4 bit dari bagian lain. */\n'use strict';\nconst CAHAYA_KAPAL = { titik: ${model.bidang.length / model.DATA}, data: '${data.toString('base64')}' };\n`);
  console.log(`${data.length} titik, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
module.exports = { ambilModel };
