# Lote 09 — retenção de quadro em pausa
Base 405611b (HUD + asteroides + correções de checkpoint integrados).
May: GAME_Diretor define escopo da fila; GAME_Arquiteto separa tempo de simulação e apresentação; GAME_Renderizacao elimina pintura redundante; GAME_QA reproduz a falha, mede e reexecuta regressões. Referências: may-game-engineering, operacao, fichas dos quatro papéis e 10-project-context-visual-regression. São papéis da mesma execução, não subagentes independentes.

## Defeito e correção
A pausa congelava o tempo do motor, mas chamava Renderer.draw a cada RAF, avançava o relógio visual e consumia labels temporários. FrameRetention conserva a cena pausada após pintura com dt=0. Redesenho quando nova partida, resize, mudança de configuração, órbita, carregamento do atlas, alteração de backend ou perda/restauração de contexto. Visibilidade/resize invalidam explicitamente. Guias e demonstrações continuam animando em sua própria superfície; cenas ativas, menu e implosão continuam no loop. Não altera motor, arte, física, save ou frequência de HUD. Cache offline atualizado.

## Evidências
Mesmo probe em Chromium headless na VPS, 430x820 e 1280x720, 120 intervalos de quadro em pausa, fixture com casco baixo e label visível. Cenas do aplicativo real, não benchmark de render isolado.
- Mobile: 122 -> 0 desenhos, 491,8 -> 0 ms de CPU acumulada medida dentro de draw; p95/p99 150/183,3 -> 33,4/50 ms.
- Desktop: 123 -> 0 desenhos, 168,2 -> 0 ms de CPU acumulada; p95/p99 66,8/83,4 -> 16,8/50 ms.
- Tempo visual antes avançava 4,749/6,098 s; agora 0. Labels expiram no baseline e permanecem com mesma vida no candidato. DataURL do canvas idêntico entre início/fim da pausa no candidato. Tempo de simulação congelado nos dois.
- Resize: 8/5 -> 1/1 desenhos, backing surface com tamanho correto. Manual visual, demonstração e retorno à pausa, retomada de simulação confirmados; zero pageerror. Capturas revisadas.
- 367/367 testes e app-smoke aprovados. Três testes novos incluem invalidação, novo run, backend e animações não pausadas.
- Reprodutor scripts/qa-pause-retention.cjs. Logs, JSON e capturas em /srv/defcon-qa/fase01-pause-runtime-20261209/evidence. Comparativo curto e VPS compartilhada; não equivale a prova de 60 FPS em combate ou aparelho físico. Perda real de contexto WebGL não reproduzida neste ambiente de fallback 2D; invalidação coberta por teste lógico. A meta de estabilidade prolongada continua no portão final 09.
Sem publicação, sem APK.
