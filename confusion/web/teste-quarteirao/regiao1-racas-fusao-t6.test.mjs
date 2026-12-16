import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { racaDaEspecie, fusaoPorRacaNaLab } from './regiao1-racas.js';
import { fundir, planoFusao, temIngredientesFusao } from './regiao1-fusao-regras.js';
import { preverSubirEstrela, subirEstrela } from './regiao1-criacao-regras.js';
import { evoluirEstrela } from './regiao1-progressao.js';
import { renderFusao, tratarCliqueTorreEstrelas } from './regiao1-torre-estrelas-ui.js';

const copia = (especie, tier, uid, estrelas = 1) => ({ especie, tier, uid, estrelas, nivel: 1 });
const saveCom = (...equipe) => ({
  idle: { equipe, formacao: [null, null, null, null], fragmentosMiticos: { 5: 300, 6: 300 } },
  recompensas: { gold: 5000000 },
});
const emRacas = { porRaca: true };
const urlLab = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html';

test('raças explícitas não alteram atributos elementais nem se inferem deles', () => {
  for (const n of ['Sementil','Brotavel','Florivel','Brasinha','Ignavor','Ignaraz','Gotalume','Vaelith','Vaelirion']) {
    assert.equal(racaDaEspecie(n), 'fauna');
  }
  assert.equal(racaDaEspecie('Nebulimperatriz'), 'fada');
  assert.equal(racaDaEspecie('Dracotiran'), 'dinossauro');
  assert.equal(racaDaEspecie('Escamadon'), 'dinossauro');
  assert.equal(ESPECIES.Vaelirion.elementoSecundario, 'dragao');
  assert.equal(ELEMENTO_DA_ESPECIE.Vaelirion, 'agua');
  assert.equal(racaDaEspecie('Abyssar'), null);
  assert.equal(racaDaEspecie('toString'), null);
});

test('raça é o padrão da Lab, com ou sem parâmetros, e não muda a produção', () => {
  for (const busca of ['', '?mapa=C0', '?testeLocal=1', '?testeLocal=1&fusaoRacas=1']) {
    assert.equal(fusaoPorRacaNaLab(new URL(urlLab + busca)), true);
  }
  for (const url of ['https://dioh-cpu.github.io/psyworld/jogar',
    'https://dioh-cpu.github.io.example.invalid/psyworld/confusion/web/teste-quarteirao/regiao1.html?testeLocal=1&fusaoRacas=1',
    'https://cwdp-lake.vercel.app/jogar?testeLocal=1&fusaoRacas=1']) {
    assert.equal(fusaoPorRacaNaLab(new URL(url)), false);
  }
});

test('fusões por raça atravessam elementos, mas não misturam raças', () => {
  const eq = [copia('Sementil', 1, 'a'), copia('Brasinha', 1, 'b'), copia('Gotalume', 1, 'c'), copia('Sementil', 1, 'd')];
  const s = saveCom(copia('Ignavor', 1, 'ativo'), ...eq);
  s.idle.formacao[0] = 'ativo';
  assert.equal(planoFusao(eq), null);
  assert.equal(temIngredientesFusao(s, emRacas), true);
  assert.equal(planoFusao(eq, emRacas).raca, 'fauna');
  assert.equal(planoFusao([...eq.slice(0,3), copia('Tiranox',5,'e')], emRacas), null);
  const antes = structuredClone(s);
  assert.equal(fundir(s, ['a','b','c','d'], () => 0.5, 1).ok, false);
  assert.deepEqual(s, antes);
  const r = fundir(s, ['a','b','c','d'], () => 0.5, 1, emRacas);
  assert.equal(r.ok, true);
  assert.equal(r.raca, 'fauna');
  assert.ok(r.candidatos.every((especie) => racaDaEspecie(especie) === 'fauna'));
  assert.equal(r.onirico.tier, 1);
  assert.equal(s.recompensas.gold, antes.recompensas.gold - r.custo);
  assert.deepEqual(s.idle.equipe.map((m)=>m.uid), ['ativo', r.onirico.uid]);
});

