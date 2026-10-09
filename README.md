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

## Persistência

Recordes separados por modo e dificuldade; núcleos, melhorias, conquistas e preferências no armazenamento local. Há retomada do último setor concluído, mantendo a mesma dificuldade, quando uma campanha foi interrompida. Sem ranking compartilhado ou sincronização entre aparelhos. O cache offline depende de um primeiro carregamento completo com acesso ao site.

## Verificação

`node --test tests/engine.test.mjs tests/flight.test.mjs` executa 21 testes: resistência, colisões, projéteis, mísseis, bombas, desvios, progressão, chefe, pausa, habilidades, voo contínuo, direção manual, disparo frontal, joystick curto e curvas laterais. `node --check dist/app.mjs` e os demais módulos verificam sintaxe. O modo Piloto suporta 12 disparos comuns separados e cai no 13º; colisões e mísseis causam dano maior. A proteção após o acerto impede dano acumulado por projéteis simultâneos.

`node tests/app-smoke.mjs` verifica início, joystick e toque lateral, pausa, habilidades, menu, hangar, configurações, infinito, morte, reinício e persistência usando um DOM simulado. `node tests/render-qa.mjs` renderiza a arte original em 430 × 820, 360 × 740 e 820 × 430, incluindo chefe e efeitos reduzidos. O navegador e o dispositivo físico não estavam disponíveis para verificar a composição DOM/CSS, toque real, áudio ou desempenho do aparelho.

## Arte e renderização

`dist/assets/ships-v2.png` é um atlas RGBA de 1536 × 1024 gerado com a ferramenta de imagens integrada. Contém interceptador branco e ciano, quatro classes de inimigos e o Núcleo, todos em vista superior, com materiais metálicos e iluminação. O atlas é local e incluído no cache offline. A renderização adiciona propulsores duplos, brilho dos projéteis, fragmentos, fumaça, ondas de explosão, céu em camadas e planeta com textura e iluminação esférica. Texturas e brilhos do cenário são calculados uma vez, fora do loop de frames.

Direção do prompt: atlas transparente em grade 3 × 2, seis naves separadas e centralizadas, vista superior ortográfica, nariz para cima; arte de jogo em 3D com painéis metálicos e silhuetas claras. Jogador prateado/grafite com cabine ciano; inimigos scout, hunter e gunner grafite/vermelho; tank bronze/grafite com núcleo laranja; chefe radial de três braços com reator vermelho. Sem texto, estrelas, ambiente ou grade visível.
