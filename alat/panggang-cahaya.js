/* Menghitung cahaya celah kapal dengan ray tracing, lalu menyimpannya ke web/cahaya.js.
   Jalankan ulang setiap kali bentuk di web/kapal3d.js atau web/robot.js berubah: node alat/panggang-cahaya.js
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
  const r = fs.readFileSync(path.join(WEB, 'robot.js'), 'utf8') + fs.readFileSync(path.join(WEB, 'gama.js'), 'utf8').replace("'use strict';", '');
  // Veronica dulu, tujuh robot lain, pilot, badan kapsul menu, kapsul jadul, lalu GAMA
  return new Function(`${r}; ${s.slice(awal, akhir)}; // Bagian yang bergerak dihitung pada letak diamnya
    return [...ROBOT.RANCANGAN, ROBOT.pilot, ROBOT.KAPSUL[0], ROBOT.jadul, GAMA.rancang].map((f, i) => {
      const bidang = buatModel(f).bidang; const T = new Float32Array(256); for (let k = 0; k < 16; k++) T.set(ROBOT.SATU, k * 16);
      if (i === ROBOT.RANCANGAN.length) ROBOT.gerakPilot(T, ROBOT.SIKAP.berdiri); else if (i === ROBOT.RANCANGAN.length + 2) ROBOT.gerakJadul(T, 0, { buka: 0.5, listrik: 0 }); else if (i === ROBOT.RANCANGAN.length + 3) GAMA.gerak(T, GAMA.SIKAP.siaga); else if (i > ROBOT.RANCANGAN.length) ROBOT.gerakKapsul(T, 0, 0, 0, 0); else ROBOT.GERAK[i]?.(T, 0, 0, 0, [, ROBOT.PANGGANG_RAMPART, ROBOT.PANGGANG_BASTION, , ROBOT.PANGGANG_TITAN, ROBOT.PANGGANG_VIPER][i]);
      for (let j = 0; j < bidang.length; j += DATA) if (bidang[j + 11] > 28.5) {
        const [p, n] = ROBOT.lenturkan(T, bidang[j + 11], [...bidang.subarray(j, j + 3)], [...bidang.subarray(j + 3, j + 6)]); bidang.set([...p, ...n], j);
      } else if (bidang[j + 11] > 4.5) for (const [q, w] of [[0, 1], [3, 0]]) {
        const m = (bidang[j + 11] - 5) * 16; const [x, y, z] = bidang.subarray(j + q, j + q + 3);
        for (let k = 0; k < 3; k++) bidang[j + q + k] = T[m + k] * x + T[m + 4 + k] * y + T[m + 8 + k] * z + T[m + 12 + k] * w;
      }
      return { bidang, DATA };
    }).map((m, i, semua) => {
      if (i < semua.length - 1) return m; // GAMA: modul lepasnya disambung di belakang tubuhnya, pada letak terpasang dengan sirip terbuka
      const b = buatModel(GAMA.rancangModul).bidang; const T = new Float32Array(256); const M = new Float32Array(256); GAMA.gerak(T, GAMA.SIKAP.siaga); GAMA.gerakModul(M, T, { sirip: [1, 1], siripKaki: 1 });
      for (let j = 0; j < b.length; j += DATA) { const k = (b[j + 11] - 5) * 16; for (const [q, w] of [[0, 1], [3, 0]]) { const [x, y, z] = b.subarray(j + q, j + q + 3); for (let c = 0; c < 3; c++) b[j + q + c] = M[k + c] * x + M[k + 4 + c] * y + M[k + 8 + c] * z + M[k + 12 + c] * w; } b[j + 11] += 16; }
      const h = new Float32Array(m.bidang.length + b.length); h.set(m.bidang); h.set(b, m.bidang.length); return { bidang: h, DATA };
    });`)();
}

/** sebagian: [ke, dari] menghitung sepotong titiknya saja; tanpa itu, semuanya. mentah: nilai yang sudah dihitung semua potongan */
function panggang({ bidang: b, DATA }, sebagian = null, mentah = null) {
  const n = b.length / DATA / 3; // jumlah segitiga
  const S = new Float64Array(n * 9); const bagian = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const v = [0, 1, 2].map((k) => b.subarray((i * 3 + k) * DATA, (i * 3 + k) * DATA + 3));
    for (let k = 0; k < 3; k++) { S[i * 9 + k] = v[0][k]; S[i * 9 + 3 + k] = v[1][k] - v[0][k]; S[i * 9 + 6 + k] = v[2][k] - v[0][k]; }
    bagian[i] = b[i * 3 * DATA + 10] * 8 + b[i * 3 * DATA + 11];
  }
  // Pohon kotak pembatas
  const tunggal = bagian.every((x) => x === bagian[0]); // robot tanpa ruas bergerak: tidak ada "bagian lain"
  const JARAK = tunggal ? 2.4 : 3.5;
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
  const tumpuk = new Int32Array(64); const K = new Float64Array(simpul.length * 6); const awalS = new Int32Array(simpul.length); const akhirS = new Int32Array(simpul.length); const kananS = new Int32Array(simpul.length);
  simpul.forEach((s, i) => { K.set(s.kotak, i * 6); awalS[i] = s.a; akhirS[i] = s.z; kananS[i] = s.kanan; });
  // Segitiga disusun menurut pohon, supaya berdekatan di memori
  const U = new Float64Array(n * 9); const bagianU = new Int32Array(n);
  const tipis = Uint8Array.from(urut, (asal) => { const [bahan, , no] = b.subarray(asal * 3 * DATA + 9, asal * 3 * DATA + 12); return Math.abs(bahan - 0.3) < 0.01 || (bahan === 0.25 && no > 22.5) ? 1 : 0; }); // GAMA: baut, garis sambungan, dan sirip lipat tidak menggelapkan pelat di bawahnya
  urut.forEach((asal, i) => { U.set(S.subarray(asal * 9, asal * 9 + 9), i * 9); bagianU[i] = bagian[asal]; });
  // Jarak ke penghalang terdekat: dari bagian yang sama, dan dari bagian lain
  function lacak(ox, oy, oz, dx, dy, dz, sendiri, hasil) {
    let ds = JARAK; let dl = tunggal ? 0 : 6; let puncak = 1; tumpuk[0] = 0;
    const ix = 1 / (dx || 1e-12); const iy = 1 / (dy || 1e-12); const iz = 1 / (dz || 1e-12);
    while (puncak) {
      const no = tumpuk[--puncak]; const k = no * 6; const jauh = ds > dl ? ds : dl;
      const x0 = (K[k] - ox) * ix; const x1 = (K[k + 3] - ox) * ix; const y0 = (K[k + 1] - oy) * iy; const y1 = (K[k + 4] - oy) * iy; const z0 = (K[k + 2] - oz) * iz; const z1 = (K[k + 5] - oz) * iz;
      const t0 = Math.max(0, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)); const t1 = Math.min(jauh, Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
      if (t0 > t1) continue;
      if (kananS[no]) { tumpuk[puncak++] = kananS[no]; tumpuk[puncak++] = no + 1; continue; }
      for (let i = awalS[no]; i < akhirS[no]; i++) {
        if (tipis[i]) continue;
        const j = i * 9;
        const e1x = U[j + 3]; const e1y = U[j + 4]; const e1z = U[j + 5]; const e2x = U[j + 6]; const e2y = U[j + 7]; const e2z = U[j + 8];
        const px = dy * e2z - dz * e2y; const py = dz * e2x - dx * e2z; const pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz; if (det < 1e-12 && det > -1e-12) continue;
        const f = 1 / det; const tx = ox - U[j]; const ty = oy - U[j + 1]; const tz = oz - U[j + 2];
        const u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y; const qy = tz * e1x - tx * e1z; const qz = tx * e1y - ty * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * f; if (t < 1e-4) continue;
        if (bagianU[i] === sendiri) { if (t < ds) ds = t; } else if (t < dl) dl = t;
      }
    }
    hasil[0] = ds / JARAK; hasil[1] = tunggal ? 1 : dl / 6;
  }
  const sebar = (n) => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.5) / n); const a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
  const arah = sebar(tunggal ? 40 : SINAR); const sedikit = sebar(tunggal ? 8 : 14);
  const hasil = [0, 0];
  function terbuka(titik, m, no, sinar) {
    const a = Math.abs(m[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let x = [a[1] * m[2] - a[2] * m[1], a[2] * m[0] - a[0] * m[2], a[0] * m[1] - a[1] * m[0]]; const l = Math.hypot(...x); x = x.map((v) => v / l);
    const y = [m[1] * x[2] - m[2] * x[1], m[2] * x[0] - m[0] * x[2], m[0] * x[1] - m[1] * x[0]];
    const o = titik.map((v, k) => v + m[k] * 0.012);
    let sendiri = 0; let lain = 0;
    for (const s of sinar) { lacak(o[0], o[1], o[2], x[0] * s[0] + y[0] * s[1] + m[0] * s[2], x[1] * s[0] + y[1] * s[1] + m[1] * s[2], x[2] * s[0] + y[2] * s[1] + m[2] * s[2], no, hasil); sendiri += Math.sqrt(hasil[0]); lain += Math.sqrt(hasil[1]); }
    return [sendiri / sinar.length, lain / sinar.length];
  }
  // Empat modul sama persis, jadi cukup modul pertama dan inti
  const jumlah = b.length / DATA; const pakai = [];
  for (let i = 0; i < jumlah; i++) if (b[i * DATA + 11] === 0 || b[i * DATA + 10] < 2) pakai.push(i);
  // Sinar dipancarkan dari bidang aslinya, lalu dirata-rata dengan bidang tetangga yang arahnya menyatu
  const keluar = Buffer.alloc(pakai.length); const ingat = new Map(); const kunci = new Array(pakai.length); const sama = new Map();
  const hitungan = new Map(); let urutUnik = 0;
  pakai.forEach((i, ke) => {
    const s = Math.floor(i / 3); const j = i * DATA; const q = s * 9;
    let m = [S[q + 4] * S[q + 8] - S[q + 5] * S[q + 7], S[q + 5] * S[q + 6] - S[q + 3] * S[q + 8], S[q + 3] * S[q + 7] - S[q + 4] * S[q + 6]];
    const luas = Math.hypot(...m); if (luas < 1e-9) m = [b[j + 3], b[j + 4], b[j + 5]]; else m = m.map((v) => v / luas);
    const titik = [b[j], b[j + 1], b[j + 2]];
    kunci[ke] = [...titik, b[j + 3], b[j + 4], b[j + 5]].map((v) => Math.round(v * 200)).join();
    const no = b[j + 10] * 8 + b[j + 11];
    const satu = [...titik, ...m].map((v) => Math.round(v * 200)).join();
    let nilai = sama.get(satu);
    if (!nilai && mentah) { nilai = mentah.get(satu); sama.set(satu, nilai); }
    if (!nilai && sebagian && urutUnik++ % sebagian[1] !== sebagian[0]) { nilai = [0, 0]; sama.set(satu, nilai); }
    if (!nilai) {
      const geser = titik.map((v, k) => v + ((3 * S[q + k] + S[q + 3 + k] + S[q + 6 + k]) / 3 - v) * 0.06);
      // Arah bidang tidak selalu ke luar, jadi pakai sisi yang lebih terbuka
      const balik = m.map((v) => -v); const nilaiSisi = (x) => { const [p, l] = terbuka(geser, x, no, sedikit); return p * l; };
      nilai = terbuka(geser, nilaiSisi(m) > nilaiSisi(balik) ? m : balik, no, arah);
      sama.set(satu, nilai); hitungan.set(satu, nilai);
    }
    const isi = ingat.get(kunci[ke]) || [0, 0, 0]; isi[0] += nilai[0]; isi[1] += nilai[1]; isi[2]++; ingat.set(kunci[ke], isi);
  });
  if (sebagian) return hitungan;
  kunci.forEach((k, ke) => { const [p, l, n] = ingat.get(k); keluar[ke] = (Math.round(p / n * 15) << 4) | Math.round(l / n * 15); });
  return keluar;
}

/** PNG abu-abu 8 bit, lebar 512. */
function simpanPng(berkas, isi) {
  const zlib = require('node:zlib'); const L = 512; const t = Math.ceil(isi.length / L); const mentah = Buffer.alloc(t * (L + 1));
  for (let y = 0; y < t; y++) isi.copy(mentah, y * (L + 1) + 1, y * L, Math.min(isi.length, (y + 1) * L));
  const potong = (nama, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length); b.write(nama, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const kepala = Buffer.alloc(13); kepala.writeUInt32BE(L); kepala.writeUInt32BE(t, 4); kepala[8] = 8;
  fs.writeFileSync(berkas, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), potong('IHDR', kepala), potong('IDAT', zlib.deflateSync(mentah, { level: 9 })), potong('IEND', Buffer.alloc(0))]));
}

