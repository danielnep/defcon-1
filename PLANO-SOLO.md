# DEFCON-1 | Implementacao solo
Origem: deliberacoes de Daniel na conversa Arquitetura do DEFCON1 e no Dot em 06/12/2026. Recuperar os requisitos aprovados sem reescrever a base.

1. Fundacao jogavel: sustentar deslizamento nas curvas, projeteis herdarem parte da velocidade real, separar mira/casco/rastro e dar silhuetas de cacadores espaciais compactas e funcionalmente distintas. Preservar menu, campanha, infinito, controles e APK. Testar teclado, toque e leitura em combate.
2. Profundidade do voo: equipamentos/modificadores com vantagem e contrapartida e uma primeira anomalia; uma mecanica por teste. Voltar a avaliar tiros longos e dificuldade quando a pilotagem estiver validada.
3. Clareza e aprendizagem: som/particulas configuraveis, causa da derrota e resumo dos ultimos segundos, laboratorio de dificuldade e balanceamento, telemetria local minima com retorno voluntario, sem rastreamento externo.
4. Solo ampliado: bots locais, escaramucas selecionaveis, encontros de escolta/defesa e inimigos adaptativos, dificuldade legivel e sem alteracao opaca do resultado.
5. Fronteira posterior: matchmaking, multiplayer, nuvem/Firebase + VPS, sincronizacao, Plus e publicacao Android sao frentes separadas. Nao tratar requisitos aprovados como lancados.

A primeira etapa e um recorte de prototipo. Rever a sensacao do voo com Daniel e usar partidas curtas para validar cada etapa.

## Prototipos ja implementados nesta rodada
Inercia, tiros que herdam movimento, silhuetas, modulos Vetor e Ancora, campo gravitacional opcional, Voo Livre, Duelo solo e resumo da derrota. A campanha recebeu o fio de historia da defesa da Terra. Terra, Lua inclinada e Sol discreto ficam no cenario; no Voo Livre outros planetas podem aparecer conforme a regiao. Sao cenarios, nao colisores.

O modo Duelo e um primeiro bot offline, nao e multiplayer. Escolta jogavel, extracao, reencontro com a nave-capital, tipos adicionais de anomalias e laboratorio completo continuam no plano.

## Auditoria da versão web: pilotagem e Voo Livre
- Implementado: inércia, drift, freio com retropropulsores, projéteis que herdam velocidade, quatro cascos distintos e dois rastros de motor ancorados no casco. O bônus de tiro longo afeta pontos, não dano.
- Implementado: Voo Livre como cena de exploração sem ondas; Duelo com bot offline; Campanha e Infinito com inimigos. Os planetas são cenários por região: Terra e Lua perto da origem e sete planetas adicionais, sem colisão. O atlas local registra oito planetas por piloto. O HUD indica a direção do próximo planeta e a pausa exibe a lista.
- Implementado: fundo em camadas, asteroides de cenário separados dos colisores, Terra inclinada ao fundo, Sol discreto, anéis de Saturno decorativos, escudo direcional e Nêmesis manobrando.
- Parcial: dois módulos de voo, uma anomalia opcional, assistência/bots locais da base e resumo da derrota. Não equivalem a laboratório fechado, campanha de escolta/extração ou IA estratégica completa.
- Pendente: corredor de chegada e desbloqueio de reforços por mérito (conceito sem regra final); modos adicionais, telemetria/laboratório completos e narrativa mais longa; multiplayer, nuvem, Plus e Android fora desta entrega.

## Revisão de pilotagem, armas e reforços — 6 de dezembro de 2026

Base auditada: f9312da. Fonte: pedidos diretos de Daniel, trechos recuperados do Dot e inspeção dos módulos de voo, armas e renderização. A transcrição integral ainda está pendente.

| Lote | Estado observado | Entrega e teste de aceite |
| --- | --- | --- |
| 1. Silhueta e retropropulsão | A Vanguarda tem dois bocais e casco compacto sem asas. O freio atual converge para 40% da velocidade de cruzeiro; manter pressionado continua levando a nave para a frente. | Desenhar duas silhuetas inspiradas no contorno lateral do ícone Antigravity e mostrá-las no tamanho de jogo e no hangar. Prototipar desaceleração contínua seguida de recuo limitado ao segurar; ao soltar, recuperar cruzeiro gradualmente. Em curva, testar separadamente direção do nariz, deriva e origem dos rastros. Comparar toque curto e pressão longa no teclado e no toque. Recuo sustentado é hipótese a validar com Daniel. |
| 2. Laser e disparos | O feixe do chefe conserva a posição e o ângulo do instante de criação. As torres são desenhadas com deslocamentos fixos na tela. Vários projéteis inimigos nascem no centro do casco. | Usar a mesma posição da boca da arma para desenho, aviso, feixe e disparo. Girar a montagem com o casco e permitir giro próprio da torre. Durante a varredura, acompanhar o alvo com velocidade angular limitada. Cada tiro novo parte no ângulo atual; o projétil comum já disparado mantém sua trajetória. Em uma passagem lateral, verificar origem, rotação, colisão e possibilidade de esquiva durante carga e disparo. |
| 3. Reforços inimigos | Há formações de onda. O Nêmesis final chama um caçador a cada 11 s quando há menos de cinco inimigos vivos. Não há progressão comprovada de escolta por líder. | Prototipar líder com um aliado, depois dois, depois três nas fases seguintes. Mostrar sinal de chegada e direção dos reforços. Testar limite simultâneo, destruição do líder antes da chegada e reinício da partida. Ensaiar em campanha, preservando o treino sem inimigos e o duelo 1×1. Quantidades são parâmetros de teste. |
| 4. Revisão integrada | Atlas, planetas, céu WebGL com fallback, quatro modos, dois rastros e indicadores de ameaça já existem. | Percorrer Terra–Marte, frear durante curva com laser em varredura e enfrentar uma onda com escolta. Inspecionar partículas e tiros sobre planeta claro e fundo escuro. Repetir em desktop e toque, com WebGL e fallback. Registrar captura, erros e tempo de quadro antes/depois no mesmo equipamento. Homologação em aparelho físico separada. |

Entregar uma prévia por lote. Limitar cada rodada a duas mudanças relacionadas, guardar a versão servida antes de publicar e verificar o SHA público. Manter corredor de chegada/desbloqueio de reforços do jogador, escolta/extração e laboratório no backlog já existente. Reconciliar a lista com a conversa integral do Dot quando disponível. A referência visual é uma inspiração de silhueta, com arte original do DEFCON-1.

### Referência histórica confirmada — Defcon 1, Dexter Play

Pacote Android `com.deficon1.appn`, versão arquivada 1.0.0.3 (2020). A descrição e as notas da versão documentam velocidade regulável, impulso, campo de força e cadência própria de cada nave. A escalada traz adversários maiores depois dos primeiros abates. Conferir essas quatro características ao testar os lotes 1–3. Recuo ao segurar, velocidade angular do feixe e progressão numérica de escoltas continuam parâmetros da versão nova, sem medição equivalente na original.

Ficha e notas: https://apkpure.net/defcon-1/com.deficon1.appn
Índice histórico que lista 14 capturas: https://napkforpc.com/apk/com.deficon1.appn/
A listagem menciona trailer, mas o vídeo e as imagens ainda precisam de verificação visual.
