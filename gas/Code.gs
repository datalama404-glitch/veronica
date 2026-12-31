/**
 * VERONICA - server (Google Apps Script).
 * Server tidak pernah menerima master password, kunci enkripsi, maupun isi item yang terbaca.
 * Butuh Config.gs berisi SPREADSHEET_ID dan PEPPER (lihat Config.contoh.gs).
 */

var SHEET_ = {
  USERS: ['id', 'username', 'salt', 'iterasi', 'hash_login', 'dibuat', 'login_terakhir', 'aktif'],
  ITEM: ['id', 'user_id', 'iv', 'data', 'dibuat', 'diubah', 'dihapus'],
  LOG: ['waktu', 'user_id', 'aksi', 'info'],
  // Shoutbox. status: tunggu atau tampil. hp dan email hanya untuk admin, tidak pernah dikirim ke pengunjung lain.
  PESAN: ['id', 'waktu', 'nama', 'pesan', 'status', 'hp', 'email'],
  // Isi menu depan untuk umum, jadi tidak terenkripsi. Urutan baris adalah urutan tampilnya.
  KONTEN: ['id', 'menu', 'bentuk', 'judul', 'isi', 'tautan', 'peran', 'tahun', 'teknologi', 'robot', 'gambar', 'diubah']
};

var ITERASI_MIN_ = 600000;
var ITERASI_MAKS_ = 5000000;
var SESI_DETIK_ = 30 * 60;
var GAGAL_MAKS_ = 5;
var GAGAL_DETIK_ = 15 * 60;
var LOG_MAKS_ = 5000;
var LOG_TAMPIL_ = 50;
var ITEM_MAKS_ = 2000; // per user
// Google Apps Script tidak memberi tahu alamat IP pengirim. Batasnya dihitung menyeluruh, dan setiap pengiriman
// harus menyertakan jawaban teka-teki hitungan yang makin berat saat ramai (pengganti CAPTCHA tanpa pihak ketiga).
var TEKA_DETIK_ = 10 * 60;
var TEKA_BIT_ = 14;
var LOGIN_CURIGA_ = 20; // jumlah gagal dari semua akun dalam 15 menit sebelum login ikut meminta teka-teki
var DAFTAR_MAKS_ = 20; // akun baru per jam
var PESAN_MAKS_ = 15; // pesan per 10 menit
var PESAN_TUNGGU_ = 200; // antrean yang belum ditinjau
var PESAN_SIMPAN_ = 2000;
var PESAN_TAMPIL_ = 30;
var KUNJUNG_MAKS_ = 300; // pengunjung yang dihitung per 10 menit, supaya angkanya tidak bisa digenjot
var KONTEN_MAKS_ = 40; // per menu
var KARTU_ = ['kapsul', 'pembuka', 'teks', 'langkah', 'poin', 'data', 'label', 'tautan'];
var MENU_ = {
  about: KARTU_, profile: KARTU_, contact: KARTU_, shoutbox: KARTU_,
  portfolio: ['karya', 'kapsul'], multiverse: ['kapsul', 'ajakan']
};
var DATA_MAKS_ = 45000; // batas satu sel Google Sheets 50.000 karakter

/** Satu-satunya daftar fungsi yang boleh dipanggil dari luar. */
var API_ = {
  prelogin: { jalankan: prelogin_, sesi: false },
  daftar: { jalankan: daftar_, sesi: false },
  login: { jalankan: login_, sesi: false },
  logout: { jalankan: logout_, sesi: true },
  daftarItem: { jalankan: daftarItem_, sesi: true },
  simpanItem: { jalankan: simpanItem_, sesi: true },
  hapusItem: { jalankan: hapusItem_, sesi: true },
  imporItem: { jalankan: imporItem_, sesi: true },
  gantiMaster: { jalankan: gantiMaster_, sesi: true },
  catatEkspor: { jalankan: catatEkspor_, sesi: true },
  daftarLog: { jalankan: daftarLog_, sesi: true },
  tiketPesan: { jalankan: tiketPesan_, sesi: false },
  kirimPesan: { jalankan: kirimPesan_, sesi: false },
  daftarPesan: { jalankan: daftarPesan_, sesi: false },
  pesanAdmin: { jalankan: pesanAdmin_, sesi: true, admin: true },
  aturPesan: { jalankan: aturPesan_, sesi: true, admin: true },
  daftarKonten: { jalankan: daftarKonten_, sesi: false },
  daftarKarya: { jalankan: daftarKarya_, sesi: false },
  kunjungan: { jalankan: kunjungan_, sesi: false },
  kontenAdmin: { jalankan: kontenAdmin_, sesi: true, admin: true },
  aturKonten: { jalankan: aturKonten_, sesi: true, admin: true }
};

var memo_ = {};

/* ===== Dijalankan pemilik dari editor Apps Script ===== */

