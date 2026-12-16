import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { armasUnicasDe, criarArmaUnica, linhagemTemNivel100 } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';

// Lote Relíquias (N117, N118, N384; N269 retirado — decisão do João).
const init = () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial: 'Brasinha', agora: 1_000 });
  const membro = save.idle.equipe[0];
  return { save, membro };
};
const painel = (save, uid, extra = {}) => renderizarPainelReliquias(save, 0, { uid, contextoEquipe: true, parte: 'coroa', ...extra });

test('N117: Arma Única forjada aparece como forjada, com Reforçar e Equipar', () => {
  const { save, membro } = init();
  membro.nivel = 100;
  armasUnicasDe(save).fragmentos.ignavor = 10;
  assert.equal(criarArmaUnica(save, 'Brasinha').ok, true);
  const html = painel(save, membro.uid);
  assert.match(html, /<span class="tag">\+0<\/span>/);
  assert.match(html, /data-rel-ref-arma="Brasinha"/);
  assert.match(html, /data-rel-eq-arma=/);
  assert.match(html, /Equipar Arma/);
  assert.doesNotMatch(html, /\(não forjada\)/);
});

test('N117/controle: sem forjar, o painel mostra (não forjada) e só o Forjar', () => {
  const { save, membro } = init();
  const html = painel(save, membro.uid);
  assert.match(html, /\(não forjada\)/);
  assert.match(html, /data-rel-criar-arma="Brasinha"/);
  assert.doesNotMatch(html, /data-rel-ref-arma=/);
  assert.doesNotMatch(html, /data-rel-eq-arma=/);
});

test('N118: guia "Como funciona" exibe as 6 regras, sem quadros vazios', () => {
  const { save, membro } = init();
  // O guia vive na área de ferramentas da Bolsa (fora do contextoEquipe).
  const html = renderizarPainelReliquias(save, 0, { uid: membro.uid, contextoEquipe: false, parte: 'coroa', ferramentasAbertas: true, guiaAberto: true });
  assert.match(html, /Como funciona/);
  assert.match(html, /Conjuntos ativam bônus nas quantidades indicadas na ficha/);
  assert.match(html, /Use Relíquias de um dos seus elementos \(primário ou secundário\)/);
  assert.match(html, /iniciais também aceitam o elemento da roupa atual/);
  assert.match(html, /Trocar de roupa mantém as peças equipadas/);
  assert.match(html, /Cada nível soma 2% sobre os atributos base/);
  assert.match(html, /Recalibração libera no nível 100/);
  assert.match(html, /Arma Única \(5º espaço\): desbloqueada com 10 fragmentos/);
  assert.match(html, /livres de energia/);
  // Os quadros 2 e 3 não saem vazios (o bug: só título + string vazia).
  assert.doesNotMatch(html, /2\. Conjuntos \(2 e 4 peças\) e Reforço<\/b><br>\s*<\/div>/);
  assert.doesNotMatch(html, /3\. Arma Única e Farm Livre<\/b><br>\s*<\/div>/);
});

test('N384: Nv.100 da linhagem habilita o Forjar grátis, sem fragmentos', () => {
  const { save, membro } = init();
  membro.nivel = 100;
  assert.equal(armasUnicasDe(save).fragmentos.ignavor || 0, 0);
  const html = painel(save, membro.uid);
  assert.match(html, /🔨 Forjar \(grátis · Nv\.100\)/);
  assert.doesNotMatch(html, /data-rel-criar-arma="Brasinha"[^>]*disabled/);
  // Forjar grátis não consome fragmentos.
  assert.equal(criarArmaUnica(save, 'Brasinha').ok, true);
  assert.equal(armasUnicasDe(save).fragmentos.ignavor || 0, 0);
});

test('N384/controles: sem Nv.100, o Forjar exige 10 fragmentos', () => {
  const { save, membro } = init();
  membro.nivel = 40;
  const a = armasUnicasDe(save);
  a.fragmentos.ignavor = 9;
  assert.doesNotMatch(painel(save, membro.uid), /🔨 Forjar \(grátis/);
  assert.match(painel(save, membro.uid), /data-rel-criar-arma="Brasinha"[^>]*disabled/);
  a.fragmentos.ignavor = 10;
  const html = painel(save, membro.uid);
  assert.match(html, /🔨 Forjar \(10 frags\)/);
  assert.doesNotMatch(html, /data-rel-criar-arma="Brasinha"[^>]*disabled/);
});

test('N384/predicado: linhagemTemNivel100 cobre Nv.100 vivo e chave legada', () => {
  const { save, membro } = init();
  membro.nivel = 40;
  assert.equal(linhagemTemNivel100(save, 'Brasinha'), false);
  membro.nivel = 100;
  assert.equal(linhagemTemNivel100(save, 'Brasinha'), true);
  membro.nivel = 40;
  armasUnicasDe(save).liberadasPorNivel100.Brasinha = true; // save antigo, pré-N6
  assert.equal(linhagemTemNivel100(save, 'Brasinha'), true);
});
