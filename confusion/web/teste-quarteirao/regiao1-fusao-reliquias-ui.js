import { CONJUNTOS_RELIQUIAS, PARTES_RELIQUIA, valorPrincipalNoNivel, valorPrincipalReliquia } from './regiao1-reliquias-regras.js';
import { candidatasFusaoReliquias, fundirReliquias, RECEITAS_FUSAO_RELIQUIAS, saldoMoedasFusaoReliquias, ouroADevolverNaFusao } from './regiao1-fusao-reliquias.js';
import { NOME_ELEMENTO } from '../core.js';
import { LOTES_REFORCO, planoReforco, reforcarReliquiaLote } from './regiao1-reforco-lote.js';
import { exibirReforcoReliquia } from './regiao1-reforco-lote-ui.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';

const nomes = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', mitica: 'Mítica' };
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const descrever = it => [PARTES_RELIQUIA[it.parte]?.nome || it.parte, NOME_ELEMENTO[it.elemento] || it.elemento, CONJUNTOS_RELIQUIAS[it.conjunto]?.nome || it.conjunto].join(' · ');

const parte = it => PARTES_RELIQUIA[it.parte]?.nome || it.parte;
const arte = (it, rar = it?.raridade) => {
  if (!it || !Object.hasOwn(PARTES_RELIQUIA, it.parte) || !Object.hasOwn(nomes, rar)) return '<span class="rf-rune" aria-hidden="true">✧</span>';
  const raiz = '../../../assets/confusion/interface/feedback-rodada/icones-loot';
  return `<img src="${raiz}/raridades/${esc(it.parte)}-${esc(rar)}.png" alt="" onerror="if(this.dataset.base){this.replaceWith(document.createTextNode('✧'))}else{this.dataset.base='1';this.src='${raiz}/${esc(it.parte)}-base.png'}">`;
};
const blocoPrevia = (titulo, texto, it, rar) => `${arte(it, rar)}<div><span class="rf-eyebrow">Resultado da Forja</span><strong>${esc(titulo)}</strong><small>${esc(texto)}</small></div>`;

// A prévia usa o mesmo reforço e a mesma preparação da Mini, só numa cópia.
export function previaLoteReforcoNaMini(save, membro, id, plano, antes = previaEquipamentoMini(save, membro)) {
  const item = save.idle?.reliquias?.bolsa?.find(x => x.id === id);
  if (!antes || plano?.ouro == null || !item ||
      save.idle.reliquias.equipadas?.[membro.uid]?.[item.parte] !== id) return null;
  const copia = structuredClone(save);
  // Mesmo sem saldo, é útil saber o que o lote ofereceria; o custo real é intacto.
  copia.recompensas = { ...copia.recompensas, gold: plano.ouro };
  if (!reforcarReliquiaLote(copia, id, plano.qtd).ok) return null;
  const depois = previaEquipamentoMini(copia, membro);
  if (!depois) return null;
  return Object.fromEntries(['hp', 'atk', 'def'].map(k => [k, depois[k].total - antes[k].total]));
}

const impactoReforco = delta => {
  const rotulos = { hp: 'HP', atk: 'ATQ', def: 'DEF' };
  const valores = Object.entries(delta).filter(([, n]) => n !== 0)
    .map(([k, n]) => `${rotulos[k]} ${n > 0 ? '+' : ''}${n}`);
  if (!valores.length) return 'Não muda HP, ATQ nem DEF na Mini.';
  return valores.join(' · ') + (delta.hp === 0 ? ' · HP sem mudança' : '');
};

export function htmlLoteReforcoForja(n, plano, delta = null) {
  const motivoId = `rf-ref-motivo-${n}`, impactoId = `rf-ref-impacto-${n}`;
  const ids = [!plano.ok && motivoId, delta && impactoId].filter(Boolean).join(' ');
  const custo = plano.ouro == null ? '' : ` · ${plano.ouro.toLocaleString('pt-BR')} ouro`;
  return `<div class="rf-ref-lote"><button type="button" data-rf-ref-lote="${n}" ${ids ? `aria-describedby="${ids}"` : ''} ${plano.ok ? '' : 'disabled'}>+${n}${custo}</button>
    ${!plano.ok ? `<small id="${motivoId}">${esc(plano.motivo)}</small>` : ''}
    ${delta ? `<small id="${impactoId}" data-rf-ref-impacto="${n}">${esc(impactoReforco(delta))}</small>` : ''}</div>`;
}

