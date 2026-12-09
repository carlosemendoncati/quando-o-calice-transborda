// Preparação longa (ideia 9): boatos da guerra, estudo dos rivais, oferta pelo catalisador (roubo/venda/saída), ritual com variáveis.
// Uso: node dev/prep_test.js [vidas] [public/index.html]
// Toda vida sabe da guerra (knowsCup) e recebe um catalisador um ano antes, para a oferta aparecer em poucas vidas.
// Quem vende e sai pode ainda ser chamado pela 'segunda guerra' do epílogo, anos depois (igual a recusar os selos).
// Perfis: 0 recusa · 1 vende e luta · 2 vende e sai · 3 automático. O ritual gira entre as quatro opções.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.prep && typeof Sim.prep.view === 'function', 'API Sim.prep');

const OFFER = '촉매를 사겠다는 사람', RIT = '의식';
const RIT_K = { '지금 부른다': '', '영맥 위에서': 'ley', '피를 더 바친다': 'blood', '보름을 기다린다': 'moon' };
let nightGap = 0, offers = 0, offerTwice = 0, rits = 0, ritTwice = 0, ritBad = 0, noAuto = 0, rum = 0, study = 0, studyHit = 0;
let kept = 0, stolen = 0, soldFight = 0, soldFightBad = 0, exited = 0, exitBad = 0, wars = 0, migr = 0, heatLog = 0;
const picked = {};

for (let n = 0; n < N; n++) {
  const prof = n % 4;
  Sim.newLife({ seed: 5100 + n * 41, len: 20 }); Sim.start(); logs.length = 0;
  Sim.S.flags.knowsCup = 1;
  if (n % 7 === 3) Sim.S.prep = 'lixo';   // save velho/corrompido
  let g = 0, nOffer = 0, nRit = 0, ritPick = null, given = false, offerPick = -1, wealth0 = 0, war = null, offerAge = -1, warAt = -1, relAtWar = null;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, P = S.pending;
    if (!given && S.phase === 'life' && S.warAge > 0 && S.warAge - S.age === 1) { given = true; S.relics = ['achilles']; }
    if (S.war && S.war.pairs && S.war.pairs.length && !war) { war = S.war; wars++; warAt = S.age; relAtWar = { relic: S.relic || null, n: (S.relics || []).length }; }
    if (P) {
      const C = P.choices || [], live = C.map((c, i) => [c, i]).filter(([c]) => !c.off);
      if (P.title === OFFER) { nOffer++; offers++; if (!C.some(c => c.auto) || live.length < 2) noAuto++;
        wealth0 = S.wealth || 0; offerAge = S.age; offerPick = prof === 3 ? -1 : prof;
        const i = offerPick < 0 ? Sim.autoChoice(P) : live[Math.min(offerPick, live.length - 1)][1];
        offerPick = { '거절하고 지킨다': 0, '팔고 촉매 없이 싸운다': 1, '팔고 전쟁에서 빠진다': 2 }[C[i].t]; picked[OFFER + ' → ' + C[i].t] = (picked[OFFER + ' → ' + C[i].t] || 0) + 1; Sim.resolve(i); continue; }
      if (P.title === RIT) { nRit++; rits++; if (!C.some(c => c.auto) || live.length < 4) noAuto++;
        const [c, i] = live[(n >> 2) % live.length]; ritPick = RIT_K[c.t]; picked[RIT + ' → ' + c.t] = (picked[RIT + ' → ' + c.t] || 0) + 1; Sim.resolve(i); continue; }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
  }
  const S = Sim.S, p = S.prep || {};
  if (n % 7 === 3 && typeof S.prep === 'object' && S.prep) migr++;
  if (nOffer > 1) offerTwice++; if (nRit > 1) ritTwice++;
  if (p.rum >= 3) rum++;
  if (p.study) { study++; if (logs.some(l => /지난 기록에서 본 이름/.test(l))) studyHit++; }
  if (logs.some(l => /이미 당신이 누구를 불렀는지/.test(l))) heatLog++;
  if (nRit && ritPick !== null && p.rit !== ritPick) ritBad++;
  if (nOffer) {
    if (offerPick === 0 || offerPick === -1) { if (p.heat === 2) kept++; else if (p.heat === 0) stolen++; }
    if (offerPick === 1) { soldFight++; if (!(p.sold === 1 && war && warAt === offerAge && relAtWar && !relAtWar.relic && relAtWar.n === 0)) { soldFightBad++; console.log('VENDA', n, p, !!war, S.relics); } }
    if (offerPick === 2) { exited++; if (!(p.sold === 2 && S.flags.soldCat && (!war || warAt > offerAge))) { exitBad++; console.log('SAÍDA', n, p, !!war, S.flags.war); } }
  }
  { const D = logs.filter(l => /^제\d+일 · 밤$/.test(l)).map(l => +l.match(/\d+/)[0]); for (let i = 1; i < D.length; i++) if (D[i] > D[i - 1] + 1) { nightGap++; console.log('NOITE PULADA', n, D[i - 1], D[i]); } }
}
console.log(`vidas ${N} · guerras ${wars} · boatos completos ${rum} · estudo ${study} (rival reconhecido ${studyHit}) · ofertas ${offers} (repetidas ${offerTwice}) · rituais ${rits} (repetidos ${ritTwice}, efeito errado ${ritBad})`);
console.log(`guardou ${kept} · roubado ${stolen} · vendeu e lutou ${soldFight} (erros ${soldFightBad}) · vendeu e saiu ${exited} (erros ${exitBad}) · calor no 1º dia ${heatLog} · saves refeitos ${migr}`);
console.log(Object.entries(picked).map(([k, v]) => k + ' ×' + v).join('\n'));
assert(rum > 0, 'os boatos chegam aos três estágios');
assert(study > 0 && studyHit > 0, 'o estudo reconhece um rival na guerra');
assert(offers > 0 && offerTwice === 0, 'a oferta aparece e só uma vez');
assert(rits > 0 && ritTwice === 0 && ritBad === 0, 'o ritual aparece uma vez e guarda a escolha');
assert.strictEqual(noAuto, 0, 'toda cena tem escolha real e uma opção automática');
assert(kept + stolen > 0, 'recusar leva a guardar ou perder o catalisador');
assert(soldFight > 0 && soldFightBad === 0, 'vender e lutar: guerra sem catalisador e com dinheiro');
assert(exited > 0 && exitBad === 0, 'vender e sair: nenhuma guerra nesta vida');
assert(heatLog > 0, 'catalisador disputado chama atenção');
assert(migr > 0, 'estado velho ou corrompido é refeito');
assert.strictEqual(nightGap, 0, 'nenhuma noite pulada');
console.log('PREP_TEST_OK');
