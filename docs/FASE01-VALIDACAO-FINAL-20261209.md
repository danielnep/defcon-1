# Fase 01 — checklist obrigatório de aceite final
Direção: Daniel, 09/12/2026. Os 12 itens selecionados são critérios obrigatórios, não evidência de aprovação. Executor deste bloco: May. Avisos de missão/HUD/fila/duração têm dono em outro chat; não duplicar.
- [ ] Cargueiros possuem escala e profundidade visual adequadas.
- [ ] Danos e reconstrução são perceptíveis durante o gameplay.
- [ ] Robôs percorrem fisicamente o casco.
- [ ] Mensageiros realizam desvios e transferências reais.
- [ ] Reforços respondem aos acontecimentos da campanha.
- [ ] Nave-mãe inimiga se movimenta e oferece resistência.
- [ ] Planeta e cargueiros preservam continuidade espacial.
- [ ] Respawn ocorre no cargueiro terrestre.
- [ ] Avisos antecedem os acontecimentos.
- [ ] Campanha pode ser concluída sem travamentos ou ondas infinitas.
- [ ] Identidade visual, câmera e efeitos anteriores foram preservados.
- [ ] Desempenho permanece estável durante batalhas prolongadas.

## Verificação técnica dos 12 critérios (não é aceite independente)
Revisão-base ba51fff, correção de cache e suíte integral desta revisão. Os campos oficiais acima permanecem reservados ao aceite final; esta coluna documenta a evidência objetiva disponível, sem criar fila nova.

| Critério | Evidência técnica | Limite restante |
|---|---|---|
| 01. Escala/profundidade | Parcial: capital-scale, capital-mesh, capturas do lote 02 | Adequação visual no playtest |
| 02. Danos e reconstrução | Parcial: dock-reconstruction, capital-scale, soldagem interrompida em impacto | Percepção em combate |
| 03. Robôs percorrem casco | Confirmado: dock-reconstruction, caminhada e reparo localizado | Aceite final |
| 04. Desvios e transferências | Confirmado: courier-relay, proximidade real, prazo, obstáculos, aviso por tentativa | Aceite final |
| 05. Reforços adaptativos | Confirmado: phase-one-command, relatório, alvos e ondas limitadas; 18 cenários do lote 11 | Aceite de balanceamento |
| 06. Matriz móvel/resistente | Confirmado: campaign-continuity, phase-one-command, movimento contínuo e dano real | Aceite final |
| 07. Continuidade espacial | Confirmado tecnicamente: capitais, jogador e Terra sem salto no renderer nas quatro transições, duas resoluções | Aceite visual integrado |
| 08. Respawn no cargueiro | Confirmado: dock-checkpoint, reserva única e ponto de saída móvel | Aceite final |
| 09. Avisos antecedem eventos | Confirmado: mission-notices, phase-one-command, courier-relay | Aceite final |
| 10. Campanha sem travamentos/ondas infinitas | Parcial: seis vitórias controladas; limites de entidades e ondas | Estabilidade prolongada humana |
| 11. Identidade/câmera/efeitos | Parcial: testes de câmera real, HUD, avarias, capturas; ajustes preservados | Aceite visual integrado |
| 12. Estabilidade em batalha prolongada | Parcial: comparações de cadência e custo de frame registradas | Teste físico prolongado e revisão independente |

Resumo: 7 critérios com evidência técnica direta, 5 com evidência parcial; 0/12 aceites finais formalizados. Não confundir teste funcional com homologação.

