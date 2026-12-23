



(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const RS = (TG.RES = { on: false, id: null, mode: null, t: 0, ready: {}, vis: null });
  const HEIGHT = { poy: 2.75, loki: 2.75, killaton: 2.62,

    rogun: 2.68,
    annaconda: 2.75,
    haena: 2.93,
    deta: 2.88,
    woad: 2.75 };
  const HEADS = { killaton: 1.15, rogun: 1.08, haena: 1.06 };

  function prop(id) {
    const R = TG.R, g = new T.Group();
    const M = (c, o) => R.toon(Object.assign({ color: c, rim: 0.5, spec: 0.5, gain: 1.1 }, o || {}));
    if (id === 'poy') { const d = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.022, 20), M(0xdfe4ec)); d.rotation.z = Math.PI / 2; const k = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.03, 10), M(0x5fe08a)); k.rotation.z = Math.PI / 2; k.position.x = -0.018; g.add(d, k); }
    else if (id === 'loki') { const h = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.11, 10), M(0xe0ae2c)); h.position.y = -0.02; const b = new T.Mesh(new T.SphereGeometry(0.028, 12, 9), M(0xf2c84b, { spec: 0.7 })); b.position.y = 0.05; g.add(h, b); }

    else if (id === 'rogun') { const cols = [0x3d7bff, 0xffd23f, 0xff5a4a]; for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.SphereGeometry(0.062, 14, 10, i * Math.PI * 2 / 3, Math.PI * 2 / 3), M(cols[i], { spec: 0.3 })); g.add(q); } g.position.set(0, 0.06, 0.02); }
    else if (id === 'annaconda') { const h = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.11, 10), M(0x3a2030)); h.position.y = -0.02; const b = new T.Mesh(new T.SphereGeometry(0.03, 12, 9), M(0xf2459b, { spec: 0.8, gain: 1.4 })); b.position.y = 0.05; const r = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 6, 18), M(0xffd23f)); r.position.y = 0.05; r.rotation.x = Math.PI / 2; g.add(h, b, r); }
    else if (id === 'haena') { const f = new T.Mesh(new T.CircleGeometry(0.085, 18, Math.PI * 0.25, Math.PI * 0.5), M(0xff9a3d, { side: T.DoubleSide })); f.position.y = 0.02; const hd = new T.Mesh(new T.CylinderGeometry(0.008, 0.01, 0.07, 8), M(0x7a4a9c)); hd.position.y = -0.02; g.add(f, hd); }
    else if (id === 'deta') { const b = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), M(0xb8f23a, { spec: 0.7 })); b.scale.set(1, 1.12, 1); b.position.y = 0.05; const k = new T.Mesh(new T.ConeGeometry(0.012, 0.02, 8), M(0x8fdc3a)); k.position.y = -0.006; k.rotation.x = Math.PI; g.add(b, k); }
    else if (id === 'killaton') { const d = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.008, 28), M(0x22222c, { spec: 0.8 })); d.rotation.z = Math.PI / 2; const l = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.01, 16), M(0xc39bff)); l.rotation.z = Math.PI / 2; g.add(d, l); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; R.addOutline(o, 1.15); } });
    return g;
  }
  const PROP_BONE = { poy: 'LeftHand', loki: 'RightHand', killaton: 'LeftHand' };

  const HPROP_BONE = { rogun: 'RightHand', annaconda: 'RightHand', haena: 'RightHand', deta: 'LeftHand' };
  RS.makeProp = function (id, model, height) {
    const bone = PROP_BONE[id] || HPROP_BONE[id];
    if (!bone || !model) return null;
    let hand = null; model.traverse((o) => { if (!hand && o.isBone && o.name.endsWith(bone)) hand = o; });
    if (!hand) return null;
    model.updateMatrixWorld(true); const pg = prop(id), ws = new T.Vector3(); hand.getWorldScale(ws);
    const rs = new T.Vector3(); (model.parent || model).getWorldScale(rs);
    pg.scale.setScalar((height || HEIGHT[id] || 2.75) * (rs.x || 1) / (ws.x || 1)); hand.add(pg); pg.name = id + '_codeprop';
    return pg;
  };




  const POSE = {
    loki: { side: 'Right', up: [-0.85, -0.3, 0.4], fore: [-0.1, 0.9, 0.4], prop: 'loki', ax: [0, 1, 0], dir: [0.3, 0.9, 0.3], off: 0.04, lift: [0, 0, 0.02], wob: 0.06 },
    killaton: { side: 'Right', up: [-0.55, -0.8, 0.25], fore: [-0.1, 0.75, 0.65], prop: 'thumb', ax: [0, 1, 0], dir: [0, 1, 0.12], off: 0.03, lift: [0, 0, 0.02], hand: 0.45, wob: 0.1 },
    poy: { side: 'Left', up: [0.55, -0.8, 0.25], fore: [0.45, 0.1, 0.9], prop: 'poy', ax: [-1, 0, 0], dir: [0.3, 0.55, 0.8], off: 0.04, lift: [0, 0.035, 0.02], wob: 0.03 },

    deta: { side: 'Right', up: [-0.9, 0.3, 0.3], fore: [-0.45, 0.85, 0.35], wob: 0.16 },
  };
  RS.POSE = POSE;
  const CHEER_FRONT = { rogun: 0.45, annaconda: 0.45, haena: 0.45, deta: 0.45, woad: 0.45 };
  function thumbProp() {
    const R = TG.R, g = new T.Group(), M = (c) => R.toon({ color: c, rim: 0.5, spec: 0.2, gain: 1.1 });
    const f = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), M(0xf0b385)); f.scale.set(1, 1.05, 0.95);
    const t = new T.Mesh(new T.CylinderGeometry(0.015, 0.017, 0.055, 10), M(0xf0b385)); t.position.set(0.008, 0.052, 0.016);
    const tt = new T.Mesh(new T.SphereGeometry(0.0155, 10, 8), M(0xf0b385)); tt.position.set(0.008, 0.08, 0.016);
    g.add(f, t, tt); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; R.addOutline(o, 1.15); } }); return g;
  }
  let scene = null; const cache = {};
  RS.init = function (sc) { scene = sc; };
  function load(id) {
    if (cache[id]) return cache[id];
    cache[id] = TG.M.ensure(id).then(() => TG.M.parse(id)).then((gltf) => {
      const R = TG.R, root = new T.Group(), model = gltf.scene; root.visible = false; root.add(model); scene.add(root);
      model.scale.setScalar(HEIGHT[id] || 2.75);
      const meshes = []; model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
      meshes.forEach((o) => { const map = o.material.map || null; if (map) { map.anisotropy = R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; } o.material = R.toon({ map, gain: 1.12, gamma: 0.95, sat: 1.1, rim: 0.5, spec: 0.12 }); o.castShadow = true; o.frustumCulled = false; R.addOutline(o, 1.15).renderOrder = 1; });
      let head = null, hand = null; model.traverse((o) => { if (o.isBone && /Head$/.test(o.name) && !head) head = o; if (o.isBone && o.name.endsWith(PROP_BONE[id]) && !hand) hand = o; });
      const head0 = head ? head.scale.x : 1;
      let pg = null; if (hand) { model.updateMatrixWorld(true); pg = prop(id); const ws = new T.Vector3(); hand.getWorldScale(ws); pg.scale.setScalar((HEIGHT[id] || 2.75) / (ws.x || 1)); hand.add(pg); RS.propOk = (RS.propOk || 0) + 1; }
      let pose = null; const PS = POSE[id];
      if (PS) { const bn = (n) => { let r = null; model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(PS.side + n)) r = o; }); return r; };
        const arm = bn('Arm'), fore = bn('ForeArm'), ph = bn('Hand');
        if (arm && fore && ph) { let pp = PS.prop === 'thumb' ? null : pg;
          if (PS.prop === 'thumb') { model.updateMatrixWorld(true); pp = thumbProp(); const ws = new T.Vector3(); ph.getWorldScale(ws); pp.scale.setScalar((HEIGHT[id] || 2.75) / (ws.x || 1)); ph.add(pp); }
          let chest = null; model.traverse((o) => { if (!chest && o.isBone && /Spine02$/.test(o.name)) chest = o; });
          const c0 = new T.Quaternion(); if (chest) { model.updateMatrixWorld(true); chest.getWorldQuaternion(c0); }
          pose = { arm, fore, hand: ph, prop: pp, chest, c0inv: c0.invert(), h0: ph.scale.x, ps0: pp ? pp.scale.x : 1 }; } }
      const mixer = new T.AnimationMixer(model), clips = {};
      gltf.animations.forEach((c) => { c.tracks.forEach((tr) => { if (/Hips\.position$/.test(tr.name)) { const v = tr.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } }); clips[c.name] = c; });
      const act = {}; ['idle', 'cheer', 'victory', 'joy'].forEach((n) => { if (clips[n]) act[n] = mixer.clipAction(clips[n]); });
      const ring = new T.Mesh(new T.RingGeometry(0.75, 0.95, 36), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; root.add(ring);
      const v = { id, root, model, mixer, act, ring, head, head0, hs: HEADS[id] || 1, pose, pw: 0, clips }; RS.ready[id] = v; return v;
    }).catch(() => null);
    return cache[id];
  }

  const _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion(), _qr = new T.Quaternion(), _qp = new T.Quaternion(), _qb = new T.Quaternion(), _qt = new T.Quaternion();
  function frameQ(v, out) {
    const po = v.pose; if (po.chest) { po.chest.getWorldQuaternion(out); return out.multiply(po.c0inv); } return v.root.getWorldQuaternion(out);
  }
  function aim(v, bone, child, dir, w) {
    frameQ(v, _qr); _d.set(dir[0], dir[1], dir[2]).normalize().applyQuaternion(_qr);
    bone.getWorldPosition(_a); child.getWorldPosition(_b); _b.sub(_a).normalize();
    _q.setFromUnitVectors(_b, _d); bone.getWorldQuaternion(_qb); _qt.multiplyQuaternions(_q, _qb);
    bone.parent.getWorldQuaternion(_qp); _qt.premultiply(_qp.invert()); bone.quaternion.slerp(_qt, w); bone.updateMatrixWorld(true);
  }
  function applyPose(v, dt, tt) {
    const po = v.pose, PS = POSE[v.id]; if (!po || !PS) return;
    v.pw = Math.max(0, Math.min(1, v.pw + dt / 0.35));   const w = v.pw * v.pw * (3 - 2 * v.pw);
    v.root.updateMatrixWorld(true);
    const wb = TG.dm.sin((tt == null ? RS.t : tt) * 6.5) * PS.wob, f = PS.fore;
    aim(v, po.arm, po.fore, PS.up, w); aim(v, po.fore, po.hand, [f[0], f[1] + wb, f[2] - wb * 0.5], w);
    if (PS.hand) { const k = 1 + (PS.hand - 1) * w; po.hand.scale.setScalar(po.h0 * k); if (po.prop) po.prop.scale.setScalar(po.ps0 / k); po.hand.updateMatrixWorld(true); }
    if (po.prop) {
      frameQ(v, _qr); _d.set(PS.dir[0], PS.dir[1], PS.dir[2]).normalize(); _a.set(PS.ax[0], PS.ax[1], PS.ax[2]);
      _q.setFromUnitVectors(_a, _d).premultiply(_qr); po.hand.getWorldQuaternion(_qb); const want = _qb.invert().multiply(_q);
      po.prop.quaternion.slerp(want, w);
      const HH = HEIGHT[v.id] || 2.75; po.fore.getWorldPosition(_a); po.hand.getWorldPosition(_b); _d.copy(_b).sub(_a).normalize().multiplyScalar(PS.off * HH).add(_b);
      if (PS.lift) { _a.set(PS.lift[0], PS.lift[1], PS.lift[2]).multiplyScalar(HH).applyQuaternion(_qr); _d.add(_a); }
      po.hand.worldToLocal(_d); po.prop.position.lerp(_d, w);
    }
  }

  RS.poseInfo = function () {
    const v = RS.vis; if (!v || !v.pose) return null; v.root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(v.root.matrixWorld).invert(), at = (o) => { const p = new T.Vector3(); o.getWorldPosition(p); p.applyMatrix4(inv); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]; };
    const up = new T.Vector3(); if (v.pose.prop) { const q = new T.Quaternion(), qr = new T.Quaternion(); v.pose.prop.getWorldQuaternion(q); v.root.getWorldQuaternion(qr); const ax = POSE[v.id].ax; up.set(ax[0], ax[1], ax[2]).applyQuaternion(q).applyQuaternion(qr.invert()); }
    return { id: v.id, w: v.pw, hand: at(v.pose.hand), elbow: at(v.pose.fore), shoulder: at(v.pose.arm), head: v.head ? at(v.head) : null, propDir: [+up.x.toFixed(3), +up.y.toFixed(3), +up.z.toFixed(3)], prop: !!v.pose.prop };
  };

  RS.load = function (id) { return HEIGHT[id] && scene ? load(id) : Promise.resolve(null); };
  RS.applyPose = applyPose; RS.HEIGHT = HEIGHT; RS.HEADS = HEADS;
  RS.preload = function (id) { if (id && HEIGHT[id] && scene) load(id); };
  function play(v, name) { for (const k in v.act) v.act[k].stop(); const a = v.act[name] || v.act.cheer || v.act.idle; if (!a) return; a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.play(); }

  RS.show = function (id, mode, P) {
    RS.hide(); if (!id || !HEIGHT[id] || !scene) return;
    RS.on = true; RS.id = id; RS.mode = mode; RS.t = 0;
    const px = P ? P.x : 0, pz = P ? P.z : 3.2;
    RS.x = mode === 'cheer' ? px + 2.0 : 3.0; RS.z = mode === 'cheer' ? pz + 0.4 : 4.6;
    load(id).then((v) => { if (!v || !RS.on || RS.id !== id) return; v.root.position.set(RS.x, 0, RS.z); v.root.rotation.y = mode === 'cheer' ? (CHEER_FRONT[id] != null ? CHEER_FRONT[id] : POSE[id] ? 0.15 : -0.3) : -0.45;   v.root.scale.setScalar(0.01); v.root.visible = true; v.pw = 0; shadowOn(v, true); v.ring.visible = true; v.plaza = false;   play(v, mode === 'cheer' ? (v.act.victory ? 'victory' : 'cheer') : 'cheer'); RS.vis = v; });
  };
  RS.hide = function () { RS.on = false; if (RS.vis) RS.vis.root.visible = false; RS.vis = null; RS.id = null; };
  RS.draw = function (dt) {
    plazaDraw(dt);
    const v = RS.vis; if (!RS.on || !v) return;
    RS.t += dt; v.mixer.update(dt); if (v.head && v.hs !== 1) v.head.scale.setScalar(v.head0 * v.hs);
    applyPose(v, dt);
    const k = Math.min(1, RS.t / 0.35), pop = k < 1 ? 1 + TG.dm.sin(k * Math.PI) * 0.18 : 1;
    let s = k * pop;
    if (RS.mode === 'welcome') { if (RS.t > 4.2) s *= Math.max(0, 1 - (RS.t - 4.2) / 0.35); if (RS.t > 4.6) { TG.FX.popBurst(RS.x, 1.6, RS.z, 1.0); RS.hide(); return; } }
    v.root.scale.setScalar(Math.max(0.01, s)); v.root.position.y = RS.mode === 'cheer' ? Math.abs(TG.dm.sin(RS.t * 5.2)) * 0.25 : 0;
    v.ring.material.opacity = 0.5 + 0.3 * TG.dm.sin(RS.t * 6);
    if (TG.fr() < 0.05) TG.FX.emit(TG.FX.CELL.note, RS.x + TG.fra(-0.8, 0.8), 3.2 + TG.fra(0, 0.8), RS.z, { vy: TG.fra(1, 2), life: 0.8, size: 0.5, size1: 0.2, color: [2.4, 2.0, 0.6], rot: 0, pop: true });
  };










  TG.PLAZA_RES = false;
  if (/[?&]plaza=1(&|$)/.test(location.search)) TG.PLAZA_RES = true;
  const PLAZA_IDS = ['killaton', 'poy', 'loki'].filter((id) => TG.isOpen(id));
  const PLAZA_DUN = { poy: 'poy_dial', loki: 'loki_train', killaton: 'killaton_jungle', rogun: 'rogun_track', annaconda: 'annaconda_stage', haena: 'haena_sunrise', deta: 'deta_pool', woad: 'woad_skate' };


  const TAG_W = 1.25, TAG_H = 0.47; let TAG_Y = 0.12;
  const PLAZA_DIR = { poy: [1, 0], loki: [1, 0], killaton: [0.7071, 0.7071], rogun: [-0.7071, -0.7071], annaconda: [-0.7071, 0.7071], haena: [0.7071, -0.7071], deta: [0, 1], woad: [-1, 0] };
  const PZ = (RS.plaza = { on: false, list: {}, started: false, failed: {}, fixed: null, near: {}, cool: {}, picks: 0, t: 0, solveAt: -1, key: '' });
  RS.PLAZA_DUN = PLAZA_DUN;
  function shadowOn(v, on) { v.model.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.castShadow = on; if (o.userData.isOutline) o.visible = on; }); }
  function tagTex(name, col) {
    const cv = document.createElement('canvas'), W = 256, H = 96; cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.font = '900 52px "Jua", "Pretendard", "Apple SD Gothic Neo", sans-serif'; const tw = Math.min(W - 24, c.measureText(name).width + 44);
    const x0 = (W - tw) / 2, r = 30; c.lineWidth = 7; c.strokeStyle = '#1b1424'; c.fillStyle = col;
    c.beginPath(); c.moveTo(x0 + r, 14); c.arcTo(x0 + tw, 14, x0 + tw, H - 14, r); c.arcTo(x0 + tw, H - 14, x0, H - 14, r); c.arcTo(x0, H - 14, x0, 14, r); c.arcTo(x0, 14, x0 + tw, 14, r); c.closePath(); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#1b1424'; c.strokeText(name, W / 2, H / 2 + 3); c.fillStyle = '#fff'; c.fillText(name, W / 2, H / 2 + 3);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 2; return tx;
  }
  function plazaDeco(id) {
    const d = TG.DUNGEONS[PLAZA_DUN[id]] || {}, g = new T.Group();
    const tag = new T.Mesh(new T.PlaneGeometry(TAG_W, TAG_H), new T.MeshBasicMaterial({ map: tagTex(d.ownerName || id, d.color || '#e5352b'), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    tag.renderOrder = 5; g.add(tag);
    const blob = new T.Mesh(new T.CircleGeometry(0.62, 24), new T.MeshBasicMaterial({ color: 0x1b1424, transparent: true, opacity: 0.28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    const sel = new T.Mesh(new T.RingGeometry(0.7, 0.9, 32), new T.MeshBasicMaterial({ color: new T.Color(d.color || '#ffffff'), transparent: true, opacity: 0.85, depthWrite: false })); sel.rotation.x = -Math.PI / 2; sel.position.y = 0.04; sel.visible = false; g.add(sel);
    g.visible = false; scene.add(g); return { g, tag, blob, sel };
  }
  function plazaStart() {
    PZ.started = true;
    const waitTitle = () => new Promise((ok) => { const f = () => (TG.G && TG.G.phase === 'title' ? ok() : setTimeout(f, 500)); f(); });
    let chain = Promise.resolve();
    PLAZA_IDS.forEach((id) => {
      chain = chain.then(() => TG.M.ensure(id)).then(waitTitle).then(() => load(id)).then((v) => {
        if (!v) { PZ.failed[id] = 1; return; }
        PZ.list[id] = { v, deco: plazaDeco(id), t: PLAZA_IDS.indexOf(id) * 1.3, placed: false };
      }).catch(() => { PZ.failed[id] = 1; });
    });
    chain.then(() => { PZ.done = true; });
  }


  const SOFT = ['#atkPick', '#startBtn', '#howto .hrow'];
  let logoMask = null;
  function logoInk() {
    if (logoMask) return logoMask; const img = document.querySelector('.logoImg'); if (!img || !img.complete || !img.naturalWidth) return null;
    try { const GW = 166, GH = Math.round(GW * img.naturalHeight / img.naturalWidth), cv = document.createElement('canvas'); cv.width = GW; cv.height = GH; const c = cv.getContext('2d'); c.drawImage(img, 0, 0, GW, GH);
      const d = c.getImageData(0, 0, GW, GH).data, m = new Uint8Array(GW * GH); for (let i = 0; i < GW * GH; i++) if (d[i * 4 + 3] > 24) m[i] = 1;
      const g = new Uint8Array(GW * GH); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let on = 0; for (let yy = Math.max(0, y - 2); yy <= Math.min(GH - 1, y + 2) && !on; yy++) for (let xx = Math.max(0, x - 2); xx <= Math.min(GW - 1, x + 2); xx++) if (m[yy * GW + xx]) { on = 1; break; } g[y * GW + x] = on; }
      logoMask = { GW, GH, g }; } catch (e) { logoMask = { bad: true }; }
    return logoMask;
  }
  function uiRects() {
    const out = [], add = (r, m, test) => { if (r && r.width > 0 && r.height > 0) out.push({ x0: r.left - m, y0: r.top - m, x1: r.right + m, y1: r.bottom + m, test }); };
    ['#charPick', '#atkPick', '#startBtn', '#sselTitle .sselImg', '#howto .hrow', '#gzFsBtn', '#gzBeta', '#rankPick', '#dunPick .panel'].forEach((q) => document.querySelectorAll(q).forEach((e) => { if (e.offsetParent || getComputedStyle(e).position === 'fixed') { add(e.getBoundingClientRect(), 4); if ((PZ.softSel || SOFT).indexOf(q) >= 0) out[out.length - 1].soft = 1; } }));
    const ht = document.getElementById('hubTag'); if (ht && ht.offsetParent && ht.firstChild) { const rg = document.createRange(); rg.selectNodeContents(ht); for (const r of rg.getClientRects()) add(r, 6); }
    const li = document.querySelector('.logoImg'), mk = logoInk();
    if (li && li.offsetParent) { const r = li.getBoundingClientRect();
      if (!mk || mk.bad) add(r, 4);
      else add(r, 8, (q) => {
        const x0 = Math.max(q.x0, r.left - 8), x1 = Math.min(q.x1, r.right + 8), y0 = Math.max(q.y0, r.top - 8), y1 = Math.min(q.y1, r.bottom + 8); if (x0 >= x1 || y0 >= y1) return false;
        for (let y = y0; y <= y1; y += 4) for (let x = x0; x <= x1; x += 4) { const gx = Math.floor((x - r.left) / r.width * mk.GW), gy = Math.floor((y - r.top) / r.height * mk.GH); for (const [ox, oy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = gx + ox, Y = gy + oy; if (X >= 0 && Y >= 0 && X < mk.GW && Y < mk.GH && mk.g[Y * mk.GW + X]) return true; } }
        return false; }); }
    const bz = bubZone(); if (bz) out.push({ x0: bz.left - 6, y0: bz.top - 6, x1: bz.right + 6, y1: bz.bottom + 8 });
    return out;
  }
  function bubZone() {
    const b = document.querySelector('#sselTitle .gtxt'), bx = document.getElementById('sselTitle'), im = document.querySelector('#sselTitle .sselImg'); if (!b || !b.offsetParent || !bx || !im) return null;
    const r = b.getBoundingClientRect(), R2 = bx.getBoundingClientRect(), ri = im.getBoundingClientRect(), s = (TG.H && TG.H.s) || 1, w = 210 * s + 30, bot = Math.max(r.bottom, ri.top + 2), top = Math.min(r.top, bot - (PZ.bubH || 74) * s);
    return { left: Math.min(r.left, R2.right - w), top, right: R2.right, bottom: bot };
  }
  RS.plazaBub = function () { if (!TG.PLAZA_RES || !PZ.stable || !TG.G || TG.G.phase !== 'title') return null; return bubZone(); };
  const hitUI = (ui, q) => ui.some((u) => ov(q, u) && (!u.test || u.test(q)));
  const ov = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

  const _cam = new T.PerspectiveCamera();
  const shNow = () => { const G = TG.G; return PZ.fixShift != null ? PZ.fixShift : G.titleShiftT != null ? G.titleShiftT : (G.titleShift || 0); };
  function titleCams(shList) {
    const G = TG.G, c0 = TG.R.camera, f = (G.titleFitT || G.titleFit || 1) * (PZ.camK || 1), sh = G.titleShiftT != null ? G.titleShiftT : (G.titleShift || 0), px = 0, pz = 3.5;
    const tz = pz - 0.6 * f, ty = 2.0 * f, d = 9.6 * f, pitch = 0.36, cp = TG.dm.cos(pitch), sp = TG.dm.sin(pitch);
    const shs = shList ? shList.map((v) => (v === 'cur' ? sh : v === 'max' ? 1.6 * f : v)) : PZ.fixShift != null ? [PZ.fixShift] : [sh].filter((v, i, a) => a.findIndex((w) => Math.abs(w - v) < 0.05) === i);
    const out = []; for (const sx of shs) for (const yaw of [-0.31, -0.18, -0.05]) out.push([sx, yaw]);
    return out.map(([sx, yaw]) => { const tx = px - 3.0 * f + sx; const c = _cam.clone(); c.copy(c0); c.position.set(tx + TG.dm.sin(yaw) * cp * d, ty + sp * d, tz + TG.dm.cos(yaw) * cp * d); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c; });
  }
  function rectAt(c, x, z, H, cv) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ty0 = 1e9, ty1 = -1e9, tx0 = 1e9, tx1 = -1e9;
    const P = (dx, dy, dz) => { _pv.set(x + dx, dy, z + dz).project(c); return [cv.left + (_pv.x + 1) / 2 * cv.width, cv.top + (1 - _pv.y) / 2 * cv.height]; };
    for (const [dx, dy, dz] of [[-0.5, 0, 0], [0.5, 0, 0], [-0.5, H, 0], [0.5, H, 0], [0, 0, -0.35], [0, 0, 0.35]]) { const [sx, sy] = P(dx, dy, dz); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    for (const [dx, dy] of [[-TAG_W / 2, H + TAG_Y - TAG_H / 2], [TAG_W / 2, H + TAG_Y - TAG_H / 2], [-TAG_W / 2, H + TAG_Y + TAG_H / 2], [TAG_W / 2, H + TAG_Y + TAG_H / 2]]) { const [sx, sy] = P(dx, dy, 0); tx0 = Math.min(tx0, sx); tx1 = Math.max(tx1, sx); ty0 = Math.min(ty0, sy); ty1 = Math.max(ty1, sy); }
    const body = { x0, y0, x1, y1 }, tag = { x0: tx0, y0: ty0, x1: tx1, y1: ty1 }, up = { x0, y0, x1, y1: y0 + (y1 - y0) * (PZ.upK || 0.45) };
    return { body, tag, up, all: { x0: Math.min(x0, tx0), y0: Math.min(y0, ty0), x1: Math.max(x1, tx1), y1: Math.max(y1, ty1) } };
  }

  function plazaSolve() {
    const R = TG.R, cv = R.renderer.domElement.getBoundingClientRect(), W = cv.width, Hh = cv.height, cams = titleCams(), ui = uiRects(), hard = ui.filter((u) => !u.soft);
    const hh = ((TG.hero && TG.hero.height) || 2.75) * 1.08, hcams = PZ.heroAll ? titleCams([0, 'cur', 'max']) : cams, hero = cams.map((c, i) => {
      let u = null; for (let j = 0; j < hcams.length; j++) { if (hcams.length !== cams.length && (j % 2) !== (i % 2)) continue; if (hcams.length === cams.length && j !== i) continue; const b = rectAt(hcams[j], 0, 3.5, hh, cv).body; u = u ? { x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) } : b; } return u; });
    const cols = (TG.AR && TG.AR.colliders) || [], ids = PLAZA_IDS.filter((id) => PZ.list[id]);
    const cand = []; for (let x = -7; x <= 7.01; x += 0.25) for (let z = -3; z <= 7.51; z += 0.25) { if (TG.dm.hypot(x, z - 3.5) < 2.1) continue; if (cols.some((c) => TG.dm.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue; cand.push([x, z]); }
    const lowK = PZ.lowK == null ? 0.4 : PZ.lowK, upK = PZ.upK == null ? 0.22 : PZ.upK; if (PZ.tagY != null) TAG_Y = PZ.tagY;
    const feas = (id, k) => {
      const dv = PLAZA_DIR[id], H = (HEIGHT[id] || 2.75) * k, out = [];
      for (const [x, z] of cand) {
        const rs = []; let ok = true;
        for (let i = 0; i < cams.length && ok; i++) {
          const r = rectAt(cams[i], x, z, H, cv); rs.push(r); const pd = PZ.pad == null ? 3 : PZ.pad; r.all = { x0: r.all.x0 - pd, y0: r.all.y0 - pd, x1: r.all.x1 + pd, y1: r.all.y1 + pd };
          const top = { x0: r.all.x0, y0: r.all.y0, x1: r.all.x1, y1: r.body.y1 - (r.body.y1 - r.body.y0) * lowK };
          if (r.all.x0 < 4 || r.all.x1 > W - 4 || r.all.y0 < 4 || r.all.y1 > Hh - 4) ok = false;
          else if (hitUI(ui, top) || hitUI(hard, r.all)) ok = false;
          else if (z < 3.5 && (ov(r.tag, hero[i]) || ov({ x0: r.body.x0, y0: r.body.y0, x1: r.body.x1, y1: r.body.y0 + (r.body.y1 - r.body.y0) * upK }, hero[i]))) ok = false;
          else if (z >= 3.5 && ov(r.all, hero[i])) ok = false;
        }
        if (!ok) continue;
        const dx = x, dz = z - 3.5, L = TG.dm.hypot(dx, dz) || 1; out.push({ id, x, z, k, rs, s: (dx * dv[0] + dz * dv[1]) / L - Math.abs(L - 3.2) * 0.05 });
      }
      return out.sort((a, b) => b.s - a.s).slice(0, 160);
    };
    const head = (r) => ({ x0: r.body.x0, y0: r.body.y0, x1: r.body.x1, y1: r.body.y0 + (r.body.y1 - r.body.y0) * upK });
    const clash = (a, b) => TG.dm.hypot(a.x - b.x, a.z - b.z) < 0.95 || a.rs.some((r, i) => { const t = b.rs[i], fr = a.z > b.z ? r : t, bk = a.z > b.z ? t : r;
      return ov(r.tag, t.tag) || ov(fr.all, bk.tag) || ov(fr.all, head(bk)) || ov(bk.tag, head(fr)); });
    const ks = PZ.ks || [1, 0.9, 0.8, 0.7, 0.6, 0.55, 0.5];
    for (let want = ids.length; want >= 1; want--) {
      for (const k of ks) {
        const L = ids.map((id) => feas(id, k)); let best = null, tries = 0; if (PZ.dbg) PZ.dbg[want + ":" + k] = L.map((l) => l.length).join("/");
        const pick = (i, got) => {
          if (best || ++tries > 60000) return; if (got.length === want) { best = got.slice(); return; } if (i >= ids.length || got.length + (ids.length - i) < want) return;
          for (const q of L[i]) { if (got.some((g) => clash(g, q))) continue; got.push(q); pick(i + 1, got); got.pop(); if (best) return; }
          if (ids.length - i - 1 >= want - got.length) pick(i + 1, got);
        };
        pick(0, []);
        if (best) { const res = {}; best.forEach((h) => { res[h.id] = { x: h.x, z: h.z, k: h.k, ry: TG.dm.atan2(0 - h.x, 3.5 - h.z) * 0.35 }; }); PZ.sh0 = shNow(); return res; }
      }
    }
    return {};
  }
  function plazaPlace(p, id, s) {
    const v = p.v; if (!s) { p.v.root.visible = false; p.deco.g.visible = false; p.placed = 'none'; return; }
    for (const k in v.act) v.act[k].stop(); const a = v.act.idle || v.act.cheer; if (a) { a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.time = p.t % (a.getClip().duration || 1); a.play(); }
    v.root.position.set(s.x, 0, s.z); v.root.rotation.y = s.ry; v.root.scale.setScalar(s.k); v.root.visible = true; v.ring.visible = false; shadowOn(v, false); v.pw = 1; v.plaza = true;
    p.k = s.k; p.deco.g.position.set(s.x, 0, s.z); p.deco.g.scale.setScalar(s.k); p.deco.g.visible = true; p.placed = true; p.joy = 0; p.slot = s;
  }
  function plazaHideAll() { for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed) { if (RS.vis !== p.v) p.v.root.visible = false; p.deco.g.visible = false; p.placed = false; } } PZ.on = false; PZ.key = ''; PZ.solveAt = -1; }
  function plazaPick(id, how) {
    const G = TG.G, DN = TG.DN, H = TG.H, dun = PLAZA_DUN[id], d = TG.DUNGEONS[dun]; if (!G || !DN || !d || G.phase !== 'title') return false;
    const now = performance.now(); if (PZ.cool[id] && now - PZ.cool[id] < 1500) return false; PZ.cool[id] = now;
    const box = document.getElementById('sselTitle'), txt = document.getElementById('sselTitleTxt');
    const say = (s, f) => { if (txt) txt.textContent = s; if (box && H.sselFace) H.sselFace(box, f, true); };
    const p = PZ.list[id]; if (p) { p.joy = 1.6; const a = p.v.act.joy || p.v.act.cheer; if (a) { for (const k in p.v.act) p.v.act[k].stop(); a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.play(); } }
    if (TG.A && TG.A.ui) TG.A.ui(1.0);
    if (!(G.tutDone && G.tutDone())) { say('먼저 「방송 파이프 굴」에서 연습하고 와! 그다음에 ' + d.ownerName + ' 던전 가자~', 'wink'); return false; }
    const ok = DN.select(dun, DN.sel.dun === dun ? DN.sel.lv : Math.min(DN.cleared(dun) + 1, DN.maxPick(dun)));
    if (ok) { if (H.dunClose) H.dunClose(); say('다음은 「' + d.name + '」! ' + d.ownerName + '(이)가 기다려~', 'cheer'); PZ.picks++; PZ.last = { id, dun, how }; }
    return ok;
  }
  RS.plazaPick = plazaPick; RS.plazaSolve = plazaSolve; RS.plazaRectAt = (x, z, H) => titleCams().map((c) => rectAt(c, x, z, H, TG.R.renderer.domElement.getBoundingClientRect()).all); RS.plazaUI = uiRects; RS.plazaHit = (q) => hitUI(uiRects(), q);

  const _pv = new T.Vector3();
  function plazaRect(p) {
    const c = TG.R.camera, cv = TG.R.renderer.domElement.getBoundingClientRect(), r = p.v.root.position, H = (HEIGHT[p.v.id] || 2.75) * (p.k || 1);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; c.updateMatrixWorld();
    for (const [dx, dy, dz] of [[-0.55, 0, 0], [0.55, 0, 0], [-0.55, H, 0], [0.55, H, 0], [0, 0, -0.4], [0, 0, 0.4], [-0.75, H + 0.62, 0], [0.75, H + 0.62, 0]]) {
      _pv.set(r.x + dx, dy, r.z + dz).project(c); const sx = cv.left + (_pv.x + 1) / 2 * cv.width, sy = cv.top + (1 - _pv.y) / 2 * cv.height;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    _pv.set(r.x, H + 0.32, r.z).project(c); const tagY = cv.top + (1 - _pv.y) / 2 * cv.height;
    return { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1), tagY: Math.round(tagY) };
  }
  RS.plazaCheck = function () {
    const cv = TG.R.renderer.domElement.getBoundingClientRect(), ui = uiRects(), hard = ui.filter((u) => !u.soft), c = TG.R.camera, out = [], rs = {};
    for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed !== true) continue; const r = rectAt(c, p.v.root.position.x, p.v.root.position.z, (HEIGHT[id] || 2.75) * p.k, cv); rs[id] = r;
      const top = { x0: r.all.x0, y0: r.all.y0, x1: r.all.x1, y1: r.body.y1 - (r.body.y1 - r.body.y0) * 0.4 };
      if (hitUI(ui, top) || hitUI(hard, r.all)) out.push(id + ':ui'); if (r.all.x0 < 0 || r.all.x1 > cv.width || r.all.y0 < 0 || r.all.y1 > cv.height) out.push(id + ':edge'); }
    const ids = Object.keys(rs); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (ov(rs[ids[i]].tag, rs[ids[j]].tag)) out.push(ids[i] + '/' + ids[j] + ':tag');
    return { n: ids.length, bad: out, rects: Object.fromEntries(ids.map((id) => [id, rs[id].all])) };
  };
  RS.plazaInfo = function () {
    const o = {}; for (const id in PZ.list) { const p = PZ.list[id]; o[id] = { placed: p.placed === true, vis: p.v.root.visible && p.deco.g.visible, x: p.v.root.position.x, z: p.v.root.position.z, sel: p.deco.sel.visible, shadow: (() => { let s = false; p.v.model.traverse((m) => { if (m.isMesh && m.castShadow) s = true; }); return s; })(), rect: p.placed === true ? plazaRect(p) : null, k: p.k || null, pose: p.v.pw, tag: p.deco.tag.material.map ? true : false }; }
    return { on: PZ.on, got: PZ.got || null, ids: Object.keys(PZ.list), failed: Object.keys(PZ.failed), done: !!PZ.done, picks: PZ.picks, last: PZ.last || null, list: o };
  };
  const plazaKey = () => TG.R.w + 'x' + TG.R.h + ':' + Object.keys(PZ.list).join(',') + ':' + TG.heroId + ':' + (TG.G.tutDone && TG.G.tutDone() ? 1 : 0);
  RS.plazaLock = function () { return !!(TG.PLAZA_RES && PZ.on && PZ.key && PZ.got && PZ.key === plazaKey()); };
  function plazaDraw(dt) {
    const G = TG.G; if (!G || !scene) return;
    if (!TG.PLAZA_RES) { if (PZ.on) plazaHideAll(); return; }
    const title = G.phase === 'title' && !G.themeId;
    if (!title) { if (PZ.on) plazaHideAll(); PZ.since = 0; return; }
    if (!PZ.started) { PZ.wait = (PZ.wait || 0) + dt; if (PZ.wait > 1.2 && TG.M && TG.M.ensure) plazaStart(); }
    PZ.on = true; PZ.t += dt;
    const PL = TG.PL, sel = TG.DN && TG.DN.sel ? TG.DN.sel.dun : null;
    PZ.since = (PZ.since || 0) + dt;
    const key = plazaKey(); {
      if (PZ.done && Object.keys(PZ.list).length && !PZ.stable) { PZ.stable = true; PZ.stT = 0; } PZ.stT = (PZ.stT || 0) + dt;
      { const G2 = TG.G, a = G2.titleShiftT || 0, b = G2.titleShift || 0, fa = G2.titleFitT || 1, fb = G2.titleFit || 1;
        const calm = Math.abs(a - b) < 0.03 && Math.abs(fa - fb) < 0.01 && Math.abs(a - (PZ.lastSh == null ? a : PZ.lastSh)) < 0.01; PZ.lastSh = a; PZ.calmT = calm ? (PZ.calmT || 0) + dt : 0; }
      if (PZ.stable && key !== PZ.key && PZ.since > 0.7 && PZ.stT > 0.8 && (PZ.calmT > 0.4 || PZ.stT > 4)) { const got = PZ.fixed || plazaSolve(); PZ.key = key; PZ.got = got; for (const id in PZ.list) plazaPlace(PZ.list[id], id, got[id]); } }
    for (const id in PZ.list) {
      const p = PZ.list[id], v = p.v; if (p.placed !== true) continue;
      p.t += dt; v.mixer.update(dt); if (v.head && v.hs !== 1) v.head.scale.setScalar(v.head0 * v.hs);
      if (p.joy > 0) { p.joy -= dt; if (p.joy <= 0) plazaPlace(p, id, p.slot); }
      applyPose(v, 0, p.t);
      const H = HEIGHT[id] || 2.75, bob = TG.dm.sin(p.t * 2.2) * 0.04;
      const kk = p.k || 1; p.deco.tag.scale.setScalar(1 / kk); p.deco.tag.position.set(0, H + (TAG_Y + bob) / kk, 0);   p.deco.tag.quaternion.copy(TG.R.camera.quaternion);
      const on = sel === PLAZA_DUN[id]; p.deco.sel.visible = on; if (on) p.deco.sel.material.opacity = 0.6 + 0.25 * TG.dm.sin(p.t * 5);

      if (PL && PL.root && PL.root.visible && !G.heroWait) { const dd = TG.dm.hypot(PL.x - v.root.position.x, PL.z - v.root.position.z), nearNow = dd < 1.7; if (nearNow && PZ.near[id] === false) plazaPick(id, 'near'); PZ.near[id] = nearNow; }
    }
  }

  let pdn = null;
  window.addEventListener('pointerdown', (e) => { pdn = { x: e.clientX, y: e.clientY, t: performance.now(), ok: !(e.target && e.target.closest && e.target.closest('button, input, a, .panel, #charPick, #dunPick, #sselTitle')) }; }, true);
  window.addEventListener('pointerup', (e) => {
    const d = pdn; pdn = null; if (!d || !d.ok || !PZ.on || performance.now() - d.t > 600 || TG.dm.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    let best = null, bz = -1e9;
    for (const id in PZ.list) { const p = PZ.list[id]; if (p.placed !== true) continue; const r = plazaRect(p); if (e.clientX >= r.x0 && e.clientX <= r.x1 && e.clientY >= r.y0 && e.clientY <= r.y1 && p.v.root.position.z > bz) { best = id; bz = p.v.root.position.z; } }
    if (best) plazaPick(best, 'tap');
  }, true);
})();
