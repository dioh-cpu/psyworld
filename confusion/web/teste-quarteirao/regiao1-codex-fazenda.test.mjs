import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES } from '../species.js';
import { bonusCodex } from './regiao1-codex-bonus.js';
import { bonusCodex as bonusCodexLegado, garantirEstadoIdle, calcularStatusDetalhado, calcularGanhoOffline } from './regiao1-idle.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { avancarFab, fabEstado, liberarFazenda } from './regiao1-exp-regras.js';
import { coletarTudo, HORA, prontoParaColetar } from './regiao1-gestao-regras.js';
import { FAB } from './regiao1-exp-dados.js';
import { xpTotalDomador } from './regiao1-progressao.js';

const instante = 1_765_300_000_000;
function conta(especies, areas = 0) {
  const save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save, instante);
  idle.equipe = [];
  idle.formacao = [null,null,null,null];
  const nomes = Object.keys(ESPECIES).slice(0, especies);
  idle.codex = { especies: Object.fromEntries(nomes.map(e => [e,{obtido:true}])),
    areasVisitadas:Object.fromEntries(Array.from({length:areas},(_,i)=>[`qa${i}`,true])),bosses:{} };
  idle.jogador.xp = xpTotalDomador(20);
  idle.ultimoTickMs = instante - 12*HORA;
  return save;
}
const pontos = ({ idle }) => {
  const { pontos, marcos, hpPct, atkPct, fazendaPct } = bonusCodex(idle);
  return [pontos,marcos,hpPct,atkPct,fazendaPct];
};

test('a fonte única aplica metade em todos os marcos, inclusive Idle e AFK legado', () => {
  const base = conta(1), s = conta(20,6), teto = conta(31,1);
  assert.equal(bonusCodexLegado, bonusCodex);
  assert.deepEqual(pontos(base),[25,0,0,0,0]);
  assert.deepEqual(pontos(s),[530,8,16,12,16]);
  assert.deepEqual(pontos(teto),[780,13,20,17.5,20]);
  const antigo = calcularStatusDetalhado(base,instante);
  const st = calcularStatusDetalhado(s,instante);
  assert.equal(st.hpMax,Math.round(antigo.hpMax*1.16));
  assert.equal(st.atk,Math.round(antigo.atk*1.12));
  assert.equal(st.def,antigo.def);
  assert.equal(calcularGanhoOffline(s,6,instante,()=>.99).colheitaFazenda,0);
  s.desbloqueios.fazenda = base.desbloqueios.fazenda = true;
  s.idle.ultimoTickMs = base.idle.ultimoTickMs = instante - 11*HORA;
  assert.equal(calcularGanhoOffline(base,6,instante,()=>.99).colheitaFazenda,4);
  assert.equal(calcularGanhoOffline(s,6,instante,()=>.99).colheitaFazenda,5);
});

test('Mini Fazenda produz +16% por hora e mantém frações no reload, sem multiplicar a coleta', () => {
  const s = conta(20,6);
  liberarFazenda(s,instante);
  avancarFab(s,instante+HORA);
  const f = fabEstado(s);
  assert.ok(Math.abs(f.gestao.producao.cur.acum-13.92)<1e-9);
  assert.deepEqual(coletarTudo(fabEstado(s),FAB,instante+HORA).recebido,{leite:13,mel:9,ovos:11});
  assert.deepEqual(coletarTudo(fabEstado(s),FAB,instante+HORA).recebido,{});
  assert.ok(!serializarEstado(s).includes('multiplicadorProducao'));
  const carregado = desserializarEstado(serializarEstado(s));
  assert.deepEqual(coletarTudo(fabEstado(carregado),FAB,instante+HORA).recebido,{});
  assert.deepEqual(coletarTudo(fabEstado(carregado),FAB,instante+2*HORA).recebido,{leite:14,mel:9,ovos:12});
});

test('teto temporal e de estoque, pendência intacta e relógio antigo não pagam de novo', () => {
  const s = conta(20,6);
  liberarFazenda(s,instante);
  const t = instante+12*HORA;
  avancarFab(s,t);
  const f = fabEstado(s);
  assert.equal(prontoParaColetar(f,FAB).cur.qtd,111);
  assert.deepEqual(coletarTudo(fabEstado(s),FAB,t).pendente,{leite:11});
  assert.equal(f.materiais.leite,100);
  f.materiais.leite-=11; // consumo por outro sistema.
  assert.deepEqual(coletarTudo(fabEstado(s),FAB,t-HORA).recebido,{leite:11});
  f.materiais.leite-=10;
  assert.deepEqual(coletarTudo(fabEstado(s),FAB,t).recebido,{});
  assert.equal(f.materiais.leite,90);
});
