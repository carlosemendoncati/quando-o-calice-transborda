/* V2_1210:VEIL — ideia 6: o véu durante a guerra. Civis, mídia, Igreja e Associação reagem ao que o público viu.
     w.exposure continua sendo o que os INIMIGOS sabem de você (média de p.k). O véu é outra conta: w.vl.h (0~100)
     = o quanto o mundo comum viu. Sobe com luta em bairro cheio, luta de dia e Fantasma Nobre; desce devagar a cada
     manhã sem luta. Quatro limiares abrem uma cena com escolha (nunca só castigo), uma por noite, antes da decisão
     da noite. O que sobra no fim da guerra vira o ponto de partida do véu do pós-guerra (pwBigEnsure). */
  const VL_TH=[25,45,65,85];
  function vlOf(){ const w=W(); if(!w) return null; const v=w.vl&&typeof w.vl==='object'?w.vl:(w.vl={});
    v.h=clamp(+v.h||0); v.seen=Math.max(0,Math.min(4,v.seen|0)); if(!Array.isArray(v.feed)) v.feed=[]; return v; }
  // a Igreja desafiada baixa os dois últimos limiares
  const vlTh=v=>VL_TH.map((t,i)=>i>=2&&v.church==='defy'?t-10:t);
  function vlLoc(b){ const m=typeof cmap==='function'?cmap():null; if(!m) return null;
    if(b&&b.ctx&&b.ctx.final) return 0; if(m.pat!=null&&m.d[m.pat]) return m.pat;
    const e=b&&b.e; if(b&&b.ctx&&b.ctx.attack&&e&&e.cd!=null&&m.d[e.cd]) return e.cd; return m.base; }
  // fim de cada luta: quanto o bairro viu
  function vlFight(b){ const w=W(), v=vlOf(); if(!v||!b||b.vlDone||!b.e) return; b.vlDone=1;
    const m=typeof cmap==='function'?cmap():null, loc=vlLoc(b), pop=m&&loc!=null?m.d[loc].pop:2, day=w.tod==='낮', h=hero();
    let x=3+pop*3+(day?6:0)+Math.min(6,b.round|0)+(b.vlNP||0);
    if(b.vlNP&&h&&!FICT.has(h.id)) x+=2;              // lenda conhecida: o Fantasma Nobre tem nome
    try{ if(typeof foeArc==='function'&&foeArc(b.e)==='guard') x-=3; }catch(_){}
    if(v.jr) x+=2;                                     // o jornalista está sempre por perto
    x=Math.max(1,Math.round(x)); v.h=clamp(v.h+x); v.lb=w.day; v.lastLoc=loc;
    if(x<10) return;
    const D=m&&loc!=null?m.d[loc].n:'도시', k=x>=20?'news':x>=14?'video':'rumor';
    v.feed.push({d:w.day,n:D,k,x}); if(v.feed.length>8) v.feed.shift();
    if(k==='rumor') log(`${D} 쪽에서 밤새 이상한 소리를 들었다는 이야기가 돌았다.`,'war');
    else if(k==='video') log(`${D}에서 찍힌 흔들리는 영상이 하룻밤 사이에 퍼졌다. 빛의 줄기와 사람 같지 않은 그림자가 찍혀 있었다.`,'war');
    else log(`아침 신문 사회면에 ${D}의 사진이 실렸다. 부서진 벽과 녹은 가로등. 기사는 원인을 몰랐다.`,'war'); }
  function vlFoe(){ return alivePairs().filter(p=>p.alive&&!p.ally&&(p.known||p.intel>=60)&&!p.cx); }
  // 네 개의 장면: 각 선택지는 nightDecision으로 돌아간다
  function vlScene(st){ const w=W(), v=vlOf(), h=hero(), back=r=>{ w.queue.push(()=>nightDecision()); return r; };
    const m=typeof cmap==='function'?cmap():null;
    if(st===1) return decide({title:'퍼지는 영상',body:'지난 싸움을 본 사람이 있다. 영상 몇 개와 소문이 돌고 있다. 아직은 괴담 수준이다.',war:true,choices:[
      {t:'기억을 지운다',d:'마력 −4 · 정신 −3 · 노출된 정도 크게 ↓',f:()=>{ add({mana:-4,will:-3}); v.h=clamp(v.h-16); v.erase=(v.erase||0)+1; return back('목격자를 하나씩 찾아가 암시를 걸었다. 마지막 사람은 끝까지 당신 얼굴을 보며 무언가를 기억해 내려 했다.'); }},
      {t:'그럴듯한 설명을 흘린다',d:'지식 판정 · 가스 누출, 변압기 사고',auto:true,f:()=>{ const ok=S.st.lore>=35||ch(.5); v.h=clamp(v.h-(ok?14:5)); if(ok) add({lore:1}); return back(ok?'다음 날 뉴스는 노후 변압기 폭발이라고 보도했다. 영상은 조작이라는 댓글이 위로 올라갔다.':'설명이 너무 매끄러웠다. 오히려 의심하는 사람이 늘었다.'); }},
      {t:'돈으로 입을 막는다',d:'재산 −6 · 노출된 정도 ↓',off:(S.wealth|0)<6,f:()=>{ add({wealth:-6}); v.h=clamp(v.h-11); return back('영상을 올린 계정 세 개가 하루 만에 사라졌다. 돈을 받은 사람은 고맙다는 말도 하지 않았다.'); }},
      {t:'소문을 즐긴다',d:'신뢰 ↑ · 모든 조가 서번트 정보를 얻는다',f:()=>{ v.fame=Math.max(v.fame||0,1); w.trust=clamp(w.trust+4); kAdd('S',10,'all','seen'); v.h=clamp(v.h+4); return back('밤의 괴인이라는 이름이 붙었다. 서번트는 그 이름이 마음에 든다는 얼굴이었다.'); }}]});
    if(st===2){ const fs=vlFoe();
      return decide({title:'감독관의 소환장',body:'교회에서 사람이 왔다. 감독관이 당신을 부른다. 신비를 지키는 것은 참가 조건이라는 말을 덧붙였다.',war:true,choices:[
        {t:'출두한다',d:'정신 −2 · 노출된 정도 크게 ↓ · 교회와의 관계 유지',auto:true,f:()=>{ add({will:-2}); v.h=clamp(v.h-20); v.church='ok'; return back('감독관은 한 시간 동안 규칙을 읽어 주었다. 마지막에 다음은 없다고 말했다.'); }},
        {t:'무시한다',d:'교회가 적이 된다 · 다음 개입이 빨라진다',f:()=>{ v.church='defy'; v.h=clamp(v.h+5); return back('소환장은 난로에 넣었다. 다음 날부터 교회 앞을 지날 때마다 누군가 창문 뒤에서 보고 있었다.'); }},
        ...(fs.length?[{t:'다른 조를 고발한다',d:'노출된 정도 ↓ · 그 조가 교회의 압박을 받는다',f:()=>{ const p=pick(fs); p.hp=clamp(p.hp-10); p.vlAcc=w.day; v.h=clamp(v.h-10); v.church='ok'; return back(`감독관은 ${pName(p)} 조의 이름을 받아 적었다. 그 조의 거처 앞에 사제복 차림의 사람들이 서기 시작했다.`); }}]:[])]}); }
    if(st===3){ const loc=v.lastLoc!=null?v.lastLoc:(m?m.base:null), D=m&&loc!=null?m.d[loc].n:'도시';
      if(m&&loc!=null&&m.d[loc]) m.d[loc].cord=w.day+2;
      return decide({title:'봉쇄',body:`경찰이 ${D} 일대에 통제선을 쳤다. 같은 날 협회의 집행자가 도시에 들어왔다는 연락이 왔다. 집행자는 문제를 일으킨 마술사를 처리하러 온다.`,war:true,choices:[
        {t:'협회와 거래한다',d:'재산 −10 · 노출된 정도 크게 ↓',off:(S.wealth|0)<10,f:()=>{ add({wealth:-10}); v.h=clamp(v.h-25); v.assoc='deal'; return back('집행자는 서류 한 장을 내밀었다. 금액 아래에 당신의 가문 이름을 적는 칸이 있었다.'); }},
        {t:'거처를 옮긴다',d:'결계 −15 · 노출된 정도 ↓ · 다른 조가 거처를 잃는다',auto:true,f:()=>{ w.fort=clamp(w.fort-15); kAdd('L',-20,'all',''); v.h=clamp(v.h-15); v.assoc='fled'; return back('짐은 가방 두 개로 줄었다. 새 거처의 결계는 아직 얇다.'); }},
        {t:'집행자와 맞선다',d:'서번트 건강 ↓ · 노출된 정도 크게 ↓ · 협회가 적이 된다',f:()=>{ w.hp=clamp(w.hp-ri(8,16)); v.h=clamp(v.h-25); v.assoc='enemy'; if(w.hp<=0){ w.hp=1; } return back(`집행자는 ${h.name}의 첫 일격을 받고 물러났다. 떠나기 전에 당신의 얼굴을 오래 보았다.`); }}]}); }
    if(st===4) return decide({title:'따라붙은 기자',body:'같은 사람을 사흘째 본다. 카메라를 든 기자다. 당신이 가는 곳마다 한 블록 뒤에 있다.',war:true,choices:[
      {t:'기억을 지운다',d:'마력 −6 · 정신 −4 · 노출된 정도 크게 ↓',auto:true,f:()=>{ add({mana:-6,will:-4}); v.h=clamp(v.h-22); v.erase=(v.erase||0)+1; return back('기자는 다음 날 같은 골목에서 길을 물었다. 당신이 누구인지는 모르는 얼굴이었다. 수첩의 몇 장이 찢겨 있었다.'); }},
      {t:'기자를 이용한다',d:'매일 아침 다른 조의 정보 · 노출된 정도는 계속 오른다',f:()=>{ v.jr=1; return back('기자에게 다른 조의 흔적을 흘렸다. 기자는 당신보다 그쪽을 더 열심히 쫓기 시작했다.'); }},
      {t:'모든 것을 이야기한다',d:'신뢰 크게 ↑ · 모든 조가 당신을 알게 된다 · 전쟁이 끝나도 잊히지 않는다',f:()=>{ v.fame=2; w.trust=clamp(w.trust+8); kAdd('M',15,'all','seen'); kAdd('S',15,'all','seen'); v.h=100; return back('녹음기는 두 시간 동안 돌아갔다. 기자는 다 듣고 나서 이것을 믿을 사람이 있겠느냐고 물었다.'); }}]});
  }
  function vlDue(){ const w=W(), v=vlOf(); if(!v||!w.heroAlive||w.ended||w.final||w.out||S.dead) return 0; if(w.fn&&!w.fn.done) return 0;
    const th=vlTh(v); return v.seen<4&&v.h>=th[v.seen]?v.seen+1:0; }
  { const _vN0=nightDecision; nightDecision=function(){ try{ const st=vlDue(); if(st){ vlOf().seen=st; return vlScene(st); } }catch(e){ try{ console.warn('veil',e); }catch(_){} } return _vN0.apply(this,arguments); }; }
  // Fantasma Nobre: o espetáculo que mais se vê
  { const _vC0=clash; clash=function(bonus,kind){ try{ const b=W().battle; if(b&&kind==='art'&&b._vlR!==b.round){ b._vlR=b.round; b.vlNP=(b.vlNP||0)+(npRole(hero())==='F'?7:5); } }catch(_){} return _vC0.apply(this,arguments); }; }
  { const _vE0=endBattle; endBattle=function(){ try{ vlFight(W().battle); }catch(e){ try{ console.warn('veil',e); }catch(_){} } return _vE0.apply(this,arguments); }; }
  // manhã: sem luta o véu se recompõe; com o jornalista usado, um rastro novo e mais exposição
  { const _vD0=dawnEvent; dawnEvent=function(){ try{ const w=W(), v=vlOf();
      if(v&&w.heroAlive&&!w.ended){ const quiet=v.lb==null||v.lb<w.day-1; v.h=clamp(v.h-(quiet?4:1));
        if(v.jr){ v.h=clamp(v.h+2); const t=alivePairs().filter(p=>!p.ally&&!p.cx&&(p.intel||0)<90); if(t.length){ const p=pick(t); addIntel(p,8,'trace'); if(ch(.3)) log('기자의 메모가 문틈에 끼워져 있었다. 다른 조의 거처 근처에서 찍은 사진 한 장이 함께 있었다.','war'); } } } }catch(_){} return _vD0.apply(this,arguments); }; }
  // 통제선이 쳐진 구역은 순찰할 수 없다
  { const _vP0=cityPatrol; cityPatrol=function(i){ try{ const w=W(), m=cmap(); if(m&&m.d[i]&&m.d[i].cord>=w.day){ log(`${m.d[i].n}에는 경찰 통제선이 쳐져 있었다. 돌아섰다.`,'war'); return; } }catch(_){} return _vP0.apply(this,arguments); }; }
  // na lista de patrulha, o bairro isolado aparece desligado (o aviso acima fica só como rede de segurança)
  let VL_PICK=0;
  { const _vK0=cityPick; cityPick=function(){ VL_PICK=1; try{ return _vK0.apply(this,arguments); } finally{ VL_PICK=0; } }; }
  { const _vDc0=decide; decide=function(d){ try{ if(VL_PICK&&d&&Array.isArray(d.choices)){ const w=W(), m=cmap(); if(m) d.choices.forEach((c,i)=>{ if(m.d[i]&&m.d[i].cord>=w.day&&c.t===m.d[i].n){ c.off=true; c.d='경찰 통제선 · 지금은 순찰할 수 없다'; } }); } }catch(_){} return _vDc0.apply(this,arguments); }; }
  // 끝: 전쟁의 véu가 pós-guerra의 véu가 된다
  { const _vW0=warOver; warOver=function(){ try{ const w=W(), v=w&&w.vl;
      if(v&&S.flags){ if(w.vlN==null) w.vlN=(S.flags.warVeilN|0)+1; S.flags.warVeilN=w.vlN; S.flags.warVeil=Math.round(clamp(+v.h||0)); if(v.fame) S.flags.vlFame=v.fame; if(v.church) S.flags.vlChurch=v.church; if(v.assoc) S.flags.vlAssoc=v.assoc;
        if(!w.vlEnd&&(v.h>=70||v.fame===2)){ w.vlEnd=1; log('이번 전쟁은 감춰지지 않았다. 도시 사람들은 그 겨울 밤하늘에서 본 것을 오래 이야기했다.','war'); } } }catch(_){} return _vW0.apply(this,arguments); }; }
  { const _vB0=pwBigEnsure; pwBigEnsure=function(){ const B=_vB0.apply(this,arguments); try{ const f=S&&S.flags;
      if(B&&B.veil&&f&&f.warVeil!=null&&B.veil.fromWar!==(f.warVeilN||1)){ B.veil.fromWar=f.warVeilN||1; const x=clamp(+f.warVeil||0);
        B.veil.exposure=clamp(Math.max(B.veil.exposure,Math.round(8+x*.6))); B.veil.w0=B.veil.exposure; B.veil.heat=clamp(Math.round(x*.3));
        if(f.vlFame===2) B.veil.stance='open'; else if(f.vlFame) B.veil.stance='myth';
        if(B.factions){ if(f.vlChurch==='defy') B.factions.church=clamp((B.factions.church||0)-12,-100,100); if(f.vlAssoc==='enemy') B.factions.assoc=clamp((B.factions.assoc||0)-12,-100,100); if(f.vlAssoc==='deal') B.factions.assoc=clamp((B.factions.assoc||0)+6,-100,100); } } }catch(_){} return B; }; }
  const VL_K={rumor:'소문',video:'영상',news:'기사'};
  function veilView(){ const w=S&&S.war; if(!w||!w.pairs) return null; const v=vlOf(), th=vlTh(v), m=typeof cmap==='function'?cmap():null;
    const tier=v.h>=th[3]?'공공연한 비밀':v.h>=th[2]?'수사 대상':v.h>=th[1]?'교회가 주시':v.h>=th[0]?'괴담':'감춰짐';
    return {h:Math.round(v.h),tier,th,next:v.seen<4?th[v.seen]:null,seen:v.seen,church:v.church||null,assoc:v.assoc||null,jr:!!v.jr,fame:v.fame||0,
      feed:v.feed.slice(-5).map(f=>({d:f.d,n:f.n,k:VL_K[f.k]})),cord:m?m.d.map((d,i)=>d.cord>=w.day?i:-1).filter(i=>i>=0):[]}; }
/* V2_1210:VEIL:END */
