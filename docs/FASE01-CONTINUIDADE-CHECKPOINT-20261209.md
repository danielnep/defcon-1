# Fase 01 — checkpoint do primeiro lote (2026-12-09)
Chave: defcon1:campanha:continuidade-capitais
Executor: May (execução direta); revisão-base bc674b9eb8e5667a817d33e26313cdc0bb5a8090.
Branch: may/fase01-continuidade-20261209. Candidato isolado; sem merge, deploy ou APK.
Referências: AGENTS.md, docs/DEFCON1-GOVERNANCA.md, docs/GAME-ENGINEERING.md, pedido do diretor criativo de 09/12.

## Implementado
- Na campanha estendida, a passagem de Contato para Interceptação conserva as mesmas instâncias, coordenadas, integridade, velocidade e ala do cargueiro terrestre e conserva a matriz hostil se viva.
- Deriva terrestre amortecida proporcional à avaria; estabiliza quando a integridade chega ao máximo.
- Matriz inicial mais distante, com patrulha, evasão ao detectar o piloto, separação contínua e retirada integrada por velocidade.
- Surgimento do mensageiro não reposiciona uma matriz existente na campanha estendida.
- Não foram alteradas as rotas legadas nem a identidade visual.

## Evidência
- Baseline: 20 testes relevantes passaram; quatro novos testes de continuidade falharam antes da edição.
- Candidato: 29/29 testes direcionados; 315/315 na suíte completa (node --test tests/*.test.mjs); node tests/app-smoke.mjs passou; git diff --check passou.
- Chromium headless na VPS, viewport 430x820 e 1280x720: abertura da campanha sem pageerror; simulação seed constante .51 com 240 passos de 1/60 e render Canvas. Deslocamento terrestre 42.08 unidades, integridade 126, separação da matriz 2801 unidades, em ambos.
- Tempos CPU update+draw p95/p99: 47.2/76 ms (430x820), 16.5/20.1 ms (1280x720). Não são FPS real; sem baseline comparável, sem aceite de performance. Capturas geradas em /tmp/defcon-fase01-430x820.png e /tmp/defcon-fase01-1280x720.png na VPS; não inspecionadas visualmente. Render QA original bloqueado por @napi-rs/canvas ausente.
- Revisão objetiva pela própria implementadora; sem auditoria independente ou aceite do proprietário.

## Pendências
Checkpoint de renascimento e persistência em save; continuidade para outros objetivos/etapas; escala/arte em dois decks e avarias; robôs e escudo limitado; evolução causal das ofensivas e repasse do mensageiro; avisos sem cards; batalha final; playtest comparativo e polimento de performance. Manter a campanha existente até a integração desses blocos.
Parâmetros iniciais de distância, deriva e evasão são candidatos a ajuste por playtest, não números aprovados.
