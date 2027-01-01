// dimotion: memantau hasil dari HP di WiFi yang sama. Server ini terpisah dari editor dan mati sampai dinyalakan.
// HP yang sudah dihubungkan hanya bisa memakai alamat di JALAN. Kunci, pengaturan, pembaruan, berkas, dan editor tidak ada di sini.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import dgram from 'node:dgram';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rumah } from './suara-api.mjs';
import { muatMesin } from './film.mjs';
import { ruangAktif, hasilRuang } from './ruang.mjs';
import { buatQr } from './qr.mjs';
import { catatSalah, samarkan } from './periksa.mjs';
import { isiAntrean, perintahAntrean, bacaTinjau, tinjauVideo, ulangVideo, bacaBuku, catatTayang } from './produksi.mjs';
import { isiJadwal } from './jadwal.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url)), PORT = +process.env.DIMOTION_PORT_HP || 4174, BERKAS = () => path.join(rumah(), 'ponsel.json');
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PANJANG_KODE = 10, UMUR_KODE = 5 * 6e4, SALAH_MAKS = 5, HP_MAKS = 5, UMUR_HP = 90 * 864e5;
const sidik = t => crypto.createHash('sha256').update(t).digest('hex'), sama = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---------- simpanan ----------
const baca = () => { let q = null; try { q = JSON.parse(fs.readFileSync(BERKAS(), 'utf8')); } catch { } const o = q && typeof q === 'object' ? q : {}; return { nyala: o.nyala === true, hp: (Array.isArray(o.hp) ? o.hp : []).filter(x => x && /^[0-9a-f]{12}$/.test(x.id) && /^[0-9a-f]{64}$/.test(x.sidik)).slice(0, HP_MAKS).map(x => ({ id: x.id, sidik: x.sidik, nama: String(x.nama || 'HP').slice(0, 40), dibuat: +x.dibuat || 0, terakhir: +x.terakhir || 0 })) }; };
const simpan = q => { fs.mkdirSync(rumah(), { recursive: true, mode: 0o700 }); const f = BERKAS(); fs.writeFileSync(f + '.baru', JSON.stringify(q), { mode: 0o600 }); fs.renameSync(f + '.baru', f); };
let data = null; const isi = () => data || (data = baca());

// ---------- alamat ----------
const angka = ip => ip.split('.').reduce((n, x) => n * 256 + +x, 0) >>> 0, pribadi = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const MAYA = /vethernet|virtualbox|vmware|vmnet|hyper-v|wsl|docker|tailscale|zerotier|wireguard|openvpn|nordlynx|\btap\b|\btun\b|bluetooth|loopback/i;
export const kartu = () => Object.entries(os.networkInterfaces()).flatMap(([nama, a]) => (a || []).filter(x => x.family === 'IPv4' && !x.internal && pribadi(x.address) && !MAYA.test(nama)).map(x => ({ nama, ip: x.address, jaring: x.netmask })));
// Alamat yang dipakai untuk keluar, tanpa mengirim apa pun: soket UDP hanya ditanya lewat kartu yang mana.
const utama = () => new Promise(ok => { const s = dgram.createSocket('udp4'), selesai = x => { try { s.close(); } catch { } ok(x); }; s.on('error', () => selesai('')); try { s.connect(53, '1.1.1.1', () => selesai(s.address().address)); } catch { selesai(''); } });
let dipilih = ''; // alamat yang dipilih sendiri, kalau laptopnya punya lebih dari satu
const alamat = async () => { const k = kartu(); if (k.some(x => x.ip === dipilih)) return dipilih; const u = await utama(), a = k.find(x => x.ip === u) || k.find(x => /wi-?fi|wlan|wlp/i.test(x.nama)) || k[0]; return a ? a.ip : ''; };
const serumah = ip => { ip = String(ip || '').replace(/^::ffff:/, ''); return /^\d+\.\d+\.\d+\.\d+$/.test(ip) && pribadi(ip) && kartu().some(k => { const m = angka(k.jaring); return (angka(ip) & m) >>> 0 === (angka(k.ip) & m) >>> 0; }); };

