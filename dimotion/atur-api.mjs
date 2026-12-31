// dimotion: membaca cerita dengan Gemini, supaya tokoh, emosi, dan latarnya teratur sendiri. Hanya untuk versi laptop.
// Satu video cukup satu permintaan. Jawabannya diperiksa lagi oleh otomatis.js sebelum menyentuh proyek.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bacaKunci, kirim, rumah } from './suara-api.mjs';

// Yang pertama paling paham cerita. Yang kedua dipakai bila jatah atau layanan yang pertama habis.
export const MODEL_CERITA = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const tidur = ms => new Promise(r => setTimeout(r, ms * (+process.env.DIMOTION_TUNGGU || 1)));
const tulisan = j => (j?.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(c => c.type === 'text').map(c => c.text || '').join('') || j?.output_text || '';

export const aturCerita = async (S, data) => {
  const kunci = bacaKunci(); if (!kunci) throw Object.assign(new Error('Kunci API belum dipasang.'), { kode: 'kunci' });
  const m = S.mintaAtur(data), sidik = crypto.createHash('sha256').update(JSON.stringify([MODEL_CERITA, m])).digest('hex').slice(0, 40), simpan = path.join(rumah(), 'cerita', sidik + '.json');
  // Naskah yang sama tidak diminta ulang. Ide selalu ditulis baru.
  if (data.mode === 'naskah' || data.mode === 'latar') try { return { jawaban: JSON.parse(fs.readFileSync(simpan, 'utf8')), permintaan: 0 }; } catch { }
  let permintaan = 0, akhir = null;
  for (const model of MODEL_CERITA) {
    let skema = true, tunggu = false;
    while (permintaan < 5) {
      const isi = { model, store: false, system_instruction: m.sistem + (skema ? '' : '\n\nSkema JSON:\n' + JSON.stringify(m.skema)), input: m.pesan, generation_config: { thinking_level: data.mode === 'naskah' || data.mode === 'latar' ? 'medium' : 'low' } }; if (skema) isi.response_format = { type: 'text', mime_type: 'application/json', schema: m.skema };
      try {
        permintaan++; const jawaban = S.uraiJawaban(tulisan(await kirim(kunci, isi))); if (!jawaban) { akhir = Object.assign(new Error('Google menjawab dengan bentuk yang tidak terbaca.'), { kode: 'bentuk' }); break; }
        if (data.mode === 'naskah' || data.mode === 'latar') { fs.mkdirSync(path.dirname(simpan), { recursive: true }); fs.writeFileSync(simpan, JSON.stringify(jawaban)); } return { jawaban, permintaan, model };
      } catch (e) {
        akhir = e; if (e.kode === 'kunci' || e.kode === 'jaringan' || !e.kode) throw e;
        if (e.kode === 'cepat' && !tunggu && e.tunggu <= 30) { tunggu = true; await tidur((e.tunggu + 1) * 1000); continue; }
        if (e.kode === 'minta' && skema && !/not found|not supported|permission/i.test(e.message)) { skema = false; continue; } // skemanya ditolak: minta tanpa skema
        if (e.kode === 'jatah') akhir = Object.assign(new Error('Jatah Gemini untuk menulis dan membaca cerita sudah habis hari ini.'), { kode: 'jatah' }); if (e.kode === 'cepat') akhir = Object.assign(new Error('Google meminta jeda sebentar.'), { kode: 'cepat' }); break;
      }
    }
  }
  throw akhir;
};
