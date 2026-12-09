/* V2_1210:MASTER — ideia 3: o Mestre em combate. Mystic Code, posição, ser alvo e ferimentos que ficam */
  // Mystic Code escolhido na primeira noite da guerra. Cada um muda uma coisa só.
  const MC_LIST={
    coat:{n:'강화 예장 외투',d:'마스터가 노려졌을 때 받는 피해가 절반이 된다'},
    gun:{n:'마탄 권총',d:'전투마다 한 번, 마스터가 직접 상대 서번트를 쏜다 · 상대 건강 −8 · 쏠 때마다 노출 +2'},
    talisman:{n:'전이 부적',d:'전쟁에서 한 번, 령주 없이 반드시 전투에서 빠져나온다'},
    gem:{n:'축전 보석',d:'전투를 시작할 때마다 오드 +20'},
    lens:{n:'사역마의 눈',d:'상대가 마스터를 노리면 미리 보인다 · 서번트가 막아설 때 피해를 받지 않는다'}};
  // 위치: 뒤에 서면 덜 노려지고, 앞에 서면 오드가 붙지만 더 노려진다
  const MPOS={back:{n:'서번트 뒤에 선다',d:'노려질 확률 절반 · 오드 보너스 없음',t:.5,od:0},side:{n:'서번트 곁에 선다',d:'노려질 확률 보통 · 전투마다 오드 +5',t:1,od:5},front:{n:'서번트와 나란히 앞에 선다',d:'노려질 확률 1.6배 · 전투마다 오드 +12',t:1.6,od:12}};
  const MWOUND=['왼팔이 깊게 찢어졌다.','갈비뼈에 금이 갔다.','이마가 길게 베였다.','어깨가 꿰뚫렸다.','다리를 접질려 제대로 디딜 수 없다.'];
  const MSCAR={'왼팔이 깊게 찢어졌다.':'왼팔의 긴 흉터','갈비뼈에 금이 갔다.':'비가 오면 쑤시는 갈비뼈','이마가 길게 베였다.':'이마의 흉터','어깨가 꿰뚫렸다.':'어깨를 관통한 흉터','다리를 접질려 제대로 디딜 수 없다.':'조금 끄는 걸음'};
  const MTGT_AID=['killer','exec','executor','merc','burial','apostle'], MTGT_TAC={hunter:.14,cunning:.11,reckless:.1,proud:.04,desperate:.08};
  const mWounds=()=>{ S.mW=S.mW||[]; return S.mW; };
  const mOpen=()=>mWounds().filter(x=>!x.done);
  function mcPick(then){
    const w=W(), auto=isMage()?'gem':'coat';
    decide({title:'예장을 고른다',body:'전쟁이 시작되었다. 마스터도 몸 하나로 싸움터에 선다. 무엇을 지니고 나갈 것인가.',war:true,choices:
      Object.keys(MC_LIST).map(k=>({t:MC_LIST[k].n,d:MC_LIST[k].d,auto:k===auto,f:()=>{ w.mc=k; log(`${MC_LIST[k].n}${J(MC_LIST[k].n,을)} 챙겼다.`,'war'); w.queue.unshift(()=>mPosPick(then)); }}))});
  }
  function mPosPick(then){
    const w=W();
    decide({title:'싸움터에서 어디에 설 것인가',body:'앞에 설수록 마스터의 마력이 서번트에게 잘 닿는다. 그만큼 노려지기도 쉽다.',war:true,choices:
      Object.keys(MPOS).map(k=>({t:MPOS[k].n,d:MPOS[k].d,auto:k===(isMage()?'side':'back'),f:()=>{ w.mpos=k; if(then) w.queue.unshift(then); }}))});
  }
  // 첫 밤: 예장과 위치를 고른 뒤 원래 밤 메뉴로
  { const _mN0=nightDecision; nightDecision=function(){ const w=W();
      if(w&&w.heroAlive&&!w.mc&&!w.mcAsk&&!w.ended){ w.mcAsk=1; return mcPick(()=>nightDecision()); }
      return _mN0.apply(this,arguments); }; }
  // 전투 시작: 위치와 축전 보석의 오드
  { const _mB0=battle; battle=function(e,ctx){ const r=_mB0.apply(this,arguments); try{ const w=W(), b=w.battle;
      if(b&&b.e===e&&!b.mcOd){ b.mcOd=1; const g=(MPOS[w.mpos]||{od:0}).od+(w.mc==='gem'?20:0); if(g) b.od=(b.od||0)+g; } }catch(_){} return r; }; }
  // 합마다: 영리한 상대는 마스터를 노린다
  function mTgtP(b,e){ const w=W(); if(!e||!e.master||e.cx||e.ally||b.eMasterDown||b.ctx.remote||b.ctx.final&&b.ctx.alcBoss) return 0;
    if((b.mTg||0)>=1) return 0;
    const base=(MTGT_TAC[e.tac]||.04)+(MTGT_AID.includes(e.aid)?.07:0);
    return Math.min(.45,base*((MPOS[w.mpos]||MPOS.side).t)); }
  function mHit(b,e,dmg,why){ const w=W(); const n=pick(MWOUND); add({health:-dmg}); mWounds().push({n,d:w.day,y:S.year}); b.mHurt=(b.mHurt||0)+1;
    log(`${pName(e)}의 일격이 당신에게 닿았다. ${n}`,'loss'); if(dmg>=10) w.exposure=clamp((w.exposure||0)+2); return mDead(why||'서번트의 일격'); }
  function mTarget(b,e){ const w=W(), h=hero(), lens=w.mc==='lens', coat=w.mc==='coat', dmg=coat?6:12, dodge=Math.min(.85,.35+(S.st.health>=60?.15:0)+(w.mpos==='back'?.15:0)+(coat?.1:0)+(martialLv()>=1?.15:0));
    b.mTg=(b.mTg||0)+1; b.mTgR=b.round;
    log(lens?`사역마의 눈이 먼저 보았다. ${pName(e)}${J(pName(e),이)} 서번트를 지나쳐 당신 쪽으로 방향을 틀었다.`:`${pName(e)}${J(pName(e),이)} 갑자기 방향을 틀었다. 노리는 것은 서번트가 아니라 당신이었다.`,'enemy');
    decide({title:`${pName(e)} · ${b.round}합`,body:'상대 서번트가 마스터를 노린다.',war:true,battle:true,choices:[
      {t:`${h.name}${J(h.name,이)} 막아선다`,d:lens?'사역마의 눈으로 미리 보았다 · 서번트가 피해 없이 막는다':'서번트가 대신 맞는다 [서번트 건강 −4~7]',auto:lens||w.hp>25||S.st.health<dmg+25,f:()=>{
        const v=lens?0:ri(4,7); w.hp=clamp(w.hp-v); log(v?`${h.name}${J(h.name,이)} 당신 앞을 막아섰다. 일격이 서번트의 몸에 박혔다.`:`${h.name}${J(h.name,은)} 이미 그 자리에 있었다. 일격은 허공을 갈랐다.`,'war');
        if(w.hp<=0){ myHeroDown(e); endBattle(); return; } soon(()=>battleRound()); }},
      {t:'스스로 피한다',d:`성공하면 서번트가 자세를 잃지 않는다 · 실패하면 마스터가 다친다 [성공 ${Math.round(dodge*100)}% · 실패 시 건강 −${dmg}]`,auto:!lens&&w.hp<=25&&S.st.health>=dmg+25,f:()=>{
        if(ch(dodge)){ log('몸을 낮춰 굴렀다. 일격이 방금 서 있던 자리를 지나갔다.','war'); soon(()=>battleRound()); return; }
        if(mHit(b,e,dmg)) return; soon(()=>battleRound()); }}]});
  }
  { const _mR0=battleRound; battleRound=function(){ const w=W(), b=w&&w.battle; try{
      if(b&&b.e&&b.mTgR!==b.round&&b.mTgC!==b.round&&w.heroAlive){ b.mTgC=b.round; const p=mTgtP(b,b.e); if(p&&ch(p)) return mTarget(b,b.e); } }catch(_){}
      return _mR0.apply(this,arguments); }; }
  // 예장 행동: 권총 사격 · 전이 부적
  { const _mC0=masterChoices; masterChoices=function(cs,b,e,sealNow){ const r=_mC0.apply(this,arguments); try{ const w=W();
      if(w.mc==='gun'&&w.heroAlive&&b.mR!==b.round) cs.push({grp:'master',t:'마탄 권총을 쏜다',d:b.mcGun?'이번 전투에서는 이미 쐈다':'상대 서번트에게 마탄을 박는다 [상대 건강 −8 · 노출 +2]',chips:b.mcGun?undefined:[{l:'상대 건강 −8',c:'up'},{l:'노출 +2',c:'dn'}],off:!!b.mcGun,auto:!b.mcGun&&!sealNow&&e.hp<=60,f:()=>{
        b.mcGun=1; b.mR=b.round; e.hp=clamp(e.hp-8); w.exposure=clamp((w.exposure||0)+2); log(`당신은 마탄 권총을 겨눴다. 마력을 담은 탄환이 ${pName(e)}의 영기를 꿰뚫었다.`,'war'); soon(()=>battleRound()); }});
      if(w.mc==='talisman'&&!w.mcTal&&!b.ctx.final) cs.push({grp:'flee',t:'전이 부적으로 빠져나온다',d:'령주 없이 반드시 빠져나온다 · 전쟁에서 한 번',chips:[{l:'반드시 성공',c:'up'}],auto:w.hp<20&&w.seals<=1,f:()=>{ w.mcTal=1; log('부적이 손안에서 타올랐다. 다음 순간, 당신과 서번트는 거처 앞에 서 있었다.','war'); retreat(true); }});
    }catch(_){} return r; }; }
  // 아침: 돌보지 않은 상처는 아프고, 나흘이 지나면 흉터가 된다
  function mDawn(){ const w=W(), L=mOpen(); if(!L.length) return;
    let pain=0; for(const x of L){ if(w.day-x.d>=4){ x.done=1; (S.mScars=S.mScars||[]).push(MSCAR[x.n]||'흉터'); log(`상처가 아물었다. ${MSCAR[x.n]||'흉터'}${J(MSCAR[x.n]||'흉터',이)} 남았다.`,'war'); } else if(!x.care) pain++; }
    if(pain){ add({health:-pain}); log('돌보지 못한 상처가 밤새 욱신거렸다.'); }
    if(S.st.health<=0) mDead('곪은 상처'); }
  function mCare(){ const w=W(), L=mOpen().filter(x=>!x.care); const heal=artLv('heal')>=1;
    for(const x of L) x.care=1; add({health:heal?6:3}); if(!heal) S.wealth=Math.max(0,(S.wealth||0)-4);
    log(heal?'치유 마술로 상처를 하나씩 덮었다. 피가 멎고 열이 내렸다.':'약국이 닫기 직전에 붕대와 소독약을 샀다. 상처를 직접 꿰맸다.','war'); }
  { const _mD0=dawnEvent; dawnEvent=function(){ try{ mDawn(); }catch(_){} return _mD0.apply(this,arguments); }; }
  { const _mA0=classActs; classActs=function(ch_){ const r=_mA0.apply(this,arguments); try{ const w=W();
      const L=mOpen().filter(x=>!x.care); if(L.length&&w.heroAlive) ch_.push({t:'상처를 돌본다',d:artLv('heal')>=1?'치유 마술로 상처를 덮는다 · 상처가 더는 아프지 않다':'붕대와 약으로 직접 꿰맨다 [재산 −4] · 상처가 더는 아프지 않다',chips:[{l:`상처 ${L.length}곳`,c:'dn'}],auto:S.st.health<50,f:()=>{ w.queue.unshift(()=>mCare()); }});
      if(w.mc&&w.heroAlive) ch_.push({t:'싸움터의 위치를 바꾼다',d:`지금: ${MPOS[w.mpos||'side'].n}`,f:()=>{ w.queue.unshift(()=>mPosPick(()=>nightDecision())); }});
    }catch(_){} return r; }; }
  function masterView(){ const w=S&&S.war; return {mc:w&&w.mc?{k:w.mc,n:MC_LIST[w.mc].n,d:MC_LIST[w.mc].d}:null,pos:w&&w.mpos?MPOS[w.mpos].n:null,
    wounds:mOpen().map(x=>({n:x.n,d:x.d,care:!!x.care})),scars:(S&&S.mScars||[]).slice()}; }
/* V2_1210:MASTER:END */
