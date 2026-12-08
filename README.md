# Quando o Cálice Transborda

Obra de fã não oficial, sem afiliação com TYPE-MOON ou com os criadores do jogo original que serviu de base. Versão mantida por Kadu, com melhorias próprias:

- Pós-guerra expandido: anti-repetição de eventos, aliados e relacionamentos, Servos inimigos com memória, chance de outra Guerra do Graal, tabu da Origem com guerra única e desfechos próprios para todos os Servos.
- PvP 1x1 com sala fechada por código.
- Guerra multiplayer de até 7 jogadores (preparação, guerra e epílogo, com barreira de turno).
- Menus de PvP/multiplayer integrados ao front do jogo e PT-BR.

Jogar: https://quando-o-calice-transborda.carlosemendonca.workers.dev

Estrutura: `public/` é o jogo (assets estáticos), `src/worker.js` atende `/api/*` (salas PvP/MP em D1), `wrangler.jsonc` é a configuração do Cloudflare Workers.

Nota: os assets binários (imagens e áudios) não estão neste repositório por limitação do upload; veja `ASSETS_NAO_ENVIADOS.md` para o manifesto completo.
