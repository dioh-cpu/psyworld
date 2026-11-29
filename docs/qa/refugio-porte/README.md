# Proporção e ancoragem dos Oníricos

Capturas geradas com E2E local em Chromium, sem tutorial sobre a cena.

## Refúgio

- Retrato, 390×844: [refugio-390x844.png](refugio-390x844.png)
- Paisagem, 844×390: [refugio-844x390.png](refugio-844x390.png)
- Fundo portrait dedicado: `assets/confusion/interface/descanso-v1/sala-retrato.png`
- Os quatro membros da equipe ficam visíveis e encostam as etiquetas na linha do chão. A diferença de porte por tier vai de 0,54 (T1) a 0,82 (T5); criaturas sem tier alto continuam com o tamanho próprio da arte.

## Batalha

- 1280×720: [captura](batalha/batalha-1280x720-arena.png)
- 844×390: [captura](batalha/batalha-844x390-arena.png)
- 740×360: [captura](batalha/batalha-740x360-arena.png)
- 390×844: [captura](batalha/batalha-390x844-arena.png)
- O E2E mede caixas dos sprites visíveis e HUDs por unidade, além das caixas das unidades, e exige que fiquem dentro do campo.

## Validação

- `tools/e2e_refugio_porte.py --viewport 390x844`: passou; 3 vídeos ativos; gap sprite/etiqueta 0 px; sem erro HTTP ou console.
- `tools/e2e_refugio_porte.py --viewport 844x390`: passou; 3 vídeos ativos; gap sprite/etiqueta 2 px; sem erro HTTP ou console.
- `tools/e2e_batalha_mobile.py --viewport 1280x720`, `844x390`, `740x360` e `390x844`: passou em todos; sprites, HUDs e unidades dentro do campo; sem erro HTTP ou console.
- `npm test`: 475 testes JavaScript e 75 testes Python passaram.

## Animações disponíveis

O runtime usa loops WebM com alfa de Cervomusgo nas formas F1, F2 e F3 (repouso no Refúgio e repouso/marcha na batalha). As outras entregas em vídeo vistas nas branches de animação são material preliminar sem enquadramento/escala validados para jogo; não foram ativadas. As demais espécies mantêm as artes estáticas de alta qualidade já disponíveis.
