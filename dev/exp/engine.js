/* EXP1209:START — conversa em combate, táticas novas, narração de abertura, encontros entre mestres. Fonte: dev/exp/engine.js · node dev/exp/build.cjs */
  // ── abertura do combate: o que o jogador vê antes do primeiro golpe, pela classe do inimigo ──
  const XB_CLS={
    sword:['두 서번트가 같은 거리에서 멈췄다. 칼이 닿는 거리였다.','상대의 칼끝이 당신 서번트의 목 높이에서 멈춰 있었다. 떨림이 없었다.'],
    bow:['상대가 한 걸음 물러났다. 거리를 벌리려는 걸음이었다.','어둠 속에서 시위 당기는 소리가 한 번 들렸다. 화살은 보이지 않았다.'],
    lance:['상대가 창끝을 낮췄다. 첫 찌르기가 가장 빠를 것이다.','창이 한 바퀴 돌았다. 바람이 늦게 따라왔다.'],
    rider:['바닥이 울렸다. 탈것은 아직 모습을 드러내지 않았다.','상대는 땅에 서 있지 않았다.'],
    caster:['주위의 공기가 무거워졌다. 이미 무언가 깔려 있었다.','발밑의 돌 하나에 낯선 문자가 새겨져 있었다.'],
    shadow:['기척이 없었다. 상대가 어디 있는지 서번트도 모르는 눈치였다.','가로등 하나가 꺼졌다. 다시 켜졌을 때 그림자가 하나 늘어 있었다.'],
    berserk:['상대가 숨 쉬는 소리가 들렸다. 사람의 숨이 아니었다.','상대의 발밑 아스팔트가 갈라져 있었다. 서 있기만 했는데도.'],
    sp:['상대의 기척은 일곱 클래스 어디에도 맞지 않았다.','서번트가 낮게 말했다. 저건 정해진 자리 바깥에서 왔다고.']};
  function expBanter(b,e,h){ if(!b||!e||b.round!==1||b.xBan||e.cx) return; b.xBan=1;
    const sp=CLS[e.cls]&&CLS[e.cls].sp; if(sp&&!(e.revealed||e.clsKnown)) return;
    const L=XB_CLS[sp?'sp':e.cls]; if(L&&ch(.7)) log(pick(L),'war'); }

  // ── conversa no meio do combate: quatro abordagens no lugar da única 「말을 건다」 ──
  const XT_GREEDY=['merc','antique','collector','fortune','streamer','democrat','inlaw'];
  const XT_PROV=['그게 전부야?','당신 서번트가 아깝군.','마스터가 그 모양이니 서번트도 그렇지.','성배가 당신 같은 사람을 골랐을 리 없어.'];
  const XT_MSV=['내 서번트한테 말 걸지 마!','…지금 뭘 한 거지?','흔들리지 마. 저건 수작이야.'];
  const XT_DEAL=['좋아. 그 정도면 오늘 밤 값은 되겠군.','거래는 거래니까. 다음엔 정가로 받지.','손해는 아니군. 물러나지.'];
  const XT_NODEAL=['정보 몇 줄로 살 수 있는 밤이 아니야.','값을 너무 싸게 불렀군.','지금 흥정할 때가 아닐 텐데.'];
  function expTalkMenu(){ const w=W(), b=w&&w.battle, e=b&&b.e; if(!e||w.ended||S.dead) return;
    const greedy=XT_GREEDY.includes(e.aid)||e.tac==='cunning', hot=['proud','reckless','hunter'].includes(e.tac), kn=(e.intel||0)>=30;
    decide({title:'말을 건다',body:'칼끝이 잠시 멈췄다. 무엇을 말할 것인가.',war:true,battle:true,choices:[
      {t:'소원을 묻는다',d:'상대 마스터의 소원을 묻는다 · 관계가 높으면 싸움이 멈출 수도 있다',auto:true,f:()=>battleTalk()},
      {t:'상대 서번트에게 말한다',d:e.revealed?'진명을 부르며 영령에게 직접 묻는다 · 지식이 높을수록 잘 통한다 · 통하면 두 합 동안 상대가 망설인다':'이름 모를 영령에게 묻는다 · 진명을 알면 더 잘 통한다 · 통하면 두 합 동안 상대가 망설인다',st:[{l:'지식',v:Math.round(S.st.lore)}],stL:'판정',f:()=>expTalkServant()},
      {t:'도발한다',d:!kn?'상대의 성격을 아직 모른다 · 걸려들면 세 합 동안 수가 거칠어지고, 아니면 오히려 집중한다':hot?'자존심 센 상대다 · 걸려들면 세 합 동안 수가 거칠어진다':'침착한 상대다 · 걸려들지 않으면 오히려 집중한다',adv:kn?(hot?'up':'down'):undefined,f:()=>expTalkProvoke(hot)},
      {t:'거래를 제안한다',d:!kn?'상대의 성격을 아직 모른다 · 이익을 따지는 상대라면 서번트 정보를 주고 오늘 밤을 살 수 있다':greedy?'이익을 따지는 상대다 · 서번트 정보를 주고 오늘 밤을 산다':'거래가 통할 상대로 보이지 않는다',adv:kn?(greedy?'up':'down'):undefined,f:()=>expTalkDeal(greedy)},
      {t:'그만둔다',d:'다시 싸움으로 돌아간다',f:()=>{ soon(()=>battleRound()); }}]}); }
  function expTalkServant(){ const w=W(), b=w.battle, e=b.e, eh=H_BY[e.hero]; b.talked=true;
    const p=Math.max(.1,Math.min(.75,.15+S.st.lore/200+(e.revealed?.2:0)));
    log(e.revealed?'당신은 상대 서번트의 진명을 불렀다. 무엇을 위해 다시 싸우느냐고 물었다.':'당신은 상대 서번트에게 직접 물었다. 무엇을 위해 다시 싸우느냐고.','me');
    if(chkp('지식',p)){ b.xHes=b.round+1; learnLore(e,1); addIntel(e,10);
      log(e.revealed?'상대 서번트의 칼끝이 한 번 내려갔다. 적에게서 생전의 이름을 들은 것은 오랜만인 듯했다.':'상대 서번트는 대답하지 않았다. 다음 공격이 한 박자 늦었다.','war');
      if(e.revealed&&eh.frags&&eh.frags[(e.lore||1)-1]) log(voiceLine(eh,eh.frags[(e.lore||1)-1]),'enemy');
      if(e.master) log(`${e.mname}: “${pick(XT_MSV)}”`,'enemy'); }
    else { w.hp=clamp(w.hp-ri(3,7)); log('대답은 칼로 돌아왔다.','war'); if(w.hp<=0){ myHeroDown(e); return endBattle(); } }
    soon(()=>battleRound()); }
  function expTalkProvoke(hot){ const w=W(), b=w.battle, e=b.e; b.talked=true;
    log(`당신: “${pick(XT_PROV)}”`,'me');
    if(chkp('관계',hot?.65:.2)){ b.xOpen=b.round+2; const L=(MLX[e.aid]||{}).mid; if(e.master&&L&&L.length) log(`${e.mname}: “${pick(L)}”`,'enemy');
      log('상대 마스터의 지시가 거칠어졌다. 서번트의 움직임에 틈이 생겼다.','war'); }
    else { b.xFocus=b.round; log('상대는 웃지도 않았다. 오히려 자세가 단단해졌다.','war'); }
    soon(()=>battleRound()); }
  function expTalkDeal(greedy){ const w=W(), b=w.battle, e=b.e; b.talked=true;
    log('당신은 서번트에 관해 아는 것 몇 가지를 내밀었다. 오늘 밤은 여기서 끝내자고 했다.','me');
    if(chkp('관계',greedy?Math.min(.8,.5+S.st.bond/400):.08)){ kGain(e,'S',15,'talk'); kGain(e,'M',10,'talk');
      if(e.master) log(`${e.mname}: “${pick(XT_DEAL)}”`,'enemy');
      log('정보 몇 줄과 오늘 밤을 맞바꿨다. 상대는 서번트를 거두고 돌아섰다.','war'); b.res='talk'; return endBattle(); }
    if(e.master) log(`${e.mname}: “${pick(XT_NODEAL)}”`,'enemy');
    w.hp=clamp(w.hp-ri(2,6)); if(w.hp<=0){ myHeroDown(e); return endBattle(); }
    soon(()=>battleRound()); }

  // ── táticas novas ──
  const XT_TER={sword:[6,'서번트가 등 뒤에 벽을 두었다. 상대가 돌아 들어올 길이 없었다.'],bow:[9,'서번트가 가장 높은 곳을 먼저 차지했다. 상대는 올려다보며 싸워야 했다.'],
    lance:[7,'서번트가 좁은 골목으로 물러났다. 창은 앞으로만 찌르면 됐다.'],rider:[8,'서번트가 넓은 길로 상대를 끌어냈다. 탈것이 달릴 자리였다.'],
    berserk:[6,'서번트가 가로등을 뽑아 들었다.'],other:[6,'서번트가 주위를 살피고 유리한 자리를 잡았다.']};
  function expTer(h,b){ const w=W(), night=w.tod==='밤';
    if(h.cls==='shadow') return night?[11,'서번트가 그림자 속으로 녹아들었다. 상대는 첫 공격이 어디서 올지 몰랐다.']:[4,'서번트가 사람들 틈으로 섞여 들었다. 낮이라 숨을 곳이 많지 않았다.'];
    if(h.cls==='caster') return b.ctx.defend?[10,'미리 깔아 둔 술식이 발밑에서 깨어났다.']:[5,'서번트가 바닥에 급히 문자를 그었다. 완전하지는 않았다.'];
    return XT_TER[h.cls]||XT_TER.other; }
  function expProbe(){ const w=W(), b=w.battle, e=b.e; b.xProbe=1; b.xRead=b.round;
    w.hp=clamp(w.hp-ri(1,4)); e.hp=clamp(e.hp-ri(1,3)); addIntel(e,20); e.clsKnown=true;
    log(pick(['서번트가 반걸음씩 물러나며 상대의 공격을 받았다. 세 번째 공격부터 순서가 보였다.','서번트가 일부러 빈틈을 하나 보였다. 상대가 어느 쪽으로 들어오는지 확인했다.','두 서번트가 가볍게 몇 합을 주고받았다. 상대의 버릇 하나가 눈에 들어왔다.']),'war');
    if(!e.revealed&&e.intel>=75&&ch(.35)) revealPair(e,'몇 합 만에 상대 무기술의 시대와 출처가 드러났다. ');
    if(w.hp<=0){ myHeroDown(e); return endBattle(); }
    soon(()=>battleRound()); }
  function expBattleChoices(cs,b,e,sealNow){ const w=W(), h=hero(); if(!w.heroAlive||e.cx||b.ctx.kgAlly) return;
    if(!b.xProbe&&b.round<=2&&!b.ctx.final) cs.push({grp:'special',t:'간을 본다',d:'크게 부딪치지 않고 상대의 수를 읽는다 · 상대 정보 · 바로 다음 공격에 힘이 실린다 [서번트 건강 조금]',f:()=>expProbe()});
    if(b.xCtr!==b.round-1&&w.sm>0){ const kn=e.intel>=40, agg=['reckless','proud','hunter'].includes(e.tac);
      cs.push({t:'반격 태세',d:kn?(agg?'상대는 먼저 덤비는 성격이다 · 받아치면 크게 통한다 · 두 합 연달아 쓸 수 없다':'상대는 서두르지 않는다 · 받아칠 공격이 오지 않을 수 있다 · 두 합 연달아 쓸 수 없다'):'상대가 먼저 덤비는 성격이면 크게 통하고, 아니면 손해를 본다 · 두 합 연달아 쓸 수 없다',adv:kn?(agg?'up':'down'):undefined,
        f:()=>{ b.xCtr=b.round; log(agg?'서번트가 자세를 낮추고 기다렸다. 상대가 먼저 들어왔다.':'서번트가 자세를 낮추고 기다렸다. 상대는 들어오지 않았다.','war'); clash(agg?10:-8); }}); }
    if(!b.xTer&&w.sm>0){ const T=expTer(h,b);
      cs.push({grp:'special',t:'지형을 이용한다',d:'서번트에게 유리한 자리를 찾아 싸운다 · 클래스와 시간에 따라 효과가 다르다 · 전투에서 한 번',chips:[{l:`이번 합 공격 +${T[0]}`,c:'up'}],f:()=>{ b.xTer=1; log(T[1],'war'); clash(T[0]); }}); } }
  function expPMod(b){ const w=W(), e=b&&b.e; if(!e) return 0; let v=0;
    if(b.xRead===b.round) v+=5;
    if(w.xDuel&&w.xDuel.i===e.i&&w.day>=w.xDuel.d&&w.day<=w.xDuel.d+2) v+=w.xDuel.trap?10:6;
    if(e.xOff&&w.day<=e.xOff&&b.ctx&&b.ctx.attack) v+=8;
    return v; }
  function expEMod(b){ if(!b) return 0; return (b.xHes>=b.round?7:0)+(b.xOpen>=b.round?6:0)-(b.xFocus===b.round?5:0); }

  // ── encontros entre mestres fora do combate ──
  const xNo=()=>{ const A=AW(); return !!(A&&A.k==='seraph'); };
  const xD=k=>{ const w=W(); w.xEv=w.xEv||{}; return !!w.xEv[k]; }, xSet=k=>{ const w=W(); w.xEv=w.xEv||{}; w.xEv[k]=w.day; };
  const exFoes=()=>contracted().filter(p=>!p.ally&&!p.cx&&!p.fk&&!p.rogue);
  const exKnown=()=>exFoes().filter(p=>p.known);
  const xSay=(p,k)=>{ const L=(MLX[p.aid]||{})[k]||(k==='reply'?REPLY[p.tac]:null); if(L&&L.length) log(`${p.mname}: “${pick(L)}”`,'enemy'); };
  const xWish=p=>{ if(!p.wishKnown){ p.wishKnown=true; log(`${p.mname}의 소원은 ‘${AR(p).wish}’이라고 했다.`,'n'); } };
  const XS_CHAL=['오늘 밤, 강가의 폐공장. 혼자 오지 않아도 된다. 어차피 서번트끼리의 일이니까.','숨어 다니는 건 그만두지. 장소는 적어 두었다.','이 도시에서 마스터는 하나만 남는다. 그게 누군지 오늘 밤 정하자.'];
  const XS_TRUCE=['이틀만 서로 모른 척하죠. 그 사이에 정리할 조가 따로 있어서요.','당신과 싸울 차례는 아직이에요. 이틀만요.','우리 둘이 싸우면 다른 조만 좋아해요.'];
  const XS_ALLY=['요즘 잠을 못 자. 다 끝나면 실컷 잘 거야.','당신 서번트, 우리 쪽보다 무섭게 생겼어.','오늘은 그냥 얘기나 하자. 싸움 얘기 말고.'];
  const XS_CALL=['번호는 어떻게 알았냐고? 이 도시에서 비밀이 오래 가는 줄 알았나.','끊지 마. 오늘은 싸우자고 전화한 게 아니니까.','당신 목소리가 듣고 싶었던 건 아니야. 서번트가 궁금해서.'];
  WAR_EV.push(
    // igreja: território neutro do supervisor
    {w:3,title:'xchurch',c:()=>!xNo()&&W().day>=2&&W().heroAlive&&exKnown().length&&!xD('church'),f:()=>{ const w=W(), p=pick(exKnown()); xSet('church'); KNOWN_MEET=p; xSay(p,'open');
      decide({title:'중립 지대',body:'감독관의 교회는 싸울 수 없는 곳이다. 맨 앞줄 의자에 다른 마스터가 앉아 있었다. 서번트는 둘 다 영체화한 채였다.',war:true,choices:[
        {t:'소원을 묻는다',auto:true,d:'상대 정보 · 상대도 당신을 알게 된다',f:()=>{ addIntel(p,20); kGain(p,'M',10,'talk'); xSay(p,'reply'); xWish(p); return '종이 한 번 울렸다. 둘 다 교회 밖에서는 적이었다.'; }},
        {t:'동맹을 떠본다',d:allyBlock()?'지금은 동맹을 맺을 수 없다':'성격과 관계에 따라 손을 내밀 수도 있다',off:allyBlock(),f:()=>{ const q=(['naive','desperate','defensive'].includes(p.tac)?.45:.15)+S.st.bond/300;
          if(chkp('관계',q)){ w.queue.push(()=>talkAllyAsk(p)); return '상대는 한참 생각하다가 고개를 들었다.'; } kGain(p,'S',10,'talk'); return '상대는 대답 대신 당신 서번트의 그림자를 오래 보았다.'; }},
        {t:'서번트끼리 인사시킨다',d:'서로의 클래스를 확인한다 · 서번트 신뢰 +2',f:()=>{ p.clsKnown=true; addIntel(p,10); kGain(p,'S',10,'talk'); w.trust=clamp(w.trust+2);
          if(!p.revealed&&ch(.25)) revealPair(p,'상대 서번트가 먼저 이름을 댔다. 예법이라고 했다. '); return '두 서번트가 통로에서 고개를 숙였다. 감독관은 모른 척했다.'; }},
        {t:'기도만 한다',d:'정신 +3',f:()=>{ add({will:3}); return '아무도 말을 걸지 않았다. 촛불 하나가 끝까지 탔다.'; }}]}); }},
    // rua de dia
    {w:3,title:'xstreet',c:()=>!xNo()&&W().heroAlive&&exFoes().length&&!xD('street'),f:()=>{ const w=W(), p=pick(exFoes()); xSet('street');
      if(!p.known){ decide({title:'붕대 감은 손',body:'그날 낮, 편의점 계산대 앞이었다. 앞사람의 손등에 붕대가 감겨 있었다. 붕대 아래로 붉은 무늬가 비쳤다. 그 사람은 진통제 두 통을 계산하고 나갔다.',war:true,choices:[
          {t:'뒤를 밟는다',auto:true,d:'상대 마스터를 알아낸다 · 들킬 수 있다',f:()=>{ p.known=true; addIntel(p,30); if(ch(.3)){ kGain(p,'L',15,'talk'); return '세 블록을 따라갔다. 모퉁이에서 상대가 뒤를 돌아보았다. 둘 다 아무 일 없다는 듯 걸었다.'; } return '상대는 골목 끝의 낡은 아파트로 들어갔다. 삼 층 창문 하나에 커튼이 쳐져 있었다.'; }},
          {t:'모른 척한다',d:'정신 +2',f:()=>{ add({will:2}); return '자동문이 닫혔다. 손등의 무늬는 당신에게도 있었다.'; }}]}); return; }
      KNOWN_MEET=p;
      decide({title:'낮의 거리',body:'그날 낮, 편의점 계산대 앞이었다. 상대 마스터가 컵라면 두 개와 진통제를 계산하고 있었다. 낮에는 싸우지 않는다. 마스터들이 지키는 몇 안 되는 규칙이었다.',war:true,choices:[
        {t:'뒤를 밟는다',auto:true,d:'상대 정보 크게 · 들킬 수 있다',f:()=>{ addIntel(p,30); if(ch(.3)){ kGain(p,'L',15,'talk'); return '모퉁이에서 상대가 돌아보았다. 상대도 당신의 거처 쪽을 짐작했을 것이다.'; } return '상대가 들어간 건물과 층수를 확인했다. 창문에는 결계 자국이 희미하게 남아 있었다.'; }},
        {t:'말을 건다',d:'상대의 대답을 듣는다 · 상대 정보',f:()=>{ xSay(p,'reply'); addIntel(p,15); kGain(p,'M',8,'talk'); return '상대는 컵라면을 든 채 대답했다. 둘 다 계산대 직원이 듣지 않게 목소리를 낮췄다.'; }},
        {t:'모른 척한다',d:'정신 +2',f:()=>{ add({will:2}); return '상대도 당신을 못 본 척했다. 거스름돈 세는 소리만 들렸다.'; }}]}); }},
    // carta de desafio
    {w:2,title:'xchal',c:()=>!xNo()&&W().heroAlive&&exKnown().some(p=>['proud','hunter','reckless'].includes(p.tac))&&!xD('chal'),f:()=>{ const w=W(), p=pick(exKnown().filter(p=>['proud','hunter','reckless'].includes(p.tac))); xSet('chal');
      log(`${p.mname}: “${pick(XS_CHAL)}”`,'enemy');
      decide({title:'도전장',body:'현관 문틈에 봉투가 끼워져 있었다. 장소와 시각만 적혀 있었다. 서명 대신 령주 문양이 찍혀 있었다.',war:true,choices:[
        {t:'받아들인다',d:'이틀 동안 이 조와 싸울 때 공격 +6 · 상대가 당신을 노릴 가능성이 오른다',f:()=>{ w.xDuel={i:p.i,d:w.day}; p.provoked=Math.max(p.provoked||0,2); return '봉투를 접어 주머니에 넣었다. 서번트가 장소를 미리 보고 오겠다고 했다.'; }},
        {t:'역으로 함정을 판다',d:S.st.lore>=50?'이틀 동안 이 조와 싸울 때 공격 +10 · 상대가 당신을 노릴 가능성이 오른다':'지식이 50 이상이어야 한다',off:S.st.lore<50,f:()=>{ w.xDuel={i:p.i,d:w.day,trap:1}; p.provoked=Math.max(p.provoked||0,2); return '서번트와 함께 그 장소에 먼저 갔다. 상대가 서 있을 자리를 골라 두었다.'; }},
        {t:'무시한다',auto:true,d:'정신 +2',f:()=>{ add({will:2}); return '봉투를 태웠다. 재에서 령주 문양이 마지막까지 남았다.'; }}]}); }},
    // proposta de trégua
    {w:2,title:'xtruce',c:()=>!xNo()&&W().heroAlive&&W().day<=11&&!finalToday()&&exKnown().some(p=>['naive','desperate','defensive','cunning'].includes(p.tac)&&!p.truce)&&!xD('truce'),f:()=>{ const w=W(), p=pick(exKnown().filter(p=>['naive','desperate','defensive','cunning'].includes(p.tac)&&!p.truce)); xSet('truce');
      log(`${p.mname}: “${pick(XS_TRUCE)}”`,'enemy');
      decide({title:'휴전 제안',body:'창틀에 종이학 한 마리가 앉아 있었다. 펼치자 글씨가 떠올랐다. 이틀 동안 서로 손대지 말자는 내용이었다.',war:true,choices:[
        {t:'받아들인다',auto:true,d:'이틀 동안 이 조는 당신을 습격하지 않는다',f:()=>{ p.truce=true; p.xTr=w.day+2; return '종이학에 이름을 적어 날려 보냈다. 이틀 동안은 걱정할 조가 하나 줄었다.'; }},
        {t:'받아들이는 척한다',d:'이틀 동안 이 조를 습격하면 공격 +8 · 정신 −2',f:()=>{ p.xOff=w.day+2; add({will:-2}); return '이름을 적어 날려 보냈다. 서번트는 아무 말도 하지 않았다.'; }},
        {t:'거절한다',d:'아무 일도 없다',f:()=>'종이학을 구겨 쓰레기통에 넣었다. 날개 한쪽이 한동안 움직였다.'}]}); }},
    // noite com o aliado
    {w:3,title:'xally',c:()=>W().heroAlive&&W().pairs.some(p=>p.ally&&p.alive&&p.master&&!p.rogue&&!p.apoF)&&!xD('ally'),f:()=>{ const w=W(), p=pick(w.pairs.filter(p=>p.ally&&p.alive&&p.master&&!p.rogue&&!p.apoF)); xSet('ally');
      log(`${p.mname}: “${pick(XS_ALLY)}”`,'enemy');
      decide({title:'동맹의 밤',body:'동맹 마스터가 캔커피 두 개를 들고 거처 앞에 서 있었다. 할 이야기가 있다고 했다.',war:true,choices:[
        {t:'지난 이야기를 듣는다',auto:true,d:'관계 +2 · 동맹이 위기에 더 잘 달려온다',f:()=>{ add({bond:2}); p.owe=(p.owe||0)+1; xWish(p); return '상대는 이 전쟁에 오기 전의 일을 이야기했다. 캔이 식을 때까지 말이 끊기지 않았다.'; }},
        {t:'마지막에 대해 묻는다',d:'둘만 남으면 어떻게 할지 묻는다 · 관계가 낮으면 사이가 식는다',f:()=>{ add({will:2}); if(S.st.bond>=50){ p.owe=(p.owe||0)+1; return '상대는 그때 가서 정하자고 했다. 웃으면서 한 말이었다.'; } p.slight=(p.slight||0)+1; return '상대는 대답하지 못했다. 그게 대답이었다.'; }},
        {t:'서번트의 진명을 묻는다',d:p.revealed?'이미 알고 있다':'동맹이라도 선은 있다 · 관계가 높을수록 털어놓는다',off:!!p.revealed,f:()=>{ if(chkp('관계',.4+S.st.bond/250)){ revealPair(p,'동맹 마스터가 서번트의 진명을 털어놓았다. '); return '상대는 말해 놓고 한숨을 쉬었다. 이제 되돌릴 수 없다고 했다.'; } p.slight=(p.slight||0)+1; return '상대의 얼굴이 굳었다. 동맹에도 선은 있었다.'; }},
        {t:'같이 순찰을 돈다',d:'다른 조 정보',f:()=>{ const t=pick(exFoes()); if(t) addIntel(t,15); return '둘이서 밤거리를 한 바퀴 돌았다. 다른 조의 사역마 하나를 찾아 떨어뜨렸다.'; }}]}); }},
    // discussão entre dois mestres inimigos
    {w:2,title:'xargue',c:()=>!xNo()&&W().heroAlive&&exFoes().length>=2&&!xD('argue'),f:()=>{ const w=W(), L=shuffle(exFoes().slice()).slice(0,2); xSet('argue');
      decide({title:'다리 위의 언쟁',body:'다리 난간 아래 그늘이었다. 위에서 두 사람이 낮은 목소리로 다투고 있었다. 둘 다 손등을 주머니에 넣고 있었다.',war:true,choices:[
        {t:'숨어서 엿듣는다',auto:true,d:'두 조의 정보 · 들킬 수 있다',f:()=>{ L.forEach(p=>{ addIntel(p,15); p.known=true; }); if(ch(.25)){ L.forEach(p=>kGain(p,'S',8,'talk')); return '한 사람이 난간 아래를 내려다보았다. 눈이 마주쳤다. 언쟁은 거기서 끝났다.'; } return '동맹을 깨는 이야기였다. 누가 먼저 배신했는지를 두고 다투고 있었다.'; }},
        {t:'끼어든다',d:'두 사람의 반응을 본다 · 둘 다 당신을 알게 된다',f:()=>{ L.forEach(p=>{ p.known=true; addIntel(p,10); kGain(p,'M',10,'talk'); }); xSay(L[0],'reply'); return '두 사람은 동시에 입을 다물었다. 그리고 동시에 당신을 보았다.'; }},
        {t:'자리를 뜬다',d:'정신 +2',f:()=>{ add({will:2}); return '강물 소리가 두 사람의 목소리를 덮었다.'; }}]}); }},
    // os servos se encontram sozinhos
    {w:2,title:'xservants',c:()=>W().tod==='밤'&&W().heroAlive&&exFoes().length&&W().trust>=40&&!xD('servants'),f:()=>{ const w=W(), p=pick(exFoes()); xSet('servants');
      decide({title:'옥상의 두 그림자',body:'서번트가 영체화한 채 오래 돌아오지 않았다. 창밖으로 건너편 옥상이 보였다. 그림자 둘이 마주 서 있었다. 무기는 들지 않았다.',war:true,choices:[
        {t:'내버려 둔다',auto:true,d:'서번트 신뢰 +3 · 상대 정보',f:()=>{ w.trust=clamp(w.trust+3); addIntel(p,15); learnLore(p,1); return '새벽에 돌아온 서번트는 상대가 어느 시대 사람인지 짐작이 간다고 했다. 무슨 이야기를 했는지는 말하지 않았다.'; }},
        {t:'령주의 연결로 불러들인다',d:'서번트 신뢰 −2 · 정신 +1',f:()=>{ w.trust=clamp(w.trust-2); add({will:1}); return '서번트는 곧바로 돌아왔다. 할 말이 남은 얼굴이었다.'; }},
        {t:'직접 가 본다',d:'상대 정보 크게 · 상대도 당신을 알게 된다',f:()=>{ addIntel(p,25); p.known=true; kGain(p,'M',12,'talk'); return '옥상 문을 열자 두 그림자가 동시에 돌아보았다. 상대 서번트는 당신을 오래 보다가 사라졌다.'; }}]}); }},
    // telefonema
    {w:2,title:'xcall',c:()=>!xNo()&&W().heroAlive&&exKnown().some(p=>(p.k&&p.k.L>=30))&&!xD('call'),f:()=>{ const w=W(), p=pick(exKnown().filter(p=>p.k&&p.k.L>=30)); xSet('call');
      log(`${p.mname}: “${pick(XS_CALL)}”`,'enemy');
      decide({title:'모르는 번호',body:'자정 넘어 휴대폰이 울렸다. 저장되지 않은 번호였다. 받자마자 상대가 먼저 이름을 댔다.',war:true,choices:[
        {t:'대화를 이어 간다',auto:true,d:'상대 정보 · 상대도 당신을 알게 된다',f:()=>{ addIntel(p,20); kGain(p,'M',10,'talk'); xSay(p,'reply'); xWish(p); return '통화는 이십 분 이어졌다. 끊고 나서야 상대가 당신 거처를 안다는 사실이 다시 떠올랐다.'; }},
        {t:'역탐지를 시도한다',d:S.st.lore>=55?'상대 거처 정보 · 지식 55 이상':'지식이 55 이상이어야 한다',off:S.st.lore<55,f:()=>{ addIntel(p,30); return '통화가 길어지는 동안 사역마를 회선에 띄웠다. 발신지는 강 건너 호텔이었다.'; }},
        {t:'끊는다',d:'정신 +2',f:()=>{ add({will:2}); return '통화 종료 버튼을 눌렀다. 같은 번호로 다시는 걸려 오지 않았다.'; }}]}); }},
    // Lua Crescente: conversa no ritual
    {w:3,title:'xmoon1',c:()=>{ const A=AW(); return !!(A&&A.k==='moon')&&W().heroAlive&&exFoes().length&&!xD('moon1'); },f:()=>{ const w=W(), p=pick(exFoes()); xSet('moon1'); p.known=true; KNOWN_MEET=p;
      decide({title:'영월 아래에서',body:'해 질 녘 신사 계단에서 다른 마스터와 마주쳤다. 상대가 하늘을 가리켰다. 달은 없었다. 그런데 둘 다 무언가 차오르는 것을 느끼고 있었다.',war:true,choices:[
        {t:'의식에 대해 묻는다',auto:true,d:'상대 정보 · 지식 +2',f:()=>{ addIntel(p,15); add({lore:2}); return '상대는 영월이 다 차면 마지막 조의 소원만 남는다고 했다. 나머지 소원은 어디로 가느냐고 묻자 대답하지 않았다.'; }},
        {t:'소원을 묻는다',d:'상대 정보 · 상대도 당신을 알게 된다',f:()=>{ addIntel(p,20); kGain(p,'M',10,'talk'); xSay(p,'reply'); xWish(p); return '계단 아래에서 축제 북소리가 올라왔다. 둘 다 그 소리가 끝날 때까지 서 있었다.'; }},
        {t:'계단을 내려간다',d:'정신 +2',f:()=>{ add({will:2}); return '계단 끝에서 돌아보았다. 상대는 아직 하늘을 보고 있었다.'; }}]}); }},
    // Lua Crescente: o servo errante
    {w:2,title:'xmoon2',c:()=>{ const A=AW(); return !!(A&&A.k==='moon')&&W().heroAlive&&W().pairs.some(p=>p.rogue&&p.alive)&&!xD('moon2'); },f:()=>{ const w=W(), p=pick(w.pairs.filter(p=>p.rogue&&p.alive)); xSet('moon2');
      decide({title:'주인 없는 서번트의 질문',body:'강둑에 떠돌이 서번트가 앉아 있었다. 당신의 서번트에게 물었다. 마스터 없이도 싸울 수 있는데 왜 굳이 누군가를 지키느냐고.',war:true,choices:[
        {t:'서번트가 대답하게 둔다',auto:true,d:'서번트 신뢰 +4',f:()=>{ w.trust=clamp(w.trust+4); addIntel(p,10); return '서번트의 대답은 짧았다. 떠돌이 서번트는 웃지 않았다. 그 대답을 오래 생각하는 얼굴이었다.'; }},
        {t:'당신이 대신 대답한다',d:'관계 +2 · 서번트 신뢰 −1',f:()=>{ add({bond:2}); w.trust=clamp(w.trust-1); return '당신이 먼저 입을 열었다. 서번트는 끼어들지 않았다. 다 듣고 나서 고개를 한 번 끄덕였다.'; }},
        {t:'질문을 되돌려준다',d:'상대 정보',f:()=>{ addIntel(p,20); learnLore(p,1); return '떠돌이 서번트는 지킬 사람을 생전에 다 잃었다고 했다. 그래서 이번에는 고르지 않는다고 했다.'; }}]}); }},
    // Apocrypha: depois do conselho
    {w:3,title:'xapo1',c:()=>{ const A=AW(); return !!(A&&A.k==='apo'&&!A.brk)&&W().heroAlive&&W().pairs.some(p=>p.ally&&p.alive&&p.apoF)&&!xD('apo1'); },f:()=>{ const w=W(), p=pick(w.pairs.filter(p=>p.ally&&p.alive&&p.apoF)); xSet('apo1');
      log(`${p.mname}: “진영의 우두머리가 우리를 말로 쓰고 있다는 생각, 안 해 봤어?”`,'enemy');
      decide({title:'회의가 끝난 뒤',body:'진영 회의가 끝난 회랑이었다. 같은 진영 마스터 하나가 당신을 기둥 뒤로 불렀다. 목소리를 낮추라고 손짓했다.',war:true,choices:[
        {t:'동조한다',auto:true,d:'이 마스터가 위기에 더 잘 달려온다 · 정신 −1',f:()=>{ p.owe=(p.owe||0)+2; add({will:-1}); return '둘은 같은 의심을 나눠 가졌다. 회랑 끝에서 누군가의 발소리가 멀어졌다.'; }},
        {t:'우두머리에게 알린다',d:'진영 안의 신임 · 이 마스터와 사이가 식는다',f:()=>{ p.slight=(p.slight||0)+2; add({will:2}); return '보고를 들은 우두머리는 고개만 끄덕였다. 다음 회의에서 그 마스터의 자리가 한 칸 멀어졌다.'; }},
        {t:'듣기만 한다',d:'지식 +1',f:()=>{ add({lore:1}); return '대답하지 않았다. 상대는 그걸 동의로 받아들인 눈치였다.'; }}]}); }},
    // Apocrypha: carta do lado inimigo
    {w:2,title:'xapo2',c:()=>{ const A=AW(); return !!(A&&A.k==='apo'&&!A.brk)&&W().heroAlive&&exFoes().some(p=>p.apoF)&&!xD('apo2'); },f:()=>{ const w=W(), p=pick(exFoes().filter(p=>p.apoF)); xSet('apo2'); p.known=true;
      decide({title:'적 진영의 편지',body:'숙소 베개 밑에 편지가 있었다. 적 진영 마스터의 필체였다. 진영과 상관없이 한 번 만나 이야기하자고 적혀 있었다.',war:true,choices:[
        {t:'만나러 간다',auto:true,d:'상대 정보 크게 · 상대도 당신을 알게 된다',f:()=>{ addIntel(p,30); kGain(p,'S',10,'talk'); xSay(p,'reply'); xWish(p); return '포도밭 끝의 오두막이었다. 상대는 혼자 왔다. 두 진영 모두 이 전쟁의 끝을 모른다는 데 둘 다 동의했다.'; }},
        {t:'진영에 넘긴다',d:'같은 진영 동맹 전원과 사이가 가까워진다',f:()=>{ w.pairs.filter(x=>x.ally&&x.alive&&x.apoF).forEach(x=>{ x.owe=(x.owe||0)+1; }); return '편지는 회의 탁자 위에 펼쳐졌다. 그날 밤 적 진영의 오두막이 불탔다.'; }},
        {t:'태운다',d:'정신 +2',f:()=>{ add({will:2}); return '편지가 다 타기 전에 마지막 줄이 보였다. 기다리겠다고 적혀 있었다.'; }}]}); }},
  );
  // trégua de dois dias: acaba ao amanhecer do dia marcado
  function expTruceEnd(){ const w=W(); if(!w||!w.pairs) return; const fin=finalToday(); for(const p of w.pairs) if(p.xTr&&(w.day>=p.xTr||fin)){ p.xTr=0; if(!p.fkTr) p.truce=false; if(p.alive&&w.heroAlive&&!w.ended) log('종이학과의 약속이 끝났다. 오늘 밤부터 다시 적이다.','notice'); } }
  { const f0=dawn; dawn=function(){ expTruceEnd(); const r=f0.apply(this,arguments); expTruceEnd(); return r; }; }
  // noite final com só aliados restantes (dois ou mais): nenhum ramo de checkEnd cobria e a fila girava sem fim. O Graal desfaz as alianças.
  { const f0=checkEnd; checkEnd=function(){ const w=W();
      if(w&&!w.ended&&!S.dead&&w.heroAlive&&w.final&&!w.fk&&!(w.fn&&!w.fn.done)&&!(w.tour&&!w.tour.done)&&!(CXW&&CXW())){ const o=contracted();
        if(o.length>=2&&o.every(p=>p.ally)){ o.forEach(p=>{ p.ally=false; p.allyGone=true; }); log('마지막 밤, 손등의 령주가 동맹의 약속을 태워 버렸다. 성배 앞에서는 남은 조가 모두 적이다.','war'); } }
      return f0.apply(this,arguments); }; }
/* EXP1209:END */
