/* V2_1210:BOND — ideia 8: vínculo que vira poder. A dupla cresce durante a guerra, e cada ganho troca alguma coisa.
     w.bd guarda como o Fantasma Nobre foi usado (g = para proteger, k = para acabar com alguém) e os marcos abertos.
     Marco 1 (confiança 60+): habilidade de dupla ou leitura do desejo. Marco 2 (confiança 80+, depois do 1): a lenda
     pode ser reescrita. Depois de 3 usos, o Fantasma Nobre muda conforme o uso dominante (escudo ou execução).
     Descaso também tem árvore: noites seguidas em desconfiança dão autonomia e depois recusa.
     Regra contra inflação de poder: toda escolha com bônus tem um custo no mesmo combate. */
  function bdOf(){ const w=W(); if(!w) return null; const d=w.bd&&typeof w.bd==='object'?w.bd:(w.bd={});
    d.g=d.g|0; d.k=d.k|0; d.n=d.n|0; d.cold=d.cold|0; d.neg=Math.max(0,Math.min(2,d.neg|0)); return d; }
  // ascensão: o retrato do seu Servo sobe de estágio com a confiança (60 → 2, 80 ou lenda reescrita → 3) e não volta atrás
  function bdAsc(){ const w=W(), d=bdOf(); if(!d) return 1; const cur=(w.trust>=80||d.leg)?3:w.trust>=60?2:1; return Math.max(d.asc|0||1,cur); }
  const BD_DUO={guard:'가로막기',combo:'연계'}, BD_NP={shield:'방벽의 보구',exec:'처형의 보구'};
  function bdDue(){ const w=W(), d=bdOf(); if(!d||!w.heroAlive||w.ended||w.final||w.out||S.dead) return 0; if(w.fn&&!w.fn.done) return 0;
    if(!d.np&&!d.npAsk&&d.n>=3&&d.g!==d.k) return 3;
    if(!d.m1&&w.trust>=60&&d.neg===0) return 1;
    if(d.m1&&!d.m2&&w.trust>=80&&w.day>=5&&d.neg===0) return 2;
    return 0; }
  function bdScene(st){ const w=W(), d=bdOf(), h=hero(), n=h.name, back=r=>{ w.queue.push(()=>nightDecision()); return r; };
    if(st===1){ d.m1=w.day;
      return decide({title:'등을 맡긴다',body:`${n}${J(n,이)} 오늘 밤 처음으로 당신 쪽을 돌아보지 않고 앞으로 나섰다. 뒤를 맡긴다는 뜻이었다. 둘이 맞춰 볼 것을 하나 정한다.`,war:true,choices:[
        {t:'가로막기',d:'서번트가 위험할 때 크게 ↑ · 싸움의 첫 합은 조심스러워진다',auto:true,f:()=>{ d.duo='guard'; return back(`${n}${J(n,은)} 당신과 적 사이에 설 자리를 정했다. 그 자리에서는 먼저 치지 않는다.`); }},
        {t:'연계',d:'마스터의 마술 · 총공세에 맞춰 ↑ · 보구는 마술에 맞추느라 느려진다',f:()=>{ d.duo='combo'; return back('신호 하나를 정했다. 당신이 손을 들면 그 순간에 맞춰 들어간다. 그 신호를 기다리느라 보구는 한 박자 늦다.'); }},
        {t:'소원을 묻는다',d:'신뢰 ↑ · 싸움에는 변화 없음 · 서번트가 바라는 결말을 안다',f:()=>{ d.wish=1; w.trust=clamp(w.trust+6); if(S.flags) S.flags.bdWish=h.id; return back(`${n}${J(n,은)} 한참 말이 없다가 성배에 바라는 것을 이야기했다. 거창한 말은 아니었다. 당신은 그 말을 끝까지 들었다.`); }}]}); }
    if(st===2){ d.m2=w.day;
      return decide({title:'다시 쓰는 전설',body:`${n}의 전승에는 정해진 끝이 있다. ${n}${J(n,은)} 그 끝을 알고 있고, 이번에도 그렇게 될 거라고 말했다. 당신이 그 말에 대답할 차례다.`,war:true,choices:[
        {t:'다른 끝을 고른다',d:'한 번 쓰러져도 일어선다 · 변한 보구는 원래대로 돌아간다',f:()=>{ d.leg=1; if(d.np){ d.npOld=d.np; d.np=null; } if(S.flags) S.flags.bdLegend=h.id; return back(`“이번에는 다르게 끝난다.” ${n}${J(n,은)} 웃지 않았다. 대신 오래 쥐고 있던 무언가를 내려놓는 손짓을 했다.`); }},
        {t:'전승을 존중한다',d:'신뢰 ↑ · 변화 없음',auto:true,f:()=>{ w.trust=clamp(w.trust+4); return back(`당신은 ${n}의 끝을 바꾸자고 하지 않았다. ${n}${J(n,은)} 그게 고맙다고 했다.`); }}]}); }
    if(st===3){ d.npAsk=w.day; const to=d.g>d.k?'shield':'exec', a=artOf(h).n;
      const body=to==='shield'?`「${a}」${J(a,은)} 이번 전쟁에서 대부분 누군가를 지키려고 쓰였다. 마력의 결이 그쪽으로 굳어 가고 있다.`:`「${a}」${J(a,은)} 이번 전쟁에서 대부분 숨통을 끊으려고 쓰였다. 마력의 결이 그쪽으로 굳어 가고 있다.`;
      return decide({title:'보구의 결',body,war:true,choices:[
        to==='shield'?{t:'방벽으로 굳힌다',d:'보구의 위력 ↓ · 쓸 때마다 서번트 건강 회복',auto:true,f:()=>{ d.np='shield'; return back(`「${a}」의 빛이 둥글게 말렸다. 베는 힘은 줄었고, 감싸는 힘이 남았다.`); }}
          :{t:'처형으로 굳힌다',d:'보구의 위력 크게 ↑ · 쓸 때마다 신뢰 ↓',auto:true,f:()=>{ d.np='exec'; return back(`「${a}」의 끝이 가늘어졌다. 한 번에 끝내는 데만 맞춰진 형태다. ${n}${J(n,은)} 그 형태를 오래 보지 않았다.`); }},
        {t:'원래대로 둔다',d:'변화 없음',f:()=>back('결은 그대로 두었다. 보구는 처음 불렀을 때 모양 그대로다.')}]}); }
  }
  { const _bN0=nightDecision; nightDecision=function(){ try{ const st=bdDue(); if(st) return bdScene(st); }catch(e){ try{ console.warn('bond',e); }catch(_){} } return _bN0.apply(this,arguments); }; }
  // na luta: conta o uso do Fantasma Nobre e aplica dupla, NP evoluído e descaso
  { const _bC0=clash; clash=function(bonus,kind){ try{ const w=W(), b=w.battle, d=bdOf(), e=b&&b.e;
      if(b&&d&&e){ let x=0;
        if(!b._bdF){ b._bdF=1;
          if(d.duo==='guard') x-=3;
          if(d.neg>=2&&ch(.3)){ x-=8; log(`${hero().name}${J(hero().name,은)} 당신의 지시를 듣지 않고 제멋대로 움직였다.`,'loss'); } }
        if(d.duo==='guard'&&w.hp<40&&!b._bdG){ b._bdG=1; x+=4; log(`${hero().name}${J(hero().name,이)} 정해 둔 자리로 물러나 공격을 받아 냈다.`,'war'); }
        if(d.duo==='combo'&&(kind==='magic'||kind==='burst')) x+=3;
        if(d.duo==='combo'&&kind==='art') x-=3;
        if(d.neg>=1){ if(kind==='magic') x-=3; else if(kind!=='art') x+=2; }
        if(kind==='art'&&b._bdR!==b.round){ b._bdR=b.round;
          const c=b.ctx||{}, guard=!!(c.defend||c.ambush||c.ally!=null)||w.hp<45;
          if(guard) d.g++; else if((e.hp??100)<=45) d.k++; d.n++;
          if(d.np==='shield'){ x-=4; const hb=w.hp; w.hp=clamp(w.hp+8); if(w.hp>hb) log('방벽으로 굳은 보구가 서번트의 상처를 덮었다.','war'); }
          if(d.np==='exec'){ x+=5; w.trust=clamp(w.trust-4); } }
        bonus=(bonus||0)+x; }
    }catch(_){} return _bC0.call(this,bonus,kind); }; }
  // a lenda reescrita: a primeira queda não é o fim
  { const _bH0=myHeroDown; myHeroDown=function(e){ try{ const w=W(), d=bdOf(), h=hero();
      if(d&&d.leg&&!d.legUsed&&!(h.sp==='revive'&&!w.usedRevive)){ d.legUsed=w.day; w.hp=10; log(`${h.name}${J(h.name,은)} 전승이 정한 대로 쓰러지지 않았다. 다시 쓴 이야기에서는 여기서 끝나지 않는다.`,'war'); return; } }catch(_){} return _bH0.apply(this,arguments); }; }
  // manhã: noites em desconfiança viram autonomia e depois recusa; a confiança de volta desfaz devagar
  { const _bD0=dawnEvent; dawnEvent=function(){ try{ const w=W(), d=bdOf();
      if(d&&w.heroAlive&&!w.ended){ const h=hero(), n=h.name;
        const asc=bdAsc(); if(asc>(d.asc|0||1)){ d.asc=asc; log(asc===3?`${n}의 모습이 완전히 달라졌다. 영기가 마지막 단계까지 올라섰다.`:`${n}의 모습이 조금 달라졌다. 영기가 한 단계 올라섰다.`,'war'); } else if(!d.asc) d.asc=asc;
        if(w.trust<DIST) d.cold++; else d.cold=Math.max(0,d.cold-1);
        const nn=d.cold>=4?2:d.cold>=2?1:0;
        if(nn>d.neg){ d.neg=nn; log(nn===1?`${n}${J(n,이)} 당신에게 묻지 않고 밤 순찰 경로를 바꿨다. 이제 싸움에서도 자기 판단대로 움직인다.`:`${n}${J(n,은)} 아침 인사에 대답하지 않았다. 명령을 들을지는 그때그때 정하겠다는 얼굴이었다.`,'loss'); }
        else if(nn<d.neg&&d.cold===0){ d.neg=Math.max(0,d.neg-1); log(`${n}${J(n,이)} 오랜만에 오늘 할 일을 먼저 물었다.`,'war'); } } }catch(_){} return _bD0.apply(this,arguments); }; }
  // fim da guerra: o que a dupla virou fica na memória da vida
  { const _bW0=warOver; warOver=function(){ try{ const w=W(), d=w&&w.bd;
      if(d&&S.flags){ if(d.np) S.flags.bdNP=d.np; if(d.duo) S.flags.bdDuo=d.duo; if(d.neg>=2) S.flags.bdRefuse=1;
        if(d.leg&&!w.bdEnd){ w.bdEnd=1; const h=hero(); log(`${h.name}의 이야기는 이번 전쟁에서 전승과 다르게 끝났다. 당신만이 그 끝을 기억한다.`,'war'); } } }catch(_){} return _bW0.apply(this,arguments); }; }
  function bondView(){ const w=S&&S.war; if(!w||!w.pairs) return null; const d=bdOf();
    return {asc:bdAsc(),g:d.g,k:d.k,n:d.n,duo:d.duo?BD_DUO[d.duo]:null,wish:!!d.wish,np:d.np?BD_NP[d.np]:null,leg:!!d.leg,legUsed:!!d.legUsed,
      neg:d.neg===2?'명령 거부':d.neg===1?'자율 행동':null,m1:!!d.m1,m2:!!d.m2}; }
/* V2_1210:BOND:END */
