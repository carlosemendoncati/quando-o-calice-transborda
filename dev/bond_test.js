// Vínculo que vira poder (ideia 8): marcos de confiança, Fantasma Nobre que muda com o uso, lenda reescrita e descaso.
// Uso: node dev/bond_test.js [vidas] [public/index.html]
// As vidas se revezam em quatro perfis: confiança alta (marcos), descaso (confiança presa embaixo),
// Fantasma Nobre sempre que possível e automático. A confiança é empurrada direto no estado para que
// os marcos e o descaso aconteçam em poucas vidas; o resto é o motor jogando sozinho.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
let nightGap = 0;   // nenhuma escolha de submenu pode deixar a noite passar sem o menu da noite (bug achado na ideia 8)
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.bond && typeof Sim.bond.view === 'function', 'API Sim.bond');

const SC = { '등을 맡긴다': 1, '다시 쓰는 전설': 2, '보구의 결': 3 };
const seen = { 1: 0, 2: 0, 3: 0 }, picked = {};
let wars = 0, early = 0, noAuto = 0, order = 0, npWrong = 0, legKept = 0, legRise = 0, legBad = 0, negHit = [0, 0], negScene = 0, migr = 0, artUse = 0, flagged = 0;

for (let n = 0; n < N; n++) {
  const prof = ['high', 'cold', 'loud', 'auto'][n % 4];
  Sim.newLife({ seed: 9700 + n * 37, len: 20 }); Sim.start(); logs.length = 0;
  let g = 0, seenWar = false, lastW = null, pushed = -1;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war, P = S.pending;
    if (w && w.pairs && w.pairs.length && w.heroAlive && !w.ended) {
      if (!seenWar) { seenWar = true; wars++;
        // save antigo / corrompido: o módulo se refaz sem quebrar
        if (n % 5 === 0) { w.bd = 'lixo'; const v = Sim.bond.view(); if (v && v.n === 0 && !v.duo) migr++; } }
      if (pushed !== w.day) { pushed = w.day;
        if (prof === 'high') w.trust = Math.max(w.trust, w.day >= 5 ? 85 : 65);
        if (prof === 'cold') w.trust = Math.min(w.trust, 20); }
    }
    if (P) {
      const C = P.choices || [], st = C.length > 1 ? SC[P.title] : 0;
      if (st && w && w.bd) {
        seen[st]++; const d = w.bd;
        if (w !== lastW) lastW = w;
        if (d.neg > 0 && st !== 3) negScene++;
        if (st === 1 && w.trust < 60) early++;
        if (st === 2 && (w.trust < 80 || !d.m1)) { early++; order++; }
        if (st === 3) { if (d.n < 3 || d.g === d.k) early++;
          const want = d.g > d.k ? '방벽으로 굳힌다' : '처형으로 굳힌다'; if (!C.some(c => c.t === want)) { npWrong++; console.log('NP', n, d.g, d.k, C.map(c => c.t)); } }
        if (!C.some(c => c.auto) || C.filter(c => !c.off).length < 2) noAuto++;
        // perfil alto: reescreve a lenda; as outras escolhas giram
        const live = C.map((c, i) => [c, i]).filter(([c]) => !c.off);
        let k = (n + st) % live.length; if (st === 2 && prof === 'high') k = live.findIndex(([c]) => c.t === '다른 끝을 고른다');
        if (st === 3) k = 0;
        const [c, i] = live[k]; picked[P.title + ' → ' + c.t] = (picked[P.title + ' → ' + c.t] || 0) + 1;
        Sim.resolve(i); continue;
      }
      if ((prof === 'loud' || prof === 'high') && P.battle && w && w.battle) {
        const np = C.findIndex(c => /^보구/.test(c.t) && !c.off);
        if (np >= 0) { artUse++; Sim.resolve(np); continue; }
      }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
    // lenda reescrita: na primeira queda o Servo fica de pé
    if (w && w.bd && w.bd.legUsed && !w.bd._seen) { w.bd._seen = 1; legRise++; if (!(logs.some(l => /다시 쓴 이야기/.test(l)))) legBad++; }
  }
  { const D = logs.filter(l => /^제\d+일 · 밤$/.test(l)).map(l => +l.match(/\d+/)[0]); for (let i = 1; i < D.length; i++) if (D[i] > D[i - 1] + 1) { nightGap++; console.log("NOITE PULADA", n, D[i - 1], D[i]); } }
  const S = Sim.S, w = S.war;
  if (w && w.bd) {
    if (w.bd.leg) legKept++;
    if (prof === 'cold') { if (w.bd.neg >= 1) negHit[0]++; if (w.bd.neg >= 2) negHit[1]++; }
  }
  if (S.flags && (S.flags.bdDuo || S.flags.bdNP || S.flags.bdLegend || S.flags.bdWish)) flagged++;
}
console.log(`vidas ${N} · guerras ${wars} · cenas ${JSON.stringify(seen)} · antes da hora ${early} · fora de ordem ${order} · NP fora do uso ${npWrong}`);
console.log(`lenda escolhida ${legKept} · levantou ${legRise} (sem aviso ${legBad}) · descaso: autonomia ${negHit[0]} recusa ${negHit[1]} · marco durante descaso ${negScene} · saves refeitos ${migr} · usos de NP forçados ${artUse} · vidas com memória ${flagged}`);
console.log(Object.entries(picked).map(([k, v]) => k + ' ×' + v).join('\n'));
assert(seen[1] > 0 && seen[2] > 0 && seen[3] > 0, 'os três marcos abrem cena');
assert.strictEqual(early, 0, 'nenhum marco antes da hora');
assert.strictEqual(order, 0, 'a lenda só depois do primeiro marco');
assert.strictEqual(npWrong, 0, 'o Fantasma Nobre muda conforme o uso dominante');
assert.strictEqual(noAuto, 0, 'toda cena tem escolha real e uma opção automática');
assert(legKept > 0 && legBad === 0, 'a lenda reescrita avisa quando salva o Servo');
assert(negHit[0] > 0 && negHit[1] > 0, 'descaso abre autonomia e depois recusa');
assert.strictEqual(negScene, 0, 'nenhum marco de vínculo durante o descaso');
assert(migr > 0, 'estado velho ou corrompido é refeito');
assert(flagged > 0, 'o que a dupla virou fica nas flags da vida');

