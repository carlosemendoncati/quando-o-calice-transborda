# Holy Grail War Game — análise e melhorias do pós-guerra

Clone local de `vouritempo-crypto/holygrailwargame` (sem push, sem deploy).
Autorização do usuário para abrir, editar e testar o clone registrada em 2026-12-07.

## Arquitetura (resumo)

- `public/index.html` — jogo monolítico (~22 mil linhas, ~5 MB). O núcleo é o bloco
  `<script id="sim">` (`Sim`): vida, guerra de 14 dias, epílogo/pós-guerra, saves.
- `src/worker.js` + `wrangler.jsonc` — rotas `/api/` no Cloudflare Workers
  (sincronização, ghost, etc.). Não foi alterado.
- `public/assets/i18n/{en,ja,ru,zhs,zht}.js` — dicionários de tradução gerados
  por `dev/release.py` a partir de um `game.html` de build. A fonte narrativa é
  coreana; frases sem tradução permanecem em coreano (comportamento do jogo).
- `dev/` — scripts de teste/simulação. `dev/sim.js` extrai o bloco `sim` e roda
  vidas inteiras em Node via `vm`; foi o harness reaproveitado aqui.
- Save: `serial()` serializa o estado `S` removendo funções/`pending`; campos
  novos com dados simples em `S` persistem automaticamente. Eventos do epílogo
  usam `S.resumeEv={src:'EP2',id:...}` para retomar após reload.

## Diagnóstico: por que os eventos do pós-guerra repetem

1. **Histórico zerava a cada vida.** `epiTick` sorteava de `EPI_POOL` filtrando
   apenas `E.used` (eventos já vistos *naquela* vida). Entre vidas, nada era
   lembrado: os mesmos eventos genéricos de peso alto voltavam sempre.
2. **Pesos estáticos.** O sorteio era `wpick(c, x=>(x.w||1)*kgPace(x))` — sem
   penalidade por repetição, recência ou tema.
3. **Poucos eventos por vida** (normalmente 8–10 do pool geral), com elegibilidade
   ampla de muitos eventos genéricos; categorias/temas repetiam mesmo com IDs
   diferentes.
4. **Relações pouco persistentes.** Existia aliado de guerra (`S.war.pairs`,
   `S.flags.allyName`) e relacionamento com o próprio Servant (`relOf` etc.),
   mas não um vínculo persistente com o aliado humano nem atitude persistente
   dos Servos inimigos — então as vidas se pareciam demais no epílogo.
5. **Fim do ciclo sem consequência jogável.** `EPI_END` avisava que o Graal se
   encheria de novo (~60 anos), mas as escolhas eram só avisar/passar
   conhecimento/silenciar — sem chance real de outra guerra.

## Mudanças arquivo por arquivo

### `public/index.html` (+191/−8 linhas aprox.)

Novo módulo **PW (pós-guerra expandido)** inserido antes de `EPI_START`,
com estado persistente em **`S.pw`** (dados simples, serializáveis):

- **Anti-repetição robusta**
  - Histórico entre vidas em `localStorage` (`cupnight.epiHist.v1`): contagem e
    última aparição por evento + últimas categorias. Em Node/testes, cai para
    `globalThis.__PW_HIST`.
  - `pwWeight(x)`: peso dinâmico = penalidade por contagem total, cooldown por
    recência (forte até 30 sorteios, médio até 80, leve até 200), penalidade por
    categoria repetida nas últimas escolhas e bônus de relevância por estado
    (aliado vivo, Servos inimigos registrados, saúde baixa, caminho
    magia/relatório vs. vida comum).
  - Aplicado no pool geral do epílogo, no pick de `ep2` (Servant que ficou),
    no pick de `ep3` (Servant que partiu) e num pick secundário do pool.
    Todo evento escolhido é registrado com `pwRecord(id)`.
  - Eventos novos (`PW_EVENTS`) entram no mesmo pool e no resume (`@pool<id>`).

- **Aliados persistentes e relacionamento**
  - `pwDerive()` roda no início do epílogo e deriva de `S.war.pairs`:
    aliados com nome, arquétipo, Servant, vivo/morto, vínculo (`bond` 0–100)
    calculado por duração da aliança, vitória compartilhada, intel, corte/
    traição; e Servos inimigos (abaixo).
  - Eventos encadeados novos: carta do aliado → pedido/dívida do aliado →
    confissão (só adulto, sem cônjuge vivo, vínculo alto, não-irmão) com
    opções de romance adulto, amizade profunda ou distância → vida juntos →
    segredo da guerra pesando na relação. Escolhas ficam em `S.pw.mem` e
    destravam os próximos eventos (memória de escolhas).

- **Servos inimigos com atitude persistente**
  - Atitude −100..100 derivada do que aconteceu na guerra (`fought`, `byMe`,
    Mestre morto por você, corte de aliança, provocação, sobreviveu ao duelo,
    traços como honra/compaixão/ambição) e classificada em
    ódio/obsessão/rivalidade/gratidão/respeito/afeição.
  - Eventos próprios: sombra do inimigo que odeia (preparar, buscar perdão,
    tentar esquecer), vestígio do inimigo que respeita/gosta (guardar,
    registrar, descartar) e discípulo do rival (ensinar, duelar, dispensar).
    Ódio/obsessão também aumenta a chance de outra guerra.

- **Chance de acabar em outra Guerra do Graal**
  - `pwNextChance()`: base + ter sido Mestre, circuitos, vitória, envolvimento
    com magos (caminho magia/relatório), desejo não resolvido, relíquia,
    aliado próximo, Servo inimigo que odeia, lore; penalidades por idade e
    saúde. Teto de 65%. Eventos (relíquia quente, fama, dívida do aliado)
    podem reativar/aumentar a chance via `pwBoostNext`.
  - Ano sorteado: guerra menor em 6–24 anos ou ciclo principal em ~58 anos
    (quando a idade permite). Arco em estágios: presságios → convocação com
    papéis **Mestre / mentor / supervisor / relutante (fugir)** → consequência.
  - Papel Mestre **reutiliza o motor da guerra** (`doSummon`, com a relíquia
    como catalisador quando houver): nova guerra jogável de 14 dias, pares
    novos, e o epílogo seguinte deriva relações da segunda guerra também.
    Bloqueado se idade > 78, saúde < 20 ou Servant morando com você
    (nesses casos restam mentor/supervisor/relutante).
  - Anti-loop: no máximo uma volta como Mestre; após 2 guerras a chance é 0.

- **Outros eventos novos de qualidade** (encadeados/variação por estado):
  aniversário/trauma da guerra (luto, terapia, trabalho), fama e conselhos,
  relíquia que esquenta, deixar legado para o próximo (aluno/filhos/registro).
  Total: 12 eventos novos no pool + arco de outra guerra em 3 estágios.

- **Compatibilidade de save/migração defensiva**
  - `pwEnsure()` cria/migra `S.pw` se ausente (save antigo) e normaliza tipos;
    é chamado em `startEpilogue` e em todo `epiTick`.
  - `S.pw` entra no snapshot/save por ser dado simples em `S` (testado).

- Export de teste: `Sim.pw = {ensure, weight, record, hist, events, nextChance, nextStep}`.

### `public/assets/i18n/en.js` (+3 linhas)

Override no fim do arquivo com títulos/escolhas/corpos dos eventos novos em
inglês (`Object.assign(window.I18N_EN, …)` + templates com `{0}` em
`I18N_EN_T`). Textos de resultado sem entrada e os demais idiomas
(ja/ru/zhs/zht) caem no coreano, que é o comportamento padrão do jogo.
Atenção: `dev/release.py` regenera esse arquivo a partir do build — ao rodar
o release, reaplicar o bloco final ou mover as entradas para a fonte.

### `dev/pw_test.js` (novo)

Teste reproduzível em Node (sem navegador): anti-repetição, caminho
aliado→relacionamento, Servo que odeia, Servo que respeita/gosta, outra
guerra como Mestre, snapshot/migração.

## Como testar localmente

```bash
cd ~/workspace/holygrailwargame
node dev/pw_test.js public/index.html        # cenários do pós-guerra
node dev/sim.js public/index.html 20 '{"seed":7}'   # 20 vidas completas
cd public && python3 -m http.server 8765     # abrir http://127.0.0.1:8765/
```

## Testes executados e resultados (reais)

- Sintaxe: `node --check` no bloco `sim` extraído, em `src/worker.js` e em
  `public/assets/i18n/en.js` — OK.
- `node dev/pw_test.js public/index.html` — **PW_TEST_OK**:
  - Anti-repetição (simulação: pool elegível de 60 eventos com pesos
    enviesados, 1.000 vidas × 10 eventos, mesmo RNG): sobreposição média com
    as 3 vidas anteriores caiu de **5,13 → 3,75 eventos (−27%)**.
  - Aliado→relacionamento: vínculo chegou a 100, estágio 3 (romance adulto),
    eventos de vida juntos e segredo dispararam em cadeia.
  - Servos inimigos: atitude −92 classificada como ódio; +54 como afeição;
    eventos correspondentes dispararam.
  - Outra guerra: chance calculada 0,62 no cenário forçado (circuitos altos,
    relíquia, vitória compartilhada); ao escolher Mestre, `phase='war'`,
    7 pares novos gerados pelo motor, papel registrado como `master`.
  - Save: snapshot contém `pw`; save sem `pw` é migrado por `pwEnsure()`.
