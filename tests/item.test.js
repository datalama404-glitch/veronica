'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buatServer } = require('./tiruan');

const KUNCI = Buffer.alloc(32, 7).toString('base64');
const SALT = Buffer.alloc(16, 250).toString('base64');
const IV = Buffer.alloc(12, 251).toString('base64'); // diawali "+"
const DATA = Buffer.alloc(60, 251).toString('base64');
const DATA2 = Buffer.alloc(61, 9).toString('base64');

function siap() {
  const s = buatServer();
  s.gas.setup();
  s.gas.bukaPendaftaran();
  const token = {};
  for (const u of ['budi', 'ani']) {
    s.panggil('daftar', [u, SALT, 600000, KUNCI]);
    token[u] = s.panggil('login', [u, KUNCI]).data.token;
  }
  return { s, ...token };
}

test('tambah, baca, ubah, hapus; hanya milik sendiri', () => {
  const { s, budi, ani } = siap();
  const { id, dibuat } = s.panggil('simpanItem', [{ iv: IV, data: DATA }], budi).data;
  assert.deepEqual(s.panggil('daftarItem', [], budi).data, [{ id, iv: IV, data: DATA, dibuat, diubah: dibuat }]);
  assert.deepEqual(s.panggil('daftarItem', [], ani).data, []);
  assert.match(s.panggil('simpanItem', [{ id, iv: IV, data: DATA2 }], ani).error, /tidak ditemukan/);
  assert.match(s.panggil('hapusItem', [id], ani).error, /tidak ditemukan/);

  s.maju(61);
  const ubah = s.panggil('simpanItem', [{ id, iv: IV, data: DATA2 }], budi).data;
  assert.equal(ubah.dibuat, dibuat);
  assert.notEqual(ubah.diubah, dibuat);
  assert.equal(s.panggil('daftarItem', [], budi).data[0].data, DATA2);

  assert.equal(s.panggil('hapusItem', [id], budi).ok, true);
  assert.deepEqual(s.panggil('daftarItem', [], budi).data, []);
  assert.match(s.panggil('hapusItem', [id], budi).error, /tidak ditemukan/);
  assert.match(s.panggil('simpanItem', [{ id, iv: IV, data: DATA }], budi).error, /tidak ditemukan/);
  assert.equal(s.baris('ITEM').length, 1, 'baris tetap ada (soft delete)');
  assert.deepEqual(s.baris('LOG').slice(-3).map((l) => [l.aksi, l.info]), [['tambah', id], ['ubah', id], ['hapus', id]]);
  assert.deepEqual(s.galat, []);
});

test('tanpa sesi ditolak dengan kode SESI', () => {
  const { s, budi } = siap();
  s.maju(30 * 60 + 1);
  for (const fn of ['daftarItem', 'simpanItem', 'hapusItem']) {
    assert.equal(s.panggil(fn, [], budi).kode, 'SESI');
    assert.equal(s.panggil(fn, []).kode, 'SESI');
  }
});

test('data tidak valid, terlalu besar, dan brankas penuh ditolak', () => {
  const { s, budi } = siap();
  for (const a of [undefined, null, 'x', {}, { iv: IV }, { iv: 'x', data: DATA }, { iv: IV, data: '=A1' }, { iv: IV, data: DATA + 'A' }]) {
    assert.match(s.panggil('simpanItem', [a], budi).error, /tidak valid/);
  }
  assert.match(s.panggil('simpanItem', [{ iv: IV, data: 'A'.repeat(45004) }], budi).error, /terlalu besar/);
  assert.match(s.panggil('hapusItem', [], budi).error, /tidak ditemukan/);
  s.gas.ITEM_MAKS_ = 1;
  assert.equal(s.panggil('simpanItem', [{ iv: IV, data: DATA }], budi).ok, true);
  assert.match(s.panggil('simpanItem', [{ iv: IV, data: DATA }], budi).error, /penuh/);
  assert.deepEqual(s.galat, []);
});
