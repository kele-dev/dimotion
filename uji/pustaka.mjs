import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pakaiAlat } from '../dimotion/berkas.mjs';
import { keWav } from '../dimotion/suara-api.mjs';
import { simpanLagu, daftarLagu, infoLagu, berkasLagu, bacaLagu } from '../dimotion/pustaka.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-lagu-'));
process.env.DIMOTION_RUMAH = dir;
after(() => fs.rmSync(dir, { recursive: true, force: true }));
pakaiAlat();
const wav = detik => keWav(Buffer.alloc(8000 * 2 * detik, 12), 8000);

test('WAV mono 8 kHz menjadi PCM stereo 44,1 kHz; unggahan kembar serentak hanya disimpan sekali', async () => {
  assert.deepEqual(daftarLagu(), []);
  const b = wav(0.5), id = crypto.createHash('sha256').update(b).digest('hex');
  const [satu, dua] = await Promise.all([simpanLagu(b, '../../satu.wav'), simpanLagu(b, 'C:\\musik\\dua.wav')]);
  assert.deepEqual(satu, dua);
  assert.match(satu.nama, /^(satu|dua)\.wav$/);
  assert.deepEqual(satu, { id, nama: satu.nama, detik: 0.5, skor: [] });
  assert.deepEqual(await simpanLagu(b, 'lain'), satu);
  assert.deepEqual(daftarLagu(), [satu]);
  const f = berkasLagu(id), pcm = bacaLagu(id);
  assert.ok(path.isAbsolute(f) && f.startsWith(dir + path.sep));
  assert.ok(pcm instanceof Int16Array);
  assert.equal(pcm.length, 44100);
  assert.notEqual(pcm[200], 0);
  assert.equal(pcm[200], pcm[201]);
  assert.equal(fs.readFileSync(f).readInt16LE(400), pcm[200]);
});

test('MP3 dengan ID permintaan dan skor dapat dipakai ulang; pustaka diurutkan dari terbaru', async () => {
  const mp3 = execFileSync('ffmpeg', ['-v', 'error', '-f', 'wav', '-i', 'pipe:0', '-f', 'mp3', 'pipe:1'], { input: wav(1), windowsHide: true });
  const id = 'b'.repeat(64), skor = [{ tegang: 3, efek: 'petir' }], lama = daftarLagu();
  const lagu = await simpanLagu(mp3, 'Hujan\nmalam', skor, id);
  assert.ok(lagu.detik >= 1 && lagu.detik < 1.3);
  assert.deepEqual(infoLagu(id), { id, nama: 'Hujan malam', skor, detik: lagu.detik });
  assert.deepEqual(await simpanLagu(wav(2), 'baru', [], id), lagu);
  assert.deepEqual(daftarLagu(), [lagu, ...lama]);
});

test('ID tidak boleh menjadi jalur berkas; lagu hilang dibedakan dari proyek tanpa lagu', async () => {
  assert.equal(bacaLagu(), undefined);
  for (const id of ['../kunci.json', 'A'.repeat(64), 'a'.repeat(63), ['a'.repeat(64)]]) {
    assert.equal(berkasLagu(id), null);
    assert.equal(infoLagu(id), null);
    await assert.rejects(simpanLagu(wav(1), 'Uji', [], id), /ID lagu/);
  }
  const id = 'c'.repeat(64);
  assert.equal(infoLagu(id), null);
  assert.throws(() => bacaLagu(id), /tidak ditemukan/);
  await assert.rejects(simpanLagu(wav(1), 'Uji', [{ tegang: 4, efek: 'lain' }]), /Keterangan/);
});

test('berkas salah, rusak, terlalu besar atau di luar durasi tidak masuk pustaka', async () => {
  const lama = daftarLagu();
  for (const b of [Buffer.from('#EXTM3U\nfile:///lagu.wav'), Buffer.from('ID3 bukan musik'), wav(1).subarray(0, -500)]) {
    await assert.rejects(simpanLagu(b, 'palsu.mp3'), /MP3 atau WAV/);
  }
  await assert.rejects(simpanLagu(Buffer.alloc(40 * 1024 * 1024 + 1), 'besar.wav'), /40 MiB/);
  for (const detik of [0.49, 302]) await assert.rejects(simpanLagu(wav(detik), 'durasi.wav'), /300 detik/);
  assert.deepEqual(daftarLagu(), lama);
});
