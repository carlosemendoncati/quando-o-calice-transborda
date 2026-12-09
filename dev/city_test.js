// Cidade como tabuleiro + guerra viva (ideias 1+2): mapa de 8 distritos, patrulha, território, jornal e sinais.
// Uso: node dev/city_test.js [vidas] [public/index.html]
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {};
const logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.city && typeof Sim.city.view === 'function', 'API Sim.city');

let wars = 0, patrols = 0, news = 0, shifts = 0, omens = 0, papers = 0, claimed = 0, battles = 0, maxDay = 0;
for (let n = 0; n < N; n++) {
  Sim.newLife({ seed: 9100 + n * 37, len: 20 }); Sim.start();
  let g = 0, seenWar = false, lastOwn = null, patrolNight = -1;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war;
    if (w && w.pairs && w.pairs.length && !w.ended) {
      const v = Sim.city.view();
      if (v) {
        if (!seenWar) { seenWar = true; wars++;
          assert.strictEqual(v.d.length, 8, '8 distritos');
          assert(v.d[0].grail, 'distrito 0 é o lugar do Graal');
          assert(v.d[v.base].own && v.d[v.base].own.me, 'o jogador começa dono do próprio distrito');
          v.d.forEach((d, i) => { assert(d.adj.every(j => v.d[j].adj.includes(i)), 'vizinhança simétrica ' + i); assert(d.ley >= 1 && d.ley <= 3); assert(d.n && typeof d.n === 'string'); });
          const m = Sim.city.map(); assert(w.pairs.every(p => p.cd != null && p.cd >= 1 && p.cd <= 7), 'todo par tem distrito');
          assert(m === Sim.city.map(), 'mapa é estável');
        }
        maxDay = Math.max(maxDay, v.day);
        // donos sempre válidos: eu, um par vivo, ou ninguém
        v.d.forEach(d => { if (d.own && !d.own.me) assert(w.pairs.find(p => p.i === d.own.i && p.alive), 'dono vivo'); });
        const own = JSON.stringify(v.d.map(d => d.own ? (d.own.me ? 'me' : d.own.i) : '-'));
        if (lastOwn && own !== lastOwn) shifts++; lastOwn = own;
        news = Math.max(news, v.news.length); if (v.omen) omens++;
      }
    }
    if (S.pending) {
      const P = S.pending, ix = (P.choices || []).findIndex(c => c.t === '구역을 순찰한다' && !c.off);
      // força a patrulha em metade das noites para exercitar o caminho do jogador
      if (ix >= 0 && w && w.day !== patrolNight && (w.day % 2 === 0)) {
        patrolNight = w.day; Sim.resolve(ix); patrols++;
        const P2 = Sim.S.pending; assert(P2 && /구역/.test(P2.title), 'abre a escolha do distrito');
        const m = Sim.city.map(), free = P2.choices.findIndex((c, i) => i < 8 && !c.off && m.d[i] && m.d[i].own == null);
        const pickI = free >= 0 ? free : P2.choices.findIndex((c, i) => i < 8 && !c.off);
        const before = m.d[pickI] && m.d[pickI].own;
        Sim.resolve(pickI);
        if (before == null) claimed++;
        continue;
      }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
    if (S.war && S.war.battle) battles++;
  }
  assert(Sim.S, 'vida terminou sem estado');
}
papers = logs.filter(l => l.startsWith('「전쟁 신문」')).length;
const terr = logs.filter(l => /결계 말뚝을 박았다/.test(l)).length;
console.log(`vidas ${N} · guerras ${wars} · patrulhas ${patrols} · distritos tomados ${claimed} · jornais ${papers} · mudanças de dono ${shifts} · noites com sinal ${omens} · maior dia ${maxDay} · cravadas ${terr}`);
assert(wars >= N * 0.8, 'quase toda vida chega à guerra');
assert(patrols > 0 && terr > 0, 'patrulha funciona');
assert(papers > wars, 'jornal sai nas manhãs');
assert(shifts > wars, 'o território muda durante a guerra');
console.log('CITY_TEST_OK');
