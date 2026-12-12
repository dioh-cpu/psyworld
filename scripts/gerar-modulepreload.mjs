// Atualiza a lista <link rel="modulepreload"> de regiao1.html. Rode depois de mudar imports:
//   node scripts/gerar-modulepreload.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, HTML, INICIO, FIM, blocoPreload, grafoModulos } from './modulepreload-grafo.mjs';

const arq = join(RAIZ, HTML);
const html = readFileSync(arq, 'utf8');
const lista = grafoModulos();
const bloco = blocoPreload(lista);
let novo;
if (html.includes(INICIO)) {
  novo = html.slice(0, html.indexOf(INICIO)) + bloco + html.slice(html.indexOf(FIM) + FIM.length);
} else {
  const ancora = '<script type="importmap">';
  const i = html.indexOf(ancora);
  const fimLinha = html.indexOf('\n', i);
  novo = html.slice(0, fimLinha + 1) + bloco + '\n' + html.slice(fimLinha + 1);
}
writeFileSync(arq, novo);
console.log(`${lista.length} módulos na lista de modulepreload de ${HTML}`);
