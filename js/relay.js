








(function () {
  'use strict';
  const W = window, TG = W.TG, net = TG.net;
  const R = (TG.relay = { on: false, legs: [], i: 0, ended: null, CD: 5 });
  if (!net || !net.on) return;
  const H = TG.H, $ = (id) => document.getElementById(id);
  const fmt = (t) => TG.fmtTime(t || 0);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dName = (id) => (TG.DUNGEONS[id] ? TG.DUNGEONS[id].name : id);
  const num = (n) => (n | 0).toLocaleString('en-US');
  let cdTO = null, cdIv = null, endTO = null, tickIv = null;
  const stopTimers = () => { clearTimeout(cdTO); clearInterval(cdIv); clearTimeout(endTO); cdTO = cdIv = endTO = null; };


  R.left = function () { const rk = net.me && net.me.rank; if (!rk || !rk.duns || !rk.tries) return null; return Math.min.apply(null, rk.duns.map((d) => (rk.tries[d] == null ? 0 : rk.tries[d]))); };
  R.start = function () {
    if (R.on) return false;
    const me = net.me, rk = me && me.rank;
    if (!net.active() || !me || me.needNick || !rk || !rk.duns || rk.duns.length < 1) return false;
    if (R.left() === 0) { if (H.rankSay) H.rankSay('오늘 이어 달리기는 다 했어! 내일 06시에 또 하자~', 'ok'); return false; }
    if (net.heroBusy && net.heroBusy()) return false;
    R.on = true; R.i = 0; R.date = rk.date; R.t0 = Date.now(); R.ended = null; R.sel0 = Object.assign({}, TG.DN.sel);
    R.legs = rk.duns.map((d) => ({ dun: d, st: 'wait' }));
    document.body.classList.add('relayOn');
    tickIv = setInterval(tick, 400);
    R.leg();
    return true;
  };

  R.leg = function () {
    stopTimers();
    const L = R.legs[R.i]; if (!L) return R.end('done');
    L.st = 'start';
    return net.startRun('rank', L.dun).then((j) => {
      if (!R.on) { net.dropRun(j.runId); return; }
      L.runId = j.runId;
      if (H.rankPick) H.show(H.rankPick, false);
      const res = H.result && !H.result.classList.contains('hide');

      return net.launch({ id: j.runId }, res ? 'againBtn' : 'startBtn', () => !R.on || R.legs[R.i] !== L).then((ok) => {
        if (!R.on || R.legs[R.i] !== L) return;
        if (!ok) { L.st = 'skip'; L.why = '못 감'; return R.end('fail'); }
        L.st = 'play'; L.at = Date.now(); chip();
      });
    }).catch((e) => {
      if (!R.on) return;
      if (e && e.status === 429) { L.st = 'skip'; L.why = '오늘 다 함'; R.i++; if (R.i >= R.legs.length) return R.end('done'); const p = R.leg(); if (H.result && !H.result.classList.contains('hide')) R.renderStrip(false); return p; }
      L.st = 'skip'; L.why = e && e.status ? '못 감' : '연결 끊김';
      R.end(e && e.status ? 'fail' : 'net');
    });
  };

  R.onResult = function (r) {
    const L = R.legs[R.i];
    if (!L || L.st !== 'play' || !r || !r.rank || r.dungeon !== L.dun || (r.net && L.runId && r.net.runId !== L.runId)) return;
    Object.assign(L, { st: 'done', doneAt: Date.now(), clear: !!r.clear, time: r.time || 0, fogs: r.fogs | 0, notes: r.notes | 0, combo: r.combo | 0, net: !!r.net });
    if (!r.net) L.ver = 'offline';
    R.renderStrip(true);
    const last = R.i >= R.legs.length - 1;
    if (last) endTO = setTimeout(() => R.end('done'), 2800);
    else {
      let n = R.CD;
      cdIv = setInterval(() => { if (document.hidden) return; n--; const go = $('rlGo'), s = go && go.querySelector('.rlCd'); if (s) s.textContent = Math.max(0, n); if (n <= 0) { clearInterval(cdIv); cdIv = null; R.next(); } }, 1000);
    }
  };

  const busy = () => { const L = R.legs[R.i]; return !!(L && (L.st === 'start' || L.st === 'play')); };
  R.next = function () { if (!R.on || busy()) return; stopTimers(); R.i++; if (R.i >= R.legs.length) return R.end('done'); const p = R.leg(); R.renderStrip(false); return p; };
  R.stop = function () { if (!R.on || busy()) return; stopTimers(); R.end('stop'); };

  H.onTitle = function () { if (!R.on) return; const L = R.legs[R.i]; if (L && (L.st === 'play' || L.st === 'start')) { L.st = 'skip'; L.why = '멈춤'; } R.end('quit'); };

  R.onNet = function (r) {
    const legs = R.on ? R.legs : R.ended ? R.ended.legs : []; const L = legs.find((x) => x.runId && x.runId === r.id); if (!L) return false;
    L.ver = r.status === 'pending' ? null : r.status; L.score = r.score | 0; L.gear = (r.reward && r.reward.gear) || null;
    if (R.on) R.renderStrip(false); if (R.ended) { R.renderEnd(); if (legs.every((x) => !x.runId || x.ver === 'verified' || x.ver === 'rejected')) R.mine(); }
    return true;
  };

  R.end = function (why) {
    if (!R.on) return;
    stopTimers(); clearInterval(tickIv); tickIv = null;
    R.on = false; document.body.classList.remove('relayOn'); chip();
    const legs = R.legs.map((x) => Object.assign({}, x));
    R.ended = { why, legs, date: R.date, t: Date.now() - R.t0 };
    if (R.sel0 && TG.DN.select) TG.DN.select(R.sel0.dun, R.sel0.lv);
    if (H.result) H.show(H.result, false);
    if (H.rankPick) H.show(H.rankPick, false);
    R.renderEnd(true); H.show($('relayEnd'), true);
    R.mine();
    return R.ended;
  };
  R.allClear = () => !!R.ended && R.ended.legs.length > 0 && R.ended.legs.every((x) => x.clear);

  R.mine = function () { net.board('day').then((j) => { if (!R.ended) return; R.ended.board = { me: j.me, n: j.n }; R.renderEnd(); }).catch(() => {}); };


  function legHtml(L, i, cur) {
    const st = L.st === 'done' ? (L.clear ? 'ok' : 'fall') : L.st === 'skip' ? 'skip' : i === cur ? 'now' : 'wait';
    const sc = L.ver === 'verified' ? (L.score ? num(L.score) + '점' : '점수 0') : L.ver === 'rejected' ? '못 올림' : L.ver === 'offline' ? '보내지 못함' : L.st === 'done' && L.net ? '확인 중' : '';
    const sub = L.st === 'done' ? (L.clear ? '깸 ' : '쓰러짐 ') + fmt(L.time) + (sc ? ' · ' + sc : '') : L.st === 'skip' ? (L.why || '건너뜀') : i === cur ? '지금' : '다음';
    return '<span class="rlLeg ' + st + '" style="--dc:' + ((TG.DUNGEONS[L.dun] || {}).color || '#888') + '"><i>' + (st === 'ok' ? '✓' : i + 1) + '</i><span class="rlTx"><b>' + esc(dName(L.dun)) + '</b><small>' + sub + '</small></span></span>';
  }
  R.renderStrip = function (withBtns) {
    const el = $('rRelay'); if (!el) return;
    const n = R.legs.length, cur = R.i, last = cur >= n - 1, doneN = R.legs.filter((x) => x.st === 'done').length;
    let h = '<div class="rlHead"><b>3던전 이어 달리기</b><span>' + doneN + ' / ' + n + '</span><small>' + fmt(sumTime(R.legs)) + '</small></div><div class="rlLegs">' + R.legs.map((L, i) => legHtml(L, i, cur)).join('<em class="rlArr">›</em>') + '</div>';
    if (withBtns || el.querySelector('.rlBtns')) h += last ? '<div class="rlBtns"><button id="rlEnd" class="bub yel" type="button"><span class="ol">끝 화면 보기</span></button></div>'
      : '<div class="rlBtns"><button id="rlGo" class="bub yel" type="button"><span class="ol">다음 던전 · ' + esc(dName(R.legs[cur + 1].dun)) + ' <i class="rlCd">' + R.CD + '</i></span></button><button id="rlStop" class="bub sky" type="button"><span class="ol">그만하기</span></button></div>';
    const cd = el.querySelector('.rlCd'), keep = cd ? cd.textContent : null;
    el.innerHTML = h; H.show(el, true);
    if (R.legs[cur] && R.legs[cur].st === 'start') el.querySelectorAll('.rlBtns button').forEach((b) => { b.disabled = true; b.style.opacity = '0.55'; b.style.pointerEvents = 'none'; });
    if (keep != null && !withBtns) { const c2 = el.querySelector('.rlCd'); if (c2) c2.textContent = keep; }
    bind('rlGo', () => R.next()); bind('rlStop', () => R.stop()); bind('rlEnd', () => { if (!busy()) R.end('done'); });
  };
  function bind(id, fn) { const b = $(id); if (b) b.addEventListener('click', (e) => { e.stopPropagation(); if (b.disabled) return; if (TG.A) { TG.A.unlock(); TG.A.ui(1.1); } fn(); }); }
  const sumTime = (legs) => legs.reduce((a, x) => a + (x.st === 'done' ? x.time || 0 : 0), 0);


  R.renderEnd = function (first) {
    const E = R.ended; if (!E) return;
    const legs = E.legs, all = R.allClear(), clr = legs.filter((x) => x.clear).length, done = legs.filter((x) => x.st === 'done').length;
    const T = all ? '3던전 완주!' : E.why === 'net' ? '연결이 끊겼어' : E.why === 'quit' || E.why === 'stop' ? '이어 달리기 멈춤' : '끝까지 달렸어!';
    const sub = all ? '오늘의 3던전을 전부 깼어!' : E.why === 'net' ? '한 다리까지는 기록이 남아 · 연결되면 다시 해 보자' : clr ? clr + '던전 깸 · 깬 던전 점수가 순위에 들어가' : '이번엔 못 깼어 · 톱니는 챙겼어';
    $('rlTitle').textContent = T; $('rlSub').textContent = sub;
    $('rlList').innerHTML = legs.map((L, i) => { const s = L.st === 'done' ? (L.clear ? 'ok' : 'fall') : 'skip';
      const sc = L.ver === 'verified' ? (L.score ? '<b class="rlSc" data-to="' + (L.score | 0) + '">' + num(L.score) + '</b>점' : '점수 0') : L.ver === 'rejected' ? '못 올림' : L.ver === 'offline' ? '보내지 못함 · 연결되면 보낼게' : L.st === 'done' && L.net ? '<span class="rlWait">확인 중…</span>' : '—';
      return '<div class="rlRow ' + s + '" style="--dc:' + ((TG.DUNGEONS[L.dun] || {}).color || '#888') + '"><span class="rlN">' + (s === 'ok' ? '✓' : i + 1) + '</span><span class="rlNm">' + esc(dName(L.dun)) + '</span><span class="rlSt">' + (s === 'ok' ? '깸' : s === 'fall' ? '쓰러짐' : '안 함') + (L.st === 'done' ? ' · ' + fmt(L.time) : '') + '</span><span class="rlS">' + sc + '</span></div>'; }).join('');
    const ver = legs.filter((x) => x.ver === 'verified'), wait = legs.some((x) => x.st === 'done' && x.net && !x.ver);
    const tot = ver.reduce((a, x) => a + (x.score | 0), 0);
    $('rlSum').innerHTML = '<span>걸린 시간 <b>' + fmt(sumTime(legs)) + '</b></span><span>점수 합 <b>' + (wait && !ver.length ? '확인 중' : num(tot) + (wait ? '+' : '')) + '</b></span><span>' + done + ' / ' + legs.length + ' 다리</span>';
    const b = E.board; $('rlMine').textContent = b && b.me ? '오늘 내 순위 ' + b.me.rank + '위 / ' + b.n + '명 · ' + num(b.me.score) + '점' + (b.me.finished ? ' · 완주!' : '') : wait ? '맥미니가 기록을 확인하면 순위판에 올라가~' : legs.some((x) => x.ver === 'offline') ? '보내지 못한 기록은 연결되면 다시 보낼게~' : '';
    const left = R.left(); $('rlLeft').textContent = left == null ? '' : left > 0 ? '오늘 이어 달리기 ' + left + '번 더 할 수 있어' : '오늘 이어 달리기는 다 했어 · 내일 06시에 새 3던전';
    const box = $('rlSsel'), tx = $('rlSselTxt');
    if (first && box && tx) {
      const say = all ? '와아! 3던전 완주! 오늘의 메아리 노려 보자!' : E.why === 'net' ? '연결이 끊겼어. 잠깐 뒤에 다시 해 보자!' : clr ? '끝까지 왔어! 깬 던전 점수가 올라갈 거야~' : '괜찮아, 다음 이어 달리기는 꼭 될 거야!';
      tx.textContent = say; H.sselFace(box, all ? 'cheer' : clr ? 'smile' : 'bow', true); if (H.sselVoice) H.sselVoice(say);
    }
    const end = $('relayEnd'); end.classList.toggle('allClear', all);
    if (first) {
      confetti(all);
      if (all) { try { if (TG.PL && TG.PL.playSpecial) TG.PL.playSpecial('victory'); if (TG.A) { TG.A.play('sfx_bossend', { gain: 0.6 }); [0, 1, 2].forEach((k) => setTimeout(() => TG.A.play('sfx_pick', { rate: 1 + k * 0.25, gain: 0.7 }), 500 + k * 260)); } } catch (e) {   } }
    }
  };

  function confetti(on) {
    const c = $('rlConf'); if (!c) return; c.innerHTML = ''; if (!on) return;
    const cols = ['#ffd23f', '#e5352b', '#4fc3f7', '#7a5cff', '#5fd068', '#ff8fc7'];
    let h = ''; for (let i = 0; i < 36; i++) { const x = (i * 37) % 100, d = (i % 6) * 0.12, r = 380 + ((i * 53) % 320), s = 0.7 + ((i * 7) % 5) * 0.12; h += '<i style="left:' + x + '%;--d:' + d.toFixed(2) + 's;--r:' + r + 'deg;--k:' + s.toFixed(2) + ';background:' + cols[i % cols.length] + '"></i>'; }
    c.innerHTML = h; setTimeout(() => { if (c) c.innerHTML = ''; }, 4200);
  }

  function chip() {
    const c = $('relayChip'); if (!c) return;
    if (!R.on) { H.show(c, false); return; }
    const L = R.legs[R.i];
    c.innerHTML = '<b>이어 달리기 ' + (R.i + 1) + ' / ' + R.legs.length + '</b><span>' + R.legs.map((x, i) => '<i class="' + (x.st === 'done' ? (x.clear ? 'ok' : 'fall') : i === R.i ? 'now' : '') + '"></i>').join('') + '</span><small>' + (L ? esc(dName(L.dun)) : '') + ' · ' + fmt((Date.now() - R.t0) / 1000) + '</small>';
    H.show(c, true);
  }
  function tick() {
    if (!R.on) return; chip();
    const L = R.legs[R.i];
    if (L && L.st === 'play' && H.title && !H.title.classList.contains('hide') && Date.now() - (L.at || 0) > 1500) { L.st = 'skip'; L.why = '멈춤'; R.end('quit'); }
  }


  function init() {
    bind('rlBoard', () => { H.show($('relayEnd'), false); toHub(); if (H.rankOpen) H.rankOpen(); });
    bind('rlHome', () => { H.show($('relayEnd'), false); toHub(); });
  }
  function toHub() { if (H.title && H.title.classList.contains('hide')) { const b = $('resHomeBtn'); if (b) b.click(); } else if (H.hubRefresh) H.hubRefresh(true, true); }
  const show0 = H.showResult; H.showResult = function (r) { show0.call(H, r); const el = $('rRelay'); if (R.on) R.onResult(r); else if (el) H.show(el, false); };
  const net0 = H.netResult; H.netResult = function (r) { R.onNet(r); return net0.call(H, r); };
  if (document.readyState !== 'loading') init(); else W.addEventListener('DOMContentLoaded', init);
})();