## Checkpoint lote 02 — cargueiros
Base b82d8caa62b118b2e311eb463db746ab0acea243; branch may/fase01-continuidade-20261209.
- Campanha estendida (Contato/Interceptação): raio terrestre 96 -> 148 (+54,2%); variantes hostis +30%. Modos legados mantêm escala física. Pontos de saída e canal terrestre ajustados com escala; colisão usa raio da entidade.
- Silhueta octogonal terrestre e crescente alienígena preservadas; dois níveis de casco, ponte elevada, baias, placas, faces laterais e janelas. Render Canvas 2,5D, sem nova engine. Danos localizados mudam conforme integridade; reconstrução ativa/robôs ainda pendentes. Contornos hostis moderados após inspeção.
- Cache limitado a 24 tiles estáticos OffscreenCanvas de 512x512; fallback desenho direto. Danos dinâmicos não entram no cache.
- Testes: 318/318 suíte completa; app-smoke passou; git diff --check passou. Três novos testes de escala/saídas/danos/modos. Capturas inspecionadas antes/depois: /tmp/defcon-capitals-before.png, /tmp/defcon-capitals-cached.png. Microbenchmark de desenho p95 antes 1,3 ms; versão detalhada sem cache 3,5 ms; candidato com cache 0,4 ms, p99 1,9 ms. Não é benchmark de FPS.
- Chromium headless, simulação determinística 240 passos: viewport 430x820 p95/p99 15,1/19,4 ms; 1280x720 17,1/22,5 ms; zero pageerror. Não comprova estabilidade em combate prolongado nem aparelho físico. Arte ainda sujeita a aceite do proprietário.
- Nenhum arquivo de HUD, avisos ou produção alterado. Próxima tarefa: robôs reconstrutores e escudo limitado; depois respawn/checkpoint, comunicação/escalada, final e teste integral. Gate final permanece aberto.

## Tabela original — fila de trabalho (o checklist é somente aceite derivado)
| Lote | Tarefa | Estado |
|---|---|---|
| 01 | Continuidade espacial inicial | Implementado no arco inicial e persistência dos capitais |
| 02 | Cargueiros maiores, dois andares e avarias | Implementado, aceite visual pendente |
| 03 | Robôs reconstrutores e campo de força | Implementado, testes objetivos passaram |
| 04 | Checkpoint móvel e renascimento | Implementado, validação objetiva |
| 05 | Mensageiros e transferência de informações | Implementado, validação objetiva |
| 06 | Inteligência militar adaptativa | Implementado; testes objetivos passaram |
| 07 | Avisos narrativos sem cards | Implementado por outro chat; integrado em d55578b |
| 08 | Confronto final e integração da fase | Implementado; duas rotas completas em simulação controlada |
| 09 | Polimento e QA integral | Integração das correções verificadas; homologação perceptiva e estabilidade no aparelho a cargo do proprietário |
| 10 | Avarias visíveis e proporcionais na nave do jogador | Publicado; 4 naves e 2 resoluções verificadas, aceite pendente |
| 11 | Mais inimigos e resistência proporcional à frota aliada | Publicado; 18 cenários comparativos, playtest e aceite pendentes |
| 12 | Acionamento manual e retomada após colisões graves | Publicado; teclado/toque e colisão real verificados, limiar sujeito a aceite |
| 13 | Restaurar linha vertical de distribuição da frota no HUD | Publicado; 5 resoluções e controles verificados, aceite pendente |
| 14 | Restaurar zoom-in contextual da câmera | Publicado; teste de câmera real em 3 resoluções, aceite pendente |
| 15 | Asteroides resistentes ocasionais sob controle do Maestro | Implementado, testes objetivos aprovados; percepção de ritmo a validar no playtest humano |

## Direção de Daniel — novos pedidos do playtest de 09/12/2026
Revisão de referência publicada: e88c015. Os lotes 10–14 integram a tabela original acima; não são outra fila. São relatos de gameplay do proprietário, ainda não reproduzidos nesta etapa de registro. Não marcar o checklist final automaticamente. Maestro: reconciliar com a branch coordenadora antes de assumir a execução; um dono por chave, sem implementação duplicada. Manter identidade visual, campanha, câmera contextual, saves, efeitos e desempenho. Publicar apenas correções aprovadas conforme autorização vigente.

