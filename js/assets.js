


(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const M = (TG.M = {});
  const HERO_PACK = { berri: 1, gunner: 1, moshee: 1, sseni: 1, poy: 1, loki: 1, killaton: 1, pet_ssel: 1, pet_kkoma: 1, rogun: 1, annaconda: 1, haena: 1, deta: 1, woad: 1 };
  const loading = {}, parsed = {};

  function parse(name) {
    return new Promise((ok, bad) => {
      const b64 = window.TG_MODELS && window.TG_MODELS[name];
      if (!b64) { bad(new Error('모델 없음: ' + name)); return; }
      new T.GLTFLoader().parse(TG.b64ToBuf(b64), '', ok, bad);
    });
  }


  M.ensure = function (name) {
    if (window.TG_MODELS && window.TG_MODELS[name]) return Promise.resolve();
    if (!HERO_PACK[name]) return Promise.reject(new Error('모델 없음: ' + name));
    if (loading[name]) return loading[name];
    loading[name] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = 'js/pack_hero_' + name + '.js'; s.async = true;
      s.onload = () => { if (window.TG_MODELS && window.TG_MODELS[name]) ok(); else { delete loading[name]; s.remove(); bad(new Error('묶음에 모델 없음: ' + name)); } };
      s.onerror = () => { delete loading[name]; s.remove(); bad(new Error('묶음 못 받음: ' + name)); };
      document.head.appendChild(s);
    });
    return loading[name];
  };

  M.hero = function (name) {
    if (M.gltf && M.gltf[name]) return Promise.resolve(M.gltf[name]);
    if (parsed[name]) return parsed[name];
    parsed[name] = M.ensure(name).then(() => parse(name)).then((g) => { M.gltf = M.gltf || {}; M.gltf[name] = g; return g; }).catch((e) => { delete parsed[name]; throw e; });
    return parsed[name];
  };
  M.has = (name) => !!(M.gltf && M.gltf[name]);


  function prop(gltf, o) {
    let mesh = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => { if (m.isMesh && !mesh) mesh = m; });
    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (o.rotY) geo.rotateY(o.rotY);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, size = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    if (o.foot) {
      const Q = geo.getAttribute('position'), lim = bb.min.y + size.y * 0.08; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < Q.count; i++) if (Q.getY(i) <= lim) { const x = Q.getX(i), z = Q.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      c.x = (x0 + x1) / 2; c.z = (z0 + z1) / 2;
    }
    geo.translate(-c.x, -bb.min.y, -c.z);
    const s = o.width ? o.width / Math.max(size.x, size.z) : o.height / size.y;
    geo.scale(s, s, s);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    TG.R.addOutlineNormals(geo);
    const src = mesh.material;
    const map = src.map || null;
    if (map) { map.anisotropy = TG.R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; }
    const mat = TG.R.toon(Object.assign({ map }, o.mat || {}));
    return { geo, mat, size: size.multiplyScalar(s) };
  }



  function bossGeo(gltf, height) { return fogGeo(gltf, height, { base: 0x77729a }); }
  function fogGeo(gltf, height, o) {
    let mesh = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => { if (m.isMesh && !mesh) mesh = m; });
    let geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
    if (geo.index && !o.keep) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (o.rotY) geo.rotateY(o.rotY);
    if (o.rotX) geo.rotateX(o.rotX);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, size = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    geo.translate(-c.x, -bb.min.y, -c.z); const s = height / size.y; geo.scale(s, s, s); if (o.fit) geo.scale(o.fit[0], o.fit[1], o.fit[2]); if (o.bottom) geo.translate(0, o.bottom, 0);
    const CAP = o.cap || 2.4;
    const img = mesh.material.map && mesh.material.map.image, uv = geo.getAttribute('uv'), n = geo.getAttribute('position').count;
    const col = new Float32Array(n * 3).fill(1);
    if (img && uv) {
      const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const px = cx.getImageData(0, 0, W, H).data;
      const c0 = new T.Color(), c1 = new T.Color(o.base), fy = mesh.material.map.flipY;
      for (let i = 0; i < n; i++) {
        const u = uv.getX(i) - Math.floor(uv.getX(i)), v = uv.getY(i) - Math.floor(uv.getY(i));
        const x = Math.min(W - 1, (u * W) | 0), y = Math.min(H - 1, ((fy ? 1 - v : v) * H) | 0), o = (y * W + x) * 4;
        c0.setRGB(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255, T.SRGBColorSpace);
        let r = c0.r / c1.r, gg = c0.g / c1.g, b = c0.b / c1.b; const mx = Math.max(r, gg, b); if (mx > CAP) { const k = CAP / mx; r *= k; gg *= k; b *= k; }
        col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
      }
    }
    if (o.smooth) {
      const P = geo.getAttribute('position'), id = new Int32Array(n), key = new Map(); let m = 0;
      for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 400) + '_' + Math.round(P.getY(i) * 400) + '_' + Math.round(P.getZ(i) * 400); let v = key.get(k); if (v === undefined) { v = m++; key.set(k, v); } id[i] = v; }
      let c = new Float32Array(m * 3); const cnt = new Float32Array(m);
      for (let i = 0; i < n; i++) { const v = id[i]; c[v * 3] += col[i * 3]; c[v * 3 + 1] += col[i * 3 + 1]; c[v * 3 + 2] += col[i * 3 + 2]; cnt[v]++; }
      for (let v = 0; v < m; v++) { c[v * 3] /= cnt[v]; c[v * 3 + 1] /= cnt[v]; c[v * 3 + 2] /= cnt[v]; }
      const ix = geo.index, tn = (ix ? ix.count : n) / 3, at = (t, j) => id[ix ? ix.getX(t * 3 + j) : t * 3 + j];
      for (let it = 0; it < o.smooth; it++) {
        const s2 = new Float32Array(m * 3), k2 = new Float32Array(m);
        for (let t = 0; t < tn; t++) { const a = at(t, 0), b = at(t, 1), d = at(t, 2); for (const [u, w] of [[a, b], [b, d], [d, a], [b, a], [d, b], [a, d]]) { s2[u * 3] += c[w * 3]; s2[u * 3 + 1] += c[w * 3 + 1]; s2[u * 3 + 2] += c[w * 3 + 2]; k2[u]++; } }
        const nx = new Float32Array(m * 3); for (let v = 0; v < m; v++) for (let j = 0; j < 3; j++) nx[v * 3 + j] = k2[v] ? 0.5 * c[v * 3 + j] + 0.5 * s2[v * 3 + j] / k2[v] : c[v * 3 + j]; c = nx;
      }
      for (let i = 0; i < n; i++) { const v = id[i]; col[i * 3] = c[v * 3]; col[i * 3 + 1] = c[v * 3 + 1]; col[i * 3 + 2] = c[v * 3 + 2]; }
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.vc = true;
    return geo;
  }

  M.parse = parse;
  const rest = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 80); });


  const BASE = ['sefo', 'tick', 'tower', 'speaker', 'crate', 'shop', 'house', 'lamp', 'fog_pipe_bubble', 'fog_pipe_clump', 'fog_pipe_echo', 'fog_pipe_boss', 'pipe_planter'];
  const DUN_PACK = { sefo_dome: ['dome1', 'dome2'], gunner_camp: ['camp'], moshee_mirror: ['mirror'], sseni_hall: ['hall'], berri_orchard: ['orchard'] };
  const DUN_NAMES = {
    sefo_dome: ['dome_vault', 'dome_ball', 'dome_beam', 'dome_podium', 'dome_boss', 'fog_dome_ball', 'fog_dome_hula', 'fog_dome_ribbon', 'dome_podium2', 'dome_stand', 'dome_flag', 'dome_tramp', 'dome_cone', 'dome_board'],
    gunner_camp: ['camp_sand', 'camp_tire', 'camp_hurdle', 'camp_tower', 'camp_boss', 'fog_camp_march', 'fog_camp_tire', 'fog_camp_radio'],
    moshee_mirror: ['mirror_cube', 'mirror_pillar', 'mirror_wall', 'mirror_center', 'fog_mirror_cube', 'fog_mirror_dark', 'fog_mirror_shard', 'mirror_boss'],
    sseni_hall: ['hall_block', 'hall_light', 'hall_rope', 'hall_stage', 'fog_hall_star', 'fog_hall_ball', 'fog_hall_comet', 'hall_boss'],
    berri_orchard: ['orchard_basket', 'orchard_tree', 'orchard_fence', 'orchard_cart', 'fog_orchard_seed', 'fog_orchard_berry', 'fog_orchard_sprout', 'orchard_boss'],
  };
  const FG = (G, n, h, o) => (G[n] ? fogGeo(G[n], h, o) : null), F3 = (M.fog3 = {});

  const DUN_BUILD = {
    sefo_dome(G) {

      if (G.dome_vault && G.dome_ball && G.dome_beam && G.dome_podium) {
        const dm = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2 };
        M.dome = { vault: prop(G.dome_vault, { height: 1.5, mat: dm }), ball: prop(G.dome_ball, { height: 2.0, mat: dm }), beam: prop(G.dome_beam, { width: 3.3, mat: dm }), podium: prop(G.dome_podium, { width: 8.4, mat: dm }) };
      }
      if (G.dome_boss) M.domeBoss = bossGeo(G.dome_boss, 5.6);
      {
        const dm = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2 }, P2 = (n, o) => (G[n] ? prop(G[n], Object.assign({ mat: dm }, o)) : null);
        M.dome2 = { podium: P2('dome_podium2', { width: 8.0 }), flag: P2('dome_flag', { height: 3.4, foot: true }), tramp: P2('dome_tramp', { width: 1.9 }), cone: P2('dome_cone', { height: 1.25 }), board: P2('dome_board', { width: 4.2 }), stand: P2('dome_stand', { width: 11 }) };
      }
      F3.sefo_dome = { bubble: FG(G, 'fog_dome_ball', 1.42, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_dome_hula', 1.95, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_dome_ribbon', 1.75, { base: 0x6f94e4, bottom: -0.6, keep: true }) };
    },
    gunner_camp(G) {

      if (G.camp_sand && G.camp_tire && G.camp_hurdle && G.camp_tower) {
        const cm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.2 };
        M.camp = { sand: prop(G.camp_sand, { height: 1.3, mat: cm }), tire: prop(G.camp_tire, { height: 1.65, mat: cm }), hurdle: prop(G.camp_hurdle, { width: 3.0, mat: cm }), tower: prop(G.camp_tower, { width: 7.6, mat: cm }) };
      }
      if (G.camp_boss) M.campBoss = fogGeo(G.camp_boss, 4.6, { base: 0x8a8f5a, smooth: 3, rotX: -0.5 });
      F3.gunner_camp = { bubble: FG(G, 'fog_camp_march', 1.62, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_camp_tire', 2.45, { base: 0x8c88ac, bottom: -0.4, keep: true }), echo: FG(G, 'fog_camp_radio', 1.95, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    moshee_mirror(G) {
      { const pm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.3 }, pk = { cut: true, gain: 0.82, gamma: 1.08, sat: 1.25, rim: 0.3, spec: 0.3 };
        if (G.mirror_cube && G.mirror_pillar && G.mirror_wall) M.mirror = { cube: prop(G.mirror_cube, { height: 1.6, mat: pk }), pillar: prop(G.mirror_pillar, { height: 3.0, mat: pk }), wall: prop(G.mirror_wall, { width: 3.0, mat: pm }), center: G.mirror_center ? prop(G.mirror_center, { width: 8.8, mat: pm }) : null };
      }
      if (G.mirror_boss) M.mirrorBoss = fogGeo(G.mirror_boss, 5.0, { base: 0x3c4066, cap: 30, rotX: -0.2 });
      F3.moshee_mirror = { bubble: FG(G, 'fog_mirror_cube', 1.4, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_mirror_dark', 2.3, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_mirror_shard', 1.7, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    sseni_hall(G) {
      { const pm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.3 }, pk = { cut: true, gain: 0.82, gamma: 1.08, sat: 1.25, rim: 0.3, spec: 0.3 };
        if (G.hall_block && G.hall_light && G.hall_rope) M.hall = { block: prop(G.hall_block, { height: 1.25, mat: pm }), light: prop(G.hall_light, { height: 2.7, mat: pm }), rope: prop(G.hall_rope, { width: 3.0, mat: pm }), stage: G.hall_stage ? prop(G.hall_stage, { width: 7.4, mat: pm }) : null };
      }
      if (G.hall_boss) M.hallBoss = fogGeo(G.hall_boss, 4.5, { base: 0xd8dcee, cap: 6, rotX: -0.2, fit: [1 / 1.06, 1 / 0.8, 1 / 1.06] });
      F3.sseni_hall = { bubble: FG(G, 'fog_hall_star', 1.6, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_hall_ball', 2.3, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_hall_comet', 1.8, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    berri_orchard(G) {

      if (G.orchard_basket && G.orchard_tree && G.orchard_fence) { const om = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.95, rim: 0.34, spec: 0.2 };
        M.orchard = { basket: prop(G.orchard_basket, { height: 1.5, mat: om }), tree: prop(G.orchard_tree, { height: 3.3, mat: om }), fence: prop(G.orchard_fence, { width: 3.0, mat: om }), cart: G.orchard_cart ? prop(G.orchard_cart, { width: 7.6, mat: om }) : null }; }
      if (G.orchard_boss) M.orchardBoss = fogGeo(G.orchard_boss, 6.2, { base: 0x8fb86a, cap: 8, rotX: -0.12, fit: [1, 1 / 1.18, 1] });
      F3.berri_orchard = { bubble: FG(G, 'fog_orchard_seed', 1.7, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_orchard_berry', 2.2, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_orchard_sprout', 2.0, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
  };
  const has = (n) => !!(window.TG_MODELS && window.TG_MODELS[n]);
  const packP = {}, dunSt = {};
  function pack(name) {
    if (packP[name]) return packP[name];
    return (packP[name] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = 'js/pack_' + name + '.js' + (window.GZ_VER ? '?v=' + window.GZ_VER : ''); s.async = true;
      s.onload = () => ok();
      s.onerror = () => { delete packP[name]; s.remove(); bad(new Error('묶음 못 받음: ' + name)); };
      document.head.appendChild(s);
    }));
  }
  M.dunNeed = (id) => !!DUN_PACK[id] && !(dunSt[id] && dunSt[id].done);
  M.dunVer = (id) => (dunSt[id] && dunSt[id].ver) || 0;
  M.dunTry = (id) => { const st = dunSt[id]; return M.dunNeed(id) && !(st && st.fetch && st.slow && !st.got); };

  M.dun = function (id, ms) {
    if (!M.dunNeed(id)) return Promise.resolve(false);
    const st = dunSt[id] || (dunSt[id] = { ver: 0, n: 0 });
    if (st.busy) return st.busy;
    if (!st.fetch) { st.slow = st.got = false; st.fetch = Promise.all(DUN_PACK[id].map((n) => pack(n).catch((e) => console.warn(e.message)))).then(() => { st.got = true; }); }
    const wait = st.slow ? Promise.resolve() : Promise.race([st.fetch, new Promise((r) => setTimeout(r, ms || 8000))]);
    return (st.busy = wait.then(() => {
      if (!st.got) { st.slow = true; console.warn('던전 3D 가 늦음 — 옛 도형으로 시작: ' + id); return false; }
      st.fetch = null;
      const names = DUN_NAMES[id].filter(has);
      if (names.length <= st.n) return false;
      const G = {};
      return names.reduce((c, n) => c.then(rest).then(() => parse(n)).then((g) => { G[n] = g; }), Promise.resolve()).then(() => {
        DUN_BUILD[id](G); st.n = names.length; st.ver++; st.done = names.length === DUN_NAMES[id].length; return true;
      });
    }).catch((e) => { console.warn('던전 3D 만들기 실패 — 옛 도형으로: ' + id, e); return false; }).then((r) => { st.busy = null; return r; }));
  };

  M.load = function (onProgress) {
    const names = BASE.concat(...Object.keys(DUN_NAMES).map((k) => DUN_NAMES[k])).filter(has);

    const heroes = [TG.hero && TG.hero.model, TG.assist && TG.assist.model].filter((n, i, a) => n && n !== 'sefo' && HERO_PACK[n] && a.indexOf(n) === i);
    const total = names.length + heroes.length;
    let done = 0;
    const list0 = [];
    let chain = Promise.all(heroes.map((h) => M.ensure(h).catch((e) => console.warn(e.message)))).then(() => undefined);
    names.forEach((n) => { chain = chain.then(rest).then(() => parse(n)).then((g) => { done++; onProgress && onProgress(done / total); list0.push([n, g]); }); });
    heroes.forEach((n) => { chain = chain.then(rest).then(() => M.hero(n).catch((e) => console.warn(e.message))).then(() => { done++; onProgress && onProgress(done / total); }); });
    return chain.then(rest).then(() => list0)
      .then((list) => {
        const G = Object.fromEntries(list);
        const F = -Math.PI / 2;
        M.sefoGltf = G.sefo;
        M.gltf = Object.assign({ sefo: G.sefo }, M.gltf || {});
        M.tick = prop(G.tick, { rotY: F, height: 2.0, mat: { teal: true, gain: 1.25, gamma: 0.9, sat: 1.15, rim: 0.5, spec: 0.55, inst: true } });

        M.tower = prop(G.tower, { rotY: F, height: 8.6, mat: { cut: true, gain: 1.08, gamma: 0.95, sat: 0.96, rim: 0.34, spec: 0.22 } });
        M.speaker = prop(G.speaker, { rotY: F, height: 1.9, mat: { cut: true, gain: 1.06, gamma: 0.94, sat: 0.86, rim: 0.36, spec: 0.3 } });
        M.crate = prop(G.crate, { rotY: 0, height: 1.5, mat: { cut: true, gain: 0.98, gamma: 0.98, sat: 0.82, rim: 0.32, spec: 0.18 } });
        if (G.shop) M.shop = prop(G.shop, { rotY: F, height: 7.5, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.house) M.house = prop(G.house, { rotY: F, height: 8.2, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.lamp) M.lamp = prop(G.lamp, { rotY: F, height: 4.6, mat: { cut: true, gain: 1.05, gamma: 0.95, sat: 0.88, rim: 0.36, spec: 0.3 } });
        if (G.pipe_planter) M.planter = prop(G.pipe_planter, { height: 1.9, mat: { cut: true, gain: 1.0, gamma: 0.97, sat: 0.88, rim: 0.32, spec: 0.2 } });

        F3.pipe = { bubble: FG(G, 'fog_pipe_bubble', 1.4, { base: 0x9c98b8, bottom: -0.62, keep: true }), clump: FG(G, 'fog_pipe_clump', 2.05, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_pipe_echo', 1.7, { base: 0x6f94e4, bottom: -0.64, keep: true }), boss: FG(G, 'fog_pipe_boss', 4.9, { base: 0x77729a, bottom: -0.1 }) };
        for (const id in DUN_BUILD) { DUN_BUILD[id](G); const n = DUN_NAMES[id].filter((k) => G[k]).length; if (n) dunSt[id] = { ver: 1, n, done: n === DUN_NAMES[id].length }; }
      });
  };
})();
