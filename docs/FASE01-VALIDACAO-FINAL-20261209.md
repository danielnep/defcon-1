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
| 09 | Polimento e QA integral | Em validação: desempenho móvel e playtest humano pendentes |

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
