# Quando o Cálice Transborda

Obra de fã não oficial, sem afiliação com TYPE-MOON ou com os criadores do jogo original que serviu de base. Versão mantida por Kadu, com melhorias próprias:

- Pós-guerra expandido: anti-repetição de eventos, aliados e relacionamentos, Servos inimigos com memória, chance de outra Guerra do Graal, tabu da Origem com guerra única e desfechos próprios para todos os Servos.
- PvP 1x1 com sala fechada por código.
- Guerra multiplayer de até 7 jogadores (preparação, guerra e epílogo, com barreira de turno).
- Menus de PvP/multiplayer integrados ao front do jogo e PT-BR, com animações de combate (dano, cura, queda, virada de turno, vitória).

Jogar: https://quando-o-calice-transborda.carlosemendonca.workers.dev

## Estrutura

- `public/` — o jogo (assets estáticos, servidos pelo Cloudflare Workers).
  - `public/index.html` — jogo monolítico (núcleo `Sim` no bloco `<script id="sim">`).
  - `public/assets/js/room-ui.js` — camada visual e cliente de rede das salas (PvP/MP).
  - `public/assets/js/pvp-core.js`, `mp-core.js` — regras das salas, compartilhadas entre navegador, worker e testes.
  - `public/assets/i18n/` — dicionários de tradução.
- `src/worker.js` — atende `/api/*` (salas PvP/MP em D1, estatísticas, sincronização).
- `wrangler.jsonc` — configuração do Cloudflare Workers.
- `dev/` — scripts de build, simulação e testes.

## Testes

```sh
node dev/pvp_test.js   # PvP: regras + worker com D1 falso (inclui ações simultâneas)
node dev/mp_test.js    # Guerra MP: 7 humanos, barreira de turno, morte não trava, worker
```

## Rodar localmente

```sh
npx wrangler dev       # jogo + API com D1 local
```

Sem a API (por exemplo, abrindo `public/` num servidor estático), as salas funcionam em modo local entre abas do mesmo navegador.
