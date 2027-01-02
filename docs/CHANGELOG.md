# Changelog VERONICA

## 2027-01-02: Versi 2.7.7

- Mata merah Kraken diganti satu kaca hitam melengkung berbingkai baja, senada dengan Nova. Alisnya dilepas dan lambang merah di dahinya dipendekkan supaya kacanya utuh. Taring dan rahangnya tetap.
- Mata biru Titan juga diganti kaca hitam melengkung berbingkai abu, di bawah mahkota kuningnya. Kelopak matanya dihapus karena tidak dipakai lagi; gerakan mengantuknya tetap dari kepala dan badan.

## 2027-01-02: Versi 2.7.6

- Mata oranye Nova dihapus. Wajahnya sekarang hanya kaca hitam polos yang memantulkan cahaya.

## 2027-01-02: Versi 2.7.5

- Nova dirancang ulang: bahu lebar, pinggang ramping, kaki panjang, helm bervisor oranye dengan jambul dan antena, zirah berlapis di atas rangka hitam, reaktor segi enam, dan ransel pendorong bersirip. Warnanya perak, hitam, abu, dan marun, dengan oranye sebagai aksen.
- Kendaraannya memakai warna yang sama, ditambah sayap hidung, dua sirip ekor, dan garis oranye di geladak. Pantulan merah dari cincin landasan dikurangi untuk Nova, supaya peraknya tetap perak.
- Sikap berdiri, jongkok, dan memegang kartu disesuaikan dengan badan barunya. Adegan GAMA memakai model yang sama. Cahaya celahnya dihitung ulang (`node alat/panggang-cahaya.js 4 9`).

## 2027-01-01: Versi 2.7.4

- Tombol Hide di gambar portfolio ukuran besar menjadi pelat zirah merah 3D dengan pinggiran baja dan dua lampu biru, senada dengan bingkainya. Zoom in memakai pasangannya yang berwarna baja gelap. Keduanya menyala saat didekati dan masuk ke dalam saat ditekan.
- Gambarnya `web/bingkai-tombol.webp` dan `web/bingkai-tombol-gelap.webp`, masing-masing sekitar 5 KB, dibuat oleh `alat/panggang-bingkai.js`.

## 2027-01-01: Versi 2.7.3

- Bingkai gambar portfolio ukuran besar menjadi 3D: siku zirah merah berlapis dengan silinder hidrolik, rel pipa krom dengan garis lampu biru, kepala dengan lensa kaca, dan penjepit di kedua sisi, lengkap dengan bayangan yang jatuh ke gambarnya.
- Semuanya dihitung sekali oleh `alat/panggang-bingkai.js` dan disimpan sebagai `web/bingkai-robot.webp`, `web/bingkai-mata.webp`, dan `web/bingkai-capit.webp`, jadi di web hanya gambar biasa. Diunduh hanya kalau ada gambar portfolio yang dibuka. Bayangan filter CSS dan `web/bingkai-robot.svg` dihapus.

## 2027-01-01: Versi 2.7.2

- Gambar 3D jauh lebih ringan dengan hasil gambar yang sama. Penyebab beratnya kartu grafis, bukan JavaScript: bagian yang tertutup ikut diwarnai, dan titik modelnya dihitung berulang. Sekarang kedalaman digambar dulu lewat program ringan di `web/kapal3d.js` (`padat`, `bayangkan`), jadi hanya bagian yang terlihat yang diwarnai.
- Ketajaman tidak lagi diturunkan otomatis sampai setengah saat komputer sibuk, penyebab GAMA terlihat buram di PC. Kanvas tidak lebih kasar dari layarnya, kecuali geraknya sudah patah-patah.
- Irama gambar: paling banyak sekitar 60 per detik di layar cepat, dan 30 saat adegannya tenang dan tidak ada yang menyentuh, atau saat kartu grafisnya tidak sanggup. Adegan gerak tetap penuh.
- Bayangan di beranda dan galeri diperbarui bergiliran saat diam.

## 2027-01-01: Versi 2.7.1

- Menu Semua pindah ke paling kiri, di sebelah Assignments, tidak lagi di bawah pelat VERONICA. Papan di sisi kiri dirapatkan supaya muat. Di HP urutannya memang sudah paling kiri.
- Garis di kedua sisi pelat VERONICA dirapikan: satu sudut yang sejajar dengan tepi pelat dan tersambung ke rel, tidak lagi saling silang.

