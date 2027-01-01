// dimotion: antrean dari topik sampai MP4. Satu klik adalah antrean berisi satu.
// Tiap pekerjaan disimpan sebagai berkas, jadi tetap ada setelah dimotion ditutup, dan dilanjutkan dari langkah yang belum selesai.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bacaKunci, bacaLayanan, buatSuara as _buatSuara, berkasSuara as _berkasSuara, rumah } from './suara-api.mjs';
import { isiEleven as _isiEleven } from './eleven.mjs';
import { aturCerita as _aturCerita } from './atur-api.mjs';
import { muatMesin, siapkanFolder as _siapkanFolder, render as _render, campur as _campur, lengkapi as _lengkapi, hookTerakhir, namaBebas, pindah, status as _status } from './film.mjs';
import { UMUM, dataRuang, hasilRuang, urlHasil, daftarIdRuang } from './ruang.mjs';
import { catatSalah } from './periksa.mjs';
import { tanyaNilai as _tanyaNilai, periksaSuara as _periksaSuara, periksaGambar as _periksaGambar, cekVideo as _cekVideo } from './nilai.mjs';

const FOLDER = (r = UMUM) => path.join(dataRuang(r), 'antrean'), PEMAIN = (r = UMUM) => path.join(dataRuang(r), 'pemain.json'), BUKU = (r = UMUM) => path.join(dataRuang(r), 'cerita.json'), JEDA = () => path.join(rumah(), 'antrean', '_jeda.json');
const tulis = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.baru', JSON.stringify(o)); fs.renameSync(f + '.baru', f); };
const baca = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const LANGKAH = ['naskah', 'latar', 'suara', 'video', 'sampul'];
let kerja = new Map(), jeda = null, kini = null, jam = null;
// Langkah luar (jaringan, ffmpeg, berkas hasil) bisa diganti lewat alat saat diuji; produksi tetap memakai aslinya.
export const alat = { status: _status, siapkanFolder: _siapkanFolder, campur: _campur, render: _render, lengkapi: _lengkapi, cekVideo: _cekVideo, buatSuara: _buatSuara, berkasSuara: _berkasSuara, aturCerita: _aturCerita, isiEleven: _isiEleven, tanyaNilai: _tanyaNilai, periksaSuara: _periksaSuara, periksaGambar: _periksaGambar };
const status = (...a) => alat.status(...a), siapkanFolder = (...a) => alat.siapkanFolder(...a), campur = (...a) => alat.campur(...a), render = (...a) => alat.render(...a), lengkapi = (...a) => alat.lengkapi(...a), cekVideo = (...a) => alat.cekVideo(...a), buatSuara = (...a) => alat.buatSuara(...a), berkasSuara = (...a) => alat.berkasSuara(...a), aturCerita = (...a) => alat.aturCerita(...a), isiEleven = (...a) => alat.isiEleven(...a), tanyaNilai = (...a) => alat.tanyaNilai(...a), periksaSuara = (...a) => alat.periksaSuara(...a), periksaGambar = (...a) => alat.periksaGambar(...a);

// Jatah harian Google terisi lagi tengah malam waktu Pasifik.
export const jamJatah = () => { const n = new Date(), v = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(n).map(x => [x.type, +x.value])); return new Date(n.getTime() + (1440 - v.hour * 60 - v.minute + 5) * 6e4).toISOString(); };
const simpan = j => tulis(path.join(FOLDER(j.ruang || UMUM), j.id + '.json'), j);
const urut = () => [...kerja.values()].sort((a, b) => a.urut - b.urut);
const setJeda = o => { jeda = o; if (o) tulis(JEDA(), o); else fs.rmSync(JEDA(), { force: true }); clearTimeout(jam); if (o && o.sampai) jam = setTimeout(() => { setJeda(null); jalankan(); }, Math.max(1000, Math.min(2 ** 31 - 1, new Date(o.sampai) - Date.now()))); if (jam && jam.unref) jam.unref(); };

// ---------- pemain tetap ----------
export const bacaPemain = (r = UMUM) => { const S = muatMesin(), q = baca(PEMAIN(r)), o = {}; if (!q) return o; const a = Object.values(q); for (let i = 0; i < a.length; i += 40) try { for (const c of S.bersih({ tokoh: a.slice(i, i + 40), adegan: [] }).tokoh) o[c.name.toLowerCase()] = c; } catch { } return o; };
const tambahPemain = (o, timpa, r = UMUM) => { const S = muatMesin(), k = bacaPemain(r); let ada = false; for (const c of o) { const n = String(c.name || '').toLowerCase(); if (n && !/^tokoh \d+$/.test(n) && (timpa || !k[n])) { const b = S.salinPemain(c); if (!b.suaraEleven && k[n] && k[n].suaraEleven) { b.suaraEleven = k[n].suaraEleven; b.namaEleven = k[n].namaEleven; } k[n] = b; ada = true; } } if (ada) tulis(PEMAIN(r), Object.fromEntries(Object.entries(k).slice(-200))); };
export const hapusPemain = (nama, r = UMUM) => { const k = bacaPemain(r), n = String(nama || '').toLowerCase(); if (Object.hasOwn(k, n)) { delete k[n]; tulis(PEMAIN(r), k); } return k; };

