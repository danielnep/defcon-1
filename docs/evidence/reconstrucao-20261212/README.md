# DEFCON-1 — lote da reconstrução

**Candidata web isolada, não produção.** A rota de teste usa `?reforma=1`. O progresso da reforma é temporário e deliberadamente não grava no perfil existente. A vitrine demonstra cosméticos e a economia de um pacote; não cobra, não executa anúncio e não dá vantagem de combate.

| Papel | Entrega e critério do lote |
|---|---|
| Maestro | Base estável preservada; a reforma fica em branch, sem alteração no servidor público. |
| Íris / Produto | Direção visual do HUD e pesquisa de 100 listagens do Google Play BR. As listagens indicam formatos adotados, não revelam vendas reais. |
| Designer / História / Balanceamento | Sinal de ruptura, seis escalões com contagem própria, alerta pela rádio antes dos reforços e confronto com Nêmesis. Campanha 6/8/10/12/14/16; Infinito sem mudar as naves vivas; Duelo de seis rivais; Voo Livre sem combate obrigatório. |
| Renderização / Integrador Visual | Funil de ruptura, cascos com volume projetado no Canvas, aliados com marcas e luminosidade secundárias e planetas de cenário. Não houve troca de motor nem reconstrução integral em WebGL. |
| UI/UX | Menu e hangar separados da partida, equipagem por casco, vitrine de demonstração. O HUD deixa rádio, radar e nível em zonas diferentes. |
| Economia | Dois visuais e um pacote como direção de produto. Valores são exemplos; anúncios recompensados e compras reais não ativados. |
| QA | Testes do jogo, smoke do app, navegador com toque emulado 360×640 e desktop 1280×720. Um cenário automatizado provoca os abates e o último dano para validar a sequência até a vitória; não equivale a uma campanha jogada manualmente. |

**Devolutivas.** O teste integrado do hangar encontrou colisão entre os vínculos de clique da vitrine e os demais controles no DOM simulado; UI/UX isolou os seletores e manteve a validação de nave equipada. O HUD ainda mostrava fases da campanha clássica concorrendo com o alerta; a revisão separou as zonas e adicionou teste geométrico de sobreposição. O primeiro cenário de vitória injetava dano entre quadros e perdia o evento; o cenário foi refeito para aplicar dano durante o quadro do jogo, como em combate. A regra do combate também passou a bloquear a aparição do antigo chefe por tempo na nova campanha e a exigir dano final do piloto.

**Ainda não aprovado para substituir a versão publicada:** campanha completa jogada sem atalhos em aparelho real, ajuste fino de dificuldade, caminhos especiais de entrada e integração da progressão/saves. Vitrine aprovada só como demonstração, não compra real. Este lote não inicia Lesmeca.

Repetição: `node --test tests/*.test.mjs`, `node tests/app-smoke.mjs`. Para o navegador, rode `node tests/defcon-reform-browser.cjs` com Playwright instalado e, se necessário, `QA_CHROMIUM` apontando para o binário. `QA_SCREENSHOTS` seleciona o destino das imagens.

Pilotagem sem atalhos: 10,2 segundos no navegador 390×720, duas curvas opostas e impulso; não houve abate nesse ensaio.
