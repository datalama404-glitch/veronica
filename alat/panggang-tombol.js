/* Menggambar tombol Beranda dan tiang di samping landasan dengan bahan dan cahaya yang sama seperti cangkang masuk,
   lalu menyimpannya ke web/tab-beranda.webp dan web/tiang.webp. Butuh Microsoft Edge atau Chrome (atur BROWSER bila letaknya lain).
   Jalankan ulang kalau cahaya di web/cangkang.js berubah: node alat/panggang-tombol.js */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn } = require('node:child_process');
const WEB = path.join(__dirname, '..', 'web'); const BROWSER = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'; const PORT = 9587;
const s = fs.readFileSync(path.join(WEB, 'cangkang.js'), 'utf8'); const potong = (a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('Bagian cahaya tidak ditemukan di cangkang.js'); return s.slice(i, j); };
const CAHAYA = potong('float hash(vec2 p)', 'void main() {\n      vec3 n = normalize(N)');

/* Tiap benda: bentuk(p) = vec4(tinggi, bahan, jarak ke tepi luar, jarak lampu). Bahan: 0 putih, 1 merah, 2 karet gelap. Satuan piksel, y ke bawah */
const UMUM = `float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
  float kubah(float d, float r) { float t = clamp(-d / r, 0., 1.); return sqrt(1. - (1. - t) * (1. - t)); }
  float garis(vec2 p, vec2 a, vec2 b) { vec2 q = p - a; vec2 c = b - a; return length(q - c * clamp(dot(q, c) / dot(c, c), 0., 1.)); }`;
const BENDA = {
  'tab-beranda.webp': { lebar: 192, tinggi: 60, bentuk: `vec4 bentuk(vec2 p) { p -= vec2(96., 4.); float x = abs(p.x); float y = p.y;
      float sisi = dot(vec2(x, y) - vec2(77., 0.), normalize(vec2(34., 14.5))); float dagu = dot(vec2(x, y) - vec2(0., 42.), normalize(vec2(5.5, 60.)));
      float g = smax(smax(sisi, dagu, 7.), 1.5 - y, 3.); float luar = smax(sisi, dagu, 12.); float w = mix(4.6, 11.5, smoothstep(34., 8., y)) ;
      float cangkang = max(max(luar - w, 1.8 - luar), .0 - y); cangkang = smax(cangkang, -(y - .5), 2.); float inti = g + 2.2; float semua = min(max(max(luar - 2.4, -y + .8), -99.), cangkang);
      float lampu = garis(vec2(x, y), vec2(81.6, 7.), vec2(73.8, 25.)) - .95; float palung = lampu - 1.7; float dasar = garis(vec2(x, y), vec2(0., 46.6), vec2(9., 45.8)) - .8;
      float sambung = min(abs(dot(vec2(x, y) - vec2(66., 34.), normalize(vec2(-.35, 1.)))), 9.);
      if (inti < 0.) return vec4(1. + 6.5 * kubah(inti, 11.) + 2.2 * (1. - x * x / 6400.) , 1., semua, 9.);
      if (cangkang < 0.) { float h = 1. + 6. * kubah(cangkang, 5.2) - 1.6 * exp(-sambung * sambung / .5); if (palung < 0. || dasar < .9) return vec4(h - 1.6 + 1.1 * smoothstep(.4, -.4, min(lampu, dasar)), 2., semua, min(lampu, dasar)); return vec4(h, 0., semua, min(lampu, dasar)); }
      return vec4(.4 + 1.2 * smoothstep(1.4, .0, abs(g + .2)), 2., semua, 9.); }` },
  'tiang.webp': { lebar: 34, tinggi: 170, bentuk: `vec4 bentuk(vec2 p) { float y = p.y; float x = p.x - 22. + 11. * (y - 85.) * (y - 85.) / 7225.;
      float bilah = smax(smax(abs(x) - mix(6., 8.5, smoothstep(6., 60., y) * smoothstep(122., 90., y)), 5. - y + x * .9, 3.), y - 119. - x * .9, 3.); float merah = smax(smax(abs(x) - 6.6, 124. - y + x * .9, 2.5), y - 160. - x * 1.1, 3.);
      float rel = max(abs(x + 1.) - 3.2, abs(y - 121.) - 9.); float semua = min(min(bilah, merah), rel); float lampu = garis(vec2(x, y), vec2(.5, 28.), vec2(.5, 94.)) - 1.3; float lampu2 = garis(vec2(x, y), vec2(.5, 134.), vec2(.5, 150.)) - 1.;
      if (bilah < 0.) { float a = abs(y - 17. - x * .5); float b = abs(y - 105. + x * .5); float sb = min(a, b); float h = 6.5 * kubah(bilah, 6.5) - 1.5 * exp(-sb * sb / .5); if (lampu < 1.9) return vec4(h - 1.5 + 1.1 * smoothstep(.4, -.4, lampu), 2., semua, lampu); return vec4(h, 0., semua, lampu); }
      if (merah < 0.) { float h = 5.8 * kubah(merah, 6.); if (lampu2 < 1.4) return vec4(h - 1.4, 2., semua, lampu2); return vec4(h, 1., semua, lampu2); }
      return vec4(-1., 2., semua, 9.); }` },
};
const FS = (b) => `precision highp float; uniform vec2 lampu; uniform vec2 ukuran; ${CAHAYA} ${UMUM} ${b.bentuk}
  void main() { vec2 p = vec2(gl_FragCoord.x, ukuran.y - gl_FragCoord.y) * vec2(${b.lebar}., ${b.tinggi}.) / ukuran; vec4 b = bentuk(p); if (b.z > 0.) { gl_FragColor = vec4(0.); return; }
    float e = .35; vec3 n = normalize(vec3(bentuk(p - vec2(e, 0.)).x - bentuk(p + vec2(e, 0.)).x, bentuk(p + vec2(0., e)).x - bentuk(p - vec2(0., e)).x, 2. * e * 1.15)); vec3 v = vec3(0., 0., 1.);
    float kotor = awan(p * .06 + 3.); vec3 w = vec3(.56, .575, .60) * (.95 + .08 * kotor); float logam = 0.; float kasar = .28 + .1 * kotor; float lapis = .75; float redup = smoothstep(-1.5, 3.5, b.x) * .55 + .45;
    if (b.y > .5) { w = vec3(.62, .016, .028); logam = .2; kasar = .24; lapis = 1.; } if (b.y > 1.5) { w = vec3(.03, .036, .045); logam = .3; kasar = .42; lapis = 0.; redup = .55; }
    vec3 h = cahayai(w, logam, kasar, n, v, redup, lapis); if (b.w < 8.) { float l = smoothstep(.45, -.45, b.w); h = mix(h, vec3(.35, 1.25, 1.6), l) + BIRU * exp(-max(b.w, 0.) / 2.6) * .5 * (1. - l); }
    h = max(h, 0.) * 1.02; h = h * (2.51 * h + .03) / (h * (2.43 * h + .59) + .14); gl_FragColor = vec4(pow(clamp(h, 0., 1.), vec3(1. / 2.2)), 1.); }`;
