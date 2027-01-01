import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion;

test('proyekKonyol valid, 3D aktif, dan S.bersih menjaga bidang 3D', () => {
  const raw = S.proyekKonyol();
  const p = S.bersih(raw);
  assert.equal(p.gayaVisual, '3d');
  assert.equal(p.peringatan, 'ADEGAN KARTUN • JANGAN DITIRU');
  assert.ok(p.adegan.length >= 3);
  assert.ok(p.adegan[0].baris.some(b => b.aksi === 'pristel'));
  assert.ok(p.adegan.flatMap(a => a.baris).some(b => b.prop3d === 'gerobak'));
  assert.ok(p.adegan.flatMap(a => a.baris).some(b => b.prop3d === 'jemuran'));

  const al = S.susun(p);
  assert.equal(al.gayaVisual, '3d');
  assert.equal(al.peringatan, 'ADEGAN KARTUN • JANGAN DITIRU');
  assert.ok(al.dur > 20);
  assert.equal(al.dialog[0].aksi, 'pristel');

  // Nilai tidak dikenal dibersihkan
  const kotor = S.bersih({ ...raw, gayaVisual: 'aneh', adegan: [{ latar: 'kamar', waktu: 'malam', hadir: [], baris: [{ siapa: 'Narator', teks: 'Tes', aksi: 'ngawur', prop3d: 'ngawur' }] }] });
  assert.equal(kotor.gayaVisual, '2d');
  assert.equal(kotor.adegan[0].baris[0].aksi, '');
  assert.equal(kotor.adegan[0].baris[0].prop3d, '');
});

test('prompt nada konyol memakai aturan parodi 3D dan menyertakan aksi/prop3d di skema', () => {
  const m = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'konyol', ide: 'Tidur pristel' });
  assert.match(m.sistem, /parodi kartun 3D absurd/);
  assert.match(m.sistem, /Jangan pernah/);
  assert.doesNotMatch(m.sistem, /gengsi, salah paham, gosip, utang/);
  const barisProps = m.skema.properties.adegan.items.properties.baris.items.properties;
  assert.ok(barisProps.aksi && barisProps.aksi.enum.includes('pristel'));
  assert.ok(barisProps.prop3d && barisProps.prop3d.enum.includes('gerobak'));

  const buku = S.rapiBuku(null);
  const s = S.dataSendiri(buku, () => 0, 'konyol');
  assert.equal(s.jenisIde, 'konyol');
  assert.match(s.ide, /parodi kartun 3D absurd/);
  assert.doesNotMatch(s.ide, /Dunianya:/);
});
