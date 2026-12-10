import test from 'node:test';
import assert from 'node:assert/strict';
import { bausDisponiveisCampanhaMini, campanhaMiniDe, coletarBausDisponiveisCampanhaMini, resgatarReliquiaPrimeiraVitoriaMini, statusCapitulo, ultimaFaseDoCapitulo } from './regiao1-campanha-mini-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { concederReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';

function fases(s, capitulo, n, estrelas = 3, pagas = true) {
  const cm = campanhaMiniDe(s);
  for (let i = 1; i <= n; i++) {
    const id = `${capitulo}-${i}`;
    cm.fases[id] = { vencida: true, estrelas, concluidas: 1 };
    if (pagas) cm.bausFasePagos[id] = true;
  }
  return cm;
}

test('12★ e zero baús de fase: 10★ habilita coleta do capítulo atual e só paga uma vez', () => {
  const s = criarEstadoInicial();
  const cm = fases(s,1,4);
  assert.equal(statusCapitulo(s,1).estrelas,12);
  assert.equal(bausDisponiveisCampanhaMini(s).length,0);
  assert.deepEqual(bausDisponiveisCampanhaMini(s,1).map(x=>x.chave), ['cap:1:10']);
  assert.equal(coletarBausDisponiveisCampanhaMini(s,1).coletados[0].premios.diamantes,100);
  assert.deepEqual(cm.bausCapituloPagos,{'1:10':true});
  const salvo=desserializarEstado(serializarEstado(s));
  assert.deepEqual(coletarBausDisponiveisCampanhaMini(salvo,1), { coletados:[],falhas:[] });
  assert.equal(salvo.recompensas.diamantes,100);
});

test('mantém fases de outros capítulos, mas só resgata marcos alcançados no capítulo aberto', () => {
  const s=criarEstadoInicial();
  const cm=fases(s,1,ultimaFaseDoCapitulo(1),2,false); // 20★ e C2 aberta.
  fases(s,2,4,3,false); // 12★ e quatro baús.
  fases(s,3,4,3,false); // C3 permanece bloqueado.
  assert.equal(bausDisponiveisCampanhaMini(s,3).some(x=>x.capitulo===3),false);
  assert.deepEqual(bausDisponiveisCampanhaMini(s,1).map(x=>x.chave),
    ['fase:2-1','fase:2-2','fase:2-3','fase:2-4','cap:1:10','cap:1:20']);
  const r=coletarBausDisponiveisCampanhaMini(s,1);
  assert.equal(r.coletados.length,6);
  assert.deepEqual(cm.bausCapituloPagos,{'1:10':true,'1:20':true});
  assert.deepEqual(bausDisponiveisCampanhaMini(s,2).map(x=>x.chave),['cap:2:10']);
  assert.deepEqual(bausDisponiveisCampanhaMini(s,1),[]);
});

test('30★ com bolsa cheia não é marcada paga; outro marco do lote segue resgatável', () => {
  const s=criarEstadoInicial();
  const cm=fases(s,1,ultimaFaseDoCapitulo(1));
  const rel=reliquiasDe(s);
  while (rel.bolsa.length < rel.capacidade) concederReliquia(s,{rng:()=>.5});
  const r=coletarBausDisponiveisCampanhaMini(s,1);
  assert.deepEqual(r.coletados.map(x=>x.chave),['cap:1:10','cap:1:20']);
  assert.equal(r.falhas.length,1);
  assert.equal(r.falhas[0].chave,'cap:1:30');
  assert.match(r.falhas[0].motivo,/lotada/);
  assert.equal(cm.bausCapituloPagos['1:30'],undefined);
  rel.bolsa.pop();
  assert.equal(coletarBausDisponiveisCampanhaMini(s,1).coletados[0].chave,'cap:1:30');
  assert.equal(cm.bausCapituloPagos['1:30'],true);
});

test('baú da fase escondida aparece para coleta e paga uma única vez', () => {
  const s = criarEstadoInicial();
  const cm = fases(s, 1, ultimaFaseDoCapitulo(1));
  cm.fases['1-escondida'] = { vencida: true, estrelas: 3, concluidas: 1 };
  assert.equal(bausDisponiveisCampanhaMini(s)[0].faseId, '1-escondida');
  assert.equal(coletarBausDisponiveisCampanhaMini(s).coletados[0].premios.diamantes, 20);
  assert.equal(coletarBausDisponiveisCampanhaMini(s).coletados.length, 0);
});

test('a relíquia da primeira vitória pendente sobrevive ao save e só é entregue uma vez', () => {
  const s = criarEstadoInicial();
  campanhaMiniDe(s).reliquiasPendentes = { '1-5': true };
  const recarregado = desserializarEstado(serializarEstado(s));
  assert.equal(resgatarReliquiaPrimeiraVitoriaMini(recarregado, '1-5', () => 0.5).reliquia.raridade, 'comum');
  assert.equal(resgatarReliquiaPrimeiraVitoriaMini(recarregado, '1-5').ok, false);
  assert.equal(reliquiasDe(recarregado).bolsa.length, 1);
});

test('o histórico de um baú da fase 20 volta após recarregar', () => {
  const s = criarEstadoInicial();
  const itens = [{ tipo: 'diamantes', nome: 'Diamantes', qtd: 20, detalhe: '' }];
  campanhaMiniDe(s).recibosBau = { 'fase:12-20': itens };
  assert.deepEqual(desserializarEstado(serializarEstado(s)).idle.campanhaMini.recibosBau['fase:12-20'], itens);
});
