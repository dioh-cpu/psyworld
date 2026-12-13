import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import {
  preverSubirEstrela, subirEstrela, uidsProtegidosCopiaT6,
} from './regiao1-criacao-regras.js';

// Lote criação N13 + N30 + N202 + N352 + N357 (+ N495/N476, mesmo mecanismo).
// Regra: cópia na formação, com relíquia/Arma Única, inicial ou Brilhante nunca
// é consumida como cópia de estrela; cópia consumida não deixa vínculo órfão.

function saveCom(equipe, extra = {}) {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.equipe = equipe;
  Object.assign(idle, extra);
  return s;
}
const principal = (uid = 'main', extra = {}) => ({ uid, especie: 'Noctarn', nivel: 32, tier: 4, raridade: 4, estrelas: 5, ...extra });
const copia = (uid, extra = {}) => ({ uid, especie: 'Noctarn', nivel: 1, tier: 1, raridade: 1, estrelas: 1, ...extra });

test('N13: proteção de cópias vale para todos os tiers — formação, relíquia e Arma Única', () => {
  const s = saveCom(
    [principal(), copia('q1'), copia('r1'), copia('a1'), copia('livre')],
    {
      formacao: ['q1', null, null, null],
      reliquias: { equipadas: { r1: { anel: 'rel1' } } },
      armasUnicas: { equipadas: { a1: 'noctarn' } },
    },
  );
  // O conjunto de protegidos inclui os três vínculos (antes só formação + relíquias).
  const protegidos = uidsProtegidosCopiaT6(s);
  assert.equal(protegidos instanceof Map, true);
  assert.equal(protegidos.get('q1'), 'A cópia está na formação ativa.');
  assert.equal(protegidos.get('r1'), 'A cópia tem relíquias equipadas.');
  assert.equal(protegidos.get('a1'), 'A cópia tem uma Arma Única equipada.');

  const prev = preverSubirEstrela(s.idle.equipe, 0, null, undefined, uidsProtegidosCopiaT6(s));
  assert.equal(prev.ok, true);
  assert.equal(prev.disponiveis, 1);
  assert.deepEqual(prev.copias.map((c) => c.uid), ['livre']);

  // Seleção manual de cada cópia protegida falha com o motivo específico.
  const mapa = uidsProtegidosCopiaT6(s);
  assert.match(preverSubirEstrela(s.idle.equipe, 0, [1], undefined, mapa).motivo, /formação/);
  assert.match(preverSubirEstrela(s.idle.equipe, 0, [2], undefined, mapa).motivo, /relíquia/);
  assert.match(preverSubirEstrela(s.idle.equipe, 0, [3], undefined, mapa).motivo, /Arma Única/);
  assert.equal(subirEstrela(s, 0, [1]).ok, false);
  assert.equal(subirEstrela(s, 0, [2]).ok, false);
  assert.equal(subirEstrela(s, 0, [3]).ok, false);

  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  assert.deepEqual(s.idle.equipe.map((m) => m.uid), ['main', 'q1', 'r1', 'a1']);
  assert.deepEqual(s.idle.formacao, ['q1', null, null, null]);
  assert.deepEqual(s.idle.reliquias.equipadas, { r1: { anel: 'rel1' } });
  assert.deepEqual(s.idle.armasUnicas.equipadas, { a1: 'noctarn' });

  // Só com cópias protegidas, não há subida — e nada é consumido.
  const soProtegidas = saveCom(
    [principal(), copia('q1'), copia('r1')],
    { formacao: ['q1', null, null, null], reliquias: { equipadas: { r1: { anel: 'rel1' } } } },
  );
  const antes = structuredClone(soProtegidas);
  assert.equal(subirEstrela(soProtegidas, 0).ok, false);
  assert.match(subirEstrela(soProtegidas, 0).motivo, /Faltam cópias/);
  assert.deepEqual(soProtegidas, antes);
});

test('N13 (T6): cópia com Arma Única é protegida mesmo com principal T6 (r133)', () => {
  const t6 = (uid, extra = {}) => ({ uid, especie: 'Ignaraz', nivel: 50, tier: 6, raridade: 6, estrelas: 4, ...extra });
  const s = saveCom(
    [t6('main'), t6('c1'), t6('livre')],
    { armasUnicas: { equipadas: { c1: 'ignaraz' } } },
  );
  assert.equal(uidsProtegidosCopiaT6(s).get('c1'), 'A cópia tem uma Arma Única equipada.');
  assert.match(subirEstrela(s, 0, [1]).motivo, /Arma Única equipada/);
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  assert.deepEqual(s.idle.armasUnicas.equipadas, { c1: 'ignaraz' });
  assert.equal(subirEstrela(s, 0, [1]).ok, false);
});

test('N202: cópia consumida não deixa uid pendurado na formação', () => {
  const s = saveCom(
    [principal(), copia('q1'), copia('livre')],
    { formacao: ['q1', null, null, null] },
  );
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  // A formação segue com a cópia viva; nenhum uid morto aparece nela.
  assert.deepEqual(s.idle.formacao, ['q1', null, null, null]);
  assert.equal(s.idle.equipe.some((m) => m.uid === 'q1'), true);
});

