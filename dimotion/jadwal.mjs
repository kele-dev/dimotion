// dimotion: jadwal harian. Videonya disiapkan sebelum jam yang dipilih, selama dimotion terbuka.
// Aturannya: mati sampai dinyalakan, satu giliran per hari, jam yang terlewat disusul hari itu saja, dan kegagalan tidak diulang terus.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bacaKunci, bacaLayanan } from './suara-api.mjs';
import { muatMesin } from './film.mjs';
import { catatSalah } from './periksa.mjs';
import { tambahAntrean, isiAntrean, perintahAntrean, bacaBuku } from './produksi.mjs';
import { UMUM, dataRuang, daftarIdRuang } from './ruang.mjs';

const BERKAS = (r = UMUM) => path.join(dataRuang(r), 'jadwal.json'), dua = n => String(n).padStart(2, '0');
export const HARI = { semua: [0, 1, 2, 3, 4, 5, 6], kerja: [1, 2, 3, 4, 5], akhirpekan: [0, 6] };
const GAGAL_MAKS = 3; // sesudah sekian hari gagal berturut-turut, jadwalnya dimatikan
export const kunciHari = d => d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate());

const PILIHAN = ['panjang', 'nada', 'ajakan', 'mutu', 'bersuara', 'teliti'];
const rapi = q => {
  const o = q && typeof q === 'object' ? q : {}, S = muatMesin(), ada = (D, x, b) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(D, x) ? x : b, hari = x => /^\d{4}-\d\d-\d\d$/.test(x) ? x : '';
  return { nyala: o.nyala === true, jam: /^([01]\d|2[0-3]):[0-5]\d$/.test(o.jam) ? o.jam : '07:00', hari: ada(HARI, o.hari, 'semua'), cerita: typeof o.cerita === 'string' && o.cerita ? o.cerita.slice(0, 60) : 'lanjut', banyak: [1, 2, 3].includes(+o.banyak) ? +o.banyak : 1, terakhir: hari(o.terakhir), sejak: hari(o.sejak),
    pilihan: { panjang: ada(S.PANJANG, (o.pilihan || {}).panjang, 'd50'), nada: ada(S.NADA_CERITA, (o.pilihan || {}).nada, ''), ajakan: ada(S.AJAKAN, (o.pilihan || {}).ajakan, 'tanpa'), mutu: ['draft', 'standard', 'high'].includes((o.pilihan || {}).mutu) ? o.pilihan.mutu : 'standard', bersuara: (o.pilihan || {}).bersuara !== false, teliti: (o.pilihan || {}).teliti !== false }, dasar: o.dasar && typeof o.dasar === 'object' ? o.dasar : {},
    riwayat: (Array.isArray(o.riwayat) ? o.riwayat : []).filter(x => x && hari(x.tanggal)).slice(-30).map(x => ({ tanggal: x.tanggal, keadaan: ['jalan', 'selesai', 'gagal', 'lewat'].includes(x.keadaan) ? x.keadaan : 'gagal', id: (Array.isArray(x.id) ? x.id : []).filter(y => /^[0-9a-f]{12}$/.test(y)).slice(0, 3), pesan: String(x.pesan || '').slice(0, 200), ulang: !!x.ulang })), mati: String(o.mati || '').slice(0, 200) };
};
export const bacaJadwal = (r = UMUM) => { let q = null; try { q = JSON.parse(fs.readFileSync(BERKAS(r), 'utf8')); } catch { } return rapi(q); };
const simpan = (j, r = UMUM) => { const f = BERKAS(r); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.baru', JSON.stringify(j)); fs.renameSync(f + '.baru', f); return j; };

// ---------- kapan ----------
// Lama pengerjaan dikira-kira dari video terakhir di antrean; sebelum ada, setengah jam per video.
export const kiraLama = (daftar, banyak) => { const m = daftar.filter(x => x.keadaan === 'selesai' && x.lama > 0).slice(-5).map(x => x.lama / 60), satu = m.length ? Math.max(...m) * 1.5 + 8 : 30; return Math.round(Math.min(360, Math.max(15, satu * banyak))); };
const jamPada = (d, jam) => { const [h, m] = jam.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); };
// Giliran yang harus dikerjakan sekarang (atau null), dan giliran berikutnya.
export const giliran = (j, kini, menit) => {
  const h = { sekarang: null, berikut: null }; if (!j.nyala) return h;
  for (let i = 0; i < 9; i++) { const hari = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + i), k = kunciHari(hari); if (!HARI[j.hari].includes(hari.getDay()) || j.terakhir && k <= j.terakhir) continue; const siap = jamPada(hari, j.jam), mulai = new Date(siap - menit * 6e4), g = { hari: k, mulai, siap }; if (kini >= mulai && !h.sekarang) { h.sekarang = g; continue; } h.berikut = g; break; } return h;
};

