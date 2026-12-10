import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { renderVitrineAdventurer } from './regiao1-adventurer-vitrine.js';
import { poolBanner, GARANTIAS_BANNER, CHANCES_BANNER_PERMANENTE_PCT, T5_BANNER } from './regiao1-exp-regras.js';

const render = (override = {}) => renderVitrineAdventurer({
  pool: poolBanner(), progresso: { tickets: 0 }, saldoGratis: 0,
  verCapa: false, capa: 'old.webp', mostrarChances: true, ...override,
});

test('vitrine usa os T5 e as chances permanentes atuais sem mudar a seleção', () => {
  const html = render();
  for (const nome of T5_BANNER) assert.match(html, new RegExp(nome === 'Florivel' ? 'Florível' : nome));
  assert.equal((html.match(/class="adv-card"/g) || []).length, T5_BANNER.length);
  assert.match(html, /Água \/ Dragão/);
  for (const chance of Object.values(CHANCES_BANNER_PERMANENTE_PCT)) assert.ok(html.includes(`<strong>${chance}%</strong>`));
  assert.match(html, /0,3%/);
  for (const [i, garantia] of Object.values(GARANTIAS_BANNER).entries()) assert.ok(html.includes(`T${i+3} em até <b>${garantia}</b>`));
  assert.match(html, /100 diamantes por ticket/);
});

test('aba Chances do permanente: sem ela o painel some, mas os 3 T5 continuam', () => {
  const com = render({ mostrarChances: true });
  assert.match(com, /data-inv-chances-permanente="1" aria-pressed="true"/);
  assert.match(com, /Lendária · T5<\/span><i[^>]*><\/i><strong>5%<\/strong>/);
  const sem = render({ mostrarChances: false });
  assert.match(sem, /data-inv-chances-permanente="1" aria-pressed="false"/);
  assert.doesNotMatch(sem, /Chances e garantias/);
  assert.doesNotMatch(sem, /Lendária · T5<\/span>/);
  assert.equal((sem.match(/class="adv-card"/g) || []).length, T5_BANNER.length);
});

test('compra, capa e invocação mantêm os nomes de ações e a disponibilidade', () => {
  const sem = render(), com = render({ progresso: { tickets: 4 }, saldoGratis: 6 });
  assert.match(sem, /data-invocar="1" disabled/);
  assert.match(sem, /data-invocar="10" disabled/);
  assert.doesNotMatch(com, /data-invocar="(?:1|10)" disabled/);
  assert.match(com, /Invocar ×1 \(grátis\)/);
  assert.doesNotMatch(com, /Invocar ×10 \(grátis\)/);
  assert.match(com, /data-inv-compra[r]-ticket="1"/);
  const capa = render({ verCapa: true, capa: 'cape.webp?q=1&v=2' });
  assert.match(capa, /data-inv-capa="1" aria-pressed="true"/);
  assert.match(capa, /src="cape\.webp\?q=1&amp;v=2"/);
  assert.doesNotMatch(capa,/class="adv-card"/);
});

test('prêmio da Mini 1-1 usa a vitrine atual e só oferece os dez grátis', () => {
  const html = render({ invocacaoTutorial: true, progresso: { tickets: 10 }, saldoGratis: 10 });
  assert.match(html, /class="adv-vitrine"/);
  assert.match(html, /Primeira vitória · Mini 1-1/);
  assert.match(html, /data-invocar="10" data-invocar-premio="11" data-cw-tut-alvo/);
  assert.equal([...html.matchAll(/data-invocar=/g)].length, 1);
  assert.doesNotMatch(html, /data-inv-comprar-ticket/);
});

test('os controles de Chances trazem a primeira linha à vista sem esconder o acionador', () => {
  const src = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(src, /renderChancesBanner\(t, '\[data-inv-chances-semanal\]', '\.sem-chances-tabela tr', verChancesSemanal\)/);
  assert.match(src, /renderChancesBanner\(t, '\[data-inv-chances-permanente\]', '\.adv-chances li', verChancesPermanente\)/);
  const ini = src.indexOf('  function renderChancesBanner(');
  const fim = src.indexOf('  function abaOficina()', ini);
  assert.ok(ini >= 0 && fim > ini);
  const mostrar = new Function('$', 'window', 'renderComFocoBanner', src.slice(ini, fim) + 'return renderChancesBanner;');
  const origem = {};
  const chamadas = [];
  const controle = { getBoundingClientRect: () => ({ top: 276, bottom: 320 }), scrollIntoView: () => chamadas.push('fechar') };
  const primeira = { getBoundingClientRect: () => ({ top: 350, bottom: 370 }) };
  const corpo = { getBoundingClientRect: () => ({ top: 0, bottom: 320 }), scrollTop: 0 };
  const render = mostrar(id => ({ controle, primeira, '#exp-corpo': corpo })[id], { innerHeight: 320 },
    (el, seletor) => chamadas.push([el, seletor]));
  render(origem, 'controle', 'primeira', true);
  assert.equal(corpo.scrollTop, 58);
  render(origem, 'controle', 'primeira', false);
  assert.equal(corpo.scrollTop, 58);
  assert.deepEqual(chamadas, [[origem, 'controle'], [origem, 'controle'], 'fechar']);
});
