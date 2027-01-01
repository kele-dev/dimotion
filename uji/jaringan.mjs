import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/jaringan.js';

const S = globalThis.dimotion;
const jawab = (body, status = 200) => async (u, o) => ({ status, json: async () => body, u, o });

test('kepala membawa penanda studio dan ruang aktif', () => {
  assert.deepEqual(S.kepala('umum'), { 'x-studio': '1', 'x-ruang': 'umum' });
  assert.deepEqual(S.kepala('a1b2c3d4', { 'content-type': 'application/json' }), { 'x-studio': '1', 'x-ruang': 'a1b2c3d4', 'content-type': 'application/json' });
  assert.equal(S.kepala('')['x-ruang'], 'umum');
});

test('kirimKe mengirim JSON dan mengembalikan jawabannya', async () => {
  let lihat = null;
  const r = await S.kirimKe('api/ruang', 'POST', { nama: 'Uji' }, 'a1b2c3d4', async (u, o) => { lihat = { u, o }; return { status: 200, json: async () => ({ id: 'x' }) }; });
  assert.deepEqual(r, { id: 'x' });
  assert.equal(lihat.u, 'api/ruang'); assert.equal(lihat.o.method, 'POST');
  assert.equal(lihat.o.headers['x-ruang'], 'a1b2c3d4');
  assert.equal(lihat.o.body, '{"nama":"Uji"}');
  const tanpa = await S.kirimKe('api/status', undefined, undefined, 'umum', async (u, o) => ({ status: 200, json: async () => ({ ok: 1 }) }));
  assert.deepEqual(tanpa, { ok: 1 });
});

test('kirimKe melempar salah dengan kode dan status, dan menerjemahkan sambungan putus', async () => {
  await assert.rejects(() => S.kirimKe('api/kunci', 'PUT', {}, 'umum', jawab({ salah: 'Kunci ditolak.', kode: 'kunci', layanan: 'gemini', gratis: true }, 400)), e => e.message === 'Kunci ditolak.' && e.status === 400 && e.kode === 'kunci' && e.layanan === 'gemini' && e.gratis === true);
  await assert.rejects(() => S.kirimKe('api/status', 'GET', undefined, 'umum', async () => { throw new Error('ECONNREFUSED'); }), /tidak menjawab/);
});
