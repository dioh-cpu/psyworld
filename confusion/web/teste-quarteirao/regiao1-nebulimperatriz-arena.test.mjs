import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, executar } from './regiao1-estrategia-regras.js';
import { ID_VEU_ESTELAR, ARTE_VEU_ESTELAR, temEscudoVisualNebulimperatriz, VISUAIS_NEBULIMPERATRIZ, visualNebulimperatriz } from './regiao1-nebulimperatriz-arena.js';
import { resolverAnimacaoArena } from './regiao1-poses.js';
import { duracaoEstimada } from './regiao1-vfx.js';

const make = (id, especie, lado, tier) =>
  Object.assign(criarUnidade({ id, especie, lado, tier, nivel: 5 }), { hp: 10000, hpMax: 10000, atk: 1 });
const rng = () => .5;
const defesa = {tipo:'defender'};
function turno(b, id) {
  for (let i=0; i<20; i++) {
    if (atorAtual(b).id === id) return;
    executar(b, defesa, rng);
  }
  assert.fail('turno não encontrado');
}

test('Véu Estelar usa a cinemática própria e protege apenas a Imperatriz por dois turnos', () => {
  const a=make('a', 'Nebulimperatriz','a',6), p=make('parceiro','Gotalume','a',1), i=make('i','Brasinha','i',1);
  const kit = a.kit.slice();
  const b=criarBatalha([a,p],[i],{campanhaMini:true});
  const n=b.aliados[0];
  assert.deepEqual(n.kit.slice(0,3),kit);
  assert.equal(n.kit[3].id,ID_VEU_ESTELAR);
  assert.deepEqual(n.kit[3].arteSuprema,ARTE_VEU_ESTELAR);
  assert.equal(temEscudoVisualNebulimperatriz(n), false);
  for(let i=0;i<2;i++){turno(b,'a');executar(b,{tipo:'atacar'},rng);}
  turno(b,'a');
  const parceiro=b.aliados[1]; parceiro.hp-=2000;
  executar(b,{tipo:'habilidade',idx:3},rng);
  assert.ok(parceiro.hp>8000, 'cura padrão da Suprema de suporte continua');
  assert.equal(parceiro.efeitos.escudo,undefined);
  assert.equal(n.efeitos.escudo.turnos,2);
  assert.ok(n.efeitos.escudo.valor>=1400);
  assert.equal(temEscudoVisualNebulimperatriz(n),true);
  assert.ok(Number.isFinite(duracaoEstimada(b.evento,false,3)));
  assert.ok(duracaoEstimada(b.evento,false,3)>2450);
  turno(b,'a'); executar(b,defesa,rng);
  assert.equal(n.efeitos.escudo.turnos,1);
  turno(b,'a'); executar(b,defesa,rng);
  assert.equal(n.efeitos.escudo,undefined);
  assert.equal(temEscudoVisualNebulimperatriz(n),false);
});

test('loop não fica ligado se o escudo quebra, vem de outro Onírico ou a unidade cai', () => {
  const u={especie:'Nebulimperatriz',hp:100,id:'a',efeitos:{escudo:{valor:30,fonte:'a',habilidade:ID_VEU_ESTELAR}}};
  assert.equal(temEscudoVisualNebulimperatriz(u),true);
  assert.equal(temEscudoVisualNebulimperatriz(u,0),false);
  assert.equal(temEscudoVisualNebulimperatriz({...u,hp:0}),false);
  assert.equal(temEscudoVisualNebulimperatriz({...u,brilhante:true}),false);
  u.efeitos.escudo.fonte='parceiro';
  assert.equal(temEscudoVisualNebulimperatriz(u),false);
  const r=resolverAnimacaoArena('Nebulimperatriz','idle-escudo','direita',5);
  assert.equal(r.exigirAlfa,true);
  assert.match(r.url,/idle-escudo-arena\.webm$/);
  assert.equal(resolverAnimacaoArena('Nebulimperatriz','idle-escudo','esquerda',5).espelhar,true);
  assert.match(resolverAnimacaoArena('Nebulimperatriz','idle','direita',5).url,/visuais\/original\/idle-arena\.webm$/);
  assert.equal(resolverAnimacaoArena('Nebulimperatriz','idle','direita',5,null),null, 'Brilhante fica na arte parada');
});

test('cada visual da Nebulimperatriz tem idle próprio sem escudo e idle com escudo', async () => {
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const raiz = fileURLToPath(new URL('../../../', import.meta.url));
  assert.equal(VISUAIS_NEBULIMPERATRIZ.length, 7);
  const urls = new Set();
  for (const v of VISUAIS_NEBULIMPERATRIZ) {
    const idle = resolverAnimacaoArena('Nebulimperatriz','idle','direita',5,v.id);
    const esc = resolverAnimacaoArena('Nebulimperatriz','idle-escudo','esquerda',5,v.id);
    assert.equal(idle.url, `../../../${v.idle}`); assert.equal(esc.url, `../../../${v.idleEscudo}`);
    assert.equal(esc.espelhar, true); assert.match(idle.caixaAlfa, /^inset\(/);
    assert.ok(existsSync(raiz + v.idle), v.idle); assert.ok(existsSync(raiz + v.idleEscudo), v.idleEscudo);
    urls.add(v.idle);
  }
  assert.equal(urls.size, 7, 'idles diferentes entre os visuais');
  assert.equal(visualNebulimperatriz({ visualNebulimperatriz: 3 }), 3);
  assert.equal(visualNebulimperatriz({ visualNebulimperatriz: 99 }), 0);
  assert.equal(visualNebulimperatriz({}), 0);
});
