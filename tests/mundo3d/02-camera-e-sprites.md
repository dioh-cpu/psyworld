# Câmera, sprites e movimento (base do mundo aberto)

## Ideia em uma frase
Mundo em 3D de blocos com textura de pixel art, visto de cima numa câmera ortográfica fixa e inclinada, que gira em 4 passos de 90°. Os Oníricos e o treinador continuam sendo sprites 2D de 4 diagonais, sempre virados para a câmera.

## Estilo visual
- Chão e relevo em blocos (grade de 1×1 tile, alturas em níveis de 0,5). Começa em cubos coloridos (greybox) e depois ganha textura.
- Textura de pixel art com filtro "nearest" (sem borrão, sem mipmap), 32×32 px por face de tile. Mesma densidade de pixel dos sprites, para não parecer dois jogos misturados.
- Luz simples: hemisférica + uma direcional fraca, sem sombra em tempo real no começo (pesa no celular). Sombra do personagem é um círculo escuro sob os pés.
- Paleta puxando as cores dos Oníricos (azul do dragão, verde do cervo, laranja do leão) nos detalhes do cenário.
- Sem PBR realista, sem pós-processamento pesado.

## Câmera
- `OrthographicCamera` (ortográfica): nada encolhe com a distância, combina com pixel art e deixa o tamanho na tela sempre igual.
- Inclinação fixa (`CAM_PITCH_DEG`). Começa em 30° e calibra com os sprites: coloque um cubo de 1 tile ao lado do sprite e ajuste até a "elipse" dos pés do sprite bater com o losango do tile. Teste 26,57° (dimétrica 2:1), 30° e 35°.
- Sem zoom: a altura visível é fixa em tiles (`VIEW_TILES_H`, ex.: 9). A largura acompanha a proporção da tela. Roda do mouse e pinça não fazem nada.
- A câmera segue o jogador suavemente, sempre na mesma distância e ângulo.
- Giro em 4 passos de 90°, com a câmera sempre na diagonal da grade (45°, 135°, 225°, 315°). Animação de ~0,28 s com suavização; um giro novo só começa quando o anterior termina. Teclas Q/E e dois botões na tela.

### Por que 4 passos e não giro livre
Os sprites têm 4 diagonais (frente-esquerda, frente-direita, costas-esquerda, costas-direita). Com a câmera na diagonal da grade, quem anda pelos eixos da grade aparece na tela exatamente nessas diagonais, e o sprite sempre bate. Giro livre ou de 45° exigiria 8 direções de sprite. Se um dia quiserem 8 passos, a Vassago desenha mais 4 quadros (frente, costas, esquerda, direita) e a regra abaixo vira 8 setores.

## Sprites de 4 direções
- Cada personagem é um plano com textura (billboard) que copia a rotação da câmera e fica preso pelos pés (origem na base). Inclinado junto com a câmera, ele não corta o chão à frente.
- `alphaTest` 0,5 (sem transparência ordenada), filtro nearest.
- A direção do quadro é escolhida pelo movimento **na tela**, não no mundo:
  - movimento para baixo na tela = frente; para cima = costas;
  - para a esquerda na tela = esquerda; para a direita = direita.
  - Movimento quase puro na vertical ou horizontal mantém o lado anterior (histerese de 0,2), para não piscar.
- Ao girar a câmera parado, o personagem continua olhando para o mesmo lado do mundo: recalcule o quadro a partir da última direção de movimento no mundo projetada nos eixos novos da tela.
- Folha de sprite: 4 quadros lado a lado, na ordem frente-esq, frente-dir, costas-esq, costas-dir. Caminhada depois: uma linha por direção.
- Espelhar esquerda/direita economiza arte, mas só se o Onírico for simétrico (o dragão e o leão têm detalhes de um lado só). Na dúvida, quadros próprios.

## Movimento e colisão
- Mundo em unidades de tile. O mapa é uma grade com tipo e altura por célula (ver `confusion/web/teste-quarteirao/mundo3d/dados/mapa.js`).
- O controle é relativo à tela: "para cima" é se afastar da câmera, qualquer que seja o giro.
- Colisão: círculo do jogador (raio 0,3 tile) contra células sólidas ou mais altas que o degrau (0,5). Desliza por eixo (testa x, depois z). Altura do chão vem da célula sob o centro, com suavização.
- Rampas e escadas (fase 3) usam altura interpolada dentro da célula.
- Este é um sistema novo, do modo 3D. Não substitui as walkmasks/SDF do modo Anime3Q 2D, que continuam como estão.

## Tecnologia
- Three.js (WebGL2, igual ao renderizador atual do jogo), módulo ES, com o arquivo da biblioteca copiado para o repositório (sem depender de CDN em produção). Licença MIT.
- Um `InstancedMesh` por tipo de tile: poucas chamadas de desenho, roda bem no celular. Meta: menos de 100 chamadas por quadro e 60 fps num celular médio.
- Lógica em passo fixo (60 Hz), independente do FPS. Lógica pura separada do Three.js (ver `confusion/web/teste-quarteirao/mundo3d/logica.js`) para dar para testar no Node.
- Modo opcional: só liga com `?visual=mundo3d`. Nada muda para quem joga sem o parâmetro.

## Telas
Funciona em PC e celular deitado. Testar em 914×411 (referência), 568×320 (onde mais aperta) e 1280×800. `devicePixelRatio` limitado a 2. Botões de giro com pelo menos 44 px e longe do joystick.
