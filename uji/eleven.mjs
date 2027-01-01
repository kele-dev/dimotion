import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-eleven-'));
process.env.DIMOTION_RUMAH = dir;
process.env.ELEVENLABS_API_KEY = 'kunci-uji-eleven';
delete process.env.GEMINI_API_KEY;

let mode = 'ok', hit = 0;
const server = http.createServer((q, r) => {
  hit++;
  const kirim = (k, b, h) => { r.writeHead(k, Object.assign({ 'content-type': 'application/json' }, h || {})); r.end(JSON.stringify(b)); };
  if (mode === '401') return kirim(401, { detail: { message: 'invalid api key' } });
  if (mode === '429') return kirim(429, { detail: { message: 'too many' } }, { 'retry-after': '7' });
  if (mode === '402') return kirim(402, { detail: { message: 'subscription required' } });
  if (mode === '404') return kirim(404, { detail: { message: 'voice_not_found' } });
  if (mode === 'quota') return kirim(400, { detail: { message: 'quota_exceeded' } });
  if (mode === 'izin') return kirim(403, { detail: { message: 'permission denied' } });
  if (mode === 'server') return kirim(500, { detail: { message: 'boom' } });
  if (q.url.startsWith('/v1/user/subscription')) return kirim(200, { tier: mode === 'gratis' || mode === 'kosong' ? 'free' : 'creator', character_limit: mode === 'sedikit' ? 1000 : 100000, character_count: mode === 'sedikit' ? 990 : 25000, next_character_count_reset_unix: 1800000000 });
  if (q.url.startsWith('/v2/voices')) return kirim(200, { voices: mode === 'kosong' ? [] : [{ voice_id: 'abcdefghij1234567890', name: 'Suara A', gender: 'female', labels: { language: 'id' }, category: 'cloned', is_legacy: false }], has_more: false });
  if (q.url.startsWith('/v1/shared-voices')) return kirim(200, { voices: [] });
  return kirim(404, {});
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
process.env.DIMOTION_ELEVEN = 'http://127.0.0.1:' + server.address().port;
const E = await import('../dimotion/eleven.mjs');

test('langganan membaca paket dan sisa jatah', async () => {
  mode = 'ok';
  const l = await E.langganan('k');
  assert.equal(l.paket, 'creator');
  assert.equal(l.gratis, false);
  assert.equal(l.batas, 100000);
  assert.equal(l.sisa, 75000);
  assert.match(l.isi, /^\d{4}-\d{2}-\d{2}T/);
});

test('kesalahan ElevenLabs dikelompokkan ke kode yang bisa ditangani', async () => {
  for (const [m, kode] of [['401', 'kunci'], ['429', 'cepat'], ['402', 'paket'], ['404', 'suara-hilang'], ['quota', 'jatah'], ['izin', 'izin-eleven'], ['server', 'server']]) {
    mode = m;
    await assert.rejects(() => E.langganan('k'), e => e.kode === kode && e.layanan === 'eleven', m);
  }
  mode = '429';
  await assert.rejects(() => E.langganan('k'), e => e.kode === 'cepat' && e.tunggu === 7);
  assert.equal(await E.cekEleven('k'), 'tidak-tahu');
  mode = 'ok'; assert.equal(await E.cekEleven('k'), 'diterima');
  mode = '401'; assert.equal(await E.cekEleven('k'), 'ditolak');
  mode = 'izin'; assert.equal(await E.cekEleven('k'), 'terbatas');
});

test('sisaEleven menolak sebelum memakai saldo tambahan dan melewatkan batas kunci terbatas', async () => {
  mode = 'sedikit';
  await assert.rejects(() => E.sisaEleven('k', 50), e => e.kode === 'jatah' && /Sisa jatah ElevenLabs tinggal/.test(e.message));
  const l = await E.sisaEleven('k', 5);
  assert.equal(l.sisa, 10);
  mode = 'izin';
  assert.equal(await E.sisaEleven('k', 999), null);
});

test('isiEleven menyimpan daftar setengah hari dan menolak paket gratis tanpa suara sendiri', async () => {
  mode = 'gratis';
  E.lupakanEleven();
  const h = await E.isiEleven(true);
  assert.equal(h.gratis, true);
  assert.equal(h.suara.length, 1);
  assert.match(h.catatan, /Paket gratis ElevenLabs/);
  assert.equal(h.sidik, undefined);
  const n = hit;
  const lagi = await E.isiEleven();
  assert.equal(lagi.suara.length, 1);
  assert.equal(hit, n);
  mode = 'kosong';
  E.lupakanEleven();
  await assert.rejects(() => E.isiEleven(true), e => e.kode === 'paket' && /Paket gratis ElevenLabs/.test(e.message));
});

test.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
