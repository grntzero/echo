 
(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const R = (TG.R = {});


  TG.vp = function () {
    let w = innerWidth, h = innerHeight;
    try { const v = window.visualViewport; if (v && v.width > 50 && v.height > 50 && Math.abs((v.scale || 1) - 1) < 0.01) { w = v.width; h = v.height; } } catch (e) {   }
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  };


  R.U = {
    uLightView: { value: new T.Vector3(0, 1, 0) },
    uThick: { value: 2.5 },
    uRes: { value: new T.Vector2(1280, 720) },
    uTime: { value: 0 },
    uCut: { value: new T.Vector4(0, 0, -1, 0) },
    uCutB: { value: new T.Vector4(-1, 0, 6, 0.5) },
  };
  R.CUT_ON = false;
  const CUT_GLSL = 'uniform vec4 uCut; uniform vec2 uRes;\n' +
      'float cutBayer(vec2 p){ vec2 q = mod(floor(p), 4.0); float b = mod(q.x * 2.0 + q.y * 3.0, 4.0) + mod(q.y, 2.0) * 4.0 + mod(q.x, 2.0) * 8.0; return (b + 0.5) / 16.0; }\n' +
      'uniform vec4 uCutB;\n' +
      '// 판(움직이는 곳)을 가리는 맵 조각은 통째로 안 그림: 카메라→이 점 시선이 판 바닥에 닿고, (판 밖 물체면 턱 높이 위 · 판 안 물체면 높이 한계 위)\n' +
      'void cutTest(float vz, vec3 w){ if (uCutB.x > 0.0 && w.y > uCutB.w && cameraPosition.y > w.y) { vec3 d = w - cameraPosition; vec3 g = cameraPosition + d * (cameraPosition.y / (cameraPosition.y - w.y));\n' +
      '    bool gin = abs(g.x) < uCutB.x && abs(g.z) < uCutB.y; bool win = abs(w.x) < uCutB.x - 0.6 && abs(w.z) < uCutB.y - 0.6; if (gin && (!win || w.y > uCutB.z)) discard; }\n' +
      '  if (uCut.z < 0.0) return; vec2 nd = gl_FragCoord.xy / uRes * 2.0 - 1.0; vec2 dd = (nd - uCut.xy) * vec2(uRes.x / uRes.y, 1.0);\n' +
      '  float k = (w.y > 0.25 ? smoothstep(0.45, 1.5, uCut.z - vz) : smoothstep(1.2, 2.6, uCut.z - vz)) * (1.0 - smoothstep(uCut.w * 0.7, uCut.w, length(dd))); if (k * 0.8 > cutBayer(gl_FragCoord.xy)) discard; }\n';


  const g = new Uint8Array([105, 175, 255]);
  R.gradient = new T.DataTexture(g, 3, 1, T.RedFormat);
  R.gradient.minFilter = R.gradient.magFilter = T.NearestFilter;
  R.gradient.generateMipmaps = false;
  R.gradient.needsUpdate = true;

  

  R.toon = function (o) {
    o = o || {};
    const m = new T.MeshToonMaterial({
      map: o.map || null,
      color: o.color != null ? o.color : 0xffffff,
      gradientMap: R.gradient,
      emissive: o.emissive != null ? o.emissive : 0x000000,
      emissiveIntensity: o.ei != null ? o.ei : 1,
      side: o.side || T.FrontSide,
    });
    m.userData.flash = { value: 0 };
    const cut = o.cut != null ? !!o.cut : R.CUT_ON; m.userData.cut = cut;
    const P = {
      gain: (o.gain != null ? o.gain : 1).toFixed(3),
      gamma: (o.gamma != null ? o.gamma : 1).toFixed(3),
      sat: (o.sat != null ? o.sat : 1).toFixed(3),
      rim: (o.rim != null ? o.rim : 0.35).toFixed(3),
      spec: (o.spec != null ? o.spec : 0).toFixed(3),
      teal: o.teal ? 1 : 0,
      inst: o.inst ? 1 : 0,
      key: o.key || '',
      cut: cut ? 1 : 0,
    };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uLightView = R.U.uLightView;
      sh.uniforms.uTime = R.U.uTime;
      sh.uniforms.uFlash = m.userData.flash;
      if (P.cut) { sh.uniforms.uCut = R.U.uCut; sh.uniforms.uCutB = R.U.uCutB; sh.uniforms.uRes = R.U.uRes; }
      let vs = sh.vertexShader, fs = sh.fragmentShader;
      vs = vs.replace('#include <common>', '#include <common>\nuniform float uTime;\n' +
        (P.inst ? 'attribute float aFlash; varying float vFlash;\n' : '') + (P.cut ? 'varying vec3 vCutW;\n' : '') + (o.vHead || ''));
      if (P.cut) vs = vs.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 cw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n cw = instanceMatrix * cw;\n#endif\n vCutW = (modelMatrix * cw).xyz; }');
      vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (P.inst ? 'vFlash = aFlash;\n' : '') + (o.vMain || ''));
      fs = fs.replace('#include <common>', '#include <common>\nuniform vec3 uLightView; uniform float uFlash; uniform float uTime;\n' +
        (P.inst ? 'varying float vFlash;\n' : '') + (P.cut ? 'varying vec3 vCutW;\n' + CUT_GLSL : '') + (o.fHead || ''));
      let col = (P.cut ? 'cutTest(vViewPosition.z, vCutW);\n' : '') + '#include <map_fragment>\n' +
        'diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(' + P.gamma + ')) * ' + P.gain + ';\n' +
        '{ float lum = dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722)); diffuseColor.rgb = max(mix(vec3(lum), diffuseColor.rgb, ' + P.sat + '), 0.0); }\n';
      if (P.teal) {

        col += '{ vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.2126,0.7152,0.0722));\n' +
          '  float tm = smoothstep(0.003, 0.03, (c.g + c.b) * 0.5 - c.r) * (1.0 - smoothstep(0.10, 0.22, lum));\n' +
          '  vec3 teal = vec3(0.028, 0.47, 0.39) * (0.75 + lum * 9.0);\n' +
          '  diffuseColor.rgb = mix(c, teal, tm); }\n';
      }
      col += (o.fColor || '');
      fs = fs.replace('#include <map_fragment>', col);
      fs = fs.replace('#include <opaque_fragment>',
        '{ vec3 N = normalize(normal); vec3 V = normalize(vViewPosition);\n' +
        '  float fr = 1.0 - max(dot(N, V), 0.0);\n' +
        '  float rimv = smoothstep(0.52, 0.78, fr) * smoothstep(-0.25, 0.55, N.y);\n' +
        '  outgoingLight += (diffuseColor.rgb * 1.1 + vec3(0.25,0.22,0.18)) * rimv * ' + P.rim + ';\n' +
        '  vec3 H = normalize(uLightView + V);\n' +
        '  outgoingLight += vec3(1.0, 0.95, 0.82) * smoothstep(0.93, 0.96, dot(N, H)) * ' + P.spec + ';\n' +
        (o.fFinal || '') +
        '  outgoingLight = mix(outgoingLight, ' + (o.flashCol || 'vec3(1.8, 1.8, 1.75)') + ', clamp(uFlash' + (P.inst ? ' + vFlash' : '') + ', 0.0, 1.0));\n' +
        '}\n#include <opaque_fragment>');
      sh.vertexShader = vs;
      sh.fragmentShader = fs;
    };
    m.customProgramCacheKey = () => 'toon' + JSON.stringify(P) + (o.vHead || '').length + (o.fColor || '').length + (o.fFinal || '').length + (o.flashCol || '');
    return m;
  };


  R.addOutlineNormals = function (geo) {
    if (geo.getAttribute('outlineNormal')) return geo;
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal');
    const n = pos.count, map = new Map(), keys = new Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.round(pos.getX(i) * 1000) + ',' + Math.round(pos.getY(i) * 1000) + ',' + Math.round(pos.getZ(i) * 1000);
      keys[i] = k;
      let a = map.get(k);
      if (!a) { a = [0, 0, 0]; map.set(k, a); }
      a[0] += nrm.getX(i); a[1] += nrm.getY(i); a[2] += nrm.getZ(i);
    }
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = map.get(keys[i]);
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
    }
    geo.setAttribute('outlineNormal', new T.BufferAttribute(out, 3));
    return geo;
  };


  const outlineCache = {};

  R.outlineMat = function (scale, zp, cut) {
    scale = scale || 1;
    zp = zp || 0.0025;
    const key = scale.toFixed(2) + (zp !== 0.0025 ? '_' + zp : '') + (cut ? '_cut' : '');
    if (outlineCache[key]) return outlineCache[key];
    const m = new T.MeshBasicMaterial({ color: 0x17121f, side: T.BackSide });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uThick = R.U.uThick;
      sh.uniforms.uRes = R.U.uRes;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 outlineNormal; uniform float uThick; uniform vec2 uRes;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = outlineNormal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{\n' +
          '#ifdef USE_SKINNING\n  vec3 vN = transformedNormal;\n  #ifdef FLIP_SIDED\n  vN = -vN;\n  #endif\n' +
          '#else\n  vec3 oN = outlineNormal;\n  #ifdef USE_INSTANCING\n  oN = mat3(instanceMatrix) * oN;\n  #endif\n  vec3 vN = normalMatrix * oN;\n#endif\n' +
          '  vec4 cN = projectionMatrix * vec4(vN, 0.0);\n' +
          '  vec2 d = cN.xy * uRes; float L = length(d);\n' +
          '  if (L > 1e-6) { d /= L; gl_Position.xy += d * uThick * ' + scale.toFixed(2) + ' * 2.0 / uRes * gl_Position.w; }\n' +
          '  gl_Position.z += ' + zp.toFixed(5) + ' * gl_Position.w;\n' +
          '}' + (cut ? '\nvCutZ = -mvPosition.z;\n{ vec4 cw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n cw = instanceMatrix * cw;\n#endif\n vCutW = (modelMatrix * cw).xyz; }' : ''));
      if (cut) { sh.uniforms.uCut = R.U.uCut; sh.uniforms.uCutB = R.U.uCutB; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCutZ; varying vec3 vCutW;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCutZ; varying vec3 vCutW;\n' + CUT_GLSL).replace('void main() {', 'void main() {\n  cutTest(vCutZ, vCutW);'); }
    };
    m.customProgramCacheKey = () => 'outline' + key;
    outlineCache[key] = m;
    return m;
  };


  R.addOutline = function (mesh, scale) {
    R.addOutlineNormals(mesh.geometry);
    let o; const cut = !!(mesh.material && mesh.material.userData && mesh.material.userData.cut); const om = (s) => R.outlineMat(s, undefined, cut);
    if (mesh.isSkinnedMesh) {
      o = new T.SkinnedMesh(mesh.geometry, om(scale));
      o.bind(mesh.skeleton, mesh.bindMatrix);
      o.frustumCulled = false;
    } else if (mesh.isInstancedMesh) {
      o = new T.InstancedMesh(mesh.geometry, om(scale), mesh.instanceMatrix.count);
      o.instanceMatrix = mesh.instanceMatrix;
      o.frustumCulled = false;
    } else {
      o = new T.Mesh(mesh.geometry, om(scale));
    }
    o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale);
    o.castShadow = false; o.receiveShadow = false;
    o.userData.isOutline = true;
    o.renderOrder = mesh.renderOrder;
    if (mesh.parent) mesh.parent.add(o);
    mesh.userData.outline = o;
    return o;
  };

  R.init = function (canvas) {
    const renderer = (R.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false }));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setClearColor(0x9fd7f2);
    renderer.info.autoReset = false;
    R.maxAniso = renderer.capabilities.getMaxAnisotropy() || 1;

    const scene = (R.scene = new T.Scene());
    scene.background = new T.Color(0x9fd7f2);
    scene.fog = new T.Fog(0x9fd7f2, 60, 500);
    const cam = (R.camera = new T.PerspectiveCamera(38, 16 / 9, 0.5, 160));
    scene.add(cam);


    const hemi = (R.hemi = new T.HemisphereLight(new T.Color(0xdcefff).multiplyScalar(0.84), new T.Color(0xd9a878).multiplyScalar(0.8), 1.35));
    scene.add(hemi);
    const sun = (R.sun = new T.DirectionalLight(0xfff1dc, 2.3));
    sun.castShadow = true;
    const ss = TG.isTouch ? 768 : 2048;
    sun.shadow.mapSize.set(ss, ss);
    const sc = sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 70;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 2;
    R.sunOffset = new T.Vector3(-11, 24, 13);
    scene.add(sun); scene.add(sun.target);


    const { w, h } = TG.vp();
    const rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: TG.isTouch ? 2 : 4 });
    const composer = (R.composer = new T.EffectComposer(renderer, rt));
    composer.addPass(new T.RenderPass(scene, cam));
    const bloom = (R.bloom = new T.UnrealBloomPass(new T.Vector2(w, h), 0.28, 0.4, 1.4));
    composer.addPass(bloom);
    composer.addPass(new T.OutputPass());
    R.bloomBase = 0.28;
    R.bloomPulse = 0;



    GZView.loadQuality('tg_slice');
    R.maxPR = GZView.maxPR;
    R.dyn = GZView.makeDyn({ maxPR: R.maxPR, enabled: () => TG.Q.dr });
    R.dyn.onChange = (pr) => { if (R.pr !== pr) { R.pr = pr; R.resize(); } };
    R.pr = R.dyn.pr;

    R.shadowQ = (m) => { const s = m === 'high' || !TG.isTouch ? 2048 : 768; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } };
    GZView.onQuality(R.shadowQ);
    R.msaaQ = (m) => { const n = m === 'high' || !TG.isTouch ? 4 : 2; for (const t of [R.composer.renderTarget1, R.composer.renderTarget2]) if (t.samples !== n) { t.samples = n; t.dispose(); } };
    GZView.onQuality(R.msaaQ);
    R.resize();

    const again = () => { R.resize(); setTimeout(R.resize, 300); setTimeout(R.resize, 700); };
    window.addEventListener('resize', R.resize);
    window.addEventListener('orientationchange', again);
    document.addEventListener('fullscreenchange', again);
    document.addEventListener('webkitfullscreenchange', again);
    try { if (window.visualViewport) window.visualViewport.addEventListener('resize', R.resize); } catch (e) {   }
  };

  R.resize = function () {
    const { w, h } = TG.vp();
    R.w = w; R.h = h; R.resizes = (R.resizes || 0) + 1;
    const ds = document.documentElement.style;
    ds.setProperty('--vw', w + 'px'); ds.setProperty('--vh', h + 'px');
    R.renderer.setPixelRatio(R.pr);
    R.renderer.setSize(w, h, false);
    R.composer.setPixelRatio(R.pr);
    R.composer.setSize(w, h);
    R.camera.aspect = w / h;
    R.camera.updateProjectionMatrix();
    R.U.uRes.value.set(w * R.pr, h * R.pr);
    R.U.uThick.value = (h < 500 ? 2.7 : 3.1) * R.pr * TG.clamp(h / 720, 0.75, 1.25);
    if (TG.onResize) TG.onResize(w, h);
  };


  let acc = 0, frames = 0;
  R.fps = 60;
  R.trackFrame = function (dt) {
    { const v = TG.vp(); if (v.w !== R.w || v.h !== R.h) R.resize(); }
    acc += dt; frames++;
    if (acc >= 1) {
      R.fps = frames / acc;
      if (R.dyn.feed(R.fps)) { R.pr = R.dyn.pr; R.resize(); }
      acc = 0; frames = 0;
    }
  };

  const tmpV = new T.Vector3();
  R.render = function (dt) {

    tmpV.copy(R.sunOffset).normalize().transformDirection(R.camera.matrixWorldInverse);
    R.U.uLightView.value.copy(tmpV);
    if (TG.AR && TG.AR.cull) TG.AR.cull(R.camera);
    R.bloomPulse = Math.max(0, R.bloomPulse - dt * 2.2);
    R.bloom.strength = R.bloomBase + R.bloomPulse;
    R.composer.render(dt);
  };


  R.followShadow = function (x, z) {
    R.sun.position.set(x + R.sunOffset.x, R.sunOffset.y, z + R.sunOffset.z);
    R.sun.target.position.set(x, 0, z);
  };


  R.canvasTex = function (w, h, draw, opts) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = opts && opts.linear ? T.NoColorSpace : T.SRGBColorSpace;
    t.anisotropy = R.maxAniso || 4;
    t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    if (opts && opts.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    return t;
  };
})();
