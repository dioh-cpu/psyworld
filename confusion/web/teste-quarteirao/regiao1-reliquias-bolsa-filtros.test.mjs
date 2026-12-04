import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { prepararContaNova, prepararInicialLocal } from './regiao1-conta.js';
import { concederReliquiaCampanha, concluirFaseCampanhaMini, iniciarFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';
import { usarPocao } from './regiao1-halloween-regras.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { limparFiltrosBolsaReliquias, renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

const agoraMs = 1760000000000;
const start = () => prepararContaNova(criarEstadoInicial(), {inicial:'Gotalume',agora:agoraMs});
const vencer11 = (save) => {
  const batalhaId = 'qa-gotalume-1-1';
  const op = {agoraMs,batalhaId};
  assert.ok(iniciarFaseCampanhaMini(save,'1-1',op).ok);
  const rolagens = [.99,.499,.90,.99,.99,.99];
  return concluirFaseCampanhaMini(save,'1-1',{venceu:true,classes:{suporte:1},elementos:{agua:1},todosVivos:true,supremasUsadas:1},
    {...op,rng:()=>rolagens.shift()??.99});
};

test('Gotalume novo: recompensa real de 1-1 cai na Bolsa antes de sair, mantém ID e atributos ao recarregar', () => {
  const save = start(), uid = save.idle.equipe[0].uid;
  const r = vencer11(save);
  const [drop] = r.premios.reliquias;
  assert.deepEqual([drop.parte,drop.elemento,drop.conjunto,drop.raridade],['talisma','terra','muralha','comum']);
  assert.equal(drop.principal.attr,'vida_pct');
  assert.deepEqual(save.idle.reliquias.bolsa,[drop]);
  const reload = desserializarEstado(serializarEstado(save));
  const { ouroReforcoPago, ...persistido } = drop;
  assert.deepEqual(reload.idle.reliquias.bolsa,[persistido]);
  const html = renderizarPainelReliquias(reload,0,{uid});
  assert.match(html,/Atributos ao equipar/);
  assert.match(html,/Prévia do conjunto: Muralha/);
  assert.match(html,/Nenhum bônus de conjunto ativo/);
  assert.doesNotMatch(html,/data-rel-bonus-conjunto-ativo=/);
  assert.deepEqual(perfilCombateEquipamento(reload,uid).conjuntosAtivos,[]);
  assert.equal(perfilCombateEquipamento(reload,uid).vidaPct,0);
});

test('um Anel Água de outra fonte fica preservado; filtro mostra as peças ocultas e limpar reencontra o anel', () => {
  const save = start(), uid = save.idle.equipe[0].uid;
  const anel = concederReliquiaCampanha(save,{parte:'anel',elemento:'agua',conjunto:'impeto',raridade:'incomum',fonte:'qa:outra-fonte',rng:()=>.5}).reliquia;
  const [talisma] = vencer11(save).premios.reliquias;
  assert.notEqual(anel.id,talisma.id);
  const reload = desserializarEstado(serializarEstado(save));
  const estado = {uid,contextoEquipe:false,raridade:'comum'};
  const get = () => renderizarPainelReliquias(reload,0,estado);
  const oculto = get();
  assert.match(oculto,/Mostrando 1 de 2 peças · 1 fora dos filtros/);
  assert.ok(oculto.includes(`data-rel-item="${talisma.id}"`));
  assert.ok(!oculto.includes(`data-rel-item="${anel.id}"`));
  const bolsaAntes = structuredClone(reload.idle.reliquias.bolsa);
  assert.ok(tratarCliqueReliquias({relLimparFiltros:'1'},{save:reload,st:estado,render:()=>{},salvar:()=>assert.fail('Filtro não salva alterações no jogador')}));
  assert.ok(get().includes(`data-rel-item="${anel.id}"`));
  assert.match(get(),/Mostrando 2 de 2 peças/);
  assert.deepEqual(reload.idle.reliquias.bolsa,bolsaAntes);
  estado.raridade='comum';
  limparFiltrosBolsaReliquias(estado,{abrirGeral:true});
  assert.ok(get().includes(`data-rel-item="${anel.id}"`));
});

test('mesmo save de visitante conserva as peças após 10 poções, derrota e vitória sem drop no 1-2', () => {
  let save = prepararInicialLocal(criarEstadoInicial(), 'Gotalume', agoraMs);
  const agua = concederReliquiaCampanha(save,{parte:'anel',elemento:'agua',conjunto:'impeto',raridade:'incomum',fonte:'qa:outra-fonte',rng:()=>.5}).reliquia;
  const [terra] = vencer11(save).premios.reliquias;
  const ids = save => save.idle.reliquias.bolsa.map(x=>x.id);
  const chaves = [agua.id,terra.id];
  assert.equal(save.conta.uid ?? null,null);
  assert.deepEqual(ids(save),chaves);
  const esc = {uid:'qa-escarabito',especie:'Escarabito',nivel:1,formaFase:1,tier:1,estrelas:1};
  save.idle.equipe.push(esc);
  save.idle.formacao[1] = esc.uid;
  const perde = {agoraMs,batalhaId:'derrota-1-2'};
  assert.ok(iniciarFaseCampanhaMini(save,'1-2',perde).ok);
  assert.equal(concluirFaseCampanhaMini(save,'1-2',{venceu:false},perde).venceu,false);
  const pocao = usarPocao(save,esc.uid,'pocao_xp_p',10);
  assert.ok(pocao.ok);
  assert.equal(pocao.qtdUsada,10);
  save = desserializarEstado(serializarEstado(save));
  assert.equal(save.conta.uid ?? null,null);
  assert.ok(save.idle.equipe.find(x=>x.uid===esc.uid).nivel>1);
  assert.deepEqual(ids(save),chaves);
  const retry = {agoraMs,batalhaId:'vitoria-1-2',rng:()=>.99};
  assert.ok(iniciarFaseCampanhaMini(save,'1-2',retry).ok);
  const r = concluirFaseCampanhaMini(save,'1-2',{venceu:true,classes:{assassino:1},elementos:{inseto:1},todosVivos:true,
    estatisticas:[{id:esc.uid,nome:esc.especie,dano:100}]},retry);
  assert.ok(r.venceu);
  assert.deepEqual(r.premios.reliquias,[]);
  const fim = desserializarEstado(serializarEstado(save));
  assert.deepEqual(ids(fim),chaves);
  assert.match(renderizarPainelReliquias(fim,0,{uid:fim.idle.equipe[0].uid}),/Mostrando 2 de 2 peças/);
  assert.deepEqual(fim.idle.reliquias.equipadas,{});
});
