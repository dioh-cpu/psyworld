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

## Habilidades H1–H3 (07/12/2026)

- Pólen Errante (H1), Véu da Rainha (H2) e Enxame Venenoso (H3) tocam a
  cinemática transparente da Imperatriz (VP9 alfa 512×288, som do clipe; H1 = versão nova do usuário, 8 s):
  `vfx/nebulimperatriz/habilidades/original/h{1,2,3}-arena.webm`, 5 MB no total.
- Cada visual procura `habilidades/visual-N/`; enquanto não estiver em
  `VISUAIS_COM_HABILIDADES`, usa os clipes da original (sem arquivo duplicado).
  Brilhante continua no efeito genérico sobre a arte com filtro.
- Kit novo (decisão do usuário): H2 cura a equipe (20% + 0,6×ATQ) e dá escudo
  de 10% da vida máxima por 3 turnos; H3 acerta todos com dano igual a 100% da
  vida máxima dela e 50% de chance de veneno por 3 turnos.
- Validação: `tools/e2e_nebulimperatriz_habilidades.py` (7 visuais + Brilhante,
  1280×720 e 844×390) e `regiao1-nebulimperatriz-arena.test.mjs`.
