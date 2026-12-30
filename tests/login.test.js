'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buatServer, muatApp } = require('./tiruan');

const app = muatApp();
const MASTER = 'kuda baterai staples benar';
const KUNCI = Buffer.alloc(32, 7).toString('base64');
const KUNCI_SALAH = Buffer.alloc(32, 8).toString('base64');
const SALT = Buffer.alloc(16, 250).toString('base64'); // diawali "+", uji format teks

function siap({ buka = true, user = 'budi' } = {}) {
  const s = buatServer();
  s.gas.setup();
  if (buka) s.gas.bukaPendaftaran();
  if (buka && user) assert.equal(s.panggil('daftar', [user, SALT, 600000, KUNCI]).ok, true);
  return s;
}

test('alur browser penuh: daftar, keluar, masuk; tidak ada rahasia yang terkirim atau tersimpan', async () => {
  const s = siap({ user: null });
  const terkirim = [];
  globalThis.fetch = async (_url, opsi) => {
    assert.match(opsi.headers['Content-Type'], /^text\/plain/);
    terkirim.push(opsi.body);
    return new Response(s.kirimMentah(opsi.body));
  };
  const a = await app.daftarkan('budi', MASTER);
  assert.match(a.token, /^[0-9a-f]{64}$/);
  const paket = await app.enkripsi(a.kunciEnkripsi, { judul: 'Server' });
  await app.kirim('logout', [], a.token);
  await assert.rejects(app.kirim('logout', [], a.token), /Sesi berakhir/);

  const b = await app.masuk('Budi', MASTER);
  assert.notEqual(b.token, a.token);
  assert.deepEqual(await app.dekripsi(b.kunciEnkripsi, paket), { judul: 'Server' });
  await assert.rejects(app.masuk('budi', MASTER + 'x'), /Username atau master password salah/);

  const isiSheet = JSON.stringify([...s.sheets.values()].map((x) => x.sel));
  const kunciLogin = JSON.parse(terkirim[0]).args[3];
  assert.ok(!terkirim.join().includes(MASTER));
  assert.ok(!isiSheet.includes(MASTER));
  assert.ok(!isiSheet.includes(kunciLogin), 'kunciLogin mentah tidak boleh tersimpan');
  assert.ok(![...s.cache.keys()].join().includes(b.token), 'token mentah tidak boleh tersimpan');
  assert.deepEqual(s.baris('LOG').map((l) => l.aksi), ['daftar', 'login', 'logout', 'login', 'gagal']);
  assert.ok(s.baris('USERS')[0].login_terakhir);
  assert.deepEqual(s.galat, []);
});

test('5 kali gagal mengunci 15 menit, termasuk untuk password benar', () => {
  const s = siap();
  for (let i = 0; i < 5; i++) {
    assert.match(s.panggil('login', ['budi', KUNCI_SALAH]).error, /salah/);
    s.maju(60);
  }
  assert.match(s.panggil('login', ['budi', KUNCI]).error, /Coba lagi dalam 10 menit/);
  assert.match(s.panggil('login', [' BUDI ', KUNCI]).error, /Terlalu banyak/);
  s.maju(10 * 60 + 1);
  assert.equal(s.panggil('login', ['budi', KUNCI]).ok, true);
});

test('login berhasil mengembalikan hitungan ke nol, dan user lain tidak ikut terkunci', () => {
  const s = siap();
  s.panggil('daftar', ['ani', SALT, 600000, KUNCI]);
  for (let i = 0; i < 4; i++) s.panggil('login', ['budi', KUNCI_SALAH]);
  assert.equal(s.panggil('login', ['budi', KUNCI]).ok, true);
  for (let i = 0; i < 5; i++) assert.match(s.panggil('login', ['budi', KUNCI_SALAH]).error, /salah/);
  assert.match(s.panggil('login', ['budi', KUNCI]).error, /Terlalu banyak/);
  assert.equal(s.panggil('login', ['ani', KUNCI]).ok, true);
});

test('username tak terdaftar tidak bisa dibedakan dari yang terdaftar', () => {
  const s = siap();
  const p = s.panggil('prelogin', ['hantu']);
  assert.deepEqual(s.panggil('prelogin', ['hantu']), p);
  assert.notEqual(s.panggil('prelogin', ['hantu2']).data.salt, p.data.salt);
  assert.equal(Buffer.from(p.data.salt, 'base64').length, 16);
  const asli = s.panggil('prelogin', ['budi']);
  assert.deepEqual(asli.data, { salt: SALT, iterasi: 600000 });
  for (let i = 0; i < 6; i++) {
    assert.equal(s.panggil('login', ['hantu', KUNCI_SALAH]).error, s.panggil('login', ['budi', KUNCI_SALAH]).error);
  }
  assert.ok(!JSON.stringify(s.sheets.get('LOG').sel).includes('hantu'));
});

