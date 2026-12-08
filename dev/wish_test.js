// Finais de desejo (WISHEV1208): node dev/wish_test.js
// Para cada Servo com evento: força o Servo, leva a vida até a guerra, dispara o evento e escolhe (alternando com/sem mestre).
// Confere: texto da escolha no registro, bandeira do desfecho, guerra encerrada sem erro, rival existente.
const fs = require('fs'), vm = require('vm'), path = require('path');
let src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
let code = src.slice(a, b).replace('  function wishEvent(h,shared){', '  globalThis.__wishEvent=(...x)=>wishEvent(...x); globalThis.__WISH_EV=WISH_EV;\n  function wishEvent(h,shared){');
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(code + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, fx = []; Sim.setHooks(new Proxy({}, { get: (t, k) => k === 'fx' ? (f => fx.push(f)) : () => {} }));
const E = ctx.__WISH_EV; let fail = 0, ok = 0, k = 0; const bad = m => { fail++; if (fail < 20) console.log('FALHA', m); };
for (const id of Object.keys(E)) {
  try {
    ctx.__FORCE_HERO = id; Sim.newLife({ seed: 31000 + k, len: 20 }); Sim.start(); let g = 0;
    while (Sim.S && !Sim.S.dead && g++ < 400000) { const S = Sim.S; if (S.phase === 'war' && S.war && S.war.day >= 1 && !S.pending) break; if (S.phase === 'epi') break; if (S.pending) { Sim.resolve(Sim.autoChoice(S.pending)); continue; } Sim.tick(1); }
    const S = Sim.S; if (!S.war || S.phase !== 'war') { k++; continue; }   // a vida não chegou à guerra (morte, recusa): pula
    if (S.hero !== id) { k++; continue; }   // outra rota trocou o Servo
    ctx.__wishEvent(Sim.H_BY[id], null);
    const d = S.pending; if (!d || d.choices.length !== 2) { bad(`${id}: escolha não abriu`); continue; }
    const pick = k % 2; Sim.resolve(pick);
    const txt = pick ? E[id].s : E[id].w, L = S.log.map(e => e.t);
    if (!L.includes(txt)) bad(`${id}: texto do desfecho não registrado`);
    if (S.flags.wishEv !== id || S.flags.wishEnd !== (pick ? 'alone' : 'with')) bad(`${id}: bandeira ${S.flags.wishEv}/${S.flags.wishEnd}`);
    let h = 0; while (Sim.S && Sim.S.pending && h++ < 20) Sim.resolve(Sim.autoChoice(Sim.S.pending));
    if (E[id].r && !Sim.H_BY[E[id].r]) bad(`${id}: rival inexistente`);
    ok++; k++;
  } catch (e) { bad(`${id}: ${(e.stack || e).toString().split('\n').slice(0, 3).join(' | ')}`); k++; }
}
console.log(`eventos ${Object.keys(E).length} · testados ${ok} · falhas ${fail}`);
if (fail || ok < Object.keys(E).length * 0.6) { console.log('WISH_TEST_FAIL'); process.exit(1); } console.log('WISH_TEST_OK');
