// dimotion di HP: menonton, menyetujui, meminta ulang, menyimpan video, dan menyalin caption. Semua teks ditulis sebagai teks biasa, bukan HTML.
(() => {
  'use strict';
  const $ = q => document.querySelector(q), isi = $('#isi'), keadaan = $('#keadaan');
  const b = (tag, o, ...anak) => { const e = document.createElement(tag); for (const k in o || {}) { const v = o[k]; if (v === undefined || v === false || v === null) continue; if (k === 'teks') e.textContent = v; else if (k === 'kelas') e.className = v; else if (/^on/.test(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const a of anak.flat()) if (a) e.append(a); return e; };
  const kabar = (t, ms) => { const k = $('#kabar'); k.textContent = t; k.classList.add('ada'); clearTimeout(kabar.t); kabar.t = setTimeout(() => k.classList.remove('ada'), ms || 3500); };
  const jam = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const waktu = t => { const d = new Date(t), n = new Date(); if (isNaN(d)) return ''; const beda = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); return (beda === 0 ? 'hari ini' : beda === 1 ? 'besok' : beda === -1 ? 'kemarin' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })) + ' pukul ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
  const minta = async (u, badan) => {
    let r, j; try { r = await fetch('/hp/' + u, badan === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json', 'x-dimotion': '1' }, body: JSON.stringify(badan) }); j = await r.json(); } catch (e) { throw Object.assign(new Error('Laptop tidak terjangkau.'), { putus: true }); }
    if (r.status === 401) throw Object.assign(new Error(j.salah), { lepas: true }); if (!r.ok) throw new Error(j.salah || 'Belum berhasil. Coba lagi.'); return j;
  };
  // Clipboard yang baru tidak tersedia di alamat http, jadi dipakai cara lama.
  const salin = t => { const x = b('textarea', { readonly: true }); x.value = t; x.style.position = 'fixed'; x.style.top = '0'; x.style.opacity = '0'; document.body.append(x); x.focus(); x.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } x.remove(); return ok; };
  let data = null, putus = false, kini = { putar: '', ulang: '', caption: '', asli: false }, draf = {}, penuh = {}, kartu = new Map(), t = 0, lepas = false;
  const LANGKAH = { naskah: 'AI sedang menulis naskahnya', latar: 'Merancang latar', video: 'Videonya sedang digambar', sampul: 'Hampir selesai', suara: 'Suaranya sedang dibuat' };
  const kirim = async (u, badan, pesan, tombol) => { if (tombol) tombol.disabled = true; try { const j = await minta(u, badan); if (pesan) kabar(pesan, 5000); return j; } catch (e) { if (e.lepas) return hubungkan(); kabar(e.message, 6000); if (tombol) tombol.disabled = false; return null; } };
  const lakukan = async (u, badan, pesan, tombol) => { const j = await kirim(u, badan, pesan, tombol); if (j) { data = j; putus = false; gambar(); } return !!j; };
  const ganti = o => { Object.assign(kini, o); gambar(); };

  // ---------- kartu ----------
  const judul = x => b('div', { kelas: 'kata' }, b('h3', { teks: x.judul }), x.seri && b('p', { teks: x.seri + ', episode ' + x.episode }));
  const kartuJalan = x => b('article', { kelas: 'kartu' }, judul(x), x.keadaan === 'jalan' ? [b('progress', x.langkah === 'suara' || x.langkah === 'video' ? { max: 1, value: x.maju } : { max: 1 }), b('p', { kelas: 'redup', teks: x.info || (x.langkah === 'suara' ? x.jadi + ' dari ' + x.jumlah + ' dialog bersuara' : x.langkah === 'video' ? Math.round(x.maju * 100) + '% digambar' : LANGKAH[x.langkah] || 'Menyiapkan') })] : b('p', { kelas: 'redup', teks: (x.ulang ? 'Dibuat ulang. ' : '') + 'Menunggu giliran' }));
  const kartuGagal = x => b('article', { kelas: 'kartu salah' }, judul(x), b('p', { teks: x.teks }), b('div', { kelas: 'jajar' }, b('button', { type: 'button', teks: 'Coba lagi', onclick: e => lakukan('coba/' + x.id, {}, 'Dicoba lagi.', e.currentTarget) })));
  const formUlang = x => {
    const d = draf[x.id] || (draf[x.id] = { bagian: x.bisa.cerita ? 'cerita' : 'suara', catatan: '' }), pilih = (v, l) => { const r = b('input', { type: 'radio', name: 'bagian-' + x.id, value: v, onchange: () => { d.bagian = v; catat.hidden = v !== 'cerita'; } }); r.checked = d.bagian === v; return b('label', { kelas: 'pilih' }, r, l); };
    const area = b('textarea', { rows: 3, maxlength: 300, placeholder: 'Misalnya: akhirnya kurang lucu', oninput: e => { d.catatan = e.target.value; } }); area.value = d.catatan;
    const catat = b('label', null, 'Yang mau diubah, boleh kosong', area); catat.hidden = d.bagian !== 'cerita';
    return b('form', { onsubmit: async e => { e.preventDefault(); const tombol = e.currentTarget.querySelector('.utama'); if (await lakukan('ulang/' + x.id, { bagian: d.bagian, catatan: d.bagian === 'cerita' ? d.catatan : '' }, 'Masuk antrean. Video yang ini tetap disimpan.', tombol)) { delete draf[x.id]; ganti({ ulang: '', putar: '' }); } } },
      b('div', { role: 'group', 'aria-label': 'Bagian yang diulang' }, x.bisa.cerita && pilih('cerita', 'Cerita dan videonya'), x.bisa.suara && pilih('suara', 'Suaranya saja')), x.bisa.cerita && catat, b('p', { kelas: 'redup', teks: 'Memakai jatah AI-mu di laptop.' }), b('div', { kelas: 'jajar' }, b('button', { kelas: 'utama', teks: 'Buat ulang' }), b('button', { type: 'button', teks: 'Batal', onclick: () => ganti({ ulang: '' }) })));
  };
  const formTayang = x => { const e = b('input', { type: 'text', inputmode: 'text', maxlength: 20, placeholder: 'Misalnya 12.345 atau 12 rb', value: x.tayang === null ? '' : x.tayang.toLocaleString('id-ID') }); return b('form', { kelas: 'tayang', onsubmit: ev => { ev.preventDefault(); lakukan('tayang/' + x.id, { tayang: e.value }, e.value.trim() ? 'Tayangannya dicatat.' : 'Tayangannya dikosongkan.', ev.currentTarget.querySelector('button')); } }, b('label', null, 'Jumlah tayangan di Instagram', e), b('button', { teks: 'Catat' })); };
  const kartuVideo = x => {
    const putar = kini.putar === x.id, setuju = x.tinjau === 'setuju', ulang = kini.ulang === x.id, bisa = x.bisa.cerita || x.bisa.suara, buka = () => ganti({ putar: putar ? '' : x.id, asli: false }), asli = putar && x.asli && kini.asli;
    const v = putar && b('video', { controls: true, playsinline: true, autoplay: true, preload: 'metadata', src: '/hp/' + (asli ? 'asli' : 'video') + '/' + x.id, poster: x.sampul ? '/hp/sampul/' + x.id : undefined });
    return b('article', { kelas: 'kartu' }, b('div', { kelas: 'atas' + (x.sampul && !putar ? '' : ' polos') }, x.sampul && !putar && b('button', { type: 'button', kelas: 'sampul', 'aria-label': 'Tonton ' + x.judul, onclick: buka }, b('img', { src: '/hp/sampul/' + x.id, alt: '', loading: 'lazy' })),
      b('div', { kelas: 'kata' }, b('h3', { teks: x.judul }), x.seri && b('p', { teks: x.seri + ', episode ' + x.episode }), b('p', { kelas: 'redup', teks: [x.detik ? jam(x.detik) + ' menit' : '', x.versi > 1 ? 'versi ke-' + x.versi : '', x.mainan ? 'suara mainan' : '', 'selesai ' + waktu(x.waktu)].filter(Boolean).join(', ') }), (x.tinjau === 'ulang' || x.versi > 1) && x.catatan && b('p', { teks: 'Catatanmu: ' + x.catatan }))), v,
      putar && x.asli && b('div', { kelas: 'jajar' }, b('p', { kelas: 'redup', teks: asli ? 'Sedang memutar versi asli' : 'Sedang memutar versi ke-' + x.versi }), b('button', { type: 'button', teks: asli ? 'Putar versi ke-' + x.versi : 'Putar versi asli', onclick: () => ganti({ asli: !asli }) })),
      b('div', { kelas: 'jajar' }, b('button', { type: 'button', kelas: (putar || setuju ? '' : 'utama') + (setuju || x.tinjau === 'ulang' || !bisa || ulang ? '' : ' penuh'), teks: putar ? 'Tutup video' : 'Tonton', onclick: buka }), x.tinjau !== 'ulang' && !setuju && bisa && !ulang && b('button', { type: 'button', teks: 'Minta ulang', onclick: () => ganti({ ulang: x.id }) }), !setuju && b('button', { type: 'button', kelas: putar ? 'utama' : '', teks: 'Setujui', onclick: async e => { if (await lakukan('setuju/' + x.id, { ya: true }, 'Disetujui. Simpan videonya, lalu unggah sendiri.', e.currentTarget)) ganti({ putar: '', ulang: '', asli: false }); } })), ulang && formUlang(x),
      setuju && b('div', { kelas: 'jajar' }, b('a', { kelas: 'tombol utama', href: '/hp/video/' + x.id + '?unduh=1', download: '', teks: 'Simpan video', onclick: () => kabar('Kalau HP bertanya soal keamanan berkasnya, pilih Simpan.', 7000) }), x.caption && b('button', { type: 'button', teks: 'Salin caption', onclick: () => { if (salin(x.caption)) kabar('Caption tersalin.'); else { ganti({ caption: x.id }); kabar('Belum bisa menyalin sendiri. Tekan lama teksnya, lalu salin.', 6000); } } })),
      x.caption && (setuju || putar) && b('details', { open: kini.caption === x.id }, b('summary', { teks: 'Lihat caption' }), b('div', { kelas: 'caption', teks: x.caption })),
      setuju && x.tayang !== undefined && formTayang(x),
      setuju && b('div', { kelas: 'jajar' }, b('button', { type: 'button', teks: 'Batalkan persetujuan', onclick: e => lakukan('setuju/' + x.id, { ya: false }, 'Kembali ke Perlu ditonton.', e.currentTarget) })));
  };

  // ---------- halaman ----------
  // Kartu hanya digambar ulang kalau isinya berubah, supaya video yang sedang diputar dan catatan yang sedang diketik tidak terganggu.
  const ambil = (kunci, x, f) => { const tanda = JSON.stringify([x, kini.putar === x.id, kini.putar === x.id && kini.asli, kini.ulang === x.id, kini.caption === x.id]), l = kartu.get(kunci); if (l && l.tanda === tanda) { l.pakai = true; return l.e; } const e = f(x); kartu.set(kunci, { tanda, e, pakai: true }); return e; };
  const susun = (induk, anak) => { anak = anak.filter(Boolean); for (const e of [...induk.children]) if (!anak.includes(e)) e.remove(); anak.forEach((e, i) => { if (induk.children[i] !== e) induk.insertBefore(e, induk.children[i] || null); }); };
  const bagian = {}; const seksi = (k, nama, d, f, batas) => { if (!d.length) return null; const s = bagian[k] || (bagian[k] = b('section', { 'aria-label': nama })), h = s.kepala || (s.kepala = b('h2')); h.textContent = nama + ' (' + d.length + ')'; const n = penuh[k] ? d.length : batas || 10; let lagi = null; if (d.length > n) { lagi = s.lagi || (s.lagi = b('button', { type: 'button', onclick: () => { penuh[k] = true; gambar(); } })); lagi.textContent = 'Tampilkan ' + (d.length - n) + ' lagi'; } susun(s, [h].concat(d.slice(0, n).map(x => ambil(k + x.id, x, f)), lagi)); return s; };
  const ringkas = () => { const n = data.video.filter(x => !x.tinjau).length; return n ? n + ' video perlu ditonton' : 'Semua sudah ditonton'; };
  const gambar = () => {
    if (!data) return; for (const l of kartu.values()) l.pakai = false; keadaan.textContent = putus ? 'Laptop tidak terjangkau. Pastikan dimotion terbuka dan HP ini di WiFi yang sama.' : ringkas(); keadaan.classList.toggle('putus', putus);
    const V = data.video, info = bagian.info || (bagian.info = b('p')), q = data.jeda, j = data.jadwal; info.textContent = [q ? 'Antrean berhenti: ' + q.teks + (q.sampai ? ' Lanjut sendiri ' + waktu(q.sampai) + '.' : ' Buka dimotion di laptop untuk melanjutkan.') : '', j.nyala && j.siap ? 'Video berikutnya dari jadwal siap ' + waktu(j.siap) + '.' : j.mati || ''].filter(Boolean).join(' ');
    const kaki = bagian.kaki || (bagian.kaki = b('footer', null, b('p', { teks: 'Menyetujui tidak mengunggah apa pun. Halaman ini hanya bisa dibuka di WiFi yang sama dengan laptop. Pakai di WiFi yang kamu percaya, karena sambungannya tidak dienkripsi.' }), b('div', { kelas: 'jajar' }, b('button', { type: 'button', teks: 'Putuskan HP ini', onclick: async e => { if (await kirim('keluar', {}, '', e.currentTarget)) hubungkan('HP ini sudah diputuskan.'); } }))));
    const kosong = !V.length && !data.jalan.length && !data.gagal.length && (bagian.kosong || (bagian.kosong = b('div', { kelas: 'kartu' }, b('p', { teks: 'Belum ada video. Buat dari laptop, atau nyalakan Jadwal harian di sana.' }))));
    susun(isi, [info.textContent && info, seksi('gagal', 'Gagal', data.gagal, kartuGagal), seksi('jalan', 'Sedang dibuat', data.jalan, kartuJalan), seksi('baru', 'Perlu ditonton', V.filter(x => !x.tinjau), kartuVideo), seksi('setuju', 'Disetujui', V.filter(x => x.tinjau === 'setuju'), kartuVideo, 5), seksi('ulang', 'Diminta ulang', V.filter(x => x.tinjau === 'ulang'), kartuVideo, 3), kosong, kaki]);
    for (const [k, l] of kartu) if (!l.pakai) kartu.delete(k);
  };
  const segarkan = async () => {
    clearTimeout(t); if (document.hidden) return; try { data = await minta('isi'); putus = false; gambar(); } catch (e) { if (e.lepas) return hubungkan(); putus = true; if (data) gambar(); else { keadaan.textContent = 'Laptop tidak terjangkau. Pastikan dimotion terbuka dan HP ini di WiFi yang sama.'; keadaan.classList.add('putus'); } }
    clearTimeout(t); t = setTimeout(segarkan, putus ? 5000 : data && data.jalan.some(x => x.keadaan === 'jalan') ? 3000 : 12000);
  };
  const hubungkan = pesan => {
    clearTimeout(t); lepas = true; data = null; kartu.clear(); for (const k in bagian) delete bagian[k]; kini = { putar: '', ulang: '', caption: '', asli: false }; draf = {}; keadaan.classList.remove('putus'); keadaan.textContent = pesan || 'HP ini belum terhubung';
    const kotak = b('input', { type: 'text', kelas: 'kode', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXXX-XXXXX' });
    isi.replaceChildren(b('div', { kelas: 'kartu' }, b('h2', { teks: 'Hubungkan ke laptop' }), b('p', { teks: 'Di laptop, buka dimotion, lalu tab Antrean. Di Pantau dari HP, tekan Hubungkan HP. Pindai kode QR-nya dengan kamera HP, atau ketik kodenya di sini.' }), b('form', { onsubmit: e => { e.preventDefault(); masuk(kotak.value, e.currentTarget.querySelector('button')); } }, b('label', null, 'Kode dari laptop', kotak), b('div', { kelas: 'jajar' }, b('button', { kelas: 'utama', teks: 'Hubungkan' })))));
  };
  const masuk = async (kode, tombol) => { const j = await kirim('pasangkan', { kode }, '', tombol); if (j) { lepas = false; kabar('HP ini terhubung.'); segarkan(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !lepas) segarkan(); });
  (async () => {
    const k = /^#k=([A-Za-z0-9-]{4,20})$/.exec(location.hash); if (location.hash) history.replaceState(null, '', '/'); // kodenya tidak tertinggal di alamat
    try { data = await minta('isi'); gambar(); t = setTimeout(segarkan, 3000); } catch (e) { if (!e.lepas) return segarkan(); hubungkan(); if (k) masuk(k[1]); }
  })();
})();
