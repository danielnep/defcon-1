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

## Validação em bloco — terceira comparação, campanha, offline e build
Base 578bd8e; candidato de runtime a230837 (fa3432c acrescenta evidências). GAME_QA e GAME_Publicador aplicados pela mesma May; sem aprovação independente. Sem novas alterações de runtime nesta rodada.
- Cadência em condição inicial menos disputada: 1.200 amostras por versão/resolução, candidato primeiro. Mobile p95/p99 16,8/16,8 ms em ambos; intervalos >50 ms 0/2 (base/candidato), >100 ms 0/0, qualidade 1. Desktop p95 33,4 ms em ambos; p99 83,3→66,7 ms, >50 ms 31→21, >100 ms 8→0; qualidade 0,65 em ambos. Carga ainda variável; resultado não prova estabilidade absoluta, nem causa única de VPS. Não declarar 60 FPS em desktop.
- Campanha completa: seis rotas controladas chegam à vitória pelos cinco setores (3 seeds × automático/manual), respeitam fila de avisos e limites de entidades. Teste usa proteção/posicionamento e dano determinístico, não representa partidas humanas.
- Build isolado: regenerado manifesto e agentes; 404/404 testes, smoke aprovado; arquivos obrigatórios presentes e nenhuma chave/pacote Android/link simbólico encontrado. Chromium offline real após instalação do service worker: 74 entradas de cache; recarga e início manual da partida em 430×820 e 1280×720 sem rede nem pageerror. Não certifica instalação em aparelho físico ou migração entre versões.
- Evidências em docs/evidence/fase01-release-verification-20261209; reprodutor scripts/qa-offline-release.cjs. A próxima revisão de release necessita aceite independente/humano; main preservada.
