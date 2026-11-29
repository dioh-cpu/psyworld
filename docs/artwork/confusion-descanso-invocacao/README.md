# Confusion Waves · Refúgio do Farol e Invocação

O Refúgio é a primeira cena após carregar ou criar a conta. O cenário foi pintado para dar espaço ao inicial escolhido no centro, ao perfil e às moedas na parte de cima e às entradas de Campanha e Batalhas no rodapé.

![Refúgio do Farol em paisagem](descanso.jpg)

## Área de descanso

Use `assets/confusion/interface/descanso-v1/sala.webp` como fundo de 1920 × 1080. Na conta nova, o inicial fica sozinho no centro. Com até quatro membros, use dois pontos à frente e dois ao fundo. O inicial tem altura de até 24% da tela. Os outros três usam aproximadamente 18–21% para dar profundidade. Alinhe patas, cascos ou cauda ao piso e suba as âncoras em telas baixas para os nomes caberem acima do rodapé.

![Quatro Oníricos no Refúgio em paisagem](equipe-celular.jpg)

| Posição | Âncora de referência no desktop (x, y) | Altura máxima |
| --- | --- | --- |
| Inicial sozinho | (50%, 77%) | 24% |
| Inicial na equipe | (43%, 77%) | 24% |
| Segundo Onírico | (62%, 76%) | 21% |
| Terceiro Onírico | (29%, 68%) | 18% |
| Quarto Onírico | (74%, 65%) | 18% |

- Perfil e avatar no canto superior esquerdo. Ouro, diamantes e menu rápido à direita.
- Equipe, Invocação, Coleção, Guilda e Loja no rodapé esquerdo. Arena, Batalhas e Campanha no rodapé direito.
- Campanha leva ao último ponto do mapa salvo. Batalhas reúne Torres, Reinos, Arena, Calabouços, Herói × Vilão e Caçadas e Chefes. Os atalhos usam as entradas dos modos já existentes.
- O menu rápido reúne Idle, Mochila, Passe, Montarias, Coleção e Casa. O cartão de temporada vai para o Passe. Eventos e Missões ficam na lateral.
- Preencha o retrato do perfil, o nível, as moedas e o inicial a partir da conta e do save. Use os membros reais da equipe para preencher as posições. Na prévia, o botão do perfil alterna os cinco iniciais e mostra a formação de quatro.

Os ícones transparentes estão em `descanso-v1/icones/`. Os arquivos do inicial representam Penumbrio, Brasinha, Gotalume, Sementil e Solinho em suas formas base.

## Arte de batalha para celular

O palco precisa ter uma composição própria para cada orientação. Gere o mesmo cenário em **paisagem 16:9 (2560×1440)** e **retrato 9:16 (1440×2560)**. Preserve ambiente, perspectiva, iluminação e paleta; adapte a composição para a tela em vez de esticar ou cortar a outra versão. As duas versões devem deixar uma área de chão contínua para até quatro aliados e quatro inimigos. Mantenha livres as áreas superiores e inferiores usadas pela ordem dos turnos e pelas ações de batalha.

Não inclua Oníricos, retratos, HUD, barras de vida, textos, botões ou sombras de personagem no fundo. O jogo desenha os sprites, indicadores e sombras em camadas próprias. Evite detalhes contrastados atrás dos pontos de formação. Preserve a mesma linha do chão e áreas de apoio legíveis nas duas orientações, para que as âncoras dos sprites continuem relacionadas ao cenário ao girar o celular. O aplicativo ajusta o palco proporcionalmente; não distorça os personagens para caber.

## Animações dos Oníricos em batalha

Para os próximos lotes, use **uma única pose 3/4 lateral voltada para a direita** por Onírico. A batalha pode espelhá-la para o lado oposto. Não é necessário gerar vistas separadas de frente, costas ou de cada lado para esse uso. As vistas em `iniciais/direcoes/<especie>/` e as folhas em `flow/` ficam como referências dos lotes antigos e de usos que ainda as exijam.

Inclua no mesmo vídeo dois trechos fáceis de recortar: **idle** (repouso com respiração sutil) e **walk** (caminhada no lugar, com pelo menos um ciclo completo). Mantenha o personagem voltado na mesma direção durante todo o clipe. Use câmera fixa, corpo inteiro, mesma escala e mesma linha de apoio; sem zoom, panorâmica, deslocamento pelo quadro, transição de forma, duplicatas, montagem em grade ou mudança de ângulo. Preserve silhueta, cores e todos os detalhes da referência. A pose de caminhada não deve cortar asas, caudas, chifres ou acessórios.

Mantenha um único tamanho de tela por clipe e espaço transparente ao redor do corpo, sem cortar extremidades. Nos arquivos finais, recorte os trechos idle e walk para animações separadas, mas mantenha em ambos a mesma tela, escala, centro horizontal e apoio dos pés. Remova o fundo de chroma e exporte com transparência; não carregue sombra pintada no chão, pois o jogo a desenha. O mesmo par de animações deve servir em retrato e paisagem; a interface controla a escala visual.

## Invocação

![Invocação de Halloween em paisagem](invocacao.jpg)

Use `assets/confusion/interface/invocacao-v1/`. A coluna de miniaturas seleciona o banner. O topo mostra o retorno ao Refúgio, os saldos e os tickets da edição. Os controles ×1 e ×10 ficam abaixo da arte, junto dos marcos da edição quando aplicáveis.

| Arte | Uso |
| --- | --- |
| `capas/*.webp` | Cinco capas completas de 1920 × 1080. Use `object-fit: contain` na área principal e mantenha a composição central mesmo em telas mais largas que 16:9. |
| `miniaturas/*.webp` | Seletor lateral de Halloween, Adventurer, Mensal, Elementais e Quinzenal. O recorte na miniatura pode ser ajustado sem alterar a capa que aparece no palco. |
| `palco-halloween.webp`, `palco-adventurer.webp` e `elenco/*.webp` | Cenários e sprites transparentes para a composição de corpo inteiro. O personagem em destaque fica no centro. Alinhe as bases dos sprites e deixe os nomes abaixo. |
| `tickets/*.png` | Ícones com transparência para o saldo de cada edição. |

O palco de Halloween usa o elenco do evento, com Abyssar no centro. O exemplo Adventurer usa Fanalino, Cervomusgo, Cobrabúfalo, Tatuveludo e Xistolim. Use dados reais para elenco, disponibilidade e custos de cada edição. Os nomes cênicos e números das capturas ilustram a composição. Os ativos entram nas rotas de Invocação e no fluxo de revelação existentes.

A prévia foi composta para desktop e celular em paisagem. Mantenha a arte inteira, ajuste o tamanho do elenco pelo espaço que sobra entre o cabeçalho e os controles e deixe o botão de retorno sempre alcançável.
