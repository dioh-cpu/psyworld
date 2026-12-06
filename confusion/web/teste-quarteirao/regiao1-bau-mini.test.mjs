import test from 'node:test';
import assert from 'node:assert/strict';
import { itensDoBau } from './regiao1-bau-mini-ui.js';
import { campanhaMiniDe, coletarBauCapitulo } from './regiao1-campanha-mini-regras.js';
import { sanitizarIdleProgressao } from './regiao1-estado.js';

test('recibo nomeia os itens efetivamente pagos, incluindo prêmio regional e relíquia', () => {
  const itens = itensDoBau({
    diamantes: 20, essencia: { par: 'ignea', tamanho: 'maior', qtd: 1 },
    essencias: { par: 'mares', menor: 4, media: 1, maior: 0 }, pocao_xp_g: 1,
    reliquia: { parte: 'anel', conjunto: 'furia', raridade: 'rara' },
  });
  assert.deepEqual(itens.map(({nome,qtd}) => [nome,qtd]), [['Diamantes',20],['Essência maior',1],['Essência menor',4],['Essência média',1],['Poção de XP grande',1],['Anel',1]]);
  assert.equal(itens[4].detalhe, 'Até 2.600 XP (máx. 4 níveis por dose) para Onírico');
  assert.equal(itens[5].detalhe, 'Rara · Fúria');
  assert.deepEqual(itensDoBau({ reliquia: null }), []);
});

test('recibo de relíquia nomeia as raridades Incomum e Mítica', () => {
  for (const [raridade, rotulo] of [['incomum','Incomum'], ['mitica','Mítica']]) {
    assert.equal(itensDoBau({ reliquia:{ parte:'anel', conjunto:'furia', raridade } })[0].detalhe, `${rotulo} · Fúria`);
  }
});

test('recibo sobrevive ao save sem inventar recibos para resgates anteriores', () => {
  const cm = { bausFasePagos: {'1-1':true}, bausCapituloPagos:{'1:10':true}, recibosBau: {'cap:1:10': itensDoBau({ diamantes:50 }), 'cap:1:forgot': [{ tipo:'reliquia',nome:'Anel',qtd:1 }] }};
  const salvo = sanitizarIdleProgressao({ campanhaMini:cm }).campanhaMini;
  assert.deepEqual(salvo.recibosBau, {'cap:1:10': itensDoBau({ diamantes:50 })});
  assert.equal(salvo.bausFasePagos['1-1'],true);
});

test('baú de relíquia com mochila cheia não é consumido e aceita nova tentativa', () => {
  const save = { idle: { reliquias: { bolsa: Array(200).fill({id:'preexistente'}), capacidade: 200 } } };
  const cm = campanhaMiniDe(save);
  for(let i=1;i<=10;i++) cm.fases['1-'+i]={ estrelas:3, vencida:true };
  const cheio = coletarBauCapitulo(save,1,30);
  assert.equal(cheio.ok,false);
  assert.match(cheio.motivo,/lotada|cheia/);
  assert.equal(cm.bausCapituloPagos['1:30'],undefined);
  save.idle.reliquias.bolsa.pop();
  const resgate = coletarBauCapitulo(save,1,30);
  assert.ok(resgate.premios.reliquia);
  assert.equal(coletarBauCapitulo(save,1,30).jaColetado,true);
  assert.equal(save.idle.reliquias.bolsa.length,200);
});
