# DEFCON-1 · Edição 2016

Recriação jogável de DEFCON-1, baseada nas decisões de Daniel Xavier: movimento em espaço contínuo, fundo inverso à nave, rastros de cometa afilados e marcadores vermelhos individuais por proximidade.

Jogo estático sem dependências, imagens externas, contas ou APIs. Abra `dist/index.html` por um servidor HTTP. Campanha com cinco setores e chefe de três fases; modo infinito, três dificuldades, melhorias e recordes locais. Áudio sintetizado com Web Audio após interação; suporte a toque, mouse e teclado. Não contém o código do jogo original.

## Controles

- Toque e arraste em qualquer espaço livre: controle relativo da nave, sem saltar até o dedo.
- WASD ou setas: movimento. Mouse pressionado: joystick relativo.
- Espaço: impulso com invulnerabilidade breve. E: pulso defensivo.
- Escape/P: pausa. Disparos automáticos para o alvo mais próximo.
- Alvos em vermelho; tiros hostis em coral. Reparo verde, energia ciano, núcleos dourados.

## Persistência

Recordes separados por modo e dificuldade; núcleos, melhorias, conquistas e preferências no armazenamento local. Há retomada do último setor concluído, mantendo a mesma dificuldade, quando uma campanha foi interrompida. Sem ranking compartilhado ou sincronização entre aparelhos. O cache offline depende de um primeiro carregamento completo com acesso ao site.

## Verificação

`node --test tests/engine.test.mjs` verifica resistência, projéteis, mísseis, bombas, desvios, recompensa, progressão, chefe e término, pausa e habilidades. `node --check dist/app.mjs` e os demais módulos verificam sintaxe. O modo Piloto suporta 12 disparos comuns separados e cai no 13º; colisões e mísseis causam dano maior. A proteção após o acerto impede dano acumulado por projéteis simultâneos.

`node tests/app-smoke.mjs` verifica o fluxo de início, controles por eventos de toque, pausa, habilidades, retorno ao menu, hangar, configurações, infinito, morte, reinício e persistência usando um DOM simulado. Renderização do Canvas foi inspecionada em 430 × 820. O navegador e o dispositivo físico não estavam disponíveis para verificação da composição DOM/CSS, toque real, áudio e desempenho do aparelho.
