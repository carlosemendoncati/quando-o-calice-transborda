# Quando o Cálice Transborda

Obra de fã não oficial, sem afiliação com TYPE-MOON ou com os criadores do jogo original que serviu de base. Versão mantida por Kadu, com melhorias próprias:

- Pós-guerra expandido: anti-repetição de eventos, aliados e relacionamentos, Servos inimigos com memória, chance de outra Guerra do Graal, tabu da Origem com guerra única e desfechos próprios para todos os Servos.
- PvP 1x1 com sala fechada por código.
- Guerra multiplayer de até 7 jogadores (preparação, guerra e epílogo, com barreira de turno).
- **Guerra Fiel** (até 7): cada jogador vive a própria vida no motor do jogo, no mesmo inverno e na mesma cidade; a guerra é uma só, com os outros humanos na mesa como pares reais. Quem cai assiste aos outros até o fim.
- **Rotas raras de guerra** (SE.RA.PH, Ritual da Lua Crescente e Grande Guerra do Graal), com Servos próprios, aberturas de duelo e cortes de Fantasma Nobre.
- Menus de PvP/multiplayer integrados ao front do jogo e PT-BR, com animações de combate (dano, cura, queda, virada de turno, vitória).

Jogar: https://quando-o-calice-transborda.carlosemendonca.workers.dev

## Estrutura

- `public/` — o jogo (assets estáticos, servidos pelo Cloudflare Workers).
  - `public/index.html` — jogo monolítico (núcleo `Sim` no bloco `<script id="sim">`).
  - `public/assets/js/room-ui.js` — camada visual e cliente de rede das salas (PvP/MP).
  - `public/assets/js/pvp-core.js`, `mp-core.js`, `mpw-core.js` — regras das salas, compartilhadas entre navegador, worker e testes.
  - `public/assets/js/mp-war.js` — Guerra Fiel: lobby, nascimento, barreiras da guerra, HUD e espectador.
  - `public/assets/i18n/` — dicionários de tradução.
- `src/worker.js` — atende `/api/*` (salas PvP/MP em D1, estatísticas, sincronização).
- `wrangler.jsonc` — configuração do Cloudflare Workers.
- `dev/` — scripts de build, simulação e testes.

## Testes

```sh
node dev/pvp_test.js   # PvP: regras + worker com D1 falso (inclui ações simultâneas)
node dev/mp_test.js    # Guerra MP: 7 humanos, barreira de turno, morte não trava, worker
node dev/alt_test.js 20     # rotas raras: força cada rota e confere cidade, assentos, facções e erros
node dev/mpw_test.js 5 4   # Guerra Fiel: 5 partidas com 4 motores reais via worker (barreiras, mundo único, um só vencedor)
node dev/flow_test.js 25   # fluxo: vida sem fim, escolha que não resolve, pausa longa, guerra longa demais
node dev/wish_test.js      # finais de desejo: força cada Servo, dispara o evento e confere os dois desfechos
```

## Rodar localmente

```sh
npx wrangler dev       # jogo + API com D1 local
```

Sem a API (por exemplo, abrindo `public/` num servidor estático), as salas funcionam em modo local entre abas do mesmo navegador.

## Guerra Fiel — como funciona

