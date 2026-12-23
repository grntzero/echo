












(function () {
  'use strict';
  const TG = window.TG;



  TG.OPEN = ['sefo', 'gunner', 'moshee', 'sseni', 'berri'];

  TG.OPEN_ALL = false;
  try {
    const qo = new URLSearchParams(location.search).get('open');
    if (qo && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { if (qo === 'all') TG.OPEN_ALL = true; else qo.split(',').forEach((k) => { if (k && TG.OPEN.indexOf(k) < 0) TG.OPEN.push(k); }); }
  } catch (e) {   }
  TG.isOpen = (id) => TG.OPEN_ALL || TG.OPEN.indexOf(id) >= 0;
  TG.HEROES = {
    sefo: {
      id: 'sefo', name: '세포', model: 'sefo', height: 3.0, kid: false,
      color: 0xe5352b, colorCss: '#e5352b', xray: 0xf0483c, aim: 0xff6a4a, charge: [0xff8a5b, 0xe5352b, 0xffd966],
      prop: 'megaglb', propNode: 'sefo_mega_grip', propScale: 1.0, badge: null, headScale: 0.82, faceCam: [2.6, 4.3, 2.3],
      shot: 'wave', shotName: '소리 방울', style: { in: 0xff8a5b, out: 0xe5352b, edge: [0.62, 0.08, 0.08], cell: 'note', spark: [2.5, 1.2, 0.8] },
      big: 'dance', bigSay: '세포체조!', ult: 'ult_sefo', bigChargeK: 0.85,
    },
    berri: {
      id: 'berri', name: '베리', model: 'berri', height: 2.32, kid: true,
      color: 0xff7fb6, colorCss: '#ff7fb6', xray: 0xff8fc4, aim: 0xff9ccb, charge: [0xffb3d6, 0xff7fb6, 0xfff0a8],
      prop: 'wand', propNode: 'berri_wand_grip', badge: null, headScale: 1.0, faceCam: [2.6, 4.4, 2.35],
      pose: { RightHand: [0.0, 0.0, -0.9] },
      shot: 'wave', shotName: '베리 방울', style: { in: 0xffc2dd, out: 0xff7fb6, edge: [0.55, 0.12, 0.3], cell: 'flower', spark: [2.4, 1.4, 1.8], flowers: true },
      big: 'flower', bigSay: '꽃 피었다!', ult: 'ult_berri',
      guide: { auto: '가까운 안개에 베리 방울이 저절로 퍼져요', man: '「베리 방울」 버튼을 꾹! 핑크 방울이 퐁퐁 퍼져요' },
    },
    gunner: {
      id: 'gunner', name: '허조교', model: 'gunner', height: 2.78, kid: false,
      color: 0xa7b04f, colorCss: '#a7b04f', xray: 0xb9c25a, aim: 0xd8e26c, charge: [0xdce383, 0xa7b04f, 0xffe88a],
      prop: 'whistle', propNode: 'gunner_whistle_mount', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'shout', shotName: '올려놔!', style: { in: 0xf3f7b8, out: 0xa7b04f, edge: [0.3, 0.33, 0.1], cell: 'note', spark: [2.0, 2.2, 1.0], shout: true },
      big: 'push', bigSay: '좌우로 밀착!', ult: 'ult_gunner',
      guide: { auto: '가까운 안개에 호루라기 「올려놔!」 고함이 저절로 나가요 — 맞은 안개는 뚱 멈춰요', man: '「올려놔!」 버튼을 꾹! 호루라기 고함에 맞은 안개가 뚱 멈춰요' },
    },
    moshee: {
      id: 'moshee', name: '모쉬', model: 'moshee', height: 2.7, kid: false,
      color: 0x2fe0f0, colorCss: '#2fe0f0', xray: 0x3de8f5, aim: 0x5df0ff, charge: [0x8ff4ff, 0x2fe0f0, 0xff5fb8],
      prop: 'boombox', propNode: 'moshee_boombox_grip', badge: null, headScale: 1.0, faceCam: [2.7, 4.6, 2.7], rimGlow: true,
      shot: 'bolt', shotName: '푸슝 빔', style: { in: 0xc6fbff, out: 0x2fe0f0, edge: [0.05, 0.3, 0.36], cell: 'dot', spark: [0.8, 2.2, 2.5], pixel: true, bolt: true },
      big: 'beam', bigSay: '픽셀 빔!', ult: 'ult_moshee',
      guide: { auto: '가까운 안개에 푸슝 빔이 저절로 나가요 — 한 발에 하나씩', man: '「푸슝 빔」 버튼을 꾹! 곧은 빛이 푸슝 푸슝 나가요' },
    },
    sseni: {
      id: 'sseni', name: '쎄니', model: 'sseni', height: 2.32, kid: true,
      color: 0xa46bff, colorCss: '#a46bff', xray: 0xb07fff, aim: 0xc39bff, charge: [0xd6c0ff, 0xa46bff, 0xfff0a8],
      prop: 'fork', propNode: 'sseni_fork_grip', badge: null, headScale: 1.0, faceCam: [2.6, 4.4, 2.35],
      shot: 'wave', shotName: '퍼플팝', style: { in: 0xe4d2ff, out: 0xa46bff, edge: [0.28, 0.12, 0.5], cell: 'star', spark: [1.8, 1.2, 2.6], stars: true },
      big: 'paint', bigSay: '퍼플팡팡!', ult: 'ult_sseni',
      guide: { auto: '가까운 안개에 퍼플팝 보라 별이 저절로 퍼져요', man: '「퍼플팝」 버튼을 꾹! 보라 작은 별들이 퍼져요' },
    },










    poy: {
      id: 'poy', name: '포이', model: 'poy', height: 2.75, kid: false,
      color: 0x5fd38a, colorCss: '#5fd38a', xray: 0x6fe39a, aim: 0x8ff0b0, charge: [0xb8f5cf, 0x5fd38a, 0xfff0a8],
      prop: 'dial', codeProp: 'poy', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'note', shotName: '딸깍 음표', style: { in: 0xc8f7d8, out: 0x5fd38a, edge: [0.1, 0.42, 0.2], cell: 'note', spark: [1.0, 2.5, 1.4], h4: 'note' },
      big: 'mix', bigSay: '딱 좋게 믹스!', ult: 'ult_poy',
      guide: { auto: '가까운 안개에 딸깍 음표가 저절로 따라가 맞혀요', man: '「딸깍 음표」 버튼을 꾹! 초록 음표가 안개를 따라가요' },
    },
    loki: {
      id: 'loki', name: '로키', model: 'loki', height: 2.75, kid: false,
      color: 0xffc21c, colorCss: '#ffc21c', xray: 0xffcf4a, aim: 0xffe07a, charge: [0xfff0a8, 0xffc21c, 0xff8a5b],
      prop: 'mic', codeProp: 'loki', shotPose: 'mega', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'shout', shotName: '말풍선 퐁!', style: { in: 0xfff3c4, out: 0xffc21c, edge: [0.45, 0.32, 0.04], cell: 'note', spark: [2.5, 2.1, 0.8], shout: true },
      big: 'push', bigSay: '다 같이 뛰어!', ult: 'ult_loki', bigFx: { c: 0xffc21c, c2: 0xfff3c4, c3: 0xffe07a, spark: [2.5, 2.2, 0.9], word: '점프!' },
      guide: { auto: '가까운 안개에 말풍선 고함이 저절로 나가요 — 맞은 안개는 깜짝 멈춰요', man: '「말풍선 퐁!」 버튼을 꾹! 마이크 고함에 맞은 안개가 깜짝 멈춰요' },
    },
    killaton: {
      id: 'killaton', name: '킬라톤', model: 'killaton', height: 2.62, kid: false,
      color: 0x8999e8, colorCss: '#8999e8', xray: 0x99a8f0, aim: 0xb4bfff, charge: [0xd6dcff, 0x8999e8, 0x9ff5c0],
      prop: 'lp', codeProp: 'killaton', badge: null, headScale: 1.15, faceCam: [2.65, 4.3, 2.35],
      shot: 'drum', shotName: '둥둥 박자 북', style: { in: 0xd6dcff, out: 0x8999e8, edge: [0.18, 0.2, 0.48], cell: 'note', spark: [1.4, 1.6, 2.6], h4: 'drum' },
      big: 'drums', bigSay: '둥! 떼창!', ult: 'ult_killaton',
      guide: { auto: '가까이 온 안개에 박자마다 북이 둥 울려요', man: '「둥둥 박자 북」을 꾹! 발밑 링이 줄어들 때 맞춰 누르면 「딱!」 더 크게' },
    },




    rogun: {
      id: 'rogun', name: '로건', model: 'rogun', height: 2.68, kid: false,
      color: 0x3d7bff, colorCss: '#3d7bff', xray: 0x5a8fff, aim: 0x7aa6ff, charge: [0xb8d0ff, 0x3d7bff, 0xffd23f],
      prop: 'ball', codeProp: 'rogun', badge: null, headScale: 1.08, faceCam: [2.7, 4.3, 2.4],
      shot: 'ball', shotName: '통통 공', style: { in: 0xd6e4ff, out: 0x3d7bff, edge: [0.08, 0.18, 0.5], cell: 'note', spark: [0.9, 1.5, 2.6], h4: 'ball' },
      big: 'parachute', bigSay: '알록달록 낙하산!', ult: 'ult_rogun', trait: 'hop',
      guide: { auto: '가까운 안개에 통통 공이 저절로 굴러가요 — 하나·둘·셋!', man: '「통통 공」 버튼을 꾹! 공이 줄줄이 통통 굴러가요' },
    },
    annaconda: {
      id: 'annaconda', name: '애나콘다', model: 'annaconda', height: 2.75, kid: false,
      color: 0xf2459b, colorCss: '#f2459b', xray: 0xff5aa8, aim: 0xff8cc4, charge: [0xffc2e0, 0xf2459b, 0xffd23f],
      prop: 'mic', codeProp: 'annaconda', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'konda', shotName: '콘다 쪼르르!', style: { in: 0xffd6ea, out: 0xf2459b, edge: [0.5, 0.08, 0.3], cell: 'heart', spark: [2.5, 1.1, 1.8], h4: 'konda' },
      big: 'star', bigSay: '콘다 별 그리기!', ult: 'ult_annaconda', invT: 1.8, trait: 'blink',
      guide: { auto: '가까운 안개에 콘다가 저절로 쪼르르 나갔다 돌아와요', man: '「콘다 쪼르르!」 버튼을 꾹! 콘다가 갔다가 휙 돌아와요' },
    },
    haena: {
      id: 'haena', name: '해나', model: 'haena', height: 2.93, kid: false,
      color: 0xff9a3d, colorCss: '#ff9a3d', xray: 0xffa852, aim: 0xffc07a, charge: [0xffe0b8, 0xff9a3d, 0xffd23f],
      prop: 'fan', codeProp: 'haena', badge: null, headScale: 1.06, faceCam: [2.75, 4.5, 2.45],
      shot: 'wave', shotName: '햇살 바람', style: { in: 0xffe6c2, out: 0xff9a3d, edge: [0.55, 0.25, 0.05], cell: 'sparkle', spark: [2.6, 1.7, 0.7], h4: 'fan', fan: true },
      big: 'sunny', bigSay: '쨍쨍 햇님!', ult: 'ult_haena', bigChargeK: 0.85, trait: 'morning',
      guide: { auto: '가까운 안개에 햇살 바람이 저절로 넓게 불어요', man: '「햇살 바람」 버튼을 꾹! 가까이에서 넓게 불어요' },
    },
    deta: {
      id: 'deta', name: '데타', model: 'deta', height: 2.88, kid: false,
      color: 0xb8f23a, colorCss: '#b8f23a', xray: 0xc4f75a, aim: 0xd4ff7a, charge: [0xe8ffb8, 0xb8f23a, 0xffd23f],
      prop: 'balloon', codeProp: 'deta', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'balloon', shotName: '몰래 물풍선', style: { in: 0xeaffc4, out: 0xb8f23a, edge: [0.25, 0.45, 0.05], cell: 'drop', spark: [1.6, 2.5, 0.6], h4: 'balloon' },
      big: 'prank', bigSay: '깜짝 물통!', ult: 'ult_deta', trait: 'coat',
      guide: { auto: '가까운 안개에 물풍선이 저절로 멀리 날아가요', man: '「몰래 물풍선」 버튼을 꾹! 멀리 던질수록 촤악 커져요' },
    },



    woad: {
      id: 'woad', name: '오드', model: 'woad', height: 2.75, kid: false,
      color: 0xff6f61, colorCss: '#ff6f61', xray: 0xff8577, aim: 0xffa08a, charge: [0xffd0b8, 0xff6f61, 0xff9a3d],
      prop: 'board', badge: null, headScale: 1.0, faceCam: [2.7, 4.3, 2.4],
      shot: 'wave', shotName: '잔향 파동', style: { in: 0xffdcbc, out: 0xff7a2e, edge: [0.55, 0.2, 0.05], cell: 'note', spark: [2.6, 1.3, 0.6], h4: 'echo' },
      big: 'ride', bigSay: '드롭 더 라이드!', ult: 'ult_woad', trait: 'skate',
      guide: { auto: '가까운 안개에 잔향 파동이 저절로 — 5번째마다 「잔향!」 더 세게 밀쳐내요', man: '「잔향 파동」 버튼을 꾹! 5번째마다 「잔향!」 안개를 밀쳐내요' },
    },
  };
  TG.ASSISTS = {
    none: { id: 'none', name: '없음' },
    sseni: { id: 'sseni', name: '쎄니', color: 0xa46bff, cheer: 'star', model: 'sseni' },
    berri: { id: 'berri', name: '베리', color: 0xff7fb6, cheer: 'flower', model: 'berri' },
  };
  const q = new URLSearchParams(location.search);
  let hero = q.get('hero'), assist = q.get('assist');
  try { if (!hero) hero = localStorage.getItem('tg_hero'); if (!assist) assist = localStorage.getItem('tg_assist'); } catch (e) {   }
  TG.pickHero = function (h, a, noSave) {
    if (!TG.HEROES[h] || !TG.isOpen(h)) h = 'sefo';
    if (!TG.ASSISTS[a] || (a !== 'none' && !TG.isOpen(a))) a = 'none';
    if (a === h) a = h === 'berri' ? 'sseni' : h === 'sseni' ? 'berri' : 'none';
    TG.heroId = h; TG.assistId = a; TG.hero = TG.HEROES[h]; TG.assist = TG.ASSISTS[a];
    if (!noSave) try { localStorage.setItem('tg_hero', h); localStorage.setItem('tg_assist', a); } catch (e) {   }
    return { hero: h, assist: a };
  };

  TG.pickHero(hero || 'sefo', assist || 'none', !!((hero && TG.HEROES[hero] && !TG.isOpen(hero)) || (assist && assist !== 'none' && TG.ASSISTS[assist] && !TG.isOpen(assist))));

  try {
    document.querySelectorAll('#charPick [data-hero], #charPick [data-assist]').forEach((b) => {
      const id = b.dataset.hero || b.dataset.assist; if (id === 'none' || TG.isOpen(id)) return;
      const row = b.parentNode; b.remove(); if (row && row.classList.contains('heroRow2') && !row.querySelector('button')) row.remove();
    });
  } catch (e) {   }
})();
