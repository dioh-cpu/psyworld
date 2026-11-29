# QA visual — Login de 7 Dias

Chromium local, conta convidada, painel aberto pela Temporada. A API de configuração foi simulada no servidor de teste com `{"enabled":false}`; nenhuma alteração no jogo foi feita para o mock.

- `1280×720`: 7/7 dias visíveis, moldura carregada e botão de coleta dentro da tela.
- `844×390`: 7/7 dias renderizados; o Dia 7 fica inteiro acessível pela rolagem interna, com o botão de coleta visível.
- `740×360`: 7/7 dias renderizados; espaçamento vertical compacto permite mostrar o Dia 7 inteiro na rolagem interna, com o botão de coleta visível.
- Os pedidos de tela não tiveram erro HTTP nem erro de console; a moldura `moldura-login-7-dias.png` carregou.
- `npm test` não foi repetido: a alteração é CSS, e o resultado já registrado no PR #222 segue sendo a referência.

Capturas do estado inicial:

- [1280×720](1280x720.png)
- [844×390](844x390.png)
- [740×360](740x360.png)

Captura após rolar até os últimos dias:

- [740×360 — Dia 7](740x360-dia7-rolado.png)
