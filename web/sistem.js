/* Kotak "Pemeriksaan sistem" dan jam di halaman Masuk dan Daftar, juga kaki halaman setelah masuk.
   Hasilnya sungguhan: enkripsi diuji dengan kunci acak sekali pakai. Tidak membaca isian apa pun
   dan tidak mengirim apa pun. */
'use strict';
(() => {
  const semua = (nama) => document.querySelectorAll(`[data-sistem="${nama}"]`);

  function tulis(nama, baik, teks) {
    for (const b of semua(nama)) {
      b.dataset.status = baik ? 'baik' : 'buruk';
      b.querySelector('dd').textContent = teks;
    }
    const baris = [...document.querySelector('.spesifikasi').children];
    const lulus = baris.filter((b) => b.dataset.status === 'baik').length;
    for (const h of semua('hasil')) h.textContent = `${lulus} of ${baris.length} OK`;
    // Kaki halaman cukup satu kalimat; yang gagal disebut namanya. Rinciannya terbuka saat ditekan
    const rusak = document.querySelector('.alur-kaki [data-status="buruk"]');
    for (const h of semua('ringkas')) h.textContent = rusak ? `${rusak.querySelector('dt').textContent}: ${rusak.querySelector('dd').textContent}` : 'System OK';
  }

  async function uji(nama, kerja) {
    try {
      tulis(nama, await kerja(), 'Verified');
    } catch {
      tulis(nama, false, 'Unsupported');
    }
  }

  uji('enkripsi', async () => {
    const kunci = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const asal = crypto.getRandomValues(new Uint8Array(32));
    const cara = { name: 'AES-GCM', iv: crypto.getRandomValues(new Uint8Array(12)) };
    const balik = new Uint8Array(await crypto.subtle.decrypt(cara, kunci, await crypto.subtle.encrypt(cara, kunci, asal)));
    if (!asal.every((v, i) => v === balik[i])) throw new Error('Hasil dekripsi berbeda');
    return true;
  });

  uji('turunan', async () => {
    // Satu putaran saja: memastikan algoritmanya ada tanpa membebani perangkat
    const kunci = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(16)), 'PBKDF2', false, ['deriveBits']);
    const hasil = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(16), iterations: 1 }, kunci, 256);
    return hasil.byteLength === 32;
  });

  const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
  tulis('jalur', isSecureContext, location.protocol === 'https:' ? 'HTTPS' : lokal ? 'Local' : 'Not secure');

  const jaringan = () => tulis('jaringan', navigator.onLine, navigator.onLine ? 'Online' : 'Offline');
  addEventListener('online', jaringan);
  addEventListener('offline', jaringan);
  jaringan();

  // Nomor versi hanya ditulis di kaki halaman
  const nomor = document.querySelector('.kaki-merek span'); const versi = nomor.textContent.replace('Version ', 'v'); nomor.textContent = versi;
  for (const v of document.querySelectorAll('[data-versi]')) v.textContent = versi;

  const waktu = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
  const jam = [
    ['[data-jam]', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', ...waktu }],
    ['[data-tanggal]', { day: 'numeric', month: 'short', year: 'numeric' }],
    ['[data-pukul]', waktu],
  ].map(([q, bentuk]) => [document.querySelectorAll(q), new Intl.DateTimeFormat('en-GB', bentuk)]);
  const detak = () => { for (const [tempat, format] of jam) for (const j of tempat) if (j.offsetParent) j.textContent = format.format(new Date()); };
  setInterval(detak, 1000);
  detak();
})();
