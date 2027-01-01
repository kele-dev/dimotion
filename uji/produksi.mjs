import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sini = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-produksi-'));
const RUMAH = path.join(dir, 'rumah');
const HASIL = path.join(dir, 'hasil');
fs.mkdirSync(RUMAH, { recursive: true });
fs.mkdirSync(HASIL, { recursive: true });
process.env.DIMOTION_RUMAH = RUMAH;
process.env.DIMOTION_HASIL = HASIL;
delete process.env.GEMINI_API_KEY;
delete process.env.ELEVENLABS_API_KEY;
delete process.env.DIMOTION_TUNGGU;

const URL_MODUL = pathToFileURL(path.dirname(sini) + '/dimotion/produksi.mjs').href;
let nomorModul = 0;
const impor = () => import(URL_MODUL + '?uji=' + (++nomorModul));

const F = await import('../dimotion/film.mjs');
const R = await import('../dimotion/ruang.mjs');
const S = F.muatMesin();
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
// Antrean yang tertinggal dari uji yang gagal tidak boleh ikut dimuat uji berikutnya.
afterEach(() => {
  fs.rmSync(path.join(RUMAH, 'antrean'), { recursive: true, force: true });
  try { for (const e of fs.readdirSync(path.join(RUMAH, 'ruang'))) fs.rmSync(path.join(RUMAH, 'ruang', e, 'antrean'), { recursive: true, force: true }); } catch { }
});

let nomorRuang = 0;
const ruangBaru = () => R.buatRuang('Uji Produksi ' + (++nomorRuang)).dibuat.id;
const antreanDir = r => path.join(R.dataRuang(r), 'antrean');
const kunciFile = path.join(RUMAH, 'kunci.json');
const layananFile = path.join(RUMAH, 'suara.json');
const aturKunci = (k = null, layanan = null) => {
  fs.rmSync(kunciFile, { force: true });
  fs.rmSync(layananFile, { force: true });
  if (k) fs.writeFileSync(kunciFile, JSON.stringify(k));
  if (layanan) fs.writeFileSync(layananFile, JSON.stringify(layanan));
};
const KUNCI = { gemini: 'kunci-uji-palsu-1234567890' };
const KUNCI_11 = { gemini: 'kunci-uji-palsu-1234567890', eleven: 'kunci-uji-palsu-eleven-12345' };

const tidur = ms => new Promise(r => setTimeout(r, ms));
const tunggu = async (cek, ms = 3000) => {
  const batas = Date.now() + ms;
  for (;;) {
    const h = cek();
    if (h) return h;
    if (Date.now() > batas) throw new Error('Menunggu keadaan antrean terlalu lama.');
    await tidur(5);
  }
};
const logNaskah = () => {
  try { return fs.readFileSync(path.join(RUMAH, 'catatan.log'), 'utf8').split(/\r?\n/).filter(x => x.includes('antrean naskah')).length; } catch { return 0; }
};
const bacaJob = (r, id) => JSON.parse(fs.readFileSync(path.join(antreanDir(r), id + '.json'), 'utf8'));

// Ganti langkah luar (ffmpeg, jaringan, suara) dengan tiruan; produksi memakai aslinya di luar uji.
const pasangAlat = (P, rek = {}) => {
  const asli = { ...P.alat };
  const tmp = fs.mkdtempSync(path.join(dir, 'alat-'));
  Object.assign(P.alat, {
    status: () => ({ siap: true }),
    siapkanFolder: () => ({ d: fs.mkdtempSync(path.join(tmp, 'f-')), al: { dur: 5 }, S }),
    campur: async (p, suara, keluar) => { fs.mkdirSync(path.dirname(keluar), { recursive: true }); fs.writeFileSync(keluar, 'wav'); return {}; },
    render: (d, keluar, mutu, maju) => { const n = (rek.render = (rek.render || 0) + 1); fs.writeFileSync(keluar, 'mp4-' + n); (rek.renderKe = rek.renderKe || []).push(keluar); maju && maju(1); return { janji: Promise.resolve() }; },
    cekVideo: async () => '',
    lengkapi: async () => { rek.lengkapi = (rek.lengkapi || 0) + 1; if (rek.gagalLengkapi) throw new Error(rek.gagalLengkapi); return { sampul: '', caption: 'uji' }; },
    buatSuara: async o => { (rek.suara = rek.suara || []).push(o.baris.length); if (rek.layanan) rek.layanan.push(...o.baris.map(b => b.minta.layanan)); return rek.buatSuara ? rek.buatSuara(o) : { jadi: {}, permintaan: 0, huruf: 0 }; },
    berkasSuara: n => path.join(tmp, n),
    aturCerita: async () => { rek.atur = (rek.atur || 0) + 1; return { jawaban: {}, permintaan: 1 }; },
    isiEleven: async () => { rek.eleven = (rek.eleven || 0) + 1; return { suara: [{ id: 'abcdefghij', nama: 'Vokal', jenis: 'P', usia: 'young', bahasa: 'id', milik: true, guna: '' }] }; },
    tanyaNilai: async () => ({}),
    periksaSuara: async () => ({ ulang: 0, dengar: false, lewat: '' }),
    periksaGambar: async () => ({ ubah: 0, lewat: '' }),
  });
  return asli;
};
const jadiUntuk = baris => Object.fromEntries(baris.map(b => [b.id, 'a'.repeat(40) + '.wav']));

