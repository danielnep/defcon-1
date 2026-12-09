# Lote 09 — validação integrada
Base pública 578bd8e; candidato executável a230837. Papéis GAME_QA, GAME_Renderizacao, GAME_Fisica, GAME_Publicador exercidos na sessão May, sem auditor independente fictício. Suite final 401/401, app-smoke aprovado, quatro rotas determinísticas (mensageiro entregue/interceptado com voo automático/manual) completam Contato/Interceptação até Cerco, com asserções de continuidade, avisos, matriz abatida, reconstrução e teto de ondas. Fixtures controladas; não são quatro partidas humanas ou vitória integral de todos os setores. Lotes 10–15 implementados no candidato e verificados por seus reprodutores; sem aceite subjetivo.
## Portão de desempenho: aberto
Amostras de intervalos reais requestAnimationFrame: cenário controlado de nove inimigos, partículas, fundo 2D, seed 51, aquecimento de 120 quadros. 900 quadros por resolução, base antes do candidato; repetição 600 em ordem inversa. Todos permaneceram playing, zero pageerror; não representam dispositivo físico nem sessão longa.
| Medição | Base p95 / p99 (ms) | Candidato p95 / p99 (ms) | Quadros >50 ms base/candidato |
|---|---|---|---|
| 430×820, 900 | 16,7 / 16,8 | 16,8 / 50,1 | 0 / 10 |
| 1280×720, 900 | 33,3 / 33,4 | 50 / 183,3 | 0 / 44 |
| 430×820, 600 | 16,8 / 33,3 | 66,6 / 100 | 0 / 38 |
| 1280×720, 600 | 50 / 83,4 | 50 / 66,7 | 21 / 22 |
VPS compartilhada: swap ocupado 1,7 GB, pressão de CPU e memória, picos de CPU próxima da saturação. Contenção observada, causalidade dos stalls não confirmada.
Teste pareado novo scripts/qa-paired-frame-cost.cjs: alternância por quadro dentro do mesmo Chromium, 300 amostras por versão/resolução, qualidade fixa, nave avariada, mesma seed. p95 de submissão JS sim+render móvel 12,4→12,7 ms, desktop 12,3→11,7 ms; readback de 1 pixel p95 móvel 10,3→9,6 ms e desktop 14,3→14,1 ms (readback esporádico, não somar percentis nem converter em FPS). Custo pareado semelhante, sem causa de código isolada para os picos de apresentação. Não excluir efeitos, reduzir qualidade ou declarar regressão resolvida por esse resultado.
Dados em docs/evidence/fase01-integrated-20261209; logs e capturas na VPS /tmp/defcon-integrated-perf-* e /tmp/defcon-paired-frame-cost.log. Próximo portão: medir em ambiente menos disputado e aparelho físico, playtest prolongado/aceite visual e revisão independente; investigar apresentação se persistir. Não promover main enquanto evidência de fluidez não satisfizer critérios.
