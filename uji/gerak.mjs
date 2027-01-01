import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';
import '../dimotion/tokoh.js';
import '../dimotion/latar.js';
import '../dimotion/tempat.js';

const S = globalThis.dimotion;

test('detail mengikuti benda tanpa mengubah waktu dialog, suara, dan teks', () => {
  const p = S.proyekBaru('Rini: Mas, lihat gagang pintunya!\nDimas: Pintu itu masih terkunci.\nRini: Coba lihat di cermin itu.');
  const baris = p.adegan[0].baris, klip = Object.fromEntries(baris.map(b => [b.id, { dur: 4 }]));
  const al = S.susun(p, klip), detail = al.adegan[0].detail;
  assert.deepEqual(detail.map(x => x.jenis), ['pintu', 'cermin']);
  assert.ok(detail[0].t1 >= al.dialog[1].t - .11);
  assert.equal(detail[1].t1, al.adegan[0].t1);
  for (const x of detail) {
    const t = (x.t0 + x.t1) / 2;
    assert.ok(al.teks.some(k => k.t0 <= t && t < k.t1 && k.baris.join(' ').includes(x.jenis)));
  }
  for (const b of baris) b.kamera = 'lebar';
  const manual = S.susun(p, klip);
  assert.deepEqual(manual.adegan[0].detail, []);
  assert.equal(manual.dur, al.dur);
  for (const k of ['dialog', 'teks', 'bunyi']) assert.deepEqual(manual[k], al[k]);
});

test('narasi tanpa pemain bisa menyorot benda, kecuali jika ada sisipan atau bukan cerita', () => {
  const p = S.proyekBaru('Narator: Suasana begitu sunyi malam itu.\nNarator: Layar ponselnya tiba-tiba menyala.');
  const b = p.adegan[0].baris[1], susun = () => S.susun(p, { [b.id]: { dur: 3 } });
  assert.deepEqual(susun().adegan[0].detail.map(x => x.jenis), ['hp']);
  p.bentuk = 'fakta';
  assert.deepEqual(susun().adegan[0].detail, []);
  p.bentuk = 'cerita'; b.sisip = 'chat'; b.sisipTeks = 'Di mana?';
  const al = susun();
  assert.deepEqual(al.adegan[0].detail, []);
  assert.equal(al.sisip[0].teks, b.sisipTeks);
});

test('aksen mendahului suara, kepala menyusul, pendengar bereaksi sesudahnya dan kembali tenang', () => {
  const p = S.proyekBaru('Maya: Jangan buka pintu itu.\nDian: …');
  p.irama = 3;
  const al = S.susun(p), ad = al.adegan[0], [d, diam] = al.dialog;
  const pada = (i, u) => S.keadaan(ad, ad.tokoh[i], d.t + u);
  const awal = pada(0, -.1), tekan = pada(0, .12), susul = pada(0, .23);
  assert.ok(awal.aksen < 0 && tekan.aksen > tekan.angguk && susul.angguk > susul.aksen);
  assert.equal(pada(1, 0).dengar, 0);
  assert.ok(pada(1, .4).dengar < 0 && pada(1, d.dur + .2).dengar > 0);
  const jeda = diam.t - d.t + .55;
  assert.equal(pada(0, jeda).dengar, 0);
  assert.equal(pada(1, jeda).aksen, 0);
  assert.deepEqual(pada(0, .12), tekan);
});

test('energi rekaman menggerakkan alis tanpa membuatnya tersentak atau mengubah gerak bibir', () => {
  const p = S.proyekBaru('Dian: Aku mendengar suara di sebelah pintu.');
  p.irama = 3;
  const id = p.adegan[0].baris[0].id, amplop = Array(240).fill(0);
  amplop.fill(1, 54, 66);
  const al = S.susun(p, { [id]: { dur: 4, amplop } }), ad = al.adegan[0], d = al.dialog[0];
  const bibir = S.mulut(d, 1), alis = t => S.keadaan(ad, ad.tokoh[0], d.t + t).v.by;
  assert.ok(alis(1) > alis(.83) && alis(.83) > alis(.65));
  assert.deepEqual(S.mulut(d, 1), bibir);
});

test('detail objek baru sesuai konteks dan lonceng tidak pernah tertukar gembok', () => {
  const naskah = [
    'Narator: Lonceng hiasan begitu aja ditakuti warga.',
    'Rian: Nyalain senter hp kamu aja, Arga.',
    'Narator: Pak Haris pergi sambil mengunci gerbang.',
    'Arga: Tepat tengah malam jam 12 nanti.',
    'Rian: Lilin di meja tiba-tiba padam.',
    'Narator: Sandal di teras bergeser sendiri.',
    'Arga: Kunci cadangan itu berkarat banget.'
  ].join('\n');
  const p = S.siapkanNaskah(S.proyekBaru(' '), naskah, null).p;
  const baris = p.adegan[0].baris;
  assert.equal(baris[0].benda, '');
  assert.notEqual(baris[0].benda, 'gembok');
  assert.equal(baris[6].benda, 'kunci');

  const klip = Object.fromEntries(baris.map(b => [b.id, { dur: 3.5 }]));
  const al = S.susun(p, klip);
  assert.deepEqual(al.adegan[0].detail.map(x => x.jenis), ['lonceng', 'senter', 'gerbang', 'jam', 'lilin', 'sandal', 'kunci']);
  assert.ok(al.adegan[0].detail.every(x => x.jenis !== 'gembok'));
  assert.ok(al.adegan[0].detail.every(x => typeof x.teks === 'string' && Number.isFinite(x.variasi)));

  // Pastikan kata "terkunci" tidak memicu detail kunci
  const pKunci = S.proyekBaru('Rini: Pintu itu masih terkunci rapat.');
  const alK = S.susun(pKunci, { [pKunci.adegan[0].baris[0].id]: { dur: 3.5 } });
  assert.deepEqual(alK.adegan[0].detail.map(x => x.jenis), ['pintu']);
});

