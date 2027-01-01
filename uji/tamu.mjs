import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion, tamu = { seri: 'rumah', nama: 'Bu Wati' };
const buku = () => S.rapiBuku({ seri: {
  rumah: { nama: 'Rumah', tokoh: [{ name: 'Bu Wati', warna: '#123456', suaraApi: 'Kore' }, { name: 'Ani' }], eps: [{ e: 1, fakta: ['Kunci di tas.'] }, { e: 2, ringkasan: 'Pulang.', akhir: 'tamat', terbuka: 'Siapa pemilik kunci?' }] },
  warung: { nama: 'Warung', tokoh: [{ name: 'Ani' }], eps: [{ e: 1 }] }
} });
const proyek = () => Object.assign(S.proyekBaru('Ani: Kunci siapa?\nBu Wati: Punyaku.'), { irama: 3, bentuk: 'cerita', seri: 'Warung', episode: 2, ingatan: { tamu: { ...tamu, catatan: ['Kunci hilang.'] } } });
const jawaban = ada => ({ judul: 'Kunci', catatanSeri: { tamu: ['Kunci hilang.'] }, adegan: [{ baris: [{ siapa: 'Ani', teks: 'Kunci siapa?' }, { siapa: ada ? 'Bu Wati' : 'Ani', teks: 'Punyaku.' }] }] });

test('asal, nama dan pemeran diperiksa, termasuk seri yang sudah tamat', () => {
  const b = buku();
  for (const [k, n] of [['lain', 'Bu Wati'], ['rumah', 'Siti'], ['warung', 'Ani'], ['rumah', 'ANI'], ['constructor', 'Bu Wati']]) assert.equal(S.dataTamu(b, k, n, 'warung'), null);
  assert.deepEqual(S.dataTamu(b, 'rumah', 'bu wati', 'warung'), { ...tamu, namaSeri: 'Rumah', fakta: ['Kunci di tas.'], ringkasan: ['', 'Pulang.'], terbuka: '', catatan: [] });
  assert.deepEqual(S.dataUlang(b, proyek()).tamu, S.dataTamu(b, 'rumah', 'Bu Wati', 'warung'));
});

test('dua kali dicatat, keputusan tetap, hanya yang diterima ikut di episode berikutnya', () => {
  for (const id of ['abc', '']) for (const terima of [true, false]) {
    const b = buku(), p = proyek(), ingatan = () => S.dataLanjut(b, 'rumah').ingatan.ringkasan;
    const awal = ingatan();
    S.catatBuku(b, p, id);
    assert.deepEqual(b.seri.warung.tokoh.map(c => c.name), ['Ani']);
    assert.deepEqual(ingatan(), awal);
    const [x] = S.usulTamu(b);
    assert.equal(x.asal, 'rumah');
    assert.ok(S.putusTamu(b, { ...x, terima, catatan: ['  Kunci ditemukan. '] }));
    const keputusan = structuredClone(b.seri.rumah.tamu);
    S.catatBuku(b, p, id);
    S.catatBuku(b, p);
    S.cabutBuku(b, id);
    assert.deepEqual(b.seri.rumah.tamu, [{ ...keputusan[0], id: '' }]);
    S.catatBuku(b, p, 'suara');
    assert.deepEqual(b.seri.rumah.tamu, [{ ...keputusan[0], id: 'suara' }]);
    assert.deepEqual(S.usulTamu(b), []);
    const tambahan = terima ? ['Di seri "Warung" episode 2, Bu Wati: Kunci ditemukan.'] : [];
    assert.deepEqual(ingatan(), awal.concat(tambahan));
    assert.deepEqual(S.dataTamu(b, 'rumah', tamu.nama, 'warung').catatan, tambahan);
    S.cabutBuku(b, 'suara');
    p.ingatan.tamu.catatan = ['Cerita baru.'];
    S.catatBuku(b, p, 'cerita');
    assert.deepEqual(S.usulTamu(b).map(x => [x.id, x.catatan]), [['cerita', ['Cerita baru.']]]);
    assert.equal(b.seri.rumah.tamu.length, 1);
  }
});

