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
  const POR_ST=['전신','치비','흉상'];
  const ACC=['없음','안경','머리 리본','귀걸이','뺨의 흉터','눈물점','안대','마술 각인','머리핀'];
  const AURA={0:'120,130,160',1:'140,150,190',2:'120,170,230',3:'150,140,240',4:'200,150,255',5:'240,190,110',6:'255,120,110'};
  const shade=(hex,k)=>{ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=k<0?0:255, t=Math.abs(k); r=Math.round(r+(f-r)*t); g=Math.round(g+(f-g)*t); b=Math.round(b+(f-b)*t); return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1); };

  function lookRand(seed,sex){ const R=rng(seed||Date.now()), p=a=>Math.floor(R()*a.length);
    const hs=sex==='m'?[0,5,2,7,0,5][p([0,0,0,0,0,0])]:p(HSTY);
    return {hs:sex==='m'&&R()<.75?[0,5,0,2][Math.floor(R()*4)]:hs, hc:p(HAIR), ec:p(EYES), sk:p(SKIN), of:p(OUTF), ac:R()<.45?0:1+Math.floor(R()*(ACC.length-1)), sx:sex==='f'?'f':'m'}; }
  const lookOk=l=>l&&typeof l==='object'&&['hs','hc','ec','sk','of','ac'].every(k=>Number.isInteger(l[k]));

  // retrato (POR2): busto anime com contorno e sombra em dois tons; modo chibi (L.st===1) com cabeça grande.
  // Camadas com classe v2l-* para a animação por profundidade do criador (respira, pisca, cabelo balança, paralaxe).
  function frPath(tips,depth,top){ // franja: crânio + mechas pontudas da direita para a esquerda
    let d=`M62 102 Q56 ${top} 100 ${top-6} Q144 ${top} 138 102`;
    for(let i=0;i<tips.length;i++){ const [tx,ty]=tips[i];
      if(i===0){ d+=` L${tx} ${ty}`; continue; }
      const [px,py]=tips[i-1], nx=(px+tx)/2, ny=Math.min(py,ty)-depth;
      d+=` Q${px-(px-nx)*.25} ${py-depth*.55} ${nx} ${ny} Q${tx+(nx-tx)*.25} ${ty-depth*.55} ${tx} ${ty}`; }
    return d+' Z'; }
  const POR_FR={0:[[136,100],[128,90],[117,88],[106,92],[95,86],[84,92],[72,90],[64,100]],
    1:[[137,104],[127,94],[116,96],[104,86],[92,96],[80,92],[68,98],[63,106]],
    2:[[136,94],[124,88],[110,92],[98,84],[84,90],[72,88],[64,98]],
    3:[[137,100],[126,92],[114,96],[100,86],[88,96],[76,92],[63,100]],
    4:[[138,100],[130,92],[121,94],[112,92],[103,94],[94,92],[85,94],[76,92],[68,94],[62,100]],
    5:[[140,102],[130,84],[121,98],[110,80],[100,96],[90,78],[80,94],[70,84],[62,102]],
    6:[[139,96],[132,90],[125,93],[118,90],[111,93],[104,90],[97,93],[90,90],[83,93],[76,90],[69,93],[61,96]],
    7:[[137,102],[126,92],[115,94],[104,84],[92,94],[80,90],[68,96],[63,104]]};
  const POR_FD={0:16,1:18,2:16,3:18,4:8,5:22,6:6,7:18};
  const POR_BACK={0:'M62 102 Q54 36 100 30 Q146 36 138 102 L141 120 L133 113 L134 127 L121 116 L79 116 L66 127 L67 113 L59 120Z',
    1:'M60 92 Q52 30 100 26 Q148 30 140 92 L147 150 L153 200 L140 189 L135 204 L122 182 L78 182 L65 204 L60 189 L47 200 L53 150Z',
    2:'M62 102 Q54 36 100 30 Q146 36 138 102 L139 118 L61 118Z M126 52 Q170 44 172 92 Q176 140 160 188 L156 166 L150 184 Q160 130 146 96 Q140 76 128 70Z',
    3:'M62 102 Q54 36 100 30 Q146 36 138 102 L139 118 L61 118Z M70 58 Q32 66 30 120 Q28 166 44 196 L46 174 L54 190 Q40 130 62 92Z M130 58 Q168 66 170 120 Q172 166 156 196 L154 174 L146 190 Q160 130 138 92Z',
    4:'M58 94 Q52 32 100 28 Q148 32 142 94 L147 140 L136 134 L131 144 L69 144 L64 134 L53 140Z',
    5:'M60 98 Q48 32 100 24 Q152 32 140 98 L152 122 L136 114 L140 134 L124 118 L116 130 L84 130 L76 118 L60 134 L64 114 L48 122Z',
    6:'M58 90 Q52 30 100 26 Q148 30 142 90 L146 196 L54 196Z',
    7:'M60 92 Q52 30 100 26 Q148 30 140 92 L146 160 L150 192 L136 182 L130 196 L120 176 L80 176 L70 196 L64 182 L50 192 L54 160Z M88 30 Q100 12 112 30 Q100 24 88 30Z'};
  // mechas da frente (ao lado do rosto), pontudas
  const POR_SIDE=hs=>[1,3,4,6,7].includes(hs)?(hs===6?'M61 92 L57 150 L71 150 L70 96Z M139 92 L143 150 L129 150 L130 96Z'
      :hs===4?'M60 94 Q55 120 60 140 L66 132 L70 140 Q66 116 70 96Z M140 94 Q145 120 140 140 L134 132 L130 140 Q134 116 130 96Z'
      :'M61 92 Q54 128 58 162 L64 150 L68 164 Q64 126 70 98Z M139 92 Q146 128 142 162 L136 150 L132 164 Q136 126 130 98Z'):'';
  // corpo inteiro (POR3): figura em pé, ~6,5 cabeças, contorno fino e sombra cel em dois tons (degradê com parada dura)
  function figBody(L,u,c){ const {sk,skd,line,of,f}=c, SW=f?29:35, WW=f?16:22, HW=f?26:24, X=(s,d)=>(100+s*d).toFixed(1), oi=L.of%OUTF.length;
    const defs=[]; let gi=0;
    const cel=(col,k)=>{ const id=u+'g'+(gi++); k=k||.26; defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade(col,.07)}"/><stop offset=".6" stop-color="${col}"/><stop offset=".6" stop-color="${shade(col,-k)}"/><stop offset="1" stop-color="${shade(col,-k-.1)}"/></linearGradient>`); return `url(#${id})`; };
    const P=(d,fill,w)=>`<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w||1}" stroke-linejoin="round"/>`;
    const SP=[{sh:'#3b3f4d',pa:'#1f2129',so:'#2b2320',boot:1,out:of[1],len:336,open:1,tr:of[2]},
      {sh:'#eceef1',pa:f?null:shade(of[1],-.12),sk:f?shade(of[1],-.08):null,skLen:262,leg:f?'#25232b':null,so:'#2a1d18',out:of[1],len:206,open:1,tie:of[2]},
      {robe:of[1],len:420,collar:of[2],so:'#141216',btn:1},
      {sh:of[1],pa:'#3a4862',so:'#dedede',out:of[1],len:214,hood:1,str:of[2]},
      {robe:of[1],len:422,kimono:1,obi:of[2],so:'#d6c6a6'},
      {sh:'#f2f2f2',pa:of[1],so:'#151417',out:of[1],len:216,open:1,tie:of[2],narrow:1},
      {robe:of[1],len:428,cloak:1,tr:of[2],inner:'#1d1828',so:'#231c18'},
      {sh:'#2c2c33',pa:'#2f3646',so:'#2a1f1a',boot:1,out:of[1],len:198,open:1,zip:of[2]}][oi];
    const legCol=SP.pa||SP.leg||sk, kn=f?18:18;
    const leg=s=>P(`M${X(s,HW)} 194 Q${X(s,HW+1)} 250 ${X(s,kn)} 312 L${X(s,14)} 414 L${X(s,5)} 414 L${X(s,3.6)} 312 Q${X(s,2)} 250 ${X(s,.6)} 206Z`,cel(legCol,.22));
    const shoe=s=>(SP.boot?P(`M${X(s,14.4)} 362 L${X(s,14)} 418 L${X(s,4.6)} 418 L${X(s,5.6)} 362Z`,cel(SP.so,.3)):'')+P(`M${X(s,5)} 410 L${X(s,14)} 410 L${X(s,15)} 423 Q${X(s,21)} 431 ${X(s,19)} 436 L${X(s,4)} 436 Q${X(s,3)} 423 ${X(s,5)} 410Z`,SP.so);
    const torso=`M${X(-1,SW)} 94 Q${X(-1,SW+1)} 130 ${X(-1,WW)} 168 L${X(-1,HW)} 198 L${X(1,HW)} 198 L${X(1,WW)} 168 Q${X(1,SW+1)} 130 ${X(1,SW)} 94 Q100 84 ${X(-1,SW)} 94Z`;
    const robe=(len,fl)=>`M${X(-1,SW+1)} 93 Q${X(-1,SW+3)} 140 ${X(-1,WW+3)} 172 L${X(-1,HW+fl)} ${len} Q100 ${len+5} ${X(1,HW+fl)} ${len} L${X(1,WW+3)} 172 Q${X(1,SW+3)} 140 ${X(1,SW+1)} 93 Q100 84 ${X(-1,SW+1)} 93Z`;
    const panel=(s,len,fl,lap)=>`M${X(s,SW+1)} 93 Q${X(s,SW+3)} 140 ${X(s,WW+3)} 172 L${X(s,HW+fl)} ${len} L${X(s,lap?3:2)} ${len} L${X(s,lap?4:3)} 176 L${X(s,lap?8:6)} ${lap?128:112} L${X(s,12)} 92 Q${X(s,SW-4)} 88 ${X(s,SW+1)} 93Z`;
    const sl=SP.robe||SP.out||SP.sh, cuff=SP.tr||SP.obi||SP.collar||shade(sl,-.3);
    const arm=s=>SP.kimono?P(`M${X(s,SW-2)} 96 Q${X(s,SW+10)} 100 ${X(s,SW+13)} 130 L${X(s,SW+18)} 214 Q${X(s,SW+8)} 220 ${X(s,SW)} 212 L${X(s,SW-1)} 150Z`,cel(sl,.24))
      :P(`M${X(s,SW-1)} 94 Q${X(s,SW+8)} 102 ${X(s,SW+9)} 130 L${X(s,SW+11)} 168 L${X(s,SW+10.5)} 216 L${X(s,SW+.5)} 216 L${X(s,SW+1)} 170 L${X(s,SW-2)} 132Z`,cel(sl,.24))+`<path d="M${X(s,SW+.6)} 211 L${X(s,SW+10.6)} 211" stroke="${cuff}" stroke-width="2.4"/>`;
    const hand=s=>P(`M${X(s,SW+1.4)} 215 Q${X(s,SW+.6)} 228 ${X(s,SW+4)} 234 Q${X(s,SW+8)} 236 ${X(s,SW+10)} 228 L${X(s,SW+10.4)} 215Z`,cel(sk,.14),.9);
    let o=P(`M92.5 76 L107.5 76 L108.5 95 Q100 101 91.5 95Z`,skd)+`<path d="M93 80 Q100 88 107 80 L107.4 88 Q100 95 92.6 88Z" fill="#000" opacity=".12"/>`;
    // pernas e calçados
    o+=leg(-1)+leg(1)+shoe(-1)+shoe(1);
    if(SP.pa&&!SP.robe) o+=P(`M${X(-1,HW)} 188 L${X(1,HW)} 188 L${X(1,HW)} 200 L101 216 L99 216 L${X(-1,HW)} 200Z`,cel(SP.pa,.22));
    if(SP.sk) o+=P(`M${X(-1,WW+1)} 166 L${X(1,WW+1)} 166 L${X(1,HW+15)} ${SP.skLen} L${X(-1,HW+15)} ${SP.skLen}Z`,cel(SP.sk,.25))+`<path d="M90 170 L84 ${SP.skLen-2} M100 170 L100 ${SP.skLen-2} M110 170 L116 ${SP.skLen-2}" stroke="${line}" stroke-width=".7" opacity=".45"/>`;
    // tronco
    if(SP.robe){ const fl=SP.cloak?30:SP.kimono?12:16; o+=P(robe(SP.len,fl),cel(SP.robe,.25));
      if(SP.cloak) o+=P(`M97 120 L103 120 L${X(1,14)} ${SP.len} L${X(-1,14)} ${SP.len}Z`,SP.inner)+`<path d="M97 120 L${X(-1,14)} ${SP.len} M103 120 L${X(1,14)} ${SP.len}" stroke="${SP.tr}" stroke-width="1.6"/>`;
      if(SP.kimono) o+=P(`M88 90 L104 150 L110 150 L95 90Z`,'#efe7da',.8)+P(`M112 90 L100 132 L96 124 L105 90Z`,shade(SP.robe,-.35),.8)+P(`M${X(-1,WW+4)} 160 L${X(1,WW+4)} 160 L${X(1,WW+5)} 182 L${X(-1,WW+5)} 182Z`,cel(SP.obi,.2))+`<path d="M100 162 L100 180" stroke="${line}" stroke-width=".8"/>`;
      if(SP.btn) o+=`<path d="M100 96 L100 ${SP.len-4}" stroke="${shade(SP.robe,-.45)}" stroke-width="1.2"/>`+[110,130,150,170,190].map(y=>`<circle cx="100" cy="${y}" r="1.5" fill="${shade(SP.robe,.25)}"/>`).join('')+P(`M93 87 L107 87 L107 95 L93 95Z`,SP.collar,.8);
    } else {
      o+=P(torso,cel(SP.sh,.2));
      if(f) o+=`<path d="M${X(-1,15)} 128 Q${X(-1,8)} 138 100 132 Q${X(1,8)} 138 ${X(1,15)} 128" stroke="${line}" stroke-width=".8" fill="none" opacity=".5"/>`;
      if(SP.tie) o+=P(`M97 95 L103 95 L105 ${SP.narrow?150:140} L100 ${SP.narrow?158:148} L95 ${SP.narrow?150:140}Z`,SP.tie,.8);
      if(SP.hood) o+=P(robe(SP.len,4),cel(SP.out,.24))+P(`M${X(-1,19)} 96 Q100 112 ${X(1,19)} 96 Q${X(1,22)} 84 100 82 Q${X(-1,22)} 84 ${X(-1,19)} 96Z`,shade(SP.out,-.25))+`<path d="M95 102 L94 132 M105 102 L106 132" stroke="${SP.str}" stroke-width="1.3"/>`+P(`M86 176 L114 176 L118 200 L82 200Z`,shade(SP.out,-.12),.8);
      if(SP.open){ const fl=SP.len>260?16:4; o+=P(panel(-1,SP.len,fl,SP.narrow),cel(SP.out,.26))+P(panel(1,SP.len,fl,SP.narrow),cel(SP.out,.3));
        if(SP.tr) o+=`<path d="M${X(-1,3)} 176 L${X(-1,2)} ${SP.len} M${X(1,3)} 176 L${X(1,2)} ${SP.len}" stroke="${SP.tr}" stroke-width="1.4" opacity=".8"/>`;
        if(SP.zip) o+=`<path d="M${X(-1,6)} 112 L${X(-1,3)} ${SP.len-2}" stroke="${SP.zip}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
        o+=`<path d="M${X(-1,12)} 92 L${X(-1,SP.narrow?8:6)} ${SP.narrow?128:112} M${X(1,12)} 92 L${X(1,SP.narrow?8:6)} ${SP.narrow?128:112}" stroke="${line}" stroke-width=".8" opacity=".6"/>`; }
    }
    // braços, mãos e pescoço
    o+=arm(-1)+arm(1)+hand(-1)+hand(1);
    if(SP.robe&&SP.cloak) o+=P(`M${X(-1,SW+7)} 98 Q100 126 ${X(1,SW+7)} 98 Q${X(1,SW)} 86 100 86 Q${X(-1,SW)} 86 ${X(-1,SW+7)} 98Z`,cel(shade(SP.robe,-.1),.2))+`<path d="M${X(-1,SW+7)} 98 Q100 126 ${X(1,SW+7)} 98" stroke="${SP.tr}" stroke-width="1.6" fill="none"/>`;
    return {defs:defs.join(''),svg:o}; }
  function portrait(L,o){ o=o||{}; if(!lookOk(L)) L=lookRand(1,'m'); const u='v2p'+(++UID), hc=HAIR[L.hc%HAIR.length][1], hd=shade(hc,-.32), hl=shade(hc,.42), hln=shade(hc,-.62),
      ec=EYES[L.ec%EYES.length][1], sk=SKIN[L.sk%SKIN.length][1], skd=shade(sk,-.13), skl=shade(sk,-.3), of=OUTF[L.of%OUTF.length], au=AURA[clampN(o.circ|0,0,6)]||AURA[2], f=L.sx==='f', hs=L.hs%HSTY.length,
      st=(o.style!=null?o.style:L.st)|0, chibi=st===1, full=!!o.full&&st===0, line='#22181c', LW=chibi?1.1:1.3;
    const fr=frPath(POR_FR[hs],POR_FD[hs],hs===5?40:44), side=POR_SIDE(hs);
    const outfit={0:`<path d="M22 224 Q28 168 74 154 L100 172 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><path d="M74 154 L88 188 L100 172 L112 188 L126 154 L116 149 L100 168 L84 149Z" fill="${shade(of[1],-.3)}"/><path d="M60 168 L66 224 M140 168 L134 224" stroke="${of[2]}" stroke-width="1.2" opacity=".7"/>`,
      1:`<path d="M22 224 Q28 168 74 154 L100 176 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><path d="M84 152 L100 176 L116 152 L108 147 L100 160 L92 147Z" fill="#eef0f2"/><path d="M92 170 L100 178 L108 170 L104 188 L100 183 L96 188Z" fill="${of[2]}"/>`,
      2:`<path d="M22 224 Q28 168 74 154 L100 164 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><rect x="91" y="149" width="18" height="9" rx="2" fill="${of[2]}"/><path d="M100 176 L100 208 M90 188 L110 188" stroke="${shade(of[2],-.1)}" stroke-width="2.4" opacity=".6"/>`,
      3:`<path d="M20 224 Q26 162 76 150 Q100 162 124 150 Q174 162 180 224Z" fill="${of[1]}"/><path d="M70 152 Q100 178 130 152 Q122 146 100 158 Q78 146 70 152Z" fill="${shade(of[1],-.25)}"/><path d="M92 170 L90 198 M108 170 L110 198" stroke="${of[2]}" stroke-width="1.6"/>`,
      4:`<path d="M22 224 Q28 168 74 154 L100 194 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><path d="M80 152 L100 194 L104 188 L88 150Z" fill="#efe7da"/><path d="M120 152 L100 194 L96 188 L112 150Z" fill="${of[2]}"/><rect x="38" y="208" width="124" height="8" fill="${of[2]}" opacity=".85"/>`,
      5:`<path d="M22 224 Q28 168 74 154 L100 178 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><path d="M86 152 L100 178 L114 152 L106 147 L100 158 L94 147Z" fill="#f2f2f2"/><path d="M97 160 L103 160 L106 198 L100 206 L94 198Z" fill="${of[2]}"/>`,
      6:`<path d="M18 224 Q22 160 72 148 Q100 140 128 148 Q178 160 182 224Z" fill="${of[1]}"/><path d="M72 148 Q100 172 128 148" stroke="${of[2]}" stroke-width="2" fill="none"/><circle cx="100" cy="188" r="7" fill="none" stroke="${of[2]}" stroke-width="1.4"/><path d="M100 181 L100 195 M93 188 L107 188" stroke="${of[2]}" stroke-width="1"/>`,
      7:`<path d="M22 224 Q28 168 74 154 L100 170 L126 154 Q172 168 178 224Z" fill="${of[1]}"/><path d="M74 154 L92 198 L100 170 L108 198 L126 154 L120 149 L100 166 L80 149Z" fill="${shade(of[1],-.35)}"/><circle cx="62" cy="192" r="2" fill="${of[2]}"/><circle cx="138" cy="192" r="2" fill="${of[2]}"/>`}[L.of%OUTF.length];
    // olho anime: pálpebra grossa com asa, íris alta em degradê, dois brilhos, cílio de baixo curto
    const eye=(cx,flip)=>{ const s=flip?-1:1, x=v=>(cx+s*v).toFixed(1), K=chibi?1.12:1, ty=f?88:90, by=f?112:110;
      const sc=`M${x(-12.5*K)} 97.5 Q${x(-7)} ${ty-.5} ${x(2)} ${ty} Q${x(11*K)} ${ty+1.5} ${x(13.5*K)} 100 Q${x(11*K)} ${by} ${cx} ${by+1} Q${x(-10*K)} ${by} ${x(-12.5*K)} 97.5Z`;
      return `<g class="v2l-eye"><path d="${sc}" fill="#f4efe9"/>
        <g clip-path="url(#${u}c${flip?1:0})"><ellipse cx="${x(.8)}" cy="102" rx="${(f?9.4:8.6)*K}" ry="${(f?11.2:10)*K}" fill="url(#${u}i)"/><ellipse cx="${x(.8)}" cy="103.5" rx="${3.2*K}" ry="${(f?5.2:4.6)*K}" fill="#120f14"/>
          <path d="M${x(-14)} 92 Q${cx} 88 ${x(14)} 92 L${x(14)} 97 Q${cx} 93 ${x(-14)} 97Z" fill="#000" opacity=".28"/><circle cx="${x(-2.8)}" cy="97" r="${2.8*K}" fill="#fff"/><circle cx="${x(3.6)}" cy="107" r="${1.3*K}" fill="#fff" opacity=".9"/></g>
        <path d="M${x(-12.5*K)} 97 Q${x(-7)} ${ty-2.6} ${x(2)} ${ty-2} Q${x(11*K)} ${ty-.6} ${x(15*K)} 100" stroke="${line}" stroke-width="${f?3.4:2.8}" fill="none" stroke-linecap="round"/>
        ${f?`<path d="M${x(14.6*K)} 99.6 l${s*5} -3.2 M${x(12.5)} 96.4 l${s*4.2} -3.4" stroke="${line}" stroke-width="1.5" stroke-linecap="round"/>`:`<path d="M${x(14.6*K)} 98.6 l${s*2.6} -1.4" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>`}
        <path d="M${x(-7)} ${by+.6} Q${cx} ${by+2.2} ${x(8)} ${by-.4}" stroke="${line}" stroke-width=".8" fill="none" opacity=".35"/>
        <path d="M${x(-11)} ${f?81:79.5} Q${x(-1)} ${f?76.5:75} ${x(12)} ${f?79:77.5}" stroke="${hln}" stroke-width="${f?1.7:2.6}" fill="none" stroke-linecap="round"/>
        <clipPath id="${u}c${flip?1:0}"><path d="${sc}"/></clipPath></g>`; };
    const ac={1:`<g fill="rgba(200,220,255,.08)" stroke="#2a2630" stroke-width="1.5"><rect x="69" y="92" width="29" height="20" rx="6"/><rect x="102" y="92" width="29" height="20" rx="6"/><path d="M98 100 Q100 97 102 100" fill="none"/></g><path d="M73 95 l7 0" stroke="#fff" stroke-width="1.2" opacity=".5"/>`,
      2:`<g transform="translate(128 50) rotate(18)"><path d="M0 0 L-15 -10 L-13 10Z M0 0 L15 -10 L13 10Z" fill="#a8323a" stroke="${line}" stroke-width="1"/><circle r="3.4" fill="#c84650" stroke="${line}" stroke-width=".8"/></g>`,
      3:`<circle cx="64" cy="110" r="2.4" fill="#e3c06a"/><path d="M64 112 l0 6" stroke="#e3c06a" stroke-width="1.2"/><circle cx="64" cy="119" r="1.8" fill="#e3c06a"/>`,
      4:`<path d="M110 114 L126 108" stroke="#b5555a" stroke-width="1.6" stroke-linecap="round" opacity=".85"/><path d="M114 116 l3 -4 M120 114 l3 -4" stroke="#b5555a" stroke-width="1" opacity=".7"/>`,
      5:`<circle cx="${f?122:120}" cy="115" r="1.4" fill="#3a2a26"/>`,
      6:`<path d="M60 84 L140 78" stroke="#1c1a1f" stroke-width="2"/><path d="M103 92 Q116 87 131 92 Q132 107 116 111 Q103 107 103 92Z" fill="#1c1a1f"/>`,
      7:`<path d="M76 116 L84 120 L92 116 M80 120 l4 5" stroke="rgb(${au})" stroke-width="1.4" fill="none" opacity=".95"/><circle cx="84" cy="126" r="1.2" fill="rgb(${au})"/>`,
      8:`<path d="M70 64 L86 58" stroke="#d9b56a" stroke-width="3" stroke-linecap="round"/><circle cx="88" cy="57" r="3" fill="#e2c37a" stroke="${line}" stroke-width=".7"/>`}[L.ac]||'';
    const face=`M66 88 Q64 50 100 48 Q136 50 134 88 Q134 106 127 118 Q116 ${f?132:134} 100 ${f?141:143} Q84 ${f?132:134} 73 118 Q66 106 66 88Z`;
    const ring=o.ring===false?'':`<g class="v2-ring" opacity=".55"><circle cx="100" cy="112" r="94" fill="none" stroke="rgba(${au},.5)" stroke-width="1"/><circle cx="100" cy="112" r="86" fill="none" stroke="rgba(${au},.25)" stroke-dasharray="2 5"/><path d="M100 20 L180 158 L20 158Z M100 204 L20 66 L180 66Z" fill="none" stroke="rgba(${au},.18)"/></g>`;
    // chibi: corpo encolhe para baixo, cabeça cresce e desce até o pescoço
    const tB=chibi?'translate(100 224) scale(.5) translate(-100 -224)':'', tH=chibi?'translate(100 186) scale(1.42) translate(-100 -132)':'';
    const G=(cls,t,inner)=>`<g class="v2l ${cls}"><g class="v2a"><g${t?` transform="${t}"`:''}>${inner}</g></g></g>`;
    const back=G('v2l-back',tH,`<path d="${POR_BACK[hs]}" fill="url(#${u}h)" stroke="${hln}" stroke-width="${LW}" stroke-linejoin="round"/><path d="${POR_BACK[hs]}" fill="${hd}" opacity=".35" transform="translate(3 4)" clip-path="url(#${u}bk)"/>`);
    const body=G('v2l-body',tB,`<path d="M89 120 L111 120 L113 156 L87 156Z" fill="${skd}" stroke="${line}" stroke-width="${LW}"/><path d="M87 128 Q100 146 113 128 L113 138 Q100 152 87 138Z" fill="${skl}" opacity=".45"/>
      <g transform="translate(0 -8)" stroke="${line}" stroke-width="${LW}" stroke-linejoin="round">${outfit}</g><path d="M22 216 Q28 162 74 146 L80 152 Q46 170 40 216Z" fill="#000" opacity=".16"/>`);
    const head=G('v2l-face',tH,`<path d="M60 96 Q58 104 63 109 Q66 110 67 104Z M140 96 Q142 104 137 109 Q134 110 133 104Z" fill="${skd}" stroke="${line}" stroke-width="${LW*.8}"/>
      <path d="${face}" fill="url(#${u}s)" stroke="${line}" stroke-width="${LW}" stroke-linejoin="round"/>
      <g clip-path="url(#${u}fc)"><path d="${fr}" fill="${skl}" opacity=".5" transform="translate(1 6)"/><path d="M74 120 Q100 ${f?150:152} 126 120 L134 140 L66 140Z" fill="${skl}" opacity=".18"/></g>
      ${f?`<ellipse cx="78" cy="117" rx="7.5" ry="3.2" fill="#ff8f8a" opacity=".26"/><ellipse cx="122" cy="117" rx="7.5" ry="3.2" fill="#ff8f8a" opacity=".26"/><path d="M75 117 l3 -2 M80 118 l3 -2 M118 118 l3 -2 M123 117 l3 -2" stroke="#e66" stroke-width=".7" opacity=".4"/>`:''}
      <g class="v2l-eyes">${eye(84,true)}${eye(116,false)}</g>
      <path d="M101 112 L99 117.5 L101.6 118" stroke="${skl}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <path d="M95 ${f?126:127} Q100 ${f?128.5:128.5} 105 ${f?125.6:126.4}" stroke="#7a3e3c" stroke-width="1.5" fill="none" stroke-linecap="round"/>${f?`<path d="M97 129.6 Q100 130.6 103 129.6" stroke="#d98a88" stroke-width="1" fill="none" opacity=".6"/>`:''}`);
    const front=G('v2l-fr',tH,`${side?`<path d="${side}" fill="url(#${u}h)" stroke="${hln}" stroke-width="${LW}" stroke-linejoin="round"/>`:''}<path d="${fr}" fill="url(#${u}h)" stroke="${hln}" stroke-width="${LW}" stroke-linejoin="round"/>
      <path d="M72 ${hs===5?58:60} Q86 52 98 56 M104 55 Q118 51 130 ${hs===5?58:60}" stroke="${hl}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".55"/><path d="M80 66 l4 -3 M118 63 l4 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>${ac}`);
    if(full){ const fb=figBody(L,u,{sk,skd,line,of,f}), hw=x=>'<g transform="translate(100 4) scale(.66) translate(-100 -26)">'+x+'</g>';
      return `<svg class="v2-por full${o.anim?' v2-anim':''}" viewBox="0 0 200 444" role="img" aria-hidden="true"><defs>
      <radialGradient id="${u}b" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="rgba(${au},.32)"/><stop offset=".6" stop-color="rgba(${au},.06)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
      <radialGradient id="${u}i" cx="50%" cy="78%" r="78%"><stop offset="0" stop-color="${shade(ec,.55)}"/><stop offset=".45" stop-color="${ec}"/><stop offset="1" stop-color="${shade(ec,-.62)}"/></radialGradient>
      <linearGradient id="${u}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hl}"/><stop offset=".35" stop-color="${hc}"/><stop offset="1" stop-color="${hd}"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk}"/><stop offset="1" stop-color="${skd}"/></linearGradient>
      <clipPath id="${u}fc"><path d="${face}"/></clipPath><clipPath id="${u}bk"><path d="${POR_BACK[hs]}"/></clipPath>${fb.defs}</defs>
      ${o.bg===false?'':`<rect width="200" height="444" fill="url(#${u}b)"/>`}<g class="v2-fring"><ellipse cx="100" cy="434" rx="78" ry="13" fill="none" stroke="rgba(${au},.55)" stroke-width="1"/><ellipse cx="100" cy="434" rx="64" ry="10" fill="none" stroke="rgba(${au},.3)" stroke-dasharray="2 4"/><ellipse cx="100" cy="435" rx="44" ry="6" fill="#000" opacity=".4"/></g>
      ${hw(back)}${G('v2l-body','',fb.svg)}${hw(head+front)}</svg>`; }
    return `<svg class="v2-por${o.anim?' v2-anim':''}${chibi?' chibi':''}" viewBox="0 0 200 222" ${o.size?`width="${o.size}" height="${o.size*1.11}"`:''} role="img" aria-hidden="true"><defs>
      <radialGradient id="${u}b" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="rgba(${au},.42)"/><stop offset=".6" stop-color="rgba(${au},.08)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
      <radialGradient id="${u}i" cx="50%" cy="78%" r="78%"><stop offset="0" stop-color="${shade(ec,.55)}"/><stop offset=".45" stop-color="${ec}"/><stop offset="1" stop-color="${shade(ec,-.62)}"/></radialGradient>
      <linearGradient id="${u}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hl}"/><stop offset=".35" stop-color="${hc}"/><stop offset="1" stop-color="${hd}"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk}"/><stop offset="1" stop-color="${skd}"/></linearGradient>
      <clipPath id="${u}fc"><path d="${face}"/></clipPath><clipPath id="${u}bk"><path d="${POR_BACK[hs]}"/></clipPath>
      <linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".82" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="${u}m"><rect width="200" height="222" fill="url(#${u}f)"/></mask></defs>${o.bg===false?'':`<rect width="200" height="222" fill="url(#${u}b)"/>`}${ring}<g mask="url(#${u}m)">
      ${back}${body}${head}${front}</g></svg>`; }
  // criador: o retrato acompanha o ponteiro (camadas em profundidade diferente) — efeito 3D sem modelo 3D
  function porParallax(box){ if(!box||box._px) return; box._px=1; const set=(x,y)=>{ box.style.setProperty('--px',x.toFixed(3)); box.style.setProperty('--py',y.toFixed(3)); };
    box.addEventListener('pointermove',e=>{ const r=box.getBoundingClientRect(); set(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2); });
    box.addEventListener('pointerleave',()=>set(0,0)); set(0,0); }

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
    const tx=(k,list,lab,lb)=>`<div class="v2-row"><span class="v2-lab">${E(T(lab))}</span><div class="v2-tx">${list.map((c,i)=>`<button type="button" class="v2-t${(L[k]|0)===i?' on':''}" data-k="${k}" data-i="${i}">${E(T(lb?lb(c):c))}</button>`).join('')}</div></div>`;
    const draw=()=>{ const bx=el.querySelector('.v2-big'); bx.innerHTML=portrait(L,{circ:S.circuit,anim:true,full:true}); porParallax(bx); el.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',(L[b.dataset.k]|0)===+b.dataset.i)); };
    el.innerHTML=`<div class="v2-cre-bg"></div><div class="v2-cre-in">
      <div class="v2-cre-l"><div class="v2-eyebrow">${E(T(edit?'모습 고치기':'태어난 아이의 모습'))}</div><div class="v2-big"></div>
        <div class="v2-cre-name">${E(nm)}</div><div class="v2-cre-sub">${E([T(S.city&&S.city.n||''),O?T(O.label):'',T('마술회로')+' '+(S.circuit|0)].filter(Boolean).join(' · '))}</div></div>
      <div class="v2-cre-r"><h2>${E(T('당신의 모습'))}</h2><p class="v2-note">${E(T('겉모습은 이야기에만 남는다. 능력치와 운명은 바뀌지 않는다.'))}</p>
        ${tx('st',POR_ST,'그림체')}${tx('hs',HSTY,'머리 모양')}${sw('hc',HAIR,'머리색')}${sw('ec',EYES,'눈동자')}${sw('sk',SKIN,'피부')}${tx('of',OUTF,'옷차림',c=>c[0])}${tx('ac',ACC,'특징')}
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
    return `<div class="v2-sheet"><div class="v2-sheet-l"><div class="v2-por-big">${portrait(L,{circ:S.circuit,full:true,anim:true})}</div><button type="button" class="btn v2-edit" data-a="edit">${E(T('모습 고치기'))}</button></div>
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
  // DUEL3D: brasas subindo de cada lado, estouro no choque (b3) e inclinação do palco pelo ponteiro
  function duelFx3d(o,cA,cB){ const red=(()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } })();
    const st=o.querySelector('.v2d-stage'); let raf=0, alive=true;
    const mv=e=>{ const w=innerWidth,h=innerHeight; st.style.setProperty('--tx',((e.clientX/w-.5)*2).toFixed(3)); st.style.setProperty('--ty',((e.clientY/h-.5)*2).toFixed(3)); };
    if(!red) o.addEventListener('pointermove',mv);
    const cv=o.querySelector('.v2d-fx'); if(red||!cv||!cv.getContext) return ()=>{};
    const g=cv.getContext('2d'), dpr=Math.min(2,devicePixelRatio||1), W=innerWidth, H=innerHeight; cv.width=W*dpr; cv.height=H*dpr; g.setTransform(dpr,0,0,dpr,0,0);
    const P=[], t0=performance.now(); let boom=false;
    const add=(x,y,vx,vy,c,s,l)=>P.push({x,y,vx,vy,c,s,l:l||1});
    const frame=now=>{ if(!alive) return; const t=now-t0; g.clearRect(0,0,W,H);
      if(t>900&&P.length<140&&Math.random()<.7){ const L=Math.random()<.5; add(L?Math.random()*W*.45:W-Math.random()*W*.45,H+6,(Math.random()-.5)*.4,-(.6+Math.random()*1.6),L?cA:cB,.6+Math.random()*1.8); }
      if(!boom&&o.classList.contains('b3')){ boom=true; for(let k=0;k<110;k++){ const a=Math.random()*6.2832, v=2+Math.random()*9; add(W/2,H/2,Math.cos(a)*v,Math.sin(a)*v*.7,k%2?cA:cB,.8+Math.random()*2.4); } }
      g.globalCompositeOperation='lighter';
      for(let i=P.length-1;i>=0;i--){ const p=P[i]; p.x+=p.vx; p.y+=p.vy; p.vx*=.985; p.vy*=.985; p.vx+=Math.sin((p.y+t*.05)*.02)*.03; p.l-=.006; if(p.l<=0||p.y<-10){ P.splice(i,1); continue; }
        g.fillStyle=`rgba(${p.c},${(.85*p.l).toFixed(3)})`; g.beginPath(); g.arc(p.x,p.y,p.s,0,6.2832); g.fill(); }
      g.globalCompositeOperation='source-over'; raf=requestAnimationFrame(frame); };
    raf=requestAnimationFrame(frame);
    return ()=>{ alive=false; cancelAnimationFrame(raf); o.removeEventListener('pointermove',mv); }; }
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
    o.innerHTML=`<div class="v2d-cam"><div class="v2d-stage"><div class="v2d-paper"></div><div class="v2d-floor" aria-hidden="true"><svg viewBox="-100 -100 200 200"><circle r="96"/><circle r="84" class="d"/><circle r="58"/><path d="M0 -96 L83 48 L-83 48Z M0 96 L-83 -48 L83 -48Z"/></svg></div><div class="v2d-sun"></div>
      <svg class="v2d-brush" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 210 C 180 120, 420 260, 620 150 S 900 90, 1030 120" /></svg>
      <div class="v2d-kan" aria-hidden="true">${kan}</div><div class="v2d-title"><b>${E(title)}</b></div>
      ${side('me',d.me,d.me.id,tr(d.me.name),d.me.cls,d.me.title?tr(d.me.title):'',myM,false)}
      ${side('en',d.eh,d.known?d.eh.id:'_',enName,d.e.cls,d.known&&d.eh.title?tr(d.eh.title):T('진명 불명'),enM,!d.known)}
      <div class="v2d-vs" aria-hidden="true">対</div><div class="v2d-cut"></div><div class="v2d-flash"></div>
      <canvas class="v2d-fx" aria-hidden="true"></canvas><div class="v2d-foot"><span>${E(at&&at.s?at.s+' · ':'')}${E(tr(`제${d.day}일 ${d.tod||'밤'}`))}</span></div></div></div><span class="skip">${E(tr('누르면 넘어감'))}</span>`;
    o.querySelectorAll('.v2d-art:not(.sil) i').forEach(i=>{ const im=new Image(); im.onerror=()=>i.parentNode.classList.add('noimg'); im.src=i.style.getPropertyValue('--img').replace(/^url\(|\)$/g,''); });
    document.body.appendChild(o); try{ Sim.setHold(true); }catch(e){}
    try{ Snd.sfx('u_popup',{group:'pop'}); }catch(e){}
    const beats=[[1050,'b1'],[2050,'b2'],[3150,'b3'],[3350,'b4']]; const tm=beats.map(([t,c])=>setTimeout(()=>{ o.classList.add(c); if(c==='b3'){ try{ Snd.sfx('u_popup',{group:'pop'}); }catch(e){} } },t));
    const fx=duelFx3d(o,col(d.me.cls),col(d.e.cls));
    const end=()=>{ if(o._done) return; o._done=1; tm.forEach(clearTimeout); fx(); o.classList.add('out'); setTimeout(()=>cfxEnd(),380); };
    o.addEventListener('click',end); cfxT=setTimeout(end,D); }
  // SUM3D: na invocação, o Servo sobe de corpo inteiro de dentro do círculo, girando em Y, atrás do cartão do rosto
  try{ const s0=summonFx; summonFx=function(){ const r=s0.apply(this,arguments);
    try{ const o=document.querySelector('#cfx.sfx'), h=Sim.hero(), src=h&&dsprPick(h.id,{np:false}); if(!o||!src) return r;
      const low=innerHeight<520, el=document.createElement('div'); el.className='v2s-rise'; el.setAttribute('aria-hidden','true');
      el.style.bottom=(innerHeight*(1-(low?.9:.84)))+'px'; el.style.height=Math.round(innerHeight*(low?.7:.66))+'px';
      el.innerHTML=`<img src="${src}" alt="" onerror="this.parentNode.remove()">`; const card=o.querySelector('.sfx-card'); o.insertBefore(el,card||null); }catch(e){}
    return r; }; }catch(e){}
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
  return {portrait,lookRand,lookOf,people,open:dosOpen,close:dosClose,creator,duel:duelShow2,geo,land,tr:T,map:mapOpen,summon:()=>summonFx()};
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
