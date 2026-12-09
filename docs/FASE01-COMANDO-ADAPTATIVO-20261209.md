# Fase 01 — integridade das ordens adaptativas (lote 06)
Chave: defcon1:ia-militar:reavaliacao-de-alvo. Baseline f1d3a30 (lote 05), baseado em main publicado 3ad2120. Outro chat: frame stalls, GPU sky, orçamento de renderização, app e testes correspondentes; nenhuma edição nesses arquivos.
- May Game Engineering / GAME_Diretor: propriedade de subsistema e branch isolada verificadas.
- GAME_Inteligencia (ficha e módulo 07): alocação tática normal permanece a cada 2,8 s; alvo destruído invalida imediatamente o plano; remover ordens de escolta e liderança incompatíveis após reatribuição. Preservar limites, papéis de mensageiro ativo e transferência ativa, sem novo diretor.
- GAME_Balanceamento (ficha, módulo 08): sem mudança de HP, dano, quantidade de ondas ou limiares de dificuldade. Testes determinísticos com seed fixa verificam que retarget mantém alvo vivo e não amplia forças. Não é estudo de win-rate humano.
- GAME_QA (ficha, referência 10): dois novos testes reproduzidos no baseline, aprovados no candidato; 18/18 testes direcionados, 372/372 suíte e app-smoke aprovados. Logs /tmp/defcon-adaptive-{before,after,suite,smoke}.log. Sem nova arte/renderer. Não equivale a QA independente ou aprovação de FPS.
- Entrega integra f1d3a30 por ancestralidade. Sem alterar main, sem deploy duplicado, sem APK. Portão de aceite independente e estabilidade prolongada ainda abertos.
