# Patrícia · 10/12/2026

Lote preparado sobre a Lab `ebb545d7` para Campanha Mini, banners e relíquias. As correções de Torres e Calabouços que entraram nos PRs #640, #642 e #643 foram conferidas no histórico da Lab.

- Campanha Mini. Preserva para resgate a relíquia garantida se a bolsa encher durante a batalha. Oferece o baú da Endless Zone após 3★ e conserva seu recibo. Reabre uma vitória já registrada sem duplicar prêmios.
- Banners. Corrige contadores da garantia do Permanente e registra o lote semanal somente após concluir os sorteios, a entrega dos prêmios e os Orbes.
- Relíquias. Aplica o teto de reforço por raridade e abre a recalibração pela Bolsa com o nível e o custo existentes. Protege peças e atributos travados.
- Combate. Corrige contadores de dano e cura, Sono após impactos absorvidos, encerramento do Enxame sem fonte e o Auto da Suprema de cura com a equipe em HP cheio.

`TZ=UTC npm test` passou com 1.309 testes JavaScript e 75 Python. A Campanha Mini 1-1 foi verificada localmente com um save descartável em 1280×720, 844×390, 740×360 e 1365×945. O Auto pausou e retomou, e as duas unidades e os controles ficaram visíveis. Capturas em `output/qa-confusion-waves` no workspace.