export function destinoFocoReforco(botoes, { origem, id, uid, parte }) {
  if (origem?.isConnected) return origem;
  const candidatos = [...botoes];
  const daPeca = candidatos.filter(el => el.dataset.relMelhorar === id);
  const daFicha = candidatos.find(el => uid && el.dataset.eqReliquiasUid === uid && el.dataset.eqReliquiasParte === parte);
  if (origem?.dataset.eqReliquiasUid && daFicha) return daFicha;
  return daPeca.find(el => el.dataset.relMelhorarUid === origem?.dataset.relMelhorarUid) || daPeca[0] || daFicha;
}

function montarReforcoNaForja(dlg, { save, salvar, render, getSave, reforco }) {
  const { id, uid, fmtAttr, origem } = reforco;
  const encontrar = () => {
    if (getSave() !== save) return null;
    const rel = save.idle?.reliquias;
    const item = rel?.bolsa?.find(x => x.id === id);
    if (!item || (uid && rel.equipadas?.[uid]?.[item.parte] !== id)) return null;
    return item;
  };
  if (!encontrar()) return;
  dlg.dataset.rfModo = 'reforco';
  const css = dlg.querySelector('style');
  dlg.replaceChildren(css);
  dlg.insertAdjacentHTML('beforeend', `
    <header><div><span class="rf-eyebrow">Oficina de Relíquias · Reforço</span><h2 id="rel-fusao-titulo">Forja Escarlate</h2></div><button type="button" data-rf-sair autofocus>Fechar</button></header>
    <div class="rf-layout">
      <section class="rf-stage" aria-label="Relíquia na bancada"><div class="rf-preview" data-rf-ref-peca></div></section>
      <section class="rf-vault" aria-label="Opções de reforço"><div data-rf-ref-opcoes></div></section>
    </div>`);
  const peca = dlg.querySelector('[data-rf-ref-peca]');
  const opcoes = dlg.querySelector('[data-rf-ref-opcoes]');
  function atualizar() {
    const item = encontrar();
    if (!item) {
      opcoes.innerHTML = '<p role="status">Esta relíquia já não está disponível. Nenhum ouro foi gasto.</p>';
      return;
    }
    const nv = item.reforco || 0;
    const attr = item.principal?.attr;
    const nome = `${parte(item)} +${nv}`;
    const ultimo = planoReforco(save, id, 1);
    const proximo = ultimo.ouro == null ? 'Nível máximo atingido.' :
      `Próximo nível +${nv + 1}: ${fmtAttr(attr, valorPrincipalNoNivel(attr, item.raridade, nv + 1))}`;
    const titular = uid || Object.entries(save.idle.reliquias.equipadas || {})
      .find(([, slots]) => slots?.[item.parte] === id)?.[0];
    const membro = save.idle.equipe?.find(x => x.uid === titular);
    const efetivo = membro && previaEquipamentoMini(save, membro);
    peca.innerHTML = `${arte(item)}<div><span class="rf-eyebrow">Relíquia selecionada</span><strong>${esc(nome)}</strong><small>${esc(nomes[item.raridade] || item.raridade)} · ${esc(descrever(item))}</small></div>`;
    const lotes = LOTES_REFORCO.map(n => {
      const plano = planoReforco(save, id, n);
      const delta = previaLoteReforcoNaMini(save, membro, id, plano, efetivo);
      return htmlLoteReforcoForja(n, plano, delta);
    }).join('');
    const secundarios = (Array.isArray(item.secundarios) ? item.secundarios : [])
      .filter(s => s?.attr && s.valor != null);
    opcoes.innerHTML = `
      <h3>Melhorar ${esc(nome)}</h3>
      <p data-rf-ref-atual>Atributo atual: ${esc(fmtAttr(attr, valorPrincipalReliquia(item)))}</p>
      ${secundarios.length ? `<p data-rf-ref-secundarios><b>Atributos secundários:</b> ${secundarios.map(s => `${s.trancado === true ? '🔒 ' : ''}${esc(fmtAttr(s.attr, s.valor))}`).join(' · ')}</p>` : ''}
      <p data-rf-ref-previa>${esc(proximo)}</p>
      <p data-rf-ref-saldo>Saldo: ${(Number(save.recompensas?.gold) || 0).toLocaleString('pt-BR')} ouro</p>
      ${efetivo ? `<p data-rf-ref-onirico>Na Mini, ${esc(membro.especie)}: HP ${efetivo.hp.total} · ATQ ${efetivo.atk.total} · DEF ${efetivo.def.total}</p>` : '<p>Equipe esta peça para ver o impacto no Onírico.</p>'}
      <div class="rf-recipe rf-ref-lotes" role="group" aria-label="Lotes de reforço">${lotes}</div>`;
  }
  dlg.addEventListener('click', e => {
    const botao = e.target.closest('button');
    if (!botao) return;
    if (botao.hasAttribute('data-rf-sair')) { dlg.close(); return; }
    if (!botao.dataset.rfRefLote || document.querySelector('dialog[data-rel-ref-feedback][open]')) return;
    if (!encontrar()) { atualizar(); return; }
    const qtd = Number(botao.dataset.rfRefLote);
    const r = reforcarReliquiaLote(save, id, qtd);
    if (r.ok) { salvar(); render(); atualizar(); }
    exibirReforcoReliquia(r, fmtAttr, () => {
      const salvo = opcoes.querySelector(`button[data-rf-ref-lote="${qtd}"]:not(:disabled)`);
      (salvo || dlg.querySelector('[data-rf-sair]'))?.focus({ preventScroll:true });
    });
  });
  dlg.addEventListener('close', () => {
    dlg.remove();
    const alvo = destinoFocoReforco(document.querySelectorAll('#modal-exp [data-rel-melhorar], #modal-exp [data-eq-reliquias-uid]'), {
      origem, id, uid, parte: encontrar()?.parte,
    });
    (alvo || document.getElementById('exp-fechar'))?.focus({ preventScroll:true });
  }, { once: true });
  atualizar();
  document.body.append(dlg);
  dlg.showModal();
}

