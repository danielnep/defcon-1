# Fase 01 — correção de integridade do mensageiro (lote 05)
Chave: defcon1:mensageiros:integridade-transicao. Base: 3ad2120, em produção. O lote anterior (71f7410) já está ancestral de main; não republicá-lo. Branch exclusiva de inteligência do mensageiro. Outro chat: rasterização de inimigos (checkout fase01-enemy-raster-20261209; dist/render.mjs, benchmark e testes próprios). Sem alterações nesse checkout, HUD, pausa, asteroides ou renderizador.

## Especialização aplicada — May Game Engineering 1.3.149
- GAME_Diretor (ficha original, 00 e 10): confirmou baseline, publicação anterior, ownership e escopo do próximo lote; nenhum novo subsistema.
- GAME_Inteligencia (ficha original, 07 e 01): validar estado, vida, prazo e destino em ambos os lados da transferência; cancelamento compartilhado e retomada de papéis por FSM existente, sem aumentar dano/HP ou criar naves. Novo portador abandona ordens de ataque conflitantes e vínculos de esquadrão. Caminho da nave e limites já aprovados permanecem.
- GAME_Arquiteto (ficha original, 01 e 10): uma única função de validação/cancelamento evita depender da ordem de atualização dos inimigos; atribuição de papel compartilhada por mensageiro secundário e transferência; nenhum novo sistema de persistência ou eventos.
- GAME_QA (ficha original, 09 e 10): três testes falharam no baseline e passaram no candidato; 16/16 testes direcionados, 370/370 suíte total e app-smoke aprovados. Testes incluem transferência real por proximidade, prazo expirado, receptor/destino destruído, missão encerrada, limpeza de ordens anteriores e as duas rotas da abertura. Logs em /tmp/defcon-relay-integrity-{before,after,suite,smoke}.log. O validador da skill executou 8/8 autotestes; não equivale à aprovação deste build.
- GAME_Publicador (ficha original e 09): verificou SHA da produção 3ad2120 e ancestralidade da integração anterior. Sem segundo deploy duplicado. A mudança atual fica isolada para integrar depois do QA; não há aceite visual/medição prolongada específica desta revisão, nem revisão independente deste patch. Sem APK ou alteração de main.

## Resultado
Corrigido o handoff após expiração quando o receptor atualiza primeiro, o handoff com receptor morto ou missão encerrada e a retenção de flags/ordens incompatíveis com o novo papel. Sem alteração de parâmetros de arte, velocidade, dano ou número de ondas. Diff-check aprovado.
