/* V2_1210:CITY:START — 아이디어 1+2: 도시를 구역판으로, 살아 있는 전쟁 (dev/v2/city.js) */
  // 구역 8개: 0번은 성배의 자리(중심), 1~7번은 도시의 장소 5곳 + 일반 구역 2곳이 둘레를 이룬다.
  // 구역마다 레이라인(1~3)과 인구(1~3, 높을수록 눈에 띈다)와 주인(나 'me' · 조 번호 · 없음)이 있다.
  // 밤마다 NPC 조끼리의 싸움이 구역 위에서 일어나고, 이긴 쪽이 구역을 가져간다. 아침에는 전쟁 신문이 온다.
  const CTY_GEN=[['병원 지구',1,3],['공동묘지',2,1],['대학가',1,2],['항만 창고',2,1],['주택가',1,3],['공업 지대',2,1]];
  const CTY_POS=[[50,50],[50,11],[84,27],[87,67],[61,91],[26,89],[11,58],[19,22]];
  const CTY_ADJ=[[1,2,3,4,5,6,7],[0,2,7],[0,1,3],[0,2,4],[0,3,5],[0,4,6],[0,5,7],[0,6,1]];
  const CTY_AG={hunt:'사냥',hold:'수성',hide:'잠복',wish:'집념'};
  const ctyAg=p=>({hunter:'hunt',reckless:'hunt',desperate:'hunt',proud:'hold',defensive:'hold',cunning:'hide',naive:'wish'})[p.tac]||'wish';
  const ctyRng=seed=>{ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; };
  const ctyHash=s=>{ let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };
  function cmap(){
    const w=S&&S.war; if(!w||!Array.isArray(w.pairs)||!w.pairs.length) return null;
    if(w.cmap&&w.cmap.v===1) return w.cmap;
    const r=ctyRng(ctyHash(String(S.seed)+':'+cityN()+':cmap')), rp=a=>a[Math.floor(r()*a.length)];
    const sites=((CX()&&CX().sites)||[]).slice(0,5), gen=CTY_GEN.slice().sort(()=>r()-.5);
    const ring=sites.map(n=>[n,1+Math.floor(r()*3),2+Math.floor(r()*2)]); while(ring.length<7) ring.push(gen.shift());
    ring.sort(()=>r()-.5);
    const d=[{n:(CX()&&CX().grail)||'성배의 자리',ley:3,pop:2,own:null,grail:1}].concat(ring.map(([n,ley,pop])=>({n,ley,pop,own:null})));
    const free=[1,2,3,4,5,6,7].sort(()=>r()-.5), base=free.shift();
    d[base].own='me';
    w.pairs.forEach((p,k)=>{ const slot=free.length?free.shift():1+Math.floor(r()*7); p.cd=slot; p.ag=p.ag||ctyAg(p); if(d[slot].own==null&&p.alive) d[slot].own=p.i; });
    w.cmap={v:1,d,base,news:[],omen:null,pat:null,lostBase:0};
    return w.cmap;
  }
  const ctyName=i=>{ const m=cmap(); return m&&m.d[i]?m.d[i].n:'도시'; };
  const ctyWho=p=>p&&(p.known||p.ally)?`${pName(p)} 조`:'정체 모를 조';
  const ctyMine=m=>m.d.map((x,i)=>x.own==='me'?i:-1).filter(i=>i>=0);
  const ctyNear=(m,i)=>i===m.base||CTY_ADJ[m.base].includes(i)||m.d[i].own==='me';
  // 밤이 끝난 뒤: 싸움의 자리, 쓰러진 조, 영역의 이동, 다음 밤의 징조
  function cityAfterNight(m,before){
    const w=W(), L=[]; if(!m) return;
    for(const p of w.pairs) if(p.cd==null||!m.d[p.cd]){ const fr=[1,2,3,4,5,6,7].filter(j=>m.d[j].own==null); p.cd=fr.length?fr[0]:1+(p.i%7); p.ag=p.ag||ctyAg(p); if(p.alive&&m.d[p.cd].own==null) m.d[p.cd].own=p.i; }
    const nf=(w.nf||[]).slice();
    for(const [ai,bi] of nf){
      const a=pairBy(ai), b=pairBy(bi); if(!a||!b) continue;
      const loc=b.cd!=null?b.cd:(a.cd!=null?a.cd:0), D=m.d[loc].n, seen=ctyNear(m,loc);
      if(seen){ for(const p of [a,b]) if(p.alive) p.intel=clamp((p.intel||0)+8); }
      const ba=before.get(a.i)||{}, bb=before.get(b.i)||{}, deadA=ba.alive&&!a.alive, deadB=bb.alive&&!b.alive;
      const named=a.known||b.known||seen;
      L.push(pick([`${D}에서 원인 모를 폭발이 있었다.`,`${D} 쪽 하늘이 한동안 하얗게 빛났다.`,`${D}의 가로등이 한 줄로 꺼졌다.`])); if(named) L.push(`${ctyWho(a)}와 ${ctyWho(b)}가 맞붙었다고 한다.`);
      if(deadA||deadB){ const lose=deadB?b:a, win=deadB?a:b;
        L.push(`${D}에서 서번트 하나가 쓰러졌다.`); L.push(lose.known||seen?`쓰러진 것은 ${ctyWho(lose)}였다.`:'정체는 알 수 없다.');
        if(win.alive&&m.d[loc].own!=='me'){ m.d[loc].own=win.i; win.cd=loc; }
      } else if(a.alive&&b.alive&&b.hp<(bb.hp||100)-25&&m.d[loc].own===b.i&&ch(.5)){
        m.d[loc].own=a.i; const to=CTY_ADJ[loc].filter(j=>j&&m.d[j].own==null); b.cd=to.length?pick(to):b.cd;
        if(b.cd!==loc&&m.d[b.cd].own==null) m.d[b.cd].own=b.i;
        L.push(`${ctyWho(b)}가 ${D}에서 물러났다는 소문이다.`);
      }
      if(seen) L.push(`당신의 영역 가까이에서 일어난 일이라, 둘의 움직임을 똑똑히 보았다.`);
    }
    // 싸움 말고 사라진 조(마스터 사망 · 소멸 등)
    for(const p of w.pairs){ const b=before.get(p.i); if(b&&b.alive&&!p.alive&&!nf.some(f=>f.includes(p.i))&&p.cd!=null) L.push(`${m.d[p.cd].n}에 있던 ${ctyWho(p)}의 기척이 끊겼다.`); }
    m.d.forEach(x=>{ if(typeof x.own==='number'){ const p=pairBy(x.own); if(!p||!p.alive) x.own=null; } });
    // 영역 넓히기: 사냥·수성 성향의 조는 옆 구역에 결계를 친다. 지난밤 순찰하지 않은 내 구역도 노린다(본거지 제외는 아님)
    for(const p of contracted()){ if(!p.alive||!p.master||p.cd==null||p.ally) continue;
      const g=p.ag||ctyAg(p); if(g!=='hunt'&&g!=='hold') continue; if(!ch(g==='hunt'?.3:.18)) continue;
      const opts=CTY_ADJ[p.cd].filter(j=>m.d[j].own==null||(m.d[j].own==='me'&&m.pat!==j&&g==='hunt'&&ch(.5)));
      if(!opts.length) continue; const j=pick(opts), was=m.d[j].own; m.d[j].own=p.i;
      if(was==='me'){ L.push(`당신의 영역인 ${m.d[j].n}에 다른 조의 결계가 새로 쳐졌다.`); if(j===m.base){ m.lostBase=w.day; w.exposure=clamp((w.exposure||0)+8); L.push('본거지가 있는 구역을 빼앗겼다. 거처가 드러날 위험이 커졌다.'); } }
    }
    // 다음 밤의 징조: 사냥 성향의 조가 노리는 구역
    const hn=contracted().filter(p=>p.alive&&!p.ally&&p.cd!=null&&(p.ag||ctyAg(p))==='hunt');
    if(hn.length&&ch(.6)){ const p=pick(hn), t=pick(CTY_ADJ[p.cd]); m.omen={i:p.i,d:t,day:w.day+1}; L.push(`오늘 밤 ${m.d[t].n} 쪽에서 무언가 움직일 것 같다.`); } else m.omen=null;
    m.pat=null;
    if(!L.length) L.push(pick(['밤사이 도시는 조용했다. 조용한 것이 더 마음에 걸렸다.','큰일은 없었다. 신문에는 날씨 이야기뿐이었다.']));
    m.news.push({d:w.day,l:L.slice(0,9)}); if(m.news.length>8) m.news.shift();
  }
  // 아침: 영역의 레이라인에서 서번트 마력이 들어오고, 전쟁 신문이 기록에 남는다
  function cityDawn(){
    const w=W(), m=cmap(); if(!m||!w.heroAlive) return;
    const mine=ctyMine(m), inc=mine.reduce((s,i)=>s+m.d[i].ley,0);
    if(inc>0){ w.sm=clamp(w.sm+Math.min(10,inc*1.2)); }
    const pop=mine.reduce((s,i)=>s+m.d[i].pop,0); if(pop>=7) w.exposure=clamp((w.exposure||0)+1);
    const n=m.news[m.news.length-1];
    if(n&&n.d===w.day&&!n.shown){ n.shown=1; log(`「전쟁 신문」 제${w.day}일 아침`,'war'); n.l.forEach(x=>log(x,'war')); }
    if(inc>0&&!m.incSeen){ m.incSeen=1; log(`당신의 영역 ${mine.length}곳에서 레이라인의 마력이 흘러든다. 서번트 마력이 아침마다 오른다.`,'war'); }
  }
  // 밤 행동: 구역 순찰
  function cityPatrol(i){
    const w=W(), m=cmap(); if(!m||!m.d[i]||!w.heroAlive) return;
    const D=m.d[i].n, o=m.d[i].own; w.sm=clamp(w.sm-6); w.roamed=true; m.pat=i;
    for(const p of alivePairs()) if(p.cd!=null&&p.cd!==i&&CTY_ADJ[i].includes(p.cd)&&!p.ally) p.intel=clamp((p.intel||0)+10);
    if(typeof o==='number'){ const p=pairBy(o);
      if(p&&p.alive&&!p.ally){ if(p.known&&!p.truce){ log(`${D}에 쳐진 ${pName(p)} 조의 결계를 찾아 들어갔다.`,'war'); battle(p,{attack:true}); return; }
        addIntel(p,ri(22,34),'trace'); log(`${D}에서 누군가의 결계를 찾았다. 말뚝의 배치에서 주인의 버릇이 보였다.`); return; } }
    if(m.omen&&m.omen.d===i&&m.omen.day===w.day){ const p=pairBy(m.omen.i); m.omen=null;
      if(p&&p.alive&&!p.ally){ addIntel(p,20,'trace'); m.d[i].own='me'; log(`징조대로였다. ${ctyWho(p)}가 ${D} 쪽으로 들어오고 있었다.`,'war'); if(!p.truce) battle(p,{attack:true}); return; } }
    const re=o==='me'; m.d[i].own='me';
    log(re?`${D}의 결계 말뚝을 다시 박았다. 영역은 그대로다.`:`${D} 일대를 돌며 결계 말뚝을 박았다. 이제 이 구역은 당신의 영역이다.`);
    if(i===0&&!re) log('성배의 자리를 쥐었다. 이곳의 레이라인은 도시에서 가장 굵다. 다른 조들도 이 자리를 알고 있다.','war');
  }
  function cityPick(){
    const w=W(), m=cmap(); if(!m) return;
    decide({title:'어느 구역을 돌 것인가',body:'구역마다 레이라인과 인구가 다르다. 내 영역이 된 구역은 아침마다 서번트 마력을 준다. 사람이 많은 구역을 많이 쥐면 눈에 띈다.',war:true,choices:[
      ...m.d.map((x,i)=>{ const p=typeof x.own==='number'?pairBy(x.own):null;
        const st=x.own==='me'?(i===m.base?'본거지 · 결계를 다시 다진다':'내 영역 · 결계를 다시 다진다'):p&&p.alive?(p.ally?`동맹 ${pName(p)} 조의 영역`:p.known?`${pName(p)} 조의 영역 · 결계를 친다`:'누군가의 결계 · 주인을 캔다'):'주인 없음 · 결계를 쳐서 영역으로 삼는다';
        return {t:x.n,d:`${st} · 레이라인 ${'●'.repeat(x.ley)}${'○'.repeat(3-x.ley)} · 인구 ${'●'.repeat(x.pop)}${'○'.repeat(3-x.pop)}`,off:!!(p&&p.alive&&p.ally),f:()=>{ w.queue.unshift(()=>cityPatrol(i)); }}; }),
      BACK]});
  }
  { const _cNight0=npcNight; npcNight=function(){ const m=cmap(), w=W(); const before=m?new Map(w.pairs.map(p=>[p.i,{alive:p.alive,hp:p.hp}])):null;
      const r=_cNight0.apply(this,arguments); try{ if(m&&!w.ended) cityAfterNight(m,before); }catch(e){ try{ console.warn('city',e); }catch(_){} } return r; }; }
  { const _cDawn0=dawnEvent; dawnEvent=function(){ try{ cityDawn(); }catch(e){} return _cDawn0.apply(this,arguments); }; }
  { const _cActs0=classActs; classActs=function(ch_){ const r=_cActs0.apply(this,arguments); try{ const w=W(), m=cmap();
      if(m&&w.heroAlive&&!w.final&&!(w.halt>0)) ch_.push({t:'구역을 순찰한다',d:w.sm<10?'서번트 마력이 모자라다':'도시의 구역 하나를 돌며 결계를 치거나 남의 결계를 캔다',chips:[{l:'영역 · 레이라인 마력',c:'up'},{l:'주변 조 정보 ↑',c:'up'},{l:'서번트 마력 −6',c:'dn'}],off:w.sm<10,f:()=>cityPick()});
    }catch(e){} return r; }; }
  function cityView(){
    const w=S&&S.war, m=cmap(); if(!m) return null;
    const mine=ctyMine(m);
    return {city:cityN(),day:w.day,base:m.base,omen:m.omen&&m.omen.day>=w.day?{d:m.omen.d}:null,inc:Math.min(10,mine.reduce((s,i)=>s+m.d[i].ley,0)*1.2),
      exp:Math.round(w.exposure||0),
      d:m.d.map((x,i)=>{ const p=typeof x.own==='number'?pairBy(x.own):null;
        return {n:x.n,ley:x.ley,pop:x.pop,x:CTY_POS[i][0],y:CTY_POS[i][1],adj:CTY_ADJ[i],grail:!!x.grail,base:i===m.base,
          own:x.own==='me'?{me:1}:p&&p.alive?{i:p.i,cls:p.cls,known:!!(p.known||p.ally),ally:!!p.ally,name:p.known||p.ally?pName(p):null,hero:p.revealed?p.hero:null,ag:(p.intel||0)>=50?CTY_AG[p.ag||ctyAg(p)]:null,hp:p.known?Math.round(p.hp):null}:null}; }),
      news:m.news.slice(-6).map(n=>({d:n.d,l:n.l.slice()}))};
  }
/* V2_1210:CITY:END */
