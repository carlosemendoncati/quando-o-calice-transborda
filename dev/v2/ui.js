/* V2_1210:UI:START — retrato procedural, criador de personagem, Dossiê (ficha · conexões · relações), duelo em atos */
const V2=(()=>{
  const K_LOOK='cupnight.look.v1', K_LOOKKEEP='cupnight.lookkeep.v1';
  const rng=seed=>{ let s=(seed>>>0)||1; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; };
  const hsh=v=>{ let h=2166136261; for(const c of String(v)){ h^=c.codePointAt(0); h=Math.imul(h,16777619); } return h>>>0; };
  const T=s=>{ try{ return tr(s); }catch(e){ return s; } };
  const E=s=>{ try{ return esc(s); }catch(e){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); } };
  const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
  let UID=0;
  { const st=document.createElement('style'); st.id='v2Css'; st.textContent=V2_CSS; document.head.appendChild(st); }

  // ------------------------------------------------------------ paletas e peças do retrato
  const HAIR=[['흑단','#1b1820'],['짙은 갈색','#3a271d'],['밤색','#6a4027'],['구릿빛','#9c5a2e'],['금발','#d8b36a'],['백금','#e9e2d2'],['은회색','#a6adb6'],['적발','#8e2a2c'],['남색','#27375f'],['보라','#55367a'],['청록','#2d6b6a'],['분홍','#c9799a']];
  const EYES=[['호박','#b8862e'],['갈색','#5b3a22'],['청','#2f6194'],['녹','#3c7a49'],['적','#9a2b2e'],['자','#6c49a0'],['회','#7d8b97'],['금','#d7b04a'],['흑','#27252c']];
  const SKIN=[['상아','#f7e0cc'],['복숭아','#f0cfb0'],['밀','#e1b490'],['올리브','#c79670'],['구리','#a06e4e'],['흑단','#73492f']];
  const HSTY=['짧은 머리','긴 생머리','포니테일','양갈래','단발','헝클어진 머리','히메컷','반묶음'];
  const OUTF=[['코트','#262b40','#c9a45a'],['교복','#1f2633','#b33a3a'],['사제복','#16161b','#e9e4d8'],['후드','#4a4f5a','#d0d0d0'],['기모노','#5a2430','#d9b56a'],['정장','#22252d','#8b2e38'],['마술사 로브','#2b2142','#a58ad8'],['가죽 재킷','#3a2a22','#b08350']];
  const ACC=['없음','안경','머리 리본','귀걸이','뺨의 흉터','눈물점','안대','마술 각인','머리핀'];
  const AURA={0:'120,130,160',1:'140,150,190',2:'120,170,230',3:'150,140,240',4:'200,150,255',5:'240,190,110',6:'255,120,110'};
  const shade=(hex,k)=>{ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=k<0?0:255, t=Math.abs(k); r=Math.round(r+(f-r)*t); g=Math.round(g+(f-g)*t); b=Math.round(b+(f-b)*t); return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1); };

  function lookRand(seed,sex){ const R=rng(seed||Date.now()), p=a=>Math.floor(R()*a.length);
    const hs=sex==='m'?[0,5,2,7,0,5][p([0,0,0,0,0,0])]:p(HSTY);
    return {hs:sex==='m'&&R()<.75?[0,5,0,2][Math.floor(R()*4)]:hs, hc:p(HAIR), ec:p(EYES), sk:p(SKIN), of:p(OUTF), ac:R()<.45?0:1+Math.floor(R()*(ACC.length-1)), sx:sex==='f'?'f':'m'}; }
  const lookOk=l=>l&&typeof l==='object'&&['hs','hc','ec','sk','of','ac'].every(k=>Number.isInteger(l[k]));

  // retrato: busto em traço plano, com aro de círculo mágico no fundo (cor pela qualidade dos circuitos)
  function portrait(L,o){ o=o||{}; if(!lookOk(L)) L=lookRand(1,'m'); const u='v2p'+(++UID), hc=HAIR[L.hc%HAIR.length][1], hd=shade(hc,-.35), hl=shade(hc,.35), ec=EYES[L.ec%EYES.length][1], sk=SKIN[L.sk%SKIN.length][1], skd=shade(sk,-.16), of=OUTF[L.of%OUTF.length], au=AURA[clampN(o.circ|0,0,6)]||AURA[2], f=L.sx==='f', hs=L.hs%HSTY.length;
    const back={0:'M62 92 Q58 44 100 38 Q142 44 138 92 Q138 108 133 116 L67 116 Q62 108 62 92Z',
      1:'M58 82 Q54 38 100 33 Q146 38 142 82 L150 186 Q132 196 118 176 L82 176 Q68 196 50 186Z',
      2:'M62 92 Q58 44 100 38 Q142 44 138 92 Q138 108 133 116 L67 116 Q62 108 62 92Z M126 56 Q176 64 166 156 Q160 172 150 176 Q156 132 132 92Z',
      3:'M62 92 Q58 44 100 38 Q142 44 138 92 Q138 108 133 116 L67 116 Q62 108 62 92Z M66 64 Q26 84 36 166 Q40 178 50 180 Q44 128 70 96Z M134 64 Q174 84 164 166 Q160 178 150 180 Q156 128 130 96Z',
      4:'M57 86 Q55 38 100 34 Q145 38 143 86 L146 132 Q124 142 100 134 Q76 142 54 132Z',
      5:'M60 92 Q50 40 100 32 Q150 40 140 92 L148 118 L134 110 L138 128 L122 116 L78 116 L62 128 L66 110 L52 118Z',
      6:'M57 82 Q54 36 100 32 Q146 36 143 82 L146 184 L54 184Z',
      7:'M58 84 Q54 38 100 33 Q146 38 142 84 L146 168 Q126 178 116 160 L84 160 Q74 178 54 168Z'}[hs];
    const fringe={0:'M62 94 Q56 42 100 37 Q144 42 138 94 Q132 74 120 64 Q114 80 100 78 Q94 70 86 66 Q72 72 62 94Z',
      1:'M60 96 Q56 40 100 35 Q144 40 140 96 Q134 70 118 62 Q108 76 92 74 Q80 70 74 76 Q64 84 60 96Z',
      2:'M62 92 Q56 42 100 37 Q144 42 138 92 Q130 72 112 66 Q100 76 86 68 Q72 74 62 92Z',
      3:'M61 94 Q56 41 100 36 Q144 41 139 94 Q132 74 118 66 Q106 80 100 70 Q94 80 82 66 Q68 74 61 94Z',
      4:'M58 98 Q55 40 100 35 Q145 40 142 98 Q134 76 126 72 L120 84 L112 70 L104 84 L96 70 L88 84 L80 70 L74 84 Q64 80 58 98Z',
      5:'M60 96 Q52 40 100 33 Q148 40 140 96 L132 76 L124 90 L118 68 L108 86 L100 64 L92 86 L82 68 L76 90 L68 76Z',
      6:'M58 100 Q55 38 100 33 Q145 38 142 100 L142 84 L58 84Z',
      7:'M60 96 Q56 40 100 35 Q144 40 140 96 Q136 76 124 68 Q114 84 104 74 Q90 66 78 74 Q66 82 60 96Z'}[hs];
    const sides=[1,3,4,6,7].includes(hs)?`<path d="M60 90 Q56 120 62 146 L70 140 Q66 116 68 92Z" fill="${hc}"/><path d="M140 90 Q144 120 138 146 L130 140 Q134 116 132 92Z" fill="${hc}"/>`:'';
    const outfit={0:`<path d="M24 222 Q30 168 74 154 L100 172 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><path d="M74 154 L88 186 L100 172 L112 186 L126 154 L116 150 L100 168 L84 150Z" fill="${shade(of[1],-.3)}"/><path d="M60 166 L66 222 M140 166 L134 222" stroke="${of[2]}" stroke-width="1.2" opacity=".7"/>`,
      1:`<path d="M24 222 Q30 168 74 154 L100 176 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><path d="M84 152 L100 176 L116 152 L108 148 L100 160 L92 148Z" fill="#eef0f2"/><path d="M92 170 L100 178 L108 170 L104 186 L100 182 L96 186Z" fill="${of[2]}"/>`,
      2:`<path d="M24 222 Q30 168 74 154 L100 164 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><rect x="91" y="150" width="18" height="8" rx="2" fill="${of[2]}"/><path d="M100 176 L100 206 M90 186 L110 186" stroke="${shade(of[2],-.1)}" stroke-width="2.4" opacity=".55"/>`,
      3:`<path d="M22 222 Q28 162 76 150 Q100 162 124 150 Q172 162 178 222Z" fill="${of[1]}"/><path d="M70 152 Q100 176 130 152 Q122 146 100 158 Q78 146 70 152Z" fill="${shade(of[1],-.25)}"/><path d="M92 170 L90 196 M108 170 L110 196" stroke="${of[2]}" stroke-width="1.6"/>`,
      4:`<path d="M24 222 Q30 168 74 154 L100 192 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><path d="M80 152 L100 192 L104 186 L88 150Z" fill="#efe7da"/><path d="M120 152 L100 192 L96 186 L112 150Z" fill="${of[2]}"/><rect x="40" y="206" width="120" height="7" fill="${of[2]}" opacity=".8"/>`,
      5:`<path d="M24 222 Q30 168 74 154 L100 178 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><path d="M86 152 L100 178 L114 152 L106 148 L100 158 L94 148Z" fill="#f2f2f2"/><path d="M97 160 L103 160 L106 196 L100 204 L94 196Z" fill="${of[2]}"/>`,
      6:`<path d="M20 222 Q24 160 72 148 Q100 140 128 148 Q176 160 180 222Z" fill="${of[1]}"/><path d="M72 148 Q100 172 128 148" stroke="${of[2]}" stroke-width="2" fill="none"/><circle cx="100" cy="186" r="7" fill="none" stroke="${of[2]}" stroke-width="1.4"/><path d="M100 179 L100 193 M93 186 L107 186" stroke="${of[2]}" stroke-width="1"/>`,
      7:`<path d="M24 222 Q30 168 74 154 L100 170 L126 154 Q170 168 176 222Z" fill="${of[1]}"/><path d="M74 154 L92 196 L100 170 L108 196 L126 154 L120 150 L100 166 L80 150Z" fill="${shade(of[1],-.35)}"/><circle cx="62" cy="190" r="2" fill="${of[2]}"/><circle cx="138" cy="190" r="2" fill="${of[2]}"/>`}[L.of%OUTF.length];
    const eye=(cx,flip)=>{ const s=flip?-1:1, x=v=>cx+s*v, top=f?84:87, sc='M'+x(-13)+' 100 Q'+cx+' '+top+' '+x(13)+' 97 Q'+x(12)+' 109 '+cx+' 111 Q'+x(-11)+' 109 '+x(-13)+' 100Z';
      return `<g><path d="${sc}" fill="#fbf7f2"/>
        <g clip-path="url(#${u}c${flip?1:0})"><ellipse cx="${x(.6)}" cy="101.5" rx="${f?8.2:7.4}" ry="${f?9.8:8.6}" fill="url(#${u}i)"/><ellipse cx="${x(.6)}" cy="103" rx="3.3" ry="${f?5:4.4}" fill="#141216"/><circle cx="${x(-2.6)}" cy="97.5" r="2.6" fill="#fff"/><circle cx="${x(3.4)}" cy="106" r="1.2" fill="#fff" opacity=".85"/><path d="${sc}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/></g>
        <path d="M${x(-14)} 100 Q${cx} ${top-2} ${x(14)} 96" stroke="#1d1619" stroke-width="${f?3.2:2.6}" fill="none" stroke-linecap="round"/>${f?`<path d="M${x(13)} 96.5 l${s*4.5} -3.5 M${x(13.5)} 98.5 l${s*4} -1" stroke="#1d1619" stroke-width="1.5" stroke-linecap="round"/>`:''}
        <path d="M${x(-11)} ${f?81:80} Q${cx} ${f?76.5:75.5} ${x(11)} ${f?79.5:78.5}" stroke="${hd}" stroke-width="${f?1.8:2.5}" fill="none" stroke-linecap="round"/>
        <clipPath id="${u}c${flip?1:0}"><path d="${sc}"/></clipPath></g>`; };
    const ac={1:`<g fill="none" stroke="#2a2630" stroke-width="1.6"><rect x="70" y="92" width="27" height="19" rx="6"/><rect x="103" y="92" width="27" height="19" rx="6"/><path d="M97 100 Q100 97 103 100"/></g><path d="M74 95 l6 0" stroke="#fff" stroke-width="1.2" opacity=".5"/>`,
      2:`<g transform="translate(128 50) rotate(18)"><path d="M0 0 L-14 -9 L-14 9Z M0 0 L14 -9 L14 9Z" fill="#a8323a"/><circle r="3.2" fill="#c84650"/></g>`,
      3:`<circle cx="64" cy="108" r="2.4" fill="#e3c06a"/><path d="M64 110 l0 6" stroke="#e3c06a" stroke-width="1.2"/><circle cx="64" cy="117" r="1.8" fill="#e3c06a"/>`,
      4:`<path d="M110 112 L126 106" stroke="#b5555a" stroke-width="1.6" stroke-linecap="round" opacity=".85"/><path d="M114 114 l3 -4 M120 112 l3 -4" stroke="#b5555a" stroke-width="1" opacity=".7"/>`,
      5:`<circle cx="${f?122:120}" cy="113" r="1.5" fill="#3a2a26"/>`,
      6:`<path d="M60 86 L140 80" stroke="#1c1a1f" stroke-width="2"/><path d="M104 92 Q116 88 130 92 Q131 106 116 110 Q104 106 104 92Z" fill="#1c1a1f"/>`,
      7:`<path d="M76 114 L84 118 L92 114 M80 118 l4 5" stroke="rgb(${au})" stroke-width="1.4" fill="none" opacity=".95"/><circle cx="84" cy="124" r="1.2" fill="rgb(${au})"/>`,
      8:`<path d="M70 66 L86 60" stroke="#d9b56a" stroke-width="3" stroke-linecap="round"/><circle cx="88" cy="59" r="3" fill="#e2c37a"/>`}[L.ac]||'';
    const ring=o.ring===false?'':`<g class="v2-ring" opacity=".55"><circle cx="100" cy="112" r="94" fill="none" stroke="rgba(${au},.5)" stroke-width="1"/><circle cx="100" cy="112" r="86" fill="none" stroke="rgba(${au},.25)" stroke-dasharray="2 5"/><path d="M100 20 L180 158 L20 158Z M100 204 L20 66 L180 66Z" fill="none" stroke="rgba(${au},.18)"/></g>`;
    return `<svg class="v2-por" viewBox="0 0 200 222" ${o.size?`width="${o.size}" height="${o.size*1.11}"`:''} role="img" aria-hidden="true"><defs>
      <radialGradient id="${u}b" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="rgba(${au},.42)"/><stop offset=".6" stop-color="rgba(${au},.08)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
      <radialGradient id="${u}i" cx="50%" cy="72%" r="70%"><stop offset="0" stop-color="${shade(ec,.45)}"/><stop offset=".55" stop-color="${ec}"/><stop offset="1" stop-color="${shade(ec,-.55)}"/></radialGradient>
      <linearGradient id="${u}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hl}"/><stop offset=".45" stop-color="${hc}"/><stop offset="1" stop-color="${hd}"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk}"/><stop offset="1" stop-color="${skd}"/></linearGradient></defs>
      <mask id="${u}m"><rect width="200" height="222" fill="url(#${u}f)"/></mask><linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>${o.bg===false?'':`<rect width="200" height="222" fill="url(#${u}b)"/>`}${ring}<g mask="url(#${u}m)">
      <path d="${back}" fill="url(#${u}h)"/>
      <path d="M90 118 L110 118 L112 152 L88 152Z" fill="${skd}"/><path d="M91 128 Q100 136 109 128 L109 120 L91 120Z" fill="${shade(sk,-.3)}" opacity=".35"/>
      <g transform="translate(0 -8)">${outfit}</g>
      <ellipse cx="63" cy="101" rx="5" ry="8.5" fill="${skd}"/><ellipse cx="137" cy="101" rx="5" ry="8.5" fill="${skd}"/>
      <path d="M63 84 Q63 48 100 47 Q137 48 137 84 L136 100 Q132 122 100 ${f?135:137} Q68 122 64 100Z" fill="url(#${u}s)"/>
      <path d="M78 128 Q100 ${f?142:144} 122 128 Q112 136 100 ${f?138:140} Q88 136 78 128Z" fill="${skd}" opacity=".35"/>
      ${f?`<ellipse cx="78" cy="115" rx="7" ry="3" fill="#ff8f8a" opacity=".22"/><ellipse cx="122" cy="115" rx="7" ry="3" fill="#ff8f8a" opacity=".22"/>`:''}
      ${eye(84,false)}${eye(116,true)}
      <path d="M100 108 L98 116 L102 116" stroke="${shade(sk,-.32)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path d="M95 124 Q100 ${f?127:126} 105 124" stroke="#8a4a46" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${sides}<path d="${fringe}" fill="url(#${u}h)"/><path d="M76 52 Q100 42 124 52" stroke="#fff" stroke-width="2.4" fill="none" opacity=".22" stroke-linecap="round"/>
      ${ac}</g></svg>`; }

  // ------------------------------------------------------------ estado (cosmético: guardado em S.v2, sem efeito na simulação)
  const SS=()=>{ try{ return Sim.S; }catch(e){ return null; } };
  function v2Of(S){ if(!S) return null; if(!S.v2||typeof S.v2!=='object') S.v2={}; return S.v2; }
  function lookOf(S){ const v=v2Of(S); if(!v) return lookRand(1,'m'); if(!lookOk(v.look)) v.look=lookRand(hsh((S.seed||0)+'|look'),S.sex); return v.look; }

  // ------------------------------------------------------------ criador de personagem
  function creator(S,cb,edit){ const v=v2Of(S); let L=Object.assign({},lookOf(S));
    try{ const keep=store.get(K_LOOKKEEP), last=store.get(K_LOOK); if(!edit&&keep&&lookOk(last)) L=Object.assign({},last,{sx:S.sex==='f'?'f':'m'}); }catch(e){}
    L.sx=S.sex==='f'?'f':'m';
    const el=document.createElement('div'); el.className='v2-cre'; el.setAttribute('role','dialog'); el.setAttribute('aria-label',T('당신의 모습'));
    const O=(()=>{ try{ return Sim.ORIGINS.find(x=>x.id===S.origin); }catch(e){ return null; } })();
    const nm=(()=>{ try{ return LANG==='ko'?S.name:tr(S.name); }catch(e){ return S.name; } })();
    const sw=(k,list,lab)=>`<div class="v2-row"><span class="v2-lab">${E(T(lab))}</span><div class="v2-sw">${list.map((c,i)=>`<button type="button" class="v2-c${L[k]===i?' on':''}" data-k="${k}" data-i="${i}" style="--c:${c[1]}" title="${E(T(c[0]))}" aria-label="${E(T(c[0]))}"></button>`).join('')}</div></div>`;
    const tx=(k,list,lab,lb)=>`<div class="v2-row"><span class="v2-lab">${E(T(lab))}</span><div class="v2-tx">${list.map((c,i)=>`<button type="button" class="v2-t${L[k]===i?' on':''}" data-k="${k}" data-i="${i}">${E(T(lb?lb(c):c))}</button>`).join('')}</div></div>`;
    const draw=()=>{ el.querySelector('.v2-big').innerHTML=portrait(L,{circ:S.circuit}); el.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',L[b.dataset.k]===+b.dataset.i)); };
    el.innerHTML=`<div class="v2-cre-bg"></div><div class="v2-cre-in">
      <div class="v2-cre-l"><div class="v2-eyebrow">${E(T(edit?'모습 고치기':'태어난 아이의 모습'))}</div><div class="v2-big"></div>
        <div class="v2-cre-name">${E(nm)}</div><div class="v2-cre-sub">${E([T(S.city&&S.city.n||''),O?T(O.label):'',T('마술회로')+' '+(S.circuit|0)].filter(Boolean).join(' · '))}</div></div>
      <div class="v2-cre-r"><h2>${E(T('당신의 모습'))}</h2><p class="v2-note">${E(T('겉모습은 이야기에만 남는다. 능력치와 운명은 바뀌지 않는다.'))}</p>
        ${tx('hs',HSTY,'머리 모양')}${sw('hc',HAIR,'머리색')}${sw('ec',EYES,'눈동자')}${sw('sk',SKIN,'피부')}${tx('of',OUTF,'옷차림',c=>c[0])}${tx('ac',ACC,'특징')}
        <label class="v2-keep"><input type="checkbox" id="v2Keep"> ${E(T('다음 생에도 이 모습으로'))}</label>
        <div class="v2-act"><button type="button" class="btn" data-a="dice">${E(T('무작위로'))}</button><button type="button" class="btn primary" data-a="ok">${E(T(edit?'이 모습으로':'이 모습으로 살아간다'))}</button></div></div></div>`;
    document.body.appendChild(el); requestAnimationFrame(()=>el.classList.add('on'));
    try{ el.querySelector('#v2Keep').checked=!!store.get(K_LOOKKEEP); }catch(e){}
    draw();
    el.addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return;
      if(b.dataset.k){ L[b.dataset.k]=+b.dataset.i; draw(); try{ Snd.sfx('u_tick',{group:'ui'}); }catch(e){} return; }
      if(b.dataset.a==='dice'){ L=lookRand(Date.now()^hsh(Math.random()),L.sx); draw(); return; }
      if(b.dataset.a==='ok'){ v.look=Object.assign({},L); try{ const k=el.querySelector('#v2Keep').checked; store.set(K_LOOKKEEP,k); if(k) store.set(K_LOOK,v.look); }catch(e){}
        el.classList.remove('on'); setTimeout(()=>el.remove(),350); avatarSync(true); if(cb) cb(); } }); }

  // ------------------------------------------------------------ pessoas da vida (derivadas do estado e da semente; fixas depois de criadas)
  const ROLE={father:['아버지','blood'],mother:['어머니','blood'],sib:['형제자매','blood'],friend:['소꿉친구','bond'],rival:['라이벌','rival'],mentor:['스승','mentor'],love:['첫사랑','love'],work:['동료','bond'],elder:['이웃 어른','bond'],spouse:['배우자','love'],kid:['자녀','blood'],servant:['서번트','contract'],ally:['동맹 마스터','ally'],foe:['적 마스터','enemy']};
  const SINCE={friend:6,elder:8,rival:11,mentor:13,love:16,work:21};
  const TRAITS=['다정함','고집','수다스러움','과묵함','계산적','헌신적','겁이 많음','대담함','질투심','관대함','엄격함','농담을 좋아함','책벌레','성실함','변덕'];
  const MEM={father:['식탁에서는 말이 적었다. 대신 신문을 접어 당신 쪽으로 밀어 두곤 했다.','처음 자전거를 탄 날, 뒤에서 잡고 있던 손을 언제 놓았는지 끝내 말하지 않았다.','현관 신발장 위에 늘 같은 열쇠고리가 걸려 있었다.'],
    mother:['생일마다 같은 케이크를 샀다. 초는 늘 한 개가 모자랐다.','전화를 끊을 때마다 밥은 먹었느냐고 물었다.','당신이 아플 때면 밤새 방문을 조금 열어 두었다.'],
    sib:['같은 방을 쓰던 시절, 벽에 그은 선을 두고 자주 싸웠다.','부모님께는 말하지 않은 비밀을 하나씩 나눠 가졌다.','지금도 명절에만 겨우 얼굴을 본다.'],
    friend:['동네 놀이터에서 처음 만났다. 모래성을 누가 부쉈는지는 아직도 결론이 나지 않았다.','생일마다 짧은 문자가 온다. 내용은 매년 같다.','이사 가던 날, 둘 다 울지 않으려고 딴 데를 보았다.'],
    rival:['시험 성적이 나올 때마다 서로의 이름부터 찾았다.','한 번도 먼저 인사한 적이 없다. 그래도 졸업식에서는 눈이 마주쳤다.','당신이 이기면 다음 날 그는 더 일찍 나왔다.'],
    mentor:['처음 만난 날, 당신의 손바닥을 한참 들여다보고는 아무 말도 하지 않았다.','가르침은 짧았다. "다시."','마지막 수업 날, 낡은 책 한 권을 건넸다. 여백에 메모가 빼곡했다.'],
    love:['같은 버스를 타던 계절이 있었다. 말을 건 건 마지막 날이었다.','편지를 한 통 썼다. 부치지 않았다.','그 사람이 웃던 표정은 기억나는데 목소리는 흐릿하다.'],
    work:['점심 메뉴는 늘 그 사람이 정했다.','마감 전날 밤, 둘이서 자판기 커피를 나눠 마셨다.','당신의 실수를 한 번 덮어 준 적이 있다. 그 일은 둘 다 꺼내지 않는다.'],
    elder:['골목 끝 가게의 주인. 거스름돈 대신 사탕을 줄 때가 있었다.','비가 오면 우산을 빌려주었다. 돌려받은 적은 없다.','당신 이름을 처음부터 끝까지 틀리지 않고 부르는 몇 안 되는 사람이었다.'],
    spouse:['같이 산 첫해, 둘이 고른 그릇은 하나도 짝이 맞지 않았다.','다툰 날에도 불은 하나만 켜 두었다.','당신의 손등에 무엇이 있는지 묻지 않았다.'],
    kid:['처음 걸음마를 뗀 날, 당신 쪽으로 걸어왔다.','잠들기 전 같은 이야기를 몇 번이고 다시 해 달라고 했다.','당신의 손등을 오래 바라본 적이 있다.'],
    servant:['계약은 피와 마력으로 맺었다. 나머지는 매일 밤 다시 맺는다.','처음 마주한 밤, 이 영령은 당신의 이름부터 물었다.','함께 지낸 날은 짧다. 짧아서 하나도 잊히지 않는다.'],
    ally:['종이 한 장짜리 약속으로 등을 맡겼다.','서로의 진명은 아직 털어놓지 않았다.','같은 적을 보는 동안만 같은 편이다.'],
    foe:['한 번 칼을 맞댔다. 그 뒤로 밤길을 걸을 때 그 얼굴이 떠오른다.','상대도 당신을 알고 있다. 그것이 가장 위험하다.','소원이 무엇인지는 아직 모른다.']};
  const AFFL=['적대','냉담','무덤덤','가까움','각별함'];
  const affLab=a=>AFFL[a<20?0:a<40?1:a<60?2:a<80?3:4];
  function genGiven(S,sx,R){ try{ const L=Sim.NAMES[S.city.loc]||Sim.NAMES.ko, a=sx==='f'?L.f:L.m; return a[Math.floor(R()*a.length)]; }catch(e){ return ''; } }
  function uniqName(S,P,mk0){ const used=new Set(Object.values(P).map(p=>p.name)); used.add(S.name); for(let i=0;i<8;i++){ const n=mk0(i); const g=String(n).split(/[\s・·]/); if(!used.has(n)&&!g.some(x=>x&&x.length>1&&String(S.name).includes(x)&&x!==S.sur)&&![...used].some(u=>g.some(x=>x&&x.length>1&&x!==S.sur&&String(u).split(/[\s・·]/).includes(x)))) return n; } return mk0(9); }
  function people(S){ if(!S) return []; const v=v2Of(S); v.ppl=v.ppl||{}; const P=v.ppl, R=rng(hsh((S.seed||0)+'|ppl')), age=S.age|0, fam=S.fam||{}, bond=(S.st&&S.st.bond)||50, out=[];
    const mk=(key,o)=>{ if(!P[key]){ const r=rng(hsh((S.seed||0)+'|'+key)); P[key]=Object.assign({key,seed:hsh((S.seed||0)+'#'+key),t:[TRAITS[Math.floor(r()*TRAITS.length)],TRAITS[Math.floor(r()*TRAITS.length)]],m:Math.floor(r()*3),a0:Math.round(35+r()*45)},o); if(P[key].t[0]===P[key].t[1]) P[key].t.pop(); } return P[key]; };
    const drift=(p,role)=>{ let a=p.a0+(bond-50)*.35; const R2=rng(p.seed^Math.floor(age/5)); a+=(R2()-.5)*18; if(role==='rival') a=Math.min(a,55)-10; if(role==='spouse'||role==='kid') a=Math.max(a,62)+8; if(role==='father'||role==='mother') a+= (S.origin==='orphan'?-25:5); return clampN(Math.round(a),3,98); };
    const add=(key,role,o)=>{ const p=mk(key,o||{}); out.push(Object.assign({},p,{role,kind:ROLE[role][1],aff:p.fixed!=null?p.fixed:drift(p,role)})); };
    const sur=S.sur||'';
    if(fam.father) add('father','father',{name:P.father?P.father.name:uniqName(S,P,i=>sur?Sim.fullName(sur,genGiven(S,'m',rng(hsh(S.seed+'fa'+i)))):Sim.randName('m')),sx:'m',age:fam.father.age,alive:fam.father.alive!==false,since:0});
    if(fam.mother) add('mother','mother',{name:P.mother?P.mother.name:uniqName(S,P,i=>sur?Sim.fullName(sur,genGiven(S,'f',rng(hsh(S.seed+'mo'+i)))):Sim.randName('f')),sx:'f',age:fam.mother.age,alive:fam.mother.alive!==false,since:0});
    if(fam.sib){ const sx=rng(hsh(S.seed+'sx'))()<.5?'f':'m'; add('sib','sib',{name:P.sib?P.sib.name:uniqName(S,P,i=>sur?Sim.fullName(sur,genGiven(S,sx,rng(hsh(S.seed+'sb'+i)))):Sim.randName(sx)),sx,ageD:Math.round(rng(hsh(S.seed+'sa'))()*8)-4,alive:true,since:0}); }
    for(const k of ['friend','elder','rival','mentor','love','work']){ if(age<SINCE[k]) continue; if(k==='love'&&fam.spouse) continue;
      const sx=rng(hsh(S.seed+k+'x'))()<.5?'f':'m'; const p=mk(k,{name:P[k]?P[k].name:uniqName(S,P,()=>Sim.randName(sx)),sx,ageD:{friend:0,elder:45,rival:0,mentor:28,love:1,work:3}[k]+Math.round(rng(hsh(S.seed+k+'a'))()*6)-3,alive:true,since:SINCE[k]}); add(k,k); }
    if(fam.spouse) add('spouse:'+fam.spouse.name,'spouse',{name:fam.spouse.name,sx:S.sex==='m'?'f':'m',age:fam.spouse.age,alive:fam.spouse.alive!==false,since:Math.max(18,age-3)});
    (fam.kids||[]).forEach((k,i)=>add('kid:'+i+':'+k.name,'kid',{name:k.name,sx:k.sex==='f'?'f':'m',age:k.age,alive:k.alive!==false,since:age-(k.age|0)}));
    const w=S.war;
    if(S.hero){ const h=Sim.H_BY&&Sim.H_BY[S.hero]; if(h){ const p=mk('servant:'+h.id,{name:h.name,hero:h.id,cls:h.cls,since:S.warAge||age}); p.fixed=null; out.push(Object.assign({},p,{role:'servant',kind:'contract',aff:clampN(Math.round(w&&w.trust!=null?w.trust:60),0,100),alive:!(w&&w.heroAlive===false)})); } }
    if(w&&Array.isArray(w.pairs)) for(const q of w.pairs){ if(!q||!q.mname) continue; if(!(q.met||q.ally||(q.intel||0)>=30||q.fought)) continue;
      const role=q.ally?'ally':'foe', key='m:'+q.i+':'+q.mname, known=!!(q.revealed||q.artKnown), p=mk(key,{name:q.mname,since:S.warAge||age});
      out.push(Object.assign({},p,{role,kind:ROLE[role][1],aff:q.ally?clampN(55+(q.trust||10),40,95):clampN(18+Math.round((q.intel||0)/6),5,45),cls:q.cls,hero:known?q.hero:null,alive:q.alive!==false,mdead:q.master===false})); }
    return out; }

  // ------------------------------------------------------------ Dossiê
  let dosEl=null, dosTab='sheet', holdPrev=null, selKey='';
  const nameOf=n=>{ try{ return LANG==='ko'?n:tr(n); }catch(e){ return n; } };
  function lookFor(p,S){ if(p.role==='servant') return null; const L=lookRand(p.seed,p.sx||'m'); if(p.role==='father'||p.role==='mother'||p.role==='sib'||p.role==='kid'){ const me=lookOf(S); L.hc=rng(p.seed)()<.6?me.hc:L.hc; L.sk=me.sk; if(p.role==='father'||p.role==='mother'){ L.ac=rng(p.seed^7)()<.5?1:L.ac; } } return L; }
  function faceOf(p,S,size){ if(p.hero){ try{ return `<span class="v2-face">${faceHtml(p.hero,size||56)}</span>`; }catch(e){} }
    if(p.role==='servant'||p.role==='foe'||p.role==='ally'){ if(!p.hero&&p.role!=='servant') return `<span class="v2-face v2-gl" style="--c:${(CLS_COL[p.cls]||'200,200,220')}"><b>${E(CLS_GLYPH[p.cls]||'?')}</b></span>`; }
    return `<span class="v2-face">${portrait(lookFor(p,S),{ring:false,circ:2})}</span>`; }
  const pAge=(p,S)=>p.age!=null?p.age:p.ageD!=null?Math.max(0,(S.age|0)+p.ageD):null;
  function card(p,S,big){ const a=pAge(p,S), st=p.mdead?T('마스터 사망'):p.alive===false?T('세상을 떠남'):T('살아 있음');
    const m=(MEM[p.role]||MEM.friend)[p.m%3], who=p.role==='servant'?nameOf(p.name)+' · '+clsLabel(p.cls):p.hero?nameOf(p.name)+' · '+T(Sim.H_BY[p.hero].name):nameOf(p.name);
    return `<article class="v2-card k-${p.kind}${p.alive===false?' dead':''}${big?' big':''}" data-key="${E(p.key)}">${faceOf(p,S,big?84:60)}
      <div class="v2-ci"><div class="v2-role">${E(T(ROLE[p.role][0]))}${p.cls&&p.role!=='servant'?' · '+E(clsLabel(p.cls)):''}</div><h4>${E(who)}</h4>
      <div class="v2-meta">${a!=null&&p.role!=='servant'?E(a+T('세'))+' · ':''}${E(st)}${p.since!=null&&p.role!=='servant'?' · '+E(T('알게 된 나이'))+' '+(p.since|0):''}</div>
      <div class="v2-aff"><i style="width:${p.aff}%"></i></div><div class="v2-afl"><span>${E(T(p.kind==='contract'?'신뢰':'호감'))}</span><b>${E(T(p.kind==='contract'?(p.aff>=70?'굳건함':p.aff>=40?'흔들림':'위태로움'):affLab(p.aff)))}</b></div>
      ${p.t&&p.role!=='servant'?`<div class="v2-tr">${p.t.map(t=>`<span>${E(T(t))}</span>`).join('')}</div>`:''}<p class="v2-mem">${E(T(m))}</p></div></article>`; }
  function radar(S){ const st=S.st||{}, K=[['mana','마력'],['lore','지식'],['will','정신'],['bond','관계'],['health','건강']], cx=110, cy=104, r=78;
    const pt=(i,v)=>{ const a=-Math.PI/2+i*2*Math.PI/K.length; return [cx+Math.cos(a)*r*v,cy+Math.sin(a)*r*v]; };
    const grid=[.25,.5,.75,1].map(s=>`<polygon points="${K.map((_,i)=>pt(i,s).join(',')).join(' ')}" fill="none" stroke="rgba(217,181,106,${s===1?.45:.15})"/>`).join('');
    const poly=K.map(([k],i)=>pt(i,clampN((st[k]||0)/100,0,1)).join(',')).join(' ');
    return `<svg class="v2-radar" viewBox="0 0 220 210">${grid}${K.map((_,i)=>`<line x1="${cx}" y1="${cy}" x2="${pt(i,1)[0]}" y2="${pt(i,1)[1]}" stroke="rgba(217,181,106,.15)"/>`).join('')}
      <polygon points="${poly}" fill="rgba(217,181,106,.22)" stroke="#d9b56a" stroke-width="1.6"/>${K.map(([k,l],i)=>{ const [x,y]=pt(i,1.2); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${E(T(l))} ${st[k]|0}</text>`; }).join('')}</svg>`; }
  // 예장 · 상처 · 흉터 · 계약 (ideias 3+5)
  function mgSheet(S){ let mv=null, gv=null; try{ mv=Sim.master&&Sim.master.view(); gv=Sim.geas&&Sim.geas.view(); }catch(e){} if(!mv) return '';
    const out=[];
    if(mv.mc) out.push(`<h3>${E(T('예장'))}</h3><div class="v2-chips"><span class="main" title="${E(T(mv.mc.d))}">${E(T(mv.mc.n))}</span>${mv.pos?`<span>${E(T(mv.pos))}</span>`:''}</div>`);
    if(mv.wounds.length||mv.scars.length) out.push(`<h3>${E(T('몸에 남은 것'))}</h3><div class="v2-chips">${mv.wounds.map(x=>`<span class="hurt">${E(T(x.n))}${x.care?' · '+E(T('돌봄')):''}</span>`).join('')}${mv.scars.map(x=>`<span>${E(T(x))}</span>`).join('')}</div>`);
    if(gv&&gv.list.length) out.push(`<h3>${E(T('맺은 계약'))}</h3><div class="v2-chips">${gv.list.map(x=>`<span>${E(T(x.n))} · ${E(T('제'+x.until+'일'))}</span>`).join('')}</div>`);
    let fv=null; try{ fv=Sim.foe&&Sim.foe.view(); }catch(e){}
    if(fv&&fv.arcs.length) out.push(`<h3>${E(T('맞선 마스터들'))}</h3><div class="v2-chips">${fv.arcs.map(x=>`<span class="${x.alive?'':'dead'}">${E(T(x.n))} · ${E(T(x.arc))}</span>`).join('')}</div>`);
    if(fv&&fv.learned.length) out.push(`<h3>${E(T('읽힌 버릇'))}</h3><div class="v2-chips">${fv.learned.map(x=>`<span class="hurt">${E(T(x))}</span>`).join('')}</div>`);
    let dv=null; try{ dv=Sim.deduce&&Sim.deduce.view(); }catch(e){}
    if(dv&&dv.pairs.length) out.push(`<h3>${E(T('추리판'))}</h3><div class="v2-dc">${dv.pairs.map(p=>`<div class="${p.alive?'':'dead'}"><b>${E(T(p.n))}</b>${p.ok||p.hero?`<em>${E(T(p.hero||''))}</em>`:`<small>${E(T('단서'))} ${p.clues.length}/${p.need}${p.hid?' · '+E(T('싸워야만 단서를 흘린다')):''}</small>`}
      <ul>${p.clues.map(c=>`<li>${E(T(c))}</li>`).join('')}${p.wrong.map(x=>`<li class="no">${E(T(x))} — ${E(T('아니었다'))}</li>`).join('')}</ul></div>`).join('')}</div>`);
    let bv=null; try{ bv=Sim.bond&&Sim.bond.view(); }catch(e){}
    if(bv&&(bv.n||bv.duo||bv.np||bv.neg||bv.wish||bv.leg)) out.push(`<h3>${E(T('유대의 길'))}</h3><div class="v2-chips">${bv.duo?`<span>${E(T(bv.duo))}</span>`:''}${bv.np?`<span>${E(T(bv.np))}</span>`:''}${bv.wish?`<span>${E(T('소원을 들었다'))}</span>`:''}${bv.leg?`<span>${E(T('다시 쓴 전설'))}</span>`:''}${bv.neg?`<span class="hurt">${E(T(bv.neg))}</span>`:''}${bv.n?`<span>${E(T('보구 사용'))} ${bv.n} · ${E(T('지키려고'))} ${bv.g} · ${E(T('끝내려고'))} ${bv.k}</span>`:''}</div>`);
    return out.join(''); }
  function sheetTab(S){ const L=lookOf(S), O=(()=>{ try{ return Sim.ORIGINS.find(x=>x.id===S.origin); }catch(e){ return null; } })();
    let arts=[]; try{ arts=Sim.artsView()||[]; }catch(e){}
    const h=S.hero&&Sim.H_BY[S.hero], w=S.war;
    const rows=[['이름',nameOf(S.name)],['나이',(S.age|0)+T('세')],['태어난 곳',T(S.city&&S.city.n||'')],['출신',O?T(O.label):'-'],['마술회로',String(S.circuit|0)],['재산',String(S.wealth|0)],['성별',T(S.sex==='f'?'여성':'남성')]];
    return `<div class="v2-sheet"><div class="v2-sheet-l"><div class="v2-por-big">${portrait(L,{circ:S.circuit})}</div><button type="button" class="btn v2-edit" data-a="edit">${E(T('모습 고치기'))}</button></div>
      <div class="v2-sheet-m"><table class="v2-tbl">${rows.map(([a,b])=>`<tr><th>${E(T(a))}</th><td>${E(b)}</td></tr>`).join('')}</table>
        <h3>${E(T('익힌 마술'))}</h3><div class="v2-chips">${arts.length?arts.map(a=>`<span class="${a.main?'main':''}">${E(T(a.n))}${a.tier?' · '+E(T(a.tier)):''}</span>`).join(''):`<em>${E(T('아직 없다'))}</em>`}</div>
        ${h?`<h3>${E(T('계약한 서번트'))}</h3><div class="v2-sv">${faceOf({hero:h.id},S,64)}<div><b>${E(T(h.name))}</b><small>${E(clsLabel(h.cls))} · ${E(T(h.title||''))}</small><small>${E(T('신뢰'))} ${Math.round(w&&w.trust!=null?w.trust:0)}</small></div></div>`:''}${mgSheet(S)}</div>
      <div class="v2-sheet-r"><h3>${E(T('능력치'))}</h3>${radar(S)}</div></div>`; }
  function webTab(S){ const P=people(S), W0=960, H0=600, cx=W0/2, cy=H0/2;
    const ring={blood:150,love:150,bond:225,rival:225,mentor:225,contract:150,ally:285,enemy:285};
    const groups={}; P.forEach(p=>{ const g=p.kind==='contract'?'c':['blood','love'].includes(p.kind)?'in':['ally','enemy'].includes(p.kind)?'war':'mid'; (groups[g]=groups[g]||[]).push(p); });
    const pos={}; const place=(g,a0,a1)=>{ const L=groups[g]||[]; L.forEach((p,i)=>{ const t=L.length===1?(a0+a1)/2:a0+(a1-a0)*i/(L.length-1), r=ring[p.kind]||200; pos[p.key]=[cx+Math.cos(t)*r*1.35,cy+Math.sin(t)*r]; }); };
    place('c',-Math.PI/2,-Math.PI/2); place('in',Math.PI*.15,Math.PI*.85); place('mid',Math.PI*.95,Math.PI*1.95); place('war',-Math.PI*.38,Math.PI*.1);
    if((groups.war||[]).length>3) place('war',-Math.PI*.42,Math.PI*.14);
    const col={blood:'#d9b56a',love:'#e48aa6',bond:'#7fb0e0',rival:'#e0705a',mentor:'#9fd0a0',contract:'#ff4d5e',ally:'#7fe0c8',enemy:'#b04050'};
    const edges=P.map(p=>{ const [x,y]=pos[p.key]; const dash=p.kind==='rival'||p.kind==='enemy'?'7 6':p.kind==='mentor'?'2 5':''; return `<line class="v2-e" data-key="${E(p.key)}" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${col[p.kind]}" stroke-width="${(1+p.aff/30).toFixed(1)}" ${dash?`stroke-dasharray="${dash}"`:''} opacity="${p.alive===false?.25:.75}"/>`; });
    const f=P.find(p=>p.role==='father'), m=P.find(p=>p.role==='mother'); if(f&&m){ const [x1,y1]=pos[f.key],[x2,y2]=pos[m.key]; edges.push(`<path d="M${x1} ${y1} Q${(x1+x2)/2} ${Math.max(y1,y2)+50} ${x2} ${y2}" stroke="${col.love}" stroke-width="1.2" fill="none" opacity=".45" stroke-dasharray="3 4"/>`); }
    P.filter(p=>p.role==='sib'||p.role==='kid').forEach(p=>{ const par=p.role==='sib'?(f||m):P.find(q=>q.role==='spouse'); if(par){ const [x1,y1]=pos[par.key],[x2,y2]=pos[p.key]; edges.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col.blood}" stroke-width="1" opacity=".35"/>`); } });
    const sv=P.find(p=>p.role==='servant'); if(sv) P.filter(p=>p.role==='foe'||p.role==='ally').forEach(p=>{ const [x1,y1]=pos[sv.key],[x2,y2]=pos[p.key]; edges.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col[p.kind]}" stroke-width=".8" opacity=".3" stroke-dasharray="1 5"/>`); });
    const nodes=P.map(p=>{ const [x,y]=pos[p.key], r=p.role==='servant'?40:32; return `<g class="v2-n k-${p.kind}${p.alive===false?' dead':''}" data-key="${E(p.key)}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${E(T(ROLE[p.role][0])+' '+nameOf(p.name))}">
        <circle r="${r+5}" class="halo" stroke="${col[p.kind]}"/><foreignObject x="${-r}" y="${-r}" width="${2*r}" height="${2*r}"><div xmlns="http://www.w3.org/1999/xhtml" class="v2-nf">${faceOf(p,S,2*r)}</div></foreignObject>
        <text y="${r+18}" text-anchor="middle" class="nm">${E(p.role==='foe'&&!p.hero?nameOf(p.name):p.role==='servant'?T((Sim.H_BY[p.hero]||{}).name||p.name):nameOf(p.name))}</text><text y="${r+32}" text-anchor="middle" class="rl">${E(T(ROLE[p.role][0]))}</text></g>`; });
    const me=`<g class="v2-n me" transform="translate(${cx} ${cy})"><circle r="56" class="halo" stroke="#d9b56a"/><foreignObject x="-52" y="-58" width="104" height="116"><div xmlns="http://www.w3.org/1999/xhtml" class="v2-nf me">${portrait(lookOf(S),{circ:S.circuit,ring:false})}</div></foreignObject><text y="74" text-anchor="middle" class="nm">${E(nameOf(S.name))}</text></g>`;
    const legend=Object.entries({blood:'혈연',love:'사랑',bond:'인연',rival:'경쟁',mentor:'사제',contract:'계약',ally:'동맹',enemy:'적대'}).filter(([k])=>P.some(p=>p.kind===k)).map(([k,l])=>`<span><i style="background:${col[k]}"></i>${E(T(l))}</span>`).join('');
    const sel=P.find(p=>p.key===selKey)||sv||P[0];
    return `<div class="v2-web"><div class="v2-web-g"><svg viewBox="0 0 ${W0} ${H0}" class="v2-wsvg"><g class="v2-wring"><circle cx="${cx}" cy="${cy}" r="280" fill="none" stroke="rgba(217,181,106,.08)"/><circle cx="${cx}" cy="${cy}" r="190" fill="none" stroke="rgba(217,181,106,.06)" stroke-dasharray="3 8"/></g>${edges.join('')}${me}${nodes.join('')}</svg>
      <div class="v2-legend">${legend}</div>${P.length?'':`<p class="v2-empty">${E(T('아직 이어진 사람이 없다.'))}</p>`}</div><aside class="v2-web-s">${sel?card(sel,S,true):''}</aside></div>`; }
  function relTab(S){ const P=people(S); const G=[['blood','가족'],['love','사랑'],['bond','인연'],['mentor','스승'],['rival','경쟁'],['contract','계약'],['ally','동맹'],['enemy','적']];
    return `<div class="v2-rel">${G.map(([k,l])=>{ const L=P.filter(p=>p.kind===k); return L.length?`<section><h3>${E(T(l))} <small>${L.length}</small></h3><div class="v2-grid">${L.map(p=>card(p,S)).join('')}</div></section>`:''; }).join('')||`<p class="v2-empty">${E(T('아직 이어진 사람이 없다.'))}</p>`}</div>`; }
  function dosRender(){ const S=SS(); if(!dosEl||!S) return; const body=dosEl.querySelector('.v2-dos-body');
    dosEl.querySelectorAll('.v2-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===dosTab)));
    body.innerHTML=dosTab==='web'?webTab(S):dosTab==='rel'?relTab(S):sheetTab(S);
    dosEl.querySelector('.v2-dos-who').innerHTML=`<span class="v2-mini">${portrait(lookOf(S),{ring:false,circ:S.circuit})}</span><div><b>${E(nameOf(S.name))}</b><small>${E((S.age|0)+T('세')+' · '+(S.year||'')+' · '+T(S.city&&S.city.n||''))}</small></div>`; }
  function dosOpen(tab){ const S=SS(); if(!S) return; if(tab) dosTab=tab;
    if(!dosEl){ dosEl=document.createElement('div'); dosEl.className='v2-dos'; dosEl.setAttribute('role','dialog'); dosEl.setAttribute('aria-modal','true'); dosEl.setAttribute('aria-label',T('인물 기록'));
      dosEl.innerHTML=`<div class="v2-dos-bg"><svg viewBox="0 0 800 800" class="v2-circle" aria-hidden="true"><g fill="none" stroke="rgba(217,181,106,.12)"><circle cx="400" cy="400" r="380"/><circle cx="400" cy="400" r="350" stroke-dasharray="2 10"/><circle cx="400" cy="400" r="250"/><path d="M400 20 L729 590 L71 590Z M400 780 L71 210 L729 210Z"/><circle cx="400" cy="400" r="120" stroke-dasharray="40 12"/></g></svg></div>
        <div class="v2-dos-in"><header><div class="v2-dos-who"></div><nav class="v2-tabs" role="tablist"><button type="button" role="tab" data-t="sheet">${E(T('인물 카드'))}</button><button type="button" role="tab" data-t="web">${E(T('인연의 지도'))}</button><button type="button" role="tab" data-t="rel">${E(T('관계 기록'))}</button></nav><button type="button" class="v2-x" data-a="close" aria-label="${E(T('닫기'))}">✕</button></header><div class="v2-dos-body"></div></div>`;
      document.body.appendChild(dosEl);
      dosEl.addEventListener('click',ev=>{ const t=ev.target.closest('[data-t]'); if(t){ dosTab=t.dataset.t; dosRender(); return; }
        const a=ev.target.closest('[data-a]'); if(a&&a.dataset.a==='close'){ dosClose(); return; }
        if(a&&a.dataset.a==='edit'){ const S2=SS(); dosEl.classList.add('dim'); creator(S2,()=>{ dosEl.classList.remove('dim'); dosRender(); },true); return; }
        const n=ev.target.closest('.v2-n[data-key],.v2-card[data-key]'); if(n&&dosTab==='web'){ selKey=n.dataset.key; const S2=SS(), p=people(S2).find(q=>q.key===selKey); const s=dosEl.querySelector('.v2-web-s'); if(p&&s) s.innerHTML=card(p,S2,true); dosEl.querySelectorAll('.v2-n').forEach(g=>g.classList.toggle('sel',g.dataset.key===selKey)); } });
      dosEl.addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ ev.stopPropagation(); dosClose(); } if(ev.key==='Enter'&&ev.target.closest('.v2-n')) ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true})); }); }
    try{ holdPrev=Sim.getHold(); Sim.setHold(true); }catch(e){}
    dosEl.hidden=false; requestAnimationFrame(()=>dosEl.classList.add('on')); dosRender(); setTimeout(()=>{ const b=dosEl.querySelector('.v2-tabs [aria-selected="true"]'); if(b) b.focus(); },50); }
  function dosClose(){ if(!dosEl) return; dosEl.classList.remove('on'); setTimeout(()=>{ if(dosEl&&!dosEl.classList.contains('on')) dosEl.hidden=true; },300); try{ Sim.setHold(!!holdPrev); }catch(e){} const b=document.getElementById('v2DosBtn'); if(b) b.focus(); }

  // botão na barra superior, com o retrato pequeno
  let avSig='';
  function avatarSync(force){ const S=SS(), nm=document.getElementById('gName'); if(!nm) return; let b=document.getElementById('v2DosBtn');
    if(!S){ if(b) b.hidden=true; return; }
    if(!b){ b=document.createElement('button'); b.type='button'; b.id='v2DosBtn'; b.className='v2-dosbtn'; b.title=T('인물 기록')+' (D)'; b.onclick=()=>dosOpen(); nm.parentNode.insertBefore(b,nm); }
    b.hidden=false; const L=lookOf(S), sig=JSON.stringify(L)+'|'+S.circuit+'|'+S.seed;
    if(force||sig!==avSig){ avSig=sig; b.innerHTML=`<span class="v2-av">${portrait(L,{ring:false,circ:S.circuit})}</span><span class="v2-dl">${E(T('인물 기록'))}</span>`; } }
  setInterval(()=>{ try{ if(document.getElementById('game')&&!document.getElementById('game').classList.contains('hidden')) avatarSync(false); }catch(e){} },1500);
  document.addEventListener('keydown',ev=>{ if((ev.key==='d'||ev.key==='D')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ const t=ev.target; if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable)) return; const g=document.getElementById('game'); if(!g||g.classList.contains('hidden')) return; if(dosEl&&!dosEl.hidden) dosClose(); else dosOpen(); } });

  // criador entra depois do nome e da cena de origem, antes da vida começar
  try{ const run0=Birth.run; Birth.run=function(cb){ return run0.call(this,()=>{ const S=SS(); if(!S){ if(cb) cb(); return; } try{ creator(S,cb,false); }catch(e){ console.error(e); if(cb) cb(); } }); }; }catch(e){ console.error('v2 birth hook',e); }

  // ------------------------------------------------------------ duelo em atos (título a pincel · apresentação de cada lado · corte · local e hora)
  function duelCss(){}
  function duelShow2(d){ duelCss(); dsprCss(); const D=5600;
    const o=document.createElement('div'); o.id='cfx'; o.className='v2-duel k-'+(d.k||'atk'); try{ if(['ko','ja','zhs','zht'].includes(LANG)) o.classList.add('vert'); }catch(e){} o.setAttribute('role','status');
    const sp={me:dsprPick(d.me.id), en:d.known?dsprPick(d.eh.id):dsprCls(d.e.cls)}, noArt={me:!sp.me&&!(typeof FACE_I!=='undefined'&&d.me.id in FACE_I), en:d.known&&!sp.en&&!(typeof FACE_I!=='undefined'&&d.eh.id in FACE_I)}; if(noArt.me) sp.me=dsprCls(d.me.cls); if(noArt.en) sp.en=dsprCls(d.e.cls);
    const at=d.title?null:altDuelTitle(d), enName=d.known?tr(d.eh.name):clsLabel(d.e.cls), title=d.title?tr(d.title):(at&&at.t)||(d.k==='final'?tr('최후의 결전'):d.k==='def'?tr('습격'):tr('결투'));
    const kan=d.k==='final'?'決戦':d.k==='def'?'夜襲':'決闘';
    const S=SS(), myM=(S&&S.name)?nameOf(S.name):'', enM=d.e&&d.e.known&&d.e.mname?nameOf(d.e.mname):'';
    const col=c=>CLS_COL[c]||'230,220,200';
    const side=(k,h,id,name,cls,epi,master,sil)=>`<div class="v2d-side ${k}" style="--c:${col(cls)}"><div class="v2d-band"></div>
      <div class="v2d-art${sil?' sil':''}${noArt[k]?' cls':''}">${sp[k]?`<img src="${sp[k]}" alt="" onerror="this.remove()">`:''}<i style="--img:url(assets/portraits/${E(id)}.webp)"></i></div>
      <div class="v2d-name"><span class="v2d-seal"><b>${E(CLS_GLYPH[cls]||'?')}</b></span><span class="v2d-cls">${E(cls?clsLabel(cls):'')}</span><strong>${E(name)}</strong>${epi?`<em>${E(epi)}</em>`:''}${master?`<small>${E(T('마스터'))} · ${E(master)}</small>`:''}</div>
      </div>`;
    o.setAttribute('aria-label',tr(d.me.name)+' × '+enName);
    o.innerHTML=`<div class="v2d-paper"></div><div class="v2d-sun"></div>
      <svg class="v2d-brush" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 210 C 180 120, 420 260, 620 150 S 900 90, 1030 120" /></svg>
      <div class="v2d-kan" aria-hidden="true">${kan}</div><div class="v2d-title"><b>${E(title)}</b></div>
      ${side('me',d.me,d.me.id,tr(d.me.name),d.me.cls,d.me.title?tr(d.me.title):'',myM,false)}
      ${side('en',d.eh,d.known?d.eh.id:'_',enName,d.e.cls,d.known&&d.eh.title?tr(d.eh.title):T('진명 불명'),enM,!d.known)}
      <div class="v2d-vs" aria-hidden="true">対</div><div class="v2d-cut"></div><div class="v2d-flash"></div>
      <div class="v2d-foot"><span>${E(at&&at.s?at.s+' · ':'')}${E(tr(`제${d.day}일 ${d.tod||'밤'}`))}</span></div><span class="skip">${E(tr('누르면 넘어감'))}</span>`;
    o.querySelectorAll('.v2d-art:not(.sil) i').forEach(i=>{ const im=new Image(); im.onerror=()=>i.parentNode.classList.add('noimg'); im.src=i.style.getPropertyValue('--img').replace(/^url\(|\)$/g,''); });
    document.body.appendChild(o); try{ Sim.setHold(true); }catch(e){}
    try{ Snd.sfx('u_popup',{group:'pop'}); }catch(e){}
    const beats=[[1050,'b1'],[2050,'b2'],[3150,'b3'],[3350,'b4']]; const tm=beats.map(([t,c])=>setTimeout(()=>{ o.classList.add(c); if(c==='b3'){ try{ Snd.sfx('u_popup',{group:'pop'}); }catch(e){} } },t));
    const end=()=>{ if(o._done) return; o._done=1; tm.forEach(clearTimeout); o.classList.add('out'); setTimeout(()=>cfxEnd(),380); };
    o.addEventListener('click',end); cfxT=setTimeout(end,D); }
  try{ const f0=duelShow; duelShow=function(d){ try{ return duelShow2(d); }catch(e){ console.error('v2 duel',e); return f0(d); } }; }catch(e){}

  /* ---------- mapa da cidade (ideias 1+2): distritos, donos, leylines e jornal da guerra ---------- */
  let mapEl=null, mapSel=null, mapHold=false;
  const CV=()=>{ try{ return Sim.city&&Sim.city.view(); }catch(e){ return null; } };
  const mapShort=s=>{ s=String(s); const k=s.split(/[,，、·]/)[0].trim(); return k.length>22?k.slice(0,21)+'…':k; };
  const dots=(n,m)=>'●'.repeat(n)+'○'.repeat(m-n);
  function mapOwnCol(o){ if(!o) return 'rgba(255,255,255,.08)'; if(o.me) return 'rgba(217,181,106,.95)'; if(o.ally) return 'rgba(120,200,150,.9)'; return o.known?`rgba(${CLS_COL[o.cls]||'200,200,220'},.9)`:'rgba(140,134,160,.7)'; }
  function mapSvg(v){
    const E2=[]; v.d.forEach((d,i)=>d.adj.forEach(j=>{ if(j>i) E2.push([i,j]); }));
    const ln=E2.map(([i,j])=>{ const a=v.d[i], b=v.d[j], c=i===0||j===0, ley=c?(i===0?b.ley:a.ley):0;
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${c?'ley':'rd'}" style="${c?`stroke-width:${.35+ley*.35}`:''}"/>`; }).join('');
    const nd=v.d.map((d,i)=>{ const o=d.own, r=5.2+d.ley*1.1, col=mapOwnCol(o), g=o&&o.me?'★':o?(o.known?(CLS_GLYPH[o.cls]||'?'):'?'):d.grail?'杯':'';
      return `<g class="v2-mn${mapSel===i?' sel':''}${o&&o.me?' me':''}" data-i="${i}" tabindex="0" role="button" aria-label="${E(T(d.n))}">
        ${v.omen&&v.omen.d===i?`<circle r="${r+4.5}" cx="${d.x}" cy="${d.y}" class="omen"/>`:''}
        <circle r="${r+2.2}" cx="${d.x}" cy="${d.y}" class="halo" style="opacity:${.15+d.ley*.18}"/>
        <circle r="${r}" cx="${d.x}" cy="${d.y}" class="core" style="fill:${col}"/>
        <text x="${d.x}" y="${d.y+1.5}" class="gl">${E(g)}</text>
        ${d.base?`<text x="${d.x+r-.5}" y="${d.y-r+1}" class="bs">⌂</text>`:''}
        <text x="${d.x}" y="${d.y+r+4.4}" class="nm">${E(mapShort(T(d.n)))}</text></g>`; }).join('');
    return `<svg viewBox="-6 -4 112 112" class="v2-msvg" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="v2mg"><stop offset="0" stop-color="rgba(120,140,255,.18)"/><stop offset="1" stop-color="rgba(120,140,255,0)"/></radialGradient></defs><circle cx="50" cy="50" r="52" fill="url(#v2mg)"/><circle cx="50" cy="50" r="44" class="ring"/>${ln}${nd}</svg>`; }
  function mapCard(v,i){ const d=v.d[i]; if(!d) return ''; const o=d.own;
    const who=o?(o.me?T('당신의 영역'):o.ally?T('동맹의 영역')+' · '+(o.name||''):o.known?(o.name||clsLabel(o.cls)):T('누군가의 결계')):T('주인 없음');
    return `<div class="v2-mc"><small>${d.grail?E(T('성배의 자리')):d.base?E(T('본거지')):E(T('구역'))}</small><h3>${E(T(d.n))}</h3>
      <dl><dt>${E(T('레이라인'))}</dt><dd class="ley">${dots(d.ley,3)}</dd><dt>${E(T('인구'))}</dt><dd>${dots(d.pop,3)}</dd><dt>${E(T('영역의 주인'))}</dt><dd style="color:${mapOwnCol(o)}">${E(who)}</dd>
      ${o&&o.ag?`<dt>${E(T('움직임'))}</dt><dd>${E(T(o.ag))}</dd>`:''}${o&&o.hp!=null&&!o.me?`<dt>${E(T('상태'))}</dt><dd>${o.hp}%</dd>`:''}</dl>
      ${VLV&&VLV.cord.includes(i)?`<p class="warn">${E(T('경찰 통제선 · 지금은 순찰할 수 없다'))}</p>`:''}
      ${v.omen&&v.omen.d===i?`<p class="warn">${E(T('오늘 밤 무언가 움직일 것 같다.'))}</p>`:''}
      <p class="hint">${E(T(o&&o.me?'밤에 「구역을 순찰한다」로 결계를 다시 다질 수 있다.':o&&!o.ally?'밤에 「구역을 순찰한다」로 이 결계를 캐거나 칠 수 있다.':'밤에 「구역을 순찰한다」로 이곳을 영역으로 삼을 수 있다.'))}</p></div>`; }
  let VLV=null; const VL_LBL='신비의 장막';
  function vlHtml(v){ if(!v) return ''; const tg=[];
    if(v.church==='defy') tg.push('교회와 척을 졌다'); if(v.assoc==='enemy') tg.push('협회의 표적'); if(v.assoc==='deal') tg.push('협회와 거래했다'); if(v.jr) tg.push('기자가 따라붙었다'); if(v.fame===2) tg.push('모두가 안다'); else if(v.fame) tg.push('밤의 괴인');
    return `<div class="v2-veil"><div class="v2-vt"><small>${E(T('신비의 장막'))}</small><b>${E(T(v.tier))}</b><span>${v.h}</span></div>
      <div class="v2-vbar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v.h}" aria-label="${E(T(VL_LBL))}"><i style="width:${v.h}%"></i>${v.th.map(t=>`<em style="left:${t}%"></em>`).join('')}</div>
      ${tg.length?`<div class="v2-chips">${tg.map(x=>`<span class="hurt">${E(T(x))}</span>`).join('')}</div>`:''}
      ${v.feed.length?`<ul class="v2-vfeed">${v.feed.slice().reverse().map(f=>`<li><b>${E(T('제'+f.d+'일'))}</b>${E(T(f.n))} · ${E(T(f.k))}</li>`).join('')}</ul>`:`<p class="hint">${E(T('사람이 많은 구역, 낮의 싸움, 보구는 눈에 띈다.'))}</p>`}</div>`; }
  function mapRender(){ const v=CV(); try{ VLV=Sim.veil&&Sim.veil.view(); }catch(e){ VLV=null; } if(!mapEl) return; const body=mapEl.querySelector('.v2-map-body');
    if(!v){ body.innerHTML=`<p class="v2-empty">${E(T('전쟁이 시작되면 도시의 구역도가 열린다.'))}</p>`; return; }
    if(mapSel==null) mapSel=v.base;
    const mine=v.d.filter(d=>d.own&&d.own.me).length, foes=v.d.filter(d=>d.own&&!d.own.me&&!d.own.ally).length;
    mapEl.querySelector('.v2-map-t').innerHTML=`<small>${E(T('도시 구역도'))}</small><b>${E(T(v.city))}</b><span>${E(T('제'+v.day+'일'))}</span>`;
    body.innerHTML=`<div class="v2-mwrap">${mapSvg(v)}<div class="v2-mleg"><span><i style="background:rgba(217,181,106,.95)"></i>${E(T('당신'))}</span><span><i style="background:rgba(120,200,150,.9)"></i>${E(T('동맹'))}</span><span><i style="background:rgba(140,134,160,.7)"></i>${E(T('정체 불명'))}</span><span><i class="o"></i>${E(T('징조'))}</span><span>⌂ ${E(T('본거지'))}</span></div></div>
      <aside class="v2-mside"><div class="v2-mstat"><div><b>${mine}</b><small>${E(T('내 영역'))}</small></div><div><b>+${Math.round(v.inc)}</b><small>${E(T('아침 마력'))}</small></div><div><b>${foes}</b><small>${E(T('남의 영역'))}</small></div><div><b>${v.exp}</b><small>${E(T('노출'))}</small></div></div>
      ${vlHtml(VLV)}
      <div class="v2-msel">${mapCard(v,mapSel)}</div>
      <h4>${E(T('전쟁 신문'))}</h4><div class="v2-news">${v.news.length?v.news.slice().reverse().map(n=>`<article><b>${E(T('제'+n.d+'일'))}</b>${n.l.map(x=>`<p>${E(T(x))}</p>`).join('')}</article>`).join(''):`<p class="v2-empty">${E(T('아직 신문이 없다. 첫 밤이 지나면 온다.'))}</p>`}</div></aside>`; }
  function mapOpen(){ if(!CV()) return;
    if(!mapEl){ mapEl=document.createElement('div'); mapEl.className='v2-map'; mapEl.setAttribute('role','dialog'); mapEl.setAttribute('aria-modal','true'); mapEl.setAttribute('aria-label',T('도시 구역도'));
      mapEl.innerHTML=`<div class="v2-map-in"><header><div class="v2-map-t"></div><button type="button" class="v2-x" data-a="close" aria-label="${E(T('닫기'))}">✕</button></header><div class="v2-map-body"></div></div>`;
      document.body.appendChild(mapEl);
      mapEl.addEventListener('click',ev=>{ const a=ev.target.closest('[data-a]'); if(a&&a.dataset.a==='close'){ mapClose(); return; }
        const n=ev.target.closest('.v2-mn'); if(n){ mapSel=+n.dataset.i; mapRender(); const f=mapEl.querySelector(`.v2-mn[data-i="${mapSel}"]`); if(f) f.focus(); } });
      mapEl.addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ ev.stopPropagation(); mapClose(); } if((ev.key==='Enter'||ev.key===' ')&&ev.target.closest('.v2-mn')){ ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true})); } }); }
    try{ mapHold=Sim.getHold(); Sim.setHold(true); }catch(e){}
    mapSel=null; mapEl.hidden=false; requestAnimationFrame(()=>mapEl.classList.add('on')); mapRender(); setTimeout(()=>{ const f=mapEl.querySelector('.v2-mn.sel'); if(f) f.focus(); },60); }
  function mapClose(){ if(!mapEl) return; mapEl.classList.remove('on'); setTimeout(()=>{ if(mapEl&&!mapEl.classList.contains('on')) mapEl.hidden=true; },300); try{ Sim.setHold(!!mapHold); }catch(e){} const b=document.getElementById('v2MapBtn'); if(b&&!b.hidden) b.focus(); }
  function mapBtnSync(){ const d=document.getElementById('v2DosBtn'); if(!d) return; let b=document.getElementById('v2MapBtn'); const v=CV();
    if(!b){ b=document.createElement('button'); b.type='button'; b.id='v2MapBtn'; b.className='v2-dosbtn v2-mapbtn'; b.title=T('도시 구역도')+' (M)'; b.onclick=mapOpen; d.parentNode.insertBefore(b,d.nextSibling); }
    b.hidden=!v; if(v){ const mine=v.d.filter(x=>x.own&&x.own.me).length, sig=mine+'|'+v.day+'|'+(v.omen?1:0); if(b.dataset.sig!==sig){ b.dataset.sig=sig; b.innerHTML=`<span class="v2-mi">⌖</span><span class="v2-dl">${E(T('구역도'))} · ${mine}/8</span>${v.omen?'<i class="v2-mo"></i>':''}`; } } }
  setInterval(()=>{ try{ if(document.getElementById('game')&&!document.getElementById('game').classList.contains('hidden')) mapBtnSync(); }catch(e){} },1500);
  document.addEventListener('keydown',ev=>{ if((ev.key==='m'||ev.key==='M')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ const t=ev.target; if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable)) return; const g=document.getElementById('game'); if(!g||g.classList.contains('hidden')) return; if(mapEl&&!mapEl.hidden) mapClose(); else mapOpen(); } });
  const geo=n=>{ try{ const c=((typeof BCX!=='undefined'&&BCX.CITIES)||[]).find(x=>x.n===n); return c?{lat:c.lat,lon:c.lon}:null; }catch(e){ return null; } };
  let LAND=null; const land=()=>{ if(LAND) return LAND; try{ LAND=((BCX&&BCX.LAND)||[]).map(r=>r.map(v=>v/10)); }catch(e){ LAND=[]; } return LAND; };
  return {portrait,lookRand,lookOf,people,open:dosOpen,close:dosClose,creator,duel:duelShow2,geo,land,tr:T,map:mapOpen};
})();
window.__v2=V2;   // depuração e testes
/* ideia 10: herdeiro no fim da vida. O pacote fica em cupnight.heir.v1 e entra no próximo nascimento */
(function(){ const K='cupnight.heir.v1', T=s=>{ try{ return V2.tr(s); }catch(e){ return s; } }, E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const OUT={victor:'성배를 쥐었다',survived:'살아남았다',shared:'성배를 나눴다',withdrew:'물러났다',dead:'전쟁에서 죽었다',lost:'서번트를 잃었다',refused:'싸우지 않았다'};
  function lineHtml(L){ return `<div class="v2-line">${L.map((x,i)=>`<div class="v2-ln"><small>${E(T('제'+(i+1)+'대'))}</small><b>${E(x.n)}</b><span>${E(x.y||'')}${x.hero?' · '+E(T(x.hero)):''}</span><em>${E(T(OUT[x.out]||''))}</em></div>`).join('<i>›</i>')}</div>`; }
  let pend=null;
  const _sb=segBirth; segBirth=function(opt){ if(pend){ opt=Object.assign({},opt,{heir:pend}); pend=null; } return _sb.call(this,opt); };
  const _se=showEnding; showEnding=function(r,fromHistory){ const out=_se.apply(this,arguments); try{
      if(fromHistory) return out; const v=Sim.heir&&Sim.heir.view(); if(!v) return out; const box=document.querySelector('#ending .record'); if(!box) return out;
      const sec=document.createElement('section'); sec.className='v2-heir';
      const L=(v.heir?v.heir.line:[]).concat(v.offer?[v.offer.line[v.offer.line.length-1]]:[]);
      let h='';
      if(v.lineEnd) h+=`<h3>${E(T('한 핏줄의 끝'))}</h3><p>${E(T('세 대에 걸친 겨울이 끝났다. 성배는 이 집안의 이름을 더는 부르지 않는다.'))}</p>`;
      if(L.length>=2) h+=`<h3>${E(T('핏줄'))}</h3>${lineHtml(L)}`;
      if(v.offer){ const o=v.offer, who=o.kidName||T(o.kind==='kin'?'조카':'아이');
        try{ localStorage.setItem(K,JSON.stringify(o)); }catch(e){}
        h+=`<h3>${E(T('다음 세대'))}</h3><p>${E(T(o.kind==='kin'?'남은 핏줄이 이 겨울을 물려받는다.':'아이가 이 겨울을 물려받는다.'))}</p>
          <ul class="v2-inh"><li>${E(T('마술회로'))} ${o.circ}</li>${o.wealth?`<li>${E(T('재산'))} +${o.wealth}</li>`:''}${o.hero?`<li>${E(T('서번트의 기억'))}</li>`:''}${o.ally?`<li>${E(T('부모 대의 동맹'))}</li>`:''}${o.foes.length?`<li>${E(T('부모 대의 원한'))}</li>`:''}${o.broke?`<li class="dn">${E(T('깨진 계약의 값'))}</li>`:''}</ul>
          <button type="button" class="btn primary v2-heir-go">${E(T('물려받아 태어난다'))} · ${E(who)}</button>`; }
      if(!h) return out; sec.innerHTML=h; box.appendChild(sec);
      const b=sec.querySelector('.v2-heir-go'); if(b) b.onclick=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(K)||'null'); }catch(e){} if(!o) return; pend=o; try{ localStorage.removeItem(K); }catch(e){} birth(); };
    }catch(e){ console.error('v2 heir',e); } return out; };
})();
/* V2_1210:UI:END */