/** Membuat sheet dan header. Aman dijalankan berulang. */
function setup() {
  memo_ = {};
  if (typeof PEPPER !== 'string' || PEPPER.length < 32 || PEPPER.indexOf('ISI_') === 0) {
    throw new Error('PEPPER di Config.gs belum diisi, atau kurang dari 32 karakter.');
  }
  // Sidik PEPPER disimpan supaya PEPPER yang tidak sengaja berubah langsung ketahuan.
  var prop = PropertiesService.getScriptProperties();
  var sidik = sha256_('sidik-pepper:' + PEPPER);
  var lama = prop.getProperty('SIDIK_PEPPER');
  if (lama && lama !== sidik) {
    throw new Error('PEPPER berbeda dari yang pertama dipakai. Kembalikan PEPPER lama, kalau tidak semua user gagal login.');
  }

  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  Object.keys(SHEET_).forEach(function (nama) {
    var kolom = SHEET_[nama];
    var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, sh.getMaxRows(), kolom.length).setNumberFormat('@');
      sh.getRange(1, 1, 1, kolom.length).setValues([kolom]);
      sh.setFrozenRows(1);
      return;
    }
    var ada = sh.getRange(1, 1, 1, kolom.length).getValues()[0];
    // Kolom baru selalu ditambah di ujung kanan, jadi sheet lama cukup dilengkapi headernya.
    var terisi = ada.filter(function (k) { return k !== ''; });
    if (terisi.length < kolom.length && terisi.length && ada.slice(0, terisi.length).join('|') === kolom.slice(0, terisi.length).join('|')) {
      sh.getRange(1, 1, 1, kolom.length).setNumberFormat('@').setValues([kolom]);
      console.log('Kolom baru di sheet ' + nama + ': ' + kolom.slice(terisi.length).join(', '));
      return;
    }
    if (ada.join('|') !== kolom.join('|')) {
      throw new Error('Header sheet ' + nama + ' tidak sesuai. Periksa dulu, tidak ada yang diubah di sheet ini.');
    }
  });

  if (!lama) prop.setProperty('SIDIK_PEPPER', sidik);
  if (prop.getProperty('DAFTAR_DIBUKA') === null) prop.setProperty('DAFTAR_DIBUKA', 'tidak');
  if (!prop.getProperty('ADMIN') && baca_('USERS').length) tetapkanAdmin();
  console.log('Setup selesai. Pendaftaran dibuka: ' + prop.getProperty('DAFTAR_DIBUKA'));
}

/** Disimpan di Script Properties, jadi langsung berlaku tanpa deploy ulang. */
function bukaPendaftaran() {
  PropertiesService.getScriptProperties().setProperty('DAFTAR_DIBUKA', 'ya');
  console.log('Pendaftaran DIBUKA. Jalankan tutupPendaftaran() setelah selesai.');
}

function tutupPendaftaran() {
  PropertiesService.getScriptProperties().setProperty('DAFTAR_DIBUKA', 'tidak');
  console.log('Pendaftaran DITUTUP.');
}

/** Menjadikan akun tertua (yang pertama mendaftar) sebagai admin Shoutbox. Lihat namanya di log eksekusi. */
function tetapkanAdmin() {
  var user = baca_('USERS')[0];
  if (!user) throw new Error('Belum ada akun. Daftar dulu, lalu jalankan lagi.');
  PropertiesService.getScriptProperties().setProperty('ADMIN', user.id);
  console.log('Admin Shoutbox: ' + user.username);
}

/* ===== Pintu masuk web ===== */

function doGet() {
  return json_({ ok: true, data: 'VERONICA aktif' });
}

function doPost(e) {
  memo_ = {};
  try {
    var req;
    try {
      req = JSON.parse(e.postData.contents);
    } catch (x) {
      throw galat_('Permintaan tidak valid.');
    }
    if (!req || typeof req.fn !== 'string' || !Array.isArray(req.args) ||
        !Object.prototype.hasOwnProperty.call(API_, req.fn)) {
      throw galat_('Permintaan tidak valid.');
    }
    var api = API_[req.fn];
    if (!api.sesi && e.postData.contents.length > 4000) throw galat_('Permintaan tidak valid.');
    var sesi = api.sesi ? sesi_(req.token) : null;
    if (api.admin && !admin_(sesi.user.id)) {
      denganLock_(function () { curiga_('akses ditolak', sesi.user.id); });
      throw galat_('Anda tidak punya akses ke bagian ini.');
    }
    return json_({ ok: true, data: api.jalankan(req.args, sesi) });
  } catch (err) {
    if (err && err.publik) {
      var balasan = { ok: false, error: err.message };
      if (err.kode) balasan.kode = err.kode;
      if (err.teka) balasan.teka = err.teka;
      return json_(balasan);
    }
    // Isi permintaan sengaja tidak dicatat.
    console.error(err && err.stack ? err.stack : String(err));
    return json_({ ok: false, error: 'Terjadi kesalahan di server. Coba lagi.' });
  }
}

/* ===== API ===== */

/** args: [username] */
function prelogin_(args) {
  var username = username_(args[0]);
  var user = cariUser_('username', username);
  if (user) return { salt: user.salt, iterasi: Number(user.iterasi) };
  // Salt palsu yang selalu sama per username, supaya username terdaftar tidak bisa ditebak.
  var palsu = Utilities.computeHmacSha256Signature('salt-palsu:' + username, PEPPER, Utilities.Charset.UTF_8);
  return { salt: Utilities.base64Encode(palsu.slice(0, 16)), iterasi: ITERASI_MIN_ };
}

/** args: [username, salt, iterasi, kunciLogin] */
function daftar_(args) {
  if (PropertiesService.getScriptProperties().getProperty('DAFTAR_DIBUKA') !== 'ya') {
    throw galat_('Pendaftaran sedang ditutup. Hubungi admin.');
  }
  var username = username_(args[0]);
  var salt = args[1];
  var iterasi = args[2];
  saltDanIterasi_(salt, iterasi);
  var hash = hashLogin_(args[3]);

  return denganLock_(function () {
    if (cariUser_('username', username)) throw galat_('Username sudah dipakai.');
    if (hitung_('daftar') >= DAFTAR_MAKS_) throw galat_('Pendaftaran sedang ramai. Coba lagi nanti.');
    tambahHitung_('daftar', 3600);
    var id = Utilities.getUuid();
    tambah_('USERS', {
      id: id, username: username, salt: salt, iterasi: iterasi, hash_login: hash,
      dibuat: waktu_(), login_terakhir: '', aktif: '1'
    });
    log_(id, 'daftar', '');
    return true;
  });
}

