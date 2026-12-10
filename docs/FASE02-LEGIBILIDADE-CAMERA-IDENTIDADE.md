# DEFCON1 | Fase 02 — ficha de orientação, identidade visual e HUD mobile

Data: 10/12/2026. Base examinada: revisão 13c0cb5, web/APK 0.5.
Solicitação do proprietário: o zoom deve mudar conforme contexto, mas a nave principal precisa ficar no centro da navegação; o piloto precisa ser identificado imediatamente entre aliados menores, hostis e efeitos; jogo limpo, informações compactas, controles visuais padronizados e corretamente posicionados.

Esta é uma ficha de implementação/aceite, não uma confirmação de conclusão dos lotes novos. Preservar identidade aprovada do DEFCON1 e não copiar a arte de terceiros.

## Diagnóstico técnico anterior às mudanças

- Em dist/render.mjs, a câmera escolhe enquadramento de mensageiro e nave inimiga usando courierCameraTarget, pursuitCameraTarget, fleetCameraTarget e contextualFlightCamera. Essas funções deslocam camera.x/y em relação ao jogador. O zoom é contextual, mas o piloto sai da âncora do centro.
- Renderer.pos usa o eixo x em 50% e eixo y em 56% da tela. O novo contrato é centro visual em 50%/50% após estabilização, qualquer que seja o zoom. Tremor curtíssimo de impacto continua permitido.
- drawDefenseWings renderiza os caças aliados terrestres com a geometria da própria nave do jogador: this.ship(..., 'player'). Isso explica confusão de silhuetas que não se resolve apenas alterando cores.
- HUD v0.5 é funcional, mas caixa longa de orientações, objetivo, radar, evolução, prêmio e comandos competem por atenção, principalmente em paisagem; reduzir e priorizar, não multiplicar painéis.

## Jogos usados como referências, sem reprodução de assets

- Nova Drift: nave principal legível, propulsão associada ao emissor correto e evolução do armamento; avaliar figura/fundo e mensagens em combate intenso. https://store.steampowered.com/app/858210/Nova_Drift/
- Geometry Wars 3: formas e comportamentos diferentes para elementos hostis; reconhecer ameaças pelos contornos, não somente pela cor. https://www.shacknews.com/article/87263/geometry-wars-3-dimensions-review-do-call-it-a-comeback
- Apple Designing for Games: legibilidade e interface adaptada a safe areas. https://developer.apple.com/design/human-interface-guidelines/designing-for-games/
- IGDA Game Accessibility SIG: redundância entre forma, cor e feedback, inclusive para daltonismo. https://igda-gasig.org/get-involved/sig-initiatives/resources-for-game-developers/sig-guidelines/on-visual-disabilities/
- Xbox Accessibility Guideline 102: contraste de informação importante com o fundo. https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102

## Etapas e critérios de aprovação

### F02-13 | P0 | Câmera centrada e zoom contextual
Separar cálculo de zoom dos eixos camera.x/y. Ancorar a câmera na posição real do jogador e corrigir a referência de desenho para centro de viewport; manter zoom in/out suave conforme aproximação, batalha, impulso e nave-mãe. Proibir que mensageiro, inimigos ou aliados desloquem a nave principal; mostrar alvo distante por radar, seta de borda e distância. Testar cena, com 0,55x, 0,83x, 1x e 1,25x, em campanha e voo.
**Aceite:** depois da transição, projeção do piloto em x 50% e y 50%, tolerância máxima de 3% nas cinco resoluções. Sem salto ao trocar alvo, pausa, retomada ou redução de movimento. Tremor de impacto é exceção transitória, não reposicionamento permanente. **Estado: implementado e testado; homologação integrada pendente.**

### F02-14 | P0 | Protagonista reconhecível em menos de um olhar
Conservar modelo principal aprovado. Dar assinatura de silhueta frontal, asas e luzes/propulsão próprias; contorno sóbrio que não simule aro permanente de escudo. Garantir legibilidade mínima do piloto no zoom out sem alterar caixa de colisão. Manter o rastro no propulsor e feedback de dano.
**Aceite:** personagem identificável em uma cena com 4 naves terrestres, escorts mínimos e 12 hostis, inclusive em captura pequena e escala de cinza; sem precisar ler nomes. **Estado: implementado e testado; aceite visual independente pendente.**

