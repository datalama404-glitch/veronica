# Panduan memasang VERONICA

Ada dua bagian: server di Google (langkah A), lalu tampilan di GitHub Pages (langkah B).

## Sebelum mulai

- Aktifkan **verifikasi 2 langkah** di akun Google dan GitHub yang dipakai. Siapa pun yang bisa mengubah `app.js` di GitHub bisa mencuri master password saat diketik, sekuat apa pun enkripsinya.
- Repo GitHub-nya publik, jadi isinya bisa dibaca orang. `PRD.md` sengaja tidak diunggah (lihat `.gitignore`). Tidak ada password di dalamnya.
- Jangan simpan `Config.gs` asli di folder ini. Isinya cukup di Apps Script.

## A. Server di Google

1. Buka https://sheets.new dan beri nama, misalnya `VERONICA DATA`. **Jangan dibagikan** ke siapa pun.
2. Salin ID spreadsheet dari alamatnya, yaitu bagian di antara `/d/` dan `/edit`.
3. Buka https://script.new dan beri nama `VERONICA`.
4. Hapus isi `Code.gs`, lalu tempel seluruh isi `gas/Code.gs`.
5. Klik **+** di samping Files, pilih **Script**, beri nama `Config`. Tempel isi `gas/Config.contoh.gs`.
6. Isi `SPREADSHEET_ID` dengan ID dari langkah 2.
7. Isi `PEPPER` dengan teks acak. Buat lewat PowerShell:

   ```
   [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
   ```

   Simpan salinannya di tempat aman. **Kalau PEPPER hilang atau berubah, semua user tidak bisa login.**

8. Simpan (`Ctrl+S`). Pilih fungsi **setup** di bagian atas, lalu klik **Run**.
   - Google meminta izin. Pilih akun Anda. Kalau muncul "Google hasn't verified this app", klik **Advanced**, lalu **Go to VERONICA**. Ini wajar karena aplikasinya buatan Anda sendiri.
   - Hasilnya: sheet `USERS`, `ITEM`, dan `LOG` muncul di spreadsheet.
9. Klik **Deploy → New deployment**. Klik ikon gerigi, pilih **Web app**, lalu isi:
   - Execute as: **Me**
   - Who has access: **Anyone** (bukan "Anyone with Google account")
10. Klik **Deploy**, lalu salin **Web app URL** yang berakhiran `/exec`.
11. Tempel URL itu ke baris `API_URL` di `web/app.js`:

    ```js
    const API_URL = "https://script.google.com/macros/s/.../exec";
    ```

12. Periksa dari folder `veronica`:

    ```
    node tests/cek-online.js
    node tests/siap-rilis.js
    ```

    Keempat baris pertama harus `OK`, dan yang kedua `Siap dipublikasikan.`

## B. Tampilan di GitHub Pages

Repo: https://github.com/datalama404-glitch/veronica (publik). Alamat web: https://datalama404-glitch.github.io/veronica/

1. Di repo itu, **Settings → Pages → Source** diisi **GitHub Actions** (cukup sekali).
2. Unggah perubahan dari folder `veronica`:

   ```
   git add .
   git status
   git commit -m "Tulis perubahannya di sini"
   git push github main
   ```

   - Di hasil `git status`, pastikan `gas/Config.gs` tidak ada.
   - Alamat email di commit bisa dilihat publik, jadi repo ini memakai alamat samaran `...@users.noreply.github.com`.
3. Buka tab **Actions** dan tunggu tanda centang hijau. Tes dijalankan dulu, dan publikasi dibatalkan kalau ada yang gagal.

Repo GitLab (`git push origin main`) hanya cadangan kode. `.gitlab-ci.yml` baru bisa menerbitkan web kalau verifikasi akun GitLab sudah selesai.

## C. Membuat akun

1. Di Apps Script, pilih fungsi **bukaPendaftaran**, lalu **Run**.
2. Buka alamat VERONICA, daftarkan akun Anda, lalu minta anggota tim mendaftar.
3. Setelah semua selesai, jalankan **tutupPendaftaran**.

Untuk menonaktifkan user, ubah kolom `aktif` di sheet USERS menjadi `0`. Jangan mengubah kolom lain.

## D. Uji di HP

