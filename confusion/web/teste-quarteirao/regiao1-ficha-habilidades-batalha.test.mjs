import test from 'node:test';
import assert from 'node:assert/strict';
import { detalhesHabilidadeBatalha } from './regiao1-batalha-tela.js';

const aliado = { id:'a0', especie:'Sementil', elemento:'planta', cd:[2, 0], efeitos:{} };
const raiz = { nome:'Raiz Viva', tipo:'dano', alvo:'um', cd:3, mult:1.2, efeitos:[{ id:'provocacao' }] };

test('Ficha da carta descreve aliado e habilidade em recarga mesmo no Auto e no turno inimigo', () => {
  const copia = structuredClone(aliado);
  const r = detalhesHabilidadeBatalha(aliado, raiz, 0, { auto:true, turnoInimigo:true });
  assert.deepEqual(r.linhas, [
    ['Tipo','Ataque'], ['Elemento','Planta'], ['Alvo','Um inimigo'],
    ['Recarga base','3 turnos'], ['Multiplicador base','×1,2'],
  ]);
  assert.match(r.estado, /Recarga: 2 turnos/);
  assert.match(r.estado, /turno do inimigo/);
  assert.match(r.estado, /Auto ligado/);
  assert.ok(r.efeitos.some(e => /Provoca/i.test(e)));
  assert.deepEqual(aliado, copia, 'Inspeção não altera HP, recarga ou kit');
});

test('Uma ficha de apoio informa escudo/limpeza e distingue silêncio de habilidade pronta', () => {
  const apoio = { nome:'Espora Verde', tipo:'apoio', alvo:'aliados', cd:2, escudo:.12, limpa:true };
  const ativa = detalhesHabilidadeBatalha(aliado, apoio, 1);
  assert.equal(ativa.estado, 'Pronta');
  assert.ok(ativa.efeitos.includes('Escudo base: 12% do HP máximo do alvo'));
  assert.ok(ativa.efeitos.includes('Remove efeitos negativos do alvo'));
  assert.equal(detalhesHabilidadeBatalha({ ...aliado, efeitos:{ silencio:{ turnos:1 } } }, apoio, 1).estado, 'Silenciada');
});

test('Ficha informa ressurreição e cura com valores do kit efetivo sem tocar a unidade', () => {
  const h = { nome:'Retorno da Alma', tipo:'cura', alvo:'aliado', cd:4, reviver:.5, mult:.216 };
  const antes = structuredClone(h);
  const detalhes = Object.fromEntries(detalhesHabilidadeBatalha(aliado,h,0).linhas);
  assert.match(detalhes.Ressurreição, /caído ainda não substituído.*50% do HP máximo/);
  assert.match(detalhes['Cura base'], /21,6% do HP máximo do alvo \+ 60% do Ataque/);
  assert.doesNotMatch(detalhes['Cura base'], /bônus de 50%/);
  const luz = Object.fromEntries(detalhesHabilidadeBatalha({...aliado,elemento:'luz'},h,0).linhas);
  assert.match(luz['Cura base'], /bônus de 50%/);
  assert.deepEqual(h, antes);
});
