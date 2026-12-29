/**
 * Contoh konfigurasi. Di proyek Apps Script, buat file bernama "Config" lalu isi seperti ini.
 * Config.gs yang asli TIDAK di-commit dan TIDAK ditimpa saat update.
 *
 * PEPPER: teks acak minimal 32 karakter. Cara membuatnya di PowerShell:
 *   [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
 * Simpan salinannya di tempat aman. Kalau PEPPER berubah atau hilang, SEMUA user tidak bisa login.
 */
var SPREADSHEET_ID = 'ISI_ID_SPREADSHEET';
var PEPPER = 'ISI_TEKS_ACAK_PANJANG';
