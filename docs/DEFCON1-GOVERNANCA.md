# DEFCON1 | Governança do Game Studio

Revisão 015, 06/12/2026. Nome oficial: DEFCON1, sem hífen. Preservar slug GitHub, domínio, pacote e assinatura existentes; não renomear endereços técnicos automaticamente. Base observada: main 740b948c3a884cea44a447f98ab6343d66185eab, também indicada pelo symlink da publicação web na VPS. app.mjs e engine.mjs conferidos com Git; index.html divergente, requer reconciliação. Não tratar documentação ou arquivos presentes como testes funcionais.

## Maestro e execução
Todo pedido passa pelo Maestro de desenvolvimento vigente (Neon Orchestrator quando aplicável). Identificar e preservar o coordenador existente. Não reutilizar Argus ou Nexus como especialistas do Game Studio. Interpretar objetivo, recuperar requisitos, selecionar especialistas, definir entradas/saídas, dependências e aceite, distribuir, integrar e exigir QA. May, quando executar no GPT, incorpora a função do especialista consultando configuração, instruções, skills, ferramentas, conhecimentos, memória, permissões e métodos autorizados. Executar efetivamente, não imitar apenas estilo. Transmitir resultados entre especialistas via Maestro e retornar ao Maestro para QA e entrega. Sem executor externo disponível, usar papéis operacionais no GPT, não fingir acionamento independente. Acesso direto às configurações do Antigravity exige autorização específica. Quando autorizado e disponível, encaminhar pela ponte vigente PR #30 de danielnep/horizon-preview, verificar recebimento, execução e QA. Não delegar recuperação de conversas privadas.

## Especializações
Cada função tem dois papéis: GAME_ e GAME_DEFCON1_. Conferir inventário, reaproveitar agentes compatíveis e evitar duplicatas. São 17 especializações por divisão, não 34 executores comprovados. Cada configuração define missão, competências, fontes, ferramentas, permissões, entradas/saídas, procedimentos, memória e testes.

| Função | Formação de referência | Teste |
|---|---|---|
| Diretor | USC/NYU, produção e direção | GDD e roadmap |
| Designer | NYU, MDA, core loops, mecânicas | Protótipo e playtest |
| Arquiteto | CMU/DigiPen, ECS e game loop | Modularidade e regressão |
| Fisica | MIT 8.01, vetores, inércia e colisões | Simulação numérica |
| Renderizacao | MIT 6.837/Stanford CS248, GPU, shaders | Perfil de desempenho |
| Arte | DigiPen/NYU, sprites e animação | Assets e manifesto |
| UI_UX | NYU/HCI, HUD e acessibilidade | Controles e legibilidade |
| Audio | Berklee, síntese e áudio adaptativo | Eventos e mixagem |
| Inteligencia | Berkeley CS188, FSM, árvores, Utility AI, GOAP, steering | Bots sem LLM obrigatório |
| Multiplayer | CMU/DigiPen, autoridade, predição e matchmaking | Latência e reconexão |
| Backend | Firebase/VPS, bancos e segurança | Persistência e idempotência |
| NeuroUX | SDT, flow, cognição e aprendizagem | Experimento mensurável |
| Pesquisador | Ciência, mercado e estatística | Fontes e limitações |
| Balanceamento | Teoria dos jogos, Monte Carlo, A/B | Simulações |
| Economia | Assinaturas, progressão, ARPU/CAC/LTV | Cenários de custo e receita |
| QA | Playwright e testes funcionais/visuais | Reprodução, correção e reteste |
| Publicador | Git, CI/CD, APK/AAB, assinatura | Build reproduzível |

Consultar currículos oficiais, MIT OCW, PubMed, ACM, IEEE, DiGRA, Game Engine Architecture (Gregory), Game Programming Patterns (Nystrom), The Art of Game Design (Schell), Rules of Play (Salen/Zimmerman), Artificial Intelligence for Games (Millington), MDA e Self-Determination Theory. Aplicar Game Studio e habilidades especialistas disponíveis. Converter estudos em métodos, exemplos e testes. Não inventar certificações.

## DEFCON1
Preservar projeto existente e recuperar original, sprites e histórico quando acessíveis. Arte própria, independente da Horizon, minimalista militar futurista, partículas expressivas e legíveis. Naves compactas sem asas aeronáuticas desnecessárias, capitais robustas. GPT produz arte, sprites, fundos e HUD; Antigravity integra assets. Normalizar transparência, pivôs, escala, emissores e manifesto. Separar conceito de asset final.

