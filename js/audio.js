 
(function () {
  'use strict';
  const TG = window.TG;
  const A = (TG.A = {
    ctx: null, buffers: {}, ready: false, vol: { bgm: 0.8, sfx: 0.9 }, active: 0, per: {}, curBgm: null, bgmName: null,
  });
  const LIMIT = { sfx_pop: 6, sfx_pick: 4, sfx_wave: 3, sfx_tick: 2, sfx_steam: 2, sfx_bonk: 2, sfx_big: 2, sfx_ui: 3, sfx_bossend: 1 };
  const MAX_VOICES = 22;
  const COMP = { threshold: -14, knee: 10, ratio: 4, attack: 0.004, release: 0.18 };


  A.preload = function () {
    if (!window.TG_AUDIO) return Promise.resolve();
    let off;
    try { off = new OfflineAudioContext(2, 44100, 44100); } catch (e) { return Promise.resolve(); }
    const names = Object.keys(window.TG_AUDIO);
    return Promise.all(names.map((n) => off.decodeAudioData(TG.b64ToBuf(window.TG_AUDIO[n])).then((b) => { A.buffers[n] = b; }).catch(() => {})))
      .then(() => { A.fillTempLoops(); A.ready = true; });
  };




  A.tempUsed = {};
  A.TEMP_LOOPS = {
    bgm_dome_sefo: { bpm: 126, bars: 8, make: domeSefoLoop },
    bgm_camp_gunner: { bpm: 116, bars: 8, make: campGunnerLoop },
    bgm_mirror_moshee: { bpm: 128, bars: 8, make: mirrorMosheeLoop },
    bgm_hall_sseni: { bpm: 124, bars: 8, make: hallSseniLoop },
    bgm_orchard_berri: { bpm: 108, bars: 8, make: orchardBerriLoop },
    bgm_boss_cute: { bpm: 132, bars: 8, make: bossCuteLoop },

    sfx_whistle_gunner: { sfx: true, sec: 1.1, make: whistleDrumSfx },
    sfx_drop_moshee: { sfx: true, sec: 1.3, make: dropMosheeSfx },
    sfx_twinkle_sseni: { sfx: true, sec: 1.1, make: twinkleSseniSfx },
    sfx_maraca_berri: { sfx: true, sec: 1.0, make: maracaBerriSfx },

    uq_sefo: { sfx: true, sec: 0.8, make: uqCallSefo },
    uq_gunner: { sfx: true, sec: 0.8, make: uqCallGunner },
    uq_moshee: { sfx: true, sec: 0.8, make: uqCallMoshee },
    uq_sseni: { sfx: true, sec: 0.8, make: uqCallSseni },
    uq_berri: { sfx: true, sec: 0.8, make: uqCallBerri },
    uq_sefo_kids: { sfx: true, sec: 0.9, make: uqCallSefoKids },
    sfx_kids_stomp: { sfx: true, sec: 0.6, make: kidsStompSfx },

    bgm_dial_poy: { bpm: 120, bars: 8, make: dialPoyLoop },
    bgm_train_loki: { bpm: 132, bars: 8, make: trainLokiLoop },
    bgm_jungle_killaton: { bpm: 122, bars: 8, make: jungleKillatonLoop },
    sfx_dial_poy: { sfx: true, sec: 1.1, make: dialPoySfx },
    sfx_train_loki: { sfx: true, sec: 1.0, make: trainLokiSfx },
    sfx_jungle_killaton: { sfx: true, sec: 1.2, make: jungleKillatonSfx },

    bgm_track_rogun: { bpm: 128, bars: 8, make: trackRogunLoop },
    bgm_stage_anna: { bpm: 118, bars: 8, make: stageAnnaLoop },
    bgm_sunrise_haena: { bpm: 124, bars: 8, make: sunriseHaenaLoop },
    bgm_pool_deta: { bpm: 128, bars: 8, make: poolDetaLoop },
    bgm_skate_woad: { bpm: 126, bars: 8, make: skateWoadLoop },
    sfx_track_rogun: { sfx: true, sec: 1.1, make: trackRogunSfx },
    sfx_stage_anna: { sfx: true, sec: 1.1, make: stageAnnaSfx },
    sfx_sunrise_haena: { sfx: true, sec: 1.2, make: sunriseHaenaSfx },
    sfx_pool_deta: { sfx: true, sec: 1.0, make: poolDetaSfx },
    sfx_skate_woad: { sfx: true, sec: 1.1, make: skateWoadSfx },
  };
  A.fillTempLoops = function () {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC) return;
    let target = 0.16;
    const ref = A.buffers.bgm_battle; if (ref) target = rmsOf(ref.getChannelData(0)) || target;
    const refS = A.buffers.sfx_bonk, peakRef = refS ? peakOf(refS.getChannelData(0)) || 0.7 : 0.7;
    for (const name in A.TEMP_LOOPS) {
      if (A.buffers[name]) continue;
      try {
        const L = A.TEMP_LOOPS[name], sr = 44100, len = L.sfx ? Math.round(L.sec * sr) : Math.round((60 / L.bpm) * 4 * L.bars * sr);
        const off = new AC(2, len, sr), buf = off.createBuffer(2, len, sr);
        const l = buf.getChannelData(0), r = buf.getChannelData(1);
        L.make(l, r, sr, L.bpm || 120, L.bars || 1);
        if (L.sfx) {
          const g = (peakRef * 0.95) / (peakOf(l) || 1), fd = Math.round(0.05 * sr);
          for (let i = 0; i < len; i++) { const f = i > len - fd ? (len - i) / fd : 1; l[i] = Math.tanh(l[i] * g) * f; r[i] = Math.tanh(r[i] * g) * f; }
          A.buffers[name] = buf; A.tempUsed[name] = { sfx: true, sec: +(len / sr).toFixed(2), peak: +peakOf(l).toFixed(2), ref: +peakRef.toFixed(2) };
          continue;
        }

        const g = Math.min(target / (rmsOf(l) || 1), 0.9 / (peakOf(l) || 1));
        for (let i = 0; i < len; i++) { l[i] = Math.tanh(l[i] * g * 1.15); r[i] = Math.tanh(r[i] * g * 1.15); }
        A.buffers[name] = buf; A.tempUsed[name] = { bpm: L.bpm, bars: L.bars, sec: +(len / sr).toFixed(2), rms: +(20 * Math.log10(rmsOf(l))).toFixed(1), ref: +(20 * Math.log10(target)).toFixed(1) };
      } catch (e) {   }
    }
  };
  function rmsOf(d) { let q = 0; for (let i = 0; i < d.length; i++) q += d[i] * d[i]; return Math.sqrt(q / Math.max(1, d.length)); }
  function peakOf(d) { let m = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } return m; }

  function synthKit(l, r, sr, seed0) {
    const N = l.length, NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
    let seed = seed0 || 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const add = (t0, dur, f, amp, shape, pan, dec, slide) => {
      const i0 = Math.max(0, Math.round(t0 * sr)), n = Math.min(Math.round(dur * sr), N), pl = 0.5 - pan * 0.5, pr = 0.5 + pan * 0.5; let hp = 0, ph = 0;
      for (let i = 0; i < n; i++) { const idx = (i0 + i) % N, t = i / sr, env = Math.min(1, t / 0.006) * Math.exp(-t * dec);
        const fq = slide ? f + (slide - f) * (i / n) : f; ph += fq / sr;
        let v; if (shape === 3) { const w = rnd() * 2 - 1; v = w - hp; hp = w * 0.7 + hp * 0.3; } else if (shape === 2) { const s = Math.sin(ph * 6.2832); v = Math.tanh(s * 3) * 0.6; } else if (shape === 1) { const x = ph - Math.floor(ph); v = 1 - 4 * Math.abs(x - 0.5); } else if (shape === 4) { const x = ph - Math.floor(ph); v = (2 * x - 1) * 0.7; } else v = Math.sin(ph * 6.2832);
        v *= env * amp; l[idx] += v * pl; r[idx] += v * pr; }
    };
    const kick = (t, a) => { const i0 = Math.round(t * sr), g = a == null ? 0.9 : a; for (let i = 0; i < sr * 0.22; i++) { const tt = i / sr, v = Math.sin(6.2832 * (46 * tt + 120 / 28 * (1 - Math.exp(-tt * 28)))) * Math.exp(-tt * 11) * g; const idx = (i0 + i) % N; l[idx] += v; r[idx] += v; } };
    const clap = (t, a) => add(t, 0.13, 0, a == null ? 0.32 : a, 3, 0, 26);
    const hat = (t, a) => add(t, 0.05, 0, a, 3, 0.25, 70);
    const snare = (t, a) => { add(t, 0.16, 0, (a == null ? 0.3 : a) * 0.8, 3, 0, 22); add(t, 0.12, 190, (a == null ? 0.3 : a) * 0.5, 0, 0, 30, 150); };
    const drum = (t, a) => { add(t, 0.4, 95, a == null ? 0.7 : a, 0, 0, 7, 70); add(t, 0.08, 0, (a == null ? 0.7 : a) * 0.3, 3, 0, 40); };
    return { N, NOTE, rnd, add, kick, clap, hat, snare, drum };
  }

  function domeSefoLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 7), NOTE = K.NOTE, add = K.add, kick = K.kick, clap = K.clap, hat = K.hat;

    const CH = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74], [60, 64, 67]];
    const BASS = [48, 53, 55, 48, 45, 53, 55, 48];

    const MEL = [
      72, 74, 76, 72, 76, 0, 79, 0,  77, 76, 74, 77, 76, 0, 72, 0,
      79, 79, 81, 79, 77, 76, 74, 0,  72, 74, 76, 74, 72, 0, 0, 0,
      69, 72, 76, 72, 69, 0, 76, 0,  77, 76, 74, 72, 74, 0, 0, 0,
      79, 79, 81, 83, 84, 0, 79, 0,  76, 79, 76, 74, 72, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t); if (q === 1 || q === 3) clap(t);
        hat(t, 0.11); hat(t + beat / 2, 0.17);
        add(t, beat * 0.45, NOTE(BASS[b % 8]), 0.5, 2, 0, 5);
        if (q === 1 || q === 3) add(t + beat * 0.5, beat * 0.3, NOTE(BASS[b % 8] + 7), 0.3, 2, 0, 8);
        ch.forEach((n, k) => add(t + beat / 2, beat * 0.4, NOTE(n), 0.17, 1, (k - 1) * 0.5, 7));
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.55, NOTE(m), 0.34, 1, 0.1, 4.5); add(t, beat * 0.3, NOTE(m + 12), 0.08, 0, -0.1, 9); } }
    }
  }

  function campGunnerLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 11), NOTE = K.NOTE, add = K.add, snare = K.snare, drum = K.drum, hat = K.hat;
    const CH = [[65, 69, 72], [67, 72, 76], [62, 65, 69], [58, 62, 65], [65, 69, 72], [67, 72, 76], [60, 64, 67], [65, 69, 72]];
    const BASS = [41, 43, 38, 46, 41, 43, 36, 41];
    const MEL = [
      65, 0, 65, 67, 69, 0, 69, 0,  72, 0, 69, 0, 67, 65, 67, 0,
      62, 0, 62, 65, 69, 0, 65, 0,  70, 0, 69, 67, 65, 0, 0, 0,
      65, 0, 65, 67, 69, 0, 72, 0,  74, 0, 72, 0, 69, 67, 69, 0,
      72, 72, 74, 76, 77, 0, 76, 0,  74, 72, 69, 67, 65, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        if (q === 0 || q === 2) drum(t, q === 0 ? 0.75 : 0.5);
        snare(t + beat / 2, q === 1 || q === 3 ? 0.34 : 0.2); if (q === 3) { snare(t + beat * 0.75, 0.16); snare(t + beat * 0.875, 0.12); }
        hat(t, 0.09); hat(t + beat / 2, 0.12);
        add(t, beat * 0.5, NOTE(BASS[b % 8]), 0.5, 2, 0, 4);
        if (q === 0 || q === 2) ch.forEach((n, k) => add(t, beat * 0.9, NOTE(n), 0.14, 4, (k - 1) * 0.4, 3));
        if (b % 2 === 1 && q === 3) { add(t, beat * 0.22, NOTE(ch[0] + 12), 0.3, 2, -0.3, 12); add(t + beat / 2, beat * 0.22, NOTE(ch[0] + 12), 0.3, 2, 0.3, 12); }
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.5, NOTE(m), 0.3, 1, 0.1, 5); add(t, beat * 0.3, NOTE(m - 12), 0.1, 0, -0.1, 7); } }
    }
  }

  function mirrorMosheeLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 23), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]];
    const BASS = [45, 41, 48, 43, 45, 41, 48, 43];
    const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t, 0.85); hat(t + beat / 2, 0.16); if (q === 1 || q === 3) clap(t, 0.2);
        for (let s = 0; s < 2; s++) add(t + s * beat / 2 + beat * 0.08, beat * 0.4, NOTE(BASS[b % 8]), 0.46, 4, 0, 6);
        for (let s = 0; s < 4; s++) { const n = ch[ARP[(q * 4 + s) % 8]] + 12; add(t + s * beat / 4, beat * 0.22, NOTE(n), 0.2, 1, Math.sin((q * 4 + s) * 1.3) * 0.5, 14); }
        if (q === 0) ch.forEach((n, k) => add(t, beat * 3.9, NOTE(n), 0.07, 0, (k - 1) * 0.6, 0.6));
      }
      if (b % 4 === 3) for (let e = 0; e < 4; e++) add(t0 + beat * 2 + e * beat / 2, beat * 0.4, NOTE(ch[e % 3] + 24), 0.14, 0, 0, 8);
    }
  }

  function whistleDrumSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 5), add = K.add, drum = K.drum;
    add(0.02, 0.36, 2240, 0.5, 0, 0, 2.5); add(0.02, 0.36, 2300, 0.35, 0, 0, 2.5); add(0.02, 0.36, 3350, 0.12, 0, 0, 3);
    for (let i = 0; i < 6; i++) add(0.02 + i * 0.06, 0.05, 2240, 0.12, 0, 0, 30);
    drum(0.55, 0.9); add(0.55, 0.3, 60, 0.5, 0, 0, 8, 40);
  }

  function dropMosheeSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 9), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat;
    for (let i = 0; i < 8; i++) add(i * 0.055, 0.08, NOTE(72 + i * 2), 0.22, 1, (i % 2 ? 0.4 : -0.4), 20);
    kick(0.45, 1.0); add(0.45, 0.35, 55, 0.6, 0, 0, 7, 38);
    [57, 60, 64].forEach((n, k) => add(0.46, 0.3, NOTE(n + 12), 0.2, 4, (k - 1) * 0.5, 6));
    [60, 64, 67].forEach((n, k) => add(0.78, 0.4, NOTE(n + 12), 0.2, 4, (k - 1) * 0.5, 5));
    hat(0.6, 0.15); hat(0.78, 0.15); hat(0.95, 0.12);
  }


  function hallSseniLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 31), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[62, 66, 69], [67, 71, 74], [59, 62, 66], [57, 61, 64], [62, 66, 69], [67, 71, 74], [57, 61, 64], [62, 66, 69]];
    const BASS = [38, 43, 35, 33, 38, 43, 33, 38];
    const MEL = [
      74, 0, 78, 0, 81, 78, 74, 0,  79, 0, 78, 76, 74, 0, 0, 0,
      71, 0, 74, 0, 78, 74, 71, 0,  73, 0, 76, 73, 69, 0, 0, 0,
      74, 74, 78, 0, 81, 0, 86, 0,  83, 81, 79, 78, 76, 0, 0, 0,
      73, 0, 76, 0, 81, 0, 85, 0,  86, 0, 83, 0, 86, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t, 0.75); if (q === 1 || q === 3) clap(t, 0.26);
        hat(t + beat / 2, 0.14); hat(t + beat * 0.75, 0.07);
        add(t, beat * 0.4, NOTE(BASS[b % 8]), 0.48, 2, 0, 6); add(t + beat / 2, beat * 0.3, NOTE(BASS[b % 8] + 12), 0.26, 2, 0, 9);
        for (let s2 = 0; s2 < 4; s2++) { const n = ch[(q + s2) % 3] + 24; add(t + s2 * beat / 4, beat * 0.3, NOTE(n), 0.13, 0, Math.sin((q * 4 + s2) * 1.7) * 0.6, 12); add(t + s2 * beat / 4, beat * 0.15, NOTE(n + 12), 0.04, 0, 0, 20); }
        if (q === 0 || q === 2) ch.forEach((n, k) => add(t, beat * 0.9, NOTE(n), 0.12, 1, (k - 1) * 0.45, 4));
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.5, NOTE(m), 0.3, 1, 0.1, 5); add(t, beat * 0.3, NOTE(m + 12), 0.07, 0, -0.1, 10); } }
    }
  }

  function orchardBerriLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 41), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat;
    const CH = [[67, 71, 74], [72, 76, 79], [64, 67, 71], [62, 66, 69], [67, 71, 74], [72, 76, 79], [62, 66, 69], [67, 71, 74]];
    const BASS = [43, 48, 40, 38, 43, 48, 38, 43];
    const MEL = [
      79, 0, 78, 79, 83, 0, 0, 0,  81, 0, 79, 81, 84, 0, 0, 0,
      83, 0, 81, 79, 76, 0, 79, 0,  78, 0, 81, 0, 79, 0, 0, 0,
      79, 79, 0, 78, 79, 0, 83, 0,  84, 0, 83, 81, 79, 0, 0, 0,
      76, 0, 79, 0, 81, 0, 83, 0,  86, 0, 83, 0, 79, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        if (q === 0 || q === 2) kick(t, 0.6); else add(t, 0.07, 0, 0.14, 3, 0.2, 60);
        hat(t + beat / 2, 0.09); add(t + beat * 0.75, 0.05, 0, 0.06, 3, -0.2, 70);
        add(t, beat * 0.5, NOTE(BASS[b % 8]), 0.42, 1, 0, 4);
        ch.forEach((n, k) => add(t + beat / 2, beat * 0.35, NOTE(n + 12), 0.14, 1, (k - 1) * 0.5, 9));
        if (q === 0) ch.forEach((n, k) => add(t, beat * 3.5, NOTE(n), 0.05, 0, (k - 1) * 0.6, 0.8));
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.45, NOTE(m), 0.28, 0, 0.1, 7); add(t, beat * 0.25, NOTE(m + 24), 0.06, 0, -0.1, 14); add(t, beat * 0.1, NOTE(m + 36), 0.03, 0, 0, 30); } }
    }
  }

  function bossCuteLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 53), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[60, 64, 67], [67, 71, 74], [57, 60, 64], [65, 69, 72], [60, 64, 67], [67, 71, 74], [65, 69, 72], [67, 71, 74]];
    const BASS = [48, 43, 45, 41, 48, 43, 41, 43];
    const MEL = [
      84, 0, 84, 86, 88, 0, 86, 84,  83, 0, 83, 84, 86, 0, 0, 0,
      81, 0, 84, 0, 88, 0, 84, 0,  86, 0, 84, 83, 81, 0, 0, 0,
      84, 0, 84, 86, 88, 0, 91, 0,  89, 88, 86, 84, 83, 0, 0, 0,
      81, 0, 84, 0, 89, 0, 88, 0,  86, 0, 84, 0, 86, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t, 0.85); if (q === 1 || q === 3) clap(t, 0.3);
        hat(t + beat / 2, 0.15); hat(t + beat * 0.25, 0.07); hat(t + beat * 0.75, 0.09);
        add(t, beat * 0.3, NOTE(BASS[b % 8]), 0.5, 2, 0, 8); add(t + beat / 2, beat * 0.3, NOTE(BASS[b % 8]), 0.4, 2, 0, 8);
        ch.forEach((n, k) => add(t + beat / 2, beat * 0.3, NOTE(n + 12), 0.15, 1, (k - 1) * 0.5, 9));
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.45, NOTE(m), 0.26, 1, 0.1, 6); add(t, beat * 0.25, NOTE(m - 12), 0.1, 0, -0.1, 7); } }
    }
  }

  function twinkleSseniSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 13), NOTE = K.NOTE, add = K.add;
    [74, 78, 81, 86].forEach((n, i) => { add(0.02 + i * 0.11, 0.5, NOTE(n), 0.42, 0, (i - 1.5) * 0.3, 6); add(0.02 + i * 0.11, 0.25, NOTE(n + 12), 0.12, 0, 0, 12); });
    for (let i = 0; i < 10; i++) add(0.46 + i * 0.045, 0.12, NOTE(86 + (i % 3) * 3), 0.1, 0, (i % 2 ? 0.5 : -0.5), 18);
    add(0.5, 0.45, NOTE(90), 0.18, 0, 0, 5, NOTE(98));
  }

  function dialPoyLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 51), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat;
    const CH = [[63, 67, 70, 74], [60, 63, 67, 70], [68, 72, 75, 79], [70, 74, 77, 80], [63, 67, 70, 74], [65, 68, 72, 75], [68, 72, 75, 79], [70, 74, 77, 80]];
    const BASS = [39, 36, 44, 46, 39, 41, 44, 46];
    const MEL = [75, 0, 0, 77, 79, 0, 82, 0,  80, 0, 79, 0, 77, 0, 0, 0,  75, 0, 77, 0, 79, 0, 0, 75,  77, 0, 74, 0, 70, 0, 0, 0];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length], open = 0.3 + 0.7 * (b / Math.max(1, bars - 1));
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t, 0.55); hat(t + beat / 2, 0.11); if (q % 2) add(t, 0.03, 1800, 0.12, 0, 0.3, 90);
        add(t, beat * 0.8, NOTE(BASS[b % 8]), 0.4, 0, 0, 3.5);
        if (q === 0 || q === 2) ch.forEach((n, k) => { add(t + 0.01 * k, beat * 1.6, NOTE(n), 0.1, 0, (k - 1.5) * 0.3, 1.8); add(t + 0.01 * k, beat * 0.6, NOTE(n + 12), 0.035 * open, 1, (k - 1.5) * 0.3, 5); });
      }
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.7, NOTE(m), 0.2, 0, 0.15, 3.2); add(t, beat * 0.3, NOTE(m + 12), 0.05 * open, 0, -0.15, 8); } }
    }
  }

  function trainLokiLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 61), NOTE = K.NOTE, add = K.add, kick = K.kick, clap = K.clap;
    const CH = [[67, 70, 74], [63, 67, 70], [65, 69, 72], [62, 66, 69], [67, 70, 74], [63, 67, 70], [60, 63, 67], [62, 66, 69]];
    const BASS = [43, 39, 41, 38, 43, 39, 36, 38];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        kick(t, q % 2 ? 0.5 : 0.8); if (q % 2) clap(t, 0.28);
        for (let s2 = 0; s2 < 4; s2++) add(t + s2 * beat / 4, 0.05, 0, s2 % 2 ? 0.07 : 0.15, 3, s2 % 2 ? 0.3 : -0.3, s2 % 2 ? 80 : 45);
        add(t, beat * 0.35, NOTE(BASS[b % 8]), 0.45, 2, 0, 7); add(t + beat * 0.5, beat * 0.25, NOTE(BASS[b % 8] + 12), 0.22, 2, 0, 10);
      }
      const st = b % 2 ? [[0, 0.25], [0.75, 0.25], [1.5, 0.5]] : [[2, 0.25], [2.5, 0.25], [3, 0.6]];
      st.forEach(([o, d]) => ch.forEach((n, k) => add(t0 + o * beat, beat * d, NOTE(n + 12), 0.1, 2, (k - 1) * 0.4, 6)));
      if (b % 4 === 3) { add(t0 + 3.5 * beat, beat * 0.4, NOTE(79), 0.16, 4, 0, 5); add(t0 + 3.75 * beat, beat * 0.4, NOTE(83), 0.16, 4, 0, 5); }
    }
  }

  function jungleKillatonLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 71), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat;
    const CH = [[65, 69, 72], [70, 74, 77], [62, 65, 69], [72, 76, 79], [65, 69, 72], [70, 74, 77], [72, 76, 79], [65, 69, 72]];
    const BASS = [41, 46, 38, 48, 41, 46, 48, 41];
    const MEL = [77, 0, 81, 0, 84, 81, 0, 77,  79, 0, 77, 0, 74, 0, 0, 0,  72, 0, 77, 0, 81, 0, 79, 77,  76, 0, 79, 0, 77, 0, 0, 0];
    const BONGO = [[0.5, 340], [0.75, 340], [1.5, 260], [2.5, 340], [2.75, 260], [3.25, 340], [3.5, 260]];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % CH.length];
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, 0.7); hat(t + beat / 2, 0.1); add(t + beat * 0.25, 0.05, 0, 0.06, 3, -0.3, 70); add(t + beat * 0.75, 0.05, 0, 0.06, 3, 0.3, 70); add(t, beat * 0.6, NOTE(BASS[b % 8]), 0.42, 0, 0, 4); add(t + beat * 0.5, beat * 0.3, NOTE(BASS[b % 8] + 12), 0.18, 1, 0, 8); }
      BONGO.forEach(([o, f], i) => add(t0 + o * beat, 0.16, f, 0.32, 0, i % 2 ? 0.35 : -0.35, 22, f * 0.8));
      if (b >= 4) ch.forEach((n, k) => add(t0, beat * 3.8, NOTE(n), 0.07, 1, (k - 1) * 0.6, 0.7));
      for (let e = 0; e < 8; e++) { const m = MEL[(b * 8 + e) % MEL.length]; if (m) { const t = t0 + e * beat / 2; add(t, beat * 0.4, NOTE(m), 0.26, 0, 0.1, 8); add(t, beat * 0.2, NOTE(m + 24), 0.05, 0, -0.1, 16); } }
    }
  }
  function dialPoySfx(l, r, sr) {
    const K = synthKit(l, r, sr, 53), NOTE = K.NOTE, add = K.add;
    [0.02, 0.14, 0.26].forEach((t, i) => { add(t, 0.03, 2200 - i * 200, 0.5, 0, (i - 1) * 0.4, 90); add(t, 0.02, 0, 0.2, 3, 0, 120); });
    add(0.36, 0.5, NOTE(63), 0.3, 1, 0, 3, NOTE(87));
    [75, 79, 82, 86].forEach((n, k) => add(0.7, 0.4, NOTE(n), 0.22, 0, (k - 1.5) * 0.3, 4));
  }
  function trainLokiSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 63), NOTE = K.NOTE, add = K.add;
    [[0.02, 0.3], [0.36, 0.34]].forEach(([t, d]) => { [67, 71].forEach((n, k) => add(t, d, NOTE(n), 0.3, 2, (k - 0.5) * 0.4, 3)); });
    [0.76, 0.88].forEach((t) => add(t, 0.12, 0, 0.5, 3, 0, 26));
  }
  function jungleKillatonSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 73), NOTE = K.NOTE, add = K.add, drum = K.drum;
    [[0.02, 0.8], [0.3, 0.45], [0.42, 0.45], [0.6, 0.85]].forEach(([t, a]) => drum(t, a));
    [77, 81, 84, 89].forEach((n, k) => add(0.62, 0.5, NOTE(n), 0.2, 2, (k - 1.5) * 0.3, 4));
  }

  function trackRogunLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 81), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[70, 74, 77], [75, 79, 82], [67, 70, 74], [72, 75, 79]];
    const BASS = [[46, 0], [46, 0.75], [58, 1.5], [46, 2.5], [53, 3.0], [55, 3.5]];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % 4], sh = [0, 5, -3, 2][b % 4];
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, 0.75); if (q % 2) clap(t, 0.28); add(t + beat / 2, 0.03, 2600, 0.12, 0, 0.3, 120); add(t, 0.02, 3400, 0.08, 0, -0.3, 160); }
      BASS.forEach(([n, o]) => add(t0 + o * beat, beat * 0.4, NOTE(n + sh), 0.42, 2, 0, 9));
      [0.5, 1.5, 2.5, 3.25].forEach((o) => add(t0 + o * beat, 0.08, 800, 0.16, 2, 0.4, 30, 780));
      [0.5, 2.5].forEach((o) => ch.forEach((n, k) => add(t0 + o * beat, beat * 0.3, NOTE(n), 0.1, 4, (k - 1) * 0.5, 10)));
      if (b % 4 === 3) [0, 0.5, 1, 1.5].forEach((o, i) => add(t0 + (2 + o) * beat, i < 3 ? 0.08 : 0.3, NOTE(i < 3 ? 82 : 89), 0.16, 0, 0, i < 3 ? 30 : 5));
    }
  }
  function stageAnnaLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 83), NOTE = K.NOTE, add = K.add, kick = K.kick, clap = K.clap;
    const CH = [[62, 65, 69], [70, 74, 77], [67, 70, 74], [69, 73, 76]];
    const ARP = [0, 1, 2, 1, 2, 1, 0, 2];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % 4];
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, 0.72); if (q % 2) clap(t, 0.3); for (let e = 0; e < 4; e++) add(t + e * beat / 4, 0.06, 0, e % 2 ? 0.05 : 0.09, 3, (e % 2 ? 0.4 : -0.4), 55); }
      add(t0, beat * 1.8, NOTE(ch[0] - 24), 0.45, 0, 0, 2.2); add(t0 + beat * 2, beat * 1.8, NOTE(ch[0] - 24), 0.42, 0, 0, 2.2);
      for (let e = 0; e < 8; e++) add(t0 + e * beat / 2, beat * 0.35, NOTE(ch[ARP[e]] + 12), 0.14, 1, (e % 2 ? 0.3 : -0.3), 12);
      if (b >= 4) ch.forEach((n, k) => add(t0, beat * 3.8, NOTE(n), 0.06, 1, (k - 1) * 0.6, 0.7));
    }
  }
  function sunriseHaenaLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 85), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[69, 73, 76], [66, 69, 73], [74, 78, 81], [76, 80, 83]];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % 4];
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, 0.7); hat(t + beat / 2, 0.11); if (q % 2) clap(t, 0.22); add(t, beat * 0.9, NOTE(ch[0] - 24), 0.36, 0, 0, 3); }
      ch.forEach((n, k) => add(t0, beat * 3.9, NOTE(n), 0.07, 1, (k - 1) * 0.6, 0.5));
      for (let e = 0; e < 16; e++) add(t0 + e * beat / 4, beat * 0.2, NOTE(ch[e % 3] + 12 + (e % 8 > 5 ? 12 : 0)), 0.09, 0, (e % 2 ? 0.35 : -0.35), 14);
      if (b % 2 === 0) add(t0, 1.2, NOTE(ch[2] + 24), 0.12, 0, 0, 2.5);
    }
  }
  function poolDetaLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 87), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[64, 68, 71], [71, 75, 78], [73, 76, 80], [69, 73, 76]];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % 4], drop = b >= 4;
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, drop ? 0.82 : 0.6); hat(t + beat / 2, 0.12); if (q % 2) clap(t, 0.3); add(t + beat / 2, beat * 0.4, NOTE(ch[0] - 24), drop ? 0.48 : 0.3, 2, 0, 7, NOTE(ch[0] - 26)); }
      for (let e = 0; e < 8; e++) if ((e * 3 + b) % 5 < 2) add(t0 + e * beat / 2, 0.1, NOTE(ch[e % 3] + 24), 0.14, 0, (e % 2 ? 0.4 : -0.4), 30, NOTE(ch[e % 3] + 19));
      if (drop) [0, 1.5, 3].forEach((o) => ch.forEach((n, k) => add(t0 + o * beat, beat * 0.35, NOTE(n + 12), 0.08, 4, (k - 1) * 0.5, 9)));
    }
  }
  function skateWoadLoop(l, r, sr, bpm, bars) {
    const beat = 60 / bpm, K = synthKit(l, r, sr, 89), NOTE = K.NOTE, add = K.add, kick = K.kick, hat = K.hat, clap = K.clap;
    const CH = [[66, 69, 73], [62, 66, 69], [69, 73, 76], [64, 68, 71]];
    const LEAD = [78, 0, 81, 0, 85, 0, 81, 78];
    for (let b = 0; b < bars; b++) {
      const t0 = b * 4 * beat, ch = CH[b % 4];
      for (let q = 0; q < 4; q++) { const t = t0 + q * beat; kick(t, q === 0 || q === 2 ? 0.78 : 0.4); hat(t + beat / 2, 0.1); if (q === 1 || q === 3) clap(t, 0.32); }
      for (let e = 0; e < 8; e++) { const w = 1 + 0.5 * Math.sin(e * 1.57); ch.forEach((n, k) => add(t0 + e * beat / 2, beat * 0.45, NOTE(n), 0.045 * w, 4, (k - 1) * 0.5, 6)); }
      add(t0, beat * 4, NOTE(ch[0] - 24), 0.3, 0, 0, 0.8); add(t0, beat * 4, 0, 0.025, 3, 0, 0.3);
      for (let e = 0; e < 8; e++) { const m = LEAD[(b * 8 + e) % LEAD.length]; if (m && b % 2) { const t = t0 + e * beat / 2; add(t, beat * 0.4, NOTE(m), 0.15, 1, 0, 8); add(t + beat * 0.75, beat * 0.4, NOTE(m), 0.07, 1, 0.4, 8); add(t + beat * 1.5, beat * 0.4, NOTE(m), 0.035, 1, -0.4, 8); } }
    }
  }
  function trackRogunSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 91), NOTE = K.NOTE, add = K.add;
    [0.02, 0.16, 0.3, 0.44].forEach((t, i) => add(t, 0.03, 3000, 0.45, 0, (i % 2 ? 0.3 : -0.3), 110));
    add(0.6, 0.5, NOTE(89), 0.4, 0, 0, 3); add(0.6, 0.5, NOTE(101), 0.12, 0, 0, 4);
  }
  function stageAnnaSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 93), NOTE = K.NOTE, add = K.add;
    [0.02, 0.08, 0.14].forEach((t) => add(t, 0.12, 0, 0.35, 3, 0, 30));
    [62, 65, 69, 74, 77, 81].forEach((n, k) => add(0.28 + k * 0.08, 0.4, NOTE(n), 0.22, 1, (k - 2.5) * 0.15, 5));
  }
  function sunriseHaenaSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 95), NOTE = K.NOTE, add = K.add;
    [[0.02, 81], [0.22, 85], [0.42, 88]].forEach(([t, n]) => { add(t, 0.6, NOTE(n), 0.3, 0, 0, 3); add(t, 0.4, NOTE(n + 12), 0.08, 0, 0, 5); });
    [69, 73, 76, 81].forEach((n, k) => add(0.66, 0.5, NOTE(n), 0.18, 1, (k - 1.5) * 0.3, 4));
  }
  function poolDetaSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 97), NOTE = K.NOTE, add = K.add;
    add(0.02, 0.45, 0, 0.6, 3, 0, 7);
    [0.5, 0.72].forEach((t) => [64, 68, 71, 76].forEach((n, k) => add(t, 0.18, NOTE(n), 0.16, 4, (k - 1.5) * 0.3, 12)));
  }
  function skateWoadSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 99), NOTE = K.NOTE, add = K.add;
    add(0.02, 0.1, 0, 0.6, 3, 0, 40); add(0.02, 0.12, 160, 0.5, 0, 0, 30, 90);
    [0.2, 0.42, 0.64].forEach((t, i) => add(t, 0.2, NOTE(78), 0.3 * Math.pow(0.55, i), 1, (i % 2 ? 0.5 : -0.5), 10));
    [66, 69, 73, 78].forEach((n, k) => add(0.7, 0.4, NOTE(n), 0.18, 1, (k - 1.5) * 0.3, 4));
  }

  function maracaBerriSfx(l, r, sr) {
    const K = synthKit(l, r, sr, 17), add = K.add;
    [0.02, 0.15, 0.36, 0.49].forEach((t, i) => { add(t, 0.09, 0, i % 2 ? 0.4 : 0.55, 3, i < 2 ? -0.3 : 0.3, 38); add(t + 0.01, 0.05, 0, 0.2, 3, 0, 60); });
    add(0.78, 0.12, 980, 0.6, 0, 0, 34, 620); add(0.78, 0.06, 0, 0.25, 3, 0, 70);
  }


  function uqCallSefo(l, r, sr) { const K = synthKit(l, r, sr, 21), NOTE = K.NOTE, add = K.add, drum = K.drum;
    add(0.0, 0.22, NOTE(72), 0.5, 1, -0.2, 9); add(0.0, 0.22, NOTE(72) * 2.003, 0.1, 2, 0, 12); add(0.2, 0.3, NOTE(79), 0.55, 1, 0.2, 7); add(0.2, 0.3, NOTE(79) * 2.003, 0.1, 2, 0, 10); drum(0.42, 0.8); }
  function uqCallGunner(l, r, sr) { const K = synthKit(l, r, sr, 22), NOTE = K.NOTE, add = K.add;
    [0.0, 0.16].forEach((t) => { add(t, 0.11, 2240, 0.45, 0, 0, 14); add(t, 0.11, 2300, 0.3, 0, 0, 14); for (let i = 0; i < 3; i++) add(t + i * 0.035, 0.03, 2240, 0.1, 0, 0, 40); });
    add(0.36, 0.35, NOTE(67), 0.45, 0, -0.1, 7); add(0.36, 0.08, NOTE(67) * 4, 0.12, 0, 0, 30); }
  function uqCallMoshee(l, r, sr) { const K = synthKit(l, r, sr, 23), NOTE = K.NOTE, add = K.add, kick = K.kick;
    for (let i = 0; i < 6; i++) add(i * 0.06, 0.1, NOTE(69 + i * 3), 0.25, 2, (i % 2 ? 0.4 : -0.4), 16); kick(0.4, 0.7); add(0.42, 0.3, NOTE(81), 0.3, 2, 0, 8); add(0.42, 0.3, NOTE(88), 0.2, 2, 0, 8); }
  function uqCallSseni(l, r, sr) { const K = synthKit(l, r, sr, 24), NOTE = K.NOTE, add = K.add;
    [74, 78, 81].forEach((n, i) => { add(i * 0.14, 0.4, NOTE(n), 0.4, 0, (i - 1) * 0.35, 6); add(i * 0.14, 0.12, NOTE(n) * 4, 0.1, 0, 0, 24); }); for (let i = 0; i < 5; i++) add(0.45 + i * 0.05, 0.06, NOTE(93 + i * 2), 0.12, 0, (i % 2 ? 0.5 : -0.5), 30); }
  function uqCallSefoKids(l, r, sr) { const K = synthKit(l, r, sr, 26), NOTE = K.NOTE, add = K.add;
    add(0.0, 0.1, 2240, 0.4, 0, 0, 16); add(0.0, 0.1, 2300, 0.25, 0, 0, 16); for (let i = 0; i < 3; i++) add(i * 0.03, 0.03, 2240, 0.08, 0, 0, 40);
    [0.16, 0.28].forEach((t, i) => { add(t, 0.07, 0, 0.42, 3, i ? 0.35 : -0.35, 45); add(t + 0.01, 0.04, 0, 0.2, 3, 0, 70); });
    [72, 76, 79].forEach((n, i) => { add(0.4 + i * 0.12, 0.3, NOTE(n), 0.45, 1, (i - 1) * 0.3, 8); add(0.4 + i * 0.12, 0.3, NOTE(n) * 2.003, 0.1, 2, 0, 12); }); }
  function kidsStompSfx(l, r, sr) { const K = synthKit(l, r, sr, 27), NOTE = K.NOTE, add = K.add, drum = K.drum;
    drum(0.0, 1.0); add(0.0, 0.25, NOTE(36), 0.5, 1, 0, 10); add(0.02, 0.07, 0, 0.45, 3, 0, 45); add(0.03, 0.04, 0, 0.2, 3, 0.2, 70);
    for (let i = 0; i < 4; i++) add(0.18 + i * 0.05, 0.08, NOTE(91 + i * 2), 0.14, 0, (i % 2 ? 0.5 : -0.5), 28); }
  function uqCallBerri(l, r, sr) { const K = synthKit(l, r, sr, 25), NOTE = K.NOTE, add = K.add;
    add(0.0, 0.3, NOTE(72), 0.5, 0, -0.2, 8); add(0.0, 0.07, NOTE(72) * 4, 0.15, 0, 0, 30); add(0.18, 0.35, NOTE(76), 0.5, 0, 0.2, 7); add(0.18, 0.07, NOTE(76) * 4, 0.15, 0, 0, 30);
    [0.42, 0.52].forEach((t, i) => { add(t, 0.08, 0, 0.4, 3, i ? 0.3 : -0.3, 40); add(t + 0.01, 0.05, 0, 0.18, 3, 0, 60); }); }

  function makeComp(ctx) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = COMP.threshold; comp.knee.value = COMP.knee; comp.ratio.value = COMP.ratio; comp.attack.value = COMP.attack; comp.release.value = COMP.release;
    return comp;
  }

  A.makeComp = makeComp;


  A.unlock = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended' && !A.paused) A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.master = ctx.createGain(); A.master.gain.value = TG.Q.mute ? 0 : 1;
    const comp = makeComp(ctx);
    A.master.connect(comp); comp.connect(ctx.destination);
    A.bgmBus = ctx.createGain(); A.bgmBus.gain.value = 0.5 * A.vol.bgm;
    A.duckG = ctx.createGain(); A.duckG.gain.value = 1;

    A.vduckM = ctx.createGain(); A.vduckS = ctx.createGain();
    A.bgmBus.connect(A.duckG); A.duckG.connect(A.vduckM); A.vduckM.connect(A.master);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = A.vol.sfx;
    A.sfxBus.connect(A.vduckS); A.vduckS.connect(A.master);
    A.voiceBus = ctx.createGain(); A.voiceBus.gain.value = A.vol.sfx * A.VOICE_GAIN; A.voiceBus.connect(A.master);
    if (A.pendingBgm) { const p = A.pendingBgm; A.pendingBgm = null; A.bgm(p.name, p.fade, p.loop); }
  };

  A.setVol = function (bgm, sfx) {
    A.vol.bgm = bgm; A.vol.sfx = sfx;
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    A.bgmBus.gain.setTargetAtTime(0.5 * bgm, t, 0.05);
    A.sfxBus.gain.setTargetAtTime(sfx, t, 0.05);
    if (A.voiceBus) A.voiceBus.gain.setTargetAtTime(sfx * A.VOICE_GAIN, t, 0.05);
  };
  A.VOICE_GAIN = 0.32;

  A.vduck = function (dur, m, k) {
    if (!ok() || !A.vduckM) return;
    const t = A.ctx.currentTime;
    [[A.vduckM.gain, m == null ? 0.5 : m], [A.vduckS.gain, k == null ? 0.7 : k]].forEach(([g, v]) => {
      try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(v, t, 0.03); g.setTargetAtTime(1, t + Math.max(0.05, dur), 0.08); } catch (e) { g.value = 1; }
    });
  };
  A.vduckLevel = () => (A.vduckM ? [A.vduckM.gain.value, A.vduckS.gain.value] : [1, 1]);

  function ok() { return A.ctx && A.ctx.state !== 'closed'; }

  A.play = function (name, o) {
    if (!ok()) return;
    const buf = A.buffers[name]; if (!buf) return;
    o = o || {};
    const lim = LIMIT[name] || 3;
    if ((A.per[name] || 0) >= lim || A.active >= MAX_VOICES) return;
    const ctx = A.ctx, src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = o.rate || 1;
    const g = ctx.createGain(); g.gain.value = o.gain != null ? o.gain : 1;
    src.connect(g);
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = TG.clamp(o.pan, -1, 1); g.connect(p); p.connect(A.sfxBus); }
    else g.connect(A.sfxBus);
    A.per[name] = (A.per[name] || 0) + 1; A.active++;
    src.onended = () => { A.per[name]--; A.active--; };
    src.start(ctx.currentTime + (o.delay || 0));
  };


  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(ctx, out, t, type, f0, f1, glide, a, peak, d) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
    const g = ctx.createGain(); env(g, t, a, peak, d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.03);
    return o;
  }
  const noiseMap = new WeakMap();
  function noise(ctx) {
    let b = noiseMap.get(ctx);
    if (b) return b;
    const n = Math.floor(ctx.sampleRate * 0.25); b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    let s = 987654321;
    for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648 - 1); }
    noiseMap.set(ctx, b);
    return b;
  }

  function click(ctx, out, t, f, peak, d) {
    const src = ctx.createBufferSource(); src.buffer = noise(ctx);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 7;
    const g = ctx.createGain(); env(g, t, 0.001, peak, d || 0.04);
    src.connect(bp); bp.connect(g); g.connect(out); src.start(t); src.stop(t + (d || 0.04) + 0.03);
    tone(ctx, out, t, 'sine', f * 0.56, 0, 0, 0.001, peak * 0.35, (d || 0.04) * 2.5);
  }

  function mallet(ctx, out, t, f, peak, d) {
    tone(ctx, out, t, 'sine', f, 0, 0, 0.003, peak, d || 0.32);
    tone(ctx, out, t, 'sine', f * 4, 0, 0, 0.002, peak * 0.3, (d || 0.32) * 0.22);
    tone(ctx, out, t, 'triangle', f * 2, 0, 0, 0.002, peak * 0.18, (d || 0.32) * 0.5);
  }

  function bright(ctx, out, t, f, peak, d) {
    tone(ctx, out, t, 'triangle', f, 0, 0, 0.006, peak, d);
    tone(ctx, out, t, 'square', f * 2.003, 0, 0, 0.006, peak * 0.16, d * 0.7);
  }

  const SYN = (A.SYN = {});

  SYN.wave = function (ctx, out, t, o) {
    const level = o.level || 0;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    const f0 = 180 + level * 40, f1 = 520 + level * 160;
    osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + 0.09); osc.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + 0.2);
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(f0 * 0.5, t); o2.frequency.exponentialRampToValueAtTime(f1 * 0.5, t + 0.1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(3200 + level * 900, t + 0.07); lp.frequency.exponentialRampToValueAtTime(600, t + 0.22);
    const g = ctx.createGain(); env(g, t, 0.008, 0.11 + level * 0.04, 0.2 + level * 0.06);
    osc.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
    osc.start(t); o2.start(t); osc.stop(t + 0.35 + level * 0.1); o2.stop(t + 0.35 + level * 0.1);
    return 0.4;
  };

  SYN.charge = function (ctx, out, t, o) {
    const base = [0, 196, 262, 349][o.level || 1] || 196;
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.setValueAtTime(base * 0.8, t); osc.frequency.exponentialRampToValueAtTime(base, t + 0.12);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = base * 2.005;
    const trem = ctx.createOscillator(); trem.frequency.value = 9; const tg = ctx.createGain(); tg.gain.value = 0.35;
    const g = ctx.createGain(); env(g, t, 0.03, 0.16, 0.42);
    const am = ctx.createGain(); am.gain.value = 0.7; trem.connect(tg); tg.connect(am.gain);
    osc.connect(am); o2.connect(am); am.connect(g); g.connect(out);
    [osc, o2, trem].forEach((n) => { n.start(t); n.stop(t + 0.5); });
    return 0.5;
  };
  SYN.pop = function (ctx, out, t, o) {
    const f = (o.big ? 420 : 720) * (o.up || 1) * (o.jit || 1);
    tone(ctx, out, t, 'sine', f * 1.6, f * 0.6, 0.09, 0.004, o.big ? 0.22 : 0.13, 0.1);
    return 0.15;
  };
  SYN.shout = function (ctx, out, t, o) {
    const level = (o && o.level) || 0;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200 + level * 20, t); osc.frequency.exponentialRampToValueAtTime(330 + level * 40, t + 0.05); osc.frequency.exponentialRampToValueAtTime(240 + level * 20, t + 0.16);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(1500, t + 0.05); bp.frequency.exponentialRampToValueAtTime(900, t + 0.16);
    const g = ctx.createGain(); env(g, t, 0.006, 0.42 + level * 0.08, 0.14);
    osc.connect(bp); bp.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.22);
    return 0.22;
  };
  SYN.hitSmall = function (ctx, out, t, o) {
    tone(ctx, out, t, 'square', 900 * (o.jit || 1), 300, 0.05, 0.002, 0.07, 0.05);
    return 0.08;
  };
  SYN.thud = function (ctx, out, t, o) {
    const lv = o.lv || 0, k = 1 + lv * 0.18;
    tone(ctx, out, t, 'sine', 150 / (1 + lv * 0.12), 48, 0.07, 0.003, 0.34 * k, 0.09 + lv * 0.02);
    const src = ctx.createBufferSource(); src.buffer = noise(ctx);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520 + lv * 120; lp.Q.value = 1.2;
    const g = ctx.createGain(); env(g, t, 0.002, 0.3 * k, 0.045);
    src.connect(lp); lp.connect(g); g.connect(out); src.start(t); src.stop(t + 0.09);
    return 0.14;
  };
  SYN.boom = function (ctx, out, t) {
    tone(ctx, out, t, 'sine', 140, 38, 0.5, 0.01, 0.5, 0.6);
    [523, 659, 784, 1046].forEach((f, i) => tone(ctx, out, t + 0.05 + i * 0.05, 'triangle', f, 0, 0, 0.01, 0.07, 0.5));
    return 0.9;
  };
  let tock = 0;
  SYN.tick = function (ctx, out, t, o) {
    tock ^= 1; const gain = o.gain || 0.5;
    click(ctx, out, t, tock ? 4200 : 3300, 0.5 * gain, 0.04);
    tone(ctx, out, t, 'sine', tock ? 2350 : 1870, 0, 0, 0.001, 0.08 * gain, 0.12);
    return 0.15;
  };
  SYN.ui = function (ctx, out, t, o) {
    const f = 520 * (o.pitch || 1);
    tone(ctx, out, t, 'sine', f, f * 2.2, 0.06, 0.004, 0.22, 0.09);
    return 0.14;
  };
  SYN.cheer = function (ctx, out, t, o) {
    const notes = [[523, 659, 784], [587, 740, 880, 1175], [659, 831, 988, 1319, 1568]][o.lv || 0] || [523, 659, 784];
    notes.forEach((f, i) => tone(ctx, out, t + i * 0.07, 'triangle', f, 0, 0, 0.005, 0.12, 0.28));
    return 0.7;
  };
  SYN.countBeep = function (ctx, out, t, o) {
    tone(ctx, out, t, 'square', o.hi ? 880 : 523, 0, 0, 0.005, 0.12, o.hi ? 0.45 : 0.18);
    return 0.5;
  };

  let stepAlt = 0;
  SYN.step = function (ctx, out, t) {
    stepAlt ^= 1;
    const f = stepAlt ? 196 : 233;
    tone(ctx, out, t, 'sine', f * 1.5, f, 0.04, 0.003, 0.15, 0.09);
    click(ctx, out, t, 1500, 0.07, 0.02);
    return 0.12;
  };
  SYN.levelUp = function (ctx, out, t) {
    [523, 659, 784, 1047].forEach((f, i) => mallet(ctx, out, t + i * 0.075, f, 0.2, 0.35));
    bright(ctx, out, t + 0.3, 1568, 0.1, 0.4);
    return 0.8;
  };
  SYN.cardPick = function (ctx, out, t) {
    click(ctx, out, t, 3000, 0.3, 0.03);
    mallet(ctx, out, t + 0.02, 784, 0.2, 0.2);
    mallet(ctx, out, t + 0.1, 1047, 0.22, 0.32);
    return 0.45;
  };
  SYN.bigReady = function (ctx, out, t) {
    bright(ctx, out, t, 659, 0.18, 0.16);
    bright(ctx, out, t + 0.11, 988, 0.22, 0.34);
    tone(ctx, out, t + 0.2, 'sine', 1976, 2637, 0.12, 0.004, 0.08, 0.25);
    return 0.5;
  };
  SYN.bossIn = function (ctx, out, t) {
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(98, t); osc.frequency.exponentialRampToValueAtTime(73, t + 0.9);
    const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(147, t); o2.frequency.exponentialRampToValueAtTime(110, t + 0.9);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(1400, t + 0.35); lp.frequency.exponentialRampToValueAtTime(320, t + 1.1);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
    [osc, o2].forEach((n) => { n.start(t); n.stop(t + 1.25); });
    tone(ctx, out, t, 'sine', 110, 45, 0.4, 0.008, 0.45, 0.5);
    [0.5, 0.62, 0.74].forEach((d, i) => click(ctx, out, t + d, 2400 + i * 300, 0.2, 0.03));
    return 1.3;
  };
  SYN.bossPhase = function (ctx, out, t) {
    [880, 698, 523].forEach((f, i) => mallet(ctx, out, t + i * 0.08, f, 0.22, 0.3));
    tone(ctx, out, t + 0.02, 'sine', 160, 60, 0.3, 0.008, 0.35, 0.35);
    return 0.6;
  };
  SYN.rescue = function (ctx, out, t) {
    [659, 784, 988, 1319].forEach((f, i) => mallet(ctx, out, t + i * 0.085, f, 0.2, 0.28));
    tone(ctx, out, t + 0.36, 'sine', 1319, 1760, 0.08, 0.004, 0.13, 0.16);
    return 0.7;
  };
  SYN.covered = function (ctx, out, t) {
    tone(ctx, out, t, 'triangle', 440, 150, 0.45, 0.01, 0.26, 0.5);
    tone(ctx, out, t + 0.04, 'sine', 330, 110, 0.45, 0.01, 0.16, 0.5);
    tone(ctx, out, t + 0.42, 'sine', 120, 55, 0.2, 0.006, 0.3, 0.25);
    return 0.8;
  };
  SYN.gruntHelp = function (ctx, out, t) {
    let d = 0;
    for (let i = 0; i < 8; i++) { click(ctx, out, t + d, 2200 + i * 180, 0.22, 0.025); d += 0.09 - i * 0.008; }
    [523, 784, 1047].forEach((f, i) => mallet(ctx, out, t + d + i * 0.07, f, 0.22, 0.35));
    return 1.1;
  };
  SYN.shelter = function (ctx, out, t) {
    mallet(ctx, out, t, 523, 0.2, 0.6);
    mallet(ctx, out, t + 0.16, 784, 0.2, 0.7);
    tone(ctx, out, t, 'sine', 262, 0, 0, 0.08, 0.1, 0.8);
    return 0.95;
  };
  SYN.echo = function (ctx, out, t) {
    [0, 0.11, 0.22].forEach((d, i) => tone(ctx, out, t + d, 'sine', 620 * (1 + i * 0.06), 900 * (1 + i * 0.06), 0.07, 0.003, 0.24 * Math.pow(0.55, i), 0.12));
    click(ctx, out, t, 3600, 0.12, 0.02);
    return 0.4;
  };
  SYN.boing = function (ctx, out, t) {
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t); osc.frequency.exponentialRampToValueAtTime(620, t + 0.08); osc.frequency.exponentialRampToValueAtTime(300, t + 0.2); osc.frequency.exponentialRampToValueAtTime(420, t + 0.28);
    const g = ctx.createGain(); env(g, t, 0.005, 0.28, 0.3);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.36);
    return 0.36;
  };
  SYN.shield = function (ctx, out, t) {
    tone(ctx, out, t, 'sine', 880, 1320, 0.06, 0.003, 0.2, 0.14);
    click(ctx, out, t, 4000, 0.12, 0.02);
    return 0.2;
  };

  let synthCount = 0;
  function synthOk() { return ok() && synthCount < 12; }

  A.syn = function (name, o) {
    if (!synthOk() || !SYN[name]) return;
    const dur = SYN[name](A.ctx, A.sfxBus, A.ctx.currentTime + ((o && o.delay) || 0), o || {});
    synthCount++; setTimeout(() => synthCount--, dur * 1000 + 50);
  };


  A.wave = function (level) {
    A.syn('wave', { level });
    A.play('sfx_wave', { rate: 1 + level * 0.08 + TG.fra(-0.04, 0.04), gain: 0.55 + level * 0.12 });
  };
  A.charge = function (level) { A.syn('charge', { level }); };
  A.pop = function (combo, big) {
    if (!ok()) return;
    const up = 1 + Math.min(combo || 0, 24) * 0.022;
    A.play('sfx_pop', { rate: (big ? 0.8 : 1) * up * TG.fra(0.92, 1.1), gain: big ? 0.95 : 0.7 });
    A.syn('pop', { big, up, jit: TG.fra(0.9, 1.12) });
  };
  let pickChain = 0, lastPick = 0;
  A.pick = function () {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    pickChain = now - lastPick < 0.45 ? Math.min(pickChain + 1, 14) : 0;
    lastPick = now;
    A.play('sfx_pick', { rate: Math.pow(2, pickChain / 12), gain: 0.8 });
  };
  A.hitSmall = function () { A.syn('hitSmall', { jit: TG.fra(0.9, 1.1) }); };
  A.boom = function () { A.syn('boom'); };
  A.tick = function (gain) { A.syn('tick', { gain }); };
  A.ui = function (pitch) { A.syn('ui', { pitch }); };
  A.cheer = function (lv) { A.syn('cheer', { lv }); };
  A.countBeep = function (hi) { A.syn('countBeep', { hi }); };


  A.duck = function (amt, dur) {
    if (!ok()) return;
    const t = A.ctx.currentTime, g = A.duckG.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(amt, t + 0.04);
    g.linearRampToValueAtTime(1, t + 0.04 + dur);
  };


  A.bgm = function (name, fade, loop) {
    fade = fade == null ? 1 : fade; loop = loop !== false;
    if (!ok()) { A.pendingBgm = { name, fade, loop }; return; }
    if (A.bgmName === name) return;
    const ctx = A.ctx, t = ctx.currentTime;
    if (A.curBgm) {
      const old = A.curBgm;
      old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t);
      old.g.gain.linearRampToValueAtTime(0.0001, t + fade);
      old.src.stop(t + fade + 0.05);
    }
    A.curBgm = null; A.bgmName = name;
    const buf = A.buffers[name]; if (!buf) return;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = loop;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + Math.max(0.05, fade));
    src.connect(g); g.connect(A.bgmBus); src.start(t);
    A.curBgm = { src, g };
  };
  A.stopBgm = function (fade) {
    A.pendingBgm = null;
    if (!ok() || !A.curBgm) { A.bgmName = null; return; }
    const t = A.ctx.currentTime, c = A.curBgm;
    c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0.0001, t + (fade || 0.5));
    c.src.stop(t + (fade || 0.5) + 0.05);
    A.curBgm = null; A.bgmName = null;
  };
  A.pause = function (p) { A.paused = p; if (A.ctx) { if (p) A.ctx.suspend(); else A.ctx.resume(); } };



  const USE = {
    sfx_pop: { gain: 0.7 }, sfx_pick: { gain: 0.8 }, sfx_wave: { gain: 0.55 }, sfx_steam: { gain: 0.6 }, sfx_bonk: { gain: 0.8 }, sfx_big: { gain: 1 }, sfx_bossend: { gain: 1 },
  };
  const SYN_USE = { wave: { level: 0 }, charge: { level: 1 }, tick: { gain: 0.5 }, countBeep: { hi: true } };

  A.max300 = function (d, sr) {
    const w = Math.round(sr * 0.3), hop = Math.round(sr * 0.05); let best = 0;
    for (let i = 0; i + 1 <= d.length; i += hop) { let q = 0; const e = Math.min(d.length, i + w); for (let j = i; j < e; j++) q += d[j] * d[j]; best = Math.max(best, Math.sqrt(q / w)); }
    return best;
  };
  A.measure = function (sfxVol) {
    const sr = 44100, vol = sfxVol != null ? sfxVol : 0.9;
    const one = (label, kind, build) => {
      const off = new OfflineAudioContext(1, sr * 2, sr);
      const bus = off.createGain(); bus.gain.value = vol;
      const comp = makeComp(off); bus.connect(comp); comp.connect(off.destination);
      build(off, bus);
      return off.startRendering().then((buf) => {
        const d = buf.getChannelData(0); let peak = 0, sq = 0, n = 0;
        for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; if (v > 0.001) { sq += v * v; n++; } }
        const db = (v) => (v > 0 ? +(20 * Math.log10(v)).toFixed(1) : -120);
        return { name: label, kind, peakDb: db(peak), rmsDb: db(n ? Math.sqrt(sq / n) : 0), ms: Math.round((n / sr) * 1000), max300Db: db(A.max300(d, sr)) };
      });
    };
    const jobs = [];
    Object.keys(SYN).forEach((name) => jobs.push(one(name, '합성', (ctx, bus) => SYN[name](ctx, bus, 0.05, SYN_USE[name] || {}))));
    Object.keys(USE).forEach((name) => {
      if (!A.buffers[name]) { jobs.push(Promise.resolve({ name, kind: '샘플', peakDb: -120, rmsDb: -120, ms: 0, missing: true })); return; }
      jobs.push(one(name, '샘플', (ctx, bus) => { const s = ctx.createBufferSource(); s.buffer = A.buffers[name]; const g = ctx.createGain(); g.gain.value = USE[name].gain; s.connect(g); g.connect(bus); s.start(0.05); }));
    });
    return Promise.all(jobs);
  };
})();