| Lote / chave | Especialistas May | Critério de aceite |
|---|---|---|
| 10 / defcon1:avarias:feedback-player | IntegradorVisual, Renderizacao, Fisica, Audio, QA | A perda de casco aparece fisicamente na nave e é perceptível na cena em movimento, proporcional à gravidade; escudo e casco distinguíveis; feedback de impacto, avarias persistentes até reparo e recuperação coerente. Não depender apenas dos números no HUD, nem introduzir aros ou poluição visual. Reproduzir impactos, casco crítico, reparo e morte. |
| 11 / defcon1:combate:resistencia-frota | Inteligencia, Balanceamento, Designer, QA | Inimigos em número e força suficientes para representar ameaça real diante do jogador e sua equipe; ondas, táticas e reforços coerentes com a campanha e com a força aliada. Medir tempo de combate, sobrevivência, abates e participação das alas em seeds/dificuldades distintas; evitar ondas infinitas, injustiça e perda de FPS. Conferir os candidatos de ordens adaptativas e escolta antes de modificar. |
| 12 / defcon1:pilotagem:acionamento-voo | Designer, Fisica, Arquiteto, UI_UX, QA | Pedido: início do voo acionado pelo jogador, com atenção às colisões sérias envolvendo muitos caças ou rochas duras. Teclado: seta para frente (↑). Mobile: proposta de comando de propulsão/retomada por botão contextual no alcance do polegar ou gesto compatível com a pilotagem. Interpretação de trabalho: início manual e retomada deliberada após impacto grave, sem confundir com dash, respawn ou pausas; confirmar a transição precisa antes de alterar a mecânica central. Testar comando, impacto forte, retomada, inércia e ausência de acionamento acidental. |
| 13 / defcon1:hud:distribuicao-vertical-frota | UI_UX, IntegradorVisual, QA | Linha/controle vertical de divisão ataque–defesa da frota visível, funcional e separado do radar; alterar a proporção provoca redistribuição real das alas. Validar toque, teclado J/K, retrato, paisagem, desktop e ausência de sobreposição. Reutilizar wing-balance e ordens existentes; investigar CSS que oculta ou altera orientação antes de criar componente. |
| 14 / defcon1:camera:zoom-in-contextual | Renderizacao, Arquiteto, Designer, QA | Zoom-in volta a aproximar nos contextos definidos (voo/exploração e enquadramentos próximos), com zoom-out adaptativo a ameaças e grandes estruturas, transição suave, nave e alvos legíveis. Preservar cenas narrativas, enquadramento de cargueiros, radar/HUD e opção de movimento reduzido; testar com a câmera real em combate, exploração e transições. |

**Portão final (09):** retestar os 12 critérios originais com evidência fresca após integrar 10–15. Testes funcionais anteriores não encerram regressões relatadas pelo proprietário.

## Lote 15 — direção de balanceamento ambiental
Daniel definiu que asteroides resistentes devem ser ocasionais, sob a coordenação do Maestro, e não dominar o percurso. O motor de equilíbrio precisa harmonizar pressão hostil, obstáculos, oportunidades de recuperação, progresso e feedback de competência. A métrica de produto é qualidade da experiência (imersão, desafio justo, clareza, autonomia e satisfação), não uma alegação de medir dopamina ou maximizar comportamento compulsivo. Critério transversal aos lotes 10–14, particularmente ao 11 e 12: não aumentar pressão isoladamente sem considerar a carga simultânea sobre o jogador. Não manipular recompensas, HP de inimigos já existentes ou monetização para forçar permanência.

Implementação 15: fonte canônica em agents/diretor e agents/maestro; geração de rajadas consulta Maestro. Rochas fixas mantêm identidade e posições determinísticas, com raios menores que 30. Rochas resistentes entram somente por autorização da política, no máximo uma ativa, após 24 s, intervalo mínimo de 36 s e chance de 30% nas oportunidades elegíveis. Bloqueio de novas resistentes quando casco abaixo de 65%, escudo abaixo de 45%, quatro ameaças próximas, boss, recuperação, overload ou alta pressão. Rajadas mais espaçadas e menores nesses momentos. Parâmetros iniciais, sujeitos a playtest; não remover obstáculos existentes ao mudar de estado. Cenário decorativo e colisão/rachadura/mineração permanecem.
- Baseline vs candidato: 32 sementes, 30 células por semente, 300 s de relógio controlado por semente, metade com casco vulnerável. Campo: 9995/16883 resistentes -> 0/17048. Rajadas: 1531/3481 (44,0%) -> 56/1981 (2,83%); pico simultâneo 9 -> 1; novas resistentes sob vulnerabilidade 756 -> 0; intervalo mínimo observado 0 -> 53 s. Amostras de campo podem incluir a mesma rocha em células vizinhas. Teste de política, não 32 partidas humanas nem mensuração de neuroquímica.
- 380/380 testes e smoke aprovados. Chromium 430x820/1280x720, Voo Livre real com fixture de tempo/seed: 18 rochas iniciais, nenhuma resistente; rajada elegível 4 rochas/1 resistente; vulnerabilidade 3 rochas/0 resistentes. Zero pageerror. Captura móvel inspecionada; não comprova percepção de dificuldade, desempenho prolongado nem aparelho físico.
- Reprodutores scripts/qa-asteroid-density.mjs e scripts/qa-asteroid-pacing-browser.cjs. Evidências na VPS em /srv/defcon-qa/fase01-asteroides-maestro-20261209/evidence. May Game Engineering: Diretor, Arquiteto, Balanceamento, Neurocientista, QA e Publicador; papéis locais, sem alegar verificação independente. Chave defcon1:balanceamento:asteroides-ocasionais. Não substituir as tarefas 10–14. Lote 09 continua aberto.

