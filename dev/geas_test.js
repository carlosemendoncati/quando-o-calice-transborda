// Diplomacia com geas (ideia 5): oferta, aceite, vigência, fim, quebra com castigo e reputação.
// Uso: node dev/geas_test.js [vidas] [public/index.html]
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const N = +(process.argv[2] || 40), file = process.argv[3] || 'public/index.html';
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
const Sim = ctx.Sim, noop = () => {}, logs = [];
Sim.setHooks({ log: e => logs.push(String(e && typeof e === 'object' ? e.t : e)), decide: noop, change: noop, end: noop, save: noop, phase: noop, ach: noop, sfx: noop });
assert(Sim.geas && typeof Sim.geas.view === 'function', 'API Sim.geas');
let offers = 0, acc = 0, ref = 0, ends = 0, breaks = 0, pen = 0, active = 0;
const terms = new Set();
for (let n = 0; n < N; n++) {
  Sim.newLife({ seed: 6100 + n * 29, len: 20 }); Sim.start();
  let g = 0, lastOffer = -9, broke = false;
  while (Sim.S && !Sim.S.dead && g++ < 400000) {
    const S = Sim.S, w = S.war, P = S.pending;
    if (w && w.pairs) for (const p of w.pairs) if (p.alive && p.geas && p.geas.until >= w.day) { if(!p.truce){ console.log('SEM TRÉGUA', n, w.day, JSON.stringify({ally:p.ally,g:p.geas,tac:p.tac}), logs.slice(-6).join(' | ')); process.exit(1); } active++; }
    if (P) {
      const C = P.choices || [];
      if (P.title === '계약을 맺는다') {
        const bi = C.findIndex(c => /계약을 깨고 친다$/.test(c.t) && !c.off);
        if (bi >= 0 && !broke && n % 3 === 0) { broke = true; breaks++; const r0 = w.gRep || 0, h0 = S.st.health, sm0 = w.sm, e0 = w.exposure, hp0 = w.hp; Sim.resolve(bi);
          const w2 = Sim.S.war; assert.strictEqual(w2.gRep, r0 + 1, 'quebra derruba a reputação');
          if (Sim.S.st.health < h0 || w2.exposure > e0 || w2.sm < sm0 || w2.hp < hp0) pen++; continue; }
        const pi = C.findIndex(c => / 조$/.test(c.t) && !c.off); if (pi >= 0) { Sim.resolve(pi); continue; }
        Sim.resolve(C.length - 1); continue;
      }
      if (/조에게 내밀 조건$/.test(P.title)) {
        const ok = C.map((c, i) => i).filter(i => i < C.length - 1 && !C[i].off); const i = ok[(n + offers) % ok.length];
        offers++; terms.add(C[i].t); const k0 = logs.length; Sim.resolve(i);
        const L = logs.slice(k0).join('|'); if (/조건을 받아들였다/.test(L)) acc++; else if (/고개를 저었다/.test(L)) ref++;
        continue;
      }
      const gi = C.findIndex(c => c.t === '계약을 맺는다' && !c.off);
      if (gi >= 0 && w && w.day - lastOffer >= 2 && !w.battle) { lastOffer = w.day; Sim.resolve(gi); continue; }
      Sim.resolve(Sim.autoChoice(P));
    } else Sim.tick(1);
  }
}
ends = logs.filter(l => /와의 계약이 끝났다/.test(l)).length;
const gaps = logs.filter(l => l.startsWith('계약서에는')).length;
console.log(`vidas ${N} · ofertas ${offers} · aceitas ${acc} · recusadas ${ref} · termos ${terms.size} · contratos expirados ${ends} · quebras ${breaks} (com castigo ${pen}) · brechas usadas ${gaps} · noites-par sob contrato ${active}`);
assert(offers > 0 && acc > 0 && ref > 0, 'há aceites e recusas');
assert(terms.size >= 4, 'vários termos oferecidos');
assert(ends > 0, 'contratos expiram');
assert(breaks > 0 && pen === breaks, 'toda quebra cobra o castigo');
console.log('GEAS_TEST_OK');
