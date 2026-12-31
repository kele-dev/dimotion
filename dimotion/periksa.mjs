// dimotion: memeriksa semua yang dibutuhkan di komputer ini, lalu menulis laporan yang aman ditempel di chat: tanpa kunci dan tanpa nama akun komputer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { bacaKunci, bacaLayanan, berkasSuara, buatSuara, cekKunci, rumah } from './suara-api.mjs';
import { isiEleven } from './eleven.mjs';
import { aturCerita, MODEL_CERITA } from './atur-api.mjs';

const CATATAN = () => path.join(rumah(), 'catatan.log');
export const samarkan = t => {
  t = String(t ?? ''); for (const k of [bacaKunci(), bacaKunci('eleven')]) if (k) t = t.split(k).join('[kunci]'); t = t.replace(/\b(AIza|AQ\.|sk_)[\w.-]{8,}/g, '[kunci]');
  for (const h of [os.homedir(), os.homedir().replace(/\\/g, '/')]) if (h.length > 3) t = t.split(h).join('~'); let u = ''; try { u = os.userInfo().username; } catch { } if (u && u.length > 2 && u !== 'root') t = t.split(u).join('[akun]'); return t;
};
export const catatSalah = (di, pesan) => { try { const f = CATATAN(); fs.mkdirSync(path.dirname(f), { recursive: true }); let a = []; try { a = fs.readFileSync(f, 'utf8').trim().split('\n'); } catch { } a.push(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' ' + di + ': ' + samarkan(pesan).replace(/\s+/g, ' ').slice(0, 300)); fs.writeFileSync(f, a.filter(Boolean).slice(-60).join('\n') + '\n'); } catch { } };

const API = () => (process.env.DIMOTION_API || 'https://generativelanguage.googleapis.com') + '/v1beta/models/';
const cekModel = async (kunci, m) => { try { const r = await fetch(API() + m, { headers: { 'x-goog-api-key': kunci }, signal: AbortSignal.timeout(15000) }); await r.text(); return r.ok ? '' : r.status === 404 ? 'tidak tersedia untuk kunci ini' : 'dijawab ' + r.status; } catch { return 'Google tidak bisa dihubungi'; } };

