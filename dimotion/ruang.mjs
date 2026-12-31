// dimotion: folder proyek (workspace) dan daftar video tersimpan per folder.
// Workspace bawaan "umum" tetap memakai ~/.dimotion dan folder hasil utama agar proyek lama tidak berubah.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { rumah } from './suara-api.mjs';
import { HASIL, muatMesin } from './film.mjs';

export const UMUM = 'umum';
const MAKS_RUANG = 50, MAKS_PROYEK = 200;
const CADANGAN_WIN = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9]|hasil)$/;
const REG_ID = /^(?:umum|[0-9a-f]{8})$/, REG_PID = /^[0-9a-f]{12}$/, REG_SLUG = /^[a-z0-9][a-z0-9-]{0,47}$/;

const BERKAS = () => path.join(rumah(), 'ruang.json');
const tulisAtom = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.baru', JSON.stringify(o)); fs.renameSync(f + '.baru', f); };
const bacaJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export const idRuangSah = id => typeof id === 'string' && REG_ID.test(id);
export const idProyekSah = pid => typeof pid === 'string' && REG_PID.test(pid);

const bersihNama = (nama, bawaan = '') => String(nama || '').replace(/[\x00-\x1f\x7f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || bawaan;
const keSlug = nama => {
  let s = String(nama || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 44);
  if (!s || CADANGAN_WIN.test(s)) s = (s ? s + '-proyek' : 'proyek').slice(0, 44);
  return s;
};
const slugUnik = (nama, ruang, kecualiId) => {
  const pakai = new Set(ruang.filter(r => r.id !== kecualiId && r.folder).map(r => r.folder));
  const dasar = keSlug(nama);
  let s = dasar, i = 2;
  while (pakai.has(s) || fs.existsSync(path.join(HASIL, s)) && !ruang.some(r => r.id === kecualiId && r.folder === s)) {
    const ekor = '-' + i++;
    s = dasar.slice(0, 48 - ekor.length).replace(/-+$/, '') + ekor;
  }
  return s;
};

const rapiData = q => {
  const asal = q && typeof q === 'object' ? q : {};
  const daftar = [{ id: UMUM, nama: 'Umum', folder: '', aktifProyek: '' }];
  const sudahId = new Set([UMUM]), sudahFolder = new Set();
  for (const x of Array.isArray(asal.daftar) ? asal.daftar : []) {
    if (!x || typeof x !== 'object') continue;
    const pid = idProyekSah(x.aktifProyek) ? x.aktifProyek : '';
    if (x.id === UMUM) { daftar[0].aktifProyek = pid; continue; }
    if (!idRuangSah(x.id) || sudahId.has(x.id) || daftar.length >= MAKS_RUANG) continue;
    const nama = bersihNama(x.nama, 'Folder');
    const folder = typeof x.folder === 'string' && REG_SLUG.test(x.folder) && !CADANGAN_WIN.test(x.folder) && !sudahFolder.has(x.folder) ? x.folder : slugUnik(nama, daftar);
    sudahId.add(x.id); sudahFolder.add(folder);
    daftar.push({ id: x.id, nama, folder, aktifProyek: pid, dibuat: typeof x.dibuat === 'string' ? x.dibuat : '' });
  }
  const aktif = daftar.some(r => r.id === asal.aktif) ? asal.aktif : UMUM;
  return { aktif, daftar };
};

export const bacaRuang = () => rapiData(bacaJson(BERKAS()));
const simpanRuang = d => { const r = rapiData(d); tulisAtom(BERKAS(), r); return r; };

export const cariRuang = id => bacaRuang().daftar.find(r => r.id === id) || null;
export const cariRuangDariSlug = slug => typeof slug === 'string' && REG_SLUG.test(slug) ? bacaRuang().daftar.find(r => r.folder === slug) || null : null;
export const daftarIdRuang = () => bacaRuang().daftar.map(r => r.id);
export const ruangAktif = () => bacaRuang().aktif;

export const dataRuang = (id = UMUM) => id === UMUM || !idRuangSah(id) ? rumah() : path.join(rumah(), 'ruang', id);
export const hasilRuang = (id = UMUM) => {
  if (id === UMUM || !idRuangSah(id)) return HASIL;
  const r = cariRuang(id);
  return r && r.folder ? path.join(HASIL, r.folder) : HASIL;
};
export const urlHasil = (id = UMUM, nama) => {
  const r = id === UMUM ? null : cariRuang(id);
  return 'hasil/' + (r && r.folder ? r.folder + '/' : '') + nama;
};

const folderProyek = id => path.join(dataRuang(id), 'proyek');
const berkasProyek = (id, pid) => path.join(folderProyek(id), pid + '.json');

export const daftarProyek = (ruangId = UMUM) => {
  if (!idRuangSah(ruangId)) return [];
  const dir = folderProyek(ruangId);
  if (!fs.existsSync(dir)) return [];
  const hasil = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/^[0-9a-f]{12}\.json$/.test(f)) continue;
    const pid = f.slice(0, 12), d = bacaJson(path.join(dir, f));
    if (!d || typeof d !== 'object') continue;
    const p = d.proyek || {};
    hasil.push({
      id: pid,
      judul: bersihNama(p.judul, 'Tanpa judul'),
      seri: typeof p.seri === 'string' ? p.seri.slice(0, 40) : '',
      episode: Number.isInteger(p.episode) && p.episode > 0 ? p.episode : 1,
      diubah: typeof d.diubah === 'string' ? d.diubah : ''
    });
  }
  return hasil.sort((a, b) => (b.diubah || '').localeCompare(a.diubah || ''));
};

