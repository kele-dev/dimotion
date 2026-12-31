// dimotion: gambar sisipan yang muncul saat tokoh membicarakannya: angka besar, kartu berita, dan layar HP.
// Semua bentuknya buatan sendiri, bukan tiruan aplikasi, media, atau merek mana pun.
(function (root) {
  const S = root.dimotion, { clamp, lerp, halus } = S;
  const TINTA = '#2b2033', KERTAS = '#fffdf8';
  const huruf = (g, px, tebal) => { g.font = (tebal || 800) + ' ' + px + 'px ' + S.HURUF; };
  const kotak = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const cat = (g, w, l) => { if (w) { g.fillStyle = w; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = TINTA; g.lineJoin = 'round'; g.stroke(); } };
  const satuBaris = (g, teks, x, y, w) => { let s = String(teks); if (g.measureText(s).width > w) { while (s.length > 3 && g.measureText(s + '…').width > w) s = s.slice(0, -1); s = s.trim() + '…'; } g.fillText(s, x, y); };

  // Angka berjalan naik sebentar, lalu berhenti tepat di tulisan aslinya. Deretan panjang seperti kata sandi muncul satu per satu.
  S.angkaJalan = (teks, u) => {
    if (u >= 1) return teks; const m = /^(\D*)(\d[\d.,]*\d|\d)([\s\S]*)$/.exec(teks); if (!m) return teks;
    if (/^\d{5,}$/.test(m[2])) return m[1] + m[2].slice(0, Math.max(1, Math.ceil(u * m[2].length))) + (u > .9 ? m[3] : '');
    const des = /,(\d{1,2})$/.exec(m[2]) || /^\d+\.(\d{1,2})$/.exec(m[2]), titik = !!des && !/,\d+$/.test(m[2]), n = des ? parseFloat(titik ? m[2] : m[2].replace(/\./g, '').replace(',', '.')) : parseFloat(m[2].replace(/[.,]/g, '')); if (!isFinite(n)) return teks;
    const k = 1 - Math.pow(1 - clamp(u, 0, 1), 3); let s = (n * k).toFixed(des ? des[1].length : 0); if (!titik) { let [a, b] = s.split('.'); if (/\./.test(m[2])) a = a.replace(/\B(?=(\d{3})+$)/g, '.'); s = b ? a + ',' + b : a; } return m[1] + s + m[3];
  };

  const angka = (g, s, u, t, gelap) => {
    const [y0, y1] = s.ruang, cy = (y0 + y1) / 2 - (s.ket ? 46 : 0), teks = S.angkaJalan(s.teks, u / .55); let px = Math.min(270, (y1 - y0) * .62); huruf(g, px, 900); const w = g.measureText(s.teks).width; if (w > 880) px *= 880 / w;
    g.save(); g.translate(540, cy); g.rotate(-.035); huruf(g, px, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const sisi = Math.min(470, g.measureText(s.teks).width / 2 + 46), r = clamp(u / .4, 0, 1); if (r < 1) { g.lineCap = 'round'; g.lineWidth = 14; g.strokeStyle = '#fffdf8'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k0 = 1 + r * .32, k1 = k0 + .2 * (1 - r); g.beginPath(); g.moveTo(c * sisi * k0, d * px * .62 * k0); g.lineTo(c * sisi * k1, d * px * .62 * k1); g.stroke(); } }
    g.fillStyle = TINTA; g.strokeStyle = TINTA; g.lineWidth = px * .17; g.strokeText(teks, px * .035, px * .1); g.strokeText(teks, 0, px * .04); g.fillStyle = '#ffd84d'; g.fillText(teks, 0, px * .04); g.restore();
    if (s.ket) { const v = S.pantul((u - .16) / .24); if (u > .16) { g.save(); g.translate(540, cy + px * .5 + 66); g.rotate(.012); g.scale(v, v); const b = S.pecah(g, s.ket, 720, 1, 62); huruf(g, b.px); const l = g.measureText(b.baris[0]).width + 72, h = b.px + 40; kotak(g, -l / 2, -h / 2, l, h, 26); cat(g, gelap ? '#1b1626' : KERTAS, 9); g.fillStyle = gelap ? '#f4eef8' : TINTA; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.baris[0], 0, b.px * .05); g.restore(); } }
  };

  const berita = (g, s, u, t, gelap) => {
    const [y0, y1] = s.ruang, W = 880, maks = y1 - y0, kepala = 82, kaki = s.ket ? 82 : 26; const b = S.pecah(g, s.teks, W - 96, 3, 76), lh = b.px * 1.13, H = Math.min(maks, kepala + 40 + b.baris.length * lh + kaki + 12);
    g.save(); g.translate(540, (y0 + y1) / 2); g.rotate(-.018); g.translate(-W / 2, -H / 2);
    kotak(g, 14, 16, W, H, 30); g.fillStyle = gelap ? 'rgba(8,4,14,.72)' : 'rgba(43,32,51,.55)'; g.fill(); kotak(g, 0, 0, W, H, 30); cat(g, gelap ? '#1b1626' : KERTAS, 0); g.save(); g.clip(); g.fillStyle = gelap ? '#a82636' : '#e5533d'; g.fillRect(0, 0, W, kepala); g.restore(); g.beginPath(); g.moveTo(0, kepala); g.lineTo(W, kepala); cat(g, null, 8); kotak(g, 0, 0, W, H, 30); cat(g, null, 11);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; huruf(g, 46); g.fillText(s.ket ? 'BERITA' : 'TOPIK', 44, kepala / 2 + 3); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W - 48 - i * 34, kepala / 2, 9, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); }
    huruf(g, b.px); g.fillStyle = gelap ? '#f4eef8' : TINTA; b.baris.forEach((x, i) => { const v = clamp((u - .12 - i * .09) / .16, 0, 1); g.globalAlpha = v; g.fillText(x, 46 - (1 - halus(v)) * 24, kepala + 26 + lh * (i + .5)); }); g.globalAlpha = 1;
    if (s.ket) { const y = H - kaki / 2 - 2; g.beginPath(); g.moveTo(46, H - kaki); g.lineTo(W - 46, H - kaki); g.lineWidth = 5; g.strokeStyle = gelap ? '#382e4a' : '#d9cfc4'; g.stroke(); huruf(g, 40, 700); g.fillStyle = gelap ? '#b8acc9' : '#6b5f75'; satuBaris(g, 'Sumber: ' + s.ket, 46, y, W - 92); } g.restore();
  };

  const JAM = { siang: '10.24', sore: '17.08', malam: '22.47' };
  const hp = (g, s, u, t, gelap) => {
    const W = 470, H = 860, kanan = s.sisi > 0, getar = u < .5 && s.jenis === 'hp' ? Math.sin(u * 95) * 9 * (1 - u / .5) : 0, L = W - 44;
    const rangka = gelap ? '#1d1826' : '#3a3346';
    g.save(); g.translate((kanan ? 782 : 298) + getar, 742); g.rotate(kanan ? .035 : -.035); g.translate(-W / 2, -H / 2);
    kotak(g, 14, 16, W, H, 66); g.fillStyle = gelap ? 'rgba(8,4,14,.62)' : 'rgba(43,32,51,.45)'; g.fill(); kotak(g, 0, 0, W, H, 66); cat(g, rangka, 11); kotak(g, 22, 22, L, H - 44, 46); g.save(); g.clip(); g.translate(22, 22); const T = H - 44;
    if (s.jenis === 'hp') {
      const d = g.createLinearGradient(0, 0, L, T); if (gelap) { d.addColorStop(0, '#15182b'); d.addColorStop(.55, '#231e38'); d.addColorStop(1, '#331c2e'); } else { d.addColorStop(0, '#6f7fd6'); d.addColorStop(.55, '#a77cc9'); d.addColorStop(1, '#f2a08a'); } g.fillStyle = d; g.fillRect(0, 0, L, T); g.globalAlpha = .16; g.fillStyle = '#ffffff'; for (const [x, y, r] of [[40, T - 90, 170], [L - 30, 130, 120], [L - 60, T - 250, 90]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; huruf(g, 122); g.fillText(JAM[s.waktu] || JAM.siang, L / 2, 150);
      const b = S.pecah(g, s.teks, L - 84, 4, 50), lh = b.px * 1.14, h = 104 + b.baris.length * lh + 26, v = S.pantul((u - .08) / .3), y = 268;
      for (const [i, a] of [[2, .35], [1, .6]]) { g.globalAlpha = a * clamp(v, 0, 1); kotak(g, 22 + i * 13, y + i * 22, L - 44 - i * 26, h, 32); g.fillStyle = gelap ? 'rgba(255,255,255,.12)' : '#ffffff'; g.fill(); } g.globalAlpha = 1;
      if (u > .08) { g.save(); g.translate(L / 2, y + h / 2); g.scale(v, v); g.translate(-L / 2, -h / 2); kotak(g, 20, 0, L - 40, h, 32); cat(g, gelap ? '#211b2e' : KERTAS, 8); g.beginPath(); g.arc(66, 54, 25, 0, 7); cat(g, gelap ? '#c92a3e' : '#ff5a4e', 6); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(54, 62); g.quadraticCurveTo(56, 38, 66, 37); g.quadraticCurveTo(76, 38, 78, 62); g.closePath(); g.fill(); g.beginPath(); g.arc(66, 65, 5, 0, 7); g.fill(); g.textAlign = 'left'; huruf(g, 36, 700); g.fillStyle = gelap ? '#b8acc9' : '#6b5f75'; satuBaris(g, s.ket || 'Pemberitahuan', 104, 57, L - 160); huruf(g, b.px); g.fillStyle = gelap ? '#f4eef8' : TINTA; b.baris.forEach((x, i) => g.fillText(x, 42, 100 + lh * (i + .5))); g.restore(); }
      kotak(g, L / 2 - 80, T - 26, 160, 9, 5); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    } else {
      g.fillStyle = gelap ? '#161221' : '#f3ecfb'; g.fillRect(0, 0, L, T); g.fillStyle = gelap ? '#2a203b' : '#7d6bc4'; g.fillRect(0, 0, L, 140); g.beginPath(); g.arc(68, 86, 34, 0, 7); cat(g, gelap ? '#c92a3e' : '#ffd84d', 6); g.fillStyle = gelap ? '#f4eef8' : TINTA; g.beginPath(); g.arc(68, 78, 11, 0, 7); g.fill(); g.beginPath(); g.arc(68, 110, 20, Math.PI, 0); g.fill(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; { const n = s.ket || 'Pesan baru', q = S.pecah(g, n, L - 142, 2, 42); huruf(g, Math.max(30, q.px)); q.baris.forEach((x, i) => satuBaris(g, x, 118, 88 + (i - (q.baris.length - 1) / 2) * q.px * 1.05, L - 140)); }
      const kecil = (y, l, kiri, w) => { kotak(g, kiri ? 24 : L - 24 - l, y, l, 58, 26); g.fillStyle = w; g.fill(); g.fillStyle = gelap ? 'rgba(255,255,255,.14)' : 'rgba(43,32,51,.16)'; kotak(g, (kiri ? 24 : L - 24 - l) + 24, y + 24, l - 48, 11, 5); g.fill(); }; kecil(170, 210, true, gelap ? '#251e34' : '#ffffff'); kecil(244, 250, false, gelap ? '#33254a' : '#d8cdf6');
      const b = S.pecah(g, s.teks, L - 118, 5, 52), lh = b.px * 1.14, h = b.baris.length * lh + 48, y = 328; huruf(g, b.px); const l = Math.min(L - 48, Math.max(...b.baris.map(x => g.measureText(x).width)) + 60);
      if (u < .42) { kotak(g, 24, y, 150, 76, 34); cat(g, gelap ? '#272038' : '#ffffff', 7); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64 + i * 35, y + 38 - Math.max(0, Math.sin(t * 14 - i)) * 9, 9, 0, 7); g.fillStyle = gelap ? '#c9b9d6' : '#8d7fb8'; g.fill(); } }
      else { const v = S.pantul((u - .42) / .22); g.save(); g.translate(24, y); g.scale(v, v); kotak(g, 0, 0, l, h, 34); cat(g, gelap ? '#272038' : '#ffffff', 8); g.fillStyle = gelap ? '#f4eef8' : TINTA; b.baris.forEach((x, i) => g.fillText(x, 30, 26 + lh * (i + .5))); g.restore(); }
      kotak(g, 22, T - 92, L - 44, 66, 33); g.fillStyle = gelap ? '#211b2e' : '#ffffff'; g.fill(); huruf(g, 32, 700); g.fillStyle = gelap ? '#8f7fa6' : '#a99fb5'; g.fillText('Tulis pesan', 52, T - 57);
    }
    g.restore(); kotak(g, 22, 22, L, H - 44, 46); cat(g, null, 7); kotak(g, W / 2 - 52, 38, 104, 22, 11); g.fillStyle = rangka; g.fill(); g.restore();
  };

  const GAMBAR = { angka, berita, hp, chat: hp };
  S.gambarSisip = (g, al, t) => {
    const s = (al.sisip || []).find(x => t >= x.t0 && t < x.t1); if (!s) return; const u = t - s.t0, m = S.pantul(u / .26), pergi = halus((t - s.t1 + .16) / .16);
    const gelap = !!(al.seram || s.waktu === 'malam');
    g.save(); g.lineCap = 'round'; g.globalAlpha = clamp(u / .05, 0, 1) * (1 - pergi);
    if (s.jenis === 'angka') { const z = (.5 + .5 * m) * (1 - .12 * pergi), y = (s.ruang[0] + s.ruang[1]) / 2; g.translate(540, y); g.scale(z, z); g.translate(-540, -y); }
    else if (s.jenis === 'berita') g.translate((1 - m) * 700 - pergi * 160, 0); else g.translate(0, (1 - m) * 620 + pergi * 120);
    GAMBAR[s.jenis](g, s, u, t, gelap); g.restore();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
