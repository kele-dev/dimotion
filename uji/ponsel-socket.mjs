import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-hp-'));
const rumah = path.join(dir, 'rumah'), hasil = path.join(dir, 'hasil');
fs.mkdirSync(rumah, { recursive: true });
fs.mkdirSync(hasil, { recursive: true });
const port = await new Promise(ok => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
process.env.DIMOTION_RUMAH = rumah;
process.env.DIMOTION_HASIL = hasil;
process.env.DIMOTION_PORT_HP = String(port);
delete process.env.GEMINI_API_KEY;
delete process.env.ELEVENLABS_API_KEY;
fs.writeFileSync(path.join(rumah, 'ponsel.json'), JSON.stringify({ nyala: true, hp: [] }));
const P = await import('../dimotion/ponsel.mjs');

test('pairing lewat soket LAN sungguhan', { skip: !P.kartu().length && 'tidak ada kartu LAN di mesin ini' }, async () => {
  const s = await P.ubahPonsel({ nyala: true });
  assert.equal(s.nyala, true, s.gagal);
  const ip = s.alamat;
  assert.ok(ip, 'alamat LAN tidak ditemukan');
  const dasar = `http://${ip}:${port}`;
  const home = await fetch(dasar + '/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  const tanpa = await fetch(dasar + '/hp/isi');
  assert.equal(tanpa.status, 401);
  const kode = await P.buatKode({ ip });
  assert.match(kode.kode, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(kode.alamat, dasar + '/');
  const kepala = { 'content-type': 'application/json', 'x-dimotion': '1', origin: dasar };
  const pasang = await fetch(dasar + '/hp/pasangkan', { method: 'POST', headers: kepala, body: JSON.stringify({ kode: kode.kode }) });
  assert.equal(pasang.status, 200);
  assert.match(pasang.headers.get('set-cookie'), /^dimotion_hp=[0-9a-f]{12}\.[\w-]{40,50};/);
  const cookie = pasang.headers.get('set-cookie').split(';')[0];
  const isi = await fetch(dasar + '/hp/isi', { headers: { cookie } });
  assert.equal(isi.status, 200);
  const j = await isi.json();
  assert.ok(j && typeof j === 'object');
  const asing = await fetch(dasar + '/api/status', { headers: { cookie, 'x-studio': '1' } });
  assert.ok([401, 403, 404].includes(asing.status));
  const ulang = await fetch(dasar + '/hp/pasangkan', { method: 'POST', headers: kepala, body: JSON.stringify({ kode: kode.kode }) });
  assert.equal(ulang.status, 403);
  const tanpaHeader = await fetch(dasar + '/hp/setuju/aaaaaaaaaaaa', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(tanpaHeader.status, 403);
});

test.after(async () => {
  await P.ubahPonsel({ nyala: false });
  fs.rmSync(dir, { recursive: true, force: true });
});