test('tambahAntrean menyimpan job atomik; antrean dijeda tidak memulai job; mulaiAntrean memuat ulang setelah restart', async () => {
  aturKunci();
  const P = await impor();
  const asli = { ...P.alat };
  let status = 0;
  P.alat.status = () => { status++; return { siap: false }; };

  P.perintahAntrean('semua', 'jeda', false);
  const [id] = P.tambahAntrean({ daftar: [{ naskah: 'Ani: Halo semua.\nBudi: Halo juga.', pakaiAi: false }], teliti: false, mutu: 'draft' });
  assert.match(id, /^[0-9a-f]{12}$/);

  const folder = antreanDir('umum');
  const isiFolder = fs.readdirSync(folder);
  assert.ok(isiFolder.includes(id + '.json'));
  assert.ok(!isiFolder.some(f => f.endsWith('.baru')), 'tidak ada berkas .baru tersisa');
  const job = JSON.parse(fs.readFileSync(path.join(folder, id + '.json'), 'utf8'));
  assert.equal(job.id, id);
  assert.equal(job.keadaan, 'menunggu');
  assert.equal(job.langkah, '');
  assert.equal(job.data.pakaiAi, false);

  // Antrean dijeda: job tidak mulai walau mesin sudah siap.
  await tidur(40);
  assert.equal(status, 0);
  assert.equal(P.sedangKerja(), false);
  const ring = P.isiAntrean('umum');
  assert.equal(ring.jeda.kode, 'tangan');
  assert.equal(ring.daftar.find(x => x.id === id).keadaan, 'menunggu');
  assert.equal(ring.daftar.find(x => x.id === id).langkah, '');
  assert.ok(!fs.existsSync(path.join(RUMAH, 'catatan.log')));

  // Job yang tersimpan saat masih 'jalan' (crash) dipulihkan oleh proses baru.
  fs.writeFileSync(path.join(folder, id + '.json'), JSON.stringify({ ...job, keadaan: 'jalan' }));
  const kode = `const P = await import(${JSON.stringify(URL_MODUL)}); P.mulaiAntrean(); const a = P.isiAntrean(); const j = a.daftar.find(x => x.id === ${JSON.stringify(id)}); console.log(JSON.stringify({ id: j && j.id, keadaan: j && j.keadaan, jeda: a.jeda && a.jeda.kode }));`;
  const keluaran = execFileSync(process.execPath, ['--input-type=module', '-e', kode], { encoding: 'utf8', env: { ...process.env }, timeout: 30000 });
  const muat = JSON.parse(keluaran.trim().split(/\r?\n/).pop());
  assert.deepEqual(muat, { id, keadaan: 'menunggu', jeda: 'tangan' });

  P.perintahAntrean(id, 'henti', false, 'umum');
  P.perintahAntrean('semua', 'lanjut', false);
  assert.equal(P.isiAntrean('umum').jeda, null);
  P.perintahAntrean(id, 'hapus', false, 'umum');
  assert.ok(!fs.existsSync(path.join(folder, id + '.json')));
  Object.assign(P.alat, asli);
});

