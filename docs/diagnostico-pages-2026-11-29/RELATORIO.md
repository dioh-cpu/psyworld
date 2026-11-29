# Diagnóstico do GitHub Pages — 2026-11-29

PR relacionado: [#210](https://github.com/dioh-cpu/psyworld/pull/210) (já mergeado quando o diagnóstico foi feito).

## Execução

- URL: `https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html`
- Playwright com Chromium 151.0.7922.34, modo mobile e toque habilitado.
- Viewports: paisagem `844×390`; retrato `390×844`.
- Captura inicial após carregar a página e aguardar 7 segundos; sem interação.
- HTML publicado tem SHA-256 `4046be3968a662cf802899288325d51f149652981d8ed0eba416adf2b9a03551`, igual ao arquivo obtido do commit `876d8ff2734bdc2c6e390106882056690f04b20d`.

## O que aparece

Título da página: **Confusion Waves : Double Perspective - Idle Game**.

Nas duas orientações aparece a tela do mapa com HUD de `Azazel · Nv.1`, `HP 130/130` e a missão **“Pegadas que não são minhas”**. Não aparece o Refúgio. O canvas do mapa fica preto porque o JavaScript principal não carrega. Em retrato, aparece também o diálogo inicial **“Modo Paisagem ou Retrato Calibrado”**.

## Erros de console e requisição

### 844×390

Console: três erros `Failed to load resource: the server responded with a status of 404 ()`:

- `https://dioh-cpu.github.io/assets/monsters/noctarn/sprite-front.png` — imagem.
- `https://dioh-cpu.github.io/confusion/web/teste-quarteirao/regiao1-interface.css` — stylesheet.
- `https://dioh-cpu.github.io/confusion/web/teste-quarteirao/regiao1.js` — script.

Respostas HTTP `404`: as mesmas três URLs. O Playwright reportou as requisições de CSS e JS como `net::ERR_ABORTED` depois das respostas 404. Nenhuma exceção de página (`pageerror`) e nenhum erro de CORS.

### 390×844

Console: cinco erros `Failed to load resource: the server responded with a status of 404 ()`:

- `https://dioh-cpu.github.io/assets/monsters/noctarn/sprite-front.png` — imagem.
- `https://dioh-cpu.github.io/confusion/web/teste-quarteirao/regiao1.js` — script.
- `https://dioh-cpu.github.io/confusion/web/teste-quarteirao/regiao1-interface.css` — stylesheet.
- `https://dioh-cpu.github.io/assets/confusion/interface/feedback-rodada/glamour/botao-primario-normal.png` — imagem.
- `https://dioh-cpu.github.io/assets/confusion/interface/feedback-rodada/glamour/botao-secundario-normal.png` — imagem.

Respostas HTTP `404`: as mesmas cinco URLs. O Playwright reportou as requisições de CSS e JS como `net::ERR_ABORTED` depois das respostas 404. Nenhuma exceção de página (`pageerror`) e nenhum erro de CORS.

## Verificação da branch e dos caminhos

- A branch `lab` está no commit `876d8ff2734bdc2c6e390106882056690f04b20d`.
- `confusion/web/teste-quarteirao/regiao1.html` existe nesse commit. O HTML servido é byte a byte igual ao HTML consultado nessa revisão.
- O GitHub Pages está configurado e publicado como site de projeto: source `lab`, pasta `/`, status `built`, URL pública `https://dioh-cpu.github.io/psyworld/`.
- Os arquivos de CSS, JS e imagem também existem na árvore do commit. Os mesmos recursos respondem `200` quando requisitados sob o prefixo `/psyworld/`.

## Causa provável

Em [`regiao1.html` no commit `876d8ff`](https://github.com/dioh-cpu/psyworld/blob/876d8ff2734bdc2c6e390106882056690f04b20d/confusion/web/teste-quarteirao/regiao1.html):

- **Linha 5:** `<base href="/confusion/web/teste-quarteirao/">` aponta para a raiz do domínio e omite o prefixo `/psyworld` usado pelo site de projeto.
- **Linha 367:** o CSS `./regiao1-interface.css` passa a resolver sob `/confusion/...` e dá 404.
- **Linha 759:** o módulo `./regiao1.js` passa a resolver sob `/confusion/...` e dá 404.
- **Linha 387:** o avatar `../../../assets/...` passa a resolver sob `/assets/...` e dá 404.
- **Linhas 255 e 262:** as imagens de botão também resolvem sob `/assets/...`; os 404 aparecem em retrato, onde os botões da tela de orientação são exibidos.

**Classificação:** incompatibilidade do conteúdo da `lab` com o caminho público do GitHub Pages, não falha de publicação nem de seleção da branch/pasta no Pages. A configuração publica o projeto em `/psyworld/`; o `<base>` do HTML assume que o site está na raiz do domínio.

## Prints

### 844×390 — paisagem

![Tela inicial em 844×390](./844x390.png)

### 390×844 — retrato

![Tela inicial em 390×844](./390x844.png)