- `node dev/sim.js public/index.html 20 '{"seed":7}'` —
  `{"lives":20,"wars":20,"err":0}` (20 vidas completas sem erro).
- Servidor local: `index.html` e `assets/i18n/en.js` responderam HTTP 200.

## Limitações

- Romance com aliado exige protagonista adulto no epílogo, vínculo alto e
  ausência de cônjuge vivo; não há sistema de idade do aliado (o jogo não
  registra), então o arquétipo de irmão é excluído e o restante assume adulto.
- Segunda guerra reutiliza o motor, mas flags narrativas da primeira guerra
  (desejo, relacionamento antigo, família) não foram reescritas para um
  “new game+” completo; o epílogo pós-segunda-guerra deriva relações novas,
  mas alguns eventos antigos podem soar repetidos de contexto.
- Traduções novas só em inglês (títulos/escolhas/corpos); resultados e
  ja/ru/zhs/zht ficam em coreano até alguém traduzir na fonte do release.
- O histórico anti-repetição é por navegador/dispositivo (`localStorage`),
  não sincroniza entre aparelhos.
- Não foi feito teste manual jogando no navegador; a validação foi por
  simulação em Node + servidor estático.

## Licença

Não há arquivo de licença na raiz do repositório. O README descreve o jogo
como simulação fan-made não oficial de Guerra do Santo Graal. Tratar como
código sem licença explícita: uso local/estudo; redistribuir ou publicar
exigiria permissão do autor (e atenção aos direitos da franquia Fate).

## Ideias futuras priorizadas

1. **New game+ narrativo da segunda guerra**: Servant inimigo que odeia volta
   como par garantido; aliado vira mentor/supervisor com falas próprias;
   desejo antigo pode ser revisitado.
2. **Cooldown duro opcional**: excluir eventos vistos nas últimas N vidas
   quando o pool elegível for grande, além do peso dinâmico.
3. **Mais arcos encadeados por estado**: fama→caçadores de relíquias,
   trauma→dependência/recuperação, aluno→herdeiro da guerra seguinte.
4. **Sincronizar histórico anti-repetição** no bundle de sync existente
   (`src/worker.js`), para valer entre dispositivos.
5. **Traduzir resultados e demais idiomas** na fonte (`game.html` do build)
   para o `dev/release.py` não apagar as entradas.
6. **UI de relações**: mostrar aliados/Servos inimigos e atitudes no painel
   de status do epílogo.
7. **Balanceamento com telemetria local**: medir frequência real dos eventos
   do pool em simulações longas e ajustar pesos base dos mais repetidos.

---

## Rodada 2 — EXTRA / Grand Order / Apocrypha, diálogos e legado

Pedido: novos eventos inspirados em Fate/EXTRA, Fate/Grand Order e
Fate/Apocrypha, diálogos Mestre–Servo, chance de o personagem ou seu
filho/descendente aparecer na história, e ideias novas. Textos originais,
sem copiar falas/assets oficiais. Total novo: **27 eventos de pool**
(pool PW: 12 → 39) + **10 tópicos de diálogo** com escolhas.

### Famílias inspiradas (cadeias com memória em `S.pw.mem`)

- **EXTRA (4)** — `pw_extra_signal → npc → arena → record`: sinal de um
  registro lunar (“você ainda não foi deletado”), NPC/guia que ganha
  consciência e pede um nome, arena de eliminação semanal contra dados de
  um Servo inimigo/aliado, e a escolha final de preservar/apagar/deixar
  mensagem no registro. Condição inicial: lore ≥ 30, relíquia ou caminho
  mágico/relato do epílogo. Consequências: lore/mana/vínculo/atitude do
  Servo inimigo e legado garantido se deixar mensagem.
- **Grand Order (5)** — `pw_fgo_observatory → singularity → lostbelt →
  beast` + `pw_fgo_festival`: observatório da ordem humana, Singularidade
  de um dia que se repete, aldeia de história podada (Lostbelt) que você
  pode salvar/registrar/denunciar, calamidade tipo Beast (lutar/selar/
  evacuar) e festival sazonal absurdo com Servos invocados fora de guerra.
  Condição inicial: lore ≥ 25, vitória/compartilhada ou aluno.
- **Apocrypha (5)** — `pw_apo_factions → ruler → homunculus → greatwar →
  heart`: recrutamento pelas facções Vermelha/Preta ou neutralidade,
  mediador tipo Ruler, homúnculo que pede nome/liberdade (pode virar
  aluno), rumor de Grande Guerra 7x7 (aumenta chance de outra guerra) e
  Servo jovem que herdou vontade/coração de um caído (mexe na atitude do
  Servo inimigo e no vínculo do aliado).

Cadeias em andamento têm peso ×1,8 para não ficarem órfãs; cada etapa
exige a anterior (`mem.extra/fgo/apo` = estágio).

### Diálogos Mestre–Servo (10 tópicos)

Desejo, medo, comida/cotidiano, nome verdadeiro, promessa, pós-batalha,
cidade, desaparecimento, manhã comum e próxima geração. Cada diálogo tem
3 escolhas, fala extra por classe do Servo e menção ao traço de
personalidade; afeta confiança na guerra (`trust`), vínculo/vontade no
pós-guerra e `mem.dlgBond`. Durante a guerra, a ação “conversar” tem 50%
de virar diálogo com escolhas (em vez de só log); no pós-guerra entra pelo
pool (`pw_talk_kitchen/echo/future`) se o Servo ficou ou há eco/confiança.
Anti-repetição: `S.pw.talkHist` + histórico global `dlg_*`; tópicos só
repetem quando todos do contexto já foram vistos.

### Legado histórico e filho/descendente (6 eventos + persistência)

- **Pontuação de fama** (`pwFame`): vitória/compartilhada, guerras, lore,
  vínculo, aliado, atitude de inimigos, escrita, aluno, parceiro, filho,
  desejo, idade e finais das cadeias EXTRA/FGO/Apocrypha.
- **Registro entre vidas**: ao morrer (ou em eventos de legado), chance
  `clamp(fama/160, 5%, 75%)` de gravar o personagem em
  `localStorage['cupnight.legacy.v1']` (nome, cidade, ano, Servo, desfecho,
  desejo, fama, filho e parceiro). Em vidas seguintes, chance
  `clamp(8% + fama/300, até 45%)` de o legado aparecer: rumor de infância
  (“o Mestre que…”, +lore/vontade) ou sangue descendente (circuito +1,
  +lore/mana, flag `legacyBlood`).
- **Eventos**: rumor na cidade, registro na Associação/museu/rua, nascimento
  ou adoção de filho (só adulto, com parceiro morando junto ou cônjuge
  vivo; filho entra em `S.fam.kids` com circuitos herdados), Selos no filho
  adolescente (ensinar, passar relíquia ou esconder), filho convocado para
  guerra futura (mentor, substituir ou respeitar) e eco heroico se a fama
  for alta (≥ 70) — o nome encosta no Trono e pode ser “citado” depois.

### Ideias originais novas (4)

1. **Leilão de memórias**: vender a memória mais dolorosa por riqueza/saúde,
   recusar, ou comprar a memória de outro Mestre.
2. **Clima que lembra a guerra**: neve em pleno verão na cidade; caminhar,
   ritualizar ou fingir fenômeno meteorológico.
3. **Correio dos Mestres mortos**: carta sem remetente; ler, entregar ao
   aliado ou queimar (mexe em vínculo/atitude).
4. **Escolinha de magos**: ensinar crianças com circuitos, abertamente ou
   escondido da Associação; gera aluno e legado.

### Saves, i18n e testes (rodada 2)

- `S.pw` migrado para `v:2` com `talkHist` defensivo; saves antigos sem os
  campos novos continuam carregando (teste de migração da rodada 1 segue
  passando). Legado e anti-repetição vivem em `localStorage`, fora do save.
- i18n: 136 títulos/escolhas novos traduzidos em `en.js`; corpos/resultados
  novos e demais idiomas caem no coreano (limitação documentada).
- `dev/pw_test.js` estendido: cadeias EXTRA/FGO/Apocrypha completas,
  4 eventos originais, diálogo na guerra (confiança 50 → 55) e pós-guerra,
  filho → Selos → guerra do filho, rumor/registro/eco, legado persistido
  com filho e aparição em vida seguinte (sangue descendente), ids únicos.
  Resultado: `PW_TEST_OK` (pool PW = 39: extra 4, fgo 5, apo 5, orig 4,
  legacy 6, talk 3, além dos 12 da rodada 1).
