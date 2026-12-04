import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { adicionarEssencia, adicionarFragmentoSonho, consultarEvolucaoForma, evoluirFormaPorFragmentos } from './regiao1-regras-sonho.js';
import { ehBrilhante } from './regiao1-brilhante.js';

test('brilhante e normal têm mesmos requisitos e evoluem preservando brilho, UID e progressão', () => {
  const verificar = (brilhante) => {
    let save = criarEstadoInicial();
    garantirEstadoIdle(save, 10_000);
    save.idle.equipe = [{ uid:'qa', especie:'Brasinha', nivel:81, xp:13, tier:4, estrelas:1, formaFase:1, brilhante }];
    assert.equal(consultarEvolucaoForma(save,0).podeEvoluir,false);
    adicionarFragmentoSonho(save,'fogo',40);
    adicionarEssencia(save,'fogo','menor',20);
    adicionarEssencia(save,'fogo','media',35);
    adicionarEssencia(save,'fogo','maior',10);
    const passos=[];
    for (const especie of ['Ignavor','Ignaraz']) {
      const ev=evoluirFormaPorFragmentos(save,0);
      assert.equal(ev.ok,true);
      assert.equal(ev.para,especie);
      const u=save.idle.equipe[0];
      assert.equal(ehBrilhante(u),brilhante);
      assert.equal(u.uid,'qa');
      assert.equal(u.xp,13);
      passos.push([u.especie,u.nivel,u.tier,ev.custo,ev.custoEssencias]);
      save=desserializarEstado(serializarEstado(save),10_000);
      assert.equal(ehBrilhante(save.idle.equipe[0]),brilhante);
    }
    return passos;
  };
  assert.deepEqual(verificar(true),verificar(false));
});