export const daftarRuang = () => bacaRuang().daftar.map(r => ({ ...r, proyek: daftarProyek(r.id) }));

export const bacaProyek = (ruangId = UMUM, pid) => {
  if (!idRuangSah(ruangId) || !idProyekSah(pid)) return null;
  if (!cariRuang(ruangId)) return null;
  const d = bacaJson(berkasProyek(ruangId, pid));
  if (!d || !d.proyek) return null;
  return { id: pid, diubah: typeof d.diubah === 'string' ? d.diubah : '', proyek: muatMesin().bersih(d.proyek) };
};

export const simpanProyek = (ruangId = UMUM, pid, proyekData) => {
  const data = bacaRuang(), r = data.daftar.find(x => x.id === ruangId);
  if (!r) throw new Error('Folder proyek tidak ditemukan.');
  if (pid && !idProyekSah(pid)) throw new Error('ID proyek tidak sah.');
  const baru = !pid;
  const id = pid || crypto.randomBytes(6).toString('hex');
  if (baru && daftarProyek(ruangId).length >= MAKS_PROYEK) throw new Error(`Paling banyak ${MAKS_PROYEK} video per folder.`);
  const S = muatMesin(), proyek = S.bersih(proyekData), diubah = new Date().toISOString();
  tulisAtom(berkasProyek(ruangId, id), { id, diubah, proyek });
  if (r.aktifProyek !== id) { r.aktifProyek = id; simpanRuang(data); }
  return { id, judul: bersihNama(proyek.judul, 'Tanpa judul'), seri: proyek.seri || '', episode: proyek.episode || 1, diubah, proyek };
};

export const hapusProyek = (ruangId = UMUM, pid) => {
  if (!idRuangSah(ruangId) || !idProyekSah(pid)) throw new Error('ID proyek tidak sah.');
  const data = bacaRuang(), r = data.daftar.find(x => x.id === ruangId);
  if (!r) throw new Error('Folder proyek tidak ditemukan.');
  fs.rmSync(berkasProyek(ruangId, pid), { force: true });
  if (r.aktifProyek === pid) {
    const sisa = daftarProyek(ruangId);
    r.aktifProyek = sisa[0] ? sisa[0].id : '';
    simpanRuang(data);
  }
  return { aktif: ruangAktif(), daftar: daftarRuang() };
};