test('pendaftaran: tertutup secara bawaan, menolak duplikat dan masukan tidak valid', () => {
  const s = siap({ buka: false });
  assert.match(s.panggil('daftar', ['budi', SALT, 600000, KUNCI]).error, /ditutup/);
  s.gas.bukaPendaftaran();
  assert.equal(s.panggil('daftar', ['budi', SALT, 600000, KUNCI]).ok, true);
  assert.match(s.panggil('daftar', ['BUDI', SALT, 600000, KUNCI]).error, /sudah dipakai/);
  for (const args of [
    ['=A1', SALT, 600000, KUNCI], ['ab', SALT, 600000, KUNCI], [{}, SALT, 600000, KUNCI],
    ['ani', 'pendek', 600000, KUNCI], ['ani', SALT, 1000, KUNCI], ['ani', SALT, '600000', KUNCI],
    ['ani', SALT, 600000, 'x'], [],
  ]) assert.equal(s.panggil('daftar', args).ok, false);
  s.gas.tutupPendaftaran();
  assert.match(s.panggil('daftar', ['ani', SALT, 600000, KUNCI]).error, /ditutup/);
  assert.equal(s.baris('USERS').length, 1);
  assert.deepEqual(s.galat, []);
});

test('hanya fungsi whitelist yang bisa dipanggil', () => {
  const s = siap();
  for (const fn of ['setup', 'bukaPendaftaran', 'login_', 'baca_', 'doPost', 'constructor', '__proto__', 'toString', '', null, 5]) {
    assert.deepEqual(s.panggil(fn), { ok: false, error: 'Permintaan tidak valid.' });
  }
  for (const teks of ['', 'bukan json', 'null', '[]', '{"fn":"login"}']) {
    assert.equal(JSON.parse(s.kirimMentah(teks)).ok, false);
  }
  assert.deepEqual(s.galat, []);
});

test('sesi habis setelah 30 menit, dan langsung mati kalau akun dinonaktifkan', () => {
  const s = siap();
  const masuk = () => s.panggil('login', ['budi', KUNCI]);
  const t1 = masuk().data.token;
  s.maju(30 * 60 + 1);
  assert.match(s.panggil('logout', [], t1).error, /Sesi berakhir/);
  const t2 = masuk().data.token;
  s.sheets.get('USERS').getRange(2, 8).setValue('0');
  assert.match(s.panggil('logout', [], t2).error, /Sesi berakhir/);
  assert.match(masuk().error, /dinonaktifkan/);
});

test('setup aman diulang dan menolak PEPPER yang berubah atau kosong', () => {
  const s = siap();
  s.gas.setup();
  assert.equal(s.baris('USERS').length, 1);
  assert.equal(s.prop.get('DAFTAR_DIBUKA'), 'ya');
  s.gas.PEPPER = 'pepper-lain-'.repeat(4);
  assert.throws(() => s.gas.setup(), /berbeda/);
  assert.throws(() => buatServer({ pepper: 'ISI_TEKS_ACAK_PANJANG' }).gas.setup(), /belum diisi/);
});

test('kesalahan internal tidak bocor, lock selalu dilepas, server sibuk dilaporkan', () => {
  const s = siap();
  s.sheets.delete('LOG');
  assert.match(s.panggil('login', ['budi', KUNCI]).error, /^Terjadi kesalahan di server/);
  assert.equal(s.galat.length, 1);
  assert.equal(s.lock.dipegang, false);
  s.lock.macet = true;
  assert.match(s.panggil('login', ['budi', KUNCI]).error, /sibuk/);
});

test('LOG dipangkas dan sheet diperpanjang saat penuh', () => {
  const s = siap();
  const log = s.sheets.get('LOG');
  while (log.getLastRow() < 5001) log.sel.push(['w', '', 'gagal', '']);
  log.maks = 5001;
  assert.equal(s.panggil('login', ['budi', KUNCI]).ok, true);
  assert.equal(log.getLastRow(), 4502);
  assert.equal(s.baris('LOG').at(-1).aksi, 'login');
});
