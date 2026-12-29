'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buatServer, muatApp } = require('./tiruan');
const app = muatApp();

const isi = (judul, x = {}) => app.rapikan({ judul, jenis: 'login', password: 'sandi-' + judul, ...x });

function siap() {
  const s = buatServer();
  s.gas.setup();
  s.gas.bukaPendaftaran();
  globalThis.fetch = async (_u, o) => new Response(s.kirimMentah(o.body));
  return s;
}

test('cadangan: bolak-balik, tanpa teks terbaca, password salah dan file asing ditolak', async () => {
  siap();
  const sesi = await app.daftarkan('budi', 'master lama 1');
  const daftar = [isi('SIMRS'), isi('Email', { favorit: true })];
  const teks = await app.buatCadangan(sesi, daftar);
  assert.ok(!/SIMRS|Email|sandi|budi/.test(teks));
  assert.deepEqual(await app.bukaCadangan(teks, 'master lama 1'), daftar);
  await assert.rejects(app.bukaCadangan(teks, 'master salah'), /tidak bisa dibuka/);
  await assert.rejects(app.bukaCadangan(JSON.stringify({ ...JSON.parse(teks), iterasi: 1 }), 'master lama 1'), /tidak wajar/);
  for (const t of ['', 'x', 'null', '{}', '{"format":"veronica-cadangan","versi":2}']) {
    await assert.rejects(app.bukaCadangan(t, 'x'), /bukan cadangan/);
  }
});

test('item yang sama persis dilewati saat memulihkan', () => {
  const punya = [isi('A'), isi('B')];
  assert.deepEqual(app.itemBelumAda([isi('A'), isi('B', { catatan: 'beda' }), isi('C'), isi('C')], punya).map((i) => i.judul), ['B', 'C']);
});

test('ganti master menyeluruh: item terbuka dengan password baru, cadangan lama tetap terbuka', async () => {
  const s = siap();
  const sesi = await app.daftarkan('budi', 'master lama 1');
  for (const j of ['SIMRS', 'Email']) await app.kirim('simpanItem', [await app.enkripsi(sesi.kunciEnkripsi, isi(j))], sesi.token);
  const cadangan = await app.buatCadangan(sesi, [isi('SIMRS')]);
  // Satu baris dirusak di spreadsheet: harus dibawa apa adanya, tidak menggagalkan yang lain.
  await app.kirim('simpanItem', [{ iv: Buffer.alloc(12).toString('base64'), data: Buffer.alloc(40).toString('base64') }], sesi.token);

  const mentah = await app.kirim('daftarItem', [], sesi.token);
  const keliru = await app.siapkanGantiMaster(sesi, 'bukan yang lama', 'master baru 22', mentah);
  await assert.rejects(app.kirim('gantiMaster', keliru.args, sesi.token), /saat ini salah/);
  const siapan = await app.siapkanGantiMaster(sesi, 'master lama 1', 'master baru 22', mentah);
  const { token } = await app.kirim('gantiMaster', siapan.args, sesi.token);

  await assert.rejects(app.masuk('budi', 'master lama 1'), /salah/);
  const baru = await app.masuk('budi', 'master baru 22');
  assert.equal(baru.salt, siapan.sesi.salt);
  const kini = await app.kirim('daftarItem', [], token);
  const judul = await Promise.all(kini.map((m) => app.dekripsi(baru.kunciEnkripsi, m).then((i) => i.judul, () => 'rusak')));
  assert.deepEqual(judul, ['SIMRS', 'Email', 'rusak']);
  await assert.rejects(app.dekripsi(sesi.kunciEnkripsi, kini[0]), 'kunci lama tidak bisa membuka item baru');
  assert.equal((await app.bukaCadangan(cadangan, 'master lama 1'))[0].judul, 'SIMRS');
  assert.deepEqual(s.galat, []);
});
