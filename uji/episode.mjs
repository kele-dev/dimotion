import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/tokoh.js';
import '../dimotion/alur.js';
import '../dimotion/tampil.js';

const S = globalThis.dimotion;

const buatCtx = () => {
  const gambar = [];
  const state = { font: '', strokeStyle: '', fillStyle: '', textAlign: '', textBaseline: '', lineJoin: '', lineWidth: 0, globalAlpha: 1 };
  const stack = [];
  const noop = () => {};
  const ctx = {
    get font() { return state.font; }, set font(v) { state.font = v; },
    get strokeStyle() { return state.strokeStyle; }, set strokeStyle(v) { state.strokeStyle = v; },
    get fillStyle() { return state.fillStyle; }, set fillStyle(v) { state.fillStyle = v; },
    get textAlign() { return state.textAlign; }, set textAlign(v) { state.textAlign = v; },
    get textBaseline() { return state.textBaseline; }, set textBaseline(v) { state.textBaseline = v; },
    get lineJoin() { return state.lineJoin; }, set lineJoin(v) { state.lineJoin = v; },
    get lineWidth() { return state.lineWidth; }, set lineWidth(v) { state.lineWidth = v; },
    get globalAlpha() { return state.globalAlpha; }, set globalAlpha(v) { state.globalAlpha = v; },
    save() { stack.push({ ...state }); },
    restore() { Object.assign(state, stack.pop() || {}); },
    translate: noop, scale: noop, rotate: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop, bezierCurveTo: noop, closePath: noop,
    fill: noop, stroke: noop,
    measureText: s => ({ width: String(s).length * 20 }),
    strokeText(teks, x, y) { gambar.push({ op: 'stroke', teks, x, y, ...state }); },
    fillText(teks, x, y) { gambar.push({ op: 'fill', teks, x, y, ...state }); }
  };
  return { ctx, gambar };
};

const buatAlur = extra => S.susun(S.bersih({
  judul: 'Tes Episode',
  akun: '@tes',
  irama: 3,
  tokoh: [],
  adegan: [{
    latar: 'ruangtamu',
    waktu: 'siang',
    hadir: ['Raka'],
    baris: [{ siapa: 'Raka', teks: 'Halo semua, ini dialog percobaan untuk tes episode.' }]
  }],
  ...extra
}));

test('video tunggal tidak menggambar teks episode di bawah layar', () => {
  const al = buatAlur({ episode: 1, akhir: '' });
  assert.equal(al.episode, 0);
  const { ctx, gambar } = buatCtx();
  S.gambarTeks(ctx, al, 0.5, {});
  const akun = gambar.find(x => x.op === 'fill' && x.teks === '@tes');
  assert.ok(akun);
  assert.equal(akun.x, 540);
  assert.equal(akun.y, 252);
  assert.equal(gambar.some(x => /^Episode /.test(x.teks)), false);
});

test('video bersambung menggambar Episode 1 di bawah dengan gaya sama persis seperti akun', () => {
  const al = buatAlur({ episode: 1, akhir: 'bersambung' });
  assert.equal(al.episode, 1);
  const { ctx, gambar } = buatCtx();
  S.gambarTeks(ctx, al, 0.5, {});
  const akunFill = gambar.find(x => x.op === 'fill' && x.teks === '@tes');
  const epFill = gambar.find(x => x.op === 'fill' && x.teks === 'Episode 1');
  const epStroke = gambar.find(x => x.op === 'stroke' && x.teks === 'Episode 1');
  const akunStroke = gambar.find(x => x.op === 'stroke' && x.teks === '@tes');
  assert.ok(epFill && epStroke && akunFill && akunStroke);
  assert.equal(epFill.x, 540);
  assert.equal(epFill.y, 1545);
  assert.ok(epFill.y < 1580, 'label Episode harus di atas zona caption Reels');
  assert.equal(epFill.font, akunFill.font);
  assert.equal(epFill.fillStyle, akunFill.fillStyle);
  assert.equal(epStroke.strokeStyle, akunStroke.strokeStyle);
  assert.equal(epStroke.lineWidth, akunStroke.lineWidth);
  assert.equal(epFill.textAlign, akunFill.textAlign);
  assert.equal(epFill.textBaseline, akunFill.textBaseline);
  assert.equal(epFill.lineJoin, akunFill.lineJoin);
});

