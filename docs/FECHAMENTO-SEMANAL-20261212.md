# DEFCON1 — correções de persistência

Base confirmada no GitHub e no domínio público: `13713654a38784551e89d44b09b26a70ff7f98f5`.
Chave: `defcon1:persistencia:recuperacao-resiliente`. Responsável: May nesta sessão Work/Codex.
O proprietário solicitou encerrar e entregar o trabalho atual para preservar a cota.

## Implementado

- Resposta de PUT perdida após commit: conferir snapshot remoto idêntico antes de adotar a revisão. Conflitos verdadeiros continuam preservando as duas versões.
- Falha de espaço/IndexedDB na recuperação: restaurar dados anteriores; journal persistente permite reparar interrupção entre armazenamentos antes de inicializar o piloto.
- Enquanto existir journal pendente, impedir upload, inclusive em outra instância do sincronizador. Journal incompleto é rejeitado e preservado.
- Um backup sem ledger de recompensas limpa o ledger do mesmo identificador no destino, evitando herdar a carteira de outra instalação.
- Manifesto offline normaliza separadores no Windows; cache regenerado, sem alteração de arte, física, campanha ou controles.

## Validação e limites

Dois testes reproduziram falhas no baseline e passaram após correção. Suíte dirigida de persistência/recompensas/offline e smoke funcional do aplicativo executados; logs locais em `outputs/final-tests.log`. A suíte completa local foi interrompida por carga no notebook, sem declarar aprovação. Nenhuma alteração no banco real.

Revisão independente pelo agente `qa_persistence` identificou a janela de interrupção e a validação incompleta do journal, ambas corrigidas. Risco preexistente ainda aberto: uma aba antiga em gameplay pode gravar seu estado em memória após recuperação bem-sucedida em outra aba. Não certificar esse cenário nem publicar este candidato sem resolver/retestar. Não houve QA visual novo nem teste em telefone físico.

## Estado da entrega

Candidato isolado; não integrado à main nem publicado na VPS. Produção permanece em `1371365`. Acesso ao console VPS foi comprovado pelo Brave no notebook, sem Desktop Commander. Checkouts/produção e prévia HUD existentes foram preservados.

Demais etapas do fechamento não foram implementadas nesta entrega. Multiplayer online continua em fase própria conforme contexto recuperado; pareamento/premium/cosméticos não foram apresentados como funcionalidades prontas. Próxima ação: proteger escritores de abas antigas por geração de recuperação, repetir suíte completa na VPS e QA real entre dois navegadores antes de liberar.

May Game Engineering aplicado: referências de operação/contexto/regressão, GAME_Backend e currículo de transações/idempotência, GAME_QA e revisão independente. Não houve acionamento de agentes Antigravity ou APIs externas de IA.
