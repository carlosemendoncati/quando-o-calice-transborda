// EXP1209: injeta a expansão (conversa em combate, táticas, encontros entre mestres, cenas do SE.RA.PH) no motor.
// node dev/exp/build.cjs  — valida sintaxe e traduções antes de gravar qualquer coisa.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '../..'), IDX = path.join(ROOT, 'public/index.html'), XF = path.join(ROOT, 'public/assets/i18n/x1208.js');
const extract = require('./strings.cjs');
const ENG = path.join(__dirname, 'engine.js'), SRM = path.join(ROOT, 'dev/altcx/srmeet.js');
let bad = 0; const err = m => { bad++; console.log('ERRO', m); };

const eng = fs.readFileSync(ENG, 'utf8').trim(), srm = fs.readFileSync(SRM, 'utf8').trim();
for (const [n, c] of [['engine.js', eng], ['srmeet.js', srm]]) { try { new Function(c); } catch (e) { err(`${n}: ${e.message}`); } }

// traduções: tr.json + srplot_i18n.json + o que os arquivos de idioma já têm
const TR = Object.assign({}, JSON.parse(fs.readFileSync(path.join(ROOT, 'dev/altcx/srplot_i18n.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(__dirname, 'tr.json'), 'utf8')));
for (const [k, v] of Object.entries(TR)) if (!Array.isArray(v) || v.length !== 3 || v.some(x => typeof x !== 'string' || !x.trim() || /[가-힣]/.test(x))) err(`tradução incompleta: ${k}`);
const base = ['en', 'pt', 'ja'].map(L => fs.readFileSync(path.join(ROOT, 'public/assets/i18n', L + '.js'), 'utf8'));
const has = k => TR[k] || base.every(t => t.includes(JSON.stringify(k) + ':'));
const CODE = new Set(['밤', '낮']);   // valores comparados no código, nunca exibidos
for (const k of [...extract(ENG), ...extract(SRM)].map(x => x.trim())) if (!CODE.has(k) && !has(k)) err(`sem tradução: ${k}`);
if (bad) { console.log('EXP_BUILD_FAIL', bad); process.exit(1); }

let s = fs.readFileSync(IDX, 'utf8');
const rep = (a, b, label) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${label}: ${n} ocorrências`); s = s.replace(a, () => b); };

// 1. bloco da expansão
if (s.includes('/* EXP1209:START')) s = s.replace(/\/\* EXP1209:START[\s\S]*?\/\* EXP1209:END \*\//, () => eng);
else rep('  function altSeraphHome(){', '  ' + eng + '\n  function altSeraphHome(){', 'âncora do bloco');
// 2. cenas de preparação do SE.RA.PH
{ const a = s.indexOf('/* SRPLOT1209: dias de preparação'), b = s.indexOf('\n  function srDay(A,w){', a); if (a < 0 || b < 0) throw new Error('bloco SRPLOT não encontrado'); s = s.slice(0, a) + srm + s.slice(b); }
// 3. ganchos no combate (só na primeira vez)
if (!s.includes('expBattleChoices(choices,b,e,sealNow);')) {
  rep('f:()=>battleTalk()});', 'f:()=>{ soon(()=>expTalkMenu()); }});', 'menu de conversa');
  rep('    masterChoices(choices,b,e,sealNow);', '    expBattleChoices(choices,b,e,sealNow); masterChoices(choices,b,e,sealNow);', 'táticas');
  rep('    const fin=b.ctx.final;\n', '    const fin=b.ctx.final;\n    expBanter(b,e,h);\n', 'abertura');
  rep('+bonus+mBon(b)+', '+bonus+mBon(b)+expPMod(b)+', 'bônus do jogador');
  rep('-sab+(b.ctx.attack?eWsB(e):0)', '-sab-expEMod(b)+(b.ctx.attack?eWsB(e):0)', 'bônus do inimigo');
}
// 4. traduções no x1208.js
let X = fs.readFileSync(XF, 'utf8'); const i0 = X.indexOf('})({') + 3, i1 = X.lastIndexOf(');');
const T = JSON.parse(X.slice(i0, i1));
for (const [k, [en, pt, ja]] of Object.entries(TR)) { T.en[k] = en; T.pt[k] = pt; T.ja[k] = ja; }
X = X.slice(0, i0) + JSON.stringify(T) + X.slice(i1);
try { new Function(X.replace(/window/g, '({})')); } catch (e) { throw new Error('x1208.js: ' + e.message); }
const v = crypto.createHash('sha1').update(X).digest('hex').slice(0, 8);
s = s.replace(/x1208\.js\?v=[0-9a-f]+/, 'x1208.js?v=' + v);
// 5. sintaxe de todos os scripts
const re = /<script(?![^>]*src)([^>]*)>([\s\S]*?)<\/script>/g; let m, sb = 0;
while ((m = re.exec(s))) { if (/ld\+json/.test(m[1])) continue; try { new Function(m[2]); } catch (e) { sb++; console.log('script:', e.message); } }
if (sb) { console.log('EXP_BUILD_FAIL sintaxe'); process.exit(1); }
fs.writeFileSync(IDX, s); fs.writeFileSync(XF, X);
console.log(`EXP_BUILD_OK · ${Object.keys(TR).length} traduções · x1208 v=${v}`);
