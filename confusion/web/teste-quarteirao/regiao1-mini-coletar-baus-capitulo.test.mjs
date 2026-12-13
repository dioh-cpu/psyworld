import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bausDisponiveisCampanhaMini, campanhaMiniDe, coletarBausDisponiveisCampanhaMini, statusCapitulo, ultimaFaseDoCapitulo } from './regiao1-campanha-mini-regras.js';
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

test('recibo de coleta parcial devolve foco ao botão de coleta visível; coleta completa volta a Capítulos', () => {
  const ui = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const i = ui.indexOf("if (t.hasAttribute('data-cm-coletar-baus'))");
  const c = ui.slice(i, ui.indexOf('if (t.dataset.cmBauCap', i));
  const corpo = c.match(/aoFechar: \(\) => \{([\s\S]*?)\n        \},/)?.[1];
  assert.ok(corpo);
  const fechar = new Function('modal','coletarBausBtn','voltarBtn',corpo);
  for (const [mobile, pendente, esperado] of [[true,true,'atalho'], [false,true,'coleta'], [true,false,'voltar'], [false,false,'voltar']]) {
    let foco;
    const caixa = (id, visivel, ligado) => ({
      disabled: !ligado,
      getClientRects: () => visivel ? [{}] : [],
      focus(op) { foco = id; assert.equal(op.preventScroll,true); },
    });
    fechar({ querySelector(s) { assert.equal(s,'.cm-atalho-baus'); return caixa('atalho',mobile,pendente); } },
      caixa('coleta',!mobile,pendente), caixa('voltar',true,true));
    assert.equal(foco, esperado);
  }
});

test('Baús da Mini mostram o total de estrelas do capítulo, sem alterar marcos de resgate', () => {
  const ui = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const linha = ui.split('\n').find(l => l.includes('Baús do Capítulo (★'));
  assert.match(linha, /\$\{st\.estrelas\}\/\$\{st\.estrelasMax\}/);
  const s = criarEstadoInicial();
  for (const [cap, n] of [[1, 10], [2, 13], [4, 20]]) {
    fases(s, cap, n);
    const st = statusCapitulo(s, cap);
    assert.equal(st.estrelas, n * 3);
    assert.equal(st.estrelasMax, n * 3);
    assert.deepEqual(st.baus.map(b => b.marco), [10, 20, 30]);
  }
});

test('N319: baú 3★ da fase escondida (Endless) é coletável e o recibo sobrevive ao save', () => {
  const s = criarEstadoInicial();
  const cm = fases(s, 1, ultimaFaseDoCapitulo(1)); // todas 3★, baús de fase pagos
  cm.bausCapituloPagos = { '1:10': true, '1:20': true, '1:30': true };
  cm.fases['1-escondida'] = { vencida: true, estrelas: 3, concluidas: 1 };
  assert.equal(statusCapitulo(s, 1).escondidaStatus.bauColetado, false);
  assert.deepEqual(bausDisponiveisCampanhaMini(s, 1).map(x => x.chave), ['fase:1-escondida']);
  const antes = s.recompensas.diamantes;
  const r = coletarBausDisponiveisCampanhaMini(s, 1);
  assert.equal(r.coletados.length, 1);
  assert.equal(r.coletados[0].premios.diamantes, 20);
  assert.equal(s.recompensas.diamantes, antes + 20);
  assert.equal(cm.bausFasePagos['1-escondida'], true);
  cm.recibosBau = { 'fase:1-escondida': [{ tipo: 'diamantes', nome: 'Diamantes', qtd: 20 }] };
  const salvo = desserializarEstado(serializarEstado(s));
  assert.deepEqual(coletarBausDisponiveisCampanhaMini(salvo, 1), { coletados: [], falhas: [] });
  assert.equal(salvo.idle.campanhaMini.recibosBau['fase:1-escondida']?.[0]?.qtd, 20);
});
