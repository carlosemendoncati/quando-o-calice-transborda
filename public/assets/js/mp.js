// Guerra multiplayer (até 7) — UI. Online via /api/mp/* (D1); sem API, sala local entre abas.
// Rede, sessão e polling ficam em RoomUI.client; aqui só regras de tela.
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const UI = window.RoomUI, esc = UI.esc;

  const net = UI.client({
    kind: 'mp',
    core: () => window.MpCore,
    local: {
      create: (C, code, id, tk, body, seed) => C.createRoom(code, id, tk, body.player, seed, body.npcPool),
      tick: (C, r) => C.maybeTimeout(r, Date.now()),
      op: (C, r, op, id, body) => op === 'close' ? C.closeRoom(r, id) : op === 'force' ? C.forceAdvance(r, id)
        : op === 'act' ? C.act(r, id, body.action, body.target) : { error: 'bad_op' },
    },
    onRoom: (room, prev) => render(room, prev),
    onNet: () => render(net.room, net.room, true),
    onBusy: on => { const sh = $('#mpPanel .vs-sheet'); if (sh) sh.classList.toggle('vs-busy', on); },
    onError: msg => UI.showError($('#mpPanel'), msg),
  });

  function heroes() {
    return ((typeof Sim !== 'undefined' && Sim.HEROES) || []).map(h => {
      const s = Array.isArray(h.s) ? h.s : [];
      return { hero: h.id, heroName: h.name, cls: h.cls, power: Math.round(60 + s.reduce((a, v) => a + (typeof v === 'number' ? v : 3), 0) * 2.2) };
    });
  }
  function heroOptions() { return heroes().map(h => `<option value="${esc(h.hero)}" data-name="${esc(h.heroName)}" data-cls="${esc(h.cls)}" data-power="${h.power}">${esc(h.heroName)} (${esc(h.cls)})</option>`).join(''); }
  // O tradutor do jogo troca o texto visível das <option>, não os data-*: usa o nome já traduzido.
  const shownName = opt => (opt.text || '').replace(/\s*\([^()]*\)\s*$/, '') || opt.dataset.name;
  function playerPayload() {
    const sel = $('#mpHero'), opt = sel.options[sel.selectedIndex];
    return { name: $('#mpName').value.trim() || 'Mestre', hero: sel.value, heroName: shownName(opt), cls: opt.dataset.cls, power: +opt.dataset.power };
  }
  // Embaralhamento justo (Fisher–Yates); sort com random() enviesa a ordem.
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const PHASE = { lobby: 'sala aberta', prep: 'Preparação', war: 'Guerra', epilogue: 'Epílogo', finished: 'encerrada' };
  const BTN = {
    prep: [['study', 'Estudar', '+Lore'], ['train', 'Treinar', '+poder'], ['bond', 'Vínculo', '+confiança'], ['gather', 'Acumular mana', ''], ['fortify', 'Fortificar', '+HP'], ['scout', 'Espionar', '+intel']],
    war: [['attack', 'Atacar alvo', ''], ['np', 'Fantasma Nobre', '50 mana'], ['seal', 'Selo de Comando', ''], ['ally', 'Propor aliança', ''], ['scout', 'Espionar alvo', ''], ['guard', 'Defender', '+mana'], ['heal', 'Curar', '30 mana']],
    epilogue: [['legacy', 'Legado', ''], ['family', 'Família', ''], ['research', 'Pesquisa', ''], ['hide', 'Sumir do mapa', ''], ['teach', 'Aceitar aluno', '']],
  };
  const stage = r => r.status + '|' + r.phase + '|' + r.turn;
  const title = r => {
    if (r.status === 'finished') {
      const pos = (r.ranking || []).findIndex(x => x.id === net.myId);
      return pos === 0 ? { title: 'Vitória', sub: '1º lugar no ranking final' }
        : { title: 'Fim da guerra', sub: pos > 0 ? (pos + 1) + 'º lugar no ranking final' : '', lose: pos > 0 && r.winner !== net.myId };
    }
    if (r.phase === 'prep') return { title: 'Preparação', sub: 'Rodada ' + r.turn + ' de 3' };
    if (r.phase === 'war') return { title: 'Guerra · Dia ' + r.turn };
    if (r.phase === 'epilogue') return { title: 'Epílogo · Ano ' + r.turn };
    return null;
  };

  let lastSig = '';
  function render(room, prev, force) {
    const box = $('#mpBody'), form = $('#mpPanel .vs-form'); if (!box) return;
    if (form) form.hidden = !!room;
    if (!room) {
      if (lastSig !== 'none') { lastSig = 'none'; box.innerHTML = '<p class="vs-note">Crie uma sala (2 a 7 humanos, vagas viram NPCs) e passe o código, ou entre com o código do host.</p>'; }
      return;
    }
    const sig = JSON.stringify(room) + '|' + net.online + '|' + net.net;
    if (!force && sig === lastSig) return; // polling sem mudança não re-renderiza
    lastSig = sig;
    const myId = net.myId, acted = new Set(room.actedIds || []);
    const me = room.players.find(p => p.id === myId);
    const cards = room.players.map(p => UI.playerCard(p, {
      me: p.id === myId, host: p.id === room.hostId, acted: acted.has(p.id), win: room.status === 'finished' && p.id === room.winner,
      stats: `Lore ${p.lore} · Confiança ${p.trust} · Fama ${p.fame}${p.allies && p.allies.length ? ' · Aliados ' + p.allies.length : ''}`,
    })).join('');
    const waiting = (room.waitingIds || []).length;
    let actions = '';
    if (room.status === 'open') actions = room.hostId === myId
      ? `<div class="choices"><button type="button" class="choice" id="mpClose" ${room.players.filter(p => !p.npc).length < 2 ? 'disabled' : ''}><span class="ct">Fechar sala e iniciar</span><span class="cd">NPCs completam os 7 pares</span></button></div>`
      : '<p class="vs-note vs-wait">Aguardando o host fechar a sala</p>';
    else if (room.status === 'finished') actions = '<p class="vs-note"><b>Fim da guerra.</b> Ranking: ' + (room.ranking || []).map((x, i) => (i + 1) + 'º ' + esc(x.name) + ' (' + x.score + ')').join(' · ') + '</p>';
    else if (!room.youAct) actions = '<p class="vs-note">Você é espectador nesta fase. <span class="vs-wait">Aguardando <b>' + waiting + '</b> jogador(es)</span></p>';
    else if (room.acted) actions = '<p class="vs-note">Você já agiu ✔. O turno só avança quando todos agirem. <span class="vs-wait">Faltam <b>' + waiting + '</b></span></p>';
    else {
      const foes = room.players.filter(p => p.alive && p.id !== myId);
      actions = (room.phase === 'war' ? `<div class="vs-field" style="margin-bottom:10px"><label for="mpTarget">Alvo</label><select id="mpTarget">${foes.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.heroName)} (${Math.max(0, Math.round(p.hp))} HP)${me && me.allies.includes(p.id) ? ' · aliado' : ''}</option>`).join('')}</select></div>` : '') +
        '<div class="choices">' + (BTN[room.phase] || []).map(([a, l, d]) => {
          const off = room.phase === 'war' && me && ((a === 'np' && me.mana < 50) || (a === 'heal' && me.mana < 30) || (a === 'seal' && me.seals < 1));
          return `<button type="button" class="choice${a === 'seal' ? ' seal' : ''}" data-act="${a}"${off ? ' disabled' : ''}><span class="ct">${l}</span>${d ? `<span class="cd">${d}</span>` : ''}</button>`;
        }).join('') + '</div>';
    }
    const tools = [];
    if (room.status === 'playing' && room.hostId === myId) tools.push('<button type="button" class="vs-copy" id="mpForce" title="Quem não agiu faz ação padrão">Forçar avanço (host)</button>');
    tools.push(`<button type="button" class="vs-copy vs-leave" id="mpLeave">${room.status === 'finished' ? 'Nova sala' : 'Sair da sala'}</button>`);
    actions += '<div style="margin-top:10px">' + tools.join('') + '</div>';
    const phase = (PHASE[room.phase] || room.phase) + (room.status === 'playing' ? ' · turno ' + room.turn : '');
    // mantém o alvo escolhido entre re-renders do polling
    const keepTarget = $('#mpTarget') && $('#mpTarget').value;
    box.innerHTML = UI.roomMeta(room.code, phase, net.online, net.net) +
      `<div class="vs-cards">${cards}</div><div class="vs-acts">${actions}</div>` + UI.logHtml(room.log, 40);
    if (keepTarget && $('#mpTarget') && [...$('#mpTarget').options].some(o => o.value === keepTarget)) $('#mpTarget').value = keepTarget;
    UI.wireCopy(box);
    const log = box.querySelector('.vs-log'); if (log) log.scrollTop = log.scrollHeight;
    const wire = (sel, op) => { const el = $(sel); if (el) el.onclick = () => send(op, {}); };
    wire('#mpClose', 'close'); wire('#mpForce', 'force');
    $('#mpLeave').onclick = () => { if (room.status === 'finished' || confirm('Sair desta sala? Seu par continua na guerra e o host pode forçar o avanço.')) net.leave(); };
    box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const t = $('#mpTarget');
      b.classList.add('vs-picked');
      send('act', { action: b.dataset.act, target: t ? t.value : null });
    });
    UI.animate(box, prev, room, { stage, title });
  }

  async function send(op, body) {
    const d = await net.send(op, body);
    if (d.error === 'busy_local') return;
    UI.showError($('#mpPanel'), d.ok ? '' : UI.errMsg(d.error));
  }

  function open() {
    const el = UI.dialog('mpPanel', 'Sete pares · uma guerra', 'Guerra <em>Multiplayer</em>',
      'Preparação → Guerra → Epílogo. O turno só passa quando todos agirem.', () => net.stop());
    const content = el.querySelector('.vs-content');
    if (!content.dataset.ready) {
      content.dataset.ready = '1';
      content.innerHTML = UI.setupForm('mp', heroes(), heroOptions());
      UI.wirePreview('mp');
      $('#mpCreate').onclick = () => send('create', { player: playerPayload(), npcPool: shuffle(heroes()).slice(0, 10).map(h => {
        const o = document.querySelector('#mpHero option[value="' + CSS.escape(h.hero) + '"]');
        return o ? Object.assign(h, { heroName: shownName(o) }) : h;
      }) });
      $('#mpJoin').onclick = () => send('join', { code: $('#mpCode').value.trim().toUpperCase(), player: playerPayload() });
      $('#mpCode').onkeydown = e => { if (e.key === 'Enter') $('#mpJoin').click(); };
    }
    net.start();
    render(net.room, null, true);
  }

  window.MpUI = { open };
  window.__vsMenu = (window.__vsMenu || []).concat([{ key: 'mp', title: 'Guerra Multiplayer', sub: 'Até 7 Mestres · sala com código', open }]);
})();
