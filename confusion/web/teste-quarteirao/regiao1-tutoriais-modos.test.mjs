import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TUTORIAIS_MODOS,
  IDS_TUTORIAIS_MODOS,
  tutorialModoVisto,
  marcarTutorialModoVisto,
  renderBalaoTutorialModo,
  renderDicaCapitulosMini,
  tratarCliqueTutorialModo,
} from './regiao1-tutoriais-modos.js';
import { CAPITULOS_CAMPANHA_MINI } from './regiao1-campanha-mini-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';

test('tutoriais de modos cobrem todos os 9 modos exigidos (sem energia, com ondas e domador) e exibem uma única vez por conta', () => {
  const esperados = [
    'campanha_mini',
    'missoes',
    'torres',
    'calaboucos_rel',
    'reliquias',
    'evolucao_essencias',
    'domadores',
    'ondas',
    'domador_batalha',
  ];
  assert.deepEqual([...IDS_TUTORIAIS_MODOS].sort(), [...esperados].sort());

  const save = criarEstadoInicial();
  assert.equal(renderBalaoTutorialModo(save, 'energia'), '', 'Tutorial de energia não deve mais ser exibido');
  assert.match(TUTORIAIS_MODOS.reliquias.texto, /4 Relíquias.*Arma Única/i);
  for (const id of esperados) {
    assert.ok(TUTORIAIS_MODOS[id].titulo && TUTORIAIS_MODOS[id].texto.length > 20);
    assert.ok(!/energia/i.test(TUTORIAIS_MODOS[id].texto), `Tutorial ${id} não deve mencionar energia`);
    assert.equal(tutorialModoVisto(save, id), false);
    const htmlAntes = renderBalaoTutorialModo(save, id);
    assert.ok(htmlAntes.includes(`data-tut-modo-ok="${id}"`), `HTML deve renderizar botão de dispensa para ${id}`);
  }

  let salvou = 0;
  let fechou = null;
  const ok = tratarCliqueTutorialModo(
    { tutModoOk: 'reliquias' },
    { save, salvar: () => { salvou += 1; }, aoFechar: (id) => { fechou = id; } },
  );
  assert.equal(ok, true);
  assert.equal(salvou, 1);
  assert.equal(fechou, 'reliquias');
  assert.equal(tutorialModoVisto(save, 'reliquias'), true);
  assert.equal(renderBalaoTutorialModo(save, 'reliquias'), '');

  // Marcar novamente é idempotente
  assert.equal(marcarTutorialModoVisto(save, 'reliquias'), false);

  // Persiste após serializar + desserializar (reload / nuvem)
  const rec = desserializarEstado(serializarEstado(save));
  assert.equal(tutorialModoVisto(rec, 'reliquias'), true);
  assert.equal(tutorialModoVisto(rec, 'domadores'), false);
});

test('tutorial da Mini distingue as fases regulares e exige todas as estrelas para a Endless Zone', () => {
  const caps = CAPITULOS_CAMPANHA_MINI;
  assert.equal(caps.length, 12);
  assert.deepEqual(caps.map(c => c.fases.length), [10, 13, 15, ...Array(9).fill(20)]);
  assert.ok(caps.every(c => c.faseEscondida.requisitoEstrelas === c.fases.length * 3));
  const texto = TUTORIAIS_MODOS.campanha_mini.texto;
  assert.match(texto, /12 capítulos.*10 fases no primeiro, 13 no segundo, 15 no terceiro e 20/);
  assert.match(texto, /3★ em todas as fases regulares.*Endless Zone/);
  assert.doesNotMatch(texto, /30★/);
});

test('Mini exibe uma dica por vez e prioriza a seta do capítulo ou das secundárias', () => {
  const save = criarEstadoInicial();
  const inicial = renderDicaCapitulosMini(save, true);
  assert.match(inicial, /data-tut-modo-ok="campanha_mini"/);
  assert.doesNotMatch(inicial, /data-cw-tut-alvo|data-tut-modo-ok="ondas"/);
  marcarTutorialModoVisto(save, 'campanha_mini');
  const ondas = renderDicaCapitulosMini(save, false);
  assert.match(ondas, /data-tut-modo-ok="ondas"/);
  assert.equal(ondas.match(/data-cw-tut-alvo/g)?.length, 1);
  save.idle.campanhaMini = { tutorialSecundariasPendente: true };
  assert.equal(renderDicaCapitulosMini(save, false), '');
  save.idle.campanhaMini.tutorialSecundariasPendente = false;
  marcarTutorialModoVisto(save, 'ondas');
  assert.equal(renderDicaCapitulosMini(save, false), '');
});
