import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { consultarEvolucaoForma } from './regiao1-regras-sonho.js';
import { concluirAndarTorreElemental, iniciarAndarTorreElemental } from './regiao1-torres-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';

test('fonte de Essências da Bolsa anuncia garantia somente na primeira vitória da Elemental', () => {
  const save = {
    idle: { campanhaMini: { capitulosConcluidos:{4:true} }, equipe:[] },
    recompensas: { gold:0,xp:0,diamantes:0 },
  };
  const cfg = { agoraMs:Date.UTC(2027,0,12),rng:()=>.99 };
  const resultado = {venceu:true};
  const ini = iniciarAndarTorreElemental(save,'chama',1,{...cfg,batalhaId:'primeira'});
  assert.ok(ini.ok);
  const primeira = concluirAndarTorreElemental(save,'chama',1,resultado,{...cfg,batalhaId:ini.batalhaId});
  assert.deepEqual(primeira.premios.essencia,{par:'ignea',tamanho:'menor',qtd:3});
  save.idle.torres.tickets = {chama:1};
  const iniRep = iniciarAndarTorreElemental(save,'chama',1,{...cfg,batalhaId:'repeticao'});
  assert.ok(iniRep.ok);
  const repeticao = concluirAndarTorreElemental(save,'chama',1,resultado,{...cfg,batalhaId:iniRep.batalhaId});
  assert.equal(repeticao.premios.essencia,null);
  const html = renderizarPainelReliquias(save,1,{});
  assert.match(html,/100% garantida na primeira vitória de cada andar: Menor ×3/);
  assert.match(html,/Sem Essência nas repetições/);
});

test('guia do Fragmento na Mochila inclui os requisitos reais de nível e essências', async () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js',import.meta.url),'utf8');
  assert.match(tela,/const descCompleta = guiaFragmentoMochila\(el\)/);
  const { guiaFragmentoMochila } = await import('./regiao1-mochila-fragmentos-guia.js');
  const save = prepararContaNova(criarEstadoInicial(),{inicial:'Sementil',agora:1000});
  const inicial = save.idle.equipe[0];
  const f2 = consultarEvolucaoForma(save,inicial);
  const f3 = consultarEvolucaoForma(save,{...inicial,especie:f2.para});
  const guia = guiaFragmentoMochila('planta');
  for (const [fase,consulta] of [[2,f2],[3,f3]]) {
    assert.ok(guia.includes(`${fase}ª forma: Nv. ${consulta.nivelMinimo}, ${consulta.custo} fragmentos`));
    for (const [tipo,rotulo] of [['menor','Menores'],['media','Médias'],['maior','Maiores']]) {
      const qtd = consulta.custoEssencias[tipo];
      if (qtd) assert.ok(guia.includes(`${qtd} ${rotulo}`));
    }
  }
  assert.match(guia,/Essência Verde/);
  assert.match(guia,/Onde conseguir.*Torre da Raiz/);
  assert.match(guiaFragmentoMochila('agua'),/Essência das Marés/);
});
