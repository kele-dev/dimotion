import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/alur.js';
import '../dimotion/suara.js';

const S = globalThis.dimotion, sr = S.SR;
const kosong = { dur: 2, dialog: [], bunyi: [] };
const lagu = new Int16Array(sr); // setengah detik, fase kanal berlawanan
for (let i = 0; i < lagu.length; i += 2) { lagu[i] = 4000; lagu[i + 1] = -4000; }
const puncak = (x, t0 = 0, t1 = x.length / sr) => {
  let m = 0;
  for (let i = Math.floor(t0 * sr); i < Math.floor(t1 * sr); i++) m = Math.max(m, Math.abs(x[i]));
  return m;
};

test('enam suasana terdengar berbeda dan berakhir halus, proyek lama tetap tanpa dinamika', () => {
  const hasil = new Set();
  for (const musik of ['horor', 'mistis', 'psikologis', 'misteri', 'teror', 'kejut']) {
    const [l, r] = S.musik(musik, 1);
    assert.ok(puncak(l) > .005 && puncak(r) > .005, musik);
    assert.equal(Math.abs(l.at(-1)), 0);
    hasil.add(l[sr / 2]);
  }
  assert.equal(hasil.size, 6);
  const p = { musik: 'tegang', skor: [{ tegang: 3, efek: 'kejut' }] };
  assert.deepEqual(S.campurSuara(p, kosong), S.campurSuara({ ...p, dinamis: false }, kosong));
});

test('lagu stereo menggantikan preset, berulang tanpa lompatan, lalu memudar', () => {
  const pcm = new Int16Array(lagu);
  for (let i = 0; i < sr / 2; i++) { pcm[2 * i] += i; pcm[2 * i + 1] -= i; }
  const putar = musik => S.campurSuara({ musik, dinamis: false }, kosong, null, null, pcm);
  const [l, r] = putar('tanpa');
  assert.deepEqual([l, r], putar('mistis'));
  assert.equal(l.length, 2 * sr);
  assert.equal(l[0], 0);
  assert.equal(l.at(-1), 0);
  assert.ok(l[sr] > .01 && l[sr] === -r[sr]);
  for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i] - l[i - 1]) < .001);
  assert.equal(puncak(S.campurSuara({ volMusik: 0 }, kosong, null, null, pcm)[0]), 0);
});

test('ducking lagu tetap aktif saat dinamika dimatikan', () => {
  const al = { ...kosong, dialog: [{ id: 'a', t: .5, dur: .5 }] };
  const rek = { a: { pcm: new Float32Array(sr / 2).fill(.15) } };
  const [l, r] = S.campurSuara({ musik: 'tanpa', dinamis: false }, al, rek, null, lagu);
  const lebar = t => l[Math.round(t * sr)] - r[Math.round(t * sr)]; // suara tengah tidak masuk selisih stereo
  assert.ok(lebar(.9) < .6 * lebar(.4));
  assert.ok(lebar(1.4) > lebar(.9));
});

test('skor per adegan mengatur intensitas, hening sebelum kejutan dan sengatan saat klimaks', () => {
  const al = { ...kosong, dur: 4, adegan: [{ t0: 0, t1: 2 }, { t0: 2, t1: 4 }] };
  const p = { musik: 'tanpa', skor: [{ tegang: 0, efek: '' }, { tegang: 3, efek: 'kejut' }] };
  const [l] = S.campurSuara(p, al, null, null, lagu);
  assert.ok(l[Math.round(2.9 * sr)] > 1.45 * l[sr]);
  assert.equal(puncak(l, 3.2, 3.38), 0);
  assert.ok(puncak(l, 3.4, 3.49) > .1);
  const [datar] = S.campurSuara({ ...p, dinamis: false }, al, null, null, lagu);
  assert.ok(puncak(datar, 3.2, 3.38) > .01 && puncak(datar) < .1);
});

test('isyarat lokal mengikuti teks, hanya di jeda; skor kosong dan pilihan manual menang', () => {
  for (const [teks, efek] of [['Langkah kaki', 'langkah'], ['Pintu berderit', 'derit'], ['Petir', 'petir'], ['Jantung berdebar', 'detak']]) {
    const p = S.proyekBaru(`Maya: ${teks}\nMaya: Sunyi`);
    Object.assign(p, { musik: 'horor', volMusik: 0 });
    p.tokoh[0].suara = 'diam';
    const al = S.susun(p), [awal, lanjut] = al.dialog;
    const [x] = S.campurSuara(p, al);
    assert.equal(puncak(x, 0, awal.t + awal.dur), 0);
    assert.ok(puncak(x) > .015, efek);
    assert.equal(puncak(x, lanjut.t), 0);
    p.skor = [{ tegang: 2, efek: '' }];
    assert.equal(puncak(S.campurSuara(p, al)[0]), 0);
    p.skor[0].efek = efek;
    assert.deepEqual(S.campurSuara(p, al)[0], x);
    p.adegan[0].baris[0].efek = 'tanpa';
    assert.equal(puncak(S.campurSuara(p, S.susun(p))[0]), 0);
  }
});

test('pop manual dan volume efek tetap berlaku meski skor meminta efek lain', () => {
  const p = S.proyekBaru('Maya (pop): ...');
  Object.assign(p, { musik: 'tanpa', dinamis: true, volEfek: .2, skor: [{ tegang: 3, efek: 'petir' }] });
  const al = S.susun(p), [x] = S.campurSuara(p, al);
  assert.ok(puncak(x) > .01);
  assert.deepEqual(x, S.campurSuara({ ...p, dinamis: false }, al)[0]);
  assert.equal(puncak(S.campurSuara({ ...p, volEfek: 0 }, al)[0]), 0);
});
