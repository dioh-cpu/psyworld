# Auto formar — Campanha Mini

## Mudança

- A formação para uma fase reserva os Oníricos que satisfazem a condição de composição da 3ª estrela (classe ou elemento) antes de completar as vagas pelos critérios existentes de vantagem elemental, nível, tier e estrelas.
- Se o Onírico tiver elemento explícito no save, a unidade de batalha conserva esse elemento; sem ele, vale o elemento natural da espécie. Assim a composição usada pelo Auto formar coincide com a que a luta contabiliza.
- Se o elenco não tiver membros suficientes para cumprir a condição, a formação é montada com os disponíveis e o resultado informa o que falta.
- A condição de suprema é uma ação da batalha: a formação não pode garanti-la. A tela avisa para usar uma suprema durante o combate.
- A Campanha Mini tem um toggle opt-in, desligado por padrão. Quando ligado, o Auto formar reavalia a equipe ao iniciar cada luta; o botão “Auto formar” continua disponível para a fase selecionada.

## Critério assumido

O código de estrelas define a 3ª estrela por classe, elemento ou uso de suprema. O Auto formar garante a composição de classe/elemento apenas quando há Oníricos suficientes no elenco e dentro das quatro vagas. A 2ª estrela continua dependendo do resultado (“todos os aliados vivos”); o código não estabelece uma composição de papel/tanque/cura que garanta sobrevivência. Portanto, a equipe restante continua usando o ranking existente de força e vantagem elemental. A vitória e o uso da suprema também continuam sendo condições da batalha.

## Validação

- `npm test`: 479 testes JavaScript e 75 Python — todos passaram.
- E2E local, Chromium 156, em `1280×720`, `844×390` e `740×360`: toggle salvo após recarregar; a formação de 1-2 incluiu Gotalume (Mago); ao iniciar 1-3, a formação foi recalculada e incluiu Gotalume e Brotavel (dois Planta). O E2E atribui a Gotalume uma variação de Planta e confirma que a batalha conserva essa variação.
- E2E: zero erros de console, exceções de página e respostas HTTP de erro.
- Capturas sem perda em PNG e dados completos: `resultado.json` e nove imagens deste diretório, com o toggle ativado e a arena das duas fases em cada resolução.
- Para repetir: `python3 tools/e2e_autoformar_campanha_mini.py` (requer Playwright Python e `/usr/bin/chromium`).

O E2E usa um elenco de teste preparado no save local para que as fases 1-2 e 1-3 tenham requisitos distintos e verificáveis.
