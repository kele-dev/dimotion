// dimotion: gambar sisipan penuh layar dan warna suasana. Latar adegannya sendiri digambar tempat.js dari resep.
(function (root) {
  const S = root.dimotion, { isi, lingkar, garis, kotak } = S.alat, INK = S.INK, gelap = S.gelap, terang = S.terang, L = 1290, PI = Math.PI;
  const G = 8; // tebal garis latar, sedikit lebih tipis dari tokoh
  const awan = (g, x, y, s, w) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = w; g.beginPath(); g.ellipse(0, 0, 90, 34, 0, 0, 7); g.ellipse(-50, -14, 44, 36, 0, 0, 7); g.ellipse(24, -30, 58, 48, 0, 0, 7); g.fill(); g.restore(); };
  const pot = (g, x, y, s, w) => { g.save(); g.translate(x, y); g.scale(s, s); for (const [a, l] of [[-1.0, 110], [-.5, 150], [0, 175], [.5, 150], [1.0, 110]]) { g.save(); g.translate(0, -70); g.rotate(a); g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-34, -l * .6, 0, -l); g.quadraticCurveTo(34, -l * .6, 6, 0); g.closePath(); isi(g, a % 1 ? '#5fae74' : '#4c9a68', G); g.restore(); } g.beginPath(); g.moveTo(-52, -78); g.lineTo(52, -78); g.lineTo(40, 0); g.lineTo(-40, 0); g.closePath(); isi(g, w || '#e8875a', G); g.restore(); };
  const jendela = (g, x, y, w, h, waktu, t, o) => {
    o = o || {}; g.save(); kotak(g, x, y, w, h, 10); g.save(); g.clip(); const c = { siang: ['#a5ddf2', '#e2f5f8'], sore: ['#f79d6b', '#ffe3a3'], malam: ['#222a55', '#4d5391'] }[waktu], d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, c[0]); d.addColorStop(1, c[1]); g.fillStyle = d; g.fillRect(x, y, w, h);
    if (waktu === 'malam') { lingkar(g, x + w * .7, y + h * .26, 26); g.fillStyle = '#fff1b8'; g.fill(); } else awan(g, x + w * .4 + Math.sin(t * .2) * 30, y + h * .3, .6, 'rgba(255,255,255,.85)');
    if (o.kota) for (let i = 0; i < 6; i++) { const bw = w / 5, bh = h * (.28 + S.acak(i + 3) * .34); g.fillStyle = waktu === 'malam' ? '#343a6b' : gelap(c[0], .3); g.fillRect(x + i * bw - 10, y + h - bh, bw * .84, bh); g.fillStyle = waktu === 'malam' ? '#ffd84d' : terang(c[0], .4); for (let r = 0; r < 4; r++) g.fillRect(x + i * bw + 4 + (r % 2) * 24, y + h - bh + 18 + (r >> 1) * 34, 12, 16); }
    g.restore(); kotak(g, x, y, w, h, 10); isi(g, null, G + 3); garis(g, [[x + w / 2, y], [x + w / 2, y + h]], G); if (!o.kota) garis(g, [[x, y + h * .5], [x + w, y + h * .5]], G);
    if (o.tirai) for (const s of [0, 1]) { const q = Math.sin(t * .9 + s) * 7, a = s ? x + w + 36 : x - 36, b = s ? x + w * .72 + q : x + w * .28 + q; g.beginPath(); g.moveTo(a, y - 26); g.lineTo(s ? x + w * .62 : x + w * .38, y - 26); g.quadraticCurveTo(b, y + h * .5, s ? x + w * .86 : x + w * .14, y + h + 40); g.lineTo(a, y + h + 40); g.closePath(); isi(g, o.tirai, G); }
    if (o.tirai) garis(g, [[x - 60, y - 30], [x + w + 60, y - 30]], 16); g.restore();
  };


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

  const detailPintu = (g, u, malam, t, teks, variasi) => {
    const s = String(teks || ''), terkunci = /kunci|terkunci|gembok|macet|gedor|digedor|ketuk|diketuk|(tak|tidak|nggak|gak) bisa dibuka/i.test(s);
    const terbuka = !terkunci && /setengah terbuka|sedikit terbuka|masih terbuka|terkuak|celah pintu/i.test(s) && !/tertutup|rapat|banting|dibanting|menutup/i.test(s);
    const banting = !terkunci && !terbuka && /banting|dibanting|tutup|tertutup|menutup/i.test(s);
    const buka = terkunci ? 0 : terbuka ? .42 + .12 * S.halus(u) : banting ? 1 - S.halus(u / .45) : S.halus((u - .32) / .65);
    const getar = terkunci ? Math.sin(u * 46) * (1 - u) * 7 : banting && u > .4 && u < .68 ? Math.sin((u - .4) * 58) * (1 - (u - .4) / .28) * 14 : 0;
    const putar = terkunci ? Math.sin(u * 30) * .28 * (1 - u * .4) : terbuka || banting ? 0 : S.halus((u - .07) / .33) - S.halus((u - .56) / .38);
    const lengkungGaya = (variasi | 0) % 2 === 1;
    const kayu1 = lengkungGaya ? '#3d2830' : '#633247', kayu2 = lengkungGaya ? '#6f4a3a' : '#c1774e', kayu3 = lengkungGaya ? '#4f3229' : '#93452e';
    g.fillStyle = terbuka && malam ? gradasi(g, 615, 0, 865, 0, '#141a30', '#070914') : gradasi(g, 615, 0, 865, 0, malam ? '#6ea3c9' : '#ffecb2', malam ? '#0c1126' : '#734759'); g.fillRect(0, 0, 1080, 1920);
    for (const [x, w, c] of [[840, 250, lengkungGaya ? '#4a353e' : '#684058'], [874, 174, lengkungGaya ? '#7d5642' : '#b36a47'], [910, 90, lengkungGaya ? '#5c3c2f' : '#884730']]) { kotak(g, x, -10, w, 1940); isi(g, c, G); }
    g.save(); g.translate(640 - 142 * buka + getar, 786); g.scale(1 - .075 * buka, 1 + .05 * buka);
    kotak(g, -800, -850, 990, 2050); isi(g, gradasi(g, -600, -450, 190, 480, kayu1, kayu2, kayu3), 12);
    if (lengkungGaya) {
      for (let x = -680; x <= 100; x += 156) garis(g, [[x, -850], [x, 1200]], 10, '#2c1c21');
      for (const y of [-310, 620]) { kotak(g, -780, y, 890, 68, 18); isi(g, '#2e2a38', 9); for (const x of [-620, -340, -60]) { lingkar(g, x, y + 34, 13); isi(g, '#706a7c', 5); } }
    } else for (const y of [-970, 453]) {
      kotak(g, -750, y, 810, 780, 30); isi(g, '#7d3c32', 11); kotak(g, -720, y + 30, 750, 720, 14); isi(g, '#a75639', G);
      garis(g, [[-690, y + 732], [15, y + 732], [15, y + 52]], 10, '#e8a66a');
    }
    for (const x of [138, 157]) garis(g, [[x, -800], [x, 1150]], 6, '#3f2228');
    if (buka > .02) garis(g, [[180, -800], [180, 1150]], 10, malam ? '#9fd1f5' : '#ffdd99');
    kotak(g, -103, -169, 208, 502, 95); isi(g, '#4b2926', 12); kotak(g, -98, -184, 196, 502, 94); isi(g, kuningan(g, -130, -138, 120, 290), G);
    kotak(g, -76, -161, 152, 456, 76); isi(g, null, 5);
    for (const y of [-128, 260]) { lingkar(g, 0, y, 12); isi(g, '#edb75e', 5); garis(g, [[-6, y + 5], [6, y - 5]], 5); }
    lingkar(g, 0, 148, 29); isi(g, INK, 0); g.beginPath(); g.moveTo(-10, 152); g.lineTo(-22, 212); g.lineTo(22, 212); g.lineTo(10, 152); isi(g, INK, 0);
    if (terkunci) { kotak(g, -42, 118, 218, 60, 18); isi(g, '#524b5e', 9); lingkar(g, 136, 148, 18); isi(g, '#cfd6e4', 6); }
    lingkar(g, 0, 0, 85); isi(g, kuningan(g, 0, -92, 0, 94), G);
    g.rotate(-putar * .49);
    kotak(g, -381, 2, 420, 87, 43); isi(g, 'rgba(38,20,40,.38)', 0);
    kotak(g, -407, -44, 438, 88, 44); isi(g, kuningan(g, 0, -44, 0, 44), 10);
    garis(g, [[-369, -22], [-173, -22]], 9, '#fffcda');
    for (const x of [-338, -319]) garis(g, [[x, -38], [x, 38]], 6, '#93522d');
    lingkar(g, 0, 0, 57); isi(g, kuningan(g, -50, -44, 43, 50), G); lingkar(g, -19, -22, 12, 7, -.6); isi(g, '#fffadd', 0);
    g.restore();
    if (buka > .02) pendar(g, 805 - 125 * buka, 680, 470, terbuka && malam ? `rgba(120,160,210,${.08 + .1 * buka})` : malam ? `rgba(155,205,245,${.12 + .22 * buka})` : `rgba(255,221,151,${.1 + .21 * buka})`);
  };

  const detailLonceng = (g, u, malam, t, teks) => {
    const ramai = /bunyi|berbunyi|tarik|menarik|dentang|dering|goyang|suara|panggil/i.test(String(teks || ''));
    const ayun = ramai ? Math.sin(u * 22) * .28 * (1 - u * .3) : Math.sin(t * 2.1) * .06;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#181c36' : '#5f463c', malam ? '#2f3860' : '#9c7864', '#181322'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 0, 1100, 190, 0); isi(g, '#4a2e25', 12);
    pendar(g, 540, 740, 620, malam ? 'rgba(170,210,255,.22)' : 'rgba(255,232,168,.35)');
    g.save(); g.translate(540, 175); g.rotate(ayun);
    kotak(g, -22, -20, 44, 245, 16); isi(g, '#b88f5a', 10);
    for (let y = 10; y < 210; y += 34) garis(g, [[-20, y], [20, y + 18]], 7, '#6b4d2e');
    lingkar(g, 0, 232, 48); isi(g, kuningan(g, -40, 190, 40, 270), 10);
    g.beginPath(); g.moveTo(-78, 250); g.bezierCurveTo(-180, 275, -172, 540, -310, 740); g.lineTo(310, 740); g.bezierCurveTo(172, 540, 180, 275, 78, 250); g.closePath();
    isi(g, kuningan(g, -260, 280, 260, 740), 12);
    kotak(g, -330, 725, 660, 86, 40); isi(g, kuningan(g, -320, 725, 320, 810), 12);
    garis(g, [[-110, 340], [-190, 640]], 20, 'rgba(255,250,210,.55)');
    garis(g, [[-250, 768], [250, 768]], 10, '#854c25');
    lingkar(g, Math.sin(u * 22) * (ramai ? 72 : 12), 840, 56); isi(g, '#6a4424', 10);
    garis(g, [[0, 880], [Math.sin(t * 3) * 18, 1750]], 16, '#c7a474');
    g.restore();
    if (ramai) for (let i = 0; i < 3; i++) {
      const k = (u * 2.5 + i * .33) % 1;
      g.save(); g.globalAlpha = (1 - k) * .65; g.strokeStyle = malam ? '#cde8ff' : '#fff0b3'; g.lineWidth = 10;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(540 + s * (260 + k * 210), 910, 80 + k * 140, s > 0 ? -.65 : PI - .65, s > 0 ? .65 : PI + .65); g.stroke(); }
      g.restore();
    }
  };

  const detailJam = (g, u, malam, t, teks) => {
    const s = String(teks || ''), mj = /jam (\d{1,2})/i.exec(s), jam = /tengah malam/i.test(s) ? 12 : mj ? (+mj[1] % 12 || 12) : 12;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#2b243d' : '#8b6454', malam ? '#43385c' : '#c99b7b', '#1b1322'); g.fillRect(0, 0, 1080, 1920);
    for (let x = 0; x < 1080; x += 135) { g.fillStyle = 'rgba(255,245,215,.06)'; g.fillRect(x, 0, 64, 1920); }
    pendar(g, 540, 790, 560, malam ? 'rgba(255,222,160,.18)' : 'rgba(255,240,190,.3)');
    kotak(g, 330, 1080, 420, 640, 28); isi(g, '#4f2c22', 12);
    g.save(); g.translate(540, 1140); g.rotate(Math.sin(t * 3.14) * .22); garis(g, [[0, 0], [0, 340]], 16, '#c79748'); lingkar(g, 0, 360, 76); isi(g, kuningan(g, -60, 300, 60, 420), 10); g.restore();
    lingkar(g, 540, 780, 388); isi(g, '#573124', 14); lingkar(g, 540, 780, 340); isi(g, kuningan(g, 260, 480, 820, 1080), 10);
    lingkar(g, 540, 780, 296); isi(g, '#fff6e0', 9);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; garis(g, [[540 + Math.sin(a) * 230, 780 - Math.cos(a) * 230], [540 + Math.sin(a) * 268, 780 - Math.cos(a) * 268]], i % 3 ? 9 : 16, INK); }
    const aJam = (jam % 12) * PI / 6, aMenit = u * .28;
    garis(g, [[540, 780], [540 + Math.sin(aJam) * 150, 780 - Math.cos(aJam) * 150]], 20, INK);
    garis(g, [[540, 780], [540 + Math.sin(aMenit) * 218, 780 - Math.cos(aMenit) * 218]], 14, INK);
    const aDetik = Math.floor(t * 2) * PI / 30;
    garis(g, [[540, 780], [540 + Math.sin(aDetik) * 240, 780 - Math.cos(aDetik) * 240]], 7, '#d1495b');
    lingkar(g, 540, 780, 22); isi(g, '#d1495b', 6);
  };

  const detailGerbang = (g, u, malam, t, teks) => {
    const kunci = /kunci|gembok|tutup/i.test(String(teks || '')), buka = kunci ? 0 : S.halus((u - .25) / .65);
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#121833' : '#7ea8cc', malam ? '#2b3460' : '#dfeef5', '#15192e'); g.fillRect(0, 0, 1080, 1920);
    if (malam) { lingkar(g, 820, 280, 96); g.fillStyle = '#fff3be'; g.fill(); }
    for (const [x, w] of [[0, 130], [950, 130]]) { kotak(g, x, 0, w, 1920, 0); isi(g, '#575266', 10); }
    for (const s of [-1, 1]) {
      g.save(); g.translate(s < 0 ? 130 : 950, 960); g.scale(1 - buka * .35, 1);
      for (let i = 0; i < 4; i++) { const x = s < 0 ? 50 + i * 98 : -50 - i * 98; kotak(g, x - 14, -760, 28, 1600, 8); isi(g, '#252432', 8); g.beginPath(); g.moveTo(x - 24, -740); g.lineTo(x, -830); g.lineTo(x + 24, -740); g.closePath(); isi(g, '#252432', 7); }
      for (const y of [-460, 420]) { kotak(g, s < 0 ? 0 : -410, y, 410, 38, 8); isi(g, '#2e2c3d', 8); }
      g.restore();
    }
    if (kunci) {
      g.save(); g.translate(540, 940 + Math.sin(u * 26) * (1 - u) * 10);
      for (let i = -3; i <= 3; i++) { lingkar(g, i * 44, Math.abs(i) * 5, 34, 18); isi(g, null, 14); g.strokeStyle = '#9aa3b8'; g.lineWidth = 7; g.stroke(); }
      S.gambarBenda(g, 'gembok', 0, 150, t, 1);
      g.restore();
    }
  };

  const detailSenter = (g, u, malam, t, teks) => {
    const s = String(teks || ''), pakaiHp = /\b(hp|ponsel|handphone)\b/i.test(s), padam = /\b(mati(?:kan|in)?|padam(?:kan)?|tutup)\s+senter/i.test(s);
    const mul = padam ? Math.max(0, 1 - u * 2.8) : 1;
    const sapu = Math.sin(u * PI * 1.4 - .4) * 280;
    g.fillStyle = '#0e1120'; g.fillRect(0, 0, 1080, 1920);
    if (mul > .01) {
      g.save(); const bx = 540 + sapu, by = 610 + Math.cos(u * PI) * 80;
      const d = g.createRadialGradient(bx, by, 40, bx, by, 540);
      d.addColorStop(0, `rgba(255,248,200,${.88 * mul})`); d.addColorStop(.55, `rgba(180,210,255,${.32 * mul})`); d.addColorStop(1, 'rgba(14,17,32,0)');
      g.fillStyle = d; g.fillRect(0, 0, 1080, 1920);
      g.beginPath(); g.moveTo(540, 1380); g.lineTo(bx - 390, by - 120); g.lineTo(bx + 390, by - 120); g.closePath();
      g.fillStyle = `rgba(255,246,195,${.2 * mul})`; g.fill();
      for (let i = 0; i < 18; i++) { const x = bx + (S.acak(i * 3) - .5) * 620, y = by + (S.acak(i * 7) - .5) * 420 + Math.sin(t * 2 + i) * 18; g.globalAlpha = (.45 + .4 * Math.sin(t * 3 + i)) * mul; lingkar(g, x, y, 5 + S.acak(i) * 5); g.fillStyle = '#fffce0'; g.fill(); }
      g.restore();
    }
    g.save(); g.translate(540, 1460); g.rotate(sapu * .0007);
    if (pakaiHp) { g.scale(2.8, 2.8); S.gambarBenda(g, 'hp', 0, 40, t, 1); }
    else {
      // Badan senter menghadap ke atas selaras dengan sorot utama (tanpa kerucut ganda).
      kotak(g, -66, -18, 132, 236, 30); isi(g, '#4a5478', 12);
      g.beginPath(); g.moveTo(-66, -8); g.lineTo(-108, -112); g.lineTo(108, -112); g.lineTo(66, -8); g.closePath(); isi(g, '#8d99ae', 12);
      kotak(g, -114, -138, 228, 34, 12); isi(g, mul > .05 ? '#fff6c2' : '#9aa3b8', 10);
      kotak(g, -22, 42, 44, 62, 12); isi(g, '#e5533d', 8);
      garis(g, [[-34, 138], [34, 138]], 8, '#2d3550'); garis(g, [[-34, 166], [34, 166]], 8, '#2d3550');
    }
    g.restore();
  };

  const detailLilin = (g, u, malam, t, teks) => {
    const padam = /mati|padam|tiup|ditiup/i.test(String(teks || '')), hidupApi = !padam || u < .42;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#12101f', malam ? '#261e36' : '#4a3638', '#140f1c'); g.fillRect(0, 0, 1080, 1920);
    if (hidupApi) { const kuat = .62 + Math.sin(t * 17) * .08; pendar(g, 540, 700, 680, `rgba(255,180,75,${kuat})`); }
    kotak(g, -10, 1340, 1100, 600, 0); isi(g, '#4f2c22', 12);
    kotak(g, 430, 820, 220, 520, 24); isi(g, '#f7ebd2', 12);
    for (const [x, h] of [[455, 110], [505, 175], [585, 130]]) { kotak(g, x, 822, 34, h, 17); isi(g, '#fff6e3', 0); }
    garis(g, [[540, 820], [540, 760]], 12, '#3a2c2c');
    if (hidupApi) {
      const f = Math.sin(t * 13) * 20;
      g.beginPath(); g.moveTo(540, 768); g.bezierCurveTo(475, 710, 495, 570, 540 + f, 490); g.bezierCurveTo(585, 570, 605, 710, 540, 768); g.closePath(); isi(g, '#ff9d2e', 8);
      lingkar(g, 540 + f * .35, 676, 26, 48); g.fillStyle = '#fff5b0'; g.fill();
    } else {
      for (let i = 0; i < 6; i++) { const y = 730 - ((u - .42) * 580 + i * 70); g.globalAlpha = Math.max(0, .55 - i * .08); lingkar(g, 540 + Math.sin(y * .03 + t * 2) * 42, y, 22 + i * 16, 18 + i * 12); g.fillStyle = '#d4d8e8'; g.fill(); }
      g.globalAlpha = 1;
    }
  };

  const detailJendela = (g, u, malam, t, teks) => {
    const sosok = /bayangan|sosok|intip|mengintip|wajah|orang/i.test(String(teks || ''));
    g.fillStyle = malam ? '#312b4a' : '#d1a384'; g.fillRect(0, 0, 1080, 1920);
    jendela(g, 140, 290, 800, 1040, malam ? 'malam' : 'siang', t, { tirai: malam ? '#6d4558' : '#d1495b' });
    if (sosok) {
      g.save(); g.beginPath(); g.rect(140, 290, 800, 1040); g.clip();
      const x = 1040 - S.halus(u / .85) * 620;
      g.globalAlpha = .86; lingkar(g, x, 790, 96, 114); g.fillStyle = '#121324'; g.fill();
      g.beginPath(); g.moveTo(x - 170, 1340); g.quadraticCurveTo(x - 150, 920, x, 900); g.quadraticCurveTo(x + 150, 920, x + 170, 1340); g.closePath(); g.fill();
      g.restore();
    }
    kotak(g, 80, 1325, 920, 62, 16); isi(g, '#8c5a3c', 11);
  };

  const detailSandal = (g, u, malam, t, teks) => {
    const geser = /seret|jalan|gerak|pindah/i.test(String(teks || '')) ? S.halus(u) * 140 : 0;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#2b2f4d' : '#8a5d47', malam ? '#4f5278' : '#c9976d', '#241b2c'); g.fillRect(0, 0, 1080, 1920);
    for (let y = 0; y < 1920; y += 220) { garis(g, [[0, y], [1080, y]], 9, '#2b2033'); garis(g, [[0, y + 8], [1080, y + 8]], 5, 'rgba(255,240,200,.2)'); }
    pendar(g, 540, 850, 640, malam ? 'rgba(170,210,255,.26)' : 'rgba(255,235,180,.4)');
    for (const [dx, dy, rot, c] of [[-170 + geser, -60, -.18, '#3f8a7c'], [150, 90, .24, '#3f8a7c']]) {
      g.save(); g.translate(540 + dx, 840 + dy); g.rotate(rot);
      lingkar(g, 18, 22, 108, 236); g.fillStyle = 'rgba(18,10,24,.36)'; g.fill();
      lingkar(g, 0, 0, 104, 228); isi(g, c, 12);
      garis(g, [[0, -102], [-76, 42]], 26, '#fff3dc'); garis(g, [[0, -102], [76, 42]], 26, '#fff3dc');
      garis(g, [[0, -102], [-76, 42]], 10, '#d1495b'); garis(g, [[0, -102], [76, 42]], 10, '#d1495b');
      g.restore();
    }
  };

  const detailFoto = (g, u, malam, t, teks) => {
    const retak = /retak|pecah|jatuh|sob/i.test(String(teks || ''));
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#2f2940' : '#b88664', malam ? '#4f4363' : '#e0b894', '#2b2033'); g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(540, 810); g.rotate(retak ? -.12 - S.halus(u) * .08 : -.04);
    kotak(g, -300, -390, 628, 808, 24); isi(g, 'rgba(18,10,24,.4)', 0);
    kotak(g, -310, -400, 620, 800, 22); isi(g, '#5e3828', 14);
    kotak(g, -248, -338, 496, 676, 8); isi(g, '#ede2cf', 10);
    kotak(g, -220, -310, 440, 620, 4); isi(g, malam ? '#6c768f' : '#c9d7e0', 6);
    lingkar(g, -70, -40, 74, 88); isi(g, '#4f4659', 8); lingkar(g, 82, 0, 68, 82); isi(g, '#66586e', 8);
    g.beginPath(); g.moveTo(-210, 310); g.quadraticCurveTo(-180, 60, -70, 50); g.quadraticCurveTo(30, 60, 40, 310); g.closePath(); isi(g, '#393245', 8);
    g.beginPath(); g.moveTo(-20, 310); g.quadraticCurveTo(0, 90, 82, 82); g.quadraticCurveTo(190, 90, 210, 310); g.closePath(); isi(g, '#52475e', 8);
    garis(g, [[-190, -280], [20, -80]], 26, 'rgba(255,255,255,.28)');
    if (retak) { garis(g, [[-180, -300], [-30, -40], [40, 120], [180, 290]], 11, '#ffffff'); garis(g, [[-30, -40], [140, -170]], 7, '#ffffff'); }
    g.restore();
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

  const bacaBentuk = teks => {
    if (typeof teks !== 'string') return null;
    const p = teks.trim().toLowerCase().split(/\s+/), jenis = p.shift(), angka = v => /^-?(\d+\.?\d*|\.\d+)$/.test(v) ? Math.min(150, Math.max(-50, +v)) : NaN, pts = [];
    if (jenis === 'kotak' || jenis === 'bulat') { const n = p.splice(0, 4).map(angka); if (n.length < 4 || n.some(Number.isNaN)) return null; pts.push(...n); }
    else if (jenis === 'segi' || jenis === 'garis') { while (p.length && p[0].includes(',')) { const n = p.shift().split(',').map(angka); if (n.length !== 2 || n.some(Number.isNaN)) return null; pts.push(n); } if (pts.length < (jenis === 'segi' ? 3 : 2)) return null; }
    else return null;
    const warna = p.join(' '); return S.PALET && Object.prototype.hasOwnProperty.call(S.PALET, warna) ? { jenis, pts, c: S.PALET[warna] } : null;
  };
  const detailKustom = (g, u, malam, t, sorot) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#181930' : '#6c524a', malam ? '#393259' : '#b88b6d', '#181224'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 1180, 1100, 750, 0); isi(g, gradasi(g, 0, 1180, 0, 1920, malam ? '#262136' : '#6e4b3a', malam ? '#161221' : '#3d281f'), 0);
    garis(g, [[-10, 1180], [1090, 1180]], 10, malam ? '#43385c' : '#9c6e54');
    garis(g, [[-10, 1235], [1090, 1235]], 4, 'rgba(255,255,255,.06)');
    garis(g, [[-10, 1340], [1090, 1340]], 5, 'rgba(0,0,0,.18)');
    pendar(g, 540, 820, 680, malam ? 'rgba(175,212,255,.26)' : 'rgba(255,235,180,.38)');
    const gerak = sorot.gerak || 'zoom';
    const sc = gerak === 'zoom' ? 1 + .14 * u : 1.04;
    const dx = gerak === 'pan' ? -36 + 72 * u : gerak === 'getar' ? Math.sin(t * 28) * 6 : 0;
    const dy = gerak === 'getar' ? Math.cos(t * 23) * 4 : 0;
    lingkar(g, 540 + dx, 1184, 240 * sc, 42 * sc); g.fillStyle = 'rgba(12,7,20,.46)'; g.fill();
    pendar(g, 540 + dx, 820 + dy, 360 * sc, malam ? 'rgba(180,218,255,.18)' : 'rgba(255,240,196,.24)');
    g.save(); g.translate(540 + dx, 820 + dy); g.scale(sc, sc);
    const bayang = 'rgba(18,10,24,.45)';
    g.shadowColor = bayang; g.shadowOffsetY = 14;
    const S0 = 6.6;
    for (const teks of (sorot.bentuk || []).slice(0, 10)) {
      const b = bacaBentuk(teks); if (!b) continue;
      if (b.jenis === 'kotak') {
        const [x, y, w, h] = b.pts, rx = (x - 50) * S0, ry = (y - 50) * S0, rw = Math.max(0, w) * S0, rh = Math.max(0, h) * S0;
        kotak(g, rx, ry, rw, rh, 10); isi(g, rw > 20 && rh > 20 ? gradasi(g, rx, ry, rx, ry + rh, terang(b.c, .16), b.c, gelap(b.c, .16)) : b.c, 10);
        if (rw >= 60 && rh >= 50) { g.shadowColor = 'transparent'; garis(g, [[rx + 14, ry + 12], [rx + rw - 14, ry + 12]], 6, 'rgba(255,255,255,.22)'); g.shadowColor = bayang; }
      } else if (b.jenis === 'bulat') {
        const [x, y, w, h] = b.pts, cx = (x - 50) * S0, cy = (y - 50) * S0, rx = Math.abs(w) * S0 * .5, ry = Math.abs(h) * S0 * .5;
        lingkar(g, cx, cy, rx, ry); isi(g, ry > 10 ? gradasi(g, cx, cy - ry, cx, cy + ry, terang(b.c, .18), b.c, gelap(b.c, .18)) : b.c, 10);
        if (rx >= 28 && ry >= 28) { g.shadowColor = 'transparent'; g.save(); g.translate(cx - rx * .28, cy - ry * .28); g.rotate(-.35); lingkar(g, 0, 0, rx * .24, ry * .15); g.fillStyle = 'rgba(255,255,255,.24)'; g.fill(); g.restore(); g.shadowColor = bayang; }
      } else if (b.jenis === 'segi') {
        const q = b.pts.map(([x, y]) => [(x - 50) * S0, (y - 50) * S0]);
        let minY = Infinity, maxY = -Infinity; for (const [, py] of q) { if (py < minY) minY = py; if (py > maxY) maxY = py; }
        g.beginPath(); q.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
        isi(g, maxY - minY > 20 ? gradasi(g, 0, minY, 0, maxY, terang(b.c, .14), b.c, gelap(b.c, .14)) : b.c, 10);
      } else {
        const q = b.pts.map(([x, y]) => [(x - 50) * S0, (y - 50) * S0]);
        garis(g, q, 24, INK);
        g.shadowColor = 'transparent'; garis(g, q, 14, b.c); g.shadowColor = bayang;
      }
    }
    g.restore();
  };

  const detailMangkuk = (g, u, malam, t, teks) => {
    const kosong = /kosong|habis|bersih/i.test(String(teks || ''));
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#1f1c2e' : '#855845', malam ? '#39324f' : '#c9946e', '#1a1423'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 1020, 1100, 910, 0); isi(g, gradasi(g, 0, 1020, 0, 1920, malam ? '#3d2c2d' : '#9c6244', '#261a1d'), 0);
    garis(g, [[-10, 1020], [1090, 1020]], 10, malam ? '#614842' : '#d1986c');
    pendar(g, 540, 820, 620, malam ? 'rgba(180,210,255,.24)' : 'rgba(255,236,184,.36)');
    lingkar(g, 540, 1090, 290, 56); g.fillStyle = 'rgba(14,9,20,.45)'; g.fill();
    g.save(); g.translate(540, 860);
    g.beginPath(); g.moveTo(-285, -45); g.quadraticCurveTo(-265, 225, -125, 232); g.lineTo(125, 232); g.quadraticCurveTo(265, 225, 285, -45); g.closePath(); isi(g, '#fffaf0', 12);
    g.beginPath(); g.moveTo(-258, 70); g.quadraticCurveTo(0, 105, 258, 70); g.strokeStyle = '#d1495b'; g.lineWidth = 14; g.stroke();
    g.beginPath(); g.moveTo(-228, 128); g.quadraticCurveTo(0, 156, 228, 128); g.strokeStyle = '#4f9d69'; g.lineWidth = 9; g.stroke();
    kotak(g, -130, 220, 260, 34, 14); isi(g, '#e6dfd0', 10);
    lingkar(g, 0, -45, 285, 76); isi(g, kosong ? '#e9e2d4' : '#f2c15a', 12);
    if (kosong) {
      lingkar(g, 0, -45, 232, 54); isi(g, '#fffdf7', 0);
      garis(g, [[-120, -60], [-30, -76]], 14, 'rgba(255,255,255,.9)');
    } else {
      for (let i = -3; i <= 3; i++) {
        g.beginPath(); g.moveTo(i * 58 - 40, -46); g.bezierCurveTo(i * 58 - 20, -96, i * 58 + 20, -18, i * 58 + 44, -52);
        g.strokeStyle = '#f7e08a'; g.lineWidth = 18; g.stroke();
        g.strokeStyle = '#d49a3a'; g.lineWidth = 4; g.stroke();
      }
      for (const [x, y, c] of [[-90, -56, '#4f9d69'], [65, -62, '#d1495b'], [10, -40, '#4f9d69'], [-20, -68, '#d1495b']]) { lingkar(g, x, y, 16, 11); isi(g, c, 4); }
      for (let i = -1; i <= 1; i++) {
        const yOff = ((t * 55 + i * 70) % 180);
        g.globalAlpha = Math.max(0, .55 - yOff / 300);
        g.beginPath(); for (let k = 0; k <= 6; k++) { const yy = -120 - yOff - k * 34; g.lineTo(i * 115 + Math.sin(t * 2.5 + k + i) * 18, yy); }
        g.strokeStyle = '#f7fbff'; g.lineWidth = 14; g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  };

  const detailKardusMi = (g, u, malam, t, teks) => {
    const serpih = /serpihan|bumbu|sela|kosong|hilang/i.test(String(teks || ''));
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#1b192b' : '#7b5442', malam ? '#352f4d' : '#bf8d69', '#191322'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 1090, 1100, 840, 0); isi(g, malam ? '#2d2638' : '#7d503b', 0);
    pendar(g, 540, 840, 620, malam ? 'rgba(170,205,255,.22)' : 'rgba(255,232,175,.34)');
    g.save(); g.translate(540, 880);
    kotak(g, -300, -140, 600, 420, 12); isi(g, '#c9935a', 12);
    kotak(g, -270, -120, 540, 150, 6); isi(g, '#593c28', 10);
    // Sayap kardus terbuka
    g.beginPath(); g.moveTo(-300, -140); g.lineTo(-420, -280); g.lineTo(-20, -240); g.lineTo(0, -140); g.closePath(); isi(g, '#e0ac72', 11);
    g.beginPath(); g.moveTo(300, -140); g.lineTo(420, -280); g.lineTo(20, -240); g.lineTo(0, -140); g.closePath(); isi(g, '#d6a066', 11);
    // Bungkus mi di dalam kardus
    const warna = ['#d1495b', '#f6c445', '#4f9d69', '#e57b3c'];
    for (let i = 0; i < (serpih ? 3 : 4); i++) {
      g.save(); g.translate(-175 + i * 115, -130 + (i % 2) * 10); g.rotate((i - 1.5) * .05);
      kotak(g, -54, -125, 108, 175, 10); isi(g, warna[i % warna.length], 9);
      kotak(g, -40, -78, 80, 54, 8); isi(g, '#fff6df', 5);
      lingkar(g, 0, -51, 18, 12); isi(g, '#e09a38', 4);
      g.restore();
    }
    kotak(g, -296, -134, 592, 412, 10); isi(g, '#c9935a', 0);
    garis(g, [[-296, -134], [296, -134]], 10, '#6e4729');
    kotak(g, -110, 42, 220, 96, 8); isi(g, '#d1495b', 8);
    garis(g, [[-76, 90], [76, 90]], 12, '#fff3dc');
    if (serpih) for (const [x, y, r] of [[-240, 320, 11], [-150, 342, 8], [-60, 330, 13], [40, 355, 9], [160, 325, 12], [235, 348, 7]]) { lingkar(g, x, y, r, r * .7); isi(g, '#f2c15a', 4); }
    g.restore();
  };

  const detailKompor = (g, u, malam, t, teks) => {
    const mati = /kunci|gembok|mati|padam/i.test(String(teks || ''));
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#181a2b' : '#6c6878', malam ? '#2f334a' : '#a8a2b3', '#151320'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, 80, 740, 920, 620, 28); isi(g, '#3d3e4f', 12);
    kotak(g, 130, 790, 820, 380, 18); isi(g, '#52556b', 10);
    for (const bx of [360, 720]) {
      lingkar(g, bx, 960, 138, 62); isi(g, '#252430', 10);
      lingkar(g, bx, 956, 78, 34); isi(g, '#706e80', 8);
      if (!mati) {
        const fl = Math.sin(t * 16 + bx) * 8;
        for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(bx + Math.cos(a) * 66, 952 + Math.sin(a) * 26); g.quadraticCurveTo(bx + Math.cos(a) * 102, 875 + fl, bx + Math.cos(a) * 80, 922 + Math.sin(a) * 24); isi(g, '#5ce1ff', 0); }
        pendar(g, bx, 920, 180, 'rgba(92,225,255,.35)');
      }
      for (const a of [0, PI / 2, PI, PI * 1.5]) garis(g, [[bx + Math.cos(a) * 44, 960 + Math.sin(a) * 22], [bx + Math.cos(a) * 165, 960 + Math.sin(a) * 78]], 16, '#1f1d29');
    }
    for (const bx of [360, 720]) { lingkar(g, bx, 1265, 48); isi(g, '#23222e', 9); garis(g, [[bx, 1226], [bx, 1265]], 9, '#f5f7fa'); }
    if (mati) { g.save(); g.translate(540, 1220); g.scale(1.5, 1.5); S.gambarBenda(g, 'gembok', 0, 50, t, 1); g.restore(); }
  };

  const detailKipasAngin = (g, u, malam, t, teks) => {
    const mati = /\b(mati|padam|berhenti|diam|tak berputar|tidak berputar)\b/i.test(String(teks || ''));
    const sudut = mati ? .42 : t * 14;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#181e36' : '#6c8aa3', malam ? '#2b3659' : '#b7ccd9', malam ? '#101426' : '#4a5c6e'); g.fillRect(0, 0, 1080, 1920);
    if (malam) pendar(g, 540, 760, 620, 'rgba(145,195,245,.22)');
    kotak(g, -10, 1460, 1100, 480, 0); isi(g, malam ? '#1c2033' : '#5e4b45', 10);
    // Alas & tiang penyangga kipas angin berdiri
    lingkar(g, 540, 1520, 220, 56); isi(g, '#3d4559', 12);
    for (let i = 0; i < 4; i++) { kotak(g, 456 + i * 48, 1492, 30, 32, 6); isi(g, i === 0 ? '#e5533d' : '#cfd6e4', 5); }
    kotak(g, 512, 1020, 56, 480, 14); isi(g, '#7c879e', 11);
    kotak(g, 498, 960, 84, 92, 20); isi(g, '#4a546d', 11);
    // Sangkar kawat belakang
    lingkar(g, 540, 700, 336, 336); isi(g, malam ? '#1d243b' : '#2d3748', 14);
    lingkar(g, 540, 700, 304, 304); g.fillStyle = malam ? '#141a2e' : '#242e42'; g.fill();
    // 3 bilah baling-baling
    g.save(); g.translate(540, 700); g.rotate(sudut);
    for (let i = 0; i < 3; i++) {
      g.save(); g.rotate(i * PI * 2 / 3);
      g.beginPath(); g.moveTo(-24, -30); g.bezierCurveTo(-118, -110, -138, -252, -16, -268); g.bezierCurveTo(96, -280, 118, -148, 28, -24); g.closePath();
      isi(g, mati ? '#6f8ea8' : '#85c7de', 9);
      garis(g, [[-12, -88], [-32, -214]], 8, 'rgba(255,255,255,.35)');
      g.restore();
    }
    g.restore();
    // Jari-jari sangkar kawat depan
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; garis(g, [[540 + Math.cos(a) * 68, 700 + Math.sin(a) * 68], [540 + Math.cos(a) * 320, 700 + Math.sin(a) * 320]], 5, 'rgba(205,216,232,.52)'); }
    lingkar(g, 540, 700, 210, 210); g.strokeStyle = 'rgba(205,216,232,.48)'; g.lineWidth = 6; g.stroke();
    lingkar(g, 540, 700, 336, 336); g.strokeStyle = '#9aa5ba'; g.lineWidth = 14; g.stroke();
    lingkar(g, 540, 700, 74, 74); isi(g, '#cfd6e4', 10);
    lingkar(g, 540, 700, 44, 44); isi(g, '#3f4961', 7);
    if (mati && malam) for (let i = 0; i < 3; i++) {
      const k = (t * .5 + i * .33) % 1;
      g.save(); g.globalAlpha = (1 - k) * .28;
      lingkar(g, 540 + (i - 1) * 160, 1080 - k * 140, 90 + k * 40, 32 + k * 18); g.fillStyle = '#c8e4ff'; g.fill();
      g.restore();
    }
  };

  const detailRambut = (g, u, malam, t, teks) => {
    const s = String(teks || ''), adaKepala = /\b(kepala|wajah|menatap|terbalik|menganga|mulut)\b/i.test(s);
    const menganga = /\b(menganga|mulut)\b/i.test(s);
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#090913', malam ? '#1d223d' : '#312b40', '#07070e'); g.fillRect(0, 0, 1080, 1920);
    pendar(g, 540, 780, 560, 'rgba(130,170,225,.2)');
    // Bagian atas lemari kayu gelap
    kotak(g, 70, 920, 940, 1020, 16); isi(g, '#3d251d', 14);
    kotak(g, 36, 876, 1008, 78, 18); isi(g, '#573628', 12);
    garis(g, [[540, 954], [540, 1920]], 10, '#22130e');
    // Gumpalan & helaian rambut hitam panjang menjuntai / melambai
    const goyang = Math.sin(t * 2.3) * 18, turun = S.halus(u) * 90;
    lingkar(g, 540 + goyang * .3, 760, 260, 190); isi(g, '#08070f', 0);
    for (let i = -8; i <= 8; i++) {
      const x0 = 540 + i * 32, panjang = 290 + (Math.abs(i * 53) % 420) + turun, ayun = Math.sin(t * 2.6 + i * .7) * 28;
      g.beginPath(); g.moveTo(x0, 720); g.quadraticCurveTo(x0 + ayun * .5, 720 + panjang * .5, x0 + ayun, 720 + panjang);
      g.strokeStyle = i % 3 === 0 ? '#1c182c' : '#08070f'; g.lineWidth = 22 - (Math.abs(i) % 4) * 3; g.stroke();
    }
    if (adaKepala) {
      g.save(); g.translate(540 + goyang * .4, 710); g.rotate(/\bterbalik\b/i.test(s) ? -.34 : -.12);
      lingkar(g, 0, 0, 148, 174); isi(g, '#dce0ea', 10);
      // Bingkai rambut menutupi sisi wajah
      g.beginPath(); g.moveTo(-162, -160); g.quadraticCurveTo(-200, 140, -138, 320); g.lineTo(-76, 320); g.quadraticCurveTo(-110, 40, -82, -120); g.closePath(); g.fillStyle = '#08070f'; g.fill();
      g.beginPath(); g.moveTo(162, -160); g.quadraticCurveTo(200, 140, 138, 320); g.lineTo(76, 320); g.quadraticCurveTo(110, 40, 82, -120); g.closePath(); g.fill();
      lingkar(g, -46, -24, 24, 16); g.fillStyle = '#12101c'; g.fill();
      lingkar(g, 46, -24, 24, 16); g.fill();
      lingkar(g, -46, -24, 8, 8); g.fillStyle = '#eef6ff'; g.fill();
      lingkar(g, 46, -24, 8, 8); g.fill();
      if (menganga) { lingkar(g, 0, 74, 48, 72 + Math.sin(t * 6) * 8); g.fillStyle = '#050408'; g.fill(); }
      else garis(g, [[-34, 76], [34, 82]], 8, '#2b2433');
      g.restore();
    }
  };

  const detailSosok = (g, u, malam, t, teks) => {
    const s = String(teks || ''), diLemari = /\b(jongkok|berjongkok|merunduk|atas lemari|lemari)\b/i.test(s);
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#0a0b18', malam ? '#21284a' : '#3a3c58', '#090912'); g.fillRect(0, 0, 1080, 1920);
    if (diLemari) {
      pendar(g, 540, 740, 560, 'rgba(130,175,235,.26)');
      // Lemari kayu tinggi sebagai tumpuan sosok berjongkok
      kotak(g, 110, 1040, 860, 890, 16); isi(g, '#472c22', 14);
      kotak(g, 76, 996, 928, 66, 16); isi(g, '#613c2e', 12);
      garis(g, [[540, 1062], [540, 1920]], 10, '#291712');
      const sway = Math.sin(t * 2.1) * 14;
      g.save(); g.translate(540 + sway, 996); g.scale(1 + u * .1, 1 + u * .1);
      // Sosok perempuan berjongkok dengan rambut panjang menjuntai ke sisi lemari
      g.beginPath(); g.moveTo(-220, 10); g.bezierCurveTo(-240, -250, -135, -360, 0, -350); g.bezierCurveTo(135, -360, 240, -250, 220, 10); g.closePath();
      isi(g, '#0e0c1a', 0); g.strokeStyle = 'rgba(155,195,245,.34)'; g.lineWidth = 8; g.stroke();
      for (let i = -5; i <= 5; i++) {
        const hx = i * 32, hl = 150 + (Math.abs(i * 41) % 210);
        g.beginPath(); g.moveTo(hx, -210); g.quadraticCurveTo(hx + Math.sin(t * 2.4 + i) * 18, -20 + hl * .4, hx + Math.sin(t * 2.4 + i) * 26, hl);
        g.strokeStyle = '#090710'; g.lineWidth = 18; g.stroke();
      }
      g.save(); g.translate(0, -325); g.rotate(-.16);
      lingkar(g, 0, 0, 92, 106); isi(g, '#d6dbe6', 8);
      g.globalAlpha = .72 + .22 * Math.sin(t * 4);
      lingkar(g, -28, -10, 12, 8); g.fillStyle = '#0e0c1a'; g.fill();
      lingkar(g, 28, -10, 12, 8); g.fill();
      lingkar(g, -28, -10, 5, 5); g.fillStyle = '#eef6ff'; g.fill();
      lingkar(g, 28, -10, 5, 5); g.fill();
      g.restore();
      g.restore();
      return;
    }
    // Ambang pintu gelap dengan rim light dingin
    kotak(g, 200, 210, 680, 1480, 16); isi(g, '#070812', 14);
    pendar(g, 540, 820, 520, 'rgba(130,175,235,.28)');
    const sway = Math.sin(t * 1.9) * 16, scaleY = 1 + .03 * Math.sin(t * 2.4);
    g.save(); g.translate(540 + sway, 1520); g.scale(1 + u * .14, scaleY + u * .14);
    g.beginPath(); g.moveTo(-185, 140); g.quadraticCurveTo(-195, -560, -110, -760); g.quadraticCurveTo(-45, -830, -68, -940); g.ellipse(0, -960, 96, 118, 0, PI, PI * 2); g.quadraticCurveTo(45, -830, 110, -760); g.quadraticCurveTo(195, -560, 185, 140); g.closePath();
    isi(g, '#0e0c1a', 0);
    g.strokeStyle = 'rgba(155,195,245,.34)'; g.lineWidth = 8; g.stroke();
    g.globalAlpha = .68 + .25 * Math.sin(t * 4);
    lingkar(g, -30, -965, 12, 7); g.fillStyle = '#e8f4ff'; g.fill();
    lingkar(g, 30, -965, 12, 7); g.fill();
    g.restore();
  };

  const detailSumur = (g, u, malam, t) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#0d1424', malam ? '#21314a' : '#4a687d', '#090d17'); g.fillRect(0, 0, 1080, 1920);
    lingkar(g, 540, 920, 440, 440); isi(g, '#4f4e5c', 16);
    lingkar(g, 540, 920, 356, 356); isi(g, '#142336', 14);
    for (let i = 0; i < 3; i++) {
      const k = (t * .8 + i * .33) % 1;
      g.globalAlpha = (1 - k) * .6;
      lingkar(g, 540, 920, 40 + k * 270, 40 + k * 270);
      g.strokeStyle = '#9fd3f2'; g.lineWidth = 9; g.stroke();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; garis(g, [[540 + Math.cos(a) * 360, 920 + Math.sin(a) * 360], [540 + Math.cos(a) * 440, 920 + Math.sin(a) * 440]], 8, '#2c2938'); }
    lingkar(g, 540, 920, 18 + Math.sin(u * PI) * 8); isi(g, '#d6f0ff', 0);
  };

  const detailTangga = (g, u, malam) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#0c0d1c' : '#3a2d33', malam ? '#252645' : '#6e5045', '#090812'); g.fillRect(0, 0, 1080, 1920);
    pendar(g, 540, 320, 460, malam ? 'rgba(155,195,245,.28)' : 'rgba(255,228,175,.4)');
    for (let i = 0; i < 8; i++) {
      const w = 960 - i * 86, h = 115 - i * 6, y = 1480 - i * 142;
      kotak(g, 540 - w / 2, y, w, h, 8); isi(g, i % 2 ? '#59392c' : '#4a2e25', 10);
      garis(g, [[540 - w / 2 + 12, y + 8], [540 + w / 2 - 12, y + 8]], 7, '#8c5d47');
    }
    garis(g, [[120, 1540], [340, 340]], 26, '#2e1d18');
    garis(g, [[960, 1540], [740, 340]], 26, '#2e1d18');
  };

  const detailNisan = (g, u, malam) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#0c1026', malam ? '#222b52' : '#4d6078', '#141326'); g.fillRect(0, 0, 1080, 1920);
    if (malam) { lingkar(g, 810, 310, 108); g.fillStyle = '#fff3be'; g.fill(); }
    pendar(g, 540, 820, 620, 'rgba(165,195,240,.18)');
    g.beginPath(); g.moveTo(-20, 1340); g.quadraticCurveTo(540, 1210, 1100, 1340); g.lineTo(1100, 1940); g.lineTo(-20, 1940); g.closePath(); isi(g, '#1f2433', 10);
    g.beginPath(); g.moveTo(350, 1320); g.lineTo(368, 700); g.quadraticCurveTo(540, 500, 712, 700); g.lineTo(730, 1320); g.closePath(); isi(g, '#6a687a', 14);
    garis(g, [[430, 820], [650, 820]], 12, '#3a3847'); garis(g, [[455, 895], [625, 895]], 10, '#3a3847');
    garis(g, [[485, 970], [595, 970]], 9, '#3a3847');
    for (const [x, s] of [[240, 1], [310, .8], [760, 1.1], [830, .85]]) {
      g.beginPath(); g.moveTo(x, 1340); g.quadraticCurveTo(x - 24 * s, 1240, x - 40 * s, 1190); g.moveTo(x, 1340); g.quadraticCurveTo(x + 22 * s, 1220, x + 36 * s, 1180);
      g.strokeStyle = '#2d473c'; g.lineWidth = 12; g.stroke();
    }
  };

  const detailCatatan = (g, u, malam, t) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#211c2d' : '#7a5844', malam ? '#3d344c' : '#be926d', '#1b1322'); g.fillRect(0, 0, 1080, 1920);
    pendar(g, 540, 840, 650, malam ? 'rgba(255,215,145,.22)' : 'rgba(255,235,180,.36)');
    g.save(); g.translate(540, 840); g.rotate(-.06 + Math.sin(t * .9) * .01);
    kotak(g, -300, -410, 620, 840, 14); isi(g, 'rgba(18,10,24,.4)', 0);
    kotak(g, -310, -420, 620, 840, 12); isi(g, '#f2e4c4', 12);
    for (let i = 0; i < 8; i++) {
      const y = -290 + i * 82, w = i === 7 ? 240 : 420 - (i % 3) * 45;
      garis(g, [[-230, y], [-230 + w, y + (i % 2 ? 4 : -3)]], i === 0 ? 14 : 9, i === 0 ? '#8c2f39' : '#4a3d3b');
    }
    garis(g, [[120, -420], [310, -230]], 6, 'rgba(120,85,55,.32)');
    g.restore();
  };

  const detailBuku = (g, u, malam, t, teks) => {
    const s = String(teks || '');
    const balik = /membalik|bergerak sendiri|terbuka lagi|halaman berikutnya/i.test(s);
    const darah = /dicoret|tinta|darah|amis|nama|penghuni|tulisan tangan|muncul|lembar ketujuh|halaman kelima|basah/i.test(s);
    const tutup = /sampul hitam|buku hitam/i.test(s) && !balik && !darah;
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, malam ? '#141222' : '#4a352b', malam ? '#27203d' : '#7d5a47', '#110d1a'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 1180, 1100, 750, 0); isi(g, gradasi(g, 0, 1180, 0, 1920, malam ? '#241c2c' : '#634131', '#15101c'), 0);
    garis(g, [[-10, 1180], [1090, 1180]], 10, malam ? '#3c314f' : '#8e624c');
    pendar(g, 540, 820, 680, malam ? 'rgba(170,198,255,.24)' : 'rgba(255,228,170,.34)');
    lingkar(g, 540, 1150, tutup ? 260 : 390, 46); g.fillStyle = 'rgba(10,6,16,.5)'; g.fill();
    g.save(); g.translate(540, 845);
    if (tutup) {
      g.rotate(-.05);
      kotak(g, -220, -295, 440, 585, 22); isi(g, '#1e172a', 12);
      kotak(g, -220, -295, 68, 585, 16); isi(g, '#120d1b', 10);
      for (const yy of [-210, -70, 70, 210]) garis(g, [[-216, yy], [-156, yy]], 10, '#3a2f4d');
      kotak(g, 196, -276, 30, 548, 8); isi(g, '#e5d8be', 8);
      kotak(g, -124, -255, 300, 505, 14); isi(g, null, 6);
      kotak(g, -92, -162, 236, 94, 10); isi(g, '#5a4d6d', 8);
      garis(g, [[-62, -115], [112, -115]], 10, '#d8cedf');
      g.beginPath(); g.moveTo(46, 286); g.lineTo(94, 286); g.lineTo(94, 392); g.lineTo(70, 360); g.lineTo(46, 392); g.closePath(); isi(g, '#c92a3e', 8);
    } else {
      kotak(g, -395, -245, 790, 520, 22); isi(g, '#1d1628', 12);
      kotak(g, -366, -222, 366, 474, 12); isi(g, '#efe2c8', 10);
      kotak(g, 0, -222, 366, 474, 12); isi(g, '#e5d6b7', 10);
      kotak(g, -24, -222, 48, 474, 0); isi(g, 'rgba(28,18,36,.24)', 0);
      garis(g, [[0, -224], [0, 254]], 8, '#6e5847');
      for (let i = 0; i < 6; i++) {
        const yy = -150 + i * 62;
        garis(g, [[-322, yy], [-44, yy]], 5, 'rgba(120,96,76,.35)');
        garis(g, [[44, yy], [322, yy]], 5, 'rgba(120,96,76,.35)');
      }
      if (darah) {
        // Daftar nama dicoret tinta merah gelap di halaman kiri
        for (let i = 0; i < 4; i++) {
          const yy = -154 + i * 62;
          garis(g, [[-300, yy - 8], [-110 - (i % 2) * 55, yy - 8]], 10, '#3a2c38');
          garis(g, [[-312, yy - 20], [-88 - (i % 2) * 40, yy + 4]], 9, '#8f1626');
        }
        // Tulisan tangan merah baru muncul bertahap + bercak basah di halaman kanan
        const prog = S.halus(u * 1.15);
        for (let i = 0; i < 3; i++) {
          const f = S.clamp((prog - i * .22) / .3, 0, 1); if (f <= 0) continue;
          const yy = -112 + i * 64, x1 = 62 + (190 - i * 28) * f;
          garis(g, [[62, yy], [x1, yy + Math.sin(i * 2.1) * 5]], 11, '#a81c2e');
        }
        const rr = 18 + 38 * S.halus(u);
        lingkar(g, 248, 128, rr, rr * .86); g.fillStyle = '#9c1528'; g.fill();
        lingkar(g, 248 - rr * .28, 128 - rr * .25, rr * .22, rr * .16); g.fillStyle = 'rgba(255,205,212,.65)'; g.fill();
      }
      if (balik) {
        const p = S.halus(u), px = S.lerp(290, -290, p), lengkung = Math.sin(p * PI) * 115;
        g.beginPath(); g.moveTo(0, -222); g.quadraticCurveTo(px * .5, -222 - lengkung, px, -214);
        g.lineTo(px, 244); g.quadraticCurveTo(px * .5, 252 - lengkung * .65, 0, 252); g.closePath();
        isi(g, '#f8eed9', 9);
      }
      g.beginPath(); g.moveTo(-18, 252); g.lineTo(18, 252); g.lineTo(18, 344); g.lineTo(0, 316); g.lineTo(-18, 344); g.closePath(); isi(g, '#c92a3e', 7);
    }
    g.restore();
  };

  const detailTanganBayangan = (g, u, malam, t) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#0f0e1c', '#231c36', '#0c0914'); g.fillRect(0, 0, 1080, 1920);
    kotak(g, -10, 1180, 1100, 750, 0); isi(g, '#1b1526', 0);
    pendar(g, 540, 860, 620, 'rgba(130,150,210,.16)');
    g.save(); g.translate(540, 960);
    kotak(g, -370, -120, 740, 390, 20); isi(g, '#1d1628', 12);
    kotak(g, -340, -100, 680, 348, 10); isi(g, '#efe2c8', 10);
    garis(g, [[0, -100], [0, 248]], 7, 'rgba(80,62,48,.45)');
    for (let i = 0; i < 4; i++) garis(g, [[-290, -20 + i * 56], [290, -20 + i * 56]], 5, 'rgba(120,96,76,.32)');
    pendar(g, 0, 50, 250, 'rgba(8,5,18,.78)');
    const naik = S.halus(u);
    g.save(); g.translate(0, 120 - naik * 240);
    g.fillStyle = 'rgba(12,8,20,.9)'; g.strokeStyle = 'rgba(130,155,215,.22)'; g.lineWidth = 6;
    lingkar(g, 0, 0, 96, 86); g.fill(); g.stroke();
    const jari = [[-86, -155, -.42], [-42, -238, -.16], [4, -264, 0], [50, -232, .18], [94, -152, .45]];
    jari.forEach(([fx, fy, rot], i) => {
      const goyang = Math.sin(t * 7 + i * 1.1) * 10 * naik;
      g.save(); g.translate(fx * .5, -45); g.rotate(rot);
      g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(-24 + goyang, fy * .55, goyang * 1.2, fy);
      g.quadraticCurveTo(22 + goyang, fy * .55, 20, 0); g.closePath();
      g.fill(); g.stroke(); g.restore();
    });
    g.restore(); g.restore();
  };

  const detailCctv = (g, u, malam, t, teks) => {
    g.fillStyle = '#0e1118'; g.fillRect(0, 0, 1080, 1920);
    kotak(g, 110, 410, 860, 790, 34); isi(g, '#252936', 14);
    kotak(g, 152, 452, 776, 650, 16); isi(g, '#101d22', 10);
    g.save(); kotak(g, 152, 452, 776, 650, 16); g.clip();
    const gr = gradasi(g, 152, 452, 152, 1102, '#13272b', '#1b3538', '#0d191c');
    g.fillStyle = gr; g.fillRect(152, 452, 776, 650);
    // Kursi dan meja kosong dalam tangkapan monitor
    g.fillStyle = '#0b1416'; g.fillRect(152, 915, 776, 190);
    kotak(g, 360, 748, 360, 210, 10); isi(g, '#213736', 7);
    kotak(g, 430, 610, 220, 170, 22); isi(g, '#1b2d2e', 7);
    if (/sosok|bayangan|berdiri|hantu/i.test(String(teks || ''))) {
      g.globalAlpha = .35 + .25 * Math.sin(t * 9);
      lingkar(g, 540, 620, 46, 56); g.fillStyle = '#090f12'; g.fill();
      g.globalAlpha = 1;
    }
    for (let y = 460; y < 1100; y += 16) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(152, y, 776, 4); }
    for (let i = 0; i < 24; i++) {
      const rx = 152 + S.acak(i * 11 + Math.floor(t * 15)) * 760, ry = 452 + S.acak(i * 7 + Math.floor(t * 15)) * 640;
      g.fillStyle = 'rgba(180,255,235,.12)'; g.fillRect(rx, ry, 28, 3);
    }
    for (const [cx, cy, dx, dy] of [[186, 486, 1, 1], [894, 486, -1, 1], [186, 1068, 1, -1], [894, 1068, -1, -1]]) {
      garis(g, [[cx, cy + dy * 48], [cx, cy], [cx + dx * 48, cy]], 7, '#a8e6dc');
    }
    if (Math.sin(t * 5.2) > -.3) { lingkar(g, 240, 526, 15); g.fillStyle = '#ff3b47'; g.fill(); }
    g.font = '800 32px monospace'; g.fillStyle = '#d4fff5'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('REC', 272, 528); g.textAlign = 'right'; g.fillText('CAM-01', 862, 528);
    g.restore();
    for (let i = 0; i < 4; i++) { lingkar(g, 230 + i * 52, 1152, 12); isi(g, i === 3 ? '#ff3b47' : '#4a5468', 5); }
    kotak(g, 430, 1200, 220, 150, 12); isi(g, '#1f2330', 12);
  };

  const detailLampuRekam = (g, u, malam, t) => {
    g.fillStyle = gradasi(g, 0, 0, 0, 1920, '#181421', '#2b2436', '#100c18'); g.fillRect(0, 0, 1080, 1920);
    for (let x = 0; x < 1080; x += 120) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(x, 0, 54, 1920); }
    const nyala = u > .18 ? S.halus((u - .18) / .22) : 0;
    if (nyala > .01) pendar(g, 540, 820, 620, `rgba(255,55,65,${(.45 + .16 * Math.sin(t * 6)) * nyala})`);
    kotak(g, 160, 660, 760, 320, 32); isi(g, '#2e2938', 14);
    kotak(g, 196, 696, 688, 248, 20); isi(g, nyala > .05 ? '#c92334' : '#3d2228', 10);
    if (nyala > .1) {
      g.save(); g.globalAlpha = nyala;
      g.fillStyle = '#ff4b5c'; kotak(g, 212, 712, 656, 216, 16); g.fill();
      g.font = '900 132px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff5f5'; g.fillText('ON AIR', 540, 828);
      g.restore();
    }
    lingkar(g, 540, 1055, 22); isi(g, nyala > .2 ? '#ff4d5a' : '#4a3238', 6);
  };

  S.gambarSosok = (g, s, t) => {
    const a = S.halus((t - s.t0) / .35) * S.halus((s.t1 - t) / .3);
    if (a <= .01) return;
    const sway = Math.sin(t * 1.7) * 10;
    const cx = s.gaya === 'jongkok' ? 540 + s.sisi * 360 : s.gaya === 'intip' ? 540 + s.sisi * 430 : 540 + s.sisi * 340;
    const cy = s.gaya === 'jongkok' ? S.LANTAI + 20 : s.gaya === 'intip' ? S.LANTAI - 110 : S.LANTAI - 40;
    g.save(); g.globalAlpha = a * .88; g.translate(cx + sway, cy);
    if (s.gaya === 'jongkok') g.scale(1, .68);
    if (s.gaya === 'intip') g.rotate(-s.sisi * .22);
    const aura = g.createRadialGradient(0, -340, 30, 0, -340, 310);
    aura.addColorStop(0, 'rgba(8,6,18,.68)'); aura.addColorStop(1, 'rgba(8,6,18,0)');
    g.fillStyle = aura; g.fillRect(-320, -680, 640, 720);
    g.beginPath(); g.moveTo(-125, 0); g.quadraticCurveTo(-140, -340, -76, -490); g.quadraticCurveTo(-12, -540, -56, -610);
    g.ellipse(0, -625, 68, 82, 0, PI, PI * 2);
    g.quadraticCurveTo(12, -540, 76, -490); g.quadraticCurveTo(140, -340, 125, 0); g.closePath();
    isi(g, '#0d0a18', 0);
    g.globalAlpha = a * (.58 + .25 * Math.sin(t * 4.2));
    lingkar(g, -22, -628, 9, 5); g.fillStyle = 'rgba(225,242,255,.78)'; g.fill();
    lingkar(g, 22, -628, 9, 5); g.fill();
    g.restore();
  };

  S.gambarDetail = (g, jenis, u, ad, t, tokoh, teks, variasi, sorot) => {
    const malam = ad.waktu === 'malam', z = 1 + .09 * u;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.translate(540, 810); g.scale(z, z); g.translate(-540, -810);
    if (jenis === 'kustom' && sorot) detailKustom(g, u, malam, t, sorot);
    else if (jenis === 'mangkuk') detailMangkuk(g, u, malam, t, teks);
    else if (jenis === 'kardusMi') detailKardusMi(g, u, malam, t, teks);
    else if (jenis === 'kompor') detailKompor(g, u, malam, t, teks);
    else if (jenis === 'kipasAngin') detailKipasAngin(g, u, malam, t, teks);
    else if (jenis === 'rambut') detailRambut(g, u, malam, t, teks);
    else if (jenis === 'sosok') detailSosok(g, u, malam, t, teks);
    else if (jenis === 'sumur') detailSumur(g, u, malam, t);
    else if (jenis === 'tangga') detailTangga(g, u, malam);
    else if (jenis === 'nisan') detailNisan(g, u, malam);
    else if (jenis === 'catatan') detailCatatan(g, u, malam, t);
    else if (jenis === 'buku') detailBuku(g, u, malam, t, teks);
    else if (jenis === 'tanganBayangan') detailTanganBayangan(g, u, malam, t);
    else if (jenis === 'cctv') detailCctv(g, u, malam, t, teks);
    else if (jenis === 'lampuRekam') detailLampuRekam(g, u, malam, t);
    else if (jenis === 'langkah') detailLangkah(g, u, malam);
    else if (jenis === 'pintu') detailPintu(g, u, malam, t, teks, variasi);
    else if (jenis === 'lonceng') detailLonceng(g, u, malam, t, teks);
    else if (jenis === 'jam') detailJam(g, u, malam, t, teks);
    else if (jenis === 'gerbang') detailGerbang(g, u, malam, t, teks);
    else if (jenis === 'senter') detailSenter(g, u, malam, t, teks);
    else if (jenis === 'lilin') detailLilin(g, u, malam, t, teks);
    else if (jenis === 'jendela') detailJendela(g, u, malam, t, teks);
    else if (jenis === 'sandal') detailSandal(g, u, malam, t, teks);
    else if (jenis === 'foto') detailFoto(g, u, malam, t, teks);
    else if (jenis === 'petir') detailPetir(g, u, malam, t);
    else if (jenis === 'cermin' || jenis === 'bayangan') detailCermin(g, u, malam, t, tokoh, jenis === 'bayangan');
    else detailBenda(g, jenis, u, malam, t);
    g.restore();
  };
  S.bingkaiDepan = (g, jenis, t, W, H) => {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (jenis === 'kusen') {
      g.fillStyle = '#1d1424';
      g.fillRect(0, 0, 64, H); g.fillRect(W - 64, 0, 64, H); g.fillRect(0, 0, W, 82);
      g.strokeStyle = '#352842'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(64, H); g.lineTo(64, 82); g.lineTo(W - 64, 82); g.lineTo(W - 64, H); g.stroke();
    } else {
      const sway = Math.sin(t * 1.4) * 14;
      g.fillStyle = '#140e1d'; g.strokeStyle = '#140e1d';
      for (const s of [-1, 1]) {
        g.save(); g.translate(s < 0 ? 0 : W, 0); g.scale(-s, 1);
        garis(g, [[-10, 120], [180 + sway * .5, 220], [290 + sway, 320]], 30, '#140e1d');
        garis(g, [[120 + sway * .3, 185], [220 + sway * .6, 85]], 16, '#140e1d');
        for (const [x, y, rx, ry, r] of [[90, 90, 110, 42, .4], [210 + sway * .4, 210, 95, 36, .7], [305 + sway, 315, 72, 28, .9], [160, 18, 120, 44, .1]]) { lingkar(g, x, y, rx, ry, r); g.fill(); }
        g.restore();
      }
      for (const [x, y, r] of [[40, H - 180, 160], [150, H - 60, 140], [W - 40, H - 190, 155], [W - 150, H - 60, 135]]) { lingkar(g, x, y, r, r * .65); g.fill(); }
    }
    g.restore();
  };
  S.efekSuasana = (g, al, ad, t, W, H, cam) => {
    const s = (ad.suasana || []).find(x => t >= x.t0 && t < x.t1); if (!s) return;
    const dur = Math.max(.1, s.t1 - s.t0), u = S.clamp((t - s.t0) / dur, 0, 1);
    const env = S.halus((t - s.t0) / .22) * S.halus((s.t1 - t) / .26);
    g.save();
    if (s.jenis === 'matiLampu') {
      const kedip = t - s.t0 < .25 ? (Math.sin((t - s.t0) * 65) > 0 ? .25 : .92) : 1;
      let sx = W * .5, sy = H * .44;
      const tk = ad.tokoh[s.tokoh];
      if (tk && cam) {
        sx = W / 2 + (S.posisi(tk, t) + ((cam.geser || {})[tk.i] || 0) - cam.x) * cam.z;
        sy = H / 2 + (S.LANTAI - S.tinggiKepala(tk.c) * tk.s - cam.y) * cam.z;
      }
      const d = g.createRadialGradient(sx, sy, 90, sx, sy, 680);
      d.addColorStop(0, `rgba(255,235,175,${.08 * env})`);
      d.addColorStop(.45, `rgba(7,9,20,${.42 * env * kedip})`);
      d.addColorStop(1, `rgba(7,9,20,${.84 * env * kedip})`);
      g.fillStyle = d; g.fillRect(0, 0, W, H);
    } else if (s.jenis === 'dingin') {
      g.fillStyle = `rgba(130,205,255,${.2 * env})`; g.fillRect(0, 0, W, H);
      const mist = g.createLinearGradient(0, 1220, 0, H);
      mist.addColorStop(0, 'rgba(215,240,255,0)');
      mist.addColorStop(1, `rgba(215,240,255,${.38 * env})`);
      g.fillStyle = mist; g.fillRect(0, 1220, W, H - 1220);
      if (cam && !cam.establish) {
        for (const k of ad.tokoh) {
          if (k.i === cam.bahu || !S.adaDi(k, t)) continue;
          const x0 = W / 2 + (S.posisi(k, t) + ((cam.geser || {})[k.i] || 0) - cam.x) * cam.z;
          const y0 = H / 2 + (S.LANTAI - (cam.dalam && k.dalam ? S.NAIK : 0) - (S.tinggiKepala(k.c) - 96) * k.s - cam.y) * cam.z;
          const arah = k.arah < 0 ? -1 : 1;
          for (let q = 0; q < 2; q++) {
            const p = (t * .85 + q * .5 + k.i * .27) % 1;
            g.globalAlpha = (1 - p) * .42 * env;
            lingkar(g, x0 + arah * (26 + p * 84), y0 - p * 46, 16 + p * 34, 12 + p * 22);
            g.fillStyle = '#e6f6ff'; g.fill();
          }
        }
        g.globalAlpha = 1;
      }
    } else if (s.jenis === 'kilat') {
      const a = u < .15 ? Math.sin(u / .15 * PI) : (u > .24 && u < .38 ? Math.sin((u - .24) / .14 * PI) * .72 : 0);
      if (a > .01) { g.fillStyle = `rgba(220,238,255,${a * .82})`; g.fillRect(0, 0, W, H); }
    } else if (s.jenis === 'kabut') {
      for (let i = 0; i < 3; i++) {
        const x = ((t * (28 + i * 16) + i * 380) % (W + 640)) - 320;
        const y = 1120 + i * 240;
        g.globalAlpha = (.24 + i * .06) * env;
        lingkar(g, x, y, 420 + i * 70, 115 + i * 24);
        g.fillStyle = '#dce6f2'; g.fill();
        lingkar(g, x + 520, y + 40, 380, 100 + i * 18); g.fill();
      }
      g.globalAlpha = 1;
    } else if (s.jenis === 'mencekam') {
      const pulse = .5 + .5 * Math.sin(t * 5.2);
      const rIn = H * (.23 - .03 * pulse);
      const d = g.createRadialGradient(W / 2, H * .46, rIn, W / 2, H * .5, H * .64);
      d.addColorStop(0, 'rgba(14,8,20,0)');
      d.addColorStop(1, `rgba(14,8,20,${(.46 + .2 * pulse) * env})`);
      g.fillStyle = d; g.fillRect(0, 0, W, H);
    }
    g.restore();
  };
  // Warna suasana dikalikan ke seluruh gambar, sesudah tokoh, supaya semuanya menyatu.
  S.suasana = (g, tempat, waktu, W, H) => {
    if (tempat) { // tanpa resep latarnya polos dan sudah punya warna waktunya sendiri
      const luar = tempat.ruang === 'luar'; g.save();
      if (waktu === 'sore') { g.globalCompositeOperation = 'multiply'; const d = g.createLinearGradient(0, 0, W, H); d.addColorStop(0, '#fff0c2'); d.addColorStop(.6, '#ffc99a'); d.addColorStop(1, '#f0a184'); g.fillStyle = d; g.fillRect(0, 0, W, H); }
      if (waktu === 'malam') { g.globalCompositeOperation = 'multiply'; const d = g.createRadialGradient(W * .5, H * .42, W * .1, W * .5, H * .46, H * .66); d.addColorStop(0, luar ? '#d6daf8' : '#ece0d2'); d.addColorStop(1, luar ? '#5d64a6' : '#545282'); g.fillStyle = d; g.fillRect(0, 0, W, H); }
      g.restore();
    }
    const v = g.createRadialGradient(W / 2, H * .46, H * .28, W / 2, H * .5, H * .68); v.addColorStop(0, 'rgba(30,18,40,0)'); v.addColorStop(1, waktu === 'malam' ? 'rgba(18,12,28,.52)' : 'rgba(30,18,40,.4)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
