/* V2_1210:GEAS — ideia 5: contratos geas, brechas e traição com preço */
  // Termos fixos. n = noites de vigência (0 = só troca na hora). pen = castigo de quem quebra.
  const GE_T={
    peace:{n:'불가침 세 밤',d:'세 밤 동안 서로 치지 않는다',nights:3,pen:'pain',acc:0},
    land:{n:'영역 분할',d:'다섯 밤 동안 서로 치지 않고, 서로의 구역에 결계를 치지 않는다',nights:5,pen:'mark',acc:-.05},
    intel:{n:'정보 교환',d:'아는 것을 맞바꾼다 · 다른 조 하나의 정보 +30 · 상대도 당신을 더 알게 된다 [노출 +4]',nights:0,pen:null,acc:.1},
    guard:{n:'상호 방어',d:'다섯 밤 동안 서로 치지 않고, 아침마다 본 것을 나눈다 · 다른 조 정보 +8',nights:5,pen:'circuit',acc:-.1},
    hostage:{n:'볼모를 받는다',d:'상대가 사역마나 측근 하나를 맡긴다 · 상대 정보 +40 · 네 밤 동안 서로 치지 않는다 · 상대가 약할 때만',nights:4,pen:'blood',acc:-.25}};
  const GE_PEN={pain:'계약을 깬 자에게 통증이 덮친다 [마스터 건강 −15 · 서번트 건강 −15]',mark:'손등에 깬 자의 문양이 남는다 [노출 +15]',circuit:'마술회로 일부가 타 버린다 [마스터 마력 −10 · 서번트 마력 −20]',blood:'맡은 목숨을 저버린 대가 [서번트 건강 −25 · 신뢰 −10]'};
  const GE_ACC={defensive:.7,cunning:.65,naive:.75,proud:.35,hunter:.3,desperate:.65,reckless:.2};
  const geRep=()=>W().gRep||0;
  const geOn=p=>!!(p&&p.geas&&(p.geas.until==null||p.geas.until>=W().day));
  function geNews(t){ try{ const m=W().cmap; if(m){ const d=W().day; let n=m.news.find(x=>x.d===d); if(!n){ n={d,l:[]}; m.news.push(n); } n.l.push(t); } }catch(_){} }
  function geAccP(p,k){ const w=W(), T=GE_T[k]; let a=(GE_ACC[p.tac]||.5)+T.acc-geRep()*.18;
    if(p.hp<w.hp-10) a+=.15; if(p.hp>w.hp+20) a-=.1; if(p.geasBroken) a-=.5; return clamp(Math.round(a*100),0,95)/100; }
  function geOk(p,k){ const w=W(); if(k==='hostage') return p.hp<w.hp-10; if(k==='intel') return alivePairs().some(q=>q!==p&&!q.ally&&(q.intel||0)<90); return true; }
  const geList=()=>contracted().filter(p=>p.known&&!p.ally&&!geOn(p)&&!p.geasNo);
  function gePickPair(){ const w=W(), L=geList(), B=contracted().filter(p=>geOn(p));
    decide({title:'계약을 맺는다',body:'마술 계약은 말이 아니라 회로에 새겨진다. 깨는 쪽은 대가를 치른다.',war:true,choices:[
      ...L.map(p=>({t:`${pName(p)} 조`,d:p.truce?'휴전 중':'거처를 아는 상대',f:()=>{ w.queue.unshift(()=>gePickTerm(p)); }})),
      ...B.map(p=>({t:`${pName(p)} 조와의 계약을 깨고 친다`,d:GE_T[p.geas.k].n,chips:[{l:GE_PEN[GE_T[p.geas.k].pen]||'',c:'dn'},{l:'평판 하락',c:'dn'}],off:w.sm<20,f:()=>{ geBreak(p,true); }})),
      BACK]});
  }
  function gePickTerm(p){ const w=W();
    decide({title:`${pName(p)} 조에게 내밀 조건`,body:'조건은 하나만 건다. 받아들일지는 상대의 성향과 형편, 그리고 당신의 평판에 달렸다.',war:true,choices:[
      ...Object.keys(GE_T).map(k=>{ const T=GE_T[k], ok=geOk(p,k), a=geAccP(p,k);
        return {t:T.n,d:T.d,chips:T.pen?[{l:GE_PEN[T.pen],c:'dn'}]:undefined,st:[{l:'수락 가능성',v:Math.round(a*100)+'%'}],off:!ok,f:()=>{ geOffer(p,k); }}; }),
      BACK]});
  }
  function geOffer(p,k){ const w=W(), T=GE_T[k], a=geAccP(p,k);
    if(!ch(a)){ p.geasNo=1; log(`${pName(p)} 조는 조건을 듣고 고개를 저었다. 이번 전쟁에서 다시 내밀어도 소용없을 것 같다.`,'war'); return; }
    log(`${pName(p)} 조가 조건을 받아들였다. ${T.n}. 양피지에 피 한 방울씩을 떨어뜨리자 글자가 손등으로 옮겨 왔다.`,'war');
    if(k==='intel'){ const q=alivePairs().filter(x=>x!==p&&!x.ally&&(x.intel||0)<90).sort((x,y)=>(x.intel||0)-(y.intel||0))[0]; if(q) addIntel(q,30,'trace'); w.exposure=clamp((w.exposure||0)+4); return; }
    p.geas={k,d:w.day,until:w.day+T.nights-1,gap:(p.tac==='cunning'||p.tac==='proud')&&ch(.35)?1:0}; p.truce=true;
    if(k==='hostage'){ addIntel(p,40,'trace'); log('상대가 맡긴 것은 작은 새장에 든 사역마였다. 그 눈을 통해 상대 거처의 안쪽이 보였다.','war'); }
  }
  function gePenalty(k,me){ const w=W();
    if(!me) return;
    if(k==='pain'){ add({health:-15}); w.hp=clamp(w.hp-15); log('계약이 회로를 거꾸로 타고 올라왔다. 숨이 막히고 서번트의 윤곽이 흔들렸다.','loss'); }
    else if(k==='mark'){ w.exposure=clamp((w.exposure||0)+15); S.flags.geasMark=1; log('손등의 문양이 검게 변했다. 깬 자의 표식이다. 감출 방법이 없다.','loss'); }
    else if(k==='circuit'){ add({mana:-10}); w.sm=clamp(w.sm-20); log('회로 몇 가닥이 타 버리는 냄새가 났다. 다시는 예전처럼 흐르지 않을 것이다.','loss'); }
    else if(k==='blood'){ w.hp=clamp(w.hp-25); w.trust=clamp(w.trust-10); log('새장의 사역마가 소리 없이 쓰러졌다. 그 죽음의 무게가 계약을 타고 서번트에게 내려앉았다.','loss'); }
    if(S.st.health<=0) mDead('깨진 계약'); }
  function geBreak(p,attack){ const w=W(), k=p.geas&&p.geas.k, T=GE_T[k];
    if(T&&T.pen) gePenalty(T.pen,true);
    w.gRep=geRep()+1; p.geas=null; p.truce=false; p.geasBroken=1; p.provoked=2;
    for(const q of contracted()) if(q!==p&&q.known) q.geasNo=q.geasNo||(ch(.3)?1:0);
    geNews('어느 조가 맺은 계약을 스스로 깼다는 소문이 돈다.');
    if(S.dead||!w.heroAlive) return;
    if(attack) w.queue.unshift(()=>battle(p,{attack:true}));
  }
  // 아침: 계약 만료, 상호 방어의 정보, 브레치(문구의 허점)를 노린 기습
  function geDawn(){ const w=W();
    for(const p of contracted()){ const g=p.geas; if(!g) continue;
      if(g.k==='guard'){ const q=alivePairs().filter(x=>x!==p&&!x.ally&&(x.intel||0)<90); if(q.length) addIntel(pick(q),8,'trace'); }
      if(g.until<w.day){ p.geas=null; if(!p.ally) p.truce=false; log(`${pName(p)} 조와의 계약이 끝났다. 손등의 문양이 옅어졌다.`,'war'); continue; }
      if(g.gap&&w.day>g.d&&w.heroAlive&&!w.battle&&!S.pending&&ch(.4)){ g.gap=0; p.geas=null; p.truce=false;
        log('계약서에는 “나는 당신을 공격하지 않는다”라고 적혀 있었다. 서번트에 대한 말은 없었다.','enemy');
        geNews('계약의 허점을 파고든 기습이 있었다는 소문이 돈다.');
        w.queue.unshift(()=>battle(p,{ambushed:true})); return; } }
  }
  // outras tréguas (pássaro de papel, agência) podem acabar no amanhecer: o contrato continua valendo até o prazo ou até a noite final
  { const _gW0=dawn; dawn=function(){ const r=_gW0.apply(this,arguments); try{ const w=W(); if(w&&w.pairs){ const fin=finalToday();
      for(const p of w.pairs) if(p.geas){ if(fin||!p.alive){ p.geas=null; if(!p.ally) p.truce=false; } else if(geOn(p)) p.truce=true; } } }catch(_){} return r; }; }
  { const _gD0=dawnEvent; dawnEvent=function(){ try{ geDawn(); }catch(_){} return _gD0.apply(this,arguments); }; }
  { const _gA0=classActs; classActs=function(ch_){ const r=_gA0.apply(this,arguments); try{ const w=W();
      if(w.heroAlive&&!w.final&&(geList().length||contracted().some(geOn))) ch_.push({t:'계약을 맺는다',d:'거처를 아는 상대와 마술 계약을 맺거나, 맺은 계약을 깬다',chips:[{l:'기아스',c:'up'}],f:()=>{ w.queue.unshift(()=>gePickPair()); }});
    }catch(_){} return r; }; }
  // 계약 없이 동맹을 기습하면 평판이 반쯤 깎인다
  { const _gC0=allyCutDo; allyCutDo=function(p,raid){ try{ if(raid){ W().gRep=geRep()+.5; geNews('동맹을 등 뒤에서 친 조가 있다는 소문이 돈다.'); } }catch(_){} return _gC0.apply(this,arguments); }; }
  function geasView(){ const w=S&&S.war; if(!w||!w.pairs) return null; return {rep:geRep(),list:w.pairs.filter(p=>p.alive&&geOn(p)).map(p=>({i:p.i,k:p.geas.k,n:GE_T[p.geas.k].n,until:p.geas.until}))}; }
/* V2_1210:GEAS:END */
