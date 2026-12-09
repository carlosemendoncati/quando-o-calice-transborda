// Testes da Guerra Fiel: N motores reais (um por jogador, cada um em seu próprio contexto vm)
// vivem vidas completas e jogam uma guerra compartilhada pelo worker /api/mpw/* com D1 falso.
// uso: node dev/mpw_test.js [partidas=3] [jogadores=3]
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const MPW = require('../public/assets/js/mpw-core.js');
const GAMES = +(process.argv[2] || 3), NP = +(process.argv[3] || 3);
const src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a), SIM_SRC = src.slice(a, b) + '\n;globalThis.Sim=Sim;';
const SCRIPT = new vm.Script(SIM_SRC, { filename: 'sim' });
function newSim() {
  const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx); SCRIPT.runInContext(ctx);
  const noop = () => {}; ctx.Sim.setHooks(new Proxy({}, { get: () => noop }));
  return ctx.Sim;
}

// 1) núcleo: barreira, relatório atrasado, noite final com no máximo um humano vivo
{
  const room = MPW.createRoom('ABCDEF', 'a', 'ta', { name: 'A' }, 5, { len: 20 });
  assert.ok(MPW.joinRoom(room, 'b', 'tb', { name: 'B' }).ok);
  assert.ok(MPW.joinRoom(room, 'c', 'tc', { name: 'C' }).ok);
  assert.strictEqual(MPW.closeRoom(room, 'b').error, 'not_host');
  assert.ok(MPW.closeRoom(room, 'a').ok);
  assert.strictEqual(MPW.joinRoom(room, 'd', 'td', { name: 'D' }).error, 'room_closed');
  const me = (hero, cls, pow) => ({ hero, cls, mname: hero.toUpperCase(), hp: 100, alive: true, pw: 70, pow, seals: 3 });
  const npc = [{ hero: 'n1', cls: 'saber', mname: 'N1', hp: 100 }, { hero: 'n2', cls: 'lancer', mname: 'N2', hp: 100 }, { hero: 'x', cls: 'rider', hp: 100 }];
  assert.ok(MPW.report(room, 'a', { at: 'roster', day: 0, me: me('x', 'rider', 200), npc }).ok);
  assert.ok(MPW.report(room, 'b', { at: 'roster', day: 0, me: me('y', 'caster', 180) }).ok);
  assert.strictEqual(room.world, null, 'barreira: falta C');
  assert.ok(MPW.report(room, 'c', { at: 'roster', day: 0, me: me('z', 'archer', 150) }).ok);
  assert.strictEqual(room.world.at, 'roster');
  assert.deepStrictEqual(room.world.seats.map(s => s.kind), ['h', 'h', 'h', 'n', 'n'], 'herói repetido de humano não entra como NPC');
  assert.ok(room.world.seats[3].pair, 'par da IA vai inteiro no mundo inicial');
  // noite 1: A fere o NPC 4 e B (assento 2); B mata o NPC 5
  MPW.report(room, 'a', { at: 'night', day: 1, me: me('x', 'rider', 200), deltas: [{ seat: 4, dhp: -30 }, { seat: 2, dhp: -25 }] });
  MPW.report(room, 'b', { at: 'night', day: 1, me: Object.assign(me('y', 'caster', 180), { hp: 90 }), deltas: [{ seat: 5, dhp: -100, died: 1, by: 2 }] });
  MPW.forceAdvance(room, 'a');
  assert.strictEqual(room.world.day, 1, 'anfitrião forçou sem C');
  const s = id => room.world.seats.find(x => x.id === id);
  assert.strictEqual(s(4).hp, 70); assert.strictEqual(s(5).alive, false); assert.strictEqual(s(2).hp, 65, 'humano: o próprio estado + o que os outros fizeram');
  assert.ok(room.world.hits.some(h => h.to === 2 && h.by === 1 && h.dhp === -25));
  // C chega atrasado: o que fez entra na próxima noite
  assert.ok(MPW.report(room, 'c', { at: 'night', day: 1, me: me('z', 'archer', 150), deltas: [{ seat: 4, dhp: -10 }] }).ok);
  ['a', 'b', 'c'].forEach(id => MPW.report(room, id, { at: 'night', day: 14, fin: true, me: me('q', 'saber', 100 + id.charCodeAt(0)) }));
  assert.strictEqual(s(4).hp, 60, 'atraso aplicado');
  const liveH = room.world.seats.filter(x => x.kind === 'h' && x.alive);
  assert.strictEqual(liveH.length, 1, 'noite final: um humano só');
  assert.strictEqual(room.world.notes.filter(n => n.k === 'fin').length, 2);
  ['a', 'b', 'c'].forEach(id => MPW.report(room, id, { at: 'final', day: 14, me: { mdead: id !== 'a', ended: true, won: id === 'a' } }));
  assert.strictEqual(room.status, 'finished'); assert.strictEqual(room.winner, 'a');
  const v = MPW.view(room, 'b', 'a');
  assert.ok(!JSON.stringify(v).includes('"ta"'), 'token não vaza'); assert.ok(v.watch && Array.isArray(v.watch.feed));
  console.log('ok núcleo (barreira, atraso, noite final, fim)');
}