// ---------- menjalankan ----------
const lanjutan = (j, b) => { const S = muatMesin(), d = S.seriBuku(b).filter(x => !x.selesai); if (j.cerita === 'baru') return ''; const x = d.find(y => y.kunci === j.cerita); return x ? x.kunci : 'lanjut'; }; // seri yang sudah tamat diganti dengan yang terbaru
const beresKemarin = (j, r = UMUM) => { // mencatat hasil giliran sebelumnya, dan mengulang yang gagal sekali saja
  let ubah = false; const a = isiAntrean(r), D = a.daftar; for (const r1 of j.riwayat) if (r1.keadaan === 'jalan') {
    const v = r1.id.map(x => D.find(y => y.id === x)), gagal = v.filter(x => x && x.keadaan === 'gagal'); if (v.every(x => !x || x.keadaan === 'selesai')) { r1.keadaan = v.some(x => x) ? 'selesai' : 'lewat'; r1.pesan = v.some(x => x) ? '' : 'Dihapus dari antrean.'; ubah = true; }
    else if (v.some(x => x && ['jalan', 'menunggu'].includes(x.keadaan))) continue;
    else if (gagal.length && !r1.ulang) { r1.ulang = true; ubah = true; for (const x of gagal) perintahAntrean(x.id, 'lanjut', false, r); }
    else { r1.keadaan = gagal.length ? 'gagal' : 'lewat'; r1.pesan = gagal.length ? String(gagal[0].salah && gagal[0].salah.teks || 'Videonya gagal dibuat.') : 'Dihentikan.'; ubah = true; } }
  const akhir = j.riwayat.filter(x => x.tanggal > j.sejak).slice(-GAGAL_MAKS); if (j.nyala && akhir.length === GAGAL_MAKS && akhir.every(x => x.keadaan === 'gagal')) { j.nyala = false; j.mati = `Jadwal dimatikan karena ${GAGAL_MAKS} kali berturut-turut gagal. Terakhir: ${akhir[GAGAL_MAKS - 1].pesan}`; catatSalah('jadwal', j.mati); ubah = true; } return ubah;
};
export const detakJadwal = (kini, r = UMUM) => {
  kini = kini || new Date(); const j = bacaJadwal(r); let ubah = beresKemarin(j, r); if (!j.nyala) { if (ubah) simpan(j, r); return null; }
  const a = isiAntrean(r), g = giliran(j, kini, kiraLama(a.daftar, j.banyak)).sekarang; if (!g) { if (ubah) simpan(j, r); return null; }
  const catat = (keadaan, pesan, id) => { j.terakhir = g.hari; j.riwayat.push({ tanggal: g.hari, keadaan, pesan: pesan || '', id: id || [], ulang: false }); j.riwayat = j.riwayat.slice(-30); beresKemarin(j, r); simpan(j, r); if (keadaan === 'gagal') catatSalah('jadwal', pesan); return { keadaan, pesan, id }; };
  // Satu giliran per hari: apa pun hasilnya, hari ini tidak dicoba lagi oleh jadwal.
  if (j.riwayat.some(x => x.keadaan === 'jalan')) return catat('lewat', 'Video giliran sebelumnya belum selesai, jadi tidak ditambah.');
  if (!bacaKunci()) return catat('gagal', 'Kunci Gemini belum dipasang.');
  const k = lanjutan(j, bacaBuku(r)), id = tambahAntrean({ daftar: Array.from({ length: j.banyak }, () => k === 'lanjut' ? { lanjut: true } : k ? { seri: k } : { sendiri: true }), ...j.pilihan, bersuara: j.pilihan.bersuara, dasar: j.dasar, jadwal: g.hari }, r); return id.length ? catat('jalan', '', id) : catat('gagal', 'Antreannya tidak bisa diisi.');
};
let jam = null; export const mulaiJadwal = () => { const jalan = () => { for (const r of daftarIdRuang()) try { detakJadwal(undefined, r); } catch (e) { catatSalah('jadwal', e.message); } }; clearInterval(jam); jam = setInterval(jalan, 30000); setTimeout(jalan, 4000); }; // 30 detik sekali, supaya tetap benar sesudah laptop bangun dari tidur