/** Dijalankan di browser: digambar 12x lalu diperkecil menjadi 3x, supaya tepinya halus. */
function lukis(fs2, l, t) {
  const k = document.createElement('canvas'); k.width = l * 12; k.height = t * 12; const gl = k.getContext('webgl', { preserveDrawingBuffer: true }); const pr = gl.createProgram();
  for (const [j, isi] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, fs2]]) { const x = gl.createShader(j); gl.shaderSource(x, isi); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(pr, 'ukuran'), k.width, k.height); gl.viewport(0, 0, k.width, k.height); gl.drawArrays(gl.TRIANGLES, 0, 3); let dari = k;
  for (const f of [6, 3]) { const c = document.createElement('canvas'); c.width = l * f; c.height = t * f; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(dari, 0, 0, c.width, c.height); dari = c; }
  return dari.toDataURL('image/webp', 0.93);
}
(async () => {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'panggang-')); const br = spawn(BROWSER, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let t; for (let i = 0; i < 40 && !t; i++) { await new Promise((r) => setTimeout(r, 300)); try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { /* belum siap */ } }
    if (!t) throw new Error('Browser tidak menjawab'); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0;
    for (const [nama, b] of Object.entries(BENDA)) {
      const jawab = await new Promise((r) => { const i = ++id; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === i) r(d.result); }; ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: `(${lukis})(${JSON.stringify(FS(b))}, ${b.lebar}, ${b.tinggi})`, returnByValue: true } })); });
      if (jawab.exceptionDetails) throw new Error(jawab.exceptionDetails.exception.description); const isi = Buffer.from(jawab.result.value.split(',')[1], 'base64'); fs.writeFileSync(path.join(WEB, nama), isi); console.log(nama, isi.length, 'byte');
    }
    ws.close();
  } finally { br.kill(); }
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
