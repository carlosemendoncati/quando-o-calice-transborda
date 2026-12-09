/* ALTCX1208: cinemáticas das rotas raras — SE.RA.PH · Ritual da Lua Crescente · Grande Guerra do Graal.
   Câmera 3D em canvas (projeção com yaw/pitch, parallax, partículas) + peças modeladas no Blender (assets/fx/alt).
   Mesma moldura das cenas da Silver Valley: xfxOpen + kgTxtH/kgTxt, som próprio, toque pula. */
const ALTCX=(()=>{
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x, seg=(t,a,b)=>cl((t-a)/(b-a)), eo=k=>1-Math.pow(1-k,3), eio=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, lerp=(a,b,k)=>a+(b-a)*k;
function rng(s){ return ()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const IMG={}; function img(src){ if(!src) return null; if(IMG[src]) return IMG[src]; const i=new Image(); i.decoding='async'; i.src=src; return IMG[src]=i; }
const ok=i=>!!(i&&i.complete&&i.naturalWidth>0);
const A_GARDEN='assets/fx/alt/garden.webp', A_CASTLE='assets/fx/alt/castle.webp', A_GRAIL='assets/fx/alt/grail.webp';
function glow(c,x,y,r,col,a){ if(a<=.003||r<=0||!isFinite(x+y+r)) return; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,`rgba(${col},${Math.min(1,a)})`); g.addColorStop(1,`rgba(${col},0)`); c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); }
function vignette(c,W,H,a=.7){ const g=c.createRadialGradient(W/2,H*.46,Math.min(W,H)*.3,W/2,H*.46,Math.hypot(W,H)*.62); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,`rgba(0,0,0,${a})`); c.fillStyle=g; c.fillRect(0,0,W,H); }
function scan(c,W,H,D,a){ c.fillStyle=`rgba(0,0,0,${a})`; for(let y=0;y<H;y+=3*D) c.fillRect(0,y,W,D); }
// ---------- câmera 3D: y para cima, z para a frente; yaw>0 vira à direita, pitch>0 olha para cima ----------
function cam(W,H,o){ const f=Math.min(W,H*1.6)*(o.fov||.85), cy=Math.cos(o.yaw||0), sy=Math.sin(o.yaw||0), cp=Math.cos(o.pitch||0), sp=Math.sin(o.pitch||0), X=o.x||0, Y=o.y||0, Z=o.z||0, sx=W/2+(o.sx||0), sy0=H*(o.hy==null?.5:o.hy)+(o.sy||0);
  return {f,P(x,y,z){ const dx=x-X, dy=y-Y, dz=z-Z, rx=dx*cy-dz*sy, rz0=dx*sy+dz*cy, ry=dy*cp-rz0*sp, rz=dy*sp+rz0*cp; if(rz<.06) return null; const k=f/rz; return [sx+rx*k,sy0-ry*k,rz,k]; }}; }
function poly(c,C,pts){ const q=pts.map(p=>C.P(p[0],p[1],p[2])); if(q.some(p=>!p)) return false; c.beginPath(); q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.closePath(); return true; }
function ln(c,C,a,b){ const p=C.P(a[0],a[1],a[2]), q=C.P(b[0],b[1],b[2]); if(!p||!q) return; c.moveTo(p[0],p[1]); c.lineTo(q[0],q[1]); }
function bill(c,C,im,x,y,z,h,o={}){ if(!ok(im)) return null; const p=C.P(x,y,z); if(!p) return null; const hh=h*p[3], ww=hh*im.naturalWidth/im.naturalHeight; if(hh<1) return p;
  c.save(); c.globalAlpha*=o.a==null?1:o.a; if(o.op) c.globalCompositeOperation=o.op; c.translate(p[0],p[1]); if(o.flip) c.scale(-1,1); c.drawImage(im,-ww/2,o.mid?-hh/2:-hh,ww,hh); c.restore(); return [p[0],p[1],ww,hh,p[3]]; }
function sky(c,W,H,hy,stops){ const g=c.createLinearGradient(0,0,0,Math.max(10,hy)); stops.forEach(([o,col])=>g.addColorStop(o,col)); c.fillStyle=g; c.fillRect(0,0,W,Math.max(0,hy)+2); }
function stars(c,W,H,D,st,t,lim,a=1,n=170){ if(!st.stars){ const R=rng(17); st.stars=[...Array(n)].map(()=>({x:R(),y:R(),p:R()*6,s:R()})); } for(const s of st.stars){ const y=s.y*lim; if(y<0) continue; c.fillStyle=`rgba(225,225,255,${a*(.25+.25*Math.sin(t*2+s.p))})`; const z=(s.s>.92?1.8:1.1)*D; c.fillRect(s.x*W,y,z,z); } }
function heroSprite(id){ try{ return img(dsprPick(id)||(id?`assets/portraits/${id}.webp`:null)); }catch(e){ return null; } }
function clsSprite(cls){ try{ return img(dsprCls(cls)); }catch(e){ return null; } }
// sprite em voxels (para a deleção do SE.RA.PH)
function voxels(im){ if(!ok(im)) return null; if(im._vx!==undefined) return im._vx; const h=78, w=Math.max(8,Math.round(h*im.naturalWidth/im.naturalHeight)); const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d'); x.drawImage(im,0,0,w,h); let d;
  try{ d=x.getImageData(0,0,w,h).data; }catch(e){ return im._vx=null; } const R=rng(5), out=[];
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const o=(j*w+i)*4; if(d[o+3]>140) out.push({u:(i-w/2)/h,v:1-j/h,r:d[o],g:d[o+1],b:d[o+2],dl:R(),vx:(R()-.5)*1.4,vy:.6+R()*2.2,vz:(R()-.5)*1.4}); }
  return im._vx={pts:out,px:1/h}; }

/* ================= SE.RA.PH: o mar de dados e a torre da Moon Cell ================= */
const CY='94,240,255', CYD='40,140,190';
function dataSea(c,C,t,D,sp,a=1,col=CY){ c.lineWidth=1*D; const off=(t*sp)%2;
  for(let k=0;k<34;k++){ const z=k*2-off+1; if(z<.2) continue; const fa=a*(1-z/68)*.55; if(fa<=0) continue; c.strokeStyle=`rgba(${col},${fa})`; c.beginPath(); ln(c,C,[-44,0,z],[44,0,z]); c.stroke(); }
  for(let i=-22;i<=22;i++){ c.strokeStyle=`rgba(${col},${a*.22})`; c.beginPath(); ln(c,C,[i*2,0,.5],[i*2,0,68]); c.stroke(); } }
function wireSphere(c,C,cx,cy,cz,R,rot,col,a,D){ c.lineWidth=1*D; const pt=(la,lo)=>{ const x=Math.cos(la)*Math.cos(lo+rot), z=Math.cos(la)*Math.sin(lo+rot), y=Math.sin(la); return [cx+x*R,cy+y*R,cz+z*R,z]; };
  const line=(f,n)=>{ let prev=null; for(let i=0;i<=n;i++){ const q=f(i/n), p=C.P(q[0],q[1],q[2]); if(p&&prev){ c.strokeStyle=`rgba(${col},${a*(q[3]>0?.18:.75)})`; c.beginPath(); c.moveTo(prev[0],prev[1]); c.lineTo(p[0],p[1]); c.stroke(); } prev=p; } };
  for(let k=-4;k<=4;k++){ const la=k/5*Math.PI/2; line(u=>pt(la,u*Math.PI*2),48); }
  for(let k=0;k<12;k++){ const lo=k/12*Math.PI*2; line(u=>pt(-Math.PI/2+u*Math.PI,lo),32); } }
function wireBox(c,C,x,y,z,w,h,d,col,a,D){ const P=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]]; const T=P.map(p=>[p[0],p[1]+h,p[2]]);
  c.strokeStyle=`rgba(${col},${a})`; c.lineWidth=1.2*D; c.beginPath(); for(let i=0;i<4;i++){ ln(c,C,P[i],P[(i+1)%4]); ln(c,C,T[i],T[(i+1)%4]); ln(c,C,P[i],T[i]); } c.stroke();
  if(poly(c,C,[P[0],P[1],T[1],T[0]])){ c.fillStyle=`rgba(${col},${a*.07})`; c.fill(); } }
