/* Isi keenam menu depan yang bisa diatur admin dari Assignments (konten situs).
   Isi bawaannya dibaca dari index.html. Selama server belum punya isi untuk sebuah menu, bawaan itulah yang tampil.
   Semua teks dipasang sebagai teks biasa, dan tautan hanya http atau https. */
'use strict';
const KONTEN = (() => {
  /** Bentuk isi. bidang: isian yang dipakai; satu: paling banyak satu per menu; di: letaknya di index.html */
  const BENTUK = {
    kapsul: { nama: 'Keterangan di bola menu', bidang: ['isi'], satu: true, maks: 40 },
    pembuka: { nama: 'Judul dan pembuka', bidang: ['judul', 'isi'], wajib: 'judul', satu: true },
    ajakan: { nama: 'Keterangan di halaman masuk', bidang: ['isi'], satu: true, maks: 160 },
    teks: { nama: 'Subjudul dan teks', bidang: ['judul', 'isi'] },
    langkah: { nama: 'Langkah bernomor', bidang: ['judul', 'isi'], wajib: 'judul' },
    poin: { nama: 'Poin', bidang: ['judul', 'isi'] },
    data: { nama: 'Data singkat', bidang: ['judul', 'isi'], wajib: 'judul', label: { judul: 'Nama data', isi: 'Nilai' } },
    label: { nama: 'Label', bidang: ['judul'], wajib: 'judul' },
    tautan: { nama: 'Tautan', bidang: ['judul', 'isi', 'tautan'], wajib: 'tautan' },
    karya: { nama: 'Portfolio', bidang: ['judul', 'peran', 'tautan', 'tahun', 'teknologi', 'robot', 'gambar', 'isi'], wajib: 'judul', label: { isi: 'Deskripsi' } },
  };
  const KARTU = ['kapsul', 'pembuka', 'teks', 'langkah', 'poin', 'data', 'label', 'tautan'];
  const MENU = {
    about: { nama: 'About', wujud: 'Mode Siaga', bentuk: KARTU },
    profile: { nama: 'Profile', wujud: 'Mode Robot', bentuk: KARTU },
    portfolio: { nama: 'Portfolio', wujud: 'Mode Antena', bentuk: ['karya', 'kapsul'] },
    contact: { nama: 'Contact', wujud: 'Modul Lepas', bentuk: KARTU },
    multiverse: { nama: 'Multiverse', wujud: 'Mode Kaki Mecha', bentuk: ['kapsul', 'ajakan'] },
    shoutbox: { nama: 'Shoutbox', wujud: 'Mode Bintang', bentuk: KARTU },
  };
  const BIDANG = ['judul', 'isi', 'tautan', 'peran', 'tahun', 'teknologi', 'robot', 'gambar'];
  const buat = (tag, kelas, ...isi) => { const e = document.createElement(tag); if (kelas) e.className = kelas; e.append(...isi); return e; };
  const wadah = (menu) => document.querySelector(`[data-konten="${menu}"]`);
  const lanjut = (menu) => document.querySelector(`[data-konten-lanjut="${menu}"]`) || wadah(menu);
  const kecil = (menu) => document.querySelector(`.pod[data-menu="${menu}"] small`);
  const ajakan = () => document.querySelector('[data-halaman="masuk"] .ajakan');
  const aman = (teks) => { try { const u = new URL(teks); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };

  /** Membaca isi bawaan dari index.html menjadi daftar yang bisa diubah. */
  function baca(menu) {
    const hasil = []; const t = (e) => (e ? e.textContent.trim() : '');
    if (kecil(menu)) hasil.push({ bentuk: 'kapsul', isi: t(kecil(menu)) });
    if (menu === 'multiverse') hasil.push({ bentuk: 'ajakan', isi: t(ajakan()) });
    for (const w of new Set([wadah(menu), lanjut(menu)])) {
      for (const e of w ? w.children : []) {
        if (e.tagName === 'H1') hasil.push({ bentuk: 'pembuka', judul: t(e), isi: '' });
        else if (e.className === 'pembuka') hasil[hasil.length - 1].isi = t(e);
        else if (e.tagName === 'H2') hasil.push({ bentuk: 'teks', judul: t(e), isi: '' });
        else if (e.className === 'alur-kunci') for (const li of e.children) hasil.push({ bentuk: 'langkah', judul: t(li.querySelector('b')), isi: t(li.querySelector('span')) });
        else if (e.className === 'data-robot') for (const d of e.children) hasil.push({ bentuk: 'data', judul: t(d.querySelector('dt')), isi: t(d.querySelector('dd')) });
        else if (e.className === 'label-teknologi') for (const li of e.children) hasil.push({ bentuk: 'label', judul: t(li) });
        else if (e.className === 'kemampuan') for (const li of e.children) hasil.push({ bentuk: 'poin', judul: t(li.querySelector('b')), isi: t(li.lastChild) });
        else if (e.className === 'tautan') for (const a of e.querySelectorAll('a')) hasil.push({ bentuk: 'tautan', judul: t(a.querySelector('b')), isi: t(a.querySelector('span')), tautan: a.getAttribute('href') });
      }
    }
    return hasil;
  }

  const DAFTAR = { langkah: ['ol', 'alur-kunci'], poin: ['ul', 'kemampuan'], data: ['dl', 'data-robot'], label: ['ul', 'label-teknologi'], tautan: ['ul', 'tautan'] };
  function butir({ bentuk, judul = '', isi = '', tautan = '' }) {
    if (bentuk === 'data') return buat('div', '', buat('dt', '', judul), buat('dd', '', isi));
    if (bentuk === 'label') return buat('li', '', judul);
    if (bentuk === 'poin') return buat('li', '', ...(judul ? [buat('b', '', judul), ' '] : []), isi);
    if (bentuk === 'langkah') return buat('li', '', buat('b', '', judul), buat('span', '', isi));
    const url = aman(tautan); if (!url) return null;
    const a = buat('a', '', buat('b', '', judul || new URL(url).hostname), buat('span', '', isi)); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return buat('li', '', a);
  }

  /** Memasang isi sebuah menu. Butir sejenis yang berurutan menjadi satu daftar. */
  function pasang(menu, daftar) {
    if (!Object.hasOwn(MENU, menu)) return;
    const satu = (b) => daftar.find((d) => d.bentuk === b);
    // Keterangan lama yang tersimpan di server sama dengan bawaan sebelum situs berbahasa Inggris
    const kapsul = satu('kapsul')?.isi || ''; if (kecil(menu)) kecil(menu).textContent = kapsul === 'Karya dan proyek' ? BAWAAN.portfolio[0].isi : kapsul;
    if (menu === 'multiverse') ajakan().textContent = satu('ajakan')?.isi || '';
    const w = wadah(menu); if (!w) return;
    const buka = satu('pembuka'); const h1 = buat('h1', '', buka?.judul || MENU[menu].nama); h1.id = `judul-${menu}`; h1.tabIndex = -1;
    const atas = [h1, ...(buka?.isi ? [buat('p', 'pembuka', buka.isi)] : [])]; const bawah = []; let jenis = '';
    for (const d of daftar) {
      if (d.bentuk === 'teks') { if (d.judul) bawah.push(buat('h2', '', d.judul)); if (d.isi) bawah.push(buat('p', 'paragraf', d.isi)); } else if (DAFTAR[d.bentuk]) {
        const e = butir(d); if (!e) continue;
        if (jenis !== d.bentuk) bawah.push(buat(...DAFTAR[d.bentuk]));
        bawah[bawah.length - 1].append(e);
      } else continue;
      jenis = d.bentuk;
    }
    const l = lanjut(menu);
    if (l === w) w.replaceChildren(...atas, ...bawah); else { w.replaceChildren(...atas); l.replaceChildren(...bawah); }
  }

  const BAWAAN = Object.fromEntries(Object.keys(MENU).map((m) => [m, baca(m)]));
  /** Menyamakan seluruh halaman dengan kiriman server. Menu yang tidak ada di sana kembali ke bawaan. */
  function samakan(semua) {
    for (const m of Object.keys(MENU)) pasang(m, Array.isArray(semua?.[m]) && semua[m].length ? semua[m] : BAWAAN[m]);
  }
  // Isi terakhir diingat di perangkat (memang untuk umum), supaya kunjungan berikutnya tidak menunggu server
  const INGATAN = 'veronica.konten';
  function ingat(semua) { try { localStorage.setItem(INGATAN, JSON.stringify(semua)); } catch { /* penyimpanan dimatikan */ } }
  try { const lama = JSON.parse(localStorage.getItem(INGATAN)); if (lama && typeof lama === 'object') samakan(lama); } catch { samakan({}); }

  /** Portfolio untuk umum, dalam bentuk isi item brankas. */
  const keItem = (k) => ({ judul: k.judul, username: k.peran, url: k.tautan, catatan: k.isi, tahun: k.tahun, teknologi: k.teknologi, robot: k.robot, gambar: k.gambar });
  const lengkap = (u) => (u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? `https://${u}` : u);
  const dariItem = (i) => ({ bentuk: 'karya', judul: i.judul, peran: i.username, tautan: lengkap(i.url), isi: i.catatan, tahun: i.tahun || '', teknologi: i.teknologi || '', robot: i.robot || '1', gambar: i.gambar || '' });
  return { BENTUK, MENU, BIDANG, BAWAAN, pasang, samakan, ingat, keItem, dariItem };
})();
