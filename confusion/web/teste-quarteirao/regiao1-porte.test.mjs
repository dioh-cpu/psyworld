// Escala na Mini pelo porte corporal (não pela forma) — 15/12, pente fino do João.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESPECIES } from '../species.js';
import { porteDe, tabelaDePortes, PORTES, fracaoCorpoDoClipe, chaveDoClipe, FRACAO_CORPO_IDLE } from './regiao1-porte.js';

const ler = (arq) => readFileSync(new URL(arq, import.meta.url), 'utf8');

test('toda espécie com arte tem porte; a Nebulimperatriz fica com a regra própria', () => {
  const tabela = tabelaDePortes();
  for (const nome of Object.keys(ESPECIES)) {
    if (nome === 'Nebulimperatriz') { assert.equal(porteDe(nome, 3), null); continue; }
    assert.ok(Object.hasOwn(tabela, nome), `${nome} sem porte`);
    for (const f of [1, 2, 3]) assert.ok(PORTES.includes(porteDe(nome, f)), `${nome} F${f}`);
  }
});

test('os casos dos prints de 15/12 ficam no mesmo porte, aliado ou inimigo', () => {
  for (const n of ['Sementil', 'Olarinho', 'Tatuveludo', 'Mentinho', 'Hortinha', 'Coralito', 'Gotalume', 'Brasinha'])
    assert.equal(porteDe(n, 1), 'pequeno', n);
  for (const n of ['Falesário', 'Náutiluz']) assert.equal(porteDe(n, 2), 'medio', n);
  assert.equal(porteDe('Abyssar', 3), 'colossal');
});

test('evoluir só muda o tamanho quando a espécie muda de porte', () => {
  assert.notEqual(porteDe('Sementil', 1), porteDe('Brotavel', 2));
  assert.equal(porteDe('Salinho', 1), porteDe('Saligarra', 2));
  assert.equal(porteDe('Tatuveludo', 1), porteDe('Tatuveludo', 2));
  // Espécie desconhecida fica no porte padrão (médio), sem olhar forma ou fase.
  assert.equal(porteDe('Nova', 1, 'inicial'), 'medio');
  assert.equal(porteDe('Nova', 3, 'evolucao'), 'medio');
  assert.equal(porteDe('Nova', 2), 'medio');
});

test('fração do corpo no quadro: idle, andar, espelho e clipes do Cap. 1', () => {
  assert.equal(chaveDoClipe('https://dioh-cpu.github.io/psyworld/assets/confusion/animacoes/hortinha/idle-direita.webm?v=2'), 'confusion/animacoes/hortinha/idle-direita.webm');
  assert.deepEqual(fracaoCorpoDoClipe('../../../assets/confusion/animacoes/hortinha/idle-esquerda.webm'), FRACAO_CORPO_IDLE['confusion/animacoes/hortinha/idle-direita.webm']);
  assert.deepEqual(fracaoCorpoDoClipe('../../../assets/confusion/animacoes/hortinha/andar-direita.webm'), FRACAO_CORPO_IDLE['confusion/animacoes/hortinha/idle-direita.webm']);
  assert.ok(fracaoCorpoDoClipe('https://confusion-waves-salinho-lab.pages.dev/arena/olarinho-f1-idle.webm')[0] > 0.5);
  assert.equal(fracaoCorpoDoClipe('../../../assets/confusion/animacoes/xyz/ataque.webm'), null);
  for (const [k, [g, b]] of Object.entries(FRACAO_CORPO_IDLE)) assert.ok(g > 0.3 && g <= 1.1 && b >= 0 && b < 0.3, k);
});

