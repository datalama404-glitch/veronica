/* Menyerang server langsung lewat doPost, seolah halaman webnya tidak ada. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { buatServer, muatApp } = require('./tiruan');

const app = muatApp();
const KUNCI = (n) => createHash('sha256').update(String(n)).digest('base64');
const SALT = randomBytes(16).toString('base64');

function siap() {
  const s = buatServer(); s.gas.setup(); s.gas.bukaPendaftaran();
  for (const u of ['pemilik', 'tamu1']) assert.ok(s.panggil('daftar', [u, SALT, 600000, KUNCI(u)]).ok);
  s.gas.tetapkanAdmin();
  s.masuk = (u) => s.panggil('login', [u, KUNCI(u)]).data;
  return s;
}
async function pesan(s, isi, { tunggu = 5, tiket } = {}) {
  const t = tiket || await app.pecahkanTeka(s.panggil('tiketPesan').data);
  s.maju(tunggu);
  return s.panggil('kirimPesan', [{ nama: 'Budi', pesan: 'Halo, keren sekali', situs: '', ...t, ...isi }]);
}

test('pesan baru menunggu ditinjau, hanya admin yang bisa menampilkannya', async () => {
  const s = siap(); const admin = s.masuk('pemilik'); const biasa = s.masuk('tamu1');
  assert.equal(admin.admin, true); assert.equal('admin' in biasa, false);
  assert.equal((await pesan(s, { nama: 'Siti Ç. O’Neil', pesan: 'Bagus <3 👍' })).ok, true);
  assert.deepEqual(s.panggil('daftarPesan').data, []);

  // Akses langsung ke fungsi admin: tanpa sesi, token palsu, dan akun biasa
  for (const fn of ['pesanAdmin', 'aturPesan']) {
    assert.equal(s.panggil(fn, ['x', 'tampil']).kode, 'SESI');
    assert.equal(s.panggil(fn, ['x', 'tampil'], 'a'.repeat(64)).kode, 'SESI');
    assert.match(s.panggil(fn, ['x', 'tampil'], biasa.token).error, /tidak punya akses/);
  }
  const [p] = s.panggil('pesanAdmin', [], admin.token).data;
  assert.equal(p.status, 'tunggu');
  assert.match(s.panggil('aturPesan', [p.id, 'admin'], admin.token).error, /tidak valid/);
  assert.equal(s.panggil('aturPesan', [p.id, 'tampil'], admin.token).ok, true);
  const tampil = s.panggil('daftarPesan').data;
  assert.deepEqual(Object.keys(tampil[0]), ['waktu', 'nama', 'pesan']); // tanpa id, status, atau data lain
  assert.equal(tampil[0].pesan, 'Bagus <3 👍');
  assert.equal(s.panggil('aturPesan', [p.id, 'hapus'], admin.token).ok, true);
  assert.deepEqual(s.panggil('daftarPesan').data, []);
  assert.deepEqual(s.baris('PESAN'), []);
  assert.deepEqual(s.galat, []);
});

test('kode, tautan, data pribadi, rumus sheet, dan nama palsu ditangani di server', async () => {
  const s = siap();
  const tolak = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '< svg/onload=alert(1)>', '</p>halo', 'java\u200bscript:alert(1)', 'JaVaScRiPt : alert(1)',
    'x onmouseover = curi()', '&lt;script&gt; halo', '&#60;b', 'data:text/html;base64,xx', 'kunjungi https://jahat.example', 'www.jahat.example', 'buka judi88.xyz ya',
    'email saya budi@contoh.id', 'telepon 0812-3456-7890', 'ab', 'x'.repeat(281), 'z' + '\u0301'.repeat(30) + 'algo', '\u0000\u0001\u0002', 42, null, {}, ['a'],
  ];
  for (const t of tolak) assert.equal((await pesan(s, { pesan: t })).ok, false, `harus ditolak: ${JSON.stringify(t)}`);
  for (const n of ['Admin', 'V E R O N I C A', 'mod.erator', '<b>x</b>', 'a', 'x'.repeat(31), '=1+1', '', null, { toString: 1 }]) assert.equal((await pesan(s, { nama: n })).ok, false, `nama harus ditolak: ${JSON.stringify(n)}`);
  assert.deepEqual(s.baris('PESAN'), []);

  // SQL tidak dipakai; padanannya di Google Sheets adalah rumus. Harus tersimpan sebagai teks biasa.
  assert.equal((await pesan(s, { pesan: '=IMPORTXML("a","b")' })).ok, true);
  assert.equal((await pesan(s, { pesan: "' OR 1=1; DROP TABLE USERS" })).ok, true);
  assert.equal((await pesan(s, { pesan: 'balik \u202earah\u202c  tulisan\n\n\nbaru' })).ok, true);
  assert.deepEqual(s.baris('PESAN').map((p) => p.pesan), ['=IMPORTXML("a","b")', "' OR 1=1; DROP TABLE USERS", 'balik arah tulisan baru']);
  assert.ok(s.sheets.get('PESAN').format[1].every((f) => f === '@'));
  assert.deepEqual(s.galat, []);
});

test('teka-teki: wajib, sekali pakai, tidak bisa dipalsukan, dipindah guna, atau dipercepat', async () => {
  const s = siap(); const baru = async () => app.pecahkanTeka(s.panggil('tiketPesan').data);
  const gagal = async (isi, opsi) => assert.equal((await pesan(s, isi, opsi)).kode, 'TEKA');
  await gagal({ soal: undefined }); await gagal({ soal: 'x' }); await gagal({ jawab: '1' });
  const a = await baru();
  await gagal({}, { tiket: a, tunggu: 1 }); // terlalu cepat untuk manusia
  assert.equal((await pesan(s, {}, { tiket: a })).ok, true);
  await gagal({ pesan: 'Pesan kedua berbeda' }, { tiket: a }); // dipakai ulang
  await gagal({}, { tiket: await baru(), tunggu: 700 }); // kedaluwarsa
  const b = await baru(); const potong = b.soal.split('.');
  await gagal({}, { tiket: { ...b, soal: [potong[0], potong[1], '0', potong[3], potong[4]].join('.') } }); // tingkat kesulitan diubah
  await gagal({}, { tiket: { ...b, soal: b.soal.slice(0, -1) + (b.soal.endsWith('0') ? '1' : '0') } });
  await gagal({}, { tiket: { ...b, soal: b.soal.replace('pesan', 'login') } });
  await gagal({}, { tiket: { ...b, jawab: b.jawab + 1 } });
});

test('spam: jebakan bot, pesan sama, batas laju menyeluruh, teka-teki makin berat', async () => {
  const s = siap();
  assert.equal((await pesan(s, { situs: 'http://spam' })).ok, true); // bot dikira berhasil
  assert.deepEqual(s.baris('PESAN'), []);
  const awal = s.panggil('tiketPesan').data.bit;
  assert.equal((await pesan(s, { pesan: 'Pesan pertama' })).ok, true);
  assert.match((await pesan(s, { pesan: 'PESAN   pertama!!' })).error, /sama/);
  let jumlah = 1; let r;
  for (let i = 0; i < 20; i++) { r = await pesan(s, { pesan: `Pesan nomor ${i} ya` }); if (r.ok) jumlah++; else break; }
  assert.equal(jumlah, 15); assert.match(r.error, /ramai/);
  assert.ok(s.panggil('tiketPesan').data.bit > awal);
  s.maju(601); assert.equal((await pesan(s, { pesan: 'Setelah tenang' })).ok, true);
  assert.ok(s.baris('LOG').filter((l) => l.aksi === 'curiga').length <= 3, 'serangan tidak boleh membanjiri log');
});

test('login massal ke banyak akun meminta teka-teki, orang yang benar tetap bisa masuk', async () => {
  const s = siap();
  for (let i = 0; i < 20; i++) assert.match(s.panggil('login', [`korban${i}`, KUNCI('tebakan')]).error, /salah/);
  const r = s.panggil('login', ['pemilik', KUNCI('pemilik')]);
  assert.equal(r.kode, 'TEKA'); assert.equal(r.data, undefined);
  // Password benar atau salah, akun ada atau tidak: jawabannya sama
  for (const [u, k] of [['pemilik', 'salah'], ['takada', 'salah']]) assert.deepEqual([s.panggil('login', [u, KUNCI(k)]).error, s.panggil('login', [u, KUNCI(k)]).kode], [r.error, 'TEKA']);
  const bukti = await app.pecahkanTeka(r.teka);
  assert.ok(s.panggil('login', ['pemilik', KUNCI('pemilik'), bukti]).data.token);
  assert.equal(s.panggil('login', ['pemilik', KUNCI('pemilik'), bukti]).kode, 'TEKA'); // bukti tidak bisa dipakai ulang
  // Aplikasi web menyelesaikannya sendiri
  globalThis.fetch = async (_u, o) => new Response(s.kirimMentah(o.body));
  s.maju(901); await app.daftarkan('ani', 'Kopi#742x');
  for (let i = 0; i < 20; i++) s.panggil('login', [`lain${i}`, KUNCI('tebakan')]);
  assert.match((await app.masuk('ani', 'Kopi#742x')).token, /^[0-9a-f]{64}$/);
});

test('akses: item orang lain (IDOR), sesi bekas logout, dan fungsi internal tertutup', () => {
  const s = siap(); const a = s.masuk('pemilik').token; const b = s.masuk('tamu1').token; const paket = { iv: 'A'.repeat(16), data: 'A'.repeat(24) };
  const { id } = s.panggil('simpanItem', [paket], b).data;
  for (const [fn, args] of [['simpanItem', [{ ...paket, id }]], ['hapusItem', [id]]]) assert.match(s.panggil(fn, args, a).error, /tidak ditemukan/); // admin pun tidak bisa
  assert.deepEqual(s.panggil('daftarItem', [], a).data, []);
  assert.deepEqual(s.panggil('daftarLog', [], a).data.filter((l) => l.info === id), []);
  assert.ok(s.panggil('logout', [], b).ok);
  assert.equal(s.panggil('daftarItem', [], b).kode, 'SESI');
  for (const fn of ['tetapkanAdmin', 'setup', 'bukaPendaftaran', 'admin_', 'aturPesan_', '__proto__', 'constructor', 'toString']) assert.match(s.panggil(fn, [], a).error, /tidak valid/);
  assert.ok(s.baris('LOG').some((l) => l.aksi === 'logout'));
});

test('kiriman aneh dan raksasa ditolak tanpa galat internal', () => {
  const s = siap();
  for (const isi of ['', 'null', '[]', '{"fn":"login"}', '{"fn":"kirimPesan","args":{}}', '{"fn":["login"],"args":[]}', '{"fn":"kirimPesan","args":[null]}', '{"fn":"kirimPesan","args":["x"]}', '{"fn":"login","args":[{"a":1},[]]}']) assert.equal(JSON.parse(s.kirimMentah(isi)).ok, false, isi);
  assert.match(JSON.parse(s.kirimMentah(JSON.stringify({ fn: 'kirimPesan', args: [{ nama: 'x'.repeat(9000) }] }))).error, /tidak valid/);
  assert.deepEqual(s.galat, []);
});

test('no HP dan email: diperiksa, disimpan sebagai teks, dan hanya sampai ke admin', async () => {
  const s = siap(); const a = s.masuk('pemilik').token;
  for (const hp of ['abc', '123', '=1+1', '0812<b>345678', '1'.repeat(16), 5, {}]) assert.match((await pesan(s, { hp }, { tiket: {} })).error, /HP tidak valid|Isian tidak valid/, String(hp));
  for (const email of ['x', 'a@b', '=a@b.com', '<b>@x.com', 'a b@x.com', 'a@x.com,b@x.com', `${'a'.repeat(100)}@x.com`, []]) assert.match((await pesan(s, { email }, { tiket: {} })).error, /Email tidak valid|Isian tidak valid/, String(email));
  assert.equal(s.baris('PESAN').length, 0);
  assert.equal((await pesan(s, { hp: '+62 812-3456-7890', email: 'Budi@Contoh.co.id' })).ok, true);
  const p = s.baris('PESAN')[0]; assert.equal(p.hp, '+6281234567890'); assert.equal(p.email, 'budi@contoh.co.id');
  s.panggil('aturPesan', [p.id, 'tampil'], a);
  const umum = s.panggil('daftarPesan').data; assert.deepEqual(Object.keys(umum[0]).sort(), ['nama', 'pesan', 'waktu']);
  assert.doesNotMatch(JSON.stringify(umum), /6281|contoh/);
  assert.equal(s.panggil('pesanAdmin', [], a).data[0].email, 'budi@contoh.co.id');
  assert.doesNotMatch(JSON.stringify(s.baris('LOG')), /6281|contoh/);
});

test('sheet PESAN lama tanpa kolom hp dan email tetap jalan, lalu dilengkapi setup', async () => {
  const s = siap(); const a = s.masuk('pemilik').token;
  const sh = s.sheets.get('PESAN'); sh.sel.length = 0;
  sh.sel.push(['id', 'waktu', 'nama', 'pesan', 'status'], ['p1', '2026-12-30 10:00:00', 'Angga', 'tes', 'tunggu']);
  assert.equal(s.panggil('pesanAdmin', [], a).data[0].hp, '');
  s.panggil('aturPesan', ['p1', 'tampil'], a); assert.equal(s.panggil('daftarPesan').data[0].nama, 'Angga');
  s.gas.setup();
  assert.deepEqual([...sh.sel[0]], ['id', 'waktu', 'nama', 'pesan', 'status', 'hp', 'email']);
  assert.equal(s.baris('PESAN')[0].pesan, 'tes');
  sh.sel[0][2] = 'lain'; assert.throws(() => s.gas.setup(), /tidak sesuai/);
});

test('konten situs: admin menambah, mengubah, mengurutkan, menghapus; pengunjung hanya membaca', () => {
  const s = siap(); const a = s.masuk('pemilik').token; const b = s.masuk('tamu1').token;
  for (const fn of ['kontenAdmin', 'aturKonten']) {
    assert.match(s.panggil(fn, ['about', [], 'bawaan'], b).error, /tidak punya akses/); assert.equal(s.panggil(fn, ['about', [], 'bawaan']).kode, 'SESI');
  }
  assert.deepEqual(s.panggil('daftarKonten').data, {}); assert.equal(s.panggil('daftarKarya').data, null);
  let r = s.panggil('aturKonten', ['about', [{ bentuk: 'pembuka', judul: 'Halo', isi: 'baris 1\r\nbaris 2' }, { bentuk: 'teks', judul: '=1+1', isi: '<img src=x onerror=alert(1)>' }], 'bawaan'], a).data;
  assert.deepEqual(s.panggil('daftarKonten').data, { about: [{ bentuk: 'pembuka', judul: 'Halo', isi: 'baris 1\nbaris 2' }, { bentuk: 'teks', judul: '=1+1', isi: '<img src=x onerror=alert(1)>' }] });
  s.panggil('aturKonten', ['contact', [{ bentuk: 'tautan', tautan: 'https://contoh.id/a?b=1', judul: 'Situs' }], 'bawaan'], a);
  const [x, y] = r.id; const lama = r.versi;
  r = s.panggil('aturKonten', ['about', [{ id: y }, { bentuk: 'poin', isi: 'baru' }, { id: x }], lama], a).data; // urut ulang dan tambah
  assert.deepEqual(s.panggil('daftarKonten').data.about.map((k) => k.judul || k.isi), ['=1+1', 'baru', 'Halo']);
  assert.equal(s.panggil('aturKonten', ['about', [], lama], a).kode, 'KONFLIK'); // perangkat lain memakai isi lama
  assert.equal(s.panggil('aturKonten', ['about', [{ id: x }, { id: x }], r.versi], a).kode, 'KONFLIK');
  assert.equal(s.panggil('aturKonten', ['contact', [{ id: x }], s.panggil('kontenAdmin', ['contact'], a).data.versi], a).kode, 'KONFLIK');
  s.panggil('aturKonten', ['about', [], r.versi], a);
  assert.deepEqual(Object.keys(s.panggil('daftarKonten').data), ['contact']); assert.equal(s.baris('KONTEN').length, 1);
  assert.equal(s.panggil('daftarLog', [], a).data[0].aksi, 'konten');
});

test('konten situs: kiriman yang salah ditolak dan tidak mengubah apa pun', () => {
  const s = siap(); const a = s.masuk('pemilik').token; const coba = (menu, isi) => s.panggil('aturKonten', [menu, [isi], 'bawaan'], a);
  for (const tautan of ['javascript:alert(1)', 'data:text/html,x', '//contoh.id', 'https://', 'https://a@jahat.id', 'ftp://x.id', 'https://x.id/ spasi']) assert.match(coba('contact', { bentuk: 'tautan', judul: 'x', tautan }).error, /Tautan/, tautan);
  for (const [menu, isi, pola] of [['toString', {}, /Menu/], ['about', null, /Bentuk/], ['about', { bentuk: 'karya', judul: 'x' }, /Bentuk/], ['about', { bentuk: 'teks' }, /kosong/], ['about', { bentuk: 'langkah', isi: 'x' }, /Judul/],
    ['about', { bentuk: 'teks', judul: 5 }, /tidak valid/], ['about', { bentuk: 'teks', isi: 'x'.repeat(3001) }, /maksimal/], ['multiverse', { bentuk: 'pembuka', judul: 'x' }, /Bentuk/],
    ['portfolio', { bentuk: 'karya', judul: 'x', robot: '17' }, /robot/], ['portfolio', { bentuk: 'karya', judul: 'x', robot: '0' }, /robot/], ['portfolio', { bentuk: 'karya', judul: 'x', tahun: '26' }, /Tahun/], ['portfolio', { bentuk: 'karya', judul: 'x', gambar: '<svg>' }, /Gambar/]]) assert.match(coba(menu, isi).error, pola);
  assert.match(s.panggil('aturKonten', ['about', Array(41).fill({ bentuk: 'label', judul: 'x' }), 'bawaan'], a).error, /maksimal 40/);
  assert.match(s.panggil('aturKonten', ['about', [{ bentuk: 'pembuka', judul: 'a' }, { bentuk: 'pembuka', judul: 'b' }], 'bawaan'], a).error, /satu/);
  assert.equal(s.baris('KONTEN').length, 0);
});

test('konten situs: portfolio umum terpisah dari brankas dan bidang rahasia tidak ikut tersimpan', () => {
  const s = siap(); const a = s.masuk('pemilik').token;
  const r = s.panggil('aturKonten', ['portfolio', [{ bentuk: 'kapsul', isi: 'Karya saya' }, { bentuk: 'karya', judul: 'Antrean', robot: '12', tahun: '2026', gambar: 'QUJD', password: 'bocor-1', username: 'bocor-2' }], 'bawaan'], a);
  assert.equal(r.ok, true);
  assert.deepEqual(s.panggil('daftarKarya').data, [{ bentuk: 'karya', judul: 'Antrean', tahun: '2026', robot: '12', gambar: 'QUJD' }]);
  assert.deepEqual(s.panggil('daftarKonten').data, { portfolio: [{ bentuk: 'kapsul', isi: 'Karya saya' }] });
  assert.doesNotMatch(JSON.stringify(s.baris('KONTEN')), /bocor/);
});

test('setup menetapkan admin sekali saja, dari akun tertua', () => {
  const s = buatServer(); s.gas.setup(); s.gas.bukaPendaftaran();
  for (const u of ['pertama', 'kedua']) s.panggil('daftar', [u, SALT, 600000, KUNCI(u)]);
  s.gas.setup(); assert.equal(s.panggil('login', ['pertama', KUNCI('pertama')]).data.admin, true);
  assert.equal('admin' in s.panggil('login', ['kedua', KUNCI('kedua')]).data, false);
});

test('penghitung pengunjung: sekali per perangkat, tanpa data pribadi, dan dibatasi', () => {
  const s = buatServer(); s.gas.setup(); const k = (x) => s.panggil('kunjungan', [x]).data;
  assert.deepEqual(k(null), { total: 0, hariIni: 0 });
  const a = k(''); assert.deepEqual([a.total, a.hariIni], [1, 1]); assert.match(a.hari, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(k(a.hari), { total: 1, hariIni: 1 }); // dibuka lagi di hari yang sama
  s.maju(86400); assert.deepEqual(k(null), { total: 1, hariIni: 0 });
  const b = k(a.hari); assert.deepEqual([b.total, b.hariIni], [1, 1]); // perangkat yang sama, hari berikutnya
  for (const x of [undefined, 5, {}, [''], 'x', '2026-1-1', '0||9']) assert.deepEqual(k(x), { total: 1, hariIni: 1 });
  for (let i = 0; i < 400; i++) k('');
  assert.ok(k(null).total <= 301); s.maju(601); assert.ok(k('').hari);
  assert.match(s.prop.get('KUNJUNGAN'), /^\d+\|\d{4}-\d\d-\d\d\|\d+$/); assert.equal(s.galat.length, 0);
});
