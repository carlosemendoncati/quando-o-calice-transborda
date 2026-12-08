// Guerra multiplayer (até 7) — núcleo compartilhado (worker, navegador e testes)
// Fases sincronizadas com barreira: preparação (3 rodadas) → guerra (dias) → epílogo (5 anos).
// O turno só resolve quando TODOS os humanos que devem agir agiram; NPCs agem na resolução.
(function (root) {
  'use strict';
  const MAX = 7, PREP_ROUNDS = 3, WAR_DAYS = 14, EPI_YEARS = 5;
  const PREP = ['study', 'train', 'bond', 'gather', 'fortify', 'scout'];
  const WAR = ['attack', 'guard', 'np', 'heal', 'seal', 'scout', 'ally'];
  const EPI = ['legacy', 'family', 'research', 'hide', 'teach'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const NPC_MASTERS = ['Rin', 'Sakura', 'Shirou', 'Illya', 'Bazett', 'Kirei', 'Waver', 'Luvia', 'Ayaka', 'Flat'];
  const NPC_POOL = [
    { hero: 'artoria', heroName: 'Artoria Pendragon', cls: 'saber', power: 118 },
    { hero: 'cu', heroName: 'Cú Chulainn', cls: 'lancer', power: 104 },
    { hero: 'emiya', heroName: 'EMIYA', cls: 'archer', power: 100 },
    { hero: 'medusa', heroName: 'Medusa', cls: 'rider', power: 102 },
    { hero: 'medea', heroName: 'Medea', cls: 'caster', power: 98 },
    { hero: 'kojiro', heroName: 'Sasaki Kojiro', cls: 'assassin', power: 96 },
    { hero: 'heracles', heroName: 'Heracles', cls: 'berserker', power: 126 },
  ];
  function mkPlayer(id, token, p, npc) {
    const power = clamp(Math.round(+p.power || 90), 60, 140);
    return { id, token: token || null, npc: !!npc,
      name: String(p.name || 'Mestre').slice(0, 24), hero: String(p.hero || '').slice(0, 40),
      heroName: String(p.heroName || p.hero || 'Servo').slice(0, 40), cls: String(p.cls || '').slice(0, 20),
      power, hp: 100 + power, maxHp: 100 + power, mana: 60, seals: 3,
      lore: 20, trust: 50, intel: 0, fame: 0, guarding: false, alive: true, allies: [], eliminatedDay: null };
  }
  function createRoom(code, hostId, token, p, seed, npcPool) {
    return { mode: 'mp', code, status: 'open', phase: 'lobby', hostId, turn: 0, seed: seed || 12345,
      pending: {}, log: ['Sala criada. Aguardando jogadores (2 a 7 humanos; vagas viram NPCs)…'],
      players: [mkPlayer(hostId, token, p, false)], winner: null, ranking: null,
      npcPool: Array.isArray(npcPool) ? npcPool.slice(0, 14) : [], turnStarted: Date.now(), created: Date.now(), ver: 1 };
  }
  function joinRoom(room, id, token, p) {
    if (room.status !== 'open') return { error: 'room_closed' };
    if (room.players.filter(x => !x.npc).length >= MAX) return { error: 'room_full' };
    if (room.players.some(x => x.id === id)) return { error: 'already_in' };
    room.players.push(mkPlayer(id, token, p, false));
    room.log.push(room.players[room.players.length - 1].name + ' entrou na sala (' +
      room.players.filter(x => !x.npc).length + '/' + MAX + ' humanos).');
    room.ver++; return { ok: true };
  }
  function closeRoom(room, id) { // host fecha: ninguém entra depois; NPCs completam 7 pares
    if (id !== room.hostId) return { error: 'not_host' };
    if (room.status !== 'open') return { error: 'not_open' };
    if (room.players.filter(x => !x.npc).length < 2) return { error: 'need_2_players' };
    const usedHeroes = new Set(room.players.map(x => x.hero));
    const pool = (room.npcPool.length ? room.npcPool : NPC_POOL).filter(h => !usedHeroes.has(h.hero));
    const fallback = NPC_POOL.filter(h => !usedHeroes.has(h.hero) && !pool.some(x => x.hero === h.hero));
    const all = pool.concat(fallback);
    let i = 0;
    while (room.players.length < MAX && i < all.length) {
      const h = all[i++];
      room.players.push(mkPlayer('npc' + room.players.length, null,
        { name: NPC_MASTERS[(room.players.length + (room.seed % 3)) % NPC_MASTERS.length] + ' (NPC)',
          hero: h.hero, heroName: h.heroName, cls: h.cls, power: h.power }, true));
    }
    room.status = 'playing'; room.phase = 'prep'; room.turn = 1; room.turnStarted = Date.now();
    room.log.push('Sala fechada pelo host com ' + room.players.length + ' pares Mestre/Servo. ' +
      'FASE DE PREPARAÇÃO — rodada 1/' + PREP_ROUNDS + ': todos precisam agir para avançar.');
    room.ver++; return { ok: true };
  }
  // Quem deve agir neste turno (humanos vivos; no epílogo, só quem terminou a guerra de pé)
  function actors(room) {
    if (room.phase === 'prep') return room.players.filter(x => !x.npc);
    if (room.phase === 'war') return room.players.filter(x => !x.npc && x.alive);
    if (room.phase === 'epilogue') return room.players.filter(x => !x.npc && x.alive);
    return [];
  }
  function validActions(room) { return room.phase === 'prep' ? PREP : room.phase === 'war' ? WAR : EPI; }
  function act(room, id, action, targetId) {
    if (room.status !== 'playing') return { error: 'not_playing' };
    if (!validActions(room).includes(action)) return { error: 'bad_action' };
    const me = room.players.find(x => x.id === id);
    if (!me || me.npc) return { error: 'not_in_room' };
    if (!actors(room).some(x => x.id === id)) return { error: 'spectator' }; // morto não age nem trava
    if (room.pending[id]) return { error: 'already_acted' };
    if (room.phase === 'war') {
      if (action === 'np' && me.mana < 50) return { error: 'no_mana' };
      if (action === 'heal' && me.mana < 30) return { error: 'no_mana' };
      if (action === 'seal' && me.seals < 1) return { error: 'no_seals' };
      if (['attack', 'np', 'seal', 'scout', 'ally'].includes(action)) {
        const t = room.players.find(x => x.id === targetId);
        if (!t || !t.alive || t.id === id) return { error: 'bad_target' };
      }
    }
    room.pending[id] = { action, target: targetId || null }; room.ver++;
    maybeResolve(room);
    return { ok: true };
  }
  function maybeResolve(room) {
    const need = actors(room);
    if (need.length && need.every(x => room.pending[x.id])) resolve(room);
    else if (!need.length && room.status === 'playing') resolve(room); // só NPCs restam: avança sozinho
  }
  // Host força avanço (alguém sumiu): quem não agiu recebe ação padrão segura.
  function forceAdvance(room, id) {
    if (id !== room.hostId) return { error: 'not_host' };
    if (room.status !== 'playing') return { error: 'not_playing' };
    const def = room.phase === 'prep' ? 'study' : room.phase === 'war' ? 'guard' : 'legacy';
    for (const x of actors(room)) if (!room.pending[x.id]) room.pending[x.id] = { action: def, target: null, forced: true };
    room.log.push('O host forçou o avanço do turno (quem não agiu fez a ação padrão).');
    resolve(room); return { ok: true };
  }
  function maybeTimeout(room, now, ms) { // avanço automático após inatividade longa
    if (room.status === 'playing' && now - room.turnStarted > (ms || 10 * 60 * 1000)) {
      const def = room.phase === 'prep' ? 'study' : room.phase === 'war' ? 'guard' : 'legacy';
      for (const x of actors(room)) if (!room.pending[x.id]) room.pending[x.id] = { action: def, target: null, forced: true };
      room.log.push('Tempo do turno esgotado: avanço automático com ação padrão para quem não agiu.');
      resolve(room); return true;
    }
    return false;
  }
  function npcChoice(room, me, r) {
    if (room.phase === 'prep') return { action: PREP[Math.floor(r() * PREP.length)], target: null };
    if (room.phase === 'epilogue') return { action: EPI[Math.floor(r() * EPI.length)], target: null };
    const foes = room.players.filter(x => x.alive && x.id !== me.id && !me.allies.includes(x.id));
    if (!foes.length) return { action: 'guard', target: null };
    const t = foes[Math.floor(r() * foes.length)];
    const roll = r();
    if (me.hp < me.maxHp * 0.35 && me.mana >= 30 && roll < 0.4) return { action: 'heal', target: null };
    if (me.mana >= 50 && roll < 0.35) return { action: 'np', target: t.id };
    if (roll < 0.5) return { action: 'guard', target: null };
    return { action: 'attack', target: t.id };
  }
  function resolve(room) {
    const r = rng(room.seed + room.turn * 7919 + room.phase.length * 104729);
    const acts = {};
    for (const p of room.players) {
      if (room.pending[p.id]) acts[p.id] = room.pending[p.id];
      else if (p.npc && (room.phase !== 'war' || p.alive) && (room.phase !== 'epilogue' || p.alive)) acts[p.id] = npcChoice(room, p, r);
    }
    if (room.phase === 'prep') resolvePrep(room, acts, r);
    else if (room.phase === 'war') resolveWar(room, acts, r);
    else if (room.phase === 'epilogue') resolveEpi(room, acts, r);
    room.pending = {}; room.turnStarted = Date.now(); room.ver++;
    // Se nenhum humano precisa agir (ex.: vencedor NPC no epílogo), segue resolvendo até o fim.
    let guard = 0;
    while (room.status === 'playing' && actors(room).length === 0 && guard++ < 40) {
      const acts2 = {};
      const r2 = rng(room.seed + room.turn * 7919 + room.phase.length * 104729);
      for (const p of room.players) if (p.npc && (room.phase === 'prep' || p.alive)) acts2[p.id] = npcChoice(room, p, r2);
      if (room.phase === 'prep') resolvePrep(room, acts2, r2);
      else if (room.phase === 'war') resolveWar(room, acts2, r2);
      else resolveEpi(room, acts2, r2);
      room.pending = {}; room.turnStarted = Date.now(); room.ver++;
    }
  }
  function resolvePrep(room, acts, r) {
    room.log.push('— Preparação, rodada ' + room.turn + '/' + PREP_ROUNDS + ' —');
    for (const p of room.players) {
      const a = acts[p.id] && acts[p.id].action; if (!a) continue;
      if (a === 'study') { p.lore = clamp(p.lore + 14, 0, 100); room.log.push(p.name + ' estudou o ritual (Lore ' + p.lore + ').'); }
      if (a === 'train') { p.power = clamp(p.power + 6, 60, 150); room.log.push(p.name + ' treinou com ' + p.heroName + ' (poder ' + p.power + ').'); }
      if (a === 'bond') { p.trust = clamp(p.trust + 16, 0, 100); room.log.push(p.name + ' estreitou o vínculo com ' + p.heroName + ' (confiança ' + p.trust + ').'); }
      if (a === 'gather') { p.mana = clamp(p.mana + 30, 0, 100); room.log.push(p.name + ' acumulou mana (' + p.mana + ').'); }
      if (a === 'fortify') { p.maxHp += 18; p.hp += 18; room.log.push(p.name + ' fortificou a base (+18 HP máximo).'); }
      if (a === 'scout') { p.intel = clamp(p.intel + 20, 0, 100); room.log.push(p.name + ' espionou os outros Mestres (intel ' + p.intel + ').'); }
    }
    room.turn++;
    if (room.turn > PREP_ROUNDS) {
      room.phase = 'war'; room.turn = 1;
      room.log.push('FASE DE GUERRA — Dia 1: escolham ação e alvo; o dia só resolve quando todos os vivos agirem.');
    }
  }
  function resolveWar(room, acts, r) {
    room.log.push('— Guerra, Dia ' + room.turn + ' —');
    const aliveStart = room.players.filter(x => x.alive);
    for (const p of aliveStart) {
      const a = acts[p.id]; p.guarding = !!(a && a.action === 'guard');
      if (!a) continue;
      if (a.action === 'guard') { p.mana = clamp(p.mana + 25, 0, 100); room.log.push(p.name + ' defendeu e recuperou mana.'); }
      if (a.action === 'heal') { p.mana -= 30; const h = 28 + Math.round(r() * 14); p.hp = clamp(p.hp + h, 0, p.maxHp); room.log.push(p.name + ' curou ' + p.heroName + ' (+' + h + ' HP).'); }
      if (a.action === 'scout') {
        const t = room.players.find(x => x.id === a.target);
        p.intel = clamp(p.intel + 15, 0, 100);
        if (t) room.log.push(p.name + ' espionou ' + t.name + ': ' + t.heroName + ' com ' + Math.max(0, Math.round(t.hp)) + ' HP e ' + t.mana + ' de mana.');
      }
      if (a.action === 'ally') {
        const t = room.players.find(x => x.id === a.target);
        const mutual = t && acts[t.id] && acts[t.id].action === 'ally' && acts[t.id].target === p.id;
        if (t && (mutual || t.allies.includes(p.id))) {
          if (!p.allies.includes(t.id)) p.allies.push(t.id);
          if (!t.allies.includes(p.id)) t.allies.push(p.id);
          room.log.push(p.name + ' e ' + t.name + ' selaram uma aliança.');
        } else if (t) room.log.push(p.name + ' propôs aliança a ' + t.name + ', sem resposta neste dia.');
      }
    }
    for (const p of aliveStart) {
      const a = acts[p.id]; if (!a) continue;
      let dmg = 0, label = '';
      if (a.action === 'attack') { dmg = 14 + p.power * 0.16 + r() * 12; label = 'atacou'; }
      if (a.action === 'np') { p.mana -= 50; dmg = 34 + p.power * 0.34 + r() * 18; label = 'liberou o Fantasma Nobre contra'; }
      if (a.action === 'seal') { p.seals--; dmg = 26 + p.power * 0.26 + r() * 14; p.hp = clamp(p.hp + 15, 0, p.maxHp); label = 'usou um Selo de Comando contra'; }
      if (!dmg) continue;
      const t = room.players.find(x => x.id === a.target);
      if (!t || !t.alive) { room.log.push(p.name + ' ' + label + ' um alvo já caído.'); continue; }
      if (p.allies.includes(t.id)) { // trair aliado: dano reduzido e aliança rompida
        dmg *= 0.5; p.allies = p.allies.filter(x => x !== t.id); t.allies = t.allies.filter(x => x !== p.id);
        room.log.push(p.name + ' TRAIU a aliança com ' + t.name + '!');
      }
      dmg *= 1 + (p.trust - 50) / 250 + p.intel / 500;
      if (t.guarding) dmg *= 0.35;
      dmg = Math.max(1, Math.round(dmg)); t.hp = clamp(t.hp - dmg, 0, t.maxHp);
      room.log.push(p.name + ' ' + label + ' ' + t.name + ': ' + t.heroName + ' perdeu ' + dmg + ' HP' + (t.guarding ? ' (defesa reduziu)' : '') + '.');
    }
    for (const p of aliveStart) p.mana = clamp(p.mana + 10 + Math.round(p.lore / 12), 0, 100);
    for (const p of room.players) {
      if (p.alive && p.hp <= 0) {
        p.alive = false; p.eliminatedDay = room.turn;
        p.allies = []; room.players.forEach(x => { x.allies = x.allies.filter(y => y !== p.id); });
        room.log.push('☠ ' + p.heroName + ' caiu. ' + p.name + ' está fora da guerra (espectador).');
      }
    }
    const standing = room.players.filter(x => x.alive);
    room.turn++;
    if (standing.length <= 1 || room.turn > WAR_DAYS) {
      const sorted = standing.slice().sort((a, b) => (b.hp + b.fame) - (a.hp + a.fame));
      room.winner = sorted.length ? sorted[0].id : null;
      if (room.winner) {
        const w = room.players.find(x => x.id === room.winner);
        w.fame += 60;
        room.log.push('🏆 ' + w.name + ' e ' + w.heroName + ' venceram a Guerra do Graal e fizeram seu desejo!');
      } else room.log.push('Nenhum par restou de pé: o Graal ficou sem vencedor.');
      room.phase = 'epilogue'; room.turn = 1;
      room.log.push('FASE DE EPÍLOGO — Ano 1/' + EPI_YEARS + ': quem terminou a guerra de pé escolhe como viver o pós-guerra.');
    }
  }
  const EPI_TEXT = {
    legacy: 'registrou sua história para a posteridade', family: 'construiu uma família e uma vida comum',
    research: 'mergulhou em pesquisa sobre o Graal', hide: 'sumiu do mapa dos magos', teach: 'aceitou um aluno e passou o que sabia',
  };
  function resolveEpi(room, acts, r) {
    room.log.push('— Epílogo, Ano ' + room.turn + '/' + EPI_YEARS + ' —');
    for (const p of room.players.filter(x => x.alive)) {
      const a = acts[p.id] && acts[p.id].action; if (!a) continue;
      if (a === 'legacy') p.fame += 14;
      if (a === 'family') { p.fame += 8; p.trust = clamp(p.trust + 10, 0, 100); }
      if (a === 'research') { p.lore = clamp(p.lore + 12, 0, 100); p.fame += 6; }
      if (a === 'hide') p.fame += 3;
      if (a === 'teach') { p.fame += 11; p.lore = clamp(p.lore + 5, 0, 100); }
      room.log.push(p.name + ' ' + EPI_TEXT[a] + ' (fama ' + p.fame + ').');
    }
    room.turn++;
    if (room.turn > EPI_YEARS) {
      room.status = 'finished'; room.phase = 'finished';
      const score = p => (p.id === room.winner ? 1000 : 0) + (p.alive ? 300 : (p.eliminatedDay || 0) * 10) +
        p.fame * 2 + p.lore + p.trust + Math.max(0, Math.round(p.hp)) / 2;
      room.ranking = room.players.map(p => ({ id: p.id, name: p.name, heroName: p.heroName, npc: p.npc,
        alive: p.alive, fame: p.fame, score: Math.round(score(p)) })).sort((a, b) => b.score - a.score);
      room.log.push('Fim da sala. Ranking/legado: ' + room.ranking.map((x, i) => (i + 1) + 'º ' + x.name + ' (' + x.score + ')').join(' · '));
    }
  }
  function view(room, id) { // nunca expõe token nem ação pendente alheia
    const copy = JSON.parse(JSON.stringify(room));
    copy.players.forEach(p => delete p.token);
    delete copy.npcPool; delete copy.seed;
    copy.you = id;
    copy.actedIds = Object.keys(room.pending);
    copy.waitingIds = actors(room).filter(x => !room.pending[x.id]).map(x => x.id);
    copy.youAct = actors(room).some(x => x.id === id);
    copy.acted = !!room.pending[id];
    delete copy.pending;
    return copy;
  }
  const api = { MAX, PREP, WAR, EPI, createRoom, joinRoom, closeRoom, act, forceAdvance, maybeTimeout, actors, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MpCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
