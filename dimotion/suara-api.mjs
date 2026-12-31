// dimotion: suara dari layanan luar. Berjalan hanya di komputer ini, tidak pernah di halaman web.
// Tiap layanan adalah satu isi PENYEDIA yang punya buat(kunci, model, giliran) -> WAV. Gemini ada di berkas ini, ElevenLabs di eleven.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { Salah, cekEleven, suaraEleven, sisaEleven } from './eleven.mjs';

// Folder data di komputer pemakai. Aplikasi ini dulu bernama Studio Sketsa: kunci dan suara dari versi itu dipindahkan sekali saja, saat pertama dibutuhkan.
let letak = null;
export const rumah = () => {
  if (letak) return letak; if (process.env.DIMOTION_RUMAH) return letak = process.env.DIMOTION_RUMAH;
  const baru = path.join(os.homedir(), '.dimotion'), lama = path.join(os.homedir(), '.studio-sketsa');
  if (!fs.existsSync(baru) && fs.existsSync(lama)) try { fs.renameSync(lama, baru); } catch { return letak = lama; } // folder sedang dipakai: tetap pakai yang lama
  return letak = baru;
};
const KUNCI = () => path.join(rumah(), 'kunci.json'), SIMPAN = () => path.join(rumah(), 'suara');
const tidur = ms => new Promise(r => setTimeout(r, ms));

// ---------- kunci ----------
// Satu berkas berisi kunci tiap layanan. Yang dipasang di aplikasi didahulukan; pengaturan komputer (GEMINI_API_KEY, ELEVENLABS_API_KEY) hanya cadangan.
const semuaKunci = () => { try { const k = JSON.parse(fs.readFileSync(KUNCI(), 'utf8')); return k && typeof k === 'object' ? k : {}; } catch { return {}; } };
export const bacaKunci = layanan => semuaKunci()[layanan || 'gemini'] || (process.env[layanan === 'eleven' ? 'ELEVENLABS_API_KEY' : 'GEMINI_API_KEY'] || '').trim();
// Menanyakan daftar model ke Google: tidak memakai jatah, cukup untuk tahu kuncinya diterima atau tidak.
export const cekKunci = async (kunci, layanan) => {
  if (layanan === 'eleven') return cekEleven(kunci);
  let r, t; try { r = await fetch((process.env.DIMOTION_API || 'https://generativelanguage.googleapis.com') + '/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': kunci }, signal: AbortSignal.timeout(15000) }); t = await r.text(); } catch { return 'tidak-tahu'; }
  return r.ok ? 'diterima' : r.status === 401 || r.status === 403 || /API key not valid|API_KEY_INVALID/i.test(t) ? 'ditolak' : 'tidak-tahu';
};
export const simpanKunci = (k, layanan) => {
  k = String(k || '').trim(); if (k && !/^[\x21-\x7e]{20,300}$/.test(k)) throw new Error('Kuncinya tidak lengkap. Salin ulang dari ' + (layanan === 'eleven' ? 'ElevenLabs.' : 'Google AI Studio.'));
  const o = semuaKunci(); if (k) o[layanan || 'gemini'] = k; else delete o[layanan || 'gemini']; if (!Object.keys(o).length) { fs.rmSync(KUNCI(), { force: true }); return; }
  fs.mkdirSync(rumah(), { recursive: true, mode: 0o700 }); fs.writeFileSync(KUNCI(), JSON.stringify(o), { mode: 0o600 }); fs.chmodSync(KUNCI(), 0o600);
};
export const tempatKunci = KUNCI;

// ---------- layanan suara yang dipilih di komputer ini ----------
// Dipakai semua jalur otomatis: antrean, seri, jadwal, dan minta ulang dari HP. Kalau kunci pilihannya tidak ada, yang kuncinya terpasang.
const ATUR = () => path.join(rumah(), 'suara.json');
export const bacaLayanan = () => { let o = {}; try { o = JSON.parse(fs.readFileSync(ATUR(), 'utf8')) || {}; } catch { } const l = o.layanan === 'eleven' ? 'eleven' : 'gemini', lain = l === 'eleven' ? 'gemini' : 'eleven'; return { layanan: !bacaKunci(l) && bacaKunci(lain) ? lain : l, model: o.model === 'eleven_v4_turbo' ? o.model : 'eleven_v4' }; };
export const simpanLayanan = o => { let q = {}; try { q = JSON.parse(fs.readFileSync(ATUR(), 'utf8')) || {}; } catch { } const l = Object.assign(bacaLayanan(), { layanan: q.layanan || 'gemini' }, o && ['gemini', 'eleven'].includes(o.layanan) && { layanan: o.layanan }, o && ['eleven_v4', 'eleven_v4_turbo'].includes(o.model) && { model: o.model }); fs.mkdirSync(rumah(), { recursive: true, mode: 0o700 }); fs.writeFileSync(ATUR(), JSON.stringify(l)); return bacaLayanan(); };
export const bisaSuara = () => !!bacaKunci(bacaLayanan().layanan);