/** args: [username, kunciLogin, {soal, jawab}?]. Teka-teki hanya diminta saat banyak percobaan gagal dari berbagai akun. */
function login_(args) {
  var username = username_(args[0]);
  var hash = hashLogin_(args[1]);

  return denganLock_(function () {
    var ramai = hitung_('gagal');
    if (ramai >= LOGIN_CURIGA_ && !tekaBenar_('login', args[2], 0)) {
      curiga_('login massal', '');
      var minta = galat_('Server sedang memeriksa banyak percobaan masuk. Coba lagi.', 'TEKA');
      minta.teka = teka_('login', TEKA_BIT_ + Math.min(4, Math.floor(ramai / 50)));
      throw minta;
    }
    var user = cariUser_('username', username);
    periksaBukti_(username, user, hash, 'Username atau master password salah.');
    if (user.aktif !== '1') throw galat_('Akun dinonaktifkan. Hubungi admin.');

    var token = buatSesi_(user.id, user.hash_login);
    ubah_('USERS', user, { login_terakhir: waktu_() });
    log_(user.id, 'login', '');
    return admin_(user.id) ? { token: token, admin: true } : { token: token };
  });
}

/** Membandingkan bukti login dan membatasi percobaan gagal. Panggil di dalam lock. */
function periksaBukti_(username, user, hash, pesanSalah) {
  var cache = CacheService.getScriptCache();
  var kunciGagal = 'gagal:' + username;
  var gagal = JSON.parse(cache.get(kunciGagal) || 'null');
  var sisa = gagal ? Math.ceil((gagal.sampai - Date.now()) / 1000) : 0;
  if (sisa <= 0) gagal = null;
  if (gagal && gagal.n >= GAGAL_MAKS_) {
    throw galat_('Terlalu banyak percobaan gagal. Coba lagi dalam ' + Math.ceil(sisa / 60) + ' menit.');
  }
  var cocok = samaPersis_(hash, user ? user.hash_login : sha256_('tidak-ada'));
  if (user && cocok) {
    cache.remove(kunciGagal);
    return;
  }
  if (!gagal) {
    gagal = { n: 0, sampai: Date.now() + GAGAL_DETIK_ * 1000 };
    sisa = GAGAL_DETIK_;
  }
  gagal.n++;
  cache.put(kunciGagal, JSON.stringify(gagal), sisa);
  tambahHitung_('gagal', GAGAL_DETIK_);
  // Username tak dikenal tidak dicatat: orang kadang salah mengetik password di kolom username.
  log_(user ? user.id : '', 'gagal', user ? 'master password salah' : 'username tidak terdaftar');
  if (user && gagal.n === GAGAL_MAKS_) log_(user.id, 'terkunci', '15 menit');
  throw galat_(pesanSalah);
}

function logout_(args, sesi) {
  CacheService.getScriptCache().remove(sesi.kunci); // dihapus dulu, supaya tetap keluar walau pencatatannya gagal
  return denganLock_(function () {
    log_(sesi.user.id, 'logout', '');
    return true;
  });
}

/** Semua item milik user, masih terenkripsi. */
function daftarItem_(args, sesi) {
  return itemMilik_(sesi.user.id).map(function (i) {
    return { id: i.id, iv: i.iv, data: i.data, dibuat: i.dibuat, diubah: i.diubah };
  });
}

/** args: [{id?, iv, data}]. Tanpa id berarti item baru. */
function simpanItem_(args, sesi) {
  var masuk = paket_(args[0]);

  return denganLock_(function () {
    var kini = waktu_();
    var userId = sesi.user.id;
    if (masuk.id) {
      var lama = cariItem_(userId, masuk.id);
      ubah_('ITEM', lama, { iv: masuk.iv, data: masuk.data, diubah: kini });
      log_(userId, 'ubah', lama.id);
      return { id: lama.id, dibuat: lama.dibuat, diubah: kini };
    }
    if (itemMilik_(userId).length >= ITEM_MAKS_) throw galat_('Brankas penuh, maksimal ' + ITEM_MAKS_ + ' item.');
    var id = Utilities.getUuid();
    tambah_('ITEM', { id: id, user_id: userId, iv: masuk.iv, data: masuk.data, dibuat: kini, diubah: kini, dihapus: '' });
    log_(userId, 'tambah', id);
    return { id: id, dibuat: kini, diubah: kini };
  }, sesi);
}

/** args: [[{iv, data}, ...]]. Menambah banyak item sekaligus dari cadangan. */
function imporItem_(args, sesi) {
  var daftar = args[0];
  if (!Array.isArray(daftar) || !daftar.length || daftar.length > ITEM_MAKS_) throw galat_('Data item tidak valid.');
  daftar.forEach(paket_);

  return denganLock_(function () {
    var userId = sesi.user.id;
    if (itemMilik_(userId).length + daftar.length > ITEM_MAKS_) {
      throw galat_('Brankas penuh, maksimal ' + ITEM_MAKS_ + ' item.');
    }
    var kini = waktu_();
    tambahBanyak_('ITEM', daftar.map(function (d) {
      return { id: Utilities.getUuid(), user_id: userId, iv: d.iv, data: d.data, dibuat: kini, diubah: kini, dihapus: '' };
    }));
    log_(userId, 'impor', daftar.length + ' item');
    return { jumlah: daftar.length };
  }, sesi);
}

/**
 * args: [saltBaru, iterasi, kunciLoginLama, kunciLoginBaru, [{id, ivLama, iv, data}, ...]]
 * Semua item harus ikut dienkripsi ulang. ivLama membuktikan browser memakai versi item yang terakhir.
 */
