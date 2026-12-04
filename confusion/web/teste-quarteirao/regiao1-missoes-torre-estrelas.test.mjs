import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { campanhaMiniDe } from './regiao1-campanha-mini-regras.js';
import { iniciarParalela, listarParalelasCapitulo, avancarEtapaParalela, missoesDe } from './regiao1-missoes-regras.js';
import { concluirAndarTorreEstrelas } from './regiao1-torre-estrelas-regras.js';

test('Ascensão nas Torres do C1 conta vitória de Estrelas após desbloquear, nunca derrota nem id repetido', () => {
  const s=criarEstadoInicial(), cm=campanhaMiniDe(s);
  const id='par_1_7', etapa=()=>listarParalelasCapitulo(s,1).find(m=>m.id===id);
  const t=(id,venceu=true)=>concluirAndarTorreEstrelas(s,1,1,{venceu},{batalhaId:id,agoraMs:1796302800000,rng:()=>.99});
  assert.equal(t('antes').venceu,true);
  cm.fases['1-3']={vencida:true};
  assert.match(etapa().objetivo,/Estrelas, Elemental ou Única/);
  assert.equal(iniciarParalela(s,id).ok,true);
  assert.equal(etapa().progressoAcao,0);
  assert.equal(t('perdeu',false).venceu,false);
  assert.equal(etapa().progressoAcao,0);
  assert.equal(t('ganhou').venceu,true);
  assert.equal(t('ganhou').jaPago,true);
  assert.equal(etapa().progressoAcao,1);
  assert.equal(avancarEtapaParalela(s,id).ok,false);
  assert.equal(t('ganhou-2').venceu,true);
  const diamantes=s.recompensas.diamantes;
  assert.equal(avancarEtapaParalela(s,id).ok,false); // não valida manualmente nem paga
  assert.equal(s.recompensas.diamantes,diamantes);
  assert.equal(etapa().etapaAtual.tipo,'batalha');
  assert.equal(missoesDe(s).progresso.torreElementalMax || 0,0);
});
