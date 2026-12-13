# DEFCON-1: janela de esquiva da Nêmesis

No primeiro ensaio da campanha inteira em navegador com toque, a partida percorreu os seis escalões e chegou à Nêmesis. Terminou derrotada após 78 abates, com 6min36s de voo e sem injetar dano. Ao investigar, o QA reproduziu um defeito real: o laser da reforma não fixava o rumo antes do disparo, pois o chefe novo não usava o estado da missão clássica.

A correção devolve ao jogador os mesmos 0,4 s entre a mira fixa e o disparo da Nêmesis clássica. A linha passa de tracejada para contínua, com o aviso sonoro existente. O dano do feixe, os números de vida e as configurações dos outros modos não mudam.

Testes separados:
- teste de motor reproduz a falha e compara a Nêmesis clássica, reforma e o comandante do modo Infinito;
- navegador testa o aviso visível e janela pelo cenário de integração, com condições de chegada preparadas;
- ensaio com checkpoint anterior à Nêmesis usa só entradas do navegador após a retomada. Há um segundo ensaio do zero, separado; não é teste em aparelho físico.

No checkpoint de teste: Nêmesis derrotada em 73,7 s por entradas de toque, seis esquivas registradas, zero erro JS. O propósito deste ensaio é isolar o boss, não alegar que a campanha completa foi vencida.
