// PvP sala fechada — UI. Online via /api/pvp/* (D1); sem API, sala local entre abas do mesmo navegador.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const myId = (() => { let id = sessionStorage.getItem('cupnight.pvp.id'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cupnight.pvp.id', id); } return id; })();
  let room = null, token = null, online = true, timer = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // fallback local (duas abas): mesma regra, estado em localStorage
  const LS = 'cupnight.pvp.rooms';
  const lsLoad = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; } };
  const lsSave = r => { const all = lsLoad(); all[r.code] = r; localStorage.setItem(LS, JSON.stringify(all)); };
  async function api(op, body) {
    if (online) {
      try {
        const res = await fetch('/api/pvp/' + op, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
        const data = await res.json().catch(() => null);
        if (data && (data.ok || res.status === 409 || res.status === 403)) return data;
        if (res.status === 404 && op !== 'state') online = false; else if (data) return data; else online = false;
      } catch { online = false; }
    }
    return localApi(op, body);
  }
  function localApi(op, body) {
    const C = window.PvpCore;
    if (op === 'create') {
      const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
      token = 'local-' + Math.random().toString(36).slice(2);
      const r = C.createRoom(code, myId, token, body.player, Math.floor(Math.random() * 1e9));
      lsSave(r); return { ok: true, code, token, room: C.view(r, myId), local: true };
    }
    const code = (body && body.code || new URLSearchParams(location.search).get('code') || '').toUpperCase();
    const r = lsLoad()[code];
    if (!r) return { ok: false, error: 'room_not_found' };
    if (op === 'state') return { ok: true, room: C.view(r, myId), local: true };
    if (op === 'join') { token = 'local-' + Math.random().toString(36).slice(2); const x = C.joinRoom(r, myId, token, body.player); if (x.error) return { ok: false, error: x.error }; lsSave(r); return { ok: true, code, token, room: C.view(r, myId), local: true }; }
    const x = op === 'close' ? C.closeRoom(r, myId) : C.act(r, myId, body.action);
    if (x.error) return { ok: false, error: x.error };
    lsSave(r); return { ok: true, room: C.view(r, myId), local: true };
  }

  function heroOptions() {
    const hs = (window.Sim && Sim.HEROES) || [];
    return hs.map(h => {
      const s = Array.isArray(h.s) ? h.s : [];
      const power = Math.round(60 + s.reduce((a, v) => a + (typeof v === 'number' ? v : 3), 0) * 2.2);
      return `<option value="${esc(h.id)}" data-name="${esc(h.name)}" data-cls="${esc(h.cls)}" data-power="${power}">${esc(h.name)} (${esc(h.cls)})</option>`;
    }).join('');
  }
  function playerPayload() {
    const sel = $('#pvpHero'), opt = sel.options[sel.selectedIndex];
    return { name: $('#pvpName').value.trim() || 'Mestre', hero: sel.value, heroName: opt.dataset.name, cls: opt.dataset.cls, power: +opt.dataset.power };
  }
  const UI = window.RoomUI;
  let lastSig = '', busy = false;
  const ERR = { room_not_found: 'Sala não encontrada. Confira o código.', room_closed: 'A sala já foi fechada pelo host.', room_full: 'A sala está cheia.', bad_id: 'Algo deu errado ao entrar. Recarregue e tente de novo.' };
  const errMsg = e => ERR[e] || ('Não deu certo (' + (e || 'erro') + '). Tente de novo.');
  const ACTS = [['attack', 'Atacar', ''], ['guard', 'Defender', '+mana'], ['np', 'Fantasma Nobre', '50 mana'], ['heal', 'Curar', '30 mana'], ['seal', 'Selo de Comando', '']];

  function render(force) {
    const box = $('#pvpBody'); if (!box) return;
    if (!room) {
      if (lastSig !== 'none') { lastSig = 'none'; box.innerHTML = '<p class="vs-note">Crie uma sala e passe o código, ou entre com o código do host. Depois que o host fecha, ninguém mais entra.</p>'; }
      return;
    }
    const sig = JSON.stringify(room) + '|' + online;
    if (!force && sig === lastSig) return;
    lastSig = sig;
    const me = room.players.find(p => p.id === myId), foe = room.players.find(p => p.id !== myId);
    let actions = '';
    if (room.status === 'open') actions = room.hostId === myId
      ? `<div class="choices"><button type="button" class="choice" id="pvpClose" ${room.players.length < 2 ? 'disabled' : ''}><span class="ct">Fechar sala e iniciar</span><span class="cd">${room.players.length < 2 ? 'Aguardando o oponente entrar…' : 'Depois de fechar, ninguém mais entra'}</span></button></div>`
      : '<p class="vs-note">Aguardando o host fechar a sala…</p>';
    else if (room.status === 'playing') actions = room.acted
      ? '<p class="vs-note">Você já agiu ✔. Aguardando o oponente…</p>'
      : '<div class="choices">' + ACTS.map(([a, l, d]) =>
          `<button type="button" class="choice${a === 'seal' ? ' seal' : ''}" data-act="${a}"><span class="ct">${l}</span>${d ? `<span class="cd">${d}</span>` : ''}</button>`).join('') + '</div>';
    else if (room.status === 'finished') actions = `<p class="vs-note"><b>${room.winner === 'draw' ? 'Empate.' : room.winner === myId ? 'Você venceu. ✦' : 'Você perdeu.'}</b></p>`;
    const phase = room.status === 'open' ? 'sala aberta' : room.status === 'playing' ? 'Rodada ' + room.round : 'encerrada';
    box.innerHTML = UI.roomMeta(room.code, phase, online) +
      `<div class="vs-cards duel">${UI.playerCard(me, { me: true, host: room.hostId === myId })}<div class="vs-vs">×</div>${UI.playerCard(foe, { foe: true, host: foe && room.hostId === foe.id })}</div>` +
      `<div class="vs-acts">${actions}</div>` + UI.logHtml(room.log, 30);
    UI.wireCopy(box);
    const log = box.querySelector('.vs-log'); if (log) log.scrollTop = log.scrollHeight;
    const c = $('#pvpClose'); if (c) c.onclick = () => act('close', { id: myId, code: room.code, token });
    box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act('act', { id: myId, code: room.code, token, action: b.dataset.act }));
  }

  async function act(op, body) {
    if (busy) return; busy = true;
    const dlg = $('#pvpPanel'); if (dlg) dlg.querySelector('.vs-sheet').classList.add('vs-busy');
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
    const el = UI.dialog('pvpPanel', 'Duelo · sala fechada', 'PvP <em>1 × 1</em>',
      'Rodadas simultâneas: os dois agem, então resolve.', () => clearInterval(timer));
    const content = el.querySelector('.vs-content');
    if (!content.dataset.ready) {
      content.dataset.ready = '1';
      content.innerHTML = UI.setupForm('pvp', null, heroOptions());
      UI.wirePreview('pvp');
      $('#pvpCreate').onclick = () => act('create', { id: myId, player: playerPayload() });
      $('#pvpJoin').onclick = () => act('join', { id: myId, code: $('#pvpCode').value.trim().toUpperCase(), player: playerPayload() });
    }
    clearInterval(timer); timer = setInterval(poll, 2000);
    render(true);
  }

  window.PvpUI = { open };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'pvp', title: 'PvP 1 × 1', sub: 'Duelo em sala fechada', open }]);
})();