- Simulação: `node dev/sim.js public/index.html 60 '{"seed":11}'` →
  60 vidas, 60 guerras, 0 erros. Servidor local: `index.html` e `en.js`
  HTTP 200. Sem push, sem deploy.

---

## Rodada 3 — 5 grandes coisas

Pedido final: pensar em 5 grandes coisas novas e aplicar. Foram implementados
**5 sistemas persistentes** em `S.pw.big` (save migrado para `S.pw.v=3`, com
migração defensiva de saves v2/sem `pw`), cada um com cadeia própria de
3 eventos no pool (15 eventos novos; pool PW 39 → 54), estado, escolhas,
consequências e integração com fama (`pwFame`), chance de outra guerra
(`pwNextChance`), anti-repetição (categorias `veil/base/debt/grail/factions`
e peso ×1,9 para cadeias em andamento) e relações existentes. Um tick anual
no epílogo (`pwBigTick`, 1× por ano) faz heat/intel/juros/corrupção evoluírem
mesmo fora dos eventos. Títulos/escolhas novos em inglês em `en.js`
(60 entradas); corpos/resultados e demais idiomas caem no coreano, como antes.

### 1. Véu e reputação (`veil`)
Segredo da magia contra fama pública. Estado: `exposure`, `cover`, `heat`,
`stance` (hidden/myth/open). Cadeia: vídeo vazado → auditoria da
Associação/Igreja → preço da lenda. Esconder aumenta cobertura; virar mito ou
publicar a verdade aumenta exposição, fama/legado e heat; heat alto aumenta a
chance de outra guerra e o peso dos eventos do Véu. Por que é grande: toda
vida pós-guerra passa a ter uma tensão permanente entre ser lembrado e estar
seguro, e isso conversa com legado, facções e outra guerra.

### 2. Base e guerra de informação (`base`)
Território jogável: casa, arquivo ou café. Estado: `kind`, `level`, `intel`,
`wards`. Cadeia: fundar base → informante/aliado como chefe de intel/
rastrear Servo inimigo → cerco à base (resultado depende de `wards+intel`).
Intel e wards reduzem a chance de ser arrastado para outra guerra e protegem
contra dívidas/heat; aliado e atitude de inimigo entram nas escolhas. Por que
é grande: o personagem ganha um lugar no mapa e uma rede, não só eventos
soltos — e esse lugar pode ser atacado, vendido como isca ou abandonado.

### 3. Contratos e dívidas mágicas (`debt`)
Livro-razão persistente: `ledger[]` (credor, valor, tipo, vencimento,
pago/default), `credit`, `defaults`. Cadeia: contrato (informação ou assumir
dívida do aliado) → vencimento (pagar, prorrogar com juros ou dar calote) →
visita do credor. Juros anuais após o vencimento; calote derruba crédito,
aumenta heat e a chance de outra guerra; pagar aumenta crédito. Dívidas também
nascem de outros sistemas (ex.: lidar com as famílias antigas). Por que é
grande: favores viram obrigações com memória, e o aliado pode ser protegido
ao custo de você dever no lugar dele.

### 4. Graal corrompido e preço do desejo (`grail`)
O desejo não termina com a guerra. Estado: `corruption`, `price`, `stance`
(heard/refused/shared/bargained/cautious/defied/paid/deferred). Cadeia:
sussurro do cálice negro → barganha → acerto de contas. Barganhar dá mana e
aumenta corrupção/preço e a chance de outra guerra; pagar encerra; dividir
com o aliado fortalece o vínculo; adiar empurra para a próxima guerra.
Corrupção inicial nasce do desejo e de Servos inimigos que odeiam. Por que é
grande: transforma o desejo — o centro de Fate — num arco longo com preço,
não num texto de encerramento.

### 5. Facções vivas e agenda da cidade (`factions`)
Associação, Igreja, famílias antigas e a própria cidade com standing
−100..100 e `agenda`. Cadeia: convites das três potências → disputa por
território/veia espiritual (mediar, tomar partido ou evacuar civis) → como a
cidade lembra (festival sem nome, purificação ou arquivo selado). Standing
mexe em heat, corrupção, dívida, legado e chance de outra guerra; a cidade
vira personagem com memória. Por que é grande: o mundo continua se mexendo
sem você, e suas escolhas mudam quem manda na cidade depois da guerra.

### Testes (rodada 3, resultados reais)
- `node dev/pw_test.js public/index.html` → `PW_TEST_OK`, incluindo seção 12:
  as 5 cadeias completas (stage 3 em todas), base `house` nível 2/intel 54,
  dívida paga com crédito 76, Graal `paid` com preço 0, cidade +56;
  calote separado aumenta a chance de outra guerra (0,627 → 0,65, teto);
  migração v2→v3 e sem `pw`; 15 eventos `pw_big_*`, pool total 54.
  Anti-repetição anterior mantida (5,13 → 3,75, −27%).
- Sintaxe: `node --check` no bloco `sim`, `src/worker.js` e `en.js` — OK.
- `node dev/sim.js public/index.html 60 '{"seed":11}'` → 60 vidas,
  60 guerras, 0 erros.
- Servidor local: `index.html` e `assets/i18n/en.js` HTTP 200.
- Sem push, sem deploy. Arquivos: `public/index.html`,
  `public/assets/i18n/en.js`, `dev/pw_test.js`, este relatório.

## Rodada 4 — tabu da Origem / guerra única, desejo por Servo, auditoria e ideias da Monika

Pedido: ir atrás da Origem é tabu e, mesmo com interação única até o desejo,
o final não mudava; quebrar o tabu deveria gerar uma guerra única (tipo o
desejo do Iori em Samurai Remnant — guerra que revela quem você é), cada
Servo deveria ter evento baseado no próprio desejo (Okita: lutar até o fim,
combate solo sem ajuda do Mestre), e era para auditar o que "só está por
estar". Adicional: ideias próprias aplicadas, não só listadas.

### 1) Tabu da Origem / guerra única

- Cadeia no pós-guerra (`pw_taboo_door` → `pw_taboo_root` → `pw_taboo_name`),
  elegível com lore ≥ 35, inclinação zeal/taboo ≥ 4, corrupção do Graal ≥ 35
  ou desejo registrado. Escolhas com consequência distinta:
  - **Respeitar o tabu**: corrupção −18, heat −14, Igreja +14, Associação +8,
    fama/legado sobem, chance de outra guerra cai (teste: 0,627 → 0,580).
  - **Quebrar por curiosidade / para salvar alguém / pelo desejo**: o motivo
    fica gravado e muda a guerra única (salvar = confiança +10 e final
    exclusivo; desejo = confiança −6) e os finais disponíveis.
- Quebrar também é possível **no momento do desejo** (`finale`): com
  zeal/taboo ≥ 4, corrupção ≥ 40 ou lore ≥ 60 aparece a escolha "근원의 문을
  두드린다 — 금기", que substitui o desejo normal pela guerra única.
- **Guerra única** reutiliza o motor (`doSummon`, mesmo Servo), com regras
  próprias: todos os pares viram caçadores (`hunter`, `provoked=2`, sem
  aliados), um par é **Servo espelho** (mesmo hero do jogador), o tabu come
  1 Selo (3 → 2), corrupção +35, preço +25, heat +25, Associação −15,
  Igreja −20, famílias +10 e dívida mágica "근원의 문" no livro-razão.
- **Finais próprios** (`pwUniqueFinale`, substitui o finale normal):
  caminho da espada (tipo Iori), vida comum, virar recipiente do Graal,
  apagar a guerra da história (fama cai, exposição/heat zeram), ser lembrado
  só pelo Servo (confiança ≥ 50) e salvar quem motivou o tabu (só motivo
  `save`). Cada final grava `flags.tabooEnd`, afeta fama/legado e leva ao
  epílogo. Testados os 6 finais.

### 2) Evento de desejo por Servo — cobertura 135/135

Inventário: **135 Servos** em `Sim.HEROES`, todos com campo `wish` no código.
Sistema dirigido por dados (`PW_WISH_DATA`): cada Servo tem arquétipo +
cena nomeada própria, e o evento usa o `wish` real do código (nenhum desejo
inventado por cima). Título do evento leva o nome do Servo; escolhas:
ajudar agora / prometer para depois da guerra / questionar (para arquétipos
`none`/`secret`, aceitar o silêncio é a escolha que gera confiança).
Efeitos: confiança na guerra, vínculo, stats por arquétipo, fama, legado,
chance de outra guerra (promessa) e leitura no `grantHero` (desejo já
abraçado/prometido/questionado muda o texto e o bônus do final). Dispara na
conversa durante a guerra (45%, dia ≥ 2) e no pós-guerra (`pw_wish_servant`),
com consequência posterior (`pw_wish_aftermath`).

