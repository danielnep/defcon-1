# Campanha desde o início no Cadete

A primeira execução atravessou todas as seis classes e chegou à Nêmesis sem alterar o estado da partida. Não foi uma vitória comprovada: o roteiro de teste aguardou um botão que ficou desabilitado durante a recarga e estourou o prazo do navegador.

O roteiro foi corrigido para verificar o botão, limitar a espera por um toque e deixar a partida continuar. O teste escolhe Cadete e reserva pela interface e usa somente toque emulado para pilotar. A leitura de estado serve para decidir o toque e registrar evidência; não dá dano, itens nem altera o jogo.

A correção é do roteiro de QA, sem mudança no jogo publicado.

Reteste completo: seis níveis e vitória sobre Nêmesis. Em Cadete com reserva, 86 abates em 6min23s; zero erro JS. Toque emulado, não aparelho físico.
