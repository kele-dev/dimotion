// dimotion: renderer 3D prosedural (Three.js) gaya kartun chunky konyol.
// Berjalan hanya di peramban/bloodmotion dengan WebGL; aman dilewati di Node.
(function (root) {
  const S = root.dimotion, W = 1080, H = 1920;
  let renderer = null, glCanvas = null, mati = false, cache = null, cacheKey = '';
  const matCache = new Map();

  const warnaInt = (hex, bawaan) => {
    try { return new THREE.Color(/^#[0-9a-f]{6}$/i.test(hex) ? hex : bawaan); } catch { return new THREE.Color(bawaan); }
  };
  const mat = (hex, rough = 0.56, metal = 0.04, emissive = null, ei = 0) => {
    const k = `${hex}|${rough}|${metal}|${emissive}|${ei}`;
    if (matCache.has(k)) return matCache.get(k);
    const m = new THREE.MeshStandardMaterial({
      color: warnaInt(hex, '#cccccc'),
      roughness: rough,
      metalness: metal,
      emissive: emissive ? warnaInt(emissive, '#000000') : new THREE.Color(0x000000),
      emissiveIntensity: ei
    });
    matCache.set(k, m);
    return m;
  };
  const bayang = (obj, cast = true, recv = true) => { obj.castShadow = cast; obj.receiveShadow = recv; return obj; };
  const mesh = (geo, m, x = 0, y = 0, z = 0, cast = true, recv = true) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return bayang(o, cast, recv);
  };

  // Tekstur prosedural ringan untuk selimut bergaris, surat resign, dan langit berbintang.
  const texKanvas = (w, h, fn) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  };

  // ---------- karakter chunky 3D ----------
  const buatTokoh3d = (c, peranDefault) => {
    const rootG = new THREE.Group();
    const body = new THREE.Group();
    rootG.add(body);

    const kulit = mat(c?.kulit || '#d9a47e', 0.58, 0.02);
    const baju = mat(c?.warna || '#9ab0c7', 0.62, 0.04);
    const celana = mat(c?.warnaBawah || '#201e28', 0.68, 0.04);
    const rambut = mat(c?.warnaRambut || '#231c24', 0.65, 0.04);
    const hitam = mat('#151218', 0.4, 0.05);
    const putih = mat('#ffffff', 0.35, 0.02);
    const bibir = mat('#7a232b', 0.45, 0.02);
    const isRok = c?.bawah === 'rok' || peranDefault === 'istri';
    const isPeci = c?.rambut === 'peci' || peranDefault === 'rt';
    const isHijab = c?.rambut === 'hijab';
    const isPanjang = c?.rambut === 'panjang' || isRok;

    // Kaki (engsel di pinggul y = 0.92)
    const kaki = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * 0.145, 0.92, 0);
      if (!isRok) {
        p.add(mesh(new THREE.CapsuleGeometry(0.105, 0.58, 6, 12), celana, 0, -0.36, 0));
      } else {
        p.add(mesh(new THREE.CapsuleGeometry(0.085, 0.52, 6, 12), kulit, 0, -0.44, 0));
      }
      // Telapak kaki polos bulat menyatu dengan ujung betis
      const tel = mesh(new THREE.SphereGeometry(0.105, 12, 10), kulit, 0, -0.72, 0.07);
      tel.scale.set(0.92, 0.56, 1.38);
      p.add(tel);
      body.add(p); kaki.push(p);
    }

    // Pinggul / rok
    if (isRok) {
      const rok = mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 16), celana, 0, 0.68, 0);
      body.add(rok);
      const bulat = mesh(new THREE.SphereGeometry(0.29, 14, 12), celana, 0, 0.72, 0);
      bulat.scale.set(1.05, 1.25, 0.9);
      body.add(bulat);
    } else {
      const pinggul = mesh(new THREE.SphereGeometry(0.24, 14, 12), celana, 0, 0.96, 0);
      pinggul.scale.set(1.05, 0.85, 0.9);
      body.add(pinggul);
    }

    // Badan chunky + ujung baju zig-zag sederhana
    const torso = mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.62, 16), baju, 0, 1.28, 0);
    body.add(torso);
    const dada = mesh(new THREE.SphereGeometry(0.24, 14, 12), baju, 0, 1.48, 0);
    dada.scale.set(1.12, 0.78, 0.88);
    body.add(dada);

    // Bahu bulat menonjol (ciri khas gaya 3D referensi)
    const lengan = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.31, 1.50, 0);
      pivot.add(mesh(new THREE.SphereGeometry(0.155, 14, 12), baju, 0, 0, 0));
      pivot.add(mesh(new THREE.CapsuleGeometry(0.082, 0.42, 6, 10), kulit, s * 0.02, -0.32, 0));
      pivot.add(mesh(new THREE.SphereGeometry(0.088, 10, 10), kulit, s * 0.02, -0.58, 0));
      body.add(pivot); lengan.push(pivot);
    }

    // Leher panjang jenjang (ciri khas gaya 3D referensi)
    const leherGroup = new THREE.Group(); leherGroup.position.set(0, 1.62, 0);
    leherGroup.add(mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.46, 14), kulit, 0, 0.22, 0));

    // Kepala
    const kepalaG = new THREE.Group(); kepalaG.position.set(0, 0.56, 0.02);
    const cranium = mesh(new THREE.SphereGeometry(0.265, 20, 16), kulit, 0, 0, 0);
    cranium.scale.set(0.95, 1.04, 0.96);
    kepalaG.add(cranium);

    // Telinga
    for (const s of [-1, 1]) {
      const t = mesh(new THREE.SphereGeometry(0.065, 10, 10), kulit, s * 0.24, -0.02, -0.02);
      t.scale.set(0.55, 0.85, 0.7);
      kepalaG.add(t);
    }

    // Rambut / Peci / Hijab
    if (isHijab) {
      const h = mesh(new THREE.SphereGeometry(0.29, 18, 14), rambut, 0, 0.02, -0.02);
      h.scale.set(1.0, 1.06, 1.02);
      kepalaG.add(h);
    } else if (isPeci) {
      const rBelakang = mesh(new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), rambut, 0, 0.03, -0.02);
      kepalaG.add(rBelakang);
      const peci = mesh(new THREE.CylinderGeometry(0.23, 0.255, 0.22, 18), hitam, 0, 0.21, -0.01);
      kepalaG.add(peci);
      const pinggir = mesh(new THREE.TorusGeometry(0.245, 0.022, 8, 22), mat('#2d2936', 0.5), 0, 0.12, -0.01);
      pinggir.rotation.x = Math.PI / 2;
      kepalaG.add(pinggir);
    } else {
      const rTop = mesh(new THREE.SphereGeometry(0.278, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), rambut, 0, 0.06, -0.02);
      rTop.rotation.x = -0.22;
      kepalaG.add(rTop);
      if (isPanjang) {
        const b = mesh(new THREE.SphereGeometry(0.24, 14, 12), rambut, 0, -0.08, -0.17);
        b.scale.set(1.0, 1.25, 0.55);
        kepalaG.add(b);
      }
    }

    // Mata, pupil, alis, hidung, mulut
    const alis = [];
    for (const s of [-1, 1]) {
      const bola = mesh(new THREE.SphereGeometry(0.055, 10, 10), putih, s * 0.095, 0.02, 0.215, false, false);
      bola.scale.set(1, 0.9, 0.65);
      kepalaG.add(bola);
      kepalaG.add(mesh(new THREE.SphereGeometry(0.028, 8, 8), hitam, s * 0.095, 0.02, 0.245, false, false));
      const a = mesh(new THREE.BoxGeometry(0.11, 0.026, 0.026), hitam, s * 0.095, 0.095, 0.232, false, false);
      kepalaG.add(a); alis.push(a);
    }
    const hidung = mesh(new THREE.SphereGeometry(0.042, 10, 10), mat(S.gelap(c?.kulit || '#d9a47e', 0.08), 0.55), 0, -0.04, 0.255, false, false);
    hidung.scale.set(0.9, 1.15, 1.0);
    kepalaG.add(hidung);
    const mulut = mesh(new THREE.SphereGeometry(0.072, 12, 10), bibir, 0, -0.145, 0.225, false, false);
    mulut.scale.set(1.1, 0.45, 0.55);
    kepalaG.add(mulut);

    if (c?.aks?.includes('kumis')) {
      kepalaG.add(mesh(new THREE.BoxGeometry(0.16, 0.032, 0.03), rambut, 0, -0.095, 0.24, false, false));
    }

    leherGroup.add(kepalaG);
    body.add(leherGroup);
    return { root: rootG, body, kaki, lengan, leher: leherGroup, kepala: kepalaG, alis, mulut, nama: c?.name || '' };
  };

  // ---------- prop 3D ----------
  const buatKulkas = () => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.98, 2.05, 0.82), mat('#eef2f6', 0.42, 0.12), 0, 1.02, 0));
    g.add(mesh(new THREE.BoxGeometry(1.0, 0.03, 0.84), mat('#b8c2cf', 0.5, 0.2), 0, 1.32, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.34, 0.06), mat('#9aa4b2', 0.35, 0.5), 0.36, 1.56, 0.43));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.52, 0.06), mat('#9aa4b2', 0.35, 0.5), 0.36, 0.92, 0.43));
    return g;
  };

  const buatGerobak = () => {
    const g = new THREE.Group();
    const biru = mat('#2a80b9', 0.45, 0.08), merah = mat('#c8443d', 0.48, 0.06), kayu = mat('#7a4b2a', 0.72), besi = mat('#c8d1db', 0.32, 0.55);
    g.add(mesh(new THREE.BoxGeometry(1.65, 0.78, 0.92), biru, 0, 0.95, 0));
    // Atap merah + tiang
    for (const sx of [-0.74, 0.74]) for (const sz of [-0.40, 0.40]) {
      g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.98, 8), kayu, sx, 1.82, sz));
    }
    g.add(mesh(new THREE.BoxGeometry(1.88, 0.14, 1.12), merah, 0, 2.32, 0));
    // Panci bubur & 3 mangkuk putih
    g.add(mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.44, 14), besi, -0.35, 1.56, 0));
    g.add(mesh(new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), besi, -0.35, 1.78, 0));
    for (let i = 0; i < 3; i++) {
      g.add(mesh(new THREE.CylinderGeometry(0.10, 0.07, 0.08, 12), mat('#fffaf0', 0.35), 0.15 + i * 0.24, 1.38, 0.08));
    }
    // Roda berjari-jari
    for (const sx of [-0.62, 0.62]) for (const sz of [-0.48, 0.48]) {
      const r = mesh(new THREE.TorusGeometry(0.32, 0.048, 8, 18), mat('#1f1d24', 0.75), sx, 0.38, sz);
      g.add(r);
      for (let j = 0; j < 4; j++) {
        const sp = mesh(new THREE.BoxGeometry(0.025, 0.60, 0.025), besi, sx, 0.38, sz);
        sp.rotation.z = j * Math.PI / 4;
        g.add(sp);
      }
    }
    // Gagang dorong
    const handle = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 8), kayu, 1.02, 1.12, 0);
    handle.rotation.z = Math.PI / 2.2;
    g.add(handle);
    return g;
  };

  const buatJemuran = () => {
    const g = new THREE.Group();
    const putih = mat('#e5e9ef', 0.45, 0.15);
    g.add(mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.9, 10), putih, 0, 0.95, 0));
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      const kaki = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.68, 8), putih, Math.cos(a) * 0.28, 0.18, Math.sin(a) * 0.28);
      kaki.rotation.z = -Math.cos(a) * 0.75;
      kaki.rotation.x = Math.sin(a) * 0.75;
      g.add(kaki);
    }
    const palang = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), putih, 0, 1.68, 0);
    palang.rotation.z = Math.PI / 2;
    g.add(palang);
    // Handuk hijau dan kuning
    g.add(mesh(new THREE.BoxGeometry(0.42, 0.82, 0.06), mat('#4da885', 0.82), -0.34, 1.28, 0));
    g.add(mesh(new THREE.BoxGeometry(0.42, 0.78, 0.06), mat('#d9c255', 0.82), 0.34, 1.30, 0));
    return g;
  };

  const buatSuratResign = () => {
    const t = texKanvas(256, 320, (g, w, h) => {
      g.fillStyle = '#f8f8fc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b2633';
      g.fillRect(28, 42, 160, 22);
      for (let i = 0; i < 5; i++) g.fillRect(28, 96 + i * 36, 200 - (i === 4 ? 70 : 0), 14);
    });
    return mesh(new THREE.PlaneGeometry(0.75, 0.94), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide }), 0, 0, 0, false, false);
  };

  // ---------- latar 3D ----------
  // Latarnya gambar 2D dari resep yang sama, ditempel di belakang tokoh. 240 piksel = 1 satuan dunia; garis tanah (1290) ada di y = 0.
  const PPU = 240, KIRI = -1300, ATAS = -1200, LEBAR = 3680, TINGGI = 2490, ZL = -3;
  const teksturLatar = (tempat, waktu) => {
    const tanah = tempat && Array.isArray(tempat.unsur);
    // Lantai 3D menutupi apa pun di bawah garis tanah, jadi unsur "dekat" dinaikkan ke garis itu.
    const resep = tanah ? Object.assign({}, tempat, { unsur: tempat.unsur.map(u => u && u.jarak === 'dekat' ? Object.assign({}, u, { jarak: 'tengah', ukuran: (Number(u.ukuran) || 1) * 1.2 }) : u) }) : tempat;
    const t = texKanvas(LEBAR, TINGGI, g => {
      g.translate(-KIRI, -ATAS);
      if (S.gambarTempat) S.gambarTempat(g, resep, waktu, 0);
      // Mode 3D tidak memakai S.suasana, jadi warna waktunya diberikan di sini.
      if (tanah && waktu !== 'siang') { g.globalCompositeOperation = 'multiply'; g.fillStyle = waktu === 'sore' ? '#ffd3a8' : tempat.ruang === 'dalam' ? '#aaa2cc' : '#9ca3d8'; g.fillRect(KIRI, ATAS, LEBAR, TINGGI); }
    });
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    return t;
  };

  const bangunLatar = (tempat, waktu, proyek) => {
    const scene = new THREE.Scene();
    const malam = waktu === 'malam', sore = waktu === 'sore';
    scene.background = new THREE.Color(malam ? '#1d1b2b' : sore ? '#e8b995' : '#e6dccb');

    // Pencahayaan hangat & tidak terlalu terang agar warna kain dan kayu pekat
    scene.add(new THREE.HemisphereLight(malam ? '#5d6ca8' : sore ? '#f5c093' : '#f7ecda', malam ? '#241c2b' : '#694d38', malam ? 0.72 : 0.82));
    const dir = new THREE.DirectionalLight(malam ? '#a9beff' : sore ? '#ffbf7a' : '#fff0d6', malam ? 0.8 : 1.05);
    dir.position.set(2.5, 4.4, 3.6);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -5; dir.shadow.camera.right = 5;
    dir.shadow.camera.top = 5; dir.shadow.camera.bottom = -2;
    scene.add(dir);
    const fill = new THREE.PointLight(malam ? '#ffc480' : '#ffefd6', malam ? 0.65 : 0.28, 14);
    fill.position.set(-1.4, 2.7, 1.8);
    scene.add(fill);

    const tekstur = teksturLatar(tempat, waktu);
    const layar = mesh(new THREE.PlaneGeometry(LEBAR / PPU, TINGGI / PPU), new THREE.MeshBasicMaterial({ map: tekstur, toneMapped: false }),
      (KIRI + LEBAR / 2 - 540) / PPU - 0.15, (1290 - ATAS - TINGGI / 2) / PPU, ZL, false, false);
    scene.add(layar);
    // Warna diubah ke linear supaya setelah keluaran sRGB tetap sama gelapnya dengan latar.
    const warnaLantai = warnaInt(S.warnaAlas ? S.warnaAlas(tempat, waktu) : '', '#c3bdb8').convertSRGBToLinear();
    const lantai = mesh(new THREE.PlaneGeometry(16, 5 - ZL), new THREE.MeshStandardMaterial({ color: warnaLantai, roughness: 0.82 }), 0, 0, (5 + ZL) / 2, false, true);
    lantai.rotation.x = -Math.PI / 2; scene.add(lantai);

    // Benda yang dibutuhkan aksi, hanya tampil saat aksinya berjalan.
    // Tempat tidur untuk "pristel", "berhasil", dan "melayang"
    const ranjang = new THREE.Group(), kayu = mat('#6e4429', 0.65);
    ranjang.add(mesh(new THREE.BoxGeometry(3.45, 0.42, 1.95), kayu, -0.35, 0.34, -1.62));
    ranjang.add(mesh(new THREE.BoxGeometry(0.18, 1.38, 1.98), kayu, -2.06, 0.69, -1.62));
    ranjang.add(mesh(new THREE.BoxGeometry(3.32, 0.32, 1.82), mat('#ebeef2', 0.78), -0.35, 0.68, -1.62));
    ranjang.add(mesh(new THREE.BoxGeometry(0.78, 0.24, 1.25), mat('#f4f6fa', 0.85), -1.52, 0.92, -1.62));
    const selTex = texKanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#cf5258'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2a4ae';
      for (let i = 0; i < 6; i++) g.fillRect(0, i * 44, w, 16);
    });
    ranjang.add(mesh(new THREE.BoxGeometry(1.18, 0.12, 1.88), new THREE.MeshStandardMaterial({ map: selTex, roughness: 0.85 }), 0.65, 0.88, -1.62));
    scene.add(ranjang);

    // Plafon untuk tokoh yang menempel di atas
    const plafon = mesh(new THREE.PlaneGeometry(16, 5 - ZL), mat(malam ? '#7d705f' : '#cbbca3', 0.85), 0, 4.2, (5 + ZL) / 2, false, true);
    plafon.rotation.x = Math.PI / 2; scene.add(plafon);

    // Jam analog (berputar saat jam12!)
    const jamGroup = new THREE.Group(); jamGroup.position.set(-2.45, 2.75, -2.66);
    const rim = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 28), mat('#5a3922', 0.6), 0, 0, 0);
    rim.rotation.x = Math.PI / 2; jamGroup.add(rim);
    const mukaTex = texKanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#faf7f0'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
      g.fillStyle = '#1f1c24';
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        g.beginPath(); g.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, i % 3 === 0 ? 10 : 6, 0, 7); g.fill();
      }
    });
    const muka = mesh(new THREE.CircleGeometry(0.40, 28), new THREE.MeshBasicMaterial({ map: mukaTex }), 0, 0, 0.05, false, false);
    jamGroup.add(muka);
    const jarumJam = new THREE.Group(); jarumJam.position.z = 0.065;
    jarumJam.add(mesh(new THREE.BoxGeometry(0.036, 0.22, 0.02), mat('#1b1822', 0.5), 0, 0.10, 0, false, false));
    const jarumMenit = new THREE.Group(); jarumMenit.position.z = 0.072;
    jarumMenit.add(mesh(new THREE.BoxGeometry(0.024, 0.30, 0.02), mat('#1b1822', 0.5), 0, 0.14, 0, false, false));
    jamGroup.add(jarumJam, jarumMenit);
    scene.add(jamGroup);

    // Tokoh-tokoh dari proyek
    const daftarTokoh = (proyek?.tokoh || []).length ? proyek.tokoh : [{ name: 'Ujang', warna: '#9ab0c7', warnaBawah: '#1f1e26' }];
    const aktor = {};
    const peran = n => /rt/i.test(n) ? 'rt' : /istri|bu /i.test(n) ? 'istri' : '';
    for (const c of daftarTokoh) {
      const a = buatTokoh3d(c, peran(c.name));
      scene.add(a.root);
      aktor[c.name.toLowerCase()] = a;
    }
    const utama = aktor[daftarTokoh[0].name.toLowerCase()];
    const rt = Object.values(aktor).find(x => /\brt\b/i.test(x.nama)) || Object.values(aktor)[1] || utama;
    const istri = Object.values(aktor).find(x => /istri|bu /i.test(x.nama)) || Object.values(aktor)[2] || rt;
    const warga = Object.values(aktor).find(x => x !== utama && x !== rt && x !== istri) || rt;

    // Prop khusus
    const kulkas = buatKulkas(); scene.add(kulkas);
    const gerobak = buatGerobak(); scene.add(gerobak);
    const jemuran = buatJemuran(); scene.add(jemuran);
    const surat = buatSuratResign(); scene.add(surat);
    const roda = mesh(new THREE.TorusGeometry(0.32, 0.085, 10, 20), mat('#1e1d24', 0.78), 2.35, 1.5, -0.6);
    scene.add(roda);

    const serpihan = [];
    for (let i = 0; i < 4; i++) {
      const s = mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), mat('#f2f4fa', 0.6), -1.6 + i * 0.7, 0.08, -0.2 + (i % 2) * 0.35);
      scene.add(s); serpihan.push(s);
    }
    const gelembung = [];
    for (let i = 0; i < 6; i++) {
      const b = mesh(new THREE.SphereGeometry(0.11 + i * 0.025, 12, 10), mat('#f7f9ff', 0.3, 0, '#ffffff', 0.2), 0, 0, 0, false, false);
      b.scale.set(1.25, 0.75, 0.8); scene.add(b); gelembung.push(b);
    }
    const titik = [];
    for (let i = 0; i < 16; i++) {
      const d = mesh(new THREE.SphereGeometry(0.055, 8, 8), mat('#fff6cc', 0.2, 0, '#ffe699', 0.9), 0, 0, 0, false, false);
      scene.add(d); titik.push(d);
    }
    const taliGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    const tali = mesh(taliGeo, mat('#c8a777', 0.85), 0, 0, 0, false, false);
    scene.add(tali);

    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 45);
    return { scene, camera, tekstur, ranjang, plafon, dalam: tempat?.ruang === 'dalam', aktor, utama, rt, istri, warga, jamGroup, jarumJam, jarumMenit, kulkas, gerobak, jemuran, surat, roda, serpihan, gelembung, titik, tali };
  };

  // Geometri dibuat ulang tiap latar berganti; material dari mat() dipakai bersama, jadi jangan ikut dibuang.
  const buangLatar = sc => {
    if (!sc) return;
    const bersama = new Set(matCache.values()), bahan = new Set();
    sc.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) if (!bersama.has(m)) bahan.add(m);
    });
    for (const m of bahan) { if (m.map && m.map !== sc.tekstur) m.map.dispose(); m.dispose(); }
  };
  S.buangLatar = buangLatar; // dipakai uji/tiga.mjs tanpa WebGL

  // ---------- inferensi otomatis bila aksi/prop3d kosong ----------
  const tebakAksi = d => {
    const t = String(d?.teks || '').toLowerCase();
    let aksi = d?.aksi || '', prop = d?.prop3d || '';
    if (!aksi) {
      if (/terikat|mengikat|jemuran|tali/.test(t)) aksi = 'terikat';
      else if (/berhasil|malam kedelapan/.test(t)) aksi = 'berhasil';
      else if (/satu-satunya cara|mikir|rencana/.test(t)) aksi = 'mikir';
      else if (/menegur|tegur|suaranya ikut/.test(t)) aksi = 'tegur';
      else if (/panik|warga/.test(t)) aksi = 'panik';
      else if (/plafon|terbangun menempel/.test(t)) aksi = 'plafon';
      else if (/resign|melayang|terangkat/.test(t)) aksi = 'melayang';
      else if (/tidur|pristel|bantal|malam/.test(t)) aksi = 'pristel';
      else if (d?.pose === 'lari' || /\b(lari|kabur|kejar|dikejar)\b/.test(t)) aksi = 'lari';
      else if (d?.pose === 'duduk' || /\b(duduk|kursi|sofa)\b/.test(t)) aksi = 'duduk';
      else if (d?.emosi === 'marah' || /\b(marah|bentak|teriak|kesal)\b/.test(t)) aksi = 'marah';
      else if (d?.emosi === 'kaget' || d?.emosi === 'takut' || /\b(kaget|terkejut|astaga|waduh|hah|seram)\b/.test(t)) aksi = 'kaget';
      else if (d?.pose === 'tunjuk' || d?.pose === 'jelasin') aksi = 'tunjuk';
      else aksi = 'berdiri';
    }
    if (!prop) {
      if (/pukul dua belas|jam 12|tengah malam/.test(t)) prop = 'jam12';
      else if (/mana atas|mana bawah|\?/.test(t)) prop = 'tanya';
      else if (/resign|mengundurkan/.test(t)) prop = 'resign';
      else if (/gerobak|bubur|motor/.test(t)) prop = 'gerobak';
      else if (/kulkas/.test(t)) prop = 'kulkas';
      else if (/suaranya ikut terbang|gelembung/.test(t)) prop = 'gelembung';
      else if (/tujuh malam|7 malam/.test(t)) prop = 'bulan7';
      else if (/berhasil/.test(t)) prop = 'cincin';
      else if (/jemuran|mengikat|terikat/.test(t)) prop = 'jemuran';
    }
    return { aksi, prop };
  };
  S.tebakAksi3d = tebakAksi;
  S.mulutSkala3d = (dlg, t) => {
    if (!dlg || dlg.hening || t < dlg.t || t > dlg.t + dlg.dur) return [1.0, 0.32, 0.55];
    const [buka, lebar] = S.mulut ? S.mulut(dlg, Math.max(0, t - dlg.t)) : [0.2, 0.6];
    return [0.75 + lebar * 0.45, 0.22 + buka * 1.15, 0.55];
  };

  const resetAktor = a => {
    a.root.visible = false;
    a.root.position.set(0, 0, 0);
    a.root.rotation.set(0, 0, 0);
    a.body.position.set(0, 0, 0);
    a.body.rotation.set(0, 0, 0);
    a.leher.rotation.set(0, 0, 0);
    a.kepala.rotation.set(0, 0, 0);
    a.kaki.forEach(k => k.rotation.set(0, 0, 0));
    a.lengan.forEach(l => l.rotation.set(0, 0, 0));
    a.alis.forEach(x => { x.rotation.z = 0; x.position.y = 0.095; });
    a.mulut.scale.set(1.0, 0.35, 0.55);
  };

  // Pose konyol "tidur pristel": kepala di bantal (kiri), leher panjang naik, pantat nungging, kaki V melayang (kanan atas).
  const posePristel = (a, u, t, angkatY = 0) => {
    a.root.visible = true;
    a.root.position.set(-0.32, 1.88 + angkatY, -1.52);
    a.root.rotation.set(0.05, 0.06, 2.12);
    a.leher.rotation.z = -1.08;
    a.kepala.rotation.z = -0.32 + Math.sin(t * 1.4) * 0.04;
    a.kaki[0].rotation.set(0.24 + Math.sin(t * 2.2) * 0.08, 0, -0.32);
    a.kaki[1].rotation.set(-0.24 - Math.sin(t * 2.2) * 0.08, 0, 0.22);
    a.lengan[0].rotation.set(0.15, 0, -0.65);
    a.lengan[1].rotation.set(-0.15, 0, -0.65);
    a.mulut.scale.set(0.9, 0.65, 0.55);
  };

  const posePlafon = (a, t, x = -0.35, y = 3.55, z = -1.1) => {
    a.root.visible = true;
    a.root.position.set(x, y, z);
    a.root.rotation.set(0.2, 0.15, 2.25 + Math.sin(t * 2.1) * 0.06);
    a.leher.rotation.z = 0.25;
    a.kaki[0].rotation.set(0.45 + Math.sin(t * 9) * 0.25, 0, -0.3);
    a.kaki[1].rotation.set(-0.45 - Math.sin(t * 9) * 0.25, 0, 0.25);
    a.lengan[0].rotation.set(0.6 + Math.sin(t * 11) * 0.35, 0, -1.1);
    a.lengan[1].rotation.set(-0.6 - Math.sin(t * 11) * 0.35, 0, 1.1);
    a.alis[0].rotation.z = 0.28; a.alis[1].rotation.z = -0.28;
    a.mulut.scale.set(1.15, 1.1, 0.6);
  };

  // ---------- overlay 2D tajam di atas render 3D ----------
  const gambarTanya2d = (g, u) => {
    const pos = [[240, 820, -0.2], [790, 560, 0.18], [840, 880, -0.1], [350, 540, 0.15]];
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    pos.forEach(([x, y, r], i) => {
      const m = S.pantul((u - i * 0.25) / 0.22);
      if (u < i * 0.25) return;
      g.save(); g.translate(x, y + Math.sin(u * 4 + i) * 10); g.rotate(r); g.scale(m, m);
      g.font = '800 180px ' + S.HURUF;
      g.lineWidth = 22; g.strokeStyle = '#1b1322'; g.strokeText('?', 0, 0);
      g.fillStyle = '#ffd84d'; g.fillText('?', 0, 0);
      g.restore();
    });
    g.restore();
  };

  const gambarBulan7 = (g, u, dur) => {
    g.save();
    for (let i = 0; i < 7; i++) {
      const mulai = (i / 7) * Math.min(dur * 0.85, 2.8);
      if (u < mulai) continue;
      const m = S.pantul((u - mulai) / 0.18);
      const x = 150 + i * 130, y = 310, r = 46;
      g.save(); g.translate(x, y); g.scale(m, m);
      g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#1b1d30'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd84d'; g.stroke();
      g.save(); g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.clip();
      const f = (i + 1) / 7;
      g.fillStyle = '#fff5c2'; g.beginPath(); g.arc(0, 0, r - 3, -Math.PI / 2, Math.PI / 2); g.fill();
      g.fillStyle = f > 0.5 ? '#fff5c2' : '#1b1d30';
      g.beginPath(); g.ellipse(0, 0, Math.abs((f - 0.5) * 2) * (r - 3), r - 3, 0, 0, 7); g.fill();
      g.restore(); g.restore();
    }
    g.restore();
  };

  const siapkanGl = (w, h) => {
    if (mati || typeof THREE === 'undefined' || typeof document === 'undefined') return false;
    if (!renderer) {
      try {
        glCanvas = document.createElement('canvas'); glCanvas.width = w; glCanvas.height = h;
        renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
        if (THREE.ACESFilmicToneMapping) renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.88;
      } catch (e) { mati = true; return false; }
    }
    if (glCanvas.width !== w || glCanvas.height !== h) renderer.setSize(w, h, false);
    return true;
  };

  S.gambar3d = (g, al, ad, t, skala) => {
    const rw = Math.max(2, Math.round(W * skala)), rh = Math.max(2, Math.round(H * skala));
    if (!siapkanGl(rw, rh)) return false;

    const key = `${ad.latar}|${ad.waktu}|${JSON.stringify(ad.tempat || null)}|${ad.tokoh.map(x => x.c.name + x.c.warna + x.c.bawah + x.c.rambut).join(';')}`;
    if (!cache || cacheKey !== key) {
      cacheKey = key;
      if (cache) { buangLatar(cache); cache.tekstur.dispose(); } // kanvas latarnya besar
      cache = bangunLatar(ad.tempat, ad.waktu, { tokoh: ad.tokoh.map(x => x.c) });
    }
    const sc = cache;
    const dlg = al.dialog.find(d => t >= d.t - 0.05 && t <= d.t + d.dur + 0.5) || al.dialog.filter(d => d.t <= t).pop() || al.dialog[0];
    const u = dlg ? Math.max(0, t - dlg.t) : 0, dur = dlg ? Math.max(0.5, dlg.dur) : 2;
    const p = S.clamp(u / dur, 0, 1);
    const { aksi, prop } = tebakAksi(dlg);

    // Sembunyikan semua aktor & prop dulu
    Object.values(sc.aktor).forEach(resetAktor);
    sc.kulkas.visible = sc.gerobak.visible = sc.jemuran.visible = sc.surat.visible = sc.roda.visible = sc.tali.visible = false;
    sc.serpihan.forEach(s => s.visible = false);
    sc.gelembung.forEach(b => b.visible = false);
    sc.titik.forEach(d => d.visible = false);

    // Benda pendukung aksi: tampil hanya bila dipakai. Di luar ruang, tokoh yang terbang tidak diberi plafon.
    sc.ranjang.visible = aksi === 'pristel' || aksi === 'berhasil' || aksi === 'melayang';
    sc.plafon.visible = aksi === 'plafon' || (sc.dalam && ['panik', 'tegur', 'mikir', 'terikat'].includes(aksi));
    sc.jamGroup.visible = prop === 'jam12';

    // Jarum jam
    if (prop === 'jam12') {
      const spin = S.halus(p / 0.7);
      sc.jarumMenit.rotation.z = -spin * Math.PI * 4;
      sc.jarumJam.rotation.z = 0.5 * (1 - spin);
    } else {
      sc.jarumJam.rotation.z = ad.waktu === 'malam' ? 0.52 : -1.5;
      sc.jarumMenit.rotation.z = -0.2 - t * 0.02;
    }

    // Pose utama & kamera (FOV vertikal 48° -> horizontal sempit di 9:16, jadi kamera dijaga cukup jauh)
    let camPos = [0.0, 2.0, 6.2], camLook = [-0.15, 1.75, -1.4];
    if (aksi === 'pristel' || aksi === 'berhasil') {
      posePristel(sc.utama, u, t, 0);
      camPos = [0.1 + Math.sin(t * 0.35) * 0.12, 2.15, 5.75 - p * 0.3];
      camLook = [-0.45, 1.75, -1.55];
      if (aksi === 'berhasil' || prop === 'cincin') {
        const rad = 0.35 + p * 1.45;
        sc.titik.forEach((d, i) => {
          d.visible = true;
          const a = i / sc.titik.length * Math.PI * 2 + t * 0.8;
          d.position.set(-0.45 + Math.cos(a) * rad, 1.75 + Math.sin(a) * rad, -1.1);
        });
      }
    } else if (aksi === 'berdiri') {
      const a = sc.utama; a.root.visible = true;
      a.root.position.set(0.25, 0, -0.35);
      a.mulut.scale.set(0.85, 0.75, 0.55);
      a.lengan[0].rotation.z = -0.08 + Math.sin(t * 2) * 0.03;
      a.lengan[1].rotation.z = 0.08 - Math.sin(t * 2) * 0.03;
      camPos = [0.15, 1.85, 5.4 - p * 0.3];
      camLook = [0.15, 1.55, -0.6];
    } else if (aksi === 'melayang') {
      const naik = S.halus(p) * 1.35;
      posePristel(sc.utama, u, t, naik);
      sc.serpihan.forEach((s, i) => {
        s.visible = true; s.position.y = 0.1 + naik * (0.55 + i * 0.16);
        s.rotation.set(t * 1.2 + i, t * 0.8, 0);
      });
      camPos = [0.25, 2.2 + naik * 0.35, 6.2];
      camLook = [-0.25, 1.8 + naik * 0.45, -1.45];
    } else if (aksi === 'plafon') {
      posePlafon(sc.utama, t, 0.15, 3.35, -1.0);
      camPos = [0.05, 2.1, 6.25 - p * 0.25];
      camLook = [-0.05, 2.35, -1.0];
    } else if (aksi === 'panik') {
      posePlafon(sc.utama, t, 0.0, 3.45, -1.5);
      const list = [[sc.istri, -1.05], [sc.rt, 0.0], [sc.warga, 1.05]];
      list.forEach(([a, x], i) => {
        if (!a || a === sc.utama) return;
        a.root.visible = true; a.root.position.set(x, 0, 0.35);
        a.lengan[0].rotation.z = -2.45 + Math.sin(t * 8 + i) * 0.28;
        a.lengan[1].rotation.z = 2.45 - Math.sin(t * 8 + i) * 0.28;
        a.mulut.scale.set(1.0, 0.95, 0.55);
      });
      camPos = [0.0, 1.9, 6.45];
      camLook = [0.0, 1.85, -0.35];
    } else if (aksi === 'tegur') {
      posePlafon(sc.utama, t, -0.2, 3.45, -1.5);
      sc.rt.root.visible = true;
      sc.rt.root.position.set(0.35, 0, 0.55);
      sc.rt.lengan[1].rotation.set(-0.4, 0, 2.4 + Math.sin(t * 6) * 0.18);
      sc.rt.kepala.rotation.x = -0.32;
      camPos = [0.1, 1.9, 5.8];
      camLook = [0.0, 2.15, -0.4];
    } else if (aksi === 'lari') {
      const a = sc.aktor[(dlg?.siapa || '').toLowerCase()] || sc.utama;
      a.root.visible = true; a.root.position.set(0.15, 0, -0.35);
      a.body.rotation.x = 0.25;
      a.body.position.y = Math.abs(Math.cos(t * 16)) * 0.14;
      a.kaki[0].rotation.x = Math.sin(t * 16) * 0.72;
      a.kaki[1].rotation.x = -Math.sin(t * 16) * 0.72;
      a.lengan[0].rotation.x = -Math.sin(t * 16) * 0.68;
      a.lengan[1].rotation.x = Math.sin(t * 16) * 0.68;
      camPos = [0.25, 1.9, 5.8 - p * 0.35];
      camLook = [0.15, 1.55, -0.45];
    } else if (aksi === 'duduk') {
      const a = sc.aktor[(dlg?.siapa || '').toLowerCase()] || sc.utama;
      a.root.visible = true; a.root.position.set(0.15, 0, -0.35);
      a.body.position.y = -0.35;
      a.kaki[0].rotation.x = -1.35;
      a.kaki[1].rotation.x = -1.35;
      a.lengan[0].rotation.x = -0.55;
      a.lengan[1].rotation.x = -0.55;
      camPos = [0.15, 1.75, 5.0 - p * 0.25];
      camLook = [0.15, 1.35, -0.45];
    } else if (aksi === 'marah') {
      const a = sc.aktor[(dlg?.siapa || '').toLowerCase()] || sc.utama;
      a.root.visible = true; a.root.position.set(0.15, 0, -0.35);
      a.body.position.x = Math.sin(t * 28) * 0.03;
      a.alis[0].rotation.z = -0.32; a.alis[1].rotation.z = 0.32;
      a.lengan[0].rotation.set(-0.7, 0, -0.9 + Math.sin(t * 10) * 0.2);
      a.lengan[1].rotation.set(-0.7, 0, 0.9 - Math.sin(t * 10) * 0.2);
      camPos = [0.1, 1.95, 4.4 - p * 0.2];
      camLook = [0.15, 1.75, -0.35];
    } else if (aksi === 'kaget') {
      const a = sc.aktor[(dlg?.siapa || '').toLowerCase()] || sc.utama;
      a.root.visible = true; a.root.position.set(0.15, 0, -0.35);
      a.body.position.y = Math.max(0, Math.sin(p * Math.PI)) * 0.16;
      a.alis[0].position.y = 0.125; a.alis[1].position.y = 0.125;
      a.lengan[0].rotation.z = -1.85; a.lengan[1].rotation.z = 1.85;
      camPos = [0.1, 1.95, 4.6 - p * 0.3];
      camLook = [0.15, 1.75, -0.35];
    } else if (aksi === 'tunjuk') {
      const a = sc.aktor[(dlg?.siapa || '').toLowerCase()] || sc.utama;
      a.root.visible = true; a.root.position.set(0.15, 0, -0.35);
      a.lengan[1].rotation.set(-1.35, 0, 0.25);
      a.kepala.rotation.z = 0.08;
      camPos = [0.15, 1.9, 5.0 - p * 0.25];
      camLook = [0.15, 1.65, -0.4];
    } else if (aksi === 'mikir') {
      posePlafon(sc.utama, t, -0.65, 3.45, -1.6);
      sc.rt.root.visible = true; sc.rt.root.position.set(0.25, 0, 0.8);
      sc.rt.lengan[1].rotation.set(-1.35, -0.35, 0.55);
      sc.rt.alis[0].rotation.z = -0.22; sc.rt.alis[1].rotation.z = 0.22;
      camPos = [0.25, 2.05, 4.1 - p * 0.25];
      camLook = [0.15, 1.95, 0.6];
    } else if (aksi === 'terikat') {
      posePlafon(sc.utama, t, 0.05, 3.28, -0.6);
      sc.istri.root.visible = true; sc.istri.root.position.set(-0.32, 0, 0.45);
      sc.istri.lengan[1].rotation.set(-0.6, 0, 1.15);
      sc.istri.alis[0].rotation.z = -0.24; sc.istri.alis[1].rotation.z = 0.24;
      sc.istri.mulut.scale.set(1.15, 0.22, 0.45);
      sc.jemuran.visible = true; sc.jemuran.position.set(0.92, 0, -0.15);
      // Tali penghubung pinggang Ujang -> tiang jemuran
      const a = new THREE.Vector3(-0.62, 2.75, -0.6), b = new THREE.Vector3(0.92, 1.65, -0.15);
      sc.tali.visible = true;
      sc.tali.position.copy(a).add(b).multiplyScalar(0.5);
      sc.tali.scale.set(1, a.distanceTo(b), 1);
      sc.tali.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      camPos = [0.15, 2.0, 6.85];
      camLook = [0.05, 1.9, -0.35];
    }

    // Prop tambahan
    if (prop === 'jam12') {
      camPos = [-2.35, 2.75, -0.7 - p * 0.55];
      camLook = [-2.45, 2.75, -2.66];
    }
    if (prop === 'resign') {
      sc.surat.visible = true;
      sc.surat.position.set(0.95, 1.15 + p * 1.4, -0.5);
      sc.surat.rotation.set(0, -0.25, Math.sin(t * 2.5) * 0.14);
    }
    if (prop === 'kulkas') {
      sc.kulkas.visible = true;
      sc.kulkas.position.set(-1.35, 0.65 + Math.sin(t * 1.4) * 0.22, -0.8);
      sc.kulkas.rotation.z = -0.06 + Math.sin(t * 1.1) * 0.04;
    }
    if (prop === 'gerobak') {
      sc.gerobak.visible = true; sc.roda.visible = true;
      const y = aksi === 'plafon' && /kembali/i.test(dlg?.teks || '') ? 0.0 : 0.85 + Math.sin(t * 1.5) * 0.22;
      sc.gerobak.position.set(0.15, y, -0.75);
      sc.gerobak.rotation.z = y > 0.1 ? Math.sin(t * 1.2) * 0.05 : 0;
      sc.roda.position.set(1.55, y > 0.1 ? 1.45 + Math.cos(t * 1.5) * 0.15 : 0.40, -0.55);
    }
    if (prop === 'gelembung') {
      sc.gelembung.forEach((b, i) => {
        b.visible = true;
        const f = (t * 0.75 + i / sc.gelembung.length) % 1;
        b.position.set(0.35 + Math.sin(f * 6 + i) * 0.18, 2.0 + f * 2.15, 0.45 - f * 0.4);
      });
    }

    // Lip-sync mulut 3D mengikuti amplop S.mulut untuk pembicara aktif.
    if (dlg && !dlg.hening && t >= dlg.t && t <= dlg.t + dlg.dur) {
      const pembicara = aksi === 'tegur' ? sc.rt : (sc.aktor[(dlg.siapa || '').toLowerCase()] || sc.utama);
      if (pembicara && pembicara.root.visible) {
        const [mx, my, mz] = S.mulutSkala3d(dlg, t);
        pembicara.mulut.scale.set(mx, my, mz);
      }
    }

    sc.camera.position.set(...camPos);
    sc.camera.lookAt(...camLook);
    renderer.render(sc.scene, sc.camera);
    g.drawImage(glCanvas, 0, 0, W, H);

    // Overlay 2D tajam
    if (prop === 'tanya') gambarTanya2d(g, u);
    if (prop === 'bulan7') gambarBulan7(g, u, dur);
    return true;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
