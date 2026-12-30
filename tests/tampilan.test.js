'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('./tiruan').muatApp();

test('generator: panjang tepat, semua jenis muncul, hanya karakter yang dipilih', () => {
  const semua = Object.keys(app.HURUF);
  for (let i = 0; i < 300; i++) {
    const p = app.buatPassword(8, semua);
    assert.equal(p.length, 8);
    for (const j of semua) assert.ok([...p].some((c) => app.HURUF[j].includes(c)), `${p} tanpa ${j}`);
  }
  assert.match(app.buatPassword(64, ['angka']), /^[2-9]{64}$/);
  assert.notEqual(app.buatPassword(20, semua), app.buatPassword(20, semua));
  assert.throws(() => app.buatPassword(20, []), /minimal satu/);
});

test('generator: sebaran karakter merata', () => {
  const hitung = {};
  for (const c of Array.from({ length: 500 }, () => app.buatPassword(64, ['angka'])).join('')) hitung[c] = (hitung[c] || 0) + 1;
  for (const n of Object.values(hitung)) assert.ok(Math.abs(n - 4000) < 400, JSON.stringify(hitung));
});

test('kekuatan password', () => {
  assert.equal(app.kekuatan('').skor, 0);
  for (const p of ['12345678', 'password', 'Rahasia123456', 'aaaaaaaaaaaaaaaa', 'Admin2026']) assert.equal(app.kekuatan(p).skor, 1, p);
  assert.ok(app.kekuatan('kuda baterai staples benar').skor >= 3);
  for (let i = 0; i < 50; i++) assert.equal(app.kekuatan(app.buatPassword(20, Object.keys(app.HURUF))).skor, 4);
});

test('item Wi-Fi dari versi 1.0 menjadi Login tanpa kehilangan isi', () => {
  const isi = app.rapikan({ judul: 'Poli', jenis: 'wifi', username: 'POLI-5G', password: 'rahasia', catatan: 'lantai 2', favorit: true });
  assert.equal(JSON.stringify(isi), JSON.stringify({ judul: 'Poli', jenis: 'login', username: 'POLI-5G', password: 'rahasia', url: '', catatan: 'lantai 2', favorit: true }));
  assert.equal(app.rapikan({ judul: 'Web', jenis: 'portfolio' }).jenis, 'portfolio');
});

test('pencarian dan filter', () => {
  const it = (judul, x = {}) => ({ id: judul, isi: { judul, jenis: 'login', username: '', password: 'zebra', url: '', catatan: '', favorit: false, ...x } });
  const d = [it('SIMRS', { username: 'budi' }), it('Web Klinik', { jenis: 'portfolio' }), it('Email', { favorit: true, url: 'mail.contoh.id' })];
  const cari = (o) => app.saringItem(d, o).map((i) => i.id);
  assert.deepEqual(cari({}), ['Email', 'SIMRS', 'Web Klinik']);
  assert.deepEqual(cari({ cari: 'BUDI sim' }), ['SIMRS']);
  assert.deepEqual(cari({ cari: 'contoh' }), ['Email']);
  assert.deepEqual(cari({ cari: 'zebra' }), [], 'password tidak ikut dicari');
  assert.deepEqual(cari({ jenis: 'portfolio' }), ['Web Klinik']);
  assert.deepEqual(cari({ favorit: true }), ['Email']);
});

test('tautan hanya http dan https', () => {
  assert.equal(app.urlAman('contoh.id/a'), 'https://contoh.id/a');
  assert.equal(app.urlAman('http://contoh.id'), 'http://contoh.id/');
  assert.equal(app.urlAman('192.168.1.5:8090/x'), 'http://192.168.1.5:8090/x');
  assert.equal(app.urlAman('localhost:8123'), 'http://localhost:8123/');
  for (const u of ['', '  ', 'javascript:alert(1)', 'javascript://x%0aalert(1)', 'data:text/html,x', 'file:///c:/x']) {
    const h = app.urlAman(u);
    assert.ok(h === null || /^https?:/.test(h), `${u} -> ${h}`);
  }
});

test('kunci otomatis: diam 5 menit, atau tab tersembunyi selama batas', () => {
  const M = 60000;
  const sisa = (kini, sembunyiSejak = null) => app.sisaBuka({ kini, aktifTerakhir: 0, sembunyiSejak, batasSembunyi: 2 * M });
  assert.equal(sisa(4 * M), M);
  assert.equal(sisa(5 * M), 0);
  assert.equal(sisa(2 * M, M), M);
  assert.equal(sisa(3 * M, M), 0);
  assert.ok(sisa(5 * M, 4 * M) <= 0);
});

test('portfolio: data tambahan terbaca, item lain tidak berubah bentuk', () => {
  const p = app.rapikan({ judul: 'Antrean', jenis: 'portfolio', tahun: '2026', teknologi: 'Laravel', robot: '3', gambar: 'QUJD' });
  assert.deepEqual([p.tahun, p.teknologi, p.robot, p.gambar], ['2026', 'Laravel', '3', 'QUJD']);
  assert.equal('gambar' in app.rapikan({ judul: 'Email', gambar: 5 }), false);
  const d = [{ id: 'a', isi: p }, { id: 'b', isi: app.rapikan({ judul: 'Email', jenis: 'login' }) }];
  assert.deepEqual(app.saringItem(d, { jenis: 'login' }).map((i) => i.id), ['a', 'b'], 'Assignments memuat keduanya');
  assert.deepEqual(app.saringItem(d, { jenis: 'portfolio' }).map((i) => i.id), ['a']);
  assert.deepEqual(app.saringItem(d, { cari: 'laravel' }).map((i) => i.id), ['a']);
});

test('portfolio publik: hanya item Portfolio, tanpa bidang rahasia', () => {
  const isi = [
    app.rapikan({ judul: 'Antrean', jenis: 'portfolio', password: 'bocor-1', url: 'contoh.id', tahun: '2026', robot: '2' }),
    app.rapikan({ judul: 'Email kantor', jenis: 'login', username: 'budi', password: 'bocor-2' }),
    app.rapikan({ judul: 'Catatan pribadi', jenis: 'catatan', catatan: 'bocor-3' }),
  ];
  const berkas = app.berkasPublik(isi);
  assert.doesNotMatch(berkas, /bocor|password"|Email kantor|budi/);
  const hasil = new Function(`${berkas}; return PORTFOLIO_PUBLIK;`)();
  assert.deepEqual(JSON.parse(JSON.stringify(hasil)), [{ judul: 'Antrean', url: 'contoh.id', tahun: '2026', robot: '2' }]);
});
