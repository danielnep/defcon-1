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
