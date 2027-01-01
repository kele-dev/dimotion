import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { Readable, Writable } from 'node:stream';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-ponsel-'));
const rumah = path.join(dir, 'rumah'), hasil = path.join(dir, 'hasil');
fs.mkdirSync(path.join(rumah, 'antrean'), { recursive: true });
fs.mkdirSync(hasil, { recursive: true });

const port = await new Promise(ok => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
process.env.DIMOTION_RUMAH = rumah;
process.env.DIMOTION_HASIL = hasil;
process.env.DIMOTION_PORT_HP = String(port);
delete process.env.GEMINI_API_KEY;
delete process.env.ELEVENLABS_API_KEY;
fs.writeFileSync(path.join(rumah, 'ponsel.json'), JSON.stringify({ nyala: true, hp: [] }));

const IP_LAPTOP = '192.168.1.10', IP_HP = '192.168.1.20', HOST = IP_LAPTOP + ':' + port;
const kartuAsli = os.networkInterfaces;
os.networkInterfaces = () => ({ 'Wi-Fi': [{ family: 'IPv4', address: IP_LAPTOP, netmask: '255.255.255.0', mac: '00:00:00:00:00:00', internal: false, cidr: IP_LAPTOP + '/24' }] });

const origId = 'aaaaaaaaaaaa', revId = 'bbbbbbbbbbbb';
const bytesAsli = Buffer.from('ASLI-' + 'a'.repeat(100)), bytesRevisi = Buffer.from('REVISI-' + 'b'.repeat(100));
fs.writeFileSync(path.join(hasil, 'asli-satu.mp4'), bytesAsli);
fs.writeFileSync(path.join(hasil, 'revisi-dua.mp4'), bytesRevisi);
const dasarJob = { ruang: 'umum', langkah: '', maju: 0, mutu: 'standard', mainan: false, teliti: false, jadwal: '', dasar: {}, cek: [], jenis: 'topik', judul: 'Cerita Satu', proyek: { judul: 'Cerita Satu', adegan: [] } };
fs.writeFileSync(path.join(rumah, 'antrean', origId + '.json'), JSON.stringify({ ...dasarJob, id: origId, urut: 1, dibuat: '2027-01-01T00:00:00.000Z', selesai: '2027-01-01T01:00:00.000Z', keadaan: 'selesai', hasil: { nama: 'asli-satu.mp4', detik: 12, caption: 'caption asli', sampul: '', mainan: false } }));
fs.writeFileSync(path.join(rumah, 'antrean', revId + '.json'), JSON.stringify({ ...dasarJob, id: revId, urut: 2, dari: origId, ulangKe: 1, dibuat: '2027-01-02T00:00:00.000Z', selesai: '2027-01-02T01:00:00.000Z', keadaan: 'selesai', hasil: { nama: 'revisi-dua.mp4', detik: 11, caption: 'caption revisi', sampul: '', mainan: false } }));
fs.writeFileSync(path.join(rumah, 'tinjau.json'), JSON.stringify({ 'asli-satu.mp4': { keadaan: 'ulang', catatan: 'lebih lucu', waktu: '2027-01-02T00:00:00.000Z' } }));

let P, A, cookie = '', idHp = '';
test.before(async () => {
  P = await import('../dimotion/ponsel.mjs');
  A = await import('../dimotion/produksi.mjs');
  A.mulaiAntrean();
  await P.mulaiPonsel();
});
test.after(async () => {
  try { await P.ubahPonsel({ nyala: false }); } finally { os.networkInterfaces = kartuAsli; fs.rmSync(dir, { recursive: true, force: true }); }
});

const kepalaPost = (o = {}) => Object.assign({ 'x-dimotion': '1', origin: 'http://' + HOST, 'content-type': 'application/json' }, o);
const panggil = (cara, jalan, o = {}) => new Promise(selesai => {
  const q = new Readable({ read() { } });
  q.method = cara; q.url = jalan; q.socket = { remoteAddress: o.ip || IP_HP };
  q.headers = Object.assign({ host: o.host || HOST }, o.headers);
  if (o.cookie) q.headers.cookie = o.cookie;
  const keluar = { status: 0, kepala: {}, isi: Buffer.alloc(0), potongan: [] };
  const r = new Writable({ write(c, e, cb) { keluar.potongan.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); cb(); } });
  r.headersSent = false;
  r.writeHead = (k, h) => { keluar.status = k; Object.assign(keluar.kepala, h || {}); r.headersSent = true; };
  r.setHeader = (k, v) => { keluar.kepala[k.toLowerCase()] = v; };
  let sudah = false; const beres = () => { if (sudah) return; sudah = true; keluar.isi = Buffer.concat(keluar.potongan); q.destroy(); selesai(keluar); };
  r.on('finish', beres); r.on('close', beres);
  Promise.resolve(P.layani(q, r)).catch(e => { keluar.galat = e; beres(); });
  if (o.badan !== undefined) { q.push(o.badan); if (!q.destroyed) q.push(null); }
});

