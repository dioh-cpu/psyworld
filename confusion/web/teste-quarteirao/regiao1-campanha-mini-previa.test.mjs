import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { multElemento } from '../core.js';
import { CAPITULOS_CAMPANHA_MINI as capitulos } from './regiao1-campanha-mini-regras.js';
import { previaFase, renderPreviaFase } from './regiao1-campanha-mini-previa.js';

test('mostra todas as ondas reais e só recomenda multiplicadores acima de 1', () => {
  const fase = capitulos[0].fases[0];
  const { ondas, ataques } = previaFase(fase);
  assert.deepEqual(ondas.map((onda) => onda.map(({ nome }) => nome)), [['Tatuveludo'], ['Olarinho', 'Tatuveludo']]);
  for (const dica of ataques) {
    const vantagens = ondas.flat().filter(({ elemento }) => multElemento(dica.ataque, elemento) > 1);
    assert.equal(vantagens.length, dica.cobertura);
    assert.deepEqual(new Set(dica.contra), new Set(vantagens.map(({ elemento }) => elemento)));
  }
});

test('todos os retratos resolvidos nas ondas existem no checkout e fases bloqueadas não os revelam', () => {
  let retratos = 0;
  for (const capitulo of capitulos) {
    for (const fase of [...capitulo.fases, capitulo.escondida].filter(Boolean)) {
      const { ondas } = previaFase(fase);
      for (const i of ondas.flat()) {
        retratos++;
        assert(existsSync(new URL('../../../' + i.retrato, import.meta.url)), i.retrato);
      }
    }
  }
  assert(retratos > 500);
  const fase = capitulos[1].fases[2];
  const html = renderPreviaFase({ ...fase, desbloqueada: false });
  assert.match(html, /Fase bloqueada/);
  assert.doesNotMatch(html, /<img|A vantagem|Ferroada/);
  assert.match(renderPreviaFase({ ...fase, desbloqueada: true }), /chefe-ferroada\.webp/);
});
