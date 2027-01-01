import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-atur-'));
process.env.DIMOTION_RUMAH = dir;
process.env.DIMOTION_TUNGGU = '0.001';
delete process.env.GEMINI_API_KEY;
delete process.env.ELEVENLABS_API_KEY;
await import('../dimotion/data.js');
await import('../dimotion/otomatis.js');
await import('../dimotion/prompt.js');
const S = globalThis.dimotion;

let balas = { status: 200, body: {} }, urutan = [], hit = [];
const server = http.createServer((q, r) => {
  const c = []; q.on('data', x => c.push(x));
  q.on('end', () => {
    hit.push({ u: q.url, b: JSON.parse(Buffer.concat(c).toString() || '{}') });
    const b = urutan.shift() || balas;
    r.writeHead(b.status, { 'content-type': 'application/json' });
    r.end(JSON.stringify(b.body));
  });
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
process.env.DIMOTION_API = 'http://127.0.0.1:' + server.address().port;
const { aturCerita, MODEL_CERITA } = await import('../dimotion/atur-api.mjs');

const naskah = { mode: 'naskah', bentuk: 'cerita', nada: 'drama', panjang: 'd50', adegan: [{ tulis: '', latar: 'kamar', waktu: 'malam', baris: [{ siapa: 'Ani', teks: 'Halo.' }] }], tetap: [] };
const ide = { mode: 'ide', bentuk: 'cerita', nada: 'drama', panjang: 'd50', ide: 'Tidur pristel' };
const sukses = teks => ({ steps: [{ type: 'model_output', content: [{ type: 'text', text: teks }] }] });

test('aturCerita menolak tanpa kunci', async () => {
  await assert.rejects(() => aturCerita(S, naskah), e => e.kode === 'kunci');
});

test('aturCerita memakai simpanan naskah tanpa permintaan', async () => {
  process.env.GEMINI_API_KEY = 'uji';
  const sidik = crypto.createHash('sha256').update(JSON.stringify([MODEL_CERITA, S.mintaAtur(naskah)])).digest('hex').slice(0, 40);
  fs.mkdirSync(path.join(dir, 'cerita'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cerita', sidik + '.json'), JSON.stringify({ judul: 'Tersimpan' }));
  hit = [];
  const r = await aturCerita(S, naskah);
  assert.deepEqual(r, { jawaban: { judul: 'Tersimpan' }, permintaan: 0 });
  assert.equal(hit.length, 0);
});

test('aturCerita mengirim skema, mengulang tanpa skema bila ditolak, dan menyimpan naskah baru', async () => {
  process.env.GEMINI_API_KEY = 'uji';
  const data = { ...naskah, nada: 'seram' };
  urutan = [{ status: 400, body: { error: { message: 'Invalid JSON payload' } } }, { status: 200, body: sukses('{"judul":"Dari Stub"}') }];
  hit = [];
  const r = await aturCerita(S, data);
  urutan = [];
  assert.deepEqual(r.jawaban, { judul: 'Dari Stub' });
  assert.equal(r.model, MODEL_CERITA[0]);
  assert.equal(r.permintaan, 2);
  assert.ok(hit[0].b.response_format);
  assert.equal(hit[1].b.response_format, undefined);
  assert.match(hit[1].b.system_instruction, /Skema JSON/);
  const lagi = await aturCerita(S, data);
  assert.equal(lagi.permintaan, 0);
  assert.deepEqual(lagi.jawaban, { judul: 'Dari Stub' });
});

test('aturCerita selalu menulis ide baru dan meneruskan kunci yang ditolak', async () => {
  process.env.GEMINI_API_KEY = 'uji';
  balas = { status: 200, body: sukses('{"judul":"Ide Baru"}') };
  hit = [];
  const r = await aturCerita(S, ide);
  assert.equal(r.permintaan, 1);
  assert.equal(hit.length, 1);
  await aturCerita(S, ide);
  assert.equal(hit.length, 2);
  balas = { status: 401, body: { error: { message: 'API key not valid' } } };
  await assert.rejects(() => aturCerita(S, ide), e => e.kode === 'kunci');
  assert.equal(hit.length, 3);
});

test.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
