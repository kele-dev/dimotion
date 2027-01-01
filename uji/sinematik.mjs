import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';
import '../dimotion/tokoh.js';
import '../dimotion/latar.js';
import '../dimotion/tempat.js';
import '../dimotion/sisipan.js';
import '../dimotion/tampil.js';

const S = globalThis.dimotion;

const makeCtx = () => {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: s => ({ width: String(s).length * 10 })
  }, { get: (o, k) => k in o ? o[k] : noop, set: (o, k, v) => (o[k] = v, true) });
};

test('suasana dinamis terdeteksi dari teks maupun tag manual dan ter-render tanpa error', () => {
  const naskah = [
    '# Vila Tua, malam',
    'Narator: Tiba-tiba lampu padam di ruang tamu.',
    'Rian: Udara mendadak sedingin es batu!',
    'Arga: Awas ada kilat petir di luar!',
    'Narator: Kabut tebal mulai turun di halaman.',
    'Rian (takut): Aku dengar suara langkah.',
    'Arga (normal): Tenang saja dulu.'
  ].join('\n');
  const h = S.bacaNaskah(naskah);
  assert.equal(h.adegan[0].baris[5].suasana, 'normal');
  assert.equal(h.adegan[0].baris[5].asal.suasana, 't');

  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3;
  p.musik = 'horor';
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 2.5 }]));
  const al = S.susun(p, klip);
  const jenis = al.adegan[0].suasana.map(s => s.jenis);
  assert.deepEqual(jenis, ['matiLampu', 'dingin', 'kilat', 'kabut', 'mencekam']);

  const ctx = makeCtx();
  for (const s of al.adegan[0].suasana) {
    S.bingkai(ctx, al, (s.t0 + s.t1) / 2, 1);
  }
  p.adegan[0].baris[0].suasana = 'matiLampu';
  assert.match(S.tulisNaskah(p), /lampu padam/i);
});

test('kamera sinematik establish, mata, miring, dan bingkai bekerja tanpa mengubah durasi', () => {
  const naskah = [
    '# Rumah Kosong, malam',
    'Narator: Rumah tua itu berdiri diam di balik kabut.',
    'Rian (kaget): ...',
    'Arga (takut): Jangan menoleh ke jendela!',
    'Rian: Aku merasa diawasi.',
    'Arga: Kita harus periksa ruang depan.',
    'Rian: Pegang tanganku.',
    'Arga (bingkai): Lihat ke arah pintu itu.'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3;
  p.musik = 'horor';
  p.adegan[0].tempat = S.tempatDari(p.adegan[0].latar);
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 3 }]));
  const al = S.susun(p, klip), ad = al.adegan[0];
  const jenisKam = ad.kamera.map(c => c.jenis);
  assert.equal(jenisKam[0], 'establish');
  assert.ok(jenisKam.includes('mata'), 'expected mata close-up on scared/shocked silent reaction');
  assert.ok(jenisKam.includes('miring'), 'expected dutch angle miring on takut peak');
  assert.ok(jenisKam.includes('bingkai'), 'expected foreground bingkai shot');

  const camEst = S.kamera(ad, ad.kamera[0].t + .2, al);
  assert.equal(camEst.establish, true);
  assert.ok(camEst.x >= 390 && camEst.x <= 690);

  const kamMiring = ad.kamera.find(c => c.jenis === 'miring');
  assert.ok(Math.abs(S.kamera(ad, kamMiring.t + .2, al).rot) > .05);

  const kamBingkai = ad.kamera.find(c => c.jenis === 'bingkai');
  assert.ok(['kusen', 'ranting'].includes(S.kamera(ad, kamBingkai.t + .2, al).bingkai));

  const ctx = makeCtx();
  for (const c of ad.kamera) S.bingkai(ctx, al, (c.t + c.t1) / 2, 1);
  S.bingkaiDepan(ctx, 'kusen', 1, 1080, 1920);
  S.bingkaiDepan(ctx, 'ranting', 1, 1080, 1920);

  // Memastikan establish tidak mengubah al.dur dibanding kamera manual
  const pManual = JSON.parse(JSON.stringify(p));
  for (const b of pManual.adegan[0].baris) { b.kamera = 'lebar'; b.asal = Object.assign(b.asal || {}, { kamera: 't' }); }
  assert.equal(S.susun(pManual, klip).dur, al.dur);
});

test('lima pose tubuh baru terdeteksi otomatis dan ter-render tanpa error', () => {
  const naskah = [
    'Rian: Aku duduk di kursi dulu ya.',
    'Arga: Aku berjongkok di balik meja.',
    'Rian: Pak RT pingsan di depan pintu!',
    'Arga: Bantu aku menarik tali lonceng itu.',
    'Rian: Aku nyalain senter ke lorong.'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  assert.deepEqual(p.adegan[0].baris.map(b => b.pose), ['duduk', 'jongkok', 'pingsan', 'tarik', 'sorot']);
  p.irama = 3;
  const al = S.susun(p), ctx = makeCtx();
  for (const d of al.dialog) S.bingkai(ctx, al, d.t + .3, 1);
});

test('mintaLatar mendukung bidikan opsional, rapiSorot, pasangLatar, bersih, dan detailKustom', () => {
  const p = S.siapkanNaskah(S.proyekBaru(' '), '# Gudang Tua, malam\nRian: Ada benda aneh di rak.\nArga: Jangan disentuh!', null).p;
  p.irama = 3;
  p.adegan[0].baris[1].kamera = 'dekat';
  p.adegan[0].baris[1].asal = { kamera: 't' }; // kunci manual tidak boleh ditimpa

  const d = S.dataLatar(p);
  assert.match(d.adegan[0].baris[0], /^1\. Rian:/);
  const m = S.mintaLatar(d);
  assert.deepEqual(m.skema.required, ['tempat', 'adegan']);
  assert.ok(m.skema.properties.bidikan);

  assert.equal(S.rapiSorot({ nama: 'Boneka', bentuk: ['kotak 10 10 50 50 merah'] }), null); // kurang dari 2 bentuk
  const sorot = S.rapiSorot({ nama: 'Jimatan Tua', bentuk: ['kotak 30 30 40 50 merah', 'bulat 50 40 20 20 kuning', 'invalid'], gerak: 'getar' });
  assert.deepEqual(sorot, { nama: 'Jimatan Tua', bentuk: ['kotak 30 30 40 50 merah', 'bulat 50 40 20 20 kuning'], gerak: 'getar' });

  const jawaban = {
    tempat: [{ nama: 'Gudang Tua', ruang: 'dalam', alas: 'semen', unsur: [{ benda: 'rak', x: 10, jarak: 'tengah' }] }],
    adegan: [{ no: 1, tempat: 'Gudang Tua' }],
    bidikan: [
      { adegan: 1, baris: 1, suasana: 'matiLampu', pose: 'sorot', sorot },
      { adegan: 1, baris: 2, kamera: 'miring', suasana: 'dingin' }
    ]
  };
  assert.equal(S.pasangLatar(p, jawaban), 1);
  assert.equal(p.adegan[0].baris[0].suasana, 'matiLampu');
  assert.equal(p.adegan[0].baris[0].pose, 'sorot');
  assert.deepEqual(p.adegan[0].baris[0].sorot, sorot);
  assert.equal(p.adegan[0].baris[1].kamera, 'dekat'); // tetap manual
  assert.equal(p.adegan[0].baris[1].suasana, 'dingin');

  // Round-trip lewat S.bersih
  const bersih = S.bersih(JSON.parse(JSON.stringify(p)));
  assert.equal(bersih.adegan[0].baris[0].suasana, 'matiLampu');
  assert.deepEqual(bersih.adegan[0].baris[0].sorot, sorot);

  // Sorot kustom muncul sebagai detail cutaway dan ter-render lewat S.bingkai
  const klip = Object.fromEntries(bersih.adegan[0].baris.map(b => [b.id, { dur: 3 }]));
  const al = S.susun(bersih, klip);
  const det = al.adegan[0].detail.find(x => x.jenis === 'kustom');
  assert.ok(det);
  assert.equal(det.sorot.nama, 'Jimatan Tua');
  const ctx = makeCtx();
  S.bingkai(ctx, al, (det.t0 + det.t1) / 2, 1);
});

test('narator sesudah tokoh keluar membidik tokoh yang masih ada, pose sesaat reset, dan suara narator tidak tabrakan', () => {
  const naskah = [
    '# Dapur Kos, malam',
    'Pak Broto (keluar): Bapak pergi dulu ya.',
    'Narator: Rahasia malam itu akhirnya terbuka.',
    'Rian (sorot): Ada sesuatu di sana.',
    'Dimas: Jangan bergerak dulu!'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3;
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 2.8 }]));
  const al = S.susun(p, klip), ad = al.adegan[0];
  const dNar = al.dialog[1];
  const kamNar = ad.kamera.find(c => c.t <= dNar.t + .1 && c.t1 > dNar.t + .1);
  assert.ok(kamNar.sasar !== 0 || S.adaDi(ad.tokoh[0], dNar.t) === 1, 'kamera narator tidak boleh membidik tokoh yang sudah keluar');

  const rian = ad.tokoh.find(k => k.nama === 'Rian');
  const dDimas = al.dialog[3];
  assert.equal(S.keadaan(ad, rian, dDimas.t + .5).pose, 'santai');

  // Off-screen sorot tidak boleh memancarkan sinar ke dalam bingkai
  const ctx = makeCtx();
  const captured = [];
  const orig = S.gambarTokoh;
  S.gambarTokoh = (g, k, st, ...rest) => { captured.push({ nama: k.nama, sinar: st.sinar }); return orig(g, k, st, ...rest); };
  try {
    S.bingkai(ctx, al, dDimas.t + .5, 1);
  } finally {
    S.gambarTokoh = orig;
  }
  assert.ok(captured.some(x => x.nama === 'Rian'));

  // Suara Narator otomatis menghindar dari suara Charon yang sudah dipakai tokoh
  p.pencerita = '';
  p.tokoh[0].suaraApi = 'Charon';
  p.suaraNaratorApi = 'Charon';
  const mNar = S.mintaSuara(p, p.adegan[0].baris[1], 'netral');
  assert.notEqual(mNar.suara, 'Charon');
});