| Arquétipo | Servos | | Arquétipo | Servos |
|---|---:|---|---|---:|
| glory (nome/glória) | 21 | | create (obra/criação) | 12 |
| protect (proteger) | 16 | | duel (combate final) | 11 |
| atone (expiação) | 15 | | reunion (reencontro) | 10 |
| freedom (liberdade) | 14 | | none (sem desejo) | 10 |
| love (vínculo/casa) | 13 | | revenge (vingança) | 8 |
| human (tornar-se humano) | 3 | | secret (segredo) | 2 |

Total: **135 de 135 Servos com evento nomeado**, 12 arquétipos, 1 bespoke.

- **Okita (bespoke)**: pede para lutar sozinha até o fim; sem comandos, sem
  ajuda. Escolhas: respeitar e assistir (vence e vive com isso — confiança
  sobe, HP cai — ou cai lutando feliz, Servo morre e a guerra é perdida),
  intervir com Selo (ela recusa; Selo gasto, confiança −25, "nunca perdoa"),
  bloquear com o corpo (saúde −15, confiança −18) ou chamar o aliado
  (vínculo do aliado e dela caem). Na conversa da guerra, Okita tem
  prioridade (65%, dia ≥ 2). Testados vencer, cair e intervir.

### 3) Auditoria "só está por estar"

Método: análise estática de `S.flags.*` — 179 flags escritas; **24 sem
nenhuma leitura** além da atribuição (contagem de referências `.flag` igual
ao número de escritas, sem referências por string):

`awAge, pet, taughtKid, hidKid, hidSeal, bbHijack, bxFive, bookshop,
kgTrace, kgBindDuel, breakFade, legacyEcho, legacyHero, legacyBlood,
bxSwY, handTaken, stayBack, mudDry, shardBroke, shadeSent, relCrestEnd,
relGod, relMoveOn, grave`

Conectadas com consequência real (14): `pet, bookshop, taughtKid, hidKid,
hidSeal, handTaken, awAge, grave, relGod, relMoveOn, stayBack, legacyBlood,
legacyEcho, legacyHero` — agora afetam fama/legado (`pwAuditFame`, até
+18 no teste), chance de outra guerra (`taughtKid/bookshop/hidSeal`) e o
evento `pw_audit_keepsakes` (lembranças: pet, chave do livreiro, magia
ensinada ao filho, mão perdida, túmulo etc. viram registro/legado).
Restantes documentadas sem conexão (10, marcadores internos de sistemas
específicos — BB, caixas/relacionamentos — cuja leitura é o próprio fluxo
que as escreve; conectar sem redesenhar esses sistemas seria enfeite):
`bbHijack, bxFive, bxSwY, kgTrace, kgBindDuel, breakFade, mudDry,
shardBroke, shadeSent, relCrestEnd`.
Stats principais (mana/lore/health/will/bond/wealth/focus/circuit) já tinham
leituras reais; `notes/lastWords` são registro final, não filler.

### 4) Ideias da Monika (aplicadas e testadas)

1. **Carta que o Servo deixou** (`pw_mono_letter`): ler / queimar sem ler /
   passar ao próximo — afeta vínculo, legado e vira aluno.
2. **Cicatriz do Selo como bússola** (`pw_mono_scar`): usar como bússola
   (intel +20, chance de outra guerra), esconder (cobertura/heat) ou mostrar
   (exposição, cidade, legado). Conecta `sealScar/handTaken`.
3. **Preço do nome** (`pw_mono_name_price`): a Associação compra seu nome da
   história — vender (riqueza, some do mapa, fama −8, outra guerra −0,03),
   guardar (legado) ou dar à próxima geração (aluno + legado).

### Estado, migração e testes (Rodada 4)

- `S.pw.v` 3 → **4** (`pw4Ensure`: `taboo`, `wishEv`, `mono`), migração
  defensiva testada (v3 sem os campos e save sem `pw`).
- Eventos PW: 54 → **63** (9 novos: 3 tabu, 2 desejo, 3 Monika, 1 auditoria).
- `node dev/pw_test.js public/index.html` → **PW_TEST_OK**, incluindo:
  tabu respeitado (fama 106 → 114, chance 0,627 → 0,580); quebrado nos 3
  motivos (6 caçadores, espelho, Selos 2, corrupção 43, dívida do tabu);
  6 finais únicos (fama 109–151 conforme o final); cobertura de desejo
  135/135, 12 arquétipos; amostragem de 12 Servos (Artoria, Emiya,
  Gilgamesh, Jeanne, Karna, Scáthach, Solomon, BB, Mordred, Musashi,
  Sigurd, Atalanta) com evento nomeado e confiança subindo; promessa →
  consequência; Okita vence (confiança 85, HP 58), cai lutando e intervenção
  recusada (confiança 70 → 45, Selos 3 → 2); auditoria 24 órfãs / 14
  conectadas / bônus de fama 18; 3 ideias da Monika; simulação de 40 vidas
  novas sem erro; anti-repetição mantida (5,13 → 3,75, −27%).
- Servidor local: HTTP 200. Sem push, sem deploy.
- Limitações: textos novos em coreano (fonte do jogo) com títulos/escolhas
  traduzidos em `en.js`; corpos caem no coreano nos outros idiomas, como nas
  rodadas anteriores. A guerra única reutiliza o motor de 14 dias (regras e
  finais próprios, mas não é um motor separado).

## Rodada 5 — Desfechos para os outros Servos

Pedido: "Pode fazer mais desfechos para os outros servos vai pensando e
codando e aplica tudo". Antes, só a Okita tinha desfecho próprio; os demais
caíam no final genérico do desejo/permanência/partida.

### Sistema de desfecho por Servo (`pwServantEnding`)

- Ligado a todos os caminhos de final: desejo puro (`fulfilled`), desejo
  torcido pelo Graal corrompido (`twisted`), Servo permanece (`remains` /
  `remainsDark`), partida em paz (`parting`), sacrifício ao quebrar o Graal
  (`sacrifice`), queda/derrota (`fallen`), desejo negado (`denied`, ex.:
  Iskandar sem âncora), recusa do Graal corrompido (`refused`), desejo do
  Mestre, guerra única do tabu (`taboo`) e fallback em `warOver`
  (sobreviveu/caiu). Okita solo também registra desfecho
  (venceu = fulfilled, caiu = sacrifice, intervenção = denied).
- Consequência real, não flavor: fama (`endFame` entra em `pwFame`), legado
  (registro grava `ending`/`endingKind`), vínculo/stats, e no torcido
  corrupção +18, preço +20, heat +10, dívida mágica "preço do desejo" no
  livro-razão e chance de outra guerra +0,05; cumprido/permanecer reduz a
  chance; sacrifício/queda aumenta. Aliado e Servo inimigo também reagem.
  Relíquia do Servo vira herança (`flags.heirloom` + `S.relics`) e, com
  confiança alta ou desfecho bom, grava eco para a próxima guerra.

### Cobertura: 135/135 desfechos nomeados únicos

| Tipo | Servos |
|---|---:|
| Bespoke (título + 4 textos próprios: cumprido/torcido/permanecer/partida) | 58 |
| Dirigido por dados (cena nomeada da Rodada 4 + arquétipo + desejo/relíquia/NP/traço do Servo) | 77 |
| Sem desfecho nomeado | 0 |

Bespoke (58): siegfried, lancelot, arjuna, cuchulainn, alexander, achilles,
medea, merlin, heracles, dantes, jeanne, qinshihuang, artoria, nero, gawain,
mordred, altera, charlemagne, bedivere, okita, musashi, emiya, gilgamesh,
chiron, nobunaga, karna, vlad, enkidu, scathach, romulus, medusa, drake,
astolfo, ozymandias, ivan, odysseus, tamamo, kojiro, cursedarm, hundred,
serenity, kinghassan, semiramis, jack, shuten, frankenstein, kintoki,
raikou, hijikata, angra, jalter, amakusa, morgan, solomon, melusine, ishtar,
ereshkigal, bb.

Exemplos: Artoria não escolhe outro rei e baixa a espada; EMIYA não apaga o
jovem; Gilgamesh não recupera o tesouro e decide colecionar de novo;
Mordred desafia a espada da seleção; Jeanne não pede nada; Karna fica pelo
chamado; Solomon vira humano; BB guarda o segredo; Amakusa/Jalter/Angra têm
versões torcidas próprias. Os 77 dirigidos usam a cena nomeada já existente
(ex.: "얼어붙은 강가의 발자국") + arquétipo de desejo + relíquia/NP/traço,
com título único por Servo (teste confirma 135 títulos distintos).

### Ideias extras aplicadas (3)

1. **Relíquia-herança** (`pw_end_heirloom`): passar ao filho/aluno, selar ou
   guardar para a próxima invocação (grava eco + chance de outra guerra).
2. **Epitáfio** (`pw_end_epitaph`): registrar a verdade, embelezar ou silenciar
   o desfecho do Servo — mexe em legado/escrita/vínculo.
3. **Servo que lembra** (`pw_end_echo`): promessa de reencontro; na segunda
   guerra, o eco é invocado preferencialmente e já entra com confiança +12
   ("또 만났네, 마스터"), ou você manda descansar / passa o nome ao filho.

