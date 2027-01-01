// dimotion: mengatur tokoh, emosi, gerak, dan latar secara otomatis dari naskah.
// Dua lapis: tebakan dari panggilan dan kata di dialog (selalu jalan, tanpa internet), lalu jawaban AI bila ada.
// Tidak menyentuh halaman maupun jaringan. Semua jawaban AI dicocokkan dengan daftar milik aplikasi sebelum dipakai.
//
// asal: catatan dari mana nilai sebuah bidang. 't' diatur tangan, 'p' dikunci (tokoh simpanan atau hasil "Rupa lain"),
// 'o' tebakan otomatis. Hanya yang 'o' atau yang masih kosong yang boleh diganti otomatis.
(function (root) {
  const S = root.dimotion;
  const acak = (s, benih) => { let h = 2166136261 ^ (benih || 0) * 7919; for (const x of s) h = Math.imul(h ^ x.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
  const satu = (a, n) => a[n % a.length];
  const kecil = s => String(s || '').toLowerCase();

  S.PALET = { jingga: '#f2a541', merah: '#d1495b', bata: '#8c3b2e', 'merah muda': '#ff8fa3', kuning: '#f6c445', hijau: '#4f9d69', toska: '#2a9d8f', biru: '#4a7fc1', 'biru tua': '#355070', 'biru muda': '#8ecae6', ungu: '#6d597a', lilac: '#b79ced', cokelat: '#a47148', krem: '#f4e3c1', putih: '#f5f7fa', abu: '#8d99ae', hitam: '#3a3542' };
  S.WARNA_RAMBUT = { hitam: '#2f2530', cokelat: '#5a2f2b', 'abu-abu': '#8f8b99', putih: '#d9d9e3' };
  S.JENIS = { L: 'Laki-laki', P: 'Perempuan' };
  S.USIA = { anak: 'Anak', remaja: 'Remaja', dewasa: 'Dewasa', paruh: 'Paruh baya', lansia: 'Lansia' };
  S.RUPA = ['kepala', 'kulit', 'rambut', 'warnaRambut', 'baju', 'warna', 'warna2', 'bawah', 'warnaBawah', 'aks', 'tinggi', 'nada', 'suaraApi', 'gaya'];
  S.bebas = (o, k, bawaan) => { const a = (o.asal || {})[k]; return a === 'o' || !a && (o[k] === undefined || o[k] === '' || o[k] === bawaan); };
  S.tandai = (o, k, v) => { (o.asal = o.asal || {})[k] = v; };
  const isi = (o, k, v) => { o[k] = v; S.tandai(o, k, 'o'); };

  // ---------- siapa tokohnya ----------
  // [pola, jenis, usia]. Panggilan paling jelas lebih dulu.
  const PANGGILAN = [
    ['nenek|nek|oma|mbah putri|eyang putri', 'P', 'lansia'], ['kakek|kek|opa|mbah|eyang|engkong', 'L', 'lansia'],
    ['ibu|bu|bunda|bun|mama|mamah|ma|mami|emak|mak|tante|bibi|bude|budhe|bulik|umi|nyonya', 'P', 'paruh'],
    ['bapak|pak|ayah|yah|papa|papah|pa|papi|abah|abi|om|paman|pakde|pakdhe|paklik|tuan|koh', 'L', 'paruh'],
    ['mbak|teh|teteh|ci|cici|nona|neng', 'P', 'dewasa'], ['mas|bang|abang|kang|aa|bro', 'L', 'dewasa'], ['kak|kakak', '', 'dewasa'],
    ['dek|dik|adek|adik|ade|bocah|cucu|si kecil|nak', '', 'anak']
  ].map(([p, j, u]) => [p, new RegExp('^(?:' + p + ')$'), j, u]);
  const SEMUA_PANGGILAN = PANGGILAN.map(x => x[0]).join('|');
  const panggilan = k => { const m = PANGGILAN.find(x => x[1].test(k)); return m && { jenis: m[2], usia: m[3] }; };
  const KATA_JENIS = [[/\b(istri|cewek|cewe|gadis|perempuan|wanita|janda|ratu|putri|ustazah|bidan|mbok)\b/, 'P'], [/\b(suami|cowok|cowo|pria|laki|laki-laki|duda|raja|pangeran|ustaz|ustad|kiai|kyai|haji)\b/, 'L']];
  // Nama yang lazim dipakai untuk satu jenis saja. Nama lain tidak ditebak, rupanya dibuat beragam.
  const NAMA = { P: 'siti sari dewi putri ani rina rini wati yanti lestari ayu nisa annisa fitri nayla ratna yuli mega intan lala mia vina rosa dinda tika desi yuni rita ratih ijah inah minah naya sarah maria nurul siska widya winda bunga kartini aisyah fatimah citra maya wulan sinta santi tuti indah lina nina mira laras melati sri endang tari puspita amelia nadia salsa zahra', L: 'budi agus joko bambang andi raka dimas bimo bayu eko dodi doni rudi hendra ahmad muhammad fajar arif rizki reza yusuf ibrahim slamet darmo asep ujang udin putra galih ilham iwan joni tono anton teguh wahyu gilang fahri hasan surya kevin bima ferry rian adi dani reno aldo yoga jono samsul gatot dedi danu arya bagas rangga satria farhan umar ali mamat karto' };
  const NAMA_JENIS = {}; for (const j in NAMA) for (const n of NAMA[j].split(' ')) NAMA_JENIS[n] = j;
  // [pola, usia, pilihan rupa, cara bicara]
  const PERAN = [
    [/\b(dokter|dr|perawat|suster|bidan|apoteker)\b/, '', { baju: 'kemeja', warna: '#f5f7fa', warna2: '#8ecae6', warnaBawah: '#355070' }, 'tenang dan meyakinkan'],
    [/\b(guru|dosen|kepala sekolah|kepsek|wali kelas)\b/, 'paruh', { baju: 'batik', kacamata: 1 }, 'sabar seperti guru'],
    [/\b(bos|boss|direktur|manajer|manager|ceo|hrd|klien|sales|pengacara|bankir|presiden|menteri)\b/, '', { baju: 'dasi', warna: '#dfe9f3', warna2: '#d1495b', warnaBawah: '#2f3e46' }, 'tegas dan berwibawa'],
    [/\b(satpam|security|polisi|polantas|hansip|petugas)\b/, '', { baju: 'kemeja', warna: '#355070', warna2: '#f1c26b', rambut: 'topi', warnaBawah: '#2f3e46' }, 'tegas'],
    [/\b(kurir|ojol|ojek|driver|sopir|supir|pengantar)\b/, 'dewasa', { baju: 'jaket', warna: '#4f9d69', rambut: 'topi' }, 'ramah dan buru-buru'],
    [/\b(ustaz|ustad|kiai|kyai|haji|imam)\b/, 'paruh', { baju: 'gamis', warna: '#f4e3c1', rambut: 'peci', aks: ['jenggot'] }, 'teduh dan pelan'],
    [/\b(ustazah|bu haji|hajah)\b/, 'paruh', { baju: 'gamis', rambut: 'hijab' }, 'lembut'],
    [/\b(rt|rw|lurah|camat|kades)\b/, 'paruh', { baju: 'batik', rambut: 'peci' }, 'berwibawa, agak formal'],
    [/\b(penjual|pedagang|tukang|petani|nelayan|bakso|warung|montir|bengkel)\b/, '', { baju: 'kaos' }, 'santai dan akrab'],
    [/\b(ibu kos|bu kos)\b/, 'paruh', { baju: 'daster' }, 'cerewet'],
    [/\b(siswa|siswi|murid|pelajar|anak sd|anak smp)\b/, 'anak', { baju: 'kemeja', warna: '#f5f7fa', warna2: '#d1495b', warnaBawah: '#d1495b' }, 'polos'],
    [/\b(mahasiswa|mahasiswi|anak kos|anak kuliah|anak sma)\b/, 'remaja', { baju: 'hoodie' }, 'santai'],
    [/\b(karyawan|karyawati|admin|staf|kasir|programmer|desainer|akuntan|teller|cs|pegawai|resepsionis)\b/, 'dewasa', { baju: 'kemeja' }, 'ramah']
  ];

  // Petunjuk dari cara tokoh lain memanggilnya: "Siap, Bu" sesudah Ani bicara, atau "Pak Budi" di dalam dialog.
  const petunjuk = (p, nama) => {
    const n = kecil(nama), o = { jenis: '', usia: '', peran: '' }, polos = n.replace(/[^a-z0-9 ]/g, ' ').trim();
    if (!p) return o;
    const sebut = new RegExp('(?:^|[^a-z])(' + SEMUA_PANGGILAN + ')\\s+' + polos.replace(/ /g, '\\s+') + '(?![a-z])'), sapa = new RegExp('(?:^|[,.!?]\\s*)(?:(?:iya|ya|siap|baik|maaf|halo|hai|makasih|tolong|permisi|loh|aduh)\\s+)?(' + SEMUA_PANGGILAN + ')\\s*(?:[,.!?]|$)');
    for (const a of p.adegan) {
      const bicara = a.baris.filter(b => b.siapa !== 'Narator'), jml = new Set(bicara.map(b => kecil(b.siapa))).size;
      bicara.forEach((b, i) => {
        const t = kecil(b.teks); let q, m = sebut.exec(t); if (m && !o.pasti) { Object.assign(o, panggilan(m[1]), { pasti: 1 }); return; }
        if (kecil(b.siapa) === n || o.pasti || o.sapa) return; m = sapa.exec(t); if (!m) return;
        if (a.baris.some(x => kecil(x.siapa) !== kecil(b.siapa) && kecil(x.siapa) !== n && ((q = panggilan(kecil(x.siapa).split(' ')[0])) && q.jenis === panggilan(m[1]).jenis && (!q.jenis || q.usia === panggilan(m[1]).usia)))) return;
        const lalu = bicara[i - 1], depan = bicara[i + 1], lawan = jml === 2 || lalu && kecil(lalu.siapa) !== kecil(b.siapa) ? (lalu && kecil(lalu.siapa) !== kecil(b.siapa) ? lalu : depan) : depan;
        if (lawan && kecil(lawan.siapa) === n) Object.assign(o, panggilan(m[1]), { sapa: 1 });
      });
    }
    return o;
  };
  S.kenali = (nama, p) => {
    const n = kecil(nama).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), kata = n.split(' '), o = { jenis: '', usia: '', peran: '' };
    const depan = panggilan(kata[0]) || (kata.length > 1 && panggilan(kata.slice(0, 2).join(' '))); if (depan) Object.assign(o, depan);
    const r = PERAN.find(x => x[0].test(n)); if (r) { o.peran = n; if (!depan) o.usia = r[1]; }
    if (/^anak\b/.test(n) && !o.usia) o.usia = 'anak';
    const c = petunjuk(p, nama); if (!o.jenis) o.jenis = c.jenis; if (!o.usia) o.usia = c.usia;
    if (!o.jenis) { const k = KATA_JENIS.find(x => x[0].test(n)); if (k) o.jenis = k[1]; }
    if (!o.jenis) for (const k of kata) if (NAMA_JENIS[k]) { o.jenis = NAMA_JENIS[k]; break; }
    // Murid dan mahasiswa: terlihat dari isi adegannya.
    if (!o.usia && p) { const t = kecil(p.adegan.filter(a => S.hadir(a).some(x => kecil(x) === kecil(nama))).map(a => (a.tulis || '') + ' ' + a.baris.map(b => b.siapa + ' ' + b.teks).join(' ')).join(' ')); if (/\b(bu guru|pak guru|pr|sd|smp|kelas \d)\b/.test(t)) o.usia = 'anak'; else if (/\b(dosen|kampus|skripsi|kuliah|sma|kosan)\b/.test(t)) o.usia = 'remaja'; }
    return o;
  };

  // ---------- rupanya ----------
  const PILIH_RAMBUT = { L: { anak: ['pendek', 'jambul', 'ikal'], remaja: ['jambul', 'belah', 'ikal', 'topi'], dewasa: ['pendek', 'belah', 'jambul', 'ikal'], paruh: ['pendek', 'belah', 'botak', 'peci'], lansia: ['peci', 'botak', 'pendek'] }, P: { anak: ['cepol', 'kuncir', 'bob'], remaja: ['kuncir', 'panjang', 'bob', 'hijab'], dewasa: ['panjang', 'bob', 'hijab', 'kuncir'], paruh: ['hijab', 'bob', 'panjang'], lansia: ['hijab', 'bob'] }, '': { anak: ['ikal', 'bob', 'pendek'], remaja: ['ikal', 'bob', 'topi', 'jambul'], dewasa: ['ikal', 'bob', 'belah', 'topi'], paruh: ['ikal', 'belah', 'bob'], lansia: ['pendek', 'bob'] } };
  const PILIH_BAJU = { L: { anak: ['kaos', 'kemeja'], remaja: ['hoodie', 'kaos', 'jaket'], dewasa: ['kemeja', 'kaos', 'jaket', 'hoodie'], paruh: ['batik', 'kemeja', 'kaos'], lansia: ['batik', 'kemeja', 'kaos'] }, P: { anak: ['daster', 'kaos'], remaja: ['hoodie', 'kaos', 'jaket'], dewasa: ['jaket', 'kemeja', 'kaos', 'hoodie'], paruh: ['daster', 'batik', 'kemeja'], lansia: ['daster', 'batik'] }, '': { anak: ['kaos', 'hoodie'], remaja: ['hoodie', 'kaos', 'jaket'], dewasa: ['jaket', 'kemeja', 'hoodie', 'kaos'], paruh: ['batik', 'kemeja'], lansia: ['batik', 'kemeja'] } };
  const PILIH_SUARA = { L: { anak: ['Sadachbia', 'Puck'], remaja: ['Zubenelgenubi', 'Puck', 'Sadachbia'], dewasa: ['Achird', 'Iapetus', 'Umbriel', 'Fenrir', 'Algieba'], paruh: ['Orus', 'Alnilam', 'Rasalgethi', 'Sadaltager'], lansia: ['Algenib', 'Enceladus'] }, P: { anak: ['Leda', 'Laomedeia'], remaja: ['Zephyr', 'Leda', 'Aoede'], dewasa: ['Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Kore'], paruh: ['Sulafat', 'Vindemiatrix', 'Pulcherrima'], lansia: ['Gacrux', 'Vindemiatrix'] } };
  const NADA = { L: { anak: 1.85, remaja: 1.1, dewasa: .96, paruh: .8, lansia: .74 }, P: { anak: 1.95, remaja: 1.68, dewasa: 1.52, paruh: 1.38, lansia: 1.26 } };
  const GAYA = { anak: 'anak kecil, polos', remaja: 'anak muda, santai', dewasa: '', paruh: 'sudah berumur', lansia: 'sudah tua, pelan' };
  const TINGGI = { anak: .8, remaja: .94, dewasa: 1, paruh: 1, lansia: .93 };
  const WARNA_BAJU = ['jingga', 'merah', 'merah muda', 'kuning', 'hijau', 'toska', 'biru', 'biru muda', 'ungu', 'lilac', 'cokelat', 'krem'], WARNA_BAWAH = ['#3d5a80', '#38507a', '#6b4e71', '#2f3e46', '#5b4636'];
  const LENGAN_PANJANG = ['gamis', 'jaket', 'kemeja', 'hoodie'];
  const pasanganWarna = w => { const n = parseInt(w.slice(1), 16), t = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; return t > 205 ? '#e07a5f' : '#fff3dc'; };
  const warnaTeks = lain => S.WARNA_TEKS.slice(0, 5).find(w => !lain.some(c => c.teks === w)) || S.WARNA_TEKS[lain.length % 5];

  const rupa = (nama, tahu, benih) => {
    const r = k => acak(kecil(nama) + k, benih), J = tahu.jenis || '', U = S.USIA[tahu.usia] ? tahu.usia : 'dewasa', peran = PERAN.find(x => tahu.peran && x[0].test(kecil(tahu.peran))), R = peran ? peran[2] : {};
    const c = { kepala: satu(Object.keys(S.KEPALA), r('kepala')), kulit: satu(S.KULIT, r('kulit')), rambut: R.rambut && !(J === 'P' && R.rambut === 'peci') ? R.rambut : satu(PILIH_RAMBUT[J][U].filter(x => !R.baju || x !== 'topi'), r('rambut')) };
    c.baju = R.baju || satu(PILIH_BAJU[J][U], r('baju')); if (c.rambut === 'hijab' && !LENGAN_PANJANG.includes(c.baju)) c.baju = satu(U === 'paruh' || U === 'lansia' ? ['gamis'] : LENGAN_PANJANG, r('lengan'));
    c.warna = R.warna || S.PALET[satu(WARNA_BAJU, r('warna'))]; c.warna2 = R.warna2 || (c.baju === 'dasi' ? '#d1495b' : pasanganWarna(c.warna)); if (c.baju === 'dasi' && !R.warna) c.warna = '#dfe9f3';
    c.bawah = J === 'L' && U === 'lansia' && c.baju !== 'dasi' && r('bawah') % 2 ? 'sarung' : J === 'P' && (c.baju === 'batik' || c.baju === 'kemeja') && r('bawah') % 2 ? 'rok' : 'celana'; c.warnaBawah = R.warnaBawah || satu(WARNA_BAWAH, r('warnaBawah'));
    c.warnaRambut = c.rambut === 'hijab' ? S.PALET[satu(['merah muda', 'toska', 'lilac', 'krem', 'biru muda', 'bata'], r('hijab'))] : U === 'lansia' ? '#d9d9e3' : satu(U === 'paruh' ? ['#2f2530', '#4a4450'] : ['#33262b', '#2a2430', '#5a2f2b', '#3b2a4a', '#231c24'], r('warnaRambut'));
    const a = new Set(J === 'L' ? R.aks || [] : []); if (R.kacamata || r('kacamata') % 5 === 0) a.add('kacamata');
    if (J === 'P') { a.add('lentik'); if (c.rambut !== 'hijab' && U !== 'anak' && r('anting') % 5 < 2) a.add('anting'); }
    if (J === 'L' && U === 'paruh' && !a.has('jenggot') && r('kumis') % 2) a.add('kumis'); if (J === 'L' && U === 'lansia') a.add(satu(['kumis', 'jenggot'], r('kumis')));
    c.aks = [...a]; c.tinggi = TINGGI[U] - (J === 'P' && U !== 'anak' ? .03 : 0);
    const js = J || satu(['L', 'P'], r('suara')); c.nada = +(NADA[js][U] * (.95 + (r('nada') % 11) / 100)).toFixed(2); c.suaraApi = satu(PILIH_SUARA[js][U], r('api')); c.gaya = [GAYA[U], peran && peran[3]].filter(Boolean).join(', ');
    return c;
  };
  const beda = (c, lain) => lain.reduce((n, x) => n - (x.rambut === c.rambut && x.rambut !== 'hijab' ? 3 : x.rambut === c.rambut ? 1 : 0) - (x.warna === c.warna ? 3 : 0) - (x.baju === c.baju ? 1 : 0) - (x.suaraApi === c.suaraApi ? 4 : 0) - (x.kulit === c.kulit ? .5 : 0), 0);
  // Rupa yang cocok dengan perannya, dan sejauh mungkin berbeda dari tokoh lain di video yang sama.
  S.tebakRupa = (nama, tahu, lain, benih) => { let baik = null, nilai = -1e9; for (let i = 0; i < 10; i++) { const c = rupa(nama, tahu, (benih || 0) * 10 + i), v = beda(c, lain || []) - i * .1; if (v > nilai) { nilai = v; baik = c; } } return baik; };
  S.tebakTokoh = (nama, p, lain) => {
    const tahu = S.kenali(nama, p), c = Object.assign({ name: nama, suara: 'mainan' }, tahu);
    Object.assign(c, S.tebakRupa(nama, tahu, lain));
    c.teks = warnaTeks(lain || []); c.asal = {}; for (const k of S.RUPA.concat('teks', 'jenis', 'usia', 'peran')) c.asal[k] = 'o'; return c;
  };
  // Mengganti rupa yang masih bebas. paksa: termasuk yang diatur tangan.
  const pakaiRupa = (c, baru, tanda, paksa) => { for (const k of S.RUPA) if (baru[k] !== undefined && (paksa || S.bebas(c, k))) { c[k] = Array.isArray(baru[k]) ? baru[k].slice() : baru[k]; S.tandai(c, k, tanda); } };
  S.rupaLain = (p, c) => { c.kocok = (c.kocok || 0) + 1; lepasEleven(c); for (const k of S.RUPA) if ((c.asal || {})[k] === 'p') c.asal[k] = 'o'; pakaiRupa(c, S.tebakRupa(c.name, c, p.tokoh.filter(x => x !== c), c.kocok), 'p'); };
  S.gantiPeran = (p, c) => { lepasEleven(c); for (const k of S.RUPA) if ((c.asal || {})[k] === 'p') c.asal[k] = 'o'; pakaiRupa(c, S.tebakRupa(c.name, c, p.tokoh.filter(x => x !== c), c.kocok || 0), 'p'); };

  // ---------- suara ElevenLabs ----------
  // Suara dari akun pemakai dibagikan ke tokoh menurut jenis dan usianya. Yang sudah punya suara tidak diganti, supaya tokoh seri tetap sama.
  // hilang: id suara yang sudah tidak bisa dipakai, diganti sekali ini. Mengembalikan nama tokoh yang suaranya baru dipilih.
  const USIA_ELEVEN = { anak: ['young'], remaja: ['young'], dewasa: ['young', 'middle_aged'], paruh: ['middle_aged', 'old'], lansia: ['old', 'middle_aged'] };
  const acakNama = t => { let h = 2166136261; for (const x of t) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0; return h; };
  S.pasangEleven = (p, daftar, hilang) => {
    const mati = new Set(hilang || []), d = (Array.isArray(daftar) ? daftar : []).filter(v => v && v.id && !mati.has(v.id)), baru = []; for (const c of p.tokoh) if (mati.has(c.suaraEleven)) { delete c.suaraEleven; delete c.namaEleven; S.tandai(c, 'suaraEleven', 'o'); } if (mati.has(p.suaraNaratorEleven)) { delete p.suaraNaratorEleven; delete p.namaNaratorEleven; } if (!d.length) return baru;
    const pakai = {}; for (const id of p.tokoh.map(c => c.suaraEleven).concat(p.suaraNaratorEleven)) if (id) pakai[id] = (pakai[id] || 0) + 1;
    const pilih = (nama, J, U, narator) => { let baik = null, nilai = -1e9; d.forEach((v, i) => { const u = (USIA_ELEVEN[U] || []).indexOf(v.usia), n = (J && v.jenis ? v.jenis === J ? 100 : -100 : 0) + (v.bahasa === 'id' ? 40 : 0) + (v.milik ? 6 : 0) + (!U || !v.usia ? 5 : u === 0 ? 24 : u === 1 ? 14 : 0) + (narator === /narrat|inform|educat/.test(v.guna || '') ? 5 : 0) - (pakai[v.id] || 0) * 70 - Math.min(i, 40) * .3 + acakNama(nama + v.id) % 100 / 10; if (n > nilai) { nilai = n; baik = v; } }); pakai[baik.id] = (pakai[baik.id] || 0) + 1; return baik; };
    for (const c of p.tokoh) if (!c.suaraEleven) { const v = pilih(c.name.toLowerCase() + (c.kocok || ''), c.jenis || (S.SUARA_API[c.suaraApi || S.suaraBawaan(c)] || [])[1] || '', c.usia, false); c.suaraEleven = v.id; c.namaEleven = v.nama; baru.push(c.name); }
    if (!p.suaraNaratorEleven) { const v = pilih('narator', '', 'paruh', true); p.suaraNaratorEleven = v.id; p.namaNaratorEleven = v.nama; baru.push('Narator'); }
    return baru;
  };
  const lepasEleven = c => { if ((c.asal || {}).suaraEleven !== 't') { delete c.suaraEleven; delete c.namaEleven; } };

  // ---------- pemain simpanan: tokoh yang sama tampil sama di video berikutnya ----------
  S.salinPemain = c => { const o = JSON.parse(JSON.stringify(c)); o.asal = o.asal || {}; for (const k of S.RUPA.concat('jenis', 'usia', 'peran')) if (o.asal[k] === 'o') o.asal[k] = 'p'; return o; };

  // ---------- isi dialog ----------
  const EMOSI = [
    ['sinis', /^(oh,? )?(pantes(an)?|jangan-jangan|(denger|dengar)-(denger|dengar))\b/],
    ['tawa', /\b(?:wk){2,}\w*|\b(?:ha|hi|he){3,}h?\b|\b(haha|hihi|ngakak|lol)\b/], ['nangis', /\b(hiks|huhu+|huaa+|nangis)\b/], ['tahan', /\b(difitnah|dituduh|tega (banget|sekali|ya))\b/],
    ['malu', /\b(hehe\w*|jadi malu|malu (aku|banget)|ketahuan)\b/],
    ['marah', /\b(kurang ajar|berani-beraninya|kesal|kesel|sebel|marah|dasar|awas (ya|kamu)|keterlaluan|cukup|kapan (kamu )?(bayar|sadar)|jangan (bohong|macam-macam))\b|!{2,}/],
    ['kaget', /\b(hah|astaga|ya ampun|ya tuhan|ya allah|astagfirullah|waduh|buset|gila|serius|apa+)\b\s*[?!]|\b(astaga|ya ampun|waduh|buset|astagfirullah)\b|\?!|!\?/],
    ['takut', /\b(takut|serem|seram|gawat|bahaya|ngeri|hantu|panik|tolong+)\b/], ['capek', /\b(capek|cape|lelah|ngantuk|lemas|lembur|pusing|kurang tidur)\b/],
    ['sedih', /\b(sedih|kecewa|gagal|kehilangan|menyesal|nyesel|kangen|rindu|padahal|dipecat|hilang)\b/],
    ['sinis', /\b(pantesan|pura-pura|sok (kaya|suci|baik|pintar)|jangan-jangan|(denger|dengar)-(denger|dengar)|cuma mengingatkan|bukannya nuduh|nggak nyangka ya|yakin|halah|terserah|katanya|emang iya|masa sih|oh gitu|alesan|alasan)\b/],
    ['senang', /\b(hore+|asy?ik|asik|alhamdulillah|akhirnya|makasih|terima kasih|mantap|keren|yes|selamat|senang|seru|untung|berhasil)\b/],
    ['bingung', /\b(kenapa|gimana|bagaimana|maksud(nya)?|kok|bingung|masa|apaan|mana)\b.*\?/]
  ];
  const POSE = [['tarik', /\b(menarik|tarik)\s+(tali|lonceng|pintu|tirai|gorden|selimut|rantai)\b/], ['sorot', /\b(nyalain|nyalakan|arahkan|sorot(?:kan)?)\s+senter\b|\bsenter\s+(?:ke|hp)\b/], ['pingsan', /\b(pingsan|ambruk|terjatuh|tergeletak|tak sadarkan diri)\b/], ['jongkok', /\b(jongkok|berjongkok|merunduk|bersembunyi di balik)\b/], ['duduk', /\b(duduk di|terduduk|duduk saja|duduk dulu)\b/], ['bisik', /\b(ss+t+|pss+t+|jangan bilang|bilang siapa-siapa|(denger|dengar)-(denger|dengar)|rahasia ya|jangan keras-keras)\b/], ['kipas', /\b(gerah|panas banget|kipas(?!\s+angin))\b/], ['telepon', /^(halo|hallo),? (ini )?(siapa|dengan siapa|pak|bu|mas|mbak|cs|bank)\b|\b(lagi (nelpon|telepon)|aku (telepon|telpon) (dulu|cs|bank))\b/], ['ketik', /\b(ngetik|ketik|mengetik|ngoding|coding|bikin prompt|tulis prompt|login ulang|aku cari dulu|googling)\b/], ['scroll', /\b(scroll|scrolling|main hp|lagi lihat hp)\b/], ['jidat', /\b(tepuk jidat|tepok jidat|ya ampun aku|astaga aku|aku lupa|kelupaan)\b/], ['stop', /\b(jangan (diklik|klik|dibuka|dikasih|dibagi\w*|kasih|pernah|asal)|nggak mau|ogah|stop|awas)\b/], ['satu', /^(ingat|satu hal|yang penting|kuncinya|syaratnya|nomor satu|intinya)\b(?!.*\?)/], ['jempol', /\b(mantap|sip|setuju|beres|keren banget)\b/], ['lambai', /\b(halo|hai|dadah|assalamualaikum|permisi|sampai jumpa)\b/], ['mohon', /\b(tolong|mohon|maaf|please|ampun|plis)\b/], ['tunjuk', /^(coba )?(lihat|liat)\b|\b(itu tuh|itu dia|kamu(lah)? penyebab|tuh)\b/], ['mikir', /\b(hmm+|kayaknya|sepertinya|mungkin|coba pikir)\b/], ['jelasin', /\b(jadi gini|begini|makanya|pertama|caranya|artinya|soalnya|karena)\b/]];
  const POSE_EMOSI = { marah: 'pinggang', sinis: 'lipat', malu: 'garuk', takut: 'tutup', nangis: 'usap' };
  const BENDA = [['buku', /\b(buku|diary|buku harian|kitab|jurnal)\b/], ['lonceng', /\b(lonceng|bel)\b/], ['senter', /\b(senter)\b/], ['lilin', /\b(lilin)\b/], ['foto', /\b(foto lama|bingkai foto|potret)\b/], ['kunci', /\b(anak kunci|kunci cadangan|pegang kunci|bawa kunci|kunci (rumah|kamar|pintu|gerbang|vila))\b/], ['rantang', /\b(rantang|bekal)\b/], ['sapu', /\b(sapu|nyapu|menyapu)\b/], ['amplop', /\b(amplop|kondangan|uang kas)\b/], ['obat', /\b(obat|apotek|pil|sirup)\b/], ['payung', /\b(payung|kehujanan|hujan)\b/], ['piring', /\b(gorengan|rendang|opor|kue|lauk|piring|makanannya|masakan\w*)\b/], ['keranjang', /\b(sayur\w*|keranjang|dari pasar|cabai|cabe|bawang)\b/], ['gembok', /\b(gembok|password|kata sandi|sandi|verifikasi (dua|2) langkah|2fa|enkripsi|keamanan akun)\b/], ['robot', /\b(robot|asisten ai|chatbot|agen ai|bot)\b/], ['chip', /\b(chip|chipset|prosesor|processor|gpu|cpu|semikonduktor)\b/], ['tablet', /\b(tablet|grafik|statistik|riset|survei)\b/], ['lup', /\b(cek (dulu|fakta|sumber\w*)|periksa|selidiki|telusuri|cari tahu|bukti\w*)\b/], ['kabel', /\b(cas|charger|ngecas|kabel|baterai|batre|lowbat|colokan)\b/], ['kamera', /\b(kamera|foto|motret|rekam|video call|cctv)\b/], ['mik', /\b(podcast|wawancara|mikrofon|mic|siaran)\b/], ['hp', /\b(hp|handphone|ponsel|chat|wa|whatsapp|telepon|telpon|nelpon|notif\w*|scroll|tiktok|instagram|login|sms|pinjol|transfer|aplikasi)\b/], ['laptop', /\b(laptop|komputer|coding|ngoding|email|spreadsheet|excel|presentasi|desain)\b/], ['surat', /\b(surat|tagihan|kontrak|ijazah|undangan|rapor|kuitansi|struk|laporan|dokumen)\b/], ['uang', /\b(uang|duit|bayar|gaji|utang|hutang|rupiah|ribu|kembalian)\b/], ['paket', /\b(paket|cod|kardus|pesanan)\b/], ['belanja', /\b(belanja(an)?|sayur\w*|cabai|cabe|bawang)\b/], ['kopi', /\b(kopi|teh|ngopi)\b/]];
  const IDIOM_ABSTRAK = /\b(kunci (?:jawaban|sukses|rahasia|masalah|keberhasilan|utama|penting)|pintu (?:rezeki|maaf|hati|keluar masalah|masuk cerita)|jam (?:kerja|tidur|makan|terbang|sibuk|karet|istirahat|pelajaran|tayang)|foto (?:profil|kopi)|surat (?:kabar|suara)|buku (?:nikah|tabungan|menu|tamu|rekening)|uang (?:muka|panas|damai)|lampu (?:hijau|kuning|lalu lintas)|payung (?:hukum)|cermin(?:an)? (?:diri|masyarakat))\b/gi;
  const MODIFIER_LAIN = /^\s+(?:angin|listrik|dinding|plafon|gantung|jalan|pengawas|cctv|jawaban|rahasia|sukses|kerja|tidur|makan|profil|hukum|kabar)\b/i;
  const ABSEN_SEBELUM = /\b(tidak ada|nggak ada|gak ada|ga ada|tiada|tanpa|bukan|lupa\s+(?:bawa|membawa|pegang)|(?:tidak|tak|nggak|gak|ga|belum)\s+(?:punya|bawa|membawa|pegang|memegang|pakai|memakai|lihat|melihat|ada))\b/i;
  const DETAIL_ABSEN_OK = /^(bayangan|kursi|monitor|cctv|lilin|kompor|kipas angin)$/i;
  const LARANG_SEBELUM = /\b(jangan|dilarang|stop|berhenti)\s+(?:pernah\s+)?(?:sentuh|pegang|bawa|ambil|buka|duduk|tarik|pakai|main|ketik|scroll|kipas)\b/i;
  S.konteksTolak = (teks, idx, kata, mode) => {
    const s = String(teks || ''), k = String(kata || ''), akhir = idx + k.length;
    if (idx < 0 || !k) return false;
    IDIOM_ABSTRAK.lastIndex = 0; let m;
    while ((m = IDIOM_ABSTRAK.exec(s)) !== null) if (idx >= m.index && akhir <= m.index + m[0].length) return true;
    const sesudah = s.slice(akhir, akhir + 24);
    if ((mode === 'benda' || mode === 'pose') && MODIFIER_LAIN.test(sesudah)) return true;
    const awalKlausa = Math.max(s.lastIndexOf(',', idx - 1), s.lastIndexOf('.', idx - 1), s.lastIndexOf('!', idx - 1), s.lastIndexOf('?', idx - 1), s.lastIndexOf(';', idx - 1), s.lastIndexOf(':', idx - 1)) + 1;
    const sebelum = s.slice(Math.max(awalKlausa, idx - 40), idx);
    if (ABSEN_SEBELUM.test(sebelum) && !(mode === 'detail' && DETAIL_ABSEN_OK.test(k.toLowerCase()))) return true;
    if ((mode === 'benda' || mode === 'pose') && LARANG_SEBELUM.test(sebelum + k)) return true;
    return false;
  };
  const cariAman = (daftar, teks, mode) => {
    const s = kecil(teks);
    for (const [kunci, pola] of daftar) {
      const rx = new RegExp(pola.source, 'gi'); let m;
      while ((m = rx.exec(s)) !== null) {
        if (!S.konteksTolak(s, m.index, m[0], mode)) return kunci;
      }
    }
    return '';
  };
  S.cariBendaTeks = teks => cariAman(BENDA, teks, 'benda');
  const cariPoseTeks = teks => cariAman(POSE, teks, 'pose');
  const WAKTU = [['malam', /\b(malam\w*|begadang|tengah malam|ngantuk)\b/], ['sore', /\b(sore\w*|senja|magrib|maghrib|pulang kerja)\b/], ['siang', /\b(siang\w*|pagi\w*|sarapan)\b/]];
  const LOMPAT = /^(besok(nya)?|keesokan|malam(nya|\s+(itu|hari))|sore(nya|\s+(itu|hari))|pagi(nya|\s+(itu|hari))|siangnya|beberapa (menit|jam|hari|minggu|bulan|tahun)|(se)?(jam|hari|minggu|bulan|tahun) (kemudian|lalu)|sementara itu|sesampainya|sampai di|di (kantor|rumah|sekolah|warung|kampus|jalan|pasar|kamar|dapur|taman|klinik|rumah sakit))\b/;

  const pertama = (daftar, t) => { const m = daftar.find(x => x[1].test(t)); return m ? m[0] : ''; };
  // Naskah tanpa # dibagi sendiri saat narator melompat waktu atau tempat.
  S.pisahAdegan = adegan => {
    if (adegan.length !== 1 || adegan[0].tetap) return adegan; const out = []; let a = null;
    for (const b of adegan[0].baris) { if (!a || a.baris.length > 1 && b.siapa === 'Narator' && LOMPAT.test(kecil(b.teks))) out.push(a = { latar: '', waktu: 'siang', hadir: a ? [] : adegan[0].hadir, baris: [] }); a.baris.push(b); }
    const u = out[out.length - 1]; if (out.length > 1 && u.baris.length < 2) { out[out.length - 2].baris.push(...u.baris); out.pop(); } return out;
  };
  // ---------- gambar sisipan dan efek suara ----------
  const SATUAN = 'persen|juta|miliar|milyar|triliun|ribu|ratus|puluh|kali( lipat)?|rupiah|dolar|jam|menit|detik|hari|minggu|bulan|tahun|gb|tb|mb|watt|orang|akun|negara|kota|km|kg|gram|inci|mah|mp|hz|fps|token|parameter|halaman|video|langkah', KATA_ANGKA = '(?:se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)', BESAR = '(?:belas|puluh|ratus|ribu|juta|miliar|milyar|triliun|persen|kali lipat)';
  const POLA_ANGKA = [new RegExp('(?:(?:rp|\\$|us\\$)\\s?)\\d[\\d.,]*(?:\\s?(?:ribu|juta|miliar|milyar|triliun))?', 'i'), new RegExp('\\d[\\d.,]*\\s?%', 'i'), new RegExp('\\d[\\d.,]*\\s(?:(?:puluh|ratus|ribu|juta|miliar|milyar|triliun)\\s)?(?:' + SATUAN + ')\\b', 'i'), new RegExp('\\b' + KATA_ANGKA + '(?:\\s?' + BESAR + ')(?:\\s(?:' + KATA_ANGKA + '\\s)?' + BESAR + ')*\\b', 'i'), /\d{4,}|\d+x\b/i];
  // "dua puluh ribu" menjadi "20 ribu", supaya terbaca cepat di layar. Yang bersusun panjang dibiarkan.
  const SATUSAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'], KECIL = SATUSAN.concat('seratus', 'puluh', 'belas', 'ratus').join('|');
  const angkaKata = s => s.replace(new RegExp('\\b((?:(?:' + KECIL + ')\\s)+)(ribu|juta|miliar|milyar|triliun|persen|kali lipat)\\b(?!\\s(?:' + KECIL + ')\\b)', 'gi'), (x, a, b) => { let n = 0, k = 0; for (const w of kecil(a).trim().split(/\s+/)) { if (w === 'puluh') { n += k * 10; k = 0; } else if (w === 'ratus') { n += k * 100; k = 0; } else if (w === 'belas') { n += 10 + k; k = 0; } else if (w === 'seratus') n += 100; else k = SATUSAN.indexOf(w); } n += k; return n ? n + ' ' + b : x; });
  const HENTI = /^(yang|dan|di|ke|dari|itu|ini|kok|sih|dong|ya|loh|lho|kan|tapi|karena|untuk|buat|lagi|aja|saja|cuma|udah|sudah|nggak|gak|akan|bisa|sama|dengan|pada|per|dalam|kalau|jadi|terus|langsung|lebih|kurang|tadi|mana|apa|siapa|kenapa|gimana|banget|nih|tuh|deh|dulu|besok|kemarin|doang|masih|pas|baru|saat|waktu|kita|kami|aku|kamu|dia|mereka|pak|bu|raka)$/i;
  // Angka yang disebut di dialog, beserta satu sampai tiga kata sesudahnya sebagai keterangan. Tahun dan hitungan kecil dilewati.
  S.cariAngka = teks => { for (const r of POLA_ANGKA) { const m = r.exec(teks); if (!m || /^(19|20)\d\d$/.test(m[0]) || /^(seratus persen|satu persatu)$/i.test(m[0])) continue; let n = m[0].replace(/[.,]+$/, ''); { const u = /^(.*(?:ribu|juta|miliar|milyar|triliun|\d{2,}|\d[.,]\d+))\s(?:orang|akun|negara|kota|token|video|halaman|parameter|langkah)$/i.exec(n); if (u) n = u[1]; } if (/^[1-9]\s(jam|menit|detik|hari|minggu|bulan|orang|langkah|video|kali)$/i.test(n)) continue; const k = []; const sisa = teks.slice(m.index + n.length); if (!/^\s*[.,!?;:]/.test(sisa)) for (const w of sisa.trim().split(/\s+/)) { const x = w.replace(/[^\p{L}\p{N}%-]/gu, ''); if (!x || HENTI.test(x) || k.join(' ').length + x.length > 22) break; k.push(x); if (k.length > 2 || /[.,!?;:]$/.test(w)) break; } if (!k.length) { const w = /(?:^|\s)([a-z]{4,})\s$/i.exec(teks.slice(0, m.index)); if (w && !HENTI.test(w[1]) && !new RegExp('^(?:' + KATA_ANGKA + '|hampir|sekitar|lewat|sampai|jadi|punya|sudah|cuma)$', 'i').test(w[1])) k.push(kecil(w[1]).replace(/(.{4,})nya$/, '$1')); }
    return { teks: angkaKata(n).slice(0, 24), ket: k.join(' ') }; } return null; };
  // Isi layar HP berupa kalimat umum, bukan kutipan dari berita atau aplikasi tertentu.
  const LAYAR = [[/\b(otp|kode verifikasi)\b/, 'hp', 'Jangan bagikan kode ini ke siapa pun', 'Kode verifikasi'], [/\b(login|masuk) (dari|baru|di)\b|\bakun\w* (dibajak|diretas|kena)/, 'hp', 'Ada login baru di akunmu', 'Keamanan akun'], [/\b(update|pembaruan|versi baru)\b/, 'hp', 'Pembaruan baru sudah tersedia', 'Sistem'], [/\b(lowbat|baterai (habis|tinggal|sekarat)|batre (habis|tinggal))\b/, 'hp', 'Baterai tinggal sedikit', 'Baterai'], [/\b(memori penuh|penyimpanan penuh|storage penuh)\b/, 'hp', 'Penyimpanan hampir penuh', 'Penyimpanan'], [/\b(saldo|transaksi|tagihan|pinjol)\b/, 'hp', 'Ada transaksi baru', 'Keuangan'], [/\b(paket\w* (sampai|datang|dikirim)|kurir)\b/, 'hp', 'Paketmu sedang diantar', 'Pengiriman'], [/\b(notif\w*|pemberitahuan)\b/, 'hp', 'Ada pemberitahuan baru', 'Pemberitahuan'], [/\b(chat|wa|whatsapp|dm|sms|pesan) (dari|masuk|baru|ini|itu)\b|\b(nge-?chat|kirim (chat|pesan|link))\b/, 'chat', 'Eh, sudah lihat ini belum?', 'Pesan baru']];
  const SEBUT_BERITA = /\b(berita\w*|menurut|kabar\w*|dilaporkan|diumumkan|mengumumkan|resmi|rilis|diluncurkan|katanya)\b/;
  const potongKata = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim().replace(/[.,;:!?]+$/, ''); if (s.length <= n) return s; const k = s.slice(0, n + 1).replace(/\s+\S*$/, ''); return k || s.slice(0, n); };
  // Usulan sisipan untuk satu dialog, atau null.
  S.usulSisip = (p, b, jenis) => {
    const t = kecil(b.teks), petik = /["\u201c']([^"\u201c\u201d']{3,60})["\u201d']/.exec(b.teks); if (!jenis || jenis === 'angka') { const a = S.cariAngka(b.teks); if (a) return { sisip: 'angka', sisipTeks: a.teks, sisipKet: a.ket }; if (jenis) return { sisip: 'angka', sisipTeks: '', sisipKet: '' }; }
    if (jenis === 'berita') return { sisip: 'berita', sisipTeks: potongKata(p.judul, 70), sisipKet: '' };
    const l = LAYAR.find(x => x[0].test(t) && (!jenis || x[1] === jenis)); if (l || jenis) return { sisip: jenis || l[1], sisipTeks: petik ? petik[1] : l ? l[2] : jenis === 'chat' ? 'Eh, sudah lihat ini belum?' : 'Ada pemberitahuan baru', sisipKet: l ? l[3] : jenis === 'chat' ? 'Pesan baru' : 'Pemberitahuan' }; return null;
  };
  const kosongkan = b => { isi(b, 'sisip', ''); b.sisipTeks = b.sisipKet = ''; }, bolehSisip = b => S.bebas(b, 'sisip') && !/^[.…\s]+$/.test(b.teks);
  // Paling banyak satu sisipan tiap empat dialog, tidak berurutan. Yang dipasang tangan selalu dipertahankan.
  // Di cerita sehari-hari paling banyak satu, dan hanya layar HP: gambarnya sendiri yang bercerita.
  const jatahSisip = (n, p) => p && p.bentuk === 'cerita' ? 1 : Math.max(1, Math.round(n / 4)), LAYAR_CERITA = /\b(chat|pesan|wa|whatsapp|dm|sms) (dari|masuk|baru)\b|\b(notif\w*|pemberitahuan)\b/;
  S.batasiSisip = p => { const s = p.adegan.flatMap(a => a.baris), tangan = b => b.sisip && !S.bebas(b, 'sisip'); if (p.bentuk === 'cerita') for (const b of s) if ((b.sisip === 'angka' || (b.sisip === 'berita' && !/\bberita\w*\b/i.test(b.teks))) && !tangan(b)) kosongkan(b); let sisa = jatahSisip(s.length, p) - s.filter(tangan).length, lalu = -9; const nilai = b => b.sisip === 'berita' ? 2 : b.sisip === 'angka' ? 1 : 0, urut = s.map((b, i) => i).filter(i => s[i].sisip && s[i].sisip !== 'tanpa' && !tangan(s[i])), pilih = new Set(); for (const i of urut.slice().sort((x, y) => nilai(s[y]) - nilai(s[x]) || x - y)) if (sisa > 0 && ![i - 1, i + 1].some(k => s[k] && (pilih.has(k) || tangan(s[k]) && s[k].sisip !== 'tanpa'))) { pilih.add(i); sisa--; } for (const i of urut) if (!pilih.has(i)) kosongkan(s[i]); };
  S.tebakSisip = p => {
    const s = p.adegan.flatMap(a => a.baris); for (const b of s) if (S.bebas(b, 'sisip') && b.sisip) kosongkan(b);
    if (p.sumber && !s.some(b => b.sisip === 'berita')) { const awal = s.slice(0, Math.max(3, Math.ceil(s.length * .6))), media = kecil(p.sumber.media).split(/\s+/)[0], b = (media.length > 2 && awal.find(x => bolehSisip(x) && kecil(x.teks).includes(media))) || awal.find(x => bolehSisip(x) && SEBUT_BERITA.test(kecil(x.teks))) || awal.slice(2).find(bolehSisip); if (b) { const u = S.usulSisip(p, b, 'berita'); isi(b, 'sisip', u.sisip); b.sisipTeks = u.sisipTeks; b.sisipKet = u.sisipKet; } }
    const sudah = new Set(); for (const b of s) if (bolehSisip(b) && !b.sisip) { if (p.bentuk === 'cerita' && !LAYAR_CERITA.test(kecil(b.teks))) continue; const u = S.usulSisip(p, b); if (!u || sudah.has(kecil(u.sisipTeks))) continue; sudah.add(kecil(u.sisipTeks)); isi(b, 'sisip', u.sisip); b.sisipTeks = u.sisipTeks; b.sisipKet = u.sisipKet; } S.batasiSisip(p);
  };
  const EFEK_EMOSI = { marah: 'dentum', takut: 'merinding', senang: 'kilau', bingung: 'tanya' };
  S.tebakEfekAdegan = p => p.adegan.forEach((a, i) => { if (i && S.bebas(a, 'efek')) { const b = a.baris[0], lompat = b && /\b(kemudian|lalu|menit|jam|hari|minggu|bulan|tahun|besok\w*|malamnya|paginya|sorenya)\b/.test(kecil(b.siapa === 'Narator' ? b.teks : '')), sama = a.latar && p.adegan[i - 1].latar && kecil(a.latar) === kecil(p.adegan[i - 1].latar) && a.waktu === p.adegan[i - 1].waktu; isi(a, 'efek', lompat ? 'detak' : sama ? '' : 'desir'); } });
  // Efek suara: secukupnya. Satu drum lucu untuk bagian paling lucu di akhir, jangkrik untuk diam yang canggung.
  S.tebakEfek = p => {
    const s = p.adegan.flatMap(a => a.baris), cerita = p.bentuk === 'cerita', haru = p.musik === 'sedih' || cerita && p.musik === 'tegang' || s.filter(b => ['nangis', 'sedih', 'tahan'].includes(b.emosi)).length > s.length * .4; for (const b of s) if (S.bebas(b, 'efek') && b.efek) isi(b, 'efek', ''); const pasang = (b, e) => { if (b && S.bebas(b, 'efek') && !b.efek) isi(b, 'efek', e); };
    S.tebakEfekAdegan(p);
    const diam = b => /^[.…\s]+$/.test(b.teks), dipakai = {}, akhir = p.adegan.length ? p.adegan[p.adegan.length - 1].baris : []; let n = 0; s.forEach((b, i) => { if (diam(b) && b.siapa !== 'Narator' && !haru && !dipakai.jangkrik && !['marah', 'nangis', 'takut', 'tahan', 'sedih'].includes(b.emosi)) { dipakai.jangkrik = 1; pasang(b, 'jangkrik'); } });
    if (!haru) { const calon = akhir.filter(b => b.siapa !== 'Narator' && !diam(b)).slice(-3).reverse(), b = calon.find(x => ['tawa', 'sinis', 'malu'].includes(x.emosi)); if (b && s.length > 4) pasang(b, 'drum'); }
    const kini = {}; let lalu = -9; s.forEach((b, i) => { const m = kecil(b.siapa), ganti = b.emosi && b.emosi !== kini[m]; if (b.emosi) kini[m] = b.emosi; if (b.siapa === 'Narator' || !ganti || b.efek || i - lalu < 2) return; const e = EFEK_EMOSI[b.emosi], g = b.emosi === 'kaget' && /^(hah|apa|loh|lah|tunggu|sebentar|eh)\b/.test(kecil(b.teks)) ? 'gores' : e; if (cerita && ['kilau', 'tanya', 'gores'].includes(g)) return; if (g && (dipakai[g] || 0) < 2 && n < Math.ceil(s.length / (cerita ? 6 : 3))) { pasang(b, g); if (b.efek) { dipakai[g] = (dipakai[g] || 0) + 1; n++; lalu = i; } } });
  };
  // Sesudah jawaban AI dipasang: dibatasi jumlahnya, kartu berita memakai sumber yang benar, dan yang belum diisi AI ditebak sendiri.
  const rapiEmosiHoror = p => {
    if (!['horor', 'mistis', 'psikologis', 'misteri', 'teror'].includes(p.musik)) return;
    for (const a of p.adegan) for (const b of a.baris) {
      if (b.emosi === 'tahan' && S.bebas(b, 'emosi') && !/\b(maaf|fitnah|tuduh|nangis|tangis|sedih|kehilangan|tega|ibu|ayah|anakku)\b/i.test(b.teks)) isi(b, 'emosi', 'takut');
      if (b.siapa !== 'Narator' && S.bebas(b, 'emosi') && (!b.emosi || b.emosi === 'netral' || b.emosi === 'senang') && /\b(tumbal|ditarik|halaman terakhir|utangku lunas|selamat tinggal|jangan pernah|sudah kubilang|kamu sendiri yang|pengganti)\b/i.test(b.teks)) isi(b, 'emosi', 'sinis');
      if (b.siapa !== 'Narator' && S.bebas(b, 'emosi') && (!b.emosi || b.emosi === 'netral' || b.emosi === 'senang') && /\b(pergi dari sini|jangan ganggu|tolong buka|buka pintu|siapa di atas|kepala manusia)\b/i.test(b.teks)) isi(b, 'emosi', 'takut');
    }
  };
  S.lengkapiTambahan = p => {
    const s = p.adegan.flatMap(a => a.baris), semua = kecil(s.map(b => b.teks).join(' ')); let ada = false;
    for (const b of s) if (b.sisip === 'berita' && S.bebas(b, 'sisip')) { const m = kecil(b.sisipKet).split(/[\s,]+/)[0]; if (p.sumber) b.sisipKet = ''; else if (m.length < 3 || !semua.includes(m)) b.sisipKet = ''; if (p.sumber && ada) kosongkan(b); ada = true; }
    rapiEmosiHoror(p); S.tebakAkting(p, true); S.batasiSisip(p); if (p.bentuk !== 'cerita' && !s.some(b => b.sisip && b.sisip !== 'tanpa') || p.sumber && !s.some(b => b.sisip === 'berita')) S.tebakSisip(p); if (!s.some(b => b.efek)) S.tebakEfek(p); else S.tebakEfekAdegan(p);
  };
  S.tebakIsi = p => {
    for (const a of p.adegan) {
      const semua = kecil([a.tulis || '', a.arah || ''].concat(a.baris.map(b => (b.siapa === 'Narator' ? '' : b.siapa) + ' ' + b.teks)).join(' \n ')), dulu = kecil((a.tulis || '') + ' ' + a.baris.filter(b => b.siapa === 'Narator').map(b => b.teks).join(' '));
      if (S.bebas(a, 'waktu', 'siang')) isi(a, 'waktu', pertama(WAKTU, dulu) || (/\b(selamat malam|ngantuk|begadang|malam-malam|malam ini)\b/.test(semua) ? 'malam' : /\b(selamat sore|sore-sore|sore ini)\b/.test(semua) ? 'sore' : 'siang'));
      const kini = {}, pegang = {}; let lalu = null;
      for (const b of a.baris) {
        if (b.siapa === 'Narator') { lalu = null; continue; } const t = kecil(b.teks), n = kecil(b.siapa), hening = /^[.…\s]+$/.test(b.teks);
        if (S.bebas(b, 'emosi')) { let e = hening ? (lalu && kecil(lalu.siapa) !== n && S.REAKSI[lalu.emosi]) || 'malu' : /\b((saya|aku) (nggak|gak|tidak) (nyuri|mencuri|bohong)|nggak bisa bilang)\b/.test(t) ? 'tahan' : pertama(EMOSI, t.replace(/\b(jangan|nggak|gak|ga|tidak|tak|bukan|enggak)\s+(usah\s+|perlu\s+)?\w+/g, ' ')); if (!e && b.teks.length > 6 && /[A-Z]/.test(b.teks) && b.teks === b.teks.toUpperCase()) e = 'marah'; if (!e && kini[n] && kini[n] !== 'netral') e = 'netral'; isi(b, 'emosi', e || ''); }
        if (b.emosi) kini[n] = b.emosi;
        if (S.bebas(b, 'pose')) isi(b, 'pose', hening ? '' : cariPoseTeks(t) || POSE_EMOSI[b.emosi] || '');
        if (S.bebas(b, 'benda')) { const d = S.cariBendaTeks(t); isi(b, 'benda', d && d !== pegang[n] && !b.pose ? d : ''); if (b.benda) pegang[n] = b.benda; }
        lalu = b;
      }
    }
    S.tebakAkting(p); S.tebakSisip(p); S.tebakEfek(p); return p;
  };

  // ---------- akting: masuk, keluar, dan menyerahkan barang ----------
  const PAMIT = /\b(pamit|selamat tinggal|sampai jumpa|utangku lunas|(pulang|pergi|berangkat|balik|cabut|masuk) (dulu|duluan)|duluan ya|permisi dulu|(aku|saya) (pergi|berangkat|pulang) (aja|saja|sekarang)|(aku|saya)\s+pergi\s+dari\s+sini)\b/;
  const DATANG = /^(permisi|assalamu ?'?alaikum|punten|spada|(aku|saya|ibu|bapak|ayah|mama|papa|kakak) (sudah |udah )?(pulang|datang)|maaf,? (aku |saya )?(telat|terlambat)|halo semua\w*|selamat (pagi|siang|sore|malam))\b/;
  const SERAH = /\b(ini (buat|untuk|titipan)|(titip|terima|ambil|pegang|bawa|simpan)(lah|kan)? ini|nih|titipan (dari|buat|untuk)|silakan diambil|ini,? (uang|kembalian|pesanan|makan|bekal|rantang|surat|amplop|paket|obat|kunci|payung|kue|gorengan|hp)\w*)\b/;
  const samaNama = (a, b) => kecil(a || '') === kecil(b || ''), tanpaTokoh = (a, b, n) => !n || kecil(n) !== 'penonton' && (samaNama(n, b.siapa) || !S.hadir(a).some(x => samaNama(x, n)));
  // Lawan yang tidak ada di adegan itu dilepas, supaya tidak ada barang yang diserahkan ke udara.
  S.rapiAkting = p => { for (const a of p.adegan) for (const b of a.baris) { for (const k of ['ke', 'beri']) if (b[k] && (b.siapa === 'Narator' || k === 'beri' && kecil(b[k]) === 'penonton' || tanpaTokoh(a, b, b[k]))) { b[k] = ''; if (b.asal) delete b.asal[k]; } if (b.beri && !(b.benda && b.benda !== 'tanpa') && !S.bebas(b, 'benda') && b.benda === 'tanpa') { b.beri = ''; if (b.asal) delete b.asal.beri; } } };
  S.tebakAkting = (p, isiAi) => {
    if (!(p.irama >= 3)) return; S.rapiAkting(p); const semua = p.adegan.flatMap(a => a.baris);
    if (!isiAi) for (const b of semua) { if (S.bebas(b, 'gerak', 'diam')) isi(b, 'gerak', ''); if (S.bebas(b, 'beri')) isi(b, 'beri', ''); }
    let datang = 0; p.adegan.forEach((a, ia) => {
      const bicara = a.baris.filter(b => b.siapa !== 'Narator'), pegang = {}, orang = S.hadir(a).filter(n => !samaNama(n, 'Narator'));
      bicara.forEach((b, i) => {
        const n = kecil(b.siapa), t = kecil(b.teks).trim(), pertamaKali = !bicara.slice(0, i).some(x => samaNama(x.siapa, b.siapa)), terakhir = !bicara.slice(i + 1).some(x => samaNama(x.siapa, b.siapa)), tanya = /\?\s*$/.test(t), dulu = kecil(bicara.slice(0, i).map(x => x.teks).join(' '));
        const sudahMasuk = bicara.some(x => samaNama(x.siapa, b.siapa) && x.gerak === 'masuk'), sudahKeluar = bicara.some(x => samaNama(x.siapa, b.siapa) && x.gerak === 'keluar');
        if (!b.gerak && S.bebas(b, 'gerak', 'diam') && /\b(berlari|lari|kabur|melarikan diri|berhamburan)\b/.test(t) && !/\b(jangan|nggak|gak|tidak|tak|belum|gagal)\s+(?:(?:pernah|bisa|sanggup|sempat|mau)\s+)?(?:ber)?(?:lari|kabur)\b/.test(t)) isi(b, 'gerak', 'lari');
        else if (!b.gerak && orang.length > 1 && !sudahKeluar && !(b.gerak && b.gerak !== 'diam') && S.bebas(b, 'gerak', 'diam')) {
          if (terakhir && !tanya && PAMIT.test(t) && !/\b(jangan|nggak|gak|tidak|belum)\b/.test(t)) isi(b, 'gerak', 'keluar');
          else if (pertamaKali && !sudahMasuk && (ia || i) && (DATANG.test(t) && !PAMIT.test(t) || !datang && i > 1 && orang.length > 2 && !dulu.includes(n.split(' ').pop()))) { isi(b, 'gerak', 'masuk'); datang++; }
        }
        if (!b.beri && S.bebas(b, 'beri') && !tanya && !/^[.…\s]+$/.test(b.teks) && SERAH.test(t) && b.gerak !== 'keluar') {
          const barang = S.cariBendaTeks(t) || (b.benda !== 'tanpa' && b.benda) || pegang[n], sapa = orang.find(x => !samaNama(x, b.siapa) && t.includes(kecil(x).split(' ').pop())), sesudah = bicara[i + 1], sebelum = bicara[i - 1];
          const lawan = sapa || (sesudah && !samaNama(sesudah.siapa, b.siapa) && sesudah.siapa) || (sebelum && !samaNama(sebelum.siapa, b.siapa) && sebelum.siapa) || '';
          if (barang && lawan) { if (S.bebas(b, 'benda')) isi(b, 'benda', barang); if (S.bebas(b, 'pose')) isi(b, 'pose', ''); if (b.benda && b.benda !== 'tanpa') isi(b, 'beri', lawan); }
        }
        if (b.benda) pegang[n] = b.benda; if (b.beri) { pegang[kecil(b.beri)] = pegang[n]; pegang[n] = ''; }
      });
    });
  };

  // ---------- naskah atau ide ----------
  S.jenisTeks = teks => { const t = String(teks).trim(); if (!t) return ''; const h = S.bacaNaskah(t), b = h.adegan.flatMap(a => a.baris), d = b.filter(x => x.siapa !== 'Narator').length; return d >= 2 || d && d >= b.length / 2 ? 'naskah' : 'ide'; };

  // ---------- latar: dirancang sesudah naskah disetujui ----------
  const LATAR_LAMA = { kampung: 'Jalan kampung', teras: 'Teras rumah', ruangtamu: 'Ruang tamu', ruangmakan: 'Ruang makan', dapur: 'Dapur', kamar: 'Kamar', jendela: 'Balik jendela', warung: 'Warung', pasar: 'Pasar', posronda: 'Pos ronda', kelas: 'Kelas', kantor: 'Kantor', klinik: 'Klinik', taman: 'Taman', studio: 'Studio polos', server: 'Ruang server', lab: 'Lab robot', tokohp: 'Toko gadget', panggung: 'Panggung peluncuran', maya: 'Dunia digital' };
  // Kunci versi lama: yang dipilih orang jadi namanya, yang dipilih otomatis dikosongkan karena itu sumber latar yang tidak nyambung.
  S.latarLama = a => typeof a.latar === 'string' && Object.prototype.hasOwnProperty.call(LATAR_LAMA, a.latar) ? ['t', 'p'].includes((a.asal || {}).latar) ? LATAR_LAMA[a.latar] : '' : S.rapiNamaTempat(a.latar);
  const jepit = (v, a, b, c) => v !== '' && v !== null && v !== undefined && isFinite(v) ? S.clamp(+v, a, b) : c;
  const warnaSah = v => { const k = kecil(v).replace(/\s+/g, ' ').trim(); return punya(S.PALET, k) ? k : ''; };
  // Potongan gambar buatan AI: hanya bentuk, angka, dan warna yang dikenal.
  const rapiBentuk = v => {
    if (typeof v !== 'string') return ''; const w = v.trim().toLowerCase().split(/\s+/), jenis = w.shift(), angka = x => /^-?\d+(\.\d+)?$/.test(x), jepitan = x => S.clamp(+x, -50, 150); let isian, sisa;
    if (jenis === 'kotak' || jenis === 'bulat') { if (w.length < 5 || !w.slice(0, 4).every(angka)) return ''; isian = w.slice(0, 4).map(jepitan); sisa = w.slice(4); }
    else if (jenis === 'segi' || jenis === 'garis') { let i = 0; while (i < w.length && w[i].split(',').length === 2 && w[i].split(',').every(angka)) i++; if (i < (jenis === 'segi' ? 3 : 2)) return ''; isian = w.slice(0, i).map(x => x.split(',').map(jepitan).join(',')); sisa = w.slice(i); }
    else return '';
    const c = warnaSah(sisa.join(' ')); return c ? [jenis, ...isian, c].join(' ') : '';
  };
  S.rapiBentuk = rapiBentuk;
  S.rapiSorot = x => {
    if (!x || typeof x !== 'object') return null;
    const nama = rapi(x.nama, 30), bentuk = (Array.isArray(x.bentuk) ? x.bentuk : []).map(rapiBentuk).filter(Boolean).slice(0, 10);
    if (!nama || bentuk.length < 2) return null;
    return { nama, bentuk, gerak: ['zoom', 'pan', 'getar'].includes(x.gerak) ? x.gerak : 'zoom' };
  };
  // Kunci persis, lalu labelnya, lalu kunci terpanjang yang muncul sebagai kata. "tiang listrik" sama dengan tianglistrik.
  const kenalBenda = v => {
    const s = kecil(v).trim(); if (punya(S.UNSUR, s)) return s; const l = Object.keys(S.UNSUR).find(k => kecil(S.UNSUR[k]) === s); if (l) return l;
    const w = s.split(/[^a-z]+/).filter(Boolean); let baik = ''; for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= w.length; j++) { const k = w.slice(i, j).join(''); if (k.length > baik.length && punya(S.UNSUR, k)) baik = k; } return baik;
  };
  S.rapiTempat = x => {
    const nama = x && typeof x === 'object' ? S.rapiNamaTempat(x.nama) : ''; if (!nama) return null;
    const ruang = x.ruang === 'dalam' ? 'dalam' : 'luar', unsur = [];
    for (const u of deretan(x.unsur)) {
      const bentuk = (Array.isArray(u.bentuk) ? u.bentuk : []).map(rapiBentuk).filter(Boolean).slice(0, 10), benda = kenalBenda(u.benda) || (bentuk.length ? rapi(u.benda, 30) || 'benda' : ''); if (!benda) continue;
      unsur.push(Object.assign({ benda, x: jepit(u.x, 0, 100, 50), jarak: ['jauh', 'tengah', 'dekat'].includes(u.jarak) ? u.jarak : 'tengah', ukuran: jepit(u.ukuran, .3, 2.5, 1), jumlah: Math.round(jepit(u.jumlah, 1, 10, 1)), warna: warnaSah(u.warna) }, bentuk.length ? { bentuk } : {}));
      if (unsur.length === 14) break;
    }
    return { nama, ruang, alas: punya(S.ALAS, kecil(x.alas)) ? kecil(x.alas) : ruang === 'dalam' ? 'ubin' : 'tanah', cuaca: punya(S.CUACA, kecil(x.cuaca)) ? kecil(x.cuaca) : 'cerah', dinding: warnaSah(x.dinding), unsur };
  };
  // Bahan permintaan rancangan, atau null bila semua adegan sudah punya gambar.
  S.dataLatar = p => {
    const a = p.adegan.slice(0, 60); let sisa = 12000; if (a.every(S.tempatSah)) return null;
    return { mode: 'latar', judul: p.judul || '', nada: p.ingatan && p.ingatan.jenis || p.musik || '', adegan: a.map((x, i) => { let jatah = Math.floor(sisa / (a.length - i)); const baris = []; for (const b of x.baris) { const t = (baris.length + 1) + '. ' + b.siapa + ': ' + b.teks; if (t.length > jatah) break; jatah -= t.length; sisa -= t.length; baris.push(t); } return { no: i + 1, latar: x.latar || '', waktu: x.waktu, baris }; }) };
  };
  S.pasangLatar = (p, j) => {
    const rancang = new Map(); for (const x of deretan(j && j.tempat)) { const r = S.rapiTempat(x); if (r && r.unsur.length) rancang.set(kecil(r.nama), r); }
    const pilih = new Map(); for (const x of deretan(j && j.adegan)) pilih.set(+x.no, kecil(S.rapiNamaTempat(x.tempat))); let n = 0;
    S.bawaTempat(p.adegan, p.adegan);
    p.adegan.forEach((a, i) => { if (S.tempatSah(a)) return; const r = rancang.get(pilih.get(i + 1)) || rancang.get(kecil(a.latar)); if (!r) return; if (!a.latar) { a.latar = r.nama; S.tandai(a, 'latar', 'a'); } a.tempat = Object.assign(JSON.parse(JSON.stringify(r)), { nama: a.latar }); n++; });
    let sorotN = 0;
    for (const x of deretan(j && j.bidikan).slice(0, 24)) {
      const a = p.adegan[(x.adegan | 0) - 1], b = a && a.baris[(x.baris | 0) - 1]; if (!b) continue;
      const kam = kenal(S.KAMERA, x.kamera); if (kam && S.bebas(b, 'kamera', 'otomatis')) isi(b, 'kamera', kam);
      const suas = kenal(S.SUASANA, x.suasana); if (suas && S.bebas(b, 'suasana', 'normal')) isi(b, 'suasana', suas);
      const psRaw = b.siapa !== 'Narator' ? kenal(S.POSE, x.pose) : '';
      const ps = psRaw === 'pingsan' && !/\b(pingsan|ambruk|terjatuh|tergeletak|tak sadarkan diri|rubuh|roboh)\b/i.test(b.teks) ? '' : psRaw === 'duduk' && (!/\bduduk\b/i.test(b.teks) || /\b(silakan|mari|coba|ayo)\s+duduk\b/i.test(b.teks)) ? '' : psRaw;
      if (ps && S.bebas(b, 'pose')) isi(b, 'pose', ps);
      if (sorotN < 5 && S.bebas(b, 'sorot', null)) { const sr = S.rapiSorot(x.sorot); if (sr) { isi(b, 'sorot', sr); sorotN++; } }
    }
    return n;
  };
  // Tanpa AI: resep bawaan menurut namanya, atau kata tempat yang paling sering disebut di dialognya. Selain itu dibiarkan polos.
  S.latarCadangan = p => {
    const polos = []; S.bawaTempat(p.adegan, p.adegan);
    p.adegan.forEach((a, i) => {
      if (S.tempatSah(a)) return; delete a.tempat; let r = a.latar ? S.tempatDari(a.latar) : null;
      if (!a.latar) {
        const semua = ' ' + kecil(a.baris.map(b => b.teks).join(' \n ')); let n = 0, kata = '', resep;
        for (const [pola, x] of S.RESEP) { const m = semua.match(new RegExp(pola.source, 'gi')) || []; if (m.length > n) { n = m.length; resep = x; kata = m[0].trim().replace(/^(di|ke|pinggir|tepi|pinggiran|bantaran)\s+/, ''); } }
        if (resep) { a.latar = S.rapiNamaTempat(kata); S.tandai(a, 'latar', 'o'); r = S.salinResep(resep, a.latar); }
      }
      if (r) a.tempat = r; else polos.push(a.latar || 'Adegan ' + (i + 1));
    });
    return polos;
  };
  S.uraiJawaban = teks => { const s = String(teks || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { const j = JSON.parse(s.slice(a, b + 1)); return j && typeof j === 'object' ? j : null; } catch (e) { return null; } };

  const punya = (d, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(d, k), kenal = (d, v) => typeof v !== 'string' ? '' : punya(d, v) ? v : S.cari(d, v) || '';
  const rapi = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const deretan = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  // Sisipan dari AI: angkanya harus memang diucapkan di baris itu, dan kartu berita hanya untuk berita yang ada sumbernya.
  const isiSisip = (b, j) => { let v = kenal(S.SISIPAN, j.sisip); const teks = rapi(j.sisipTeks, 90), t = kecil(b.teks) + ' ' + angkaKata(kecil(b.teks)), tahu = (teks.match(/\d[\d.,]*/g) || []).every(x => t.includes(x.replace(/[.,]+$/, ''))); if (v === 'chat' && /\b(berita\w*|koran|artikel|headline)\b/i.test(b.teks + ' ' + teks + ' ' + (j.sisipKet || ''))) v = 'berita'; if (!S.bebas(b, 'sisip')) return; kosongkan(b); if (!v || v === 'tanpa' || !teks || !bolehSisip(b) || v === 'angka' && (!tahu || teks.length > 24 || !(/\d/.test(teks) || t.includes(kecil(teks))))) return; isi(b, 'sisip', v); b.sisipTeks = v === 'angka' ? angkaKata(teks) : teks; b.sisipKet = rapi(j.sisipKet, 60); };
  const ditolakBidang = (daftar, teks, nilai, mode) => {
    const entri = daftar.find(x => x[0] === nilai);
    if (!entri) return false;
    const s = kecil(teks), rx = new RegExp(entri[1].source, 'gi'); let m, ada = false;
    while ((m = rx.exec(s)) !== null) {
      ada = true;
      if (!S.konteksTolak(s, m.index, m[0], mode)) return false;
    }
    return ada;
  };
  const isiBaris = (b, j) => { isiSisip(b, j); { const e = kenal(S.EFEK, j.efek); if (S.bebas(b, 'efek')) isi(b, 'efek', e); const ax = punya(S.AKSI_3D, j.aksi) ? j.aksi : ''; if (ax && S.bebas(b, 'aksi')) isi(b, 'aksi', ax); const pr = punya(S.PROP_3D, j.prop3d) ? j.prop3d : ''; if (pr && S.bebas(b, 'prop3d')) isi(b, 'prop3d', pr); } if (b.siapa === 'Narator') return; for (const [k, d] of [['emosi', S.EMOSI], ['pose', S.POSE], ['benda', S.BENDA], ['kamera', S.KAMERA], ['gerak', S.GERAK]]) { let v = kenal(d, j[k]); if ((k === 'pose' || k === 'benda') && v === 'kipas' && /\bkipas\s+angin\b/i.test(b.teks)) v = ''; if (k === 'benda' && v && v !== 'tanpa' && ditolakBidang(BENDA, b.teks, v, 'benda')) v = ''; if (k === 'pose' && v && ditolakBidang(POSE, b.teks, v, 'pose')) v = ''; if (k === 'benda' && v === 'surat' && /\b(buku|diary|harian|kitab)\b/i.test(b.teks) && !/\b(surat|kuitansi|struk|dokumen|tagihan|kontrak)\b/i.test(b.teks)) v = 'buku'; if (k === 'pose' && v === 'pingsan' && !/\b(pingsan|ambruk|terjatuh|tergeletak|tak sadarkan diri|rubuh|roboh)\b/i.test(b.teks)) v = ''; if (k === 'pose' && v === 'duduk' && (!/\bduduk\b/i.test(b.teks) || /\b(silakan|mari|coba|ayo)\s+duduk\b/i.test(b.teks))) v = ''; if (k === 'pose' && v === 'angkat' && (b.emosi === 'takut' || b.emosi === 'kaget' || /\b(berhenti|jangan|tolong|bergerak sendiri|takut|lari|kabur|kaku|nempel|merayap)\b/i.test(b.teks))) v = b.benda && b.benda !== 'tanpa' ? '' : 'tutup'; if (S.bebas(b, k, k === 'kamera' ? 'otomatis' : k === 'gerak' ? 'diam' : '')) { if (v) isi(b, k, v); else if (k === 'pose' || k === 'benda' || k === 'gerak') isi(b, k, ''); } } for (const k of ['ke', 'beri']) if (S.bebas(b, k)) isi(b, k, namaBersih(j[k])); };
  const isiTokoh = (p, c, j) => {
    const L = kenal(S.JENIS, j.jenis), U = kenal(S.USIA, j.usia); for (const [k, v] of [['jenis', L], ['usia', U], ['peran', rapi(j.peran, 40)]]) if (v && S.bebas(c, k)) isi(c, k, v);
    const lain = p.tokoh.filter(x => x !== c), r = S.tebakRupa(c.name, c, lain), J = c.jenis, tua = c.usia !== 'anak' && c.usia !== 'remaja';
    const rb = kenal(S.RAMBUT, j.rambut); if (rb && !(J === 'L' && rb === 'hijab') && !(J === 'P' && rb === 'peci')) r.rambut = rb;
    const wr = kecil(j.warnaRambut), w = r.rambut === 'hijab' ? S.PALET[wr] : S.WARNA_RAMBUT[wr]; if (w) r.warnaRambut = w; else if (r.rambut === 'hijab' && parseInt(r.warnaRambut.slice(1, 3), 16) < 96) r.warnaRambut = S.PALET.toska; else if (r.rambut !== 'hijab' && !Object.values(S.WARNA_RAMBUT).concat('#33262b', '#2a2430', '#3b2a4a', '#231c24', '#4a4450').includes(r.warnaRambut)) r.warnaRambut = S.WARNA_RAMBUT.hitam;
    const bj = kenal(S.BAJU, j.baju); if (bj && !(J === 'L' && bj === 'daster')) r.baju = bj; if (punya(S.PALET, kecil(j.warnaBaju))) { r.warna = S.PALET[kecil(j.warnaBaju)]; r.warna2 = r.baju === 'dasi' ? (r.warna === S.PALET.merah ? S.PALET['biru tua'] : S.PALET.merah) : pasanganWarna(r.warna); }
    const bw = kenal(S.BAWAH, j.bawahan); if (bw && !(J === 'P' && bw === 'sarung') && !(J === 'L' && bw === 'rok')) r.bawah = bw;
    if (Array.isArray(j.aksesori)) r.aks = [...new Set(j.aksesori.map(x => kenal(S.AKSESORI, x)).filter(x => x && !((x === 'kumis' || x === 'jenggot') && (J !== 'L' || !tua)) && !((x === 'lentik' || x === 'anting') && J === 'L')).concat(J === 'P' ? ['lentik'] : []))];
    const s = kenal(S.SUARA_API, j.suara), nar = p.suaraNaratorApi || 'Charon'; if (s && (!J || S.SUARA_API[s][1] === J) && !lain.some(x => x.suaraApi === s) && (s !== nar || kecil(p.pencerita) === kecil(c.name))) r.suaraApi = s; const g = rapi(j.caraBicara, 80); if (g) r.gaya = g;
    pakaiRupa(c, r, 'o');
  };
  const namaBersih = v => rapi(String(v || '').replace(/[:()#\/,{}]/g, ' '), 28);
  // Yang hadir tanpa bicara. Dibatasi 5 orang per adegan supaya wajahnya tetap terbaca.
  const hadirAi = a => { const bicara = [...new Set(deretan(a.baris).map(b => namaBersih(b.siapa)).filter(n => n && !/^narat/i.test(n)))], h = (Array.isArray(a.hadir) ? a.hadir : []).map(namaBersih).filter(n => n && !/^narat/i.test(n)), semua = []; for (const n of h.concat(bicara)) if (!semua.some(x => kecil(x) === kecil(n))) semua.push(n); while (semua.length > 5) { const i = semua.findIndex(n => !bicara.some(x => kecil(x) === kecil(n))); if (i < 0) break; semua.splice(i, 1); } return h.length ? semua : []; };
  const rapiGiliran = b => deretan(b).slice(0, 80).map(b => { const siapa = rapi(String(b.siapa || 'Narator').replace(/[:()#\/,{}]/g, ' '), 28) || 'Narator', q = S.barisBaru({ siapa: /^narat(or|asi)$/i.test(siapa) ? 'Narator' : siapa, teks: rapi(String(b.teks || '').replace(/\s*[—–]\s*/g, ', '), 200) }); if (q.teks) isiBaris(q, b); return q; }).filter(b => b.teks);
  // Mengganti baris pembuka dengan pilihan ke-i. lama: jumlah baris pembuka yang sedang terpasang.
  S.pasangPembuka = (p, i, lama) => { const x = p.pilihanPembuka[i], a = p.adegan[0]; a.baris.splice(0, lama, ...x.baris.map(b => Object.assign({}, b, { asal: Object.assign({}, b.asal) }))); p.pembukaKe = i; const b = a.baris[0]; if (b.siapa !== 'Narator' && !b.kamera) isi(b, 'kamera', 'dekat'); p.hook = { jenis: x.jenis, kalimat: x.baris.map(y => y.teks).join(' / ').slice(0, 200), kata: p.hook && p.hook.kata || '' }; };
  // Memasang jawaban AI ke proyek. Mengembalikan jumlah baris yang berhasil diatur; 0 berarti jawabannya tidak terpakai.
  S.pasangAtur = (p, j, mode) => {
    if (!j) return 0; let n = 0;
    if (mode === 'ide') {
      const adegan = deretan(j.adegan).slice(0, 9).map(a => ({ latar: '', waktu: 'siang', hadir: hadirAi(a), ai: a, baris: rapiGiliran(a.baris) })).filter(a => a.baris.length);
      if (!adegan.length) return 0; p.pilihanPembuka = deretan(j.pembuka).slice(0, 4).map(x => ({ jenis: kenal(S.HOOK, x.jenis) || 'kejadian', baris: rapiGiliran(x.baris).slice(0, 2) })).filter(x => x.baris.length);
      p.pembukaKe = p.pilihanPembuka[+j.pembukaTerbaik] ? +j.pembukaTerbaik : 0; { const h = deretan(S.hindari).filter(k => !(p.bentuk === 'cerita' && k === 'akibat')), x = p.pilihanPembuka[p.pembukaKe]; if (x && h.includes(x.jenis)) { const i = p.pilihanPembuka.findIndex(y => !h.includes(y.jenis)); if (i >= 0) p.pembukaKe = i; } } for (const a of adegan) { isi(a, 'latar', S.rapiNamaTempat(a.ai.latar)); isi(a, 'waktu', kenal(S.WAKTU, a.ai.waktu) || 'siang'); delete a.ai; n += a.baris.length; }
      const gabung = [];
      for (const a of adegan) {
        const prev = gabung[gabung.length - 1], b0 = a.baris[0];
        const lompat = b0 && b0.siapa === 'Narator' && /^(besok|keesokan|malamnya|paginya|sorenya|beberapa\s+(menit|jam|hari|minggu|bulan)|sejam|sehari)/i.test(b0.teks);
        if (prev && prev.latar && a.latar && kecil(prev.latar) === kecil(a.latar) && prev.waktu === a.waktu && !lompat) {
          prev.baris.push(...a.baris);
          for (const h of a.hadir) if (prev.hadir.length < 5 && !prev.hadir.some(x => kecil(x) === kecil(h))) prev.hadir.push(h);
        } else gabung.push(a);
      }
      p.adegan = gabung; p.hook = null; if (p.pilihanPembuka.length) { S.pasangPembuka(p, p.pembukaKe, 0); n += p.pilihanPembuka[p.pembukaKe].baris.length; p.hook.kata = rapi(j.kataKunci, 30); }
      rapiEmosiHoror(p);
    } else {
      const semua = p.adegan.flatMap(a => a.baris), nomor = new Map(semua.map((b, i) => [i + 1, b])); for (const x of deretan(j.baris)) { const b = nomor.get(+x.no); if (!b) continue; nomor.delete(+x.no); n++; isiBaris(b, x); } if (!n) return 0;
      const ad = deretan(j.adegan).filter(a => Number.isInteger(+a.mulai) && +a.mulai >= 1 && +a.mulai <= semua.length).sort((a, b) => a.mulai - b.mulai).filter((a, i, d) => !i || +a.mulai > +d[i - 1].mulai).slice(0, 8);
      if (ad.length && p.adegan.every(a => !a.tetap && S.bebas(a, 'latar'))) { const hadir = p.adegan[0].hadir; p.adegan = ad.map((a, i) => ({ latar: '', waktu: 'siang', hadir: i ? [] : hadir, baris: semua.slice(i ? a.mulai - 1 : 0, ad[i + 1] ? ad[i + 1].mulai - 1 : semua.length) })); }
      let k = 1; for (const a of p.adegan) { const x = ad.filter(y => +y.mulai <= k).pop() || ad[0]; k += a.baris.length; if (!x) continue; const l = S.rapiNamaTempat(x.latar), w = kenal(S.WAKTU, x.waktu); if (l && S.bebas(a, 'latar')) isi(a, 'latar', l); if (w && S.bebas(a, 'waktu', 'siang')) isi(a, 'waktu', w); if (!a.hadir.length && Array.isArray(x.hadir) && x.hadir.length) { const valid = hadirAi({ hadir: x.hadir, baris: a.baris }); if (valid.length) a.hadir = valid; } }
    }
    return n;
  };
  S.pasangTokoh = (p, j) => { for (const x of deretan(j && j.tokoh).slice(0, 20)) { const c = S.tokoh(p, rapi(x.nama, 28)); if (c) isiTokoh(p, c, x); } };

  // ---------- satu tombol ----------
  const BIDANG = ['emosi', 'pose', 'benda', 'kamera', 'gerak', 'ke', 'beri', 'sisip', 'efek', 'suasana', 'sorot', 'aksi', 'prop3d'];
  const samakan = (lama, baru) => { // dialog yang sama membawa suara dan pilihan tangannya
    const sisa = lama.adegan.flatMap(a => a.baris); let sama = 0;
    for (const a of baru) for (const b of a.baris) { const i = sisa.findIndex(x => kecil(x.siapa) === kecil(b.siapa) && x.teks === b.teks); if (i < 0) continue; const x = sisa.splice(i, 1)[0]; b.id = x.id; sama++; for (const k of BIDANG) { const t = (x.asal || {})[k]; if (!(b.asal || {})[k] && !b[k] && (t === 't' || t === 'p' || !t && x[k])) { b[k] = k === 'sorot' ? (x.sorot ? JSON.parse(JSON.stringify(x.sorot)) : null) : x[k]; if (k === 'sisip') { b.sisipTeks = x.sisipTeks; b.sisipKet = x.sisipKet; } S.tandai(b, k, t || 't'); } else if (b[k] === x[k] && t) S.tandai(b, k, t); } }
    S.bawaTempat(lama.adegan, baru); return sama;
  };
  S.samakan = samakan;
  // Menyiapkan proyek baru dari teks memakai tebakan sendiri. pemain: tokoh simpanan. ulang: abaikan pilihan tangan dan simpanan.
  S.siapkanNaskah = (lama, teks, pemain, ulang, sama0) => {
    const h = S.bacaNaskah(teks), p = JSON.parse(JSON.stringify(lama)); p.adegan = S.pisahAdegan(h.adegan); const jml = p.adegan.reduce((n, a) => n + a.baris.length, 0), sama = ulang ? 0 : samakan(lama, p.adegan), mirip = sama0 || jml && sama >= jml / 2;
    if (mirip) p.adegan.forEach((a, i) => { const x = lama.adegan[i]; if (!x || lama.adegan.length !== p.adegan.length) return; for (const [k, b] of [['latar', ''], ['waktu', 'siang'], ['efek', '']]) if (S.bebas(a, k, b) && !S.bebas(x, k, b)) { a[k] = x[k]; S.tandai(a, k, 't'); } });
    S.bawaTempat(lama.adegan, p.adegan);
    p.tokoh = mirip && !ulang ? p.tokoh.filter(c => p.adegan.some(a => S.hadir(a).some(n => kecil(n) === kecil(c.name)))) : [];
    p.tokoh.forEach((c, i) => { if ((c.asal || {}).jenis || !S.bebas(c, 'baju')) return; const t = S.kenali(c.name, p); for (const k of ['jenis', 'usia', 'peran']) isi(c, k, t[k]); pakaiRupa(c, S.tebakRupa(c.name, c, p.tokoh.slice(0, i)), 'o'); }); // tokoh dari versi lama
    S.lengkapiTokoh(p, ulang ? null : pemain); aturJudul(p, h.judul, mirip); S.tebakIsi(p); return { p, asing: h.asing, jml };
  };
  // Naskah buatan sendiri dianggap cerita, kecuali isinya memang berita atau penuh angka.
  S.bentukNaskah = p => { const b = p.adegan.flatMap(a => a.baris), n = b.filter(x => S.cariAngka(x.teks)).length; return b.some(x => /\bmenurut (data|survei|riset|laporan|media)\b|\b(berita (hari ini|terbaru)|resmi (rilis|diluncurkan))\b/i.test(x.teks)) || n >= 3 && n >= b.length * .25 ? 'fakta' : 'cerita'; };
  const aturJudul = (p, judul, mirip) => { if (!mirip) { delete p.skor; p.asal = p.asal?.musik === 't' ? { musik: 't' } : {}; } if (judul) { p.judul = judul.slice(0, 80); S.tandai(p, 'judul', 't'); } else if (!mirip || !p.judul) { const b = p.adegan.flatMap(a => a.baris).find(x => /[a-z]/i.test(x.teks)); if (b) isi(p, 'judul', b.teks.split(/\s+/).slice(0, 6).join(' ').replace(/[.,!?;:]+$/, '')); } if (!mirip) { if (!p.asal.musik) isi(p, 'musik', 'hangat'); p.hook = null; p.judulLayar = ''; p.keterangan = null; p.sumber = null; p.sampulT = null; p.suka = false; p.irama = 3; p.bentuk = S.bentukNaskah(p); p.seri = ''; p.episode = 1; p.akhir = ''; p.ingatan = null; p.pencerita = ''; } delete p.pilihanPembuka; delete p.periksaAi; delete p.pembukaKe; };
  // Naskah tulisan AI yang sudah diubah orang: baris yang tidak berubah tetap memakai arahan AI, baris baru ditebak sendiri.
  S.pakaiDraf = (lama, teks, pemain) => {
    const q = JSON.parse(JSON.stringify(lama)), F = BIDANG, ganti = (p, a, b) => { for (const x of p.adegan) for (const y of x.baris) for (const k of F) if ((y.asal || {})[k] === a) y.asal[k] = b; }; ganti(q, 'o', 'p');
    const h = S.siapkanNaskah(q, teks, pemain, false, true); ganti(h.p, 'p', 'o'); h.p.adegan.forEach((a, i) => { const x = lama.adegan[i]; for (const k of ['latar', 'waktu']) if (x && x[k] === a[k]) S.tandai(a, k, 'o'); }); return h;
  };
  // ---------- memeriksa naskah ----------
  const SALAM = /^(halo|hai|hi|hello|assalamualaikum|selamat (pagi|siang|sore|malam|datang)|apa kabar|kenalin|perkenalkan|jadi gini|oke|guys|teman-teman|di video (ini|kali)|tahukah (kamu|anda|kalian)|tau (nggak|gak|ga)|stop scroll|jangan (di)?-?(scroll|skip)|berhenti scroll)\b/, AJAK = /\b(follow|ikuti|subscribe)\b/;
  const ANGKA = /^(se(puluh|ratus|ribu|juta)|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|\w+(puluh|ratus|ribu|juta|persen))\b/;
  const jmlKata = t => t.split(/\s+/).filter(Boolean).length;
  S.lamaNaskah = p => S.susun(S.lengkapiTokoh(Object.assign({}, p, { tokoh: p.tokoh.slice() }))).dur;
  S.periksaNaskah = (p, o) => {
    const b = p.adegan.flatMap(a => a.baris), d = b.filter(x => !/^[.…\s]+$/.test(x.teks)), u = [], tambah = (kunci, ok, teks, saran) => u.push({ kunci, ok, teks, saran: saran || '' }); const tamu = o && o.tamu || p.ingatan && p.ingatan.tamu;
    if (tamu) tambah('tamu', d.some(y => samaNama(y.siapa, tamu.nama)), tamu.nama + ' ikut bicara', 'Beri ' + tamu.nama + ' alasan untuk hadir dan sedikitnya 2 baris dialog.');
    if (!d.length) return u;
    const x = d[0], lama = S.lamaNaskah(p), r = o && S.PANJANG[o.panjang], panjang = d.filter(y => jmlKata(y.teks) > 10).length, akhir = d.slice(Math.floor(d.length * .5));
    if (r) tambah('panjang', lama >= r[3] * .8 && lama <= r[4] * 1.2, 'Panjang sekitar ' + Math.round(lama) + ' detik', lama < r[3] * .8 ? 'Terlalu pendek. Tambah baris sampai ' + r[1] + ' baris.' : 'Terlalu panjang. Pangkas menjadi ' + r[1] + ' baris.');
    tambah('langsung', !SALAM.test(kecil(x.teks)) && jmlKata(x.teks) <= 12, 'Baris pertama langsung ke inti', 'Baris pertama harus langsung ke kejadian, tanpa salam atau pengantar, paling banyak 9 kata.');
    const w = (d[0].teks + ' ' + (d[1] ? d[1].teks : '')).split(/\s+/), ia = w.findIndex(y => /\d/.test(y) || ANGKA.test(kecil(y))); if (p.hook && ['fakta', 'hasil'].includes(p.hook.jenis)) tambah('angka', p.hook.jenis === 'hasil' ? ia < 7 : ia >= 0 && ia < 7, 'Angka atau manfaatnya muncul sebelum kata ke-8', 'Taruh angka atau manfaat utamanya di tujuh kata pertama.');
    if (o && o.hindari && o.hindari.length && p.hook) tambah('ulang', !o.hindari.includes(p.hook.jenis), 'Jenis pembukanya beda dari 2 naskah terakhir', 'Pilih jenis pembuka lain.');
    tambah('tanpaSuara', (p.bentuk === 'cerita' ? d.slice(0, 2) : [x]).some(y => y.siapa !== 'Narator' && !!(y.emosi && y.emosi !== 'netral' || y.pose || y.benda)) || !!p.judulLayar && p.bentuk !== 'cerita', 'Pembuka terbaca tanpa suara', 'Mulai dengan tokoh yang sedang mengalami sesuatu, dengan emosi yang kuat.');
    tambah('pendek', panjang <= d.length * .15, 'Kalimatnya pendek', 'Pecah baris yang lebih dari 9 kata.');
    tambah('bahasa', !d.some(y => /[—–]/.test(y.teks) || /bukan (sekadar|sekedar|cuma|hanya)\b.*\b(tapi|tetapi|melainkan)\b/.test(kecil(y.teks))), 'Bahasanya wajar', 'Buang tanda pisah panjang dan pola bukan sekadar X, tapi Y.');
    if (p.bentuk === 'cerita' && p.gayaVisual !== '3d') { const diam = b.filter(y => /^[.…\s]+$/.test(y.teks) && y.siapa !== 'Narator').length, u1 = d[d.length - 1], pandu = S.dipandu(o || {}) || !!p.pencerita, nNar = d.filter(y => y.siapa === 'Narator').length, solo = new Set(d.filter(y => y.siapa !== 'Narator').map(y => kecil(y.siapa))).size <= 1; tambah('reaksi', solo || diam > 0 || d.length < 8, 'Ada reaksi tanpa bicara', 'Tambah satu baris titik tiga untuk tokoh yang baru disindir atau dituduh.'); tambah('narator', nNar <= Math.max(2, d.length * (solo ? .65 : .6)), 'Tokohnya ikut bicara, bukan hanya narator', 'Ubah sebagian kalimat narator menjadi dialog. Paling banyak separuh baris.'); if (pandu && d.length >= 12) tambah('porsiNarator', nNar >= Math.floor(d.length * .25), 'Narator memandu minimal seperempat naskah', 'Tambah baris Narator pendek 3-7 kata untuk transisi, kontras, dan tanda indra (minimal seperempat total baris).'); if (o && o.nada === 'seram') tambah('musikSeram', ['horor', 'mistis', 'psikologis', 'misteri', 'teror'].includes(p.musik), 'Musik sesuai genre seram', 'Gunakan musik horor, mistis, psikologis, misteri, atau teror.'); tambah('pencerita', !!S.pengisi(p, 'Narator') || !d.some(y => y.siapa === 'Narator' && /\b(aku|gue|gua)\b/i.test(y.teks)), 'Narator "aku" sudah jelas siapa', 'Pilih tokoh yang menjadi narator, atau ceritakan sebagai orang ketiga.'); if (p.akhir) tambah('akhir', p.akhir === 'bersambung' ? u1.siapa === 'Narator' || /\?/.test(u1.teks) : pandu ? !/\?\s*$/.test(u1.teks) : u1.siapa !== 'Narator', p.akhir === 'bersambung' ? 'Akhirnya bikin penasaran' : pandu ? 'Akhirnya menutup cerita' : 'Ditutup oleh tokohnya sendiri', p.akhir === 'bersambung' ? 'Tutup dengan pertanyaan, atau satu kalimat narator yang belum menjawab.' : pandu ? 'Tutup dengan kalimat yang menuntaskan cerita, bukan pertanyaan menggantung.' : 'Biarkan tokoh yang mengucapkan kalimat terakhir.'); } else if (p.hook && p.gayaVisual !== '3d') { const kt = t => new Set(kecil(t).match(/[a-z]{4,}|\d+/g) || []), awal = kt(d.slice(0, 2).map(y => y.teks).join(' ')), ujung = [...kt(d[d.length - 1].teks)]; tambah('gema', ujung.some(y => [...awal].some(z => z === y || y.length > 4 && z.length > 4 && (z.startsWith(y) || y.startsWith(z)))), 'Kalimat terakhir mengulang kata dari pembuka', 'Ulangi satu kata atau angka dari pembuka di baris terakhir.'); }
    if (o && o.namaTokoh && o.namaTokoh.length > 1) { const n = new Set(d.map(y => kecil(y.siapa)).filter(y => y !== 'narator' && (!tamu || !samaNama(y, tamu.nama)))), lama1 = o.namaTokoh.filter(y => n.has(kecil(y))).length; tambah('tokohSeri', lama1 >= Math.min(2, o.namaTokoh.length) && n.size - lama1 <= 2, 'Tokohnya masih sama dengan episode sebelumnya', 'Pakai tokoh seri ini: ' + o.namaTokoh.slice(0, 6).join(', ') + '. Paling banyak satu tokoh baru.'); }
    if (p.keterangan && p.keterangan.caption) { const c1 = p.keterangan.caption.split('\n')[0], c2 = c1.slice(0, 125); tambah('caption', c1.length <= 125 || /[.!?]/.test(c2), '125 huruf pertama caption bisa berdiri sendiri', 'Pendekkan kalimat pertama captionnya.'); }
    if (o && o.ajakan !== 'tanpa') tambah('ajakan', akhir.some(y => AJAK.test(kecil(y.teks))), 'Ada ajakan follow', 'Tambahkan satu ajakan yang wajar sekalian follow sebelum baris terakhir.');
    if (p.periksaAi) { tambah('janji', p.periksaAi.janjiDibayar, 'Janji pembuka terjawab, menurut AI'); tambah('sambung', p.periksaAi.akhirMenyambung, 'Akhir menyambung ke awal, menurut AI'); }
    return u;
  };
  // Menulis naskah dengan satu permintaan. Hanya bila pemeriksaan sendiri menemukan masalah berat, diminta diperbaiki sekali lagi.
  // Dihitung kode, bukan AI: angka yang tidak ada di beritanya, kalimat yang tersalin, dan jumlah sumbernya.
  S.cekSumber = (q, x) => { if (!x) return []; const h = [], bahan = kecil(String(x.isi || '') + ' ' + x.judul), b = q.adegan.flatMap(a => a.baris); if (!(x.lain || []).length) h.push('Baru satu sumber: ' + x.media + '. Cari sumber kedua sebelum diunggah.');
    const angka = [...new Set(b.flatMap(y => (y.teks + ' ' + (y.sisip === 'angka' || y.sisip === 'berita' ? y.sisipTeks : '')).match(/\d[\d.,]*/g) || []).map(y => y.replace(/[.,]+$/, '')))].filter(y => !bahan.includes(y)); if (angka.length) h.push('Angka ini tidak ada di beritanya: ' + angka.slice(0, 5).join(', '));
    const w = t => kecil(t).match(/[\p{L}\p{N}]+/gu) || [], isi = ' ' + w(bahan).join(' ') + ' '; for (const y of b.concat(b.filter(z => z.sisip === 'berita' && z.sisipTeks).map(z => ({ teks: z.sisipTeks })))) { const k = w(y.teks); for (let i = 0; i + 7 <= k.length; i++) if (isi.includes(' ' + k.slice(i, i + 7).join(' ') + ' ')) { h.push('Kalimat ini mirip sekali dengan beritanya: "' + y.teks.slice(0, 80) + '"'); break; } } return h.slice(0, 6); };
  S.tulisAi = async ({ data, dasar, pemain, tanya, batal, buku, nilai }) => {
    data = Object.assign({}, data, { bentuk: data.bentuk || S.bentukTopik(data.ide, data.sumber) });
    if (data.bentuk === 'cerita' && data.nada !== 'konyol' && data.totalEpisode > 1) { const tot = Math.min(20, data.totalEpisode | 0), ep = data.episode || 1; data.totalEpisode = tot; data.episode = ep; data.akhir = ep >= tot ? 'tamat' : 'bersambung'; }
    else if (data.bentuk === 'cerita' && !data.akhir) data.akhir = 'bersambung';
    if (buku && (data.bentuk || S.bentukTopik(data.ide, data.sumber)) === 'cerita') data.hookUnggul = S.belajar(buku).hookUnggul.filter(k => !deretan(data.hindari).includes(k));
    const coba = async d => { const j = await tanya(d), q = JSON.parse(JSON.stringify(dasar)); delete q.skor; if (batal && batal()) throw new Error('batal'); S.hindari = data.hindari; const konyol = data.nada === 'konyol', cerita = (data.bentuk || S.bentukTopik(data.ide, data.sumber)) === 'cerita'; Object.assign(q, { irama: 3, bentuk: cerita ? 'cerita' : 'fakta', akhir: konyol ? '' : cerita ? data.akhir || 'bersambung' : '', seri: '', episode: cerita ? data.episode || 1 : 1 }, konyol ? { gayaVisual: '3d', peringatan: 'ADEGAN KARTUN • JANGAN DITIRU', gayaNarator: 'narator dokumenter serius tapi konyol, datar dan meyakinkan' } : {}); if (!S.pakaiJawaban(q, j, 'ide', pemain)) throw Object.assign(new Error('Jawaban AI tidak terbaca.'), { kode: 'bentuk' }); if (data.nada === 'seram' && !['horor', 'mistis', 'psikologis', 'misteri', 'teror'].includes(q.musik)) isi(q, 'musik', 'misteri'); q.pencerita = (cerita && S.aku(d) && [d.pencerita, j.pencerita].map(n => S.tokoh(q, rapi(n, 28))).find(Boolean) || {}).name || ''; q.sumber = S.rapiSumber(data.sumber); if (q.sumber) S.lengkapiTambahan(q); if (data.sumber) j.cekFakta = S.cekSumber(q, data.sumber).concat(deretan(j.cekFakta)); q.suka = data.ajakan !== 'tanpa'; q.sampulT = null; if (cerita && !konyol) { q.ingatan = S.rapiIngatan(Object.assign({}, j.catatanSeri, { jenis: data.jenisIde, percikan: data.percikan, tamu: data.tamu && { nama: data.tamu.nama, seri: data.tamu.seri, catatan: j.catatanSeri && j.catatanSeri.tamu } })); if (data.lanjut || (data.revisi || data.ulang) && data.seri) q.seri = data.seri || q.seri; else if (buku && !data.sebelum) q.seri = S.namaSeriBebas(buku, q.seri); } return { q, j, gagal: S.periksaNaskah(q, data).filter(x => !x.ok && x.saran) }; };
    let a = await coba(data);
    if (data.sendiri && buku) { const m = S.miripCerita(buku, a.q); if (m) try { const b = await coba(Object.assign({}, data, { catatan: 'Ide sebelumnya terlalu mirip dengan "' + m.judul + '". Pilih masalah, benda, dan tempat yang benar-benar lain.' })); if (!S.miripCerita(buku, b.q)) a = b; } catch (e) { if (e.message === 'batal') throw e; } }
    const pesan = data.ulang && data.catatan ? 'Permintaan penulis: ' + data.catatan + ' ' : ''; const berat = a.gagal.filter(x => ['panjang', 'langsung', 'pendek', 'ajakan', 'tokohSeri', 'tamu', 'porsiNarator'].includes(x.kunci)), lama = S.lamaNaskah(a.q), r = S.PANJANG[data.panjang] || S.PANJANG.d50;
    if (berat.length && (berat.some(x => x.kunci !== 'panjang') || lama < r[3] * .65 || lama > r[4] * 1.4)) try { const b = await coba(Object.assign({}, data, { sebelum: S.tulisPolos(a.q), lanjut: false, sendiri: false, seri: a.q.seri || data.seri, pencerita: a.q.pencerita, catatan: pesan + berat.map(x => x.saran).join(' '), revisi: true })); if (b.gagal.length <= a.gagal.length) a = b; } catch (e) { if (e.message === 'batal') throw e; }
    // Dibaca ulang oleh AI pemeriksa. Yang lemah diperbaiki sekali saja, dan pemeriksaan yang gagal tidak menghentikan apa pun.
    if (nilai) try { const v = S.hasilNilai(await nilai(S.mintaNilai(a.q, data)), a.q); a.nilai = v; if (v.perlu) { const b = await coba(Object.assign({}, data, { sebelum: S.tulisPolos(a.q), lanjut: false, sendiri: false, seri: a.q.seri || data.seri, pencerita: a.q.pencerita, catatan: pesan + v.saran, revisi: true })); if (b.gagal.length <= a.gagal.length + 1) { a = b; a.nilai = Object.assign(v, { diperbaiki: true }); } } } catch (e) { if (e.message === 'batal') throw e; a.nilai = Object.assign(a.nilai || {}, { lewat: e.message }); }
    return a;
  };
  // ---------- buku cerita ----------
  // Ingatan dimotion: cerita yang sudah dibuat supaya tidak terulang, dan keadaan tiap seri supaya episodenya nyambung.
  // Isinya: { cerita: [{ judul, ringkasan, seri, episode, jenis, percikan, id, waktu }], seri: { kunci: { nama, tokoh, tamu?: [{ id, seri, episode, nama, catatan, keadaan, waktu }], eps: [{ e, judul, ringkasan, terbuka, fakta, naskah, akhir, id }], waktu } } }
  const BABAK = 5, kataPenting = t => new Set((kecil(t).match(/[a-z]{4,}/g) || []).filter(x => !UMUM.has(x) && !LAZIM.has(x)));
  const LAZIM = new Set('yang tapi ternyata semua satu lalu saat sebelum sesudah karena oleh para seorang tetapi padahal selalu sejak hingga tidak bukan membuat tetangga anak rumah'.split(' '));
  const angkaTayang = v => v === null || v === undefined || v === '' || !(+v >= 0) || !isFinite(+v) ? null : Math.min(1e11, Math.floor(+v));
  const catatanTamu = a => (Array.isArray(a) ? a : []).map(x => rapi(x, 160)).filter(Boolean).slice(0, 3);
  const rapiTamu = x => { const nama = rapi(x && x.nama, 28), seri = kecil(rapi(x && x.seri, 40)); return nama && seri ? { nama, seri, catatan: catatanTamu(x.catatan) } : null; };
  S.rapiIngatan = x => { if (!x || typeof x !== 'object') return null; const o = { ringkasan: rapi(x.ringkasan, 320), fakta: (Array.isArray(x.fakta) ? x.fakta : []).map(y => rapi(y, 160)).filter(Boolean).slice(0, 12), terbuka: rapi(x.terbuka, 220), jenis: punya(S.IDE, x.jenis) ? x.jenis : '', percikan: rapi(x.percikan, 220) }, tamu = rapiTamu(x.tamu); if (tamu) o.tamu = tamu; return o.tamu || o.ringkasan || o.fakta.length || o.terbuka || o.percikan ? o : null; };
  S.rapiBuku = q => { const b = { v: 1, cerita: [], seri: {} }, t = x => /^[\w:.-]{1,40}$/.test(x) ? x : ''; if (!q || typeof q !== 'object') return b;
    b.cerita = deretan(q.cerita).slice(-400).map(x => ({ judul: rapi(x.judul, 80), ringkasan: rapi(x.ringkasan, 320), seri: rapi(x.seri, 40), episode: x.episode >= 1 ? x.episode | 0 : 1, jenis: punya(S.IDE, x.jenis) ? x.jenis : '', percikan: rapi(x.percikan, 220), id: t(x.id), waktu: t(x.waktu), hook: punya(S.HOOK, x.hook) ? x.hook : '', tayang: angkaTayang(x.tayang) })).filter(x => x.judul || x.ringkasan);
    for (const s of Object.values(q.seri && typeof q.seri === 'object' ? q.seri : {}).slice(-60)) { const nama = rapi(s && s.nama, 40); if (!nama) continue; let tokoh = []; try { tokoh = S.bersih({ tokoh: deretan(s.tokoh).slice(0, 12), adegan: [] }).tokoh; } catch (e) { } const eps = deretan(s.eps).slice(-200).map(x => ({ e: x.e >= 1 ? x.e | 0 : 1, judul: rapi(x.judul, 80), ringkasan: rapi(x.ringkasan, 320), terbuka: rapi(x.terbuka, 220), fakta: (Array.isArray(x.fakta) ? x.fakta : []).map(y => rapi(y, 160)).filter(Boolean).slice(0, 12), naskah: typeof x.naskah === 'string' ? x.naskah.slice(0, 8000) : '', akhir: punya(S.AKHIR, x.akhir) ? x.akhir : '', pencerita: rapi(x.pencerita, 28), id: t(x.id) })); if (!eps.length || kecil(nama) === '__proto__') continue;
      const seri = b.seri[kecil(nama)] = { nama, tokoh, eps, waktu: t(s.waktu) }, tamu = [];
      for (const x of deretan(s.tamu)) {
        const nama = rapi(x.nama, 28), asal = rapi(x.seri, 40), catatan = catatanTamu(x.catatan);
        if (!nama || !asal || !Number.isInteger(x.episode) || x.episode < 1 || x.episode > 999 || !['usul', 'terima', 'tolak'].includes(x.keadaan) || !catatan.length && x.keadaan !== 'tolak' || x.id && (typeof x.id !== 'string' || !t(x.id))) continue;
        tamu.push({ id: x.id || '', seri: asal, episode: x.episode, nama, catatan, keadaan: x.keadaan, waktu: typeof x.waktu === 'string' ? t(x.waktu) : '' });
      }
      if (tamu.length) seri.tamu = tamu.slice(-40);
    }
    return b; };
  const ringkasSendiri = p => { const d = p.adegan.flatMap(a => a.baris).filter(x => /[a-z]/i.test(x.teks)); return d.length ? rapi(d[0].siapa + ': ' + d[0].teks + ' ... ' + d[d.length - 1].siapa + ': ' + d[d.length - 1].teks, 320) : ''; };
  // Dicatat saat naskahnya jadi, dan sekali lagi saat videonya jadi. Episode yang sama ditimpa, bukan ditambah.
  // Jenis ceritanya ditebak dari latarnya bila idenya bukan dari daftar.
  // [pola nama tempat, jenis cerita, tagar]. Yang lebih khusus lebih dulu.
  const RUMPUN = [[/\b(pos ronda|ronda|gardu)\b/i, 'tetangga', 'ceritakampung'], [/\b(kos|kosan)\b/i, 'kos', 'ceritaanakkos'], [/\bwarung\b/i, 'warung', 'ceritawarung'], [/\bpasar\b/i, 'warung', 'ceritapasar'], [/\bkantor\b/i, 'kerja', 'ceritakantor'], [/\b(kelas|sekolah)\b/i, 'sekolah', 'ceritasekolah'], [/\b(ruang (tamu|makan|keluarga)|meja makan|dapur|kamar)\b/i, 'keluarga', 'ceritakeluarga'], [/\b(kampung|gang|komplek|teras|depan rumah|jendela)\b/i, 'tetangga', 'ceritatetangga']], rumpun = a => RUMPUN.find(x => x[0].test(a.latar || ''));
  S.jenisDariLatar = p => { const n = {}; for (const a of p.adegan) { const k = (rumpun(a) || [])[1]; if (k) n[k] = (n[k] || 0) + a.baris.length; } return Object.keys(n).sort((x, y) => n[y] - n[x])[0] || ''; };
  const episodeTamu = (x, y) => x.episode === y.episode && samaNama(x.seri, y.seri) && samaNama(x.nama, y.nama);
  S.usulTamu = b => Object.entries(b.seri).flatMap(([asal, s]) => (s.tamu || []).filter(x => x.keadaan === 'usul').map(x => ({ ...x, asal, namaSeri: s.nama })));
  S.putusTamu = (b, d) => {
    const s = punya(b.seri, d.asal) && b.seri[d.asal], x = s && (s.tamu || []).find(y => d.id ? y.id === d.id : !y.id && episodeTamu(y, d)); if (!x) return false;
    const a = catatanTamu(d.catatan); if (d.terima && a.length) { x.catatan = a; x.keadaan = 'terima'; } else x.keadaan = 'tolak'; return true;
  };
  const diterima = (s, nama) => (s.tamu || []).filter(x => x.keadaan === 'terima' && (!nama || samaNama(x.nama, nama))).slice(-4).map(x => 'Di seri "' + x.seri + '" episode ' + x.episode + ', ' + x.nama + ': ' + x.catatan.join(' '));
  S.dataTamu = (b, asal, nama, tuan) => {
    const s = punya(b.seri, asal) && b.seri[asal], h = punya(b.seri, tuan) && b.seri[tuan];
    if (!s || asal === tuan || typeof nama !== 'string' || h && h.tokoh.some(c => samaNama(c.name, nama))) return null;
    const c = s.tokoh.find(c => samaNama(c.name, nama)); if (!c) return null;
    const u = s.eps[s.eps.length - 1], f = s.eps.slice().reverse().find(x => x.fakta.length);
    return { nama: c.name, seri: asal, namaSeri: s.nama, fakta: f ? f.fakta : [], ringkasan: s.eps.slice(-3).map(x => x.ringkasan), terbuka: u.akhir === 'tamat' ? '' : u.terbuka, catatan: diterima(s, nama) };
  };
  S.catatBuku = (b, p, id, waktu) => {
    if (p.bentuk !== 'cerita' || !(p.irama >= 2) || !p.adegan.some(a => a.baris.length)) return b; const m = p.ingatan || {}, nama = rapi(p.seri, 40), k = kecil(nama), e = p.episode || 1, w = waktu || new Date().toISOString(), i = b.cerita.findIndex(x => id && x.id === id || (k ? kecil(x.seri) === k && x.episode === e : !x.seri && kecil(x.judul) === kecil(p.judul)));
    const x = { judul: rapi(p.judul, 80), ringkasan: m.ringkasan || ringkasSendiri(p), seri: nama, episode: e, jenis: m.jenis || S.jenisDariLatar(p), percikan: m.percikan || '', id: id || '', waktu: w, hook: punya(S.HOOK, S.hookNya(p).jenis) ? S.hookNya(p).jenis : '', tayang: i >= 0 ? b.cerita[i].tayang : null }; if (i >= 0) b.cerita[i] = x; else b.cerita.push(x); b.cerita = b.cerita.slice(-400);
    if (k) { const s = b.seri[k] = b.seri[k] || { nama, tokoh: [], eps: [], waktu: w }; s.waktu = w; s.eps = s.eps.filter(y => y.e !== e && !(id && y.id === id)); s.eps.push({ e, judul: x.judul, ringkasan: x.ringkasan, terbuka: m.terbuka || '', fakta: (m.fakta || []).slice(), naskah: S.tulisPolos(p).slice(0, 8000), akhir: p.akhir || '', pencerita: p.pencerita || '', id: id || '' }); s.eps.sort((y, z) => y.e - z.e); s.eps.forEach((y, n) => { if (n < s.eps.length - 2) y.naskah = ''; });
      const t = rapiTamu(m.tamu), asal = t && t.seri !== k && punya(b.seri, t.seri) && b.seri[t.seri];
      if (asal && t.catatan.length && p.adegan.some(a => S.hadir(a).some(n => samaNama(n, t.nama)))) {
        const usul = { id: id || '', seri: nama, episode: e, nama: t.nama, catatan: t.catatan, keadaan: 'usul', waktu: w }, daftar = asal.tamu || [], lama = daftar.find(y => id && y.id === id || episodeTamu(y, usul));
        if (!lama) asal.tamu = daftar.concat(usul).slice(-40);
        else { lama.id = id || ''; if (lama.keadaan === 'usul') lama.catatan = t.catatan; }
      }
      for (const c of p.tokoh) { if (t && samaNama(t.nama, c.name) || !p.adegan.some(a => S.hadir(a).some(n => kecil(n) === kecil(c.name)))) continue; const n = s.tokoh.findIndex(y => kecil(y.name) === kecil(c.name)), c2 = S.salinPemain(c); if (n >= 0) s.tokoh[n] = c2; else s.tokoh.push(c2); } s.tokoh = s.tokoh.slice(0, 12); }
    return b; };
  S.cabutBuku = (b, id) => { if (!id) return b; b.cerita = b.cerita.filter(x => x.id !== id); for (const k in b.seri) { const s = b.seri[k]; s.eps = s.eps.filter(x => x.id !== id); if (s.tamu) { s.tamu = s.tamu.filter(x => x.id !== id); if (!s.tamu.length) delete s.tamu; } if (!s.eps.length) delete b.seri[k]; } return b; };
  S.seriBuku = b => Object.entries(b.seri).map(([kunci, s]) => { const u = s.eps[s.eps.length - 1]; return { kunci, nama: s.nama, episode: u.e, judul: u.judul, terbuka: u.terbuka, selesai: u.akhir === 'tamat', tokoh: s.tokoh.map(c => c.name), waktu: s.waktu }; }).sort((x, y) => x.waktu < y.waktu ? 1 : -1);
  S.namaSeriBebas = (b, nama) => { let n = nama, i = 1; while (n && b.seri[kecil(n)]) n = nama.slice(0, 36) + ' ' + ++i; return n; };
  S.miripCerita = (b, p) => { const nama = kataPenting(p.tokoh.map(c => c.name).join(' ')), S1 = t => new Set([...kataPenting(t)].filter(x => !nama.has(x))), a = S1(p.judul + ' ' + (p.ingatan && p.ingatan.ringkasan || ringkasSendiri(p))); if (a.size < 4) return null; let baik = null, n = 0; for (const x of b.cerita) { const c = S1(x.judul + ' ' + x.ringkasan), sama = [...a].filter(y => c.has(y)).length, v = sama / Math.max(4, Math.min(a.size, c.size)); if (sama >= 4 && v > n) { n = v; baik = x; } } return n >= .5 ? baik : null; };
  // Ide dicari sendiri: jenis yang paling jarang dipakai belakangan, dengan percikan yang belum pernah dipakai.
  S.dataSendiri = (b, acak, nada) => {
    const bel = S.belajar(b), pernah = b.cerita.slice(-60).filter(x => x.episode === 1 || !x.seri).map(x => '- ' + x.judul + (x.ringkasan ? ': ' + x.ringkasan.slice(0, 160) : '')), namaTerpakai = [...new Set(Object.values(b.seri).flatMap(s => s.tokoh.map(c => c.name)))].slice(-40), disukai = bel.terbaik.map(x => x.judul + (x.ringkasan ? ': ' + x.ringkasan.slice(0, 160) : ''));
    if (nada === 'konyol') return { sendiri: true, jenisIde: 'konyol', condong: false, disukai, percikan: '', ide: 'Karang sendiri satu parodi kartun 3D absurd bernada peringatan serius ("Jangan pernah ..."). Pilih kebiasaan sehari-hari sepele yang berubah menjadi kekacauan logika satu kampung sampai twist "Sampai hari ini, ...". Tentukan sendiri tokoh, kejadian, dan kekonyolannya.', pernah, namaTerpakai };
    if (nada && S.GENRE_CERITA[nada]) return { sendiri: true, jenisIde: nada, condong: false, disukai, percikan: '', ide: 'Karang sendiri satu cerita baru bergenre ' + S.NADA_CERITA[nada].toLowerCase() + '. Tentukan sendiri tokoh, latar, kejadian, dan konfliknya yang paling kuat dan segar untuk genre ini.', pernah, namaTerpakai };
    const r = acak || Math.random, ambil = a => a[Math.floor(r() * a.length)], akhir = b.cerita.slice(-21), dua = b.cerita.length > 1 && akhir[akhir.length - 1].jenis === akhir[akhir.length - 2].jenis ? akhir[akhir.length - 1].jenis : '', J = Object.keys(S.IDE).filter(k => k !== dua), pakai = k => akhir.filter(x => x.jenis === k).length, min = Math.min(...J.map(pakai)), enam = b.cerita.slice(-6), layak = bel.jenisUnggul.filter(k => enam.filter(x => x.jenis === k).length < 3 && !(enam.length && enam[enam.length - 1].jenis === k)), condong = layak.length && r() < S.BELAJAR.condong, jenis = condong ? ambil(layak) : ambil(J.filter(k => pakai(k) === min)), sudah = new Set(b.cerita.map(x => x.percikan)), sisa = S.IDE[jenis][1].filter(x => !sudah.has(x)); let percikan = ''; if (sisa.length && r() < .6) percikan = ambil(sisa); else for (let i = 0; i < 20 && (!percikan || sudah.has(percikan)); i++) percikan = ambil(S.BAHAN.hubungan) + ', ' + ambil(S.BAHAN.benda) + ', dan seseorang yang ' + ambil(S.BAHAN.rahasia);
    return { sendiri: true, jenisIde: jenis, condong: !!condong, disukai, percikan, ide: 'Karang sendiri satu cerita baru.\nDunianya: ' + S.IDE[jenis][0].toLowerCase() + '.\nPercikannya: ' + percikan + '.', pernah, namaTerpakai };
  };
  S.dataLanjut = (b, kunci) => { const s = b.seri[kunci]; if (!s) return null; const u = s.eps[s.eps.length - 1], e = u.e + 1, f = s.eps.slice().reverse().find(x => x.fakta.length); return { lanjut: true, seri: s.nama, episode: e, sebelum: u.naskah, pencerita: u.pencerita || '', ide: 'Lanjutkan seri "' + s.nama + '" ke episode ' + e + '.', namaTokoh: s.tokoh.map(c => c.name), ingatan: { ringkasan: s.eps.slice(-12).map(x => 'Episode ' + x.e + ' (' + x.judul + '): ' + x.ringkasan).concat(diterima(s)), fakta: f ? f.fakta : [], terbuka: u.terbuka, puncak: e % BABAK === 0 } }; };
  // ---------- belajar dari jumlah tayangan ----------
  // Angkanya diisi tangan. Pertumbuhan akun dikurangkan dulu, supaya video baru tidak selalu terlihat lebih bagus,
  // dan satu video yang meledak tidak menentukan semuanya.
  S.BELAJAR = { mulai: 6, cukup: 15, condong: .5 };
  S.kunciCerita = x => x.id || x.waktu;
  // "12.345", "1,2 rb", "3,4 jt", "1.2K", dan "2M" seperti yang tertulis di Instagram
  S.bacaTayang = teks => { const t = String(teks === null || teks === undefined ? '' : teks).trim().toLowerCase().replace(/\s*(tayangan|views?|kali|x)$/, ''); if (!t) return null; const m = /^(\d[\d.,]*)\s*(rb|ribu|k|jt|juta|m)?$/.exec(t); if (!m) return NaN; const kali = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e6 }[m[2]]; if (kali) { const x = m[1].replace(',', '.'); return /^\d+(\.\d+)?$/.test(x) ? Math.round(+x * kali) : NaN; } return /^\d+$|^\d{1,3}([.,]\d{3})+$/.test(m[1]) ? +m[1].replace(/[.,]/g, '') : NaN; };
  S.isiTayang = (b, kunci, n) => { const x = b.cerita.find(y => kunci && S.kunciCerita(y) === kunci); if (!x) return false; x.tayang = angkaTayang(n); return true; };
  const tengah = d => { const s = d.slice().sort((x, y) => x - y), n = s.length; return n ? n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 : 0; };
  S.belajar = b => {
    const d = b.cerita.filter(x => x.tayang !== null && x.tayang !== undefined).slice(-60), n = d.length, L = d.map(x => Math.log(x.tayang + 30)), B = S.BELAJAR;
    // Kemiringan tumbuhnya akun: nilai tengah dari semua pasangan video, baru dihitung bila videonya cukup banyak.
    const lereng = []; if (n >= 10) for (let i = 0; i < n; i++) for (let j = i + 3; j < n; j++) lereng.push((L[j] - L[i]) / (j - i)); const m = tengah(lereng), R = L.map((v, i) => v - m * i), T = tengah(R), beda = R.map(v => S.clamp(v - T, -1.5, 1.5));
    const kumpul = f => { const h = {}; d.forEach((x, i) => { const k = x[f]; if (!k) return; const o = h[k] = h[k] || { k, n: 0, jml: 0, t: [] }; o.n++; o.jml += beda[i]; o.t.push(x.tayang); }); return Object.values(h).map(o => ({ k: o.k, n: o.n, nilai: o.jml / (o.n + 3), tengah: Math.round(tengah(o.t)) })).sort((x, y) => y.nilai - x.nilai || y.n - x.n); };
    const tahap = n < B.mulai ? 'kurang' : n < B.cukup ? 'awal' : 'cukup', jenis = kumpul('jenis'), hook = kumpul('hook'), pilih = a => tahap === 'kurang' ? [] : a.filter(x => x.n >= 2 && x.nilai > .1).slice(0, 2).map(x => x.k);
    return { n, butuh: Math.max(0, B.mulai - n), tahap, jenis, hook, jenisUnggul: pilih(jenis), hookUnggul: pilih(hook), terbaik: tahap === 'kurang' ? [] : d.map((x, i) => ({ x, v: beda[i] })).filter(y => y.v > .25).sort((x, y) => y.v - x.v).slice(0, 2).map(y => y.x) };
  };

  // Dua jenis pembuka di satu seri: banyak videonya dan tayangan tengahnya. Pemenang hanya bila keduanya sudah minimal dua video.
  S.bandingPembuka = (b, seri) => {
    const h = {}; for (const x of b.cerita) if (x.seri === seri && x.hook && x.tayang !== null && x.tayang !== undefined) (h[x.hook] = h[x.hook] || []).push(x.tayang);
    const daftar = Object.entries(h).map(([k, t]) => ({ k, n: t.length, tengah: tengah(t) })).sort((a, b2) => b2.tengah - a.tengah || b2.n - a.n), dua = daftar.filter(x => x.n >= 2);
    return { seri, daftar, pemenang: dua.length >= 2 && dua[0].tengah > dua[1].tengah ? dua[0].k : '' };
  };

  S.pakaiLihat = (p, j, id, maks) => { let n = 0; const D = { emosi: S.EMOSI, pose: S.POSE, benda: S.BENDA, kamera: S.KAMERA, suasana: S.SUASANA }, sudah = new Set(); for (const u of deretan(j && j.ubah)) { if (n >= (maks || 4)) break; const x = id[(u.gambar | 0) - 1], a = p.adegan.find(y => y.baris.some(b => b.id === x)); if (!a) continue; const o = a.baris.find(b => b.id === x); if (u.bidang === 'sorot') { if (u.nilai !== '' || !o.sorot || ['t', 'p'].includes((o.asal || {}).sorot) || sudah.has(x + 'sorot')) continue; sudah.add(x + 'sorot'); o.sorot = null; n++; continue; } if (u.bidang === 'sisip') { if ((u.nilai !== '' && u.nilai !== 'tanpa') || o.sisip === 'tanpa' || ['t', 'p'].includes((o.asal || {}).sisip) || sudah.has(x + 'sisip')) continue; sudah.add(x + 'sisip'); isi(o, 'sisip', 'tanpa'); n++; continue; } if (!punya(D, u.bidang)) continue; const bolehNarator = u.bidang === 'suasana'; const v = u.bidang === 'suasana' ? (u.nilai === '' ? 'normal' : kenal(S.SUASANA, u.nilai)) : u.bidang === 'benda' && (u.nilai === '' || u.nilai === 'tanpa') ? 'tanpa' : u.nilai === '' && u.bidang === 'pose' ? '' : kenal(D[u.bidang], u.nilai); if (!v && u.nilai !== '' || o[u.bidang] === v || ['t', 'p'].includes((o.asal || {})[u.bidang]) || (!bolehNarator && o.siapa === 'Narator') || sudah.has(x + u.bidang)) continue; sudah.add(x + u.bidang); isi(o, u.bidang, v); if (v && u.bidang === 'pose') isi(o, 'benda', ''); n++; } return n; };
  // Menulis ulang satu video yang sudah jadi: episodenya tetap, dan tidak bertentangan dengan episode sebelum dan sesudahnya.
  S.dataUlang = (b, p, catatan) => { const s = b.seri[kecil(p.seri)], e = p.episode || 1, eps = s ? s.eps : [], lalu = eps.filter(x => x.e < e), nanti = eps.filter(x => x.e > e), f = lalu.slice().reverse().find(x => x.fakta.length), t = p.ingatan && p.ingatan.tamu, tamu = t && S.dataTamu(b, t.seri, t.nama, kecil(p.seri)); return { ...(tamu ? { tamu } : {}), ulang: true, revisi: !!catatan, catatan: catatan || '', sebelum: S.tulisPolos(p).slice(0, 8000), seri: p.seri || '', pencerita: p.pencerita || '', episode: e, bentuk: p.bentuk || 'cerita', akhir: p.akhir || '', ide: p.ingatan && p.ingatan.ringkasan || p.judul, jenisIde: p.ingatan && p.ingatan.jenis || '', percikan: p.ingatan && p.ingatan.percikan || '', namaTokoh: lalu.length ? p.tokoh.filter(c => !t || !samaNama(c.name, t.nama)).map(c => c.name) : [],
    ingatan: lalu.length || nanti.length ? { ringkasan: lalu.slice(-10).map(x => 'Episode ' + x.e + ' (' + x.judul + '): ' + x.ringkasan).concat(nanti.slice(0, 2).map(x => 'Sesudahnya, episode ' + x.e + ' (' + x.judul + ') yang sudah dibuat: ' + x.ringkasan)), fakta: f ? f.fakta : [], terbuka: lalu.length ? lalu[lalu.length - 1].terbuka : '' } : undefined }; };
  // Pembuka yang benar-benar dipakai: bila kalimat pertamanya diubah tangan, jenisnya tidak lagi diaku.
  S.hookNya = p => { const b = p.adegan.length ? p.adegan[0].baris[0] : null, t = b ? b.teks : '', h = p.hook; return h && h.kalimat.split(' / ')[0] === t ? h : { jenis: '', kalimat: t, kata: h && h.kata || '' }; };
  // ---------- caption ----------
  const UMUM = new Set('yang dan di ke dari ini itu aku kamu saya dia kita ada tidak nggak gak bisa sudah udah belum mau juga lagi kok sih dong ya loh lho kan banget jadi kalau kalo untuk dengan pada dalam akan apa siapa kenapa gimana mana buat sama cuma masih harus lebih baru hari orang pak bu mas mbak dek bang kak'.split(' '));
  // Tanpa AI: kutipan paling tajam, tanya di pihak siapa, lalu episodenya.
  const captionCerita = (p, b) => { const d = b.filter(x => x.siapa !== 'Narator'), q = d.find(x => x.emosi === 'marah') || d.find(x => x.emosi === 'sinis') || d[0], n = q ? [q.siapa].concat(d.map(x => x.siapa).filter(x => x !== q.siapa).filter((x, i, a) => a.indexOf(x) === i)) : [], lawan = q && (d[d.indexOf(q) + 1] || {}).siapa; return [q ? '"' + q.teks + '"' : p.judul, n.length > 1 ? 'Kamu di pihak ' + n[0] + ' atau ' + (lawan && lawan !== n[0] ? lawan : n[1]) + '?' : 'Menurutmu gimana?', p.seri ? p.seri + (p.akhir === 'bersambung' || p.episode > 1 ? ', episode ' + (p.episode || 1) + (p.akhir === 'tamat' ? ' [TAMAT]' : '') : '') + ': ' + p.judul + '.' : ''].filter(Boolean).join('\n'); };
  S.captionSendiri = p => { const b = p.adegan.flatMap(a => a.baris).filter(x => /[a-z]/i.test(x.teks)), h = {}; for (const w of kecil(p.judul + ' ' + b.map(x => x.teks).join(' ')).match(/[a-z]{4,}/g) || []) if (!UMUM.has(w)) h[w] = (h[w] || 0) + 1; return { caption: p.bentuk === 'cerita' ? captionCerita(p, b) : p.judul + '.\n' + (b[0] ? '"' + b[0].teks + '"' : '') + '\nMenurutmu gimana?', tagar: S.rapiTagar(p.bentuk === 'cerita' ? [p.seri || '', ...p.adegan.map(a => (rumpun(a) || [])[2]).filter(Boolean).slice(0, 2), 'ceritapendek', 'dramaanimasi'] : Object.keys(h).sort((x, y) => h[y] - h[x]).slice(0, 4).concat('animasi')) }; };
  S.teksCaption = p => { const k = p.keterangan && p.keterangan.caption ? p.keterangan : S.captionSendiri(p), tamatSeri = p.bentuk === 'cerita' && p.seri && p.akhir === 'tamat' && (p.episode || 1) > 1 && !/\[?tamat\]?/i.test(k.caption); return [(tamatSeri ? '[TAMAT] Eps ' + p.episode + '. ' + p.seri + '\n' : '') + k.caption, p.sumber ? 'Sumber: ' + S.namaSumber(p.sumber) : '', k.tagar.map(x => '#' + x).join(' ')].filter(Boolean).join('\n\n'); };
  S.cekFakta = j => (Array.isArray(j && j.cekFakta) ? j.cekFakta : []).map(x => rapi(x, 160)).filter(Boolean).slice(0, 8);
  // Data yang dikirim ke AI: hanya dialog, judul adegan, dan pilihan yang sudah ditentukan tangan.
  S.dataAtur = p => { const tangan = b => { const o = { siapa: b.siapa, teks: b.teks }; for (const k of ['emosi', 'pose', 'benda']) if (b[k] && !S.bebas(b, k)) o[k] = b[k]; return o; }; let n = 0; return { mode: 'naskah', bentuk: p.bentuk || 'cerita', akhir: p.akhir || 'tamat', adegan: p.adegan.map(a => ({ tulis: a.tulis || (S.bebas(a, 'latar') || !a.latar ? '' : a.latar + ', ' + S.WAKTU[a.waktu][0]), arah: a.arah || '', tetap: !!a.tetap, baris: a.baris.filter(() => n++ < 120).map(tangan) })).filter(a => a.baris.length), tetap: tetap(p.tokoh) }; };
  const tetap = t => t.filter(c => !S.bebas(c, 'rambut') && !S.bebas(c, 'baju')).map(c => ({ name: c.name, jenis: c.jenis, usia: c.usia })); S.tokohTetap = tetap;
  S.pakaiJawaban = (p, j, mode, pemain) => {
    const n = S.pasangAtur(p, j, mode); if (!n) return 0; if (mode === 'ide') p.tokoh = []; S.lengkapiTokoh(p, pemain); S.pasangTokoh(p, j);
    if (mode === 'ide') { p.asal = {}; p.sumber = null; for (const a of p.adegan) if (!a.baris.some(b => b.emosi)) { S.tebakIsi(p); break; } }
    const jd = rapi(j.judul, 80), m = kenal(S.MUSIK, j.musik); if (jd && (S.bebas(p, 'judul') || mode === 'ide')) isi(p, 'judul', jd); if (m && S.bebas(p, 'musik', 'hangat')) isi(p, 'musik', m);
    const jl = rapi(j.judulLayar, 40); if (mode === 'ide' || S.bebas(p, 'judulLayar')) isi(p, 'judulLayar', mode === 'ide' && p.bentuk !== 'cerita' ? jl : ''); if (mode === 'ide' && p.bentuk === 'cerita') p.seri = rapi(j.seri, 40) || jl || p.seri || ''; const kt = S.rapiKeterangan(j); if (kt && kt.caption) p.keterangan = kt; if (mode === 'ide') p.periksaAi = j.periksa && typeof j.periksa === 'object' ? { janjiDibayar: j.periksa.janjiDibayar !== false, akhirMenyambung: j.periksa.akhirMenyambung !== false } : null; S.lengkapiTambahan(p); return n;
  };

  // ---------- proyek dari berkas atau simpanan ----------
  const asalnya = (a, k) => Object.fromEntries(k.filter(x => a && ['t', 'p', 'o'].includes(a[x])).map(x => [x, a[x]]));
  // Tokoh dari versi sebelum ada pengaturan otomatis: yang masih sama persis dengan rupa bawaan tokoh lain boleh diatur ulang, sisanya dianggap pilihan tangan.
  const idEleven = x => /^[A-Za-z0-9]{10,40}$/.test(x) ? x : '';
  const dariLama = (c, baru) => {
    const kunci = S.RUPA.concat('jenis', 'usia', 'peran', 'teks', 'suaraEleven'), id = idEleven(c.suaraEleven); if (id) { baru.suaraEleven = id; baru.namaEleven = rapi(c.namaEleven, 60); } baru.asal = asalnya(c.asal, kunci); if (c.asal) return baru;
    const sama = d => S.RUPA.filter(k => d[k] !== undefined && JSON.stringify(d[k]) === JSON.stringify(baru[k])), d = S.TOKOH_AWAL.slice().sort((x, y) => sama(y).length - sama(x).length)[0], k = sama(d);
    if (k.length >= 7 && d.name.toLowerCase() !== baru.name.toLowerCase()) for (const x of k) baru.asal[x] = 'o'; else baru.pilihan = k.length < 12; return baru;
  };
  const rapiBaris = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f<>]+/g, ' ').replace(/ +/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n) : '';
  const TIKTOK = /^(fyp|foryou|xyzbca|tiktok|viraltiktok|masukberanda|beranda|fy$|4u)/; // tagar yang hanya berguna di TikTok
  S.rapiTagar = t => [...new Set((Array.isArray(t) ? t : String(t || '').split(/[\s,]+/)).map(x => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 30)).filter(x => x && !TIKTOK.test(x)))].slice(0, 5); // Instagram membatasi 5 tagar
  S.rapiKeterangan = k => k && typeof k === 'object' ? { caption: rapiBaris(typeof k.caption === 'string' ? k.caption.replace(/ *[—–] */g, ', ') : '', 1500), tagar: S.rapiTagar(k.tagar) } : null;
  S.rapiSumber = x => { if (!x || typeof x !== 'object') return null; const url = /^https?:\/\/[^\s"'<>]+$/.test(x.url) ? x.url.slice(0, 500) : '', o = { judul: rapi(x.judul, 200), media: rapi(x.media, 60), tanggal: rapi(x.tanggal, 40), url }; const lain = (Array.isArray(x.lain) ? x.lain : []).slice(0, 3).map(y => S.rapiSumber(Object.assign({}, y, { lain: [] }))).filter(Boolean); if (lain.length) o.lain = lain; return o.judul ? o : null; };
  S.namaSumber = x => [x].concat(x.lain || []).map(y => [y.media, y.tanggal].filter(Boolean).join(', ')).filter(Boolean).join('; ');
  const tambahan = q => ({ hook: q.hook && typeof q.hook === 'object' ? { jenis: punya(S.HOOK, q.hook.jenis) ? q.hook.jenis : '', kalimat: rapi(q.hook.kalimat, 200), kata: rapi(q.hook.kata, 30) } : null, judulLayar: rapi(q.judulLayar, 60), suka: !!q.suka, keterangan: S.rapiKeterangan(q.keterangan), sumber: S.rapiSumber(q.sumber), sampulT: typeof q.sampulT === 'number' && q.sampulT >= 0 ? Math.min(q.sampulT, 900) : null,
    irama: q.irama === 3 ? 3 : q.irama === 2 ? 2 : 0, bentuk: punya(S.BENTUK, q.bentuk) ? q.bentuk : '', seri: rapi(q.seri, 40), pencerita: rapi(q.pencerita, 28), episode: q.episode >= 1 ? Math.min(999, q.episode | 0) : 1, akhir: punya(S.AKHIR, q.akhir) ? q.akhir : '', ingatan: S.rapiIngatan(q.ingatan) }); // proyek lama tanpa irama tampil persis seperti dulu
  S.skorSah = (skor, n) => Array.isArray(skor) && skor.length === n && skor.every(s =>
    Number.isInteger(s?.tegang) && s.tegang >= 0 && s.tegang <= 3 && ['', 'langkah', 'derit', 'petir', 'detak', 'kejut'].includes(s.efek));
  S.bersih = q => { // proyek dari berkas atau simpanan: hanya bidang dan nilai yang dikenal
    if (!q || !Array.isArray(q.adegan) || !Array.isArray(q.tokoh)) throw new Error('Berkas ini bukan proyek dimotion.');
    const ada = (d, v, b) => Object.prototype.hasOwnProperty.call(d, v) ? v : b, warna = (v, b) => /^#[0-9a-f]{6}$/i.test(v) ? v : b, angka = (v, a, b, c) => isFinite(v) && v !== null ? S.clamp(+v, a, b) : c;
    const baru = S.proyekBaru(' '), awal = S.TOKOH_AWAL[0];
    if (typeof q.dinamis === 'boolean') baru.dinamis = q.dinamis;
    if (typeof q.lagu === 'string' && /^[0-9a-f]{64}$/.test(q.lagu)) {
      baru.lagu = q.lagu;
      if (S.skorSah(q.skor, Math.min(q.adegan.length, 60))) baru.skor = q.skor.map(({ tegang, efek }) => ({ tegang, efek }));
    }
    Object.assign(baru, tambahan(q), { gayaVisual: q.gayaVisual === '3d' ? '3d' : '2d', peringatan: rapi(q.peringatan, 60), asal: asalnya(q.asal, ['judul', 'musik', 'judulLayar']), judul: String(q.judul || 'Tanpa judul').slice(0, 80), akun: String(q.akun || '').slice(0, 40), musik: ada(S.MUSIK, q.musik, 'hangat'), volMusik: angka(q.volMusik, 0, 1, .5), volEfek: angka(q.volEfek, 0, 1, .5), tempo: angka(q.tempo, .6, 1.6, 1), nadaNarator: angka(q.nadaNarator, .5, 2.2, 1.12), suaraNarator: q.suaraNarator === 'diam' ? 'diam' : 'mainan', suaraNaratorApi: ada(S.SUARA_API, q.suaraNaratorApi, 'Charon'), gayaNarator: String(q.gayaNarator || '').slice(0, 120), modelSuara: ada(S.MODEL_SUARA, q.modelSuara, 'gemini-3.8-flash-tts'), caraSuara: ada(S.CARA_SUARA, q.caraSuara, 'hemat') });
    if (ada(S.LAYANAN_SUARA, q.layananSuara, '')) baru.layananSuara = q.layananSuara; if (ada(S.MODEL_ELEVEN, q.modelEleven, '')) baru.modelEleven = q.modelEleven; if (idEleven(q.suaraNaratorEleven)) { baru.suaraNaratorEleven = q.suaraNaratorEleven; baru.namaNaratorEleven = rapi(q.namaNaratorEleven, 60); }
    baru.tokoh = q.tokoh.slice(0, 40).map((c, i) => dariLama(c, { name: String(c.name || 'Tokoh ' + (i + 1)).slice(0, 28), kepala: ada(S.KEPALA, c.kepala, 'bulat'), kulit: warna(c.kulit, awal.kulit), rambut: ada(S.RAMBUT, c.rambut, 'pendek'), warnaRambut: warna(c.warnaRambut, awal.warnaRambut), baju: ada(S.BAJU, c.baju, 'kaos'), warna: warna(c.warna, awal.warna), warna2: warna(c.warna2, awal.warna2), bawah: ada(S.BAWAH, c.bawah, 'celana'), warnaBawah: warna(c.warnaBawah, awal.warnaBawah), aks: Array.isArray(c.aks) ? c.aks.filter(x => ada(S.AKSESORI, x)) : [], teks: warna(c.teks, '#ffd84d'), nada: angka(c.nada, .5, 2.2, 1), nadaRekam: angka(c.nadaRekam, .6, 1.7, 1), tinggi: angka(c.tinggi, .7, 1.15, 1), suara: c.suara === 'diam' ? 'diam' : 'mainan', suaraApi: ada(S.SUARA_API, c.suaraApi, ''), gaya: String(c.gaya || '').slice(0, 120), jenis: ada(S.JENIS, c.jenis, ''), usia: ada(S.USIA, c.usia, ''), peran: String(c.peran || '').slice(0, 40), kocok: angka(c.kocok, 0, 1e4, 0) | 0 }));
    const sudah = new Set();
    baru.adegan = q.adegan.slice(0, 60).map(a => ({ asal: asalnya(a.asal, ['latar', 'waktu', 'efek']), efek: ada(S.EFEK_ADEGAN, a.efek, ''), latar: S.latarLama(a), waktu: ada(S.WAKTU, a.waktu, 'siang'), hadir: Array.isArray(a.hadir) ? a.hadir.map(x => String(x).slice(0, 28)) : [], baris: (Array.isArray(a.baris) ? a.baris : []).slice(0, 200).map(b => { const o = S.barisBaru({ siapa: String(b.siapa || 'Narator').slice(0, 28), teks: String(b.teks || '').slice(0, 400), emosi: ada(S.EMOSI, b.emosi, ''), pose: ada(S.POSE, b.pose, ''), benda: ada(S.BENDA, b.benda, ''), kamera: ada(S.KAMERA, b.kamera, ''), gerak: ada(S.GERAK, b.gerak, ''), ke: rapi(b.ke, 28), beri: rapi(b.beri, 28), sisip: ada(S.SISIPAN, b.sisip, ''), sisipTeks: rapi(b.sisipTeks, 90), sisipKet: rapi(b.sisipKet, 60), efek: ada(S.EFEK, b.efek, ''), suasana: ada(S.SUASANA, b.suasana, ''), sorot: S.rapiSorot(b.sorot), aksi: ada(S.AKSI_3D, b.aksi, ''), prop3d: ada(S.PROP_3D, b.prop3d, ''), asal: asalnya(b.asal, BIDANG) }); if (/^[\w-]{1,40}$/.test(b.id) && !sudah.has(b.id)) o.id = b.id; sudah.add(o.id); return o; }) }));
    baru.adegan.forEach((a, i) => { const t = S.rapiTempat(q.adegan[i].tempat); if (t && t.nama === a.latar) a.tempat = t; });
    return S.lengkapiTokoh(baru);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