function gantiMaster_(args, sesi) {
  var salt = args[0];
  var iterasi = args[1];
  saltDanIterasi_(salt, iterasi);
  var hashLama = hashLogin_(args[2]);
  var hashBaru = hashLogin_(args[3]);
  var baru = args[4];
  if (!Array.isArray(baru)) throw galat_('Data item tidak valid.');
  var perId = {};
  baru.forEach(function (b) { perId['i' + paket_(b).id] = b; });

  return denganLock_(function () {
    var user = cariUser_('id', sesi.user.id);
    periksaBukti_(user.username, user, hashLama, 'Master password saat ini salah.');

    var milik = itemMilik_(user.id);
    var lengkap = milik.length === baru.length && milik.every(function (i) {
      return perId['i' + i.id] && perId['i' + i.id].ivLama === i.iv;
    });
    if (!lengkap) throw galat_('Isi brankas baru saja berubah di perangkat lain. Coba lagi.');

    // Seluruh item ditulis dalam satu perintah. Kalau ada yang gagal, isi lama dikembalikan.
    var kolom = SHEET_.ITEM;
    var rentang = null;
    var lama = [];
    if (milik.length) {
      var awal = milik[0].baris_;
      var akhir = milik[milik.length - 1].baris_;
      var baris = baca_('ITEM').slice(awal - 2, akhir - 1);
      var keNilai = function (i) { return kolom.map(function (k) { return i[k]; }); };
      lama = baris.map(keNilai);
      rentang = sheet_('ITEM').getRange(awal, 1, baris.length, kolom.length).setNumberFormat('@');
      var hasil = baris.map(function (i) {
        var b = i.user_id === user.id && !i.dihapus ? perId['i' + i.id] : null;
        return b ? [i.id, i.user_id, b.iv, b.data, i.dibuat, i.diubah, ''] : keNilai(i);
      });
    }
    try {
      if (rentang) rentang.setValues(hasil);
      ubah_('USERS', user, { salt: salt, iterasi: iterasi, hash_login: hashBaru });
      SpreadsheetApp.flush();
    } catch (err) {
      if (rentang) rentang.setValues(lama);
      ubah_('USERS', user, {});
      throw err;
    } finally {
      memo_ = { ss: memo_.ss };
    }
    log_(user.id, 'ganti', milik.length + ' item');
    // Hash berubah, jadi semua sesi lama otomatis tidak berlaku.
    return { token: buatSesi_(user.id, hashBaru) };
  }, sesi);
}

/** Ekspor terjadi di browser. Server hanya mencatat bahwa itu dilakukan. */
function catatEkspor_(args, sesi) {
  return denganLock_(function () {
    log_(sesi.user.id, 'ekspor', '');
    return true;
  }, sesi);
}

/** Aktivitas terbaru milik user sendiri. */
function daftarLog_(args, sesi) {
  return baca_('LOG')
    .filter(function (l) { return l.user_id === sesi.user.id; })
    .slice(-LOG_TAMPIL_)
    .reverse()
    .map(function (l) { return { waktu: l.waktu, aksi: l.aksi, info: l.info }; });
}

/** args: [id]. Barisnya tetap ada, hanya ditandai terhapus. */
function hapusItem_(args, sesi) {
  return denganLock_(function () {
    var item = cariItem_(sesi.user.id, args[0]);
    ubah_('ITEM', item, { dihapus: waktu_() });
    log_(sesi.user.id, 'hapus', item.id);
    return true;
  }, sesi);
}

function itemMilik_(userId) {
  return baca_('ITEM').filter(function (i) { return i.user_id === userId && !i.dihapus; });
}

/** Item milik user lain diperlakukan sama dengan item yang tidak ada. */
function cariItem_(userId, id) {
  var item = itemMilik_(userId).filter(function (i) { return i.id === id; })[0];
  if (!item) throw galat_('Item tidak ditemukan. Mungkin sudah dihapus di perangkat lain.');
  return item;
}

/* ===== Shoutbox: pesan pengunjung tanpa akun ===== */

/** Teka-teki sekali pakai untuk satu pengiriman. */
function tiketPesan_() {
  return teka_('pesan', TEKA_BIT_ + Math.min(4, Math.floor(hitung_('pesan') / 3)));
}

/** args: [{nama, pesan, hp?, email?, situs, soal, jawab}]. Pesan baru menunggu ditinjau admin sebelum terlihat orang lain. */
function kirimPesan_(args) {
  var d = args[0];
  if (!d || typeof d !== 'object') throw galat_('Permintaan tidak valid.');
  // Kolom jebakan tidak terlihat oleh orang. Bot yang mengisinya dibuat mengira berhasil.
  if (d.situs) {
    denganLock_(function () { curiga_('shoutbox: jebakan bot', ''); });
    return true;
  }
  var nama = nama_(d.nama);
  var pesan = pesan_(d.pesan);
  var hp = hp_(d.hp);
  var email = email_(d.email);

  return denganLock_(function () {
    if (!tekaBenar_('pesan', d, 3)) {
      curiga_('shoutbox: teka-teki salah', '');
      throw galat_('Pemeriksaan anti-bot belum lolos. Coba kirim lagi.', 'TEKA');
    }
    if (hitung_('pesan') >= PESAN_MAKS_) {
      curiga_('shoutbox: terlalu ramai', '');
      throw galat_('Shoutbox sedang ramai. Coba lagi beberapa menit lagi.');
    }
    var semua = baca_('PESAN');
    if (semua.length >= PESAN_SIMPAN_ || semua.filter(function (p) { return p.status === 'tunggu'; }).length >= PESAN_TUNGGU_) {
      throw galat_('Kotak pesan sedang penuh. Coba lagi lain waktu.');
    }
    var inti = inti_(pesan);
    if (semua.slice(-300).some(function (p) { return inti_(p.pesan) === inti; })) throw galat_('Pesan yang sama sudah pernah dikirim.');
    tambahHitung_('pesan', 600);
    tambah_('PESAN', { id: Utilities.getUuid(), waktu: waktu_(), nama: nama, pesan: pesan, status: 'tunggu', hp: hp, email: email });
    return true;
  });
}

/** Pesan yang sudah disetujui, terbaru di atas. Hanya nama, isi, dan waktunya. */
function daftarPesan_() {
  var cache = CacheService.getScriptCache();
  var simpanan = cache.get('pesan-tampil');
  if (simpanan) return JSON.parse(simpanan);
  var hasil = baca_('PESAN')
    .filter(function (p) { return p.status === 'tampil'; })
    .slice(-PESAN_TAMPIL_)
    .reverse()
    .map(function (p) { return { waktu: p.waktu.slice(0, 16), nama: p.nama, pesan: p.pesan }; });
  cache.put('pesan-tampil', JSON.stringify(hasil), 300);
  return hasil;
}

