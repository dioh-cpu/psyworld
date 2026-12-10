import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { NOME_ELEMENTO } from '../core.js';
import { FUNDOS_ORIGINAIS_EQUIPE } from './regiao1-equipe-fundos.js';
import { temaDeEquipe, retratoEquipe, arteHabilidadeEquipe } from './regiao1-equipe-arte.js';

test('Equipe: todos os elementos têm visual existente e legado normaliza sem mudar tipo', () => {
  for (const id of Object.keys(NOME_ELEMENTO)) {
    const tema = temaDeEquipe(id);
    assert.equal(tema.id, id);
    assert.ok(existsSync(new URL(`../../../${tema.cenario}`, import.meta.url)), tema.cenario);
  }
  assert.equal(temaDeEquipe(' Notúrno ').id, 'trevas');
  assert.equal(temaDeEquipe('ÁGUA').id, 'agua');
  assert.equal(temaDeEquipe('__proto__').id, 'neutro');
  assert.equal(new Set(['fogo', 'agua', 'planta', 'trevas'].map((id) => temaDeEquipe(id).cenario)).size, 4);
});

test('Equipe: retratos oficiais quando disponíveis; arte de habilidade é semântica', () => {
  assert.match(retratoEquipe('Abyssar'), /elenco\/abyssar\.webp$/);
  assert.match(retratoEquipe('Brasinha'), /iniciais\/brasinha\.webp$/);
  assert.equal(retratoEquipe('desconhecido'), null);
  const icones = ['facada', 'perseguicao', 'hora_terror'].map((id) => arteHabilidadeEquipe({ id }, 'trevas'));
  assert.equal(new Set(icones.map((i) => i.svg)).size, 3);
  const arte = arteHabilidadeEquipe({ id: 'jato' }, 'agua').caminho;
  assert.match(arte, /agua\.png$/);
  assert.ok(existsSync(new URL(`../../../${arte}`, import.meta.url)));
});

test('Equipe: manifesto só substitui cenários por artes publicáveis de elementos reais', () => {
  for (const id of ['fogo', 'agua', 'planta']) assert.ok(Object.hasOwn(FUNDOS_ORIGINAIS_EQUIPE, id));
  for (const [id, caminho] of Object.entries(FUNDOS_ORIGINAIS_EQUIPE)) {
    assert.ok(Object.hasOwn(NOME_ELEMENTO, id));
    assert.notEqual(id, 'trevas');
    assert.equal(caminho, `menus-v1/equipe/fundos/${id}.webp`);
    assert.equal(temaDeEquipe(id).cenario, `assets/confusion/interface/${caminho}`);
  }
  assert.match(temaDeEquipe('noturno').cenario, /observatorio\.webp$/);
});

test('Equipe pelo Refúgio registra o atalho e devolve foco ao sair', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(js, /veioDoAtalhoEquipe = dest === 'equipe' && painel === 'descanso' && t\.matches\('button\.ref-dock\[data-desc-ir="equipe"\]'\)/);
  assert.match(js, /if \(veioDoAtalhoEquipe\) historicoExp\.push\(\{ painel, aba, fichaUid, voltarEquipeRefugio: true \}\)/);
  assert.match(js, /veioDoAtalhoEquipe\) \$\('#exp-fechar'\)\?\.focus\(/);
  assert.match(js, /if \(ant\.voltarEquipeRefugio\) \{\s*const atalho = modal\.querySelector\('button\.ref-dock\[data-desc-ir="equipe"\]:enabled'\);\s*if \(atalho\?\.getClientRects\(\)\.length\) atalho\.focus\(/);
});

test('Escape da Equipe fecha a ficha ou os filtros antes de sair', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const trecho = js.slice(js.indexOf("const voltaEquipe = painel === 'equipe'"), js.indexOf("if (!(voltaTorres || voltaCalaboucos || voltaFormacao || voltaBolsaEstrelas || voltaEquipe))"));
  assert.match(trecho, /\(origem\?\.voltarEquipeRefugio \|\| origem\?\.formacaoDetalhesUid\)\s*&&\s*refugioEmPrimeiroPlano\(\) && !tela\.aberta\(\) && !document\.querySelector\('dialog\[open\], #res-batalha-overlay'\)/);
  assert.match(trecho, /if \(fecharFicha\?\.getClientRects\(\)\.length\) fecharFicha\.click\(\)/);
  assert.match(trecho, /filtrosAbertos\.open = false;\s*filtrosAbertos\.querySelector\('summary'\)\?\.focus\(/);
});
