# Progressão contínua e guia de voo — 08/12/2026

Base pública: 8a13690. Candidato isolado, sem alteração da publicação.
- Setores avançam no mesmo update; sem escolha obrigatória nem melhoria de setor arbitrária.
- Abates e desvios mantêm XP histórico; a tecnologia coletada de naves abatidas rende 1 XP adicional. Plasma recolhido na exploração e minério extraído por laser do jogador entram no saldo do hangar, não no XP. Objetivos mantêm recompensa de plasma.
- Minério: uma entrega por rocha quebrada com laser do jogador; 1–5 unidades por tamanho. Reparos, escudo, energia, resfriamento e capacitores preservam seus efeitos e origens. Nova paleta/forma para tecnologia, plasma e minério no renderizador existente.
- Indicador compacto de próxima evolução com XP e tempo restante real, à esquerda, abaixo do objetivo.
- Guia de tela voluntário, acessível pelo manual: quatro passos no menu e até oito durante o voo conforme elementos disponíveis. Cortina quase opaca, recorte transparente, posicionamento adaptativo e saída por botão ou Escape. Pausa somente após solicitação explícita do guia, sem bloquear a progressão automática.
- Mantidos os requisitos temporais dos marcos, saves/checkpoints e ritmo de XP anterior. Calibração de mineração e distribuição de recursos sujeita a playtest longo.

## Evidência
306 testes unitários/integração e smoke da aplicação aprovados. Navegador real via Chromium: 1366×768, 390×844 e 844×390; 12 etapas de guia por resolução, sem erros JS ou sobreposição do recorte com cartão; coleta tecnológica, HUD visível, transição de setor sem modal e retomada do voo verificadas. Capturas e logs em /srv/defcon-qa/identity-v1. Sem dispositivo Android conectado; não houve homologação física do APK. Não inclui reformulação completa da identidade visual, menu ou câmera.