## 2027-01-01: Versi 2.7.0

- GAMA dibentuk ulang menjadi zirah tempur raksasa menurut gambar pemilik: bahu dan lengan bawah besar, kepala rendah di antara bahu, reaktor segi enam cyan, lis emas yang mengalir dari dada ke lengan dan kaki, serta mesin dan hidrolik yang terlihat di sendinya. Bentuknya dipahat sendiri di kode, bukan model dari luar.
- Kepalanya helm tempur tertutup menurut gambar pemilik, tanpa mata, hidung, dan mulut: satu kaca visor cyan lebar yang memantulkan langit, jambul tengah, pelindung pipi berkisi, modul telinga, antena, dan dagu berlambang emas.
- Pinggang sampai telapak dibangun ulang menurut gambar kaki dari pemilik, dengan pelat bersudut tajam: rok zirah depan, samping, dan belakang yang ikut paha, pelindung lutut runcing, tulang kering panjang, panel samping gelap berlubang angin emas, sayap betis, dan pelindung pergelangan yang melebar. Sepatunya baji panjang tanpa jari, berujung emas, dengan sol bertapak bergaris cahaya cyan dan pendorong di tumit. Letak sendinya tetap, jadi semua gerakan sama.
- Bahan zirah baru di `web/kapal3d.js`, hanya untuk GAMA: cat merah berlapis bening dengan kilap yang tidak rata, emas sebagai logam, cat terkelupas di tepi, debu di sepatu, pantulan awan dari bawah, cahaya tepi, dan cahaya reaktor di dada.
- Semua jurus dan menu tetap sama. Letak GAMA, sikap siaga, hantaman dua kepalan, dan orbit tinju serta pod disesuaikan dengan badan yang lebih lebar. Kilatan saat GAMA bangkit sekarang cyan dan tepat di reaktornya.
- `alat/panggang-cahaya.js`: baut, garis sambungan, dan sirip lipat GAMA tidak lagi menggelapkan pelat di bawahnya. Nomor GAMA di alat ini 12.
- Warna GAMA: merah tua sebagai warna utama, hitam di perut, paha, dan panel, silver gelap di lutut, jari, dan bahu atas, emas hanya di lis, gesper, dan lubang angin.
- Kepala dan kaki halaman disederhanakan menurut gambar pemilik: garis tipis dengan pelat nama di tengah, tanpa pita melengkung, jadi panggungnya lebih tinggi. Berlaku untuk pengunjung dan isi brankas, di PC dan HP.
- Kaki halaman satu baris: jumlah pengunjung di kiri, versi, tanggal, dan jam di tengah, keadaan sistem di kanan. Enam pemeriksaan sistem terbuka saat "System OK" ditekan; kalau ada yang gagal, namanya langsung tampil di sana dengan lampu merah.
- Menu kategori brankas menjadi papan logam yang tergantung dengan engsel di rel kepala halaman, menurut gambar pemilik. Yang dipilih merah menyala. Di PC papannya miring mengikuti rel, dengan Semua di bawah pelat VERONICA; di HP berjajar dan bisa digeser.
- Perbaikan: di HP, tulisan Multiverse kadang keluar sedikit dari tepi layar saat kapsulnya mengorbit.
- Efek suara adegan GAMA memakai rekaman dari pemilik: `suara-pesan.mp3` saat Nova dan VERONICA berkomunikasi, `suara-ubah.mp3` saat VERONICA melepas zirahnya, `suara-fusi.mp3` selama penyatuan, `suara-jet.mp3` saat meluncur, dan `suara-ledakan.mp3` saat lututnya menghantam lantai. Dipotong seperlunya, diunduh hanya saat GAMA dipanggil, dan berhenti saat adegannya dilewati.
- `suara-robot.mp3` berbunyi saat kepala GAMA menoleh mengikuti mouse ke menu. Hanya di PC, dan ikut tombol suara.
- Berkas baru: `web/rangka-atas.svg`, `web/rangka-menu.svg`, `web/papan-biru.svg`, `web/papan-merah.svg`, `web/engsel.svg`, `web/rangka-bawah.svg`, `web/rangka-bawah-kecil.svg`. Sebelas gambar kepala, kaki, dan panel pengunjung yang lama dihapus.
- `gas/Code.gs` tidak berubah.

## 2026-12-31: Versi 2.6.0

