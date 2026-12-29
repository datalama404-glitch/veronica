# Changelog VERONICA

## 2026-12-29: Versi 1.2.0

- Menu Portfolio menampilkan delapan robot berbeda (Veronica, Rampart, Bastion, Nova, Titan, Viper, Orbit, Kraken) yang berputar pelan membentuk lingkaran dan berhenti saat didekati mouse (`web/galeri.js`, bentuknya di `web/robot.js`).
- Robot yang diklik melesat keluar, kembali dari kiri, lalu membuka isinya: gambar, tahun, peran atau klien, teknologi, alamat, dan deskripsi. Yang belum diisi menampilkan "Soon". Satu robot bisa memuat beberapa portfolio.
- Tombol "Kunci" di kepala halaman berganti nama menjadi "Logout". Fungsinya sama: kunci enkripsi dihapus dari memori.
- Menu "Login" berganti nama menjadi "Assignments", tempat mengisi portfolio. Jenis item Login untuk password tetap ada di dalamnya.
- Gambar portfolio dikecilkan di browser (paling besar 25.000 karakter base64) lalu ikut dienkripsi bersama itemnya. Digambar ke kanvas, jadi CSP tidak dilonggarkan. Server tidak berubah.
- `alat/panggang-cahaya.js` menghitung kedelapan robot sekaligus. Jalankan ulang kalau `robot.js` berubah.

## 2026-12-29: Versi 1.1.0

- Menu dan jenis item "Wi-Fi" diganti "Portfolio": judul, peran atau klien, alamat situs, dan catatan. Item Wi-Fi lama (termasuk di file cadangan) dibaca sebagai Login, isinya tetap utuh.

## 2026-12-29: Tampilan cetak biru Stark

