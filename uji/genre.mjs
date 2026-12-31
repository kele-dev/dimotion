import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';

const S = globalThis.dimotion;

test('genre non-drama mengganti aturan dunia dan konflik tanpa template gosip tetangga', () => {
  const seram = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Hujan di kaki gunung' });
  assert.match(seram.sistem, /horor atau misteri pendek yang mencekam/);
  assert.match(seram.sistem, /kejadian janggal, tanda bahaya/);
  assert.doesNotMatch(seram.sistem, /gengsi, salah paham, gosip, utang/);
  assert.doesNotMatch(seram.sistem, /warung, kos, atau hajatan/);

  const lucu = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'lucu', ide: 'Salah masuk kelas' });
  assert.match(lucu.sistem, /komedi pendek yang mengundang tawa/);
  assert.match(lucu.sistem, /punchline/);

  const haru = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'haru', ide: 'Bekal ibu' });
  assert.match(haru.sistem, /menyentuh emosi/);

  const kejutan = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'kejutan', ide: 'Surat tua' });
  assert.match(kejutan.sistem, /plot twist/);
});

test('dataSendiri memakai genre secara otonom saat dipilih, dan tetap pakai S.IDE bila kosong/drama', () => {
  const buku = S.rapiBuku(null);
  const seram = S.dataSendiri(buku, () => 0, 'seram');
  assert.equal(seram.sendiri, true);
  assert.equal(seram.jenisIde, 'seram');
  assert.equal(seram.percikan, '');
  assert.match(seram.ide, /bergenren? seram|bergenr?e seram|seram/i);
  assert.doesNotMatch(seram.ide, /Dunianya:|Percikannya:/);

  const bawaan = S.dataSendiri(buku, () => 0);
  assert.match(bawaan.ide, /Dunianya:/);
  assert.match(bawaan.ide, /Percikannya:/);

  const drama = S.dataSendiri(buku, () => 0, 'drama');
  assert.match(drama.ide, /Dunianya:/);
});
