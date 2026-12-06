# Nebulimperatriz na arena da Lab

- **Véu Estelar da Imperatriz**, quarto slot na Campanha Mini: mantém a cura
  de Suprema de Suporte e concede somente à Imperatriz o escudo por dois
  turnos. A base de 14% do HP vem do Bastião Onírico já existente e segue os
  multiplicadores atuais de forma e equipamentos.
- O visual original toca o clipe H3 com fundo removido (VP9 alfa, 640×360,
  7,35 s, áudio com a preferência da arena), e o loop de 3,75 s como sprite
  enquanto o escudo dessa habilidade tiver absorção restante. O clipe do
  lançamento foi cortado antes da repetição da pose protegida, seguindo o
  corte Original de 7,34 s já preparado na branch de visuais.
- Ao quebrar, expirar ou substituir o escudo, ou ao cair o Onírico, o loop
  para e a arena volta ao retrato estático. O arco do escudo não é exibido
  para escudos recebidos de outro Onírico. Com movimento reduzido ou
  navegador sem alfa, o estado permanece legível no HUD sem vídeo opaco.
- A animação normal de combate **sem escudo** ainda não foi localizada.
  O vídeo vertical com cenário e o loop no galho são do Refúgio e não
  entram como sprite. Outras habilidades, variantes e a loja não mudaram.

Validação: 42 testes e Chromium em 568×320 e 1280×720, mostrando o clipe,
iniciando o loop no escudo, expirando em dois turnos e restaurando a arte.
