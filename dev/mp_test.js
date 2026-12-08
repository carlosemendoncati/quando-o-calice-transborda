// Testes da Guerra Multiplayer (até 7): barreira, fases, NPCs, morte, worker.
const assert = require('assert');
const MP = require('../public/assets/js/mp-core.js');
const P = (name, hero, power) => ({ name, hero, heroName: hero, cls: 'saber', power: power || 100 });

// 1) Sala com 7 humanos: barreira não avança faltando um; avança quando todos agem
{
  const room = MP.createRoom('ABC123', 'h0', 't0', P('H0', 'okita'), 42);
  for (let i = 1; i < 7; i++) assert.ok(MP.joinRoom(room, 'h' + i, 't' + i, P('H' + i, 'hero' + i)).ok);
  assert.strictEqual(MP.joinRoom(room, 'h7', 't7', P('H7', 'x')).error, 'room_full');
  assert.ok(MP.closeRoom(room, 'h0').ok);
  assert.strictEqual(room.players.length, 7);
  assert.strictEqual(room.phase, 'prep');
  assert.strictEqual(MP.joinRoom(room, 'late', 'tl', P('Late', 'y')).error, 'room_closed');
  for (let i = 0; i < 6; i++) assert.ok(MP.act(room, 'h' + i, 'study').ok);
  assert.strictEqual(room.turn, 1, 'barreira: não avançou faltando um');
  const v = MP.view(room, 'h6');
  assert.strictEqual(v.waitingIds.length, 1);
  assert.ok(!JSON.stringify(v).includes('t0'), 'token não vaza');
  assert.ok(!('pending' in v), 'ação pendente não vaza');
  assert.ok(MP.act(room, 'h6', 'train').ok);
  assert.strictEqual(room.turn, 2, 'avançou quando todos agiram');
  console.log('ok 7 humanos + barreira');
}

// 2) Fluxo completo 2 humanos + 5 NPCs: prep → guerra → epílogo → fim com ranking
{
  const room = MP.createRoom('XYZ789', 'kadu', 'tk', P('Kadu', 'okita', 110), 7);
  assert.ok(MP.joinRoom(room, 'monika', 'tm', P('Monika', 'quixote', 90)).ok);
  assert.strictEqual(MP.closeRoom(room, 'monika').error, 'not_host');
  assert.ok(MP.closeRoom(room, 'kadu').ok);
  assert.strictEqual(room.players.length, 7, 'NPCs completam 7 pares');
  assert.strictEqual(room.players.filter(x => x.npc).length, 5);
  room.players.filter(x => !x.npc).forEach(x => { x.hp = x.maxHp = 400; }); // garante humano no epílogo
  let guard = 0; const phases = new Set();
  while (room.status === 'playing' && guard++ < 200) {
    phases.add(room.phase);
    for (const a of MP.actors(room)) {
      if (room.pending[a.id]) continue;
      let r;
      if (room.phase === 'prep') r = MP.act(room, a.id, 'bond');
      else if (room.phase === 'epilogue') r = MP.act(room, a.id, 'legacy');
      else {
        const foe = room.players.find(x => x.alive && x.id !== a.id);
        r = MP.act(room, a.id, a.mana >= 50 ? 'np' : 'attack', foe && foe.id);
      }
      assert.ok(r.ok, JSON.stringify(r) + ' fase ' + room.phase);
    }
  }
  assert.deepStrictEqual([...phases].sort(), ['epilogue', 'prep', 'war']);
  assert.strictEqual(room.status, 'finished');
  assert.ok(room.winner, 'teve vencedor');
  assert.strictEqual(room.ranking.length, 7);
  console.log('ok fluxo completo, vencedor:', room.players.find(x => x.id === room.winner).name);
}

