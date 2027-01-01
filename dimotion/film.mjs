// dimotion: membuat berkas video, sampul, dan caption di komputer ini. Dipakai editor, antrean, dan perintah.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { bacaKunci, bacaLayanan, rumah } from './suara-api.mjs';
import { pakaiAlat } from './berkas.mjs';

pakaiAlat();

export const SINI = path.dirname(fileURLToPath(import.meta.url)), WIN = process.platform === 'win32';
export const MESIN = ['data.js', 'otomatis.js', 'prompt.js', 'alur.js', 'tokoh.js', 'latar.js', 'tempat.js', 'sisipan.js', 'tampil.js'];
export const MESIN_3D = ['three.js', 'tiga.js'];
// Video disimpan di luar folder aplikasi, supaya tidak tersentuh saat aplikasinya diperbarui. Folder hasil dari versi lama tetap dipakai bila ada isinya.
export const HASIL = (() => { if (process.env.DIMOTION_HASIL) return path.resolve(process.env.DIMOTION_HASIL); const lama = path.join(SINI, 'hasil'); try { if (fs.readdirSync(lama).length) return lama; } catch { } return path.join(os.homedir(), process.platform === 'darwin' ? 'Movies' : 'Videos', 'dimotion'); })();
let APP = '';

// ---------- mencari bloodmotion ----------
const jalan = f => { try { const r = spawnSync(f, ['--version'], { encoding: 'utf8', timeout: 15000, windowsHide: true }); return r.status === 0 ? (r.stdout + r.stderr).match(/\d+\.\d+\.\d+/)?.[0] || '?' : null; } catch { return null; } };
export const cari = () => {
  const calon = [process.env.BLOODMOTION, 'bloodmotion'];
  if (WIN) { const d = path.join(process.env.LOCALAPPDATA || '', 'bloodmotion'); try { calon.push(...fs.readdirSync(d).filter(x => /^\d/.test(x)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map(x => path.join(d, x, 'bloodmotion.exe'))); } catch { } }
  else calon.push(path.join(os.homedir(), '.local/bin/bloodmotion'));
  for (const f of calon) if (f) { const v = jalan(f); if (v) return { f, v }; } return null;
};
export const ffmpegAda = () => { try { return spawnSync('ffmpeg', ['-version'], { windowsHide: true, timeout: 15000 }).status === 0; } catch { return false; } };
export const status = () => {
  const b = cari(), ff = ffmpegAda();
  const perintah = [!b && (WIN ? 'irm https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.ps1 | iex' : 'curl -fsSL https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.sh | sh'), !ff && (WIN ? 'winget install Gyan.FFmpeg' : process.platform === 'darwin' ? 'brew install ffmpeg' : 'sudo apt install ffmpeg')].filter(Boolean).join('\n');
  return { studio: true, app: APP || (APP = muatMesin().VERSI), hasil: HASIL, kunci: !!bacaKunci(), kunciEleven: !!bacaKunci('eleven'), layanan: bacaLayanan().layanan, modelEleven: bacaLayanan().model, siap: !!(b && ff), versi: b?.v || '', pesan: 'Pasang dulu ' + [!b && 'bloodmotion', !ff && 'ffmpeg'].filter(Boolean).join(' dan ') + (WIN ? ': tutup dimotion, lalu jalankan "Pasang dimotion.bat" dari zip dimotion. Atau pasang sendiri lewat PowerShell:' : ' lewat Terminal, lalu jalankan dimotion lagi:'), perintah };
};

// ---------- membuat film ----------
const kerangka = (dur, skrip = MESIN) => `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Film</title><style>
@font-face{font-family:"Baloo 2";font-weight:100 900;src:url(baloo2.woff2) format("woff2")}
html,body{margin:0;background:#1b1322}#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:"Baloo 2"}canvas{position:absolute;left:0;top:0;width:1080px;height:1920px}#huruf{position:absolute;opacity:0;font:800 20px "Baloo 2"}
</style></head><body><div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1920" data-duration="${dur}"><span id="huruf">Aa</span><canvas id="layar" width="1080" height="1920" data-layout-allow-overflow></canvas><audio id="suara" src="suara.wav" data-start="0" data-duration="${dur}" data-track-index="5" data-volume="1"></audio></div>
${skrip.concat('proyek.js').map(f => `<script src="${f}"></script>`).join('')}<script>
const al=dimotion.susun(PROYEK,KLIP),g=document.getElementById('layar').getContext('2d',{alpha:false});let kini=0;
const gambar=t=>{kini=t;dimotion.bingkai(g,al,t,1)};
const tl={duration:()=>al.dur,totalDuration:()=>al.dur,time:t=>t===undefined?kini:(gambar(t),tl),totalTime:t=>t===undefined?kini:(gambar(t),tl),seek:t=>(gambar(+t||0),tl),progress:()=>kini/al.dur,play:()=>tl,pause:t=>(t!==undefined&&gambar(+t||0),tl),paused:()=>true,timeScale:()=>tl,getChildren:()=>[],eventCallback:()=>tl,kill:()=>tl,add:()=>tl};
window.__timelines={main:tl};gambar(0);
</script></body></html>`;
export const muatMesin = () => { const r = createRequire(import.meta.url); for (const f of MESIN.concat('suara.js')) r('./' + f); return globalThis.dimotion; };
export const siapkanFolder = (proyek, klip) => {
  const S = muatMesin(), al = S.susun(proyek, klip); if (!(al.dur > .4 && al.dur < 900)) throw new Error('Panjang video harus di bawah 15 menit.');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-')), skrip = proyek.gayaVisual === '3d' ? MESIN.concat(MESIN_3D) : MESIN;
  for (const f of skrip) fs.copyFileSync(path.join(SINI, f), path.join(d, f));
  fs.copyFileSync(path.join(SINI, 'huruf/baloo2.woff2'), path.join(d, 'baloo2.woff2')); fs.writeFileSync(path.join(d, 'index.html'), kerangka(al.dur.toFixed(3), skrip));
  const js = x => JSON.stringify(x).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, ' '); fs.writeFileSync(path.join(d, 'proyek.js'), `window.PROYEK=${js(proyek)};window.KLIP=${js(klip || {})};`); return { d, al, S };
};
export const render = (d, keluar, mutu, maju, rentang) => {
  const b = cari(); if (!b) return { janji: Promise.reject(new Error('bloodmotion belum terpasang.')) };
  const crf = { draft: '28', standard: '24', high: '21' }[mutu] || '23';
  const args = ['render', d, '-o', keluar, '--quality', mutu, '--crf', crf, '--fps', '30', '--progress'];
  if (rentang && Number.isFinite(rentang.mulai) && Number.isFinite(rentang.selesai) && rentang.selesai > rentang.mulai) {
    args.push('--start', rentang.mulai.toFixed(2), '--end', rentang.selesai.toFixed(2));
  }
  const pr = spawn(b.f, args, { windowsHide: true, env: Object.assign({}, process.env, { BM_INSIDE: d }) }); let akhir = '';
  const baca = x => { const s = String(x); akhir = (akhir + s).slice(-3000); const m = [...s.matchAll(/(\d+)\s*(?:\/|of|dari)\s*(\d+)/g)].pop(); if (m && +m[2]) maju && maju(Math.min(1, m[1] / m[2])); }; pr.stdout.on('data', baca); pr.stderr.on('data', baca);
  return { pr, janji: new Promise((ok, gagal) => { pr.on('error', gagal); pr.on('close', k => k === 0 && fs.existsSync(keluar) ? ok() : gagal(new Error('bloodmotion berhenti: ' + akhir.trim().split('\n').slice(-3).join(' ')))); }) };
};

