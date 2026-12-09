# Quando o Cálice Transborda — segunda leva de ideias longas

Continuação do `IDEIAS_20.md`, sem repetir nenhuma das 20. Mesma régua: sistema que
amarra escolhas, não evento solto. Cada ideia traz o que falta hoje, como funcionaria,
integração, esforço e risco.

---

## Para o Claude — pedido de implementação

Claude, implementa nesta ordem, por favor:

1. **Primeiro o IDEIAS_20.md**, na ordem recomendada lá: **1+2** (cidade como
   tabuleiro + guerra viva), depois **3+5** (Mestre em combate + diplomacia geas),
   depois **10** (próxima geração jogável). As demais das 20 na ordem do documento.
2. **Depois esta segunda leva** (`IDEIAS_2.md`), na ordem numerada abaixo.

Regras de trabalho:

- **Um commit separado por ideia** (ou por par acoplado, ex. 1+2), com mensagem que
  diga o que entrou e por quê. Nada de commit gigante misturando sistemas.
- **Testes a cada ideia**: rodar os testes existentes (`dev/pw_test.js`,
  `dev/mp_test.js`, `dev/pvp_test.js`, simulações de vidas) e adicionar teste novo
  cobrindo o sistema que entrou. Só avançar com tudo verde.
- Preservar saves existentes (migração defensiva, como o `pwEnsure` já faz) e as
  chaves `cupnight.*` de localStorage.
- Não quebrar PT-BR: texto novo nasce com chave i18n e tradução pt/en no mínimo.
- Se uma ideia exigir decisão de design que muda o jogo de verdade, deixar a escolha
  documentada no commit e seguir com a opção mais simples de reverter.

---

## 1. Sonhos do Servo: a memória dele como fase jogável

**O que falta hoje:** em Fate, Mestre e Servo compartilham sonhos — é assim que um
conhece o passado do outro. No jogo, o passado do Servo é ficha e diálogo; `sonho`
aparece em 1 arquivo, sem sistema. O vínculo sobe sem o jogador *ver* quem o Servo foi.

**Como funcionaria:** ao dormir entre noites de guerra, chance de sonho jogável curto:
o jogador vive uma cena da lenda do Servo (a queda de Camelot pelos olhos dela, o
último duelo dele) com escolhas pequenas que não mudam o passado, mas mudam o que o
Mestre entende — e o que ele faz com isso ao acordar (confrontar, proteger, usar).
Sonhos também vazam nos dois sentidos: o Servo sonha com a vida do Mestre e reage a
segredos que o jogador nunca contou. Em vínculo alto, sonho vira rota para a fraqueza
emocional e para o final de desejo dele; em vínculo baixo, vira pesadelo que drena mana.

**Integração:** alimenta vínculo (ideia 8 do IDEIAS_20), investigação de identidade
(ideia 7) e finais de desejo por Servo. Reaproveita cinemáticas das rotas raras.

**Esforço:** médio-alto (conteúdo por Servo é o gargalo; começar por arquétipos de
lenda + cenas bespoke dos Servos mais jogados). **Risco:** virar cutscene passiva;
toda cena precisa de uma escolha com consequência ao acordar.

## 2. O supervisor jogável: modo Ruler e a guerra vista de cima

**O que falta hoje:** supervisor e Ruler existem como NPC/ameaça (Apocrypha já flerta),
mas ninguém joga *do outro lado*: manter o véu, julgar infrações, decidir quando
intervir. É um modo inteiro escondido dentro do elenco atual.

**Como funcionaria:** modo em que o jogador é o supervisor da Igreja ou um Ruler
invocado: não tem desejo, tem mandato. Cada noite recebe relatórios (jornal da guerra,
ideia 2 do IDEIAS_20), pode intimar Mestres, selar distritos, declarar trégua forçada,
punir quem expôs o véu e, no limite, invocar a própria autoridade contra um par que
ameaça a cidade. Vencer não é pegar o Graal: é a guerra terminar sem catástrofe — ou
descobrir que o mandato era fachada de uma facção. Mestres NPC tentam subornar,
enganar e assassinar o supervisor.

**Integração:** véu durante a guerra (ideia 6), facções e jornal da guerra ganham um
protagonista; MP pode ter um jogador-supervisor arbitrando a sala de verdade.

