









(function () {
  'use strict';
  const TG = window.TG;
  const D = TG.DUNGEONS;
  D.rogun_track = { id: 'rogun_track', name: '스톱워치 트랙', owner: 'rogun', ownerName: '로건', color: '#3d7bff', open: true, dir: '북서', res: true,
    tag: '로건 던전 · 멈춘 시계를 템포 맞춰 다시 째깍!', again: '로건 던전 · 빠르게! 천천히~',
    music: { floor: 'bgm_track_rogun', boss: 'bgm_boss', end: 'sfx_track_rogun' },
    floors: [null,
      { title: '1층 · 큰 시계가 멈췄어요!', sub: '「빠르게!」엔 피하고 「천천히~」엔 몰아 퐁!' },
      { title: '2층 · 허들 뭉치 등장!', sub: '스톱워치 안개도 같이 와요 — 허들은 폴짝폴짝 넘어와요' },
      { title: '3층 · 바통 메아리까지 셋이 다 같이!', sub: '바통은 한 번은 통! 두 번째에 퐁' }],
    bossName: '멈춘 금 회중시계', bossSub: '큰 시계가 멈춰 마을 템포가 엉망이에요 — 다시 째깍 움직이게 하자!',
    theme: { bg: 0x1c2a4e, sky: 0x2a3d72, ground: 0x2f5fd0, pulse: 0x3d7bff },
    welcome: '시계가 멈춰서 템포가 엉망이야! 내 구령 듣고 같이 맞춰 볼까?', cheer: '완벽한 템포! 다 같이 한 바퀴 더!',
    rule: { tempo: { per: 8, fastAt: 5, slowAt: 6.5, fast: 1.3, slow: 0.6 }, boss: { var: 'watch', order: [['roll', 'rain'], ['tick12', 'roll', 'slam', 'rain'], ['rolls', 'tick12', 'slam', 'rain']], tint: 0xf2cf5a,
      bossSay: '헉, 큰 시계가 멈췄어! 째깍 원 조심!', words: { roll: '시계 데굴!', rolls: '트랙 세 바퀴!', rain: '초침 비!', slam: '출발 쿵!', tick12: '째깍째깍 한 바퀴!' } } },
    npc: '트랙 톱니 로봇' };
  D.annaconda_stage = { id: 'annaconda_stage', name: '네온 하트 무대', owner: 'annaconda', ownerName: '애나콘다', color: '#f2459b', open: true, dir: '남서', res: true,
    tag: '애나콘다 던전 · 꺼진 네온 무대를 다시 반짝!', again: '애나콘다 던전 · 마젠타 무대 퀸',
    music: { floor: 'bgm_stage_anna', boss: 'bgm_boss', end: 'sfx_stage_anna' },
    floors: [null,
      { title: '1층 · 네온이 다 꺼졌어요!', sub: '반짝 고리 안개를 퐁 하면 둘레 안개가 쏙 모여요' },
      { title: '2층 · 선물상자 뭉치 등장!', sub: '네온 리본 안개도 같이 와요 — 상자는 빙글 돌다 다가와요' },
      { title: '3층 · 탬버린 메아리까지 셋이 다 같이!', sub: '탬버린은 한 번은 통! 두 번째에 퐁' }],
    bossName: '삐진 네온 하트 간판', bossSub: '하트 간판이 삐져서 전선이 엉키고 불이 꺼졌어요 — 다시 반짝이게 하자!',
    theme: { bg: 0x2a0f2e, sky: 0x3d1442, ground: 0x5a1f4f, pulse: 0xf2459b },
    welcome: '무대 네온이 다 꺼졌어! 같이 다시 켜 줄래?', cheer: '이거지! 반짝반짝 마젠타 무대 완성!',
    rule: { coil: { n: 4, r: 4.5, t: 0.5 }, boss: { var: 'heart', order: [['rain', 'roll'], ['whip', 'rain', 'roll'], ['whip', 'rolls', 'slam', 'rain']], tint: 0xff7cc0,
      bossSay: '헉, 하트 간판이 삐졌어! 전선 조심!', words: { roll: '하트 데굴!', rolls: '데굴데굴 세 번!', rain: '반짝이 비!', slam: '네온 쿵!', whip: '전선 휘리릭~!' } } },
    npc: '무대 톱니 로봇' };
  D.haena_sunrise = { id: 'haena_sunrise', name: '해돋이 전망대', owner: 'haena', ownerName: '해나', color: '#ff9a3d', open: true, dir: '북동', res: true,
    tag: '해나 던전 · 잠든 해를 깨워 아침을 열자', again: '해나 던전 · 햇살 반짝',
    music: { floor: 'bgm_sunrise_haena', boss: 'bgm_boss', end: 'sfx_sunrise_haena' },
    floors: [null,
      { title: '1층 · 해가 안 떠요!', sub: '바닥 햇살 안의 안개는 퐁이 잘 돼요 — 햇살 쪽으로 몰아요' },
      { title: '2층 · 꼬마 행성 뭉치 등장!', sub: '햇살 구슬 안개도 같이 와요 — 행성은 빙글 돌며 다가와요' },
      { title: '3층 · 별똥 메아리까지 셋이 다 같이!', sub: '별똥은 한 번은 통! 두 번째에 퐁' }],
    bossName: '잠든 천문대 돔', bossSub: '천문대가 졸아서 해가 안 떠요 — 깨워서 해를 띄우자!',
    theme: { bg: 0xd8ecff, sky: 0xbfe0ff, ground: 0xeee4cc, pulse: 0xffb648 },
    welcome: '해가 안 떠서 전망대가 깜깜해! 같이 해를 깨우자~', cheer: '해가 떴다! 오늘도 반짝 출발!',
    rule: { sun: { per: 12, half: 0.785, k: 1.25 }, boss: { var: 'dome', order: [['rain', 'roll'], ['sunrise', 'roll', 'slam'], ['sunrise', 'rolls', 'slam', 'sunrise']], tint: 0xf1e4c8,
      bossSay: '헉, 천문대가 졸고 있어! 떠오르는 원 조심!', words: { roll: '돔 데굴!', rolls: '빙글빙글 세 번!', rain: '햇살 방울!', slam: '쿵, 번쩍!', sunrise: '해가 떠오른다!' } } },
    npc: '전망대 톱니 로봇' };
  D.deta_pool = { id: 'deta_pool', name: '라임 풀파티', owner: 'deta', ownerName: '데타', color: '#b8f23a', open: true, dir: '남', res: true,
    tag: '데타 던전 · 멈춘 분수를 다시 촤악!', again: '데타 던전 · 라임 풀파티',
    music: { floor: 'bgm_pool_deta', boss: 'bgm_boss', end: 'sfx_pool_deta' },
    floors: [null,
      { title: '1층 · 분수가 멈췄어요!', sub: '분수가 차례로 촤악! — 안개를 바깥으로 밀어내요' },
      { title: '2층 · 튜브 뭉치 등장!', sub: '라임 물방울 안개도 같이 와요 — 튜브는 데굴데굴 벽에 튕겨요' },
      { title: '3층 · 깃발 메아리까지 셋이 다 같이!', sub: '깃발은 한 번은 통! 두 번째에 퐁' }],
    bossName: '삐친 대왕 파도', bossSub: '대왕 파도가 삐쳐서 분수가 멈췄어요 — 달래서 다시 촤악!',
    theme: { bg: 0xc9f1ff, sky: 0xe4f8ff, ground: 0x6fc9e8, pulse: 0xb8f23a },
    welcome: '풀파티 분수가 멈췄어! 깃발 들고 다시 촤악~ 가자!', cheer: '판을 뒤집었다! 다 같이 촤악!',
    rule: { splash: { gap: 1.75, r: 3.5, push: 2.5 }, boss: { var: 'wave', order: [['roll', 'rain'], ['ripple', 'roll', 'rain'], ['ripple', 'rolls', 'slam', 'ripple']], tint: 0xc8f25a,
      bossSay: '헉, 대왕 파도가 삐쳤어! 퍼지는 물결 틈으로!', words: { roll: '파도 슝!', rolls: '파도 세 번!', rain: '물방울 비!', slam: '풍덩 쿵!', ripple: '물결 퍼진다!' } } },
    npc: '수영장 톱니 로봇' };
  D.woad_skate = { id: 'woad_skate', name: '선셋 스케이트장', owner: 'woad', ownerName: '오드', color: '#ff6f61', open: true, dir: '서', res: true,
    tag: '오드 던전 · 노을 잔향을 사방으로!', again: '오드 던전 · 드롭 더 라이드',
    music: { floor: 'bgm_skate_woad', boss: 'bgm_boss', end: 'sfx_skate_woad' },
    floors: [null,
      { title: '1층 · 노을 스피커가 멈췄어요!', sub: '소리 5번째마다 「잔향!」 — 더 세게, 안개를 밀쳐내요' },
      { title: '2층 · 램프 뭉치 등장!', sub: '코랄 바퀴 안개도 같이 와요 — 램프는 옆으로 쭉 미끄러져요' },
      { title: '3층 · 그라인드 메아리까지 셋이 다 같이!', sub: '레일 타듯 ㄱ자로 와요 — 한 번은 통! 두 번째에 퐁' }],
    bossName: '삐딱한 노을 보드', bossSub: '큰 보드가 삐딱하게 서서 잔향이 멈췄어요 — 다시 신나게 타게 하자!',
    theme: { bg: 0xffd2b0, sky: 0xffb38a, ground: 0xd9a58a, pulse: 0xff6f61 },
    welcome: '해 지기 전에 한 판 타자! 잔향 크게 울려 볼까?', cheer: '드롭 더 라이드! 노을이랑 딱이지!',
    rule: { echo5: { n: 5, k: 1.2, push: 1.5 }, boss: { var: 'board', order: [['roll', 'rain'], ['echo8', 'roll', 'rain'], ['rolls', 'echo8', 'slam', 'echo8']], tint: 0xff8a6a,
      bossSay: '헉, 큰 보드가 삐딱해! 사방 잔향 사이로 피해!', words: { roll: '보드 슝~!', rolls: '킥플립 세 번!', rain: '노을 방울!', slam: '알리 쿵!', echo8: '사방 잔향!' } } },
    npc: '스케이트장 톱니 로봇' };
  TG.RES5 = ['rogun_track', 'annaconda_stage', 'haena_sunrise', 'deta_pool', 'woad_skate'];
  TG.RES5.forEach((id) => { if (TG.DUNGEON_ORDER.indexOf(id) < 0) TG.DUNGEON_ORDER.push(id); });

  const prevLv = TG.RES_LV;
  TG.RES_LV = function (id, lv) {
    if (id === 'rogun_track') return { fast: 1.3, slow: lv >= 7 ? 0.7 : 0.6 };
    if (id === 'annaconda_stage') return { n: lv >= 7 ? 5 : 4, r: lv >= 4 ? 4.0 : 4.5 };
    if (id === 'haena_sunrise') return { per: lv >= 4 ? 14 : 12, k: lv >= 7 ? 1.15 : 1.25 };
    if (id === 'deta_pool') return { gap: lv >= 4 ? 2.0 : 1.75, push: lv >= 7 ? 1.8 : 2.5 };
    if (id === 'woad_skate') return {};
    return prevLv ? prevLv(id, lv) : {};
  };
  if (TG.DN && TG.DN.load) TG.DN.load();
})();
