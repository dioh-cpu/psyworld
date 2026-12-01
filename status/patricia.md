# Patrícia | Som ambiente do Idle em tempo real

## 01/12/2026 | Tarefa 10

- **Base de código:** `origin/lab` em `b05aa2b`. [Branch de áudio](https://github.com/dioh-cpu/psyworld/tree/patricia/idle-som-ambiente).
- **Validado localmente:** 19 loops FLAC originais de 12 s; clique confiável, troca e cancelamento sem sobreposição, botão de mudo e ida e volta pelo save existente. `npm test`: 499 testes JS e 75 Python verdes. Os 19 arquivos também decodificaram no FFmpeg.
- **Dependência #2:** aguarda a tela por fragmentos da Luna para encaixar entrada, troca de área e saída. O contrato está em `docs/idle-som-ambiente.md`. Não houve alteração da tela, do catálogo ou do schema do save. Falta validar no fluxo real do jogo.
- **Estado:** em andamento, sem merge ou deploy.
