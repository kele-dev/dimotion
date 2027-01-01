import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-ruang-'));
const hasil = path.join(dir, 'hasil');
const rumah = path.join(dir, 'rumah');
fs.mkdirSync(hasil, { recursive: true });
fs.mkdirSync(rumah, { recursive: true });
process.env.DIMOTION_RUMAH = rumah;
process.env.DIMOTION_HASIL = hasil;
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('folder proyek: CRUD, slug aman, rename memindah folder hasil, hapus menjaga MP4', async () => {

  const R = await import('../dimotion/ruang.mjs');
  assert.equal(R.ruangAktif(), 'umum');
  assert.equal(R.dataRuang('umum'), rumah);
  assert.equal(R.hasilRuang('umum'), hasil);

  // Nama reserved Windows & hasil diberi akhiran aman
  const rCon = R.buatRuang('CON');
  assert.match(rCon.dibuat.folder, /^con-proyek$/);
  assert.ok(fs.existsSync(path.join(hasil, rCon.dibuat.folder)));

  const rDrama = R.buatRuang('Drama RT!!');
  assert.equal(rDrama.dibuat.folder, 'drama-rt');
  assert.equal(R.ruangAktif(), rDrama.dibuat.id);
  assert.throws(() => R.buatRuang('drama rt!!'), /sudah ada/);
  const rUnik = R.buatRuang('Drama RT');
  assert.equal(rUnik.dibuat.folder, 'drama-rt-2');

  // Tulis file MP4 dummy lalu rename
  const mp4Lama = path.join(hasil, 'drama-rt', 'ep-1.mp4');
  fs.writeFileSync(mp4Lama, 'mp4-data');
  const rUbah = R.ubahRuang(rDrama.dibuat.id, 'Sketsa Warga', false);
  const metaUbah = rUbah.daftar.find(x => x.id === rDrama.dibuat.id);
  assert.equal(metaUbah.folder, 'sketsa-warga');
  assert.ok(fs.existsSync(path.join(hasil, 'sketsa-warga', 'ep-1.mp4')));

  // Tidak boleh ubah/hapus saat sibuk atau folder Umum
  assert.throws(() => R.ubahRuang(rDrama.dibuat.id, 'Lain', true), /Tunggu/);
  assert.throws(() => R.hapusRuang(rDrama.dibuat.id, true), /Tunggu/);
  assert.throws(() => R.hapusRuang('umum', false), /tidak bisa dihapus/);
  assert.throws(() => R.ubahRuang('umum', 'Baru', false), /tidak bisa diubah/);

  // Hapus folder aktif membersihkan metadata, kembali ke Umum, dan TIDAK menghapus MP4 di disk
  R.pilihRuang(rDrama.dibuat.id);
  R.hapusRuang(rDrama.dibuat.id, false);
  assert.equal(R.ruangAktif(), 'umum');
  assert.ok(!fs.existsSync(path.join(rumah, 'ruang', rDrama.dibuat.id)));
  assert.ok(fs.existsSync(path.join(hasil, 'sketsa-warga', 'ep-1.mp4')));

  // Tolak ID & slug tidak valid
  assert.equal(R.cariRuang('../etc'), null);
  assert.equal(R.cariRuangDariSlug('../etc'), null);
  assert.equal(R.bacaProyek('umum', '../x'), null);
  assert.throws(() => R.hapusProyek('umum', 'bad'), /tidak sah/);
});

