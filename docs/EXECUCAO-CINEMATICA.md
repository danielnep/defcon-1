# DEFCON1: execução em blocos, 07/12/2026
Maestro: recuperar checkpoint, selecionar especialistas, executar uma unidade de trabalho, QA, corrigir, registrar SHA e passar à próxima unidade. May assume papéis autorizados se não houver executor independente. Não mexer em arquivos de agentes externos. Orçamento adicional R$0; sem API paga, sem dependências novas obrigatórias. Não publicar candidato incompleto.
Cada bloco é um contrato: entrada = último SHA aprovado + requisitos + arquivos delimitados; saída = diff, testes, evidência, commit. Se falhar, manter checkpoint anterior, registrar causa e retestar; não iniciar bloco dependente antes do aceite. Blocos independentes podem avançar. Não substituir funcionalidades.
| Bloco | Responsáveis | Entrega e aceite |
|---|---|---|
| 00 | Maestro, QA | Recuperar branch cinematográfica; conferir git limpo e baseline 119 testes. |
| 01 | Arte, UI_UX, Renderizacao | Tema violeta escuro luminoso, splash breve não bloqueante, HUD legível; teste boot desktop/mobile. |
| 02 | Renderizacao, Fisica | Estrelas e nebulosas, planetas, luz e efeitos espaciais; preservar emissores, inércia, ré e fallback. |
| 03 | Arte, Designer | Silhuetas/sprites das classes, escala/pivô/manifesto e leitura em combate. |
| 04 | Inteligencia, Balanceamento | Composição procedural infinita, diversidade, limite de pressão, testes de 10 mil ondas e modo livre pacífico. |
| 05 | Audio, NeuroUX, QA | Feedback audiovisual, controles, acessibilidade, desempenho e playtest de combate e voo. |
| 06 | Maestro, Publicador | Testes completos, integração sem perder alterações, deploy web autorizado após aceite, SHA servido, rollback. |
| Futuro | Multiplayer, Backend, Economia, Pesquisador | Preservar roadmap de modos aprovados, persistência e economia; não fingir implementação nem contratar serviços. |
Estado inicial: 040b971 contém arte procedural e composição infinita anteriores. Produção fa3f3f1. Registrar novo estado no final de cada bloco. Revisões de arte e física ainda não equivalem a aceitação do jogo completo.

Decisão visual de 07/12: todas as naves pequenas (jogador, inimigos e escoltas) têm estilo triangular clássico, com asas compactas. Substitui a orientação anterior sem asas. Naves capitais conservam arquitetura pesada própria. Renderização compartilhada em campanha, infinito, duelo e voo livre; não alterar regras de cada modo. Variantes de casco preservadas dentro da linguagem triangular.
Decisão adicional 07/12: HUD lilás luminoso, tecnológico, menos formal, linguagem arcade de jogo e não painel corporativo. Fundo espacial escuro; cores semânticas de perigo/escudo preservadas. Aplicar por CSS compartilhado a todos os modos existentes. Acumular decisões neste registro, com commits separados.
07/12 - Bloco 05B: desktop, celular vertical e horizontal são alvos obrigatórios. Controles e HUD nas bordas, sem alterar a física ao rotacionar. Testar cada modo nos três formatos, rotação durante partida, menu, splash e pausa. Tablet é compatibilidade adicional, não substitui os três alvos.
07/12 - Bloco 06: faíscas com núcleo quente e halo aditivo, fragmentos facetados com movimento independente, nuvem de íons sem flutuação atmosférica. Preservado o limite existente de 420 partículas, a opção de desligar efeitos e o movimento inercial original. Renderizador compartilhado; nenhuma API externa.

07/12 - Bloco 06B, desempenho: substituir shadowBlur repetido dos portais por textura pré-renderizada de 192x192, até três desenhos por portal e fallback de um anel sem blur. Benchmark Chromium VPS, WebGL indisponível, oito portais, 100 quadros após aquecimento, incluindo leitura integral do canvas: mediana 49,3 -> 1,5 ms, p95 60 -> 2,2 ms. Não representa FPS total. GPU já priorizada para céu quando WebGL acelerado disponível; Canvas2D pode usar aceleração do navegador. Não forçar WebGL por software. Referências: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas e https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices. Manter avisos de entrada visíveis mesmo com efeitos reduzidos.