test('melanjutkan job yang naskahnya sudah selesai tidak memanggil AI lagi', async () => {
  aturKunci();
  const r = ruangBaru();
  const p0 = S.bersih(S.proyekBaru(''));
  const id = 'a1b2c3d4e5f6';
  const job = {
    id, ruang: r, urut: 1, dibuat: new Date().toISOString(), keadaan: 'menunggu', langkah: 'latar', maju: 0,
    mutu: 'draft', mainan: true, teliti: false, jadwal: '', dasar: {}, cek: [], jenis: 'topik',
    data: { ide: 'uji', bentuk: 'cerita', panjang: 'd50', nada: '', ajakan: 'tanpa', akhir: 'bersambung' },
    proyek: p0, judul: p0.judul, minta: 1, huruf: 0,
  };
  fs.mkdirSync(antreanDir(r), { recursive: true });
  fs.writeFileSync(path.join(antreanDir(r), id + '.json'), JSON.stringify(job));

  const P = await impor();
  const rek = {};
  const asli = pasangAlat(P, rek);
  P.mulaiAntrean();
  const selesai = await tunggu(() => P.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'selesai'));
  assert.equal(rek.atur || 0, 0, 'langkah naskah yang sudah tersimpan tidak diulang');
  assert.equal(rek.render, 1);
  assert.equal(selesai.minta, 1, 'penghitung permintaan terbawa dari berkas job');
  assert.equal(selesai.hasil.ada, true);
  assert.ok(fs.existsSync(path.join(R.hasilRuang(r), selesai.hasil.nama)));
  P.perintahAntrean('semua', 'bersihkan', false, r);
  Object.assign(P.alat, asli);
});

test('lanjut setelah gagal di sampul: video yang sudah jadi tidak dirender ulang, penghitung tetap konsisten', async () => {
  aturKunci(KUNCI);
  const r = ruangBaru();
  const p0 = S.bersih(S.proyekBaru(''));
  const P1 = await impor();
  const rek1 = { gagalLengkapi: 'sampul meledak', buatSuara: o => { const jadi = jadiUntuk(o.baris); o.kabari && o.kabari({ jadi, permintaan: 2, huruf: 0 }); return { jadi, permintaan: 2, huruf: 0 }; } };
  const asli1 = pasangAlat(P1, rek1);
  const [id] = P1.tambahAntrean({ daftar: [{ proyek: p0 }], teliti: false, mutu: 'draft' }, r);

  const gagal = await tunggu(() => P1.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'gagal'));
  assert.equal(gagal.langkah, 'sampul');
  assert.equal(gagal.hasil.ada, true);
  assert.equal(gagal.minta, 2);
  assert.equal(gagal.huruf, 0);
  assert.equal(gagal.jadi, 15);
  assert.equal(gagal.jumlah, 15);
  const hasilNama = gagal.hasil.nama;
  const berkasHasil = path.join(R.hasilRuang(r), hasilNama);
  const isiAwal = fs.readFileSync(berkasHasil, 'utf8');
  assert.equal(isiAwal, 'mp4-1');
  const tersimpan = bacaJob(r, id);
  assert.equal(tersimpan.keadaan, 'gagal');
  assert.deepEqual([tersimpan.minta, tersimpan.huruf || 0, tersimpan.jadi, tersimpan.jumlah], [2, 0, 15, 15]);

  // Restart: modul baru memuat job dari berkas. buatSuara tiruan meniru cache: suara yang sudah ada = 0 permintaan.
  const P2 = await impor();
  const rek2 = { buatSuara: o => { const jadi = jadiUntuk(o.baris); o.kabari && o.kabari({ jadi, permintaan: 0, huruf: 0 }); return { jadi, permintaan: 0, huruf: 0 }; } };
  const asli2 = pasangAlat(P2, rek2);
  P2.mulaiAntrean();
  assert.equal(P2.isiAntrean(r).daftar.find(x => x.id === id).keadaan, 'gagal');
  P2.perintahAntrean(id, 'lanjut', false, r);
  const selesai = await tunggu(() => P2.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'selesai'));

  assert.equal(rek2.render || 0, 0, 'video yang sudah tersimpan tidak dirender ulang');
  assert.equal(rek2.lengkapi, 1);
  assert.deepEqual(rek2.suara, [15]);
  assert.equal(selesai.hasil.nama, hasilNama);
  assert.equal(selesai.hasil.ada, true);
  assert.deepEqual([selesai.minta, selesai.huruf, selesai.jadi, selesai.jumlah], [2, 0, 15, 15]);
  const akhir = bacaJob(r, id);
  assert.equal(akhir.keadaan, 'selesai');
  assert.deepEqual([akhir.minta, akhir.huruf || 0, akhir.jadi, akhir.jumlah], [2, 0, 15, 15]);
  assert.equal(fs.readFileSync(berkasHasil, 'utf8'), isiAwal);

  P2.perintahAntrean('semua', 'bersihkan', false, r);
  Object.assign(P1.alat, asli1);
  Object.assign(P2.alat, asli2);
});

