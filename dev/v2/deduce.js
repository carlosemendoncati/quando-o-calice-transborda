/* V2_1210:DEDUCE — ideia 7: a identidade do Servo inimigo como investigação.
     Junto com a informação (addIntel), cai às vezes uma PISTA tirada da ficha do Servo: lenda de origem, traço,
     uma estatística, o objeto que ele carrega, o jeito do Fantasma Nobre. Como as pistas vêm dos dados, valem para
     as 148 fichas sem texto escrito à mão. Com 2 pistas o quadro de dedução abre (ação da noite): o jogador escolhe
     entre o verdadeiro e até 3 candidatos da mesma classe que batem com parte das pistas.
     Acertar: nome verdadeiro, ponto fraco mais fácil, Fantasma Nobre previsto (com 3+ pistas) e o desejo abalado no
     1º golpe. Errar: o candidato some do quadro, o quadro fecha por 2 dias e a 1ª luta contra ele começa em −8.
     Quem tem 「무관의 무예」 esconde o nome: só deixa pista lutando, e o quadro pede 4. */
  const DC_W={from:3,trait:3,stat:3,relic:1,art:1};
  const DC_STAT=['근력','민첩','내구','마력','행운'];
  function dcOk(p){ return !!p&&!p.cx&&!p.revealed&&p.alive!==false&&!p.ally&&!!H_BY[p.hero]; }
  function dcNeed(p){ return mukan(H_BY[p.hero])?4:2; }
  function dcHas(h,c){ if(!h||!c) return false;
    if(c.k==='from') return h.from===c.v; if(c.k==='trait') return (h.traits||[]).includes(c.v);
    if(c.k==='stat') return (h.s||[])[c.i]===c.v; if(c.k==='relic') return h.relic===c.v; if(c.k==='art') return !!h.art&&h.art.d===c.v; return false; }
  function dcPool(th){ const L=[]; if(th.from) L.push({k:'from',v:th.from}); for(const x of th.traits||[]) L.push({k:'trait',v:x});
    (th.s||[]).forEach((v,i)=>L.push({k:'stat',i,v})); if(th.relic) L.push({k:'relic',v:th.relic}); if(th.art&&th.art.d) L.push({k:'art',v:th.art.d}); return L; }
  const dcKey=c=>c.k+':'+(c.i!=null?c.i+':':'')+c.v;
  function dcLine(c){ return c.k==='from'?`출전: ${c.v}`:c.k==='trait'?`성향: ${c.v}`:c.k==='stat'?`${DC_STAT[c.i]}: ${c.v}`:c.k==='relic'?`지닌 것: ${c.v}`:`보구의 기세: ${c.v}`; }
  // uma pista nova (as fortes só depois de duas fracas)
  function dcGain(p,why){ const th=H_BY[p.hero], have=p.dc||(p.dc=[]), ks=new Set(have.map(dcKey));
    const L=dcPool(th).filter(c=>!ks.has(dcKey(c))&&(have.length>=2||(c.k!=='relic'&&c.k!=='art'))); if(!L.length) return null;
    const c=wpick(L,c=>DC_W[c.k]||1); have.push(c);
    log(`${cn(p)}의 정체에 대한 단서 하나. ${dcLine(c)}.`,'war');
    if(have.length===dcNeed(p)&&!p.dcAsk){ p.dcAsk=1; log('단서가 모였다. 밤에 「정체를 추리한다」로 맞춰 볼 수 있다.','war'); }
    return c; }
  { const _dI0=addIntel; addIntel=function(t,g,why){ const r=_dI0.apply(this,arguments);
      try{ if(dcOk(t)&&g>=8&&W()&&W().heroAlive){ const hid=mukan(H_BY[t.hero]);
        if((!hid||why==='fight'||why==='raid')&&ch(Math.min(.55,g/60))) dcGain(t,why); } }catch(e){ try{ console.warn('deduce',e); }catch(_){} }
      return r; }; }
  // candidatos: o verdadeiro + até 3 da mesma classe que batem com alguma pista (os já descartados ficam de fora)
  function dcCands(p){ const th=H_BY[p.hero], C=p.dc||[], X=p.dcX||[];
    const pool=Object.values(H_BY).filter(h=>h&&h.id!==th.id&&h.cls===th.cls&&!(CLS[h.cls]&&CLS[h.cls].boss)&&!X.includes(h.id));
    const sc=h=>C.filter(c=>dcHas(h,c)).length;
    const r=ctyRng(ctyHash(String(S.seed)+':dc:'+p.i+':'+X.length));
    const dec=pool.map(h=>[h,sc(h),r()]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,3).map(x=>x[0]);
    while(dec.length<3){ const rest=pool.filter(h=>!dec.includes(h)); if(!rest.length) break; dec.push(rest[Math.floor(r()*rest.length)]); }
    return dec.concat([th]).map(h=>[h,r()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]); }
  function dcReady(){ const w=W(); return alivePairs().filter(p=>dcOk(p)&&(p.dc||[]).length>=dcNeed(p)&&!(p.dcCd>=w.day)); }
  function dcBoard(){ const w=W(), R=dcReady();
    if(!R.length) return nightBack();
    if(R.length>1) return decide({title:'누구의 정체를 추리할 것인가',body:'단서가 모인 조가 여럿이다.',war:true,choices:[...R.map(p=>({t:`${cn(p)}`,d:`단서 ${(p.dc||[]).length}개`,auto:true,f:()=>{ w.queue.unshift(()=>dcGuess(p)); return ''; }})),BACK]});
    return dcGuess(R[0]); }
  function dcGuess(p){ const w=W(), C=p.dc||[], L=dcCands(p), sc=h=>C.filter(c=>dcHas(h,c)).length, best=Math.max(...L.map(sc));
    const body=[`${cn(p)}에 대해 모은 단서다. 맞는 이름을 고른다. 틀린 이름을 믿고 싸우면 대가를 치른다.`].concat(C.map(c=>'· '+dcLine(c))).join('\n');
    let au=false;
    decide({title:'정체를 추리한다',body,war:true,choices:[...L.map(h=>{ const a=!au&&sc(h)===best; if(a) au=true;
        return {t:h.name,d:h.title,auto:a,f:()=>dcPick(p,h)}; }),BACK]}); }
  function dcPick(p,h){ const w=W(), th=H_BY[p.hero];
    w.queue.unshift(()=>nightBack());   // volta ao menu da MESMA noite: tira os passos da noite enfileirados pela escolha (antes ia para o fim da fila e a noite passava)
    if(h.id===th.id){ p.dOk=1; revealPair(p,'추리가 맞았다. '); if((p.dc||[]).length>=3&&!p.artKnown) revealArt(p,'이름을 알자 보구도 보였다. ');
      return `${th.name}. 이름이 맞는 순간 흩어진 단서가 한 줄로 이어졌다. 약점과 소원이 보이기 시작했다.`; }
    p.dcX=(p.dcX||[]).concat(h.id); p.dcCd=w.day+2; p.dBad=h.id;
    return `${h.name}라고 결론지었다. 그 전승에 맞춰 대비책을 세웠다.`; }
  // ação da noite
  { const _dA0=classActs; classActs=function(ch_){ const r=_dA0.apply(this,arguments); try{ const w=W();
      if(w.heroAlive&&!w.final&&!(w.halt>0)&&dcReady().length) ch_.push({t:'정체를 추리한다',d:'모은 단서로 상대 서번트의 진명을 맞춰 본다',chips:[{l:'맞히면 진명 · 약점',c:'up'},{l:'틀리면 첫 합 불리',c:'dn'}],f:()=>{ w.queue.unshift(()=>dcBoard()); }});   // submenu antes dos passos da noite (como master.js); nightBack os tira se o jogador volta
    }catch(e){} return r; }; }
  // na luta: o nome certo abala; o nome errado custa o primeiro golpe
  { const _dC0=clash; clash=function(bonus,kind){ try{ const b=W().battle, e=b&&b.e;
      if(b&&e&&!b._dcR){ b._dcR=1;
        if(e.dBad&&!e.revealed){ const g=H_BY[e.dBad]; e.dBad=null; log(`${g?g.name:'그 이름'}의 전승에 맞춰 세운 대비책이 빗나갔다. 상대는 전혀 다른 영웅이었다.`,'loss'); bonus=(bonus||0)-8; }
        else if(e.dOk&&!e.dShk&&e.master){ e.dShk=1; const th=H_BY[e.hero]; log(`당신은 ${th.name}의 이름과 소원을 불렀다. 상대의 칼끝이 한 번 흔들렸다.`,'war'); bonus=(bonus||0)+5; } }
    }catch(_){} return _dC0.call(this,bonus,kind); }; }
  // ponto fraco: quem sabe o nome mira melhor
  { const _dW0=weakStrike; weakStrike=function(){ const e=W().battle&&W().battle.e; if(!(e&&e.dOk)) return _dW0.apply(this,arguments);
      S.st.lore+=30; try{ return _dW0.apply(this,arguments); } finally{ S.st.lore-=30; } }; }
  function deduceView(){ const w=S&&S.war; if(!w||!w.pairs) return null;
    return {pairs:w.pairs.filter(p=>!p.cx&&((p.dc&&p.dc.length)||p.dOk||(p.dcX&&p.dcX.length))).map(p=>({n:cn(p),alive:!!p.alive,ok:!!p.dOk,hero:p.revealed?H_BY[p.hero].name:null,
      clues:(p.dc||[]).map(dcLine),wrong:(p.dcX||[]).map(id=>H_BY[id]?H_BY[id].name:id),need:dcNeed(p),hid:mukan(H_BY[p.hero])&&!p.revealed}))}; }
/* V2_1210:DEDUCE:END */
