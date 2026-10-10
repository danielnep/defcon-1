# DEFCON-1 · Edição 2016

Recriação jogável de DEFCON-1, baseada nas decisões de Daniel Xavier: voo contínuo com direção manual, fundo inverso à nave, rastros de cometa afilados e marcadores vermelhos individuais por proximidade. A nave não escolhe sua orientação: dispara somente quando um inimigo está à frente, e os tiros seguem seu nariz.

Jogo estático sem dependências, imagens externas, contas ou APIs. Abra `dist/index.html` por um servidor HTTP. Campanha com cinco setores e chefe de três fases; modo infinito, três dificuldades, melhorias e recordes locais. Áudio sintetizado com Web Audio após interação; suporte a toque, mouse e teclado. Não contém o código do jogo original.

## Controles

- Toque e arraste em qualquer espaço livre: joystick de 64 px, curso máximo de 22 px e zona morta de 3 px. O arrasto escolhe a direção da curva; soltar mantém o rumo e o avanço.
- Ajustes → Forma de pilotar: escolha joystick ou lados da tela. Neste segundo modo, segure à esquerda ou à direita para curvar. A preferência fica salva.
- A/D ou setas esquerda/direita: curvar. Mouse pressionado: o mesmo controle selecionado para toque.
- Espaço: impulso para a frente com invulnerabilidade breve. E: pulso defensivo.
- Escape/P: pausa. Canhões automáticos somente com alvo frontal, sem giro ou mira independente.
- Alvos em vermelho; tiros hostis em coral. Reparo verde, energia ciano, núcleos dourados.

## Combate e recompensas — versão 3

A nave conserva o voo contínuo, a direção manual e o disparo exclusivamente frontal. A primeira formação chega aos 0,65 s, com aviso de entrada de 0,72 s. Grupos de dois interceptadores alternam entradas frontais e laterais; cercos chegam a quatro inimigos por formação nos setores avançados. O limite simultâneo vai de 12 a 22 inimigos, conforme setor e tempo de voo.

| Sistema | Responsabilidade | Limite explícito |
| --- | --- | --- |
| `CombatDirector` em `dist/director.mjs` | Mede integridade, projéteis próximos, inimigos, bombas e dano recente; regula formações e cadência hostil. | Contato de 7–9 s, cerco de 7–9 s e recuperação de 3,4 s. Perigo alto pode antecipar a recuperação, com intervalo de 14 s. |
| `RewardController` em `dist/director.mjs` | Distribui núcleos, reparos, energia, escudo e sobrecarga; impede sequências indefinidas sem oportunidade de reparo. | Reparo de 30 após no máximo oito abates elegíveis, quando a integridade está abaixo de 90% e não há reparo acessível. |
| Reserva emergencial em `Game` | Intercepta um dano fatal, recupera 10% da integridade e limpa ameaças próximas. | Um uso por partida, 2 s de proteção. O consumo persiste no checkpoint e entre setores. |
| Sobrecarga em `Game` | Ativa três canhões paralelos, projéteis dourados, explosões em cadeia e coleta ampliada. | Exatamente 6 s de simulação; oito abates garantem a primeira oportunidade, doze as seguintes, respeitando 24 s entre drops. Pausa congela o tempo. |
| Suprimentos | Reparação de 40, energia e escudo de 3 s; podem incluir sobrecarga quando disponível. | Recuperação crítica com intervalo de 20 s entre pacotes. Os itens precisam ser coletados. |
| Hangar e resultado | Mostram saldo real, preço e quantidade restante para a próxima melhoria. | Não alteram preços ou saldos para fabricar proximidade; a pilotagem básica continua disponível desde o início. |

O diretor é um controlador local por regras, sem IA remota ou API. A dificuldade continua determinando velocidade e dano: o ritmo muda, mas os acertos não têm resistência secreta. O HUD mostra fase, pressão, estado da reserva, duração do escudo e os seis segundos de sobrecarga.

As cadeias processam no máximo oito explosões por frame; inimigos em aviso não recebem dano. Cada inimigo só entrega pontuação e núcleos uma vez. Efeitos são limitados a 320 partículas, 48 ondas e 64 ligações; há limites de 120 projéteis aliados, 160 hostis e 128 itens. O modo de efeitos leves preserva os sinais de combate. Eventos de abate e coleta usam campos separados para o tipo de inimigo/item, corrigindo os sons e a identificação de recompensas.