test('proyek, antrean, buku cerita, pemain, dan namaBerkas terpisah antar folder', async () => {

  const R = await import('../dimotion/ruang.mjs');
  const F = await import('../dimotion/film.mjs');
  const P = await import('../dimotion/produksi.mjs');
  const J = await import('../dimotion/jadwal.mjs');
  const hasilAktif = F.HASIL;

  const idA = R.buatRuang('Seri Warung').dibuat.id;
  const idB = R.buatRuang('Tips Tech').dibuat.id;

  // Proyek tersimpan terpisah per folder
  const pA = Object.assign(S.proyekBaru('Bu Wati: Kopi habis.\nAni: Beli lagi.'), { judul: 'Kopi Habis', irama: 3, bentuk: 'cerita', seri: 'Warung', episode: 1 });
  const pB = Object.assign(S.proyekBaru('Narator: Tips cepat hari ini.'), { judul: 'Tips Cepat', irama: 3, bentuk: 'cerita', seri: 'Tech', episode: 1 });
  const sA = R.simpanProyek(idA, '', pA);
  const sB = R.simpanProyek(idB, '', pB);
  assert.equal(R.daftarProyek(idA).length, 1);
  assert.equal(R.daftarProyek(idB).length, 1);
  assert.equal(R.bacaProyek(idA, sB.id), null);
  assert.equal(R.bacaProyek(idB, sA.id), null);

  // Buku cerita & pemain terpisah
  P.catatKeBuku(pA, sA.id, idA);
  P.catatKeBuku(pB, sB.id, idB);
  assert.ok(P.bacaBuku(idA).seri.warung);
  assert.equal(P.bacaBuku(idA).seri.tech, undefined);
  assert.ok(P.bacaBuku(idB).seri.tech);
  assert.equal(P.bacaBuku(idB).seri.warung, undefined);

  // namaBebas di dua folder berbeda boleh memakai nama sama
  assert.equal(F.namaBebas('Episode 1', R.hasilRuang(idA)), 'episode-1.mp4');
  assert.equal(F.namaBebas('Episode 1', R.hasilRuang(idB)), 'episode-1.mp4');

  // Hook & jadwal terpisah
  F.catatHook(['2026-12-31', 'A', 'Sindiran', ''], 'sindiran', R.hasilRuang(idA), R.dataRuang(idA));
  F.catatHook(['2026-12-31', 'B', 'Fakta', ''], 'fakta', R.hasilRuang(idB), R.dataRuang(idB));
  assert.deepEqual(F.hookTerakhir(R.dataRuang(idA)), ['sindiran']);
  assert.deepEqual(F.hookTerakhir(R.dataRuang(idB)), ['fakta']);
  assert.ok(fs.existsSync(path.join(hasilAktif, 'seri-warung', '_log.md')));
  assert.ok(fs.existsSync(path.join(hasilAktif, 'tips-tech', '_log.md')));

  J.ubahJadwal({ jam: '08:30', banyak: 2 }, new Date('2026-12-31T06:00:00'), idA);
  J.ubahJadwal({ jam: '19:00', banyak: 1 }, new Date('2026-12-31T06:00:00'), idB);
  assert.equal(J.isiJadwal(new Date('2026-12-31T06:00:00'), idA).jam, '08:30');
  assert.equal(J.isiJadwal(new Date('2026-12-31T06:00:00'), idB).jam, '19:00');

  // Antrean & tinjau terpisah
  const [jA] = P.tambahAntrean({ daftar: [{ proyek: pA }] }, idA);
  const [jB] = P.tambahAntrean({ daftar: [{ proyek: pB }] }, idB);
  assert.deepEqual(P.isiAntrean(idA).daftar.map(x => x.id), [jA]);
  assert.deepEqual(P.isiAntrean(idB).daftar.map(x => x.id), [jB]);
  assert.equal(P.isiAntrean('umum').daftar.length, 0);
  assert.equal(P.isiAntrean(idA).tempat, path.join(hasilAktif, 'seri-warung'));
  assert.equal(P.isiAntrean(idB).tempat, path.join(hasilAktif, 'tips-tech'));

  P.tinjauVideo('episode-1.mp4', { keadaan: 'setuju' }, idA);
  assert.equal(P.bacaTinjau(idA)['episode-1.mp4'].keadaan, 'setuju');
  assert.equal(P.bacaTinjau(idB)['episode-1.mp4'], undefined);

  // Bersihkan in-memory job sebelum exit agar tidak mengganggu worker
  P.perintahAntrean(jA, 'henti', false, idA);
  P.perintahAntrean(jB, 'henti', false, idB);
  P.bersihkanAntreanRuang(idA);
  P.bersihkanAntreanRuang(idB);
  assert.equal(P.isiAntrean(idA).daftar.length, 0);
  assert.equal(P.isiAntrean(idB).daftar.length, 0);
  assert.ok(fs.existsSync(path.join(rumah, 'ruang', idA, 'antrean')));
});
