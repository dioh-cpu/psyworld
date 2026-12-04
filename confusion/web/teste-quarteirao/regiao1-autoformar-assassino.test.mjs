import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFormarParaFase, membrosFormacao } from './regiao1-exp-regras.js';
import { avaliarEstrelasFase, campanhaMiniDe, iniciarFaseCampanhaMini, FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { atributosPreviaMini, avisoComposicaoPreviaMini, equipeDaPreviaMini, prepararEquipeDaMini } from './regiao1-campanha-mini-equipe.js';

import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { prepararAliadoDaArena } from './regiao1-batalha-tela.js';

const fase = FASES_CAMPANHA_POR_ID['1-5'];
const base = ['Brasinha','Gotalume','Sementil','Penacrista'].map((especie,i) => ({ uid:`a${i}`, especie,nivel:15,tier:4 }));
const criarSave = (...extras) => ({idle:{equipe:[...base,...extras],formacao:base.map(m=>m.uid)}});
const aviso = (s) => avisoComposicaoPreviaMini(fase, equipeDaPreviaMini(s), s.idle.equipe);

test('Mini 1-5 inclui um Assassino da reserva e a própria arena reconhece a classe', () => {
  assert.deepEqual([fase.condicaoEstrela3.valor, fase.condicaoEstrela3.minimo], ['assassino', 1]);
  const s = criarSave({uid:'res', especie:'Vesprata', nivel:4});
  assert.match(aviso(s), /Auto formar inclui/);
  const r = autoFormarParaFase(s, fase);
  assert.ok(r.formacao.includes('res'));
  assert.equal(r.objetivoPendente, undefined);
  assert.equal(aviso(s), '');
  const aliados = atributosPreviaMini(s, equipeDaPreviaMini(s));
  assert.equal(aliados.filter(u => u.classe === 'assassino').length, 1);
  assert.equal(avaliarEstrelasFase(fase, { fim:'vitoria', aliados }).estrela3, true);
});

test('Mini 1-5 sem Assassino explica a limitação, sem impedir luta nem conceder a estrela', () => {
  const s = criarSave();
  assert.match(aviso(s), /0 de 1.*Assassino.*pode lutar/);
  const r = autoFormarParaFase(s, fase);
  assert.match(r.objetivoPendente.mensagem, /Assassino.*0 de 1/);
  const aliados = atributosPreviaMini(s, equipeDaPreviaMini(s));
  assert.ok(aliados.every(u => u.classe !== 'assassino'));
  assert.equal(avaliarEstrelasFase(fase, { fim:'vitoria', aliados }).estrela3, false);
});

test('elenco relatado: Auto Formar → save/reload → luta 1-5 preserva os Assassinos', () => {
  const s = criarEstadoInicial();
  const agora = 123_000_000;
  garantirEstadoIdle(s, agora);
  s.idle.equipe = [
    { uid:'pen', especie:'Penacrista', nivel:4, tier:5, formaFase:2 },
    { uid:'ris', especie:'Riscoar', nivel:1, tier:1, formaFase:1 },
    { uid:'gla', especie:'Glacita', nivel:1, tier:1, formaFase:1 },
    { uid:'mel', especie:'Melifalcão', nivel:1, tier:3, formaFase:2 },
    { uid:'sal', especie:'Saligarra', nivel:11, tier:3, formaFase:2 },
  ];
  // Formação manual antiga + índices legados não devem sobrepor o botão.
  s.idle.formacao = ['pen', null, null, null];
  s.idle.equipeCombate = [0];
  campanhaMiniDe(s).fases['1-4'] = {vencida:true, estrelas:3};

  assert.match(aviso(s), /Auto formar inclui/);
  const auto = autoFormarParaFase(s, fase);
  assert.ok(auto.formacao.includes('sal'));
  assert.equal(auto.objetivoPendente, undefined);

  const recarregado = desserializarEstado(serializarEstado(s));
  const ini = iniciarFaseCampanhaMini(recarregado, '1-5', { agoraMs: agora, batalhaId:'qa-elenco-joao' });
  assert.equal(ini.ok, true);
  const idle = garantirEstadoIdle(recarregado, agora);
  // Mesma leitura de membros/vagas e preparação de aliado do fluxo de Lutar.
  const emLuta = membrosFormacao(idle);
  assert.deepEqual(emLuta.map(({m})=>m.uid), auto.formacao);
  assert.deepEqual(equipeDaPreviaMini(recarregado).map(m=>m?.uid), auto.formacao);
  const aliados = emLuta.map(({m},i) => prepararAliadoDaArena(prepararEquipeDaMini(m), i, {save:recarregado, campanhaMini:true}));
  assert.equal(aliados.find(u => u.especie === 'Saligarra')?.classe, 'assassino');
  assert.ok(aliados.filter(u => u.classe === 'assassino').length >= 3);
  assert.equal(avaliarEstrelasFase(ini.fase, { fim:'vitoria', aliados }).estrela3, true);
});
