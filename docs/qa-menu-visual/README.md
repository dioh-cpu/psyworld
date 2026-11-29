# QA visual dos menus e integração de artes

Capturas Chromium local de 15 menus, cada um aberto em três viewports. Os nomes dos arquivos seguem `<largura>x<altura>-<menu>.webp`.

| Resolução | Evidências |
|---|---|
| 1280×720 | `1280x720-*.webp` |
| 844×390 | `844x390-*.webp` |
| 740×360 | `740x360-*.webp` |

Menus percorridos: Calabouços, Relíquias, Equipe, Oníricos, Diário, Codex, Passe, Configurações, Auto-Caça, Atlas, Mundo, Regiões, Mapa, Mochila e Halloween.

Resultados:

- 45 aberturas de tela: 0 erros JavaScript e 0 overflow horizontal.
- Os 18 emblemas novos carregaram em Calabouços e Relíquias; molduras dos painéis externos carregaram nas telas verificadas.
- Corrigido o ponto de inserção do resumo de recursos no cabeçalho do Diário, que impedia abrir essa tela.
- Auditoria de contraste `tools/qa_ui_dioh293.py --min 4.5`: 24 painéis avaliados, 0 falhas.