**Esforço:** alto (loop próprio). **Risco:** modo nicho; reaproveitar simulação de NPCs
para não construir um segundo jogo do zero.

## 3. Falsos Graais e guerras menores: o mundo além da guerra principal

**O que falta hoje:** só existe *a* Guerra do Graal. No universo, há sub-Graais,
rituais copiados e guerras menores em outras cidades — e é nelas que magos menores
fazem nome. Sem isso, o pós-guerra e a preparação não têm palco intermediário.

**Como funcionaria:** entre guerras grandes (ou como rota alternativa de vida),
guerras menores com regras tortas: 3–5 pares, Servo enfraquecido, Graal que concede
desejo parcial ou cobra preço desproporcional, organizador com agenda própria.
Vencer uma guerra menor dá reputação, catalisador e inimigos; perder pode custar só
orgulho — ou a alma, dependendo do ritual. Algumas são armadilha de facção para
testar candidatos. O jogador pode até *organizar* uma, virando o vilão da história
de outro Mestre.

**Integração:** preparação longa (ideia 9), economia/favores (ideia 16) e próxima
geração (ideia 10) ganham degrau intermediário de poder e risco.

**Esforço:** médio (reaproveita motor de guerra com parâmetros). **Risco:** diluir a
guerra principal; guerra menor tem que ser claramente menor — e mais suja.

## 4. Origem e elemento: a magecraft pessoal como árvore de identidade

**O que falta hoje:** o tabu da Origem existe como evento/final, e circuitos/lore são
números. Mas a identidade mágica do Mestre — elemento, Origem, especialidade da
família — não molda o que ele pode fazer. Dois Mestres com os mesmos números jogam igual.

**Como funcionaria:** cada Mestre nasce com elemento (fogo, água, terra, ar, éter — ou
raros: espada, vazio, névoa) e uma Origem latente que vaza em escolhas e sonhos.
Árvore de magecraft por elemento com técnicas que combinam com o Servo (Servo de fogo
+ Mestre de vento = combo; elementos opostos = fricção e custo). Despertar a Origem é
poder enorme com preço de personalidade: o personagem passa a ser puxado pelo conceito
("consumir", "preservar", "cortar") em eventos e diálogos, até o jogador decidir
abraçar, selar ou negociar com ela. Famílias antigas têm crest mágico herdável —
e roubável.

**Integração:** Mestre em combate (ideia 3 do IDEIAS_20) ganha repertório com
identidade; tabu da Origem vira clímax de um sistema, não evento isolado; herdeiro
(ideia 10) herda crest e Origem da família.

**Esforço:** médio-alto. **Risco:** árvore genérica de RPG; cada técnica precisa
interagir com Servo, terreno ou véu, não só dar dano.

## 5. A vida de dia: identidade civil, trabalho e cobertura durante a guerra

**O que falta hoje:** a guerra é noturna, mas o dia do Mestre durante a guerra é
quase vazio — recuperar e esperar. Quem ele é de dia (emprego, família, vizinhos,
dívidas) não pressiona a guerra, e ninguém nota que ele some toda noite.

**Como funcionaria:** fase diurna jogável com relógio de ações: trabalhar (dinheiro e
cobertura), cuidar de alguém (vínculo civil que pode virar refém ou âncora), estudar
(intel), descansar (mana), manter a fachada (véu). Faltar demais gera suspeita:
chefe, família ou polícia começam a perguntar. Civis próximos têm arco próprio e
podem descobrir a verdade — com reações que vão de fugir a querer entrar na guerra.
O Servo de dia também existe: escondido em casa, trabalhando disfarçado, entediado,
aprendendo o século.

**Integração:** véu (ideia 6), economia (ideia 16) e aliado/relacionamento ganham
chão cotidiano; pós-guerra herda quem sobrou da vida civil.

**Esforço:** médio. **Risco:** virar simulador de rotina; cada ação diurna tem que
custar ou render algo na noite seguinte.

## 6. Obediência e Selos como economia de vontade

**O que falta hoje:** Selos de Comando são recurso de emergência com uso quase sempre
óbvio. A tensão central — Servo com vontade própria que pode discordar, recusar ou
cumprir da pior forma — aparece em cenas (Okita), mas não como sistema contínuo.

