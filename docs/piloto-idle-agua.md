# Santuário das Marés de Vidro: piloto explícito
A rota abaixo só funcionará caso este ramo venha a ser publicado na Lab. Ele não foi publicado pelo autor.

Abrir: https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&idleAguaPiloto=1
No jogo: Refúgio → Idle em tempo real → Santuário das Marés de Vidro. URLs normais continuam oferecendo Água com a arte e a câmera antigas. A flag só é aceita na rota exata da Lab ou em localhost/loopback; não altera Fogo ou Planta e não carrega os arquivos até entrar em Água. É uma troca de visual: mantém área lógica, inimigos, patrulha, economia e comportamento preexistente de gravação do Idle.

- Fonte única: `santuario-agua-master-nativo.png` (1672×941). Derivações ampliadas, não arte 4K nativa. O mapa visual mantém 4800×2700 de geometria.
- Até 880 px de largura útil: seis WebPs com área útil 1024×864 … `agua-3x2-leve-{11,12,13,21,22,23}.webp` (1.013.564 B).
- Acima de 880 px: seis WebPs com área útil 1600×1350 … `agua-3x2-{11,12,13,21,22,23}.webp` (1.708.192 B).
- WebP q95 com perdas, margem amostral de 16 px por lado descartada pela tela. A margem é da mesma arte e preserva o alinhamento do desenho através das junções. Não confundir com identidade de pixels do protótipo sem perdas.
- Miniatura da mesma arte para recortes em trânsito ou com falha: 110.574 B. O cliente escolhe um conjunto de recortes e pede só os visíveis.
- Total de arte nova disponível após eventual deploy: 2.832.330 B; nenhum recorte 3×3 faz parte deste ramo. A prova 3×3 permanece no ramo local `vassago/idle-agua-v2-lab`.
- Medições em Chromium 740×360 e 1280×720 são de computador com viewport móvel. O teste no aparelho físico decide se a opção 3×3 de contingência é necessária.
