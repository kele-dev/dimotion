import test from 'node:test';
import assert from 'node:assert/strict';
import { uraiRss, gabung } from '../dimotion/topik.mjs';

const ANTARA = { nama: 'Antara', situs: ['antaranews.com'] };
const xml = `<rss><channel>
<item><title><![CDATA[Gadget Baru Rilis &amp; Uji]]></title><link>https://antaranews.com/berita/1</link><pubDate>Wed, 31 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Isi <b>berita</b> pertama</p>]]></description></item>
<item><title>Lewat HTTP</title><link>http://antaranews.com/berita/2</link></item>
<item><title>Situs lain</title><link>https://jahat.example/berita/3</link></item>
<item><title>Subdomain</title><link>https://tekno.antaranews.com/berita/4</link><pubDate>Thu, 01 Jan 2027 10:00:00 GMT</pubDate></item>
</channel></rss>`;

test('uraiRss hanya menerima tautan https milik media itu dan membersihkan isi', () => {
  const b = uraiRss(xml, ANTARA);
  assert.deepEqual(b.map(x => x.url), ['https://antaranews.com/berita/1', 'https://tekno.antaranews.com/berita/4']);
  assert.equal(b[0].judul, 'Gadget Baru Rilis & Uji');
  assert.match(b[0].ringkas, /Isi berita pertama/);
  assert.equal(b[0].tanggal, '2026-12-31T10:00:00.000Z');
  assert.equal(b[1].tanggal, '2027-01-01T10:00:00.000Z');
});

test('gabung menyatukan berita sama dari media lain dan membuang judul kembar', () => {
  const hari = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString();
  const a = { judul: 'Apple Rilis iPhone 18 Lipat Baru', ringkas: 'Fitur lipat dan kamera baru', url: 'https://techcrunch.com/a', media: 'TechCrunch', tanggal: hari(0) };
  const b = { judul: 'Apple Rilis iPhone 18 Lipat Baru', ringkas: 'Kamera dan fitur lipat', url: 'https://antaranews.com/b', media: 'Antara', tanggal: hari(1) };
  const kembar = { judul: 'Apple Rilis iPhone 18 Lipat Baru', ringkas: 'Kamera dan fitur lipat', url: 'https://antaranews.com/b2', media: 'Antara', tanggal: hari(0) };
  const c = { judul: 'Samsung Umumkan TV 8K Murah', ringkas: 'Harga TV turun', url: 'https://antaranews.com/c', media: 'Antara', tanggal: hari(0) };
  const g = gabung([a, b, kembar, c]);
  assert.equal(g.length, 2);
  const utama = g.find(x => /iPhone/.test(x.judul));
  assert.equal(utama.media, 'Antara');
  assert.equal(utama.lain.length, 1);
  assert.equal(utama.lain[0].media, 'TechCrunch');
  const jauh = { judul: 'Samsung Umumkan TV 8K Murah', ringkas: 'Harga TV turun', url: 'https://cnnindonesia.com/x', media: 'CNN Indonesia', tanggal: hari(6) };
  assert.equal(gabung([c, jauh]).length, 1); // judul persis sama dibuang walau beda media dan hari
  const beda = { judul: 'Samsung Pamer TV 8K Murah', ringkas: 'Harga TV turun', url: 'https://cnnindonesia.com/y', media: 'CNN Indonesia', tanggal: hari(6) };
  const terpisah = gabung([c, beda]);
  assert.equal(terpisah.length, 2); // berita mirip yang berjarak lebih dari tiga hari tidak digabung
});
