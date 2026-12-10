// TRPW1209: cobertura de tradução do módulo pós-guerra (epílogo · desejos · diálogos · cartas · relíquias).
// Sem navegador: confere nos dicionários (pt · en · ja) cada frase fixa do módulo e,
// para cada frase montada com nome (template literal), se existe um molde com o mesmo esqueleto.
// uso: node dev/pwtr_test.js [--list]
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = R('public/index.html'), a = src.indexOf('  function pwEnsure(){'), b = src.indexOf('  const HOM_SW=');
assert.ok(a > 0 && b > a, 'âncoras do módulo pós-guerra');
const code = src.slice(a, b), H = /[가-힣]/;
const TR = JSON.parse(R('dev/v2/tr.json')), TPL = JSON.parse(R('dev/v2/tpl.json'));
const X = R('public/assets/i18n/x1208.js'), XT = JSON.parse(X.slice(X.indexOf('})({') + 3, X.lastIndexOf(');')));
const LANGS = ['pt', 'en', 'ja'], base = Object.fromEntries(LANGS.map(L => [L, R('public/assets/i18n/' + L + '.js')]));
const hasD = (L, k) => (TR[k] && TR[k][LANGS.indexOf(L) === 0 ? 1 : LANGS.indexOf(L) === 1 ? 0 : 2]) || (XT[L] && XT[L][k]) || base[L].includes(JSON.stringify(k) + ':');
// esqueleto: todo ${…} (com ou sem partícula) vira #, para comparar com os moldes {0~이}
const PJ = { '이': '이', '은': '은', '을': '을', '과': '과' };
function skel(t) {
  return t.replace(/\$\{([이은을과])\(([^{}]*?)\)\}/g, (_, j) => '#~' + PJ[j])
    .replace(/\$\{([^{}]+?)\}\$\{J\(\1,([이은을과])\)\}/g, (_, x, j) => '#~' + j)
    .replace(/\$\{([^{}]+?)\}\$\{RI\(\1\)\}/g, '#~이').replace(/\$\{([^{}]+?)\}\$\{RO\(\1\)\}/g, '#~을')
    .replace(/\$\{[^{}]*\}/g, '#').replace(/^\\n/, '').trim();
}
const tskel = k => k.replace(/\{\d*(~[가-힣]+)?\}/g, (_, j) => '#' + (j || '')).trim();
const tplHas = new Set(TPL.map(x => tskel(x[0])));
for (const L of LANGS) { const m = base[L].match(/I18N_(?:PT|EN|JA)_?T?[^=]*=\s*\{?/); }   // os moldes antigos vivem nos arquivos base: busca textual abaixo
const tplBase = s => LANGS.every(L => base[L].includes(JSON.stringify(s).slice(0, -1)));
// frases fixas: aspas simples/duplas com hangul, fora de concatenação (+ '…' +)
const miss = [], seen = new Set();
const lit = /'((?:[^'\\\n]|\\.)*)'/g; let m;
while ((m = lit.exec(code))) { const k = m[1].replace(/\\'/g, "'"); if (!H.test(k) || seen.has(k)) continue; seen.add(k);
  const pre = code.slice(Math.max(0, m.index - 3), m.index).trim(), post = code.slice(lit.lastIndex, lit.lastIndex + 3).trim();
  if (pre.endsWith('+') || post.startsWith('+')) continue;          // pedaço de frase montada: coberto pelo molde
  if (/^[\w$]+$/.test(k) || k.length < 2 || /^\w+ [가-힣]+ [가-힣]+ [가-힣]+\|/.test(k)) continue;   // tabela de dados (id traço traço traço|…)
  if (k === '그 겨울의 마스터를') continue;   // ramo de ${…}: a frase inteira está no dicionário
  if (k.includes('{N')) continue;                                    // nf(): vira frase com nome, coberta por molde
  if (/^(자유|명예|충성|연민|야망|광기|기품|과묵|냉소|쾌활|능청|질서|혼돈|중립|선|악|중용)$/.test(k)) continue;   // chaves de traço (traduzidas como palavra)
  const no = LANGS.filter(L => !hasD(L, k)); if (no.length) miss.push(['frase', k, no.join(',')]); }
// frases montadas: template literals com hangul
const tl = /`((?:[^`\\]|\\.)*)`/g;
while ((m = tl.exec(code))) { const t = m[1]; if (!H.test(t) || !t.includes('${')) continue;
  if (/\$\{[^}]*[?`]/.test(t)) continue;                             // ramificação dentro do ${…}: moldes por ramo
  const s = skel(t); if (seen.has('T' + s)) continue; seen.add('T' + s);
  if (!/#/.test(s)) { if (!LANGS.every(L => hasD(L, s))) miss.push(['frase', s, '']); continue; }
  if (tplHas.has(s)) continue;
  const k0 = s.replace(/#(~[가-힣]+)?/g, (_, j) => '{0' + (j || '') + '}');
  if (tplBase(k0)) continue;
  // moldes antigos (en/pt/ja) usam {0} {1}…: compara pelo esqueleto
  if (LANGS.every(L => { const re = new RegExp('\\["' + s.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/#(~[가-힣]+)?/g, (_, j) => j ? '(?:\\{\\d' + j + '\\}|\\{\\d\\}\\{\\d\\})' : '\\{\\d\\}') + '"'); return re.test(base[L]); })) continue;
  miss.push(['molde', s, '']); }
if (process.argv.includes('--list')) { miss.forEach(x => console.log(x.join(' | '))); }
console.log('módulo pós-guerra: frases fixas ' + [...seen].filter(x => x[0] !== 'T').length + ' · moldes ' + [...seen].filter(x => x[0] === 'T').length + ' · sem tradução ' + miss.length);
assert.strictEqual(miss.length, 0, 'sem tradução:\n' + miss.slice(0, 20).map(x => x.join(' | ')).join('\n'));
console.log('PWTR_TEST_OK');
