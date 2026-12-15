import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainelDomadores, tratarCliqueDomadores } from './regiao1-domadores-ui.js';
import { domadoresDe } from './regiao1-domadores-regras.js';

test('perfis mostram estado, barra própria e três habilidades, preservando bloqueio por capítulo', () => {
  const save = { idle: { hw: { pocoes: { pocao_xp_p: 1 } } } };
  const render = () => renderizarPainelDomadores(save);
  const html = render();
  assert.match(html, /data-domador="azazel"[\s\S]*?data-estado="ativo">Em apoio/);
  assert.match(html, /data-domador="manipulador"[\s\S]*?data-estado="bloqueado">Bloqueado/);
  assert.equal((html.match(/class="dom-aux-skill"/g) || []).length, 6);
  assert.match(html, /value="0" max="120" aria-label="XP de Azazel"/);
  assert.match(html, /Capítulo 2 da Campanha Mini/);
  assert.match(html, /data-dom-desbl="manipulador:1"/);
  assert.doesNotMatch(html, /data-dom-desbl="manipulador:0"/);
  save.idle.campanhaMini = { capitulosConcluidos: { 2: true } };
  assert.match(render(), /data-dom-desbl="manipulador:0"/);
});

test('controles da aba continuam usando XP e seleção do auxiliar, não do Domador protagonista', () => {
  const save = { idle: { jogador: { xp: 211 }, hw: { pocoes: { pocao_xp_p: 1 } }, campanhaMini: { capitulosConcluidos: { 2: true } } } };
  const contexto = { save, salvar() {}, mostrarToast() {}, render() {} };
  assert.ok(tratarCliqueDomadores({ domDesbl: 'manipulador:0' }, contexto));
  assert.ok(tratarCliqueDomadores({ domSel: 'manipulador' }, contexto));
  assert.ok(tratarCliqueDomadores({ domXp: 'manipulador:pocao_xp_p' }, contexto));
  assert.equal(domadoresDe(save).ativo, 'manipulador');
  assert.ok(domadoresDe(save).progresso.manipulador.xp > 0);
  assert.equal(save.idle.jogador.xp, 211);
  assert.equal(save.idle.hw.pocoes.pocao_xp_p, 0);
});

test('poção de XP do Domador: duplo clique não consome duas vezes', () => {
  const save = { idle: { hw: { pocoes: { pocao_xp_p: 3, pocao_xp_m: 1 } } } };
  const contexto = { save, salvar() {}, mostrarToast() {}, render() {} };
  // 1º clique usa 1; o 2º do duplo clique cai no botão recriado, ainda
  // habilitado (saldo cobre outra dose), e não pode consumir de novo.
  assert.ok(tratarCliqueDomadores({ domXp: 'azazel:pocao_xp_p' }, contexto));
  assert.ok(tratarCliqueDomadores({ domXp: 'azazel:pocao_xp_p' }, contexto));
  assert.equal(save.idle.hw.pocoes.pocao_xp_p, 2);
  // Outra poção no mesmo Domador não é afetada pela trava.
  assert.ok(tratarCliqueDomadores({ domXp: 'azazel:pocao_xp_m' }, contexto));
  assert.equal(save.idle.hw.pocoes.pocao_xp_m, 0);
});