// Tiap robot dihitung di proses sendiri, supaya cepat
module.exports = { ambilModel, panggang };
const { isMainThread, Worker, workerData, parentPort } = require('node:worker_threads');
if (!isMainThread) parentPort.postMessage(panggang(ambilModel()[workerData[0]], workerData.slice(1)));
else if (require.main === module) (async () => {
  const mulai = Date.now(); const model = ambilModel(); const hasil = []; let giliran = 0;
  // `node alat/panggang-cahaya.js 4 9` hanya menghitung robot 4 dan 9; sisanya diambil dari berkas lama kalau jumlah titiknya sama
  const minta = process.argv.slice(2).map(Number); const berkas = path.join(WEB, 'cahaya.js');
  const lama = minta.length && fs.existsSync(berkas) ? new Function(`${fs.readFileSync(berkas, 'utf8')}; return CAHAYA_KAPAL;`)() : [];
  const urutan = model.map((_, i) => i).sort((a, b) => model[b].bidang.length - model[a].bidang.length); // yang berat dulu
  // Tiap robot dipecah menjadi beberapa potong supaya semua inti prosesor terpakai
  const POTONG = 6; const antre = []; const kumpul = new Map();
  const kerja = async () => {
    while (giliran < antre.length) {
      const [i, ke] = antre[giliran++];
      const isi = await new Promise((ya, tidak) => new Worker(__filename, { workerData: [i, ke, POTONG] }).once('message', ya).once('error', tidak));
      const k = kumpul.get(i) || { peta: new Map(), n: 0 }; for (const [a, v] of isi) k.peta.set(a, v); k.n++; kumpul.set(i, k); if (k.n < POTONG) continue;
      hasil[i] = panggang(model[i], null, k.peta).toString('base64'); kumpul.delete(i);
      console.log(`robot ${i + 1}: ${model[i].bidang.length / model[i].DATA / 3} segitiga`);
    }
  };
  for (const i of urutan) {
    if (minta.length && !minta.includes(i + 1) && (i === model.length - 1 || lama[i])) { if (i === model.length - 1) continue; }
    if (minta.length && !minta.includes(i + 1) && lama[i]?.titik === model[i].bidang.length / model[i].DATA) { hasil[i] = lama[i].data; continue; }
    for (let ke = 0; ke < POTONG; ke++) antre.push([i, ke]);
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(kerja));
  // GAMA disimpan sebagai gambar PNG abu-abu: satu piksel per titik, diunduh hanya saat dipanggil
  const gama = model.length - 1; if (!minta.length || minta.includes(gama + 1)) simpanPng(path.join(WEB, 'cahaya-gama.png'), Buffer.from(hasil[gama], 'base64')); hasil.length = gama;
  const baris = hasil.map((data, i) => `  { titik: ${model[i].bidang.length / model[i].DATA}, data: '${data}' },`);
  fs.writeFileSync(berkas, `/* Dibuat oleh alat/panggang-cahaya.js. Jangan diubah dengan tangan.\n   Satu byte per titik: 4 bit terbukanya dari bagian sendiri, 4 bit dari bagian lain. Urutannya sama dengan robot.js. */\n'use strict';\nconst CAHAYA_KAPAL = [\n${baris.join('\n')}\n];\n`);
  console.log(`selesai dalam ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
})();
