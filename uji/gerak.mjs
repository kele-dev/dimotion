import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/alur.js';
import '../dimotion/tokoh.js';

const S = globalThis.dimotion;

test('detail mengikuti benda tanpa mengubah waktu dialog, suara, dan teks', () => {
  const p = S.proyekBaru('Rini: Mas, lihat gagang pintunya!\nDimas: Pintu itu masih terkunci.\nRini: Coba lihat di cermin itu.');
  const baris = p.adegan[0].baris, klip = Object.fromEntries(baris.map(b => [b.id, { dur: 4 }]));
  const al = S.susun(p, klip), detail = al.adegan[0].detail;
  assert.deepEqual(detail.map(x => x.jenis), ['pintu', 'cermin']);
  assert.ok(detail[0].t1 >= al.dialog[1].t - .11);
  assert.equal(detail[1].t1, al.adegan[0].t1);
  for (const x of detail) {
    const t = (x.t0 + x.t1) / 2;
    assert.ok(al.teks.some(k => k.t0 <= t && t < k.t1 && k.baris.join(' ').includes(x.jenis)));
  }
  for (const b of baris) b.kamera = 'lebar';
  const manual = S.susun(p, klip);
  assert.deepEqual(manual.adegan[0].detail, []);
  assert.equal(manual.dur, al.dur);
  for (const k of ['dialog', 'teks', 'bunyi']) assert.deepEqual(manual[k], al[k]);
});

test('narasi tanpa pemain bisa menyorot benda, kecuali jika ada sisipan atau bukan cerita', () => {
  const p = S.proyekBaru('Narator: Suasana begitu sunyi malam itu.\nNarator: Layar ponselnya tiba-tiba menyala.');
  const b = p.adegan[0].baris[1], susun = () => S.susun(p, { [b.id]: { dur: 3 } });
  assert.deepEqual(susun().adegan[0].detail.map(x => x.jenis), ['hp']);
  p.bentuk = 'fakta';
  assert.deepEqual(susun().adegan[0].detail, []);
  p.bentuk = 'cerita'; b.sisip = 'chat'; b.sisipTeks = 'Di mana?';
  const al = susun();
  assert.deepEqual(al.adegan[0].detail, []);
  assert.equal(al.sisip[0].teks, b.sisipTeks);
});

test('aksen mendahului suara, kepala menyusul, pendengar bereaksi sesudahnya dan kembali tenang', () => {
  const p = S.proyekBaru('Maya: Jangan buka pintu itu.\nDian: …');
  p.irama = 3;
  const al = S.susun(p), ad = al.adegan[0], [d, diam] = al.dialog;
  const pada = (i, u) => S.keadaan(ad, ad.tokoh[i], d.t + u);
  const awal = pada(0, -.1), tekan = pada(0, .12), susul = pada(0, .23);
  assert.ok(awal.aksen < 0 && tekan.aksen > tekan.angguk && susul.angguk > susul.aksen);
  assert.equal(pada(1, 0).dengar, 0);
  assert.ok(pada(1, .4).dengar < 0 && pada(1, d.dur + .2).dengar > 0);
  const jeda = diam.t - d.t + .55;
  assert.equal(pada(0, jeda).dengar, 0);
  assert.equal(pada(1, jeda).aksen, 0);
  assert.deepEqual(pada(0, .12), tekan);
});

test('energi rekaman menggerakkan alis tanpa membuatnya tersentak atau mengubah gerak bibir', () => {
  const p = S.proyekBaru('Dian: Aku mendengar suara di sebelah pintu.');
  p.irama = 3;
  const id = p.adegan[0].baris[0].id, amplop = Array(240).fill(0);
  amplop.fill(1, 54, 66);
  const al = S.susun(p, { [id]: { dur: 4, amplop } }), ad = al.adegan[0], d = al.dialog[0];
  const bibir = S.mulut(d, 1), alis = t => S.keadaan(ad, ad.tokoh[0], d.t + t).v.by;
  assert.ok(alis(1) > alis(.83) && alis(.83) > alis(.65));
  assert.deepEqual(S.mulut(d, 1), bibir);
});
