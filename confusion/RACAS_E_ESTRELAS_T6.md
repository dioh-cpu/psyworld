# Raças, Fusão e Estrelas T6

A raça categoriza a fusão; não concede vantagem/desvantagem de combate e não
reescreve elementos ou saves. Espécies novas podem definir `raca` de catálogo
em `species.js`. Não inferir raça pelo elemento, banner de origem, nome ou arte.

- Fauna: as linhagens oficiais de Brasinha, Gotalume e Sementil. Vaelirion
  mantém Água/Dragão como elementos e é Fauna nesta categorização.
- Dinossauro: as espécies e formas do catálogo de Dinossauros, inclusive as
  de elemento Dragão e Fada. Nebulimperatriz é da raça Fada.
- Espécies ainda não classificadas ficam sem raça definida. Para ampliar a
  prévia sem assumir classificação, fechar o mapeamento do Permanente e
  registrar os novos Dragões/Robôs no catálogo por espécie.

## Prévia sem alteração do fluxo padrão

Na rota oficial da Lab, acrescente `&testeLocal=1&fusaoRacas=1` e abra
**Torres → Fusão**. A sessão descartável permite combinar quatro Oníricos
livres da mesma raça (elementos podem diferir). A lista de resultados oferece
só a mesma raça. Oníricos sem classificação aparecem com motivo de bloqueio.
A seleção e as proteções, o custo, o tier normal e as rolagens existentes não
mudaram. Sem os dois parâmetros, a fusão atual por elemento continua.

## Regra de evolução T6

A Ficha exige cópia do mesmo Onírico e do mesmo tier desde a primeira subida.
Até 5★ a quantidade mínima é uma por avanço; depois, segue a curva de cópias
existente onde já definida. A partir de 12★ não há custo aprovado para avançar,
então a ação segue bloqueada. A cópia não pode estar em formação ou com
relíquia equipada. Fragmentos Míticos não servem de atalho para T6; saldo e
prêmios antigos do banner foram preservados até definição do destino deles.
A Torre de Estrelas segue usando fragmentos T1–T5 sem mudança de custo.

Reversão: reverta apenas o commit na `lab`. Não há migração de saves.
