# DEFCON-1 — Reformulação: Sinal de Ruptura
**Maestro.** Base publicada b10c71f; preservar controles, câmera, inércia, checkpoints, progressão e identidade minimalista. 3D na apresentação, combate no mesmo plano, sem trocar o motor. Chave defcon1:reformulacao:sinal-de-ruptura; PR #3 já cobre checkpoint e mensageiro: não duplicar.

## Lote 1 — Porta de entrada
Aviso de ruptura antecipado e marcador de direção; uma mensagem por chegada agrupada. Funil com profundidade e silhueta da nave emergindo sem alterar colisões/cadência. Verificar aviso antes de dano e opção de efeitos reduzidos. Primeiro passo: entradas hostis comuns; cobrir entradas especiais por modo depois.

## Lote 2 — Seis naves hostis
| Nível | Casco | Arma | Navegação |
|---|---|---|---|
| 1 | Sonda | pulsos únicos | aproxima em arco |
| 2 | Agulha | rajada estreita | investe e abre para a lateral |
| 3 | Manta | leque de três | circula e cruza por trás |
| 4 | Ferrão | projétil curvo limitado | mantém distância e reposiciona |
| 5 | Prisma | feixe anunciado | cruza a rota e trava o rumo antes do disparo |
| 6 | Bastião de Ruptura | salvas alternadas e núcleo exposto | lidera escolta e vira devagar |

Mesma sequência nos modos de combate, cadência apropriada a cada um. Duelo escala o rival, não vira enxame. Voo livre mantém escolha de combate. Armas e contornos reconhecíveis antes do primeiro ataque; inimigo que já está na tela não muda de vida escondido. QA por arquétipo e por modo.

## Lote 3 — Campanha e planetas
O cargueiro da Terra capta uma ruptura. Cada escalada é uma resposta do comando inimigo: ao derrubar X naves do nível atual, avise “Detectaram nossa defesa. [classe] a caminho”, antes de iniciar novas chegadas. Proposta inicial de ajuste 6/8/10/12/14/16. Não contar abates herdados de níveis anteriores. Após o sexto, mostre “Assinatura da nave-mãe confirmada”, indique rumo e dê tempo de manobra. Preservar condições de sobrevivência, checkpoints e desfecho até passar a campanha completa.
Tirar navegação/seleção por planetas; manter planetas em todos os modos no espaço de fundo, com paralaxe e sem virar objetivo obrigatório. Validar saves e rotas antigas.

## Lote 4 — Íris, aliadas e 3D
Aliadas da mesma família visual da nave do jogador: casco parecido, marca nas asas, propulsores menos intensos e silhueta secundária; não depender de cor. HUD da Íris: mira e centro livres, abates do nível no topo, radar indica a entrada e alerta curto some; escudo e casco juntos. Texto e direção legíveis sem som.
Arte: volume 3D com luz concentrada em motores, bordas e núcleo; material escuro preserva silhuetas. Nuvens/planetas em profundidade sem tornar a pista ilegível. Comparar frame p95, detalhes e contraste móvel em cenários iguais; não maquiar resultado reduzindo efeitos aprovados.
Íris usa [Sektori (2025)](https://store.steampowered.com/app/2105620/) como referência de cadência audiovisual e [revisão de acessibilidade em jogos (2025)](https://link.springer.com/article/10.1007/s10209-025-01231-5) para interface limpa e pistas em mais de um canal. Sem copiar artes.