/** Khusus admin: yang belum ditinjau lebih dulu, lalu yang sudah tampil. */
function pesanAdmin_() {
  var pilih = function (status, maks) {
    return baca_('PESAN').filter(function (p) { return p.status === status; }).slice(-maks).reverse();
  };
  return pilih('tunggu', PESAN_TUNGGU_).concat(pilih('tampil', 50)).map(function (p) {
    return { id: p.id, waktu: p.waktu, nama: p.nama, pesan: p.pesan, status: p.status, hp: p.hp, email: p.email };
  });
}

/** Khusus admin. args: [id, 'tampil' | 'tunggu' | 'hapus'] */
function aturPesan_(args, sesi) {
  var jadi = args[1];
  if (['tampil', 'tunggu', 'hapus'].indexOf(jadi) < 0) throw galat_('Permintaan tidak valid.');
  return denganLock_(function () {
    if (!admin_(sesi.user.id)) throw galat_('Anda tidak punya akses ke bagian ini.');
    var p = baca_('PESAN').filter(function (x) { return x.id === args[0]; })[0];
    if (!p) throw galat_('Pesan tidak ditemukan. Mungkin sudah dihapus.');
    if (jadi === 'hapus') {
      sheet_('PESAN').deleteRows(p.baris_, 1); // sungguh dihapus, supaya data pengunjung tidak tersisa
      delete memo_['data:PESAN'];
    } else {
      ubah_('PESAN', p, { status: jadi });
    }
    CacheService.getScriptCache().remove('pesan-tampil');
    log_(sesi.user.id, 'moderasi', jadi);
    return true;
  }, sesi);
}

/** Satu baris teks tanpa karakter kendali, pembalik arah tulisan, atau tumpukan tanda. */
function rapi_(nilai) {
  if (typeof nilai !== 'string' || nilai.length > 1000) throw galat_('Isian tidak valid.');
  var t = nilai.normalize('NFC').replace(/\s+/g, ' ').replace(/(?!\u200d)\p{C}/gu, '').trim();
  if (/\p{M}{4,}/u.test(t)) throw galat_('Isian berisi karakter yang tidak didukung.');
  return t;
}

function nama_(nilai) {
  var t = rapi_(nilai);
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'\u2019-]{1,29}$/u.test(t)) {
    throw galat_('Nama harus 2-30 karakter: huruf, angka, spasi, titik, atau strip.');
  }
  if (/admin|veronica|moderator/.test(inti_(t))) throw galat_('Nama itu tidak bisa dipakai. Pilih nama lain.');
  return t;
}

/** Ditampilkan sebagai teks biasa, jadi HTML tidak akan pernah berjalan. Penolakan di sini lapis kedua. */
function pesan_(nilai) {
  var t = rapi_(nilai);
  var panjang = Array.from(t).length;
  if (panjang < 3 || panjang > 280) throw galat_('Pesan harus 3-280 karakter.');
  if (/<[\s\/]*[a-z!?]|(java|vb)script\s*:|data\s*:\s*\w+\/|\bon[a-z]{3,}\s*=|&#|&\w{2,8};/i.test(t)) {
    throw galat_('Pesan tidak boleh berisi kode atau HTML.');
  }
  if (/\S@\S+\.\S|(\d[\s.()-]*){9,}/.test(t)) {
    throw galat_('Jangan menulis email atau nomor telepon. Pesan ini bisa dibaca siapa saja.');
  }
  if (/:\/\/|www\.|[a-z0-9-]{2,}\.(com|net|org|id|io|ru|cn|xyz|top|info|link|me|co|site|online|shop|store|app|dev|club|ly|gl)\b/i.test(t)) {
    throw galat_('Pesan tidak boleh berisi tautan.');
  }
  return t;
}

/** Boleh kosong. Spasi, titik, strip, dan kurung dibuang. */
function hp_(nilai) {
  var t = rapi_(nilai === undefined ? '' : nilai).replace(/[\s.()-]/g, '');
  if (t && !/^\+?\d{8,15}$/.test(t)) throw galat_('Nomor HP tidak valid. Contoh: 081234567890.');
  return t;
}

/** Boleh kosong. */
function email_(nilai) {
  var t = rapi_(nilai === undefined ? '' : nilai).toLowerCase();
  if (t && (t.length > 100 || !/^[a-z0-9][a-z0-9._%+-]*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(t))) {
    throw galat_('Email tidak valid. Contoh: nama@contoh.com.');
  }
  return t;
}

/** Hanya huruf dan angkanya, untuk membandingkan. */
function inti_(teks) {
  var t = teks.normalize('NFKC').toLowerCase();
  return t.replace(/[^\p{L}\p{N}]/gu, '') || t;
}

/* ===== Konten situs: isi menu depan yang diatur admin ===== */

function kontenMenu_(menu) {
  return baca_('KONTEN').filter(function (k) { return k.id && k.menu === menu; });
}

/** Hanya bidang yang berisi, tanpa tanggal dan nama menu. */
function blok_(k, denganId) {
  var o = denganId ? { id: k.id, bentuk: k.bentuk } : { bentuk: k.bentuk };
  ['judul', 'isi', 'tautan', 'peran', 'tahun', 'teknologi', 'robot', 'gambar'].forEach(function (b) { if (k[b]) o[b] = k[b]; });
  return o;
}

