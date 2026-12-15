import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { ARMAS_UNICAS_CFG } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

function conta(reforco = 3, frags = 1) {
  const s = prepararContaNova(criarEstadoInicial(), {inicial:'Sementil',agora:1_000});
  const m = s.idle.equipe[0];
  s.idle.equipe.push({...m,uid:'outro',especie:'Brotavel',nivel:45});
  s.idle.formacao = [m.uid,'outro',null,null];
  s.idle.armasUnicas = {
    possuidas:{brotavel:{reforco}},fragmentos:{brotavel:frags},equipadas:{[m.uid]:'brotavel'},
  };
  return { s,uid:m.uid };
}
const botaoReforco = html => html.match(/<button[^>]+data-rel-ref-arma=[^>]+>/)?.[0];

test('Arma Única forjada mostra exigência real de refinamento e bloqueia apenas quando indisponível',() => {
  const {s,uid}=conta(3, 1);
  const html=()=>renderizarPainelReliquias(s,0,{uid});
  assert.match(html(),/Próximo reforço \+4: 4 fragmentos/);
  assert.match(html(),/Faltam 3 fragmentos/);
  assert.match(botaoReforco(html()),/disabled/);
  s.idle.armasUnicas.fragmentos.brotavel = 4;
  assert.doesNotMatch(botaoReforco(html()),/disabled/);
  s.idle.armasUnicas.possuidas.brotavel.reforco = ARMAS_UNICAS_CFG.maxReforco;
  assert.match(html(),/Reforço máximo \(\+5\)/);
  assert.match(botaoReforco(html()),/disabled/);
  delete s.idle.armasUnicas.possuidas.brotavel;
  assert.match(html(),/4\/10/);
});

test('Arma Única equipada em outra unidade da linhagem informa o portador e a transferência',() => {
  const {s,uid}=conta();
  const st={uid:'outro'};
  const html=()=>renderizarPainelReliquias(s,0,st);
  const antes = html();
  assert.match(antes,/Equipada em Sementil/);
  assert.match(antes,/data-rel-eq-arma="outro:Brotavel"[^>]*>Transferir arma/);
  assert.equal(s.idle.armasUnicas.equipadas[uid],'brotavel');
  let toast;
  assert.equal(tratarCliqueReliquias({relEqArma:'outro:Brotavel'},{save:s,st,render:()=>{},salvar:()=>{},mostrarToast:t=>{toast=t;}}),true);
  assert.match(toast,/Arma Única transferida de Sementil/);
  assert.match(html(),/data-rel-arma-aviso role="status"[^>]*>⚔️ Arma Única transferida de Sementil/);
  assert.deepEqual(s.idle.armasUnicas.equipadas,{outro:'brotavel'});
  assert.match(html(),/data-rel-eq-arma="outro:Brotavel"[^>]*disabled[^>]*>✓ Equipada/);
});

test('Relíquias: retrato shiny sem arte própria recebe o filtro brilhante; inicial shiny usa a arte shiny', () => {
  const s = prepararContaNova(criarEstadoInicial(), { inicial: 'Brasinha', agora: 1_000 });
  const m = s.idle.equipe[0]; m.shiny = true;
  s.idle.equipe.push({ ...m, uid: 'neb', especie: 'Nebulimperatriz', tier: 6, nivel: 50, shiny: true, arte: 'assets/nebulimperatriz-f5-banner-transparente.webp' });
  s.idle.formacao = [m.uid, 'neb', null, null];
  const html = renderizarPainelReliquias(s, 0, { uid: 'neb' });
  assert.equal((html.match(/nebulimperatriz-f5-banner-transparente\.webp" data-brilhante/g) || []).length, 2);
  assert.match(html, /brasinha-shiny\.webp/);
  assert.doesNotMatch(html, /brasinha-shiny\.webp" data-brilhante/);
});

test('Arma Única: duplo clique em Reforçar não consome fragmentos duas vezes', () => {
  const { s, uid } = conta(0, 10);
  const ctx = { save: s, st: { uid }, render: () => {}, salvar: () => {}, mostrarToast: () => {} };
  tratarCliqueReliquias({ relRefArma: 'Sementil' }, ctx);
  tratarCliqueReliquias({ relRefArma: 'Sementil' }, ctx);
  assert.equal(s.idle.armasUnicas.possuidas.brotavel.reforco, 1);
  assert.equal(s.idle.armasUnicas.fragmentos.brotavel, 9);
});