### F02-15 | P0 | Diferenciar aliados, assistentes e hostis
Corrigir drawDefenseWings para não empregar a geometria player, criando silhueta aliada própria e um sinal discreto da função defesa/ataque. Escorts pequenos devem ter formas e trajetórias visualmente distintas; hostis devem se diferenciar por forma, perfil de tiro e cor, não cor isolada. Garantir que naves grandes se destaquem das menores sem tapar o piloto.
**Aceite:** inspeção lado a lado, zoom 0,55x/1,25x e captura monocromática; nenhum aliado terrestre visualmente idêntico ao protagonista; IA, escala e física preservadas. **Estado: implementado e testado; aceite visual independente pendente.**

### F02-16 | P0 | HUD mobile compacto e padrão de botões
Padronizar posição, formatos e estados de botões (pronto, recarga, ativo, indisponível, pressionado). Topo: casco/escudo e onda atual; radar compacto no canto; abaixo objetivo e XP resumidos; frota com controle vertical; ações de pulso, impulso e poderes acima da área de toque; bônus e integridade de boss aparecem contextualmente. A área inferior/lateral deve continuar livre para rotação/gestos e não hospedar blocos textuais grandes.
**Aceite:** 360x640, 430x820, 640x360, 844x390, 1280x720 sem cortes, sobreposição ou botão perdido; alvos interativos 44px ou mais, preferir 48px e safe areas. Contadores leem estado real. Desktop preserva teclas. **Estado: implementado e revalidado em cinco resoluções; aceite físico pendente.**

### F02-17 | P1 | Hierarquia dos efeitos e orientação em batalha
Distinguir rochas decorativas das colidíveis. Priorizar corpo e rastro do piloto durante explosões e partículas sem eliminar efeitos já aprovados. Substituir avisos repetitivos por indicadores curtos na periferia do campo e setas de objetivo. Radar e marcadores informam mensageiro e nave-mãe fora de tela sem puxar a câmera.
**Aceite:** piloto e direção reconhecíveis no meio de ondas densas; alvos distantes identificáveis; avisos não cobrem centro nem controles. **Estado: implementado e testado; homologação integrada pendente.**

### F02-18 | P0 | QA real e comparação visual
Matriz de cinco viewports, cenas de voo calmo, batalha de 12+ inimigos, cruzamento entre 4 aliados, perseguição do mensageiro e capital final. Capturas e coordenadas do jogador, vídeo/trace quando útil, medidas de sobreposição/área de toque, contraste, zoom e FPS. Regressões de joystick/lados, freio, ataque, pausa, campanha, XP, bônus e radar; testar modo de movimento reduzido. Manter provas antes/depois e SHA.
**Aceite:** testes objetivos aprovados; experiência e estabilidade em aparelho físico dependem de avaliação de Daniel, não de simulação. **Estado: QA objetivo de campanha e movimento reduzido concluído; inspeção visual independente e estabilidade em aparelho físico pendentes.**

### F02-19 | P1 | Publicação web e Android sincronizados
Depois do QA, sincronizar main, versão web e APK/AAB offline; incrementar versionCode e assinatura de homologação existente, executar release-check Android SDK36, verificar hash do APK público e ter rollback. Não alegar Play Store ou instalação física inexistentes.
**Aceite:** revisão SHA exata publicada, web/APK com mesma origem, testes e inspeção de download. **Estado: pré-validação web/offline aprovada; publicação bloqueada até homologação e autorização vigente.**

### F02-20 | Reformulação dos sprites das naves (nova tarefa, depois das anteriores)
Diretriz do proprietário em 10/12/2026: naves excessivamente pontudas e grandes; reformular sprites em etapa separada, sem antecipar esta tarefa. Prioridade visual: protagonista Vanguarda de origem terrestre, compacto, comprimento e largura aproximadamente iguais (envelope próximo de um quadrado), frente curta, sem asas ou aletas aeronáuticas. Revisar as outras naves por família para reduzir pontas e tamanho excessivo, preservando distinção de funções e origem. Manter dois propulsores e revisar ancoragem de rastros, disparos, danos, pivô e coerência do envelope de colisão. A dimensão exata e o desenho final ainda não foram aprovados; comparar em escala de jogo e obter aceite visual. Não modificar os sprites no lote F02-18/19. **Estado: enfileirado após F02-19.**

## Ordem de execução
13 (câmera) -> 14 (protagonista) -> 15 (aliados) -> 17 (efeitos/indicação). O 16 (HUD) pode ser prototipado em paralelo, mas sua aceitação depende do enquadramento final. Depois 18 (QA) -> 19 (publicação) -> 20 (reformulação dos sprites). Não reabrir Fase 01 nem marcar arte como aceita sem evidências. Consultar branches e tarefas de outros chats antes de cada merge.

