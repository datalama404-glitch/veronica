'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AKAR } = require('./tiruan');
const { periksa } = require('./siap-rilis');

const baca = (f) => fs.readFileSync(path.join(AKAR, 'web', f), 'utf8');
const URL_CONTOH = 'https://script.google.com/macros/s/AKfycb_x-1/exec';
const bahan = () => ({
  html: baca('index.html'), css: baca('style.css'), berkasGit: ['gas/Code.gs', 'gas/Config.contoh.gs'],
  js: baca('app.js').replace(/^const API_URL = .*$/m, `const API_URL = '${URL_CONTOH}';`) + baca('bahasa.js') + baca('muat.js') + baca('cahaya.js') + baca('robot.js') + baca('kapal3d.js') + baca('galeri.js') + baca('gama.js') + baca('fusi.js') + baca('beranda.js') + baca('cangkang.js') + baca('konten.js') + baca('sistem.js') + baca('suara.js'),
});

test('file web saat ini lolos kalau API_URL sudah diisi', () => {
  assert.deepEqual(periksa(bahan()), []);
});

test('pelanggaran terdeteksi', () => {
  const cek = (ubah, pola) => {
    const b = bahan();
    ubah(b);
    assert.match(periksa(b).join('\n'), pola);
  };
  cek((b) => { b.js = b.js.replace(URL_CONTOH, 'GANTI_DENGAN_URL_EXEC'); }, /API_URL/);
  cek((b) => { b.js = b.js.replace('/exec', '/dev'); }, /API_URL/);
  cek((b) => { b.js = b.js.replace('window.top !== window.self', 'false'); }, /bingkai/);
  cek((b) => { b.js += 'x.innerHTML = y;'; }, /XSS/);
  cek((b) => { b.html = b.html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"); }, /CSP/);
  cek((b) => { b.html += '<p onclick="x()">'; }, /inline/);
  cek((b) => { b.html += '<script src="https://cdn.contoh/x.js"></script>'; }, /situs lain/);
  cek((b) => { b.html += '<a href="https://contoh.id">x</a>'; }, /noopener/);
  cek((b) => { b.berkasGit.push('gas/Config.gs'); }, /rahasia/);
});
