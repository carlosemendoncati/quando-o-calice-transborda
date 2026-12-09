// pool → public/assets/duel/<key>/*.webp (recortado, ≤560px) + duel.json
const puppeteer=require('puppeteer-core');const fs=require('fs'),path=require('path');
const ROOT='C:/Users/maudh/Downloads/quando-o-calice-transborda/holygrailwargame', OUT=ROOT+'/public/assets/duel';
const I=JSON.parse(fs.readFileSync(ROOT+'/duel_index.json','utf8')).units, M=JSON.parse(fs.readFileSync((process.argv[2]||ROOT+"/dev/duel_map.json"),'utf8'));
const CLS={sword:'CLASS_SABER',bow:'CLASS_ARCHER',lance:'CLASS_LANCER',rider:'CLASS_RIDER',caster:'CLASS_CASTER',shadow:'CLASS_ASSASSIN',berserk:'CLASS_BERSERKER'};
const jobs=[], meta={v:1,heroes:M,units:{},cls:{}};
const add=(key,src,name)=>{ const rel=`${key}/${name}.webp`; jobs.push({src:ROOT+'/'+src,dst:OUT+'/'+rel}); return rel; };
for(const key of new Set(Object.values(M))){ const u=I[key]; if(!u) throw new Error('sem chave '+key);
  const o={d:null,st:{},co:{},np:{}}; const seen=new Map(); const put=(src,name)=>{ if(seen.has(src)) return seen.get(src); const r=add(key,src,name); seen.set(src,r); return r; };
  for(const [k,f] of Object.entries(u.stages||{})) o.st[k]=put(f,k.toLowerCase());
  for(const [k,f] of Object.entries(u.np_sprites||{})) o.np[k]=put(f,k.toLowerCase());
  for(const [k,f] of Object.entries(u.costumes||{})) o.co[k]=put(f,k.toLowerCase());
  o.d=put(u.default_sprite,'default'); meta.units[key]=o; }
for(const [c,key] of Object.entries(CLS)){ const u=I[key]; const f=(u.actions&&Object.values(u.actions)[0])||u.default_sprite; meta.cls[c]=add(key,u.default_sprite,'class'); }
(async()=>{ const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']});
  const p=await b.newPage(); fs.writeFileSync(ROOT+'/_c.html','<canvas id=c></canvas>'); await p.goto('file:///'+ROOT+'/_c.html');
  let bytes=0, fail=0;
  for(const j of jobs){ if(process.env.KEEP&&fs.existsSync(j.dst)) continue; const rel=path.relative(ROOT,j.src).split(path.sep).join('/');
    const data=await p.evaluate(async(src)=>{ const im=new Image(); im.src=src; try{ await im.decode(); }catch(e){ return null; }
      const W=im.naturalWidth,H=im.naturalHeight, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.drawImage(im,0,0);
      const d=g.getImageData(0,0,W,H).data; let x0=W,y0=H,x1=-1,y1=-1; for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(d[(y*W+x)*4+3]>8){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
      if(x1<0) return null; const cw=x1-x0+1, ch=y1-y0+1, s=Math.min(1,560/ch,760/cw), o=document.createElement('canvas'); o.width=Math.round(cw*s); o.height=Math.round(ch*s);
      const og=o.getContext('2d'); og.imageSmoothingQuality='high'; og.drawImage(c,x0,y0,cw,ch,0,0,o.width,o.height); return o.toDataURL('image/webp',.86); }, rel);
    if(!data){ fail++; console.log('falhou',rel); continue; }
    const buf=Buffer.from(data.split(',')[1],'base64'); fs.mkdirSync(path.dirname(j.dst),{recursive:true}); fs.writeFileSync(j.dst,buf); bytes+=buf.length; }
  fs.unlinkSync(ROOT+'/_c.html'); await b.close();
  fs.writeFileSync(OUT+'/duel.json',JSON.stringify(meta)); console.log('arquivos',jobs.length,'falhas',fail,'MB',(bytes/1e6).toFixed(1)); })();
