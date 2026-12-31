// dimotion: latar belakang. Bingkai lebar = 1080x1920; latar digambar lebih luas agar kamera bebas bergerak.
(function (root) {
  const S = root.dimotion, { isi, lingkar, garis, kotak } = S.alat, INK = S.INK, gelap = S.gelap, terang = S.terang, L = 1290;
  const X0 = -1300, X1 = 2380, LB = X1 - X0;
  const G = 8; // tebal garis latar, sedikit lebih tipis dari tokoh
  const dinding = (g, w) => { g.fillStyle = w; g.fillRect(X0, -1200, LB, L + 1200); };
  const lantai = (g, w, opsi) => {
    g.fillStyle = w; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G);
    if (opsi === 'ubin') { const c = gelap(w, .16); for (const y of [90, 220, 400, 640]) garis(g, [[X0, L + y], [X1, L + y]], 5, c); for (let i = -9; i < 18; i++) garis(g, [[540 + (i - 4) * 190, L + 4], [540 + (i - 4) * 330, L + 1300]], 5, c); }
    if (opsi === 'kayu') { const c = gelap(w, .16); for (const y of [60, 140, 250, 400, 600]) garis(g, [[X0, L + y], [X1, L + y]], 5, c); for (let i = 0; i < 26; i++) { const r = i % 5, y = [0, 60, 140, 250, 400][r], h = [60, 80, 110, 150, 200][r], x = X0 + i * 142 + r * 60; garis(g, [[x, L + y], [x, L + y + h]], 5, c); } }
  };
  const papanBawah = (g, w) => { g.beginPath(); g.rect(X0, L - 34, LB, 34); isi(g, w, G); };
  const awan = (g, x, y, s, w) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = w; g.beginPath(); g.ellipse(0, 0, 90, 34, 0, 0, 7); g.ellipse(-50, -14, 44, 36, 0, 0, 7); g.ellipse(24, -30, 58, 48, 0, 0, 7); g.fill(); g.restore(); };
  const langit = (g, waktu, t, kini) => {
    const w = { siang: ['#8fd3f0', '#d8f1f7'], sore: ['#f7a072', '#ffe0a8'], malam: ['#28305e', '#5a5c96'] }[waktu], d = g.createLinearGradient(0, -300, 0, 1100);
    d.addColorStop(0, w[0]); d.addColorStop(1, w[1]); g.fillStyle = d; g.fillRect(X0, -1200, LB, L + 1200);
    if (waktu === 'malam') { for (let i = 0; i < 46; i++) { g.globalAlpha = .45 + .45 * Math.sin(t * 2 + i * 1.7); lingkar(g, X0 + S.acak(i) * LB, -700 + S.acak(i + 60) * 1250, 3 + S.acak(i + 9) * 4); g.fillStyle = '#fff6d6'; g.fill(); } g.globalAlpha = 1; lingkar(g, 840, 120, 74); isi(g, '#fff1b8', G); }
    else { if (waktu === 'sore') { lingkar(g, 800, 560, 120); g.fillStyle = '#ffef9f'; g.fill(); } const c = waktu === 'sore' ? 'rgba(255,240,214,.8)' : '#ffffff'; for (const [x, y, s] of [[90, 210, 1.2], [760, 90, 1.5], [1500, 300, 1.3], [-700, 80, 1.4]]) awan(g, x + (t * 9) % 400 - 100, y, s, c); }
  };
  const pot = (g, x, y, s, w) => { g.save(); g.translate(x, y); g.scale(s, s); for (const [a, l] of [[-1.0, 110], [-.5, 150], [0, 175], [.5, 150], [1.0, 110]]) { g.save(); g.translate(0, -70); g.rotate(a); g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-34, -l * .6, 0, -l); g.quadraticCurveTo(34, -l * .6, 6, 0); g.closePath(); isi(g, a % 1 ? '#5fae74' : '#4c9a68', G); g.restore(); } g.beginPath(); g.moveTo(-52, -78); g.lineTo(52, -78); g.lineTo(40, 0); g.lineTo(-40, 0); g.closePath(); isi(g, w || '#e8875a', G); g.restore(); };
  const jendela = (g, x, y, w, h, waktu, t, o) => {
    o = o || {}; g.save(); kotak(g, x, y, w, h, 10); g.save(); g.clip(); const c = { siang: ['#a5ddf2', '#e2f5f8'], sore: ['#f79d6b', '#ffe3a3'], malam: ['#222a55', '#4d5391'] }[waktu], d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, c[0]); d.addColorStop(1, c[1]); g.fillStyle = d; g.fillRect(x, y, w, h);
    if (waktu === 'malam') { lingkar(g, x + w * .7, y + h * .26, 26); g.fillStyle = '#fff1b8'; g.fill(); } else awan(g, x + w * .4 + Math.sin(t * .2) * 30, y + h * .3, .6, 'rgba(255,255,255,.85)');
    if (o.kota) for (let i = 0; i < 6; i++) { const bw = w / 5, bh = h * (.28 + S.acak(i + 3) * .34); g.fillStyle = waktu === 'malam' ? '#343a6b' : gelap(c[0], .3); g.fillRect(x + i * bw - 10, y + h - bh, bw * .84, bh); g.fillStyle = waktu === 'malam' ? '#ffd84d' : terang(c[0], .4); for (let r = 0; r < 4; r++) g.fillRect(x + i * bw + 4 + (r % 2) * 24, y + h - bh + 18 + (r >> 1) * 34, 12, 16); }
    g.restore(); kotak(g, x, y, w, h, 10); isi(g, null, G + 3); garis(g, [[x + w / 2, y], [x + w / 2, y + h]], G); if (!o.kota) garis(g, [[x, y + h * .5], [x + w, y + h * .5]], G);
    if (o.tirai) for (const s of [0, 1]) { const q = Math.sin(t * .9 + s) * 7, a = s ? x + w + 36 : x - 36, b = s ? x + w * .72 + q : x + w * .28 + q; g.beginPath(); g.moveTo(a, y - 26); g.lineTo(s ? x + w * .62 : x + w * .38, y - 26); g.quadraticCurveTo(b, y + h * .5, s ? x + w * .86 : x + w * .14, y + h + 40); g.lineTo(a, y + h + 40); g.closePath(); isi(g, o.tirai, G); }
    if (o.tirai) garis(g, [[x - 60, y - 30], [x + w + 60, y - 30]], 16); g.restore();
  };
  const pigura = (g, x, y, w, h, c, isian) => { kotak(g, x, y, w, h, 6); isi(g, c, G); g.save(); g.beginPath(); g.rect(x + 18, y + 18, w - 36, h - 36); g.fillStyle = '#fff6e9'; g.fill(); g.clip(); isian && isian(x + w / 2, y + h / 2); g.restore(); g.beginPath(); g.rect(x + 18, y + 18, w - 36, h - 36); isi(g, null, 6); };
  const jam = (g, x, y, r, t) => { lingkar(g, x, y, r); isi(g, '#fffaf0', G + 2); for (const [k, l, w] of [[t / 40, .5, 9], [t / 6, .72, 7]]) garis(g, [[x, y], [x + Math.sin(k + 1) * r * l, y - Math.cos(k + 1) * r * l]], w); lingkar(g, x, y, 7); g.fillStyle = '#e5533d'; g.fill(); };
  const pintu = (g, x, w, h, c) => { kotak(g, x, L - h, w, h, 8); isi(g, c, G + 2); for (const y of [.12, .54]) { kotak(g, x + w * .16, L - h * (1 - y), w * .68, h * .32, 6); isi(g, gelap(c, .13), 6); } lingkar(g, x + w * .86, L - h * .47, 11); isi(g, '#ffd84d', 6); };
  const meja = (g, x, w, h, c) => { for (const k of [x + 26, x + w - 46]) { g.beginPath(); g.rect(k, L + 60 - h + 20, 20, h - 10); isi(g, gelap(c, .25), G); } kotak(g, x, L + 60 - h, w, 34, 8); isi(g, c, G); return L + 60 - h; };
  const layar = (g, x, y, w, h, t, nyala) => { g.beginPath(); g.moveTo(x + w * .4, y + h); g.lineTo(x + w * .6, y + h); g.lineTo(x + w * .66, y + h + 40); g.lineTo(x + w * .34, y + h + 40); g.closePath(); isi(g, '#5b5570', G); kotak(g, x, y, w, h, 12); isi(g, '#3a3346', G); g.fillStyle = nyala || '#bfe9ff'; g.fillRect(x + 14, y + 14, w - 28, h - 28); g.save(); g.beginPath(); g.rect(x + 14, y + 14, w - 28, h - 28); g.clip(); for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff8fa3', '#2a9d8f', '#6d597a'][i % 3]; const l = (.25 + S.acak(i) * .5) * (w - 50); g.fillRect(x + 26, y + 30 + i * 24 - (t * 6) % 24, l, 9); } g.restore(); };

  const GAMBAR = {
    kampung(g, w, t) {
      langit(g, w, t);
      // pohon jauh
      for (let i = 0; i < 11; i++) { const x = X0 + 120 + i * 350, h = 190 + S.acak(i) * 90; lingkar(g, x, 760 - h * .3, 150 + S.acak(i + 4) * 50, h); g.fillStyle = w === 'malam' ? '#3b4a6b' : w === 'sore' ? '#b98a5d' : '#93c9a0'; g.fill(); }
      const rumah = (x, lebar, c, atap, pint) => {
        g.beginPath(); g.rect(x, 690, lebar, L - 690); isi(g, c, G); g.fillStyle = gelap(c, .1); g.fillRect(x + 4, 1150, lebar - 8, L - 1154); garis(g, [[x, 1150], [x + lebar, 1150]], 6);
        g.beginPath(); g.moveTo(x - 46, 700); g.lineTo(x + 54, 500); g.lineTo(x + lebar - 54, 500); g.lineTo(x + lebar + 46, 700); g.closePath(); isi(g, atap, G); g.save(); g.clip(); for (let r = 0; r < 4; r++) for (let q = 0; q < lebar / 44 + 3; q++) { g.beginPath(); g.arc(x - 40 + q * 44 + (r % 2) * 22, 520 + r * 50, 22, 0, Math.PI); g.strokeStyle = gelap(atap, .28); g.lineWidth = 6; g.stroke(); } g.restore();
        pintu(g, x + lebar * pint, 170, 420, gelap(atap, .1)); const jx = pint > .4 ? x + lebar * .1 : x + lebar * .58; const nyala = w === 'malam'; kotak(g, jx, 850, 190, 200, 8); isi(g, nyala ? '#ffd98a' : '#b8e3ef', G + 2); garis(g, [[jx + 95, 850], [jx + 95, 1050]], G); kotak(g, jx - 16, 1050, 222, 26, 6); isi(g, '#fff6e9', G); pot(g, jx + 40, 1052, .42, '#ff8fa3'); pot(g, jx + 150, 1052, .4, '#ffd84d');
      };
      rumah(-1180, 600, '#f7c6c7', '#6d597a', .6); rumah(-480, 640, '#ffe2b3', '#d1603d', .12); rumah(250, 640, '#bfe3d6', '#3d6c86', .58); rumah(980, 620, '#ffd0b8', '#a8475a', .14); rumah(1690, 640, '#d9d2f0', '#d1603d', .6);
      // bendera kecil di antara rumah
      g.beginPath(); for (let i = 0; i <= 40; i++) { const x = X0 + i * LB / 40; g.lineTo(x, 640 + Math.sin(i * Math.PI / 5) * 34); } g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
      for (let i = 0; i < 40; i++) { const x = X0 + (i + .5) * LB / 40, y = 640 + Math.sin((i + .5) * Math.PI / 5) * 34; g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x + 24, y); g.lineTo(x + Math.sin(t * 2 + i) * 7, y + 52); g.closePath(); isi(g, ['#ff5a4e', '#ffd84d', '#fffaf0', '#2a9d8f'][i % 4], 6); }
      g.fillStyle = '#cfc4bd'; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G); g.fillStyle = '#8d8794'; g.fillRect(X0, L + 300, LB, 1500); g.beginPath(); g.rect(X0, L + 268, LB, 36); isi(g, '#f3ece2', G); for (let i = 0; i < 24; i++) garis(g, [[X0 + i * 160, L + 268], [X0 + i * 160, L + 304]], 6); for (let i = 0; i < 10; i++) { g.fillStyle = '#e9e2ea'; g.fillRect(X0 + i * 380, L + 520, 200, 26); }
      pot(g, 212, L + 10, 1); pot(g, 900, L + 10, .9, '#6d9dc5');
    },
    ruangtamu(g, w, t) {
      dinding(g, '#f6d7b8'); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,0)'; g.fillRect(X0 + i * 92, -1200, 92, L + 1200); }
      g.beginPath(); g.rect(X0, 1030, LB, L - 1030); isi(g, '#e9b48f', G); for (let i = 0; i < 24; i++) { kotak(g, X0 + 20 + i * 160, 1066, 124, 160, 8); isi(g, null, 6); }
      lantai(g, '#c98563', 'kayu'); papanBawah(g, '#fff3e2');
      jendela(g, 60, 330, 330, 400, w, t, { tirai: '#5aa7a0' });
      pigura(g, 560, 360, 190, 230, '#8c5a3c', (x, y) => { g.fillStyle = '#ffd9a0'; g.fillRect(x - 90, y - 120, 200, 240); g.beginPath(); g.moveTo(x - 100, y + 90); g.lineTo(x - 20, y - 20); g.lineTo(x + 30, y + 40); g.lineTo(x + 60, y); g.lineTo(x + 110, y + 90); g.closePath(); isi(g, '#5fae74', 6); }); pigura(g, 800, 430, 150, 150, '#355070', (x, y) => { lingkar(g, x, y + 6, 34); isi(g, '#ff8fa3', 6); });
      jam(g, 1090, 420, 66, t); jendela(g, 1420, 330, 330, 400, w, t, { tirai: '#5aa7a0' }); pigura(g, -420, 380, 260, 200, '#8c5a3c', (x, y) => { lingkar(g, x - 30, y, 36); isi(g, '#ffd84d', 6); });
      // sofa
      kotak(g, 250, 930, 580, 260, 50); isi(g, '#d1603d', G); kotak(g, 200, 1040, 110, 270, 40); isi(g, '#e07a52', G); kotak(g, 770, 1040, 110, 270, 40); isi(g, '#e07a52', G); kotak(g, 300, 1120, 240, 110, 26); isi(g, '#f0946a', G); kotak(g, 540, 1120, 240, 110, 26); isi(g, '#f0946a', G); kotak(g, 300, 1210, 480, 100, 14); isi(g, '#d1603d', G);
      g.save(); g.translate(360, 1090); g.rotate(-.2); kotak(g, -56, -56, 112, 112, 20); isi(g, '#ffd84d', G); g.restore();
      pot(g, 1000, L + 20, 1.35, '#3d6c86'); pot(g, -40, L + 20, 1.2, '#fff3e2'); lingkar(g, 540, L + 200, 640, 92); isi(g, '#f3e3cf', G); lingkar(g, 540, L + 200, 560, 72); isi(g, null, 6);
    },
    dapur(g, w, t) {
      dinding(g, '#ffe6b8'); g.fillStyle = '#cfe8df'; g.fillRect(X0, 760, LB, 300); for (let i = 0; i < 38; i++) garis(g, [[X0 + i * 100, 760], [X0 + i * 100, 1060]], 5, '#a9cfc3'); for (const y of [860, 960]) garis(g, [[X0, y], [X1, y]], 5, '#a9cfc3'); garis(g, [[X0, 760], [X1, 760]], G);
      lantai(g, '#d9825b', 'ubin'); jendela(g, 400, 330, 300, 320, w, t, { tirai: '#ff9f8a' });
      kotak(g, -80, 300, 380, 300, 10); isi(g, '#5a8f8a', G); garis(g, [[110, 300], [110, 600]], G); for (const x of [84, 136]) { lingkar(g, x, 450, 11); isi(g, '#ffd84d', 6); }
      garis(g, [[760, 380], [1160, 380]], 14); [[800, '#e5533d'], [910, '#5b5570'], [1020, '#f2a541']].forEach(([x, c], i) => { garis(g, [[x, 380], [x, 430]], G); lingkar(g, x, 480, 50 - i * 4); isi(g, c, G); lingkar(g, x, 480, 32 - i * 4); isi(g, gelap(c, .15), 6); });
      g.beginPath(); g.rect(X0, 1060, 2060, L - 1060 + 10); isi(g, '#a9674a', G); for (let i = 0; i < 9; i++) { kotak(g, X0 + 30 + i * 230, 1110, 190, 150, 8); isi(g, '#bd7a59', 6); lingkar(g, X0 + 125 + i * 230, 1140, 10); isi(g, '#ffd84d', 6); } kotak(g, X0, 1036, 2090, 38, 8); isi(g, '#fff3e2', G);
      // kompor dan ceret
      kotak(g, 420, 1006, 230, 34, 8); isi(g, '#4a4458', G); for (const x of [470, 600]) { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(x - 26 + i * 9, 1006 - (i % 2 ? 22 + Math.sin(t * 14 + i + x) * 6 : 4)); g.strokeStyle = '#5ab4e8'; g.lineWidth = 7; g.stroke(); }
      g.beginPath(); g.moveTo(530, 984); g.quadraticCurveTo(536, 890, 600, 890); g.quadraticCurveTo(664, 890, 670, 984); g.closePath(); isi(g, '#e8ecf4', G); g.beginPath(); g.moveTo(664, 940); g.lineTo(712, 906); isi(g, null, 18); garis(g, [[664, 940], [712, 906]], 6, '#e8ecf4'); g.beginPath(); g.arc(600, 886, 40, Math.PI, 0); isi(g, null, G); g.globalAlpha = .6; for (let k = 0; k < 3; k++) { const u = (t * .5 + k / 3) % 1; lingkar(g, 726 + Math.sin(u * 7) * 12, 890 - u * 140, 12 + u * 22); g.globalAlpha = .55 * (1 - u); g.fillStyle = '#ffffff'; g.fill(); } g.globalAlpha = 1;
      for (const [x, c] of [[60, '#ff5a4e'], [140, '#5fae74'], [220, '#ffd84d']]) { kotak(g, x, 950, 60, 88, 10); isi(g, '#f7fbff', G); g.fillStyle = c; g.fillRect(x + 6, 985, 48, 46); kotak(g, x - 4, 934, 68, 22, 6); isi(g, '#8c5a3c', 6); }
      kotak(g, 830, 560, 330, 730, 26); isi(g, '#e8f1f5', G + 1); garis(g, [[830, 800], [1160, 800]], G); garis(g, [[868, 690], [868, 760]], 14); garis(g, [[868, 850], [868, 980]], 14); for (const [x, y, c] of [[980, 640, '#ff8fa3'], [1060, 700, '#ffd84d'], [990, 900, '#8fe3ff']]) { g.beginPath(); g.rect(x, y, 48, 48); isi(g, c, 6); }
    },
    kantor(g, w, t) {
      dinding(g, '#dfe5f2'); g.fillStyle = '#c9d2e6'; g.fillRect(X0, 1080, LB, L - 1080); garis(g, [[X0, 1080], [X1, 1080]], 6); lantai(g, '#9fa9c4', 'ubin'); papanBawah(g, '#fffaf5');
      jendela(g, -60, 300, 500, 430, w, t, { kota: 1 }); jendela(g, -900, 300, 500, 430, w, t, { kota: 1 }); jam(g, 560, 380, 66, t);
      // papan grafik
      kotak(g, 700, 330, 420, 320, 10); isi(g, '#fffdf8', G + 2); const N = [40, 70, 58, 110, 150, 190]; N.forEach((h, i) => { g.beginPath(); g.rect(744 + i * 56, 610 - h, 36, h); isi(g, ['#ff8fa3', '#ffd84d', '#2a9d8f'][i % 3], 6); }); g.beginPath(); N.forEach((h, i) => g.lineTo(762 + i * 56, 588 - h)); g.strokeStyle = '#e5533d'; g.lineWidth = 9; g.stroke();
      // rak
      kotak(g, 1250, 420, 330, 870, 8); isi(g, '#c08a5f', G); for (let r = 0; r < 4; r++) { g.beginPath(); g.rect(1274, 446 + r * 210, 282, 176); isi(g, '#7e553a', 6); for (let i = 0; i < 6; i++) { const h = 100 + S.acak(r * 7 + i) * 56; g.beginPath(); g.rect(1286 + i * 42, 622 + r * 210 - h, 34, h); isi(g, ['#ff8fa3', '#ffd84d', '#2a9d8f', '#8fe3ff', '#6d597a'][(i + r) % 5], 6); } }
      const y = meja(g, 300, 480, 300, '#d9a066'); layar(g, 420, y - 210, 230, 160, t); kotak(g, 330, y - 62, 50, 62, 8); isi(g, '#ff8fa3', G); g.beginPath(); g.rect(686, y - 30, 70, 30); isi(g, '#fff6e9', 6); g.beginPath(); g.rect(692, y - 54, 60, 24); isi(g, '#2a9d8f', 6);
      g.save(); g.translate(610, y - 226); g.rotate(-.08); g.beginPath(); g.rect(-22, -22, 48, 48); isi(g, '#ffd84d', 6); garis(g, [[-10, -4], [14, -6]], 5); garis(g, [[-10, 8], [8, 7]], 5); g.restore();
      pot(g, 1010, L + 20, 1.3, '#fffaf0'); pot(g, 60, L + 20, 1.1, '#e07a52');
    },
    warung(g, w, t) {
      langit(g, w, t); g.fillStyle = w === 'malam' ? '#49557a' : '#a8d3a4'; for (let i = 0; i < 9; i++) { lingkar(g, X0 + 200 + i * 430, 900, 260, 260 + S.acak(i) * 90); g.fill(); }
      g.beginPath(); g.rect(-160, 420, 1400, L - 420); isi(g, '#7fb8ad', G); for (let i = 1; i < 11; i++) garis(g, [[-160 + i * 127, 420], [-160 + i * 127, L]], 5, '#649c92');
      g.beginPath(); g.rect(20, 560, 1040, 500); isi(g, '#4a3b3f', G + 2); const nyala = g.createRadialGradient(540, 640, 20, 540, 700, 620); nyala.addColorStop(0, 'rgba(255,214,130,.8)'); nyala.addColorStop(1, 'rgba(255,190,90,.12)'); g.fillStyle = nyala; g.fillRect(24, 564, 1032, 492);
      for (let r = 0; r < 2; r++) { g.beginPath(); g.rect(40, 760 + r * 170, 1000, 20); isi(g, '#a9674a', 6); for (let i = 0; i < 12; i++) { const h = 66 + S.acak(i + r * 20) * 50, c = ['#ff5a4e', '#ffd84d', '#8fe3ff', '#5fae74', '#ff9f68', '#f6b3ff'][(i * 5 + r) % 6]; if (i % 3) { kotak(g, 56 + i * 82, 760 + r * 170 - h, 58, h, 6); isi(g, c, 6); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(66 + i * 82, 760 + r * 170 - h * .66, 38, 16); } else { kotak(g, 62 + i * 82, 760 + r * 170 - h, 40, h, 14); isi(g, c, 6); } } }
      for (let i = 0; i < 9; i++) { const x = 70 + i * 118, q = Math.sin(t * 1.6 + i) * 4; garis(g, [[x, 560], [x + q, 584]], 5); for (let k = 0; k < 3; k++) { g.beginPath(); g.rect(x - 24 + q, 584 + k * 32, 48, 30); isi(g, ['#ff8fa3', '#5fae74', '#ffd84d'][(i + k) % 3], 5); } }
      g.beginPath(); g.rect(-40, 1030, 1160, L - 1030 + 14); isi(g, '#d9825b', G); g.beginPath(); g.rect(-70, 1006, 1220, 40); isi(g, '#f2d0a4', G); for (const [x, c] of [[70, '#e5533d'], [170, '#ffd84d'], [900, '#5fae74'], [1000, '#ff9f68']]) { kotak(g, x, 910, 78, 96, 14); isi(g, '#f7fbff', G); g.fillStyle = c; g.fillRect(x + 7, 946, 64, 53); kotak(g, x - 4, 892, 86, 24, 8); isi(g, '#e5533d', 6); }
      for (let i = 0; i < 12; i++) { const x = -230 + i * 128; g.beginPath(); g.moveTo(x + 36, 330); g.lineTo(x + 164, 330); g.lineTo(x + 128, 470); g.arc(x + 64, 470, 64, 0, Math.PI); g.closePath(); isi(g, i % 2 ? '#fffaf0' : '#e5533d', G); }
      kotak(g, 270, 210, 540, 130, 16); isi(g, '#ffd84d', G + 2); g.font = '800 92px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('WARUNG', 540, 282);
      g.fillStyle = '#cbb7a4'; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G); for (let i = 0; i < 30; i++) { lingkar(g, X0 + S.acak(i) * LB, L + 60 + S.acak(i + 40) * 560, 12 + S.acak(i) * 12, 6); g.fillStyle = '#b39c88'; g.fill(); } pot(g, 1230, L + 20, 1.2); pot(g, -190, L + 20, 1.2, '#6d9dc5');
    },
    kamar(g, w, t) {
      dinding(g, '#c9d6ee'); for (let i = 0; i < 26; i++) for (let r = 0; r < 12; r++) { lingkar(g, X0 + i * 150 + (r % 2) * 75, -500 + r * 150, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); }
      lantai(g, '#b98563', 'kayu'); papanBawah(g, '#fffaf5'); jendela(g, 610, 310, 340, 380, w, t, { tirai: '#6d597a' });
      g.save(); g.translate(270, 470); g.rotate(-.03); g.beginPath(); g.rect(-120, -150, 240, 310); isi(g, '#ff8fa3', G); lingkar(g, 0, -20, 74); isi(g, '#ffd84d', 6); g.beginPath(); g.moveTo(-28, -60); g.lineTo(52, -20); g.lineTo(-28, 24); g.closePath(); isi(g, '#fffaf0', 6); garis(g, [[-70, 96], [70, 96]], 12); garis(g, [[-44, 126], [44, 126]], 9); g.restore();
      // tempat tidur
      kotak(g, -330, 830, 60, 460, 16); isi(g, '#8c5a3c', G); kotak(g, -300, 1060, 720, 180, 26); isi(g, '#fffaf0', G); g.beginPath(); g.moveTo(-90, 1040); g.quadraticCurveTo(160, 1000, 430, 1044); g.lineTo(430, 1250); g.lineTo(-90, 1250); g.closePath(); isi(g, '#2a9d8f', G); for (let i = 0; i < 4; i++) garis(g, [[-10 + i * 120, 1036], [-10 + i * 120, 1246]], 14, '#238577'); kotak(g, -270, 990, 180, 100, 40); isi(g, '#ffd9a0', G); g.beginPath(); g.rect(-310, 1240, 750, 40); isi(g, '#8c5a3c', G);
      const y = meja(g, 640, 420, 270, '#d9a066'); layar(g, 720, y - 190, 210, 150, t, w === 'malam' ? '#d9f4ff' : 0); garis(g, [[1010, y], [1010, y - 110], [960, y - 160]], 12); g.save(); g.translate(956, y - 164); g.rotate(-.7); g.beginPath(); g.moveTo(-22, -20); g.lineTo(22, -20); g.lineTo(48, 34); g.lineTo(-48, 34); g.closePath(); isi(g, '#ff5a4e', G); g.restore();
      kotak(g, 1240, 420, 400, 870, 10); isi(g, '#c08a5f', G); garis(g, [[1440, 420], [1440, 1290]], G); for (const x of [1412, 1468]) { lingkar(g, x, 860, 11); isi(g, '#ffd84d', 6); }
      lingkar(g, 540, L + 200, 560, 84); isi(g, '#f6b3a6', G);
    },
    kelas(g, w, t) {
      dinding(g, '#fbeec1'); g.fillStyle = '#9ccbb5'; g.fillRect(X0, 1000, LB, L - 1000); garis(g, [[X0, 1000], [X1, 1000]], G); lantai(g, '#cda27a', 'ubin'); papanBawah(g, '#fffaf5');
      kotak(g, 170, 360, 740, 440, 10); isi(g, '#a9674a', G); g.beginPath(); g.rect(196, 386, 688, 388); isi(g, '#2f6b5e', 6); g.strokeStyle = '#eaf6ef'; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(250, 700); g.lineTo(250, 470); g.moveTo(250, 700); g.lineTo(520, 700); g.moveTo(250, 680); g.quadraticCurveTo(400, 660, 500, 480); g.stroke(); g.font = '800 74px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#eaf6ef'; g.fillText('a + b = c', 700, 520); g.beginPath(); g.arc(700, 660, 54, 0, 7); g.stroke(); g.beginPath(); g.moveTo(700, 660); g.lineTo(700, 606); g.moveTo(700, 660); g.lineTo(748, 684); g.stroke(); g.beginPath(); g.rect(190, 800, 700, 24); isi(g, '#c08a5f', 6);
      jam(g, 540, 250, 60, t); jendela(g, 1060, 380, 330, 380, w, t); jendela(g, -320, 380, 330, 380, w, t);
      for (const x of [-150, 390, 930]) { const y = meja(g, x, 300, 210, '#d9a066'); g.beginPath(); g.rect(x + 40, y - 22, 110, 22); isi(g, '#ff8fa3', 6); g.beginPath(); g.rect(x + 50, y - 42, 96, 20); isi(g, '#8fe3ff', 6); }
    },
    klinik(g, w, t) {
      dinding(g, '#e4f1ef'); g.fillStyle = '#a8d5cd'; g.fillRect(X0, 900, LB, 46); lantai(g, '#cfd9dd', 'ubin'); papanBawah(g, '#8fbfb8');
      pintu(g, -160, 260, 700, '#7fa9c9'); pintu(g, 880, 260, 700, '#7fa9c9'); for (const x of [-30, 1010]) { kotak(g, x - 120, 490, 240, 74, 10); isi(g, '#fffdf8', G); g.fillStyle = '#e5533d'; g.fillRect(x - 100, 520, 42, 14); g.fillRect(x - 86, 506, 14, 42); garis(g, [[x - 40, 516], [x + 92, 516]], 9, '#6d8b95'); garis(g, [[x - 40, 540], [x + 54, 540]], 9, '#6d8b95'); }
      jam(g, 540, 380, 66, t); pigura(g, 300, 480, 170, 230, '#fffdf8', (x, y) => { g.beginPath(); g.moveTo(x, y + 60); g.bezierCurveTo(x - 90, y - 10, x - 50, y - 80, x, y - 30); g.bezierCurveTo(x + 50, y - 80, x + 90, y - 10, x, y + 60); isi(g, '#ff8fa3', 6); }); jendela(g, 580, 500, 230, 260, w, t);
      for (let i = 0; i < 3; i++) { const x = 250 + i * 200; kotak(g, x, 1010, 176, 150, 22); isi(g, '#f2a541', G); kotak(g, x - 4, 1160, 184, 50, 14); isi(g, '#e08f2f', G); } garis(g, [[250, 1226], [840, 1226]], 16); for (const x of [290, 800]) garis(g, [[x, 1226], [x, 1310]], 16);
      pot(g, 130, L + 20, 1.2, '#fffdf8');
    },
    taman(g, w, t) {
      langit(g, w, t); const h = w === 'malam' ? ['#39486e', '#33605f', '#3f7a62'] : w === 'sore' ? ['#d99a6c', '#a9a25c', '#86a653'] : ['#a9d9b8', '#86c98f', '#6fbd77'];
      g.beginPath(); g.moveTo(X0, 1000); for (let i = 0; i <= 12; i++) g.lineTo(X0 + i * LB / 12, 860 + Math.sin(i * 1.4) * 90); g.lineTo(X1, L); g.lineTo(X0, L); g.fillStyle = h[0]; g.fill();
      const pohon = (x, s, c) => { g.save(); g.translate(x, L + 10); g.scale(s, s); g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-14, -200, -24, -360); g.lineTo(24, -360); g.quadraticCurveTo(14, -200, 34, 0); g.closePath(); isi(g, '#9a6545', G); const q = Math.sin(t * .8 + x) * 8; for (const [a, b, r] of [[-100, -430, 110], [100, -440, 116], [0, -560, 140]]) { lingkar(g, a + q, b, r + G / 2); g.fillStyle = INK; g.fill(); } for (const [a, b, r] of [[-100, -430, 110], [100, -440, 116], [0, -560, 140], [0, -450, 90]]) { lingkar(g, a + q, b, r - G / 2); g.fillStyle = c; g.fill(); } for (const [a, b] of [[-90, -470], [40, -620], [110, -480]]) { lingkar(g, a + q, b, 13); isi(g, '#ff8fa3', 5); } g.restore(); };
      g.fillStyle = h[1]; g.fillRect(X0, 1130, LB, L - 1130); garis(g, [[X0, 1130], [X1, 1130]], G); pohon(-60, 1.15, h[2]); pohon(1130, 1.3, h[2]); pohon(1800, 1.1, h[2]); pohon(-760, 1.2, h[2]);
      for (const y of [1010, 1070, 1130]) { kotak(g, 270, y, 540, 40, 12); isi(g, '#d9825b', G); } for (const x of [310, 750]) { g.beginPath(); g.rect(x, 1170, 24, 130); isi(g, '#4a4458', G); }
      g.fillStyle = '#ecd2a6'; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G); g.fillStyle = h[2]; g.fillRect(X0, L + 330, LB, 1500); garis(g, [[X0, L + 330], [X1, L + 330]], G); for (let i = 0; i < 34; i++) { const x = X0 + S.acak(i) * LB, y = L + 390 + S.acak(i + 50) * 400; lingkar(g, x, y, 13); isi(g, ['#ffd84d', '#ff8fa3', '#fffaf0'][i % 3], 5); }
    },
    server(g, w, t) {
      dinding(g, '#39456f'); for (let i = 0; i < 19; i++) garis(g, [[X0 + i * 200, -1200], [X0 + i * 200, L]], 6, '#313b61'); g.fillStyle = '#2f3960'; g.fillRect(X0, 180, LB, 90); for (let i = 0; i < 4; i++) garis(g, [[X0, 200 + i * 17], [X1, 200 + i * 17 + Math.sin(i) * 4]], 9, ['#ff8fa3', '#ffd84d', '#5ac8b8', '#8fe3ff'][i]); garis(g, [[X0, 180], [X1, 180]], G); garis(g, [[X0, 270], [X1, 270]], G);
      lantai(g, '#5a6796', 'ubin'); const rak = (x, s) => { kotak(g, x, 330, 300, L - 330 + 6, 12); isi(g, '#222a49', G + 2); kotak(g, x + 20, 352, 260, L - 400, 6); isi(g, '#151b33', 6); for (let r = 0; r < 11; r++) { const y = 366 + r * 78; kotak(g, x + 30, y, 240, 62, 6); isi(g, r % 4 === 3 ? '#46538a' : '#36416e', 6); if (r % 4 === 3) { for (let q = 0; q < 6; q++) { g.fillStyle = '#222a49'; g.fillRect(x + 46 + q * 24, y + 16, 13, 30); } } else for (let q = 0; q < 3; q++) { g.fillStyle = '#222a49'; g.fillRect(x + 46, y + 15 + q * 13, 104, 6); }
        for (let q = 0; q < 4; q++) { const k = S.acak(r * 9 + q + s * 31), nyala = Math.sin(t * (2 + k * 7) + k * 40) > -.25; lingkar(g, x + 184 + q * 22, y + 31, 7); g.fillStyle = !nyala ? '#28325a' : k > .86 ? '#ff7a6b' : k > .6 ? '#ffd84d' : '#5fe0a8'; g.fill(); } } };
      for (const [i, x] of [-1130, -790, -450, -110, 230, 570, 910, 1250, 1590, 1930].entries()) rak(x, i);
      g.save(); g.globalAlpha = .1; g.fillStyle = '#8fe3ff'; g.beginPath(); g.moveTo(X0, L + 6); g.lineTo(X1, L + 6); g.lineTo(X1, L + 300); g.lineTo(X0, L + 300); g.fill(); g.restore();
      for (const x of [60, 760]) { g.save(); g.globalAlpha = .22; g.fillStyle = '#dff5ff'; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 260, 40); g.lineTo(x + 420, L); g.lineTo(x - 160, L); g.closePath(); g.fill(); g.restore(); kotak(g, x - 10, 20, 280, 34, 10); isi(g, '#eaf8ff', G); }
    },
    lab(g, w, t) {
      dinding(g, '#e6ecef'); g.fillStyle = '#f7c65c'; g.fillRect(X0, 1010, LB, 44); for (let i = 0; i < 50; i++) { g.beginPath(); const x = X0 + i * 80; g.moveTo(x, 1054); g.lineTo(x + 30, 1010); g.lineTo(x + 62, 1010); g.lineTo(x + 32, 1054); g.closePath(); g.fillStyle = '#4a4458'; g.fill(); } garis(g, [[X0, 1010], [X1, 1010]], 6); garis(g, [[X0, 1054], [X1, 1054]], 6);
      lantai(g, '#b7c3cc', 'ubin'); jendela(g, -330, 300, 420, 420, w, t, { kota: 1 });
      // papan rancangan
      kotak(g, 150, 300, 400, 330, 10); isi(g, '#355c8f', G + 2); g.save(); g.strokeStyle = '#a9d3f5'; g.lineWidth = 5; for (let i = 1; i < 8; i++) { g.globalAlpha = .3; g.beginPath(); g.moveTo(150 + i * 50, 306); g.lineTo(150 + i * 50, 624); g.stroke(); if (i < 7) { g.beginPath(); g.moveTo(156, 300 + i * 47); g.lineTo(544, 300 + i * 47); g.stroke(); } } g.globalAlpha = 1; g.lineWidth = 7; g.strokeRect(290, 380, 120, 90); g.strokeRect(306, 490, 88, 84); g.beginPath(); g.arc(328, 424, 13, 0, 7); g.moveTo(385, 424); g.arc(372, 424, 13, 0, 7); g.moveTo(350, 380); g.lineTo(350, 346); g.moveTo(306, 512); g.lineTo(262, 556); g.moveTo(394, 512); g.lineTo(438, 556); g.stroke(); g.restore();
      // lengan robot di atas meja
      const y = meja(g, 640, 560, 290, '#8fa3b0'); layar(g, 700, y - 200, 200, 150, t); const a = Math.sin(t * .9), x0 = 900, y0 = 170; garis(g, [[X0, 120], [X1, 120]], 46); garis(g, [[X0, 120], [X1, 120]], 28, '#8fa3b0'); kotak(g, x0 - 74, 96, 148, 60, 12); isi(g, '#4a4458', G);
      const x1 = x0 - 190 + a * 16, y1 = y0 + 130, x2 = x1 + 150 + a * 46, y2 = y1 + 120 - a * 10; for (const [p, q, l] of [[[x0, y0], [x1, y1], 54], [[x1, y1], [x2, y2], 42]]) { garis(g, [p, q], l + 14); garis(g, [p, q], l - 4, '#f2843f'); } for (const s of [-1, 1]) garis(g, [[x2, y2 + 16], [x2 + s * 34, y2 + 46], [x2 + s * 26, y2 + 84]], 15); S.gambarBenda(g, 'chip', x2, y2 + 130, t, 1); for (const [x, yy, r] of [[x0, y0, 34], [x1, y1, 31], [x2, y2, 25]]) { lingkar(g, x, yy, r); isi(g, '#fffdf8', G); lingkar(g, x, yy, r * .35); g.fillStyle = INK; g.fill(); }
      layar(g, 1010, y - 200, 200, 150, t); kotak(g, 1300, 420, 340, 870, 10); isi(g, '#7d93a3', G); for (let r = 0; r < 4; r++) { g.beginPath(); g.rect(1324, 446 + r * 210, 292, 176); isi(g, '#5c7180', 6); for (let i = 0; i < 3; i++) { kotak(g, 1338 + i * 94, 530 + r * 210, 76, 88, 8); isi(g, ['#ffd84d', '#8fe3ff', '#ff8fa3', '#5fae74'][(i + r) % 4], 6); } }
      // robot kecil menunggu di lantai
      g.save(); g.translate(20, L + 18); garis(g, [[0, -262], [0, -300]], G); lingkar(g, 0, -308, 14); isi(g, Math.sin(t * 5) > 0 ? '#ff5a4e' : '#ffc2b8', 6); for (const s of [-1, 1]) { lingkar(g, s * 42, -20, 26); isi(g, '#4a4458', G); garis(g, [[s * 64, -120], [s * 96, -80 + Math.sin(t * 3 + s) * 10]], 22); } kotak(g, -66, -150, 132, 122, 26); isi(g, '#8fe3ff', G); kotak(g, -86, -262, 172, 122, 40); isi(g, '#fffdf8', G); kotak(g, -62, -236, 124, 68, 26); g.fillStyle = '#3a3346'; g.fill(); const k = (t * .35) % 1 > .94 ? .12 : 1; for (const s of [-1, 1]) { lingkar(g, s * 28 + Math.sin(t * .8) * 6, -202, 13, 15 * k); g.fillStyle = '#8fe3ff'; g.fill(); } g.restore();
    },
    tokohp(g, w, t) {
      dinding(g, '#fbe3d4'); lantai(g, '#e8d3c0', 'ubin'); g.fillStyle = '#f2c4a8'; g.fillRect(X0, 1060, LB, L - 1060); garis(g, [[X0, 1060], [X1, 1060]], 6);
      const hpnya = (x, y, s, c, i) => { g.save(); g.translate(x, y); g.scale(s, s); kotak(g, -30, -120, 60, 120, 12); isi(g, '#3a3346', 7); kotak(g, -22, -110, 44, 98, 5); g.fillStyle = c; g.fill(); g.save(); g.clip(); g.globalAlpha = .5; const q = ((t * .35 + i * .37) % 2) * 160 - 80; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(q - 40, 0); g.lineTo(q - 10, 0); g.lineTo(q + 30, -120); g.lineTo(q, -120); g.fill(); g.restore(); g.restore(); };
      const C = ['#8fe3ff', '#ffd84d', '#ff8fa3', '#b79ced', '#8fd6b4', '#ffb37a'];
      for (const X of [-1010, 40, 1090]) { kotak(g, X, 380, 1000, 560, 18); isi(g, '#fffaf5', G + 1); for (let r = 0; r < 2; r++) { g.fillStyle = 'rgba(255,214,130,.45)'; g.fillRect(X + 20, 400 + r * 270, 960, 60); g.beginPath(); g.rect(X + 20, 640 + r * 270 - 8, 960, 24); isi(g, '#c98563', 6); for (let i = 0; i < 6; i++) { const x = X + 100 + i * 160; if ((i + r) % 3 === 2) { g.save(); g.translate(x, 632 + r * 270); kotak(g, -62, -92, 124, 84, 8); isi(g, '#3a3346', 7); g.fillStyle = C[(i + r * 2) % 6]; g.fillRect(-50, -82, 100, 64); kotak(g, -74, -10, 148, 14, 6); isi(g, '#cfd6e4', 6); g.restore(); } else hpnya(x, 632 + r * 270, 1.25, C[(i * 2 + r) % 6], i + r * 4); } } }
      // etalase kaca
      g.beginPath(); g.rect(-260, 1000, 1600, L - 1000 + 16); isi(g, '#bfe3ef', G + 1); g.save(); g.globalAlpha = .5; g.fillStyle = '#ffffff'; for (const x of [-180, 300, 780, 1180]) { g.beginPath(); g.moveTo(x, 1300); g.lineTo(x + 40, 1300); g.lineTo(x + 130, 1040); g.lineTo(x + 90, 1040); g.fill(); } g.restore(); for (let i = 0; i < 10; i++) { kotak(g, -210 + i * 158, 1170, 100, 78, 8); isi(g, C[(i * 5) % 6], 6); kotak(g, -190 + i * 158, 1190, 60, 38, 4); isi(g, '#fffaf5', 5); } garis(g, [[-260, 1252], [1340, 1252]], 6); g.beginPath(); g.rect(-290, 978, 1660, 40); isi(g, '#fffaf5', G);
      kotak(g, 250, 70, 580, 130, 30); isi(g, '#5ac8b8', G + 2); g.font = '800 82px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fffdf8'; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText('TOKO GADGET', 540, 141); g.fillText('TOKO GADGET', 540, 141);
    },
    panggung(g, w, t) {
      dinding(g, '#2a2450'); const d = g.createRadialGradient(540, 620, 60, 540, 640, 1300); d.addColorStop(0, '#6a57b8'); d.addColorStop(1, '#241d45'); g.fillStyle = d; g.fillRect(X0, -1200, LB, L + 1200);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 540 + s * (640 + i * 130); g.beginPath(); g.moveTo(x - 66, -1200); g.lineTo(x + 66, -1200); g.quadraticCurveTo(x + 40 + Math.sin(t + i) * 8, 400, x + 66, L); g.lineTo(x - 66, L); g.closePath(); isi(g, i % 2 ? '#a8375a' : '#c2466b', G); }
      kotak(g, 40, 300, 1000, 640, 22); isi(g, '#151128', G + 3); g.save(); kotak(g, 64, 324, 952, 592, 10); g.clip(); const q = g.createLinearGradient(64, 324, 1016, 916); q.addColorStop(0, '#4a7fc1'); q.addColorStop(1, '#8a5fc9'); g.fillStyle = q; g.fillRect(64, 324, 952, 592); g.globalAlpha = .22; for (let i = 0; i < 5; i++) { lingkar(g, 540, 620, 90 + ((t * 60 + i * 130) % 650)); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.stroke(); } g.globalAlpha = 1; kotak(g, 448, 420, 184, 370, 34); isi(g, '#3a3346', G); kotak(g, 464, 438, 152, 334, 20); g.fillStyle = '#d9f4ff'; g.fill(); for (let i = 0; i < 9; i++) { kotak(g, 480 + (i % 3) * 44, 480 + (i / 3 | 0) * 50, 32, 32, 9); g.fillStyle = ['#ff8fa3', '#ffd84d', '#2a9d8f'][(i * 2) % 3]; g.fill(); } for (const [x, l] of [[160, 180], [160, 130], [160, 156], [740, 180], [740, 120], [740, 150]].entries()) { const y = 520 + (x % 3) * 60; kotak(g, l[0], y, l[1], 22, 11); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); } g.restore();
      lantai(g, '#5b4a86', 'kayu'); for (const [x, r] of [[60, .32], [1020, -.32]]) { g.save(); g.translate(x, 60); g.rotate(r + Math.sin(t * .7 + x) * .06); g.globalAlpha = .2; g.fillStyle = '#fff2c2'; g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.lineTo(250, 1500); g.lineTo(-250, 1500); g.closePath(); g.fill(); g.globalAlpha = 1; kotak(g, -44, -60, 88, 74, 14); isi(g, '#4a4458', G); lingkar(g, 0, 12, 34, 14); isi(g, '#fff2c2', 6); g.restore(); }
      lingkar(g, 540, S.LANTAI + 10, 560, 76); g.fillStyle = 'rgba(255,242,194,.35)'; g.fill(); for (let i = 0; i < 16; i++) { const x = X0 + 90 + i * 235, y = L + 560 + Math.sin(t * 2 + i * 1.9) * 9; lingkar(g, x, y, 84, 92); g.fillStyle = '#1d1738'; g.fill(); lingkar(g, x, y + 190, 150, 130); g.fill(); }
    },
    maya(g, w, t) {
      const c = { siang: ['#3f7fc9', '#24306e'], sore: ['#c0558f', '#3a2463'], malam: ['#2f7d8c', '#141d42'] }[w], d = g.createLinearGradient(0, -200, 0, L); d.addColorStop(0, c[1]); d.addColorStop(1, c[0]); g.fillStyle = d; g.fillRect(X0, -1200, LB, L + 1200);
      g.font = '800 40px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 38; i++) { const x = X0 + 50 + i * 97, v = 60 + S.acak(i) * 110; for (let k = 0; k < 7; k++) { const y = (t * v + k * 78 + S.acak(i + 7) * 1900) % 1900 - 400; g.globalAlpha = .1 + .22 * (k / 7); g.fillStyle = '#bff3ff'; g.fillText(S.acak(i * 7 + k + Math.floor(t * 2 + S.acak(k) * 3)) > .5 ? '1' : '0', x, y); } } g.globalAlpha = 1;
      const jdl = (x, y, l, h, wn, isian, i) => { y += Math.sin(t * .9 + i * 1.7) * 12; g.save(); g.translate(x, y); kotak(g, 0, 0, l, h, 18); isi(g, '#f7fbff', G); g.save(); g.clip(); g.fillStyle = wn; g.fillRect(0, 0, l, 54); g.restore(); garis(g, [[0, 54], [l, 54]], 6); for (let k = 0; k < 3; k++) { lingkar(g, 30 + k * 30, 28, 8); g.fillStyle = '#ffffff'; g.fill(); } isian(l, h); g.restore(); };
      const teks = (l, h) => { for (let k = 0; k < 4; k++) { kotak(g, 28, 84 + k * 40, (l - 56) * [.9, .6, .8, .4][k], 18, 9); g.fillStyle = ['#b9c9e6', '#ff8fa3', '#b9c9e6', '#8fd6b4'][k]; g.fill(); } }, gbr = (l, h) => { g.beginPath(); g.moveTo(20, h - 20); g.lineTo(l * .36, h * .52); g.lineTo(l * .56, h * .74); g.lineTo(l * .72, h * .58); g.lineTo(l - 20, h - 20); g.closePath(); isi(g, '#8fd6b4', 6); lingkar(g, l * .72, h * .4, 24); isi(g, '#ffd84d', 6); }, kunci = (l, h) => { g.save(); g.translate(l / 2, h * .82); g.scale(1.1, 1.1); S.gambarBenda(g, 'gembok', 0, 0, t, 1); g.restore(); };
      jdl(40, 330, 330, 260, '#ff8fa3', teks, 0); jdl(720, 290, 320, 270, '#5ac8b8', gbr, 1); jdl(-420, 420, 340, 270, '#ffb37a', gbr, 2); jdl(1160, 420, 330, 270, '#b79ced', teks, 3); jdl(395, 640, 290, 250, '#7d8fe0', kunci, 4); jdl(-900, 300, 330, 260, '#5ac8b8', teks, 5); jdl(1620, 300, 330, 260, '#ff8fa3', gbr, 6);
      g.fillStyle = c[1]; g.fillRect(X0, L - 90, LB, 2000); g.save(); g.beginPath(); g.rect(X0, L - 90, LB, 2000); g.clip(); g.globalAlpha = .75; for (let i = 0; i < 12; i++) { const u = (i + (t * .5) % 1) / 11, y = L - 90 + Math.pow(u, 2.1) * 760; garis(g, [[X0, y], [X1, y]], 3 + u * 5, '#8fe3ff'); } for (let i = -16; i < 17; i++) garis(g, [[540 + i * 80, L - 90], [540 + i * 420, L + 700]], 5, '#8fe3ff'); g.restore(); garis(g, [[X0, L - 90], [X1, L - 90]], 9, '#d9f8ff');
    },
    teras(g, w, t) {
      langit(g, w, t); const nyala = w === 'malam';
      g.beginPath(); g.rect(-520, 250, 2120, L - 250); isi(g, '#f4d9b0', G); for (let i = 0; i < 11; i++) garis(g, [[-520, 330 + i * 86], [1600, 330 + i * 86]], 4, '#e6c593');
      g.fillStyle = '#b9705a'; g.fillRect(-516, 1120, 2112, L - 1120); garis(g, [[-520, 1120], [1600, 1120]], 6); for (let i = 0; i < 20; i++) garis(g, [[-500 + i * 106, 1120], [-500 + i * 106, L]], 4, '#9c5a47');
      g.beginPath(); g.moveTo(-640, 260); g.lineTo(-560, 60); g.lineTo(1640, 60); g.lineTo(1720, 260); g.closePath(); isi(g, '#a8475a', G); g.save(); g.clip(); for (let r = 0; r < 4; r++) for (let q = 0; q < 54; q++) { g.beginPath(); g.arc(-650 + q * 44 + (r % 2) * 22, 74 + r * 48, 22, 0, Math.PI); g.strokeStyle = '#84364a'; g.lineWidth = 6; g.stroke(); } g.restore(); g.beginPath(); g.rect(-600, 250, 2280, 40); isi(g, '#fff3e2', G);
      pintu(g, 405, 270, 720, '#8c5a3c'); kotak(g, 470, 500, 140, 70, 8); isi(g, '#fffaf0', 6); g.font = '800 46px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('No. 7', 540, 538);
      for (const x of [20, 800]) { kotak(g, x, 620, 270, 330, 8); isi(g, nyala ? '#ffd98a' : '#b8e3ef', G + 2); g.save(); g.clip(); for (const s of [0, 1]) { g.beginPath(); g.moveTo(x + s * 270, 610); g.quadraticCurveTo(x + (s ? 180 : 90), 780, x + s * 270 + (s ? -40 : 40), 960); g.lineTo(x + s * 270, 960); g.closePath(); isi(g, '#f3a6a0', 6); } g.restore(); garis(g, [[x + 135, 620], [x + 135, 950]], G); garis(g, [[x, 785], [x + 270, 785]], G); kotak(g, x - 18, 950, 306, 26, 6); isi(g, '#fff6e9', G); }
      // lampu teras dan jemuran kecil
      const q = Math.sin(t * 1.1) * 5; garis(g, [[540, 290], [540 + q, 372]], 7); lingkar(g, 540 + q, 398, 34); isi(g, nyala || w === 'sore' ? '#fff1b8' : '#fffaf0', G); if (nyala) { const d = g.createRadialGradient(540, 400, 20, 540, 520, 760); d.addColorStop(0, 'rgba(255,226,140,.62)'); d.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = d; g.fillRect(-520, 290, 2120, L - 290); }
      // kursi teras
      for (const x of [-250, 1080]) { kotak(g, x, 900, 210, 210, 24); isi(g, '#5a8f8a', G); for (let i = 1; i < 4; i++) garis(g, [[x + i * 52, 916], [x + i * 52, 1096]], 6, '#47736f'); kotak(g, x - 16, 1096, 242, 52, 14); isi(g, '#6fa9a3', G); for (const k of [x, x + 184]) { g.beginPath(); g.rect(k, 1148, 24, L - 1140 + 20); isi(g, '#47736f', G); } }
      g.beginPath(); g.rect(-560, L - 6, 2200, 110); isi(g, '#e0b48f', G); for (let i = 0; i < 16; i++) garis(g, [[-540 + i * 146, L], [-560 + i * 150, L + 100]], 4, '#c4926c'); g.fillStyle = '#bfae9f'; g.fillRect(X0, L + 104, LB, 1700); garis(g, [[X0, L + 104], [X1, L + 104]], G); for (let i = 0; i < 26; i++) { lingkar(g, X0 + S.acak(i) * LB, L + 200 + S.acak(i + 40) * 520, 14 + S.acak(i) * 12, 6); g.fillStyle = '#a3917f'; g.fill(); }
      pot(g, 340, L + 24, 1.05, '#e07a52'); pot(g, 745, L + 24, 1.05, '#6d9dc5'); pot(g, -420, L + 30, 1.3); pot(g, 1440, L + 30, 1.3, '#ffd84d');
    },
    ruangmakan(g, w, t) {
      dinding(g, '#f8e8cd'); for (let i = 0; i < 24; i++) garis(g, [[X0, -400 + i * 74], [X1, -400 + i * 74]], 4, '#eed9b6'); lantai(g, '#cf8f68', 'ubin'); papanBawah(g, '#a9674a');
      jendela(g, -40, 360, 300, 360, w, t, { tirai: '#8fbf9a' }); jendela(g, 1290, 360, 300, 360, w, t, { tirai: '#8fbf9a' });
      pigura(g, 430, 380, 230, 170, '#8c5a3c', (x, y) => { lingkar(g, x - 26, y + 6, 40); isi(g, '#f2a541', 6); lingkar(g, x + 34, y + 14, 32); isi(g, '#d1495b', 6); }); jam(g, 830, 450, 62, t);
      // lemari piring
      kotak(g, 900, 640, 300, 650, 12); isi(g, '#a9674a', G); g.beginPath(); g.rect(926, 670, 248, 280); isi(g, '#e8f1f5', 6); garis(g, [[926, 810], [1174, 810]], G); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { lingkar(g, 958 + i * 62, 770 + r * 140, 28); isi(g, ['#fffaf0', '#ffb0a1', '#8fe3ff'][(i + r) % 3], 6); } garis(g, [[1050, 990], [1050, 1290]], 6); for (const x of [1026, 1074]) { lingkar(g, x, 1130, 10); isi(g, '#ffd84d', 6); }
      // lampu gantung, meja, tudung saji, teko
      const q = Math.sin(t * .9) * 4; garis(g, [[540, -1200], [540 + q, 170]], 8); g.beginPath(); g.moveTo(450 + q, 270); g.quadraticCurveTo(470 + q, 160, 540 + q, 160); g.quadraticCurveTo(610 + q, 160, 630 + q, 270); g.closePath(); isi(g, '#d1603d', G);
      const y = meja(g, 210, 660, 330, '#b9774f'); g.beginPath(); g.moveTo(236, y - 2); g.lineTo(844, y - 2); g.lineTo(820, y + 86); for (let i = 0; i < 9; i++) { const x = 820 - i * 62; g.quadraticCurveTo(x - 31, y + 116, x - 62, y + 86); } g.closePath(); isi(g, '#fffaf0', G); g.save(); g.clip(); for (let i = 0; i < 12; i++) for (let r = 0; r < 2; r++) { lingkar(g, 250 + i * 54 + r * 26, y + 26 + r * 40, 9); g.fillStyle = '#ff8fa3'; g.fill(); } g.restore();
      g.beginPath(); g.moveTo(430, y - 4); g.quadraticCurveTo(440, y - 150, 555, y - 150); g.quadraticCurveTo(670, y - 150, 680, y - 4); g.closePath(); isi(g, '#5aa7a0', G); g.save(); g.clip(); for (let i = -3; i < 7; i++) { garis(g, [[430 + i * 44, y], [530 + i * 44, y - 150]], 5, '#47837e'); garis(g, [[530 + i * 44, y], [430 + i * 44, y - 150]], 5, '#47837e'); } g.restore(); lingkar(g, 555, y - 160, 15); isi(g, '#e5533d', 6);
      g.beginPath(); g.moveTo(290, y - 4); g.quadraticCurveTo(270, y - 90, 334, y - 90); g.quadraticCurveTo(398, y - 90, 378, y - 4); g.closePath(); isi(g, '#e8ecf4', G); garis(g, [[378, y - 40], [412, y - 78]], 18); garis(g, [[378, y - 40], [412, y - 78]], 6, '#e8ecf4'); lingkar(g, 334, y - 98, 10); isi(g, '#5b5570', 6);
      for (const x of [710, 776]) { kotak(g, x, y - 66, 46, 62, 8); isi(g, '#f7fbff', G); g.fillStyle = '#c8683c'; g.fillRect(x + 6, y - 40, 34, 31); }
      pot(g, 80, L + 24, 1.2, '#fffaf0');
    },
    pasar(g, w, t) {
      langit(g, w, t); g.beginPath(); g.rect(X0, 380, LB, L - 380); isi(g, '#d8c3a5', G); g.fillStyle = '#c4ab88'; for (let i = 0; i < 19; i++) g.fillRect(X0 + i * 200, 384, 24, L - 384);
      const kios = (x, c, isian) => {
        g.beginPath(); g.rect(x, 640, 560, 330); isi(g, '#5b4650', G); g.fillStyle = 'rgba(255,214,130,.4)'; g.fillRect(x + 6, 646, 548, 318); isian(x);
        for (const k of [x, x + 536]) { g.beginPath(); g.rect(k, 560, 24, L - 560); isi(g, '#a9674a', G); }
        for (let i = 0; i < 7; i++) { const u = x - 44 + i * 92; g.beginPath(); g.moveTo(u + 18, 470); g.lineTo(u + 110, 470); g.lineTo(u + 92, 610); g.arc(u + 46, 610, 46, 0, Math.PI); g.closePath(); isi(g, i % 2 ? '#fffaf0' : c, G); }
        // meja miring berisi dagangan
        g.beginPath(); g.moveTo(x - 20, 1010); g.lineTo(x + 580, 1010); g.lineTo(x + 600, 1130); g.lineTo(x - 40, 1130); g.closePath(); isi(g, '#d9a066', G); g.beginPath(); g.rect(x - 40, 1130, 640, L - 1130 + 6); isi(g, '#b9774f', G); for (let i = 1; i < 6; i++) garis(g, [[x - 40 + i * 107, 1134], [x - 40 + i * 107, L]], 5, '#96593a');
      };
      const tumpuk = (x, warna, daun) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const u = x + i * 44 + r * 22, y = 1086 - r * 34; if (daun) { lingkar(g, u, y - 4, 27, 23); isi(g, warna, 6); garis(g, [[u, y + 14], [u, y - 18]], 4, gelap(warna, .3)); } else { lingkar(g, u, y, 24); isi(g, warna, 6); } } };
      const gantung = (x, c) => { for (let i = 0; i < 5; i++) { const u = x + 80 + i * 100, q = Math.sin(t * 1.4 + i) * 5; garis(g, [[u, 646], [u + q, 690]], 5); g.beginPath(); g.ellipse(u + q, 726, 26, 40, 0, 0, 7); isi(g, c[i % c.length], 6); } };
      const satu = x => { gantung(x, ['#ffd84d', '#5fae74']); tumpuk(x + 20, '#e5533d'); tumpuk(x + 212, '#6fbd77', 1); tumpuk(x + 404, '#f2a541'); }, dua = x => { gantung(x, ['#ff8fa3', '#8fe3ff', '#ffd84d']); tumpuk(x + 20, '#8a5fb0'); tumpuk(x + 212, '#e5533d'); tumpuk(x + 404, '#86c98f', 1); };
      kios(-740, '#4c9a68', dua); kios(-60, '#e5533d', satu); kios(620, '#4a7fc1', dua); kios(1300, '#f2a541', satu);
      kotak(g, 270, 300, 540, 116, 14); isi(g, '#fffaf0', G + 2); g.font = '800 78px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4c9a68'; g.fillText('PASAR PAGI', 540, 364);
      g.fillStyle = '#c7b49c'; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G); for (let r = 0; r < 7; r++) for (let i = 0; i < 15; i++) { kotak(g, X0 + i * 260 + (r % 2) * 130, L + 26 + r * 90, 236, 70, 18); g.fillStyle = '#b9a489'; g.fill(); }
      for (const [x, c] of [[-150, '#6d9dc5'], [1190, '#e07a52']]) { g.beginPath(); g.moveTo(x - 80, L - 60); g.lineTo(x + 80, L - 60); g.lineTo(x + 58, L + 60); g.lineTo(x - 58, L + 60); g.closePath(); isi(g, c, G); for (let i = 0; i < 4; i++) { lingkar(g, x - 52 + i * 34, L - 74, 26); isi(g, i % 2 ? '#ffd84d' : '#6fbd77', 6); } }
    },
    posronda(g, w, t) {
      langit(g, w, t); for (let i = 0; i < 9; i++) { const x = X0 + 160 + i * 430; lingkar(g, x, 860, 220, 300 + S.acak(i) * 80); g.fillStyle = w === 'malam' ? '#33476a' : w === 'sore' ? '#b98a5d' : '#8cc79a'; g.fill(); }
      g.beginPath(); g.rect(X0, 1010, LB, L - 1010); isi(g, '#c98f6b', G); for (let i = 0; i < 40; i++) garis(g, [[X0 + i * 92, 1010], [X0 + i * 92, L]], 5, '#a97250'); g.beginPath(); g.rect(X0, 990, LB, 34); isi(g, '#e0a983', G);
      // gardu
      g.beginPath(); g.rect(130, 560, 820, 560); isi(g, '#8fb5a4', G); for (let i = 1; i < 9; i++) garis(g, [[130 + i * 91, 560], [130 + i * 91, 1120]], 5, '#779c8c'); const d = g.createRadialGradient(540, 640, 20, 540, 760, 560); d.addColorStop(0, 'rgba(255,226,140,.75)'); d.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = d; g.fillRect(134, 564, 812, 552);
      for (const x of [110, 930]) { g.beginPath(); g.rect(x, 480, 40, L - 470); isi(g, '#8c5a3c', G); } g.beginPath(); g.moveTo(20, 520); g.lineTo(230, 270); g.lineTo(850, 270); g.lineTo(1060, 520); g.closePath(); isi(g, '#d1603d', G); g.save(); g.clip(); for (let r = 0; r < 5; r++) for (let q = 0; q < 25; q++) { g.beginPath(); g.arc(20 + q * 44 + (r % 2) * 22, 290 + r * 52, 22, 0, Math.PI); g.strokeStyle = '#a84a2c'; g.lineWidth = 6; g.stroke(); } g.restore();
      kotak(g, 330, 470, 420, 100, 12); isi(g, '#fffaf0', G); g.font = '800 60px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('POS RONDA', 540, 524);
      const q = Math.sin(t * 1.3) * 5; garis(g, [[540, 570], [540 + q, 620]], 6); lingkar(g, 540 + q, 646, 28); isi(g, '#fff1b8', G);
      // kentongan, papan jadwal, balai
      g.save(); g.translate(230, 580); g.rotate(Math.sin(t * .9) * .05); garis(g, [[0, 0], [0, 40]], 6); g.beginPath(); g.ellipse(0, 140, 40, 104, 0, 0, 7); isi(g, '#a9674a', G); kotak(g, -9, 80, 18, 120, 9); g.fillStyle = '#4a3b3f'; g.fill(); g.restore();
      kotak(g, 730, 660, 170, 200, 8); isi(g, '#2f6b5e', G); for (let i = 0; i < 5; i++) garis(g, [[752, 694 + i * 34], [752 + 60 + S.acak(i) * 60, 694 + i * 34]], 6, '#eaf6ef');
      g.beginPath(); g.rect(150, 1090, 780, 60); isi(g, '#d9a066', G); g.beginPath(); g.rect(170, 1150, 740, L - 1140); isi(g, '#b9774f', G); for (let i = 1; i < 6; i++) garis(g, [[170 + i * 123, 1152], [170 + i * 123, L]], 5, '#96593a'); kotak(g, 610, 1036, 46, 56, 8); isi(g, '#f7fbff', 6); kotak(g, 676, 1036, 46, 56, 8); isi(g, '#f7fbff', 6);
      g.fillStyle = '#b8a99a'; g.fillRect(X0, L, LB, 1800); garis(g, [[X0, L], [X1, L]], G); for (let i = 0; i < 34; i++) { lingkar(g, X0 + S.acak(i) * LB, L + 60 + S.acak(i + 40) * 560, 14 + S.acak(i) * 14, 6); g.fillStyle = '#a08f7f'; g.fill(); } pot(g, 30, L + 20, 1.2); pot(g, 1060, L + 20, 1.2, '#6d9dc5');
    },
    jendela(g, w, t) { // bagian dalam rumah yang terlihat dari luar; dinding dan kusennya digambar di depan tokoh
      dinding(g, w === 'siang' ? '#ffe2a8' : '#ffd488'); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,0)'; g.fillRect(X0 + i * 92, -1200, 92, L + 1200); } lantai(g, '#c98563', 'kayu');
      pigura(g, 430, 560, 200, 150, '#8c5a3c', (x, y) => { lingkar(g, x, y + 4, 36); isi(g, '#ff8fa3', 6); }); const d = g.createRadialGradient(540, 700, 40, 540, 760, 760); d.addColorStop(0, 'rgba(255,250,214,.75)'); d.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = d; g.fillRect(X0, 0, LB, L);
    },
    studio(g, w, t) {
      const c = { siang: ['#ffd166', '#f78c5a'], sore: ['#ff9f8a', '#c8553d'], malam: ['#5b6bb5', '#2c2f63'] }[w]; const d = g.createRadialGradient(540, 760, 60, 540, 860, 1500); d.addColorStop(0, c[0]); d.addColorStop(1, c[1]); g.fillStyle = d; g.fillRect(X0, -1200, LB, 4400);
      g.save(); g.translate(540, 760); g.rotate(t * .05); g.globalAlpha = .16; g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-190, -2600); g.lineTo(190, -2600); g.closePath(); g.fill(); } g.restore();
      g.globalAlpha = .35; for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) { lingkar(g, X0 + 60 + i * 44 + 1240, -40 + k * 44, 8); g.fillStyle = '#ffffff'; g.fill(); } g.globalAlpha = 1;
      lingkar(g, 540, S.LANTAI + 20, 900, 130); g.fillStyle = 'rgba(43,32,51,.14)'; g.fill();
    }
  };
  S.gambarLatar = (g, latar, waktu, t) => { g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; (GAMBAR[latar] || GAMBAR.ruangtamu)(g, waktu, t); g.restore(); };

  // Sisipan objek memakai koordinat layar, bukan kamera panggung.
  const gradasi = (g, x, y, X, Y, ...warna) => {
    const d = g.createLinearGradient(x, y, X, Y);
    warna.forEach((c, i) => d.addColorStop(i / (warna.length - 1), c)); return d;
  };
  const pendar = (g, x, y, r, c) => {
    const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, c); d.addColorStop(1, 'transparent');
    g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const kuningan = (g, x, y, X, Y) => gradasi(g, x, y, X, Y, '#b26b38', '#fff1a6', '#e6a240', '#95502f', '#ffd477');

  const detailLangkah = (g, u, malam) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#44415b' : '#815442', malam ? '#9e8190' : '#eab17a', '#533446'); g.fillRect(0, 0, 1080, 1920);
    // Sambungan papan dan cahaya dari kisi jendela.
    let y = 0;
    for (let i = 0; y < 1920; i++) {
      const h = 94 + y * .16, x = 90 + S.acak(i) * 900;
      garis(g, [[0, y], [1080, y]], 8, '#37283f'); garis(g, [[0, y + 7], [1080, y + 7]], 5, 'rgba(255,236,195,.4)');
      garis(g, [[x, y], [x, y + h]], 6, '#432d42');
      for (const s of [-1, 1]) for (const q of [.2, .8]) { lingkar(g, x + s * 22, y + h * q, 5, 4); isi(g, '#473649', 0); }
      for (let j = 1; j <= 4; j++) { const a = S.acak(i * 7 + j) * 1180 - 250, b = y + h * j / 5; garis(g, [[a, b], [a + 110, b - 4], [a + 330, b + 3]], 5, 'rgba(58,32,47,.19)'); }
      y += h;
    }
    g.save(); g.translate(-145 + 35 * u, 425); g.transform(1, -.34, .35, 1, 0, 0);
    g.fillStyle = malam ? 'rgba(168,227,255,.42)' : 'rgba(255,237,176,.47)';
    for (const x of [0, 585]) for (const y of [0, 540]) g.fillRect(x, y, 535, 490); g.restore();
    for (let i = 0; i < 4; i++) {
      const tekan = S.halus((u + .23 - .29 * i) / .19); if (!tekan) continue;
      const kiri = i % 2 ? -1 : 1, s = .61 + .17 * i;
      g.save(); g.translate(560 + kiri * s * 135 - i * 15, 273 + i * 189 + i * i * 16); g.rotate(.13 - kiri * .15); g.scale(s * kiri, s);
      // Tumit menapak dahulu, disusul telapak dan jari.
      g.globalAlpha = .91 * tekan; g.fillStyle = gradasi(g, 0, -136, 0, 144, '#261f38', '#4a3c56', '#19182c');
      g.beginPath(); g.moveTo(-45, -89); g.bezierCurveTo(-44, -156, 53, -152, 46, -83); g.bezierCurveTo(44, -37, 73, 4, 69, 48);
      g.bezierCurveTo(65, 105, -62, 106, -76, 54); g.bezierCurveTo(-90, 5, -4, 16, -41, -61); g.closePath(); g.fill();
      garis(g, [[-32, -101], [-24, -115], [-9, -121]], 6, '#c5e0ed');
      g.globalAlpha *= S.halus((tekan - .42) / .58);
      for (const [x, y, r] of [[-59, 120, 24], [-12, 126, 17], [24, 119, 15], [54, 105, 13], [77, 85, 10]]) {
        lingkar(g, x, y, r, r * 1.12, .3); isi(g, '#211d34', 0); lingkar(g, x - r * .4, y - r * .42, r * .24); isi(g, '#c5e0ed', 0);
      }
      g.restore();
    }
  };

  const detailPintu = (g, u, malam) => {
    const buka = S.halus((u - .38) / .62), putar = S.halus((u - .07) / .33) - S.halus((u - .56) / .38);
    g.fillStyle = gradasi(g, 615, 0, 865, 0, malam ? '#779abb' : '#ffecb2', malam ? '#12152e' : '#734759'); g.fillRect(0, 0, 1080, 1920);
    for (const [x, w, c] of [[840, 250, '#684058'], [874, 174, '#b36a47'], [910, 90, '#884730']]) { kotak(g, x, -10, w, 1940); isi(g, c, G); }
    g.save(); g.translate(640 - 138 * buka, 786); g.scale(1 - .07 * buka, 1 + .05 * buka);
    kotak(g, -800, -850, 990, 2050); isi(g, gradasi(g, -600, -450, 190, 480, '#633247', '#c1774e', '#93452e'), 12);
    for (const y of [-970, 453]) {
      kotak(g, -750, y, 810, 780, 30); isi(g, '#7d3c32', 11); kotak(g, -720, y + 30, 750, 720, 14); isi(g, '#a75639', G);
      garis(g, [[-690, y + 732], [15, y + 732], [15, y + 52]], 10, '#e8a66a');
    }
    for (const x of [138, 157]) garis(g, [[x, -800], [x, 1150]], 6, '#713840');
    garis(g, [[180, -800], [180, 1150]], 10, malam ? '#f1ad72' : '#ffdd99');
    kotak(g, -103, -169, 208, 502, 95); isi(g, '#643632', 12); kotak(g, -98, -184, 196, 502, 94); isi(g, kuningan(g, -130, -138, 120, 290), G);
    kotak(g, -76, -161, 152, 456, 76); isi(g, null, 5);
    for (const y of [-128, 260]) { lingkar(g, 0, y, 12); isi(g, '#edb75e', 5); garis(g, [[-6, y + 5], [6, y - 5]], 5); }
    lingkar(g, 0, 148, 29); isi(g, INK, 0); g.beginPath(); g.moveTo(-10, 152); g.lineTo(-22, 212); g.lineTo(22, 212); g.lineTo(10, 152); isi(g, INK, 0);
    lingkar(g, 0, 0, 85); isi(g, kuningan(g, 0, -92, 0, 94), G);
    g.rotate(-putar * .49);
    kotak(g, -381, 2, 420, 87, 43); isi(g, 'rgba(38,20,40,.38)', 0);
    kotak(g, -407, -44, 438, 88, 44); isi(g, kuningan(g, 0, -44, 0, 44), 10);
    garis(g, [[-369, -22], [-173, -22]], 9, '#fffcda');
    for (const x of [-338, -319]) garis(g, [[x, -38], [x, 38]], 6, '#93522d');
    lingkar(g, 0, 0, 57); isi(g, kuningan(g, -50, -44, 43, 50), G); lingkar(g, -19, -22, 12, 7, -.6); isi(g, '#fffadd', 0);
    g.restore();
    pendar(g, 805 - 125 * buka, 680, 470, `rgba(255,221,151,${.1 + .21 * buka})`);
  };

  const detailCermin = (g, u, malam, t, tokoh, hilang) => {
    g.fillStyle = malam ? '#564868' : '#dfab86'; g.fillRect(0, 0, 1080, 1920);
    for (let x = 0; x < 1080; x += 130) { g.fillStyle = 'rgba(255,246,206,.09)'; g.fillRect(x, 0, 62, 1920); }
    lingkar(g, 558, 871, 445, 642); isi(g, 'rgba(29,19,42,.5)', 0);
    const emas = kuningan(g, 160, 325, 830, 1290);
    for (const [r, c] of [[82, '#743f3b'], [68, emas], [33, '#924f34'], [16, emas]]) { lingkar(g, 540, 830, 360 + r, 545 + r); isi(g, c, G); }
    for (const sisi of [-1, 1]) {
      g.save(); g.translate(540, 233); g.scale(sisi, 1);
      g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(55, -107, 179, 40, 211, -30); g.bezierCurveTo(208, 61, 84, 0, 20, 44); g.closePath(); isi(g, emas, G); g.restore();
      for (const y of [740, 830, 920]) { lingkar(g, 540 + sisi * (y === 830 ? 411 : 406), y, y === 830 ? 24 : 12); isi(g, '#ffd681', 6); }
    }
    lingkar(g, 540, 207, 57, 82); isi(g, emas, G); lingkar(g, 540, 207, 32, 53); isi(g, '#368c91', G); lingkar(g, 529, 185, 9, 15, .3); isi(g, '#dcffff', 0);
    g.save(); lingkar(g, 540, 830, 360, 545); g.clip();
    g.fillStyle = gradasi(g, 0, 284, 0, 1377, malam ? '#203057' : '#6d91a8', malam ? '#81b8cd' : '#c1ece9', '#38415f'); g.fillRect(170, 280, 740, 1100);
    jendela(g, 48 + u * 64, 480, 365, 543, malam ? 'malam' : 'siang', t);
    if (tokoh && !hilang) {
      // Cerminkan rig pada pusat wajah, lepas dari skala dan posisi panggung.
      const k = tokoh, z = 1.16 / k.s, emosi = malam ? 'bingung' : 'netral';
      g.save(); g.translate(586 - 54 * u, 794); g.scale(-z, z); g.translate(-k.x, k.s * S.tinggiKepala(k.c) - S.LANTAI);
      S.gambarTokoh(g, k, { v: S.EMOSI[emosi].v, emosi, sejakEmosi: 9, pose: 'santai', pose0: 'santai', mPose: 1, benda: 'tanpa', lihat: .55 - .79 * S.halus((u - .24) / .31), hadir: 1, jalan: 0 }, t, [0, .6], 0); g.restore();
    } else {
      const lesap = hilang ? S.halus((u - .23) / .57) : 0;
      g.save(); g.globalAlpha = .94 * (1 - lesap); g.translate(512 + 87 * u, 762 + lesap * 68); g.rotate(.06 * Math.sin(t * 2));
      g.beginPath(); g.moveTo(-250, 695); g.quadraticCurveTo(-248, 204, -72, 189); g.lineTo(-65, 139);
      g.bezierCurveTo(-235, 42, -158, -218, 3, -195); g.bezierCurveTo(174, -203, 217, 42, 65, 139); g.lineTo(72, 189); g.quadraticCurveTo(248, 204, 250, 695); isi(g, '#17192f', 0); g.restore();
    }
    g.fillStyle = 'rgba(129,199,239,.19)'; g.fillRect(175, 280, 730, 1100);
    for (const [x, l] of [[495, 83], [584, 22], [1160, 47]]) { const a = x - u * 98; garis(g, [[a, 265], [a - 565, 1400]], l, 'rgba(247,255,255,.23)'); }
    g.restore(); lingkar(g, 540, 830, 360, 545); isi(g, null, G);
    kotak(g, -12, 1550, 1104, 390); isi(g, '#864537', G); kotak(g, -12, 1512, 1104, 65, 14); isi(g, '#c48152', G);
    pot(g, 65, 1514, 1.58, '#e6a45f'); pot(g, 1035, 1514, 1.08, '#6d9dc5');
  };

  const detailPetir = (g, u, malam, t) => {
    const kilat = S.halus(u / .2) * (1 - S.halus((u - .31) / .67));
    g.fillStyle = gradasi(g, 0, 100, 0, 1350, '#242340', malam ? '#505585' : '#698fab', malam ? '#ba99b0' : '#ead0b5'); g.fillRect(0, 0, 1080, 1920);
    pendar(g, 533, 652, 696, `rgba(168,222,255,${kilat * .85})`);
    for (let i = 0; i < 6; i++) awan(g, i * 276 - 180 - u * 75, 270 + S.acak(i) * 107, 4, '#626a96');
    // Satu sambaran merambat ke bawah lalu meredup tanpa berkedip.
    g.save(); g.globalAlpha = kilat; g.beginPath(); g.rect(0, 0, 1080, 305 + 990 * S.halus(u / .23)); g.clip();
    const petir = [[710, 294], [510, 541], [565, 551], [410, 756], [588, 704], [481, 925], [519, 916], [348, 1230]];
    for (const [l, c] of [[78, 'rgba(160,206,255,.22)'], [36, '#a1c7fa'], [15, '#ffffff']]) {
      garis(g, petir, l, c); garis(g, [[511, 542], [379, 590], [359, 667], [185, 749]], l * .38, c);
      garis(g, [[553, 775], [684, 811], [759, 936], [783, 917], [922, 1081]], l * .46, c);
    }
    g.restore();
    for (let i = 0; i < 6; i++) awan(g, i * 287 - 170 - u * 117, 178 + S.acak(i + 32) * 93, 4.4, malam ? '#2d3059' : '#404c72');
    for (let i = 0; i < 6; i++) {
      const x = i * 273 - 252, y = 1184 + S.acak(i) * 145;
      g.fillStyle = '#373456'; g.fillRect(x, y, 279, 1920 - y);
      g.beginPath(); g.moveTo(x - 32, y); g.lineTo(x + 135, y - 119); g.lineTo(x + 310, y); g.closePath(); isi(g, '#433650', G);
      kotak(g, x + 83, y + 42, 100, 130, 5); isi(g, i % 3 ? '#ffd486' : '#646080', G);
      garis(g, [[x + 133, y + 42], [x + 133, y + 172]], G); garis(g, [[x + 83, y + 108], [x + 183, y + 108]], G);
    }
    g.beginPath(); g.moveTo(-20, 1400); g.lineTo(173, 1328); g.lineTo(805, 1565); g.lineTo(1100, 1396); g.lineTo(1100, 1930); g.lineTo(-20, 1930); isi(g, '#201e39', G);
    for (let i = 0; i < 110; i++) {
      const y = (S.acak(i) * 2130 + t * (i % 2 ? 900 : 1330)) % 2130 - 160, x = S.acak(i + 127) * 1800 - 80 - y * .33;
      garis(g, [[x, y], [x - 22, y + 66]], i % 2 ? 3 : 5, 'rgba(207,233,255,.37)');
    }
  };

  // Benda kecil memakai gambar yang sama seperti di tangan tokoh, di atas meja kayu.
  const detailBenda = (g, jenis, u, malam, t) => {
    g.fillStyle = gradasi(g, 0, 0, 1080, 1920, malam ? '#31324d' : '#ac674d', malam ? '#786279' : '#e8ad76', '#442c40');
    g.fillRect(0, 0, 1080, 1920);
    for (let i = -1; i < 12; i++) {
      const y = 192 * i - u * 28;
      garis(g, [[0, y], [1080, y + 74]], 8, 'rgba(36,19,40,.3)');
      garis(g, [[0, y + 7], [1080, y + 81]], 5, 'rgba(255,242,188,.2)');
    }
    pendar(g, 440 + u * 130, 720, 730, malam ? '#b8c9e086' : '#ffdfa8b0');
    const z = jenis === 'payung' ? 1.32 : jenis === 'sapu' ? 2.6 : 3.95;
    const dy = { payung: 245, belanja: -60, rantang: -44, piring: 24, paket: 25, mik: 12 }[jenis] ?? 46;
    g.translate(510 + u * 60, 805); g.rotate(-.1 + .06 * u); g.scale(z, z);
    g.shadowColor = 'rgba(25,15,33,.52)'; g.shadowOffsetY = 12;
    S.gambarBenda(g, jenis, 0, dy, t, 1);
  };

  S.gambarDetail = (g, jenis, u, ad, t, tokoh) => {
    const malam = ad.waktu === 'malam', z = 1 + .09 * u;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.translate(540, 810); g.scale(z, z); g.translate(-540, -810);
    if (jenis === 'langkah') detailLangkah(g, u, malam);
    else if (jenis === 'pintu') detailPintu(g, u, malam);
    else if (jenis === 'petir') detailPetir(g, u, malam, t);
    else if (jenis === 'cermin' || jenis === 'bayangan') detailCermin(g, u, malam, t, tokoh, jenis === 'bayangan');
    else detailBenda(g, jenis, u, malam, t);
    g.restore();
  };
  // Bagian latar yang menutupi tokoh. Hanya jendela: tokohnya mengintip dari dalam rumah.
  S.gambarDepan = (g, latar, waktu, t) => {
    if (latar !== 'jendela') return; g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; const x = 60, y = 500, l = 960, h = 640;
    g.beginPath(); g.rect(X0, -1200, LB, 4200); g.roundRect(x, y, l, h, 10); g.fillStyle = '#e3c9a4'; g.fill('evenodd');
    g.save(); g.beginPath(); g.rect(X0, -1200, LB, 4200); g.roundRect(x, y, l, h, 10); g.clip('evenodd'); for (let i = 0; i < 40; i++) garis(g, [[X0, -700 + i * 82], [X1, -700 + i * 82]], 4, '#d3b58b'); for (const [u, v] of [[-300, 240], [1180, 330], [300, 1400], [900, 1330], [-420, 1200], [1500, 1100]]) for (let i = 0; i < 3; i++) { kotak(g, u + (i % 2) * 40, v + i * 38, 90, 30, 6); g.fillStyle = '#cfa87a'; g.fill(); } g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, l, h, 10); g.clip(); for (const s of [0, 1]) { const q = Math.sin(t * .9 + s) * 7, a = s ? x + l + 10 : x - 10, b = s ? x + l - 120 + q : x + 120 + q; g.beginPath(); g.moveTo(a, y - 10); g.lineTo(b + (s ? -26 : 26), y - 10); g.quadraticCurveTo(b + (s ? 12 : -12), y + h * .55, b, y + h + 10); g.lineTo(a, y + h + 10); g.closePath(); isi(g, '#d9627e', G); for (const k of [.35, .7]) { const u = a + (b - a) * k; garis(g, [[u, y], [u + (s ? 5 : -5), y + h]], 6, '#b8476a'); } } g.restore();
    kotak(g, x, y, l, h, 10); g.strokeStyle = INK; g.lineWidth = 46; g.stroke(); g.strokeStyle = '#8c5a3c'; g.lineWidth = 28; g.stroke(); garis(g, [[540, y], [540, y + h]], 22); garis(g, [[540, y + 8], [540, y + h - 8]], 8, '#8c5a3c');
    kotak(g, x - 60, y + h + 10, l + 120, 54, 10); isi(g, '#a9674a', G); pot(g, 210, y + h + 14, .8, '#ff8fa3'); pot(g, 880, y + h + 14, .72, '#ffd84d');
    garis(g, [[x - 80, y - 60], [x + l + 80, y - 60]], 40); garis(g, [[x - 74, y - 60], [x + l + 74, y - 60]], 24, '#d1603d'); g.restore();
  };
  const LUAR = ['kampung', 'warung', 'taman', 'teras', 'pasar', 'posronda'];
  // Warna suasana dikalikan ke seluruh gambar, sesudah tokoh, supaya semuanya menyatu.
  S.suasana = (g, latar, waktu, W, H) => {
    if (!['studio', 'maya', 'server', 'panggung'].includes(latar)) { // yang lain punya cahaya sendiri
      const luar = LUAR.includes(latar); g.save();
      if (waktu === 'sore') { g.globalCompositeOperation = 'multiply'; const d = g.createLinearGradient(0, 0, W, H); d.addColorStop(0, '#fff0c2'); d.addColorStop(.6, '#ffc99a'); d.addColorStop(1, '#f0a184'); g.fillStyle = d; g.fillRect(0, 0, W, H); }
      if (waktu === 'malam') { g.globalCompositeOperation = 'multiply'; const d = g.createRadialGradient(W * .5, H * .42, W * .1, W * .5, H * .46, H * .66); d.addColorStop(0, luar ? '#d6daf8' : '#fff0d6'); d.addColorStop(1, luar ? '#6a72b4' : '#7b78b0'); g.fillStyle = d; g.fillRect(0, 0, W, H); }
      g.restore();
    }
    const v = g.createRadialGradient(W / 2, H * .46, H * .3, W / 2, H * .5, H * .68); v.addColorStop(0, 'rgba(30,18,40,0)'); v.addColorStop(1, 'rgba(30,18,40,.4)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
