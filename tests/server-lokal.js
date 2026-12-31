/* Mencoba VERONICA di komputer sendiri tanpa Google: node tests/server-lokal.js
   Ini lingkungan devel; production-nya situs di GitHub Pages dengan data di Google Sheets. Keduanya terpisah.
   Data disimpan di data-lokal.json (tidak ikut git). Untuk mulai dari kosong: hentikan server, lalu hapus berkas itu.
   Code.gs yang berubah langsung dipakai tanpa menjalankan ulang. Pendaftaran selalu terbuka. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { AKAR, buatServer, sumberApp } = require('./tiruan');

const PORT = Number(process.env.PORT) || 8123;
const URL_API = `http://localhost:${PORT}/exec`;
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

const KODE = path.join(AKAR, 'gas/Code.gs');
// Skrip uji yang memuat berkas ini memakai data kosong di memori, supaya data devel tidak tersentuh
const DATA = require.main === module ? process.env.DATA_LOKAL || path.join(AKAR, 'data-lokal.json') : '';

/** Server baru dari Code.gs, diisi data yang tersimpan. setup() melengkapi sheet dan kolom yang belum ada. */
function nyalakan(simpanan) {
  const s = buatServer();
  s.gas.setup();
  if (simpanan) {
    for (const [nama, { sel, format, maks }] of Object.entries(simpanan.sheets)) {
      if (s.sheets.has(nama)) Object.assign(s.sheets.get(nama), { sel: sel.map((b) => (b || []).map((v) => v ?? '')), format: format.map((b) => b || []), maks });
    }
    for (const [k, v] of Object.entries(simpanan.prop)) s.prop.set(k, v);
    s.gas.setup();
  }
  s.gas.bukaPendaftaran();
  return s;
}
const potret = () => JSON.stringify({
  sheets: Object.fromEntries([...server.sheets].map(([nama, { sel, format, maks }]) => [nama, { sel, format, maks }])),
  prop: Object.fromEntries(server.prop),
});
const umurKode = () => fs.statSync(KODE).mtimeMs;

// Berkas yang rusak menghentikan server, bukan ditimpa dengan data kosong
let server = nyalakan(DATA && fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, 'utf8')) : null);
let kode = umurKode();
let tersimpan = '';

function muatUlangKode() {
  const kini = umurKode();
  if (kini === kode) return;
  kode = kini;
  try {
    const baru = nyalakan(JSON.parse(potret()));
    for (const [k, v] of server.cache) baru.cache.set(k, v); // yang sedang masuk tetap masuk
    server = baru;
    console.log('Code.gs berubah, sudah dipakai.');
  } catch (err) {
    console.error('Code.gs yang baru gagal dimuat, yang lama masih dipakai:', err.message);
  }
}
function simpan() {
  if (!DATA) return;
  const isi = potret();
  if (isi === tersimpan) return;
  fs.writeFileSync(`${DATA}.baru`, isi);
  fs.renameSync(`${DATA}.baru`, DATA); // diganti sekaligus, supaya tidak pernah setengah tertulis
  tersimpan = isi;
}

http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'POST' && req.url === '/exec') {
    let isi = '';
    req.setEncoding('utf8');
    req.on('data', (d) => { isi += d; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*'); // seperti ContentService
      muatUlangKode();
      res.end(server.kirimMentah(isi));
      // Akun pertama langsung menjadi admin, supaya semua fitur bisa dicoba di komputer sendiri
      if (!process.env.TANPA_ADMIN && isi.includes('"daftar"') && !server.prop.has('ADMIN')) try { server.gas.memo_ = {}; server.gas.tetapkanAdmin(); } catch { /* belum ada akun */ }
      simpan();
      while (server.galat.length) console.error(server.galat.shift());
    });
    return;
  }
  if (req.url === '/exec') {
    res.setHeader('Content-Type', 'application/json');
    res.end(server.gas.doGet().getContent());
    return;
  }
  const nama = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!fs.readdirSync(path.join(AKAR, 'web')).includes(nama)) { res.writeHead(404).end(); return; }
  let isi = fs.readFileSync(path.join(AKAR, 'web', nama));
  if (nama === 'app.js') {
    // Hanya di sini: izinkan dibuka di dalam bingkai, supaya bisa dilihat lewat simulator HP.
    // web/app.js yang dipublikasikan tetap menolak bingkai.
    const PENJAGA = 'window.top !== window.self';
    isi = sumberApp(URL_API);
    if (!isi.includes(PENJAGA)) throw new Error('Pemeriksaan bingkai tidak ditemukan di app.js');
    isi = isi.replace(PENJAGA, 'false');
  }
  if (nama === 'index.html') isi = String(isi).replace('connect-src ', `connect-src ${URL_API} `).replace(/(Version [\d.]+)(?=<)/, DATA ? '$1 devel' : '$1');
  res.setHeader('Content-Type', JENIS[path.extname(nama)] || 'application/octet-stream');
  res.end(isi);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`VERONICA lokal: http://localhost:${PORT}`);
  if (DATA) console.log(`Data devel: ${DATA}`);
});
