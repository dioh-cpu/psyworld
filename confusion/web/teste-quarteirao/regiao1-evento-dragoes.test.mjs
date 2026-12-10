import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  DRAGOES_SEMANA_MS, CHANCE_OVO_NEBULIMPERATRIZ_EVENTO, tierChefeFaseDragoes,
  planoFaseDragoes, validarChefesComunsDragoes, comecarTentativaDragoes, liquidarTentativaDragoes, faseFinalDragoes,
} from './regiao1-evento-dragoes-regras.js';
import { modoEventosDragoesQA, renderEventosDragoesQA } from './regiao1-evento-dragoes-qa.js';

const chefesComuns = Object.fromEntries(Array.from({length:5},(_,i)=>[i+1,{tier:i+1,especie:'Fixture T'+(i+1)}]));
const cfg = { idTemporada:'dragoes-teste', inicioMs:1, ativado:true, chefesComuns,
  capitulos:['Fixture T6 A','Fixture T6 B','Fixture T6 C','Nebulimperatriz'].map(especie=>({destaque:{especie,tier:6}})) };
const agora = 1 + 3 * DRAGOES_SEMANA_MS;

function batalha(doCfg, save, c, f, estrelas, rng, resultado = {}) {
  const t = comecarTentativaDragoes(doCfg,save,c,f,agora);
  assert.ok(t);
  return [liquidarTentativaDragoes(doCfg,save,t,{venceu:true,modo:'jogada',
    chefeDerrotado:t.fase.chefe.especie,estrelas,...resultado},rng),t];
}

test('10 fases em pares de T1 a T5; liberação no início de cada semana e progressão por vitória', ()=>{
  const s = {};
  assert.deepEqual(Array.from({length:10},(_,i)=>tierChefeFaseDragoes(1+i)),[1,1,2,2,3,3,4,4,5,5]);
  assert.equal(tierChefeFaseDragoes(11),null);
  assert.equal(planoFaseDragoes(cfg,s,2,1,DRAGOES_SEMANA_MS).jogavel,false);
  assert.equal(planoFaseDragoes(cfg,s,2,1,DRAGOES_SEMANA_MS+1).jogavel,true);
  assert.equal(planoFaseDragoes(cfg,s,5,1,agora),null);
  assert.equal(planoFaseDragoes(cfg,s,1,2,agora).jogavel,false);
  assert.equal(batalha(cfg,s,1,1,1)[0].ticketsSemanais,0);
  assert.equal(planoFaseDragoes(cfg,s,1,2,agora).jogavel,true);
});

test('sem config ou chefe confirmado, nenhuma tentativa e nenhuma mudança de save', ()=>{
  const s = {};
  assert.equal(comecarTentativaDragoes({...cfg, ativado:false},s,1,1,agora),null);
  assert.equal(comecarTentativaDragoes({...cfg, inicioMs:undefined},s,1,1,agora),null);
  assert.equal(comecarTentativaDragoes({...cfg, chefesComuns:{}},s,1,1,agora),null);
  assert.deepEqual(s,{});
});

test('cinco espécies fixas repetem as duas fases de cada tier nos quatro capítulos',()=>{
  const aguardados = Array.from({length:10},(_,i)=>'Fixture T'+Math.ceil((i+1)/2));
  for (let c=1;c<=4;c++) {
    const nomes = Array.from({length:10},(_,i)=>planoFaseDragoes(cfg,{},c,i+1,agora).chefe?.especie);
    assert.deepEqual(nomes,aguardados);
  }
  assert.equal(validarChefesComunsDragoes({...chefesComuns, 5:{tier:4,especie:'Fixture T5'}}),null);
  assert.equal(validarChefesComunsDragoes({...chefesComuns, 5:{tier:5,especie:'fixture T4'}}),null);
  assert.equal(validarChefesComunsDragoes({...chefesComuns, 6:{tier:6,especie:'Fixture T6'}}),null);
  const comSubstituicao = {...cfg,capitulos:[{...cfg.capitulos[0],chefes:{1:{tier:1,especie:'Intruso'}}}]};
  assert.equal(planoFaseDragoes(comSubstituicao,{},1,1,agora).chefe.especie, 'Fixture T1');
});

test('recompensa é única por fase, sem rerrolagem no mesmo callback e sem regressão de estrelas', ()=>{
  const s = {};
  const [r, t] = batalha(cfg,s,1,1,3);
  assert.equal(r.ticketsSemanais,2);
  const replay = { venceu:true,modo:'jogada',chefeDerrotado:'Fixture T1',estrelas:3 };
  assert.equal(liquidarTentativaDragoes(cfg,s,t,replay),null);
  assert.deepEqual(batalha(cfg,s,1,1,1)[0],{ticketsSemanais:0,ovo:null,estrelas:3});
});

