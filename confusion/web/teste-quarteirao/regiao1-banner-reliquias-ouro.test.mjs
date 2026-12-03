import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { calaboucosDe } from './regiao1-calaboucos-regras.js';
import { reliquiasDe, valorPrincipalNoNivel, SECUNDARIOS_POR_RARIDADE } from './regiao1-reliquias-regras.js';
import { BANNER_RELIQUIAS_OURO, ELEMENTOS_BANNER_RELIQUIAS_OURO, estadoBannerReliquiasOuro, invocarReliquiasOuro, sortearRaridadeReliquiaOuro } from './regiao1-banner-reliquias-ouro-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';
import { renderizarBannerReliquiasOuro, tratarCliqueBannerReliquiasOuro } from './regiao1-banner-reliquias-ouro-ui.js';

test('Sorteio Gold usa exatamente 60/30/10 e nunca gera Épica, Lendária ou Mítica', () => {
  assert.deepEqual(BANNER_RELIQUIAS_OURO.chances, { comum:60,incomum:30,rara:10 });
  assert.equal(ELEMENTOS_BANNER_RELIQUIAS_OURO.length,18);
  for (const [r, rar] of [[0,'comum'],[.599999,'comum'],[.60,'incomum'],[.899999,'incomum'],[.9,'rara'],[.99999,'rara']]) {
    assert.equal(sortearRaridadeReliquiaOuro(()=>r),rar);
  }
});

test('Exige 10 vagas e 50.000 de Ouro, sem RNG ou alteração em erro', () => {
  const s=criarEstadoInicial(), r=reliquiasDe(s);
  s.recompensas.gold = 49999;
  const rng=()=>{throw new Error('não deve sortear');};
  let antes=structuredClone(s);
  assert.equal(invocarReliquiasOuro(s,{rng}).motivo, 'Ouro insuficiente.');
  assert.deepEqual(s,antes);
  s.recompensas.gold = 50000;
  r.bolsa.push(...Array.from({length:r.capacidade-9},(_,i)=>({id:`rel_${i+1}`})));
  antes=structuredClone(s);
  assert.match(invocarReliquiasOuro(s,{rng}).motivo,/10 vagas/);
  assert.deepEqual(s,antes);
  r.bolsa.pop();
  antes=structuredClone(s);
  let draws=0;
  assert.throws(()=>invocarReliquiasOuro(s,{rng:()=>{if(++draws===10) throw new Error('simulada'); return .7;}}),/simulada/);
  assert.deepEqual(s,antes);
  const out=invocarReliquiasOuro(s,{rng:()=>.7});
  assert.equal(out.reliquias.length,10);
  assert.equal(r.bolsa.length,r.capacidade);
  assert.equal(s.recompensas.gold,0);
});

test('Lote completo gera atributos atuais e persiste só o Ouro, sem duplicar IDs', () => {
  const s=criarEstadoInicial(), r=reliquiasDe(s);
  r.bolsa.push({id:'rel_2'});
  r.seq=1;
  calaboucosDe(s).moedas=1200;
  s.recompensas.gold=50500;
  const diamantes=s.recompensas.diamantes;
  const out=invocarReliquiasOuro(s,{rng:()=>.98});
  assert.equal(out.ouroRestante,500);
  assert.deepEqual(new Set(out.reliquias.map(it=>it.raridade)), new Set(['rara']));
  assert.equal(new Set(r.bolsa.map(i=>i.id)).size,11);
  for (const it of out.reliquias) {
    assert.equal(it.fonte,'banner-reliquias-ouro');
    assert.equal(it.reforco,0);
    assert.equal(it.principal.valor,valorPrincipalNoNivel(it.principal.attr,'rara',0));
    assert.equal(it.secundarios.length,SECUNDARIOS_POR_RARIDADE.rara);
  }
  const salvo=desserializarEstado(serializarEstado(s));
  assert.equal(salvo.recompensas.gold,500);
  assert.equal(salvo.recompensas.diamantes,diamantes);
  assert.equal(salvo.idle.calaboucos.moedas,1200);
  assert.equal(salvo.idle.reliquias.bolsa.filter(it=>it.fonte==='banner-reliquias-ouro').length,10);
});

test('A Bolsa só tem o atalho; o Cofre exibe as chances e bloqueia nova compra enquanto o resultado está aberto', () => {
  const s=criarEstadoInicial(), st={}; s.recompensas.gold=100000;
  let salvos=0;
  const ctx={save:s,st,salvar:()=>salvos++,render:()=>{},mostrarToast:()=>{}};
  const d={relOuroInvocar:'1'};
  const bolsa = renderizarPainelReliquias(s,0,st);
  assert.match(bolsa,/data-rel-invocar-abrir/);
  assert.doesNotMatch(bolsa,/data-rel-ouro-invocar|cal-altar-ametista/);
  assert.match(renderizarBannerReliquiasOuro(s,st),/60% Comum · 30% Incomum · 10% Rara/);
  assert.doesNotMatch(renderizarPainelReliquias(s,1,st),/data-rel-ouro-invocar/);
  assert.equal(estadoBannerReliquiasOuro(s).ok,true);
  tratarCliqueBannerReliquiasOuro(d,ctx);
  tratarCliqueBannerReliquiasOuro(d,ctx);
  assert.equal(salvos,1);
  assert.equal(s.recompensas.gold,50000);
  assert.match(renderizarBannerReliquiasOuro(s,st),/10 relíquias enviadas à bolsa/);
  tratarCliqueBannerReliquiasOuro({relOuroFechar:'1'},ctx);
  tratarCliqueBannerReliquiasOuro(d,ctx);
  assert.equal(salvos,2);
  assert.equal(s.recompensas.gold,0);
});
