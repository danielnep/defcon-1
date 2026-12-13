# DEFCON-1 3D · Relatório do lote 017 · 13/12/2026

**Entrega:** [prévia web revisada](https://defcon-3d.hzsys.tech/reconstrucao-3d/jogo.html). **Revisão jogável:** `261066df778411065f073c0c7a46498f4e8f0576`. **Antes:** `5d50e0f2c6cdd249f44a8314a51253401fd92470`. O [original](https://defcon-1.hzsys.tech/?reforma=1) continua online e não foi substituído. Horários de Brasília, aproximados.

## Quem entrou, quando e para quê

| Quando | Papel incorporado | Trabalho e entrega |
|---|---|---|
| 10h31 | **Maestro** | Fixou a revisão, consultou a memória, separou o problema de controle da arte e designou as passagens de UI/UX, Construção/Renderização, Jogabilidade e QA. O escopo foi a prévia web, sem trocar o jogo original ou a física de combate. |
| 10h31–10h35 | **UI/UX** | Adicionou Controles no menu, no briefing e na pausa. Implementou joystick analógico e teclas ◀/▶ com preferência persistente. Redesenhou Menu e Hangar com ícones, comandos, nave em cena e dados aparentes sem card/sanfona. |
| 10h33–10h39 | **Construção 3D e Renderização** | Fez prancha de planta/perfil e modelou volumes de fuselagem, cabine e asas; reequilibrou luz e contraste, manteve a câmera superior e a inclinação do piloto na curva. Terra é esfera iluminada com terminador, nuvens e atmosfera; a textura base é [Blue Marble / NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). Otimizou a textura de nuvens para evitar cálculo repetido em cada pixel. |
| 10h39 | **Íris, Pesquisa e Direção** | Comparou [Sky Force](https://play.google.com/store/apps/details?id=pl.idreams.skyforcehd) e [Sky Force Reloaded](https://play.google.com/store/apps/details?id=pl.idreams.SkyForceReloaded2016) na Play Store e [Sektori](https://store.steampowered.com/app/2105620/) como referência adicional de PC. Separou volume, silhueta, cor de ameaça e brilho do cenário como critérios de revisão. Neste lote entrou durante a revisão; a regra para os próximos é entrar antes da implementação. |
| 10h40–10h41; depois das 10h43 | **Designer / Jogabilidade e Ares / sensação de jogo** | Reprovou a suposição de que vencer a campanha bastava. Verificou giro, soltura, impulso, direção da ameaça e primeira interceptação nos dois modos, com toques pela interface. Depois conferiu as ondas e a leitura com mais efeitos ativos no link publicado. |
| 10h35–10h43 | **QA** | Comparou a versão anterior e a corrigida em navegador gráfico, paisagem e retrato, com registros separados da edição. Reprovou o seletor sem rótulo preciso e dois erros de recurso do navegador; verificou rótulos, ícone do site, quadros, menu/pausa, persistência, hangar sem cruzar detalhes, progressão e controles em movimento. |
| 10h42–10h43 | **Publicação** | Versionou no GitHub, atualizou apenas a prévia, manteve possibilidade de retorno e repetiu troca, pilotagem e primeira interceptação no endereço entregue. |

São papéis assumidos pela mesma May, um de cada vez, no fluxo compartilhado. Não foram agentes autônomos com aprovadores humanos independentes. O executor rodou ferramentas e os registros; decisões e vereditos vieram das passagens de trabalho.

## Antes e depois, no navegador gráfico

| Cenário | Antes | Depois |
|---|---|---|
| Menu / escolha | [Menu sem seletor](evidencia/revisao-017/antes-menu.jpg) | [Menu com Controles](evidencia/revisao-017/depois-menu.jpg) e [seletor com os dois esquemas](evidencia/revisao-017/depois-opcoes.jpg) |
| Hangar | [Hangar anterior](evidencia/revisao-017/antes-hangar.jpg) | [Órbita](evidencia/revisao-017/depois-hangar.jpg), [costado](evidencia/revisao-017/depois-hangar-costado.jpg), [paisagem compacta](evidencia/revisao-017/depois-hangar-compacto.jpg) e [retrato](evidencia/revisao-017/depois-hangar-retrato.jpg) |
| Primeira leitura do voo | [Antes aos 0,8 s, 800×360](evidencia/revisao-017/antes-voo.jpg) | [Joystick, mesma janela](evidencia/revisao-017/depois-voo-joystick-mesmo-instante.jpg) e [teclas laterais](evidencia/revisao-017/depois-voo-lateral-mesmo-instante.jpg) |

O [registro de controles](evidencia/revisao-017/visual.log) verificou menu e pausa, esquerda/direita, giro e impulso do joystick, preferência após recarga, resposta do mapa e dois pontos de vista no hangar. O [registro de interceptação](evidencia/revisao-017/leitura.log) mostrou um abate pilotado e 3/3 proteções da Terra com cada esquema. A [abertura dos modos](evidencia/revisao-017/headed-briefing.log) e o [fluxo de recompensa e pintura](evidencia/revisao-017/headed-perfil.log) também passaram em janela gráfica. Os 27 testes unitários são complementares. [Perfil de software na VPS](evidencia/revisao-017/headed-performance.log): 75 quadros, p95 de 50 ms no cenário inicial. Isso não mede FPS ou latência de um aparelho físico.

## Devolutiva e prevenção

- UI/UX recebeu a ausência do seletor e a rejeição aos cards; regra: inventariar funções antes de redesenhar e provar menu, pausa, persistência e dois toques.
- Renderização recebeu a aparência plana em jogo; regra: comparar a mesma cena em movimento e provar profundidade por silhueta, luz, planos e volume, não pela contagem de triângulos.
- Designer/Jogabilidade recebeu a aprovação prematura por vitória roteirizada; regra: reprovar se o jogador não souber onde está, de onde vem a ameaça ou como reagir.
- QA recebeu a obrigação de anexar a prova comparável e não liberar etapa só porque o código passou. Íris entra sempre pela coordenação do Maestro, antes de implementar. Os roteiros distintos de reprodução e prevenção estão na [devolutiva dos agentes](agentes/QA-GRAFICO-E-DEVOLUTIVA.md). As três lições foram gravadas e verificadas na memória do projeto e dos respectivos papéis.

## Limites da entrega

Ajuste jogável da prévia, não paridade completa nem lançamento definitivo. A tela do original ainda mostra, por exemplo, cristais de plasma no Hangar; houve também uma comparação parcial do controle de distribuição ataque/defesa. A reconstrução não foi declarada equivalente, e o original não foi trocado. Não houve teste físico ou sessão com jogadores independentes. Opinião sobre diversão e vontade de repetir não é medida de retenção. A leitura visual e a reação aos comandos foram verificadas; aprovação criativa continua com Daniel.


## Reteste de Ares no link público, 10h43–10h48

1. [Primeira passagem com dois toques](evidencia/revisao-017/ares-derrota-toque.log): chegou à sexta onda com 21 abates, mas perdeu o casco. A estratégia de atirar e segurar o freio continuamente foi insuficiente. Não marco a campanha completa por toque como aprovada nesta revisão.
2. [Segunda passagem com teclado e deslocamento](evidencia/revisao-017/ares-vitoria-teclado.log): seis ondas e Nêmesis, 24 abates, 3/3 proteções, 18 de casco, [tela de vitória](evidencia/revisao-017/ares-vitoria.jpg). Em janela gráfica, sem escrever no estado do jogo. Não alterei o balanceamento entre as tentativas.
3. Prova exata servida: [Controles](evidencia/revisao-017/publico-controles.log) e [primeira interceptação nos dois esquemas](evidencia/revisao-017/publico-interceptacao.log). Em combate vejo melhor a nave pela marca turquesa e consigo identificar o início da ruptura. A sexta onda ainda pune ficar parado. Vencer em teclado não comprova vitória em toque, e nenhum dos testes comprova apelo ou retenção com público.