- Semua yang dilihat pengunjung berbahasa Inggris: beranda, About, Profile, Contact, Shoutbox, Portfolio, halaman masuk dan daftar, layar memuat, adegan GAMA, serta kepala dan kaki halaman. Isi brankas setelah masuk tetap berbahasa Indonesia, kecuali kepala dan kaki halaman serta nama wujud robot.
- Pesan galat dari server diterjemahkan di browser (`web/bahasa.js`, berkas baru), jadi `gas/Code.gs` tidak berubah.
- Isi menu dan portfolio yang diatur lewat Konten situs tampil apa adanya sesuai yang ditulis admin.

## 2026-12-31: Versi 2.5.0

- Halaman Masuk dan Daftar di PC mengikuti gambar pemilik: isinya berada di dua cangkang putih melengkung di tepi kiri dan kanan, dengan VERONICA di tengah.
- Tombol bulat di tiap cangkang menggeser keduanya ke tepi, supaya VERONICA terlihat utuh. Tekan lagi untuk menampilkannya. Selama tersembunyi, formulirnya juga tidak bisa dijangkau keyboard.
- Di HP tegak, formulirnya memakai cangkang yang sama dan turun ke bawah layar saat tombolnya ditekan. HP mendatar dan jendela PC yang sempit tetap memakai tampilan lama.
- Di PC cangkangnya model 3D sungguhan yang digambar WebGL (`web/cangkang.js`, tanpa library luar): tepi membulat, cat putih berlapis bening, panel merah, baut, kaca cembung dengan pantulan, dan lampu cyan dan merah di balik kaca. Cangkang dan pantulannya miring mengikuti kursor dan berayun saat disembunyikan. Saat diam tidak digambar ulang. Tanpa WebGL, gambar `web/pod.svg` yang tampil.
- Tombol Beranda (di semua halaman yang memilikinya) dan tiang di kiri dan kanan kapal memakai bahan dan cahaya yang sama dengan cangkang.
- Berkas baru: `web/cangkang.js`, `web/pod.svg`, `web/tab-beranda.webp`, `web/tiang.webp`, dan `alat/panggang-tombol.js` yang membuat kedua gambar terakhir.
- Klik kanan di halaman memunculkan "© Copyright 2026. Angga Pratama Herlambang", bukan menu browser. Kolom isian tetap memakai menu browser supaya bisa menyalin dan menempel. Ini bukan pengaman: kode halaman tetap bisa dibuka lewat pintasan browser.
- `gas/Code.gs` tidak berubah.

## 2026-12-31: Versi 2.4.0

- Menu Portfolio sekarang punya dua sesi. Gulir ke bawah (di HP: usap ke atas, atau tekan tombol "Portfolio lain") dan kedelapan robot naik keluar layar, digantikan delapan kapsul untuk portfolio lama. Gulir ke atas untuk kembali ke robot.
- Kapsulnya bulat berkaki capit. Saat disorot, kubahnya terangkat dan tabung kacanya memanjang dengan cahaya dan kilat di dalamnya. Saat diklik, kapsul terbang ke tengah dan terbelah: kubahnya terangkat ke atas kartu, badannya turun ke bawah kartu, dan kartunya terbentang di antaranya. Kartunya selalu lebih besar dari kapsul, dan lebih besar lagi kalau sudah berisi data.
- Portfolio bisa ditaruh di robot 1 sampai 8 atau kapsul 1 sampai 8 lewat formulir item dan Konten situs. Kapsul disimpan sebagai nomor 9 sampai 16.
- Di PC, tombol Pengaturan dan Logout serta tanggal dan jam di kaki halaman memakai pelat logam bercahaya: biru, dan merah untuk Logout. Ikon Pengaturan (roda gigi) dan Logout (pintu) baru, juga di HP.
- Cincin merah di bawah VERONICA sekarang bergerak: cahaya berlari mengelilinginya, ruas dalamnya berputar berlawanan arah, dan riak melebar pelan ke luar. Diam kalau perangkat meminta gerakan dikurangi.
- Penghitung pengunjung di beranda: panel dengan angka yang berputar, jumlah seluruh pengunjung dan jumlah hari ini. Satu perangkat dihitung sekali. Server hanya menyimpan angkanya (Script Property `KUNJUNGAN`), tanpa IP atau penanda perangkat, dan paling banyak menghitung 300 pengunjung per 10 menit. Panelnya baru tampil setelah `gas/Code.gs` yang baru di-deploy.
- Berkas baru: `web/tab-biru.svg` dan `web/tab-merah.svg`, pelat untuk tombol kepala dan kaki halaman.
- Berkas baru: `web/tombol-sesi.svg`, bingkai logam bercahaya untuk tombol pindah sesi.
- `gas/Code.gs` berubah: menerima nomor 9 sampai 16. Tempel dan deploy ulang supaya isi kapsul bisa ditampilkan ke pengunjung. Tanpa itu, isi kapsul tetap tersimpan di brankas, tetapi menampilkannya ke pengunjung ditolak server.