// Suara ElevenLabs yang baru dipilih ikut diingat, supaya tokoh seri bersuara sama di episode berikutnya.
const ingatEleven = (tokoh, nama, r = UMUM) => { const k = bacaPemain(r); let ada = false; for (const c of tokoh) { const x = k[c.name.toLowerCase()]; if (x && nama.includes(c.name) && c.suaraEleven && x.suaraEleven !== c.suaraEleven) { x.suaraEleven = c.suaraEleven; x.namaEleven = c.namaEleven; ada = true; } } if (ada) tulis(PEMAIN(r), k); };

// ---------- buku cerita: yang sudah dibuat, dan keadaan tiap seri ----------
export const bacaBuku = (r = UMUM) => { const S = muatMesin(); try { return S.rapiBuku(baca(BUKU(r))); } catch { return S.rapiBuku(null); } };
// Buku yang gagal ditulis tidak boleh menggagalkan videonya.
const ubahBuku = (f, r = UMUM) => { try { const b = bacaBuku(r); const hasil = f(b, muatMesin()); if (hasil !== false) tulis(BUKU(r), b); return hasil; } catch (e) { catatSalah('buku cerita', e.message); } };
export const putusTamu = (d, r = UMUM) => { const hasil = ubahBuku((b, S) => S.putusTamu(b, d), r); if (hasil === undefined) throw new Error('Catatan tamu belum tersimpan.'); return hasil; };
export const catatKeBuku = (p, id, r = UMUM) => ubahBuku((b, S) => S.catatBuku(b, S.bersih(p), id), r);
const gantiEpisode = (j, pulihkan) => {
  const r = j.ruang || UMUM;
  const ok = ubahBuku((b, S) => {
    const p = S.bersih(pulihkan ? j.asli : j.proyek), k = p.seri.toLowerCase(), seri = b.seri[k], tamu = j.asli.ingatan?.tamu, asal = tamu?.seri;
    if (!pulihkan && tamu) {
      // Ekspor dari editor dan ulang suara mengganti id catatannya, jadi cari juga lewat episodenya.
      const x = b.seri[asal]?.tamu?.find(y => y.id === j.dari || y.episode === (p.episode || 1) && y.seri.toLowerCase() === k && y.nama.toLowerCase() === tamu.nama.toLowerCase());
      if (x) x.id = j.dari;
      if (x && !j.asliTamu) { j.asliTamu = { asal, nama: x.nama, keadaan: x.keadaan, catatan: x.catatan }; simpan(j); }
    }
    S.cabutBuku(b, pulihkan ? j.id : j.dari);
    S.catatBuku(b, p, pulihkan ? j.dari : j.id);
    // Mencabut episode satu-satunya ikut menghapus catatan dari seri lain.
    if (seri?.tamu && b.seri[k]) b.seri[k].tamu = seri.tamu;
    if (pulihkan && j.asliTamu) {
      const t = j.asliTamu, x = b.seri[t.asal]?.tamu?.find(y => y.id === j.dari && y.nama === t.nama);
      if (x) { x.keadaan = t.keadaan; x.catatan = t.catatan; }
    }
    return true;
  }, r);
  if (!ok && pulihkan) throw new Error('Penggantian episode belum tersimpan di buku cerita.');
};
export const catatTayang = (kunci, n, r = UMUM) => { let ada = false; const S = muatMesin(), v = typeof n === 'string' ? S.bacaTayang(n) : n; if (Number.isNaN(v)) throw new Error('Angkanya tidak terbaca. Contohnya 12.345 atau 12 rb.'); ubahBuku((b, S) => { ada = S.isiTayang(b, kunci, v); }, r); return ada; }; // jumlah tayangan diisi tangan dari Instagram
export const lupakanSeri = (k, r = UMUM) => ubahBuku(b => { delete b.seri[k]; }, r); // ceritanya tetap diingat, supaya tidak dibuat dua kali

