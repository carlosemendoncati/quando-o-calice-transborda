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
        : op === 'leave' ? C.leave(r, id) : { error: 'bad_op' },
    },
    onRoom: (room, prev) => { step(room); render(room, prev); },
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
    if (W && W.at === w.at && W.day === w.day && gateSent === gkey(w)) {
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
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.id = 'mpwHud'; el.onclick = open; document.body.appendChild(el); }
    const me = meOf(room), up = room.seats.filter(s => s.alive).length;
    const txt = room.status === 'open' ? 'sala aberta · ' + room.players.length + '/7'
      : room.status === 'finished' ? 'guerra encerrada'
      : room.seats.length ? up + '/' + room.seats.length + ' pares de pé' : 'vidas em curso';
    el.hidden = false;
    el.className = waitG() ? 'wait' : me && me.state === 'out' ? 'out' : '';
    el.innerHTML = `<span class="dot"></span><span>Guerra Fiel · ${esc(room.code)} · ${esc(txt)}</span>`;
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
    const sig = JSON.stringify(room) + '|' + net.online + '|' + net.net + '|' + watchId;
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
  function open() {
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
    net.start();
    render(net.room, null, true);
  }
  // uma vida normal começou: sai da sala (chamado por segBirth)
  function abandon() { if (net.room) leaveRoom(net.room.status !== 'finished'); }
  // gancho do motor: chegou a uma barreira
  function gate() { setTimeout(() => { const room = net.room; if (room) { veil(room, waitG()); sendReport(); hud(room); } }, 0); }

  window.MpwUI = { open, gate, abandon };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'mpw', title: 'Guerra Fiel', sub: 'Vida completa · até 7 Mestres', open }]);
  try { if (sessionStorage.getItem('cupnight.mpw.session')) net.start(); } catch (e) {} // volta à sala depois de recarregar
})();
