// dimotion: mencampur suara dan musik di jalur terpisah (worker). Masuk: proyek dan berkas suara tiap dialog. Keluar: suara.wav dan bentuk mulutnya.
import fs from 'node:fs';
import { workerData as w, parentPort } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { bacaLagu } from './pustaka.mjs';
import { muatFoley } from './foley.mjs';
try {
  const r = createRequire(import.meta.url); for (const f of ['data.js', 'otomatis.js', 'prompt.js', 'alur.js', 'suara.js']) r('./' + f); const S = globalThis.dimotion, rek = {};
  muatFoley(S);
  for (const b of w.proyek.adegan.flatMap(a => a.baris)) { const f = w.suara[b.id]; if (!f) continue; const d = fs.readFileSync(f), c = S.pengisi(w.proyek, b.siapa); rek[b.id] = S.siapkanRekaman(S.dariWav(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)), c && c.nadaRekam || 1); }
  const klip = Object.fromEntries(Object.entries(rek).map(([k, v]) => [k, { dur: v.dur, amplop: v.amplop }])), al = S.susun(w.proyek, klip); fs.writeFileSync(w.keluar, Buffer.from(S.keWav(S.campurSuara(w.proyek, al, rek, undefined, bacaLagu(w.proyek.lagu))))); parentPort.postMessage({ klip });
} catch (e) { parentPort.postMessage({ salah: e.message }); }