/** Untuk pengunjung: isi semua menu yang sudah diatur, tanpa portfolio karena gambarnya besar. */
function daftarKonten_() {
  var cache = CacheService.getScriptCache();
  var simpanan = cache.get('konten');
  if (simpanan) return JSON.parse(simpanan);
  var hasil = {};
  baca_('KONTEN').forEach(function (k) {
    if (k.id && k.bentuk !== 'karya') (hasil[k.menu] = hasil[k.menu] || []).push(blok_(k));
  });
  var teks = JSON.stringify(hasil);
  if (teks.length < 90000) cache.put('konten', teks, 300);
  return hasil;
}

/** Untuk pengunjung: portfolio. null berarti belum pernah diatur. */
function daftarKarya_() {
  var isi = kontenMenu_('portfolio');
  return isi.length ? isi.filter(function (k) { return k.bentuk === 'karya'; }).map(function (k) { return blok_(k); }) : null;
}

/** args: [hari terakhir perangkat ini dihitung]. '' berarti belum pernah, selain tanggal berarti hanya melihat.
    Yang disimpan hanya angkanya: tanpa IP, tanpa nama, tanpa penanda perangkat. */
function kunjungan_(args) {
  var terakhir = args[0];
  var hariIni = waktu_().slice(0, 10);
  var baca = function () {
    var p = (PropertiesService.getScriptProperties().getProperty('KUNJUNGAN') || '0||0').split('|');
    return { total: Number(p[0]) || 0, hariIni: p[1] === hariIni ? Number(p[2]) || 0 : 0 };
  };
  var dihitung = terakhir === '' || (/^\d{4}-\d\d-\d\d$/.test(terakhir) && terakhir !== hariIni);
  if (!dihitung || hitung_('kunjung') >= KUNJUNG_MAKS_) return baca();
  return denganLock_(function () {
    var k = baca();
    if (terakhir === '') k.total++;
    k.hariIni++;
    tambahHitung_('kunjung', 600);
    PropertiesService.getScriptProperties().setProperty('KUNJUNGAN', [k.total, hariIni, k.hariIni].join('|'));
    k.hari = hariIni;
    return k;
  });
}

/** Penanda isi terakhir, supaya dua perangkat tidak saling menimpa. */
function versiKonten_(isi) {
  return isi.length ? sha256_(isi.map(function (k) { return k.id; }).join('|')) : 'bawaan';
}

/** Khusus admin. args: [menu] */
function kontenAdmin_(args) {
  var isi = kontenMenu_(menu_(args[0]));
  return { versi: versiKonten_(isi), daftar: isi.map(function (k) { return blok_(k, true); }) };
}

/**
 * Khusus admin. args: [menu, daftar, versi]. Mengganti seluruh isi satu menu sesuai urutan daftar.
 * Isi yang tidak berubah cukup dikirim sebagai {id}. Daftar kosong mengembalikan menu ke isi bawaan.
 */
function aturKonten_(args, sesi) {
  var menu = menu_(args[0]);
  var daftar = args[1];
  if (!Array.isArray(daftar) || daftar.length > KONTEN_MAKS_) throw galat_('Isi menu maksimal ' + KONTEN_MAKS_ + ' bagian.');
  var kini = waktu_();
  var siap = daftar.map(function (d) {
    if (d && typeof d === 'object' && typeof d.id === 'string') return { lama: d.id };
    var b = periksaBlok_(menu, d);
    b.id = Utilities.getUuid(); b.menu = menu; b.diubah = kini;
    return b;
  });
  return denganLock_(function () {
    if (!admin_(sesi.user.id)) throw galat_('Anda tidak punya akses ke bagian ini.');
    var lama = kontenMenu_(menu);
    var berubah = galat_('Isi menu ini baru saja diubah di perangkat lain. Muat ulang, lalu coba lagi.', 'KONFLIK');
    if (args[2] !== versiKonten_(lama)) throw berubah;
    var perId = {};
    lama.forEach(function (k) { perId['i' + k.id] = k; });
    var tunggal = {};
    var baru = siap.map(function (b) {
      var k = b.lama === undefined ? b : perId['i' + b.lama];
      if (!k) throw berubah;
      if (b.lama !== undefined) delete perId['i' + b.lama]; // id yang sama tidak boleh dipakai dua kali
      if (['kapsul', 'pembuka', 'ajakan'].indexOf(k.bentuk) >= 0) {
        if (tunggal[k.bentuk]) throw galat_('Bagian ini hanya boleh ada satu di tiap menu.');
        tunggal[k.bentuk] = true;
      }
      return k;
    });
    tulisKonten_(baca_('KONTEN').filter(function (k) { return k.id && k.menu !== menu; }).concat(baru));
    CacheService.getScriptCache().remove('konten');
    log_(sesi.user.id, 'konten', menu);
    return { versi: versiKonten_(baru), id: baru.map(function (k) { return k.id; }) };
  }, sesi);
}

/** Menulis ulang seluruh sheet KONTEN dalam satu perintah. Sisa baris lama ikut dikosongkan. */
function tulisKonten_(semua) {
  var sh = sheet_('KONTEN');
  var kolom = SHEET_.KONTEN;
  var tinggi = Math.max(semua.length, sh.getLastRow() - 1);
  if (tinggi > 0) {
    var kurang = tinggi + 1 - sh.getMaxRows();
    if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang + 50);
    var nilai = [];
    for (var i = 0; i < tinggi; i++) {
      nilai.push(kolom.map(function (b) { return semua[i] && semua[i][b] !== undefined ? String(semua[i][b]) : ''; }));
    }
    sh.getRange(2, 1, tinggi, kolom.length).setNumberFormat('@').setValues(nilai);
  }
  delete memo_['data:KONTEN'];
}

function menu_(nilai) {
  if (typeof nilai !== 'string' || !Object.prototype.hasOwnProperty.call(MENU_, nilai)) throw galat_('Menu tidak dikenal.');
  return nilai;
}

