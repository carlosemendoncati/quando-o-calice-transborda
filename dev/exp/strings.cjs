// Extrai literais com hangul de um arquivo JS: strings entre aspas simples e falas “...” dentro de template strings.
const fs = require('fs');
module.exports = function (file) {
  const s = fs.readFileSync(file, 'utf8'), out = new Set(), H = /[가-힣]/;
  const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const re = /'((?:[^'\\\n]|\\.)*)'/g; let m;
  while ((m = re.exec(code))) if (H.test(m[1])) out.add(m[1]);
  const tq = /`((?:[^`\\]|\\.)*)`/g;
  while ((m = tq.exec(code))) for (const p of m[1].split(/\$\{[^}]*\}/)) { const q = p.match(/“([^“”$]+)”/); if (q && H.test(q[1])) out.add(q[1]); }
  return [...out];
};
