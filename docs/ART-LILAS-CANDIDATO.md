# Candidato visual lilás — 08/12/2026

Chave: defcon1:arte:kit-lilas. Base 8a13690b3a15fa0fc0f3370b7dac528cd5e7ef05. Branch isolada; sem publicação. Dono desta etapa: May, integração visual. Kit local independente de 99 imagens (16 naves, 13 cenário, 6 texturas VFX e 64 quadros). Terra, Lua, paralaxe, mecânicas, saves, câmera e áudio existentes preservados.

A primeira ligação ao motor é somente Vanguarda em variante arco: renderização vetorial síncrona, sem dependência de rede e sem criar uma segunda engine. A âncora do motor foi ajustada na arte de runtime para coincidir com a saída atual do propulsor (-1, ±0.27); a variante delta mantém desenho anterior. Demais classes estão definidas no módulo, mas ainda não são usadas. VFX ainda não conectados; integrar nos módulos de origem, não sobrepor efeitos duplicados. Não declarar playtest ou aceite sem execução.

QA pendente: regressão de hangar, escala 28px, dois rastros, escudo localizado, impacto e morte, toque/retrato/paisagem, FPS/frame-time e offline. Revisar a integração com o Dot antes de mesclar.