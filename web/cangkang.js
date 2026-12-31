/* Cangkang halaman masuk dan daftar: model 3D sungguhan, digambar WebGL lalu disalin ke kanvas di tiap panel.
   Bentuknya disapu dari dua garis tepi (luar dan kaca) dengan penampang membulat. Hanya digambar saat ada yang bergerak.
   Satuan: 460 x 768 per panel, y ke atas dari tengah. Tanpa WebGL, pod.svg di style.css tetap tampil. */
'use strict';
(() => {
  const panel = [...document.querySelectorAll('.gerbang :is(.cetak-kiri, .panel)')];
  const besar = matchMedia('(min-width: 1241px) and (min-height: 560px)'); const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const LEBAR = 540; const TINGGI = 768; const JARAK = 1500; const CX = 190;

  /* ---- Garis tepi ---- */
  const bezier = (awal, ruas) => { const hasil = []; let p = awal; for (const [a, b, c, d, e, f] of ruas) { for (let i = 0; i < 40; i++) { const t = i / 40; const k = 1 - t; hasil.push([0, 1].map((n) => k ** 3 * p[n] + 3 * k * k * t * [a, b][n] + 3 * k * t * t * [c, d][n] + t ** 3 * [e, f][n])); } p = [e, f]; } return hasil; };
  const KACA = bezier([95, 26], [[130, 8, 185, 18, 230, 58], [290, 115, 340, 200, 376, 275], [398, 325, 396, 365, 384, 392], [374, 414, 350, 424, 346, 452], [342, 484, 366, 500, 346, 538], [312, 604, 270, 668, 225, 712], [185, 748, 130, 760, 92, 738], [40, 700, 14, 540, 14, 384], [14, 230, 40, 62, 95, 26]]);
  const LUAR = bezier([200, 0], [[300, 55, 372, 165, 415, 255], [465, 345, 465, 425, 415, 513], [372, 603, 300, 713, 200, 768], [60, 862, -190, 870, -190, 384], [-190, -102, 60, -94, 200, 0]]);
  /** Jarak garis tepi dari pusat pada sudut tertentu. */
  function jari(garis) {
    const D = garis.map(([x, y]) => [Math.atan2(384 - y, x - CX), Math.hypot(x - CX, 384 - y)]).sort((a, b) => a[0] - b[0]);
    const penuh = [[D[D.length - 1][0] - 2 * Math.PI, D[D.length - 1][1]], ...D, [D[0][0] + 2 * Math.PI, D[0][1]]];
    return (s) => { let a = 0; let b = penuh.length - 1; while (b - a > 1) { const t = (a + b) >> 1; if (penuh[t][0] <= s) a = t; else b = t; } const [p, q] = [penuh[a], penuh[b]]; return p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0] || 1); };
  }
  /* Penampang cangkang dari tepi luar (0) ke kaca (1): [letak, tinggi] */
  const PENAMPANG = [[0, -46], [0.006, -34], [0.03, -17], [0.08, 0], [0.17, 15], [0.30, 26], [0.45, 31], [0.60, 31], [0.70, 27], [0.745, 22], [0.765, 15], [0.785, 10], [0.83, 9], [0.90, 8], [0.93, 3], [0.95, -5], [1, -7]];
  function penampang(v) { // Catmull-Rom, jadi tepinya membulat
    const x = v * (PENAMPANG.length - 1); const i = Math.min(PENAMPANG.length - 2, Math.floor(x)); const t = x - i; const A = (n) => PENAMPANG[Math.max(0, Math.min(PENAMPANG.length - 1, n))];
    return [0, 1].map((k) => { const [a, b, c, d] = [A(i - 1)[k], A(i)[k], A(i + 1)[k], A(i + 2)[k]]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); });
  }
  /** Seluruh cangkang melengkung ke belakang di tepi dalam, atas, dan bawah. */
  const lengkung = (x, y) => -62 * Math.max(0, (x - 90) / 370) ** 2 - 46 * (y / 384) ** 2;

  /* ---- Jaring: titik [x y z, nx ny nz, sudut, letak, lebar, bahan] ---- */
  const TOMBOL = [398, 384 - 455];
  function bangun() {
    const titik = []; const segi = []; const rl = jari(LUAR); const rk = jari(KACA); const tegak = [];
    const kisi = (nu, nv, f, bahan, tutup = true) => {
      const P = []; const awal = titik.length / 10;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
      const di = (i, j) => P[Math.max(0, Math.min(nv, j)) * (nu + 1) + (tutup ? (i + nu) % nu : i)];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [a, b, c, d] = [di(i - 1, j), di(i + 1, j), di(i, j - 1), di(i, j + 1)]; const u = [0, 1, 2].map((k) => b[k] - a[k]); const v = [0, 1, 2].map((k) => d[k] - c[k]);
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n); n = l > 1e-6 ? n.map((x) => x / l) : [0, 0, 1]; if (n[2] < 0 && bahan !== 0) n = n.map((x) => -x);
        const p = P[j * (nu + 1) + i]; titik.push(p[0], p[1], p[2], ...n, p[3], p[4], p[5], bahan);
        if (i < nu && j < nv) { const o = awal + j * (nu + 1) + i; segi.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); }
      }
    };
    const S = (u) => -Math.PI + u * 2 * Math.PI; const kutub = (s, r) => [CX + Math.cos(s) * r, Math.sin(s) * r];
    // Bayangan lembut di belakang cangkang
    kisi(160, 10, (u, v) => { const s = S(u); const [x, y] = kutub(s, rl(s) - 16 + v * 82); return [x - 6 * v, y - 12 * v, -120, s, v, 0]; }, 3);
    kisi(480, 80, (u, v) => { const s = S(u); const [a, z] = penampang(v); const [o, k] = [rl(s), rk(s)]; const [x, y] = kutub(s, o + (k - o) * a); return [x, y, z + lengkung(x, y), s, a, o - k]; }, 0);
    kisi(240, 30, (u, v) => { const s = S(u); const k = rk(s); const m = 1 - v; const [x, y] = kutub(s, k * m); return [x, y, -7 + 26 * (1 - m ** 2.6) + lengkung(x, y) * (0.35 + 0.65 * m), s, k * v, k]; }, 1);
    // Tombol: cincin logam bertingkat, menghadap searah permukaan cangkang di situ
    const [bx, by] = TOMBOL; const tinggiDi = (x, y) => { const s = Math.atan2(y, x - CX); const a = (rl(s) - Math.hypot(x - CX, y)) / (rl(s) - rk(s)); let v = 0; while (v < 1 && penampang(v)[0] < a) v += 0.002; return penampang(v)[1] + lengkung(x, y); };
    const z0 = tinggiDi(bx, by); const nx = -(tinggiDi(bx + 9, by) - tinggiDi(bx - 9, by)) / 18 * 0.6; const ny = -(tinggiDi(bx, by + 9) - tinggiDi(bx, by - 9)) / 18 * 0.6; tegak.push(bx, by, z0);
    const R = [[29, -7], [28, 1], [26, 3.5], [23.5, 3], [22.6, -1], [21.4, -1.5], [20.6, 3], [19.4, 6.2], [16.8, 7], [14.6, 6], [13.6, 3], [12.6, 2.6], [11.6, 4.4], [8, 6.6], [4, 7.6], [0.01, 7.9]];
    kisi(72, 60, (u, v) => { const s = u * 2 * Math.PI; const x = v * (R.length - 1); const i = Math.min(R.length - 2, Math.floor(x)); const t = x - i; const h = t * t * (3 - 2 * t); const r = R[i][0] + (R[i + 1][0] - R[i][0]) * t; const z = R[i][1] + (R[i + 1][1] - R[i][1]) * h; const [dx, dy] = [Math.cos(s) * r, Math.sin(s) * r]; return [bx + dx + nx * z, by + dy + ny * z, z0 + z - nx * dx - ny * dy, s, r, 1]; }, 2);
    return { titik: new Float32Array(titik), segi: new Uint32Array(segi), tombol: tegak };
  }

  const VS = `attribute vec3 p; attribute vec3 n; attribute vec4 q; uniform mat3 putar; uniform float cermin; varying vec3 P; varying vec3 N; varying vec3 W; varying vec4 Q;
    void main() { P = p; Q = q; vec3 a = putar * (p - vec3(${CX}., 0., 0.)); N = putar * n; W = a; float d = ${JARAK}. / (${JARAK}. - a.z);
      vec2 s = vec2(${CX}., 0.) + a.xy * d; N.x *= cermin; W.x *= cermin;
      gl_Position = vec4((s.x / ${LEBAR}. * 2. - 1.) * cermin, s.y / ${TINGGI / 2}., -a.z / 600., 1.); }`;
  const FS = `#extension GL_OES_standard_derivatives : enable
    precision highp float; varying vec3 P; varying vec3 N; varying vec3 W; varying vec4 Q; uniform float cermin; uniform vec2 lampu;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ricik(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float awan(vec2 p) { return ricik(p) * .5 + ricik(p * 2.1 + 7.) * .3 + ricik(p * 4.3 + 3.) * .2; }
    float kotak(vec2 p, vec2 c, vec2 b, float r) { vec2 d = abs(p - c) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
    float alur(float d, float l) { return exp(-d * d / (l * l)); }
    /* Studio: lampu kotak besar di kiri atas, lampu panjang tegak, langit biru, dan pijar merah dari landasan */
    float jendela(vec2 a, vec2 c, vec2 b, float k) { vec2 d = abs(a - c) - b; return smoothstep(k, -k, d.x) * smoothstep(k, -k, d.y); }
    vec3 studio(vec3 r, float kasar) {
      float k = .04 + kasar * .75; r.xy += lampu * .35; vec2 a = vec2(r.x, r.y) / (1.15 + r.z);
      vec3 w = mix(vec3(.030, .042, .075), vec3(.13, .20, .34), smoothstep(-.7, .9, r.y));
      w += vec3(.55, .06, .07) * smoothstep(.15, -.9, r.y) * .55;
      w += vec3(1.9, 1.95, 2.05) * jendela(a, vec2(-.38, .52), vec2(.34, .16), k) / (1. + kasar * 1.4);
      w += vec3(1.25, 1.35, 1.5) * jendela(a, vec2(.62, .12), vec2(.07, .55), k) / (1. + kasar * 1.6);
      w += vec3(.35, .75, 1.05) * jendela(a, vec2(-.78, -.1), vec2(.05, .5), k) / (1. + kasar);
      w += vec3(.5, .54, .6) * jendela(a, vec2(.1, -.62), vec2(.5, .05), k); return w; }
    float ggx(float nh, float a) { float a2 = a * a; float d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.1416 * d * d); }
    vec3 cahayai(vec3 warna, float logam, float kasar, vec3 n, vec3 v, float redup, float lapis) {
      vec3 f0 = mix(vec3(.04), warna, logam); float nv = clamp(dot(n, v), 0., .9995); vec3 f = f0 + (max(vec3(1. - kasar), f0) - f0) * pow(1. - nv, 5.); vec3 r = reflect(-v, n);
      vec3 l1 = normalize(vec3(-.45 + lampu.x * .4, .75 + lampu.y * .4, .75)); vec3 l2 = normalize(vec3(.7, .1, .55));
      float d1 = max(dot(n, l1), 0.); float d2 = max(dot(n, l2), 0.);
      vec3 baur = vec3(1.06, 1.03, .98) * d1 * d1 * 1.12 + vec3(.50, .66, .95) * d2 * .26 + mix(vec3(.13, .05, .07), vec3(.13, .18, .27), n.y * .5 + .5);
      vec3 h = normalize(l1 + v); float a = max(kasar * kasar, .003);
      vec3 hasil = warna * (1. - logam) * baur * redup + f * (studio(r, kasar) * (.35 + .65 * redup) + ggx(max(dot(n, h), 0.), a) * d1 * .30);
      if (lapis > 0.) { float fl = .04 + .96 * pow(1. - nv, 5.); hasil = hasil * (1. - fl * lapis) + studio(r, .05) * fl * lapis; }
      hasil += vec3(.25, .62, 1.) * pow(1. - nv, 3.5) * .22 * redup; // cahaya tepi
      return hasil; }
    float rentang(float x, float a, float b, float h) { return smoothstep(a - h, a + h, x) * smoothstep(b + h, b - h, x); }
    vec3 nyala(float d, float pita, vec3 w, float tebal) { float c = pita * smoothstep(tebal + .8, tebal - .8, abs(d)); return w * (c * 1.5 + pita * exp(-abs(d) / 7.) * .20) + vec3(.16) * pita * smoothstep(tebal * .55, 0., abs(d)); }
    const vec3 BIRU = vec3(.05, .50, .85); const vec3 MERAH = vec3(1., .035, .05);
    void main() {
      vec3 n = normalize(N); vec3 v = normalize(vec3(-W.x * .35, -W.y * .35, ${JARAK}.) - vec3(0., 0., W.z)); float bahan = Q.w; float s = Q.x; vec3 hasil; float alfa = 1.;
      if (bahan > 2.5) { float t = 1. - Q.y; gl_FragColor = vec4(0., .01, .03, 1.) * t * t * .72; return; }
      if (bahan < .5) { // cangkang
        float u = Q.y; float m = u * Q.z; float g = abs(s); float jauh = g * 330.; float lebar = Q.z;
        float pita = kotak(vec2(jauh, m), vec2(330., lebar * .36), vec2(112., lebar * .235), 5.); float palung = kotak(vec2(jauh, m), vec2(326., lebar * .40), vec2(88., lebar * .115), 4.); float lampuPita = kotak(vec2(jauh, m), vec2(326., lebar * .40), vec2(52., 2.3), 2.3);
        float plat = kotak(vec2(s * 330., m), vec2(-14., lebar * .06), vec2(178., lebar * .23), 9.); float plat2 = kotak(vec2(s * 330., m), vec2(-14., lebar * .10), vec2(150., lebar * .10), 6.);
        float h = 0.; h -= 3.6 * smoothstep(1.6, -1.6, pita); h -= 3.2 * smoothstep(1.4, -1.4, palung); h += 1.6 * smoothstep(1.2, -1.2, lampuPita); h -= 2.6 * alur(pita - 3.4, 1.3);
        h -= 3. * alur(plat, 1.5) - 1.8 * smoothstep(1.4, -1.4, plat); h -= 1.5 * alur(plat2, 1.2);
        float garis = min(min(abs(jauh - 205.), abs(jauh - 470.)), abs(jauh - 660.)); float bukan = smoothstep(.5, 3., plat); float seling = garis; h -= 2.4 * alur(garis, 1.3) * bukan * smoothstep(.765, .74, u);
        float memanjang = abs(u - .665) * lebar; float ruas = step(205., jauh) * step(jauh, 660.); h -= 1.8 * alur(memanjang, 1.1) * ruas; 
        float baut = 1e3; for (int i = 0; i < 4; i++) { float a = i == 0 ? 222. : i == 1 ? 452. : i == 2 ? 490. : 640.; baut = min(baut, length(vec2(jauh - a, m - lebar * (i == 1 || i == 2 ? .36 : .55)))); }
        h -= 1.5 * alur(baut - 4.6, .9); h -= 1.6 * smoothstep(1.6, 1., baut) ;
        float celah = kotak(vec2(P.x, -P.y), vec2(379., 125.), vec2(3.6, 11.), 3.6); h -= 3.4 * smoothstep(1., -1.2, celah);
        float tepiKiri = smoothstep(30., 26., P.x + 10. * smoothstep(0., 384., abs(P.y))); float rusuk = fract(P.y / 13.); h += tepiKiri * (3. * smoothstep(.12, .28, rusuk) * smoothstep(.88, .72, rusuk) - 2.);
        // Tonjolan jadi arah permukaan
        vec3 dx = dFdx(W); vec3 dy = dFdy(W); vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx); float det = dot(dx, r1); vec3 ng = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); n = normalize(abs(det) * n - ng * .7 * smoothstep(1.9, .6, fwidth(m)));
        float kotor = awan(P.xy * .035 + 3.); float halus = ricik(P.xy * 1.7);
        float redup = mix(.35, 1., smoothstep(0., .14, u)) * mix(.42, 1., smoothstep(.80, .69, u)); redup *= 1. - .62 * alur(pita - 2.5, 3.6); redup *= 1. - .55 * alur(plat, 3.) ; redup *= 1. - .5 * alur(garis, 2.4) * bukan; redup *= 1. - .45 * alur(memanjang, 2.) * ruas; redup *= 1. - .5 * alur(baut - 4.6, 1.6);
        vec3 warna = vec3(.56, .575, .60) * (.93 + .10 * kotor) * (1. - .13 * smoothstep(.52, .8, kotor)); float logam = 0.; float kasar = .30 + .16 * kotor + .04 * halus; float lapis = .75; vec3 sinar = vec3(0.);
        float gores = smoothstep(.985, 1., ricik(vec2(P.x * .9 + P.y * .22, P.y * .035 - P.x * .02))); warna *= 1. - .16 * gores;
        float mp = smoothstep(1., -1., plat); float gurat = ricik(vec2(s * 900., m * .35)) * .5 + ricik(vec2(s * 2600., m * .5)) * .5; warna = mix(warna, vec3(.30, .335, .375) * (.82 + .36 * gurat), mp); logam = mix(logam, .92, mp); kasar = mix(kasar, .30 + .16 * gurat, mp); lapis *= 1. - mp;
        float mr = smoothstep(1., -1., pita); warna = mix(warna, vec3(.60, .018, .030) * (.9 + .2 * kotor), mr); kasar = mix(kasar, .24, mr); lapis = mix(lapis, 1., mr); logam = mix(logam, .25, mr);
        float md = smoothstep(1., -1., palung); warna = mix(warna, vec3(.030, .036, .045), md); logam = mix(logam, .3, md); kasar = mix(kasar, .42, md); lapis *= 1. - md; redup *= 1. - .5 * md;
        float mk = smoothstep(.752, .775, u); warna = mix(warna, vec3(.022, .025, .030), mk); logam *= 1. - mk; kasar = mix(kasar, .46 + .1 * halus, mk); lapis *= 1. - mk; redup = mix(redup, .9 - .45 * smoothstep(.92, 1., u), mk);
        float mc = smoothstep(.8, -.8, celah); warna = mix(warna, vec3(.02), mc); lapis *= 1. - mc; float mb = smoothstep(4.4, 3.6, baut) * (1. - mk); warna = mix(warna, vec3(.45, .47, .50), mb); logam = mix(logam, .95, mb); kasar = mix(kasar, .3, mb);
        warna = mix(warna, vec3(.040, .048, .058), tepiKiri); logam = mix(logam, .6, tepiKiri); kasar = mix(kasar, .42, tepiKiri); lapis *= 1. - tepiKiri; redup *= 1. - .3 * tepiKiri;
        hasil = cahayai(warna, logam, kasar, n, v, redup, lapis);
        float ls = smoothstep(.9, -.9, lampuPita); hasil = mix(hasil, vec3(.35, 1.25, 1.6), ls); hasil += BIRU * exp(-max(lampuPita, 0.) / 6.) * .55 * (1. - ls) * smoothstep(9., -2., palung);
        hasil += BIRU * mk * smoothstep(.86, 1., u) * .16; // pijar kaca di bibirnya
      } else if (bahan < 1.5) { // kaca cembung
        float d = Q.y; float g = abs(s); float tengah = smoothstep(0., 120., d); vec2 dalamnya = P.xy + v.xy * 0.;
        vec3 dasar = mix(vec3(.002, .007, .016), vec3(.004, .014, .030), smoothstep(-300., 300., P.y)); dasar *= .75 + .5 * smoothstep(420., 60., length(P.xy - vec2(150., 60.)));
        dasar += vec3(.002, .007, .011) * smoothstep(.93, 1., max(cos(P.x * .2618), cos(P.y * .2618))) * tengah; // kisi samar jauh di dalam
        float nv = clamp(dot(n, v), 0., .9995); float fr = .04 + .96 * pow(1. - nv, 4.); vec3 r = reflect(-v, normalize(n + vec3(0., 0., -.0)));
        vec3 pantul = studio(r, .02); hasil = dasar + pantul * (fr * .85 + .012);
        float tepi = exp(-d / 5.); hasil = mix(hasil, vec3(.004, .010, .018), exp(-d / 2.2) * .85); hasil += BIRU * exp(-pow((d - 6.) / 4.5, 2.)) * .11; hasil += BIRU * exp(-d / 24.) * .04;
        hasil += BIRU * smoothstep(1.2, .2, abs(d - 27.)) * .16 * smoothstep(3.1, 2.7, g + .2);
        hasil += nyala(d - 14., rentang(g, 1.70, 2.06, .012), BIRU, 3.);
        hasil += nyala(d - 15., rentang(s, 1.385, 1.55, .010) + rentang(s, .097, .338, .010), MERAH, 2.8);
        hasil += nyala(d - 15., rentang(s, -1.47, -1.29, .008) * smoothstep(.30, .36, fract(s * 17.)), MERAH, 2.8);
        hasil += nyala(d - 12., rentang(g, 2.40, 2.70, .005) * smoothstep(.40, .52, fract(P.y / 6.5)) , MERAH, 2.4) * .8;
        hasil += vec3(.05, .08, .12) * smoothstep(.0, .5, (P.x * .8 + P.y - 330. - lampu.x * 160.) / 60.) * smoothstep(1., .0, (P.x * .8 + P.y - 330. - lampu.x * 160.) / 130.) * .22;
      } else { // tombol
        float r = Q.y; float led = smoothstep(1.4, .5, abs(r - 21.9)); float dalam = smoothstep(13.9, 13.3, r) * smoothstep(11.9, 12.6, r); float putarannya = ricik(vec2(s * 3., r * 3.2)) * .5 + ricik(vec2(1., r * 9.)) * .5;
        vec3 warna = r > 22.8 ? vec3(.13, .145, .165) : vec3(.72, .74, .77) * (.9 + .2 * putarannya); warna = mix(warna, vec3(.03), dalam);
        hasil = cahayai(warna, .95, r > 22.8 ? .38 : .24 + .12 * putarannya, n, v, (1. - .6 * dalam) * (1. - .5 * alur(r - 29., 2.)), 0.); hasil = mix(hasil, vec3(.16, .85, 1.25), led * .9); hasil += BIRU * exp(-abs(r - 21.9) / 1.8) * .16;
      }
      hasil = max(hasil, 0.) * 1.02; hasil = hasil * (2.51 * hasil + .03) / (hasil * (2.43 * hasil + .59) + .14); hasil = pow(clamp(hasil, 0., 1.), vec3(1. / 2.2)); hasil += (hash(gl_FragCoord.xy) - .5) / 255.;
      gl_FragColor = vec4(hasil * alfa, alfa); }`;

  let alat = null; let gagal = false;
  function siapkan() {
    if (alat || gagal) return alat; const kanvas = document.createElement('canvas'); const gl = kanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl || !gl.getExtension('OES_standard_derivatives') || !gl.getExtension('OES_element_index_uint')) { gagal = true; return null; }
    const program = gl.createProgram(); for (const [jenis, isi] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(jenis); gl.shaderSource(s, isi); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('Cangkang 3D:', gl.getShaderInfoLog(s)); }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gagal = true; return null; }
    gl.useProgram(program); const model = bangun(); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, model.titik, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.segi, gl.STATIC_DRAW);
    for (const [nama, n, awal] of [['p', 3, 0], ['n', 3, 12], ['q', 4, 24]]) { const l = gl.getAttribLocation(program, nama); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, awal); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = Object.fromEntries(['putar', 'cermin', 'lampu'].map((n) => [n, gl.getUniformLocation(program, n)]));
    kanvas.addEventListener('webglcontextlost', () => { gagal = true; alat = null; for (const p of panel) p.closest('.gerbang').classList.remove('cangkang-3d'); });
    alat = { gl, kanvas, u, jumlah: model.segi.length, tombol: model.tombol }; return alat;
  }

  /* ---- Gerak: miring mengikuti kursor, dan berayun saat panelnya digeser ---- */
  const kini = { x: 0, y: 0, ayun: 0 }; const tuju = { x: 0, y: 0, ayun: 0 }; let bingkai = 0; let lama = 0; let kotor = true; let rapikan = false; let selang = false;
  const salinan = new Map(panel.map((p) => { const k = document.createElement('canvas'); k.className = 'cangkang'; k.setAttribute('aria-hidden', 'true'); p.prepend(k); return [p, k]; }));
  /** `halus`: gambar diam dibuat jauh lebih rapat supaya garis detailnya tidak bergerigi. */
  function gambar(halus) {
    if (!besar.matches || gagal) return; const tampak = panel.filter((p) => p.offsetParent); if (!tampak.length || !siapkan()) return;
    const { gl, kanvas, u, jumlah, tombol } = alat; const l = tampak[0].offsetWidth; const t = tampak[0].offsetHeight; const dpr = devicePixelRatio || 1; const r = halus ? Math.min(3, Math.max(2, dpr * 1.5)) : Math.min(1.5, dpr); const [pl, pt] = [Math.round(l * LEBAR / 460 * r), Math.round(t * r)];
    if (kanvas.width !== pl || kanvas.height !== pt) { kanvas.width = pl; kanvas.height = pt; }
    for (const p of tampak) {
      const cermin = p.classList.contains('panel') ? -1 : 1; const ry = kini.x * 0.085 * cermin + 0.03 - kini.ayun * 0.5; const rx = -kini.y * 0.05; const [a, b, c, d] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
      const M = [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]; gl.viewport(0, 0, pl, pt); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix3fv(u.putar, false, M); gl.uniform1f(u.cermin, cermin); gl.uniform2f(u.lampu, kini.x, -kini.y); gl.drawElements(gl.TRIANGLES, jumlah, gl.UNSIGNED_INT, 0);
      const k = salinan.get(p); if (k.width !== pl || k.height !== pt) { k.width = pl; k.height = pt; } const g = k.getContext('2d'); g.clearRect(0, 0, pl, pt); g.drawImage(kanvas, 0, 0);
      // Tombol HTML menempel tepat di tombol modelnya
      const q = [tombol[0] - CX, tombol[1], tombol[2]]; const w = [0, 1, 2].map((i) => M[i] * q[0] + M[3 + i] * q[1] + M[6 + i] * q[2]); const e = JARAK / (JARAK - w[2]); const x = (CX + w[0] * e) / 460; p.style.setProperty('--tx', `${(cermin > 0 ? x : 1 - x) * 100}%`); p.style.setProperty('--ty', `${(0.5 - w[1] * e / TINGGI) * 100}%`);
    }
    const g = tampak[0].closest('.gerbang'); g.classList.add('cangkang-3d'); g.style.setProperty('--gx', `${(kini.x * 5).toFixed(2)}px`); g.style.setProperty('--gy', `${(kini.y * 3).toFixed(2)}px`);
  }
  function langkah(waktu) {
    bingkai = 0; const dt = Math.min(0.05, Math.max(0.001, (waktu - lama) / 1000)); lama = waktu; let bergerak = false;
    for (const n of ['x', 'y', 'ayun']) { const beda = tuju[n] - kini[n]; if (Math.abs(beda) > 0.002) { kini[n] += beda * (1 - Math.exp(-(n === 'ayun' ? 9 : 5) * dt)); bergerak = true; } else kini[n] = tuju[n]; }
    if (bergerak) { selang = !selang; if (dt < 0.022 || selang) gambar(false); /* perangkat lambat: digambar selang satu bingkai */ rapikan = true; mulai(); } else if (kotor || rapikan) { kotor = false; rapikan = false; gambar(true); }
  }
  function mulai() { if (!bingkai) { bingkai = requestAnimationFrame(langkah); } }
  const segarkan = () => { kotor = true; lama = performance.now(); mulai(); };
  addEventListener('pointermove', (e) => { if (tenang.matches || e.pointerType !== 'mouse' || !besar.matches || !panel.some((p) => p.offsetParent)) return; tuju.x = e.clientX / innerWidth * 2 - 1; tuju.y = e.clientY / innerHeight * 2 - 1; if (!bingkai) lama = performance.now(); mulai(); });
  const pengamat = new ResizeObserver(segarkan); for (const p of panel) pengamat.observe(p);
  let tertutup = false; new MutationObserver(() => { const g = panel.find((p) => p.offsetParent)?.closest('.gerbang'); const baru = Boolean(g?.classList.contains('tertutup')); if (baru === tertutup) return; tertutup = baru; if (tenang.matches) return; tuju.ayun = baru ? 1 : -0.35; setTimeout(() => { tuju.ayun = 0; segarkan(); }, 330); segarkan(); }).observe(panel[0].closest('.gerbang'), { attributeFilter: ['class'] });
  for (const g of new Set(panel.map((p) => p.closest('.gerbang')))) new MutationObserver(segarkan).observe(g, { attributeFilter: ['hidden'] });
  segarkan();
})();