function binRain(c,C,t,D,st,a,n=150){ if(!st.bin){ const R=rng(3); st.bin=[...Array(n)].map(()=>({x:(R()-.5)*40,z:2+R()*50,y:R()*20,v:2+R()*5,ch:R()<.5?'0':'1',f:R()})); }
  c.textAlign='center'; for(const b of st.bin){ const y=((b.y-t*b.v)%20+20)%20, p=C.P(b.x,y,b.z); if(!p) continue; const s=Math.max(5,.5*p[3]); if(s>80) continue; c.font=`${s|0}px 'IBM Plex Mono',monospace`; c.fillStyle=`rgba(${b.f<.1?'220,255,240':'120,255,180'},${a*(.25+.6*b.f)*(1-b.z/56)})`; c.fillText(b.ch,p[0],p[1]); } }
function tower(c,C,t,D,x,z,n,lit,a,col=CY){ for(let i=0;i<n;i++){ const k=cl(lit*n-i); if(k<=0) break; const w=3.4-i*.12; wireBox(c,C,x,i*1.5,z,w,1.25,w,col,a*k*(.55+.45*Math.sin(t*3+i)),D); } }

/* ================= Lua Crescente: telhados de Edo sob a lua ================= */
function moonDisc(c,x,y,r,f,a=1,lit='238,232,212',red=0){ c.save(); c.globalAlpha*=a; const L=red?`${lerp(238,255,red)|0},${lerp(232,120,red)|0},${lerp(212,90,red)|0}`:lit;
  glow(c,x,y,r*3.2,L,.10+.22*f); glow(c,x,y,r*1.5,L,.18+.3*f);
  c.fillStyle='rgba(26,28,46,.92)'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  if(f>.004){ c.beginPath(); c.arc(x,y,r,-Math.PI/2,Math.PI/2,false); c.ellipse(x,y,Math.max(.01,r*Math.abs(1-2*f)),r,0,Math.PI/2,-Math.PI/2,f<.5); c.closePath();
    const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r); g.addColorStop(0,`rgb(${L})`); g.addColorStop(1,`rgba(${L},.82)`); c.fillStyle=g; c.fill();
    c.save(); c.clip(); c.fillStyle='rgba(120,110,120,.16)'; for(const [u,v,s] of [[.2,-.25,.22],[-.15,.1,.3],[.32,.3,.16],[-.35,-.32,.14]]){ c.beginPath(); c.arc(x+u*r,y+v*r,s*r,0,Math.PI*2); c.fill(); } c.restore(); }
  c.restore(); }
function edoInit(st){ if(st.edo) return st.edo; const R=rng(29), H=[];
  for(const side of [-1,1]) for(let row=0;row<2;row++){ let z=-1+R()*.6;
    while(z<70){ const w=1.7+R()*.9, d=1.6+R()*1.2, h=(row?2.0:1.3)+R()*(row?1.6:.9), x=side*((row?6.6:3.1)+w/2+R()*.3);
      H.push({x,z,w,d,h,side,row,rh:.6+R()*.4,win:R()<.55,wph:R()*6,lan:!row&&R()<.42,shade:R()*.06}); z+=d+.25+R()*.4; } }
  H.sort((a,b)=>b.z-a.z); return st.edo=H; }
function edoTown(c,C,t,D,st,o={}){ const H=edoInit(st), mo=o.moon||'200,205,235', lamp=o.lamp==null?1:o.lamp;
  for(const b of H){ const x0=b.x-b.w/2, x1=b.x+b.w/2, z0=b.z, z1=b.z+b.d, xi=b.side<0?x1:x0, xo=b.side<0?x0:x1, fog=cl(1-z0/66);
    if(fog<=0) continue; const sh=(n)=>`rgb(${(n*fog+14*(1-fog))|0},${(n*fog+15*(1-fog))|0},${((n+8)*fog+26*(1-fog))|0})`;
    if(poly(c,C,[[xi,0,z0],[xi,0,z1],[xi,b.h,z1],[xi,b.h,z0]])){ c.fillStyle=sh(26+b.shade*200); c.fill(); }
    if(poly(c,C,[[x0,0,z0],[x1,0,z0],[x1,b.h,z0],[x0,b.h,z0]])){ c.fillStyle=sh(18); c.fill(); }
    if(b.win&&lamp>0){ const fl=.75+.25*Math.sin(t*3+b.wph); const wz=z0+b.d*.3, wd=b.d*.4; if(poly(c,C,[[xi,b.h*.25,wz],[xi,b.h*.25,wz+wd],[xi,b.h*.62,wz+wd],[xi,b.h*.62,wz]])){ c.fillStyle=`rgba(255,${170+30*fl|0},90,${.75*lamp*fog*fl})`; c.fill();
      c.strokeStyle=`rgba(40,24,16,${.6*fog})`; c.lineWidth=.8*D; c.stroke(); } }
    const ex=.32, ry=b.h+b.rh, xc=b.x, eaveI=b.side<0?x1+ex:x0-ex;
    if(poly(c,C,[[eaveI,b.h-.12,z0-.25],[eaveI,b.h-.12,z1+.25],[xc,ry,z1+.25],[xc,ry,z0-.25]])){ c.fillStyle=sh(12); c.fill(); }
    if(poly(c,C,[[x0-ex,b.h-.12,z0-.25],[x1+ex,b.h-.12,z0-.25],[xc,ry,z0-.25]])){ c.fillStyle=sh(16); c.fill(); }
    c.strokeStyle=`rgba(${mo},${.42*fog})`; c.lineWidth=1*D; c.beginPath(); ln(c,C,[xc,ry,z0-.25],[xc,ry,z1+.25]); ln(c,C,[eaveI,b.h-.12,z0-.25],[eaveI,b.h-.12,z1+.25]); c.stroke();
    if(b.lan&&lamp>0){ const p=C.P(eaveI+(b.side<0?.15:-.15),b.h-.55,z0+.3); if(p){ const r=Math.max(1.5,.16*p[3]), fl=.8+.2*Math.sin(t*5+b.wph);
      glow(c,p[0],p[1],r*7,'255,90,50',.35*lamp*fog*fl); c.fillStyle=`rgba(215,50,40,${lamp*fog})`; c.beginPath(); c.ellipse(p[0],p[1],r*.8,r,0,0,Math.PI*2); c.fill();
      const q=C.P(eaveI+(b.side<0?.15:-.15),0,z0+.3); if(q){ c.save(); c.translate(q[0],q[1]+(q[1]-p[1])*.6); c.scale(1,3); glow(c,0,0,r*3,'255,110,60',.16*lamp*fog*fl); c.restore(); } } } } }
function petals(c,C,t,D,st,a,col='255,214,226',n=70){ if(!st.pet){ const R=rng(41); st.pet=[...Array(n)].map(()=>({x:(R()-.5)*16,y:R()*8,z:1+R()*24,v:.3+R()*.5,w:R()*6,s:.05+R()*.06})); }
  for(const p of st.pet){ const y=((p.y-t*p.v)%8+8)%8, q=C.P(p.x+Math.sin(t*.8+p.w)*.6,y,p.z); if(!q) continue; const r=p.s*q[3]; if(r<.4||r>40) continue;
    c.save(); c.translate(q[0],q[1]); c.rotate(t*1.5+p.w); c.scale(1,.45+.4*Math.sin(t*3+p.w)); c.fillStyle=`rgba(${col},${a*.75*(1-p.z/26)})`; c.beginPath(); c.ellipse(0,0,r,r*.6,0,0,Math.PI*2); c.fill(); c.restore(); } }
function inkWipe(c,W,H,k,st){ if(k>=1) return; if(!st.ink){ const R=rng(77); st.ink=[...Array(64)].map(()=>.75+R()*.5); } const r=Math.hypot(W,H)*.6*eio(k);
  c.save(); c.fillStyle='#05050a'; c.beginPath(); c.rect(0,0,W,H); for(let i=0;i<=64;i++){ const a=i/64*Math.PI*2, rr=r*st.ink[i%64]; const x=W/2+Math.cos(a)*rr, y=H*.45+Math.sin(a)*rr*.8; i?c.lineTo(x,y):c.moveTo(x,y); } c.closePath(); c.fill('evenodd'); c.restore(); }

