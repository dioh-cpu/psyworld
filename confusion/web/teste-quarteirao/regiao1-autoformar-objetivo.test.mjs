import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFormarParaFase } from './regiao1-exp-regras.js';
import { avaliarEstrelasFase, FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';

const faseReal = FASES_CAMPANHA_POR_ID['1-3'];
const montar = (...membros) => ({ idle:{ equipe:membros, formacao:['t1','t2','t3','t4'] } });
const forte = [
  {uid:'t1', especie:'Tatuveludo', nivel:20, tier:4, brilhante:true},
  {uid:'t2', especie:'Brasinha', nivel:20, tier:4},
  {uid:'t3', especie:'Gotalume', nivel:20, tier:4},
  {uid:'t4', especie:'Trovoresta', nivel:20, tier:4, elemento:'planta'},
];
const p1 = {uid:'p1', especie:'Sementil', nivel:1};
const batalhao = (r) => ({ fim:'vitoria', aliados:r.selecionados.map(c=>criarUnidade({id:c.uid,especie:c.especie,nivel:c.nivel,lado:'a'})) });

test('Mini 1-3: Planta de baixo nível só ocupa a vaga preparada por escolha explícita', () => {
  assert.deepEqual([faseReal.condicaoEstrela3.tipo,faseReal.condicaoEstrela3.valor,faseReal.condicaoEstrela3.minimo],['elemento','planta',1]);
  const s=montar(...forte,p1);
  const normal=autoFormarParaFase(s,faseReal.ondas.flat(),{aplicar:false});
  const segura=autoFormarParaFase(s,faseReal,{aplicar:false});
  assert.deepEqual(segura.formacao,normal.formacao);
  assert.equal(segura.objetivoPendente.risco,true);
  const r=autoFormarParaFase(s,faseReal,{forcarObjetivo:true});
  assert.deepEqual(r.formacao,[...normal.formacao.slice(0,3),'p1']);
  assert.equal(r.objetivoPendente,undefined);
  assert.ok(avaliarEstrelasFase(faseReal,batalhao(r)).estrela3);
  assert.deepEqual(autoFormarParaFase(s,faseReal,{forcarObjetivo:true}).formacao,r.formacao);
});

test('Mini 1-3: sem Planta, forma pelo melhor score e explica o requisito pendente', () => {
  const s=montar(...forte);
  const normal=autoFormarParaFase(s,faseReal.ondas.flat(),{aplicar:false});
  const r=autoFormarParaFase(s,faseReal);
  assert.deepEqual(r.formacao,normal.formacao);
  assert.match(r.objetivoPendente.mensagem,/3ª estrela pendente.*Planta.*0 de 1/);
  assert.equal(avaliarEstrelasFase(faseReal,batalhao(r)).estrela3,false);
});

test('Classes usam espécie e quantidade, sem duplicar UID nem chamar o mesmo Onírico duas vezes', () => {
  const outro={uid:'g1',especie:'Brasinha',nivel:4};
  const guerreiro={ ...faseReal, condicaoEstrela3:{tipo:'classe',valor:'guerreiro',minimo:2,texto:'Vencer com 2 Guerreiros'} };
  const s=montar(...forte,outro,{...outro});
  const r=autoFormarParaFase(s,guerreiro,{aplicar:false,forcarObjetivo:true});
  assert.ok(r.formacao.includes('g1'));
  assert.ok(r.formacao.includes('t2'));
  assert.equal(new Set(r.formacao).size,4);
  assert.ok(avaliarEstrelasFase(guerreiro,batalhao(r)).estrela3);
  const impossivel=autoFormarParaFase(s,guerreiro,{maxVagas:1});
  assert.match(impossivel.objetivoPendente.mensagem,/1 de 2 Oníricos/);
  assert.equal(impossivel.formacao.filter(Boolean).length,1);
});
