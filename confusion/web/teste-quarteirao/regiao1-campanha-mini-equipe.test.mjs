import test from 'node:test';
import assert from 'node:assert/strict';
import { equipeDaPreviaMini, idsDaPreviaMini, renderEquipePreviaMini, vagasMudadasPreviaMini } from './regiao1-campanha-mini-equipe.js';
import { autoFormarParaFase } from './regiao1-exp-regras.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';

test('Prévia Mini conserva as vagas e sprite da forma real, inclusive formação incompleta', () => {
  const m={ uid:'z',especie:'Trovoresta',formaFase:1,nivel:15 };
  const equipe=equipeDaPreviaMini({ idle:{ equipe:[m],formacao:[null,null,'z',null] } });
  assert.deepEqual(idsDaPreviaMini(equipe),[null,null,'z',null]);
  const html=renderEquipePreviaMini(equipe);
  assert.equal((html.match(/Vazia/g)||[]).length,3);
  assert.match(html,/trovoresta\/01\.png/);
  assert.match(html,/aria-label="1 de 4 vagas ocupadas"/);
});

test('Auto Formar usa 1-5 e só destaca vagas que mudaram; idênticas sem aviso falso', () => {
  const eq=['Brasinha','Gotalume','Sementil','Trovoresta','Xistolim','Vaelirion'].map((especie,i)=>({ especie,uid:'f'+i,nivel:15,tier:1,estrelas:1 }));
  const save={ idle:{ equipe:eq,formacao:['f3','f4','f5','f0'] } };
  const antes=idsDaPreviaMini(equipeDaPreviaMini(save));
  const r=autoFormarParaFase(save,FASES_CAMPANHA_POR_ID['1-5']);
  assert.deepEqual(r.elementosFase,['terra','agua','fogo','planta']);
  assert.deepEqual(r.formacao,['f2','f1','f5','f4']);
  const depois=idsDaPreviaMini(equipeDaPreviaMini(save)), vagas=vagasMudadasPreviaMini(antes,depois);
  assert.deepEqual(vagas,[0,1,3]);
  assert.equal((renderEquipePreviaMini(equipeDaPreviaMini(save),{vagas}).match(/data-cm-vaga-alterada/g)||[]).length,3);
  autoFormarParaFase(save,FASES_CAMPANHA_POR_ID['1-5']);
  const igual=vagasMudadasPreviaMini(depois,idsDaPreviaMini(equipeDaPreviaMini(save)));
  assert.deepEqual(igual,[]);
  assert.match(renderEquipePreviaMini(equipeDaPreviaMini(save),{vagas:igual}),/Formação mantida/);
  assert.deepEqual(vagasMudadasPreviaMini(['copia-a','copia-b'],['copia-b','copia-a']),[0,1]);
});
