# Panduan memasang VERONICA

Ada dua bagian: server di Google (langkah A), lalu tampilan di GitLab Pages (langkah B).

## Sebelum mulai

- Aktifkan **verifikasi 2 langkah** di akun Google dan GitLab yang dipakai. Siapa pun yang bisa mengubah `app.js` di GitLab bisa mencuri master password saat diketik, sekuat apa pun enkripsinya.
- Repo GitLab-nya publik, jadi isinya bisa dibaca orang. `PRD.md` sengaja tidak diunggah (lihat `.gitignore`). Tidak ada password di dalamnya.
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

## B. Tampilan di GitLab Pages

1. Di GitLab, buat project kosong bernama `veronica`. Pilih **Public**, dan jangan centang README.
2. Di folder `veronica`, jalankan (`EMAIL` lihat catatan di bawah):

   ```
   git init -b main
   git config user.name "datalama404"
   git config user.email "EMAIL"
   git add .
   git status
   git commit -m "VERONICA versi pertama"
   git remote add origin git@gitlab.com:datalama404/veronica.git
   git push -u origin main
   ```

   - Alamat email di commit bisa dilihat publik. Pakai alamat `...@users.noreply.gitlab.com` dari **Edit profile → Commit email** di GitLab.
   - Di hasil `git status`, pastikan `gas/Config.gs` tidak ada.
3. Buka **Build → Pipelines** dan tunggu tanda centang hijau. Tes dijalankan dulu, dan publikasi dibatalkan kalau ada yang gagal. GitLab bisa meminta verifikasi identitas akun sebelum pipeline pertama boleh berjalan.
4. Alamat webnya tertulis di **Deploy → Pages**. Kalau **Use unique domain** dimatikan di sana, alamatnya menjadi `https://datalama404.gitlab.io/veronica/`.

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

| Yang berubah            | Yang dilakukan                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| File di `web/`          | Naikkan nomor versi di bagian `footer` pada `web/index.html`, lalu commit dan push. Publikasi berjalan otomatis.                           |
| `gas/Code.gs`           | Tempel ulang di Apps Script, simpan, lalu **Deploy → Manage deployments → Edit (pensil) → Version: New version → Deploy**. URL tetap sama. |
| `Config` di Apps Script | Jangan ditimpa.                                                                                                                            |

Jangan pakai **New deployment** saat memperbarui, karena URL-nya akan berubah.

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
