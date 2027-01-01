// dimotion: memasang berkas aplikasi dengan aman. Dipakai pemasang dan pembaruan. Tidak pernah menyentuh ~/.dimotion atau folder video.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

// Membuka zip tanpa program lain. Nama yang mencoba keluar dari foldernya ditolak.
export const bukaZip = (buf, saring) => {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('Berkas zipnya rusak.'); const n = buf.readUInt16LE(e + 10), h = []; let o = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(o) !== 0x02014b50) throw new Error('Berkas zipnya rusak.'); const cara = buf.readUInt16LE(o + 10), crc = buf.readUInt32LE(o + 16), kecil = buf.readUInt32LE(o + 20), besar = buf.readUInt32LE(o + 24), a = buf.readUInt16LE(o + 28), b = buf.readUInt16LE(o + 30), c = buf.readUInt16LE(o + 32), l = buf.readUInt32LE(o + 42), nama = buf.toString('utf8', o + 46, o + 46 + a).replace(/\\/g, '/'); o += 46 + a + b + c;
    if (nama.endsWith('/')) continue; if (/^\/|^[a-z]:|(^|\/)\.\.(\/|$)|[\0<>:"|?*]/i.test(nama)) throw new Error('Isi zipnya tidak wajar.'); if (saring && !saring(nama)) continue; if (![0, 8].includes(cara)) throw new Error('Cara zipnya tidak dikenal.');
    const s = l + 30 + buf.readUInt16LE(l + 26) + buf.readUInt16LE(l + 28), isi = buf.subarray(s, s + kecil), d = cara ? zlib.inflateRawSync(isi, { maxOutputLength: besar + 1 }) : Buffer.from(isi); if (d.length !== besar || zlib.crc32 && zlib.crc32(d) !== crc) throw new Error('Berkas zipnya rusak.'); h.push({ nama, isi: d });
  }
  return h;
};
export const tulisSemua = (daftar, ke, potong) => { for (const b of daftar) { const f = path.join(ke, ...b.nama.slice(potong || 0).split('/')); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b.isi); } };

// Mengunduh lewat https, menghitung sidiknya, dan menolak bila berbeda.
export const unduh = async (url, sha, o) => {
  o = o || {}; let akhir; for (let coba = 0; coba < 3; coba++) try {
    const r = await fetch(url, { headers: Object.assign({ 'user-agent': 'dimotion' }, o.kepala), signal: AbortSignal.timeout(o.batas || 1.2e6) }); if (!r.ok) throw new Error('dijawab ' + r.status); if (!/^https:/.test(r.url) && !process.env.DIMOTION_UJI) throw new Error('alamatnya tidak aman'); const total = +r.headers.get('content-length') || 0, maks = o.maks || 4e8, c = []; let n = 0; const h = crypto.createHash('sha256');
    for await (const x of r.body) { n += x.length; if (n > maks) throw new Error('ukurannya terlalu besar'); h.update(x); c.push(x); o.maju && o.maju(n, total); }
    const sidik = h.digest('hex'); if (sha && sidik !== sha.toLowerCase()) throw Object.assign(new Error('Sidik berkasnya tidak cocok, jadi tidak dipakai.'), { tetap: true }); return Buffer.concat(c);
  } catch (e) { akhir = e; if (e.tetap) break; }
  throw new Error(akhir.tetap ? akhir.message : 'Unduhan gagal (' + (akhir.cause?.code || akhir.message) + ').');
};

// Hanya berkas aplikasi yang dikenal yang boleh dipasang.
const BOLEH = /^(?:[a-z0-9-]+\.(?:js|mjs|css|html|txt)|BACA-SAYA\.txt|Mulai dimotion\.bat|mulai\.command|huruf\/[a-z0-9-]+\.(?:woff2|txt)|sfx\/[a-z0-9-]+\.wav)$/, WAJIB = ['dimotion.mjs', 'film.mjs', 'produksi.mjs', 'berkas.mjs', 'topik.mjs', 'data.js', 'sisipan.js', 'aplikasi.js', 'index.html', 'huruf/baloo2.woff2', 'Mulai dimotion.bat'];
export const versiFolder = d => { try { return /S\.VERSI = '(\d+(?:\.\d+)*)'/.exec(fs.readFileSync(path.join(d, 'data.js'), 'utf8'))?.[1] || ''; } catch { return ''; } };
export const lebihBaru = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const daftar = (d, dasar) => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? daftar(path.join(d, x.name), (dasar || '') + x.name + '/') : [(dasar || '') + x.name]);
// Memeriksa folder versi baru sebelum dipakai: nama berkas, kelengkapan, dan benar-benar bisa dijalankan.
export const periksaFolder = (d, versi) => {
  const a = daftar(d).filter(x => !x.startsWith('hasil/')), asing = a.filter(x => !BOLEH.test(x)); if (asing.length) throw new Error('Ada berkas yang tidak dikenal: ' + asing.slice(0, 3).join(', ')); const kurang = WAJIB.filter(x => !a.includes(x)); if (kurang.length) throw new Error('Berkasnya tidak lengkap: ' + kurang.join(', ')); const v = versiFolder(d); if (!v || versi && v !== versi) throw new Error('Nomor versinya tidak cocok.');
  const r = spawnSync(process.execPath, [path.join(d, 'dimotion.mjs'), 'uji-diri'], { encoding: 'utf8', timeout: 60000, windowsHide: true }); if (r.status !== 0 || !r.stdout.includes('dimotion ' + v)) throw new Error('Versi barunya tidak bisa dijalankan di komputer ini.'); return a;
};
// Menyalin satu per satu. Berkas lama dicadangkan dulu, dan dikembalikan semua bila ada yang gagal.
export const pasangBerkas = (dari, ke, cadangan, versi) => {
  const a = periksaFolder(dari, versi), lama = []; fs.rmSync(cadangan, { recursive: true, force: true }); fs.mkdirSync(cadangan, { recursive: true });
  try { for (const n of a) { const f = path.join(ke, n), c = path.join(cadangan, n); if (fs.existsSync(f)) { fs.mkdirSync(path.dirname(c), { recursive: true }); fs.copyFileSync(f, c); } lama.push(n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(path.join(dari, n), f + '.baru'); fs.renameSync(f + '.baru', f); if (process.env.DIMOTION_UJI === 'gagal-tengah' && lama.length === 9) throw new Error('uji gagal di tengah'); } }
  catch (e) { for (const n of lama) try { const f = path.join(ke, n), c = path.join(cadangan, n); fs.rmSync(f + '.baru', { force: true }); if (fs.existsSync(c)) fs.copyFileSync(c, f); else fs.rmSync(f, { force: true }); } catch { } throw new Error('Pemasangan dibatalkan dan versi lama dikembalikan (' + (e.code || e.message) + ').'); }
  return versiFolder(ke);
};
// Program pembantu yang dipasang oleh pemasang dimotion, kalau ada.
export const ALAT = process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'dimotion') : path.join(os.homedir(), '.local', 'share', 'dimotion');
export const pakaiAlat = () => { const f = path.join(ALAT, 'ffmpeg'), P = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') || 'PATH'; if (fs.existsSync(f) && !(process.env[P] || '').split(path.delimiter).includes(f)) process.env[P] = (process.env[P] || '') + path.delimiter + f; };