const PAINEIS_ORIGEM_FORJA = '#modal-exp, #modal-campanha-mini';
const ATALHOS_FOCO_FORJA = [
  '[data-rel-fundir]', '[data-cal-liberar-vagas]', '[data-tor-liberar-vagas]',
  '[data-tes-liberar-vagas]', '[data-cm-liberar-vagas]',
];
const ACOES_FOCO_FORJA = [
  '[data-cal-lutar]', '[data-tor-lutar-el]', '[data-tor-lutar-un]',
  '[data-tes-lutar]', '[data-cm-lutar]', '#exp-fechar', '[data-cm-voltar]',
];
const focoDisponivel = el => Boolean(el?.isConnected && !el.disabled
  && !el.closest('[inert], [hidden], [aria-hidden="true"]') && el.getClientRects().length);

export function destinoFocoFusao(origem, painel) {
  if (painel?.contains(origem) && focoDisponivel(origem)) return origem;
  if (!painel?.isConnected) return null;
  // Se a fusão abriu vagas suficientes, o atalho de Bolsa cheia desaparece.
  // Nesse caso volte à ação habilitada do mesmo painel, nunca a um botão oculto.
  const atalhoOriginal = ATALHOS_FOCO_FORJA.find(seletor => origem?.matches(seletor));
  const seletorPrioritario = atalhoOriginal ? [atalhoOriginal] : ATALHOS_FOCO_FORJA;
  for (const seletor of [...seletorPrioritario, ...ACOES_FOCO_FORJA]) {
    const novo = [...painel.querySelectorAll(seletor)].find(focoDisponivel);
    if (novo) return novo;
  }
  return null;
}