**Como funcionaria:** cada Servo tem eixos de vontade (orgulho, lealdade, desejo,
moral) que reagem às ordens: mandar fazer algo contra a lenda dele custa confiança
ou exige Selo; ordens alinhadas fortalecem a dupla. Servo pode cumprir literalmente
e sabotar o espírito, negociar ("faço, se você me prometer X") ou, no limite, tentar
se livrar do contrato. Selos gastos para *fortalecer* (não só obrigar) viram escolha
tática; Selo final gasto em desejo muda o final. Mestres inimigos podem mirar nos
seus Selos — e você, nos deles.

**Integração:** vínculo que vira poder (ideia 8) e diplomacia (ideia 5) ganham a
camada interna da dupla; finais de desejo dependem de como os Selos foram usados.

**Esforço:** médio. **Risco:** frustrar o jogador com recusa aleatória; recusa tem
que ser legível, anunciada e negociável, nunca sorteio cego.

## 7. Campos delimitados e Reality Marbles: o terreno que é uma pessoa

**O que falta hoje:** Reality Marble aparece como NP de alguns Servos, mas não como
sistema de espaço: lutar *dentro* do mundo de alguém deveria mudar regras, não só
dano. Campos delimitados (bounded fields) idem: a base é número, não fortaleza com
camadas.

**Como funcionaria:** bases e territórios têm camadas de campo (alarme, dreno,
ilusão, rejeição) que o invasor precisa ler e desarmar — minijogo de infiltração
mágica. Reality Marble em combate substitui o distrito por regras próprias: quem
controla o terreno, quanto tempo sustenta, o que acontece se o Mestre cair dentro
dele. Servos com Marble fraco mas esperto vencem Servos fortes no próprio mundo.
Selar um Marble alheio de fora vira tática de cerco.

**Integração:** cidade como tabuleiro (ideia 1) ganha profundidade vertical; base do
pós-guerra vira construção com camadas herdáveis pela próxima geração.

**Esforço:** médio-alto. **Risco:** complexidade de regras por Marble; padronizar em
3–4 efeitos combináveis por mundo.

## 8. Morrer não é o fim: o Mestre fantasma e a guerra póstuma

**O que falta hoje:** morrer encerra a vida e cai no epílogo/legado. Mas o gênero
inteiro é sobre o que sobra depois: espírito vingativo, Servo que continua, nome que
assombra a próxima guerra. A morte do jogador é o evento menos jogável do jogo.

**Como funcionaria:** ao morrer na guerra, opções conforme circunstâncias: virar
eco preso ao distrito onde caiu (observa, sussurra, pode ser exorcizado ou invocado),
possuir brevemente quem tocou sua relíquia, ou deixar o Servo terminar a guerra por
você com você como voz no contrato. Na vida seguinte, seu fantasma pode ser o
"Servo errante" ou o rumor que outro Mestre investiga. Morrer bem (sacrifício,
desejo por outro) gera lenda; morrer mal gera assombração que a Igreja caça.

**Integração:** legado e New Game+ (ideias 10/11 do IDEIAS_20) ganham a ponte
emocional; Servo sem Mestre (ideia 18) ganha o espelho: Mestre sem corpo.

**Esforço:** médio. **Risco:** tirar peso da morte; fantasma deve ser limitado,
triste e caro — não um modo fácil de continuar.

## 9. Relações entre Servos: rivalidades e amizades da lenda em campo

**O que falta hoje:** Servos reagem ao jogador e ao próprio Mestre, mas quase não uns
aos outros fora do combate. Dois Servos que se amaram ou se mataram em vida deveriam
mudar a guerra só de se reconhecerem.

**Como funcionaria:** matriz de relações por pares conhecidos (rival, amante, família,
assassino e vítima, rei e cavaleiro) com efeitos reais: hesitação em matar, duelo
exigido fora de hora, aliança espontânea entre Servos contra a vontade dos Mestres,
informação que um passa ao outro. Mestres podem explorar: provocar o encontro,
esconder a identidade do aliado, usar o refém emocional certo. No pós-guerra, Servo
que sobreviveu procura o outro — ou o túmulo dele.

