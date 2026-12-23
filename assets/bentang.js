// Bentang: medan yang tersusun dari judul tulisan, satu jalan, dan satu pelita. WebGL2 tanpa library.
(() => {
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const root = document.documentElement, kanvas = $('#bentang'), judul = $('#judul'), moto = $('#moto'), kontak = $('#kontak');
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (a, b, x) => { x = jepit((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;

/* ---------- langit: malam, fajar, siang ---------- */
const ATAS = ['#0f2140', '#8a93b8', '#b9cee0', '#e6edf2'].map(hex);
const BAWAH = ['#2b4a78', '#e08f94', '#f7dcae', '#e6edf2'].map(hex);
const gradasi = (w, t) => { const x = jepit(t) * (w.length - 1), i = Math.min(w.length - 2, x | 0); return campur(w[i], w[i + 1], x - i); };

const s = { fajar: 0, ufuk: .58, tampak: 1, bawah: BAWAH[0], jalan: 0 };
const baris = $$('span', moto);

function gulir() {
  const vh = innerHeight, y = scrollY;
  const m = moto.getBoundingClientRect(), k = kontak.getBoundingClientRect();
  const p = jepit(-m.top / (m.height - vh));            // kemajuan di bagian moto
  const sisa = (k.bottom - vh) / vh;                    // jarak ke ujung halaman, dalam layar
  const akhir = 1 - halus(0, .55, sisa);
  s.fajar = halus(.22, .84, p);
  s.ufuk = p >= 1 ? .7 : .62 - .04 * halus(0, .6, m.top / vh);
  s.jalan = y / vh * 13;
  s.tampak = Math.max(1 - halus(.5, .95, y / vh), (1 - halus(.05, .55, m.top / vh)) * (1 - halus(.93, 1, p)), akhir);

  const atas = gradasi(ATAS, s.fajar); s.bawah = gradasi(BAWAH, s.fajar);
  const gaya = root.style;
  gaya.setProperty('--atas', css(atas));
  gaya.setProperty('--bawah', css(s.bawah));
  gaya.setProperty('--ufuk', s.ufuk * 100 + '%');
  // matahari hanya tampak selama bentang pekat, supaya tidak tembus dari balik bukit
  gaya.setProperty('--terbit', 20 - 52 * (p >= 1 ? akhir : halus(.5, .9, p)) + '%');
  gaya.setProperty('--surya', p >= 1 ? halus(.8, 1, akhir) : halus(.45, .55, p) * (1 - halus(.86, .93, p)));
  root.dataset.tone = s.fajar > .26 ? 'siang' : 'malam';

  const h = jepit(y / (vh * .5));
  judul.style.transform = tenang.matches ? '' : `translateY(${h * 48}vh)`;
  judul.style.opacity = 1 - halus(.7, 1, h);
  judul.style.visibility = h < 1 ? '' : 'hidden';
  kanvas.style.opacity = s.tampak;

  // tiap baris moto datang dari titik hilang jalan
  baris.forEach((b, i) => {
    const q = tenang.matches ? 1 : halus(.03 + i * .2, .24 + i * .2, p);
    b.style.transformOrigin = `50% ${s.ufuk * vh - b.offsetTop}px`;
    b.style.transform = `scale(${.06 + .94 * q})`;
    b.style.opacity = halus(.05, .7, q);
  });
  minta();
}

/* ---------- WebGL ---------- */
const gl = kanvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
const JAUH = 150, LANGKAH = .75, NX = 170, NZ = 200;
const kelok = z => Math.sin(z * .045) * 5 + Math.sin(z * .019 + 1) * 8;

const VS = `#version 300 es
precision highp float;
in vec2 a; uniform float uZ,uF,uAspek,uGeser,uBelok; uniform vec2 uKam;
out vec3 vP; out float vD;
float kelok(float z){return sin(z*.045)*5.+sin(z*.019+1.)*8.;}
float bukit(vec2 p){
  float n=sin(p.x*.11+p.y*.05)*1.2+sin(p.x*.05-p.y*.083+2.)*1.7+sin(p.x*.19+p.y*.14)*.45+1.1;
  return n*smoothstep(3.,26.,abs(p.x-kelok(p.y)))*1.45;
}
void main(){
  vec2 p=vec2(a.x+floor(uKam.x/${LANGKAH})*${LANGKAH},a.y+floor(uZ/${LANGKAH})*${LANGKAH});
  float h=bukit(p); vP=vec3(p.x,h,p.y);
  vec2 d=vec2(p.x-uKam.x,p.y-uZ); float c=cos(uBelok),s=sin(uBelok);
  float x=d.x*c-d.y*s,w=d.x*s+d.y*c; vD=w/${JAUH}.;
  float N=.3,J=${JAUH}.*1.2;
  gl_Position=vec4(x*uF/uAspek,(h-uKam.y)*uF+uGeser*w,w*(J+N)/(J-N)-2.*J*N/(J-N),w);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vP; in float vD; out vec4 o;
uniform sampler2D uTeks; uniform vec3 uKabut; uniform vec2 uLampu; uniform float uSiang,uNyala;
float kelok(float z){return sin(z*.045)*5.+sin(z*.019+1.)*8.;}
void main(){
  float jx=abs(vP.x-kelok(vP.z)), aa=fwidth(jx);
  float t=texture(uTeks,vec2(vP.x/46.,vP.z/74.)).r*smoothstep(1.3,2.2,jx);
  vec3 n=normalize(cross(dFdy(vP),dFdx(vP))); if(n.y<0.)n=-n;
  float sisi=dot(n,normalize(vec3(-.5,.6,.6)));
  float kabut=smoothstep(.08,.82,vD);
  vec2 dl=vP.xz-uLampu; dl.y*=.8;
  float cahaya=exp(-dot(dl,dl)/95.)*uNyala, inti=exp(-dot(dl,dl)/.35)*uNyala;
  vec3 pelita=vec3(1.,.788,.157), tinta=vec3(.078,.157,.29);
  vec3 m=mix(vec3(.05,.115,.225),vec3(.09,.18,.32),sisi)+cahaya*vec3(.13,.12,.07);
  m=mix(m,vec3(1.,.94,.78),t*(.13+.87*cahaya));
  vec3 g=mix(vec3(.74,.81,.87),vec3(.93,.955,.965),smoothstep(.2,.95,sisi));
  g=mix(g,tinta,t*.8);
  vec3 c=mix(m,g,uSiang);
  float lebar=.34, jalan=1.-smoothstep(lebar-aa,lebar+aa,jx);
  float lewat=mix(mix(.3,1.,smoothstep(3.,-3.,vP.z-uLampu.y))*(.25+.75*uNyala),1.,uSiang);
  c=mix(c,pelita,jalan*lewat);
  c+=inti*vec3(1.,.9,.6)*(1.-uSiang);
  c=mix(c,uKabut,kabut);
  float alfa=1.-smoothstep(.9,1.,vD);
  o=vec4(clamp(c,0.,1.)*alfa,alfa);
}`;

let U, siap = false, rafId = 0, t0 = 0, waktu = 0, lalu = 0;
const tuju = { x: 0, y: 0, aktif: 0 }, lampu = { x: 0, y: 0, aktif: 0 };

function shader(jenis, src) {
  const sh = gl.createShader(jenis); gl.shaderSource(sh, src); gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
  return sh;
}

function gambarJudul() {
  const c = document.createElement('canvas'), n = 16; c.width = c.height = 2048;
  const x = c.getContext('2d'), daftar = $$('.jdl').map(e => e.textContent.trim());
  x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048); x.fillStyle = '#fff';
  x.font = '700 104px Alegreya, Georgia, serif'; x.textBaseline = 'middle';
  for (let i = 0, j = 0; i < n; i++) {
    let isi = ''; do isi += daftar[j++ % daftar.length] + '     '; while (x.measureText(isi).width < 1500);
    x.save(); x.translate(0, i * 128 + 64); x.scale(2048 / x.measureText(isi).width, 1); x.fillText(isi, 0, 0); x.restore();
  }
  return c;
}

async function mulai() {
  if (!gl) return;
  await document.fonts.load('700 104px Alegreya');
  const pr = gl.createProgram();
  gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(pr, k) });

  const v = new Float32Array((NX + 1) * (NZ + 1) * 2), idx = new Uint16Array(NX * NZ * 6);
  for (let j = 0, k = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { v[k++] = (i - NX / 2) * LANGKAH; v[k++] = (j - 2) * LANGKAH; }
  for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const q = j * (NX + 1) + i, r = q + NX + 1; idx.set([q, r, q + 1, q + 1, r, r + 1], k); k += 6;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gambarJudul());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.enable(gl.DEPTH_TEST);
  siap = true; ukur();
}

function ukur() {
  if (siap) {
    const r = Math.min(devicePixelRatio || 1, 1.75);
    kanvas.width = innerWidth * r; kanvas.height = innerHeight * r; gl.viewport(0, 0, kanvas.width, kanvas.height);
  }
  gulir();
}

const minta = () => { if (siap && !rafId && s.tampak > .01) rafId = requestAnimationFrame(bingkai); };
function bingkai(now) {
  rafId = 0; t0 ||= now;
  const dt = Math.min(.05, (now - (lalu || now)) / 1000); lalu = now;
  if (!tenang.matches) waktu += dt;
  const k = tenang.matches ? 1 : 1 - Math.exp(-dt * 5);
  for (const i in lampu) lampu[i] += (tuju[i] - lampu[i]) * k;

  const z = s.jalan + waktu * 1.1 + 40, dpn = z + 13;
  const ayun = tenang.matches ? 0 : Math.sin(waktu * .6) * 3.2 * (1 - lampu.aktif);
  const lx = kelok(dpn) + ayun + lampu.x * 13, lz = dpn - lampu.y * 9;
  const asp = kanvas.width / kanvas.height;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(U.uZ, z); gl.uniform1f(U.uF, 1.25); gl.uniform1f(U.uAspek, asp);
  gl.uniform1f(U.uGeser, 1 - 2 * s.ufuk);
  gl.uniform1f(U.uBelok, Math.atan((kelok(z + 30) - kelok(z)) / 30));
  gl.uniform2f(U.uKam, kelok(z), 4.2);
  gl.uniform3fv(U.uKabut, s.bawah);
  gl.uniform2f(U.uLampu, lx, lz);
  gl.uniform1f(U.uSiang, halus(.25, .8, s.fajar));
  gl.uniform1f(U.uNyala, tenang.matches ? 1 : halus(200, 2400, now - t0));
  gl.drawElements(gl.TRIANGLES, NX * NZ * 6, gl.UNSIGNED_SHORT, 0);
  if (!tenang.matches) minta();
}

addEventListener('scroll', gulir, { passive: true });
addEventListener('resize', ukur);
tenang.addEventListener('change', gulir);
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  tuju.x = e.clientX / innerWidth * 2 - 1; tuju.y = jepit((e.clientY / innerHeight - s.ufuk) / (1 - s.ufuk) * 2 - 1, -1, 1); tuju.aktif = 1;
  minta();
}, { passive: true });
// HP sering mencabut konteks WebGL saat tab lama di latar belakang
kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); siap = false; });
kanvas.addEventListener('webglcontextrestored', () => mulai().catch(console.error));

