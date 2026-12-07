import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import {
  DOMADORES_POR_ID,
  habilidadesEscaladasDomador,
  criarEstadoDomadorBatalha,
  desbloquearDomador,
  ganharXpDomador,
  selecionarDomadorAtivo,
  xpTotalDomadorAuxiliar,
} from './regiao1-domadores-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';

const rng = M.criarRng(7);
const u = (id, esp, lado, nivel = 10, papeis = {}, extras = {}) => M.criarUnidade({ id, especie: esp, nivel, lado, papeis, ...extras });
const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 60_000_000);
  return s;
};
const saveManipuladorNv = (nivel) => {
  const s = novoSave();
  s.recompensas.diamantes = 1500;
  assert.equal(desbloquearDomador(s, 'manipulador', { pagarDiamantes: true }).ok, true);
  assert.equal(ganharXpDomador(s, 'manipulador', xpTotalDomadorAuxiliar(nivel)).nivel, nivel);
  assert.equal(selecionarDomadorAtivo(s, 'manipulador').ok, true);
  return s;
};
// Põe o ator no início da fila e executa a ação dele (padrão usado em regiao1-batalha.test.mjs).
const agirComo = (b, id, acao, r = rng) => {
  M.atorAtual(b);
  b.fila = [id, ...b.fila.filter((x) => x !== id)];
  b.iniciado = `${b.rodada}:${id}`;
  M.executar(b, acao, r);
};

test('N58: passiva do Domador ativo é aplicada aos aliados na entrada da batalha', () => {
  const base = M.criarBatalha([u('a0', 'Noctarn', 'a', 30)], [u('i0', 'Brotavel', 'i', 5)]);
  const domAzazel = criarEstadoDomadorBatalha(novoSave()); // Azazel Nv.1: +6% vida, +4% ataque
  assert.deepEqual(domAzazel.passiva, { vidaPct: 0.06, ataquePct: 0.04, defesaPct: 0, critico: 0 });
  const comAzazel = M.criarBatalha([u('a0', 'Noctarn', 'a', 30)], [u('i0', 'Brotavel', 'i', 5)], { domador: domAzazel });
  assert.equal(comAzazel.aliados[0].atk, Math.round(base.aliados[0].atk * 1.04));
  assert.equal(comAzazel.aliados[0].hpMax, Math.round(base.aliados[0].hpMax * 1.06));
  assert.equal(comAzazel.aliados[0].hp, comAzazel.aliados[0].hpMax);
  assert.equal(comAzazel.domador.passivaAplicada.ataquePct, 0.04);
  // Inimigos não recebem a passiva
  assert.equal(comAzazel.inimigos[0].atk, base.inimigos[0].atk);
  assert.equal(comAzazel.inimigos[0].hpMax, base.inimigos[0].hpMax);

  // Manipulador Nv.1: +8% ataque e +5% crítico
  const domManip = criarEstadoDomadorBatalha(saveManipuladorNv(1));
  const comManip = M.criarBatalha([u('a0', 'Noctarn', 'a', 30)], [u('i0', 'Brotavel', 'i', 5)], { domador: domManip });
  assert.equal(comManip.aliados[0].atk, Math.round(base.aliados[0].atk * 1.08));
  assert.equal(comManip.aliados[0].criticoDomador, 0.05);
});

test('N96: buff da S2 do Domador dura o descrito (2 turnos; 3 no rank 3, Nv. 45)', () => {
  // A escala já existe: rank 3 amplia turnos 2 -> 3
  assert.equal(habilidadesEscaladasDomador('manipulador', 45)[1].efeitos[0].turnos, 3);
  assert.equal(habilidadesEscaladasDomador('manipulador', 1)[1].efeitos[0].turnos, 2);

  for (const [nivel, esperado] of [[45, 3], [1, 2]]) {
    const dom = criarEstadoDomadorBatalha(saveManipuladorNv(nivel));
    const b = M.criarBatalha([u('a0', 'Noctarn', 'a', 30)], [u('i0', 'Brotavel', 'i', 5)], { domador: dom });
    b.domador.recargas = [1, 0, 5]; // só a S2 pronta (prioridade Suprema -> Técnica -> Golpe)
    agirComo(b, 'a0', { tipo: 'atacar', alvo: 'i0' });
    assert.ok(b.eventoDomador, `Nv.${nivel}: domador deveria ter agido`);
    assert.equal(b.eventoDomador.hab.id, 'sincronia_telecinetica');
    assert.equal(b.aliados[0].efeitos.ataque_alto.turnos, esperado, `Nv.${nivel}: ataque_alto deveria durar ${esperado} turnos`);
    assert.equal(b.aliados[0].efeitos.veloz.turnos, esperado, `Nv.${nivel}: veloz deveria durar ${esperado} turnos`);
  }
});

