// dimotion: sambungan halaman editor ke server di komputer ini. Dipisah dari aplikasi.js supaya bisa diuji.
(function (root) {
  const S = root.dimotion;
  const kepala = (ruang, ekstra) => Object.assign({ 'x-studio': '1', 'x-ruang': ruang || 'umum' }, ekstra || {});
  const kirimKe = async (u, m, b, ruang, ambil) => {
    let r, jawaban;
    try { jawaban = await (ambil || fetch)(u, { method: m || 'GET', headers: kepala(ruang, { 'content-type': 'application/json' }), body: b === undefined ? undefined : JSON.stringify(b) }); r = await jawaban.json(); }
    catch (e) { throw new Error('dimotion di komputer ini tidak menjawab. Pastikan jendela hitamnya masih terbuka.'); }
    if (r.salah) throw Object.assign(new Error(r.salah), { status: jawaban.status, kode: r.kode, layanan: r.layanan, gratis: r.gratis });
    return r;
  };
  S.kepala = kepala; S.kirimKe = kirimKe;
})(typeof globalThis !== 'undefined' ? globalThis : window);