// ---------- pemakaian Gemini ----------
export const perkiraan = (j, daftar) => { const m = daftar.filter(x => x.keadaan === 'selesai' && x.otomatis && x.minta > 0 && (!j.pilihan.bersuara || (x.layanan || 'gemini') === bacaLayanan().layanan)).slice(-5).map(x => x.minta), suara = j.pilihan.bersuara && bacaLayanan().layanan === 'gemini' ? { d15: 1, d30: 2, d50: 3, d60: 3, d90: 4, d120: 6, d180: 8 }[j.pilihan.panjang] || 3 : 0, kecil = 1 + suara + (j.pilihan.teliti ? (suara ? 3 : 2) : 0), besar = 3 + suara * 2 + (j.pilihan.teliti ? 7 : 0); return m.length ? { dari: Math.min(...m) * j.banyak, sampai: Math.max(...m) * j.banyak, nyata: true } : { dari: kecil * j.banyak, sampai: besar * j.banyak, nyata: false }; };

// Huruf ElevenLabs per hari: dari video terakhir, atau dikira-kira dari panjangnya.
const hurufHarian = (j, daftar) => { const S = muatMesin(), m = daftar.filter(x => x.keadaan === 'selesai' && x.otomatis && x.huruf > 0).slice(-5).map(x => x.huruf); return (m.length ? Math.max(...m) : S.hurufEleven(bacaLayanan().model, S.kiraHuruf(j.pilihan.panjang))) * j.banyak; };

// ---------- buka sendiri saat Windows menyala ----------
const STARTUP = () => process.platform === 'win32' && process.env.APPDATA ? path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'dimotion.cmd') : '';
const lokal = f => { const l = process.env.LOCALAPPDATA || ''; return l && f.toLowerCase().startsWith(l.toLowerCase() + '\\') ? '%LOCALAPPDATA%' + f.slice(l.length) : f; }; // tanpa nama akun, supaya huruf apa pun di dalamnya aman
export const bukaSendiri = nyala => { const f = STARTUP(); if (!f) return null; if (nyala === true) { const bat = lokal(fileURLToPath(new URL('./Mulai dimotion.bat', import.meta.url))); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '@echo off\r\nif not exist "' + bat + '" exit\r\nset "TANPA_BUKA=1"\r\nstart "dimotion" /min "' + bat + '"\r\n'); } if (nyala === false) fs.rmSync(f, { force: true }); return fs.existsSync(f); };

// ---------- dipakai server ----------
export const isiJadwal = (kini, r = UMUM) => { const j = bacaJadwal(r), a = isiAntrean(r), menit = kiraLama(a.daftar, j.banyak), eleven = j.pilihan.bersuara && bacaLayanan().layanan === 'eleven', g = giliran(j, kini || new Date(), menit), b = g.berikut || g.sekarang; return { nyala: j.nyala, jam: j.jam, hari: j.hari, cerita: j.cerita, banyak: j.banyak, pilihan: j.pilihan, mati: j.mati, menit, berikut: b ? { mulai: b.mulai.toISOString(), siap: b.siap.toISOString() } : null, riwayat: j.riwayat.slice(-5).reverse(), kira: Object.assign(perkiraan(j, a.daftar), { huruf: eleven ? hurufHarian(j, a.daftar) : 0 }), bukaSendiri: bukaSendiri() }; };
export const ubahJadwal = (m, kini, r = UMUM) => {
  kini = kini || new Date(); const j = bacaJadwal(r), n = rapi(Object.assign({}, j, Object.fromEntries(['nyala', 'jam', 'hari', 'cerita', 'banyak'].filter(k => m[k] !== undefined).map(k => [k, m[k]])), m.pilihan ? { pilihan: Object.fromEntries(PILIHAN.map(k => [k, m.pilihan[k]])) } : {}, m.dasar && typeof m.dasar === 'object' ? { dasar: m.dasar } : {}));
  // Baru dinyalakan atau jamnya diganti: giliran yang jam siapnya sudah lewat hari ini tidak langsung dikerjakan.
  if (n.nyala && !j.nyala) n.sejak = n.riwayat.length ? n.riwayat[n.riwayat.length - 1].tanggal : ''; // kegagalan sebelum dinyalakan lagi tidak dihitung
  if (n.nyala && (!j.nyala || n.jam !== j.jam || n.hari !== j.hari)) { n.mati = ''; const hari = kunciHari(kini); if (jamPada(kini, n.jam) <= kini) { if (n.terakhir < hari) n.terakhir = hari; } else if (n.terakhir === hari && !n.riwayat.some(x => x.tanggal === hari)) n.terakhir = ''; } if (typeof m.bukaSendiri === 'boolean') bukaSendiri(m.bukaSendiri); simpan(n, r); return isiJadwal(kini, r);
};
