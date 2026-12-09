# Quando o Cálice Transborda — 20 ideias longas

Leitura feita sobre o repositório atual `carlosemendoncati/quando-o-calice-transborda`
(commits recentes: sprites de duelo, Apocrypha em etapas, finais de desejo para 148 Servos,
correções PvP/MP, conversa em combate, táticas novas, encontros entre Mestres, cenas do
SE.RA.PH e cinemáticas das rotas raras) e sobre o código local em `~/workspace/holygrailwargame`.

O jogo já é forte em: simulação de vida, guerra, pós-guerra encadeado (`pw_*`: aliado,
parceiro, Servo inimigo, EXTRA, Grand Order, Apocrypha, véu/reputação, base, dívidas,
Graal corrompido, facções, tabu da Origem, legado/filho), desejos e desfechos por Servo,
rotas raras (SE.RA.PH, Lua Crescente, Apocrypha), PvP 1×1 e guerra MP de até 7.

O que falta não é mais evento solto. Falta **sistema que amarre as escolhas**: espaço
(cidade), adversários com agenda própria, o Mestre como peça em risco, diplomacia com
dentes, e continuidade jogável entre vidas. As 20 ideias abaixo estão ordenadas por
impacto em gameplay/narrativa. Cada uma traz: o que falta hoje (evidência), como
funcionaria, integração, esforço e risco.

---

## 1. A cidade como tabuleiro: territórios, leylines e controle de bairros

**O que falta hoje:** a guerra acontece "na cidade", mas a cidade não existe como espaço.
Busca no código: `leylines` 0 ocorrências, `territorio` 0, `mapa` quase nada. Encontros
são sorteados, não posicionados. A base do pós-guerra (`pw_big_base`) é um número, não um lugar.

**Como funcionaria:** mapa esquemático da cidade com 8–12 distritos (porto, centro,
universidade, hospital, cemitério, distrito antigo, subúrbio, zona industrial...), cada um
com: fluxo de leyline (mana/turno), população (risco de véu), dono atual e presença de
facção. Cada noite o jogador escolhe onde caçar, patrulhar, fortificar ou esconder-se.
Controlar distritos vizinhos cria território: bônus de mana, intel de quem entra, e
emboscada quando um inimigo cruza. Perder o distrito da base expõe o Mestre. Eventos
existentes ganham endereço: o hospital vira palco de cura e de reféns; o cemitério,
de duelos e da relíquia; o porto, de fuga e contrabando.

**Integração:** alimenta base/heat do pós-guerra, facções, MP (mapa compartilhado é o
salto natural da guerra de 7) e PvP (arena com terreno). Distritos podem guardar memória
entre vidas via legado ("a rua onde Clara lutou").

**Esforço:** alto (UI de mapa + estado + rebalanceamento de encontros). **Risco:** virar
minigame de tabuleiro desconectado; mitigar fazendo toda ação de guerra passar pelo mapa.

## 2. Guerra viva: NPCs lutando entre si com agenda, jornal da guerra e consequências

**O que falta hoje:** os outros pares existem sobretudo em relação ao jogador. Aliados e
inimigos têm atitude, mas não um plano próprio que avance sem você. O jogador raramente
acorda e descobre que o mundo mudou porque dois NPCs se mataram, aliaram ou traíram.