- Halaman Masuk dan Daftar mengikuti gambar cetak biru dari pemilik: kapal VERONICA, tampak samping, dan bingkai bersudut potong.
- Panel otorisasi: status Siap, Memproses, atau Gagal. Reaktor terisi saat username dan master password diisi, lalu berputar bersama kapal selama proses masuk. Animasi mati kalau perangkat meminta gerakan dikurangi.
- Kotak "Pemeriksaan sistem" (`web/sistem.js`) berisi hasil sungguhan: uji AES-GCM dan PBKDF2 di browser, jalur data, dan status jaringan. Tidak membaca isian dan tidak mengirim apa pun.
- Latar belakang: kisi berlapis, jejak sirkuit, mistar, cincin berputar di belakang kapal, dan jam.
- Seluruh aplikasi memakai warna gelap yang sama. Alur dan enkripsi tidak berubah.
- Logo Stark Industries tidak dipakai, supaya halaman publik tidak tampak meniru merek lain.
- Kapal utama menjadi objek 3D (`web/kapal3d.js`): mengikuti mouse, bisa diputar dengan diseret, lalu kembali ke posisi awal. Ditulis dengan WebGL bawaan browser, tanpa Three.js, supaya tidak ada kode pihak ketiga di halaman master password dan CSP tetap ketat.
- Bentuk dan warna kapal 3D mengikuti foto dari pemilik: empat modul lapis baja merah dan perak mengelilingi inti reaktor, dengan empat pendorong di antaranya. Saat dibuka, kapal tergambar sebagai cetak biru lalu berubah menjadi berwarna.
- Tanpa WebGL, yang tampil gambar diam `kapal.svg`. Kalau perangkat meminta gerakan dikurangi, kapal hanya bergerak saat diseret.
- Gambar kapal ditelusuri ulang menjadi garis vektor tipis. Panah dan angka ukuran dihilangkan.
- File baru: `kapal3d.js`, `sistem.js`, `latar.svg`, `cincin-luar.svg`, `cincin-dalam.svg`, `panah.svg`, `segi-enam.svg`, `lengkung.svg`, `lengkung-tepi.svg`, `alur-menu.svg`, `bingkai-kaca.svg`, `landasan.svg`, `bingkai-logam.svg`, `kapal.svg`, `kapal-samping.svg`, `bingkai.svg`, `bingkai-luar.svg`. File ilustrasi dan gelombang lama dihapus.
- Mengikuti tiga contoh antarmuka gim dari pemilik, warnanya tetap biru: panel kaca miring di halaman masuk, dinding segi enam, dan garis pindai.
- Isi brankas mengikuti contoh kerangka logam dari pemilik: kepala halaman melengkung, kategori mengikuti lengkungannya beserta jumlah item, dan kapal 3D di sampingnya. Dua pelat menunjukkan jumlah item dan jumlah password login yang lemah.
- Kepala halaman dan menu kategori digambar ulang sebagai satu lengkungan yang tidak ikut melebar di layar besar. Kategori sekarang satu pilihan: Favorit menampilkan semua favorit, tidak lagi digabung dengan jenis item.
- Kepala halaman dan menu kategori menjadi kaca tembus pandang dengan garis merah berpendar.
- Kaki halaman baru setelah masuk: cermin dari lengkungan kepala, berisi nomor versi (1.0.0), hasil pemeriksaan sistem, tanggal, dan jam.
- Saat kategori diklik, kapal terbang ke panel, berubah bentuk seperti robot, panel terbuka dengan isi kategori itu, lalu kapal kembali ke landasan. Tiap kategori punya bentuk sendiri. Mati kalau perangkat meminta gerakan dikurangi.
- Rumah kapal menjadi panggung gelap mengikuti contoh dari pemilik (`landasan.svg`): sorot lampu, cincin merah menyala di lantai, pantulan kapal, dan nama mode sesuai bentuknya. Cincin meredup saat kapal terbang dan berdenyut saat lepas landas dan mendarat.
- Keempat knalpot kapal menyemburkan api yang berkedip, di halaman masuk dan isi brankas. Api memanjang saat kapal terbang, mengecil setelah 5 menit tanpa sentuhan, dan diam kalau perangkat meminta gerakan dikurangi.
- Halaman Masuk dan Daftar memakai landasan bercincin merah yang sama, ditambah lantai berkisi, percikan bara (`bara.svg`), garis neon di panel, dan tombol merah. Saat memproses, api memanjang dan cincin berdenyut. Setelah berhasil masuk, kapal turun dari atas dan mendarat di landasan.
- Kolom kiri dan form di halaman Masuk dan Daftar mengikuti contoh showroom dari pemilik: tab miring Masuk/Daftar, hasil pemeriksaan sistem dengan label miring, dan enam tombol segi enam untuk mengganti wujud kapal. Pengukur di samping nama isian penuh setelah isiannya sah. Di HP hanya nama, kapal, dan form yang tampil.
- Di halaman Masuk dan Daftar, bagian kapal yang ditunjuk mouse menyala dan namanya muncul dengan garis penunjuk. Kalau diklik, cetak biru 3D bagian itu dan penjelasannya tampil di kolom kiri; di layar kecil tampil di atas kapal.
- Efek suara (`web/suara.js`) untuk tombol, galat, ganti wujud, terbang, dan mendarat. Pembuka web, berhasil masuk, ganti wujud, dan klik part memakai rekaman dari pemilik (`suara-*.mp3`, CSP ditambah `media-src 'self'`); sisanya dibuat oleh Web Audio. Bisa dimatikan lewat ikon speaker, dan pilihannya diingat. Mengetik tidak bersuara supaya panjang password tidak terdengar.
- Permukaan kapal dibuat lebih nyata: garis tepi hitam diganti sambungan tipis, lengkungan dihaluskan, baja dan cat merah memantulkan lampu studio, dan api menerangi bagian di sekitarnya.
- Kapal digambar dengan teknik gim: cahaya celah hasil ray tracing (dihitung sekali oleh `alat/panggang-cahaya.js`, disimpan di `web/cahaya.js`), bayangan langsung dari lampu utama, logam PBR dengan noda dan goresan, pijar (bloom), pantulan lantai yang makin jauh makin kabur, dan warna film. Kalau komputer lambat, ketajaman turun sendiri. Setiap kali bentuk kapal diubah, jalankan ulang `node alat/panggang-cahaya.js`.
- Publikasi memakai GitHub Pages (`.github/workflows/publikasi.yml`). GitLab menahan pipeline sampai akun diverifikasi, jadi repo di sana hanya cadangan kode. `PRD.md` tidak ikut diunggah.
- Server Google asli terpasang: `API_URL` diisi, `cek-online.js` 4 dari 4 OK, `siap-rilis.js` siap dipublikasikan.
- Musik latar milik pemilik (`web/musik.mp3`) diputar pelan dan berulang di semua halaman, mulai klik pertama; mengecil sebentar saat suara berhasil masuk berbunyi. Tombol speaker bernada mematikan musik saja; tombol speaker biasa mematikan semua suara. Pilihan diingat, dan musik berhenti selama tab ditinggal.
- Panel daftar dibuat tembus pandang (`bingkai-kaca.svg`).
- Rincian item muncul di bawah kapal saat item ditunjuk, pada layar lebar. Password dan nomor kartu tidak ditampilkan di Rincian, hanya kekuatan password. Panel dikosongkan saat brankas dikunci.
- Form item, Pengaturan, dan dialog memakai bingkai yang sama. Pengaturan menjadi dua kolom di PC.

