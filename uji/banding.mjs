import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';

const S = globalThis.dimotion;
const buku = cerita => S.rapiBuku({ cerita });
const v = (seri, hook, tayang, i) => ({ judul: 'J' + i, ringkasan: 'R', seri, episode: 1, jenis: 'tetangga', hook, tayang, id: 'x' + i, waktu: '2027-01-01T00:00:00Z' });

test('bandingPembuka menghitung banyak video dan tayangan tengah tiap pembuka dalam satu seri', () => {
  const b = buku([
    v('Rantang', 'kejadian', 1000, 1), v('Rantang', 'kejadian', 3000, 2),
    v('Rantang', 'intip', 500, 3), v('Rantang', 'intip', 700, 4),
    v('Seri lain', 'kejadian', 90000, 5), v('Seri lain', 'kejadian', 90000, 6),
    v('Rantang', 'sindiran', null, 7),
  ]);
  const r = S.bandingPembuka(b, 'Rantang');
  assert.deepEqual(r.daftar, [{ k: 'kejadian', n: 2, tengah: 2000 }, { k: 'intip', n: 2, tengah: 600 }]);
  assert.equal(r.pemenang, 'kejadian');
  const ganjil = buku([v('A', 'fakta', 100, 1), v('A', 'fakta', 900, 2), v('A', 'fakta', 500, 3), v('A', 'tanya', 200, 4), v('A', 'tanya', 300, 5)]);
  assert.equal(S.bandingPembuka(ganjil, 'A').daftar.find(x => x.k === 'fakta').tengah, 500);
});

test('bandingPembuka tidak menyebut pemenang bila salah satu pembuka belum dua video', () => {
  const b = buku([v('Rantang', 'kejadian', 5000, 1), v('Rantang', 'kejadian', 7000, 2), v('Rantang', 'intip', 100, 3)]);
  const r = S.bandingPembuka(b, 'Rantang');
  assert.equal(r.daftar.find(x => x.k === 'intip').n, 1);
  assert.equal(r.pemenang, '');
  const satu = S.bandingPembuka(buku([v('Rantang', 'kejadian', 5000, 1), v('Rantang', 'intip', 100, 2)]), 'Rantang');
  assert.equal(satu.pemenang, '');
  const seri = S.bandingPembuka(buku([v('Rantang', 'kejadian', 5000, 1), v('Lain', 'intip', 100, 2), v('Lain', 'intip', 200, 3)]), 'Rantang');
  assert.equal(seri.daftar.length, 1);
  assert.equal(seri.pemenang, '');
});