## 2026-12-31: Versi 2.3.0

- Bastion digambar ulang menurut gambar pemilik: badan merah berlapis dengan mata dan reaktor biru, bahu perunggu, dua turbin, dan dua meriam berlaras empat yang bisa lepas.
- Adegan baru saat Bastion membuka kartu: ia meloncat sambil melontarkan kedua meriamnya, lalu mendarat tegak di samping kartu. Meriamnya menukik ke bawah, menjepit tepi bawah kartu, dan mendorongnya naik. Di bahunya muncul tinju pemancar yang tersambung petir, dan cincin landasannya menjadi biru. Di HP kedua meriam menjepit tepi atas kartu.
- Titan digambar ulang menurut gambar pemilik, dengan persendian lengkap: leher, pinggang, bahu, siku, pergelangan, lutut, telapak kaki, dan kelopak mata.
- Adegan baru Titan: jongkok, meroket sambil bersalto, menendang, mendarat seperti pahlawan, memamerkan otot, lalu kehabisan tenaga dan bersandar malas di kartu sampai kartunya tersenggol. Sambil bersandar ia mengetukkan kaki, terkantuk, lalu tersentak bangun. Di HP ia rebahan di atas kartu.
- Tombol "Isi portfolio" memakai bingkai logam bercahaya yang sama dengan tombol "Kembali".
- Yang meminta gerak dikurangi di perangkatnya langsung melihat posisi akhirnya, tanpa adegan.
- `gas/Code.gs` tidak berubah.
- Viper digambar ulang menjadi pesawat tempur: hidung runcing, kokpit kaca, sirip merah, dua rudal, dan laras panjang di ujung sayap. Saat dipilih ia melesat, berputar tajam, lalu memberondong kartu dengan peluru dan dua rudal. Kartunya terbuka sepotong demi sepotong dan tersentak saat kena. Sesudah itu ia melayang dan sesekali menembak lagi.
- Orbit digambar ulang menjadi stasiun bola berkaki empat dengan mata teropong. Kedua cincinnya sekarang lentur: saat kartu terbuka, cincin merah lepas, terbuka, dan melilit kartu, lalu cincin biru masuk seperti simpai, disertai kilat listrik. Kalau kartunya sudah berisi, lilitan depannya turun ke bingkai bawah supaya tulisannya terbaca.
- Suara baru: berondongan, ledakan, dan kilat.

## 2026-12-31: Versi 2.2.0

- Rampart digambar ulang menurut gambar pemilik: lambung merah tua berpanel, reaktor bundar dengan kipas dan pipa, kisi-kisi, baut, pelat perak di sisi, dan dua roket pendorong yang bisa lepas.
- Adegan baru saat Rampart membuka kartu: kedua roketnya lepas, terbang berpilin mengelilingi lambung, lalu lengan robotnya menjepit tepi kartu dan menyangganya dengan percikan las. Kartunya terbuka dari garis tengah. Saat ditutup, jepitan dilepas dan kedua roket terpasang lagi. Di HP kedua roket berjajar di atas kartu.
- Semua kartu (menu, Portfolio, brankas, formulir item, Pengaturan, dan dialog) memakai bingkai baru: logam abu-abu bertingkat, lampu merah di sudut, garis cahaya biru di dalam, serta hiasan segi enam dan sirkuit. Tombol biasa mendapat siku cahaya di sudutnya.
- Di HP, judul "Isi brankas" dan tombol "Tambah item" tidak lagi patah menjadi dua baris.
- Di HP yang diputar mendatar, deretan kategori disembunyikan selama kartu Portfolio terbuka, supaya ruang isinya lebih tinggi.
- Berkas baru: `web/bingkai-kartu.svg`. `gas/Code.gs` tidak berubah.

