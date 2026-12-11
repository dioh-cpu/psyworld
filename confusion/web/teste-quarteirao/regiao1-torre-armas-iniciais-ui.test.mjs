import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainelTorres } from './regiao1-torres-ui.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { TORRES_CFG } from './regiao1-torres-regras.js';

test('piloto troca os 300 andares por uma rota de 10 e mostra chance, saldo e apenas as cinco armas', () => {
  const save = criarEstadoInicial();
  save.idle ||= {};
  save.idle.campanhaMini = {capitulosConcluidos:{[TORRES_CFG.capituloLiberaUnica]:true}};
  save.idle.equipe = [{especie:'Ignaraz', formaFase:3}];
  save.idle.armasUnicas = {fragmentosUniversais:10};
  const velho = renderizarPainelTorres(save,1,{torreUnId:'ascensao',andarUn:10});
  assert.match(velho,/3 × 100 andares/);
  globalThis.location = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0');
  try {
    const novo = renderizarPainelTorres(save,1,{torreUnId:'ascensao',andarUn:10});
    assert.match(novo,/1 × 10 andares/);
    assert.match(novo,/Nível 150/);
    assert.match(novo,/7% de chance de 1 Fragmento Universal por vitória/);
    assert.match(novo,/data-tor-resgatar-universal="Ignaraz" *>Resgatar por 10/);
    assert.doesNotMatch(novo,/data-tor-(un="(ascensao|abismo|eclipse)"|trocar-po=)/);
    assert.equal((novo.match(/data-tor-resgatar-universal=/g) || []).length,5);
    const um = renderizarPainelTorres(save,1,{andarUn:1});
    assert.match(um,/Nível 60/);
    assert.match(um,/0,3% de chance/);
  } finally { delete globalThis.location; }
});