/* ================= Apocrypha: Trifas, catorze pilares, estandartes ================= */
const BK='190,184,232', RD='226,58,58', GD='255,206,120';
function trifas(c,W,H,D,C,t,st,o={}){ const hy=(C.P(0,0,400)||[0,H*.55])[1];
  sky(c,W,H,hy,[[0,'#07060f'],[.55,o.red?'#2a0d18':'#1c1230'],[.85,o.red?'#6a1f1e':'#4c2a3c'],[1,o.red?'#b0472c':'#a2593e']]); stars(c,W,H,D,st,t,hy*.7,.7);
  const g=c.createLinearGradient(0,hy,0,H); g.addColorStop(0,'#1a1318'); g.addColorStop(1,'#060508'); c.fillStyle=g; c.fillRect(0,hy-1,W,H-hy+2);
  // colinas em três distâncias
  if(!st.hill){ const R=rng(9); st.hill=[0,1,2].map(i=>[...Array(40)].map((_,j)=>({x:-90+j*4.6,h:(1.5+R()*3.5)*(1.6-i*.4)}))); }
  st.hill.forEach((hs,i)=>{ const z=120-i*35; c.fillStyle=['#120d16','#0f0b12','#0b090d'][i]; c.beginPath(); let first=true; for(const p of hs){ const q=C.P(p.x*(1+i*.2),p.h,z); if(!q) continue; first?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1]); first=false; } c.lineTo(W*2,H*2); c.lineTo(-W,H*2); c.closePath(); c.fill(); });
  // luzes da cidade
  if(!st.town){ const R=rng(13); st.town=[...Array(90)].map(()=>({x:(R()-.5)*60,z:30+R()*60,p:R()*6})); }
  c.save(); c.globalCompositeOperation='lighter'; for(const l of st.town){ const q=C.P(l.x,.05,l.z); if(!q) continue; c.fillStyle=`rgba(255,190,120,${.35+.2*Math.sin(t*2+l.p)})`; const s=Math.max(.8,.12*q[3]); c.fillRect(q[0],q[1],s,s); } c.restore();
  return hy; }
function pillar(c,C,x,z,k,col,D,t){ if(k<=0) return; const b=C.P(x,0,z), tp=C.P(x,40*eo(k),z); if(!b||!tp) return; const w=Math.max(1.5,.7*b[3])*(1+.3*Math.sin(t*6+x));
  c.save(); c.globalCompositeOperation='lighter'; const g=c.createLinearGradient(0,b[1],0,tp[1]); g.addColorStop(0,`rgba(${col},${.85*k})`); g.addColorStop(1,`rgba(${col},0)`); c.fillStyle=g; c.fillRect(b[0]-w/2,tp[1],w,b[1]-tp[1]);
  c.fillStyle=`rgba(255,255,255,${.6*k})`; c.fillRect(b[0]-w/6,tp[1],w/3,b[1]-tp[1]); glow(c,b[0],b[1],w*6,col,.5*k); c.restore(); }
