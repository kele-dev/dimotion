// dimotion: topik berita tech dari RSS media, dibaca langsung oleh komputer ini. Isi berita hanya bahan: tidak pernah dijalankan atau dianggap perintah.
const MEDIA = [
  { nama: 'Antara', rss: 'https://www.antaranews.com/rss/tekno.xml', situs: ['antaranews.com'] },
  { nama: 'CNN Indonesia', rss: 'https://www.cnnindonesia.com/teknologi/rss', situs: ['cnnindonesia.com'] },
  { nama: 'Jagat Review', rss: 'https://www.jagatreview.com/feed/', situs: ['jagatreview.com', 'jagatplay.com', 'jagatoc.com'] },
  { nama: 'TechCrunch', rss: 'https://techcrunch.com/feed/', situs: ['techcrunch.com'] }
];
const UJI = process.env.DIMOTION_UJI_BERITA || '', HARI = 3;
const milik = (u, m) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.port && m.situs.some(s => x.hostname === s || x.hostname.endsWith('.' + s)); } catch { return false; } };
// Hanya membuka alamat https milik media itu sendiri, juga setelah dialihkan.
const ambil = async (u, m, maks) => {
  for (let i = 0; i < 5; i++) {
    if (!milik(u, m)) throw new Error('alamatnya di luar situs medianya'); const r = await fetch(UJI ? UJI + '/?u=' + encodeURIComponent(u) : u, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (compatible; dimotion; pembaca RSS pribadi)', accept: 'application/rss+xml, application/xml, text/html;q=0.9, */*;q=0.5' }, signal: AbortSignal.timeout(15000) });
    if (r.status >= 300 && r.status < 400) { u = new URL(r.headers.get('location') || '', u).href; continue; } if (!r.ok) throw new Error('dijawab ' + r.status); const c = []; let n = 0; for await (const x of r.body) { c.push(x); if ((n += x.length) > maks) break; } return Buffer.concat(c).toString('utf8');
  } throw new Error('dialihkan terus');
};
const NAMA = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '...', ndash: '-', mdash: '-', lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', bull: '-' }, huruf = t => t.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (a, k) => { if (k[0] !== '#') return NAMA[k.toLowerCase()] ?? a; const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1); return n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' '; });
const polos = t => huruf(huruf(String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<(script|style|figure|iframe|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|h\d|li|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ')).replace(/[<>\u0000-\u0009\u000b-\u001f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
const tag = (x, n) => (new RegExp('<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>', 'i').exec(x) || [])[1] || '';
export const uraiRss = (xml, m) => (xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || []).slice(0, 60).map(x => {
  const url = polos(tag(x, 'link')).trim() || (/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)/i.exec(x) || /<link[^>]*href=["']([^"']+)/i.exec(x) || [])[1] || '', t = new Date(polos(tag(x, 'pubDate') || tag(x, 'published') || tag(x, 'updated') || tag(x, 'dc:date'))), ringkas = polos(tag(x, 'description') || tag(x, 'summary')), penuh = polos(tag(x, 'content:encoded') || tag(x, 'content'));
  return { judul: polos(tag(x, 'title')).replace(/\n/g, ' ').slice(0, 200), url: huruf(url).split('#')[0], tanggal: isNaN(t) ? '' : t.toISOString(), ringkas: ringkas.replace(/\n/g, ' ').slice(0, 400), penuh: penuh.length > ringkas.length ? penuh.slice(0, 6000) : ringkas.slice(0, 6000), media: m.nama };
}).filter(b => b.judul && milik(b.url, m));

// Berita yang sama dari media lain dikenali dari nama dan angka di judulnya, jadi tetap cocok walau beda bahasa.
const UMUM = new Set('the a an of to in on for and with new is are this that how why what its from by at as after yang dan di ke dari ini itu untuk dengan pada bisa akan jadi ada tidak resmi rilis fitur terbaru baru indonesia cara harga aplikasi ponsel hp smartphone ai apps app google apple microsoft meta samsung'.split(' '));
const ciri = b => { const k = new Set(), besar = new Set(); for (const w of (b.judul + ' ' + b.ringkas.slice(0, 160)).match(/[\p{L}\p{N}][\p{L}\p{N}.+-]*/gu) || []) { const l = w.toLowerCase().replace(/[.+-]+$/, ''); if (l.length < 2 || UMUM.has(l)) continue; if (/\d/.test(w) && l.length > 1 || /^\p{Lu}/u.test(w)) besar.add(l); k.add(l); } return { k, besar }; };
const sama = (a, b) => { const n = [...a.besar].filter(x => b.besar.has(x)).length, j = [...a.k].filter(x => b.k.has(x)).length; return n >= 3 || n >= 2 && j / Math.min(a.k.size, b.k.size) >= .3; };
export const gabung = daftar => { const h = []; for (const b of daftar.slice().sort((x, y) => y.tanggal.localeCompare(x.tanggal))) { b.ciri = ciri(b); const q = h.find(x => x.media !== b.media && Math.abs(new Date(x.tanggal) - new Date(b.tanggal)) < 3 * 864e5 && sama(x.ciri, b.ciri)); if (q) { if (!q.lain.some(y => y.media === b.media)) q.lain.push(b); } else if (!h.some(x => x.judul.toLowerCase() === b.judul.toLowerCase())) h.push(Object.assign(b, { lain: [] })); } return h.map(x => { const i = x.media === 'TechCrunch' ? x.lain.findIndex(y => y.media !== 'TechCrunch') : -1; if (i < 0) return x; const { lain, ...luar } = x, y = lain[i]; return Object.assign(y, { lain: [luar].concat(lain.filter((_, k) => k !== i)) }); }); }; // judul berbahasa Indonesia didahulukan

