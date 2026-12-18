import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./regiao1-interface.css', import.meta.url), 'utf8');

test('campo 2×2 deitado: a linha de efeitos não empurra nome e HP para baixo da barra de cima', () => {
  // A faixa do rótulo (--mini-rotulo) cabe nome, nível/HP e tipo. Com efeitos ativos a etiqueta
  // crescia ~10px para cima e o nome da fileira de trás ficava sob o topo (800×360, Cap. 4).
  const regra = css.match(/\.tb-campo:not\(\[data-formacao-4x4\]\) > \.un:not\(\[data-formacao-solo\]\) \.un-efs \{([^}]*)\}/);
  assert.ok(regra, 'regra própria para os efeitos no campo 2×2');
  assert.match(regra[1], /position\s*:\s*absolute/);
  assert.match(regra[1], /top\s*:\s*100%/);
  assert.match(regra[1], /white-space\s*:\s*nowrap/);
});

test('campo 2×2 deitado: o selo BOSS não sobe para baixo da barra de cima', () => {
  // Chefe 7-20 (Golem de Ametista) na fileira de trás: o selo acima do nome ficava sob o topo em 800×360.
  const regra = css.match(/\.tb-campo:not\(\[data-formacao-4x4\]\) > \.un:not\(\[data-formacao-solo\]\) \.un-boss-capitulo \{([^}]*)\}/);
  assert.ok(regra, 'regra própria para o selo BOSS no campo 2×2');
  assert.match(regra[1], /position\s*:\s*absolute/);
  assert.match(regra[1], /right\s*:\s*100%/);
});
