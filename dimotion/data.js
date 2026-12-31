// dimotion: daftar pilihan, tokoh bawaan, dan pembaca naskah.
// Berkas ini tidak menyentuh halaman, jadi bisa dipakai di peramban maupun di Node.
(function (root) {
  const S = root.dimotion = root.dimotion || {};
  S.VERSI = '0.1.9'; S.TANGGAL_VERSI = '30 Desember 2026';

  // Pilihan saat AI menulis naskah. PANJANG: [tulisan di layar, jumlah baris, jumlah adegan, detik paling pendek, paling panjang]
  S.PANJANG = { d15: ['Sekitar 15 detik', '5 sampai 6', '1', 12, 19], d30: ['Sekitar 30 detik', '11 sampai 12', '1 atau 2', 25, 36], d50: ['40 sampai 60 detik', '18 sampai 21', '2 atau 3', 40, 60], d60: ['Sekitar 1 menit', '22 sampai 24', '2 sampai 4', 52, 70], d90: ['Sekitar 1,5 menit', '33 sampai 36', '3 sampai 5', 78, 104], d120: ['Sekitar 2 menit', '44 sampai 48', '4 sampai 6', 105, 138], d180: ['Sekitar 3 menit', '66 sampai 72', '5 sampai 8', 158, 205] };
  S.AJAKAN = { tanpa: 'Tanpa ajakan', follow: 'Ada, plus follow' };
  // Bentuk video. Cerita adalah bawaannya; fakta dipakai untuk berita, tips, dan hal yang bertumpu pada angka.
  S.BENTUK = { cerita: 'Cerita sehari-hari', fakta: 'Berita, fakta, atau tips' };
  S.AKHIR = { bersambung: 'Bersambung', tamat: 'Selesai di video ini' };
  S.bentukTopik = (ide, sumber) => sumber || /^\s*(cara|tips|trik|kenapa|mengapa|apa itu|berapa|fakta|berita|perbedaan|manfaat|\d+ (cara|tips|hal|fakta|alasan))\b|\b(berita|fakta|riset|survei|statistik|menurut data|tutorial|penjelasan|teknologi terbaru)\b/i.test(ide || '') ? 'fakta' : 'cerita';
  // Jenis pembuka: [nama, penjelasan untuk AI]. Empat yang pertama memakai nama formula di skill kele-contentwriter, sisanya khusus dialog kartun. Belum ada data tepercaya yang menunjukkan mana yang terbaik,
  // jadi jenisnya dicatat di samping tiap video untuk dibandingkan sendiri.
  S.HOOK = {
    fakta: ['Angka kejutan', 'satu angka atau fakta konkret dari ide atau sumbernya, diucapkan tokoh yang kaget'],
    hasil: ['Hasil buat penonton', 'langsung menyebut hal berguna yang didapat penonton, misalnya daftar cek atau cara'],
    tanya: ['Pertanyaan tajam', 'satu pertanyaan spesifik yang menyangkut penonton atau tokohnya, bukan pertanyaan umum'],
    bongkar: ['Terbongkar', 'satu tokoh membongkar hal yang disembunyikan atau belum banyak diketahui'],
    sindiran: ['Sindiran pedas', 'satu tokoh menyindir orang yang sedang ada di situ, pura-pura bukan dia yang dimaksud'],
    intip: ['Terlihat dari jauh', 'satu tokoh melihat atau mendengar sepotong kejadian orang lain, lalu menyimpulkan sendiri'],
    ribut: ['Langsung ribut', 'dibuka di tengah perselisihan, alasannya belum diketahui'],
    pengakuan: ['Pengakuan aneh', 'tokoh mengakui hal yang tidak biasa dengan santai'],
    akibat: ['Akibatnya dulu', 'dibuka dengan akibat terakhir, lalu ceritanya menjelaskan kenapa'],
    kejadian: ['Kejadian janggal', 'sesuatu yang terlihat salah atau aneh di layar sejak gambar pertama'],
    salahpaham: ['Salah paham', 'penonton tahu lebih banyak daripada tokohnya'],
    taruhan: ['Taruhan', 'dua tokoh berbeda keyakinan dan salah satunya pasti salah']
  };
  S.HOOK_BENTUK = { cerita: ['kejadian', 'intip', 'sindiran', 'ribut', 'pengakuan', 'salahpaham', 'bongkar', 'akibat', 'taruhan'], fakta: ['fakta', 'hasil', 'tanya', 'bongkar', 'akibat', 'kejadian', 'taruhan', 'pengakuan', 'ribut', 'salahpaham'] };
  S.NADA_CERITA = { drama: 'Drama', lucu: 'Lucu', konyol: 'Konyol (Parodi 3D)', kejutan: 'Penuh kejutan', haru: 'Mengharukan', edukasi: 'Edukasi', sindiran: 'Sindiran halus', seram: 'Seram', motivasi: 'Motivasi', promosi: 'Promosi' };
  S.GAYA_VISUAL = { '2d': 'Kartun 2D', '3d': 'Kartun 3D Konyol' };
  S.AKSI_3D = { '': 'Otomatis', berdiri: 'Berdiri bengong', pristel: 'Tidur pristel (nungging)', melayang: 'Mulai melayang', plafon: 'Menempel di plafon', panik: 'Warga panik', tegur: 'Menegur ke atas', mikir: 'Mikir serius', berhasil: 'Berhasil (kilau)', terikat: 'Diikat melayang' };
  S.PROP_3D = { '': 'Tanpa efek khusus', jam12: 'Zoom jam pukul 12', tanya: 'Tanda tanya (?)', resign: 'Surat resign melayang', kulkas: 'Kulkas melayang', gerobak: 'Gerobak bubur melayang', gelembung: 'Suara terbang ke atas', bulan7: '7 fase bulan', cincin: 'Ledakan titik cahaya', jemuran: 'Tiang jemuran + tali' };

  // Ide cerita buatan sendiri, dipakai di tab Ide dan sebagai usulan di tab Mulai.
  S.IDE = {
    tetangga: ['Tetangga', ['Ibu kompleks yakin tetangga barunya kabur dari utang, padahal tiap malam ia menjahit', 'Sandal di depan musala selalu tertukar, dan semua menuduh orang yang sama', 'Pagar baru tetangga dituduh memakan jalan, lalu surat tanah lama ditemukan', 'Jemuran satu gang hilang satu per satu setiap hari Selasa', 'Bapak yang selalu menolak kerja bakti ternyata membersihkan selokan sendirian tengah malam', 'Grup RT heboh karena foto mobil yang parkir di depan rumah janda', 'Undangan hajatan sampai ke semua rumah kecuali satu', 'Ayam tetangga masuk dapur, dan besoknya ada opor di meja']],
    keluarga: ['Keluarga', ['Ibu menemukan struk toko perhiasan di saku kemeja ayah', 'Anak bungsu pulang membawa uang banyak dan tidak mau bilang dari mana', 'Mertua datang mendadak saat rumah berantakan dan nasi gosong', 'Kakak yang selalu dibanggakan ternyata sudah lama tidak kerja', 'Nenek menyimpan satu piring kosong di meja makan setiap malam', 'Dua saudara berebut lemari tua, lalu menemukan surat di lacinya', 'Ayah pulang tanpa cincin kawin dan mengaku ketinggalan di kantor', 'Anak yang malu dijemput ayahnya naik motor tua']],
    sekolah: ['Sekolah', ['Uang kas kelas hilang tepat saat bendahara izin ke toilet', 'Anak yang selalu dapat nilai seratus ketahuan menulis dua lembar jawaban', 'Bekal yang sama muncul di laci murid baru setiap pagi', 'Orang tua murid ribut soal kursi depan, anaknya malah bertukar diam-diam', 'Guru galak ketahuan menangis di perpustakaan', 'Tugas kelompok dikerjakan satu orang, lalu namanya sendiri lupa ditulis']],
    kerja: ['Tempat kerja', ['Karyawan baru dituduh mengambil makan siang di kulkas kantor', 'Bos memuji laporan yang ternyata buatan petugas kebersihan', 'Pesan keluhan soal bos terkirim ke grup kantor', 'Rekan kerja yang selalu lembur ternyata tidak punya tempat pulang', 'Dua karyawan mengaku menemukan ide yang sama', 'Satu orang tahu siapa yang akan dipecat dan harus pura-pura biasa']],
    warung: ['Warung dan pasar', ['Buku utang warung hilang, dan pelanggan mendadak rajin menyapa', 'Penjual bakso menolak uang dari satu pembeli tanpa mau menjelaskan', 'Ibu warung curiga kembaliannya selalu kurang sejak ada pegawai baru', 'Dua penjual gorengan bersaing, padahal resepnya dari orang yang sama', 'Pembeli menawar sampai penjualnya menangis, lalu dompetnya tertinggal', 'Seorang bapak membeli dua kopi setiap pagi dan hanya minum satu']],
    kos: ['Kos dan anak muda', ['Mi instan di dapur kos berkurang satu bungkus setiap malam', 'Ibu kos menemukan kunci kamar yang tidak pernah disewakan', 'Teman sekamar mengaku kaya, lalu ibunya datang membawa beras', 'Pinjam uang seratus ribu berubah jadi dua tahun tidak saling bicara', 'Mantan duduk di meja sebelah saat kencan pertama', 'Paket misterius datang setiap tanggal satu untuk penghuni lama']],
    acara: ['Acara dan hari besar', ['Amplop kondangan kosong, dan namanya tertulis jelas', 'Dua keluarga memakai baju seragam yang sama di hajatan yang sama', 'Pertanyaan kapan nikah dijawab dengan kabar yang membuat satu ruangan diam', 'Uang hilang dari kotak arisan tepat saat namanya keluar', 'Kue ulang tahun datang untuk orang yang sudah pindah', 'Kursi paling depan di acara keluarga sengaja dikosongkan']]
  };

  // Bahan untuk ide yang dicari sendiri: dicampur acak, supaya dua cerita tidak berangkat dari tempat yang sama.
  S.BAHAN = {
    benda: ['kunci cadangan', 'amplop tanpa nama', 'foto lama', 'rantang', 'sandal sebelah', 'buku tabungan', 'daster baru', 'jam dinding mati', 'kantong plastik hitam', 'surat dokter', 'cincin', 'seragam lama', 'kue yang sudah dipotong', 'nota pinjaman', 'payung orang lain', 'kaleng biskuit'],
    hubungan: ['menantu dan mertua', 'dua sahabat lama', 'kakak dan adik', 'majikan dan pegawai baru', 'ketua RT dan warganya', 'ibu dan anak bungsu', 'dua penjual yang bersebelahan', 'guru dan orang tua murid', 'penghuni kos dan ibu kos', 'cucu dan kakek', 'dua keluarga calon besan', 'teman satu arisan'],
    rahasia: ['membantu seseorang diam-diam', 'menyembunyikan kabar buruk supaya tidak ada yang cemas', 'mengaku mampu padahal tidak', 'pernah ditolong oleh orang yang sekarang dituduh', 'menukar sesuatu dan tidak sempat mengembalikan', 'menunggu orang yang tidak pernah datang', 'berpura-pura tidak tahu selama bertahun-tahun', 'menyimpan titipan untuk orang lain', 'mengalah supaya orang lain terlihat hebat', 'membayar utang yang bukan miliknya', 'takut ditinggal sendirian', 'mengikuti lomba dan malu mengaku']
  };

  // Suara dari layanan luar (Gemini). [nama, jenis, kesan]
  S.SUARA_API = Object.fromEntries([
    ['Puck', 'L', 'ceria'], ['Charon', 'L', 'tenang, cocok untuk narator'], ['Fenrir', 'L', 'bersemangat'], ['Orus', 'L', 'tegas'], ['Enceladus', 'L', 'mendesah'], ['Iapetus', 'L', 'jernih'], ['Umbriel', 'L', 'santai'], ['Algieba', 'L', 'halus'], ['Algenib', 'L', 'serak'], ['Rasalgethi', 'L', 'informatif'], ['Alnilam', 'L', 'mantap'], ['Schedar', 'L', 'datar'], ['Achird', 'L', 'ramah'], ['Zubenelgenubi', 'L', 'kasual'], ['Sadachbia', 'L', 'lincah'], ['Sadaltager', 'L', 'berwawasan'],
    ['Kore', 'P', 'tegas'], ['Zephyr', 'P', 'cerah'], ['Leda', 'P', 'muda'], ['Aoede', 'P', 'ringan'], ['Callirrhoe', 'P', 'santai'], ['Autonoe', 'P', 'cerah'], ['Despina', 'P', 'halus'], ['Erinome', 'P', 'jernih'], ['Laomedeia', 'P', 'ceria'], ['Achernar', 'P', 'lembut'], ['Gacrux', 'P', 'dewasa'], ['Pulcherrima', 'P', 'lugas'], ['Vindemiatrix', 'P', 'lembut dan ramah'], ['Sulafat', 'P', 'hangat']
  ].map(([n, j, k]) => [n, [n + ' (' + (j === 'L' ? 'laki-laki' : 'perempuan') + ', ' + k + ')', j]]));
  S.MODEL_SUARA = { 'gemini-3.8-flash-tts': 'Gemini Flash, paling bagus', 'gemini-3.8-flash-lite-tts': 'Gemini Flash-Lite, lebih murah' };
  S.CARA_SUARA = { hemat: 'Hemat jatah: banyak dialog sekali minta', satu: 'Satu per satu: paling rapi, butuh akun berbayar' };
  // ElevenLabs: hanya di versi laptop. Daftar suaranya dibaca dari akun pemakai, jadi tidak ada nama suara yang ditulis di sini.
  S.LAYANAN_SUARA = { gemini: 'Gemini', eleven: 'ElevenLabs' };
  S.MODEL_ELEVEN = { eleven_v4: 'Eleven v4, paling hidup', eleven_v4_turbo: 'Eleven v4 Turbo, setengah biaya' };
  S.hurufEleven = (model, n) => Math.ceil(n * (model === 'eleven_v4_turbo' ? .5 : 1)); // huruf yang dipotong dari jatah
  S.kiraHuruf = panjang => { const r = S.PANJANG[panjang] || S.PANJANG.d50; return Math.round((r[3] + r[4]) / 2 * 11.5 / 50) * 50; }; // sekitar 11 huruf per detik, sedikit lebih dengan tanda emosi
  const TANDA_ELEVEN = { senang: '[happy] ', tawa: '[laughing] ', sedih: '[sad] ', nangis: '[crying] ', tahan: '[sad] ', marah: '[angry] ', kaget: '[surprised] ', capek: '[sighs] ', sinis: '[sarcastic] ' };
  S.tanpaTanda = t => String(t || '').replace(/<[^>]*>|\[[^\]]*\]/g, ' '); // tanda suara seperti <laugh> dan [laughing] bukan kata yang diucapkan
  const GAYA_EMOSI = { netral: 'natural', senang: 'cheerful, smiling', tawa: 'laughing while talking', sedih: 'sad, soft voice', nangis: 'crying, voice trembling', tahan: 'holding back tears, quiet trembling voice', marah: 'angry, raised voice', kaget: 'shocked, high energy', bingung: 'confused, hesitant', capek: 'exhausted, low energy', sinis: 'sarcastic, dry', malu: 'embarrassed, awkward', takut: 'scared, breathless' };
  const TANDA_EMOSI = { tawa: '<laugh> ', kaget: '<gasp> ', capek: '<sigh> ' };
  S.suaraBawaan = c => { const d = { raka: 'Puck', sari: 'Kore', 'pak darmo': 'Algenib', 'bu wati': 'Sulafat', 'bu ratmi': 'Pulcherrima', 'nenek ijah': 'Gacrux', dimas: 'Iapetus', nayla: 'Leda' }[c.name.toLowerCase()]; if (d) return d; const j = c.nada < 1.2 ? 'L' : 'P', n = Object.keys(S.SUARA_API).filter(k => S.SUARA_API[k][1] === j); let h = 0; for (const x of c.name) h = (h * 31 + x.charCodeAt(0)) >>> 0; return n[h % n.length]; };
  // Yang dikirim ke layanan suara untuk satu dialog. Dialog yang sama selalu menghasilkan permintaan yang sama,
  // jadi suara yang sudah pernah dibuat bisa dipakai lagi.
  S.mintaSuara = (p, b, emosi) => {
    if (/^[.…\s]+$/.test(b.teks) || !b.teks.trim()) return null;
    const c = b.siapa === 'Narator' ? null : S.tokoh(p, b.siapa), v = c || S.pengisi(p, b.siapa), tempo = p.tempo || 1;
    if ((c ? c.suara : p.suaraNarator) === 'diam') return null;
    const gaya = ['casual spoken Indonesian', (c ? c.gaya : p.gayaNarator || v && v.gaya) || (c ? '' : 'storyteller'), c && b.pose === 'batin' ? 'quiet intimate inner monologue, soft voice' : '', GAYA_EMOSI[c ? emosi : 'netral'], tempo > 1.15 ? 'fast pace' : tempo < .85 ? 'slow pace' : ''].filter(Boolean).join(', ');
    if (p.layananSuara === 'eleven') return { layanan: 'eleven', model: S.MODEL_ELEVEN[p.modelEleven] ? p.modelEleven : 'eleven_v4', suara: (v ? v.suaraEleven : p.suaraNaratorEleven) || '', gaya: '', teks: (b.pose === 'bisik' || b.pose === 'batin' ? '[whispering] ' : c && TANDA_ELEVEN[emosi] || '') + b.teks.replace(/[<>|[\]]/g, ' ').replace(/\d{5,}|\b0\d+/g, x => x.split('').join(' ')).trim() };
    // Deretan angka panjang (kata sandi, nomor) dibaca satu per satu.
    const teks = (c && TANDA_EMOSI[emosi] || '') + b.teks.replace(/[<>|]/g, ' ').replace(/\d{5,}|\b0\d+/g, x => x.split('').join(' ')).trim();
    let suara = (v ? v.suaraApi || S.suaraBawaan(v) : p.suaraNaratorApi) || 'Charon';
    if (b.siapa === 'Narator' && !v && Array.isArray(p.tokoh)) {
      const dipakai = new Set(p.tokoh.map(x => x.suaraApi || S.suaraBawaan(x)));
      if (dipakai.has(suara)) suara = ['Charon', 'Rasalgethi', 'Alnilam', 'Orus', 'Sadaltager', 'Schedar', 'Enceladus'].find(k => !dipakai.has(k)) || suara;
    }
    return { model: p.modelSuara || 'gemini-3.8-flash-tts', suara, gaya, teks };
  };
  // Permintaan suara untuk semua dialog: { [id baris]: permintaan }. Emosi terbawa di satu adegan, sama seperti gambarnya.
  S.semuaMinta = p => { const o = {}; for (const a of p.adegan) { const kini = {}; for (const b of a.baris) { const n = b.siapa.toLowerCase(); if (b.emosi) kini[n] = b.emosi; const m = S.mintaSuara(p, b, kini[n] || 'netral'); if (m) o[b.id] = m; } } return o; };
  S.tandaSuara = m => m && (m.layanan ? [m.layanan] : []).concat(m.model, m.suara, m.gaya, m.teks).join('\u241f');

  // Latar tiap adegan berupa nama tempat bebas. Gambarnya berupa resep yang dirancang sesudah naskah disetujui, lalu digambar tempat.js.
  S.ALAS = { tanah: 'Tanah', rumput: 'Rumput', aspal: 'Aspal', semen: 'Semen', kayu: 'Kayu', ubin: 'Ubin', pasir: 'Pasir', lumpur: 'Lumpur', karpet: 'Karpet', batu: 'Batu' };
  S.CUACA = { cerah: 'Cerah', mendung: 'Mendung', kabut: 'Berkabut', hujan: 'Hujan' };
  S.UNSUR = {
    pohon: 'Pohon', beringin: 'Beringin', kelapa: 'Pohon kelapa', bambu: 'Bambu', semak: 'Semak', rumput: 'Rumput', bunga: 'Bunga', batu: 'Batu', gunung: 'Gunung', bukit: 'Bukit', sungai: 'Sungai', laut: 'Laut', airterjun: 'Air terjun', padi: 'Padi', pohonmati: 'Pohon mati',
    rumah: 'Rumah', gubuk: 'Gubuk', gedung: 'Gedung', masjid: 'Masjid', menara: 'Menara', gapura: 'Gapura', pagar: 'Pagar', tembok: 'Tembok', jembatan: 'Jembatan', dermaga: 'Dermaga', tangga: 'Tangga', pintu: 'Pintu', jendela: 'Jendela', sumur: 'Sumur', tenda: 'Tenda', kios: 'Kios',
    jalan: 'Jalan', rel: 'Rel kereta', tianglistrik: 'Tiang listrik', lampujalan: 'Lampu jalan', rambu: 'Rambu', mobil: 'Mobil', bus: 'Bus', motor: 'Motor', perahu: 'Perahu', kereta: 'Kereta', bangku: 'Bangku',
    meja: 'Meja', kursi: 'Kursi', lemari: 'Lemari', rak: 'Rak', ranjang: 'Ranjang', sofa: 'Sofa', lampugantung: 'Lampu gantung', papantulis: 'Papan tulis', papan: 'Papan', kardus: 'Kardus', peti: 'Peti', drum: 'Drum', tirai: 'Tirai', cermin: 'Cermin', jam: 'Jam dinding', lukisan: 'Lukisan', kompor: 'Kompor', kulkas: 'Kulkas', wastafel: 'Wastafel', tv: 'TV', komputer: 'Komputer', server: 'Lemari server', robot: 'Robot', panggung: 'Panggung', layar: 'Layar', etalase: 'Etalase', gerobak: 'Gerobak', kasur: 'Kasur', infus: 'Infus',
    nisan: 'Nisan', obor: 'Obor', lentera: 'Lentera', apiunggun: 'Api unggun', sesajen: 'Sesajen', gentong: 'Gentong', ayunan: 'Ayunan', bendera: 'Bendera', lonceng: 'Lonceng gantung'
  };
  // Resep bawaan, dipakai bila AI tidak ada dan untuk pratinjau di editor: [pola, 'ruang alas dinding', 'benda,x,jarak,ukuran,jumlah,warna;...']. Yang lebih khusus lebih dulu.
  S.RESEP = [
    [/\bbalik jendela\b/i, 'dalam ubin krem', 'tirai,6,d,1.2,1,merah;tirai,94,d,1.2,1,merah;jendela,50,j,1.6;lemari,12,t;lampugantung,50,t;lukisan,82,t'],
    [/\bjembatan\b/i, 'luar aspal', 'gunung,50,j;pohon,8,j,1,3;sungai,50,j;jembatan,50,t;lampujalan,6,t;lampujalan,94,t'],
    [/\b(sungai|bendungan)\b|(^|\b(di|ke|pinggir|tepi|pinggiran|bantaran)\s+)kali\b(?!\s+(ini|itu|lain|aja|saja)\b)/i, 'luar tanah', 'bukit,50,j;bambu,10,j,1,2;sungai,50,j;pohon,90,t;batu,20,d,1,3;rumput,80,d,1,4'],
    [/\b(hutan|rimba)\b/i, 'luar tanah', 'pohon,20,j,1.2,4;pohon,75,j,1.1,4;beringin,6,t,1.2;pohonmati,92,t;bambu,82,t;semak,12,d,1,3;batu,90,d'],
    [/\b(gunung|lereng|bukit|pendakian)\b/i, 'luar tanah', 'gunung,50,j,1.4;bukit,50,j;pohon,10,t,.9,2;tenda,85,t;batu,18,d,1.2,3;rumput,70,d,1,4'],
    [/\b(pantai|laut|pesisir)\b/i, 'luar pasir', 'laut,50,j;perahu,75,j,1.2;kelapa,8,t,1.2;kelapa,93,t;batu,80,d,1,2;perahu,18,t,.8'],
    [/\b(dermaga|pelabuhan)\b/i, 'luar kayu', 'laut,50,j;perahu,20,j;perahu,80,j,1.3;dermaga,50,t;lentera,8,t;peti,88,d,1,2;drum,12,d,1,2'],
    [/\b(makam|kuburan|pemakaman)\b/i, 'luar tanah', 'pohonmati,82,j,1.2;beringin,10,t,1.2;nisan,30,j,1,6;nisan,10,t,1,3;nisan,88,t,1,3;pagar,50,j;obor,94,d'],
    [/\b(sawah|ladang)\b/i, 'luar lumpur', 'gunung,50,j;kelapa,8,j,1,3;padi,50,j;gubuk,84,t;padi,12,d,1,4;tianglistrik,6,t'],
    [/\b(jalan raya|jalan sepi|tol)\b/i, 'luar aspal', 'bukit,50,j;pohon,15,j,1,4;jalan,50,t;tianglistrik,7,t;rambu,92,t;mobil,85,j;lampujalan,80,t'],
    [/\b(stasiun|rel kereta)\b/i, 'luar semen', 'gedung,12,j;rel,50,j;kereta,70,j,1.1;tianglistrik,92,t;jam,10,t,1.2;bangku,86,d;lampujalan,6,t'],
    [/\b(terminal|halte)\b/i, 'luar aspal', 'gedung,20,j,1,2;jalan,50,j;bus,22,t;rambu,92,t;bangku,80,t,1.2;lampujalan,66,t'],
    [/\b(masjid|musala|musholla|surau)\b/i, 'luar ubin', 'masjid,50,j,1.7;menara,10,j,1.3;pohon,90,t;pagar,50,j;lampujalan,8,t;bunga,88,d,1,3'],
    [/\b(gudang|rumah kosong|rumah tua)\b/i, 'dalam semen abu', 'jendela,50,j;rak,8,t,1.2;kardus,88,t,1.2,2;peti,14,d,1,2;drum,86,d,1,2;lampugantung,50,t'],
    [/\b(pendopo|balai desa)\b/i, 'luar ubin', 'rumah,50,j,1.8;pohon,8,t;bendera,88,t;bangku,14,d;gentong,90,d;lentera,22,t'],
    [/\b(gua|goa)\b/i, 'dalam batu abu', 'batu,8,j,2.5;batu,92,j,2.5;batu,30,j,1.6,2;obor,12,t,1.3;obor,88,t,1.3;batu,10,d,1.6;batu,90,d,1.4'],
    [/\b(atap gedung|rooftop)\b/i, 'luar semen', 'gedung,14,j,1.3;gedung,48,j;gedung,84,j,1.5;tembok,50,j;menara,92,t;drum,10,d,1,2'],
    [/\b(parkiran|garasi)\b/i, 'dalam semen abu', 'jendela,50,j;mobil,12,j,1.4;motor,86,t,1,2;rak,94,t;drum,8,d;lampugantung,50,t'],
    [/\b(kamar mandi|toilet)\b/i, 'dalam ubin biru muda', 'pintu,86,j,1.2;wastafel,14,t,1.2;cermin,14,j,1.2;gentong,88,d;lampugantung,50,t'],
    [/\b(pos ronda|ronda|gardu)\b/i, 'luar tanah', 'rumah,82,j;pohon,10,j;gubuk,16,t,1.2;bangku,26,d;lentera,8,t;tianglistrik,92,t;jalan,50,j'],
    [/\b(kampung|gang|komplek)\b/i, 'luar semen', 'pohon,35,j,1,3;rumah,10,t;rumah,90,t;tianglistrik,66,j;pagar,50,j;bendera,30,j;bunga,8,d,1,3'],
    [/\b(teras|depan rumah)\b/i, 'luar ubin', 'rumah,50,j,1.8;pintu,8,t;jendela,90,t;kursi,86,d;bunga,12,d,1,3;pohon,95,j'],
    [/\b(ruang tamu|ruang keluarga)\b/i, 'dalam kayu krem', 'jendela,18,j,1.2;lukisan,58,j;jam,82,j;sofa,50,t,1.2;lemari,94,t;meja,12,d;lampugantung,50,t'],
    [/\b(ruang makan|meja makan)\b/i, 'dalam ubin krem', 'jendela,20,j;jam,78,j;lemari,92,t;meja,50,t,1.3;kursi,16,d;kursi,84,d;lampugantung,50,t'],
    [/\bdapur\b/i, 'dalam ubin kuning', 'jendela,50,j;rak,18,j;kompor,14,t,1.2;kulkas,90,t,1.1;wastafel,70,t;gentong,8,d'],
    [/\b(kamar tidur|kamar|kos|kosan)\b/i, 'dalam kayu lilac', 'jendela,50,j,1.2;jam,26,j;ranjang,18,t,1.2;lemari,90,t,1.1;meja,82,d;lampugantung,50,t'],
    [/\b(warung|toko(?! online\b)|kios)\b/i, 'luar tanah', 'rumah,85,j;pohon,8,j;kios,50,j,1.8;etalase,14,t;bangku,82,d;gentong,94,d;lentera,88,t'],
    [/\bpasar\b/i, 'luar tanah', 'gedung,50,j;kios,12,j,1,2;kios,86,t,1.2;gerobak,10,t;peti,16,d,1,3;kardus,90,d,1,2'],
    [/\b(kelas|sekolah|kampus)\b/i, 'dalam ubin krem', 'papantulis,50,j,1.6;jam,86,j;jendela,8,j;lemari,94,t;meja,10,t;kursi,88,d;meja,14,d'],
    [/\b(kantor|ruang rapat)\b/i, 'dalam karpet biru muda', 'jendela,22,j,1.3;jendela,78,j,1.3;meja,14,t,1.2;komputer,14,t;rak,92,t;jam,50,j;kursi,86,d'],
    [/\b(klinik|rumah sakit|puskesmas)\b/i, 'dalam ubin putih', 'jendela,50,j;jam,76,j;ranjang,15,t,1.1;infus,32,t;lemari,90,t;tirai,97,d;kursi,82,d'],
    [/\b(taman|lapangan|kebun)\b/i, 'luar rumput', 'bukit,50,j;pohon,8,t,1.1;pohon,92,t;bangku,82,t;ayunan,20,j,1.2;bunga,14,d,1,4;semak,88,d,1,2'],
    [/\b(ruang server|pusat data)\b/i, 'dalam ubin biru tua', 'server,8,j,1.2,2;server,92,j,1.2,2;server,50,j;komputer,86,d;meja,86,d;lampugantung,50,t'],
    [/\b(lab|laboratorium|bengkel)\b/i, 'dalam ubin biru muda', 'jendela,50,j;rak,8,j,1.2;robot,88,t,1.2;meja,14,t,1.2;komputer,14,t;peti,90,d'],
    [/\b(panggung|acara)\b/i, 'dalam kayu ungu', 'layar,50,j,1.8;tirai,4,t,1.4;tirai,96,t,1.4;panggung,50,j,1.4;lampugantung,22,t;lampugantung,78,t'],
  ].map(([pola, kepala, isi]) => { const [ruang, alas, ...dinding] = kepala.split(' '); return [pola, { ruang, alas, cuaca: 'cerah', dinding: dinding.join(' '), unsur: isi.split(';').map(x => { const [benda, x0, jarak, ukuran, jumlah, warna] = x.split(','); return { benda, x: +x0, jarak: { j: 'jauh', t: 'tengah', d: 'dekat' }[jarak], ukuran: +(ukuran || 1), jumlah: +(jumlah || 1), warna: warna || '' }; }) }]; });
  // Huruf pertama selalu besar, supaya nama tempat tidak pernah tertukar dengan kunci latar versi lama.
  S.rapiNamaTempat = x => { const s = typeof x === 'string' ? x.replace(/[\u0000-\u001f,#|:<>]+/g, ' ').replace(/\s[-\u2013\u2014](?=\s)/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim() : ''; return s.charAt(0).toUpperCase() + s.slice(1); };
  S.salinResep = (r, nama) => Object.assign({ nama }, JSON.parse(JSON.stringify(r)));
  S.tempatDari = nama => { const n = S.rapiNamaTempat(nama), x = n && S.RESEP.find(r => r[0].test(n)); return x ? S.salinResep(x[1], n) : null; };
  S.tempatSah = a => !!(a.tempat && a.latar && a.tempat.nama === a.latar); // resep berlaku hanya untuk nama tempatnya
  // Tempat yang namanya tidak berubah tetap memakai gambarnya.
  S.bawaTempat = (lama, baru) => { for (const a of baru) { if (S.tempatSah(a) || !a.latar) continue; const x = lama.find(y => S.tempatSah(y) && y.latar.toLowerCase() === a.latar.toLowerCase()); if (x) a.tempat = Object.assign(JSON.parse(JSON.stringify(x.tempat)), { nama: a.latar }); } };
  S.WAKTU = { siang: ['Siang', 'pagi'], sore: ['Sore', 'senja'], malam: ['Malam', 'tengah malam'] };

  // Nilai muka tiap emosi. by: alis naik, bt: miring alis (+ sedih, - marah), eo: bukaan mata,
  // px/py: arah pupil, ps: besar pupil, sm: senyum, mo: bukaan mulut saat diam, mw: lebar mulut.
  const E = (label, o, alias) => ({ label, alias: alias || [], v: Object.assign({ by: 0, bt: 0, eo: 1, py: 0, ps: 1, sm: .25, mo: 0, mw: 1, bag: 0, tear: 0, sweat: 0, blush: 1, red: 0, pale: 0, shake: 0, lean: 0 }, o) });
  S.EMOSI = {
    netral: E('Biasa', {}, ['biasa', 'datar']),
    senang: E('Senang', { by: 7, eo: .95, sm: 1, mw: 1.15, blush: 1.5 }, ['gembira', 'bahagia', 'semangat', 'senyum']),
    tawa: E('Tertawa', { by: 12, eo: 0, sm: 1, mo: .55, mw: 1.3, blush: 1.7, shake: .8 }, ['tertawa', 'ketawa', 'ngakak']),
    sedih: E('Sedih', { by: 2, bt: .42, eo: .72, py: .5, sm: -.75, mw: .85, bag: .5 }, ['murung', 'kecewa']),
    nangis: E('Menangis', { by: 5, bt: .5, eo: .62, py: .4, sm: -1, mw: .95, bag: .7, tear: 1, shake: .25, blush: 1.4 }, ['menangis', 'tangis']),
    tahan: E('Menahan tangis', { by: 7, bt: .46, eo: .86, py: .25, ps: 1.12, sm: -.5, mw: .8, bag: .35, tear: .3, blush: 1.7, shake: .15 }, ['tahan tangis', 'menahan tangis', 'berkaca-kaca', 'tersinggung']),
    marah: E('Marah', { by: -9, bt: -.5, eo: .82, ps: .8, sm: -.7, mw: 1.1, red: 1, lean: 1, shake: .2 }, ['kesal', 'emosi', 'ngamuk']),
    kaget: E('Kaget', { by: 24, eo: 1.28, ps: .62, sm: -.1, mo: .5, mw: .62 }, ['terkejut', 'syok', 'shock']),
    bingung: E('Bingung', { by: 6, bt: .18, eo: 1, py: -.5, sm: -.25, mw: .7 }, ['heran', 'ragu']),
    capek: E('Capek', { by: -1, bt: .24, eo: .42, py: .35, sm: -.35, mw: .8, bag: 1, pale: .6 }, ['lelah', 'ngantuk', 'lemas', 'sakit']),
    sinis: E('Sinis', { by: 3, bt: -.16, eo: .48, sm: .35, mw: .8 }, ['nyinyir', 'curiga', 'judes', 'julid']),
    malu: E('Malu', { by: 5, bt: .26, eo: .8, py: .7, sm: .45, mw: .62, blush: 2.4, sweat: 1 }, ['grogi', 'canggung']),
    takut: E('Takut', { by: 14, bt: .5, eo: 1.15, ps: .66, sm: -.55, mw: .9, sweat: 1, pale: .7, shake: .55 }, ['cemas', 'khawatir', 'panik'])
  };
  // Emosi pendengar kalau dia belum diberi emosi sendiri.
  S.REAKSI = { marah: 'takut', nangis: 'sedih', tawa: 'senang', senang: 'senang', kaget: 'bingung' };

  S.POSE = {
    santai: ['Santai', 'diam'],
    jelasin: ['Menjelaskan', 'jelaskan', 'bicara'],
    tunjuk: ['Menunjuk', 'menunjuk', 'nunjuk'],
    pinggang: ['Tolak pinggang', 'berkacak pinggang'],
    lipat: ['Tangan dilipat', 'lipat tangan', 'bersedekap'],
    mikir: ['Berpikir', 'berpikir', 'pikir'],
    garuk: ['Garuk kepala', 'garuk', 'menggaruk'],
    tutup: ['Tutup mulut', 'menutup mulut'],
    angkat: ['Angkat tangan', 'hore', 'tangan ke atas'],
    lambai: ['Melambai', 'dadah', 'halo'],
    mohon: ['Memohon', 'memohon', 'maaf'],
    ulur: ['Mengulurkan tangan', 'menyodorkan', 'ulurkan tangan'],
    dekap: ['Mendekap', 'dekap', 'memeluk barang', 'tangan di dada'],
    bisik: ['Berbisik', 'berbisik', 'bisik-bisik'],
    usap: ['Mengusap mata', 'usap mata', 'usap air mata'],
    kipas: ['Kipas-kipas', 'mengipas', 'berkipas'],
    ketik: ['Mengetik', 'ngetik', 'ketik'],
    scroll: ['Main HP', 'scroll', 'lihat hp'],
    telepon: ['Menelepon', 'nelpon', 'telepon'],
    jidat: ['Tepuk jidat', 'tepok jidat', 'facepalm'],
    jempol: ['Jempol', 'acungkan jempol'],
    satu: ['Telunjuk ke atas', 'ingat', 'penting'],
    stop: ['Menolak', 'stop', 'jangan'],
    duduk: ['Duduk', 'duduk'],
    jongkok: ['Jongkok', 'berjongkok', 'merunduk'],
    pingsan: ['Pingsan / jatuh', 'pingsan', 'terjatuh', 'tergeletak'],
    tarik: ['Menarik tali', 'tarik', 'menarik'],
    sorot: ['Menyorot senter', 'sorot', 'menyorot'],
    batin: ['Dalam hati', 'batin', 'pikiran', 'monolog']
  };
  S.BENDA = {
    tanpa: ['Tanpa benda'], hp: ['HP', 'ponsel', 'handphone'], kopi: ['Kopi', 'minum', 'gelas', 'teh'],
    buku: ['Buku', 'buku harian', 'diary', 'kitab'], surat: ['Surat', 'kertas', 'dokumen'], uang: ['Uang', 'duit'], belanja: ['Kantong belanja', 'kantong', 'plastik'],
    kipas: ['Kipas tangan', 'kipas'], sapu: ['Sapu'], keranjang: ['Keranjang sayur', 'keranjang'], rantang: ['Rantang', 'bekal'], piring: ['Piring makanan', 'piring', 'makanan'], amplop: ['Amplop'], obat: ['Obat', 'botol obat'], payung: ['Payung'], paket: ['Paket', 'kardus'],
    laptop: ['Laptop', 'komputer'], tablet: ['Tablet', 'tab'], robot: ['Robot kecil', 'robot'], gembok: ['Gembok'], kunci: ['Kunci', 'anak kunci'], lonceng: ['Lonceng', 'bel'], senter: ['Senter'], lilin: ['Lilin'], foto: ['Foto', 'bingkai foto'], chip: ['Chip', 'prosesor'], lup: ['Kaca pembesar', 'lup'], kabel: ['Kabel cas', 'kabel', 'charger'], kamera: ['Kamera', 'kamera foto'], mik: ['Mikrofon', 'mik', 'mic']
  };
  // Gambar sisipan yang muncul saat dialognya diucapkan. Isinya di sisipTeks (tulisan utama) dan sisipKet (tulisan kecil).
  S.SISIPAN = { tanpa: ['Tanpa sisipan'], angka: ['Angka besar', 'angka'], berita: ['Kartu berita', 'berita'], hp: ['Layar HP: pemberitahuan', 'hp', 'notifikasi'], chat: ['Layar HP: chat', 'chat', 'pesan'] };
  S.ISI_SISIPAN = { angka: ['Angkanya', 'Keterangan', 'Misalnya: 9,4 juta', 'Misalnya: akun bocor'], berita: ['Judul kartunya', 'Sumbernya', 'Tulis dengan kata-katamu sendiri', 'Nama media dan tanggalnya'], hp: ['Isi pemberitahuan', 'Judul kecil', 'Misalnya: Ada login baru', 'Misalnya: Keamanan akun'], chat: ['Isi pesan', 'Nama pengirim', 'Misalnya: Kamu di mana?', 'Misalnya: Ibu'] };
  // Efek suara untuk satu dialog. Kosong berarti seperti biasa: bunyi pop kecil saat emosinya berganti.
  S.EFEK = { tanpa: ['Tanpa efek'], pop: ['Pop'], dentang: ['Dentang kaget', 'dentang'], ting: ['Ting', 'ide'], kilau: ['Kilau', 'gemerlap'], tanya: ['Nada tanya'], boing: ['Boing', 'pegas'], dentum: ['Dentuman', 'gebrak'], merinding: ['Merinding', 'horor'], gores: ['Piringan digores', 'gores'], benar: ['Ting tung', 'benar'], salah: ['Tetot', 'salah'], drum: ['Drum lucu', 'ba dum tss'], trombon: ['Trombon sedih', 'trombon'], jangkrik: ['Jangkrik', 'krik krik'], tegang: ['Dum dum dum', 'jeng jeng'],
    langkah: ['Langkah kaki'], derit: ['Derit pintu'], petir: ['Petir', 'guntur'], jantung: ['Detak jantung'], kejut: ['Kejutan horor', 'jumpscare'], dengung: ['Dengung / statis', 'headset berdengung, statis'] };
  S.EFEK_AKHIR = { drum: .5, trombon: .75, jangkrik: .5, tegang: .7, langkah: 1.1, derit: 1, petir: 1.7, jantung: 1.4, kejut: .7 }; // dibunyikan sesudah kalimatnya selesai, dengan jeda tambahan sekian detik
  S.EFEK_ADEGAN = { tanpa: ['Tanpa efek'], desir: ['Desir angin'], detak: ['Detak jam'], lonceng: ['Lonceng'] };
  S.KAMERA = { otomatis: ['Otomatis', 'auto'], establish: ['Establish latar', 'establish'], lebar: ['Lebar', 'jauh'], sedang: ['Sedang'], dekat: ['Dekat', 'close up', 'closeup'], sangat: ['Sangat dekat', 'zoom'], mata: ['Close-up mata', 'mata'], miring: ['Sudut miring', 'miring', 'dutch'], bingkai: ['Bingkai depan', 'bingkai'], berdua: ['Berdua'], bahu: ['Dari balik bahu', 'balik bahu'] };
  S.SUASANA = { normal: ['Normal'], matiLampu: ['Lampu padam', 'mati lampu'], dingin: ['Dingin berkabut', 'dingin'], kilat: ['Kilat petir', 'kilat'], kabut: ['Kabut tebal', 'kabut'], mencekam: ['Mencekam', 'vinyet tegang'] };
  S.GERAK = { diam: ['Tetap'], masuk: ['Masuk', 'datang'], keluar: ['Keluar', 'pergi'], hampiri: ['Menghampiri', 'mendekat', 'maju'], mundur: ['Mundur', 'menjauh'], lari: ['Berlari', 'lari', 'kabur'] };

  S.KEPALA = { bulat: 'Bulat', lonjong: 'Lonjong', kotak: 'Kotak tumpul' };
  S.RAMBUT = { pendek: 'Pendek', belah: 'Belah samping', jambul: 'Jambul', ikal: 'Ikal', bob: 'Bob', panjang: 'Panjang', kuncir: 'Kuncir', cepol: 'Dua cepol', konde: 'Konde', kepang: 'Kepang dua', hijab: 'Hijab', peci: 'Peci', topi: 'Topi', botak: 'Botak' };
  S.BAJU = { kaos: 'Kaos', kemeja: 'Kemeja', batik: 'Batik', jaket: 'Jaket', hoodie: 'Hoodie', dasi: 'Kemeja dan dasi', daster: 'Daster', kebaya: 'Kebaya', celemek: 'Kaos dan celemek', gamis: 'Gamis' };
  S.BAWAH = { celana: 'Celana', rok: 'Rok', sarung: 'Sarung' };
  S.AKSESORI = { kacamata: 'Kacamata', kumis: 'Kumis', jenggot: 'Jenggot', anting: 'Anting', lentik: 'Bulu mata' };
  S.MUSIK = { hangat: 'Hangat', ceria: 'Ceria', sedih: 'Sedih', tegang: 'Tegang',
    horor: 'Horor sinematik', mistis: 'Mistis Indonesia · gamelan', psikologis: 'Horor psikologis', misteri: 'Misteri', teror: 'Teror · intens', kejut: 'Kejutan horor · jumpscare', tanpa: 'Tanpa musik' };
  S.WARNA_TEKS = ['#ffd84d', '#8fe3ff', '#ffb0a1', '#b9f29b', '#f6b3ff', '#ffffff'];
  S.KULIT = ['#f8d9bd', '#eebf96', '#d99f72', '#b97c50', '#8d5a3a'];

  const T = (name, o) => Object.assign({ name, kepala: 'bulat', kulit: '#eebf96', rambut: 'pendek', warnaRambut: '#33262b', baju: 'kaos', warna: '#ee6c4d', warna2: '#fff3dc', bawah: 'celana', warnaBawah: '#3d5a80', aks: [], teks: '#ffd84d', nada: 1, tinggi: 1, suara: 'mainan' }, o);
  S.TOKOH_AWAL = [
    T('Raka', { kepala: 'kotak', rambut: 'jambul', baju: 'hoodie', warna: '#f2a541', warna2: '#fff3dc', warnaBawah: '#38507a', teks: '#ffd84d', nada: 1 }),
    T('Sari', { kepala: 'lonjong', kulit: '#f8d9bd', rambut: 'bob', warnaRambut: '#5a2f2b', baju: 'jaket', warna: '#2a9d8f', warna2: '#ffe9d6', warnaBawah: '#6b4e71', aks: ['lentik', 'anting'], teks: '#8fe3ff', nada: 1.6 }),
    T('Pak Darmo', { kepala: 'kotak', kulit: '#b97c50', rambut: 'peci', warnaRambut: '#2a2430', baju: 'batik', warna: '#8c3b2e', warna2: '#f1c26b', bawah: 'sarung', warnaBawah: '#355070', aks: ['kumis', 'kacamata'], teks: '#ffb0a1', nada: .72 }),
    T('Bu Wati', { kepala: 'bulat', kulit: '#d99f72', rambut: 'hijab', warnaRambut: '#e56b6f', baju: 'gamis', warna: '#6d597a', warna2: '#f4d6cc', aks: ['lentik'], teks: '#b9f29b', nada: 1.4 }),
    T('Dimas', { kepala: 'lonjong', kulit: '#8d5a3a', rambut: 'ikal', warnaRambut: '#231c24', baju: 'dasi', warna: '#dfe9f3', warna2: '#d1495b', warnaBawah: '#2f3e46', aks: ['kacamata'], teks: '#f6b3ff', nada: .92 }),
    T('Nayla', { kepala: 'bulat', kulit: '#eebf96', rambut: 'cepol', warnaRambut: '#3b2a4a', baju: 'daster', warna: '#ff8fa3', warna2: '#fff0f3', aks: ['lentik'], teks: '#f6b3ff', nada: 1.95, tinggi: .84 }),
    T('Bu Ratmi', { kepala: 'bulat', kulit: '#d99f72', rambut: 'konde', warnaRambut: '#33262b', baju: 'daster', warna: '#7a5aa6', warna2: '#ffd84d', aks: ['lentik', 'anting'], teks: '#d8b8ff', nada: 1.3 }),
    T('Nenek Ijah', { kepala: 'bulat', kulit: '#d99f72', rambut: 'konde', warnaRambut: '#cfcbd6', baju: 'kebaya', warna: '#4f9d69', warna2: '#fff3dc', bawah: 'sarung', warnaBawah: '#6b4636', aks: ['kacamata'], teks: '#ffc78f', nada: 1.18, tinggi: .92 })
  ];
  S.tokohBaru = (name, i, p) => {
    if (S.tebakTokoh) return S.tebakTokoh(name, p, p ? p.tokoh : []);
    const d = S.TOKOH_AWAL.find(c => c.name.toLowerCase() === name.toLowerCase()) || S.TOKOH_AWAL[i % S.TOKOH_AWAL.length];
    return Object.assign({}, d, { aks: d.aks.slice(), name });
  };

  // Mencocokkan kata bebas dengan kunci daftar.
  S.cari = (daftar, kata) => {
    kata = kata.trim().toLowerCase();
    if (!kata) return null;
    for (const k in daftar) {
      const d = daftar[k], nama = Array.isArray(d) ? d : typeof d === 'string' ? [d] : [d.label].concat(d.alias);
      if (k === kata || nama.some(n => n.toLowerCase() === kata)) return k;
    }
    return null;
  };

  let nomor = 0;
  const barisBaru = o => Object.assign({ id: 'b' + Date.now().toString(36) + (nomor++).toString(36), siapa: '', teks: '', emosi: '', pose: '', benda: '', kamera: '', gerak: '', ke: '', beri: '', sisip: '', sisipTeks: '', sisipKet: '', efek: '', suasana: '', sorot: null, aksi: '', prop3d: '' }, o);
  S.barisBaru = barisBaru;

  // Naskah teks menjadi adegan. Format:
  //   # Dapur, malam          (adegan baru)
  //   Hadir: Raka, Sari       (opsional, urutan dari kiri)
  //   Raka (kaget, hp): Teks  (tag boleh dicampur dan urutannya bebas)
  //   Sari (marah): ...       (tiga titik = reaksi tanpa suara)
  // Naskah polos juga bisa: "Nama: dialog", nama di baris sendiri, atau cerita dengan "kalimat kutipan," kata Nama.
  // Yang ditulis di tanda kurung atau judul adegan dicatat sebagai pilihan tangan (asal 't').
  const BUKAN_TOKOH = /^(pesan( moral)?|moral|catatan|note|kesimpulan|pelajaran|tips?|cta|caption|teks|teks layar|narasi|narator|narrator|voice ?over|vo|penutup|pembuka|hook)$/i;
  const UCAP = 'kata|tanya|jawab|ujar|ucap|teriak|bentak|bisik|sahut|balas|seru|keluh|gumam|celetuk|pinta|isak', EMOSI_UCAP = { teriak: 'marah', bentak: 'marah', seru: 'senang', keluh: 'sedih', isak: 'nangis', tanya: '', pinta: 'sedih' };
  const kutip = (s) => { // cerita menjadi giliran bicara tanpa mengubah kalimatnya
    const re = new RegExp('["\u201c\u201d]([^"\u201c\u201d]+)["\u201c\u201d]\\s*,?\\s*(' + UCAP + ')(?:nya)?\\s+((?:Pak|Bu|Mas|Mbak|Kak|Bang|Dek|Si)?\\s?[A-Z][\\w\'-]*(?:\\s[A-Z][\\w\'-]*)?)([^."\u201c\u201d]*\\.)?', 'g'), out = []; let i = 0, m;
    while ((m = re.exec(s))) { const depan = s.slice(i, m.index).trim(); if (/[a-z]/i.test(depan)) out.push({ siapa: 'Narator', teks: depan }); out.push({ siapa: m[3].trim(), teks: m[1].trim().replace(/,$/, ''), emosi: EMOSI_UCAP[m[2]] || '' }); if (/[a-z]/i.test(m[4] || '')) out.arah = ((out.arah ? out.arah + '; ' : '') + m[3].trim() + m[4]).slice(0, 200); i = re.lastIndex; }
    const akhir = s.slice(i).replace(/^[\s.,]+/, ''); if (out.length && /[a-z]/i.test(akhir)) out.push({ siapa: 'Narator', teks: akhir }); return out;
  };
  const isiKata = (d, teks) => { teks = ' ' + teks.toLowerCase() + ' '; let baik = null, n = 0; for (const k in d) for (const x of d[k]) if (x.length > n && teks.includes(' ' + x.toLowerCase() + ' ')) { baik = k; n = x.length; } return baik; };
  const LABEL = /^(adegan|scene|babak|bagian|hook|pembuka|penutup|intro|ending|klimaks)(\s*\d+)?$/i, LABEL_DEPAN = /^(?:(?:adegan|scene|babak|bagian|latar)(?:\s*\d+)?\s*[:.\u2013-]\s*)+/i, EKOR_WAKTU = /(?<!pasar)\s+(siang|sore|senja|malam|tengah malam|malam hari)$/i;
  S.bacaNaskah = (teks) => {
    const adegan = []; let a = null, tunda = null, judul = ''; const asing = [];
    const baru = () => { a = { latar: '', waktu: 'siang', hadir: [], baris: [] }; adegan.push(a); return a; }, buka = () => a || baru();
    for (const mentah of String(teks).split(/\r?\n/)) {
      const s = mentah.replace(/\*\*|__/g, '').replace(/^\s*(?:[-\u2022*\u2013>]|\d{1,2}[.)])\s+/, '').replace(/^\[?\d{1,2}[:.]\d{2}(?::\d{2})?\]?\s*[-\u2013]?\s+(?=\S+.*:)/, '').trim();
      if (!s || /^[-=_*]{3,}$/.test(s)) continue;
      let m = s.match(/^judul\s*:\s*(.+)$/i); if (m) { judul = m[1].trim(); continue; }
      m = s.match(/^(?:#+|==+|(?:adegan|scene|babak)\s*\d*\s*[:.\u2013-]|latar\s*:|(?:int|ext)[.\s\/])\s*(.*?)\s*=*$/i) || s.match(/^(?:adegan|scene|babak)\s*\d+()$/i);
      if (m) {
        baru(); tunda = null; a.tetap = true; a.tulis = m[1].trim().slice(0, 80);
        for (let kata of m[1].split(/[,|]|\s[-\u2013]\s/)) {
          kata = kata.trim().replace(LABEL_DEPAN, ''); if (!kata) continue; let w = S.cari(S.WAKTU, kata.replace(/\s+hari$/i, ''));
          if (!w && !a.latar && !LABEL.test(kata)) {
            const e = EKOR_WAKTU.exec(kata); w = isiKata(S.WAKTU, e ? e[1] : kata); // "Jembatan malam": waktunya dipisah dari nama
            a.latar = S.rapiNamaTempat((e ? kata.slice(0, e.index) : kata).replace(/^\s*(?:(?:int|ext)(?:\s*[.\/]\s*|\s+))+/i, '').replace(/^di\s+/i, ''));
            if (a.latar) (a.asal = a.asal || {}).latar = 't';
          } else if (!w) { w = isiKata(S.WAKTU, kata); if (!w) asing.push(kata); }
          if (w) { a.waktu = w; (a.asal = a.asal || {}).waktu = 't'; }
        }
        continue;
      }
      m = s.match(/^hadir\s*:\s*(.+)$/i);
      if (m) { buka().hadir = m[1].split(/,|\bdan\b/).map(x => x.trim()).filter(Boolean); continue; }
      m = s.match(/^[(\[]\s*([a-z ]{2,24}?)\s*:\s*([^|\])]+?)\s*(?:\|\s*([^\])]+?)\s*)?[)\]]$/i); // [Angka: 9,4 juta | akun bocor] di bawah sebuah dialog
      if (m && a && a.baris.length) { const v = S.cari(S.SISIPAN, m[1]); if (v && v !== 'tanpa') { const b = a.baris[a.baris.length - 1]; b.sisip = v; b.sisipTeks = m[2].slice(0, 90); b.sisipKet = (m[3] || '').slice(0, 60); (b.asal = b.asal || {}).sisip = 't'; continue; } }
      if (/^[(\[][^)\]]*[)\]]$/.test(s) && !/^[(\[]?[.\u2026]+[)\]]?$/.test(s)) { buka().arah = ((a.arah ? a.arah + '; ' : '') + s.slice(1, -1)).slice(0, 200); continue; } // petunjuk panggung: tidak dibacakan
      m = s.match(/^([^:()\/"\u201c\u201d]{1,28}?)\s*(?:[(\[]([^)\]]*)[)\]])?\s*:\s*(.*)$/);
      if (m && (m[1].trim().split(/\s+/).length > 4 || m[3].startsWith('//') || /^\d+$/.test(m[1].trim()))) m = null;
      let daftar;
      if (m && !m[3].trim()) { tunda = m; continue; }
      if (!m && tunda) { m = [s, tunda[1], tunda[2], s]; } else if (!m) daftar = kutip(s);
      tunda = null;
      if (daftar && daftar.length) { if (daftar.arah) buka().arah = ((a.arah ? a.arah + '; ' : '') + daftar.arah).slice(0, 200); for (const x of daftar) { const e = x.emosi; const b = barisBaru(x); if (e) b.asal = { emosi: 'o' }; buka().baris.push(b); } continue; }
      let isi = (m ? m[3] : s).trim(), tag = m && m[2] || ''; const q = isi.match(/^["\u201c]([^"\u201c\u201d]+)["\u201d]$/); if (q) isi = q[1].trim();
      const t = isi.match(/^\(([^)]{1,60})\)\s*(.+)$/); if (t) { tag = tag ? tag + ', ' + t[1] : t[1]; isi = t[2]; }
      const b = barisBaru({ siapa: m ? m[1].trim() : 'Narator', teks: isi });
      if (BUKAN_TOKOH.test(b.siapa)) b.siapa = 'Narator';
      if (tag) for (const kata of tag.split(/[,|]/)) {
        const k = [['emosi', S.EMOSI], ['pose', S.POSE], ['benda', S.BENDA], ['kamera', S.KAMERA], ['gerak', S.GERAK], ['efek', S.EFEK], ['suasana', S.SUASANA]].find(([f, d]) => { const v = S.cari(d, kata); if (v) { b[f] = v; (b.asal = b.asal || {})[f] = 't'; } return v; });
        const q = k ? null : /^\s*(?:(memberi|beri|menyerahkan|serahkan|kasih|menyodorkan)\s+(?:ke\s+|kepada\s+)?|(?:ke|kepada|menoleh ke|bicara ke)\s+)(.{1,28}?)\s*$/i.exec(kata); if (q) { const f = q[1] ? 'beri' : 'ke'; b[f] = /^(penonton|kamera)$/i.test(q[2]) ? 'penonton' : q[2]; (b.asal = b.asal || {})[f] = 't'; }
        else if (!k && kata.trim()) asing.push(kata.trim());
      }
      buka().baris.push(b);
    }
    return { adegan: adegan.filter(x => x.baris.length), asing, judul };
  };

  S.kepalaAdegan = a => '# ' + (a.latar ? a.latar + ', ' + S.WAKTU[a.waktu][0].toLowerCase() : S.WAKTU[a.waktu][0]);
  S.tulisNaskah = (p) => p.adegan.map(a => {
    const kepala = S.kepalaAdegan(a);
    const hadir = a.hadir.length ? ['Hadir: ' + a.hadir.join(', ')] : [];
    return [kepala].concat(hadir, a.baris.map(b => {
      const tag = [b.emosi && S.EMOSI[b.emosi].label, b.pose && S.POSE[b.pose][0], b.benda && b.benda !== 'tanpa' && S.BENDA[b.benda][0], b.kamera && b.kamera !== 'otomatis' && S.KAMERA[b.kamera][0], b.gerak && b.gerak !== 'diam' && S.GERAK[b.gerak][0], b.efek && S.EFEK[b.efek][0], b.suasana && b.suasana !== 'normal' && S.SUASANA[b.suasana][0]].filter(Boolean).map(x => x.toLowerCase()).concat(b.beri ? 'beri ' + b.beri : [], b.ke ? 'ke ' + b.ke : []).join(', ');
      const sisip = b.sisip && b.sisip !== 'tanpa' && b.sisipTeks ? '\n[' + { angka: 'Angka', berita: 'Berita', hp: 'HP', chat: 'Chat' }[b.sisip] + ': ' + [b.sisipTeks, b.sisipKet].filter(Boolean).map(x => x.replace(/[|()\[\]\n]/g, ' ')).join(' | ') + ']' : '';
      return b.siapa + (tag ? ' (' + tag + ')' : '') + ': ' + b.teks + sisip;
    })).join('\n');
  }).join('\n\n');

  // Naskah yang enak dibaca: tanpa tanda kurung.
  S.tulisPolos = p => p.adegan.map(a => [S.kepalaAdegan(a)].concat(a.baris.map(b => b.siapa + ': ' + b.teks)).join('\n')).join('\n\n');

  // Tokoh yang tampil di satu adegan, urut dari kiri.
  S.hadir = (a) => {
    const out = [], ada = n => out.some(x => x.toLowerCase() === n.toLowerCase());
    for (const n of a.hadir) if (!ada(n) && n !== 'Narator') out.push(n);
    for (const b of a.baris) if (b.siapa && b.siapa !== 'Narator' && !ada(b.siapa)) out.push(b.siapa);
    return out;
  };
  // pemain: tokoh simpanan dari video sebelumnya, { [nama huruf kecil]: tokoh }.
  S.lengkapiTokoh = (p, pemain) => {
    for (const a of p.adegan) for (const n of S.hadir(a))
      if (!p.tokoh.some(c => c.name.toLowerCase() === n.toLowerCase())) { const x = pemain && Object.prototype.hasOwnProperty.call(pemain, n.toLowerCase()) && pemain[n.toLowerCase()]; p.tokoh.push(x ? Object.assign(S.salinPemain(x), { name: n }) : S.tokohBaru(n, p.tokoh.length, p)); }
    return p;
  };
  S.tokoh = (p, n) => p.tokoh.find(c => c.name.toLowerCase() === String(n).toLowerCase());
  // Tokoh yang suaranya dipakai untuk satu baris. Narator meminjam suara tokoh penceritanya bila ada.
  S.pengisi = (p, siapa) => { const n = siapa === 'Narator' ? p.pencerita : siapa; return n ? S.tokoh(p, n) : undefined; };

  S.CONTOH = `# Balik jendela, malam
Bu Ratmi (sinis, kipas-kipas): Loh, Sari bawa apa malam-malam?
Bu Ratmi (kaget, tutup mulut): Itu kan rantang hijauku!

# Jalan kampung, siang
Hadir: Bu Wati, Bu Ratmi, Pak Darmo, Sari
Bu Ratmi (sinis, berbisik): Rantangku hilang tiga hari, Bu Wati
Bu Wati (kaget): Astaga, siapa yang tega?
Bu Ratmi (sinis, kipas-kipas): Itu, yang jalan sambil nunduk
Sari (bingung, masuk): Maksudnya saya, Bu?
Bu Ratmi (marah, tolak pinggang): Semalam kamu bawa ke mana?
Sari (menahan tangis, dekap): Saya nggak bisa bilang, Bu
Pak Darmo (bingung): Kenapa nggak bisa, Sari?
Sari (sedih, keluar): Permisi, saya pulang dulu

# Teras rumah, sore
Hadir: Sari, Nenek Ijah
Sari (senang, rantang, masuk, beri Nenek Ijah): Nek, ini makan siangnya
Nenek Ijah (senang): Masakanmu selalu habis, Nak
Nenek Ijah (bingung, amplop, beri Sari): Tapi surat di dasarnya ini buat siapa?
Sari (kaget): Surat apa, Nek?
Narator: Rantang itu ternyata tidak pernah benar-benar kosong`;

  // Tokoh video contoh selalu memakai rupa bawaannya.
  const bawaan = () => S.TOKOH_AWAL.map(c => { const o = Object.assign({}, c, { aks: c.aks.slice(), asal: {} }); for (const k of S.RUPA || []) o.asal[k] = 'p'; return [c.name.toLowerCase(), o]; });
  S.proyekBaru = (teks) => S.lengkapiTokoh({ v: 1, judul: teks ? 'Tanpa judul' : 'Rantang hijau yang hilang', seri: teks ? '' : 'Rumah Nomor 7', episode: 1, akhir: teks ? '' : 'bersambung', irama: 3, bentuk: teks ? '' : 'cerita', akun: '@kele.dev', musik: teks ? 'hangat' : 'tegang', volMusik: .5, tempo: 1, gayaVisual: '2d', peringatan: '', tokoh: [], adegan: S.bacaNaskah(teks || S.CONTOH).adegan.map(a => teks ? a : Object.assign(a, { tempat: S.tempatDari(a.latar) })) }, teks || !S.tebakTokoh ? null : Object.fromEntries(bawaan()));

  // Proyek contoh gaya Kartun 3D Konyol (narator tunggal parodi peringatan).
  S.proyekKonyol = () => {
    const b = (teks, aksi, prop3d, efek) => barisBaru({ siapa: 'Narator', teks, aksi: aksi || '', prop3d: prop3d || '', efek: efek || '' });
    const adegan = [
      {
        latar: 'Kamar', waktu: 'malam', hadir: ['Ujang'],
        baris: [
          b('Jangan pernah tidur dengan posisi pristel, walaupun terasa paling nyaman di dunia.', 'pristel'),
          b('Pada suatu malam, Ujang tertidur dengan kepala di bantal, pantat ke langit, dan kaki melayang.', 'berdiri'),
          b('Posisi tidurnya terlalu tidak masuk akal untuk akal sehat manusia.', 'pristel'),
          b('Tepat pukul dua belas malam, gravitasi melihatnya, lalu kebingungan.', 'pristel', 'jam12', 'detak'),
          b('Mana atas? Mana bawah?', 'pristel', 'tanya', 'tanya'),
          b('Karena tidak sanggup menghitung, gravitasi pun memutuskan resign.', 'melayang', 'resign', 'gores')
        ]
      },
      {
        latar: 'Kamar', waktu: 'siang', hadir: ['Ujang', 'Pak RT', 'Istri Ujang', 'Tukang Bubur'],
        baris: [
          b('Pagi harinya, Ujang terbangun menempel di plafon.', 'plafon', '', 'dentum'),
          b('Bukan cuma dia. Kulkas, motor, bahkan tukang bubur beserta gerobaknya ikut melayang.', 'plafon', 'gerobak'),
          b('Warga satu kampung panik melihat ruang kamar penuh kendaraan.', 'panik', 'kulkas'),
          b('Pak RT mencoba menegur Ujang, tetapi suaranya ikut terbang sebelum sampai.', 'tegur', 'gelembung'),
          b('Satu-satunya cara mengembalikan gravitasi adalah mengulang posisi tidur itu, persis sama.', 'mikir')
        ]
      },
      {
        latar: 'Kamar', waktu: 'malam', hadir: ['Ujang'],
        baris: [
          b('Ujang mencobanya selama tujuh malam berturut-turut.', 'pristel', 'bulan7'),
          b('Di malam kedelapan, ia akhirnya berhasil.', 'berhasil', 'cincin', 'kilau')
        ]
      },
      {
        latar: 'Kamar', waktu: 'siang', hadir: ['Ujang', 'Istri Ujang'],
        baris: [
          b('Gravitasi akhirnya kembali! Sayangnya, hanya untuk benda.', 'plafon', 'gerobak'),
          b('Sampai hari ini, istrinya masih mengikat Ujang di tiang jemuran, supaya tidak terbang ke kecamatan sebelah.', 'terikat', 'jemuran', 'drum')
        ]
      }
    ];
    const tokoh = [
      { name: 'Ujang', jenis: 'L', usia: 'dewasa', rambut: 'pendek', warnaRambut: '#231c24', baju: 'kaos', warna: '#9ab0c7', warna2: '#dfe9f3', bawah: 'celana', warnaBawah: '#1f1e26', kulit: '#d9a47e', aks: [], teks: '#ffd84d', nada: 1, tinggi: 1, suara: 'mainan', suaraApi: 'Achird', gaya: 'polos, bengong' },
      { name: 'Pak RT', jenis: 'L', usia: 'paruh', rambut: 'peci', warnaRambut: '#231c24', baju: 'kemeja', warna: '#d97634', warna2: '#fff3dc', bawah: 'celana', warnaBawah: '#22222a', kulit: '#d49d75', aks: [], teks: '#ffb86b', nada: .85, tinggi: 1, suara: 'mainan', suaraApi: 'Orus', gaya: 'tegas, sok bijak' },
      { name: 'Istri Ujang', jenis: 'P', usia: 'dewasa', rambut: 'panjang', warnaRambut: '#231c24', baju: 'kaos', warna: '#d94d7a', warna2: '#ffd9e6', bawah: 'rok', warnaBawah: '#6b3e7c', kulit: '#e0af8c', aks: ['lentik'], teks: '#ff8fa3', nada: 1.45, tinggi: .95, suara: 'mainan', suaraApi: 'Kore', gaya: 'kesal, tegas' },
      { name: 'Tukang Bubur', jenis: 'L', usia: 'paruh', rambut: 'pendek', warnaRambut: '#2a2430', baju: 'kaos', warna: '#dfe3e8', warna2: '#9aa3b0', bawah: 'celana', warnaBawah: '#22222a', kulit: '#cf966e', aks: ['kumis'], teks: '#b7e4c7', nada: .92, tinggi: .98, suara: 'mainan', suaraApi: 'Alnilam', gaya: 'panik' }
    ];
    for (const a of adegan) a.tempat = S.tempatDari(a.latar);
    return { v: 1, judul: 'Jangan Pernah Tidur Pristel', seri: '', episode: 1, akhir: '', irama: 3, bentuk: 'cerita', akun: '', musik: 'lucu', volMusik: .42, volEfek: .6, tempo: 1.05, nadaNarator: 1.08, suaraNarator: 'mainan', suaraNaratorApi: 'Aoede', gayaNarator: 'narator dokumenter serius tapi konyol, datar dan meyakinkan', gayaVisual: '3d', peringatan: 'ADEGAN KARTUN • JANGAN DITIRU', tokoh, adegan };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