## Centro de comando portátil — continuidade entre chats
A tabela original deste arquivo é a fila canônica do DEFCON1. O chat que atua como centro de comando pode ser substituído quando ficar lento, perder contexto ou travar; a fila, os critérios e os checkpoints permanecem no repositório, não presos ao histórico de uma conversa. Não criar outra fila nem renumerar os lotes.

**Entrada de um novo chat:** carregar May Game Engineering e Corregedoria; ler AGENTS.md, governança e este arquivo; conferir SHA de main e da revisão web efetivamente publicada, branches candidatas e worktrees na VPS. Reconciliar mudanças do outro executor antes de escolher uma tarefa. Assumir somente uma chave de trabalho por vez, sem duplicar o dono vigente. Se não for possível verificar a posse, não sobrescrever candidato existente: usar checkout isolado e registrar a dependência.

**Checkpoint de passagem:** registrar no próprio lote a chave, dono/estado, SHA-base, SHA candidato, branch/worktree, arquivos, alterações verificadas, testes e logs, publicação/rollback, impedimentos e próxima ação concreta. Preservar trabalho incompleto; nunca marcar como concluído por troca de chat. Ao retomar, testar a conexão autorizada antes de alegar falta de acesso, conferir o estado real e continuar do ponto pendente. Não exigir repetição dos pedidos. Avançar pelos lotes autorizados após QA; o checklist de 12 critérios é o portão final, não uma segunda fila.

**Ponto de partida confirmado em 09/12/2026:** revisão web e main 385cd076f278b3e7ef59c2579e2030b0dc1eccb9, cujo código jogável corresponde a e88c015 (377 testes e smoke aprovados; mudança posterior apenas documental). Lotes 10–14 registrados, sem implementação/validação neste checkpoint. Lote 09 aberto. Reconciliar as branches de mensageiros, ordens adaptativas e reconstrução do outro chat antes de mexer nesses subsistemas. Próxima tarefa sugerida: 10 (avarias do jogador), salvo trabalho já assumido pelo executor coordenador. Nenhum APK; publicação web de correções validadas segue a autorização vigente de Daniel.

Comando de retomada: "Assuma o centro de comando DEFCON1. Carregue May Game Engineering, leia a tabela canônica e o último checkpoint no GitHub/VPS, reconcilie o que os outros chats fizeram e execute a próxima tarefa pendente. Teste, corrija e publique somente o que passar; registre o checkpoint e avance, sem duplicar trabalho."

## Lote 03
Regiões de avaria e três robôs ancorados em coordenadas locais. Caminham até o dano, param para soldar, voltam à base; recuperação limitada a 0,92 HP/s por robô, pausa breve em impactos de casco. Campo de força de 24 pontos, sem reposição automática; ataque excedente danifica a região mais próxima. A abertura aguarda reconstrução real antes de avançar. Eventos de campo/reconstrução separados. Testes: 322/322 e smoke passaram; nenhum deploy. Valores candidatos a ajuste de dificuldade. O checklist não cria nova fila; seus critérios serão marcados após evidência final.

## Lote 04
Reserva opcional existente é consumida para relançar no cargueiro vivo, mantendo a regra de integridade de emergência e proteção curta; sem reserva ou sem cargueiro viável há derrota. Save versionado guarda posição/velocidade, integridade, campo, regiões, robôs e alas; restauração valida o conteúdo e relança no ponto atual. Saves antigos continuam aceitos. O save ainda retoma o setor, não um snapshot integral dos inimigos e projéteis. 325/325 testes e app-smoke passaram; nenhuma publicação.

## Lote 05
Mensageiro usa dois desvios laterais finitos e evita destroços próximos por steering. Até duas transferências físicas entre naves vivas, distância máxima 32 unidades, sem curar naves nem reposicionar a matriz. Escolta acompanha e sinal continua com o novo portador. Se o portador morrer antes da troca, sinal é interceptado. 328/328 e app-smoke passaram. Interceptação entregue ainda usa resultado legado até lote 06; não declarar campanha integral concluída.

