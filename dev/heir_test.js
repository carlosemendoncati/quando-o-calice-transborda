// Próxima geração jogável (ideia 10): oferta de herdeiro, herança, infância, guerra de sangue e linhagem de 3 gerações.
// Uso: node dev/heir_test.js [linhagens] [public/index.html]
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 30), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}; let logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.heir && typeof Sim.heir.offer === 'function', 'API Sim.heir');
const run = (seed, heir) => { logs = []; Sim.newLife({ seed, len: 20, heir }); Sim.start(); let g = 0; while (Sim.S && !Sim.S.dead && g++ < 400000) { const P = Sim.S.pending; if (P) Sim.resolve(Sim.autoChoice(P)); else Sim.tick(1); } return Sim.S; };
let offers = 0, g2 = 0, g3 = 0, kids = 0, inh = 0, child = 0, blood = 0, ends = 0, mem = 0;
for (let n = 0; n < N; n++) {
  let seed = 4400 + n * 53, S = run(seed), o = Sim.heir.offer();
  if (!o) continue; offers++; assert.strictEqual(o.g, 2); assert(o.line.length === 1 && o.line[0].n === S.name);
  if (o.kind === 'child') kids++;
  const parentSur = o.sur;
  // geração 2
  S = run(seed + 1, JSON.parse(JSON.stringify(o)));
  assert(S.heir && S.heir.g === 2, 'herdeiro aplicado'); g2++;
  assert.strictEqual(S.sur, parentSur, 'sobrenome herdado');
  assert(S.circuit >= o.circ, 'circuitos herdados');
  if (S.flags.heirOf === o.parent) inh++;
  if (logs.some(l => /의 이야기를 처음 들었다/.test(l))) child++;
  if (logs.some(l => l.startsWith('성배가 당신의 피를 알아보았다.'))) blood++;
  if (logs.some(l => /“그 사람의 눈이다.”/.test(l))) mem++;
  const o2 = Sim.heir.offer(); if (!o2) continue; assert.strictEqual(o2.g, 3); assert.strictEqual(o2.line.length, 2);
  S = run(seed + 2, o2); assert(S.heir.g === 3); g3++;
  assert.strictEqual(Sim.heir.offer(), null, 'não passa de 3 gerações');
  if (Sim.heir.view().lineEnd) ends++;
}
// pacote forjado ou quebrado não entra / é limitado
Sim.newLife({ seed: 1, len: 20, heir: { v: 1, g: 99, parent: 'x', sur: 'Y', circ: 50, wealth: 9999, hero: 'nao_existe', line: [] } });
assert.strictEqual(Sim.S.heir.g, 3); assert(Sim.S.circuit <= 5); assert(Sim.S.heir.wealth <= 60); assert.strictEqual(Sim.S.heir.hero, null);
Sim.newLife({ seed: 1, len: 20, heir: { v: 2 } }); assert(!Sim.S.heir, 'versão errada é ignorada');
Sim.newLife({ seed: 1, len: 20, heir: 'lixo' }); assert(!Sim.S.heir, 'lixo é ignorado');
// determinismo no nascimento: mesma semente e mesmo pacote dão o mesmo começo (o resto da vida já varia com o legado persistente)
const pk = { v: 1, g: 2, parent: 'A', sur: 'Kim', city: '', circ: 3, wealth: 10, line: [{ n: 'A', y: 2000, hero: '', out: 'dead' }] };
const snap = () => JSON.stringify([Sim.S.name, Sim.S.sur, Sim.S.circuit, Sim.S.wealth, Sim.S.city && Sim.S.city.n, Sim.S.st, Sim.S.heir]);
Sim.newLife({ seed: 777, len: 20, heir: pk }); const k1 = snap(); Sim.newLife({ seed: 777, len: 20, heir: pk }); assert.strictEqual(snap(), k1, 'nascimento idêntico');
console.log(`linhagens ${N} · ofertas ${offers} (filhos ${kids}) · 2ª geração ${g2} · 3ª geração ${g3} · herança marcada ${inh} · infância assombrada ${child} · guerra de sangue ${blood} · Servo que lembra ${mem} · fins de linhagem ${ends}`);
assert(offers > 0 && g2 > 0 && g3 > 0, 'há cadeias de gerações');
assert(child > 0 && blood > 0, 'infância e guerra reconhecem o sangue');
console.log('HEIR_TEST_OK');
