








(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const WV = (TG.WV = { list: [], pending: [], bolts: [], mists: [] });

  WV.LV = [
    { range: 8.2, speed: 17, half: 0.5, dmg: 1, h: 1.8, band: 0.95, cd: 0.42 },
    { range: 9.0, speed: 17.5, half: 0.58, dmg: 2, h: 2.1, band: 1.1, cd: 0.5 },
    { range: 10.0, speed: 18.5, half: 0.68, dmg: 3, h: 2.5, band: 1.25, cd: 0.56 },
    { range: 11.5, speed: 19.5, half: 0.8, dmg: 5, h: 3.0, band: 1.45, cd: 0.62 },
  ];
  let id = 1;
  const DEF_STYLE = { in: 0xff8a5b, out: 0xe5352b, edge: [0.62, 0.08, 0.08], cell: 'note', spark: [2.5, 1.2, 0.8] };
  const style = () => (TG.hero && TG.hero.style) || DEF_STYLE;

  function bandGeo(half) {
    const S = 24, V = 6, pos = [], uv = [], idx = [];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= S; i++) {
      const th = -half + (2 * half * i) / S, yv = -0.5 + j / V;
      const rf = 1 + yv * 0.14;
      pos.push(TG.dm.sin(th) * rf, yv, TG.dm.cos(th) * rf);
      uv.push(i / S, j / V);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < S; i++) {
      const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  function waveMat() {
    return new T.ShaderMaterial({
      uniforms: { uA: { value: 1 }, uIn: { value: new T.Color(0xff8a5b) }, uOut: { value: new T.Color(0xe5352b) }, uEdge: { value: new T.Color(0.62, 0.08, 0.08) }, uGold: { value: 0 }, uPix: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform float uA; uniform vec3 uIn; uniform vec3 uOut; uniform vec3 uEdge; uniform float uGold; uniform float uPix; varying vec2 vUv;',
        'void main(){ float x = vUv.x * 2.0 - 1.0, y = vUv.y * 2.0 - 1.0;',
        ' if (uPix > 0.5) { x = (floor(x * 9.0) + 0.5) / 9.0; y = (floor(y * 4.0) + 0.5) / 4.0; }',
        ' float hh = 1.0 - pow(abs(x), 2.6) * 0.85;',
        ' float d = abs(y) / max(hh, 0.05);',
        ' if (d > 1.0) discard;',
        ' vec3 fill = mix(uIn, uOut, smoothstep(0.15, 0.75, d));',
        ' fill = mix(fill, vec3(1.15, 0.95, 0.35), uGold * (1.0 - smoothstep(0.0, 0.5, d)));',
        ' vec3 col = mix(vec3(1.12, 1.08, 1.0), fill, smoothstep(0.10, 0.2, d));',
        ' col = mix(col, uEdge, smoothstep(0.74, 0.8, d));',
        ' col = mix(col, vec3(1.25, 1.2, 1.1), smoothstep(0.86, 0.9, d));',
        ' float a = uA * (1.0 - smoothstep(0.96, 1.0, d)) * (1.0 - smoothstep(0.85, 1.0, abs(x)));',
        ' if (!(a >= 0.01)) discard; gl_FragColor = vec4(col, min(a, 1.0)); }'].join('\n'),
      transparent: true, depthWrite: false, side: T.DoubleSide,
    });
  }


  function laserGeo(w, z0, z1) {
    const pos = [], uv = [], idx = [];
    const quad = (flat) => { const b = pos.length / 3; for (const [u, v] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { const zz = z0 + (z1 - z0) * u, c = v * w * 0.5; pos.push(flat ? c : 0, flat ? 0 : c, zz); uv.push(u, (v + 1) / 2); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad(true); quad(false);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  function laserMat(col, o) {
    o = o || {};
    return new T.ShaderMaterial({
      uniforms: { uA: { value: 1 }, uCol: { value: new T.Color(col) }, uCore: { value: o.core != null ? o.core : 1 }, uFade0: { value: o.fade0 || 0 }, uFade1: { value: o.fade1 || 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: ['uniform float uA; uniform vec3 uCol; uniform float uCore; uniform float uFade0; uniform float uFade1; varying vec2 vUv;',
        'void main(){ float y = abs(vUv.y * 2.0 - 1.0), x = vUv.x;',
        ' float core = exp(-pow(y * 4.5, 2.0)); float glow = exp(-pow(y * 1.6, 2.0)) * 0.55;',
        ' float k = (uFade0 > 0.0 ? smoothstep(0.0, uFade0, x) : 1.0) * (uFade1 > 0.0 ? 1.0 - smoothstep(1.0 - uFade1, 1.0, x) : 1.0);',
        ' vec3 col = (uCol * glow * 1.15 + vec3(1.0) * core * uCore * 1.3) * k * uA;',
        ' if (max(col.r, max(col.g, col.b)) < 0.01) discard; gl_FragColor = vec4(col, 1.0); }'].join('\n'),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    });
  }
  WV.laserGeo = laserGeo; WV.laserMat = laserMat; WV.bandGeo = bandGeo;

  const SIZES = [1, 1.15, 1.3, 1.45];
  WV.init = function (scene) {
    WV.geos = WV.LV.map((l) => SIZES.map((k) => bandGeo(Math.min(1.25, l.half * (1 + (k - 1) * 0.8)))));
    WV.pool = [];
    for (let i = 0; i < 18; i++) {
      const g = new T.Group(); g.visible = false; scene.add(g);
      const parts = [];
      for (let k = 0; k < 3; k++) { const m = new T.Mesh(WV.geos[0][0], waveMat()); m.renderOrder = 15 - k; m.frustumCulled = false; g.add(m); parts.push(m); }
      WV.pool.push({ g, parts, on: false });
    }

    const bg = new T.Group(); bg.visible = false; scene.add(bg);
    const arms = [];
    for (let k = 0; k < 4; k++) {
      const arm = new T.Group(); arm.rotation.y = k * Math.PI / 2; bg.add(arm);
      const halo = new T.Mesh(laserGeo(2.2, 0, 1), laserMat(0x2fe0f0, { core: 0, fade0: 0.03, fade1: 0.3 })); halo.material.uniforms.uA.value = 0.35; halo.renderOrder = 13; halo.frustumCulled = false; arm.add(halo);
      const box = new T.Mesh(laserGeo(1.0, 0, 1), laserMat(0x5ff0ff, { core: 0.4, fade0: 0.02, fade1: 0.12 })); box.renderOrder = 14; box.frustumCulled = false; arm.add(box);
      const core = new T.Mesh(laserGeo(0.32, 0, 1.02), laserMat(0xeafeff, { core: 1.5, fade0: 0.02, fade1: 0.06 })); core.renderOrder = 15; core.frustumCulled = false; arm.add(core);
      arms.push(arm);
    }
    WV.beam = { on: false, g: bg, arms, t: 0, x: 0, z: 0, dir: 0, len: 0, lv: 0, hit: new Set(), pops: 0, spins: 0 };
    WV.beamPops = 0;


    WV.boltPool = [];
    const tipMat = new T.MeshBasicMaterial({ color: 0xf4ffff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 32; i++) {
      const g = new T.Group(); g.visible = false; scene.add(g);
      const box = new T.Mesh(laserGeo(0.9, -BOLT.vis / 2, BOLT.vis / 2), laserMat(0x2fe0f0, { core: 0.25, fade0: 0.6 })); box.position.z = -BOLT.vis / 2; box.renderOrder = 14; box.frustumCulled = false; g.add(box);
      const core = new T.Mesh(laserGeo(0.26, -BOLT.vis / 2, BOLT.vis / 2 + 0.05), laserMat(0xeafeff, { core: 1.5, fade0: 0.5 })); core.position.z = -BOLT.vis / 2; core.renderOrder = 15; core.frustumCulled = false; g.add(core);
      const tip = new T.Mesh(new T.OctahedronGeometry(0.3, 0), tipMat); tip.renderOrder = 16; tip.frustumCulled = false; g.add(tip);
      WV.boltPool.push({ g, box, core, tip, on: false });
    }


    WV.mistPool = [];
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.ShaderMaterial({
        uniforms: { uA: { value: 0 }, uT: { value: 0 }, uCol: { value: new T.Color(0x7d3fe6) }, uSeed: { value: 0 }, uStain: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform float uA; uniform float uT; uniform vec3 uCol; uniform float uSeed; uniform float uStain; varying vec2 vUv;',
          'float hs(float n){ return fract(sin(n * 127.1 + uSeed * 31.7) * 43758.5453); }',
          'void main(){ vec2 p = (vUv * 2.0 - 1.0) * 1.3; float r = length(p); float an = atan(p.x, p.y);',
          ' float edge = 0.86 + 0.07 * sin(an * 5.0 + uSeed) + 0.05 * sin(an * 11.0 + uSeed * 2.1) + 0.03 * sin(an * 23.0 + uSeed * 3.3);',
          ' float spl = -1.0; for (int i = 0; i < 6; i++) { float fi = float(i); float a0 = hs(fi) * 6.2832; vec2 c = vec2(sin(a0), cos(a0)) * (0.92 + hs(fi + 7.0) * 0.3); float w = 0.07 + hs(fi + 13.0) * 0.09; spl = max(spl, w - length(p - c)); }',
          ' float body = max(edge - r, spl); if (body < 0.0) discard;',
          ' float blob = sin(p.x * 9.5 + uSeed) * sin(p.y * 8.5 - uSeed * 0.7 + uT * 0.15) + 0.5 * sin((p.x + p.y) * 13.0 + uSeed * 2.0);',
          ' float dark = smoothstep(0.3, 0.95, blob); float hi = smoothstep(0.8, 0.96, 0.5 + 0.5 * sin(p.x * 15.0 + p.y * 6.0 + uSeed * 1.3 + 0.6 * sin(p.y * 9.0))) * smoothstep(0.3, 0.75, sin(p.x * 4.0 + uSeed) * sin(p.y * 5.0 - uSeed)) * (1.0 - dark);',
          ' vec3 col = uCol * (0.86 + 0.08 * blob); col = mix(col, uCol * 0.5, dark * 0.6); col += vec3(0.4, 0.28, 0.55) * hi * 0.35;',
          ' float rim = smoothstep(0.0, 0.09, body); col = mix(uCol * 0.42, col, rim);',
          ' col = mix(col, col * 0.78 + vec3(0.04, 0.02, 0.06), uStain);',
          ' gl_FragColor = vec4(col, uA); }'].join('\n'),
        transparent: true, depthWrite: false,
      }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.065; m.renderOrder = 4; m.visible = false; m.frustumCulled = false; scene.add(m);
      WV.mistPool.push(m);
    }
    if (TG.H4) TG.H4.init(scene);
  };
  WV.reset = function () {
    WV.pool.forEach((w) => { w.on = false; w.g.visible = false; }); WV.pending.length = 0; id = 1;
    if (WV.beam) { WV.beam.on = false; WV.beam.g.visible = false; WV.beam.hit.clear(); } WV.beamPops = 0; WV.flowers = 0;
    if (WV.boltPool) WV.boltPool.forEach((b) => { b.on = false; b.g.visible = false; });
    WV.bolts.length = 0; WV.boltHits = 0; WV.boltChains = 0; WV.boltPierces = 0; WV.shoutStuns = 0; WV.shoutHits = 0;
    WV.mists.length = 0; WV.mistDots = 0; WV.mistBoss = 0; WV.mistPangs = 0; WV.mistPangPops = 0; if (WV.mistPool) WV.mistPool.forEach((m) => { m.visible = false; });
    if (TG.H4) TG.H4.reset();
  };
  WV.activeCount = () => WV.pool.filter((w) => w.on).length;


  WV.stat = function (level) {
    const B = WV.LV[level], m = TG.G.mod || { size: 0, fast: 0 };
    const k = SIZES[m.size], st = TG.hero && TG.hero.style;
    const o = { range: B.range * k, speed: B.speed * (1 + m.size * 0.05), half: Math.min(1.25, B.half * (1 + (k - 1) * 0.8)), dmg: B.dmg, h: B.h * (1 + m.size * 0.1), band: B.band * k, cd: B.cd * [1, 0.88, 0.78, 0.7][m.fast], sizeLv: m.size };
    if (st && st.bolt) { o.range = Math.min(BOLT.rangeMax, B.range * BOLT.rangeK * k); o.cd = o.cd * BOLT.cdK; o.dmg = B.dmg + BOLT.dmgAdd[level]; o.bossDmg = B.dmg * BOLT.bossK; o.r = BOLT.r + m.size * 0.08; o.bounce = m.bounce || 0; o.pierce = m.pierce || 0; }
    if (st && st.shout) { o.range = B.range * SHOUT.rangeK * k; o.cd = o.cd * SHOUT.cdK; o.dmg = B.dmg + SHOUT.dmgAdd[level]; o.bossDmg = B.dmg * SHOUT.bossK; o.stun = SHOUT.stun; o.splash = SHOUT.splash * k; }
    if (st && st.h4 && TG.H4) TG.H4.stat(o, B, level, m, k);

    { const N = TG.C && TG.C.NUM, C = TG.C; if (N) {
      if (st && st.bolt && m.thick) { o.r = o.r * N.thickK[m.thick]; o.thick = N.thickN[m.thick]; if (m.thick >= 3) { o.dmg *= N.thickDmg3; o.bossDmg *= N.thickDmg3; } }
      if (st && st.shout) { o.stun = SHOUT.stun + N.stunAdd[m.stun || 0]; o.bossStun = m.stun ? o.stun * N.stunBossK : 0; o.splash *= N.lineK[m.line || 0]; if ((m.whistle2 || 0) >= 3) o.cd *= N.whistleCd3; o.whistle2 = m.whistle2 || 0; }
      if (TG.heroId === 'sefo') { o.dmg *= C.beatK(); o.range *= C.runRangeK(); o.echo = m.echo || 0; }
      if (TG.heroId === 'berri') { const sk = N.shakaK[m.shaka || 0]; o.range *= sk; o.speed *= sk; o.drops = N.dropsN[m.drops || 0]; o.dropsBig = (m.drops || 0) >= 3; }
      if (TG.heroId === 'sseni') o.stars = N.starsN[m.stars || 0];
    } }

    { const eq = TG.G.eq; if (eq) { if (eq.spark) { o.dmg *= 1 + eq.spark; if (o.bossDmg) o.bossDmg *= 1 + eq.spark; } if (eq.petal) { o.range *= 1 + eq.petal; if (o.splash) o.splash *= 1 + eq.petal; } } }

    { const gr = TG.G.gear; if (gr) { if (gr.power) { o.dmg *= 1 + gr.power; if (o.bossDmg) o.bossDmg *= 1 + gr.power; } if (gr.rate) o.cd /= 1 + gr.rate; } }
    if (st && st.h4 && TG.H4) TG.H4.statEnd(o);
    if (TG.U) TG.U.stat(o, st);
    return o;
  };



  const BOLT = { spd: 30, len: 1.5, vis: 3.4, r: 0.42, rangeK: 1.3, rangeMax: 15.0, cdK: 0.52, dmgAdd: [1, 1, 1, 2], chainR: 7.0, bossK: 0.69 };

  const SHOUT = { stun: 0.5, splash: 2.0, rangeK: 0.95, cdK: 0.58, dmgAdd: [1, 1, 2, 2], bossK: 1.02 };

  const MIST = { dur: 3.0, slow: 0.45, dot: 0.5, dmg: 1, bossEvery: 0.5, bossDmg: 2, stainDur: 4.0, stainSlow: 0.65, floorSlow: true };
  WV.BOLT = BOLT; WV.SHOUT = SHOUT; WV.MIST = MIST;


  WV.target = function (x, z, range) {
    let best = null, bd = range * range;
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.spawnT < 0.3 || u.kind === 'cocoon') continue;
      const d = TG.dm.ipow((u.x - x), 2) + TG.dm.ipow((u.z - z), 2);
      if (d < bd - 1e-9 || (best && Math.abs(d - bd) <= 1e-9 && u.id < best.id)) { bd = d; best = u; }
    }
    const b = TG.F.boss;
    if (b && b.state === 'fight') { const d = TG.dm.ipow(Math.max(0, TG.dm.hypot(b.x - x, b.z - z) - b.r * b.scale * 0.8), 2); if (d < bd - 1e-9) { bd = d; best = { boss: true, id: 1e9, x: b.x, z: b.z }; } }
    return best;
  };


  WV.fire = function (dir, level, n) {
    const P = TG.PL, st = style();
    n = n || 1;
    P.fireAnim(dir, level);
    if (st.h4 && st.h4 !== 'fan' && TG.H4) return TG.H4.fire(dir, level, n);
    if (st.bolt) {
      for (let i = 0; i < n; i++) WV.pending.push({ t: 0.03, dir: dir + (i / n) * Math.PI * 2, level, bolt: true });
      TG.A.play('sfx_pick', { rate: 2.3 + level * 0.15, gain: 0.3 }); TG.A.play('sfx_wave', { rate: 2.0 + level * 0.1, gain: 0.22 + level * 0.06 });
      if (P.faceFlash) P.faceFlash(1.0); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.07);
      if (level >= 2) { TG.FX.shake(0.1 + level * 0.04); TG.FX.punch(0.012 * level); }
      return;
    }
    const S0 = WV.stat(level), N = TG.C && TG.C.NUM;
    for (let i = 0; i < n; i++) {
      const d0 = dir + (i / n) * Math.PI * 2;
      WV.pending.push({ t: 0.05, dir: d0, level });
      if (N && S0.drops > 1) for (let j = 1; j < S0.drops; j++) { const side = j % 2 ? 1 : -1, k = Math.ceil(j / 2), big = S0.dropsBig && j === 1; WV.pending.push({ t: 0.05 + j * 0.03, dir: d0 + side * N.dropsSpread * k, level, drop: true, rangeK: N.dropsRange, big, dmgK: big ? N.dropsBigK : N.dropsK }); }
      if (N && S0.whistle2) WV.pending.push({ t: 0.05 + N.whistleAt, dir: d0, level, w2: true, dmgK: N.whistleK[S0.whistle2], noStun: S0.whistle2 < 3 });
    }
    if (st.flowers) { TG.A.play('sfx_pop', { rate: 1.5 + level * 0.1 + TG.fra(-0.05, 0.05), gain: 0.4 + level * 0.1 }); TG.A.play('sfx_wave', { rate: 1.2 + level * 0.08, gain: 0.4 + level * 0.1 }); }
    else if (st.shout) { TG.A.play('sfx_wave', { rate: 0.95 + level * 0.1, gain: 0.5 + level * 0.1 }); TG.A.play('sfx_bonk', { rate: 1.6, gain: 0.25 }); }
    else if (st.beep) { TG.A.countBeep(true); TG.A.play('sfx_wave', { rate: 1.7 + level * 0.12, gain: 0.35 + level * 0.1 }); }
    else if (st.pixel) { TG.A.play('sfx_pick', { rate: 1.9 + level * 0.1, gain: 0.28 }); TG.A.play('sfx_wave', { rate: 1.3 + level * 0.1, gain: 0.3 + level * 0.08 }); }
    else if (st.fan) { TG.A.play('sfx_wave', { rate: 1.15 + level * 0.08, gain: 0.4 + level * 0.1 }); TG.A.play('sfx_pick', { rate: 1.25 + TG.fra(-0.05, 0.05), gain: 0.18 }); }
    else if (st.stars) { TG.A.play('sfx_pick', { rate: 1.5 + level * 0.1 + TG.fra(-0.05, 0.05), gain: 0.3 }); TG.A.play('sfx_wave', { rate: 1.45 + level * 0.08, gain: 0.35 + level * 0.1 }); }
    else { TG.A.wave(level); if (TG.heroId === 'sefo') TG.A.syn('shout', { level }); }
    if (level >= 2) { TG.FX.shake(0.12 + level * 0.05); TG.FX.punch(0.015 * level); }
  };

  function launch(dir, level, o) {
    const w = WV.pool.find((q) => !q.on); if (!w) return;
    o = o || {};
    const P = TG.PL, st = style();
    let L = WV.stat(level);
    if (o.rangeK) L = Object.assign({}, L, { range: L.range * o.rangeK });
    const ox = P.x + TG.dm.sin(dir) * 0.45, oz = P.z + TG.dm.cos(dir) * 0.45;
    Object.assign(w, { on: true, id: id++, x: ox, z: oz, dir, level, L, t: 0, r: 0.5, pr: 0.5, fade: 1, hit: new Set(), done: false, st, flowered: false, dmgK: o.dmgK || 1, noStun: !!o.noStun, drop: !!o.drop, big: !!o.big, w2: !!o.w2, isEcho: false, echoed: false });
    if (o.w2) TG.C.whistle2N++; if (o.drop) TG.C.dropWaves++;
    const mm = TG.heroId === 'sefo' && P.megaMouth && !o.isEcho ? P.megaMouth : null;
    w.g.visible = true; w.g.position.set(ox, mm ? Math.max(1.2, mm.y - 0.35) : 1.6 + (level * 0.12), oz); w.g.rotation.y = dir;
    w.parts.forEach((m) => {
      m.geometry = (st.fan && WV.geosFan ? WV.geosFan : WV.geos)[level][L.sizeLv];
      const U = m.material.uniforms;
      U.uGold.value = level === 3 ? 1 : 0; U.uA.value = 0; U.uPix.value = st.pixel ? 1 : 0;
      U.uIn.value.set(st.in); U.uOut.value.set(st.out); U.uEdge.value.setRGB(st.edge[0], st.edge[1], st.edge[2]);
    });

    const FX = TG.FX, cell = FX.CELL[st.cell] != null ? FX.CELL[st.cell] : FX.CELL.note;
    const mx = mm ? mm.x + TG.dm.sin(dir) * 0.25 : P.x + TG.dm.sin(dir) * 1.2, mz = mm ? mm.z + TG.dm.cos(dir) * 0.25 : P.z + TG.dm.cos(dir) * 1.2, my = mm ? mm.y : 1.15;
    if (mm && !o.drop) {
      for (let i = 0; i < 3; i++) FX.emit(FX.CELL.ring, mm.x + TG.dm.sin(dir) * (0.15 + i * 0.3), mm.y, mm.z + TG.dm.cos(dir) * (0.15 + i * 0.3), { vx: TG.dm.sin(dir) * 6, vz: TG.dm.cos(dir) * 6, life: 0.22 + i * 0.05, size: 0.5 + level * 0.1, size1: 1.7 + i * 0.5 + level * 0.3, color: [2.5, 0.55, 0.45], alpha: 0.95 - i * 0.2, drag: 2 });
      FX.emit(FX.CELL.glow, mm.x, mm.y, mm.z, { life: 0.1, size: 0.9 + level * 0.3, size1: 1.6, color: [2.5, 0.9, 0.6], alpha: 0.55 });
    }
    const c1 = st.spark, c2 = [c1[0] * 0.96, c1[1] * 0.9, c1[2] * 0.9];
    const sk = st.shout ? 0.5 : 1;
    FX.emit(FX.CELL.glow, mx, my, mz, { life: 0.12, size: (1.2 + level * 0.4) * sk, size1: (1.8 + level * 0.5) * sk, color: [c1[0] * 0.75, c1[1] * 0.75, c1[2] * 0.75], alpha: 0.4 });
    for (let i = 0; i < Math.round((3 + level * 2) * sk); i++) {
      const a = dir + TG.fra(-0.6, 0.6), sp = TG.fra(4, 8);
      FX.emit(i % 2 ? cell : FX.CELL.sparkle, mx, my + 0.05, mz, { vx: TG.dm.sin(a) * sp, vy: TG.fra(1, 3), vz: TG.dm.cos(a) * sp, life: 0.4, size: 0.35 + level * 0.06, size1: 0.1, color: i % 2 ? c2 : [2.4, 2.0, 1.4], drag: 4, rot: 0 });
    }
  }


  function launchEcho(src) {
    const w = WV.pool.find((q) => !q.on); if (!w) return;
    const k = TG.C.NUM.echoK[src.L.echo || 0]; if (!k) return;
    const fx = src.x + TG.dm.sin(src.dir) * src.r, fz = src.z + TG.dm.cos(src.dir) * src.r, dir = src.dir + Math.PI;
    const L = Object.assign({}, src.L, { range: Math.max(2.0, src.r - 0.5), echo: 0 });
    Object.assign(w, { on: true, id: id++, x: fx, z: fz, dir, level: src.level, L, t: 0, r: 0.5, pr: 0.5, fade: 1, hit: new Set(src.hit), done: false, st: src.st, flowered: true, dmgK: k * (src.dmgK || 1), noStun: false, drop: false, big: false, w2: false, isEcho: true, echoed: true });
    TG.C.echoWaves++;
    w.g.visible = true; w.g.position.set(fx, 1.6 + (src.level * 0.12), fz); w.g.rotation.y = dir;
    w.parts.forEach((m) => { m.geometry = WV.geos[src.level][L.sizeLv]; const U = m.material.uniforms; U.uGold.value = src.level === 3 ? 1 : 0; U.uA.value = 0; U.uPix.value = 0; U.uIn.value.set(0xffd8b0); U.uOut.value.set(src.st.out); U.uEdge.value.setRGB(src.st.edge[0], src.st.edge[1], src.st.edge[2]); });
    const FX = TG.FX; FX.ring(fx, fz, { r0: 0.3, r1: 1.8, dur: 0.25, color: 0xff8a5b, width: 0.18, alpha: 0.8, hdr: 1.2 });
    for (let i = 0; i < 5; i++) FX.emit(FX.CELL.note, fx, 1.3, fz, { vx: TG.dm.sin(dir + TG.fra(-0.5, 0.5)) * 4, vy: TG.fra(1, 3), vz: TG.dm.cos(dir + TG.fra(-0.5, 0.5)) * 4, life: 0.4, size: 0.35, size1: 0.1, color: [2.5, 1.4, 0.8], drag: 4, rot: 0 });
    TG.A.play('sfx_wave', { rate: 1.3 + src.level * 0.1, gain: 0.25 }); FX.text('메아리!', fx, 2.8, fz, 'echo');
  }

  function starBurst(w, u, G) {
    const F = TG.F, FX = TG.FX, n = w.L.stars, R2 = TG.dm.ipow(TG.C.NUM.starsR, 2);
    const cand = [];
    for (const v of F.list) { if (v.state !== 'live' || v.kind === 'cocoon' || v.spawnT < 0.3 || w.hit.has(v.id)) continue; const d = TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2); if (d <= R2) cand.push([d, v.id, v]); }
    cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 0; i < Math.min(n, cand.length); i++) {
      const v = cand[i][2]; w.hit.add(v.id);
      const x0 = u.x, z0 = u.z, ux = v.x, uz = v.z;
      for (let k = 0; k < 3; k++) FX.emit(FX.CELL.star, x0, 1.3, z0, { vx: (ux - x0) * 3, vy: TG.fra(1, 2.5), vz: (uz - z0) * 3, life: 0.3, size: 0.45, size1: 0.15, color: [1.8, 1.2, 2.6], rot: TG.fra(0, 3), vrot: 8, drag: 1 });
      G.after(4 + i * 2, () => { if (v.state === 'live') { TG.C.starHits++; G.hitUnit(v, 1 * (w.dmgK || 1), x0, z0, true, 0, [1.8, 1.2, 2.6]); FX.emit(FX.CELL.star, v.x, v.y + 1.2 * v.scale, v.z, { vy: 2, life: 0.35, size: 0.6, size1: 0, color: [2.2, 1.6, 2.6], rot: 0, vrot: 6 }); } });
    }
    if (cand.length) TG.A.play('sfx_pick', { rate: 2.2, gain: 0.25 });
  }


  function launchBolt(dir, level) {
    const b = WV.boltPool.find((q) => !q.on); if (!b) return;
    const P = TG.PL, L = WV.stat(level);
    const ox = P.x + TG.dm.sin(dir) * 0.6, oz = P.z + TG.dm.cos(dir) * 0.6;

    const hp = P.headW, y0 = hp ? hp.y + 0.45 : 1.55 + level * 0.1;
    Object.assign(b, { on: true, id: id++, x: ox, z: oz, px: ox, pz: oz, dir, level, L, trav: 0, range: L.range, hit: new Set(), bounce: L.bounce || 0, pierce: L.pierce || 0, chained: 0, fade: 1, done: false, t: 0, y0, trav0: 0 });
    b.g.visible = true; b.g.position.set(ox, y0, oz); b.g.rotation.y = dir;
    const k = 1 + level * 0.18 + (L.r - BOLT.r) * 2; b.box.scale.set(k, k, 1); b.core.scale.set(k, k, 1);
    WV.bolts.push(b);
    const FX = TG.FX, fx0 = hp ? hp.x : P.x, fz0 = hp ? hp.z : P.z, mx = fx0 + TG.dm.sin(dir) * 0.7, mz = fz0 + TG.dm.cos(dir) * 0.7;
    FX.emit(FX.CELL.glow, mx, y0, mz, { life: 0.1, size: 1.3 + level * 0.3, size1: 2.2 + level * 0.3, color: [0.9, 2.2, 2.5], alpha: 0.6 });
    FX.emit(FX.CELL.sparkle, mx, y0, mz, { life: 0.08, size: 0.9, size1: 0.2, color: [1.8, 2.5, 2.6], rot: 0 });
    for (let i = 0; i < 2 + level; i++) FX.emit(FX.CELL.dot, mx, y0, mz, { vx: TG.dm.sin(dir + TG.fra(-0.5, 0.5)) * 5, vy: TG.fra(0.5, 2), vz: TG.dm.cos(dir + TG.fra(-0.5, 0.5)) * 5, life: 0.3, size: 0.3, size1: 0.05, color: [0.8, 2.2, 2.5], drag: 4, rot: 0 });
  }

  function segHit(ax, az, bx, bz, ux, uz, rr) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-6;
    let k = ((ux - ax) * dx + (uz - az) * dz) / l2; k = TG.clamp(k, 0, 1);
    const cx = ax + dx * k - ux, cz = az + dz * k - uz;
    return cx * cx + cz * cz <= rr * rr;
  }
  function boltUpdate(dt, G) {
    const F = TG.F, FX = TG.FX;
    for (let i = 0; i < WV.bolts.length; i++) {
      const b = WV.bolts[i]; b.t += dt;
      if (b.done) { b.fade -= dt * 9; if (b.fade <= 0) { b.on = false; b.g.visible = false; WV.bolts.splice(i, 1); i--; } continue; }
      const L = b.L, step = BOLT.spd * dt;
      b.px = b.x; b.pz = b.z; b.x += TG.dm.sin(b.dir) * step; b.z += TG.dm.cos(b.dir) * step; b.trav += step;
      let hitU = null, hd = 1e9;
      for (const u of F.list) {
        if (u.state !== 'live' || b.hit.has(u.id) || u.spawnT < 0.3 || u.kind === 'cocoon') continue;
        const ur = u.r * u.scale + L.r;
        if (!segHit(b.px, b.pz, b.x, b.z, u.x, u.z, ur)) continue;
        const d = TG.dm.ipow((u.x - b.px), 2) + TG.dm.ipow((u.z - b.pz), 2); if (d < hd) { hd = d; hitU = u; }
      }
      const bs = F.boss, bossIn = !hitU && bs && bs.state === 'fight' && !b.hit.has('boss') && segHit(b.px, b.pz, b.x, b.z, bs.x, bs.z, bs.r * bs.scale * 0.9 + L.r);
      if (hitU || bossIn) {
        const hx = hitU ? hitU.x : bs.x, hz = hitU ? hitU.z : bs.z, spark = [0.8, 2.2, 2.5];
        if (hitU) { b.hit.add(hitU.id); G.hitUnit(hitU, L.dmg, b.px, b.pz, false, b.level, spark); }
        else { b.hit.add('boss'); G.hitBoss(L.bossDmg, b.x, b.z, false, b.level); }
        if (hitU && L.thick) {
          const more = [], sx = TG.dm.sin(b.dir), sz = TG.dm.cos(b.dir);
          for (const u of F.list) { if (u === hitU || u.state !== 'live' || b.hit.has(u.id) || u.spawnT < 0.3 || u.kind === 'cocoon') continue; const dx = u.x - hx, dz = u.z - hz, along = dx * sx + dz * sz, perp = Math.abs(dx * sz - dz * sx); if (along < -1.0 || along > 2.2 || perp > u.r * u.scale + L.r) continue; more.push([perp, u.id, u]); }
          more.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
          for (let k = 0; k < Math.min(L.thick, more.length); k++) { const u = more[k][2]; b.hit.add(u.id); TG.C.thickHits++; G.hitUnit(u, L.dmg, b.px, b.pz, true, b.level, spark); FX.emit(FX.CELL.dot, u.x, b.y0, u.z, { life: 0.2, size: 0.5, size1: 0, color: [1.2, 2.4, 2.5], rot: 0 }); }
        }
        WV.boltHits++;
        FX.emit(FX.CELL.glow, hx, b.y0, hz, { life: 0.12, size: 1.0, size1: 2.2, color: [0.9, 2.2, 2.5], alpha: 0.6 });

        let next = null;
        if (b.bounce > 0) {
          let bd = BOLT.chainR * BOLT.chainR;
          for (const u of F.list) { if (u.state !== 'live' || b.hit.has(u.id) || u.spawnT < 0.3 || u.kind === 'cocoon') continue; const d = TG.dm.ipow((u.x - hx), 2) + TG.dm.ipow((u.z - hz), 2); if (d < bd - 1e-9 || (next && Math.abs(d - bd) <= 1e-9 && u.id < next.id)) { bd = d; next = u; } }
        }
        if (next) {
          b.bounce--; b.chained++; WV.boltChains++;
          b.x = hx; b.z = hz; b.dir = TG.dm.atan2(next.x - hx, next.z - hz); b.range = b.trav + TG.dm.hypot(next.x - hx, next.z - hz) + 1.0;
          b.g.position.set(hx, b.y0, hz); b.g.rotation.y = b.dir; b.trav0 = b.trav;
          for (let k = 0; k < 4; k++) FX.emit(FX.CELL.dot, hx, 1.5, hz, { vx: TG.fra(-3, 3), vy: TG.fra(1, 3), vz: TG.fra(-3, 3), life: 0.25, size: 0.28, size1: 0, color: [1.2, 2.4, 2.5], rot: 0 });
          TG.A.play('sfx_pick', { rate: 2.6 + b.chained * 0.15, gain: 0.25 });
        } else if (b.pierce > 0 && hitU) { b.pierce--; WV.boltPierces++; }
        else { b.done = true; FX.emit(FX.CELL.sparkle, hx, 1.6, hz, { life: 0.2, size: 0.6, size1: 0, color: [1.5, 2.4, 2.5] }); }
      }
      if (!b.done && b.trav >= b.range) { b.done = true; }
    }
  }
  function boltDraw(al) {
    for (const b of WV.bolts) {
      if (!b.on) continue;
      const x = TG.lerp(b.px, b.x, al), z = TG.lerp(b.pz, b.z, al);
      b.g.position.x = x; b.g.position.z = z; b.g.rotation.y = b.dir;
      const s = Math.min(1, b.t / 0.05) * b.fade;
      b.g.scale.set(s, s, Math.max(0.05, Math.min(1, (b.trav - (b.trav0 || 0)) / BOLT.vis)) * s);
      if (b.tip) { const ts = (1.1 + 0.4 * TG.dm.sin(b.t * 45)) * (b.done ? 1.6 : 1); b.tip.scale.set(ts, ts, ts); b.tip.rotation.set(b.t * 9, 0, b.t * 14); }
      if (!b.done && TG.fr() < 0.7) TG.FX.emit(TG.FX.CELL.glow, x, b.y0, z, { life: 0.07, size: 0.9 + b.level * 0.2, size1: 0.5, color: [0.8, 2.0, 2.3], alpha: 0.45 });
      if (TG.fr() < 0.5) TG.FX.emit(TG.FX.CELL.dot, x - TG.dm.sin(b.dir) * TG.fra(0.3, 1.2), b.y0 + TG.fra(-0.15, 0.15), z - TG.dm.cos(b.dir) * TG.fra(0.3, 1.2), { life: 0.18, size: 0.26, size1: 0, color: [0.8, 2.2, 2.5], rot: 0 });
    }
  }


  function shoutHit(w, u, G) {
    const L = w.L, F = TG.F, FX = TG.FX;
    G.hitUnit(u, L.dmg * (w.dmgK || 1), w.x, w.z, false, w.level, [2.0, 2.2, 1.0]);
    let n = 0;
    if (w.noStun) { WV.shoutHits++; w.done = true; return; }
    for (const v of F.list) {
      if (v.state !== 'live' || v.kind === 'cocoon' || v.spawnT < 0.3) continue;
      const d = TG.dm.hypot(v.x - u.x, v.z - u.z);
      if (v !== u && d > L.splash + v.r * v.scale) continue;
      if (!(v.stun > 0)) n++;
      v.stun = Math.max(v.stun || 0, L.stun); v.stunK = 0;
      FX.emit(FX.CELL.star, v.x, v.y + 1.5 * v.scale, v.z, { vy: 1.5, life: 0.35, size: 0.42, size1: 0.1, color: [2.4, 2.3, 1.0], rot: 0, vrot: 7 });
    }
    WV.shoutHits++; WV.shoutStuns += n;
    FX.ring(u.x, u.z, { r0: 0.4, r1: L.splash, dur: 0.28, color: 0xdce383, width: 0.14, alpha: 0.7, hdr: 1.3 });
    w.done = true;
  }


  const BEAM = { hold: 0.08, spin: 0.5, turns: 2, grow: 0.1, half: 0.2, fade: 0.2, bossDmg: 12 };
  WV.BEAM = BEAM;
  const BEAM_COL = [0x2fe0f0, 0x5ff0ff, 0xeafeff];
  WV.beamStart = function (x, z, dir, len, lv, fx) {
    const b = WV.beam;
    Object.assign(b, { on: true, t: 0, x, z, dir, len, lv, bossHit: false, spark: (fx && fx.spark) || null });
    const cols = fx && fx.c ? [fx.c, fx.c2 || fx.c, fx.core || 0xffffff] : BEAM_COL;
    b.arms.forEach((arm) => arm.children.forEach((m, i) => { if (m.material && m.material.uniforms && m.material.uniforms.uCol) m.material.uniforms.uCol.value.set(cols[Math.min(i, 2)]); }));
    b.hit.clear(); b.g.visible = true; b.g.position.set(x, 2.2, z); b.g.rotation.y = dir;
    if (TG.PL.faceFlash) TG.PL.faceFlash(1.6);
    return b;
  };
  WV.beamAngle = function () { const b = WV.beam; const k = TG.clamp((b.t - BEAM.hold) / BEAM.spin, 0, 1); return b.dir + (k * k * (3 - 2 * k)) * BEAM.turns * Math.PI * 2; };
  function beamUpdate(dt, G) {
    const b = WV.beam; if (!b.on) return;
    const P = TG.PL; b.x = P.x; b.z = P.z;
    const was = b.t; b.t += dt;
    if (b.t >= BEAM.hold + BEAM.spin + BEAM.fade) { b.on = false; b.g.visible = false; return; }
    if (b.t < BEAM.hold || was >= BEAM.hold + BEAM.spin) return;

    const a0 = (() => { const k = TG.clamp((was - BEAM.hold) / BEAM.spin, 0, 1); return b.dir + (k * k * (3 - 2 * k)) * BEAM.turns * Math.PI * 2; })(), a1 = WV.beamAngle();
    const sweep = Math.abs(a1 - a0) + BEAM.half;
    const F = TG.F;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon' || u.spawnT < 0.3 || b.hit.has(u.id)) continue;
      const dx = u.x - b.x, dz = u.z - b.z, d = TG.dm.hypot(dx, dz), ur = u.r * u.scale;
      if (d > b.len + ur) continue;
      const ang = TG.dm.atan2(dx, dz), extra = TG.dm.atan2(ur, Math.max(d, 0.5));
      let hitA = false;
      for (let k = 0; k < 4 && !hitA; k++) { const rel = TG.angDiff(a0 + k * Math.PI / 2, ang); if (rel >= -BEAM.half - extra && rel <= sweep + extra) hitA = true; }
      if (!hitA) continue;
      b.hit.add(u.id); u.byBig = true; WV.beamPops++;
      G.hitUnit(u, 99, b.x, b.z, true, 3, b.spark || [0.8, 2.2, 2.4]);
    }
    const bs = F.boss;
    if (!b.bossHit && bs && bs.state === 'fight' && TG.dm.hypot(bs.x - b.x, bs.z - b.z) < b.len + bs.r * bs.scale) { b.bossHit = true; G.hitBoss(Math.round(BEAM.bossDmg * (1 + b.lv * 0.25)), bs.x, bs.z, true); }
  }
  function beamDraw() {
    const b = WV.beam; if (!b.on) return;
    const P = TG.PL, hp = P.headW;
    if (hp) b.g.position.set(hp.x, hp.y + 0.45, hp.z); else b.g.position.set(P.rx != null ? P.rx : P.x, 2.2 + (P.y || 0), P.rz != null ? P.rz : P.z);
    const grow = TG.clamp(b.t / BEAM.grow, 0, 1), e = 1 - TG.dm.ipow(1 - grow, 3);
    const end = b.t - (BEAM.hold + BEAM.spin), fade = end > 0 ? 1 - TG.clamp(end / BEAM.fade, 0, 1) : 1;
    const len = b.len * e * (0.6 + 0.4 * fade), spinning = b.t >= BEAM.hold && end <= 0;
    b.g.rotation.y = WV.beamAngle();
    for (const arm of b.arms) { arm.scale.set(fade, fade, Math.max(0.01, len)); }
    const y0 = b.g.position.y;
    if (end <= 0) for (let k = 0; k < 4; k++) { const a = WV.beamAngle() + k * Math.PI / 2; TG.FX.emit(TG.FX.CELL.glow, b.g.position.x + TG.dm.sin(a) * len, y0, b.g.position.z + TG.dm.cos(a) * len, { life: 0.08, size: 1.3, size1: 0.8, color: b.spark || [0.9, 2.2, 2.5], alpha: 0.45 }); }
    if (spinning) { for (let k = 0; k < 3; k++) if (TG.fr() < 0.9) { const a = WV.beamAngle() + ((TG.fr() * 4) | 0) * Math.PI / 2, r = TG.fra(2, b.len); TG.FX.emit(TG.FX.CELL.dot, b.g.position.x + TG.dm.sin(a) * r, y0 + TG.fra(-0.3, 0.4), b.g.position.z + TG.dm.cos(a) * r, { life: 0.25, size: 0.32, size1: 0, color: b.spark || [0.8, 2.3, 2.5] }); } }
    else if (!spinning && end <= 0 && TG.fr() < 0.7) { const a = b.dir + ((TG.fr() * 4) | 0) * Math.PI / 2; TG.FX.emit(TG.FX.CELL.sparkle, b.g.position.x + TG.dm.sin(a) * len, y0, b.g.position.z + TG.dm.cos(a) * len, { life: 0.2, size: 0.6, size1: 0, color: [1.5, 2.4, 2.5] }); }
  }


  WV.mistStart = function (x, z, R, o) {
    o = o || {};
    if (WV.mists.length >= 3) WV.mists.shift();
    const m = { x, z, R, t: 0, dur: o.dur != null ? o.dur : MIST.dur, stainDur: (o.stainDur != null ? o.stainDur : MIST.stainDur) + (TG.C && TG.C.stainAdd ? TG.C.stainAdd() : 0), dotT: 0.25, bossT: 0.25, boss: o.boss !== false, bossDmg: o.bossDmg || MIST.bossDmg, pang: !!o.pang, panged: false, dots: 0, id: id++ };
    WV.mists.push(m);
    return m;
  };

  WV.zones = function (dt, G) {
    const F = TG.F, FX = TG.FX;
    for (let i = 0; i < WV.mists.length; i++) {
      const m = WV.mists[i]; m.t += dt;
      const live = m.t < m.dur, stain = !live && m.t < m.dur + m.stainDur;
      if (!live && m.pang && !m.panged) mistPang(m, G);
      if (!live && !stain) { WV.mists.splice(i, 1); i--; continue; }
      if (stain && !MIST.floorSlow) continue;
      const k = live ? MIST.slow : MIST.stainSlow, R2 = m.R * m.R;
      let dot = false;
      const bk = TG.C && TG.C.brightK ? TG.C.brightK() : 1;
      if (live) { m.dotT -= dt; if (m.dotT <= 0) { m.dotT += MIST.dot / bk; dot = true; } }
      for (const u of F.list) {
        if (u.state !== 'live' || u.kind === 'cocoon') continue;
        if (TG.dm.ipow((u.x - m.x), 2) + TG.dm.ipow((u.z - m.z), 2) > R2) continue;
        u.slowK *= k;
        if (live) {
          u.mistT = 0.12;
          if (bk > 1 && TG.fr() < 0.08 * (bk - 1)) FX.emit(FX.CELL.sparkle, u.x + TG.fra(-0.4, 0.4), u.y + TG.fra(0.8, 1.6) * u.scale, u.z, { vy: 1.5, life: 0.3, size: 0.4, size1: 0, color: [2.4, 2.2, 2.6] });
          if (dot && u.spawnT >= 0.3) {
            m.dots++; WV.mistDots++; const was = u.byBig; u.byBig = true; const r = G.hitUnit(u, MIST.dmg, u.x, u.z, true, 0, [1.8, 1.2, 2.6]); if (r !== 'pop' && r !== 'convert') u.byBig = was;
          }
        } else u.stainT = 0.12;
      }
      const b = F.boss;
      if (b && b.state === 'fight' && TG.dm.hypot(b.x - m.x, b.z - m.z) < m.R + b.r * b.scale) {
        b.slowK = Math.min(b.slowK, Math.max(0.7, k));
        if (live && m.boss) { m.bossT -= dt; if (m.bossT <= 0) { m.bossT += MIST.bossEvery; WV.mistBoss++; G.hitBoss(m.bossDmg, b.x, b.z, true, 1); } }
      }
    }
  };


  function mistPang(m, G) {
    m.panged = true; WV.mistPangs = (WV.mistPangs || 0) + 1;
    const F = TG.F, FX = TG.FX, R2 = m.R * m.R; let n = 0;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon' || u.spawnT < 0.3) continue;
      if (TG.dm.ipow((u.x - m.x), 2) + TG.dm.ipow((u.z - m.z), 2) > R2) continue;
      if (u.kind === 'echo') u.shield = false;
      const was = u.byBig; u.byBig = true; const r = G.hitUnit(u, 99, u.x, u.z, true, 3, [1.8, 1.2, 2.6]); if (r !== 'pop' && r !== 'convert') u.byBig = was; else n++;
      FX.emit(FX.CELL.star, u.x, u.y + 1.2 * u.scale, u.z, { vy: 3, life: 0.45, size: 0.7, size1: 0, color: [2.2, 1.5, 2.6], rot: 0, vrot: 6 });
    }
    WV.mistPangPops = (WV.mistPangPops || 0) + n;
    FX.text('팡!', m.x, 4.4, m.z, 'cheer'); FX.ring(m.x, m.z, { r0: 0.8, r1: m.R, dur: 0.4, color: 0xa46bff, width: 0.16, hdr: 1.3 }); FX.ring(m.x, m.z, { r0: 0.6, r1: m.R * 0.8, dur: 0.45, color: 0xfff0a8, width: 0.1, delay: 0.06, hdr: 1.25, alpha: 0.8 });
    FX.shake(0.15); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.24); TG.A.play('sfx_pop', { rate: 1.3, gain: 0.6 }); TG.A.syn('rescue');
  }
  function mistDraw(dt, t) {
    for (let i = 0; i < WV.mistPool.length; i++) {
      const mesh = WV.mistPool[i], m = WV.mists[i];
      if (!m) { mesh.visible = false; continue; }
      const live = m.t < m.dur, u = mesh.material.uniforms, left = m.dur + m.stainDur - m.t;
      const grow = TG.clamp(m.t / 0.35, 0, 1), e = 1 - TG.dm.ipow(1 - grow, 3);
      mesh.visible = true; mesh.position.set(m.x, 0.065 + i * 0.002, m.z); mesh.scale.set(m.R * e, m.R * e, 1);

      u.uT.value = t; u.uA.value = (live ? 0.96 : 0.88) * Math.min(1, left / 0.6) * Math.min(1, m.t / 0.08);
      u.uSeed.value = (m.id * 7.31) % 10; u.uStain.value = live ? 0 : TG.clamp((m.t - m.dur) / 0.4, 0, 1);
      u.uCol.value.set(0x7d3fe6);
      if (live) for (let k = 0; k < 3; k++) if (TG.fr() < 0.8) { const a = TG.fr() * 6.283, r = Math.sqrt(TG.fr()) * m.R * 0.95, drop = TG.fr() < 0.45; TG.FX.emit(drop ? TG.FX.CELL.drop : TG.fr() < 0.5 ? TG.FX.CELL.puff : TG.FX.CELL.star, m.x + TG.dm.sin(a) * r, drop ? 0.2 : 0.3 + TG.fr() * 1.2, m.z + TG.dm.cos(a) * r, drop ? { vy: TG.fra(3, 6), life: TG.fra(0.4, 0.7), size: TG.fra(0.35, 0.6), size1: 0.3, color: [1.0, 0.5, 2.1], grav: 11, rot: 0 } : { vy: TG.fra(0.6, 1.6), life: TG.fra(0.5, 0.9), size: TG.fra(0.5, 0.9), size1: 0.15, color: [1.4, 0.9, 2.3], alpha: 0.55, rot: TG.fra(0, 3), vrot: 3 }); }
    }
  }


  WV.update = function (dt, G) {
    for (let i = 0; i < WV.pending.length; i++) {
      const p = WV.pending[i]; p.t -= dt;
      if (p.t <= 0) { if (p.bolt) launchBolt(p.dir, p.level); else if (p.h4) TG.H4.launch(p); else launch(p.dir, p.level, p); WV.pending.splice(i, 1); i--; }
    }
    beamUpdate(dt, G);
    boltUpdate(dt, G);
    if (TG.H4) TG.H4.update(dt, G);
    const F = TG.F;
    for (const w of WV.pool) {
      if (!w.on) continue;
      const L = w.L;
      w.t += dt; w.pr = w.r;
      w.r = 0.5 + L.speed * w.t * (1 - Math.min(0.35, w.t * 0.3));
      if (w.r >= L.range) { w.done = true; if (!w.echoed && L.echo && !w.isEcho) { w.echoed = true; launchEcho(w); } }
      if (w.done) {
        if (!w.flowered) {
          w.flowered = true;
          if (w.st && w.st.flowers && TG.FL) for (const k of [0.9, 0.7, 0.5]) { if (TG.FL.add(w.x + TG.dm.sin(w.dir) * w.r * k, w.z + TG.dm.cos(w.dir) * w.r * k, false)) { WV.flowers = (WV.flowers || 0) + 1; break; } }
        }
        w.fade -= dt * 7; if (w.fade <= 0) { w.on = false; w.g.visible = false; } continue;
      }

      for (const u of F.list) {
        if (u.state !== 'live' || w.hit.has(u.id) || u.spawnT < 0.3 || u.kind === 'cocoon') continue;
        const dx = u.x - w.x, dz = u.z - w.z, d = TG.dm.hypot(dx, dz);
        const ur = u.r * u.scale;
        if (Math.abs(d - w.r) > L.band * 0.5 + ur) continue;
        const ang = Math.abs(TG.angDiff(w.dir, TG.dm.atan2(dx, dz)));
        if (ang > L.half + TG.dm.atan2(ur, Math.max(d, 0.5))) continue;
        w.hit.add(u.id);
        if (w.st && w.st.shout) { shoutHit(w, u, G); break; }
        const r = G.hitUnit(u, L.dmg * (w.dmgK || 1) * (L.nearK && d <= L.nearR ? L.nearK : 1), w.x, w.z, false, w.level, w.st && w.st.spark ? [w.st.spark[0] * 0.9, w.st.spark[1] * 0.9, w.st.spark[2] * 0.9] : undefined);
        if ((r === 'pop' || r === 'convert') && TG.heroId === 'sefo') TG.C.onWavePop(w);
        if (L.stars && w.hit.size === 1 && !w.isEcho) starBurst(w, u, G);
      }
      const b = F.boss;
      if (b && b.state === 'fight' && !w.hit.has('boss') && !w.done) {
        const dx = b.x - w.x, dz = b.z - w.z, d = TG.dm.hypot(dx, dz), br = b.r * b.scale;
        if (Math.abs(d - w.r) < L.band * 0.5 + br) {
          const ang = Math.abs(TG.angDiff(w.dir, TG.dm.atan2(dx, dz)));
          if (ang < L.half + TG.dm.atan2(br, Math.max(d, 0.5))) { w.hit.add('boss'); G.hitBoss((L.bossDmg != null ? L.bossDmg : L.dmg) * (w.dmgK || 1), w.x + TG.dm.sin(w.dir) * w.r, w.z + TG.dm.cos(w.dir) * w.r, false, w.level); if (w.st && w.st.shout) { WV.shoutHits++; w.done = true; if (L.bossStun && !w.noStun && !(b.shoutCd > 0)) { TG.C.bossStuns++; b.shoutT = L.bossStun; b.shoutCd = TG.C.NUM.stunBossEvery; } } }
        }
      }
    }
  };


  WV.draw = function (al, dt, t) {
    beamDraw();
    boltDraw(al);
    mistDraw(dt || 0, t || 0);
    if (TG.H4) TG.H4.draw(al, dt || 0, t || 0);
    for (const w of WV.pool) {
      if (!w.on) continue;
      const L = w.L, r = TG.lerp(w.pr, w.r, al), st = w.st || DEF_STYLE;
      const grow = 0.55 + Math.min(1, r / L.range) * 0.45;
      const shout = !!st.shout;
      w.parts.forEach((m, k) => {
        const rr = Math.max(0.3, r - k * (shout ? 0.55 : 1.05));
        const hh = L.h * 0.58 * grow * (1 - k * 0.2) * (shout ? 0.28 : 1) * (w.drop ? (w.big ? 1.0 : 0.72) : 1) * (w.isEcho ? 0.85 : 1);
        m.scale.set(rr, hh, rr);
        m.material.uniforms.uA.value = (shout ? [1, 0.6, 0][k] : 1 - k * 0.22) * w.fade * (w.t < 0.04 ? w.t / 0.04 : 1);
      });

      if (TG.fr() < 0.5) {
        const side = TG.fr() < 0.5 ? -1 : 1, a = w.dir + side * L.half * 0.85;
        const cell = st.pixel ? TG.FX.CELL.dot : st.stars ? TG.FX.CELL.star : st.flowers && TG.fr() < 0.4 ? TG.FX.CELL.flower : TG.FX.CELL.sparkle;
        TG.FX.emit(cell, w.x + TG.dm.sin(a) * r, 1.1 + TG.fra(-0.3, 0.3), w.z + TG.dm.cos(a) * r, { life: st.stars ? 0.3 : 0.22, size: st.pixel ? 0.3 : st.stars ? 0.34 : 0.4, size1: 0, color: st.spark, rot: 0, vrot: st.stars ? 6 : 0 });
        if (st.stars && TG.fr() < 0.6) { const a2 = w.dir + TG.fra(-1, 1) * L.half * 0.7; TG.FX.emit(TG.FX.CELL.star, w.x + TG.dm.sin(a2) * r, 1.0 + TG.fra(0, 0.6), w.z + TG.dm.cos(a2) * r, { vy: TG.fra(0.5, 1.5), life: 0.35, size: 0.26, size1: 0, color: [1.6, 1.1, 2.5], rot: TG.fra(0, 3), vrot: 4 }); }
      }
    }
  };
})();
