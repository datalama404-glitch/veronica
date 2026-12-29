/* Tiruan layanan Google, supaya gas/Code.gs asli bisa dijalankan di Node. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
const nodeCrypto = require('node:crypto');

const AKAR = path.join(__dirname, '..');

class Sheet {
  constructor() { this.sel = []; this.format = []; this.maks = 1000; }
  getMaxRows() { return this.maks; }
  getLastRow() {
    for (let i = this.sel.length; i > 0; i--) if ((this.sel[i - 1] || []).some((v) => v !== undefined && v !== '')) return i;
    return 0;
  }
  insertRowsAfter(_, n) { this.maks += n; }
  deleteRows(awal, n) { this.sel.splice(awal - 1, n); this.format.splice(awal - 1, n); this.maks -= n; }
  setFrozenRows() {}
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, ...this.sel.map((b) => (b || []).length))); }
  getRange(b, k, nb = 1, nk = 1) {
    if (b + nb - 1 > this.maks) throw new Error('Rentang di luar batas sheet');
    const sh = this;
    const tiap = (f) => { for (let i = 0; i < nb; i++) for (let j = 0; j < nk; j++) f(b - 1 + i, k - 1 + j, i, j); };
    return {
      setNumberFormat(f) { tiap((r, c) => { (sh.format[r] ||= [])[c] = f; }); return this; },
      setValues(v) {
        if (v.length !== nb || v.some((x) => x.length !== nk)) throw new Error('Ukuran data tidak cocok');
        tiap((r, c, i, j) => {
          let x = v[i][j];
          // Seperti Sheets asli: tanpa format teks, angka dan rumus diubah otomatis.
          if (sh.format[r]?.[c] !== '@' && typeof x === 'string') {
            if (/^[=+]/.test(x)) x = '#ERROR!';
            else if (x !== '' && !isNaN(x)) x = Number(x);
          }
          (sh.sel[r] ||= [])[c] = x;
        });
        return this;
      },
      setValue(x) { return this.setValues([[x]]); },
      getValues() {
        return Array.from({ length: nb }, (_, i) => Array.from({ length: nk }, (_, j) => sh.sel[b - 1 + i]?.[k - 1 + j] ?? ''));
      },
    };
  }
}

function buatServer({ pepper = 'pepper-uji-'.repeat(4) } = {}) {
  const jam = { geser: 0 };
  const sheets = new Map();
  const cache = new Map();
  const prop = new Map();
  const galat = [];
  const lock = { dipegang: false, macet: false };
  const sekarang = () => Date.now() + jam.geser;

  const bertanda = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));
  const wajibUtf8 = (cs) => { if (cs !== 'UTF_8') throw new Error('Charset UTF_8 wajib disebut'); };
  const ss = {
    getSheetByName: (n) => sheets.get(n) || null,
    insertSheet: (n) => { sheets.set(n, new Sheet()); return sheets.get(n); },
  };

  const ctx = vm.createContext({
    SPREADSHEET_ID: 'uji', PEPPER: pepper,
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [sekarang()])); } static now() { return sekarang(); } },
    console: { log() {}, error: (x) => galat.push(x) },
    SpreadsheetApp: { openById: () => ss, flush() {} },
    CacheService: { getScriptCache: () => ({
      get: (k) => { const x = cache.get(k); return x && x.sampai > sekarang() ? x.v : null; },
      put: (k, v, detik) => {
        if (typeof v !== 'string' || !(detik >= 1 && detik <= 21600)) throw new Error('Argumen cache salah');
        cache.set(k, { v, sampai: sekarang() + detik * 1000 });
      },
      remove: (k) => { cache.delete(k); },
    }) },
    LockService: { getScriptLock: () => ({
      tryLock: () => { if (lock.macet) return false; if (lock.dipegang) throw new Error('Lock bertumpuk'); return (lock.dipegang = true); },
      releaseLock: () => { lock.dipegang = false; },
    }) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => prop.get(k) ?? null, setProperty: (k, v) => { prop.set(k, String(v)); },
    }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t) => ({ setMimeType() { return this; }, getContent: () => t }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'UTF_8' },
      computeDigest: (a, t, cs) => { wajibUtf8(cs); return bertanda(nodeCrypto.createHash(a).update(t, 'utf8').digest()); },
      computeHmacSha256Signature: (t, k, cs) => { wajibUtf8(cs); return bertanda(nodeCrypto.createHmac('sha256', k).update(t, 'utf8').digest()); },
      base64Encode: (b) => Buffer.from(b).toString('base64'),
      getUuid: () => nodeCrypto.randomUUID(),
      formatDate: (d) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' '),
    },
  });
  vm.runInContext(fs.readFileSync(path.join(AKAR, 'gas/Code.gs'), 'utf8'), ctx);

  const kirimMentah = (teks) => ctx.doPost({ postData: { contents: teks } }).getContent();
  return {
    gas: ctx, sheets, cache, prop, galat, lock,
    maju: (detik) => { jam.geser += detik * 1000; },
    kirimMentah,
    panggil: (fn, args = [], token = '') => JSON.parse(kirimMentah(JSON.stringify({ fn, args, token }))),
    baris: (nama) => {
      const [kepala, ...isi] = sheets.get(nama).getDataRange().getValues();
      return isi.map((b) => Object.fromEntries(kepala.map((k, i) => [k, b[i]])));
    },
  };
}

/** Isi app.js dengan API_URL diganti. */
function sumberApp(url) {
  const asli = fs.readFileSync(path.join(AKAR, 'web/app.js'), 'utf8');
  const hasil = asli.replace(/^const API_URL = .*$/m, `const API_URL = ${JSON.stringify(url)};`);
  if (!hasil.includes(JSON.stringify(url))) throw new Error('Baris API_URL tidak ditemukan di app.js');
  return hasil;
}

function muatApp() {
  const m = new Module('app-uji');
  m._compile(sumberApp('https://uji.invalid/exec'), path.join(AKAR, 'web/app-uji.js'));
  return m.exports;
}

module.exports = { AKAR, buatServer, muatApp, sumberApp };
