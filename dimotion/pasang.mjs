// dimotion: pemasang Windows. Dijalankan oleh "Pasang dimotion.bat". Semua dipasang untuk akun ini saja, tanpa hak admin.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ALAT, bukaZip, pakaiAlat, pasangBerkas, tulisSemua, unduh, versiFolder } from './berkas.mjs';
import { cari, ffmpegAda } from './film.mjs';

// Versi dan sidiknya dipatok, dicocokkan dengan catatan resmi masing-masing sebelum pemasang ini dibuat.
const BM = { versi: '0.5.0', url: 'https://github.com/bikinmotion/bloodmotion/releases/download/v0.5.0/bloodmotion-0.5.0-windows-x86_64.zip', sidik: '58ce39f8a9d78d338fc0312b24ada10e8effeda209a5ab98de020636aec819ac' };
const FF = { versi: '8.1.1', url: 'https://github.com/GyanD/codexffmpeg/releases/download/8.1.1/ffmpeg-8.1.1-essentials_build.zip', sidik: '6f58ce889f59c311410f7d2b18895b33c03456463486f3b1ebc93d97a0f54541' };
const SINI = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(ALAT, 'aplikasi'), CATAT = path.join(ALAT, 'pasang.log');
const tulis = t => { console.log(t); try { fs.appendFileSync(CATAT, t + '\n'); } catch { } };
const maju = nama => { let l = -1; return (n, t) => { const p = t ? Math.floor(n / t * 100) : 0; if (p !== l && process.stdout.isTTY) { l = p; process.stdout.write(`\r  ${nama}: ${Math.round(n / 1e6)} dari ${Math.round(t / 1e6)} MB   `); if (n === t) process.stdout.write('\n'); } }; };
const tanya = async t => { if (process.argv.includes('--ya')) return true; const r = readline.createInterface({ input: process.stdin, output: process.stdout }), j = (await r.question(t)).trim().toLowerCase(); r.close(); return j === '' || /^(y|ya|yes)$/.test(j); };

const pintasan = () => { // lewat Windows sendiri, supaya Desktop di OneDrive juga ketemu
  const ps = `$w=New-Object -ComObject WScript.Shell; foreach($d in [Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs')){ if($d){ $s=$w.CreateShortcut((Join-Path $d 'dimotion.lnk')); $s.TargetPath=$env:DIMOTION_BAT; $s.WorkingDirectory=$env:DIMOTION_APP; $s.Description='dimotion'; $s.Save(); if(Test-Path (Join-Path $d 'dimotion.lnk')){ 'jadi' } } }`;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 60000, windowsHide: true, env: Object.assign({}, process.env, { DIMOTION_BAT: path.join(APP, 'Mulai dimotion.bat'), DIMOTION_APP: APP }) }); return r.status === 0 && /jadi/.test(r.stdout || '');
};
const masihJalan = async () => { try { const r = await fetch('http://127.0.0.1:4173/api/status', { headers: { 'x-studio': '1', host: '127.0.0.1:4173' }, signal: AbortSignal.timeout(2000) }); return r.ok; } catch { return false; } };

const jalankan = async () => {
  fs.mkdirSync(ALAT, { recursive: true }); pakaiAlat(); const versi = versiFolder(SINI), lama = versiFolder(APP), bm = cari(), ff = ffmpegAda();
  tulis(`\nPemasang dimotion ${versi}\n`); tulis('Yang sudah ada:'); tulis('  Node.js ' + process.versions.node); if (bm) tulis('  bloodmotion ' + bm.v); if (ff) tulis('  ffmpeg'); if (lama) tulis('  dimotion ' + lama);
  tulis('\nYang akan dipasang:'); tulis(`  dimotion ${versi}${lama ? ', menggantikan ' + lama : ''}`); if (!bm) tulis(`  bloodmotion ${BM.versi}, dari github.com/bikinmotion, sekitar 62 MB`); if (!ff) tulis(`  ffmpeg ${FF.versi}, dari github.com/GyanD, sekitar 109 MB`); tulis('  Pintasan "dimotion" di Desktop dan menu Start');
  tulis(`\nTempatnya: ${ALAT}${bm ? '' : '\n           ' + path.join(path.dirname(ALAT), 'bloodmotion')}\nProyek, kunci, suara, dan videomu tidak disentuh.\n`);
  if (!await tanya('Lanjutkan? Tekan Enter untuk ya, atau ketik t lalu Enter untuk batal: ')) { tulis('Dibatalkan. Tidak ada yang dipasang.'); return 1; }
  while (await masihJalan()) { tulis('\ndimotion masih berjalan. Tutup dulu jendela hitamnya.'); if (!await tanya('Sudah ditutup? Tekan Enter: ')) return 1; if (process.argv.includes('--ya')) return 1; }
  if (!bm) { tulis('Mengambil bloodmotion...'); const z = bukaZip(await unduh(BM.url, BM.sidik, { maju: maju('bloodmotion') })), ke = path.join(path.dirname(ALAT), 'bloodmotion', BM.versi), sem = ke + '.baru'; fs.rmSync(sem, { recursive: true, force: true }); tulisSemua(z, sem, 'bloodmotion/'.length); fs.rmSync(ke, { recursive: true, force: true }); fs.renameSync(sem, ke); if (!cari()) throw new Error('bloodmotion terpasang tapi tidak bisa dijalankan di komputer ini.'); tulis('  bloodmotion siap.'); }
  if (!ff) { tulis('Mengambil ffmpeg...'); const z = bukaZip(await unduh(FF.url, FF.sidik, { maju: maju('ffmpeg') }), n => /\/bin\/ff(mpeg|probe)\.exe$|\/LICENSE$/.test(n)).map(x => ({ nama: path.posix.basename(x.nama), isi: x.isi })); tulisSemua(z, path.join(ALAT, 'ffmpeg')); pakaiAlat(); if (!ffmpegAda()) throw new Error('ffmpeg terpasang tapi tidak bisa dijalankan di komputer ini.'); tulis('  ffmpeg siap.'); }
  tulis('Memasang dimotion...'); pasangBerkas(SINI, APP, path.join(ALAT, 'cadangan'), versi); tulis(`  dimotion ${versi} siap.`);
  tulis(pintasan() ? '  Pintasan siap.' : `  Pintasannya belum bisa dibuat. Buka dimotion lewat: ${path.join(APP, 'Mulai dimotion.bat')}`);
  tulis('\nSelesai. Folder unduhan ini boleh dihapus.'); if (!process.argv.includes('--ya') && await tanya('Buka dimotion sekarang? Tekan Enter untuk ya, atau t untuk tidak: ')) spawn('cmd.exe', ['/c', 'start', '', path.join(APP, 'Mulai dimotion.bat')], { cwd: APP, detached: true, stdio: 'ignore' }).unref(); return 0;
};
jalankan().then(k => process.exitCode = k, e => { tulis('\nPemasangan berhenti: ' + e.message); tulis('Coba jalankan lagi. Kalau tetap berhenti, kirim tulisan di jendela ini.'); process.exitCode = 1; });