test('Lab normal confirma a fusão entre elementos e bloqueia ingredientes de outra raça', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'location');
  t.after(() => original ? Object.defineProperty(globalThis, 'location', original) : delete globalThis.location);
  globalThis.location = new URL(urlLab+'?mapa=C0');
  const s = saveCom(...[
    ['Ignavor','ativo'], ['Sementil','a'], ['Brasinha','b'], ['Gotalume','c'], ['Sementil','d'], ['Tiranox','e'], ['Abyssar','f'], ['Brasinha','g'], ['Gotalume','t6'],
  ].map(([n,u])=>copia(n,u==='g'?2:u==='t6'?6:1,u)));
  s.idle.formacao[0]='ativo';
  const st={};
  const ctx = { save:s, st, render() {}, salvar() {}, mostrarToast() {} };
  for(const uid of ['a','b','c','d']) tratarCliqueTorreEstrelas({fusItem:uid}, ctx);
  assert.deepEqual(st.fusIds, ['a','b','c','d']);
  const html=renderFusao(s, st);
  assert.match(html, /data-fus-filtro="raca"/);
  assert.match(html, /Resultados possíveis · Fauna/);
  assert.match(html, /Raça ainda não catalogada/);
  assert.match(html, /Raça diferente dos espaços preenchidos/);
  assert.match(html, /Tier diferente dos espaços preenchidos/);
  assert.match(html, /T6 não entra na fusão/);
  assert.doesNotMatch(html, /<p>T5 \(/);
  assert.doesNotMatch(html, /data-fus-filtro="elemento"/);
  const antes = structuredClone(s);
  tratarCliqueTorreEstrelas({fusItem:'e'}, ctx);
  tratarCliqueTorreEstrelas({fusItem:'f'}, ctx);
  tratarCliqueTorreEstrelas({fusItem:'g'}, ctx);
  tratarCliqueTorreEstrelas({fusItem:'t6'}, ctx);
  assert.deepEqual(st.fusIds, ['a','b','c','d']);
  tratarCliqueTorreEstrelas({fusFundir:'1'}, ctx);
  assert.deepEqual(s, antes);
  tratarCliqueTorreEstrelas({fusConfirmar:'1'}, ctx);
  assert.ok(st.fusUltimo);
  assert.equal(racaDaEspecie(st.fusUltimo.especie), 'fauna');
  assert.equal(s.recompensas.gold, antes.recompensas.gold - 5000);
  assert.deepEqual(s.idle.equipe.map(m => m.uid), ['ativo','e','f','g','t6',st.fusUltimo.uid]);
});

test('quatro T5 por raça não entram na fusão (alto-r16)', () => {
  const grupo = quatroDaFauna(5);
  const s = saveGrupo(grupo);
  assert.equal(temIngredientesFusao(s, emRacas), false);
  const antes = structuredClone(s);
  const r = fundir(s, grupo.map((m) => m.uid), () => assert.fail('T5 bloqueado não deve sortear'), 1, emRacas);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /T5/);
  assert.deepEqual(s, antes);
});

test('T6 exige uma cópia T6 desde 1★ e não gasta fragmentos nem ouro', () => {
  const s = saveCom(copia('Nebulimperatriz',6,'principal'), copia('Nebulimperatriz',5,'tier5'), copia('T6 diferente',6,'outra'));
  const antes = structuredClone(s);
  assert.equal(evoluirEstrela(s,0).ok, false);
  assert.equal(subirEstrela(s,0).ok, false);
  assert.deepEqual(s,antes);
  s.idle.equipe.push(copia('Nebulimperatriz',6,'copia'));
  assert.equal(preverSubirEstrela(s.idle.equipe, 0,[1]).ok,false);
  assert.equal(preverSubirEstrela(s.idle.equipe, 0,[2]).ok,false);
  assert.equal(subirEstrela(s,0).para,2);
  assert.deepEqual(s.idle.equipe.map((m)=>m.uid), ['principal','tier5','outra']);
  assert.deepEqual(s.idle.fragmentosMiticos,antes.idle.fragmentosMiticos);
  assert.deepEqual(s.recompensas,antes.recompensas);
});

test('T6 não consome cópia equipada, em formação ou com UID da unidade principal', () => {
  const s = saveCom(copia('Nebulimperatriz',6,'principal'), copia('Nebulimperatriz',6,'principal'),
    copia('Nebulimperatriz',6,'equipe'), copia('Nebulimperatriz',6,'reliquia'));
  s.idle.formacao[0]='equipe';
  s.idle.reliquias={equipadas:{reliquia:{anel:'peca'}}};
  const antes = structuredClone(s);
  assert.equal(subirEstrela(s,0).ok,false);
  assert.equal(subirEstrela(s,0,[2]).ok,false);
  assert.equal(subirEstrela(s,0,[3]).ok,false);
  assert.deepEqual(s,antes);
});

test('T6 usa a última cópia em 4★ → 5★ e a partir de 5★ consome somente fragmento T6', () => {
  const s = saveCom(copia('Nebulimperatriz',6,'principal',4), copia('Nebulimperatriz',6,'ultima'));
  s.recompensas.gold = 0;
  s.idle.fragmentosMiticos = { 5: 99, 6: 0 };
  assert.equal(evoluirEstrela(s,0).ok, false);
  assert.equal(subirEstrela(s,0).para, 5);
  assert.deepEqual(s.idle.equipe.map(m => m.uid), ['principal']);
  s.idle.equipe.push(copia('Nebulimperatriz',6,'extra'));
  assert.equal(subirEstrela(s,0).ok, false);
  assert.equal(evoluirEstrela(s,0).ok, false);
  assert.equal(s.idle.fragmentosMiticos[5], 99);
  s.idle.fragmentosMiticos[6] = 1;
  assert.match(subirEstrela(s,0,[1]).motivo, /somente Fragmentos Míticos T6/);
  const up = subirEstrela(s,0);
  assert.equal(up.para, 6);
  assert.equal(up.fragmentosT6, 1);
  assert.deepEqual(up.consumidas, []);
  assert.deepEqual(s.idle.equipe.map(m => m.uid), ['principal','extra']);
  assert.equal(s.idle.fragmentosMiticos[6], 0);
  assert.equal(s.recompensas.gold, 0);
  const legado = saveCom(copia('Gotalume',4,'legado',1));
  assert.equal(subirEstrela(legado,0).ok, false); // 1★→2★ também custa 1 cópia
  legado.idle.equipe.push(copia('Gotalume',4,'copia-legado',1));
  assert.equal(subirEstrela(legado,0).para, 2);
});