## Diretriz preventiva verificável
Em nova funcionalidade de câmera, nunca aceitar apenas teste de zoom: exigir a posição projetada do piloto perto de 50%/50% nas cenas de piloto, mensageiro, boss e combate. Em naves auxiliares, verificar que a forma player não seja reutilizada por aliados. Em HUD, medir a área de tela e provar controle por toque nas posições reais. Registrar erro, causa, correção e teste.

## Primeiro checkpoint de implementação | 10/12/2026
O protótipo isolado do F02-16 foi verificado: novo topo com casco/escudo e fase, objetivo/XP compacto, radar/ala agrupados, botões acima da região de pilotagem; CSS separado mobile-hud.css sem afetar desktop. Corrigido overlap do slider da frota com o botão de ataque. Evidências antes/depois 430x820 e 844x390 em docs/evidence/f02-hud-mobile-20261210.

Portões executados: 427/427 testes, smoke integral, giro real por toques nos lados (360x640,430x820,640x360,844x390), ações de poder, cinco geometrias HUD (inclusive 1280x720), caso crítico bônus + vida da nave-mãe sem colisões de interface. O mundo, a nave, a câmera e a lógica de combate não foram alterados neste checkpoint. Implementações F02-13, F02-14, F02-15 e F02-17 permanecem pendentes. F02-18 e F02-19 dependem delas. A branch não foi promovida a main nem convertida em APK; não há aceite de conforto visual no aparelho físico.

## Checkpoint F02-13 | 10/12/2026
Base: 46bccd6040b5577229efa22c0949e9ea93f0c355 (HUD mobile candidato preservado). Branch isolada may/fase02-camera-central-20261210. Renderização: projeção, inversa e culling alinhados ao centro 50%/50%; alvos contextuais calculam zoom, não deslocamento; piloto ancora camera.x/y a cada quadro inclusive pausa; zoom mantém suavização exponencial. Testes antigos que exigiam deslocar o piloto foram substituídos pelo novo contrato, sem retirar a cobertura de zoom e seleção de alvos. Teste novo reproduziu dois defeitos antes da implementação; 19 testes específicos passaram depois, suíte 429/429 e app smoke passaram. Chromium em 360x640, 430x820, 640x360, 844x390 e 1280x720: 1138 amostras de projeção durante voo/combate/transição, desvio máximo zero, zero erros JS; capturas e logs em docs/evidence/f02-camera-central-20261210. Câmera de mensageiro/capital e boost cobertas por testes unitários; QA de campanha real nesses alvos, pausa/retomada/reduced motion em navegador e revisão de legibilidade dos marcadores de borda/distância continuam no F02-17/18. Não há aceite visual independente, teste físico ou publicação de produção. Próximo item: F02-14, preservando a nave aprovada. Referências aplicadas: GAME_Renderizacao / academia GAME_Renderizacao e laboratório 02-gamefeel-camera (projeção, posição desacoplada do zoom e teste por resolução), contexto/regressão e agente-editor.

## Checkpoint F02-14 e F02-15 | 10/12/2026
Base eeb741decc75193e6c6cbf399c73e43f8efbe399. A nave do piloto recebe contraste de contorno diretamente na geometria já aprovada, com espessura em pixels estável no zoom, sem aro externo e sem modificar colisão, propulsores ou movimento. Quatro caças da Terra usam geometria própria de naceles duplas e bocais correspondentes (antes chamavam o mesmo sprite player e o emissor visual era hostil). Prisma e Égide receberam silhuetas distintas; Vórtex e hostis mantêm as respectivas formas e funções, nenhuma mudança de IA/física. Os dois novos testes falharam no baseline; 14/14 testes direcionados e 431/431 da suíte passaram, assim como app smoke. Chromium: fixture controlada de quatro caças, três assistentes e doze hostis, cinco viewports, zoom 0,55/1,25, cor e cinza, 900 amostras de duração CPU de draw por revisão, sem erros JS. Comparação visual central em 430x820 monocromática mostra o piloto com contorno mais claro e os caças não são cópias dele. Evidências, logs e métricas em docs/evidence/f02-craft-readability-20261210. p95 candidato 11,4 a 18,2 ms contra 12,4 a 15,5 ms no baseline; p99 tem picos altos em ambas as revisões; não confundir CPU draw com FPS/GPU. O aumento em 844x390 e os picos serão reavaliados no F02-18; não há aceite estético independente nem teste físico. Implementação e testes objetivos OK, homologação visual final pendente. GAME_IntegradorVisual, GAME_Renderizacao e GAME_QA aplicados diretamente pela May; contraste/silhueta, pivôs, comparação pareada e regressões. Próximo: F02-16/17, em seguida F02-18.

