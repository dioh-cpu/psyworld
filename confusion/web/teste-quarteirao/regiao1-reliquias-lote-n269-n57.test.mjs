import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import {
  reliquiasDe,
  concederReliquia,
  equiparReliquia,
  equiparReliquiasRecomendadas,
  filtrarReliquias,
  elementosDaUnidade,
  GUIA_SISTEMA_RELIQUIAS,
} from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';
import * as M from './regiao1-estrategia-regras.js';

// Lote Relíquias (N269 — decisão do João 07/12 21:48: onírico de 2 elementos
// equipa relíquia dos DOIS elementos; N57 — Pânico Contido aplica +20%).
const init = () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial: 'Gotalume', agora: 1_000 });
  // Vaelirion (água+dragão) entra como 2º membro; Gotalume (só água) é o controle.
  save.idle.equipe.push({ uid: 'v0', especie: 'Vaelirion', nivel: 40, xp: 0, tier: 5, estrelas: 3 });
  const vaelirion = save.idle.equipe.find((m) => m.uid === 'v0');
  const gotalume = save.idle.equipe.find((m) => m.especie === 'Gotalume');
  return { save, vaelirion, gotalume };
};
const reliquia = (save, id, parte, elemento) =>
  concederReliquia(save, { id, parte, elemento, raridade: 'rara', conjunto: 'furia' }).reliquia;
const painel = (save, uid, extra = {}) => renderizarPainelReliquias(save, 0, { uid, contextoEquipe: true, ...extra });

test('N269: Vaelirion tem os dois elementos; relíquia de dragão equipa nele', () => {
  const { save, vaelirion, gotalume } = init();
  assert.deepEqual(elementosDaUnidade(vaelirion), ['agua', 'dragao']);
  assert.deepEqual(elementosDaUnidade(gotalume), ['agua']);
  const dragao = reliquia(save, 'rel_dragao', 'coroa', 'dragao');
  const agua = reliquia(save, 'rel_agua', 'amuleto', 'agua');
  const fogo = reliquia(save, 'rel_fogo', 'anel', 'fogo');
  assert.equal(equiparReliquia(save, 'v0', dragao.id).ok, true);
  assert.equal(equiparReliquia(save, 'v0', agua.id).ok, true);
  assert.equal(equiparReliquia(save, 'v0', fogo.id).elementoIncompativel, true);
  assert.equal(equiparReliquia(save, gotalume.uid, dragao.id).elementoIncompativel, true);
});

test('N269: auto-equipar sugere relíquia de dragão para Vaelirion', () => {
  const { save } = init();
  for (const parte of ['coroa', 'amuleto', 'anel', 'talisma']) reliquia(save, `rel_dragao_${parte}`, parte, 'dragao');
  const res = equiparReliquiasRecomendadas(save, 'v0');
  assert.equal(res.ok, true);
  assert.equal(res.equipadas.length, 4);
  assert.ok(res.equipadas.every((r) => r.elemento === 'dragao'));
  assert.equal(filtrarReliquias(save, { elementos: ['agua', 'dragao'] }).length, 4);
});

test('N269: UI mostra a relíquia de dragão e habilita Equipar em Vaelirion', () => {
  const { save, vaelirion, gotalume } = init();
  reliquia(save, 'rel_dragao', 'coroa', 'dragao');
  reliquia(save, 'rel_agua', 'amuleto', 'agua');
  reliquia(save, 'rel_fogo', 'anel', 'fogo');
  const html = painel(save, 'v0');
  // Filtro padrão = os dois elementos do membro, com a opção combinada selecionada.
  assert.match(html, /<option value="agua\+dragao" selected>/);
  // Relíquia de dragão visível (filtro padrão inclui dragão) e equipável.
  assert.match(html, /data-rel-item="rel_dragao"/);
  assert.doesNotMatch(html, /data-rel-eq="rel_dragao"[^>]*disabled/);
  assert.doesNotMatch(html, /Só equipa em Oníricos de Dragão/);
  // Relíquia de água também equipável; a de fogo não aparece no filtro padrão
  // (só água+dragão) — com o filtro em "Todos" ela aparece bloqueada e avisada.
  assert.doesNotMatch(html, /data-rel-eq="rel_agua"[^>]*disabled/);
  assert.doesNotMatch(html, /data-rel-item="rel_fogo"/);
  const htmlTodos = painel(save, 'v0', { elemento: 'todos' });
  assert.match(htmlTodos, /data-rel-eq="rel_fogo"[^>]*disabled/);
  assert.match(htmlTodos, /Só equipa em Oníricos de Fogo/);
  // Controle: em Gotalume (só água), a relíquia de dragão segue bloqueada
  // (com o filtro em "Todos", para ela aparecer na lista).
  const htmlG = painel(save, gotalume.uid, { elemento: 'todos' });
  assert.match(htmlG, /data-rel-eq="rel_dragao"[^>]*disabled/);
  assert.match(htmlG, /Só equipa em Oníricos de Dragão/);
});

test('N269: guia ensina a regra dos dois elementos', () => {
  assert.match(GUIA_SISTEMA_RELIQUIAS.regras[1], /um dos seus elementos \(primário ou secundário\)/);
});

test('N57: Pânico Contido aplica +20% (ataque_pct da relíquia), não +30% fixos', () => {
  const rng = () => 0.5;
  const atacante = M.criarUnidade({ id: 'a', especie: 'Ignavor', nivel: 20, lado: 'a', elemento: 'neutro' });
  const alvo = M.criarUnidade({
    id: 't', especie: 'Ignavor', nivel: 20, lado: 'i', elemento: 'neutro',
    equip: { panicoContido: { limiarHp: 1, ataque_pct: 0.2, turnos: 2, usosPorBatalha: 1 } },
  });
  Object.assign(atacante, { atk: 100, hp: 1000, hpMax: 1000, def: 20 });
  Object.assign(alvo, { atk: 100, hp: 1000, hpMax: 1000, def: 20 });
  const b = M.criarBatalha([atacante], [alvo]);
  while (M.atorAtual(b).id !== 'a') M.executar(b, { tipo: 'defender' }, rng);
  M.executar(b, { tipo: 'atacar', alvo: 't' }, rng);
  assert.equal(alvo.equip.panicoContido.usos, 1);
  assert.equal(alvo.efeitos.ataque_alto.valor, 0.2);
  while (M.atorAtual(b).id !== 't') M.executar(b, { tipo: 'defender' }, rng);
  M.executar(b, { tipo: 'atacar', alvo: 'a' }, rng);
  // base 100 × 1.2 = 120; reduz 20 × 0.55 = 11 → 109. Com o bug (+30%) seria 119.
  assert.equal(b.evento.alvos[0].valor, 109);
});
