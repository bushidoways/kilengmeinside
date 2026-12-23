// Menu bagikan dan kartu gambar untuk blog puisi di Blogger. Dimuat oleh tema, setelah medan.js.
(() => {
const puisi = document.querySelector('.baca .puisi'), judul = document.querySelector('.baca h1'), nav = document.querySelector('.nav div');
if (!puisi || !nav || !document.querySelector('.baca time')) return; // hanya halaman puisi, bukan halaman statis
const L = 1080, T = 1350, TEPI = 88, UFUK = .665;
const nama = judul.textContent.trim(), alamat = document.querySelector('link[rel=canonical]')?.href || location.href;

document.head.insertAdjacentHTML('beforeend', `<style>
.nav button,.bagi{font:700 1.05rem/1.2 "Alegreya Sans",sans-serif;color:var(--tinta);background:var(--pelita);border:0;border-radius:3px;min-height:44px;padding:.4rem 1rem;cursor:pointer}
.bagi{min-height:52px;padding:.5rem 1.5rem;font-size:1.15rem;margin-top:3rem}
.kartu{margin:auto;padding:0;border:0;width:min(58rem,calc(100% - 1.5rem));max-height:calc(100dvh - 1.5rem);overflow:auto;background:var(--malam);color:var(--fg);border-radius:6px}
.kartu::backdrop{background:rgb(6 14 30/.82)}
.kartu form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.5rem 2.5rem;padding:clamp(1rem,3vw,2.2rem);align-items:center}
.kartu canvas{display:block;width:100%;height:auto;max-height:calc(100dvh - 7rem);object-fit:contain}
.kartu h2{font-size:clamp(1.9rem,4vw,2.8rem);line-height:1;letter-spacing:-.02em}
.kartu .bait{display:flex;align-items:center;gap:.6rem;margin:1.4rem 0 1.6rem;font:400 1.1rem/1.3 "Alegreya Sans",sans-serif}
.kartu .bait span{min-width:8.5em;text-align:center}
.kartu .aksi{display:grid;gap:.6rem}
.kartu .aksi>*,.kartu .bait button,.kartu .tutup{display:flex;align-items:center;justify-content:center;min-height:48px;padding:.4rem 1rem;font:700 1.1rem/1.2 "Alegreya Sans",sans-serif;color:var(--fg);background:none;border:1px solid var(--garis);border-radius:3px;text-decoration:none;cursor:pointer}
.kartu .aksi>:first-child{background:var(--pelita);border-color:var(--pelita);color:var(--tinta)}
.kartu .aksi>:hover,.kartu .bait button:hover,.kartu .tutup:hover{border-color:currentColor}
.kartu .bait button{min-width:48px}
.kartu .tutup{border:0;margin-top:.6rem;width:100%;font-weight:400}
.kartu button:disabled{opacity:.4;cursor:default}
.kartu [hidden]{display:none}
@media(max-width:700px){.kartu form{grid-template-columns:minmax(0,1fr);gap:1rem}.kartu canvas{max-height:52dvh}.kartu h2{display:none}.kartu .bait{margin:0 0 1rem;justify-content:space-between}.kartu .aksi{grid-template-columns:1fr 1fr}.kartu .aksi>:first-child,.kartu .aksi>:nth-child(4){grid-column:1/-1}}
@media(max-width:430px){.nav a[href$="#tulisan"]{display:none}}
</style>`);

/* ---------- pecah puisi jadi bait ---------- */
function ambilBait() {
  // innerText memberi dua baris baru antar-<p> dan satu antar-<div>. Disamakan jadi <div> supaya baris kosong berarti ganti bait.
  const k = document.createElement('div'), jeda = puisi.classList.contains('bait') ? '</div><div><br></div>' : '</div>';
  k.style.cssText = 'position:absolute;left:-9999px;width:9999px';
  k.innerHTML = puisi.innerHTML.replace(/<p\b/g, '<div').replace(/<\/p>/g, jeda);
  document.body.append(k);
  const teks = k.innerText; k.remove();
  return teks.replace(/\u00a0/g, ' ').split(/\n\s*\n/).map(b => b.split('\n').map(x => x.trim()).filter(Boolean)).filter(b => b.length);
}
const bait = ambilBait();
if (!bait.length) return;

/* ---------- gambar kartu ---------- */
const kanvas = Object.assign(document.createElement('canvas'), { width: L, height: T }), x = kanvas.getContext('2d');
const latar = Object.assign(document.createElement('canvas'), { width: L, height: T });
let no = 0, urut = 0, berkas = null, siap = null;

function lipat(baris, lebar) {
  const hasil = [];
  for (const b of baris) {
    let kini = '';
    for (const kata of b.split(/\s+/)) {
      const coba = kini ? kini + ' ' + kata : kata;
      if (kini && x.measureText(coba).width > lebar) { hasil.push(kini); kini = '   ' + kata; } else kini = coba;
    }
    hasil.push(kini);
  }
  return hasil;
}

function gambar() {
  berkas = null;
  const g = x.createLinearGradient(0, 0, 0, T * UFUK);
  g.addColorStop(0, '#0f2140'); g.addColorStop(1, '#2b4a78');
  x.fillStyle = g; x.fillRect(0, 0, L, T);
  x.drawImage(latar, 0, 0);

  // lembar bawah: judul dan alamat
  x.textBaseline = 'alphabetic';
  x.font = '800 50px Alegreya, Georgia, serif';
  let lebar = L - TEPI * 2, jdl = lipat([nama], lebar);
  while (jdl.length === 2 && lebar > 400 && lipat([nama], lebar - 20).length === 2) jdl = lipat([nama], lebar -= 20); // dua baris seimbang
  jdl = jdl.map(t => t.trim());
  if (jdl.length > 2) jdl = [jdl[0], jdl[1] + ' …'];
  const atas = T - 150 - jdl.length * 54;
  x.fillStyle = '#2b4a78'; x.fillRect(0, atas, L, T - atas);
  x.fillStyle = '#f1f5fa'; jdl.forEach((t, i) => x.fillText(t, TEPI, atas + 74 + i * 54));
  x.font = '400 33px "Alegreya Sans", sans-serif'; x.fillStyle = '#c3d0e2';
  x.fillText('Kileng Me Inside', TEPI, T - 56);
  x.textAlign = 'right'; x.fillText(new URL(alamat).host, L - TEPI, T - 56); x.textAlign = 'left';

  // bait berdiri di atas cakrawala; hurufnya mengecil sampai muat
  const dasar = T * UFUK - 118, ruang = dasar - 84;
  let u = 78, isi;
  do { u -= 2; x.font = `700 ${u}px Alegreya, Georgia, serif`; isi = lipat(bait[no], L - TEPI * 2); } while (u > 32 && isi.length * u * 1.28 > ruang);
  const muat = Math.floor(ruang / (u * 1.28));
  if (isi.length > muat) { isi = isi.slice(0, muat); isi[muat - 1] += ' …'; }
  x.fillStyle = '#f1f5fa';
  isi.forEach((t, i) => x.fillText(t, TEPI, dasar - (isi.length - 1 - i) * u * 1.28));

  hitung.textContent = `Bait ${no + 1} dari ${bait.length}`;
  kanvas.setAttribute('aria-label', `Kartu puisi ${nama}: ${bait[no].join(' ')}`);
  mundur.disabled = no === 0; maju.disabled = no === bait.length - 1;
  const ini = ++urut;
  return new Promise(r => kanvas.toBlob(b => { if (ini === urut) berkas = b; r(); }, 'image/png'));
}

/* ---------- dialog ---------- */
const dialog = document.createElement('dialog');
dialog.className = 'kartu'; dialog.setAttribute('aria-label', 'Bagikan puisi');
dialog.innerHTML = `<form method="dialog"><div class="pratinjau"></div><div>
<h2>Bagikan puisi</h2>
<div class="bait"><button type="button" aria-label="Bait sebelumnya">&#8249;</button><span role="status"></span><button type="button" aria-label="Bait berikutnya">&#8250;</button></div>
<div class="aksi"><button type="button" data-a="gambar">Bagikan gambar</button><button type="button" data-a="unduh">Unduh gambar</button><a target="_blank" rel="noopener">WhatsApp</a><button type="button" data-a="salin">Salin tautan</button></div>
<button class="tutup">Tutup</button></div></form>`;
document.body.append(dialog);
kanvas.setAttribute('role', 'img');
dialog.querySelector('.pratinjau').append(kanvas);
const [mundur, maju] = dialog.querySelectorAll('.bait button'), hitung = dialog.querySelector('.bait span');
dialog.querySelector('.aksi a').href = 'https://wa.me/?text=' + encodeURIComponent(nama + '\n' + alamat);
mundur.onclick = () => { no--; gambar(); };
maju.onclick = () => { no++; gambar(); };
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

const jadiFile = () => new File([berkas], alamat.split('/').pop().replace(/\.html.*$/, '') + '.png', { type: 'image/png' });
const bisaGambar = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
const tGambar = dialog.querySelector('[data-a=gambar]'), tSalin = dialog.querySelector('[data-a=salin]');
if (!bisaGambar) tGambar.remove(); // komputer umumnya tidak bisa, jadi Unduh naik menjadi tombol utama
tGambar.onclick = () => berkas && navigator.share({ files: [jadiFile()], text: nama + '\n' + alamat }).catch(e => { if (e.name !== 'AbortError') console.error(e); });
dialog.querySelector('[data-a=unduh]').onclick = () => {
  if (!berkas) return;
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(berkas), download: jadiFile().name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
};
tSalin.onclick = async () => {
  try { await navigator.clipboard.writeText(alamat); tSalin.textContent = 'Tautan disalin'; }
  catch { prompt('Salin tautan ini:', alamat); }
  setTimeout(() => { tSalin.textContent = 'Salin tautan'; }, 2500);
};

function siapkan() {
  const huruf = Promise.all([document.fonts.load('800 50px Alegreya'), document.fonts.load('400 33px "Alegreya Sans"')]);
  const bukit = new Promise(r => {
    setTimeout(r, 3000); // tanpa WebGL kartu tetap jadi, hanya berlatar langit
    if (typeof medan === 'function') medan(latar, { fajar: 0, ufuk: UFUK, tampak: 1, bawah: [43 / 255, 74 / 255, 120 / 255], jalan: 0, ukuran: [L, T], selesai: r }, [nama]);
  });
  huruf.then(gambar);
  return Promise.all([huruf, bukit]).then(gambar);
}
const buka = () => { dialog.showModal(); siap ??= siapkan(); };
const tombol = (kelas, teks) => Object.assign(document.createElement('button'), { type: 'button', className: kelas, textContent: teks, onclick: buka });
nav.append(tombol('', 'Bagikan'));
puisi.after(tombol('bagi', 'Bagikan puisi ini'));
})();
