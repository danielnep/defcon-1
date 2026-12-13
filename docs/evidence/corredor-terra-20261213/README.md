# Redemoinho Terra–Base

O redemoinho não causa dano: a nave atravessa a garganta, ainda pode ser abatida pelo piloto ou pelos aliados, e percorre a descida durante 3,6 segundos. Se sobreviver, atinge a Terra e consome um dos três segmentos. Na terceira brecha, a missão termina mesmo quando o jogador tem casco. Sem pontuação automática pelo vazamento. O salvamento separado não repõe danos sofridos.

O primeiro teste reproduziu um defeito: um invasor fora do campo de visão era descartado por distância antes de chegar. O invasor em descida agora permanece na simulação até ser abatido ou atingir o planeta.

O navegador em paisagem confirmou o impacto, os três danos, a mensagem específica de derrota e a limpeza do checkpoint. O teste de vazamento usa um cenário com invasores posicionados e sem intervenção da ala, mas não injeta dano nem simula a derrota. A interceptação antes da Terra, a ausência de débito de pontos por impacto e o salvamento também têm verificações no motor. Não é uma prova da campanha inteira com a nova mecânica nem de celular físico.
