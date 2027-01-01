import test from 'node:test';
import assert from 'node:assert/strict';
await import('../dimotion/data.js');
await import('../dimotion/tiga.js');
const S = globalThis.dimotion;

test('buangLatar membuang geometri dan bahan milik latar lama saja', () => {
  const dibuang = [];
  const buat = nama => ({ dispose() { dibuang.push(nama); } });
  const g1 = buat('geo1'), g2 = buat('geo2'), m1 = buat('mat1'), m2 = buat('mat2'), m3 = buat('mat3');
  m1.map = buat('peta1'); m2.map = buat('peta2'); m3.map = buat('kanvas');
  const kisi = [[g1, m1], [g2, [m2, m3]], [g1, m1]];
  const sc = { tekstur: m3.map, scene: { traverse(f) { for (const [g, m] of kisi) f({ geometry: g, material: m }); } } };
  S.buangLatar(sc);
  assert.deepEqual(dibuang.slice().sort(), ['geo1', 'geo1', 'geo2', 'mat1', 'mat2', 'mat3', 'peta1', 'peta2'].sort());
  assert.equal(dibuang.filter(x => x === 'mat1').length, 1);
  assert.ok(!dibuang.includes('kanvas'));
  S.buangLatar(null);
  S.buangLatar({ scene: { traverse() { } } });
});