test('T6 legado a 12★ usa a tabela até 30★ sem débito retroativo e sem exigir a Torre desbloqueada', () => {
  const s = saveCom(copia('Nebulimperatriz',6,'principal',12));
  s.recompensas.gold = 0;
  // A fila de níveis já atingida continua intacta; o primeiro pagamento é 12→13.
  const custoTotal = 6 * 3 + 6 * 5 + 6 * 8;
  s.idle.fragmentosMiticos[6] = custoTotal;
  assert.equal(subirEstrela(s,0).para, 13);
  assert.equal(s.idle.fragmentosMiticos[6], custoTotal - 3);
  for (let destino = 14; destino <= 30; destino++) assert.equal(evoluirEstrela(s,0).para, destino);
  assert.equal(s.idle.fragmentosMiticos[6], 0);
  assert.equal(s.recompensas.gold, 0);
  assert.equal(subirEstrela(s,0).ok, false);
  assert.equal(evoluirEstrela(s,0).ok, false);
});

const quatroDaFauna = (tier) => ['Sementil','Brasinha','Gotalume','Sementil'].map((n,i) => copia(n,tier,`m${i}`));
const saveGrupo = (grupo) => {
  const s = saveCom(copia('Ignavor',1,'ativo'), ...grupo);
  s.idle.formacao[0] = 'ativo';
  return s;
};

test('raça e tier formam o grupo; misturas e T6 não gastam ouro nem rolam sorte', () => {
  for (const grupo of [
    quatroDaFauna(4).map((m,i)=>i === 3 ? { ...m, tier: 3 } : m),
    quatroDaFauna(6),
  ]) {
    const s = saveGrupo(grupo);
    const antes = structuredClone(s);
    assert.equal(temIngredientesFusao(s, emRacas), false);
    const r = fundir(s, grupo.map(m=>m.uid), () => assert.fail('não deveria sortear'), 1, emRacas);
    assert.equal(r.ok, false);
    assert.match(r.motivo, /mesmo tier|T6/);
    assert.deepEqual(s, antes);
  }
});

test('apenas quatro T4 têm a rolagem T5 da mesma raça; Shiny continua independente', () => {
  for (const [tier, sorteios, tierEsperado, shiny] of [
    [1, [0, 0], 1, true],
    [2, [0, 0], 2, true],
    [3, [0, 0], 3, true],
    [4, [0.019999, 0, 0], 5, true],
    [4, [0.02, 0, 0.01], 4, false],
  ]) {
    const grupo = quatroDaFauna(tier);
    const s = saveGrupo(grupo);
    assert.equal(temIngredientesFusao(s, emRacas), true);
    const r = fundir(s, grupo.map(m=>m.uid), () => sorteios.shift() ?? 0.9, 1, emRacas);
    assert.equal(r.ok, true);
    assert.equal(r.onirico.tier, tierEsperado);
    assert.equal(r.shiny, shiny);
    assert.equal(racaDaEspecie(r.onirico.especie), 'fauna');
  }
});

test('Mostrar mais na Fusão foca o primeiro cartão acrescentado inclusive na última página', () => {
  const anterior = globalThis.document;
  const st = {};
  const focos = [];
  let tinhaFoco = true, renderizou = false;
  globalThis.document = {
    activeElement: { matches: (seletor) => tinhaFoco && seletor === '.fus-painel [data-fus-mais]' },
    querySelectorAll: () => {
      assert.ok(renderizou, 'consulta o inventário depois de redesenhá-lo');
      return Array.from({length: Math.min(st.fusLimite, 103)}, (_, i) => ({ focus: () => focos.push(i) }));
    },
  };
  try {
    const mostrarMais = () => {
      renderizou = false;
      assert.ok(tratarCliqueTorreEstrelas({ fusMais: '1' }, { save: {}, st, render: () => { renderizou = true; } }));
    };
    mostrarMais();
    assert.equal(st.fusLimite, 96);
    mostrarMais();
    assert.equal(st.fusLimite, 144);
    tinhaFoco = false;
    mostrarMais();
    assert.deepEqual(focos, [48, 96], 'não rouba foco sem acionamento pelo controle');
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});
