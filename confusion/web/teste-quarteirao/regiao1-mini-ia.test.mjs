import test from 'node:test';
import assert from 'node:assert/strict';
import { criarUnidade, criarBatalha, decidir, criarRng, atorAtual, passoAuto } from './regiao1-estrategia-regras.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
import { multElemento } from '../core.js';

const fixo = () => 0.05;
const unidade = (id, especie, elemento, lado = 'a', nivel = 10) =>
  criarUnidade({ id, especie, lado, elemento, nivel });
const golpe = { tipo: 'dano', alvo: 'inimigo', mult: 1, cd: 2 };

test('alvo inimigo Mini prioriza abate provável, depois vantagem e neutro, sem ler rolagem de dano', () => {
  const a = unidade('a', 'Brasinha', 'fogo'), c = unidade('c', 'Bronzelo', 'metal'), t = unidade('t', 'Sementil', 'planta');
  const i = unidade('i', 'Gotalume', 'agua', 'i');
  i.kit = [golpe]; i.atk = 30; i.cd = [0];
  [a, c, t].forEach(u => { u.hp = u.hpMax = 100; u.def = 0; });
  const b = criarBatalha([t, c, a], [i], { campanhaMini: true });
  let rolagens = 0;
  assert.equal(decidir(b, i, () => { rolagens++; return 0.05; }).alvo, 'a');
  assert.equal(rolagens, 2);
  c.hp = 10;
  assert.equal(decidir(b, i, fixo).alvo, 'c');
  c.efeitos.escudo = { valor: 60, turnos: 2 };
  assert.equal(decidir(b, i, fixo).alvo, 'a');
  a.efeitos.invencivel = { turnos: 1 };
  assert.equal(decidir(b, i, fixo).alvo, 'c');
  i.cd[0] = 1;
  assert.deepEqual(decidir(b, i, fixo), { tipo: 'atacar', alvo: 'c' });
});

test('preserva provocação ponderada, cura, área, auto aliado e modos não Mini', () => {
  const t = unidade('t', 'Sementil', 'planta'), a = unidade('a', 'Brasinha', 'fogo');
  const i = unidade('i', 'Gotalume', 'agua', 'i'), j = unidade('j', 'Tatuveludo', 'terra', 'i');
  i.kit = [golpe]; i.cd = [0];
  const b = criarBatalha([t, a], [i, j], { campanhaMini: true });
  assert.equal(decidir(b, i, fixo).alvo, 'a');
  t.efeitos.provocacao = { turnos: 2 };
  const rngProvocacao = () => 0.75;
  assert.deepEqual(decidir(b, i, rngProvocacao), decidir({ ...b, campanhaMini: false }, i, rngProvocacao));
  assert.equal(decidir(b, i, rngProvocacao).alvo, undefined);
  delete t.efeitos.provocacao;
  for (const alvo of ['todos', 'aleatorio']) {
    i.kit = [{ ...golpe, alvo }];
    assert.deepEqual(decidir(b, i, fixo), decidir({ ...b, campanhaMini: false }, i, fixo));
  }
  i.kit = [{ tipo: 'cura', alvo: 'aliado', mult: 0.4, cd: 2 }];
  j.hp = 1;
  assert.deepEqual(decidir(b, i, fixo), { tipo: 'habilidade', idx: 0, alvo: j.id });
  assert.deepEqual(decidir(b, a, fixo), decidir({ ...b, campanhaMini: false }, a, fixo));
  i.kit = [golpe];
  assert.equal(decidir({ ...b, campanhaMini: false }, i, () => 0.75).alvo, undefined);
});

const montar = (fase, inicial, nivel, miniIA = true) => {
  const aliados = [inicial, 'Cervomusgo', 'Tatuveludo', 'Fanalino'].map((especie, i) =>
    criarUnidade({ id: 'a' + i, especie, nivel: nivel - Math.min(i, 2), lado: 'a',
      tier: [4, 3, 2, 2][i], estrelas: 1, baseClasseMini: true }));
  const ondas = fase.ondas.map((o, w) => o.map(([especie, nivel, elemento, opts], i) =>
    criarUnidade({ id: `w${w}_${i}`, especie, nivel, elemento, lado: 'i', bonus: opts?.bonus || {} })));
  return criarBatalha(aliados, ondas[0], { domador: criarEstadoDomadorBatalha(criarEstadoInicial(), 'azazel'),
    ondas: ondas.slice(1), campanhaMini: miniIA });
};

test('Mini 1-3 e 1-4: um golpe da onda real prefere alvo com vantagem', () => {
  for (const [id, inimigo, alvo] of [['1-3','Peninha','Fanalino'], ['1-4','Manguito','Tatuveludo']]) {
    const b = montar(FASES_CAMPANHA_POR_ID[id], 'Brasinha', 10);
    const x = b.inimigos.find(u => u.especie === inimigo);
    const f = b.aliados.find(u => u.especie === alvo);
    assert.ok(x && f, id);
    assert.ok(multElemento(x.elemento, f.elemento) > 1, id);
    for (const u of b.aliados) { u.hp = u.hpMax = 10000; u.def = 0; }
    b.fila = [x.id]; x.kit = [golpe]; x.cd = [0];
    assert.equal(atorAtual(b).id, x.id);
    assert.equal(decidir(b, x, fixo).alvo, f.id);
    passoAuto(b, fixo);
    assert.equal(b.evento.alvos[0].id, f.id);
  }
});

test('1-1..1-3 com a flag Mini real e os mesmos times do QA mantêm no mínimo 95% de vitórias', () => {
  for (const [num, nivel] of [[1, 5], [2, 7], [3, 8]]) {
    const fase = FASES_CAMPANHA_POR_ID['1-' + num];
    for (const especie of ['Brasinha', 'Gotalume', 'Sementil', 'Solinho', 'Penumbrio']) {
      let vitorias = 0;
      for (let s = 0; s < 100; s++) {
        const b = montar(fase, especie, nivel);
        const rng = criarRng(100 + s * 17 + num);
        while (!b.fim) passoAuto(b, rng);
        vitorias += Number(b.fim === 'vitoria');
      }
      assert.ok(vitorias >= 95, `${fase.id}, ${especie}: ${vitorias}%`);
    }
  }
});