### Estado e testes (Rodada 5)

- `S.pw.v` 4 → **5** (`endings`, `servantEnd`, `endFame`, `endNext`),
  migração defensiva testada (v4 sem os campos).
- Eventos PW: 66 no total (3 novos `pw_end_*`); títulos/escolhas novos em
  inglês em `en.js`, corpos no padrão anterior (coreano).
- `node dev/pw_test.js public/index.html` → **PW_TEST_OK**, incluindo:
  cobertura 135/135 (58 bespoke + 77 dirigidos), os 135 Servos gerando
  desfecho com título único e fama subindo, amostra bespoke de 36 Servos em
  modos distintos (torcido gera dívida do preço), amostra dirigida de 12,
  Okita registrando desfecho, extras herança/epitáfio/eco e migração v4→v5.
- `node dev/sim.js public/index.html 60 '{"seed":11}'` → 60 vidas, 60
  guerras, 0 erros. Servidor local: `index.html` e `en.js` HTTP 200.
- Diff acumulado rodadas 1–5: `public/index.html` + `en.js`,
  971 inserções / 19 deleções. Sem push, sem deploy.

## Correções pós-partida (rodada final)

Baseadas nos bugs observados jogando uma vida completa sem trapacear
(`RELATORIO_PARTIDA_MONIKA.txt`, bugs 1, 4, 6 e 10):

1. **Bug 1 — espionagem duplicada no dia 1**: a linha genérica "누군가 거처를
   엿보고 간 것 같다…" era emitida por `kScoutBy` para cada par que
   espionava na mesma noite (`kScoutNight` varre todos os pares), gerando
   repetições idênticas quando o espião era desconhecido. Agora o log
   genérico é emitido no máximo uma vez por dia (`w._spyDay`); a versão com
   nome do par continua individual e o `addIntel` segue por espião.
2. **Bug 4 — aliado morto continuava "vivo" no pós-guerra**: `pwDerive`
   travava na primeira derivação da guerra (`derivedWarYear`) e nunca mais
   atualizava `alive`/`servantAlive`; além disso, `npcRecontract` trocava
   `mname`/`mDied` do par da Serva, apagando o rastro do Mestre original.
   Correções: (a) `pwDerive` agora, quando a guerra já foi derivada, faz um
   refresh de `alive`/`servantAlive`/`cut` (e `masterAlive` dos inimigos) a
   partir dos pares atuais, sem recalcular o vínculo; (b) `npcRecontract`
   preserva `_prevMname`/`_prevMDied`; (c) a derivação completa reconhece o
   aliado via `_prevMname` e marca `servantAlive=false` quando a Serva
   trocou de Mestre; (d) o helper `ally()` retorna `null` para aliado cuja
   Serva foi recontratada. Saves antigos são migrados defensivamente: sem
   `_prevMname`, um aliado cuja Serva não está mais sob seu nome é marcado
   `alive=false, servantAlive=false`. Eventos pós-guerra (`pwAlly`,
   `ally_letter`, 2042 etc.) passam a respeitar os flags.
3. **Bug 10 — desfecho do Don Quixote genérico**: adicionado bespoke
   `quixote` em `PW_END_BESPOKE` (58 → **59** bespoke), título próprio
   "둘시네아를 향한 마지막 돌격" e 4 textos (cumprido, torcido, permanece,
   partida) com Dulcineia, moinhos de vento e a bacia de barbeiro como
   elmo/relíquia. Traduções EN dos 5 textos adicionadas ao final de
   `public/assets/i18n/en.js` no padrão `sign(window.I18N_EN, …)`.
   `pwServantEnding` já prioriza `PW_END_BESPOKE[h.id]`, então o motor
   escolhe o bespoke automaticamente (verificado por teste nos 4 modos).
4. **Bug 6 — fracionários (HP 54,3004999…)**: **não alterado**. A UI já
   arredonda na exibição (`bar()` e chips usam `Math.round`); o valor cru
   só aparece em dumps de estado/harness. Arredondar no `clamp`/escrita de
   HP/mana/fortificação mudaria a lógica de combate e o RNG das sims por um
   ganho apenas cosmético — risco maior que o benefício. Fica como limitação
   conhecida de leitura de estado, não de interface.

### Testes desta rodada

- `node --check` no bloco `sim` extraído de `public/index.html` e em
  `public/assets/i18n/en.js` e `dev/pw_test.js`: OK.
- `node dev/pw_test.js public/index.html` → **PW_TEST_OK**, incluindo a nova
  seção 18: dedupe de espionagem (`_spyDay` presente), refresh de aliado
  morto → recontratado (`alive=false`, `servantAlive=false`) e bespoke do
  Quixote nos 4 modos; cobertura de desfechos 135/135 (59 bespoke + 76
  dirigidos), 135 títulos únicos.
- `node dev/sim.js public/index.html 60 '{"seed":11}'` → 60 vidas, 60
  guerras, **0 erros**.
- Sem push, fork, PR ou deploy; `RELATORIO_PARTIDA_MONIKA.txt` intacto.

## PvP — sala fechada (rodada PvP)

Dois jogadores, cada um com seu Mestre/Servo, na mesma guerra: escolhas simultâneas por rodada
(atacar, defender/+mana, Fantasma Nobre 50 mana, curar 30 mana, Selo de Comando), HP/mana/selos
compartilhados no estado da sala, vitória/derrota/empate no fim. Single-player intacto.

### Como jogar juntos
1. Abrir o jogo e clicar no botão **⚔ PvP** (canto inferior direito).
2. Host: nome + Servo → **Criar sala** → passar o código de 6 letras.
3. Convidado: nome + Servo → digitar o código → **Entrar**.
4. Host clica **Fechar sala e iniciar** — depois disso ninguém mais entra (sala cheia/fechada recusa).
5. Cada um escolhe a ação da rodada; quando os dois agem, a rodada resolve e o log mostra o resultado.
   A tela atualiza sozinha (polling de 1,5s) mostrando quem já agiu, HP/mana/selos e o vencedor.

### Arquitetura / limitações reais
- Online: endpoints `/api/pvp/create|join|close|act|state` no `src/worker.js`, estado em D1
  (tabela `pvp_rooms`, criada no schema existente — o binding `DB` já está no `wrangler.jsonc`,
  não precisa KV novo). Regras em `public/assets/js/pvp-core.js`, compartilhadas entre worker,
  navegador e testes; token por jogador, ação pendente do oponente não é exposta.
- **Para jogar pela internet é preciso deploy** (push/deploy não feitos nesta rodada). Sem deploy,
  o caminho jogável já é o **modo local**: servir `public/` e abrir em duas abas do mesmo navegador
  (estado em `localStorage`, mesma regra) — serve para testar, mas não conecta dois aparelhos.
- Sala para 2 jogadores (expansível), sem espectador/chat; polling em vez de WebSocket.
- Testes: `node dev/pvp_test.js` → `PVP_TEST_OK` (core + worker com D1 falso: criar, entrar,
  terceiro recusado, fechar, token errado 403, partida até o fim); `pw_test` e sim de 20 vidas OK;
  servidor local HTTP 200 em `index.html` e `assets/js/pvp.js`.

## Guerra Multiplayer até 7 (rodada MP)

O jogo todo como experiência multiplayer em sala fechada, nas três fases do single-player,
com **barreira de turno**: o turno só resolve quando todos os humanos que devem agir agiram.
Motor multiplayer próprio (`public/assets/js/mp-core.js`) — o motor single-player monolítico
não é reusável por jogador, então as fases são fiéis ao espírito, não os mesmos eventos:
preparação com escolhas que mexem em atributos, guerra dia a dia com encontros/alianças,
epílogo ano a ano com legado e ranking da sala. Servos/classes/poder vêm dos dados reais
do jogo (`Sim.HEROES`); NPCs que completam a sala também são sorteados dessa lista.

### Como jogar com até 7
1. Abrir o jogo e clicar **🌐 Guerra MP (7)** (acima do botão PvP).
2. Host: nome + Servo → **Criar sala** → passar o código de 6 letras.
3. Cada convidado (até 7 humanos no total): nome + Servo → código → **Entrar**.
4. Host clica **Fechar sala e iniciar** — ninguém mais entra; vagas até 7 pares
   Mestre/Servo são preenchidas por NPCs.
5. **Preparação** (3 rodadas): estudar/treinar/vínculo/mana/fortificar/espionar.
   **Guerra** (dias, máx. 14): atacar, Fantasma Nobre, Selo, propor aliança (mútua no
   mesmo dia; atacar aliado é traição com dano reduzido), espionar, defender, curar —
   com alvo escolhido. **Epílogo** (5 anos): legado/família/pesquisa/sumir/aluno,
   só para quem terminou a guerra de pé; mortos viram espectadores e não travam a barreira.
6. A tela mostra fase/turno, quem já agiu (✔, sem revelar a ação), HP/mana/selos/atributos,
   log compartilhado e, no fim, ranking/legado da sala. Polling de 1,5s.
