import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classificarEncerramentoHunt } from './regiao1-idle-hunts-ui.js';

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
