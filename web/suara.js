/* Efek suara. Sepuluh rekaman dari pemilik (suara-*.mp3), sisanya dibuat langsung oleh Web Audio.
   Mengetik sengaja tidak bersuara, supaya panjang password tidak terdengar. */
'use strict';
(() => {
  const SETELAN = 'veronica.suara'; // 'mati' atau 'hidup'; bukan rahasia
  let hidup = true;
  try { hidup = localStorage.getItem(SETELAN) !== 'mati'; } catch { /* penyimpanan diblokir: pakai bawaan */ }

  let ctx = null; let keluar = null; let derau = null; let terbangKini = null;
  // Browser baru mengizinkan suara setelah ada klik atau tombol yang ditekan
  function siap() {
    if (!hidup || !window.AudioContext || navigator.userActivation?.hasBeenActive === false) return false;
    if (!ctx) {
      ctx = new AudioContext();
      keluar = ctx.createGain(); keluar.gain.value = 0.55;
      const batas = ctx.createDynamicsCompressor(); batas.threshold.value = -14; batas.ratio.value = 6;
      keluar.connect(batas).connect(ctx.destination);
      derau = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = derau.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }

  /* ---- Bahan suara. titik: [detik, nilai] ---- */
  const jalur = (param, mulai, titik) => titik.forEach(([t, v], i) => (i ? param.exponentialRampToValueAtTime(v, mulai + t) : param.setValueAtTime(v, mulai + t)));
  const keras = (mulai, lama, puncak, serang, ke) => {
    const g = ctx.createGain();
    jalur(g.gain, mulai, [[0, 0.0001], [serang, puncak], [lama, 0.0001]]);
    g.connect(ke);
    return g;
  };
  function nada(mulai, lama, titik, { jenis = 'sine', puncak = 0.2, serang = 0.005, saring = 0, ke = keluar } = {}) {
    const o = ctx.createOscillator(); o.type = jenis;
    jalur(o.frequency, mulai, titik);
    let ujung = o;
    if (saring) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = saring; ujung = o.connect(f); }
    ujung.connect(keras(mulai, lama, puncak, serang, ke));
    o.start(mulai); o.stop(mulai + lama + 0.02);
  }
  function desis(mulai, lama, titik, { jenis = 'lowpass', q = 0.8, puncak = 0.3, serang = 0.02, ke = keluar } = {}) {
    const s = ctx.createBufferSource(); s.buffer = derau; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = jenis; f.Q.value = q;
    jalur(f.frequency, mulai, titik);
    s.connect(f).connect(keras(mulai, lama, puncak, serang, ke));
    s.start(mulai, Math.random()); s.stop(mulai + lama + 0.02);
  }
  const dentang = (t, puncak = 0.05) => {
    for (const f of [417, 641, 1130, 1870]) nada(t, 0.16, [[0, f], [0.16, f * 0.97]], { jenis: 'triangle', puncak });
    desis(t, 0.05, [[0, 3200], [0.05, 1800]], { jenis: 'bandpass', puncak: puncak * 3, serang: 0.002 });
  };
  const hentakan = (t, ke) => {
    nada(t, 0.5, [[0, 120], [0.4, 34]], { puncak: 0.75, ke });
    desis(t, 0.45, [[0, 900], [0.45, 90]], { puncak: 0.4, serang: 0.004, ke });
  };
  // Saluran sendiri untuk terbang, supaya penerbangan lama bisa dihentikan halus
  function saluranTerbang(t) {
    if (terbangKini) { terbangKini.gain.cancelScheduledValues(t); terbangKini.gain.setTargetAtTime(0, t, 0.03); }
    terbangKini = ctx.createGain(); terbangKini.gain.value = 0.5; terbangKini.connect(keluar); // di bawah rekaman
    return terbangKini;
  }

  const SUARA = {
    klik(t) { nada(t, 0.06, [[0, 1900], [0.06, 1150]], { jenis: 'triangle', puncak: 0.75, serang: 0.002 }); nada(t + 0.035, 0.05, [[0, 2700], [0.05, 2500]], { puncak: 0.32, serang: 0.002 }); },
    kunci(t) { nada(t, 0.2, [[0, 760], [0.2, 240]], { jenis: 'triangle', puncak: 0.5 }); dentang(t + 0.14, 0.09); },
    galat(t) { for (const d of [0, 0.15]) nada(t + d, 0.13, [[0, 196 - d * 260], [0.13, 150 - d * 200]], { jenis: 'square', puncak: 0.16, saring: 900 }); },
    // Lepas landas, menjauh, kembali, lalu mendarat; mengikuti animasi 1,9 detik di kapal3d.js
    terbang(t) {
      const ke = saluranTerbang(t);
      desis(t, 1.9, [[0, 160], [0.3, 2400], [0.75, 900], [1.05, 700], [1.4, 1900], [1.9, 140]], { puncak: 0.5, serang: 0.22, ke });
      desis(t, 0.7, [[0, 500], [0.35, 3600], [0.7, 900]], { jenis: 'bandpass', puncak: 0.22, serang: 0.15, ke });
      nada(t, 1.9, [[0, 42], [0.35, 96], [1, 62], [1.4, 88], [1.9, 38]], { jenis: 'sawtooth', puncak: 0.32, serang: 0.15, saring: 260, ke });
      hentakan(t + 1.77, ke);
    },
    mendarat(t) {
      const ke = saluranTerbang(t);
      desis(t, 1.3, [[0, 2600], [1.05, 420], [1.3, 120]], { puncak: 0.5, serang: 0.08, ke });
      nada(t, 1.25, [[0, 110], [1.25, 40]], { jenis: 'sawtooth', puncak: 0.32, serang: 0.06, saring: 260, ke });
      hentakan(t + 1.05, ke);
    },
    /* Suara adegan GAMA */
    panggil(t) { for (const [d, f] of [[0, 620], [0.13, 930], [0.26, 1240], [0.52, 930], [0.65, 1240]]) nada(t + d, 0.24, [[0, f], [0.24, f * 1.01]], { puncak: 0.14, serang: 0.01 }); desis(t, 0.9, [[0, 1800], [0.9, 4200]], { jenis: 'bandpass', q: 6, puncak: 0.05, serang: 0.1 }); },
    kunciLogam(t) { dentang(t, 0.10); nada(t, 0.28, [[0, 150], [0.28, 48]], { puncak: 0.42, serang: 0.003 }); },
    servo(t) { nada(t, 0.55, [[0, 92], [0.3, 168], [0.55, 84]], { jenis: 'sawtooth', puncak: 0.16, serang: 0.05, saring: 700 }); desis(t, 0.5, [[0, 900], [0.5, 500]], { jenis: 'bandpass', q: 3, puncak: 0.10, serang: 0.05 }); },
    reaktor(t) { nada(t, 1.9, [[0, 44], [0.8, 132], [1.9, 58]], { jenis: 'sawtooth', puncak: 0.34, serang: 0.35, saring: 520 }); nada(t, 1.6, [[0, 220], [0.8, 880], [1.6, 660]], { puncak: 0.12, serang: 0.5 }); desis(t, 1.7, [[0, 300], [0.8, 3800], [1.7, 300]], { puncak: 0.16, serang: 0.6 }); },
    berondong(t) { for (let i = 0; i < 15; i++) { const d = i * 0.076; desis(t + d, 0.06, [[0, 3400], [0.06, 700]], { jenis: 'bandpass', q: 1.2, puncak: 0.20, serang: 0.002 }); nada(t + d, 0.07, [[0, 1500 - i * 12], [0.07, 260]], { jenis: 'sawtooth', puncak: 0.07, serang: 0.002, saring: 2600 }); } },
    kilat(t) { for (const d of [0, 0.09, 0.15, 0.27, 0.36]) { desis(t + d, 0.09, [[0, 6200], [0.09, 1800]], { jenis: 'bandpass', q: 2, puncak: 0.16, serang: 0.002 }); nada(t + d, 0.08, [[0, 180 + d * 900], [0.08, 90]], { jenis: 'square', puncak: 0.05, serang: 0.002, saring: 3200 }); } },
    ledak(t) { nada(t, 0.55, [[0, 120], [0.55, 32]], { puncak: 0.5, serang: 0.003 }); desis(t, 0.6, [[0, 2600], [0.6, 160]], { puncak: 0.32, serang: 0.004 }); },
    dentum(t) { hentakan(t, keluar); nada(t, 1.1, [[0, 74], [1.1, 26]], { puncak: 0.7, serang: 0.004 }); dentang(t + 0.03, 0.07); desis(t + 0.05, 1.3, [[0, 700], [1.3, 120]], { puncak: 0.22, serang: 0.05 }); },
  };

  /* ---- Rekaman: nama file dan kerasnya ---- */
  const REKAMAN = { buka: 0.7, masuk: 1, wujud: 0.55, part: 0.6 };
  const pemutar = {};
  const ambil = (nama) => {
    if (!pemutar[nama]) { pemutar[nama] = new Audio(`suara-${nama}.mp3`); pemutar[nama].preload = 'auto'; pemutar[nama].volume = REKAMAN[nama]; }
    return pemutar[nama];
  };
  const hentikan = (...nama) => { for (const n of nama) pemutar[n]?.pause(); };
  // Diputar dari awal lagi kalau masih berbunyi. Gagal putar tidak mengganggu aplikasi.
  function putar(nama) {
    const a = ambil(nama);
    a.pause(); a.currentTime = 0;
    return a.play();
  }

  /* ---- Rekaman adegan GAMA: diunduh saat GAMA pertama kali dipanggil. keras: penguatan; lama: detik sebelum memudar ---- */
  const ADEGAN = { pesan: { keras: 0.9 }, ubah: { keras: 0.9 }, fusi: { keras: 1.6 }, jet: { keras: 1, lama: 4.2 }, ledakan: { keras: 2, lama: 5 }, robot: { keras: 1.3 } };
  const panggung = {};
  function siapkanAdegan() {
    if (!siap()) return false;
    for (const [nama, { keras: k }] of Object.entries(ADEGAN)) if (!panggung[nama]) { const a = new Audio(`suara-${nama}.mp3`); a.preload = 'auto'; const g = ctx.createGain(); g.gain.value = k; ctx.createMediaElementSource(a).connect(g).connect(keluar); panggung[nama] = { a, g }; }
    return true;
  }
  function mainkan(nama) {
    if (!siapkanAdegan()) return; const { a, g } = panggung[nama]; const { keras: k, lama } = ADEGAN[nama]; const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(k, t); if (lama) g.gain.setTargetAtTime(0, t + lama, 0.22); clearTimeout(panggung[nama].henti);
    a.pause(); a.currentTime = 0; a.play().catch(() => {}); if (nama === 'pesan') mengalah(24000); // musik mengecil sampai adegannya selesai
  }
  /** Adegannya dilewati: semua rekamannya memudar lalu berhenti. */
  function hening() {
    if (!ctx) return; const t = ctx.currentTime;
    for (const x of Object.values(panggung)) { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, 0.06); clearTimeout(x.henti); x.henti = setTimeout(() => x.a.pause(), 350); }
    mengalah(300);
  }

  /* ---- Musik latar di semua halaman. Punya tombol sendiri, supaya bisa dimatikan tanpa mematikan efek suara ---- */
  const SETELAN_MUSIK = 'veronica.musik'; const KERAS_MUSIK = 0.12; // rekamannya keras, jadi diputar pelan di belakang
  const SAMBUNG = 20.5; // detik; setelah ini rekaman memudar lalu hening, jadi putaran berikutnya mulai di sini
  let musik = true; let lagu = null; let saluranMusik = null; let tungguMusik = 0; let tungguKeras = 0;
  try { musik = localStorage.getItem(SETELAN_MUSIK) !== 'mati'; } catch { /* pakai bawaan */ }
  function siapkanLagu() {
    saluranMusik = ctx.createGain(); saluranMusik.gain.value = 0; saluranMusik.connect(ctx.destination);
    lagu = [0, 1].map(() => { const a = new Audio('musik.mp3'); a.preload = 'auto'; ctx.createMediaElementSource(a).connect(saluranMusik); return a; });
    lagu.forEach((a, i) => a.addEventListener('timeupdate', () => {
      const lain = lagu[1 - i];
      if (a.currentTime < SAMBUNG || a.paused || a.lanjut) return;
      a.lanjut = true; lain.lanjut = false; lain.currentTime = 0.3; lain.play().catch(() => {});
    }));
  }
  const bolehMusik = () => hidup && musik && !document.hidden;
  const kerasMusik = (nilai, lama) => { const t = ctx.currentTime; const g = saluranMusik.gain; const kini = g.value; g.cancelScheduledValues(t); g.setValueAtTime(kini, t); g.linearRampToValueAtTime(nilai, t + lama); };
  /** Menyalakan atau menghentikan musik sesuai keadaan sekarang. Berputar terus di semua halaman, dilanjutkan dari tempat berhentinya. */
  function aturMusik(jeda = 0) {
    clearTimeout(tungguMusik);
    if (!bolehMusik()) { if (lagu) { for (const a of lagu) a.pause(); saluranMusik.gain.cancelScheduledValues(0); saluranMusik.gain.value = 0; } return; }
    tungguMusik = setTimeout(() => {
      if (!bolehMusik() || !siap()) return;
      if (!lagu) siapkanLagu();
      if (lagu.some((a) => !a.paused)) return;
      let a = lagu.find((x) => x.currentTime > 0 && !x.ended && !x.lanjut);
      if (!a) { a = lagu[0]; a.lanjut = false; a.currentTime = 0.3; }
      a.play().catch(() => {});
      kerasMusik(KERAS_MUSIK, 3);
    }, jeda);
  }
  /** Mengecil selama suara berhasil masuk berbunyi, lalu kembali. */
  function mengalah(lama) {
    if (!lagu || !bolehMusik()) return;
    kerasMusik(KERAS_MUSIK * 0.3, 0.4);
    clearTimeout(tungguKeras); tungguKeras = setTimeout(() => { if (bolehMusik()) kerasMusik(KERAS_MUSIK, 2); }, lama);
  }
  document.addEventListener('visibilitychange', () => aturMusik()); // berhenti selama tab ditinggal

  const bunyi = (nama) => {
    if (nama in REKAMAN) { if (hidup) putar(nama).catch(() => {}); return; }
    if (nama in ADEGAN) { if (hidup) mainkan(nama); return; }
    if (nama === 'hening') { hening(); return; }
    if (nama === 'panggil') siapkanAdegan();
    if (siap()) SUARA[nama]?.(ctx.currentTime + 0.01);
  };

  // Suara pembuka: langsung kalau browser mengizinkan, kalau tidak saat klik atau tombol pertama
  const sentuhan = ['pointerup', 'keydown'];
  function sentuhPertama() {
    for (const s of sentuhan) document.removeEventListener(s, sentuhPertama, true);
    if (!hidup) return;
    for (const n of Object.keys(REKAMAN)) ambil(n);
    if (!pemutar.buka.currentTime) bunyi('buka');
    aturMusik(3500); // sesudah suara pembuka
  }
  for (const s of sentuhan) document.addEventListener(s, sentuhPertama, true);
  if (hidup) putar('buka').catch(() => {});

  // Berhasil masuk: kepala halaman muncul, suaranya berbunyi sekali. Saat brankas dikunci, rekamannya berhenti; musik latar jalan terus.
  const kepala = document.getElementById('bilah');
  new MutationObserver(() => { if (document.body.classList.contains('tamu') && !kepala.hidden) return; /* beranda pengunjung */ hentikan(...Object.keys(REKAMAN)); if (!kepala.hidden) { bunyi('masuk'); mengalah(9000); } }).observe(kepala, { attributeFilter: ['hidden'] });

  document.addEventListener('veronica:suara', ({ detail }) => bunyi(detail));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, summary');
    if (b && !b.matches('.tombol-suara, .tombol-musik')) bunyi(b.id === 'tombol-keluar' ? 'kunci' : 'klik');
  }, true);
  // Pesan galat di form
  new MutationObserver((ubah) => { if (ubah.some((u) => u.target.matches?.('.pesan') && u.target.textContent)) bunyi('galat'); })
    .observe(document.body, { childList: true, subtree: true });

  const tombol = document.querySelectorAll('.tombol-suara');
  const tombolMusik = document.querySelectorAll('.tombol-musik');
  const simpan = (nama, nilai) => { try { localStorage.setItem(nama, nilai ? 'hidup' : 'mati'); } catch { /* tidak tersimpan, tetap berlaku sekarang */ } };
  const tulis = () => {
    for (const t of tombol) { t.setAttribute('aria-pressed', hidup); t.title = hidup ? 'Mute all sound' : 'Turn sound on'; }
    for (const t of tombolMusik) { t.setAttribute('aria-pressed', hidup && musik); t.title = hidup && musik ? 'Mute music' : 'Play music'; }
  };
  for (const t of tombol) t.addEventListener('click', () => {
    hidup = !hidup;
    simpan(SETELAN, hidup);
    tulis();
    if (hidup) bunyi('klik'); else { hentikan(...Object.keys(REKAMAN)); for (const x of Object.values(panggung)) x.a.pause(); ctx?.suspend().catch(() => {}); }
    aturMusik();
  });
  for (const t of tombolMusik) t.addEventListener('click', () => {
    musik = !(hidup && musik);
    if (musik && !hidup) { hidup = true; simpan(SETELAN, true); } // musik diminta saat semua suara mati
    simpan(SETELAN_MUSIK, musik); tulis(); aturMusik();
  });
  tulis();
})();
