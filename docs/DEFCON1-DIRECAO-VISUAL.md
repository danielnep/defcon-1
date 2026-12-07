# DEFCON1 — direção visual e ordem de execução

## Prioridade 1: leitura e identidade
- Testar a abertura, menu, Hangar, Voo Livre e combate no navegador de PC; repetir o essencial em viewport móvel. Uma viewport móvel não é medição em celular físico.
- Preservar o caça minimalista, bico marcado, traseira suave, dois motores e rastro curto na posição real dos bocais. Terra pequena, inclinada e atrás das rochas. Estrelas brancas, azuis e roxas em planos, rochas angulares com variedade de forma e cor, escudo como película curta sem aros permanentes. Gravidade por ondulação, sem fumaça.
- Distinguir a leitura de impacto em pedra, metal, escudo, casco e quebra mineral. Usar efeitos ricos, mas localizados, rápidos e sem apagar a próxima ameaça. Investigar travamentos com tempos de quadro e simulação, não presumir regressão por quantidade de partículas.
- Referências de leitura (não copiar produção artística): Space Shooter – Galaxy Attack e Bullet Hell Monday, ambos com 4,8 na ficha Play consultada. Escala e economia não definem os requisitos deste jogo.

## Prioridade 2: suspense
- Trilha inicial original, de inspiração clássica, com pulsação espaçada, graves e cordas discretas. Alertas e tiros precisam continuar legíveis. Não reaproveitar o disparo retro rejeitado.

## Prioridade 3: origem e ataque
- Campanha abre na base aliada que defende a Terra. Estrutura quadrada com hangar aberto, 2,5D discreto em plano abaixo do caça, sem prender controle ou colisão no cenário. Ela recebe ataques reais e lança outros caças defensores. É distinta do Transportador de Assalto liberado pelo corredor.
- Segundo lote: nave grande inimiga atacável, com variantes de silhueta, cor e efeitos. Quando o jogador acerta a nave, libera um vespeiro de caças que entram e perseguem em alas, sem sobrepor cascos. É possível atacar a nave ou seus caças.

## Entrega
Dot executa pessoalmente e não reabre chats arquivados. Publicar na VPS em lotes de três mudanças completas, após testes e verificação do endereço público. Relatar separadamente evidência e pendências. Preservar web sem APK/Drive até novo pedido.

## Os quatro modos
- Cargueiro orbital azul, branco e cinza em todos os modos. Em Campanha/Infinito atua como defesa; em Duelo/Voo Livre não interfere no combate nem cria inimigos. O Vespeiro pode ser enfrentado nos três modos de combate (no Duelo é um alvo lateral opcional, não substitui o rival).
- Microrregiões de navegação mantêm posição durante a partida e variam por mapa. Três fenômenos: buraco negro com núcleo, distorção ampla e lente de projéteis. Sem névoa ou halo do antigo campo. A abertura permanece livre de núcleos.
- Tiros mais responsivos sem alinhar a nave por você; manter inércia e tiro frontal, reduzir antecipação excessiva do inimigo e tornar preparação visível. Testar em sessão mais longa, além de cenas isoladas.

## Cargueiros em planos distintos
- Usar cascos de grande escala, com malha 2,5D e faces ordenadas por profundidade. O cargueiro aliado tem hangar rebaixado, placas azul, branco e cinza e não bloqueia o voo do jogador. O inimigo tem formas próprias e sinais de baia aberta.
- Vespeiros blindados resistem a rajadas e têm proteção extra contra pulso. Em vez de sumir após a primeira leva, lançam sucessivas alas espaçadas. A regra mais recente substitui o segundo Vespeiro: existem só dois cascos capitais visíveis, um aliado e um inimigo. Os caças e naves médias permanecem 2D, com saída em profundidade. A vista orbital (O) mostra Terra, posições relativas e as rotas de lançamento. As levas se dividem entre atacar o cargueiro aliado e interceptar o jogador.

## Abertura, hangar e escuta
- O navegador só inicia som após a interação; não force autoplay. O tema clássico de suspense começa no menu ou hangar, baixa na transição e dá espaço ao tema de combate. A decolagem tem uma frase breve própria.
- Controles separados em Ajustes para trilha e efeitos, mais o mudo geral. As preferências ficam no aparelho. Não reagendar rampas idênticas em todos os frames.
- Pedra, metal, laser mineral e tiros hostis têm assinaturas próprias e curtas; avisos de reforço e dano na base não fazem parte da trilha. A implosão é curta e contida, sem estrondo nem duplicação de impacto fatal. O disparo do jogador mantém o PCM já publicado.
- Capturar saída do barramento no navegador, validar mudo e offline. Medição de sinal não substitui avaliação auditiva de timbre no aparelho do jogador.

## Diagnóstico e Hangar
- O painel opcional de Ajustes usa apenas a memória da sessão. Mostra resolução, caminho do céu (WebGL ou 2D), cadência de quadros e custo observado no JavaScript. Não mede temperatura, utilização da GPU nem envia dados.
- O Hangar desenha cenário, grade, plataforma e legendas numa camada estática por seleção. O halo é armazenado por cor e a nave da vitrine anima a até 30 fps; não muda resolução, textura, pilotagem, nem limite de quadros do combate.
