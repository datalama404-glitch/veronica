/* Memeriksa Web App yang sudah di-deploy: node tests/cek-online.js [URL /exec]
   Tanpa URL, dipakai API_URL di web/app.js. Tidak menulis apa pun ke spreadsheet. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const url = process.argv[2] || /^const API_URL = '(.*)';$/m.exec(fs.readFileSync(path.join(__dirname, '../web/app.js'), 'utf8'))[1];
if (!/^(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec|http:\/\/localhost:\d+\/exec)$/.test(url)) {
  console.error('URL harus berupa alamat Web App yang berakhiran /exec. Isi API_URL di web/app.js atau tulis URL-nya di perintah.');
  process.exit(1);
}

async function minta(opsi) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000), ...opsi });
  const teks = await r.text();
  try {
    return { json: JSON.parse(teks), cors: r.headers.get('access-control-allow-origin') };
  } catch {
    throw new Error(`jawabannya bukan JSON (HTTP ${r.status}, dari ${new URL(r.url).host}). Periksa "Who has access: Anyone" dan versi deployment.`);
  }
}
const panggil = (fn, args = []) => minta({
  method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: 'https://contoh.github.io' }, body: JSON.stringify({ fn, args }),
});
const pastikan = (syarat, pesan) => { if (!syarat) throw new Error(pesan); };

const langkah = {
  'Web App aktif': async () => pastikan((await minta()).json.data === 'VERONICA aktif', 'jawaban tidak dikenal'),
  'Config dan sheet terbaca': async () => {
    const { json, cors } = await panggil('prelogin', ['cek-online']);
    pastikan(json.ok && /^[\w+/]{22}==$/.test(json.data.salt) && json.data.iterasi >= 600000,
      `${json.error || 'jawaban tidak dikenal'} Pastikan Config.gs terisi dan setup() sudah dijalankan.`);
    pastikan(cors, 'browser akan memblokir jawabannya (header CORS tidak ada)');
  },
  'Kode server versi terbaru': async () => pastikan((await panggil('daftarLog')).json.kode === 'SESI', 'deploy ulang Code.gs sebagai versi baru'),
  'Fungsi internal tertutup': async () => {
    for (const fn of ['setup', 'bukaPendaftaran', 'baca_']) {
      pastikan((await panggil(fn)).json.error === 'Permintaan tidak valid.', `${fn} bisa dipanggil dari luar`);
    }
  },
};

(async () => {
  let gagal = 0;
  for (const [nama, kerja] of Object.entries(langkah)) {
    try {
      const mulai = Date.now();
      await kerja();
      console.log(`OK     ${nama} (${((Date.now() - mulai) / 1000).toFixed(1)} detik)`);
    } catch (err) {
      gagal++;
      console.log(`GAGAL  ${nama}: ${err.message}`);
    }
  }
  process.exitCode = gagal ? 1 : 0;
})();
