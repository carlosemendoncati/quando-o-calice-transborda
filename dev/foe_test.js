// Inimigos com arquétipo e IA que aprende do histórico (ideia 4).
// Uso: node dev/foe_test.js [vidas] [public/index.html]
// Vidas pares jogam com vício fixo (sempre o ponto fraco, Fantasma Nobre cedo, recua ferido); ímpares no automático.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.foe && typeof Sim.foe.view === 'function', 'API Sim.foe');

const ARC_TXT = ['마스터 사냥꾼', '명예로운 결투가', '함정을 까는 겁쟁이', '소원에 미친 광신자', '시민을 지키는 자', '배신을 거듭하는 자'];
const CTR = { weak: '약점을 미리 가리고 있었다', early: '첫 합부터 보구를 기다리고 있었다', mono: '같은 수를 읽고 있었다', ret: '물러날 길목에 이미', ctr: '들어오는 척만 하고 멈췄다' };
const HAB = { weak: '약점만 노린다', early: '보구를 일찍 꺼낸다', mono: '같은 수를 되풀이한다', ret: '다치면 물러난다', ctr: '받아치기만 기다린다' };
const ctr = { habit: { weak: 0, early: 0, mono: 0, ret: 0, ctr: 0 }, auto: { weak: 0, early: 0, mono: 0, ret: 0, ctr: 0 } };
const arcs = new Set(); let wars = 0, intros = 0, traps = 0, spares = 0, learnedHab = 0, learnedAuto = 0, earlyBad = 0, arcMismatch = 0;
// a mesma regra do motor, recalculada aqui: o arquétipo não depende do rnd
const hash = s => { let h = 7; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const expect = p => { const r = hash((p.mname || '') + '#' + (p.i || 0)) % 100, t = p.fArcT;
  let x = t === 'hunter' ? 'mhunt' : t === 'proud' ? 'duel' : t === 'cunning' ? 'trap' : t === 'desperate' || t === 'reckless' ? 'zeal' : t === 'naive' ? 'guard' : (r < 50 ? 'trap' : 'guard');
  if ((t === 'cunning' || t === 'naive' || t === 'defensive') && r >= 88) x = 'turn'; return x; };

for (let n = 0; n < N; n++) {
  const habit = n % 2 === 0, K = habit ? 'habit' : 'auto';
  Sim.newLife({ seed: 8100 + n * 37, len: 20 }); Sim.start(); logs.length = 0;
  let g = 0, seenWar = false, li = 0;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war, P = S.pending;
    if (w && w.pairs && w.pairs.length && !seenWar) { seenWar = true; wars++; }
    if (P) {
      const C = P.choices || [];
      if (habit && P.battle && w && w.battle) {
        const rIdx = C.findIndex(c => c.t === '물러난다' && !c.off);
        if (rIdx >= 0 && w.hp < 40) { Sim.resolve(rIdx); continue; }
        const np = C.findIndex(c => /^보구/.test(c.t) && !c.off);
        if (np >= 0 && w.battle.round <= 2) { Sim.resolve(np); continue; }
        const ct = C.findIndex(c => c.t === '반격 태세' && !c.off); if (ct >= 0 && w.battle.round === 3) { Sim.resolve(ct); continue; }
        const wk = C.findIndex(c => c.t === '약점을 노린다' && !c.off);
        if (wk >= 0) { Sim.resolve(wk); continue; }
        const fr = C.findIndex(c => c.t === '정면으로 맞선다' && !c.off);
        if (fr >= 0) { Sim.resolve(fr); continue; }
      }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
    // cada reação é conferida no momento: o hábito correspondente já tem de estar lido
    for (; li < logs.length; li++) for (const k in CTR) if (k !== 'mono' && logs[li].includes(CTR[k])) { const v0 = Sim.foe.view(); if (!v0 || !v0.learned.includes(HAB[k])) { earlyBad++; console.log('SEM HÁBITO', n, k, logs[li]); } }
  }
  const w = Sim.S.war;
  if (w && w.pairs) for (const p of w.pairs) if (p.fArc) { arcs.add(p.fArc); if (p.fArc !== expect(p)) arcMismatch++; }
  for (const l of logs) {
    for (const k in CTR) if (l.includes(CTR[k])) ctr[K][k]++;
    if (/의 눈은 서번트가 아니라 당신을|정정당당하게 하자|한 걸음 뒤에 서 있었다|아무것도 상관없어|주변 창문부터 살폈다|악수를 청할 것 같은/.test(l)) intros++;
    if (l.includes('미리 깔아 둔 함정')) traps++;
    if (l.includes('다친 상대를 베는 건 결투가 아니야')) spares++;
  }
  const v = Sim.foe.view();
  if (v) { if (habit) learnedHab += v.learned.length; else learnedAuto += v.learned.length; }
}
const sum = o => Object.values(o).reduce((x, y) => x + y, 0);
console.log(`vidas ${N} · guerras ${wars} · arquétipos ${arcs.size} (${[...arcs].join(',')}) · apresentações ${intros} · armadilhas ${traps} · duelista poupou ${spares}`);
console.log(`reações (vício) ${JSON.stringify(ctr.habit)} · reações (automático) ${JSON.stringify(ctr.auto)} · hábitos lidos vício ${learnedHab} / automático ${learnedAuto}`);
assert.strictEqual(arcs.size, 6, 'os seis arquétipos aparecem');
assert.strictEqual(arcMismatch, 0, 'arquétipo vem do hash, não do rnd');
assert(intros > 0 && traps > 0, 'arquétipo aparece em fala e em efeito');
assert(ctr.habit.weak > 0 && ctr.habit.ret > 0 && ctr.habit.early > 0 && ctr.habit.ctr > 0, 'cada vício é punido');
assert(sum(ctr.habit) > sum(ctr.auto), 'quem repete o mesmo vício é mais punido');
assert(learnedHab > learnedAuto, 'o vício vira hábito lido');
assert.strictEqual(earlyBad, 0, 'nenhuma reação sem o hábito correspondente');
assert(ARC_TXT.length === 6);
console.log('FOE_TEST_OK');