test('JALAN hanya berisi rute HP yang diizinkan', () => {
  assert.deepEqual(Object.keys(P.JALAN).sort(), ['GET asli', 'GET isi', 'GET sampul', 'GET video', 'POST coba', 'POST keluar', 'POST setuju', 'POST tayang', 'POST ulang']);
  for (const kata of ['kunci', 'setelan', 'pengaturan', 'pembaruan', 'berkas', 'editor']) assert.ok(!Object.keys(P.JALAN).some(k => k.toLowerCase().includes(kata)));
});

test('kode salah ditolak, kode benar mendaftarkan HP, dan kode tidak bisa dipakai ulang', async () => {
  const { kode } = await P.buatKode({ ip: IP_LAPTOP });
  const salah = kode.slice(0, -1) + (kode.endsWith('A') ? 'B' : 'A');
  const kirimKode = k => panggil('POST', '/hp/pasangkan', { headers: kepalaPost({ 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36' }), badan: JSON.stringify({ kode: k }) });
  let r = await kirimKode(salah);
  assert.equal(r.status, 403);
  assert.match(JSON.parse(r.isi).salah, /Kodenya salah/);
  r = await kirimKode(kode);
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(r.isi).terhubung, true);
  const setCookie = r.kepala['set-cookie'];
  assert.match(setCookie, /^dimotion_hp=[0-9a-f]{12}\.[\w-]{40,50}; Path=\/; Max-Age=\d+; HttpOnly; SameSite=Strict$/);
  cookie = setCookie.split(';')[0];
  idHp = cookie.slice('dimotion_hp='.length).split('.')[0];
  const hp = P.kenali({ headers: { cookie } });
  assert.ok(hp);
  assert.equal(hp.id, idHp);
  assert.equal(hp.nama, 'HP Android, Chrome');
  const simpanan = JSON.parse(fs.readFileSync(path.join(rumah, 'ponsel.json'), 'utf8'));
  assert.equal(simpanan.hp.length, 1);
  assert.equal(simpanan.hp[0].id, idHp);
  assert.match(simpanan.hp[0].sidik, /^[0-9a-f]{64}$/);
  r = await kirimKode(kode);
  assert.equal(r.status, 403);
  assert.match(JSON.parse(r.isi).salah, /tidak berlaku/);
});

test('perangkat dikenali lewat cookie; tanpa cookie atau cookie salah ditolak', async () => {
  const salah = 'dimotion_hp=' + '0'.repeat(12) + '.' + 'A'.repeat(43);
  let r = await panggil('GET', '/hp/isi');
  assert.equal(r.status, 401);
  assert.equal(JSON.parse(r.isi).kode, 'hubungkan');
  r = await panggil('GET', '/hp/isi', { cookie: salah });
  assert.equal(r.status, 401);
  assert.equal(P.kenali({ headers: { cookie: salah } }), null);
  r = await panggil('GET', '/hp/isi', { cookie, ip: '8.8.8.8' });
  assert.equal(r.status, 403);
  r = await panggil('GET', '/hp/isi', { cookie, host: 'dimotion.local:' + port });
  assert.equal(r.status, 403);
  r = await panggil('GET', '/hp/isi', { cookie });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(JSON.parse(r.isi).video));
});

test('video revisi menandai asli hanya saat berkas aslinya ada, dan GET asli menyajikan byte asli', async () => {
  const ambilIsi = async () => { const r = await panggil('GET', '/hp/isi', { cookie }); assert.equal(r.status, 200); return JSON.parse(r.isi); };
  let isi = await ambilIsi();
  const rev = isi.video.find(x => x.id === revId), orig = isi.video.find(x => x.id === origId);
  assert.ok(rev && orig);
  assert.equal(rev.versi, 2);
  assert.equal(rev.asli, true);
  assert.equal(orig.asli, false);
  assert.equal(rev.catatan, 'lebih lucu');
  assert.equal(rev.nama, undefined);
  const mentah = JSON.stringify(isi);
  assert.ok(!mentah.includes('asli-satu.mp4'));
  assert.ok(!mentah.includes('revisi-dua.mp4'));

  let r = await panggil('GET', '/hp/asli/' + revId, { cookie });
  assert.equal(r.status, 200);
  assert.equal(r.kepala['content-type'], 'video/mp4');
  assert.equal(r.kepala['accept-ranges'], 'bytes');
  assert.equal(+r.kepala['content-length'], bytesAsli.length);
  assert.deepEqual(r.isi, bytesAsli);
  r = await panggil('GET', '/hp/asli/' + revId, { cookie, headers: { range: 'bytes=0-7' } });
  assert.equal(r.status, 206);
  assert.equal(r.kepala['content-range'], 'bytes 0-7/' + bytesAsli.length);
  assert.deepEqual(r.isi, bytesAsli.subarray(0, 8));
  r = await panggil('HEAD', '/hp/asli/' + revId, { cookie });
  assert.equal(r.status, 200);
  assert.equal(r.isi.length, 0);
  assert.equal(+r.kepala['content-length'], bytesAsli.length);
  r = await panggil('GET', '/hp/asli/' + origId, { cookie });
  assert.equal(r.status, 404);
  r = await panggil('GET', '/hp/asli/cccccccccccc', { cookie });
  assert.equal(r.status, 404);

  fs.rmSync(path.join(hasil, 'asli-satu.mp4'));
  isi = await ambilIsi();
  const rev2 = isi.video.find(x => x.id === revId);
  assert.equal(rev2.asli, false);
  assert.equal(rev2.catatan, 'lebih lucu');
  r = await panggil('GET', '/hp/asli/' + revId, { cookie });
  assert.equal(r.status, 404);
});

test('putuskan mencabut perangkat dan cookie lamanya ditolak', async () => {
  assert.equal(P.putuskan(idHp), true);
  assert.equal(P.kenali({ headers: { cookie } }), null);
  const r = await panggil('GET', '/hp/isi', { cookie });
  assert.equal(r.status, 401);
  const simpanan = JSON.parse(fs.readFileSync(path.join(rumah, 'ponsel.json'), 'utf8'));
  assert.equal(simpanan.hp.length, 0);
});

test('POST tanpa x-dimotion, origin, atau content-type yang benar ditolak 403', async () => {
  const cek403 = async headers => { const r = await panggil('POST', '/hp/pasangkan', { headers, badan: '{}' }); assert.equal(r.status, 403); assert.equal(JSON.parse(r.isi).salah, 'Ditolak.'); };
  await cek403({ origin: 'http://' + HOST, 'content-type': 'application/json' });
  await cek403({ 'x-dimotion': '1', origin: 'http://192.168.1.99:' + port, 'content-type': 'application/json' });
  await cek403({ 'x-dimotion': '1', origin: 'http://' + HOST, 'content-type': 'text/plain' });
  await cek403({ 'x-dimotion': '1', origin: 'http://' + HOST, 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' });
});

test('badan lebih dari 4000 byte ditolak 413', async () => {
  const r = await panggil('POST', '/hp/pasangkan', { headers: kepalaPost(), badan: JSON.stringify({ kode: 'A'.repeat(4500) }) });
  assert.equal(r.status, 413);
  assert.match(JSON.parse(r.isi).salah, /Terlalu besar/);
});