Perbaikan bug:

- Jawaban dialog konfirmasi (hapus item, buang perubahan, masuk ulang) kadang terlambat setengah detik atau terbawa ke pertanyaan berikutnya, karena menunggu event `close` dari browser. Sekarang diambil langsung dari tombol.

## 2026-12-29: Ganti nama BRANKAS menjadi VERONICA

- Nama di tampilan, judul halaman, pesan, dokumen, dan nama repo yang disarankan.
- Penanda turunan kunci, format cadangan, dan setelan browser ikut berganti. Cadangan dari versi uji sebelumnya tidak bisa dipulihkan lagi. Setelah rilis, penanda ini tidak boleh diubah.
- Kata "brankas" tetap dipakai sebagai kata biasa untuk isi yang terkunci.

## 2026-12-29: Tahap 4, persiapan rilis

- `docs/PANDUAN-DEPLOY.md`: langkah Google, GitHub Pages, pembuatan akun, uji HP, dan pembaruan.
- `.github/workflows/pages.yml`: menjalankan tes, lalu mempublikasikan `web/`. Versi action dikunci ke commit.
- `tests/siap-rilis.js` (pemeriksaan sebelum publikasi) dan `tests/cek-online.js` (memeriksa Web App yang sudah di-deploy).
- CSP final: ditambah Trusted Types, sehingga penulisan HTML mentah oleh script ditolak browser yang mendukungnya.

Perbaikan bug:

- Respons server yang lambat bisa menutup halaman atau form lain yang sudah dibuka pengguna. Sekarang hasilnya hanya memengaruhi halaman asalnya.
- Pesan gagal simpan dan gagal hapus tidak terlihat, karena muncul di dalam panel generator yang tertutup.
- Item yang ditambah selagi daftar dimuat bisa hilang dari tampilan sampai dimuat ulang.
- Halaman dibekukan selama ganti master password, supaya tidak ada item yang tersimpan dengan kunci lama.

## 2026-12-29: Tahap 3, cadangan, ganti master password, aktivitas

- `gas/Code.gs`: `imporItem`, `gantiMaster`, `catatEkspor`, `daftarLog`. Struktur sheet tidak berubah, `setup()` tidak perlu dijalankan ulang.
- `web/`: halaman Pengaturan berisi unduh dan pulihkan cadangan, ganti master password, dan aktivitas akun.

Keputusan teknis:

