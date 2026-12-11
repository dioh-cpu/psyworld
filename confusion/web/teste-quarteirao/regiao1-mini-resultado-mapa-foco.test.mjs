import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Voltar do resultado refoca a fase selecionada sem interromper o tutorial', () => {
  const mini = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const evento = mini.slice(mini.indexOf('      onVoltar: () => {'), mini.indexOf('    if (liberarRepeticao) montarRepeticaoNoResultado'));
  assert.match(evento, /pararRepeticao\(\);\s*if \(!abrirPendenciaTutorial\(\)\) \{\s*renderMapa\(\);/);
  assert.match(evento, /if \(!mostrarLicaoDomadorMini\(getSave\(\), salvar\) && modal.classList.contains\('aberto'\)\) \{\s*body.querySelector\('\[data-cm-fase\]\[aria-pressed="true"\]'\)\?\.focus\(\)/);
});

test('Equipe aberta pelo resultado recebe foco e devolve para a fase que ficou no mapa', () => {
  const mini = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const equipe = mini.slice(mini.indexOf('      onEquipeMini: !pendencia'), mini.indexOf('      podeProxima: !res.primeiraDerrota'));
  assert.match(equipe, /pararRepeticao\(\);\s*window\.regiaoExp\?\.abrir\('equipe', 0, 'campanhaMini'\);/);
  assert.match(equipe, /if \(equipe && modal\.inert && modal\.classList\.contains\('aberto'\)\)/);
  assert.match(equipe, /focoEquipeResultadoMini = true;\s*equipe\.querySelector\('#exp-fechar'\)\?\.focus/);
  const retorno = mini.slice(mini.indexOf('  function suspenderParaEquipe('));
  assert.match(retorno, /\(focoEquipeResultadoMini \|\| focoInvocacaoTutorialMini\) \? \(body\.querySelector\('\[data-cm-fase\]\[aria-pressed="true"\]'\) \|\| voltarBtn\)/);
  assert.match(retorno, /if \(!ativo\) \{[^}]*focoEquipeResultadoMini = false;\s*focoInvocacaoTutorialMini = false;/);
});

test('resultado da Endless recoloca o foco no mapa sem puxar uma camada suspensa', () => {
  const fonte = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf("origem: 'endless-mini'");
  const fim = fonte.indexOf('          });', inicio);
  const callback = fonte.slice(inicio, fim).match(/onVoltar: \(\) => \{([\s\S]+)\n            \},/)?.[1];
  assert.ok(callback);
  const voltar = new Function('renderMapa', 'modal', 'body', callback);
  for (const [inert, aberto, focado] of [[false, true, true], [true, true, false], [false, false, false]]) {
    let rendeu = 0, focou = false;
    voltar(() => rendeu++, { inert, classList: { contains: () => aberto } }, {
      querySelector(seletor) {
        assert.equal(seletor, '[data-cm-fase][aria-pressed="true"]');
        return { focus() { focou = true; } };
      },
    });
    assert.equal(rendeu, 1);
    assert.equal(focou, focado);
  }
});
