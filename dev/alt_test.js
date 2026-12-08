// Rotas raras (ALTW1208): node dev/alt_test.js [vidas por rota]
// Força cada rota (SE.RA.PH · 영월 · 대성배전쟁) e confere cidade, assentos, ritmo e fim. Sai com código 1 se algo falhar.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const N = +(process.argv[2] || 12);
const POOL = {
  seraph: ['nero','tamamo','emiya','gilgamesh','robin','lishuwen','lubu','drake','elizabeth','vlad','karna','gawain','cuchulainn','altera','nursery','arcueid'],
  moon: ['yamatotakeru','zhouyu','hiedanoare','kougasaburou','tamamoaria','zhaoyun','kishimojin'],
};
let fail = 0; const bad = m => { fail++; if (fail < 25) console.log('FALHA', m); };
function run(k, n0) {
  const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; ctx.__FORCE_ALT = k;
  vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
  const Sim = ctx.Sim, noop = () => {}; Sim.setHooks(new Proxy({}, { get: () => noop }));
  const st = { lives: 0, routed: 0, won: 0, dead: 0, err: 0, rd: [], seats: 0, brk: 0, pact: 0, rogues: 0, cities: {}, heroes: {} };
  for (let n = 0; n < N; n++) {
    const seed = n0 + n;
    try {
      Sim.newLife({ seed, len: 20 }); Sim.start(); let g = 0;
      const seen = { rogue: 0, maxPairs: 0, dup: null };
      while (Sim.S && !Sim.S.dead && g++ < 500000) {
        const S = Sim.S;
        if (S.war && S.war.alt && seen.dup === null) { const ids = S.war.pairs.map(p => p.hero).concat([S.hero]); seen.dup = new Set(ids).size !== ids.length; }
        if (S.war && S.war.alt && S.war.day >= 2 && S.war.tod === '밤' && S.war.heroAlive) seen.al2 = 1;
        if (S.war && S.war.alt) { seen.maxPairs = Math.max(seen.maxPairs, S.war.pairs.length); if (S.war.pairs.some(p => p.rogue)) seen.rogue = 1; }
        if (S.phase === 'epi') break;
        if (S.pending) { Sim.resolve(Sim.autoChoice(S.pending)); continue; }
        Sim.tick(1);
      }
      const S = Sim.S; st.lives++;
      if (!(S.alt && S.alt.on && S.alt.inv === 2)) { st.other = (st.other || 0) + 1; if (S.alt && S.alt.on && S.war && !S.war.alt) bad(`${k} seed ${seed}: rota aceita mas guerra sem rota`); continue; }
      st.routed++; const w = S.war; if (!w) continue; const A = w.alt;
      if (!A || A.k !== k) { bad(`${k} seed ${seed}: S.war.alt ausente`); continue; }
      st.cities[S.city.n] = (st.cities[S.city.n] || 0) + 1; st.heroes[S.hero] = (st.heroes[S.hero] || 0) + 1;
      if (S.flags.war === 'victor' || S.flags.war === 'shared') st.won++;
      if (S.dead) st.dead++;
      if (k === 'seraph') { st.rd.push(A.rd);
        if (S.phase === 'epi' && S.city.n === 'SE.RA.PH') bad(`seraph seed ${seed}: cidade não voltou depois da guerra`);
        if (A.rd > 7) bad(`seraph seed ${seed}: rodada ${A.rd}`);
        const others = w.pairs.filter(p => p.hero !== S.hero); if (others.some(p => !p.hero)) bad('seraph sem herói');
        if (others.filter(p => POOL.seraph.includes(p.hero)).length >= 3) st.seats++; }
      if (k === 'moon') { if (S.city.n !== '도쿄') bad(`moon seed ${seed}: cidade ${S.city.n}`); if (seen.rogue) st.rogues++; if (A.rgDone) st.pact++;
        if (w.pairs.filter(p => POOL.moon.includes(p.hero)).length >= 3) st.seats++; }
      if (k === 'apo') { if (S.city.n !== '트리파스') bad(`apo seed ${seed}: cidade ${S.city.n}`);
        if (seen.maxPairs < 13) bad(`apo seed ${seed}: só ${seen.maxPairs} pares`);
        const mine = w.pairs.filter(p => p.apoF === A.side).length, foe = w.pairs.filter(p => p.apoF && p.apoF !== A.side).length;
        if (mine < 6 || foe !== 7) bad(`apo seed ${seed}: facções ${mine}/${foe}`);
        if (A.brk) st.brk++; st.seats++;
        if (seen.dup) bad(`apo seed ${seed}: herói repetido na montagem`);
        // APOST1208: etapas na ordem planejada, sem pular as obrigatórias
        const ORD = ['invite','summon','setup','faction','council','garden','break','free'], L = (S.alt && S.alt.st) || [];
        for (let i = 1; i < L.length; i++) if (ORD.indexOf(L[i]) < ORD.indexOf(L[i - 1])) bad(`apo seed ${seed}: etapa fora de ordem ${L.join('>')}`);
        for (const k of ['invite','summon','setup','faction']) if (!L.includes(k)) bad(`apo seed ${seed}: faltou etapa ${k} (${L.join('>')})`);
        if (A.brk && !L.includes('break')) bad(`apo seed ${seed}: ruptura sem etapa`);
        if (A.garden && !L.includes('garden')) bad(`apo seed ${seed}: jardim sem etapa`);
        if (seen.al2 && !L.includes('council')) bad(`apo seed ${seed}: sem conselho (${L.join('>')})`);
        st.seq = st.seq || {}; st.seq[L.join('>')] = (st.seq[L.join('>')] || 0) + 1; }
    } catch (e) { st.err++; bad(`${k} seed ${seed}: ${(e.stack || e).toString().split('\n').slice(0, 4).join(' | ')}`); }
  }
  return st;
}
for (const [k, n0] of [['seraph', 7100], ['moon', 7200], ['apo', 7300]]) {
  const st = run(k, n0);
  const rdTxt = st.rd.length ? ' rodadas ' + st.rd.join(',') : '';
  console.log(`${k}: vidas ${st.lives} · na rota ${st.routed} · venceu ${st.won} · morreu ${st.dead} · assentos ok ${st.seats}${k === 'apo' ? ' · facções desfeitas ' + st.brk : ''}${k === 'moon' ? ' · com errantes ' + st.rogues + ' · pacto oferecido ' + st.pact : ''}${rdTxt} · outra rota ${st.other || 0} · erros ${st.err}`);
  console.log('   cidades', JSON.stringify(st.cities), 'servos', Object.keys(st.heroes).join(','));
  if (st.seq) console.log('   etapas', JSON.stringify(st.seq));
  if (st.routed < Math.ceil(st.lives * .5)) bad(`${k}: poucas vidas entraram na rota (${st.routed}/${st.lives})`);
}
// sem forçar: rota natural rara e sem erros
{ const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
  const Sim = ctx.Sim; Sim.setHooks(new Proxy({}, { get: () => () => {} })); let r = 0, e = 0;
  for (let n = 0; n < 40; n++) { try { Sim.newLife({ seed: 9100 + n, len: 20 }); Sim.start(); let g = 0;
    while (Sim.S && !Sim.S.dead && g++ < 500000) { const S = Sim.S; if (S.phase === 'epi') break; if (S.pending) { Sim.resolve(Sim.autoChoice(S.pending)); continue; } Sim.tick(1); }
    if (Sim.S.alt && Sim.S.alt.on) r++; } catch (x) { e++; bad('natural: ' + (x.stack || x).toString().split('\n').slice(0, 3).join(' | ')); } }
  console.log(`natural: 40 vidas · rotas raras ${r} · erros ${e}`); }
if (fail) { console.log(`ALT_TEST_FAIL ${fail}`); process.exit(1); }
console.log('ALT_TEST_OK');