test('cada T6 é o chefe final da semana; só a vitória jogada contra Nebulimperatriz rola o ovo',()=>{
  const s = {};
  let rngCalls = 0;
  const passa = () => (rngCalls++,0);
  for (let f=1;f<=9;f++) batalha(cfg,s,1,f,3,passa);
  batalha(cfg,s,1,10,2,passa);
  assert.equal(faseFinalDragoes(cfg,s,1),null);
  batalha(cfg,s,1,10,3,passa);
  assert.equal(faseFinalDragoes(cfg,s,1),'1-11');
  assert.equal(faseFinalDragoes(cfg,s,4),null);
  assert.equal(planoFaseDragoes(cfg,s,1,11,agora).chefe.especie,'Fixture T6 A');
  assert.deepEqual(batalha(cfg,s,1,11,3,passa)[0],{ticketsSemanais:10,ovo:null,estrelas:3});
  for (let f=1;f<=10;f++) batalha(cfg,s,4,f,3,passa);
  assert.equal(faseFinalDragoes(cfg,s,4),'4-11');
  assert.equal(faseFinalDragoes(cfg,s,2),null); // não depende dos outros capítulos
  assert.equal(batalha(cfg,s,4,11,3,passa,{modo:'rapida'})[0],null);
  assert.equal(batalha(cfg,s,4,11,3,passa,{venceu:false})[0],null);
  assert.equal(batalha(cfg,s,4,11,3,passa,{chefeDerrotado:'Outro'})[0],null);
  assert.equal(rngCalls,0);
  const [final,t] = batalha(cfg,s,4,11,3,passa);
  assert.equal(final.ticketsSemanais,10);
  assert.equal(final.ovo.tier,6);
  assert.equal(final.ovo.especie,'Nebulimperatriz');
  assert.equal(liquidarTentativaDragoes(cfg,s,t,{venceu:true,modo:'jogada',chefeDerrotado:'Nebulimperatriz',estrelas:3},passa),null);
  assert.equal(rngCalls,1);
  assert.deepEqual(batalha(cfg,s,4,11,3,()=>CHANCE_OVO_NEBULIMPERATRIZ_EVENTO)[0],
    {ticketsSemanais:0,ovo:null,estrelas:3});
});

test('prévia exige dois flags, mantém atalhos e não oferece botão de batalha',()=>{
  const lab = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html');
  assert.equal(modoEventosDragoesQA('?testeLocal=1&eventosDragoesQA=1', new URL('https://confusionwaves.com/jogar')),false);
  assert.equal(modoEventosDragoesQA('?eventosDragoesQA=1',lab),false);
  assert.equal(modoEventosDragoesQA('?testeLocal=1',lab),false);
  assert.equal(modoEventosDragoesQA('?testeLocal=1&eventosDragoesQA=1',lab),true);
  const html=renderEventosDragoesQA({capitulo:4,temHalloween:true});
  assert.match(html,/Capítulo 4 · 11 fases/);
  assert.match(html,/Prévia de desenvolvimento/);
  assert.match(html,/Nebulimperatriz/);
  assert.match(html,/Os mesmos 5 dragões/);
  assert.match(html,/data-ev-halloween/);
  assert.match(html,/data-ev-passe/);
  assert.equal((html.match(/Chefe T/g)||[]).length,10);
  assert.doesNotMatch(html,/data-ev-lutar/);
});

test('atalho Eventos entrega foco ao painel disponível e reencontra o botão recriado no Refúgio', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf("      if (dest === 'eventos') {");
  const fim = fonte.indexOf("      if (dest === 'loja')", inicio);
  const clicar = new Function('dest', 'window', 'painel', 'modal', 'refugioEmPrimeiroPlano',
    'abrirModalPeloRefugio', 'modoEventosDragoesQA', 'abrirEventosDragoesQA', fonte.slice(inicio, fim));
  for (const qa of [false, true]) {
    for (const sazonal of [false, true]) {
      const chamadas = [];
      let frente = true;
      const seletor = '.ref-lado button[data-desc-ir="eventos"]';
      const destino = sazonal ? '#modal-hw' : '#modal-temporada';
      const alvo = sazonal ? '#hw-fechar' : '.passe-cabecalho .btn-fechar';
      const browser = {
        location: { search: '?testeLocal=1' },
        regiaoHW: { liberado: () => sazonal, abrir: aba => chamadas.push(['halloween', aba]) },
        regiao1: { idleUI: { abrirTemporada: () => chamadas.push(['passe']) } },
      };
      let focoAtual = {};
      clicar('eventos', browser, 'descanso', { querySelector: atual => atual === seletor ? focoAtual : null },
        () => frente, rota => {
          chamadas.push([rota.seletor, rota.focoInicial, rota.retorno]);
          rota.abrirDestino();
        }, () => qa, ({ temHalloween, abrirHalloween, abrirPasse, devolverFoco }) => {
          assert.equal(temHalloween, sazonal);
          focoAtual = { recriado: true };
          assert.equal(devolverFoco(), focoAtual);
          frente = false; assert.equal(devolverFoco(), null);
          (sazonal ? abrirHalloween : abrirPasse)();
          return true;
        });
      assert.deepEqual(chamadas, [[destino, alvo, seletor], sazonal ? ['halloween', 0] : ['passe']]);
    }
  }
});