const PIL=(()=>{ const R=rng(21), P=[]; for(let i=0;i<7;i++) P.push({f:'black',x:-7-R()*16,z:22+i*6+R()*4}); for(let i=0;i<7;i++) P.push({f:'red',x:7+R()*16,z:22+i*6+R()*4}); return P; })();
function banner(c,C,t,D,x,y,z,w,h,col,o={}){ const NU=12, NV=16, pts=[];
  for(let j=0;j<=NV;j++){ pts.push([]); for(let i=0;i<=NU;i++){ const u=i/NU, v=j/NV, wv=Math.sin(t*2.6+u*4.2+v*1.3)*.32*u*(o.calm?.3:1);
    let px=x+(u-.5)*w*(o.vertical?1:1), py=y-v*h+Math.sin(t*1.7+u*3)*.08*u, pz=z+wv;
    if(o.tear){ const sd=u<.5?-1:1, k=o.tear, e=Math.abs(u-.5)*2, sw=k*v*(1.15-e*.5); px+=sd*sw*w*.32; py-=k*v*v*h*.22; pz+=sd*sw*1.3+Math.sin(t*3.2+v*5+u*2)*.22*k*v; }
    pts[j].push([px,py,pz,wv]); } }
  const burn=o.tear?cl((o.tear-.3)*1.05):0, bv=1-burn, rip=o.tear?cl(o.tear*1.6):0, JG=o.tear?(st=>st)(rng(NV*7)):null, jag=[...Array(NV)].map(()=>JG?JG():0), edges=[];
  for(let j=0;j<NV;j++) for(let i=0;i<NU;i++){ const v0=j/NV, v1=(j+1)/NV;
    if(o.tear){ if(v0>=bv) continue; if(v1>1-rip+jag[j]*.12&&(i===NU/2-1||i===NU/2||(jag[j]>.6&&(i===NU/2-2||i===NU/2+1)))) continue; }
    const a=pts[j][i], b=pts[j][i+1], cc=pts[j+1][i+1], d=pts[j+1][i]; if(!poly(c,C,[a,b,cc,d])) continue; if(o.tear&&burn>0&&v1>bv) edges.push([d,cc]); const sl=(b[3]-a[3])*3, L=cl(.55+sl,.15,1.15);
    const [r,g,bb]=col.split(',').map(Number); c.fillStyle=`rgba(${r*L|0},${g*L|0},${bb*L|0},${o.a==null?1:o.a})`; c.fill(); c.strokeStyle=c.fillStyle; c.lineWidth=.6*D; c.stroke(); }
  if(edges.length){ c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(255,150,60,.95)'; c.lineWidth=2.2*D; c.shadowColor='rgba(255,90,30,1)'; c.shadowBlur=12*D; c.beginPath(); for(const [p,q] of edges) ln(c,C,p,q); c.stroke(); c.restore(); }
  // brasão: losango dourado no centro
  if(!o.tear||o.tear<.05){ const m=pts[NV>>1][NU>>1], tp=pts[(NV>>1)-4][NU>>1], bt=pts[(NV>>1)+4][NU>>1], lf=pts[NV>>1][(NU>>1)-3], rt=pts[NV>>1][(NU>>1)+3];
    if(poly(c,C,[tp,rt,bt,lf])){ c.fillStyle=`rgba(${o.emb||GD},${o.a==null?.9:o.a*.9})`; c.fill(); } const q=C.P(m[0],m[1],m[2]-.01); if(q){ c.fillStyle=`rgba(${col},1)`; c.beginPath(); c.arc(q[0],q[1],Math.max(1,.16*q[3]),0,Math.PI*2); c.fill(); } }
  // mastro
  c.strokeStyle='rgba(60,50,46,1)'; c.lineWidth=Math.max(1,(C.P(x-w/2,y,z)||[0,0,0,10])[3]*.06); c.beginPath(); ln(c,C,[x-w/2,y+.4,z],[x-w/2,y-h-1.5,z]); ln(c,C,[x-w/2-.3,y,z],[x+w/2+.3,y,z]); c.stroke();
  return pts; }
function embers(c,C,t,D,st,key,a,cols,n=90,up=1){ if(!st[key]){ const R=rng(key.length*31); st[key]=[...Array(n)].map(()=>({x:(R()-.5)*14,y:R()*8,z:2+R()*16,v:.4+R()*1.2,w:R()*6,c:cols[(R()*cols.length)|0]})); }
  c.save(); c.globalCompositeOperation='lighter'; for(const e of st[key]){ const y=((e.y+t*e.v*up)%9+9)%9-1, q=C.P(e.x+Math.sin(t+e.w)*.5,y,e.z); if(!q) continue; const r=Math.max(.6,.05*q[3]); c.fillStyle=`rgba(${e.c},${a*(.4+.5*Math.sin(t*4+e.w))})`; c.fillRect(q[0]-r/2,q[1]-r/2,r,r); } c.restore(); }

/* ================= cenas ================= */
const SC={
'altsr:cryo':{T:8.6,snd:'j_farewell',title:()=>'냉동 수면',sub:'몸은 지상에 남는다. 지면 다시 깨어나지 않는다.',txtAt:6.1,rc:`rgba(${CY},.9)`,
 draw(c,t,W,H,S,D,st){ const A=1-seg(t,3.2,3.9), B=seg(t,3.2,3.9)*(1-seg(t,6.1,6.6)), Cc=seg(t,6.0,6.6);
  if(A>0){ c.save(); c.globalAlpha=A; const C=cam(W,H,{x:Math.sin(t*.2)*1.5,y:1.3,z:-6+t*1.2,pitch:.07,fov:.85,hy:.6}); const hy=(C.P(0,0,400)||[0,H*.6])[1];
    const fl=Math.max(Math.exp(-Math.pow((t-1.25)*9,2)),.7*Math.exp(-Math.pow((t-2.65)*11,2)));
    sky(c,W,H,hy,[[0,`rgb(${8+60*fl|0},${9+62*fl|0},${14+70*fl|0})`],[1,`rgb(${30+80*fl|0},${28+70*fl|0},${34+70*fl|0})`]]);
    if(!st.cl){ const R=rng(61); st.cl=[...Array(26)].map(()=>({x:R(),y:R()*.8,w:.2+R()*.3,v:.01+R()*.02,a:.15+R()*.2})); }
    for(const k of st.cl){ const x=((k.x+t*k.v)%1.4-.2)*W; c.fillStyle=`rgba(${10+40*fl|0},${10+40*fl|0},${16+44*fl|0},${k.a})`; c.beginPath(); c.ellipse(x,k.y*hy,k.w*W,k.w*W*.12,0,0,Math.PI*2); c.fill(); }
    const g=c.createLinearGradient(0,hy,0,H); g.addColorStop(0,'#141a22'); g.addColorStop(1,'#040608'); c.fillStyle=g; c.fillRect(0,hy-1,W,H);
    if(!st.tw){ const R=rng(83), L=[]; for(let i=0;i<70;i++){ const z=10+R()*90, x=(R()-.5)*(30+z*.8); if(Math.abs(x)<3&&z<30) continue; const h=4+R()*R()*26; L.push({x,z,w:2+R()*3,d:2+R()*3,h,win:[...Array(36)].map(()=>R()<.45?R()*3.4:-1),bc:h>18&&R()<.7,ph:R()*6}); } L.sort((a,b)=>b.z-a.z); st.tw=L; }
    for(const b of st.tw){ const x0=b.x-b.w/2, x1=b.x+b.w/2, z0=b.z, fog=cl(1-z0/105), col=n=>`rgb(${(n+40*fl)*fog+16*(1-fog)|0},${(n+44*fl)*fog+20*(1-fog)|0},${(n+52*fl+6)*fog+28*(1-fog)|0})`;
      const sx=b.x>0?x0:x1; if(poly(c,C,[[sx,0,z0],[sx,0,z0+b.d],[sx,b.h,z0+b.d],[sx,b.h,z0]])){ c.fillStyle=col(18); c.fill(); }
      if(poly(c,C,[[x0,0,z0],[x1,0,z0],[x1,b.h,z0],[x0,b.h,z0]])){ c.fillStyle=col(12); c.fill(); }
      // janelas que se apagam
      for(let i=0;i<36;i++){ const off=b.win[i]; if(off<0||t>off) continue; const gx=i%4, gy=(i/4)|0, wx=x0+b.w*(.15+gx*.2), wy=b.h*(.1+gy*.095); if(wy>b.h-.3) continue; const p=C.P(wx,wy,z0); if(!p) continue; const s=Math.min(5*D,Math.max(.8,.22*p[3])), fk=t>off-.3?.5+.5*Math.sin(t*60):1;
        c.fillStyle=`rgba(255,${200|0},130,${.85*fog*fk})`; c.fillRect(p[0],p[1]-s,s,s); const q=C.P(wx,-wy,z0); if(q){ c.fillStyle=`rgba(255,190,120,${.18*fog*fk})`; c.fillRect(q[0]+Math.sin(t*3+i)*s,q[1],s,s*1.6); } }
      if(b.bc&&Math.sin(t*4+b.ph)>.2){ const p=C.P(b.x,b.h+.3,z0); if(p) glow(c,p[0],p[1],Math.max(3,.6*p[3]),'255,40,40',.8*fog); } }
    // linha d'água e chuva de cinza
    c.strokeStyle='rgba(120,140,160,.12)'; c.lineWidth=1*D; for(let k=0;k<14;k++){ const z=4+k*k*.5, a=C.P(-60,0,z), b2=C.P(60,0,z); if(a&&b2){ c.beginPath(); c.moveTo(a[0],a[1]+Math.sin(t*2+k)*2*D); c.lineTo(b2[0],b2[1]+Math.sin(t*2+k+1)*2*D); c.stroke(); } }
    if(!st.ash){ const R=rng(19); st.ash=[...Array(160)].map(()=>({x:R(),y:R(),v:.08+R()*.15,l:.01+R()*.03})); } c.strokeStyle='rgba(170,175,185,.35)'; c.lineWidth=1*D; c.beginPath(); for(const a of st.ash){ const y=((a.y+t*a.v)%1)*H, x=((a.x+t*.03)%1)*W; c.moveTo(x,y); c.lineTo(x-a.l*W*.3,y+a.l*H); } c.stroke();
    if(fl>.05){ c.fillStyle=`rgba(200,210,255,${.25*fl})`; c.fillRect(0,0,W,H); }
    c.restore(); }
  if(B>0){ c.save(); c.globalAlpha=B; c.fillStyle='#05080c'; c.fillRect(0,0,W,H);
    const cx=W/2, cy=H*.46, rw=S*.42, rh=S*.3, close=eio(seg(t,3.5,4.7)), frost=seg(t,4.4,6.2);
    // o teto do laboratório visto de dentro, com a luz passando
    glow(c,cx+Math.sin(t*.7)*rw*.4,cy-rh*.2,rw*.9,'170,210,255',.35*(1-frost*.6));
    // tampa deslizando de baixo para cima
    const ly=lerp(H*1.2,0,close); c.fillStyle='#0d1218'; c.beginPath(); c.rect(0,ly,W,H*1.4); c.fill();
    c.save(); c.beginPath(); c.ellipse(cx,cy+(ly-0),rw,rh,0,0,Math.PI*2); c.clip(); { const lg=c.createLinearGradient(0,cy+ly-rh,0,cy+ly+rh); lg.addColorStop(0,'#16222e'); lg.addColorStop(1,'#0a1018'); c.fillStyle=lg; c.fillRect(0,0,W,H); for(let k=-2;k<=2;k++){ const x=cx+k*rw*.42+Math.sin(t*.25)*rw*.08; c.fillStyle='rgba(200,225,255,.16)'; c.fillRect(x-rw*.05,0,rw*.1,H); c.fillStyle='rgba(235,245,255,.5)'; c.fillRect(x-rw*.012,0,rw*.024,H); } c.strokeStyle='rgba(90,120,150,.25)'; c.lineWidth=1*D; c.beginPath(); for(let k=-6;k<=6;k++){ c.moveTo(cx+k*rw*.2,cy+ly-rh); c.lineTo(cx+k*rw*.32,cy+ly+rh); } c.stroke(); } glow(c,cx+Math.sin(t*.7)*rw*.4,cy-rh*.2+ly,rw*.9,'170,210,255',.4*(1-frost*.5));
      // geada cristalizando a partir da borda
      if(!st.fr){ const R=rng(97); st.fr=[]; for(let i=0;i<90;i++){ const a=R()*Math.PI*2; let x=Math.cos(a), y=Math.sin(a), ang=a+Math.PI+(R()-.5)*.8, len=.08+R()*.18; const t0=R()*.6; for(let k=0;k<5;k++){ const nx=x+Math.cos(ang)*len, ny=y+Math.sin(ang)*len; st.fr.push({x,y,nx,ny,t0:t0+k*.08}); if(R()<.6) st.fr.push({x:nx,y:ny,nx:nx+Math.cos(ang+.9)*len*.5,ny:ny+Math.sin(ang+.9)*len*.5,t0:t0+k*.08+.04}); x=nx; y=ny; ang+=(R()-.5)*.7; len*=.8; } } }
      c.strokeStyle='rgba(225,240,255,.8)'; c.lineWidth=1.1*D; c.beginPath(); for(const f of st.fr){ const k=cl((frost-f.t0)/.25); if(k<=0) continue; c.moveTo(cx+f.x*rw,cy+ly+f.y*rh); c.lineTo(cx+lerp(f.x,f.nx,k)*rw,cy+ly+lerp(f.y,f.ny,k)*rh); } c.stroke();
      const fog=c.createRadialGradient(cx,cy+ly,rw*.2,cx,cy+ly,rw*1.05); fog.addColorStop(0,`rgba(220,235,250,${.5*frost*frost})`); fog.addColorStop(1,`rgba(220,235,250,${.8*frost})`); c.fillStyle=fog; c.fillRect(0,0,W,H);
      const br=seg(t,4.9,5.1)*(1-seg(t,5.1,5.9)); if(br>0) glow(c,cx,cy+ly+rh*.3,rw*.5,'240,248,255',.6*br);
    c.restore();
    c.strokeStyle=`rgba(${CY},.5)`; c.lineWidth=2*D; c.beginPath(); c.ellipse(cx,cy+ly,rw,rh,0,0,Math.PI*2); c.stroke();
    // HUD: temperatura e batimento
    const tmp=lerp(36.5,4.0,eio(seg(t,4.0,6.2))), bpm=Math.round(lerp(72,8,eio(seg(t,4.0,6.2)))); c.font=`${Math.round(S*.022)}px 'IBM Plex Mono',monospace`; c.textAlign='left'; c.fillStyle=`rgba(${CY},.9)`;
    c.fillText('CRYOGENIC SLEEP  ::  SPIRITRON TRANSFER',W*.06,H*.1); c.fillText(`BODY ${tmp.toFixed(1)}°C`,W*.06,H*.1+S*.035); c.fillText(`HR ${bpm} bpm`,W*.06,H*.1+S*.07);
    c.strokeStyle=`rgba(${CY},.85)`; c.lineWidth=1.6*D; c.beginPath(); const gx=W*.06, gw=W*.3, gy=H*.9, per=lerp(.12,.9,seg(t,4.0,6.2)); for(let i=0;i<=160;i++){ const u=i/160, ph=((u*1.6-t*.5)%per+per)%per/per, v=ph<.06?-Math.sin(ph/.06*Math.PI)*S*.05:ph<.1?Math.sin((ph-.06)/.04*Math.PI)*S*.015:0; i?c.lineTo(gx+u*gw,gy+v):c.moveTo(gx+u*gw,gy+v); } c.stroke();
    c.restore(); }
  if(Cc>0){ c.save(); c.fillStyle=`rgba(235,245,255,${(1-seg(t,6.6,7.6))*Cc})`; c.fillRect(0,0,W,H); const k=seg(t,6.5,8.6); c.globalAlpha=k; const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#020509'); g.addColorStop(1,'#071422'); c.fillStyle=g; c.fillRect(0,0,W,H);
    moonDisc(c,W/2,H*.16,S*.08,1,k,'200,235,255');
    if(!st.up){ const R=rng(23); st.up=[...Array(140)].map(()=>({x:(R()-.5),o:R(),v:.2+R()*.4,s:R()})); } c.globalCompositeOperation='lighter';
    for(const p of st.up){ const u=(p.o+t*p.v)%1, x=W/2+p.x*W*(1-u)*.9, y=H*(1-u*.85); c.fillStyle=`rgba(${CY},${.7*(1-u)*k})`; const r=(1+p.s*2)*D; c.fillRect(x,y,r,r*2.5); }
    c.restore(); }
  scan(c,W,H,D,.05); vignette(c,W,H,.7); }},
'altsr:in':{T:7.4,snd:'j_summon_moon',title:()=>'SE.RA.PH',raw:1,sub:'문 셀이 128명의 마스터를 불러들였다. 살아남는 것은 한 사람이다.',txtAt:4.7,rc:`rgba(${CY},.9)`,
 draw(c,t,W,H,S,D,st){ c.fillStyle='#02060b'; c.fillRect(0,0,W,H); const up=eio(seg(t,2.4,5.4));
  const C=cam(W,H,{x:0,y:1.3+up*1.2,z:-2,pitch:-.1+up*.32,fov:.8,hy:.58});
  const hz=C.P(0,0,200); if(hz){ glow(c,W/2,hz[1],S*.9,CYD,.22); }
  stars(c,W,H,D,st,t,(hz?hz[1]:H*.5)*.9,.6);
  // a lua da Moon Cell
  const ma=seg(t,.6,2.2), mp=C.P(0,22,70); if(mp){ const R=11*mp[3]; const g=c.createRadialGradient(mp[0],mp[1],0,mp[0],mp[1],R); g.addColorStop(0,'rgba(20,60,90,.95)'); g.addColorStop(1,'rgba(4,12,24,.95)'); c.globalAlpha=ma; c.fillStyle=g; c.beginPath(); c.arc(mp[0],mp[1],R,0,Math.PI*2); c.fill(); glow(c,mp[0],mp[1],R*1.8,CY,.16); c.globalAlpha=1; }
  wireSphere(c,C,0,22,70,11,t*.25,CY,ma,D);
  dataSea(c,C,t,D,3.2,seg(t,.2,1.2));
  // torre SE.RA.PH subindo do mar
  tower(c,C,t,D,0,46,12,seg(t,2.6,4.6),.9);
  const bm=seg(t,4.4,5.2); if(bm>0){ const a=C.P(0,18,46), b=C.P(0,22,70); if(a&&b){ c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle=`rgba(${CY},${.7*bm})`; c.lineWidth=3*D; c.beginPath(); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]); c.stroke(); c.restore(); } }
  binRain(c,C,t,D,st,lerp(1,.35,seg(t,1.5,3)));
  // terminal
  const tk=seg(t,.1,1.4), line='MOON CELL AUTOMATON  ::  128 MASTERS  ::  ACCESS'; c.font=`${Math.round(S*.018)}px 'IBM Plex Mono',monospace`; c.textAlign='left'; c.fillStyle=`rgba(${CY},${.85*(1-seg(t,3.4,4))})`; c.fillText(line.slice(0,Math.floor(line.length*tk))+(t%.5<.25?'▌':''),W*.05,H*.08);
  scan(c,W,H,D,.07); vignette(c,W,H,.75); }},
