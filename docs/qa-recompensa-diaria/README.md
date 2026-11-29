# QA visual — Login de 7 Dias

Revalidação em 29/11/2026 na branch atualizada sobre a `lab` `97d571c`. Chromium local, save isolado de convidado; concluí o tutorial no save de teste e abri Temporada → Login de 7 Dias.

- `npm test`: **475 testes JavaScript e 75 Python passaram**.
- `1280×720`: 7/7 dias visíveis sem rolagem; coleta e moldura visíveis.
- `844×390`: 7/7 dias renderizados; após rolar a grade, o Dia 7 fica inteiro dentro dela e o botão de coleta permanece visível.
- `740×360`: 7/7 dias renderizados; após rolar a grade, o Dia 7 fica inteiro dentro dela e o botão de coleta permanece visível.
- As três resoluções terminaram sem erros HTTP nem erros de página; a moldura carregou.
- Pendência: o usuário ainda fará a conferência em celular físico, em retrato e paisagem.

Capturas revalidadas:

- [1280×720](1280x720.png)
- [844×390](844x390.png)
- [740×360](740x360.png)
- [740×360 — Dia 7 após rolagem](740x360-dia7-rolado.png)
