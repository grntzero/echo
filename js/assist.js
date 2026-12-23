






(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const AS = (TG.AS = { on: false, id: 'none', shots: [] });
  const CHEER = { star: { every: 600, ticks: 180, pct: 0.25 }, flower: { every: 900 } };
  const SHOT = { cdK: 2, dmg: 0.5, range: 7.5, speed: 12, len: 8.5, rad: 0.5 };
  const BIG_CD = 60, FAST_TICKS = 180;
  let scene, vis = null, shotPool = [], starGeo = null;

  AS.init = function (sc) {
    scene = sc;

    const R = TG.R;
    const shape = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.4, a = (i / 10) * Math.PI * 2 - Math.PI / 2; shape.lineTo(TG.dm.cos(a) * r, TG.dm.sin(a) * r); } shape.closePath();
    starGeo = new T.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false }); starGeo.center();
    const ballGeo = new T.SphereGeometry(0.3, 14, 10);
    const starMat = R.toon({ color: 0xc9a6ff, gain: 1.3, rim: 0.6, spec: 0.3, side: T.DoubleSide }), ballMat = R.toon({ color: 0xff8fc4, gain: 1.2, rim: 0.5, spec: 0.3 });
    for (let i = 0; i < 12; i++) {
      const g = new T.Group(); g.visible = false; scene.add(g);
      const st = new T.Mesh(starGeo, starMat); st.renderOrder = 14; g.add(st); R.addOutline(st, 1.0).renderOrder = 14;
      const bl = new T.Mesh(ballGeo, ballMat); bl.renderOrder = 14; g.add(bl); R.addOutline(bl, 1.0).renderOrder = 14;
      shotPool.push({ g, st, bl, on: false });
    }
    AS.set(TG.assistId || 'none');
  };


  AS.set = function (id) {
    if (!TG.ASSISTS[id]) id = 'none';
    AS.id = id; AS.def = TG.ASSISTS[id]; AS.on = id !== 'none';
    if (vis) {
      scene.remove(vis.root);
      if (vis.ring) vis.ring.geometry.dispose();
      const drop = []; vis.root.traverse((o) => { if (o.userData.isOutline) drop.push(o); }); drop.forEach((o) => o.parent && o.parent.remove(o));
      vis = null;
    }



    AS.reset();
    if (!AS.on) return;
    const R = TG.R, root = new T.Group(); scene.add(root);
    vis = { root, body: new T.Group(), mixer: null, act: null, ring: null, kind: id };
    root.add(vis.body);

    const ring = new T.Mesh(new T.RingGeometry(0.62, 0.78, 36), new T.MeshBasicMaterial({ color: AS.def.color, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.renderOrder = 8; root.add(ring); vis.ring = ring;
    if (AS.def.model) {
      const myVis = vis, mdl = AS.def.model;
      (AS.cache || (AS.cache = {}))[mdl] = AS.cache[mdl] || TG.M.ensure(mdl).then(() => TG.M.parse(mdl));
      AS.cache[mdl].then((gltf) => {
        if (vis !== myVis) return;
        const model = gltf.scene; model.scale.setScalar(2.3);
        const meshes = []; model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
        meshes.forEach((o) => {
          if (o.userData.map0 === undefined) o.userData.map0 = o.material.map || null;
          const map = o.userData.map0; if (map) map.anisotropy = TG.R.maxAniso || 4;
          o.material = R.toon({ map, gain: 1.12, gamma: 0.95, sat: 1.1, rim: 0.5, spec: 0.12 }); o.castShadow = true; o.frustumCulled = false; o.renderOrder = 9;
          R.addOutline(o, 1.15).renderOrder = 1;
        });
        myVis.body.add(model);
        const mixer = new T.AnimationMixer(model), clips = {};
        gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const v = tr.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } }); clips[c.name] = c; });
        myVis.mixer = mixer; myVis.act = { idle: mixer.clipAction(clips.idle), run: mixer.clipAction(clips.run), cheer: clips.cheer ? mixer.clipAction(clips.cheer) : null };
        myVis.act.idle.play(); myVis.act.run.play(); myVis.act.run.setEffectiveWeight(0);
        if (myVis.act.cheer) { myVis.act.cheer.setLoop(T.LoopOnce, 1); myVis.act.cheer.clampWhenFinished = true; }
        myVis.ready = true;
      }).catch(() => { delete AS.cache[mdl];   });
    }
  };

  AS.reset = function () {
    const P = TG.PL;
    AS.x = P ? P.x - 2.1 : -2.1; AS.z = P ? P.z - 1.0 : 2.5; AS.px = AS.x; AS.pz = AS.z; AS.vx = AS.vz = 0; AS.yaw = 0; AS.speed = 0;
    AS.cheerT = 0; AS.fastT = 0; AS.fast2T = 0; AS.shotCd = 1.2; AS.bigCd = 0; AS.trailAt = 0; AS.walked = 0;
    AS.shotsFired = 0; AS.shotHits = 0; AS.bigs = 0; AS.drops = 0; AS.cheerOn = false;
    AS.shots.length = 0; shotPool.forEach((s) => { s.on = false; s.g.visible = false; });
    AS.cheerFxT = 0;
    if (vis && vis.act && vis.act.cheer) vis.act.cheer.stop();
  };


  AS.cdMul = function () { return AS.fast2T > 0 ? 0.5 : AS.on && AS.fastT > 0 ? 1 - CHEER.star.pct : 1; };
  AS.spdMul = function () { return AS.fast2T > 0 ? 1.25 : 1; };
  AS.fastAll = function () { AS.fast2T = FAST_TICKS; };


  AS.sim = function (dt, P, G, play) {
    AS.fast2T = Math.max(0, (AS.fast2T || 0) - 1);
    if (!AS.on) return;
    AS.px = AS.x; AS.pz = AS.z;

    const bx = P.x - TG.dm.sin(P.yaw) * 2.3, bz = P.z - TG.dm.cos(P.yaw) * 2.3;
    let dx = bx - AS.x, dz = bz - AS.z, d = TG.dm.hypot(dx, dz);
    const maxs = P.MAXSPD * 1.15;
    const tx = d > 0.35 ? (dx / d) * Math.min(maxs, d * 3.2) : 0, tz = d > 0.35 ? (dz / d) * Math.min(maxs, d * 3.2) : 0;
    AS.vx = TG.damp(AS.vx, tx, 9, dt); AS.vz = TG.damp(AS.vz, tz, 9, dt);
    AS.x += AS.vx * dt; AS.z += AS.vz * dt;
    { const hx = AS.x - P.x, hz = AS.z - P.z, hd = TG.dm.hypot(hx, hz); if (hd < 1.3 && hd > 1e-4) { AS.x = P.x + (hx / hd) * 1.3; AS.z = P.z + (hz / hd) * 1.3; } }
    const pp = { x: AS.x, z: AS.z }; TG.AR.push(pp, 0.4); AS.x = pp.x; AS.z = pp.z;
    AS.speed = TG.dm.hypot(AS.vx, AS.vz);
    const ty = AS.speed > 0.6 ? TG.dm.atan2(AS.vx, AS.vz) : TG.dm.atan2(P.x - AS.x, P.z - AS.z);
    AS.yaw += TG.angDiff(AS.yaw, ty) * (1 - TG.dm.exp(-12 * dt));
    AS.walked += TG.dm.hypot(AS.x - AS.px, AS.z - AS.pz);
    AS.fastT = Math.max(0, AS.fastT - 1);
    AS.bigCd = Math.max(0, AS.bigCd - dt);
    updateShots(dt, G);
    if (!play) return;

    AS.cheerT++;
    const FX = TG.FX;
    if (AS.def.cheer === 'star') {
      if (AS.cheerT % CHEER.star.every === 0) { AS.fastT = Math.round(CHEER.star.ticks * (TG.C && TG.C.cheerK ? TG.C.cheerK() : 1)); AS.cheerOn = true;   FX.text('빠르게!', AS.x, 3.0, AS.z, 'cheer'); FX.ring(AS.x, AS.z, { r0: 0.4, r1: 3.2, dur: 0.5, color: 0xc9a6ff, width: 0.25 }); TG.A.syn('charge', { level: 1 }); }
      if (AS.fastT === 1) AS.cheerOn = false;
    } else if (AS.def.cheer === 'flower' && TG.FL) {
      if (AS.cheerT % Math.round(CHEER.flower.every / (TG.C && TG.C.cheerK ? TG.C.cheerK() : 1)) === 0) {   const a = TG.sr() * 6.283; if (TG.FL.add(P.x + TG.dm.cos(a) * 1.6, P.z + TG.dm.sin(a) * 1.6, true)) { AS.drops++; FX.text('회복 조각!', AS.x, 3.0, AS.z, 'heal'); TG.A.pick(); } }
      if (AS.walked - AS.trailAt >= 2.0 && AS.speed > 1.5) { AS.trailAt = AS.walked; TG.FL.add(AS.x, AS.z, false); }
    }

    AS.shotCd -= dt;
    if (AS.shotCd <= 0) {
      const t = TG.WV.target(AS.x, AS.z, SHOT.range);
      if (t) {
        const dir = TG.dm.atan2(t.x - AS.x, t.z - AS.z);
        AS.shotCd = TG.WV.LV[0].cd * SHOT.cdK;
        AS.shotsFired++;
        fireShot(dir, AS.def.cheer === 'star' ? 'star' : 'berry');
        AS.yaw = dir;
        if (AS.def.cheer === 'star') TG.A.play('sfx_pick', { rate: 1.6 + TG.fra(-0.1, 0.1), gain: 0.3 }); else TG.A.play('sfx_pop', { rate: 1.7, gain: 0.3 });
      } else AS.shotCd = 0.2;
    }
  };
  function fireShot(dir, kind) {
    const s = shotPool.find((q) => !q.on); if (!s) return;
    Object.assign(s, { on: true, kind, x: AS.x + TG.dm.sin(dir) * 0.6, z: AS.z + TG.dm.cos(dir) * 0.6, dir, r: 0, pr: 0, t: 0, px: 0, pz: 0 });
    s.px = s.x; s.pz = s.z; s.ox = s.x; s.oz = s.z;
    s.g.visible = true; s.st.visible = kind === 'star'; s.st.userData.outline.visible = kind === 'star'; s.bl.visible = kind === 'berry'; s.bl.userData.outline.visible = kind === 'berry';
  }
  function updateShots(dt, G) {
    const F = TG.F;
    for (const s of shotPool) {
      if (!s.on) continue;
      s.t += dt; s.pr = s.r; s.px = s.x; s.pz = s.z;
      s.r += SHOT.speed * dt; s.x = s.ox + TG.dm.sin(s.dir) * s.r; s.z = s.oz + TG.dm.cos(s.dir) * s.r;
      if (s.r >= SHOT.len || TG.AR.blocked(s.x, s.z, 0.2)) { s.on = false; s.g.visible = false; continue; }
      let hit = null;
      for (const u of F.list) { if (u.state !== 'live' || u.spawnT < 0.3 || u.kind === 'cocoon') continue; if (TG.dm.hypot(u.x - s.x, u.z - s.z) < u.r * u.scale + SHOT.rad) { hit = u; break; } }
      if (hit) { AS.shotHits++; G.hitUnit(hit, SHOT.dmg, s.x, s.z, true, 0, s.kind === 'star' ? [1.6, 1.1, 2.4] : [2.2, 1.1, 1.6]); s.on = false; s.g.visible = false; continue; }
      const b = F.boss;
      if (b && b.state === 'fight' && TG.dm.hypot(b.x - s.x, b.z - s.z) < b.r * b.scale + SHOT.rad) { AS.shotHits++; G.hitBoss(SHOT.dmg, s.x, s.z, true, 0); s.on = false; s.g.visible = false; }
    }
  }


  AS.onBig = function (x, z, G) {
    if (!AS.on || AS.bigCd > 0) return false;
    AS.bigCd = BIG_CD; AS.bigs++;
    const FX = TG.FX, P = TG.PL;
    if (vis && vis.act && vis.act.cheer) { vis.act.cheer.reset(); vis.act.cheer.setEffectiveWeight(1); vis.act.cheer.fadeIn(0.1); vis.act.cheer.play(); vis.cheerT = 0; }
    if (AS.def.cheer === 'star') {
      FX.text('퍼플팡팡!', AS.x, 2.4, AS.z, 'cheer');
      AS.fast2T = FAST_TICKS;
      G.paintBurst(AS.x, AS.z, TG.dm.atan2(P.x - AS.x, P.z - AS.z), 5.0, 0.4, G, { boss: false, dur: 2.0, stainDur: 2.5 });
    } else {
      FX.text('꽃 피었다!', AS.x, 2.4, AS.z, 'cheer');
      flowerBloom(AS.x, AS.z, G, 6.5, 2, 1);
      if (P.hp < P.maxHp) { P.hp = Math.min(P.maxHp, P.hp + 1); FX.text('회복!', P.x, 4.2, P.z, 'heal'); }
      P.shield = Math.max(P.shield, 1); P.glow = 0.8;
    }
    return true;
  };

  function flowerBloom(x, z, G, R2, dmg, lv) {
    const FX = TG.FX;
    FX.ring(x, z, { r0: 0.6, r1: R2, dur: 0.6, color: 0xff7fb6, width: 0.14, hdr: 1.4 });
    FX.ring(x, z, { r0: 0.6, r1: R2 * 0.85, dur: 0.7, color: 0xfff0a8, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 });
    FX.ring(x, z, { wall: true, r0: 1.5, r1: R2 * 0.9, dur: 0.6, color: 0xff9ccb, h: 1.4, alpha: 0.4, hdr: 1 });
    for (let p = 0; p < 8; p++) for (let j = 0; j < 5; j++) { const a = (p / 8) * 6.283 + j * 0.12, rr = (j + 1) / 5; FX.emit(j % 2 ? FX.CELL.flower : FX.CELL.heart, x + TG.dm.cos(a) * R2 * rr * 0.9, 0.4, z + TG.dm.sin(a) * R2 * rr * 0.9, { vy: TG.fra(2.5, 5), life: TG.fra(0.8, 1.2), size: TG.fra(0.8, 1.1), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 2.0, 0.9], [2.0, 1.2, 2.2]][(p + j) % 3], grav: 5, vrot: TG.fra(-3, 3), rot: TG.fra(-0.4, 0.4), pop: true }); }
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      const d = TG.dm.hypot(u.x - x, u.z - z); if (d > R2) continue;
      u.byBig = u.byBig || dmg >= 50;
      G.after(1 + Math.round(d * 2.7), () => { if (u.state === 'live') G.hitUnit(u, dmg, x, z, true, lv, [2.2, 1.1, 1.6]); });
    }
  }
  AS.bloom = flowerBloom;


  const tmpV = new T.Vector3();
  AS.draw = function (dt, t, al) {
    if (!AS.on || !vis) return;
    vis.root.visible = !AS.hidden; if (AS.hidden) return;
    const x = TG.lerp(AS.px, AS.x, al), z = TG.lerp(AS.pz, AS.z, al);
    vis.root.position.set(x, 0, z); vis.root.rotation.y = AS.yaw;
    vis.ring.material.opacity = AS.fastT > 0 || AS.fast2T > 0 ? 0.6 + TG.dm.sin(t * 14) * 0.35 : 0.8;
    if (vis.mixer) {
      const f = TG.clamp(AS.speed / (TG.PL.MAXSPD * 0.75), 0, 1);
      const cw = vis.act.cheer && vis.act.cheer.isRunning() ? 1 : 0;
      if (cw) { vis.cheerT = (vis.cheerT || 0) + dt; if (vis.cheerT > 1.8) vis.act.cheer.fadeOut(0.25); }
      vis.act.run.setEffectiveWeight(f * (1 - cw)); vis.act.idle.setEffectiveWeight((1 - f) * (1 - cw));
      vis.act.run.timeScale = TG.clamp(AS.speed / 5.6, 0.6, 1.35);
      vis.mixer.update(dt);
      vis.body.position.y = Math.abs(TG.dm.sin((vis.act.run.time / 0.5) * Math.PI * 2)) * 0.14 * f;
    }

    if ((AS.fastT > 0 || AS.fast2T > 0) && TG.fr() < 0.3) TG.FX.emit(TG.FX.CELL.sparkle, x + TG.fra(-0.8, 0.8), TG.fra(0.5, 2.4), z + TG.fra(-0.8, 0.8), { vy: 1.5, life: 0.35, size: 0.35, size1: 0, color: [1.8, 1.3, 2.5] });
    for (const s of shotPool) {
      if (!s.on) continue;
      const sx = TG.lerp(s.px, s.x, al), sz = TG.lerp(s.pz, s.z, al);
      s.g.position.set(sx, s.kind === 'star' ? 1.3 + TG.dm.sin(s.t * 18) * 0.12 : 0.3 + Math.abs(TG.dm.sin(s.r * 3)) * 0.2, sz);
      s.g.rotation.set(0, s.dir, 0); if (s.kind === 'star') s.st.rotation.z = s.t * 10; else s.bl.rotation.x = -s.r * 3;
    }
  };
  AS.state = function () { return { id: AS.id, x: +AS.x.toFixed(2), z: +AS.z.toFixed(2), fast: AS.fastT, fast2: AS.fast2T, bigCd: +AS.bigCd.toFixed(1), shots: AS.shotsFired, hits: AS.shotHits, bigs: AS.bigs, drops: AS.drops, ready: !!(vis && vis.ready) }; };
})();