// 1b) issue #1: um Mestre adiantado e outro que dormiu (Android em segundo plano) não podem travar a guerra
{
  const mk = () => { const room = MPW.createRoom('GKWHXY', 'm', 'tm', { name: 'Monika' }, 7, { len: 20 }); MPW.joinRoom(room, 'k', 'tk', { name: 'Kadu' }); MPW.closeRoom(room, 'm');
    const me = (hero) => ({ hero, cls: 'saber', mname: hero, hp: 100, alive: true, pw: 70, pow: 150, seals: 3 });
    MPW.report(room, 'm', { at: 'roster', day: 0, me: me('a'), npc: [{ hero: 'n1', cls: 'lancer', mname: 'N1', hp: 100 }] }); MPW.report(room, 'k', { at: 'roster', day: 0, me: me('b') });
    return { room, me }; };
  const N = (room, id, day, extra) => MPW.report(room, id, Object.assign({ at: 'night', day, me: { hero: id, cls: 'saber', hp: 100, alive: true } }, extra || {}));
  // (a) o servidor fechou noites sem o Kadu (timeout/forçado); quando ele volta, cada relatório velho passa na hora
  { const { room } = mk();
    for (let d = 1; d <= 6; d++) { assert.ok(N(room, 'm', d).ok); if (d <= 1) assert.ok(N(room, 'k', d).ok); else MPW.forceAdvance(room, 'm'); }
    assert.strictEqual(room.world.day, 6);
    for (let d = 2; d <= 6; d++) { const r = N(room, 'k', d, { deltas: [{ seat: 3, dhp: -5 }] }); assert.ok(r.ok && r.late, 'noite ' + d + ' já fechou: aceita atrasado'); }
    assert.ok(N(room, 'm', 7).ok); assert.strictEqual(room.world.day, 6, 'Monika espera o Kadu na noite 7');
    assert.ok(N(room, 'k', 7).ok); assert.strictEqual(room.world.day, 7, 'os dois saem juntos da noite 7');
    assert.strictEqual(room.world.seats.find(s => s.id === 3).hp, 75, 'o que o Kadu fez nas noites atrasadas chegou ao mundo'); }
  // (b) a Monika pula noites (chega na 12 com a barreira na 7): o Kadu não fica preso e a Monika espera na 12
  { const { room } = mk();
    for (let d = 1; d <= 6; d++) { N(room, 'm', d); N(room, 'k', d); }
    assert.ok(N(room, 'k', 7).ok); assert.strictEqual(room.world.day, 6, 'noite 7 aberta, falta a Monika');
    assert.ok(N(room, 'm', 12, { deltas: [{ seat: 3, dhp: -20 }] }).ok);
    assert.strictEqual(room.world.day, 7, 'a Monika adiantada conta como presente na 7: o Kadu é liberado');
    assert.strictEqual(room.world.seats.find(s => s.id === 3).hp, 80, 'o que a Monika fez entra na noite aberta');
    for (let d = 8; d <= 11; d++) { assert.ok(N(room, 'k', d).ok); assert.strictEqual(room.world.day, d, 'Kadu passa a ' + d + ' sem esperar'); }
    assert.ok(room.gate && room.gate.day === 12 && room.gate.reports.m, 'noite 12 aberta com a Monika dentro');
    assert.ok(MPW.view(room, 'm').gate.waiting.includes('k'));
    assert.ok(N(room, 'k', 12).ok); assert.strictEqual(room.world.day, 12, 'os dois juntos na 12');
    assert.ok(!room.players.some(p => p.waitAt != null)); }
  // (c) o adiantado chega primeiro numa barreira vazia: quem vem atrás não recebe gate_mismatch
  { const { room } = mk();
    for (let d = 1; d <= 3; d++) { N(room, 'm', d); N(room, 'k', d); }
    assert.ok(N(room, 'm', 6).ok); assert.ok(room.gate && room.gate.day === 6);
    const r = N(room, 'k', 4); assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(room.world.day, 4);
    assert.ok(N(room, 'k', 5).ok); assert.strictEqual(room.world.day, 5);
    assert.ok(N(room, 'k', 6).ok); assert.strictEqual(room.world.day, 6, 'juntos na 6'); }
  console.log('ok issue #1 (adiantado, adormecido, barreira vazia)');
}