1. O anfitrião cria a sala e passa o código; até 7 Mestres entram.
2. Ao fechar a sala, todos nascem no mesmo inverno de guerra e na mesma cidade (escolhida pelo anfitrião). Cada um vive a própria vida, com os eventos normais do jogo.
3. **Barreira de abertura:** quem chega à guerra espera os outros. A mesa junta os humanos (com o Servo e a força de Mestre que cada um construiu) e os pares da IA gerados pelo anfitrião.
4. **Barreira de cada noite:** cada jogador envia o que mudou nos outros pares (dano, quedas) e o próprio estado. O servidor soma tudo e devolve um mundo único. Quem foi atacado por outro humano recebe o golpe na noite seguinte.
5. **Humano × humano:** quem ataca joga a batalha nativa. O defensor é controlado pela IA com os números reais dele. Espelhos de humanos não tomam a iniciativa.
6. **Noite final:** se mais de um humano chegar vivo, o servidor decide entre eles pela força real de cada um. Só um sai vivo; nunca há dois vencedores.
7. Quem morre, perde a guerra ou a termina passa a assistir ao registro de qualquer outro Mestre até o fim.
8. **Velocidades diferentes (issue #1):** quem chega adiantado a uma noite conta como presente na noite que está aberta (o que fez entra nela) e espera na própria noite, sem prender os outros. Quem ficou para trás (celular em segundo plano, noite forçada sem ele) tem cada relatório velho aceito na hora e alcança o mundo mais novo. Os dois saem juntos da mesma noite. Teste: `dev/mpw_test.js`, blocos "issue #1" e as partidas ímpares, em que um jogador dorme no meio da guerra.

Ficam desligados no modo compartilhado: a crise do Graal negro e o fantasma de outra guerra. Os pares da IA são movidos pelo anfitrião; se ele cair, o primeiro Mestre ainda na guerra assume. Ninguém fica para trás enquanto estiver jogando: a barreira só segue sem um Mestre que passou 5 minutos sem sinal. O anfitrião pode seguir antes, depois de 30 s de espera.

A sala abre em tela cheia. À esquerda, um planeta gira até a cidade da guerra e mostra cada par da mesa como um satélite (apagado quando cai). À direita fica a conversa da sala: até 80 mensagens, uma por segundo por jogador, guardadas no servidor. Com a tela fechada, o botão de baixo mostra quantas mensagens novas chegaram.

## A cidade em distritos e a guerra que anda sozinha

Ideias 1 e 2 do `IDEIAS_20.md`. Na guerra, a cidade vira um mapa de 8 distritos: o lugar do Graal no centro, os 5 lugares conhecidos da cidade e 2 distritos genéricos em volta.

- Cada distrito tem leyline (1 a 3), população (1 a 3) e um dono: você, um par ou ninguém. Você começa dono de um distrito, que é a sua base. Cada par começa no seu.
- **Patrulhar um distrito** é uma ação de noite. Num distrito livre, você crava o campo e ele passa a ser seu. No campo de um par conhecido, você ataca. No de um desconhecido, você descobre o dono. Quem mora nos distritos vizinhos fica mais conhecido.
- Os distritos que são seus dão mana ao Servo toda manhã (1,2 por ponto de leyline, até 10). Segurar muitos distritos cheios aumenta a exposição.
- Os pares da IA têm agenda: caçar, defender, se esconder ou perseguir o desejo. As lutas entre eles acontecem num distrito, e quem vence fica com ele. Pares caçadores tomam distritos vizinhos, inclusive os seus que não foram patrulhados. Perder a base expõe o esconderijo.
- **Jornal da guerra:** toda manhã chega o resumo da noite (explosões, quedas, campos novos). O texto fica mais exato quanto mais você conhece os pares e quanto mais perto do seu território a coisa acontece. Às vezes vem um aviso: algo vai se mover num distrito esta noite. Patrulhar ali pega o par no caminho.
- **Mapa dos distritos** (botão ao lado do Dossiê, ou tecla M): teia de distritos com leylines, donos, classes, base e aviso, mais o jornal dos últimos dias.

Teste: `node dev/city_test.js 40`.

## O Mestre no combate e os contratos geas

Ideias 3 e 5 do `IDEIAS_20.md`.

**Mestre (ideia 3).** Na primeira noite da guerra, você escolhe um Mystic Code e onde fica na luta.

- Mystic Codes:
  - **Casaco reforçado:** o dano que você leva quando é o alvo cai pela metade.
  - **Pistola de balas mágicas:** um tiro por batalha (saúde inimiga −8, exposição +2).
  - **Talismã de transferência:** uma fuga garantida por guerra, sem gastar Selo.
  - **Gema carregada:** Od +20 em cada batalha.
  - **Olho do familiar:** você vê quando é o alvo, e o Servo bloqueia sem levar dano.
- Posição: atrás do Servo (metade da chance de ser o alvo), ao lado (Od +5) ou na frente com ele (Od +12, chance de ser o alvo 1,6 vez maior). Dá para mudar à noite.
- Inimigos espertos (caçadores, ardilosos, assassinos, executores) às vezes ignoram o Servo e miram em você, até duas vezes por batalha. Você escolhe:
  - o Servo entra na frente e leva o golpe;
  - você tenta desviar e, se falhar, se fere.
- Ferimentos sem tratamento doem toda manhã. "Cuidar das feridas" resolve com magia de cura ou com 4 de riqueza. Depois de 4 dias, o ferimento vira uma cicatriz que fica para o resto da vida e aparece no Dossiê.

**Geas (ideia 5).** À noite, "Firmar um contrato" com uma equipe cujo esconderijo você conhece. Cada contrato tem uma condição:

| Condição | Vigência | Castigo de quem quebrar |
|---|---|---|
| Não agressão | 3 noites | dor (saúde do Mestre e do Servo −15) |
| Divisão de território | 5 noites, ninguém toma distrito do outro | marca na mão (exposição +15) |
| Troca de informações | imediata (+30 sobre outra equipe, exposição +4) | — |
| Defesa mútua | 5 noites, informação toda manhã | circuitos queimados (mana −10, mana do Servo −20) |
| Refém | 4 noites, +40 de informação sobre eles; só com equipe mais fraca | saúde do Servo −25, confiança −10 |

- A chance de aceite depende do temperamento, da situação deles e da sua reputação.
- Quebrar um contrato cobra o castigo, derruba a reputação e sai no jornal da guerra.
- Atacar um aliado pelas costas sem contrato custa meia reputação.
- Equipes ardilosas ou orgulhosas às vezes assinam já de olho na brecha: "eu não vou atacar você" não diz nada sobre o Servo.

Testes: `node dev/master_test.js 40` e `node dev/geas_test.js 40`.

## Mestres inimigos que aprendem

Ideia 4 do `IDEIAS_20.md` (`dev/v2/foe.js`).

- **Arquétipo:** cada Mestre inimigo tem um, tirado da tática dele e de um hash do nome. O hash não consome o gerador aleatório, então sementes e replays antigos não mudam de rumo.
  - **Caçador de Mestres:** mira você com mais frequência.
  - **Duelista honrado:** poupa o seu Servo uma vez quando ele está quase caindo.
  - **Covarde das armadilhas:** +6 no primeiro golpe quando você invade sem reconhecer o terreno.
  - **Fanático do desejo:** luta mais forte ferido e não estuda ninguém.
  - **Protetor de civis:** segura o primeiro golpe na cidade e aceita contratos com mais facilidade.
  - **Traidor serial:** aceita contratos com facilidade, mas sempre deixa uma brecha.
  - O arquétipo aparece numa fala no primeiro encontro e no dossiê ("Mestres que você enfrentou").
- **Aprendizado:** a guerra guarda o que você fez em lutas anteriores (`S.war.hab`). Um inimigo só lê esse histórico se já lutou com você antes ou se a guerra já passou do dia 6 (boatos). A escolha atual nunca entra na conta. Os hábitos e as respostas:
  - **Sempre mira o ponto fraco:** ele cobre o ponto antes.
  - **Abre com o Fantasma Nobre:** ele espera o golpe.
  - **Recua quando ferido:** ele fecha a rota de fuga.
  - **Só espera para contra-atacar:** ele finge o ataque.
  - **Repete o mesmo ataque mágico:** ele lê o golpe. Esse hábito é uma proporção, então some quando você varia.
- Quando ele lê, o log diz ("ele esperava isso"), e o dossiê lista os hábitos lidos.

Teste: `node dev/foe_test.js 40`. As vidas pares jogam com vícios fixos e as ímpares no automático. O teste confere que cada reação acontece só com o hábito correspondente já lido.

## A próxima geração

Ideia 10 do `IDEIAS_20.md`. Quando uma vida que passou pela guerra termina com um filho vivo (ou com um irmão, que deixa um sobrinho), a tela final mostra **"Nascer como herdeiro"**. O pacote fica salvo em `cupnight.heir.v1` e é aplicado no próximo nascimento.

- **Herança:** sobrenome e cidade da família, Circuitos Mágicos (o maior entre os do filho e os do pai menos 1, até 5) e 40% da riqueza (no máximo 60). O herdeiro também recebe a lembrança do Servo, com mais chance de invocá-lo; se o Servo vier, a confiança começa +15.
- **Infância assombrada:**
  - aos 7 anos, a história do pai ou da mãe;
  - aos 12, uma das quatro: a marca de um contrato quebrado cobra o preço, o antigo aliado vira professor, o antigo inimigo passa na porta, ou cartas da família;
  - aos 16, um sonho com o Servo.
- **Guerra de sangue:** o Graal reconhece a família.
  - Se o pai ou a mãe venceu, os outros vigiam você (exposição +10).
  - Se morreu, a leyline lembra (mana do Servo +15).
  - Um participante carrega o rancor da geração anterior e vem atrás de você.
- **Três gerações:** a terceira não deixa herdeiro. Se ela sobrevive à guerra, a tela final mostra "O fim de uma linhagem" com a árvore das três gerações.
- O pacote vem do aparelho do jogador, então o motor limita todos os valores. Ele também passa por `segNewLife` para o replay do servidor bater.

Teste: `node dev/heir_test.js 30`.

## Ficha, laços e duelo

- **Criador de aparência:** depois da cena de origem, o jogador escolhe penteado, cores, roupa e um detalhe. O retrato é desenhado em SVG e não muda atributos. Dá para manter a aparência na vida seguinte.
- **Dossiê** (botão com o retrato no topo, ou tecla D): ficha com radar de parâmetros, magia aprendida e Servo; mapa de laços com família, amigos, rival, mentor, amores, colegas, Servo e Mestres conhecidos; cartas de relação com afinidade, traços e uma lembrança de cada pessoa.
- **Duelo:** antes de cada batalha, uma apresentação de 5,6 s com sol vermelho, pincelada, kanji (決闘, 決戦 ou 夜襲), os dois lados e o selo de classe. Clicar pula.
- **Miyamoto Iori** (Saber, versão de fã de Samurai Remnant) entrou na rota da Lua Crescente, com falas, desejo e cenas com Musashi e Yamato Takeru.

O código desta camada fica em `dev/v2/` e entra no `index.html` com `node dev/v2/build.cjs`, que confere as traduções antes de gravar.

## Rotas raras de guerra

Em poucas vidas, o convite para a guerra muda de forma (fora do modo multijogador e de outras rotas especiais):

- **SE.RA.PH** (Fate/EXTRA): a guerra vira o torneio da Moon Cell. Dias ímpares são de arena (dois códigos de gatilho, exploração e observação do adversário); dias pares são o duelo. Quem perde o duelo, o julgamento ou o Servo é deletado. O Servo é designado pela Moon Cell, sem catalisador. Ao fim, a vida volta à cidade de origem.
- **Ritual da Lua Crescente** (Fate/Samurai Remnant): o ritual de Keian volta a acontecer em Tóquio. A lua se enche a cada Servo que cai, e dois Servos errantes sem Mestre andam pela cidade, um deles oferecendo pacto. É uma extrapolação de fã: no original, o ritual acontece em Edo.
- **Grande Guerra do Graal** (Fate/Apocrypha): Trifas, 7 contra 7. O jogador escolhe a facção Negra ou a Vermelha, e os aliados da mesma facção não se atacam até a aliança se desfazer (fim da facção rival, o Jardim Suspenso no dia 8 ou o dia 11).

Novos Servos: Nursery Rhyme, Arcueid Brunestud, Alexandre Dumas e Pale Rider. Iori, Nursery e Arcueid ganharam sprite de duelo e retrato recortado do sprite (traço diferente dos retratos chibi; trocar o `.webp` em `public/assets/portraits/` quando houver arte no estilo). Dumas e Pale Rider não têm arte na pasta de sprites: usam a silhueta da classe. Textos novos em pt, en e ja; es, ru e zh usam o inglês onde faltar tradução própria.

### Sprites de duelo
- `dev/duel_map.json`: id do Servo → chave exata do `duel_index.json` (`S###`). Conferido visualmente, retrato contra sprite. Os números `S###` são o número de coleção do Servo; os 14 últimos (Iori, Ricardo I, Odisseu, Hipólita, Circe, Prelati, Pentesileia, Dom Quixote, Shingen, Ptolomeu, Sheba, Huyan Zhuo, Lilith, Yamato Takeru) saíram da lista pública da Atlas Academy e foram conferidos numa folha de contato. `KEEP=1 node dev/duel_sprites.cjs` gera só os arquivos que faltam. Na tela de duelo, os sprites de Servo olham para a esquerda e o lado do jogador é espelhado; as silhuetas de classe olham para a direita e o espelho se inverte. Servo sem chave usa a silhueta `CLASS_*` da classe; Avenger, Ruler, Moon Cancer e Alter Ego ficam com o ideograma.
- `node dev/duel_sprites.cjs` (precisa de `puppeteer-core` e do Chrome) recorta e converte para WebP ≤560 px em `public/assets/duel/`, e gera `duel.json`.
- No jogo: abertura do duelo, corte de NP (`np_sprites` ou o estágio mais alto) e palco acima dos cartões da batalha. O estágio segue o dia da guerra (1–4, 5–9, 10+). Um traje fixo por vida aparece em 1 de cada 5.

### Etapas do Apocrypha
A rota segue em ordem: convite → invocação → montagem → facção → conselho → Jardim Suspenso → ruptura → guerra livre. A partir do dia 2, enquanto a aliança existe, a facção se reúne em conselho: atacar juntos (informação sobre todos os rivais), guardar o reduto (vida e confiança) ou agir sozinho (muita informação sobre um rival, menos para os aliados). `dev/alt_test.js` confere a ordem.

## Finais de desejo realizado

Quando o Graal limpo realiza o desejo do Servo, cada um tem uma cena própria, ligada à lenda. O jogador escolhe entre ir junto ou deixar o Servo ir sozinho, e cada escolha tem um desfecho. São 148 Servos. Alexandre e Salomão mantêm o ramo exclusivo que já tinham. Os 14 Servos com um rival na lenda abrem a cena com o duelo contra ele (por exemplo Okita e Hijikata, Pentesileia e Aquiles, Kagetora e Shingen, Munenori e Musashi).

- Textos: `dev/wish_ev/b1.json` a `b5.json`, no formato `{id:{r?, ko:[título, cena, junto, sozinho], en, pt, ja}}`.
- `node dev/wish_ev/build.cjs` valida (Servo existe, rival existe, 4 idiomas completos, todo Servo coberto), grava `WISH_EV` em coreano no motor e as traduções em `x1208.js`. Depois, troque o `?v=` do `x1208.js` no `index.html`.

### Cinemáticas das rotas raras
As três rotas raras têm cinemáticas em canvas com câmera 3D, no mesmo formato das cenas da Silver Valley. São 14 cenas:

| Rota | Cenas |
|---|---|
| SE.RA.PH | Terra arruinada e cápsula criogênica, chegada, rodada, vitória e final |
| Lua Crescente | chegada, lua enchendo, pacto e final |
| Apocrypha | chegada, escolha de facção, Jardim Suspenso, ruptura e final |

- Código: `dev/altcx/altcx.js`, injetado no motor entre os marcadores `ALTCX1208`.
- Peças 3D: Jardim Suspenso, Castelo Millennia e Grande Graal, modelados no Blender e renderizados com fundo transparente em `public/assets/fx/alt/`. Para gerar de novo:
  `"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python dev/altcx/blender_assets.py -- <pasta>`
  Depois, converta para WebP com ffmpeg.
- Com "sem animações" ligado não aparece nada. No modo leve toca só o som.

### Enredo do SE.RA.PH
- **Antes da guerra:** a Terra está sem mana. O mar engoliu as cidades costeiras e o que sobrou vive de apagões. Para entrar na Moon Cell, o mestre deita o corpo numa cápsula de sono criogênico. Quem perde não acorda mais. Ao fim da guerra, a cápsula descongela e o céu continua cinza.
- **Fase de preparação de cada rodada:** antes de explorar a arena, o mestre tem um encontro no colégio, sorteado entre doze e sem repetir. Os encontros incluem:
  - o adversário no corredor;
  - uma troca de informações;
  - um derrotado se apagando no terraço;
  - uma trégua no almoço;
  - reparos na igreja;
  - notícias da Terra;
  - um acordo até a final;
  - o registro da biblioteca;
  - a enfermaria;
  - o Servo que perdeu o Mestre;
  - o colega de classe que esquece os excluídos;
  - o adversário diante da chave.

  Cada encontro tem três escolhas. Elas dão informação sobre o adversário, enfraquecem o adversário no duelo, mudam a confiança ou recuperam o Servo.
- **Código:** os encontros ficam em `dev/altcx/srmeet.js` e as traduções em `dev/altcx/srplot_i18n.json`. Os dois são injetados com os marcadores `SRPLOT1209`.

### Expansão de combate e encontros (EXP1209)
**Conversa em combate.** "Puxar conversa" abre quatro abordagens. Cada uma pode ser usada uma vez por batalha.
- **Perguntar o desejo:** o comportamento antigo.
- **Falar com o Servo inimigo:** teste de Conhecimento, mais fácil se você souber o Nome Verdadeiro. Se der certo, o inimigo hesita por duas trocas.
- **Provocar:** funciona com inimigos orgulhosos. Se der certo, o inimigo fica descuidado por três trocas. Se falhar, ele se concentra.
- **Propor um acordo:** funciona com quem calcula lucro. Você entrega informação do seu Servo e encerra a noite.

O temperamento do inimigo só aparece na dica quando você já tem 30 de informação sobre ele.

**Táticas novas.**
- **Sondar:** uma vez, nas duas primeiras trocas. Dá informação, custa pouca saúde e reforça o ataque seguinte. Pode revelar o Nome Verdadeiro.
- **Postura de contra-ataque:** dá +10 contra quem ataca primeiro e −8 contra quem espera. Não pode ser usada duas trocas seguidas.
- **Usar o terreno:** uma vez por batalha. O bônus depende da classe e da hora: o Archer pega o ponto alto e o Assassin se esconde nas sombras à noite, por exemplo.

**Narração de abertura.** No início de cada batalha, há uma linha de narração conforme a classe do inimigo.

**Encontros entre mestres** (eventos da noite, cada um uma vez por guerra):
- território neutro na igreja;
- a mão enfaixada e a rua de dia;
- o desafio, que dá bônus contra aquela equipe por dois dias;
- a proposta de trégua: dois dias, nunca na noite final;
- a noite com o aliado;
- a discussão na ponte;
- duas sombras no telhado;
- o número desconhecido.

Rotas raras: a Lua Crescente e o Apocrypha ganharam dois encontros cada.

**Correção:** na noite final, se só restarem aliados (dois ou mais), o Graal desfaz as alianças. Antes, a guerra travava nesse caso.

**Código e testes.** O código fica em `dev/exp/engine.js` e as traduções em `dev/exp/tr.json`. Rode `node dev/exp/build.cjs`: ele valida sintaxe e traduções e injeta tudo no motor entre os marcadores `EXP1209`. O teste `node dev/exp_test.js` joga vidas preferindo as opções novas.

## O véu durante a guerra

Ideia 6 do `IDEIAS_20.md` (`dev/v2/veil.js`). O `w.exposure` que já existia mede o que os **inimigos** sabem de você. O véu é outra conta, `S.war.vl.h` (0 a 100): o quanto o **mundo comum** viu.

- **O que sobe:** cada luta soma pelo bairro onde aconteceu (a população do mapa da cidade), luta de dia (+6), rodadas e Fantasma Nobre (+5, +7 se ele cria um campo, +2 se a lenda é conhecida). O Protetor de civis segura 3. Uma luta grande vira boato, vídeo ou reportagem no log e na lista do mapa.
- **O que desce:** cada manhã sem luta (−4; com luta na véspera, −1) e as escolhas das cenas.
- **Quatro limiares, cada um com uma cena de escolha.** Nenhum é só castigo. A cena abre antes da decisão da noite, uma por noite:
  - **25, o vídeo que se espalha:** apagar memórias (mana e mente), plantar uma explicação (teste de conhecimento), subornar, ou abraçar a fama (confiança sobe, os inimigos aprendem sobre o Servo).
  - **45, a intimação do supervisor:** comparecer, ignorar (a igreja vira inimiga e os dois últimos limiares caem 10), ou denunciar outra equipe.
  - **65, o cerco:** a polícia isola o bairro da última luta por dois dias (ele aparece desligado na patrulha e marcado no mapa) e chega um executor da Associação. As opções são negociar, mudar de esconderijo ou enfrentá-lo.
  - **85, o repórter na sua cola:** apagar a memória dele, usá-lo (toda manhã traz informação de outra equipe, e o véu continua subindo) ou contar tudo.
- **Depois da guerra:** o véu final (e o que você fez com a igreja, a Associação e a fama) vira o ponto de partida do véu do pós-guerra em `pwBigEnsure`. Antes, esse ponto era sorteado. Se o véu passa de 70 ou você contou tudo, o fim da guerra ganha uma linha própria.
- **Saves antigos:** `S.war.vl` nasce vazio quando falta, então guerras em andamento começam com o véu em 0.

Teste: `node dev/veil_test.js 40`. As vidas pares abrem o Fantasma Nobre sempre que podem. Cada cena tem as escolhas feitas em rodízio. O teste confere:
- a ordem das cenas e que nenhuma abre antes do limiar;
- que toda opção de "abafar" baixa o véu;
- que o bairro isolado não pode ser patrulhado;
- que o pós-guerra herda o véu de cada guerra.

## Quem é o Servo inimigo

Ideia 7 do `IDEIAS_20.md` (`dev/v2/deduce.js`). Descobrir a identidade do Servo inimigo deixa de ser só acumular informação até um limite. Agora você também pode deduzir.

- **Pistas.** Junto com a informação (observar, conversar, rastrear, lutar), às vezes cai uma pista tirada da própria ficha do Servo: a lenda de origem, um traço, uma estatística, o objeto que ele carrega ou o jeito do Fantasma Nobre. As pistas fortes (objeto e Fantasma Nobre) só vêm depois de duas fracas. Como saem dos dados, valem para todas as fichas sem texto escrito à mão.
- **Quadro de dedução.** Com 2 pistas aparece a ação da noite **"Deduzir a identidade"**. Ela lista as pistas e mostra quatro nomes da mesma classe: o verdadeiro e até três que batem com parte das pistas. Quem conhece as lendas acerta mais cedo. A opção automática é o nome que bate com mais pistas.
- **Acertar:**
  - revela o nome verdadeiro;
  - aumenta a chance de acertar o ponto fraco;
  - com 3 ou mais pistas, prevê o Fantasma Nobre;
  - no primeiro golpe de cada luta, chamar o nome e o desejo dele faz a lâmina vacilar (+5).
- **Errar:** o nome sai do quadro, o quadro daquela equipe fecha por 2 dias e a próxima luta contra ela começa com −8 ("os preparativos erraram o alvo").
- **Quem esconde o nome** (habilidade 「무관의 무예」) só deixa pistas lutando, e o quadro dele pede 4.
- O caminho antigo continua valendo: com informação suficiente, o nome aparece sozinho, como antes.
- O dossiê ganhou a seção **"Quadro de dedução"**, com as pistas de cada equipe e os nomes descartados.
- Ficaram para depois: provocar o Servo com o nome em conversa durante a luta, pistas vindas de sonhos do Servo aliado (fica com a ideia 1 do `IDEIAS_2.md`) e finais de desejo do tipo "você sabia quem ele era".

Teste: `node dev/deduce_test.js 40`. As vidas pares acertam e as ímpares erram de propósito na primeira tentativa de cada equipe. O teste confere:
- que toda pista vem da ficha verdadeira;
- que o verdadeiro sempre está entre os candidatos;
- que o quadro não abre antes da hora;
- que a opção automática é a que bate com mais pistas;
- os efeitos de acertar e de errar.

## Vínculo que vira poder

Ideia 8 do `IDEIAS_20.md`, em `dev/v2/bond.js`. A dupla Mestre–Servo cresce durante a guerra. Cada ganho com bônus tem um custo no mesmo combate: a evolução troca, não só soma.

- **Primeiro marco (confiança 60+):** cena "등을 맡긴다". Três escolhas:
  - **Interceptação:** +4 quando o Servo está abaixo de 40 de saúde; −3 no primeiro golpe de cada luta.
  - **Combo:** +3 junto da magia do Mestre e do ataque total; −3 no Fantasma Nobre.
  - **Perguntar pelo desejo:** confiança +6, sem efeito no combate. Grava `S.flags.bdWish`.
- **Fantasma Nobre que muda com o uso:** depois de 3 usos, conta se a maioria foi para proteger (defesa, emboscada, aliado junto ou Servo abaixo de 45) ou para acabar com alguém (inimigo abaixo de 45). A cena oferece o formato dominante ou deixar como está.
  - **Muralha:** −4 no golpe; cura 8 a cada uso.
  - **Execução:** +5 no golpe; confiança −4 a cada uso.
- **Segundo marco (confiança 80+, dia 5+, depois do primeiro):** a lenda pode ser reescrita. O Servo se levanta uma vez com 10 de saúde em vez de cair. Em troca, o Fantasma Nobre que mudou volta ao original. Respeitar a lenda dá confiança +4.
- **Descaso:** cada manhã em desconfiança (confiança abaixo de 35) soma uma marca.
  - 2 marcas: **age sozinho** (+2 nos golpes comuns, −3 junto da magia).
  - 4 marcas: **recusa ordens** (30% de chance de −8 no primeiro golpe de cada luta).
  - A confiança de volta desfaz devagar. Enquanto durar o descaso, nenhum marco abre.
- **Fim da guerra:** `S.flags.bdNP`, `bdDuo`, `bdLegend` e `bdRefuse` ficam na vida.
- **Ascensão no retrato:** o sprite de duelo do seu Servo sobe de estágio com a confiança: Stage 1 de início, Stage 2 com 60 e Stage 3 com 80 ou com a lenda reescrita. Não regride. O registro avisa quando o Saint Graph sobe, e o traje alternativo só aparece no último estágio. O Servo inimigo continua mudando pelo dia da guerra.
- **Ficha:** seção "유대의 길" (Caminho do vínculo).
- **Save antigo ou corrompido:** `w.bd` é refeito do zero.

Teste: `node dev/bond_test.js 40`. As vidas se revezam em quatro perfis: confiança alta, descaso, Fantasma Nobre sempre que possível e automático. O teste confere:
- os três marcos abrem, na ordem e nunca antes da hora;
- o Fantasma Nobre oferecido segue o uso dominante;
- toda cena tem escolha real e uma opção automática;
- a lenda reescrita salva o Servo e avisa;
- o descaso chega à autonomia e à recusa;
- nenhum marco abre durante o descaso;
- estado velho é refeito e as flags ficam gravadas.

## Preparação longa: catalisador, ritual e guerra anunciada

Ideia 9 do `IDEIAS_20.md`, em `dev/v2/prep.js`. A guerra passa a ser anunciada anos antes, e o caminho até ela tem decisões. Tudo é opcional: a escolha automática é sempre o atalho para lutar logo.

- **Boatos (3, 2 e 1 ano antes):** registros curtos. Quem sabe da guerra ouve falar dela na Associação. Quem não sabe vê sinais soltos (uma revista, um jornal velho).
  - Dois anos antes, quem sabe da guerra estuda os registros das anteriores. Na primeira noite da guerra, reconhece um rival: inteligência +5 sobre ele.
  - Um ano antes, quem tem catalisador recebe uma carta que sabe o nome dele.
- **A oferta pelo catalisador:** cena "촉매를 사겠다는 사람", logo antes do aparecimento dos Selos de Comando, para quem sabe da guerra e tem catalisador. Três escolhas:
  - **Recusar e guardar (automático):** ele tenta roubar. Teste de mana e conhecimento: se passar, o catalisador fica, mas chama atenção; se falhar, um catalisador some.
  - **Vender e lutar sem catalisador:** fortuna +14 +8 por catalisador. O cálice escolhe alguém parecido com você, e a confiança começa +6.
  - **Vender e ficar fora:** fortuna maior e nenhuma guerra neste inverno (`S.flags.soldCat`). A "segunda guerra" do epílogo ainda pode chamar, como em qualquer recusa. Não aparece em Apocrypha.
- **O ritual:** cena "의식", logo antes de invocar.
  - **Invocar agora (automático):** sem efeito.
  - **Sobre a veia de terra:** mana do Servo +14 e exposição +8.
  - **Com mais sangue:** mana do Servo +22 e saúde −12; pode matar.
  - **Esperar a lua cheia:** mana do Servo +8 e confiança +6.
  - Não aparece na invocação por vínculo, no Moon Cell nem com o catalisador da Agência.
- **Catalisador disputado:** se a carta ou a tentativa de roubo aconteceram e você invoca com catalisador, a exposição começa +6 por nível de calor.
- **Save antigo ou corrompido:** `S.prep` é refeito. `Sim.prep.view()` mostra o estado.
- **Balanço:** o bônus do estudo foi reduzido até as vitórias voltarem à faixa anterior (seeds 9000 e 20000, 400 vidas cada).

Teste: `node dev/prep_test.js 40`. Toda vida sabe da guerra e recebe um catalisador um ano antes. Os perfis giram entre recusar, vender e lutar, vender e sair, e o automático. O teste confere:
- os três estágios de boato e o rival reconhecido;
- a oferta e o ritual aparecem uma vez só, com escolha real e opção automática;
- recusar leva a guardar ou perder o catalisador;
- vender e lutar invoca sem catalisador;
- vender e sair pula a guerra daquele inverno;
- o calor do catalisador aparece no primeiro dia;
- o ritual guarda a escolha, o save velho é refeito e nenhuma noite é pulada.

## Correções a partir de relatórios de vida (12-09)

Dois relatórios de uma mesma Guerra Fiel (dois jogadores) mostraram falhas no multiplayer e texto coreano vazando na versão em português.

**Guerra Fiel (`MPFIX1209`)**
- A guerra falsa (Silver Valley) não é mais sorteada no multiplayer. Antes, um jogador podia ir parar em outra cidade.
- Quem perde a noite decisiva para outro jogador sai da guerra ali. Antes, o jogo seguia sozinho até o dia 21.
- Quem vence a noite decisiva vê a vitória narrada. A baixa de outro jogador diz de quem era a equipe ("a equipe Berserker do jogador X"), mesmo quando as duas equipes têm a mesma classe.
- Golpes que chegam na barreira da noite ficam registrados como noite (antes apareciam como "De dia").
- Os nomes dos outros jogadores aparecem romanizados nas frases traduzidas, sem quebrar a frase.

**Tradução (`TRPW1209`)**
- O módulo pós-guerra (epílogo, finais de desejo de cada Servo, diálogos, cartas, relíquias, herança) foi coberto em pt, en e ja: cerca de 900 frases e 80 moldes com nome novos em `dev/v2/tr.json` e `dev/v2/tpl.json`.
- As partículas coreanas escritas como `이(가)` / `은(는)` viraram as funções `이()` / `은()`, que os moldes `{0~이}` reconhecem.
- A linha "Motivo" do Servo espelho mostrava o código interno (`curiosity`). Agora mostra a palavra.
- Os chips de veredito (`✓ ✗ ◆ =`) são traduzidos um a um.

Testes: `node dev/mpfix_test.js` (Guerra Fiel) e `node dev/pwtr_test.js` (cobertura do pós-guerra, sem navegador).
