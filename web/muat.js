/* Layar memuat: robot VERONICA terisi dari bawah ke atas mengikuti persen.
   Saat web dibuka dan saat masuk, persennya mengikuti langkah yang sungguh selesai.
   Pindah menu tidak menunggu apa pun, jadi hanya sekejap. */
'use strict';
const MUAT = (() => {
  const wadah = document.getElementById('muat');
  const angka = wadah.querySelector('b');
  const teks = wadah.querySelector('p');
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  let nilai = 0; let tujuan = 0; let laju = 0; let lalu = 0; let nyala = false; let ke = 0; let penjaga = 0;

  function tulis() {
    const n = Math.floor(nilai);
    angka.textContent = `${n}%`;
    wadah.setAttribute('aria-valuenow', n);
    wadah.style.setProperty('--p', nilai.toFixed(1));
  }
  function langkah() {
    if (!nyala) return;
    const kini = performance.now(); const dt = Math.min(0.1, (kini - lalu) / 1000); lalu = kini;
    // Setelah sampai di tujuan, merayap pelan supaya terlihat masih bekerja
    if (nilai < tujuan) nilai = Math.min(tujuan, nilai + laju * dt);
    else if (tujuan < 100) nilai += Math.max(0, Math.min(tujuan + 14, 99) - nilai) * 0.35 * dt;
    tulis();
    requestAnimationFrame(langkah);
  }
  /** @param {'penuh'|'menu'} jenis penuh menutup seluruh layar, menu menyisakan kepala dan kaki halaman */
  function mulai(jenis, keterangan, lama = 900) {
    ke++;
    clearTimeout(penjaga);
    penjaga = setTimeout(batal, 45000); // jangan pernah mengunci layar kalau ada yang macet
    nilai = 0; tujuan = 0; laju = 100000 / lama; lalu = performance.now();
    teks.textContent = INGGRIS(keterangan);
    document.body.dataset.muat = jenis;
    wadah.hidden = false;
    tulis();
    if (!nyala) { nyala = true; requestAnimationFrame(langkah); }
  }
  function maju(n, keterangan) {
    tujuan = Math.max(tujuan, n);
    if (keterangan) teks.textContent = INGGRIS(keterangan);
  }
  function batal() {
    ke++;
    nyala = false;
    clearTimeout(penjaga);
    wadah.hidden = true;
    delete document.body.dataset.muat;
  }
  /** Menuju 100%, lalu mengembalikan true kalau tidak didahului layar memuat lain. Layarnya masih menutup sampai batal(). */
  async function penuhi() {
    const saya = ke;
    maju(100);
    // Memakai pengatur waktu, bukan gambar layar, supaya tetap selesai di tab yang tersembunyi
    await new Promise((r) => { setTimeout(r, Math.max(0, 100 - nilai) / laju * 1000 + 90); });
    if (saya !== ke) return false;
    nilai = 100;
    tulis();
    await new Promise((r) => { setTimeout(r, 110); });
    return saya === ke;
  }
  /** Loading singkat tanpa pekerjaan yang ditunggu. */
  async function sekejap(jenis, keterangan, lama) {
    if (tenang.matches) return;
    mulai(jenis, keterangan, lama);
    if (await penuhi()) batal();
  }

  // Membuka web: setiap berkas program yang selesai menambah persennya
  mulai('penuh', 'Memuat sistem', 1100);
  const berkas = [...document.querySelectorAll('script[src]')].filter((s) => s !== document.currentScript);
  let selesai = 0;
  for (const s of berkas) {
    s.addEventListener('load', () => { if (document.body.dataset.muat === 'penuh' && ++selesai) maju(selesai / berkas.length * 85); });
    s.addEventListener('error', batal);
  }
  addEventListener('error', batal, { once: true });

  return { mulai, maju, penuhi, batal, sekejap };
})();