// ---------- ditinjau: disetujui, atau diminta ulang ----------
const TINJAU = (r = UMUM) => path.join(dataRuang(r), 'tinjau.json'), HITUNG = () => path.join(rumah(), 'ulang.json');
export const bacaTinjau = (r = UMUM) => { const q = baca(TINJAU(r)); return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; };
export const tinjauVideo = (nama, o, r = UMUM) => { const t = bacaTinjau(r); delete t[nama]; if (o) t[nama] = { keadaan: o.keadaan === 'ulang' ? 'ulang' : 'setuju', catatan: String(o.catatan || '').slice(0, 300), waktu: new Date().toISOString() }; tulis(TINJAU(r), Object.fromEntries(Object.entries(t).slice(-600))); };
export const BATAS_ULANG = { perVideo: 3, perHari: 6, coba: 2 }; // supaya permintaan dari HP tidak menghabiskan jatah Gemini
const hariIni = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const terpakai = () => { const q = baca(HITUNG()); return q && q.hari === hariIni() ? q.n | 0 : 0; };
const bisaUlang = j => { const p = j.proyek, ada = !!(p && j.hasil); return { suara: ada && !j.hasil.mainan, cerita: ada && (j.jenis === 'topik' || j.jenis === 'proyek' && !!p.ingatan) }; }; // naskah yang ditulis sendiri tidak diubah AI
export const ulangVideo = (id, m) => {
  const j = kerja.get(id), S = muatMesin(), bagian = m.bagian === 'suara' ? 'suara' : 'cerita'; if (!j || !j.hasil || !bisaUlang(j)[bagian]) throw new Error('Video ini tidak bisa diulang dari sini.'); if (!bacaKunci(bagian === 'suara' ? bacaLayanan().layanan : 'gemini')) throw new Error(`Kunci ${bagian === 'suara' && bacaLayanan().layanan === 'eleven' ? 'ElevenLabs' : 'Gemini'} belum terpasang di laptop.`);
  if ([...kerja.values()].some(x => x.dari === id && ['jalan', 'menunggu'].includes(x.keadaan))) throw new Error('Video ini sedang diulang.'); const ke = (j.ulangKe || 0) + [...kerja.values()].filter(x => x.dari === id).length + 1; if (ke > BATAS_ULANG.perVideo) throw new Error(`Video ini sudah diulang ${BATAS_ULANG.perVideo} kali. Ubah naskahnya di laptop.`); const n = terpakai(); if (n >= BATAS_ULANG.perHari) throw new Error(`Sudah ${n} kali minta ulang hari ini. Lanjutkan besok, supaya jatahnya tidak habis.`);
  const r = j.ruang || UMUM, catatan = String(m.catatan || '').trim().slice(0, 300), depan = urut().filter(x => x.keadaan === 'menunggu').map(x => x.urut), b = { id: crypto.randomBytes(6).toString('hex'), ruang: r, urut: depan.length ? Math.min(...depan) - .001 : Math.max(0, ...[...kerja.values()].map(x => x.urut)) + 1, dibuat: new Date().toISOString(), keadaan: 'menunggu', langkah: '', maju: 0, mutu: j.mutu, mainan: false, teliti: j.teliti !== false, jadwal: '', dasar: j.dasar || {}, cek: [], dari: id, ulangKe: ke, judul: j.judul, jenis: j.jenis };
  if (bagian === 'suara') { b.jenis = j.jenis; b.data = j.data || {}; b.proyek = JSON.parse(JSON.stringify(j.proyek)); b.sejak = Date.now(); b.cek = j.cek || []; if (j.periksa && j.periksa.gambar) b.periksa = { naskah: j.periksa.naskah, nilai: j.periksa.nilai, gambar: j.periksa.gambar, diganti: j.periksa.diganti }; }
  else { const d = j.data || {}; b.jenis = 'topik'; b.asli = j.proyek; b.data = { panjang: d.panjang || 'd50', nada: d.nada || '', ajakan: d.ajakan || 'tanpa', sumber: d.sumber, ide: d.ide || '', ulang: true, catatan }; }
  tulis(HITUNG(), { hari: hariIni(), n: n + 1 }); kerja.set(b.id, b); simpan(b); tinjauVideo(j.hasil.nama, { keadaan: 'ulang', catatan }, r); jalankan(); return b.id;
};