7. Se alguém sumir: host usa **Forçar avanço** (quem não agiu faz ação padrão segura);
   online, após 10 min sem avanço o turno também avança sozinho com ação padrão.

### Arquitetura / limitações reais
- Online: `/api/mp/create|join|close|act|force|state` no `src/worker.js`, estado em D1
  (mesma tabela `pvp_rooms`, JSON com `mode:'mp'`; a criação da tabela foi adicionada ao
  schema — faltava, o que quebraria o PvP online também). Token por jogador; ação pendente
  e token alheio nunca são expostos. **Para jogar pela internet é preciso deploy**
  (não feito). Sem deploy: modo local em várias abas do mesmo navegador (uma aba por
  jogador, `localStorage`, mesma regra) — não conecta aparelhos diferentes.
- Não é o single-player inteiro por jogador: sem os eventos narrativos/desejos/desfechos
  individuais do motor principal, sem chat/espectador externo, polling em vez de WebSocket,
  guerra limitada a 14 dias e epílogo a 5 anos para a sala terminar numa sessão.
- Testes: `node dev/mp_test.js` → **MP_TEST_OK** (7 humanos + barreira, fluxo completo
  2 humanos + 5 NPCs preparação→guerra→epílogo→ranking, morte não trava, entrada após
  fechar recusada, worker com D1 falso); `pvp_test` → PVP_TEST_OK; `pw_test` → PW_TEST_OK;
  sim 20 vidas 0 erros; servidor local HTTP 200 em `index.html`, `mp.js`, `mp-core.js`, `pvp.js`.

## Deploy Vercel (preparado, não publicado)

Estrutura criada sem deploy/push:

- `vercel.json` — `outputDirectory: public`, rewrites `/api/pvp/:op` → `/api/pvp?op=:op` e `/api/mp/:op` → `/api/mp?op=:op`, headers de segurança equivalentes ao `public/_headers` do Cloudflare.
- `api/pvp.js`, `api/mp.js`, `api/health.js` — funções serverless Node.
- `api/_lib/rooms.js` — handler compartilhado espelhando `pvpApi`/`mpApi` de `src/worker.js`, reutilizando as regras de `public/assets/js/pvp-core.js` e `mp-core.js` (sem duplicar regra). Token por jogador, ação pendente não vaza, barreira de turno igual.
- `.vercelignore` — exclui `dev/`, `src/`, `tools/`, docs e arquivos da raiz que duplicam `public/`.

### Storage das salas

- **Produção:** Upstash Redis via REST. Ativar na Vercel a integração **Upstash Redis** (Marketplace) no projeto — ela injeta `KV_REST_API_URL` + `KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` se criar direto no Upstash e colar nas Environment Variables). O código aceita os dois pares. Salas expiram em 24h.
- **Sem env:** fallback em memória do processo, só para teste local. Em serverless isso NÃO é confiável (cada instância tem a sua memória; a sala pode "sumir" entre requisições). Multiplayer entre aparelhos exige o Upstash ativo.
- `GET /api/health` mostra `storage: "upstash"` ou `"memory"` para conferir.

### Limites e ressalvas

- `public/` tem **197 MB / 671 arquivos** (sprites 88 MB, som 73 MB, i18n 28 MB; maior arquivo ~6,9 MB). O upload via CLI no plano Hobby da Vercel é limitado a **100 MB** — deploy por CLI tende a falhar; via integração Git pode passar, mas não é garantido. Alternativas se travar: plano Pro (1 GB), enxugar assets, ou voltar para Cloudflare (onde o jogo original já roda nesse tamanho).
- As rotas antigas do worker (`/api/stats`, `/api/ghost`, `/api/sync`, `/api/life`) **não** foram portadas: estatísticas/ghost/sync entre aparelhos ficam desligados na Vercel; o jogo e as salas PvP/MP funcionam sem elas.
- Service worker e caminhos relativos já eram compatíveis (network-first, ignora `/api/`).

### Testes locais executados

- Harness Node das funções `api/` (req/res simulados): health OK (`storage: memory`), MP criar→entrar→fechar (7 pares, fase prep)→agir (barreira segura)→segundo agir (turno avança), token errado 403; PvP criar→entrar→fechar OK.
- `public/` servido local: 200 em `/`, `index.html`, `pvp.js`, `mp.js`, cores, `sw.js`, manifest e `stats.html`.
- `mp_test` → MP_TEST_OK; `pvp_test` → PVP_TEST_OK; `pw_test` → PW_TEST_OK.

### Passos restantes (lado do Kadu)

1. Importar o repositório/projeto na Vercel (ou `vercel deploy` logado na conta dele).
2. Ativar a integração Upstash Redis no projeto e redeployar; conferir `/api/health` = `storage: "upstash"`.
3. Se o tamanho barrar no Hobby, decidir: Pro, enxugar assets ou Cloudflare.

## Deploy Vercel (2026-12-07)

- URL pública: https://holygrailwargame.vercel.app (deployment `dpl_3gWnfm83D9VtUdWJdaaqu7MRbgcr`, estado READY, target production, projeto `holygrailwargame` no team carlos-eduardo-mendoncas-projects).
- Verificado: home HTTP 200, `/api/health` HTTP 200 (`storage:"memory"`), `/api/mp/create` HTTP 200 criando sala.
- Cópia de deploy enxuta (clone original intacto): 197MB → ~61MB. Removidos i18n ru/ja/zhs/zht (inglês mantido, dividido em partes; demais idiomas caem no inglês/coreano), sprites PNG→WebP q92 (manifest atualizado), MP3 recomprimidos (80k, os maiores em mono/bitrate menor), index.html gzipado em partes com loader, arquivos >90KB fatiados em `.partNNN` e remontados no navegador via service worker (limite de argumento do conector).
- Pendente para multiplayer entre aparelhos: ativar Upstash Redis no painel da Vercel (Storage → Upstash) e conectar ao projeto `holygrailwargame`, gerando `KV_REST_API_URL`/`KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_*`); depois redeploy. Sem isso as salas ficam em memória serverless e podem sumir entre invocações. Não há ferramenta no conector para criar a integração Upstash (só Blob); integrações existentes na conta: Prisma e MongoDB Atlas.

## Deploy Cloudflare (preparado, aguardando conta do Kadu)