**Integração:** investigação de identidade (ideia 7) e diplomacia (ideia 5) ganham
alavancas pessoais; finais de desejo em dupla quando os dois estão na mesma guerra.

**Esforço:** médio (dados de pares são o gargalo; começar pelos pares óbvios do
elenco e gerar o resto por arquétipo de lenda). **Risco:** matriz esparsa parecer
aleatória; relação só dispara quando os dois se reconhecem em cena.

## 10. Carreira de mago: Clock Tower, ranking e política depois da guerra

**O que falta hoje:** o pós-guerra tem facções e reputação, mas não uma carreira:
o mago que sobreviveu não sobe na hierarquia, não ganha título, não vira alvo de
política acadêmica. Falta o "e depois, no mundo dos magos?".

**Como funcionaria:** trilha de longo prazo entre guerras: publicar pesquisa (ou
esconder), ganhar ranking (de Fes a Grand), patronos e rivais na Torre, expedições,
duelos formais, casamento político entre famílias, Sealing Designation se você ficar
interessante demais. Cada guerra vivida vira capital político — ou processo. O
jogador pode virar o velho que manda os jovens para a guerra, fechando o ciclo que
começou com ele sendo mandado.

**Integração:** facções/heat do pós-guerra e economia de favores (ideia 16) ganham
destino; próxima geração herda nome, título e inimigos de Torre.

**Esforço:** médio-alto (muito evento encadeado, pouca mecânica nova). **Risco:**
virar outro simulador de vida solto; amarrar cada degrau a algo que a guerra deu ou tirou.

## 11. Guerras de outras eras: campanhas históricas jogáveis

**O que falta hoje:** a guerra é sempre contemporânea. O ritual tem séculos: guerras
antigas com regras, tecnologia e véu diferentes são conteúdo natural — e explicam o
presente (quem corrompeu o Graal, quem selou o quê).

**Como funcionaria:** cenários de era com regras próprias: guerra fundadora (ritual
imperfeito, Servos instáveis), guerra em cidade sitiada, guerra sem supervisor,
guerra em que o véu nem existia e a cidade inteira assistia. Jogar o passado
desbloqueia verdade sobre o presente: relíquia enterrada numa era é catalisador na
outra; o fantasma de um Mestre antigo é o seu ancestral (ideias 8/10). Servos em era
próxima da lenda lutam mais fortes — e mais presos ao mito.

**Integração:** campanha de capítulos (ideia 15) ganha cenário; arquivo meta
(ideia 11) costura eras num arco só.

**Esforço:** alto (variações de regra + escrita). **Risco:** dispersão; lançar uma
era por vez, reutilizando motor e elenco.

## 12. Criador de Servo e modding leve: o elenco da comunidade

**O que falta hoje:** 148 Servos fechados, sem editor (`modding`: 0 ocorrências).
Num jogo de fã, a fantasia de invocar *o seu* herói — histórico, literário ou
inventado — é metade do apelo, e hoje não tem porta.

**Como funcionaria:** criador guiado: nome, classe, lenda (arquétipos de origem),
stats por orçamento de pontos, skills de lista, NP montado por efeitos, desejo e
desfecho por modelo com texto do jogador. Servo criado entra no pool de invocação,
PvP e MP (com selo de "custom" e custo de poder para balancear), e pode ser
compartilhado por código/link. Validação impede monstro quebrado; ranking de fichas
compara criações. O mesmo formato serve para o editor de cenário (ideia 19).

**Integração:** PvP draft (ideia 13) e desafio diário (ideia 19) ganham conteúdo
infinito sem custo de produção; Servo criado pode virar lenda no legado do jogador.

**Esforço:** médio-alto (UI + validação + balanceamento por custo). **Risco:**
conteúdo ofensivo/quebrado em MP; custom só em sala fechada ou com aprovação do host.

---

## Ordem sugerida desta leva

1. **Sonhos do Servo (1) + obediência/Selos (6)** — a dupla Mestre–Servo é o coração
   do jogo; isto aprofunda os dois lados dela sem precisar de mapa novo.
2. **Vida de dia (5) + relações entre Servos (9)** — o mundo ganha cotidiano e os
   Servos ganham passado entre si.
3. **Mestre fantasma (8)** — pequeno perto do impacto: transforma a morte, hoje um
   ponto final, em vírgula.
