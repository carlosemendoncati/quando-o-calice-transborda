// MPFIX1209: correções da Guerra Fiel a partir de dois relatórios de vida (12-09).
//  1) nada de guerra falsa (Silver Valley) no multiplayer — os jogadores ficam na mesma cidade
//  2) quem perde a noite decisiva para outro jogador sai da guerra ali (não segue até o dia 21)
//  3) quem vence a noite decisiva vê a vitória narrada, e as baixas de outros jogadores dizem de quem é a equipe
//  4) golpes que chegam na barreira da noite ficam registrados na noite
// uso: node dev/mpfix_test.js
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const SCRIPT = new vm.Script(src.slice(a, b) + '\n;globalThis.Sim=Sim;', { filename: 'sim' });
function newSim(force) {
  const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
  if (force) Object.assign(ctx, force);
  vm.createContext(ctx); SCRIPT.runInContext(ctx);
  const noop = () => {}; ctx.Sim.setHooks(new Proxy({}, { get: () => noop }));
  return ctx.Sim;
}
const run = (Sim, until, max = 200000) => { for (let k = 0; k < max && !until(); k++) { if (Sim.S.dead) return; if (Sim.mp.wait()) return; if (Sim.S.pending) Sim.resolve(Sim.autoChoice(Sim.S.pending)); else Sim.tick(1); } };
const CITY = '요코하마', YEAR = 1999;

// 1) guerra falsa forçada: fora do multiplayer acontece, dentro dele não
{ let seen = 0;
  for (let i = 0; i < 6; i++) {
    const solo = newSim({ __FORCE_FAKE: true }); solo.newLife({ seed: 500 + i, len: 20, city: CITY }); solo.start();
    run(solo, () => solo.S.fake); if (solo.S.fake && solo.S.fake.on) seen++;
    const mp = newSim({ __FORCE_FAKE: true }); mp.mp.on({ host: true, seat: 0, code: 'T' + i }); mp.newLife({ seed: 500 + i, len: 20, city: CITY, warYear: YEAR }); mp.start();
    run(mp, () => mp.S.phase === 'war' && mp.S.war);
    if (mp.S.dead) continue;
    assert.ok(!mp.S.fake || !mp.S.fake.on, 'guerra falsa no multiplayer (semente ' + (500 + i) + ')');
    assert.strictEqual(mp.S.city.n, CITY, 'cidade da sala');
  }
  assert.ok(seen > 0, 'controle: a guerra falsa forçada acontece fora do multiplayer');
  console.log('ok 1: sem Silver Valley na Guerra Fiel (controle solo: ' + seen + ')'); }

// motor numa Guerra Fiel com um único outro humano (assento 2), parado na barreira da noite
function toNight(seed) {
  for (let s = seed; s < seed + 40; s++) {
    const Sim = newSim(); Sim.mp.on({ host: true, seat: 0, code: 'F' + s }); Sim.newLife({ seed: s, len: 20, city: CITY, warYear: YEAR }); Sim.start();
    run(Sim, () => false); const w0 = Sim.mp.wait(); if (!w0 || w0.at !== 'roster') continue;
    const S = Sim.S, me = Sim.mp.me();
    Sim.mp.seat(1);
    assert.ok(Sim.mp.pass({ at: 'roster', day: 0, k: 1, aiSeat: 1, seats: [
      { id: 1, kind: 'h', hero: me.hero, cls: me.cls, mname: S.name, hp: 100, alive: true },
      { id: 2, kind: 'h', hero: S.hero === 'kintoki' ? 'heracles' : 'kintoki', cls: 'berserker', mname: '기무라 나오키', sex: 'm', pw: 70, hp: 100, alive: true }] }));
    run(Sim, () => false); const w1 = Sim.mp.wait(); if (!w1 || w1.at !== 'night' || !S.war.heroAlive || S.dead) continue;
    return Sim;
  }
  throw new Error('nenhuma semente chegou à primeira noite');
}
const other = Sim => Sim.S.war.pairs.find(p => p.mpH);
const night = (Sim, mine, his, hits) => { const S = Sim.S, d = Sim.mp.wait().day, o = other(Sim);
  return Sim.mp.pass({ at: 'night', day: d, k: 2 + d, aiSeat: 1, hits, notes: [],
    seats: [Object.assign({ id: 1, kind: 'h', hero: S.hero, hp: S.war.hp, alive: true, master: true }, mine),
            Object.assign({ id: 2, kind: 'h', hero: o.hero, cls: o.cls, mname: o.mname, hp: o.hp, alive: true, master: true }, his)] }); };
