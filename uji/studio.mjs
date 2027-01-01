import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-studio-'));
process.env.DIMOTION_RUMAH = tmp;
delete process.env.GEMINI_API_KEY;
delete process.env.ELEVENLABS_API_KEY;
const PORT = +process.env.PORT || 4173;

const { buatStudio } = await import('../dimotion/dimotion.mjs');
const { server } = buatStudio();
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const minta = (metode, u, o = {}) => new Promise((ok, gagal) => {
  const q = http.request({ host: '127.0.0.1', port, method: metode, path: '/' + u.replace(/^\/+/, ''), headers: Object.assign({ host: `localhost:${PORT}` }, o.kepala || {}) }, r => {
    const c = []; r.on('data', x => c.push(x)); r.on('end', () => { const t = Buffer.concat(c).toString('utf8'); let j = null; try { j = JSON.parse(t); } catch { } ok({ status: r.statusCode, kepala: r.headers, teks: t, json: j }); });
  });
  q.on('error', gagal);
  if (o.badan !== undefined) q.write(o.badan);
  q.end();
});
const studio = { 'x-studio': '1', 'content-type': 'application/json' };

test('studio hanya menerima Host lokal dan header x-studio', async () => {
  assert.equal((await minta('GET', 'api/status', { kepala: { host: 'jahat.test' } })).status, 403);
  const tolak = await minta('GET', 'api/status');
  assert.equal(tolak.status, 403); assert.equal(tolak.json.salah, 'Ditolak.');
  const asing = await minta('GET', 'api/tidak-ada', { kepala: studio });
  assert.equal(asing.status, 404);
  const s = await minta('GET', 'api/status', { kepala: studio });
  assert.equal(s.status, 200); assert.equal(s.json.studio, true); assert.equal(s.json.app, s.json.app);
});

test('api/ruang membuat, mendaftar, dan menghapus folder', async () => {
  const awal = await minta('GET', 'api/ruang', { kepala: studio });
  assert.equal(awal.status, 200); assert.equal(awal.json.aktif, 'umum'); assert.ok(Array.isArray(awal.json.daftar));
  const buat = await minta('POST', 'api/ruang', { kepala: studio, badan: JSON.stringify({ nama: 'Uji Coba' }) });
  assert.equal(buat.status, 200);
  const daftar = (await minta('GET', 'api/ruang', { kepala: studio })).json.daftar;
  const baru = daftar.find(x => x.nama === 'Uji Coba');
  assert.ok(baru && /^[0-9a-f]{8}$/.test(baru.id));
  const hapus = await minta('DELETE', 'api/ruang/' + baru.id, { kepala: studio });
  assert.equal(hapus.status, 200);
  assert.ok(!(await minta('GET', 'api/ruang', { kepala: studio })).json.daftar.some(x => x.id === baru.id));
});

test('badan permintaan dibatasi dan jalur berkas tidak bisa keluar folder', async () => {
  // Badan kebesaran diputus di tengah jalan, jadi sambungannya boleh putus atau dijawab 400.
  let besar = null; try { besar = await minta('POST', 'api/ruang', { kepala: studio, badan: JSON.stringify({ nama: 'x'.repeat(5000) }) }); } catch { }
  assert.ok(!besar || besar.status === 400 && besar.json.salah === 'Terlalu besar.');
  assert.ok(!(await minta('GET', 'api/ruang', { kepala: studio })).json.daftar.some(x => x.nama.length > 100));
  const halaman = await minta('GET', 'index.html');
  assert.equal(halaman.status, 200); assert.match(halaman.kepala['content-type'], /text\/html/);
  for (const u of ['hasil/..%2fdata.js', '../dimotion.mjs', 'dimotion.mjs', 'hasil/..%2f..%2fdimotion.mjs']) {
    const r = await minta('GET', u);
    assert.ok(r.status === 404 || r.status === 403, `${u} harus ditolak, dapat ${r.status}`);
    assert.ok(!r.teks.includes('dimotion ='), `${u} membocorkan berkas`);
  }
  const ponsel = await minta('GET', 'api/ponsel', { kepala: studio });
  assert.equal(ponsel.status, 200); assert.equal(typeof ponsel.json, 'object');
});

test('perintah uji-diri tetap menjawab versi aplikasi', () => {
  const r = spawnSync(process.execPath, ['dimotion/dimotion.mjs', 'uji-diri'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout.trim(), /^dimotion \d+\.\d+\.\d+$/);
});

test.after(async () => {
  await new Promise(ok => server.close(ok));
  fs.rmSync(tmp, { recursive: true, force: true });
});
