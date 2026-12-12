// Grafo de imports estáticos da entrada do jogo (regiao1.html), para a lista <link rel="modulepreload">.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const PASTA = 'confusion/web/teste-quarteirao';
export const HTML = `${PASTA}/regiao1.html`;
const OVERLAY = 'ops/pages-release/overlays/candidate';
const IMPORT_MAP = { three: 'confusion/web/vendor/three.module.min.js' };
// Módulos que a página carrega: os <script type="module" src> e os que o script de entrada injeta com carregarModulo().
export function entradasDaPagina(html = readFileSync(join(RAIZ, HTML), 'utf8')) {
  const urls = [];
  for (const m of html.matchAll(/carregarModulo\(\s*'([^']+)'\s*\)/g)) urls.push(m[1]);
  for (const m of html.matchAll(/<script\s+type="module"\s+src="([^"]+)"/g)) urls.push(m[1]);
  return [...new Set(urls.map(u => u.replace(/^\.\//, '')))];
}
const RE_IMPORT = /(?:^|[;\n}])\s*(?:import\s[^'";]*?from\s*|import\s*|export\s[^'";]*?from\s*)['"]([^'"]+)['"]/gm;

// Imports da cópia do repositório e do overlay da Lab, juntos. Só entram na lista módulos que existem no repositório,
// para a lista não pedir arquivo inexistente no servidor local nem na prévia.
function lerServido(caminho) {
  const textos = [];
  for (const arq of [join(RAIZ, caminho), join(RAIZ, OVERLAY, caminho)]) if (existsSync(arq)) textos.push(readFileSync(arq, 'utf8'));
  return textos.join('\n;\n');
}

// Devolve as URLs relativas à pasta da página, em ordem de profundidade (as primeiras são pedidas antes).
export function grafoModulos() {
  const vistos = new Map();
  let fila = entradasDaPagina().map(u => ({ caminho: posix.join(PASTA, u.split('?')[0]), url: u, prof: 1 }));
  while (fila.length) {
    const prox = [];
    for (const item of fila) {
      const chave = posix.join(PASTA, item.url);
      if (vistos.has(chave)) continue;
      if (!existsSync(join(RAIZ, item.caminho))) continue;
      vistos.set(chave, { ...item, chave });
      const texto = lerServido(item.caminho);
      for (const m of texto.matchAll(RE_IMPORT)) {
        const espec = m[1];
        let alvo;
        if (IMPORT_MAP[espec]) alvo = IMPORT_MAP[espec];
        else if (espec.startsWith('.')) {
          const [p, q] = espec.split('?');
          alvo = posix.normalize(posix.join(posix.dirname(item.caminho), p)) + (q ? `?${q}` : '');
        } else continue;
        const [cam] = alvo.split('?');
        const url = posix.relative(PASTA, cam) + (alvo.includes('?') ? `?${alvo.split('?')[1]}` : '');
        prox.push({ caminho: cam, url: url.startsWith('.') ? url : `./${url}`, prof: item.prof + 1 });
      }
    }
    fila = prox;
  }
  return [...vistos.values()].map(v => ({ ...v, url: v.url.startsWith('.') ? v.url : `./${v.url}` }));
}

export const INICIO = '<!-- modulepreload:inicio (gerado por scripts/gerar-modulepreload.mjs; não editar à mão) -->';
export const FIM = '<!-- modulepreload:fim -->';

export function blocoPreload(lista = grafoModulos()) {
  return [INICIO, ...lista.map(m => `<link rel="modulepreload" href="${m.url}">`), FIM].join('\n');
}
