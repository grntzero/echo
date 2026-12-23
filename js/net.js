







(function () {
  'use strict';
  const W = window, TG = (W.TG = W.TG || {});
  const C = Object.assign({ apiBase: '', googleClientId: '', gsiSrc: '' }, W.TG_NET || {});
  try {
    const q = new URLSearchParams(location.search).get('api'), local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    if (q && local) C.apiBase = q === 'same' ? location.origin : (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q) ? q : C.apiBase);
  } catch (e) {   }
  const net = (TG.net = { on: !!C.apiBase, mode: 'local', token: null, me: null, info: null, pendingIds: [], lastReward: null, say: {} });
  if (!C.apiBase) return;
  const K_TOKEN = 'ez_net_token', K_PEND = 'ez_net_pending', K_BACKUP = 'ez_net_backup';
  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {   } }, del(k) { try { localStorage.removeItem(k); } catch (e) {   } } };
  net.token = LS.get(K_TOKEN); net.mode = net.token ? 'server' : 'local';
  try { net.pendingIds = JSON.parse(LS.get(K_PEND) || '[]'); } catch (e) { net.pendingIds = []; }
  net.active = () => net.mode === 'server' && !!net.token;

  async function call(method, path, body) {
    const h = { 'content-type': 'application/json' };
    if (net.token) h.authorization = 'Bearer ' + net.token;
    const r = await W.fetch(C.apiBase + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    let j = {}; try { j = await r.json(); } catch (e) { j = {}; }
    if (!r.ok) { const e = new Error(j.error || 'http_' + r.status); e.status = r.status; e.info = j; throw e; }
    return j;
  }
  net.call = call;

  net.apply = function (me) {
    if (!me) return;
    net.me = me; net.say = me.say || net.say;
    if (TG.K && me.cards) { TG.K.data = me.cards; TG.K.data.eq = (TG.K.data.eq || [null, null, null]).map((id) => (id && TG.K.has(id) ? id : null)); TG.K.save(); }
    if (TG.W && me.wallet) { TG.W.data = me.wallet; TG.W.save(); }
    net.pendingIds = (me.pending || []).slice();
    LS.set(K_PEND, JSON.stringify(net.pendingIds));
    const H = TG.H; if (!H) return;
    try { if (H.title && !H.title.classList.contains('hide')) H.hubRefresh(true, false); } catch (e) {   }
    try { if (H.colPick && !H.colPick.classList.contains('hide')) H.colRender(); } catch (e) {   }
    try { if (H.walPick && !H.walPick.classList.contains('hide')) H.walRender(); } catch (e) {   }
    try { if (H.rankPick && !H.rankPick.classList.contains('hide') && H.rankRender) H.rankRender(); } catch (e) {   }
    if (me.inbox && me.inbox.length && H.rankGift) { H.rankGift(me.inbox); call('POST', '/api/ez/inbox/seen').catch(() => {}); }
  };
  net.fetchInfo = async function () { try { net.info = await call('GET', '/api/ez/info'); } catch (e) { net.info = null; } return net.info; };

  net.login = async function (o) {
    const b = Object.assign({ ageAck: true }, typeof o === 'string' ? { dev: o } : o || {});
    const hadDevice = !!(TG.K && TG.W && (TG.K.total() > (TG.K.data.betaGift ? TG.K.BETA_LIST.length : 0) || TG.W.total() > (TG.W.data.gift | 0)));
    const j = await call('POST', '/api/ez/login', b);
    net.token = j.token; LS.set(K_TOKEN, net.token); net.mode = 'server';

    net.canMigrate = !!(j.me && !j.me.migrated && hadDevice && (!j.me.pending || !j.me.pending.length));
    if (net.canMigrate) { net.deviceSnap = { cards: JSON.parse(JSON.stringify(TG.K.data)), wallet: JSON.parse(JSON.stringify(TG.W.data)), lv: lvSnap(), box: boxSnap() }; LS.set(K_BACKUP, JSON.stringify(net.deviceSnap)); }
    net.apply(j.me);
    return j;
  };
  function lvSnap() { const o = {}; (TG.DUNGEON_ORDER || []).forEach((d) => { const n = TG.DN.cleared(d); if (n) o[d] = n; }); return o; }
  function boxSnap() { const o = {}; (TG.DUNGEON_ORDER || []).forEach((d) => { for (let l = 1; l <= TG.LEVEL_MAX; l++) { let v = null; try { v = localStorage.getItem('ez_box_' + d + '_' + l); } catch (e) { v = null; } if (v) { o[d] = o[d] || {}; o[d][l] = 1; } } }); return o; }
  net.migrate = async function () {
    if (!net.canMigrate || !net.deviceSnap) return null;
    const j = await call('POST', '/api/ez/migrate', net.deviceSnap);
    net.canMigrate = false; net.apply(j.me); return j;
  };
  net.skipMigrate = function () { net.canMigrate = false; };
  net.logout = function () { net.token = null; LS.del(K_TOKEN); net.mode = 'local'; net.me = null; if (TG.K) TG.K.load(); if (TG.W) TG.W.load(); };
  net.setNick = async function (nick) { const j = await call('POST', '/api/ez/nick', { nick }); if (net.me) { net.me.nick = j.nick; net.me.needNick = false; } return j; };
  net.refresh = async function () { if (!net.active()) return null; try { const me = await call('GET', '/api/ez/me'); net.apply(me); return me; } catch (e) { if (e.status === 401) net.logout(); return null; } };


  net.startRun = async function (mode, dun, lv) {
    const j = await call('POST', '/api/ez/runs/start', { mode, dun, lv });
    TG.netRun = { id: j.runId, seed: j.seed, dun: j.dun, lv: j.lv, mode: j.mode, date: j.date };
    return j;
  };
  net.go = function () { const b = document.getElementById('startBtn'); if (b) b.click(); };

  net.dropRun = function (id) { if (TG.netRun && (id == null || TG.netRun.id === id)) TG.netRun = null; };
  net.heroBusy = () => !!(W.document && W.document.body && W.document.body.classList.contains('heroWait'));


  net.launch = function (run, btnId, cancel) {
    return new Promise((ok) => {
      const t0 = Date.now();
      const step = () => {
        if (cancel && cancel()) { net.dropRun(run && run.id); return ok(false); }
        if (net.heroBusy()) { if (Date.now() - t0 < 25000) return setTimeout(step, 250); net.dropRun(run && run.id); return ok(false); }
        const b = document.getElementById(btnId || 'startBtn'); if (b) b.click();
        if (!b || (TG.netRun && run && TG.netRun.id === run.id && !(W.__tg && W.__tg.state && W.__tg.state().phase === 'intro'))) { net.dropRun(run && run.id); return ok(false); }
        ok(true);
      };
      step();
    });
  };

  net.submit = async function (run, rec, result) {
    const res = {}; ['clear', 'tick', 'hash', 'fogs', 'notes', 'combo', 'level', 'floor', 'boss', 'time', 'rank', 'dungeon', 'lv'].forEach((k) => { if (result[k] !== undefined) res[k] = result[k]; });
    return send({ id: run.id, mode: run.mode, rec, res }, result);
  };


  const K_RETRY = 'ez_net_retry', sending = {};
  let retryQ = []; try { retryQ = JSON.parse(LS.get(K_RETRY) || '[]'); } catch (e) { retryQ = []; }
  const saveQ = () => { retryQ = retryQ.slice(-5); LS.set(K_RETRY, JSON.stringify(retryQ)); };
  const dropQ = (id) => { const n = retryQ.length; retryQ = retryQ.filter((x) => x.id !== id); if (retryQ.length !== n) saveQ(); };
  const curRes = (id) => { const R = TG.H && TG.H.lastRes; return R && R.net && R.net.runId === id ? R : null; };
  async function send(item, result) {
    const id = item.id; if (sending[id]) return { status: 'sending' }; sending[id] = 1;
    try {
      const j = await call('POST', '/api/ez/runs', { runId: id, rec: item.rec, result: item.res });
      dropQ(id); accepted(id, result, j.message || net.say.pending); return j;
    } catch (e) {
      if (!e.status || e.status >= 500) {
        if (!retryQ.some((x) => x.id === id)) { retryQ.push(item); saveQ(); }
        const R = result || curRes(id); if (R && R.net && R.net.runId === id) R.net.status = 'offline';
        if (TG.H && TG.H.netResult) TG.H.netResult({ id, status: 'offline' });
        retryLater(); return { status: 'offline', error: e.message };
      }
      dropQ(id);
      if (e.status === 409) { accepted(id, result, net.say.pending); return { status: 'pending' }; }
      const R = result || curRes(id); if (R && R.net && R.net.runId === id) R.net.status = 'rejected';
      if (TG.H && TG.H.netResult) TG.H.netResult({ id, status: 'rejected' });
      if (TG.H && TG.H.netPending && (result || curRes(id))) TG.H.netPending({ id }, (e.info && e.info.message) || '이 기록은 올릴 수 없었어. 다음 판에 또 해 보자!');
      return { status: 'rejected', error: e.message };
    } finally { delete sending[id]; }
  }
  function accepted(id, result, msg) {
    if (net.pendingIds.indexOf(id) < 0) net.pendingIds.push(id); LS.set(K_PEND, JSON.stringify(net.pendingIds.slice(-20)));
    if (!result && TG.H && TG.H.netResult) TG.H.netResult({ id, status: 'pending' });
    const R = result || curRes(id); if (R && R.net && R.net.runId === id) { R.net.status = 'pending'; if (TG.H && TG.H.netPending) TG.H.netPending({ id }, msg); }
    net.poll(id);
  }

  let retryTO = null;
  function retryLater() { if (!retryTO && retryQ.length) retryTO = setTimeout(() => { retryTO = null; net.retry(); }, 20000); }
  net.retry = async function () {
    if (!net.active() || !retryQ.length) return 0;
    const list = retryQ.slice(); let n = 0;
    for (const it of list) { const j = await send(it, null); if (j && j.status !== 'offline' && j.status !== 'sending') n++; }
    return n;
  };
  net.retryList = () => retryQ.map((x) => x.id);
  W.addEventListener('online', () => { net.retry(); });

  net.poll = function (id, n) {
    n = n | 0; if (n >= 8) return;
    setTimeout(async () => {
      try {
        const j = await call('GET', '/api/ez/runs/status?ids=' + encodeURIComponent(id));
        const r = (j.runs || []).find((x) => x.id === id);
        if (r && r.status !== 'pending') { net.lastReward = r; net.apply(j.me); if (TG.H && TG.H.netResult) TG.H.netResult(r); return; }
      } catch (e) {   }
      net.poll(id, n + 1);
    }, Math.min(60000, 5000 * Math.pow(2, n)));
  };
  net.checkPending = async function () { if (!net.active() || !net.pendingIds.length) return; try { const j = await call('GET', '/api/ez/runs/status?ids=' + net.pendingIds.map(encodeURIComponent).join(',')); net.apply(j.me); return j.runs; } catch (e) { return null; } };
  net.board = (period, date) => call('GET', '/api/ez/board?period=' + encodeURIComponent(period || 'day') + (date ? '&date=' + encodeURIComponent(date) : ''));
  net.today = () => call('GET', '/api/ez/rank/today');


  function wrap(obj, name, path, args) {
    const orig = obj[name];
    obj[name] = function () {
      const a = Array.prototype.slice.call(arguments), r = orig.apply(obj, a);
      if (net.active()) call('POST', path, args.apply(null, a)).then((j) => net.apply(j.me)).catch(() => net.refresh());
      return r;
    };
  }
  if (TG.K) {
    wrap(TG.K, 'equip', '/api/ez/cards/equip', (slot, id) => ({ slot, id }));
    wrap(TG.K, 'swap', '/api/ez/cards/swap', (id) => ({ id }));
    wrap(TG.K, 'upgrade', '/api/ez/cards/up', (id) => ({ id }));
  }
  if (TG.W) {
    wrap(TG.W, 'merge', '/api/ez/wallet/merge', (g) => ({ g }));
    wrap(TG.W, 'levelUp', '/api/ez/wallet/levelup', () => ({}));
  }


  const GSI_DEFAULT = 'https://accounts.google.com/gsi/client';
  net.googleReady = () => !!C.googleClientId;
  let gsiLoad = null, gsiCb = null;
  net.showGoogleButton = function (el, onToken) {
    if (!C.googleClientId || !el) return false;
    gsiCb = onToken;
    if (!gsiLoad) gsiLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = C.gsiSrc || GSI_DEFAULT; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); })
      .then(() => { const g = W.google && W.google.accounts && W.google.accounts.id; if (!g) throw new Error('no_gsi'); g.initialize({ client_id: C.googleClientId, callback: (r) => { if (gsiCb && r && r.credential) gsiCb(r.credential); } }); return g; });
    gsiLoad.then((g) => { el.innerHTML = ''; g.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ko', width: Math.max(200, Math.min(320, el.clientWidth || 240)) }); el.dataset.gsi = 'ok'; })
      .catch(() => { el.dataset.gsi = 'fail'; gsiLoad = null; if (TG.H && TG.H.rankSay) TG.H.rankSay('구글 로그인을 못 불러왔어. 잠깐 뒤에 다시!', 'bow'); });
    return true;
  };

  net.boot = async function () { await net.fetchInfo(); if (net.active()) { await net.refresh(); await net.checkPending(); await net.retry(); } return net.info; };

  if (TG.H && TG.H.sselTitleStart) { const t0 = TG.H.sselTitleStart; TG.H.sselTitleStart = function () { net.dropRun(); if (TG.H.onTitle) { try { TG.H.onTitle(); } catch (e) {   } } return t0.apply(this, arguments); }; }
  if (W.document && W.document.readyState !== 'loading') setTimeout(() => { net.boot(); }, 0); else W.addEventListener('DOMContentLoaded', () => { net.boot(); });
})();