function teksKonten_(nilai, nama, maks, baris) {
  if (nilai === undefined || nilai === null) return '';
  if (typeof nilai !== 'string') throw galat_(nama + ' tidak valid.');
  var t = nilai.normalize('NFC').replace(/\r\n?/g, '\n').replace(/(?![\n\u200d])\p{C}/gu, '');
  t = (baris ? t.replace(/\n{3,}/g, '\n\n') : t.replace(/\s+/g, ' ')).trim();
  if (t.length > maks) throw galat_(nama + ' maksimal ' + maks + ' karakter.');
  return t;
}

function periksaBlok_(menu, d) {
  if (!d || typeof d !== 'object' || MENU_[menu].indexOf(d.bentuk) < 0) throw galat_('Bentuk isi tidak dikenal.');
  var b = {
    bentuk: d.bentuk, judul: teksKonten_(d.judul, 'Judul', 150),
    isi: teksKonten_(d.isi, 'Isi', d.bentuk === 'kapsul' ? 40 : d.bentuk === 'ajakan' ? 160 : 3000, d.bentuk !== 'kapsul' && d.bentuk !== 'ajakan'),
    tautan: teksKonten_(d.tautan, 'Tautan', 500)
  };
  if (b.tautan && !/^https?:\/\/[^\s\/@]+\.[^\s@\/]+(\/\S*)?$/i.test(b.tautan)) throw galat_('Tautan harus diawali https:// dan lengkap.');
  if (d.bentuk === 'karya') {
    b.peran = teksKonten_(d.peran, 'Peran', 200);
    b.tahun = teksKonten_(d.tahun, 'Tahun', 4);
    b.teknologi = teksKonten_(d.teknologi, 'Teknologi', 300);
    b.robot = teksKonten_(d.robot, 'Robot', 2) || '1';
    b.gambar = teksKonten_(d.gambar, 'Gambar', DATA_MAKS_);
    if (b.tahun && !/^(19|20)\d\d$/.test(b.tahun)) throw galat_('Tahun harus empat angka, misalnya 2026.');
    if (!/^([1-9]|1[0-6])$/.test(b.robot)) throw galat_('Pilih robot 1 sampai 8, atau kapsul 1 sampai 8.'); // 9-16: kapsul portfolio lain
    if (b.gambar && !/^[A-Za-z0-9+\/]+={0,2}$/.test(b.gambar)) throw galat_('Gambar tidak valid.');
  }
  if (d.bentuk === 'tautan' && !b.tautan) throw galat_('Tautannya belum diisi.');
  if (['pembuka', 'langkah', 'data', 'label', 'karya'].indexOf(d.bentuk) >= 0 && !b.judul) throw galat_('Judul belum diisi.');
  if (!b.judul && !b.isi && !b.tautan) throw galat_('Isinya masih kosong.');
  return b;
}

/* ===== Anti-penyalahgunaan ===== */

/** Teka-teki bertanda tangan: cari angka yang membuat SHA-256(soal:angka) diawali sejumlah bit nol. */
function teka_(guna, bit) {
  var isi = [guna, Date.now(), bit, Utilities.getUuid().replace(/-/g, '')].join('.');
  return { soal: isi + '.' + tandaTeka_(isi), bit: bit };
}

function tandaTeka_(isi) {
  return Utilities.computeHmacSha256Signature('teka:' + isi, PEPPER, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/** Benar hanya sekali untuk tiap soal. Panggil di dalam lock. */
function tekaBenar_(guna, bukti, umurMin) {
  if (!bukti || typeof bukti.soal !== 'string' || typeof bukti.jawab !== 'number') return false;
  var m = /^([a-z]+)\.(\d{13})\.(\d{1,2})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(bukti.soal);
  if (!m || m[1] !== guna || !samaPersis_(m[5], tandaTeka_(m.slice(1, 5).join('.')))) return false;
  var umur = (Date.now() - Number(m[2])) / 1000;
  if (umur < umurMin || umur > TEKA_DETIK_) return false;
  var hash = sha256_(bukti.soal + ':' + bukti.jawab);
  if (parseInt(hash.slice(0, 8), 16) >= Math.pow(2, 32 - Number(m[3]))) return false;
  var cache = CacheService.getScriptCache();
  if (cache.get('teka:' + m[4])) return false;
  cache.put('teka:' + m[4], '1', TEKA_DETIK_ + 60);
  return true;
}

/** Penghitung menyeluruh dalam jendela waktu. */
function hitung_(nama) {
  var h = JSON.parse(CacheService.getScriptCache().get('hitung:' + nama) || 'null');
  return h && h.sampai > Date.now() ? h.n : 0;
}

function tambahHitung_(nama, detik) {
  var cache = CacheService.getScriptCache();
  var h = JSON.parse(cache.get('hitung:' + nama) || 'null');
  if (!h || h.sampai <= Date.now()) h = { n: 0, sampai: Date.now() + detik * 1000 };
  h.n++;
  cache.put('hitung:' + nama, JSON.stringify(h), Math.max(1, Math.ceil((h.sampai - Date.now()) / 1000)));
}

/** Mencatat kejadian mencurigakan paling banyak sekali per 10 menit per jenis, supaya serangan tidak menghapus catatan lain. */
function curiga_(jenis, userId) {
  var cache = CacheService.getScriptCache();
  var kunci = 'curiga:' + jenis + userId;
  if (cache.get(kunci)) return;
  cache.put(kunci, '1', 600);
  log_(userId, 'curiga', jenis);
}

/* ===== Sesi dan validasi ===== */

function admin_(userId) {
  return !!userId && PropertiesService.getScriptProperties().getProperty('ADMIN') === userId;
}


/** Memastikan token masih berlaku dan akunnya masih aktif. */
function sesi_(token) {
  var kunci = typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) ? kunciSesi_(token) : null;
  var isi = kunci && CacheService.getScriptCache().get(kunci);
  var bagian = isi ? isi.split('|') : [];
  var user = isi ? cariUser_('id', bagian[0]) : null;
  if (!user || user.aktif !== '1' || user.hash_login !== bagian[1]) throw sesiHabis_();
  return { kunci: kunci, user: user };
}

function sesiHabis_() {
  return galat_('Sesi berakhir. Silakan masuk lagi.', 'SESI');
}

/** Sesi terikat ke hash login, jadi mati sendiri saat master password diganti. */
function buatSesi_(userId, hashLogin) {
  var token = sha256_(Utilities.getUuid() + Utilities.getUuid());
  CacheService.getScriptCache().put(kunciSesi_(token), userId + '|' + hashLogin, SESI_DETIK_);
  return token;
}

function kunciSesi_(token) {
  return 'sesi:' + sha256_(token);
}

function username_(nilai) {
  var u = typeof nilai === 'string' ? nilai.trim().toLowerCase() : '';
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(u)) {
    throw galat_('Username harus 3-32 karakter: huruf, angka, titik, strip, atau garis bawah.');
  }
  return u;
}

