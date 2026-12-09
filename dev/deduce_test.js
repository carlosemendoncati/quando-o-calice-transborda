// Identidade do Servo inimigo como investigação (ideia 7).
// Uso: node dev/deduce_test.js [vidas] [public/index.html]
// Vidas pares acertam (escolhem o verdadeiro); ímpares erram de propósito na primeira tentativa de cada equipe.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, H = Sim.H_BY, noop = () => {}, logs = [];
let nightGap = 0;   // nenhuma escolha de submenu pode deixar a noite passar sem o menu da noite (bug achado na ideia 8)
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.deduce && typeof Sim.deduce.view === 'function', 'API Sim.deduce');
const has = (h, c) => c.k === 'from' ? h.from === c.v : c.k === 'trait' ? (h.traits || []).includes(c.v) : c.k === 'stat' ? h.s[c.i] === c.v : c.k === 'relic' ? h.relic === c.v : c.k === 'art' ? h.art && h.art.d === c.v : false;
const hidden = h => (Sim.skillsOf(h) || []).some(x => x.n === '무관의 무예');

let clues = 0, badClue = 0, boards = 0, noTrue = 0, early = 0, autoBad = 0, right = 0, rightBad = 0, artPred = 0, wrong = 0, wrongBad = 0, cdBad = 0, missLog = 0, shake = 0;
for (let n = 0; n < N; n++) {
  const goRight = n % 2 === 0;
  Sim.newLife({ seed: 9700 + n * 53, len: 20 }); Sim.start(); logs.length = 0;
  let g = 0; const tried = new Set();
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war, P = S.pending;
    if (P) {
      const C = P.choices || [];
      const da = C.findIndex(c => c.t === '정체를 추리한다' && !c.off);
      if (da >= 0) { Sim.resolve(da); continue; }
      if (P.title === '누구의 정체를 추리할 것인가') { Sim.resolve(0); continue; }
      if (P.title === '정체를 추리한다' && C.length > 1) {
        boards++;
        // a equipe do quadro: a mais recente com pistas suficientes e sem recarga
        const p = w.pairs.find(q => q.dc && q.dc.length && !q.revealed && P.body.includes(Sim.cn(q)));
        if (!p) { Sim.resolve(C.length - 1); continue; }
        const need = hidden(H[p.hero]) ? 4 : 2;
        if (p.dc.length < need || p.dcCd >= w.day) early++;
        const names = C.slice(0, -1).map(c => c.t), ti = names.indexOf(H[p.hero].name);
        if (ti < 0) { noTrue++; Sim.resolve(C.length - 1); continue; }
        // a opção automática é a que bate com mais pistas
        const sc = nm => { const h = Object.values(H).find(x => x.name === nm && x.cls === H[p.hero].cls); return h ? p.dc.filter(c => has(h, c)).length : -1; };
        const ai = C.findIndex(c => c.auto), best = Math.max(...names.map(sc));
        if (ai < 0 || sc(C[ai].t) !== best) autoBad++;
        if (!goRight && !tried.has(p.i) && names.length > 1) {
          tried.add(p.i); const wi = names.findIndex((x, i) => i !== ti), wid = Object.values(H).find(x => x.name === names[wi] && x.cls === H[p.hero].cls).id;
          Sim.resolve(wi); wrong++;
          if (!(p.dcX || []).includes(wid) || p.dcCd !== w.day + 2 || p.dBad !== wid || p.revealed) wrongBad++;
          continue;
        }
        const k = p.dc.length; Sim.resolve(ti); right++;
        if (!p.revealed || !p.dOk) rightBad++;
        if (k >= 3 && p.artKnown) artPred++;
        continue;
      }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
  }
  const w = Sim.S.war;
  if (w && w.pairs) for (const p of w.pairs) {
    for (const c of p.dc || []) { clues++; if (!has(H[p.hero], c)) badClue++; }
    if ((p.dcX || []).includes(p.hero)) cdBad++;          // o verdadeiro nunca é descartado
  }
  { const D = logs.filter(l => /^제\d+일 · 밤$/.test(l)).map(l => +l.match(/\d+/)[0]); for (let i = 1; i < D.length; i++) if (D[i] > D[i - 1] + 1) { nightGap++; console.log("NOITE PULADA", n, D[i - 1], D[i]); } }
  for (const l of logs) { if (l.includes('대비책이 빗나갔다')) missLog++; if (l.includes('이름과 소원을 불렀다')) shake++; }
}
console.log(`vidas ${N} · pistas ${clues} (erradas ${badClue}) · quadros ${boards} · sem o verdadeiro ${noTrue} · antes da hora ${early} · automático fora do melhor ${autoBad}`);
console.log(`acertos ${right} (falhas ${rightBad}, FN previsto ${artPred}) · erros ${wrong} (falhas ${wrongBad}) · luta com nome errado ${missLog} · desejo abalado ${shake} · verdadeiro descartado ${cdBad}`);
assert(clues > 0 && badClue === 0, 'toda pista vem da ficha do Servo verdadeiro');
assert(boards > 0 && noTrue === 0, 'o verdadeiro sempre está entre os candidatos');
assert.strictEqual(early, 0, 'o quadro só abre com pistas suficientes e fora da recarga');
assert.strictEqual(autoBad, 0, 'a opção automática é a que bate com mais pistas');
assert(right > 0 && rightBad === 0, 'acertar revela o nome');
assert(wrong > 0 && wrongBad === 0, 'errar descarta o candidato, fecha o quadro por 2 dias e marca o nome errado');
assert(missLog > 0, 'lutar acreditando no nome errado custa o primeiro golpe');
assert(shake > 0, 'o nome certo abala o desejo no primeiro golpe');
assert.strictEqual(cdBad, 0);
assert.strictEqual(nightGap, 0, 'nenhuma noite pulada');
console.log('DEDUCE_TEST_OK');
