#!/usr/bin/env node
// dimotion untuk laptop. Tanpa paket tambahan: cukup Node 20+, bloodmotion, dan ffmpeg.
//   node dimotion.mjs                                buka editornya di peramban
//   node dimotion.mjs buat naskah.txt -o video.mp4   naskah atau proyek .json langsung menjadi video
//   tambahkan --suara untuk memakai suara Gemini atau ElevenLabs, sesuai pilihan di editor (kuncinya juga dipasang di sana)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { bacaKunci, bacaLayanan, cekKunci, simpanKunci, simpanLayanan, tempatKunci, buatSuara, berkasSuara } from './suara-api.mjs';
import { isiEleven, lupakanEleven } from './eleven.mjs';
import { aturCerita } from './atur-api.mjs';
import { daftarLagu, simpanLagu, berkasLagu, bacaLagu } from './pustaka.mjs';
import { buatMusik, musikSibuk } from './musik-api.mjs';
import { muatFoley, folderFoley, daftarFoley, berkasFoley } from './foley.mjs';

import { SINI, HASIL, MESIN, WIN, cari, ffmpegAda, status, muatMesin, siapkanFolder, render, campur, buatSampul, lengkapi, hookTerakhir, namaBebas, pindah, bukaFolder } from './film.mjs';
import { dengarkan, periksaGambar, tanyaNilai } from './nilai.mjs';
import { mulaiPonsel, isiPonsel, ubahPonsel, buatKode } from './ponsel.mjs';
import { mulaiJadwal, isiJadwal, ubahJadwal } from './jadwal.mjs';
import { mulaiAntrean, tambahAntrean, isiAntrean, proyekAntrean, perintahAntrean, bacaPemain, hapusPemain, bacaBuku, catatKeBuku, putusTamu, lupakanSeri, catatTayang, layananBerganti, sedangBersuara, sedangKerja, sedangKerjaRuang, bersihkanAntreanRuang } from './produksi.mjs';
import { dataRuang, hasilRuang, urlHasil, ruangAktif, cariRuang, cariRuangDariSlug, daftarRuang, pilihRuang, buatRuang, ubahRuang, hapusRuang, bacaProyek, simpanProyek, hapusProyek } from './ruang.mjs';
import { cekPembaruan, isiPembaruan, pasangPembaruan } from './pembaruan.mjs';
import { daftarTopik, isiTopik } from './topik.mjs';
import { laporanCepat, periksa, isiPeriksa, catatSalah } from './periksa.mjs';

const PORT = +process.env.PORT || 4173;

