# Luna — status

| data | tarefa | estado | PR/commit | feito | precisa / responsável |
|---|---|---|---|---|---|
| 2026-11-29 | Diagnóstico do GitHub Pages | FEITO | [comentário no PR #210](https://github.com/dioh-cpu/psyworld/pull/210#issuecomment-7252171576); fix [PR #231](https://github.com/dioh-cpu/psyworld/pull/231) mergeado em `a3d191d` | No #210 registrei a reprodução em `844×390`/`390×844`, os 404, causa provável em `regiao1.html:5`, relatório e prints. DIOH292 registrou no #231 `npm test` e caminhos local/simulado do Pages sem 404; o fix já entrou na `lab`. | Sem pendência de diagnóstico para Luna. Não publiquei o jogo. |
| 2026-11-29 | Textos do tutorial (#207) | EM ANDAMENTO | [PR #207](https://github.com/dioh-cpu/psyworld/pull/207), commit `273b390`; comentário registrado | Atualizei somente `confusion/TEXTOS_TUTORIAL_INTERATIVO.md`, alinhando a cópia ao layout/código atual do #223. Não alterei `AGENTES.md`. | Bia: finalizar/revisar a UI do #223, ainda em rascunho. O #207 também contém uma alteração pré-existente em `AGENTES.md`; Luna não a tocou. Coordenador/usuário: decidir essa parte antes de tirar #207 do rascunho. |
| 2026-11-29 | Validar telas da `lab` em celular real, retrato e paisagem | BLOQUEADO | #231 mergeado; `lab` em `a3d191d`; diagnóstico prévio no #210 | Confirmei que o fix entrou na `lab`; ainda não fiz conferência física. `adb` não está disponível neste ambiente. | Usuário: publicar/confirmar o Pages corrigido e disponibilizar celular real ou prints dele. Luna: depois, conferir retrato e paisagem e registrar somente problemas com prints. |

## Atualização do coordenador (29/11) — o que falta
- Validar no celular real (retrato e paisagem) as telas da lab a partir de agora: lab em f6b9ba6, link do Pages. Enviar só falhas, com print.
- #207 (textos do tutorial): fechar o texto quando a Bia confirmar o layout do tutorial (#223).
