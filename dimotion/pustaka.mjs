// Pustaka lokal. Satu folder per lagu: PCM siap campur dan keterangan tanpa isi berkas asli.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { rumah } from './suara-api.mjs';

const pustaka = () => path.resolve(rumah(), 'lagu');
const idSah = id => typeof id === 'string' && /^[0-9a-f]{64}$/.test(id);
const perDetik = 44100 * 2 * 2, batasInfo = 64 * 1024;
const durasiSah = n => n % 4 === 0 && n >= perDetik / 2 && n <= 300 * perDetik;
const efek = ['', 'langkah', 'derit', 'petir', 'detak', 'kejut'];
const keterangan = (nama, skor) => {
  if (!Array.isArray(skor) || !skor.every(s => Number.isInteger(s?.tegang) && s.tegang >= 0 && s.tegang <= 3 && efek.includes(s.efek))) return null;
  nama = typeof nama === 'string' ? path.win32.basename(nama).replace(/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  return { nama: nama || 'Musik', skor: skor.map(({ tegang, efek }) => ({ tegang, efek })) };
};

const stat = f => fs.lstatSync(f, { throwIfNoEntry: false });
const cari = id => {
  if (!idSah(id)) return null;
  const dir = path.join(pustaka(), id);
  if (!stat(dir)?.isDirectory()) return null;
  const berkas = path.join(dir, 'lagu.pcm'), json = path.join(dir, 'info.json'), pcm = stat(berkas), data = stat(json);
  if (!pcm?.isFile() || !durasiSah(pcm.size) || !data?.isFile() || data.size > batasInfo) return null;
  let isi;
  try { isi = JSON.parse(fs.readFileSync(json, 'utf8')); } catch (e) { if (e instanceof SyntaxError) return null; throw e; }
  const ket = keterangan(isi?.nama, isi?.skor);
  return ket && { berkas, waktu: data.mtimeMs, info: { id, ...ket, detik: pcm.size / perDetik } };
};
export const daftarLagu = () => fs.existsSync(pustaka()) ? fs.readdirSync(pustaka()).map(cari).filter(Boolean).sort((a, b) => b.waktu - a.waktu).map(x => x.info) : [];
export const infoLagu = id => cari(id)?.info || null;
export const berkasLagu = id => cari(id)?.berkas || null;
export const bacaLagu = id => {
  if (id === undefined) return;
  const f = berkasLagu(id);
  if (!f) throw new Error('Lagu tidak ditemukan di pustaka komputer ini. Pilih atau unggah ulang lagunya.');
  const b = fs.readFileSync(f);
  return new Int16Array(b.buffer, b.byteOffset, b.length / 2);
};

const rusak = 'Berkas musik tidak bisa dibaca. Gunakan MP3 atau WAV yang utuh.';
const formatLagu = b => {
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE') {
    const n = b.readUInt32LE(4);
    if (n !== 0xffffffff && n + 8 > b.length) throw new Error(rusak);
    return 'wav';
  }
  if (b.toString('latin1', 0, 3) === 'ID3' || b[0] === 0xff && (b[1] & 0xe6) === 0xe2) return 'mp3';
  throw new Error(rusak);
};

// Melebihi batas sedikit agar lagu yang terlalu panjang ditolak, bukan dipotong jadi 300 detik.
const konversi = (b, format, tujuan) => new Promise((resolve, reject) => {
  const anak = execFile('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-protocol_whitelist', 'pipe', '-f', format,
    ...(format === 'mp3' ? ['-codec_whitelist', 'mp3,mp3float'] : []), '-i', 'pipe:0', '-map', '0:a:0',
    '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', '-t', '301', '-fs', String(301 * perDetik), '-f', 's16le', tujuan],
  { windowsHide: true, timeout: 30000, killSignal: 'SIGKILL', maxBuffer: 65536 }, e => {
    if (!e) return resolve();
    reject(new Error(e.code === 'ENOENT' ? 'FFmpeg belum terpasang.' : e.killed ? 'Konversi musik terlalu lama.' : rusak));
  });
  // FFmpeg dapat menutup pipa lebih awal saat menolak masukan atau mencapai batas durasi.
  anak.stdin.on('error', e => { if (e.code !== 'EPIPE' && e.code !== 'ECONNRESET') anak.kill('SIGKILL'); });
  anak.stdin.end(b);
});

export const simpanLagu = async (buffer, nama, skor = [], id = undefined) => {
  if (!Buffer.isBuffer(buffer)) throw new Error(rusak);
  if (buffer.length > 40 * 1024 * 1024) throw new Error('Ukuran lagu maksimal 40 MiB.');
  const format = formatLagu(buffer);
  if (id === undefined) id = crypto.createHash('sha256').update(buffer).digest('hex');
  if (!idSah(id)) throw new Error('ID lagu tidak sah.');
  const lama = infoLagu(id); if (lama) return lama;
  const ket = keterangan(nama, skor), json = JSON.stringify(ket);
  if (!ket || Buffer.byteLength(json) > batasInfo) throw new Error('Keterangan lagu tidak sah.');
  fs.mkdirSync(pustaka(), { recursive: true, mode: 0o700 });
  const dir = fs.mkdtempSync(path.join(pustaka(), 'baru-')), pcm = path.join(dir, 'lagu.pcm');
  try {
    await konversi(buffer, format, pcm);
    const n = fs.statSync(pcm).size;
    if (!durasiSah(n)) throw new Error('Durasi lagu harus antara 0,5 dan 300 detik.');
    fs.writeFileSync(path.join(dir, 'info.json'), json);
    // Terbitkan keduanya sekaligus. Bila dua permintaan bersamaan, pakai hasil yang sudah jadi.
    try { fs.renameSync(dir, path.join(pustaka(), id)); }
    catch (e) { const ada = infoLagu(id); if (ada) return ada; throw e; }
    return { id, ...ket, detik: n / perDetik };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
