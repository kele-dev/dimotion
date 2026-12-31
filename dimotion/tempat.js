// dimotion: penggambar latar. Tempat apa pun digambar dari resep kecil: langit atau dinding, alas, lalu unsurnya per jarak.
(function (root) {
  const S = root.dimotion = root.dimotion || {};
  const X0 = -1300, X1 = 2380, LB = X1 - X0, L = 1290, PI = Math.PI;
  const ada = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const jepit = (v, a, b, d) => { v = v === '' || v == null ? NaN : Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };

  // Keadaan satu kali gambar. Semua pembantu di bawah memakainya, supaya tiap benda cukup menyebut bentuk dan warnanya.
  let g, t, waktu, dalam, INK, lw = 8, kabur = '', pekat = 0, warnaBenda = '', air = 0, benih = 0, gayaPintu = 0, namaTempat = '';
  const C = c => c && kabur && c[0] === '#' ? S.campur(c, kabur, pekat) : c; // yang jauh memudar ke warna langit
  const W = bawaan => ada(S.PALET, warnaBenda) ? S.PALET[warnaBenda] : bawaan;
  const tua = (c, k) => S.gelap(c, k || .18), muda = (c, k) => S.terang(c, k || .25);
  const acak = i => S.acak(i), malam = () => waktu === 'malam';

  const cat = (w, l) => { if (w) { g.fillStyle = C(w); g.fill(); } if (l !== 0) { g.strokeStyle = C(INK); g.lineWidth = l || lw; g.stroke(); } };
  const K = (x, y, w, h, c, r, l) => { g.beginPath(); g.roundRect(x, y, w, h, r || 0); cat(c, l); };
  const O = (x, y, rx, ry, c, l, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, PI * 2); cat(c, l); };
  const jalur = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  const P = (pts, c, l) => { jalur(pts); g.closePath(); cat(c, l); };
  const G = (pts, w, c) => { jalur(pts); g.strokeStyle = C(c || INK); g.lineWidth = w || lw; g.stroke(); };
  const batang = (pts, w, c) => { G(pts, w + lw * 2); G(pts, w, c); }; // garis tebal berwarna dengan tepi tinta
  // Gabungan beberapa bulatan dengan satu garis tepi: daun, semak, awan.
  const gumpal = (bulat, c) => { for (const [x, y, r] of bulat) O(x, y, r, r, null, lw * 2); for (const [x, y, r] of bulat) O(x, y, r, r, c, 0); };
  const daun = (x, y, sudut, pjg, leb, c) => { g.save(); g.translate(x, y); g.rotate(sudut); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(pjg * .5, -leb, pjg, 0); g.quadraticCurveTo(pjg * .5, leb, 0, 0); cat(c, lw * .7); g.restore(); };
  const pendar = (x, y, r, kuat, rgb) => { const d = g.createRadialGradient(x, y, 0, x, y, r), c = 'rgba(' + (rgb || '255,208,110') + ','; d.addColorStop(0, c + kuat + ')'); d.addColorStop(1, c + '0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const api = (x, y, s, fase) => { for (const [k, c] of [[1, '#f2632f'], [.66, '#ffa63d'], [.36, '#ffe27a']]) { const a = s * k, q = Math.sin(t * 9 + fase + k * 4) * a * .18; g.beginPath(); g.moveTo(x - a * .42, y); g.bezierCurveTo(x - a * .62, y - a * .55, x - a * .1 + q, y - a * .6, x + q, y - a * 1.35); g.bezierCurveTo(x + a * .12 + q, y - a * .75, x + a * .66, y - a * .55, x + a * .42, y); g.quadraticCurveTo(x, y + a * .22, x - a * .42, y); cat(c, k === 1 ? lw : 0); } };
  const uap = (x, y, fase, kuat) => { g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(x + Math.sin(i * .9 - t * 2 + fase) * (5 + i * 3), y - i * (kuat || 24)); g.strokeStyle = 'rgba(245,245,252,.75)'; g.lineWidth = 10; g.stroke(); };
  const kaca = (x, y, w, h, r) => { K(x, y, w, h, malam() ? '#ffd98a' : '#b8e3ef', r); G([[x + w / 2, y], [x + w / 2, y + h]], lw * .8); G([[x, y + h / 2], [x + w, y + h / 2]], lw * .8); };
  const atap = (x0, x1, y, x2, x3, y2, c) => { P([[x0, y], [x2, y2], [x3, y2], [x1, y]], c); for (let k = 1; k < 4; k++) { const u = k / 4; G([[x0 + (x2 - x0) * u + 8, y + (y2 - y) * u], [x1 + (x3 - x1) * u - 8, y + (y2 - y) * u]], lw * .7, tua(c, .28)); } };
  const roda = (x, r) => { O(x, -r, r, r, '#3a3542'); O(x, -r, r * .42, r * .42, '#c9c6d1'); };
  const kubah = (x, y, r, c) => { g.beginPath(); g.moveTo(x - r * .86, y); g.bezierCurveTo(x - r * 1.32, y - r * .9, x - r * .12, y - r * 1.05, x, y - r * 1.55); g.bezierCurveTo(x + r * .12, y - r * 1.05, x + r * 1.32, y - r * .9, x + r * .86, y); g.closePath(); cat(c); G([[x, y - r * 1.55], [x, y - r * 1.82]]); g.beginPath(); g.arc(x, y - r * 2.02, r * .2, .5, PI * 1.75); g.strokeStyle = C('#f6c445'); g.lineWidth = lw * 1.3; g.stroke(); };
  const lengkung = (x, y, w, h, c) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + w / 2); g.arc(x + w / 2, y - h + w / 2, w / 2, PI, 0); g.lineTo(x + w, y); g.closePath(); cat(c); };
  const tenda = (x, y, n, w, c) => { for (let i = 0; i < n; i++) { const u = x + i * w; g.beginPath(); g.moveTo(u + w * .15, y); g.lineTo(u + w * 1.15, y); g.lineTo(u + w, y + w); g.arc(u + w / 2, y + w, w / 2, 0, PI); g.closePath(); cat(i % 2 ? '#fffaf0' : c); } }; // tirai atap bergaris

  // Benda berdiri. Titik (0,0) ada di tanah di tengah benda; angka = piksel pada ukuran 1.
  const B = {
    pohon() { const d = W('#4f9d69'); P([[-62, 0], [-36, -130], [-34, -420], [34, -420], [38, -130], [70, 0]], '#a47148'); batang([[0, -300], [-120, -430]], 30, '#a47148'); batang([[0, -330], [120, -450]], 26, '#a47148'); G([[-8, -40], [-12, -220]], lw, tua('#a47148')); gumpal([[-170, -460, 130], [170, -470, 125], [0, -470, 160], [-90, -590, 140], [100, -600, 135], [0, -630, 135]], d); for (const [x, y] of [[-150, -500], [60, -640], [120, -470], [-40, -430]]) { g.beginPath(); g.arc(x, y, 46, PI * 1.05, PI * 1.75); g.strokeStyle = C(muda(d)); g.lineWidth = 16; g.stroke(); } },
    beringin() { const d = W('#3f7d5a'), k = '#8c6446'; P([[-200, 0], [-110, -90], [-100, -440], [100, -440], [120, -90], [220, 0], [70, -26], [0, 0], [-80, -24]], k); for (const x of [-55, 5, 60]) G([[x, -30], [x + 12, -200], [x - 8, -420]], lw, tua(k, .3)); gumpal([[-330, -500, 130], [330, -510, 130], [-170, -560, 175], [170, -565, 175], [0, -610, 210], [-90, -700, 130], [110, -700, 130]], d); for (let i = 0; i < 18; i++) { const x = -400 + i * 47 + acak(i) * 20, y = -470 + Math.abs(x) * .06, pj = 130 + acak(i + 5) * 210, q = Math.sin(t * .8 + i) * 7; if (Math.abs(x) > 105) G([[x, y], [x + q * .4, y + pj * .5], [x + q, y + pj]], lw * .8, '#7a5a44'); } },
    kelapa() { const d = W('#4f9d69'); batang([[20, 0], [-10, -170], [-22, -360], [0, -540], [50, -700]], 48, '#b08259'); for (let y = 1; y < 12; y++) { const v = y * 58, x = v < 170 ? 20 - v * .18 : v < 360 ? -10 - (v - 170) * .06 : v < 540 ? -22 + (v - 360) * .12 : (v - 540) * .3; G([[x - 23, -v], [x + 23, -v - 8]], lw * .8, tua('#b08259', .3)); } const q = Math.sin(t * 1.2) * .03; for (const [a, pj] of [[-2.9, 300], [-2.25, 270], [-1.55, 210], [-.85, 270], [-.2, 300], [.45, 250], [2.7, 250]]) { g.save(); g.translate(50, -710); g.rotate(a + q); const turun = Math.cos(a) * 110; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(pj * .55, -90, pj, turun * .6); for (let i = 5; i > 0; i--) { const x = pj * i / 6; g.lineTo(x + 8, turun * .3 * i / 6 - 2); g.lineTo(x - 16, turun * .3 * i / 6 + 32); } g.closePath(); cat(d); g.restore(); } for (const [x, y] of [[20, -682], [78, -676], [50, -655]]) O(x, y, 34, 38, '#8a6a3a'); },
    bambu() { const c = W('#8fb84e'); [[-130, 640, -.07], [-75, 760, -.02], [-18, 700, .03], [38, 800, .01], [92, 660, .06], [140, 560, .1]].forEach(([x, h, m], i) => { batang([[x, 0], [x + m * h, -h]], 26, i % 2 ? c : muda(c, .18)); for (let y = 90; y < h; y += 120) G([[x + m * y - 18, -y], [x + m * y + 18, -y]], lw); for (let j = 0; j < 3; j++) { const y = h - 20 - j * 110, a = x + m * y, s = (i + j) % 2 ? 1 : -1; for (const k of [.1, .55, 1]) daun(a, -y, (s > 0 ? k - .4 : PI + .4 - k) + Math.sin(t + i + j) * .04, 110, 24, '#5fa05a'); } }); },
    semak() { const d = W('#57a367'); g.save(); g.beginPath(); g.rect(-260, -260, 520, 260); g.clip(); gumpal([[-130, -60, 70], [-55, -110, 95], [55, -105, 100], [135, -60, 68], [0, -60, 80]], d); g.restore(); G([[-190, 0], [190, 0]]); for (const [x, y] of [[-90, -120], [40, -140], [100, -80], [-30, -70]]) daun(x, y, -.6, 55, 16, muda(d, .2)); },
    rumput() { const d = W('#6fb45f'); for (let i = 0; i < 11; i++) { const x = -110 + i * 22, h = 60 + acak(i + 2) * 80, q = (i - 5) * 9 + Math.sin(t * 1.5 + i) * 7; P([[x - 14, 0], [x + q, -h], [x + 14, 0]], i % 2 ? d : muda(d, .15), lw * .8); } },
    bunga() { [[-110, 150, 0], [-40, 230, 1], [40, 170, 2], [105, 210, 3]].forEach(([x, h, i]) => { const q = Math.sin(t * 1.3 + i) * 6, c = W(['#d1495b', '#f6c445', '#ff8fa3', '#f5f7fa'][i]); batang([[x * .6, 0], [x + q, -h]], 8, '#4f9d69'); daun(x * .8, -h * .4, i % 2 ? -.5 : PI + .5, 66, 20, '#6fb45f'); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + i; O(x + q + Math.cos(a) * 30, -h + Math.sin(a) * 30, 24, 24, c, lw * .7); } O(x + q, -h, 19, 19, i === 1 ? '#8c3b2e' : '#ffd84d', lw * .7); }); },
    batu() { const c = W('#9b97a6'); P([[-200, 0], [-185, -90], [-105, -185], [20, -205], [95, -130], [120, 0]], c); P([[60, 0], [95, -95], [165, -115], [225, -55], [230, 0]], tua(c, .12)); G([[-140, -105], [-90, -155], [-10, -168]], 14, muda(c, .35)); G([[20, -200], [-5, -140], [30, -110]]); },
    airterjun() { const c = '#7d7a8c'; P([[-330, 0], [-320, -520], [-250, -830], [-110, -880], [-70, -800], [80, -800], [120, -900], [270, -840], [330, -560], [340, 0]], c); for (const [x, y] of [[-240, -600], [220, -650], [-200, -260], [230, -250]]) G([[x - 60, y], [x, y + 26], [x + 54, y - 8]], lw, tua(c, .3)); gumpal([[-250, -850, 70], [-170, -880, 62], [220, -880, 80], [150, -900, 56]], '#4f9d69'); P([[-85, -800], [95, -800], [125, -30], [-125, -30]], '#a9dcee'); for (let i = 0; i < 14; i++) { const x = -92 + (i % 7) * 30, y = -790 + (t * 420 + acak(i) * 700) % 690; G([[x, y], [x + x * .05, y + 75]], 10, '#ffffff'); } gumpal([[-150, -30, 48], [-80, -55, 62], [10, -35, 58], [90, -58, 66], [160, -28, 46]], '#eef9ff'); },
    pohonmati() { const c = W('#6f5d63'); P([[-58, 0], [-30, -110], [-34, -380], [-12, -460], [34, -420], [28, -130], [66, 0]], c); batang([[-16, -380], [-70, -540], [-60, -720]], 34, c); batang([[-70, -540], [-190, -600], [-230, -690]], 18, c); batang([[14, -400], [80, -500], [210, -560], [250, -660]], 24, c); batang([[80, -500], [70, -640]], 14, c); batang([[-24, -280], [-150, -370], [-210, -350]], 16, c); O(2, -240, 14, 26, '#2b2033'); },
    rumah() { const c = W('#ffe2b3'); K(-290, -400, 580, 400, c); G([[-290, -70], [290, -70]], lw * .8); atap(-340, 340, -385, -220, 220, -620, '#c8553d'); K(-70, -270, 140, 270, '#8c5a3c', 6); O(40, -130, 10, 10, '#ffd84d'); for (const x of [-240, 110]) { kaca(x, -300, 130, 140, 6); K(x - 12, -162, 154, 22, '#fff6e9'); } K(-100, -18, 200, 18, '#c3bdb8'); },
    gubuk() { const c = W('#c9a06a'); for (const x of [-190, -70, 60, 180]) K(x, -110, 26, 110, '#7a5236'); K(-220, -370, 440, 270, c); for (let x = -180; x < 210; x += 44) G([[x, -366], [x, -104]], lw * .7, tua(c, .25)); K(-60, -320, 120, 220, '#5b4038'); K(95, -300, 90, 80, malam() ? '#ffd98a' : '#5b4038'); K(-240, -115, 480, 26, '#8c5a3c'); P([[-310, -340], [-200, -470], [0, -600], [200, -470], [310, -340], [255, -355], [200, -325], [130, -355], [60, -325], [0, -355], [-60, -325], [-130, -355], [-200, -325], [-255, -355]], '#b8924a'); for (let i = -5; i <= 5; i++) G([[i * 12, -560 + Math.abs(i) * 14], [i * 46, -370]], lw * .7, '#8a6a32'); },
    gedung() { const c = W('#9fb3c8'); K(-250, -1100, 500, 1100, c, 6); K(-270, -1135, 540, 40, tua(c), 6); K(-60, -1200, 120, 70, tua(c), 6); for (let r = 0; r < 7; r++) for (let q = 0; q < 4; q++) K(-205 + q * 112, -1045 + r * 128, 76, 84, malam() ? (acak(r * 4 + q) > .45 ? '#ffd98a' : '#4a5478') : '#cfeaf5', 4, lw * .7); K(-80, -140, 160, 140, '#4a4a68', 6); G([[0, -140], [0, 0]]); K(-120, -170, 240, 30, '#d1495b', 6); },
    masjid() { const c = W('#f5f1e6'), h = '#2a9d8f'; for (const x of [-390, 330]) { K(x, -610, 60, 610, c, 4); K(x - 14, -620, 88, 30, '#f4e3c1', 6); kubah(x + 30, -620, 36, h); } K(-310, -350, 620, 350, c); K(-330, -380, 660, 34, '#f4e3c1', 6); K(-180, -440, 360, 62, c, 4); kubah(0, -440, 175, h); kubah(-240, -380, 62, h); kubah(240, -380, 62, h); lengkung(-70, 0, 140, 260, malam() ? '#ffd98a' : '#8c5a3c'); for (const x of [-250, -155, 105, 200]) lengkung(x, -90, 60, 160, malam() ? '#ffd98a' : '#8ecae6'); K(-340, -22, 680, 22, '#c3bdb8'); },
    menara() { const c = W('#f4e3c1'); P([[-85, 0], [-58, -760], [58, -760], [85, 0]], c); for (const y of [-200, -420, -640]) lengkung(-22, y + 50, 44, 90, malam() ? '#ffd98a' : '#4a7fc1'); K(-105, -790, 210, 34, '#d9b98a', 8); for (let x = -90; x <= 90; x += 45) G([[x, -790], [x, -848]]); G([[-95, -850], [95, -850]], lw * 1.5); K(-48, -920, 96, 130, c); kubah(0, -920, 68, '#2a9d8f'); },
    gapura() { const c = W('#c8553d'); for (const s of [-1, 1]) { const x = s * 260; K(x - 70, -520, 140, 520, c); for (let y = -470; y < 0; y += 60) G([[x - 66, y], [x + 66, y]], lw * .6, tua(c, .25)); K(x - 90, -60, 180, 60, '#9b97a6', 4); K(x - 92, -560, 184, 46, '#f4e3c1', 6); K(x - 70, -610, 140, 50, c, 6); K(x - 44, -656, 88, 46, '#f4e3c1', 6); P([[x - 32, -656], [x, -720], [x + 32, -656]], c); } K(-200, -500, 400, 96, '#f4e3c1', 10); for (let i = 0; i < 6; i++) O(-135 + i * 54, -452, 15, 15, i % 2 ? '#d1495b' : '#f6c445', lw * .7); },
    dermaga() { const c = W('#a9744f'); for (const x of [-320, -110, 100, 300]) { K(x, -130, 44, 160, tua(c, .25), 8); O(x + 22, 30, 46, 10, null, lw * .7); } K(-370, -160, 740, 48, c, 6); for (let x = -310; x < 360; x += 62) G([[x, -158], [x, -114]], lw * .7); for (const x of [-350, -20, 310]) { K(x, -250, 36, 96, c, 8); O(x + 18, -250, 24, 10, muda(c)); } for (const x of [-332, -2]) { g.beginPath(); g.moveTo(x, -228); g.quadraticCurveTo(x + 165, -170, x + 330, -228); g.strokeStyle = C('#e8d3a0'); g.lineWidth = 14; g.stroke(); } },
    tangga() { const c = W('#c3bdb8'), p = [[-250, 0]]; for (let i = 0; i < 6; i++) p.push([-250 + i * 85, -(i + 1) * 70], [-250 + (i + 1) * 85, -(i + 1) * 70]); p.push([260, 0]); P(p, c); for (let i = 0; i < 6; i++) G([[-246 + i * 85, -(i + 1) * 70 + 16], [-169 + i * 85, -(i + 1) * 70 + 16]], 12, muda(c, .4)); for (const i of [0, 2.5, 5]) { const x = -215 + i * 85, y = -(i + 1) * 70; batang([[x, y], [x, y - 170]], 12, '#8c5a3c'); } batang([[-240, -225], [235, -617]], 22, '#8c5a3c'); },
    pintu() {
      const c = W('#a47148'), gl = tua(c, .22), md = muda(c, .16), s = gayaPintu % 3;
      if (s === 1) {
        // Pintu lengkung kayu klasik dengan engsel besi dan pengetuk cincin.
        lengkung(-162, 0, 324, 620, '#e8d8c2'); lengkung(-132, 0, 264, 592, c);
        g.save(); g.beginPath(); g.moveTo(-132, 0); g.lineTo(-132, -460); g.arc(0, -460, 132, PI, 0); g.lineTo(132, 0); g.closePath(); g.clip();
        for (let x = -88; x <= 88; x += 44) G([[x, -600], [x, 0]], lw * .7, gl);
        g.restore(); lengkung(-132, 0, 264, 592, null);
        for (const y of [-430, -170]) { K(-134, y, 118, 22, '#3a3542', 6, lw * .7); O(-112, y + 11, 6, 6, '#8d99ae', 0); O(-40, y + 11, 6, 6, '#8d99ae', 0); }
        O(0, -340, 24, 24, '#ffd84d', lw * .8); O(0, -310, 28, 32, null, lw * 1.1); K(72, -295, 28, 56, '#ffd84d', 8, lw * .7); O(86, -262, 7, 10, INK, 0);
      } else if (s === 2) {
        // Pintu belakang papan kayu dengan kaca berteralis dan grendel besi.
        K(-154, -600, 308, 600, '#cfc2b0', 8); K(-126, -572, 252, 572, c, 4);
        for (let x = -84; x <= 84; x += 42) G([[x, -570], [x, -4]], lw * .7, gl);
        K(-124, -270, 248, 34, gl, 4, lw * .7);
        K(-74, -520, 148, 175, malam() ? '#39527a' : '#bfe3f0', 8); for (const x of [-25, 25]) G([[x, -520], [x, -345]], lw * .9, '#3a3542'); G([[-74, -432], [74, -432]], lw * .9, '#3a3542');
        K(56, -262, 62, 18, '#5b5570', 6, lw * .7); O(94, -210, 15, 15, '#ffd84d', lw * .8);
        if (malam()) { g.fillStyle = 'rgba(255,222,140,.42)'; g.fillRect(-124, -12, 248, 10); }
      } else {
        // Pintu panel vila berjendela atas (transom) dengan pegangan kuningan.
        K(-156, -692, 312, 692, '#ede0cc', 8); K(-126, -662, 252, 72, malam() ? '#4d6f96' : '#c6eaf4', 6); G([[0, -662], [0, -590]], lw * .8);
        K(-126, -572, 252, 572, c, 4); for (const x of [-102, 102]) G([[x, -564], [x, -8]], lw * .5, md);
        for (const y of [-524, -268]) for (const x of [-94, 14]) { K(x, y, 80, y < -400 ? 204 : 212, gl, 6); G([[x + 6, y + 6], [x + 74, y + 6]], lw * .6, md); }
        for (const y of [-470, -140]) K(-134, y, 16, 48, '#4a4458', 4, lw * .6);
        K(72, -332, 32, 86, '#e6b84c', 14, lw * .7); O(88, -304, 13, 13, '#ffd84d', lw * .7); K(84, -276, 8, 18, INK, 4, 0);
      }
      K(-176, -14, 352, 14, '#c3bdb8');
    },
    lonceng() {
      const c = W('#f2bd4e'), q = Math.sin(t * 1.8) * .05;
      g.save(); g.translate(0, -190); g.rotate(q);
      batang([[0, -120], [0, 0]], 12, '#8c6446'); O(0, 6, 18, 16, tua(c, .2));
      g.beginPath(); g.moveTo(-24, 16); g.bezierCurveTo(-58, 22, -52, 92, -88, 134); g.lineTo(88, 134); g.bezierCurveTo(52, 92, 58, 22, 24, 16); g.closePath(); cat(c);
      K(-96, 128, 192, 26, tua(c, .16), 12); O(Math.sin(t * 1.8) * 14, 166, 20, 20, '#8c5a2b'); G([[-30, 42], [-42, 112]], 10, muda(c, .45));
      batang([[0, 178], [Math.sin(t * 1.8) * 18, 300]], 9, '#d9b98a');
      g.restore();
    },
    jendela() { if (!dalam) K(-190, -340, 380, 920, '#d9c3a5'); const x = -140, y = -300; K(x, y, 280, 320, malam() ? '#2c3566' : '#b8e3ef', 8); if (malam()) O(x + 205, y + 75, 30, 30, '#fff1b8', 0); else gumpal([[x + 80, y + 100, 26], [x + 116, y + 86, 36], [x + 152, y + 104, 24]], '#ffffff'); G([[0, y], [0, y + 320]], lw * 1.4); G([[x, y + 160], [x + 280, y + 160]], lw * 1.4); K(x, y, 280, 320, null, 8, lw * 1.8); for (const s of [-1, 1]) P([[s * 186, -330], [s * 112, -330], [s * 128, -150], [s * 160, 50], [s * 186, 50]], W('#d1495b')); batang([[-200, -332], [200, -332]], 12, '#8c5a3c'); K(-170, 20, 340, 34, '#f4e3c1', 6); },
    sumur() { const c = W('#a9a4ac'), ember = () => { G([[0, -430], [0, -300]], lw, '#4a3b3f'); P([[-44, -300], [44, -300], [34, -228], [-34, -228]], '#8d99ae'); }; for (const x of [-160, 132]) K(x, -500, 28, 340, '#8c5a3c', 4); batang([[-145, -430], [145, -430]], 20, '#8c5a3c'); atap(-230, 230, -490, -110, 110, -610, '#8c3b2e'); K(-190, -200, 380, 200, c, 10); for (let r = 0; r < 3; r++) { G([[-188, -66 - r * 66], [188, -66 - r * 66]], lw * .7, tua(c, .3)); for (let x = -150 + r % 2 * 45; x < 180; x += 90) G([[x, -r * 66 - 4], [x, -r * 66 - 62]], lw * .7, tua(c, .3)); } O(0, -205, 208, 38, muda(c, .15)); O(0, -205, 156, 22, '#2b2033'); ember(); },
    tenda() { const c = W('#d1495b'); G([[-380, 0], [-230, -230]]); G([[380, 0], [230, -230]]); P([[-310, 0], [0, -450], [310, 0]], c); P([[-120, 0], [0, -450], [120, 0]], '#4a3b4f'); P([[-120, 0], [0, -450], [-35, -60], [-55, 0]], muda(c, .2)); P([[120, 0], [0, -450], [35, -60], [55, 0]], muda(c, .2)); G([[0, -450], [0, -505]]); P([[0, -505], [66, -485], [0, -462]], '#f6c445'); },
    kios() { const c = W('#d1495b'); K(-230, -470, 460, 300, '#5b4650'); K(-224, -464, 448, 288, 'rgba(255,214,130,.35)', 0, 0); for (const x of [-230, 208]) K(x, -500, 22, 500, '#a47148'); for (let i = 0; i < 4; i++) { const x = -175 + i * 105; G([[x + 20, -465], [x + 20, -420]], lw * .7); O(x + 20, -385, 30, 38, ['#f6c445', '#8ecae6', '#ff8fa3', '#6fbd77'][i]); } K(-260, -200, 520, 40, '#d9a066', 8); K(-240, -162, 480, 162, '#b9774f'); for (let x = -144; x < 200; x += 96) G([[x, -158], [x, -4]], lw * .7); for (const x of [-190, -105, 45, 130]) { K(x, -270, 66, 70, '#f5f7fa', 12); K(x + 6, -288, 54, 20, '#4a7fc1', 6); } tenda(-282, -590, 6, 94, c); },
    tianglistrik() { for (const s of [-1, 1]) for (const [y, x] of [[-930, 120], [-840, 90]]) { g.beginPath(); g.moveTo(s * x, y); g.quadraticCurveTo(s * 480, y + 200, s * 1000, y + 40); g.strokeStyle = C(INK); g.lineWidth = lw * .7; g.stroke(); } P([[-30, 0], [-19, -960], [19, -960], [30, 0]], W('#8d7a72')); for (const [y, w] of [[-920, 150], [-830, 115]]) { K(-w, y, w * 2, 24, '#6f5d63', 6); for (const x of [-w + 20, -w + 60, w - 76, w - 36]) K(x, y - 34, 18, 34, '#cfeaf5', 6, lw * .7); } K(-55, -730, 110, 110, '#8d99ae', 14); G([[-55, -700], [55, -700]]); },
    lampujalan() { const c = W('#4a5478'); if (malam()) { const d = g.createLinearGradient(0, -700, 0, 0); d.addColorStop(0, 'rgba(255,226,140,.45)'); d.addColorStop(1, 'rgba(255,226,140,.04)'); g.fillStyle = d; jalur([[100, -700], [190, -700], [330, 0], [-40, 0]]); g.fill(); } K(-40, -46, 80, 46, c, 8); batang([[0, -40], [0, -720], [30, -770], [130, -760]], 22, c); P([[85, -760], [105, -790], [185, -790], [215, -720], [75, -720]], c); O(145, -714, 52, 22, malam() ? '#fff1a8' : '#dfe9f3'); if (malam()) pendar(145, -705, 260, .8); },
    rambu() { batang([[0, 0], [0, -330]], 20, '#8d99ae'); P([[0, -600], [160, -440], [0, -280], [-160, -440]], W('#f6c445')); P([[0, -568], [128, -440], [0, -312], [-128, -440]], null, lw * 1.2); K(-18, -525, 36, 108, '#2b2033', 16, 0); O(0, -380, 21, 21, '#2b2033', 0); },
    mobil() { const c = W('#4a7fc1'); g.beginPath(); g.moveTo(-350, -70); g.quadraticCurveTo(-360, -200, -290, -215); g.lineTo(-200, -230); g.quadraticCurveTo(-140, -370, -30, -375); g.lineTo(110, -372); g.quadraticCurveTo(190, -360, 250, -240); g.quadraticCurveTo(360, -225, 355, -130); g.lineTo(350, -70); g.closePath(); cat(c); P([[-160, -240], [-100, -336], [0, -342], [0, -240]], '#cfeaf5'); P([[36, -240], [36, -342], [130, -336], [196, -240]], '#cfeaf5'); G([[18, -236], [18, -90]]); K(42, -205, 56, 18, muda(c), 8); K(-352, -190, 40, 44, malam() ? '#fff1a8' : '#ffe9b0', 12); K(322, -190, 34, 44, '#d1495b', 10); K(-362, -96, 724, 34, '#c9c6d1', 14); for (const x of [-215, 215]) { O(x, -76, 92, 92, tua(c, .3), 0); roda(x, 78); } if (malam()) pendar(-345, -165, 130, .7); },
    bus() { const c = W('#f2a541'); K(-550, -560, 1100, 490, c, 50); K(-520, -500, 190, 210, '#cfeaf5', 24); for (let i = 0; i < 4; i++) K(-290 + i * 155, -500, 130, 180, malam() ? '#ffe9b0' : '#cfeaf5', 16); K(340, -500, 170, 430, tua(c, .1), 12); K(362, -478, 56, 260, '#cfeaf5', 8); K(432, -478, 56, 260, '#cfeaf5', 8); K(-546, -270, 884, 46, '#fffaf0'); K(-556, -200, 36, 60, '#fff1a8', 10); K(-570, -100, 1140, 40, '#8d99ae', 16); for (const x of [-350, 190]) { O(x, -84, 104, 104, tua(c, .35), 0); roda(x, 90); } },
    motor() { const c = W('#d1495b'); roda(-140, 82); roda(140, 82); batang([[-140, -82], [-95, -250]], 20, '#8d99ae'); batang([[20, -100], [140, -82]], 26, '#8d99ae'); P([[-130, -255], [-80, -270], [-40, -140], [20, -130], [50, -215], [185, -225], [205, -170], [120, -130], [90, -80], [-60, -90]], c); K(20, -255, 165, 40, '#3a3542', 18); P([[-200, -155], [-140, -190], [-75, -155]], c); batang([[-95, -250], [-120, -330]], 22, c); batang([[-150, -345], [-70, -335]], 14, '#3a3542'); O(-132, -292, 30, 34, malam() ? '#fff1a8' : '#dfe9f3'); G([[-105, -336], [-92, -385]]); O(-92, -392, 18, 13, '#dfe9f3'); batang([[40, -88], [180, -105]], 20, '#c9c6d1'); if (malam()) pendar(-140, -290, 130, .7); },
    perahu() { const c = W('#4a7fc1'); g.save(); g.rotate(Math.sin(t * 1.1) * .025); batang([[0, -120], [0, -590]], 16, '#8c5a3c'); P([[22, -575], [240, -200], [22, -200]], '#f5f7fa'); P([[-22, -520], [-190, -215], [-22, -215]], W('#d1495b')); P([[0, -590], [70, -570], [0, -545]], '#f6c445'); g.beginPath(); g.moveTo(-340, -190); g.quadraticCurveTo(0, -120, 340, -190); g.quadraticCurveTo(280, -10, 150, 0); g.lineTo(-150, 0); g.quadraticCurveTo(-280, -10, -340, -190); cat(c); g.beginPath(); g.moveTo(-308, -130); g.quadraticCurveTo(0, -65, 308, -130); g.strokeStyle = C('#fffaf0'); g.lineWidth = 22; g.stroke(); g.restore(); },
    kereta() { const c = W('#f5f7fa'); for (const [x, loko] of [[-1390, 0], [-450, 1], [490, 0]]) { g.beginPath(); g.roundRect(x, -600, 900, 520, loko ? [170, 30, 20, 20] : 30); cat(c); K(x + 4, -260, 892, 70, '#f2a541', 0, lw * .7); K(x + 4, -186, 892, 50, '#355070', 0, lw * .7); if (loko) { P([[x + 62, -515], [x + 190, -545], [x + 190, -350], [x + 30, -350]], '#4a5478'); O(x + 60, -110, 26, 20, '#fff1a8'); if (malam()) pendar(x + 40, -110, 220, .75); } for (let i = loko ? 1 : 0; i < 5; i++) K(x + 50 + i * 168, -510, 130, 170, malam() ? '#ffd98a' : '#8ecae6', 18); K(x + 30, -90, 840, 30, '#5b5570', 8); for (const u of [120, 250, 650, 780]) { O(x + u, -32, 52, 52, '#3a3542'); O(x + u, -32, 18, 18, '#c9c6d1'); } K(x + 896, -200, 48, 60, '#3a3542', 6); } },
    bangku() { const c = W('#c98563'); for (const x of [-200, 200]) { batang([[x, 0], [x, -170], [x * .95, -360]], 22, '#4a5478'); batang([[x * .72, 0], [x * .8, -160]], 18, '#4a5478'); } for (const y of [-380, -305]) K(-250, y, 500, 55, c, 14); K(-265, -190, 530, 58, muda(c, .1), 14); for (const x of [-232, 232]) batang([[x, -190], [x, -255], [x * .84, -262]], 18, '#4a5478'); },
    meja() { const c = W('#b9774f'); for (const x of [-190, 160]) K(x, -240, 30, 240, tua(c), 6); K(-190, -225, 380, 60, tua(c, .1), 6); K(-230, -275, 460, 46, c, 12); O(0, -201, 22, 9, '#f6c445', lw * .7); K(-140, -335, 56, 60, '#f5f7fa', 10); g.beginPath(); g.arc(-80, -305, 18, -1.3, 1.3); g.strokeStyle = C(INK); g.lineWidth = lw; g.stroke(); },
    kursi() { const c = W('#c08a5f'); for (const x of [-95, 75]) K(x, -200, 22, 200, tua(c), 6); K(-105, -440, 28, 250, c, 8); K(77, -440, 28, 250, c, 8); K(-105, -450, 210, 60, c, 20); K(-90, -340, 180, 34, c, 10); K(-120, -215, 240, 46, muda(c, .1), 12); G([[-84, -80], [86, -80]], lw * 2); },
    lemari() { const c = W('#8c5a3c'); for (const x of [-160, 120]) K(x, -40, 40, 40, tua(c), 6); K(-185, -660, 370, 625, c, 12); K(-205, -690, 410, 46, tua(c, .15), 10); for (const x of [-160, 8]) { K(x, -620, 152, 430, muda(c, .08), 8); K(x + 22, -590, 108, 370, null, 6, lw * .7); } for (const x of [-30, 30]) K(x - 9, -440, 18, 60, '#ffd84d', 9); K(-160, -165, 320, 105, muda(c, .08), 8); K(-40, -125, 80, 20, '#ffd84d', 9); },
    rak() { const c = W('#a47148'); K(-200, -640, 400, 640, tua(c, .35), 6); for (let r = 0; r < 4; r++) { const y = -r * 155 - 20; let x = -172; for (let i = 0; x < 120; i++) { const k = acak(r * 11 + i + 1), w = 30 + k * 34, h = 72 + acak(r * 7 + i) * 50; if ((r + i) % 5 === 4) { O(x + 36, y - 34, 36, 36, '#8ecae6'); x += 82; } else { K(x, y - h, w, h, ['#d1495b', '#f6c445', '#2a9d8f', '#4a7fc1', '#f4e3c1'][(i * 3 + r) % 5], 5, lw * .7); x += w + 5; } } K(-200, y, 400, 22, c, 4); } for (const x of [-214, 186]) K(x, -660, 28, 660, c, 6); K(-220, -668, 440, 30, c, 6); },
    ranjang() { const c = W('#6d9dc5'); for (const x of [-305, 280]) K(x, -80, 28, 80, '#7a5236', 4); K(-330, -390, 60, 340, '#8c5a3c', 18); K(280, -260, 50, 210, '#8c5a3c', 14); K(-290, -165, 580, 100, '#a47148', 8); K(-280, -225, 565, 75, '#f5f7fa', 24); K(-255, -292, 170, 80, '#fffaf0', 36); g.beginPath(); g.moveTo(-80, -255); g.quadraticCurveTo(100, -285, 292, -240); g.lineTo(292, -140); g.lineTo(-80, -140); g.closePath(); cat(c); K(-100, -258, 52, 118, muda(c, .45), 14); for (let x = 20; x < 260; x += 90) G([[x, -232], [x, -160]], 12, muda(c, .25)); },
    sofa() { const c = W('#d1603d'); for (const x of [-250, 220]) K(x, -50, 30, 50, '#5b4038', 4); K(-250, -380, 500, 250, c, 60); K(-270, -170, 540, 130, c, 20); for (const x of [-228, 4]) K(x, -215, 224, 85, muda(c, .15), 28); for (const x of [-320, 215]) K(x, -270, 105, 230, muda(c, .05), 45); G([[0, -370], [0, -225]], lw, tua(c, .25)); g.save(); g.translate(-150, -250); g.rotate(-.2); K(-52, -52, 104, 104, '#f6c445', 20); g.restore(); },
    lampugantung() { const c = W('#2a9d8f'); G([[0, -1600], [0, -90]], lw * 1.2); if (malam()) pendar(0, 30, 330, .7); K(-26, -112, 52, 40, '#5b5570', 8); O(0, 34, 42, 42, malam() ? '#fff1a8' : '#fff6d6'); P([[-52, -80], [52, -80], [130, 30], [-130, 30]], c); G([[-62, -54], [-98, -2]], 14, muda(c, .4)); },
    papantulis() { K(-330, -400, 660, 390, W('#a47148'), 12); K(-302, -372, 604, 334, '#2f6b5e', 4); G([[-255, -310], [-200, -310]], 9, '#f5f7fa'); G([[-160, -310], [60, -310]], 9, '#f5f7fa'); for (const [y, w] of [[-245, 250], [-190, 190], [-135, 230]]) G([[-255, y], [-255 + w, y]], 8, '#cfe6da'); G([[90, -110], [170, -250], [250, -110], [90, -110]], 8, '#f6c445'); K(-340, -20, 680, 30, '#8c5a3c', 6); K(120, -36, 70, 18, '#f5f7fa', 6, lw * .7); },
    papan() { const c = W('#c08a5f'); for (const x of [-170, 140]) K(x, -240, 30, 240, tua(c), 4); K(-240, -520, 480, 300, c, 14); K(-215, -495, 430, 250, muda(c, .3), 6); [[-190, -470, 150, 190, '#f5f7fa'], [-15, -462, 190, 100, '#f6c445'], [10, -345, 140, 82, '#8ecae6']].forEach(([x, y, w, h, k]) => { K(x, y, w, h, k, 4, lw * .7); for (let v = y + 34; v < y + h - 10; v += 30) G([[x + 18, v], [x + w - 20, v]], 6, '#6f6a7c'); O(x + w / 2, y + 12, 9, 9, '#d1495b', lw * .6); }); },
    kardus() { const c = W('#c99b66'); K(-140, -225, 280, 225, c, 6); P([[-140, -225], [-185, -285], [-30, -268], [0, -225]], muda(c, .15)); P([[140, -225], [185, -285], [30, -268], [0, -225]], muda(c, .15)); K(-34, -223, 68, 96, '#e8d3a0', 0, lw * .7); G([[-100, -40], [-100, -105], [-116, -85]]); G([[-100, -105], [-84, -85]]); G([[60, -40], [105, -40]]); },
    peti() { const c = W('#b98550'); K(-150, -270, 300, 270, c, 6); for (const [a, b] of [[[-115, -235], [115, -35]], [[115, -235], [-115, -35]]]) batang([a, b], 32, tua(c, .1)); for (const [x, y, w, h] of [[-150, -270, 300, 44], [-150, -44, 300, 44], [-150, -230, 44, 186], [106, -230, 44, 186]]) K(x, y, w, h, muda(c, .08), 4); for (const x of [-128, 128]) for (const y of [-248, -22]) O(x, y, 7, 7, '#4a3b3f', 0); },
    drum() { const c = W('#4a7fc1'); K(-110, -320, 220, 320, c, 24); for (const y of [-235, -100]) K(-118, y, 236, 26, tua(c, .2), 8); O(0, -318, 110, 26, muda(c, .15)); O(40, -320, 18, 8, '#3a3542', lw * .7); G([[-70, -280], [-70, -120]], 16, muda(c, .35)); },
    cermin() { const c = W('#c99b4a'); O(0, -250, 150, 250, c); O(0, -250, 116, 214, '#cfeaf5'); G([[-70, -320], [-10, -420]], 18, '#ffffff'); G([[-66, -240], [46, -420]], 12, '#ffffff'); G([[30, -90], [72, -160]], 14, '#ffffff'); O(0, -505, 26, 20, c); O(0, 6, 26, 20, c); },
    jam() { if (!dalam) batang([[0, 0], [0, 870]], 24, '#5b5570'); O(0, 0, 112, 112, W('#8c5a3c')); O(0, 0, 90, 90, '#fffaf0'); for (let i = 0; i < 12; i++) { const a = i * PI / 6; G([[Math.sin(a) * 68, Math.cos(a) * 68], [Math.sin(a) * 80, Math.cos(a) * 80]], i % 3 ? 5 : 10); } for (const [a, r, w] of [[-1, 42, 13], [1.05 + t / 30, 66, 9]]) G([[0, 0], [Math.sin(a) * r, -Math.cos(a) * r]], w); O(0, 0, 10, 10, '#d1495b'); },
    lukisan() { G([[-90, -130], [0, -195], [90, -130]]); K(-170, -135, 340, 270, W('#8c5a3c'), 8); K(-140, -105, 280, 210, '#cfeaf5', 2); O(60, -50, 30, 30, '#f6c445', lw * .7); P([[-140, 70], [-60, -40], [0, 40], [50, 0], [140, 80], [140, 105], [-140, 105]], '#4f9d69', lw * .7); },
    kompor() { const c = W('#5a8f8a'); K(-230, -250, 460, 250, c, 10); for (const x of [-210, 10]) { K(x, -222, 200, 190, muda(c, .12), 8); O(x + 100, -190, 12, 12, '#ffd84d'); } K(-245, -285, 490, 40, '#fff3e2', 8); K(-190, -330, 380, 48, '#4a4458', 10); for (const x of [-110, 0, 110]) O(x, -306, 13, 13, '#c9c6d1', lw * .7); for (const x of [-100, 100]) for (let i = -2; i < 3; i++) api(x + i * 24, -336, 26, i + x); K(-175, -450, 160, 96, '#c9c6d1', 20); K(-188, -470, 186, 28, '#8d99ae', 10); O(-95, -482, 20, 13, '#3a3542'); batang([[-175, -425], [-215, -425]], 14, '#3a3542'); O(100, -372, 120, 22, '#3a3542'); P([[10, -372], [190, -372], [160, -340], [40, -340]], '#4a4458'); batang([[190, -370], [275, -395]], 20, '#3a3542'); uap(-95, -500, 1); },
    kulkas() { const c = W('#e8f1f5'); for (const x of [-130, 100]) K(x, -22, 30, 22, '#4a4458', 4); K(-160, -680, 320, 665, c, 34); G([[-160, -450], [160, -450]], lw * 1.2); for (const [y, h] of [[-590, 90], [-410, 160]]) batang([[-112, y], [-112, y + h]], 16, '#8d99ae'); for (const [x, y, k] of [[20, -620, '#ff8fa3'], [80, -560, '#ffd84d'], [30, -370, '#8fe3ff']]) K(x, y, 48, 48, k, 8, lw * .7); K(20, -290, 100, 120, '#fffaf0', 4, lw * .7); for (const y of [-262, -236, -210]) G([[36, y], [102, y]], 6, '#6f6a7c'); G([[120, -640], [120, -490]], 14, '#ffffff'); },
    wastafel() { const c = W('#a9674a'); K(-170, -250, 340, 250, c, 8); for (const x of [-152, 8]) { K(x, -222, 144, 195, muda(c, .1), 8); O(x + (x < 0 ? 122 : 22), -125, 10, 10, '#ffd84d'); } K(-190, -292, 380, 46, '#e8ecf4', 16); K(-130, -292, 260, 24, '#8ecae6', 8, lw * .7); batang([[10, -292], [10, -400], [-30, -425], [-75, -405], [-75, -385]], 18, '#c9c6d1'); batang([[10, -360], [55, -370]], 12, '#c9c6d1'); const u = (t * 1.6) % 1; O(-75, -375 + u * 75, 8, 13, '#8ecae6', lw * .5); O(115, -316, 50, 26, '#fffaf0'); O(120, -336, 42, 20, '#ffb0a1'); },
    tv() { const c = W('#8c5a3c'); for (const x of [-230, 195]) K(x, -40, 35, 40, tua(c, .3), 4); K(-270, -180, 540, 150, c, 14); for (const x of [-245, 15]) { K(x, -155, 230, 100, muda(c, .1), 8, lw * .7); K(x + 90, -112, 50, 16, '#ffd84d', 8, lw * .6); } K(-40, -215, 80, 40, '#5b5570', 4); K(-240, -510, 480, 300, '#3a3346', 20); K(-214, -484, 428, 248, malam() ? '#a9dcff' : '#bfe9ff', 6, lw * .7); P([[-210, -240], [-90, -370], [-20, -300], [60, -400], [210, -240]], '#4f9d69', lw * .7); O(120 + Math.sin(t * .6) * 20, -430, 30, 30, '#ffd84d', lw * .7); G([[-190, -460], [-120, -460]], 12, '#ffffff'); if (malam()) pendar(0, -360, 420, .3, '150,210,255'); },
    komputer() { const c = W('#d9a066'); for (const x of [-230, 200]) K(x, -240, 30, 240, tua(c), 4); K(70, -210, 130, 190, tua(c, .1), 6); K(-255, -275, 510, 42, c, 10); K(-40, -330, 50, 55, '#5b5570', 4); K(-90, -292, 150, 20, '#5b5570', 8); K(-180, -560, 330, 240, '#3a3346', 18); K(-160, -540, 290, 200, '#dff4ff', 6, lw * .7); for (let i = 0; i < 6; i++) G([[-138, -515 + i * 30], [-138 + 60 + acak(i + 4) * 170, -515 + i * 30]], 11, ['#ff8fa3', '#2a9d8f', '#6d597a'][i % 3]); K(-175, -298, 70, 22, '#c9c6d1', 6); K(80, -300, 56, 26, '#f5f7fa', 12); K(170, -340, 56, 66, '#d1495b', 8); g.beginPath(); g.arc(230, -307, 17, -1.4, 1.4); g.strokeStyle = C(INK); g.lineWidth = lw; g.stroke(); },
    server() { const c = W('#4a5478'); K(-150, -720, 300, 720, c, 16); K(-126, -696, 252, 660, '#2b2a40', 8); for (let r = 0; r < 9; r++) { const y = -680 + r * 71; K(-108, y, 216, 54, muda(c, .08), 8, lw * .7); for (let i = 0; i < 4; i++) G([[-90 + i * 24, y + 14], [-90 + i * 24, y + 40]], 8, '#2b2a40'); for (let q = 0; q < 3; q++) { const k = acak(r * 5 + q); O(30 + q * 28, y + 27, 8, 8, Math.sin(t * (2 + k * 7) + k * 40) < -.3 ? '#28325a' : k > .8 ? '#ff7a6b' : k > .55 ? '#ffd84d' : '#5fe0a8', 0); } } for (const x of [-120, 90]) K(x, -18, 30, 18, '#2b2a40', 4); },
    robot() { const c = W('#b9c4d6'), q = Math.sin(t * 2) * .12; for (const x of [-90, 40]) { K(x + 8, -130, 34, 100, '#8d99ae', 8); K(x - 8, -40, 66, 40, tua(c), 14); } K(-130, -370, 260, 250, c, 46); K(-78, -320, 156, 100, '#3a3346', 18); for (let i = 0; i < 3; i++) O(-44 + i * 44, -270, 15, 15, ['#ff7a6b', '#ffd84d', '#5fe0a8'][i], lw * .6); for (const s of [-1, 1]) { g.save(); g.translate(s * 135, -330); g.rotate(-s * (.5 + q)); batang([[0, 0], [s * 20, 130]], 30, '#8d99ae'); O(s * 22, 148, 30, 30, c); g.restore(); } K(-28, -400, 56, 35, '#8d99ae', 4); K(-115, -560, 230, 170, muda(c, .15), 50); K(-85, -525, 170, 100, '#3a3346', 26); for (const x of [-40, 40]) O(x, -478, 20, Math.sin(t * .7) > .96 ? 4 : 24, '#7ff0ff', 0); batang([[0, -560], [0, -620]], 10, '#8d99ae'); O(0, -635, 22, 22, '#ff5a4e'); },
    panggung() { const c = W('#6d597a'); K(-500, -760, 1000, 600, c, 10); for (let i = 0; i < 9; i++) G([[-440 + i * 110, -750], [-440 + i * 110, -172]], 16, muda(c, .1)); for (const s of [-1, 1]) P([[s * 540, -800], [s * 370, -800], [s * 400, -520], [s * 500, -350], [s * 540, -160]], '#b8364f'); for (let i = -2; i < 3; i++) { const x = i * 170; const d = g.createLinearGradient(0, -800, 0, -160); d.addColorStop(0, 'rgba(255,240,190,.4)'); d.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = d; jalur([[x - 20, -800], [x + 20, -800], [x + 110 + Math.sin(t + i) * 40, -170], [x - 110 + Math.sin(t + i) * 40, -170]]); g.fill(); K(x - 30, -830, 60, 55, '#3a3346', 14); } batang([[-540, -840], [540, -840]], 22, '#8d99ae'); K(-560, -170, 1120, 60, '#c98563', 8); K(-540, -112, 1080, 112, '#8c5a3c', 6); for (let x = -450; x <= 450; x += 150) O(x, -56, 20, 20, Math.sin(t * 3 + x) > 0 ? '#fff1a8' : '#f2a541', lw * .7); },
    layar() {
      if (!dalam) for (const x of [-250, 222]) K(x, -20, 28, 540, '#5b5570', 4);
      K(-320, -390, 640, 380, W('#3a3346'), 18);
      if (/operator|studio|cctv|pengawas|keamanan|kontrol|control|server|podcast|rekam/i.test(namaTempat)) {
        K(-292, -362, 584, 324, '#161b29', 6, lw * .7);
        for (const [qx, qy] of [[-274, -344], [12, -344], [-274, -196], [12, -196]]) {
          K(qx, qy, 262, 132, '#1f2b38', 6, lw * .6);
          for (let i = 0; i < 6; i++) G([[qx + 16 + i * 38, qy + 88 + Math.sin(t * 5 + i + qx) * 18], [qx + 34 + i * 38, qy + 62 + Math.cos(t * 4 + i + qy) * 14]], 6, qy < -250 ? '#4ecdc4' : '#6c859e');
        }
        if (Math.sin(t * 5) > -.2) O(-248, -318, 10, 10, '#ff3b47', 0);
        G([[-224, -318], [-150, -318]], 8, '#ff8a94');
        return;
      }
      K(-292, -362, 584, 324, '#f5f7fa', 6, lw * .7); G([[-250, -318], [-20, -318]], 22, '#355070'); for (let i = 0; i < 5; i++) K(-240 + i * 62, -90 - [60, 100, 80, 140, 180][i], 42, [60, 100, 80, 140, 180][i], ['#ff8fa3', '#ffd84d', '#2a9d8f'][i % 3], 4, lw * .7); O(175, -190, 82, 82, '#4a7fc1'); g.beginPath(); g.moveTo(175, -190); g.arc(175, -190, 82, -PI / 2, .6); g.closePath(); cat('#f2a541');
    },
    etalase() { const c = W('#4a7fc1'); K(-280, -420, 560, 420, c, 14); K(-254, -394, 508, 260, '#dff4ff', 8); for (const y of [-300, -146]) { if (y < -200) G([[-254, y], [254, y]], lw); for (let i = 0; i < 5; i++) { const x = -230 + i * 100; if (y < -200) { K(x, y - 80, 52, 80, '#3a3346', 10, lw * .7); K(x + 7, y - 68, 38, 52, ['#8ecae6', '#ff8fa3', '#f6c445'][i % 3], 4, 0); } else { O(x + 28, y - 38, 34, 28, ['#f6c445', '#ff8fa3', '#c8683c'][i % 3], lw * .7); K(x - 6, y - 22, 68, 22, '#fffaf0', 6, lw * .7); } } } G([[-220, -370], [-150, -300]], 14, 'rgba(255,255,255,.8)'); G([[-180, -380], [-135, -336]], 9, 'rgba(255,255,255,.8)'); K(-295, -445, 590, 34, muda(c, .3), 8); for (let x = -250; x < 240; x += 130) K(x, -110, 110, 80, tua(c, .1), 8, lw * .7); },
    gerobak() { const c = W('#2a9d8f'); for (const x of [-230, 205]) K(x, -460, 24, 240, '#8c5a3c', 4); K(-220, -420, 270, 170, 'rgba(210,240,250,.7)', 6); for (let i = 0; i < 6; i++) O(-180 + (i % 3) * 80 + (i > 2 ? 30 : 0), -290 - (i > 2 ? 58 : 0), 36, 30, '#c8683c', lw * .7); K(90, -330, 110, 82, '#c9c6d1', 14); K(80, -346, 130, 22, '#8d99ae', 8); uap(145, -360, 3, 16); P([[-290, -470], [-240, -590], [240, -590], [290, -470]], W('#d1495b')); tenda(-294, -470, 8, 68, W('#d1495b')); K(-260, -250, 520, 170, c, 12); K(-220, -222, 300, 110, '#fffaf0', 10, lw * .7); g.beginPath(); g.arc(-70, -178, 44, 0, PI); g.closePath(); cat('#d1495b'); for (const x of [-92, -70, -48]) uap(x, -186, x, 4); batang([[255, -230], [345, -300]], 18, '#8c5a3c'); roda(-160, 78); roda(170, 78); },
    kasur() { const c = W('#d9627e'); K(-300, -90, 600, 90, '#f5f7fa', 30); G([[-280, -45], [280, -45]], lw * .6, '#b9b4c6'); for (let x = -250; x < 280; x += 90) O(x, -45, 6, 6, '#b9b4c6', 0); K(-280, -175, 190, 90, '#fffaf0', 40); g.beginPath(); g.moveTo(-90, -100); g.quadraticCurveTo(60, -175, 180, -130); g.quadraticCurveTo(260, -115, 310, -90); g.lineTo(315, -10); g.lineTo(-90, -10); g.closePath(); cat(c); for (let x = -20; x < 280; x += 85) G([[x, -110], [x, -20]], 12, muda(c, .3)); },
    infus() { for (const s of [-1, 1]) { batang([[0, -40], [s * 90, -20]], 14, '#8d99ae'); O(s * 90, -14, 16, 14, '#3a3542'); } batang([[0, -40], [0, -650]], 16, '#c9c6d1'); batang([[-70, -650], [70, -650]], 12, '#c9c6d1'); G([[45, -650], [45, -610]]); K(5, -615, 82, 140, '#e8f6ff', 24); K(10, -545, 72, 65, '#8ecae6', 18, 0); K(27, -598, 38, 38, '#f5f7fa', 6, lw * .6); G([[46, -590], [46, -568]], 8, '#d1495b'); G([[35, -579], [57, -579]], 8, '#d1495b'); g.beginPath(); g.moveTo(46, -475); g.bezierCurveTo(46, -300, 150, -360, 130, -220); g.strokeStyle = C('#4a7fc1'); g.lineWidth = 9; g.stroke(); O(46, -470 + (t * 40) % 40, 7, 10, '#8ecae6', lw * .5); },
    nisan() { const c = W('#a9a4ac'); O(0, -8, 190, 42, '#9a7258'); g.beginPath(); g.moveTo(-88, -16); g.lineTo(-88, -175); g.bezierCurveTo(-92, -235, -40, -215, 0, -262); g.bezierCurveTo(40, -215, 92, -235, 88, -175); g.lineTo(88, -16); g.closePath(); cat(c); G([[-52, -150], [52, -150]], 10, tua(c, .35)); G([[-40, -112], [40, -112]], 8, tua(c, .35)); G([[-40, -82], [30, -82]], 8, tua(c, .35)); G([[40, -215], [20, -188], [34, -170]], lw * .7); for (const [x, k] of [[-130, '#ff8fa3'], [125, '#f5f7fa'], [-55, '#d1495b']]) O(x, -6, 15, 11, k, lw * .6); },
    obor() { if (malam()) pendar(0, -520, 300, .8, '255,160,70'); batang([[0, 0], [0, -450]], 28, W('#b59a4e')); for (const y of [-120, -260, -380]) G([[-17, y], [17, y]]); K(-32, -480, 64, 56, '#5b4038', 8); api(0, -478, 104, 1); },
    lentera() { const c = W('#4a5478'); if (malam()) pendar(0, -175, 270, .75); K(-70, -40, 140, 40, c, 8); K(-60, -270, 120, 232, malam() ? '#ffd98a' : '#dfe9f3', 16); api(0, -105, 55, 2); for (const x of [-60, 0, 60]) G([[x, -270], [x, -40]], lw * 1.3); K(-74, -292, 148, 30, c, 8); P([[-62, -292], [0, -345], [62, -292]], c); g.beginPath(); g.arc(0, -365, 30, 0, PI * 2); g.strokeStyle = C(INK); g.lineWidth = lw * 1.4; g.stroke(); },
    apiunggun() { if (malam()) pendar(0, -100, 420, .7, '255,150,60'); for (let i = 0; i < 7; i++) O(-150 + i * 50, -14 - (i % 2) * 6, 34, 22, '#9b97a6'); api(-60, -46, 130, 3); api(62, -46, 140, 5); api(0, -40, 215, 0); batang([[-130, -26], [90, -92]], 40, '#8c5a3c'); batang([[130, -26], [-90, -92]], 40, '#a47148'); for (const x of [-130, 130]) O(x, -26, 20, 20, '#e8c496'); },
    sesajen() { const c = W('#c9a05a'); O(0, -34, 210, 46, c); O(0, -44, 180, 30, muda(c, .2)); P([[-80, -48], [-30, -180], [20, -48]], '#f6c445'); P([[-44, -144], [-30, -180], [-16, -144]], '#4f9d69'); for (const [x, y, k] of [[-135, -55, '#d1495b'], [-100, -42, '#f5f7fa'], [-55, -36, '#ff8fa3'], [50, -38, '#d1495b'], [132, -50, '#f6c445']]) for (let i = 0; i < 5; i++) O(x + Math.cos(i * 1.26) * 15, y + Math.sin(i * 1.26) * 10, 13, 10, k, lw * .5); K(65, -105, 62, 60, '#8c5a3c', 10); O(96, -105, 30, 9, '#3a2a2a', lw * .7); for (const x of [-10, 10, 28]) { G([[x + 6, -50], [x * 2.2, -190]], lw, '#7a5236'); O(x * 2.2, -192, 7, 7, '#ff7a3d', 0); uap(x * 2.2, -200, x, 28); } },
    gentong() { const c = W('#b5653f'); g.beginPath(); g.moveTo(-85, -285); g.bezierCurveTo(-210, -220, -180, -40, -90, 0); g.lineTo(90, 0); g.bezierCurveTo(180, -40, 210, -220, 85, -285); g.closePath(); cat(c); K(-105, -310, 210, 36, tua(c, .15), 14); O(0, -318, 118, 22, '#8c5a3c'); K(-24, -355, 48, 30, '#8c5a3c', 8); g.beginPath(); g.moveTo(-150, -170); g.quadraticCurveTo(0, -130, 150, -170); g.strokeStyle = C(tua(c, .3)); g.lineWidth = 14; g.stroke(); G([[-118, -125], [-105, -75], [-78, -40]], 16, muda(c, .3)); },
    ayunan() { const q = Math.sin(t * 1.5) * .12, c = W('#4a7fc1'); for (const s of [-1, 1]) { batang([[s * 310, 0], [s * 240, -620]], 26, c); batang([[s * 170, 0], [s * 240, -620]], 26, c); } batang([[-260, -620], [260, -620]], 30, c); g.save(); g.translate(0, -610); g.rotate(q); for (const x of [-95, 95]) G([[x, 0], [x, 420]], lw * 1.4, '#6f6a7c'); K(-125, 410, 250, 45, '#d1603d', 12); g.restore(); },
    bendera() { batang([[0, 0], [0, -900]], 18, '#c9c6d1'); O(0, -915, 20, 20, '#f6c445'); K(-70, -45, 140, 45, '#a9a4ac', 8); const kibar = (x, y) => y + Math.sin(x / 55 - t * 5) * 16 * x / 300; for (const [y0, k] of [[-880, W('#d1495b')], [-785, '#f5f7fa']]) { const p = []; for (let x = 0; x <= 300; x += 30) p.push([12 + x, kibar(x, y0)]); for (let x = 300; x >= 0; x -= 30) p.push([12 + x, kibar(x, y0 + 95)]); P(p, k); } }
  };
  // Lebar kira-kira, untuk menjajarkan benda yang jumlahnya lebih dari satu.
  const LEBAR = { pohon: 500, beringin: 850, kelapa: 450, bambu: 370, semak: 380, rumput: 260, bunga: 300, batu: 430, airterjun: 680, pohonmati: 500, rumah: 680, gubuk: 620, gedung: 550, masjid: 820, menara: 230, gapura: 700, dermaga: 760, tangga: 520, pintu: 340, lonceng: 220, jendela: 400, sumur: 440, tenda: 650, kios: 570, tianglistrik: 320, lampujalan: 300, rambu: 330, mobil: 730, bus: 1140, motor: 440, perahu: 700, kereta: 2820, bangku: 540, meja: 480, kursi: 260, lemari: 420, rak: 450, ranjang: 670, sofa: 650, lampugantung: 320, papantulis: 700, papan: 500, kardus: 330, peti: 320, drum: 250, cermin: 310, jam: 260, lukisan: 360, kompor: 500, kulkas: 340, wastafel: 390, tv: 560, komputer: 520, server: 320, robot: 380, panggung: 1140, layar: 660, etalase: 600, gerobak: 640, kasur: 630, infus: 240, nisan: 340, obor: 180, lentera: 200, apiunggun: 380, sesajen: 440, gentong: 330, ayunan: 640, bendera: 360 };
  // Benda dinding: tinggi titik (0,0) di atas garis tanah.
  const GANTUNG = { jam: 870, lukisan: 790, jendela: 580, papantulis: 500, cermin: 400, lampugantung: 850, layar: 520, lonceng: 820 }; // cukup tinggi supaya tidak tertutup kepala tokoh

  // Benda selebar latar. s = ukuran, dasar = garis pijaknya. Digambar dalam koordinat dunia.
  const gelombang = (y, amp, pj, geser) => { for (let x = X0; x <= X1 + 40; x += 40) g.lineTo(x, y + Math.sin((x + geser) / pj) * amp); };
  const perairan = (tinggi, atas, bawah, laut) => {
    const y = L - tinggi; air = Math.max(air, tinggi);
    g.beginPath(); g.moveTo(X0, L); gelombang(y, laut ? 0 : 7, 120, 0); g.lineTo(X1, L); g.closePath(); const d = g.createLinearGradient(0, y, 0, L); d.addColorStop(0, C(atas)); d.addColorStop(1, C(bawah)); g.fillStyle = d; g.fill(); g.strokeStyle = C(INK); g.lineWidth = lw; g.stroke();
    for (let i = 0; i < 90; i++) { const k = (i % 9 + .6) / 9.6, x = X0 + (acak(i + 3) * LB + t * (20 + k * 50) * (i % 2 ? 1 : -1) + LB * 9) % LB, v = y + k * tinggi, w = 24 + k * 56 * (.5 + acak(i)); g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * 1.6 + i)); G([[x, v], [x + w, v]], 5 + k * 4, malam() ? '#ffe9a8' : '#ffffff'); } g.globalAlpha = 1;
    if (laut) { g.beginPath(); g.moveTo(X0, L); gelombang(L - 22, 9, 55, t * 60); g.lineTo(X1, L); g.closePath(); cat('#f2fbff'); }
  };
  const LEBARAN = {
    gunung(s) { const c = W('#5f86a8'); for (const [x, w, h, k] of [[-750, 700, 520, 1], [1830, 750, 560, 1], [-150, 560, 430, 2], [1180, 640, 500, 2], [330, 780, 760, 0]]) { const yk = L - h * s, c2 = k === 0 ? c : muda(c, k * .1); g.beginPath(); g.moveTo(x - w * s, L); g.quadraticCurveTo(x - w * s * .4, L - h * s * .38, x - 75 * s, yk); g.lineTo(x - 20 * s, yk + 30 * s); g.lineTo(x + 30 * s, yk + 4 * s); g.lineTo(x + 80 * s, yk + 12 * s); g.quadraticCurveTo(x + w * s * .42, L - h * s * .36, x + w * s, L); g.closePath(); cat(c2); for (const [a, b] of [[-55, .34], [20, .48], [68, .3]]) G([[x + a * s, yk + 55 * s], [x + a * s * 2.6, yk + h * s * b]], lw * .8, tua(c2, .2)); } },
    bukit(s) { const c = W('#6aa96f'); [[-1000, 620, 300], [1900, 640, 330], [-200, 560, 380], [1250, 600, 400], [480, 700, 270]].forEach(([x, w, h], i) => { g.beginPath(); g.ellipse(x, L, w * s, h * s, 0, PI, 0); g.closePath(); const c2 = i % 2 ? muda(c, .15) : c; cat(c2); for (let k = 0; k < 3; k++) { const u = x + (acak(i * 3 + k) - .5) * w * s, v = L - h * s * (.35 + acak(k + i) * .3); G([[u - 34, v + 12], [u, v - 10], [u + 34, v + 12]], lw * .8, tua(c2, .2)); } }); },
    sungai(s) { const h = 190 * s; perairan(h, W('#4f8fc0'), muda(W('#4f8fc0'), .3)); for (let i = 0; i < 46; i++) O(X0 + i * 82 + acak(i) * 40, L - h + 4, 38 + acak(i + 7) * 30, 15 + acak(i + 2) * 10, i % 3 ? '#6aa96f' : '#8d8794', lw * .7); },
    laut(s) { perairan(330 * s, W('#2f6f9f'), muda(W('#2f6f9f'), .3), true); },
    padi(s, dasar) { const h = 230 * s, y = dasar - h, hijau = W('#8fbf4a'); K(X0, y, LB, h, muda(hijau, .12)); for (let r = 0; r < 5; r++) { const k = (r + 1) / 5, v = y + h * k - 6, jarak = 40 + r * 16; G([[X0, v + 4], [X1, v + 4]], 4 + r * 2, tua(hijau, .28)); for (let x = X0 + r * 23, i = 0; x < X1; x += jarak, i++) { const q = Math.sin(t * 1.4 + x / 140) * 6, u = (26 + r * 13) * Math.min(1.4, s); G([[x - u * .4, v - u * .8], [x, v], [x + q, v - u]], 4 + r, tua(hijau, .08)); G([[x, v], [x + u * .45 + q, v - u * .75]], 4 + r, tua(hijau, .08)); if (i % 2) O(x + q, v - u, 4 + r, 6 + r * 1.6, '#f6c445', 0); } } G([[X0, y], [X1, y]]); },
    pagar(s, dasar) { const c = W('#f4e3c1'), h = 230 * s; for (const y of [h * .72, h * .28]) K(X0, dasar - y - 14 * s, LB, 28 * s, tua(c, .1)); for (let x = X0; x < X1; x += 88 * s) P([[x, dasar], [x, dasar - h], [x + 24 * s, dasar - h - 30 * s], [x + 48 * s, dasar - h], [x + 48 * s, dasar]], c, lw * .8); },
    tembok(s, dasar) { const c = W('#b9735a'), h = 420 * s, b = 70 * s; K(X0, dasar - h, LB, h, c); for (let r = 0; r * b < h - 1; r++) { const y = dasar - r * b; G([[X0, y], [X1, y]], 5, muda(c, .28)); for (let x = X0 + (r % 2) * 90 * s; x < X1; x += 180 * s) G([[x, y], [x, y - Math.min(b, h - r * b)]], 5, muda(c, .28)); } K(X0, dasar - h - 34 * s, LB, 40 * s, '#9b97a6'); for (const [x, y] of [[90, .55], [1010, .3], [-520, .4], [1700, .6]]) G([[x, dasar - h * y], [x + 18, dasar - h * y + 26], [x + 8, dasar - h * y + 52]], lw * .45, tua(c, .32)); },
    jembatan(s) {
      const c = W('#c8553d'), rel = 250 * s, puncak = L - 900 * Math.max(.75, Math.min(1.2, s));
      // kabel gantung: melengkung turun di tengah supaya muka tokoh tetap bersih
      const tiang = [-1030, 40, 1040, 2110];
      for (let i = 0; i < tiang.length - 1; i++) { const a = tiang[i], b = tiang[i + 1], tengah = L - rel - 40; g.beginPath(); g.moveTo(a, puncak); g.quadraticCurveTo((a + b) / 2, 2 * tengah - puncak, b, puncak); g.strokeStyle = C(INK); g.lineWidth = 16 + lw; g.stroke(); g.strokeStyle = C(c); g.lineWidth = 14; g.stroke(); for (let k = 1; k < 10; k++) { const u = k / 10, x = a + (b - a) * u, y = puncak + 2 * (tengah - puncak) * 2 * u * (1 - u); G([[x, y], [x, L - rel]], lw); } }
      for (const x of tiang) { K(x - 36, puncak - 20, 72, L - puncak + 20, c, 6); for (const y of [puncak + 70, puncak + 190]) K(x - 46, y, 92, 34, tua(c, .12), 8); K(x - 50, puncak - 46, 100, 36, tua(c, .2), 10); if (malam()) pendar(x, puncak - 70, 130, .8); O(x, puncak - 70, 24, 24, malam() ? '#fff1a8' : '#dfe9f3'); K(x - 60, L - 60, 120, 60, '#9b97a6', 8); }
      for (let x = X0; x < X1; x += 170 * s) { batang([[x + 16 * s, L - rel + 20], [x + 170 * s, L - 40]], 14 * s, tua(c, .06)); batang([[x + 170 * s, L - rel + 20], [x + 16 * s, L - 40]], 14 * s, tua(c, .06)); K(x - 2, L - rel, 36 * s, rel, c, 4); }
      K(X0, L - rel - 34 * s, LB, 46 * s, c, 8); K(X0, L - 42 * s, LB, 46 * s, tua(c, .12), 8);
    },
    jalan(s) { const y = L + 34, h = 330 * Math.max(.7, Math.min(1.3, s)), c = W('#6f6b7a'); K(X0, y - 30, LB, 34, '#e9e2d8'); K(X0, y, LB, h, c); K(X0, y + h - 4, LB, 34, '#e9e2d8'); for (let x = X0; x < X1; x += 180) { G([[x, y - 28], [x, y + 2]], lw * .7); G([[x + 90, y + h - 2], [x + 90, y + h + 28]], lw * .7); } G([[X0, y + 26], [X1, y + 26]], 10, '#f5f7fa'); G([[X0, y + h - 30], [X1, y + h - 30]], 10, '#f5f7fa'); for (let x = X0 + 40; x < X1; x += 260) K(x, y + h * .5 - 12, 140, 24, '#f6c445', 6, 0); },
    rel() { K(X0, L, LB, 120, '#9a8f88'); for (let i = 0; i < 130; i++) O(X0 + acak(i) * LB, L + 10 + acak(i + 31) * 100, 9, 6, '#6f6660', 0); for (let x = X0; x < X1; x += 96) P([[x + 8, L + 6], [x + 46, L + 6], [x + 38, L + 108], [x - 8, L + 108]], '#7a5236', lw * .7); for (const y of [L + 22, L + 82]) { K(X0, y, LB, 20, '#c9c6d1'); G([[X0, y + 6], [X1, y + 6]], 4, '#ffffff'); } }
  };
  const TANAH = ['jalan', 'rel']; // menempel di tanah, jadi digambar sesudah alas

  const tirai = (x, s) => {
    const c = W('#8c3b2e'), w = 260 * s, atas = 130;
    for (let i = 0; i < 5; i++) { const a = x - w / 2 + i * w / 5, q = Math.sin(t * .9 + i) * 8; g.beginPath(); g.moveTo(a, atas); g.lineTo(a + w / 5, atas); g.lineTo(a + w / 5 + q, L - 10); g.quadraticCurveTo(a + w / 10 + q, L + 26, a + q, L - 10); g.closePath(); cat(i % 2 ? tua(c, .14) : c); }
    batang([[x - w / 2 - 40, atas], [x + w / 2 + 40, atas]], 20, '#c99b4a'); for (const u of [-1, 1]) O(x + u * (w / 2 + 48), atas, 22, 22, '#c99b4a');
  };

  // Bentuk karangan sendiri: kotak 0..100 (y 100 di tanah) yang menjadi 420 x 420 piksel.
  const baca = teks => {
    if (typeof teks !== 'string') return null;
    const p = teks.trim().toLowerCase().split(/\s+/), jenis = p.shift(), angka = v => /^-?(\d+\.?\d*|\.\d+)$/.test(v) ? Math.min(150, Math.max(-50, +v)) : NaN, pts = [];
    if (jenis === 'kotak' || jenis === 'bulat') { const n = p.splice(0, 4).map(angka); if (n.length < 4 || n.some(Number.isNaN)) return null; pts.push(...n); }
    else if (jenis === 'segi' || jenis === 'garis') { while (p.length && p[0].includes(',')) { const n = p.shift().split(',').map(angka); if (n.length !== 2 || n.some(Number.isNaN)) return null; pts.push(n); } if (pts.length < (jenis === 'segi' ? 3 : 2)) return null; }
    else return null;
    const warna = p.join(' '); return ada(S.PALET, warna) ? { jenis, pts, c: S.PALET[warna] } : null;
  };
  const karangan = bentuk => {
    const daftar = bentuk.slice(0, 10).map(baca).filter(Boolean);
    if (!daftar.length) return;
    O(0, 4, 150, 20, 'rgba(18,10,24,.2)', 0);
    const X = u => (u - 50) * 4.2, Y = v => (v - 100) * 4.2;
    for (const b of daftar) {
      const c = W(b.c), [x, y, w, h] = b.pts;
      if (b.jenis === 'kotak') {
        const rx = X(x), ry = Y(y), rw = Math.max(0, w) * 4.2, rh = Math.max(0, h) * 4.2;
        K(rx, ry, rw, rh, c, 8);
        if (rw >= 40 && rh >= 40) {
          K(rx + 6, ry + rh - Math.min(20, rh * .24), rw - 12, Math.min(16, rh * .2), tua(c, .16), 4, 0);
          G([[rx + 12, ry + 10], [rx + rw - 12, ry + 10]], 5, muda(c, .26));
          K(rx, ry, rw, rh, null, 8);
        }
      } else if (b.jenis === 'bulat') {
        const cx = X(x), cy = Y(y), rx = Math.abs(w) * 2.1, ry = Math.abs(h) * 2.1;
        O(cx, cy, rx, ry, c);
        if (rx >= 20 && ry >= 20) O(cx - rx * .28, cy - ry * .28, rx * .25, ry * .16, muda(c, .28), 0, -.35);
      } else {
        const q = b.pts.map(([u, v]) => [X(u), Y(v)]);
        if (b.jenis === 'segi') P(q, c); else batang(q, 14, c);
      }
    }
  };

  // Satu unsur di satu jarak. no dipakai untuk variasi yang tetap sama tiap bingkai.
  const unsur = (u, no, jarak, pudar) => {
    const nama = typeof u.benda === 'string' ? u.benda : '', s = jepit(u.ukuran, .3, 2.5, 1), n = Math.round(jepit(u.jumlah, 1, 10, 1)), px = jepit(u.x, 0, 100, 50) * 10.8;
    const sj = jarak === 'jauh' ? .55 : jarak === 'dekat' ? 1.2 : 1, dasar = jarak === 'dekat' ? L + 110 : L;
    warnaBenda = typeof u.warna === 'string' ? u.warna : ''; kabur = jarak === 'jauh' ? pudar : ''; pekat = .38; lw = jarak === 'jauh' ? 6 : 8;
    g.save();
    if (ada(LEBARAN, nama)) LEBARAN[nama](s * (jarak === 'jauh' && !['gunung', 'bukit', 'sungai', 'laut'].includes(nama) ? .7 : 1), dasar);
    else if (nama === 'tirai') for (let i = 0; i < n; i++) tirai(px + (i - (n - 1) / 2) * 300 * s, s * sj);
    else {
      const gambar = ada(B, nama) ? () => B[nama]() : Array.isArray(u.bentuk) ? () => karangan(u.bentuk) : null;
      if (gambar) {
        const kustom = !ada(B, nama) && Array.isArray(u.bentuk);
        const gantungKustom = kustom && dalam && /lampu|jam|cctv|kamera|poster|papan|tanda|on.?air|lukisan|monitor|layar/i.test(nama);
        const lampuMerah = kustom && /lampu.*rekam|on.?air|lampu.*merah/i.test(nama);
        const lebar = (ada(LEBAR, nama) ? LEBAR[nama] : 420) * s * sj, sela = n > 1 ? Math.min(lebar * 1.04, 1500 / (n - 1)) : 0;
        for (let i = 0; i < n; i++) {
          const k = no * 13 + i * 3, skala = s * sj * (n > 1 ? .9 + acak(k + 1) * .18 : 1), x = px + (i - (n - 1) / 2) * sela + (n > 1 ? (acak(k + 2) - .5) * sela * .18 : 0);
          let y = ada(GANTUNG, nama) ? L - GANTUNG[nama] : gantungKustom ? L - 720 : dasar;
          if (nama === 'perahu' && air && jarak !== 'dekat') y = L - air * (jarak === 'jauh' ? .42 : .12);
          g.save(); g.translate(x, y); g.scale(skala, skala); lw = (jarak === 'jauh' ? 6 : 8) / skala; gayaPintu = benih + no + i;
          if (lampuMerah && malam()) pendar(0, -180, 170, .42 + .18 * Math.sin(t * 4), '255,60,70');
          gambar(); g.restore();
        }
      }
    }
    g.restore(); kabur = '';
  };

  const LANGIT = { siang: ['#8fd3f0', '#d8f1f7'], sore: ['#f7a072', '#ffe0a8'], malam: ['#28305e', '#5a5c96'] };
  const awan = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 90 * s, 34 * s, 0, 0, 7); g.ellipse(x - 50 * s, y - 14 * s, 44 * s, 36 * s, 0, 0, 7); g.ellipse(x + 24 * s, y - 30 * s, 58 * s, 48 * s, 0, 0, 7); g.fill(); };
  const langit = (warna, mendung) => {
    const d = g.createLinearGradient(0, -300, 0, 1100); d.addColorStop(0, warna[0]); d.addColorStop(1, warna[1]); g.fillStyle = d; g.fillRect(X0, -1200, LB, L + 1200);
    if (malam() && !mendung) { for (let i = 0; i < 46; i++) { g.globalAlpha = .45 + .45 * Math.sin(t * 2 + i * 1.7); O(X0 + acak(i) * LB, -700 + acak(i + 60) * 1250, 3 + acak(i + 9) * 4, 3 + acak(i + 9) * 4, '#fff6d6', 0); } g.globalAlpha = 1; pendar(840, 120, 220, .35, '255,241,184'); O(840, 120, 74, 74, '#fff1b8', 8); }
    else if (waktu === 'sore' && !mendung) O(800, 560, 120, 120, '#ffef9f', 0);
    const c = mendung ? (malam() ? '#4b4f70' : '#9ea6b8') : malam() ? 'rgba(150,155,200,.25)' : waktu === 'sore' ? 'rgba(255,240,214,.8)' : '#ffffff';
    for (const [x, y, s] of [[90, 210, 1.2], [760, 90, 1.5], [1500, 300, 1.3], [-700, 80, 1.4]]) awan(x + (t * 9) % 400 - 100, y, s, c);
    if (mendung) for (let i = 0; i < 14; i++) awan(X0 + i * 280 + (t * 14) % 280, -90 + acak(i) * 330, 2 + acak(i + 3), c);
  };

  const ALAS = { tanah: '#c29a76', rumput: '#8fc476', aspal: '#807c8a', semen: '#c3bdb8', kayu: '#c98563', ubin: '#e6d8c8', pasir: '#efd7a4', lumpur: '#8d6c52', karpet: '#b25f6c', batu: '#aaa5ae' };
  // Warna lantai untuk mode 3D, sama dengan yang dipakai latarnya.
  S.warnaAlas = (tempat, wkt) => tempat && Array.isArray(tempat.unsur) && tempat.unsur.length ? ALAS[ada(ALAS, tempat.alas) ? tempat.alas : tempat.ruang === 'dalam' ? 'ubin' : 'tanah'] : (ada(POLOS, wkt) ? POLOS[wkt] : POLOS.siang)[2];
  const alas = jenis => {
    const c = ALAS[jenis], gl = tua(c, .15), tr = muda(c, .2), sebar = (n, f) => { for (let i = 0; i < n; i++) { const d = acak(i + 40); f(X0 + acak(i + 1) * LB, L + 40 + d * d * 900, i, .6 + d); } };
    g.fillStyle = c; g.fillRect(X0, L, LB, 1800);
    if (jenis === 'kayu') { for (const y of [60, 140, 250, 400, 600, 850]) G([[X0, L + y], [X1, L + y]], 5, gl); for (let i = 0; i < 26; i++) { const r = i % 5, y = [0, 60, 140, 250, 400][r], h = [60, 80, 110, 150, 200][r], x = X0 + i * 142 + r * 60; G([[x, L + y], [x, L + y + h]], 5, gl); } }
    else if (jenis === 'ubin') { for (const y of [90, 220, 400, 640, 950]) G([[X0, L + y], [X1, L + y]], 5, gl); for (let i = -9; i < 18; i++) G([[540 + (i - 4) * 190, L + 4], [540 + (i - 4) * 330, L + 1300]], 5, gl); }
    else if (jenis === 'batu') for (let r = 0, y = L + 16; r < 11; r++) { const h = 46 + r * 9, w = 150 + r * 22; for (let x = X0 - (r % 2) * w / 2; x < X1; x += w) K(x + 6, y, w - 12, h - 9, muda(c, .1), h / 3, 0); y += h; }
    else if (jenis === 'rumput') sebar(110, (x, y, i, s) => G([[x - 18 * s, y - 16 * s], [x - 5 * s, y], [x, y - 26 * s], [x + 6 * s, y], [x + 20 * s, y - 14 * s]], 5, i % 3 ? gl : tr));
    else if (jenis === 'semen') { for (const y of [200, 520]) G([[X0, L + y], [X1, L + y]], 5, gl); for (let x = X0 + 200; x < X1; x += 620) G([[x, L], [x - 90, L + 900]], 5, gl); sebar(14, (x, y, i, s) => G([[x, y], [x + 30 * s, y + 8 * s], [x + 44 * s, y + 30 * s]], 4, gl)); }
    else if (jenis === 'karpet') { for (const y of [50, 560]) { G([[X0, L + y], [X1, L + y]], 16, '#f4e3c1'); G([[X0, L + y + 28], [X1, L + y + 28]], 6, gl); } for (let x = X0; x < X1; x += 130) for (const y of [190, 400]) P([[x, L + y - 30], [x + 34, L + y], [x, L + y + 30], [x - 34, L + y]], tr, 0); }
    else if (jenis === 'lumpur') sebar(30, (x, y, i, s) => { O(x, y, 80 * s, 20 * s, i % 2 ? '#a4988f' : gl, i % 2 ? 4 : 0); if (i % 2) G([[x - 40 * s, y - 4], [x + 10 * s, y - 6]], 5, '#e8e4e0'); });
    else if (jenis === 'pasir') { sebar(150, (x, y, i, s) => O(x, y, 5 * s, 4 * s, i % 3 ? gl : tr, 0)); sebar(20, (x, y, i, s) => G([[x - 60 * s, y], [x - 20 * s, y - 9 * s], [x + 20 * s, y], [x + 60 * s, y - 9 * s]], 4, gl)); }
    else sebar(jenis === 'aspal' ? 170 : 70, (x, y, i, s) => O(x, y, (jenis === 'aspal' ? 5 : 13) * s, (jenis === 'aspal' ? 4 : 8) * s, i % 3 ? gl : tr, 0));
    G([[X0, L], [X1, L]], 8);
  };

  const kabut = () => {
    for (const [y, tebal, a, laju] of [[760, 120, .2, 22], [1080, 170, .34, -30], [1330, 150, .3, 40], [1760, 220, .24, -18]]) {
      const geser = t * laju; g.beginPath(); for (let x = X0; x <= X1; x += 80) g.lineTo(x, y - tebal * .5 + Math.sin((x + geser) / 170 + y) * tebal * .32); for (let x = X1; x >= X0; x -= 80) g.lineTo(x, y + tebal * .5 + Math.sin((x + geser) / 230 + y * 2) * tebal * .3); g.closePath(); g.fillStyle = 'rgba(226,232,246,' + (malam() ? a * .8 : a) + ')'; g.fill();
    }
    g.fillStyle = 'rgba(214,222,240,.1)'; g.fillRect(X0, -1200, LB, 4200);
  };
  const hujan = () => {
    g.beginPath(); for (let i = 0; i < 1500; i++) { const y = (acak(i + .5) * 4200 + t * 1900) % 4200 - 1200, x = X0 + (acak(i + 2000) * LB - y * .28 + LB * 2) % LB, p = 45 + acak(i + 9) * 45; g.moveTo(x, y); g.lineTo(x - p * .28, y + p); }
    g.strokeStyle = 'rgba(214,232,255,.6)'; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 60; i++) { const u = (t * 2.4 + acak(i + 5)) % 1; g.globalAlpha = 1 - u; O(-300 + acak(i + 77) * 1680, L + 20 + acak(i + 31) * 640, 6 + u * 26, 2 + u * 7, null, 0); g.strokeStyle = '#d6e8ff'; g.lineWidth = 4; g.stroke(); } g.globalAlpha = 1;
  };

  // Belum ada rancangan: warna polos dan bayangan lantai, supaya tidak pernah terlihat seperti tempat lain.
  const POLOS = { siang: ['#bcd9e6', '#f6ead6', '#d9c8b4'], sore: ['#e99a7c', '#fbdcae', '#c99a80'], malam: ['#272b50', '#565a88', '#3d3f66'] };
  const polos = () => {
    const [a, b, c] = POLOS[waktu], d = g.createLinearGradient(0, -200, 0, L);
    d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(X0, -1200, LB, L + 1200);
    const e = g.createLinearGradient(0, L, 0, 1920); e.addColorStop(0, b); e.addColorStop(.12, c); e.addColorStop(1, c); g.fillStyle = e; g.fillRect(X0, L - 1, LB, 1801);
    g.save(); g.translate(540, (S.LANTAI || 1440) + 6); g.scale(1, .14); pendar(0, 0, 700, .32, '43,32,51'); g.restore();
  };

  S.gambarTempat = (ctx, tempat, wkt, detik, camX) => {
    g = ctx; t = Number(detik) || 0; waktu = ada(LANGIT, wkt) ? wkt : 'siang'; INK = S.INK; air = 0; kabur = ''; warnaBenda = ''; lw = 8;
    const pxCam = Number.isFinite(camX) ? Math.max(-360, Math.min(360, camX - 540)) : 0;
    const p = tempat && typeof tempat === 'object' ? tempat : {};
    namaTempat = typeof p.nama === 'string' ? p.nama : '';
    benih = 0; if (typeof p.nama === 'string') for (let i = 0; i < p.nama.length; i++) benih = (benih + p.nama.charCodeAt(i)) % 997;
    const daftar = (Array.isArray(p.unsur) ? p.unsur : []).slice(0, 14).map((u, no) => ({ u, no })).filter(x => x.u && typeof x.u === 'object');
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    if (typeof p.nama !== 'string' || !p.nama.trim() || !daftar.length) { polos(); g.restore(); return; }
    dalam = p.ruang === 'dalam';
    const cuaca = dalam ? 'cerah' : p.cuaca;
    const lapis = jarak => daftar.filter(x => (x.u.jarak === 'jauh' || x.u.jarak === 'dekat' ? x.u.jarak : 'tengah') === jarak && !TANAH.includes(x.u.benda));
    let pudar;
    if (dalam) {
      const w = ada(S.PALET, p.dinding) ? S.terang(S.PALET[p.dinding], .25) : '#f3e3c4'; pudar = w;
      g.fillStyle = w; g.fillRect(X0, -1200, LB, L + 1200); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 1; i < 40; i += 2) g.fillRect(X0 + i * 92, -1200, 92, L + 1200);
      K(X0, 1010, LB, L - 1010, S.gelap(w, .09), 0, 6); K(X0, 994, LB, 26, S.terang(w, .4), 0, 6); K(X0, L - 46, LB, 46, S.gelap(w, .25)); // panel bawah memberi kedalaman
    } else {
      const redup = cuaca === 'mendung' || cuaca === 'hujan';
      const warna = redup ? LANGIT[waktu].map(c => S.campur(c, malam() ? '#2f3348' : '#8b93a5', cuaca === 'hujan' ? .75 : .65)) : LANGIT[waktu];
      pudar = warna[1]; langit(warna, redup);
    }
    g.save(); if (pxCam) g.translate(pxCam * .35, 0);
    for (const x of lapis('jauh')) unsur(x.u, x.no, 'jauh', pudar);
    g.restore();
    warnaBenda = ''; lw = 8; alas(ada(ALAS, p.alas) ? p.alas : dalam ? 'ubin' : 'tanah');
    for (const x of daftar) if (TANAH.includes(x.u.benda)) unsur(x.u, x.no, 'tengah', pudar);
    for (const x of lapis('tengah')) unsur(x.u, x.no, 'tengah', pudar);
    g.save(); if (pxCam) g.translate(-pxCam * .16, 0);
    for (const x of lapis('dekat')) unsur(x.u, x.no, 'dekat', pudar);
    g.restore();
    if (cuaca === 'kabut') kabut(); if (cuaca === 'hujan') hujan();
    g.restore();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