test('N30/N495: relíquia da cópia consumida volta à bolsa, sem órfão em equipadas', () => {
  const s = saveCom(
    [principal(), copia('p1'), copia('livre')],
    { reliquias: { equipadas: { p1: { amuleto: 'rel1' } } } },
  );
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  // O vínculo da cópia viva segue intacto; nenhum uid morto em equipadas.
  assert.deepEqual(s.idle.reliquias.equipadas, { p1: { amuleto: 'rel1' } });
  assert.equal(s.idle.equipe.some((m) => m.uid === 'p1'), true);

  // A limpeza do loop (espelha a fusão) é exercitada: entrada de equipadas sem
  // nenhuma parte válida não protege a cópia, e some quando ela é consumida.
  const s2 = saveCom(
    [principal(), copia('p2')],
    { reliquias: { equipadas: { p2: {} } } },
  );
  const r2 = subirEstrela(s2, 0);
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.consumidas.map((c) => c.uid), ['p2']);
  assert.deepEqual(s2.idle.reliquias.equipadas, {});
});

test('N352: o Onírico inicial não pode ser consumido como cópia', () => {
  const s = saveCom([principal(), copia('ini', { inicial: true, origem: 'inicial', nivel: 5, tier: 4 })]);
  assert.equal(preverSubirEstrela(s.idle.equipe, 0).ok, false);
  assert.match(subirEstrela(s, 0).motivo, /Faltam cópias/);
  assert.equal(subirEstrela(s, 0, [1]).ok, false);
  assert.match(subirEstrela(s, 0, [1]).motivo, /inicial/);
  assert.deepEqual(s.idle.equipe.map((m) => m.uid), ['main', 'ini']);

  // Com uma cópia livre junto, o inicial sobrevive e a livre é consumida.
  const s2 = saveCom([principal(), copia('ini', { inicial: true, origem: 'inicial', nivel: 5, tier: 4 }), copia('livre')]);
  const r2 = subirEstrela(s2, 0);
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.consumidas.map((c) => c.uid), ['livre']);
  assert.equal(s2.idle.equipe.some((m) => m.uid === 'ini'), true);

  // O provisório 'inicial-padrao' também é bloqueado, como na fusão.
  const s3 = saveCom([principal(), copia('pad', { origem: 'inicial-padrao', nivel: 5, tier: 4 })]);
  assert.equal(subirEstrela(s3, 0).ok, false);

  // O principal pode ser o inicial — a regra só protege as cópias.
  const s4 = saveCom([principal('main', { inicial: true, origem: 'inicial' }), copia('livre')]);
  assert.equal(subirEstrela(s4, 0).ok, true);
});

test('N357: a cópia Brilhante (Shiny) não pode ser consumida como cópia', () => {
  // A shiny Nv.1 iria para o topo da ordenação por menor nível — agora é bloqueada.
  const s = saveCom([principal(), copia('sh1', { shiny: true }), copia('livre', { nivel: 10 })]);
  const prev = preverSubirEstrela(s.idle.equipe, 0);
  assert.equal(prev.ok, true);
  assert.deepEqual(prev.copias.map((c) => c.uid), ['livre']);
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  assert.equal(s.idle.equipe.some((m) => m.uid === 'sh1'), true);
  assert.equal(subirEstrela(s, 0, [1]).ok, false);
  assert.match(subirEstrela(s, 0, [1]).motivo, /Brilhante/);

  // Variante `brilhante: true` conta como shiny, como em ehShiny.
  const s2 = saveCom([principal(), copia('sh2', { brilhante: true })]);
  assert.equal(subirEstrela(s2, 0).ok, false);

  // O principal pode ser shiny — a regra só protege as cópias.
  const s3 = saveCom([principal('main', { shiny: true }), copia('livre')]);
  assert.equal(subirEstrela(s3, 0).ok, true);
});

test('N476: Arma Única da cópia consumida não deixa vínculo órfão', () => {
  const s = saveCom(
    [principal(), copia('a1'), copia('livre')],
    { armasUnicas: { equipadas: { a1: 'noctarn' } } },
  );
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumidas.map((c) => c.uid), ['livre']);
  // O vínculo segue apontando para um uid vivo; nenhum órfão em equipadas.
  assert.deepEqual(s.idle.armasUnicas.equipadas, { a1: 'noctarn' });
  assert.equal(s.idle.equipe.some((m) => m.uid === 'a1'), true);

  // Só com a cópia de arma, não há subida — e o vínculo não vira órfão.
  const s2 = saveCom(
    [principal(), copia('a1')],
    { armasUnicas: { equipadas: { a1: 'noctarn' } } },
  );
  assert.equal(subirEstrela(s2, 0).ok, false);
  assert.deepEqual(s2.idle.armasUnicas.equipadas, { a1: 'noctarn' });
});

test('N496 subirEstrela remapeia equipeCombate (índices) para as mesmas unidades', () => {
  const s = saveCom(
    [principal('u0'), copia('u1'), { uid: 'u2', especie: 'Gotalume', nivel: 5, tier: 1, raridade: 1, estrelas: 1 }],
    { equipeCombate: [0, 2], formacao: ['u0', 'u2', null, null] },
  );
  const r = subirEstrela(s, 0);
  assert.equal(r.ok, true, r.motivo);
  assert.deepEqual(s.idle.equipeCombate.map((i) => s.idle.equipe[i]?.uid), ['u0', 'u2']);
});
