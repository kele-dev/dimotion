// dimotion: suara ElevenLabs. Hanya berjalan di komputer ini, dengan kunci milik pemakai.
// dimotion hanya membuat suara dan membaca: daftar suara, paket, dan sisa jatah. Tidak pernah membeli, mengganti paket, atau menyimpan suara ke akun.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bacaKunci, keWav, rumah } from './suara-api.mjs';

const API = () => process.env.DIMOTION_ELEVEN || 'https://api.elevenlabs.io';
export class Salah extends Error { constructor(kode, pesan, tunggu) { super(pesan); this.kode = kode; this.tunggu = tunggu; } }
const salah = (kode, pesan, o) => Object.assign(new Salah(kode, pesan, o && o.tunggu), { layanan: 'eleven' }, o);
const angka = n => Math.round(n).toLocaleString('id-ID');
export const PAKET_GRATIS = 'Paket gratis ElevenLabs tidak membuka suara dari Voice Library lewat API.';

// Satu panggilan. Kesalahannya dikelompokkan, supaya yang karena batas paket tidak terbaca sebagai kerusakan.
const panggil = async (kunci, jalan, isi) => {
  let r, b; try { r = await fetch(API() + jalan, { method: isi ? 'POST' : 'GET', headers: Object.assign({ 'xi-api-key': kunci }, isi && { 'content-type': 'application/json' }), body: isi && JSON.stringify(isi), signal: AbortSignal.timeout(isi ? 120000 : 20000) }); b = Buffer.from(await r.arrayBuffer()); } catch { throw salah('jaringan', 'ElevenLabs tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.'); }
  if (r.ok) return b; let j = null; try { j = JSON.parse(b.toString('utf8')); } catch { }
  const d = j && j.detail, o = Array.isArray(d) ? d[0] || {} : d && typeof d === 'object' ? d : { message: typeof d === 'string' ? d : '' }, tanda = [o.code, o.status, o.type].filter(x => typeof x === 'string').join(' '), kata = String(o.message || o.msg || ''), ket = kata.split(kunci).join('***').replace(/\s+/g, ' ').slice(0, 200), k = ket ? ' (' + ket + ')' : '', ada = x => x.test(tanda + ' ' + kata);
  if (r.status === 429 || ada(/concurrent_limit|too_many_concurrent|rate_limit|system_busy/i)) throw salah('cepat', 'ElevenLabs sedang ramai atau membatasi permintaan. Coba lagi sebentar lagi.', { tunggu: +r.headers.get('retry-after') || 4 });
  if (ada(/quota_exceeded|insufficient_credits|exceeds your quota|credits? remaining/i)) throw salah('jatah', 'Jatah huruf ElevenLabs habis.' + k);
  if (ada(/permission/i) && r.status < 500) throw salah('izin-eleven', 'Kunci ElevenLabs ini dibatasi, jadi belum bisa dipakai penuh.' + k);
  if (r.status === 402 || ada(/subscription_required|paid_plan|only_for_|feature_not_available|unusual activity|can_not_use|upgrade your/i)) throw salah('paket', 'Paket ElevenLabs kamu belum membolehkan ini.' + k);
  if (r.status === 401) throw salah('kunci', 'ElevenLabs menolak kuncinya.' + k);
  if (r.status === 404 || ada(/voice_not_found|voice_access_denied|voice_does_not_exist|invalid_voice/i)) throw salah('suara-hilang', 'Salah satu suara ElevenLabs sudah tidak bisa dipakai.' + k);
  throw salah(r.status >= 500 ? 'server' : 'minta', 'ElevenLabs menolak permintaan (' + r.status + ').' + k);
};
const baca = async (kunci, jalan) => { const b = await panggil(kunci, jalan); try { return JSON.parse(b.toString('utf8')) || {}; } catch { throw salah('server', 'Jawaban ElevenLabs tidak terbaca.'); } };

// ---------- satu dialog ----------
export const suaraEleven = async (kunci, model, m) => {
  if (!/^[A-Za-z0-9]{10,40}$/.test(m.suara || '')) throw salah('suara-hilang', 'Tokoh ini belum punya suara ElevenLabs.', { idSuara: m.suara || '' });
  let d; try { d = await panggil(kunci, `/v1/text-to-speech/${m.suara}?output_format=pcm_24000`, { text: m.teks, model_id: model, language_code: 'id' }); } catch (e) { if (e.kode === 'suara-hilang' || e.kode === 'paket') e.idSuara = m.suara; throw e; }
  if (d.subarray(0, 4).toString() === 'RIFF') return d; if (d.length < 2400) throw salah('bentuk', 'ElevenLabs menjawab tanpa suara. Coba lagi, atau ubah sedikit teks dialognya.');
  return keWav(d.subarray(0, d.length & ~1), 24000);
};

