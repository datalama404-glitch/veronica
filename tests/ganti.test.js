'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buatServer } = require('./tiruan');

const b64 = (n, isi) => Buffer.alloc(n, isi).toString('base64');
const LAMA = b64(32, 7);
const BARU = b64(32, 8);
const SALT = b64(16, 250);
const SALT2 = b64(16, 251);
const paket = (n) => ({ iv: b64(12, n), data: b64(60, n) });

function siap() {
  const s = buatServer();
  s.gas.setup();
  s.gas.bukaPendaftaran();
  const token = {};
  for (const u of ['budi', 'ani']) {
    s.panggil('daftar', [u, SALT, 600000, LAMA]);
    token[u] = s.panggil('login', [u, LAMA]).data.token;
  }
  // Item kedua user berselang-seling, dan satu item budi sudah dihapus.
  const id = [];
  for (const [u, n] of [['budi', 1], ['ani', 2], ['budi', 3], ['ani', 4], ['budi', 5]]) {
    id.push(s.panggil('simpanItem', [paket(n)], token[u]).data.id);
  }
  s.panggil('hapusItem', [id[2]], token.budi);
  const isi = (u) => s.panggil('daftarItem', [], token[u]).data;
  const ulang = () => isi('budi').map((i, k) => ({ id: i.id, ivLama: i.iv, ...paket(100 + k) }));
  return { s, token, id, isi, ulang };
}

test('ganti master: item baru, login baru, sesi lama mati, user lain utuh', () => {
  const { s, token, isi, ulang } = siap();
  const token2 = s.panggil('login', ['budi', LAMA]).data.token;
  const ani = isi('ani');
  const kirim = ulang();
  const r = s.panggil('gantiMaster', [SALT2, 600000, LAMA, BARU, kirim], token.budi);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.panggil('daftarItem', [], token.budi).kode, 'SESI');
  assert.equal(s.panggil('daftarItem', [], token2).kode, 'SESI');
  const kini = s.panggil('daftarItem', [], r.data.token).data;
  assert.deepEqual(kini.map(({ id, iv, data }) => ({ id, iv, data })), kirim.map(({ id, iv, data }) => ({ id, iv, data })));
  assert.deepEqual(isi('ani'), ani);
  assert.equal(s.baris('ITEM')[2].data, paket(3).data, 'item terhapus tidak disentuh');
  assert.equal(s.panggil('prelogin', ['budi']).data.salt, SALT2);
  assert.equal(s.panggil('login', ['budi', LAMA]).ok, false);
  assert.equal(s.panggil('login', ['budi', BARU]).ok, true);
  assert.deepEqual(s.galat, []);
});

test('ganti master ditolak: password lama salah, item kurang, item berubah, data rusak', () => {
  const { s, token, id, ulang } = siap();
  const sebelum = JSON.stringify([s.baris('ITEM'), s.baris('USERS')]);
  const coba = (lama, items) => s.panggil('gantiMaster', [SALT2, 600000, lama, BARU, items], token.budi).error;
  const penuh = ulang();
  assert.match(coba(BARU, penuh), /saat ini salah/);
  assert.match(coba(LAMA, penuh.slice(1)), /berubah di perangkat lain/);
  assert.match(coba(LAMA, [penuh[0], penuh[0]]), /berubah di perangkat lain/);
  assert.match(coba(LAMA, [penuh[0], { ...penuh[1], ivLama: b64(12, 99) }]), /berubah di perangkat lain/);
  assert.match(coba(LAMA, [penuh[0], { ...penuh[1], id: id[1] }]), /berubah di perangkat lain/);
  assert.match(coba(LAMA, [penuh[0], { ...penuh[1], data: '' }]), /tidak valid/);
  assert.match(coba(LAMA, null), /tidak valid/);
  assert.equal(JSON.stringify([s.baris('ITEM'), s.baris('USERS')]), sebelum);
  for (let i = 0; i < 5; i++) coba(BARU, penuh);
  assert.match(coba(LAMA, penuh), /Terlalu banyak/);
});

test('ganti master: kegagalan di tengah mengembalikan isi lama', () => {
  const { s, token, ulang } = siap();
  const kirim = ulang();
  const sebelum = JSON.stringify([s.baris('ITEM'), s.baris('USERS')]);
  const users = s.sheets.get('USERS');
  const asli = users.getRange;
  let gagal = true;
  users.getRange = function (...a) {
    if (gagal && a[0] > 1 && a[3] > 1) { gagal = false; throw new Error('Sheets putus'); }
    return asli.apply(this, a);
  };
  assert.match(s.panggil('gantiMaster', [SALT2, 600000, LAMA, BARU, kirim], token.budi).error, /kesalahan di server/);
  users.getRange = asli;
  assert.equal(gagal, false);
  assert.equal(JSON.stringify([s.baris('ITEM'), s.baris('USERS')]), sebelum);
  assert.equal(s.panggil('daftarItem', [], token.budi).ok, true);
});

test('simpanan yang menunggu lock ditolak kalau master password keburu diganti', () => {
  const { s, token } = siap();
  const ambil = s.gas.LockService.getScriptLock;
  s.gas.LockService.getScriptLock = () => {
    s.sheets.get('USERS').getRange(2, 5).setValue('hash-lain');
    return ambil();
  };
  const n = s.baris('ITEM').length;
  assert.equal(s.panggil('simpanItem', [paket(9)], token.budi).kode, 'SESI');
  assert.equal(s.baris('ITEM').length, n);
});

test('ganti master pada brankas kosong', () => {
  const s = buatServer();
  s.gas.setup();
  s.gas.bukaPendaftaran();
  s.panggil('daftar', ['budi', SALT, 600000, LAMA]);
  const t = s.panggil('login', ['budi', LAMA]).data.token;
  assert.equal(s.panggil('gantiMaster', [SALT2, 600000, LAMA, BARU, []], t).ok, true);
  assert.equal(s.panggil('login', ['budi', BARU]).ok, true);
});

test('impor banyak item sekaligus, semua atau tidak sama sekali', () => {
  const { s, token, isi } = siap();
  s.sheets.get('ITEM').maks = 10;
  assert.deepEqual(s.panggil('imporItem', [Array.from({ length: 30 }, (_, i) => paket(i))], token.budi).data, { jumlah: 30 });
  assert.equal(isi('budi').length, 32);
  assert.equal(isi('ani').length, 2);
  for (const a of [[], null, 'x', [paket(1), { iv: 'x' }]]) assert.match(s.panggil('imporItem', [a], token.budi).error, /tidak valid/);
  s.gas.ITEM_MAKS_ = 33;
  assert.match(s.panggil('imporItem', [[paket(1), paket(2)]], token.budi).error, /penuh/);
  assert.equal(isi('budi').length, 32);
});

test('log hanya milik sendiri, terbaru di atas, maksimal 50', () => {
  const { s, token } = siap();
  s.panggil('catatEkspor', [], token.budi);
  const log = s.panggil('daftarLog', [], token.budi).data;
  assert.deepEqual(log.map((l) => l.aksi), ['ekspor', 'hapus', 'tambah', 'tambah', 'tambah', 'login', 'daftar']);
  assert.ok(!('user_id' in log[0]));
  for (let i = 0; i < 60; i++) s.panggil('catatEkspor', [], token.budi);
  assert.equal(s.panggil('daftarLog', [], token.budi).data.length, 50);
  for (const fn of ['imporItem', 'gantiMaster', 'catatEkspor', 'daftarLog']) assert.equal(s.panggil(fn, []).ok, false);
});
