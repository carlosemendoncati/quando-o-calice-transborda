// Guerra Fiel (até 7 humanos) — núcleo da sala, compartilhado entre worker, navegador e testes.
// Cada jogador vive a própria vida no motor do jogo (Sim). A sala só sincroniza a guerra:
//   roster — antes do 1º dia: humanos + pares da IA gerados pelo anfitrião viram a mesma mesa;
//   night  — no começo de cada noite: soma o que cada um fez aos outros pares e devolve um mundo único;
//   final  — quem morre ou termina a guerra sai da barreira e passa a assistir.
(function (root) {
  'use strict';
  const MAX = 7, SEATS = 7, FEED = 60, CHAT = 80, WAIT_MS = 60e3, STALE_MS = 5 * 60e3, FIN_DAY = 14;
  // ninguém é deixado para trás enquanto joga: só cai da barreira quem passou STALE_MS sem dar sinal (aba fechada, sem rede)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function cleanMe(m) {
    m = m && typeof m === 'object' ? m : {};
    return {
      hero: str(m.hero, 40), cls: str(m.cls, 20), mname: str(m.mname, 24), sex: m.sex === 'f' ? 'f' : 'm',
      phase: str(m.phase, 8), age: clamp(num(m.age, 0) | 0, 0, 200), city: str(m.city, 40),
      pw: clamp(num(m.pw, 50), 0, 100), tac: str(m.tac, 12), pow: clamp(num(m.pow, 0), 0, 2000),
      hp: clamp(Math.round(num(m.hp, 0)), 0, 100), alive: !!m.alive, mdead: !!m.mdead, ended: !!m.ended,
      won: !!m.won, res: str(m.res, 12), seals: clamp(num(m.seals, 0) | 0, 0, 9), day: clamp(num(m.day, 0) | 0, 0, 99), why: str(m.why, 80),
    };
  }
  function cleanDeltas(a) {
    return (Array.isArray(a) ? a : []).slice(0, 40).map(d => ({
      seat: num(d && d.seat, 0) | 0, dhp: clamp(Math.round(num(d && d.dhp, 0)), -200, 200),
      died: d && d.died ? 1 : 0, mdied: d && d.mdied ? 1 : 0, by: num(d && d.by, 0) | 0, why: str(d && d.why, 60),
    })).filter(d => d.seat > 0);
  }
  function cleanLog(a) { return (Array.isArray(a) ? a : []).slice(-80).map(e => ({ t: str(e && e.t, 400), k: str(e && e.k, 12) })).filter(e => e.t); }

  function mkPlayer(id, token, p) {
    return { id, token, name: str(p && p.name, 24).trim() || 'Mestre', seat: 0, state: 'lobby', joined: Date.now(), seen: Date.now(), me: null, feed: [], out: null };
  }
  function createRoom(code, hostId, token, p, seed, opt) {
    opt = opt || {};
    const s = seed >>> 0 || 1, r = rng(s);
    return {
      mode: 'mpw', code, status: 'open', hostId, seed: s,
      city: str(opt.city, 40) || null, warYear: clamp(num(opt.warYear, 0) | 0, 0, 2100) || (1998 + Math.floor(r() * 27)),
      len: [20, 40, 60].includes(opt.len) ? opt.len : 20,
      players: [mkPlayer(hostId, token, p)], seats: [], gate: null, world: null, pend: [], wk: 0, chat: [], ck: 0,
      log: ['Sala criada. Cada Mestre vive a própria vida; a guerra é uma só.'], created: Date.now(), ver: 1,
    };
  }
  function joinRoom(room, id, token, p) {
    if (room.status !== 'open') return { error: 'room_closed' };
    if (room.players.length >= MAX) return { error: 'room_full' };
    if (room.players.some(x => x.id === id)) return { error: 'already_in' };
    const pl = mkPlayer(id, token, p); room.players.push(pl);
    room.log.push(pl.name + ' entrou na sala (' + room.players.length + '/' + MAX + ').');
    room.ver++; return { ok: true };
  }
  // anfitrião fecha a sala: todos nascem no mesmo inverno de guerra e na mesma cidade
  function closeRoom(room, id) {
    if (id !== room.hostId) return { error: 'not_host' };
    if (room.status !== 'open') return { error: 'not_open' };
    if (room.players.length < 2) return { error: 'need_2_players' };
    room.status = 'playing'; room.started = Date.now();
    room.players.forEach((p, i) => { p.seat = i + 1; p.state = 'life'; p.seen = Date.now(); });
    room.gate = { at: 'roster', day: 0, since: Date.now(), reports: {} };
    room.log.push('A sala fechou com ' + room.players.length + ' Mestres. Cada um nasce agora; a guerra começa quando todos chegarem a ela.');
    room.ver++; return { ok: true };
  }
  // quem já mandou o relatório de uma noite mais à frente (waitAt) não é esperado nas noites de trás (issue #1)
  const required = room => room.players.filter(p => (p.state === 'life' || p.state === 'war') && !(room.gate && room.gate.at === 'night' && p.waitAt > room.gate.day));
  function seatOf(room, pid) { const p = room.players.find(x => x.id === pid); return p ? room.seats.find(s => s.owner === pid) || null : null; }
  function pushFeed(p, lines) { if (!lines.length) return; p.feed = p.feed.concat(lines).slice(-FEED); }
  function syncHuman(room, p) { // assento humano segue o que o próprio jogador informa
    const s = seatOf(room, p.id), m = p.me; if (!s || !m) return;
    if (m.hero) { s.hero = m.hero; s.cls = m.cls; }
    s.hp = m.hp; s.alive = m.alive && !m.mdead && s.alive !== false; s.master = !m.mdead && s.master !== false; s.seals = m.seals; s.pw = m.pw; s.tac = m.tac; s.pow = m.pow;
    if (!s.alive && !s.why) { s.why = m.why || ''; }
  }

  function report(room, id, b) {
    const p = room.players.find(x => x.id === id); if (!p) return { error: 'not_in_room' };
    if (room.status === 'open') return { error: 'not_started' };
    const at = String(b && b.at || ''), day = num(b && b.day, -1) | 0;
    if (!['roster', 'night', 'final'].includes(at) || day < 0) return { error: 'bad_report' };
    p.seen = Date.now();
    if (b.me) p.me = cleanMe(b.me);
    pushFeed(p, cleanLog(b.log));
    const deltas = cleanDeltas(b.deltas);
    if (at === 'final') {
      if (p.state === 'out') { room.ver++; return { ok: true }; }
      p.state = 'out'; p.out = { day: p.me ? p.me.day : day, res: p.me ? p.me.res : '', won: !!(p.me && p.me.won), dead: !!(p.me && p.me.mdead), why: p.me ? p.me.why : '' };
      if (room.seats.length) { syncHuman(room, p); room.pend = room.pend.concat(deltas.map(d => Object.assign(d, { from: p.seat }))); }
      room.log.push(p.name + (p.out.won ? ' terminou a guerra com o Graal nas mãos.' : p.out.dead ? ' morreu.' : ' saiu da guerra.') );
      advance(room); room.ver++; return { ok: true };
    }
    if (p.state === 'out') return { error: 'left_behind' };
    // relatório atrasado de uma barreira que já fechou (forçada sem ele, ou ele dormiu): entra na próxima.
    // Vale para QUALQUER noite que já fechou, não só a última (issue #1: Kadu preso no dia 7 com o mundo no dia 12)
    if (at === 'roster' && room.world && !(room.gate && room.gate.at === 'roster')) return { error: 'left_behind' };
    if (at === 'night' && room.world && room.world.at === 'night' && day <= room.world.day && !(room.gate && room.gate.at === 'night' && room.gate.day === day)) {
      p.state = 'war'; syncHuman(room, p); room.pend = room.pend.concat(deltas.map(d => Object.assign(d, { from: p.seat })));
      room.ver++; return { ok: true, late: true };
    }
    if (at === 'night' && room.gate && room.gate.at === 'night') {
      const g0 = room.gate;
      // adiantado: o que fez conta para a noite aberta; espera na própria noite sem prender ninguém
      if (day > g0.day) {
        if (p.waitAt === day) { room.ver++; return { ok: true }; }
        p.state = 'war'; syncHuman(room, p);
        if (!g0.reports[id]) g0.reports[id] = { deltas, npc: null, fin: false };
        else room.pend = room.pend.concat(deltas.map(d => Object.assign(d, { from: p.seat })));
        p.waitAt = day; p.waitRep = { deltas: [], npc: null, fin: !!b.fin };
        advance(room); room.ver++; return { ok: true };
      }
      // a noite aberta foi aberta por quem estava adiantado: volta para a noite deste, os adiantados seguem esperando
      if (day < g0.day) {
        for (const q of room.players) if (g0.reports[q.id] && !(q.waitAt > g0.day)) { q.waitAt = g0.day; q.waitRep = { deltas: [], npc: null, fin: !!g0.reports[q.id].fin }; g0.reports[q.id] = Object.assign({}, g0.reports[q.id], { fin: false }); }
        room.gate = { at, day, since: Date.now(), reports: g0.reports };
      }
    }
    if (!room.gate) room.gate = { at, day, since: Date.now(), reports: {} };
    const g = room.gate;
    if (g.at !== at || g.day !== day) return { error: 'gate_mismatch' };
    if (at === 'night' && p.state === 'life') p.state = 'war';
    if (at === 'roster') p.state = 'war';
    g.reports[id] = { deltas, npc: at === 'roster' && Array.isArray(b.npc) ? b.npc.slice(0, 9).filter(x => x && typeof x === 'object' && JSON.stringify(x).length < 12000) : null, fin: !!b.fin };
    if (at === 'night') syncHuman(room, p);
    advance(room); room.ver++; return { ok: true };
  }

  // fecha a barreira se todos os que devem informar já informaram
  function advance(room, force) {
    const g = room.gate;
    if (g) {
      const need = required(room), miss = need.filter(p => !g.reports[p.id]);
      if (miss.length && !force) return false;
      if (miss.length && g.at === 'roster') miss.forEach(p => { p.state = 'out'; p.out = { day: 0, res: 'late', why: 'a guerra começou sem ele' }; room.log.push(p.name + ' não chegou à guerra a tempo.'); });
      if (g.at === 'roster') resolveRoster(room); else resolveNight(room);
      room.gate = null;
      for (const p of room.players) if (p.waitAt != null && p.waitAt <= g.day) { delete p.waitAt; delete p.waitRep; }
      // abre a noite seguinte de quem já está esperando à frente (com o relatório dele dentro)
      const ws = room.players.filter(p => p.waitAt != null && p.state === 'war');
      if (room.status === 'playing' && ws.length) {
        const d = Math.min(...ws.map(p => p.waitAt));
        room.gate = { at: 'night', day: d, since: Date.now(), reports: {} };
        for (const p of ws) if (p.waitAt === d) room.gate.reports[p.id] = p.waitRep || { deltas: [], npc: null, fin: false };
        return advance(room);
      }
    }
    if (room.status === 'playing' && !room.players.some(p => p.state !== 'out')) finish(room);
    return true;
  }
  function resolveRoster(room) {
    const g = room.gate, humans = room.players.filter(p => g.reports[p.id]);
    room.seats = humans.map((p, i) => {
      p.seat = i + 1; const m = p.me || cleanMe({});
      return { id: i + 1, kind: 'h', owner: p.id, name: p.name, hero: m.hero, cls: m.cls, mname: m.mname || p.name, sex: m.sex, pw: m.pw, tac: m.tac, pow: m.pow, hp: m.hp || 100, alive: true, master: true, seals: m.seals };
    });
    const host = g.reports[room.hostId], src = host && host.npc && host.npc.length ? host.npc : (Object.values(g.reports).find(r => r.npc && r.npc.length) || {}).npc || [];
    const used = new Set(room.seats.map(s => s.hero)), clsUsed = new Set(room.seats.map(s => s.cls));
    const pool = [];
    for (const x of src) if (x.hero && !used.has(x.hero) && !pool.some(y => y.hero === x.hero)) pool.push(x);
    pool.sort((a, b) => (clsUsed.has(a.cls) ? 1 : 0) - (clsUsed.has(b.cls) ? 1 : 0)); // classes que nenhum humano tem vêm primeiro
    pool.slice(0, Math.max(0, SEATS - room.seats.length)).forEach(x => {
      const id = room.seats.length + 1;
      room.seats.push({ id, kind: 'n', hero: x.hero, cls: x.cls, mname: str(x.mname, 24), hp: clamp(num(x.hp, 100), 1, 100), alive: true, master: true, pair: x });
    });
    room.pend = [];
    room.world = { at: 'roster', day: 0, k: ++room.wk, aiSeat: aiSeat(room), seats: room.seats.map(s => Object.assign({}, s)), hits: [], notes: [] };
    room.seats.forEach(s => { delete s.pair; });
    room.log.push('A guerra começou: ' + room.seats.filter(s => s.kind === 'h').length + ' Mestres humanos e ' + room.seats.filter(s => s.kind === 'n').length + ' pares da IA.');
  }
  function resolveNight(room) {
    const g = room.gate, day = g.day, byId = new Map(room.seats.map(s => [s.id, s])), hits = [], notes = [];
    const all = room.pend.slice();
    for (const p of room.players) { const r = g.reports[p.id]; if (r) r.deltas.forEach(d => all.push(Object.assign({}, d, { from: p.seat }))); }
    const lastHit = new Map();
    for (const d of all) {
      const t = byId.get(d.seat); if (!t || t.id === d.from) continue;
      if (t.kind === 'h' && !t.alive && !d.mdied) continue;
      t.hp = clamp(t.hp + d.dhp, 0, 100);
      if (d.dhp < 0 || d.died) lastHit.set(t.id, d.from);
      if (d.died && t.alive) { t.alive = false; t.by = d.by || d.from; t.why = d.why || ''; }
      if (d.mdied) t.master = false;
      if (t.kind === 'h' && (d.dhp < 0 || d.died || d.mdied)) hits.push({ to: t.id, by: d.from, dhp: d.dhp, died: d.died, mdied: d.mdied });
    }
    for (const t of room.seats) if (t.alive && t.hp <= 0) { t.alive = false; t.by = lastHit.get(t.id) || 0; t.why = t.why || ''; }
    // noite final: no máximo um humano sai vivo do encontro entre humanos (números reais de cada um)
    const fin = Object.values(g.reports).some(r => r.fin) || day >= FIN_DAY;
    if (fin) {
      const live = room.seats.filter(s => s.kind === 'h' && s.alive && s.master !== false && room.players.some(p => p.id === s.owner && p.state === 'war'));
      if (live.length > 1) {
        const R = rng(room.seed ^ (day * 7919)); for (let i = live.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [live[i], live[j]] = [live[j], live[i]]; }
        let champ = live[0];
        for (const c of live.slice(1)) {
          const pa = Math.max(1, champ.pow || 100) * (0.6 + champ.hp / 250), pc = Math.max(1, c.pow || 100) * (0.6 + c.hp / 250);
          const cWins = R() < Math.pow(pc, 3) / (Math.pow(pa, 3) + Math.pow(pc, 3));
          const [win, lose] = cWins ? [c, champ] : [champ, c];
          lose.alive = false; lose.hp = 0; lose.by = win.id; lose.why = '최후의 밤에 쓰러졌다';
          win.hp = clamp(Math.round(win.hp - 15 - R() * 25), 5, 100);
          hits.push({ to: lose.id, by: win.id, dhp: -100, died: 1, fin: 1 }, { to: win.id, by: lose.id, dhp: 0, fin: 1 });
          notes.push({ k: 'fin', a: win.id, b: lose.id });
          room.log.push('Noite decisiva: ' + win.name + ' derrubou ' + lose.name + '.');
          champ = win;
        }
      }
    }
    room.pend = [];
    room.world = { at: 'night', day, k: ++room.wk, aiSeat: aiSeat(room), seats: room.seats.map(s => Object.assign({}, s)), hits, notes };
    const fell = room.seats.filter(s => !s.alive && !s.logged); fell.forEach(s => { s.logged = 1; room.log.push('Noite ' + day + ': o par de ' + (s.kind === 'h' ? s.name : s.mname) + ' caiu.'); });
    room.log.push('Noite ' + day + ' sincronizada (' + room.seats.filter(s => s.alive).length + ' pares de pé).');
  }
  // quem move os pares da IA até a próxima noite: o anfitrião, ou o primeiro que ainda está na guerra
  const aiSeat = room => { const p = room.players.find(x => x.id === room.hostId && x.state === 'war') || room.players.find(x => x.state === 'war' && x.seat); return p ? p.seat : 0; };
  function finish(room) {
    room.status = 'finished'; room.gate = null;
    const won = room.players.filter(p => p.out && p.out.won);
    room.winner = won.length ? won[0].id : null;
    room.log.push(won.length ? 'Fim da guerra. O Graal ficou com ' + won.map(p => p.name).join(' e ') + '.' : 'Fim da guerra. Nenhum Mestre humano ficou com o Graal.');
  }
  function feed(room, id, b) {
    const p = room.players.find(x => x.id === id); if (!p) return { error: 'not_in_room' };
    const lines = cleanLog(b && b.log); if (b && b.me) p.me = cleanMe(b.me);
    p.seen = Date.now();
    if (!lines.length && !(b && b.me)) return { ok: true, noop: true };
    pushFeed(p, lines); if (p.state === 'war' && room.seats.length) syncHuman(room, p);
    room.ver++; return { ok: true };
  }
  function leave(room, id) {
    const p = room.players.find(x => x.id === id); if (!p) return { error: 'not_in_room' };
    if (room.status === 'open') {
      if (id === room.hostId) { room.status = 'finished'; room.log.push('O anfitrião desfez a sala.'); }
      else { room.players = room.players.filter(x => x.id !== id); room.log.push(p.name + ' saiu da sala.'); }
      room.ver++; return { ok: true };
    }
    if (p.state !== 'out') { p.state = 'out'; p.out = { day: p.me ? p.me.day : 0, res: 'left', why: 'saiu da sala' }; room.log.push(p.name + ' saiu da sala.'); advance(room); room.ver++; }
    return { ok: true };
  }
  // conversa da sala: só quem está na sala fala; uma mensagem por segundo por jogador; guarda as últimas CHAT
  function chat(room, id, b) {
    const p = room.players.find(x => x.id === id); if (!p) return { error: 'not_in_room' };
    const t = str(b && b.text, 240).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!t) return { error: 'empty' };
    const now = Date.now(); if (p.chatAt && now - p.chatAt < 900) return { error: 'slow_down' };
    p.chatAt = now; p.seen = now; room.chat = (room.chat || []).concat([{ i: ++room.ck, by: p.id, n: p.name, t, at: now }]).slice(-CHAT);
    room.ver++; return { ok: true };
  }
  function forceAdvance(room, id) {
    if (id !== room.hostId) return { error: 'not_host' };
    if (!room.gate) return { error: 'nothing_to_force' };
    room.log.push('O anfitrião não esperou mais pelos atrasados.');
    advance(room, true); room.ver++; return { ok: true };
  }
  function maybeTimeout(room, now) {
    const g = room.gate; if (room.status !== 'playing' || !g) return false;
    if (!Object.keys(g.reports).length || now - g.since < WAIT_MS) return false; // ninguém chegou ainda: não há o que forçar
    const miss = required(room).filter(p => !g.reports[p.id]);
    if (miss.some(p => now - (p.seen || 0) < STALE_MS)) return false; // alguém ainda está vivendo a própria vida: espera
    room.log.push(g.at === 'roster' ? 'Sem sinal de ' + miss.map(p => p.name).join(', ') + ' há 5 minutos: a guerra começou sem eles.' : 'Sem sinal de ' + miss.map(p => p.name).join(', ') + ' há 5 minutos: a noite seguiu sem eles.');
    advance(room, true); room.ver++; return true;
  }
  function view(room, id, watch) {
    const me = room.players.find(p => p.id === id), g = room.gate;
    const w = watch && room.players.find(p => p.id === watch);
    return {
      mode: 'mpw', code: room.code, status: room.status, hostId: room.hostId, ver: room.ver, city: room.city, warYear: room.warYear, len: room.len, seed: room.seed,
      you: me ? { seat: me.seat, state: me.state } : null, winner: room.winner || null,
      players: room.players.map(p => ({ id: p.id, name: p.name, seat: p.seat, state: p.state, out: p.out, seen: p.seen,
        me: p.me ? { hero: p.me.hero, cls: p.me.cls, mname: p.me.mname, phase: p.me.phase, age: p.me.age, hp: p.me.hp, alive: p.me.alive, day: p.me.day, res: p.me.res } : null })),
      seats: room.seats.map(s => ({ id: s.id, kind: s.kind, owner: s.owner, name: s.name, hero: s.hero, cls: s.cls, mname: s.mname, hp: s.hp, alive: s.alive, master: s.master, by: s.by, why: s.why })),
      gate: g ? { at: g.at, day: g.day, since: g.since, done: Object.keys(g.reports), waiting: required(room).filter(p => !g.reports[p.id]).map(p => p.id) } : null,
      world: room.world, log: room.log.slice(-40), chat: (room.chat || []).slice(-60),
      watch: w ? { id: w.id, feed: w.feed } : null,
    };
  }
  const api = { MAX, STALE_MS, createRoom, joinRoom, closeRoom, report, feed, leave, forceAdvance, chat, maybeTimeout, view, rng };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MpwCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