// ---------- kode sekali pakai ----------
let kode = null, baruMasuk = null;
export const buatKode = async m => { if (m && typeof m.ip === 'string') dipilih = m.ip; if (!server) throw new Error('Nyalakan dulu Pantau dari HP.'); if (isi().hp.length >= HP_MAKS) throw new Error(`Paling banyak ${HP_MAKS} HP. Putuskan salah satunya dulu.`); const ip = await alamat(); if (!ip) throw new Error('Laptop ini belum tersambung ke WiFi atau jaringan rumah.'); const t = Array.from({ length: PANJANG_KODE }, () => HURUF[crypto.randomInt(HURUF.length)]).join(''); kode = { sidik: sidik(t), habis: Date.now() + UMUR_KODE, salah: 0 }; baruMasuk = null; const dasar = `http://${ip}:${PORT}/`; return { alamat: dasar, kode: t.slice(0, 5) + '-' + t.slice(5), qr: buatQr(dasar + '#k=' + t).map(r => r.join('')), habis: kode.habis }; };
export const pasangkan = (m, agen) => {
  if (!kode || Date.now() > kode.habis) { kode = null; throw Object.assign(new Error('Kodenya sudah tidak berlaku. Buat kode baru di laptop.'), { status: 403 }); }
  const t = String(m && m.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40); if (!sama(sidik(t), kode.sidik)) { if (++kode.salah >= SALAH_MAKS) { kode = null; catatSalah('HP', 'Kode penghubung dimatikan karena salah ' + SALAH_MAKS + ' kali.'); throw Object.assign(new Error('Terlalu banyak salah. Buat kode baru di laptop.'), { status: 403 }); } throw Object.assign(new Error('Kodenya salah.'), { status: 403 }); }
  kode = null; const q = isi(); if (q.hp.length >= HP_MAKS) throw Object.assign(new Error('Sudah terlalu banyak HP yang terhubung.'), { status: 403 });
  const rahasia = crypto.randomBytes(32).toString('base64url'), id = crypto.randomBytes(6).toString('hex'), a = String(agen || ''), nama = (/iPhone|iPad/.test(a) ? 'iPhone' : /Android/.test(a) ? 'HP Android' : 'Perangkat') + (/EdgA?\//.test(a) ? ', Edge' : /SamsungBrowser/.test(a) ? ', Samsung Internet' : /Firefox|FxiOS/.test(a) ? ', Firefox' : /Chrome|CriOS/.test(a) ? ', Chrome' : /Safari/.test(a) ? ', Safari' : '');
  q.hp.push({ id, sidik: sidik(rahasia), nama, dibuat: Date.now(), terakhir: Date.now() }); simpan(q); baruMasuk = { nama, waktu: Date.now() }; return id + '.' + rahasia;
};
const KUKI = 'dimotion_hp'; export const kenali = q => { const m = new RegExp('(?:^|;\\s*)' + KUKI + '=([0-9a-f]{12})\\.([\\w-]{40,50})(?:;|$)').exec(q.headers.cookie || ''); if (!m) return null; const d = isi(), h = d.hp.find(x => x.id === m[1]); if (!h || !sama(sidik(m[2]), h.sidik) || Date.now() - h.terakhir > UMUR_HP) return null; if (Date.now() - h.terakhir > 6e4) { h.terakhir = Date.now(); try { simpan(d); } catch { } } return h; };
export const putuskan = id => { const q = isi(); q.hp = q.hp.filter(x => x.id !== id); simpan(q); return true; };

// ---------- isi halaman HP ----------
const idBerkas = n => sidik('berkas:' + n).slice(0, 12), NAMA = /^[a-z0-9-]{1,80}\.mp4$/;
const video = (r = ruangAktif()) => { // dari antrean, ditambah video lain di folder hasil
  const dir = hasilRuang(r), T = bacaTinjau(r), a = isiAntrean(r).daftar, mp4 = j => !!(j && j.keadaan === 'selesai' && j.hasil && j.hasil.ada && NAMA.test(j.hasil.nama)), d = a.filter(mp4).map(j => {
    const o = j.dari && (j.ulangKe || 0) > 0 ? a.find(x => x.id === j.dari) : null;
    return { id: j.id, nama: j.hasil.nama, judul: j.judul, seri: j.seri, episode: j.episode, detik: j.hasil.detik, caption: j.hasil.caption, sampul: j.hasil.sampul, mainan: j.hasil.mainan, bisa: j.bisaUlang, versi: (j.ulangKe || 0) + 1, dariAntrean: true, waktu: j.selesai, asli: mp4(o) ? o.hasil.nama : '', catatan: o && o.tinjau && o.tinjau.catatan || '' };
  }), ada = new Set(d.map(x => x.nama)); let lain = [];
  try { lain = fs.readdirSync(dir).filter(n => NAMA.test(n) && !ada.has(n)).map(n => { const s = fs.statSync(path.join(dir, n)), t = path.join(dir, n.replace(/\.mp4$/, '.txt')), g = n.replace(/\.mp4$/, '.jpg'); let c = ''; try { c = fs.readFileSync(t, 'utf8').replace(/\r\n/g, '\n').slice(0, 3000); } catch { } return { id: idBerkas(n), nama: n, judul: n.replace(/\.mp4$/, '').replace(/-/g, ' ').replace(/^./, x => x.toUpperCase()), seri: '', episode: 1, detik: 0, caption: c, sampul: fs.existsSync(path.join(dir, g)) ? g : '', bisa: { cerita: false, suara: false }, versi: 1, waktu: s.mtime.toISOString() }; }); } catch { }
  return d.concat(lain).sort((x, y) => x.waktu < y.waktu ? 1 : -1).slice(0, 80).map(x => Object.assign(x, { tinjau: (T[x.nama] || {}).keadaan || '', catatan: (T[x.nama] || {}).catatan || x.catatan || '' }));
};
const isiHp = () => { const r = ruangAktif(), a = isiAntrean(r), j = isiJadwal(undefined, r); return { app: muatMesin().VERSI,
  jeda: a.jeda ? { kode: a.jeda.kode, teks: samarkan(a.jeda.teks), sampai: a.jeda.sampai || '' } : null,
  jalan: a.daftar.filter(x => x.keadaan === 'jalan' || x.keadaan === 'menunggu').map(x => ({ id: x.id, judul: x.judul, seri: x.seri, episode: x.episode, keadaan: x.keadaan, langkah: x.langkah, maju: x.maju, info: x.info, jadi: x.jadi, jumlah: x.jumlah, ulang: !!x.dari })),
  gagal: a.daftar.filter(x => x.keadaan === 'gagal').map(x => ({ id: x.id, judul: x.judul, seri: x.seri, episode: x.episode, teks: samarkan(x.salah && x.salah.teks || 'Videonya gagal dibuat.').slice(0, 300) })),
  video: (B => video(r).map(({ nama, dariAntrean, asli, ...x }) => { const c = B.get(x.id); return Object.assign(x, { sampul: !!x.sampul, asli: !!asli, tayang: c ? c.tayang : undefined }); }))(new Map(bacaBuku(r).cerita.filter(c => c.id).map(c => [c.id, c]))), jadwal: { nyala: j.nyala, siap: j.berikut ? j.berikut.siap : '', mati: samarkan(j.mati || '') } }; };

// ---------- server ----------
const JENIS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', mp4: 'video/mp4', jpg: 'image/jpeg' };
const STATIS = { '/': 'ponsel.html', '/ponsel.js': 'ponsel.js', '/ponsel.css': 'ponsel.css', '/huruf/baloo2.woff2': 'huruf/baloo2.woff2', '/huruf/nunito-600.woff2': 'huruf/nunito-600.woff2', '/huruf/nunito-800.woff2': 'huruf/nunito-800.woff2' };
const KEPALA = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'", 'cache-control': 'no-store' };
const badan = q => new Promise((ok, gagal) => { let n = 0; const c = []; q.on('data', x => { n += x.length; if (n > 4000) { gagal(Object.assign(new Error('Terlalu besar.'), { status: 413 })); q.destroy(); } else c.push(x); }); q.on('end', () => { try { const j = JSON.parse(Buffer.concat(c).toString('utf8') || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch { gagal(Object.assign(new Error('Tidak terbaca.'), { status: 400 })); } }); q.on('error', gagal); });
const kirim = (q, r, f, tipe, unduh) => { const n = fs.statSync(f).size, m = /^bytes=(?:(\d+)-(\d*)|-(\d+))$/.exec(q.headers.range || ''); let a = 0, b = n - 1; if (m) { a = m[1] ? +m[1] : Math.max(0, n - m[3]); b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a > b) { r.writeHead(416, KEPALA); return r.end(); } } r.writeHead(m ? 206 : 200, Object.assign({}, KEPALA, { 'content-type': tipe, 'content-length': b - a + 1, 'accept-ranges': 'bytes' }, m && { 'content-range': `bytes ${a}-${b}/${n}` }, unduh && { 'content-disposition': `attachment; filename="${unduh}"` })); if (q.method === 'HEAD') return r.end(); const s = fs.createReadStream(f, { start: a, end: b }); s.on('error', () => r.destroy()); r.on('close', () => s.destroy()); s.pipe(r); };
const cariVideo = (id, r = ruangAktif()) => { const x = video(r).find(y => y.id === id); if (!x) throw Object.assign(new Error('Videonya sudah tidak ada.'), { status: 404 }); return x; };
export const JALAN = { // satu-satunya yang bisa diminta HP yang sudah terhubung
  'GET isi': (q, r, json) => json(isiHp()),
  'GET video': (q, r, json, id, cari) => { const rg = ruangAktif(), x = cariVideo(id, rg); kirim(q, r, path.join(hasilRuang(rg), x.nama), JENIS.mp4, cari.has('unduh') ? x.nama : ''); },
  'GET asli': (q, r, json, id) => { const rg = ruangAktif(), x = cariVideo(id, rg); if (!x.asli) throw Object.assign(new Error('Tidak ada.'), { status: 404 }); kirim(q, r, path.join(hasilRuang(rg), x.asli), JENIS.mp4); },
  'GET sampul': (q, r, json, id) => { const rg = ruangAktif(), x = cariVideo(id, rg); if (!/^[a-z0-9-]{1,80}\.jpg$/.test(x.sampul)) throw Object.assign(new Error('Tidak ada.'), { status: 404 }); kirim(q, r, path.join(hasilRuang(rg), x.sampul), JENIS.jpg); },
  'POST setuju': async (q, r, json, id) => { const rg = ruangAktif(), m = await badan(q); tinjauVideo(cariVideo(id, rg).nama, m.ya === false ? null : { keadaan: 'setuju' }, rg); json(isiHp()); },
  'POST ulang': async (q, r, json, id) => { const rg = ruangAktif(), m = await badan(q), x = cariVideo(id, rg); if (!x.dariAntrean) throw new Error('Video ini hanya bisa diulang dari laptop.'); ulangVideo(id, { bagian: m.bagian === 'suara' ? 'suara' : 'cerita', catatan: String(m.catatan || '').replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, 300) }); json(isiHp()); },
  'POST tayang': async (q, r, json, id) => { const rg = ruangAktif(), m = await badan(q); cariVideo(id, rg); if (!catatTayang(id, String(m.tayang === null || m.tayang === undefined ? '' : m.tayang).slice(0, 30), rg)) throw new Error('Video ini tidak ada di catatan cerita.'); json(isiHp()); },
  'POST coba': async (q, r, json, id) => { await badan(q); const rg = ruangAktif(), x = isiAntrean(rg).daftar.find(y => y.id === id); if (!x || x.keadaan !== 'gagal') throw new Error('Video ini sudah tidak gagal.'); perintahAntrean(id, 'lanjut', 'hp', rg); json(isiHp()); },
  'POST keluar': async (q, r, json, id, cari, hp) => { await badan(q); putuskan(hp.id); r.setHeader('set-cookie', KUKI + '=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict'); json({ keluar: true }); }
};
export const layani = async (q, r) => {
  const json = (o, k) => { r.writeHead(k || 200, Object.assign({}, KEPALA, { 'content-type': 'application/json; charset=utf-8' })); r.end(JSON.stringify(o)); };
  try {
    // Hanya perangkat di jaringan yang sama, dan hanya lewat alamat IP laptop ini: situs yang menyamar lewat nama lain ditolak.
    if (!serumah(q.socket.remoteAddress) || !kartu().some(k => q.headers.host === k.ip + ':' + PORT)) { r.writeHead(403); return r.end(); }
    const u = new URL(q.url, 'http://x'), jalan = u.pathname, tulis = q.method === 'POST'; if (!tulis && q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); return r.end(); }
    if (!tulis && Object.prototype.hasOwnProperty.call(STATIS, jalan)) { const f = STATIS[jalan]; return kirim(q, r, path.join(SINI, f), JENIS[f.split('.').pop()]); }
    // Perintah hanya diterima dari halaman ini sendiri, bukan dari situs lain yang dibuka di HP.
    if (tulis && (q.headers['x-dimotion'] !== '1' || q.headers.origin !== 'http://' + q.headers.host || !/^application\/json/.test(q.headers['content-type'] || '')) || ['cross-site', 'same-site'].includes(q.headers['sec-fetch-site'])) return json({ salah: 'Ditolak.' }, 403);
    if (tulis && jalan === '/hp/pasangkan') { const t = pasangkan(await badan(q), q.headers['user-agent']); r.setHeader('set-cookie', `${KUKI}=${t}; Path=/; Max-Age=${UMUR_HP / 1000}; HttpOnly; SameSite=Strict`); return json({ terhubung: true }); }
    const m = /^\/hp\/([a-z]+)(?:\/([0-9a-f]{12}))?$/.exec(jalan), hp = kenali(q); if (!hp) return json({ salah: 'HP ini belum terhubung.', kode: 'hubungkan' }, 401);
    const k = m && (tulis ? 'POST ' : 'GET ') + m[1]; if (!k || !Object.prototype.hasOwnProperty.call(JALAN, k)) return json({ salah: 'Tidak ada.' }, 404); await JALAN[k](q, r, json, m[2] || '', u.searchParams, hp);
  } catch (e) { if (!r.headersSent) json({ salah: e.code ? 'Berkasnya belum bisa dibuka.' : samarkan(e.message).slice(0, 300) }, e.status || 400); else r.destroy(); }
};
let server = null, gagalNyala = '';
const nyalakan = () => new Promise(ok => { if (server) return ok(true); const s = http.createServer(layani); s.maxConnections = 60; s.headersTimeout = 15000; s.requestTimeout = 30000; s.on('error', e => { gagalNyala = e.code === 'EADDRINUSE' ? `Pintu ${PORT} sedang dipakai program lain di laptop ini.` : e.message; catatSalah('HP', gagalNyala); if (server === s) server = null; ok(false); }); s.listen(PORT, '0.0.0.0', () => { server = s; gagalNyala = ''; ok(true); }); });
const matikan = () => new Promise(ok => { kode = null; const s = server; server = null; if (!s) return ok(); s.close(() => ok()); s.closeAllConnections(); });

