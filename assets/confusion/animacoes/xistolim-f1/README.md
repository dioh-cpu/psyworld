# Xistolim — forma 1

Originais corrigidos em `origin/codex/reparo-frames-lote2`, diretório
`assets/confusion/animacoes/_entrada/reparo-lote-2026-11-28/`:

| Origem | SHA-256 |
|---|---|
| `xistolim-f1-idle.mp4` | `99ef4b5f2ab95593cadca07e451d9b93be0b8b5de62d177c31683f5e9cbc6d07` |
| `xistolim-f1-walk.mp4` | `a3a0a304978a4075ed84cdb59a7ad07ff5547fdf59c895ace81c83df5c64089f` |

Reproduzir com `tools/processar_animacao.py --entrada <MP4> --especie xistolim-f1 --acao <idle|andar> --layout lateral-topo --lateral direita --chroma magenta --sem-espelhar`, primeiro idle e depois andar. Os MP4 têm lateral à direita em cima, frente embaixo à esquerda e costas embaixo à direita. As vistas frontais e traseiras não mostram acessórios ou marcas assimétricas significativas, então a arena espelha a lateral para a esquerda sem duplicar arquivos. Só os WebM usados pelo jogo ficam versionados; os WebP gerados na conversão servem à conferência da ferramenta.

O cadastro só corresponde à fase 1. Não altera fase, nível, evolução, arte de inventário ou banner.