- `gantiMaster` juga meminta bukti master password lama, supaya token curian saja tidak cukup. Percobaan salah ikut dihitung ke batas 5 kali.
- `gantiMaster` ditolak kalau ada item yang berubah di perangkat lain (dicek lewat `ivLama`). Kalau penulisan gagal di tengah, isi lama dikembalikan.
- Sesi terikat ke hash login, jadi semua perangkat harus masuk lagi setelah master password diganti.
- File cadangan berdiri sendiri: dibuka dengan master password saat cadangan dibuat, tanpa server.
- Memulihkan cadangan hanya menambah. Item yang isinya sama persis dilewati.
- Item yang sudah dihapus tidak ikut dienkripsi ulang. Setelah master password diganti, item itu tidak bisa dipulihkan lagi dengan mengosongkan kolom `dihapus`.

## 2026-12-29: Tampilan baru Masuk dan Daftar

- Mengikuti contoh gambar pemilik: gradasi toska ke biru, tepi bergelombang, ilustrasi, isian berbentuk kapsul. Responsif untuk PC dan HP.
- Warna seluruh aplikasi ikut disesuaikan. Merah kini hanya untuk pesan kesalahan dan hapus.
- `tests/server-lokal.js` mengizinkan halaman dibingkai (untuk simulator HP). `web/app.js` tetap menolaknya.
- File baru: `ilustrasi.svg`, `gelombang-bawah.svg`, `gelombang-samping.svg`.

## 2026-12-29: Tahap 2, brankas

- `gas/Code.gs`: `daftarItem`, `simpanItem`, `hapusItem` (soft delete). Struktur sheet tidak berubah, `setup()` tidak perlu dijalankan ulang.
- `web/`: daftar item, pencarian dan filter, form item, generator password, indikator kekuatan, salin dengan pengosongan clipboard 30 detik, kunci otomatis, halaman Pengaturan.

Keputusan teknis:

- Respons galat sesi membawa `kode: "SESI"`. Tampilan lalu meminta master password tanpa membuang isian form.
- Kunci otomatis: 5 menit tanpa aktivitas, atau tab tersembunyi 1-5 menit (bawaan 2, disimpan di localStorage per perangkat).
- Isian form yang belum disimpan ikut terbuang saat brankas dikunci otomatis. Ada peringatan 30 detik sebelumnya.
- Clipboard hanya bisa dikosongkan saat halaman VERONICA aktif. Kalau tidak aktif, dikosongkan begitu pengguna kembali.
- Password tidak ikut dicari, dan nomor kartu tidak tampil di daftar.
- Batas: 2.000 item per user, 45.000 karakter ciphertext per item.
- Kalau item yang sama diubah di dua perangkat, simpanan terakhir yang berlaku.

## 2026-12-29: Tahap 1, fondasi

- `gas/Code.gs`: `setup()`, router whitelist, `prelogin`, `daftar`, `login`, `logout`, batas 5 kali gagal per 15 menit, sesi 30 menit, LOG.
- `web/`: halaman Daftar dan Masuk, kripto PBKDF2 + HKDF + AES-GCM, CSP tanpa CDN (CSS ditulis sendiri, tanpa Bootstrap).
- `tests/`: tes Node dengan tiruan layanan Google, dan `server-lokal.js` untuk mencoba tanpa Google.

Keputusan teknis:

- `DAFTAR_DIBUKA` ada di Script Properties, diubah lewat `bukaPendaftaran()` dan `tutupPendaftaran()`. Berlaku langsung tanpa deploy ulang.
- `setup()` menyimpan sidik PEPPER dan menolak jalan kalau PEPPER berubah.
- Masa sesi 30 menit dihitung sejak login dan tidak diperpanjang.
- Browser menolak iterasi di bawah 600.000 meskipun server yang memintanya.
- Username yang tidak terdaftar tidak ditulis di LOG, karena bisa jadi itu password yang salah kolom.
- LOG dipangkas otomatis setelah 5.000 baris.
- Master password minimal 8 karakter (semula 12, diturunkan atas permintaan pemilik).

Perintah: `node --test "tests/*.test.js"` dan `node tests/server-lokal.js`.