## Checkpoint F02-16 | 10/12/2026
Base 04add61. Revalidação integrada revelou dois defeitos novos: minimap-expand tinha 42px de altura e power-next cobria parte da região de 32x32px central em 640x360. Corrigidos na folha mobile-hud.css; sem alterar comandos, desktop ou zonas de pilotagem. O teste de toque agora exige todos os alvos interativos >=44px, centro livre, nenhuma sobreposição, hit test e zona inferior livre; quatro viewports mobile passaram, incluindo giro bilateral e disparo de poderes. O teste de HUD de batalha, com bônus + barra de capital simultâneos, passou em cinco resoluções sem sobreposição do readout ou console JS. Evidência em docs/evidence/f02-hud-final-20261210. GAME_UI_UX aplicou teste de alvo e ergonomia; GAME_QA verificou geometria e interação CDP. Ainda falta aceite de conforto em aparelho físico e revisão de estados em batalha real no F02-18.

## Checkpoint F02-17 | 10/12/2026
Base 4471330. Objetivos fora do quadro agora são projetados para um perímetro em coordenadas de tela, conservando a direção a partir do piloto e distância em unidades do mundo; nenhuma alteração de câmera. Mensageiro, capital hostil e nave-mãe recebem marcadores; radar existente permanece. Dois alvos no mesmo rumo são separados, inclusive o texto (o primeiro teste visual revelou sobreposição, corrigida e reproduzida em regressão). Asteroides colidíveis recebem arcos descontínuos de contraste; decorativos mantêm paralaxe escurecida. O contorno do piloto é recuperado quando partículas ou anéis próximos o encobrem, sem reduzir efeitos. Testes negativos e depois positivos; suíte final 433/433 e smoke aprovados. Chromium 5/5 viewports, 4 caças, 3 assistentes, 13 inimigos incluindo mensageiro remoto, capital a 5000u, explosão, zoom 0,55/1,25, labels confirmados e zero erros JS. Capturas comparadas e logs em docs/evidence/f02-objective-edge-20261210. Picos de tempo de draw continuam observáveis; fixture controlada não equivale a FPS em aparelho físico. F02-18 ainda precisa consolidar pausa, teclado, desempenho comparativo e homologação visual independente.

## Checkpoint F02-18 | 10/12/2026

- Runtime candidato: `05db8504455f1eff3fa243e1def37037874da6d6`; baseline: HUD `46bccd6`.
- Suíte do candidato: 433/433; smoke aprovado. Cenários de câmera, identidade visual, combate e indicadores remotos registrados nos checkpoints anteriores.
- Teclado/toque: três resoluções no navegador (1280x720, 430x820, 844x390); pulso, dash e poder aprovados.
- Pausa/retomada: desktop e mobile aprovados após corrigir exclusivamente o roteiro de QA para iniciar o voo pela entrada real de teclado/toque. Durante pausa, zero redesenhos do jogo; redimensionamento com um redesenho; retomada e persistência da imagem verificadas. A execução inicial que expirou foi preservada.
- Benchmark pareado, 300 amostras por revisão/resolução após aquecimento, mesmo navegador e cenário: mobile p95 draw 13,6 → 13,2 ms e p99 28,6 → 18,9 ms; desktop p95 11,2 → 11,0 ms e p99 16,9 → 14,0 ms. Mediana aumentou ligeiramente (mobile 1,2 → 1,4; desktop 1,1 → 1,3 ms). São tempos de submissão de desenho CPU, não FPS de aparelho físico. Picos de duração de frame foram observados em outros cenários e não se declara ausência de travamentos.
- Evidências: `docs/evidence/f02-qa-integrado-20261210/`. Este checkpoint modifica documentação, evidências e roteiro de teste, não o runtime.
- Pendências: avaliação estética independente, aparelho físico, campanha completa e redução de movimento no navegador. F02-18 permanece em homologação; F02-19 não publicado. Nenhuma alteração na produção nem APK/AAB gerado.