'altsr:rd':{T:5.4,snd:'j_kg_duel',title:fx=>tr(`제${fx.rd||1}회전`),raw:1,sub:'결전은 내일이다.',txtAt:2.5,rc:`rgba(${CY},.9)`,
 pre(fx){ const S=Sim.S; return [heroSprite(S&&S.hero),fx.hero?heroSprite(fx.hero):clsSprite(fx.cls)]; },
 draw(c,t,W,H,S,D,st,fx,im){ c.fillStyle='#03070c'; c.fillRect(0,0,W,H); const yaw=lerp(-.55,.55,eio(seg(t,0,5.4)));
  const C=cam(W,H,{x:Math.sin(yaw)*9.5,y:1.4,z:4-Math.cos(yaw)*9.5,yaw:-yaw,pitch:.02,fov:.95,hy:.5});
  // poço do elevador: anéis subindo (descemos)
  c.lineWidth=1*D; for(let k=0;k<12;k++){ const y=((k*1.8+t*4.2)%21.6)-10.8; const a=.5*(1-Math.abs(y)/11); c.strokeStyle=`rgba(${CY},${a})`; c.beginPath(); const P=[[-5,y,-1],[5,y,-1],[5,y,9],[-5,y,9]]; for(let i=0;i<4;i++) ln(c,C,P[i],P[(i+1)%4]); c.stroke(); }
  c.strokeStyle=`rgba(${CY},.25)`; c.beginPath(); for(const [x,z] of [[-5,-1],[5,-1],[5,9],[-5,9]]) ln(c,C,[x,-11,z],[x,11,z]); c.stroke();
  const me=im[0], en=im[1], on=eo(seg(t,.4,1.4));
  const fig=(img,x,flip)=>{ if(!ok(img)) return; bill(c,C,img,x,-1.9,4,3.6,{flip,a:on}); };
  const wall=()=>{ if(poly(c,C,[[0,-2.2,1.2],[0,3.6,1.2],[0,3.6,6.8],[0,-2.2,6.8]])){ c.fillStyle=`rgba(${CY},.1)`; c.fill(); c.strokeStyle=`rgba(${CY},.8)`; c.lineWidth=1.6*D; c.stroke(); }
    c.strokeStyle=`rgba(${CY},.16)`; c.lineWidth=.8*D; c.beginPath(); for(let i=1;i<10;i++){ const y=-2.2+i*.58; ln(c,C,[0,y,1.2],[0,y,6.8]); } for(let i=1;i<8;i++){ const z=1.2+i*.7; ln(c,C,[0,-2.2,z],[0,3.6,z]); } c.stroke();
    const sw=((t*.9)%1)*5.8-2.2; c.strokeStyle=`rgba(220,255,255,.7)`; c.lineWidth=2*D; c.beginPath(); ln(c,C,[0,sw,1.2],[0,sw,6.8]); c.stroke(); };
  // ordem por profundidade: lado da câmera por último
  const camX=Math.sin(yaw)*9.5; if(camX>0){ fig(me,-2.1,true); wall(); fig(en,2.1,false); } else { fig(en,2.1,false); wall(); fig(me,-2.1,true); }
  if(!ok(en)){ const p=C.P(2.1,0,4); if(p){ c.font=`900 ${Math.round(1.6*p[3])}px serif`; c.textAlign='center'; c.fillStyle=`rgba(${CY},${.8*on})`; c.fillText((typeof CLS_GLYPH!=='undefined'&&CLS_GLYPH[fx.cls])||'?',p[0],p[1]); } }
  binRain(c,C,t,D,st,.35,80); scan(c,W,H,D,.08); vignette(c,W,H,.8); }},