test('episode lanjutan tersembunyi saat tanpaDialog dan saat layar akhir', () => {
  const al = buatAlur({ episode: 3, akhir: 'tamat' });
  assert.equal(al.episode, 3);
  assert.ok(al.akhir);

  const normal = buatCtx();
  S.gambarTeks(normal.ctx, al, 1, {});
  assert.ok(normal.gambar.some(x => x.op === 'fill' && x.teks === 'Episode 3' && x.x === 540 && x.y === 1545));

  const sampul = buatCtx();
  S.gambarTeks(sampul.ctx, al, 1, { tanpaDialog: true });
  assert.equal(sampul.gambar.some(x => /^Episode /.test(x.teks)), false);

  const akhir = buatCtx();
  S.gambarTeks(akhir.ctx, al, al.akhir.t0 + 0.5, {});
  assert.equal(akhir.gambar.some(x => /^Episode /.test(x.teks)), false);
});

test('mintaAtur menyertakan petunjuk totalEpisode untuk episode awal, menjelang tamat, dan terakhir', () => {
  const ep1 = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Hujan di gunung', episode: 1, totalEpisode: 5 });
  assert.match(ep1.sistem, /episode 1 dari rencana 5 episode/i);

  const ep4 = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Lanjut', lanjut: true, seri: 'Gunung', episode: 4, totalEpisode: 5, ingatan: { ringkasan: ['Mulai'] } });
  assert.match(ep4.sistem, /episode 4 dari 5 episode/i);
  assert.match(ep4.sistem, /sisa 1 episode/i);

  const ep5 = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Lanjut', lanjut: true, seri: 'Gunung', episode: 5, totalEpisode: 5, akhir: 'tamat', ingatan: { ringkasan: ['Mulai'] } });
  assert.match(ep5.sistem, /episode 5 dari 5 episode/i);
  assert.match(ep5.sistem, /episode terakhir/i);
});

test('tulisAi memaksa akhir bersambung di awal dan tamat di episode terakhir sesuai totalEpisode', async () => {
  const jawabDummy = () => ({
    judul: 'Kabut Gunung',
    judulLayar: '',
    seri: 'Pos Gunung',
    musik: 'horor',
    tokoh: [{ nama: 'Danu', jenis: 'L', usia: 'dewasa', rambut: 'pendek', warnaRambut: 'hitam', baju: 'jaket', warnaBaju: 'abu', suara: 'Puck', caraBicara: 'tegang' }],
    pembuka: [
      { jenis: 'kejadian', baris: [{ siapa: 'Danu', teks: 'Pintunya terbuka sendiri lagi.' }] },
      { jenis: 'tanya', baris: [{ siapa: 'Danu', teks: 'Siapa yang di luar?' }] },
      { jenis: 'intip', baris: [{ siapa: 'Danu', teks: 'Ada bayangan di kabut.' }] }
    ],
    pembukaTerbaik: 0,
    adegan: [{ latar: 'posronda', waktu: 'malam', hadir: ['Danu'], baris: [{ siapa: 'Danu', teks: 'Hujannya makin deras malam ini.' }] }],
    catatanSeri: { ringkasan: 'Danu mendengar suara di luar pos.', fakta: ['Danu di pos'], terbuka: 'Siapa yang mengetuk?' },
    caption: 'Kabut turun lagi.',
    tagar: ['horor'],
    kataKunci: 'kabut',
    cekFakta: [],
    periksa: { janjiDibayar: true, akhirMenyambung: true, sesuaiSumber: true }
  });

  const lihat = [];
  const r1 = await S.tulisAi({
    data: { mode: 'ide', bentuk: 'cerita', ide: 'Hujan gunung', episode: 1, totalEpisode: 3, akhir: 'tamat', ajakan: 'tanpa', adegan: [] },
    dasar: S.proyekBaru(' '),
    pemain: {},
    tanya: async d => { lihat.push({ episode: d.episode, totalEpisode: d.totalEpisode, akhir: d.akhir }); return jawabDummy(); }
  });
  assert.equal(lihat[0].akhir, 'bersambung');
  assert.equal(r1.q.akhir, 'bersambung');

  const lihat3 = [];
  const r3 = await S.tulisAi({
    data: { mode: 'ide', bentuk: 'cerita', ide: 'Hujan gunung', lanjut: true, seri: 'Pos Gunung', episode: 3, totalEpisode: 3, akhir: 'bersambung', ajakan: 'tanpa', adegan: [] },
    dasar: S.proyekBaru(' '),
    pemain: {},
    tanya: async d => { lihat3.push({ episode: d.episode, totalEpisode: d.totalEpisode, akhir: d.akhir }); return jawabDummy(); }
  });
  assert.equal(lihat3[0].akhir, 'tamat');
  assert.equal(r3.q.akhir, 'tamat');
});