## Lotes 06–08 e portão 09
- Entrega de relatório não encerra a partida: 3 caças se interceptado ou 5 se entregue; um segundo relatório só nasce de caça sobrevivente após dano comprovado, e pode gerar uma ala extra de 3. Depois de repelir os caças, 3 intermediárias; no máximo três ondas de resposta, sem gerador concorrente nesse arco. Alocação tática reavaliada a cada 2,8 s por integridade e alvos disponíveis. Caças aliados podem sofrer dano real e atacar a matriz na etapa final. A matriz mantém HP e identidade, sem ressurgir na transição Contato/Interceptação. Cargueiro terrestre mantém a instância nas transições; checkpoint inclui variante, posição e dano da matriz. Setores originais mantidos: o confronto fecha o arco Contato/Interceptação antes de Cerco, não reescreve os setores posteriores.
- Lote 07 incorporado do outro chat em d55578b; conflito em startGame resolvido mantendo reset da fila, callback de conclusão e restauração de checkpoint. Gate usado para ondas, relatório secundário, tentativa de transferência e assalto.
- 343 testes unitários e integração, incluindo duas rotas contínuas do arco inicial com relógio de avisos e projétil real para abater matriz; driver controlado (invulnerabilidade e dano de teste), não playtest humano. Smoke completo passou, incl. reserva, save, UI e mudança esperada de resultado do relatório. Teste real de projéteis dirigidos ao caça aliado e à matriz.
- Chromium headless, mesmo cenário d55578b vs candidato, seed .51, 720 passos (12 s simulados), 74 entidades máx. 430x820 p95/p99 15,6/19,6 -> 19,2/28,7 ms; 1280x720 18,5/25,7 -> 20,5/27,8 ms. Zero pageerror e estado playing em ambas. Capturas inspecionadas 430x820 equivalentes. Medidas CPU de update+draw, uma rodada, não FPS físico; regressão observada, causa não isolada e portão de performance NÃO aprovado. Arte sujeita a aceite do proprietário, campanha completa humana e batalha prolongada ainda não certificadas. Logs /tmp/defcon-phase-one-perf-{base,candidate}.log e capturas /tmp/defcon-phase-one-{baseline,candidate}-430x820.png na VPS.
- Sem merge em main, deploy ou APK. Checklist final continua sendo resultado dos critérios de aceite das tarefas, não uma fila paralela.

## Lote 09 — correção de renderização 2D (primeira iteração)
Perfil controlado 430x820, 360 passos: 3870 ms acumulados em draw; background 3282 ms (~84,8%); fallbackSky 2844 ms; update 107 ms. O teste de loop original usava composição intermediária no canvas principal; o jogo dispõe de camada 2D independente. Padrão nativo CanvasPattern foi ensaiado e descartado (p95 móvel 27,6 ms, pior). Correção incorporada somente em scenery.mjs: limitar drawImage aos quadrantes fonte realmente visíveis; mesmas coordenadas, escala, parallax, opacidade, densidade e efeitos; fallback de quatro draws mantido para fontes sem dimensões.
- Comparação 96be8a3 vs candidato, Chromium headless, seed .51, máximo 74 entidades. Capturas da cena final, camada 2D e rAF, 430x820 e 1280x720: diferença RGB zero pixel a pixel (PIL ImageChops).
- Com camada de fundo própria e requestAnimationFrame, 360 passos: móvel intervalo p95/p99 33,4/50 -> 33,4/33,4 ms, >50ms 2 -> 1; desktop 49,9/66,7 -> 33,4/50 ms, >50ms 7 -> 3. CPU update+draw p95/p99 móvel 13,7/18,4 -> 14/17,1 ms; desktop 14,6/19,5 -> 13,9/16,5 ms.
- Caminho standalone, 720 passos: p95/p99 móvel 19,2/28,7 -> 18,5/22 ms; desktop 20,5/27,8 -> 20/24 ms. Uma rodada por configuração, VPS compartilhada; resultado indicativo, não garantia de FPS nem causalidade da regressão anterior. A meta de 60 FPS ainda não foi comprovada. Teste humano prolongado pendente.
- Novo teste de cobertura exata, deslocamento fracionário e continuidade de escala. Suíte 344/344; smoke completo passou; sem erros JavaScript nas capturas.
- Escopo isolado de HUD e avisos: somente dist/scenery.mjs, tests/scenery.test.mjs e documentação de evidências. Sem merge em main ou deploy.

