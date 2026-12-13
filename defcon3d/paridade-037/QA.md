# Forma de pilotar no primeiro quadro
A configuração existente persistia, mas ficava abaixo da área visível (y=835 em 800×360 e y=853 em 390×720 no Brave 036). Esta correção não muda esquemas, inércia, partida, HUD ou regras de persistência. Reordena exclusivamente o conteúdo de settings(), liga a instrução por aria-describedby e devolve foco à escolha quando o mesmo modal é remontado.
## Reprodução e prevenção
1. Abra Ajustes de voo em 800×360 e 390×720. Sem rolar, Joystick/Lados deve aparecer e ter 44 px de altura.
2. Alterne pelo teclado, confirme foco e instrução coerentes, recarregue e verifique a seleção.
3. Entre em Campanha e faça toques pressionados nos lados ou arraste o joystick para esquerda/direita conforme o modo. Escute a direção pelo sinal de inclinação registrado, confirme retorno a zero enquanto sem comando e teste teclado. Confira radar.
4. Rode brave-pilotagem.cjs em Brave gráfico com Playwright, QA_URL, QA_DIR, QA_CHROMIUM. O teste lê telemetria existente; não injeta estado ou inimigos.
Referência: https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107
