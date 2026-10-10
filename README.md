# DEFCON-1 · Edição 2016

Jogo estático em Canvas/Web Audio, com campanha de cinco setores, modo infinito, três dificuldades, hangar, checkpoint e perfis locais. O jogador pilota em voo contínuo; os canhões da nave principal só disparam quando há alvo à frente. Não há SDK de IA, API externa, servidor de jogo ou assinatura.

## Desenvolvimento

O código publicado está em `dist/`. Os seis agentes têm fontes independentes em `agents/` e uma camada comum em `agents/shared/`. Após editar agentes, execute `node scripts/sync-agents.mjs`: o script copia os módulos para `dist/agents/` e gera o manifesto do cache offline. A hospedagem serve `dist/`.

```sh
node scripts/sync-agents.mjs
node --test tests/*.test.mjs
node tests/app-smoke.mjs
node tests/render-qa.mjs
```

A última verificação de renderização usa `@napi-rs/canvas` do runtime, localizado por `CODEX_PRIMARY_RUNTIME_NODE_MODULES`. O jogo não depende dessa biblioteca. Os testes de interface simulam DOM e eventos; não substituem navegador real.

## Agentes conectados

| Agente | Entrada, decisão e integração |
| --- | --- |
| Maestro | Recebe eventos do motor, coordena mensagens, valida propostas, aplica políticas a novas formações e inimigos e congela junto com a partida. |
| Observador | A cada 0,5 s analisa sobrevivência, tiros/acertos, esquivas, dano por origem, movimento, uso de habilidades, abates e desempenho recente. |
| Inventor | A cada 8 s combina cascos, trajetórias, armas, características e geometria; cria também uma combinação validada quando a estratégia precisa dela. Catálogo de até 24 variações. |
| Estrategista | A cada 2 s responde a voo reto, preferência de curva, precisão e dificuldade com projéteis. Seleciona cunha, arco ou pinça, arma e movimento; usa histórico individual. |
| Diretor | A cada 1 s conecta essas decisões ao CombatDirector, às recompensas e aos marcos de XP existentes. Ajusta cadência de novas formações e crescimento proporcional de resistência/dano. |
| Memória | A cada 5 s e ao encerrar registra perfil, análises, linhagens de inimigos, estratégias, variações, habilidades, recompensas, inventário e histórico. O resultado é idempotente por missão. |

As decisões alteram sistemas reais do motor: posição e formação de entrada, trajetória, arma, rajada, resistência, dano, oportunidades de recuperação e progressão. Um inimigo em tela não ganha integridade retroativamente. Novos ataques respeitam aviso de pelo menos 0,8 s, intervalos mínimos de 1,8 s e limites de velocidade e dano; a nave permanece mais veloz que os mísseis. Não há morte agendada nem aumento obrigatório de dano para encerrar partidas.

## Combate e progressão

- Primeira formação aos 0,65 s, com aviso; a nave começa com 180 de integridade. A reserva emergencial conserva seu uso único.
- Canhões lineares, mísseis com curva limitada e granadas que flutuam. Um tiro arma a granada e inicia aviso de 0,85 s. Explosões também atingem inimigos; Pulso II desarma granadas próximas.
- Casco não causa dano por contato. Inimigos e Vórtex evitam naves e asteroides no plano de voo. Obstáculos afastam o jogador sem causar dano automático.
- Vórtex luta dentro de alcance limitado, desvia, retorna ao acompanhar uma fuga, possui integridade visível e pode absorver um acerto pelo jogador. Se destruída, fica inativa e reconstrói em 22 s, com aviso.
- Prisma é módulo acoplado: intercepta até 2/3/4 projéteis a cada 0,73/0,61/0,49 s. Égide é escudo acoplado, com 1/2/3 cargas que recarregam em 12/10/8 s.
- Descarga Capacitiva: um em cada cinco inimigos recebe marca amarela. Ao ser destruído, deixa energia de 25% que precisa ser coletada. 100% ativa seis segundos de canhões mais fortes e rápidos, com timer, sem pulso automático. A coleta durante a descarga prepara a próxima carga.
- Abates dão 4 XP, blindados 6, esquivas próximas 2; dez esquivas também rendem bônus anunciado de 3 XP. Tempo sozinho não concede evolução.
- Primeiros marcos: canhões aos 30 s/18 XP; Vórtex aos 105 s/42 XP; Prisma aos 165 s/68 XP; Pulso II aos 210 s/100 XP; Égide aos 270 s/138 XP; canhões IV aos 330 s/180 XP. Há 14 marcos até 1080 s/800 XP.
- Os quatro setores iniciais exigem abates e pelo menos 65/80/95/110 segundos de combate. O chefe não surge antes de 350 s de voo em uma campanha nova, além do tempo de escolha. A campanha pode durar mais conforme a pilotagem.
- Reparo conserva proteção contra azar: no máximo oito abates elegíveis sem oportunidade de reparo. Suprimentos de recuperação, escudo temporário, magnetismo, cadeias, combo, pontuação e compras do hangar permanecem conectados.

## Visual e interface

Cascos pequenos, feitos de trilhos, placas e luzes em Canvas, com silhuetas diferentes. O fundo é quase preto, com violeta suave, estrelas distantes e asteroides em camadas; pedras do plano de combate são nítidas. Efeitos de explosão, fragmentos, fumaça, ondas, rastros e feixes de interceptação continuam ativos, com modo leve. Os atlases antigos são preservados como arquivos de projeto e não são carregados.

Os avisos de primeiro uso são curtos, transparentes e destacam o sistema na cena. Evoluções seguintes usam mensagem breve. Armas procedurais novas recebem explicação própria. O manual **?** contém demonstrações animadas e pausa a missão enquanto está aberto. Avisos durante o voo não pausam o combate.

Ao terminar um setor, o motor pausa antes de abrir a escolha. Os botões aguardam 1,8 s; selecionar destaca a opção e um botão OK separado confirma. Não há limite para decidir. Pulso e impulso ficam em lados opostos, em alvos de toque de 94 px, com círculos visuais de 48 px e espaço livre na base da tela.

## Persistência e offline

Até oito pilotos locais independentes, selecionados no menu e criados nos ajustes. Cada perfil conserva hangar, saldo, compras, recordes, checkpoint, explicações vistas e histórico de até 40 partidas. Perfis antigos migram para Piloto 1; checkpoints antigos preservam as habilidades já conquistadas. Preferências de som, controles e efeitos continuam no aparelho. Dados inválidos e armazenamento bloqueado não interrompem o motor; os ajustes informam quando o navegador não permite persistência.

O service worker instala o manifesto completo, incluindo os sete módulos de agentes e toda a árvore de imports. Após um carregamento completo com conexão, fornece jogo e módulos pelo cache sem rede. Os agentes funcionam localmente também sem service worker. Não há sincronização de perfis entre aparelhos.

## Verificação realizada

63 testes automatizados de motor, voo, evolução, agentes e cache offline; smoke test de eventos da interface, compras, checkpoints, perfis e confirmação de melhoria; renderização Canvas em 430×820, 360×740 e 820×430, incluindo efeitos leves, chefe, carga, módulos e escolta. A simulação de seis minutos verifica limites de entidades e frequência dos agentes; é medida de CPU sem renderização.

Navegador real, toque físico, áudio e desempenho em um celular real não foram medidos nesta execução. Não se presume que o resultado do simulador garanta FPS em todos os aparelhos.