const catatanAkhir = n => { try { return fs.readFileSync(CATATAN(), 'utf8').trim().split('\n').slice(-n).join('\n'); } catch { return ''; } };
// Laporan singkat untuk satu video yang gagal, tanpa menunggu pemeriksaan lengkap. Isi naskahnya tidak ikut.
export const laporanCepat = (S, j, status) => samarkan([`Laporan dimotion ${S.VERSI}, ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, `${os.type()} ${os.release()} ${os.arch()}, Node ${process.versions.node}, bloodmotion ${status.versi || 'belum ada'}, ffmpeg ${status.siap || /bloodmotion:/.test(status.pesan) ? 'ada' : 'belum ada'}, kunci Gemini ${status.kunci ? 'terpasang' : 'belum ada'}, kunci ElevenLabs ${status.kunciEleven ? 'terpasang' : 'belum ada'}, suara dari ${S.LAYANAN_SUARA[status.layanan] || 'Gemini'}`, j ? `Video: ${j.keadaan}${j.langkah ? ' di langkah ' + j.langkah : ''}, ${j.minta || 0} permintaan, ${j.jadi || 0} dari ${j.jumlah || 0} dialog bersuara${j.jadwal ? ', dari jadwal' : ''}${j.periksa ? ', periksa ' + JSON.stringify(j.periksa) : ''}` : '', j && j.salah ? `Masalah: ${j.salah.kode || '-'}: ${j.salah.teks}` : '', '', 'Catatan masalah terakhir:', catatanAkhir(12) || '(kosong)'].filter((x, i) => x || i === 4).join('\n'));

let kini = { jalan: false, butir: [], teks: '' };
export const isiPeriksa = () => kini;
export const periksa = async (alat, nyata) => {
  if (kini.jalan) return; const { S, cari, ffmpegAda, siapkanFolder, render, campur, buatSampul, HASIL } = alat, B = []; kini = { jalan: true, butir: B, teks: '' };
  const uji = async (nama, f) => { const b = { nama, keadaan: 'jalan', ket: '' }; B.push(b); const t = Date.now(); try { const h = await f(); b.keadaan = h && h.tidak ? 'salah' : h && h.lewat ? 'lewat' : 'oke'; b.ket = samarkan(h && (h.tidak || h.lewat || h.ket) || ''); if (h && h.langkah) b.langkah = h.langkah; } catch (e) { b.keadaan = 'salah'; b.ket = samarkan((e.kode ? e.kode + ': ' : '') + e.message).slice(0, 400); b.langkah = e.langkah || ''; } b.detik = Math.round((Date.now() - t) / 100) / 10; };
  try {
    await uji('Komputer', () => ({ ket: `${os.type()} ${os.release()} ${os.arch()}, Node ${process.versions.node}, memori ${Math.round(os.totalmem() / 1e9)} GB` }));
    await uji('bloodmotion', () => { const b = cari(); return b ? { ket: 'versi ' + b.v } : { tidak: 'belum terpasang', langkah: 'Pasang lewat petunjuk di tab Video.' }; });
    await uji('ffmpeg', () => { if (!ffmpegAda()) return { tidak: 'belum terpasang', langkah: 'Pasang lewat petunjuk di tab Video.' }; const v = /ffmpeg version (\S+)/.exec(spawnSync('ffmpeg', ['-version'], { encoding: 'utf8', windowsHide: true }).stdout || ''); return { ket: 'versi ' + (v ? v[1].slice(0, 40) : '?') }; });
    await uji('Folder hasil', () => { fs.mkdirSync(HASIL, { recursive: true }); const f = path.join(HASIL, '.uji'); fs.writeFileSync(f, 'x'); fs.rmSync(f); let sisa = ''; try { const s = fs.statfsSync(HASIL); sisa = ', sisa ' + Math.round(s.bavail * s.bsize / 1e9) + ' GB'; } catch { } return { ket: HASIL + sisa }; });
    const kunci = bacaKunci(); let diterima = false;
    await uji('Kunci Gemini', async () => { if (!kunci) return { tidak: 'belum dipasang', langkah: 'Tempel kuncinya di tab Setelan.' }; const c = await cekKunci(kunci); diterima = c === 'diterima'; return diterima ? { ket: 'diterima Google' } : c === 'ditolak' ? { tidak: 'ditolak Google', langkah: 'Salin ulang kuncinya, atau buat kunci baru di Google AI Studio.' } : { tidak: 'Google tidak bisa dihubungi', langkah: 'Periksa koneksi internetnya.' }; });
    for (const [n, m] of [['Model naskah', MODEL_CERITA], ['Model suara', Object.keys(S.MODEL_SUARA)]]) await uji(n, async () => { if (!diterima) return { lewat: 'menunggu kunci' }; const h = []; for (const x of m) { const s = await cekModel(kunci, x); h.push(x + (s ? ' ' + s : ' ada')); } const ada = h.some(x => / ada$/.test(x)); return ada ? { ket: h.join(', ') } : { tidak: h.join(', ') }; });
    const pilihan = bacaLayanan(); let eleven = null; if (bacaKunci('eleven')) await uji('Kunci ElevenLabs', async () => { eleven = await isiEleven(true); return { ket: `diterima, paket ${eleven.paket || 'tidak terbaca'}, ${eleven.sisa === null ? 'sisa tidak terbaca' : 'sisa ' + eleven.sisa + ' dari ' + eleven.batas + ' huruf'}, ${eleven.suara.length} suara${pilihan.layanan === 'eleven' ? '' : ', tidak sedang dipakai'}` }; });
    await uji('Membuat video pendek', async () => {
      if (!cari() || !ffmpegAda()) return { lewat: 'menunggu bloodmotion dan ffmpeg' }; const p = S.siapkanNaskah(S.proyekBaru(' '), 'Ani: Halo, ini uji\nBudi: Oke', null).p, a = siapkanFolder(p, {});
      try { const klip = await campur(p, {}, path.join(a.d, 'suara.wav')), f = path.join(a.d, 'uji.mp4'); await render(a.d, f, 'draft').janji; const g = path.join(a.d, 'uji.jpg'); await buatSampul(p, klip, g); return { ket: `${Math.round(fs.statSync(f).size / 1024)} KB, sampul ${Math.round(fs.statSync(g).size / 1024)} KB` }; } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
    });
    if (nyata) {
      await uji('Meminta naskah ke Gemini', async () => { if (!diterima) return { lewat: 'menunggu kunci' }; const h = await aturCerita(S, { mode: 'ide', ide: 'kucing mencuri ikan goreng', panjang: 'd15', nada: '', ajakan: 'tanpa', catatan: '', sebelum: '', adegan: [], tetap: [] }), q = S.proyekBaru(' '), n = S.pakaiJawaban(q, h.jawaban, 'ide', {}); if (!n) return { tidak: 'jawabannya tidak terbaca' }; return { ket: `${h.model}, ${h.permintaan} permintaan, ${q.adegan.reduce((x, a) => x + a.baris.length, 0)} baris, ${(q.pilihanPembuka || []).length} pilihan pembuka` }; });
      let contoh = null;
      await uji('Meminta suara ke Gemini', async () => { if (!diterima) return { lewat: 'menunggu kunci' }; const h = await buatSuara({ S, baris: [{ id: 'uji', minta: { model: 'gemini-3.8-flash-tts', suara: 'Kore', gaya: 'ramah', teks: 'Halo, ini uji suara dimotion.' } }], cara: 'satu' }); contoh = berkasSuara(h.jadi.uji); return { ket: h.permintaan ? h.permintaan + ' permintaan' : 'sudah tersimpan dari uji sebelumnya' }; });
      if (bacaKunci('eleven')) await uji('Meminta suara ke ElevenLabs', async () => { if (!eleven) return { lewat: 'menunggu kunci' }; const p = S.siapkanNaskah(S.proyekBaru(' '), 'Ani: Halo, ini uji', null).p; S.pasangEleven(p, eleven.suara); const h = await buatSuara({ S, baris: [{ id: 'uji', minta: { layanan: 'eleven', model: pilihan.model, suara: p.tokoh[0].suaraEleven, gaya: '', teks: 'Halo, ini uji suara dimotion.' } }] }); if (pilihan.layanan === 'eleven') contoh = berkasSuara(h.jadi.uji); return { ket: h.huruf ? 'sekitar ' + h.huruf + ' huruf' : 'sudah tersimpan dari uji sebelumnya' }; });
      await uji('Mendengarkan hasilnya dengan Gemini', async () => { if (!contoh) return { lewat: 'menunggu suara' }; const h = await alat.dengarkan(S, [{ id: 'uji', teks: 'Halo, ini uji suara dimotion.', berkas: contoh }]); return { ket: 'kecocokan ' + Math.round(h[0].nilai * 100) + '%' }; });
      await uji('Melihat gambar dengan Gemini', async () => { if (!diterima || !cari() || !ffmpegAda()) return { lewat: 'menunggu kunci dan bloodmotion' }; const p = S.siapkanNaskah(S.proyekBaru(' '), 'Ani: Halo, ini uji\nBudi: Oke', null).p, h = await alat.periksaGambar({ S, p, klip: {} }); return h.lewat ? { tidak: h.lewat } : { ket: 'dijawab, ' + h.ubah + ' saran' }; });
    }
  } finally {
    let log = ''; try { log = fs.readFileSync(CATATAN(), 'utf8').trim().split('\n').slice(-12).join('\n'); } catch { }
    kini.teks = [`Laporan dimotion ${S.VERSI}, ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`].concat(B.map(b => `[${{ oke: 'OK', salah: 'MASALAH', lewat: 'LEWAT', jalan: '?' }[b.keadaan]}] ${b.nama}: ${b.ket} (${b.detik} detik)`), log ? ['', 'Catatan masalah terakhir:', log] : []).join('\n'); kini.jalan = false;
  }
};