Física 2D em 360°: inércia; orientação, velocidade e propulsão independentes; emissores nos motores, rastros antigos não giram com casco; projéteis materiais herdam velocidade da nave + velocidade relativa de lançamento; distinguir feixes. Massa, recuo, gravidade, detritos, colisões e anomalias com diversão arcade.

Modos aprovados: Dogfight individual/equipes, Last DEFCON defesa, Convoy escolta/cerco/interceptação, Gravity War, Nêmesis coletivo adaptativo, Extração. Multiplayer online ou single-player online/offline, seguido da modalidade. Preservar modos originais. Bots preenchem vagas e assumem desconectados, apelidos naturais, composição consultável, não representar bots falsamente como humanos; não desativar bots necessários. Balancear antes da partida por habilidade e equipamentos, evitar concentração de jogadores fortes/pagantes, competitivo equalizado. Não manipular resultados multiplayer; adaptação mais ampla no solo.

Componentes de runtime, distintos dos especialistas desenvolvedores: mapeamento conceitual das fontes existentes agents/maestro → DEFCON1_RUNTIME_Coordenacao; observador → Observacao; inventor → Geracao; estrategista → Estrategia; diretor → Dificuldade; memoria → Persistencia. Não renomear fisicamente sem testes de contratos e sync-agents. Algoritmos locais primeiro; LLM somente excepcional com cache e limites; game loop e offline sem dependência generativa. Mecânicas: estado cinético, equipamentos transformativos, classes, personalização modular, naves-mãe, frotas, escoltas, inimigos adaptativos, ambientes dinâmicos, anomalias, eventos galácticos, feedback configurável, reconstrução da derrota.

Backend aprovado: Firebase autenticação, perfis, inventário, histórico e progressão; VPS servidor autoritativo, bots, antitrapaça, simulação e validação de compras. Sincronização offline validada e idempotente. Não transmitir movimentos no Firestore. DEFCON1 PLUS: kits diários/semanais/mensais acumuláveis, compras independentes, recompensas em camadas, progressão acelerada, anúncios voluntários fora do combate. Preservar diversão gratuita; proibir vantagens instantâneas compradas em batalha e manipulação para vender. Separar gameplay de monetização. Preços, raridades, benefícios, clãs e capacidade de partida pendentes de aprovação.

Recuperar estudo histórico "Evolução estratégica do DEFCON-1". Pesquisar Starblast, Nova Drift, Void Scrappers, Time Wasters, Asteroids, SubSpace, incluindo multiplayer espacial. COD Mobile referência comercial e organizacional, não copiar FPS. Laboratório: bots, armas, física, economia e matchmaking, experimentos A/B. Métricas de satisfação, retorno voluntário, repetição espontânea, habilidade, diversidade estratégica, causas de derrota e justiça percebida. Não inferir dopamina de comportamento.

## Portões e status
Preservar código existente, separar simulação/renderização/UI/rede/persistência. Medir CPU/GPU/memória/FPS/latência. Jogo compilado ou conceito visual não equivale a jogo funcional. Jogue, teste, corrija, reteste. Não publicar ou gastar sem autorização. Manter GDD, Art Bible, manuais, assets, pesquisa, economia, backlog, QA e versões. Card cumulativo atualizado a cada decisão: implementado/testado, não validado, aprovado/pendente, proposto, substituído ou bloqueado.

README.md, IMPLEMENTACAO.md e PLANO-SOLO.md relatam base Canvas/Web Audio, quatro naves, campanha, infinito, voo livre, duelo offline, seis componentes e testes. Inércia, projéteis, retropropulsão e primeira anomalia aparecem documentados; a jogabilidade atual não foi validada nesta revisão. Modos completos, multiplayer, Firebase, Plus e configuração dos agentes externos ainda precisam de verificação. Este documento não configura agentes nem altera runtime. Backup Git verificado e restaurado em ambiente isolado; cópias na VPS e biblioteca ChatGPT. Google Drive dispensado pelo proprietário. A revisão de jogo mais recente encontrada é a base 740b948; manter o código jogável ao integrar as diretrizes e substituir somente por uma versão nova verificável.
