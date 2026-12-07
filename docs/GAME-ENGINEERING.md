# Caderno de engenharia e direção · DEFCON1

Leia com [Governança](DEFCON1-GOVERNANCA.md). Estes são papéis de revisão e critérios de execução, não alegações de que agentes externos foram reiniciados. Não tocar nas credenciais, preços, repos ou configurações que não pertençam ao trabalho ativo.

## Como evitar tarefas duplicadas
- Maestro identifica o mesmo trabalho pela chave `projeto:componente:resultado`, independentemente de título de chat. Um dono por chave; registre SHA-base, checkout, evidência, situação e sucessor antes de passar a tarefa. Resposta vazia ou interrompida retoma o mesmo dono; não clonar em outro chat sem confirmar que o anterior está parado e transferir a posse explicitamente.
- A tarefa do Dot `defcon1:audio:disparo-mix` é distinta de `defcon1:asteroides:laser-preditivo`. Não redistribua áudio do primeiro lote a outro executor. Vórtice é um candidato separado e não deve ocupar o checkout de áudio nem o de pedras. Antes da publicação, compare commit, diff e SHA em produção; não reaplique o que já está presente.
- Lote de duas mudanças comprovadas, não dois arquivos. Não usar mudança cosmética só para completar lote. Se uma falhar, retenha-a, prove correção e valide o conjunto em partida, no mudo e offline quando pertinente. Preserve hangar, rastro, vitória/derrota e transferência por menu.

## Exemplos observáveis e testes
| Papel | Referência pública | O que aprender, sem copiar | Prova no DEFCON1 |
| --- | --- | --- | --- |
| Áudio e ritmo | [Sektori, trailer oficial](https://www.youtube.com/watch?v=yGWsLyZ0KPU) | O andamento sustenta a intensidade, mas tiros e alertas precisam de espaço próprio | Ouvir A/B com volume equiparado, disparo único, rajada e escudo sob música; medir pico, vozes e tempo de cauda |
| Mecânica e ritmo de combate | [Nova Drift, trailer e página do estúdio](https://store.steampowered.com/app/858210/) | Equipamentos mudam decisões de pilotagem e têm efeitos perceptíveis no mesmo ciclo | Fazer uma escolha e verificar se muda como a nave entra, desvia ou sai do combate; não aumentar números só por aumentar |
| Arte, clareza e orçamento | [PewPew Live, página do autor](https://store.steampowered.com/app/2074980/PewPew_Live/) | Silhueta, contraste local e sinais rápidos importam mais que partículas em toda a tela | Captura a 100% em desktop e toque; distinguir nave, tiro hostil, pedra colidível e fundo; comparar p95 na mesma cena |
| Música, cenas e campanha | [ZeroRanger, trailer e trilha oficiais](https://store.steampowered.com/app/809020/ZeroRanger/) | Motivos reaparecem na hora certa; silêncio/contraste ajudam quando o jogador precisa entender a cena | Testar 30 s no menu, abertura de combate e derrota: trilha não mascara sinal prioritário nem interrompe todo o ritmo |
| Economia | [Nova Drift](https://store.steampowered.com/app/858210/) e [Sektori](https://store.steampowered.com/app/2105620/) | Produto e trilha podem ter valor separado; não prender a qualidade básica a compras | Antes de ofertar Plus, validar diversão grátis, clareza do benefício, preço real e justiça. Nada de pay-to-win ou preço implementado por esta referência |

## Melhoria contínua
Quando Daniel rejeitar uma entrega, transforme o motivo em um teste reproduzível antes da próxima proposta. O “disparo anos 80” vira: não usar glissando senoidal evidente como elemento principal; preferir ataque rápido, ruído modelado e corpo; repetir em rajada efetiva com a trilha ligada. Medição elétrica é teste técnico; avaliação do timbre exige escuta. Use o mesmo princípio para “parece uma bactéria” (sem aros decorativos em volta do casco) e “travou” (tempo de quadro em condições iguais, sem apagar arte). Sempre registrar diferença, evidência e limitação.