## Checkpoint integrado — lotes 11 e 13
Chaves defcon1:combate:resistencia-frota e defcon1:hud:distribuicao-vertical-frota; dono May; detalhes e evidências em [Resistência](FASE01-RESISTENCIA-FROTA-20261209.md) e [Ajustador](FASE01-AJUSTADOR-VERTICAL-20261209.md). Integra correções anteriores de mensageiros/reconstrução e main 578bd8e. Testes 392/392 e smoke; cinco resoluções de UI; 18 cenários de balanceamento. Candidato separado, sem publicação própria. Lotes 10, 12, 14 e 09 ainda abertos; conferir o outro chat antes de assumir.

## Checkpoint integrado — lote 14
Chave defcon1:camera:zoom-in-contextual; dono May; detalhes em [Câmera](FASE01-CAMERA-CONTEXTUAL-20261209.md). 394/394 testes, smoke e Chromium em três resoluções; lotes 11, 13, 14 implementados no candidato e lote 15 integrado. Lotes 10, 12 e 09 permanecem abertos. Sem deploy próprio ou aceite independente.

## Checkpoint integrado — lote 10
Avarias estruturais persistentes nas quatro naves, detalhes em [Avarias](FASE01-AVARIAS-20261209.md). 395/395 testes, smoke, Chromium em duas resoluções; lotes 10, 11, 13 e 14 implementados em candidato e lote 15 integrado de main. Lotes 12 e 09 permanecem abertos; nenhuma publicação própria, sem aceite independente.

## Checkpoint integrado — lote 12
[Acionamento do voo](FASE01-VOO-MANUAL-20261209.md). 399/399, smoke e Chromium 3 resoluções; 5 resoluções do controle de alas retestadas. Lotes 10–15 implementados no candidato integrado. Portão 09 permanece em validação, sem promoção de main.

## Checkpoint — QA integrada
[Relatório e evidências](FASE01-QA-INTEGRADA-20261209.md). Todos os lotes de implementação 01–08 e 10–15 reunidos em candidato; 401/401 testes e quatro rotas controladas, smoke aprovado. Testes de cadência exibiram picos móveis; comparação pareada não isolou causa de código. Portão 09 continua aberto por desempenho/aceite, sem promover main.

## Checkpoint final de engenharia
Todos os lotes de implementação 01–08 e 10–15 integrados. [Relatório QA](FASE01-QA-INTEGRADA-20261209.md) contém os resultados da revisão 30943f7, 4.800 quadros de estresse, 8 transições observadas no renderer e build isolado 406/406. A fila técnica não abre lotes extras por suposição; homologação 09 aguarda evidência que resolva os impedimentos específicos. Sem publicação, sem APK, sem aceite fictício.


