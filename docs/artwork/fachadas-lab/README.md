# Fachadas de Torres e Calabouços — amostra Lab

Arte em PNG com canal alfa, separada dos atlas de origem. Os nomes dos arquivos usam os IDs definidos em `regiao1-torres-regras.js` e `regiao1-calaboucos-regras.js`.

## Torres (9)

Arquivos em `assets/confusion/interface/expansao1/fachadas/torres/`: `chama.png`, `mare.png`, `raiz.png`, `rocha.png`, `aurora.png`, `umbra.png`, `geada.png`, `draco.png`, `eterea.png`.

## Calabouços (9)

Arquivos em `assets/confusion/interface/expansao1/fachadas/calaboucos/`: `forja-rubra.png`, `gruta-mares.png`, `bosque-cativo.png`, `mina-profunda.png`, `templo-alvorecer.png`, `cripta-velada.png`, `pico-glacial.png`, `arena-draconica.png`, `santuario-arcano.png`.

## Ovos T3 que faltavam

No padrão existente de ovos individuais: `assets/confusion/interface/feedback-rodada/eventos/ovos-individuais/<tema>/t3.png` para `halloween`, `natal`, `ano-novo` e `pascoa`.

## Fontes e validação

Os PNGs individuais mantêm transparência real e a resolução original do atlas; não foram ligados a telas nem alterados arquivos de runtime. São ativos para revisão e integração na Lab.

Os ícones de loot e doces e os banners de cadência já existiam na Lab; não foram duplicados.

## Verificações

- `npm test`: 461 testes JavaScript e 75 Python passaram (0 falhas) na branch de arte sobre a Lab `876d8ff`.
- Não rodei E2E: os arquivos ainda não são referenciados pelo runtime e nenhuma tela foi alterada neste PR.
- PNGs conferidos com canal alfa e abertura individual; esta entrega pede revisão visual antes de qualquer integração.
