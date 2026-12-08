// PvP: dois jogadores, sala fechada, partida até o fim (core + worker com D1 falso)
const assert = require('assert');
const C = require('../public/assets/js/pvp-core.js');

(async () => {
  // core
  const room = C.createRoom('ABC123', 'kadu', 't1', { name: 'Kadu', hero: 'okita', heroName: 'Okita', cls: 'saber', power: 110 }, 42);
  assert.strictEqual(C.closeRoom(room, 'kadu').error, 'need_2_players');
  assert.ok(C.joinRoom(room, 'monika', 't2', { name: 'Monika', hero: 'quixote', heroName: 'Don Quixote', cls: 'lancer', power: 90 }).ok);
  assert.strictEqual(C.joinRoom(room, 'terceiro', 't3', {}).error, 'room_full');
  assert.strictEqual(C.closeRoom(room, 'monika').error, 'not_host');
  assert.ok(C.closeRoom(room, 'kadu').ok);
  assert.strictEqual(C.joinRoom(room, 'terceiro', 't3', {}).error, 'room_closed');
  let rounds = 0;
  while (room.status === 'playing' && rounds++ < 60) {
    const a = room.players[0], b = room.players[1];
    assert.ok(C.act(room, 'kadu', a.mana >= 50 ? 'np' : 'attack').ok);
    assert.strictEqual(C.act(room, 'kadu', 'attack').error, 'already_acted');
    assert.ok(C.act(room, 'monika', b.mana >= 50 ? 'np' : 'attack').ok);
  }
  assert.strictEqual(room.status, 'finished');
  assert.ok(room.winner);
  const v = C.view(room, 'kadu');
  assert.ok(!JSON.stringify(v).includes('t1') && !JSON.stringify(v).includes('t2'), 'tokens vazaram');
  console.log('core ok, vencedor:', room.winner, 'rodadas:', rounds);

  // worker com D1 falso em memória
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
  const c1 = await call('/api/pvp/create', { id: 'kadu', player: { name: 'Kadu', hero: 'okita', heroName: 'Okita', cls: 'saber', power: 110 } });
  assert.ok(c1.data.ok && c1.data.code.length === 6, JSON.stringify(c1));
  const code = c1.data.code;
  const j = await call('/api/pvp/join', { id: 'monika', code, player: { name: 'Monika', hero: 'quixote', heroName: 'Don Quixote', cls: 'lancer', power: 90 } });
  assert.ok(j.data.ok, JSON.stringify(j));
  const late = await call('/api/pvp/join', { id: 'terceiro', code, player: {} });
  assert.strictEqual(late.data.error, 'room_full');
  const close = await call('/api/pvp/close', { id: 'kadu', code, token: c1.data.token });
  assert.ok(close.data.ok && close.data.room.status === 'playing');
  const bad = await call('/api/pvp/act', { id: 'kadu', code, token: 'errado', action: 'attack' });
  assert.strictEqual(bad.status, 403);
  let guard = 0, last;
  while (guard++ < 60) {
    await call('/api/pvp/act', { id: 'kadu', code, token: c1.data.token, action: 'attack' });
    last = await call('/api/pvp/act', { id: 'monika', code, token: j.data.token, action: 'attack' });
    if (last.data.room.status === 'finished') break;
  }
  assert.strictEqual(last.data.room.status, 'finished');
  const st = await call('/api/pvp/state?code=' + code + '&id=kadu');
  assert.ok(st.data.ok && st.data.room.winner);
  // ações simultâneas: antes da correção, uma das duas se perdia e a rodada travava
  const c2 = await call('/api/pvp/create', { id: 'kadu', player: { name: 'Kadu', hero: 'okita', heroName: 'Okita', cls: 'saber', power: 110 } });
  const j2 = await call('/api/pvp/join', { id: 'monika', code: c2.data.code, player: { name: 'Monika', hero: 'quixote', heroName: 'Don Quixote', cls: 'lancer', power: 90 } });
  await call('/api/pvp/close', { id: 'kadu', code: c2.data.code, token: c2.data.token });
  await Promise.all([
    call('/api/pvp/act', { id: 'kadu', code: c2.data.code, token: c2.data.token, action: 'attack' }),
    call('/api/pvp/act', { id: 'monika', code: c2.data.code, token: j2.data.token, action: 'attack' }),
  ]);
  const st2 = await call('/api/pvp/state?code=' + c2.data.code + '&id=kadu');
  assert.strictEqual(st2.data.room.round, 2, 'ação simultânea perdida: ' + JSON.stringify(st2.data.room.log));
  console.log('concorrência ok');
  console.log('worker ok, sala:', code, 'vencedor:', st.data.room.winner);
  console.log('PVP_TEST_OK');
})().catch(e => { console.error(e); process.exit(1); });