// ---------- lewat perintah ----------
if (process.argv[2] === 'uji-diri') { // dipakai pemasang dan pembaruan sebelum versi baru dipakai
  const S = muatMesin(), p = S.siapkanNaskah(S.proyekBaru(' '), 'Ani: Halo\nBudi: Oke', null).p; if (!(S.susun(p).dur > .5)) process.exit(1); console.log('dimotion ' + S.VERSI); process.exit(0);
} else if (process.argv[2] === 'buat') {
  const masuk = process.argv[3], o = process.argv.indexOf('-o'), keluar = path.resolve(o > 0 ? process.argv[o + 1] : 'video.mp4'), q = process.argv.indexOf('--mutu');
  if (!masuk) { console.error('Pakai: node dimotion.mjs buat naskah.txt -o video.mp4'); process.exit(2); }
  const S = muatMesin(), teks = fs.readFileSync(masuk, 'utf8'), p = masuk.endsWith('.json') ? S.lengkapiTokoh(JSON.parse(teks)) : S.siapkanNaskah(S.proyekBaru(), teks, null).p, rek = {}, pakaiSuara = process.argv.includes('--suara'); if (pakaiSuara && !(p.layananSuara && bacaKunci(p.layananSuara))) { const l = bacaLayanan(); p.layananSuara = l.layanan; p.modelEleven = l.model; }
  if (pakaiSuara && p.layananSuara === 'eleven') try { S.pasangEleven(p, (await isiEleven()).suara); } catch (e) { console.error(e.message); process.exit(1); }
  for (const a of p.adegan) a.latar = S.latarLama(a); S.latarCadangan(p); // tanpa persetujuan di layar, jadi cukup resep bawaan
  const minta = S.semuaMinta(p), semua = p.adegan.flatMap(a => a.baris), nada = l => l && S.pengisi(p, l.siapa)?.nadaRekam || 1;
  for (const id in p.suara || {}) { const l = semua.find(y => y.id === id), asal = (p.suaraAsal || {})[id]; if (!l || asal && asal !== S.tandaSuara(minta[id])) continue; const b = Buffer.from(p.suara[id], 'base64'), x = new Float32Array(b.length >> 1); for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(i * 2) / 32767; rek[id] = S.siapkanRekaman(x, nada(l)); }
  if (pakaiSuara) {
    try { const h = await buatSuara({ S, baris: semua.filter(l => minta[l.id] && !rek[l.id]).map(l => ({ id: l.id, minta: minta[l.id] })), cara: p.caraSuara || 'hemat', kabari: k => k.tunggu && console.log(`Menunggu ${k.tunggu} detik, diminta layanan suaranya...`) }); for (const id in h.jadi) { const b = fs.readFileSync(berkasSuara(h.jadi[id])); rek[id] = S.siapkanRekaman(S.dariWav(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), nada(semua.find(l => l.id === id))); } console.log(`Suara siap: ${Object.keys(h.jadi).length} dialog, ${h.permintaan} permintaan${h.huruf ? ', sekitar ' + h.huruf + ' huruf ElevenLabs' : ''}.`); } catch (e) { console.error(e.message); process.exit(1); }
  }
  delete p.suara; delete p.suaraAsal; const klip = Object.fromEntries(Object.entries(rek).map(([k, v]) => [k, { dur: v.dur, amplop: v.amplop }]));
  const lagu = bacaLagu(p.lagu), { d, al } = siapkanFolder(p, klip); muatFoley(S); fs.writeFileSync(path.join(d, 'suara.wav'), Buffer.from(S.keWav(S.campurSuara(p, al, rek, undefined, lagu))));
  try { await render(d, keluar, q > 0 ? process.argv[q + 1] : 'high').janji; console.log(`Selesai: ${keluar} (${al.dur.toFixed(1)} detik)`); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { fs.rmSync(d, { recursive: true, force: true }); }
}

// ---------- editor di peramban ----------
// Server dipisah dari penyalanya supaya rutenya bisa diuji tanpa membuka pintu.
export const buatStudio = () => {
  const APP = muatMesin().VERSI;
  const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' }, BOLEH = new Set(['index.html', 'gaya.css', 'ekspor.js', 'aplikasi.js', 'suara.js', 'three.js', 'tiga.js', 'prompt.js', 'jaringan.js', 'huruf/baloo2.woff2', 'huruf/nunito-600.woff2', 'huruf/nunito-800.woff2'].concat(MESIN)), kerja = new Map(); let no = 0;
  const badanMinta = (q, maks) => new Promise((ok, gagal) => { const c = []; let n = 0; q.on('data', x => { n += x.length; if (n > maks) { gagal(new Error('Terlalu besar.')); q.destroy(); } else c.push(x); }); q.on('end', () => ok(Buffer.concat(c))); q.on('error', gagal); });
  const kirimBerkas = (q, r, f, tipe) => { const n = fs.statSync(f).size, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); let a = 0, b = n - 1; if (m && (m[1] || m[2])) { a = m[1] ? +m[1] : Math.max(0, n - m[2]); b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a > b) { r.writeHead(416); return r.end(); } } r.writeHead(m ? 206 : 200, Object.assign({ 'content-type': tipe, 'content-length': b - a + 1, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }, m && { 'content-range': `bytes ${a}-${b}/${n}` })); fs.createReadStream(f, { start: a, end: b }).pipe(r); };
  const u0 = q => String(q.url || '').split('?')[0].slice(1, 40);
  const server = http.createServer(async (q, r) => {
    const json = (o, k) => { r.writeHead(k || 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    try {
      // hanya halaman ini, di komputer ini, yang boleh memerintah
      if (!new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]).has(q.headers.host)) { r.writeHead(403); return r.end(); }
      const u = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html';
      if (u.startsWith('api/')) {
        if (q.headers['x-studio'] !== '1') return json({ salah: 'Ditolak.' }, 403);
        const rId = typeof q.headers['x-ruang'] === 'string' && cariRuang(q.headers['x-ruang']) ? q.headers['x-ruang'] : ruangAktif();
        const sibukRuang = id => sedangKerjaRuang(id) || [...kerja.values()].some(k => !k.suara && k.ruang === id && !k.selesai && !k.salah && !k.batal);
        if (u === 'api/ruang' && q.method === 'GET') return json({ aktif: ruangAktif(), daftar: daftarRuang() });
        if (u === 'api/ruang' && q.method === 'POST') { const m = JSON.parse(await badanMinta(q, 4000)); return json(buatRuang(m.nama)); }
        if (u === 'api/ruang/aktif' && q.method === 'POST') { const m = JSON.parse(await badanMinta(q, 4000)); return json(pilihRuang(m.id, m.proyek)); }
        const rm = /^api\/ruang\/(umum|[0-9a-f]{8})(?:\/proyek(?:\/([0-9a-f]{12}))?)?$/.exec(u);
        if (rm) {
          const [, rid, pid] = rm;
          if (!u.includes('/proyek')) {
            if (q.method === 'PUT') { const m = JSON.parse(await badanMinta(q, 4000)); return json(ubahRuang(rid, m.nama, sibukRuang(rid))); }
            if (q.method === 'DELETE') { const h = hapusRuang(rid, sibukRuang(rid)); bersihkanAntreanRuang(rid); return json(h); }
          } else {
            if (q.method === 'GET' && pid) { const h = bacaProyek(rid, pid); return h ? json(h) : json({ salah: 'Video tidak ditemukan.' }, 404); }
            if (q.method === 'POST' && !pid) { const m = JSON.parse(await badanMinta(q, 20e6)); return json(simpanProyek(rid, '', m.proyek)); }
            if (q.method === 'PUT' && pid) { const m = JSON.parse(await badanMinta(q, 20e6)); return json(simpanProyek(rid, pid, m.proyek)); }
            if (q.method === 'DELETE' && pid) return json(hapusProyek(rid, pid));
          }
        }
        if (u === 'api/musik' && q.method === 'GET') return json(daftarLagu());
        if (u === 'api/musik' && q.method === 'POST') {
          const nama = new URL(q.url, 'http://x').searchParams.get('nama');
          return json(await simpanLagu(await badanMinta(q, 40 * 1024 * 1024), nama));
        }
        if (u === 'api/musik/ai' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 300000));
          if (!ffmpegAda()) return json({ salah: 'Pasang FFmpeg sebelum memesan musik AI.' }, 400);
          return json(await buatMusik(muatMesin(), m));
        }
        const lagu = /^api\/musik\/([0-9a-f]{64})$/.exec(u);
        if (lagu && q.method === 'GET') {
          const f = berkasLagu(lagu[1]);
          return f ? kirimBerkas(q, r, f, 'application/octet-stream') : json({ salah: 'Musik tidak ditemukan di pustaka komputer ini.' }, 404);
        }
        if (u === 'api/status') return json(status());
        if (u === 'api/antrean' && q.method === 'GET') return json(isiAntrean(rId));
        if (u === 'api/antrean' && q.method === 'POST') { const id = tambahAntrean(JSON.parse(await badanMinta(q, 20e6)), rId); return id.length ? json({ id }) : json({ salah: 'Tidak ada topik atau naskah yang bisa dikerjakan.' }, 400); }
        const an = /^api\/antrean\/([0-9a-f]{12}|semua)(?:\/(henti|lanjut|mainan|hapus|jeda|bersihkan))?$/.exec(u); if (an) { if (q.method === 'GET') { const h = proyekAntrean(an[1]); return h ? json(h) : json({ salah: 'Tidak ada.' }, 404); } if (q.method === 'POST' && an[2]) return perintahAntrean(an[1], an[2], false, rId) ? json(isiAntrean(rId)) : json({ salah: 'Tidak ada.' }, 404); }
        const lp = /^api\/laporan(?:\/([0-9a-f]{12}))?$/.exec(u); if (lp && q.method === 'GET') return json({ teks: laporanCepat(muatMesin(), isiAntrean(rId).daftar.find(x => x.id === lp[1]), status()) });
        if (u === 'api/pemain/lupakan' && q.method === 'POST') { const m = JSON.parse(await badanMinta(q, 2000)); return json(hapusPemain(m.nama, rId)); }
        if (u === 'api/pemain') return json(bacaPemain(rId));
        if (u === 'api/ponsel' && q.method === 'GET') return json(await isiPonsel());
        if (u === 'api/ponsel' && q.method === 'POST') return json(await ubahPonsel(JSON.parse(await badanMinta(q, 2000)) || {}));
        if (u === 'api/ponsel/kode' && q.method === 'POST') return json(await buatKode(JSON.parse(await badanMinta(q, 2000) || '{}')));
        if (u === 'api/jadwal' && q.method === 'GET') return json(isiJadwal(undefined, rId));
        if (u === 'api/jadwal' && q.method === 'POST') return json(ubahJadwal(JSON.parse(await badanMinta(q, 20000)) || {}, undefined, rId));
        if (u === 'api/buku' && q.method === 'GET') return json(bacaBuku(rId));
        if (u === 'api/buku' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 6000));
          if (m.tamu !== undefined) {
            const d = m.tamu, teks = (x, n) => typeof x === 'string' && x.length <= n && x.trim();
            if (!d || !teks(d.asal, 40) || !teks(d.seri, 40) || !teks(d.nama, 28) || typeof d.id !== 'string' || !/^[\w:.-]{0,40}$/.test(d.id) || !Number.isInteger(d.episode) || d.episode < 1 || d.episode > 999 || typeof d.terima !== 'boolean' || !Array.isArray(d.catatan) || d.catatan.length > 3 || d.catatan.some(x => typeof x !== 'string' || x.length > 160)) return json({ salah: 'Catatan tamu tidak valid.' }, 400);
            if (!putusTamu(d, rId)) return json({ salah: 'Catatan tamu itu sudah tidak ada di buku cerita.' }, 404);
          } else if (m.kunci !== undefined) { if (!catatTayang(String(m.kunci), m.tayang, rId)) return json({ salah: 'Video itu tidak ada di catatan cerita.' }, 404); } else lupakanSeri(String(m.lupakan || ''), rId); return json(bacaBuku(rId)); }
        if (u === 'api/pembaruan' && q.method === 'GET') return json(await cekPembaruan(false));
        if (u === 'api/pembaruan/cek' && q.method === 'POST') return json(await cekPembaruan(true));
        if (u === 'api/pembaruan' && q.method === 'POST') {
          if (musikSibuk() || sedangKerja() || [...kerja.values()].some(k => !k.beres && !k.selesai && !k.salah && !k.batal)) return json({ salah: 'Tunggu video atau suara yang sedang dibuat selesai dulu, lalu tekan lagi.' }, 409);
          const v = await pasangPembaruan(); json({ versi: v }); console.log(`dimotion diperbarui ke ${v}. Membuka lagi...`); setTimeout(() => process.exit(75), 600); return; // jendela pembukanya menyalakan versi baru
        }
        if (u === 'api/topik' && q.method === 'GET') return json(await daftarTopik(false));
        if (u === 'api/topik/baru' && q.method === 'POST') return json(await daftarTopik(true));
        if (u === 'api/topik' && q.method === 'POST') return json(await isiTopik(String(JSON.parse(await badanMinta(q, 5000)).url || '')));
        if (u === 'api/hook') return json(hookTerakhir(dataRuang(rId)));
        if (u === 'api/folder' && q.method === 'POST') { const dir = hasilRuang(rId); bukaFolder(dir); return json({ tempat: dir }); }
        if (u === 'api/sfx' && q.method === 'GET') return json({ daftar: daftarFoley(), tempat: folderFoley() });
        if (u === 'api/sfx/buka' && q.method === 'POST') { const dir = folderFoley(); fs.mkdirSync(dir, { recursive: true }); bukaFolder(dir); return json({ tempat: dir }); }
        const sx = /^api\/sfx\/([a-z0-9_-]{1,32})$/.exec(u); if (sx && q.method === 'GET') { const f = berkasFoley(sx[1]); return f ? kirimBerkas(q, r, f, 'audio/wav') : json({ salah: 'Efek suara tidak ditemukan.' }, 404); }
        if (u === 'api/periksa' && q.method === 'POST') { const m = JSON.parse(await badanMinta(q, 2000) || '{}'); periksa({ S: muatMesin(), cari, ffmpegAda, siapkanFolder, render, campur, buatSampul, HASIL, dengarkan, periksaGambar }, !!m.nyata).catch(e => catatSalah('periksa', e.message)); return json(isiPeriksa()); }
        if (u === 'api/periksa') return json(isiPeriksa());
        if (u === 'api/film' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 40e6)), pr = m.pratinjau && Number.isFinite(+m.pratinjau.mulai) && Number.isFinite(+m.pratinjau.selesai) && +m.pratinjau.mulai >= 0 && +m.pratinjau.selesai > +m.pratinjau.mulai && +m.pratinjau.selesai - +m.pratinjau.mulai <= 30 ? { mulai: +m.pratinjau.mulai, selesai: +m.pratinjau.selesai } : null;
          const { d } = siapkanFolder(m.proyek, m.klip || {}), id = String(++no);
          const slug = String(m.nama || 'video').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'video';
          kerja.set(id, { d, ruang: rId, proyek: m.proyek, klip: m.klip || {}, nama: pr ? `pratinjau-${slug}.mp4` : namaBebas(m.nama, hasilRuang(rId)), mutu: pr ? 'draft' : ['draft', 'standard', 'high'].includes(m.mutu) ? m.mutu : 'standard', pratinjau: pr, maju: 0 });
          return json({ id });
        }
        // layanan: 'gemini' (bawaan) atau 'eleven'. Kuncinya tidak pernah dikirim balik ke halaman.
        if (u === 'api/kunci' && q.method === 'PUT') {
          const m = JSON.parse(await badanMinta(q, 2000)), L = m.layanan === 'eleven' ? 'eleven' : 'gemini', dari = L === 'eleven' ? 'ElevenLabs' : 'Google AI Studio', k = String(m.kunci || '').trim(); if (k && !/^[\x21-\x7e]{20,300}$/.test(k)) return json({ salah: `Kuncinya tidak lengkap. Salin ulang dari ${dari}.`, kode: 'kunci' }, 400);
          const cek = k ? await cekKunci(k, L) : ''; if (cek === 'ditolak') return json({ salah: `${L === 'eleven' ? 'ElevenLabs' : 'Google'} menolak kunci itu, jadi belum disimpan.`, kode: 'kunci' }, 400); // kunci lama, kalau ada, tetap terpasang
          const adaDulu = !!bacaKunci(L); simpanKunci(k, L); const baru = L === 'eleven' && !adaDulu; let daftar = null; if (L === 'eleven') { lupakanEleven(); if (k) try { daftar = await isiEleven(true); if (baru) simpanLayanan({ layanan: 'eleven' }); } catch (e) { daftar = { salah: e.message, kode: e.kode, gratis: !!e.gratis }; } } // langsung dipakai kalau memang ada suara yang bisa dipakai
          const l = bacaLayanan(); if (k) layananBerganti(); return json({ kunci: !!bacaKunci(L), cek, layanan: l.layanan, model: l.model, daftar, tempat: tempatKunci() });
        }
        if (u === 'api/kunci' && q.method === 'POST') { const m = JSON.parse(String(await badanMinta(q, 2000)) || '{}'), L = m.layanan === 'eleven' ? 'eleven' : 'gemini', k = bacaKunci(L); return json({ kunci: !!k, cek: k ? await cekKunci(k, L) : '' }); }
        if (u === 'api/layanan' && q.method === 'POST') { const m = JSON.parse(await badanMinta(q, 2000)), lama = bacaLayanan(); if (m.layanan && !bacaKunci(m.layanan === 'eleven' ? 'eleven' : 'gemini')) return json({ salah: `Kunci ${m.layanan === 'eleven' ? 'ElevenLabs' : 'Gemini'} belum dipasang.`, kode: 'kunci' }, 400); const l = simpanLayanan(m); if (l.layanan !== lama.layanan) layananBerganti(l.layanan); return json(l); }
        if (u === 'api/eleven' && q.method === 'GET') return json(await isiEleven(false)); if (u === 'api/eleven' && q.method === 'POST') return json(await isiEleven(true));
        if (u === 'api/nilai' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 200000));
          if (!m || typeof m.sistem !== 'string' || typeof m.pesan !== 'string' || !m.skema || typeof m.skema !== 'object') return json({ salah: 'Permintaan nilai tidak valid.' }, 400);
          return json({ jawaban: await tanyaNilai(muatMesin(), m) });
        }
        if (u === 'api/atur' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 1e6)), S = muatMesin(), t = (x, n) => String(x || '').slice(0, n), d = (x, D) => D[x] ? x : '', arr = x => Array.isArray(x) ? x : [];
          if (m.mode === 'latar') { // rancangan latar dari naskah yang sudah disetujui
            let sisa = 12000; const data = { mode: 'latar', judul: t(m.judul, 80), nada: t(m.nada, 40), adegan: arr(m.adegan).slice(0, 60).map((a, i) => ({ no: a.no | 0 || i + 1, latar: S.rapiNamaTempat(a.latar), waktu: d(a.waktu, S.WAKTU) || 'siang', baris: arr(a.baris).slice(0, 200).map(x => t(x, 440)).filter(x => x.length <= sisa && (sisa -= x.length) >= 0) })) };
            if (!data.adegan.some(a => a.baris.length)) return json({ salah: 'Teksnya kosong.' }, 400);
            return json(await aturCerita(S, data));
          }
          const data = { mode: ['ide', 'caption'].includes(m.mode) ? m.mode : 'naskah', ajakan: d(m.ajakan, S.AJAKAN), hindari: arr(m.hindari).filter(x => S.HOOK[x]).slice(0, 2), hookUnggul: arr(m.hookUnggul).filter(x => S.HOOK[x]).slice(0, 2), disukai: arr(m.disukai).slice(0, 2).map(x => t(x, 260)), revisi: !!m.revisi, lanjut: !!m.lanjut, bentuk: d(m.bentuk, S.BENTUK), akhir: d(m.akhir, S.AKHIR), seri: t(m.seri, 40), pencerita: t(m.pencerita, 28), episode: m.episode >= 1 ? Math.min(999, m.episode | 0) : 1, totalEpisode: m.totalEpisode > 1 ? Math.min(20, m.totalEpisode | 0) : 0, sumber: m.sumber && S.rapiSumber(m.sumber) ? Object.assign(S.rapiSumber(m.sumber), { isi: t(m.sumber.isi, 9500) }) : undefined, ide: t(m.ide, 6000), panjang: d(m.panjang, S.PANJANG), nada: d(m.nada, S.NADA_CERITA), sendiri: !!m.sendiri, pernah: arr(m.pernah).slice(0, 60).map(x => t(x, 300)), namaTerpakai: arr(m.namaTerpakai).slice(0, 40).map(x => t(x, 28)), ingatan: m.ingatan && typeof m.ingatan === 'object' ? { ringkasan: arr(m.ingatan.ringkasan).slice(0, 16).map(x => t(x, 600)), fakta: arr(m.ingatan.fakta).slice(0, 12).map(x => t(x, 160)), terbuka: t(m.ingatan.terbuka, 220), puncak: !!m.ingatan.puncak } : undefined, catatan: t(m.catatan, 900), sebelum: t(m.sebelum, 8000), adegan: arr(m.adegan).slice(0, 60).map(a => ({ tulis: t(a.tulis, 80), arah: t(a.arah, 200), tetap: !!a.tetap, baris: arr(a.baris).slice(0, 120).map(b => ({ siapa: t(b.siapa, 28), teks: t(b.teks, 400), emosi: d(b.emosi, S.EMOSI), pose: d(b.pose, S.POSE), benda: d(b.benda, S.BENDA) })) })), tetap: arr(m.tetap).slice(0, 40).map(c => ({ name: t(c.name, 28), jenis: d(c.jenis, S.JENIS), usia: d(c.usia, S.USIA) })) };
          if (data.mode !== 'naskah' ? !data.ide.trim() : !data.adegan.some(a => a.baris.length)) return json({ salah: 'Teksnya kosong.' }, 400);
          return json(await aturCerita(S, data));
        }
        if (u === 'api/suara' && q.method === 'POST') {
          const m = JSON.parse(await badanMinta(q, 2e6)), S = muatMesin(), teksnya = (x, n) => String(x || '').slice(0, n);
          const baris = (Array.isArray(m.baris) ? m.baris : []).slice(0, 400).filter(b => b && b.minta && b.minta.teks && (b.minta.layanan === 'eleven' ? S.MODEL_ELEVEN[b.minta.model] && /^[A-Za-z0-9]{0,40}$/.test(b.minta.suara || '') : S.MODEL_SUARA[b.minta.model] && S.SUARA_API[b.minta.suara])).map(b => ({ id: teksnya(b.id, 60), minta: Object.assign(b.minta.layanan === 'eleven' ? { layanan: 'eleven' } : {}, { model: b.minta.model, suara: b.minta.suara || '', gaya: teksnya(b.minta.gaya, 300), teks: teksnya(b.minta.teks, 900) }) }));
          if (sedangBersuara() || [...kerja.values()].some(k => k.suara && !k.beres)) return json({ salah: 'Suara lain masih dibuat. Tunggu sebentar.' }, 409);
          const id = String(++no), k = { suara: true, jadi: {}, jumlah: baris.length, permintaan: 0 }; kerja.set(id, k);
          buatSuara({ S, baris, cara: m.cara === 'satu' ? 'satu' : 'hemat', ulang: !!m.ulang, kabari: x => Object.assign(k, { tunggu: 0 }, x), batal: () => k.batal }).then(x => Object.assign(k, x), e => { k.salah = e.message; k.kode = e.kode; k.layanan = e.layanan; k.idSuara = e.idSuara; k.sampai = e.sampai; if (e.kode !== 'batal') catatSalah('suara', (e.kode || '') + ': ' + e.message); }).finally(() => k.beres = true); return json({ id });
        }
        const sm = /^api\/suara\/(\d+)$/.exec(u), sk = sm && kerja.get(sm[1]); if (sk && sk.suara) { if (q.method === 'DELETE') sk.batal = true; const jawab = json({ jadi: sk.jadi, jumlah: sk.jumlah, permintaan: sk.permintaan, huruf: sk.huruf || 0, tunggu: sk.tunggu || 0, salah: sk.salah, kode: sk.kode, layanan: sk.layanan, idSuara: sk.idSuara, sampai: sk.sampai, beres: !!sk.beres }); if (sk.beres || sk.batal) kerja.delete(sm[1]); return jawab; } // entri yang sudah dibaca halaman tidak disimpan lagi
        const sb = /^api\/bunyi\/(.+)$/.exec(u), sf = sb && berkasSuara(sb[1]); if (sf) return kirimBerkas(q, r, sf, 'audio/wav');
        const m = /^api\/film\/(\d+)(\/suara)?$/.exec(u), k = m && kerja.get(m[1]); if (!k) return json({ salah: 'Tidak ada.' }, 404);
        if (m[2] && q.method === 'PUT') { fs.writeFileSync(path.join(k.d, 'suara.wav'), await badanMinta(q, 400e6)); const jadi = path.join(k.d, 'film.mp4'), h = render(k.d, jadi, k.mutu, v => k.maju = v, k.pratinjau); k.pr = h.pr;
          h.janji.then(async () => { const dir = hasilRuang(k.ruang), dirRumah = dataRuang(k.ruang); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, k.nama); pindah(jadi, f); k.maju = 1; if (k.pratinjau) { Object.assign(k, { selesai: true, url: urlHasil(k.ruang, k.nama) + '?t=' + Date.now(), sampul: '', tempat: f }); return; } catatKeBuku(k.proyek, undefined, k.ruang); const l = await lengkapi(muatMesin(), k.proyek, k.klip, k.nama, dir, dirRumah); if (l.gagalSampul) catatSalah('sampul', l.gagalSampul); Object.assign(k, { selesai: true, url: urlHasil(k.ruang, k.nama), sampul: l.sampul ? urlHasil(k.ruang, l.sampul) : '', tempat: f }); }).catch(e => { k.salah = e.message; if (!k.batal) catatSalah('video', e.message); }).finally(() => { delete k.proyek; delete k.klip; fs.rmSync(k.d, { recursive: true, force: true }); }); return json({ mulai: true }); }
        if (q.method === 'DELETE') { k.batal = true; k.pr && k.pr.kill(); kerja.delete(m[1]); return json({ batal: true }); }
        const akhir = json({ maju: k.maju, selesai: !!k.selesai, salah: k.salah, url: k.url, sampul: k.sampul, nama: k.nama, tempat: k.tempat }); if (k.selesai || k.salah) kerja.delete(m[1]); return akhir;
      }
      const hm = /^hasil\/(?:([a-z0-9][a-z0-9-]{0,47})\/)?([a-z0-9-]+\.(?:mp4|jpg|txt))$/.exec(u);
      if (hm && (!hm[1] || cariRuangDariSlug(hm[1]))) { const f = hm[1] ? path.join(HASIL, hm[1], hm[2]) : path.join(HASIL, hm[2]); if (fs.existsSync(f)) return kirimBerkas(q, r, f, JENIS[path.extname(f)]); }
      if (BOLEH.has(u)) return kirimBerkas(q, r, path.join(SINI, u), JENIS[path.extname(u)]);
      r.writeHead(404); r.end();
    } catch (e) { if (u0(q) && !e.kode) catatSalah(u0(q), e.message); if (!r.headersSent) json({ salah: e.message, kode: e.kode, layanan: e.layanan, gratis: e.gratis }, 400); else r.end(); }
  });
  return { server, APP };
};
const bukaPeramban = url => { const [c, a] = WIN ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); } catch { } };
if (path.resolve(process.argv[1] || '') === path.join(SINI, 'dimotion.mjs')) {
  const { server, APP } = buatStudio();
  // Sudah terbuka, misalnya dinyalakan jadwal di jendela kecil: cukup tampilkan halamannya, jendela ini ditutup.
  server.on('error', async e => {
    if (e.code === 'EADDRINUSE') { const url = `http://localhost:${PORT}`; let s = null; try { s = await fetch(url + '/api/status', { headers: { 'x-studio': '1' }, signal: AbortSignal.timeout(3000) }).then(r => r.json()); } catch { } if (s && s.studio && s.app === APP) { console.log('dimotion sudah terbuka. Halamannya dibuka di peramban.'); if (!process.env.TANPA_BUKA) bukaPeramban(url); return setTimeout(() => process.exit(74), 800); } console.error(`dimotion atau versi lamanya masih berjalan di ${url}. Tutup dulu jendelanya, lalu jalankan lagi.`); } else console.error(e.message); process.exit(1);
  });
  server.listen(PORT, '127.0.0.1', () => {
    const url = `http://localhost:${PORT}`, s = status(); console.log(`dimotion ${APP} terbuka di ${url}\n${s.siap ? 'bloodmotion ' + s.versi + ' siap.' : s.pesan + '\n' + s.perintah}\nBiarkan jendela ini terbuka. Tutup untuk berhenti.`);
    mulaiAntrean(); mulaiJadwal(); mulaiPonsel();
    if (!process.env.TANPA_BUKA) bukaPeramban(url);
  });
}
