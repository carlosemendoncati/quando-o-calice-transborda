// WISHEV1208: eventos de desejo realizado, um por Servo. node dev/wish_ev/build.cjs
// Lê dev/wish_ev/b*.json ({id:{r?,ko:[título,cena,com mestre,sozinho],en,pt,ja}}), valida, grava os dados (coreano)
// em public/index.html entre os marcadores e as traduções em public/assets/i18n/x1208.js. Na primeira vez instala o motor.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..'), IDX = path.join(ROOT, 'public/index.html'), XF = path.join(ROOT, 'public/assets/i18n/x1208.js');
let s = fs.readFileSync(IDX, 'utf8');
const D = {};
for (const f of fs.readdirSync(__dirname).filter(f => /^b\d+\.json$/.test(f)).sort()) Object.assign(D, JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')));
// heróis do jogo
const a = s.indexOf('<script id="sim">') + 17, b = s.indexOf('</script>', a);
const ctx = { console, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + '\n;globalThis.Sim=Sim;', ctx);
const HIDS = new Set(ctx.Sim.HEROES.map(h => h.id)), SKIP = new Set(['alexander', 'solomon']);   // têm ramo próprio no grantHero
let bad = 0; const err = m => { bad++; console.log('ERRO', m); };
for (const [id, e] of Object.entries(D)) {
  if (!HIDS.has(id)) err(`${id}: não é Servo do jogo`);
  if (e.r && !HIDS.has(e.r)) err(`${id}: rival ${e.r} não existe`);
  for (const L of ['ko', 'en', 'pt', 'ja']) { if (!Array.isArray(e[L]) || e[L].length !== 4 || e[L].some(x => typeof x !== 'string' || !x.trim())) err(`${id}: ${L} incompleto`);
    else if (e[L].some(x => /[\u0000-\u0008]/.test(x))) err(`${id}: ${L} com caractere de controle`); }
  if (e.ko && e.ko.some(x => /`|\$\{/.test(x))) err(`${id}: crase ou \${ no texto`);
}
const missing = [...HIDS].filter(id => !D[id] && !SKIP.has(id));
if (missing.length) err('sem evento: ' + missing.join(','));
if (bad) { console.log('WISHEV_BUILD_FAIL', bad); process.exit(1); }

// dados em coreano
const data = {}; for (const [id, e] of Object.entries(D)) data[id] = Object.assign(e.r ? { r: e.r } : {}, { t: e.ko[0], b: e.ko[1], w: e.ko[2], s: e.ko[3] });
const block = `/* WISHEV1208:DATA */ const WISH_EV=${JSON.stringify(data)}; /* WISHEV1208:END */`;
if (s.includes('/* WISHEV1208:DATA */')) s = s.replace(/\/\* WISHEV1208:DATA \*\/[\s\S]*?\/\* WISHEV1208:END \*\//, () => block);
else {
  const rep = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(`count ${n}: ${x.slice(0, 80)}`); s = s.replace(x, () => y); };
  // motor: evento interativo no lugar do final genérico de desejo realizado
  rep('  function grantHero(shared){', `  ${block}
  /* WISHEV1208: o Graal limpo realiza o desejo → cena própria do Servo. Com o mestre ou sozinho; rival da lenda abre com o duelo */
  function wishEvent(h,shared){ const E=WISH_EV[h.id];
    pwServantEnding(h,'fulfilled',shared);
    log(\`성배가 빛났다. \${h.name}\${J(h.name,은)} 오래 눈을 감았다가 떴다.\`,'voice'); log(sayV(h,'grailYes'),'voice');
    if(E.r&&H_BY[E.r]) fxOnly({t:'wishduel',me:h.id,foe:E.r,title:E.t});
    const fin=(txt,k,eff)=>{ add(eff); add({bond:6}); S.flags.wishEnd=k; S.flags.wishEv=h.id; log(txt,'joy');
      S.flags.endFx='heroWish'; S.flags.endWish=h.wish; sharedOut(shared); farewell(); return null; };
    decide({war:true,title:E.t,body:E.b,choices:[
      {t:'곁에서 함께한다',d:'마스터도 함께 간다',auto:true,f:()=>fin(E.w,'with',{bond:4})},
      {t:'혼자 보낸다',d:'서번트 혼자 간다',f:()=>fin(E.s,'alone',{will:4})}]}); }
  function grantHero(shared){`);
  rep("    else if(pure){ pwServantEnding(h,'fulfilled',shared);", "    else if(pure&&WISH_EV[h.id]){ wishEvent(h,shared); return; }   /* WISHEV1208 */\n    else if(pure){ pwServantEnding(h,'fulfilled',shared);");
  // interface: abertura de duelo com o rival da lenda, título da cena
  rep("const at=altDuelTitle(d), enName=d.known?tr(d.eh.name):clsLabel(d.e.cls), title=(at&&at.t)||",
      "const at=d.title?null:altDuelTitle(d), enName=d.known?tr(d.eh.name):clsLabel(d.e.cls), title=d.title?tr(d.title):(at&&at.t)||");
  rep('// corte de NP: retratos atrás do choque', `/* WISHEV1208: o desejo do Servo abre com o rival da lenda (inimigo sem mestre) */
function wishDuelFx(x){ try{ if(store.get(K_NOCFX)===true||store.get(K_NODFX)===true||fxQuiet()) return; }catch(e){ return; }
  const H=id=>(Sim.HEROES||[]).find(h=>h.id===id), me=H(x.me), eh=H(x.foe), w=Sim.S&&Sim.S.war; if(!me||!eh) return;
  dsprPre(dsprPick(me.id),dsprPick(eh.id));
  fxPlay(()=>fxSafe(duelShow,{me,eh,e:{cls:eh.cls,known:false},known:true,k:'final',day:w?w.day:1,tod:w?w.tod:'밤',title:x.title})); }
// corte de NP: retratos atrás do choque`);
  rep('altapo:altFx};', 'altapo:altFx,wishduel:wishDuelFx};');
}
fs.writeFileSync(IDX, s);

// traduções
let x = fs.readFileSync(XF, 'utf8'); const i0 = x.indexOf('})({') + 3, i1 = x.lastIndexOf(');'); const T = JSON.parse(x.slice(i0, i1));
const put = (ko, en, pt, ja) => { T.en[ko] = en; T.pt[ko] = pt; T.ja[ko] = ja; };
put('곁에서 함께한다', 'Go with them', 'Ir junto', '傍で共にする');
put('마스터도 함께 간다', 'The Master goes too', 'O Mestre também vai', 'マスターも共に行く');
put('혼자 보낸다', 'Let them go alone', 'Deixar ir sozinho', '一人で行かせる');
put('서번트 혼자 간다', 'The Servant goes alone', 'O Servo vai sozinho', 'サーヴァントが一人で行く');
let n = 0; for (const e of Object.values(D)) for (let k = 0; k < 4; k++) { put(e.ko[k], e.en[k], e.pt[k], e.ja[k]); n++; }
x = x.slice(0, i0) + JSON.stringify(T) + x.slice(i1); fs.writeFileSync(XF, x);
console.log(`servos ${Object.keys(D).length} · rivais ${Object.values(D).filter(e => e.r).length} · frases ${n} · fora (ramo próprio) ${[...SKIP].join(',')}`);
console.log('WISHEV_BUILD_OK');
