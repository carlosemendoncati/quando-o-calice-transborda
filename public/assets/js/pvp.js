// PvP sala fechada — UI. Online via /api/pvp/* (D1); sem API, sala local entre abas do mesmo navegador.
// Rede, sessão e polling ficam em RoomUI.client; aqui só regras de tela.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const UI = window.RoomUI, esc = UI.esc;

  const net = UI.client({
    kind: 'pvp',
    core: () => window.PvpCore,
    local: {
      create: (C, code, id, tk, body, seed) => C.createRoom(code, id, tk, body.player, seed),
      op: (C, r, op, id, body) => op === 'close' ? C.closeRoom(r, id) : op === 'act' ? C.act(r, id, body.action) : { error: 'bad_op' },
    },
    onRoom: (room, prev) => render(room, prev),
    onNet: () => render(net.room, net.room, true),
    onBusy: on => { const sh = $('#pvpPanel .vs-sheet'); if (sh) sh.classList.toggle('vs-busy', on); },
    onError: msg => UI.showError($('#pvpPanel'), msg),
  });

  function heroOptions() {
    const hs = (typeof Sim !== 'undefined' && Sim.HEROES) || []; // Sim é const global (não fica em window)
    return hs.map(h => {
      const s = Array.isArray(h.s) ? h.s : [];
      const power = Math.round(60 + s.reduce((a, v) => a + (typeof v === 'number' ? v : 3), 0) * 2.2);
      return `<option value="${esc(h.id)}" data-name="${esc(h.name)}" data-cls="${esc(h.cls)}" data-power="${power}">${esc(h.name)} (${esc(h.cls)})</option>`;
    }).join('');
  }
  // O tradutor do jogo troca o texto visível das <option>, não os data-*: usa o nome já traduzido.
  const shownName = opt => (opt.text || '').replace(/\s*\([^()]*\)\s*$/, '') || opt.dataset.name;
  function playerPayload() {
    const sel = $('#pvpHero'), opt = sel.options[sel.selectedIndex];
    return { name: $('#pvpName').value.trim() || 'Mestre', hero: sel.value, heroName: shownName(opt), cls: opt.dataset.cls, power: +opt.dataset.power };
  }
  const ACTS = [['attack', 'Atacar', ''], ['guard', 'Defender', '+mana'], ['np', 'Fantasma Nobre', '50 mana'], ['heal', 'Curar', '30 mana'], ['seal', 'Selo de Comando', '']];
  const stage = r => r.status + '|' + r.round;
  const title = r => {
    if (r.status === 'finished') {
      const me = net.myId;
      return r.winner === 'draw' ? { title: 'Empate' } : r.winner === me ? { title: 'Vitória', sub: 'O Graal responde a você.' } : { title: 'Derrota', sub: 'Seu Servo caiu.', lose: true };
    }
    if (r.status === 'playing') return { title: 'Rodada ' + r.round };
    return null;
  };

  let lastSig = '';
  function render(room, prev, force) {
    const box = $('#pvpBody'), form = $('#pvpPanel .vs-form'); if (!box) return;
    if (form) form.hidden = !!room;
    if (!room) {
      if (lastSig !== 'none') { lastSig = 'none'; box.innerHTML = '<p class="vs-note">Crie uma sala e passe o código, ou entre com o código do host. Depois que o host fecha, ninguém mais entra.</p>'; }
      return;
    }
    const sig = JSON.stringify(room) + '|' + net.online + '|' + net.net;
    if (!force && sig === lastSig) return;
    lastSig = sig;
    const myId = net.myId;
    const me = room.players.find(p => p.id === myId), foe = room.players.find(p => p.id !== myId);
    let actions = '';
    if (room.status === 'open') actions = room.hostId === myId
      ? `<div class="choices"><button type="button" class="choice" id="pvpClose" ${room.players.length < 2 ? 'disabled' : ''}><span class="ct">Fechar sala e iniciar</span><span class="cd${room.players.length < 2 ? ' vs-wait' : ''}">${room.players.length < 2 ? 'Aguardando o oponente entrar' : 'Depois de fechar, ninguém mais entra'}</span></button></div>`
      : '<p class="vs-note vs-wait">Aguardando o host fechar a sala</p>';
    else if (room.status === 'playing') actions = room.acted
      ? '<p class="vs-note">Você já agiu ✔. <span class="vs-wait">Aguardando o oponente</span></p>'
      : '<div class="choices">' + ACTS.map(([a, l, d]) => {
          const off = me && ((a === 'np' && me.mana < 50) || (a === 'heal' && me.mana < 30) || (a === 'seal' && me.seals < 1));
          return `<button type="button" class="choice${a === 'seal' ? ' seal' : ''}" data-act="${a}"${off ? ' disabled' : ''}><span class="ct">${l}</span>${d ? `<span class="cd">${d}</span>` : ''}</button>`;
        }).join('') + '</div>';
    else if (room.status === 'finished') actions = `<p class="vs-note"><b>${room.winner === 'draw' ? 'Empate.' : room.winner === myId ? 'Você venceu. ✦' : 'Você perdeu.'}</b></p>`;
    const phase = room.status === 'open' ? 'sala aberta' : room.status === 'playing' ? 'Rodada ' + room.round : 'encerrada';
    const win = id => room.status === 'finished' && room.winner === id;
    box.innerHTML = UI.roomMeta(room.code, phase, net.online, net.net) +
      `<div class="vs-cards duel">${UI.playerCard(me, { me: true, host: room.hostId === myId, win: me && win(me.id) })}<div class="vs-vs">×</div>${UI.playerCard(foe, { foe: true, host: foe && room.hostId === foe.id, win: foe && win(foe.id) })}</div>` +
      `<div class="vs-acts">${actions}<div style="margin-top:10px"><button type="button" class="vs-copy vs-leave" id="pvpLeave">${room.status === 'finished' ? 'Nova sala' : 'Sair da sala'}</button></div></div>` + UI.logHtml(room.log, 30);
    UI.wireCopy(box);
    const log = box.querySelector('.vs-log'); if (log) log.scrollTop = log.scrollHeight;
    const c = $('#pvpClose'); if (c) c.onclick = () => send('close', {});
    $('#pvpLeave').onclick = () => { if (room.status === 'finished' || confirm('Sair desta sala? Você poderá entrar de novo pelo código enquanto ela estiver aberta.')) net.leave(); };
    box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { b.classList.add('vs-picked'); send('act', { action: b.dataset.act }); });
    UI.animate(box, prev, room, { stage, title });
  }

  async function send(op, body) {
    const d = await net.send(op, body);
    if (d.error === 'busy_local') return;
    UI.showError($('#pvpPanel'), d.ok ? '' : UI.errMsg(d.error));
  }

  function open() {
    const el = UI.dialog('pvpPanel', 'Duelo · sala fechada', 'PvP <em>1 × 1</em>',
      'Rodadas simultâneas: os dois agem, então resolve.', () => net.stop());
    const content = el.querySelector('.vs-content');
    if (!content.dataset.ready) {
      content.dataset.ready = '1';
      content.innerHTML = UI.setupForm('pvp', null, heroOptions());
      UI.wirePreview('pvp');
      $('#pvpCreate').onclick = () => send('create', { player: playerPayload() });
      $('#pvpJoin').onclick = () => send('join', { code: $('#pvpCode').value.trim().toUpperCase(), player: playerPayload() });
      $('#pvpCode').onkeydown = e => { if (e.key === 'Enter') $('#pvpJoin').click(); };
    }
    net.start();
    render(net.room, null, true);
  }

  window.PvpUI = { open };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'pvp', title: 'PvP 1 × 1', sub: 'Duelo em sala fechada', open }]);
})();
