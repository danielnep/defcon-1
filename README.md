# DEFCON-1 · Edição 2016

Jogo estático em Canvas/Web Audio: campanha de cinco setores, espaço infinito, três dificuldades, hangar visual, perfis locais e seis agentes autônomos. O jogador pilota; os canhões disparam automaticamente apenas com alvo à frente. Não há API de IA, assinatura, amostras de áudio remotas ou servidor de jogo.

## Desenvolvimento

A hospedagem serve `dist/`. Os seis agentes têm fontes independentes em `agents/`, com contratos em `agents/shared/`. O script copia as fontes para `dist/agents/` e gera o cache de toda a árvore de imports.

```sh
node scripts/sync-agents.mjs
node --test tests/*.test.mjs
node tests/app-smoke.mjs
node tests/render-qa.mjs
```

A renderização de teste usa `@napi-rs/canvas` do runtime por `CODEX_PRIMARY_RUNTIME_NODE_MODULES`; essa dependência não vai para o jogo. Os testes de interface simulam DOM e eventos.

## Agentes ativos

| Agente | Integração real |
| --- | --- |
| Maestro | Eventos, mensagens, validação, conflitos, períodos e aplicação de políticas ao motor. |
| Observador | Análise a cada 0,5 s: tiros, precisão, esquiva, movimento, habilidades, dano ao casco e ao campo, abates e histórico individual. |
| Inventor | Combina componentes a cada 8 s e sob demanda. Até 24 variações validadas de armas, movimentos, cascos e características. Também influencia resistência, táticas e combinações do chefe. |
| Estrategista | A cada 2 s seleciona armas, trajetórias e formações conforme os hábitos e dificuldades do piloto. |
| Diretor | A cada 1 s conecta políticas ao ritmo, crescimento proporcional, recompensas e evolução por XP. O controlador de combate alterna pressão e recuperação sem anunciar ondas na interface. |
| Memória | A cada 5 s e ao encerrar registra perfil, análises, linhagens, variações, estratégias, conquistas e resultados sem duplicação. Compras e seleção de nave são salvas imediatamente. |

Um inimigo em combate não recebe aumento oculto de integridade. Variações têm limites de velocidade, dano, aviso e intervalo entre ataques. Não há derrota agendada.

## Frota e escudo

Todas as quatro naves começam no nível base 1. Escolher ou inspecionar outro modelo no hangar não remove compras existentes.

| Nave | Armamento inicial | Campo |
| --- | --- | --- |
| Vanguarda | Canhões duplos equilibrados | 110 |
| Lança | Íons pesados; um disparo atravessa dois alvos | 100 |
| Ciclone | Três feixes em leque estreito | 95 |
| Bastião | Dois canhões de impacto, menor velocidade | 150 |

O casco começa com 78 de integridade. A compra de blindagem soma 15 de integridade e 20 de escudo por nível. O campo absorve o dano primeiro; dano excedente chega ao casco multiplicado por 1,65. Um projétil básico sem campo tira 23 pontos no modo Piloto. Há um curto intervalo de proteção contra impactos simultâneos, impulso defensivo e uma reserva emergencial de uso único.

A barra de escudo fica junto da integridade. O campo parcial estabiliza a 7 pontos/s após 4,5 s sem acerto; campo quebrado exige coleta. Avisos discretos de campo baixo ou esgotado apontam células azuis. As oportunidades emergenciais ficam ao lado do rumo atual: é preciso manobrar, aproximar ou usar impulso, e não apenas receber energia automaticamente. Reposição, reparo e Égide são sistemas diferentes.

## Espaço, inimigos e evolução

- Espaço contínuo sem limite de mapa, com estrelas e asteroides em paralaxe. Formações e salvamento entram além das bordas do campo visível.
- Cristais de plasma violetas aparecem no espaço sem exigir abates e também são deixados pelos inimigos. Indicadores na borda distinguem escudo, plasma e energia. O saldo é preservado periodicamente e ao sair.
- Níveis 2 e 3 têm resistência, valor, tamanho e identificação superiores. O topo mostra eliminados, recorde geral e contagem N1/N2/N3; os resultados incluem recordes por nível.
- Nêmesis é um casco de comando próprio com reator, torres independentes, mísseis e lasers. Acompanha a área de combate sem virar o casco para mirar. Há encontro a partir de 70 s em ambos os modos; a campanha conserva o confronto final após os quatro setores.
- O corredor do laser trava a direção, avisa por 1,05 s e dispara por 0,36 s. Cada feixe pode causar apenas um impacto. Mísseis têm curva limitada; a geração procedural influencia as manobras, resistência, cadência e ataques combinados.
- Abates, esquivas e tempo ativo continuam necessários para evolução. Vórtex tem integridade própria e reconstrução em 22 s; Prisma remove projéteis; Égide bloqueia impactos com cargas finitas. Pulso evolui em alcance, dano, recarga, desaceleração e desarme de bombas.
- Energia amarela de portadores fornece 25% de carga. 100% ativa seis segundos de Descarga Capacitiva. Cadeias, combos, pontuação, campanha e escolhas de melhoria foram preservados.

## Visual, explicações e áudio

Cascos têm materiais, placas, conectores, cockpit, motores e emissores próprios. O hangar mostra uma inspeção rotativa, quatro modelos, atributos e compras por nave. Disparos usam núcleo claro e brilho aditivo; escudos têm volume, células e energia visível. Há modo de efeitos leves e limites de entidades.

Cada avanço recebe nome, ícone, efeito concreto e destaque no combate. Evoluções simultâneas entram em fila e são mostradas individualmente; explicações iniciais não escondem recompensas. O manual **?** tem demonstrações animadas e pausa o jogo para leitura. Avisos durante o voo não pausam. Escolhas de setor conservam espera de 1,8 s, seleção e confirmação OK separada.

Pulso e impulso ficam em lados opostos, aproximadamente dois dedos acima do meio da tela em retrato. A parte inferior fica disponível para pilotagem. A trilha original é sintetizada offline com percussão, baixo, harmonia e arpejos; tensão e recuperação mudam ritmo e instrumentação. Efeitos usam ruído filtrado, transientes e ressonâncias. O agendamento tem limite e os nós de áudio são liberados.

## Persistência e offline

Até oito pilotos locais. Cada um conserva saldo, frota, melhorias por nave, nave selecionada, recordes, checkpoint, explicações e histórico de até 40 partidas. Compras anteriores migram para Vanguarda. Checkpoints antigos mantêm conquistas de missão e recebem o novo campo de energia. Preferências continuam no aparelho.

Após a instalação do cache com conexão, o service worker entrega todos os arquivos sem rede. Os agentes e a geração procedural são locais. Armazenamento bloqueado não interrompe o motor, mas impede persistência; os ajustes informam essa condição. Não há sincronização entre aparelhos.

## Validação

Consulte `IMPLEMENTACAO.md` para arquivos e comandos efetivamente executados. Testes de CPU, DOM simulado, Canvas e agendamento de áudio não equivalem a um teste de FPS, toque, layout completo ou audição em celular físico.
