// Medan: bukit yang tersusun dari judul tulisan, satu jalan, dan satu pelita. WebGL2 tanpa library.
// Dipakai situs utama (bentang.js) dan tema blog puisi di Blogger. Jangan dihapus atau diganti nama.
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (a, b, x) => { x = jepit((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// s: { fajar, ufuk, tampak, bawah, jalan }, dibaca tiap bingkai.
// Dengan s.ukuran = [lebar, tinggi], hanya satu gambar diam yang dibuat, lalu s.selesai() dipanggil (dipakai kartu bagikan).
// Mengembalikan fungsi untuk meminta gambar ulang.
function medan(kanvas, s, daftar) {
const gl = kanvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!s.ukuran });
if (!gl) return () => {};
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
  const x = c.getContext('2d'), jumlahJudul = daftar.length;
  x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048); x.fillStyle = '#fff';
  x.font = '700 104px Alegreya, Georgia, serif'; x.textBaseline = 'middle';
  for (let i = 0, j = 0; i < n; i++) {
    let isi = ''; do isi += daftar[j++ % jumlahJudul] + '     '; while (x.measureText(isi).width < 1500);
    x.save(); x.translate(0, i * 128 + 64); x.scale(2048 / x.measureText(isi).width, 1); x.fillText(isi, 0, 0); x.restore();
  }
  return c;
}

async function mulai() {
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
    [kanvas.width, kanvas.height] = s.ukuran || [innerWidth * r, innerHeight * r]; gl.viewport(0, 0, kanvas.width, kanvas.height);
  }
  minta();
}

const minta = () => { if (siap && !rafId && s.tampak > .01) rafId = requestAnimationFrame(bingkai); };
function bingkai(now) {
  rafId = 0; t0 ||= now;
  const dt = Math.min(.05, (now - (lalu || now)) / 1000); lalu = now;
  if (!tenang.matches) waktu += dt;
  const k = tenang.matches ? 1 : 1 - Math.exp(-dt * 5);
  for (const i in lampu) lampu[i] += (tuju[i] - lampu[i]) * k;

  const z = s.jalan + waktu * 1.1 + 40, dpn = z + (s.ukuran ? 27 : 13);
  const ayun = tenang.matches || s.ukuran ? 0 : Math.sin(waktu * .6) * 3.2 * (1 - lampu.aktif);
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
  gl.uniform1f(U.uNyala, tenang.matches || s.ukuran ? 1 : halus(200, 2400, now - t0));
  gl.drawElements(gl.TRIANGLES, NX * NZ * 6, gl.UNSIGNED_SHORT, 0);
  if (s.ukuran) { siap = false; s.selesai(); } else if (!tenang.matches) minta();
}

addEventListener('resize', ukur);
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  tuju.x = e.clientX / innerWidth * 2 - 1; tuju.y = jepit((e.clientY / innerHeight - s.ufuk) / (1 - s.ufuk) * 2 - 1, -1, 1); tuju.aktif = 1;
  minta();
}, { passive: true });
// HP sering mencabut konteks WebGL saat tab lama di latar belakang
kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); siap = false; });
kanvas.addEventListener('webglcontextrestored', () => mulai().catch(console.error));

mulai().catch(e => console.error('Bentang tidak jalan, halaman tetap bisa dibaca.', e));
return minta;
}