**Como funcionaria:** cada Mestre NPC ganha objetivo (vencer, proteger alguém, desejo
específico, fugir, servir à facção), recursos e memória de ofensas. A cada noite, uma
simulação leve resolve encontros NPC×NPC com probabilidades ponderadas por poder, terreno
(ideia 1) e relações. O jogador recebe o **jornal da guerra**: fragmentos ("explosão no
porto", "um Servo caiu, identidade desconhecida"), cuja precisão depende do intel. Mortes
de NPC mudam alianças, liberam relíquias, criam vingadores e podem fechar/abrir rotas.
Se o jogador ficar passivo, a guerra anda — e pode acabar sem ele.

**Integração:** atitude de Servo inimigo e vínculo de aliado já existem; isto dá causa a
eles. Pós-guerra herda quem sobrou e por quê. MP já tem barreira de turno; o jornal vira
a tela de resumo de cada dia.

**Esforço:** alto. **Risco:** jogador se sentir espectador ou punido por RNG invisível;
mitigar com intel acionável e avisos ("algo se move no porto esta noite").

## 3. O Mestre em combate: magia própria, Mystic Code e corpo em risco

**O que falta hoje:** o Mestre comanda, usa Selos e conversa — mas raramente é uma peça
que pode ser atingida, gastar o próprio corpo ou vencer um duelo de magos. `mystic`:
0 ocorrências. A fantasia de Fate é justamente o humano frágil ao lado do monstro.

**Como funcionaria:** o Mestre ganha repertório conforme origem/lore/circuitos: magias
(gandr, reforço, barreiras, familiar, cura, maldição), um Mystic Code escolhido na
preparação (arma, veste, ferramenta de fuga) e posição em combate (atrás, flanco, linha
de frente). Inimigos inteligentes miram o Mestre; o Servo pode interceptar gastando ação.
Ferimentos do Mestre persistem entre dias e no pós-guerra (cicatriz do Selo já existe —
isto a torna mecânica). Duelos Mestre×Mestre viram cena própria quando os Servos se anulam.

**Integração:** circuitos/lore da vida pré-guerra finalmente pagam em combate; tabu e
Origem podem desbloquear magia proibida; PvP ganha segunda camada além do Servo.

**Esforço:** médio-alto. **Risco:** desequilibrar lutas e alongar turnos; limitar a 1 ação
de Mestre por rodada com custo real.

## 4. Mestres inimigos com personalidade tática e IA que aprende do jogador

**O que falta hoje:** inimigos variam por Servo e números, mas o comportamento tende ao
mesmo padrão. `adaptativ*`: 0 ocorrências. Quem joga três vidas aprende o roteiro.

**Como funcionaria:** arquétipos de Mestre (caçador de Mestres, duelista honrado,
covarde de armadilhas, fanático do desejo, protetor de civis, traidor serial) com
preferências de alvo, terreno, hora e negociação. A IA registra hábitos do jogador
(defende muito? guarda NP? foge ferido? protege o aliado?) e passa a puni-los: feint
contra quem defende, pressão contra quem acumula mana, isca contra quem persegue.
Personalidade aparece em conversa de combate e em ofertas reais de trégua.

**Integração:** conversa em combate recém-adicionada vira leitura do arquétipo; atitude
pós-guerra nasce de como ele lutou, não só do resultado.

**Esforço:** médio. **Risco:** IA "trapaceira" que lê input; ela deve aprender de
histórico, não da ação atual, e o jogo deve mostrar que ela aprendeu ("ele esperava isso").

## 5. Diplomacia com dentes: contratos geas, tréguas, reféns e traição precificada

**O que falta hoje:** aliança é basicamente um estado binário e boa vontade. Não há
instrumento mágico que torne promessa custosa — justamente o coração político de Fate.
`geas`: 0 ocorrências.

**Como funcionaria:** negociar termos concretos: não-agressão por N noites, divisão de
território, troca de intel, proteção mútua, entrega de relíquia, refém voluntário.
Contrato selado impõe penalidade automática à quebra (dor, perda de circuito, marca
visível, Servo enfraquecido) proporcional ao termo. NPCs aceitam conforme objetivo,
medo e reputação do jogador; alguns assinam já planejando a brecha ("não atacarei você"
≠ "meu Servo não atacará"). Trair sem contrato é livre, mas destrói crédito com todos
que souberem — e o jornal da guerra (ideia 2) espalha.

**Integração:** dívidas mágicas do pós-guerra já têm livro-razão; geas é a versão de
guerra. MP ganha diplomacia de verdade entre humanos, com contrato executado pelo servidor.

**Esforço:** médio-alto. **Risco:** interface de negociação pesada; usar modelos de
termos com 3–5 cláusulas, não texto livre.

## 6. O véu durante a guerra: civis, mídia, Igreja e Associação intervindo

**O que falta hoje:** exposição/heat existem no pós-guerra (`pw_big_veil`), mas durante a
guerra lutar no centro ao meio-dia custa pouco. O segredo da magia é regra do mundo sem
fiscal em tempo real.

**Como funcionaria:** cada ação pública gera exposição local; testemunhas viram notícia,
vídeo, boato. Limiares disparam respostas graduais: supervisor da Igreja intima,
Associação manda executor, polícia cerca o distrito, um jornalista passa a seguir você.
O jogador pode apagar memórias (custo moral/mana), plantar explicação, subornar, ou
abraçar a fama. Servos famosos e NPs espetaculares são quase impossíveis de esconder —
escolher onde lutar (ideia 1) vira decisão narrativa.

**Integração:** heat do pós-guerra passa a ser herdado da guerra, não sorteado depois;
facções ganham dentes; finais de desejo mudam se o mundo souber.

**Esforço:** médio. **Risco:** virar medidor punitivo; cada limiar deve abrir cena e
escolha, não só penalidade.

## 7. Identidade do Servo inimigo como investigação jogável

**O que falta hoje:** intel existe, mas revelar quem é o Servo inimigo ainda é mais
"acumular número" do que deduzir. Saber o nome deveria mudar a luta: fraqueza, lenda,
NP, quem ele teme.

**Como funcionaria:** pistas coletáveis por observação (arma, sotaque, traje, técnica,
reação a um nome), pesquisa (biblioteca, Associação, sonhos do Servo aliado) e provocação
em conversa. O jogador monta hipóteses num quadro de dedução; confirmar a identidade
desbloqueia: fraqueza explorável, diálogo específico, chance de abalar o desejo dele e
previsão do NP. Errar a hipótese e agir sobre ela tem custo. Servos com identidade
oculta por skill exigem rota própria.

**Integração:** conversa em combate e sondar recém-adicionados são a porta de entrada;
finais de desejo por Servo ganham versão "você sabia quem ele era".

**Esforço:** médio (dados por Servo são o gargalo: 148 fichas). **Risco:** trabalho de
conteúdo enorme; começar por arquétipo + 30 Servos frequentes, resto por dados.

## 8. Vínculo que vira poder: árvore do Servo, NP que evolui e lenda reescrita

**O que falta hoje:** confiança/vínculo sobem e destravam cenas, mas o Servo luta quase
igual no dia 1 e no dia 14. O crescimento é do jogador, não da dupla.

**Como funcionaria:** marcos de vínculo abrem escolhas permanentes: skill de dupla
(interceptação, combo, NP em cadeia), leitura do desejo (atalho para o final dele),
e **evolução do NP** conforme como foi usado — NP usado para proteger vira escudo;
para executar, vira golpe final com custo moral. Em vínculo máximo, a lenda pode ser
reescrita: o Servo aceita um destino diferente do mito, mudando desfecho e pós-guerra.
Negligenciar o Servo também tem árvore: ressentimento, autonomia, recusa de ordens.

**Integração:** diálogos Mestre–Servo e desejos já existem; isto dá consequência
mecânica a eles. Okita solo é o protótipo emocional disso.

**Esforço:** médio-alto. **Risco:** power creep; evolução deve trocar, não só somar.

## 9. Preparação longa jogável: catalisador, invocação direcionada e guerra anunciada

**O que falta hoje:** a vida pré-guerra é rica, mas a transição para a guerra ainda é
rápida: `catalisador` aparece 1 vez. Escolher quem invocar — ou arriscar o acaso — é uma
das decisões mais Fate que existem.

**Como funcionaria:** arco de preparação de vários anos/eventos: boatos da próxima
guerra, busca por catalisador (leilão, ruína, herança, roubo, favor à facção), estudo de
candidatos, ritual com variáveis (lua, leyline, sacrifício, compatibilidade). Catalisador
forte direciona classe/identidade, mas atrai atenção e dívida; invocar sem catalisador
dá compatibilidade alta e surpresa. Rivais também preparam — e podem roubar seu
catalisador. Quem não quer guerra pode tentar vender o catalisador e sair, com preço.

**Integração:** leilão de memórias e dívidas do pós-guerra viram preparação da próxima;
legado/filho herda catalisador de família; MP ganha fase de draft diegética.

**Esforço:** médio. **Risco:** alongar o caminho até a guerra; manter opcional e com
atalho para quem quer lutar já.

## 10. A próxima geração jogável: filho, aluno ou herdeiro como protagonista

**O que falta hoje:** filho/aluno existem no pós-guerra e no legado (`pw_legacy_child_*`),
mas como eventos, não como vida jogável. A história mais forte do jogo — o que a guerra
faz com quem vem depois — para na porta.

**Como funcionaria:** ao fim de uma vida, opção de continuar como herdeiro: herda
circuitos, relíquia, dívidas, inimigos, reputação e um Servo que lembra da família
(já existe "Servo que lembra"). A infância dele é assombrada por escolhas do pai/mãe:
o contrato não pago cobra, o aliado vira mentor, o Servo que odiava volta. Guerras
geracionais têm regras próprias (o Graal reconhece sangue). Três gerações desbloqueiam
final de linhagem.

**Integração:** legado persistente atual é a fundação; isto o transforma em campanha.
Tabu quebrado por um ancestral pode ser o fardo do neto.

**Esforço:** alto. **Risco:** escopo; começar com herdeiro de 1 geração e herança enxuta.

## 11. New Game+ com memória e final verdadeiro entre rotas

**O que falta hoje:** anti-repetição e legado existem entre vidas, mas não há arco que
costure as rotas raras (SE.RA.PH, Lua Crescente, Apocrypha, tabu) num desfecho maior.
Cada vida termina; nenhuma soma.

**Como funcionaria:** um registro meta diegético — o arquivo do Graal — guarda o que o
jogador já viveu: desejos concedidos, tabus quebrados/respeitados, Servos que lembram.
Certas combinações abrem cenas de eco em vidas seguintes e, no limite, uma guerra final
em que ecos de vidas passadas são os oponentes (seus antigos Servos e Mestres, com os
desejos que você concedeu). Final verdadeiro exige não vencer tudo, mas responder o que
o desejo custa — amarrando Graal corrompido, preço e Origem.

**Integração:** usa legado, fama, corrupção e desfechos já rastreados. É a recompensa de
longo prazo que hoje falta para quem joga muitas vidas.

**Esforço:** alto. **Risco:** esconder conteúdo atrás de grind; ecos devem aparecer cedo,
o final é que é tardio.

## 12. MP como guerra narrativa compartilhada, não só motor de fases

**O que falta hoje:** o MP (`mp-core.js`, ~271 linhas) é um motor próprio enxuto:
preparação/guerra/epílogo sem os eventos narrativos, desejos e desfechos do single-player,
sem chat e sem diplomacia. É o modo com maior potencial social e o mais fino em conteúdo.

**Como funcionaria:** eventos compartilhados que atingem a sala inteira (supervisor,
singularidade, Servo errante), diplomacia com geas entre humanos (ideia 5), jornal da
guerra comum (ideia 2), chat/whispers com registro, espectador com visão atrasada,
epílogo coletivo em que o desejo do vencedor afeta os perdedores. Salas persistentes de
vários dias com turno assíncrono e notificação, para guerra de verdade entre amigos.

**Integração:** reaproveita pools de eventos do single-player filtrados para multiplayer;
PvP vira o modo rápido, MP o modo campanha.

**Esforço:** alto (servidor + sincronização + moderação). **Risco:** trapaça e abandono de
sala; barreira de turno e force-advance já mitigam parte.

## 13. PvP com draft, torneio, ranked e replay

**O que falta hoje:** PvP (`pvp-core.js`, ~91 linhas) é duelo direto com ações básicas.
Sem draft/ban, sem formato, sem memória competitiva: `torneio`, `ranked`, `replay` = 0.

**Como funcionaria:** draft com bans e escolha cega de Servo + Mystic Code (ideia 3),
melhor-de-3 com troca de Servo, torneio de chaveamento para 4/8 amigos, ranked sazonal
com divisões temáticas, replay compartilhável turno a turno e modo espectador. Regras
alternativas: só uma classe, custo de poder limitado, guerra de duplas 2×2 com aliado.

**Integração:** sprites de duelo novos são a apresentação perfeita; ranking alimenta fama
no single-player como lenda urbana.

**Esforço:** médio. **Risco:** balanceamento entre 148 Servos; draft com custo de poder
resolve melhor que nerfar um a um.

## 14. Singularidades e Torre: modo roguelite de expedições Grand Order

**O que falta hoje:** Grand Order existe como cadeia de eventos no pós-guerra
(`pw_fgo_*`), não como modo jogável de expedição com party, mapa de nós e chefe.

**Como funcionaria:** modo separado e rejogável: montar party de 3 Servos (desbloqueados
pelas vidas), atravessar singularidade com nós de batalha/evento/loja/fogueira, chefe
com mecânica própria (Beast, Lostbelt King), morte permanente na run e recompensas que
voltam para a vida principal (catalisadores, relíquias, memórias). Torre infinita de
andares para quem quer só lutar, com modificadores semanais.

**Integração:** dá uso aos 148 Servos fora da guerra principal e um loop curto para
sessões de 15 minutos, que o jogo hoje não tem.

**Esforço:** alto. **Risco:** virar outro jogo; reaproveitar motor de duelo e sprites.

## 15. Campanha de capítulos com protagonistas fixos e escolhas que importam

**O que falta hoje:** tudo é simulação emergente; não há história autoral com começo,
meio e fim para quem quer narrativa guiada. `campanha`: 0 ocorrências. Clara Mercer já
provou que personagem fixo gera apego (conto, ranking de fichas).

**Como funcionaria:** campanha em capítulos (ex.: 3 protagonistas em guerras ligadas),
cenas escritas com escolhas que mudam capítulos seguintes, batalhas roteirizadas com
condições de vitória diferentes de "matar todos" (proteger, fugir, convencer, resistir
N turnos). Finais múltiplos por capítulo alimentam o arquivo meta (ideia 11).

**Integração:** usa rotas raras e cinemáticas novas; personagens da campanha podem
aparecer como NPCs na simulação depois de concluída.

**Esforço:** alto (escrita). **Risco:** custo de conteúdo por hora de jogo; capítulos
curtos e rejogáveis com ramificações reais, não corredores.

## 16. Economia da guerra: mana, dinheiro, favores e mercado negro de magos

**O que falta hoje:** recursos são sobretudo HP/mana/Selos. Dívida existe no pós-guerra,
mas durante a guerra não há o que comprar, vender ou dever — e mago sem recurso é só
número menor.

**Como funcionaria:** três moedas com tensão entre si: mana (leyline, ideia 1), dinheiro
(vida civil, patrocinador, saque) e favores (facções, aliados, mercado negro). Comprar
catalisador, informação, cura, esconderijo, executor emprestado, silêncio de testemunha.
Vender relíquia ou memória (leilão já existe no pós-guerra) resolve hoje e cobra amanhã.
Patrocinador rico impõe condições ao desejo.

**Integração:** dívidas, base e facções do pós-guerra ganham origem na guerra; preparação
(ideia 9) ganha preços.

**Esforço:** médio. **Risco:** virar planilha; limitar a decisões grandes e raras.

## 17. Tempo como tática: noite/dia, lua, clima e terreno que mudam a luta

**O que falta hoje:** o clima lembra a guerra no pós-guerra (`pw_orig_weather`), mas na
batalha quase nada depende de quando/onde se luta. `clima`: 0 ocorrências no motor.

**Como funcionaria:** relógio da guerra com fases (entardecer, meia-noite, madrugada,
amanhecer) afetando Servos por lenda (vampiros, lobos, deuses do sol), lua cheia
fortalecendo certos NPs, chuva apagando fogo e escondendo rastros, neblina favorecendo
Assassin, terreno do distrito (ideia 1) com cobertura, altura e civis. Previsão do tempo
vira intel: planejar a noite grande para a tempestade certa.

**Integração:** sprites de duelo por estágio do dia já existem; isto dá regra ao visual.
Lua Crescente como rota ganha mecânica, não só tema.

**Esforço:** médio. **Risco:** modificadores invisíveis frustram; mostrar sempre o porquê.

## 18. Servo sem Mestre: morte, recontratação e o errante recrutável

**O que falta hoje:** quando um Mestre morre, o Servo tende a sair de cena ou ser
recontratado por NPC nos bastidores. O jogador raramente pode salvar, recrutar ou ser
caçado por um Servo órfão com vontade própria.

**Como funcionaria:** Servos órfãos sobrevivem por tempo limitado conforme Independent
Action; podem procurar novo Mestre (você, um rival, um civil), vingar o antigo, ou
enlouquecer sem âncora. Recrutar um segundo Servo é poder enorme com custo: mana
dividida, ciúme/conflito entre Servos, atenção do supervisor. Seu próprio Servo, se você
cair, pode continuar a guerra por você — e o pós-guerra dele vira jogável em epílogo.

**Integração:** atitude de Servo inimigo e "Servo que lembra" são a base emocional;
Apocrypha já flerta com coração herdado (`pw_apo_heart`).

**Esforço:** médio. **Risco:** desequilíbrio de poder; custo de manutenção deve doer.

## 19. Desafio diário, seeds compartilháveis e editor de cenário

**O que falta hoje:** há seed interna (114 ocorrências), mas nada para o jogador
compartilhar uma vida, desafiar um amigo na mesma guerra ou montar cenário. `desafio`,
`diario`: 0.

**Como funcionaria:** desafio diário/semanal com seed fixa e regras especiais (só
Assassins, sem Selos, guerra de 3 dias), ranking de amigos, código de vida
compartilhável ("joga minha guerra"), editor simples de cenário (cidade, elenco,
regras, desejo proibido) exportável por link. O relatório final em texto já existe como
tradição — isto o torna comparável.

**Integração:** PvP/MP ganham porta de entrada assíncrona; ranking de fichas do Kadu
vira sistema dentro do jogo.

**Esforço:** médio. **Risco:** determinismo da seed precisa ser garantido entre versões;
versionar o código de desafio.

## 20. A base que sustenta tudo: PT-BR completo, tutorial vivo, códice e acessibilidade

**O que falta hoje:** textos novos das melhorias ainda caem em inglês/coreano em vários
pontos; não há tutorial (`tutorial`: 0) para um jogo com esta densidade; acessibilidade
não é tratada como sistema. É a ideia menos glamourosa e a que mais destrava as outras 19.

**Como funcionaria:** tradução PT-BR completa dos sistemas novos com glossário fixo
(Servo, Selo, Fantasma Nobre), tutorial diegético na primeira vida (supervisor ensina
jogando, pulável), códice que registra o que o jogador já descobriu (Servos, regras,
facções — sem spoiler do que não viu), opções de ritmo (velocidade de texto, reduzir
animações, fonte maior, contraste, leitor de tela nos botões principais) e save com
export/import e sincronização entre aparelhos.

**Integração:** códice alimenta investigação (ideia 7) e arquivo meta (ideia 11);
acessibilidade respeita `prefers-reduced-motion` já usado nas salas.

**Esforço:** médio e contínuo. **Risco:** nenhum de design; só competir por tempo com
conteúdo novo — por isso entra como fundação, não como enfeite final.

---

## Se fosse para escolher 3 para começar

1. **Cidade como tabuleiro (1) + guerra viva (2)** — juntas transformam eventos
   sorteados em mundo que anda sem o jogador. É o salto de "simulador de eventos"
   para "guerra".
2. **Mestre em combate (3) + diplomacia geas (5)** — dão corpo e política a quem hoje
   só aperta botão de comando.
3. **Próxima geração jogável (10)** — é a ideia que nenhum outro jogo do gênero tem
   pronta, e a fundação (legado, filho, Servo que lembra) já está no código.