const nyala = (f, a, batas) => new Promise((ok, gagal) => { const pr = spawn(f, a, { windowsHide: true }); let t = ''; const w = setTimeout(() => pr.kill(), batas || 120000); pr.stdout.on('data', x => t = (t + x).slice(-2000)); pr.stderr.on('data', x => t = (t + x).slice(-2000)); pr.on('error', e => { clearTimeout(w); gagal(e); }); pr.on('close', k => { clearTimeout(w); k === 0 ? ok(t) : gagal(new Error(t.trim().split('\n').slice(-2).join(' ') || 'berhenti')); }); });
export const buatSampul = async (proyek, klip, keluar) => {
  const b = cari(); if (!b) throw new Error('bloodmotion belum terpasang.'); const { d } = siapkanFolder(proyek, klip);
  try {
    fs.writeFileSync(path.join(d, 'sampul.html'), kerangka('1.000', proyek.gayaVisual === '3d' ? MESIN.concat(MESIN_3D) : MESIN).replace(/<audio[^>]*><\/audio>/, '').replace('dimotion.bingkai(g,al,t,1)', 'dimotion.sampul(g,al,PROYEK,1)'));
    await nyala(b.f, [path.join(d, 'sampul.html'), '--at', '0', '--out', path.join(d, 'sampul')]); const f = fs.readdirSync(d).find(x => /^sampul.*\.ppm$/.test(x)); if (!f) throw new Error('Gambar sampul tidak keluar.');
    await nyala('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(d, f), '-q:v', '2', keluar]);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
};

// ---------- mencampur suara di luar jalur server, supaya layarnya tetap menjawab ----------
export const campur = (proyek, suara, keluar) => new Promise((ok, gagal) => { const w = new Worker(new URL('./campur.mjs', import.meta.url), { workerData: { proyek, suara, keluar } }); w.on('message', m => m.salah ? gagal(new Error(m.salah)) : ok(m.klip)); w.on('error', gagal); w.on('exit', k => k && gagal(new Error('Suara gagal dicampur.'))); });

// ---------- nama berkas dan catatan hook ----------
const bersihNama = n => String(n || 'video').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video';
const dipesan = new Set();
export const namaBebas = (n, dir = HASIL) => { fs.mkdirSync(dir, { recursive: true }); n = bersihNama(n); let i = 1, f; do f = n + (i > 1 ? '-' + i : ''); while ((dipesan.has(path.join(dir, f)) || ['.mp4', '.jpg', '.txt'].some(x => fs.existsSync(path.join(dir, f + x)))) && ++i); dipesan.add(path.join(dir, f)); return f + '.mp4'; };
const JUDUL = ['Tanggal', 'Judul Naskah', 'Formula hook', 'Keyword CTA', 'Hold 3s', 'Share', 'Follow']; // kolomnya sama dengan _log.md di skill kele-contentwriter
const sel = x => String(x ?? '').replace(/[\r\n|]+/g, ' ').trim(), barisLog = b => '| ' + b.map(sel).join(' | ') + ' |\n';
const RIWAYAT = (rumahDir = rumah()) => path.join(rumahDir, 'hook.json');
export const hookTerakhir = (rumahDir = rumah()) => { try { return JSON.parse(fs.readFileSync(RIWAYAT(rumahDir), 'utf8')).filter(Boolean).slice(-2); } catch { return []; } };
export const catatHook = (o, jenis, dir = HASIL, rumahDir = rumah()) => { // bila berkasnya sedang tidak bisa ditulis, barisnya disimpan dulu dan ditulis di video berikutnya
  const f = path.join(dir, '_log.md'), t = path.join(rumahDir, 'hook-tertunda.json'); let tunggu = []; try { tunggu = JSON.parse(fs.readFileSync(t, 'utf8')); } catch { } if (o) tunggu.push(o);
  try { if (tunggu.length) { fs.mkdirSync(dir, { recursive: true }); let isi = ''; try { isi = fs.readFileSync(f, 'utf8'); } catch { } fs.appendFileSync(f, (isi ? isi.endsWith('\n') ? '' : '\n' : barisLog(JUDUL) + barisLog(JUDUL.map(() => '---'))) + tunggu.map(b => barisLog(b.concat(['', '', '']))).join('')); } fs.rmSync(t, { force: true }); } catch { try { fs.mkdirSync(rumahDir, { recursive: true }); fs.writeFileSync(t, JSON.stringify(tunggu)); } catch { } }
  if (jenis) try { let r = []; try { r = JSON.parse(fs.readFileSync(RIWAYAT(rumahDir), 'utf8')); } catch { } r.push(jenis); fs.mkdirSync(rumahDir, { recursive: true }); fs.writeFileSync(RIWAYAT(rumahDir), JSON.stringify(r.slice(-50))); } catch { }
};
// Sampul, caption, dan catatan hook di samping MP4. Bila salah satunya gagal, videonya tetap jadi.
export const lengkapi = async (S, proyek, klip, nama, dir = HASIL, rumahDir = rumah()) => {
  const dasar = nama.replace(/\.mp4$/, ''), h = { caption: S.teksCaption(proyek), sampul: '', gagalSampul: '' };
  fs.mkdirSync(dir, { recursive: true });
  try { await buatSampul(proyek, klip, path.join(dir, dasar + '.jpg')); h.sampul = dasar + '.jpg'; } catch (e) { h.gagalSampul = e.message; }
  fs.writeFileSync(path.join(dir, dasar + '.txt'), h.caption.replace(/\n/g, '\r\n')); const k = S.hookNya(proyek), n = new Date(), dua = x => String(x).padStart(2, '0');
  catatHook([`${n.getFullYear()}-${dua(n.getMonth() + 1)}-${dua(n.getDate())}`, proyek.judul, S.HOOK[k.jenis] ? S.HOOK[k.jenis][0] : 'Buatan sendiri', k.kata], k.jenis, dir, rumahDir); return h;
};
export const bukaFolder = (dir = HASIL) => { fs.mkdirSync(dir, { recursive: true }); const [c, a] = WIN ? ['explorer.exe', [dir]] : process.platform === 'darwin' ? ['open', [dir]] : ['xdg-open', [dir]]; try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); } catch { } };
// Menggambar video sampai selesai di folder sementara, baru dipindah ke folder hasil: tidak pernah ada MP4 setengah jadi di sana.
export const pindah = (dari, ke) => { try { fs.renameSync(dari, ke); } catch { fs.copyFileSync(dari, ke + '.sebagian'); fs.renameSync(ke + '.sebagian', ke); fs.rmSync(dari, { force: true }); } };