/* ---------- foto: pelita membuka warna asli ---------- */
const foto = $('.lampu');
foto.addEventListener('pointermove', e => {
  const r = foto.getBoundingClientRect();
  foto.style.setProperty('--x', (e.clientX - r.left) / r.width * 100 + '%');
  foto.style.setProperty('--y', (e.clientY - r.top) / r.height * 100 + '%');
});
foto.addEventListener('pointerleave', () => { foto.style.removeProperty('--x'); foto.style.removeProperty('--y'); });

/* ---------- saring tulisan ---------- */
const tulisan = $$('#daftar details'), tombol = $$('.saring button');
function saring(tema) {
  tombol.forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === tema));
  tulisan.forEach(d => { d.hidden = !!tema && d.dataset.tema !== tema; });
  $('.jumlah').textContent = tulisan.filter(d => !d.hidden).length + ' tulisan';
}
tombol.forEach(b => b.addEventListener('click', () => saring(b.dataset.tema)));
saring('');

/* ---------- muncul sekali saat terlihat ---------- */
const lihat = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('masuk'); lihat.unobserve(e.target); }
}), { threshold: .25 });
$$('.rak li').forEach(li => new IntersectionObserver(([e], o) => {
  if (e.isIntersecting) { $('.jilid', li).classList.add('masuk'); o.disconnect(); }
}, { threshold: .25 }).observe(li));
$$('.linimasa li').forEach(li => lihat.observe(li));

gulir();
mulai().catch(e => console.error('Bentang tidak jalan, halaman tetap bisa dibaca.', e));
})();