function saltDanIterasi_(salt, iterasi) {
  if (typeof salt !== 'string' || !/^[A-Za-z0-9+\/]{22}==$/.test(salt)) throw galat_('Salt tidak valid.');
  if (typeof iterasi !== 'number' || Math.floor(iterasi) !== iterasi ||
      iterasi < ITERASI_MIN_ || iterasi > ITERASI_MAKS_) {
    throw galat_('Jumlah iterasi tidak valid.');
  }
}

/** Memastikan paket {iv, data} hasil enkripsi browser bentuknya benar. */
function paket_(masuk) {
  if (!masuk || typeof masuk.iv !== 'string' || !/^[A-Za-z0-9+\/]{16}$/.test(masuk.iv) ||
      typeof masuk.data !== 'string' || !/^[A-Za-z0-9+\/]{24,}={0,2}$/.test(masuk.data) ||
      masuk.data.length % 4 !== 0) {
    throw galat_('Data item tidak valid.');
  }
  if (masuk.data.length > DATA_MAKS_) throw galat_('Item terlalu besar. Persingkat catatannya.');
  return masuk;
}

function hashLogin_(kunciLogin) {
  if (typeof kunciLogin !== 'string' || !/^[A-Za-z0-9+\/]{43}=$/.test(kunciLogin)) {
    throw galat_('Kunci login tidak valid.');
  }
  return sha256_(kunciLogin + PEPPER);
}

function sha256_(teks) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); })
    .join('');
}

/** Pembandingan yang lamanya tidak bergantung pada posisi karakter yang berbeda. */
function samaPersis_(a, b) {
  if (a.length !== b.length) return false;
  var beda = 0;
  for (var i = 0; i < a.length; i++) beda |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return beda === 0;
}

/* ===== Akses sheet ===== */

function sheet_(nama) {
  if (!memo_.ss) memo_.ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = memo_.ss.getSheetByName(nama);
  if (!sh) throw new Error('Sheet ' + nama + ' belum ada. Jalankan setup().');
  return sh;
}

/** Membaca satu sheet penuh, sekali per eksekusi. */
function baca_(nama) {
  var kunci = 'data:' + nama;
  if (!memo_[kunci]) {
    var kolom = SHEET_[nama];
    memo_[kunci] = sheet_(nama).getDataRange().getValues().slice(1).map(function (nilai, i) {
      var o = { baris_: i + 2 };
      kolom.forEach(function (k, j) { o[k] = nilai[j] === undefined ? '' : String(nilai[j]); });
      return o;
    });
  }
  return memo_[kunci];
}

function cariUser_(kolom, nilai) {
  return baca_('USERS').filter(function (u) { return u[kolom] === nilai; })[0] || null;
}

function tambah_(nama, obj) {
  tambahBanyak_(nama, [obj]);
}

function tambahBanyak_(nama, daftar) {
  var sh = sheet_(nama);
  var kolom = SHEET_[nama];
  var awal = sh.getLastRow() + 1;
  var kurang = awal + daftar.length - 1 - sh.getMaxRows();
  if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang + 200);
  // Format teks dipasang dulu, supaya base64 yang diawali "+" tidak dianggap rumus.
  sh.getRange(awal, 1, daftar.length, kolom.length)
    .setNumberFormat('@')
    .setValues(daftar.map(function (obj) { return kolom.map(function (k) { return String(obj[k]); }); }));
  delete memo_['data:' + nama];
}

/** Menulis ulang satu baris hasil baca_ dengan perubahan. Panggil di dalam lock. */
function ubah_(nama, lama, perubahan) {
  var kolom = SHEET_[nama];
  sheet_(nama).getRange(lama.baris_, 1, 1, kolom.length)
    .setNumberFormat('@')
    .setValues([kolom.map(function (k) { return String(k in perubahan ? perubahan[k] : lama[k]); })]);
  delete memo_['data:' + nama];
}

function log_(userId, aksi, info) {
  tambah_('LOG', { waktu: waktu_(), user_id: userId, aksi: aksi, info: info });
  // Catatan terlama dibuang, supaya percobaan login massal tidak memenuhi spreadsheet.
  var sh = sheet_('LOG');
  if (sh.getLastRow() > LOG_MAKS_ + 1) sh.deleteRows(2, 500);
}

/** Kalau sesi diberikan, dipastikan lagi master password belum diganti selagi menunggu lock. */
function denganLock_(kerja, sesi) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw galat_('Server sedang sibuk. Coba lagi.');
  try {
    memo_ = { ss: memo_.ss }; // data dibaca ulang setelah lock didapat
    if (sesi) {
      var user = cariUser_('id', sesi.user.id);
      if (!user || user.aktif !== '1' || user.hash_login !== sesi.user.hash_login) throw sesiHabis_();
    }
    return kerja();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

/* ===== Lain-lain ===== */

function waktu_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
}

function galat_(pesan, kode) {
  var e = new Error(pesan);
  e.kode = kode;
  e.publik = true;
  return e;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