// ---------- mengerjakan ----------
class Henti extends Error { }
const cekHenti = j => { if (j.henti) throw new Henti('dihentikan'); };
const mulaiLangkah = (j, l) => { j.langkah = l; j.maju = 0; j.info = ''; simpan(j); };
const kerjakan = async j => {
  const S = muatMesin(), r = j.ruang || UMUM, dirHasil = hasilRuang(r), dirRumah = dataRuang(r), hitung = (n, huruf) => { j.minta = (j.minta || 0) + (n === undefined ? 1 : n || 0); if (huruf) j.huruf = (j.huruf || 0) + huruf; }, teliti = () => !!j.teliti && !!bacaKunci(), info = t => { j.info = t; };
  if (!j.proyek) {
    mulaiLangkah(j, 'naskah'); const pemain = bacaPemain(r), dasar = S.bersih(Object.assign(S.proyekBaru(' '), j.dasar)); let q = dasar, cek = [];
    if (j.jenis === 'topik') {
      const buku = bacaBuku(r); if (j.data.lanjutTerakhir && !j.data.kunciSeri && !j.data.sendiri) { if (j.data.induk) { const p0 = kerja.get(j.data.induk); if (p0 && p0.proyek && p0.proyek.seri) j.data.kunciSeri = p0.proyek.seri.toLowerCase(); else throw new Error('Episode 1 belum jadi, jadi episode lanjutannya tidak bisa dibuat.'); } else { const x = S.seriBuku(buku).find(y => !y.selesai); if (x) j.data.kunciSeri = x.kunci; else j.data.sendiri = true; } }
      const tambah = j.data.ulang ? S.dataUlang(buku, j.asli, j.data.catatan) : j.data.kunciSeri ? S.dataLanjut(buku, j.data.kunciSeri) : j.data.sendiri ? S.dataSendiri(buku, undefined, j.data.nada) : {}; if (!tambah) throw new Error('Serinya sudah tidak ada di daftar.');
      const tamu = j.data.ulang ? j.asli.ingatan?.tamu : j.data.tamu;
      if (j.data.tamu && !j.data.ulang) tambah.tamu = S.dataTamu(buku, tamu.seri, tamu.nama, j.data.kunciSeri);
      const kecil = (j.data.ide || '').toLowerCase(), pemeran = tambah.lanjut || tambah.ulang ? Object.fromEntries((tambah.ulang ? j.asli : buku.seri[j.data.kunciSeri]).tokoh.map(c => [c.name.toLowerCase(), S.salinPemain(c)])) : {};
      if (tambah.tamu) { const t = tambah.tamu, c = buku.seri[t.seri].tokoh.find(x => x.name === t.nama); pemeran[t.nama.toLowerCase()] = S.salinPemain(c); }
      for (const n in pemeran) if (pemain[n]) pemeran[n] = pemain[n]; Object.assign(pemain, pemeran);
      const data = Object.assign({}, j.data, tambah, { mode: 'ide', ide: [tambah.ide, j.data.ide].filter(Boolean).join('\n'), hindari: hookTerakhir(dirRumah), adegan: [], tetap: S.tokohTetap(Object.values(pemain).filter(c => pemeran[c.name.toLowerCase()] || kecil.includes(c.name.toLowerCase()))) });
      if (!tambah.tamu) delete data.tamu;
      const h = await S.tulisAi({ data, dasar, pemain, buku, tanya: async d => { const x = await aturCerita(S, d); hitung(x.permintaan); return x.jawaban; }, batal: () => j.henti, nilai: teliti() && (async m => { info('AI lain membaca ulang naskahnya'); return tanyaNilai(S, m, hitung); }) }); q = h.q; cek = S.cekFakta(h.j); info(''); if (h.nilai) { j.periksa = { naskah: h.nilai.lewat ? 'lewat' : h.nilai.diperbaiki ? 'diperbaiki' : 'baik', nilai: h.nilai.rata || 0 }; if (h.nilai.lewat) catatSalah('periksa naskah', h.nilai.lewat); if (h.nilai.aman === false && !h.nilai.diperbaiki) cek.push('Menurut AI pemeriksa, ada bagian yang bisa menyinggung. ' + h.nilai.saran.slice(0, 120)); }
      if (tamu && (!data.tamu || !q.adegan.some(a => S.hadir(a).some(n => n.toLowerCase() === tamu.nama.toLowerCase())))) {
        if (q.ingatan) delete q.ingatan.tamu;
        j.catatan = tamu.nama + ' tidak jadi muncul di episode ini.';
      }
    } else {
      const h = S.siapkanNaskah(dasar, j.data.naskah, pemain); if (!h.jml) throw new Error('Tidak ada dialog yang terbaca di naskahnya.'); q = h.p;
      if (j.data.pakaiAi !== false && bacaKunci()) try { const b = JSON.parse(JSON.stringify(q)); if (S.pakaiJawaban(b, (await aturCerita(S, S.dataAtur(q)).then(x => { hitung(x.permintaan); return x.jawaban; })), 'naskah', pemain)) q = b; } catch (e) { if (['kunci', 'jatah', 'cepat', 'jaringan'].includes(e.kode)) throw e; j.catatan = 'Tokoh dan emosinya ditebak dimotion, karena jawaban AI tidak terbaca.'; }
    }
    if (Object.hasOwn(S.MUSIK, j.dasar.musik)) { q.musik = j.dasar.musik; S.tandai(q, 'musik', 't'); }
    for (const a of q.adegan) { delete a.tulis; delete a.arah; delete a.tetap; } j.proyek = S.bersih(q); j.cek = cek; j.judul = j.proyek.judul; simpan(j); tambahPemain(j.proyek.tokoh, false, r); if (j.jenis === 'topik') { if (j.data.ulang) gantiEpisode(j, false); else catatKeBuku(j.proyek, j.id, r); }
  }
  cekHenti(j); const p = S.lengkapiTokoh(j.proyek), semua = p.adegan.flatMap(a => a.baris), suara = {}, atur = bacaLayanan();
  for (const a of p.adegan) a.latar = S.latarLama(a); // antrean dari versi lama masih menyimpan kunci latar
  // Latar dirancang dari naskah yang sudah jadi. Masalah kunci, jatah, atau jaringan menjeda antrean, bukan menghasilkan gambar yang salah.
  const rancang = S.dataLatar(p);
  if (rancang) {
    if (bacaKunci() && !(j.jenis === 'naskah' && j.data.pakaiAi === false)) {
      mulaiLangkah(j, 'latar');
      try { const x = await aturCerita(S, rancang); hitung(x.permintaan); if (!S.pasangLatar(p, x.jawaban)) throw new Error('Rancangan latarnya tidak terbaca.'); }
      catch (e) { if (['kunci', 'jatah', 'cepat', 'jaringan'].includes(e.kode)) throw e; j.catatan = (j.catatan ? j.catatan + ' ' : '') + 'AI gagal merancang latarnya, jadi dipakai latar bawaan atau polos.'; }
    }
    S.latarCadangan(p); simpan(j); cekHenti(j);
  }
  // Naskah dari editor membawa pilihannya sendiri. Selain itu, termasuk seri, jadwal, dan minta ulang dari HP, mengikuti pilihan di komputer ini.
  if (j.jenis !== 'proyek' || j.dari || !p.layananSuara || !bacaKunci(p.layananSuara)) p.layananSuara = atur.layanan; if (p.layananSuara === 'eleven') p.modelEleven = atur.model; const eleven = p.layananSuara === 'eleven', namaLayanan = eleven ? 'ElevenLabs' : 'Google';
  let minta = S.semuaMinta(p); j.jumlah = Object.keys(minta).length;
  if (!j.mainan && bacaKunci(p.layananSuara)) {
    mulaiLangkah(j, 'suara'); j.layanan = p.layananSuara; const daftar = () => semua.filter(l => minta[l.id]).map(l => ({ id: l.id, minta: minta[l.id] }));
    const pasang = async hilang => { const d = await isiEleven(!!hilang), nama = S.pasangEleven(p, d.suara, hilang); if (nama.length) { j.proyek = S.bersih(p); ingatEleven(p.tokoh, nama, r); minta = S.semuaMinta(p); simpan(j); } return nama; };
    try {
      if (eleven) { info('Memilih suara tokohnya'); await pasang(); minta = S.semuaMinta(p); info(''); } let h, sudah = 0;
      for (let coba = 0; ; coba++) try { h = await buatSuara({ S, baris: daftar(), cara: p.caraSuara || 'hemat', sejak: j.sejak, batal: () => j.henti, kabari: k => { j.jadi = Object.keys(k.jadi).length; j.maju = j.jadi / Math.max(1, j.jumlah); j.info = k.tunggu ? `${namaLayanan} meminta jeda ${k.tunggu} detik` : ''; sudah = k.huruf || 0; } }); break; }
      catch (e) { if (sudah) { hitung(0, sudah); sudah = 0; } if (!eleven || coba > 2 || !e.idSuara || !['suara-hilang', 'paket'].includes(e.kode) || e.kode === 'paket' && (await isiEleven().catch(() => ({ gratis: true }))).gratis) throw e; const n = await pasang([e.idSuara]); if (!n.length) throw e; const bicara = n.filter(x => semua.some(b => b.siapa.toLowerCase() === x.toLowerCase())); if (bicara.length) j.catatan = (j.catatan ? j.catatan + ' ' : '') + `Suara ElevenLabs untuk ${bicara.join(' dan ')} sudah tidak bisa dipakai, jadi diganti dengan suara lain.`; } // suara yang dihapus dari Voice Library
      for (const id in h.jadi) suara[id] = berkasSuara(h.jadi[id]); if (eleven) hitung(0, h.huruf); else hitung(h.permintaan);
      if (teliti() && !(j.periksa || {}).suara) { info('Mendengarkan lagi suaranya'); const x = await periksaSuara({ S, baris: daftar(), suara, batal: () => j.henti, hitung }); info(''); if (x.lewat) catatSalah('periksa suara', x.lewat); j.periksa = Object.assign({}, j.periksa, { suara: x.ulang ? 'diulang' : x.dengar ? 'baik' : 'lewat', diulang: x.ulang }); simpan(j); }
    } catch (e) { if (e.kode === 'batal') throw new Henti('dihentikan'); if (['jatah', 'paket', 'izin-eleven', 'kunci'].includes(e.kode)) e.suara = true; throw e; }
  }
  cekHenti(j);
  if (!j.hasil || !fs.existsSync(path.join(dirHasil, j.hasil.nama))) {
    mulaiLangkah(j, 'video'); let { d } = siapkanFolder(p, {});
    try {
      j.info = 'Mencampur suara'; let klip = await campur(p, suara, path.join(d, 'suara.wav')); j.info = '';
      if (teliti() && (j.jenis === 'topik' || j.jenis === 'proyek' || (j.jenis === 'naskah' && j.data.pakaiAi !== false)) && !(j.periksa || {}).gambar) { info('Melihat potongan gambarnya'); const x = await periksaGambar({ S, p, klip, hitung }); if (x.lewat) catatSalah('periksa gambar', x.lewat); j.periksa = Object.assign({}, j.periksa, { gambar: x.ubah ? 'diganti' : x.lewat ? 'lewat' : 'baik', diganti: x.ubah }); if (x.ubah) { j.proyek = S.bersih(p); klip = await campur(p, suara, path.join(d, 'suara.wav')); } info(''); simpan(j); cekHenti(j); }
      const f2 = siapkanFolder(p, klip); fs.renameSync(path.join(d, 'suara.wav'), path.join(f2.d, 'suara.wav'));
      try { cekHenti(j); const jadi = path.join(f2.d, 'film.mp4'), h = render(f2.d, jadi, j.mutu, v => j.maju = v); j.pr = () => h.pr && h.pr.kill(); try { await h.janji; } catch (e) { cekHenti(j); throw e; } finally { delete j.pr; } cekHenti(j); const rusak = await cekVideo(jadi, f2.al.dur); if (rusak) { catatSalah('periksa video', rusak); if (!j.ulangVideo) { j.ulangVideo = true; simpan(j); throw Object.assign(new Error('Video yang jadi rusak: ' + rusak + '.'), { kode: 'ulang' }); } throw new Error('Videonya rusak dua kali: ' + rusak + '. Buka Periksa dimotion di tab Setelan, lalu kirim laporannya.'); } const nama = namaBebas(p.judul, dirHasil); pindah(jadi, path.join(dirHasil, nama)); tinjauVideo(nama, null, r); j.hasil = { nama, klip, detik: Math.round(f2.al.dur), mainan: !Object.keys(suara).length }; simpan(j); }
      finally { fs.rmSync(f2.d, { recursive: true, force: true }); }
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  mulaiLangkah(j, 'sampul'); const l = await lengkapi(S, p, j.hasil.klip || {}, j.hasil.nama, dirHasil, dirRumah); if (l.gagalSampul) catatSalah('sampul', l.gagalSampul); Object.assign(j.hasil, { sampul: l.sampul, caption: l.caption }); delete j.hasil.klip;
  catatKeBuku(j.proyek, j.id, r); j.keadaan = 'selesai'; j.langkah = ''; j.selesai = new Date().toISOString(); simpan(j);
};
// Masalah yang akan mengenai semua antrean menghentikan antreannya. Masalah pada satu video hanya melewati video itu.
const JEDAKAN = { kunci: 0, 'izin-eleven': 0, paket: 0, jatah: 'jatah', cepat: 2, jaringan: 3, server: 5, mesin: 0 };
const jalankan = async () => {
  if (kini) return;
  while (!jeda) {
    const j = urut().find(x => x.keadaan === 'menunggu'); if (!j) return; kini = j; const utuh = !j.proyek && !j.minta, t0 = Date.now(); j.keadaan = 'jalan'; j.salah = null; j.henti = false;
    try { const s = status(); if (!s.siap) throw Object.assign(new Error('bloodmotion atau ffmpeg belum terpasang di komputer ini.'), { kode: 'mesin' }); await kerjakan(j); if (utuh) { j.lama = Math.round((Date.now() - t0) / 1000); simpan(j); } }
    catch (e) {
      if (e instanceof Henti) { j.keadaan = 'dihentikan'; } else {
        catatSalah('antrean ' + (j.langkah || 'mulai'), (e.kode ? e.kode + ': ' : '') + e.message);
        if (e.kode === 'ulang') j.keadaan = 'menunggu';
        else if (e.kode in JEDAKAN) { const m = JEDAKAN[e.kode]; j.keadaan = 'menunggu'; setJeda({ kode: e.kode, teks: e.message, suara: !!e.suara, layanan: e.layanan || 'gemini', id: j.id, sampai: m === 'jatah' ? e.layanan === 'eleven' ? e.sampai || '' : jamJatah() : m ? new Date(Date.now() + m * 6e4 * (+process.env.DIMOTION_TUNGGU || 1)).toISOString() : '' }); }
        else { j.keadaan = 'gagal'; j.salah = { kode: e.kode || '', teks: e.message, layanan: e.layanan || '' }; }
      }
      if (j.henti) { j.keadaan = 'dihentikan'; j.henti = false; } if (kerja.has(j.id)) simpan(j);
    } finally { kini = null; }
  }
};

// ---------- dipakai server ----------
export const mulaiAntrean = () => {
  for (const r of daftarIdRuang()) {
    try { for (const f of fs.readdirSync(FOLDER(r))) if (/^[0-9a-f]{12}\.json$/.test(f)) { const j = baca(path.join(FOLDER(r), f)); if (!j || !j.id) continue; j.ruang = r; if (j.keadaan === 'jalan') j.keadaan = 'menunggu'; j.henti = false; kerja.set(j.id, j); } } catch { }
  }
  const q = baca(JEDA()); if (q && !(q.sampai && new Date(q.sampai) <= new Date()) && q.kode !== 'mesin') setJeda(q); else if (q) setJeda(null); jalankan();
};
export const tambahAntrean = (m, r = UMUM) => {
  const S = muatMesin(), t = (x, n) => String(x || '').slice(0, n), d = (D, x) => Object.prototype.hasOwnProperty.call(D, x) ? x : '', ids = []; const daftar = (Array.isArray(m.daftar) ? m.daftar : []).slice(0, 30);
  if (m.pemain && typeof m.pemain === 'object') try { const a = Object.values(m.pemain).slice(0, 200); for (let i = 0; i < a.length; i += 40) tambahPemain(S.bersih({ tokoh: a.slice(i, i + 40), adegan: [] }).tokoh, true, r); } catch { }
  const b = m.dasar && typeof m.dasar === 'object' ? m.dasar : {}, dasar = {}; for (const k of ['akun', 'musik', 'lagu', 'dinamis', 'volEfek', 'volMusik', 'tempo', 'modelSuara', 'caraSuara', 'suaraNarator', 'suaraNaratorApi', 'suaraNaratorEleven', 'namaNaratorEleven', 'gayaNarator', 'nadaNarator']) if (b[k] !== undefined) dasar[k] = b[k];
  let no = Math.max(0, ...[...kerja.values()].map(x => x.urut)); for (const x of daftar) {
    const j = { id: crypto.randomBytes(6).toString('hex'), ruang: r, urut: ++no, dibuat: new Date().toISOString(), keadaan: 'menunggu', langkah: '', maju: 0, mutu: ['draft', 'standard', 'high'].includes(m.mutu) ? m.mutu : 'standard', mainan: m.bersuara === false, teliti: m.teliti !== false, jadwal: /^\d{4}-\d\d-\d\d$/.test(m.jadwal) ? m.jadwal : '', dasar, cek: [] };
    if (x.proyek) { j.jenis = 'proyek'; j.data = {}; j.proyek = S.bersih(x.proyek); j.judul = j.proyek.judul; j.cek = (Array.isArray(x.cek) ? x.cek : []).slice(0, 8).map(y => t(y, 160)); if (!j.proyek.adegan.some(a => a.baris.length)) continue; }
    else if (x.naskah) { j.jenis = 'naskah'; j.data = { naskah: t(x.naskah, 12000), pakaiAi: x.pakaiAi !== false }; j.judul = t(x.naskah.trim().split('\n')[0], 80); if (!j.data.naskah.trim()) continue; }
    else { j.jenis = 'topik'; j.data = { ide: t(x.ide, 6000).trim(), panjang: d(S.PANJANG, m.panjang), nada: d(S.NADA_CERITA, m.nada), ajakan: d(S.AJAKAN, m.ajakan) || 'tanpa', akhir: d(S.AKHIR, x.akhir || m.akhir) || 'bersambung', bentuk: x.sumber ? 'fakta' : d(S.BENTUK, m.bentuk) || S.bentukTopik(String(x.ide || ''), null) }; if (x.totalEpisode > 1) j.data.totalEpisode = Math.min(20, x.totalEpisode | 0); if (x.sumber) { const s = S.rapiSumber(x.sumber); if (s) j.data.sumber = Object.assign(s, { isi: t(x.sumber.isi, 9500) }); } j.judul = t(j.data.ide, 80);
      if (x.seri) { const buku = bacaBuku(r); if (typeof x.seri !== 'string' || !Object.hasOwn(buku.seri, x.seri)) continue; const s = buku.seri[x.seri]; j.data.kunciSeri = x.seri;
        if (x.tamu) { const t = S.dataTamu(buku, x.tamu.seri, x.tamu.nama, x.seri); if (t) j.data.tamu = { seri: t.seri, nama: t.nama }; else if (typeof x.tamu.nama === 'string') j.catatan = x.tamu.nama.slice(0, 28) + ' tidak jadi muncul di episode ini.'; }
        j.data.bentuk = 'cerita'; if (x.tamat) j.data.akhir = 'tamat'; else j.data.akhir = 'bersambung'; j.judul = s.nama + ', episode berikutnya'; }
      else if (x.lanjut) { j.data.lanjutTerakhir = true; j.data.bentuk = 'cerita'; j.data.akhir = x.tamat ? 'tamat' : 'bersambung'; if (x.serangkai && ids[0]) j.data.induk = ids[0]; j.judul = x.totalEpisode > 1 && x.episode ? (t(x.ide, 55) || 'Cerita baru') + ' (Ep ' + x.episode + '/' + j.data.totalEpisode + ')' : 'Episode berikutnya'; }
      else if (x.sendiri) { j.data.sendiri = true; j.data.bentuk = 'cerita'; if (j.data.totalEpisode > 1) j.judul = 'Cerita baru (Ep 1/' + j.data.totalEpisode + ')'; else j.judul = 'Cerita baru'; }
      else if (!j.data.ide) continue;
      else if (j.data.totalEpisode > 1) j.judul = t(x.ide, 55) + ' (Ep 1/' + j.data.totalEpisode + ')'; }
    kerja.set(j.id, j); simpan(j); ids.push(j.id);
  }
  jalankan(); return ids;
};
const ringkas = tinjauan => j => { const r = j.ruang || UMUM, dirHasil = hasilRuang(r); return { id: j.id, ruang: r, jenis: j.jenis, bentuk: j.proyek && j.proyek.bentuk || j.data && j.data.bentuk || '', judul: j.judul, keadaan: j.keadaan, langkah: j.langkah, maju: j.maju || 0, info: j.info || '', jadi: j.jadi || 0, jumlah: j.jumlah || 0, salah: j.salah, cek: j.cek, periksa: j.periksa || null, minta: j.minta || 0, huruf: j.huruf || 0, layanan: j.layanan || '', catatan: j.catatan || '', seri: j.proyek && j.proyek.bentuk === 'cerita' && j.proyek.seri || '', episode: j.proyek && j.proyek.episode || 1, otomatis: !!(j.data && (j.data.sendiri || j.data.kunciSeri || j.data.lanjutTerakhir)), jadwal: j.jadwal || '', dari: j.dari || '', ulangKe: j.ulangKe || 0, selesai: j.selesai || '', bisaUlang: bisaUlang(j), tinjau: j.hasil && tinjauan[j.hasil.nama] || null, lama: j.lama || 0, henti: !!j.henti, adaNaskah: !!j.proyek, hook: j.proyek && j.proyek.hook, sumber: j.proyek && j.proyek.sumber || j.data && j.data.sumber && muatMesin().rapiSumber(j.data.sumber) || null, dibaca: j.jenis === 'proyek' || j.jenis === 'naskah', hasil: j.hasil && { nama: j.hasil.nama, url: urlHasil(r, j.hasil.nama), sampul: j.hasil.sampul || '', sampulUrl: j.hasil.sampul ? urlHasil(r, j.hasil.sampul) : '', caption: j.hasil.caption || '', detik: j.hasil.detik, mainan: j.hasil.mainan, ada: fs.existsSync(path.join(dirHasil, j.hasil.nama)) } }; };
export const isiAntrean = (r = UMUM) => ({ daftar: urut().filter(j => (j.ruang || UMUM) === r).map(ringkas(bacaTinjau(r))), jeda, langkah: LANGKAH, tempat: hasilRuang(r) });
export const proyekAntrean = id => { const j = kerja.get(id); return j && j.proyek ? { proyek: j.proyek, cek: j.cek } : null; };
export const perintahAntrean = (id, apa, hp, r = UMUM) => {
  if (id === 'semua') { if (apa === 'jeda') { setJeda({ kode: 'tangan', teks: 'Antrean dijeda. Video yang sedang dikerjakan diselesaikan dulu.', sampai: '' }); } if (apa === 'lanjut') { setJeda(null); jalankan(); } if (apa === 'bersihkan') for (const j of urut()) if (j.keadaan === 'selesai' && (j.ruang || UMUM) === r) { kerja.delete(j.id); fs.rmSync(path.join(FOLDER(r), j.id + '.json'), { force: true }); } return true; }
  const j = kerja.get(id); if (!j) return false;
  const jr = j.ruang || UMUM;
  if (apa === 'henti') { if (j.keadaan === 'jalan') { j.henti = true; j.pr && j.pr(); } else if (j.keadaan === 'menunggu') { j.keadaan = 'dihentikan'; simpan(j); if (jeda && jeda.id === id && !urut().some(x => x.keadaan === 'menunggu')) setJeda(null); } }
  if (hp && apa === 'lanjut') { // dari HP: jeda karena jatah tidak dilewati, dan jumlah percobaannya dibatasi
    if (j.keadaan !== 'gagal') return false; if ((j.cobaHp || 0) >= BATAS_ULANG.coba) throw new Error('Sudah dicoba lagi 2 kali. Buka dimotion di laptop untuk melihat masalahnya.'); j.cobaHp = (j.cobaHp || 0) + 1; j.keadaan = 'menunggu'; j.salah = null; simpan(j); jalankan(); return true; }
  if ((apa === 'lanjut' || apa === 'mainan') && j.keadaan !== 'jalan' && j.keadaan !== 'selesai') { if (apa === 'mainan') j.mainan = true; j.keadaan = 'menunggu'; j.salah = null; simpan(j); if (jeda) setJeda(null); jalankan(); }
  if (apa === 'hapus' && j.keadaan !== 'jalan') { if (j.proyek && !j.hasil) { if (j.asli) gantiEpisode(j, true); else ubahBuku((b, S) => S.cabutBuku(b, id), jr); } kerja.delete(id); fs.rmSync(path.join(FOLDER(jr), id + '.json'), { force: true }); if (jeda && jeda.id === id) setJeda(null); jalankan(); } // videonya tetap ada di folder hasil
  return true;
};
export const sedangBersuara = () => !!(kini && kini.langkah === 'suara');
export const layananBerganti = ke => { if (ke) for (const j of kerja.values()) if (j.keadaan === 'menunggu' && j.jenis === 'proyek' && !j.dari && j.proyek && j.proyek.layananSuara) { j.proyek.layananSuara = ke; simpan(j); } if (jeda && jeda.suara) { setJeda(null); jalankan(); } }; // kunci atau layanan suaranya baru diganti: yang tertahan karena suara dicoba lagi
export const sedangKerja = () => !!kini;
export const sedangKerjaRuang = r => !!(kini && (kini.ruang || UMUM) === r) || [...kerja.values()].some(j => (j.ruang || UMUM) === r && j.keadaan === 'jalan');
export const bersihkanAntreanRuang = r => { for (const [id, j] of kerja) if ((j.ruang || UMUM) === r) kerja.delete(id); if (jeda && jeda.id && !kerja.has(jeda.id)) setJeda(null); };