// 3) Morte não trava a barreira + host força avanço
{
  const room = MP.createRoom('DEAD01', 'a', 'ta', P('A', 'okita', 140), 99);
  MP.joinRoom(room, 'b', 'tb', P('B', 'quixote', 60));
  MP.joinRoom(room, 'c', 'tc', P('C', 'nero', 60));
  MP.closeRoom(room, 'a');
  // pula preparação via force do host
  for (let i = 0; i < 3; i++) assert.ok(MP.forceAdvance(room, 'a').ok);
  assert.strictEqual(room.phase, 'war');
  // enfraquece B e mata via ataques repetidos de A e C
  room.players.find(x => x.id === 'b').hp = 5;
  assert.ok(MP.act(room, 'a', 'attack', 'b').ok);
  assert.ok(MP.act(room, 'c', 'guard').ok);
  assert.strictEqual(room.turn, 1, 'ainda falta B agir');
  assert.ok(MP.act(room, 'b', 'guard').ok);
  const b = room.players.find(x => x.id === 'b');
  if (!b.alive) {
    assert.strictEqual(MP.act(room, 'b', 'guard').error, 'spectator');
    assert.ok(!MP.actors(room).some(x => x.id === 'b'), 'morto fora da barreira');
    // A e C agem: dia resolve sem B
    const day = room.turn;
    MP.act(room, 'a', 'guard'); MP.act(room, 'c', 'guard');
    assert.ok(room.turn > day || room.phase !== 'war', 'dia avançou sem o morto');
    console.log('ok morte não trava');
  } else console.log('ok (B sobreviveu ao golpe; barreira íntegra)');
}

// 4) Worker /api/mp/* com D1 falso
(async () => {
  const store = new Map();
  const DB = {
    prepare(sql) {
      return { _b: [], bind(...a) { this._b = a; return this; },
        async first() { if (sql.includes('pvp_rooms')) { const s = store.get(this._b[0]); return s ? { state: s } : null; } return null; },
        async run() { await new Promise(r => setTimeout(r, 1)); // assíncrono de verdade: permite intercalar requisições
          if (sql.includes('INSERT INTO pvp_rooms')) { store.set(this._b[0], this._b[1]); return { meta: { changes: 1 } }; }
          if (sql.includes('UPDATE pvp_rooms')) { const [st, , code, prev] = this._b; if (store.get(code) !== prev) return { meta: { changes: 0 } }; store.set(code, st); return { meta: { changes: 1 } }; }
          return { meta: { changes: 0 } }; } };
    },
    async batch(stmts) { return stmts.map(() => ({ results: [] })); },
  };
  const worker = (await import('../src/worker.js')).default;
  const call = async (path, body) => {
    const res = await worker.fetch(new Request('http://x' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined), { DB }, {});
    return { status: res.status, data: await res.json() };
  };
  const c = await call('/api/mp/create', { id: 'kadu', player: P('Kadu', 'okita', 110) });
  assert.ok(c.data.ok && c.data.code.length === 6, JSON.stringify(c));
  const code = c.data.code;
  const j = await call('/api/mp/join', { id: 'monika', code, player: P('Monika', 'quixote', 90) });
  assert.ok(j.data.ok, JSON.stringify(j));
  const close = await call('/api/mp/close', { id: 'kadu', code, token: c.data.token });
  assert.ok(close.data.ok && close.data.room.phase === 'prep' && close.data.room.players.length === 7, JSON.stringify(close.data.room && close.data.room.phase));
  const late = await call('/api/mp/join', { id: 'terceiro', code, player: P('T', 'x') });
  assert.strictEqual(late.data.error, 'room_closed');
  const bad = await call('/api/mp/act', { id: 'kadu', code, token: 'errado', action: 'study' });
  assert.strictEqual(bad.status, 403);
  // barreira via API: só Kadu age, turno não passa
  await call('/api/mp/act', { id: 'kadu', code, token: c.data.token, action: 'study' });
  let st = await call('/api/mp/state?code=' + code + '&id=monika');
  assert.strictEqual(st.data.room.turn, 1);
  assert.deepStrictEqual(st.data.room.waitingIds, ['monika']);
  await call('/api/mp/act', { id: 'monika', code, token: j.data.token, action: 'train' });
  st = await call('/api/mp/state?code=' + code + '&id=kadu');
  assert.strictEqual(st.data.room.turn, 2);
  console.log('ok worker /api/mp/*');
  console.log('MP_TEST_OK');
})().catch(e => { console.error(e); process.exit(1); });