## Persistência

Recordes separados por modo e dificuldade; núcleos, melhorias, conquistas e preferências no armazenamento local. Há retomada do último setor concluído, mantendo a mesma dificuldade, quando uma campanha foi interrompida. Sem ranking compartilhado ou sincronização entre aparelhos. O cache offline depende de um primeiro carregamento completo com acesso ao site.

## Verificação

`node --test tests/engine.test.mjs tests/flight.test.mjs tests/combat.test.mjs` executa 35 testes: resistência, colisões, projéteis, mísseis, bombas, desvios, progressão, chefe, pausa, habilidades, voo contínuo, direção manual, disparo frontal, joystick curto, curvas laterais, formações, diretor, limites de azar, reserva, escudo, seis segundos de potência, cadeias e coleta com velocidade aumentada. `node --check` verifica a sintaxe dos módulos. No modo Piloto, 12 disparos comuns separados deixam 12 de integridade; o 13º usa a reserva, recuperando 18. Após seu consumo, novos danos fatais encerram a partida. Colisões e mísseis causam dano maior. A proteção após o acerto impede dano acumulado por projéteis simultâneos.

`node tests/app-smoke.mjs` verifica início, joystick e toque lateral, HUD de poderes, pausa, habilidades, escolha de reforço, reserva consumida, retomada da campanha, progresso real da próxima melhoria, compra, configurações, infinito, morte e reinício usando um DOM simulado. `node tests/render-qa.mjs` renderiza a arte original em 430 × 820, 360 × 740 e 820 × 430, incluindo sobrecarga, escudo, reserva, suprimentos, cadeias, chefe e efeitos reduzidos. O navegador e o dispositivo físico não estavam disponíveis para verificar a composição DOM/CSS, toque real, áudio ou desempenho do aparelho.

## Evolução e ensino — versão 4

O combate preserva o voo contínuo, direção manual, canhões frontais, resistência inicial de 180 e as regras de recompensa anteriores. A nova progressão da missão exige **XP de combate e tempo mínimo de voo ativo**, ambos fixos e visíveis. Cada abate comum rende 4 XP, bombardeiros rendem 6, e cada projétil desviado por pouco rende 2 XP uma única vez. Não há evolução por integridade baixa, mudança secreta de dano ou tempo de leitura. A missão seguinte começa na base; a retomada do checkpoint restaura XP, tempo de voo e níveis do início do setor.

| Primeira conquista | Voo ativo mínimo | XP mínimo | Resultado |
| --- | ---: | ---: | --- |
| Canhões III | 25 s | 18 | Três canhões frontais, dano e cadência maiores |
| Escolta Vórtex | 55 s | 42 | Drone que ataca alvos próximos, inclusive laterais, sem virar a nave principal |
| Escolta Prisma | 85 s | 68 | Intercepta um projétil a cada 2,4 s, alcance inicial de 140 |
| Pulso II | 115 s | 100 | Alcance 280, dano 165, bombas desarmadas e 2 s de desaceleração |
| Escolta Égide | 150 s | 138 | Bloqueia um acerto; a carga retorna em 12 s |

Os tempos são requisitos mínimos, não promessas de entrega automática: sem XP, a conquista aguarda. Há 14 marcos até 540 s e 800 XP. Vórtex evolui até três projéteis por ataque, Prisma até três interceptações, e Égide até três cargas, com recarga de 8 s. O pulso alcança raio 380 e dano 235. O HUD mostra a próxima evolução, XP, voo restante, níveis das escoltas e cargas de Égide. Avisos posteriores entram em fila para que conquistas simultâneas não apaguem umas às outras.

A primeira apresentação de cada sistema congela a simulação, mostra sua nave ou ameaça, explica em duas frases e reproduz uma demonstração independente. O botão de confirmação retoma sem acumular frames atrasados. Pulso II recebe uma apresentação própria por acrescentar desarme de bombas. Evoluções de sistemas já conhecidos usam avisos curtos. O manual visual reúne pilotagem, habilidades, escoltas, armas, evolução, suprimentos e ameaças; funciona pelo botão **?**, pela pausa e pelo menu inicial. Ler o manual durante uma missão também congela o combate. As explicações vistas ficam salvas neste aparelho e podem ser reativadas nos ajustes.

