// dimotion: suara tanpa layanan luar. Suara tokoh dibentuk dari ejaan naskah (sintesis forman),
// musik dan efek juga dihitung di sini. Hasilnya PCM stereo yang dipakai pratinjau dan video.
(function (root) {
  const S = root.dimotion, { clamp, lerp } = S, SR = S.SR = 44100, TAU = Math.PI * 2;

  const VOKAL = { a: [780, 1320, 2600], i: [300, 2250, 3000], u: [330, 780, 2350], e: [470, 1950, 2650], o: [470, 880, 2450], x: [480, 1420, 2500] };
  const FORMAN = Object.assign({ m: [260, 1000, 2200], n: [270, 1500, 2500], 'ñ': [270, 1950, 2700], 'ŋ': [270, 1250, 2300], l: [350, 1300, 2700], r: [420, 1350, 2000], w: [310, 700, 2300], y: [290, 2150, 2900], h: [600, 1450, 2600], b: [220, 850, 2200], d: [230, 1650, 2600], g: [230, 1500, 2300], j: [240, 2000, 2750], v: [260, 1050, 2200], z: [260, 1650, 2600], p: [400, 900, 2200], t: [400, 1700, 2600], k: [400, 1600, 2300], c: [350, 2000, 2800], s: [400, 1650, 2600], f: [400, 1050, 2300] }, VOKAL);
  // kuat suara pita, kuat desis, pusat desis
  const SIFAT = { m: [.42, 0], n: [.42, 0], 'ñ': [.42, 0], 'ŋ': [.4, 0], l: [.6, 0], r: [.55, 0], w: [.55, 0], y: [.6, 0], h: [.08, .28, 1500], b: [.3, .05, 700], d: [.3, .08, 3200], g: [.3, .07, 1900], j: [.28, .2, 3000], v: [.35, .1, 3500], z: [.32, .28, 5200], p: [0, .16, 900], t: [0, .3, 4200], k: [0, .26, 2100], c: [0, .42, 3500], s: [0, .5, 6200], f: [0, .22, 4200] };
  const LETUP = 'ptkbdgcj';

  S.suaraMainan = (bunyi, dur, o) => {
    const n = Math.ceil((dur + .08) * SR), out = new Float32Array(n), nada = o.nada, dasar = 128 * Math.pow(nada, 1.15), geser = Math.pow(nada, .32);
    const em = { marah: [1.12, 1.35, 1.25], sedih: [.9, .55, .8], nangis: [1.05, .7, .85], tahan: [1, .6, .85], kaget: [1.25, 1.5, 1.15], tawa: [1.12, 1.4, 1.1], senang: [1.08, 1.25, 1.05], takut: [1.15, .8, .85], capek: [.88, .5, .8], sinis: [.96, 1.1, .95], malu: [1.05, .8, .8], bingung: [1.03, 1.15, .95] }[o.emosi] || [1, 1, 1];
    const suku = bunyi.filter(b => VOKAL[b.jenis]), tekan = new Set(); // tekanan di suku kedua dari belakang tiap kata
    let kata = []; const tutup = () => { if (kata.length) tekan.add(kata[Math.max(0, kata.length - 2)]); kata = []; };
    for (const b of bunyi) { if (b.jenis === ' ' || b.jenis === '_') tutup(); else if (VOKAL[b.jenis]) kata.push(b); } tutup();
    let fase = 0, seed = 7 + (o.no || 0) * 13, amp = 0, des = 0, dp = 500, F = [500, 1400, 2500], f0 = dasar * em[0], lp = 0;
    const y1 = [0, 0, 0], y2 = [0, 0, 0]; let n1 = 0, n2 = 0, ib = 0, hx = 0, hy = 0; const LB = [70, 95, 150], PG = [1, 1.25, 1.1];
    const c1 = [0, 0, 0], c2 = [0, 0, 0], gg = [0, 0, 0]; let d1 = 0, d2 = 0, dg = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      while (ib + 1 < bunyi.length && bunyi[ib + 1].t <= t) ib++;
      const b = bunyi[ib], di = b && t < b.t + b.d ? b : null, j = di ? di.jenis : '_', lok = di ? (t - di.t) / di.d : 0;
      if (i % 32 === 0) {
        const fr = FORMAN[j], v = VOKAL[j];
        let ta = 0, td = 0; if (v) ta = 1; else if (SIFAT[j]) { [ta, td] = SIFAT[j]; if (LETUP.includes(j)) { td = lok < .55 ? 0 : td * 1.7; ta = lok < .5 ? ta * .5 : ta; } dp = SIFAT[j][2] || dp; if (j === 'r') ta *= .55 + .45 * Math.sin(t * TAU * 24); }
        if (j === ' ') ta = .12;
        const ka = v ? .11 : .2; amp = lerp(amp, ta, ka); des = lerp(des, td, .3);
        if (fr) for (let k = 0; k < 3; k++) F[k] = lerp(F[k], fr[k] * geser, v ? .13 : .22);
        const maju = t / dur, turun = lerp(1.07, .9, maju), naik = o.tanya ? Math.max(0, maju - .72) * 1.25 : 0, tk = di && tekan.has(di) ? .13 * Math.sin(lok * Math.PI) : 0, alun = Math.sin(t * 5.2 + seed) * .035 * em[1] + Math.sin(t * 2.3 + seed * 2) * .05 * em[1];
        const getar = o.emosi === 'takut' || o.emosi === 'nangis' || o.emosi === 'tahan' ? Math.sin(t * TAU * 7) * .05 : Math.sin(t * TAU * 5.4) * .009;
        f0 = lerp(f0, dasar * em[0] * (turun + naik + tk * em[1] + alun + getar), .22);
        for (let k = 0; k < 3; k++) { const r = Math.exp(-Math.PI * LB[k] / SR), w = TAU * Math.min(F[k], 9000) / SR; c1[k] = 2 * r * Math.cos(w); c2[k] = -r * r; gg[k] = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r) * PG[k]; }
        const r = Math.exp(-Math.PI * dp * .55 / SR); d1 = 2 * r * Math.cos(TAU * dp / SR); d2 = -r * r; dg = (1 - r) * 1.1;
      }
      fase += f0 / SR; if (fase >= 1) fase -= 1;
      seed = (seed * 16807) % 2147483647; const ns = seed / 1073741823.5 - 1;
      // pulsa glotis sederhana: naik pelan, menutup cepat
      const gl = fase < .6 ? .5 - .5 * Math.cos(Math.PI * fase / .6) : fase < .78 ? Math.cos(Math.PI / 2 * (fase - .6) / .18) : 0; const e = gl - lp; lp = gl;
      const src = (e * 9 + ns * .035) * amp; let s = 0;
      for (let k = 0; k < 3; k++) { const y = gg[k] * src + c1[k] * y1[k] + c2[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; s += k === 1 ? -y : y; }
      const q = dg * ns * des + d1 * n1 + d2 * n2; n2 = n1; n1 = q; s = s * 3.2 + q * .3;
      hy = .995 * (hy + s - hx); hx = s; out[i] = hy;
    }
    const pinggir = Math.floor(.008 * SR); for (let i = 0; i < pinggir; i++) { out[i] *= i / pinggir; out[n - 1 - i] *= i / pinggir; }
    return S.ratakan(out, .13 * em[2]);
  };
  // Menyamakan kenyaringan (RMS bagian yang bersuara) dan menahan puncak.
  S.ratakan = (x, target) => {
    let e = 0, c = 0; for (let i = 0; i < x.length; i++) { const v = x[i] * x[i]; if (v > 1e-5) { e += v; c++; } }
    const g = c ? Math.min(12, target / Math.sqrt(e / c)) : 1; for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g * 1.15) / 1.15; return x;
  };

  // Mengubah tinggi suara rekaman tanpa mengubah lamanya: regangkan (WSOLA) lalu percepat.
  S.ubahNada = (x, p) => {
    if (Math.abs(p - 1) < .02) return x;
    const N = 1024, hop = 512, cari = 260, mw = Math.floor(x.length * p), y = new Float32Array(mw + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(TAU * i / N);
    let lalu = 0;
    for (let k = 0; k * hop < mw; k++) {
      const ideal = Math.floor(k * hop / p); let pos = ideal;
      if (k) { let best = -1e9; for (let d = -cari; d <= cari; d += 4) { const q = ideal + d; if (q < 0 || q + N >= x.length) continue; let s = 0; for (let i = 0; i < hop; i += 6) s += x[q + i] * (x[lalu + hop + i] || 0); if (s > best) { best = s; pos = q; } } }
      for (let i = 0; i < N; i++) y[k * hop + i] += (x[pos + i] || 0) * win[i]; lalu = pos;
    }
    const out = new Float32Array(x.length); for (let i = 0; i < out.length; i++) { const q = i * p, a = Math.floor(q); out[i] = lerp(y[a] || 0, y[a + 1] || 0, q - a); } return out;
  };
  // Membuang hening di ujung, lalu mengukur bukaan mulut 60 kali per detik.
  S.siapkanRekaman = (x, nada) => {
    let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v)); const amb = mx * .04; let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < amb) a++; while (b > a && Math.abs(x[b]) < amb) b--;
    a = Math.max(0, a - 1800); b = Math.min(x.length, b + 3500); const pcm = S.ratakan(S.ubahNada(x.slice(a, b), nada || 1), .14), f = SR / 60, amplop = [];
    for (let i = 0; i * f < pcm.length; i++) { let e = 0; const s = Math.floor(i * f); for (let k = 0; k < f; k++) e += (pcm[s + k] || 0) ** 2; amplop.push(Math.sqrt(e / f)); }
    const p = amplop.slice().sort((m, n) => m - n)[Math.floor(amplop.length * .92)] || 1; return { pcm, dur: pcm.length / SR, amplop: amplop.map(v => +clamp(Math.pow(Math.max(0, v / p - .1), .8), 0, 1).toFixed(3)) };
  };

  // Membaca WAV 16 bit (mono atau stereo) menjadi mono 44,1 kHz.
  S.dariWav = buf => {
    const d = new DataView(buf); let o = 12, kanal = 1, sr = 24000, x = null; if (d.byteLength < 44 || d.getUint32(0) !== 0x52494646) throw new Error('Bukan berkas WAV.');
    while (o + 8 <= d.byteLength) { const id = d.getUint32(o), n = Math.min(d.getUint32(o + 4, true), d.byteLength - o - 8); if (id === 0x666d7420) { kanal = d.getUint16(o + 10, true); sr = d.getUint32(o + 12, true); if (d.getUint16(o + 22, true) !== 16) throw new Error('WAV harus 16 bit.'); } if (id === 0x64617461) { x = new Float32Array(Math.floor(n / 2 / kanal)); for (let i = 0; i < x.length; i++) { let s = 0; for (let k = 0; k < kanal; k++) s += d.getInt16(o + 8 + (i * kanal + k) * 2, true); x[i] = s / kanal / 32768; } } o += 8 + n + (n & 1); }
    if (!x) throw new Error('WAV kosong.'); return S.ubahLaju(x, sr, SR);
  };
  S.ubahLaju = (x, dari, ke) => { // interpolasi sinc berjendela
    if (dari === ke) return x; const r = dari / ke, n = Math.floor(x.length / r), y = new Float32Array(n), f = Math.min(1, 1 / r), T = 8;
    for (let i = 0; i < n; i++) { const c = i * r, a = Math.floor(c); let s = 0, w = 0; for (let k = a - T + 1; k <= a + T; k++) { const u = c - k, z = u * f * Math.PI, h = (Math.abs(z) < 1e-6 ? 1 : Math.sin(z) / z) * (.5 + .5 * Math.cos(Math.PI * u / T)); w += h; if (k >= 0 && k < x.length) s += x[k] * h; } y[i] = s / w; } return y;
  };
  S.wavMono = (x, sr) => { const b = new ArrayBuffer(44 + x.length * 2), d = new DataView(b), t = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); }; t(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, clamp(x[i], -1, 1) * 32767, true); return b; };
  // Satu rekaman berisi beberapa dialog dipotong di jeda-jedanya. kira: perkiraan lama tiap dialog.
  // Mengembalikan null kalau jumlah atau panjang potongannya tidak masuk akal.
  S.potongSuara = (x, kira) => {
    const N = kira.length; if (N === 1) return [x]; const h = Math.round(SR * .01), e = []; for (let i = 0; i + h <= x.length; i += h) { let s = 0; for (let k = 0; k < h; k += 2) s += x[i + k] ** 2; e.push(Math.sqrt(s / h * 2)); }
    const keras = e.slice().sort((a, b) => a - b)[Math.floor(e.length * .9)] || 0, amb = keras * .07; let a0 = e.findIndex(v => v > amb), a1 = e.length - 1; while (a1 > 0 && e[a1] <= amb) a1--; if (a0 < 0) return null;
    const jeda = []; for (let i = a0; i <= a1; i++) if (e[i] <= amb) { let j = i; while (j <= a1 && e[j] <= amb) j++; if (j - i >= 25) jeda.push({ a: i, b: j, p: (j - i) / 100 }); i = j; }
    if (jeda.length < N - 1) return null;
    // pilih N-1 jeda: jeda panjang disukai, dan panjang tiap potongan harus mirip perkiraan (diskalakan ke rekaman ini)
    const diam = jeda.slice().sort((p, q) => q.p - p.p).slice(0, N - 1).reduce((s, j) => s + j.p, 0), skala = Math.max(.1, (a1 - a0) / 100 - diam) / kira.reduce((s, v) => s + v, 0), M = jeda.length, beda = (d, k) => Math.log(Math.max(.05, d) / Math.max(.15, kira[k] * skala)) ** 2 * 1.6, suka = j => -Math.min(1.2, j.p) * 1.5;
    let B = jeda.map(j => ({ n: beda((j.a - a0) / 100, 0) + suka(j), jalur: [j] }));
    for (let k = 1; k < N - 1; k++) { const C = jeda.map(() => null); for (let i = k; i < M; i++) for (let q = k - 1; q < i; q++) if (B[q]) { const n = B[q].n + beda((jeda[i].a - jeda[q].b) / 100, k) + suka(jeda[i]); if (!C[i] || n < C[i].n) C[i] = { n, jalur: B[q].jalur.concat(jeda[i]) }; } B = C; }
    let pilih = null; B.forEach((b, i) => { if (b) { const n = b.n + beda((a1 + 1 - jeda[i].b) / 100, N - 1); if (!pilih || n < pilih.n) pilih = { n, jalur: b.jalur }; } }); if (!pilih) return null;
    const tepi = [a0].concat(pilih.jalur.flatMap(j => [j.a, j.b]), a1 + 1), out = []; for (let k = 0; k < N; k++) { const s = tepi[k * 2], t = tepi[k * 2 + 1], r = (t - s) / 100 / (kira[k] * skala); if (r < .5 || r > 2.0) return null; let daya = 0, cnt = 0; for (let i = s; i < t; i++) { daya += e[i] * e[i]; cnt++; } if (!cnt || Math.sqrt(daya / cnt) < keras * .14) return null; out.push(x.slice(Math.max(0, (s - 4) * h), Math.min(x.length, (t + 8) * h))); }
    return out;
  };

  // ---------- musik ----------
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const petik = (L, R, t, m, g, pan, panjang) => { const f = mtof(m), s = Math.floor(t * SR), n = Math.min(Math.floor((panjang || 1.3) * SR), L.length - s), a = TAU * f / SR, d = 1 / ((panjang || 1.3) * .28 * SR); for (let i = 0; i < n; i++) { const e = Math.exp(-i * d) * Math.min(1, i / 90) * g, v = (Math.sin(a * i) + .35 * Math.sin(a * 2 * i) * Math.exp(-i * d * 2) + .22 * Math.sin(a * 4.02 * i) * Math.exp(-i * d * 5)) * e; L[s + i] += v * (1 - pan); R[s + i] += v * pan; } };
  const bantal = (L, R, t, dur, m, g) => { const s = Math.floor(t * SR), n = Math.min(Math.floor(dur * SR), L.length - s), a = TAU * mtof(m) / SR; for (let i = 0; i < n; i++) { const u = i / n, e = Math.sin(Math.PI * Math.min(1, Math.min(u, 1 - u) * 5) / 2) * g; L[s + i] += (Math.sin(a * i) + .3 * Math.sin(a * 2.003 * i)) * e; R[s + i] += (Math.sin(a * 1.004 * i) + .3 * Math.sin(a * 1.997 * i)) * e; } };
  const kocok = (L, R, t, g) => { const s = Math.floor(t * SR), n = Math.min(2600, L.length - s); let q = 3 + s, h = 0; for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; const w = q / 1073741823.5 - 1, v = (w - h) * Math.exp(-i / 520) * g; h = w; L[s + i] += v; R[s + i] += v; } };
  const LAGU = {
    hangat: { bpm: 84, akor: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]], pola: [1, 3, 2, 4, 3, 2, 4, 3], bantal: .02, petik: .06, kocok: .012 },
    ceria: { bpm: 116, akor: [[48, 60, 64, 67, 72], [43, 59, 62, 67, 71], [45, 60, 64, 69, 72], [41, 60, 65, 69, 72]], pola: [1, 4, 2, 3, 4, 2, 3, 4], bantal: .012, petik: .065, kocok: .024 },
    sedih: { bpm: 62, akor: [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], pola: [1, 2, 3, 4, 3, 2, 3, 2], bantal: .03, petik: .052, kocok: 0 },
    tegang: { bpm: 96, akor: [[38, 50, 53, 57, 62], [38, 50, 53, 58, 62], [36, 48, 51, 55, 60], [37, 49, 52, 56, 61]], pola: [1, 1, 2, 1, 1, 3, 1, 2], bantal: .034, petik: .045, kocok: .01 }
  };
  // Panjang gelombang suasana (detik), nada dasar dan jarak lapisan yang mengambang.
  const GELAP = { horor: [6.4, 33, 13], mistis: [7.6, 38, 7], psikologis: [5.8, 40, 12.16], misteri: [6, 41, 15], teror: [3.6, 35, 6], kejut: [4.8, 34, 1] };
  S.musikDinamis = (p, lagu = p.lagu) => p.dinamis === undefined ? !!lagu || Object.hasOwn(GELAP, p.musik) : p.dinamis === true;
  const suasana = (L, R, nama, dur) => {
    const [bar, dasar, jarak] = GELAP[nama];
    for (let i = 0; i * bar < dur; i++) {
      const t = i * bar, m = dasar + [0, 0, -2, 1, 0, -5, -1][i % 7], pan = i % 2 ? .72 : .28;
      bantal(L, R, t, bar * 1.27, m, .048);
      bantal(L, R, t + .18, bar * 1.18, m + jarak, .024);
      derau(L, R, t, bar, 210, 570 + S.acak(i) * 800, 4, .027, 'lewat', pan, 1 - pan);
      if (nama === 'mistis') {
        // Bilah logam dengan pantulan terlambat di sisi lain, gong rendah tiap dua gatra.
        if (!(i % 2)) lonceng(L, R, t, dasar, .065, bar, .5);
        for (const [j, u] of [.06, .31, .44, .82].entries()) {
          const nada = dasar + 24 + [0, 1.35, 7.1, 3.2, 8.4, 7.1, 1.35][(i * 4 + j) % 7];
          lonceng(L, R, t + u * bar, nada, .055, 2.8, pan);
          lonceng(L, R, t + u * bar + .19, nada + .06, .018, 3.1, 1 - pan);
        }
      } else if (nama === 'misteri') {
        for (const [j, nada] of [19, 24, 26, 15, 22].entries()) petik(L, R, t + j * .75, m + nada, .077, j % 2 ? pan : 1 - pan, 3.2);
      } else if (nama === 'teror') {
        for (let j = 0; j < 8; j++) sapu(L, R, t + j * bar / 8, .4, mtof(m + (j === 6 ? 13 : 12)), 47, j % 3 ? .044 : .085, { warna: [1, .45, .32], naik: .012 });
      } else {
        const f = mtof(m + (nama === 'psikologis' ? 24 : 19)), naik = nama === 'kejut';
        sapu(L, R, t, bar, f, f * (naik ? 2.2 : .93), .031, { pan, naik: bar * (naik ? .85 : .34), getar: [5, .009], redam: .65, warna: [1, .36, .18] });
        if (nama === 'horor') sapu(L, R, t, 2.7, 108, 42, .078, { naik: .09, warna: [1, .5, .24] });
        if (nama === 'psikologis') sapu(L, R, t + .12, bar, f + 3, f * .93 + 7, .019, { pan: 1 - pan, naik: 1, redam: .6 });
      }
    }
  };
  S.musik = (nama, dur) => {
    const n = Math.ceil(dur * SR), L = new Float32Array(n), R = new Float32Array(n), l = LAGU[nama];
    if (Object.hasOwn(GELAP, nama)) suasana(L, R, nama, dur);
    else if (l) {
      const k = 60 / l.bpm, bar = 4 * k;
      for (let b = 0; b * bar < dur; b++) { const c = l.akor[b % 4], t = b * bar; for (const m of c.slice(1, 4)) bantal(L, R, t, bar * 1.04, m, l.bantal); petik(L, R, t, c[0], l.petik * 1.5, .5, 2); if (t + 2 * k < dur) petik(L, R, t + 2 * k, c[0], l.petik * 1.1, .5, 1.4); for (let i = 0; i < 8; i++) { const u = t + i * k / 2; if (u >= dur) break; if (l.kocok) kocok(L, R, u, l.kocok * (i % 2 ? 1 : .5)); if (b % 4 === 3 && i === 7) continue; petik(L, R, u, c[l.pola[i]] + 12 * (b % 8 > 3 && i % 4 === 2 ? 1 : 0), l.petik * (.7 + .3 * S.acak(b * 8 + i)), .3 + .4 * S.acak(i + b * 3)); } }
    } else return [L, R];
    const f = Math.min(n, Math.floor(1.2 * SR)); for (let i = 0; i < f; i++) { const e = i / f; L[n - 1 - i] *= e; R[n - 1 - i] *= e; } return [L, R];
  };
  // ---------- efek suara: semuanya dihitung sendiri, tanpa rekaman ----------
  // sapu: nada yang bergeser dari f0 ke f1. warna: isi nada tambahan. getar: [kali per detik, besar].
  const sapu = (L, R, t, d, f0, f1, g, o) => { o = o || {}; const s = Math.floor(t * SR), n = Math.min(Math.floor(d * SR), L.length - s), w = o.warna || [1], pan = o.pan === undefined ? .5 : o.pan, naik = (o.naik || .006) * SR; let f = 0; for (let i = 0; i < n; i++) { if (s + i < 0) continue; const u = i / n, v = i / SR; f += TAU * (f0 * Math.pow(f1 / f0, u)) * (o.getar ? 1 + o.getar[1] * Math.sin(TAU * o.getar[0] * v) : 1) / SR; let x = 0; for (let k = 0; k < w.length; k++) x += w[k] * Math.sin(f * (k + 1)); const e = Math.min(1, i / naik) * (o.tahan ? Math.min(1, (n - i) / (.06 * SR)) : Math.pow(1 - u, o.redam || 2)) * g; L[s + i] += x * e * (1 - pan) * 2; R[s + i] += x * e * pan * 2; } };
  // derau: desis yang disaring di sekitar f0 sampai f1. bentuk: 'pukul' (langsung keras) atau 'lewat' (datang lalu pergi).
  const derau = (L, R, t, d, f0, f1, q, g, bentuk, pan0, pan1) => { const s = Math.floor(t * SR), n = Math.min(Math.floor(d * SR), L.length - s); let b = 7 + ((s * 13) % 99991 + 99991) % 99991, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const u = i / n; b = (b * 16807) % 2147483647; const x = b / 1073741823.5 - 1, f = f0 * Math.pow(f1 / f0, u), c = 2 * Math.sin(Math.PI * Math.min(f, SR / 7) / SR), h = x - y1 - y2 / q; y2 += c * h; y1 += c * y2; if (s + i < 0) continue; const e = (bentuk === 'lewat' ? Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), 2) : Math.min(1, i / 60) * Math.pow(1 - u, 3)) * g, p = lerp(pan0 === undefined ? .5 : pan0, pan1 === undefined ? .5 : pan1, u); L[s + i] += y2 * e * (1 - p) * 2; R[s + i] += y2 * e * p * 2; } };
  const lonceng = (L, R, t, m, g, d, pan) => { const f = mtof(m), s = Math.floor(t * SR), n = Math.min(Math.floor(d * SR), L.length - s); for (let i = 0; i < n; i++) { if (s + i < 0) continue; const v = i / SR, e = Math.min(1, i / 40) * Math.exp(-v * 4.6 / d) * g, x = (Math.sin(TAU * f * v) + .4 * Math.sin(TAU * f * 2.76 * v) * Math.exp(-v * 9) + .22 * Math.sin(TAU * f * 5.4 * v) * Math.exp(-v * 18)) * e; L[s + i] += x * (1 - pan) * 2; R[s + i] += x * pan * 2; } };
  const BRASS = [1, .7, .5, .32, .2, .12], EFEK = {
    dentang: (L, R, t) => { petik(L, R, t, 79, .13, .4, .7); petik(L, R, t + .07, 84, .15, .6, .9); petik(L, R, t, 55, .13, .5, .8); },
    ting: (L, R, t) => { lonceng(L, R, t, 88, .095, .7, .45); lonceng(L, R, t + .09, 95, .085, .8, .55); },
    kilau: (L, R, t) => [84, 88, 91, 96, 100].forEach((m, i) => lonceng(L, R, t + i * .055, m, .066, .6, .3 + i * .1)),
    tanya: (L, R, t) => { sapu(L, R, t, .13, 330, 350, .1, { warna: [1, .25], redam: 1 }); sapu(L, R, t + .14, .24, 400, 590, .1, { warna: [1, .25], redam: 1 }); },
    boing: (L, R, t) => sapu(L, R, t, .5, 190, 330, .12, { warna: [1, .5, .25], getar: [17, .2], redam: 1.6 }),
    dentum: (L, R, t) => { sapu(L, R, t, .42, 125, 44, .22, { warna: [1, .3], redam: 1.8, naik: .003 }); derau(L, R, t, .12, 900, 300, 1.2, .16, 'pukul'); },
    merinding: (L, R, t) => {
      for (const [f, p] of [[220, .35], [233, .65]]) sapu(L, R, t, 1.0, f, f * .985, .062, { warna: [1, .4, .18], getar: [5.5, .01], tahan: 1, naik: .22, pan: p });
      derau(L, R, t, 1.0, 1800, 2400, 3.2, .035, 'lewat', .3, .7);
    },
    gores: (L, R, t) => { derau(L, R, t, .13, 900, 3200, 3, .25, 'lewat'); derau(L, R, t + .12, .24, 3600, 500, 3, .28, 'lewat'); sapu(L, R, t + .12, .22, 900, 180, .05, { warna: [1, .6, .4], redam: 1 }); },
    benar: (L, R, t) => { lonceng(L, R, t, 79, .085, .5, .45); lonceng(L, R, t + .16, 84, .095, .9, .55); },
    salah: (L, R, t) => { for (const d of [0, .2]) sapu(L, R, t + d, d ? .34 : .15, 155, 150, .075, { warna: [1, .8, .7, .5, .4, .3], tahan: 1 }); },
    drum: (L, R, t) => { const pukul = (u, f, g, p) => { sapu(L, R, u, .15, f, f * .72, g, { warna: [1, .3], redam: 2.4, naik: .002, pan: p }); derau(L, R, u, .08, 1900, 1300, .8, g * .7, 'pukul', p, p); }; pukul(t, 215, .19, .4); pukul(t + .15, 165, .21, .6); sapu(L, R, t + .36, .17, 95, 48, .24, { redam: 2, naik: .002 }); derau(L, R, t + .36, .6, 6200, 6200, 1.1, .15, 'pukul', .45, .6); },
    trombon: (L, R, t) => [[0, .24, 233], [.26, .24, 220], [.52, .24, 208], [.78, .62, 196]].forEach(([d, l, f], i) => sapu(L, R, t + d, l, f, i === 3 ? f * .9 : f * .985, .08, { warna: BRASS, tahan: 1, naik: .03, getar: i === 3 ? [6.5, .022] : null })),
    jangkrik: (L, R, t) => { for (const [d, p] of [[0, .3], [.52, .68]]) for (let k = 0; k < 4; k++) sapu(L, R, t + d + k * .062, .046, 4300, 4450, .105, { tahan: 0, redam: .7, pan: p, naik: .012 }); },
    tegang: (L, R, t) => [[0, 110, .3], [.3, 104, .3], [.6, 92.5, .95]].forEach(([d, f, l]) => { sapu(L, R, t + d, l, f, f * .995, .085, { warna: BRASS, redam: 1.2, naik: .008 }); sapu(L, R, t + d, .2, 90, 45, .13, { redam: 2 }); }),
    derit: (L, R, t) => {
      sapu(L, R, t, 1.16, 245, 510, .058, { warna: [1, .64, .38, .2], getar: [19, .065], naik: .1, redam: .65, pan: .32 });
      derau(L, R, t, 1.18, 660, 1450, 9, .044, 'lewat', .32, .64);
      sapu(L, R, t + .76, .48, 360, 178, .044, { getar: [14, .1], warna: BRASS });
    },
    petir: (L, R, t) => {
      derau(L, R, t, .43, 3600, 280, 1.2, .19, 'pukul', .68, .34);
      derau(L, R, t + .04, 1.92, 185, 54, 3, .52, 'pukul', .35, .73);
      sapu(L, R, t + .025, 1.38, 78, 36, .12, { getar: [16, .13], warna: [1, .5] });
    },
    jantung: (L, R, t) => {
      for (const u of [t, t + .72, t + 1.33]) {
        sapu(L, R, u, .18, 94, 47, .15, { naik: .018, warna: [1, .36] });
        sapu(L, R, u + .165, .13, 128, 62, .095, { naik: .012 });
      }
    },
    kejut: (L, R, t) => {
      sapu(L, R, t, .96, 110, 34, .24, { warna: [1, .48, .28], naik: .002 });
      for (const [f, pan] of [[311, .28], [330, .72]]) sapu(L, R, t, .58, f, f * .88, .085, { pan, warna: [1, .6, .4, .2], getar: [11, .02] });
      derau(L, R, t, .46, 2800, 420, 2.2, .16, 'pukul');
    },
    dengung: (L, R, t) => {
      sapu(L, R, t, 1.1, 2180, 2160, .032, { tahan: 1, naik: .08, pan: .5 });
      sapu(L, R, t, 1.1, 110, 108, .045, { warna: [1, .4], tahan: 1, naik: .06, pan: .5 });
      derau(L, R, t, 1.1, 2400, 1800, 3, .035, 'lewat', .35, .65);
    },
    // antar adegan
    desir: (L, R, t) => { derau(L, R, t - .1, .45, 240, 980, 1.8, .18, 'lewat', .2, .8); },
    detak: (L, R, t) => { derau(L, R, t - .12, .4, 500, 2200, 1.6, .1, 'lewat', .8, .2); for (let k = 0; k < 4; k++) { sapu(L, R, t + .02 + k * .17, .05, k % 2 ? 1500 : 2100, k % 2 ? 1200 : 1700, .16, { redam: 3, naik: .001, pan: k % 2 ? .6 : .4 }); } },
    lonceng: (L, R, t) => { lonceng(L, R, t, 76, .07, 1.2, .4); lonceng(L, R, t + .22, 72, .07, 1.3, .6); },
    // langkah kaki tokoh yang berjalan, dan barang yang berpindah tangan
    langkah: (L, R, t, e) => {
      if (!e?.lama) {
        for (const [u, pan] of [[0, .27], [.59, .67], [1.12, .38]]) {
          sapu(L, R, t + u, .19, 136, 54, .1, { warna: [1, .33], pan });
          derau(L, R, t + u + .023, .18, 1600, 360, 1.6, .09, 'pukul', pan, pan);
        }
        return;
      }
      const n = Math.max(2, Math.round(e.lama / .23)); for (let k = 0; k < n; k++) { const p = e.pan !== undefined ? lerp(e.pan, .5, k / n) : .5; sapu(L, R, t + k * .23, .07, 150, 70, .075, { redam: 2.4, naik: .002, pan: p }); derau(L, R, t + k * .23, .045, 1300, 700, 1, .045, 'pukul', p, p); }
    },
    serah: (L, R, t) => { derau(L, R, t - .05, .12, 1100, 2300, 1.4, .08, 'lewat', .4, .6); sapu(L, R, t + .03, .09, 300, 210, .08, { redam: 2.2, naik: .002 }); },
    // pengiring gambar sisipan
    naik: (L, R, t) => { for (let k = 0; k < 7; k++) sapu(L, R, t + k * .06, .045, 520 + k * 75, 560 + k * 75, .05, { warna: [1, .3], redam: 1.4, naik: .002 }); lonceng(L, R, t + .46, 91, .08, .7, .5); sapu(L, R, t + .46, .2, 150, 70, .12, { redam: 2, naik: .003 }); },
    kertas: (L, R, t) => { derau(L, R, t, .24, 1300, 4200, 1.3, .17, 'lewat', .85, .45); sapu(L, R, t + .21, .16, 170, 80, .17, { redam: 2.2, naik: .002 }); derau(L, R, t + .21, .07, 2400, 1500, 1, .12, 'pukul'); },
    getar: (L, R, t) => { for (const d of [0, .2]) sapu(L, R, t + d, .15, 158, 158, .05, { warna: [1, .7, .6, .3], getar: [31, .05], tahan: 1 }); lonceng(L, R, t + .04, 86, .055, .5, .45); lonceng(L, R, t + .18, 91, .06, .7, .55); },
    pesan: (L, R, t) => { sapu(L, R, t + .42, .09, 520, 860, .17, { warna: [1, .2], redam: 1.2 }); sapu(L, R, t + .52, .12, 780, 1180, .15, { warna: [1, .2], redam: 1.4 }); }
  };
  S.JENIS_EFEK = Object.keys(EFEK);
  S.FOLEY = {};
  S.pasangFoley = map => { S.FOLEY = map && typeof map === 'object' ? Object.assign({}, map) : {}; };
  const FOLEY_GAIN = { kejut: .35, petir: .32, derit: .24, jantung: .24, langkah: .22, dengung: .18 };
  const putarFoley = (L, R, t, pcm, gain, pan) => {
    const s = Math.floor(t * SR), f = Math.min(Math.floor(.015 * SR), pcm.length >> 2), p = pan === undefined ? .5 : pan;
    const gL = gain * (1 - p) * 2, gR = gain * p * 2;
    for (let i = 0; i < pcm.length && s + i < L.length; i++) {
      if (s + i < 0) continue;
      const e = i < f ? i / f : i > pcm.length - f ? (pcm.length - 1 - i) / f : 1, v = pcm[i] * e;
      L[s + i] += v * gL; R[s + i] += v * gR;
    }
  };
  const efek = (L, R, e) => { const s = Math.floor(e.t * SR); if (s < 0) return; if (e.jenis === 'pop') { const n = Math.min(Math.floor(.09 * SR), L.length - s); let f = 0; for (let i = 0; i < n; i++) { const u = i / n; f += TAU * lerp(420, 980, u) / SR; const v = Math.sin(f) * (1 - u) * (1 - u) * .11; L[s + i] += v; R[s + i] += v; } } if (e.jenis === 'kaget') { petik(L, R, e.t, 79, .13, .4, .7); petik(L, R, e.t + .07, 84, .15, .6, .9); petik(L, R, e.t, 55, .13, .5, .8); } const fk = e.jenis === 'langkah' && e.lama ? null : S.FOLEY[e.jenis]; if (fk) { putarFoley(L, R, e.t, fk, FOLEY_GAIN[e.jenis] || .24, e.pan); return; } if (EFEK[e.jenis]) EFEK[e.jenis](L, R, e.t, e); };

  // PCM stereo 16 bit berselang-seling. Satu penguat untuk kedua kanal menjaga posisi instrumen.
  const putarLagu = (L, R, lagu) => {
    const n = L.length, panjang = lagu.length / 2, batas = Math.min(n, panjang) * 2;
    let daya = 0, aktif = 0, puncak = 0;
    for (let i = 0; i < batas; i++) {
      const x = Math.abs(lagu[i]); puncak = Math.max(puncak, x);
      if (x > 32) { daya += x * x; aktif++; }
    }
    if (!aktif) return;
    const g = Math.min(.043 / Math.sqrt(daya / aktif), .32 / puncak, 12 / 32768);
    const silang = Math.min(Math.floor(panjang / 5), Math.floor(.25 * SR)), keluar = Math.min(n / 4, 1.2 * SR);
    for (let i = 0, j = 0; i < n; i++, j++) {
      const k = j - (panjang - silang), v = g * Math.min(1, i / (.12 * SR), (n - 1 - i) / keluar);
      let l = lagu[j * 2], r = lagu[j * 2 + 1];
      if (k >= 0 && n - i > panjang - j) {
        l = lerp(l, lagu[k * 2], k / silang); r = lerp(r, lagu[k * 2 + 1], k / silang);
        if (j === panjang - 1) j = silang - 1;
      }
      L[i] = l * v; R[i] = r * v;
    }
  };

  const petunjuk = teks => {
    if (/jumpscare|tiba[- ]tiba|mendadak|menjerit|menerkam|menyergap|terkejut|di belakangmu/i.test(teks)) return 'kejut';
    if (/petir|guntur|halilintar|kilat|geledek/i.test(teks)) return 'petir';
    if (/berderit|derit|engsel|pintu.*(?:terbuka|membuka|bergerak)/i.test(teks)) return 'derit';
    if (/langkah|berjalan|berjingkat|tapak kaki/i.test(teks)) return 'langkah';
    if (/jantung|berdebar|berdetak|degup|detak/i.test(teks)) return 'detak';
    if (/dengung|berdengung|statis|tinnitus|headset.*(?:memekakkan|nyaring)/i.test(teks)) return 'dengung';
    return '';
  };
  const manual = x => x?.efek && x.asal?.efek !== 'o';
  const dinamika = (p, al, L, R, musik, ve, lokal) => {
    const adegan = al.adegan?.length ? al.adegan : [{ t0: 0, t1: al.dur }], pop = new Set();
    let awal = 0, gain = .7, terakhir = -10, kiri, kanan;
    for (let i = 0; i < adegan.length; i++) {
      const ad = adegan[i], a = p.adegan?.[i], skor = p.skor?.[i];
      let akhir = awal;
      while (akhir < al.dialog.length && (al.dialog[akhir].adegan ?? 0) === i) akhir++;
      // Skor memilih satu isyarat per adegan, teks menentukan jeda terdekat.
      let sasaran = skor?.efek === 'kejut' && akhir > awal ? akhir - 1 : awal;
      if (skor?.efek) for (let j = awal; j < akhir; j++) if (petunjuk(al.dialog[j].teks) === skor.efek) { sasaran = j; break; }
      for (let j = awal; j < Math.max(awal + 1, akhir); j++) {
        const d = j < akhir ? al.dialog[j] : null, b = a?.baris?.[j - awal], lanjut = j + 1 < akhir ? al.dialog[j + 1] : null;
        const t0 = j === awal ? ad.t0 : d.t, t1 = lanjut ? lanjut.t : ad.t1;
        const teks = (j === awal && a?.arah ? a.arah + ' ' : '') + (d?.teks || '');
        const puncak = lokal === 'kejut' && i === adegan.length - 1 && j + 1 >= akhir;
        let jenis = skor ? (j === sasaran ? skor.efek : '') : puncak || b?.emosi === 'kaget' ? 'kejut' : petunjuk(teks);
        const takut = d?.emosi === 'takut' || /takut|hantu|teror|dikejar|merinding|bayangan|sosok|menyeramkan|pocong|kuntilanak/i.test(teks);
        const tegang = skor ? skor.tegang : jenis === 'kejut' ? 3 : jenis || takut ? 2 : ad.waktu === 'malam' || lokal === 'teror' ? 1 : 0;
        if (!skor && !jenis && takut) jenis = 'detak';
        if (d && !manual(b)) pop.add(d.t - .1);
        const t = d ? d.t + (d.hening ? .1 : d.dur + .025) : t0 + (t1 - t0) * .7;
        if (manual(a) || manual(b) || !ve || !skor && jenis !== 'kejut' && t - terakhir < 2.4) jenis = '';
        const kejut = jenis === 'kejut';
        if (musik) {
          const s = Math.floor(t0 * SR), n = Math.floor(t1 * SR), titik = Math.floor(t * SR);
          const awalKurva = (.58 + tegang * .2), kemiringan = .18 / Math.max(1, (kejut ? titik : n) - s);
          for (let k = s; k < n; k++) {
            const target = awalKurva + Math.min(.18, (k - s) * kemiringan);
            gain += (target - gain) / (.16 * SR);
            const jarak = (k - titik) / SR;
            const g = kejut ? gain * clamp(jarak < 0 ? (-jarak - .24) / .15 : jarak / .29, 0, 1) : gain;
            L[k] *= g; R[k] *= g;
          }
        }
        if (!jenis) continue;
        // Sejajarkan serangan sesudah kalimat dan batasi ekor sampai sebelum suara berikutnya.
        const s = Math.ceil(t * SR), n = Math.min(2 * SR, Math.floor(t1 * SR) - s);
        if (n <= 0) continue;
        kiri ??= new Float32Array(2 * SR); kanan ??= new Float32Array(2 * SR);
        const x = kiri.subarray(0, n), y = kanan.subarray(0, n); x.fill(0); y.fill(0);
        const ej = jenis === 'detak' ? 'jantung' : jenis, fk = S.FOLEY[ej];
        if (fk) putarFoley(x, y, 0, fk, FOLEY_GAIN[ej] || .24, .5);
        else EFEK[ej](x, y, 0);
        for (let k = 0; k < n; k++) {
          const g = ve * 2 * Math.min(1, (n - 1 - k) / (.02 * SR));
          L[s + k] += x[k] * g; R[s + k] += y[k] * g;
        }
        terakhir = t;
      }
      awal = akhir;
    }
    return pop;
  };

  const ambient = (L, R, al, vol) => {
    for (const ad of al.adegan || []) {
      if (!ad.tempat) continue;
      const d = ad.t1 - ad.t0; if (d <= .2) continue;
      const s0 = Math.max(0, Math.floor(ad.t0 * SR)), s1 = Math.min(L.length, Math.floor(ad.t1 * SR)), n = s1 - s0; if (n <= 0) continue;
      const aL = new Float32Array(n), aR = new Float32Array(n), cuaca = ad.tempat.cuaca;
      if (cuaca === 'hujan') {
        const fh = S.FOLEY.hujan;
        if (fh && fh.length > 1000) {
          const silang = Math.min(Math.floor(fh.length / 5), Math.floor(.25 * SR)), gH = .08 * vol;
          for (let i = 0, j = 0; i < n; i++, j++) {
            let v = fh[j];
            const k = j - (fh.length - silang);
            if (k >= 0 && n - i > fh.length - j) { v = lerp(v, fh[k], k / silang); if (j === fh.length - 1) j = silang - 1; }
            aL[i] += v * gH; aR[i] += v * gH;
          }
        } else derau(aL, aR, 0, d, 1800, 3400, 1.4, .018 * vol, 'lewat', .3, .7);
      } else if (cuaca === 'kabut' || (ad.suasana || []).some(s => s.jenis === 'kabut' || s.jenis === 'dingin')) {
        derau(aL, aR, 0, d, 190, 420, 2.2, .015 * vol, 'lewat', .25, .75);
      } else if (ad.waktu === 'malam' && ad.tempat.ruang === 'luar') {
        derau(aL, aR, 0, d, 220, 390, 2.5, .009 * vol, 'lewat', .4, .6);
        for (let t = .6; t + .5 < d; t += 3.6) for (let k = 0; k < 3; k++) sapu(aL, aR, t + k * .065, .045, 4200, 4350, .012 * vol, { redam: .8, pan: (Math.floor(t) % 2) ? .3 : .7, naik: .01 });
      } else continue;
      const f = Math.min(Math.floor(n / 2), Math.floor(.25 * SR));
      for (let i = 0; i < n; i++) { const e = i < f ? i / f : i > n - f ? (n - 1 - i) / f : 1; L[s0 + i] += aL[i] * e; R[s0 + i] += aR[i] * e; }
    }
  };

  // rekaman: { [id baris]: { pcm } }. simpan: Map untuk suara yang sudah pernah dihitung.
  // lagu: PCM stereo Int16Array 44,1 kHz, sedikitnya setengah detik, menggantikan musik lokal.
  S.campurSuara = (p, al, rekaman, simpan, lagu) => {
    rekaman = rekaman || {}; const n = Math.ceil(al.dur * SR), vL = new Float32Array(n), vR = new Float32Array(n), vol = p.volMusik === undefined ? .5 : p.volMusik;
    const musik = vol > 0 && (!!lagu || p.musik !== 'tanpa');
    const [L, R] = musik && !lagu ? S.musik(p.musik, al.dur) : [new Float32Array(n), new Float32Array(n)];
    for (const d of al.dialog) {
      if (d.hening) continue; const c = d.c || { nada: (S.pengisi(p, 'Narator') || {}).nada || p.nadaNarator || 1.12, suara: p.suaraNarator || 'mainan' };
      const dariRek = !!(rekaman[d.id] && rekaman[d.id].pcm);
      let pcm = dariRek ? rekaman[d.id].pcm : null;
      if (!pcm) { if (c.suara === 'diam') continue; const kunci = [d.teks, c.nada, d.emosi, p.tempo].join('|'); pcm = simpan && simpan.get(kunci); if (!pcm) { pcm = S.suaraMainan(d.bunyi, d.dur, { nada: c.nada, emosi: d.emosi, tanya: /\?\s*$/.test(d.teks), no: d.no }); simpan && simpan.set(kunci, pcm); } }
      let gain = 1;
      if (dariRek && pcm.length) {
        let sumSq = 0, peak = 0;
        for (let i = 0; i < pcm.length; i++) { const a = Math.abs(pcm[i]); sumSq += pcm[i] * pcm[i]; if (a > peak) peak = a; }
        const rms = Math.sqrt(sumSq / pcm.length);
        if (rms > .005 && peak > .01) gain = Math.min(clamp(.16 / rms, .55, 1.85), .85 / peak);
      }
      let pan = .5;
      const tok = d.tokoh >= 0 && al.adegan && al.adegan[d.adegan]?.tokoh?.[d.tokoh];
      if (tok) {
        const x = S.posisi ? S.posisi(tok, d.t + d.dur * .5) : tok.x;
        if (Number.isFinite(x)) pan = .5 + clamp((x - 540) / 540, -1, 1) * .12;
      }
      const gL = gain * (1 - (pan - .5)), gR = gain * (1 + (pan - .5));
      const s = Math.floor(d.t * SR); for (let i = 0; i < pcm.length && s + i < n; i++) { vL[s + i] += pcm[i] * gL; vR[s + i] += pcm[i] * gR; }
    }
    if (musik) {
      if (lagu) putarLagu(L, R, lagu);
      let e = 0; const naik = 1 - Math.exp(-1 / (.03 * SR)), turun = 1 - Math.exp(-1 / (.45 * SR));
      for (let i = 0; i < n; i++) { const v = Math.min(1, Math.max(Math.abs(vL[i]), Math.abs(vR[i])) * 9); e += (v - e) * (v > e ? naik : turun); const g = vol * 2 * (1 - .5 * e); L[i] *= g; R[i] *= g; }
    }
    const ve = p.volEfek === undefined ? .5 : p.volEfek; // .5 = keras bawaan
    if (ve > 0) ambient(L, R, al, ve);
    const pop = (musik || ve) && S.musikDinamis(p, lagu) && dinamika(p, al, L, R, musik, ve, lagu ? '' : p.musik);
    const bunyi = pop ? al.bunyi.filter(e => !((e.jenis === 'pop' || e.jenis === 'kaget') && pop.has(e.t))) : al.bunyi;
    if (musik && S.musikDinamis(p, lagu)) for (const e of bunyi) if (e.jenis === 'kejut' || e.jenis === 'dentum') {
      const a = Math.max(0, Math.floor((e.t - .38) * SR)), b = Math.min(n, Math.floor((e.t + .25) * SR));
      for (let i = a; i < b; i++) {
        const dt = i / SR - e.t;
        const g = dt < -.02 ? clamp((-dt - .02) / .36, .04, 1) : dt < 0 ? .04 : clamp(dt / .25, .04, 1);
        L[i] *= g; R[i] *= g;
      }
    }
    if (ve === .5) for (const e of bunyi) efek(L, R, e); else if (ve > 0 && bunyi.length) { const a = new Float32Array(n), b = new Float32Array(n); for (const e of bunyi) efek(a, b, e); for (let i = 0; i < n; i++) { L[i] += a[i] * ve * 2; R[i] += b[i] * ve * 2; } }
    for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] + vL[i] * 1.35); R[i] = Math.tanh(R[i] + vR[i] * 1.35); }
    return [L, R];
  };
  S.keWav = ([L, R]) => {
    const n = L.length, b = new ArrayBuffer(44 + n * 4), d = new DataView(b), tulis = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
    tulis(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); tulis(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); tulis(36, 'data'); d.setUint32(40, n * 4, true);
    const q = new Int16Array(b, 44); for (let i = 0; i < n; i++) { q[i * 2] = clamp(L[i], -1, 1) * 32767; q[i * 2 + 1] = clamp(R[i], -1, 1) * 32767; } return b;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
