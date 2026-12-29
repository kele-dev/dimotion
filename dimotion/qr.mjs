// dimotion: membuat kode QR sendiri, tanpa pustaka dan tanpa layanan luar. Cukup untuk alamat pendek: mode byte, tingkat koreksi M, versi 1 sampai 6.
const DATA = [0, 16, 28, 44, 64, 86, 108], EC = [0, 10, 16, 26, 18, 24, 16], BLOK = [0, 1, 1, 1, 2, 2, 4];
const X = new Uint8Array(512), L = new Uint8Array(256); { let v = 1; for (let i = 0; i < 255; i++) { X[i] = v; L[v] = i; v <<= 1; if (v & 256) v ^= 285; } for (let i = 255; i < 512; i++) X[i] = X[i - 255]; }
const koreksi = (d, n) => { // sisa bagi polinom Reed-Solomon
  let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, k) => { h[k] ^= c; if (c) h[k + 1] ^= X[L[c] + i]; }); g = h; }
  const r = d.concat(new Array(n).fill(0)); for (let i = 0; i < d.length; i++) if (r[i]) { const f = L[r[i]]; for (let k = 0; k < g.length; k++) if (g[k]) r[i + k] ^= X[L[g[k]] + f]; } return r.slice(d.length);
};
const TOPENG = [(r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => r * c % 2 + r * c % 3 === 0, (r, c) => (r * c % 2 + r * c % 3) % 2 === 0, (r, c) => ((r + c) % 2 + r * c % 3) % 2 === 0];
const nilaiTopeng = m => { // aturan penilaian baku: deretan panjang, kotak 2x2, pola mirip penanda, dan imbang gelap terang
  const n = m.length; let s = 0, gelap = 0; const garis = a => { let k = 1; for (let i = 1; i <= n; i++) if (i < n && a[i] === a[i - 1]) k++; else { if (k > 4) s += k - 2; k = 1; } const t = a.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; };
  for (let i = 0; i < n; i++) { garis(m[i]); garis(m.map(r => r[i])); for (let k = 0; k < n; k++) { gelap += m[i][k]; if (i && k && m[i][k] === m[i - 1][k] && m[i][k] === m[i][k - 1] && m[i][k] === m[i - 1][k - 1]) s += 3; } } return s + Math.floor(Math.abs(gelap / n / n * 100 - 50) / 5) * 10;
};
export const buatQr = teks => {
  const b = [...Buffer.from(teks, 'utf8')], v = DATA.findIndex((x, i) => i && b.length + 2 <= x); if (v < 1) throw new Error('Teks terlalu panjang untuk kode QR.');
  let bit = '0100' + b.length.toString(2).padStart(8, '0') + b.map(x => x.toString(2).padStart(8, '0')).join(''); bit += '0000'.slice(0, DATA[v] * 8 - bit.length); while (bit.length % 8) bit += '0'; const d = bit.match(/.{8}/g).map(x => parseInt(x, 2)); for (let i = 0; d.length < DATA[v]; i++) d.push(i % 2 ? 17 : 236);
  const p = DATA[v] / BLOK[v], blok = Array.from({ length: BLOK[v] }, (_, i) => d.slice(i * p, (i + 1) * p)), ec = blok.map(x => koreksi(x, EC[v])), isi = []; for (let i = 0; i < p; i++) for (const x of blok) isi.push(x[i]); for (let i = 0; i < EC[v]; i++) for (const x of ec) isi.push(x[i]);
  const n = 17 + 4 * v, m = Array.from({ length: n }, () => new Array(n).fill(0)), kunci = m.map(r => r.slice()), taruh = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = x ? 1 : 0; kunci[r][c] = 1; } };
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const j = Math.max(Math.abs(r - 3), Math.abs(c - 3)); taruh(r0 + r, c0 + c, j !== 2 && j < 4); }
  if (v > 1) { const t = 4 * v + 10; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) taruh(t + r, t + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }
  for (let i = 8; i < n - 8; i++) { taruh(6, i, i % 2 === 0); taruh(i, 6, i % 2 === 0); }
  const format = t => { let f = t << 10; for (let i = 14; i > 9; i--) if (f >> i & 1) f ^= 1335 << i - 10; f = (t << 10 | f) ^ 21522; for (let i = 0; i < 15; i++) { const x = f >> i & 1; taruh(i < 6 ? i : i < 8 ? i + 1 : n - 15 + i, 8, x); taruh(8, i < 8 ? n - 1 - i : i < 9 ? 7 : 14 - i, x); } taruh(n - 8, 8, 1); }; // tingkat M bernilai 00
  format(0); const bitnya = isi.map(x => x.toString(2).padStart(8, '0')).join(''); let k = 0; for (let c = n - 1, naik = true; c > 0; c -= 2, naik = !naik) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = naik ? n - 1 - i : i; for (const x of [c, c - 1]) if (!kunci[r][x]) m[r][x] = +(bitnya[k++] || 0); } }
  let baik = null, skor = Infinity; const data = kunci.map(r => r.map(x => !x)); // hanya kotak data yang diberi topeng
  for (let t = 0; t < 8; t++) { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (data[r][c] && TOPENG[t](r, c)) m[r][c] ^= 1; format(t); const s = nilaiTopeng(m); if (s < skor) { skor = s; baik = m.map(r => r.slice()); } for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (data[r][c] && TOPENG[t](r, c)) m[r][c] ^= 1; } return baik;
};
