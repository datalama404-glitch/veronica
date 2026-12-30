/* Mencoba VERONICA di komputer sendiri tanpa Google: node tests/server-lokal.js
   Data hanya di memori dan hilang saat dihentikan. Pendaftaran selalu terbuka. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { AKAR, buatServer, sumberApp } = require('./tiruan');

const PORT = Number(process.env.PORT) || 8123;
const URL_API = `http://localhost:${PORT}/exec`;
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

const server = buatServer();
server.gas.setup();
server.gas.bukaPendaftaran();

http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'POST' && req.url === '/exec') {
    let isi = '';
    req.setEncoding('utf8');
    req.on('data', (d) => { isi += d; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*'); // seperti ContentService
      res.end(server.kirimMentah(isi));
      // Akun pertama langsung menjadi admin, supaya semua fitur bisa dicoba di komputer sendiri
      if (!process.env.TANPA_ADMIN && isi.includes('"daftar"') && !server.prop.has('ADMIN')) try { server.gas.memo_ = {}; server.gas.tetapkanAdmin(); } catch { /* belum ada akun */ }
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
  if (nama === 'index.html') isi = String(isi).replace('connect-src ', `connect-src ${URL_API} `);
  res.setHeader('Content-Type', JENIS[path.extname(nama)] || 'application/octet-stream');
  res.end(isi);
}).listen(PORT, '127.0.0.1', () => console.log(`VERONICA lokal: http://localhost:${PORT}`));
