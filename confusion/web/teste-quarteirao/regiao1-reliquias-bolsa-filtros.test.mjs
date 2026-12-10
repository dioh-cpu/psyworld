import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { prepararContaNova, prepararInicialLocal } from './regiao1-conta.js';
import { concederReliquiaCampanha, concluirFaseCampanhaMini, iniciarFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';
import { usarPocao } from './regiao1-halloween-regras.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { limparFiltrosBolsaReliquias, renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

const agoraMs = 1760000000000;
const start = () => prepararContaNova(criarEstadoInicial(), {inicial:'Gotalume',agora:agoraMs});
const vencer11 = (save) => {
  const batalhaId = 'qa-gotalume-1-1';
  const op = {agoraMs,batalhaId};
  assert.ok(iniciarFaseCampanhaMini(save,'1-1',op).ok);
  const rolagens = [.99,.499,.90,.99,.99,.99];
  return concluirFaseCampanhaMini(save,'1-1',{venceu:true,classes:{suporte:1},elementos:{agua:1},todosVivos:true,supremasUsadas:1},
    {...op,rng:()=>rolagens.shift()??.99});
};

test('Gotalume novo: recompensa real de 1-1 cai na Bolsa antes de sair, mantém ID e atributos ao recarregar', () => {
  const save = start(), uid = save.idle.equipe[0].uid;
  const r = vencer11(save);
  const [drop] = r.premios.reliquias;
  assert.deepEqual([drop.parte,drop.elemento,drop.conjunto,drop.raridade],['talisma','terra','muralha','comum']);
  assert.equal(drop.principal.attr,'vida_pct');
  assert.deepEqual(save.idle.reliquias.bolsa,[drop]);
  const reload = desserializarEstado(serializarEstado(save));
  assert.equal(drop.ouroReforcoPago, 0);
  assert.deepEqual(reload.idle.reliquias.bolsa, [drop]);
  const html = renderizarPainelReliquias(reload,0,{uid});
  assert.match(html,/Atributos ao equipar/);
  assert.match(html,/Prévia do conjunto: Muralha/);
  assert.match(html,/Nenhum bônus de conjunto ativo/);
  assert.doesNotMatch(html,/data-rel-bonus-conjunto-ativo=/);
  assert.deepEqual(perfilCombateEquipamento(reload,uid).conjuntosAtivos,[]);
  assert.equal(perfilCombateEquipamento(reload,uid).vidaPct,0);
});

test('um Anel Água de outra fonte fica preservado; filtro mostra as peças ocultas e limpar reencontra o anel', () => {
  const save = start(), uid = save.idle.equipe[0].uid;
  const anel = concederReliquiaCampanha(save,{parte:'anel',elemento:'agua',conjunto:'impeto',raridade:'incomum',fonte:'qa:outra-fonte',rng:()=>.5}).reliquia;
  const [talisma] = vencer11(save).premios.reliquias;
  assert.notEqual(anel.id,talisma.id);
  const reload = desserializarEstado(serializarEstado(save));
  const estado = {uid,contextoEquipe:false,raridade:'comum'};
  const get = () => renderizarPainelReliquias(reload,0,estado);
  const oculto = get();
  assert.match(oculto,/Mostrando 1 de 2 peças · 1 fora dos filtros/);
  assert.ok(oculto.includes(`data-rel-item="${talisma.id}"`));
  assert.ok(!oculto.includes(`data-rel-item="${anel.id}"`));
  const bolsaAntes = structuredClone(reload.idle.reliquias.bolsa);
  assert.ok(tratarCliqueReliquias({relLimparFiltros:'1'},{save:reload,st:estado,render:()=>{},salvar:()=>assert.fail('Filtro não salva alterações no jogador')}));
  assert.ok(get().includes(`data-rel-item="${anel.id}"`));
  assert.match(get(),/Mostrando 2 de 2 peças/);
  assert.deepEqual(reload.idle.reliquias.bolsa,bolsaAntes);
  estado.raridade='comum';
  limparFiltrosBolsaReliquias(estado,{abrirGeral:true});
  assert.ok(get().includes(`data-rel-item="${anel.id}"`));
});

test('mesmo save de visitante conserva as peças após 10 poções, derrota e vitória sem drop no 1-2', () => {
  let save = prepararInicialLocal(criarEstadoInicial(), 'Gotalume', agoraMs);
  const agua = concederReliquiaCampanha(save,{parte:'anel',elemento:'agua',conjunto:'impeto',raridade:'incomum',fonte:'qa:outra-fonte',rng:()=>.5}).reliquia;
  const [terra] = vencer11(save).premios.reliquias;
  const ids = save => save.idle.reliquias.bolsa.map(x=>x.id);
  const chaves = [agua.id,terra.id];
  assert.equal(save.conta.uid ?? null,null);
  assert.deepEqual(ids(save),chaves);
  const esc = {uid:'qa-escarabito',especie:'Escarabito',nivel:1,formaFase:1,tier:1,estrelas:1};
  save.idle.equipe.push(esc);
  save.idle.formacao[1] = esc.uid;
  const perde = {agoraMs,batalhaId:'derrota-1-2'};
  assert.ok(iniciarFaseCampanhaMini(save,'1-2',perde).ok);
  assert.equal(concluirFaseCampanhaMini(save,'1-2',{venceu:false},perde).venceu,false);
  const pocao = usarPocao(save,esc.uid,'pocao_xp_p',10);
  assert.ok(pocao.ok);
  assert.equal(pocao.qtdUsada,10);
  save = desserializarEstado(serializarEstado(save));
  assert.equal(save.conta.uid ?? null,null);
  assert.ok(save.idle.equipe.find(x=>x.uid===esc.uid).nivel>1);
  assert.deepEqual(ids(save),chaves);
  const retry = {agoraMs,batalhaId:'vitoria-1-2',rng:()=>.99};
  assert.ok(iniciarFaseCampanhaMini(save,'1-2',retry).ok);
  const r = concluirFaseCampanhaMini(save,'1-2',{venceu:true,classes:{assassino:1},elementos:{inseto:1},todosVivos:true,
    estatisticas:[{id:esc.uid,nome:esc.especie,dano:100}]},retry);
  assert.ok(r.venceu);
  assert.deepEqual(r.premios.reliquias,[]);
  const fim = desserializarEstado(serializarEstado(save));
  assert.deepEqual(ids(fim),chaves);
  assert.match(renderizarPainelReliquias(fim,0,{uid:fim.idle.equipe[0].uid}),/Mostrando 2 de 2 peças/);
  assert.deepEqual(fim.idle.reliquias.equipadas,{});
});

// Extra Equipe (PR 2): o botão "Tirar" do slot usa o dispatch existente (relDeseq).
test('Desequipar pelo slot da Equipe (relDeseq) tira só aquela peça e mantém a Bolsa', async () => {
  const { concederReliquia, equiparReliquia } = await import('./regiao1-reliquias-regras.js');
  const save = start(), uid = save.idle.equipe[0].uid;
  const coroa = concederReliquia(save, { parte: 'coroa', conjunto: 'furia', elemento: 'agua', raridade: 'comum', principalAttr: 'vida_pct', rng: () => 0.5 }).reliquia;
  assert.ok(equiparReliquia(save, uid, coroa.id).ok);
  assert.equal(save.idle.reliquias.equipadas[uid].coroa, coroa.id);
  const toasts = [];
  const ok = tratarCliqueReliquias({ relDeseq: `${uid}:coroa` }, {
    save, st: { uid }, render: () => {}, salvar: () => {},
    mostrarToast: (msg) => toasts.push(msg),
  });
  assert.equal(ok, true);
  assert.equal(save.idle.reliquias.equipadas[uid].coroa, undefined);
  assert.ok(save.idle.reliquias.bolsa.some((it) => it.id === coroa.id));
  assert.deepEqual(toasts, ['Relíquia desequipada.']);
});

// Extra Equipe (PR 2): slots da Equipe renderizam Trocar/Desequipar fora do botão do slot.
test('slots da Equipe têm wrapper com Trocar e Tirar quando equipado; Trocar abre a Bolsa no slot', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'regiao1-expansao.js'), 'utf8');
  assert.match(src, /class="eq-gear-wrap"/);
  assert.match(src, /data-eq-trocar-reliquia="\$\{esc\(emFoco\.uid\)\}:\$\{esc\(p\.id\)\}"/);
  assert.match(src, /data-rel-deseq="\$\{esc\(emFoco\.uid\)\}:\$\{esc\(p\.id\)\}"/);
  assert.match(src, /if \(d\.eqTrocarReliquia\) \{/);
  assert.match(src, /reliquiasUi\.voltaParte = parte;/);
  assert.match(src, /\.eq-gear-mini-acoes/);
});

