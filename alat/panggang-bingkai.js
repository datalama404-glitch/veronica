/* Membuat bingkai 3D untuk gambar portfolio ukuran besar: bentuknya dimodelkan, disinari, dan diberi bayangan di sini,
   lalu disimpan sebagai web/bingkai-robot.webp, web/bingkai-mata.webp, web/bingkai-capit.webp,
   dan dua gambar tombol (web/bingkai-tombol*.webp). Di web tidak ada hitungan 3D-nya.
   Butuh Microsoft Edge atau Chrome (atur BROWSER bila letaknya lain): node alat/panggang-bingkai.js */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn } = require('node:child_process');
const WEB = path.join(__dirname, '..', 'web'); const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'; const PORT = 9588;

/* Satuan: x ke kanan, y ke bawah, z ke arah mata. Bahan: 1 baja, 2 cat merah, 3 logam gelap, 4 emas, 5 lampu biru, 6 kaca lensa */
const DASAR = `#version 300 es
  precision highp float; out vec4 warna; uniform vec2 ukuran; uniform float skala;
  vec2 gab(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
  float prisma(float d, float z, float atas, float c) { return max(max(d, max(z - atas, -z)), (d + z - atas + c) * .7071); } // tepi atas dipotong miring selebar c
  float kotak2(vec2 p, vec2 a, vec2 b) { vec2 q = abs(p - (a + b) * .5) - (b - a) * .5; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
  float ganda(float x, float jarak) { return x - jarak * floor(x / jarak + .5); }
  float baut(vec2 p, float z, float dasar, float r) { float a = atan(p.y, p.x); float s = 1.0472; a = a - s * floor(a / s + .5); float h = length(p) * cos(a) - r; return min(max(length(p) - r * 1.45, max(z - dasar - .7, -z)), max(prisma(h, z, dasar + 2.4, .8), -max(length(p) - r * .45, dasar + 1.4 - z))); }`;
/* Tombol tiga potong: kedua ujungnya tetap, tengahnya (44-76) diregangkan mengikuti tulisannya, jadi harus rata */
const tombol = (bahan) => ({ lebar: 120, tinggi: 54, besar: 3, miring: 'return vec2(0., -.16);', polos: 'true', bentuk: `
    float x = 60. - abs(p.x - 60.); float y = abs(p.y - 26.); float z = p.z; vec2 h = vec2(99., 0.);
    float s = max(max(4. - x, y - 21.), (4. - x + y - 12.) * .7071); h = gab(h, vec2(prisma(s, z, 6.5, 2.2), 1.));
    float a = max(max(9. - x, y - 17.5), (9. - x + y - 9.) * .7071); float m = prisma(a, z, 12., 3.4); m = max(m, -max(abs(x - 23.5) - .6, 10.4 - z)); m = max(m, -max(max(abs(x - 16.5) - 2.6, y - 8.), 6.5 - z)); h = gab(h, vec2(m, ${bahan}.));
    h = gab(h, vec2(max(max(abs(x - 16.5) - 1.5, y - 6.8), abs(z - 7.5) - 1.3), 5.)); return h;`, lampu: 'float x = 60. - abs(p.x - 60.); return length(max(vec3(abs(x - 16.5) - 1.5, abs(p.y - 26.) - 6.8, abs(p.z - 7.5) - 1.3), 0.));' });