// ---------- paket dan sisa jatah ----------
export const langganan = async kunci => { const j = await baca(kunci, '/v1/user/subscription'), n = x => Number.isFinite(x) ? x : 0, batas = n(j.character_limit), pakai = n(j.character_count); return { paket: String(j.tier || '').slice(0, 30), gratis: /^free/i.test(j.tier || ''), batas, sisa: Math.max(0, batas - pakai), isi: j.next_character_count_reset_unix > 0 ? new Date(j.next_character_count_reset_unix * 1000).toISOString() : '' }; };
export const cekEleven = async kunci => { try { await langganan(kunci); return 'diterima'; } catch (e) { return e.kode === 'kunci' ? 'ditolak' : e.kode === 'izin-eleven' ? 'terbatas' : 'tidak-tahu'; } };
// Dipanggil sebelum membuat suara. Kalau sisanya kurang, berhenti: dimotion tidak pernah memakai saldo tambahan yang bisa menambah tagihan.
export const sisaEleven = async (kunci, perlu) => {
  let l; try { l = await langganan(kunci); } catch (e) { if (e.kode === 'izin-eleven') return null; throw e; } // kunci dibatasi: batasnya diatur di kunci itu sendiri
  if (l.batas > 0 && l.sisa < perlu) throw salah('jatah', `Sisa jatah ElevenLabs tinggal ${angka(l.sisa)} huruf, sedangkan yang ini butuh sekitar ${angka(perlu)}.`, { sampai: l.isi }); return l;
};