assert.strictEqual(nightGap, 0, 'nenhuma noite pulada');
// unidade: os bônus trocam, não só somam
{
  const v = (f) => { Sim.newLife({ seed: 4242, len: 20 }); Sim.start(); let k = 0; while (Sim.S && !(Sim.S.war && Sim.S.war.pairs && Sim.S.war.pairs.length) && k++ < 200000) { if (Sim.S.pending) Sim.resolve(Sim.autoChoice(Sim.S.pending)); else Sim.tick(1); } return Sim.S && Sim.S.war; };
  const w = v(); assert(w, 'chegou à guerra');
  w.bd = { duo: 'combo' }; assert.strictEqual(Sim.bond.view().duo, '연계');
  w.bd = { np: 'exec', n: 3, g: 0, k: 3 }; assert.strictEqual(Sim.bond.view().np, '처형의 보구');
  w.bd = { neg: 9 }; assert.strictEqual(Sim.bond.view().neg, '명령 거부', 'neg limitado a 2');
  // ascensão pela confiança: 60 → 2, 80 → 3, lenda reescrita → 3; nunca volta atrás
  w.bd = {}; w.trust = 40; assert.strictEqual(Sim.bond.view().asc, 1);
  w.trust = 65; assert.strictEqual(Sim.bond.view().asc, 2);
  w.trust = 85; assert.strictEqual(Sim.bond.view().asc, 3);
  w.bd = { asc: 3 }; w.trust = 10; assert.strictEqual(Sim.bond.view().asc, 3, 'a ascensão não regride');
  w.bd = { leg: 1 }; w.trust = 50; assert.strictEqual(Sim.bond.view().asc, 3, 'lenda reescrita = último estágio');
}
console.log('BOND_TEST_OK');