## Retomada do centro de comando — cadência e resolução inicial
Base integrada ad17600, base pública 578bd8e; todos os lotes 01–08 e 10–15 preservados. May Game Engineering + Academia: Renderização, Arquitetura, QA e Publicador. Arquivos de origem consultados; sem alegar revisão independente.
- Defeito reproduzido: Renderer inicializava deviceDpr=1 e dimensões lógicas 430×820, fazendo resize inicial retornar false quando viewport/DPR coincidiam. O canvas HTML continuava 300×150. Corrigido estado inicial ainda não dimensionado. Teste com construtor real falhou antes/passou depois; Chromium app real 430×820 DPR1: 300×150 -> 430×820, DPR2: 860×1640 preservado, desktop 1280×720 preservado. 407/407 e smoke.
- Comparação de cadência antiga 430×820 DPR1 pode ter usado backing store incorreto até ajuste adaptativo; não usar como prova de desempenho equivalente. Nova medição correta 1200 quadros por viewport, fixture controlada: mobile p95/p99 16,8/33,4 ms, max66,6; desktop 33,4/33,4, max83,3; 0 >100 ms em ambos. CPU sim+draw submetidos separadamente, qualidade final .65. Zero erros.
- Isolamento diagnóstico desktop (180 amostras por bloco): céu mantido apenas no experimento, p95 16,8/16,7 em dois blocos versus 33,4/66,7 com desenho completo; idle p95/p99 16,7/16,8. Variação temporal e cena não perfeitamente pareada impedem atribuição exclusiva. Cache experimental de planos distantes com quantização de meio pixel físico rejeitado: p95 de submissão móvel .2 -> 5,7/7 ms; desktop base 1,3/.2 -> 9,3/6,4 ms; cadência desktop variável e nenhuma melhora comprovada móvel. Não incorporado; logs preservados. Cinco planos, arte, efeitos e mecânicas intactos.
- Novo teste do loop real app: 900 quadros por viewport após 120 aquecimento, toque no botão de voo móvel, seta ↑ e curva sustentada desktop, nove inimigos e proteção/efeitos controlados; HUD, áudio, física e renderer reais. Mobile p95/p99 16,8/33,4 ms, max50,1; desktop 50/116,7 ms, max633,3, 11 intervalos >100 ms. Zero pageerror, áudio running, pausa/retomada e dimensões corretas. Capturas inspecionadas; sem homologação física, subjetiva ou de campanha humana. Não foi medida causalidade única dos stalls.
- Evidências e reprodutores scripts/qa-initial-canvas.cjs, scripts/qa-frame-attribution.cjs, scripts/qa-fase01-app-stress.cjs em docs/evidence/fase01-cadencia-final-20261209. Lote 09 não aceito; candidato preservado, sem publicar o conjunto bloqueado nem gerar APK. Próxima investigação: trace de apresentação/compositor e teste em hardware alvo; não reduzir arte por conjectura.

## Publicação de teste autorizada e continuidade do lote 09
Em 09/12/2026, Daniel autorizou a entrega da versão integrada apesar da ressalva de cadência. Revisão pública web e APK f8b9de37aa7df15ad82a0075504496bd4e8a5069 confirmada por HTTPS. Lotes 01–08 e 10–15 publicados; 09 permanece aberto, sem alegar homologação integral. [HUD móvel](FASE01-HUD-MOBILE-20261209.md): 4 resoluções, 60 pontos livres e giros reais -1/+1/0, 407 testes e smoke. Desktop com atalhos. APK 0.3 (versionCode 3), 5744577 bytes, SHA256 228da3833015d41937900f99ab876564eafa550245a3f32bf3a998042b9054c9. Build Android local (WebView/Activity), assinatura de homologação anterior, targetSdk36, AAB da mesma revisão validado. Sem homologação física nem Play Store. Procedimento de build SDK36 versionado e reproduzido em 4778b3e; não altera o jogo. Retomada lote 09: análise de trace de compositor em checkout isolado, sem alterar efeitos ou mecânicas.

## Lote 09 — otimização de desenhos fora do campo visível
Daniel confirmou que ele próprio testa estabilidade no equipamento alvo. Manter QA técnico e não confundir essa autorização com evidência de estabilidade. Trace Chromium com os bytes de f8b9de3, 360 quadros por resolução (trace instrumentado, não benchmark comparável): desktop software compositor DoUpdateLayers 8887 ms acumulados em 479 eventos, mobile 8558 ms em 480; FireAnimationFrame 1436/3580 ms, respectivamente. Eventos aninhados não são somáveis; VPS compartilhada e overhead do trace impedem atribuição exclusiva. Brutos preservados na VPS em evidence/trace; resumos em docs/evidence/fase01-culling-20261209.
Correções: descartar desenho do corpo de escolta totalmente fora do viewport, preservar seus feixes que cruzam a tela, descartar feixes minerais totalmente fora. Limites conservadores no espaço da tela com zoom e deslocamento de impacto. Nenhuma mudança de física, dano, arte, partículas ou parallax. Três regressões falharam antes/passaram depois; Chromium comparou pixels de 18 cenas (2 resoluções, 3 zooms, 3 deslocamentos): zero canais diferentes, 126 para 62 chamadas de desenho de escolta no fixture. Não extrapolar redução para FPS global. 410/410 testes e smoke aprovados. Revisão de build Android reproduzível 4778b3e integrada sem mudança de versão do APK. O pacote público 0.3 continua no SHA f8b9de3; não reempacotar sem necessidade. Lote 09 permanece em homologação de estabilidade pelo proprietário.

