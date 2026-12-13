# DEFCON-1 — retomada da campanha de teste

- A rota da reforma grava num único slot local exclusivo. O clássico, o armazenamento na nuvem e a carteira não são modificados. O menu distingue Retomar de Começar do zero.
- O slot mantém nave, dificuldade, reserva, casco, escudo, pontos e contadores dos seis escalões. Restaurar reinicia o combate da onda, sem reconstruir posições de inimigos nem transferir XP, inventário ou troféus para o clássico. A nave-mãe volta como novo confronto; vencer ou morrer limpa o slot.
- Se a aba for fechada durante o rádio de transição, o alerta e o tempo de manobra são repetidos antes de introduzir o novo escalão.
- QA reprovou uma alteração na condição compartilhada do aviso de abertura. Backend voltou a isolar a condição da restauração apenas na reforma. A verificação clássica continuou ativa; o browser reabriu a missão no segundo escalão com seis abates, sem tocar no save clássico.

Há duas provas diferentes: uma sessão em navegador com toque que realmente movimenta e deixa o próprio jogo aplicar ataques e dano, e um cenário automatizado que induz a contagem e a vitória para testar condições de integração. Nenhuma delas é teste em aparelho físico. Sem publicação nesta revisão.

No voo de toque emulado, seis abates em 33,98 segundos de jogo, sem dano ou eventos injetados e sem erros JS. O teste para após a primeira onda. Os seis escalões até a vitória foram cobertos pelo cenário automatizado separado.
