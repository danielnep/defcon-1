# DEFCON1 — fechamento de persistência, 12/12/2026

Base: 13713654a38784551e89d44b09b26a70ff7f98f5. Chave: defcon1:persistencia:recuperacao-resiliente. Responsável: May no Work/Codex.

## Correções
- Reconciliação de resposta perdida apenas quando snapshot remoto é idêntico; conflitos reais preservados.
- Journal durável e validado, com rollback localStorage/IndexedDB antes de carregar perfis após interrupção; uploads bloqueados durante recuperação.
- Ledger ausente no backup limpa carteira do mesmo identificador no destino.
- Geração de recuperação invalida escritores locais, Memoria, recompensas e sincronização de abas antigas. Recompensas usam o mesmo Web Lock da recuperação. Início/retomada bloqueados em aba desatualizada.
- Manifesto offline com separadores portáveis Windows/Linux; cache regenerado.

## Evidências e limites
Dois defeitos reproduzidos antes da correção. Testes dirigidos de persistência, recompensas e offline e smoke funcional passaram. Smoke inclui início, toque, pause, perfil, checkpoint, compras, morte e retomada. Revisão independente qa_persistence apontou journal, validação e guarda de startGame, incorporados.

Suíte completa local interrompida por saturação do notebook; não declarar aprovação integral. Nenhum QA visual novo nem teste em telefone físico. Proteção entre abas aplica-se às abas carregadas com esta versão; abas com código anterior precisam ser fechadas antes de usar recuperação. Não foi introduzida cobrança, multiplayer, mudança de arte, física ou campanha.

## Entrega
Branch may/weekly-stability-20261212, PR para main. Sem deploy: duas reconexões ao Brave expiraram nesta retomada. O console VPS havia sido acessado com sucesso pelo Brave anteriormente, sem Desktop Commander; a última produção confirmada é 1371365. Não afirmar estado remoto atual sem nova verificação. Próximo passo operacional: validar entre navegadores na VPS e publicar com rollback após reconexão. Demais lotes fora desta entrega permanecem pendentes.

May Game Engineering: contexto/regressão, GAME_Backend, currículo de transações/idempotência e GAME_QA. Sem agentes Antigravity ou API externa de IA.