test('narasi lari menggerakkan tokoh dengan lari > 0, sembunyikan detail cutaway, dan narasi pergi mengeluarkan tokoh', () => {
  const teks = [
    'Arga: Suara apa itu?',
    'Rian: Cepat!',
    'Narator: Kami berlari ke arah pintu belakang.',
    'Arga: Hosh, akhirnya sampai!',
    'Narator: Pak Haris pergi meninggalkan halaman.',
    'Rian: Kita sendiri sekarang.'
  ].join('\n');
  const p = S.proyekBaru(teks);
  p.irama = 3;
  p.adegan[0].hadir = ['Arga', 'Rian', 'Pak Haris'];
  const klip = Object.fromEntries(p.adegan[0].baris.map(b => [b.id, { dur: 3 }]));
  const al = S.susun(p, klip), ad = al.adegan[0];
  const dLari = al.dialog[2];
  assert.equal(ad.detail.some(x => x.t0 < dLari.t + dLari.dur && x.t1 > dLari.t), false);
  const kamLari = ad.kamera.find(c => c.t <= dLari.t + .2 && c.t1 > dLari.t + .2);
  assert.equal(kamLari.jenis, 'lebar');
  const stArga = S.keadaan(ad, ad.tokoh.find(k => k.nama === 'Arga'), dLari.t + .4);
  const stRian = S.keadaan(ad, ad.tokoh.find(k => k.nama === 'Rian'), dLari.t + .4);
  assert.ok(stArga.lari > .5 && stRian.lari > .5);
  assert.equal(stArga.hadir, 1);

  const dAkhir = al.dialog[5];
  const haris = ad.tokoh.find(k => k.nama === 'Pak Haris');
  assert.equal(S.keadaan(ad, haris, dAkhir.t + .5).hadir, 0);

  // Lari di akhir adegan membuat tokoh keluar layar
  const pKabur = S.proyekBaru('Arga: Awas!\nNarator: Kami kabur meninggalkan vila.');
  pKabur.irama = 3;
  const alKabur = S.susun(pKabur), adK = alKabur.adegan[0];
  assert.ok(S.keadaan(adK, adK.tokoh[0], alKabur.dialog[1].t + .3).lari > .5);
  assert.equal(S.keadaan(adK, adK.tokoh[0], adK.t1 - .05).hadir, 0);
});

test('gambarDetail dan gambarTempat merender semua objek baru dan variasi pintu tanpa error', () => {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: s => ({ width: String(s).length * 10 })
  }, { get: (o, k) => k in o ? o[k] : noop, set: (o, k, v) => (o[k] = v, true) });

  const ad = { waktu: 'malam', tempat: { ruang: 'dalam', alas: 'kayu' } };
  for (const [jenis, teks] of [
    ['lonceng', 'Rian menarik tali lonceng itu'],
    ['pintu', 'Pintu itu terkunci rapat'],
    ['pintu', 'Pintu dibanting keras'],
    ['pintu', 'Pintu perlahan terbuka'],
    ['jam', 'Tepat jam 12 tengah malam'],
    ['gerbang', 'Mengunci gerbang vila'],
    ['senter', 'Nyalain senter hp kamu'],
    ['lilin', 'Lilin tiba-tiba padam'],
    ['jendela', 'Ada bayangan di balik jendela'],
    ['sandal', 'Sandal bergeser di teras'],
    ['foto', 'Bingkai foto retak']
  ]) {
    S.gambarDetail(ctx, jenis, .5, ad, 1.2, null, teks, 0);
    S.gambarDetail(ctx, jenis, .5, ad, 1.2, null, teks, 1);
  }
  for (const nama of ['Vila A', 'Vila B', 'Vila C']) {
    S.gambarTempat(ctx, { nama, ruang: 'dalam', alas: 'kayu', dinding: 'krem', unsur: [{ benda: 'pintu', x: 50, jarak: 'tengah' }, { benda: 'lonceng', x: 25, jarak: 'tengah' }] }, 'malam', 1.2);
  }
  for (const b of ['kunci', 'lonceng', 'senter', 'lilin', 'foto']) {
    S.gambarBenda(ctx, b, 0, 0, 1.2, 1);
  }
});
