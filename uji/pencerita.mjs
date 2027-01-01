import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion;
const suaraNarator = p => S.semuaMinta(p)[p.adegan.flatMap(a => a.baris).find(b => b.siapa === 'Narator').id].suara;

test('narator meminjam suara tokoh pencerita di semua layanan', () => {
  const p = S.proyekBaru('Narator: Aku lihat Ibu pulang.\nNila: Ibu dari mana?'), c = S.tokoh(p, 'Nila');
  Object.assign(c, { suaraApi: 'Leda', suaraEleven: 'suaraNila' }); p.suaraNaratorEleven = 'suaraNarator';
  assert.equal(suaraNarator(p), 'Charon');
  p.pencerita = 'nila'; assert.equal(suaraNarator(p), 'Leda');
  assert.equal(S.bersih(JSON.parse(JSON.stringify(p))).pencerita, 'nila');
  p.layananSuara = 'eleven'; assert.equal(suaraNarator(p), 'suaraNila');
  p.pencerita = 'Orang Lain'; assert.equal(suaraNarator(p), 'suaraNarator');
});

test('AI diminta memilih pencerita, tetap sama di seri, dan seri lama tetap orang ketiga', () => {
  const minta = o => S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Jam tangan ayah', ...o }), ada = m => m.skema.required.includes('pencerita');
  const baru = minta({}); assert.ok(ada(baru)); assert.match(baru.sistem, /memakai kata aku/);
  const lanjut = minta({ lanjut: true, episode: 2, pencerita: 'Nila' }); assert.ok(ada(lanjut)); assert.match(lanjut.sistem, /Naratornya tetap Nila/);
  const lama = minta({ lanjut: true, episode: 2 }); assert.ok(!ada(lama)); assert.match(lama.sistem, /menyebut tokoh dengan namanya/);
  const lucu = minta({ nada: 'lucu' }); assert.ok(!ada(lucu)); assert.doesNotMatch(lucu.sistem, /memakai kata aku/);
});

test('pencerita dari AI terpasang, bertahan saat revisi, dan terbawa ke episode berikutnya', async () => {
  const tokoh = (nama, usia, suara) => ({ nama, jenis: 'P', usia, rambut: 'panjang', warnaRambut: 'hitam', baju: 'kaos', warnaBaju: 'merah', suara, caraBicara: 'pelan' });
  const jawaban = { judul: 'Jam Ayah', judulLayar: '', musik: 'sedih', seri: 'Rumah Nila', pencerita: 'Nila', tokoh: [tokoh('Nila', 'remaja', 'Leda'), tokoh('Ibu', 'paruh', 'Sulafat')],
    pembuka: [{ jenis: 'kejadian', baris: [{ siapa: 'Narator', teks: 'Jam Ayah berhenti kemarin.' }, { siapa: 'Ibu', teks: 'Ayah belum pulang?', emosi: 'kaget' }] }], pembukaTerbaik: 0,
    adegan: [{ latar: 'ruangtamu', waktu: 'malam', hadir: ['Nila', 'Ibu'], baris: [{ siapa: 'Narator', teks: 'Aku tidak berani menjawab.' }, { siapa: 'Nila', teks: 'Bu, jamnya bunyi lagi.', emosi: 'takut' }] }],
    catatanSeri: { ringkasan: 'Jam berhenti.', fakta: ['Nila anak Ibu.'], terbuka: 'Siapa yang memutar jam?' }, caption: '', tagar: [], kataKunci: '', cekFakta: [], periksa: { janjiDibayar: true, akhirMenyambung: true, sesuaiSumber: true } };
  const diminta = [], tulis = async j => (await S.tulisAi({ data: { mode: 'ide', bentuk: 'cerita', ide: 'Jam', panjang: 'd50', ajakan: 'tanpa' }, dasar: S.proyekBaru(' '), pemain: {}, tanya: async d => { diminta.push(d); return j; } })).q;
  const q = await tulis(jawaban); assert.equal(q.pencerita, 'Nila'); assert.equal(suaraNarator(q), 'Leda');
  assert.equal(diminta.length, 2); assert.equal(diminta[1].pencerita, 'Nila');
  assert.ok(S.periksaNaskah(q).find(x => x.kunci === 'pencerita').ok);
  assert.equal(S.dataLanjut(S.rapiBuku(S.catatBuku(S.rapiBuku(null), q, 'a1')), 'rumah nila').pencerita, 'Nila');
  const tanpa = await tulis({ ...jawaban, pencerita: 'Tidak Ada' }); assert.equal(tanpa.pencerita, '');
  assert.ok(!S.periksaNaskah(tanpa).find(x => x.kunci === 'pencerita').ok);
});
