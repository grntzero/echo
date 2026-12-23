





(function () {
  'use strict';
  const TG = window.TG;



  TG.LEVELS = [null,
    { n: 1, name: '소풍', say: '소풍 가자!', note: '안개 순하고 천천히', hp: 1.0, num: 1.0, atk: 1.0, lv: 1, gear: '1등급 ×12', box: '1등급 톱니 ×20', gearN: { 1: 12 }, boxN: { 1: 20 } },
    { n: 2, name: '나들이', say: '신나게 나들이!', note: '안개 조금 늘어남', hp: 1.2, num: 1.1, atk: 1.1, lv: 6, gear: '1등급 ×14 · 2등급 ×2', box: '1등급 ×14 · 2등급 ×8 + 카드 1', gearN: { 1: 14, 2: 2 }, boxN: { 1: 14, 2: 8 }, boxCard: true },
    { n: 3, name: '모험', say: '이제 모험이야!', note: '새 안개 섞임', hp: 1.4, num: 1.2, atk: 1.2, lv: 15, gear: '1등급 ×12 · 2등급 ×6', box: '2등급 톱니 ×10', gearN: { 1: 12, 2: 6 }, boxN: { 2: 10 } },
    { n: 4, name: '용감', say: '용감한 친구네!', note: '안개가 가까이 몰려옴', hp: 1.7, num: 1.3, atk: 1.4, lv: 26, gear: '2등급 ×10 · 3등급 ×3', box: '2등급 ×10 · 3등급 ×6 + 카드 1', gearN: { 2: 10, 3: 3 }, boxN: { 2: 10, 3: 6 }, boxCard: true },
    { n: 5, name: '대모험', say: '와, 대모험!', note: '안개 더 빽빽·빨라짐', hp: 2.0, num: 1.4, atk: 1.6, lv: 38, gear: '2등급 ×8 · 3등급 ×6', box: '3등급 톱니 ×10', gearN: { 2: 8, 3: 6 }, boxN: { 3: 10 } },
    { n: 6, name: '대탐험', say: '멀리까지 탐험해요!', note: '빠른 안개 섞임', hp: 2.3, num: 1.5, atk: 1.9, lv: 50, gear: '3등급 ×10 · 4등급 ×3', box: '3등급 ×10 · 4등급 ×5 + 카드 1', gearN: { 3: 10, 4: 3 }, boxN: { 3: 10, 4: 5 }, boxCard: true },
    { n: 7, name: '전설', say: '전설이 시작돼요', note: '안개 빽빽 · 보스 빠름', hp: 2.7, num: 1.65, atk: 2.2, lv: 63, gear: '4등급 ×10 · 5등급 ×2', box: '4등급 톱니 ×10', gearN: { 4: 10, 5: 2 }, boxN: { 4: 10 } },
    { n: 8, name: '대전설', say: '대단한 전설이에요!', note: '안개 가득·더 빨라짐', hp: 3.0, num: 1.8, atk: 2.5, lv: 76, gear: '4등급 ×8 · 5등급 ×6', box: '4등급 ×10 · 5등급 ×5 + 카드 1', gearN: { 4: 8, 5: 6 }, boxN: { 4: 10, 5: 5 }, boxCard: true },
    { n: 9, name: '시끌벅적', say: '와글와글 시끌벅적!', note: '안개 가득 · 보스 두 단계', hp: 3.3, num: 1.9, atk: 2.8, lv: 88, gear: '5등급 ×8 · 6등급 ×1', box: '5등급 톱니 ×10', gearN: { 5: 8, 6: 1 }, boxN: { 5: 10 } },
    { n: 10, name: '대소동', say: '대소동이다!', note: '가장 시끌시끌', hp: 3.6, num: 2.0, atk: 3.0, lv: 95, gear: '5등급 ×6 · 6등급 ×3', box: '5등급 ×6 · 6등급 ×6 + 카드 1 + 금 도장', gearN: { 5: 6, 6: 3 }, boxN: { 5: 6, 6: 6 }, boxCard: true, boxGold: true, hidden: true },
  ];
  TG.LEVEL_MAX = 10;



  TG.LEVEL_LOOK = [null,
    { n: 1, mood: '밝은 낮', mix: 0.0, bg: 0xffffff, sky: 0xffffff, ground: 0xffffff, sun: 0xfff1dc, sunK: 1.0, hemiK: 1.0, fog: 0.0, floor: 0xffffff, mon: 0xffffff, glow: 0x000000, glowK: 0 },
    { n: 2, mood: '맑은 오후', mix: 0.15, bg: 0xffe6b8, sky: 0xfff2cc, ground: 0xffcf8a, sun: 0xfff0d0, sunK: 1.0, hemiK: 1.0, fog: 0.05, floor: 0xfff3e4, mon: 0xfff3e6, glow: 0x000000, glowK: 0 },
    { n: 3, mood: '늦은 오후', mix: 0.3, bg: 0xffd38f, sky: 0xffe9b8, ground: 0xf0b070, sun: 0xffe2b0, sunK: 1.02, hemiK: 1.0, fog: 0.1, floor: 0xffe9cc, mon: 0xffe9d2, glow: 0x000000, glowK: 0 },
    { n: 4, mood: '노을 시작', mix: 0.42, bg: 0xff9e66, sky: 0xffd3a0, ground: 0xd9744a, sun: 0xffb070, sunK: 1.05, hemiK: 0.98, fog: 0.18, floor: 0xf7c9a6, mon: 0xffd9c0, glow: 0x3a1200, glowK: 0.1 },
    { n: 5, mood: '붉은 노을', mix: 0.5, bg: 0xff7f6e, sky: 0xffbf9c, ground: 0xb85a58, sun: 0xff9a6a, sunK: 1.1, hemiK: 0.96, fog: 0.25, floor: 0xf2b4a4, mon: 0xffc8c0, glow: 0x40100a, glowK: 0.15 },
    { n: 6, mood: '보랏빛 해질녘', mix: 0.55, bg: 0x9a6fc8, sky: 0xe0b8ff, ground: 0x6a4f9a, sun: 0xffc4b4, sunK: 0.95, hemiK: 0.95, fog: 0.3, floor: 0xdcc8ee, mon: 0xecdcff, glow: 0x2a1050, glowK: 0.2 },
    { n: 7, mood: '네온 밤', mix: 0.6, bg: 0x3f3f8e, sky: 0xa8b8ff, ground: 0x3a3a6e, sun: 0xb4ccff, sunK: 0.9, hemiK: 0.93, fog: 0.36, floor: 0xc0c4e4, mon: 0xd8e2ff, glow: 0x1a2a80, glowK: 0.35 },
    { n: 8, mood: '깊은 네온 밤', mix: 0.65, bg: 0x2e2f7a, sky: 0xb0a0ff, ground: 0x2e2a62, sun: 0xc8b4ff, sunK: 0.9, hemiK: 0.92, fog: 0.4, floor: 0xbcb0e0, mon: 0xe4d8ff, glow: 0x4a1480, glowK: 0.4 },
    { n: 9, mood: '별빛 한밤', mix: 0.7, bg: 0x23245f, sky: 0xc8d0ff, ground: 0x26244f, sun: 0xffe6b4, sunK: 0.95, hemiK: 0.9, fog: 0.42, floor: 0xb0b4d4, mon: 0xffecd8, glow: 0x603a10, glowK: 0.4 },
    { n: 10, mood: '황금 대소동', mix: 0.72, bg: 0x2a1a4f, sky: 0xffe6a0, ground: 0x3a2a4a, sun: 0xffd25a, sunK: 1.15, hemiK: 0.95, fog: 0.38, floor: 0xc8b48c, mon: 0xffe080, glow: 0x806000, glowK: 0.5 },
  ];

  TG.levelK = function (n) {
    const L = TG.LEVELS[n] || TG.LEVELS[1];
    return { hp: L.hp, num: L.num, spd: 1 + (L.atk - 1) * 0.35, iv: 1 / (1 + (L.atk - 1) * 0.25), boss: 1 + (L.atk - 1) * 0.2 };
  };


  TG.DUNGEONS = {
    pipe: { id: 'pipe', name: '방송 파이프 굴', owner: null, ownerName: '모두', color: '#e5352b', open: true, tut: true,
      tag: '연습 던전 · 움직이기 · 줍기 · 큰 소리', again: '톱니골 광장 첫 던전',
      music: { floor: 'bgm_battle', boss: 'bgm_boss', end: null },
      floors: null, bossName: '큰 침묵 안개', bossSub: '노래를 꽁꽁 숨긴 안개예요', theme: null },
    sefo_dome: { id: 'sefo_dome', name: '메아리 체조 돔', owner: 'sefo', ownerName: '세포', color: '#e5352b', open: true, dir: '남',
      tag: '세포 던전 · 멈춘 체조 시간을 되찾자', again: '세포 던전 · 체조 시간',
      music: { floor: 'bgm_dome_sefo', boss: 'bgm_boss', end: 'sfx_gym' },
      floors: [null,
        { title: '1층 · 체조 시간이 멈췄어요!', sub: '박자 안개가 박에 맞춰 뛰어요' },
        { title: '2층 · 훌라후프 안개 등장!', sub: '콩콩 공 안개도 같이 와요 — 터지면 고리가 둘로' },
        { title: '3층 · 리본 안개까지 셋이 다 같이!', sub: '리본은 한 번은 통! 두 번째에 퐁' }],
      bossName: '졸린 뜀틀 안개', bossSub: '뜀틀 위에서 꾸벅꾸벅 — 체조 음악을 꽁꽁 숨긴 안개예요',
      theme: { bg: 0xffd6ae, sky: 0xfff0d8, ground: 0xe8a07a, pulse: 0xff5a3c }, beat: true,
      rule: { boss: { var: 'gym', order: [['roll', 'rain'], ['squeeze', 'roll', 'slam', 'rain'], ['rolls', 'call4', 'slam', 'rain']], tint: 0x77729a, words: { roll: '공 굴리기!', rolls: '공 세 번 굴리기!', rain: '솜방울 비!', slam: '뜀틀 쿵!', squeeze: '고리가 조여 와요!', call4: '하나, 둘, 셋, 넷! 고리!' } } },
      npc: '체조 반 꼬마 톱니 로봇' },


    gunner_camp: { id: 'gunner_camp', name: '연병장 지하', owner: 'gunner', ownerName: '허조교', color: '#a7b04f', open: true, dir: '북',
      tag: '허조교 던전 · 기상 나팔을 되찾자', again: '허조교 던전 · 기상 나팔',
      music: { floor: 'bgm_camp_gunner', boss: 'bgm_boss', end: 'sfx_whistle_gunner' },
      floors: [null,
        { title: '1층 · 기상 나팔이 멈췄어요!', sub: '줄 안개가 줄지어 행진해요 — 벽에 밀리면 퐁!' },
        { title: '2층 · 타이어 굴림 안개 등장!', sub: '행진 안개도 같이 와요 — 타이어는 벽에 튕겨요' },
        { title: '3층 · 통신병 안개까지 셋이 다 같이!', sub: '통신병은 한 번은 통! 두 번째에 퐁' }],
      bossName: '잠꾸러기 나팔 안개', bossSub: '큰 나팔 속에서 쿨쿨 — 기상 나팔을 꽁꽁 숨긴 안개예요',
      theme: { bg: 0x9aa06a, sky: 0xe3e6b6, ground: 0x6f7538, pulse: 0xdce383 }, beat: { bpm: 116, call: ['하나!', '둘!', '셋!', '넷!'] },
      rule: { line: true, wallPop: true, boss: { var: 'drill', order: [['roll', 'roll', 'rain'], ['rolls', 'slam', 'roll', 'rain'], ['rolls', 'horn3', 'rolls', 'rain']], rainLine: true, tint: 0x8a8f5a, sqY: 0.86, words: { slam: '나팔 빵!', horn3: '기상 나팔 3연타!', rain: '줄 맞춰 비!', rolls: '타이어 굴리기!', roll: '타이어 굴리기!' } } },
      npc: '훈련병 톱니 로봇' },


    moshee_mirror: { id: 'moshee_mirror', name: '거울 네온 미로', owner: 'moshee', ownerName: '모쉬', color: '#2fe0f0', open: true, dir: '북동',
      tag: '모쉬 던전 · 공방 불빛을 되찾자', again: '모쉬 던전 · 네온 불빛',
      music: { floor: 'bgm_mirror_moshee', boss: 'bgm_boss', end: 'sfx_drop_moshee' },
      floors: [null,
        { title: '1층 · 공방 불빛이 꺼졌어요!', sub: '거울 안개를 맞히면 옆 안개로 빔이 튕겨요' },
        { title: '2층 · 깜깜 큐브가 불을 꺼요!', sub: '거울 큐브 안개도 같이 와요 — 깜깜 큐브를 퐁 하면 불이 켜져요' },
        { title: '3층 · 거울 조각 유성까지 셋이 다 같이!', sub: '유성은 한 번은 통! 두 번째에 퐁' }],
      bossName: '꺼진 DJ 큐브', bossSub: '수면 모자를 쓴 채 공방 불빛을 꽁꽁 숨긴 큐브예요 — 불을 켜 주자!',
      theme: { bg: 0x2a2f55, sky: 0x9fe8f6, ground: 0x4a4478, pulse: 0x2fe0f0 },
      rule: { mirror: 3, mirrorR: 6.5, dark: true, boss: { var: 'dark', order: [['decoy', 'squeeze'], ['slam', 'decoy', 'squeeze', 'roll'], ['combo', 'slam', 'rolls', 'decoy']], tint: 0x3c4066, dim: 1.0, words: { decoy: '거울 분신!', slam: '비트 드롭 쿵!', squeeze: '레이저 줄!', combo: '레이저 줄에 분신까지!' } } },
      npc: '전자제품 로봇(토스터·선풍기)' },


    sseni_hall: { id: 'sseni_hall', name: '별빛 댄스홀', owner: 'sseni', ownerName: '쎄니', color: '#a46bff', open: true, dir: '북서',
      tag: '쎄니 던전 · 댄스홀 비트를 되찾자', again: '쎄니 던전 · 별빛 비트',
      music: { floor: 'bgm_hall_sseni', boss: 'bgm_boss_cute', end: 'sfx_twinkle_sseni' },
      floors: [null,
        { title: '1층 · 댄스홀 비트가 멈췄어요!', sub: '느림보 안개는 크고 느려요 — 맞힐수록 작아져요' },
        { title: '2층 · 미러볼 안개 등장!', sub: '노랑 별 안개도 같이 와요 — 리듬 타일을 밟아요!' },
        { title: '3층 · 유성 별까지 셋이 다 같이!', sub: '유성 별은 한 번은 통! 두 번째에 퐁' }],
      bossName: '삐진 미러볼 구름', bossSub: '미러볼 모자를 푹 눌러쓰고 삐져서 불을 꺼 뒀어요 — 물감으로 꾸며 주자!',
      theme: { bg: 0x3a2a66, sky: 0xdcc8ff, ground: 0x6a4fb0, pulse: 0xc39bff },
      rule: { slowpoke: 3, tiles: true, boss: { var: 'cloud', cute: true, gauge: '물감', order: [['rain', 'roll'], ['rain', 'slam', 'roll'], ['rain', 'roll', 'slam', 'rain']], tint: 0xd8dcee, sqY: 0.8, floatY: 1.4, friendTint: 0xf2e8ff, word: '물감 톡!', friendWord: '친구가 됐어요!', friendSub: '웃는 미러볼 구름이 댄스홀을 반짝 켜 줬어요', words: { rain: '반짝 소나기!', nudge: '빙글 바람 후~' } } },
      npc: '꼬마 조명 로봇·미러볼' },


    berri_orchard: { id: 'berri_orchard', name: '베리 과수원', owner: 'berri', ownerName: '베리', color: '#ff7fb6', open: true, dir: '북서',
      tag: '베리 던전 · 열매 익는 소리를 되찾자', again: '베리 던전 · 열매 익는 소리',
      music: { floor: 'bgm_orchard_berri', boss: 'bgm_boss_cute', end: 'sfx_maraca_berri' },
      floors: [null,
        { title: '1층 · 열매 익는 소리가 멈췄어요!', sub: '씨앗 안개가 열매 위에 콩콩 — 퐁 하면 열매가 익어요' },
        { title: '2층 · 열매 송이 뭉치가 언덕을 굴러와요!', sub: '씨앗 안개도 같이 와요 — 터지면 열매 둘로' },
        { title: '3층 · 새싹 메아리까지 셋이 다 같이!', sub: '새싹은 한 번은 통! 두 번째에 퐁' }],
      bossName: '잠꾸러기 큰 나무', bossSub: '과수원 가운데서 쿨쿨 자느라 열매가 안 익어요 — 꽃으로 깨워 주자!',
      theme: { bg: 0xffe3ee, sky: 0xfff4f9, ground: 0x9ad27a, pulse: 0xff9ccb },
      rule: { seed: true, boss: { var: 'tree', cute: true, gauge: '꽃', order: [['rain', 'slam'], ['rain', 'slam', 'roll'], ['rain', 'slam', 'roll', 'rain']], tint: 0x8fb86a, sqY: 1.18, friendTint: 0xffc8de, word: '꽃 톡!', friendWord: '고마워, 친구!', friendSub: '큰 나무가 기지개 — 열매가 전부 익었어요' } },
      npc: '씨앗 톱니 로봇·새싹' },
  };
  TG.DUNGEON_ORDER = ['pipe', 'sefo_dome', 'gunner_camp', 'moshee_mirror', 'sseni_hall', 'berri_orchard'];


  TG.BETA_OPEN_ALL = true;
  { const qb = new URLSearchParams(location.search).get('beta'); if (qb === '0' || qb === '1') TG.BETA_OPEN_ALL = qb === '1'; }
  TG.beta = () => !!TG.BETA_OPEN_ALL;
  TG.openAll = () => TG.beta() && !window.GZ_APP;


  TG.dunShown = (id) => { const d = TG.DUNGEONS[id]; return !!d && (!d.owner || !TG.isOpen || TG.isOpen(d.owner)); };
  TG.dunOpen = (id) => { const d = TG.DUNGEONS[id]; return !!d && !!d.open && TG.dunShown(id); };
  TG.dunList = () => TG.DUNGEON_ORDER.filter(TG.dunShown);

  const DN = (TG.DN = {});
  const key = (id) => 'ez_lv_' + id;
  DN.cleared = function (id) { try { return Math.max(0, Math.min(TG.LEVEL_MAX, parseInt(localStorage.getItem(key(id)) || '0', 10) || 0)); } catch (e) { return 0; } };
  DN.maxPick = function (id) { return TG.openAll() ? TG.LEVEL_MAX : Math.min(TG.LEVEL_MAX, DN.cleared(id) + 1); };
  DN.hasLevels = function (id) { const d = DN.get(id); return !d.tut || TG.beta(); };
  DN.markClear = function (id, n) {
    const was = DN.cleared(id), first = n > was;
    if (first) { try { localStorage.setItem(key(id), String(n)); } catch (e) {   } }
    let boxNew = false;
    try { const bk = 'ez_box_' + id + '_' + n; if (!localStorage.getItem(bk)) { localStorage.setItem(bk, '1'); boxNew = true; } } catch (e) {   }
    return { first, boxNew, next: n < TG.LEVEL_MAX ? n + 1 : null };
  };
  DN.reset = function (id) { try { for (let i = 1; i <= TG.LEVEL_MAX; i++) localStorage.removeItem('ez_box_' + id + '_' + i); localStorage.removeItem(key(id)); } catch (e) {   } };

  DN.sel = { dun: 'pipe', lv: 1 };
  DN.get = (id) => TG.DUNGEONS[id] || TG.DUNGEONS.pipe;
  DN.levelName = (n, id) => { const L = TG.LEVELS[n]; if (!L) return ''; return L.hidden && DN.cleared(id || DN.sel.dun) < n ? '???' : L.name; };
  DN.select = function (id, lv) {
    const d = DN.get(id); if (!TG.dunOpen(d.id)) return false;
    DN.sel.dun = d.id; DN.sel.lv = Math.max(1, Math.min(DN.maxPick(d.id), lv | 0 || 1));
    try { localStorage.setItem('ez_dun', d.id); } catch (e) {   }
    return true;
  };
  DN.load = function () { let id = null; try { id = localStorage.getItem('ez_dun'); } catch (e) {   } const q = new URLSearchParams(location.search).get('dun'); if (q && TG.DUNGEONS[q]) id = q; if (!id || !TG.dunOpen(id)) id = 'pipe'; DN.sel.dun = id; DN.sel.lv = Math.min(DN.maxPick(id), parseInt(new URLSearchParams(location.search).get('lv') || '1', 10) || 1); };
  DN.load();
})();