## Lote 09 — áudio, pausa e preparação do disparo
Base pública 64a30e3; branch anterior 74710cd já integrada, não duplicada. GAME_Audio e GAME_QA, Academia: preservar forma de onda, mix e composição; apenas ciclo de vida e preparação. Ao pausar, silenciar ou perder o contexto running, encerrar notas de trilha previamente agendadas com fade existente de 55 ms, preservando efeitos e posição musical. Preparar o buffer procedural na inicialização por gesto com som habilitado, uma vez por contexto; manter fallback no primeiro disparo. Dois testes falharam no baseline e passaram no candidato. Chromium real: três pausas/retomadas por viewport 430×820 e 1280×720; baseline tinha notas antigas em três retomadas (3, 3 e 2 referências), candidato zero nas seis. Preparação no init confirmada nos dois viewports, contexto running, zero pageerror. 412 testes e smoke passaram. Sem mudança de timbre ou alegação de escuta perceptual. A estabilidade no equipamento alvo permanece para validação de Daniel.

## Lote 09 — continuidade com Dev DEFCON1: composição e descargas
Base web pública 64a30e3. Reconciliadas as decisões do chat coordenador: preservar mecânicas/arte, medir antes de remover efeitos, proprietário realiza teste no equipamento alvo, QA não autoaprova. Direção, Renderização e QA aplicados pela mesma May; nenhuma alteração no checkout do outro chat.
- Três hipóteses experimentais rejeitadas: canvas único software (p95 de desenho 13,4–15,2 ms versus 3,7); cinco tiles imutáveis (12 comparações sem diferença de pixels, mas cadência p95 33,4 em ambos); CSS de isolamento/transformação (sem melhora consistente). Nenhum desses experimentos entrou no candidato. Evidência cadence.json.
- Correção incorporada: descargas em cadeia totalmente fora do campo visível não rasterizam sombras ou traçados; preservadas duas pernas do zigzag, margem conservadora para halo e impacto, transformação de câmera e todas as descargas da simulação. 36 cenas comparativas executaram o loop original real versus o novo; 2304 -> 244 chamadas de stroke, zero canais de pixel diferentes. Cenário sintético saturado (64 links, limite real); não é estimativa de ganho global de FPS. Teste dirigido 4/4; suíte 411/411 e smoke completos.
- Loop real app 600 quadros por viewport (120 aquecimento), sem trace, candidato primeiro, áudio/HUD/pausa reais; fixture de sobrevivência controlado, aleatoriedade do app não fixada. Mobile base/candidato p95 16,8/16,8, p99 33,4/33,4 ms, >50 ms 1/0; desktop p95 33,4/33,4, p99 33,5/50, >50 ms 3/4. Zero >100 ms em todos, zero pageerror, pausa/retomada aprovadas. Desktop draw p95 4,7->3,2 ms, móvel 2,8->3; qualidade final móvel .75/.65 e desktop .65/.65. Não atribuir causalmente diferença de cadência ou submissão a esta correção, nem declarar fluidez certificada. Trace anterior indica compositor software dominante; não há GPU física disponível na VPS.
- Único dispositivo conectado: srv2085016. Revisão física e aceite proprietário/independente ainda ausentes; bloco 09 permanece aberto. Evidências em docs/evidence/fase01-09-chain-compositor-20261209. Sem autoaprovação, publicação ou novo APK.

## Fechamento técnico integrado — fase 01
Base pública 66f0bd9; contribuição 8bc1c8c do outro chat integrada sem refazer o trabalho. Conflitos limitados ao histórico e identificador de cache; ambos históricos preservados, cache recalculado a partir do runtime. Repetidos testes de 36 cenas das descargas (2304 -> 244 traçados, zero canais diferentes), lançamento offline real com 74 recursos em cache no mobile 430×820 e desktop 1280×720, controles próprios de cada plataforma. 413/413 testes e smoke passaram. Seis campanhas controladas na suíte; não equivalem a partidas humanas. Android 0.4/versionCode 4 preparado para sincronização com web; pacote e assinatura de homologação preservados. Os 15 lotes têm implementação e verificação técnica disponível; a homologação visual, sensação de jogo e estabilidade física ainda dependem de Daniel. Não declarar aceite dos 12 critérios subjetivos, aprovação independente, Play Store ou engine nativa reescrita. Não abrir novos lotes por conjectura nem duplicar a fila. Evidências em docs/evidence/fase01-fechamento-tecnico-20261209.
