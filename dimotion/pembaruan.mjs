// dimotion: memeriksa dan memasang versi baru. Mati selama SUMBER kosong.
// SUMBER adalah repo GitHub publik "pemilik/nama". Rilis terbarunya berjudul v0.1.1 dan membawa dimotion.zip berisi folder dimotion.
import fs from 'node:fs';
import path from 'node:path';
import { rumah } from './suara-api.mjs';
import { muatMesin, SINI } from './film.mjs';
import { bukaZip, lebihBaru, pasangBerkas, tulisSemua, unduh } from './berkas.mjs';

const SUMBER = process.env.DIMOTION_SUMBER || 'kele-dev/dimotion', API = process.env.DIMOTION_UJI ? process.env.DIMOTION_API : 'https://api.github.com';
let kini = { aktif: !!SUMBER, keadaan: 'belum', versi: '', isi: '', salah: '' }, rilis = null, terakhir = 0;
export const isiPembaruan = () => kini;
export const cekPembaruan = async paksa => {
  if (!SUMBER || kini.keadaan === 'memasang' || !paksa && Date.now() - terakhir < 6 * 36e5) return kini; terakhir = Date.now();
  try {
    const j = JSON.parse((await unduh(`${API}/repos/${SUMBER}/releases/latest`, '', { maks: 2e6, batas: 20000, kepala: { accept: 'application/vnd.github+json' } })).toString()), versi = String(j.tag_name || '').replace(/^v/, ''), a = (j.assets || []).find(x => x.name === 'dimotion.zip'), sidik = /^sha256:([0-9a-f]{64})$/.exec(a?.digest || '')?.[1];
    if (!/^\d+(\.\d+)*$/.test(versi) || !a) throw new Error('Rilis terbarunya tidak lengkap.'); const S = muatMesin();
    if (!lebihBaru(versi, S.VERSI)) { rilis = null; kini = { aktif: true, keadaan: 'terbaru', versi, isi: '', salah: '' }; return kini; }
    if (!sidik) throw new Error('Rilis terbarunya tidak punya sidik untuk diperiksa.'); if (!process.env.DIMOTION_UJI && !a.browser_download_url.startsWith(`https://github.com/${SUMBER}/releases/download/`)) throw new Error('Alamat unduhannya tidak wajar.');
    rilis = { versi, url: a.browser_download_url, sidik }; kini = { aktif: true, keadaan: 'ada', versi, isi: String(j.body || '').replace(/[<>]/g, '').slice(0, 1500), salah: '' };
  } catch (e) { kini = { aktif: true, keadaan: 'gagal', versi: '', isi: '', salah: e.message }; } return kini;
};
// Mengunduh, memeriksa, mencadangkan, lalu mengganti berkas aplikasi saja.
export const pasangPembaruan = async () => {
  if (!rilis) throw new Error('Belum ada versi baru.'); const r = rilis, d = path.join(rumah(), 'pembaruan'), baru = path.join(d, 'baru'); kini = Object.assign({}, kini, { keadaan: 'memasang', salah: '' });
  try { const z = await unduh(r.url, r.sidik, { maks: 3e7 }), b = bukaZip(z, n => n.startsWith('dimotion/')); fs.rmSync(baru, { recursive: true, force: true }); tulisSemua(b, baru, 9); pasangBerkas(baru, SINI, path.join(d, 'cadangan ' + muatMesin().VERSI), r.versi); kini = Object.assign({}, kini, { keadaan: 'terpasang' }); return r.versi; }
  catch (e) { kini = Object.assign({}, kini, { keadaan: 'ada', salah: e.message }); throw e; } finally { fs.rmSync(baru, { recursive: true, force: true }); }
};