const BENDA = {
  'bingkai-tombol.webp': tombol(2), 'bingkai-tombol-gelap.webp': tombol(3),
  /* Bingkai sembilan potong. Daerah 80-120 tidak boleh berubah di arah memanjang, karena diregangkan mengikuti ukuran gambar */
  'bingkai-robot.webp': { lebar: 200, tinggi: 200, besar: 2.7, miring: 'vec2 t = p - 100.; return sign(t) * smoothstep(20., 34., abs(t)) * .20;', polos: 'max(q.x, q.y) > 70.', bentuk: `
    vec2 q = 100. - abs(p.xy - 100.); float u = max(q.x, q.y); float v = min(q.x, q.y); float z = p.z; vec2 h = vec2(99., 0.);
    // Rel: alas gelap, pipa krom, lampu, dan bibir penjepit gambar
    float rel = 34. - u; h = gab(h, vec2(max(prisma(max(11. - v, v - 34.), z, 4.5, 1.2), rel), 3.)); h = gab(h, vec2(max(length(vec2(v - 17., z - 6.5)) - 4.9, rel), 1.));
    h = gab(h, vec2(max(length(vec2(v - 24.6, z - 4.6)) - 1.35, rel), 5.)); h = gab(h, vec2(max(prisma(max(28. - v, v - 34.), z, 9., 2.), rel), 1.));
    // Siku berlapis: pelat baja, zirah merah, celah menyala, silinder hidrolik
    float d = max(max(7. - v, (41. - u - v) * .7071), min(max(v - 30., (u - 61. + (v - 7.) * .30) * .957), max((u + v - 82.) * .7071, u - 52.)));
    h = gab(h, vec2(prisma(d - 1.2, z, 7.5, 2.), 1.)); float m = prisma(d + 1.2, z, 14., 3.6); m = max(m, -max(abs(d + 7.6) - .55, 12.6 - z));
    vec2 w = vec2(u, v); float l = kotak2(w, vec2(37., 13.), vec2(53., 24.)); m = max(m, -max(l, 7.5 - z)); h = gab(h, vec2(m, 2.));
    h = gab(h, vec2(max(l, abs(z - 7.) - .8), 5.)); h = gab(h, vec2(max(max(l + .3, z - 12.5), abs(ganda(u - 39., 4.)) - 1.15), 3.)); h = gab(h, vec2(max(abs(l) - .8, z - 14.8), 1.));
    float g = (q.x + q.y) * .7071 - 40.5; float t = abs(q.x - q.y) * .7071; float r = length(vec2(g, z - 15.));
    h = gab(h, vec2(max(r - 4.1, t - 14.), 1.)); h = gab(h, vec2(max(r - 5.6, abs(t - 13.) - 3.4), 3.)); h = gab(h, vec2(max(r - 6.1, abs(t - 8.4) - .9), 4.)); h = gab(h, vec2(max(r - 4.7, abs(t) - 2.4), 4.));
    h = gab(h, vec2(baut(w - vec2(57.5, 18.), z, 14., 2.5), 1.)); h = gab(h, vec2(baut(q - 22.5, z, 14., 2.6), 1.));
    h = gab(h, vec2(prisma(max(max(9.5 - v, v - 35.), abs(u - 64.) - 2.6), z, 11.5, 1.6), 1.)); return h;`, lampu: 'vec2 q = 100. - abs(p.xy - 100.); float u = max(q.x, q.y); float v = min(q.x, q.y); return min(max(length(vec2(v - 24.6, p.z - 4.6)) - 1.3, 34. - u), length(max(vec3(abs(u - 45.) - 8., abs(v - 18.5) - 5.5, abs(p.z - 7.) - 1.), 0.)));' },
  /* Kepala di tengah atas: lensa kaca dengan dua sayap baja */
  'bingkai-mata.webp': { lebar: 180, tinggi: 68, besar: 3, miring: 'return vec2(0., -.20);', polos: 'false', bentuk: `
    float x = abs(p.x - 90.); float y = p.y; float z = p.z; vec2 h = vec2(99., 0.); vec2 c = vec2(p.x - 90., y - 34.);
    float s = max(max(20. - y, y - 47.), (x - 84. + (y - 20.) * .42) * .92); h = gab(h, vec2(prisma(s, z, 12., 2.6), 1.)); h = gab(h, vec2(max(max(s + 4.5, z - 13.2), abs(ganda(x + y * .42 - 79., 4.6)) - 1.3), 3.));
    float a = max(max(11. - y, y - 54.), (x - 71. + (y - 11.) * .40) * .93); a = min(a, max(max(y - 61., 11. - y), (x - 30. + (y - 54.) * .9) * .74));
    float m = prisma(a, z, 17., 4.); m = max(m, -max(abs(a + 6.4) - .6, 15.4 - z)); vec2 w = vec2(x + (y - 31.) * .40, y); float l = kotak2(w, vec2(31., 21.), vec2(53., 42.)); m = max(max(m, -max(l, 9. - z)), 20. - length(c)); h = gab(h, vec2(m, 2.));
    h = gab(h, vec2(max(l, abs(z - 8.4) - .8), 5.)); h = gab(h, vec2(max(max(l + .3, z - 15.5), abs(ganda(y - 23.5, 4.7)) - 1.45), 3.)); h = gab(h, vec2(max(abs(l) - .9, z - 18.), 1.));
    float r = length(c); h = gab(h, vec2(max(prisma(r - 22.5, z, 21., 3.4), -max(r - 15.6, 9. - z)), 1.)); h = gab(h, vec2(length(vec2(r - 16.6, z - 20.6)) - 1.3, 4.)); h = gab(h, vec2(max(abs(r - 14.6) - 1.2, z - 18.), 3.));
    float k = atan(c.y, c.x); k = k - .7854 * floor(k / .7854 + .5); h = gab(h, vec2(length(vec3(r * cos(k) - 20., r * sin(k), z - 20.)) - 1.25, 3.)); h = gab(h, vec2(length(vec3(c, z - 7.)) - 14.2, 6.));
    h = gab(h, vec2(baut(vec2(x - 59., y - 16.5), z, 17., 2.1), 1.)); return h;`, lampu: 'float x = abs(p.x - 90.); vec2 w = vec2(x + (p.y - 31.) * .40, p.y); return min(length(max(vec3(abs(w - vec2(42., 31.5)) - vec2(11., 10.5), abs(p.z - 8.4) - 1.), 0.)), length(p - vec3(90., 34., 7.)) - 13.);' },
  /* Penjepit di sisi kiri dan kanan, keduanya dalam satu gambar supaya arah cahayanya tetap benar */
  'bingkai-capit.webp': { lebar: 104, tinggi: 132, besar: 3, miring: 'return vec2(p.x < 52. ? -.20 : .20, 0.);', polos: 'false', bentuk: `
    float x = p.x < 52. ? p.x : 104. - p.x; float y = abs(p.y - 66.); float z = p.z; vec2 h = vec2(99., 0.);
    float s = max(max(12. - x, x - 33.), y - 60.); h = gab(h, vec2(prisma(s, z, 11., 2.4), 1.)); h = gab(h, vec2(prisma(max(max(9.5 - x, x - 35.5), abs(y - 55.5) - 2.4), z, 13.5, 1.6), 3.));
    float j = max(max(30. - x, x - 44. + max(y - 38., 0.) * .6), abs(y - 36.) - 5.5); h = gab(h, vec2(prisma(j, z, 14., 3.), 1.)); h = gab(h, vec2(prisma(max(max(39. - x, x - 45.), abs(y - 36.) - 4.), z, 10., 1.5), 3.)); // jari yang mencengkeram gambar
    float a = max(max(7. - x, x - 36.), max(y - 49., (y - 49. + (13. - x)) * .7071)); a = max(a, (y - 49. + (x - 30.)) * .7071); float m = prisma(a, z, 17., 4.); m = max(m, -max(abs(a + 5.6) - .55, 15.6 - z));
    float l = kotak2(vec2(x, y), vec2(15., -24.), vec2(28., 24.)); m = max(m, -max(l, 9. - z)); h = gab(h, vec2(m, 2.)); h = gab(h, vec2(max(l, abs(z - 8.4) - .8), 5.)); h = gab(h, vec2(max(abs(l) - .9, z - 18.), 1.));
    h = gab(h, vec2(max(length(vec2(x - 21.5, z - 13.)) - 3.9, y - 25.), 1.)); h = gab(h, vec2(max(length(vec2(x - 21.5, z - 13.)) - 5., abs(abs(y - 12.) - 7.) - 1.3), 4.)); h = gab(h, vec2(max(length(vec2(x - 21.5, z - 13.)) - 5.4, y - 2.6), 3.));
    h = gab(h, vec2(baut(vec2(x - 21.5, y - 36.), z, 17., 2.7), 1.)); return h;`, lampu: 'float x = p.x < 52. ? p.x : 104. - p.x; return length(max(vec3(abs(x - 21.5) - 6.5, abs(p.y - 66.) - 24., abs(p.z - 8.4) - 1.), 0.));' },
};
const FS = (b) => `${DASAR}
  vec2 bentuk(vec3 p) { ${b.bentuk} }
  float lampu(vec3 p) { ${b.lampu} }
  vec2 miring(vec2 p) { ${b.miring} }
  const vec3 L = vec3(-.44, -.62, .65);
  float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float derau(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + 1.), f.x), f.y); }
  vec3 langit(vec3 d, float kasar) { // studio foto: atap terang, lampu kotak utama, lampu panjang, pantulan biru dari bawah
    float l = kasar * .6; float naik = -d.y * .78 - d.x * .36; vec3 e = mix(vec3(.030, .045, .085), vec3(.50, .60, .76), smoothstep(-.55 - l, .75 + l, naik));
    e += vec3(3., 2.85, 2.6) * smoothstep(.86 - l * .6, .95 + l * .1, dot(d, normalize(L + vec3(0., 0., .30)))) * (1. - kasar * .5); e += vec3(1.5, 1.6, 1.75) * smoothstep(.16 + l, .02, abs(naik - .62)) * (1. - kasar * .6);
    e += vec3(.10, .36, .80) * smoothstep(.35 - l, .95 + l, -naik) * .55; return e; }
  float terang(vec3 p) { float t = .5; float h = 1.; for (int i = 0; i < 70; i++) { float d = bentuk(p + L * t).x; h = min(h, 7. * d / t); t += clamp(d * .7, .12, 2.); if (h < .005 || p.z + L.z * t > 26.) break; } h = clamp(h, 0., 1.); return h * h * (3. - 2. * h); }
  float celah(vec3 p, vec3 n) { float o = 0.; float k = 1.; for (int i = 1; i <= 6; i++) { float h = float(i) * 1.15; o += (h - min(bentuk(p + n * h).x, h)) * k; k *= .72; } return clamp(1. - o * .15, 0., 1.); }
  vec4 titik(vec2 s) {
    vec2 g = miring(s); vec3 arah = normalize(vec3(-g, -1.)); vec3 p = vec3(s + g * 26., 26.); float t = 0.; bool kena = false; vec2 h; // tinggi 0 tetap di tempatnya, yang tinggi bergeser ke luar
    for (int i = 0; i < 180; i++) { h = bentuk(p + arah * t); if (h.x < .004) { kena = true; break; } t += h.x * .72; if ((p + arah * t).z < 0.) break; }
    if (!kena) { vec3 a = vec3(s, .02); float gelap = 1. - terang(a) * .62 - .38 * celah(a, vec3(0., 0., 1.)); vec2 m = min(s, ukuran / skala - s);${b.lebar === 104 ? ' m.x = min(m.x, abs(s.x - 52.));' : ''} return vec4(0., .012, .045, 1.) * clamp(gelap, 0., 1.) * .80 * smoothstep(0., 7., min(m.x, m.y)); } // bayangannya memudar sebelum tepi gambar
    p += arah * t; vec2 e = vec2(.03, 0.); vec3 n = normalize(vec3(bentuk(p + e.xyy).x - bentuk(p - e.xyy).x, bentuk(p + e.yxy).x - bentuk(p - e.yxy).x, bentuk(p + e.yyx).x - bentuk(p - e.yyx).x)); vec3 v = -arah;
    float no = h.y; vec2 q = ${b.lebar === 200 ? '100. - abs(p.xy - 100.)' : 'vec2(0.)'}; bool polos = ${b.polos}; float noda = polos ? .5 : derau(p.xy * .22) * .6 + derau(p.xy * .9) * .4; float gores = polos ? 0. : smoothstep(.80, .97, derau(vec2(dot(p.xy, vec2(.8, .6)) * 5., dot(p.xy, vec2(-.6, .8)) * .25)));
    vec3 w = vec3(.44, .47, .53); float logam = 1.; float kasar = .17; float pernis = 0.;
    if (no > 1.5) { w = vec3(.38, .006, .013); logam = .30; kasar = .36; pernis = 1.; } if (no > 2.5) { w = vec3(.075, .10, .155); logam = .8; kasar = .38; pernis = 0.; } if (no > 3.5) { w = vec3(.95, .62, .20); logam = 1.; kasar = .24; }
    kasar += (noda - .5) * .16 + gores * .12; w *= .86 + .28 * noda; if (no > 1.5 && no < 2.5) w = mix(w, vec3(.42, .40, .42), gores * .22);
    float ao = celah(p, n); float sinar = terang(p + n * .06); float nl = max(dot(n, L), 0.); vec3 f0 = mix(vec3(.04), w, logam); float nv = max(dot(n, v), .02); vec3 f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - kasar);
    vec3 r = reflect(-v, n); vec3 c = w * (1. - logam * .85) * (vec3(1.12, 1.04, .94) * nl * sinar * 2.3 + vec3(.30, .38, .52) * ao * (.55 - n.y * .35)); c += langit(r, kasar) * f * ao * mix(.45, 1., sinar) * 1.25;
    vec3 hv = normalize(L + v); float a2 = pow(kasar + .05, 4.); float nh = max(dot(n, hv), 0.); float b = nh * nh * (a2 - 1.) + 1.; c += f * nl * sinar * min(a2 / (3.14 * b * b), 9.) * .9;
    c += pernis * (langit(r, .06) * (.022 + .35 * pow(1. - nv, 5.)) * ao + vec3(1.) * pow(nh, 260.) * sinar * .9);
    float dl = max(lampu(p), 0.); c += vec3(.10, .50, .95) * exp(-dl * .30) * (w * .9 + .14) * 1.5;
    if (no > 4.5) c = mix(vec3(.05, .55, 1.5), vec3(.9, 1.9, 2.6), pow(nv, 3.)) * (.7 + .3 * ao) * (no > 5.5 ? 1. : 1.25);
    if (no > 5.5) { vec2 k = p.xy - vec2(90., 34.); float j = length(k); float a = atan(k.y, k.x); vec3 dalam = mix(vec3(.55, 1.10, 1.5), vec3(.03, .30, .85), smoothstep(0., 9., j)) * (1. - .75 * smoothstep(9., 13.5, j)); dalam *= .80 + .20 * smoothstep(-.2, .2, sin(a * 18.)) * smoothstep(4., 6., j); dalam += vec3(.5, 1., 1.4) * smoothstep(.8, 0., abs(j - 9.6)) * .55; dalam *= 1. - .75 * smoothstep(.7, .2, abs(j - 4.7)); dalam += vec3(.9, 1.2, 1.4) * smoothstep(3.6, 1., j);
      vec3 b2 = langit(r, .02); c = dalam * .95 + b2 * (.06 + .7 * pow(1. - nv, 4.)) * ao; c += vec3(1.) * smoothstep(.90, .955, dot(n, normalize(vec3(-.36, -.46, .80)))) * .85; c += vec3(.35, .6, .9) * smoothstep(.95, .99, dot(n, normalize(vec3(.42, .46, .78)))) * .5; }
    c *= .50; c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.18); c = max(c, 0.); c = pow(clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.), vec3(1. / 2.2)); return vec4(c, 1.);
  }
  void main() { vec2 s = vec2(gl_FragCoord.x, ukuran.y - gl_FragCoord.y) / skala; vec4 j = vec4(0.); for (int i = 0; i < 4; i++) j += titik(s + (vec2(float(i & 1), float(i >> 1)) * .5 - .25) / skala); warna = j * .25; }`;
