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
  .vs-form{display:grid;gap:12px;margin-top:16px}.vs-form[hidden]{display:none}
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
  .vs-leave{margin-left:6px}
  /* ---- animações ---- */
  #lb2 .l2-vs .vs-mi{animation:vsIn .6s cubic-bezier(.2,.8,.2,1) both}
  #lb2 .l2-vs .vs-mi+.vs-mi{animation-delay:.08s}
  #lb2 .l2-vs .vs-mi svg{transition:transform .5s cubic-bezier(.2,.8,.2,1),filter .3s}
  #lb2 .l2-vs .vs-mi:hover svg{transform:rotate(-12deg) scale(1.12);filter:drop-shadow(0 0 6px rgba(230,200,140,.6))}
  #lb2 .l2-vs .vs-mi .go{transition:transform .25s}
  #lb2 .l2-vs .vs-mi:hover .go{transform:translateX(3px)}
  @keyframes vsIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}
  .vs-card{position:relative;transition:border-color .4s,opacity .4s,filter .6s}
  .vs-card.vs-in{animation:vsIn .5s cubic-bezier(.2,.8,.2,1) both}
  .vs-card.out{filter:grayscale(.85)}
  @keyframes vsHit{0%,100%{transform:none}20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
  @keyframes vsFlash{from{background-color:rgba(192,58,69,.30)}to{background-color:var(--panel2)}}
  .vs-card.vs-hit{animation:vsHit .45s ease,vsFlash .8s ease-out}
  @keyframes vsHeal{0%,100%{box-shadow:0 0 0 0 rgba(120,200,140,0)}30%{box-shadow:0 0 20px 2px rgba(120,200,140,.45)}}
  .vs-card.vs-heal{animation:vsHeal 1s ease-out}
  .vs-float{position:absolute;right:14px;top:8px;z-index:2;font-family:var(--f-mono);font-size:21px;font-weight:700;pointer-events:none;
    text-shadow:0 2px 8px rgba(0,0,0,.7);animation:vsFloat 1.4s cubic-bezier(.2,.7,.3,1) forwards}
  .vs-float.dmg{color:#ff7a84}.vs-float.heal{color:#8fe0a4}.vs-float.big{font-size:28px}
  @keyframes vsFloat{0%{opacity:0;transform:translateY(8px) scale(.6)}15%{opacity:1;transform:translateY(-4px) scale(1.2)}100%{opacity:0;transform:translateY(-42px) scale(1)}}
  .vs-card.vs-fall{animation:vsFall 1.1s ease both}
  @keyframes vsFall{0%{filter:none;opacity:1;transform:none}35%{filter:brightness(2) saturate(0);transform:scale(1.02)}100%{filter:grayscale(1);opacity:.45;transform:translateY(3px)}}
  .vs-card.vs-win{border-color:var(--gold);animation:vsWin 2.4s ease-in-out infinite}
  @keyframes vsWin{0%,100%{box-shadow:0 0 0 1px rgba(230,190,110,.3),0 0 14px rgba(230,190,110,.12)}50%{box-shadow:0 0 0 1px rgba(230,190,110,.75),0 0 34px rgba(230,190,110,.38)}}
  .vs-spark{position:absolute;left:50%;top:42%;width:6px;height:6px;border-radius:50%;background:#f3d892;box-shadow:0 0 8px #f3d892;
    pointer-events:none;z-index:3;animation:vsSpark 1.2s cubic-bezier(.1,.7,.3,1) forwards;animation-delay:var(--d,0s)}
  @keyframes vsSpark{from{opacity:1;transform:translate(-50%,-50%) scale(1)}to{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.2)}}
  .vs-vs{animation:vsPulse 2.6s ease-in-out infinite}
  @keyframes vsPulse{0%,100%{text-shadow:0 0 0 rgba(192,58,69,0);transform:scale(1)}50%{text-shadow:0 0 16px rgba(192,58,69,.75);transform:scale(1.14)}}
  .vs-code span{display:inline-block}
  .vs-code.vs-reveal span{animation:vsDrop .55s cubic-bezier(.2,.8,.3,1.25) both;animation-delay:calc(var(--i) * 70ms)}
  @keyframes vsDrop{from{opacity:0;transform:translateY(-16px) rotateX(75deg)}to{opacity:1;transform:none}}
  .vs-log .entry.vs-new{animation:vsLog .45s ease both}
  @keyframes vsLog{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
  .vs-wait::after{content:'';display:inline-block;width:1.2em;text-align:left;animation:vsDots 1.4s steps(1,end) infinite}
  @keyframes vsDots{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}
  .chip.vs-net{border-color:rgba(192,58,69,.6);color:#f0a2a8;animation:vsBlink 1.2s ease-in-out infinite}
  @keyframes vsBlink{50%{opacity:.45}}
  .choice.vs-picked{animation:vsPick .5s ease}
  @keyframes vsPick{30%{transform:scale(.96);box-shadow:0 0 0 2px var(--gold)}}
  .vs-banner{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:80}
  .vs-banner b{font-family:var(--f-display);font-weight:400;font-size:clamp(24px,5.5vw,44px);letter-spacing:.12em;color:var(--gold2);
    padding:14px 70px;text-align:center;background:linear-gradient(90deg,transparent,rgba(10,8,14,.9) 18%,rgba(10,8,14,.9) 82%,transparent);
    border-top:1px solid rgba(201,164,92,.5);border-bottom:1px solid rgba(201,164,92,.5);text-shadow:0 0 18px rgba(230,190,110,.45);
    animation:vsBanner 2s cubic-bezier(.2,.8,.2,1) forwards}
  .vs-banner b small{display:block;font-family:var(--f-story);font-size:14px;letter-spacing:.06em;color:var(--dim);margin-top:4px}
  .vs-banner.lose b{color:#f0a2a8;border-color:rgba(192,58,69,.55);text-shadow:0 0 18px rgba(192,58,69,.5)}
  @keyframes vsBanner{0%{opacity:0;transform:scaleX(.25)}16%{opacity:1;transform:scaleX(1)}78%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-12px)}}
  @media (prefers-reduced-motion:reduce){.sheet.vs-sheet,#lb2 .l2-vs .vs-mi,.vs-card.vs-in,.vs-card.vs-hit,.vs-card.vs-heal,.vs-card.vs-fall,.vs-card.vs-win,
    .vs-vs,.vs-code.vs-reveal span,.vs-log .entry.vs-new,.chip.vs-net,.choice.vs-picked{animation:none}
    .vs-wait::after{animation:none;content:'…'}.vs-float,.vs-spark,.vs-banner{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICONS = {
    mpw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10l-1.5 7a3.5 3.5 0 0 1-7 0z"/><path d="M12 13.5V18M8.5 21h7M9.5 18h5"/><circle cx="4" cy="8" r="1.3"/><circle cx="20" cy="8" r="1.3"/></svg>',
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
    if (el) { el.classList.remove('hidden'); focusSheet(el); return el; }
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
    focusSheet(el);
    return el;
  }
  function focusSheet(el) {
    const sh = el.querySelector('.vs-sheet'); if (!sh) return;
    sh.tabIndex = -1; requestAnimationFrame(() => { try { sh.focus({ preventScroll: true }); } catch (e) {} });
  }

  function showError(el, msg) {
    const e = el && el.querySelector('.vs-err'); if (!e) return;
    e.textContent = msg || ''; e.classList.toggle('on', !!msg);
  }

  const portrait = (hero, foe) =>
    `<span class="pf art${foe ? ' foe' : ''}" aria-hidden="true"><i style="--img:url(assets/portraits/${esc(hero)}.webp)"></i></span>`;

  function bar(label, val, max, cls) {
    const pct = max > 0 ? Math.max(0, Math.min(100, Math.round(val / max * 100))) : 0;
    return `<div class="vs-bar"><span class="lb">${label}</span><span class="track ${cls}" data-k="${cls}"><i style="width:${pct}%"></i></span><span class="v">${Math.max(0, Math.round(val))}/${max}</span></div>`;
  }

  function playerCard(p, o) {
    o = o || {};
    if (!p) return '<div class="vs-card empty">Aguardando jogador…</div>';
    const tags = [];
    if (o.me) tags.push('<span class="chip">você</span>');
    if (o.host) tags.push('<span class="chip">host</span>');
    if (p.npc) tags.push('<span class="chip">NPC</span>');
    if (o.acted) tags.push('<span class="chip">✔ agiu</span>');
    const down = p.alive === false || p.hp <= 0;
    if (down) tags.push('<span class="chip war">caído</span>');
    const seals = [0, 1, 2].map(i => `<i class="${i < (p.seals || 0) ? 'on' : ''}"></i>`).join('');
    return `<div class="vs-card${o.me ? ' me' : o.foe ? ' foe' : ''}${down ? ' out' : ''}${o.win ? ' vs-win' : ''}" data-pid="${esc(p.id)}">
      <div class="vs-phd">${portrait(p.hero, o.foe)}<div>
        <div class="vs-pn">${esc(p.name)}</div>
        <div class="vs-ph">${esc(p.heroName)} · ${esc(p.cls)}</div>
      </div>${tags.length ? `<div class="vs-tags">${tags.join('')}</div>` : ''}</div>
      ${bar('HP', p.hp, p.maxHp, 'hp')}
      ${bar('Mana', p.mana, 100, 'mana')}
      <div class="vs-seals"><span>Selos</span><span class="dots">${seals}</span>${o.stats ? `<span class="vs-stats">${esc(o.stats)}</span>` : ''}</div>
    </div>`;
  }

  function roomMeta(code, phaseLabel, online, net) {
    const letters = String(code || '').split('').map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('');
    return `<div class="vs-meta"><span class="eyebrow">Sala</span><span class="vs-code" aria-label="${esc(code)}">${letters}</span>
      <button type="button" class="vs-copy" data-copy="${esc(code)}">copiar código</button>
      ${online ? '' : '<span class="chip">modo local (abas)</span>'}
      ${net === false ? '<span class="chip vs-net">reconectando…</span>' : ''}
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
          <input id="${prefix}Name" value="${esc(savedName())}" placeholder="Mestre" maxlength="24" autocomplete="off"></div>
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

  const NAME_KEY = 'cupnight.vs.name';
  function savedName() { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } }
  function saveName(n) { try { if (n) localStorage.setItem(NAME_KEY, n); } catch (e) {} }

  const ERR = {
    room_not_found: 'Sala não encontrada. Confira o código.', room_closed: 'A sala já foi fechada pelo host.',
    room_full: 'A sala está cheia.', already_in: 'Você já está nesta sala.', bad_id: 'Algo deu errado ao entrar. Recarregue e tente de novo.',
    bad_token: 'Sua sessão nesta sala expirou. Entre de novo.', not_host: 'Só o host pode fazer isso.',
    need_2_players: 'É preciso pelo menos 2 jogadores.', no_mana: 'Mana insuficiente.', no_seals: 'Sem Selos de Comando.',
    bad_target: 'Escolha um alvo válido.', already_acted: 'Você já agiu neste turno.', spectator: 'Você é espectador nesta fase.',
    slow_down: 'Muitas ações seguidas. Espere um instante.', busy: 'A sala está ocupada. Tente de novo.',
    offline: 'Sem conexão com o servidor. Tentando de novo…',
    left_behind: 'A guerra começou sem você. Esta vida segue sozinha.', not_started: 'A sala ainda não começou.',
    gate_mismatch: 'Sua partida ficou fora de compasso com a sala. Tentando de novo…', nothing_to_force: 'Ninguém está esperando agora.',
    bad_report: 'Relatório inválido.', not_in_room: 'Você não está nesta sala.', not_open: 'A sala já começou.',
  };
  const errMsg = e => ERR[e] || ('Não deu certo (' + (e || 'erro') + '). Tente de novo.');

  // ---------------------------------------------------------------------------
  // Cliente de sala compartilhado (PvP e MP).
  // - Decide online/local só ao criar/entrar; uma falha de rede no meio da partida
  //   não joga mais a sala para o modo local (antes isso "sumia" com a sala).
  // - Polling encadeado (sem requisições sobrepostas), com recuo em falhas,
  //   pausa em aba oculta e parada quando a partida termina.
  // - Sessão (código + token) guardada em sessionStorage: recarregar a página volta à sala.
  // - Modo local reage ao evento 'storage' (a outra aba atualiza na hora).
  // ---------------------------------------------------------------------------
  function client(o) {
    const kind = o.kind, SES = 'cupnight.' + kind + '.session', LS = 'cupnight.' + kind + '.rooms';
    const myId = (() => { let id = sessionStorage.getItem('cupnight.' + kind + '.id'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cupnight.' + kind + '.id', id); } return id; })();
    let room = null, token = null, mode = null, timer = null, fails = 0, running = false, busy = false, net = true;
    const lsLoad = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } };
    const lsSave = r => {
      const all = lsLoad(), now = Date.now(); all[r.code] = r;
      for (const k in all) if (now - (all[k].created || 0) > 3 * 864e5) delete all[k]; // limpa salas locais velhas
      localStorage.setItem(LS, JSON.stringify(all));
    };
    const saveSes = () => { try { room ? sessionStorage.setItem(SES, JSON.stringify({ code: room.code, token, mode })) : sessionStorage.removeItem(SES); } catch (e) {} };
    const newCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');

    function localApi(op, body) {
      const C = o.core();
      if (op === 'create') {
        const code = newCode(), tk = 'local-' + Math.random().toString(36).slice(2);
        const r = o.local.create(C, code, myId, tk, body, Math.floor(Math.random() * 1e9));
        lsSave(r); return { ok: true, code, token: tk, room: C.view(r, myId), local: true };
      }
      const code = String(body && body.code || '').toUpperCase(), r = lsLoad()[code];
      if (!r) return { ok: false, error: 'room_not_found' };
      if (op === 'state') { if (o.local.tick && o.local.tick(C, r)) lsSave(r); return { ok: true, room: C.view(r, myId, o.watch && o.watch()), local: true }; }
      if (op === 'join') {
        const tk = 'local-' + Math.random().toString(36).slice(2), x = C.joinRoom(r, myId, tk, body.player);
        if (x.error) return { ok: false, error: x.error };
        lsSave(r); return { ok: true, code, token: tk, room: C.view(r, myId), local: true };
      }
      const x = o.local.op(C, r, op, myId, body);
      if (!x || x.error) return { ok: false, error: x ? x.error : 'bad_op' };
      lsSave(r); return { ok: true, room: C.view(r, myId, o.watch && o.watch()), local: true };
    }
    async function api(op, body) {
      const entering = !room && (op === 'create' || op === 'join');
      if (mode === 'local') return localApi(op, body);
      const st = op === 'state';
      let res, data = null;
      try {
        res = await fetch('/api/' + kind + '/' + (st ? 'state?code=' + encodeURIComponent(body.code) + '&id=' + encodeURIComponent(myId) + (o.watch && o.watch() ? '&watch=' + encodeURIComponent(o.watch()) : '') : op),
          st ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        data = await res.json().catch(() => null);
      } catch (e) { data = null; }
      // Servidor sem API/banco (hospedagem estática): só aí cai para sala local entre abas.
      if (entering && (!data || data.error === 'no_db' || (res && res.status === 404 && op === 'create'))) { mode = 'local'; return localApi(op, body); }
      if (!data) return { ok: false, error: 'offline' };
      if (data.ok && entering) mode = 'online';
      return data;
    }
    function setRoom(r, fresh) {
      if (!r) return;
      if (!fresh && room && r.code === room.code && (r.ver || 0) < (room.ver || 0)) return; // resposta atrasada: ignora
      const prev = fresh || (room && room.ver === -1) ? null : room; room = r; saveSes(); o.onRoom(room, prev);
    }
    function setNet(v) { if (net !== v) { net = v; if (o.onNet) o.onNet(v); } }
    function schedule(ms) { clearTimeout(timer); if (running) timer = setTimeout(tick, ms); }
    async function tick() {
      timer = null;
      if (!running || !room) return;
      if (document.hidden && mode !== 'local') return schedule(5000); // local é só ler o localStorage: não precisa pausar
      if (busy) return schedule(800);
      const d = await api('state', { code: room.code });
      if (d.ok) { fails = 0; setNet(true); setRoom(d.room); }
      else if (d.error === 'offline' || d.error === 'slow_down') { fails++; setNet(false); }
      else if (d.error === 'room_not_found') { leave(); if (o.onError) o.onError(errMsg('room_not_found')); return; }
      if (room && room.status !== 'finished') schedule(fails ? Math.min(15000, 2000 * Math.pow(2, fails)) : (o.fast && o.fast() ? 1000 : 2000));
    }
    const onVis = () => { if (!document.hidden && running) schedule(50); };
    const onStorage = e => { if (mode === 'local' && e.key === LS && running) schedule(30); };
    function start() {
      if (running) return; running = true;
      document.addEventListener('visibilitychange', onVis); window.addEventListener('storage', onStorage);
      if (!room) { // retoma a sala depois de recarregar a página
        try {
          const s = JSON.parse(sessionStorage.getItem(SES) || 'null');
          if (s && s.code) { token = s.token; mode = s.mode; room = { code: s.code, ver: -1, players: [], log: [], status: 'open' }; schedule(10); return; }
        } catch (e) {}
      }
      schedule(room ? 10 : 2000);
    }
    function stop() { running = false; clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('storage', onStorage); }
    function leave() { room = null; token = null; mode = null; fails = 0; saveSes(); clearTimeout(timer); o.onRoom(null, null); }
    async function send(op, body) {
      if (busy) return { ok: false, error: 'busy_local' };
      busy = true; if (o.onBusy) o.onBusy(true);
      try {
        if (op === 'create' || op === 'join') { room = null; token = null; mode = null; fails = 0; }
        const b = Object.assign({ id: myId }, body || {});
        if (room) { b.code = room.code; b.token = token; }
        if (b.player && b.player.name) saveName(b.player.name);
        const d = await api(op, b);
        if (d.ok) { if (d.token) token = d.token; setNet(true); setRoom(d.room, op === 'create' || op === 'join'); schedule(2000); }
        return d;
      } finally { busy = false; if (o.onBusy) o.onBusy(false); }
    }
    return {
      myId, start, stop, send, leave, poll: () => schedule(30),
      get room() { return room && room.ver !== -1 ? room : null; },
      get online() { return mode !== 'local'; },
      get net() { return net; },
    };
  }

  // ---------------------------------------------------------------------------
  // Animações dirigidas pela diferença entre o estado anterior e o novo.
  // O render troca o innerHTML inteiro; aqui reconstituímos a continuidade visual:
  // cards novos entram, barras deslizam do valor antigo, dano/cura sobem como números,
  // quem cai desbota, a virada de turno/fase vira faixa e o vencedor solta faíscas.
  // ---------------------------------------------------------------------------
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pctOf = (v, m) => m > 0 ? Math.max(0, Math.min(100, Math.round(v / m * 100))) : 0;
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function sparks(el, n) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 90;
      s.className = 'vs-spark';
      s.style.cssText = `--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px;--d:${(Math.random() * .35).toFixed(2)}s`;
      el.appendChild(s); setTimeout(() => s.remove(), 1700);
    }
  }
  function banner(dlg, title, sub, lose) {
    if (!dlg || RM()) return;
    dlg.querySelectorAll('.vs-banner').forEach(b => b.remove());
    const b = document.createElement('div'); b.className = 'vs-banner' + (lose ? ' lose' : '');
    b.innerHTML = `<b>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</b>`;
    dlg.appendChild(b); setTimeout(() => b.remove(), 2100);
  }
  function animate(box, prev, room, o) {
    o = o || {};
    const code = box.querySelector('.vs-code');
    if (!prev || prev.code !== room.code) { if (code && !RM()) code.classList.add('vs-reveal'); }
    const prevP = new Map(((prev && prev.code === room.code && prev.players) || []).map(p => [p.id, p]));
    const firstPaint = !prev || prev.code !== room.code;
    box.querySelectorAll('.vs-card[data-pid]').forEach((el, i) => {
      const p = room.players.find(x => x.id === el.dataset.pid); if (!p) return;
      const q = prevP.get(p.id);
      if (!q) { el.classList.add('vs-in'); el.style.animationDelay = (firstPaint ? i * 70 : 0) + 'ms'; return; }
      el.querySelectorAll('.track[data-k] > i').forEach(bar => {
        const k = bar.parentNode.dataset.k, from = k === 'hp' ? pctOf(q.hp, q.maxHp) : pctOf(q.mana, 100), to = bar.style.width;
        if (from + '%' === to) return;
        bar.style.transition = 'none'; bar.style.width = from + '%'; void bar.offsetWidth;
        bar.style.transition = 'width .7s cubic-bezier(.2,.8,.2,1)'; bar.style.width = to;
      });
      if (RM()) return;
      const d = Math.round(p.hp) - Math.round(q.hp);
      if (d) {
        const f = document.createElement('span');
        f.className = 'vs-float ' + (d > 0 ? 'heal' : 'dmg') + (Math.abs(d) >= 40 ? ' big' : '');
        f.textContent = (d > 0 ? '+' : '−') + Math.abs(d); el.appendChild(f); setTimeout(() => f.remove(), 1500);
        restart(el, d < 0 ? 'vs-hit' : 'vs-heal');
      }
      const wasUp = q.alive !== false && q.hp > 0, isUp = p.alive !== false && p.hp > 0;
      if (wasUp && !isUp) el.classList.add('vs-fall');
    });
    // novas linhas do registro deslizam (só as que chegaram agora)
    if (prev && prev.code === room.code) {
      const added = (room.log || []).length - (prev.log || []).length;
      if (added > 0) { const es = box.querySelectorAll('.vs-log .entry'); for (let i = Math.max(0, es.length - added); i < es.length; i++) { es[i].classList.add('vs-new'); es[i].style.animationDelay = ((i - (es.length - added)) * 60) + 'ms'; } }
    }
    // faixa de virada (turno/fase/fim) e faíscas do vencedor
    if (prev && prev.code === room.code && o.stage && o.stage(prev) !== o.stage(room)) {
      const t = o.title ? o.title(room) : null;
      if (t) banner(box.closest('.vs-dlg'), t.title, t.sub, t.lose);
      if (room.status === 'finished') box.querySelectorAll('.vs-card.vs-win').forEach(el => { if (!RM()) sparks(el, 22); });
    }
  }

  window.RoomUI = { esc, mountMenu, dialog, showError, portrait, playerCard, roomMeta, wireCopy, logHtml, setupForm, wirePreview,
    client, animate, banner, errMsg, savedName };

})();
