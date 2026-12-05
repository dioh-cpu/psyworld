import test from 'node:test';
import assert from 'node:assert/strict';
import { renderVitrineAdventurer } from './regiao1-adventurer-vitrine.js';
import { poolBanner, GARANTIAS_BANNER, CHANCES_BANNER_PERMANENTE_PCT, T5_BANNER } from './regiao1-exp-regras.js';

const render = (override = {}) => renderVitrineAdventurer({
  pool: poolBanner(), progresso: { tickets: 0 }, saldoGratis: 0,
  verCapa: false, capa: 'old.webp', ...override,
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