// ---------- di laptop ----------
let profil = { t: 0, publik: false }; // Windows menolak HP kalau WiFi-nya ditandai Publik
const cekProfil = () => { if (process.platform !== 'win32' || Date.now() - profil.t < 3e4) return; profil.t = Date.now(); try { const p = spawn('powershell.exe', ['-NoProfile', '-Command', "(Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -ne 'Disconnected' }).NetworkCategory -join ','"], { windowsHide: true }); let t = ''; p.stdout.on('data', x => t = (t + x).slice(-200)); p.on('error', () => { }); p.on('close', () => { profil.publik = /Public/.test(t) && !/Private|Domain/.test(t); }); setTimeout(() => p.kill(), 15000).unref(); } catch { } };
export const isiPonsel = async () => { if (server) cekProfil(); const q = isi(); return { nyala: !!server, gagal: gagalNyala, alamat: server ? await alamat() : '', port: PORT, windows: process.platform === 'win32', publik: profil.publik, lain: server ? kartu().map(({ nama, ip }) => ({ nama, ip })) : [], kodeHidup: !!(kode && Date.now() < kode.habis), baru: baruMasuk, hp: q.hp.map(({ sidik: _, ...x }) => x) }; };
export const ubahPonsel = async m => { const q = isi(); if (typeof m.nyala === 'boolean') { q.nyala = m.nyala; simpan(q); if (m.nyala) { if (!await nyalakan()) { q.nyala = false; simpan(q); } } else await matikan(); } if (m.tutupKode) kode = null; if (m.putus) putuskan(String(m.putus)); return isiPonsel(); };
export const mulaiPonsel = async () => { if (isi().nyala) await nyalakan(); };
