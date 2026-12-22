/* 톱니골 던전 — GLB 풀기 (TG_MODELS base64 → GLTFLoader.parse). 네트워크 요청 0
   11-16 MOSHEE: 주인공 GLB(베리·허조교·MOSHEE)는 js/pack_hero_<이름>.js 로 따로 묶여 있음(묶음 나누기) — 첫 로딩은 SEFO + 소품만(pack_models.js),
   고른 주인공·보조 것만 <script> 태그로 받아 TG_MODELS 에 넣음(M.ensure). file:// 로 열어도 됨(fetch 아님) */
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const M = (TG.M = {});
  const HERO_PACK = { berri: 1, gunner: 1, moshee: 1, sseni: 1, poy: 1, loki: 1, killaton: 1, pet_ssel: 1, pet_kkoma: 1, rogun: 1, annaconda: 1, haena: 1, deta: 1, woad: 1 }; // 12-06 주민 5명 던전 주인(js/resident.js — 던전 들어갈 때만 받음) // 11-30 펫 3D 쎌·꼬마 쎌(js/pet.js — 고른 펫 것만 받음) // 11-28 주민 던전 주인 3명(js/resident.js — 던전 들어갈 때만 받음) // 따로 묶인 주인공 모델 (묶음 나누기와 같게). 11-16 쎄니 추가
  const loading = {}, parsed = {};

  function parse(name) {
    return new Promise((ok, bad) => {
      const b64 = window.TG_MODELS && window.TG_MODELS[name];
      if (!b64) { bad(new Error('모델 없음: ' + name)); return; }
      new T.GLTFLoader().parse(TG.b64ToBuf(b64), '', ok, bad);
    });
  }

  // 주인공 묶음 받기(한 번만): 끝나면 TG_MODELS[name] 이 있음. 이미 있으면 바로
  M.ensure = function (name) {
    if (window.TG_MODELS && window.TG_MODELS[name]) return Promise.resolve();
    if (!HERO_PACK[name]) return Promise.reject(new Error('모델 없음: ' + name));
    if (loading[name]) return loading[name];
    loading[name] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = 'js/pack_hero_' + name + '.js'; s.async = true;
      s.onload = () => { if (window.TG_MODELS && window.TG_MODELS[name]) ok(); else { delete loading[name]; s.remove(); bad(new Error('묶음에 모델 없음: ' + name)); } }; // 실패하면 다시 누를 때 재시도
      s.onerror = () => { delete loading[name]; s.remove(); bad(new Error('묶음 못 받음: ' + name)); };
      document.head.appendChild(s);
    });
    return loading[name];
  };
  // 주인공 모델 풀기(한 번만) → M.gltf[name]. 보조용 두 번째 사본은 M.ensure(name).then(() => M.parse(name)) 로 따로
  M.hero = function (name) {
    if (M.gltf && M.gltf[name]) return Promise.resolve(M.gltf[name]);
    if (parsed[name]) return parsed[name];
    parsed[name] = M.ensure(name).then(() => parse(name)).then((g) => { M.gltf = M.gltf || {}; M.gltf[name] = g; return g; }).catch((e) => { delete parsed[name]; throw e; });
    return parsed[name];
  };
  M.has = (name) => !!(M.gltf && M.gltf[name]);

  // 정적 소품: 메시 하나 → (회전, 바닥 0, 높이 맞춤) 구운 기하 + 툰 재질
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
    if (o.foot) { // 12-22 발(맨 아래 8%) 가운데를 자리에 맞춤 — 깃발처럼 기둥이 한쪽에 있는 모델
      const Q = geo.getAttribute('position'), lim = bb.min.y + size.y * 0.08; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < Q.count; i++) if (Q.getY(i) <= lim) { const x = Q.getX(i), z = Q.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      c.x = (x0 + x1) / 2; c.z = (z0 + z1) / 2;
    }
    geo.translate(-c.x, -bb.min.y, -c.z);
    const s = o.width ? o.width / Math.max(size.x, size.z) : o.height / size.y; // 12-07 width = 긴 변 맞춤(평균대·단상)
    geo.scale(s, s, s);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    TG.R.addOutlineNormals(geo);
    const src = mesh.material;
    const map = src.map || null;
    if (map) { map.anisotropy = TG.R.maxAniso || 4; map.colorSpace = T.SRGBColorSpace; }
    const mat = TG.R.toon(Object.assign({ map }, o.mat || {}));
    return { geo, mat, size: size.multiplyScalar(s) };
  }

  // 12-07 보스 몸: 그림 색을 정점 색으로 구움(안개 재질 = 몸 색 × 정점 색, looks.js paint 와 같은 비율·2.4 한도) → 얼굴·깜빡임·고치 효과는 그대로
  // 12-08 안개 졸개도 같은 방법(fogGeo): o = { base: 재질 몸 색, bottom: 바닥 y(옛 모양과 같은 자리), keep: 인덱스 유지(인스턴스 많은 졸개 — 정점 수 ↓), rotY }
  function bossGeo(gltf, height) { return fogGeo(gltf, height, { base: 0x77729a }); }
  function fogGeo(gltf, height, o) {
    let mesh = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => { if (m.isMesh && !mesh) mesh = m; });
    let geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
    if (geo.index && !o.keep) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (o.rotY) geo.rotateY(o.rotY);
    if (o.rotX) geo.rotateX(o.rotX); // 12-22 뒤로 살짝 젖힘(위에서 보는 카메라에 얼굴 자리가 보이게)
    geo.computeBoundingBox();
    const bb = geo.boundingBox, size = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    geo.translate(-c.x, -bb.min.y, -c.z); const s = height / size.y; geo.scale(s, s, s); if (o.fit) geo.scale(o.fit[0], o.fit[1], o.fit[2]); if (o.bottom) geo.translate(0, o.bottom, 0); // 12-22 fit = 그릴 때 찌그러짐(rule sqY)을 미리 되돌림
    const CAP = o.cap || 2.4; // 12-22 정점 색 한도(어두운 몸 색 위에 밝은 모자를 얹는 보스는 크게)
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
        let r = c0.r / c1.r, gg = c0.g / c1.g, b = c0.b / c1.b; const mx = Math.max(r, gg, b); if (mx > CAP) { const k = CAP / mx; r *= k; gg *= k; b *= k; } // 밝은 색이 한도에 걸려 회색이 되지 않게 색조 유지하며 줄임
        col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
      }
    }
    if (o.smooth) { // 12-22 털 같은 잔무늬 그림은 얼룩져 보임 → 같은 자리 정점끼리 합치고 이웃과 섞어 고르게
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
  // ── 12-22 던전 전용 3D 는 그 던전에 처음 들어갈 때만 받음(M.dun) — 첫 화면은 공통(pack_models) + 광장·파이프 굴 것(pack_pipe)만
  //    묶음이 태그로 이미 들어와 있으면(같이 깨기 화면의 pack_dome 등) 예전처럼 처음에 같이 풂. 못 받으면 M.* 가 비어 maps·looks·fogs 가 옛 도형으로
  const BASE = ['sefo', 'tick', 'tower', 'speaker', 'crate', 'shop', 'house', 'lamp', 'fog_pipe_bubble', 'fog_pipe_clump', 'fog_pipe_echo', 'fog_pipe_boss', 'pipe_planter'];
  const DUN_PACK = { sefo_dome: ['dome1', 'dome2'], gunner_camp: ['camp'], moshee_mirror: ['mirror'], sseni_hall: ['hall'], berri_orchard: ['orchard'] }; // 던전 → js/pack_<이름>.js (묶음 나누기 tools/pack_assets.py 와 같게)
  const DUN_NAMES = {
    sefo_dome: ['dome_vault', 'dome_ball', 'dome_beam', 'dome_podium', 'dome_boss', 'fog_dome_ball', 'fog_dome_hula', 'fog_dome_ribbon', 'dome_podium2', 'dome_stand', 'dome_flag', 'dome_tramp', 'dome_cone', 'dome_board'],
    gunner_camp: ['camp_sand', 'camp_tire', 'camp_hurdle', 'camp_tower', 'camp_boss', 'fog_camp_march', 'fog_camp_tire', 'fog_camp_radio'],
    moshee_mirror: ['mirror_cube', 'mirror_pillar', 'mirror_wall', 'mirror_center', 'fog_mirror_cube', 'fog_mirror_dark', 'fog_mirror_shard', 'mirror_boss'],
    sseni_hall: ['hall_block', 'hall_light', 'hall_rope', 'hall_stage', 'fog_hall_star', 'fog_hall_ball', 'fog_hall_comet', 'hall_boss'],
    berri_orchard: ['orchard_basket', 'orchard_tree', 'orchard_fence', 'orchard_cart', 'fog_orchard_seed', 'fog_orchard_berry', 'fog_orchard_sprout', 'orchard_boss'],
  };
  const FG = (G, n, h, o) => (G[n] ? fogGeo(G[n], h, o) : null), F3 = (M.fog3 = {});
  // 던전별 만들기: G = 풀린 모델 표(없는 것은 건너뜀 → 옛 도형)
  const DUN_BUILD = {
    sefo_dome(G) {
      // 12-07 세포 「메아리 체조 돔」 3D 모델: 뜀틀·체조 공·평균대·가운데 단상 + 보스 몸(졸린 뜀틀, 수면 모자). 앞면 +z(카메라 쪽) 그대로. 없으면 maps.js 가 옛 도형으로
      if (G.dome_vault && G.dome_ball && G.dome_beam && G.dome_podium) {
        const dm = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2 };
        M.dome = { vault: prop(G.dome_vault, { height: 1.5, mat: dm }), ball: prop(G.dome_ball, { height: 2.0, mat: dm }), beam: prop(G.dome_beam, { width: 3.3, mat: dm }), podium: prop(G.dome_podium, { width: 8.4, mat: dm }) };
      }
      if (G.dome_boss) M.domeBoss = bossGeo(G.dome_boss, 5.6);
      { // 12-22 돔 추가 3D(새 단상·깃발·트램펄린·콘·점수판·관중석 토막) + 톱니골 화분: 있는 것만. 없으면 maps.js·arena.js 가 옛 도형으로
        const dm = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2 }, P2 = (n, o) => (G[n] ? prop(G[n], Object.assign({ mat: dm }, o)) : null);
        M.dome2 = { podium: P2('dome_podium2', { width: 8.0 }), flag: P2('dome_flag', { height: 3.4, foot: true }), tramp: P2('dome_tramp', { width: 1.9 }), cone: P2('dome_cone', { height: 1.25 }), board: P2('dome_board', { width: 4.2 }), stand: P2('dome_stand', { width: 11 }) };
      }
      F3.sefo_dome = { bubble: FG(G, 'fog_dome_ball', 1.42, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_dome_hula', 1.95, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_dome_ribbon', 1.75, { base: 0x6f94e4, bottom: -0.6, keep: true }) };
    },
    gunner_camp(G) {
      // 12-22 허조교 「연병장 지하」 3D: 모래주머니·타이어 더미·허들·가운데 타이어 탑 + 보스 몸 + 졸개 3종. 없으면 옛 도형
      if (G.camp_sand && G.camp_tire && G.camp_hurdle && G.camp_tower) {
        const cm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.2 };
        M.camp = { sand: prop(G.camp_sand, { height: 1.3, mat: cm }), tire: prop(G.camp_tire, { height: 1.65, mat: cm }), hurdle: prop(G.camp_hurdle, { width: 3.0, mat: cm }), tower: prop(G.camp_tower, { width: 7.6, mat: cm }) };
      }
      if (G.camp_boss) M.campBoss = fogGeo(G.camp_boss, 4.6, { base: 0x8a8f5a, smooth: 3, rotX: -0.5 }); // 몸 색 = 이 던전 보스 색(rule.boss.tint)에 맞춰 구움
      F3.gunner_camp = { bubble: FG(G, 'fog_camp_march', 1.62, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_camp_tire', 2.45, { base: 0x8c88ac, bottom: -0.4, keep: true }), echo: FG(G, 'fog_camp_radio', 1.95, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    moshee_mirror(G) { // 12-22 모쉬 「거울 네온 미로」 3D: 소품 + 졸개 + 보스 몸(앞면 빈 자리에 얼굴 — fogs.js). 없으면 옛 도형
      { const pm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.3 }, pk = { cut: true, gain: 0.82, gamma: 1.08, sat: 1.25, rim: 0.3, spec: 0.3 }; // pk: 밝은 거울 면이 하얗게 뜨지 않게
        if (G.mirror_cube && G.mirror_pillar && G.mirror_wall) M.mirror = { cube: prop(G.mirror_cube, { height: 1.6, mat: pk }), pillar: prop(G.mirror_pillar, { height: 3.0, mat: pk }), wall: prop(G.mirror_wall, { width: 3.0, mat: pm }), center: G.mirror_center ? prop(G.mirror_center, { width: 8.8, mat: pm }) : null };
      }
      if (G.mirror_boss) M.mirrorBoss = fogGeo(G.mirror_boss, 5.0, { base: 0x3c4066, cap: 30, rotX: -0.2 });
      F3.moshee_mirror = { bubble: FG(G, 'fog_mirror_cube', 1.4, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_mirror_dark', 2.3, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_mirror_shard', 1.7, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    sseni_hall(G) { // 12-22 쎄니 「별빛 댄스홀」 3D: 소품 + 졸개 + 보스 몸
      { const pm = { cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.3 }, pk = { cut: true, gain: 0.82, gamma: 1.08, sat: 1.25, rim: 0.3, spec: 0.3 }; // pk: 밝은 거울 면이 하얗게 뜨지 않게
        if (G.hall_block && G.hall_light && G.hall_rope) M.hall = { block: prop(G.hall_block, { height: 1.25, mat: pm }), light: prop(G.hall_light, { height: 2.7, mat: pm }), rope: prop(G.hall_rope, { width: 3.0, mat: pm }), stage: G.hall_stage ? prop(G.hall_stage, { width: 7.4, mat: pm }) : null };
      }
      if (G.hall_boss) M.hallBoss = fogGeo(G.hall_boss, 4.5, { base: 0xd8dcee, cap: 6, rotX: -0.2, fit: [1 / 1.06, 1 / 0.8, 1 / 1.06] });
      F3.sseni_hall = { bubble: FG(G, 'fog_hall_star', 1.6, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_hall_ball', 2.3, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_hall_comet', 1.8, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
    berri_orchard(G) {
      // 12-22 베리 「베리 과수원」 3D: 바구니·과일나무·울타리·가운데 과일 수레 + 졸개 3종. 보스는 그대로
      if (G.orchard_basket && G.orchard_tree && G.orchard_fence) { const om = { cut: true, gain: 1.02, gamma: 0.96, sat: 0.95, rim: 0.34, spec: 0.2 };
        M.orchard = { basket: prop(G.orchard_basket, { height: 1.5, mat: om }), tree: prop(G.orchard_tree, { height: 3.3, mat: om }), fence: prop(G.orchard_fence, { width: 3.0, mat: om }), cart: G.orchard_cart ? prop(G.orchard_cart, { width: 7.6, mat: om }) : null }; }
      if (G.orchard_boss) M.orchardBoss = fogGeo(G.orchard_boss, 6.2, { base: 0x8fb86a, cap: 8, rotX: -0.12, fit: [1, 1 / 1.18, 1] });
      F3.berri_orchard = { bubble: FG(G, 'fog_orchard_seed', 1.7, { base: 0x9c98b8, bottom: -0.64, keep: true }), clump: FG(G, 'fog_orchard_berry', 2.2, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_orchard_sprout', 2.0, { base: 0x6f94e4, bottom: -0.64, keep: true }) };
    },
  };
  const has = (n) => !!(window.TG_MODELS && window.TG_MODELS[n]);
  const packP = {}, dunSt = {};
  function pack(name) { // 묶음 하나 받기(한 번만, 주소에 ?v=판 번호 → 새 판이 나오면 옛 캐시를 안 씀). 실패하면 다음에 다시
    if (packP[name]) return packP[name];
    return (packP[name] = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = 'js/pack_' + name + '.js' + (window.GZ_VER ? '?v=' + window.GZ_VER : ''); s.async = true;
      s.onload = () => ok();
      s.onerror = () => { delete packP[name]; s.remove(); bad(new Error('묶음 못 받음: ' + name)); };
      document.head.appendChild(s);
    }));
  }
  M.dunNeed = (id) => !!DUN_PACK[id] && !(dunSt[id] && dunSt[id].done);   // 이 던전 3D 가 아직 다 안 들어왔나
  M.dunVer = (id) => (dunSt[id] && dunSt[id].ver) || 0;                    // 이 던전 3D 를 만든 횟수(맵이 다시 만들지 판단)
  M.dunTry = (id) => { const st = dunSt[id]; return M.dunNeed(id) && !(st && st.fetch && st.slow && !st.got); }; // 지금 받아 볼 만한가(앞서 시간 초과로 아직 받는 중이면 기다리지 않음)
  // 던전 3D 받기 → 풀기 → 만들기. ms 안에 못 받으면 false(받기는 뒤에서 계속 — 다음에 들어갈 때 씀). 새로 만들었으면 true. 거절하지 않음
  M.dun = function (id, ms) {
    if (!M.dunNeed(id)) return Promise.resolve(false);
    const st = dunSt[id] || (dunSt[id] = { ver: 0, n: 0 });
    if (st.busy) return st.busy;
    if (!st.fetch) { st.slow = st.got = false; st.fetch = Promise.all(DUN_PACK[id].map((n) => pack(n).catch((e) => console.warn(e.message)))).then(() => { st.got = true; }); }
    const wait = st.slow ? Promise.resolve() : Promise.race([st.fetch, new Promise((r) => setTimeout(r, ms || 8000))]);
    return (st.busy = wait.then(() => {
      if (!st.got) { st.slow = true; console.warn('던전 3D 가 늦음 — 옛 도형으로 시작: ' + id); return false; }
      st.fetch = null; // 빠진 묶음이 있으면 다음에 들어갈 때 다시 받음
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
    // 지금 고른 주인공·보조의 모델(SEFO 아닌 것)은 처음에 같이 받아 둠 (?hero=·저장값). 못 받으면 SEFO 모습으로 대신(console.warn)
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
        const F = -Math.PI / 2; // 이 소품 모델은 앞면이 +x → 카메라 쪽(+z)으로 돌림
        M.sefoGltf = G.sefo;
        M.gltf = Object.assign({ sefo: G.sefo }, M.gltf || {}); // 주인공 모델(11-16 베리·허조교·MOSHEE 는 M.hero 로 받은 것). 보조용 두 번째 사본은 M.parse 로 따로 풂
        M.tick = prop(G.tick, { rotY: F, height: 2.0, mat: { teal: true, gain: 1.25, gamma: 0.9, sat: 1.15, rim: 0.5, spec: 0.55, inst: true } });
        // 배경 소품은 캐릭터·이펙트보다 한 단계 낮은 채도·밝기 (SEFO·안개가 먼저 읽히게). 장애물은 SEFO 허리 높이 아래로 낮게
        M.tower = prop(G.tower, { rotY: F, height: 8.6, mat: { cut: true, gain: 1.08, gamma: 0.95, sat: 0.96, rim: 0.34, spec: 0.22 } });
        M.speaker = prop(G.speaker, { rotY: F, height: 1.9, mat: { cut: true, gain: 1.06, gamma: 0.94, sat: 0.86, rim: 0.36, spec: 0.3 } });
        M.crate = prop(G.crate, { rotY: 0, height: 1.5, mat: { cut: true, gain: 0.98, gamma: 0.98, sat: 0.82, rim: 0.32, spec: 0.18 } });
        if (G.shop) M.shop = prop(G.shop, { rotY: F, height: 7.5, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.house) M.house = prop(G.house, { rotY: F, height: 8.2, mat: { cut: true, gain: 1.0, gamma: 0.96, sat: 0.84, rim: 0.3, spec: 0.12 } });
        if (G.lamp) M.lamp = prop(G.lamp, { rotY: F, height: 4.6, mat: { cut: true, gain: 1.05, gamma: 0.95, sat: 0.88, rim: 0.36, spec: 0.3 } });
        if (G.pipe_planter) M.planter = prop(G.pipe_planter, { height: 1.9, mat: { cut: true, gain: 1.0, gamma: 0.97, sat: 0.88, rim: 0.32, spec: 0.2 } }); // 12-22 톱니골 화분 3D(광장에서도 씀 — pack_pipe). 없으면 arena.js 옛 도형
        // 12-08 안개 졸개·보스 3D(던전별): looks.js LK.build 가 있으면 이걸 씀(없으면 옛 도형). 크기·바닥은 옛 모양 자리에 맞춤 → 얼굴(셰이더) 자리 그대로
        F3.pipe = { bubble: FG(G, 'fog_pipe_bubble', 1.4, { base: 0x9c98b8, bottom: -0.62, keep: true }), clump: FG(G, 'fog_pipe_clump', 2.05, { base: 0x8c88ac, bottom: -0.05, keep: true }), echo: FG(G, 'fog_pipe_echo', 1.7, { base: 0x6f94e4, bottom: -0.64, keep: true }), boss: FG(G, 'fog_pipe_boss', 4.9, { base: 0x77729a, bottom: -0.1 }) };
        for (const id in DUN_BUILD) { DUN_BUILD[id](G); const n = DUN_NAMES[id].filter((k) => G[k]).length; if (n) dunSt[id] = { ver: 1, n, done: n === DUN_NAMES[id].length }; } // 태그로 미리 들어온 던전 3D(없으면 빈 칸 → 옛 도형)
      });
  };
})();
