/* V2_1210:HEIR — ideia 10: a próxima geração jogável. Herdeiro de uma vida com guerra, até três gerações */
  const HEIR_MAX=3;
  const heirTxt=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').slice(0,n||40);
  // o pacote vem do localStorage do jogador: tudo passa por aqui antes de entrar no motor
  function heirSan(h){ if(!h||typeof h!=='object'||h.v!==1) return null;
    const g=Math.max(2,Math.min(HEIR_MAX,h.g|0)); if(!h.parent||!h.sur) return null;
    const line=(Array.isArray(h.line)?h.line:[]).slice(-HEIR_MAX).map(x=>({n:heirTxt(x&&x.n),y:x&&x.y|0,hero:heirTxt(x&&x.hero),out:heirTxt(x&&x.out,12)}));
    return {v:1,g,line,parent:heirTxt(h.parent),sur:heirTxt(h.sur,20),city:heirTxt(h.city,60),kind:h.kind==='kin'?'kin':'child',
      circ:Math.max(0,Math.min(5,h.circ|0)),hero:H_BY[h.hero]?h.hero:null,trust:Math.max(0,Math.min(100,h.trust|0)),
      foes:(Array.isArray(h.foes)?h.foes:[]).slice(0,2).map(x=>heirTxt(x,30)).filter(Boolean),ally:h.ally?heirTxt(h.ally,30):null,
      broke:!!h.broke,scars:Math.max(0,Math.min(9,h.scars|0)),wealth:Math.max(0,Math.min(60,h.wealth|0)),out:heirTxt(h.out,12),ev:{}}; }
  // a vida que acabou: pode deixar herdeiro?
  function heirOffer(){ if(!S||!S.dead||!S.hero) return null;
    const g=(S.heir?S.heir.g:1)+1, kid=pwKid(); if(g>HEIR_MAX) return null;
    const kind=kid?'child':(S.fam&&S.fam.sib)?'kin':null; if(!kind) return null;
    const h=H_BY[S.hero], w=S.war||{};
    const foes=(w.pairs||[]).filter(p=>p.alive&&p.master&&!p.ally&&p.known&&p.mname).map(p=>p.mname).slice(0,2);
    const me={n:S.name,y:S.warYear||S.year,hero:h?h.name:'',out:S.flags.war||''};
    return {v:1,g,line:(S.heir?S.heir.line:[]).concat([me]).slice(-HEIR_MAX),parent:S.name,sur:S.sur||'',city:S.city&&S.city.n||'',kind,kidName:kid?kid.name:null,
      circ:Math.max(0,Math.min(5,Math.max(kid&&kid.circ||0,(S.circuit|0)-1))),hero:S.hero,trust:Math.round(w.trust||0),foes,ally:S.flags.allyName||null,
      broke:!!((w.gRep||0)>0||S.flags.geasMark),scars:(S.mScars||[]).length,wealth:Math.round(Math.min(60,(S.wealth||0)*.4)),out:S.flags.war||''}; }
  // fim de linhagem: a terceira geração atravessou a guerra viva
  function heirLineEnd(){ return !!(S&&S.heir&&S.heir.g>=HEIR_MAX&&S.hero&&['victor','survived','shared','withdrew'].includes(S.flags.war)); }
  { const _hN0=newLife; newLife=function(opt){ opt=opt||{}; const h=heirSan(opt.heir);
      const o=h?Object.assign({},opt,{city:h.city||opt.city,bond:h.hero?{id:h.hero,p:Math.max(opt.bond&&opt.bond.p||0,h.trust>=60?.55:.35)}:opt.bond}):opt;
      const r=_hN0.call(this,o); if(h&&S) heirApply(h); return r; }; }
  function heirApply(h){ const old=S.sur;
    S.heir=h; if(h.sur&&old&&S.name.includes(old)) S.name=S.name.replace(old,h.sur); S.sur=h.sur||S.sur;
    S.circuit=Math.max(S.circuit|0,h.circ); S.st.mana=Math.max(S.st.mana,clamp(S.circuit*7)); S.wealth=(S.wealth||0)+h.wealth;
    S.flags.heirOf=h.parent; S.flags.heirG=h.g; }
  // infância assombrada: aos 7, 12 e 16 anos
  function heirYear(){ const h=S&&S.heir; if(!h||S.dead||S.phase!=='life') return; const ev=h.ev=h.ev||{}, P=h.parent, hn=h.hero&&H_BY[h.hero]?H_BY[h.hero].name:'';
    if(S.age===7&&!ev.a){ ev.a=1;
      log(h.kind==='child'?`부모 ${P}의 이야기를 처음 들었다. 어느 겨울, 성배전쟁에 나갔던 사람이다.`:`친척 어른 ${P}의 이야기를 처음 들었다. 어느 겨울, 성배전쟁에 나갔던 사람이다.`);
      if(hn) log(`그 곁에는 ${hn}${J(hn,이)} 있었다고 했다. 집 안 어딘가에 그 이름이 적힌 쪽지가 남아 있다.`);
      add({lore:3}); }
    if(S.age===12&&!ev.b){ ev.b=1;
      if(h.broke){ log('손등에 검은 문양이 떠올랐다. 깨진 계약은 대를 넘어서도 값을 받으러 온다.','loss'); add({health:-6,will:4}); S.flags.heirMark=1; }
      else if(h.ally){ log(`${h.ally}${J(h.ally,이)} 찾아왔다. 부모 대의 동맹이었다는 그 사람은 마술의 기초를 가르쳐 주겠다고 했다.`); add({lore:8,mana:5}); if(!isMage()) S.flags.awakened=true; }
      else if(h.foes.length){ log(`${h.foes[0]}${J(h.foes[0],이)} 집 앞을 지나갔다. 부모 대의 적이었다. 그날 밤 집 안의 결계가 처음으로 울렸다.`,'war'); add({will:6}); }
      else { log('성배전쟁이 끝난 뒤 집안이 받은 편지 묶음을 찾았다. 대부분은 읽을 수 없는 문자였다.'); add({lore:4}); } }
    if(S.age===16&&!ev.c){ ev.c=1;
      if(hn) log(`꿈에서 ${hn}${J(hn,을)} 보았다. 그쪽은 당신을 알아보는 것 같았다.`); else log('꿈에서 낯선 전장을 보았다. 깨어나 보니 손바닥이 뜨거웠다.');
      if(h.scars) log('그 사람의 몸에 남아 있던 흉터들이 기억났다. 무엇과 싸워서 생긴 것인지는 끝내 묻지 못했다.'); }
  }
  { const _hY0=advanceYear; advanceYear=function(){ const r=_hY0.apply(this,arguments); try{ heirYear(); }catch(_){} return r; }; }
  // 세대의 전쟁: 성배는 피를 알아본다
  function heirWar(){ const w=W(), h=S.heir; if(!h||w.heirSeen) return; w.heirSeen=1;
    log(`성배가 당신의 피를 알아보았다. ${h.parent}의 핏줄이 다시 전쟁에 섰다.`,'war');
    if(h.hero&&S.hero===h.hero){ w.trust=clamp((w.trust||0)+15); const hn=hero().name; log(`${hn}${J(hn,이)} 당신의 얼굴을 오래 보았다. “그 사람의 눈이다.” 처음부터 서로를 아는 사이 같았다.`,'voice'); }
    if(h.out==='victor'){ w.exposure=clamp((w.exposure||0)+10); log('지난 승자의 집안이다. 다른 조들이 처음부터 당신을 눈여겨본다.','war'); }
    else if(h.out==='dead'||h.out==='lost'){ w.sm=clamp(w.sm+15); log('이 땅의 지맥은 그때 흘린 피를 기억한다. 서번트의 마력이 조금 더 차올랐다.','war'); }
    if(h.foes.length){ const T=contracted().filter(p=>!p.ally); if(T.length){ const p=T[(h.g+T.length)%T.length]; p.provoked=2; p.heirFoe=h.foes[0];
      log(`참가자 가운데 ${h.foes[0]}${J(h.foes[0],과)} 이어진 사람이 있다는 말이 돌았다. 부모 대의 원한이다.`,'war'); } }
  }
  { const _hW0=nightDecision; nightDecision=function(){ try{ if(S&&S.heir&&S.war&&S.war.heroAlive&&!S.war.heirSeen) heirWar(); }catch(_){} return _hW0.apply(this,arguments); }; }
  function heirView(){ if(!S) return null; return {g:S.heir?S.heir.g:1,heir:S.heir?{parent:S.heir.parent,line:S.heir.line.slice(),kind:S.heir.kind}:null,offer:heirOffer(),lineEnd:heirLineEnd()}; }
/* V2_1210:HEIR:END */