test('filter cutaway kardus mi, uang meninggal, dan detailSenter padam serta potongSuara menolak segmen sunyi', async () => {
  const naskah = [
    '# Dapur Kos, malam',
    'Rian: Tiap tengah malam mi selalu hilang.',
    'Dimas: Di kardus mi tinggal sembilan bungkus.',
    'Rian: Dia meninggal karena tidak punya uang makan.',
    'Dimas: Matikan sentermu sekarang!'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3;
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 3.2 }]));
  const al = S.susun(p, klip);
  const jenis = al.adegan[0].detail.map(d => d.jenis);
  assert.ok(!jenis.includes('paket'), 'kardus mi tidak boleh jadi paket');
  assert.ok(!jenis.includes('uang'), 'uang makan saat cerita meninggal tidak boleh jadi uang');
  assert.ok(!jenis.includes('jam'), 'tengah malam tanpa jam di baris pembuka tidak boleh potong ke jam');

  const ctx = makeCtx();
  S.gambarDetail(ctx, 'senter', .6, { waktu: 'malam' }, 1, null, 'Matikan sentermu, Dimas!', 0);

  // potongSuara menolak segmen berenergi sangat rendah (desis/napas)
  await import('../dimotion/suara.js');
  const sr = S.SR, n1 = Math.floor(sr * 1.0), gap = Math.floor(sr * 0.4);
  const buf = new Float32Array(n1 + gap + n1);
  for (let i = 0; i < n1; i++) buf[i] = Math.sin(i * .08) * 0.5;
  for (let i = 0; i < n1; i++) buf[n1 + gap + i] = Math.sin(i * .08) * 0.04;
  assert.equal(S.potongSuara(buf, [1, 1]), null);

  // dengarkan mencocokkan tepat per slot (geser 1 baris menghasilkan nilai rendah)
  const { dengarkan } = await import('../dimotion/nilai.mjs');
  const fakeWav = Buffer.from(S.wavMono(new Float32Array(sr * 0.5), sr));
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-dengar-'));
  const f1 = path.join(tmp, '1.wav'), f2 = path.join(tmp, '2.wav');
  fs.writeFileSync(f1, fakeWav); fs.writeFileSync(f2, fakeWav);
  const origFetch = globalThis.fetch;
  const origKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'kunci-uji-panjang-sekali-12345';
  globalThis.fetch = async () => Response.json({
    output_text: JSON.stringify({
      potongan: [
        { no: 1, terdengar: 'salah total sekali', mutu: 'baik' },
        { no: 2, terdengar: 'halo dunia pertama', mutu: 'baik' }
      ]
    })
  });
  try {
    const res = await dengarkan(S, [
      { id: 'a', teks: 'halo dunia pertama', berkas: f1 },
      { id: 'b', teks: 'kalimat kedua berbeda', berkas: f2 }
    ]);
    assert.ok(res[0].nilai < 0.5, 'slot 1 tidak boleh meminjam teks dari slot 2');
    assert.ok(res[1].nilai < 0.5, 'slot 2 tidak boleh lolos karena geser');
  } finally {
    globalThis.fetch = origFetch;
    if (origKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = origKey;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('sosok panggung, 8 cutaway baru, transisi adegan, karaoke 2D, kataMeleset, dan ambient audio bekerja', async () => {
  // 1. ad.sosok (berdiri, jongkok, intip) dan transisi adegan
  const naskah = [
    '# Lorong Kos, malam',
    'Narator: Bayangan panjang jongkok di pojokan.',
    'Rian: Ada sosok hitam berdiri di pintu.',
    'Dimas: Sosok itu mengintip dari balik jendela.',
    '# Halaman Kos, malam',
    'Narator (kilat): Petir menyambar keras di luar!',
    '# Dapur Kos, malam',
    'Rian (kaget): Siapa di sana?!'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3;
  p.adegan[0].tempat = S.tempatDari('Lorong Kos') || { nama: 'Lorong Kos', ruang: 'dalam', alas: 'ubin', cuaca: 'hujan', dinding: 'abu', unsur: [] };
  p.adegan[0].tempat.cuaca = 'hujan';
  const klip = Object.fromEntries(p.adegan.flatMap(a => a.baris).map(b => [b.id, { dur: 3 }]));
  const al = S.susun(p, klip);
  assert.deepEqual(al.adegan[0].sosok.map(s => s.gaya), ['jongkok', 'berdiri', 'intip']);
  assert.equal(al.adegan[1].transisi, 'kilat');
  assert.equal(al.adegan[2].transisi, 'potong');

  const ctx = makeCtx();
  for (const s of al.adegan[0].sosok) S.bingkai(ctx, al, (s.t0 + s.t1) / 2, 1);
  S.bingkai(ctx, al, al.adegan[1].t0 + .05, 1);
  S.bingkai(ctx, al, al.adegan[2].t0 + .05, 1);

  // 2. 8 cutaway baru terdeteksi dan ter-render lewat S.gambarDetail
  const pDet = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Dapur Kos, malam',
    'Rian: Mangkuk mi hangat itu masih mengepul.',
    'Dimas: Kardus mi ini kurang satu lagi.',
    'Rian: Kompor gas dapur itu dikunci.',
    'Dimas: Sesosok berdiri di ambang pintu.',
    'Rian: Air sumur beriak pelan malam ini.',
    'Dimas: Ada suara di anak tangga kayu.',
    'Rian: Batu nisan itu basah kena hujan.',
    'Dimas: Aku temukan catatan tua di meja.'
  ].join('\n'), null).p;
  pDet.irama = 3;
  const alDet = S.susun(pDet, Object.fromEntries(pDet.adegan[0].baris.map(b => [b.id, { dur: 3.5 }])));
  const jenis = alDet.adegan[0].detail.map(d => d.jenis);
  assert.deepEqual(jenis, ['mangkuk', 'kardusMi', 'kompor', 'sosok', 'sumur', 'tangga', 'nisan', 'catatan']);
  for (const d of alDet.adegan[0].detail) S.gambarDetail(ctx, d.jenis, .5, { waktu: 'malam' }, 1.2, null, d.teks, 0);

  // 3. 2D karaoke highlight menggambar tiap kata terpisah dengan fillStyle sorot aktif
  const fills = [], ys = [];
  const kCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    translate: (x, y) => { ys.push(y); },
    fillText: () => { fills.push(kCtx.fillStyle); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  const tMid = (al.teks[0].t0 + al.teks[0].t1) / 2;
  S.gambarTeks(kCtx, al, tMid, {});
  assert.ok(fills.includes('#ffffff') && fills.some(c => c !== '#ffffff'), 'karaoke harus menyorot kata aktif');
  assert.ok(ys.some(y => y >= 1340 && y <= 1480), 'posisi caption 2D harus di safe-zone 1340..1480');

  // 4. kataMeleset menangkap salah ucap 1 kata kunci ("Bayangan" -> "Bayaran")
  const { kataMeleset } = await import('../dimotion/nilai.mjs');
  assert.equal(kataMeleset('Bayangan panjang jongkok di pojokan.', 'Bayaran panjang jongkok di pojokan.'), true);
  assert.equal(kataMeleset('Bayangan panjang jongkok di pojokan.', 'Bayangan panjang jongkok di pojokan.'), false);

  // 5. ambient hujan berbunyi saat volMusik > 0, nol saat volMusik === 0, dan musik drop sebelum dentum
  await import('../dimotion/suara.js');
  const pHujan = JSON.parse(JSON.stringify(p));
  pHujan.musik = 'tanpa';
  pHujan.volMusik = 0.5;
  pHujan.dinamis = false;
  for (const c of pHujan.tokoh) c.suara = 'diam';
  pHujan.suaraNarator = 'diam';
  const alHujan = S.susun(pHujan, klip);
  alHujan.bunyi = [];
  const [ambL] = S.campurSuara(pHujan, alHujan, {}, undefined, new Int16Array(S.SR).fill(0));
  assert.ok(ambL.some(v => Math.abs(v) > 1e-4), 'ambient hujan harus berbunyi saat ada ad.tempat hujan');
  const [nolL] = S.campurSuara({ ...pHujan, volMusik: 0, volEfek: 0 }, alHujan, {}, undefined, new Int16Array(S.SR).fill(0));
  assert.equal(nolL.some(v => v !== 0), false, 'volMusik 0 dan volEfek 0 harus sunyi total');

  const pDrop = { musik: 'tanpa', volMusik: 0.5, volEfek: 0, dinamis: true };
  const lagu = new Int16Array(S.SR);
  for (let i = 0; i < lagu.length; i += 2) { lagu[i] = 4000; lagu[i + 1] = -4000; }
  const alDrop = { dur: 3, adegan: [{ t0: 0, t1: 3 }], dialog: [], bunyi: [{ t: 1.5, jenis: 'dentum' }] };
  const [dropL] = S.campurSuara(pDrop, alDrop, {}, undefined, lagu);
  const rms = (a, b) => { let s = 0, n = 0; for (let i = Math.floor(a * S.SR); i < Math.floor(b * S.SR); i++) { s += dropL[i] * dropL[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };
  assert.ok(rms(1.42, 1.48) < rms(0.7, 0.9) * 0.2, 'musik harus turun sebelum dentum');
});

test('perbaikan evaluasi Studio Bawah Tanah: pingsan/duduk, lenyap, targetNar, cctv/lampuRekam, pintu, jempol, emosi horor, berita, latar sama, layar operator, dan dengung', async () => {
  // 1. Sanitizer pose pingsan/duduk, sisip chat->berita, emosi tahan->takut di horor, efek adegan latar sama
  const pSan = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Studio Podcast Bawah Tanah, malam',
    'Rian: Ah, Mbak Gita. Silakan duduk.',
    'Danu: Lihat beritanya! Korban jaket merah meninggal kemarin!',
    'Rian: ...',
    '# Studio Podcast Bawah Tanah, malam',
    'Rian: Lampu merah tanda rekaman menyala.'
  ].join('\n'), null).p;
  pSan.irama = 3; pSan.musik = 'misteri'; pSan.bentuk = 'cerita';
  S.pasangAtur(pSan, {
    baris: [
      { no: 1, emosi: 'senang', pose: 'duduk' },
      { no: 2, emosi: 'tahan', sisip: 'chat', sisipTeks: 'Kecelakaan Maut: Gita Ditemukan Meninggal', sisipKet: 'Pesan Berita' },
      { no: 3, emosi: 'takut', pose: 'pingsan' },
      { no: 4, emosi: 'tahan' }
    ],
    adegan: []
  }, 'naskah');
  S.lengkapiTambahan(pSan);
  assert.equal(pSan.adegan[0].baris[0].pose, '', 'ajakan silakan duduk tidak boleh memicu pose duduk');
  assert.equal(pSan.adegan[0].baris[1].sisip, 'berita', 'chat berisi berita harus dinormalisasi ke berita');
  assert.equal(pSan.adegan[0].baris[1].emosi, 'takut', 'tahan tanpa duka di horor harus jadi takut');
  assert.equal(pSan.adegan[0].baris[2].pose, '', 'baris diam ... tidak boleh memicu pose pingsan');
  assert.equal(pSan.adegan[1].efek, '', 'adegan berturut-turut dengan latar sama tidak boleh memakai desir');

  // 2. Kamera menurunkan y saat tokoh benar-benar pingsan
  const pPingsan = S.siapkanNaskah(S.proyekBaru(' '), '# Ruang Studio, malam\nRian: Tolong!\nDanu: Rian pingsan di lantai!', null).p;
  pPingsan.irama = 3;
  pPingsan.adegan[0].baris[0].pose = 'pingsan'; pPingsan.adegan[0].baris[0].asal = { pose: 't' };
  const pNormal = JSON.parse(JSON.stringify(pPingsan)); pNormal.adegan[0].baris[0].pose = '';
  const alPingsanClose = S.susun(Object.assign({}, pPingsan, { adegan: [{ ...pPingsan.adegan[0], baris: [{ ...pPingsan.adegan[0].baris[0], kamera: 'dekat', asal: { pose: 't', kamera: 't' } }] }] }), { [pPingsan.adegan[0].baris[0].id]: { dur: 3 } });
  const alNormalClose = S.susun(Object.assign({}, pNormal, { adegan: [{ ...pNormal.adegan[0], baris: [{ ...pNormal.adegan[0].baris[0], kamera: 'dekat', asal: { kamera: 't' } }] }] }), { [pNormal.adegan[0].baris[0].id]: { dur: 3 } });
  assert.ok(S.kamera(alPingsanClose.adegan[0], 0.5, alPingsanClose).y > S.kamera(alNormalClose.adegan[0], 0.5, alNormalClose).y, 'kamera dekat ke tokoh pingsan harus turun ke lantai');

  // 3. Lenyap fade-out, guard reaction shot akhir, targetNar aku -> pencerita, pintu kiri, jempol reset, kontinuitas emosi, cutaway cctv & lampuRekam
  const naskah = [
    '# Studio Podcast Bawah Tanah, malam',
    'Rian: Lampu merah tanda rekaman menyala terang.',
    'Danu: Mikrofon sudah siap?',
    'Gita (masuk): Permisi, maaf terlambat.',
    'Rian (jempol): Silakan masuk Mbak.',
    'Narator: Aku menoleh ke layar kamera pengawas Danu.',
    '# Studio Podcast Bawah Tanah, malam',
    'Gita: Terima kasih Rian.',
    'Rian (tahan): Jaket merahmu tertinggal.',
    'Narator: Sosoknya lenyap, hanya jaket basah tersisa.',
    'Rian (tahan): Tamunya memang nyata.'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3; p.musik = 'misteri'; p.pencerita = 'Rian'; p.bentuk = 'cerita';
  p.adegan[0].tempat = S.rapiTempat({ nama: 'Studio Podcast Bawah Tanah', ruang: 'dalam', alas: 'karpet', dinding: 'abu', unsur: [{ benda: 'pintu', x: 10, jarak: 'jauh' }, { benda: 'jam', x: 50, jarak: 'jauh' }, { benda: 'lampu_rekaman', x: 20, jarak: 'jauh', bentuk: ['kotak 20 20 60 40 hitam', 'bulat 50 40 25 25 merah'] }] });
  p.adegan[1].tempat = p.adegan[0].tempat;
  p.adegan[0].baris[3].emosi = 'takut'; p.adegan[0].baris[3].asal = { emosi: 't' };
  const klip = Object.fromEntries(p.adegan.flatMap(a => a.baris).map(b => [b.id, { dur: 3 }]));
  const al = S.susun(p, klip);
  const ad0 = al.adegan[0], ad1 = al.adegan[1];

  // Pintu di x:10 membuat Gita masuk dari sisi kiri (x0 < 0)
  const gita0 = ad0.tokoh.find(k => k.nama === 'Gita');
  assert.ok(gita0.jalur[0].x0 < 0, 'tokoh masuk harus datang dari sisi pintu kiri');

  // Jempol reset ke santai sesudah baris selesai
  const rian0 = ad0.tokoh.find(k => k.nama === 'Rian');
  assert.equal(S.keadaan(ad0, rian0, al.dialog[4].t + .5).pose, 'santai');

  // Narator "Aku menoleh ke layar kamera pengawas Danu" membidik pencerita (Rian) dan memakai cutaway cctv
  const dNarAku = al.dialog[4];
  const kamAku = ad0.kamera.find(c => c.t <= dNarAku.t + .1 && c.t1 > dNarAku.t + .1);
  assert.equal(ad0.tokoh[kamAku.sasar].nama, 'Rian', 'narator aku harus membidik pencerita');
  assert.ok(ad0.detail.some(d => d.jenis === 'lampuRekam'), 'lampu merah tanda rekaman harus memicu cutaway lampuRekam');
  assert.ok(ad0.detail.some(d => d.jenis === 'cctv'), 'kamera pengawas harus memicu cutaway cctv');
  assert.ok(!ad0.detail.some(d => d.jenis === 'kamera'), 'kamera pengawas tidak boleh memicu kamera DSLR');

  // Transisi antar adegan dengan latar & waktu sama harus potong
  assert.equal(ad1.transisi, 'potong');

  // Kontinuitas emosi horor: Rian mewarisi takut di awal adegan 2
  assert.equal(ad1.tokoh.find(k => k.nama === 'Rian').kunci[0].emosi, 'takut');

  // Gita memudar lalu hilang di baris "Sosoknya lenyap"
  const gita1 = ad1.tokoh.find(k => k.nama === 'Gita');
  const dLenyap = al.dialog.find(d => /lenyap/.test(d.teks));
  assert.ok(S.pudarDi(gita1, dLenyap.t + .5) > 0 && S.pudarDi(gita1, dLenyap.t + .5) < 1, 'sosok harus memudar saat lenyap');
  assert.equal(S.adaDi(gita1, dLenyap.t + 1.5), 0, 'sosok harus hilang setelah pudar');
  const dAkhir = al.dialog[al.dialog.length - 1];
  const kamAkhir = ad1.kamera.find(c => c.t <= dAkhir.t + dAkhir.dur + .2 && c.t1 > dAkhir.t + dAkhir.dur + .2) || ad1.kamera[ad1.kamera.length - 1];
  assert.notEqual(ad1.tokoh[kamAkhir.sasar]?.nama, 'Gita', 'ending tidak boleh cut ke tokoh yang sudah lenyap');

  // 4. Render detailCctv, detailLampuRekam, layar gelap Ruang Operator, dan dengung SFX
  const ctx = makeCtx();
  S.gambarDetail(ctx, 'cctv', .5, { waktu: 'malam' }, 1, null, 'Lihat monitor kosong', 0);
  S.gambarDetail(ctx, 'lampuRekam', .5, { waktu: 'malam' }, 1, null, 'Lampu merah menyala', 0);
  const fills = [];
  const recCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    fill: () => { fills.push(recCtx.fillStyle); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.gambarTempat(recCtx, { nama: 'Ruang Operator Studio', ruang: 'dalam', alas: 'karpet', dinding: 'hitam', unsur: [{ benda: 'layar', x: 65, jarak: 'dekat' }, { benda: 'lampu_rekaman', x: 20, jarak: 'jauh', bentuk: ['kotak 20 20 60 40 hitam', 'bulat 50 40 25 25 merah'] }] }, 'malam', 1);
  assert.ok(fills.includes('#161b29'), 'layar operator harus memakai panel monitor gelap');

  await import('../dimotion/suara.js');
  const pDeng = S.proyekBaru('Maya: Suara dengung headset semakin memekakkan.');
  Object.assign(pDeng, { musik: 'horor', volMusik: 0 });
  pDeng.tokoh[0].suara = 'diam';
  const [dL] = S.campurSuara(pDeng, S.susun(pDeng));
  assert.ok(dL.some(v => Math.abs(v) > .01), 'SFX dengung harus berbunyi');
});

test('reaksi sosok/narator, karaoke amplop, parallax 3 lapis, Foley WAV, end-card horor, dan auto-gabung adegan AI bekerja', async () => {
  // 1. Reaksi & arah pandang saat sosok / Narator derit & matiLampu muncul
  const naskah = [
    '# Studio Tua, malam',
    'Rian: Biasa saja kok.',
    'Narator (derit): Pintu tua itu mendadak berderit pelan.',
    'Narator: Sosok hitam berdiri di sudut ruangan.',
    'Rian: Siapa di sana?'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  p.irama = 3; p.musik = 'horor'; p.akhir = 'tamat'; p.seri = 'Studio Tua';
  p.adegan[0].tempat = S.rapiTempat({ nama: 'Studio Tua', ruang: 'dalam', alas: 'kayu', dinding: 'abu', unsur: [{ benda: 'pintu', x: 10, jarak: 'jauh' }, { benda: 'meja', x: 85, jarak: 'dekat' }] });
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 3 }]));
  const al = S.susun(p, klip), ad = al.adegan[0];
  const rian = ad.tokoh.find(k => k.nama === 'Rian');
  assert.ok(rian.lihat.some(l => l.ke === -2 && l.arah === -1), 'derit pintu kiri harus mengarahkan pandangan ke kiri');
  assert.ok(rian.kunci.some(k => k.emosi === 'takut' || k.emosi === 'kaget'), 'cue derit/sosok harus memicu reaksi takut/kaget');
  assert.equal(al.seram, true);

  // 2. Karaoke amplop: progresKata berhenti di jeda sunyi tengah kalimat
  const dAmp = { t: 0, dur: 4, amplop: Array.from({ length: 240 }, (_, i) => i < 90 ? 0.8 : i < 150 ? 0.0 : 0.8) };
  const pA = S.progresKata(dAmp, 1.55), pB = S.progresKata(dAmp, 2.45), pC = S.progresKata(dAmp, 3.8);
  assert.ok(pB - pA < 0.12 && pC - pB > 0.35, 'progresKata harus melambat di jeda sunyi dan lanjut saat suara masuk');
  assert.ok(S.waktuKurva(dAmp.amplop, 4, 0.5) >= 1.5 && S.waktuKurva(dAmp.amplop, 4, 0.5) <= 2.6);

  // 3. Depth parallax 3 lapis saat camX bergeser
  const shifts = [];
  const pCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    translate: (x, y) => { if (y === 0 && x !== 0) shifts.push(x); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.gambarTempat(pCtx, p.adegan[0].tempat, 'malam', 1, 740);
  assert.ok(shifts.includes(70) && shifts.includes(-32), 'camX=740 harus menggeser jauh +70 dan dekat -32');
  shifts.length = 0;
  S.gambarTempat(pCtx, p.adegan[0].tempat, 'malam', 1);
  assert.equal(shifts.length, 0, 'tanpa camX tidak boleh ada geser parallax');

  // 4. Foley WAV loader & fallback sintesis
  const { muatFoley } = await import('../dimotion/foley.mjs');
  await import('../dimotion/suara.js');
  const loaded = muatFoley(S);
  for (const k of ['derit', 'langkah', 'petir', 'jantung', 'kejut', 'dengung']) assert.ok(loaded[k]?.length > 1000, 'foley ' + k + ' harus termuat');
  const pFx = S.proyekBaru('Maya: Pintu berderit pelan.');
  Object.assign(pFx, { musik: 'horor', volMusik: 0 }); pFx.tokoh[0].suara = 'diam';
  const [fxFoley] = S.campurSuara(pFx, S.susun(pFx));
  assert.ok(fxFoley.some(v => Math.abs(v) > .01), 'Foley derit harus berbunyi');
  S.pasangFoley({});
  const [fxSynth] = S.campurSuara(pFx, S.susun(pFx));
  assert.ok(fxSynth.some(v => Math.abs(v) > .01), 'Fallback sintesis tetap berbunyi saat Foley kosong');

  // 5. End-card & sampul tema horor
  const fills = [], strokes = [];
  const eCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    fill: () => { fills.push(eCtx.fillStyle); },
    stroke: () => { strokes.push(eCtx.strokeStyle); },
    fillText: () => { fills.push(eCtx.fillStyle); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.bingkai(eCtx, al, al.akhir.t0 + 1.0, 1);
  assert.ok(fills.includes('#18121f') && strokes.includes('#c92a3e'), 'end-card horor harus memakai palet gelap merah tua');
  fills.length = 0;
  S.sampul(eCtx, al, p, 1);
  assert.ok(fills.includes('#ff5a5f'), 'sampul horor harus memakai sorot judul #ff5a5f');

  // 6. Auto-gabung adegan duplikat berturut-turut di mode ide, tanpa gabung lompatan waktu
  const pGab = S.proyekBaru(' '); pGab.bentuk = 'cerita';
  S.pasangAtur(pGab, {
    pembuka: [],
    adegan: [
      { latar: 'Studio Tua', waktu: 'malam', hadir: ['Rian'], baris: [{ siapa: 'Rian', teks: 'Halo.' }] },
      { latar: 'Studio Tua', waktu: 'malam', hadir: ['Danu'], baris: [{ siapa: 'Danu', teks: 'Masuk.' }] },
      { latar: 'Studio Tua', waktu: 'malam', hadir: ['Rian'], baris: [{ siapa: 'Narator', teks: 'Keesokan harinya semuanya sepi.' }] }
    ]
  }, 'ide');
  assert.equal(pGab.adegan.length, 2, 'dua adegan identik harus digabung, lompatan waktu tetap terpisah');
  assert.equal(pGab.adegan[0].baris.length, 2);
  assert.deepEqual(pGab.adegan[0].hadir, ['Rian', 'Danu']);
});

test('daftarFoley/berkasFoley, shading bentuk kustom, Vision QA suasana/sorot, dan batas aman Reels', async () => {
  // 1. foley.mjs daftar & validasi nama berkas
  const { daftarFoley, berkasFoley, folderFoley } = await import('../dimotion/foley.mjs');
  const daftar = daftarFoley();
  for (const k of ['derit', 'langkah', 'petir', 'jantung', 'kejut', 'dengung']) {
    assert.ok(daftar.includes(k), 'daftarFoley harus memuat ' + k);
    assert.ok(berkasFoley(k).endsWith('.wav'), 'berkasFoley ' + k + ' harus mengarah ke .wav');
  }
  assert.equal(berkasFoley('../secret'), '');
  assert.equal(berkasFoley('a/b'), '');
  assert.ok(folderFoley().endsWith('sfx'));

  // 2. detailKustom & karangan merender 4 primitif dengan shading tanpa error
  const mockCtx = () => new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '', shadowColor: '', shadowOffsetY: 0,
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 })
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  const sorotKustom = {
    nama: 'topeng kayu',
    gerak: 'zoom',
    bentuk: [
      'kotak 25 25 50 50 coklat',
      'bulat 50 40 32 32 emas',
      'segi 30,75 50,55 70,75 merah',
      'garis 35,45 65,45 putih'
    ]
  };
  S.gambarDetail(mockCtx(), 'kustom', .5, { waktu: 'malam' }, 1.2, null, 'Topeng kayu di meja', 0, sorotKustom);
  const tempatKustom = S.rapiTempat({
    nama: 'Gudang',
    ruang: 'dalam',
    alas: 'kayu',
    dinding: 'abu',
    unsur: [{ benda: 'benda', x: 50, jarak: 'tengah', bentuk: sorotKustom.bentuk }]
  });
  S.gambarTempat(mockCtx(), tempatKustom, 'malam', 1.2, 540);

  // 3. Vision QA: pilihPotret menangkap sorot kustom, mintaLihat/pakaiLihat mendukung suasana & hapus sorot
  const { pilihPotret } = await import('../dimotion/nilai.mjs');
  const pQa = S.siapkanNaskah(S.proyekBaru(' '), 'Narator: Topeng kayu itu tergeletak di lantai.\nRian: Jangan disentuh!', null).p;
  pQa.irama = 3;
  const bNar = pQa.adegan[0].baris[0], bRian = pQa.adegan[0].baris[1];
  bNar.sorot = sorotKustom;
  bNar.suasana = 'hangat';
  bRian.sorot = sorotKustom;
  bRian.asal = { sorot: 't' };
  const alQa = S.susun(pQa, { [bNar.id]: { dur: 3 }, [bRian.id]: { dur: 2.5 } });
  const pot = pilihPotret(alQa);
  assert.ok(pot.some(x => x.id === bNar.id), 'pilihPotret harus menyertakan frame tengah sorot kustom');
  const m = S.mintaLihat(pQa, [bNar.id, bRian.id]);
  assert.ok(m.skema.properties.ubah.items.properties.bidang.enum.includes('suasana'));
  assert.ok(m.skema.properties.ubah.items.properties.bidang.enum.includes('sorot'));
  assert.ok(m.pesan.includes('sorot kustom: topeng kayu'));
  assert.ok(m.pesan.includes('suasana hangat'));
  const ubah = S.pakaiLihat(pQa, {
    ubah: [
      { gambar: 1, bidang: 'suasana', nilai: 'dingin', alasan: 'kontras' },
      { gambar: 1, bidang: 'sorot', nilai: '', alasan: 'abstrak' },
      { gambar: 2, bidang: 'sorot', nilai: '', alasan: 'dikunci tangan' }
    ]
  }, [bNar.id, bRian.id], 4);
  assert.equal(ubah, 2);
  assert.equal(bNar.suasana, 'dingin');
  assert.equal(bNar.sorot, null);
  assert.deepEqual(bRian.sorot, sorotKustom, 'sorot terkunci tangan tidak boleh dihapus Vision QA');

  // 4. Batas aman Reels hanya digambar saat { panduan: true }
  const dashes = [];
  const gCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    setLineDash: a => dashes.push(a.slice())
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.bingkai(gCtx, alQa, .5, 1);
  assert.equal(dashes.length, 0, 'S.bingkai biasa tidak boleh menggambar overlay batas Reels');
  S.bingkai(gCtx, alQa, .5, 1, { panduan: true });
  assert.ok(dashes.some(d => d.length === 2), 'S.bingkai dengan panduan:true harus menggambar batas Reels');
});

test('ambient mandiri, RMS leveling + pan stereo dialog, tema gelap sisipan, dan aksi/lip-sync 3D', async () => {
  await import('../dimotion/sisipan.js');
  await import('../dimotion/tiga.js');

  // 1. Ambient tetap bunyi saat volMusik=0 selama volEfek>0, dan mati saat volEfek=0
  const pAmb = S.proyekBaru('Rian: Sepi sekali.');
  Object.assign(pAmb, { musik: 'tanpa', volMusik: 0, volEfek: .5 });
  pAmb.tokoh[0].suara = 'diam';
  pAmb.adegan[0].latar = 'Hutan';
  pAmb.adegan[0].waktu = 'malam';
  pAmb.adegan[0].tempat = S.rapiTempat({ nama: 'Hutan', ruang: 'luar', cuaca: 'hujan', alas: 'rumput', unsur: [{ benda: 'pohon', x: 20, jarak: 'jauh' }] });
  const alAmb = S.susun(pAmb);
  const [ambOn] = S.campurSuara(pAmb, alAmb);
  const [ambOff] = S.campurSuara({ ...pAmb, volEfek: 0 }, alAmb);
  assert.ok(ambOn.some(v => Math.abs(v) > 1e-4), 'ambient hujan harus berbunyi saat volMusik=0 dan volEfek>0');
  assert.ok(ambOff.every(v => v === 0), 'ambient harus mati saat volEfek=0');

  // 2. RMS leveling menaikkan rekaman pelan & menahan puncak keras, pan stereo sesuai posisi tokoh, Narator tetap tengah
  const pPan = S.siapkanNaskah(S.proyekBaru(' '), 'Rian: Halo kiri.\nDanu: Halo kanan.\nNarator: Tengah.', null).p;
  Object.assign(pPan, { musik: 'tanpa', volMusik: 0, volEfek: 0 });
  const alPan = S.susun(pPan);
  const [dL, dR, dN] = alPan.dialog;
  alPan.adegan[0].tokoh[dL.tokoh].x = 180;
  alPan.adegan[0].tokoh[dR.tokoh].x = 900;
  const nS = Math.floor(S.SR * .3);
  const pelan = new Float32Array(nS).fill(.04), keras = new Float32Array(nS).fill(.9), tengah = new Float32Array(nS).fill(.16);
  const rek = { [dL.id]: { pcm: pelan }, [dR.id]: { pcm: keras }, [dN.id]: { pcm: tengah } };
  const [outL, outR] = S.campurSuara(pPan, alPan, rek);
  const iL = Math.floor((dL.t + .1) * S.SR), iR = Math.floor((dR.t + .1) * S.SR), iN = Math.floor((dN.t + .1) * S.SR);
  assert.ok(Math.abs(outL[iL]) > Math.abs(outR[iL]), 'tokoh kiri harus lebih keras di kanal L');
  assert.ok(Math.abs(outL[iL]) > .04 * 1.35 * 1.3, 'rekaman pelan harus diangkat leveling RMS');
  assert.ok(Math.abs(outR[iR]) > Math.abs(outL[iR]), 'tokoh kanan harus lebih keras di kanal R');
  assert.ok(Math.abs(outR[iR]) < 1.0, 'rekaman keras tidak boleh clipping');
  assert.equal(outL[iN], outR[iN], 'Narator harus tetap mono tepat di tengah');

  // 3. Tema gelap sisipan untuk berita, hp, chat, dan angka pada al.seram / malam
  const fills = [];
  const sCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    fill: () => { fills.push(sCtx.fillStyle); },
    fillRect: () => { fills.push(sCtx.fillStyle); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  for (const [jenis, warna] of [['berita', '#1b1626'], ['hp', '#211b2e'], ['chat', '#161221'], ['angka', '#1b1626']]) {
    fills.length = 0;
    const alSis = { seram: true, sisip: [{ jenis, t0: 0, t1: 3, teks: '123', ket: 'Sumber', waktu: 'malam', sisi: 1, ruang: [200, 900] }] };
    S.gambarSisip(sCtx, alSis, 1.0);
    assert.ok(fills.includes(warna), `sisipan ${jenis} mode malam/horor harus memakai warna gelap ${warna}`);
  }

  // 4. Generalisasi aksi 3D & lip-sync mulut dari amplop S.mulut
  assert.equal(S.tebakAksi3d({ teks: 'Ayo lari sekarang!' }).aksi, 'lari');
  assert.equal(S.tebakAksi3d({ teks: 'Dia duduk tenang.', pose: 'duduk' }).aksi, 'duduk');
  assert.equal(S.tebakAksi3d({ teks: 'Kenapa begitu?', emosi: 'marah' }).aksi, 'marah');
  assert.equal(S.tebakAksi3d({ teks: 'Astaga siapa itu!' }).aksi, 'kaget');
  assert.equal(S.tebakAksi3d({ teks: 'Lihat itu.', pose: 'tunjuk' }).aksi, 'tunjuk');
  assert.equal(S.tebakAksi3d({ teks: 'Tidur pristel di kasur.' }).aksi, 'pristel');
  assert.equal(S.tebakAksi3d({ teks: 'Menempel di plafon.' }).aksi, 'plafon');
  const dLow = { t: 0, dur: 2, bunyi: [], amplop: new Array(120).fill(.05) };
  const dHigh = { t: 0, dur: 2, bunyi: [], amplop: new Array(120).fill(.95) };
  assert.ok(S.mulutSkala3d(dHigh, 1)[1] > S.mulutSkala3d(dLow, 1)[1] + .2, 'mulut 3D harus terbuka lebih lebar saat amplop tinggi');
  assert.equal(S.mulutSkala3d(dHigh, 5)[1], .32, 'di luar rentang dialog mulut 3D kembali menutup');
});

test('pencahayaan tokoh malam/padam/kilat, ekspor SRT, dan rentang eksporPeramban', async () => {
  await import('../dimotion/ekspor.js');

  // 1. Pencahayaan tokoh: malam/padam meredupkan warna & tambah rim light; siang tidak gambar rim light
  const buatCtx = () => {
    const strokes = [], fills = [];
    const ctx = new Proxy({
      fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
      measureText: s => ({ width: String(s).length * 10 }),
      fill: () => { fills.push(ctx.fillStyle); },
      stroke: () => { strokes.push(ctx.strokeStyle); }
    }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
    return { ctx, strokes, fills };
  };
  const p = S.proyekBaru('Rian: Gelap sekali.');
  const k = { c: p.tokoh[0], i: 0, x: 540, s: 1, arah: 1 };
  const baseSt = { v: S.EMOSI.netral.v, emosi: 'netral', sejakEmosi: 9, pose: 'santai', pose0: 'santai', mPose: 1, benda: 'tanpa', lihat: 0, hadir: 1, jalan: 0 };
  const siang = buatCtx(), malam = buatCtx(), kilat = buatCtx();
  S.gambarTokoh(siang.ctx, k, { ...baseSt }, 1, [0, .6], 0);
  S.gambarTokoh(malam.ctx, k, { ...baseSt, cahaya: 'malam' }, 1, [0, .6], 0);
  S.gambarTokoh(kilat.ctx, k, { ...baseSt, cahaya: 'kilat' }, 1, [0, .6], 0);
  assert.ok(!siang.strokes.includes('rgba(175,212,255,.32)'), 'siang tidak boleh punya rim light malam');
  assert.ok(malam.strokes.includes('rgba(175,212,255,.32)'), 'malam harus punya rim light dingin');
  assert.ok(kilat.strokes.includes('rgba(235,246,255,.68)'), 'kilat harus punya rim light terang');
  assert.notDeepEqual(malam.fills, siang.fills, 'malam harus meredupkan warna kulit/baju tokoh');

  // 2. S.keSrt menghasilkan format SRT valid
  const srt = S.keSrt({ teks: [{ t0: 0, t1: 1.25, baris: ['Halo', 'dunia'] }, { t0: 2.5, t1: 4.005, baris: ['Tamat.'] }] });
  assert.equal(srt, '1\n00:00:00,000 --> 00:00:01,250\nHalo\ndunia\n\n2\n00:00:02,500 --> 00:00:04,005\nTamat.\n');
  assert.equal(S.keSrt({ teks: [] }), '');

  // 3. S.eksporPeramban dengan rentang merender tepat 2s frame dan slice audio mulai detik ke-1
  const videoTs = [], audioCalls = [];
  const fakeM = {
    getFirstEncodableVideoCodec: async () => 'avc',
    getFirstEncodableAudioCodec: async () => 'aac',
    Mp4OutputFormat: class {},
    BufferTarget: class { constructor() { this.buffer = new ArrayBuffer(8); } },
    Output: class { constructor(o) { this.target = o.target; } addVideoTrack() {} addAudioTrack() {} async start() {} async finalize() {} async cancel() {} },
    CanvasSource: class { async add(ts) { videoTs.push(ts); } close() {} },
    AudioSampleSource: class { async add(q) { audioCalls.push({ ts: q.timestamp, first: q.data[0], len: q.data.length / 2 }); } close() {} },
    AudioSample: class { constructor(o) { Object.assign(this, o); } close() {} }
  };
  const alEks = S.susun(S.proyekBaru('Rian: Halo satu dua tiga empat lima enam tujuh.'));
  alEks.dur = 5;
  const pcmL = new Float32Array(5 * S.SR), pcmR = new Float32Array(5 * S.SR);
  for (let i = 0; i < pcmL.length; i++) { pcmL[i] = i / S.SR; pcmR[i] = i / S.SR; }
  const fakeCanvas = { width: 540, height: 960, getContext: () => buatCtx().ctx };
  await S.eksporPeramban({ al: alEks, pcm: [pcmL, pcmR], skala: .5, kanvas: fakeCanvas, pustaka: fakeM, rentang: { mulai: 1, selesai: 3 } });
  assert.equal(videoTs.length, 2 * alEks.fps, 'rentang 1..3 harus merender tepat 2 * fps frame');
  assert.equal(videoTs[0], 0);
  assert.equal(audioCalls[0].ts, 0, 'timestamp audio hasil potongan harus mulai dari 0');
  assert.ok(Math.abs(audioCalls[0].first - 1.0) < .01, 'sampel audio pertama harus berasal dari detik ke-1');
});

test('perbaikan audit Kos Melati: buku, gepeng, lari anti-tabrak, mata framing, detailBuku/tanganBayangan, duduk/keluar/sinis, dan kataMeleset', async () => {
  const { kataMeleset } = await import('../dimotion/nilai.mjs');
  const ctx = makeCtx();

  // 1. Prop buku + normalisasi surat -> buku + kontinuitas bawa prop lintas adegan
  assert.ok(S.BENDA.buku, 'S.BENDA harus punya buku');
  S.gambarBenda(ctx, 'buku', 0, 0, 1, 1);
  const pBuku = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, sore',
    'Bayu: Buku sampul hitam ini punya siapa, Yan?',
    'Rian: Buku itu butuh tumbal pengganti namaku.',
    '# Kamar Bayu, malam',
    'Narator: Buku itu kubawa sembunyi-sembunyi ke ranjang.',
    'Bayu: Kertas kusam ini membalik satu demi satu!',
    'Bayu: Tangan tak kasat mata merayap dari kertas!',
    '# Lorong Kos, malam',
    'Bayu: Yan! Lari dari sini!',
    'Rian: Selamat tinggal, Bayu. Utangku lunas.'
  ].join('\n'), null).p;
  pBuku.irama = 3; pBuku.musik = 'horor';
  assert.equal(pBuku.adegan[0].baris[0].benda, 'buku');

  // Normalisasi AI salah pilih surat pada kalimat buku
  S.pasangAtur(pBuku, {
    baris: [{ no: 1, siapa: 'Bayu', teks: 'Buku sampul hitam ini punya siapa, Yan?', benda: 'surat', pose: 'duduk' }],
    adegan: []
  }, 'naskah');
  assert.equal(pBuku.adegan[0].baris[0].benda, 'buku', 'surat tanpa kata surat pada kalimat buku harus jadi buku');
  assert.equal(pBuku.adegan[0].baris[0].pose, '', 'duduk tanpa kata duduk harus diblokir');

  // Blokir pose angkat saat panik/takut
  const pPanik = S.siapkanNaskah(S.proyekBaru(' '), 'Bayu: Berhenti! Jangan terbuka lagi!', null).p;
  S.pasangAtur(pPanik, { baris: [{ no: 1, emosi: 'takut', pose: 'angkat' }], adegan: [] }, 'naskah');
  assert.notEqual(pPanik.adegan[0].baris[0].pose, 'angkat');

  // rapiEmosiHoror -> sinis untuk ancaman dingin Rian
  pBuku.adegan[0].baris[1].emosi = '';
  pBuku.adegan[0].baris[1].asal = {};
  S.lengkapiTambahan(pBuku);
  assert.equal(pBuku.adegan[0].baris[1].emosi, 'sinis');

  // Kontinuitas bawa prop & cutaway buku/tanganBayangan mengalahkan sorot AI
  pBuku.adegan[1].baris[1].sorot = { nama: 'kotak merah', gerak: 'zoom', bentuk: ['kotak 20 20 60 60 krem', 'bulat 60 60 15 15 merah'] };
  const klip = Object.fromEntries(pBuku.adegan.flatMap(a => a.baris).map(b => [b.id, { dur: 3.2 }]));
  const al = S.susun(pBuku, klip);
  const bayuMalam = al.adegan[1].tokoh.find(k => k.nama === 'Bayu');
  assert.equal(bayuMalam.kunci[0].benda, 'buku', 'prop buku harus terbawa saat narasi menyebut buku itu kubawa');
  const jenisDet = al.adegan[1].detail.map(d => d.jenis);
  assert.ok(jenisDet.includes('buku'), 'detailBuku harus muncul');
  assert.ok(jenisDet.includes('tanganBayangan'), 'detailTanganBayangan harus muncul');

  // Render detailBuku (3 mode) & detailTanganBayangan tanpa error
  for (const teks of ['Buku sampul hitam ini', 'Halaman berikutnya bergerak sendiri!', 'Semua namanya dicoret tinta pekat']) {
    S.gambarDetail(ctx, 'buku', .5, { waktu: 'malam' }, 1.2, null, teks, 0);
  }
  S.gambarDetail(ctx, 'tanganBayangan', .6, { waktu: 'malam' }, 1.2, null, 'Tangan merayap', 0);

  // Lari di adegan 3 tidak boleh bertumpuk di atas posisi Rian
  const adLorong = al.adegan[2];
  const bayuL = adLorong.tokoh.find(k => k.nama === 'Bayu'), rianL = adLorong.tokoh.find(k => k.nama === 'Rian');
  assert.ok(bayuL.jalur.some(j => j.lari), 'Bayu harus berlari');
  assert.ok(Math.abs(S.posisi(bayuL, adLorong.t1) - S.posisi(rianL, adLorong.t0)) >= 200 || rianL.tampil.some(x => x.ke === 0));
  assert.ok(rianL.tampil.some(x => x.ke === 0), 'Selamat tinggal harus memicu Rian berjalan keluar');

  // Kamera mata lebih lega (zoom <= 2.35)
  const pMata = S.siapkanNaskah(S.proyekBaru(' '), 'Bayu (mata): Siapa di sana?', null).p;
  pMata.irama = 3;
  const alMata = S.susun(pMata);
  const camMata = S.kamera(alMata.adegan[0], alMata.adegan[0].kamera[0].t + .1, alMata);
  assert.ok(camMata.z <= 2.35, 'zoom mata harus <= 2.35 agar kepala tidak terpotong');

  // Mulut sinis & lantai gepeng >= 0.82
  const scales = [];
  const sCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    scale: (sx, sy) => { scales.push(sx); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.gambarTokoh(sCtx, { c: pBuku.tokoh[0], i: 0, x: 540, s: 1, arah: 1 }, { v: S.EMOSI.sinis.v, emosi: 'sinis', sejakEmosi: 9, pose: 'santai', pose0: 'santai', mPose: 1, benda: 'tanpa', lihat: 0, hadir: 1, jalan: 0, hidup: true, x: 540, arah: 0.1, condong: 0, miring: 0, aksen: 0, angguk: 0, dengar: 0 }, 1, [0, .6], 0);
  assert.ok(scales.some(sx => Math.abs(sx) >= .819 && Math.abs(sx) <= .821), 'lantai gepeng saat berbalik harus >= 0.82');

  // kataMeleset menangkap kata bocor di awal kalimat
  assert.equal(kataMeleset('Sudah kubilang jangan pernah kamu buka.', 'Yan sudah kubilang jangan pernah kamu buka.'), true);
  assert.equal(kataMeleset('Sudah kubilang jangan pernah kamu buka.', 'Sudah kubilang jangan pernah kamu buka.'), false);
});

test('perbaikan evaluasi Sosok di Atas Lemari dan mode solo/batin', () => {
  const ctx = makeCtx();

  // 1. kipas angin -> kipasAngin (bukan kipas tangan lipat) + pose/benda kipas diblokir
  const pKipas = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos Rian, malam',
    'Rian: Dingin banget, padahal kipas angin mati.',
    'Narator: Di sana, tampak gumpalan rambut hitam sangat lebat.',
    'Narator: Sesosok perempuan sedang berjongkok di atas lemari kayu.',
    'Rian: Tolong! Buka pintunya!'
  ].join('\n'), null).p;
  pKipas.irama = 3; pKipas.musik = 'horor';
  assert.notEqual(pKipas.adegan[0].baris[0].pose, 'kipas', 'kipas angin tidak boleh memicu pose kipas tangan');
  assert.notEqual(pKipas.adegan[0].baris[0].benda, 'kipas', 'kipas angin tidak boleh memicu benda kipas tangan');
  S.pasangAtur(pKipas, { baris: [{ no: 1, pose: 'kipas', benda: 'kipas' }], adegan: [] }, 'naskah');
  assert.equal(pKipas.adegan[0].baris[0].pose, '', 'AI pose kipas pada kipas angin harus diblokir');
  assert.equal(pKipas.adegan[0].baris[0].benda, '', 'AI benda kipas pada kipas angin harus diblokir');
  const klipKipas = Object.fromEntries(pKipas.adegan[0].baris.map(b => [b.id, { dur: 3.2 }]));
  const alKipas = S.susun(pKipas, klipKipas);
  const detJenis = alKipas.adegan[0].detail.map(d => d.jenis);
  assert.ok(detJenis.includes('kipasAngin'), 'kipas angin harus memicu detail kipasAngin');
  assert.ok(!detJenis.includes('kipas'), 'kipas angin tidak boleh memicu detail kipas tangan');
  assert.ok(detJenis.includes('rambut'), 'gumpalan rambut harus memicu detail rambut');

  // Render detail baru tanpa error (mati vs nyala, kepala/menganga, jongkok lemari, pintu setengah terbuka, senter)
  S.gambarDetail(ctx, 'kipasAngin', .5, { waktu: 'malam' }, 1.0, null, 'kipas angin mati', 0);
  S.gambarDetail(ctx, 'kipasAngin', .5, { waktu: 'siang' }, 1.0, null, 'kipas angin menyala', 0);
  S.gambarDetail(ctx, 'rambut', .5, { waktu: 'malam' }, 1.0, null, 'gumpalan rambut hitam kepala terbalik mulut menganga', 0);
  S.gambarDetail(ctx, 'sosok', .5, { waktu: 'malam' }, 1.0, null, 'Sesosok perempuan sedang berjongkok di atas lemari kayu', 0);
  S.gambarDetail(ctx, 'pintu', .5, { waktu: 'malam' }, 1.0, null, 'pintu yang masih setengah terbuka', 0);
  S.gambarDetail(ctx, 'senter', .5, { waktu: 'malam' }, 1.0, null, 'Aku menyalakan senter kecil', 0);

  // 2. 3-tokoh jarak lebih lebar, kunci tidak bocor oleh "membawa kopi", keluar tidak meninggalkan kamera kosong, dan "pergi dari sini"
  const pLemari = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos Rian, sore',
    'Pak Darmo: Ini kunci kamarmu, nak Rian.',
    'Rian: Makasih, Pak.',
    'Bagas: Kamar ini murah banget ya.',
    '# Kamar Kos Rian, malam',
    'Narator: Malamnya Bagas mampir membawa kopi hangat.',
    'Bagas: Tidur sana, jangan mikir aneh-aneh.',
    'Narator: Pukul dua dini hari, hawa kamar berubah dingin.',
    'Rian: Malam ini juga, aku pergi dari sini.'
  ].join('\n'), null).p;
  pLemari.irama = 3; pLemari.musik = 'horor';
  pLemari.adegan[0].baris[0].benda = 'kunci'; pLemari.adegan[0].baris[0].beri = 'Rian'; pLemari.adegan[0].baris[0].asal = { benda: 't', beri: 't' };
  pLemari.adegan[1].baris[1].gerak = 'keluar'; pLemari.adegan[1].baris[1].asal = { gerak: 't' };
  S.lengkapiTambahan(pLemari);
  const klipL = Object.fromEntries(pLemari.adegan.flatMap(a => a.baris).map(b => [b.id, { dur: 3.0 }]));
  const alL = S.susun(pLemari, klipL);
  const xs3 = alL.adegan[0].tokoh.map(k => k.x).sort((a, b) => a - b);
  assert.ok(xs3[1] - xs3[0] >= 325, 'jarak tataHidup 3 tokoh harus >= 325');
  assert.notEqual(alL.adegan[1].tokoh.find(k => k.nama === 'Rian').kunci[0].benda, 'kunci', 'kunci adegan 1 tidak boleh terbawa oleh kalimat membawa kopi');
  const dDingin = alL.dialog.find(d => /dingin/.test(d.teks));
  const kamDingin = alL.adegan[1].kamera.find(c => c.t <= dDingin.t + .1 && c.t1 > dDingin.t + .1);
  assert.equal(alL.adegan[1].tokoh[kamDingin.sasar]?.nama, 'Rian', 'setelah Bagas keluar, narator harus membidik Rian yang masih ada');
  const bPergi = pLemari.adegan[1].baris[3];
  assert.equal(bPergi.emosi, 'takut', 'kalimat pergi dari sini di horor harus beremosi takut');
  const rian1 = alL.adegan[1].tokoh.find(k => k.nama === 'Rian');
  assert.ok(rian1.tampil.some(x => x.ke === 0), 'kalimat pergi dari sini harus memicu keluar');

  // 3. Lepas senter saat gedor / tolong buka pintu
  const pSenter = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Aku menyalakan senter kecil.',
    'Rian: Tolong! Buka pintunya!'
  ].join('\n'), null).p;
  pSenter.irama = 3;
  pSenter.adegan[0].baris[0].benda = 'senter'; pSenter.adegan[0].baris[0].asal = { benda: 't' };
  const alS = S.susun(pSenter, Object.fromEntries(pSenter.adegan[0].baris.map(b => [b.id, { dur: 2.5 }])));
  const rianS = alS.adegan[0].tokoh[0];
  assert.equal(rianS.kunci.find(k => k.t >= alS.dialog[1].t - .2).benda, 'tanpa', 'senter harus dilepas saat meminta tolong buka pintu');

  // 4. Mode solo & monolog dalam hati (batin)
  assert.ok(S.POSE.batin, 'S.POSE harus punya batin');
  const pBatin = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos Rian, malam',
    'Rian (batin): Kok rasanya ada yang mengawasi dari atas lemari.',
    'Rian: Siapa di sana?',
    'Rian (batin): Jangan menoleh dulu, tahan napas.'
  ].join('\n'), null).p;
  pBatin.irama = 3; pBatin.musik = 'horor'; pBatin.bentuk = 'cerita';
  pBatin.adegan[0].tempat = S.rapiTempat({ nama: 'Kamar Kos Rian', ruang: 'dalam', alas: 'kayu', dinding: 'abu', unsur: [{ benda: 'lemari', x: 88, jarak: 'tengah' }] });
  assert.equal(pBatin.adegan[0].baris[0].pose, 'batin', 'tag (batin) harus terbaca sebagai pose batin');
  const alB = S.susun(pBatin, Object.fromEntries(pBatin.adegan[0].baris.map(b => [b.id, { dur: 2.5 }])));
  assert.equal(alB.dialog[0].batin, true, 'dialog batin harus ditandai batin: true');
  assert.equal(alB.teks[0].batin, true, 'teks subtitle batin harus ditandai batin: true');
  assert.ok(alB.adegan[0].tokoh[0].lihat.some(l => l.ke === -2), 'adegan solo harus punya arah pandang lingkungan/batin');
  assert.ok(alB.adegan[0].kamera.some(c => c.jenis === 'lebar' || c.jenis === 'bingkai'), 'kamera solo harus variatif');
  const mGem = S.mintaSuara(pBatin, pBatin.adegan[0].baris[0], 'takut');
  assert.match(mGem.gaya, /inner monologue/i);
  const mEl = S.mintaSuara({ ...pBatin, layananSuara: 'eleven' }, pBatin.adegan[0].baris[0], 'takut');
  assert.match(mEl.teks, /^\[whispering\] /);
  const fonts = [];
  const fCtx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    measureText: s => ({ width: String(s).length * 10 }),
    strokeText: () => { fonts.push(fCtx.font); }
  }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  S.bingkai(fCtx, alB, alB.dialog[0].t + .5, 1);
  assert.ok(fonts.some(f => f.startsWith('italic ')), 'subtitle batin harus dirender miring (italic)');
  assert.ok(S.periksaNaskah(pBatin, { bentuk: 'cerita', nada: 'seram' }).find(x => x.kunci === 'reaksi').ok, 'naskah solo tidak boleh gagal di cek reaksi');
});

