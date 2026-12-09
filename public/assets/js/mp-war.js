// Guerra Fiel — UI. Cada Mestre vive a própria vida no motor do jogo; a sala só sincroniza a guerra.
// Online via /api/mpw/* (D1); sem API, sala local entre abas do mesmo navegador.
// Fluxo: sala → anfitrião fecha → todos nascem (mesma cidade, mesmo inverno) → barreira antes do 1º dia
// → barreira a cada noite → quem morre ou termina a guerra passa a assistir aos outros.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const UI = window.RoomUI, esc = UI.esc;
  const T = s => { try { return typeof tr === 'function' ? tr(s) : s; } catch (e) { return s; } }; // tradutor do jogo
  const BORN = 'cupnight.mpw.born';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const hasSim = () => typeof Sim !== 'undefined' && Sim && Sim.mp;
  const waitG = () => (hasSim() && Sim.S ? Sim.mp.wait() : null);
  const gkey = w => w ? w.at + ':' + w.day : '';
  const mine = room => !!(room && hasSim() && Sim.S && Sim.S.mpw && Sim.S.mpw.code === room.code);
  const isBorn = code => { try { return sessionStorage.getItem(BORN) === code; } catch (e) { return false; } };
  const setBorn = code => { try { code ? sessionStorage.setItem(BORN, code) : sessionStorage.removeItem(BORN); } catch (e) {} };

  let watchId = '', gateSent = '', sending = '', finalSent = '', lastFeed = 0, feedBuf = [], lastSig = '', toldOut = '';

  const net = UI.client({
    kind: 'mpw',
    core: () => window.MpwCore,
    watch: () => watchId,
    fast: () => !!waitG(),
    local: {
      create: (C, code, id, tk, body, seed) => C.createRoom(code, id, tk, body.player, seed, body.opt),
      tick: (C, r) => C.maybeTimeout(r, Date.now()),
      op: (C, r, op, id, body) => op === 'close' ? C.closeRoom(r, id) : op === 'force' ? C.forceAdvance(r, id)
        : op === 'report' ? C.report(r, id, body.rep || {}) : op === 'feed' ? C.feed(r, id, body)
        : op === 'leave' ? C.leave(r, id) : op === 'chat' ? C.chat(r, id, body) : { error: 'bad_op' },
    },
    onRoom: (room, prev) => { step(room); render(room, prev); chatRender(room); globeSync(room); },
    onNet: () => render(net.room, net.room, true),
    onBusy: on => { const sh = $('#mpwPanel .vs-sheet'); if (sh) sh.classList.toggle('vs-busy', on); },
    onError: msg => UI.showError($('#mpwPanel'), msg),
  });
  const meOf = room => room && room.players.find(p => p.id === net.myId);

  // ---------------------------------------------------------------- estilo
  const css = document.createElement('style');
  css.textContent = `
  #mpwHud{position:fixed;left:12px;bottom:12px;z-index:8500;display:flex;gap:8px;align-items:center;padding:7px 12px;border-radius:999px;
    background:rgba(12,13,24,.88);border:1px solid var(--line,#3a3550);color:var(--ink,#e9e3d3);font:600 12px/1.2 inherit;cursor:pointer;
    box-shadow:0 6px 20px rgba(0,0,0,.35);transition:transform .2s ease,border-color .2s ease}
  #mpwHud:hover{transform:translateY(-2px);border-color:var(--gold,#d9b56a)}
  #mpwHud[hidden]{display:none}
  #mpwHud .dot{width:8px;height:8px;border-radius:50%;background:#6fbf73;box-shadow:0 0 0 0 rgba(111,191,115,.6);animation:mpwPulse 2s infinite}
  #mpwHud.wait .dot{background:var(--gold,#d9b56a)} #mpwHud.out .dot{background:#8a8598;animation:none}
  #mpwHud.ping{animation:mpwPing .9s ease 2}
  @keyframes mpwPulse{0%{box-shadow:0 0 0 0 rgba(111,191,115,.55)}70%{box-shadow:0 0 0 8px rgba(111,191,115,0)}100%{box-shadow:0 0 0 0 rgba(111,191,115,0)}}
  @keyframes mpwPing{50%{transform:scale(1.08);border-color:var(--gold,#d9b56a)}}
  #mpwVeil{position:fixed;inset:0;z-index:8800;display:flex;align-items:center;justify-content:center;background:rgba(6,7,16,.66);
    -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);opacity:0;transition:opacity .35s ease}
  #mpwVeil.on{opacity:1} #mpwVeil[hidden]{display:none}
  #mpwVeil .card{width:min(420px,92vw);background:var(--panel,#14131f);border:1px solid var(--line,#3a3550);border-radius:14px;padding:18px 20px;
    box-shadow:0 20px 60px rgba(0,0,0,.5);transform:translateY(8px);transition:transform .35s ease}
  #mpwVeil.on .card{transform:none}
  #mpwVeil h3{margin:2px 0 4px;font-size:18px} #mpwVeil .sub{margin:0 0 12px;opacity:.75;font-size:13px}
  #mpwVeil .sub::after{content:'';display:inline-block;width:1.2em;text-align:left;animation:mpwDots 1.2s steps(4) infinite}
  @keyframes mpwDots{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}
  #mpwVeil ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:6px}
  #mpwVeil li{display:flex;justify-content:space-between;gap:10px;padding:6px 10px;border-radius:8px;background:var(--panel2,#1b1a29);font-size:13px}
  #mpwVeil li.ok{border-left:3px solid #6fbf73} #mpwVeil li.wt{border-left:3px solid var(--gold,#d9b56a)} #mpwVeil li.gone{opacity:.5}
  #mpwVeil li .st{opacity:.8} #mpwVeil .row{display:flex;gap:8px;flex-wrap:wrap}
  .mpw-seats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:10px 0}
  .mpw-seat{background:var(--panel2,#1b1a29);border:1px solid var(--line,#3a3550);border-radius:10px;padding:9px 11px;display:grid;gap:5px;transition:opacity .4s ease}
  .mpw-seat.h{border-color:rgba(217,181,106,.55)} .mpw-seat.me{border-color:var(--gold,#d9b56a);box-shadow:0 0 0 1px var(--gold,#d9b56a) inset}
  .mpw-seat.down{opacity:.42} .mpw-seat .n{font-weight:700;font-size:13px} .mpw-seat .c{font-size:12px;opacity:.75}
  .mpw-seat .hp{height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}
  .mpw-seat .hp i{display:block;height:100%;background:linear-gradient(90deg,#b8434e,#d9b56a);transition:width .7s cubic-bezier(.2,.8,.2,1)}
  .mpw-feed{max-height:260px;overflow:auto;background:rgba(0,0,0,.25);border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.5}
  .mpw-feed p{margin:0 0 4px} .mpw-feed .notice{color:#d9b56a} .mpw-feed .loss,.mpw-feed .dead{color:#e08a8f} .mpw-feed .night{opacity:.6;font-size:12px;margin-top:6px}
  .mpw-feed .voice{font-style:italic;opacity:.9}
  #mpwHud .mpw-hb{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#b8434e;color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center}
  #mpwHud .mpw-hb[hidden]{display:none}
  body:has(#mpwPanel.mpw-full:not(.hidden)) #mpwHud{display:none}
  .mpw-chat .ch-h{padding-right:66px!important}
  /* ---- tela cheia: planeta · sala · conversa */
  #mpwPanel.mpw-full{padding:0!important;background:#04050b!important;align-items:stretch!important;justify-content:stretch!important}
  #mpwPanel.mpw-full .vs-sheet{width:100vw!important;max-width:none!important;height:100vh!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;
    display:grid;grid-template-columns:minmax(300px,36%) minmax(0,1fr) minmax(280px,340px);grid-template-rows:auto auto minmax(0,1fr);grid-template-areas:"globe head chat" "globe err chat" "globe body chat";
    padding:0!important;overflow:hidden;background:radial-gradient(ellipse at 18% 50%,#141a33 0,#070811 55%,#04050b 100%)!important;box-shadow:none!important}
  #mpwPanel.mpw-full .vs-head{grid-area:head;padding:22px 26px 10px;margin:0;border-bottom:1px solid rgba(255,255,255,.06)}
  #mpwPanel.mpw-full .vs-err{grid-area:err;margin:0 26px}
  #mpwPanel.mpw-full .vs-content{grid-area:body;overflow:auto;padding:14px 26px 26px;min-height:0}
  #mpwPanel.mpw-full .vs-x{position:fixed;top:16px;right:18px;z-index:3}
  .mpw-globe{grid-area:globe;position:relative;overflow:hidden;border-right:1px solid rgba(255,255,255,.06);min-height:0}
  .mpw-globe canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .mpw-globe .gl-cap{position:absolute;left:26px;right:26px;bottom:24px;pointer-events:none}
  .mpw-globe .gl-k{font:700 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.32em;color:#d9b56a;opacity:.85}
  .mpw-globe .gl-n{font:600 30px/1.15 'Noto Serif KR','Noto Serif',Georgia,serif;color:#f1ead8;margin:8px 0 4px;text-shadow:0 2px 18px rgba(0,0,0,.6)}
  .mpw-globe .gl-s{font:500 12px/1.5 ui-monospace,Menlo,monospace;color:#a59fb8;letter-spacing:.06em}
  .mpw-globe .gl-top{position:absolute;left:26px;top:22px;font:700 10px/1.6 ui-monospace,Menlo,monospace;letter-spacing:.3em;color:#8d88a6;pointer-events:none}
  .mpw-globe .gl-top b{display:block;color:#e9e3d3;font-size:13px;letter-spacing:.2em}
  .mpw-chat{grid-area:chat;display:flex;flex-direction:column;min-height:0;border-left:1px solid rgba(255,255,255,.06);background:rgba(5,6,12,.55)}
  .mpw-chat .ch-h{padding:24px 18px 12px;font:700 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.32em;color:#d9b56a;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,.06)}
  .mpw-chat .ch-h span{color:#8d88a6;letter-spacing:.1em}
  .mpw-chat .ch-l{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:9px;min-height:0}
  .mpw-chat .ch-e{margin:auto;text-align:center;color:#7d7892;font-size:13px;line-height:1.6;max-width:220px}
  .mpw-chat .m{max-width:88%;align-self:flex-start;animation:mpwIn .25s ease}
  .mpw-chat .m.me{align-self:flex-end;text-align:right}
  .mpw-chat .m .who{font:700 11px/1.2 inherit;margin:0 4px 3px;display:flex;gap:6px;align-items:baseline}
  .mpw-chat .m.me .who{justify-content:flex-end}
  .mpw-chat .m .who time{font-weight:500;color:#6f6a85;font-size:10px}
  .mpw-chat .m .tx{display:inline-block;padding:7px 11px;border-radius:12px 12px 12px 3px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.07);color:#ece6d6;font-size:13.5px;line-height:1.45;word-break:break-word;text-align:left}
  .mpw-chat .m.me .tx{border-radius:12px 12px 3px 12px;background:rgba(217,181,106,.16);border-color:rgba(217,181,106,.32)}
  .mpw-chat .sys{align-self:center;font-size:11px;color:#8d88a6;letter-spacing:.04em}
  .mpw-chat form{display:flex;gap:8px;padding:12px 14px 16px;border-top:1px solid rgba(255,255,255,.06)}
  .mpw-chat input{flex:1;min-width:0;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#ece6d6;font:inherit;font-size:13.5px}
  .mpw-chat input:focus{outline:none;border-color:#d9b56a}
  .mpw-chat button{padding:0 14px;border-radius:10px;border:1px solid rgba(217,181,106,.5);background:rgba(217,181,106,.14);color:#f1dfb0;font:600 13px inherit;cursor:pointer}
  .mpw-chat button:disabled,.mpw-chat input:disabled{opacity:.45;cursor:not-allowed}
  .mpw-chat .ch-w{padding:0 16px 8px;font-size:11px;color:#e08a8f;min-height:14px}
  @keyframes mpwIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  @media (max-width:980px){
    #mpwPanel.mpw-full{overflow:auto!important}
    #mpwPanel.mpw-full .vs-sheet{height:auto!important;min-height:100vh!important;grid-template-columns:1fr;grid-template-rows:240px auto auto auto 380px;grid-template-areas:"globe" "head" "err" "body" "chat";overflow:visible}
    .mpw-globe .gl-top{display:none} .mpw-globe .gl-cap{bottom:14px;left:18px} .mpw-globe .gl-k{display:none}
    #mpwPanel.mpw-full .vs-content{overflow:visible!important;max-height:none!important;height:auto!important;flex:none!important;min-height:auto!important}
    #mpwPanel.mpw-full .vs-sheet{align-self:flex-start!important;flex:none!important}
    #mpwPanel.mpw-full .vs-head,#mpwPanel.mpw-full .vs-err{position:static!important}
    .mpw-globe{border-right:0;border-bottom:1px solid rgba(255,255,255,.06)} .mpw-globe .gl-n{font-size:22px} .mpw-chat{border-left:0;border-top:1px solid rgba(255,255,255,.06)}
  }
  @media (prefers-reduced-motion:reduce){.mpw-chat .m{animation:none}}
  @media (prefers-reduced-motion:reduce){#mpwHud .dot,#mpwVeil .sub::after{animation:none}#mpwVeil,#mpwVeil .card,.mpw-seat .hp i{transition:none}}`;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- nomes
  const CLS = { saber: 'Saber', lancer: 'Lancer', archer: 'Archer', rider: 'Rider', caster: 'Caster', assassin: 'Assassin', berserk: 'Berserker', berserker: 'Berserker', avenger: 'Avenger', ruler: 'Ruler', shielder: 'Shielder', alterego: 'Alter Ego', mooncancer: 'Moon Cancer', foreigner: 'Foreigner', pretender: 'Pretender', beast: 'Beast' };
  const clsName = c => CLS[c] || (c ? c[0].toUpperCase() + c.slice(1) : '?');
  const heroName = id => { const h = hasSim() && (Sim.HEROES || []).find(x => x.id === id); return h ? T(h.name) : (id || '?'); };
  const RES = { victor: 'com o Graal ✦', dead: 'morreu', lost: 'perdeu o Servo', survived: 'sobreviveu', withdrew: 'desistiu', refused: 'recusou a guerra', shared: 'dividiu o Graal', late: 'não chegou à guerra', left: 'saiu da sala' };
  function status(p, room) {
    const m = p.me || {};
    if (room.status === 'open') return 'na sala';
    if (p.state === 'life') return m.phase === 'war' ? 'chegou à guerra' : 'vivendo' + (m.age ? ' · ' + m.age + ' anos' : '');
    if (p.state === 'war') return 'na guerra' + (m.day ? ' · dia ' + m.day : '');
    if (p.state === 'out') return (p.out && (RES[p.out.res] || (p.out.dead ? 'morreu' : 'fora da guerra'))) || 'fora da guerra';
    return '';
  }
  function chosenCity() {
    const sel = $('#mpwCity'); if (sel && sel.value) return sel.value;
    if (sel && !sel.value) { const L = hasSim() && Sim.mp.cities ? Sim.mp.cities() : []; return L.length ? L[Math.floor(Math.random() * L.length)] : null; }
    try { const c = typeof store !== 'undefined' && typeof K_CITY !== 'undefined' ? store.get(K_CITY) : null; if (c) return c; } catch (e) {}
    const L = hasSim() && Sim.mp.cities ? Sim.mp.cities() : []; return L.length ? L[Math.floor(Math.random() * L.length)] : null;
  }
  function cityOpts() {
    const L = hasSim() && Sim.mp.cities ? Sim.mp.cities() : [];
    let cur = ''; try { cur = typeof store !== 'undefined' && typeof K_CITY !== 'undefined' ? store.get(K_CITY) || '' : ''; } catch (e) {}
    const items = L.map(c => ({ c, n: T(c) })).sort((a, b) => a.n.localeCompare(b.n));
    return '<option value="">Aleatória</option>' + items.map(x => `<option value="${esc(x.c)}"${x.c === cur ? ' selected' : ''}>${esc(x.n)}</option>`).join('');
  }
  const lifeLen = () => { try { return typeof len !== 'undefined' && [20, 40, 60].includes(+len) ? +len : 20; } catch (e) { return 20; } };

  // ---------------------------------------------------------------- ciclo da sala
  function step(room) {
    hud(room);
    if (!room) { veil(null); return; }
    const me = meOf(room);
    if (room.status === 'playing' && me && me.state === 'life' && !isBorn(room.code)) { birth(room, me); return; }
    if (!mine(room)) { veil(null); return; }
    if (me && me.state !== 'out' && !Sim.mp.enabled) Sim.mp.on({ host: room.hostId === net.myId, seat: me.seat, code: room.code }); // voltou depois de recarregar
    if (room.status === 'finished' && Sim.mp.enabled && !waitG()) Sim.mp.on(false);
    const w = waitG();
    if (!w) { veil(null); return; }
    if (me && me.state === 'out') { Sim.mp.drop(); veil(null); UI.showError($('#mpwPanel'), UI.errMsg('left_behind')); return; }
    const W = room.world;
    // o mundo já passou desta noite (o relatório dela chegou atrasado e o servidor aceitou): segue com o mundo mais novo (issue #1)
    if (W && W.at === w.at && (W.day === w.day || (w.at === 'night' && W.day > w.day)) && gateSent === gkey(w)) {
      if (W.at === 'roster') { const s = W.seats.find(x => x.owner === net.myId); if (s) Sim.mp.seat(s.id); }
      gateSent = '';
      Sim.mp.pass(W);
      veil(null);
      return;
    }
    if (gateSent !== gkey(w)) sendReport();
    veil(room, w);
  }
  async function sendReport() {
    const w = waitG(); if (!w) return; const k = gkey(w);
    if (sending === k || gateSent === k) return;
    sending = k;
    const rep = Sim.mp.report();
    let d = null;
    for (let i = 0; i < 25; i++) {
      d = await net.send('report', { rep });
      if (d.error === 'busy_local') { await sleep(250); continue; }
      if (d.ok || !['offline', 'busy', 'slow_down', 'gate_mismatch', 'server'].includes(d.error)) break;
      await sleep(Math.min(8000, 800 * (i + 1)));
    }
    sending = '';
    if (d && d.ok) { gateSent = k; net.poll(); }
    else if (d && d.error === 'left_behind') { Sim.mp.drop(); veil(null); toast(UI.errMsg('left_behind')); }
  }
  function birth(room, me) {
    setBorn(room.code); gateSent = ''; finalSent = ''; feedBuf = []; lastFeed = Date.now();
    const p = $('#mpwPanel'); if (p && p._close) p._close();
    try {
      const seed = (crypto.getRandomValues(new Uint32Array(1))[0]) & 0x7fffffff;
      window.mpwBirth({ len: room.len, city: room.city, warYear: room.warYear, seed }, { host: room.hostId === net.myId, seat: me.seat, code: room.code });
    } catch (e) { console.error(e); setBorn(null); toast('Não deu para nascer nesta sala: ' + e.message); }
  }
  // relatório final, registro periódico e aviso de saída
  setInterval(() => {
    const room = net.room; if (!room || !mine(room)) return;
    const me = meOf(room); if (!me || me.state === 'out' && finalSent === room.code) return;
    const S = Sim.S;
    if ((S.dead || (S.war && S.war.ended)) && !waitG()) {
      if (finalSent === room.code || me.state === 'out') return;
      finalSent = room.code;
      net.send('report', { rep: Sim.mp.report('final') }).then(d => {
        if (!d.ok && d.error !== 'left_behind') { finalSent = ''; return; }
        if (toldOut !== room.code) { toldOut = room.code; toast('Você saiu da guerra. Abra a Guerra Fiel para assistir aos outros Mestres.', true); }
      });
      return;
    }
    if (waitG() || Date.now() - lastFeed < 20000) return;
    lastFeed = Date.now();
    feedBuf = feedBuf.concat(Sim.mp.log()).slice(-80);
    const log = feedBuf; feedBuf = [];
    net.send('feed', { log, me: Sim.mp.me() }).then(d => { if (!d.ok) feedBuf = log.concat(feedBuf).slice(-80); });
  }, 1500);

  // ---------------------------------------------------------------- HUD e véu
  function hud(room) {
    let el = $('#mpwHud');
    if (!room || room.status === 'finished' && !mine(room)) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.id = 'mpwHud'; el.onclick = () => open(unread > 0); document.body.appendChild(el); }
    const me = meOf(room), up = room.seats.filter(s => s.alive).length;
    const txt = room.status === 'open' ? 'sala aberta · ' + room.players.length + '/7'
      : room.status === 'finished' ? 'guerra encerrada'
      : room.seats.length ? up + '/' + room.seats.length + ' pares de pé' : 'vidas em curso';
    el.hidden = false;
    el.className = waitG() ? 'wait' : me && me.state === 'out' ? 'out' : '';
    el.innerHTML = `<span class="dot"></span><span>Guerra Fiel · ${esc(room.code)} · ${esc(txt)}</span><span class="mpw-hb" title="Mensagens novas" ${unread ? '' : 'hidden'}>💬 ${unread}</span>`;
  }
  let veilSince = 0;
  function veil(room, w) {
    let el = $('#mpwVeil');
    if (!room || !w) { if (el && !el.hidden) { el.classList.remove('on'); setTimeout(() => { if (!waitG()) el.hidden = true; }, 350); } return; }
    if (!el) { el = document.createElement('div'); el.id = 'mpwVeil'; el.setAttribute('role', 'status'); el.hidden = true; document.body.appendChild(el); }
    if (el.hidden) { el.hidden = false; veilSince = Date.now(); requestAnimationFrame(() => el.classList.add('on')); }
    const g = room.gate, done = new Set(g ? g.done : []), host = room.hostId === net.myId;
    const items = room.players.map(p => {
      const ok = done.has(p.id) || (!g && p.state !== 'out'), gone = p.state === 'out';
      return `<li class="${gone ? 'gone' : ok ? 'ok' : 'wt'}"><span>${esc(p.name)}${p.id === net.myId ? ' (você)' : ''}</span><span class="st">${gone ? esc(status(p, room)) : ok ? '✔ pronto' : esc(status(p, room))}</span></li>`;
    }).join('');
    const late = g && Date.now() - (g.since || 0) > 30000;
    el.innerHTML = `<div class="card"><div class="eyebrow">Guerra Fiel · ${esc(room.code)}</div>
      <h3>${w.at === 'roster' ? 'A mesa da guerra está sendo montada' : 'Dia ' + w.day + ' · noite'}</h3>
      <p class="sub">${w.at === 'roster' ? 'Esperando todos os Mestres chegarem à guerra' : 'Esperando os outros Mestres chegarem à noite'}</p>
      <ul>${items}</ul><p class="vs-note" style="margin:-6px 0 12px;font-size:12px;opacity:.7">Ninguém fica para trás enquanto estiver jogando. Só sai da guerra quem ficar 5 minutos sem sinal.</p><div class="row"><button type="button" class="btn" data-a="open">Abrir sala</button>
      ${host ? `<button type="button" class="btn" data-a="force"${late ? '' : ' disabled title="Disponível depois de 30 s de espera"'}>Não esperar mais</button>` : ''}</div></div>`;
    el.querySelector('[data-a="open"]').onclick = open;
    const f = el.querySelector('[data-a="force"]'); if (f) f.onclick = () => send('force', {});
  }
  function toast(msg, act) {
    const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
    if (act) { d.style.cursor = 'pointer'; d.onclick = () => { d.remove(); open(); }; const h = $('#mpwHud'); if (h) { h.classList.remove('ping'); void h.offsetWidth; h.classList.add('ping'); } }
    document.body.appendChild(d); setTimeout(() => d.remove(), 9000);
  }

  // ---------------------------------------------------------------- painel
  function seatCard(s, room, reveal) {
    const own = s.owner === net.myId, owner = s.kind === 'h' ? room.players.find(p => p.id === s.owner) : null;
    const who = s.kind === 'h' ? (owner ? owner.name : s.name || 'Mestre') + (own ? ' (você)' : '') : (reveal ? s.mname || 'Mestre da IA' : 'Mestre da IA');
    const servo = reveal || own ? heroName(s.hero) + ' · ' + clsName(s.cls) : clsName(s.cls);
    const hp = reveal || own ? `<div class="hp" title="${Math.round(s.hp)}/100"><i style="width:${s.alive ? Math.max(0, Math.min(100, s.hp)) : 0}%"></i></div>` : '';
    return `<div class="mpw-seat${s.kind === 'h' ? ' h' : ''}${own ? ' me' : ''}${s.alive ? '' : ' down'}" data-sid="${s.id}">
      <div class="n">${esc(who)}</div><div class="c">${esc(servo)}${s.alive ? '' : ' · caído'}${s.alive && s.master === false ? ' · sem Mestre' : ''}</div>${hp}</div>`;
  }
  function render(room, prev, force) {
    const box = $('#mpwBody'), form = $('#mpwPanel .vs-form'); if (!box) return;
    if (form) form.hidden = !!room;
    if (!room) {
      if (lastSig !== 'none') { lastSig = 'none'; box.innerHTML = '<p class="vs-note">Cada Mestre vive a própria vida do começo, no mesmo inverno e na mesma cidade. Quando todos chegam à guerra, ela é uma só: os outros jogadores estão na mesa como pares de verdade, com o Servo e a força que cada um construiu. Quem morre pode assistir aos outros até o fim.</p>'; }
      return;
    }
    const sig = JSON.stringify(Object.assign({}, room, { chat: 0 })) + '|' + net.online + '|' + net.net + '|' + watchId;
    if (!force && sig === lastSig) return;
    lastSig = sig;
    const me = meOf(room), host = room.hostId === net.myId, out = !me || me.state === 'out', fin = room.status === 'finished';
    const reveal = out || fin;
    const phase = room.status === 'open' ? 'sala aberta' : fin ? 'encerrada' : room.gate ? (room.gate.at === 'roster' ? 'montando a mesa' : 'noite ' + room.gate.day) : room.world ? 'dia ' + (room.world.day + 1) : 'vidas em curso';
    let h = UI.roomMeta(room.code, phase, net.online, net.net);
    h += `<p class="vs-note">${room.city ? 'Cidade: <b>' + esc(T(room.city)) + '</b> · ' : ''}Inverno de ${esc(room.warYear)} · vida ${esc(room.len)}</p>`;
    h += `<div class="mpw-seats">${room.players.map(p => `<div class="mpw-seat${p.id === net.myId ? ' me' : ''}${p.state === 'out' ? ' down' : ''}"><div class="n">${esc(p.name)}${p.id === room.hostId ? ' · anfitrião' : ''}${p.id === net.myId ? ' (você)' : ''}</div><div class="c">${esc(status(p, room))}</div></div>`).join('')}</div>`;
    if (room.status === 'open') {
      h += host ? `<div class="choices"><button type="button" class="choice" id="mpwClose" ${room.players.length < 2 ? 'disabled' : ''}><span class="ct">Fechar sala e nascer</span><span class="cd">${room.players.length < 2 ? 'Precisa de pelo menos 2 Mestres' : 'Todos nascem agora, no mesmo inverno'}</span></button></div>`
        : '<p class="vs-note vs-wait">Aguardando o anfitrião fechar a sala</p>';
    }
    if (room.seats.length) h += `<h3 class="vs-h3">A mesa da guerra</h3><div class="mpw-seats">${room.seats.map(s => seatCard(s, room, reveal)).join('')}</div>`;
    if (fin) h += `<p class="vs-note"><b>${room.winner ? 'O Graal ficou com ' + esc((room.players.find(p => p.id === room.winner) || {}).name || '?') + '.' : 'Nenhum Mestre humano ficou com o Graal.'}</b></p>`;
    // espectador: só quem já saiu da guerra (ou com a sala encerrada) vê a vida dos outros
    const others = room.players.filter(p => p.id !== net.myId && p.state !== 'lobby');
    if (room.status !== 'open' && others.length) {
      if (reveal) {
        if (!watchId || !others.some(p => p.id === watchId)) watchId = (others.find(p => p.state !== 'out') || others[0]).id;
        const fd = room.watch && room.watch.id === watchId ? room.watch.feed : null;
        h += `<h3 class="vs-h3">Assistir</h3><div class="vs-field"><label for="mpwWatch">Mestre</label><select id="mpwWatch">${others.map(p => `<option value="${esc(p.id)}"${p.id === watchId ? ' selected' : ''}>${esc(p.name)} — ${esc(status(p, room))}</option>`).join('')}</select></div>
          <div class="mpw-feed" id="mpwFeed">${fd ? (fd.length ? fd.map(e => `<p class="${esc(e.k)}">${esc(T(e.t))}</p>`).join('') : '<p>Nada registrado ainda.</p>') : '<p>Carregando…</p>'}</div>`;
      } else h += '<p class="vs-note">Quando você sair da guerra, poderá assistir à vida dos outros Mestres até o fim.</p>';
    }
    const tools = [];
    if (host && room.gate && room.status === 'playing') tools.push('<button type="button" class="vs-copy" id="mpwForce" title="Fecha a barreira sem quem ainda não respondeu">Não esperar mais</button>');
    tools.push(`<button type="button" class="vs-copy vs-leave" id="mpwLeave">${fin ? 'Nova sala' : 'Sair da sala'}</button>`);
    h += `<div class="vs-acts"><div style="margin-top:10px">${tools.join('')}</div></div>` + UI.logHtml(room.log, 30);
    const keepScroll = $('#mpwFeed') ? $('#mpwFeed').scrollTop : null, atEnd = $('#mpwFeed') ? $('#mpwFeed').scrollHeight - $('#mpwFeed').scrollTop - $('#mpwFeed').clientHeight < 30 : true;
    box.innerHTML = h;
    UI.wireCopy(box);
    const fe = $('#mpwFeed'); if (fe) fe.scrollTop = atEnd || keepScroll == null ? fe.scrollHeight : keepScroll;
    const lg = box.querySelector('.vs-log'); if (lg) lg.scrollTop = lg.scrollHeight;
    const ws = $('#mpwWatch'); if (ws) ws.onchange = () => { watchId = ws.value; lastSig = ''; net.poll(); render(net.room, net.room, true); };
    const c = $('#mpwClose'); if (c) c.onclick = () => send('close', {});
    const f = $('#mpwForce'); if (f) f.onclick = () => send('force', {});
    $('#mpwLeave').onclick = () => {
      if (!fin && !confirm(mine(room) && !out ? 'Sair da sala? Sua vida continua, mas sozinha, fora da guerra compartilhada.' : 'Sair desta sala?')) return;
      leaveRoom(!fin);
    };
    // animação: pares que caíram desde o último quadro
    if (prev && prev.code === room.code && prev.seats) box.querySelectorAll('.mpw-seat[data-sid]').forEach(el => {
      const a = prev.seats.find(s => s.id === +el.dataset.sid), b = room.seats.find(s => s.id === +el.dataset.sid);
      if (a && b && a.alive && !b.alive) el.classList.add('vs-fall');
    });
    UI.animate(box, prev, Object.assign({}, room, { players: [] }), {
      stage: r => r.status + '|' + (r.world ? r.world.k : 0),
      title: r => r.status === 'finished' ? { title: 'Fim da guerra', sub: r.winner ? 'O Graal tem dono.' : '' } : r.world ? { title: r.world.at === 'roster' ? 'A guerra começou' : 'Dia ' + (r.world.day + 1) } : room.status === 'playing' ? { title: 'Todos nascem' } : null,
    });
  }
  async function leaveRoom(tell) {
    const room = net.room;
    if (room && tell) await net.send('leave', {});
    if (room && mine(room) && hasSim()) { if (waitG()) Sim.mp.drop(); else Sim.mp.on(false); }
    setBorn(null); watchId = ''; gateSent = ''; finalSent = '';
    net.leave(); veil(null); hud(null);
  }
  async function send(op, body) {
    const d = await net.send(op, body);
    if (d.error === 'busy_local') return d;
    UI.showError($('#mpwPanel'), d.ok ? '' : UI.errMsg(d.error));
    return d;
  }
  function open(toChat) {
    const el = UI.dialog('mpwPanel', 'Vida completa · guerra compartilhada', 'Guerra <em>Fiel</em>',
      'Cada Mestre vive a própria vida; a guerra é uma só, com os outros jogadores na mesa.', () => { if (!net.room) net.stop(); });
    const content = el.querySelector('.vs-content');
    if (!content.dataset.ready) {
      content.dataset.ready = '1';
      content.innerHTML = `<div class="vs-form">
        <div class="vs-field"><label for="mpwName">Seu nome de Mestre</label><input id="mpwName" value="${esc(UI.savedName())}" placeholder="Mestre" maxlength="24" autocomplete="off"></div>
        <div class="vs-field"><label for="mpwCity">Cidade da guerra (vale para a sala inteira)</label><select id="mpwCity">${cityOpts()}</select></div>
        <p class="vs-note">Quem cria a sala escolhe a cidade. Todos nascem nela, porque a guerra acontece num lugar só. O Servo não se escolhe: ele responde ao chamado no fim da sua vida, como numa partida normal.</p>
        <button type="button" class="btn primary" id="mpwCreate">Criar sala</button>
        <div class="vs-or">ou entre com o código do anfitrião</div>
        <div class="vs-join"><input id="mpwCode" placeholder="CÓDIGO" maxlength="6" autocomplete="off" autocapitalize="characters">
          <button type="button" class="btn" id="mpwJoin">Entrar</button></div>
      </div><div class="vs-room" id="mpwBody"></div>`;
      const name = () => ({ name: $('#mpwName').value.trim() || 'Mestre' });
      $('#mpwCreate').onclick = () => { setBorn(null); send('create', { player: name(), opt: { len: lifeLen(), city: chosenCity() } }); };
      $('#mpwJoin').onclick = () => { setBorn(null); send('join', { code: $('#mpwCode').value.trim().toUpperCase(), player: name() }); };
      $('#mpwCode').onkeydown = e => { if (e.key === 'Enter') $('#mpwJoin').click(); };
      // os nomes das cidades são traduzidos na tela depois de inseridos: reordena pelo texto visível
      setTimeout(() => { const sel = $('#mpwCity'); if (!sel) return; const v = sel.value, o = [...sel.options].slice(1).sort((x, y) => x.textContent.localeCompare(y.textContent)); o.forEach(x => sel.appendChild(x)); sel.value = v; }, 400);
    }
    full(el);
    net.start();
    render(net.room, null, true); chatRender(net.room, true); globeSync(net.room);
    if (toChat === true) setTimeout(() => { const i = $('#mpwSay'); if (i && !i.disabled) i.focus(); }, 60);
  }
  // ---------------------------------------------------------------- tela cheia: planeta e conversa
  let unread = 0, seenChat = 0, glRaf = 0, glEl = null;
  const panelOpen = () => { const p = $('#mpwPanel'); return !!(p && !p.classList.contains('hidden')); };
  function full(el) {
    el.classList.add('mpw-full');
    const sh = el.querySelector('.vs-sheet');
    if (!sh.querySelector('.mpw-globe')) {
      const g = document.createElement('aside'); g.className = 'mpw-globe'; g.setAttribute('aria-hidden', 'true');
      g.innerHTML = '<canvas></canvas><div class="gl-top">MAPA DA GUERRA<b>GUERRA FIEL</b></div><div class="gl-cap"><div class="gl-k">' + esc('CIDADE DA GUERRA') + '</div><div class="gl-n" id="mpwGlN">—</div><div class="gl-s" id="mpwGlS"></div></div>';
      sh.insertBefore(g, sh.firstChild);
      const c = document.createElement('aside'); c.className = 'mpw-chat';
      c.innerHTML = '<div class="ch-h">CONVERSA <span id="mpwChN"></span></div><div class="ch-l" id="mpwChat" aria-live="polite"></div><div class="ch-w" id="mpwChW"></div><form id="mpwSayF" autocomplete="off"><input id="mpwSay" maxlength="200" placeholder="Fale com os outros Mestres…" aria-label="Mensagem"><button type="submit">Enviar</button></form>';
      sh.appendChild(c);
      c.querySelector('form').onsubmit = e => { e.preventDefault(); say(); };
      const sel = $('#mpwCity'); if (sel) sel.addEventListener('change', () => globeSync(net.room));
    }
    glStart();
  }
  let sayBusy = false;
  async function say() {
    const i = $('#mpwSay'), w = $('#mpwChW'); if (!i || sayBusy || !net.room) return;
    const t = i.value.trim(); if (!t) return;
    sayBusy = true; const d = await net.send('chat', { text: t }); sayBusy = false;
    if (d && d.ok) { i.value = ''; if (w) w.textContent = ''; }
    else if (w) w.textContent = d && d.error === 'slow_down' ? 'Devagar: uma mensagem por segundo.' : d && d.error === 'busy_local' ? '' : UI.errMsg(d && d.error);
    i.focus();
  }
  const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 360; };
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  let chatSig = '';
  function chatRender(room, force) {
    const L = room && room.chat || [], last = L.length ? L[L.length - 1].i : 0;
    // contador do botão de baixo: mensagens dos outros desde a última vez que a conversa esteve aberta
    if (panelOpen()) { seenChat = last; unread = 0; }
    else { const nw = L.filter(m => m.i > seenChat && m.by !== net.myId); if (nw.length > unread && nw.length) toastChat(nw[nw.length - 1]); unread = nw.length; }
    if (room) hud(room);
    const box = $('#mpwChat'); if (!box) return;
    const sig = (room ? room.code : '') + ':' + last + ':' + (room ? room.players.length : 0);
    if (!force && sig === chatSig) return; chatSig = sig;
    const inp = $('#mpwSay'), btn = $('#mpwSayF button'), n = $('#mpwChN');
    if (inp) inp.disabled = !room; if (btn) btn.disabled = !room;
    if (n) n.textContent = room ? room.players.length + '/7 · ' + room.code : '';
    if (!room) { box.innerHTML = '<div class="ch-e">Crie uma sala ou entre com um código para conversar com os outros Mestres.</div>'; return; }
    if (!L.length) { box.innerHTML = '<div class="ch-e">Ninguém falou ainda. Diga de onde você vem.</div>'; return; }
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    box.innerHTML = L.map(m => { const me = m.by === net.myId;
      return '<div class="m' + (me ? ' me' : '') + '"><div class="who" style="color:hsl(' + hue(m.by) + ',62%,72%)">' + (me ? '' : esc(m.n)) + '<time>' + hhmm(m.at) + '</time>' + (me ? esc(m.n) : '') + '</div><div class="tx">' + esc(m.t) + '</div></div>'; }).join('');
    if (atEnd || force) box.scrollTop = box.scrollHeight;
  }
  function toastChat(m) { if (!m || toastChat.last === m.i) return; toastChat.last = m.i; toast('💬 ' + m.n + ': ' + (m.t.length > 60 ? m.t.slice(0, 59) + '…' : m.t), true); }
  // ---- planeta: projeção ortográfica do litoral grosso do jogo, gira até a cidade da sala
  const G = { lon: 0, lat: 18, tl: null, tt: null, city: null, seats: [], t0: performance.now() };
  function globeSync(room) {
    const name = room ? room.city : ($('#mpwCity') && $('#mpwCity').value) || null;
    const geo = name && window.__v2 && window.__v2.geo ? window.__v2.geo(name) : null;
    G.city = geo ? { n: name, lat: geo.lat, lon: geo.lon } : null;
    if (geo) { G.tl = geo.lon; G.tt = Math.max(-40, Math.min(40, geo.lat * .75)); } else { G.tl = null; G.tt = 18; }
    G.seats = room && room.seats && room.seats.length ? room.seats.map(s => ({ cls: s.cls, alive: s.alive, me: s.owner === net.myId, h: s.kind === 'h' }))
      : room ? room.players.map(p => ({ cls: '', alive: p.state !== 'out', me: p.id === net.myId, h: true })) : [];
    const n = $('#mpwGlN'), sub = $('#mpwGlS');
    if (n) n.textContent = name ? T(name) : (room ? '—' : 'Aleatória');
    if (sub) sub.textContent = geo ? Math.abs(geo.lat).toFixed(2) + '°' + (geo.lat >= 0 ? 'N' : 'S') + '  ' + Math.abs(geo.lon).toFixed(2) + '°' + (geo.lon >= 0 ? 'E' : 'W') + (room && room.warYear ? '  ·  ' + room.warYear : '') : (room ? '' : 'A cidade é sorteada ao criar a sala');
  }
  const CC = { saber: '#7fa8ff', archer: '#ff6a6a', lancer: '#5fd0b0', rider: '#e8c25a', caster: '#b48cff', assassin: '#9aa0b4', berserker: '#ff4f7a', berserk: '#ff4f7a' };
  let LAND = null, STARS = null;
  function glStart() { if (glRaf) return; glEl = $('#mpwPanel .mpw-globe canvas'); if (!glEl) return; glRaf = requestAnimationFrame(glDraw); }
  let lastDraw = 0;
  function glDraw(now) {
    glRaf = 0; if (!panelOpen() || !glEl || !glEl.isConnected) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now - lastDraw < 33) { glRaf = requestAnimationFrame(glDraw); return; } lastDraw = now;
    const cv = glEl, dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) { glRaf = requestAnimationFrame(glDraw); return; }
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    if (!LAND) LAND = window.__v2 && window.__v2.land ? window.__v2.land() : [];
    if (!STARS) { STARS = []; let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 160; i++) STARS.push([rnd(), rnd(), rnd() * 1.2 + .2, rnd()]); }
    const t = (now - G.t0) / 1000;
    // rotação: gira devagar sem cidade; com cidade, vai até ela e balança de leve
    if (G.tl == null) { if (!reduce) G.lon = (G.lon + .12) % 360; }
    else { let d = ((G.tl + (reduce ? 0 : Math.sin(t * .25) * 6)) - G.lon + 540) % 360 - 180; G.lon += reduce ? d : d * .06; }
    G.lat += ((G.tt == null ? 18 : G.tt) - G.lat) * (reduce ? 1 : .06);
    STARS.forEach(s => { x.globalAlpha = .25 + .5 * (reduce ? .5 : (Math.sin(t * 1.3 + s[3] * 9) * .5 + .5)); x.fillStyle = '#cfd6ff'; x.fillRect(s[0] * W, s[1] * H, s[2], s[2]); }); x.globalAlpha = 1;
    const narrow = W < 500 && H < 300, R = Math.min(W * .40, H * (narrow ? .42 : .34)), cx = W / 2, cy = narrow ? H / 2 : H * .44;
    const rad = Math.PI / 180, l0 = G.lon * rad, p0 = G.lat * rad, sp0 = Math.sin(p0), cp0 = Math.cos(p0);
    const proj = (lo, la) => { const l = lo * rad - l0, p = la * rad, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
      return [cx + R * cp * Math.sin(l), cy - R * (cp0 * sp - sp0 * cp * cl), sp0 * sp + cp0 * cp * cl]; };
    // atmosfera e esfera
    let g = x.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.35); g.addColorStop(0, 'rgba(90,120,255,.28)'); g.addColorStop(1, 'rgba(90,120,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.35, 0, 7); x.fill();
    g = x.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R); g.addColorStop(0, '#1d2a55'); g.addColorStop(.7, '#0b1230'); g.addColorStop(1, '#060918');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    // grade
    x.lineWidth = .6; x.strokeStyle = 'rgba(140,160,255,.13)';
    const line = pts => { x.beginPath(); let on = false; for (const [lo, la] of pts) { const [a, b, z] = proj(lo, la); if (z > 0) { on ? x.lineTo(a, b) : x.moveTo(a, b); on = true; } else on = false; } x.stroke(); };
    for (let la = -60; la <= 60; la += 30) { const P = []; for (let lo = -180; lo <= 180; lo += 5) P.push([lo, la]); line(P); }
    for (let lo = -180; lo < 180; lo += 30) { const P = []; for (let la = -85; la <= 85; la += 5) P.push([lo, la]); line(P); }
    // litoral
    x.lineWidth = 1.1; x.strokeStyle = 'rgba(217,181,106,.62)'; x.shadowColor = 'rgba(217,181,106,.35)'; x.shadowBlur = 4;
    for (const r of LAND) { x.beginPath(); let on = false; for (let i = 0; i + 1 < r.length; i += 2) { const [a, b, z] = proj(r[i], r[i + 1]); if (z > 0) { on ? x.lineTo(a, b) : x.moveTo(a, b); on = true; } else on = false; } x.stroke(); }
    x.shadowBlur = 0;
    // brilho da borda
    g = x.createRadialGradient(cx, cy, R * .75, cx, cy, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,150,255,.22)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    // cidade
    if (G.city) { const [a, b, z] = proj(G.city.lon, G.city.lat);
      if (z > 0) { const pu = reduce ? .5 : (t * .8) % 1;
        x.strokeStyle = 'rgba(255,90,100,' + (1 - pu) + ')'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, 4 + pu * 22, 0, 7); x.stroke();
        x.fillStyle = '#ff5a64'; x.shadowColor = '#ff5a64'; x.shadowBlur = 14; x.beginPath(); x.arc(a, b, 4.2, 0, 7); x.fill(); x.shadowBlur = 0;
        x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 26, b - 26); x.lineTo(a + 70, b - 26); x.stroke();
        x.fillStyle = '#f6efe0'; x.font = '600 12px ' + getComputedStyle(document.body).fontFamily; x.fillText(($('#mpwGlN') && $('#mpwGlN').textContent) || T(G.city.n), a + 30, b - 31); } }
    // órbita: um satélite por par da guerra (apagado quando cai)
    if (G.seats.length) { const rx = R * 1.32, ry = R * .34, tilt = -.32;
      x.save(); x.translate(cx, cy); x.rotate(tilt);
      x.strokeStyle = 'rgba(217,181,106,.22)'; x.lineWidth = 1; x.setLineDash([3, 5]); x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.stroke(); x.setLineDash([]);
      G.seats.forEach((s, i) => { const a = (reduce ? 0 : t * .18) + i / G.seats.length * Math.PI * 2, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
        if (Math.sin(a) < 0 && Math.hypot(px, py) < R) return; // atrás do planeta
        const col = s.alive ? (CC[s.cls] || (s.h ? '#d9b56a' : '#9aa0b4')) : '#4a4658';
        x.fillStyle = col; x.shadowColor = col; x.shadowBlur = s.alive ? 10 : 0; x.beginPath(); x.arc(px, py, s.me ? 5.5 : 3.6, 0, 7); x.fill(); x.shadowBlur = 0;
        if (s.me) { x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, 8.5, 0, 7); x.stroke(); } });
      x.restore(); }
    glRaf = requestAnimationFrame(glDraw);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && panelOpen()) glStart(); });

  // uma vida normal começou: sai da sala (chamado por segBirth)
  function abandon() { if (net.room) leaveRoom(net.room.status !== 'finished'); }
  // gancho do motor: chegou a uma barreira
  function gate() { setTimeout(() => { const room = net.room; if (room) { veil(room, waitG()); sendReport(); hud(room); } }, 0); }

  window.MpwUI = { open, gate, abandon };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'mpw', title: 'Guerra Fiel', sub: 'Vida completa · até 7 Mestres', open }]);
  try { if (sessionStorage.getItem('cupnight.mpw.session')) net.start(); } catch (e) {} // volta à sala depois de recarregar
})();