test('usul pindah ke antrean baru, keputusan untuk id lama tidak ikut pindah', () => {
  for (const id of ['lama', '']) {
    const b = buku(), p = proyek();
    S.catatBuku(b, p, id);
    const [lama] = S.usulTamu(b);
    p.ingatan.tamu.catatan = ['Isi baru.'];
    S.catatBuku(b, p, 'baru');
    assert.deepEqual(S.usulTamu(b), [{ ...lama, id: 'baru', catatan: ['Isi baru.'] }]);
    assert.equal(S.putusTamu(b, lama), false);
    S.cabutBuku(b, id);
    assert.ok(S.putusTamu(b, { ...lama, id: 'baru', terima: true }));
    S.cabutBuku(b, 'baru');
    assert.equal(b.seri.rumah.tamu, undefined);
  }
});

test('ingatan memuat 12 episode dan 4 catatan lengkap untuk api/atur', () => {
  const b = buku(), s = b.seri.rumah;
  s.eps = Array.from({ length: 13 }, (_, i) => ({ e: i + 1, ringkasan: 'Pulang.', fakta: [] }));
  s.tamu = Array.from({ length: 5 }, (_, i) => ({ id: String(i), nama: 'A'.repeat(28), seri: 'B'.repeat(40), episode: 995 + i, keadaan: 'terima', catatan: Array(3).fill('x'.repeat(160)) }));
  const r = S.dataLanjut(S.rapiBuku(b), 'rumah').ingatan.ringkasan;
  assert.equal(r.length, 16);
  assert.match(r[0], /^Episode 2 /);
  assert.match(r[12], /episode 996/);
  assert.ok(r.slice(12).every(x => x.length > 500 && x.length <= 600 && x.endsWith(s.tamu[0].catatan.join(' '))));
});

test('tamu absen, usul web berubah, catatan kosong dan data rusak', () => {
  const b = buku(), p = proyek();
  p.adegan[0].baris.pop(); S.catatBuku(b, p); assert.deepEqual(S.usulTamu(b), []);
  const q = proyek(); S.catatBuku(b, q); q.ingatan.tamu.catatan = ['Baru']; S.catatBuku(b, q);
  const [x] = S.usulTamu(b); assert.deepEqual(x.catatan, ['Baru']);
  const r = S.rapiBuku(JSON.parse(JSON.stringify(b)));
  assert.deepEqual(S.usulTamu(r), [x]);
  assert.ok(S.putusTamu(r, { ...x, terima: true, catatan: [' '] }));
  assert.equal(r.seri.rumah.tamu[0].keadaan, 'tolak');
  r.seri.rumah.tamu = [null, {}, { ...x, catatan: [12] }, { ...x, keadaan: 'aneh' }];
  assert.equal(S.rapiBuku(r).seri.rumah.tamu, undefined);
  assert.equal(S.rapiIngatan({ tamu: { nama: 3 } }), null);
  assert.deepEqual(S.rapiIngatan({ tamu: { ...tamu, catatan: ['a'.repeat(200), 'b', 'c', 'd'] } }).tamu.catatan, ['a'.repeat(160), 'b', 'c']);
});

