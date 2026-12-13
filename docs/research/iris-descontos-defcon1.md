# Íris → Maestro | 100 ofertas e estudos para descontos no DEFCON-1
**Coleta:** 12/12/2026 às 23h05 BRT, Steam Brasil, em reais. Primeiros 25 anúncios pagos e deduplicados elegíveis em cada uma das quatro famílias de busca (cosméticos, armas, apoio/deluxe, espacial), lançados em 2025–26. Os grupos são termos de busca, não gêneros; “espacial” inclui outros DLCs associados a naves. [Planilha das ofertas](iris-ofertas-steam-br.csv) e [código de coleta](coletar-ofertas-steam.py). Há 100 IDs únicos de produto, não 100 jogos distintos. É uma amostra de conveniência do PC numa única data, sem volumes de compra e sem histórico. Não representa o mobile, o Brasil todo nem todas as promoções.

| Família | Ofertas | Com desconto | Preço final mediano |
|---|---:|---:|---:|
| Cosméticos | 25 | 2 | R$ 17,90 |
| Armas | 25 | 3 | R$ 20,49 |
| Apoio/deluxe | 25 | 6 | R$ 17,99 |
| Espacial | 25 | 5 | R$ 26,49 |

16 das 100 estavam em promoção. Mediana **entre as 16**: 20%, que também foi a faixa mais frequente (9 de 16). Exemplos: [ASTRONEER, pacote cosmético](https://store.steampowered.com/app/4144820/), de R$ 26,49 por R$ 21,19 na coleta; [Taskbar Hero, pacote de apoio](https://store.steampowered.com/app/4427390/), 25% na coleta. Estes preços são observações, não recomendações nem ofertas ainda vigentes.

## Estudos e o que eles autorizam dizer
- [Oliveira, UnB, 2026](https://www.repositorio.unb.br/handle/10482/57674): dissertação com cerca de 90 mil compras de jogos na Steam; a demanda do multiplayer reagiu mais a preço do que a do single-player. Não era estudo de skins ou de DEFCON-1; não usar as elasticidades como previsão.
- [Barrafrem e Tinghög, 2025](https://link.springer.com/article/10.1007/s10603-025-09607-z): experimento pré-registrado com 500 participantes no Reino Unido; ver o menor preço anterior reduziu a intenção diante de referências infladas. Não mediu venda de cosméticos. Usar preço de referência verificável.
- [Garas et al., 2026](https://kuelpmann.org/papers/when-decoys-fail/): trabalho pré-registrado com 435 participantes em escolhas incentivadas, imitando uma loja de jogos. Uma terceira edição “isca” não aumentou a escolha da edição pretendida na amostra completa. Preferir opções que tenham valor próprio.
- [CMTX-Q, 2025](https://www.sciencedirect.com/science/article/pii/S2451958825001150): estudos de motivação para microtransações cosméticas; contexto do jogo altera as motivações. A primeira vitrine deve testar identificação com a nave, não presumir conversão.
- [Google Play Billing](https://developer.android.com/google/play/billing/one-time-product-multi-purchase-options-offers?hl=pt-BR) admite preço e oferta de compra única por catálogo/região; [Steamworks](https://partner.steamgames.com/doc/store/application/bundles?l=brazilian) documenta pacotes que descontam apenas itens que faltam. São mecanismos, não prova de venda.

## Decisão proposta e critério de teste
Aposta 1: pintura + rastro; aposta 2: acabamento de arma; pacote combina os dois. O piloto vê o ganho antes de qualquer compra. Teste controlado sem cobrança: mesma base e posição de oferta, comparar desconto de 15% contra 20%; preço final em R$, quanto economiza em R$ e percentagem. Nenhuma promessa de porcentagem ótima. Ao integrar venda de verdade: medir receita líquida por pessoa exposta, conversão, reembolso e satisfação; intenção no protótipo e venda não são a mesma coisa. Somente mostre preço “de” se a referência for praticada ou a soma observável dos itens avulsos. Não cobrar de novo item já comprado; sem contagem regressiva falsa, vantagem comprada ou pagamento ativo na demonstração.