const logsSince = (Sim, n) => (Sim.S.log || []).slice(n).map(e => String(e.t || ''));

// 2) perdi a noite decisiva: a guerra acaba ali
{ const seen = { morreu: 0, epi: 0 };
  for (let seed = 9100; seed < 9100 + 40 * 12 && (seen.epi < 2 || seen.morreu < 1); seed += 40) {
    const Sim = toNight(seed), S = Sim.S, n0 = S.log.length, d0 = S.war.day;
    if (S.hero === 'heracles') continue;   // revive uma vez: outro caminho
    assert.ok(night(Sim, { alive: false, hp: 0 }, { hp: 90 }, [{ to: 1, by: 2, dhp: -100, died: 1, fin: 1 }]));
    run(Sim, () => S.phase !== 'war', 4000);
    const L = logsSince(Sim, n0);
    assert.ok(L.some(t => t.startsWith('결전의 밤, 다른 플레이어 기무라 나오키의')), 'encontro final registrado');
    assert.ok(S.dead || (S.phase !== 'war' && S.war.ended), 'a guerra terminou para quem perdeu a noite decisiva');
    assert.ok(S.dead || ['lost', 'dead'].includes(S.flags.war), 'resultado de derrota: ' + S.flags.war);
    assert.strictEqual(S.war.day, d0, 'sem dias depois da derrota');
    if (!S.dead) assert.ok(L.some(t => t.startsWith('감독관의 통지: 의식 종료.')), 'o supervisor anuncia quem ficou com o Graal');
    seen[S.dead ? 'morreu' : 'epi']++; }
  assert.ok(seen.epi > 0, 'caminho em que o Mestre sobrevive à derrota');
  console.log('ok 2: derrota na noite decisiva encerra a guerra (epílogo ' + seen.epi + ' · morreu ' + seen.morreu + ')'); }

// 3) venci a noite decisiva: narrada uma vez, sem o aviso genérico de "Berserker eliminada"
{ const Sim = toNight(9300), S = Sim.S, n0 = S.log.length;
  assert.ok(night(Sim, {}, { alive: false, hp: 0, by: 1, why: '결전의 밤에 쓰러졌다' }, [{ to: 1, by: 2, dhp: 0, fin: 1 }]));
  const L = logsSince(Sim, n0);
  assert.ok(L.includes('결전의 밤, 다른 플레이어 기무라 나오키의 버서커 조를 쓰러뜨렸다.'), 'vitória narrada: ' + L.join(' | '));
  assert.ok(!L.some(t => t === '감독관의 통지: 버서커 조 탈락.'), 'aviso ambíguo de classe');
  assert.ok(!L.some(t => t.endsWith('와 마주쳤다.')), 'não repete o encontro depois da vitória');
  console.log('ok 3: vitória na noite decisiva narrada'); }

// 4) golpe de outro jogador fora da noite final: registrado na noite, com o nome da equipe
{ const Sim = toNight(9500), S = Sim.S, n0 = S.log.length;
  assert.ok(night(Sim, { hp: Math.max(1, S.war.hp - 30) }, {}, [{ to: 1, by: 2, dhp: -30 }]));
  const E = (S.log || []).slice(n0), hit = E.find(e => String(e.t).includes('조가 우리를 노렸다'));
  assert.ok(hit, 'golpe registrado');
  assert.strictEqual(S.war.tod, '밤', 'a barreira da noite marca a noite');
  if ('tod' in hit) assert.strictEqual(hit.tod, '밤', 'golpe aparece na noite');
  // baixa comum de outro jogador: diz de quem é a equipe
  const n1 = S.log.length; run(Sim, () => false); if (Sim.mp.wait() && Sim.mp.wait().at === 'night' && !S.dead && S.war.heroAlive) {
    assert.ok(night(Sim, {}, { alive: false, hp: 0, by: 1 }, []));
    const L = logsSince(Sim, n1);
    assert.ok(L.includes('감독관의 통지: 다른 플레이어 기무라 나오키의 버서커 조 탈락.'), 'baixa com o nome do jogador: ' + L.join(' | ')); }
  console.log('ok 4: golpes na noite e baixas com o nome do jogador'); }
console.log('MPFIX_TEST_OK');
