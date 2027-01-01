import test from 'node:test';
import assert from 'node:assert/strict';
import '../dimotion/data.js';
import '../dimotion/otomatis.js';
import '../dimotion/prompt.js';
import '../dimotion/alur.js';

const S = globalThis.dimotion;

test('genre non-drama mengganti aturan dunia dan konflik tanpa template gosip tetangga', () => {
  const seram = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Hujan di kaki gunung' });
  assert.match(seram.sistem, /horor atau misteri pendek yang mencekam/);
  assert.match(seram.sistem, /kejadian janggal, tanda bahaya/);
  assert.doesNotMatch(seram.sistem, /gengsi, salah paham, gosip, utang/);
  assert.doesNotMatch(seram.sistem, /warung, kos, atau hajatan/);

  const lucu = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'lucu', ide: 'Salah masuk kelas' });
  assert.match(lucu.sistem, /komedi pendek yang mengundang tawa/);
  assert.match(lucu.sistem, /punchline/);

  const haru = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'haru', ide: 'Bekal ibu' });
  assert.match(haru.sistem, /menyentuh emosi/);

  const kejutan = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'kejutan', ide: 'Surat tua' });
  assert.match(kejutan.sistem, /plot twist/);
});

test('dataSendiri memakai genre secara otonom saat dipilih, dan tetap pakai S.IDE bila kosong/drama', () => {
  const buku = S.rapiBuku(null);
  const seram = S.dataSendiri(buku, () => 0, 'seram');
  assert.equal(seram.sendiri, true);
  assert.equal(seram.jenisIde, 'seram');
  assert.equal(seram.percikan, '');
  assert.match(seram.ide, /bergenren? seram|bergenr?e seram|seram/i);
  assert.doesNotMatch(seram.ide, /Dunianya:|Percikannya:/);

  const bawaan = S.dataSendiri(buku, () => 0);
  assert.match(bawaan.ide, /Dunianya:/);
  assert.match(bawaan.ide, /Percikannya:/);

  const drama = S.dataSendiri(buku, () => 0, 'drama');
  assert.match(drama.ide, /Dunianya:/);
});

test('genre dramatis dipandu narator dan memakai susunan enam bagian, genre lain tetap berbasis dialog', () => {
  const minta = o => S.mintaAtur({ mode: 'ide', bentuk: 'cerita', ide: 'Jam tangan ayah', ...o }).sistem;
  for (const nada of [undefined, 'drama', 'seram', 'haru', 'kejutan']) {
    const s = minta({ nada });
    assert.match(s, /Narator memandu/); assert.match(s, /pasangan kontras/); assert.match(s, /pola paradoks\/kontras 2 baris/);
    assert.doesNotMatch(s, /Narator hampir tidak pernah bicara/);
  }
  for (const nada of ['lucu', 'edukasi', 'sindiran', 'motivasi', 'promosi']) {
    const s = minta({ nada });
    assert.match(s, /Narator hampir tidak pernah bicara/); assert.doesNotMatch(s, /pasangan kontras/);
  }
  assert.match(minta({ akhir: 'bersambung' }), /Berhenti tepat di situ/);
  assert.match(minta({ akhir: 'tamat' }), /menjawab pembukanya/);
  assert.match(minta({ lanjut: true, episode: 2, seri: 'Gang Mawar' }), /sambung dari pertanyaan terakhir/);
});

test('pemeriksa menerima narator yang memandu, tapi menolak naskah yang seluruhnya narator', () => {
  const cek = (teks, k) => { const p = S.proyekBaru(teks); p.bentuk = 'cerita'; p.adegan[0].baris.forEach(b => { if (b.siapa !== 'Narator') b.emosi = 'kaget'; }); return S.periksaNaskah(p).find(x => x.kunci === k).ok; };
  const campur = 'Narator: Jam itu berhenti kemarin.\nIbu: Kok bunyi lagi?\nNarator: Ayah tidak menjawab.\nIbu: Yah?\nNarator: Kursinya kosong.\nIbu: Siapa yang duduk di sini?';
  assert.equal(cek(campur, 'narator'), true); assert.equal(cek(campur, 'tanpaSuara'), true);
  const semua = 'Narator: Jam itu berhenti kemarin.\nNarator: Malamnya bunyi lagi.\nNarator: Kursinya kosong.\nNarator: Lampunya mati.';
  assert.equal(cek(semua, 'narator'), false); assert.equal(cek(semua, 'tanpaSuara'), false);
});

