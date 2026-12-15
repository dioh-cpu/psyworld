import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classificarEncerramentoHunt, estatisticasComArteHunt } from './regiao1-idle-hunts-ui.js';

test('Hunt encerrada manualmente encaminha fuga ao resultado, mesmo com derrota técnica', () => {
  assert.deepEqual(classificarEncerramentoHunt({ motivoFim: 'fuga', derrota: true }), {
    estado: 'Encerrada', motivo: 'fuga',
  });
  assert.deepEqual(classificarEncerramentoHunt({ derrota: true }), {
    estado: 'Equipe derrotada', motivo: undefined,
  });
  assert.deepEqual(classificarEncerramentoHunt(), {
    estado: 'Concluída', motivo: undefined,
  });
});

test('resultado da Hunt mostra a arte do visual do inicial sem filtro duplicado', () => {
  const aliados = [
    { arte: 'assets/normal.png', arteVisual: 'assets/shiny.png', artePropriaShiny: true },
    { arte: 'assets/gratis.png', arteVisual: 'assets/gratis.png', artePropriaShiny: false },
    { arte: 'assets/nebulimperatriz.png', arteVisual: null, artePropriaShiny: false },
  ];
  const stats = estatisticasComArteHunt([
    { id: 'a0', nome: 'Gotalume', brilhante: true },
    { id: 'a1', nome: 'Brasinha', brilhante: false },
    { id: 'a2', nome: 'Nebulimperatriz', brilhante: true },
  ], aliados);
  assert.equal(stats[0].arte, '../../../assets/shiny.png');
  assert.equal(stats[0].artePropriaShiny, true);
  assert.equal(stats[1].arte, '../../../assets/gratis.png');
  assert.equal(stats[2].arte, '../../../assets/nebulimperatriz.png');
  assert.equal(stats[2].artePropriaShiny, false);
});
