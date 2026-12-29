/* Menu Portfolio: delapan robot berputar pelan membentuk lingkaran. Robot yang dipilih melesat keluar,
   kembali dari sisi kiri, lalu membuka panel isinya (diisi oleh app.js).
   Hanya hiasan dan tombol: berkas ini tidak menerima isi brankas. Mesin gambarnya dari kapal3d.js, bentuknya dari robot.js. */
'use strict';
(() => {
  const galeri = document.querySelector('.galeri'); const formasi = galeri.querySelector('.formasi');
  const { DATA, BENTUK, buatModel, buatMesin, bacaCahaya, modelUtama, suara } = KAPAL3D;
  const N = ROBOT.NAMA.length; const JARAK = 2 * Math.PI / N;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const kabari = (nama, detail) => document.dispatchEvent(new CustomEvent(nama, { detail }));

  /* ---- Tombol: satu per robot, mengikuti letaknya. Judulnya ditulis app.js. ---- */
  const tombol = ROBOT.NAMA.map((nama, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'robot'; b.dataset.robot = i + 1;
    const label = document.createElement('span'); label.className = 'robot-label';
    const judul = document.createElement('b'); judul.textContent = 'Soon';
    const kecil = document.createElement('small'); kecil.textContent = nama;
    label.append(judul, kecil); b.append(label);
    b.addEventListener('click', () => { if (!tergeser) pilih(i); });
    b.addEventListener('focus', () => { fokus = i; mulai(); });
    b.addEventListener('blur', () => { fokus = -1; });
    formasi.append(b);
    return b;
  });

  const kanvas = document.createElement('canvas');
  kanvas.className = 'galeri-3d'; kanvas.setAttribute('aria-hidden', 'true');
  formasi.prepend(kanvas);

  /* ---- Model dibuat satu per satu saat browser senggang, supaya halaman tidak tersendat ---- */
  let bagian = null; let mesin = null; let gagal = false; const model = [];
  const senggang = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  function siapkan(sekarang = false) {
    if (mesin || gagal) return;
    do {
      const i = model.length;
      if (i < N) model.push(ROBOT.RANCANGAN[i] ? buatModel(ROBOT.RANCANGAN[i]) : modelUtama());
      else if (i === N) model.push(buatModel(ROBOT.cincin));
      else { pasang(); return; }
    } while (sekarang);
    senggang(() => siapkan(), { timeout: 1500 });
  }
  /** Semua model digabung menjadi satu; bagian mencatat awal dan jumlah titiknya. */
  function gabung() {
    const satukan = (nama) => {
      const semua = new Float32Array(model.reduce((s, m) => s + m[nama].length, 0)); let awal = 0;
      for (const m of model) { semua.set(m[nama], awal); awal += m[nama].length; }
      return semua;
    };
    const hasil = { bidang: satukan('bidang'), garis: satukan('garis'), api: satukan('api') };
    let [a, b, c] = [0, hasil.bidang.length / DATA, (hasil.bidang.length + hasil.garis.length) / DATA];
    bagian = model.map((m) => {
      const p = { bidang: [a, m.bidang.length / DATA], garis: [b, m.garis.length / DATA], api: [c, m.api.length / DATA] };
      a += p.bidang[1]; b += p.garis[1]; c += p.api[1];
      return p;
    });
    return hasil;
  }
  function cahayaSemua(jumlah) {
    const hasil = new Uint8Array(jumlah * 2).fill(255);
    hasil.set(bacaCahaya(bagian[0].bidang[1]));
    for (let r = 1; r < N; r++) {
      const c = typeof CAHAYA_KAPAL === 'undefined' ? null : CAHAYA_KAPAL[r]; const [awal, titik] = bagian[r].bidang;
      if (c?.titik !== titik) continue; // bentuknya sudah diubah: dianggap terbuka semua
      const isi = atob(c.data);
      for (let i = 0; i < titik; i++) hasil[(awal + i) * 2] = (isi.charCodeAt(i) >> 4) * 17;
    }
    return hasil;
  }
  function pasang() {
    mesin = buatMesin(kanvas, () => ({ model: gabung(), cahaya: cahayaSemua, peta: [2048, 1024] }));
    model.length = 0;
    if (!mesin) { gagal = true; kanvas.remove(); galeri.classList.add('tanpa-3d'); return; }
    kanvas.addEventListener('webglcontextlost', () => { mesin = null; gagal = true; kanvas.remove(); galeri.classList.add('tanpa-3d'); });
    sesuaikan(); mulai();
  }

  /* ---- Keadaan ---- */
  let lebar = 0; let tinggi = 0; let mutu = 1;
  let sudut = 0; let lajuSudut = 0; let bingkai = 0; let lama = 0;
  let kursor = null; let dekat = -1; let fokus = -1; let seret = null; let tergeser = false;
  let dipilih = -1; let fase = 'formasi'; let waktu = 0; let sudahBuka = false; // fase: formasi, pergi, isi, pulang
  let tungguBuka = 0;
  let batas = 9; // dibuka pertama kali sebagai cetak biru
  const besar = new Float32Array(N).fill(1); const nyala = new Float32Array(N).fill(4);
  const halus = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  const antara = (a, b, t) => a + (b - a) * t;

  /** Letak robot di formasi: x, y pusat badan (px), s px per meter, dalam 0 (depan) sampai 1 (belakang). */
  function letak(i) {
    const a = i * JARAK + sudut; const c = Math.cos(a); const dalam = (1 - c) / 2;
    const s = Math.min(tinggi * 0.46 / 13, lebar / 46) / (1 + dalam * 1.15);
    const jari = Math.min(lebar * 0.40, tinggi * 1.02);
    return { x: lebar / 2 + Math.sin(a) * jari * (1 - dalam * 0.28), y: tinggi * 0.565 - dalam * tinggi * 0.33, s, dalam, hadap: a, guling: 0 };
  }
  const sempit = () => lebar < 900;
  /** Tempat berhenti di samping panel, mendatar dengan hidung ke kanan. */
  function parkir() {
    if (sempit()) { const s = Math.min(lebar / 17, tinggi / 14); return { x: lebar * 0.53, y: tinggi * 0.5, s }; }
    const kiri = galeri.clientWidth * 0.33 - kanvas.offsetLeft; // tepi kiri panel, sama dengan di style.css
    const s = Math.min(32, Math.max(kiri, 300) / 14.5, tinggi / 13);
    return { x: kiri - s * 5.6, y: tinggi * 0.5, s };
  }

  /* ---- Memilih dan melepas ---- */
  function pilih(i) {
    if (fase !== 'formasi') return;
    dipilih = i; waktu = 0; sudahBuka = false;
    galeri.dataset.fase = 'isi';
    for (const b of tombol) b.disabled = true;
    suara('part');
    if (tenang.matches || !mesin) { fase = 'isi'; buka(); mulai(); return; }
    fase = 'pergi'; suara('terbang'); mulai();
    clearTimeout(tungguBuka); tungguBuka = setTimeout(() => { if (dipilih === i && !sudahBuka) buka(); }, 1350); // tepat waktu walau gambarnya tersendat
  }
  function buka() { sudahBuka = true; kabari('veronica:robot', dipilih + 1); mulai(); }
  function pulang(langsung = false) {
    if (dipilih < 0) return;
    clearTimeout(tungguBuka);
    for (const b of tombol) b.disabled = false;
    galeri.dataset.fase = 'formasi'; waktu = 0;
    if (langsung || tenang.matches || !mesin) { fase = 'formasi'; dipilih = -1; } else { fase = 'pulang'; suara('mendarat'); }
    mulai();
  }
  document.addEventListener('veronica:pulang', ({ detail }) => pulang(detail?.langsung));
  document.addEventListener('veronica:menu', ({ detail }) => {
    if (fase !== 'formasi') pulang(true);
    if (detail.menu !== 'portfolio' || detail.diam) return;
    siapkan(true); suara('wujud'); mulai();
  });

  /* ---- Gambar ---- */
  function arah(hadap, angguk, guling) {
    const [a, b, c, d, e, f] = [Math.cos(hadap), Math.sin(hadap), Math.cos(angguk), Math.sin(angguk), Math.cos(guling), Math.sin(guling)];
    return [[a, d * b, -c * b], [0, c, d], [b, -d * a, c * a]].flatMap(([x, y, z]) => [x * e - y * f, x * f + y * e, z]);
  }
  const ANGGUK = 0.27; const LANTAI = -7.2;

  /** Keadaan semua robot pada saat ini, dari belakang ke depan. */
  function susunan(kini) {
    const daftar = [];
    for (let i = 0; i < N; i++) {
      const p = { i, ...letak(i), kuat: 1, api: nyala[i], angguk: ANGGUK, tegak: 1 };
      p.s *= besar[i] * ROBOT.BESAR[i];
      p.y += tenang.matches ? 0 : Math.sin(kini / 900 + i * 1.9) * p.s * 0.16;
      if (fase !== 'formasi') {
        if (i !== dipilih) { // yang lain menyingkir
          const t = fase === 'pergi' ? halus(waktu / 0.5) : fase === 'pulang' ? 1 - halus((waktu - 0.25) / 0.6) : 1;
          p.kuat = 1 - t; p.y -= t * tinggi * 0.10; p.s *= 1 - t * 0.35;
        } else {
          const q = { ...parkir() }; const f = { ...p }; const panjang = q.s * 8;
          q.y += Math.sin(kini / 700) * 5;
          let t;
          if (fase === 'pergi') {
            const bangkit = halus(waktu / 0.5);
            p.tegak = 1 - bangkit;
            if (waktu < 1.02) {
              const lari = Math.max(0, (waktu - 0.42) / 0.6) ** 2.6;
              p.x = antara(f.x - bangkit * 30, lebar + panjang * 1.6, lari); p.y = antara(f.y, tinggi * 0.45, bangkit); p.s = antara(f.s, q.s, bangkit);
              p.api = antara(f.api, 11, halus((waktu - 0.2) / 0.4));
            } else {
              const datang = 1 - (1 - Math.min(1, (waktu - 1.02) / 0.75)) ** 3;
              p.x = antara(-panjang * 1.3, q.x, datang); p.y = q.y; p.s = q.s; p.api = antara(11, 5, datang);
            }
            t = 1;
          } else if (fase === 'isi') { p.x = q.x; p.y = q.y; p.s = q.s; p.tegak = 0; p.api = 5; } else {
            t = halus(waktu / 0.85); p.x = antara(q.x, f.x, t); p.y = antara(q.y, f.y, t) - Math.sin(t * Math.PI) * tinggi * 0.12; p.s = antara(q.s, f.s, t); p.tegak = halus((waktu - 0.25) / 0.6); p.api = antara(7, f.api, t);
          }
          p.guling = -Math.PI / 2 * (1 - p.tegak); p.angguk = ANGGUK * p.tegak + 0.12 * (1 - p.tegak);
          p.hadap = antara(0.55 + Math.sin(kini / 1700) * 0.35, f.hadap, p.tegak); p.dalam = -1;
        }
      }
      if (p.kuat > 0.01) daftar.push(p);
    }
    return daftar.sort((a, b) => b.dalam - a.dalam);
  }

  function gambarkan(kini) {
    const { gl, uR, uS, uO, uB, uSendi, uLepas, uWaktu, uApi, uPilih, uSorot, uSaja, uTurun, uLantai, uMerah, uKuat, uBayang, uPetak, bayangan, peta } = mesin;
    const r = kanvas.width / lebar; const daftar = susunan(kini);
    gl.uniform2f(uSaja, -9, -9); gl.uniform2f(uSorot, -9, -9); gl.uniform1f(uTurun, 0); gl.uniform1f(uLantai, 0); gl.uniform1f(uB, batas);
    gl.uniform1f(uWaktu, tenang.matches ? 0 : kini / 1000 % 600);
    const wujud = (p) => {
      const v = p.i ? [0, 0, 0, 0, 0, 0] : BENTUK.portfolio;
      gl.uniform4f(uSendi, v[0], v[1], v[2], v[3]); gl.uniform2f(uLepas, v[4], v[5]);
      gl.uniformMatrix3fv(uR, false, arah(p.hadap - (p.i ? 0.25 : 0.42), p.angguk, p.guling));
    };
    // Bayangan semua robot dulu, masing-masing di petaknya sendiri
    if (bayangan) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bayangan); gl.viewport(0, 0, 2048, 1024); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.uniform1f(uBayang, 1); gl.uniform1f(uPilih, 2);
      for (const p of daftar) { gl.viewport(p.i % 4 * 512, (p.i >> 2) * 512, 512, 512); wujud(p); gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].bidang); }
      gl.uniform1f(uBayang, 0); gl.uniform1f(uPilih, 0); gl.colorMask(true, true, true, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, peta);
    }
    gl.viewport(0, 0, kanvas.width, kanvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const p of daftar) {
      gl.clear(gl.DEPTH_BUFFER_BIT); // digambar dari belakang ke depan
      const taruh = (y) => gl.uniform2f(uO, p.x / lebar * 2 - 1, 1 - y / tinggi * 2);
      gl.uniform2f(uS, 2 * p.s / lebar, 2 * p.s / tinggi);
      // Cincin landasan tidak ikut berguling, dan memudar saat robotnya pergi
      const cincin = p.kuat * p.tegak;
      if (cincin > 0.02) {
        gl.uniform4f(uSendi, 0, 0, 0, 0); gl.uniform2f(uLepas, 0, 0); gl.uniform1f(uB, -99);
        gl.uniformMatrix3fv(uR, false, arah(0, ANGGUK, 0)); gl.uniform1f(uKuat, cincin * antara(1, 0.55, Math.max(0, p.dalam)));
        taruh(p.y - LANTAI * p.s); gl.drawArrays(gl.TRIANGLES, ...bagian[N].bidang); gl.uniform1f(uB, batas);
      }
      wujud(p); taruh(p.y); gl.uniform1f(uMerah, p.tegak); gl.uniform1f(uKuat, p.kuat); gl.uniform1f(uApi, batas > -6 ? 0 : p.api);
      gl.uniform4f(uPetak, p.i % 4 * 0.25, (p.i >> 2) * 0.5, 0.25, 0.5);
      gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].bidang);
      if (batas > -9 || p.s * r > 22) gl.drawArrays(gl.LINES, ...bagian[p.i].garis);
      if (batas <= -6) { gl.depthMask(false); gl.uniform1f(uKuat, p.kuat); gl.drawArrays(gl.TRIANGLES, ...bagian[p.i].api); gl.depthMask(true); }
    }
    mesin.gambarPijar();
  }

  /* ---- Tombol mengikuti robotnya ---- */
  function letakkanTombol() {
    let depan = 0;
    tombol.forEach((b, i) => {
      const p = letak(i); const s = p.s * besar[i];
      if (letak(depan).dalam > p.dalam) depan = i;
      b.style.width = `${s * 11}px`; b.style.height = `${s * 14.5}px`;
      b.style.transform = `translate(${p.x + kanvas.offsetLeft - s * 5.5}px, ${p.y - s * 6.8}px)`;
      b.style.zIndex = Math.round(20 - p.dalam * 18);
      b.classList.toggle('kiri', p.x + s * 5 + 210 > lebar && p.x > lebar / 2);
    });
    const tampil = fokus >= 0 && tombol[fokus].matches(':focus-visible') ? fokus : dekat >= 0 ? dekat : depan;
    tombol.forEach((b, i) => b.classList.toggle('tampil', i === tampil && fase === 'formasi' && batas <= -9));
  }
  function cariDekat() {
    dekat = -1;
    if (!kursor || fase !== 'formasi') return;
    let terbaik = 1;
    for (let i = 0; i < N; i++) {
      const p = letak(i); const d = Math.hypot((kursor.x - p.x) / (p.s * 7.5), (kursor.y - p.y) / (p.s * 9)) + p.dalam * 0.25;
      if (d < terbaik) { terbaik = d; dekat = i; }
    }
  }

  let lambat = 0; let hitung = 0; let jumlahWaktu = 0;
  function langkah(kini) {
    bingkai = 0;
    if (!mesin || !lebar || !kanvas.clientWidth) return;
    const jarak = kini - lama; const dt = Math.max(0, Math.min(0.05, jarak / 1000)); lama = kini;
    // Komputer lambat: ketajaman diturunkan bertahap
    if (jarak > 0 && jarak < 1000 && batas <= -9) {
      jumlahWaktu += jarak; hitung++;
      if (jumlahWaktu > 900) { lambat = jumlahWaktu / hitung > 26 ? lambat + 1 : 0; jumlahWaktu = hitung = 0; if (lambat > 1 && mutu > 0.5) { mutu = Math.max(0.5, mutu * 0.75); lambat = 0; sesuaikan(); } }
    }
    if (tenang.matches) batas = -9; else if (batas > -9) batas -= dt * 16;
    if (fase !== 'formasi') waktu += Math.min(0.3, Math.max(0, jarak / 1000));
    if (fase === 'pergi' && waktu > 1.78) fase = 'isi';
    if (fase === 'pulang' && waktu > 0.9) { fase = 'formasi'; dipilih = -1; }
    cariDekat();
    const berhenti = tenang.matches || fase !== 'formasi' || dekat >= 0 || fokus >= 0 || seret;
    lajuSudut += ((berhenti ? 0 : 0.17) - lajuSudut) * (1 - Math.exp(-(berhenti ? 7 : 2.5) * dt));
    sudut += lajuSudut * dt;
    for (let i = 0; i < N; i++) {
      const kena = fase === 'formasi' && (i === dekat || i === fokus); const k = 1 - Math.exp(-9 * dt);
      besar[i] += ((kena ? 1.12 : 1) - besar[i]) * k; nyala[i] += ((kena ? 6.5 : 3.6) - nyala[i]) * k;
    }
    letakkanTombol(); gambarkan(kini);
    formasi.style.cursor = dekat >= 0 && fase === 'formasi' ? 'pointer' : '';
    if (!tenang.matches || fase === 'pergi') mulai();
  }
  function mulai() { if (!bingkai && mesin) bingkai = requestAnimationFrame(langkah); }

  /* ---- Mouse dan sentuhan ---- */
  const titik = (e) => { const k = kanvas.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; };
  formasi.addEventListener('pointermove', (e) => {
    if (seret) {
      const dx = e.clientX - seret.x; seret.x = e.clientX; seret.jauh += Math.abs(dx);
      if (seret.jauh > 8) { tergeser = true; sudut += dx / Math.max(260, lebar * 0.4); }
    }
    kursor = e.pointerType === 'mouse' ? titik(e) : null; mulai();
  });
  formasi.addEventListener('pointerleave', () => { kursor = null; });
  formasi.addEventListener('pointerdown', (e) => { tergeser = false; if (fase === 'formasi' && !e.button) seret = { x: e.clientX, jauh: 0 }; });
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => { seret = null; });
  // Klik di dekat robot sama dengan klik robotnya
  formasi.addEventListener('click', (e) => { if (!tergeser && !e.target.closest('.robot') && dekat >= 0) pilih(dekat); });

  function sesuaikan() {
    lebar = kanvas.clientWidth; tinggi = kanvas.clientHeight;
    if (!lebar || !tinggi) return;
    const r = Math.min(2, Math.max(1.25, devicePixelRatio || 1), Math.max(1, Math.sqrt(1.9e6 / (lebar * tinggi)))) * mutu;
    const l = Math.round(lebar * r); const t = Math.round(tinggi * r);
    if (kanvas.width !== l || kanvas.height !== t) { kanvas.width = l; kanvas.height = t; }
  }
  new ResizeObserver(() => { sesuaikan(); lama = performance.now(); if (mesin && lebar) { letakkanTombol(); gambarkan(lama); mulai(); } }).observe(kanvas);

  // Mulai menyiapkan model setelah berhasil masuk, supaya menu Portfolio langsung terbuka
  const kepala = document.getElementById('bilah');
  new MutationObserver(() => { if (!kepala.hidden && !model.length) setTimeout(() => siapkan(), 2500); }).observe(kepala, { attributeFilter: ['hidden'] });
})();
