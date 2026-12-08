// Fluxo sem travas: node dev/flow_test.js [vidas]
// Roda vidas naturais e cada rota rara, e acusa: vida que não termina, escolha que não resolve, escolha sem opção válida,
// muitos ticks seguidos sem nada acontecer (pausa indevida) e guerra que passa da duração.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const N = +(process.argv[2] || 20), GAP = 4000;
let fail = 0; const bad = m => { fail++; if (fail < 30) console.log('FALHA', m); };
const mk = force => { const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; if (force) ctx.__FORCE_ALT = force;
  vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
  const Sim = ctx.Sim; Sim.setHooks(new Proxy({}, { get: () => () => {} })); return Sim; };
const tot = { lives: 0, wars: 0, gapMax: 0, gapAt: '', maxDay: 0, picks: 0, err: 0 };
for (const [force, n0] of [[null, 11000], ['seraph', 11500], ['moon', 11600], ['apo', 11700]]) {
  const Sim = mk(force);
  for (let n = 0; n < N; n++) { const seed = n0 + n;
    try { Sim.newLife({ seed, len: 20 }); Sim.start(); let g = 0, idle = 0, lastSig = '', war = false;
      while (Sim.S && !Sim.S.dead && g++ < 600000) { const S = Sim.S; if (S.phase === 'epi' && S.epiDone) break;
        if (S.war && S.phase === 'war') { war = true; tot.maxDay = Math.max(tot.maxDay, S.war.day || 0);
          const lim = S.war.fk ? 22 : S.war.alt && S.war.alt.k === 'apo' ? 22 : 15;   /* Strange Fake acaba com ≤4 vivos ou no dia 21 */ if ((S.war.day || 0) > lim) { bad(`${force || 'natural'} ${seed}: guerra no dia ${S.war.day}`); break; } }
        if (S.pending) { const d = S.pending; idle = 0;
          if (!d.choices || !d.choices.some(c => !c.off)) { bad(`${force || 'natural'} ${seed}: escolha sem opção válida «${d.title}»`); break; }
          const i = Sim.autoChoice(d); Sim.resolve(i); tot.picks++;
          if (Sim.S && Sim.S.pending === d) { bad(`${force || 'natural'} ${seed}: escolha não resolve «${d.title}» opção ${i}`); break; }
          continue; }
        if (S.phase === 'epi' && (S.epiEnd || S.over)) break;
        const sig = [S.phase, S.age, S.log.length, S.war && S.war.day, S.war && S.war.tod].join('|');
        if (sig === lastSig) { if (++idle > tot.gapMax) { tot.gapMax = idle; tot.gapAt = `${force || 'natural'} ${seed} ${sig}`; } if (idle > GAP) { bad(`${force || 'natural'} ${seed}: ${idle} ticks parado em ${sig}`); break; } } else { idle = 0; lastSig = sig; }
        Sim.tick(1); }
      if (g >= 600000) bad(`${force || 'natural'} ${seed}: vida não terminou (${Sim.S.phase})`);
      tot.lives++; if (war) tot.wars++;
    } catch (e) { tot.err++; bad(`${force || 'natural'} ${seed}: ${(e.stack || e).toString().split('\n').slice(0, 3).join(' | ')}`); } } }
console.log(`vidas ${tot.lives} · guerras ${tot.wars} · escolhas ${tot.picks} · maior pausa ${tot.gapMax} ticks (${tot.gapAt}) · maior dia ${tot.maxDay} · erros ${tot.err}`);
if (fail) { console.log('FLOW_TEST_FAIL ' + fail); process.exit(1); } console.log('FLOW_TEST_OK');
