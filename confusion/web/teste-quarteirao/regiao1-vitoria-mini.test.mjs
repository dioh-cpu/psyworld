import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBatalha, criarUnidade, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import { renderInimigosBatalha, renderParticipantesMini } from './regiao1-vitoria-mini-ui.js';
import { marcaElementos } from './regiao1-icone-elemento.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';

const u = (id, especie, lado = 'a') => criarUnidade({ id, especie, lado, nivel: 10 });
const b = (time, inimigos) => criarBatalha(time, inimigos, { campanhaMini: true });
const agir = (batalha, ator, acao, rng = () => .9) => {
  batalha.fila = [ator.id];
  batalha.iniciado = '';
  executar(batalha, acao, rng);
};
const stat = (batalha, id) => resumoBatalha(batalha).estatisticas.find((s) => s.id === id);

test('HP retirado ignora escudo, excesso e invencibilidade', () => {
  const a = u('a0', 'Brasinha'), i = u('i0', 'Sementil', 'i'), j = u('i1', 'Sementil', 'i');
  const jogo = b([a], [i, j]);
  a.atk = 10000;
  i.hp = 9;
  i.efeitos.escudo = { turnos: 2, valor: 120 };
  j.efeitos.invencivel = { turnos: 2 };
  agir(jogo, a, { tipo: 'atacar', alvo: i.id });
  assert.equal(i.hp, 0);
  assert.equal(stat(jogo, a.id).danoHp, 9);
  assert.equal(stat(jogo, a.id).dano, 129);
  agir(jogo, a, { tipo: 'atacar', alvo: j.id });
  assert.equal(j.hp, j.hpMax);
  assert.equal(stat(jogo, a.id).danoHp, 9);
});

test('cura direta credita só HP faltante à fonte, não ao beneficiado, e cura cheia soma zero', () => {
  const a = u('a0', 'Vaelith'), folha = u('a1', 'Sementil'), i = u('i0', 'Brasinha', 'i');
  const jogo = b([a, folha], [i]);
  folha.hp -= 7;
  agir(jogo, a, { tipo: 'habilidade', idx: 1 });
  assert.equal(folha.hp, folha.hpMax);
  assert.equal(stat(jogo, a.id).hpRecuperado, 7);
  assert.equal(stat(jogo, folha.id).hpRecuperado, 0);
  a.cd[1] = 0;
  agir(jogo, a, { tipo: 'habilidade', idx: 1 });
  assert.equal(stat(jogo, a.id).hpRecuperado, 7);
});

test('regeneração atribui somente o ganho real ao Onírico que aplicou, sem atribuir fonte desconhecida', () => {
  const a = u('a0', 'Vaelith'), folha = u('a1', 'Sementil'), i = u('i0', 'Brasinha', 'i');
  const jogo = b([a, folha], [i]);
  folha.hp -= 5;
  folha.efeitos.regeneracao = { turnos: 1, valor: 200, fonte: a.id };
  agir(jogo, folha, { tipo: 'atacar', alvo: i.id });
  assert.equal(folha.hp, folha.hpMax);
  assert.equal(stat(jogo, a.id).hpRecuperado, 5);
  folha.hp -= 3;
  folha.efeitos.regeneracao = { turnos: 1, valor: 200 };
  agir(jogo, folha, { tipo: 'atacar', alvo: i.id });
  assert.equal(folha.hp, folha.hpMax);
  assert.equal(stat(jogo, a.id).hpRecuperado, 5);
  assert.equal(stat(jogo, folha.id).hpRecuperado, 0);
});

test('ressurreição e roubo de vida creditam o que realmente entrou no HP', () => {
  const a = u('a0', 'Mortálio'), folha = u('a1', 'Noctarn'), i = u('i0', 'Sementil', 'i');
  const jogo = b([a, folha], [i]);
  folha.hp = 0;
  agir(jogo, a, { tipo: 'habilidade', idx: 2 });
  assert.ok(folha.hp > 0);
  assert.equal(stat(jogo, a.id).hpRecuperado, folha.hp);
  // N262 — o gráfico genérico lê 'cura': reviver e roubo de vida registram as duas chaves.
  assert.equal(stat(jogo, a.id).cura, folha.hp);
  assert.equal(stat(jogo, folha.id).hpRecuperado, 0);
  folha.hp = folha.hpMax - 3;
  folha.equip = { rouboVida: 1 };
  i.hp = 10000;
  agir(jogo, folha, { tipo: 'atacar', alvo: i.id });
  assert.equal(folha.hp, folha.hpMax);
  assert.equal(stat(jogo, folha.id).hpRecuperado, 3);
  assert.equal(stat(jogo, folha.id).cura, 3);
});

