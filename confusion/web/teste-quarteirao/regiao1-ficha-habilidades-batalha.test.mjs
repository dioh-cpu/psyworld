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
