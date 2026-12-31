/* Halaman untuk pengunjung berbahasa Inggris, isi brankas tetap berbahasa Indonesia.
   Teks yang dipakai keduanya, dan pesan dari server, diterjemahkan di sini saat ditampilkan ke pengunjung. */
'use strict';
const INGGRIS = (() => {
  const KAMUS = {
    // Layar memuat
    'Memuat sistem': 'Loading systems', 'Membuka halaman masuk': 'Opening the sign-in gate', 'Membuka pendaftaran': 'Opening registration', 'Membuka Portfolio': 'Opening Portfolio', 'Kembali ke beranda': 'Returning home',
    'Menghubungi server': 'Contacting the server', 'Menurunkan kunci enkripsi': 'Deriving the encryption key', 'Memeriksa akun': 'Checking your account', 'Mendaftarkan akun': 'Creating your account', 'Membuka isi brankas': 'Unlocking your vault', 'Mengunci brankas': 'Locking the vault',
    // Masuk dan daftar
    'Membuka brankas…': 'Unlocking…', 'Membuat brankas…': 'Creating vault…', Lihat: 'Show', Tutup: 'Hide', Lemah: 'Weak', Cukup: 'Fair', Kuat: 'Strong', 'Sangat kuat': 'Very strong',
    'Tampilkan panel': 'Show panels', 'Sembunyikan panel': 'Hide panels',
    'Username atau master password salah.': 'Wrong username or master password.', 'Akun dinonaktifkan. Hubungi admin.': 'This account is disabled. Please contact the admin.',
    'Username harus 3-32 karakter: huruf, angka, titik, strip, atau garis bawah.': 'Username must be 3-32 characters: letters, numbers, dots, hyphens, or underscores.', 'Username sudah dipakai.': 'That username is already taken.',
    'Pendaftaran sedang ditutup. Hubungi admin.': 'Registration is currently closed. Please contact the admin.', 'Pendaftaran sedang ramai. Coba lagi nanti.': 'Registration is busy right now. Please try again later.',
    'Master password minimal 8 karakter.': 'Master password must be at least 8 characters.', 'Master password terlalu mudah ditebak. Pakai karakter yang lebih beragam.': 'That master password is too easy to guess. Mix in more different characters.',
    'Master password tidak boleh memuat username.': 'Your master password must not contain your username.', 'Kedua master password tidak sama.': 'The two master passwords do not match.',
    'Server sedang memeriksa banyak percobaan masuk. Coba lagi.': 'The server is checking a high number of sign-in attempts. Please try again.',
    'Master password sudah diganti di perangkat lain. Silakan masuk lagi.': 'Your master password was changed on another device. Please sign in again.',
    'Koneksi terputus saat mengganti master password. Coba masuk dengan yang baru. Kalau gagal, pakai yang lama.': 'The connection dropped while changing your master password. Try the new one first, then the old one if that fails.',
    'Brankas dikunci otomatis. Masukkan master password untuk membukanya lagi.': 'The vault locked itself. Enter your master password to open it again.',
    // Umum
    'Tidak bisa menghubungi server. Periksa koneksi internet, lalu coba lagi.': 'Could not reach the server. Check your internet connection, then try again.', 'Terjadi kesalahan di server.': 'Something went wrong on the server.', 'Terjadi kesalahan di server. Coba lagi.': 'Something went wrong on the server. Please try again.',
    'Server sedang sibuk. Coba lagi.': 'The server is busy. Please try again.', 'Permintaan tidak valid.': 'Invalid request.', 'Sesi berakhir. Silakan masuk lagi.': 'Your session has ended. Please sign in again.', 'Pemeriksaan anti-bot tidak dikenali.': 'The anti-bot check was not recognized.', 'Memuat…': 'Loading…',
    // Shoutbox
    'Mengirim…': 'Sending…', 'Shoutbox belum aktif di server.': 'The Shoutbox is not active on the server yet.', 'Isian tidak valid.': 'Invalid input.', 'Isian berisi karakter yang tidak didukung.': 'Your input contains unsupported characters.',
    'Pemeriksaan anti-bot belum lolos. Coba kirim lagi.': 'The anti-bot check did not pass. Please send it again.', 'Shoutbox sedang ramai. Coba lagi beberapa menit lagi.': 'The Shoutbox is busy. Please try again in a few minutes.', 'Kotak pesan sedang penuh. Coba lagi lain waktu.': 'The message box is full. Please try again another time.',
    'Pesan yang sama sudah pernah dikirim.': 'That same message has already been sent.', 'Nama harus 2-30 karakter: huruf, angka, spasi, titik, atau strip.': 'Name must be 2-30 characters: letters, numbers, spaces, dots, or hyphens.', 'Nama itu tidak bisa dipakai. Pilih nama lain.': 'That name is not available. Please pick another.',
    'Pesan harus 3-280 karakter.': 'Message must be 3-280 characters.', 'Pesan tidak boleh berisi kode atau HTML.': 'Messages cannot contain code or HTML.', 'Jangan menulis email atau nomor telepon. Pesan ini bisa dibaca siapa saja.': 'Please leave out emails and phone numbers. Anyone can read this message.', 'Pesan tidak boleh berisi tautan.': 'Messages cannot contain links.',
    'Nomor HP tidak valid. Contoh: 081234567890.': 'Invalid phone number. Example: 081234567890.', 'Email tidak valid. Contoh: nama@contoh.com.': 'Invalid email. Example: name@example.com.',
    // Portfolio
    Kembali: 'Back', 'Buka situs': 'Visit site', Berikutnya: 'Next', Perbesar: 'Enlarge', 'Pas layar': 'Fit to screen', Dekatkan: 'Zoom in', Tahun: 'Year', 'Peran atau klien': 'Role or client', Teknologi: 'Technology', Alamat: 'Address', 'Kembali ke formasi': 'Back to the formation',
  };
  const POLA = [[/^Terlalu banyak percobaan gagal\. Coba lagi dalam (\d+) menit\.$/, 'Too many failed attempts. Try again in $1 minutes.']];
  /** Teks yang tidak dikenal dikembalikan apa adanya. */
  return (teks) => { if (Object.hasOwn(KAMUS, teks)) return KAMUS[teks]; for (const [p, ganti] of POLA) if (p.test(teks)) return teks.replace(p, ganti); return teks; };
})();
