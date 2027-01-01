import test from 'node:test';
import assert from 'node:assert/strict';
import cp from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';
import '../dimotion/tokoh.js';

const S = globalThis.dimotion;
const salin = x => JSON.parse(JSON.stringify(x));
const siapkan = teks => S.siapkanNaskah(S.proyekBaru(' '), teks, null).p;
const rancangan = nama => ({ nama, ruang: 'luar', alas: 'aspal', unsur: [{ benda: 'jembatan', x: 50, jarak: 'tengah' }] });

test('judul adegan menjadi nama tempat bebas dan gambarnya bertahan lewat naskah polos', () => {
  const h = S.bacaNaskah('# Jembatan Kali Sunyi, malam\nAni: Halo\n# Dapur\nAni: Halo\n# Adegan 2\nAni: Halo\n# INT. di Pasar Pagi\nAni: Halo\n# Jembatan malam\nAni: Halo');
  assert.deepEqual(h.adegan.map(a => [a.latar, a.waktu]), [['Jembatan Kali Sunyi', 'malam'], ['Dapur', 'siang'], ['', 'siang'], ['Pasar Pagi', 'siang'], ['Jembatan', 'malam']]);
  assert.equal(h.adegan[0].asal.latar, 't');
  assert.deepEqual(h.asing, ['Adegan 2']);
  const p = siapkan('# Pabrik Gula Tua, malam\nAni: Halo\nBudi: Oke\n# Malam\nAni: Sudah');
  p.adegan[0].tempat = S.rapiTempat(rancangan('Pabrik Gula Tua'));
  const teks = S.tulisPolos(p);
  assert.match(teks, /^# Pabrik Gula Tua, malam\n/);
  assert.match(teks, /\n# Malam\n/);
  assert.deepEqual(S.siapkanNaskah(p, teks, null).p.adegan[0].tempat, p.adegan[0].tempat);
  assert.deepEqual(S.siapkanNaskah(p, teks, null, true).p.adegan[0].tempat, p.adegan[0].tempat);
  assert.equal(S.siapkanNaskah(p, teks.replace('Pabrik Gula Tua', 'Sumur'), null).p.adegan[0].tempat, undefined);
});

test('proyek lama: kunci pilihan otomatis dikosongkan, pilihan orang jadi namanya', () => {
  const a = (latar, x) => ({ latar, waktu: 'siang', hadir: [], baris: [{ siapa: 'Narator', teks: 'Tes' }], ...x });
  const p = S.bersih({ tokoh: [], adegan: [a('posronda', { asal: { latar: 'o' } }), a('posronda', { asal: { latar: 't' } }), a('dapur'), a('Kantor'), a('Kantor', { tempat: rancangan('Sumur') }), a('Kantor', { tempat: rancangan('Kantor') })] });
  assert.deepEqual(p.adegan.map(x => x.latar), ['', 'Pos ronda', '', 'Kantor', 'Kantor', 'Kantor']);
  assert.equal(p.adegan[4].tempat, undefined);
  assert.equal(p.adegan[5].tempat.nama, 'Kantor');
  assert.deepEqual(S.bersih(salin(p)).adegan, p.adegan);
});

test('tahap menulis hanya meminta nama tempat', () => {
  for (const data of [{ mode: 'ide', bentuk: 'cerita', ide: 'x' }, { mode: 'ide', nada: 'konyol', ide: 'x' }, { mode: 'naskah', adegan: [{ baris: [{ siapa: 'Ani', teks: 'Halo' }] }] }]) {
    const m = S.mintaAtur(data), adegan = m.skema.properties.adegan.items.properties;
    assert.deepEqual(adegan.latar, { type: 'string' });
    assert.equal(m.skema.properties.tempat, undefined);
    assert.match(m.sistem, /Isi latar dengan nama tempat kejadian/);
    assert.doesNotMatch(m.sistem, /\nlatar: |daftar latar|latar jendela/);
  }
});

test('tahap rancangan: dialog dikirim, satu rancangan untuk adegan yang sama, nama tidak diganti', () => {
  const p = siapkan('# Jembatan Sunyi\nAni: Jangan menoleh\n# Jembatan Sunyi\nBudi: Kenapa\n# Malam\nAni: Entah');
  const d = S.dataLatar(p), m = S.mintaAtur(d);
  assert.equal(d.mode, 'latar');
  assert.equal(S.pasangLatar(p, { tempat: [{ nama: 'Titian', unsur: [{ benda: 'naga' }] }], adegan: [{ no: 1, tempat: 'Titian' }] }), 0); // rancangan tanpa benda tidak dipakai
  assert.match(m.pesan, /Ani: Jangan menoleh/);
  assert.match(m.sistem, /perancang latar video kartun/);
  assert.deepEqual(m.skema.required, ['tempat', 'adegan']);
  assert.equal(S.pasangLatar(p, { tempat: [rancangan('Titian'), rancangan('Sumur Tua')], adegan: [{ no: 1, tempat: 'Titian' }, { no: 2, tempat: 'Titian' }, { no: 3, tempat: 'Sumur Tua' }] }), 3);
  assert.deepEqual(p.adegan.map(a => a.latar), ['Jembatan Sunyi', 'Jembatan Sunyi', 'Sumur Tua']);
  assert.deepEqual(p.adegan[0].tempat, p.adegan[1].tempat);
  assert.equal(p.adegan[0].tempat.nama, 'Jembatan Sunyi');
  assert.equal(p.adegan[2].asal.latar, 'a');
  assert.equal(S.dataLatar(p), null);
  assert.equal(S.susun(p).adegan[0].tempat, p.adegan[0].tempat);
  p.adegan[0].latar = 'Sumur';
  assert.ok(S.dataLatar(p));
  assert.equal(S.susun(p).adegan[0].tempat, undefined);
});

test('rapiTempat menjepit angka, membuang benda asing, dan menyimpan bentuk yang sah', () => {
  const r = S.rapiTempat({ nama: 'gua, <hantu> #1', ruang: 'x', alas: 'awan', cuaca: 'hujan', dinding: 'emas', unsur: [
    { benda: 'Tiang listrik', x: 999, ukuran: 9, jumlah: 99, warna: 'biru tua', jarak: 'jauh' }, { benda: 'pohon mati' }, { benda: 'naga' },
    { benda: 'becak', bentuk: ['kotak 10 40 80 900 cokelat', 'segi 0,40 50,0 merah', 'bulat 1 2 3 4 emas', 'garis 50,0 50,100 biru tua', 7] }, null] });
  assert.equal(r.nama, 'Gua hantu 1');
  assert.deepEqual([r.ruang, r.alas, r.cuaca, r.dinding], ['luar', 'tanah', 'hujan', '']);
  assert.deepEqual(r.unsur.map(u => u.benda), ['tianglistrik', 'pohonmati', 'becak']);
  assert.deepEqual(r.unsur[0], { benda: 'tianglistrik', x: 100, jarak: 'jauh', ukuran: 2.5, jumlah: 10, warna: 'biru tua' });
  assert.deepEqual(r.unsur[2].bentuk, ['kotak 10 40 80 150 cokelat', 'garis 50,0 50,100 biru tua']);
  assert.deepEqual(S.rapiTempat(salin(r)), r);
  assert.equal(S.rapiTempat({ nama: 'A', unsur: Array(20).fill({ benda: 'batu' }) }).unsur.length, 14);
  for (const x of [null, 3, 'gua', {}, { nama: ' , ' }]) assert.equal(S.rapiTempat(x), null);
});

test('resep bawaan sah, dan cadangan tanpa AI tidak menebak tempat yang salah', () => {
  for (const [pola, resep] of S.RESEP) {
    const r = S.rapiTempat({ nama: 'Uji', ...resep });
    assert.equal(r.unsur.length, resep.unsur.length, String(pola));
    assert.deepEqual(r, { nama: 'Uji', ...resep }, String(pola));
  }
  const p = siapkan('# Hutan Larangan\nAni: Halo\n# Malam\nAni: Jangan lewat jembatan itu\n# Planet Zog\nAni: Halo\n# Malam\nAni: Sudah tiga kali aku bilang');
  p.adegan.forEach(a => delete a.tempat);
  assert.deepEqual(S.latarCadangan(p), ['Planet Zog', 'Adegan 4']);
  assert.equal(p.adegan[0].tempat.nama, 'Hutan Larangan');
  assert.equal(p.adegan[1].latar, 'Jembatan');
  assert.ok(p.adegan[1].tempat.unsur.some(u => u.benda === 'jembatan'));
  assert.equal(p.adegan[2].tempat, undefined);
  assert.equal(p.adegan[3].latar, '');
  assert.equal(S.tempatDari('tiga kali'), null);
  for (const n of ['Kali Sunyi', 'Pinggir Kali']) assert.ok(S.tempatDari(n).unsur.some(u => u.benda === 'sungai'), n);
  for (const n of ['Jalan kampung', 'Teras rumah', 'Ruang tamu', 'Ruang makan', 'Dapur', 'Kamar', 'Balik jendela', 'Warung', 'Pasar', 'Pos ronda', 'Kelas', 'Kantor', 'Klinik', 'Taman', 'Ruang server', 'Lab robot']) assert.ok(S.tempatDari(n), n);
  for (const x of [S.proyekBaru(), S.proyekKonyol()]) assert.equal(S.dataLatar(x), null);
  assert.equal(S.jenisDariLatar(p), '');
});

test('tidak ada sisa latar bawaan di kode', () => {
  const dir = new URL('../dimotion/', import.meta.url);
  for (const f of fs.readdirSync(dir)) if (/\.(m?js|html)$/.test(f) && f !== 'three.js') assert.doesNotMatch(fs.readFileSync(new URL(f, dir), 'utf8'), /S\.LATAR|gambarLatar|gambarDepan/, f);
});

test('antrean merancang latar sebelum suara, dan menjeda bila jaringan putus', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-latar-'));
  Object.assign(process.env, { DIMOTION_RUMAH: dir, DIMOTION_HASIL: dir, DIMOTION_API: 'http://127.0.0.1:9', GEMINI_API_KEY: 'uji', ELEVENLABS_API_KEY: '', DIMOTION_TUNGGU: '1000' });
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(dir, { recursive: true, force: true }); });
  t.mock.method(cp, 'spawnSync', () => ({ status: 0, stdout: '1.0.0', stderr: '' }));
  syncBuiltinESMExports();
  let cara = 'baik', diminta = 0;
  t.mock.method(globalThis, 'fetch', async (_, o) => {
    const d = JSON.parse(o.body);
    if (typeof d.input !== 'string') return new Response('{}', { status: 403 }); // permintaan suara
    diminta++; if (cara === 'putus') throw new TypeError('fetch failed');
    return Response.json({ output_text: cara === 'baik' ? JSON.stringify({ tempat: [rancangan('Titian')], adegan: [{ no: 1, tempat: 'Titian' }] }) : 'maaf' });
  });
  const a = await import('../dimotion/produksi.mjs');
  const jalan = async nama => {
    const [id] = a.tambahAntrean({ daftar: [{ proyek: siapkan('# ' + nama + '\nAni: Halo ' + nama) }], teliti: false }), lihat = () => a.isiAntrean().daftar.find(x => x.id === id);
    for (let i = 0; i < 200 && !a.isiAntrean().jeda; i++) await new Promise(r => setTimeout(r, 10));
    const hasil = { ...lihat(), jeda: a.isiAntrean().jeda, adegan: a.proyekAntrean(id).proyek.adegan[0] };
    assert.ok(a.perintahAntrean(id, 'hapus'));
    return hasil;
  };
  const baik = await jalan('Titian Bambu');
  assert.equal(baik.adegan.tempat.nama, 'Titian Bambu');
  assert.equal(baik.jeda.kode, 'kunci'); // berhenti di langkah suara, sesudah latarnya jadi
  assert.equal(baik.minta, 1);
  cara = 'rusak';
  const rusak = await jalan('Planet Zog');
  assert.match(rusak.catatan, /AI gagal merancang latarnya/);
  assert.equal(rusak.adegan.tempat, undefined);
  cara = 'putus'; const lalu = diminta;
  const putus = await jalan('Dermaga Lama');
  assert.ok(diminta > lalu);
  assert.equal(putus.jeda.kode, 'jaringan');
  assert.equal(putus.adegan.tempat, undefined);
});