test('N97: S2 do Manipulador descreve o alvo único (o Onírico mais forte)', () => {
  const desc = DOMADORES_POR_ID.manipulador.habilidades[1].desc;
  assert.match(desc, /Onírico mais forte/);
  assert.doesNotMatch(desc, /dos 4 Oníricos/);
  // A S2 do Azazel já descrevia corretamente e não muda
  assert.equal(DOMADORES_POR_ID.azazel.habilidades[1].desc, 'Eleva o ataque e a velocidade do Onírico mais forte.');
});

test('N103: chefe morta no meio do Enxame Dourado não deixa o enxame no campo', async () => {
  const { specChefeReino } = await import('./regiao1-kits-reinos.js');
  const [nome, nv, el, op] = specChefeReino(2, 40);
  const rainha = Object.assign(M.criarUnidade({ id: 'x', especie: nome, nivel: nv, lado: 'i', elemento: el, bonus: op.bonus }), { chefe: true });
  assert.equal(rainha.kit[1].nome, 'Enxame Dourado');
  rainha.hp = 5; // morre com o primeiro contra-ataque
  rainha.emFuria = true; // sem isso, verificarFuria curaria 10% do hpMax antes do golpe
  const time = ['Ignavor', 'Vaelith', 'Brotavel', 'Solarin'].map((e, i) => u(`a${i}`, e, 'a', 40, {}, { equip: { contraAtaque: 1 } }));
  for (const a of time) { a.hpMax *= 50; a.hp = a.hpMax; }
  const b = M.criarBatalha(time, [rainha]);
  agirComo(b, 'x', { tipo: 'habilidade', idx: 1 }, () => 0); // rng 0: contra-ataque sempre dispara
  assert.equal(rainha.hp, 0);
  assert.equal(b.evento.enxame, undefined);
  assert.equal(b.campos?.length || 0, 0); // nenhum campo criado (b.campos nem é inicializado)

  // Fronteira (regiao1-batalha.test.mjs, "fim simultâneo por campos persistentes"):
  // campo colocado com a fonte VIVA continua picando mesmo depois que a fonte morre
  // — só a CRIAÇÃO após a queda é proibida. O teste do endless cobre o caso
  // simultâneo; aqui só se registra que tickCampos não ganhou guarda de hp.
  const b2 = M.criarBatalha(['Ignavor', 'Vaelith'].map((e, i) => u(`a${i}`, e, 'a', 40)), [u('i0', 'Brotavel', 'i', 5)]);
  const fonte = b2.inimigos[0];
  b2.campos = [{ id: 'enx1', lado: 'a', fonte: fonte.id, turnos: 3, mult: 5, elemento: 'trevas', chance: 0, nome: 'Enxame Dourado' }];
  fonte.hp = 0; // a fonte morreu DEPOIS da colocação (o campo já existia)
  const hpAntes = b2.aliados.map((a) => a.hp);
  M.atorAtual(b2); // nova rodada -> tickCampos
  assert.ok(b2.aliados.some((a, k) => a.hp < hpAntes[k])); // o campo legítimo continua picando
  assert.ok((b2.antes || []).some((e) => e.efeito === 'enxame'));
});

test('N154: Domador de dano não desperdiça a habilidade pronta na virada de onda', () => {
  const dom = criarEstadoDomadorBatalha(novoSave()); // Azazel: S1 de dano, cd 1
  const a = u('a0', 'Noctarn', 'a', 40);
  const i0 = u('i0', 'Brotavel', 'i', 5);
  i0.hp = 1; // o aliado abate com o ataque básico
  const i1 = u('i1', 'Brotavel', 'i', 5);
  const b = M.criarBatalha([a], [i0], { domador: dom, ondas: [[i1]] });
  b.domador.recargas = [0, 3, 5]; // S1 pronta
  agirComo(b, 'a0', { tipo: 'atacar', alvo: 'i0' });
  assert.equal(b.inimigos[0].id, 'i1');
  assert.equal(b.onda, 2);
  assert.equal(b.eventoDomador, undefined);
  assert.equal(b.domador.recargas[0], 0); // recarga preservada para a onda seguinte
});
