# Mochila: remoção das molduras douradas do print de Chefes

Base de auditoria: Lab #330. Nenhum arquivo de arte foi removido e nenhuma ação ou conteúdo mudou.

| Camada confirmada | Onde era aplicada | O que mudou |
| --- | --- | --- |
| Contorno externo dourado | `regiao1-interface.css`: seletor compartilhado `:is(...#modal-mochila...) > .modal-card` + `--moldura-menu` apontando para `feedback-rodada/molduras/moldura-mochila.png` | Desvinculado só na Mochila. O espaço externo e as molduras de outros arquivos não mudam. |
| Moldura das abas | `regiao1.html`: `.mochila-atalhos button` e `#modal-exp .exp-abas button`, estados normal/selecionado, com `kit-v2/aba-inativa.png` e `kit-v2/aba-ativa.png` | Retiradas exatamente as duas imagens das regras de abas. Estados por cor e foco continuam; botões genéricos e outros sprites não foram alterados. |
| Retângulo das linhas | `regiao1.html`: `.card-row` com `kit-v2/painel-9slice.png`; também em `.dom-perfil-card`, `.mv1-passe-card` e `.mv1-login-card` | Retirada a textura específica das quatro regras. Alturas/espaçamentos, superfícies, molduras individuais diferentes e estado da trilha gratuita permanecem. |

Não fazem parte deste patch: texturas diferentes (quadros de Refúgio/Equipe/outros menus, torres, login e eventos), fundos de cenário, ícones, texturas do botão primário/perigo e marcadores funcionais. A família `glamour/botao-secundario-*.png` permanece: o estilo computado do print usa especificamente `kit-v2/aba-inativa.png`, não a família genérica.