## 2026-12-31: Versi 2.1.1

- Kepala dan kaki halaman di HP dan tablet (sampai lebar 1120 px) dibuat menurut dua gambar pemilik: bingkai logam terang, jendela kaca biru tembus pandang (latar halaman terlihat di baliknya), pelat logo segi enam di tengah, dan garis merah menyala. Kaki halaman adalah cerminnya, dengan lambang V di tengah. Tampilan PC tidak berubah.
- Kepala menjadi 72 px (sebelumnya 64 px) dan kaki 56 px.
- Di ukuran itu, tombol Pengaturan dan Logout menjadi ikon di dudukan kanan; Musik dan Suara di dudukan kiri. Untuk pengunjung, Musik di kiri dan Suara di kanan.
- Nama user tidak tampil di kepala halaman pada layar yang lebih sempit dari 600 px. Tulisan VERONICA di kaki halaman tidak tampil di bawah 480 px.
- Tombol "Kembali" di kartu menu, Portfolio, Assignments, dan Pengaturan memakai bingkai logam bercahaya dengan panah sirkuit, di PC dan HP.
- Semua judul di dalam kartu (menu, Portfolio, brankas, Pengaturan, dan dialog) berhuruf besar warna cahaya, dengan siku dan titik menyala di kirinya. Di Portfolio, "Kembali ke formasi" disingkat menjadi "Kembali".
- Berkas baru: `web/nav-sisi.svg`, `web/nav-tengah.svg`, `web/nav-pod.svg`, `web/kaki-sisi.svg`, `web/kaki-tengah.svg`, `web/bingkai-kembali.svg`, dan `web/panah-kembali.svg`. `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 2.1.0

- GAMA lebih tinggi menurut masukan pemilik: paha, betis, dan sepatunya lebih panjang dan besar, sehingga kakinya kini sekitar separuh tinggi badan. Lengannya ikut lebih panjang. Bentuk badan dan kepalanya tetap.
- Perisai emas di sisi luar lengan bawah, ikut lepas bersama tinju roket.
- Letak dan ukuran GAMA di beranda, di samping kartu, dan di adegan penyatuan disesuaikan dengan tubuh barunya.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 2.0.0

- Mode GAMA. Tekan logo VERONICA di kepala beranda: Nova datang dan memanggil VERONICA, VERONICA melepaskan ketujuh belas bagiannya, semuanya terbang mengejar Nova, lalu mengunci satu per satu (kaki, pinggang, dada, lengan, bahu, kepala) menjadi GAMA. GAMA turun menembus atmosfer dan awan, dan beranda berganti menjadi dunia awan. Adegannya 29 detik, bisa dilewati dengan tombol "Lewati" atau Esc.
- Kepala GAMA mengikuti lembar rancangan pemilik: visor merah menyala berbentuk V, empat antena, bulatan telinga, masker baja, dan rahang merah.
- Badan, lengan, dan kaki GAMA juga mengikuti lembar rancangan pemilik: zirah merah berbingkai emas, inti reaktor segi enam, ransel pendorong, lengan bawah beroket dengan sirip lipat, dan roket betis yang bisa dilepas.
- Tekan logo sekali lagi untuk kembali ke VERONICA. Pilihan mode tidak disimpan: setelah halaman dimuat ulang, beranda mulai dari VERONICA.
- Keenam menu ikut terbang selama adegan dan berfungsi sama di kedua mode. Di mode GAMA, setiap menu punya jurus sendiri:
  - About: bola ditangkap dan dihantamkan ke reaktor, lalu GAMA melompat ke samping kartu.
  - Profile: roket betis mengangkat GAMA ke langit, lalu ia menghentak turun.
  - Portfolio: semua sirip terbuka dan GAMA terbang berputar menjauh.
  - Contact: tinju roket. Lengan bawah lepas di siku, menjemput bola menu, lalu terpasang lagi.
  - Multiverse: kedua tinju roket mengitari tubuh, lalu pandangan masuk ke reaktor.
  - Shoutbox: kedua roket betis lepas, mengitari tubuh, lalu mengunci lagi.
- Model GAMA baru dibuat saat pertama kali dipanggil, jadi beranda biasa tidak bertambah berat. Kalau perangkat meminta gerakan dikurangi, modenya langsung berganti tanpa adegan. Tanpa WebGL, tombolnya tidak ada.
- Berkas baru: `web/gama.js` (tubuh dan sikap), `web/fusi.js` (adegan), `web/cahaya-gama.png`, `web/dunia-awan.webp`, `web/awan-tengah.webp`, `web/awan-depan.webp`, `web/awan-gumpal.webp`. Kalau bentuk GAMA di `web/gama.js` berubah, jalankan `node alat/panggang-cahaya.js 11`.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 1.12.0

- Gambar portfolio dibuka oleh bola robot seperti di menu utama: bola keluar dari gambar, terbang ke tengah, membuka zirahnya, lalu gambarnya membesar. Saat ditutup, bingkainya kembali menjadi bola, mengecil, lalu hilang.
- Kalau perangkat meminta gerakan dikurangi, gambar langsung terbuka dan tertutup.
- `web/bola-robot.webp` dipotret dari kapsul menu di `web/robot.js`; kalau bentuk kapsulnya berubah, gambar ini perlu dipotret ulang.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 1.11.0

- Gambar portfolio bisa diklik untuk dilihat besar dalam bingkai robot, oleh pengunjung maupun setelah login. Tutup dengan tombol, Esc, atau klik di luar gambar.
- Di layar kecil ada tombol "Dekatkan" untuk melihat detail gambar pada ukuran aslinya, lalu digeser.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 1.10.0

- Portfolio admin bisa langsung tampil ke pengunjung tanpa login: ada toggle "Public" di formulir item (nyala untuk portfolio baru) dan di panel robot. Yang public bertanda di daftar.
- Portfolio lama yang belum tampil diberi tahu di Assignments, dan bisa ditampilkan sekaligus.
- Mengubah atau menghapus portfolio di brankas ikut mengubah salinan untuk pengunjung. Salinan itu tidak terenkripsi dan tidak memuat password.
- Portfolio untuk pengunjung dimuat sejak situs dibuka dan dicoba ulang kalau server gagal menjawab.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Server devel

- `tests/server-lokal.js` menyimpan datanya di `data-lokal.json` (tidak ikut git), jadi akun dan isi devel tetap ada setelah dijalankan ulang.
- `gas/Code.gs` yang berubah langsung dipakai server devel. Kalau kodenya salah, yang lama tetap jalan.
- Nomor versi di devel diberi tanda "devel". Situs production tidak berubah.

## 2026-12-30: Versi 1.9.0

**`gas/Code.gs` berubah.** Pasang ulang di Apps Script, jalankan `setup` (membuat sheet `KONTEN`), lalu deploy versi baru.

- Diperbaiki: item tidak bisa disimpan ("teks.normalize is not a function") dan item lama tidak bisa dibuka di 1.7.1 dan 1.8.0. Penyebabnya dua fungsi bernama sama; datanya tidak rusak. Sekarang ada tes yang mencegah nama fungsi bertabrakan.
- Konten situs: di menu Assignments, admin bisa menambah, mengubah, mengurutkan, dan menghapus isi About, Profile, Portfolio, Contact, Multiverse, dan Shoutbox. Perubahannya langsung tampil ke pengunjung tanpa push.
- Portfolio untuk pengunjung sekarang diatur dari sana, bisa disalin dari portfolio di brankas. `web/portfolio-publik.js` dan tombol "Unduh portfolio publik" dihapus.
- Isi menu disimpan di sheet `KONTEN` tanpa enkripsi karena memang untuk umum. Selama belum diatur, isi bawaan yang tampil.
- `setup` menetapkan akun tertua sebagai admin kalau belum ada admin.
- Server lokal: akun pertama otomatis menjadi admin.

## 2026-12-30: Versi 1.8.0

**`gas/Code.gs` berubah.** Pasang ulang di Apps Script, jalankan `setup` (menambah kolom `hp` dan `email` di sheet `PESAN`), lalu deploy versi baru.

- Shoutbox punya isian No. HP dan email, keduanya opsional. Isinya diperiksa di server, hanya terlihat oleh admin di Tinjau pesan, dan tidak pernah dikirim ke pengunjung lain.
- `setup` bisa melengkapi kolom baru di sheet lama tanpa mengubah datanya.

## 2026-12-30: Versi 1.7.1

- Tombol Beranda di portfolio tamu kembali tepat di bawah logo (di 1.7.0 menutupi tulisan VERONICA di layar lebar).
- Shoutbox: pesan yang baru dikirim langsung terlihat oleh pengirimnya dengan tanda "Menunggu ditinjau". Orang lain tetap baru melihatnya setelah disetujui admin.
- Daftar pesan pengunjung punya scrollbar sendiri; formulirnya tetap di tempat.
- `gas/Code.gs` tidak berubah.

## 2026-12-30: Versi 1.7.0

**`gas/Code.gs` berubah.** Pasang ulang di Apps Script, jalankan `setup` lalu `tetapkanAdmin`, dan deploy versi baru (lihat PANDUAN-DEPLOY.md, bagian E).

Server:
- Shoutbox: pengunjung meninggalkan pesan tanpa akun. Pesan masuk ke sheet baru `PESAN` berstatus `tunggu` dan baru terlihat setelah disetujui admin di Pengaturan. Tidak ada sheet lama yang berubah.
- Nama dan isi pesan diperiksa di server: panjang, jenis karakter, karakter tersembunyi, HTML atau kode, tautan, email, dan nomor telepon. Browser selalu menampilkannya sebagai teks biasa. Disimpan sebagai teks, jadi rumus Google Sheets tidak berjalan.
- Anti-spam: teka-teki hitungan bertanda tangan, sekali pakai, dan makin berat saat ramai; kolom jebakan bot; penolakan pesan yang sama; maksimal 15 pesan per 10 menit dan 200 antrean.
- Login: setelah 20 kali gagal dari akun mana pun dalam 15 menit, setiap percobaan harus menyelesaikan teka-teki. Kunci 15 menit per akun setelah 5 kali gagal tetap ada. Pendaftaran dibatasi 20 akun per jam.
- Admin ditetapkan dari editor Apps Script, dan diperiksa server di setiap permintaan. Admin tetap tidak bisa membuka brankas orang lain.
- Catatan baru: logout, akun terkunci, moderasi, dan aktivitas mencurigakan (dibatasi supaya serangan tidak menghapus catatan lain).
- `tests/keamanan.test.js`: menyerang `doPost` langsung tanpa lewat halaman web.

Tampilan:
- Saat situs dibuka, VERONICA tersusun dan menyala, modulnya merenggang, lalu keenam kapsul menu dilontarkan dari tubuhnya ke orbit. Klik atau tekan tombol apa pun untuk mempercepat. Dilewati kalau perangkat meminta gerakan dikurangi.
- Tombol Beranda di portfolio tamu, halaman masuk, dan halaman daftar berbentuk pelat merah bersayap putih yang menggantung di tengah atas.
- Nova dibuat ulang mengikuti gambar dari pemilik: robot berhelm putih-merah dengan kaca hitam lebar dan garis senyum menyala, dada putih berbentuk V, dan ransel reaktor. Nova berdiri di atas pesawat hover: geladak bersudut dengan pegangan melengkung, dua mesin besar berkipas di depan, dan dua pendorong di ujung lengan.
- Tombol Daftar dan Masuk dihapus dari halaman depan; login dibuka lewat Multiverse.
- Tombol kembali ke beranda baru di halaman login, daftar, dan portfolio.
- Perbaikan: menekan tombol tutup kartu berkali-kali dengan cepat tidak lagi keluar dari situs.

## 2026-12-30: Versi 1.6.0

- Halaman depan baru untuk pengunjung (`web/beranda.js`): VERONICA di atas bumi, dikelilingi enam kapsul menu 3D yang melayang mengorbit: About, Profile, Portfolio, Contact, Multiverse, dan Shoutbox.
- Kapsul yang dipilih terbang masuk ke VERONICA, lalu VERONICA berubah wujud dan membentangkan kartunya: About Siaga, Profile Robot, Portfolio Antena, Contact Modul lepas (keempat modulnya memegang sudut kartu), Multiverse Kaki mekar, Shoutbox Bintang. Menutup kartu memutar semuanya kembali. Wujud, pegas, dan mesin gambarnya milik `kapal3d.js` yang sudah ada.
- Portfolio membuka galeri robot yang sama tanpa perlu masuk. Multiverse membuka halaman login. Di kartu Profile, keenam wujud bisa dicoba langsung.
- Pengunjung hanya melihat portfolio di `web/portfolio-publik.js` (awalnya kosong, tampil "Soon"). Berkasnya dibuat dari Pengaturan, "Unduh portfolio publik": hanya item Portfolio, tanpa bidang password.
- Halaman pengunjung punya alamat sendiri (`#masuk`, `#portfolio`, `#about`), jadi tombol kembali di HP berfungsi.
- `tests/siap-rilis.js` kini mengizinkan tautan `<a>` ke situs lain, asalkan memakai `rel="noopener noreferrer"`.

