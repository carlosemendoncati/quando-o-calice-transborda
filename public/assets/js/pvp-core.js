// PvP sala fechada — núcleo compartilhado (worker, navegador e testes)
(function (root) {
  'use strict';
  const ACTIONS = ['attack', 'guard', 'np', 'heal', 'seal'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mkPlayer(id, token, p) {
    const power = clamp(Math.round(+p.power || 90), 60, 140);
    return { id, token, name: String(p.name || 'Mestre').slice(0, 24), hero: String(p.hero || '').slice(0, 40),
      heroName: String(p.heroName || p.hero || 'Servo').slice(0, 40), cls: String(p.cls || '').slice(0, 20),
      power, hp: 100 + power, maxHp: 100 + power, mana: 60, seals: 3, guarding: false, alive: true };
  }
  function createRoom(code, hostId, token, p, seed) {
    return { code, status: 'open', hostId, round: 1, seed: seed || 12345, pending: {}, log: ['Sala criada. Aguardando o segundo jogador…'],
      players: [mkPlayer(hostId, token, p)], winner: null, created: Date.now(), ver: 1 };
  }
  function joinRoom(room, id, token, p) {
    if (room.status !== 'open') return { error: 'room_closed' };
    if (room.players.length >= 2) return { error: 'room_full' };
    if (room.players.some(x => x.id === id)) return { error: 'already_in' };
    room.players.push(mkPlayer(id, token, p));
    room.log.push(room.players[1].name + ' entrou na sala.');
    room.ver++; return { ok: true };
  }
  function closeRoom(room, id) { // host fecha e inicia: ninguém entra depois
    if (id !== room.hostId) return { error: 'not_host' };
    if (room.status !== 'open') return { error: 'not_open' };
    if (room.players.length < 2) return { error: 'need_2_players' };
    room.status = 'playing';
    room.log.push('Sala fechada pelo host. A Guerra do Graal PvP começou!');
    room.ver++; return { ok: true };
  }
  function act(room, id, action) {
    if (room.status !== 'playing') return { error: 'not_playing' };
    if (!ACTIONS.includes(action)) return { error: 'bad_action' };
    const me = room.players.find(x => x.id === id);
    if (!me) return { error: 'not_in_room' };
    if (room.pending[id]) return { error: 'already_acted' };
    if (action === 'np' && me.mana < 50) return { error: 'no_mana' };
    if (action === 'heal' && me.mana < 30) return { error: 'no_mana' };
    if (action === 'seal' && me.seals < 1) return { error: 'no_seals' };
    room.pending[id] = action; room.ver++;
    if (Object.keys(room.pending).length >= 2) resolve(room);
    return { ok: true };
  }
  function resolve(room) {
    const [a, b] = room.players;
    const r = rng(room.seed + room.round * 7919);
    const acts = { [a.id]: room.pending[a.id], [b.id]: room.pending[b.id] };
    room.log.push('— Rodada ' + room.round + ' —');
    for (const me of [a, b]) {
      const foe = me === a ? b : a, actn = acts[me.id];
      me.guarding = actn === 'guard';
      if (actn === 'guard') { me.mana = clamp(me.mana + 25, 0, 100); room.log.push(me.name + ' defendeu e recuperou mana.'); }
      if (actn === 'heal') { me.mana -= 30; const h = 28 + Math.round(r() * 14); me.hp = clamp(me.hp + h, 0, me.maxHp); room.log.push(me.name + ' curou ' + me.heroName + ' (+' + h + ' HP).'); }
    }
    for (const me of [a, b]) {
      const foe = me === a ? b : a, actn = acts[me.id];
      let dmg = 0, label = '';
      if (actn === 'attack') { dmg = 14 + me.power * 0.16 + r() * 12; label = 'atacou'; }
      if (actn === 'np') { me.mana -= 50; dmg = 34 + me.power * 0.34 + r() * 18; label = 'liberou o Fantasma Nobre'; }
      if (actn === 'seal') { me.seals--; dmg = 26 + me.power * 0.26 + r() * 14; me.hp = clamp(me.hp + 15, 0, me.maxHp); label = 'usou um Selo de Comando'; }
      if (dmg) {
        if (foe.guarding) dmg *= 0.35;
        dmg = Math.max(1, Math.round(dmg)); foe.hp = clamp(foe.hp - dmg, 0, foe.maxHp);
        room.log.push(me.name + ' ' + label + ': ' + foe.heroName + ' perdeu ' + dmg + ' HP' + (foe.guarding ? ' (defesa reduziu)' : '') + '.');
      }
      me.mana = clamp(me.mana + 10, 0, 100);
    }
    room.pending = {}; room.round++;
    const dead = room.players.filter(x => x.hp <= 0);
    dead.forEach(x => { x.alive = false; });
    if (dead.length) {
      room.status = 'finished';
      room.winner = dead.length === 2 ? 'draw' : room.players.find(x => x.hp > 0).id;
      room.log.push(room.winner === 'draw' ? 'Empate: os dois Servos caíram.' :
        room.players.find(x => x.id === room.winner).name + ' venceu a Guerra do Graal PvP!');
    }
    room.ver++;
  }
  function view(room, id) { // nunca expõe token alheio nem ação pendente alheia
    const copy = JSON.parse(JSON.stringify(room));
    copy.players.forEach(p => delete p.token);
    copy.you = id; copy.acted = !!room.pending[id];
    copy.opponentActed = Object.keys(room.pending).some(k => k !== id);
    delete copy.pending; delete copy.seed;
    return copy;
  }
  const api = { ACTIONS, createRoom, joinRoom, closeRoom, act, resolve, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PvpCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
