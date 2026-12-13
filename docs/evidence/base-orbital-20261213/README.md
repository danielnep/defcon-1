# Base Orbital terra

O antigo cargueiro adquiriu dois hangares de lançamento, com defesa e ataque, e uma história inicial que não revela a origem inimiga. O jogador parte da estação; as alas decolam separadamente mesmo se ele já estiver voando longe. O clássico conserva seu checkpoint, o princípio da campanha e a mesma geometria de colisão.

A estação usa malha tridimensional única, projeção de perspectiva pelo rumo visto do piloto, faces ocultas e alturas diferentes. O enquadramento abre perto da Base sem deslocar a nave do centro. O teste com toque emulado usou o controle para contornar a estação e registrou frente, lateral e traseira. A cena roda no compositor Canvas existente; não houve migração de todo o jogo para WebGL.

QA reprovou a primeira prova de decolagem natural: a segunda ala não saía depois que o piloto se afastava. Inteligência separou a regra da reforma e o reteste registrou as duas saídas distintas. A perspectiva também passou por outro enquadramento depois de a primeira captura cortar as faces.
