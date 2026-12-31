/* Pemeriksaan terakhir sebelum publikasi: node tests/siap-rilis.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const AKAR = path.join(__dirname, '..');
const baca = (f) => fs.readFileSync(path.join(AKAR, f), 'utf8');

function periksa({ html, js, css, berkasGit }) {
  const salah = [];
  const url = /^const API_URL = '(.*)';$/m.exec(js)?.[1] ?? '';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
    salah.push('API_URL di web/app.js belum berisi URL Web App yang berakhiran /exec.');
  }
  if (!js.includes('window.top !== window.self')) salah.push('Pencegahan bingkai hilang dari web/app.js.');
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(js)) {
    salah.push('web/app.js memakai fungsi yang rawan XSS.');
  }

  const csp = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ?? '';
  for (const wajib of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "base-uri 'none'", "form-action 'none'",
    "require-trusted-types-for 'script'", 'connect-src https://script.google.com https://script.googleusercontent.com']) {
    if (!csp.split(/;\s*/).includes(wajib)) salah.push(`CSP kehilangan: ${wajib}`);
  }
  if (/<script(?![^>]*\ssrc=)|<style|\sstyle=|\son\w+=/i.test(html)) salah.push('index.html memuat script atau style inline.');
  // Tautan <a> boleh ke situs lain, asalkan tidak membocorkan alamat asal
  if ((html.match(/<a\b[^>]*href="(https?:)?\/\/[^>]*>/gi) || []).some((a) => !/rel="noopener noreferrer"/.test(a))) salah.push('Tautan keluar tanpa rel="noopener noreferrer".');
  if (/<(?!a\b)[^>]*\s(src|href)="(https?:)?\/\//i.test(html) || /url\(\s*['"]?(https?:)?\/\//i.test(css)) {
    salah.push('Ada file yang diambil dari situs lain.');
  }
  for (const f of berkasGit) if (/(^|\/)Config\.gs$/i.test(f)) salah.push(`${f} berisi rahasia dan tidak boleh ada di git.`);
  return salah;
}

if (require.main === module) {
  let berkasGit = [];
  try {
    berkasGit = execFileSync('git', ['ls-files'], { cwd: AKAR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n');
  } catch { /* belum menjadi repo git */ }
  const salah = periksa({ html: baca('web/index.html'), js: baca('web/app.js') + baca('web/bahasa.js') + baca('web/muat.js') + baca('web/cahaya.js') + baca('web/robot.js') + baca('web/kapal3d.js') + baca('web/galeri.js') + baca('web/gama.js') + baca('web/fusi.js') + baca('web/beranda.js') + baca('web/cangkang.js') + baca('web/konten.js') + baca('web/sistem.js') + baca('web/suara.js'), css: baca('web/style.css'), berkasGit });
  for (const s of salah) console.error(`BELUM SIAP: ${s}`);
  if (!salah.length) console.log('Siap dipublikasikan.');
  process.exitCode = salah.length ? 1 : 0;
}

module.exports = { periksa };