test('a Mini aplica a altura pelo porte e corrige a margem do idle a partir dos pés', () => {
  const css = ler('./regiao1-interface.css');
  const bloco = css.slice(css.indexOf('/* Porte corporal (regiao1-porte.js)'));
  const altura = (p) => Number(new RegExp(`data-porte${p ? `="${p}"` : ''}\\] \\{\\s*--mini-porte-h:([\\d.]+)dvh`).exec(bloco)?.[1]);
  const alturas = [altura(''), altura('medio'), altura('grande'), altura('colossal')];
  assert.ok(alturas.every(Number.isFinite), alturas);
  assert.deepEqual([...alturas].sort((a, b) => a - b), alturas);
  assert.match(bloco, /\.un\.un\[data-porte\]\[data-especie\] \{\s*--mini-h:var\(--mini-porte-h\)/);
  assert.match(bloco, /:not\(\[data-formacao-4x4\]\) > \.un\.un\[data-porte\]\[data-especie\]:not\(\[data-formacao-solo\]\) \{\s*--mini-h:min\(var\(--mini-porte-h\),calc\(var\(--mini-faixa\) \* var\(--mini-porte-faixa\)\)\)/);
  assert.match(bloco, /\.un-fig\[data-anim-ativo="1"\]:not\(\[data-clipe-no-lugar\]\) \{\s*scale:calc\(\.95 \/ var\(--fracao-corpo,\.95\)\)/);
  assert.match(bloco, /transform-origin:50% 100%/);
  assert.doesNotMatch(bloco, /Nebulimperatriz"\]/);
  // A regra 1,45× da Nebulimperatriz (PR #833) continua intacta.
  const tela = ler('./regiao1-batalha-tela.js');
  assert.match(tela, /\.un\[data-especie="Nebulimperatriz"\] \.un-fig \{ scale: 1\.45; transform-origin: 50% 100%; \}/);
  assert.match(tela, /const porte = \(sprite\.forma \|\| 1\) <= 3 \? porteDe\(u\.especie, sprite\.forma \|\| 1, faseDaEspecie\(u\.especie\)\) : null;/);
  assert.match(tela, /instalarCorrecaoCorpo\(el\);/);
  assert.match(ler('./regiao1.html'), /<link rel="modulepreload" href="\.\/regiao1-porte\.js">/);
});

test('slots de Relíquia da Equipe iguais e legíveis deitado; revelação recorta só o transparente', () => {
  const css = ler('./regiao1-equipe-santuario-css.js');
  assert.match(css, /\.eq-gear-wrap \{ width:100%; min-width:0; justify-items:center; \}/);
  assert.match(css, /\.eq-gear-label \{ font-size:clamp\(11px,1\.05vw,13px\)/);
  assert.match(css, /grid-template-columns:clamp\(68px,8\.5vw,87px\) minmax\(0,1fr\) clamp\(68px,8\.5vw,87px\)/);
  const rv = ler('./regiao1-revelacao.js');
  assert.match(rv, /<img class="rv-arte" data-arte-banner /);
  assert.match(rv, /prepararArteBanner\(\);/);
});

test('pés no anel: idles com folga embaixo descem a figura; protótipos da Arena estão na tabela por porte', () => {
  // Sementil/Gotalume (normal, grátis, shiny) têm folga transparente embaixo dos pés;
  // sem ela a figura flutua acima do anel depois da escala (print 1-3 de 15/12).
  for (const k of Object.keys(FRACAO_CORPO_IDLE).filter(k => /(sementil|gotalume)-f1\/idle-/.test(k)))
    assert.ok(FRACAO_CORPO_IDLE[k][1] > 0.1, `${k} sem folga dos pés`);
  assert.ok(fracaoCorpoDoClipe('assets/confusion/animacoes/carvalhopio-oracular-f4/idle-direita.webm')[1] > 0);
  // Pela arte, não pela forma: a mesma resposta em qualquer forma.
  for (const f of [1, 2, 3]) {
    assert.equal(porteDe('Cortujim', f), 'pequeno');
    assert.equal(porteDe('Cascovera', f), 'medio');
    for (const n of ['Carvalhópio', 'Corvessério', 'Coffrimorde']) assert.equal(porteDe(n, f), 'grande');
    // Sem linha na tabela: médio, nem forma nem fase decidem.
    for (const fase of [null, 'inicial', 'evolucao']) assert.equal(porteDe('Onírico Novo Sem Tabela', f, fase), 'medio');
  }
  // A fileira da frente reserva a altura das fichas de Auto acima do painel.
  const css = readFileSync(new URL('./regiao1-interface.css', import.meta.url), 'utf8');
  assert.match(css, /:has\(\.tb-hab-auto\) \.tb-campo:not\(\[data-formacao-4x4\]\) \{--mini-hud-fichas:18px;\}/);
  assert.match(css, /max\(var\(--mini-hud-inferior,72px\),72px\) - var\(--mini-hud-fichas,0px\)/);
});

test('layout da Mini (porte corporal) vale em Torres, Calabouços e mapa, com saída de QA', async () => {
  const { layoutMiniNaBatalha } = await import('./regiao1-batalha-tela.js');
  assert.equal(layoutMiniNaBatalha({}, ''), true, 'Torre/Calabouço/mapa sem flag usam o layout da Mini');
  assert.equal(layoutMiniNaBatalha({ campanhaMini: true, previaHudMini302: true }, ''), true);
  assert.equal(layoutMiniNaBatalha({ previaHudMini302: false }, ''), false, 'pedido explícito do antigo');
  assert.equal(layoutMiniNaBatalha({}, '?batalha-preview=antigo'), false);
  assert.equal(layoutMiniNaBatalha({ previaHudMini302: true }, '?batalha-preview=antigo'), true);
  const css = readFileSync(new URL('./regiao1-interface.css', import.meta.url), 'utf8');
  assert.match(css, /:is\(\[data-layout-mini-novo\], \[data-missao-secundaria\]\) \.tb-campo\[data-formacao-4x4\]/, 'fração do porte no 4×4 sem mexer na Campanha Mini');
});