/** Dijalankan di browser: digambar per petak supaya kartu grafisnya tidak macet, lalu dikecilkan setengah. */
function lukis(fs, l, t, besar) {
  const halus = 2; const k = document.createElement('canvas'); k.width = Math.round(l * besar) * halus; k.height = Math.round(t * besar) * halus; const gl = k.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); const pr = gl.createProgram();
  for (const [j, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(j); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(pr, 'ukuran'), k.width, k.height); gl.uniform1f(gl.getUniformLocation(pr, 'skala'), besar * halus); gl.viewport(0, 0, k.width, k.height); gl.enable(gl.SCISSOR_TEST); const px = new Uint8Array(4);
  for (let y = 0; y < k.height; y += 96) for (let x = 0; x < k.width; x += 96) { gl.scissor(x, y, 96, 96); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const c = document.createElement('canvas'); c.width = k.width / halus; c.height = k.height / halus; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, c.width, c.height);
  if (l === 200) { // bagian yang diregangkan harus sama persis di arah memanjangnya
    const [a, n] = [Math.round(80 * besar), Math.round(40 * besar)]; const d = g.getImageData(0, 0, c.width, c.height); const D = d.data; const s = c.width; const w = (x, y, i) => D[(y * s + x) * 4 + i]; let beda = 0;
    for (let y = 0; y < s; y++) for (let x = a; x < a + n; x++) if (y < a || y >= a + n) for (let i = 0; i < 4; i++) beda = Math.max(beda, Math.abs(w(x, y, i) - w(a + (n >> 1), y, i)), Math.abs(w(y, x, i) - w(y, a + (n >> 1), i)));
    if (beda > 16) throw new Error(`Rel bingkai tidak rata: beda ${beda}`); // sisa bayangan siku yang tipis diratakan
    const o = document.createElement('canvas'); o.width = o.height = s; o.getContext('2d').putImageData(d, 0, 0); const m = a + (n >> 1); for (const y of [0, a + n]) { g.clearRect(a, y, n, a); g.drawImage(o, m, y, 1, a, a, y, n, a); g.clearRect(y, a, a, n); g.drawImage(o, y, m, a, 1, y, a, a, n); }
  }
  return c.toDataURL('image/webp', 0.9);
}
(async () => {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'panggang-')); const br = spawn(BROWSER, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let t; for (let i = 0; i < 40 && !t; i++) { await new Promise((r) => setTimeout(r, 300)); try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { /* belum siap */ } }
    if (!t) throw new Error('Browser tidak menjawab'); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0;
    for (const [nama, b] of Object.entries(BENDA)) {
      const jawab = await new Promise((r) => { const i = ++id; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === i) r(d.result); }; ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: `(${lukis})(${JSON.stringify(FS(b))}, ${b.lebar}, ${b.tinggi}, ${b.besar})`, returnByValue: true } })); });
      if (jawab.exceptionDetails) throw new Error(jawab.exceptionDetails.exception.description); const isi = Buffer.from(jawab.result.value.split(',')[1], 'base64'); fs.writeFileSync(path.join(process.env.KE || WEB, nama), isi); console.log(nama, isi.length, 'byte');
    }
    ws.close();
  } finally { br.kill(); }
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
