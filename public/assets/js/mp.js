// Guerra multiplayer (até 7) — UI. Online via /api/mp/* (D1); sem API, sala local entre abas.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const myId = (() => { let id = sessionStorage.getItem('cupnight.mp.id'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cupnight.mp.id', id); } return id; })();
  let room = null, token = null, online = true, timer = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LS = 'cupnight.mp.rooms';
  const lsLoad = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; } };
  const lsSave = r => { const all = lsLoad(); all[r.code] = r; localStorage.setItem(LS, JSON.stringify(all)); };
  async function api(op, body) {
    if (online) {
      try {
        const res = await fetch('/api/mp/' + op, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
        const data = await res.json().catch(() => null);
        if (data && (data.ok || res.status === 409 || res.status === 403)) return data;
        if (res.status === 404 && op !== 'state') online = false; else if (data) return data; else online = false;
      } catch { online = false; }
    }
    return localApi(op, body);
  }
  function localApi(op, body) {
    const C = window.MpCore;
    if (op === 'create') {
      const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
      token = 'local-' + Math.random().toString(36).slice(2);
      const r = C.createRoom(code, myId, token, body.player, Math.floor(Math.random() * 1e9), body.npcPool);
      lsSave(r); return { ok: true, code, token, room: C.view(r, myId), local: true };
    }
    const code = (body && body.code || '').toUpperCase();
    const r = lsLoad()[code];
    if (!r) return { ok: false, error: 'room_not_found' };
    if (op === 'state') { if (C.maybeTimeout(r, Date.now())) lsSave(r); return { ok: true, room: C.view(r, myId), local: true }; }
    if (op === 'join') { token = 'local-' + Math.random().toString(36).slice(2); const x = C.joinRoom(r, myId, token, body.player); if (x.error) return { ok: false, error: x.error }; lsSave(r); return { ok: true, code, token, room: C.view(r, myId), local: true }; }
    const x = op === 'close' ? C.closeRoom(r, myId) : op === 'force' ? C.forceAdvance(r, myId) : C.act(r, myId, body.action, body.target);
    if (x.error) return { ok: false, error: x.error };
    lsSave(r); return { ok: true, room: C.view(r, myId), local: true };
  }
  function heroes() {
    return ((window.Sim && Sim.HEROES) || []).map(h => {
      const s = Array.isArray(h.s) ? h.s : [];
      return { hero: h.id, heroName: h.name, cls: h.cls, power: Math.round(60 + s.reduce((a, v) => a + (typeof v === 'number' ? v : 3), 0) * 2.2) };
    });
  }
  function heroOptions() { return heroes().map(h => `<option value="${esc(h.hero)}" data-name="${esc(h.heroName)}" data-cls="${esc(h.cls)}" data-power="${h.power}">${esc(h.heroName)} (${esc(h.cls)})</option>`).join(''); }
  function playerPayload() {
    const sel = $('#mpHero'), opt = sel.options[sel.selectedIndex];
    return { name: $('#mpName').value.trim() || 'Mestre', hero: sel.value, heroName: opt.dataset.name, cls: opt.dataset.cls, power: +opt.dataset.power };
  }
  const PHASE = { lobby: 'sala aberta', prep: 'Preparação', war: 'Guerra', epilogue: 'Epílogo', finished: 'encerrada' };
  const BTN = {
    prep: [['study', 'Estudar', '+Lore'], ['train', 'Treinar', '+poder'], ['bond', 'Vínculo', '+confiança'], ['gather', 'Acumular mana', ''], ['fortify', 'Fortificar', '+HP'], ['scout', 'Espionar', '+intel']],
    war: [['attack', 'Atacar alvo', ''], ['np', 'Fantasma Nobre', '50 mana'], ['seal', 'Selo de Comando', ''], ['ally', 'Propor aliança', ''], ['scout', 'Espionar alvo', ''], ['guard', 'Defender', '+mana'], ['heal', 'Curar', '30 mana']],
    epilogue: [['legacy', 'Legado', ''], ['family', 'Família', ''], ['research', 'Pesquisa', ''], ['hide', 'Sumir do mapa', ''], ['teach', 'Aceitar aluno', '']],
  };
  const UI = window.RoomUI;
  let lastSig = '', busy = false;
  const ERR = { room_not_found: 'Sala não encontrada. Confira o código.', room_closed: 'A sala já foi fechada pelo host.', room_full: 'A sala está cheia.', bad_id: 'Algo deu errado ao entrar. Recarregue e tente de novo.' };
  const errMsg = e => ERR[e] || ('Não deu certo (' + (e || 'erro') + '). Tente de novo.');

  function render(force) {
    const box = $('#mpBody'); if (!box) return;
    if (!room) {
      if (lastSig !== 'none') { lastSig = 'none'; box.innerHTML = '<p class="vs-note">Crie uma sala (2 a 7 humanos, vagas viram NPCs) e passe o código, ou entre com o código do host.</p>'; }
      return;
    }
    const sig = JSON.stringify(room) + '|' + online;
    if (!force && sig === lastSig) return; // polling sem mudança não re-renderiza
    lastSig = sig;
    const acted = new Set(room.actedIds || []);
    const cards = room.players.map(p => UI.playerCard(p, {
      me: p.id === myId, host: p.id === room.hostId, acted: acted.has(p.id),
      stats: `Lore ${p.lore} · Confiança ${p.trust} · Fama ${p.fame}${p.allies && p.allies.length ? ' · Aliados ' + p.allies.length : ''}`,
    })).join('');
    let actions = '';
    if (room.status === 'open') actions = room.hostId === myId
      ? `<div class="choices"><button type="button" class="choice" id="mpClose" ${room.players.filter(p => !p.npc).length < 2 ? 'disabled' : ''}><span class="ct">Fechar sala e iniciar</span><span class="cd">NPCs completam os 7 pares</span></button></div>`
      : '<p class="vs-note">Aguardando o host fechar a sala…</p>';
    else if (room.status === 'finished') actions = '<p class="vs-note"><b>Fim da guerra.</b> Ranking: ' + (room.ranking || []).map((x, i) => (i + 1) + 'º ' + esc(x.name) + ' (' + x.score + ')').join(' · ') + '</p>';
    else if (!room.youAct) actions = '<p class="vs-note">Você é espectador nesta fase. Aguardando <b>' + (room.waitingIds || []).length + '</b> jogador(es).</p>';
    else if (room.acted) actions = '<p class="vs-note">Você já agiu ✔. O turno só avança quando todos agirem. Faltam <b>' + (room.waitingIds || []).length + '</b>.</p>';
    else {
      const foes = room.players.filter(p => p.alive && p.id !== myId);
      actions = (room.phase === 'war' ? `<div class="vs-field" style="margin-bottom:10px"><label for="mpTarget">Alvo</label><select id="mpTarget">${foes.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.heroName)} (${Math.max(0, Math.round(p.hp))} HP)</option>`).join('')}</select></div>` : '') +
        '<div class="choices">' + (BTN[room.phase] || []).map(([a, l, d]) =>
          `<button type="button" class="choice${a === 'seal' ? ' seal' : ''}" data-act="${a}"><span class="ct">${l}</span>${d ? `<span class="cd">${d}</span>` : ''}</button>`).join('') + '</div>';
    }
    if (room.status === 'playing' && room.hostId === myId)
      actions += '<div style="margin-top:10px"><button type="button" class="vs-copy" id="mpForce" title="Quem não agiu faz ação padrão">Forçar avanço (host)</button></div>';
    const phase = (PHASE[room.phase] || room.phase) + (room.status === 'playing' ? ' · turno ' + room.turn : '');
    box.innerHTML = UI.roomMeta(room.code, phase, online) +
      `<div class="vs-cards">${cards}</div><div class="vs-acts">${actions}</div>` + UI.logHtml(room.log, 40);
    UI.wireCopy(box);
    const log = box.querySelector('.vs-log'); if (log) log.scrollTop = log.scrollHeight;
    const wire = (sel, op) => { const el = $(sel); if (el) el.onclick = () => act(op, { id: myId, code: room.code, token }); };
    wire('#mpClose', 'close'); wire('#mpForce', 'force');
    box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const t = $('#mpTarget');
      act('act', { id: myId, code: room.code, token, action: b.dataset.act, target: t ? t.value : null });
    });
  }

  async function act(op, body) {
    if (busy) return; busy = true;
    const dlg = $('#mpPanel'); if (dlg) dlg.querySelector('.vs-sheet').classList.add('vs-busy');
    try {
      const d = await api(op, body);
      if (d.ok) { room = d.room; if (d.token) token = d.token; UI.showError(dlg, ''); render(true); }
      else UI.showError(dlg, errMsg(d.error));
    } finally { busy = false; if (dlg) dlg.querySelector('.vs-sheet').classList.remove('vs-busy'); }
  }

  async function poll() {
    if (!room || document.hidden) return;
    const d = online ? await api('state?code=' + room.code + '&id=' + myId) : await api('state', { code: room.code });
    if (d && d.ok) { room = d.room; render(); }
  }

  function open() {
    const el = UI.dialog('mpPanel', 'Sete pares · uma guerra', 'Guerra <em>Multiplayer</em>',
      'Preparação → Guerra → Epílogo. O turno só passa quando todos agirem.', () => clearInterval(timer));
    const content = el.querySelector('.vs-content');
    if (!content.dataset.ready) {
      content.dataset.ready = '1';
      content.innerHTML = UI.setupForm('mp', heroes(), heroOptions());
      UI.wirePreview('mp');
      $('#mpCreate').onclick = () => {
        const pool = heroes().sort(() => Math.random() - 0.5).slice(0, 10);
        act('create', { id: myId, player: playerPayload(), npcPool: pool });
      };
      $('#mpJoin').onclick = () => act('join', { id: myId, code: $('#mpCode').value.trim().toUpperCase(), player: playerPayload() });
    }
    clearInterval(timer); timer = setInterval(poll, 2000);
    render(true);
  }

  window.MpUI = { open };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'mp', title: 'Guerra Multiplayer', sub: 'Até 7 Mestres · sala com código', open }]);
})();
