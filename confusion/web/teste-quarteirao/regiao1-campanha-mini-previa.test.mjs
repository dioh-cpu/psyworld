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

test('Mini 1-10 destaca as fraquezas do Guardião do Sino, mesmo fora das três dicas gerais', () => {
  const fase = capitulos[0].fases.find(f => f.id === '1-10');
  const { ataques, chefes } = previaFase(fase);
  assert.ok(ataques.slice(0, 3).every(d => !d.contra.includes('luz')));
  assert.deepEqual(chefes, [{ nome:'Guardião do Sino', elemento:'luz', fraquezas:['luz','trevas'] }]);
  assert.match(renderPreviaFase({ ...fase, desbloqueada:true }), /data-cm-previa-chefe><strong>Guardião do Sino · Diurno<\/strong> <span>· Vulnerável a Diurno, Noturno/);
  assert.doesNotMatch(renderPreviaFase({ ...fase, desbloqueada:false }), /Guardião do Sino|Noturno|data-cm-previa-chefe/);
});

test('prévia deduplica o chefe repetido e preserva elementos especiais', () => {
  const op = { chefe:true, nome:'Chefe de teste' };
  const fase = { id:'qa', nivel:18, capitulo:2, desbloqueada:true, ondas:[
    [['Fanalino',18,'trevas',op]], [['Fanalino',18,'trevas',op]], [['Xistolim',18,'fada',{chefe:true,nome:'Chefe Fada'}]],
  ] };
  const html = renderPreviaFase(fase);
  assert.equal((html.match(/data-cm-previa-chefe/g) || []).length, 2);
  assert.match(html, /Chefe de teste · Noturno.*Vulnerável a Diurno, Noturno/);
  assert.match(html, /Chefe Fada · Fada.*Vulnerável a Veneno, Aço/);
});

test('prévia mostra as duas tipagens e não recomenda uma fraqueza cancelada pela outra', () => {
  const fase = { id:'dupla', nivel:18, capitulo:1, desbloqueada:true, ondas:[
    [['Hortigão', 18, 'planta', { chefe:true, nome:'Hortigão de teste' }]],
    [['Riscoar', 10, 'voador']],
  ] };
  const { ondas, ataques, chefes } = previaFase(fase);
  assert.equal(ondas[0][0].elementoSecundario, 'agua');
  assert.equal(ondas[1][0].elementoSecundario, 'fogo');
  assert.equal(ataques.some(({ ataque }) => ataque === 'fogo'), false);
  assert.deepEqual(ataques.find(({ ataque }) => ataque === 'pedra')?.contra, ['voador/fogo']);
  assert.equal(chefes[0].fraquezas.includes('fogo'), false);
  const html = renderPreviaFase(fase);
  assert.match(html, /Hortigão de teste · Planta \/ Água/);
  assert.match(html, /Voador \/ Fogo/);
});
