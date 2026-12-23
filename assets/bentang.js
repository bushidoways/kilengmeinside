// Halaman utama: langit, moto, dan daftar tulisan. Bukitnya digambar oleh medan.js.
(() => {
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const root = document.documentElement, kanvas = $('#bentang'), judul = $('#judul'), moto = $('#moto'), kontak = $('#kontak');
const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;

/* ---------- langit: malam, fajar, siang ---------- */
const ATAS = ['#0f2140', '#8a93b8', '#b9cee0', '#e6edf2'].map(hex);
const BAWAH = ['#2b4a78', '#e08f94', '#f7dcae', '#e6edf2'].map(hex);
const gradasi = (w, t) => { const x = jepit(t) * (w.length - 1), i = Math.min(w.length - 2, x | 0); return campur(w[i], w[i + 1], x - i); };

const s = { fajar: 0, ufuk: .58, tampak: 1, bawah: BAWAH[0], jalan: 0 };
const baris = $$('span', moto);
const minta = medan(kanvas, s, $$('.jdl').map(e => e.textContent.trim()));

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

addEventListener('scroll', gulir, { passive: true });
addEventListener('resize', gulir);
tenang.addEventListener('change', gulir);
gulir();
})();
