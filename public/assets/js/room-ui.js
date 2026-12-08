// Camada visual das salas (PvP / Guerra MP) na linguagem do front do jogo:
// paleta, fontes, molduras do lobby (--lbPL/--lbTG), .dlg/.sheet, .choice, .track, retratos em losango (.pf).
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const css = `
  /* ---- entradas no menu inicial (lobby etapa 2) ---- */
  #lb2 .l2-vs{order:6;display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #lb2 .l2-vs .vs-mi{position:relative;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;
    border:10px solid transparent!important;border-image:var(--lbPL) 14 fill / 14px / 0 stretch!important;background:none!important;
    border-radius:0!important;box-shadow:none!important;padding:2px 4px!important;color:var(--text);cursor:pointer;font-family:var(--lbF)}
  #lb2 .l2-vs .vs-mi svg{width:22px;height:22px;flex:none;color:#d8bd7c}
  #lb2 .l2-vs .vs-mi .t{flex:1;min-width:0;display:grid;line-height:1.35}
  #lb2 .l2-vs .vs-mi b{font-size:14.5px;font-weight:700;color:#e2c98e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #lb2 .l2-vs .vs-mi small{font-size:11px;color:#8f8878;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #lb2 .l2-vs .vs-mi .go{flex:none;font-size:18px;color:#d8bd7c}
  #lb2 .l2-vs .vs-mi:hover b{color:#f3e8cb;text-shadow:0 0 8px rgba(230,200,140,.45)}
  body.lb-wide #lb2 .l2-vs{grid-template-columns:none;gap:0}
  body.lb-wide #lb2 .l2-vs .vs-mi{border:0!important;border-image:none!important;padding:8px!important;border-bottom:1px solid rgba(196,164,104,.13)!important;font-size:16px}
  body.lb-wide #lb2 .l2-vs .vs-mi:hover{background:linear-gradient(90deg,rgba(216,189,124,.14),rgba(216,189,124,0))!important;box-shadow:inset 2px 0 0 #d8bd7c!important}
  body.lb-wide #lb2 .l2-vs .vs-mi b{font-size:16px;font-weight:400;color:#e4dccb}
  body.lb-wide #lb2 .l2-vs .vs-mi small{display:none}
  body.lb-wide #lb2 .l2-vs .vs-mi .go{display:none}
  @media (max-height:760px){body.lb-wide #lb2 .l2-vs .vs-mi{padding:3px 6px!important;font-size:14px}body.lb-wide #lb2 .l2-vs .vs-mi b{font-size:14px}}
  /* fallback sem lobby novo: botões dentro do .setup */
  .vs-setup-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  /* ---- painel da sala ---- */
  .dlg.vs-dlg{z-index:70}
  .sheet.vs-sheet{max-width:780px}
  .vs-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:4px}
  .vs-head .vs-tt{flex:1;min-width:0}
  .vs-head h2{font-family:var(--f-display);font-size:27px;line-height:1.2}
  .vs-head h2 em{font-style:normal;color:var(--gold)}
  .vs-sub{margin:4px 0 0;font-family:var(--f-story);font-size:13.5px;color:var(--dim)}
  .vs-x{flex:none;width:36px;height:36px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--dim);font-size:14px;cursor:pointer}
  .vs-x:hover{color:var(--text);border-color:var(--gold)}
  .vs-form{display:grid;gap:12px;margin-top:16px}
  .vs-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @media (max-width:560px){.vs-grid2{grid-template-columns:1fr}}
  .vs-field{display:grid;gap:6px}
  .vs-field label{font-size:12.5px;letter-spacing:.06em;color:var(--dim)}
  .vs-field input,.vs-field select{box-sizing:border-box;width:100%;background:var(--ink);border:1px solid var(--line);border-radius:var(--r);padding:11px 12px;color:var(--text);font:inherit;font-size:15px}
  .vs-field input:focus,.vs-field select:focus{border-color:var(--gold);outline:none}
  .vs-hero{display:flex;align-items:center;gap:12px}
  .vs-hero .pf{--s:56px}
  .vs-hero .vs-hn{font-family:var(--f-display);font-size:19px;line-height:1.25}
  .vs-hero .vs-hc{font-size:12.5px;color:var(--dim)}
  .vs-join{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
  .vs-join input{text-transform:uppercase;letter-spacing:.35em;font-family:var(--f-mono);text-align:center}
  .vs-or{display:flex;align-items:center;gap:12px;color:var(--faint);font-size:12px;letter-spacing:.14em}
  .vs-or::before,.vs-or::after{content:'';flex:1;height:1px;background:var(--line)}
  .vs-err{display:none;border-left:3px solid var(--seal);background:rgba(192,58,69,.10);color:#f0a2a8;border-radius:4px;padding:8px 12px;font-size:13.5px}
  .vs-err.on{display:block}
  .vs-room{margin-top:18px;border-top:1px solid var(--line);padding-top:16px}
  .vs-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
  .vs-code{font-family:var(--f-mono);font-size:24px;letter-spacing:.3em;color:var(--gold2)}
  .vs-copy{border:1px solid rgba(201,164,92,.45);background:transparent;color:var(--gold2);border-radius:999px;padding:4px 12px;font-size:12.5px;cursor:pointer}
  .vs-copy:hover{border-color:var(--gold)}
  .vs-phase{margin-left:auto}
  .vs-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
  .vs-cards.duel{grid-template-columns:1fr auto 1fr;align-items:stretch}
  .vs-vs{align-self:center;font-family:var(--f-display);font-size:20px;color:var(--seal)}
  @media (max-width:560px){.vs-cards.duel{grid-template-columns:1fr}.vs-vs{justify-self:center}}
  .vs-card{background:var(--panel2);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;display:grid;gap:8px;align-content:start}
  .vs-card.me{border-color:var(--gold)}
  .vs-card.foe{border-color:rgba(192,58,69,.55)}
  .vs-card.out{opacity:.45}
  .vs-card.empty{border-style:dashed;place-items:center;color:var(--faint);font-family:var(--f-story);min-height:120px}
  .vs-phd{display:flex;align-items:center;gap:11px;min-width:0}
  .vs-phd .pf{--s:52px}
  .vs-phd>div{min-width:0;flex:1}
  .vs-pn{font-family:var(--f-display);font-size:18px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vs-ph{font-size:12.5px;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vs-tags{display:flex;flex-wrap:wrap;gap:4px}
  .vs-bar{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:center;gap:9px;font-size:12.5px}
  .vs-bar .lb{color:var(--dim)}
  .vs-bar .v{font-family:var(--f-mono);font-size:12px;color:var(--text)}
  .vs-seals{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--dim)}
  .vs-seals .dots i{width:8px;height:8px}
  .vs-stats{font-size:12px;color:var(--dim)}
  .vs-acts{margin-top:16px}
  .vs-acts .choices{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
  .vs-note{font-family:var(--f-story);font-size:15px;color:var(--dim);margin:0}
  .vs-note b{color:var(--gold2);font-weight:400}
  .vs-log{margin-top:18px;border-top:1px solid var(--line);padding-top:10px;max-height:190px;overflow:auto;overscroll-behavior:contain}
  .vs-log h3{font-size:11.5px;letter-spacing:.14em;color:var(--dim);margin-bottom:6px}
  .vs-log .entry{grid-template-columns:14px minmax(0,1fr);padding:5px 0;font-size:14.5px}
  .vs-log .entry .t{color:var(--gold)}
  .vs-busy{opacity:.55;pointer-events:none}
  @media (prefers-reduced-motion:reduce){.sheet.vs-sheet{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICONS = {
    pvp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l11 11M20 4L9 15M14 20l-3.5-3.5M10 20l3.5-3.5M5 15l-1.5 4L7.5 17.5M19 15l1.5 4L16.5 17.5"/></svg>',
    mp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8"/></svg>',
  };

  // Entradas nativas do menu inicial; sem lobby novo, cai para o .setup clássico.
  function mountMenu(items) {
    const inLb = document.querySelector('#lb2 .l2-in');
    if (inLb) {
      const row = document.createElement('div'); row.className = 'l2-vs';
      row.innerHTML = items.map(it =>
        `<button type="button" class="vs-mi" data-vs="${esc(it.key)}">${ICONS[it.key] || ''}<span class="t"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span><span class="go" aria-hidden="true">›</span></button>`).join('');
      const menu = inLb.querySelector('.l2-menu');
      if (menu) menu.after(row); else inLb.appendChild(row);
      row.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => items.find(i => i.key === b.dataset.vs).open());
      return row;
    }
    const setup = document.querySelector('#intro .setup');
    if (setup) {
      const row = document.createElement('div'); row.className = 'vs-setup-row';
      row.innerHTML = items.map(it => `<button type="button" class="btn" data-vs="${esc(it.key)}">${esc(it.title)}</button>`).join('');
      setup.appendChild(row);
      row.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => items.find(i => i.key === b.dataset.vs).open());
      return row;
    }
    return null;
  }

  // Diálogo no padrão do jogo (.dlg + .sheet), fecha no véu/Esc/botão.
  function dialog(id, eyebrow, titleHtml, sub, onClose) {
    let el = document.getElementById(id);
    if (el) { el.classList.remove('hidden'); return el; }
    el = document.createElement('div');
    el.id = id; el.className = 'dlg vs-dlg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="sheet war vs-sheet">
      <div class="vs-head"><div class="vs-tt"><div class="eyebrow">${esc(eyebrow)}</div><h2>${titleHtml}</h2>
      ${sub ? `<p class="vs-sub">${esc(sub)}</p>` : ''}</div>
      <button type="button" class="vs-x" aria-label="Fechar">✕</button></div>
      <div class="vs-err" role="alert"></div>
      <div class="vs-content"></div></div>`;
    document.body.appendChild(el);
    const close = () => { el.classList.add('hidden'); if (onClose) onClose(); };
    el.querySelector('.vs-x').onclick = close;
    el.addEventListener('click', e => { if (e.target === el) close(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    el._close = close;
    return el;
  }

  function showError(el, msg) {
    const e = el && el.querySelector('.vs-err'); if (!e) return;
    e.textContent = msg || ''; e.classList.toggle('on', !!msg);
  }

  const portrait = (hero, foe) =>
    `<span class="pf art${foe ? ' foe' : ''}" aria-hidden="true"><i style="--img:url(assets/portraits/${esc(hero)}.webp)"></i></span>`;

  function bar(label, val, max, cls) {
    const pct = max > 0 ? Math.max(0, Math.min(100, Math.round(val / max * 100))) : 0;
    return `<div class="vs-bar"><span class="lb">${label}</span><span class="track ${cls}"><i style="width:${pct}%"></i></span><span class="v">${Math.max(0, Math.round(val))}/${max}</span></div>`;
  }

  function playerCard(p, o) {
    o = o || {};
    if (!p) return '<div class="vs-card empty">Aguardando jogador…</div>';
    const tags = [];
    if (o.me) tags.push('<span class="chip">você</span>');
    if (o.host) tags.push('<span class="chip">host</span>');
    if (p.npc) tags.push('<span class="chip">NPC</span>');
    if (o.acted) tags.push('<span class="chip">✔ agiu</span>');
    if (!p.alive) tags.push('<span class="chip war">caído</span>');
    const seals = [0, 1, 2].map(i => `<i class="${i < (p.seals || 0) ? 'on' : ''}"></i>`).join('');
    return `<div class="vs-card${o.me ? ' me' : o.foe ? ' foe' : ''}${p.alive ? '' : ' out'}">
      <div class="vs-phd">${portrait(p.hero, o.foe)}<div>
        <div class="vs-pn">${esc(p.name)}</div>
        <div class="vs-ph">${esc(p.heroName)} · ${esc(p.cls)}</div>
      </div>${tags.length ? `<div class="vs-tags">${tags.join('')}</div>` : ''}</div>
      ${bar('HP', p.hp, p.maxHp, 'hp')}
      ${bar('Mana', p.mana, 100, 'mana')}
      <div class="vs-seals"><span>Selos</span><span class="dots">${seals}</span>${o.stats ? `<span class="vs-stats">${esc(o.stats)}</span>` : ''}</div>
    </div>`;
  }

  function roomMeta(code, phaseLabel, online) {
    return `<div class="vs-meta"><span class="eyebrow">Sala</span><span class="vs-code">${esc(code)}</span>
      <button type="button" class="vs-copy" data-copy="${esc(code)}">copiar código</button>
      ${online ? '' : '<span class="chip">modo local (abas)</span>'}
      <span class="chip war vs-phase">${esc(phaseLabel)}</span></div>`;
  }

  function wireCopy(root) {
    const b = root.querySelector('[data-copy]'); if (!b) return;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'copiado ✔'; }
      catch { b.textContent = b.dataset.copy; }
      setTimeout(() => { b.textContent = 'copiar código'; }, 1600);
    };
  }

  function logHtml(log, n) {
    const lines = (log || []).slice(-(n || 30));
    if (!lines.length) return '';
    return `<div class="vs-log"><h3>Registro da sala</h3>${lines.map(l =>
      `<div class="entry"><span class="t">✦</span><span class="b">${esc(l)}</span></div>`).join('')}</div>`;
  }

  // Formulário criar/entrar compartilhado (nome + Servo com retrato).
  function setupForm(prefix, heroes, heroOptions) {
    return `<div class="vs-form">
      <div class="vs-grid2">
        <div class="vs-field"><label for="${prefix}Name">Seu nome de Mestre</label>
          <input id="${prefix}Name" value="Kadu" maxlength="24" autocomplete="off"></div>
        <div class="vs-field"><label for="${prefix}Hero">Servo</label>
          <select id="${prefix}Hero">${heroOptions}</select></div>
      </div>
      <div class="vs-hero" id="${prefix}Preview"></div>
      <button type="button" class="btn primary" id="${prefix}Create">Criar sala</button>
      <div class="vs-or">ou entre com o código do host</div>
      <div class="vs-join"><input id="${prefix}Code" placeholder="CÓDIGO" maxlength="6" autocomplete="off" autocapitalize="characters">
        <button type="button" class="btn" id="${prefix}Join">Entrar</button></div>
    </div><div class="vs-room" id="${prefix}Body"></div>`;
  }

  function wirePreview(prefix) {
    const sel = document.getElementById(prefix + 'Hero'), box = document.getElementById(prefix + 'Preview');
    if (!sel || !box) return;
    const upd = () => {
      const o = sel.options[sel.selectedIndex]; if (!o) { box.innerHTML = ''; return; }
      box.innerHTML = `${portrait(sel.value)}<div><div class="vs-hn">${esc(o.dataset.name)}</div>
        <div class="vs-hc">${esc(o.dataset.cls)} · poder ${esc(o.dataset.power)}</div></div>`;
    };
    sel.onchange = upd; upd();
  }

  window.RoomUI = { esc, mountMenu, dialog, showError, portrait, playerCard, roomMeta, wireCopy, logHtml, setupForm, wirePreview };
})();