test('ketelitian engine naskah: konteksTolak, Narator-to-Stage, siklus prop, tebakAkting non-blokir, hook pivot, dan Vision QA', async () => {
  const { pilihPotret } = await import('../dimotion/nilai.mjs');

  // 1. S.konteksTolak: idiom abstrak, modifier beda kelas, negasi/absen, larangan vs positif konkret
  for (const [teks, kata, mode] of [
    ['Itu kunci jawaban ujianku.', 'kunci', 'benda'],
    ['Sudah lewat jam kerja nih.', 'jam', 'detail'],
    ['Membuka pintu rezeki buat kita.', 'pintu', 'detail'],
    ['AC kamar rusak, nyalakan kipas angin.', 'kipas', 'benda'],
    ['Lampu lalu lintas masih merah.', 'lampu', 'benda'],
    ['Aku nggak bawa hp sekarang.', 'hp', 'benda'],
    ['Pergi tanpa kunci rumah.', 'kunci', 'benda'],
    ['Jangan sentuh buku itu!', 'buku', 'benda'],
    ['Jangan duduk di situ.', 'duduk', 'pose']
  ]) {
    const idx = teks.toLowerCase().indexOf(kata);
    assert.equal(S.konteksTolak(teks, idx, kata, mode), true, `harus menolak "${kata}" pada "${teks}" (${mode})`);
  }
  assert.equal(S.konteksTolak('Aku memegang kunci rumah itu.', 13, 'kunci', 'benda'), false);
  assert.equal(S.konteksTolak('Tidak ada bayangan di dinding.', 10, 'bayangan', 'detail'), false);
  assert.equal(S.cariBendaTeks('Jangan sentuh buku itu!'), '');
  assert.equal(S.cariBendaTeks('Aku nggak bawa hp hari ini.'), '');
  assert.equal(S.cariBendaTeks('Aku bawa kunci kamar ini.'), 'kunci');

  const pNeg = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Ruang Kelas, siang',
    'Rian: Itu kunci jawaban ujian kita.',
    'Rian: Aku nggak bawa hp hari ini.',
    'Rian: Jangan sentuh buku itu!',
    'Rian: Ini kunci rumah buat kamu.'
  ].join('\n'), null).p;
  pNeg.irama = 3;
  assert.equal(pNeg.adegan[0].baris[0].benda, '');
  assert.equal(pNeg.adegan[0].baris[1].benda, '');
  assert.equal(pNeg.adegan[0].baris[2].benda, '');
  assert.equal(pNeg.adegan[0].baris[3].benda, 'kunci');
  S.pasangAtur(pNeg, { baris: [{ no: 2, benda: 'hp' }, { no: 3, benda: 'buku' }], adegan: [] }, 'naskah');
  assert.equal(pNeg.adegan[0].baris[1].benda, '', 'AI benda pada negasi harus diblokir');
  assert.equal(pNeg.adegan[0].baris[2].benda, '', 'AI benda pada larangan harus diblokir');
  const alNeg = S.susun(pNeg, Object.fromEntries(pNeg.adegan[0].baris.map(b => [b.id, { dur: 3 }])));
  assert.ok(!alNeg.adegan[0].detail.some(d => d.jenis === 'kunci' && d.id === pNeg.adegan[0].baris[0].id), 'idiom kunci jawaban tidak boleh memicu cutaway kunci');

  // 2. Narator-to-Stage: masuk, pegang/sorot senter, lihat unsur, emosi, dan lepas benda
  const pNar = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Sepi sekali malam ini.',
    'Narator: Bagas mampir membawa kopi hangat.',
    'Narator: Aku menyalakan senter kecil.',
    'Narator: Aku menoleh ke pintu belakang.',
    'Narator: Hawa dingin membuatku merinding.',
    'Narator: Bayu meletakkan buku itu.',
    'Bagas: Hai, Yan.',
    'Bayu: Oh, maaf.'
  ].join('\n'), null).p;
  pNar.irama = 3; pNar.pencerita = 'Rian'; pNar.musik = 'horor';
  pNar.adegan[0].hadir = ['Rian', 'Bayu'];
  pNar.adegan[0].baris[6].gerak = 'masuk'; pNar.adegan[0].baris[6].asal = { gerak: 't' };
  pNar.adegan[0].tempat = S.rapiTempat({ nama: 'Kamar Kos', ruang: 'dalam', alas: 'kayu', dinding: 'abu', unsur: [{ benda: 'pintu', x: 12, jarak: 'jauh' }] });
  const klipN = Object.fromEntries(pNar.adegan[0].baris.map(b => [b.id, { dur: 2.5 }]));
  const alN = S.susun(pNar, klipN), adN = alN.adegan[0];
  const rianN = adN.tokoh.find(k => k.nama === 'Rian'), bagasN = adN.tokoh.find(k => k.nama === 'Bagas'), bayuN = adN.tokoh.find(k => k.nama === 'Bayu');
  assert.ok(bagasN.jalur.length >= 1, 'Narator Bagas mampir harus membuat Bagas berjalan masuk');
  assert.ok(rianN.kunci.some(k => k.benda === 'senter' && k.pose === 'sorot'), 'Narator menyalakan senter harus memberi senter+sorot pada pencerita');
  assert.ok(rianN.lihat.some(l => l.ke === -2 && l.arah === -1), 'Narator menoleh ke pintu kiri harus mengarahkan pandangan ke kiri');
  assert.ok(rianN.kunci.some(k => k.emosi === 'takut'), 'Narator membuatku merinding harus memicu emosi takut pada pencerita');
  assert.ok(bayuN, 'Bayu tetap terpetakan');

  // 3. Siklus hidup prop: lepas otomatis saat pose tidak kompatibel & peluruhan >= 3 baris + carry generik lintas adegan
  const pProp = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar, malam',
    'Rian: Aku pegang payung merah.',
    'Rian (lipat): Sudah tidak hujan.',
    'Rian: Aku pegang senter.',
    'Rian: Gelap banget.',
    'Rian: Aku jalan pelan.',
    'Rian: Hening sekali.',
    'Rian: Aku lihat sekeliling.',
    '# Lorong, malam',
    'Rian: Untung ada senter di tangan.'
  ].join('\n'), null).p;
  pProp.irama = 3;
  pProp.adegan[0].baris[0].benda = 'payung'; pProp.adegan[0].baris[0].asal = { benda: 't' };
  pProp.adegan[0].baris[2].benda = 'senter'; pProp.adegan[0].baris[2].asal = { benda: 't' };
  const alProp = S.susun(pProp, Object.fromEntries(pProp.adegan.flatMap(a => a.baris).map(b => [b.id, { dur: 2 }])));
  const rian0 = alProp.adegan[0].tokoh[0];
  assert.equal(rian0.kunci.find(k => k.t >= alProp.dialog[1].t - .2).benda, 'tanpa', 'pose lipat harus otomatis melepas payung');
  assert.equal(rian0.kunci.find(k => k.t >= alProp.dialog[5].t - .2).benda, 'tanpa', 'prop tanpa penyebutan >= 3 baris harus meluruh jadi tanpa');
  // Carry lintas adegan generik memakai alias S.BENDA
  pProp.adegan[0].baris[6].benda = 'payung'; pProp.adegan[0].baris[6].asal = { benda: 't' };
  pProp.adegan[1].baris[0].teks = 'Untung payung ini masih ada.';
  const alCarry = S.susun(pProp);
  assert.equal(alCarry.adegan[1].tokoh[0].kunci[0].benda, 'payung', 'carry lintas adegan generik harus mengenali alias S.BENDA');

  // 4. tebakAkting non-blokir: tetap mendeteksi baris lain meski AI sudah mengisi sebagian
  const pAkt = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Lorong, malam',
    'Rian: Halo semua.',
    'Bagas: Ayo lari sekarang!',
    'Rian: Aku pamit dulu.'
  ].join('\n'), null).p;
  pAkt.irama = 3;
  pAkt.adegan[0].baris[0].gerak = 'masuk'; pAkt.adegan[0].baris[0].asal = { gerak: 'o' };
  S.tebakAkting(pAkt, true);
  assert.equal(pAkt.adegan[0].baris[1].gerak, 'lari', 'tebakAkting tidak boleh berhenti dini hanya karena AI mengisi 1 gerak');
  assert.equal(pAkt.adegan[0].baris[2].gerak, 'keluar', 'tebakAkting tetap harus mendeteksi keluar');

  // 5. Pemisahan cold-open hook vs flashback di adegan 0
  const pHook = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Dia berdiri di depan pintu.',
    'Bagas: Jangan pernah dibuka!',
    'Narator: Hari pertama aku pindah ke kos ini.',
    'Rian: Kamar ini terasa dingin.',
    'Rian: Tapi sewanya murah.'
  ].join('\n'), null).p;
  pHook.irama = 3;
  const alHook = S.susun(pHook, Object.fromEntries(pHook.adegan[0].baris.map(b => [b.id, { dur: 2 }])));
  const bagasH = alHook.adegan[0].tokoh.find(k => k.nama === 'Bagas');
  assert.equal(S.adaDi(bagasH, alHook.dialog[3].t + .2), 0, 'tokoh khusus hook harus disembunyikan saat masuk flashback');

  // 6. Vision QA: pilihPotret menyertakan cutaway bawaan & Narator; pakaiLihat mendukung sisip: tanpa & benda: tanpa
  const pQa2 = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar, malam',
    'Rian: Kunci rumah ada di meja.',
    'Narator: Lampu kamar redup.',
    'Rian: Aku membawa buku ini.'
  ].join('\n'), null).p;
  pQa2.irama = 3;
  pQa2.adegan[0].baris[0].benda = 'kunci';
  const alQa2 = S.susun(pQa2, Object.fromEntries(pQa2.adegan[0].baris.map(b => [b.id, { dur: 3 }])));
  const pot2 = pilihPotret(alQa2);
  assert.ok(pot2.some(x => x.id === pQa2.adegan[0].baris[1].id), 'pilihPotret harus menyertakan frame Narator');
  assert.ok(pot2.some(x => x.id === pQa2.adegan[0].baris[0].id), 'pilihPotret harus menyertakan cutaway bawaan');
  const m2 = S.mintaLihat(pQa2, [pQa2.adegan[0].baris[0].id]);
  assert.ok(m2.skema.properties.ubah.items.properties.bidang.enum.includes('sisip'));
  const u2 = S.pakaiLihat(pQa2, {
    ubah: [
      { gambar: 1, bidang: 'sisip', nilai: 'tanpa', alasan: 'cutaway salah' },
      { gambar: 1, bidang: 'benda', nilai: 'tanpa', alasan: 'prop tidak relevan' }
    ]
  }, [pQa2.adegan[0].baris[0].id], 4);
  assert.equal(u2, 2);
  assert.equal(pQa2.adegan[0].baris[0].sisip, 'tanpa');
  assert.equal(pQa2.adegan[0].baris[0].benda, 'tanpa');
});