// Ícone do slot da Equipe (ordem do João, 07/12 17:47): vazio = sem ícone;
// equipado = ícone DESSA relíquia; trocar atualiza; desequipar volta a vazio.
test('slot da Equipe: vazio sem ícone, equipar mostra o ícone certo, trocar atualiza, tirar volta a vazio', async () => {
  const { caminhoIconeReliquia, htmlIconeSlotReliquia, iconeReliquiaSlot } = await import('./regiao1-reliquias-ui.js');
  const { concederReliquia, desequiparReliquia, equiparReliquia } = await import('./regiao1-reliquias-regras.js');
  const save = start(), uid = save.idle.equipe[0].uid;
  const equipada = () => {
    const id = save.idle.reliquias?.equipadas?.[uid]?.coroa;
    return save.idle.reliquias?.bolsa?.find((it) => it.id === id) || null;
  };
  // (1) Vazio: literalmente sem ícone.
  assert.equal(equipada(), null);
  assert.equal(htmlIconeSlotReliquia('coroa', null), '');
  assert.equal(htmlIconeSlotReliquia('coroa', undefined), '');
  // (2) Equipar mostra o ícone DESSA relíquia (parte + raridade).
  const comum = concederReliquia(save, { parte: 'coroa', conjunto: 'furia', elemento: 'agua', raridade: 'comum', principalAttr: 'vida_pct', rng: () => 0.5 }).reliquia;
  assert.ok(equiparReliquia(save, uid, comum.id).ok);
  assert.match(htmlIconeSlotReliquia('coroa', equipada()), /raridades\/coroa-comum\.png/);
  assert.equal(caminhoIconeReliquia('coroa', 'comum'), '../../../assets/confusion/interface/feedback-rodada/icones-loot/raridades/coroa-comum.png');
  // (3) Trocar a relíquia atualiza o ícone (mesmo slot, outra raridade).
  const mitica = concederReliquia(save, { parte: 'coroa', conjunto: 'furia', elemento: 'agua', raridade: 'mitica', principalAttr: 'vida_pct', rng: () => 0.5 }).reliquia;
  assert.ok(equiparReliquia(save, uid, mitica.id).ok);
  assert.match(htmlIconeSlotReliquia('coroa', equipada()), /raridades\/coroa-mitica\.png/);
  assert.doesNotMatch(htmlIconeSlotReliquia('coroa', equipada()), /coroa-comum/);
  // (4) Desequipar volta a vazio (sem ícone).
  assert.ok(desequiparReliquia(save, uid, 'coroa').ok);
  assert.equal(equipada(), null);
  assert.equal(htmlIconeSlotReliquia('coroa', equipada()), '');
  // Bordas: parte inválida não rende ícone; raridade inválida cai no base.
  assert.equal(caminhoIconeReliquia('elmo', 'epica'), null);
  assert.equal(iconeReliquiaSlot('elmo', 'epica'), '');
  assert.match(caminhoIconeReliquia('anel', 'desconhecida'), /anel-base\.png$/);
  assert.match(iconeReliquiaSlot('talisma', 'lendaria'), /raridades\/talisma-lendaria\.png/);
});