Decisão (2026-12-07): migrar da Vercel para a Cloudflare para publicar o projeto
**completo, sem perder peso** — `public/` inteiro (197 MB no disco / 671 arquivos,
todos os idiomas ru/ja/zhs/zht/en, sprites e MP3 originais). No plano gratuito da
Cloudflare: até 20.000 arquivos de até 25 MiB cada; nosso maior arquivo tem
6,83 MiB e nenhum passa de 25 MiB. A Vercel segue no ar como está
(https://holygrailwargame.vercel.app, cópia enxuta) até a Cloudflare assumir.

### O que foi ajustado
- `wrangler.jsonc` reescrito para a conta do Kadu: worker `holygrailwargame`,
  assets `./public` com `run_worker_first: ["/api/*"]`, binding `ASSETS`.
- **Removido o `database_id` do dono original** (`cupnight-stats`, de outra conta).
  Novo D1: binding `DB`, `database_name: "holygrailwargame-db"`, sem id (preencher
  após criar, ou deixar o wrangler provisionar no deploy).
- Rate limit `RL` mantido (namespace 1001 é número livre na conta dele).
- `src/worker.js` conferido: `/api/health`, `/api/life`, `/api/stats`, `/api/ghost/*`,
  `/api/sync/*`, `/api/pvp/*` e `/api/mp/*` roteados; schema cria todas as tabelas
  (incl. `pvp_rooms`) no primeiro uso — nenhum passo manual de SQL.
- Testes locais: `node --check src/worker.js` OK; `dev/mp_test.js` → MP_TEST_OK
  (incl. worker `/api/mp/*` com D1 falso); `dev/pvp_test.js` → PVP_TEST_OK;
  `public/` servido local com 200 em `/`, `mp.js`, `pvp.js`, `i18n/ru.js`, `sw.js`.
  Miniflare/wrangler não instalados neste ambiente — teste foi via harness Node.

### Passos exatos após conectar a conta Cloudflare do Kadu
1. Conectar a conta Cloudflare (conector ou `npx wrangler login`).
2. Criar o D1: `npx wrangler d1 create holygrailwargame-db` e colar o
   `database_id` retornado em `wrangler.jsonc` (campo ao lado de `database_name`).
   Alternativa: deploy direto e aceitar o provisionamento automático do wrangler.
3. Deploy: `npx wrangler deploy` na raiz do clone (sobe worker + 671 assets).
4. URL esperada: `https://holygrailwargame.<subdomínio-da-conta>.workers.dev`
   (o subdomínio é definido na primeira vez em Workers & Pages → Settings).
5. Conferir: home 200, `GET /api/health` → `{ok:true, db:true}`, criar sala MP
   pela UI e entrar de outro aparelho com o código — salas persistem no D1,
   sem precisar de Upstash.
6. Opcional depois: domínio próprio, e decidir se aposenta a cópia da Vercel.

### O que falta
- Só a conta Cloudflare do Kadu conectada. Nenhum deploy foi feito ainda.

### Atualização 2026-12-07 (conta conectada, deploy parcial via conector)

- Conta Cloudflare do Kadu conectada ao conector (escrita liberada).
- D1 criado: `holygrailwargame-db`, id `61fc3fd2-c902-4494-a5d0-75c34abb845e`
  (já gravado em `wrangler.jsonc`).
- Subdomínio workers.dev criado: `carlosemendonca` →
  URL do jogo: https://holygrailwargame.carlosemendonca.workers.dev
- Worker `holygrailwargame` deployado via API do conector (bundle esbuild de
  `src/worker.js` + `known.js` + `pvp-core.js` + `mp-core.js`, bindings DB e RL),
  rota workers.dev habilitada.
- Verificado na URL pública: `GET /api/health` → 200 `{ok:true, db:true}`;
  `POST /api/mp/create` criou sala real no D1 e `GET /api/mp/state` consultou.
- **Falta só o upload dos static assets completos** (`public/`, 197MB/671
  arquivos): a home responde 503 provisório até lá. O conector só aceita
  código inline (~128KB por chamada, sandbox sem acesso a arquivos e fetch
  restrito à API da Cloudflare), então subir 197MB por ele exigiria ~1.800+
  chamadas — inviável. Caminho: `npx wrangler login` (autorização no navegador
  pelo Kadu) ou API token via Secure Vault, depois `npx wrangler deploy` na
  raiz do clone (wrangler 4.171.1 já roda via npx neste ambiente), que sobe
  worker + assets completos de uma vez e substitui o deploy parcial.

### Atualização 2026-12-07 (deploy completo na Cloudflare, verificado)

- Kadu salvou um token de API Cloudflare (modelo Edit Cloudflare Workers) na
  conexão customizada `custom.cloudflare-deploy`. O token nunca é lido em
  claro: as chamadas usam o surrogate do custom_connector_setup
  (`add_surrogate_to_request`, host permitido `api.cloudflare.com`).
- Upload completo dos static assets via API do Workers, sem compressão nem
  perda: manifest de 668 arquivos (671 em `public/` menos `_headers`,
  `.assetsignore` e `README.md` do `.assetsignore`), hash SHA-256 truncado
  em 32 hex, sessão de upload, buckets base64 (202 nos intermediários, 201
  com completion JWT no último) e PUT do script com `assets.jwt`,
  `run_worker_first: ["/api/*"]`, bindings ASSETS/DB/RL e módulos
  `src/worker.js`, `src/known.js`, `pvp-core.js`, `mp-core.js`, `_headers`.
- Helper reutilizável (redeploy idempotente, dedupe por hash):
  `python3 ~/workspace/custom-connectors/custom.cloudflare-deploy/bin/deploy-holygrailwargame.py`
- URL final: https://holygrailwargame.carlosemendonca.workers.dev
- Verificado na URL pública em 2026-12-07: home 200 com 5.097.879 bytes
  (idêntico ao `public/index.html` local, título do jogo), `GET /api/health`
  → `{ok:true, db:true}`, `POST /api/mp/create` criou sala real e
  `GET /api/mp/state` consultou, `assets/i18n/ru.js` 200 com 7.157.228
  bytes e `assets/i18n/ja.js` 200 com 5.882.470 bytes (tamanhos integrais).
- Observação: os headers de segurança de `public/_headers` não foram
  observados nas respostas dos assets neste deploy via API (módulo `_headers`
  e `assets.config.headers` enviados). Não afeta o jogo; revisar se quiser
  paridade total com o deploy via wrangler.

### Atualização 2026-12-07 (base oficial nova v2.05.2 + rename)

- Backup pré-merge em `/tmp/hgw-backup/` (patch dos arquivos rastreados,
  tar dos não rastreados, cópias de index/en/worker).
- Base atualizada a partir dos assets públicos do oficial
  (holygrailwargame.cupnight.workers.dev): index de 6.390.497 bytes
  (versão exibida 2.05.2, VER ebbdd78348), i18n en/ja/ru/zhs/zht/es/esp/pt
  novos, `assets/credits.json`, `assets/geo/coast50.js`,
  `assets/fx/kiara_grail.webp`, retratos novos (alcides + 11), faces72
  com hash, 25 sons novos (guerra falsa/origens) e sw.js v3.
- Merge 3-way (oficial × base e3a9e03 × nossas melhorias): 13 conflitos
  resolvidos preservando os dois lados — pós-guerra/anti-repetição/aliados/
  Servo inimigo/outra guerra/tabu/desfechos, PvP e MP 7 intactos; loader de
  idioma oficial + fallback en para os textos das melhorias; textos en das
  melhorias reaplicados sobre o en.js novo.
- Base nova tem 146 Servos: adicionados desejo/cena para os 11 novos
  (yamatotakeru, zhouyu, hiedanoare, kougasaburou, yoshinaka, samson,
  tamamoaria, ibuki, zhaoyun, kishimojin, munenori). Cobertura de desejos
  e desfechos 146/146 (59 bespoke + 87 por dados).
- Rename a pedido do Kadu (direitos): título exibido **"Quando o Cálice
  Transborda"** (curto: "Cálice Transborda") em `<title>`, meta/OG/Twitter,
  manifest/PWA, cabeçalhos visíveis, disclaimer de obra de fã não oficial e
  rodapé de captura. Analytics do oficial removido. Chaves de
  save/localStorage (`cupnight.*`) mantidas sem alteração.
- Testes: PW_TEST_OK, MP_TEST_OK, PVP_TEST_OK, sim 60 vidas/60 guerras/
  0 erros, node --check nos JS/i18n, servidor local 200 em home/pt/es/geo/
  credits/retrato/som/manifest, PT-BR no seletor.
- Deploy Cloudflare nos dois workers (mesmo D1 holygrailwargame-db):
  - Novo: https://quando-o-calice-transborda.carlosemendonca.workers.dev
  - Antigo (mantido, também atualizado): https://holygrailwargame.carlosemendonca.workers.dev
  - Helper aceita o nome do worker como argumento (padrão: novo nome) e
    ativa o subdomínio workers.dev via POST.
- Verificado na nova URL: home 200 com 6.533.903 bytes e título novo,
  pt.js 200 (7.038.471 bytes), `/api/health` `{ok:true, db:true}`,
  sala MP criada no D1, manifest com nome novo.

## Menus PvP/MP integrados ao front (2026-12-07)

- Removidos os botões flutuantes roxos/vermelhos e painéis genéricos.
  Nova camada `public/assets/js/room-ui.js` na linguagem do jogo:
  paleta/fontes do lobby, molduras `--lbPL/--lbTG`, `.dlg/.sheet`,
  `.choice`, barras `.track`, retratos de Servo em losango (`.pf art`).
- PvP 1×1 e Guerra Multiplayer viraram itens nativos do menu inicial
  (lobby etapa 2, `#lb2 .l2-vs` após `.l2-menu`; modo wide em lista,
  celular em grade 2 colunas; fallback para o `.setup` clássico).
- Painéis refeitos: criar/entrar com preview do Servo (retrato/classe/
  poder), código da sala com botão copiar, cards de jogador com retrato,
  HP/mana em barras, Selos em pontos, chips (você/host/NPC/agiu/caído),
  ações como `.choice`, log no estilo do registro de vida, erro inline
  (sem `alert`), estado ocupado durante requisição.
- Performance celular: polling 2s, pausa com aba oculta e sem
  re-render quando o estado não mudou (assinatura JSON).
- Lógica/API intactas (`/api/pvp/*`, `/api/mp/*`, fallback local,
  barreira de turno, saves).
- Testes: MP_TEST_OK, PVP_TEST_OK, PW_TEST_OK, `node --check`,
  servidor local 200 (home/room-ui/mp/pvp/retrato), teste DOM (jsdom)
  montando menu + criando salas locais MP/PvP, 0 botões flutuantes.
  Sem navegador headless disponível para screenshot.
- Redeploy Cloudflare verificado em
  https://quando-o-calice-transborda.carlosemendonca.workers.dev
  (home 200 com room-ui.js, `/api/health` db:true, salas MP e PvP
  criadas no D1).

## Correções e animações das salas (2026-12-08)

Testado em Chrome headless de verdade (dois navegadores jogando entre si, worker
real com D1 em memória), além dos testes de Node.

### Bugs corrigidos

1. **Ações simultâneas se perdiam (servidor).** Cada ação lia a sala, alterava e
   gravava por cima. Com os dois jogadores clicando juntos, a segunda gravação
   apagava a primeira e a rodada ficava presa para sempre. Agora `roomUpdate`
   grava com controle otimista (`UPDATE … WHERE state = <lido>`) e repete se
   outra requisição gravou no meio. Teste novo em `dev/pvp_test.js` (falha no
   código antigo, passa no novo). PvP e MP passaram a usar a mesma rota
   (`roomApi`); salas sem atividade por 3 dias são apagadas ao criar uma nova.
2. **Lista de Servos vazia no PvP/MP.** `Sim` é `const` global, então
   `window.Sim` é `undefined`: o seletor de Servo vinha vazio e "Criar sala"
   quebrava. Corrigido para `typeof Sim`.
3. **No PvP os dois cards apareciam como "caído".** O jogador do PvP não tinha o
   campo `alive`. Agora tem, e o card considera `hp <= 0`.
4. **`en.js` com erro de sintaxe.** A última linha começava com `sign(` em vez de
   `Object.assign(` (patch anterior cortou o início). Lançava `ReferenceError` em
   toda carga não coreana e perdia esse bloco de traduções.
5. **Nome do Servo em coreano no registro da sala.** O nome enviado vinha do
   `data-name` (cru); agora usa o texto já traduzido da opção.

### Cliente das salas (`RoomUI.client`, compartilhado por PvP e MP)

- Online/local decidido só ao criar/entrar: uma falha de rede no meio da partida
  mostra "reconectando…" em vez de jogar a sala para o modo local.
- Polling encadeado (sem requisições sobrepostas), recuo exponencial em falha,
  pausa em aba oculta (exceto modo local), para quando a partida termina, e
  ignora respostas atrasadas (`ver` menor).
- Sessão (código + token) em `sessionStorage`: recarregar a página volta à sala.
- Modo local reage ao evento `storage`: a outra aba atualiza na hora.
- Botão "Sair da sala"/"Nova sala"; formulário some enquanto há sala ativa.
- Nome do Mestre lembrado entre sessões; Enter no código entra na sala.
- Botões sem mana/Selos ficam desabilitados; alvo escolhido no MP não é
  perdido no re-render do polling; embaralhamento justo (Fisher–Yates) dos NPCs.
- Mensagens de erro para todos os códigos da API.
- Foco vai para o diálogo ao abrir (Esc fecha sem precisar clicar antes).

### Animações (respeitam `prefers-reduced-motion`)

- Cards entram em cascata; barras de HP/mana deslizam do valor antigo.
- Dano sobe como número vermelho com tremida e clarão no card; cura, número
  verde com brilho; quem cai desbota para cinza.
- Faixa central na virada: "Rodada N", "Preparação", "Guerra · Dia N",
  "Epílogo · Ano N", "Vitória"/"Derrota"/"Empate".
- Vencedor com moldura dourada pulsante e faíscas.
- Código da sala cai letra a letra; "×" do duelo pulsa; linhas novas do
  registro deslizam; reticências animadas em "Aguardando…"; botão escolhido
  pisca; ícones do menu giram no hover.

Scripts alterados ganharam `?v=<hash>` no `index.html` para furar cache.

## Guerra Fiel — multiplayer sobre o motor real (2026-12-08)

- **Motor (`index.html`, bloco `MPWAR1208`):** barreiras `roster` e `night` como as do seg (`S.pending={mp:true}`), retomada por `_resume` (`mpr`/`mpn`). Pares espelhados `mpH` com o arquétipo oculto `mphuman`. `npcNight` só move a IA em quem a hospeda; `threat`/`npcDuelTry` não deixam espelhos humanos tomarem a iniciativa; `crisisRoll`/`ghostSeat` desligados. `newLife` aceita `warYear` (mesmo inverno para todos). Falas novas traduzidas via `I18N_PAT` nos 7 idiomas.
- **Servidor (`mpw-core.js` + rota `/api/mpw/*`):** soma de deltas por assento, relatório atrasado entra na noite seguinte, troca automática de quem move a IA, noite final com um só humano vivo, tempo-limite de 4 min e "não esperar mais" do anfitrião. O limite de requisições conta por jogador.
- **Worker:** `roomApi` virou uma tabela de tipos (`pvp`, `mp`, `mpw`).
- **Testes:** `dev/mpw_test.js` roda N motores reais em contextos vm separados, pelo worker com D1 falso. Ele confere mesa, espelhos, igualdade entre pares locais e mundo após cada noite, mesmo inverno, mesma cidade, um só vencedor, espectador e quem move a IA.
- **Próxima etapa:** batalha humano × humano em que os dois decidem cada rodada.

## Rotas raras, Servos novos e aberturas de duelo (2026-12-08)

- **Aberturas de duelo (`DUELFX1208`):** cena de 2,6 s antes de cada batalha (Duelo / Ataque / Batalha Final), com o lado de cada Servo, o ideograma da classe e a revelação do nome só quando ele é conhecido. O choque de Fantasmas Nobres ganhou corte com retrato e nome do NP. Respeita o modo leve e o "sem animações".
- **Rotas raras (`ALTW1208`):** `altRoll` sorteia por vida (`hrand`, nunca em MP nem junto do Strange Fake). As rotas são SE.RA.PH (`srDay`/`srAfter`/`srFinal`), Lua Crescente (`moonDay`, Servos errantes, pacto) e Apocrypha (`apoDay`/`apoBreak`, 14 pares em duas facções, `altSame` impede ataque entre aliados). Cada uma tem cidade própria (`SE.RA.PH`, `트리파스`/Trifas, Tóquio), arquétipos de Mestre e animações (`altsr`/`altmoon`/`altapo`).
- **Equilíbrio do SE.RA.PH:**
  - Fora da arena, não há ataques.
  - O duelo é decidido por julgamento (dano trocado ou vida restante), não até a morte.
  - A força do adversário cresce por rodada (46+6·r).
  - A Moon Cell repara 35 pontos de vida a cada vitória.
  - A taxa de vitória ficou perto da do jogo base. A derrota continua deletando o jogador, como no original.
- **Servos novos:** Nursery Rhyme, Arcueid, Alexandre Dumas e Pale Rider, com todas as tabelas (voz, falas, NP, perícias, fama). Sem retrato, usam a silhueta da classe.
- **Correção MP:** quando um humano refaz o contrato com outro Servo, o espelho nos outros jogadores agora troca o Servo. Antes ficava o antigo e quebrava a igualdade mesa/mundo.
- **Traduções:**
  - `assets/i18n/x1208.js` (pt/en/ja) é carregado depois dos dicionários.
  - Frases com nome ou número usam `I18N_PAT` nos 7 idiomas.
- **Testes:** `dev/alt_test.js` força cada rota e confere cidade, Servos da rota, facções, repetição na montagem, rodadas e erros. Também roda 40 vidas sem forçar nada.

## Fluxo, etapas do Apocrypha e finais de desejo (2026-12-08)

- **Auditoria de fluxo:** `dev/flow_test.js` não achou travas (80 vidas, 10.991 escolhas, maior pausa de 36 ticks). Mesmo assim, um vigia (`HOLDWD1208`) solta a pausa do motor se ela durar 4 s sem efeito na tela (aba visível).
- **Apocrypha (`APOST1208`):** as etapas ficam em `S.alt.st` e seguem uma ordem fixa. Também há o conselho de facção, com três escolhas.
- **Finais de desejo (`WISHEV1208`):**
  - O ramo genérico de `grantHero` virou `wishEvent`: uma cena e duas escolhas por Servo.
  - Com o mestre, o vínculo sobe +4; sozinho, a vontade sobe +4.
  - As bandeiras `wishEv` e `wishEnd` registram o desfecho.
  - Quando há um rival da lenda, o efeito `wishduel` abre a cena com o palco de duelo e o título da cena. Títulos longos usam uma fonte menor.
  - `dev/wish_test.js` testa os 148 eventos: 0 falhas.

## Cinemáticas 3D das rotas raras (2026-12-09)

- **`ALTCX1208`:** substitui os banners de 3 s das rotas raras por 13 cenas em canvas. Elas usam uma câmera 3D própria (yaw/pitch, parallax, ordem por profundidade) e a moldura `xfxOpen`/`kgTxt` da Silver Valley.
- **SE.RA.PH:**
  - mar de dados e lua em malha de arame;
  - elevador com parede de vidro e os sprites dos dois Servos;
  - deleção do perdedor em voxels tirados do próprio sprite;
  - torre que fica dourada no final.
- **Lua Crescente:**
  - telhados de Edo com lanternas e reflexos;
  - lua com fases reais, que se enche quando a chama do Servo caído chega até ela;
  - katanas cruzadas e fio vermelho no pacto;
  - lua de sangue no final.
- **Apocrypha:**
  - Trifas ao pôr do sol, com 14 pilares de luz e estandartes de pano simulados;
  - cena nova para a escolha de facção;
  - Jardim Suspenso subindo com tremor e cascatas;
  - estandartes rasgados na ruptura;
  - Graal transbordando no final.
- **Peças do Blender (62 KB):** `garden`, `castle` e `grail`.
- **Motor:**
  - a vitória do SE.RA.PH envia o Servo derrotado;
  - a ruptura envia o motivo (`why`);
  - a escolha de facção dispara `altapo:side`.
