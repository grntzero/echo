
























(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const H4 = (TG.H4 = {});
  const is = (id) => TG.heroId === id;
  const cl = (id) => (TG.C && TG.C.hlv ? TG.C.hlv(id) : 0);
  const G = () => TG.G, P = () => TG.PL;
  const hy = (x, z) => TG.dm.hypot(x, z);

  const N = H4.N = {
    ball: { rangeK: 8.5 / 8.2, cdK: 1.15, spd: 13, r: 0.6, rBig: 0.95, bigK: 2, bossK: 1.0, resetT: 1.5, twinN: [0, 1, 2, 2], twinK: [0, 0.5, 0.5, 0.75], twinSpread: 0.3, clapR: [0, 2.5, 3, 3.5] },
    konda: { rangeK: 6.5 / 8.2, cdK: 0.5 / 0.42, spd: 2 * 6.5 / 0.45, r: 0.7, bossK: 0.8, farAdd: [0, 1, 2, 3], tailK: [1, 1.25, 1.5, 1.75] },
    fan: { rangeK: 0.8, halfK: 1.5, halfMax: 1.6, bossK: 1.6, nearR: 3.0, nearK: [1, 1.2, 1.35, 1.5] },
    balloon: { rangeK: 10 / 8.2, rangeMax: 14, cdK: 1.0, flight: 0.35, flightMin: 0.18, flightFull: 6, h: 2.5, track: 1.5, near: 2, far: 6, rNear: 1.8, rMid: 1.8, rFar: 2.3, bossK: 1.2, bigAdd: 0.3, rMax: 3.2, twiceK: [0, 0.5, 0.65, 0.8], twiceT: 0.3, lane: 0.5 },
    chute: { R: 9, beat: 0.5, n: 3, dmg: 2, boss: 4, noHurt: 1.7, fold: 2.1 },
    star: { ahead: 5, R: 5, inner: 0.55, draw: 0.8, outer: 2, outerDmg: 3, bossR: 15, boss: 12, noHurt: 2.2, sparkT: [0, 1.5, 2, 2.5], sparkEvery: 0.5, sparkBoss: 0.5, sparkBossMax: 2.5 },
    sunny: { start: 4, beat: 0.6, dmg: 1, boss: 2, longN: [4, 5, 5, 6], beat3: 0.55, start3: 2, starT: [0, 1, 1.5, 2], starR: 2 },
    prank: { ring: 5, uses: 3, uses3: 4, trig: 2.5, splash: 3, dmg: 3, cd: 0.8, life: 6, endR: 3.5, endDmg: 3, bossHit: 2, bossEnd: 1, bossCap: 12, canN: [4, 5, 5, 6] },
    trait: { hopStill: 0.25, hopT: 0.6, hopK: 1.2, mornT: 6, mornK: 1.12, skateK: 1.08 },
    echo: { n: 5, k: 1.2, push: 1.5 },
    ride: { R: 9, n: 3, gap: 0.4, rays: 8, lane: 1.3, spd: 22, dmg: 2, boss: 4, push: 1.5, core: 3.2, coreDmg: 2, noHurt: 1.7 },
  };
  let S = null;
  function fresh() {
    return { balls: [], kondas: [], balloons: [], cnt: 0, lastFire: -9, chute: null, star: null, sun: null, prank: null, cans: [], sunStars: [], starG: 0,
      segKey: null, coatN: 0, hopStill: 0, hopT: 0, mornT: 0, wasMove: false, echoSeq: 0, echoW: [], ride: null, deckT: -1,
      n: { ball: 0, ballHits: 0, bigBalls: 0, twin: 0, claps: 0, konda: 0, kondaOut: 0, kondaBack: 0, balloon: 0, splash: 0, splashHits: 0, far: 0, twice: 0, flaps: 0, flapHits: 0, starPops: 0, starOuter: 0, sparkHits: 0, sunBeats: 0, sunHits: 0, sunPops: 0, sunStars: 0, canTrig: 0, canHits: 0, canEnd: 0, coat: 0, hop: 0, morn: 0, echo5: 0, echoPush: 0, ridePulses: 0, rideHits: 0, rideCore: 0, boss: { chute: 0, star: 0, sun: 0, prank: 0, ride: 0 } } };
  }
  S = fresh();
  H4.reset = function () { S = fresh(); if (TG.PL) TG.PL.traitK = 1; hideAll(); if (TG.H5) TG.H5.reset(); };
  H4.state = () => JSON.parse(JSON.stringify({ n: S.n, coatN: S.coatN, cnt: S.cnt, hopT: +S.hopT.toFixed(2), mornT: +S.mornT.toFixed(2), traitK: TG.PL ? TG.PL.traitK : 1, balls: S.balls.length, kondas: S.kondas.length, balloons: S.balloons.length, cans: S.cans.map((c) => c.uses), chute: !!S.chute, star: !!S.star, sun: !!S.sun, prank: !!S.prank, echoSeq: S.echoSeq, ride: !!S.ride }));


  H4.stat = function (o, B, level, m, k) {
    if (TG.H5 && TG.H5.stat(o, B, level, m, k)) return;
    const h = TG.hero && TG.hero.style && TG.hero.style.h4;
    if (h === 'ball') { const b = N.ball; o.range = B.range * b.rangeK * k; o.cd *= b.cdK; o.bossDmg = B.dmg * b.bossK; o.r = b.r + m.size * 0.08; o.spd = b.spd; }
    else if (h === 'konda') { const q = N.konda; o.range = B.range * q.rangeK * k + q.farAdd[cl('a_far')]; o.cd *= q.cdK; o.bossDmg = B.dmg * q.bossK; o.r = q.r + m.size * 0.06; o.tailK = q.tailK[cl('a_tail')]; o.spd = q.spd; }
    else if (h === 'fan') { const f = N.fan; o.range *= f.rangeK; o.half = Math.min(f.halfMax, o.half * f.halfK); o.bossDmg = B.dmg * f.bossK; const nl = cl('h_near'); if (nl) { o.nearK = f.nearK[nl]; o.nearR = f.nearR; } }
    else if (h === 'balloon') { const q = N.balloon; o.range = Math.min(q.rangeMax, B.range * q.rangeK * k); o.cd *= q.cdK; o.bossDmg = B.dmg * q.bossK; o.bigAdd = q.bigAdd * cl('d_big'); o.twiceK = q.twiceK[cl('d_twice')]; }
  };
  H4.statEnd = function (o) { if (TG.hero && TG.hero.style && TG.hero.style.h4 === 'echo') return; o.cd = Math.max(0.24, o.cd); };


  H4.fire = function (dir, level, n) {
    const h = TG.hero.style.h4, g = G(), p = P(), FX = TG.FX;
    if (TG.H5 && TG.H5.fire(h, dir, level, n)) return;
    if (h === 'ball') {
      if (g.time - S.lastFire > N.ball.resetT) S.cnt = 0;
      S.lastFire = g.time; S.cnt = S.cnt % 3 + 1;
      const big = S.cnt === 3;
      FX.text(['하나', '둘', '셋!'][S.cnt - 1], p.x, 3.9, p.z, big ? 'cheer' : 'word');
      for (let i = 0; i < n; i++) {
        const d0 = dir + (i / n) * Math.PI * 2;
        WV().pending.push({ t: 0.05, dir: d0, level, h4: 'ball', big });
        const tl = cl('r_twin');
        if (big && tl) for (let j = 1; j <= N.ball.twinN[tl]; j++) { const side = j % 2 ? 1 : -1; WV().pending.push({ t: 0.08, dir: d0 + side * N.ball.twinSpread * Math.ceil(j / 2), level, h4: 'ball', small: true, dmgK: N.ball.twinK[tl] }); S.n.twin++; }
      }
      if (big) {
        clap(p.x, p.z);
        const cr = N.ball.clapR[cl('r_clap')];
        if (cr) { S.n.claps++; for (const u of TG.F.list) { if (u.state !== 'live' || u.kind === 'cocoon' || u.spawnT < 0.3) continue; if (hy(u.x - p.x, u.z - p.z) <= cr + u.r * u.scale) g.hitUnit(u, 1, p.x, p.z, true, 0, [1.2, 1.8, 2.6]); } FX.ring(p.x, p.z, { r0: 0.6, r1: cr, dur: 0.3, color: 0xffd23f, width: 0.2, hdr: 1.3 }); }
      }
      TG.A.syn('h4roll', { level, big }); if (level >= 2) TG.FX.shake(0.08 + level * 0.03);
      return;
    }
    if (h === 'konda') {
      for (let i = 0; i < n; i++) WV().pending.push({ t: 0.04, dir: dir + (i / n) * Math.PI * 2, level, h4: 'konda' });
      TG.A.syn('h4slide', { level }); return;
    }
    if (h === 'balloon') {
      for (let i = 0; i < n; i++) WV().pending.push({ t: 0.05, dir: dir + (i / n) * Math.PI * 2, level, h4: 'balloon' });
      TG.A.syn('h4toss', { level }); return;
    }
    if (h === 'echo') {
      const dun = TG.F && TG.F.rule && TG.F.rule.echo5;
      let five = false;
      if (!dun) { S.echoSeq++; five = S.echoSeq % N.echo.n === 0; }
      for (let i = 0; i < n; i++) { const q = { t: 0.05, dir: dir + (i / n) * Math.PI * 2, level }; if (five) { q.dmgK = N.echo.k; S.echoW.push({ q, w: null, id: null, seen: new Set(), life: 3 }); } WV().pending.push(q); }
      TG.A.wave(level); TG.A.syn('h4skate', { level });
      if (five) { S.n.echo5++; FX.text('잔향!', p.x, 3.4, p.z, 'cheer'); FX.ring(p.x, p.z, { r0: 0.6, r1: 3.2, dur: 0.4, color: 0xff7a2e, width: 0.24, hdr: 1.3 }); TG.A.syn('h4echo'); }
      if (level >= 2) { TG.FX.shake(0.12 + level * 0.05); TG.FX.punch(0.015 * level); }
      return;
    }
  };

  function echoUpdate(dt) {
    const byId = {}; for (const u of TG.F.list) byId[u.id] = u;
    const p = P(), push = N.echo.push;
    S.echoW = S.echoW.filter((e) => {
      e.life -= dt; if (e.life <= 0) return false;
      if (!e.w) {
        if (WV().pending.indexOf(e.q) >= 0) return true;
        e.w = WV().pool.find((w) => w.on && !w.done && w.dir === e.q.dir && w.t < 0.1) || null; if (!e.w) return false; e.id = e.w.id;
        e.w.parts.forEach((m) => { const U = m.material.uniforms; U.uOut.value.set(0xff5a14); U.uIn.value.set(0xffe2a8); U.uGold.value = 1; });
      }
      if (e.w.id !== e.id) return false;
      for (const k of e.w.hit) { if (k === 'boss' || e.seen.has(k)) continue; e.seen.add(k); const u = byId[k]; if (!u || u.state !== 'live' || u.kind === 'cocoon') continue; const ax = u.x - p.x, az = u.z - p.z, al = hy(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; S.n.echoPush++; }
      return !e.w.done && e.w.on;
    });
  }
  const WV = () => TG.WV;
  function clap(x, z) { const FX = TG.FX; FX.text('짝!', x + 1.2, 4.4, z, 'cheer'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; FX.emit(FX.CELL.sparkle, x + TG.dm.sin(a) * 0.8, 2.6, z + TG.dm.cos(a) * 0.8, { vx: TG.dm.sin(a) * 4, vy: 2, vz: TG.dm.cos(a) * 4, life: 0.3, size: 0.4, size1: 0, color: [2.5, 2.1, 0.7] }); } TG.A.syn('h4clap'); }


  function segHit(ax, az, bx, bz, ux, uz, rr) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-6; let k = ((ux - ax) * dx + (uz - az) * dz) / l2; k = TG.clamp(k, 0, 1); const cx = ax + dx * k - ux, cz = az + dz * k - uz; return cx * cx + cz * cz <= rr * rr; }
  const live = (u) => u.state === 'live' && u.kind !== 'cocoon' && u.spawnT >= 0.3;


  H4.launch = function (q) {
    if (TG.H5 && TG.H5.launch(q)) return;
    const p = P(), L = WV().stat(q.level), dk = q.dmgK || 1;
    if (q.h4 === 'ball') {
      const r = q.big ? N.ball.rBig + (L.r - N.ball.r) : q.small ? L.r * 0.7 : L.r, mk = q.big ? N.ball.bigK : 1;
      const ox = p.x + TG.dm.sin(q.dir) * 0.45, oz = p.z + TG.dm.cos(q.dir) * 0.45;
      S.balls.push({ x: ox, z: oz, px: ox, pz: oz, dir: q.dir, level: q.level, range: L.range * (q.small ? 0.8 : 1), spd: L.spd || N.ball.spd, trav: 0, r, dmg: L.dmg * mk * dk, bossDmg: L.bossDmg * mk * dk, hit: new Set(), done: false, fade: 1, t: 0, big: !!q.big, small: !!q.small, roll: 0 });
      S.n.ball++; if (q.big) S.n.bigBalls++;
    } else if (q.h4 === 'konda') {
      S.kondas.push({ x: p.x, z: p.z, px: p.x, pz: p.z, dir: q.dir, level: q.level, range: L.range, spd: L.spd || N.konda.spd, trav: 0, out: true, r: L.r, dmg: L.dmg * dk, backDmg: L.dmg * dk * (L.tailK || 1), bossDmg: L.bossDmg * dk, bossBack: L.bossDmg * dk * (L.tailK || 1), hitO: new Set(), hitB: new Set(), bossO: false, bossB: false, done: false, t: 0, fade: 1 });
      S.n.konda++;
    } else if (q.h4 === 'balloon') {
      const B = N.balloon, sn = TG.dm.sin(q.dir), cs = TG.dm.cos(q.dir), ox = p.x + sn * 0.5, oz = p.z + cs * 0.5;
      let best = null, ba = L.range, bossT = false;
      for (const u of TG.F.list) { if (!live(u)) continue; const dx = u.x - p.x, dz = u.z - p.z, along = dx * sn + dz * cs, perp = Math.abs(dx * cs - dz * sn); if (along <= 0 || along > ba || perp > u.r * u.scale + B.lane) continue; if (along < ba - 1e-9 || (best && Math.abs(along - ba) <= 1e-9 && u.id < best.id)) { ba = along; best = u; } }
      const bs = TG.F.boss;
      if (bs && bs.state === 'fight') { const dx = bs.x - p.x, dz = bs.z - p.z, along = dx * sn + dz * cs - bs.r * bs.scale * 0.6, perp = Math.abs(dx * cs - dz * sn); if (along > 0 && along < ba && perp < bs.r * bs.scale + B.lane) { ba = along; best = null; bossT = true; } }
      let tx = best ? best.x : p.x + sn * ba, tz = best ? best.z : p.z + cs * ba;
      tx = TG.clamp(tx, -TG.AR.bx, TG.AR.bx); tz = TG.clamp(tz, -TG.AR.bz, TG.AR.bz);
      const fl = Math.max(B.flightMin, B.flight * Math.min(1, hy(tx - ox, tz - oz) / B.flightFull));
      S.balloons.push({ fl, ox, oz, tx, tz, t0x: tx, t0z: tz, u: best, x: ox, z: oz, px: ox, pz: oz, t: 0, level: q.level, dmg: L.dmg * dk, bossDmg: L.bossDmg * dk, bigAdd: L.bigAdd || 0, twiceK: L.twiceK || 0, done: false, boss: bossT });
      S.n.balloon++;
    }
  };


  H4.update = function (dt, g) {
    if (S.echoW.length) echoUpdate(dt);
    if (TG.H5) TG.H5.update(dt, g);
    if (!S.balls.length && !S.kondas.length && !S.balloons.length) return;
    const F = TG.F, bs = F.boss && F.boss.state === 'fight' ? F.boss : null, FX = TG.FX;
    for (let i = 0; i < S.balls.length; i++) {
      const b = S.balls[i]; b.t += dt;
      if (b.done) { b.fade -= dt * 6; if (b.fade <= 0) { S.balls.splice(i, 1); i--; } continue; }
      const st = b.spd * dt; b.px = b.x; b.pz = b.z; b.x += TG.dm.sin(b.dir) * st; b.z += TG.dm.cos(b.dir) * st; b.trav += st; b.roll += st;
      for (const u of F.list) { if (!live(u) || b.hit.has(u.id)) continue; if (!segHit(b.px, b.pz, b.x, b.z, u.x, u.z, u.r * u.scale + b.r)) continue; b.hit.add(u.id); S.n.ballHits++; g.hitUnit(u, b.dmg, b.px, b.pz, false, b.level, b.big ? [2.5, 2.0, 0.8] : [0.9, 1.5, 2.6]); }
      if (bs && !b.hit.has('boss') && segHit(b.px, b.pz, b.x, b.z, bs.x, bs.z, bs.r * bs.scale * 0.9 + b.r)) { b.hit.add('boss'); g.hitBoss(b.bossDmg, b.x, b.z, false, b.level); }
      if (b.trav >= b.range || Math.abs(b.x) > TG.AR.bx + 0.6 || Math.abs(b.z) > TG.AR.bz + 0.6) { b.done = true; FX.emit(FX.CELL.ring, b.x, 0.3, b.z, { life: 0.3, size: 0.4, size1: 1.8, color: [0.9, 1.5, 2.6], alpha: 0.7 }); FX.text('통', b.x, 1.8, b.z, 'echo'); }
    }
    const p = P();
    for (let i = 0; i < S.kondas.length; i++) {
      const k = S.kondas[i]; k.t += dt;
      if (k.done) { k.fade -= dt * 8; if (k.fade <= 0) { S.kondas.splice(i, 1); i--; } continue; }
      k.px = k.x; k.pz = k.z;
      let st = k.spd * dt;
      if (k.out) { k.x += TG.dm.sin(k.dir) * st; k.z += TG.dm.cos(k.dir) * st; k.trav += st; if (k.trav >= k.range) { k.out = false; FX.text('휙', k.x, 2.2, k.z, 'echo'); } }
      else { const dx = p.x - k.x, dz = p.z - k.z, d = hy(dx, dz); if (d <= st + 0.5) { k.x = p.x; k.z = p.z; k.done = true; } else { k.x += dx / d * st; k.z += dz / d * st; k.dir = TG.dm.atan2(-dx, -dz); } }
      const hs = k.out ? k.hitO : k.hitB, dmg = k.out ? k.dmg : k.backDmg;
      for (const u of F.list) { if (!live(u) || hs.has(u.id)) continue; if (!segHit(k.px, k.pz, k.x, k.z, u.x, u.z, u.r * u.scale + k.r)) continue; hs.add(u.id); if (k.out) S.n.kondaOut++; else S.n.kondaBack++; g.hitUnit(u, dmg, p.x, p.z, false, k.level, [2.5, 1.1, 1.8]);   FX.text('톡', u.x, u.y + 2.0, u.z, 'echo'); }
      if (bs) { const key = k.out ? 'bossO' : 'bossB'; if (!k[key] && segHit(k.px, k.pz, k.x, k.z, bs.x, bs.z, bs.r * bs.scale * 0.9 + k.r)) { k[key] = true; g.hitBoss(k.out ? k.bossDmg : k.bossBack, k.x, k.z, false, k.level); } }
      if (k.done) { FX.text('쏙', p.x, 3.4, p.z, 'echo'); }
    }
    for (let i = 0; i < S.balloons.length; i++) {
      const b = S.balloons[i]; b.t += dt; b.px = b.x; b.pz = b.z;
      if (b.done) { S.balloons.splice(i, 1); i--; continue; }
      if (b.u && b.u.state === 'live') { const B = N.balloon; let tx = b.u.x, tz = b.u.z; const dx = tx - b.t0x, dz = tz - b.t0z, d = hy(dx, dz); if (d > B.track) { tx = b.t0x + dx / d * B.track; tz = b.t0z + dz / d * B.track; } b.tx = tx; b.tz = tz; }
      const k = Math.min(1, b.t / b.fl); b.x = TG.lerp(b.ox, b.tx, k); b.z = TG.lerp(b.oz, b.tz, k);
      if (k >= 1) { b.done = true; splash(b, g, 1); if (b.twiceK > 0) { const bb = b; S.n.twice++; g.after(Math.round(N.balloon.twiceT * 60), () => { if (g.phase === 'floor' || g.phase === 'boss') splash(bb, g, bb.twiceK, true); }); } }
    }
  };
  function splash(b, g, k, second) {
    const B = N.balloon, F = TG.F, FX = TG.FX, fly = hy(b.tx - b.ox, b.tz - b.oz);
    let R = (fly < B.near ? B.rNear : fly <= B.far ? B.rMid : B.rFar) + b.bigAdd; R = Math.min(B.rMax, R); if (second) R *= 0.75;
    if (!second) { S.n.splash++; if (fly > B.far) { S.n.far++; FX.text('킥킥!', b.tx, 3.0, b.tz, 'cheer'); } }
    for (const u of F.list) { if (!live(u)) continue; if (hy(u.x - b.tx, u.z - b.tz) > R + u.r * u.scale) continue; S.n.splashHits++; const pp = P(); g.hitUnit(u, b.dmg * k, pp.x, pp.z, !!second, b.level, [1.6, 2.5, 0.6]); }
    const bs = F.boss; if (bs && bs.state === 'fight' && hy(bs.x - b.tx, bs.z - b.tz) < R + bs.r * bs.scale) g.hitBoss(b.bossDmg * k, b.tx, b.tz, !!second, b.level);
    FX.ring(b.tx, b.tz, { r0: 0.3, r1: R, dur: 0.3, color: 0xb8f23a, width: 0.2, hdr: 1.3, alpha: 0.9 });
    const nn = Math.max(3, Math.round((second ? 5 : 9) * FX.thin()));
    for (let i = 0; i < nn; i++) { const a = i / nn * 6.283 + TG.fra(-0.2, 0.2), sp = TG.fra(2, 4.5) * R / 1.8; FX.emit(FX.CELL.drop, b.tx, 0.4, b.tz, { vx: TG.dm.sin(a) * sp, vy: TG.fra(3, 6), vz: TG.dm.cos(a) * sp, life: 0.5, size: 0.4, size1: 0.2, color: [1.4, 2.4, 0.7], grav: 12, rot: 0 }); }
    TG.A.syn('h4splash', { big: R > 2 });
  }


  const LVK = (lv) => 1 + lv * 0.25;
  const bigHit = (g, u, dmg, x, z, lvl, tint) => { if (u.kind === 'echo') u.shield = false; const was = u.byBig; u.byBig = true; const r = g.hitUnit(u, dmg, x, z, true, lvl, tint); if (r !== 'pop' && r !== 'convert') u.byBig = was; return r; };
  H4.BIG = {
    parachute(x, z, pow, lv, g) {
      const p = P(), FX = TG.FX, R = (N.chute.R + cl('r_chute')) * pow;
      S.chute = { x, z, R, t: 0, k: 0, lv, open: 0 };
      p.noHurt = Math.max(p.noHurt, N.chute.noHurt);
      FX.hitstop(50); FX.punch(0.04); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.22);
      FX.text('짝짝!', x, 4.6, z, 'cheer'); TG.A.syn('h4clap'); TG.A.syn('h4clap', { delay: 0.16 }); TG.A.play('sfx_big', { gain: 0.55, rate: 1.2 });
      FX.ring(x, z, { r0: 0.8, r1: R, dur: 0.55, color: 0x3d7bff, width: 0.12, hdr: 1.3 });
      FX.dust(x, z, 10, 1.3);
      TG.AS.onBig(x, z, g);
      return true;
    },
    star(x, z, pow, lv, g) {
      const p = P(), FX = TG.FX, dir = g.fireOn ? g.fireDir : g.faceDir, Sx = N.star;
      let cx = x + TG.dm.sin(dir) * Sx.ahead, cz = z + TG.dm.cos(dir) * Sx.ahead;
      cx = TG.clamp(cx, -TG.AR.bx + 1, TG.AR.bx - 1); cz = TG.clamp(cz, -TG.AR.bz + 1, TG.AR.bz - 1);
      const R = Sx.R * pow, verts = [];
      for (let i = 0; i < 10; i++) { const a = dir + i * Math.PI / 5, q = i % 2 ? R * Sx.inner : R; verts.push([cx + TG.dm.sin(a) * q, cz + TG.dm.cos(a) * q]); }
      S.star = { cx, cz, R, dir, verts, t: 0, popped: false, lv, spark: Sx.sparkT[cl('a_spark')], sparkAcc: 0, sparkBoss: 0 };
      p.noHurt = Math.max(p.noHurt, Sx.noHurt);
      FX.hitstop(40); FX.punch(0.03); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.2);
      FX.text('뿅!', x, 4.4, z, 'word'); TG.A.syn('h4slide', { level: 3 });
      TG.AS.onBig(x, z, g);
      return true;
    },
    sunny(x, z, pow, lv, g) {
      const FX = TG.FX, ln = cl('h_long'), Su = N.sunny, three = ln >= 3;
      S.sun = { t: 0, k: 0, n: Su.longN[ln], beat: three ? Su.beat3 : Su.beat, lv, pow, x, z, starT: Su.starT[cl('h_star')] };
      const bs = TG.F.boss; if (bs && bs.state === 'fight') { const d = Math.round((three ? Su.start3 : Su.start) * LVK(lv)); S.n.boss.sun += d; g.hitBoss(d, bs.x, bs.z, true); }
      FX.text('쨍!', x, 4.6, z, 'cheer'); TG.A.syn('h4bell', { chord: 1 });
      TG.R.bloomPulse = Math.max(TG.R.bloomPulse, TG.G.settings && TG.G.settings.shake === false ? 0.15 : 0.28);
      edgeGlow();
      TG.AS.onBig(x, z, g);
      return true;
    },
    prank(x, z, pow, lv, g) {
      const p = P(), FX = TG.FX, Pr = N.prank, cn = Pr.canN[cl('d_can')], uses = cl('d_can') >= 3 ? Pr.uses3 : Pr.uses, dir = g.fireOn ? g.fireDir : g.faceDir;
      S.cans = [];
      for (let i = 0; i < cn; i++) { const a = dir + Math.PI / 4 + i * Math.PI * 2 / cn; const cx = TG.clamp(x + TG.dm.sin(a) * Pr.ring * pow, -TG.AR.bx + 0.6, TG.AR.bx - 0.6), cz = TG.clamp(z + TG.dm.cos(a) * Pr.ring * pow, -TG.AR.bz + 0.6, TG.AR.bz - 0.6); S.cans.push({ x: cx, z: cz, uses, max: uses, cd: 0.35, pop: 0, t: 0, i }); }
      S.prank = { t: 0, lv, bossSum: 0, cap: Math.round(Pr.bossCap * LVK(lv)), pow };
      FX.text('킥킥!', x, 4.4, z, 'cheer'); TG.A.syn('h4giggle'); TG.A.syn('h4boing', { delay: 0.1 });
      FX.hitstop(40); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.2);
      for (const c of S.cans) FX.ring(c.x, c.z, { r0: 0.3, r1: 1.4, dur: 0.35, color: 0xb8f23a, width: 0.22, hdr: 1.3 });
      TG.AS.onBig(x, z, g);
      return true;
    },
    ride(x, z, pow, lv, g) {
      const p = P(), FX = TG.FX, Rd = N.ride, dir = g.fireOn ? g.fireDir : g.faceDir;
      S.ride = { x, z, R: Rd.R * pow, t: 0, k: 0, lv, dir, pulses: [] }; S.deckT = 0;
      p.noHurt = Math.max(p.noHurt, Rd.noHurt);
      FX.hitstop(50); FX.punch(0.04); FX.shake(0.3); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.22);
      FX.text('탁!', x, 4.4, z, 'cheer'); TG.A.syn('h4land'); TG.A.play('sfx_big', { gain: 0.55, rate: 1.1 });
      FX.ring(x, z, { r0: 0.6, r1: Rd.core * pow, dur: 0.3, color: 0xff6f61, width: 0.26, hdr: 1.4 });
      FX.dust(x, z, 10, 1.3);
      if (g.phase === 'floor' || g.phase === 'boss') for (const u of TG.F.list) { if (!live(u)) continue; if (hy(u.x - x, u.z - z) > Rd.core * pow + u.r * u.scale) continue; S.n.rideCore++; bigHit(g, u, Rd.coreDmg, x, z, 2, [2.6, 1.2, 0.5]); shove(u, x, z, Rd.push); }
      TG.AS.onBig(x, z, g);
      return true;
    },
  };
  function shove(u, x, z, push) { if (!u || u.state !== 'live' || u.kind === 'cocoon') return; const ax = u.x - x, az = u.z - z, al = hy(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; }
  function edgeGlow() { const v = TG.H && TG.H.zoneVig; if (!v) return; v.classList.remove('on'); void v.offsetWidth; v.style.boxShadow = 'inset 0 0 70px 18px rgba(255,210,63,0.55)'; v.classList.add('on'); setTimeout(() => { v.style.boxShadow = ''; }, 1300); }
  function inStar(st, x, z, margin) {
    const V = st.verts; let inside = false;
    for (let i = 0, j = V.length - 1; i < V.length; j = i++) { const xi = V[i][0], zi = V[i][1], xj = V[j][0], zj = V[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside; }
    if (inside || !margin) return inside;
    for (let i = 0, j = V.length - 1; i < V.length; j = i++) { if (segHit(V[j][0], V[j][1], V[i][0], V[i][1], x, z, margin)) return true; }
    return false;
  }


  H4.sim = function (dt, p, g, input) {
    const id = TG.heroId, F = TG.F, FX = TG.FX, bs = F.boss && F.boss.state === 'fight' ? F.boss : null;
    const fight = g.phase === 'floor' || g.phase === 'boss';
    const key = g.phase === 'floor' ? 'f' + g.floor : g.phase === 'boss' ? 'boss' : S.segKey;
    if (key !== S.segKey) {
      S.segKey = key;
      if (id === 'deta') { S.coatN = 1; }
      if (id === 'haena') { S.mornT = N.trait.mornT; S.n.morn++; }
    }

    let tk = 1;
    if (id === 'rogun') {
      const mv = input && hy(input.x, input.z) >= 0.1;
      if (mv && !S.wasMove && S.hopStill >= N.trait.hopStill && !p.airborne && !p.resting) { S.hopT = N.trait.hopT; S.n.hop++; }
      if (mv) S.hopStill = 0; else S.hopStill += dt;
      S.wasMove = !!mv;
      if (S.hopT > 0) { S.hopT -= dt; tk = N.trait.hopK; if (TG.fr() < 0.35) FX.emit(FX.CELL.dot, p.x + TG.fra(-0.3, 0.3), 0.08, p.z + TG.fra(-0.3, 0.3), { life: 0.5, size: 0.32, size1: 0.2, color: [0.6, 1.0, 2.6], alpha: 0.8 }); }
    } else if (id === 'woad') {
      tk = N.trait.skateK;
      if (input && hy(input.x, input.z) >= 0.1 && !p.resting && TG.fr() < 0.3) FX.emit(FX.CELL.dot, p.x + TG.fra(-0.35, 0.35), 0.08, p.z + TG.fra(-0.35, 0.35), { life: 0.4, size: 0.3, size1: 0.12, color: [2.6, 1.2, 0.7], alpha: 0.75 });
    } else if (id === 'haena') {
      if (S.mornT > 0) { S.mornT -= dt; tk = N.trait.mornK; if (TG.fr() < 0.4) FX.emit(FX.CELL.sparkle, p.x + TG.fra(-0.4, 0.4), 0.15, p.z + TG.fra(-0.4, 0.4), { vy: 0.6, life: 0.45, size: 0.34, size1: 0, color: [2.6, 1.7, 0.6] }); }
    }
    p.traitK = tk;

    const ch = S.chute;
    if (ch) {
      ch.t += dt;
      while (ch.k < N.chute.n && ch.t >= (ch.k + 1) * N.chute.beat) {
        ch.k++; S.n.flaps++;
        if (fight) {
          for (const u of F.list) { if (!live(u)) continue; if (hy(u.x - ch.x, u.z - ch.z) > ch.R + u.r * u.scale) continue; S.n.flapHits++; bigHit(g, u, N.chute.dmg, ch.x, ch.z, 2, [[2.5, 0.6, 0.5], [2.5, 2.1, 0.6], [0.6, 1.2, 2.6]][ch.k - 1]); }
          if (bs && hy(bs.x - ch.x, bs.z - ch.z) < ch.R + bs.r * bs.scale) { const d = Math.round(N.chute.boss * LVK(ch.lv)); S.n.boss.chute += d; g.hitBoss(d, bs.x, bs.z, true); }
        }
        FX.text(['하나!', '둘!', '셋!'][ch.k - 1], ch.x, 5.6, ch.z, 'cheer'); FX.ring(ch.x, ch.z, { r0: ch.R * 0.4, r1: ch.R, dur: 0.35, color: [0xff5a4a, 0xffd23f, 0x3d7bff][ch.k - 1], width: 0.14, hdr: 1.3 });
        TG.A.syn('h4xylo', { n: ch.k - 1 }); FX.shake(0.12);
      }
      if (ch.t >= N.chute.fold) { S.chute = null; FX.text('휘익~', ch.x, 4.8, ch.z, 'word'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; FX.emit(FX.CELL.sparkle, ch.x + TG.dm.sin(a) * ch.R * 0.5, 3.2, ch.z + TG.dm.cos(a) * ch.R * 0.5, { vy: 2, life: 0.5, size: 0.5, size1: 0, color: [2.5, 2.2, 1.2] }); } }
    }

    const rd = S.ride;
    if (rd) {
      rd.t += dt; const Rd = N.ride;
      while (rd.k < Rd.n && rd.t >= rd.k * Rd.gap) {
        const k = rd.k++; S.n.ridePulses++;
        rd.pulses.push({ t0: k * Rd.gap, rot: rd.dir + (k % 2) * Math.PI / Rd.rays, hit: new Set(), boss: false, r: 0, end: false });
        FX.text(['드롭!', '더!', '라이드!'][k], rd.x, 5.0 + k * 0.4, rd.z, 'cheer'); FX.ring(rd.x, rd.z, { r0: 0.8, r1: rd.R, dur: rd.R / Rd.spd, color: [0xff7a2e, 0xffb24a, 0xff6f61][k], width: 0.14, hdr: 1.3 });
        TG.A.syn('h4echo', { n: k }); FX.shake(0.12);
      }
      const half = Math.PI / Rd.rays;
      for (const q of rd.pulses) {
        if (q.end) continue;
        const r = Math.min(rd.R, (rd.t - q.t0) * Rd.spd); q.r = r;
        if (fight) {
          for (const u of F.list) {
            if (!live(u) || q.hit.has(u.id)) continue;
            const dx = u.x - rd.x, dz = u.z - rd.z, d = hy(dx, dz), ur = u.r * u.scale; if (d > r + ur) continue;
            let rel = (TG.dm.atan2(dx, dz) - q.rot) % (2 * half); if (rel < 0) rel += 2 * half; rel = Math.abs(rel - half); rel = half - rel;
            if (d > 1.5 && d * Math.abs(TG.dm.sin(rel)) > Rd.lane + ur) continue;
            q.hit.add(u.id); S.n.rideHits++; bigHit(g, u, Rd.dmg, rd.x, rd.z, 2, [2.6, 1.3, 0.5]); shove(u, rd.x, rd.z, Rd.push);
          }
          if (bs && !q.boss && hy(bs.x - rd.x, bs.z - rd.z) - bs.r * bs.scale <= r) { q.boss = true; const d = Math.round(Rd.boss * LVK(rd.lv)); S.n.boss.ride += d; g.hitBoss(d, bs.x, bs.z, true); }
        }
        if (r >= rd.R) q.end = true;
      }
      if (rd.k >= Rd.n && rd.pulses.every((q) => q.end)) { S.ride = null; FX.text('드롭 더 라이드!', rd.x, 5.6, rd.z, 'word'); }
    }

    const st = S.star;
    if (st) {
      st.t += dt;
      if (!st.popped && st.t >= N.star.draw) {
        st.popped = true;
        if (fight) {
          for (const u of F.list) { if (!live(u)) continue; const ins = inStar(st, u.x, u.z, u.r * u.scale * 0.5); if (ins) { S.n.starPops++; bigHit(g, u, 99, st.cx, st.cz, 3, [2.5, 2.0, 0.8]); } else if (u.maxHp > 1 && hy(u.x - st.cx, u.z - st.cz) <= st.R + N.star.outer + u.r * u.scale) { S.n.starOuter++; bigHit(g, u, N.star.outerDmg, st.cx, st.cz, 2, [2.5, 2.0, 0.8]); } }
          if (bs && hy(bs.x - st.cx, bs.z - st.cz) < N.star.bossR) { const d = Math.round(N.star.boss * LVK(st.lv)); S.n.boss.star += d; g.hitBoss(d, bs.x, bs.z, true); }
        }
        FX.text('팡!', st.cx, 4.8, st.cz, 'cheer'); FX.text('짠!', st.cx + 1.5, 3.6, st.cz, 'word'); FX.shake(0.35); FX.punch(0.05); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.25);
        FX.ring(st.cx, st.cz, { r0: 0.8, r1: st.R + 1.5, dur: 0.45, color: 0xffd23f, width: 0.14, hdr: 1.4 }); FX.ring(st.cx, st.cz, { r0: 0.8, r1: st.R, dur: 0.5, color: 0x6ff0e0, width: 0.1, delay: 0.08, hdr: 1.3 });
        TG.A.syn('h4tamb'); TG.A.play('sfx_big', { gain: 0.6, rate: 1.25 });
      }
      if (st.popped) {
        const left = st.spark - (st.t - N.star.draw);
        if (left > 0 && fight) {
          st.sparkAcc += dt;
          if (st.sparkAcc >= N.star.sparkEvery) { st.sparkAcc -= N.star.sparkEvery; for (const u of F.list) { if (!live(u)) continue; if (!inStar(st, u.x, u.z, u.r * u.scale * 0.5)) continue; S.n.sparkHits++; bigHit(g, u, 1, u.x, u.z, 0, [2.5, 2.1, 0.8]); } if (bs && st.sparkBoss < N.star.sparkBossMax && inStar(st, bs.x, bs.z, bs.r * bs.scale)) { st.sparkBoss += N.star.sparkBoss; S.n.boss.star += N.star.sparkBoss; g.hitBoss(N.star.sparkBoss, bs.x, bs.z, true); } }
        }
        if (st.t >= N.star.draw + Math.max(0.6, st.spark)) S.star = null;
      }
    }

    const su = S.sun;
    if (su) {
      su.t += dt;
      while (su.k < su.n && su.t >= (su.k + 1) * su.beat) {
        su.k++; S.n.sunBeats++;
        if (fight) {
          let sp = 0; const thin = FX.thin();
          for (const u of F.list) { if (!live(u)) continue; S.n.sunHits++; const r = bigHit(g, u, N.sunny.dmg, u.x, u.z, 0, [2.5, 2.1, 0.9]); u.meltT = 0.5; if ((r === 'pop' || r === 'convert')) { S.n.sunPops++; if (su.starT > 0) S.sunStars.push({ x: u.x, z: u.z, t: su.starT }); } if (sp < 40 * thin) { sp++; FX.emit(FX.CELL.sparkle, u.x + TG.fra(-0.4, 0.4), u.y + TG.fra(0.6, 1.4) * u.scale, u.z, { vy: 1.4, life: 0.5, size: 0.42, size1: 0, color: [2.6, 2.1, 0.9] }); } }
          if (bs) { const d = Math.round(N.sunny.boss * LVK(su.lv)); S.n.boss.sun += d; g.hitBoss(d, bs.x, bs.z, true); }
        }
        TG.A.syn('h4bell', { n: su.k });
      }
      if (su.t >= su.n * su.beat + 0.6) { S.sun = null; const p0 = P(); FX.text('쨍쨍!', p0.x, 4.6, p0.z, 'cheer'); TG.A.syn('h4bell', { chord: 1 }); }
    }

    for (let i = 0; i < S.sunStars.length; i++) { const q = S.sunStars[i]; q.t -= dt; if (hy(q.x - p.x, q.z - p.z) <= N.sunny.starR) { S.n.sunStars++; S.starG += 1; FX.emit(FX.CELL.star, q.x, 1.2, q.z, { vy: 3, life: 0.35, size: 0.6, size1: 0, color: [2.6, 2.2, 0.8] }); S.sunStars.splice(i, 1); i--; continue; } if (q.t <= 0) { S.sunStars.splice(i, 1); i--; } }
    if (TG.H5) TG.H5.sim(dt, p, g, input);
    if (S.starG > 0 && g.gaugeLock <= 0) { g.addGauge(S.starG); S.starG = 0; }

    const pr = S.prank;
    if (pr) {
      if (!fight) { S.prank = null; S.cans = []; }
      else {
        pr.t += dt;
        const Pr = N.prank;
        const bossAdd = (d, x, z) => { const a = Math.min(d, pr.cap - pr.bossSum); if (a > 0 && bs) { pr.bossSum += a; S.n.boss.prank += a; g.hitBoss(a, x, z, true); } };
        for (const c of S.cans) {
          c.t += dt; if (c.pop > 0) c.pop -= dt;
          if (c.uses <= 0) continue;
          c.cd -= dt; if (c.cd > 0) continue;
          let near = false;
          for (const u of F.list) { if (live(u) && hy(u.x - c.x, u.z - c.z) <= Pr.trig + u.r * u.scale) { near = true; break; } }
          const bossNear = bs && hy(bs.x - c.x, bs.z - c.z) <= Pr.trig + bs.r * bs.scale;
          if (!near && !bossNear) continue;
          c.uses--; c.cd = Pr.cd; c.pop = 0.6; S.n.canTrig++;
          for (const u of F.list) { if (!live(u)) continue; if (hy(u.x - c.x, u.z - c.z) > Pr.splash * pr.pow + u.r * u.scale) continue; S.n.canHits++; bigHit(g, u, Pr.dmg, c.x, c.z, 1, [1.4, 2.4, 2.2]); }
          if (bs && hy(bs.x - c.x, bs.z - c.z) <= Pr.splash * pr.pow + bs.r * bs.scale) bossAdd(Math.round(Pr.bossHit * LVK(pr.lv)), c.x, c.z);
          FX.text('뿅!', c.x, 3.0, c.z, 'word'); FX.ring(c.x, c.z, { r0: 0.4, r1: Pr.splash * pr.pow, dur: 0.35, color: 0x9ff0ff, width: 0.16, hdr: 1.3, alpha: 0.85 });
          for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; FX.emit(FX.CELL.drop, c.x, 1.6, c.z, { vx: TG.dm.sin(a) * 4.5, vy: TG.fra(2.5, 4.5), vz: TG.dm.cos(a) * 4.5, life: 0.55, size: 0.36, size1: 0.18, color: [1.3, 2.4, 2.3], grav: 10, rot: 0 }); }
          TG.A.syn('h4boing'); TG.A.syn('h4splash', { small: 1, delay: 0.08 });
        }
        if (pr.t >= Pr.life) {
          for (const c of S.cans) {
            if (c.uses <= 0) continue;
            S.n.canEnd++;
            for (const u of F.list) { if (!live(u)) continue; if (hy(u.x - c.x, u.z - c.z) > Pr.endR * pr.pow + u.r * u.scale) continue; S.n.canHits++; bigHit(g, u, Pr.endDmg, c.x, c.z, 1, [1.6, 2.5, 0.6]); }
            if (bs && hy(bs.x - c.x, bs.z - c.z) <= Pr.endR * pr.pow + bs.r * bs.scale) bossAdd(Math.round(Pr.bossEnd * LVK(pr.lv)), c.x, c.z);
            FX.text('깜짝!', c.x, 3.2, c.z, 'cheer'); FX.ring(c.x, c.z, { r0: 0.4, r1: Pr.endR * pr.pow, dur: 0.4, color: 0xb8f23a, width: 0.18, hdr: 1.4 });
          }
          if (S.cans.some((c) => c.uses > 0)) { TG.A.syn('h4giggle'); TG.A.syn('h4splash', { big: 1 }); }
          S.prank = null; S.cans = [];
        }
      }
    }
  };


  H4.press = (g) => !!(TG.H5 && TG.H5.press(g));

  H4.coat = function (PL, fx, fz) {
    if (TG.heroId !== 'deta' || !(S.coatN > 0)) return false;
    S.coatN = 0; S.n.coat++;
    PL.inv = PL.hero.invT || 1.5; PL.flash = 0.4;
    const dx = PL.x - fx, dz = PL.z - fz, d = hy(dx, dz) || 1; PL.kx = (dx / d) * 6; PL.kz = (dz / d) * 6; PL.kick(-3);
    const FX = TG.FX; FX.text('히히, 안 젖었다~!', PL.x, 3.7, PL.z, 'word'); FX.ring(PL.x, PL.z, { r0: 0.6, r1: 2.6, dur: 0.35, color: 0xb8f23a, width: 0.28 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; FX.emit(FX.CELL.drop, PL.x + TG.dm.sin(a) * 0.7, 2.0, PL.z + TG.dm.cos(a) * 0.7, { vx: TG.dm.sin(a) * 3, vy: 2.5, vz: TG.dm.cos(a) * 3, life: 0.45, size: 0.34, size1: 0.15, color: [1.3, 2.4, 2.3], grav: 9, rot: 0 }); }
    TG.A.syn('shield'); TG.A.syn('h4giggle', { delay: 0.12 });
    return true;
  };


  let scene = null; const M = (H4.M = {});
  function canvasTex(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }
  function toon(c, o) { return TG.R.toon(Object.assign({ color: c, rim: 0.5, spec: 0.3, gain: 1.1 }, o || {})); }
  H4.init = function (sc) {
    scene = sc;
    const WVo = WV();
    if (WVo.bandGeo) WVo.geosFan = WVo.LV.map((l) => [1, 1.15, 1.3, 1.45].map((k) => WVo.bandGeo(Math.min(N.fan.halfMax, Math.min(1.25, l.half * (1 + (k - 1) * 0.8)) * N.fan.halfK))));

    const stripe = canvasTex(128, 64, (c) => { ['#3d7bff', '#ffd23f', '#ff5a4a', '#3d7bff', '#ffd23f', '#ff5a4a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * 128 / 6, 0, 128 / 6 + 1, 64); }); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(0, 28, 128, 8); });
    const bigTex = canvasTex(128, 64, (c) => { const cols = ['#ff5a4a', '#ffb24a', '#ffd23f', '#5fd38a', '#3d7bff', '#a46bff', '#ff8cc4', '#ffffff']; cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * 16, 0, 17, 64); }); });
    const sg = new T.SphereGeometry(1, 18, 12);
    M.balls = []; for (let i = 0; i < 24; i++) { const m = new T.Mesh(sg, toon(0xffffff, { map: stripe })); m.visible = false; m.castShadow = true; m.frustumCulled = false; TG.R.addOutline(m, 1.08); scene.add(m); M.balls.push(m); }
    M.ballMatBig = toon(0xffffff, { map: bigTex }); M.ballMat = M.balls[0].material;

    const face = canvasTex(128, 128, (c) => {
      const heart = (x, y, r, col) => { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.6, y - r * 1.5, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.6, y - r * 1.5, x + r * 1.7, y - r * 0.2, x, y + r); c.fillStyle = col; c.fill(); };
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(42, 56, 22, 0, 6.283); c.arc(86, 56, 22, 0, 6.283); c.fill(); heart(42, 58, 13, '#f2459b'); heart(86, 58, 13, '#f2459b');
      c.fillStyle = 'rgba(255,120,150,0.6)'; c.beginPath(); c.ellipse(26, 88, 11, 7, 0, 0, 6.283); c.ellipse(102, 88, 11, 7, 0, 0, 6.283); c.fill();
      c.strokeStyle = '#3a2030'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(64, 82, 10, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); });
    const pink = toon(0xff8fc4, { spec: 0.5 }), gold = toon(0xffd23f, { spec: 0.6 }), faceM = new T.SpriteMaterial({ map: face, transparent: true, depthWrite: false });
    const mkKonda = () => { const g = new T.Group(); const segs = []; for (let i = 0; i < 3; i++) { const s = new T.Mesh(sg, pink); s.scale.setScalar(0.34 - i * 0.04); s.castShadow = true; TG.R.addOutline(s, 1.1); g.add(s); segs.push(s); } const head = new T.Mesh(sg, pink); head.scale.setScalar(0.42); TG.R.addOutline(head, 1.08); g.add(head); const fs = new T.Sprite(faceM); fs.scale.set(0.62, 0.62, 1); fs.renderOrder = 12; g.add(fs); const bow = new T.Group(); [-1, 1].forEach((sd) => { const c = new T.Mesh(new T.ConeGeometry(0.09, 0.16, 8), gold); c.rotation.z = sd * Math.PI / 2; c.position.x = sd * 0.08; bow.add(c); }); g.add(bow); g.visible = false; scene.add(g); return { g, segs, head, fs, bow }; };
    M.kondas = []; for (let i = 0; i < 6; i++) M.kondas.push(mkKonda());
    M.bigKonda = mkKonda();

    M.balloons = []; const lime = toon(0xb8f23a, { spec: 0.7, gain: 1.2 }); for (let i = 0; i < 12; i++) { const m = new T.Mesh(sg, lime); m.visible = false; m.frustumCulled = false; TG.R.addOutline(m, 1.08); scene.add(m); M.balloons.push(m); }

    { const segs = 8, rings = 6, pos = [], col = [], idx = [], cols = [0xff5a4a, 0xffb24a, 0xffd23f, 0x5fd38a, 0x3d7bff, 0xa46bff, 0xff8cc4, 0xffffff].map((c) => new T.Color(c));
      for (let s = 0; s < segs; s++) for (let r = 0; r <= rings; r++) for (let e = 0; e <= 1; e++) { const a = (s + e) / segs * Math.PI * 2, q = r / rings; pos.push(TG.dm.sin(a) * q, 1 - q * q, TG.dm.cos(a) * q); const cc = cols[s]; col.push(cc.r, cc.g, cc.b); }
      for (let s = 0; s < segs; s++) { const b = s * (rings + 1) * 2; for (let r = 0; r < rings; r++) { const a0 = b + r * 2, a1 = a0 + 1, c0 = a0 + 2, c1 = a0 + 3; idx.push(a0, c0, a1, a1, c0, c1); } }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); gg.setIndex(idx);
      M.chute = new T.Mesh(gg, new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uF: { value: 0 }, uA: { value: 0 } }, vertexColors: true,
        vertexShader: 'uniform float uT; uniform float uF; varying vec3 vC; varying float vQ; void main(){ vC = color; vec3 p = position; float q = length(p.xz); vQ = q; float an = atan(p.x, p.z); p.y += (sin(an * 4.0 + uT * 6.0) * 0.05 + uF * 0.45) * q; p.y -= uF * 0.25 * q * q; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform float uA; varying vec3 vC; varying float vQ; void main(){ float rim = smoothstep(0.86, 0.98, vQ); vec3 c = mix(vC, vec3(1.0), 0.12) * 1.15 + rim * 0.35; gl_FragColor = vec4(c, uA * (0.2 + 0.4 * rim)); }',
        transparent: true, depthWrite: false, side: T.DoubleSide }));
      M.chute.visible = false; M.chute.renderOrder = 18; M.chute.frustumCulled = false; scene.add(M.chute); }

    M.starLine = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ uniforms: { uP: { value: 0 }, uA: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'attribute float aS; varying float vS; varying float vW; attribute float aW; void main(){ vS = aS; vW = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uP; uniform float uA; uniform float uT; varying float vS; varying float vW; void main(){ if (vS > uP) discard; float e = 1.0 - abs(vW * 2.0 - 1.0); vec3 c = mix(vec3(1.0, 0.82, 0.25), vec3(0.43, 0.94, 0.88), 0.5 + 0.5 * sin(vS * 18.0 - uT * 5.0)); float tip = smoothstep(uP - 0.05, uP, vS); gl_FragColor = vec4(c * (0.75 + tip * 0.9) * smoothstep(0.0, 0.35, e), uA); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    M.starLine.visible = false; M.starLine.renderOrder = 6; M.starLine.frustumCulled = false; scene.add(M.starLine);
    M.starFill = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    M.starFill.visible = false; M.starFill.renderOrder = 5; M.starFill.frustumCulled = false; scene.add(M.starFill);

    const sunTex = canvasTex(256, 256, (c) => {
      c.translate(128, 128);
      for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.beginPath(); c.moveTo(-14, -78); c.lineTo(0, -124); c.lineTo(14, -78); c.closePath(); c.fillStyle = i % 2 ? '#ffd23f' : '#ffb24a'; c.fill(); c.restore(); }
      const gr = c.createRadialGradient(-20, -20, 10, 0, 0, 76); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(1, '#ffb24a'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 74, 0, 6.283); c.fill();
      c.lineWidth = 7; c.strokeStyle = '#7a3e10'; c.lineCap = 'round'; c.beginPath(); c.arc(-26, -8, 11, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); c.beginPath(); c.arc(26, -8, 11, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      c.beginPath(); c.arc(0, 14, 24, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      c.fillStyle = 'rgba(255,110,120,0.55)'; c.beginPath(); c.ellipse(-46, 20, 13, 8, 0, 0, 6.283); c.ellipse(46, 20, 13, 8, 0, 0, 6.283); c.fill(); });
    M.sun = new T.Sprite(new T.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, depthTest: false })); M.sun.visible = false; M.sun.renderOrder = 30; scene.add(M.sun);
    M.haze = new T.Mesh(new T.PlaneGeometry(TG.AR.W || 40, TG.AR.D || 28, 1, 1), new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uT; uniform float uA; varying vec2 vP; void main(){ float w = sin(vP.x * 0.45 + uT * 1.6) * 0.5 + sin((vP.x + vP.y) * 0.3 - uT * 1.1) * 0.5; float band = smoothstep(0.2, 1.0, w * 0.5 + 0.5); vec3 c = mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.88, 0.45), band); gl_FragColor = vec4(c * (0.35 + 0.45 * band) * uA, 1.0); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    M.haze.rotation.x = -Math.PI / 2; M.haze.position.y = 0.08; M.haze.visible = false; M.haze.renderOrder = 4; M.haze.frustumCulled = false; scene.add(M.haze);

    const white = toon(0xf4fff0), limeD = toon(0x8fdc3a), petal = toon(0xffe08a), flowerFace = canvasTex(64, 64, (c) => { c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(32, 32, 30, 0, 6.283); c.fill(); c.fillStyle = '#3a2a10'; c.beginPath(); c.arc(22, 28, 4, 0, 6.283); c.arc(42, 28, 4, 0, 6.283); c.fill(); c.strokeStyle = '#3a2a10'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(32, 36, 10, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); });
    M.cans = []; for (let i = 0; i < 6; i++) {
      const g = new T.Group();
      const body = new T.Mesh(new T.CylinderGeometry(0.55, 0.6, 0.9, 18), lime); body.position.y = 0.45; const band = new T.Mesh(new T.CylinderGeometry(0.57, 0.61, 0.16, 18), white); band.position.y = 0.45; const lid = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.12, 18), limeD); lid.position.y = 0.96;
      [body, lid].forEach((m) => { m.castShadow = true; TG.R.addOutline(m, 1.06); });
      const pole = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.3, 6), white); pole.position.set(0.42, 1.55, 0); const flag = new T.Mesh(new T.PlaneGeometry(0.55, 0.36), new T.MeshBasicMaterial({ color: 0xb8f23a, side: T.DoubleSide })); flag.position.set(0.7, 2.0, 0);
      const dots = []; for (let k = 0; k < 4; k++) { const d = new T.Mesh(new T.SphereGeometry(0.08, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); d.position.set(-0.24 + k * 0.16, 1.05, 0.3); g.add(d); dots.push(d); }
      const ring = new T.Mesh(new T.RingGeometry(1.0, 1.18, 36), new T.MeshBasicMaterial({ color: 0xb8f23a, transparent: true, opacity: 0.7, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
      const fl = new T.Group(); const stem = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.8, 6), limeD); stem.position.y = 0.4; fl.add(stem); for (let k = 0; k < 6; k++) { const pt = new T.Mesh(new T.SphereGeometry(0.17, 8, 6), petal); pt.position.set(TG.dm.sin(k * 1.047) * 0.27, 0.95, TG.dm.cos(k * 1.047) * 0.27); fl.add(pt); } const ff = new T.Sprite(new T.SpriteMaterial({ map: flowerFace, transparent: true })); ff.scale.set(0.5, 0.5, 1); ff.position.y = 0.95; ff.renderOrder = 12; fl.add(ff); fl.position.y = 0.9; fl.visible = false;
      g.add(body, band, lid, pole, flag, ring, fl); g.visible = false; scene.add(g); M.cans.push({ g, dots, fl, flag, ring });
    }

    M.coat = new T.Mesh(new T.RingGeometry(1.46, 1.62, 48), new T.MeshBasicMaterial({ color: 0xb8f23a, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false })); M.coat.rotation.x = -Math.PI / 2; M.coat.renderOrder = 8; M.coat.visible = false; scene.add(M.coat);

    { const g = new T.Group(), deck = new T.Mesh(new T.BoxGeometry(1.7, 0.09, 0.52), toon(0xff6f61, { spec: 0.4 })); deck.castShadow = true; TG.R.addOutline(deck, 1.06); g.add(deck);
      const tail = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.09, 16, 1, false, 0, Math.PI), deck.material); tail.rotation.y = Math.PI / 2; [-0.85, 0.85].forEach((x, i) => { const c = tail.clone(); c.position.x = x; c.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; g.add(c); });
      const cream = toon(0xfff1d6, { spec: 0.5 }), wg = new T.CylinderGeometry(0.11, 0.11, 0.1, 12); [[-0.55, 0.2], [-0.55, -0.2], [0.55, 0.2], [0.55, -0.2]].forEach(([x, z]) => { const w = new T.Mesh(wg, cream); w.rotation.x = Math.PI / 2; w.position.set(x, -0.13, z); g.add(w); });
      g.visible = false; g.frustumCulled = false; scene.add(g); M.deck = g; }
    hideAll();
    if (TG.H5) TG.H5.init(sc);
  };
  function hideAll() {
    if (!M.balls) return;
    M.balls.forEach((m) => { m.visible = false; }); M.kondas.forEach((k) => { k.g.visible = false; }); M.bigKonda.g.visible = false; M.balloons.forEach((m) => { m.visible = false; });
    M.chute.visible = false; M.starLine.visible = false; M.starFill.visible = false; M.sun.visible = false; M.haze.visible = false; M.cans.forEach((c) => { c.g.visible = false; }); M.coat.visible = false;
    if (M.deck) M.deck.visible = false;
  }



  const K3 = { st: 0, geo: null, base: null, mat: null, matBig: null, LEN: 2.5, Y: 0.45, AMP: 0.09, wigT: -1 };
  function k3Load() {
    if (K3.st !== 0) return K3.st === 2;
    const v2 = !!(window.TG_MODELS && window.TG_MODELS.konda_v2);
    if (!(window.TG_MODELS && (v2 || window.TG_MODELS.konda_flying) && TG.M && TG.M.parse)) return false;
    K3.st = 1;
    TG.M.parse(v2 ? 'konda_v2' : 'konda_flying').then((g) => {
      let mesh = null; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
      for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
      if (v2) {
        geo.computeBoundingBox(); let bb = geo.boundingBox; const P0 = geo.attributes.position, zc = (bb.max.z + bb.min.z) / 2, L0 = bb.max.z - bb.min.z;
        let yA = 0, nA = 0, yB = 0, nB = 0; for (let i = 0; i < P0.count; i++) { const z = P0.getZ(i); if (z > zc + L0 * 0.35) { yA += P0.getY(i); nA++; } else if (z < zc - L0 * 0.35) { yB += P0.getY(i); nB++; } }
        if (nA && nB && yB / nB > yA / nA) geo.rotateY(Math.PI);
        geo.computeBoundingBox(); bb = geo.boundingBox; const s = 1 / (bb.max.z - bb.min.z); geo.scale(s, s, s); geo.computeBoundingBox(); bb = geo.boundingBox;
        geo.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y - 0.12, -(bb.max.z - 0.1));
        K3.LEN = 2.9; K3.Y = 0.3; K3.AMP = 0.13; K3.v2 = true; K3.tone = { gain: 0.86, gamma: 1.12, sat: 1.45 };
      }
      TG.R.addOutlineNormals(geo); geo.computeBoundingSphere();
      const map = mesh.material.map || null; if (map) { map.colorSpace = T.SRGBColorSpace; map.anisotropy = TG.R.maxAniso || 4; }
      K3.geo = geo; K3.base = Float32Array.from(geo.attributes.position.array);
      K3.mat = toon(0xffffff, Object.assign({ map, gain: 1.05, gamma: 0.95, sat: 1.2, rim: 0.5, spec: 0.2 }, K3.tone || {}));
      K3.matBig = toon(0xffffff, Object.assign({ map, gain: 1.1, gamma: 0.95, sat: 1.2, rim: 0.7, spec: 0.35, emissive: 0xffb020, ei: 0.18 }, K3.tone ? { gain: 0.92, gamma: 1.08, sat: 1.45 } : {}));
      K3.st = 2;
    }).catch((e) => { console.warn('konda_flying', e && e.message); K3.st = 3; });
    return false;
  }
  function attach3D(k, big) {
    const g3 = new T.Group(); const m = new T.Mesh(K3.geo, big ? K3.matBig : K3.mat); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 9;
    g3.add(m); TG.R.addOutline(m, 1.12).frustumCulled = false;
    g3.scale.setScalar(K3.LEN); g3.position.y = K3.Y; k.g.add(g3); k.g3 = g3;
    k.segs.forEach((o) => { o.visible = false; if (o.userData.outline) o.userData.outline.visible = false; }); [k.head, k.fs].forEach((o) => { o.visible = false; if (o.userData.outline) o.userData.outline.visible = false; });
    k.bow.position.set(0, K3.Y + 0.17 * K3.LEN, -0.02 * K3.LEN); k.bow.scale.setScalar(1.3);
    if (K3.v2) { k.bow.visible = false; if (k.bow.userData.outline) k.bow.userData.outline.visible = false; }
  }
  function k3Wiggle(t) {
    if (K3.st !== 2 || K3.wigT === t) return; K3.wigT = t;
    const a = K3.geo.attributes.position, arr = a.array, b = K3.base, n = a.count;
    for (let i = 0; i < n; i++) { const z = b[i * 3 + 2], w = z < -0.15 ? Math.min(1, (-z - 0.15) / 0.6) : 0; arr[i * 3] = b[i * 3] + w * w * K3.AMP * TG.dm.sin(t * 16 + z * 10); }
    a.needsUpdate = true;
  }
  function placeKonda(k, x, y, z, dir, t, s) {
    k.g.visible = true; k.g.position.set(x, y, z); k.g.scale.setScalar(s || 1);
    if (k3Load() && !k.g3) attach3D(k, k === M.bigKonda);
    if (k.g3) { k.g3.rotation.set(-0.06, dir + (k.back ? Math.PI : 0) + TG.dm.sin(t * 16 + 0.8) * 0.10, TG.dm.sin(t * 16) * 0.05); k.g3.position.y = K3.Y + TG.dm.sin(t * 9) * 0.04; k.bow.rotation.y = dir; return; }
    const sn = TG.dm.sin(dir), cs = TG.dm.cos(dir);
    k.head.position.set(0, 0.42, 0); k.fs.position.set(0, 0.47, 0.2); k.bow.position.set(0, 0.86, -0.05); k.bow.rotation.y = dir;
    k.segs.forEach((m, i) => { const back = 0.45 + i * 0.4, wig = TG.dm.sin(t * 16 - i * 1.4) * 0.22; m.position.set(-sn * back + cs * wig, 0.3 - i * 0.03, -cs * back - sn * wig); });
  }


  const SK = { main: null, mesh: null, geo: null, r0: null };
  const SKP = { x: 0.74, y: -0.2, z: 0.2, len: 1.5, yaw: 0.45 };
  function shoulderKonda(t) {
    const PL = TG.PL;
    if (!PL || !PL.konda || !PL.mainMesh || TG.heroId !== 'annaconda') return;
    if (SK.main === PL.mainMesh) { if (SK.mesh) SK.mesh.rotation.set(SK.r0.x + TG.dm.sin(t * 2.3) * 0.04, SK.r0.y + TG.dm.sin(t * 1.7) * 0.07, SK.r0.z); return; }
    if (!k3Load() || !K3.v2 || !PL.konda.length) return;
    const r = attachShoulder(PL.konda[0].skeleton, PL.konda);
    if (!r) return;
    PL.outlines = PL.outlines || []; PL.outlines.push(r.list[1]);
    PL.konda = r.list; PL.setKondaHide(!!PL.kondaHide);
    SK.main = PL.mainMesh; SK.mesh = r.mesh; SK.r0 = r.mesh.rotation.clone();
  }

  function attachShoulder(skel, olds) {
    const bones = skel && skel.bones, find = (n) => bones && bones.find((b) => b.name === n);
    const bone = find('LeftShoulder'), neck = find('neck') || bone, bL = find('LeftArm') || bone, bR = find('RightArm') || neck;
    if (!bone) return null;
    const empty = new T.BufferGeometry(); empty.setAttribute('position', new T.Float32BufferAttribute([], 3));
    olds.forEach((o) => { o.visible = false; o.geometry = empty; if (o.userData.outline) { o.userData.outline.visible = false; o.userData.outline.geometry = empty; } });
    if (!SK.geo) { SK.geo = K3.geo.clone(); SK.geo.attributes.position.array.set(K3.base); SK.geo.attributes.position.needsUpdate = true; }
    const m = new T.Mesh(SK.geo, K3.mat); m.castShadow = true; m.renderOrder = 9;
    let top = bone; while (top.parent) top = top.parent; top.updateMatrixWorld(true);

    const up = new T.Vector3(0, 1, 0), pN = neck.getWorldPosition(new T.Vector3()), lv = bL.getWorldPosition(new T.Vector3()).sub(bR.getWorldPosition(new T.Vector3())).setY(0), k = lv.length() / 0.81;
    const left = lv.normalize(), fwd = new T.Vector3().crossVectors(left, up).normalize();
    const zA = fwd.clone().multiplyScalar(TG.dm.cos(SKP.yaw)).addScaledVector(left, TG.dm.sin(SKP.yaw)).normalize(), xA = new T.Vector3().crossVectors(up, zA).normalize();
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xA, up, zA));
    m.position.copy(pN).addScaledVector(left, SKP.x * k).addScaledVector(up, SKP.y * k).addScaledVector(fwd, SKP.z * k);
    m.scale.setScalar(SKP.len * k);
    top.add(m); m.updateMatrixWorld(true); bone.attach(m);
    const ol = TG.R.addOutline(m, 1.12); ol.userData.konda = true; m.userData.konda = true; ol.frustumCulled = false; m.frustumCulled = false;
    return { mesh: m, list: [m, ol] };
  }

  H4.plazaKonda = function (model, tries) {
    let skel = null; const olds = [];
    model.traverse((o) => { if (o.isMesh && o.name === 'konda_shoulder') { skel = o.skeleton; } });
    if (!skel) return;
    const kg = model.getObjectByName('konda_shoulder').geometry; model.traverse((o) => { if (o.isMesh && o.geometry === kg) olds.push(o); });
    if (!k3Load() || !K3.v2) { if ((tries || 0) < 40) setTimeout(() => H4.plazaKonda(model, (tries || 0) + 1), 500); return; }
    attachShoulder(skel, olds);
  };
  let starGeoFor = null;
  function buildStar(st) {
    const V = st.verts.concat([st.verts[0]]), pos = [], aS = [], aW = [], idx = []; let L = 0; const lens = [0];
    for (let i = 1; i < V.length; i++) { L += hy(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1]); lens.push(L); }
    const w = 0.32;
    for (let i = 0; i < V.length - 1; i++) { const a = V[i], b = V[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], d = hy(dx, dz) || 1, nx = -dz / d * w, nz = dx / d * w, base = pos.length / 3;
      pos.push(a[0] + nx, 0.09, a[1] + nz, a[0] - nx, 0.09, a[1] - nz, b[0] + nx, 0.09, b[1] + nz, b[0] - nx, 0.09, b[1] - nz); aS.push(lens[i] / L, lens[i] / L, lens[i + 1] / L, lens[i + 1] / L); aW.push(0, 1, 0, 1); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(aS, 1)); g.setAttribute('aW', new T.Float32BufferAttribute(aW, 1)); g.setIndex(idx);
    if (M.starLine.geometry) M.starLine.geometry.dispose(); M.starLine.geometry = g;
    const fp = [], fi = []; fp.push(st.cx, 0.085, st.cz); st.verts.forEach((v) => fp.push(v[0], 0.085, v[1])); for (let i = 0; i < 10; i++) fi.push(0, 1 + i, 1 + (i + 1) % 10);
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); if (M.starFill.geometry) M.starFill.geometry.dispose(); M.starFill.geometry = fg;
    st.lens = lens; st.L = L; starGeoFor = st;
  }
  function starPoint(st, q) { const V = st.verts.concat([st.verts[0]]), d = q * st.L; for (let i = 1; i < V.length; i++) { if (st.lens[i] >= d) { const k = (d - st.lens[i - 1]) / ((st.lens[i] - st.lens[i - 1]) || 1); return [TG.lerp(V[i - 1][0], V[i][0], k), TG.lerp(V[i - 1][1], V[i][1], k), TG.dm.atan2(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1])]; } } return [V[0][0], V[0][1], 0]; }

  H4.draw = function (al, dt, t) {
    if (!M.balls) return;
    if (TG.H5) TG.H5.draw(al, dt, t);
    const p = P(), FX = TG.FX;

    let i = 0;
    for (const b of S.balls) { if (i >= M.balls.length) break; const m = M.balls[i++]; const vr = b.r * 0.9, x = TG.lerp(b.px, b.x, al), z = TG.lerp(b.pz, b.z, al), hop = Math.abs(TG.dm.sin(b.trav * 1.5)) * 0.35 * (b.done ? 0 : 1); m.visible = true; m.material = b.big ? M.ballMatBig : M.ballMat; const s = vr * (b.done ? Math.max(0.01, b.fade) : 1); m.scale.setScalar(s); m.position.set(x, vr + hop, z); m.rotation.set(b.roll / Math.max(0.2, vr), b.dir, 0, 'YXZ'); if (!b.done && TG.fr() < 0.3) FX.emit(FX.CELL.dot, x, 0.1, z, { life: 0.3, size: 0.28, size1: 0, color: b.big ? [2.5, 2.0, 0.8] : [0.8, 1.4, 2.6], alpha: 0.7 }); }
    for (; i < M.balls.length; i++) M.balls[i].visible = false;

    if (K3.st === 0 && TG.heroId === 'annaconda') k3Load();
    shoulderKonda(t);
    if (S.kondas.length || S.star) k3Wiggle(t);
    i = 0;
    for (const k of S.kondas) { if (i >= M.kondas.length) break; const kk = M.kondas[i++]; kk.back = !k.out && !k.done;   const x = TG.lerp(k.px, k.x, al), z = TG.lerp(k.pz, k.z, al); placeKonda(kk, x, 0.3, z, k.dir, t, k.done ? Math.max(0.01, k.fade) : 1); if (TG.fr() < 0.5) FX.emit(FX.CELL.sparkle, x, 0.5, z, { life: 0.3, size: 0.3, size1: 0, color: [2.5, 1.4, 2.0] }); }
    for (; i < M.kondas.length; i++) M.kondas[i].g.visible = false;

    i = 0;
    for (const b of S.balloons) { if (i >= M.balloons.length) break; const m = M.balloons[i++]; const k = Math.min(1, b.t / b.fl), x = TG.lerp(b.px, b.x, al), z = TG.lerp(b.pz, b.z, al), y = 1.6 + N.balloon.h * 4 * k * (1 - k), wob = 1 + TG.dm.sin(t * 22 + i) * 0.08; m.visible = true; m.position.set(x, y, z); m.scale.set(0.36 * wob, 0.4 / wob, 0.36 * wob); }
    for (; i < M.balloons.length; i++) M.balloons[i].visible = false;

    const ch = S.chute;
    if (ch) { const U = M.chute.material.uniforms, open = TG.clamp(ch.t / 0.35, 0, 1), fold = ch.t > N.chute.fold - 0.35 ? TG.clamp((N.chute.fold - ch.t) / 0.35, 0, 1) : 1; let f = 0; for (let k = 1; k <= N.chute.n; k++) { const dtk = ch.t - k * N.chute.beat; if (dtk > -0.12 && dtk < 0.3) f = Math.max(f, TG.dm.sin(TG.clamp((dtk + 0.12) / 0.42, 0, 1) * Math.PI)); }
      M.chute.visible = true; M.chute.position.set(ch.x, 2.6 + f * 0.6, ch.z); const R = ch.R * (0.3 + 0.7 * (1 - TG.dm.ipow(1 - open, 3))) * fold; M.chute.scale.set(R, 2.4 * fold, R); M.chute.rotation.y = t * 0.4; U.uT.value = t; U.uF.value = f; U.uA.value = Math.min(1, open * 1.5) * fold; }
    else M.chute.visible = false;

    const st = S.star;
    if (st) { if (starGeoFor !== st) buildStar(st); const U = M.starLine.material.uniforms, q = TG.clamp(st.t / N.star.draw, 0, 1), end = st.t - N.star.draw, left = Math.max(0.6, st.spark) - end;
      M.starLine.visible = true; U.uP.value = q * 1.001; U.uT.value = t; U.uA.value = end > 0 ? TG.clamp(left / 0.4, 0, 1) : 1;
      M.starFill.visible = end > 0; M.starFill.material.opacity = end > 0 ? (end < 0.25 ? 0.55 * (1 - end / 0.25) + 0.12 : st.spark > 0 ? 0.12 * TG.clamp(left / 0.4, 0, 1) * (0.7 + 0.3 * TG.dm.sin(t * 9)) : 0) : 0;
      if (end <= 0) { const sp = starPoint(st, q); placeKonda(M.bigKonda, sp[0], 0.35, sp[1], sp[2], t, 2); if (TG.fr() < 0.8) FX.emit(FX.CELL.sparkle, sp[0], 0.4, sp[1], { vy: 1.5, life: 0.5, size: 0.5, size1: 0, color: [2.6, 2.1, 0.8] }); }
      else if (end < 0.5) placeKonda(M.bigKonda, st.cx, 0.35, st.cz, st.dir + Math.PI, t, 2 * (1 - end / 0.5) + 0.01); else M.bigKonda.g.visible = false;
      if (end > 0 && st.spark > 0 && left > 0 && TG.fr() < 0.6) { const a = TG.fr() * 6.283, r = TG.fr() * st.R * 0.6; FX.emit(FX.CELL.star, st.cx + TG.dm.sin(a) * r, 0.5, st.cz + TG.dm.cos(a) * r, { vy: 1.5, life: 0.5, size: 0.45, size1: 0, color: [2.6, 2.2, 0.8], rot: 0, vrot: 5 }); } }
    else { M.starLine.visible = false; M.starFill.visible = false; M.bigKonda.g.visible = false; }

    if (TG.PL && TG.PL.setKondaHide && TG.PL.konda && TG.PL.konda.length) { const hide = S.kondas.length > 0 || (!!S.star && M.bigKonda.g.visible); if (hide !== !!TG.PL.kondaHide) TG.PL.setKondaHide(hide); }

    const su = S.sun;
    if (su) { const total = su.n * su.beat + 0.6, a = TG.clamp(su.t / 0.4, 0, 1) * TG.clamp((total - su.t) / 0.35, 0, 1), pop = TG.easeOutBack ? TG.easeOutBack(TG.clamp((su.t - 0.1) / 0.5, 0, 1)) : 1;
      const c = TG.R.camera; M.sun.visible = true; M.sun.position.set(p.rx + (c ? (c.position.x - p.rx) * 0.15 : 0), 5.4 + (su.t > total - 0.3 ? (su.t - total + 0.3) * 12 : 0), p.rz - 1.6); M.sun.scale.setScalar(3.6 * pop); M.sun.material.rotation = TG.dm.sin(t * 1.2) * 0.08; M.sun.material.opacity = a;
      M.haze.visible = true; M.haze.material.uniforms.uT.value = t; M.haze.material.uniforms.uA.value = 0.3 * a;
      if (TG.fr() < 0.5 * FX.thin()) { const x = TG.fra(-TG.AR.bx, TG.AR.bx), z = TG.fra(-TG.AR.bz, TG.AR.bz); FX.emit(FX.CELL.sparkle, x, 0.2, z, { vy: TG.fra(0.8, 1.6), life: 0.8, size: 0.45, size1: 0, color: [2.6, 1.9, 0.8], alpha: 0.8 }); } }
    else { M.sun.visible = false; M.haze.visible = false; }

    for (const q of S.sunStars) if (TG.fr() < 0.5) FX.emit(FX.CELL.star, q.x, 0.9 + TG.dm.sin(t * 6) * 0.15, q.z, { life: 0.12, size: 0.55, size1: 0.5, color: [2.6, 2.2, 0.8], rot: t * 3 });

    i = 0;
    for (const c of S.cans) { if (i >= M.cans.length) break; const m = M.cans[i++], age = c.t, k = TG.easeOutBack ? TG.easeOutBack(TG.clamp(age / 0.3, 0, 1)) : 1; m.g.visible = true; m.g.position.set(c.x, 0, c.z); m.g.scale.setScalar(Math.max(0.01, k) * (c.uses > 0 ? 1 : 0.85)); m.dots.forEach((d, j) => { d.visible = j < c.max; d.material.color.setHex(j < c.uses ? 0xffffff : 0x55603a); }); m.flag.rotation.y = TG.dm.sin(t * 4 + i) * 0.4; m.fl.visible = c.pop > 0; if (c.pop > 0) { const q = 1 - c.pop / 0.6; m.fl.position.y = 0.9 + TG.dm.sin(Math.min(1, q * 2) * Math.PI * 0.5) * 0.5; m.fl.rotation.y = t * 3; } m.ring.material.opacity = c.uses > 0 ? 0.55 + 0.2 * TG.dm.sin(t * 5) : 0.2; }
    for (; i < M.cans.length; i++) M.cans[i].g.visible = false;

    if (S.deckT >= 0 && M.deck) { S.deckT += dt; const k = S.deckT / 0.7, rd = S.ride; if (k >= 1) { S.deckT = -1; M.deck.visible = false; } else { const x0 = rd ? rd.x : p.rx, z0 = rd ? rd.z : p.rz; M.deck.visible = true; M.deck.position.set(x0, 0.35 + TG.dm.sin(Math.min(1, k * 1.6) * Math.PI) * 1.1, z0 + 0.9); M.deck.rotation.set(0, rd ? rd.dir + Math.PI / 2 : 0, Math.min(1, k * 1.6) * Math.PI * 2); M.deck.scale.setScalar(k > 0.75 ? Math.max(0.01, (1 - k) / 0.25) : 1); } }
    if (S.ride) { const rd = S.ride, Rd = N.ride, th = FX.thin(); for (const q of rd.pulses) { if (q.end || q.r < 0.8) continue; for (let i = 0; i < Rd.rays; i++) { if (TG.fr() > 0.85 * th) continue; const a = q.rot + i * Math.PI * 2 / Rd.rays, x = rd.x + TG.dm.sin(a) * q.r, z = rd.z + TG.dm.cos(a) * q.r; FX.emit(i % 2 ? FX.CELL.note : FX.CELL.glow, x, 0.9, z, { vx: TG.dm.sin(a) * 3, vz: TG.dm.cos(a) * 3, vy: 0.6, life: 0.3, size: i % 2 ? 0.5 : 0.9, size1: 0.2, color: [2.6, 1.25, 0.45], alpha: 0.85, rot: 0 }); } } }

    const on = (G().phase === 'floor' || G().phase === 'boss' || G().phase === 'shelter' || G().phase === 'bossIntro');
    M.coat.visible = on && TG.heroId === 'deta' && S.coatN > 0; if (M.coat.visible) { M.coat.position.set(p.rx, 0.05, p.rz); M.coat.material.opacity = 0.45 + 0.2 * TG.dm.sin(t * 4); }
    if (TG.heroId === 'annaconda' && p.inv > 0 && TG.fr() < 0.35) { const hp = p.headW; FX.emit(FX.CELL.heart, (hp ? hp.x : p.rx) + TG.fra(-0.5, 0.5), (hp ? hp.y + 0.4 : 3.2), (hp ? hp.z : p.rz) + TG.fra(-0.3, 0.3), { vy: 1.2, life: 0.4, size: 0.42, size1: 0.1, color: [2.5, 1.0, 1.7], rot: 0 }); }
  };


  function syn() { return TG.A && TG.A.SYN; }
  (function addSyn() {
    const SY = syn(); if (!SY) return;
    const env = (ctx, g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
    const tone = (ctx, out, t, type, f, f1, peak, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); env(ctx, g, t, 0.006, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05); };
    const noise = (ctx, out, t, d, peak, fq, q) => { const n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = q || 1; const g = ctx.createGain(); g.gain.value = peak; s.connect(f); f.connect(g); g.connect(out); s.start(t); };
    SY.h4roll = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', o.big ? 330 : 440, o.big ? 220 : 300, 0.22, 0.14); tone(ctx, out, t + 0.05, 'triangle', o.big ? 660 : 880, 0, 0.06, 0.08); return 0.2; };
    SY.h4clap = (ctx, out, t) => { noise(ctx, out, t, 0.09, 0.5, 1800, 0.8); noise(ctx, out, t + 0.012, 0.06, 0.3, 2600, 1.2); return 0.12; };
    SY.h4xylo = (ctx, out, t, o) => { const f = [523.25, 659.25, 783.99][(o.n || 0) % 3]; tone(ctx, out, t, 'sine', f, 0, 0.26, 0.35); tone(ctx, out, t, 'triangle', f * 2, 0, 0.05, 0.12); return 0.4; };
    SY.h4slide = (ctx, out, t, o) => { tone(ctx, out, t, 'triangle', 420 + (o.level || 0) * 40, 900, 0.12, 0.16); tone(ctx, out, t + 0.12, 'sine', 1100, 0, 0.06, 0.07); return 0.22; };
    SY.h4tamb = (ctx, out, t) => { noise(ctx, out, t, 0.22, 0.45, 6000, 0.7); tone(ctx, out, t, 'triangle', 880, 0, 0.12, 0.25); tone(ctx, out, t, 'triangle', 1318.5, 0, 0.08, 0.3); return 0.32; };
    SY.h4bell = (ctx, out, t, o) => { const base = o.chord ? [523.25, 659.25, 783.99] : [783.99 * (1 + (o.n || 0) * 0.06)]; base.forEach((f, i) => { tone(ctx, out, t + i * 0.03, 'sine', f, 0, 0.14, 0.7); tone(ctx, out, t + i * 0.03, 'sine', f * 2.01, 0, 0.03, 0.4); }); return 0.75; };
    SY.h4toss = (ctx, out, t, o) => { tone(ctx, out, t, 'sine', 300, 620, 0.12, 0.12); return 0.14; };
    SY.h4splash = (ctx, out, t, o) => { noise(ctx, out, t, o.big ? 0.32 : o.small ? 0.16 : 0.22, o.small ? 0.25 : 0.4, 900, 0.6); tone(ctx, out, t, 'sine', 240, 120, 0.1, 0.15); return 0.34; };
    SY.h4boing = (ctx, out, t) => { tone(ctx, out, t, 'sine', 220, 660, 0.18, 0.18); tone(ctx, out, t + 0.1, 'sine', 660, 330, 0.08, 0.14); return 0.28; };
    SY.h4skate = (ctx, out, t, o) => { noise(ctx, out, t, 0.12, 0.18, 380 + (o.level || 0) * 60, 1.4); tone(ctx, out, t, 'triangle', 330 + (o.level || 0) * 30, 420, 0.06, 0.1); return 0.14; };
    SY.h4echo = (ctx, out, t, o) => { const f = [739.99, 880, 1108.73][(o.n || 0) % 3]; for (let i = 0; i < 3; i++) tone(ctx, out, t + i * 0.11, 'triangle', f, 0, 0.14 * Math.pow(0.55, i), 0.18); return 0.45; };
    SY.h4land = (ctx, out, t) => { noise(ctx, out, t, 0.06, 0.6, 2400, 1.0); tone(ctx, out, t, 'sine', 140, 70, 0.3, 0.16); return 0.2; };
    SY.h4giggle = (ctx, out, t) => { for (let i = 0; i < 4; i++) tone(ctx, out, t + i * 0.07, 'triangle', 900 + (i % 2) * 180, 760, 0.07, 0.06); return 0.34; };
  })();
})();