export const pilihRuang = (id, pid) => {
  const data = bacaRuang(), r = data.daftar.find(x => x.id === id);
  if (!r) throw new Error('Folder proyek tidak ditemukan.');
  data.aktif = r.id;
  if (pid === '') r.aktifProyek = '';
  else if (idProyekSah(pid) && fs.existsSync(berkasProyek(r.id, pid))) r.aktifProyek = pid;
  simpanRuang(data);
  return { aktif: data.aktif, daftar: daftarRuang() };
};

export const buatRuang = nama => {
  const n = bersihNama(nama);
  if (!n) throw new Error('Isi dulu nama foldernya.');
  const data = bacaRuang();
  if (data.daftar.length >= MAKS_RUANG) throw new Error(`Paling banyak ${MAKS_RUANG} folder proyek.`);
  if (data.daftar.some(r => r.nama.toLowerCase() === n.toLowerCase())) throw new Error('Nama folder itu sudah ada.');
  const id = crypto.randomBytes(4).toString('hex');
  const folder = slugUnik(n, data.daftar);
  const baru = { id, nama: n, folder, aktifProyek: '', dibuat: new Date().toISOString() };
  data.daftar.push(baru);
  data.aktif = id;
  simpanRuang(data);
  fs.mkdirSync(folderProyek(id), { recursive: true });
  fs.mkdirSync(path.join(HASIL, folder), { recursive: true });
  return { aktif: data.aktif, daftar: daftarRuang(), dibuat: baru };
};

export const ubahRuang = (id, nama, sibuk) => {
  if (sibuk) throw new Error('Tunggu pekerjaan di folder ini selesai dulu sebelum mengubah namanya.');
  const n = bersihNama(nama);
  if (!n) throw new Error('Isi dulu nama foldernya.');
  const data = bacaRuang(), r = data.daftar.find(x => x.id === id);
  if (!r) throw new Error('Folder proyek tidak ditemukan.');
  if (r.id === UMUM) throw new Error('Folder Umum tidak bisa diubah namanya.');
  if (data.daftar.some(x => x.id !== id && x.nama.toLowerCase() === n.toLowerCase())) throw new Error('Nama folder itu sudah ada.');
  const folderBaru = slugUnik(n, data.daftar, id);
  if (r.folder && folderBaru !== r.folder) {
    const lama = path.join(HASIL, r.folder), baru = path.join(HASIL, folderBaru);
    if (fs.existsSync(lama)) {
      try { fs.renameSync(lama, baru); r.folder = folderBaru; }
      catch { /* folder hasil sedang dibuka/dikunci OS: pertahankan slug lama agar file tetap terjangkau */ }
    } else r.folder = folderBaru;
  }
  r.nama = n;
  simpanRuang(data);
  return { aktif: data.aktif, daftar: daftarRuang() };
};

export const hapusRuang = (id, sibuk) => {
  if (id === UMUM) throw new Error('Folder Umum tidak bisa dihapus.');
  if (!idRuangSah(id)) throw new Error('Folder proyek tidak ditemukan.');
  if (sibuk) throw new Error('Tunggu pekerjaan di folder ini selesai dulu sebelum menghapusnya.');
  const data = bacaRuang(), i = data.daftar.findIndex(x => x.id === id);
  if (i < 0) throw new Error('Folder proyek tidak ditemukan.');
  data.daftar.splice(i, 1);
  if (data.aktif === id) data.aktif = UMUM;
  simpanRuang(data);
  // Hanya hapus data proyek/antrean/seri di rumah(); folder hasil MP4 tidak pernah dihapus agar video tidak hilang.
  fs.rmSync(path.join(rumah(), 'ruang', id), { recursive: true, force: true });
  return { aktif: data.aktif, daftar: daftarRuang() };
};
