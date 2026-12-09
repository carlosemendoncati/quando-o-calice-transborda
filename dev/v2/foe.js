  /* ── ideia 4: Mestres inimigos com arquétipo e IA que aprende do histórico do jogador ──
     Arquétipo: vem do tac do par + hash do nome (não gasta o rnd, então replays e sementes antigas não mudam de rumo).
     Aprendizado: S.war.hab guarda o que o jogador FEZ em lutas anteriores. A leitura usa só o histórico,
     nunca a escolha atual, e só vale para quem já lutou com você (2ª luta em diante) ou ouviu boatos (dia 6+). */
  const FOE_ARC={ mhunt:'마스터 사냥꾼', duel:'명예로운 결투가', trap:'함정을 까는 겁쟁이', zeal:'소원에 미친 광신자', guard:'시민을 지키는 자', turn:'배신을 거듭하는 자' };
  const FOE_HAB={ weak:'약점만 노린다', early:'보구를 일찍 꺼낸다', mono:'같은 수를 되풀이한다', ret:'다치면 물러난다', ctr:'받아치기만 기다린다' };
  function foeHash(s){ let h=7; s=String(s||''); for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h; }
  function foeArc(p){ if(!p||p.mpH||p.cx) return null; if(p.fArc) return p.fArc;
    const r=foeHash((p.mname||'')+'#'+(p.i||0))%100, t=p.tac;
    let a= t==='hunter'?'mhunt' : t==='proud'?'duel' : t==='cunning'?'trap' : t==='desperate'||t==='reckless'?'zeal' : t==='naive'?'guard' : (r<50?'trap':'guard');
    if((t==='cunning'||t==='naive'||t==='defensive')&&r>=88) a='turn';
    p.fArcT=t; return (p.fArc=a); }
  function foeHab(){ const w=W(); return w.hab||(w.hab={k:{round:0,magic:0,burst:0,weak:0,art:0,ctr:0},early:0,ret:0,n:0}); }
  // quem pode ler os hábitos: já lutou antes com você ou a guerra já correu boatos; o fanático não estuda ninguém
  function foeReads(e){ const w=W(); if(!e||!e.master||e.ally||e.mpH||e.cx) return false; if(foeArc(e)==='zeal') return false; return (e.fMet||0)>=2||w.day>=6; }
  function foeLearned(){ const H=foeHab(), K=H.k, n=H.n, out={};
    if(K.weak>=3) out.weak=1;
    if(H.early>=2) out.early=1;
    if(n>=6) for(const k of ['magic','burst']) if(K[k]/n>=.6){ out.mono=k; break; }
    if(K.ctr>=3) out.ctr=1;
    if(H.ret>=2) out.ret=1;
    return out; }
  function foeSaw(b,k,line){ b.foeSaw=b.foeSaw||{}; if(b.foeSaw[k]) return; b.foeSaw[k]=1; log(line,'enemy'); const w=W(); w.foeHits=(w.foeHits||0)+1; }
  function foeMeet(b,e){ if(b.foeMet) return; b.foeMet=1; e.fMet=(e.fMet||0)+1;
    const a=foeArc(e); if(!a||e.arcSeen||!e.master) return; e.arcSeen=1; const m=e.mname||pName(e);
    const L={ mhunt:`${m}의 눈은 서번트가 아니라 당신을 보고 있었다.`, duel:`${m}: “정정당당하게 하자. 나는 등 뒤를 치지 않아.”`, trap:`${m}${J(m,은)} 처음부터 한 걸음 뒤에 서 있었다. 발밑을 조심하라는 듯이.`,
      zeal:`${m}: “소원을 이룰 때까지는 아무것도 상관없어.”`, guard:`${m}${J(m,은)} 싸우기 전에 주변 창문부터 살폈다. 불 켜진 집이 있었다.`, turn:`${m}${J(m,은)} 웃으며 악수를 청할 것 같은 얼굴이었다.` };
    if(L[a]) log(L[a],'enemy'); }
  // 매 합: 아키타입 성향 + 학습한 반격. 보너스는 npcAct를 통해 적의 E에 들어간다
  function foeRound(b,e,kind){ const w=W(); if(!e||!e.master||e.cx||e.mpH) return 0; const a=foeArc(e), eN=pName(e), fin=b.ctx.final; let v=0;
    if(a==='trap'&&b.ctx.attack&&b.round===1&&!b.ctx.tScout){ v+=6; foeSaw(b,'trap',`발밑의 바닥이 빛났다. ${eN} 쪽이 미리 깔아 둔 함정이다.`); }
    if(a==='zeal'&&e.hp<40){ v+=4; foeSaw(b,'zeal',`${e.mname||eN}: “소원을 이루기 전엔 못 쓰러져.”`); }
    if(a==='guard'&&!fin&&b.round===1){ v-=3; foeSaw(b,'guard',`${e.mname||eN}: “여기서는 안 돼. 사람들이 있어.”`); }
    if(foeReads(e)){ const L=foeLearned();
      if(L.early&&kind==='art'&&b.round<=2){ v+=7; foeSaw(b,'early',`${eN}${J(eN,은)} 첫 합부터 보구를 기다리고 있었다. “그 수는 이미 봤어.”`); }
      if(L.ctr&&kind==='ctr'){ v+=12; foeSaw(b,'ctr',`${eN}${J(eN,은)} 들어오는 척만 하고 멈췄다. 당신이 받아칠 줄 알았던 것이다.`); }
      if(L.mono&&(kind||'round')===L.mono){ v+=4; foeSaw(b,'mono',`${eN}${J(eN,은)} 같은 수를 읽고 있었다. “또 그거야?”`); } }
    return v; }
  function foeRec(b,kind){ const H=foeHab(); const k=kind||'round'; if(H.k[k]==null) return; H.k[k]++; H.n++; if(k==='art'&&b.round<=2) H.early++; }
  { const _fC0=clash; clash=function(bonus,kind){ try{ const w=W(), b=w&&w.battle, e=b&&b.e;
      if(b&&e&&!b._fWk){ foeMeet(b,e);
        // 명예로운 결투가: 쓰러지기 직전의 상대는 베지 않는다(상대마다 한 번)
        if(foeArc(e)==='duel'&&!e.duelSpare&&w.heroAlive&&w.hp<25&&!b.ctx.final&&e.hp>w.hp){ e.duelSpare=1; log(`${e.mname||pName(e)}: “다친 상대를 베는 건 결투가 아니야. 다음에 보자.”`,'enemy'); b.res='retreat'; return endBattle(); }
        let k2=kind; if(b.xCtr===b.round&&b._ctrR!==b.round){ b._ctrR=b.round; k2='ctr'; }
        b.adE=(b.adE||0)+foeRound(b,e,k2); foeRec(b,k2); } }catch(_){} return _fC0.apply(this,arguments); }; }
  { const _fW0=weakStrike; weakStrike=function(){ const w=W(), b=w&&w.battle, e=b&&b.e; let L={};
      try{ if(b&&e){ foeMeet(b,e); L=foeReads(e)?foeLearned():{}; foeRec(b,'weak'); } }catch(_){}
      if(b&&e&&L.weak&&ch(.6)){ b.weakUsed=true; const eN=pName(e); foeSaw(b,'weak',`${eN}${J(eN,은)} 약점을 미리 가리고 있었다. 당신이 거기를 노릴 줄 알았던 것이다.`); b._fWk=1; try{ return clash(-6); } finally{ b._fWk=0; } }
      if(b) b._fWk=1; try{ return _fW0.apply(this,arguments); } finally{ if(b) b._fWk=0; } }; }
  { const _fA0=npcAct; npcAct=function(b,e){ const v=_fA0.apply(this,arguments); const x=b&&b.adE||0; if(b) b.adE=0; return v+x; }; }
  // 다치면 물러나는 버릇: 읽은 상대는 길목을 먼저 막는다
  { const _fR0=retreat; retreat=function(sure){ const w=W(), b=w&&w.battle, e=b&&b.e;
      try{ if(b&&e&&!sure&&w.hp<45){ const H=foeHab(), L=foeReads(e)?foeLearned():{}; H.ret++;
        if(L.ret&&!b.foeCut&&ch(.4)){ b.foeCut=1; const eN=pName(e); b.res='retreat';
          foeSaw(b,'ret',`물러날 길목에 이미 ${eN}${J(eN,이)} 서 있었다. 다치면 물러난다는 걸 알고 있었다.`);
          w.hp=clamp(w.hp-ri(14,24)); if(w.hp<=0) myHeroDown(e); return endBattle(); } } }catch(_){}
      return _fR0.apply(this,arguments); }; }
  // 마스터 사냥꾼은 마스터를 더 자주 노린다
  { const _fT0=mTgtP; mTgtP=function(b,e){ const v=_fT0.apply(this,arguments); return v>0&&foeArc(e)==='mhunt'?Math.min(.5,v+.06):v; }; }
  // 계약: 시민을 지키는 자는 잘 받아들이고, 배신자는 더 잘 받아들이지만 언제나 허점을 남긴다
  { const _fG0=geAccP; geAccP=function(p,k){ const a=foeArc(p); let v=_fG0.apply(this,arguments); if(a==='guard') v+=.1; if(a==='turn') v+=.2; return clamp(Math.round(v*100),0,95)/100; }; }
  { const _fD0=dawnEvent; dawnEvent=function(){ try{ const w=W(); if(w&&w.pairs) for(const p of w.pairs) if(p.geas&&!p.geas.gap&&foeArc(p)==='turn'&&p.geas.k!=='intel') p.geas.gap=1; }catch(_){} return _fD0.apply(this,arguments); }; }
  function foeView(){ const w=S&&S.war; if(!w||!w.pairs) return null; const L=w.hab?foeLearned():{};
    return { learned:Object.keys(L).map(k=>FOE_HAB[k]), hits:w.foeHits||0,
      arcs:w.pairs.filter(p=>p.arcSeen&&p.fArc).map(p=>({n:pName(p),arc:FOE_ARC[p.fArc],alive:!!p.alive})) }; }
