// dimotion: mengubah proyek menjadi alur waktu (dialog, mulut, kamera, teks layar).
(function (root) {
  const S = root.dimotion;
  const clamp = S.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const lerp = S.lerp = (a, b, k) => a + (b - a) * k;
  const halus = S.halus = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  S.pantul = k => { k = clamp(k, 0, 1) - 1; return 1 + k * k * (2.7 * k + 1.7); };
  S.acak = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  const ANGKA = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
  const DUR = { a: .115, i: .09, u: .095, e: .1, o: .105, x: .075 };

  // Ejaan Indonesia dekat sekali dengan bunyinya, jadi huruf bisa langsung menjadi bunyi mulut.
  S.bunyi = (teks, tempo) => {
    const s = teks.toLowerCase().replace(/\d/g, d => ' ' + ANGKA[d] + ' ').replace(/ai\b/g, 'ay').replace(/au\b/g, 'aw').replace(/x/g, 'ks').replace(/q/g, 'k');
    const out = []; let t = 0;
    const tambah = (jenis, d) => { d /= tempo; out.push({ jenis, t, d }); t += d; };
    for (let i = 0; i < s.length; i++) {
      const c = s[i], dua = s.substr(i, 2);
      if (dua === 'ng') { tambah('ŋ', .06); i++; }
      else if (dua === 'ny') { tambah('ñ', .06); i++; }
      else if (dua === 'sy') { tambah('s', .08); i++; }
      else if (dua === 'kh') { tambah('h', .06); i++; }
      else if ('aiueo'.includes(c)) {
        const awalan = c === 'e' && /[^aiueo\s]/.test(s[i + 1] || '') && /\b\w?$/.test(s.slice(0, i));
        tambah(awalan ? 'x' : c, awalan ? DUR.x : DUR[c]);
      }
      else if ('ptkbdgcj'.includes(c)) tambah(c, .062);
      else if ('sfvzh'.includes(c)) tambah(c, .07);
      else if ('mnlrwy'.includes(c)) tambah(c, .055);
      else if (',;:'.includes(c)) tambah('_', .2);
      else if ('.!?'.includes(c)) { if (out.length && out[out.length - 1].jenis !== '_') tambah('_', .26); }
      else if (/\s/.test(c)) { if (out.length && out[out.length - 1].jenis !== ' ' && out[out.length - 1].jenis !== '_') tambah(' ', .028); }
    }
    while (out.length && '_ '.includes(out[out.length - 1].jenis)) t = out.pop().t;
    return { bunyi: out, dur: Math.max(t, .3) };
  };
  // [bukaan, lebar]
  const MULUT = { a: [1, .75], i: [.34, 1], u: [.42, .2], e: [.55, .92], o: [.75, .35], x: [.4, .6], m: [0, .6], b: [0, .6], p: [0, .6], n: [.16, .7], 'ŋ': [.2, .6], 'ñ': [.18, .8], s: [.14, .95], z: [.14, .95], c: [.18, .8], j: [.2, .75], f: [.08, .7], v: [.08, .7], w: [.24, .2], y: [.28, .95], l: [.32, .7], r: [.3, .7], h: [.4, .65], t: [.16, .75], d: [.16, .75], k: [.26, .65], g: [.26, .65], ' ': [.1, .6], _: [0, .6] };
  const bukaBunyi = (bun, t) => {
    let lo = 0, hi = bun.length - 1;
    if (hi < 0 || t < 0) return [0, .6];
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bun[m].t <= t) lo = m; else hi = m - 1; }
    return t > bun[lo].t + bun[lo].d ? [0, .6] : MULUT[bun[lo].jenis] || [.2, .6];
  };
  // Bukaan mulut satu dialog pada waktu lokal t; dirata-rata sedikit supaya tidak patah.
  S.mulut = (d, t) => {
    if (t < 0 || t > d.dur || d.hening) return [0, .6];
    if (d.amplop) {
      const f = t * 60, i = Math.floor(f), a = lerp(d.amplop[i] || 0, d.amplop[i + 1] || 0, f - i);
      // bentuk bibir dari ejaan, disejajarkan ke rekaman lewat jumlah suara yang sudah lewat
      if (!d.sejajar) { let q = 0; d.sejajar = d.amplop.map(v => q += Math.min(1, v * 1.6 + .02)); d.durEja = d.bunyi.length ? d.bunyi[d.bunyi.length - 1].t + d.bunyi[d.bunyi.length - 1].d : 0; }
      const u = lerp(d.sejajar[Math.max(0, i - 1)] || 0, d.sejajar[Math.min(i, d.sejajar.length - 1)] || 0, f - i) / (d.sejajar[d.sejajar.length - 1] || 1) * d.durEja, e = [0, 0];
      for (let k = -2; k <= 2; k++) { const m = bukaBunyi(d.bunyi, u + k * .02); e[0] += m[0] / 5; e[1] += m[1] / 5; }
      return [clamp(a * (.45 + .75 * e[0]), 0, 1), e[1]];
    }
    const o = [0, 0];
    for (let k = -2; k <= 2; k++) { const m = bukaBunyi(d.bunyi, t + k * .016); o[0] += m[0] / 5; o[1] += m[1] / 5; }
    return o;
  };

  // Teks dibagi per frasa pendek, paling banyak dua baris di layar.
  const potongTeks = (teks) => {
    const kata = teks.split(/\s+/).filter(Boolean), bagian = []; let kini = [];
    const pjg = w => w.join(' ').length;
    for (const w of kata) {
      if (kini.length && pjg(kini.concat(w)) > 34) { bagian.push(kini); kini = []; }
      kini.push(w);
      if (/[,.!?;:]$/.test(w) && pjg(kini) > 14) { bagian.push(kini); kini = []; }
    }
    if (kini.length) bagian.push(kini);
    // kata tunggal di ujung ikut frasa sebelumnya kalau masih muat
    if (bagian.length > 1 && bagian[bagian.length - 1].length === 1 && pjg(bagian[bagian.length - 2]) + pjg(bagian[bagian.length - 1]) < 40) { const u = bagian.pop(); bagian[bagian.length - 1].push(...u); }
    return bagian.map(b => {
      const s = b.join(' ');
      let baris = [s];
      if (s.length > 20) {
        let terbaik = 1, beda = 1e9;
        for (let i = 1; i < b.length; i++) { const d = Math.abs(pjg(b.slice(0, i)) - pjg(b.slice(i)) + 1); if (d < beda) { beda = d; terbaik = i; } }
        if (b.length > 1) baris = [b.slice(0, terbaik).join(' '), b.slice(terbaik).join(' ')];
      }
      return baris.map(x => x.replace(/[.,;:]+$/, m => m === '...' ? m : ''));
    });
  };
  const beratTeks = s => Math.max(1, S.bunyi(s, 1).dur);

  S.LANTAI = 1440;
  // rapat: gaya cerita, orang banyak berdiri berdekatan seperti sedang berkerumun.
  const tataLetak = (n, rapat, latar) => {
    if (rapat && latar === 'jendela' && n < 3) return { x: [306, 782].slice(0, n), s: 1, z: 1.04 }; // tiang tengah jendela tidak menutupi wajah
    if (rapat && n === 3) return { x: [196, 540, 884], s: .92, z: 1 };
    if (rapat && n > 3) { const j = n === 4 ? 256 : 236; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s: .84, z: Math.min(1, 1080 / (n * j + 40)) }; }
    if (n <= 1) return { x: [540], s: 1.04, z: 1.12 };
    if (n === 2) return { x: [292, 788], s: 1, z: 1 };
    if (n === 3) return { x: [175, 540, 905], s: .88, z: 1 };
    const j = 330; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s: .84, z: 1080 / (n * j + 60) };
  };

  // Irama 3: tokoh berjalan masuk dan keluar, menoleh ke lawan bicaranya, dan menyerahkan barang. Kamera mengikuti siapa yang ada di adegan.
  const tataHidup = (n, latar) => {
    if (latar === 'jendela' && n < 3) return { x: [306, 782].slice(0, n), s: 1, z: 1.04 };
    if (n <= 1) return { x: [540], s: 1.04, z: 1 }; if (n === 2) return { x: [336, 744], s: 1, z: 1 };
    // Tiga orang atau lebih berdiri dua lapis: yang di belakang sedikit lebih jauh, di sela yang depan. Jadi kelompoknya rapat dan semua mulut tetap terlihat.
    const j = { 3: 280, 4: 218, 5: 190 }[n] || 168, s = { 3: .94, 4: .88, 5: .82 }[n] || .8; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s, z: 1, dalam: Array.from({ length: n }, (_, i) => (n % 2 ? i % 2 : (i + 1) % 2) ? 1 : 0) };
  };
  S.NAIK = 238; // lapis belakang digambar setinggi ini lebih jauh
  // Siapa yang di belakang: yang paling sedikit bicara. Yang bicara, datang, atau pergi berdiri di depan. Kalau seimbang, yang berkonde tidak di depan orang lain.
  const lapis = (ad, a) => { const T = ad.tokoh; if (T.length < 3) return; const n = k => k.nama.toLowerCase(), peran = k => a.baris.reduce((v, b) => v + (b.siapa.toLowerCase() === n(k) ? 1 + (b.gerak === 'masuk' || b.gerak === 'keluar' ? 1.5 : 0) + (b.beri ? 1.5 : 0) : (b.beri || '').toLowerCase() === n(k) ? 1.5 : 0), 0) - (k.c.rambut === 'konde' ? .6 : 0), jml = p => T.reduce((v, k, i) => v + (i % 2 === p ? peran(k) : 0), 0) / T.filter((k, i) => i % 2 === p).length, p = jml(1) <= jml(0) ? 1 : 0; T.forEach((k, i) => { k.dalam = i % 2 === p ? 1 : 0; }); };
  // Letak tokoh pada waktu t, dalam piksel dunia. jalur: potongan perjalanannya, urut waktu.
  S.posisi = (k, t) => { let x = k.x; if (!k.jalur) return x; for (const j of k.jalur) { if (t < j.t0) { if (j === k.jalur[0]) x = j.x0; break; } x = lerp(j.x0, j.x1, halus((t - j.t0) / (j.t1 - j.t0))); } return x; };
  S.adaDi = (k, t) => { let a = 0; for (const q of k.tampil) if (t >= q.t) a = q.ke; return a; };
  const berjalan = (k, t) => (k.jalur || []).find(j => t >= j.t0 && t < j.t1);
  const tepiKelompok = d => { const r = 205, x0 = Math.min(...d.map(k => k.x - r * k.s)), x1 = Math.max(...d.map(k => k.x + r * k.s)); return [x0, x1]; };
  // Nama yang disapa di dialog: di ujung kalimat, atau di awal sebelum koma. "Sari bawa apa" bukan sapaan.
  const POLOS = n => n.toLowerCase().replace(/^(pak|bu|mas|mbak|kak|bang|dek|si|nenek|kakek)\s+(?=\S)/, '');
  const disapa = (teks, ad, k) => { const t = teks.toLowerCase().replace(/["\u201c\u201d]/g, ''); for (const l of ad.tokoh) { if (l === k) continue; for (const n of [l.nama.toLowerCase(), POLOS(l.nama), l.nama.toLowerCase().split(' ')[0]]) { if (n.length < 2 || n === 'pak' && ad.tokoh.some(x => x !== l && x !== k && /^pak /i.test(x.nama)) || n === 'bu' && ad.tokoh.some(x => x !== l && x !== k && /^bu /i.test(x.nama))) continue; const e = n.replace(/[^a-z0-9 ]/g, '.'); if (new RegExp('(^|[,.!?]\\s*)' + e + '\\s*,|,\\s*' + e + '\\s*[.!?\u2026]*$|(^|[.!?]\\s*)' + e + '\\s*[.!?\u2026]*$').test(t)) return l; } } return null; };

  // Sisipan yang benar-benar tampil untuk satu dialog. Kartu berita memakai nama media dari sumber proyeknya bila tidak ditulis sendiri.
  S.sisipNya = (p, b) => {
    if (!b.sisip || b.sisip === 'tanpa' || !S.SISIPAN[b.sisip] || !String(b.sisipTeks || '').trim()) return null;
    const x = p.sumber, ket = String(b.sisipKet || '').trim(); return { jenis: b.sisip, teks: b.sisipTeks.trim(), ket: ket || (b.sisip === 'berita' && x ? [x.media, x.tanggal].filter(Boolean).join(', ') : '') };
  };
  // Detik ke berapa bagian yang disisipkan itu diucapkan.
  const saatUcap = (teks, cari, dur) => { const k = teks.toLowerCase(), i = k.indexOf((/\d[\d.,]*/.exec(cari) || cari.toLowerCase().match(/[a-z]{4,}/) || ['\u0000'])[0]), j = i < 0 && /\d/.test(cari) ? k.search(/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus)\s(puluh|belas|ratus|ribu|juta|miliar|triliun|persen|kali)/) : i; return j < 0 ? dur * .12 : j ? S.bunyi(teks.slice(0, j), 1).dur / S.bunyi(teks, 1).dur * dur : 0; };

  // Nama konkret saja: "dua langkah" dan "kunci jawaban" bukan petunjuk visual.
  const objek = /\b(langkah kaki|jejak kaki|pintu|cermin|petir|kilat|bayangan|hp|ponsel|handphone|kopi|surat|uang|duit|kipas|sapu|keranjang|rantang|piring|amplop|obat|payung|paket|kardus|laptop|tablet|robot|gembok|chip|kaca pembesar|kabel|kamera|mikrofon|kantong belanja)(?:nya|ku|mu)?\b/i;
  const namaObjek = { 'langkah kaki': 'langkah', 'jejak kaki': 'langkah', kilat: 'petir', ponsel: 'hp', handphone: 'hp', duit: 'uang', kardus: 'paket', 'kaca pembesar': 'lup', mikrofon: 'mik', 'kantong belanja': 'belanja' };
  const detailDialog = (b, t, dur, awal, terakhir) => {
    if (dur < 1.5 || b.beri || b.sisip === 'tanpa' || b.kamera && b.kamera !== 'otomatis' && b.asal?.kamera !== 'o') return;
    const kata = objek.exec(b.teks);
    if (!kata) return;
    const nama = kata[1].toLowerCase(), jenis = namaObjek[nama] || nama;
    if (jenis === 'bayangan' && !/\b(?:hilang|lenyap|menghilang|sirna)\b/i.test(b.teks)) return;
    // Sisakan waktu untuk melihat pembicara dan hindari potongan pendek di ujung kalimat.
    const akhir = t + dur + .12, lama = clamp(dur * .56, 1.35, 2.4);
    const ucap = saatUcap(b.teks, kata[0], dur);
    const t0 = Math.max(awal, t + .58, Math.min(t + ucap - .32, akhir - lama));
    if (akhir - t0 < 1 || t0 - (terakhir.get(jenis) ?? -Infinity) < 12) return;
    return { jenis, t0, t1: akhir - t0 - lama < .7 ? akhir : t0 + lama };
  };

  // Gaya cerita: apa yang dilakukan pendengar saat sebuah kalimat mengenai dia, dan apa yang dilakukan orang di sekitarnya.
  const KENA = { marah: ['kaget', ''], sinis: ['kaget', ''], tawa: ['malu', ''], nangis: ['sedih', 'dekap'], tahan: ['sedih', ''], kaget: ['bingung', ''], takut: ['kaget', ''], senang: ['senang', ''], sedih: ['sedih', ''] };
  const MENUDUH = /\b(kamu|situ|dirimu|anakmu|suamimu|istrimu|ibumu|pantes|pantesan|dasar)\b/;
  const SEKITAR = { marah: ['kaget', 'tutup'], sinis: ['sinis', 'bisik'], tawa: ['tawa', ''], nangis: ['sedih', ''], kaget: ['kaget', 'tutup'], takut: ['takut', ''], senang: ['senang', ''], sedih: ['sedih', ''], tahan: ['bingung', ''] };

  // klip: { [id baris]: { dur, amplop } } untuk baris yang punya rekaman suara.
  S.susun = (p, klip) => {
    klip = klip || {};
    const al = { fps: 30, adegan: [], dialog: [], teks: [], bunyi: [], sisip: [], dur: 0, akun: p.akun, cepat: !!p.hook, judulLayar: p.judulLayar || '', suka: !!p.suka };
    const cerita = p.irama >= 2, hidup = p.irama >= 3; if (cerita) { al.seri = p.seri || ''; al.episode = p.akhir === 'bersambung' || p.episode > 1 ? p.episode || 1 : 0; if (!al.judulLayar) al.judulLayar = al.seri; }
    const sorotan = new Map();
    let t = 0, no = 0, sejakReaksi = 9, bolehDetail = al.judulLayar ? 3 : 0;
    p.adegan.forEach((a, ia) => {
      const nama = S.hadir(a), tl = hidup ? tataHidup(nama.length, a.latar) : tataLetak(nama.length, cerita, a.latar);
      if (hidup) for (const n of nama.slice()) { const b = a.baris.find(x => x.siapa.toLowerCase() === n.toLowerCase()); if (nama.length > 2 && b && b.gerak === 'masuk') { const i = nama.indexOf(n); nama.splice(i, 1); i < (nama.length + 1) / 2 && i < nama.length ? nama.unshift(n) : nama.push(n); } } // yang datang belakangan berdiri di pinggir
      if (hidup && !a.hadir.length) for (const b of a.baris) if (b.beri) { const i = nama.findIndex(n => n.toLowerCase() === b.siapa.toLowerCase()), j = nama.findIndex(n => n.toLowerCase() === b.beri.toLowerCase()); if (i >= 0 && j >= 0 && Math.abs(i - j) > 1) nama.splice(i < j ? i + 1 : i - 0, 0, nama.splice(j, 1)[0]); } // yang menyerahkan dan yang menerima berdiri bersebelahan
      const ad = { no: ia, latar: a.latar, waktu: a.waktu, t0: t, tokoh: [], kamera: [], detail: [] }; if (cerita) ad.cerita = true;
      nama.forEach((n, i) => {
        const c = S.tokoh(p, n) || S.tokohBaru(n, i);
        const arah = nama.length === 1 ? 1 : tl.x[i] < 540 ? 1 : tl.x[i] > 540 ? -1 : 1;
        const barisku = a.baris.filter(b => b.siapa.toLowerCase() === n.toLowerCase());
        const telat = barisku.some(b => b.gerak === 'masuk');
        ad.tokoh.push({ c, nama: n, i, x: tl.x[i], s: tl.s * (c.tinggi || 1), arah, kunci: [{ t: -1, emosi: 'netral', pose: 'santai', benda: 'tanpa' }], tampil: telat ? [] : [{ t: -9, ke: 1 }], lihat: [] }); if (hidup) Object.assign(ad.tokoh[i], { hidup: true, jalur: [], bicara: [], dalam: tl.dalam ? tl.dalam[i] : 0 });
      });
      if (hidup) { ad.hidup = true; if (tl.dalam) lapis(ad, a); }
      const cari = n => ad.tokoh.find(k => k.nama.toLowerCase() === n.toLowerCase());
      // jalan(k, ke, t): tokoh melangkah ke titik lain. keTepi: titik di luar bingkai, di sisi yang terdekat.
      const adaKini = t => ad.tokoh.filter(l => S.adaDi(l, t));
      const jalan = (k, x1, t, laju) => { const x0 = S.posisi(k, t), d = clamp(Math.abs(x1 - x0) / (laju || 640), .35, 1.5); k.jalur.push({ t0: t, t1: t + d, x0, x1 }); k.x = x1; al.bunyi.push({ t, jenis: 'langkah', lama: d }); return d; };
      const keTepi = (k, d) => { const [a0, a1] = tepiKelompok(d.length ? d : [k]), kanan = d.length < 2 ? k.x >= 540 : k.x > (a0 + a1) / 2; return kanan ? Math.max(a1, k.x) + 420 : Math.min(a0, k.x) - 420; };
      const lega = (k, x, t) => ad.tokoh.every(l => l === k || !S.adaDi(l, t) || Math.abs(l.x - x) >= 180 * Math.min(l.s, k.s) || Math.abs(l.x - x) >= Math.abs(l.x - k.x)); // tidak menabrak yang lain
      const kini = {}; // emosi yang dipilih sendiri
      if (ia && a.efek && a.efek !== 'tanpa') al.bunyi.push({ t: Math.max(0, t - .2), jenis: a.efek });
      t += al.cepat && ia === 0 ? .1 : .45; // pembuka langsung bicara
      let bicaraLalu = null, urut = 0, terkena = null, serah = 0; const barang2 = x => !!x;
      a.baris.forEach((b, ib) => {
        const k = b.siapa === 'Narator' ? null : cari(b.siapa);
        const hening = /^[.…\s]+$/.test(b.teks), kl = hening ? null : klip[b.id];
        const ap = S.bunyi(b.teks, p.tempo || 1);
        const dur = kl ? kl.dur : hening ? 1.3 : Math.max(.75, ap.dur);
        const mulaiAdegan = t; serah = 0;
        const beri = hidup && k && b.beri ? cari(b.beri) : null, tujuan = hidup && k ? b.ke === 'penonton' ? -1 : (b.ke && cari(b.ke) !== k && cari(b.ke)) || beri || disapa(b.teks, ad, k) || (bicaraLalu && bicaraLalu !== k && S.adaDi(bicaraLalu, t) ? bicaraLalu : null) || (a.baris.slice(ib + 1).map(x => x.siapa !== 'Narator' && cari(x.siapa)).find(l => l && l !== k && S.adaDi(l, t))) || ad.tokoh.filter(l => l !== k && S.adaDi(l, t)).sort((x, y) => Math.abs(x.x - k.x) - Math.abs(y.x - k.x))[0] || null : null;
        if (k && b.gerak === 'masuk' && hidup) {
          if (!S.adaDi(k, t)) { const ke = k.x, d = adaKini(t), x0 = keTepi(k, d.concat(k)); k.tampil.push({ t, ke: 1 }); k.jalur.push({ t0: t - .01, t1: t, x0, x1: x0 }); const lama = jalan(k, ke, t); for (const l of d) l.lihat.push({ t: t + .15 + l.i * .06, ke: k.i }); t += lama * .72; }
        } else if (k && b.gerak === 'masuk') { k.tampil.push({ t, ke: 1 }); t += .55; }
        else if (hidup && k && !S.adaDi(k, t)) { k.tampil.push({ t: t - .01, ke: 1 }); k.jalur.push({ t0: t - .02, t1: t - .01, x0: k.x, x1: k.x }); }
        if (hidup && k && (b.gerak === 'hampiri' || b.gerak === 'mundur') && tujuan && tujuan !== -1) { const arah = Math.sign(tujuan.x - k.x) || 1, x = b.gerak === 'mundur' ? k.x - arah * 90 : tujuan.x - arah * Math.max(290 * k.s, Math.min(330 * k.s, Math.abs(tujuan.x - k.x) - 60)); if (b.gerak === 'mundur' ? lega(k, x, t) : Math.abs(tujuan.x - k.x) > 310 * k.s) t += jalan(k, x, t, 420) * .5; }
        if (beri && beri !== k && Math.abs(beri.x - k.x) > 520 * k.s) t += jalan(k, beri.x - Math.sign(beri.x - k.x) * 400 * k.s, t, 520) * .6;
        if (k) {
          const lalu = k.kunci[k.kunci.length - 1], emosi = b.emosi || kini[k.nama] || 'netral';
          if (b.emosi) kini[k.nama] = b.emosi;
          k.kunci.push({ t: t - .12, emosi, pose: b.pose || (b.benda && b.benda !== 'tanpa' ? 'pegang' : 'bicara'), benda: b.benda || lalu.benda, tanda: b.emosi && b.emosi !== lalu.emosi });
          k.kunci.push({ t: t + dur + .1, emosi, pose: b.pose && b.pose !== 'jelasin' && b.pose !== 'tunjuk' && b.pose !== 'lambai' ? b.pose : 'santai', benda: b.benda || lalu.benda });
          const r = S.REAKSI[b.emosi];
          if (hidup) terkena = tujuan === -1 ? null : tujuan; else if (cerita) terkena = bicaraLalu && bicaraLalu !== k ? bicaraLalu : (a.baris.slice(ib + 1).map(x => x.siapa !== 'Narator' && cari(x.siapa)).find(l => l && l !== k) || ad.tokoh.find(l => l !== k) || null);
          if (cerita) { for (const l of ad.tokoh) if (l !== k && !(l.sibuk > t)) {
            const u = l.kunci[l.kunci.length - 1], q = l === terkena && (b.emosi === 'sinis' || b.emosi === 'tawa') && MENUDUH.test(b.teks.toLowerCase()) ? ['tahan', ''] : (l === terkena ? KENA : SEKITAR)[b.emosi];
            if (q && !(u.emosi === 'nangis' && q[0] !== 'nangis')) { const s = t + Math.min(.6, dur * .4) + l.i * .07; if (s > u.t) l.kunci.push({ t: s, emosi: q[0], pose: q[1] || (['pinggang', 'lipat', 'dekap', 'pegang'].includes(u.pose) ? u.pose : 'santai'), benda: u.benda, tanda: q[0] !== u.emosi && l === terkena }); }
            l.lihat.push({ t: t + .1 + l.i * .05, ke: k.i });
          } if (hidup && b.emosi === 'marah' && terkena && !b.gerak && !barang2(beri) && Math.abs(terkena.x - k.x) > 330 * k.s && Math.abs(terkena.i - k.i) === 1) { const arah = Math.sign(terkena.x - k.x); if (lega(k, k.x + arah * 60, t)) jalan(k, k.x + arah * Math.min(64, Math.abs(terkena.x - k.x) - 300 * k.s), t + .05, 260); }
          if (beri) beri.lihat.push({ t: t + .1, ke: k.i }); } else for (const l of ad.tokoh) if (l !== k) {
            const u = l.kunci[l.kunci.length - 1];
            if (r && !kini[l.nama]) l.kunci.push({ t: t + .35 + l.i * .08, emosi: r, pose: u.pose, benda: u.benda });
            l.lihat.push({ t: t + .1 + l.i * .05, ke: k.i });
          }
          const lawan = bicaraLalu && bicaraLalu !== k ? bicaraLalu : ad.tokoh.find(l => l !== k);
          k.lihat.push({ t: t - .1, ke: hidup ? tujuan && tujuan !== -1 ? tujuan.i : -1 : lawan ? lawan.i : -1 }); if (hidup && !hening) k.bicara.push([t, t + dur, kl?.amplop]);
          // Menyerahkan barang: tangan terulur di tengah kalimat, bertemu, lalu barangnya berpindah.
          const barang = beri && beri !== k ? b.benda && b.benda !== 'tanpa' ? b.benda : lalu.benda : 'tanpa';
          if (barang && barang !== 'tanpa') {
            const ts = t + clamp(dur * .62, .55, 1.7), tuju = [k.i, beri.i], r = beri.kunci[beri.kunci.length - 1]; serah = Math.max(0, ts + .55 - (t + dur + .34));
            const wajah = r.emosi === 'netral' && b.emosi ? (S.REAKSI[b.emosi] || KENA[b.emosi] && KENA[b.emosi][0] || 'netral') : r.emosi;
            k.kunci.pop(); k.kunci.push({ t: t + .1, emosi, pose: 'ulur', benda: barang, tuju }, { t: ts + .1, emosi, pose: 'santai', benda: 'tanpa' });
            beri.kunci.push({ t: ts - .42, emosi: wajah, pose: 'ulur', benda: r.benda === barang ? 'tanpa' : r.benda, tuju, tanda: false }, { t: ts, emosi: wajah, pose: 'ulur', benda: barang, tuju }, { t: ts + .32, emosi: wajah, pose: 'pegang', benda: barang });
            beri.sibuk = ts + .32; k.kunci[k.kunci.length - 1].t = ts + .1; al.bunyi.push({ t: ts - .02, jenis: 'serah' });
          }
          if (b.efek) { if (b.efek !== 'tanpa' && !S.EFEK_AKHIR[b.efek]) al.bunyi.push({ t: t - .1, jenis: b.efek }); }
          else if (b.emosi === 'kaget') al.bunyi.push({ t: t - .1, jenis: 'kaget' });
          else if (b.emosi && b.emosi !== lalu.emosi) al.bunyi.push({ t: t - .1, jenis: 'pop' });
        }
        // Kamera: awal adegan lebar, lalu mendekat ke yang bicara, sesekali kembali lebar.
        let kam = b.kamera && b.kamera !== 'otomatis' ? b.kamera : '', pelan = null;
        if (!kam && hidup && !k && urut > 0 && ad.tokoh.length) { const u = ad.kamera[ad.kamera.length - 1], n = adaKini(t).length, l = bicaraLalu || ad.tokoh[0]; kam = u && u.sasar === l.i && (u.jenis === 'dekat' || u.jenis === 'sangat') && dur > 1.6 && n > 1 ? 'lebar' : 'dekat'; if (kam === 'lebar') pelan = l; }
        if (!kam && cerita && !k && urut > 0) kam = 'dekat';
        const kLalu = ad.kamera[ad.kamera.length - 1], nAda = hidup ? adaKini(t).length : 0;
        if (!kam && hidup && k) {
          if (b.gerak && b.gerak !== 'diam') kam = 'lebar'; else if (beri && beri !== k) kam = 'berdua'; else if (urut === 0) kam = 'lebar';
          else if (['kaget', 'nangis', 'marah', 'takut', 'sedih', 'tahan'].includes(b.emosi)) kam = kLalu && kLalu.sasar === k.i && kLalu.jenis === 'dekat' ? 'sangat' : 'dekat';
          else { const p1 = nAda > 2 ? ['berdua', 'dekat', 'bahu', 'berdua', 'sedang', 'lebar'] : nAda === 2 ? ['dekat', 'bahu', 'sedang', 'lebar', 'bahu'] : ['sedang', 'dekat']; kam = p1[urut % p1.length]; if (kLalu && kLalu.jenis === kam && kLalu.sasar === k.i) kam = p1[(urut + 1) % p1.length]; }
          if ((kam === 'berdua' || kam === 'bahu') && (!tujuan || tujuan === -1 || !S.adaDi(tujuan, t))) kam = 'sedang';
        }
        if (!kam) {
          if (!k || urut === 0 || b.gerak && b.gerak !== 'diam') kam = 'lebar';
          else if (ad.tokoh.length === 1) kam = urut % 2 ? 'dekat' : 'sedang';
          else if (['kaget', 'nangis', 'marah', 'takut', 'sedih', 'tahan'].includes(b.emosi)) kam = 'dekat';
          else kam = ['sedang', 'dekat', 'dekat', 'lebar'][urut % 4];
        }
        const sp = hening ? null : S.sisipNya(p, b), layar = sp && (sp.jenis === 'hp' || sp.jenis === 'chat'); let jeda = 0;
        const detail = hidup && p.bentuk !== 'fakta' && !sp && !hening && detailDialog(b, t, dur, bolehDetail, sorotan);
        if (detail) {
          detail.tokoh = k ? k.i : -1;
          ad.detail.push(detail); sorotan.set(detail.jenis, detail.t1); bolehDetail = detail.t1 + 2.4;
          if (kam === 'dekat' || kam === 'sangat') kam = nAda === 2 && tujuan && tujuan !== -1 ? 'berdua' : 'sedang';
        }
        if (sp && !((b.asal || {}).kamera === 't' && b.kamera === 'lebar')) kam = layar ? 'sisipHp' : 'sisip';
        if (sp) {
          const kata = (sp.teks + ' ' + (sp.jenis === 'angka' ? sp.ket : '')).split(/\s+/).length, lama = clamp(1.1 + .2 * kata + (sp.jenis === 'chat' ? .4 : 0), 1.7, 3), ujung = t + dur + .3;
          const t0 = Math.max(t - .02, Math.min(t + saatUcap(b.teks, sp.teks, dur) - .1, ujung - lama)), t1 = Math.max(ujung, t0 + lama); jeda = Math.max(0, t1 - .06 - (t + dur + .34));
          al.sisip.push(Object.assign(sp, { no, t0, t1, waktu: a.waktu, sisi: S.sisiHp ? S.sisiHp(k) : 1, ruang: al.judulLayar && t0 < 3 ? [476, 836] : [300, 800] }));
          al.bunyi.push({ t: Math.max(0, t0 - .03), jenis: { angka: 'naik', berita: 'kertas', hp: 'getar', chat: 'pesan' }[sp.jenis] });
        }
        const ekor = S.EFEK_AKHIR[b.efek] || 0; if (ekor) al.bunyi.push({ t: hening ? t + .1 : t + dur + .06, jenis: b.efek }); if (ekor && !hening) jeda = Math.max(jeda, ekor);
        if (!k && b.efek && b.efek !== 'tanpa' && !ekor) al.bunyi.push({ t: Math.max(0, t - .1), jenis: b.efek });
        if (!hening || k) urut++;
        const kl0 = ad.kamera[ad.kamera.length - 1], sasar = k ? k.i : cerita && urut > 1 ? (bicaraLalu || ad.tokoh[0] || { i: -1 }).i : -1; // narator di tengah cerita: wajah yang terakhir bicara
        const lawanK = hidup && k && tujuan && tujuan !== -1 ? tujuan.i : -1;
        if (!kl0 || kl0.jenis !== kam || kam !== 'lebar' && kl0.sasar !== sasar || kam === 'berdua' && kl0.lawan !== lawanK || hidup && b.gerak && b.gerak !== 'diam') ad.kamera.push(Object.assign({ t: ad.kamera.length ? mulaiAdegan - .1 : ad.t0, jenis: kam, sasar, kejut: b.emosi === 'kaget' }, hidup ? { lawan: lawanK } : null));
        if (pelan) ad.kamera.push({ t: t + dur * .5, jenis: 'dekat', sasar: pelan.i, lawan: -1 });
        // Gambar lebar cukup sebentar: sesudah semua orang terlihat, potong ke yang bicara.
        if (hidup && k && kam === 'lebar' && !(b.kamera && b.kamera !== 'otomatis') && dur > 2.1 && !sp && !detail) ad.kamera.push({ t: t + Math.min(1.5, dur * .5), jenis: nAda > 2 && lawanK >= 0 ? 'berdua' : 'dekat', sasar: k.i, lawan: lawanK });
        const d = { no: no++, id: b.id, siapa: b.siapa, tokoh: k ? k.i : -1, adegan: ia, t, dur, teks: b.teks, bunyi: ap.bunyi, amplop: kl && kl.amplop, hening, c: k ? k.c : null, emosi: b.emosi || (k && kini[k.nama]) || 'netral' };
        al.dialog.push(d);
        if (!hening) {
          const bag = potongTeks(b.teks), berat = bag.map(x => beratTeks(x.join(' '))), jml = berat.reduce((x, y) => x + y, 0);
          let u = t;
          bag.forEach((baris, i) => { const l = dur * berat[i] / jml; al.teks.push({ t0: u - (i ? 0 : .05), t1: u + l + (i === bag.length - 1 ? .22 : 0), baris, warna: k ? k.c.teks : '#ffffff' }); u += l; });
        }
        // Potongan reaksi: wajah yang terkena kalimat tadi, sebentar dan tanpa bicara.
        const depan = a.baris[ib + 1]; sejakReaksi++;
        if (cerita && k && terkena && !hening && !sp && !ekor && !b.gerak && sejakReaksi > 1 && ['marah', 'sinis', 'kaget', 'nangis', 'tahan'].includes(b.emosi) && ad.tokoh.length > 1 && !(depan && (depan.siapa === 'Narator' || /^[.…\s]+$/.test(depan.teks)))) {
          const lagi = depan && depan.siapa.toLowerCase() === terkena.nama.toLowerCase(), l = lagi ? .6 : .95; ad.kamera.push(Object.assign({ t: t + dur + .14, jenis: 'dekat', sasar: terkena.i }, hidup ? { lawan: k.i } : null)); jeda = Math.max(jeda, l); sejakReaksi = 0;
        }
        jeda = Math.max(jeda, serah); t += dur + (hening ? .1 : .34) + jeda;
        // Jangan kembali ke wajah selama beberapa bingkai saja sebelum potong atau gelap.
        if (detail && !jeda && b.gerak !== 'keluar' && t - detail.t1 < .35) detail.t1 = depan ? t - .1 : t + .4;
        if (k && b.gerak === 'keluar' && hidup) { const d = adaKini(t), mulai = t - .18, x1 = keTepi(k, d), lama = jalan(k, x1, mulai); k.kunci.push({ t: mulai, emosi: k.kunci[k.kunci.length - 1].emosi, pose: 'santai', benda: k.kunci[k.kunci.length - 1].benda }); k.tampil.push({ t: mulai + lama, ke: 0 }); ad.kamera.push({ t: mulai - .02, jenis: 'lebar', sasar: -1, lawan: -1, pergi: k.i }); for (const l of d) if (l !== k) l.lihat.push({ t: mulai + .2 + l.i * .06, ke: k.i }); t += lama * .8; }
        else if (k && b.gerak === 'keluar') { k.tampil.push({ t: t - .15, ke: 0 }); t += .6; }
        if (k) bicaraLalu = k;
      });
      t += .4;
      ad.t1 = t; ad.z = tl.z; if (hidup) for (const k of ad.tokoh) { k.kunci.sort((x, y) => x.t - y.t); k.lihat.sort((x, y) => x.t - y.t); } if (hidup) ad.kamera.sort((x, y) => x.t - y.t);
      ad.kamera.forEach((c, i) => c.t1 = i + 1 < ad.kamera.length ? ad.kamera[i + 1].t : t);
      al.adegan.push(ad);
    });
    if (cerita && p.akhir && al.adegan.length) { // layar akhir di atas gambar terakhir
      const ad = al.adegan[al.adegan.length - 1], t0 = t - .1; al.akhir = { t0, jenis: p.akhir, seri: al.seri || p.judul, episode: al.episode }; t += 2.7; ad.t1 = t; if (ad.kamera.length) ad.kamera[ad.kamera.length - 1].t1 = t; al.bunyi.push({ t: Math.max(0, t0 - .02), jenis: p.akhir === 'bersambung' ? 'dentum' : 'kilau' });
    }
    al.dur = Math.max(t, .5);
    return al;
  };

  // Keadaan satu tokoh pada waktu t: nilai muka yang sudah dihaluskan, pose, arah pandang.
  // Gerak naik lalu reda. Hitung dari waktu dialog, bukan keadaan bingkai sebelumnya.
  const denyut = (u, naik, turun) => halus(1 + (u < 0 ? u / naik : -u / turun));
  const tekanan = (u, dur, tengah) => -.4 * denyut(u + .045, .18, .16) + denyut(u - .18, .19, .43)
    + (dur > 1.6 ? .68 * denyut(u - tengah, .25, .5) : 0) + .55 * denyut(u - dur + .13, .22, .36);
  // Ratakan amplop 60 Hz agar bahu tidak ikut bergetar di setiap suku kata.
  const tenaga = (amplop, u) => {
    const f = u * 60; let n = 0;
    for (let i = Math.max(0, Math.ceil(f - 12)); i <= f + 12 && i < amplop.length; i++) n += amplop[i] * (12 - Math.abs(i - f));
    return clamp(n / 96, 0, 1);
  };
  const kemiringan = (emosi, bic) => emosi === 'takut' || emosi === 'kaget' ? -.8 : bic * (emosi === 'marah' ? 1.6 : 1);
  S.keadaan = (ad, k, t) => {
    const kk = k.kunci; let i = 0;
    while (i + 1 < kk.length && kk[i + 1].t <= t) i++;
    const b = kk[i], a = kk[Math.max(0, i - 1)], sela = k.hidup && kk[i + 1] ? kk[i + 1].t - b.t : Infinity;
    const m = halus((t - b.t) / Math.min(.22, sela)), va = S.EMOSI[a.emosi].v, vb = S.EMOSI[b.emosi].v, v = {};
    for (const n in vb) v[n] = lerp(va[n], vb[n], m);
    if (k.hidup) {
      const x = S.posisi(k, t), arahPada = u => { const w = berjalan(k, u); if (w && Math.abs(w.x1 - w.x0) > 130 && !(u > w.t1 - .12)) return Math.sign(w.x1 - w.x0); let q = null; for (const l of k.lihat) if (l.t <= u && l.ke >= 0) q = l; if (!q) return k.arah; const d = S.posisi(ad.tokoh[q.ke], u) - S.posisi(k, u); return Math.abs(d) < 8 ? k.arah : Math.sign(d); };
      let f = 0; for (let n = 0; n < 7; n++) f += arahPada(t - n * .024) / 7; let q = null; for (const l of k.lihat) if (l.t <= t) q = l; const w = berjalan(k, t), tepat = q && q.ke < 0, jarak = q && q.ke >= 0 ? Math.abs(S.posisi(ad.tokoh[q.ke], t) - x) : 420;
      const lihat = (tepat && !w ? .1 : clamp(jarak / 460, .62, 1)) * f;
      let bic = 0, aksen = 0, angguk = 0, dengar = 0;
      for (const l of ad.tokoh) for (const r of l.bicara) {
        const u = t - r[0], akhir = t - r[1];
        if (u < -.3) break;
        if (akhir > .72) continue;
        const variasi = S.acak(r[0] + k.i * 3);
        if (l !== k) {
          const jeda = .14 + variasi * .18;
          dengar += (.55 + variasi * .35) * (denyut(akhir - jeda, .19, .39) - .6 * denyut(u - jeda - .2, .18, .48));
          continue;
        }
        const dur = r[1] - r[0], tengah = dur * (.42 + variasi * .19), kuat = r[2] ? tenaga(r[2], u) : 0;
        bic = Math.max(bic, halus((u + .15) / .38) * halus((.31 - akhir) / .48));
        aksen += tekanan(u + .06, dur, tengah) * (r[2] ? .55 : 1) + kuat * .78;
        angguk += tekanan(u - .045, dur, tengah) * (r[2] ? .62 : 1) + kuat * .47;
      }
      dengar *= 1 - bic;
      const condong = tepat ? 0 : lerp(kemiringan(a.emosi, bic), kemiringan(b.emosi, bic), m);
      const miring = .11 * lerp(+(a.emosi === 'bingung'), +(b.emosi === 'bingung'), m) + .03 * halus(v.bt / .45);
      v.by += 5 * aksen - 7 * dengar;
      v.py += .32 * (dengar - aksen);
      return { v, emosi: b.emosi, sejakEmosi: b.tanda ? t - b.t : 9, pose: b.pose, pose0: a.pose, mPose: halus((t - b.t) / Math.min(.3, sela)), benda: b.benda, tuju: b.tuju, tuju0: a.tuju, lihat, hadir: S.adaDi(k, t), jalan: w ? Math.min(1, Math.abs(w.x1 - w.x0) / 150) * halus((t - w.t0) / .12) * halus((w.t1 - t) / .16) : 0, dari: 1, hidup: true, x, arah: f, condong, miring, aksen, angguk, dengar };
    }
    let j = -1; while (j + 1 < k.lihat.length && k.lihat[j + 1].t <= t) j++;
    const arahKe = q => q < 0 ? .12 * k.arah : clamp((ad.tokoh[q].x - k.x) / 420, -1, 1);
    const l1 = j < 0 ? k.arah * .55 : arahKe(k.lihat[j].ke), l0 = j < 1 ? k.arah * .55 : arahKe(k.lihat[j - 1].ke);
    const lihat = lerp(l0, l1, j < 0 ? 1 : halus((t - k.lihat[j].t) / .28));
    let h = 0, jalan = 0, dari = 0;
    for (const q of k.tampil) { const u = clamp((t - q.t) / .7, 0, 1); if (t >= q.t) { h = q.ke ? u : 1 - u; if (u < 1) { jalan = 1; } dari = q.ke; } }
    return { v, emosi: b.emosi, sejakEmosi: b.tanda ? t - b.t : 9, pose: b.pose, pose0: a.pose, mPose: S.pantul((t - b.t) / .34), benda: b.benda, lihat, hadir: h, jalan, dari };
  };
  S.adeganPada = (al, t) => { for (const a of al.adegan) if (t < a.t1) return a; return al.adegan[al.adegan.length - 1]; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