test('slot da Equipe usa htmlIconeSlotReliquia; o ícone fixo -base.png saiu do render', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'regiao1-expansao.js'), 'utf8');
  const linha = src.split('\n').find((l) => l.includes('eq-gear-wrap') && l.includes('data-eq-reliquias-uid'));
  assert.ok(linha, 'render dos slots');
  assert.match(linha, /\$\{htmlIconeSlotReliquia\(p\.id, equipada\)\}/);
  assert.doesNotMatch(linha, /icones-loot\/\$\{p\.id\}-base\.png/);
  assert.match(src, /htmlIconeSlotReliquia.*from '\.\/regiao1-reliquias-ui\.js'/);
});

test('seletores da Bolsa deixam o navegador rolar ao restaurar o foco', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const filtros = js.slice(js.indexOf("if (painel === 'reliquias' && e.target.matches?.('select[data-rel-filtro]'))"),
    js.indexOf("const filtro = e.target.closest?.('select[data-eq-filtro]')"));
  assert.match(filtros, /tratarCliqueReliquias\([\s\S]*select\[data-rel-filtro="\$\{campo\}"\]`\)\?\.focus\(\)/);
  assert.match(filtros, /select\[data-rel-alvo\]'\)\?\.focus\(\)/);
  assert.match(js, /if \(d\.relLimparFiltros && painel === 'reliquias'\) \{[^}]+\?\.focus\(\)/);
});

test('Bolsa contextual da Equipe usa o mesmo retorno em Voltar, X e Escape', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const helper = js.slice(js.indexOf('function voltarDaBolsaEquipe()'), js.indexOf('function tocarEquipe('));
  assert.match(helper, /painel !== 'reliquias' \|\| !reliquiasUi\.contextoEquipe\) return false/);
  assert.match(helper, /painel = 'equipe'; aba = 0; fichaUid = fichaOrigem/);
  assert.match(helper, /\(entrada \|\| modal\.querySelector\('#exp-fechar'\)\)\?\.focus\(\)/);
  assert.match(js, /d\.relVoltarEquipe && voltarDaBolsaEquipe\(\)\) return/);
  assert.match(js, /if \(t\.id === 'exp-fechar'\) \{\s*if \(voltarDaBolsaEquipe\(\)\) return/);
  assert.match(js, /const voltaReliquiasEquipe = painel === 'reliquias' && reliquiasUi\.contextoEquipe\s*&&\s*!tela\.aberta\(\) && !document\.querySelector\('dialog\[open\], #res-batalha-overlay'\)/);
  assert.match(js, /if \(!\(voltaReliquiasRefugio \|\| voltaReliquiasEquipe/);
});
