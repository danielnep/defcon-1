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

### Campanha — interceptação e encontro com Vórtex

Os atacantes acompanham parte da velocidade do piloto ao interceptar. As naves comuns interrompem o disparo fora da área visível e voltam a sinalizar a mira antes de atirar. O HUD usa a contagem de abates como objetivo do setor. As dicas curtas ficam no canto inferior. A cada cinco abates comuns no setor, o piloto tem sete segundos para cruzar o sinal verde. A travessia chama Vórtex por dezoito segundos ou restaura a integridade da escolta já desbloqueada. O encontro é opcional e local à partida.