test('contra-ataque aliado credita ao contra-atacante apenas o HP efetivo', () => {
  const a = u('a0', 'Sementil'), i = u('i0', 'Noctarn', 'i');
  const jogo = b([a], [i]);
  a.equip = { contraAtaque: 1 };
  i.hp = 2;
  agir(jogo, i, { tipo: 'atacar', alvo: a.id });
  assert.equal(i.hp, 0);
  assert.equal(stat(jogo, a.id).danoHp, 2);
  // N258 — o gráfico genérico lê 'dano': o contra-ataque precisa registrar
  // as duas chaves, como registrarDano faz nos demais golpes.
  assert.equal(stat(jogo, a.id).dano, 2);
});

test('resultado e cards compactos mostram a dupla tipagem sem inventar duplicatas nem mudar objetivos', () => {
  const time = [u('a0', 'Vaelirion'), u('a1', 'Brasinha'), u('a2', 'Lavândria')];
  time[0].brilhante = true;
  const resumo = resumoBatalha(b(time, [u('i0', 'Sementil', 'i')]));
  // N186 — a contagem de elemento inclui o secundário (a 3ª estrela conta
  // o elemento secundário): Vaelirion (água/dragão) e Lavândria
  // (inseto/fada) contam para os dois elementos, uma vez cada. Antes deste
  // fix o mapa trazia só os primários ({agua:1, fogo:1, inseto:1}).
  assert.deepEqual(resumo.elementos, { agua: 1, dragao: 1, fogo: 1, inseto: 1, fada: 1 });
  assert.deepEqual(resumo.estatisticas.map(s => [s.elemento, s.elementoSecundario]), [
    ['agua', 'dragao'], ['fogo', undefined], ['inseto', 'fada'],
  ]);
  const html = renderParticipantesMini({ estatisticas: resumo.estatisticas, venceu: true, esc: String });
  assert.match(html, /<b>Vaelirion<\/b><small class="rb-mini-classe">[^<]+<\/small>/);
  assert.match(html, /Água \/ Dragão<\/span><span class="rb-mini-brilhante"/);
  assert.match(html, /Inseto \/ Fada/);
  assert.match(html, /<span>Fogo<\/span><\/span>/);
  assert.equal((html.match(/aria-label="Brilhante"/g) || []).length, 1);
  assert.match(marcaElementos('agua', 'dragao'), /Água<\/span> \/ <span[^]*Dragão/);
  assert.equal((marcaElementos('agua', 'Água').match(/marca-elemento/g) || []).length, 1);
  assert.doesNotMatch(marcaElementos('fogo', 'n/a'), /Normal| \/ /);
});