test('struktur lanjutan @waktunya.malam: hook mandiri sekuel, eskalasi motif, petunjuk indra, SFX/musik seram, dan penutup tamat', () => {
  const lanjut = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Lanjut', lanjut: true, seri: 'Rumah Abah', episode: 2, totalEpisode: 4, ingatan: { ringkasan: ['Malam pertama janggal.'] } }).sistem;
  assert.match(lanjut, /berdiri sendiri bagi penonton baru/);
  assert.match(lanjut, /eskalasi motif atau hitungan/);
  assert.match(lanjut, /petunjuk indra/);
  assert.match(lanjut, /langkah, derit, jantung/);
  assert.match(lanjut, /mistis, psikologis, misteri/);
  assert.match(lanjut, /Cerita seram dan haru tidak memakai drum, trombon, atau jangkrik/);

  const tamat = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Akhir', akhir: 'tamat' }).sistem;
  assert.match(tamat, /Sematkan satu rincian konkret/);
  assert.match(tamat, /menggemakan lagi benda, janji, atau kalimat pembuka/);

  const lucu = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'lucu', ide: 'Salah pesan', akhir: 'tamat' }).sistem;
  assert.match(lucu, /akibat yang lucu atau hangat/);
  assert.match(lucu, /Tidak perlu angka\./);
});

test('periksaNaskah tamat mengizinkan penutup Narator untuk genre dipandu, menolak pertanyaan menggantung, dan ketat untuk komedi', () => {
  const cekAkhir = (teks, o, pExtra) => {
    const p = S.proyekBaru(teks);
    p.bentuk = 'cerita';
    p.akhir = 'tamat';
    Object.assign(p, pExtra || {});
    return S.periksaNaskah(p, o).find(x => x.kunci === 'akhir');
  };
  const naratorTuntas = 'Budi: Maafkan aku.\nNarator: Sejak malam itu, pintu itu tak pernah dikunci lagi.';
  const naratorTanya = 'Budi: Maafkan aku.\nNarator: Tapi siapa yang mengetuk semalam?';

  assert.equal(cekAkhir(naratorTuntas, { nada: 'seram' }).ok, true);
  assert.equal(cekAkhir(naratorTuntas, {}).ok, true);
  assert.equal(cekAkhir(naratorTanya, { nada: 'seram' }).ok, false);
  assert.equal(cekAkhir(naratorTuntas, { nada: 'lucu' }).ok, false);
});

test('POV personal vs kolektif, kontras visual latar, dan sinkronisasi mintaNilai untuk kerangka 6 babak', () => {
  const baru = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Tragedi lembah' }).sistem;
  assert.match(baru, /konflik rumah, kos, vila, kantor, sekolah, atau personal/);
  assert.match(baru, /tragedi massal, kisah nyata sejarah, atau legenda desa/);
  assert.match(baru, /bedakan suasana tempat atau waktunya/);

  const p = S.proyekBaru('Budi: Pintunya masih terkunci.\nNarator: Pagi itu desa sunyi.');
  p.bentuk = 'cerita';
  const nilaiAwal = S.mintaNilai(p, { nada: 'seram' }).sistem;
  assert.match(nilaiAwal, /pembuka memuat paradoks konkret/);
  assert.match(nilaiAwal, /pasangan kontras dan tanda indra janggal/);
  assert.match(nilaiAwal, /benda\/larangan awal muncul lagi di akhir/);

  const nilaiLanjut = S.mintaNilai(p, { nada: 'seram', lanjut: true }).sistem;
  assert.match(nilaiLanjut, /pembuka 2 barisnya berdiri sendiri bagi penonton baru/);

  const nilaiLucu = S.mintaNilai(p, { nada: 'lucu' }).sistem;
  assert.doesNotMatch(nilaiLucu, /berkerangka dramatis\/seram/);

  const pFakta = S.proyekBaru('Narator: Harga naik lima persen.');
  pFakta.bentuk = 'fakta';
  assert.doesNotMatch(S.mintaNilai(pFakta, { nada: 'seram' }).sistem, /berkerangka dramatis\/seram/);
});