test('biaya huruf ElevenLabs tidak bertambah saat job dilanjutkan dari cache', async () => {
  aturKunci(KUNCI_11, { layanan: 'eleven', model: 'eleven_v4' });
  const r = ruangBaru();
  const p0 = S.bersih(S.proyekBaru(''));
  const P1 = await impor();
  const rek1 = { gagalLengkapi: 'sampul meledak', layanan: [], buatSuara: o => { const jadi = jadiUntuk(o.baris); o.kabari && o.kabari({ jadi, permintaan: 1, huruf: 240 }); return { jadi, permintaan: 1, huruf: 240 }; } };
  const asli1 = pasangAlat(P1, rek1);
  const [id] = P1.tambahAntrean({ daftar: [{ proyek: p0 }], teliti: false, mutu: 'draft' }, r);
  const gagal = await tunggu(() => P1.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'gagal'));
  assert.equal(gagal.langkah, 'sampul');
  assert.deepEqual([gagal.minta, gagal.huruf, gagal.jadi, gagal.jumlah], [0, 240, 15, 15]);
  assert.ok(rek1.layanan.length === 15 && rek1.layanan.every(x => x === 'eleven'));

  const P2 = await impor();
  const rek2 = { buatSuara: o => { const jadi = jadiUntuk(o.baris); o.kabari && o.kabari({ jadi, permintaan: 0, huruf: 0 }); return { jadi, permintaan: 0, huruf: 0 }; } };
  const asli2 = pasangAlat(P2, rek2);
  P2.mulaiAntrean();
  P2.perintahAntrean(id, 'lanjut', false, r);
  const selesai = await tunggu(() => P2.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'selesai'));
  assert.equal(rek2.render || 0, 0);
  assert.ok(rek2.eleven >= 1);
  assert.deepEqual([selesai.minta, selesai.huruf, selesai.jadi, selesai.jumlah], [0, 240, 15, 15]);
  const akhir = bacaJob(r, id);
  assert.deepEqual([akhir.minta, akhir.huruf, akhir.jadi, akhir.jumlah], [0, 240, 15, 15]);

  P2.perintahAntrean('semua', 'bersihkan', false, r);
  Object.assign(P1.alat, asli1);
  Object.assign(P2.alat, asli2);
});

test('video ulang (dari) tertaut ke aslinya dan video asli tidak dirender ulang', async () => {
  aturKunci(KUNCI);
  const r = ruangBaru();
  const p0 = S.bersih(S.proyekBaru(''));
  const P = await impor();
  const rek = { buatSuara: o => { const jadi = jadiUntuk(o.baris); o.kabari && o.kabari({ jadi, permintaan: 1, huruf: 0 }); return { jadi, permintaan: 1, huruf: 0 }; } };
  const asli = pasangAlat(P, rek);
  const [id] = P.tambahAntrean({ daftar: [{ proyek: p0 }], teliti: false, mutu: 'draft' }, r);
  const asliJob = await tunggu(() => P.isiAntrean(r).daftar.find(x => x.id === id && x.keadaan === 'selesai'));
  const namaAsli = asliJob.hasil.nama;
  const berkasAsli = path.join(R.hasilRuang(r), namaAsli);
  const isiAsli = fs.readFileSync(berkasAsli, 'utf8');
  assert.equal(isiAsli, 'mp4-1');
  assert.equal(rek.render, 1);

  const revId = P.ulangVideo(id, { bagian: 'suara' });
  assert.match(revId, /^[0-9a-f]{12}$/);
  assert.notEqual(revId, id);
  const rev = await tunggu(() => P.isiAntrean(r).daftar.find(x => x.id === revId && x.keadaan === 'selesai'));
  assert.equal(rev.dari, id);
  assert.equal(rev.ulangKe, 1);
  assert.ok(rev.hasil && rev.hasil.nama !== namaAsli && rev.hasil.ada);
  assert.ok(fs.existsSync(path.join(R.hasilRuang(r), rev.hasil.nama)));
  assert.ok(P.proyekAntrean(revId), 'proyek disalin ke job ulang, naskah tidak ditulis ulang');

  const asliAkhir = P.isiAntrean(r).daftar.find(x => x.id === id);
  assert.equal(asliAkhir.keadaan, 'selesai');
  assert.equal(asliAkhir.selesai, asliJob.selesai);
  assert.equal(asliAkhir.hasil.nama, namaAsli);
  assert.equal(asliAkhir.hasil.ada, true);
  assert.equal(fs.readFileSync(berkasAsli, 'utf8'), isiAsli);
  assert.equal(rek.render, 2, 'hanya video asli dan video ulang yang dirender');
  assert.notEqual(rek.renderKe[0], rek.renderKe[1]);
  assert.equal(rek.atur || 0, 0);
  assert.equal(P.bacaTinjau(r)[namaAsli].keadaan, 'ulang');

  P.perintahAntrean('semua', 'bersihkan', false, r);
  Object.assign(P.alat, asli);
});

