'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const nodeCrypto = require('node:crypto');
const app = require('./tiruan').muatApp();

const MASTER = 'kuda baterai staples benar';
const ITEM = { judul: 'Wi-Fi Poli é 日本', jenis: 'wifi', password: 'r4h@sia<b>', favorit: true };

test('turunan kunci cocok dengan implementasi PBKDF2 + HKDF lain', async () => {
  const salt = app.buatSalt();
  const { kunciEnkripsi, kunciLogin } = await app.turunkanKunci(MASTER, salt, 600000);
  const induk = nodeCrypto.pbkdf2Sync(MASTER, Buffer.from(salt, 'base64'), 600000, 32, 'sha256');
  const hkdf = (info) => Buffer.from(nodeCrypto.hkdfSync('sha256', induk, '', info, 32));
  assert.equal(kunciLogin, hkdf('veronica/login/v1').toString('base64'));

  // Kunci enkripsi tidak bisa diekspor, jadi dibuktikan dengan membuka ciphertext-nya.
  const { iv, data } = await app.enkripsi(kunciEnkripsi, ITEM);
  const isi = Buffer.from(data, 'base64');
  const d = nodeCrypto.createDecipheriv('aes-256-gcm', hkdf('veronica/enkripsi/v1'), Buffer.from(iv, 'base64'));
  d.setAuthTag(isi.subarray(-16));
  assert.deepEqual(JSON.parse(Buffer.concat([d.update(isi.subarray(0, -16)), d.final()]).toString()), ITEM);
});

test('kunci enkripsi tidak bisa diekspor', async () => {
  const { kunciEnkripsi } = await app.turunkanKunci(MASTER, app.buatSalt(), 600000);
  await assert.rejects(crypto.subtle.exportKey('raw', kunciEnkripsi));
});

test('password atau salt berbeda menghasilkan kunci berbeda, bentuk Unicode setara sama', async () => {
  const salt = app.buatSalt();
  const kunci = async (m, s) => (await app.turunkanKunci(m, s, 600000)).kunciLogin;
  const asal = await kunci('caf\u00e9 panjang sekali', salt);
  assert.equal(await kunci('cafe\u0301 panjang sekali', salt), asal);
  assert.notEqual(await kunci('Caf\u00e9 panjang sekali', salt), asal);
  assert.notEqual(await kunci('caf\u00e9 panjang sekali', app.buatSalt()), asal);
});

test('enkripsi bolak-balik, IV selalu baru, kunci salah dan data diubah ditolak', async () => {
  const salt = app.buatSalt();
  const { kunciEnkripsi: k } = await app.turunkanKunci(MASTER, salt, 600000);
  const { kunciEnkripsi: lain } = await app.turunkanKunci(MASTER + '!', salt, 600000);
  const a = await app.enkripsi(k, ITEM);
  const b = await app.enkripsi(k, ITEM);
  assert.deepEqual(await app.dekripsi(k, a), ITEM);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.data, b.data);
  assert.equal(app.dariBase64(a.iv).length, 12);
  await assert.rejects(app.dekripsi(lain, a));
  const rusak = app.dariBase64(a.data);
  rusak[0] ^= 1;
  await assert.rejects(app.dekripsi(k, { iv: a.iv, data: app.keBase64(rusak) }));
});

test('iterasi atau salt yang dilemahkan server ditolak browser', async () => {
  await assert.rejects(app.turunkanKunci(MASTER, app.buatSalt(), 1), /tidak wajar/);
  await assert.rejects(app.turunkanKunci(MASTER, app.buatSalt(), 599999), /tidak wajar/);
  await assert.rejects(app.turunkanKunci(MASTER, 'AAAA', 600000), /tidak wajar/);
});

test('aturan master password', () => {
  assert.match(app.periksaMaster('budi', 'pendek', 'pendek'), /minimal 8/);
  assert.match(app.periksaMaster('budi', 'aaaaaaaaaaaaaa', 'aaaaaaaaaaaaaa'), /mudah ditebak/);
  assert.match(app.periksaMaster('budi', 'rahasiaBudi2026', 'rahasiaBudi2026'), /username/);
  assert.match(app.periksaMaster('budi', MASTER, MASTER + 'x'), /tidak sama/);
  assert.equal(app.periksaMaster('budi', MASTER, MASTER), '');
  assert.equal(app.periksaMaster('budi', 'Kopi#742', 'Kopi#742'), '');
});