let simpan = null, sedang = null;
const muat = async () => {
  const gagal = [], semua = [], hasil = await Promise.allSettled(MEDIA.map(async m => { const b = uraiRss(await ambil(m.rss, m, 4e6), m); if (!b.length) throw new Error('RSS-nya kosong'); return b; })); hasil.forEach((r, i) => r.status === 'fulfilled' ? semua.push(...r.value) : gagal.push({ media: MEDIA[i].nama, salah: r.reason.cause?.code || r.reason.message }));
  const batas = Date.now() - HARI * 864e5, baru = semua.filter(b => b.tanggal && +new Date(b.tanggal) > batas && +new Date(b.tanggal) < Date.now() + 864e5), g = gabung(baru); g.sort((a, b) => (b.lain.length > 0) - (a.lain.length > 0) || b.tanggal.localeCompare(a.tanggal)); g.forEach((b, i) => b.id = String(i)); return { waktu: Date.now(), berita: g.slice(0, 40), gagal };
};
export const daftarTopik = async paksa => { if (!simpan || paksa && Date.now() - simpan.waktu > 20000 || Date.now() - simpan.waktu > 20 * 6e4) { sedang = sedang || muat().finally(() => sedang = null); simpan = await sedang; } const luar = b => ({ judul: b.judul, url: b.url, media: b.media, tanggal: b.tanggal }); return { waktu: new Date(simpan.waktu).toISOString(), gagal: simpan.gagal, media: MEDIA.map(m => m.nama), berita: simpan.berita.map(b => Object.assign(luar(b), { id: b.id, ringkas: b.ringkas.slice(0, 220), lain: b.lain.map(luar) })) }; };
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], tgl = t => { const d = new Date(t); return isNaN(d) ? '' : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
// Mengambil isi beritanya saat dipilih. Bila halamannya tidak bisa dibaca, ringkasan dari RSS yang dipakai.
export const isiTopik = async url => {
  const b = simpan && simpan.berita.find(x => x.url === url); if (!b) throw new Error('Beritanya tidak ada lagi di daftar. Muat ulang daftarnya.');
  const baca = async x => { const m = MEDIA.find(y => y.nama === x.media); let isi = ''; try { const h = await ambil(x.url, m, 3e6), art = tag(h, 'article') || tag(h, 'main') || h; isi = (art.replace(/<(script|style|nav|aside|footer|figure)\b[\s\S]*?<\/\1>/gi, ' ').match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || []).map(polos).filter(y => y.length > 40).join('\n'); } catch { } return (isi.length > x.penuh.length ? isi : x.penuh || x.ringkas).slice(0, 4500); };
  const sumber = [b, ...b.lain.slice(0, 2)], teks = await Promise.all(sumber.map(baca)), jatah = sumber.length > 1 ? 3000 : 4500; const luar = x => ({ judul: x.judul, media: x.media, tanggal: tgl(x.tanggal), url: x.url });
  return Object.assign(luar(b), { lain: b.lain.slice(0, 2).map(luar), isi: sumber.map((x, i) => `[Sumber ${i + 1}: ${x.media}, ${tgl(x.tanggal)}] ${x.judul}\n${teks[i].slice(0, jatah)}`).join('\n\n') });
};