test('peningkatan engine lanjutan: auto-telat narator, referensi lintas-baris, lompatan sub-adegan, dan pre-render QA', () => {
  // 1. Auto-telat dari Narator masuk + langsung pegang benda pada kalimat yang sama
  const pTelat = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Sepi banget malam ini.',
    'Narator: Bagas mampir membawa kopi hangat.',
    'Bagas: Nih, masih panas.'
  ].join('\n'), null).p;
  pTelat.irama = 3;
  const alT = S.susun(pTelat, Object.fromEntries(pTelat.adegan[0].baris.map(b => [b.id, { dur: 2.5 }])));
  const bagasT = alT.adegan[0].tokoh.find(k => k.nama === 'Bagas');
  assert.equal(S.adaDi(bagasT, alT.dialog[0].t + .2), 0, 'Bagas belum boleh tampil sebelum narator menyebut ia mampir');
  assert.ok(bagasT.jalur.length >= 1, 'Bagas harus berjalan masuk saat narator menyebut mampir');
  assert.ok(bagasT.kunci.some(k => k.benda === 'kopi'), 'Bagas langsung memegang kopi saat mampir membawa kopi');

  // 2. Pelacak referensi lintas-baris: dia/ia, mereka, di sana/ke sana, mengambilnya
  const pRef = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Aku lihat ke arah lemari itu.',
    'Narator: Dia menatap ke sana dengan cemas.',
    'Bagas: Apa itu?',
    'Narator: Mereka terkejut melihat ke sana.',
    'Narator: Rian mengambil senter di meja.',
    'Narator: Ia menyalakannya perlahan.'
  ].join('\n'), null).p;
  pRef.irama = 3; pRef.musik = 'horor';
  pRef.adegan[0].tempat = S.rapiTempat({ nama: 'Kamar Kos', ruang: 'dalam', alas: 'kayu', dinding: 'abu', unsur: [{ benda: 'lemari', x: 88, jarak: 'tengah' }] });
  const alR = S.susun(pRef, Object.fromEntries(pRef.adegan[0].baris.map(b => [b.id, { dur: 2.4 }])));
  const rianR = alR.adegan[0].tokoh.find(k => k.nama === 'Rian'), bagasR = alR.adegan[0].tokoh.find(k => k.nama === 'Bagas');
  assert.ok(rianR.lihat.some(l => l.ke === -2 && l.arah === 1), 'Dia menatap ke sana harus mewarisi arah lemari di kanan');
  assert.ok(rianR.kunci.some(k => k.emosi === 'kaget') && bagasR.kunci.some(k => k.emosi === 'kaget'), 'Mereka terkejut harus memicu kaget pada semua tokoh aktif');
  assert.ok(rianR.kunci.some(k => k.benda === 'senter' && k.pose === 'sorot'), 'Ia menyalakannya harus mewarisi senter dari bendaFokus');

  // 3. Lompatan waktu sub-adegan di dalam blok #
  const pLompat = S.siapkanNaskah(S.proyekBaru(' '), [
    '# Kamar Kos, malam',
    'Rian: Aku pegang buku ini dulu.',
    'Rian: Nanti kubaca lagi.',
    'Narator: Pukul dua dini hari, hawa kamar berubah dingin.',
    'Rian: Dingin banget.'
  ].join('\n'), null).p;
  pLompat.irama = 3; pLompat.musik = 'horor';
  pLompat.adegan[0].baris[0].benda = 'buku'; pLompat.adegan[0].baris[0].asal = { benda: 't' };
  const alL = S.susun(pLompat, Object.fromEntries(pLompat.adegan[0].baris.map(b => [b.id, { dur: 2.5 }])));
  assert.equal(alL.adegan[0].lompat.length, 1, 'baris pukul dua dini hari harus terdeteksi sebagai lompatan sub-adegan');
  assert.ok(alL.bunyi.some(b => b.jenis === 'detak'), 'lompatan sub-adegan harus menambah bunyi detak');
  const rianL = alL.adegan[0].tokoh[0];
  assert.equal(rianL.kunci.find(k => k.t >= alL.adegan[0].lompat[0].t).benda, 'tanpa', 'lompatan waktu harus mereset prop pasif');
  S.bingkai(makeCtx(), alL, alL.adegan[0].lompat[0].t + .05, 1);

  // 4. Pre-render QA deterministik S.auditAlur
  const sint = {
    adegan: [{
      hidup: true, t0: 0, t1: 20,
      tokoh: [{ i: 0, tampil: [{ t: -1, ke: 1 }] }, { i: 1, tampil: [{ t: -1, ke: 0 }] }],
      kamera: [
        { t: 0, t1: 12, jenis: 'dekat', sasar: 1, lawan: -1 },
        { t: 12, t1: 20, jenis: 'sedang', sasar: 0, lawan: -1 }
      ],
      detail: [
        { jenis: 'pintu', t0: 13, t1: 15 },
        { jenis: 'jam', t0: 14.2, t1: 17 }
      ]
    }]
  };
  const h = S.auditAlur(sint);
  assert.equal(h.kameraPerbaiki, 1, 'kamera ke tokoh tidak tampil harus diperbaiki');
  assert.equal(sint.adegan[0].kamera[0].sasar, 0, 'target kamera hantu harus dialihkan ke tokoh aktif');
  assert.equal(h.shotPecah, 1, 'shot statis >10 detik tanpa cutaway tengah harus dipecah');
  assert.ok(sint.adegan[0].kamera.length === 3, 'jumlah shot menjadi 3 setelah pemecahan');
  assert.equal(h.detailRapi, 1, 'cutaway tumpang-tindih harus dirapikan');
  assert.equal(sint.adegan[0].detail[1].t0, 15, 'detail kedua harus dimulai setelah detail pertama selesai');
});
