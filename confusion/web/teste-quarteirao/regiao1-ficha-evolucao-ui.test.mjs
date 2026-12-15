import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { modeloFormas, renderTrilhaEvolucao, renderEssenciasEvolucao } from './regiao1-ficha-evolucao-ui.js';

const arv = { indiceAtual: 0, formas: [{ especie:'Base', arte:'base.png', atual:true }, { especie:'Segunda', arte:'segunda.png' }, { especie:'Final', arte:'final.png' }] };
const render = (u, evo = null, doces = 0, a = arv) => renderTrilhaEvolucao({ u, evo, doces, arv:a, idx:0, esc:String, img:String, requisitosNormal:'' });
const estados = (html) => Array.from(html.matchAll(/data-evo-estado="([^"]+)"/g), (m) => m[1]);

test('a forma seguinte depende da elegibilidade da regra; as futuras ficam bloqueadas', () => {
  assert.deepEqual(estados(render({}, { proximaFase:2, podeEvoluir:false })), ['atual','bloqueada','bloqueada']);
  assert.deepEqual(estados(render({}, { proximaFase:2, podeEvoluir:true })), ['atual','elegivel','bloqueada']);
  assert.deepEqual(estados(render({}, null, 0, { indiceAtual:0, formas:arv.formas.slice(0,1) })), ['atual','indisponivel','indisponivel']);
});
test('Halloween preserva a forma atual e não oferece evolução por doces', () => {
  const u = { especie:'Abobrisco', tierHW:1 };
  assert.deepEqual(estados(render(u)), ['atual','distinta','distinta']);
  assert.deepEqual(estados(render({ ...u, tierHW:4 })), ['distinta','atual','distinta']);
  assert.match(render(u), /tier de origem não muda/);
  assert.doesNotMatch(render(u), /data-evo-sazonal|Avançar tier/);
  const a = { especie:'Abyssar', tierHW:5 };
  assert.deepEqual(modeloFormas(a, arv, null).formas.map((x) => Boolean(x.arte)), [false,false,true]);
  assert.deepEqual(estados(render(a)), ['indisponivel','indisponivel','atual']);
});

test('requisitos e ações ficam no mesmo grid, sem remover controles', () => {
  const html = renderTrilhaEvolucao({ u:{}, arv, esc:String, img:String,
    requisitosNormal:'<div class="cw-evo-requisitos">Próxima forma</div>',
    acoesFicha:'<section class="eq-gerenciar">Level +, Star Up, Equipamentos e relíquias</section>',
  });
  assert.match(html, /class="cw-evo-par">\s*<div class="cw-evo-requisitos">Próxima forma<\/div>\s*<section class="eq-gerenciar">Level \+, Star Up, Equipamentos e relíquias<\/section>/);
});

test('essências exibem apenas requisitos reais, arte por tamanho e cor do par', () => {
  const opt = { parEssencia:'ignea', essenciaNome:'Essência Ígnea', custoEssencias:{menor:20,media:5,maior:0}, saldoEssencias:{ menor:0, media:5 } };
  const html = renderEssenciasEvolucao(opt, String, String);
  assert.match(html, /--cw-evo-essencia-cor:#ff9969/);
  assert.match(html, /data-porte="menor" data-suficiente="false"[\s\S]+essencia-menor.png[\s\S]+Essência Ígnea[\s\S]+0\/20/);
  assert.match(html, /data-porte="media" data-suficiente="true"[\s\S]+essencia-media.png[\s\S]+5\/5/);
  assert.doesNotMatch(html, /essencia-maior.png/);
  const mares = renderEssenciasEvolucao({...opt,parEssencia:'mares'}, String, String);
  assert.match(mares, /--cw-evo-essencia-cor:#73d5f1/);
});

test('o pós-evolução põe a forma atual em vista antes do foco', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const trecho = fonte.slice(fonte.indexOf('if (tocarEquipe(d, t))')).match(/if \(d\.evoForma !== undefined\) \{[\s\S]*?(?=\n      else if \(d\.fichaAbrir\))/)?.[0];
  assert.ok(trecho);
  const chamadas = [];
  const atual = {
    scrollIntoView({ block }) { chamadas.push(['scroll', block]); },
    focus({ preventScroll }) { chamadas.push(['foco', preventScroll]); },
  };
  const modal = { querySelector(s) { return s.includes('[aria-current="step"]') ? atual : null; } };
  runInNewContext(trecho, { d:{ evoForma:'0' }, modal });
  assert.equal(atual.tabIndex, -1);
  assert.deepEqual(chamadas, [['scroll','nearest'], ['foco',true]]);
});

test('shiny sem arte própria recebe o filtro brilhante na trilha; inicial F1 shiny não duplica', () => {
  const nebula = renderTrilhaEvolucao({ u:{ especie:'Nebulimperatriz', shiny:true },
    arv:{ indiceAtual:0, formas:[{ especie:'Nebulimperatriz', arte:'nebula.png', atual:true }] },
    esc:String, img:String, requisitosNormal:'' });
  assert.match(nebula, /<img src="nebula\.png" alt="" data-brilhante="galaxia"/);
  const brasinha = renderTrilhaEvolucao({ u:{ especie:'Brasinha', shiny:true, formaFase:1 },
    arv:{ indiceAtual:0, formas:[{ especie:'Brasinha', arte:'b.png', atual:true }, { especie:'Brasar', arte:'b2.png' }] },
    esc:String, img:String, requisitosNormal:'', arteAtual:'brasinha-shiny.webp' });
  assert.match(brasinha, /<img src="brasinha-shiny\.webp" alt="" onerror/);
  assert.match(brasinha, /<img src="b2\.png" alt="" data-brilhante=/);
  const normal = render({ especie:'Nebulimperatriz' });
  assert.doesNotMatch(normal, /data-brilhante/);
});
