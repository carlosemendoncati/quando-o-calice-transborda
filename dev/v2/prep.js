/* V2_1211:PREP — ideia 9: preparação longa jogável. Boatos da guerra, estudo dos rivais, catalisador disputado, ritual com variáveis */
  // estado: S.prep={rum,study,heat,offer,sold,rit,ritDone}. Tudo opcional: a escolha automática é sempre o atalho
  function prepS(){ if(!S.prep||typeof S.prep!=='object') S.prep={rum:0,study:0,heat:0,offer:0,sold:0,rit:'',ritDone:0}; return S.prep; }
  const prepLeft=()=>S&&S.warAge>0?S.warAge-S.age:99;
  // 1) a guerra anunciada: três, dois e um ano antes
  function prepYear(){ if(!S||S.dead||S.phase!=='life'||S.warYear>0&&S.hero) return; const p=prepS(), L=prepLeft(), mage=knowsWar();
    if(L===3&&p.rum<1){ p.rum=1;
      log(mage?'협회에서 누군가 이 도시의 잔이 다시 차오른다고 말했다. 아무도 웃지 않았다.':'오컬트 잡지에 이 도시에서 한 세대마다 되풀이되는 의식 이야기가 실렸다. 사진은 멀리서 찍은 한 장뿐이었다.'); add({lore:2}); }
    if(L===2&&p.rum<2){ p.rum=2;
      if(mage){ p.study=1; log('겨울 내내 지난 전쟁들의 기록을 읽었다. 기록마다 쓴 사람의 필체를 알아보게 되었다.'); add({lore:4}); }
      else log('역 가판대에 같은 낡은 신문이 다시 놓여 있었다. 누가 두고 가는지 아무도 몰랐다.'); }
    if(L===1&&p.rum<3){ p.rum=3; const n=(S.relics||[]).length;
      if(n){ p.heat=1; log('보낸 사람 없는 편지가 당신의 촉매에 대해 물었다. 물건의 이름까지 알고 있었다.','war'); }
      else if(mage) log('성유물 경매가 갑자기 비싸졌다. 누군가 전부 사들이고 있었다.'); } }
  { const _pY0=advanceYear; advanceYear=function(){ const r=_pY0.apply(this,arguments); try{ prepYear(); }catch(_){} return r; }; }

  // 2) o catalisador disputado: alguém oferece dinheiro; recusar atrai roubo. Vender pode tirar você da guerra
  function prepOfferOk(again){ return !again&&S&&knowsWar()&&(S.relics||[]).length>0&&!prepS().offer&&!(typeof altOn==='function'&&altOn())&&!(typeof fkOn==='function'&&fkOn()); }
  function prepPrice(){ return 14+8*(S.relics||[]).length; }
  function prepOffer(again,_pP0){ const p=prepS(); p.offer=1; preStep('prelude'); const n=(S.relics||[]).length, pr=prepPrice();
    decide({manual:true,title:'촉매를 사겠다는 사람',body:'회색 장갑을 낀 남자가 문 앞에서 기다리고 있었다. 현금을 내밀며 촉매를 팔라고 했다. 돈을 받든 안 받든 다시 오겠다고 했다.',choices:[
      {t:'거절하고 지킨다',auto:true,d:'그는 훔치러 올 것이다 · 지식과 마력이 버팀목',f:()=>{ const v=S.st.lore+S.st.mana+ri(0,40);
        if(chk('마력·지식',v,105)){ p.heat=2; log('사흘째 밤, 금고 경보가 울렸다. 자물쇠가 반쯤 녹다가 멈췄다. 촉매는 제자리에 있었다.','war'); }
        else { const lost=pick(S.relics); S.relics=S.relics.filter(x=>x!==lost); p.heat=0; log('어느 아침 금고가 열려 있었다. 꼬리표만 남아 있었다.','loss'); }
        _pP0(); }},
      {t:'팔고 촉매 없이 싸운다',d:`재산 +${pr} · 성배는 당신과 닮은 누군가를 고른다`,f:()=>{ add({wealth:pr}); S.relics=[]; p.sold=1; p.heat=0; log('남자는 지폐를 두 번 셌다. 촉매를 손수건에 싸서 가져갔다.','ev'); _pP0(); }},
      ...(apoOn()?[]:[{t:'팔고 전쟁에서 빠진다',d:`재산 +${pr+10} · 이번 생에는 전쟁이 없다`,f:()=>{ add({wealth:pr+10,will:-2}); S.relics=[]; p.sold=2;
        fxOnly({t:'end',k:'refused'}); S.warState='refused'; S.flags.war='refused'; S.flags.soldCat=1; offscreenWar();
        log('남자는 봉투를 이미 준비해 두고 있었다. 그 겨울 손등에 떠오른 문양은 며칠 만에 옅어졌다.','ev'); log(S.oldWar.summary,'ev'); startEpilogue(); }}])]}); }
  { const _pP0=warPrelude; warPrelude=function(again){ try{ if(prepOfferOk(again)){ prepOffer(again,_pP0); return; } }catch(e){ console.error('prep',e); } return _pP0.apply(this,arguments); }; }

  // 3) o ritual: lugar, oferenda e hora. A escolha automática invoca já, sem nada a mais
  const PREP_RIT={ley:{sm:14,exp:8},blood:{sm:22,hp:-12},moon:{sm:8,trust:6}};
  function prepRitOk(){ return S&&knowsWar()&&!prepS().ritDone&&!S.bondTry&&!(typeof altOn==='function'&&altOn()&&S.alt&&S.alt.k==='seraph')&&!(S.fake&&S.fake.cat); }
  { const _pC0=summonCast; summonCast=function(){ if(!prepRitOk()) return _pC0.apply(this,arguments); const p=prepS(); p.ritDone=1; preStep('cast');
      decide({manual:true,title:'의식',body:'원은 준비되었다. 어디서, 무엇을 바쳐, 언제 부를지가 남았다.',choices:[
        {t:'지금 부른다',auto:true,d:'더 준비하지 않는다',f:()=>{ p.rit=''; _pC0(); }},
        {t:'영맥 위에서',d:'서번트 마력 +14 · 눈에 띈다',f:()=>{ p.rit='ley'; log('닫힌 성당 지하로 분필을 들고 갔다. 영맥이 얕게 지나가는 곳이다.','ev'); _pC0(); }},
        {t:'피를 더 바친다',d:'서번트 마력 +22 · 건강 −12',f:()=>{ p.rit='blood'; add({health:-12}); log('손바닥을 다시 그었다. 원이 필요한 것보다 더 마셨다.','ev'); if(S.st.health<=0){ S.flags.war='dead'; die('의식 중 실혈'); return; } _pC0(); }},
        {t:'보름을 기다린다',d:'서번트 마력 +8 · 신뢰 +6',f:()=>{ p.rit='moon'; log('나흘 밤을 기다렸다. 닷새째, 지붕 위로 보름달이 떠 있었다.','ev'); _pC0(); }}]}); }; }
  { const _pD0=doSummon; doSummon=function(id){ const r=_pD0.apply(this,arguments); try{ prepAfter(id); }catch(e){ console.error('prep',e); } return r; }; }
  function prepAfter(id){ const w=W(), p=S&&S.prep; if(!w||!p||w.prepSeen) return; w.prepSeen=1; const R=PREP_RIT[p.rit];
    if(R){ w.sm=clamp(w.sm+R.sm); if(R.exp) w.exposure=clamp((w.exposure||0)+R.exp); if(R.trust) w.trust=clamp((w.trust||0)+R.trust); }
    // 4) catalisador forte atrai olhares: quem o disputou já sabe o que você trouxe
    if(id&&p.heat){ w.exposure=clamp((w.exposure||0)+6*p.heat); log('촉매를 두고 다툰 자들은 이미 당신이 누구를 불렀는지 안다.','war'); }
    if(!id&&p.sold===1){ w.trust=clamp((w.trust||0)+6); log('촉매 없이 당신과 닮은 누군가가 왔다. 생각보다 빨리 서로를 알아보았다.','war'); } }
  // 5) o estudo rende na primeira noite: um rival já tem rosto
  { const _pN0=nightDecision; nightDecision=function(){ try{ const w=S&&S.war; if(w&&w.heroAlive&&S.prep&&S.prep.study&&!w.prepStudy){ w.prepStudy=1;
        const T=contracted().filter(q=>!q.ally&&q.alive); if(T.length){ const q=T[0]; addIntel(q,5,'trace'); log('지난 기록에서 본 이름 하나가 이번 전쟁에 있다. 그 가문의 움직이는 방식을 알아보았다.','war'); } } }catch(_){} return _pN0.apply(this,arguments); }; }
  function prepView(){ if(!S) return null; const p=S.prep||{}; return {rum:p.rum|0,study:!!p.study,heat:p.heat|0,offer:!!p.offer,sold:p.sold|0,rit:p.rit||'',ritDone:!!p.ritDone,left:prepLeft()}; }
/* V2_1211:PREP:END */
