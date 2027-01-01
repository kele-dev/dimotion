import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion;

test('mintaAtur dan mintaLatar menyusun sistem, pesan, dan skema', () => {
  const a = S.mintaAtur({ mode: 'naskah', bentuk: 'cerita', nada: 'drama', panjang: 'd50', adegan: [{ tulis: '', latar: 'kamar', waktu: 'malam', baris: [{ siapa: 'Ani', teks: 'Halo.' }] }], tetap: [] });
  assert.ok(a.sistem.includes('sutradara video kartun'));
  assert.equal(a.skema.type, 'object');
  assert.match(a.pesan, /<naskah>/);
  const l = S.mintaLatar({ judul: 'X', nada: '', adegan: [{ no: 1, latar: 'kamar', waktu: 'malam', baris: [{ siapa: 'Ani', teks: 'Halo.' }] }] });
  assert.ok(l.sistem.includes('perancang latar'));
  assert.equal(l.skema.properties.tempat.type, 'array');
});

test('mintaNilai, hasilNilai, dan mintaLihat memakai skema yang sama', () => {
  const p = S.bersih(S.proyekKonyol());
  const n = S.mintaNilai({ bentuk: 'cerita', judul: 'X', adegan: p.adegan }, {});
  assert.ok(n.sistem.includes('editor naskah'));
  assert.ok(n.skema.properties.skor.properties.aman);
  const h = S.hasilNilai({ skor: { pembuka: 4, alur: 4, dialog: 4, akhir: 4, konsisten: 4, aman: 5 }, masalah: [] }, p);
  assert.equal(h.rata, 4.2);
  const li = S.mintaLihat(p, [p.adegan[0].baris[0].id]);
  assert.deepEqual(li.skema.properties.ubah.items.properties.bidang.enum, ['emosi', 'pose', 'benda', 'kamera', 'suasana', 'sorot', 'sisip']);
});
