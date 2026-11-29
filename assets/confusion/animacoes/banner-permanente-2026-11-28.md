# Animações do banner permanente — lote 28/11/2026

Fontes originais, mantidas intactas em origin/codex/banner-permanente-animacoes (d44cdca3c46b282f564d86a53d7f942d6215b4a1), pasta _entrada/banner-permanente-2026-11-28/.
Processamento pelo tools/processar_animacao.py; os temporários de entrada foram reduzidos com FFmpeg a 768×432 (Lanczos, 12 fps) antes de o pipeline gerar os canvases 256×256. O MP4 original não foi regravado.
Os slugs usam forma confirmada no README original e PNG frontal correspondente. Cada meta.json grava SHA-256, layout, chroma, trecho usado e inversões/direção detectada.
Os vídeos têm três vistas: lateral, frente e costas. Não há lateral esquerda original. O runtime espelha somente as 14 espécies simétricas; nas cinco referências assimétricas não se gera lateral esquerda espelhada.

| Onírico | Forma | Ações | Layout | Chroma | Lateral original detectada | Esquerda |
|---|---:|---|---|---|---|---|
| Âmbarasa | F2 | idle + walk | lateral-topo | verde | idle a confirmar; walk a confirmar | espelha no runtime |
| Bronzelo | F2 | idle + walk | lado-a-lado | magenta | idle a confirmar; walk direita | não espelha; vista esquerda pendente |
| Calquelon | F2 | idle + walk | lado-a-lado | verde | idle a confirmar; walk a confirmar | espelha no runtime |
| Cobrabúfalo | F2 | idle + walk | lado-a-lado | magenta | idle direita; walk direita | não espelha; vista esquerda pendente |
| Colmeiro | F2 | idle + walk | lateral-topo | verde | idle direita; walk a confirmar | espelha no runtime |
| Falesário | F2 | idle + walk | lateral-topo | verde | idle direita; walk direita | espelha no runtime |
| Florivel | F3 | idle + walk | lado-a-lado | magenta | idle esquerda; walk esquerda | não espelha; vista esquerda pendente |
| Ignaraz | F3 | idle + walk | lado-a-lado | magenta | idle direita; walk direita | espelha no runtime |
| Ignavor | F2 | idle + walk | lado-a-lado | verde | idle direita; walk direita | não espelha; vista esquerda pendente |
| Latonhorn | F2 | idle + walk | lateral-topo | magenta | idle direita; walk esquerda | espelha no runtime |
| Lavândria | F2 | idle + walk | lado-a-lado | magenta | idle direita; walk a confirmar | espelha no runtime |
| Melifalcão | F2 | idle + walk | lado-a-lado | magenta | idle direita; walk direita | espelha no runtime |
| Tatuveludo | F2 | idle + walk | lado-a-lado | verde | idle direita; walk direita | espelha no runtime |
| Trovoresta | F2 | idle + walk | lado-a-lado | magenta | idle direita; walk direita | espelha no runtime |
| Vaelirion | F3 | idle + walk | lado-a-lado | magenta | idle direita; walk direita | espelha no runtime |
| Ventassol | F2 | idle + walk | lateral-topo | magenta | idle direita; walk direita | espelha no runtime |
| Vesprata | F2 | idle + walk | lateral-topo | verde | idle esquerda; walk esquerda | espelha no runtime |
| Voltabelha | F2 | idle + walk | lado-a-lado | magenta | idle esquerda; walk esquerda | espelha no runtime |
| Zunifaisca | F2 | idle + walk | lado-a-lado | verde | idle direita; walk direita | não espelha; vista esquerda pendente |

Os PNGs frontais usados para identificação permanecem byte a byte na branch de origem. O Gotalume não foi alterado aqui: a troca da referência de quatro patas está em bia/retratos-oniricos; a cópia da lab foi deixada intacta para evitar duplicar essa troca.