test('resultado compacto das Torres também mostra os dois tipos sem alterar o valor de dano', (t) => {
  const anteriores = { document: globalThis.document, window: globalThis.window };
  t.after(() => {
    for (const [chave, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete globalThis[chave]; else globalThis[chave] = valor;
    }
  });
  globalThis.window = {};
  globalThis.document = {
    getElementById: () => null,
    createElement: () => ({ dataset: {}, addEventListener() {} }),
    head: { appendChild() {} }, body: { appendChild() {} },
  };
  const { innerHTML } = mostrarResultadoBatalha({ origem:'torre-estrelas', venceu:true,
    estatisticas:[{ nome:'Vaelirion', elemento:'agua', elementoSecundario:'dragao', dano:45 }],
  });
  assert.match(innerHTML, /Vaelirion<small[^>]+>Água \/ Dragão<\/small>/);
  assert.match(innerHTML, /⚔️ Mais dano: Vaelirion \(45\)/);
});

test('participantes da Mini: retrato shiny recebe o filtro brilhante sobre a arte normal', () => {
  const esc = (s) => String(s);
  const base = { arte: '../../../assets/x.png', danoHp: 10, hpRecuperado: 0, escudoAbsorvido: 0, elemento: 'agua' };
  const html = renderParticipantesMini({ estatisticas: [
    { ...base, id: 'a0', nome: 'Gotalume', brilhante: true },
    { ...base, id: 'a1', nome: 'Gotalume', brilhante: false },
  ], rapida: false, venceu: true, esc });
  const imgs = html.match(/<img[^>]*>/g) || [];
  assert.equal(imgs.length, 2);
  assert.match(imgs[0], /data-brilhante=/);
  assert.doesNotMatch(imgs[1], /data-brilhante=/);
});

test('placar dos inimigos: shiny carrega brilhante no resumo e recebe o filtro sobre a arte normal', () => {
  const a = u('a0', 'Brasinha'), i = u('i0', 'Nebulimperatriz', 'i'), j = u('i1', 'Nebulimperatriz', 'i');
  i.brilhante = true;
  const jogo = b([a], [i, j]);
  agir(jogo, i, { tipo: 'atacar', alvo: a.id });
  agir(jogo, j, { tipo: 'atacar', alvo: a.id });
  const stats = resumoBatalha(jogo).estatisticasInimigos;
  assert.equal(stats.find((s) => s.unidade === 'i0').brilhante, true);
  assert.equal(stats.find((s) => s.unidade === 'i1').brilhante, undefined);
  const html = renderInimigosBatalha({ estatisticas: stats, esc: (s) => String(s), arteDe: () => '../../../assets/x.png' });
  const imgs = html.match(/<img[^>]*>/g) || [];
  assert.equal(imgs.length, 2);
  assert.equal(imgs.filter((img) => /data-brilhante=/.test(img)).length, 1);
});

test('placar dos inimigos: inicial shiny mostra a arte shiny própria sem filtro; arte do encontro é preservada', () => {
  const a = u('a0', 'Brasinha'), i = u('i0', 'Gotalume', 'i'), j = u('i1', 'Nebulimperatriz', 'i'), k = u('i2', 'Nebulimperatriz', 'i');
  i.brilhante = true;
  j.brilhante = true;
  k.arte = 'assets/confusion/interface/encontro/nebulimperatriz-forma.webp';
  const jogo = b([a], [i, j, k]);
  for (const inimigo of [i, j, k]) agir(jogo, inimigo, { tipo: 'atacar', alvo: a.id });
  const stats = resumoBatalha(jogo).estatisticasInimigos;
  const gota = stats.find((s) => s.unidade === 'i0');
  assert.match(gota.arte, /gotalume-shiny\.webp$/);
  assert.equal(gota.artePropriaShiny, true);
  assert.equal(stats.find((s) => s.unidade === 'i2').arte, 'assets/confusion/interface/encontro/nebulimperatriz-forma.webp');
  const html = renderInimigosBatalha({ estatisticas: stats, esc: (s) => String(s),
    arteDe: (s) => s.arte ? `../../../${s.arte}` : '../../../assets/x.png' });
  const imgs = html.match(/<img[^>]*>/g) || [];
  const imgGota = imgs.find((img) => img.includes('gotalume-shiny.webp'));
  assert.ok(imgGota);
  assert.doesNotMatch(imgGota, /data-brilhante=/);
  // Nebulimperatriz brilhante (sem arte shiny própria) mantém o filtro.
  assert.equal(imgs.filter((img) => /data-brilhante=/.test(img)).length, 1);
});

test('participantes da Mini: inicial shiny com arte própria não recebe o filtro por cima', () => {
  const esc = (s) => String(s);
  const base = { arte: '../../../assets/confusion/interface/iniciais-novos/gotalume-shiny.webp', danoHp: 10, hpRecuperado: 0, escudoAbsorvido: 0, elemento: 'agua' };
  const html = renderParticipantesMini({ estatisticas: [
    { ...base, id: 'a0', nome: 'Gotalume', brilhante: true, artePropriaShiny: true },
    { ...base, id: 'a1', nome: 'Gotalume', brilhante: true },
  ], rapida: false, venceu: true, esc });
  const imgs = html.match(/<img[^>]*>/g) || [];
  assert.equal(imgs.length, 2);
  assert.match(imgs[0], /gotalume-shiny\.webp/);
  assert.doesNotMatch(imgs[0], /data-brilhante=/);
  assert.match(imgs[1], /data-brilhante=/);
  // O selo de Brilhante continua nos dois.
  assert.equal((html.match(/rb-mini-brilhante/g) || []).length, 2);
});