test('tamu tetap ada saat revisi dan penilaian, tanpa tamu persis seperti sebelumnya', async () => {
  const lama = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Tes', lanjut: true, seri: 'Warung', ingatan: { ringkasan: ['Satu'] } });
  assert.equal(createHash('sha256').update(JSON.stringify(lama)).digest('hex'), 'e599608fa7359c8d27a784a227fe079887ada2c856a081dce7acbcdae4ce6223');
  const b = buku(); b.seri.rumah.eps.at(-1).akhir = 'bersambung';
  const data = { ...S.dataLanjut(b, 'warung'), mode: 'ide', bentuk: 'cerita', ajakan: 'tanpa', tamu: S.dataTamu(b, 'rumah', tamu.nama, 'warung') }, m = [];
  const { q } = await S.tulisAi({ data, dasar: S.proyekBaru(' '), pemain: {}, tanya: async d => { m.push(S.mintaAtur(d)); return jawaban(m.length > 1); } });
  assert.equal(m.length, 2);
  for (const x of m) { assert.match(x.pesan, /<tamu>[\s\S]*Kunci di tas\.[\s\S]*<\/tamu>/); assert.match(x.sistem, /2 baris dialog/); assert.ok(x.skema.properties.catatanSeri.required.includes('tamu'));
    assert.deepEqual(x.skema.properties.catatanSeri.properties.tamu, { type: 'array', items: { type: 'string' } });
    assert.match(x.pesan, /<tamu>[\s\S]*Ringkasan episode:[\s\S]*Fakta:[\s\S]*Pertanyaan yang masih menggantung: Siapa pemilik kunci\?[\s\S]*Catatan dari seri lain:/);
  }
  assert.match(S.mintaNilai(q, data).pesan, /<tamu>[\s\S]*Siapa pemilik kunci\?/);
  assert.deepEqual(S.bersih(q).ingatan.tamu, proyek().ingatan.tamu);
  assert.ok(S.periksaNaskah(q, data).find(x => x.kunci === 'tamu').ok);
});