## 2026-12-30: Versi 1.5.0

- Nova dibuat ulang: landasan terbang bersegi delapan dengan empat kaki pendorong yang berputar mengelilingi leher, dan selongsong yang berputar pada porosnya. Penunggangnya astronot kecil yang bisa bergerak. Modelnya dirancang sendiri; animasi SWF dari pemilik hanya menjadi acuan gaya, tidak ada asetnya yang disalin.
- Membuka portfolio: kapal menjauh sambil miring, berguling mendatar di sisi kiri, lalu astronot melompat ke kanan membentangkan kartu dan menahan tepinya. Menutup: kartu tergulung dan astronot mendarat kembali.
- Kraken dibuat ulang: kepala cangkang lebar, wajah tengkorak bermata merah, rahang yang bergerak, dan delapan tentakel berpelat. Modelnya dirancang sendiri mengikuti gaya gambar acuan pemilik.
- Tentakel Kraken melengkung mengikuti kurva halus dan terus berayun seperti gurita. Saat kartu muncul, beberapa tentakel merayap lalu melilit sudut dan sisinya, menyesuaikan ukuran kartu di PC dan HP. Saat ditutup, lilitannya dilepas dulu sebelum pulang.
- Perbaikan di HP: saat kartu ditutup, kartu tidak lagi melompat turun dan pilot tidak lagi membesar tiba-tiba.
- Robot lain juga punya bagian bergerak: turbin, sayap, lengan, cincin giroskop, dan tentakel (`GERAK` di `web/robot.js`).
- Semua robot dan astronot memakai merah dan perak VERONICA sebagai identitas bersama; warna khas masing-masing (zaitun, biru, emas, toska) tetap menjadi pendamping.
- Blur gerak seperti kamera film pada robot yang terbang. Di perangkat lambat jumlah cuplikannya berkurang sendiri.
- Tampilan 3D lebih halus: tepi pelat membulat, logam lebih bersih, pantulan studio baru, permukaan lengkung lebih rapat.
- Pindah menu: VERONICA berguling mendatar (di HP menunjuk ke bawah) dan panel terbentang dari hidungnya.
- `alat/panggang-cahaya.js` bisa menghitung robot tertentu saja, misalnya `node alat/panggang-cahaya.js 4 9`, dan satu robot dibagi ke beberapa inti prosesor.

