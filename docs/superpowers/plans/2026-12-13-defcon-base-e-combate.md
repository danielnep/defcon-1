# DEFCON-1 | plano de produção: Base Orbital da Terra

## Decisões do Daniel

- A Terra é o único planeta visível, centralizada no fundo. Sem atlas ou navegação por planetas.
- O primeiro intruso atacou; a origem dos inimigos segue desconhecida. O antigo cargueiro foi reconvertido em Base Orbital para interceptação antes da Terra. Piloto e alas de defesa/ataque saem dela.
- Dois fenômenos distintos: a ruptura **hostil** traz os inimigos de origem desconhecida; o corredor **Terra–Base** é uma conexão defensiva, com redemoinho visível próximo à estação e fluxo na direção da Terra. Nada de usar a mesma cor ou silhueta para os dois.
- Durante a descida, o piloto pode acompanhar o intruso com os próprios comandos. Se o inimigo atravessar a garganta defensiva, é destruído na hora; o jogador não é destruído pelo corredor. Não introduzir aterrissagem jogável ou outro mapa sem tratar isso como nova mecânica.
- Horizontal é a experiência principal. Vertical continua jogável. Radar, indicadores e avisos de combate ficam no perímetro; sinais importantes também aparecem no mundo do jogo. Nada de cards de app durante a ação. Ações usam ícones legíveis.
- A Base é uma só malha com largura, altura e profundidade. A visão responde à posição do piloto: pela frente aparecem as faces verticais e as baias; pela lateral aparecem painéis e blindagem; por trás aparecem outros contornos. Não vale girar ou inclinar a mesma imagem. Usar perspectiva e ocultação corretas, sem mexer na colisão ou nas saídas.
- Renderizar cascos inteiros, com acabamento 3D e sem o efeito de retalhos. A nave escolhida fica à mostra; as quatro seleções têm silhuetas distintas. Detalhes de equipamento ficam na oficina separada.

## O que está verificado e o que não está

- Campanha de teste: seis escalões e Nêmesis. Cadete, 86 abates em 6min23s, do início ao fim com toque emulado e sem injeção de dano. Fonte: [evidência](../../evidence/cadete-20261213/reteste-completo.txt). Isso prova o fluxo, não dificuldade ideal em aparelho físico.
- Já existem ruptura hostil, seis classes com arma e movimento próprios, alerta antes dos escalões, retomada separada e janela da Nêmesis. O clássico não usa o save da reforma; preservar ambos.
- A revisão do hangar/HUD e Terra só conta como publicada depois de confirmação do navegador no endereço oficial. Capturas do Daniel eram do clássico; corrigir ambas as rotas, não só a reforma.
- Restavam: Base Orbital como ponto real de decolagem também na nova campanha; corredor jogável e legível; teste de perseguição e esquiva em movimento; apresentação 3D limpa em horizontal, alertas integrados, entradas especiais/oferta de lançamento; validação em telefone físico ainda não comprovada.
- Compras, pacote premium e vídeo por recompensa permanecem como desenho/vitrine. Não habilitar cobrança, SDK de anúncio, APK ou migração de motor neste escopo.

## Sequência executável

| Ordem | Quem faz | Onde e como | Só fecha quando |
|---|---|---|---|
| 1. Base Orbital | Designer, Inteligência, Renderização, Áudio | `engine.mjs`, `orbital-defense.mjs`, `capital-mesh.mjs`, rádio e briefing. Reusar as duas saídas físicas, pôr o jogador na decolagem e distinguir as alas sem reativar o antigo resgate na reforma. Em `orbital-station-3d.mjs`, projetar a mesma malha volumétrica pela posição real do piloto; ocultar faces traseiras, ordenar por profundidade e preservar frente, lateral, popa e convés. | As duas alas realmente saem das suas baias e o texto não revela a origem. Em voo circular horizontal: capturar frente, lateral e traseira da mesma base; provar que cada face visível muda, sem salto de desenho. Clássico não perde checkpoint. |
| 2. Jogabilidade do redemoinho | Designer, Física, Inteligência e Ares, um por vez | Módulo próprio para garganta, aproximação/descida, cruzamento entre dois quadros e destruição única. Testar em integração com `engine.mjs`; manter controle manual, recompensas/contador e impedir impacto na Terra. | Hostil perto pode ser seguido; crossing da garganta destrói uma vez; fast movement não atravessa sem registrar; jogador, aliados e projéteis não são confundidos com hostil; esquiva e derrota continuam justas. |
| 3. Cena e áudio do corredor | Renderização, Integrador, Ares e Áudio | Reusar o render de profundidade da ruptura, mas com outro material/direção, conexão contínua com a Terra, linha de descida e retorno visual no bloqueio. Sem outro planeta, sem troca de motor neste lote. | Dá para distinguir origem do perigo e passagem segura sem ler um card; efeitos reduzidos preservam o sinal e a visibilidade. |
| 4. Cabine e modos | Designer e UI/UX com Ares | `flight-bay.css`, HUD e menu. Horizontal primeiro (800×360 e 960×420), vertical compatível (360×640 e 390×720). Mostrar objetivo/aviso na cena; detalhes sob demanda, não no centro. | Combate com nave-mãe, poderes, missões e pausa no navegador, sem sobreposições na área central. Confirmar progressão nos modos de combate; Voo Livre continua sem enxame obrigatório. |
| 5. Partida e publicação | Ares joga; QA verifica; Publicador publica | Campanha do zero em ritmo de jogo, sem dano injetado para validar diversão/tempo; fixtures separados para buracos de colisão. Comparar clássico e reforma, áudio com som/mudo, começo/fim, salvamento e rollback. | QA por lote; GitHub e VPS na revisão certa, link oficial abre e roda. Preparar verificação em aparelho físico sem alegá-la antes. Lesmeca fica em espera até fechar DEFCON-1. |

**Como trabalhar:** Maestro distribui e planeja; especialistas de jogo constroem a experiência. QA vem depois de cada entrega como verificação, não como responsável pela direção criativa. Se reprovar, devolve evidência e passos ao responsável, retesta e grava a lição. Não aguardar novo pedido entre etapas autorizadas; reportar resultado real, não só uma contagem de testes.
