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
  const tataLetak = (n, rapat) => {
    if (rapat && n === 3) return { x: [196, 540, 884], s: .92, z: 1 };
    if (rapat && n > 3) { const j = n === 4 ? 256 : 236; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s: .84, z: Math.min(1, 1080 / (n * j + 40)) }; }
    if (n <= 1) return { x: [540], s: 1.04, z: 1.12 };
    if (n === 2) return { x: [292, 788], s: 1, z: 1 };
    if (n === 3) return { x: [175, 540, 905], s: .88, z: 1 };
    const j = 330; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s: .84, z: 1080 / (n * j + 60) };
  };

  // Irama 3: tokoh berjalan masuk dan keluar, menoleh ke lawan bicaranya, dan menyerahkan barang. Kamera mengikuti siapa yang ada di adegan.
  const tataHidup = n => {
    if (n <= 1) return { x: [540], s: 1.04, z: 1 }; if (n === 2) return { x: [316, 764], s: 1, z: 1 };
    // Tiga orang atau lebih berdiri dua lapis: yang di belakang sedikit lebih jauh, di sela yang depan. Jadi kelompoknya rapat dan semua mulut tetap terlihat.
    const j = { 3: 325, 4: 218, 5: 190 }[n] || 168, s = { 3: .94, 4: .88, 5: .82 }[n] || .8; return { x: Array.from({ length: n }, (_, i) => 540 + (i - (n - 1) / 2) * j), s, z: 1, dalam: Array.from({ length: n }, (_, i) => (n % 2 ? i % 2 : (i + 1) % 2) ? 1 : 0) };
  };
  S.NAIK = 155; // lapis belakang digambar setinggi ini lebih jauh
  // Siapa yang di belakang: yang paling sedikit bicara. Yang bicara, datang, atau pergi berdiri di depan. Kalau seimbang, yang berkonde tidak di depan orang lain.
  const lapis = (ad, a) => { const T = ad.tokoh; if (T.length < 3) return; const n = k => k.nama.toLowerCase(), peran = k => a.baris.reduce((v, b) => v + (b.siapa.toLowerCase() === n(k) ? 1 + (b.gerak === 'masuk' || b.gerak === 'keluar' ? 1.5 : 0) + (b.beri ? 1.5 : 0) : (b.beri || '').toLowerCase() === n(k) ? 1.5 : 0), 0) - (k.c.rambut === 'konde' ? .6 : 0), jml = p => T.reduce((v, k, i) => v + (i % 2 === p ? peran(k) : 0), 0) / T.filter((k, i) => i % 2 === p).length, p = jml(1) <= jml(0) ? 1 : 0; T.forEach((k, i) => { k.dalam = i % 2 === p ? 1 : 0; }); };
  // Letak tokoh pada waktu t, dalam piksel dunia. jalur: potongan perjalanannya, urut waktu.
  S.posisi = (k, t) => { let x = k.x; if (!k.jalur) return x; for (const j of k.jalur) { if (t < j.t0) { if (j === k.jalur[0]) x = j.x0; break; } x = lerp(j.x0, j.x1, halus((t - j.t0) / (j.t1 - j.t0))); } return x; };
  S.adaDi = (k, t) => { let a = 0; for (const q of k.tampil) if (t >= q.t) a = q.pudar && t < q.t + q.dur ? 1 : q.ke; return a; };
  S.pudarDi = (k, t) => { let p = 1; for (const q of k.tampil) if (t >= q.t) p = q.pudar ? (t < q.t + q.dur ? 1 - halus((t - q.t) / q.dur) : 0) : q.ke; return p; };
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
  const objek = /\b(gumpalan rambut|helaian rambut|helaian hitam|rambut panjang|kepala manusia|kepala terbalik|mulutnya yang hitam|mulut\w*\s+menganga|kipas angin|baling-baling kipas|tangan tak kasat mata|tangan bayangan|tangan merayap|merayap dari kertas|merayap dari buku|nempel di kulit|buku sampul hitam|buku hitam|buku harian|buku sialan|diary|lembar ketujuh|halaman kelima|halaman berikutnya|kertas kusam|tulisan tangan|tinta pekat|dicoret tinta|kardus mie|kardus mi|bungkus mie|bungkus mi|bumbu mi|serpihan mi|mie instan|mi instan|mi hangat|mi goreng|mi rebus|mi kering|mangkuk|mangkok|bubur|soto|bakso|kompor|panci|wajan|gas dapur|sesosok|sosok bayangan|sosok hitam|sosok gelap|sosok putih|bayangan panjang|bayangan hitam|bayangan gelap|sumur|keran|air mengalir|ember|gayung|anak tangga|tangga|loteng|batu nisan|nisan|kuburan|makam|catatan|kertas kusut|kertas tua|tali lonceng|lonceng|bel|senter|gerbang|jam dinding|jam tangan|tengah malam|jam \d{1,2}|lilin|lentera|sandal|sendal|sepatu|bingkai foto|foto lama|foto|lukisan|jendela|langkah kaki|jejak kaki|pintu|cermin|petir|kilat|bayangan|hp|ponsel|handphone|kopi|surat|uang|duit|kipas|sapu|keranjang|rantang|piring|amplop|obat|payung|paket|kardus|laptop|tablet|robot|gembok|kunci|chip|kaca pembesar|kabel|kamera pengawas|layar kamera|layar cctv|cctv|monitor|lampu merah|tanda rekaman|on air|kamera|mikrofon|kantong belanja)(?:nya|ku|mu)?\b/i;
  const namaObjek = { 'gumpalan rambut': 'rambut', 'helaian rambut': 'rambut', 'helaian hitam': 'rambut', 'rambut panjang': 'rambut', 'kepala manusia': 'rambut', 'kepala terbalik': 'rambut', 'mulutnya yang hitam': 'rambut', 'kipas angin': 'kipasAngin', 'baling-baling kipas': 'kipasAngin', 'tangan tak kasat mata': 'tanganBayangan', 'tangan bayangan': 'tanganBayangan', 'tangan merayap': 'tanganBayangan', 'merayap dari kertas': 'tanganBayangan', 'merayap dari buku': 'tanganBayangan', 'nempel di kulit': 'tanganBayangan', 'buku sampul hitam': 'buku', 'buku hitam': 'buku', 'buku harian': 'buku', 'buku sialan': 'buku', diary: 'buku', 'lembar ketujuh': 'buku', 'halaman kelima': 'buku', 'halaman berikutnya': 'buku', 'kertas kusam': 'buku', 'tulisan tangan': 'buku', 'tinta pekat': 'buku', 'dicoret tinta': 'buku', 'kardus mie': 'kardusMi', 'kardus mi': 'kardusMi', 'bungkus mie': 'kardusMi', 'bungkus mi': 'kardusMi', 'bumbu mi': 'kardusMi', 'serpihan mi': 'kardusMi', 'mie instan': 'mangkuk', 'mi instan': 'mangkuk', 'mi hangat': 'mangkuk', 'mi goreng': 'mangkuk', 'mi rebus': 'mangkuk', 'mi kering': 'mangkuk', mangkok: 'mangkuk', bubur: 'mangkuk', soto: 'mangkuk', bakso: 'mangkuk', panci: 'kompor', wajan: 'kompor', 'gas dapur': 'kompor', sesosok: 'sosok', 'sosok bayangan': 'sosok', 'sosok hitam': 'sosok', 'sosok gelap': 'sosok', 'sosok putih': 'sosok', 'bayangan panjang': 'sosok', 'bayangan hitam': 'sosok', 'bayangan gelap': 'sosok', keran: 'sumur', 'air mengalir': 'sumur', ember: 'sumur', gayung: 'sumur', 'anak tangga': 'tangga', loteng: 'tangga', 'batu nisan': 'nisan', kuburan: 'nisan', makam: 'nisan', 'kertas kusut': 'catatan', 'kertas tua': 'catatan', 'tali lonceng': 'lonceng', bel: 'lonceng', 'jam dinding': 'jam', 'jam tangan': 'jam', 'tengah malam': 'jam', lentera: 'lilin', sendal: 'sandal', sepatu: 'sandal', 'bingkai foto': 'foto', 'foto lama': 'foto', lukisan: 'foto', 'langkah kaki': 'langkah', 'jejak kaki': 'langkah', kilat: 'petir', ponsel: 'hp', handphone: 'hp', duit: 'uang', kardus: 'paket', 'kaca pembesar': 'lup', 'kamera pengawas': 'cctv', 'layar kamera': 'cctv', 'layar cctv': 'cctv', cctv: 'cctv', monitor: 'cctv', 'lampu merah': 'lampuRekam', 'tanda rekaman': 'lampuRekam', 'on air': 'lampuRekam', mikrofon: 'mik', 'kantong belanja': 'belanja' };
  const detailDialog = (b, t, dur, awal, terakhir, ib) => {
    if (dur < 1.5 || b.beri || b.sisip === 'tanpa' || b.kamera && b.kamera !== 'otomatis' && b.asal?.kamera !== 'o') return;
    const kata = objek.exec(b.teks);
    if (!kata) return;
    if (S.konteksTolak && S.konteksTolak(b.teks, kata.index, kata[0], 'detail')) return;
    const nama = kata[1].toLowerCase(), jenis = /^jam \d/.test(nama) ? 'jam' : /^mulut\w*\s+menganga/.test(nama) ? 'rambut' : (namaObjek[nama] || nama);
    if (jenis === 'bayangan' && !/\b(?:hilang|lenyap|menghilang|sirna)\b/i.test(b.teks)) return;
    if (nama === 'kardus' && /\b(mi|mie|instan|makan|bungkus|minum|air|bumbu)\b/i.test(b.teks)) return;
    if (jenis === 'uang' && /\b(meninggal|mati|kelaparan|kubur|arwah|jenazah)\b/i.test(b.teks)) return;
    if (nama === 'tengah malam' && ib < 2) return;
    // Sisakan waktu untuk melihat pembicara dan hindari potongan pendek di ujung kalimat.
    const akhir = t + dur + .12, lama = clamp(dur * .56, 1.35, 2.4);
    const ucap = saatUcap(b.teks, kata[0], dur);
    const t0 = Math.max(awal, t + .58, Math.min(t + ucap - .32, akhir - lama));
    if (akhir - t0 < 1 || t0 - (terakhir.get(jenis) ?? -Infinity) < (jenis === 'buku' || jenis === 'rambut' ? 8 : 12)) return;
    return { jenis, t0, t1: akhir - t0 - lama < .7 ? akhir : t0 + lama, teks: b.teks };
  };
  const LARI_TEKS = /\b(berlari|lari|kabur|melarikan diri|berhamburan)\b/i;
  const BUKAN_LARI = /\b(jangan|tidak|nggak|gak|tak|bukan|belum|gagal)\s+(?:(?:pernah|bisa|sanggup|sempat|mau)\s+)?(?:ber)?(?:lari|kabur)\b/i;
  const PERGI_NAR = /\b(pergi|keluar|meninggalkan|pulang)\b/i;
  const LENYAP_NAR = /\b(lenyap|menghilang|sirna|hilang\s+begitu\s+saja|raib)\b/i;
  const BUKAN_LENYAP = /\b(jangan|tidak|nggak|gak|tak|belum|bukan)\s+(?:pernah\s+|bisa\s+)?(?:lenyap|menghilang|sirna|raib)\b/i;
  const SOSOK_TEKS = /\b(sosok|bayangan\s+(?:panjang|hitam|gelap|tinggi|aneh|berdiri|jongkok|di\s+ambang|di\s+pojok)|hantu|arwah|penampakan|entitas|makhluk\s+gelap|mata\s+merah)\b/i;
  const BUKAN_SOSOK = /\b(bukan|tidak ada|nggak ada|gak ada|hilang|lenyap|bukan pencuri)\b/i;
  const SUASANA_TEKS = [
    ['matiLampu', /\b(lampu\w*\s+(?:tiba-tiba\s+|mendadak\s+)?(?:padam|mati)|listrik\s+(?:padam|mati)|gelap\s+gulita)\b/i],
    ['kilat', /\b(petir|kilat|halilintar|geledek)\b/i],
    ['dingin', /\b(sedingin|es batu|dingin\s+(?:banget|sekali|menusuk|mencekam)|udara\s+(?:mendadak\s+)?dingin|menggigil|membeku)\b/i],
    ['kabut', /\b(kabut\s+(?:tebal|pekat|turun|menyelimuti)|berkabut|asap\s+tebal)\b/i]
  ];
  const MUSIK_TEGANG = ['horor', 'mistis', 'psikologis', 'teror', 'kejut', 'tegang'];
  const POSE_LEPAS_BENDA = new Set(['tutup', 'mohon', 'lipat', 'pinggang', 'dekap', 'stop', 'tarik', 'pingsan', 'jidat', 'garuk', 'ketik', 'telepon', 'scroll', 'batin', 'duduk', 'jongkok']);
  const POSE_PAKAI_BENDA = new Set(['pegang', 'sorot', 'ulur', 'kipas']);
  const cocokAliasBenda = (kunci, teks) => {
    if (!kunci || kunci === 'tanpa') return false;
    const t = String(teks || '').toLowerCase();
    if (new RegExp('\\b' + kunci + '\\b', 'i').test(t)) return true;
    const daftar = S.BENDA && S.BENDA[kunci];
    return Array.isArray(daftar) && daftar.some(a => a && new RegExp('\\b' + String(a).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(t));
  };
  const PIVOT_HOOK = /^(hari pertama|malam itu|awalnya|sebelumnya|beberapa (?:menit|jam|hari|minggu|bulan) lalu|dulu|saat itu|waktu itu|semua bermula)\b/i;
  const NAR_MASUK = /\b(datang|masuk|mampir|muncul|tiba|menghampiri|mengetuk|membuka pintu)\b/i;
  const NAR_PEGANG = /\b(membawa|bawa|kubawa|menyalakan|kunyalakan|memegang|pegang|mengambil|kuambil|mengangkat|mengulurkan|membuka|kubuka|arahkan|mengarahkan)(?:nya)?\b/i;
  const NAR_LEPAS = /\b(menaruh|meletakkan|menjatuhkan|melepas|membuang|menyimpan|mematikan)\b/i;
  const NAR_LIHAT = /\b(menoleh|memandang|menatap|melihat|melirik|mengarahkan)\b/i;
  const NAR_AKU = /\b(aku|kubawa|kuambil|kunyalakan|kulihat|kututup|kubuka|diriku|membuatku|menatapku|mengawasiku|mengikutiku|menghampiriku)\b|\b(?:tangan|kaki|mata|kepala|telinga|tulang|hati|dada|leher|punggung|suara|langkah)ku\b/i;
  const NAR_EMOSI = [
    ['takut', /\b(merinding|gemetar|pucat|kaku|panik|ketakutan|ngeri)\b/i],
    ['kaget', /\b(terkejut|terperanjat|kaget|tersentak)\b/i],
    ['bingung', /\b(heran|bingung|tertegun)\b/i],
    ['nangis', /\b(menangis|berkaca-kaca|terisak)\b/i],
    ['marah', /\b(geram|marah|membentak)\b/i]
  ];
  const LOMPAT_SUB = /^(pukul\s+\w+|jam\s+(?:\d{1,2}|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|dua belas)|tengah malam|dini hari|beberapa\s+(?:menit|jam)\s+(?:kemudian|berlalu)|sejam\s+kemudian|menjelang\s+(?:subuh|pagi|malam)|tak\s+lama\s+kemudian|keesokan|besoknya|paginya|sorenya|malamnya)\b/i;
  const RUJUK_RUANG = /\b(di sana|ke sana|di atas situ|ke arah situ|di situ|ke situ)\b/i;
  const RUJUK_BENDA = /\b(benda itu|barang itu|mengambilnya|membawanya|memegangnya|membukanya|menyalakannya)\b/i;
  const cariUnsurTeks = (ad, teks) => {
    const unsur = ad.tempat && Array.isArray(ad.tempat.unsur) ? ad.tempat.unsur : [];
    const m = /\b(pintu|jendela|lemari|jam|meja|cermin|ranjang|kompor|layar|monitor|rak|sofa)\b/i.exec(teks || '');
    if (!m) return null;
    const nama = m[1].toLowerCase();
    const u = unsur.find(x => x.benda === nama || (nama === 'monitor' && x.benda === 'layar'));
    return u ? { benda: u.benda, arah: u.x < 50 ? -1 : 1 } : null;
  };
  const namaDiTeks = (tokohList, teks, kecuali) => {
    const t = String(teks || '').toLowerCase();
    for (const r of tokohList) {
      if (r === kecuali) continue;
      const n = r.nama.toLowerCase();
      if (t.includes(n)) return r;
      const kata = n.split(/\s+/).filter(w => w.length >= 3 && !/^(pak|bu|mas|mbak|kak|bang|dek)$/.test(w));
      if (kata.some(w => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(t))) return r;
    }
    return null;
  };

  // Gaya cerita: apa yang dilakukan pendengar saat sebuah kalimat mengenai dia, dan apa yang dilakukan orang di sekitarnya.
  const KENA = { marah: ['kaget', ''], sinis: ['kaget', ''], tawa: ['malu', ''], nangis: ['sedih', 'dekap'], tahan: ['sedih', ''], kaget: ['bingung', ''], takut: ['kaget', ''], senang: ['senang', ''], sedih: ['sedih', ''] };
  const MENUDUH = /\b(kamu|situ|dirimu|anakmu|suamimu|istrimu|ibumu|pantes|pantesan|dasar)\b/;
  const SEKITAR = { marah: ['kaget', 'tutup'], sinis: ['sinis', 'bisik'], tawa: ['tawa', ''], nangis: ['sedih', ''], kaget: ['kaget', 'tutup'], takut: ['takut', ''], senang: ['senang', ''], sedih: ['sedih', ''], tahan: ['bingung', ''] };

  S.progresKata = (d, t) => {
    if (!d || !d.amplop || d.amplop.length <= 4) return clamp((t - (d ? d.t : 0)) / Math.max(.1, d ? d.dur : .1), 0, 1);
    if (!d.kurva) { let q = 0; d.kurva = d.amplop.map(v => q += v > .08 ? v : .015); }
    const k = d.kurva, f = clamp((t - d.t) * 60, 0, k.length - 1), i = Math.floor(f);
    const v = lerp(k[i] || 0, k[Math.min(i + 1, k.length - 1)] || 0, f - i);
    return clamp(v / (k[k.length - 1] || 1), 0, 1);
  };
  S.waktuKurva = (amplop, dur, frac) => {
    if (!amplop || amplop.length <= 4) return dur * clamp(frac, 0, 1);
    let q = 0; const k = amplop.map(v => q += v > .08 ? v : .015), tot = k[k.length - 1] || 1, target = clamp(frac, 0, 1) * tot;
    let lo = 0, hi = k.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (k[m] < target) lo = m + 1; else hi = m; }
    const prev = lo > 0 ? k[lo - 1] : 0, span = Math.max(1e-6, k[lo] - prev);
    return clamp(((lo - 1 + (target - prev) / span) / (k.length - 1)) * dur, 0, dur);
  };
  // klip: { [id baris]: { dur, amplop } } untuk baris yang punya rekaman suara.
  S.susun = (p, klip) => {
    klip = klip || {};
    const al = { fps: 30, adegan: [], dialog: [], teks: [], bunyi: [], sisip: [], dur: 0, akun: p.akun, cepat: !!p.hook, judulLayar: p.judulLayar || '', suka: !!p.suka, gayaVisual: p.gayaVisual === '3d' ? '3d' : '2d', peringatan: p.peringatan || '', seram: MUSIK_TEGANG.includes(p.musik) || p.musik === 'misteri' };
    const cerita = p.irama >= 2, hidup = p.irama >= 3; if (cerita) { al.seri = p.seri || ''; al.episode = p.akhir === 'bersambung' || p.episode > 1 ? p.episode || 1 : 0; if (!al.judulLayar) al.judulLayar = al.seri; }
    const sorotan = new Map(), emosiAkhir = {}, bendaAkhir = {};
    let t = 0, no = 0, sejakReaksi = 9, bolehDetail = al.judulLayar ? 3 : 0;
    p.adegan.forEach((a, ia) => {
      const nama = S.hadir(a), tl = hidup ? tataHidup(nama.length) : tataLetak(nama.length, cerita);
      if (hidup) for (const n of nama.slice()) { const b = a.baris.find(x => x.siapa.toLowerCase() === n.toLowerCase()); if (nama.length > 2 && b && b.gerak === 'masuk') { const i = nama.indexOf(n); nama.splice(i, 1); i < (nama.length + 1) / 2 && i < nama.length ? nama.unshift(n) : nama.push(n); } } // yang datang belakangan berdiri di pinggir
      if (hidup && !a.hadir.length) for (const b of a.baris) if (b.beri) { const i = nama.findIndex(n => n.toLowerCase() === b.siapa.toLowerCase()), j = nama.findIndex(n => n.toLowerCase() === b.beri.toLowerCase()); if (i >= 0 && j >= 0 && Math.abs(i - j) > 1) nama.splice(i < j ? i + 1 : i - 0, 0, nama.splice(j, 1)[0]); } // yang menyerahkan dan yang menerima berdiri bersebelahan
      const ad = { no: ia, latar: a.latar, waktu: a.waktu, t0: t, tokoh: [], kamera: [], detail: [], suasana: [], sosok: [], lompat: [] }; if (cerita) ad.cerita = true; if (S.tempatSah(a)) ad.tempat = a.tempat;
      nama.forEach((n, i) => {
        const c = S.tokoh(p, n) || S.tokohBaru(n, i);
        const arah = nama.length === 1 ? 1 : tl.x[i] < 540 ? 1 : tl.x[i] > 540 ? -1 : 1;
        const barisku = a.baris.filter(b => b.siapa.toLowerCase() === n.toLowerCase());
        const ibM = hidup && nama.length > 1 ? a.baris.findIndex(b => b.siapa === 'Narator' && NAR_MASUK.test(b.teks) && namaDiTeks([{ nama: n }], b.teks)) : -1;
        const telatNar = ibM >= 0 && !a.baris.slice(0, ibM).some(b => b.siapa.toLowerCase() === n.toLowerCase()) && (!a.hadir.length || !a.hadir.some(h => h.toLowerCase() === n.toLowerCase()));
        const telat = barisku.some(b => b.gerak === 'masuk') || telatNar;
        const eLalu = ia > 0 && (MUSIK_TEGANG.includes(p.musik) || p.musik === 'misteri') ? emosiAkhir[n.toLowerCase()] : '';
        const eAwal = ['takut', 'kaget', 'sedih', 'marah'].includes(eLalu) ? (eLalu === 'sedih' ? 'sedih' : 'takut') : 'netral';
        const bLalu = ia > 0 ? bendaAkhir[n.toLowerCase()] : '';
        const awalTeks = a.baris.slice(0, 3).map(x => x.teks).join(' ');
        const bawaLagi = bLalu && bLalu !== 'tanpa' && (cocokAliasBenda(bLalu, awalTeks) || /\bbenda itu\b/i.test(awalTeks));
        ad.tokoh.push({ c, nama: n, i, x: tl.x[i], s: tl.s * (c.tinggi || 1), arah, kunci: [{ t: -1, emosi: eAwal, pose: 'santai', benda: bawaLagi ? bLalu : 'tanpa' }], tampil: telat ? [] : [{ t: -9, ke: 1 }], lihat: [], pegangBaris: 0 }); if (hidup) Object.assign(ad.tokoh[i], { hidup: true, jalur: [], bicara: [], dalam: tl.dalam ? tl.dalam[i] : 0 });
      });
      if (hidup) { ad.hidup = true; if (tl.dalam) lapis(ad, a); }
      const cari = n => ad.tokoh.find(k => k.nama.toLowerCase() === n.toLowerCase());
      // jalan(k, ke, t): tokoh melangkah ke titik lain. keTepi: titik di luar bingkai, di sisi yang terdekat.
      const adaKini = t => ad.tokoh.filter(l => S.adaDi(l, t));
      const jalan = (k, x1, t, laju, lari, durasi) => { const x0 = S.posisi(k, t), d = durasi || clamp(Math.abs(x1 - x0) / (laju || (lari ? 1180 : 640)), lari ? .65 : .35, lari ? 2.0 : 1.5); k.jalur.push({ t0: t, t1: t + d, x0, x1, lari: !!lari }); k.x = x1; al.bunyi.push({ t, jenis: 'langkah', lama: d }); return d; };
      const keTepi = (k, d, masuk) => {
        const [a0, a1] = tepiKelompok(d.length ? d : [k]);
        if (masuk && ad.tempat && Array.isArray(ad.tempat.unsur)) {
          const pintu = ad.tempat.unsur.find(u => u.benda === 'pintu');
          if (pintu && pintu.x < 40) return Math.min(a0, k.x) - 420;
          if (pintu && pintu.x > 60) return Math.max(a1, k.x) + 420;
        }
        const kanan = d.length < 2 ? k.x >= 540 : k.x > (a0 + a1) / 2;
        return kanan ? Math.max(a1, k.x) + 420 : Math.min(a0, k.x) - 420;
      };
      const lega = (k, x, t) => ad.tokoh.every(l => l === k || !S.adaDi(l, t) || Math.abs(l.x - x) >= 180 * Math.min(l.s, k.s) || Math.abs(l.x - x) >= Math.abs(l.x - k.x)); // tidak menabrak yang lain
      const kini = {}; // emosi yang dipilih sendiri
      if (ia && a.efek && a.efek !== 'tanpa') al.bunyi.push({ t: Math.max(0, t - .2), jenis: a.efek });
      t += al.cepat && ia === 0 ? .1 : .45; // pembuka langsung bicara
      let bicaraLalu = null, urut = 0, terkena = null, serah = 0, terakhirMiring = -9, terakhirBingkai = -9; const barang2 = x => !!x;
      let subjekAktif = null, fokusRuang = null, bendaFokus = null;
      const ibPivot = hidup && ia === 0 ? a.baris.findIndex((x, idx) => idx >= 1 && idx <= 3 && x.siapa === 'Narator' && PIVOT_HOOK.test(x.teks.trim())) : -1;
      const hookOnly = new Set();
      if (ibPivot > 0) {
        for (const r of ad.tokoh) {
          const diHook = a.baris.slice(0, ibPivot).some(x => x.siapa.toLowerCase() === r.nama.toLowerCase());
          const diSisa = a.baris.slice(ibPivot).some(x => x.siapa.toLowerCase() === r.nama.toLowerCase() || namaDiTeks([r], x.teks));
          if (diHook && !diSisa) hookOnly.add(r.i);
        }
      }
      a.baris.forEach((b, ib) => {
        if (ibPivot > 0 && ib === ibPivot) {
          for (const r of ad.tokoh) if (hookOnly.has(r.i) && S.adaDi(r, t)) r.tampil.push({ t: t - .02, ke: 0 });
        }
        const k = b.siapa === 'Narator' ? null : cari(b.siapa);
        const hening = /^[.…\s]+$/.test(b.teks), kl = hening ? null : klip[b.id];
        const ap = S.bunyi(b.teks, p.tempo || 1);
        const dur = kl ? kl.dur : hening ? 1.3 : Math.max(.75, ap.dur);
        const mulaiAdegan = t; serah = 0;
        const beri = hidup && k && b.beri ? cari(b.beri) : null, tujuan = hidup && k ? b.ke === 'penonton' ? -1 : (b.ke && cari(b.ke) !== k && cari(b.ke)) || beri || disapa(b.teks, ad, k) || (bicaraLalu && bicaraLalu !== k && S.adaDi(bicaraLalu, t) ? bicaraLalu : null) || (a.baris.slice(ib + 1).map(x => x.siapa !== 'Narator' && cari(x.siapa)).find(l => l && l !== k && S.adaDi(l, t))) || ad.tokoh.filter(l => l !== k && S.adaDi(l, t)).sort((x, y) => Math.abs(x.x - k.x) - Math.abs(y.x - k.x))[0] || null : null;
        if (k && b.gerak === 'masuk' && hidup) {
          if (!S.adaDi(k, t)) { const ke = k.x, d = adaKini(t), x0 = keTepi(k, d.concat(k), true); k.tampil.push({ t, ke: 1 }); k.jalur.push({ t0: t - .01, t1: t, x0, x1: x0 }); const lama = jalan(k, ke, t); for (const l of d) l.lihat.push({ t: t + .15 + l.i * .06, ke: k.i }); t += lama * .72; }
        } else if (k && b.gerak === 'masuk') { k.tampil.push({ t, ke: 1 }); t += .55; }
        else if (hidup && k && !S.adaDi(k, t)) { k.tampil.push({ t: t - .01, ke: 1 }); k.jalur.push({ t0: t - .02, t1: t - .01, x0: k.x, x1: k.x }); }
        if (hidup && !k) {
          if (ib >= 2 && LOMPAT_SUB.test(b.teks.trim())) {
            ad.lompat.push({ t: mulaiAdegan });
            if (!b.efek) al.bunyi.push({ t: Math.max(0, mulaiAdegan - .12), jenis: 'detak' });
            for (const r of adaKini(mulaiAdegan)) {
              const ulR = r.kunci[r.kunci.length - 1];
              if (ulR && ulR.benda && ulR.benda !== 'tanpa' && !cocokAliasBenda(ulR.benda, b.teks)) {
                r.kunci.push({ t: mulaiAdegan + .02, emosi: ulR.emosi, pose: 'santai', benda: 'tanpa' });
                r.pegangBaris = 0;
              }
            }
            fokusRuang = null; bendaFokus = null;
          }
          const aktifNar = adaKini(mulaiAdegan);
          const subjekEksplisit = namaDiTeks(ad.tokoh, b.teks);
          const jamakNar = !subjekEksplisit && !NAR_AKU.test(b.teks) && /\b(mereka|kami|keduanya)\b/i.test(b.teks);
          const subjekNar = subjekEksplisit || (NAR_AKU.test(b.teks) ? ((p.pencerita && cari(p.pencerita)) || (aktifNar.length === 1 ? aktifNar[0] : null)) : (!jamakNar && /\b(dia|ia)\b/i.test(b.teks) && subjekAktif && S.adaDi(subjekAktif, mulaiAdegan) ? subjekAktif : null));
          if (subjekEksplisit) subjekAktif = subjekEksplisit;
          const uBaru = cariUnsurTeks(ad, b.teks);
          if (uBaru) fokusRuang = { ...uBaru, ib };
          const bdTeks = S.cariBendaTeks ? S.cariBendaTeks(b.teks) : '';
          if (bdTeks) bendaFokus = { jenis: bdTeks, ib };
          if (subjekNar && !S.adaDi(subjekNar, mulaiAdegan) && NAR_MASUK.test(b.teks)) {
            const ke = subjekNar.x, x0 = keTepi(subjekNar, aktifNar.concat(subjekNar), true);
            subjekNar.tampil.push({ t: mulaiAdegan, ke: 1 });
            subjekNar.jalur.push({ t0: mulaiAdegan - .01, t1: mulaiAdegan, x0, x1: x0 });
            jalan(subjekNar, ke, mulaiAdegan);
            for (const l of aktifNar) l.lihat.push({ t: mulaiAdegan + .15 + l.i * .06, ke: subjekNar.i });
          }
          if (subjekNar && S.adaDi(subjekNar, mulaiAdegan)) {
            const ul = subjekNar.kunci[subjekNar.kunci.length - 1];
            const bdNar = NAR_PEGANG.test(b.teks) ? (bdTeks || (RUJUK_BENDA.test(b.teks) && bendaFokus && ib - bendaFokus.ib <= 2 ? bendaFokus.jenis : '')) : '';
            if (bdNar) {
              const poseNar = bdNar === 'senter' && /(?:nyala|sorot|arah)/i.test(b.teks) ? 'sorot' : 'pegang';
              subjekNar.kunci.push({ t: mulaiAdegan + .05, emosi: ul.emosi, pose: poseNar, benda: bdNar });
              subjekNar.pegangBaris = 0;
              bendaFokus = { jenis: bdNar, ib };
            } else if (NAR_LEPAS.test(b.teks) && ul.benda && ul.benda !== 'tanpa') {
              subjekNar.kunci.push({ t: mulaiAdegan + .05, emosi: ul.emosi, pose: 'santai', benda: 'tanpa' });
              subjekNar.pegangBaris = 0;
            }
            if (NAR_LIHAT.test(b.teks)) {
              const lain = namaDiTeks(ad.tokoh, b.teks, subjekNar);
              if (lain && S.adaDi(lain, mulaiAdegan)) subjekNar.lihat.push({ t: mulaiAdegan + .12, ke: lain.i });
              else if (uBaru) subjekNar.lihat.push({ t: mulaiAdegan + .12, ke: -2, arah: uBaru.arah });
              else if (RUJUK_RUANG.test(b.teks) && fokusRuang && ib - fokusRuang.ib <= 3) subjekNar.lihat.push({ t: mulaiAdegan + .12, ke: -2, arah: fokusRuang.arah });
            }
            const em = NAR_EMOSI.find(x => x[1].test(b.teks));
            if (em && em[0] !== ul.emosi) {
              const last = subjekNar.kunci[subjekNar.kunci.length - 1];
              subjekNar.kunci.push({ t: mulaiAdegan + .08, emosi: em[0], pose: last.pose, benda: last.benda, tanda: true });
            }
          } else if (jamakNar && aktifNar.length) {
            const em = NAR_EMOSI.find(x => x[1].test(b.teks));
            const arahJ = uBaru ? uBaru.arah : (RUJUK_RUANG.test(b.teks) && fokusRuang && ib - fokusRuang.ib <= 3 ? fokusRuang.arah : 0);
            for (const r of aktifNar) {
              if (arahJ && (NAR_LIHAT.test(b.teks) || RUJUK_RUANG.test(b.teks))) r.lihat.push({ t: mulaiAdegan + .12 + r.i * .04, ke: -2, arah: arahJ });
              const last = r.kunci[r.kunci.length - 1];
              if (em && last && em[0] !== last.emosi) r.kunci.push({ t: mulaiAdegan + .08 + r.i * .04, emosi: em[0], pose: last.pose, benda: last.benda, tanda: true });
            }
          }
        } else if (hidup && k) {
          const uDlg = cariUnsurTeks(ad, b.teks);
          if (uDlg) fokusRuang = { ...uDlg, ib };
          const bdDlg = S.cariBendaTeks ? S.cariBendaTeks(b.teks) : '';
          if (bdDlg) bendaFokus = { jenis: bdDlg, ib };
        }
        if (hidup && k && (b.gerak === 'hampiri' || b.gerak === 'mundur') && tujuan && tujuan !== -1) { const arah = Math.sign(tujuan.x - k.x) || 1, x = b.gerak === 'mundur' ? k.x - arah * 90 : tujuan.x - arah * Math.max(390 * k.s, Math.min(430 * k.s, Math.abs(tujuan.x - k.x) - 60)); if (b.gerak === 'mundur' ? lega(k, x, t) : Math.abs(tujuan.x - k.x) > 420 * k.s) t += jalan(k, x, t, 420) * .5; }
        const sedangLari = hidup && ((k && b.gerak === 'lari') || (LARI_TEKS.test(b.teks) && !BUKAN_LARI.test(b.teks)));
        if (sedangLari) {
          const aktif = adaKini(t), teksK = b.teks.toLowerCase();
          let pelari = [];
          if (k) pelari = /\b(ayo|kami|kita|semua|kabur)\b/i.test(b.teks) ? [k].concat(aktif.filter(r => r !== k)) : [k];
          else {
            const disebut = aktif.filter(r => { const kata = r.nama.toLowerCase().split(/\s+/); return kata.some(w => w.length >= 2 && w !== 'pak' && w !== 'bu' && w !== 'mas' && w !== 'mbak' && teksK.includes(w)); });
            pelari = disebut.length ? disebut : aktif;
          }
          pelari.forEach((r, ri) => {
            const masihAda = a.baris.slice(ib + 1).some(x => x.siapa.toLowerCase() === r.nama.toLowerCase()) || (!k && pelari.length > 1 && ib < a.baris.length - 1 && a.baris.slice(ib + 1).some(x => x.siapa !== 'Narator'));
            const tMulai = t + ri * .06;
            const ul = r.kunci[r.kunci.length - 1];
            if (ul && ul.emosi === 'netral') r.kunci.push({ t: tMulai, emosi: 'takut', pose: 'santai', benda: ul.benda });
            if (!masihAda) { const x1 = keTepi(r, aktif), lama = jalan(r, x1, tMulai, 1180, true); r.tampil.push({ t: tMulai + lama, ke: 0 }); }
            else {
              const arahLari = r.x <= 540 ? 1 : -1;
              let x1 = clamp(r.x + arahLari * 260, 160, 920);
              for (const o of aktif) {
                if (o === r || pelari.includes(o)) continue;
                const ox = S.posisi(o, tMulai), minJarak = 340 * Math.max(r.s, o.s);
                if (Math.sign(ox - r.x) === arahLari && Math.abs(ox - x1) < minJarak) x1 = clamp(ox - arahLari * minJarak, 160, 920);
              }
              if (Math.abs(x1 - r.x) >= 40) jalan(r, x1, tMulai, 1180, true, clamp(dur * .85, .8, 2.0));
            }
          });
        }
        if (beri && beri !== k && Math.abs(beri.x - k.x) > 520 * k.s) t += jalan(k, beri.x - Math.sign(beri.x - k.x) * 400 * k.s, t, 520) * .6;
        if (k) {
          const lalu = k.kunci[k.kunci.length - 1], emosi = b.emosi || kini[k.nama] || 'netral';
          if (b.emosi) kini[k.nama] = b.emosi;
          const poseDarurat = /\b(tolong\W+buka|buka\s+pintu\w*|terkunci)\b/i.test(b.teks);
          const lepasPose = !b.benda && lalu.benda && lalu.benda !== 'tanpa' && ((b.pose && POSE_LEPAS_BENDA.has(b.pose)) || poseDarurat);
          let bendaAktif = b.benda || (lepasPose ? 'tanpa' : lalu.benda);
          if (b.benda && b.benda !== 'tanpa') k.pegangBaris = 0;
          else if (bendaAktif && bendaAktif !== 'tanpa') {
            if (cocokAliasBenda(bendaAktif, b.teks) || (b.pose && POSE_PAKAI_BENDA.has(b.pose))) k.pegangBaris = 0;
            else {
              k.pegangBaris = (k.pegangBaris || 0) + 1;
              if (k.pegangBaris >= 3 && (b.asal || {}).benda !== 't') { bendaAktif = 'tanpa'; k.pegangBaris = 0; }
            }
          }
          k.kunci.push({ t: t - .12, emosi, pose: b.pose || (bendaAktif && bendaAktif !== 'tanpa' ? 'pegang' : 'bicara'), benda: bendaAktif, tanda: b.emosi && b.emosi !== lalu.emosi });
          k.kunci.push({ t: t + dur + .1, emosi, pose: b.pose && !['jelasin', 'tunjuk', 'lambai', 'sorot', 'tarik', 'stop', 'angkat', 'ulur', 'jempol'].includes(b.pose) ? b.pose : 'santai', benda: bendaAktif });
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
          const aktifBaris = hidup ? adaKini(t) : [];
          if (hidup && aktifBaris.length === 1 && !tujuan && b.ke !== 'penonton') {
            const unsurS = ad.tempat && Array.isArray(ad.tempat.unsur) ? ad.tempat.unsur : [];
            const bendaLihat = /\blemari\b/i.test(b.teks) ? unsurS.find(u => u.benda === 'lemari') : /\bpintu\b/i.test(b.teks) ? unsurS.find(u => u.benda === 'pintu') : /\bjendela\b/i.test(b.teks) ? unsurS.find(u => u.benda === 'jendela') : null;
            if (bendaLihat) k.lihat.push({ t: t - .1, ke: -2, arah: bendaLihat.x < 50 ? -1 : 1 });
            else if (RUJUK_RUANG.test(b.teks) && fokusRuang && ib - fokusRuang.ib <= 3) k.lihat.push({ t: t - .1, ke: -2, arah: fokusRuang.arah });
            else if (b.pose === 'batin') k.lihat.push({ t: t - .1, ke: -2, arah: urut % 2 ? 1 : -1 });
            else k.lihat.push({ t: t - .1, ke: -1 });
          } else k.lihat.push({ t: t - .1, ke: hidup ? tujuan && tujuan !== -1 ? tujuan.i : -1 : lawan ? lawan.i : -1 });
          if (hidup && !hening) k.bicara.push([t, t + dur, kl?.amplop]);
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
        const suas = b.suasana === 'normal' ? '' : (b.suasana || (SUASANA_TEKS.find(x => x[1].test(b.teks)) || [])[0] || (hidup && (a.waktu === 'malam' || MUSIK_TEGANG.includes(p.musik)) && (b.emosi === 'takut' || b.emosi === 'kaget') ? 'mencekam' : ''));
        if (suas) {
          const s0 = Math.max(ad.t0, mulaiAdegan - .05), s1 = t + dur + .35, prevS = ad.suasana[ad.suasana.length - 1];
          if (prevS && prevS.jenis === suas && s0 - prevS.t1 < .5) prevS.t1 = Math.max(prevS.t1, s1);
          else ad.suasana.push({ t0: s0, t1: s1, jenis: suas, tokoh: k ? k.i : -1 });
        }
        if (hidup && p.bentuk !== 'fakta' && SOSOK_TEKS.test(b.teks) && !BUKAN_SOSOK.test(b.teks)) {
          const gaya = /\b(jongkok|merunduk|pojok|sudut)\b/i.test(b.teks) ? 'jongkok' : /\b(intip|mengintip|jendela|balik)\b/i.test(b.teks) ? 'intip' : 'berdiri';
          const s0 = Math.max(ad.t0, mulaiAdegan), s1 = t + dur + .4, prevK = ad.sosok[ad.sosok.length - 1];
          let sosokSisi = 0;
          if (prevK && prevK.gaya === gaya && s0 - prevK.t1 < .5) { prevK.t1 = Math.max(prevK.t1, s1); sosokSisi = prevK.sisi; }
          else { sosokSisi = ad.sosok.length % 2 ? -1 : 1; ad.sosok.push({ t0: s0, t1: s1, gaya, sisi: sosokSisi }); }
          for (const l of adaKini(mulaiAdegan)) {
            l.lihat.push({ t: mulaiAdegan + .18 + l.i * .05, ke: -2, arah: sosokSisi });
            const u = l.kunci[l.kunci.length - 1];
            if (l !== k && u && ['netral', 'senang', 'bingung'].includes(u.emosi)) {
              l.kunci.push({ t: mulaiAdegan + .24 + l.i * .06, emosi: 'kaget', pose: ['pinggang', 'lipat', 'dekap', 'pegang'].includes(u.pose) ? u.pose : 'santai', benda: u.benda, tanda: true });
            }
          }
        }
        if (hidup && !k && (b.efek === 'derit' || b.efek === 'petir' || b.efek === 'kejut' || suas === 'matiLampu' || suas === 'dingin' || suas === 'kilat')) {
          const unsurT = ad.tempat && Array.isArray(ad.tempat.unsur) ? ad.tempat.unsur : [];
          let sisiCue = 0;
          if (b.efek === 'derit' || /\b(pintu|berderit)\b/i.test(b.teks)) { const pt = unsurT.find(u => u.benda === 'pintu'); if (pt) sisiCue = pt.x < 50 ? -1 : 1; }
          else if (b.efek === 'petir' || suas === 'kilat' || /\bjendela\b/i.test(b.teks)) { const jd = unsurT.find(u => u.benda === 'jendela'); if (jd) sisiCue = jd.x < 50 ? -1 : 1; }
          const kagetCue = b.efek === 'kejut' || b.efek === 'petir' || suas === 'matiLampu' || suas === 'kilat';
          for (const l of adaKini(mulaiAdegan)) {
            if (sisiCue) l.lihat.push({ t: mulaiAdegan + .2 + l.i * .05, ke: -2, arah: sisiCue });
            const u = l.kunci[l.kunci.length - 1];
            if (u && !['takut', 'kaget', 'nangis'].includes(u.emosi)) {
              l.kunci.push({ t: mulaiAdegan + .25 + l.i * .06, emosi: kagetCue ? 'kaget' : 'takut', pose: ['pinggang', 'lipat', 'dekap', 'pegang'].includes(u.pose) ? u.pose : 'santai', benda: u.benda, tanda: b.efek === 'kejut' || b.efek === 'petir' });
            }
          }
        }
        let kam = b.kamera && b.kamera !== 'otomatis' ? b.kamera : '', pelan = null, adaEstablish = false;
        const targetNar = (u, teks) => {
          const layak = r => r && S.adaDi(r, u) && S.adaDi(r, u + .45);
          if (p.pencerita && /\b(aku|ku|diriku|tulangku|mataku|telingaku|hatiku)\b/i.test(teks || '')) {
            const pc = cari(p.pencerita);
            if (layak(pc)) return pc;
          }
          if (layak(bicaraLalu)) return bicaraLalu;
          const sisa = adaKini(u);
          return sisa.find(layak) || sisa[0] || null;
        };
        const suasanaSeram = a.waktu === 'malam' || MUSIK_TEGANG.includes(p.musik);
        if (!kam && hidup && !k && urut === 0 && ad.tempat && dur >= 2.2) { kam = 'establish'; adaEstablish = true; }
        if (!kam && hidup && k && hening && ['kaget', 'takut', 'marah', 'tahan', 'nangis'].includes(b.emosi)) kam = 'mata';
        if (!kam && hidup && k && !b.gerak && b.emosi === 'takut' && suasanaSeram && t - terakhirMiring >= 5) { kam = 'miring'; terakhirMiring = t; }
        if (!kam && hidup && !k && urut > 0 && ad.tokoh.length) { const u = ad.kamera[ad.kamera.length - 1], n = adaKini(t).length, l = targetNar(t, b.teks); if (l) { kam = u && u.sasar === l.i && (u.jenis === 'dekat' || u.jenis === 'sangat') && dur > 1.6 && n > 1 ? 'lebar' : 'dekat'; if (kam === 'lebar') pelan = l; } else kam = 'lebar'; }
        if (!kam && cerita && !k && urut > 0) kam = 'dekat';
        const kLalu = ad.kamera[ad.kamera.length - 1], nAda = hidup ? adaKini(t).length : 0;
        if (!kam && hidup && k) {
          if (b.gerak && b.gerak !== 'diam') kam = 'lebar'; else if (beri && beri !== k) kam = 'berdua'; else if (urut === 0) kam = 'lebar';
          else if (['kaget', 'nangis', 'marah', 'takut', 'sedih', 'tahan'].includes(b.emosi)) kam = kLalu && kLalu.sasar === k.i && kLalu.jenis === 'dekat' ? 'sangat' : 'dekat';
          else if (urut > 1 && !beri && suasanaSeram && urut % 5 === 3 && t - terakhirBingkai >= 7) { kam = 'bingkai'; terakhirBingkai = t; }
          else { const p1 = nAda > 2 ? ['berdua', 'dekat', 'bahu', 'berdua', 'sedang', 'lebar'] : nAda === 2 ? ['dekat', 'bahu', 'sedang', 'lebar', 'bahu'] : (suasanaSeram ? ['sedang', 'dekat', 'lebar', 'bingkai'] : ['sedang', 'dekat', 'lebar']); kam = p1[urut % p1.length]; if (kLalu && kLalu.jenis === kam && kLalu.sasar === k.i) kam = p1[(urut + 1) % p1.length]; }
          if ((kam === 'berdua' || kam === 'bahu') && (!tujuan || tujuan === -1 || !S.adaDi(tujuan, t))) kam = 'sedang';
        }
        if (!kam) {
          if (!k || urut === 0 || b.gerak && b.gerak !== 'diam') kam = 'lebar';
          else if (ad.tokoh.length === 1) kam = urut % 2 ? 'dekat' : 'sedang';
          else if (['kaget', 'nangis', 'marah', 'takut', 'sedih', 'tahan'].includes(b.emosi)) kam = 'dekat';
          else kam = ['sedang', 'dekat', 'dekat', 'lebar'][urut % 4];
        }
        if (sedangLari && !(b.kamera && b.kamera !== 'otomatis')) kam = 'lebar';
        const sp = hening ? null : S.sisipNya(p, b), layar = sp && (sp.jenis === 'hp' || sp.jenis === 'chat'); let jeda = 0;
        const bolehKamDetail = !(b.kamera && b.kamera !== 'otomatis' && b.asal?.kamera !== 'o');
        let detail = null;
        const detBawaan = hidup && p.bentuk !== 'fakta' && !sp && !hening && !sedangLari ? detailDialog(b, t, dur, bolehDetail, sorotan, ib) : null;
        if (detBawaan && ['buku', 'tanganBayangan', 'rambut', 'kipasAngin'].includes(detBawaan.jenis)) detail = detBawaan;
        if (!detail && hidup && p.bentuk !== 'fakta' && !sp && !hening && !sedangLari && bolehKamDetail && b.sorot && b.sorot.bentuk && b.sorot.bentuk.length >= 2 && dur >= 1.4) {
          const dt0 = Math.max(bolehDetail, t + .38), dt1 = Math.min(t + dur + .12, dt0 + clamp(dur * .6, 1.4, 2.5));
          const keyS = 'kustom:' + b.sorot.nama;
          if (dt1 - dt0 >= 1 && dt0 - (sorotan.get(keyS) ?? -Infinity) >= 12) detail = { jenis: 'kustom', t0: dt0, t1: dt1, teks: b.teks, sorot: b.sorot };
        }
        if (!detail && detBawaan) detail = detBawaan;
        if (detail) {
          detail.id = b.id;
          detail.tokoh = k ? k.i : -1;
          detail.variasi = ad.no * 7 + ad.detail.length;
          ad.detail.push(detail); sorotan.set(detail.jenis === 'kustom' ? 'kustom:' + detail.sorot.nama : detail.jenis, detail.t1); bolehDetail = detail.t1 + 2.4;
          if (kam === 'dekat' || kam === 'sangat' || kam === 'mata') kam = nAda === 2 && tujuan && tujuan !== -1 ? 'berdua' : 'sedang';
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
        const kl0 = ad.kamera[ad.kamera.length - 1], sasar = k ? k.i : cerita && urut > 1 ? (targetNar(t, b.teks) || { i: -1 }).i : -1; // narator di tengah cerita: wajah yang terakhir bicara dan masih ada di layar
        const lawanK = hidup && k && tujuan && tujuan !== -1 ? tujuan.i : -1;
        const kamManual = !!(b.kamera && b.kamera !== 'otomatis' && b.asal?.kamera !== 'o');
        if (!kl0 || kl0.jenis !== kam || kam !== 'lebar' && kl0.sasar !== sasar || kam === 'berdua' && kl0.lawan !== lawanK || hidup && b.gerak && b.gerak !== 'diam') ad.kamera.push(Object.assign({ t: ad.kamera.length ? mulaiAdegan - .1 : ad.t0, jenis: kam, sasar, kejut: b.emosi === 'kaget' }, kamManual ? { manual: true } : null, hidup ? { lawan: lawanK } : null));
        if (pelan) ad.kamera.push({ t: t + dur * .5, jenis: 'dekat', sasar: pelan.i, lawan: -1 });
        if (adaEstablish && ad.tokoh.length && dur >= 2.2) ad.kamera.push({ t: t + Math.min(1.5, dur * .48), jenis: 'lebar', sasar: -1, lawan: -1 });
        // Gambar lebar cukup sebentar: sesudah semua orang terlihat, potong ke yang bicara.
        if (hidup && k && kam === 'lebar' && !(b.kamera && b.kamera !== 'otomatis') && dur > 2.1 && !sp && !detail) ad.kamera.push({ t: t + Math.min(1.5, dur * .5), jenis: nAda > 2 && lawanK >= 0 ? 'berdua' : 'dekat', sasar: k.i, lawan: lawanK });
        const d = { no: no++, id: b.id, siapa: b.siapa, tokoh: k ? k.i : -1, adegan: ia, t, dur, teks: b.teks, bunyi: ap.bunyi, amplop: kl && kl.amplop, hening, batin: !!(k && b.pose === 'batin'), c: k ? k.c : null, emosi: b.emosi || (k && kini[k.nama]) || 'netral', aksi: b.aksi || '', prop3d: b.prop3d || '' };
        al.dialog.push(d);
        if (!hening) {
          const bag = potongTeks(b.teks), berat = bag.map(x => beratTeks(x.join(' '))), jml = berat.reduce((x, y) => x + y, 0);
          const pakaiKurva = kl && kl.amplop && kl.amplop.length > 4;
          let u = t, accBerat = 0;
          bag.forEach((baris, i) => {
            const f0 = accBerat / jml, f1 = (accBerat + berat[i]) / jml;
            const l = dur * berat[i] / jml;
            const u0 = pakaiKurva ? t + S.waktuKurva(kl.amplop, dur, f0) : u;
            const u1 = pakaiKurva ? t + S.waktuKurva(kl.amplop, dur, f1) : u + l;
            al.teks.push({ t0: u0 - (i ? 0 : .05), t1: u1 + (i === bag.length - 1 ? .22 : 0), baris, warna: k ? k.c.teks : '#ffffff', no: d.no, f0, f1, batin: d.batin });
            u += l; accBerat += berat[i];
          });
        }
        // Potongan reaksi: wajah yang terkena kalimat tadi, sebentar dan tanpa bicara.
        const depan = a.baris[ib + 1]; sejakReaksi++;
        if (cerita && k && terkena && S.adaDi(terkena, t + dur + .14) && !(ia === p.adegan.length - 1 && ib === a.baris.length - 1) && !hening && !sp && !ekor && !b.gerak && sejakReaksi > 1 && ['marah', 'sinis', 'kaget', 'nangis', 'tahan'].includes(b.emosi) && ad.tokoh.length > 1 && !(depan && (depan.siapa === 'Narator' || /^[.…\s]+$/.test(depan.teks)))) {
          const lagi = depan && depan.siapa.toLowerCase() === terkena.nama.toLowerCase(), l = lagi ? .6 : .95; ad.kamera.push(Object.assign({ t: t + dur + .14, jenis: 'dekat', sasar: terkena.i }, hidup ? { lawan: k.i } : null)); jeda = Math.max(jeda, l); sejakReaksi = 0;
        }
        jeda = Math.max(jeda, serah); t += dur + (hening ? .1 : .34) + jeda;
        // Jangan kembali ke wajah selama beberapa bingkai saja sebelum potong atau gelap.
        if (detail && !jeda && b.gerak !== 'keluar' && t - detail.t1 < .35) detail.t1 = depan ? t - .1 : t + .4;
        if (hidup && LENYAP_NAR.test(b.teks) && !BUKAN_LENYAP.test(b.teks)) {
          const aktifL = adaKini(mulaiAdegan), teksK = b.teks.toLowerCase();
          const cocokNama = r => r.nama.toLowerCase().split(/\s+/).some(w => w.length >= 2 && w !== 'pak' && w !== 'bu' && w !== 'mas' && w !== 'mbak' && teksK.includes(w));
          const takBicaraLagi = r => !a.baris.slice(ib + 1).some(x => x.siapa.toLowerCase() === r.nama.toLowerCase());
          const disebut = aktifL.find(r => cocokNama(r) && takBicaraLagi(r));
          const referensiSosok = /\b(sosok\w*|hantu|arwah|penampakan|tamu\w*|dia|ia)\b/i.test(b.teks);
          const lenyapTarget = disebut || (referensiSosok ? aktifL.filter(r => r !== k && (!p.pencerita || r.nama.toLowerCase() !== p.pencerita.toLowerCase()) && takBicaraLagi(r)).pop() : null);
          if (lenyapTarget) lenyapTarget.tampil.push({ t: mulaiAdegan + .15, ke: 0, pudar: true, dur: .85 });
        }
        if (!k && !sedangLari && hidup && PERGI_NAR.test(b.teks) && !/\b(jangan|tidak|nggak|gak|tak|belum)\b/i.test(b.teks)) {
          const d = adaKini(t), teksK = b.teks.toLowerCase();
          const pergi = d.find(r => { const kata = r.nama.toLowerCase().split(/\s+/); return kata.some(w => w.length >= 2 && w !== 'pak' && w !== 'bu' && w !== 'mas' && w !== 'mbak' && teksK.includes(w)) && !a.baris.slice(ib + 1).some(x => x.siapa.toLowerCase() === r.nama.toLowerCase()); });
          if (pergi) { const mulai = mulaiAdegan + Math.min(.3, dur * .25), x1 = keTepi(pergi, d), lama = jalan(pergi, x1, mulai); pergi.tampil.push({ t: mulai + lama, ke: 0 }); ad.kamera.push({ t: mulai - .02, jenis: 'lebar', sasar: -1, lawan: -1, pergi: pergi.i }); for (const l of d) if (l !== pergi) l.lihat.push({ t: mulai + .2 + l.i * .06, ke: pergi.i }); }
        }
        const pamitAkhir = k && hidup && !b.gerak && ad.tokoh.length > 1 && !a.baris.slice(ib + 1).some(x => x.siapa.toLowerCase() === k.nama.toLowerCase()) && /\b(selamat tinggal|sampai jumpa|(?:aku|saya)\s+pergi\s+dari\s+sini)\b/i.test(b.teks) && !/\?\s*$/.test(b.teks);
        let keluarK = false;
        if (k && (b.gerak === 'keluar' || pamitAkhir) && hidup) { const d = adaKini(t), mulai = t - .18, x1 = keTepi(k, d), lama = jalan(k, x1, mulai); k.kunci.push({ t: mulai, emosi: k.kunci[k.kunci.length - 1].emosi, pose: 'santai', benda: k.kunci[k.kunci.length - 1].benda }); k.tampil.push({ t: mulai + lama, ke: 0 }); ad.kamera.push({ t: mulai - .02, jenis: 'lebar', sasar: -1, lawan: -1, pergi: k.i }); for (const l of d) if (l !== k) l.lihat.push({ t: mulai + .2 + l.i * .06, ke: k.i }); t = Math.max(t + lama * .8, mulai + lama + .04); keluarK = true; }
        else if (k && b.gerak === 'keluar') { k.tampil.push({ t: t - .15, ke: 0 }); t += .6; keluarK = true; }
        if (k) { bicaraLalu = keluarK ? null : k; if (!keluarK) subjekAktif = k; }
      });
      t += .4;
      ad.t1 = t; ad.z = tl.z; for (const k of ad.tokoh) { const ul = k.kunci[k.kunci.length - 1]; emosiAkhir[k.nama.toLowerCase()] = ul.emosi; bendaAkhir[k.nama.toLowerCase()] = ul.benda; } if (hidup) for (const k of ad.tokoh) { k.kunci.sort((x, y) => x.t - y.t); k.lihat.sort((x, y) => x.t - y.t); } if (hidup) ad.kamera.sort((x, y) => x.t - y.t);
      if (ia > 0) {
        const b0 = a.baris[0], samaLatar = a.latar && p.adegan[ia - 1].latar && a.latar.toLowerCase() === p.adegan[ia - 1].latar.toLowerCase() && a.waktu === p.adegan[ia - 1].waktu;
        if (b0 && (b0.suasana === 'kilat' || b0.efek === 'petir' || (ad.suasana[0] && ad.suasana[0].jenis === 'kilat' && ad.suasana[0].t0 <= ad.t0 + .6))) ad.transisi = 'kilat';
        else if (samaLatar || b0 && (b0.emosi === 'kaget' || b0.emosi === 'marah' || b0.gerak === 'lari' || a.efek === 'tanpa')) ad.transisi = 'potong';
        else ad.transisi = 'gelap';
      }
      ad.kamera.forEach((c, i) => c.t1 = i + 1 < ad.kamera.length ? ad.kamera[i + 1].t : t);
      al.adegan.push(ad);
    });
    if (cerita && p.akhir && al.adegan.length) { // layar akhir di atas gambar terakhir
      const ad = al.adegan[al.adegan.length - 1], t0 = t - .1; al.akhir = { t0, jenis: p.akhir, seri: al.seri || p.judul, episode: al.episode }; t += 2.7; ad.t1 = t; if (ad.kamera.length) ad.kamera[ad.kamera.length - 1].t1 = t; al.bunyi.push({ t: Math.max(0, t0 - .02), jenis: p.akhir === 'bersambung' ? 'dentum' : 'kilau' });
    }
    al.dur = Math.max(t, .5);
    S.auditAlur(al);
    return al;
  };

  S.auditAlur = al => {
    const hasil = { kameraPerbaiki: 0, shotPecah: 0, detailRapi: 0 };
    if (!al || !Array.isArray(al.adegan)) return hasil;
    for (const ad of al.adegan) {
      // 1. Rapikan tumpang-tindih & batas akhir cutaway
      if (Array.isArray(ad.detail) && ad.detail.length) {
        ad.detail.sort((a, b) => a.t0 - b.t0);
        const rapi = [];
        for (const d of ad.detail) {
          let t0 = d.t0, t1 = Math.min(d.t1, ad.t1);
          const prev = rapi[rapi.length - 1];
          if (t1 < d.t1) hasil.detailRapi++;
          if (prev && t0 < prev.t1) { t0 = prev.t1; hasil.detailRapi++; }
          if (t1 - t0 >= .5) { d.t0 = t0; d.t1 = t1; rapi.push(d); }
          else if (d.t1 - d.t0 >= .5) hasil.detailRapi++;
        }
        ad.detail = rapi;
      }
      if (!ad.hidup || !Array.isArray(ad.kamera) || !ad.kamera.length) continue;
      // 2. Perbaiki target kamera hantu (tokoh tidak tampil di titik tengah shot)
      for (const c of ad.kamera) {
        if (c.sasar >= 0 && !c.pergi && c.jenis !== 'lebar' && c.jenis !== 'establish') {
          const mid = (c.t + c.t1) / 2;
          const tk = ad.tokoh[c.sasar];
          if (!tk || !S.adaDi(tk, mid)) {
            const aktif = ad.tokoh.find(l => S.adaDi(l, mid));
            if (aktif) c.sasar = aktif.i;
            else { c.jenis = 'lebar'; c.sasar = -1; c.lawan = -1; }
            hasil.kameraPerbaiki++;
          }
        }
      }
      // 3. Pecah shot statis >10 detik yang tidak tertutup cutaway
      const kamBaru = [];
      for (const c of ad.kamera) {
        kamBaru.push(c);
        const tertutup = (ad.detail || []).some(d => d.t0 < c.t1 - 1 && d.t1 > c.t + 1);
        if (!c.manual && !['sisip', 'sisipHp', 'establish'].includes(c.jenis) && c.t1 - c.t > 10 && !tertutup) {
          const tMid = (c.t + c.t1) / 2;
          const jenis2 = c.jenis === 'dekat' ? 'sedang' : c.jenis === 'sedang' ? 'dekat' : 'sedang';
          let sasar2 = c.sasar;
          if (c.jenis === 'lebar' || sasar2 < 0 || !ad.tokoh[sasar2] || !S.adaDi(ad.tokoh[sasar2], tMid)) {
            const aktif = ad.tokoh.find(l => S.adaDi(l, tMid));
            sasar2 = aktif ? aktif.i : -1;
          }
          kamBaru.push({ t: tMid, t1: c.t1, jenis: sasar2 >= 0 ? jenis2 : 'lebar', sasar: sasar2, lawan: -1 });
          hasil.shotPecah++;
        }
      }
      if (kamBaru.length !== ad.kamera.length) {
        kamBaru.forEach((c, i) => { c.t1 = i + 1 < kamBaru.length ? kamBaru[i + 1].t : ad.t1; });
        ad.kamera = kamBaru;
      }
    }
    al.audit = hasil;
    return hasil;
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
      const x = S.posisi(k, t), arahPada = u => { const w = berjalan(k, u); if (w && Math.abs(w.x1 - w.x0) > 130 && !(u > w.t1 - .12)) return Math.sign(w.x1 - w.x0); let q = null; for (const l of k.lihat) if (l.t <= u && (l.ke >= 0 || l.ke === -2)) q = l; if (!q) return k.arah; if (q.ke === -2) return q.arah || k.arah; const d = S.posisi(ad.tokoh[q.ke], u) - S.posisi(k, u); return Math.abs(d) < 8 ? k.arah : Math.sign(d); };
      let f = 0; for (let n = 0; n < 5; n++) f += arahPada(t - n * .018) / 5; let q = null; for (const l of k.lihat) if (l.t <= t) q = l; const w = berjalan(k, t), tepat = q && q.ke === -1, jarak = q && q.ke >= 0 ? Math.abs(S.posisi(ad.tokoh[q.ke], t) - x) : q && q.ke === -2 ? 460 : 420;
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
      return { v, emosi: b.emosi, sejakEmosi: b.tanda ? t - b.t : 9, pose: b.pose, pose0: a.pose, mPose: halus((t - b.t) / Math.min(.3, sela)), benda: b.benda, tuju: b.tuju, tuju0: a.tuju, lihat, hadir: S.adaDi(k, t), pudar: S.pudarDi(k, t), jalan: w ? Math.min(1, Math.abs(w.x1 - w.x0) / 150) * halus((t - w.t0) / .12) * halus((w.t1 - t) / .16) : 0, lari: w && w.lari ? halus((t - w.t0) / .1) * halus((w.t1 - t) / .14) : 0, dari: 1, hidup: true, x, arah: f, condong, miring, aksen, angguk, dengar };
    }
    let j = -1; while (j + 1 < k.lihat.length && k.lihat[j + 1].t <= t) j++;
    const arahKe = (q, l) => q === -2 ? (l && l.arah ? l.arah * .85 : 0) : q < 0 ? .12 * k.arah : clamp((ad.tokoh[q].x - k.x) / 420, -1, 1);
    const l1 = j < 0 ? k.arah * .55 : arahKe(k.lihat[j].ke, k.lihat[j]), l0 = j < 1 ? k.arah * .55 : arahKe(k.lihat[j - 1].ke, k.lihat[j - 1]);
    const lihat = lerp(l0, l1, j < 0 ? 1 : halus((t - k.lihat[j].t) / .28));
    let h = 0, jalan = 0, dari = 0;
    for (const q of k.tampil) { const u = clamp((t - q.t) / .7, 0, 1); if (t >= q.t) { h = q.ke ? u : 1 - u; if (u < 1) { jalan = 1; } dari = q.ke; } }
    return { v, emosi: b.emosi, sejakEmosi: b.tanda ? t - b.t : 9, pose: b.pose, pose0: a.pose, mPose: S.pantul((t - b.t) / .34), benda: b.benda, lihat, hadir: h, jalan, dari };
  };
  S.adeganPada = (al, t) => { for (const a of al.adegan) if (t < a.t1) return a; return al.adegan[al.adegan.length - 1]; };
  S.keSrt = al => {
    const fmt = s => {
      const ms = Math.max(0, Math.round(s * 1000));
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), d = Math.floor((ms % 60000) / 1000), f = ms % 1000;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(d).padStart(2, '0')},${String(f).padStart(3, '0')}`;
    };
    const blok = (al && al.teks || []).filter(k => k.baris && k.baris.length).map((k, i) => `${i + 1}\n${fmt(k.t0)} --> ${fmt(k.t1)}\n${k.baris.join('\n')}`);
    return blok.length ? blok.join('\n\n') + '\n' : '';
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
