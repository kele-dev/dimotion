// dimotion: menyusun satu bingkai video: latar, tokoh, kamera, suasana, dan teks.
(function (root) {
  const S = root.dimotion, { clamp, lerp, halus } = S;
  const W = S.W = 1080, H = S.H = 1920;

  const bidik = (ad, jenis, sasar) => {
    const k = ad.tokoh[sasar] || null;
    // Ada sisipan: kepala tokoh diturunkan supaya kartunya punya tempat, atau digeser ke samping untuk layar HP.
    if (jenis === 'sisip' || jenis === 'sisipHp') { const kk = k || ad.tokoh[0], th = kk ? S.LANTAI - S.tinggiKepala(kk.c) * kk.s : 850; if (!k) return { x: 540, y: th - 40 / ad.z, z: ad.z }; if (jenis === 'sisip') { const z = 1.04; return { x: lerp(k.x, 540, .45), y: th - 42 / z, z }; } const z = 1.16 / Math.max(.85, k.s); return { x: k.x + S.sisiHp(k) * 262 / z, y: th + 100 / z, z }; }
    if (jenis === 'establish') return { x: 540, y: 920, z: 1.06 };
    if (jenis === 'lebar' || !k) return { x: 540, y: ad.z < 1 ? 1000 - (1 - ad.z) * 120 : 960, z: jenis === 'lebar' || !k ? ad.z : 1.1 };
    const tk = S.LANTAI - S.tinggiKepala(k.c) * k.s; // titik tengah kepala
    if (jenis === 'sedang' || jenis === 'bingkai') { const z = 1.34; return { x: lerp(k.x, 540, ad.tokoh.length > 1 ? .34 : 0), y: tk + 190 / z + 60, z }; }
    if (jenis === 'mata') { const z = 2.2 / Math.max(.85, k.s); return { x: k.x + k.arah * 10, y: tk + 28 / z, z }; }
    if (jenis === 'miring') { const z = 1.68 / Math.max(.8, k.s); return { x: k.x + k.arah * 26, y: tk + 185 / z, z }; }
    const z = (jenis === 'sangat' ? 2.35 : 1.78) / Math.max(.8, k.s) * .98;
    return { x: k.x + k.arah * 26, y: tk + (jenis === 'sangat' ? 120 : 190) / z, z };
  };
  // Irama 3: bingkai dihitung dari letak tokoh saat itu. Yang disorot selalu utuh; tokoh lain masuk utuh atau tidak kelihatan sama sekali,
  // seperti sutradara yang menggeser pemain di luar bidikan. geser: pergeseran itu, per nomor tokoh.
  const JARI = k => (k.c.rambut === 'hijab' ? 214 : k.c.rambut === 'topi' ? 226 : k.c.rambut === 'kepang' ? 214 : 203) * k.s;
  const bidikHidup = (ad, c, al) => {
    const T = ad.tokoh, u = c.t + .05, akhir = Math.max(u, c.t1 - .05), pos = k => S.posisi(k, u), kepala = k => { const s0 = S.keadaan(ad, k, u), s1 = S.keadaan(ad, k, Math.min(akhir, u + .45)); if (s0.pose === 'pingsan' || s1.pose === 'pingsan') return S.LANTAI - 190 * k.s; const turun = s0.pose === 'jongkok' ? 148 : s0.pose === 'duduk' ? 108 : 0; return S.LANTAI - S.tinggiKepala(k.c) * k.s + turun * k.s; }, o = { geser: {} }, k = T[c.sasar] || null, w = T[c.lawan] || null; let fokus = [];
    if (c.jenis === 'establish') return { x: 430, y: 920, z: 1.06, establish: true, dalam: true, geser: {} };
    if (c.jenis === 'lebar' || !k) {
      // Yang sedang masuk dihitung di tempat tujuannya, yang pergi di tempat asalnya.
      const d = T.filter(x => S.adaDi(x, u) || S.adaDi(x, Math.min(akhir, u + 1.6))), xs = d.map(x => { const j = x.jalur.filter(y => y.t1 > u && y.t0 < akhir && y.x0 !== y.x1).pop(); return x.i === c.pergi ? S.posisi(x, u) : j ? j.x1 : pos(x); });
      const depan = d.map((x, i) => ({ x, i })).filter(q => !q.x.dalam).sort((p, q) => xs[p.i] - xs[q.i]);
      for (let m = 0; m + 1 < depan.length; m++) {
        const a = depan[m], b = depan[m + 1], minD = JARI(a.x) + JARI(b.x) + 16, jarak = xs[b.i] - xs[a.i];
        if (jarak < minD) { const dorong = (minD - jarak) / 2; xs[a.i] -= dorong; xs[b.i] += dorong; o.geser[a.x.i] = (o.geser[a.x.i] || 0) - dorong; o.geser[b.x.i] = (o.geser[b.x.i] || 0) + dorong; }
      }
      const semua = d.map((x, i) => ({ x, i })).sort((p, q) => xs[p.i] - xs[q.i]);
      for (let m = 0; m + 1 < semua.length; m++) {
        const a = semua[m], b = semua[m + 1];
        if (a.x.dalam === b.x.dalam) continue;
        const minD = 230 * Math.max(a.x.s, b.x.s), jarak = xs[b.i] - xs[a.i];
        if (jarak < minD) { const dorong = (minD - jarak) / 2; xs[a.i] -= dorong; xs[b.i] += dorong; o.geser[a.x.i] = (o.geser[a.x.i] || 0) - dorong; o.geser[b.x.i] = (o.geser[b.x.i] || 0) + dorong; }
      }
      const judul = al.judulLayar && u < 3, tinggi = Math.max(...d.map(x => (S.tinggiKepala(x.c) + 250) * x.s + (x.dalam ? S.NAIK : 0)), 700), x0 = Math.min(...d.map((x, i) => xs[i] - JARI(x))), x1 = Math.max(...d.map((x, i) => xs[i] + JARI(x)));
      if (!d.length) { o.x = 540; o.z = 1.05; o.y = 960; return o; }
      const kaki = judul ? 1780 : 1690, atas = judul ? (al.episode ? 590 : 500) : 330; o.z = Math.min(1080 / (x1 - x0 + 64), (kaki - atas) / tinggi, 1.42); o.x = (x0 + x1) / 2; o.y = S.LANTAI + 24 - (kaki - 960) / o.z; o.dalam = true; return o;
    }
    const arah = w ? Math.sign(pos(w) - pos(k)) || k.arah : k.arah, tk = kepala(k);
    if ((c.jenis === 'berdua' || c.jenis === 'bingkai') && w) {
      const kurang = JARI(k) + JARI(w) + 18 - Math.abs(pos(w) - pos(k)); if (kurang > 0) o.geser[w.i] = arah * kurang; // berdua selalu berdiri berdampingan, tidak saling menutupi
      const xw = pos(w) + (o.geser[w.i] || 0), a = Math.min(pos(k) - JARI(k), xw - JARI(w)), b = Math.max(pos(k) + JARI(k), xw + JARI(w)); fokus = [k, w]; o.z = Math.min(1080 / (b - a + 70), 1.62); o.x = (a + b) / 2; o.y = (tk + kepala(w)) / 2 + 135 / o.z;
    } else if (c.jenis === 'bahu' && w) {
      fokus = [k, w]; o.z = 1.5 / Math.max(.85, k.s) * .98; o.x = pos(k) + arah * 92; o.y = tk + 150 / o.z; o.bahu = w.i; o.yBahu = 235; o.sBahu = 1.34;
      o.xBahu = o.x + arah * (330 / o.z + JARI(w) * o.sBahu);
    } else if (c.jenis === 'mata') {
      fokus = [k]; o.z = 2.2 / Math.max(.85, k.s); o.x = pos(k) + arah * 10; o.y = tk + 28 / o.z;
    } else if (c.jenis === 'miring') {
      fokus = [k]; o.z = 1.72 / Math.max(.8, k.s) * .98; o.x = pos(k) + (T.length > 1 ? arah : 0) * 36 / o.z; o.y = tk + 185 / o.z; o.rot = (c.sasar % 2 ? 1 : -1) * 0.068;
    } else if (c.jenis === 'sisip') { const z = 1.04; fokus = [k]; o.x = lerp(pos(k), 540, .3); o.y = tk - 42 / z; o.z = z; }
    else if (c.jenis === 'sisipHp') { fokus = [k]; o.z = 1.16 / Math.max(.85, k.s); o.x = pos(k) + S.sisiHp(k) * 262 / o.z; o.y = tk + 100 / o.z; }
    else { fokus = [k]; const z = c.jenis === 'sedang' || c.jenis === 'berdua' || c.jenis === 'bahu' || c.jenis === 'bingkai' ? 1.36 : c.jenis === 'sangat' ? 2.3 : 1.8; o.z = z / Math.max(.8, k.s) * .98; o.x = pos(k) + (T.length > 1 ? arah : 0) * 46 / o.z; o.y = tk + (c.jenis === 'sangat' ? 70 : c.jenis === 'sedang' || c.jenis === 'bingkai' ? 250 : 175) / o.z; }
    if (c.jenis === 'bingkai') o.bingkai = ad.tempat && ad.tempat.ruang === 'luar' ? 'ranting' : 'kusen';
    const hw = 540 / o.z; for (const l of T) if (!fokus.includes(l)) { const r = JARI(l) * 1.06, x = pos(l), d = x - o.x, s = Math.sign(x - pos(k)) || 1; if (Math.abs(d) - r < hw) o.geser[l.i] = o.x + s * (hw + r + 110) - x; }
    return o;
  };
  // Kamera mendekat pelan sepanjang satu pengambilan, lalu memotong ke pengambilan berikutnya.
  S.kamera = (ad, t, al) => {
    let c = ad.kamera[0]; for (const k of ad.kamera) if (k.t <= t) c = k;
    if (!c) return { x: 540, y: 960, z: 1 };
    if (ad.hidup) {
      const b = c.b || (c.b = bidikHidup(ad, c, al || {})), l = Math.max(.1, c.t1 - c.t), n = clamp((t - c.t) / Math.max(4, Math.min(9, l)), 0, 1), dorong = { lebar: .045, berdua: .05, bahu: .07, sedang: .1, bingkai: .07, mata: .06, miring: .08, sisip: .025, sisipHp: .025 }[c.jenis];
      let z = b.z * (1 + (dorong === undefined ? .13 : dorong) * n), x = b.x + Math.sin(t * .7) * 4, y = b.y + Math.cos(t * .55) * 4;
      if (c.jenis === 'establish') { const np = clamp((t - c.t) / Math.max(1.2, l), 0, 1); x = lerp(390, 690, np); z = lerp(1.04, 1.15, np); y = b.y; }
      const rot = b.rot ? b.rot * (1 + .22 * n) : 0;
      if (rot) z *= 1.08;
      if (c.kejut) { const q = t - c.t; z *= 1 + .08 * halus(q / .14); if (q < .5) { const a = (1 - q / .5) * 14; x += Math.sin(q * 70) * a; y += Math.cos(q * 83) * a; } }
      return { x, y, z, rot, establish: !!b.establish, bingkai: b.bingkai || '', dalam: b.dalam, geser: b.geser, bahu: b.bahu, xBahu: b.xBahu, yBahu: b.yBahu, sBahu: b.sBahu };
    }
    const b = bidik(ad, c.jenis, c.sasar), u = clamp((t - c.t) / Math.max(2.5, c.t1 - c.t), 0, 1);
    let z = b.z * (1 + (c.jenis === 'lebar' ? .07 : c.jenis[1] === 'i' ? .025 : ad.cerita ? .13 : .055) * (ad.cerita ? clamp((t - c.t) / Math.max(4.5, Math.min(9, c.t1 - c.t)), 0, 1) : u)), x = b.x + Math.sin(t * .7) * 5, y = b.y + Math.cos(t * .55) * 5;
    if (c.kejut) { const q = t - c.t; z *= 1 + .1 * halus(q / .14); if (q < .5) { const a = (1 - q / .5) * 15; x += Math.sin(q * 70) * a; y += Math.cos(q * 83) * a; } }
    return { x, y, z };
  };

  // Memecah teks menjadi paling banyak n baris selebar w, ukuran huruf mengecil bila perlu.
  const pecah = (g, teks, w, n, px) => {
    for (; px > 30; px -= 6) { g.font = '800 ' + px + 'px ' + S.HURUF; const out = []; let k = ''; for (const x of String(teks).split(/\s+/)) { if (k && g.measureText(k + ' ' + x).width > w) { out.push(k); k = x; } else k = k ? k + ' ' + x : x; } if (k) out.push(k); if (out.length <= n && out.every(b => g.measureText(b).width <= w)) return { baris: out, px }; }
    return { baris: [String(teks).slice(0, 40)], px: 36 };
  };
  S.pecah = pecah;
  // Layar HP muncul di sisi depan wajah yang bicara.
  S.sisiHp = k => !k ? 1 : k.x > 560 ? -1 : 1;
  const kotakJudul = (g, b, dasar, tinta, tepi) => {
    g.font = '800 ' + b.px + 'px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = b.px * 1.16, l = Math.max(...b.baris.map(x => g.measureText(x).width)) + 70, h = b.baris.length * lh + 34;
    S.alat.kotak(g, -l / 2, -h / 2, l, h, 34); g.fillStyle = dasar; g.fill(); g.lineWidth = 9; g.strokeStyle = tepi || tinta; g.lineJoin = 'round'; g.stroke(); g.fillStyle = tinta; b.baris.forEach((x, i) => g.fillText(x, 0, (i - (b.baris.length - 1) / 2) * lh + b.px * .05));
  };
  const hati = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .4); g.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.7, y - r * .1, x, y + r); g.closePath(); g.fillStyle = '#ff5a6e'; g.fill(); g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#1b1322'; g.stroke(); };

  // Irama 3: teks dialog turun ke bawah dagu yang paling rendah, supaya mulut tokoh pendek tidak tertutup. Dihitung sekali per teks, jadi tidak melompat saat kamera berpindah.
  const tinggiTeks = (al, k) => {
    if (k.y) return k.y; const ad = S.adeganPada(al, k.t0 + .01); let y = 1244;
    for (const c of ad.kamera) { if (c.t1 <= k.t0 || c.t >= k.t1 || c.jenis === 'sisip' || c.jenis === 'sisipHp') continue; const u = Math.max(k.t0, c.t) + .02, m = S.kamera(ad, u, al); for (const l of ad.tokoh) { if (l.i === m.bahu || !S.adaDi(l, u)) continue; for (let v = u; v < Math.min(k.t1, c.t1); v += .15) if (S.keadaan(ad, l, v).tuju) { y = Math.max(y, 960 + (S.LANTAI - 400 * l.s + 170 - m.y) * m.z + 20 + k.baris.length * 44); break; } const x = 540 + (S.posisi(l, u) + ((m.geser || {})[l.i] || 0) - m.x) * m.z; if (x < 0 || x > W) continue; y = Math.max(y, 960 + (S.LANTAI - (m.dalam && l.dalam ? S.NAIK : 0) - (S.tinggiKepala(l.c) - 172) * l.s - m.y) * m.z + 34 + k.baris.length * 44); } }
    return k.y = clamp(y, 1340, 1480);
  };

  S.gambarTeks = (g, al, t, o) => {
    o = o || {};
    if (al.peringatan) {
      g.save();
      g.font = '800 38px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = 10; g.strokeStyle = 'rgba(27,19,34,.92)'; g.strokeText(al.peringatan.toUpperCase(), W / 2, 112);
      g.fillStyle = '#ffd84d'; g.fillText(al.peringatan.toUpperCase(), W / 2, 112);
      g.restore();
    }
    const cap = (teks, y) => { g.save(); g.font = '700 34px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(43,32,51,.55)'; g.strokeText(teks, W / 2, y); g.fillStyle = 'rgba(255,255,255,.78)'; g.fillText(teks, W / 2, y); g.restore(); };
    if (al.akun) cap(al.akun, 252);
    if (al.episode && !o.tanpaDialog && !(al.akhir && t >= al.akhir.t0)) cap('Episode ' + al.episode, 1545);
    if (al.judulLayar && t < 3) { // judul besar di detik pertama, supaya pembukanya terbaca tanpa suara
      const ad0 = al.adegan[0], adaJamAtas = ad0 && ad0.kamera[0]?.jenis === 'establish' && ad0.tempat?.unsur?.some(x => x.benda === 'jam' && Math.abs((x.x ?? 50) - 50) < 22), yJudul = adaJamAtas ? 610 : 372;
      const u = t < .05 ? 1 : S.pantul((t + .1) / .2), a = clamp((3 - t) / .2, 0, 1), b = pecah(g, al.judulLayar, 800, 2, 74); g.save(); g.globalAlpha = a; g.translate(W / 2, yJudul); g.scale(.94 + .06 * u, .94 + .06 * u); kotakJudul(g, b, '#fffdf8', '#2b2033');
      if (al.episode) { g.translate(0, b.baris.length * b.px * .58 + 52); g.rotate(-.025); kotakJudul(g, { baris: ['Episode ' + al.episode], px: 42 }, '#ffd84d', '#2b2033'); } g.restore();
    }
    if (al.suka && !al.akhir && t > al.dur - 2.4) { const u = S.pantul((t - al.dur + 2.4) / .25); g.save(); g.translate(W / 2, 384); g.scale(u, u); hati(g, 0, 0, 62 + Math.sin(t * 9) * 4); g.restore(); }
    const k = o.tanpaDialog ? null : al.teks.find(x => t >= x.t0 && t < x.t1); if (!k) return;
    if (al.gayaVisual === '3d') {
      const m = S.pantul((t - k.t0) / .14), z = .94 + .06 * m, akhir = clamp((k.t1 - t) / .1, 0, 1), LH = 92;
      const semuaKata = k.baris.flatMap(b => b.split(/\s+/).filter(Boolean));
      const bobot = semuaKata.map(w => Math.max(1, w.length)), totalB = bobot.reduce((a, b) => a + b, 0) || 1;
      const d = k.no !== undefined ? al.dialog[k.no] : null;
      const frac = d && d.amplop && d.amplop.length > 4 && k.f1 > k.f0 && S.progresKata ? clamp((S.progresKata(d, t) - k.f0) / (k.f1 - k.f0), 0, 1) : clamp((t - k.t0) / Math.max(.2, k.t1 - k.t0 - .12), 0, 1);
      const prog = frac * totalB;
      let aktifIdx = 0, acc = 0; for (let i = 0; i < bobot.length; i++) { acc += bobot[i]; if (prog <= acc) { aktifIdx = i; break; } aktifIdx = i; }
      let px = 80; g.save(); g.globalAlpha = Math.min(clamp((t - k.t0) / .05, 0, 1), akhir); g.translate(W / 2, 1440); g.scale(z, z);
      const gayaHuruf = (k.batin ? 'italic 800 ' : '800 ');
      g.font = gayaHuruf + px + 'px ' + S.HURUF; const maxL = Math.max(...k.baris.map(b => g.measureText(b).width)); if (maxL > 940) px = Math.floor(px * 940 / maxL);
      g.font = gayaHuruf + px + 'px ' + S.HURUF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      let cursor = 0; const spasi = g.measureText(' ').width;
      k.baris.forEach((b, bi) => {
        const y = (bi - (k.baris.length - 1) / 2) * LH * px / 80, ks = b.split(/\s+/).filter(Boolean);
        let x = -g.measureText(b).width / 2;
        ks.forEach((kata, ki) => {
          const w = g.measureText(kata).width;
          g.lineWidth = 22; g.strokeStyle = '#141019'; g.strokeText(kata, x, y);
          g.fillStyle = cursor === aktifIdx ? (k.batin ? '#8fe3ff' : '#ffd84d') : (k.batin ? '#d9ecff' : '#ffffff'); g.fillText(kata, x, y);
          x += w + (ki < ks.length - 1 ? spasi : 0); cursor++;
        });
      });
      g.restore(); return;
    }
    const m = S.pantul((t - k.t0) / .16), z = .9 + .1 * m, akhir = clamp((k.t1 - t) / .1, 0, 1), LH = 88;
    const semuaKata = k.baris.flatMap(b => b.split(/\s+/).filter(Boolean));
    const bobot = semuaKata.map(w => Math.max(1, w.length)), totalB = bobot.reduce((a, b) => a + b, 0) || 1;
    const d = k.no !== undefined ? al.dialog[k.no] : null;
    const frac = d && d.amplop && d.amplop.length > 4 && k.f1 > k.f0 && S.progresKata ? clamp((S.progresKata(d, t) - k.f0) / (k.f1 - k.f0), 0, 1) : clamp((t - k.t0) / Math.max(.2, k.t1 - k.t0 - .12), 0, 1);
    const prog = frac * totalB;
    let aktifIdx = 0, acc = 0; for (let i = 0; i < bobot.length; i++) { acc += bobot[i]; if (prog <= acc) { aktifIdx = i; break; } aktifIdx = i; }
    const warnaAktif = k.batin ? '#8fe3ff' : k.warna === '#ffffff' ? '#ffd84d' : k.warna;
    const warnaBiasa = k.batin ? '#d9ecff' : '#ffffff';
    const gayaHuruf = (k.batin ? 'italic 800 ' : '800 ');
    g.save(); g.globalAlpha = Math.min(clamp((t - k.t0) / .06, 0, 1), akhir); g.translate(W / 2, S.adeganPada(al, t).kamera.some(x => x.jenis === 'sisip' && t >= x.t && t < x.t1) ? 1318 : S.adeganPada(al, t).hidup ? tinggiTeks(al, k) : 1244); g.scale(z, z);
    let px = 82; g.font = gayaHuruf + px + 'px ' + S.HURUF; const lebar = Math.max(...k.baris.map(b => g.measureText(b).width)); if (lebar > 940) px = Math.floor(px * 940 / lebar);
    g.font = gayaHuruf + px + 'px ' + S.HURUF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    let cursor = 0; const spasi = g.measureText(' ').width;
    k.baris.forEach((b, i) => {
      const y = (i - (k.baris.length - 1) / 2) * LH * px / 82, ks = b.split(/\s+/).filter(Boolean);
      let x = -g.measureText(b).width / 2;
      ks.forEach((kata, ki) => {
        const w = g.measureText(kata).width;
        g.lineWidth = 22; g.strokeStyle = '#1b1322'; g.strokeText(kata, x, y);
        g.fillStyle = cursor === aktifIdx ? warnaAktif : warnaBiasa; g.fillText(kata, x, y);
        x += w + (ki < ks.length - 1 ? spasi : 0); cursor++;
      });
    });
    g.restore();
  };

  const panggung = (g, al, ad, t, o) => {
    const c = S.kamera(ad, t, al);
    g.save(); g.translate(W / 2, H / 2); if (c.rot) g.rotate(c.rot); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
    if (S.gambarTempat) S.gambarTempat(g, ad.tempat, ad.waktu, t, c.x);
    const ssk = (ad.sosok || []).find(x => t >= x.t0 && t < x.t1); if (ssk && S.gambarSosok) S.gambarSosok(g, ssk, t);
    if (!c.establish) {
      const dlg = al.dialog.find(d => d.adegan === ad.no && t >= d.t - .02 && t <= d.t + d.dur);
      // yang sedang bicara digambar paling depan
      const urut = ad.tokoh.slice().sort((a, b) => (dlg && dlg.tokoh === a.i ? 1 : 0) - (dlg && dlg.tokoh === b.i ? 1 : 0));
      if (ad.hidup) { // yang berjalan di depan yang berdiri; tokoh di balik bahu paling depan
        const w = k => { if (c.dalam && k.dalam) return -1; const j = k.jalur.find(q => t >= q.t0 && t < q.t1); return k.i === c.bahu ? 9 : j && Math.abs(j.x1 - j.x0) > 200 ? 2 : dlg && dlg.tokoh === k.i ? 1 : 0; }; urut.sort((a, b) => w(a) - w(b)); if (o && o.atas !== undefined) urut.push(...urut.splice(urut.findIndex(k => k.i === o.atas), 1)); // hanya untuk pemeriksa wajah tertutup
      }
      const suasAktif = (ad.suasana || []).find(s => t >= s.t0 && t < s.t1)?.jenis || '';
      const cahaya = suasAktif === 'kilat' ? 'kilat' : suasAktif === 'matiLampu' ? 'padam' : ad.waktu === 'malam' ? 'malam' : '';
      for (const k of urut) {
        const milik = dlg && dlg.tokoh === k.i && !dlg.hening && !dlg.batin, bicara = milik ? clamp(Math.min((t - dlg.t) / .08, (dlg.t + dlg.dur - t) / .08), 0, 1) : 0;
        const st = S.keadaan(ad, k, t); if (ad.hidup) { if (c.bahu === k.i) Object.assign(st, { x: c.xBahu, dy: c.yBahu, skala: c.sBahu, belakang: true }); else { st.x += c.geser[k.i] || 0; st.tandaAtas = !!c.dalam; if (c.dalam && k.dalam) { st.dy = -S.NAIK; st.skala = .95; } const temu = u => { if (!u) return null; const [a, b] = u.map(i => ad.tokoh[i]); return { x: (S.posisi(a, t) + (c.geser[a.i] || 0) + S.posisi(b, t) + (c.geser[b.i] || 0)) / 2, y: S.LANTAI - 400 * Math.min(a.s, b.s) - (c.dalam && (a.dalam || b.dalam) ? 80 : 0) }; }; st.tuju = temu(st.tuju); st.tuju0 = temu(st.tuju0); } }
        st.cahaya = cahaya;
        st.sinar = !st.belakang && Math.abs(st.x - c.x) * c.z < W / 2 + 160 * k.s;
        S.gambarTokoh(g, k, st, t, milik ? S.mulut(dlg, t - dlg.t) : [0, .6], bicara);
      }
    }
    g.restore();
    return c;
  };

  S.gambarPanduan = (g, W, H) => {
    g.save();
    g.fillStyle = 'rgba(255,90,95,.15)';
    g.fillRect(0, 0, W, 210);
    g.fillRect(880, 980, 200, 600);
    g.fillRect(0, 1580, W, H - 1580);
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = 4;
    for (const y of [1090, 1220, 1350, 1480]) {
      g.beginPath(); g.arc(980, y, 36, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    if (g.setLineDash) g.setLineDash([18, 12]);
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(255,216,77,.85)';
    g.strokeRect(36, 210, 844, 1370);
    g.beginPath();
    g.moveTo(0, 210); g.lineTo(W, 210);
    g.moveTo(0, 1580); g.lineTo(W, 1580);
    g.stroke();
    if (g.setLineDash) g.setLineDash([]);
    const teks = 'Batas aman Reels / TikTok · tidak ikut terekam';
    g.font = '800 30px ' + S.HURUF;
    const tw = Math.min(W - 80, Math.max(460, g.measureText(teks).width + 56));
    g.beginPath();
    g.roundRect((W - tw) / 2, 76, tw, 64, 32);
    g.fillStyle = 'rgba(27,19,34,.78)'; g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(teks, W / 2, 108);
    g.restore();
  };

  // g: konteks 2D; skala: 1 = 1080x1920.
  S.bingkai = (g, al, t, skala, o) => {
    skala = skala || 1; t = clamp(t, 0, al.dur - 1e-4);
    const ad = S.adeganPada(al, t);
    g.save(); g.setTransform(skala, 0, 0, skala, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!ad) { g.fillStyle = '#1b1322'; g.fillRect(0, 0, W, H); g.restore(); return; }
    const pakai3d = al.gayaVisual === '3d' && S.gambar3d && S.gambar3d(g, al, ad, t, skala, o);
    if (!pakai3d) {
      const detail = !o?.tanpaDialog && ad.detail.find(x => t >= x.t0 && t < x.t1);
      let cam = null;
      if (detail) S.gambarDetail(g, detail.jenis, (t - detail.t0) / (detail.t1 - detail.t0), ad, t, ad.tokoh[detail.tokoh], detail.teks, detail.variasi, detail.sorot);
      else cam = panggung(g, al, ad, t, o);
      if (!detail && cam && cam.bingkai && S.bingkaiDepan) S.bingkaiDepan(g, cam.bingkai, t, W, H);
      S.suasana(g, ad.tempat, ad.waktu, W, H);
      if (S.efekSuasana) S.efekSuasana(g, al, ad, t, W, H, detail ? null : cam);
    }
    const pertama = ad.no === 0, terakhir = ad.no === al.adegan.length - 1, berikut = al.adegan[ad.no + 1];
    const masuk = al.cepat && pertama || ad.transisi === 'potong' || ad.transisi === 'kilat' ? 0 : 1 - (t - ad.t0) / (pertama ? .18 : .22);
    const keluar = al.cepat && terakhir || berikut && (berikut.transisi === 'potong' || berikut.transisi === 'kilat') ? 0 : 1 - (ad.t1 - t) / (terakhir ? .45 : .22);
    let dipLompat = 0;
    if (ad.lompat && ad.lompat.length) {
      for (const l of ad.lompat) {
        const dt = Math.abs(t - l.t);
        if (dt < .2) dipLompat = Math.max(dipLompat, Math.cos(dt / .2 * (Math.PI / 2)) * .85);
      }
    }
    const gelap = Math.max(masuk, keluar, dipLompat, 0);
    if (gelap > 0) { g.fillStyle = 'rgba(18,10,24,' + clamp(gelap, 0, 1) + ')'; g.fillRect(0, 0, W, H); }
    if (ad.transisi === 'kilat' && t - ad.t0 < .18) { const a = clamp((1 - (t - ad.t0) / .18) * .85, 0, 1); g.fillStyle = 'rgba(235,245,255,' + a + ')'; g.fillRect(0, 0, W, H); }
    if (al.akhir && t >= al.akhir.t0 && !(o && o.tanpaDialog)) { // gambar terakhir digelapkan, lalu tulisannya masuk bergantian
      const e = al.akhir, u = t - e.t0, muncul = (d, y, r, f) => { if (u < d) return; const m = S.pantul((u - d) / .24); g.save(); g.translate(W / 2, y); g.rotate(r); g.scale(.7 + .3 * m, .7 + .3 * m); f(); g.restore(); };
      if (al.seram) {
        g.fillStyle = 'rgba(10,6,16,' + .78 * halus(u / .35) + ')'; g.fillRect(0, 0, W, H);
        const rg = g.createRadialGradient(W / 2, 860, 40, W / 2, 860, 620); rg.addColorStop(0, 'rgba(165,24,40,' + .22 * halus(u / .35) + ')'); rg.addColorStop(1, 'rgba(165,24,40,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
        muncul(.18, 860, 0, () => kotakJudul(g, pecah(g, e.jenis === 'bersambung' ? 'Bersambung' : 'Tamat', 860, 1, 150), '#18121f', '#f6e8ec', '#c92a3e'));
        muncul(.5, 1052, 0, () => kotakJudul(g, pecah(g, e.seri + (e.episode ? ', episode ' + e.episode : ''), 860, 2, 58), '#241c2e', '#d9cfe4', '#5c4a6e'));
      } else {
        g.fillStyle = 'rgba(18,10,24,' + .62 * halus(u / .35) + ')'; g.fillRect(0, 0, W, H);
        muncul(.18, 860, -.035, () => kotakJudul(g, pecah(g, e.jenis === 'bersambung' ? 'Bersambung' : 'Tamat', 860, 1, 150), '#ffd84d', '#2b2033'));
        muncul(.5, 1052, 0, () => kotakJudul(g, pecah(g, e.seri + (e.episode ? ', episode ' + e.episode : ''), 860, 2, 58), '#fffdf8', '#2b2033'));
      }
      if (al.akun) muncul(.8, 1192, 0, () => { g.font = '800 58px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#1b1322'; g.strokeText(al.akun, 0, 0); g.fillStyle = '#fffdf8'; g.fillText(al.akun, 0, 0); if (al.suka) hati(g, 0, 128, 56 + Math.sin(t * 9) * 4); });
    }
    if (!(o && o.tanpaDialog)) S.gambarSisip(g, al, t);
    S.gambarTeks(g, al, t, o);
    if (o && o.panduan) S.gambarPanduan(g, W, H);
    g.restore();
  };

  // Gambar sampul: saat paling ekspresif, dengan judul besar. Isinya tetap utuh saat dipotong 3:4 di halaman profil.
  const NILAI = { kaget: 6, tawa: 5, marah: 5, nangis: 4, tahan: 4, takut: 4, senang: 3, malu: 3, sinis: 2, sedih: 2, bingung: 2, capek: 1 };
  S.saatSampul = (al, p) => { if (typeof p.sampulT === 'number' && p.sampulT < al.dur) return p.sampulT; let baik = null, n = -1; for (const d of al.dialog) { if (d.hening || d.tokoh < 0) continue; const v = (NILAI[d.emosi] || 0) + (d.t < al.dur * .4 ? 1.5 : 0) - (d.t > al.dur * .8 ? 1 : 0) - (al.sisip.some(x => x.no === d.no) ? 3 : 0); if (v > n) { n = v; baik = d; } } return baik ? baik.t + Math.min(.45, baik.dur * .5) : Math.min(1, al.dur / 2); };
  S.sampul = (g, al, p, skala) => {
    skala = skala || 1; const t = S.saatSampul(al, p); S.bingkai(g, Object.assign({}, al, { judulLayar: '', suka: false }), t, skala, { tanpaDialog: true });
    g.save(); g.setTransform(skala, 0, 0, skala, 0, 0); const q = g.createLinearGradient(0, 980, 0, H); if (al.seram) { q.addColorStop(0, 'rgba(12,8,18,0)'); q.addColorStop(.55, 'rgba(18,8,16,.84)'); q.addColorStop(1, 'rgba(14,6,14,.96)'); } else { q.addColorStop(0, 'rgba(27,19,34,0)'); q.addColorStop(.55, 'rgba(27,19,34,.72)'); q.addColorStop(1, 'rgba(27,19,34,.9)'); } g.fillStyle = q; g.fillRect(0, 980, W, H - 980);
    const b = pecah(g, p.judulLayar || p.judul, 900, 3, 156), lh = b.px * 1.08; g.font = '800 ' + b.px + 'px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    b.baris.forEach((x, i) => { const y = 1420 + (i - (b.baris.length - 1) / 2) * lh; g.lineWidth = 30; g.strokeStyle = '#1b1322'; g.strokeText(x, W / 2, y); g.fillStyle = i === b.baris.length - 1 ? (al.seram ? '#ff5a5f' : '#ffd84d') : '#ffffff'; g.fillText(x, W / 2, y); }); g.restore();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