const PESAN = {
  kunci: 'Kunci ditolak Google. Periksa atau ganti kuncinya.',
  jatah: 'Jatah suara dari Google untuk hari ini habis. Suara yang sudah jadi tetap tersimpan. Lanjutkan besok, coba model yang satunya, atau aktifkan pembayaran di Google AI Studio.',
  jaringan: 'Google tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.',
  bentuk: 'Google menjawab tanpa suara. Coba lagi, atau ubah sedikit teks dialognya.'
};

export const keWav = (d, laju) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(laju, 24); h.writeUInt32LE(laju * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); return Buffer.concat([h, d]); }; // PCM 16 bit satu kanal

// ---------- Gemini ----------
// Satu panggilan ke Google. Dipakai untuk suara dan untuk membaca cerita. Kesalahannya dikelompokkan supaya bisa ditangani.
export const kirim = async (kunci, isi) => {
  let r, teks; try { r = await fetch((process.env.DIMOTION_API || 'https://generativelanguage.googleapis.com') + '/v1beta/interactions', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': kunci }, body: JSON.stringify(isi), signal: AbortSignal.timeout(isi.model === 'lyria-3.5' ? 300000 : 150000) }); teks = await r.text(); } catch { throw new Salah('jaringan', PESAN.jaringan); }
  let j = null; try { j = JSON.parse(teks); } catch { }
  if (!r.ok) {
    const e = (Array.isArray(j) ? j[0] : j)?.error || {}, ket = String(e.message || '').split(kunci).join('***').slice(0, 220), ulang = +r.headers.get('retry-after') || +(/"retryDelay"\s*:\s*"([\d.]+)s"/.exec(teks) || /retry in ([\d.]+)\s*s/i.exec(teks) || [])[1] || 0;
    if (r.status === 429) { const harian = ulang > 180 || /per\s?-?_?day|PerDay|daily/i.test(teks); throw new Salah(harian ? 'jatah' : 'cepat', PESAN.jatah, ulang || 22); }
    if (r.status === 401 || r.status === 403 || /API key not valid|API_KEY_INVALID/i.test(teks)) throw new Salah('kunci', PESAN.kunci + (ket ? ' (' + ket + ')' : ''));
    throw new Salah(r.status >= 500 ? 'server' : 'minta', 'Google menolak permintaan (' + r.status + '). ' + ket);
  }
  return j;
};
const PENYEDIA = {
  gemini: {
    maksSuara: 2, // satu permintaan paling banyak dua suara
    async buat(kunci, model, giliran) {
      const suara = [...new Set(giliran.map(g => g.suara))], nama = v => 'Speaker' + (suara.indexOf(v) + 1), dua = suara.length > 1;
      const isi = { model, store: false, input: [{ type: 'user_input', content: giliran.map((g, i) => ({ type: 'text', text: g.teks + (i < giliran.length - 1 ? ' <long pause>' : ''), annotations: [Object.assign({ type: 'speech_metadata', style: g.gaya }, dua && { speaker: nama(g.suara) })] })) }], response_format: { type: 'audio' }, generation_config: { speech_config: dua ? { speakers: suara.map(v => ({ speaker: nama(v), voice: v })) } : [{ voice: suara[0] }] } };
      const j = await kirim(kunci, isi);
      let b = null; for (const s of j?.steps || []) if (s.type === 'model_output') for (const c of s.content || []) if (c.type === 'audio' && c.data) b = c; b = b || j?.output_audio; if (!b?.data) throw new Salah('bentuk', PESAN.bentuk);
      const d = Buffer.from(b.data, 'base64'); if (d.subarray(0, 4).toString() === 'RIFF') return d; // tanpa kepala WAV: PCM 16 bit 24 kHz
      return keWav(d, +b.sample_rate || 24000);
    }
  },
  eleven: { maksSuara: 1, satuSatu: true, buat: (kunci, model, giliran) => suaraEleven(kunci, model, giliran[0]) }
};

// ---------- simpanan suara ----------
const alamat = m => path.join(SIMPAN(), crypto.createHash('sha256').update([m.layanan || 'gemini', m.model, m.suara, m.gaya, m.teks].join('\n')).digest('hex').slice(0, 40) + '.wav');
export const namaSuara = m => path.basename(alamat(m));
export const berkasSuara = n => /^[0-9a-f]{40}\.wav$/.test(n) && fs.existsSync(path.join(SIMPAN(), n)) ? path.join(SIMPAN(), n) : null;
const taruh = (m, wav) => { fs.mkdirSync(SIMPAN(), { recursive: true }); const f = alamat(m); fs.writeFileSync(f + '.baru', wav); fs.renameSync(f + '.baru', f); };

// baris: [{ id, minta: { model, suara, gaya, teks } }] urut naskah. kabari dipanggil setiap ada dialog yang jadi.
// sejak: suara yang dibuat sebelum waktu itu dianggap belum ada, untuk membuat ulang semuanya tanpa mengulang dari awal bila terputus.
export const buatSuara = async ({ S, baris, cara, ulang, sejak, kabari, batal }) => {
  const nama = baris.length && baris[0].minta.layanan || 'gemini', layanan = PENYEDIA[nama], kunci = bacaKunci(nama); if (!kunci) throw Object.assign(new Error(nama === 'eleven' ? 'Kunci ElevenLabs belum dipasang.' : 'Kunci API belum dipasang.'), { kode: 'kunci', layanan: nama });
  const jadi = {}; let permintaan = 0, huruf = 0, tunggu1 = +process.env.DIMOTION_TUNGGU || 1;
  const selesai = b => { jadi[b.id] = namaSuara(b.minta); kabari && kabari({ jadi, permintaan, huruf }); };
  const perlu = baris.filter(b => { if (!ulang && fs.existsSync(alamat(b.minta)) && !(sejak && fs.statSync(alamat(b.minta)).mtimeMs < sejak)) { selesai(b); return false; } return true; });
  if (nama === 'eleven' && perlu.length) { const n = perlu.reduce((a, b) => a + S.hurufEleven(b.minta.model, b.minta.teks.length), 0); await sisaEleven(kunci, n); } // berhenti sebelum memakai saldo tambahan
  const minta = async g => {
    for (let coba = 0; ; coba++) {
      if (batal && batal()) throw new Salah('batal', 'Dibatalkan.');
      try { permintaan++; return await layanan.buat(kunci, g[0].minta.model, g.map(b => b.minta)); }
      catch (e) { if (coba >= 4 || !['cepat', 'server', 'jaringan', 'bentuk'].includes(e.kode) || e.kode !== 'cepat' && coba >= 2) throw e.kode === 'cepat' && nama === 'gemini' ? new Salah('jatah', PESAN.jatah) : e; let s = e.kode === 'cepat' ? Math.min(120, e.tunggu + 1) : 2 + coba * 4; kabari && kabari({ jadi, permintaan, tunggu: Math.ceil(s) }); for (s *= 1000 * tunggu1; s > 0; s -= 500) { if (batal && batal()) throw new Salah('batal', 'Dibatalkan.'); await tidur(Math.min(500, s)); } kabari && kabari({ jadi, permintaan }); }
    }
  };
  const satu = async b => { taruh(b.minta, await minta([b])); selesai(b); };
  if (cara === 'satu' || ulang || layanan.satuSatu) { for (const b of perlu) { await satu(b); if (nama === 'eleven') huruf += S.hurufEleven(b.minta.model, b.minta.teks.length); } return { jadi, permintaan, huruf }; }
  // Cara hemat: suara dipasangkan berdua, lalu dialognya digabung per permintaan (paling banyak 12 dialog atau 900 huruf).
  const jml = new Map(); for (const b of perlu) jml.set(b.minta.suara, (jml.get(b.minta.suara) || 0) + 1);
  const urut = [...jml].sort((a, b) => b[1] - a[1]).map(x => x[0]), kelompok = [];
  for (let i = 0; i < urut.length; i += layanan.maksSuara) { const v = urut.slice(i, i + layanan.maksSuara); let g = [], h = 0; for (const b of perlu.filter(x => v.includes(x.minta.suara))) { if (g.length && (g.length >= 12 || h + b.minta.teks.length > 900)) { kelompok.push(g); g = []; h = 0; } g.push(b); h += b.minta.teks.length; } if (g.length) kelompok.push(g); }
  const gagal = [];
  for (const g of kelompok) {
    if (g.length === 1) { await satu(g[0]); continue; }
    const wav = await minta(g), x = S.dariWav(wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength)), pot = S.potongSuara(x, g.map(b => S.bunyi(b.minta.teks.replace(/<[^>]*>/g, ' '), 1).dur));
    if (!pot) { gagal.push(...g); continue; }
    g.forEach((b, i) => { taruh(b.minta, Buffer.from(S.wavMono(pot[i], S.SR))); selesai(b); });
  }
  for (const b of gagal) await satu(b); // batas dialognya tidak jelas: minta satu per satu
  return { jadi, permintaan, huruf };
};
