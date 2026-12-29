// dimotion: menyusun satu bingkai video: latar, tokoh, kamera, suasana, dan teks.
(function (root) {
  const S = root.dimotion, { clamp, lerp, halus } = S;
  const W = S.W = 1080, H = S.H = 1920;

  const bidik = (ad, jenis, sasar) => {
    const k = ad.tokoh[sasar] || null;
    // Ada sisipan: kepala tokoh diturunkan supaya kartunya punya tempat, atau digeser ke samping untuk layar HP.
    if (jenis === 'sisip' || jenis === 'sisipHp') { const kk = k || ad.tokoh[0], th = kk ? S.LANTAI - S.tinggiKepala(kk.c) * kk.s : 850; if (!k) return { x: 540, y: th - 40 / ad.z, z: ad.z }; if (jenis === 'sisip') { const z = 1.04; return { x: lerp(k.x, 540, .45), y: th - 42 / z, z }; } const z = 1.16 / Math.max(.85, k.s); return { x: k.x + S.sisiHp(k) * 262 / z, y: th + 100 / z, z }; }
    if (jenis === 'lebar' || !k) return { x: 540, y: ad.z < 1 ? 1000 - (1 - ad.z) * 120 : 960, z: jenis === 'lebar' || !k ? ad.z : 1.1 };
    const tk = S.LANTAI - S.tinggiKepala(k.c) * k.s; // titik tengah kepala
    if (jenis === 'sedang') { const z = 1.34; return { x: lerp(k.x, 540, ad.tokoh.length > 1 ? .34 : 0), y: tk + 190 / z + 60, z }; }
    const z = (jenis === 'sangat' ? 2.35 : 1.78) / Math.max(.8, k.s) * .98;
    return { x: k.x + k.arah * 26, y: tk + (jenis === 'sangat' ? 120 : 190) / z, z };
  };
  // Kamera mendekat pelan sepanjang satu pengambilan, lalu memotong ke pengambilan berikutnya.
  S.kamera = (ad, t) => {
    let c = ad.kamera[0]; for (const k of ad.kamera) if (k.t <= t) c = k;
    if (!c) return { x: 540, y: 960, z: 1 };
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
  const kotakJudul = (g, b, dasar, tinta) => {
    g.font = '800 ' + b.px + 'px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = b.px * 1.16, l = Math.max(...b.baris.map(x => g.measureText(x).width)) + 70, h = b.baris.length * lh + 34;
    S.alat.kotak(g, -l / 2, -h / 2, l, h, 34); g.fillStyle = dasar; g.fill(); g.lineWidth = 9; g.strokeStyle = tinta; g.lineJoin = 'round'; g.stroke(); g.fillStyle = tinta; b.baris.forEach((x, i) => g.fillText(x, 0, (i - (b.baris.length - 1) / 2) * lh + b.px * .05));
  };
  const hati = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .4); g.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.7, y - r * .1, x, y + r); g.closePath(); g.fillStyle = '#ff5a6e'; g.fill(); g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#1b1322'; g.stroke(); };

  S.gambarTeks = (g, al, t, o) => {
    o = o || {};
    if (al.akun) { g.save(); g.font = '700 34px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(43,32,51,.55)'; g.strokeText(al.akun, W / 2, 252); g.fillStyle = 'rgba(255,255,255,.78)'; g.fillText(al.akun, W / 2, 252); g.restore(); }
    if (al.judulLayar && t < 3) { // judul besar di detik pertama, supaya pembukanya terbaca tanpa suara
      const u = t < .05 ? 1 : S.pantul((t + .1) / .2), a = clamp((3 - t) / .2, 0, 1), b = pecah(g, al.judulLayar, 800, 2, 74); g.save(); g.globalAlpha = a; g.translate(W / 2, 372); g.scale(.94 + .06 * u, .94 + .06 * u); kotakJudul(g, b, '#fffdf8', '#2b2033');
      if (al.episode) { g.translate(0, b.baris.length * b.px * .58 + 52); g.rotate(-.025); kotakJudul(g, { baris: ['Episode ' + al.episode], px: 42 }, '#ffd84d', '#2b2033'); } g.restore();
    }
    if (al.suka && !al.akhir && t > al.dur - 2.4) { const u = S.pantul((t - al.dur + 2.4) / .25); g.save(); g.translate(W / 2, 384); g.scale(u, u); hati(g, 0, 0, 62 + Math.sin(t * 9) * 4); g.restore(); }
    const k = o.tanpaDialog ? null : al.teks.find(x => t >= x.t0 && t < x.t1); if (!k) return;
    const m = S.pantul((t - k.t0) / .16), z = .9 + .1 * m, akhir = clamp((k.t1 - t) / .1, 0, 1), LH = 88;
    g.save(); g.globalAlpha = Math.min(clamp((t - k.t0) / .06, 0, 1), akhir); g.translate(W / 2, S.adeganPada(al, t).kamera.some(x => x.jenis === 'sisip' && t >= x.t && t < x.t1) ? 1318 : 1244); g.scale(z, z);
    let px = 82; g.font = '800 ' + px + 'px ' + S.HURUF; const lebar = Math.max(...k.baris.map(b => g.measureText(b).width)); if (lebar > 940) px = Math.floor(px * 940 / lebar);
    g.font = '800 ' + px + 'px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    k.baris.forEach((b, i) => { const y = (i - (k.baris.length - 1) / 2) * LH * px / 82; g.lineWidth = 24; g.strokeStyle = '#1b1322'; g.strokeText(b, 0, y); });
    k.baris.forEach((b, i) => { const y = (i - (k.baris.length - 1) / 2) * LH * px / 82; g.fillStyle = k.warna; g.fillText(b, 0, y); });
    g.restore();
  };

  // g: konteks 2D; skala: 1 = 1080x1920.
  S.bingkai = (g, al, t, skala, o) => {
    skala = skala || 1; t = clamp(t, 0, al.dur - 1e-4);
    const ad = S.adeganPada(al, t);
    g.save(); g.setTransform(skala, 0, 0, skala, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!ad) { g.fillStyle = '#1b1322'; g.fillRect(0, 0, W, H); g.restore(); return; }
    const c = S.kamera(ad, t);
    g.save(); g.translate(W / 2, H / 2); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
    S.gambarLatar(g, ad.latar, ad.waktu, t);
    const dlg = al.dialog.find(d => d.adegan === ad.no && t >= d.t - .02 && t <= d.t + d.dur);
    // yang sedang bicara digambar paling depan
    const urut = ad.tokoh.slice().sort((a, b) => (dlg && dlg.tokoh === a.i ? 1 : 0) - (dlg && dlg.tokoh === b.i ? 1 : 0));
    for (const k of urut) {
      const milik = dlg && dlg.tokoh === k.i && !dlg.hening, bicara = milik ? clamp(Math.min((t - dlg.t) / .08, (dlg.t + dlg.dur - t) / .08), 0, 1) : 0;
      S.gambarTokoh(g, k, S.keadaan(ad, k, t), t, milik ? S.mulut(dlg, t - dlg.t) : [0, .6], bicara);
    }
    if (S.gambarDepan) S.gambarDepan(g, ad.latar, ad.waktu, t);
    g.restore();
    S.suasana(g, ad.latar, ad.waktu, W, H);
    const pertama = ad.no === 0, terakhir = ad.no === al.adegan.length - 1;
    const gelap = Math.max(al.cepat && pertama ? 0 : 1 - (t - ad.t0) / (pertama ? .18 : .22), al.cepat && terakhir ? 0 : 1 - (ad.t1 - t) / (terakhir ? .45 : .22), 0);
    if (gelap > 0) { g.fillStyle = 'rgba(18,10,24,' + clamp(gelap, 0, 1) + ')'; g.fillRect(0, 0, W, H); }
    if (al.akhir && t >= al.akhir.t0 && !(o && o.tanpaDialog)) { // gambar terakhir digelapkan, lalu tulisannya masuk bergantian
      const e = al.akhir, u = t - e.t0, muncul = (d, y, r, f) => { if (u < d) return; const m = S.pantul((u - d) / .24); g.save(); g.translate(W / 2, y); g.rotate(r); g.scale(.7 + .3 * m, .7 + .3 * m); f(); g.restore(); };
      g.fillStyle = 'rgba(18,10,24,' + .62 * halus(u / .35) + ')'; g.fillRect(0, 0, W, H);
      muncul(.18, 860, -.035, () => kotakJudul(g, pecah(g, e.jenis === 'bersambung' ? 'Bersambung' : 'Tamat', 860, 1, 150), '#ffd84d', '#2b2033'));
      muncul(.5, 1052, 0, () => kotakJudul(g, pecah(g, e.seri + (e.episode ? ', episode ' + e.episode : ''), 860, 2, 58), '#fffdf8', '#2b2033'));
      if (al.akun) muncul(.8, 1192, 0, () => { g.font = '800 58px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#1b1322'; g.strokeText(al.akun, 0, 0); g.fillStyle = '#fffdf8'; g.fillText(al.akun, 0, 0); if (al.suka) hati(g, 0, 128, 56 + Math.sin(t * 9) * 4); });
    }
    if (!(o && o.tanpaDialog)) S.gambarSisip(g, al, t);
    S.gambarTeks(g, al, t, o);
    g.restore();
  };

  // Gambar sampul: saat paling ekspresif, dengan judul besar. Isinya tetap utuh saat dipotong 3:4 di halaman profil.
  const NILAI = { kaget: 6, tawa: 5, marah: 5, nangis: 4, tahan: 4, takut: 4, senang: 3, malu: 3, sinis: 2, sedih: 2, bingung: 2, capek: 1 };
  S.saatSampul = (al, p) => { if (typeof p.sampulT === 'number' && p.sampulT < al.dur) return p.sampulT; let baik = null, n = -1; for (const d of al.dialog) { if (d.hening || d.tokoh < 0) continue; const v = (NILAI[d.emosi] || 0) + (d.t < al.dur * .4 ? 1.5 : 0) - (d.t > al.dur * .8 ? 1 : 0) - (al.sisip.some(x => x.no === d.no) ? 3 : 0); if (v > n) { n = v; baik = d; } } return baik ? baik.t + Math.min(.45, baik.dur * .5) : Math.min(1, al.dur / 2); };
  S.sampul = (g, al, p, skala) => {
    skala = skala || 1; const t = S.saatSampul(al, p); S.bingkai(g, Object.assign({}, al, { judulLayar: '', suka: false }), t, skala, { tanpaDialog: true });
    g.save(); g.setTransform(skala, 0, 0, skala, 0, 0); const q = g.createLinearGradient(0, 980, 0, H); q.addColorStop(0, 'rgba(27,19,34,0)'); q.addColorStop(.55, 'rgba(27,19,34,.72)'); q.addColorStop(1, 'rgba(27,19,34,.9)'); g.fillStyle = q; g.fillRect(0, 980, W, H - 980);
    const b = pecah(g, p.judulLayar || p.judul, 900, 3, 156), lh = b.px * 1.08; g.font = '800 ' + b.px + 'px ' + S.HURUF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    b.baris.forEach((x, i) => { const y = 1420 + (i - (b.baris.length - 1) / 2) * lh; g.lineWidth = 30; g.strokeStyle = '#1b1322'; g.strokeText(x, W / 2, y); g.fillStyle = i === b.baris.length - 1 ? '#ffd84d' : '#ffffff'; g.fillText(x, W / 2, y); }); g.restore();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
