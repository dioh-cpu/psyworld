import test from 'node:test';
import assert from 'node:assert/strict';
import { renderParticipantesMini } from './regiao1-vitoria-mini-ui.js';

const esc = String;
const dados = [
  { id: 'a0', nome: 'Duplicado', danoHp: 28, dano: 800, hpRecuperado: 10 },
  { id: 'a1', nome: 'Duplicado', danoHp: 111, dano: 111, hpRecuperado: 0 },
  { id: 'a2', nome: 'Outro', danoHp: 111, dano: 200, hpRecuperado: 0 },
  { id: 'a3', nome: 'Curador', danoHp: 0, dano: 0, hpRecuperado: 400 },
];
test('MVP ordena pelo HP realmente removido e desempata pela formação, sem modificar os dados', () => {
  const antes = structuredClone(dados);
  const html = renderParticipantesMini({ estatisticas: dados, rapida: false, venceu: true, esc });
  assert.deepEqual([...html.matchAll(/data-rb-participante="([^"]+)"/g)].map(m => m[1]), ['a1', 'a2','a0','a3']);
  assert.equal((html.match(/data-rb-mvp/g) || []).length, 1);
  assert.match(html, /data-rb-participante="a1">\s*<span class="rb-mini-nome"><span class="rb-mini-identidade"><span class="rb-mini-mvp" data-rb-mvp>MVP<\/span><b>Duplicado/);
  assert.deepEqual(dados, antes);
});
test('Sem MVP para zero, estatística indisponível, derrota ou batalha rápida', () => {
  const casos = [
    { estatisticas: dados.map(s => ({ ...s, danoHp: 0 })), venceu: true },
    { estatisticas: [{ ...dados[0], danoHp: undefined }], venceu: true },
    { estatisticas: [], venceu: true },
    { estatisticas: dados, venceu: false },
    { estatisticas: dados, venceu: true, rapida: true },
  ];
  for (const c of casos) assert.doesNotMatch(renderParticipantesMini({ ...c, esc }), /data-rb-mvp/);
});

test('Resultado Mini mostra classe logo após nome e elemento com estrela só no brilhante', () => {
  const html = renderParticipantesMini({ estatisticas: [
    { id:'a0',nome:'Sementil',classe:'tanque',elemento:'planta',brilhante:true,danoHp:0,escudoAbsorvido:42 },
    { id:'a1',nome:'Cindrário',classe:'mago',elemento:'fogo',brilhante:false,danoHp:10 },
  ], rapida:false, venceu:true, esc });
  assert.match(html, /<b>Sementil<\/b><small class="rb-mini-classe">Tanque<\/small>/);
  assert.match(html, /<b>Cindrário<\/b><small class="rb-mini-classe">Mago<\/small>/);
  assert.match(html, /Planta<\/span><span class="rb-mini-brilhante" role="img" aria-label="Brilhante"/);
  assert.match(html, /data-rb-metrica="escudoAbsorvido">42<\/b>/);
  assert.equal((html.match(/aria-label="Brilhante"/g)||[]).length,1);
});
