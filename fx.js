'use strict';
/* =========================================================
   Efeitos do app Europa 2027: sons sintetizados (Web Audio, sem arquivos),
   partículas (confete, neve, fogos, chuva de emojis), pegadas e cenários das cidades.
   Tudo funciona sem internet. Quem liga "reduzir movimento" no celular fica sem animação.
   ========================================================= */
const FX = (() => {
  const PREF = 'europa27-som';
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------------- som ---------------- */
  let ctx = null, master = null, noiseBuf = null;
  const soundOn = () => localStorage.getItem(PREF) !== 'off';
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* respeita o modo silencioso do iPhone */ }

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    return ctx;
  }
  // O navegador só libera o som depois de um toque na tela.
  function unlock() {
    if (!soundOn()) return;
    const c = ensure();
    if (c && c.state !== 'running') c.resume().catch(() => {});
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => addEventListener(ev, unlock, { passive: true, capture: true }));
  const ready = () => soundOn() && ctx && ctx.state === 'running';

  function env(g, now, vol, attack, dur) {
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  }
  function tone({ f, f2, type = 'sine', t = 0, dur = 0.3, vol = 0.2, attack = 0.005, dest, detune = 0, vibrato = 0 }) {
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    if (vibrato) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.5; lg.gain.value = vibrato;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(now); lfo.stop(now + dur + 0.05);
    }
    env(g, now, vol, attack, dur);
    o.connect(g); g.connect(dest || master);
    o.start(now); o.stop(now + dur + 0.05);
  }
  function noise({ t = 0, dur = 0.2, vol = 0.2, type = 'bandpass', f = 1000, f2, q = 1, attack = 0.003, dest }) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const now = ctx.currentTime + t;
    const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, now);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, now + dur);
    env(g, now, vol, attack, dur);
    src.connect(fl); fl.connect(g); g.connect(dest || master);
    src.start(now, Math.random() * 0.5); src.stop(now + dur + 0.05);
  }
  function filter(type, f, q = 1) {
    const fl = ctx.createBiquadFilter();
    fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    fl.connect(master);
    return fl;
  }
  function bell(m, t, dur = 2.4, vol = 0.22) {
    const f = m2f(m);
    [[1, 1], [2, 0.45], [2.76, 0.3], [5.4, 0.16], [8.93, 0.07]].forEach(([k, a]) =>
      tone({ f: f * k, t, dur: k > 2 ? dur / 2.5 : dur, vol: vol * a, attack: 0.002 }));
  }
  function mallet(m, t, vol = 0.14, dur = 0.5) {
    tone({ f: m2f(m), t, dur, vol, attack: 0.003 });
    tone({ f: m2f(m) * 4, t, dur: dur / 4, vol: vol * 0.25, attack: 0.002 });
  }

  const SOUNDS = {
    tap: () => noise({ type: 'highpass', f: 3500, dur: 0.025, vol: 0.06 }),
    clack: () => {
      noise({ f: rnd(2200, 3200), q: 2.5, dur: 0.03, vol: 0.22 });
      tone({ f: rnd(150, 210), type: 'square', dur: 0.02, vol: 0.03 });
    },
    // "Atenção, passageiros": o ding-dong-ding de aeroporto
    chime: () => [72, 76, 79, 84].forEach((m, i) => mallet(m, i * 0.16, 0.12, 1.1)),
    chimeDown: () => [84, 79, 76, 72].forEach((m, i) => mallet(m, i * 0.16, 0.1, 1.1)),
    ping: (i = 0) => mallet([67, 69, 72, 74, 76, 79, 81][i % 7] + 12, 0, 0.09, 0.7),
    whoosh: () => {
      noise({ f: 250, f2: 2600, q: 0.9, dur: 1.4, vol: 0.16, attack: 0.5 });
      noise({ type: 'lowpass', f: 160, dur: 1.8, vol: 0.12, attack: 0.4 });
    },
    squeak: () => {
      tone({ f: 850, f2: 1600, dur: 0.11, vol: 0.13 });
      tone({ f: 1600, f2: 1150, t: 0.11, dur: 0.12, vol: 0.11 });
    },
    woof: () => {
      const bp = filter('bandpass', 850, 1.3);
      [0, 0.24].forEach((t, i) => {
        tone({ f: i ? 400 : 460, f2: 170, type: 'sawtooth', t, dur: 0.17, vol: 0.4, attack: 0.012, dest: bp });
        noise({ f: 1300, q: 1, t, dur: 0.11, vol: 0.12 });
      });
    },
    stamp: () => {
      tone({ f: 120, f2: 45, dur: 0.2, vol: 0.5, attack: 0.002 });
      noise({ type: 'lowpass', f: 900, dur: 0.09, vol: 0.4 });
      noise({ type: 'highpass', f: 4200, t: 0.01, dur: 0.06, vol: 0.08 });
    },
    pop: () => {
      noise({ type: 'highpass', f: 1400, dur: 0.09, vol: 0.32 });
      tone({ f: 500, f2: 1300, dur: 0.07, vol: 0.1 });
      SOUNDS.sparkle(0.12);
    },
    sparkle: (t0 = 0) => [84, 88, 91, 96, 100].forEach((m, i) => tone({ f: m2f(m), t: t0 + i * 0.06, dur: 0.45, vol: 0.05 })),
    // Londres: o carrilhão de Westminster (1793, domínio público) e a badalada grave
    london: () => {
      [68, 66, 64, 59].forEach((m, i) => bell(m, i * 0.6, 2.2, 0.18));
      bell(52, 2.8, 3.5, 0.3);
    },
    // Amsterdã: campainha de bicicleta, trim-trim
    amsterdam: () => [0, 0.06, 0.12, 0.42, 0.48, 0.54].forEach((t) => {
      tone({ f: 2350, t, dur: 0.5, vol: 0.06, attack: 0.001 });
      tone({ f: 3330, t, dur: 0.35, vol: 0.04, attack: 0.001 });
    }),
    // Paris: uma valsinha de acordeão (melodia original)
    paris: () => {
      const lp = filter('lowpass', 2200, 0.7);
      const mel = [[69, 0], [72, 0.3], [76, 0.6], [74, 0.9], [72, 1.05], [71, 1.2], [72, 1.5], [69, 1.8]];
      mel.forEach(([m, t]) => [-7, 7].forEach((dt) =>
        tone({ f: m2f(m), type: 'sawtooth', t, dur: 0.34, vol: 0.05, attack: 0.03, detune: dt, vibrato: 3, dest: lp })));
      [[45, 0], [52, 0.3], [52, 0.45], [45, 0.6], [52, 0.9], [52, 1.05], [45, 1.2], [52, 1.5], [57, 1.8]].forEach(([m, t]) =>
        tone({ f: m2f(m), type: 'triangle', t, dur: 0.22, vol: 0.09, dest: lp }));
    },
    // Interlaken: sinos de vaca e uma trompa dos Alpes
    interlaken: () => {
      [0, 0.32, 0.48, 1.0].forEach((t) => {
        const bp = filter('bandpass', 820, 3);
        tone({ f: 587, type: 'square', t, dur: 0.55, vol: 0.12, attack: 0.002, dest: bp });
        tone({ f: 845, type: 'square', t, dur: 0.45, vol: 0.09, attack: 0.002, dest: bp });
      });
      tone({ f: m2f(53), t: 1.3, dur: 1.9, vol: 0.14, attack: 0.25, vibrato: 1.5 });
      tone({ f: m2f(65), t: 1.3, dur: 1.9, vol: 0.05, attack: 0.3 });
    },
    // Zurique: relógio cuco
    zurich: () => [0, 0.85].forEach((t) => {
      tone({ f: m2f(76), t, dur: 0.3, vol: 0.14, attack: 0.02 });
      tone({ f: m2f(72), t: t + 0.32, dur: 0.42, vol: 0.14, attack: 0.02 });
      noise({ type: 'highpass', f: 5000, t, dur: 0.02, vol: 0.05 });
    }),
    boom: () => {
      noise({ type: 'lowpass', f: 500, f2: 70, dur: 0.9, vol: 0.45, attack: 0.004 });
      tone({ f: 80, f2: 38, dur: 0.5, vol: 0.3 });
      for (let i = 0; i < 14; i++) noise({ type: 'highpass', f: 5000, t: rnd(0.25, 1.1), dur: 0.015, vol: rnd(0.03, 0.09) });
    },
    jingle: () => [0, 0.14, 0.28, 0.56, 0.7, 0.84, 1.12, 1.26].forEach((t) => {
      noise({ f: 7000, q: 5, t, dur: 0.09, vol: 0.13 });
      noise({ f: 9500, q: 6, t: t + 0.03, dur: 0.07, vol: 0.06 });
    }),
    home: () => [[60, 0], [64, 0.14], [67, 0.28], [72, 0.42], [76, 0.7]].forEach(([m, t]) => mallet(m, t, 0.11, 1.4)),
    takeoff: () => { SOUNDS.chime(); setTimeout(() => ready() && SOUNDS.whoosh(), 700); },
    // bocejo do copiloto acordando
    yawn: () => {
      const lp = filter('lowpass', 1400, 1);
      tone({ f: 260, f2: 520, type: 'sawtooth', dur: 0.45, vol: 0.12, attack: 0.08, dest: lp });
      tone({ f: 520, f2: 210, type: 'sawtooth', t: 0.42, dur: 0.6, vol: 0.1, attack: 0.02, dest: lp });
    },
    // patinhas correndo
    patter: () => { for (let i = 0; i < 10; i++) noise({ type: 'bandpass', f: rnd(900, 1500), q: 3, t: i * 0.11, dur: 0.025, vol: 0.1 }); },
    flap: () => { for (let i = 0; i < 6; i++) noise({ type: 'lowpass', f: 700, t: i * 0.09, dur: 0.06, vol: 0.18, attack: 0.01 }); },
    coo: () => [0, 0.32].forEach((t) => tone({ f: 330, f2: 260, t, dur: 0.28, vol: 0.12, attack: 0.04, vibrato: 8 })),
    quack: () => {
      const bp = filter('bandpass', 1100, 4);
      [0, 0.22].forEach((t) => tone({ f: 420, f2: 300, type: 'sawtooth', t, dur: 0.16, vol: 0.35, attack: 0.01, dest: bp }));
    },
    ufo: () => tone({ f: 600, f2: 1400, type: 'sine', dur: 1.4, vol: 0.08, attack: 0.1, vibrato: 60 }),
    swish: () => noise({ type: 'bandpass', f: 1800, f2: 600, q: 1.5, dur: 0.35, vol: 0.12, attack: 0.05 }),
    lucky: () => [76, 79, 84, 88, 91].forEach((m, i) => mallet(m, i * 0.08, 0.09, 0.8)),
    catch: () => { SOUNDS.pop(); },
  };
  function play(name, ...args) {
    if (!soundOn() || !SOUNDS[name]) return;
    const c = ensure();
    if (!c) return;
    const run = () => { try { SOUNDS[name](...args); } catch (e) { console.warn('som', name, e); } };
    if (c.state === 'running') run();
    // dentro de um toque, liberar e já tocar; fora de um toque, não fica pendurado para tocar depois
    else if (navigator.userActivation && navigator.userActivation.isActive) c.resume().then(run).catch(() => {});
  }
  /* Música (arquivo de áudio já decifrado): decodifica e toca com fade de entrada e de saída. */
  function resume() {
    if (!soundOn()) return Promise.resolve();
    const c = ensure();
    return c && c.state !== 'running' ? c.resume().catch(() => {}) : Promise.resolve();
  }
  function decode(bytes) {
    const c = ensure();
    if (!c) return Promise.resolve(null);
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return new Promise((res) => {
      setTimeout(() => res(null), 8000);
      try {
        const p = c.decodeAudioData(ab, res, () => res(null)); // forma antiga (Safari) e nova
        if (p && p.then) p.then(res, () => res(null));
      } catch (e) { res(null); }
    });
  }
  function playBuffer(buf, fadeIn = 0.4) {
    if (!buf || !ready()) return null;
    const now = ctx.currentTime + 0.05;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.9, now + fadeIn);
    src.connect(g); g.connect(ctx.destination);
    src.start(now);
    let stopped = false;
    return {
      time: () => ctx.currentTime - now, // segundos desde o início do trecho (relógio do áudio)
      stop(fade = 1.5) {
        if (stopped) return;
        stopped = true;
        const t0 = ctx.currentTime;
        g.gain.cancelScheduledValues(t0);
        g.gain.setValueAtTime(g.gain.value, t0);
        g.gain.linearRampToValueAtTime(0, t0 + fade);
        src.stop(t0 + fade + 0.05);
      },
    };
  }
  /* iPhone: o motor de áudio do navegador fica mudo com a chave do silencioso. Um <audio> tocando um
     silêncio em loop (iniciado dentro do toque) muda isso, e o mesmo <audio> serve de plano B para a música. */
  let media = null, silentUrl = null;
  function silence() {
    if (silentUrl) return silentUrl;
    const n = 8000, b = new ArrayBuffer(44 + n), v = new DataView(b);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return (silentUrl = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
  }
  function unmute() { // chamar dentro do toque
    try {
      if (!media) { media = new Audio(); media.setAttribute('playsinline', ''); media.preload = 'auto'; }
      media.loop = true; media.src = silence();
      const p = media.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* sem <audio> */ }
  }
  let mediaUrl = null;
  function release() {
    if (!media) return;
    try { media.pause(); media.removeAttribute('src'); media.load(); } catch (e) { /* nada */ }
    if (mediaUrl) { URL.revokeObjectURL(mediaUrl); mediaUrl = null; }
  }
  function playMedia(bytes, fadeIn = 1.5) { // plano B: toca o MP3 pelo player do próprio celular
    if (!media || !bytes) return null;
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    mediaUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    media.loop = false; media.src = mediaUrl;
    let timer = null;
    const fade = (from, to, secs, then) => {
      clearInterval(timer);
      const t0 = performance.now();
      timer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / (secs * 1000));
        try { media.volume = from + (to - from) * k; } catch (e) { /* iPhone: volume fixo */ }
        if (k >= 1) { clearInterval(timer); if (then) then(); }
      }, 50);
    };
    try { media.volume = 0; } catch (e) { /* nada */ }
    const p = media.play();
    if (p && p.catch) p.catch(() => {});
    fade(0, 1, fadeIn);
    let stopped = false;
    return {
      time: () => media.currentTime || 0,
      stop(f = 1.5) { if (stopped) return; stopped = true; fade(media.volume || 1, 0, f, () => media.pause()); },
    };
  }
  /* Ritmo: lê o áudio e devolve a "energia dos graves" (para pulsar) e os instantes das batidas. */
  function analyze(buf) {
    const sr = buf.sampleRate, hop = 512, dt = hop / sr;
    const chs = [];
    for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
    const n = Math.floor(buf.length / hop);
    const env = new Float32Array(n);
    const a = Math.exp(-2 * Math.PI * 160 / sr); // passa-baixa ~160 Hz: bumbo e baixo
    let y = 0;
    for (let i = 0; i < n; i++) {
      let e = 0;
      for (let k = i * hop, end = k + hop; k < end; k++) {
        let s = 0;
        for (const ch of chs) s += ch[k];
        y = (1 - a) * (s / chs.length) + a * y;
        e += y * y;
      }
      env[i] = Math.sqrt(e / hop);
    }
    const sorted = Array.from(env).sort((p, q) => p - q);
    const top = sorted[Math.floor(sorted.length * 0.97)] || 1;
    for (let i = 0; i < n; i++) env[i] = Math.min(1, env[i] / top);
    const onsets = [];
    const win = Math.round(0.4 / dt);
    let last = -1;
    for (let i = 2; i < n - 1; i++) {
      let avg = 0;
      for (let j = Math.max(0, i - win); j < i; j++) avg += env[j];
      avg /= Math.max(1, Math.min(win, i));
      const rise = env[i] - env[i - 2];
      if (env[i] > 0.3 && env[i] >= env[i + 1] && env[i] > avg * 1.25 && rise > 0.08 && (last < 0 || (i - last) * dt > 0.2)) {
        onsets.push({ t: i * dt, s: env[i] });
        last = i;
      }
    }
    return { env, dt, onsets, at: (t) => env[Math.max(0, Math.min(n - 1, Math.round(t / dt)))] || 0 };
  }
  // No iPhone: "playback" toca mesmo no silencioso (só depois de um toque pedindo som); "ambient" respeita.
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* sem suporte */ } };
  function setSound(on) {
    localStorage.setItem(PREF, on ? 'on' : 'off');
    if (on) unlock();
  }
  const buzz = (p) => { try { if (navigator.vibrate && !calm()) navigator.vibrate(p); } catch (e) { /* sem vibração */ } };

  /* ---------------- partículas ---------------- */
  function layer(z = 95) {
    const cv = document.createElement('canvas');
    cv.className = 'fxlayer';
    cv.style.zIndex = z;
    document.body.appendChild(cv);
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const c2 = cv.getContext('2d');
    c2.scale(dpr, dpr);
    return { cv, c2, W, H };
  }
  function loop(cv, fn, maxSec) {
    const t0 = performance.now();
    let last = t0;
    const frame = (now) => {
      if (!cv.isConnected) return;
      const sec = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (fn(sec, dt) === false || (maxSec && sec > maxSec)) { cv.remove(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  const COLORS = ['#c4553a', '#f2c14e', '#2f7a4d', '#8fb8e3', '#ffffff', '#24507a', '#e2876f'];

  // Confete (retângulos) misturado com emojis do tema.
  function burst({ emoji = [], count = 150, colors = COLORS } = {}) {
    if (calm()) return;
    const { cv, c2, W, H } = layer(96);
    const ps = Array.from({ length: count }, (_, i) => {
      const e = emoji.length && i % 4 === 0 ? pick(emoji) : null;
      return {
        x: W / 2 + rnd(-0.15, 0.15) * W, y: H * 0.4, vx: rnd(-7, 7) * 60, vy: rnd(-19, -5) * 60,
        r: rnd(0, 6), vr: rnd(-6, 6), w: rnd(6, 12), h: rnd(4, 8), c: pick(colors), e, s: rnd(18, 28),
      };
    });
    loop(cv, (sec, dt) => {
      c2.clearRect(0, 0, W, H);
      c2.globalAlpha = Math.max(0, 1 - Math.max(0, sec - 3.2));
      ps.forEach((p) => {
        p.vy += 1250 * dt; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        c2.save(); c2.translate(p.x, p.y); c2.rotate(p.r);
        if (p.e) { c2.font = `${p.s}px serif`; c2.textAlign = 'center'; c2.fillText(p.e, 0, 0); }
        else { c2.fillStyle = p.c; c2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); }
        c2.restore();
      });
    }, 4.3);
  }
  // Faísca rápida num ponto (quando pega um achado).
  function burstAt(x, y, emoji = ['✨', '⭐']) {
    if (calm()) return;
    const { cv, c2, W, H } = layer(98);
    const ps = Array.from({ length: 28 }, (_, i) => ({
      x, y, vx: rnd(-1, 1) * 320, vy: rnd(-1, 0.4) * 380, r: rnd(0, 6), c: pick(COLORS), e: i % 5 === 0 ? pick(emoji) : null, s: rnd(14, 22),
    }));
    loop(cv, (sec, dt) => {
      c2.clearRect(0, 0, W, H);
      c2.globalAlpha = Math.max(0, 1 - sec / 1.2);
      ps.forEach((p) => {
        p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 5;
        c2.save(); c2.translate(p.x, p.y); c2.rotate(p.r);
        if (p.e) { c2.font = `${p.s}px serif`; c2.fillText(p.e, 0, 0); } else { c2.fillStyle = p.c; c2.fillRect(-3, -2, 6, 4); }
        c2.restore();
      });
    }, 1.3);
  }
  // O beagle atravessa a tela correndo e deixa pegadas.
  function dogRun() {
    if (calm() || document.querySelector('.dogrun')) return;
    const box = document.createElement('div');
    box.className = 'dogrun';
    const y = innerHeight * rnd(0.45, 0.72);
    box.innerHTML = `<span class="dog" style="top:${y}px">🐕</span>`;
    document.body.appendChild(box);
    play('patter'); setTimeout(() => play('woof'), 500);
    const dog = box.querySelector('.dog');
    let n = 0;
    const trail = setInterval(() => {
      if (!dog.isConnected) { clearInterval(trail); return; }
      const r = dog.getBoundingClientRect();
      const s = document.createElement('span');
      s.className = 'print';
      s.textContent = '🐾';
      s.style.cssText = `left:${r.left + r.width * 0.7}px;top:${y + 30 + (n++ % 2 ? 6 : -6)}px`;
      box.appendChild(s);
    }, 140);
    setTimeout(() => { clearInterval(trail); }, 2700);
    setTimeout(() => box.remove(), 5200);
  }
  // Chuva de emojis caindo devagar, balançando.
  function rain(emoji, { count = 26, seconds = 6 } = {}) {
    if (calm() || !emoji.length) return;
    const { cv, c2, W, H } = layer(96);
    const ps = Array.from({ length: count }, () => ({
      x: rnd(0, W), y: rnd(-H, -20), v: rnd(90, 170), s: rnd(20, 34), ph: rnd(0, 6), e: pick(emoji), r: rnd(-0.4, 0.4),
    }));
    loop(cv, (sec, dt) => {
      c2.clearRect(0, 0, W, H);
      c2.globalAlpha = Math.max(0, Math.min(1, seconds + 1 - sec));
      ps.forEach((p) => {
        p.y += p.v * dt;
        c2.save(); c2.translate(p.x + Math.sin(sec * 2 + p.ph) * 14, p.y); c2.rotate(p.r + Math.sin(sec * 3 + p.ph) * 0.25);
        c2.font = `${p.s}px serif`; c2.textAlign = 'center'; c2.fillText(p.e, 0, 0); c2.restore();
      });
    }, seconds + 1);
  }
  // Neve contínua (Natal e dias de montanha). Devolve uma função para parar.
  function snow({ count = 70 } = {}) {
    if (calm()) return () => {};
    const { cv, c2, W, H } = layer(4);
    cv.classList.add('snow');
    const ps = Array.from({ length: count }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.2, 3.6), v: rnd(25, 70), ph: rnd(0, 6) }));
    loop(cv, (sec, dt) => {
      c2.clearRect(0, 0, W, H);
      c2.fillStyle = 'rgba(255,255,255,.85)';
      ps.forEach((p) => {
        p.y += p.v * dt;
        if (p.y > H + 5) { p.y = -5; p.x = rnd(0, W); }
        c2.beginPath(); c2.arc(p.x + Math.sin(sec + p.ph) * 18, p.y, p.r, 0, 7); c2.fill();
      });
    });
    return () => cv.remove();
  }
  // Fogos de artifício com estouros.
  function fireworks(seconds = 7) {
    if (calm()) return;
    const { cv, c2, W, H } = layer(96);
    const rockets = [], sparks = [];
    let next = 0;
    loop(cv, (sec, dt) => {
      if (sec < seconds && sec > next) {
        next = sec + rnd(0.35, 0.8);
        rockets.push({ x: rnd(0.15, 0.85) * W, y: H, vy: -rnd(520, 720), top: rnd(0.15, 0.42) * H, c: pick(COLORS.concat(['#ff6bd6', '#7dffb0'])) });
      }
      c2.globalCompositeOperation = 'destination-out';
      c2.fillStyle = 'rgba(0,0,0,.22)';
      c2.fillRect(0, 0, W, H);
      c2.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        c2.fillStyle = '#ffd98a'; c2.fillRect(r.x - 1.5, r.y, 3, 7);
        if (r.y <= r.top) {
          rockets.splice(i, 1);
          play('boom'); buzz(20);
          const n = 70;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2, sp = rnd(120, 260);
            sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(1, 1.6), c: r.c });
          }
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vy += 160 * dt; s.vx *= 0.985; s.vy *= 0.985; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        c2.globalAlpha = Math.min(1, s.life);
        c2.fillStyle = s.c; c2.beginPath(); c2.arc(s.x, s.y, 2, 0, 7); c2.fill();
      }
      c2.globalAlpha = 1;
      c2.globalCompositeOperation = 'source-over';
      return !(sec > seconds && !rockets.length && !sparks.length);
    }, seconds + 4);
  }
  // Pegadinhas de beagle atravessando a tela.
  function paws() {
    if (calm()) return;
    const box = document.createElement('div');
    box.className = 'paws';
    const steps = 14, W = innerWidth, H = innerHeight;
    const y0 = H * rnd(0.55, 0.8), y1 = H * rnd(0.15, 0.35);
    for (let i = 0; i < steps; i++) {
      const p = i / (steps - 1);
      const x = -20 + p * (W + 40), y = y0 + (y1 - y0) * p + (i % 2 ? 14 : -14);
      const ang = Math.atan2(y1 - y0, W) * 180 / Math.PI + 90;
      const s = document.createElement('span');
      s.textContent = '🐾';
      s.style.cssText = `left:${x}px;top:${y}px;transform:rotate(${ang}deg);animation-delay:${i * 0.16}s`;
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), steps * 160 + 2200);
  }

  /* ---------------- cenários (céu da hora + cidade) ---------------- */
  function timeOfDay(h = new Date().getHours() + new Date().getMinutes() / 60) {
    if (h >= 5.5 && h < 8) return 'dawn';
    if (h >= 8 && h < 17.5) return 'day';
    if (h >= 17.5 && h < 20) return 'dusk';
    return 'night';
  }
  // posições fixas (não mudam a cada redesenho)
  const seeded = (n, seed) => {
    let s = seed;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: n }, () => [r(), r(), r()]);
  };
  const STARS = seeded(28, 7).map(([x, y, k]) =>
    `<i class="star" style="left:${(x * 100).toFixed(1)}%;top:${(y * 62).toFixed(1)}%;animation-delay:${(k * 4).toFixed(2)}s;--s:${(1 + k * 1.6).toFixed(1)}px"></i>`).join('');
  const FLAKES = seeded(22, 11).map(([x, y, k]) =>
    `<i class="flake" style="left:${(x * 100).toFixed(1)}%;animation-delay:-${(y * 9).toFixed(2)}s;animation-duration:${(6 + k * 5).toFixed(1)}s;--s:${(2 + k * 2.5).toFixed(1)}px"></i>`).join('');
  const DROPS = seeded(26, 5).map(([x, y, k]) =>
    `<i class="drop" style="left:${(x * 100).toFixed(1)}%;animation-delay:-${(y * 1.2).toFixed(2)}s;animation-duration:${(0.7 + k * 0.5).toFixed(2)}s"></i>`).join('');
  const cloud = (cls) => `<svg class="cloud ${cls}" viewBox="0 0 120 50" aria-hidden="true"><path d="M18 44a14 14 0 010-28 20 20 0 0138-8 16 16 0 0130 6 13 13 0 0122 22 8 8 0 01-6 8z"/></svg>`;
  const sky = (tod) => `
    ${tod === 'night' ? `<div class="moon"></div>${STARS}` : `<div class="sun"></div>`}
    ${tod !== 'night' ? cloud('c1') + cloud('c2') + cloud('c3') : cloud('c2')}
    <div class="jet"><svg viewBox="-14 -11 28 22"><path d="M12,0Q12,-1.6 9,-1.6L3,-1.6L-3,-10L-6,-10L-2,-1.6L-8,-1.6L-11,-5L-13,-5L-11.5,0L-13,5L-11,5L-8,1.6L-2,1.6L-6,10L-3,10L3,1.6L9,1.6Q12,1.6 12,0Z"/></svg></div>`;

  const windows = (x, y, cols, rows, dx = 6, dy = 7) => {
    let s = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ((r * 7 + c * 3 + x) % 5 === 0) continue;
      s += `<rect class="win" x="${x + c * dx}" y="${y + r * dy}" width="2.6" height="3.4" style="animation-delay:${((r * 5 + c * 3 + x) % 9) * 0.7}s"/>`;
    }
    return s;
  };
  const stepHouse = (x, w, h) => {
    const y = 90 - h;
    return `<path d="M${x} 90V${y}h2v-5h3v-5h3v-4h${w - 16}v4h3v5h3v5h2V90Z"/>${windows(x + 4, y + 2, Math.floor((w - 6) / 6), Math.floor((h - 10) / 8), 6, 8)}`;
  };
  const bellHouse = (x, w, h) => {
    const y = 90 - h;
    return `<path d="M${x} 90V${y}q3 0 4-6q2-8 ${w / 2 - 4}-10q${w / 2 - 6} 2 ${w / 2 - 4} 10q1 6 4 6V90Z"/>${windows(x + 4, y + 2, Math.floor((w - 6) / 6), Math.floor((h - 8) / 8), 6, 8)}`;
  };
  const SKYLINE = {
    london: () => `
      <path d="M0 90V74h12v-6h10v10h8v-14h14v26Z M118 90V70h10v-8h12v10h8v-6h10v24Z M300 90V66h14v-10h10v8h12v-4h10v30Z M346 90V72h14v18Z"/>
      <path d="M52 90V28h-3l11-26 11 26h-3v62Z"/><circle class="win lit" cx="60" cy="36" r="4.2"/>
      <path d="M71 90V56h4v-7h4v7h8v-9h4v9h12v-6h4v6h9v34Z"/>${windows(74, 60, 6, 3)}
      <g class="eye-wrap"><path d="M236 90L250 50L264 90" fill="none" stroke-width="3"/>
        <g class="eye"><circle cx="250" cy="50" r="32" fill="none" stroke-width="2.2"/>
        ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="250" y1="50" x2="${(250 + Math.cos(a) * 32).toFixed(1)}" y2="${(50 + Math.sin(a) * 32).toFixed(1)}" stroke-width=".8"/><circle cx="${(250 + Math.cos(a) * 32).toFixed(1)}" cy="${(50 + Math.sin(a) * 32).toFixed(1)}" r="2.6"/>`; }).join('')}
        </g></g>
      <rect x="160" y="74" width="40" height="11" rx="3" class="bus"/><rect x="160" y="68" width="40" height="7" rx="2" class="bus"/>`,
    amsterdam: () => `
      ${stepHouse(4, 26, 52)}${bellHouse(32, 24, 58)}${stepHouse(58, 24, 46)}${bellHouse(84, 26, 54)}${stepHouse(112, 22, 60)}${bellHouse(136, 24, 48)}
      ${stepHouse(162, 26, 56)}${bellHouse(190, 22, 50)}
      <path d="M288 90L293 46h14l5 44Z"/><path d="M290 46l10-9 10 9Z"/>
      <g class="mill"><rect x="298" y="6" width="4" height="34" rx="1"/><rect x="298" y="40" width="4" height="34" rx="1" transform="rotate(90 300 40)"/>
        <rect x="298" y="40" width="4" height="34" rx="1"/><rect x="298" y="6" width="4" height="34" rx="1" transform="rotate(90 300 40)"/></g>
      <g class="tulips">${[222, 232, 242, 252, 262].map((x, i) => `<path class="stem" d="M${x} 90v-10"/><path class="tulip t${i % 3}" d="M${x - 4} 80q0-8 4-9q4 1 4 9q-4 3-8 0Z"/>`).join('')}</g>`,
    paris: () => `
      <path d="M0 90V64l6-6h40l6 6V90Z M54 90V60l6-6h34l6 6V90Z M102 90V66l5-5h30l5 5V90Z M144 90V62l6-6h36l6 6V90Z"/>
      ${windows(6, 66, 7, 3)}${windows(60, 64, 6, 3)}${windows(108, 70, 5, 2)}${windows(150, 66, 6, 3)}
      <path d="M232 90Q252 64 260 34L263 10L265 2L267 10L270 34Q278 64 298 90H286Q280 76 265 76Q250 76 244 90Z"/>
      <rect x="252" y="50" width="26" height="3"/><rect x="257" y="32" width="16" height="2.5"/>
      <g class="sparkles">${[[265, 8], [262, 20], [268, 26], [260, 40], [270, 44], [256, 58], [274, 60], [250, 72], [280, 74], [264, 66], [266, 36]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.4" style="animation-delay:${(i * 0.37) % 1.6}s"/>`).join('')}</g>
      <path d="M310 90V70h20v-4h12v4h18v20Z"/>`,
    interlaken: () => `
      <path class="far" d="M0 90L30 60L50 70L96 34L130 60L160 46L214 10L252 52L282 38L330 66L360 56V90Z"/>
      <path class="snowcap" d="M82 45L96 34L108 44L100 41L94 47Z M200 22L214 10L228 26L218 22L210 28Z M274 44L282 38L292 44L284 42Z"/>
      <path d="M0 90V78q40-8 80 0t80 0t80 0t120 2V90Z"/>
      <g class="glider"><path d="M-12 0Q0 -9 12 0" fill="none" stroke-width="3.2" stroke-linecap="round"/><path d="M-11 0L0 13M11 0L0 13" stroke-width=".6"/><circle cx="0" cy="14" r="2"/></g>
      <path d="M300 90V76l8-8 8 8v14Z M318 90V78l6-6 6 6v12Z"/>${windows(303, 78, 2, 1, 6, 6)}`,
    zurich: () => `
      <path class="far" d="M0 76L40 56L70 66L120 40L160 58L210 36L260 60L300 46L360 64V76Z"/>
      <path d="M0 90V70h24v-6h14v26Z M30 90V60h18v30Z"/>${windows(33, 64, 2, 3)}
      <path d="M96 90V44h10v-4q-5-2-5-8q0-4 5-6q5 2 5 6q0 6-5 8h0V44h12v-4q-5-2-5-8q0-4 5-6q5 2 5 6q0 6-5 8v4h10V90Z"/>${windows(100, 52, 4, 4, 6, 8)}
      <path d="M160 90V44h10v46Z M161 44L165 10L169 44Z"/>${windows(162, 50, 1, 4, 6, 8)}
      <path d="M190 90V66h30v-6h16v30Z"/>
      <g class="boat"><path d="M-14 0h28l-5 6h-18Z"/><path d="M0 -1V-24L12 -3Z"/></g>
      <path class="lake" d="M0 84q20-4 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V90H0Z"/>`,
    transit: () => `<path class="cloudsea" d="M0 90V70q20-14 40-4q16-16 36-4q18-14 38 0q20-14 40 2q22-16 42 0q18-12 38 0q22-14 40 2q20-12 40 0q18-8 46-2V90Z"/>`,
    home: () => `
      <path d="M20 90V30h-3l11-26 11 26h-3v60Z"/><circle class="win lit" cx="28" cy="38" r="3.6"/>
      <path d="M70 90L74 54h10l4 36Z"/><g class="mill" style="transform-origin:79px 52px"><rect x="77" y="26" width="4" height="26" rx="1"/><rect x="77" y="52" width="4" height="26" rx="1"/><rect x="77" y="26" width="4" height="26" rx="1" transform="rotate(90 79 52)"/><rect x="77" y="52" width="4" height="26" rx="1" transform="rotate(90 79 52)"/></g>
      <path d="M140 90Q156 70 162 46L165 20L167 46Q173 70 190 90H180Q174 80 165 80Q156 80 150 90Z"/>
      <g class="sparkles">${[[165, 22], [162, 40], [168, 52], [158, 66], [172, 68]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.3" style="animation-delay:${i * 0.4}s"/>`).join('')}</g>
      <path class="far" d="M200 90L240 50L262 66L300 30L336 62L360 52V90Z"/><path class="snowcap" d="M290 39L300 30L310 39L302 37Z"/>
      <path d="M0 90V84h360v6Z"/>`,
  };
  const SCENE_KEY = { londres: 'london', london: 'london', amsterda: 'amsterdam', amsterdam: 'amsterdam', paris: 'paris', interlaken: 'interlaken', zurique: 'zurich', zurich: 'zurich' };
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // tema Neon Sunset: sol listrado, grade retrô e palmeiras (só aparecem com o tema ligado)
  const palm = (x0, h, flip) => `<g transform="translate(${x0},90) scale(${flip ? -1 : 1},1)">
    <path d="M0,0 C2,-${h * 0.35} 4,-${h * 0.7} 9,-${h}" stroke-width="3.2" fill="none"/>
    <g transform="translate(9,-${h})">${[-150, -115, -70, -30, 10, 40].map((r, i) => `<path d="M0,0 Q${12 + i},-6 ${24 - (i % 2) * 4},2 Q12,-1 0,0" transform="rotate(${r})"/>`).join('')}</g></g>`;
  const NEON = `<div class="nsun"></div><div class="ngrid"></div>
    <svg class="npalms" viewBox="0 0 360 90" preserveAspectRatio="xMidYMax slice">${palm(14, 70, false)}${palm(40, 52, false)}${palm(346, 74, true)}${palm(322, 50, true)}</svg>`;
  const sceneKey = (city) => SCENE_KEY[plain(city)] || 'home';
  function scene(kind) {
    const tod = timeOfDay();
    const weather = kind === 'london' ? `<div class="rain">${DROPS}</div>`
      : (kind === 'interlaken' || kind === 'zurich') && tod !== 'day' ? `<div class="snowfall">${FLAKES}</div>` : '';
    return `<div class="scene sky-${tod} scene-${kind}" aria-hidden="true">${NEON}${sky(tod)}${weather}
      <svg class="skyline" viewBox="0 0 360 90" preserveAspectRatio="xMidYMax meet">${(SKYLINE[kind] || SKYLINE.home)()}</svg></div>`;
  }

  return { play, soundOn, setSound, ready, resume, decode, playBuffer, analyze, session, unmute, release, playMedia, buzz, burst, burstAt, rain, snow, fireworks, paws, dogRun, scene, sceneKey, timeOfDay, calm };
})();