## Checkpoint F02-18 | Continuação 10/12/2026
- Base 9630359; runtime 05db850 permanece intacto. May Game Engineering, GAME_QA e Academia May: travessia determinística e inspeção de renderização real.
- Testes direcionados de campanha: 16/16, incluindo seis travessias completas (3 seeds, voo manual e automático), quatro variantes de interceptação/entrega do mensageiro, continuidade e condição real de vitória.
- Chromium: três travessias controladas com renderização amostrada, resoluções 430x820, 844x390 e 1280x720; cinco setores, quatro recompensas, exatamente uma vitória por execução, 273 amostras, nenhum erro JS e desvio lógico de câmera zero. Movimento reduzido: deslocamento por impacto zero; modo normal: 11 unidades de deslocamento transitório. Todas as contagens ficaram dentro dos limites.
- Método: simulação real e transições naturais do motor, com posicionamento, invulnerabilidade e dano controlados pelo roteiro, não partidas humanas. Capturas de cada setor e impactos em docs/evidence/f02-campaign-render-20261210/. Tempos de desenho incluem amostragem esparsa e aquecimento; há picos e não são certificação de FPS.
- A revisão visual do proprietário apontou naves pontudas/grandes. Decisão expressa posterior: não interromper o lote atual; reformulação dos sprites registrada exclusivamente como F02-20, após as tarefas anteriores. Nenhum sprite alterado neste checkpoint.
- F02-18: evidências objetivas adicionais concluídas; aceite visual independente/aparelho físico ainda pendentes. F02-19: produção não alterada e APK/AAB não gerados. Não promover sem gate e autorização vigente.

## Checkpoint F02-19 | Pré-validação 10/12/2026
Runtime 05db850 sem alterações desde o último lote funcional. Testes offline/revisão web 7/7. Chromium em 430x820 e 1280x720 com service worker real e contexto desconectado: 77 arquivos em cache, recarga e início do voo com entrada real de toque/teclado, sem erros JS. Cache defcon1-runtime-fb19c4d4c89dbd3abe7e0169. Evidências em docs/evidence/f02-19-preflight-20261210/. Pré-validação não é publicação, teste APK/AAB ou verificação de produção. O gate visual e físico continua aberto. A tarefa de sprites continua enfileirada como 20, sem implementação antecipada.

## Checkpoint F02-18/19 | Indicadores e HUD integrados, 10/12/2026
- Dono: May; chave F02-18/19:objective-hud; base 79d4e591ac753089b5ebd8cdc1ea4b7881efb6c0; main 13c0cb5d85266b31cf9e871788bcb8f6ccc6c491 permaneceu ancestral sem divergência.
- GAME_UI_UX, GAME_Renderizacao, GAME_QA e Academia May: medir instrumentos reais, reservar área de texto/seta, preservar centro e direção, reproduzir e retestar. Corrigidos indicadores de alvos fora da tela sobre o HUD e entre si, mensageiros resolvidos ainda marcados e mensageiro dentro da tela ocultado por instrumento. Radar e renderer compartilham a condição de mensageiro ativo. Medição de retângulos apenas no ciclo HUD limitado a 150 ms e no resize; não por quadro. Quando não houver espaço livre, o radar continua sendo a referência.
- Comparação em Chromium com HUD real e alvos de teste a 3000/5000 unidades, oito rumos e cinco resoluções, 40 combinações e 80 marcadores por versão: 69 interseções com HUD -> 0, 40 casos de sobreposição entre marcadores -> 0; nenhum marcador perdido ou fora da tela nos cenários testados. Testes negativos e positivos para três marcadores, missão encerrada e mensageiro atrás de instrumento. Suíte 436/436 e app-smoke aprovados. Offline real no Chromium mobile/desktop: 77 arquivos em cache, cache cdbdee78a0623b79c92d99db, voo iniciado sem rede, zero erros.
- Benchmark pareado de renderização (seed 51, 300 amostras por revisão e resolução após aquecimento, mesmo cenário): mobile p95 draw 14,3 -> 14,6 ms, p99 17,3 -> 20,6 ms; desktop p95 13,5 -> 13,4 ms, p99 16,5 -> 15,8 ms. O p99 mobile piorou neste ensaio; custo da medição DOM no app e estabilidade física ainda não comprovados pelo benchmark isolado. Não declarar FPS certificado.
- Evidências: docs/evidence/f02-objective-hud-20261210/. Nenhuma alteração em sprites, mecânica, produção, APK ou AAB. F02-18: testes objetivos ampliados, homologação independente e física pendente. F02-19: pré-validação offline aprovada para o novo candidato, não publicada. F02-20 permanece por último conforme determinação do proprietário.
