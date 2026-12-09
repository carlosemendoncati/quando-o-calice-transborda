// Expansão EXP1209: node dev/exp_test.js [vidas]
// Joga vidas preferindo as opções novas (conversa em combate, táticas, encontros entre mestres) e acusa erro, trava ou
// escolha que não resolve. No fim, verifica que cada peça nova apareceu pelo menos uma vez e que as traduções existem.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = src.indexOf('<script id="sim">') + 17, b = src.indexOf('</script>', a);
const N = +(process.argv[2] || 25);
let fail = 0; const bad = m => { fail++; if (fail < 30) console.log('FALHA', m); };
const mk = force => { const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; if (force) ctx.__FORCE_ALT = force;
  vm.createContext(ctx); vm.runInContext(src.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx, { filename: 'sim' });
  const Sim = ctx.Sim; Sim.setHooks(new Proxy({}, { get: () => () => {} })); return Sim; };
const NEWC = ['말을 건다', '소원을 묻는다', '상대 서번트에게 말한다', '도발한다', '거래를 제안한다', '간을 본다', '반격 태세', '지형을 이용한다'];
const NEWT = ['중립 지대', '붕대 감은 손', '낮의 거리', '도전장', '휴전 제안', '동맹의 밤', '다리 위의 언쟁', '옥상의 두 그림자', '모르는 번호', '영월 아래에서', '주인 없는 서번트의 질문', '회의가 끝난 뒤', '적 진영의 편지',
  '도서실의 기록', '양호실', '주인 잃은 서번트', '같은 반 학생', '대전표 앞에서'];
const seenC = {}, seenT = {}; let R = 1;
const rnd = () => (R = (R * 1103515245 + 12345) % 2147483648) / 2147483648;
const tot = { lives: 0, picks: 0, err: 0 };
for (const [force, n0] of (process.env.ONLY_MOON ? [['moon', 22500]] : [[null, 21000], [null, 21500], ['seraph', 22000], ['moon', 22500], ['apo', 23000]])) {
  const Sim = mk(force);
  for (let n = 0; n < N; n++) { const seed = n0 + n;
    try { Sim.newLife({ seed, len: 20 }); Sim.start(); let g = 0, idle = 0, lastSig = '';
      while (Sim.S && !Sim.S.dead && g++ < 600000) { const S = Sim.S; if (S.phase === 'epi' && S.epiDone) break;
        if (S.pending) { const d = S.pending; idle = 0;
          if (NEWT.includes(d.title)) seenT[d.title] = (seenT[d.title] || 0) + 1;
          const ok = (d.choices || []).map((c, i) => [c, i]).filter(([c]) => !c.off);
          if (!ok.length) { bad(`${force || 'natural'} ${seed}: escolha sem opção válida «${d.title}»`); break; }
          // prefere as opções novas; nos eventos novos sorteia entre todas
          const nw = ok.filter(([c]) => NEWC.includes(c.t)); let i;
          if (nw.length && rnd() < .6) i = nw[Math.floor(rnd() * nw.length)][1];
          else if (NEWT.includes(d.title) || d.title === '말을 건다') i = ok[Math.floor(rnd() * ok.length)][1];
          else i = Sim.autoChoice(d);
          const ct = d.choices[i] && d.choices[i].t; if (NEWC.includes(ct)) seenC[ct] = (seenC[ct] || 0) + 1;
          Sim.resolve(i); tot.picks++;
          if (Sim.S && Sim.S.pending === d) { bad(`${force || 'natural'} ${seed}: escolha não resolve «${d.title}» «${ct}»`); break; }
          continue; }
        if (S.phase === 'epi' && (S.epiEnd || S.over)) break;
        const sig = [S.phase, S.age, S.log.length, S.war && S.war.day, S.war && S.war.tod].join('|');
        if (sig === lastSig) { if (++idle > 4000) { const w = S.war || {};
            const fila = (w.queue || []).map(f => String(f).slice(0, 160)).join(' ## ');
            let dbg = ''; try { const q0 = w.queue[0]; const L0 = S.log.length, T0 = S.log[S.log.length - 1] && S.log[S.log.length - 1].t; if (q0) q0();
              const ff = Sim.S.war.pairs.filter(p => p.alive && p.master && !p.ally);
              dbg = ` · DEPOIS: batalha ${!!(Sim.S.war.battle && Sim.S.war.battle.e)} pend ${Sim.S.pending && Sim.S.pending.title} fila ${Sim.S.war.queue.length} log ${L0}->${Sim.S.log.length} último ${Sim.S.log[Sim.S.log.length - 1].t} · inimigos ${JSON.stringify(ff.map(p => ({ i: p.i, cls: p.cls, hp: p.hp, truce: p.truce, rogue: p.rogue, fk: p.fk, cx: p.cx })))} · fn ${JSON.stringify(Sim.S.war.fn || null).slice(0, 200)}`; } catch (e) { dbg = ' · ERRO ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | '); }
            console.log('DBG', dbg);
            bad(`${force || 'natural'} ${seed}: parado em ${sig} · fila ${(w.queue || []).length} · qt ${w.qt} · batalha ${!!(w.battle && w.battle.e)} · ended ${w.ended} · vivo ${w.heroAlive} · últimos: ${S.log.slice(-4).map(x => x.t).join(' / ')} · FILA: ${fila}`); break; } }
        else { idle = 0; lastSig = sig; }
        Sim.tick(1); }
      if (g >= 600000) bad(`${force || 'natural'} ${seed}: vida não terminou`);
      // nenhum valor estranho nas equipes
      if (Sim.S && Sim.S.war) for (const p of Sim.S.war.pairs || []) if (!(p.hp >= 0 && p.hp <= 100) || Number.isNaN(p.pw)) bad(`${seed}: equipe com hp/pw inválido`);
      tot.lives++;
    } catch (e) { tot.err++; bad(`${force || 'natural'} ${seed}: ${(e.stack || e).toString().split('\n').slice(0, 3).join(' | ')}`); } } }
console.log('opções novas:', JSON.stringify(seenC));
console.log('eventos novos:', JSON.stringify(seenT));
for (const c of NEWC) if (!seenC[c]) bad(`opção nunca usada: ${c}`);
const miss = NEWT.filter(t => !seenT[t]); if (miss.length) console.log('eventos que não apareceram nesta amostra:', miss.join(', '));
// traduções: toda frase nova da expansão está no x1208.js nos três idiomas
const X = fs.readFileSync(path.join(__dirname, '../public/assets/i18n/x1208.js'), 'utf8'), T = JSON.parse(X.slice(X.indexOf('})({') + 3, X.lastIndexOf(');')));
const TR = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp/tr.json'), 'utf8'));
for (const k of Object.keys(TR)) for (const L of ['en', 'pt', 'ja']) if (!T[L][k]) bad(`x1208 sem ${L}: ${k}`);
console.log(`vidas ${tot.lives} · escolhas ${tot.picks} · erros ${tot.err}`);
if (fail) { console.log('EXP_TEST_FAIL ' + fail); process.exit(1); } console.log('EXP_TEST_OK');
