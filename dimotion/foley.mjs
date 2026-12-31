// dimotion: memuat sampel Foley WAV pendek dari dimotion/sfx/ dan override pengguna di ~/.dimotion/sfx/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rumah } from './suara-api.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const BAWAAN = path.join(SINI, 'sfx');
const NAMA_SFX = /^[a-z0-9_-]{1,32}$/;
const cache = new Map();

export const folderFoley = () => path.join(rumah(), 'sfx');
const ukuranSah = fp => {
  try {
    const st = fs.statSync(fp);
    return st.isFile() && st.size >= 44 && st.size <= 2 * 1024 * 1024;
  } catch { return false; }
};

const scanFolder = (dir, out) => {
  let daftar;
  try { daftar = fs.readdirSync(dir); } catch { return; }
  for (const f of daftar) {
    if (!/\.wav$/i.test(f)) continue;
    const nama = f.replace(/\.wav$/i, '').toLowerCase();
    if (!NAMA_SFX.test(nama)) continue;
    if (ukuranSah(path.join(dir, f))) out.add(nama);
  }
};

export const daftarFoley = () => {
  const out = new Set();
  scanFolder(BAWAAN, out);
  scanFolder(folderFoley(), out);
  return [...out].sort();
};

export const berkasFoley = nama => {
  const k = String(nama || '').toLowerCase();
  if (!NAMA_SFX.test(k)) return '';
  const user = path.join(folderFoley(), k + '.wav');
  if (ukuranSah(user)) return user;
  const bawaan = path.join(BAWAAN, k + '.wav');
  return ukuranSah(bawaan) ? bawaan : '';
};

const muatFolder = (S, dir, out) => {
  let daftar;
  try { daftar = fs.readdirSync(dir); } catch { return; }
  for (const f of daftar) {
    if (!/\.wav$/i.test(f)) continue;
    const fp = path.join(dir, f), nama = f.replace(/\.wav$/i, '').toLowerCase();
    try {
      const st = fs.statSync(fp);
      if (!st.isFile() || st.size < 44 || st.size > 2 * 1024 * 1024) continue;
      const key = fp + ':' + st.mtimeMs;
      let pcm = cache.get(key);
      if (!pcm) {
        const b = fs.readFileSync(fp);
        pcm = S.dariWav(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
        cache.set(key, pcm);
      }
      if (pcm && pcm.length) out[nama] = pcm;
    } catch { }
  }
};

export const muatFoley = S => {
  if (!S || typeof S.pasangFoley !== 'function') return {};
  const map = {};
  muatFolder(S, BAWAAN, map);
  muatFolder(S, folderFoley(), map);
  S.pasangFoley(map);
  return map;
};
