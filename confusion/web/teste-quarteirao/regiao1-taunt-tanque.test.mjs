import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, executar, kitDe } from './regiao1-estrategia-regras.js';
import { KITS, kitDaLinhagemReino } from './regiao1-batalha-habilidades.js';
import { LINHAGENS_REINOS } from './regiao1-kits-reinos.js';

// N94 + N297: o taunt do tanque precisa atrair ataques PARA o tanque.
// 'provocado' no inimigo atingido força o inimigo a mirar quem usou a técnica
// (regiao1-estrategia-regras.js:463-466). 'provocacao' no inimigo faz o próprio
// time focar o inimigo (peso 8 em escolherAlvo) — o taunt invertido.

const efeitoH1 = (kit) => kit[0].efeitos.map((e) => e.id);

test('N94: molde tanque (R3-R12) aplica provocado, não provocacao', () => {
  const pedrapica = LINHAGENS_REINOS.find((l) => l.nome === 'Pedrapica');
  assert.equal(pedrapica.classe, 'tanque');
  const kit = kitDaLinhagemReino(pedrapica);
  assert.equal(kit[0].id, 'bico_de_pedra');
  assert.deepEqual(efeitoH1(kit), ['provocado']);
});

test('N94: kitDe genérico papel defesa aplica provocado, não provocacao', () => {
  const kit = kitDe('EspecieSemKit', 'defesa', 'terra', ['Golpe Teste', 'Defesa Teste', 'Suprema Teste']);
  assert.deepEqual(efeitoH1(kit), ['provocado']);
  assert.equal(kit[0].mult, 1.1);
  assert.equal(kit[0].cd, 1);
});

test('N94/N297: kits escritos à mão do Brotavel e do Abobrisco aplicam provocado', () => {
  assert.deepEqual(KITS.Brotavel[0].efeitos.map((e) => e.id), ['provocado']);
  assert.equal(KITS.Brotavel[0].id, 'raiz_viva');
  assert.deepEqual(KITS['Abobrisco'][0].efeitos.map((e) => e.id), ['provocado']);
  assert.equal(KITS['Abobrisco'][0].id, 'pancada_abobora');
  // Muralha de Ramas continua correta: provocacao aplicada em si (apoio no próprio tanque).
  assert.equal(KITS['Abobrisco'][2].alvo, 'si');
  assert.deepEqual(KITS['Abobrisco'][2].efeitos.map((e) => e.id), ['provocacao', 'defesa_alta']);
});

const unidade = (especie, id, lado, nivel = 5) => criarUnidade({
  id, especie, lado, nivel, tier: 4, estrelas: 1, curvaNivelMiniPiloto: true, baseClasseMini: lado === 'a',
});
const marcarTurno = (b, u) => { b.fila = [u.id]; assert.equal(atorAtual(b), u); };
const usar = (b, u, idx, alvo, rng = () => .1) => {
  marcarTurno(b, u);
  executar(b, { tipo: 'habilidade', idx, alvo }, rng);
  assert.equal(b.evento.hab.id, u.kit[idx].id);
};

test('N94: Sementil INIMIGO usa Raiz Viva e o aliado atingido é forçado a mirar o tanque', () => {
  const a = unidade('Brasinha', 'a', 'a');
  const parceiro = unidade('Gotalume', 'p', 'a');
  const tanque = unidade('Sementil', 'i', 'i');
  const b = criarBatalha([a, parceiro], [tanque], { campanhaMini: true });
  // A cópia inimiga usa o kit canônico, sem o ajuste de aliado.
  assert.deepEqual(tanque.kit[0].efeitos.map((e) => e.id), ['provocado']);
  usar(b, tanque, 0, 'a');
  assert.deepEqual([a.efeitos.provocado?.fonte, a.efeitos.provocado?.turnos], ['i', 2]);
  assert.equal(a.efeitos.provocacao, undefined, 'o aliado não recebe provocacao');
  // O ataque único do aliado provocado é redirecionado para o tanque inimigo.
  marcarTurno(b, a);
  executar(b, { tipo: 'atacar', alvo: 'p' }, () => .1);
  assert.equal(b.evento.alvos[0].id, 'i', 'o alvo único é redirecionado para Sementil');
});

test('N297: Abobrisco INIMIGO usa Pancada de Abóbora e o aliado atingido é forçado a mirar o tanque', () => {
  const a = unidade('Brasinha', 'a', 'a');
  const tanque = unidade('Abobrisco', 'i', 'i');
  const b = criarBatalha([a], [tanque], { campanhaMini: true });
  assert.deepEqual(tanque.kit[0].efeitos.map((e) => e.id), ['provocado']);
  usar(b, tanque, 0, 'a');
  assert.deepEqual([a.efeitos.provocado?.fonte, a.efeitos.provocado?.turnos], ['i', 2]);
  marcarTurno(b, a);
  executar(b, { tipo: 'atacar', alvo: 'i' }, () => .1);
  assert.equal(b.evento.alvos[0].id, 'i');
});
