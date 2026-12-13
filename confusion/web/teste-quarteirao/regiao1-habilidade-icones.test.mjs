import { arteHabilidadeEquipe } from './regiao1-equipe-arte.js';
// Ícones exclusivos das habilidades da batalha: cada habilidade do catálogo tem um desenho próprio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, KITS_REINOS, KITS_CHEFES, kitDe } from './regiao1-batalha-habilidades.js';
import { HABILIDADES_DA_ESPECIE, ELEMENTO_DA_ESPECIE } from '../species.js';
import { configurarSupremaMini } from './regiao1-mini-suprema.js';
import { caminhoIconeHabilidade, iconeHabilidade, composicaoHabilidade, assinaturaIcone, MOTIVOS, acentoDoElemento } from './regiao1-habilidade-icones.js';

function catalogo() {
  const todas = new Map();
  const add = (h) => { if (h?.nome) todas.set(h.nome, h); };
  for (const k of Object.values(KITS)) (k || []).forEach(add);
  for (const k of Object.values(KITS_REINOS)) k.forEach(add);
  for (const k of Object.values(KITS_CHEFES)) k.forEach(add);
  for (const [esp, nomes] of Object.entries(HABILIDADES_DA_ESPECIE)) kitDe(esp, 'ataque', ELEMENTO_DA_ESPECIE?.[esp], nomes).forEach(add);
  return [...todas.values()];
}

test('toda habilidade do catálogo tem ícone com assinatura única', () => {
  const lista = catalogo();
  assert.ok(lista.length >= 250, `catálogo pequeno demais (${lista.length})`);
  const vistos = new Map();
  for (const h of lista) {
    const s = assinaturaIcone(composicaoHabilidade(h));
    assert.ok(!vistos.has(s), `"${h.nome}" repete o ícone de "${vistos.get(s)}"`);
    vistos.set(s, h.nome);
  }
});

test('N525: Pólen Feérico (Silfélia) não repete o ícone do Pólen Errante (Nebulimperatriz)', () => {
  const errante = kitDe('Nebulimperatriz', 'suporte', 'fada', HABILIDADES_DA_ESPECIE.Nebulimperatriz).find((h) => h.nome === 'Pólen Errante');
  const feerico = kitDe('Silfélia', 'suporte', 'fada', HABILIDADES_DA_ESPECIE.Silfélia).find((h) => h.nome === 'Pólen Feérico');
  assert.ok(errante && feerico);
  assert.equal(composicaoHabilidade(feerico).secundario, 'brilho');
  assert.notEqual(assinaturaIcone(composicaoHabilidade(feerico)), assinaturaIcone(composicaoHabilidade(errante)));
});

test('ícone é SVG válido, com motivo desenhado e cor do elemento', () => {
  for (const h of catalogo()) {
    const { svg, luz, composicao } = iconeHabilidade(h);
    assert.ok(MOTIVOS[composicao.principal], `${h.nome}: motivo ${composicao.principal} sem desenho`);
    if (composicao.secundario) assert.ok(MOTIVOS[composicao.secundario], `${h.nome}: motivo secundário sem desenho`);
    assert.match(svg, /^<svg class="hab-ic"[^>]*viewBox="0 0 64 64"/);
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /undefined|NaN/, h.nome);
    assert.match(luz, /^#[0-9a-f]{6}$/);
  }
});

test('Atacar, Defender e as cinco supremas têm desenhos próprios e diferentes entre si', () => {
  const kitBase = [{ id: 'a', nome: 'A', tipo: 'dano', cd: 1 }, { id: 'b', nome: 'B', tipo: 'dano', cd: 3 }, { id: 'c', nome: 'C', tipo: 'dano', cd: 5 }];
  const supremas = ['guerreiro', 'tanque', 'mago', 'assassino', 'suporte'].map((classe) => {
    const u = { kit: kitBase.slice(), elemento: 'trevas', classe };
    configurarSupremaMini(u);
    return u.kit[3];
  });
  const especiais = [{ id: 'atacar', nome: 'Atacar' }, { id: 'defender', nome: 'Defender' }, ...supremas];
  const desenhos = especiais.map((h) => { const c = composicaoHabilidade(h, 'trevas'); return `${c.principal}|${c.secundario}`; });
  assert.equal(new Set(desenhos).size, especiais.length, desenhos.join(', '));
  for (const s of supremas) assert.ok(composicaoHabilidade(s, 'trevas').suprema, `${s.nome} sem moldura de suprema`);
});