// ---------- daftar suara ----------
// Suara bawaan lama. ElevenLabs menghentikannya pada 31 Desember 2026, jadi tidak pernah dipilihkan.
const BERAKHIR = new Set('CwhRBWXzGAHq8TQ4Fs17 EXAVITQu4vr4xnSDxMaL FGY2WhTYpPnrIDTdsKH5 IKne3meq5aSn9XLyUdCD JBFqnCBsd6RMkjVDRZzb N2lVS1w4EtoT3dr4eOWO SAz9YHcvj6GT2YYXdXww SOYHLrjzK2X1ezoPC6cr TX3LPaxmHKxFdv7VOQHJ Xb7hH8MSUJpSbSDYk0k2 XrExE9yKIg1WjnnlVkGX bIHbv24MWmeRgasZH58o cgSgspJ2msm6clMCkdW9 cjVigY5qzO86Huf0OWal iP95p4xoKVk53GoZ742B nPczCjzI2devNBz1zQrb onwK4e9ZLuTAKqWW03F9 pFZP5JQG7iQjIQuC4Bku pqHfZKP75CvOlQylNhV4'.split(' '));
const teks = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u001f<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const usia = x => /^middle/i.test(x || '') ? 'middle_aged' : /^old/i.test(x || '') ? 'old' : /^young/i.test(x || '') ? 'young' : '';
const rapi = (v, milik) => {
  const l = v.labels || {}, G = String(v.gender || l.gender || '').toLowerCase(), bahasa = [v.language, l.language].concat((Array.isArray(v.verified_languages) ? v.verified_languages : []).map(x => x && x.language)).filter(Boolean).map(x => String(x).toLowerCase()), url = /^https:\/\/[^\s"'<>]+$/.test(v.preview_url || '') ? v.preview_url.slice(0, 500) : '';
  return { id: v.voice_id, nama: teks(v.name, 50) || 'Tanpa nama', jenis: G === 'male' ? 'L' : G === 'female' ? 'P' : '', usia: usia(v.age || l.age), bahasa: bahasa.some(x => /^(id|ind|indonesian)\b/.test(x)) ? 'id' : bahasa[0] ? bahasa[0].slice(0, 12) : '', guna: teks(v.use_case || l.use_case || '', 40).toLowerCase(), milik, contoh: url };
};
const layak = v => v && /^[A-Za-z0-9]{10,40}$/.test(v.voice_id || '') && !BERAKHIR.has(v.voice_id) && !v.is_legacy;
const pustaka = async (kunci, q) => (await baca(kunci, '/v1/shared-voices?page_size=100&include_custom_rates=false&sort=usage_character_count_1y' + q)).voices || [];
export const daftarSuaraEleven = async kunci => {
  const h = { waktu: new Date().toISOString(), paket: '', gratis: false, batas: 0, sisa: null, isi: '', terbatas: false, suara: [], catatan: '' };
  try { Object.assign(h, await langganan(kunci)); } catch (e) { if (e.kode !== 'izin-eleven') throw e; h.terbatas = true; }
  const ada = new Set(), masuk = (d, milik) => { for (const v of Array.isArray(d) ? d : []) if (layak(v) && !ada.has(v.voice_id)) { ada.add(v.voice_id); h.suara.push(rapi(v, milik)); } };
  let izin = null; try { let lagi = ''; for (let i = 0; i < 3; i++) { const j = await baca(kunci, '/v2/voices?page_size=100' + (lagi ? '&next_page_token=' + encodeURIComponent(lagi) : '')); masuk(j.voices, true); if (!j.has_more || !j.next_page_token) break; lagi = j.next_page_token; } } catch (e) { if (!['izin-eleven', 'paket'].includes(e.kode)) throw e; izin = e; }
  // Voice Library tidak bisa dipakai lewat API di paket gratis, jadi tidak ditawarkan di sana.
  if (!h.gratis) try {
    const bolehkan = d => d.filter(v => v && v.category !== 'famous' && !(v.rate > 1)); masuk(bolehkan(await pustaka(kunci, '&language=id')).slice(0, 60), false);
    if (['L', 'P'].some(J => h.suara.filter(v => v.jenis === J).length < 4)) for (const [J, g] of [['L', 'male'], ['P', 'female']]) if (h.suara.filter(v => v.jenis === J).length < 4) masuk(bolehkan(await pustaka(kunci, '&gender=' + g)).slice(0, 20), false);
  } catch (e) { if (!['izin-eleven', 'paket'].includes(e.kode)) throw e; izin = izin || e; }
  if (!h.suara.length) throw h.gratis ? salah('paket', PAKET_GRATIS + ' Di akunmu juga belum ada suara buatan sendiri.', { gratis: true }) : izin || salah('paket', 'Tidak ada suara ElevenLabs yang bisa dipakai dengan akun ini.');
  if (h.gratis) h.catatan = PAKET_GRATIS + ` Yang bisa dipakai hanya ${h.suara.length} suara di akunmu.`; return h;
};

// Daftarnya disimpan setengah hari, supaya tiap video tidak menanyakan ulang. Berkasnya tanpa kunci, dan tidak dipakai lagi kalau kuncinya diganti.
const SIMPANAN = () => path.join(rumah(), 'eleven.json'), sidik = k => crypto.createHash('sha256').update('dimotion ' + k).digest('hex').slice(0, 16); let sisaKapan = 0;
export const isiEleven = async segar => {
  const kunci = bacaKunci('eleven'); if (!kunci) throw salah('kunci', 'Kunci ElevenLabs belum dipasang.'); let h = null; if (!segar) try { const q = JSON.parse(fs.readFileSync(SIMPANAN(), 'utf8')); if (q.sidik === sidik(kunci) && Array.isArray(q.suara) && q.suara.length && Date.now() - new Date(q.waktu) < 432e5) h = q; } catch { }
  const simpan = () => { try { fs.mkdirSync(rumah(), { recursive: true, mode: 0o700 }); fs.writeFileSync(SIMPANAN(), JSON.stringify(h)); } catch { } };
  if (!h) { h = Object.assign(await daftarSuaraEleven(kunci), { sidik: sidik(kunci) }); sisaKapan = Date.now(); simpan(); }
  else if (!h.terbatas && Date.now() - sisaKapan > 30000) { const l = await langganan(kunci).catch(e => { if (e.kode === 'kunci') throw e; return null; }); if (l) { if (l.gratis !== h.gratis) return isiEleven(true); Object.assign(h, l); sisaKapan = Date.now(); simpan(); } } // paketnya berubah: daftarnya ikut berubah
  const o = Object.assign({}, h); delete o.sidik; return o;
};
export const lupakanEleven = () => { sisaKapan = 0; fs.rmSync(SIMPANAN(), { force: true }); };
