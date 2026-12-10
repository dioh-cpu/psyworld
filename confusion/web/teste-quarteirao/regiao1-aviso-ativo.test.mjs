import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const fonte = arq => readFileSync(new URL(arq, import.meta.url), 'utf8');

test('toast ativo não pertence à lista oculta e não intercepta toques ou a camada crítica', () => {
  const html = fonte('./regiao1.html');
  const ocultos = html.match(/body\.cw-campanha-legada-desativada :is\(([^)]+)\)/)?.[1];
  assert(ocultos?.includes('#cena') && !ocultos.includes('#aviso-saida'));
  assert.match(html, /<div id="aviso-saida" role="status"/);
  const regra = html.match(/body\.cw-campanha-legada-desativada #aviso-saida\s*\{([^}]*)\}/)?.[1] || '';
  assert.match(regra,/pointer-events:\s*none/);
  const z = Number(regra.match(/z-index:\s*(\d+)/)?.[1]);
  for (const [arquivo, seletor] of [
    ['./regiao1-resultado-ui.js', '#res-batalha-overlay'],
    ['./regiao1-conta.js', '#conta-gate'],
  ]) {
    const css = fonte(arquivo);
    const indice = css.indexOf(`${seletor}{`) >= 0 ? css.indexOf(`${seletor}{`) : css.indexOf(`${seletor} {`);
    const bloco = css.slice(indice, css.indexOf('}',indice));
    assert(z > 55 && z < Number(bloco.match(/z-index:\s*(\d+)/)?.[1]));
  }
});
