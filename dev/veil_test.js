// O véu durante a guerra (ideia 6): exposição pública, quatro limiares com cena e escolha, herança no pós-guerra.
// Uso: node dev/veil_test.js [vidas] [public/index.html]
// Cada vida escolhe um "estilo" de resposta às cenas (rodízio entre as opções), para que todas sejam exercidas.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.veil && typeof Sim.veil.view === 'function', 'API Sim.veil');

const SC = { '퍼지는 영상': 1, '감독관의 소환장': 2, '봉쇄': 3, '따라붙은 기자': 4 };
const TH = [25, 45, 65, 85];
const seen = { 1: 0, 2: 0, 3: 0, 4: 0 }, picked = {};
let wars = 0, feed = 0, order = 0, early = 0, noAuto = 0, dropBad = 0, drops = 0, cordTry = 0, cordBlock = 0, inherit = 0, inheritBad = 0, defyLow = 0, jrRise = 0, npHeat = [0, 0], npN = [0, 0];

for (let n = 0; n < N; n++) {
  const loud = n % 2 === 0;           // vidas "barulhentas": Fantasma Nobre sempre que possível
  Sim.newLife({ seed: 9300 + n * 41, len: 20 }); Sim.start(); logs.length = 0;
  let g = 0, seenWar = false, lastSeen = 0, wantCord = false, lastW = null;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war, P = S.pending;
    if (w && w.pairs && w.pairs.length && !seenWar) { seenWar = true; wars++; }
    if (P) {
      const C = P.choices || [];
      const st = C.length > 1 ? SC[P.title] : 0;
      if (st && w && w.vl) {
        seen[st]++;
        if (w !== lastW) { lastW = w; lastSeen = 0; }
        if (st !== lastSeen + 1) { order++; console.log('ORDEM', n, lastSeen, st, w.day); }
        lastSeen = st;
        // o limiar já foi atingido quando a cena abre (a Igreja desafiada baixa os dois últimos em 10)
        const th = TH[st - 1] - (st >= 3 && w.vl.church === 'defy' ? 10 : 0);
        if (w.vl.h < th) early++;
        if (st >= 3 && w.vl.church === 'defy' && w.vl.h < TH[st - 1]) defyLow++;
        if (!C.some(c => c.auto) || C.filter(c => !c.off).length < 2) noAuto++;
        const live = C.map((c, i) => [c, i]).filter(([c]) => !c.off);
        const [c, i] = live[(n + st) % live.length];
        picked[P.title + ' → ' + c.t] = (picked[P.title + ' → ' + c.t] || 0) + 1;
        const h0 = w.vl.h; Sim.resolve(i);
        if (/^(기억을 지운다|돈으로 입을 막는다|출두한다|협회와 거래한다|거처를 옮긴다|집행자와 맞선다)$/.test(c.t)) { drops++; if (!(w.vl.h < h0)) dropBad++; }
        if (st === 3) wantCord = true;
        continue;
      }
      // depois do cerco: tenta patrulhar o bairro isolado uma vez
      if (wantCord && w && w.cmap) {
        const cord = w.cmap.d.findIndex(d => d.cord >= w.day);
        if (cord < 0) wantCord = false;
        else {
          const pt = C.findIndex(c => c.t === '구역을 순찰한다' && !c.off);
          if (pt >= 0) { Sim.resolve(pt); continue; }
          if (P.title === '어느 구역을 돌 것인가') { cordTry++; wantCord = false; if (C[cord] && C[cord].off) cordBlock++; else console.log('CERCO', n, cord, JSON.stringify(C[cord])); Sim.resolve(C.length - 1); continue; }
        }
      }
      if (loud && P.battle && w && w.battle) {
        const np = C.findIndex(c => /^보구/.test(c.t) && !c.off);
        if (np >= 0) { Sim.resolve(np); continue; }
      }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
    if (w && w.vl && w.vl.jr && w.vl._t !== w.day) { w.vl._t = w.day; }
  }
  const S = Sim.S, w = S.war;
  if (w && w.vl) {
    feed += (w.vl.feed || []).length;
    npHeat[loud ? 0 : 1] += w.vl.feed.reduce((s, f) => s + f.x, 0); npN[loud ? 0 : 1] += w.vl.feed.length || 0;
    if (w.vl.jr) jrRise++;
  }
  if (S.flags && S.flags.warVeil != null && S.pw && S.pw.big && S.pw.big.veil) {
    inherit++; const v = S.pw.big.veil;
    if (!v.fromWar || !(v.w0 >= Math.round(8 + S.flags.warVeil * .6))) { inheritBad++; console.log('HERANÇA', n, S.flags.warVeil, JSON.stringify(v)); }
  }
}
console.log(`vidas ${N} · guerras ${wars} · registros de testemunha ${feed} · cenas ${JSON.stringify(seen)} · fora de ordem ${order} · antes do limiar ${early}`);
console.log(`quedas ${drops} (falhas ${dropBad}) · cerco tentado ${cordTry} bloqueado ${cordBlock} · herança ${inherit} (falhas ${inheritBad}) · igreja desafiada antecipou ${defyLow} · jornalista usado ${jrRise}`);
console.log(`calor médio por testemunho: barulhentas ${(npHeat[0] / Math.max(1, npN[0])).toFixed(1)} · automáticas ${(npHeat[1] / Math.max(1, npN[1])).toFixed(1)}`);
console.log(Object.entries(picked).map(([k, v]) => k + ' ×' + v).join('\n'));
assert(feed > 0, 'lutas deixam testemunhas');
assert(seen[1] > 0 && seen[2] > 0 && seen[3] > 0 && seen[4] > 0, 'os quatro limiares abrem cena');
assert.strictEqual(order, 0, 'as cenas vêm na ordem dos limiares');
assert.strictEqual(early, 0, 'nenhuma cena antes do limiar');
assert.strictEqual(noAuto, 0, 'toda cena tem escolha real e uma opção automática');
assert(drops > 0 && dropBad === 0, 'apagar, subornar, comparecer, negociar e fugir baixam o véu');
assert(cordTry > 0 && cordBlock === cordTry, 'o cerco policial impede a patrulha no bairro');
assert(inherit > 0 && inheritBad === 0, 'o véu do pós-guerra herda o da guerra');
console.log('VEIL_TEST_OK');
