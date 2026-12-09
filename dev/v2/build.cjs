// V2_1210: Iori (Saber), retrato procedural + criador, Dossiê (ficha · conexões · relações), duelo em atos.
// node dev/v2/build.cjs [--list]  — valida sintaxe e traduções antes de gravar qualquer coisa. --list mostra o que falta traduzir.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '../..'), IDX = path.join(ROOT, 'public/index.html'), XF = path.join(ROOT, 'public/assets/i18n/x1208.js');
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
let bad = 0; const err = m => { bad++; console.log('ERRO', m); };
const sim = rd('sim.js').trim().replace('/* V2_1210:SIM:END */', () => ['city.js', 'master.js', 'geas.js', 'heir.js', 'foe.js', 'veil.js', 'deduce.js', 'bond.js', 'prep.js'].map(f => rd(f).trim()).join('\n') + '\n/* V2_1210:SIM:END */'), ui = rd('ui.js').trim(), css = rd('ui.css'), hero = JSON.parse(rd('hero.json'));
try { new Function(sim); } catch (e) { err('sim.js: ' + e.message); }
try { new Function('const V2_CSS="";' + ui); } catch (e) { err('ui.js: ' + e.message); }

// textos com hangul: aspas simples, aspas duplas (com escapes) e falas “...” em template strings
function hangul(src) {
  const out = new Set(), H = /[가-힣]/, code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  let m; const sq = /'((?:[^'\\\n]|\\.)*)'/g, dq = /"((?:[^"\\\n]|\\.)*)"/g;
  while ((m = sq.exec(code))) if (H.test(m[1])) out.add(m[1].replace(/\\'/g, "'"));
  while ((m = dq.exec(code))) if (H.test(m[1])) { try { out.add(JSON.parse('"' + m[1] + '"')); } catch (e) { out.add(m[1]); } }
  return [...out];
}
const heroStr = []; (function walk(v) { if (typeof v === 'string') { if (/[가-힣]/.test(v)) heroStr.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(hero);
const TR = JSON.parse(rd('tr.json'));
for (const [k, v] of Object.entries(TR)) if (!Array.isArray(v) || v.length !== 3 || v.some(x => typeof x !== 'string' || !x.trim() || /[가-힣]/.test(x))) err('tradução incompleta: ' + k);
const base = ['en', 'pt', 'ja'].map(L => fs.readFileSync(path.join(ROOT, 'public/assets/i18n', L + '.js'), 'utf8'));
let X = fs.readFileSync(XF, 'utf8'); const i0 = X.indexOf('})({') + 3, i1 = X.lastIndexOf(');'); const XT = JSON.parse(X.slice(i0, i1));
const has = k => TR[k] || (XT.en[k] && XT.pt[k] && XT.ja[k]) || base.every(t => t.includes(JSON.stringify(k) + ':'));
// valores de código (chaves de tabela, comparação), nunca exibidos sozinhos
const CODE = new Set(['제', '일', '대', '밤', '낮', 'reunion', '다시.', "${E(T('닫기'))}"]);
const SKIPRE = /^(VOICE|HLINE|HDAY|TALKX|WEAK|LASTW|ARTX|SK|SKX|NPR|HX|FAME|EDGE|HAL|LAND_D|RX_G|ALT_POOL|PW_WISH_DATA|WISH_EV|KG_SV|TOUR_EP|PAIRV)$/;
const keysOnly = new Set(['동아시아', '검호 전승', '일본', '교토']);
const miss = [...new Set([...hangul(sim), ...hangul(ui), ...heroStr])].filter(k => !CODE.has(k) && !keysOnly.has(k) && !SKIPRE.test(k) && !has(k));
if (process.argv.includes('--list')) { console.log(JSON.stringify(miss, null, 1)); console.log(miss.length, 'sem tradução'); process.exit(0); }
miss.forEach(k => err('sem tradução: ' + k));
if (bad) { console.log('V2_BUILD_FAIL', bad); process.exit(1); }

let s = fs.readFileSync(IDX, 'utf8');
const rep = (a, b, label) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' ocorrências'); s = s.replace(a, () => b); };
// 1. Iori no elenco (logo depois de Yamato Takeru)
if (!s.includes('{"id": "iori",')) { const a = s.indexOf('    {"id": "yamatotakeru",'), b = s.indexOf('\n', a); if (a < 0) throw new Error('âncora yamatotakeru'); s = s.slice(0, b + 1) + '    ' + JSON.stringify(hero).replace(/":/g, '": ').replace(/,"/g, ', "') + ',\n' + s.slice(b + 1); }
// 2. dados do Iori no motor
if (s.includes('/* V2_1210:SIM:START')) s = s.replace(/\/\* V2_1210:SIM:START[\s\S]*?\/\* V2_1210:SIM:END \*\//, () => sim);
else rep('  function altSeraphHome(){', '  ' + sim + '\n  function altSeraphHome(){', 'âncora sim');
// API da cidade (ideias 1+2)
if (!s.includes('city:{view:()=>S?cityView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    city:{view:()=>S?cityView():null,patrol:i=>{ if(S&&S.war) cityPatrol(i); },map:()=>S?cmap():null},\n    master:{view:()=>S?masterView():null},\n    geas:{view:()=>S?geasView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api cidade');
if (!s.includes('heir:{view:()=>heirView()')) rep('    duelStart:c=>duelStart(c||{}),', '    heir:{view:()=>heirView(),offer:()=>heirOffer()},\n    duelStart:c=>duelStart(c||{}),', 'âncora api herdeiro');
if (!s.includes('foe:{view:()=>foeView()')) rep('    duelStart:c=>duelStart(c||{}),', '    foe:{view:()=>foeView()},\n    duelStart:c=>duelStart(c||{}),', 'âncora api inimigos');
if (!s.includes('veil:{view:()=>S?veilView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    veil:{view:()=>S?veilView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api véu');
if (!s.includes('deduce:{view:()=>S?deduceView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    deduce:{view:()=>S?deduceView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api dedução');
if (!s.includes('bond:{view:()=>S?bondView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    bond:{view:()=>S?bondView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api vínculo');
if (!s.includes('prep:{view:()=>S?prepView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    prep:{view:()=>S?prepView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api preparação');
// segNewLife (replay do servidor) precisa receber o herdeiro também
if (!s.includes('bond: opts.bond || null, heir: opts.heir || null')) rep('bond: opts.bond || null, moon:', 'bond: opts.bond || null, heir: opts.heir || null, moon:', 'âncora segNewLife');
if (!s.includes('geas:{view:()=>S?geasView():null')) rep('    duelStart:c=>duelStart(c||{}),', '    master:{view:()=>S?masterView():null},\n    geas:{view:()=>S?geasView():null},\n    duelStart:c=>duelStart(c||{}),', 'âncora api mestre/geas');
// 3. interface (retrato, criador, Dossiê, duelo) no script da interface, depois do módulo Birth
const uiBlock = ui.replace('/* V2_1210:UI:START', '/* V2_1210:UI:START') .replace(/^(\/\* V2_1210:UI:START[^\n]*\n)/, (m) => m + 'const V2_CSS=' + JSON.stringify(css.replace('/*DUEL*/', '')) + ';\n');
if (s.includes('/* V2_1210:UI:START')) s = s.replace(/\/\* V2_1210:UI:START[\s\S]*?\/\* V2_1210:UI:END \*\//, () => uiBlock);
else rep('/* MPWAR1208: nascer pela Guerra Fiel', uiBlock + '\n/* MPWAR1208: nascer pela Guerra Fiel', 'âncora ui');
// 4. traduções
for (const [k, [en, pt, ja]] of Object.entries(TR)) { XT.en[k] = en; XT.pt[k] = pt; XT.ja[k] = ja; }
const TPL = JSON.parse(rd('tpl.json')); XT.tpl = { en: TPL.map(x => [x[0], x[1]]), pt: TPL.map(x => [x[0], x[2]]), ja: TPL.map(x => [x[0], x[3]]) };
X = X.slice(0, i0) + JSON.stringify(XT) + X.slice(i1);
if (!X.includes('X.tpl')) X = X.replace('if(w.I18N_PT&&w.I18N_PT.d) Object.assign(w.I18N_PT.d,X.pt);', 'if(w.I18N_PT&&w.I18N_PT.d) Object.assign(w.I18N_PT.d,X.pt); if(X.tpl){ if(w.I18N_EN_T) w.I18N_EN_T.push.apply(w.I18N_EN_T,X.tpl.en); if(w.I18N_JA_T) w.I18N_JA_T.push.apply(w.I18N_JA_T,X.tpl.ja); if(w.I18N_PT&&w.I18N_PT.t) w.I18N_PT.t.push.apply(w.I18N_PT.t,X.tpl.pt); }');
if (!X.includes('X.tpl')) throw new Error('âncora do carregador x1208');
try { new Function(X.replace(/window/g, '({})')); } catch (e) { throw new Error('x1208.js: ' + e.message); }
const v = crypto.createHash('sha1').update(X).digest('hex').slice(0, 8);
s = s.replace(/x1208\.js\?v=[0-9a-f]+/, 'x1208.js?v=' + v);
// 5. sintaxe de todos os scripts
const re = /<script(?![^>]*src)([^>]*)>([\s\S]*?)<\/script>/g; let m, sb = 0;
while ((m = re.exec(s))) { if (/ld\+json/.test(m[1])) continue; try { new Function(m[2]); } catch (e) { sb++; console.log('script:', e.message); } }
if (sb) { console.log('V2_BUILD_FAIL sintaxe'); process.exit(1); }
fs.writeFileSync(IDX, s); fs.writeFileSync(XF, X);
console.log(`V2_BUILD_OK · ${Object.keys(TR).length} traduções · x1208 v=${v}`);
