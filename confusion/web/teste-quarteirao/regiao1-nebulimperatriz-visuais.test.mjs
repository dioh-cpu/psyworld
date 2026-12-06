import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  VISUAIS_NEBULIMPERATRIZ, PRECO_VISUAL_LOJA, visuaisAdquiridos, visualDoIndividuo, definirVisual,
  comprarVisualSimulado, infoPresencaVisual, marcarPresencaVisual, normalizarVisuaisSave,
  supremaCinematicaNebulimperatriz, temVisuaisProprios, arteDoVisual, diaBrasilia,
} from './regiao1-nebulimperatriz-visuais-regras.js';
import { concederPremioBannerSemanal } from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ, NEBULIMPERATRIZ_ARTE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { ESPECIES_COM_VISUAL_PROPRIO, attrsBrilhante, attrsPalcoBrilhante } from './regiao1-brilhante.js';
import { configurarSupremaMini, INDICE_SUPREMA_MINI } from './regiao1-mini-suprema.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { renderizarPainelVisuais } from './regiao1-nebulimperatriz-visuais-ui.js';
import { renderPalcoSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-ui.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const saveVazio = () => ({ idle: { equipe: [], exp: {} }, recompensas: { diamantes: 0 } });
const DESTAQUE = TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((l) => l.id === 'destaque');
// O sorteio do Brilhante é o último rng() do destaque: 0,001 sai Brilhante (< 0,3%), 0,5 sai normal.
const receber = (save, rngValor) => concederPremioBannerSemanal(save, DESTAQUE, () => rngValor);
const DIA = 86400000;

test('visuais: catálogo do João (original, Brilhante = variação 4, grátis = 3, loja = 1, 2, 5 e 6) com arquivos publicados', () => {
  const porOrigem = (o) => VISUAIS_NEBULIMPERATRIZ.filter((v) => v.origem === o).map((v) => v.numero).sort();
  assert.deepEqual(porOrigem('base'), [0]);
  assert.deepEqual(porOrigem('brilhante'), [4]);
  assert.deepEqual(porOrigem('presenca'), [3]);
  assert.deepEqual(porOrigem('loja'), [1, 2, 5, 6]);
  assert.equal(PRECO_VISUAL_LOJA, 'R$ 4,99');
  assert.equal(new Set(VISUAIS_NEBULIMPERATRIZ.map((v) => v.id)).size, VISUAIS_NEBULIMPERATRIZ.length);
  for (const v of VISUAIS_NEBULIMPERATRIZ) {
    for (const arquivo of [v.arte, v.miniatura, v.suprema, v.escudo]) {
      assert.ok(existsSync(REPO + arquivo) && statSync(REPO + arquivo).size > 1000, `falta ${arquivo}`);
    }
  }
  assert.ok(temVisuaisProprios('Nebulimperatriz') && !temVisuaisProprios('Brasinha'));
  assert.deepEqual([...ESPECIES_COM_VISUAL_PROPRIO], ['Nebulimperatriz']);
});

test('visuais: banner semanal dá a original com arte existente, ou a Brilhante (0,3%) já com a variação 4', () => {
  const s = saveVazio();
  const normal = receber(s, 0.5);
  const m = s.idle.equipe.find((x) => x.uid === normal.uid);
  assert.equal(normal.shiny, false);
  assert.equal(m.visual, 'original');
  assert.equal(m.arte, NEBULIMPERATRIZ_ARTE.transparente);
  assert.ok(existsSync(REPO + m.arte));
  const brilho = receber(s, 0.001);
  const b = s.idle.equipe.find((x) => x.uid === brilho.uid);
  assert.equal(b.shiny, true);
  assert.equal(b.visual, 'brilhante');
  assert.equal(b.arte, arteDoVisual('brilhante'));
  assert.match(brilho.detalhe, /BRILHANTE/);
  assert.deepEqual([...visuaisAdquiridos(s)].sort(), ['brilhante', 'original']);
});

test('visuais: cabidinho troca só entre visuais adquiridos, inclusive tirando o Brilhante, sem mexer no shiny', () => {
  const s = saveVazio();
  assert.equal(visuaisAdquiridos(s).size, 0);
  const { uid } = receber(s, 0.001);
  assert.equal(definirVisual(s, uid, 'fogo').ok, false);
  const r = definirVisual(s, uid, 'original');
  assert.ok(r.ok);
  const m = s.idle.equipe.find((x) => x.uid === uid);
  assert.equal(m.shiny, true, 'continua Brilhante para bônus e contagem');
  assert.equal(visualDoIndividuo(m), 'original');
  assert.equal(m.arte, arteDoVisual('original'));
  assert.ok(definirVisual(s, uid, 'brilhante').ok);
  assert.equal(definirVisual(s, 'nao-existe', 'original').ok, false);
});

test('visuais: loja vende 1, 2, 5 e 6 (compra simulada na Lab), nunca a grátis nem a Brilhante, e não cobra duas vezes', () => {
  const s = saveVazio();
  const { uid } = receber(s, 0.5);
  for (const id of ['galaxia-rosa', 'brilhante', 'original']) assert.equal(comprarVisualSimulado(s, id).ok, false, id);
  const c = comprarVisualSimulado(s, 'fogo', 123);
  assert.ok(c.ok && c.simulada);
  assert.equal(comprarVisualSimulado(s, 'fogo').ok, false);
  assert.deepEqual(s.idle.visuais.Nebulimperatriz.compras, [{ id: 'fogo', preco: 'R$ 4,99', em: 123, simulada: true }]);
  assert.ok(definirVisual(s, uid, 'fogo').ok);
  assert.equal(s.recompensas.diamantes > -1, true);
});

test('visuais: presença em 7 dias no banner (não precisam ser seguidos) libera a Galáxia Rosa, uma vez por dia', () => {
  const s = saveVazio();
  const t0 = Date.UTC(2026, 11, 6, 15);
  assert.ok(marcarPresencaVisual(s, t0).ok);
  assert.equal(marcarPresencaVisual(s, t0 + 3600000).ok, false, 'mesmo dia');
  const dias = [1, 3, 4, 8, 9, 15];
  for (const [i, d] of dias.entries()) {
    const r = marcarPresencaVisual(s, t0 + d * DIA);
    assert.ok(r.ok);
    assert.equal(r.ganhou, i === dias.length - 1);
  }
  const info = infoPresencaVisual(s, t0 + 15 * DIA);
  assert.deepEqual([info.dias, info.ganhou, info.completo], [7, true, true]);
  assert.ok(visuaisAdquiridos(s).has('galaxia-rosa'));
  assert.equal(marcarPresencaVisual(s, t0 + 20 * DIA).ok, false);
  assert.equal(diaBrasilia(Date.UTC(2026, 11, 7, 2, 59)), diaBrasilia(Date.UTC(2026, 11, 6, 12)), 'corte às 00h de Brasília');
});

test('visuais: save antigo com o PNG inexistente passa a usar a arte do visual (idempotente)', () => {
  const s = saveVazio();
  s.idle.equipe.push({ uid: 'velha', especie: 'Nebulimperatriz', arte: NEBULIMPERATRIZ_ARTE.fundoCinza, shiny: true });
  assert.equal(normalizarVisuaisSave(s), true);
  assert.equal(s.idle.equipe[0].visual, 'brilhante');
  assert.equal(s.idle.equipe[0].arte, arteDoVisual('brilhante'));
  assert.equal(normalizarVisuaisSave(s), false);
});

test('visuais: Brilhante dela não ganha filtro de paleta por cima (a arte do visual já tem as cores)', () => {
  assert.equal(attrsBrilhante({ especie: 'Nebulimperatriz', shiny: true }), '');
  assert.equal(attrsPalcoBrilhante({ especie: 'Nebulimperatriz', brilhante: true }), '');
});

test('visuais: a Suprema em batalha toca a cinemática do visual e mantém a mecânica do protótipo de suporte', () => {
  const base = () => criarUnidade({ id: 'a0', especie: 'Nebulimperatriz', nivel: 30, lado: 'a', papeis: {}, tier: 6 });
  const u = base();
  u.arte = arteDoVisual('fogo');
  configurarSupremaMini(u);
  const h = u.kit[INDICE_SUPREMA_MINI];
  assert.equal(h.arteSuprema.cinema, true);
  assert.equal(h.arteSuprema.clip, VISUAIS_NEBULIMPERATRIZ.find((v) => v.id === 'fogo').suprema);
  const v = base(); v.visual = 'cristal'; configurarSupremaMini(v);
  assert.equal(v.kit[INDICE_SUPREMA_MINI].arteSuprema.visual, 'cristal');
  const semVisual = base(); configurarSupremaMini(semVisual);
  assert.equal(semVisual.kit[INDICE_SUPREMA_MINI].arteSuprema.visual, 'original');
  const { arteSuprema: _a, ...mecanica } = h;
  const { arteSuprema: _b, ...mecanicaOriginal } = semVisual.kit[INDICE_SUPREMA_MINI];
  assert.deepEqual(mecanica, mecanicaOriginal, 'o visual não muda o golpe');
  assert.equal(h.id, 'mini_suprema_suporte');
  assert.equal(supremaCinematicaNebulimperatriz({ shiny: true }).visual, 'brilhante');
});

test('visuais: cabidinho e banner renderizam a galeria, a compra e a presença', () => {
  const s = saveVazio();
  const vazio = renderizarPainelVisuais(s);
  assert.match(vazio, /ainda não tem a Nebulimperatriz/);
  receber(s, 0.5);
  const html = renderizarPainelVisuais(s);
  for (const v of VISUAIS_NEBULIMPERATRIZ) assert.ok(html.includes(`data-vis-card="${v.id}"`), v.id);
  assert.match(html, /data-vis-comprar="fogo"[^>]*>Comprar · R\$ 4,99/);
  assert.match(html, /Em uso/);
  const banner = renderPalcoSemanalNebulimperatriz({ save: s });
  assert.match(banner, /data-vis-presenca="1"/);
  assert.match(banner, /Ela Brilhante/);
  assert.match(banner, /0,3%/);
});
