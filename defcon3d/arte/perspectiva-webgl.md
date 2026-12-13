# Diretriz de câmera · DEFCON-1 3D
Fontes estudadas antes de alterar:
- [Three.js: PerspectiveCamera](https://threejs.org/docs/pages/PerspectiveCamera.html) e [Cameras](https://threejs.org/manual/pages/cameras.html) explicam posição real, campo vertical, relação de aspecto e áreas recortadas.
- [MDN: Model, view, projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection): objeto, ponto de vista e projeção são transformações separadas. Profundidade deve renderizar superfícies que se ocultam no espaço.
- [Blender 5.0: Perspective / Orthographic](https://docs.blender.org/manual/en/5.0/editors/3dview/navigate/projections.html): ortográfica para planta de modelagem; perspectiva para leitura em voo.
- [Android Developers: Design para telas grandes](https://developer.android.com/games/develop/multiplatform/letterboxing?hl=pt-br): adaptar campo ao formato sem esticar a imagem, manter área jogável e comandos seguros.

## Tradução para o jogo
A Base tem orientação fixa no mundo. Suas faces variam com o ponto de vista e com a oclusão normal do WebGL. Em partida, a câmera acompanha por posição, sem orbitar o cenário ou copiar o giro da nave. O campo de visão começa moderado e é constante durante a partida em uma resolução; a exceção é ajustar ao trocar proporção de tela para não distorcer. Não simular ângulo rotacionando malhas que deveriam estar estacionárias.
A nave muda de rumo por comando. Inclina no eixo longitudinal com a taxa de curva e volta ao neutro suavemente ao cessar; sem inclinação em linha reta, câmera sem rolagem. Para conforto, limitar a inclinação, sem câmera inclinada e com movimento reduzido opcional.
A oficina pode inspecionar vistas a pedido, mas não auto-gira e não substitui uma prova de voo. Aceite: câmera se desloca com input, no mesmo quadro a relação espacial entre jogador/Base muda sem a Base girar; curva real desloca e inclina a nave; ao soltar, ela conserva rumo e estabiliza inclinação. Obter antes/depois em tela horizontal no navegador. Testes numéricos e frames não substituem playtest.

## Lote 016: vista superior em combate
A direção mais recente pede leitura de cima com um toque de perspectiva. A câmera de voo agora mira a cerca de 11° da vertical (antes, 54°), sempre para o mesmo rumo, sem virar com a nave. A altura e o ponto de mira foram ajustados em conjunto: duas primeiras tentativas falharam no enquadramento de extremos da Base e da ruptura. O teste exige enquadramento e paralaxe de uma face elevada; o teste de toque verifica curva, soltura, Base estável e sem mudança de lente. Menu e hangar conservam as próprias câmeras. Capturas da abertura em 800 × 360 em evidencia/camera-016; não equivalem a aprovação da arte ou teste em celular físico.