- [ ] Halaman Masuk tampil rapi dan bisa masuk
- [ ] Tambah item, tutup browser, masuk lagi, item masih ada
- [ ] Salin password, tempel di aplikasi lain, lalu kembali ke VERONICA: clipboard dikosongkan
- [ ] Tinggalkan VERONICA lebih dari 2 menit, lalu kembali: brankas terkunci
- [ ] Tombol kembali di form item kembali ke daftar, tidak keluar dari VERONICA
- [ ] Unduh cadangan, lalu pulihkan (hasilnya "sudah ada")
- [ ] Item yang ditambah di HP muncul di PC setelah masuk ulang

Pakai data contoh dulu. Simpan password asli setelah semuanya lolos, lalu langsung unduh cadangan.

## E. Memperbarui

### Devel dan production

|               | Devel                              | Production                               |
| ------------- | ---------------------------------- | ---------------------------------------- |
| Alamat        | `http://localhost:8123`            | situs di GitHub Pages                    |
| Menjalankan   | `node tests/server-lokal.js`       | terbit sendiri setelah push ke GitHub    |
| `gas/Code.gs` | dipakai otomatis begitu disimpan   | ditempel di Apps Script, lalu versi baru |
| Data          | `data-lokal.json` di komputer ini  | Google Sheets                            |

Akun dan isinya terpisah. Coba dulu di devel, baru push. Devel ditandai tulisan "devel" di samping nomor versi. Pakai data contoh saja di devel: `data-lokal.json` tidak ikut git, tetapi juga tidak ikut dicadangkan.


| Yang berubah            | Yang dilakukan                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| File di `web/`          | Naikkan nomor versi di bagian `footer` pada `web/index.html`, lalu commit dan push. Publikasi berjalan otomatis.                           |
| `gas/Code.gs`           | Tempel ulang di Apps Script, simpan, lalu **Deploy → Manage deployments → Edit (pensil) → Version: New version → Deploy**. URL tetap sama. |
| `Config` di Apps Script | Jangan ditimpa.                                                                                                                            |

Jangan pakai **New deployment** saat memperbarui, karena URL-nya akan berubah.

### Naik ke versi 1.9.0 (Konten situs)

Tempel `Code.gs`, simpan, jalankan `setup`, lalu deploy versi baru seperti di tabel. Sheet `KONTEN` dibuat, dan akun tertua menjadi admin kalau belum ada admin. Langkah ini sudah mencakup versi 1.8.0.

### Naik ke versi 1.8.0 (No. HP dan email di Shoutbox)

Tempel `Code.gs`, simpan, jalankan `setup`, lalu deploy versi baru seperti di tabel. Kolom `hp` dan `email` ditambahkan di sheet `PESAN`; pesan lama tidak berubah.

### Naik ke versi 1.7.0 (Shoutbox)

Setelah `Code.gs` ditempel dan disimpan, sebelum deploy versi baru:

1. Di editor Apps Script pilih fungsi `setup`, klik **Run**. Sheet `PESAN` dibuat; data lama tidak berubah.
2. Pilih fungsi `tetapkanAdmin`, klik **Run**. Akun tertua menjadi admin Shoutbox. Periksa di log bahwa username yang tertulis memang milikmu.
3. Deploy versi baru seperti di tabel di atas.

## F. Kalau ada masalah

| Gejala                                     | Penyebab yang paling mungkin                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| "Tidak bisa menghubungi server"            | Akses deployment bukan **Anyone**, atau `API_URL` salah. Jalankan `node tests/cek-online.js`.   |
| "Terjadi kesalahan di server"              | `Config` belum benar atau `setup()` belum dijalankan. Lihat menu **Executions** di Apps Script. |
| "Permintaan tidak valid" setelah pembaruan | `Code.gs` belum di-deploy sebagai versi baru.                                                   |
| "Pendaftaran sedang ditutup"               | Jalankan `bukaPendaftaran`.                                                                     |
| Semua user tidak bisa login                | PEPPER berubah. Kembalikan nilai lama.                                                          |
| Actions gagal di `siap-rilis.js`           | Baca pesannya, biasanya `API_URL` belum diisi.                                                  |
| Halaman masih versi lama                   | Tunggu sekitar 10 menit atau tekan `Ctrl+F5`.                                                   |
