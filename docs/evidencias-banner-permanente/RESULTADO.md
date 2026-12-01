# Retratos do Banner Permanente

Escopo restrito ao Banner Permanente (Adventurer). Nenhuma arte ou regra de Halloween foi alterada.

## Fontes e integração

- `codex/banner-permanente-animacoes` (`d44cdca3`): 19 vistas frontais confirmadas no README da branch; copiei cada PNG byte a byte para o caminho já usado por `ARTE_DA_ESPECIE`.
- `bia/retratos-oniricos` (`fb240b13`): arte atualizada de quatro patas do Gotalume, no caminho já usado por `ARTE_DA_ESPECIE`.
- `regiao1-expansao.js`: o helper `arteBannerInv` faz Cobrabúfalo e Tatuveludo usarem as novas vistas no palco, no elenco e nos cards de resultado; mantém o resolver compartilhado do Refúgio inalterado.

| Onírico | Forma | Arquivo de arte usado pelo Banner |
|---|---:|---|
| Âmbarasa | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/ambarasa/02.png` |
| Bronzelo | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/bronzelo/02.png` |
| Calquélon | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/calquelon/02.png` |
| Cobrabúfalo | 2 | `assets/confusion/interface/estrategia/reinos/01/oniricos/cobrabufalo/02.png` |
| Colmeiro | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/colmeiro/02.png` |
| Falesário | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/falesario/02.png` |
| Florivel | 3 | `assets/confusion/interface/estrategia/reinos/existentes/brotavel/03-florivel.png` |
| Ignaraz | 3 | `assets/confusion/interface/estrategia/reinos/existentes/ignavor/03-ignaraz.png` |
| Ignavor | 2 | `assets/monsters/ignavor/sprite-front.png` |
| Latonhorn | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/latonhorn/02.png` |
| Lavândria | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/lavandria/02.png` |
| Melifalcão | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/melifalcao/02.png` |
| Tatuveludo | 2 | `assets/confusion/interface/estrategia/reinos/01/oniricos/tatuveludo/02.png` |
| Trovoresta | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/trovoresta/02.png` |
| Vaelirion | 3 | `assets/confusion/interface/estrategia/reinos/existentes/vaelith/03-vaelirion.png` |
| Ventassol | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/ventassol/02.png` |
| Vesprata | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/vesprata/02.png` |
| Voltabelha | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/voltabelha/02.png` |
| Zunifaísca | 2 | `assets/confusion/interface/estrategia/reinos/02/oniricos/zunifaisca/02.png` |

Os três iniciais continuam no catálogo do Banner: Brasinha → `.../ignavor/01-brasinha.png`, Gotalume → `.../vaelith/01-gotalume.png` (arte atualizada), Sementil → `.../brotavel/01-sementil.png`. Brasinha e Sementil não tinham novas vistas frontais confirmadas nas branches consultadas; preservei as artes atuais.

Também conferi `codex/lote-animacoes-2026-11-28`: a branch guarda vídeos MP4 brutos e marca várias identidades como prováveis ou a confirmar. Não usei esses vídeos para inferir retratos. Fanalino, Cervomusgo, Xistolim e Cerifogo continuam com suas artes atuais, pois o lote de vistas frontais confirmadas não traz arte nova para eles.

## Validação

Chromium local, sessão nova de convidado e sorteios determinísticos. Em cada viewport, o elenco carregou **26/26** imagens. Revelei Brasinha, Gotalume e Sementil, e conferi os cards de resultado de Tatuveludo e Cobrabúfalo; as imagens vieram dos caminhos esperados. Não houve erro de console, página ou HTTP.

| Viewport | Palco | Elenco | Brasinha | Gotalume | Sementil | Tatuveludo | Cobrabúfalo |
|---|---|---|---|---|---|---|---|
| 1280×720 | [print](1280x720-palco-permanente.webp) | [print](1280x720-elenco-permanente.webp) | [revelação](1280x720-brasinha-revelacao.webp) | [revelação](1280x720-gotalume-revelacao.webp) | [revelação](1280x720-sementil-revelacao.webp) | [card](1280x720-tatuveludo-resultado-card.webp) | [card](1280x720-cobrabúfalo-resultado-card.webp) |
| 844×390 | [print](844x390-palco-permanente.webp) | [print](844x390-elenco-permanente.webp) | [revelação](844x390-brasinha-revelacao.webp) | [revelação](844x390-gotalume-revelacao.webp) | [revelação](844x390-sementil-revelacao.webp) | [card](844x390-tatuveludo-resultado-card.webp) | [card](844x390-cobrabúfalo-resultado-card.webp) |
| 740×360 | [print](740x360-palco-permanente.webp) | [print](740x360-elenco-permanente.webp) | [revelação](740x360-brasinha-revelacao.webp) | [revelação](740x360-gotalume-revelacao.webp) | [revelação](740x360-sementil-revelacao.webp) | [card](740x360-tatuveludo-resultado-card.webp) | [card](740x360-cobrabúfalo-resultado-card.webp) |

`npm test`: 469 testes JavaScript + 75 Python PASS; 0 falhas.
