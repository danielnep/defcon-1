# DEFCON1 — regressão de fluidez e continuidade narrativa
Base: 8a13690. Chave: defcon1:render:fluidez-progressiva.
Candidato de performance isolado; não substitui a branch de progressão/guia 61be571.

## Diagnóstico
Relato de Daniel: começa normal e fica travado; suspeita de partículas acumuladas.
Teste Chromium móvel em viewport 390×844, combate Infinito com piloto automatizado e invulnerável apenas na sessão de QA, três janelas reais de 10 s. Base: p95 de 16,8 / 16,8 / 33,3 ms; máximo observado de partículas 38, propulsão 42, fragmentos 12, impactos 5, destruições 2. Sem erro JS. Não há evidência de acúmulo ilimitado de partículas nessa janela.
Correção: compactação em lugar das partículas existentes (sem mudança de vida, ordem ou desenho), descarte de desenho de anéis totalmente fora da tela, evita redimensionamento desnecessário do canvas principal e adaptação aos picos recorrentes de quadro, não apenas à média.
Teste candidato isolado: p95 16,8 / 33,4 / 33,3 ms; 15 abates vs 12 na base, não houve seed fixada, portanto não é prova de melhora de FPS. Máximo de partículas 54, propulsão 46, fragmentos 12, impactos 6, destruições 3. Sem erro JS. Qualidade adaptativa chegou a .65; permanece a necessidade de reproduzir o travamento relatado numa sessão longa em aparelho real, com rastreamento de tempo de quadro, GPU e áudio.
302 testes passaram, smoke da aplicação aprovado. A simulação de 240 segundos da suíte manteve os limites de entidades.
## Proteção da campanha
Nenhum arquivo de história, capítulo, objetivo, arte das naves ou áudio alterado. Os cinco capítulos originais continuam Contato, Interceptação, Cerco, Ruptura e O Núcleo. Sem deploy, sem geração de APK. Não liberar como correção definitiva do relato sem reprodução e verificação em aparelho.
Logs: /srv/defcon-qa/perf-regression-20261208/{before,after-isolated,unit,smoke}.log.
