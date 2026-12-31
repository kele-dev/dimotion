// dimotion: membuat MP4 langsung di peramban (WebCodecs + Mediabunny), untuk dipakai tanpa bloodmotion.
(function (root) {
  const S = root.dimotion, CDN = 'https://cdn.jsdelivr.net/npm/', VERSI = '1.66.7';
  const muat = src => new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => gagal(new Error('Pustaka pembuat video tidak bisa dimuat. Periksa koneksi internet.')); document.head.append(s); });
  // Mencari pasangan pengode gambar dan suara yang ada di perangkat ini.
  S.pilihKode = async (M, W, H) => {
    const v = await M.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: W, height: H, bitrate: 8e6 });
    const a = await M.getFirstEncodableAudioCodec(['aac'], { numberOfChannels: 2, sampleRate: S.SR, bitrate: 160e3 });
    return { v, a };
  };
  S.eksporPeramban = async ({ al, pcm, maju, batal, skala, kanvas, pustaka, rentang }) => {
    if (!pustaka && typeof VideoEncoder === 'undefined') throw new Error('Peramban ini belum bisa membuat video. Coba Chrome atau Edge terbaru.');
    if (!pustaka && !root.Mediabunny) await muat(CDN + 'mediabunny@' + VERSI + '/dist/bundles/mediabunny.min.cjs');
    const M = pustaka || root.Mediabunny, k = skala || 1, W = Math.round(1080 * k / 2) * 2, H = Math.round(1920 * k / 2) * 2;
    let { v, a } = await S.pilihKode(M, W, H); if (!v) throw new Error('Perangkat ini tidak punya pengode video yang cocok.');
    if (!a) {
      try { if (!pustaka) await muat(CDN + '@mediabunny/aac-encoder@' + VERSI + '/dist/bundles/mediabunny-aac-encoder.min.js'); root.MediabunnyAacEncoder.registerAacEncoder(); a = (await S.pilihKode(M, W, H)).a; } catch (e) { a = null; }
      if (!a) a = await M.getFirstEncodableAudioCodec(['opus'], { numberOfChannels: 2, sampleRate: S.SR, bitrate: 160e3 });
    }
    const c = kanvas || Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d', { alpha: false });
    const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const vs = new M.CanvasSource(c, { codec: v, bitrate: 8e6 * k * k }); out.addVideoTrack(vs, { frameRate: al.fps });
    const as = a ? new M.AudioSampleSource({ codec: a, bitrate: 160e3 }) : null; if (as) out.addAudioTrack(as);
    const t0 = rentang && Number.isFinite(rentang.mulai) ? Math.max(0, rentang.mulai) : 0;
    const t1 = rentang && Number.isFinite(rentang.selesai) ? Math.min(al.dur, rentang.selesai) : al.dur;
    const dur = Math.max(.2, t1 - t0);
    await out.start(); const N = Math.floor(dur * al.fps);
    try {
      for (let f = 0; f < N; f++) {
        if (batal && batal()) throw new Error('batal');
        if (as && f % al.fps === 0) {
          const s0 = Math.round((t0 + f / al.fps) * S.SR), s1 = Math.min(pcm[0].length, Math.round((t0 + (f + al.fps) / al.fps) * S.SR)), n = s1 - s0;
          if (n > 0) { const d = new Float32Array(n * 2); d.set(pcm[0].subarray(s0, s1), 0); d.set(pcm[1].subarray(s0, s1), n); const q = new M.AudioSample({ data: d, format: 'f32-planar', numberOfChannels: 2, sampleRate: S.SR, timestamp: f / al.fps }); await as.add(q); q.close(); }
        }
        S.bingkai(g, al, t0 + (f + .5) / al.fps, k); await vs.add(f / al.fps, 1 / al.fps);
        if (f % 5 === 0) { maju && maju(f / N); await new Promise(r => setTimeout(r)); }
      }
      vs.close(); as && as.close(); await out.finalize(); maju && maju(1);
    } catch (e) { await out.cancel().catch(() => { }); throw e; }
    return { data: out.target.buffer, video: v, audio: a };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
