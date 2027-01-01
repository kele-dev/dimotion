import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-periksa-'));
process.env.DIMOTION_RUMAH = dir;
process.env.GEMINI_API_KEY = 'kunci-gemini-uji-12345';
process.env.ELEVENLABS_API_KEY = 'kunci-eleven-uji-12345';
const P = await import('../dimotion/periksa.mjs');

test('samarkan membuang kunci, pola token, folder rumah, dan nama akun', () => {
  const asli = `kunci ${process.env.GEMINI_API_KEY} dan ${process.env.ELEVENLABS_API_KEY}, token AIzaSyABCDEFGHIJKL, di ${os.homedir()} untuk ${os.userInfo().username}`;
  const t = P.samarkan(asli);
  assert.ok(!t.includes('kunci-gemini-uji'));
  assert.ok(!t.includes('kunci-eleven-uji'));
  assert.ok(!t.includes('AIzaSyABCDEFGHIJKL'));
  assert.ok(!t.includes(os.homedir()));
  assert.ok(t.includes('[kunci]'));
  assert.ok(t.includes('~'));
  let u = ''; try { u = os.userInfo().username; } catch { }
  if (u && u.length > 2 && u !== 'root') assert.ok(!t.includes(u));
  assert.equal(P.samarkan(null), '');
});

test('catatSalah menulis catatan di folder rumah', () => {
  P.catatSalah('uji', 'pesan gagal satu');
  const f = path.join(dir, 'catatan.log');
  assert.ok(fs.existsSync(f));
  assert.match(fs.readFileSync(f, 'utf8'), /uji: pesan gagal satu/);
});

test('laporanCepat memuat versi, status, dan tidak membocorkan kunci', () => {
  const t = P.laporanCepat({ VERSI: '0.1.9', LAYANAN_SUARA: { gemini: 'Gemini' } }, { keadaan: 'gagal', langkah: 'suara', minta: 2, jadi: 1, jumlah: 4 }, { kunci: true, kunciEleven: false, layanan: 'gemini' });
  assert.match(t, /Laporan dimotion 0\.1\.9/);
  assert.match(t, /Video: gagal di langkah suara, 2 permintaan, 1 dari 4/);
  assert.match(t, /kunci Gemini terpasang/);
  assert.ok(!t.includes(process.env.GEMINI_API_KEY));
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