export function abrirFusaoReliquias({ save, salvar, render, getSave = () => save, reforco = null }) {
  if (document.querySelector('#rel-fusao-dialog')) return;
  const origem = document.activeElement;
  const painelOrigem = origem?.closest(PAINEIS_ORIGEM_FORJA)
    || [...document.querySelectorAll(PAINEIS_ORIGEM_FORJA)].filter(focoDisponivel).at(-1);
  const dlg = document.createElement('dialog');
  dlg.id = 'rel-fusao-dialog';
  dlg.setAttribute('aria-labelledby', 'rel-fusao-titulo');
  // Deixa o navegador fechar só o diálogo; o Escape não chega ao painel atrás.
  dlg.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') evento.stopPropagation();
  });
  dlg.innerHTML = `<style>
    #rel-fusao-dialog{width:min(1050px,calc(100vw - 24px));max-height:calc(100dvh - 20px);box-sizing:border-box;border:1px solid #985c41;border-radius:20px;background:#190f17;color:#fff1df;padding:0;font:14px/1.4 system-ui;overflow:auto;overscroll-behavior:contain;box-shadow:0 18px 68px #000b;color-scheme:dark}
    #rel-fusao-dialog [hidden]{display:none!important}
    #rel-fusao-dialog::backdrop{background:#0a060de5}
    #rel-fusao-dialog header{padding:16px clamp(12px,3vw,26px);border-bottom:1px solid #74422e;background:linear-gradient(90deg,#35161df7,#21101c6d 72%,#21101cda),url(../../../assets/confusion/interface/reliquias/forja-escarlate-v2.webp) 50% 48%/cover #21101c;display:flex;align-items:center;justify-content:space-between;gap:10px}
    #rel-fusao-dialog h2{font:700 clamp(22px,4vw,34px)/1.1 Georgia,serif;margin:0;color:#ffe2b9}
    #rel-fusao-dialog p{margin:0}
    #rel-fusao-dialog .rf-eyebrow{display:block;margin-bottom:4px;color:#ffbb8f;letter-spacing:.13em;text-transform:uppercase;font-size:10px;font-weight:800}
    #rel-fusao-dialog .rf-layout{display:grid;grid-template-columns:1.06fr 1fr;gap:1px;background:#653b2d}
    #rel-fusao-dialog .rf-stage,#rel-fusao-dialog .rf-vault{min-width:0;padding:clamp(10px,2vw,20px)}
    #rel-fusao-dialog .rf-stage{background:linear-gradient(#22101a35,#190d16d9 66%,#24131b 100%),url(../../../assets/confusion/interface/reliquias/forja-escarlate-v2.webp) center top/cover,#24131b;display:grid;align-content:start;gap:10px}
    #rel-fusao-dialog .rf-vault{background:#1e1321}
    #rel-fusao-dialog[data-rf-modo="reforco"] .rf-stage{min-height:145px}
    #rel-fusao-dialog [data-rf-ref-opcoes]{display:grid;gap:8px}
    #rel-fusao-dialog [data-rf-ref-opcoes] h3{margin:0;color:#ffe2b9}
    #rel-fusao-dialog .rf-recipe{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:700}
    #rel-fusao-dialog .rf-ref-lotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));align-items:start}
    #rel-fusao-dialog .rf-ref-lote{display:grid;gap:4px;min-width:0}
    #rel-fusao-dialog [data-rf-ref-impacto]{color:#ffdcab;font-weight:600;line-height:1.25}
    #rel-fusao-dialog .rf-note{font-size:12px;color:#eccebd;text-shadow:0 1px 4px #000}
    #rel-fusao-dialog button,#rel-fusao-dialog select{min-height:44px;max-width:100%;padding:5px 12px;border:1px solid #ac7659;border-radius:8px;background:#38202a;color:#fff1df;font:inherit;cursor:pointer}
    #rel-fusao-dialog button:disabled{opacity:.48;cursor:not-allowed}
    #rel-fusao-dialog .rf-preview{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:12px;min-height:76px;margin-top:6px;padding:8px 12px;border:1px solid #b2794d;border-radius:13px;background:linear-gradient(115deg,#632936e8,#301922f5)}
    #rel-fusao-dialog .rf-preview strong{font-size:16px;display:block}
    #rel-fusao-dialog .rf-preview img{width:62px;height:58px;object-fit:contain}
    #rel-fusao-dialog .rf-preview small,#rel-fusao-dialog .rf-card small{color:#e7ccbf}
    #rel-fusao-dialog .rf-rune{font:38px/1 Georgia,serif;text-align:center;color:#ffbd83;text-shadow:0 0 18px #ff7046}
    #rel-fusao-dialog .rf-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
    #rel-fusao-dialog .rf-slots span{display:grid;place-items:center;min-height:45px;border:1px dashed #bc896d;border-radius:8px;background:#170f17bc;color:#e6b39a;font-weight:700}
    #rel-fusao-dialog .rf-slots [data-tem]{border-style:solid;border-color:#f29664;background:#592c2cd9}
    #rel-fusao-dialog .rf-slots img{width:36px;height:34px;object-fit:contain}
    #rel-fusao-dialog fieldset{min-width:0;margin:8px 0 0;padding:0;border:0}
    #rel-fusao-dialog legend{padding:0;font:700 20px/1.25 Georgia,serif;color:#ffe2b9}
    /* A grade fica sob o rodapé fixo em 568px: o aviso "⌄" dela pousava em cima do "Fundir 5 peças". O aviso do próprio diálogo já indica a rolagem. */
    #rel-fusao-dialog .rf-grid[data-cw-scroll-hint]::after{content:none}
    #rel-fusao-dialog .rf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding:4px;max-height:min(41dvh,355px);overflow:auto;overscroll-behavior:contain}
    #rel-fusao-dialog .rf-empty{grid-column:1/-1;padding:14px 0;color:#e7ccbf}
    #rel-fusao-dialog .rf-card{position:relative;display:grid;justify-items:center;align-content:start;text-align:center;gap:2px;min-width:0;min-height:94px;box-sizing:border-box;padding:6px 3px;border:1px solid #80564d;border-radius:9px;background:linear-gradient(#482630,#251723);overflow-wrap:anywhere;cursor:pointer}
    #rel-fusao-dialog .rf-card img{width:42px;height:37px;object-fit:contain}
    #rel-fusao-dialog .rf-card input{position:absolute;inset:5px 5px auto auto;accent-color:#ffe0ab;margin:0}
    #rel-fusao-dialog .rf-card:has(input:checked){border-color:#ffcc91;background:linear-gradient(#7c3a39,#48222e);box-shadow:0 0 9px #ff6f413d}
    #rel-fusao-dialog .rf-card:has(input:disabled):not(:has(input:checked)){opacity:.63}
    #rel-fusao-dialog footer{position:sticky;bottom:0;padding:9px clamp(10px,3vw,22px);background:#291822;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid #74422e;z-index:1}
    #rel-fusao-dialog [data-rf-confirmacao]{margin:8px 12px;padding:8px;border:1px solid #df8674;border-radius:7px;background:#4e252a}
    #rel-fusao-dialog [data-rf-fundir],#rel-fusao-dialog [data-rf-confirmar]{background:linear-gradient(#a84d30,#793121);border-color:#f6a468;font-weight:800}
    #rel-fusao-dialog :focus-visible{outline:2px solid #fde68a;outline-offset:2px}
    #rel-fusao-dialog[data-rf-desfecho] .rf-layout{grid-template-columns:1fr}
    #rel-fusao-dialog[data-rf-desfecho] .rf-stage{min-height:180px;align-content:center}
    #rel-fusao-dialog[data-rf-desfecho="falha"] .rf-preview{border-color:#fb7185}
    @media(max-width:630px){#rel-fusao-dialog header{padding-block:10px}}
    @media(max-width:630px) and (orientation:portrait), (max-width:480px){
      #rel-fusao-dialog .rf-layout{grid-template-columns:1fr}
      #rel-fusao-dialog .rf-grid{max-height:none}
    }
    @media (min-width:481px) and (max-width:630px) and (orientation:landscape){
      #rel-fusao-dialog:not([data-rf-desfecho]) .rf-layout{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
      #rel-fusao-dialog .rf-stage,#rel-fusao-dialog .rf-vault{padding:8px;gap:6px}
      #rel-fusao-dialog .rf-preview{grid-template-columns:46px minmax(0,1fr);gap:6px;padding:6px;min-height:54px}
      #rel-fusao-dialog .rf-preview img{width:46px;height:44px}
    }
    @media (min-width:481px) and (max-height:420px) and (orientation:landscape){
      #rel-fusao-dialog[data-rf-modo="reforco"] header{padding-block:8px}
      #rel-fusao-dialog [data-rf-ref-opcoes]{gap:4px;font-size:12px}
      #rel-fusao-dialog .rf-ref-lotes{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
      #rel-fusao-dialog .rf-ref-lotes button{padding-inline:4px;overflow-wrap:anywhere}
    }
    @media(prefers-reduced-motion:no-preference){#rel-fusao-dialog[data-rf-desfecho="sucesso"] .rf-preview{animation:rel-escarlate-acesa .85s ease-out both}@keyframes rel-escarlate-acesa{35%{box-shadow:inset 0 0 38px #ff743b99,0 0 15px #ff743b88;transform:translateY(-3px)}100%{box-shadow:0 0 8px #ff743b55}}}
  </style>
  <header><div><span class="rf-eyebrow">Oficina de Relíquias</span><h2 id="rel-fusao-titulo">Forja Escarlate</h2></div><button type="button" data-rf-sair aria-label="Fechar fusão">Fechar</button></header>
  <div class="rf-layout">
    <section class="rf-stage" aria-label="Bancada de fusão">
      <label class="rf-recipe">Receita <select data-rf-receita autofocus>${Object.entries(RECEITAS_FUSAO_RELIQUIAS).map(([id, r]) => `<option value="${id}">${nomes[id]} → ${nomes[r.raridade]}</option>`).join('')}</select></label>
      <div class="rf-preview" data-rf-previa></div>
      <div class="rf-slots" data-rf-slots aria-label="Peças na bancada"></div>
      <div><button type="button" data-rf-auto-preencher>Auto preencher</button></div>
      <p class="rf-note" data-rf-instrucao>A primeira peça define o tipo, o elemento e o conjunto. Os atributos são sorteados.</p>
      <p data-rf-custo></p><p class="rf-note" data-rf-estorno></p>
    </section>
    <section class="rf-vault" data-rf-bolsa>
      <fieldset data-rf-lista><legend>Peças disponíveis</legend></fieldset>
    </section>
  </div>
  <p data-rf-confirmacao hidden>Esta tentativa tem <strong>50% de chance</strong>. As <strong>10 Lendárias e 5.000 moedas de calabouço serão consumidas, mesmo se a fusão falhar</strong>. Só o ouro já gasto em reforço volta.</p>
  <footer><p role="status" data-rf-status></p><button type="button" data-rf-nova hidden>Nova fusão</button><button type="button" data-rf-voltar hidden>Rever seleção</button><button type="button" data-rf-fundir disabled>Fundir</button><button type="button" data-rf-confirmar hidden>Confirmar: 10 Lendárias + 5.000 moedas</button></footer>`;
  if (reforco) return montarReforcoNaForja(dlg, { save, salvar, render, getSave, reforco });
  const seletor = dlg.querySelector('[data-rf-receita]');
  const lista = dlg.querySelector('[data-rf-lista]');
  const previa = dlg.querySelector('[data-rf-previa]');
  const slots = dlg.querySelector('[data-rf-slots]');
  const bolsa = dlg.querySelector('[data-rf-bolsa]');
  const instrucao = dlg.querySelector('[data-rf-instrucao]');
  const status = dlg.querySelector('[data-rf-status]');
  const custo = dlg.querySelector('[data-rf-custo]');
  const estorno = dlg.querySelector('[data-rf-estorno]');
  const numero = n => n.toLocaleString('pt-BR');
  const aviso = dlg.querySelector('[data-rf-confirmacao]');
  const botao = dlg.querySelector('[data-rf-fundir]');
  const voltar = dlg.querySelector('[data-rf-voltar]');
  const auto = dlg.querySelector('[data-rf-auto-preencher]');
  const nova = dlg.querySelector('[data-rf-nova]');
  const fechar = dlg.querySelector('[data-rf-sair]');
  const confirmar = dlg.querySelector('[data-rf-confirmar]');
  let selecao = [];
  let confirmando = false;
  let finalizado = false, alterado = false;
  const avisar = (msg = '') => {
    const receita = RECEITAS_FUSAO_RELIQUIAS[seletor.value];
    const itens = new Map((getSave()?.idle?.reliquias?.bolsa || []).map(it => [it.id, it]));
    const referencia = itens.get(selecao[0]);
    previa.innerHTML = blocoPrevia(`${nomes[receita.raridade]} +0`, referencia ? descrever(referencia) : 'Selecione uma peça para definir a base', referencia, receita.raridade);
    slots.innerHTML = Array.from({ length: receita.quantidade }, (_, i) => {
      const it = itens.get(selecao[i]);
      return it ? `<span data-tem aria-label="${esc(descrever(it))}">${arte(it)}</span>` : `<span aria-label="Encaixe ${i + 1} vazio">${i + 1}</span>`;
    }).join('');
    const saldo = saldoMoedasFusaoReliquias(getSave());
    custo.textContent = `Custo: ${numero(receita.moedas)} moedas de calabouço. Saldo: ${numero(saldo)}.`;
    const volta = ouroADevolverNaFusao(selecao.map(id => itens.get(id)).filter(Boolean));
    estorno.textContent = volta ? `Ouro de reforço a devolver: ${numero(volta)}.` : '';
    estorno.hidden = volta === 0;
    status.textContent = msg || `${selecao.length}/${receita.quantidade} selecionadas${referencia ? ` · Base: ${descrever(referencia)}` : ''}`;
    botao.textContent = receita.chance < 1 ? 'Revisar tentativa (50%)' : `Fundir ${receita.quantidade} peças`;
    botao.hidden = confirmando || finalizado;
    confirmar.hidden = !confirmando || finalizado;
    botao.disabled = confirmar.disabled = finalizado || selecao.length !== receita.quantidade || saldo < receita.moedas;
    lista.disabled = seletor.disabled = confirmando || finalizado;
    auto.disabled = confirmando || finalizado || selecao.length >= receita.quantidade ||
      !candidatasFusaoReliquias(getSave(), seletor.value).some(it => !selecao.includes(it.id));
    aviso.hidden = voltar.hidden = !confirmando;
    for (const box of lista.querySelectorAll('input')) box.disabled = selecao.length >= receita.quantidade && !box.checked;
  };
  const preencher = (msg) => {
    selecao = [];
    confirmando = false;
    const candidatas = candidatasFusaoReliquias(getSave(), seletor.value);
    lista.innerHTML = '<legend>Peças disponíveis</legend><p class="rf-note">Relíquias equipadas ou trancadas não aparecem aqui.</p><div class="rf-grid">' + (candidatas.length
      ? candidatas.map(it => `<label class="rf-card"><input type="checkbox" value="${esc(it.id)}" aria-label="${esc(descrever(it))} +${esc(it.reforco || 0)}"><span aria-hidden="true">${arte(it)}</span><b>${esc(parte(it))} +${esc(it.reforco || 0)}</b><small>${esc(NOME_ELEMENTO[it.elemento] || it.elemento)} · ${esc(CONJUNTOS_RELIQUIAS[it.conjunto]?.nome || it.conjunto)}</small></label>`).join('')
      : '<p class="rf-empty">Nenhuma relíquia elegível desta raridade.</p>') + '</div>';
    avisar(msg);
  };
  seletor.addEventListener('change', () => preencher());
  lista.addEventListener('change', e => {
    const t = e.target;
    if (t.type !== 'checkbox' || confirmando || finalizado) return;
    if (t.checked && selecao.length < RECEITAS_FUSAO_RELIQUIAS[seletor.value].quantidade) selecao.push(t.value);
    else selecao = selecao.filter(id => id !== t.value);
    avisar();
  });
  auto.addEventListener('click', () => {
    if (auto.disabled || confirmando || finalizado) return;
    if (getSave() !== save) { preencher('A partida mudou. Feche a fusão e abra novamente.'); return; }
    const { quantidade } = RECEITAS_FUSAO_RELIQUIAS[seletor.value];
    const candidatas = candidatasFusaoReliquias(save, seletor.value);
    const ids = new Set(candidatas.map(it => it.id));
    const usados = new Set(selecao.filter(id => ids.has(id)));
    for (const it of [...candidatas].sort((a,b) => (Number(a.reforco)||0) - (Number(b.reforco)||0))) {
      if (usados.size >= quantidade) break;
      usados.add(it.id);
    }
    selecao = [...usados];
    for (const box of lista.querySelectorAll('input[type="checkbox"]')) box.checked = usados.has(box.value);
    avisar();
    if (auto.disabled) (lista.querySelector('input:checked') || seletor).focus({ preventScroll: true });
  });
  nova.addEventListener('click', () => {
    if (!finalizado) return;
    finalizado = false;
    delete dlg.dataset.rfDesfecho;
    nova.hidden = true;
    auto.hidden = bolsa.hidden = slots.hidden = instrucao.hidden = seletor.parentElement.hidden = false;
    preencher();
    seletor.focus({ preventScroll: true });
  });
  voltar.addEventListener('click', () => {
    confirmando = false;
    avisar();
    (botao.disabled ? seletor : botao).focus({ preventScroll: true });
  });
  const executar = () => {
    if (finalizado || botao.disabled) return;
    if (getSave() !== save) { preencher('A partida mudou. Feche a fusão e abra novamente.'); return; }
    finalizado = true;
    botao.disabled = true;
    const r = fundirReliquias(save, selecao);
    if (!r.ok) { finalizado = false; preencher(r.motivo); return; }
    alterado = true;
    salvar?.();
    dlg.dataset.rfDesfecho = r.sucesso ? 'sucesso' : 'falha';
    confirmando = false;
    nova.hidden = false;
    auto.hidden = aviso.hidden = voltar.hidden = bolsa.hidden = slots.hidden = instrucao.hidden = seletor.parentElement.hidden = botao.hidden = confirmar.hidden = true;
    previa.innerHTML = r.sucesso ? blocoPrevia(`${nomes[r.reliquia.raridade]} +0`, descrever(r.reliquia), r.reliquia, r.reliquia.raridade) : blocoPrevia('Fusão falhou', 'Nenhuma relíquia Mítica foi criada');
    custo.textContent = `Saldo: ${numero(saldoMoedasFusaoReliquias(save))} moedas de calabouço.`;
    estorno.textContent = r.ouroDevolvido ? `Ouro devolvido: +${numero(r.ouroDevolvido)}.` : '';
    estorno.hidden = !r.ouroDevolvido;
    status.textContent = r.sucesso
      ? `${nomes[r.reliquia.raridade]} recebida: ${descrever(r.reliquia)} · +0. ${r.consumidas} peças e ${numero(r.moedasGastas)} moedas de calabouço consumidas.`
      : `A fusão falhou. As ${r.consumidas} relíquias Lendárias e ${numero(r.moedasGastas)} moedas de calabouço foram consumidas. Nenhuma relíquia Mítica foi criada.`;
    nova.focus();
  };
  botao.addEventListener('click', () => {
    if (finalizado || confirmando || botao.disabled) return;
    if (RECEITAS_FUSAO_RELIQUIAS[seletor.value].chance === 1) { executar(); return; }
    confirmando = true;
    avisar();
    voltar.focus();
  });
  confirmar.addEventListener('click', (e) => {
    if (!confirmando || e.detail > 1) return;
    executar();
  });
  fechar.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    dlg.remove();
    if (alterado) render?.();
    destinoFocoFusao(origem, painelOrigem)?.focus({ preventScroll: true });
  }, { once: true });
  preencher();
  document.body.append(dlg);
  dlg.showModal();
}