test('penanda [TAMAT] otomatis di aturan caption, captionSendiri, dan teksCaption hanya untuk episode penutup seri', () => {
  const capTamat = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Akhir', lanjut: true, episode: 4, akhir: 'tamat', seri: 'Abah' }).sistem;
  assert.match(capTamat, /Awali baris pertama dengan "\[TAMAT\] "/);

  const capTunggal = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Tunggal', episode: 1, akhir: 'tamat' }).sistem;
  assert.doesNotMatch(capTunggal, /\[TAMAT\]/);

  const capSambung = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Lanjut', lanjut: true, episode: 2, akhir: 'bersambung', seri: 'Abah' }).sistem;
  assert.doesNotMatch(capSambung, /\[TAMAT\]/);

  const pTamat = S.proyekBaru('Sari: Akhirnya selesai.');
  Object.assign(pTamat, { bentuk: 'cerita', seri: 'Abah', episode: 4, akhir: 'tamat', judul: 'Malam Terakhir' });
  assert.match(S.captionSendiri(pTamat).caption, /Abah, episode 4 \[TAMAT\]: Malam Terakhir\./);

  const pCustom = S.bersih({ ...pTamat, keterangan: { caption: 'Semua sudah jelas malam itu.', tagar: ['horor'] } });
  assert.match(S.teksCaption(pCustom), /^\[TAMAT\] Eps 4\. Abah\nSemua sudah jelas malam itu\./);

  const pSudahTamat = S.bersih({ ...pTamat, keterangan: { caption: '[TAMAT] Akhir kisah Abah.', tagar: ['horor'] } });
  assert.equal((S.teksCaption(pSudahTamat).match(/\[TAMAT\]/g) || []).length, 1);

  const pEp1 = S.proyekBaru('Sari: Mulai lagi.');
  Object.assign(pEp1, { bentuk: 'cerita', seri: 'Abah', episode: 1, akhir: 'tamat', judul: 'Awal' });
  assert.doesNotMatch(S.captionSendiri(pEp1).caption, /\[TAMAT\]/);
  assert.doesNotMatch(S.teksCaption(pEp1), /\[TAMAT\]/);
});

test('hindari tidak memblokir akibat pada genre dipandu, periksaNaskah cek porsiNarator, dan tulisAi normalisasi musik seram', async () => {
  const sistem = S.mintaAtur({ mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Kos kosong', hindari: ['akibat', 'kejadian'] }).sistem;
  assert.match(sistem, /Jangan pakai jenis kejadian,/);
  assert.doesNotMatch(sistem, /Jangan pakai jenis akibat/);

  // pasangAtur tetap mempertahankan pembuka akibat saat hindari berisi akibat
  const mkJawaban = musik => ({
    judul: 'Misteri Kos', judulLayar: '', musik, seri: 'Kos Mawar', pencerita: 'Rian',
    tokoh: [{ nama: 'Rian', jenis: 'L', usia: 'dewasa', rambut: 'pendek', warnaRambut: 'hitam', baju: 'kaos', warnaBaju: 'biru', suara: 'Puck', caraBicara: 'tenang' }],
    pembuka: [
      { jenis: 'akibat', baris: [{ siapa: 'Narator', teks: 'Lima malam mi terus hilang.' }, { siapa: 'Rian', teks: 'Padahal pintunya terkunci!', emosi: 'kaget' }] },
      { jenis: 'pengakuan', baris: [{ siapa: 'Rian', teks: 'Aku mengunci dapur jam sebelas.' }] }
    ],
    pembukaTerbaik: 0,
    adegan: [{ latar: 'Dapur Kos', waktu: 'malam', hadir: ['Rian'], baris: Array.from({ length: 12 }, (_, i) => ({ siapa: 'Rian', teks: 'Baris dialog nomor ' + (i + 1) + '.', emosi: 'netral' })) }],
    catatanSeri: { ringkasan: 'Mi hilang.', fakta: ['Rian penghuni kos.'], terbuka: '' },
    caption: '', tagar: [], kataKunci: '', cekFakta: [], periksa: { janjiDibayar: true, akhirMenyambung: true, sesuaiSumber: true }
  });

  const pCek = S.proyekBaru(Array.from({ length: 12 }, (_, i) => 'Rian: Dialog ' + i + '.').join('\n'));
  pCek.bentuk = 'cerita';
  assert.equal(S.periksaNaskah(pCek, { nada: 'seram' }).find(x => x.kunci === 'porsiNarator').ok, false);
  pCek.musik = 'tegang';
  assert.equal(S.periksaNaskah(pCek, { nada: 'seram' }).find(x => x.kunci === 'musikSeram').ok, false);
  pCek.musik = 'misteri';
  assert.equal(S.periksaNaskah(pCek, { nada: 'seram' }).find(x => x.kunci === 'musikSeram').ok, true);

  const { q } = await S.tulisAi({
    data: { mode: 'ide', bentuk: 'cerita', nada: 'seram', ide: 'Kos', panjang: 'd50', ajakan: 'tanpa', hindari: ['akibat'] },
    dasar: S.proyekBaru(' '), pemain: {}, tanya: async () => mkJawaban('tegang')
  });
  assert.equal(q.hook.jenis, 'akibat');
  assert.equal(q.musik, 'misteri');
});
