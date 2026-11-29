# Fachadas de Torres e Calabouços — Lab

## Pré-visualizações

- [As nove Torres](previews/torres.webp)
- [Os nove Calabouços](previews/calaboucos.webp)
- [Ovo T3 de Halloween](previews/ovos-t3.webp)

As artes estão em PNG individual de alta resolução, com alfa transparente. Cada fachada foi refinada como imagem própria — não é só um recorte ampliado do atlas inicial. Os nomes correspondem aos IDs de `regiao1-torres-regras.js` e `regiao1-calaboucos-regras.js`.

## Torres (9)

Em `assets/confusion/interface/expansao1/fachadas/torres/`: `chama.png`, `mare.png`, `raiz.png`, `rocha.png`, `aurora.png`, `umbra.png`, `geada.png`, `draco.png` e `eterea.png`.

## Calabouços (9)

Em `assets/confusion/interface/expansao1/fachadas/calaboucos/`: `forja-rubra.png`, `gruta-mares.png`, `bosque-cativo.png`, `mina-profunda.png`, `templo-alvorecer.png`, `cripta-velada.png`, `pico-glacial.png`, `arena-draconica.png` e `santuario-arcano.png`.

## Evento Halloween

Foi incluído o ovo T3 de Halloween em `assets/confusion/interface/feedback-rodada/eventos/ovos-individuais/halloween/t3.png`. Esta entrega cobre Halloween; os ovos de Natal, Ano Novo e Páscoa não fazem parte deste lote.

Os ovos de dinossauro já entregues no Passe Dinossauros permanecem no lote próprio. Ícones de loot e doces e banners de cadência já existiam na Lab e não foram duplicados.

## Estado e validação

- Os PNGs individuais foram inspecionados: dimensões altas, canal alfa presente e fundo externo transparente.
- `npm test`: 461 testes JavaScript e 75 Python passaram (0 falhas) na base Lab `876d8ff`.
- Não rodei E2E: nenhuma tela ou arquivo de runtime foi alterado, e estes ativos ainda não estão conectados ao jogo.
- Nenhuma integração visual, merge ou publicação foi feita. As artes estão abertas para revisão no PR contra a lab.