## 2026-12-29: Versi 1.4.0

- Layar memuat bergambar robot VERONICA dengan persen 0% sampai 100% (`web/muat.js`, `muat-garis.webp`, `muat-isi.webp`). Saat web dibuka dan saat masuk, persennya mengikuti langkah yang sungguh selesai; login yang gagal langsung kembali ke form.
- Pindah menu dan Pengaturan memakai versi singkat (sekitar 0,8 detik) dengan kepala, menu, dan kaki tetap terlihat. Dilewati kalau perangkat meminta gerakan dikurangi.
- Kartu Tambah item, Ubah item, dan Pengaturan dibuat tembus pandang (`bingkai-logam.svg`).

## 2026-12-29: Versi 1.3.0

- Semua halaman selalu setinggi layar dan browser tidak bergulir. Kepala, menu, dan kaki halaman selalu terlihat; yang bergulir hanya isi kartu (daftar, form item, pengaturan, isi portfolio, form masuk dan daftar).
- Di layar pendek kepala, menu, dan kaki mengecil bersama (`--z`), begitu juga panggung kapal (`--s`). Di HP kaki halaman menjadi satu baris; pemeriksaan sistem yang gagal tetap disebut namanya.
- Pengaturan sekarang satu kartu.
- Perbaikan: gambar portfolio hilang kalau Simpan ditekan sebelum gambar selesai dikecilkan. Sekarang Simpan menunggunya.
- Latar hitam di belakang kapal dibuat transparan (`landasan.svg`).
- Logo baru: huruf V dengan lubang kunci (`ikon.svg`), menggantikan lambang lingkaran reaktor. Di halaman masuk bilahnya menyala saat isian terisi.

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