test('antrean memakai rupa asal dan mengusulkan catatan setelah menulis', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-tamu-'));
  Object.assign(process.env, { DIMOTION_RUMAH: dir, DIMOTION_HASIL: dir, DIMOTION_API: 'http://127.0.0.1:9', GEMINI_API_KEY: 'uji', ELEVENLABS_API_KEY: '' });
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(dir, { recursive: true, force: true }); });
  t.mock.method(cp, 'spawnSync', () => ({ status: 0, stdout: '1.0.0', stderr: '' }));
  syncBuiltinESMExports();
  fs.writeFileSync(path.join(dir, 'cerita.json'), JSON.stringify(buku()));
  const a = await import('../dimotion/produksi.mjs'), pesan = [];
  t.mock.method(globalThis, 'fetch', async (_, o) => {
    const d = JSON.parse(o.body); if (typeof d.input !== 'string' || !d.input.includes('<naskah>')) return new Response('{}', { status: 403 });
    pesan.push(d.input); return Response.json({ output_text: JSON.stringify(jawaban(d.input.includes('<tamu>'))) });
  });
  const [id] = a.tambahAntrean({ daftar: [{ seri: 'warung', tamu }], teliti: false });
  for (let i = 0; i < 100 && !a.proyekAntrean(id); i++) await new Promise(r => setTimeout(r, 10));
  assert.match(pesan[0], /Kunci di tas/);
  const c = a.proyekAntrean(id).proyek.tokoh.find(c => c.name === tamu.nama);
  assert.equal(c.warna, '#123456'); assert.equal(c.suaraApi, 'Kore');
  assert.equal(S.usulTamu(a.bacaBuku())[0].id, id);
  a.perintahAntrean('semua', 'jeda');
  const asli = { id: '123456abcdef', proyek: a.proyekAntrean(id).proyek, hasil: { nama: 'uji.mp4' }, keadaan: 'selesai', jenis: 'topik', teliti: false, urut: 2 };
  fs.writeFileSync(path.join(dir, 'antrean', asli.id + '.json'), JSON.stringify(asli));
  a.mulaiAntrean();
  a.catatKeBuku(asli.proyek, asli.id);
  assert.ok(a.putusTamu({ ...S.usulTamu(a.bacaBuku())[0], terima: true, catatan: ['Sudah kembali.'] }));
  const keputusan = a.bacaBuku().seri.rumah.tamu;
  const suara = a.ulangVideo(asli.id, { bagian: 'suara' });
  assert.deepEqual(a.proyekAntrean(suara).proyek.ingatan.tamu, asli.proyek.ingatan.tamu);
  assert.ok(a.perintahAntrean(suara, 'hapus'));
  assert.deepEqual(a.bacaBuku().seri.rumah.tamu, keputusan);
  a.perintahAntrean(id, 'henti');
  const b = a.bacaBuku(), warung = b.seri.warung;
  warung.eps = warung.eps.filter(x => x.id === asli.id);
  warung.tamu = ['terima', 'usul'].map((keadaan, i) => ({ id: 'lain' + i, seri: 'Kos', episode: i + 1, nama: 'Ani', keadaan, catatan: ['Ani datang.'], waktu: '' }));
  fs.writeFileSync(path.join(dir, 'cerita.json'), JSON.stringify(b));
  for (const terima of [true, false]) {
    if (!terima) assert.ok(a.putusTamu({ asal: 'rumah', id: asli.id, terima: false }));
    const lama = a.bacaBuku().seri.rumah.tamu[0];
    if (!terima) a.catatKeBuku(asli.proyek); // diekspor dari editor, jadi catatannya tanpa id
    const ulang = a.ulangVideo(asli.id, { bagian: 'cerita' });
    a.perintahAntrean('semua', 'lanjut');
    for (let i = 0; i < 100 && !a.proyekAntrean(ulang); i++) await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(S.usulTamu(a.bacaBuku()).filter(x => x.asal === 'rumah').map(x => x.id), [ulang]);
    assert.deepEqual(a.bacaBuku().seri.warung.tamu, warung.tamu);
    a.perintahAntrean('semua', 'jeda');
    a.mulaiAntrean();
    assert.ok(a.perintahAntrean(ulang, 'hapus'));
    const pulih = a.bacaBuku().seri;
    assert.deepEqual(pulih.warung.tamu, warung.tamu);
    assert.equal(pulih.warung.eps[0].id, asli.id);
    assert.deepEqual(pulih.rumah.tamu, [{ ...lama, waktu: pulih.rumah.tamu[0].waktu }]);
  }
  const tulis = fs.writeFileSync, rusak = t.mock.method(fs, 'writeFileSync', (f, ...x) => { if (String(f).includes('cerita.json')) throw new Error('disk penuh'); return tulis(f, ...x); });
  const ulang = a.ulangVideo(asli.id, { bagian: 'cerita' }), kerjanya = () => a.isiAntrean().daftar.find(x => x.id === ulang);
  a.perintahAntrean('semua', 'lanjut');
  for (let i = 0; i < 100 && !(a.proyekAntrean(ulang) && kerjanya().keadaan !== 'jalan'); i++) await new Promise(r => setTimeout(r, 10));
  assert.ok(rusak.mock.calls.some(x => x.error));
  assert.doesNotMatch(JSON.stringify(kerjanya()), /buku cerita/);
  rusak.mock.restore();
  a.perintahAntrean(ulang, 'henti');
  for (let i = 0; i < 100 && kerjanya().keadaan === 'jalan'; i++) await new Promise(r => setTimeout(r, 10));
  a.perintahAntrean('semua', 'jeda');
  assert.ok(a.perintahAntrean(ulang, 'hapus'));
  S.cabutBuku(b, asli.id);
  assert.equal(b.seri.warung, undefined);
  const [lain] = a.tambahAntrean({ daftar: [{ seri: 'warung', tamu }], teliti: false });
  a.lupakanSeri('rumah');
  a.perintahAntrean('semua', 'lanjut');
  for (let i = 0; i < 100 && !a.proyekAntrean(lain); i++) await new Promise(r => setTimeout(r, 10));
  assert.doesNotMatch(pesan.at(-1), /<tamu>/);
  assert.ok(a.proyekAntrean(lain));
  assert.match(a.isiAntrean().daftar.find(x => x.id === lain).catatan, /Bu Wati tidak jadi muncul/);
});