test('kunci belum terpasang menjeda antrean dengan kode kunci dan tidak memutar ulang', async () => {
  aturKunci();
  const r = ruangBaru();
  const P = await impor();
  const asli = { ...P.alat };
  P.alat.status = () => ({ siap: true });
  const fetchAsli = globalThis.fetch;
  let panggil = 0;
  globalThis.fetch = async () => { panggil++; throw new Error('jaringan tidak boleh dipanggil'); };
  try {
    const sebelum = logNaskah();
    const [id] = P.tambahAntrean({ daftar: [{ ide: 'Kucing mencuri ikan goreng di dapur' }], teliti: false, mutu: 'draft' }, r);
    const a = await tunggu(() => { const x = P.isiAntrean(r); return x.jeda ? x : null; });
    assert.equal(a.jeda.kode, 'kunci');
    assert.equal(a.jeda.id, id);
    assert.equal(a.jeda.sampai, '');
    const j = a.daftar.find(x => x.id === id);
    assert.equal(j.keadaan, 'menunggu');
    assert.equal(j.langkah, 'naskah');
    assert.equal(j.salah, null);
    assert.equal(panggil, 0, 'tanpa kunci tidak ada panggilan jaringan');
    await tidur(40);
    const b = P.isiAntrean(r);
    assert.equal(b.jeda.kode, 'kunci');
    assert.equal(b.daftar.find(x => x.id === id).keadaan, 'menunggu');
    assert.equal(logNaskah(), sebelum + 1, 'job tidak dicoba berulang kali');

    P.perintahAntrean(id, 'henti', false, r);
    assert.equal(P.isiAntrean(r).jeda, null);
  } finally {
    globalThis.fetch = fetchAsli;
  }
  Object.assign(P.alat, asli);
});

test('jatah Gemini habis menjeda antrean dengan kode jatah sampai jatah diisi lagi', async () => {
  aturKunci(KUNCI);
  const r = ruangBaru();
  const P = await impor();
  const asli = { ...P.alat };
  P.alat.status = () => ({ siap: true });
  const fetchAsli = globalThis.fetch;
  let panggil = 0;
  globalThis.fetch = async () => {
    panggil++;
    return new Response(JSON.stringify({ error: { message: 'Kuota habis per day untuk kunci ini', code: 429 } }), { status: 429, headers: { 'content-type': 'application/json' } });
  };
  try {
    const sebelum = logNaskah();
    const [id] = P.tambahAntrean({ daftar: [{ ide: 'Kucing mencuri ikan goreng di dapur' }], teliti: false, mutu: 'draft' }, r);
    const a = await tunggu(() => { const x = P.isiAntrean(r); return x.jeda ? x : null; });
    assert.equal(a.jeda.kode, 'jatah');
    assert.equal(a.jeda.id, id);
    assert.equal(a.jeda.layanan, 'gemini');
    assert.equal(a.jeda.suara, false);
    assert.ok(new Date(a.jeda.sampai) > new Date(), 'jeda berakhir saat jatah harian diisi lagi');
    const j = a.daftar.find(x => x.id === id);
    assert.equal(j.keadaan, 'menunggu');
    assert.equal(j.langkah, 'naskah');
    assert.equal(j.salah, null);
    assert.ok(panggil >= 1 && panggil <= 2, 'permintaan dibatasi, tidak berputar');
    const jumlahPanggil = panggil;
    await tidur(40);
    const b = P.isiAntrean(r);
    assert.equal(panggil, jumlahPanggil, 'tidak ada percobaan ulang saat dijeda');
    assert.equal(b.jeda.kode, 'jatah');
    assert.equal(b.daftar.find(x => x.id === id).keadaan, 'menunggu');
    assert.equal(logNaskah(), sebelum + 1);

    P.perintahAntrean(id, 'henti', false, r);
    assert.equal(P.isiAntrean(r).jeda, null);
  } finally {
    globalThis.fetch = fetchAsli;
  }
  Object.assign(P.alat, asli);
});