test('Latonhorn: as três habilidades da captura têm desenhos diferentes', () => {
  const kit = kitDe('Latonhorn', 'ataque', 'aco', HABILIDADES_DA_ESPECIE.Latonhorn);
  const comp = kit.map((h) => composicaoHabilidade(h));
  assert.deepEqual(comp.map((c) => c.principal), ['lamina', 'lamina', 'investida']);
  assert.ok(comp[1].duplo && !comp[0].duplo, 'Lâmina Dupla deve desenhar duas lâminas');
  assert.equal(new Set(kit.map((h) => assinaturaIcone(composicaoHabilidade(h)))).size, 3);
});

test('trevas usa roxo e elementos desconhecidos caem no neutro', () => {
  assert.equal(acentoDoElemento('trevas'), '#b67cff');
  assert.equal(acentoDoElemento('Noturno'), '#b67cff');
  assert.equal(acentoDoElemento('xyz'), acentoDoElemento('neutro'));
});

test('catálogo inteiro gera arte sem emoji/selos sobrepostos e sem SVG igual', () => {
  const lista = catalogo();
  const reais = lista.map((h) => iconeHabilidade(h).svg);
  assert.equal(new Set(reais).size, lista.length);
  for (const svg of reais) {
    assert.doesNotMatch(svg, /\p{Extended_Pictographic}|<style|<text|class="(?:selo|pips|sec)"/u);
    assert.match(svg, /aria-hidden="true"/);
  }
});

test('Abyssar: facada, investida e máscara têm quatro silhuetas contando a Suprema vermelha', () => {
  const ids = ['facada', 'perseguicao', 'hora_terror', 'mini_suprema_abyssar'];
  const [facada, perseguicao, terror, suprema] = ids.map((id) => iconeHabilidade({ id }, 'trevas'));
  assert.equal(new Set([facada.svg, perseguicao.svg, terror.svg, suprema.svg]).size, 4);
  assert.equal(suprema.composicao.suprema, true);
  assert.equal(suprema.luz, '#ff705f');
  assert.match(suprema.svg, /#ad1f39/);
  assert.doesNotMatch(terror.svg, /#ad1f39/);
  assert.equal(acentoDoElemento('__proto__'), '#ddd6ea');
});

test('Geadante usa três cartões dedicados no HUD e na Equipe sem mudar seu kit', () => {
  const kit = kitDe('Geadante', 'suporte', 'gelo', HABILIDADES_DA_ESPECIE.Geadante);
  assert.deepEqual(kit.map(h=>h.elemento), ['luz','luz','luz']);
  const slugs = ['brilho-gelido','aurora-mansa','cortina-boreal'];
  for (const [i,hab] of kit.entries()) {
    const caminho = `assets/confusion/interface/habilidades/cards/${slugs[i]}.webp`;
    assert.equal(caminhoIconeHabilidade(hab), caminho);
    assert.equal(arteHabilidadeEquipe(hab, 'gelo').caminho, caminho);
  }
  assert.equal(caminhoIconeHabilidade({id:'golpe_nao_publicado'}), null);
});

test('Os três iniciais têm nove cartões de habilidade distintos da Arena e da Ficha', () => {
  const caminhos = [];
  for (const especie of ['Brasinha', 'Sementil', 'Gotalume']) {
    const kit = kitDe(especie, 'ataque', ELEMENTO_DA_ESPECIE[especie], HABILIDADES_DA_ESPECIE[especie]);
    assert.equal(kit.length, 3);
    for (const habilidade of kit) {
      const caminho = caminhoIconeHabilidade(habilidade);
      assert.match(caminho, /\/cards\/.+\.webp$/);
      assert.equal(caminho, arteHabilidadeEquipe(habilidade, ELEMENTO_DA_ESPECIE[especie]).caminho);
      caminhos.push(caminho);
    }
  }
  assert.equal(new Set(caminhos).size, 9);
});
