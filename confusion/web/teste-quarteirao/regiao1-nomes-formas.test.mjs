import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES } from '../species.js';
import { entradasCodex, entradasCodexComEvolucoes } from './regiao1-codex-ui.js';
import { formasComNome, formasLegadasComNome, formaExibidaDoIndividuo } from './regiao1-nomes-formas.js';
import { renderResultadoPermanente } from './regiao1-invocacao-resultado-ui.js';
import { poolBanner } from './regiao1-exp-regras.js';

test('19 linhagens viram 38 entradas adicionais sem duplicar espécies ou IDs', () => {
  const s={equipe:[{especie:'Melifalcão',formaFase:2,tier:4,shiny:true}]};
  const antes=structuredClone(s), catalogo=entradasCodex(s), vista=entradasCodexComEvolucoes(catalogo);
  assert.equal(vista.length-catalogo.length,38);
  const nomes=vista.map(e=>e.nome.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase());
  assert.equal(new Set(nomes).size,vista.length);
  assert.equal(new Set(vista.map(e=>e.id)).size,vista.length);
  const achar=nome=>vista.find(e=>e.nome===nome);
  assert.equal(achar('Meligrifo').nomeCanonico,'Melifalcão');
  assert.equal(achar('Meligrifo').tierOrigem,4);
  assert.equal(achar('Meligrifo').estado,'obtido');
  assert.deepEqual(achar('Meligrifo').variantesNaColecao,['brilhante']);
  assert.equal(achar('Meligrifão').estado,'desconhecido');
  assert.match(achar('Melifalcão').arte,/01\.png$/);
  assert.match(achar('Meligrifo').arte,/02\.png$/);
  assert.match(achar('Meligrifão').arte,/03\.png$/);
  assert.deepEqual(s,antes);
  assert.equal(Object.hasOwn(ESPECIES,'Meligrifo'),false);
  assert.equal(poolBanner().some(e=>e.especie==='Meligrifo'),false);
  assert.equal(poolBanner().filter(e=>e.especie==='Melifalcão').length,1);
  assert.equal(Object.keys(ESPECIES).filter(nome=>formasLegadasComNome(nome).length===3).length,19);
});

test('resultado de invocação usa nome e arte da forma realmente presente, sem renomear seu UID', () => {
  const ato={ uid:'b1',especie:'Melifalcão',formaFase:2,tier:4 };
  const save={idle:{equipe:[ato]}};
  const html=renderResultadoPermanente({save,lote:[ato],arteCarta:()=>'',arteIndividuo:()=>''});
  assert.match(html,/b1/);
  assert.match(html,/Meligrifo/);
  assert.match(html,/melifalcao\/02\.png/);
  assert.equal(formaExibidaDoIndividuo({especie:'Melifalcão',tier:5}).nome,'Melifalcão');
  assert.equal(formaExibidaDoIndividuo({especie:'Vitrarco',tier:4}).nome,'Vitraguarda');
  assert.equal(formasComNome('Abyssar').length,0);
});
