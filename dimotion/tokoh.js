// dimotion: menggambar tokoh. Semua ukuran dalam piksel dunia; titik nol ada di antara kedua kaki.
(function (root) {
  const S = root.dimotion, { lerp, clamp, halus } = S;
  const INK = S.INK = '#2b2033', LW = 9, PI = Math.PI;

  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const campur = S.campur = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
  const gelap = S.gelap = (c, k) => campur(c, '#2b1b3d', k), terang = S.terang = (c, k) => campur(c, '#ffffff', k);

  const isi = (g, w, l) => { if (w) { g.fillStyle = w; g.fill(); } if (l !== 0) { g.strokeStyle = INK; g.lineWidth = l || LW; g.stroke(); } };
  const lingkar = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry === undefined ? rx : ry, rot || 0, 0, PI * 2); };
  const garis = (g, pts, w, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c || INK; g.lineWidth = w || LW; g.stroke(); };
  const kotak = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r || 0); };
  S.alat = { isi, lingkar, garis, kotak };

  const BENTUK = { bulat: [186, 180, 2], lonjong: [166, 196, 2.15], kotak: [180, 178, 3.1] };
  // Titik di tepi superelips, sudut dalam radian (0 = kanan, -PI/2 = atas).
  const titik = (rx, ry, n, a) => { const c = Math.cos(a), s = Math.sin(a); return [rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]; };
  const busur = (g, rx, ry, n, a0, a1, mulai) => { const N = 44; for (let i = 0; i <= N; i++) { const p = titik(rx, ry, n, lerp(a0, a1, i / N)); i || !mulai ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } };

  // ---------- lengan ----------
  const POSE = {
    santai: { L: [-136, -162], R: [136, -162] },
    bicara: { L: [-136, -170], R: [168, -300], gerak: 1 },
    jelasin: { L: [-176, -318], R: [184, -330], gerak: 1.5 },
    tunjuk: { L: [-108, -232], R: [300, -418], jari: 1, gerak: .5 },
    pinggang: { L: [-104, -226], R: [104, -226] },
    lipat: { L: [58, -300], R: [-58, -318], silang: 1 },
    mikir: { L: [30, -262], R: [62, -428], silang: 1 },
    garuk: { L: [-136, -162], R: [196, -600], garuk: 1 },
    tutup: { L: [-34, -478], R: [34, -484] },
    angkat: { L: [-232, -590], R: [232, -590], ayun: 1 },
    lambai: { L: [-136, -162], R: [236, -560], ayun: 2 },
    mohon: { L: [-20, -372], R: [22, -372], gerak: .5 },
    ketik: { L: [-52, -262], R: [58, -262], silang: 1, ketik: 1, bawa: 'papan' },
    scroll: { L: [-136, -168], R: [54, -344], silang: 1, bawa: 'hp', usap: 1 },
    telepon: { L: [-104, -226], R: [186, -556], bawa: 'telepon' },
    jidat: { L: [-136, -162], R: [118, -650], jidat: 1 },
    jempol: { L: [-136, -162], R: [206, -402], jempol: 1, gerak: .3 },
    satu: { L: [-104, -226], R: [240, -530], atas: 1, gerak: .3 },
    stop: { L: [-196, -408], R: [196, -408], telapak: 1, gerak: .4 },
    dekap: { L: [30, -318], R: [-26, -338], silang: 1, gerak: .15 },
    bisik: { L: [-136, -166], R: [128, -500], gerak: .2 },
    usap: { L: [-136, -166], R: [66, -566], usapMata: 1 },
    ulur: { L: [-136, -164], R: [262, -352], gerak: .15 },
    kipas: { L: [-104, -226], R: [176, -452], kibas: 1, bawa: 'kipas' },
    pegang: { L: [-136, -164], R: [112, -338], gerak: .35 },
    duduk: { L: [-110, -190], R: [110, -190], gerak: .2 },
    jongkok: { L: [-92, -165], R: [92, -165], gerak: .15 },
    pingsan: { L: [-156, -195], R: [156, -195] },
    tarik: { L: [108, -570], R: [126, -495], tarik: 1 },
    sorot: { L: [-112, -210], R: [248, -365], bawa: 'senter', sorot: 1 },
    batin: { L: [-122, -172], R: [118, -172] }
  };
  const targetTangan = (nama, sisi, t, ph, bicara, st, napas) => {
    const p = POSE[nama] || POSE.santai; let [x, y] = p[sisi];
    if (st.hidup) {
      const kiri = sisi === 'L', bebas = nama === 'santai' || kiri && nama === 'bicara';
      const a = (p.gerak || 0) * (kiri ? .5 : st.benda === 'tanpa' ? 1 : .3) * (1 - st.jalan);
      x += (kiri ? -1 : 1) * (a * st.aksen * 24 + (bebas ? napas * 4 + st.dengar * 7 : 0));
      y -= a * (st.aksen * 17 + st.angguk * 12) + napas * 3;
    } else if (p.gerak) { const a = p.gerak * (.35 + bicara); x += Math.sin(t * 5.1 + ph + (sisi === 'L' ? 2 : 0)) * 13 * a; y += Math.sin(t * 6.7 + ph + (sisi === 'L' ? 1 : 0)) * 17 * a; }
    if (p.garuk && sisi === 'R') { x += Math.sin(t * 17) * 8; y += Math.cos(t * 17) * 10; }
    if (p.ayun && (p.ayun === 1 || sisi === 'R')) { x += Math.sin(t * 9 + (sisi === 'L' ? 1 : 0)) * 26; y += Math.abs(Math.cos(t * 9)) * -14; }
    if (p.ketik) { y += Math.sin(t * 23 + (sisi === 'L' ? 0 : 2.2)) * 7; x += Math.sin(t * 9 + (sisi === 'L' ? 1 : 0)) * 8; }
    if (p.usapMata && sisi === 'R') { x += Math.sin(t * 7) * 12; y += Math.cos(t * 7) * 5; }
    if (p.kibas && sisi === 'R') { x += Math.sin(t * 11) * 9; y += Math.cos(t * 11) * 4; }
    if (p.tarik) { y += Math.sin(t * 7.5) * 28; x += Math.sin(t * 7.5) * 6; }
    if (p.sorot && sisi === 'R') { y += Math.sin(t * 1.9) * 26; }
    if (p.usap && sisi === 'R') y += Math.max(0, Math.sin(t * 4.4)) * -7;
    if (!st.hidup) y += napas * 3;
    return [x, y];
  };
  const siku = (s, h, sisi, silang, hidup) => {
    const L1 = 124, L2 = 124; let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy) || 1; const m = L1 + L2 - 4;
    if (d > m) { h = [s[0] + dx / d * m, s[1] + dy / d * m]; dx = h[0] - s[0]; dy = h[1] - s[1]; d = m; }
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const mx = s[0] + dx * a / d, my = s[1] + dy * a / d, e1 = [mx - dy * q / d, my + dx * q / d], e2 = [mx + dy * q / d, my - dx * q / d];
    // Saat telapak berayun melintasi bahu, jangan langsung membalik tekukan siku.
    if (hidup) {
      const arah = sisi === 'L' ? -1 : 1, u = halus(.5 + (dx * (silang ? 1.1 : 1.3) - arah * dy) / 160);
      const busur = u * (1 - u) * 3 * q;
      e1[0] = lerp(e2[0], e1[0], u) + arah * busur * .6; e1[1] = lerp(e2[1], e1[1], u) + busur * .8;
      return [e1, h];
    }
    const nilai = e => (sisi === 'L' ? -1 : 1) * e[0] + (silang ? 1.1 : 1.3) * e[1];
    return [nilai(e1) > nilai(e2) ? e1 : e2, h];
  };
  const lengan = (g, s, h0, sisi, o) => {
    const [e, h] = siku(s, h0, sisi, o.silang, o.hidup), W = o.tebal || 50;
    const lk = (a, b, c, w, warna) => { g.beginPath(); g.moveTo(a[0], a[1]); if (b) g.quadraticCurveTo(b[0], b[1], c[0], c[1]); else g.lineTo(c[0], c[1]); g.lineWidth = w; g.strokeStyle = warna; g.stroke(); };
    const tg = [lerp(e[0], h[0], .8), lerp(e[1], h[1], .8)];
    const mid1 = [lerp(s[0], e[0], .62), lerp(s[1], e[1], .62)], mid2 = [lerp(e[0], h[0], .3), lerp(e[1], h[1], .3)];
    // telapak
    lingkar(g, h[0], h[1], 27); isi(g, o.kulit);
    if (o.jari) { const a = Math.atan2(h[1] - e[1], h[0] - e[0]); garis(g, [[h[0], h[1]], [h[0] + Math.cos(a) * 46, h[1] + Math.sin(a) * 46]], 30); garis(g, [[h[0], h[1]], [h[0] + Math.cos(a) * 46, h[1] + Math.sin(a) * 46]], 13, o.kulit); }
    if (o.atas) { garis(g, [[h[0], h[1]], [h[0], h[1] - 58]], 30); garis(g, [[h[0], h[1]], [h[0], h[1] - 58]], 13, o.kulit); }
    if (o.telapak) for (const a of [-.42, 0, .42]) { const u = [h[0] + Math.sin(a) * 50, h[1] - Math.cos(a) * 50]; garis(g, [[h[0], h[1]], u], 27); garis(g, [[h[0], h[1]], u], 11, o.kulit); }
    if (o.pendek) { // lengan baju pendek: kulit di bawah, kain di atas
      g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(mid1[0], mid1[1]); g.quadraticCurveTo(e[0], e[1], mid2[0], mid2[1]); g.lineTo(tg[0], tg[1]);
      g.lineWidth = W - 8 + LW * 1; g.strokeStyle = INK; g.stroke(); g.lineWidth = W - 8 - LW; g.strokeStyle = o.kulit; g.stroke();
      const uj = [lerp(s[0], e[0], .6), lerp(s[1], e[1], .6)];
      lk(s, null, uj, W + 14 + LW, INK); lk(s, null, uj, W + 14 - LW, o.kain);
    } else {
      g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(mid1[0], mid1[1]); g.quadraticCurveTo(e[0], e[1], mid2[0], mid2[1]); g.lineTo(tg[0], tg[1]);
      g.lineWidth = W + LW; g.strokeStyle = INK; g.stroke(); g.lineWidth = W - LW; g.strokeStyle = o.kain; g.stroke();
      if (o.manset) { const u = [lerp(e[0], h[0], .72), lerp(e[1], h[1], .72)]; lk(u, null, tg, W - LW, o.manset); }
    }
    return h;
  };

  // ---------- benda di tangan ----------
  S.gambarBenda = (g, jenis, x, y, t, dir) => {
    g.save(); g.translate(x, y);
    if (jenis === 'hp') { g.rotate(-.12); kotak(g, -30, -92, 60, 104, 12); isi(g, '#3a3346'); kotak(g, -21, -80, 42, 78, 4); g.fillStyle = campur('#8fe3ff', '#ffffff', .25 + .2 * Math.sin(t * 7)); g.fill(); }
    if (jenis === 'kopi') { g.beginPath(); g.moveTo(-28, -66); g.lineTo(28, -66); g.lineTo(21, 14); g.lineTo(-21, 14); g.closePath(); isi(g, '#fff6e9'); g.fillStyle = '#c8683c'; g.fillRect(-23, -38, 46, 28); kotak(g, -33, -80, 66, 17, 7); isi(g, '#6d4334', 7); g.globalAlpha = .55; for (const i of [-10, 10]) { g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(i + Math.sin(t * 3 + k * .8 + i) * 6, -92 - k * 6); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.stroke(); } g.globalAlpha = 1; }
    if (jenis === 'buku') { g.rotate(-.08); kotak(g, -46, -104, 90, 118, 8); isi(g, '#241d2e'); kotak(g, -46, -104, 20, 118, 6); isi(g, '#140f1c', 7); kotak(g, 34, -96, 12, 102, 3); isi(g, '#ece4d4', 6); kotak(g, -18, -68, 44, 24, 5); isi(g, '#5a4d6d', 6); g.beginPath(); g.moveTo(6, 14); g.lineTo(18, 14); g.lineTo(18, 38); g.lineTo(12, 30); g.lineTo(6, 38); g.closePath(); isi(g, '#c92a3e', 5); }
    if (jenis === 'surat') { g.rotate(-.08); kotak(g, -46, -104, 92, 118, 5); isi(g, '#fffaf0'); for (let i = 0; i < 4; i++) garis(g, [[-28, -78 + i * 20], [i === 3 ? 4 : 28, -78 + i * 20]], 6, '#a99fb5'); }
    if (jenis === 'uang') for (const r of [-.35, -.05, .25]) { g.save(); g.rotate(r); kotak(g, -26, -96, 52, 96, 5); isi(g, '#ef7f7a', 7); lingkar(g, 0, -56, 13); isi(g, '#ffd3cf', 5); g.restore(); }
    if (jenis === 'belanja') { g.rotate(Math.sin(t * 2.4) * .05); g.beginPath(); g.moveTo(-20, 26); g.quadraticCurveTo(0, -34, 20, 26); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.beginPath(); g.moveTo(-46, 24); g.lineTo(46, 24); g.lineTo(56, 134); g.quadraticCurveTo(0, 148, -56, 134); g.closePath(); isi(g, '#ff9f68'); lingkar(g, 0, 82, 20); isi(g, '#fff3dc', 6); }
    if (jenis === 'laptop') { g.translate(-62, 0); g.beginPath(); g.moveTo(-86, -112); g.lineTo(70, -112); g.lineTo(82, 4); g.lineTo(-98, 4); g.closePath(); isi(g, '#cfd6e4'); lingkar(g, -8, -54, 13); isi(g, '#f7f9ff', 6); kotak(g, -110, 0, 204, 18, 8); isi(g, '#9aa3b8', 7); }
    if (jenis === 'paket') { g.translate(-60, 8); kotak(g, -84, -96, 168, 118, 6); isi(g, '#d9a066'); g.fillStyle = '#f2d0a4'; g.fillRect(-16, -91, 32, 108); garis(g, [[-84, -58], [84, -58]], 6); }
    if (jenis === 'telepon') { g.rotate(-.16); kotak(g, -26, -62, 52, 112, 12); isi(g, '#3a3346'); lingkar(g, 0, -42, 7); g.fillStyle = '#8fe3ff'; g.fill(); }
    if (jenis === 'papan') { g.translate(-58, 0); g.beginPath(); g.moveTo(-118, -118); g.lineTo(118, -118); g.lineTo(104, 16); g.lineTo(-104, 16); g.closePath(); isi(g, '#cfd6e4'); lingkar(g, 0, -52, 15); isi(g, '#f7f9ff', 6); kotak(g, -124, 10, 248, 22, 9); isi(g, '#9aa3b8', 7); }
    if (jenis === 'tablet') { g.rotate(-.1); kotak(g, -62, -146, 124, 160, 14); isi(g, '#3a3346'); kotak(g, -50, -132, 100, 132, 6); g.fillStyle = '#d9f4ff'; g.fill(); [['#ff8fa3', 58], ['#ffd84d', 40], ['#2a9d8f', 74]].forEach(([c, l], i) => { g.fillStyle = c; g.fillRect(-38 + i * 27, -18 - l - Math.sin(t * 2 + i) * 5, 20, l + Math.sin(t * 2 + i) * 5); }); }
    if (jenis === 'robot') { g.translate(0, -4); garis(g, [[0, -126], [0, -148]], 8); lingkar(g, 0, -154, 10); isi(g, Math.sin(t * 6) > 0 ? '#ff5a4e' : '#ffb0a1', 6); for (const s of [-1, 1]) { garis(g, [[s * 34, -44], [s * 54, -26 + Math.sin(t * 5 + s) * 8]], 13); } kotak(g, -34, -62, 68, 62, 14); isi(g, '#8fe3ff'); lingkar(g, 0, -30, 11); isi(g, '#ffd84d', 6); kotak(g, -46, -128, 92, 68, 22); isi(g, '#f5f7fa'); kotak(g, -34, -114, 68, 38, 14); g.fillStyle = '#3a3346'; g.fill(); const k = (t * .4) % 1 > .93 ? .15 : 1; for (const s of [-1, 1]) { lingkar(g, s * 15, -95, 8, 9 * k); g.fillStyle = '#8fe3ff'; g.fill(); } }
    if (jenis === 'gembok') { g.beginPath(); g.moveTo(-24, -66); g.lineTo(-24, -92); g.arc(0, -92, 24, Math.PI, 0); g.lineTo(24, -66); g.strokeStyle = INK; g.lineWidth = 26; g.stroke(); g.strokeStyle = '#cfd6e4'; g.lineWidth = 11; g.stroke(); kotak(g, -46, -72, 92, 80, 16); isi(g, '#ffd84d'); lingkar(g, 0, -40, 11); g.fillStyle = INK; g.fill(); garis(g, [[0, -38], [0, -16]], 9); }
    if (jenis === 'kunci') { g.rotate(-.45); garis(g, [[0, -4], [0, -98]], 22); garis(g, [[0, -4], [0, -98]], 10, '#f2c15a'); garis(g, [[0, -82], [28, -82]], 18); garis(g, [[0, -82], [24, -82]], 8, '#f2c15a'); garis(g, [[0, -60], [20, -60]], 16); garis(g, [[0, -60], [16, -60]], 7, '#f2c15a'); lingkar(g, 0, -10, 28); isi(g, '#ffd84d', 8); lingkar(g, 0, -10, 11); isi(g, '#fff3b8', 6); }
    if (jenis === 'lonceng') { g.rotate(Math.sin(t * 9) * .12); garis(g, [[0, -104], [0, -124]], 12); lingkar(g, 0, -110, 12); isi(g, '#d99b38', 6); g.beginPath(); g.moveTo(-14, -100); g.bezierCurveTo(-40, -96, -34, -36, -54, -12); g.lineTo(54, -12); g.bezierCurveTo(34, -36, 40, -96, 14, -100); g.closePath(); isi(g, '#f2bd4e', 8); kotak(g, -58, -18, 116, 18, 9); isi(g, '#d99b38', 7); lingkar(g, Math.sin(t * 9) * 8, 6, 13); isi(g, '#8c5a2b', 6); garis(g, [[-18, -76], [-24, -34]], 7, '#fff3b8'); }
    if (jenis === 'senter') { g.rotate(-.25); g.globalAlpha = .3; g.beginPath(); g.moveTo(22, -98); g.lineTo(132, -162); g.lineTo(132, -32); g.closePath(); g.fillStyle = '#fff5b8'; g.fill(); g.globalAlpha = 1; kotak(g, -30, -90, 56, 36, 10); isi(g, '#4a5478', 8); g.beginPath(); g.moveTo(16, -96); g.lineTo(42, -112); g.lineTo(42, -32); g.lineTo(16, -48); g.closePath(); isi(g, '#8d99ae', 8); kotak(g, 38, -108, 12, 72, 4); isi(g, '#fff6c2', 6); kotak(g, -8, -82, 16, 12, 4); isi(g, '#e5533d', 5); }
    if (jenis === 'lilin') { const f = Math.sin(t * 11) * 4; kotak(g, -18, -72, 36, 86, 8); isi(g, '#fff7e6', 8); garis(g, [[0, -72], [0, -86]], 6); g.beginPath(); g.moveTo(0, -82); g.bezierCurveTo(-18, -96, -12, -122, f, -138); g.bezierCurveTo(14, -120, 18, -96, 0, -82); g.closePath(); isi(g, '#ffa83d', 6); lingkar(g, f * .3, -104, 6, 10); g.fillStyle = '#fff4a8'; g.fill(); }
    if (jenis === 'foto') { g.rotate(-.08); kotak(g, -54, -96, 108, 104, 8); isi(g, '#8c5a3c', 8); kotak(g, -40, -82, 80, 76, 4); isi(g, '#d8e4ed', 6); lingkar(g, 0, -56, 14); isi(g, '#6d6278', 5); g.beginPath(); g.arc(0, -24, 24, PI, 0); isi(g, '#4a4156', 0); }
    if (jenis === 'chip') { g.translate(0, -46); g.rotate(.08); for (let i = -1; i < 2; i++) { garis(g, [[-62, i * 24], [62, i * 24]], 11); garis(g, [[i * 24, -62], [i * 24, 62]], 11); garis(g, [[-60, i * 24], [60, i * 24]], 4, '#ffd84d'); garis(g, [[i * 24, -60], [i * 24, 60]], 4, '#ffd84d'); } kotak(g, -44, -44, 88, 88, 10); isi(g, '#2f6b5e'); kotak(g, -23, -23, 46, 46, 6); isi(g, '#8fd6b4', 6); g.globalAlpha = .4 + .4 * Math.sin(t * 5); lingkar(g, 0, 0, 10); g.fillStyle = '#fffdf8'; g.fill(); g.globalAlpha = 1; }
    if (jenis === 'lup') { g.rotate(.35); garis(g, [[0, 6], [0, -44]], 26); garis(g, [[0, 4], [0, -44]], 11, '#a9674a'); lingkar(g, 0, -92, 48); isi(g, 'rgba(200,236,255,.72)', 24); lingkar(g, 0, -92, 48); g.strokeStyle = '#cfd6e4'; g.lineWidth = 9; g.stroke(); g.beginPath(); g.arc(-4, -94, 30, PI * 1.05, PI * 1.45); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.stroke(); }
    if (jenis === 'kabel') { const q = Math.sin(t * 2.2) * 10; const lk = w => { g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(-6, 60, 70 + q, 40, 40 + q, 110); g.bezierCurveTo(20 + q, 160, -30, 140, -22, 96); g.lineWidth = w; }; lk(20); g.strokeStyle = INK; g.stroke(); lk(8); g.strokeStyle = '#fff6e9'; g.stroke(); kotak(g, -17, -84, 34, 58, 9); isi(g, '#fff6e9', 7); kotak(g, -10, -108, 20, 26, 4); isi(g, '#cfd6e4', 7); }
    if (jenis === 'kamera') { g.translate(-6, -8); kotak(g, -26, -104, 46, 26, 7); isi(g, '#5b5570', 7); kotak(g, -72, -86, 144, 98, 16); isi(g, '#4a4458'); g.fillStyle = '#e07a52'; g.fillRect(-67, -66, 134, 16); lingkar(g, 0, -36, 36); isi(g, '#cfd6e4'); lingkar(g, 0, -36, 21); isi(g, '#355070', 7); lingkar(g, -7, -43, 6); g.fillStyle = '#ffffff'; g.fill(); lingkar(g, 52, -68, 6); g.fillStyle = Math.sin(t * 6) > 0 ? '#ff5a4e' : '#7a3038'; g.fill(); }
    if (jenis === 'mik') { g.rotate(-.1); g.beginPath(); g.moveTo(-14, -58); g.lineTo(14, -58); g.lineTo(9, 34); g.lineTo(-9, 34); g.closePath(); isi(g, '#5b5570'); lingkar(g, 0, -84, 31, 34); isi(g, '#b9c2d6'); g.save(); lingkar(g, 0, -84, 27, 30); g.clip(); for (let i = -4; i < 5; i++) { garis(g, [[i * 13 - 30, -124], [i * 13 + 30, -44]], 3, '#8d99ae'); garis(g, [[i * 13 + 30, -124], [i * 13 - 30, -44]], 3, '#8d99ae'); } g.restore(); kotak(g, -18, -62, 36, 13, 5); isi(g, '#ffd84d', 6); }
    if (jenis === 'kipas') { g.rotate(.5 + Math.sin(t * 11) * .3); const n = 9, a0 = -PI * .98, a1 = -PI * .3, R = 118; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(b) * R, Math.sin(b) * R); g.closePath(); g.fillStyle = i % 2 ? '#3f9c92' : '#5ac8b8'; g.fill(); } g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); isi(g, null, 8); g.beginPath(); g.arc(0, 0, 78, a0, a1); g.strokeStyle = '#ffd84d'; g.lineWidth = 9; g.stroke(); lingkar(g, 0, 0, 10); isi(g, '#8c5a3c', 6); }
    if (jenis === 'sapu') { g.rotate(.1 + Math.sin(t * 2) * .04); garis(g, [[0, -190], [0, 190]], 20); garis(g, [[0, -188], [0, 190]], 8, '#d9a066'); g.beginPath(); g.moveTo(-20, 186); g.lineTo(20, 186); g.quadraticCurveTo(38, 260, 70, 322); g.quadraticCurveTo(0, 340, -70, 322); g.quadraticCurveTo(-38, 260, -20, 186); g.closePath(); isi(g, '#c98a45'); for (const q of [-34, -12, 12, 34]) garis(g, [[q * .4, 214], [q, 316]], 5, '#96602c'); garis(g, [[-22, 204], [22, 204]], 9, '#e5533d'); }
    if (jenis === 'keranjang') { g.rotate(Math.sin(t * 2.2) * .04); g.beginPath(); g.moveTo(-54, 62); g.quadraticCurveTo(-50, -20, 0, -22); g.quadraticCurveTo(50, -20, 54, 62); g.strokeStyle = INK; g.lineWidth = 20; g.stroke(); g.strokeStyle = '#d9a066'; g.lineWidth = 8; g.stroke(); for (const [x, y, r, c] of [[-34, 44, 25, '#e5533d'], [6, 34, 27, '#6fbd77'], [38, 46, 23, '#f2a541']]) { lingkar(g, x, y, r); isi(g, c, 6); } garis(g, [[22, 34], [54, -14]], 18); garis(g, [[22, 34], [54, -14]], 7, '#8fd6a0'); g.beginPath(); g.moveTo(-72, 54); g.lineTo(72, 54); g.lineTo(54, 140); g.lineTo(-54, 140); g.closePath(); isi(g, '#c98a45'); garis(g, [[-64, 82], [64, 82]], 5, '#96602c'); garis(g, [[-59, 110], [59, 110]], 5, '#96602c'); for (let i = -2; i < 3; i++) garis(g, [[i * 25, 60], [i * 21, 134]], 5, '#96602c'); kotak(g, -78, 44, 156, 20, 8); isi(g, '#d9a066', 7); }
    if (jenis === 'rantang') { g.beginPath(); g.moveTo(-44, 40); g.lineTo(-44, -6); g.quadraticCurveTo(0, -34, 44, -6); g.lineTo(44, 40); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); for (let i = 0; i < 3; i++) { kotak(g, -46, 20 + i * 42, 92, 44, 8); isi(g, ['#ffb0a1', '#fffaf0', '#8fe3ff'][i], 7); } g.beginPath(); g.moveTo(-48, 20); g.quadraticCurveTo(0, -8, 48, 20); g.closePath(); isi(g, '#e8ecf4', 7); lingkar(g, 0, 4, 7); isi(g, '#e5533d', 5); }
    if (jenis === 'piring') { g.translate(-22, -22); g.beginPath(); g.ellipse(0, -16, 62, 40, 0, PI, 0); isi(g, '#fffdf8', 7); for (const [x, y, r, c] of [[-34, -36, 13, '#6fbd77'], [30, -40, 15, '#c8683c'], [2, -56, 13, '#ffd84d']]) { lingkar(g, x, y, r); isi(g, c, 5); } g.beginPath(); g.ellipse(0, -10, 84, 20, 0, 0, PI * 2); isi(g, '#8fd1e8'); g.beginPath(); g.ellipse(0, -14, 60, 11, 0, 0, PI * 2); isi(g, '#f7fbff', 5); }
    if (jenis === 'amplop') { g.rotate(-.1); kotak(g, -62, -92, 124, 84, 6); isi(g, '#f6e2b8'); g.beginPath(); g.moveTo(-60, -88); g.lineTo(0, -44); g.lineTo(60, -88); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); lingkar(g, 0, -44, 12); isi(g, '#e5533d', 6); }
    if (jenis === 'obat') { kotak(g, -25, -84, 50, 78, 10); isi(g, '#f2843f'); g.fillStyle = '#fffaf0'; g.fillRect(-20, -62, 40, 36); g.fillStyle = '#2a9d8f'; g.fillRect(-4, -57, 8, 26); g.fillRect(-13, -48, 26, 8); kotak(g, -29, -104, 58, 26, 7); isi(g, '#fffdf8', 7); }
    if (jenis === 'payung') { g.rotate(-.1); garis(g, [[0, 60], [0, -400]], 18); garis(g, [[0, 58], [0, -400]], 6, '#cfd6e4'); g.translate(-10, -120); garis(g, [[0, -260], [0, -400]], 18); garis(g, [[0, -262], [0, -400]], 6, '#cfd6e4'); g.beginPath(); g.moveTo(-250, -388); g.bezierCurveTo(-230, -600, 230, -600, 250, -388); for (let i = 0; i < 5; i++) { const x = 250 - i * 100; g.quadraticCurveTo(x - 50, -428, x - 100, -388); } g.closePath(); isi(g, '#e5533d'); for (const x of [-150, -50, 50, 150]) { g.beginPath(); g.moveTo(0, -546); g.quadraticCurveTo(x * .9, -500, x, -392); g.strokeStyle = '#b53c2b'; g.lineWidth = 6; g.stroke(); } garis(g, [[0, -546], [0, -574]], 13); }
    g.restore();
  };

  // ---------- badan ----------
  const badan = (g, c, st) => {
    const B = c.baju, w1 = c.warna, w2 = c.warna2, panjang = B === 'kebaya' ? -150 : B === 'daster' ? -86 : B === 'gamis' ? -34 : B === 'hoodie' || B === 'jaket' ? -176 : -184;
    const hw = B === 'daster' ? 132 : B === 'gamis' ? 138 : 104, bw = 88;
    // kaki
    const lk = st.langkah, dd = st.duduk || 0, jg = st.jongkok || 0, kaki = (x, a) => {
      g.save(); g.translate(x + (x < 0 ? -1 : 1) * 24 * jg, -190 + 28 * dd); g.rotate(a - .68 * dd + (x < 0 ? .22 : -.22) * jg);
      if (dd > .02) g.scale(1, 1 - .28 * dd);
      else if (jg > .02) g.scale(1 + .18 * jg, 1 - .42 * jg);
      if (B !== 'gamis') { kotak(g, -31, -20, 62, 190, 12); isi(g, B === 'daster' || c.bawah === 'rok' ? c.kulit : c.warnaBawah); }
      g.beginPath(); g.moveTo(-38, 188); g.quadraticCurveTo(-42, 154, -6, 152); g.quadraticCurveTo(46, 152, 48, 188); g.closePath(); isi(g, B === 'daster' ? '#ff7d6b' : c.sepatu || '#fff6e9');
      g.restore();
    };
    kaki(-46, lk * .38); kaki(46, -lk * .38);
    if (B !== 'daster' && B !== 'gamis' && c.bawah !== 'celana') {
      const h = c.bawah === 'rok' ? -92 : -30; const kain = () => { g.beginPath(); g.moveTo(-94, -214); g.lineTo(94, -214); g.lineTo(108, h); g.quadraticCurveTo(0, h + 12, -108, h); g.closePath(); }; kain(); isi(g, c.warnaBawah);
      if (c.bawah === 'sarung') { g.save(); g.clip(); const p = terang(c.warnaBawah, .35); for (let i = -2; i < 4; i++) { garis(g, [[i * 46, -220], [i * 50, 0]], 9, p); garis(g, [[-130, -170 + i * 44], [130, -170 + i * 44]], 9, p); } g.restore(); kain(); isi(g, null); }
    }
    if (B === 'hoodie') { lingkar(g, 0, -410, 96, 40); isi(g, gelap(w1, .18)); }
    const bentuk = () => { g.beginPath(); g.moveTo(-bw + 26, -430); g.lineTo(bw - 26, -430); g.quadraticCurveTo(bw + 6, -428, bw + 10, -396); g.lineTo(hw, panjang - 14); g.quadraticCurveTo(hw, panjang, hw - 16, panjang + 3); g.quadraticCurveTo(0, panjang + 14, -hw + 16, panjang + 3); g.quadraticCurveTo(-hw, panjang, -hw, panjang - 14); g.lineTo(-bw - 10, -396); g.quadraticCurveTo(-bw - 6, -428, -bw + 26, -430); g.closePath(); };
    bentuk(); isi(g, w1);
    g.save(); g.clip();
    const y0 = -440, y1 = panjang + 20;
    if (B === 'kaos') { g.fillStyle = w2; g.fillRect(-160, -330, 320, 46); lingkar(g, 0, -432, 46, 26); isi(g, c.kulit, 7); }
    if (B === 'batik') { for (let r = 0; r < 6; r++) for (let q = -3; q < 4; q++) { const x = q * 54 + (r % 2 ? 27 : 0), y = -410 + r * 46; g.save(); g.translate(x, y); g.rotate(PI / 4); g.strokeStyle = w2; g.lineWidth = 6; g.strokeRect(-13, -13, 26, 26); lingkar(g, 0, 0, 5); g.fillStyle = w2; g.fill(); g.restore(); } garis(g, [[0, y0], [0, y1]], 7); }
    if (B === 'kemeja' || B === 'dasi') {
      garis(g, [[0, -400], [0, y1]], 6, gelap(w1, .35));
      if (B === 'kemeja') for (let i = 0; i < 4; i++) { lingkar(g, 0, -372 + i * 50, 7); isi(g, w2, 5); }
      else { g.beginPath(); g.moveTo(-15, -398); g.lineTo(15, -398); g.lineTo(23, -252); g.lineTo(0, -222); g.lineTo(-23, -252); g.closePath(); isi(g, w2, 7); }
    }
    if (B === 'jaket') { g.beginPath(); g.moveTo(-36, y0); g.lineTo(36, y0); g.lineTo(46, y1); g.lineTo(-46, y1); g.closePath(); isi(g, w2, 7); garis(g, [[-110, panjang - 24], [-42, panjang - 24]], 6, gelap(w1, .35)); garis(g, [[42, panjang - 24], [110, panjang - 24]], 6, gelap(w1, .35)); }
    if (B === 'hoodie') { g.beginPath(); g.moveTo(-54, -286); g.lineTo(54, -286); g.lineTo(76, -214); g.lineTo(-76, -214); g.closePath(); isi(g, gelap(w1, .1), 7); garis(g, [[-22, -420], [-24, -352]], 8, w2); garis(g, [[22, -420], [24, -340]], 8, w2); }
    if (B === 'daster') { for (let r = 0; r < 8; r++) for (let q = -3; q < 4; q++) { lingkar(g, q * 56 + (r % 2 ? 28 : 0), -404 + r * 44, 9); g.fillStyle = w2; g.fill(); } g.fillStyle = w2; g.fillRect(-160, panjang - 26, 320, 16); }
    if (B === 'kebaya') { for (let r = 0; r < 6; r++) for (let q = -3; q < 4; q++) { const x = q * 62 + (r % 2 ? 31 : 0), y = -396 + r * 44; for (let i = 0; i < 5; i++) { lingkar(g, x + Math.cos(i * 1.257) * 9, y + Math.sin(i * 1.257) * 9, 6); g.fillStyle = w2; g.fill(); } lingkar(g, x, y, 5); g.fillStyle = '#ffd84d'; g.fill(); } g.beginPath(); g.moveTo(-54, y0); g.lineTo(54, y0); g.lineTo(0, -318); g.closePath(); isi(g, c.kulit, 7); garis(g, [[0, -318], [0, y1]], 6, gelap(w1, .35)); for (let i = 0; i < 3; i++) { lingkar(g, 0, -292 + i * 40, 7); isi(g, '#ffd84d', 5); } }
    if (B === 'celemek') { lingkar(g, 0, -432, 46, 26); isi(g, c.kulit, 7); g.beginPath(); g.moveTo(-50, -372); g.lineTo(50, -372); g.lineTo(62, -290); g.lineTo(98, -282); g.lineTo(92, y1); g.lineTo(-92, y1); g.lineTo(-98, -282); g.lineTo(-62, -290); g.closePath(); isi(g, w2, 7); garis(g, [[-50, -372], [-38, -436]], 9, w2); garis(g, [[50, -372], [38, -436]], 9, w2); kotak(g, -40, -266, 80, 52, 10); isi(g, terang(w2, .3), 6); }
    if (B === 'gamis') { g.fillStyle = w2; g.fillRect(-160, -296, 320, 20); garis(g, [[-34, -270], [-52, y1]], 5, gelap(w1, .3)); garis(g, [[34, -270], [52, y1]], 5, gelap(w1, .3)); }
    // sisi gelap tipis supaya badan tidak datar
    g.globalAlpha = .13; g.fillStyle = '#2b1b3d'; g.beginPath(); g.moveTo(bw - 22, y0); g.lineTo(200, y0); g.lineTo(200, y1); g.lineTo(hw - 36, y1); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.restore(); bentuk(); isi(g, null);
    if (B === 'kemeja' || B === 'dasi' || B === 'batik') for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -404); g.lineTo(s * 50, -436); g.lineTo(s * 58, -400); g.lineTo(s * 26, -376); g.closePath(); isi(g, B === 'batik' ? gelap(w1, .15) : terang(w1, .3), 7); }
  };

  // ---------- rambut ----------
  const tutupRambut = (g, H, jenis) => {
    const [rx, ry, n] = H, a = rx * 1.045, b = ry * 1.06;
    g.beginPath(); busur(g, a, b, n, -PI - .02, .02, true);
    const poni = {
      pendek: () => { g.quadraticCurveTo(rx * .93, -ry * .42, rx * .62, -ry * .5); g.quadraticCurveTo(rx * .3, -ry * .34, rx * .1, -ry * .56); g.quadraticCurveTo(-rx * .22, -ry * .36, -rx * .44, -ry * .54); g.quadraticCurveTo(-rx * .9, -ry * .5, -a, 4); },
      belah: () => { g.quadraticCurveTo(rx * .86, -ry * .5, -rx * .36, -ry * .8); g.quadraticCurveTo(-rx * .84, -ry * .48, -a, 4); },
      tengah: () => { g.quadraticCurveTo(rx * .8, -ry * .55, 0, -ry * .82); g.quadraticCurveTo(-rx * .8, -ry * .55, -a, 4); },
      rata: () => { g.quadraticCurveTo(rx * .98, -ry * .3, rx * .8, -ry * .34); g.quadraticCurveTo(0, -ry * .56, -rx * .8, -ry * .34); g.quadraticCurveTo(-rx * .98, -ry * .3, -a, 4); },
      tipis: () => { g.quadraticCurveTo(rx * .92, -ry * .5, rx * .7, -ry * .62); g.quadraticCurveTo(0, -ry * .74, -rx * .7, -ry * .62); g.quadraticCurveTo(-rx * .92, -ry * .5, -a, 4); }
    };
    poni[jenis](); g.closePath();
  };
  const kilau = (g, H, c) => { g.beginPath(); busur(g, H[0] * .86, H[1] * .9, H[2], -PI * .82, -PI * .62, true); g.strokeStyle = terang(c, .28); g.lineWidth = 11; g.stroke(); };

  const rambutBelakang = (g, c, H, ay) => {
    const [rx, ry] = H, w = c.warnaRambut;
    if (c.rambut === 'panjang') { g.beginPath(); g.moveTo(-rx * 1.02, -30); g.quadraticCurveTo(-rx * 1.32, ry * .7, -rx * 1.08 + ay * 40, ry * 1.62); g.quadraticCurveTo(0, ry * 1.8, rx * 1.08 + ay * 40, ry * 1.62); g.quadraticCurveTo(rx * 1.32, ry * .7, rx * 1.02, -30); g.closePath(); isi(g, gelap(w, .1)); }
    if (c.rambut === 'bob') { g.beginPath(); g.moveTo(-rx * 1.03, -40); g.quadraticCurveTo(-rx * 1.36, ry * .5, -rx * 1.16 + ay * 20, ry * .92); g.quadraticCurveTo(0, ry * 1.12, rx * 1.16 + ay * 20, ry * .92); g.quadraticCurveTo(rx * 1.36, ry * .5, rx * 1.03, -40); g.closePath(); isi(g, gelap(w, .1)); }
    if (c.rambut === 'kuncir') { g.save(); g.translate(-rx * .82, -ry * .62); g.rotate(.5 + ay * 1.4); g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(-150, -70, -190, 60, -120, 190); g.bezierCurveTo(-96, 130, -60, 70, 14, 34); g.closePath(); isi(g, w); g.restore(); }
    if (c.rambut === 'cepol') for (const s of [-1, 1]) { lingkar(g, s * rx * .74, -ry * .96 + ay * s * 14, 62, 58); isi(g, w); g.beginPath(); g.arc(s * rx * .74 - 8, -ry * .96 + ay * s * 14, 34, PI * 1.05, PI * 1.6); g.strokeStyle = terang(w, .28); g.lineWidth = 9; g.stroke(); }
    if (c.rambut === 'konde') { lingkar(g, 0, -ry * 1.22 + ay * 8, 76, 64); isi(g, w); g.beginPath(); g.arc(-6, -ry * 1.2, 42, PI * 1.1, PI * 1.65); g.strokeStyle = terang(w, .28); g.lineWidth = 9; g.stroke(); garis(g, [[-104, -ry * 1.3], [104, -ry * 1.16]], 17); garis(g, [[-100, -ry * 1.297], [100, -ry * 1.163]], 6, '#ffd84d'); }
    if (c.rambut === 'kepang') for (const s of [-1, 1]) { g.save(); g.translate(s * rx * .98, ry * .3); g.rotate(-s * .1 + ay * .9); for (let i = 0; i < 4; i++) { lingkar(g, s * (8 + (i % 2) * 7), i * 44, 34 - i * 3, 29); isi(g, w); } lingkar(g, s * 11, 168, 15, 12); isi(g, '#ff5a4e', 6); g.beginPath(); g.moveTo(s * 11 - 12, 178); g.lineTo(s * 11 + 12, 178); g.lineTo(s * 11 + 18, 212); g.lineTo(s * 11 - 18, 212); g.closePath(); isi(g, w, 7); g.restore(); }
    if (c.rambut === 'hijab') { g.beginPath(); g.moveTo(-rx * 1.06, 0); g.quadraticCurveTo(-rx * 1.2, ry * 1.05, -122, ry * 1.52); g.quadraticCurveTo(0, ry * 1.95, 122, ry * 1.52); g.quadraticCurveTo(rx * 1.2, ry * 1.05, rx * 1.06, 0); g.closePath(); isi(g, gelap(w, .12)); }
  };
  const rambutDepan = (g, c, H, fx) => {
    const [rx, ry, n] = H, w = c.warnaRambut, R = c.rambut;
    if (R === 'pendek' || R === 'belah') { tutupRambut(g, H, R); isi(g, w); kilau(g, H, w); }
    if (R === 'jambul') { g.beginPath(); g.moveTo(-rx * .72, -ry * .74); g.bezierCurveTo(-rx * .9, -ry * 1.42, -rx * .1, -ry * 1.62, rx * .3, -ry * 1.3); g.bezierCurveTo(rx * .74, -ry * 1.5, rx * .98, -ry * 1.1, rx * .8, -ry * .7); g.closePath(); isi(g, w); tutupRambut(g, H, 'tipis'); g.fillStyle = w; g.fill(); g.beginPath(); busur(g, rx * 1.045, ry * 1.06, n, -PI, -PI * .83, true); g.strokeStyle = INK; g.lineWidth = LW; g.stroke(); g.beginPath(); busur(g, rx * 1.045, ry * 1.06, n, -PI * .17, 0, true); g.stroke(); g.beginPath(); g.moveTo(rx * 1.045, 4); g.quadraticCurveTo(rx * .92, -ry * .5, rx * .7, -ry * .62); g.quadraticCurveTo(0, -ry * .74, -rx * .7, -ry * .62); g.quadraticCurveTo(-rx * .92, -ry * .5, -rx * 1.045, 4); g.stroke(); g.beginPath(); g.moveTo(-rx * .4, -ry * 1.06); g.quadraticCurveTo(-rx * .16, -ry * 1.34, rx * .16, -ry * 1.18); g.strokeStyle = terang(w, .28); g.lineWidth = 11; g.stroke(); }
    if (R === 'ikal') { const bl = []; for (let i = 0; i < 11; i++) { const p = titik(rx * 1.0, ry * 1.0, n, lerp(-PI * 1.04, PI * .04, i / 10)); bl.push([p[0], p[1], i % 2 ? 50 : 44]); } for (const [x, y, r] of bl) { lingkar(g, x, y, r + LW / 2); g.fillStyle = INK; g.fill(); } tutupRambut(g, H, 'rata'); isi(g, w); for (const [x, y, r] of bl) { lingkar(g, x, y, r - LW / 2); g.fillStyle = w; g.fill(); } for (let i = 2; i < 9; i += 2) { const [x, y] = bl[i]; g.beginPath(); g.arc(x, y, 24, PI * 1.05, PI * 1.7); g.strokeStyle = terang(w, .26); g.lineWidth = 8; g.stroke(); } }
    if (R === 'bob') { tutupRambut(g, H, 'rata'); isi(g, w); kilau(g, H, w); }
    if (R === 'panjang') { tutupRambut(g, H, 'tengah'); isi(g, w); kilau(g, H, w); }
    if (R === 'kuncir' || R === 'cepol') { tutupRambut(g, H, R === 'cepol' ? 'tengah' : 'belah'); isi(g, w); kilau(g, H, w); }
    if (R === 'konde' || R === 'kepang') { tutupRambut(g, H, 'tengah'); isi(g, w); kilau(g, H, w); }
    if (R === 'botak') { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rx * 1.02, 24); g.bezierCurveTo(s * rx * 1.2, -30, s * rx * 1.08, -ry * .56, s * rx * .82, -ry * .6); g.quadraticCurveTo(s * rx * .9, -ry * .2, s * rx * .9, 10); g.closePath(); isi(g, w); } g.beginPath(); busur(g, rx * .72, ry * .8, n, -PI * .74, -PI * .56, true); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 12; g.stroke(); }
    if (R === 'peci') { tutupRambut(g, H, 'tipis'); isi(g, w); g.beginPath(); g.moveTo(-rx * .98, -ry * .52); g.quadraticCurveTo(0, -ry * .82, rx * .98, -ry * .52); g.lineTo(rx * .84, -ry * 1.24); g.quadraticCurveTo(0, -ry * 1.42, -rx * .84, -ry * 1.24); g.closePath(); isi(g, '#3a3f63'); g.save(); g.clip(); g.beginPath(); g.moveTo(-rx, -ry * .62); g.quadraticCurveTo(0, -ry * .93, rx, -ry * .62); g.strokeStyle = '#f1c26b'; g.lineWidth = 11; g.stroke(); g.restore(); }
    if (R === 'topi') { tutupRambut(g, H, 'pendek'); isi(g, w); g.beginPath(); g.moveTo(-rx * 1.06, -ry * .46); g.bezierCurveTo(-rx * 1.04, -ry * 1.5, rx * 1.04, -ry * 1.5, rx * 1.06, -ry * .46); g.quadraticCurveTo(0, -ry * .78, -rx * 1.06, -ry * .46); g.closePath(); isi(g, c.warna); const s = fx < 0 ? -1 : 1; g.beginPath(); g.moveTo(-s * rx * .3, -ry * .62); g.quadraticCurveTo(s * rx * .7, -ry * .82, s * rx * 1.5, -ry * .42); g.quadraticCurveTo(s * rx * .8, -ry * .38, -s * rx * .3, -ry * .62); g.closePath(); isi(g, gelap(c.warna, .2)); }
    if (R === 'hijab') { g.beginPath(); busur(g, rx * 1.12, ry * 1.13, n, 0, PI * 2, true); g.closePath(); const m = [rx * .84, ry * .83]; g.moveTo(m[0] + fx * .35, 20); g.ellipse(fx * .35, 20, m[0], m[1], 0, 0, PI * 2, true); isi(g, w); g.beginPath(); g.moveTo(-rx * .7, -ry * .82); g.quadraticCurveTo(0, -ry * 1.12, rx * .72, -ry * .8); g.strokeStyle = gelap(w, .28); g.lineWidth = 7; g.stroke(); g.beginPath(); g.moveTo(-rx * .5, ry * .98); g.quadraticCurveTo(rx * .1, ry * 1.2, rx * .62, ry * .86); g.stroke(); }
  };

  // ---------- muka ----------
  const mata = (g, x, y, sx, v, kedip, px, kulit, sisi, lentik) => {
    const eo = clamp(v.eo * kedip, 0, 1.35), R = 35;
    g.save(); g.translate(x, y); g.scale(sx, 1);
    if (eo < .14) { const nyengir = v.sm > .5 ? -1 : 1; g.beginPath(); g.moveTo(-30, nyengir < 0 ? 8 : -2); g.quadraticCurveTo(0, nyengir < 0 ? -26 : 20, 30, nyengir < 0 ? 8 : -2); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); }
    else {
      const ry = R * 1.1 * (eo > 1 ? .75 + eo * .25 : 1), rx = R * (eo > 1 ? .8 + eo * .2 : 1);
      lingkar(g, 0, 0, rx, ry); g.fillStyle = '#fffdf8'; g.fill(); g.save(); g.clip();
      const p = 19 * v.ps, qx = px * 13, qy = v.py * 12; lingkar(g, qx, qy, p, p * 1.08); g.fillStyle = INK; g.fill(); lingkar(g, qx - p * .32, qy - p * .4, p * .33); g.fillStyle = '#ffffff'; g.fill();
      if (eo < 1) { const by = -ry + (1 - eo) * ry * 1.75, mir = v.bt * -14 * sisi; g.beginPath(); g.moveTo(-60, -80); g.lineTo(60, -80); g.lineTo(60, by - mir); g.lineTo(-60, by + mir); g.closePath(); g.fillStyle = gelap(kulit, .2); g.fill(); garis(g, [[-60, by + mir], [60, by - mir]], 9); }
      g.restore(); lingkar(g, 0, 0, rx, ry); isi(g, null, 8);
    }
    if (lentik) for (const [a, l] of [[-.62, 17], [-.95, 15]]) { const q = [Math.cos(a) * 36 * sisi, Math.sin(a) * 40]; garis(g, [q, [q[0] + Math.cos(a) * l * sisi, q[1] + Math.sin(a) * l]], 8); }
    g.restore();
  };
  const mulutG = (g, x, y, v, buka, lebar, bicara, emosi, t) => {
    const w = (bicara ? 24 + lebar * 26 : 40) * lerp(1, v.mw, bicara ? .5 : 1), h = buka * 66, sm = v.sm * (bicara ? 13 : 20);
    g.save(); g.translate(x, y);
    if (!bicara && (emosi === 'takut' || emosi === 'tahan')) { g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(-40 + i * 80 / 24, Math.sin(i / 24 * PI * 6 + t * 9) * 7); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    else if (!bicara && emosi === 'marah') { kotak(g, -44, -14, 88, 30, 13); isi(g, '#fffdf8', 8); garis(g, [[-40, 1], [40, 1]], 5); for (const i of [-22, 0, 22]) garis(g, [[i, -11], [i, 13]], 5); }
    else if (h < 5) {
      if (emosi === 'sinis') { g.beginPath(); g.moveTo(-w * .85, 4); g.quadraticCurveTo(w * .15, 6, w * .9, -10); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
      else { g.beginPath(); g.moveTo(-w, -sm * .55); g.quadraticCurveTo(0, sm * 1.45, w, -sm * .55); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    } else {
      const hS = emosi === 'sinis' ? h * .72 : h, smS = emosi === 'sinis' ? -4 : sm;
      const bentuk = () => { g.beginPath(); g.moveTo(-w, -smS * .5); g.bezierCurveTo(-w * .6, -smS * .5 - hS * .28 + smS * .4, w * .6, -smS * .5 - hS * .28 + smS * .4, w, -smS * .5); g.bezierCurveTo(w * .95, hS * 1.02 + smS * .5, -w * .95, hS * 1.02 + smS * .5, -w, -smS * .5); g.closePath(); };
      bentuk(); g.fillStyle = '#7d1f35'; g.fill(); g.save(); g.clip();
      lingkar(g, 0, hS * .84 + smS * .3, w * .62, hS * .42 + 4); g.fillStyle = '#f0787c'; g.fill();
      if (hS > 20) { g.fillStyle = '#fffdf8'; g.fillRect(-w * .72, -smS * .5 - hS * .4, w * 1.44, hS * .4 + 7); }
      g.restore(); bentuk(); isi(g, null, 8);
    }
    g.restore();
  };

  // ---------- tokoh utuh ----------
  // st: keadaan dari S.keadaan; m: [buka, lebar]; bicara: 0..1
  // Kepala dilihat dari belakang, untuk pengambilan dari balik bahu.
  const belakangKepala = (g, c, H, ay, kulit) => {
    const [rx, ry, n] = H, w = c.warnaRambut, R = c.rambut;
    if (R === 'hijab') { g.beginPath(); busur(g, rx * 1.12, ry * 1.13, n, 0, PI * 2, true); g.closePath(); isi(g, w); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 20, -ry * .5); g.quadraticCurveTo(s * rx * .5, ry * .3, s * rx * .3, ry * 1.05); g.strokeStyle = gelap(w, .24); g.lineWidth = 8; g.stroke(); } return; }
    g.beginPath(); if (R === 'botak') { busur(g, rx * 1.02, ry * 1.02, n, 0, PI, true); g.quadraticCurveTo(0, ry * .2, rx * 1.02, 0); } else { busur(g, rx * 1.045, ry * 1.05, n, PI * .86, PI * 2.14, true); g.quadraticCurveTo(0, ry * .98, -rx * .94, ry * .44); } g.closePath(); isi(g, w);
    if (['bob', 'panjang'].includes(R)) rambutBelakang(g, c, H, ay);
    if (R === 'ikal') for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i % 3 - 1) * rx * .5, -ry * .55 + Math.floor(i / 3) * ry * .42, 26, PI * .9, PI * 1.8); g.strokeStyle = terang(w, .24); g.lineWidth = 8; g.stroke(); }
    else if (R !== 'botak') { g.beginPath(); busur(g, rx * .74, ry * .78, n, -PI * .78, -PI * .56, true); g.strokeStyle = terang(w, .28); g.lineWidth = 12; g.stroke(); }
    if (R === 'konde') { rambutBelakang(g, c, H, ay); lingkar(g, 0, -ry * .3, 74, 66); isi(g, terang(w, .06)); g.beginPath(); g.arc(0, -ry * .3, 40, PI * .2, PI * 1.5); g.strokeStyle = gelap(w, .3); g.lineWidth = 8; g.stroke(); }
    if (R === 'kuncir') { g.beginPath(); g.moveTo(-22, -ry * .3); g.bezierCurveTo(-90, ry * .3, -60, ry * 1.1, 10, ry * 1.5); g.bezierCurveTo(70, ry * 1.1, 80, ry * .2, 22, -ry * .3); g.closePath(); isi(g, w); lingkar(g, 0, -ry * .28, 26, 18); isi(g, '#ff5a4e', 6); }
    if (R === 'peci') { g.beginPath(); g.moveTo(-rx * 1.03, -ry * .3); g.quadraticCurveTo(0, -ry * .2, rx * 1.03, -ry * .3); g.lineTo(rx * .84, -ry * 1.24); g.quadraticCurveTo(0, -ry * 1.42, -rx * .84, -ry * 1.24); g.closePath(); isi(g, '#3a3f63'); }
    if (R === 'topi') { g.beginPath(); g.moveTo(-rx * 1.06, -ry * .3); g.bezierCurveTo(-rx * 1.04, -ry * 1.5, rx * 1.04, -ry * 1.5, rx * 1.06, -ry * .3); g.quadraticCurveTo(0, -ry * .16, -rx * 1.06, -ry * .3); g.closePath(); isi(g, c.warna); }
  };
  S.gambarTokoh = (g, k, st, t, m, bicara) => {
    const c = k.c, v = st.v, H = BENTUK[c.kepala] || BENTUK.bulat, ph = k.i * 2.3 + 1, [rx, ry, n] = H;
    if (st.hadir <= 0) return;
    const pF = nm => lerp(st.pose0 === nm ? 1 : 0, st.pose === nm ? 1 : 0, st.mPose);
    const pDuduk = pF('duduk'), pJongkok = pF('jongkok'), pPingsan = pF('pingsan'), sadar = 1 - pPingsan;
    const pinggir = k.x < 540 ? -900 : 1980, hidup = st.hidup, x = hidup ? st.x : lerp(pinggir, k.x, halus(st.hadir)), sk = k.s * (st.skala || 1);
    const berat = (hidup ? Math.sin(t * .93 + ph + .49 * Math.sin(t * .61 + ph)) * (1 - st.jalan) : 0) * sadar;
    const napas = (hidup ? Math.sin(t * 1.72 + ph + berat * .36) : Math.sin(t * 2.1 + ph)) * sadar;
    const getar = v.shake * (hidup ? Math.sin(t * 19 + ph) * (1.4 + napas) : Math.sin(t * 34) * 3.4) * sadar;
    const langkah = hidup ? Math.sin(t * (st.lari > .02 ? 22 : 13.6)) * (st.lari > .02 ? st.lari * 1.75 : st.jalan * 1.25) : st.jalan ? Math.sin(t * 15) : 0;
    const lompat = hidup ? (st.lari > .02 ? -Math.abs(Math.cos(t * 22)) * 26 * st.lari : -Math.abs(Math.cos(t * 13.6)) * 13 * st.jalan) : st.jalan ? -Math.abs(Math.sin(t * 15)) * 14 : 0, kejut = st.emosi === 'kaget' && st.sejakEmosi < .4 ? -Math.sin(st.sejakEmosi / .4 * PI) * 34 : 0;
    const tawa = st.emosi === 'tawa' ? hidup ? (Math.cos(t * 16 + napas) - 1) * 4 * v.shake : Math.abs(Math.sin(t * 11)) * -9 : 0;
    let kulit = c.kulit; if (v.pale > .02) kulit = campur(kulit, '#dfe3ea', v.pale * .3); if (v.red > .02) kulit = campur(kulit, '#e5533d', v.red * .3);
    const redup = st.cahaya === 'padam' ? .42 : st.cahaya === 'malam' ? .2 : 0;
    const teduh = w => redup && w && w[0] === '#' ? campur(w, '#1b2038', redup) : w;
    const W = Object.assign({}, c, { kulit: teduh(kulit), warna: teduh(c.warna), warna2: teduh(c.warna2), warnaBawah: teduh(c.warnaBawah) }), balik = (hidup ? st.arah : k.arah) < 0 ? -1 : 1, gepeng = hidup ? Math.max(.82, Math.abs(st.arah)) : 1;
    kulit = W.kulit;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.translate(x, S.LANTAI + (st.dy || 0)); g.scale(sk, sk);
    if (st.pudar !== undefined && st.pudar < 1) { g.globalAlpha *= clamp(st.pudar, 0, 1); g.translate(0, -(1 - st.pudar) * 32); }
    lingkar(g, 0, 2, 138 + 34 * pDuduk + 140 * pPingsan, 20); g.fillStyle = 'rgba(43,32,51,.22)'; g.fill();
    g.translate(getar, lompat + kejut); g.scale(balik * gepeng, 1);
    const yPostur = 108 * pDuduk + 148 * pJongkok - 56 * pPingsan;
    if (pPingsan > .01) { g.translate(95 * pPingsan, yPostur); g.rotate(1.44 * pPingsan); }
    else if (yPostur) g.translate(0, yPostur);
    if (hidup && st.lari > .05) {
      g.save(); g.globalAlpha = clamp(st.lari, 0, 1) * .58;
      for (const [i, y] of [[0, -490], [1, -340], [2, -195]]) { const q = (t * 9 + i * .37) % 1; garis(g, [[-140 - q * 110, y], [-270 - q * 110, y]], 8 - i, '#ffffff'); }
      for (let i = 0; i < 2; i++) { const q = (t * 4.5 + i * .5) % 1; g.globalAlpha = (1 - q) * st.lari * .48; lingkar(g, -90 - q * 165, -18 - q * 38, 24 + q * 30, 18 + q * 22); g.fillStyle = '#efe7dc'; g.fill(); }
      g.restore();
    }
    const lihat = st.lihat * balik, dorong = hidup ? (st.aksen + st.dengar) * (1 - st.jalan) : 0;
    const L = (v.lean * .035 + (hidup ? st.condong * .026 + st.jalan * .035 + (st.lari || 0) * .16 + berat * .013 + dorong * .014 : 0)) * sadar + .14 * pJongkok;
    g.rotate(L);
    // arah kepala & rambut
    const angguk = hidup ? st.angguk + st.dengar : 0;
    const naik = hidup ? angguk * 9 - napas * 4 : napas * 4 - bicara * (m[0] - .3) * 9;
    const hy = -430 - ry + 14 + naik + tawa + (hidup ? Math.max(0, -v.sm) * 6 : v.sm < -.5 ? 6 : 0);
    const miring = Math.sin(t * 1.25 + ph) * .018 + lihat * .035 + (hidup ? st.miring + angguk * .052 - berat * .022
      : (v.bt > .3 ? .03 : 0) + (st.emosi === 'bingung' ? .11 : 0) + bicara * Math.sin(t * 3.7 + ph) * .022);
    const ayun = Math.sin(t * 1.9 + ph) * .05 - miring * .5, kepala = f => { g.save(); g.translate(lihat * (hidup ? 17 : 8), hy + ry * .8); g.rotate(miring); g.translate(0, -ry * .8); f(); g.restore(); };
    kepala(() => c.rambut !== 'hijab' && rambutBelakang(g, W, H, ayun));
    // badan bernapas
    g.save(); g.scale(1 - napas * .004, 1 + napas * .008); badan(g, W, { langkah, duduk: pDuduk, jongkok: pJongkok }); g.restore();
    if (c.rambut === 'hijab') kepala(() => rambutBelakang(g, W, H, ayun));
    // lengan
    const pj = c.baju === 'kaos' || c.baju === 'celemek' || c.baju === 'daster' || c.baju === 'batik', P = POSE[st.pose] || POSE.santai;
    const tg = s => {
      const a = st.mPose === 1 ? null : targetTangan(st.pose0, s, t, ph, bicara, st, napas), b = targetTangan(st.pose, s, t, ph, bicara, st, napas);
      if (hidup) {
        // Balik transformasi badan agar titik serah tetap di tempat saat keduanya condong.
        if (s === 'R' && (st.tuju || a && st.tuju0)) {
          const sin = Math.sin(L), cos = Math.cos(L), capai = (p, u) => {
            if (!u) return;
            const dx = ((u.x - x) / sk - getar) * balik / gepeng, dy = (u.y - S.LANTAI - (st.dy || 0)) / sk - lompat - kejut;
            if (dx > 74) { p[0] = dx * cos + dy * sin - 14; p[1] = dy * cos - dx * sin; }
          };
          if (a) capai(a, st.tuju0);
          capai(b, st.tuju);
        }
        if (st.lari > .02) { const q = Math.sin(t * 22) * 105 * st.lari * (s === 'L' ? 1 : -1); b[0] += q; b[1] -= 42 * st.lari + Math.abs(q) * .35; }
        else if (st.jalan > .02 && st.benda === 'tanpa' || st.jalan > .02 && s === 'L') { const q = Math.sin(t * 13.6) * 62 * st.jalan * (s === 'L' ? 1 : -1); b[0] += q; b[1] -= Math.abs(q) * .3; }
      }
      if (a) { b[0] = lerp(a[0], b[0], st.mPose); b[1] = lerp(a[1], b[1], st.mPose); }
      return b;
    };
    const gambarLengan = (s, h) => { const sb = [s === 'L' ? -80 : 80, -394 + napas * (hidup ? -3 : 2)]; const uj = lengan(g, sb, h, s, { hidup, kain: c.baju === 'jaket' || c.baju === 'hoodie' ? gelap(W.warna, .06) : W.warna, kulit, pendek: pj, jari: s === 'R' && P.jari && st.mPose > .5, silang: P.silang, atas: s === 'R' && P.atas && st.mPose > .5, telapak: P.telapak && st.mPose > .5, manset: c.baju === 'jaket' || c.baju === 'gamis' ? W.warna2 : null }); const bawa = P.bawa ? (st.mPose > .5 ? P.bawa : 'tanpa') : P.atas || P.jempol || P.telapak || P.jidat ? 'tanpa' : st.benda; if (s === 'R' && P.sorot && st.mPose > .5 && st.sinar !== false) { g.save(); const bx = uj[0] + 42, by = uj[1] - 66, gr = g.createLinearGradient(bx, by, bx + 460, by); gr.addColorStop(0, 'rgba(255,246,185,.38)'); gr.addColorStop(.55, 'rgba(255,244,180,.14)'); gr.addColorStop(1, 'rgba(255,244,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(bx, by - 22); g.lineTo(bx + 460, by - 135); g.lineTo(bx + 460, by + 125); g.lineTo(bx, by + 22); g.closePath(); g.fill(); g.restore(); } if (s === 'R' && P.jempol && st.mPose > .5) { garis(g, [[uj[0] - 8, uj[1]], [uj[0] - 12, uj[1] - 48]], 31); garis(g, [[uj[0] - 8, uj[1]], [uj[0] - 12, uj[1] - 48]], 14, kulit); lingkar(g, uj[0], uj[1], 25); g.fillStyle = kulit; g.fill(); for (const q of [-9, 3, 15]) garis(g, [[uj[0] - 2, uj[1] + q - 2], [uj[0] + 20, uj[1] + q - 2]], 5, gelap(kulit, .4)); } if (s === 'R' && bawa !== 'tanpa' && !['lipat', 'tutup', 'mohon', 'garuk', 'bisik', 'usap', 'mikir'].includes(st.pose)) { S.gambarBenda(g, bawa, uj[0], uj[1] + (bawa === 'belanja' ? 0 : 6), t, balik); lingkar(g, uj[0] + 8, uj[1] + 2, 19, 23); isi(g, kulit, 7); } };
    const hL = tg('L'), hR = tg('R'); if (st.pose === 'pegang' && ['robot', 'tablet', 'mik', 'lup', 'chip'].includes(st.benda)) { hR[0] += 48 * st.mPose; hR[1] += 50 * st.mPose; } const depanL = hL[1] < -430, depanR = hR[1] < -415;
    if (st.pose === 'tarik' && st.mPose > .4 && st.benda === 'tanpa') { garis(g, [[hR[0], -1200], [hR[0] + Math.sin(t * 7.5) * 7, -210]], 14, '#c7a474'); }
    if (!depanL) gambarLengan('L', hL); if (!depanR) gambarLengan('R', hR);
    // kepala
    kepala(() => {
      const fx = lihat * (hidup ? rx * .31 : 40);
      if (c.rambut !== 'hijab') for (const s of [-1, 1]) { if (hidup && s * lihat > .5 && !st.belakang) continue; const ex = s * rx * .98 - lihat * (hidup ? s * lihat < 0 ? -34 : 6 : 12); lingkar(g, ex, 22, 32, 38); isi(g, kulit); g.beginPath(); g.arc(ex + s * 4, 24, 14, s > 0 ? -PI * .5 : PI * .5, s > 0 ? PI * .5 : PI * 1.5); g.strokeStyle = gelap(kulit, .4); g.lineWidth = 6; g.stroke(); if (c.aks.includes('anting')) { lingkar(g, ex + s * 4, 68, 11); isi(g, '#ffd84d', 6); } }
      g.beginPath(); busur(g, rx, ry, n, 0, PI * 2, true); g.closePath(); isi(g, kulit);
      if (st.belakang) { belakangKepala(g, W, H, ayun, kulit); return; }
      g.save(); g.clip();
      g.globalAlpha = st.cahaya === 'padam' ? .28 : st.cahaya === 'malam' ? .18 : .1; g.fillStyle = '#2b1b3d'; g.beginPath(); g.rect(-300, -300, 600, 600); g.ellipse(-26, -22, rx * 1.02, ry * 1.0, 0, 0, PI * 2, true); g.fill(); g.globalAlpha = 1;
      if (st.cahaya) {
        g.beginPath(); busur(g, rx * .96, ry * .96, n, PI * 1.05, PI * 1.62, true);
        g.strokeStyle = st.cahaya === 'kilat' ? 'rgba(235,246,255,.68)' : st.cahaya === 'padam' ? 'rgba(130,155,210,.22)' : 'rgba(175,212,255,.32)';
        g.lineWidth = st.cahaya === 'kilat' ? 14 : 10; g.stroke();
      }
      const pipi = clamp(v.blush, 0, 2.4); g.globalAlpha = clamp(.2 + pipi * .2, 0, .75); g.fillStyle = '#f0646c'; for (const s of [-1, 1]) { lingkar(g, s * rx * .62 + fx * .9, 62, 32 + pipi * 3, 21 + pipi * 2); g.fill(); } g.globalAlpha = 1;
      if (c.aks.includes('jenggot')) { g.beginPath(); g.moveTo(-rx, 40); g.quadraticCurveTo(-rx * .55, 66, -46 + fx, 74); g.quadraticCurveTo(fx, 56, 46 + fx, 74); g.quadraticCurveTo(rx * .55, 66, rx, 40); g.lineTo(rx, ry * 1.2); g.lineTo(-rx, ry * 1.2); g.closePath(); isi(g, c.warnaRambut, 7); }
      g.restore();
      const kd = (() => { const u = t * .31 + ph * .37, i = Math.floor(u), f = (u - i) / .31, s = S.acak(i + ph) * 2 + .3, d = Math.abs(f - s); return (hidup ? halus(d / (f < s ? .075 : .135)) : d < .09 ? d / .09 : 1) * sadar; })();
      const px = clamp(lihat * 1.05 - (hidup ? .33 * st.dengar + .24 * (st.angguk - st.aksen) : 0), -1, 1), ex = 64, ey = -4;
      if (v.bag > .05) for (const s of [-1, 1]) { g.globalAlpha = v.bag * .5; g.beginPath(); g.arc(s * ex + fx, ey + 14, 38, PI * .2, PI * .8); g.strokeStyle = gelap(kulit, .5); g.lineWidth = 11; g.stroke(); g.globalAlpha = 1; }
      for (const s of [-1, 1]) mata(g, s * ex + fx, ey, 1 - Math.max(0, s * lihat) * (hidup ? .24 : .16), v, kd, px, kulit, s, c.aks.includes('lentik'));
      for (const s of [-1, 1]) { const bx = s * (ex + 2) + fx * 1.05, by = ey - 62 - v.by, d = v.bt * 34; g.beginPath(); g.moveTo(bx - s * 30, by - d); g.quadraticCurveTo(bx, by - 11 - d * .1, bx + s * 32, by + d * .72); g.strokeStyle = c.rambut === 'hijab' || c.rambut === 'botak' ? INK : gelap(c.warnaRambut, .25); g.lineWidth = c.aks.includes('lentik') ? 11 : 15; g.stroke(); }
      if (c.aks.includes('kacamata')) { for (const s of [-1, 1]) { kotak(g, s * ex + fx * 1.04 - 49, ey - 45, 98, 90, 34); g.fillStyle = 'rgba(200,235,255,.16)'; g.fill(); g.strokeStyle = '#3b2f4f'; g.lineWidth = 9; g.stroke(); } garis(g, [[-16 + fx * 1.04, ey - 6], [16 + fx * 1.04, ey - 6]], 9, '#3b2f4f'); }
      g.beginPath(); g.moveTo(fx * 1.25 - 4, 26); g.quadraticCurveTo(fx * 1.25 + (lihat < 0 ? -24 : 24), 50, fx * 1.25 - 5, 54); g.strokeStyle = gelap(kulit, .5); g.lineWidth = 8; g.stroke();
      const my = 98 * (ry / 180), bk = lerp(v.mo, Math.max(m[0], .02), bicara);
      mulutG(g, fx * 1.12, my, v, bk, m[1], bicara > .4, st.emosi, t);
      if (c.aks.includes('kumis')) { g.save(); g.translate(fx * 1.16, 70); g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(24, -24, 56, -6, 66, 14); g.bezierCurveTo(40, 20, 14, 18, 0, 8); g.bezierCurveTo(-14, 18, -40, 20, -66, 14); g.bezierCurveTo(-56, -6, -24, -24, 0, -9); g.closePath(); isi(g, c.warnaRambut, 6); g.restore(); }
      rambutDepan(g, W, H, hidup ? fx * 1.25 : fx);
      if (v.tear >= .6) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const u = (t * .85 + q * .5 + (s > 0 ? .23 : 0)) % 1, ty = 34 + u * 118; g.globalAlpha = v.tear * (u > .85 ? (1 - u) / .15 : 1); g.save(); g.translate(s * (ex + 8) + fx + s * u * 10, ty); g.beginPath(); g.moveTo(0, -24); g.bezierCurveTo(16, 0, 14, 18, 0, 18); g.bezierCurveTo(-14, 18, -16, 0, 0, -24); isi(g, '#8fdcf5', 6); g.restore(); g.globalAlpha = 1; }
      else if (v.tear > .05) for (const s of [-1, 1]) { g.globalAlpha = clamp(v.tear * 2.2, 0, .75); g.beginPath(); g.arc(s * ex + fx, ey + 15, 29, PI * .15, PI * .85); g.strokeStyle = '#a8e4f7'; g.lineWidth = 7; g.stroke(); g.globalAlpha = 1; }
      if (v.sweat > .05) { const u = (t * .6) % 1; g.globalAlpha = v.sweat * (1 - u * u); g.save(); g.translate(rx * .84, -ry * .5 + u * 54); g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(20, 0, 18, 20, 0, 20); g.bezierCurveTo(-18, 20, -20, 0, 0, -30); isi(g, '#bfeaf7', 7); g.restore(); g.globalAlpha = 1; }
      // tanda di samping kepala, muncul sebentar saat emosi berganti
      const u = st.sejakEmosi, tanda = { kaget: '!', bingung: '?', marah: '#' }[st.emosi];
      if (tanda && u >= 0 && u < 1.25) { const z = S.pantul(u / .22) * (u > 1.05 ? (1.25 - u) / .2 : 1); g.save(); if (st.tandaAtas) g.translate(rx * .1, -ry * (c.rambut === 'konde' ? 2 : 1.82)); else g.translate(rx * 1.02, -ry * 1.12); g.scale(z * balik, z); g.rotate(.14 * balik); if (tanda === '#') { g.strokeStyle = INK; for (const [w, cc] of [[27, INK], [12, '#ff5a4e']]) for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); g.beginPath(); g.moveTo(12, 40); g.quadraticCurveTo(12, 12, 40, 12); g.lineWidth = w; g.strokeStyle = cc; g.stroke(); g.restore(); } } else { g.font = '900 128px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(tanda, 0, 0); g.fillStyle = tanda === '!' ? '#ffd84d' : '#8fe3ff'; g.fillText(tanda, 0, 0); } g.restore(); }
    });
    if (depanL) gambarLengan('L', hL); if (depanR) gambarLengan('R', hR);
    g.restore();
  };
  S.tinggiKepala = c => { const H = BENTUK[c.kepala] || BENTUK.bulat; return 430 + H[1] - 14; };
  S.HURUF = '"Baloo 2", "Nunito", "Arial Rounded MT Bold", Arial, sans-serif';
})(typeof globalThis !== 'undefined' ? globalThis : window);