// 2) partidas inteiras com motores reais via worker
async function main() {
  const store = new Map();
  const DB = {
    prepare(sql) {
      return { _b: [], bind(...x) { this._b = x; return this; },
        async first() { if (sql.includes('pvp_rooms')) { const v = store.get(this._b[0]); return v ? { state: v } : null; } return null; },
        async run() { await new Promise(r => setTimeout(r, 0));
          if (sql.includes('INSERT INTO pvp_rooms')) { store.set(this._b[0], this._b[1]); return { meta: { changes: 1 } }; }
          if (sql.includes('UPDATE pvp_rooms')) { const [st, , code, prev] = this._b; if (store.get(code) !== prev) return { meta: { changes: 0 } }; store.set(code, st); return { meta: { changes: 1 } }; }
          return { meta: { changes: 0 } }; } };
    },
    async batch(st) { return st.map(() => ({ results: [] })); },
  };
  const worker = (await import('../src/worker.js')).default;
  const call = async (p, body) => { const r = await worker.fetch(new Request('http://x' + p, body ? { method: 'POST', body: JSON.stringify(body) } : undefined), { DB }, {}); return r.json(); };

  let wins = 0, humanFights = 0, nights = 0, maxBody = 0;
  for (let g = 0; g < GAMES; g++) {
    const P = Array.from({ length: NP }, (_, i) => ({ id: 'p' + g + '_' + i, name: 'J' + i, sim: newSim(), sent: false, done: false, seat: 0 }));
    const cities = P[0].sim.mp.cities(); assert.ok(cities.length > 5, 'lista de cidades');
    const c = await call('/api/mpw/create', { id: P[0].id, player: { name: P[0].name }, opt: { len: 20, city: cities[g % cities.length] } });
    assert.ok(c.ok, JSON.stringify(c)); const code = c.code; P[0].token = c.token;
    for (const p of P.slice(1)) { const j = await call('/api/mpw/join', { id: p.id, code, player: { name: p.name } }); assert.ok(j.ok); p.token = j.token; }
    const cl = await call('/api/mpw/close', { id: P[0].id, code, token: P[0].token }); assert.ok(cl.ok && cl.room.status === 'playing');
    const { warYear, city } = cl.room;
    P.forEach((p, i) => { p.sim.mp.on({ host: i === 0, seat: 0, code }); p.sim.newLife({ seed: 9000 + g * 31 + i * 7, len: 20, warYear, city }); p.sim.start(); });
    const send = async (p, op, extra) => { const body = Object.assign({ id: p.id, code, token: p.token }, extra); maxBody = Math.max(maxBody, JSON.stringify(body).length); return call('/api/mpw/' + op, body); };
    let guard = 0, lastWorldK = 0, forced = 0, lateOk = 0;
    // issue #1: na partida ímpar o último jogador "dorme" (Android em segundo plano) e o anfitrião não espera
    const sleeper = g % 2 === 1 ? P[P.length - 1] : null;
    let zz = -1; const asleep = () => { if (!sleeper) return false; const S0 = sleeper.sim.S; if (zz < 0 && S0 && S0.war && S0.war.day >= 2 && S0.war.heroAlive && !sleeper.sim.mp.wait()) zz = guard; return zz >= 0 && guard < zz + 12; };
    while (P.some(p => !p.done) && guard++ < 20000) {
      let progressed = false;
      if (sleeper && asleep()) { const st = await call('/api/mpw/state?code=' + code + '&id=' + P[0].id); const G = st.room.gate; if (G && G.waiting && G.waiting.includes(sleeper.id)) { const r = await send(P[0], 'force', {}); if (r.ok) forced++; } }
      for (const p of P) {
        if (p.done) continue;
        if (p === sleeper && asleep()) continue;
        const Sim = p.sim, S = Sim.S;
        if (S.dead || (S.war && S.war.ended && !Sim.mp.wait())) {
          const r = await send(p, 'report', { rep: Sim.mp.report('final') }); assert.ok(r.ok, JSON.stringify(r)); p.done = true; progressed = true;
          continue;
        }
        const w = Sim.mp.wait();
        if (w) {
          if (!p.sent) { const rep = Sim.mp.report(); const r = await send(p, 'report', { rep }); if (r.error === 'left_behind') { Sim.mp.drop(); continue; } assert.ok(r.ok, JSON.stringify(r)); p.sent = true; progressed = true; }
          const st = await call('/api/mpw/state?code=' + code + '&id=' + p.id), W = st.room.world;
          if (W && W.at === w.at && (W.day === w.day || (w.at === 'night' && W.day > w.day))) {
            if (W.at === 'roster') { const me = W.seats.find(x => x.owner === p.id); assert.ok(me, 'assento do jogador'); Sim.mp.seat(me.id); p.seat = me.id; }
            if (W.day > w.day) lateOk++;
            assert.ok(Sim.mp.pass(W)); p.sent = false; progressed = true;
            if (W.at === 'night' && W.aiSeat && W.day === w.day) { const drv = st.room.players.find(x => x.seat === W.aiSeat); assert.ok(drv && drv.state === 'war', 'IA movida por quem está na guerra'); }
            if (W.k > lastWorldK) { lastWorldK = W.k; if (W.at === 'night') nights++; humanFights += W.hits.length; }
            // depois de aplicar: os pares locais batem com o mundo
            const pairs = Sim.S.war ? Sim.S.war.pairs : [];
            for (const s of W.seats) { if (s.id === p.seat) continue; const q = pairs.find(x => x.i === s.id); assert.ok(q, 'par ' + s.id + ' existe em ' + p.id);
              assert.strictEqual(q.hero, s.hero); if (W.at === 'night') { assert.strictEqual(!!q.alive, !!s.alive, 'vivo/morto igual'); if (s.alive) assert.strictEqual(Math.round(q.hp), Math.round(s.hp)); } }
            if (W.at === 'roster') assert.strictEqual(pairs.filter(x => x.mpH).length, NP - 1, 'espelhos dos outros humanos');
          }
          continue;
        }
        for (let k = 0; k < 400 && !Sim.mp.wait() && !Sim.S.dead && !(Sim.S.war && Sim.S.war.ended); k++) {
          if (Sim.S.pending) Sim.resolve(Sim.autoChoice(Sim.S.pending)); else Sim.tick(1);
        }
        progressed = true;
        if (guard % 25 === 0) await send(p, 'feed', { log: Sim.mp.log(), me: Sim.mp.me() });
      }
      assert.ok(progressed || (sleeper && asleep()), 'travou');
    }
    const st = await call('/api/mpw/state?code=' + code + '&id=' + P[0].id + '&watch=' + P[1].id);
    assert.strictEqual(st.room.status, 'finished', 'partida terminou');
    assert.ok(st.room.watch.feed.length > 0, 'espectador vê o registro do outro');
    const won = st.room.players.filter(x => x.out && x.out.won);
    assert.ok(won.length <= 1, 'no máximo um humano com o Graal: ' + won.map(x => x.name));
    wins += won.length;
    const years = new Set(P.map(p => p.sim.S.warYear)); assert.strictEqual(years.size, 1, 'mesmo inverno de guerra');
    assert.ok(P.every(p => p.sim.S.city.n === city), 'mesma cidade');
    if (sleeper) { assert.ok(forced > 0, 'a guerra seguiu sem quem dormia'); assert.ok(lateOk > 0, 'quem dormiu voltou pelas noites atrasadas'); }
    console.log(`partida ${g + 1}${sleeper ? ` (dormiu: ${forced} noites forçadas, ${lateOk} relatórios atrasados aceitos)` : ''}: ${st.room.players.map(x => x.name + '=' + (x.out ? x.out.res || '?' : '?')).join(' ')} · ${city || 'cidades nativas'} ${warYear}`);
  }
  console.log(`ok ${GAMES} partidas · ${nights} noites sincronizadas · ${humanFights} golpes entre humanos · ${wins} vencedor(es) humano(s) · maior corpo ${maxBody} bytes`);
  console.log('MPW_TEST_OK');
}
main().catch(e => { console.error(e); process.exit(1); });