`dist/progression.mjs`, `dist/escorts.mjs` e `dist/guide.mjs` isolam progressão, funções das escoltas e demonstrações. O cache offline foi atualizado para incluir os novos módulos e imagens.

### Validação da versão 4

47 testes do motor, voo, combate e evolução: `node --test tests/engine.test.mjs tests/flight.test.mjs tests/combat.test.mjs tests/evolution.test.mjs`. O smoke test da interface confirma onboarding, explicações com combate congelado, bloqueio do Escape durante apresentações obrigatórias, avisos posteriores, manual e retorno à pausa, XP do checkpoint, compras, morte e reinício. O renderizador Canvas foi inspecionado em 430 × 820, 360 × 740 e 820 × 430, incluindo as três escoltas, chefe, escudo e efeitos leves. As demonstrações foram renderizadas e revisadas separadamente.

Uma simulação de piloto com mira perfeita e invulnerabilidade de teste alcançou os primeiros cinco marcos aos 25, 55, 85, 115 e 150 s. Projéteis hostis permaneceram presentes em aproximadamente 71% dos frames desse ensaio de 180 s. Isso verifica o espaçamento; não equivale a teste de dificuldade com uma pessoa. Browser QA não estava disponível nesta sessão. Composição DOM/CSS completa, toque físico, áudio e performance do celular ainda não foram verificados.

## Arte e renderização

O atlas ativo é `dist/assets/ships-v4.png`, RGBA transparente de 1254 × 1254, produzido com **ImageGen integrado**, sem API externa do jogo. São nove cascos com materiais metálicos, painéis facetados, núcleos e módulos separados. O interceptador principal tem quatro pods magnéticos; scout, hunter, gunner, tank, chefe e as três escoltas têm silhuetas próprias. Os recortes do atlas são explícitos, para preservar todas as peças. A arte anterior permanece no repositório, mas não é carregada pelo jogo. Interface, cartões e botões usam a mesma direção tecnológica em `dist/evolution.css`.

Prompt final de geração:

> Atlas transparente quadrado com nove espaçonaves separadas em grade invisível 3 × 3; câmera ortográfica de cima e nariz para cima. Materiais 3D: titânio, cerâmica de grafite, painéis e reatores. Sem aviões de asas triangulares, bolhas de cabine ou estilo retrô. Linha 1: nave principal prateada com casco central facetado e quatro módulos magnéticos ciano; sonda quadrada vermelha; caçador de casco dividido e canisters de mísseis. Linha 2: plataforma hexagonal de três armas vermelhas; bombardeiro octogonal com núcleo laranja; chefe radial de anel segmentado com reator vermelho. Linha 3: escolta de ataque com dois emissores ciano; escolta interceptora hexagonal com núcleo violeta; guardião circular segmentado com núcleo verde-azulado e placas flutuantes. Silhuetas claras para mobile, iluminação de materiais da esquerda superior, alpha limpo. Sem texto, grade, estrelas, cenário, rastros longos ou fundo sólido.

### Arte anterior (versão 3)

`dist/assets/ships-v2.png` é um atlas RGBA de 1536 × 1024 gerado com a ferramenta de imagens integrada. Contém interceptador branco e ciano, quatro classes de inimigos e o Núcleo, todos em vista superior, com materiais metálicos e iluminação. O atlas é local e incluído no cache offline. A renderização adiciona propulsores duplos, brilho dos projéteis, fragmentos, fumaça, ondas de explosão, céu em camadas e planeta com textura e iluminação esférica. Texturas e brilhos do cenário são calculados uma vez, fora do loop de frames.

Direção do prompt: atlas transparente em grade 3 × 2, seis naves separadas e centralizadas, vista superior ortográfica, nariz para cima; arte de jogo em 3D com painéis metálicos e silhuetas claras. Jogador prateado/grafite com cabine ciano; inimigos scout, hunter e gunner grafite/vermelho; tank bronze/grafite com núcleo laranja; chefe radial de três braços com reator vermelho. Sem texto, estrelas, ambiente ou grade visível.