'altsr:win':{T:5.0,snd:'j_name',title:fx=>tr(`제${fx.rd||1}회전 승리`),raw:1,sub:'패자의 데이터는 바다로 흩어졌다.',txtAt:2.9,rc:'rgba(255,90,90,.9)',
 pre(fx){ return [fx.hero?heroSprite(fx.hero):clsSprite(fx.cls)]; },
 draw(c,t,W,H,S,D,st,fx,im){ c.fillStyle='#04060a'; c.fillRect(0,0,W,H); const yaw=lerp(-.25,.25,t/5);
  const C=cam(W,H,{x:Math.sin(yaw)*7,y:1.6,z:-Math.cos(yaw)*7,yaw:-yaw,pitch:.08,fov:.9,hy:.56});
  dataSea(c,C,t,D,.4,.7,seg(t,1,2)>0?`${lerp(94,255,seg(t,1,2))|0},${lerp(240,70,seg(t,1,2))|0},${lerp(255,80,seg(t,1,2))|0}`:CY);
  const vx=voxels(im[0]), H3=3.8, del=seg(t,1.1,3.6);
  if(vx){ c.save(); for(const p of vx.pts){ const k=cl((del-p.dl*.6)/.4); const x=p.u*H3+p.vx*k*k*3, y=p.v*H3+p.vy*k*k*3, z=p.vz*k*k*3; const q=C.P(x,y,z); if(!q) continue; const s=Math.max(1,vx.px*H3*q[3]*(1+k*.6)), red=cl(k*2);
      c.globalAlpha=1-cl(k*1.15-.15); c.fillStyle=`rgb(${lerp(p.r,255,red)|0},${lerp(p.g,40,red)|0},${lerp(p.b,60,red)|0})`; c.fillRect(q[0]-s/2,q[1]-s/2,s,s); } c.restore(); }
  else if(ok(im[0])) bill(c,C,im[0],0,0,0,H3,{a:1-del});
  // feixe de varredura e marcação
  const sc=seg(t,.4,1.2); if(sc>0&&sc<1){ const y=lerp(H3+.2,-.2,sc), a=C.P(-2,y,0), b=C.P(2,y,0); if(a&&b){ c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(255,80,80,.9)'; c.lineWidth=2*D; c.beginPath(); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]); c.stroke(); glow(c,(a[0]+b[0])/2,a[1],S*.2,'255,60,60',.25); c.restore(); } }
  const tg=seg(t,1.0,1.3)*(1-seg(t,2.2,2.6)); if(tg>0){ c.font=`900 ${Math.round(S*.06)}px 'IBM Plex Mono',monospace`; c.textAlign='center'; for(let i=0;i<3;i++){ c.fillStyle=`rgba(${['255,40,60','40,255,255','255,255,255'][i]},${tg*(i==2?.9:.5)})`; c.fillText('DELETE',W/2+(i-1)*3*D*Math.sin(t*40),H*.3); } }
  binRain(c,C,t,D,st,.3,70); scan(c,W,H,D,.08); vignette(c,W,H,.8); }},
'altsr:end':{T:7.0,snd:'j_end_f',title:()=>'최후의 한 사람',sub:'대진표에 남은 이름은 하나뿐이었다.',txtAt:4.6,rc:`rgba(${GD},.9)`,
 draw(c,t,W,H,S,D,st){ c.fillStyle='#02050a'; c.fillRect(0,0,W,H); const k=eio(seg(t,0,5.5)), gold=seg(t,3.2,5.0);
  const C=cam(W,H,{x:0,y:lerp(2,26,k),z:lerp(30,-26,k),pitch:lerp(.35,.1,k),fov:.85,hy:.6});
  const col=`${lerp(94,255,gold)|0},${lerp(240,206,gold)|0},${lerp(255,120,gold)|0}`;
  stars(c,W,H,D,st,t,H*.6,.7); dataSea(c,C,t,D,.6,.6,col);
  const mp=C.P(0,34,70); if(mp){ glow(c,mp[0],mp[1],13*mp[3]*1.9,col,.18+.25*gold); }
  wireSphere(c,C,0,34,70,13,t*.3,col,.9,D); tower(c,C,t,D,0,46,16,1,.9,col);
  const tp=C.P(0,24,46); if(tp){ const fl=seg(t,4.6,5.4); c.save(); c.globalCompositeOperation='lighter'; glow(c,tp[0],tp[1],S*.12*(1+fl),'255,240,200',.4+.5*fl); c.restore(); }
  scan(c,W,H,D,.06); vignette(c,W,H,.75); }},

'altmoon:in':{T:7.6,snd:'j_kg_in',title:()=>'영월의 의식',sub:'게이안 4년의 의식이 도쿄에서 다시 열렸다.',txtAt:4.8,rc:'rgba(220,226,255,.85)',
 draw(c,t,W,H,S,D,st){ const k=eio(seg(t,0,7.6));
  const C=cam(W,H,{x:0,y:1.5+k*1.6,z:-3+k*6,pitch:.06+k*.1,fov:.82,hy:.62}); const hy=(C.P(0,0,300)||[0,H*.6])[1];
  sky(c,W,H,hy,[[0,'#04040c'],[.6,'#0f1430'],[1,'#26304e']]); stars(c,W,H,D,st,t,hy*.9,.8);
  const mx=W*.72, my=H*.2, r=S*.13*(1+.04*k); moonDisc(c,mx,my,r,.12,seg(t,.3,1.6));
  // névoa e rio de luz no chão
  c.fillStyle='#07070d'; c.fillRect(0,hy-1,W,H); const g=c.createLinearGradient(0,hy,0,H); g.addColorStop(0,'rgba(60,70,110,.25)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,hy,W,H-hy);
  edoTown(c,C,t,D,st,{lamp:seg(t,1.0,2.6)});
  c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=.25; c.translate(mx,H*.92); c.scale(.35,2.4); glow(c,0,0,r*1.4,'220,226,255',.35*seg(t,.3,1.6)); c.restore();
  petals(c,C,t,D,st,seg(t,2,3.2));
  const mist=c.createLinearGradient(0,hy-H*.05,0,hy+H*.12); mist.addColorStop(0,'rgba(140,150,190,0)'); mist.addColorStop(.5,'rgba(140,150,190,.10)'); mist.addColorStop(1,'rgba(140,150,190,0)'); c.fillStyle=mist; c.fillRect(0,hy-H*.05,W,H*.17);
  inkWipe(c,W,H,seg(t,0,1.5),st); vignette(c,W,H,.75); }},
'altmoon:wax':{T:5.2,snd:'j_lost',title:()=>'영월이 차오른다',subRaw:fx=>`${fx.n||0} / ${fx.of||8}`,txtAt:3.0,rc:'rgba(200,214,255,.9)',
 draw(c,t,W,H,S,D,st,fx){ const n=fx.n||1, of=Math.max(1,fx.of||8), f0=.06+.94*(n-1)/of, f1=.06+.94*Math.min(1,n/of);
  const C=cam(W,H,{x:0,y:2.8,z:-3,pitch:.16,fov:.8,hy:.78}); const hy=(C.P(0,0,300)||[0,H*.8])[1];
  sky(c,W,H,H,[[0,'#03030a'],[.7,'#10142c'],[1,'#202a48']]); stars(c,W,H,D,st,t,H*.8,.8);
  const arr=seg(t,.6,2.5), f=lerp(f0,f1,eio(seg(t,2.4,3.4))), mx=W/2, my=H*.3, r=S*.17;
  moonDisc(c,mx,my,r,f,1); const fl=seg(t,2.4,2.7)*(1-seg(t,2.7,3.6)); if(fl>0){ c.save(); c.globalCompositeOperation='lighter'; glow(c,mx,my,r*2.4,'210,225,255',.6*fl); c.strokeStyle=`rgba(210,225,255,${fl})`; c.lineWidth=2*D; c.beginPath(); c.arc(mx,my,r*(1+.8*(1-fl)),0,Math.PI*2); c.stroke(); c.restore(); }
  edoTown(c,C,t,D,st,{lamp:.7});
  // a chama do Servo caído sobe até a lua
  if(arr<1){ const sx=W*(.25+((n*37)%50)/100), sy=H*.86, cx=(sx+mx)/2+W*.12, cy=H*.25; const P=u=>[(1-u)*(1-u)*sx+2*u*(1-u)*cx+u*u*mx,(1-u)*(1-u)*sy+2*u*(1-u)*cy+u*u*my];
    c.save(); c.globalCompositeOperation='lighter'; for(let i=0;i<22;i++){ const u=arr-i*.018; if(u<0) break; const [x,y]=P(u); glow(c,x,y,S*.03*(1-i/22),'170,200,255',.5*(1-i/22)); } const [x,y]=P(arr); glow(c,x,y,S*.05,'230,240,255',.9); c.restore(); }
  petals(c,C,t,D,st,.5,'210,220,255',40); vignette(c,W,H,.7); }},
'altmoon:pact':{T:5.8,snd:'j_mark',title:()=>'떠돌이 서번트와의 약조',sub:'계약은 아니었다. 약속에 가까웠다.',txtAt:3.2,rc:'rgba(230,80,70,.9)',
 pre(fx){ return [heroSprite(fx.hero)]; },
 draw(c,t,W,H,S,D,st,fx,im){ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#05060e'); g.addColorStop(1,'#141a32'); c.fillStyle=g; c.fillRect(0,0,W,H);
  moonDisc(c,W*.5,H*.32,S*.22,.62,1); stars(c,W,H,D,st,t,H*.9,.5);
  const C=cam(W,H,{x:Math.sin(t*.12)*1.2,y:1.2,z:-6,yaw:-Math.sin(t*.12)*.12,pitch:.05,fov:.9,hy:.55});
  if(ok(im[0])){ c.save(); try{ c.filter='grayscale(.7) brightness(.55) contrast(1.1)'; }catch(e){} bill(c,C,im[0],0,-2.6,6,5.6,{a:.85*eo(seg(t,.2,1.8))}); c.restore(); }
  // duas lâminas que se cruzam
  const k=eo(seg(t,.4,1.6)), blade=(sd)=>{ const ang=lerp(sd*1.25,sd*.62,k), hx=sd*1.9, hy=-.2, L=3.3, tx=hx-Math.sin(ang)*L, ty=hy+Math.cos(ang)*L, nx=Math.cos(ang)*.07, ny=Math.sin(ang)*.07;
    if(poly(c,C,[[hx+nx,hy+ny,0],[tx,ty,0],[hx-nx,hy-ny,0]])){ const p=C.P(hx,hy,0), q=C.P(tx,ty,0); const gg=c.createLinearGradient(p[0],p[1],q[0],q[1]); gg.addColorStop(0,'#5d6472'); gg.addColorStop(.7,'#e9edf6'); gg.addColorStop(1,'#ffffff'); c.fillStyle=gg; c.fill(); }
    c.strokeStyle='#1a1418'; c.lineWidth=Math.max(2,(C.P(hx,hy,0)||[0,0,0,30])[3]*.12); c.beginPath(); ln(c,C,[hx,hy,0],[hx+Math.sin(ang)*1.1,hy-Math.cos(ang)*1.1,0]); c.stroke(); return [hx+Math.sin(ang)*.9,hy-Math.cos(ang)*.9]; };
  const h1=blade(-1), h2=blade(1);
  const sp=seg(t,1.5,1.7)*(1-seg(t,1.7,2.6)); if(sp>0){ const p=C.P(0,1.4,0); if(p){ c.save(); c.globalCompositeOperation='lighter'; glow(c,p[0],p[1],S*.12,'255,240,210',sp); c.strokeStyle=`rgba(255,250,230,${sp})`; c.lineWidth=1.5*D; for(let i=0;i<10;i++){ const a=i/10*Math.PI*2+.3, r=S*.1*(1.4-sp); c.beginPath(); c.moveTo(p[0]+Math.cos(a)*r*.3,p[1]+Math.sin(a)*r*.3); c.lineTo(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r); c.stroke(); } c.restore(); } }
  // fio vermelho entre as empunhaduras
  const th=eo(seg(t,2.2,3.4)); if(th>0){ const a=C.P(h1[0],h1[1],0), b=C.P(h2[0],h2[1],0); if(a&&b){ const sag=(1-th)*S*.18+S*.03; c.save(); c.strokeStyle='rgba(220,40,40,.95)'; c.lineWidth=2*D; c.shadowColor='rgba(255,60,60,.9)'; c.shadowBlur=10*D;
    c.beginPath(); c.moveTo(a[0],a[1]); const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2+sag; const e=Math.min(1,th*1.05); const qx=lerp(a[0],b[0],e), qy=a[1]+(b[1]-a[1])*e; c.quadraticCurveTo(lerp(a[0],mx,e),lerp(a[1],my,e),qx,qy); c.stroke(); c.restore(); } }
  petals(c,C,t,D,st,.8); vignette(c,W,H,.7); }},
'altmoon:end':{T:7.0,snd:'j_kg_full_g',title:()=>'영월이 가득 찼다',sub:'마지막으로 남은 손등 위로 달빛이 내려앉았다.',txtAt:4.6,rc:'rgba(255,190,140,.9)',
 draw(c,t,W,H,S,D,st){ const k=eio(seg(t,0,5)), red=seg(t,2.6,4.6);
  const C=cam(W,H,{x:0,y:2.6,z:-1+k*3,pitch:.16+.08*k,fov:.8,hy:.7}); const hy=(C.P(0,0,300)||[0,H*.7])[1];
  sky(c,W,H,hy,[[0,'#04030a'],[.7,`rgb(${lerp(16,52,red)|0},${lerp(20,14,red)|0},${lerp(44,30,red)|0})`],[1,`rgb(${lerp(38,110,red)|0},${lerp(48,40,red)|0},${lerp(78,40,red)|0})`]]); stars(c,W,H,D,st,t,hy*.9,.8*(1-red));
  moonDisc(c,W/2,lerp(H*.26,H*.34,k),S*lerp(.15,.26,k),lerp(.88,1,seg(t,.4,2)),1,undefined,red);
  c.fillStyle='#060508'; c.fillRect(0,hy-1,W,H); edoTown(c,C,t,D,st,{lamp:1-seg(t,1.4,4.2),moon:`${lerp(200,255,red)|0},${lerp(205,150,red)|0},${lerp(235,120,red)|0}`});
  petals(c,C,t,D,st,.7,`255,${lerp(214,150,red)|0},${lerp(226,140,red)|0}`); vignette(c,W,H,.75); }},

'altapo:in':{T:7.8,snd:'j_ghost',title:()=>'대성배전쟁',sub:'흑의 일곱과 적의 일곱. 열네 기가 트리파스에서 맞선다.',txtAt:5.0,rc:`rgba(${GD},.9)`,
 pre(){ return [img(A_CASTLE),img(A_GRAIL)]; },
 draw(c,t,W,H,S,D,st,fx,im){ const k=eio(seg(t,0,7.8)), up=eio(seg(t,3.2,5.6));
  const C=cam(W,H,{x:0,y:1.6+up*.8,z:-10+k*3,pitch:.03+up*.16,fov:.82,hy:.62});
  trifas(c,W,H,D,C,t,st);
  { const ca=seg(t,.3,1.6), cp=C.P(0,5,52); if(cp){ c.save(); c.globalCompositeOperation='lighter'; glow(c,cp[0],cp[1],16*cp[3],'230,120,90',.3*ca); c.restore(); }
    c.save(); try{ c.filter='brightness(1.7) contrast(1.05)'; }catch(e){} bill(c,C,im[0],0,-7.5,52,22,{a:ca}); c.restore(); }
  // Grande Graal no céu
  const ga=seg(t,3.4,5.0); if(ga>0){ const p=C.P(0,30,110); if(p){ c.save(); c.globalCompositeOperation='lighter'; glow(c,p[0],p[1]-10*p[3]*.5,14*p[3],GD,.35*ga); c.strokeStyle=`rgba(${GD},${.12*ga})`; c.lineWidth=2*D; for(let i=0;i<14;i++){ const a=i/14*Math.PI*2+t*.1; c.beginPath(); c.moveTo(p[0],p[1]-5*p[3]); c.lineTo(p[0]+Math.cos(a)*S,p[1]-5*p[3]+Math.sin(a)*S); c.stroke(); } c.restore(); bill(c,C,im[1],0,30,110,10,{a:ga}); } }
  PIL.forEach((p,i)=>pillar(c,C,p.x,p.z,seg(t,1.4+(i%7)*.32+(p.f==='red'?.16:0),2.2+(i%7)*.32+(p.f==='red'?.16:0)),p.f==='red'?RD:BK,D,t));
  const ba=eo(seg(t,.6,2.2)); banner(c,C,t,D,-4.3,lerp(-2,4.2,ba),5,2.6,3.6,'38,34,58',{emb:BK}); banner(c,C,t+.7,D,4.3,lerp(-2,4.2,ba),5,2.6,3.6,'150,26,32');
  embers(c,C,t,D,st,'e',.7,[BK,RD,GD]); vignette(c,W,H,.72); }},
'altapo:side':{T:5.8,snd:'j_summon',title:fx=>fx.side==='red'?'적의 진영':'흑의 진영',sub:'',subFn:fx=>fx.side==='red'?'마술협회의 깃발 아래 섰다.':'위그드밀레니아의 깃발 아래 섰다.',txtAt:3.2,rc:'rgba(255,206,120,.9)',
 pre(){ return [img(A_CASTLE)]; },
 draw(c,t,W,H,S,D,st,fx,im){ const red=fx.side==='red', col=red?'150,26,32':'38,34,58', yaw=lerp(-.22,.18,eio(seg(t,0,5.8)));
  const C=cam(W,H,{x:Math.sin(yaw)*8,y:1.8,z:-Math.cos(yaw)*8,yaw:-yaw,pitch:.12,fov:.9,hy:.62}); trifas(c,W,H,D,C,t,st,{red});
  if(!red) bill(c,C,im[0],-10,-.4,60,13,{a:seg(t,.2,1.2)});
  PIL.filter(p=>p.f===(red?'red':'black')).forEach((p,i)=>pillar(c,C,(red?p.x-14:p.x+14)*.9,p.z,seg(t,.8+i*.22,1.4+i*.22),red?RD:BK,D,t));
  const ba=eo(seg(t,.2,1.8)); banner(c,C,t,D,1.6,lerp(-1,4.4,ba),1.5,3.4,4.8,col,{emb:red?GD:BK});
  embers(c,C,t,D,st,'s',.8,red?[RD,GD]:[BK,'150,140,220']); vignette(c,W,H,.72); }},
'altapo:garden':{T:7.4,snd:'j_descent',title:()=>'하늘에 뜬 정원',sub:'대성배가 정원과 함께 하늘로 올랐다.',txtAt:4.9,rc:'rgba(150,220,180,.9)',
 pre(){ return [img(A_GARDEN),img(A_CASTLE)]; },
 draw(c,t,W,H,S,D,st,fx,im){ const rise=eio(seg(t,.6,5.0)), shake=seg(t,.4,.8)*(1-seg(t,2.2,3.4));
  const C=cam(W,H,{x:0,y:1.4,z:-8,pitch:lerp(.05,.42,eio(seg(t,1.2,5.4))),fov:.85,hy:.64,sx:(Math.sin(t*61)*4+Math.sin(t*37)*3)*D*shake,sy:Math.sin(t*53)*3*D*shake});
  trifas(c,W,H,D,C,t,st); bill(c,C,im[1],-30,-.6,80,15,{a:.9});
  // sombra do jardim cobrindo a planície
  c.fillStyle=`rgba(0,0,0,${.35*seg(t,2,4.5)})`; c.fillRect(0,(C.P(0,0,200)||[0,H*.6])[1],W,H);
  const gy=lerp(-26,30,rise), gp=bill(c,C,im[0],0,gy,70,30,{mid:1});
  // cascatas: spray caindo das bordas
  if(gp){ if(!st.sp){ const R=rng(4); st.sp=[...Array(120)].map(()=>({u:(R()-.5)*.7,o:R(),v:.4+R()*.6})); } c.save(); c.globalCompositeOperation='lighter';
    for(const s of st.sp){ const ph=(s.o+t*s.v*.4)%1, x=gp[0]+s.u*gp[2], y=gp[1]+gp[3]*.05+ph*gp[3]*.9; c.fillStyle=`rgba(190,225,255,${.35*(1-ph)})`; const r=Math.max(.8,gp[2]*.004); c.fillRect(x,y,r,r*3); }
    glow(c,gp[0],gp[1]-gp[3]*.42,gp[2]*.14,GD,.5*seg(t,4.4,5.6)); c.restore(); }
  // poeira levantada
  embers(c,C,t,D,st,'d',.5*(1-seg(t,3,5)),['200,170,140','160,140,120'],80,.6); vignette(c,W,H,.72); }},
'altapo:brk':{T:6.0,snd:'j_bx_tear',title:()=>'진영이 무너졌다',subFn:fx=>fx.why==='garden'?'정원이 떠오른 날, 동맹은 끝났다.':fx.why==='time'?'열하루째 밤, 동맹의 기한이 끝났다.':'상대 진영이 무너졌다. 이제 아군도 적이다.',txtAt:3.4,rc:'rgba(255,255,255,.8)',
 draw(c,t,W,H,S,D,st){ const C=cam(W,H,{x:0,y:1.8,z:-9,pitch:.1,fov:.9,hy:.6}); trifas(c,W,H,D,C,t,st,{red:1});
  const tear=eo(seg(t,1.0,3.4));
  PIL.forEach(p=>pillar(c,C,p.x,p.z,1-seg(t,1.4,3.0),p.f==='red'?RD:BK,D,t));
  banner(c,C,t,D,-2.0,4.6,3,3.2,4.6,'38,34,58',{emb:BK,tear}); banner(c,C,t+.5,D,2.0,4.6,3,3.2,4.6,'150,26,32',{tear});
  const fl=seg(t,1.0,1.25)*(1-seg(t,1.25,2.2)); if(fl>0){ c.fillStyle=`rgba(255,240,230,${.35*fl})`; c.fillRect(0,0,W,H); }
  embers(c,C,t,D,st,'b',seg(t,1,2),[RD,BK,'255,255,255'],140); vignette(c,W,H,.75); }},
'altapo:end':{T:7.0,snd:'j_end_a',title:()=>'대성배',sub:'열네 기 가운데 마지막으로 남았다.',txtAt:4.8,rc:`rgba(${GD},.9)`,
 pre(){ return [img(A_GARDEN),img(A_GRAIL)]; },
 draw(c,t,W,H,S,D,st,fx,im){ const k=eio(seg(t,0,5.5));
  const C=cam(W,H,{x:0,y:lerp(2,22,k),z:lerp(-8,36,k),pitch:lerp(.38,.12,k),fov:.85,hy:.6}); trifas(c,W,H,D,C,t,st);
  bill(c,C,im[0],0,24,70,30,{mid:1});
  const ov=seg(t,2.6,5.0), p=C.P(0,38,70); if(p){ c.save(); c.globalCompositeOperation='lighter'; glow(c,p[0],p[1],(5+12*ov)*p[3],GD,.3+.5*ov); c.strokeStyle=`rgba(${GD},${.18*ov})`; c.lineWidth=2*D; for(let i=0;i<24;i++){ const a=i/24*Math.PI*2+t*.15; c.beginPath(); c.moveTo(p[0],p[1]); c.lineTo(p[0]+Math.cos(a)*S*1.2,p[1]+Math.sin(a)*S*1.2); c.stroke(); } c.restore(); }
  bill(c,C,im[1],0,35.5,70,6,{});
  embers(c,C,t,D,st,'g',.8*ov,[GD,'255,240,200'],100,-1); const wh=seg(t,5.6,7); if(wh>0){ c.fillStyle=`rgba(255,244,220,${.5*wh})`; c.fillRect(0,0,W,H); } vignette(c,W,H,.7); }},
};
function show(key,fx){ const s=SC[key]; let FSx=''; try{ FSx=getComputedStyle(document.documentElement).getPropertyValue('--f-story').trim(); }catch(e){}
  const title=s.title(fx)||'', sub=s.subRaw?s.subRaw(fx):s.subFn?s.subFn(fx):s.sub||'', T=s.T, st={}, im=s.pre?s.pre(fx):[];
  const V=xfxOpen('kgx fkx acx',s.raw?title:tr(title),kgTxtH(s.raw?title:title,sub,'',!!s.raw),T,frame); fxSnd(V.o,s.snd);
  const X=kgTxt(V), cv=V.o.querySelector('canvas'), tx=V.o.querySelector('.xd-txt');
  if(s.rc&&V.o.querySelector('.xd-rule')) V.o.querySelector('.xd-rule').style.background=`linear-gradient(90deg,transparent,${s.rc},transparent)`;
  function frame(t){ const c=V.c, W=V.W, H=V.H, D=V.D, S=Math.min(W,H); c.save(); c.setTransform(1,0,0,1,0,0); try{ s.draw(c,t,W,H,S,D,st,fx,im); }finally{ c.restore(); }
    X.txt(t,s.txtAt); const out=XF.io(XF.seg(t,T-.6,T)); cv.style.opacity=(1-out).toFixed(3); if(tx) tx.style.opacity=(1-out).toFixed(3); } }
const key=fx=>`${fx.t}:${fx.k}`;
return { has:fx=>!!SC[key(fx)], go(fx){ const k=key(fx), s=SC[k]; try{ if(s.pre) s.pre(fx); }catch(e){} xfxGo(s.snd,()=>show(k,fx)); }, keys:()=>Object.keys(SC),
  strings(){ const o=[]; for(const s of Object.values(SC)){ if(!s.raw) o.push(s.title({})); if(s.sub) o.push(s.sub); if(s.subFn){ for(const f of [{side:'red',why:'garden'},{side:'black',why:'time'},{why:'won'}]) o.push(s.subFn(f)); } } return [...new Set(o.filter(Boolean))]; } };
})();
/* ALTCX1208:END */
