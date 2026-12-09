// Mestre em combate (ideia 3): Mystic Code, posição, ser alvo, ferimentos e cicatrizes.
// Uso: node dev/master_test.js [vidas] [public/index.html]
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.master && typeof Sim.master.view === 'function', 'API Sim.master');
const MC = ['강화 예장 외투', '마탄 권총', '전이 부적', '축전 보석', '사역마의 눈'];
let scarMsg = 0, repos = 0, gaps = 0, wars = 0, picked = 0, posd = 0, tgt = 0, hits = 0, cares = 0, scars = 0, guns = 0, tals = 0;
const mcSeen = new Set();
for (let n = 0; n < N; n++) {
  Sim.newLife({ seed: 7300 + n * 41, len: 20 }); Sim.start();
  let g = 0, seenWar = false;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war;
    if (w && w.pairs && w.pairs.length && !seenWar) { seenWar = true; wars++; }
    const P = S.pending;
    if (P) {
      const C = P.choices || [];
      if (P.title === '예장을 고른다') { const i = n % 5; assert.strictEqual(C[i].t, MC[i]); picked++; Sim.resolve(i); mcSeen.add(Sim.S.war.mc); continue; }
      if (P.title === '싸움터에서 어디에 설 것인가') { posd++; Sim.resolve(n % 3); continue; }
      if (P.body === '상대 서번트가 마스터를 노린다.') { tgt++; if (n % 2 && S.st.health > 30) { Sim.resolve(1); continue; } }
      if (P.battle) { const gi = C.findIndex(c => c.t === '마탄 권총을 쏜다' && !c.off); if (gi >= 0) { guns++; Sim.resolve(gi); continue; }
        const ti = C.findIndex(c => c.t === '전이 부적으로 빠져나온다' && !c.off); if (ti >= 0 && w && w.hp < 40) { tals++; Sim.resolve(ti); continue; } }
      const pi = C.findIndex(c => c.t === '싸움터의 위치를 바꾼다'); if (pi >= 0 && w && w.posD !== w.day && w.day % 3 === 0) { w.posD = w.day; repos++; Sim.resolve(pi); continue; }
      const ci = C.findIndex(c => c.t === '상처를 돌본다' && !c.off); if (ci >= 0 && n % 2) { cares++; Sim.resolve(ci); continue; }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
    if (S.war && S.war.mc) { const v = Sim.master.view(); assert(v.mc && v.mc.n, 'view do Mystic Code'); }
  }
  { const D = logs.filter(l => /^제\d+일 · 밤$/.test(l)).map(l => +l.match(/\d+/)[0]); for (let i = 1; i < D.length; i++) if (D[i] > D[i - 1] + 1) gaps++; scarMsg += logs.filter(l => l.startsWith('상처가 아물었다.')).length; logs.length = 0; }
  hits += (Sim.S.mW || []).length; scars += (Sim.S.mScars || []).length;
}
console.log(`vidas ${N} · guerras ${wars} · escolhas de Mystic Code ${picked} (${mcSeen.size} tipos) · posições ${posd} · Mestre como alvo ${tgt} · ferimentos ${hits} · cuidados ${cares} · cicatrizes ${scars} · tiros ${guns} · fugas com o talismã ${tals} · trocas de posição ${repos} · dias pulados ${gaps}`);
assert(picked >= wars * 0.9 && posd >= picked, 'toda guerra começa com Mystic Code e posição');
assert.strictEqual(mcSeen.size, 5, 'os 5 Mystic Codes funcionam');
assert(tgt > 0 && hits > 0, 'o Mestre vira alvo e se fere');
assert(scars > 0 && cares > 0, 'ferimentos viram cicatrizes e podem ser tratados');
assert(guns > 0, 'a pistola dispara');
assert(scarMsg > 0, 'mensagem de cicatriz');
assert(repos > 0, 'troca de posição exercitada'); assert.strictEqual(gaps, 0, 'trocar de posição não pula dia');
console.log('MASTER_TEST_OK');
