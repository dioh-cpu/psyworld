import { abrirExpansaoBolsaReliquias } from './regiao1-capacidade-reliquias-ui.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';
import { abrirInvocacoesReliquias } from './regiao1-reliquias-invocacao-ui.js';
import { renderTravasSecundariosReliquia, tocarTravaSecundarioReliquia } from './regiao1-travas-reliquias-ui.js';
// Interface de Relíquias (4 espaços + 1 Arma Única) e Essências — padrão gacha premium
import { abrirFusaoReliquias } from './regiao1-fusao-reliquias-ui.js';
import {
  PARTES_RELIQUIA,
  CONJUNTOS_RELIQUIAS,
  RARIDADES_ORDEM,
  reliquiasDe,
  filtrarReliquias,
  elementosDaUnidade,
  conjuntosAtivosDoOnirico,
  valorPrincipalReliquia,
  equiparReliquia,
  desequiparReliquia,
  desequiparTodasReliquias,
  equiparReliquiasRecomendadas,
  nivelMaximoReliquia,
  trancarReliquia,
  desmontarReliquia,
  salvarPredefinicaoReliquias,
  aplicarPredefinicaoReliquias,
  armasUnicasDe,
  ARMAS_UNICAS_CFG,
  armaUnicaDaLinhagem,
  criarArmaUnica,
  linhagemTemNivel100,
  reforcarArmaUnica,
  equiparArmaUnica,
  GUIA_SISTEMA_RELIQUIAS,
  ONDE_CONSEGUIR_RELIQUIAS,
  fontesDeReliquia,
} from './regiao1-reliquias-regras.js';
import { essenciasDe, ESSENCIAS_PARES } from './regiao1-campanha-mini-regras.js';
import { ONDE_CONSEGUIR_ESSENCIAS } from './regiao1-regras-sonho.js';
import { TORRES_ELEMENTAIS_CATALOGO } from './regiao1-torres-regras.js';
import { CALABOUCOS_CATALOGO } from './regiao1-calaboucos-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { ELEMENTO_DA_ESPECIE } from '../species.js';
import { NOME_ELEMENTO } from '../core.js';
import { fichaOnirico, criarTravaAcaoRepetida } from './regiao1-criacao-regras.js';
import { formacaoDe } from './regiao1-exp-regras.js';
import { formaEfetiva } from './regiao1-progressao.js';
import { NEBULIMPERATRIZ } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { arteVisualInicial, shinyInicialComArtePropria, elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icoEl = (el) => `../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${el === 'sombra' ? 'trevas' : el}.png`;
const IMG = (p) => `../../../${p}`;

const ICO_PARTE = { coroa: '👑', amuleto: '📿', anel: '💍', talisma: '🔮' };
const IMG_LOOT = '../../../assets/confusion/interface/feedback-rodada/icones-loot';
const RARIDADES_RELIQUIA = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'];
// Caminho do ícone da relíquia (por parte + raridade); null se a parte não existe.
// Ícones no repo: icones-loot/raridades/<parte>-<raridade>.png (4 partes × 6 raridades);
// sem raridade válida, cai no <parte>-base.png (comportamento antigo da Bolsa).
export function caminhoIconeReliquia(parte, raridade) {
  const p = Object.hasOwn(ICO_PARTE, parte) ? parte : null;
  if (!p) return null;
  const r = RARIDADES_RELIQUIA.includes(raridade) ? raridade : null;
  return r ? `${IMG_LOOT}/raridades/${p}-${r}.png` : `${IMG_LOOT}/${p}-base.png`;
}
function iconeReliquia(parte, raridade) {
  const caminho = caminhoIconeReliquia(parte, raridade);
  if (!caminho) return '💎';
  return `<img src="${caminho}" alt="" style="width:24px;height:24px;object-fit:contain;vertical-align:middle" onerror="this.replaceWith(document.createTextNode('${ICO_PARTE[parte]}'))">`;
}
// Ícone do slot da Equipe, sem tamanho inline (o CSS .eq-gear img dimensiona).
export function iconeReliquiaSlot(parte, raridade) {
  const caminho = caminhoIconeReliquia(parte, raridade);
  if (!caminho) return '';
  return `<img src="${caminho}" alt="" onerror="this.replaceWith(document.createTextNode('${ICO_PARTE[parte]}'))">`;
}
// Regra do slot da Equipe (ordem do João, 07/12 17:47): slot vazio = SEM ícone
// nenhum (só moldura/rótulo); equipado = ícone DESSA relíquia equipada.
export function htmlIconeSlotReliquia(parte, equipada) {
  if (!equipada) return '';
  return iconeReliquiaSlot(parte, equipada.raridade);
}
function iconeEssencia(tamanho) {
  return `<img src="../../../assets/confusion/interface/kit-v2/recursos/essencia-${tamanho}.png" alt="" style="width:32px;height:32px;object-fit:contain;vertical-align:middle" onerror="this.style.display='none'">`;
}

const COR_RAR = {
  comum: '#cbd5e1',
  incomum: '#4ade80',
  rara: '#38bdf8',
  epica: '#c084fc',
  lendaria: '#fde047',
  mitica: '#f472d0',
};
const ABA_RELIQUIAS_TAMANHO = 40;
const nomeElemento = (id) => NOME_ELEMENTO[id] || id;
const elementoMembro = (m) => elementoDaRoupaInicial(m) || m?.elemento || ELEMENTO_DA_ESPECIE[m?.especie] || 'neutro';

const NOME_RAR = {
  comum: 'Comum',
  incomum: 'Incomum',
  rara: 'Rara',
  epica: 'Épica',
  lendaria: 'Lendária',
  mitica: 'Mítica',
};

const numeroAtributoReliquia = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
function fmtAttr(attr, val) {
  if (val == null) return '';
  const nomes = {
    hp_pct: 'HP', hp_flat: 'HP', atk_pct: 'ATQ', atk_flat: 'ATQ', def_pct: 'DEF', def_flat: 'DEF',
    velocidade: 'VEL', velocidade_pct: 'VEL', critico_pct: 'Crítico', dano_critico_pct: 'Dano Crít.', roubo_vida_pct: 'Roubo de Vida',
    cura_pct: 'Cura', escudo_pct: 'Escudo', critico: 'Chance de crítico', dano_critico: 'Dano crítico',
    roubo_vida: 'Roubo de vida', ganho_ouro: 'Ganho de ouro', ganho_xp: 'Ganho de XP', chance_drop: 'Chance de drop',
    vida_flat: 'HP', ataque_flat: 'ATQ', defesa_pct: 'DEF', ataque_pct: 'ATQ', vida_pct: 'HP',
  };
  const rot = nomes[attr] || String(attr).replace(/_pct|_flat/g, '').toUpperCase();
  if (String(attr).endsWith('_flat') || attr === 'velocidade') return `${rot} +${numeroAtributoReliquia.format(Number(val))}`;
  return `${rot} +${numeroAtributoReliquia.format(val * 100)}%`;
}

function descreverEfeitoConjunto(id, efeito) {
  if (id === 'cacador') {
    return `${efeito.desc} antes da média da formação.`;
  }
  return efeito.desc;
}

function blocoConjuntosReliquias(save, uid, inventario, equipadas) {
  const porId = new Map(inventario.map((it) => [it.id, it]));
  const quantidades = {};
  // A Bolsa e as relíquias de outros Oníricos nunca entram na contagem.
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    const conjunto = porId.get(equipadas[parte])?.conjunto;
    if (conjunto) quantidades[conjunto] = (quantidades[conjunto] || 0) + 1;
  }
  const ativos = new Map(conjuntosAtivosDoOnirico(save, uid).map((c) => [c.conjunto, c]));
  const linhas = Object.entries(quantidades).map(([id, quantidade]) => {
    const def = CONJUNTOS_RELIQUIAS[id], ativo = ativos.get(id);
    if (!def) return '';
    const proximo = [2, 3, 4].find(pecas => pecas > quantidade && def[`pecas${pecas}`]);
    const falta = proximo ? `<small>Faltam ${proximo - quantidade} peça(s) para o bônus de ${proximo}.</small>` : '';
    const bonusAtivo = id === 'cacador'
      ? [2, 3, 4].filter(pecas => pecas <= quantidade).map(pecas => def[`pecas${pecas}`].desc).join(' · ')
      : ativo?.bonus.desc;
    const efetivo = ativo ? `<div data-rel-bonus-conjunto-ativo="${esc(id)}"><b>Ativo · ${ativo.pecas} peças</b>: ${esc(descreverEfeitoConjunto(id, { desc: bonusAtivo }))}</div>` : '';
    return `<li><b>${esc(def.nome)}</b> · ${quantidade} ${quantidade === 1 ? 'peça equipada' : 'peças equipadas'}${efetivo}${falta ? `<div>${falta}</div>` : ''}</li>`;
  }).join('');
  return `<div class="rel-conjuntos" aria-label="Conjuntos do Onírico selecionado"><h4>Conjuntos equipados</h4>
    ${ativos.size ? '' : '<p>Nenhum bônus de conjunto ativo.</p>'}
    ${linhas ? `<ul>${linhas}</ul>` : ''}</div>`;
}

function corRar(r) {
  return COR_RAR[String(r || '').toLowerCase()] || '#cbd5e1';
}

function renderListaFontes(fontes) {
  return (fontes || []).map((f) => `• <b style="color:#fff3e7">${esc(f.modo)}</b> — ${esc(f.local)}: ${esc(f.detalhe)}`).join('<br>');
}

function painelComoFuncionaHtml() {
  const regras = Array.isArray(GUIA_SISTEMA_RELIQUIAS?.regras) ? GUIA_SISTEMA_RELIQUIAS.regras : [];
  return `<div class="bl" style="border:1.5px solid rgba(253,230,138,.48);background:linear-gradient(180deg,rgba(32,19,48,.96),rgba(14,9,24,.98))">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
      <b style="color:#fde68a;font-size:13px">📖 ${esc(GUIA_SISTEMA_RELIQUIAS?.titulo || 'Como funcionam as Relíquias e a Arma Única')}</b>
      <button class="btn-sec" data-rel-toggle-guia="1" style="padding:2px 8px;font-size:11px">Fechar</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;font-size:11.5px;color:#f1e7dd;line-height:1.45">
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">1. 4 Relíquias + 1 Arma Única</b><br>
        ${esc(regras[1] || 'Cada Onírico equipa 4 Relíquias (Coroa, Amuleto, Anel, Talismã) de um dos seus elementos + 1 Arma Única exclusiva.')}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">2. Conjuntos e Reforço</b><br>
        ${esc([regras[0], regras[2], regras[3]].filter(Boolean).join(' '))}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">3. Arma Única e Farm Livre</b><br>
        ${esc(regras.slice(4).join(' '))}
      </div>
    </div>
  </div>`;
}

function painelOndeConseguirHtml(elMembro) {
  const calMatch = elMembro
    ? CALABOUCOS_CATALOGO.find((c) => (c.elementos || []).includes(elMembro))
    : null;
  const conjRef = calMatch?.conjuntos?.[0];
  const fontesRel = conjRef ? fontesDeReliquia(conjRef) : ONDE_CONSEGUIR_RELIQUIAS.partes.coroa.fontes;
  const nomeEl = elMembro ? (NOME_ELEMENTO[elMembro] || elMembro) : 'seu elemento';
  return `<div class="bl" style="border:1.5px solid rgba(125,211,252,.48);background:linear-gradient(180deg,rgba(16,24,48,.96),rgba(10,12,26,.98))">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
      <b style="color:#7dd3fc;font-size:13px">🗺️ Onde conseguir Relíquias, Armas Únicas e moedas de Calabouço</b>
      <button class="btn-sec" data-rel-toggle-fontes="1" style="padding:2px 8px;font-size:11px">Fechar</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;font-size:11.5px;color:#f1e7dd;line-height:1.45">
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fde68a">🏺 Relíquias (${esc(nomeEl)})</b><br>
        ${renderListaFontes(fontesRel)}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fde68a">⚔️ ${esc(ONDE_CONSEGUIR_RELIQUIAS.armaUnica.nome)}</b><br>
        ${renderListaFontes(ONDE_CONSEGUIR_RELIQUIAS.armaUnica.fontes)}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fde68a">✨ ${esc(ONDE_CONSEGUIR_RELIQUIAS.moedasCalabouco.nome)}</b><br>
        ${renderListaFontes(ONDE_CONSEGUIR_RELIQUIAS.moedasCalabouco.fontes)}
      </div>
    </div>
  </div>`;
}

// Mantém a seleção do Onírico e aponta o reforço para a peça da Bolsa.
export function resumoAtributosSecundariosReliquia(item) {
  return (Array.isArray(item?.secundarios) ? item.secundarios : [])
    .filter(s => s?.attr && s.valor != null)
    .map((s) => `${s.trancado === true ? '🔒 ' : ''}${fmtAttr(s.attr, s.valor)}`).join(' · ');
}

export function prepararAtalhoReforco(save, st, id) {
  const rel = save?.idle?.reliquias;
  const item = rel?.bolsa?.find(x => x.id === id);
  if (!item || !st.uid || rel.equipadas?.[st.uid]?.[item.parte] !== item.id) return false;
  Object.assign(st, { parte: item.parte, elemento: item.elemento, raridade: null, focoReforco: item.id });
  return true;
}

export function abrirForjaReforco(id, { save, salvar, render, getSave, uid = null, origem }) {
  abrirFusaoReliquias({ save, salvar, render, getSave, reforco: { id, uid, fmtAttr, origem } });
}

const contarSlotsPreset = slots => Object.keys(PARTES_RELIQUIA).filter(parte => slots?.[parte]).length;

export function limparFiltrosBolsaReliquias(st, { abrirGeral = false } = {}) {
  if (abrirGeral) {
    st.contextoEquipe = false;
    delete st.avisoArma;
    delete st.avisoPreset;
  }
  Object.assign(st, { parte:null, raridade:null, elemento:'todos', limite:0, focoReforco:null });
}

function nomeReliquiaParaDesmontagem(item) {
  const parte = PARTES_RELIQUIA[item.parte]?.nome || item.parte;
  return `${parte} +${item.reforco || 0} · ${NOME_RAR[item.raridade] || item.raridade} · ${NOME_ELEMENTO[item.elemento] || item.elemento}`;
}

function confirmarDesmontagemReliquia(item, { origem, validarPartida, desmontar, aoDesmontar }) {
  const doc = origem?.ownerDocument || globalThis.document;
  if (!doc || doc.querySelector('dialog[data-rel-confirma-desmonte]')) return;
  const modal = origem?.closest('#modal-exp');
  const cartao = origem?.closest('[data-rel-item]');
  const adjacentes = [cartao?.nextElementSibling?.dataset.relItem, cartao?.previousElementSibling?.dataset.relItem].filter(Boolean);
  const dlg = doc.createElement('dialog');
  dlg.dataset.relConfirmaDesmonte = '';
  dlg.setAttribute('aria-labelledby', 'rel-desmonte-titulo');
  dlg.setAttribute('aria-describedby', 'rel-desmonte-aviso');
  dlg.style.cssText = 'box-sizing:border-box;width:min(450px,calc(100vw - 24px));max-height:90dvh;overflow:auto;background:#22172e;color:#fff1db;border:1px solid #ddad69;border-radius:12px;padding:14px';
  const nome = nomeReliquiaParaDesmontagem(item);
  dlg.innerHTML = `
    <h3 id="rel-desmonte-titulo">Desmontar relíquia?</h3>
    <p><strong>${esc(nome)}</strong></p>
    <p id="rel-desmonte-aviso">Você recebe ouro em troca. A peça sai da Bolsa e dos conjuntos salvos que a usam. Esta ação não pode ser desfeita.</p>
    <p role="status" data-rel-desmonte-status hidden></p>
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      <button type="button" class="btn-sec" style="min-height:44px" data-rel-desmonte-cancelar autofocus>Cancelar</button>
      <button type="button" class="btn-pri" style="min-height:44px" data-rel-desmonte-confirmar>Desmontar</button>
    </div>`;
  const cancelar = dlg.querySelector('[data-rel-desmonte-cancelar]');
  const confirmar = dlg.querySelector('[data-rel-desmonte-confirmar]');
  let desmontada = false;
  cancelar.onclick = () => dlg.close();
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
  confirmar.onclick = () => {
    if (!dlg.open || confirmar.disabled) return;
    confirmar.disabled = true;
    const r = validarPartida() ? desmontar() : { ok: false, motivo: 'A partida mudou. Abra a Bolsa novamente.' };
    if (!r.ok) {
      const status = dlg.querySelector('[data-rel-desmonte-status]');
      status.hidden = false;
      status.textContent = r.motivo || 'Não foi possível desmontar.';
      cancelar.focus();
      return;
    }
    desmontada = true;
    dlg.close();
    aoDesmontar(r);
  };
  dlg.addEventListener('close', () => {
    dlg.remove();
    const aindaOrigem = !desmontada && origem?.isConnected && !origem.disabled;
    const vizinhos = [...(modal?.querySelectorAll('[data-rel-item]') || [])];
    const seguinte = adjacentes.map(id => vizinhos.find(el => el.dataset.relItem === id)).find(Boolean);
    const filtro = modal?.querySelector('select[data-rel-filtro="relFparte"]');
    if (aindaOrigem) origem.focus({ preventScroll: true });
    else (seguinte || filtro || modal?.querySelector('#exp-fechar'))?.focus();
  }, { once: true });
  doc.body.append(dlg);
  dlg.showModal();
}

export function renderizarPainelReliquias(save, aba, st, { tutorialHtml = '', arteDoOnirico = null } = {}) {
  if (aba === 1) {
    const ess = essenciasDe(save);
    const cards = Object.entries(ESSENCIAS_PARES).map(([id, p]) => {
      const s = ess[id] || { menor: 0, media: 0, maior: 0 };
      const infoFonte = ONDE_CONSEGUIR_ESSENCIAS[id];
      const fontesTxt = infoFonte?.fontes?.length
        ? renderListaFontes(infoFonte.fontes)
        : 'Torres Elementais · Chefes e Baús 3★ da Campanha Mini';
      const iconsHtml = p.elementos.map((e) => `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(10,6,20,.82);border:1px solid rgba(243,194,122,.32);border-radius:999px;padding:2px 8px;font-size:11px;color:#fff3e7"><img src="${icoEl(e)}" alt="" style="width:15px;height:15px;object-fit:contain" onerror="this.style.display='none'">${esc(NOME_ELEMENTO[e] || e)}</span>`).join(' ');
      return `<div class="bl" style="margin:0;border:1px solid rgba(243,194,122,.35);background:linear-gradient(160deg,rgba(26,16,42,.94),rgba(12,8,24,.97));display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <h4 style="margin:0;color:#fde68a;font-size:13.5px;text-shadow:0 1px 2px rgba(0,0,0,.85)">💠 ${esc(p.nome)}</h4>
          <div style="display:flex;gap:4px;flex-wrap:wrap">${iconsHtml}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
          <div style="background:#223b3378;border:1px solid #82c79c64;border-radius:8px;padding:6px;text-align:center">
            <div style="font-size:10.5px;color:#f1e7dd">${iconeEssencia('menor')} Menor</div>
            <div style="font-size:16px;font-weight:800;color:#fff3e7">${s.menor}</div>
          </div>
          <div style="background:#24496c82;border:1px solid #68abdf70;border-radius:8px;padding:6px;text-align:center">
            <div style="font-size:10.5px;color:#7dd3fc">${iconeEssencia('media')} Média</div>
            <div style="font-size:16px;font-weight:800;color:#fff3e7">${s.media}</div>
          </div>
          <div style="background:#573c697d;border:1px solid #c499e677;border-radius:8px;padding:6px;text-align:center">
            <div style="font-size:10.5px;color:#fde68a">${iconeEssencia('maior')} Maior</div>
            <div style="font-size:16px;font-weight:800;color:#fde047">${s.maior}</div>
          </div>
        </div>
        <div style="font-size:11px;color:#f1e7dd;border-top:1px solid rgba(255,255,255,.1);padding-top:6px;line-height:1.45">
          <b style="color:#7dd3fc">🗺️ Onde conseguir:</b><br>${fontesTxt}
        </div>
      </div>`;
    }).join('');
    return tutorialHtml + `<div class="bl" style="margin-bottom:8px">
      <div style="font-size:12px;color:#fff3e7;line-height:1.45"><b style="color:#fde68a">💠 Essências Elementais</b> são usadas para despertar e evoluir seus Oníricos. Cada grupo de elementos tem sua própria Torre Elemental.</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:8px">${cards}</div>`;
  }

  const rel = reliquiasDe(save);
  const armas = armasUnicasDe(save);
  const col = Array.isArray(save?.idle?.equipe) ? save.idle.equipe : [];
  const formacao = save?.idle ? formacaoDe(save.idle) : [null, null, null, null];
  if (!st.uid || !col.some((m) => m.uid === st.uid)) st.uid = formacao.find(Boolean) || col[0]?.uid || null;
  const membro = col.find((m) => m.uid === st.uid) || null;
  const elMembro = membro ? elementoMembro(membro) : null;
  // N269: o filtro padrão da bolsa cobre os DOIS elementos do membro.
  const elsMembro = membro ? elementosDaUnidade(membro) : [];
  const chaveElsMembro = elsMembro.join('+');
  const contexto = Boolean(membro);
  const filtroElemento = contexto ? (st.elemento || (st.contextoEquipe ? (elsMembro.length > 1 ? chaveElsMembro : elMembro) : 'todos')) : null;
  const alvosPorElemento = new Map();
  for (const m of col) for (const el of elementosDaUnidade(m)) if (m?.uid && !alvosPorElemento.has(el)) alvosPorElemento.set(el, m);
  const foraDaFormacao = col.filter((m) => m?.uid && !formacao.includes(m.uid));
  const selMembros = contexto ? `<label class="rel-escolher-reserva"><span>Fora da formação</span>
    <select data-rel-alvo aria-label="Escolher Onírico fora da formação" ${foraDaFormacao.length ? '' : 'disabled'}>
      <option value="" ${formacao.includes(st.uid) ? 'selected' : ''} disabled>${foraDaFormacao.length ? 'Escolher reserva' : 'Nenhuma reserva'}</option>
      ${foraDaFormacao.map((m) => `<option value="${esc(m.uid)}" ${m.uid === st.uid ? 'selected' : ''}>${esc(m.especie)} · ${esc(nomeElemento(elementoMembro(m)))} · Nv.${Number(m.nivel) || 1} · T${Number(m.tier) || 1}</option>`).join('')}
    </select></label>` : '<p class="mut">Você ainda não tem Oníricos para equipar.</p>';
  const retratoDe = (m) => {
    if (!m) return '';
    const frontal = arteDoOnirico?.(m);
    const caminho = arteVisualInicial(m) || m.arte || arteDoIndividuo(m);
    return frontal || (caminho ? IMG(caminho) : '');
  };
// Shiny sem arte própria recebe o filtro brilhante no retrato (como nas
  // demais superfícies); inicial F1 shiny já mostra a arte shiny colorida.
  const filtroDe = (m) => (m?.shiny === true || m?.brilhante === true) && !shinyInicialComArtePropria(m)
    ? attrsBrilhante({ especie: m.especie, shiny: true }) : '';

  let armaHtml = '';
  if (membro) {
    const armaDef = armaUnicaDaLinhagem(membro.especie);
    const armaKey = armaDef?.linhagem;
    const armaPos = armaKey ? armas.possuidas?.[armaKey] : null;
    const frags = armaKey ? (armas.fragmentos?.[armaKey] || 0) : 0;
    const gratisNv100 = armaKey ? linhagemTemNivel100(save, membro.especie) : false;
    const armaEquipada = armas.equipadas?.[membro.uid] === armaKey;
    const outroDono = Object.entries(armas.equipadas || {})
      .find(([uid, linhagem]) => uid !== membro.uid && linhagem === armaKey)?.[0];
    const colecaoComBanco = [...col, ...(Array.isArray(save.idle.banco) ? save.idle.banco : [])];
    const nomeOutroDono = colecaoComBanco.find(m => m?.uid === outroDono)?.especie || 'outro Onírico';
    const nivelArma = Number(armaPos?.reforco) || 0;
    const custoCriacao = ARMAS_UNICAS_CFG.fragmentosCriacao;
    const maximo = nivelArma >= ARMAS_UNICAS_CFG.maxReforco;
    const custoProximo = nivelArma + 1;
    const falta = Math.max(0, custoProximo - frags);
    const statusReforco = maximo ? `Reforço máximo (+${ARMAS_UNICAS_CFG.maxReforco}).`
      : `Próximo reforço +${custoProximo}: ${custoProximo} ${custoProximo === 1 ? 'fragmento' : 'fragmentos'}.${falta ? ` Faltam ${falta} ${falta === 1 ? 'fragmento' : 'fragmentos'}.` : ''}`;
    armaHtml = armaDef ? `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:linear-gradient(135deg,rgba(44,24,62,.88),rgba(16,10,28,.95));border:1.5px solid ${armaEquipada ? '#fde047' : 'rgba(243,194,122,.38)'};display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px">
      <div>
        <b style="color:#fde68a">⚔️ Arma Única (5º espaço exclusivo):</b> <b style="color:#fff3e7">${esc(armaDef.nome)}</b> ${armaPos ? `<span class="tag">+${armaPos.reforco || 0}</span>` : '<span style="color:#f1e7dd">(não forjada)</span>'}
        <div style="font-size:11px;color:#f1e7dd;margin-top:2px">Fragmentos: <b style="color:#fff3e7">${frags}${armaPos ? '' : `/${custoCriacao}`}</b> · Obtidos nas Torres Únicas</div>
        ${[armaDef.efeitoHabilidade?.desc, armaDef.efeitoPassivo?.desc].filter(Boolean).map(d => `<div class="rel-arma-efeito">${esc(d)}</div>`).join('')}
        ${armaPos ? `<div id="rel-arma-reforco-status">${esc(statusReforco)}</div>` : ''}
        ${armaPos && !armaEquipada && outroDono ? `<div>Equipada em ${esc(nomeOutroDono)}.</div>` : ''}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${!armaPos ? `<button class="btn-pri" data-rel-criar-arma="${esc(membro.especie)}" ${frags >= custoCriacao || gratisNv100 ? '' : 'disabled'}>${gratisNv100 ? '🔨 Forjar (grátis · Nv.100)' : `🔨 Forjar (${custoCriacao} frags)`}</button>` : `
          <button class="btn-sec" data-rel-ref-arma="${esc(membro.especie)}" aria-describedby="rel-arma-reforco-status" ${maximo || falta ? 'disabled' : ''}>⬆️ Reforçar</button>
          <button class="btn-pri" data-rel-eq-arma="${esc(membro.uid)}:${esc(membro.especie)}" ${armaEquipada ? 'disabled' : ''}>${armaEquipada ? '✓ Equipada' : outroDono ? 'Transferir arma' : 'Equipar Arma'}</button>
        `}
      </div>
      <p data-rel-arma-oficina-aviso role="status" tabindex="-1" style="flex-basis:100%;color:#a7f3d0" hidden></p>
    </div>` : '';

  }

  const equipadasPorId = new Map();
  for (const [uid, slots] of Object.entries(rel.equipadas || {})) {
    for (const rid of Object.values(slots || {})) if (rid) equipadasPorId.set(rid, uid);
  }

  // N269: a chave do filtro pode ser um elemento só ('agua'), 'todos', ou os
  // dois elementos do membro ('agua+dragao', o padrão em contextoEquipe).
  const elementosFiltro = filtroElemento && filtroElemento !== 'todos' ? filtroElemento.split('+') : null;
  const itens = filtrarReliquias(save, {
    ...(st.parte ? { parte: st.parte } : {}),
    ...(elementosFiltro ? { elementos: elementosFiltro } : {}),
    ...(st.raridade ? { raridade: st.raridade } : {}),
  }).reverse(); // Mais recentes primeiro, inclusive o último drop da Campanha Mini.
  const limite = Math.max(ABA_RELIQUIAS_TAMANHO, st.limite || 0);

  const focoReforco = itens.find(it => it.id === st.focoReforco && equipadasPorId.get(it.id) === st.uid);
  const visiveis = focoReforco ? [focoReforco, ...itens.filter(it => it.id !== focoReforco.id)].slice(0, limite) : itens.slice(0, limite);
  const ocultas = rel.bolsa.length - itens.length;
  const filtrando = Boolean(st.parte || st.raridade || (filtroElemento && filtroElemento !== 'todos'));
  const estadoBolsa = `<div class="rel-filtro" aria-label="Exibição da Bolsa"><small data-rel-contagem>Mostrando ${visiveis.length} de ${rel.bolsa.length} peças${ocultas > 0 ? ` · ${ocultas} fora dos filtros` : ''}.</small>
    ${filtrando ? '<button type="button" class="btn-sec" data-rel-limpar-filtros="1">Limpar filtros</button>' : ''}</div>`;
  const listaHtml = visiveis.map((it) => {
    const defConjunto = CONJUNTOS_RELIQUIAS[it.conjunto];
    const marcosConjunto = [[2, defConjunto?.pecas2], [3, defConjunto?.pecas3], [4, defConjunto?.pecas4]]
      .filter(([, efeito]) => efeito);
    const numerosConjunto = marcosConjunto.map(([pecas]) => pecas);
    const requisitosConjunto = numerosConjunto.length <= 1 ? numerosConjunto[0]
      : `${numerosConjunto.slice(0, -1).join(', ')} ou ${numerosConjunto.at(-1)}`;
    const efeitosConjunto = marcosConjunto.map(([pecas, efeito]) => `<div><b>${pecas} peças:</b> ${esc(descreverEfeitoConjunto(it.conjunto, efeito))}</div>`).join('');
    const donoUid = equipadasPorId.get(it.id) || null;
    const equipadaNoAtual = Boolean(membro && donoUid === membro.uid);
    const podeEq = Boolean(membro && elsMembro.includes(it.elemento) && !equipadaNoAtual);
    const precisaOutro = Boolean(membro && !elsMembro.includes(it.elemento));
    const alvoCompativel = precisaOutro ? alvosPorElemento.get(it.elemento) : null;
    const infoElemento = precisaOutro
      ? `<div data-rel-requer-elemento="${esc(it.elemento)}" style="color:#ffe1ac;font-weight:700;margin-top:4px">Só equipa em Oníricos de ${esc(nomeElemento(it.elemento))}.${alvoCompativel ? '' : ' Nenhum compatível na sua coleção.'}</div>`
      : '';
    const secs = resumoAtributosSecundariosReliquia(it);
    const cor = corRar(it.raridade);
    return `<div data-rel-item="${esc(it.id)}" data-rel-raridade="${esc(it.raridade)}" tabindex="-1"${it === focoReforco ? ' data-rel-foco-reforco' : ''} style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;margin-top:6px;border-radius:9px;background:rgba(12,8,24,.86);border:1px solid rgba(255,255,255,.14);border-left:4px solid ${cor};flex-wrap:wrap">
      <div style="font-size:11.5px;min-width:180px;flex:1">
        <b style="color:#fff3e7">${iconeReliquia(it.parte, it.raridade)} ${esc(PARTES_RELIQUIA[it.parte]?.nome || it.parte)} +${it.reforco || 0}</b>
        · <span class="tag" style="color:${cor};border-color:${cor}">${esc(NOME_RAR[it.raridade] || it.raridade)}</span>
        · <span class="tag">${esc(NOME_ELEMENTO[it.elemento] || it.elemento)}</span>
        · <span style="color:#f1e7dd">${esc(CONJUNTOS_RELIQUIAS[it.conjunto]?.nome || it.conjunto)}</span>${donoUid ? ` · <span style="color:#4ade80;font-weight:700">✓ ${contexto && !equipadaNoAtual ? esc(col.find((m) => m.uid === donoUid)?.especie || 'Outro Onírico') : 'Equipada'}</span>` : ''}
        <div style="color:#fde68a;font-weight:700;margin-top:3px"><small>${donoUid ? 'Atributos da peça equipada' : 'Atributos ao equipar'}:</small> ${esc(fmtAttr(it.principal?.attr, valorPrincipalReliquia(it)))}${secs ? ` <small class="rel-bonus-sec-inline" style="display:block;color:#f1e7dd;font-weight:400;overflow-wrap:anywhere"><b>Secundários:</b> ${esc(secs)}</small>` : ''}</div>
        ${infoElemento}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${alvoCompativel && !st.contextoEquipe ? `<button class="btn-sec" data-rel-uid="${esc(alvoCompativel.uid)}" data-rel-foco="${esc(it.id)}">Selecionar ${esc(alvoCompativel.especie)}</button>` : ''}
        <button class="btn-pri" data-rel-eq="${esc(it.id)}" ${podeEq ? '' : 'disabled'} title="${equipadaNoAtual ? 'Já equipada neste Onírico' : podeEq ? 'Equipar no Onírico selecionado' : 'Só equipa em Onírico do mesmo elemento'}">${equipadaNoAtual ? '✓ Equipada' : contexto && donoUid && podeEq ? 'Transferir' : 'Equipar'}</button>
        <button type="button" class="btn-sec" data-rel-melhorar="${esc(it.id)}" aria-label="Melhorar ${esc(PARTES_RELIQUIA[it.parte]?.nome || it.parte)} na Forja Escarlate">Melhorar</button>
        <button class="btn-sec" data-rel-trancar="${esc(it.id)}">${it.trancada ? '🔒' : '🔓'}</button>
        <button type="button" class="btn-sec" data-rel-desm="${esc(it.id)}" aria-label="Desmontar ${esc(nomeReliquiaParaDesmontagem(it))}" title="Desmontar relíquia" ${it.trancada || donoUid ? 'disabled' : ''}><span aria-hidden="true">🗑️</span></button>
      </div>
      ${renderTravasSecundariosReliquia(save, it, fmtAttr)}
      ${efeitosConjunto ? `<details class="rel-efeitos-conjunto"><summary>Prévia do conjunto: ${esc(defConjunto.nome)}</summary><small>Não é um bônus desta peça isolada. Só se aplica ao equipar ${requisitosConjunto} peças desse conjunto no mesmo Onírico.</small>${efeitosConjunto}</details>` : ''}
    </div>`;
  }).join('');

  const ferramentasAbertas = Boolean(st.ferramentasAbertas);
  const ferramentas = !st.contextoEquipe && ferramentasAbertas ? `<div class="bl">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <b style="color:#fde68a">💎 Bolsa de Relíquias (${rel.bolsa.length}/${rel.capacidade}) · Moedas de Calabouço: ${Math.max(0, Number(save.idle?.calaboucos?.moedas) || 0)}</b>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button class="${st.guiaAberto ? 'btn-pri' : 'btn-sec'}" data-rel-toggle-guia="1" aria-controls="rel-guia" aria-expanded="${Boolean(st.guiaAberto)}" style="padding:4px 9px;font-size:11px">📖 Como funciona</button>
        <button class="${st.fontesAberto ? 'btn-pri' : 'btn-sec'}" data-rel-toggle-fontes="1" aria-controls="rel-fontes" aria-expanded="${Boolean(st.fontesAberto)}" style="padding:4px 9px;font-size:11px">🗺️ Onde conseguir</button>
      </div>
    </div>
  </div>
  <section id="rel-guia"${st.guiaAberto ? '' : ' hidden'}>${st.guiaAberto ? painelComoFuncionaHtml() : ''}</section>
  <section id="rel-fontes"${st.fontesAberto ? '' : ' hidden'}>${st.fontesAberto ? painelOndeConseguirHtml(elMembro) : ''}</section>` : '';

  const botaoCapacidade = '<button type="button" class="btn-sec" data-rel-ampliar-bolsa="1">Ampliar bolsa</button>';
  const botaoInvocar = '<button type="button" class="btn-pri" data-rel-invocar-abrir="1">Invocar relíquias</button>';
  const botaoForja = !st.contextoEquipe ? '<button type="button" class="btn-sec" data-rel-fundir="1">Forja Escarlate</button>' : '';
  const botaoFerramentas = !st.contextoEquipe ? `<button type="button" class="btn-sec rel-abrir-ferramentas" data-rel-toggle-ferramentas="1" aria-expanded="${ferramentasAbertas}" aria-controls="rel-ferramentas">Guias ${ferramentasAbertas ? '▴' : '▾'}</button>` : '';
  const dica = tutorialHtml ? `<details class="rel-dica"><summary>Dica: Relíquias e conjuntos</summary>${tutorialHtml}</details>` : '';
  const areaFerramentas = !st.contextoEquipe ? `<div id="rel-ferramentas" ${ferramentasAbertas ? '' : 'hidden'}>${ferramentas}</div>` : '';

  if (contexto) {
    const ficha = fichaOnirico(membro, save);
    const efetivoMini = previaEquipamentoMini(save, membro);
    const retrato = retratoDe(membro);
    const cardsFormacao = formacao.map((uid, vaga) => {
      const o = col.find((m) => uid && m.uid === uid);
      if (!o) return `<div class="rel-forma-card rel-forma-vazio" data-rel-vaga-vazia="${vaga + 1}"><b>${vaga + 1}</b><span>Vaga vazia</span></div>`;
      const arte = retratoDe(o);
      const resumo = `Nv.${Number(o.nivel) || 1} · T${Number(o.tier) || 1} · ${nomeElemento(elementoMembro(o))}`;
      return `<button type="button" class="rel-forma-card" data-rel-uid="${esc(uid)}" data-rel-mudar-onirico="1" data-rel-formacao-vaga="${vaga + 1}" aria-pressed="${uid === membro.uid}" aria-label="Vaga ${vaga + 1} · ${esc(o.especie)} · ${esc(resumo)}">
        <b class="rel-forma-vaga" aria-hidden="true">${vaga + 1}</b>
        <span class="rel-forma-arte">${arte ? `<img src="${esc(arte)}"${filtroDe(o)} alt="" decoding="async">` : ''}</span>
        <strong>${esc(o.especie)}</strong><small><img class="rel-elemento-ico" src="${icoEl(elementoMembro(o))}" alt="" onerror="this.hidden=true">${esc(resumo)}</small></button>`;
    }).join('');
    // O filtro em uso continua explícito mesmo se a última peça dele sair da Bolsa.
    const es = [...new Set([elMembro, ...elsMembro, ...rel.bolsa.map(item => item.elemento), ...(elementosFiltro || [])].filter(Boolean))];
    const opcaoFiltro = (escolha, [valor, nome]) => `<option value="${esc(valor)}" ${escolha === valor ? 'selected' : ''}>${esc(nome)}</option>`;
    const selectFiltro = (chave, nome, atual, opcoes) => `<label><span>${nome}</span><select aria-label="${nome}" data-rel-filtro="${chave}">${opcoes.map((o) => opcaoFiltro(atual, o)).join('')}</select></label>`;
    const filtrosCompactos = `<div class="rel-filtros-compactos">${selectFiltro('relFparte', 'Parte', st.parte || '', [['','Todas'], ...Object.values(PARTES_RELIQUIA).map((p)=>[p.id,p.nome])])}${selectFiltro('relFel', 'Elemento', filtroElemento, [['todos','Todos'], ...(elsMembro.length > 1 ? [[chaveElsMembro, elsMembro.map(nomeElemento).join(' + ')]] : []), ...es.map((el)=>[el,nomeElemento(el)])])}${selectFiltro('relFrar', 'Raridade', st.raridade || '', [['','Todas'],...RARIDADES_ORDEM.map((r)=>[r,NOME_RAR[r] || r])])}</div>`;
    const equipadasDoMembro = rel.equipadas[membro.uid] || {};
    const qtdPreset = contarSlotsPreset(rel.predefinicoes[membro.uid]?.padrao);
    const podeSalvarPreset = contarSlotsPreset(equipadasDoMembro) > 0;
    // N395: o botão "Desequipar tudo" nasce habilitado também quando só há Arma Única.
    const temEquipadas = Object.keys(PARTES_RELIQUIA).some((parte) => Boolean(equipadasDoMembro[parte])) || Boolean(armas.equipadas?.[membro.uid]);
    const conjuntoDetalhes = blocoConjuntosReliquias(save, membro.uid, rel.bolsa, equipadasDoMembro);
    const slots = Object.values(PARTES_RELIQUIA).map((p) => {
      const atual = rel.bolsa.find((item) => item.id === equipadasDoMembro[p.id]);
      const foco = st.parte === p.id;
      return `<div class="rel-destino-slot ${foco ? 'ativo' : ''}"${atual ? ` data-rel-raridade="${esc(atual.raridade)}" style="--rel-raridade:${corRar(atual.raridade)}"` : ''}><button type="button" class="${foco ? 'btn-pri' : 'btn-sec'}" data-rel-fparte="${esc(p.id)}" title="Selecione esta parte na Bolsa" aria-pressed="${foco}">${atual ? iconeReliquia(p.id, atual.raridade) + ' ' : ''}${esc(p.nome)}</button><small>${atual ? `<span class="rel-slot-raridade">${esc(NOME_RAR[atual.raridade] || atual.raridade)}</span> ${esc(`+${atual.reforco || 0} · ${fmtAttr(atual.principal?.attr, valorPrincipalReliquia(atual))}`)}` : 'Vazia'}</small>${atual ? `<button type="button" class="btn-sec rel-melhorar-slot" data-rel-melhorar="${esc(atual.id)}" data-rel-melhorar-uid="${esc(membro.uid)}" aria-label="Melhorar ${esc(p.nome)}">Melhorar</button>` : ''}${atual && foco ? `<button class="btn-sec" data-rel-deseq="${esc(membro.uid)}:${esc(p.id)}">Tirar</button>` : ''}</div>`;
    }).join('');
    const emFormacao = formacao.includes(membro.uid);
    const formaFicha = membro.especie === NEBULIMPERATRIZ ? 5 : formaEfetiva(membro.especie, membro.formaFase);
    const acoesEquipar = `<div class="rel-alvo-acoes"><button type="button" class="btn-pri" data-rel-rec="${esc(membro.uid)}" title="Prioriza raridade, atributos, reforço e, em empate, o conjunto da classe">Auto equipar</button><button type="button" class="btn-sec" data-rel-deseq-todas="${esc(membro.uid)}" ${temEquipadas ? '' : 'disabled'}>Desequipar tudo</button></div>`;
    const habilidades = ficha.habilidades.map((h) => `<details><summary>${esc(h.icone)} ${esc(h.nome)}</summary><small>Recarga: ${h.recarga} turno(s)${h.efeitos.length ? ` · ${h.efeitos.map((e) => esc(e.nome)).join(' · ')}` : ''}</small></details>`).join('');
    return `<style>
      #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe) > .exp-card {
        background: linear-gradient(100deg,#11182738,#10172691), url('../../../assets/confusion/interface/reliquias/bolsa-reliquias-cenario.webp') center/cover no-repeat, url('../../../assets/confusion/interface/reliquias/cofre-topazio-otimizado.webp') center/cover no-repeat #172036 !important;
      }
      .rel-escolha-equipe{display:grid;grid-template-columns:minmax(230px,1.36fr) minmax(0,1fr);gap:clamp(8px,2vw,32px);align-items:start;color:#fff1e5}
      .rel-picker [data-rel-foco-reforco]{outline:2px solid #fde68a;outline-offset:-2px}
      .rel-formacao{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:5px 0;min-width:0}
      .rel-forma-card{position:relative;min-width:0;display:grid;justify-items:center;gap:1px;align-content:center;text-align:center;padding:4px;border:1px solid #755d69;border-radius:8px;color:#fff4e9;background:radial-gradient(ellipse at 48% 20%,#293749,#121c2d 80%)}
      .rel-forma-card[aria-pressed="true"]{border:2px solid #ffcf83;box-shadow:inset 0 0 12px #e5ad5540}
      .rel-forma-card strong,.rel-forma-card small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .rel-forma-card small{color:#e6cbbb}.rel-elemento-ico{width:1em;height:1em;object-fit:contain;vertical-align:-.13em;margin-right:.3em}.rel-elemento-ico[hidden]{display:none}.rel-forma-vaga{position:absolute;left:4px;top:3px;background:#20172bcc;border-radius:3px;padding:0 4px;z-index:1}
      .rel-forma-arte{display:block;width:100%;height:clamp(40px,6vw,80px)}.rel-forma-arte img{display:block;width:100%;height:100%;object-fit:contain}
      .rel-forma-vazio{opacity:.75;border-style:dashed;justify-content:center;align-content:center;min-height:50px}
      .rel-escolher-reserva{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font-size:12px;margin:4px 0}
      .rel-escolher-reserva select{max-width:100%;color:#fff4e5;background:#241c30;border:1px solid #8e735d;border-radius:6px;min-height:34px;padding:3px}
      .rel-fora-indicador{color:#ffe099;font-weight:700;font-size:12px}
      .rel-filtros-compactos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:7px 0}.rel-filtros-compactos label{display:grid;gap:3px;min-width:0;color:#f4dab7}.rel-filtros-compactos select{background:#1a273c;color:#fff4e5;border:1px solid #987f6c;border-radius:6px;min-height:36px;width:100%;min-width:0;padding:3px}.rel-dica{margin:3px 0 5px}.rel-dica summary{cursor:pointer}
      .rel-picker-head{display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:5px 8px}.rel-picker-head>div{min-width:0}.rel-picker-acoes{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
      #rel-ferramentas:not([hidden]){display:grid;gap:6px;margin:5px 0 10px}.rel-abrir-ferramentas{flex-shrink:0}
      @media(orientation:landscape){
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{width:min(98vw,1400px)!important;max-width:none!important;height:min(98dvh,1000px);padding-bottom:6px}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>:is(.modal-head,.exp-abas,.exp-corpo){max-width:none}
        #modal-exp[data-tela="reliquias"] .exp-corpo:has(.rel-escolha-equipe){display:flex;flex-direction:column;overflow:hidden;min-height:0;padding-bottom:0}
        .rel-escolha-equipe{flex:1 1 auto;min-height:0;align-items:stretch}
        .rel-escolha-equipe .rel-alvo,.rel-escolha-equipe .rel-picker{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin}
      }
      .rel-escolha-equipe :is(.rel-alvo,.rel-picker){min-width:0;overflow-x:hidden;border:1px solid #c7aa7c8a;border-radius:14px;padding:12px}
      .rel-escolha-equipe .rel-alvo{background:linear-gradient(0deg,#101827f5 10%,#12192514 72%,#121925d8 100%)}
      .rel-escolha-equipe .rel-picker{background:linear-gradient(150deg,#192338e8,#111b2bef);box-shadow:inset 0 0 34px #8c73551a}
      .rel-escolha-equipe .rel-picker-head h3,.rel-alvo-nome h3{font-family:Georgia,serif;font-size:clamp(19px,2.4vw,35px);letter-spacing:.02em}
      .rel-alvo-nome{text-align:center;text-shadow:0 2px 7px #080d18}
      .rel-alvo-nome .rel-alvo-stats{justify-content:center}
      .rel-escolha-equipe .rel-alvo-nome p{margin-block:3px}
      .rel-cofre-kicker{display:block;color:#f4cc8e;font-size:10px;text-transform:uppercase;letter-spacing:.17em}
      .rel-bolsa-lista [data-rel-item] > div:first-child{min-width:min(180px,100%)!important}
      @media(min-width:1220px) and (min-height:580px){
        .rel-bolsa-lista{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;align-items:stretch}
        .rel-bolsa-lista>p{grid-column:1/-1}
        .rel-bolsa-lista [data-rel-item]{display:flex!important;flex-direction:column;align-items:stretch!important;justify-content:start!important;min-width:0;margin:0!important;background:linear-gradient(145deg,#27364b,#172036)!important}
        .rel-bolsa-lista [data-rel-item]>div:first-child{min-width:0!important;flex:1}
        .rel-bolsa-lista [data-rel-item]>div:first-child>b{display:block;text-align:center}
        .rel-bolsa-lista [data-rel-item]>div:first-child>b img{display:block;margin:0 auto 3px;width:44px!important;height:44px!important}
        .rel-bolsa-lista [data-rel-item] button{padding-inline:5px}
        .rel-bolsa-lista [data-rel-item]>details{flex:0 0 auto!important;width:100%;min-width:0;overflow-wrap:anywhere}
        .rel-bolsa-lista [data-rel-item] button{min-height:33px}
      }
      #modal-exp[data-tela="reliquias"] .rel-escolha-equipe button:focus-visible,#modal-exp[data-tela="reliquias"] .rel-escolha-equipe select:focus-visible{outline:2px solid #ffe3ae;outline-offset:-2px}
      .rel-escolha-equipe h3,.rel-escolha-equipe h4{margin:0;color:#ffe2b0}.rel-escolha-equipe p{margin:5px 0 9px}
      .rel-alvo-portrait{display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:radial-gradient(ellipse at 50% 73%,#bb996f40,transparent 67%);margin:2px 0 6px;height:clamp(135px,46dvh,500px);padding:5px 6px 4px}
      .rel-alvo-portrait img{display:block;min-width:0;min-height:0;width:100%;height:100%;object-fit:contain;object-position:center bottom}
      #modal-exp[data-tela="reliquias"] .exp-corpo .rel-kicker{display:block;color:#f4cc8e;font-size:clamp(10px,1vw,14px)!important;font-weight:700;text-transform:uppercase;letter-spacing:.13em}
      #modal-exp[data-tela="reliquias"] .rel-escolha-equipe .rel-alvo-nome h3,#modal-exp[data-tela="reliquias"] .rel-escolha-equipe .rel-picker-head h3{font:700 clamp(20px,3.1vw,45px)/1.1 Georgia,serif!important;color:#fff0da;margin:3px 0}
      .rel-troca-rapida{min-width:0;border:1px solid #c7aa7c8a;border-radius:12px;background:#162039e8;padding:8px;margin-top:8px}
      .rel-picker-acoes button,.rel-alvo-acoes button{border:1px solid #d5ae76a6;background:#182238;color:#fff0d9;text-shadow:none}
      .rel-picker-acoes .btn-pri,.rel-alvo-acoes .btn-pri{border-color:#edc98d;background:linear-gradient(110deg,#695035,#283247)}
      .rel-picker-acoes button:disabled,.rel-alvo-acoes button:disabled{opacity:.5}
      .rel-forja-dica{margin-top:12px;padding-top:8px;border-top:1px solid #cfb98959}
      @media(orientation:landscape) and (min-height:481px){.rel-alvo-cena{position:relative}.rel-alvo-cena .rel-alvo-acoes{position:absolute;top:12px;left:0;z-index:1;display:grid;justify-items:start}.rel-alvo-cena .rel-alvo-acoes button{min-height:36px}.rel-alvo-portrait{height:clamp(130px,29dvh,440px)}.rel-troca-rapida .rel-forma-arte{height:clamp(33px,5.4dvh,62px)}.rel-destino-slot [data-rel-fparte] img{height:35px!important;width:35px!important}}
      @media(orientation:landscape) and (max-height:480px){#modal-exp[data-tela="reliquias"] .rel-escolha-equipe .rel-alvo-nome h3,#modal-exp[data-tela="reliquias"] .rel-escolha-equipe .rel-picker-head h3{font-size:16px!important}.rel-troca-rapida{padding:4px;margin-top:4px}}
      @media(orientation:landscape) and (min-height:481px){
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{width:98vw!important}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot{grid-template-columns:repeat(2,minmax(0,1fr))}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot > :is([data-rel-fparte],small){grid-column:1/-1}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot>button{min-height:32px;padding:2px 4px}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot>[data-rel-fparte]{display:flex;justify-content:center;gap:6px;padding-block:3px;background:#172038;color:#ffecd4}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot.ativo>[data-rel-fparte]{border-color:#e8c084;background:linear-gradient(100deg,#5a422c,#24334c)}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-destino-slot>.rel-melhorar-slot:last-child{grid-column:1/-1}
        #modal-exp[data-tela="reliquias"] .rel-escolher-reserva:has(select:disabled){display:none}
      }
      .rel-alvo-stats,.rel-filtro{display:flex;gap:5px;flex-wrap:wrap;align-items:center}.rel-alvo-stats span{background:#20182a;border:1px solid #564451;padding:4px 6px;border-radius:6px}
      .rel-alvo-kit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:6px 0 9px}.rel-alvo-kit details,.rel-destino-slot{padding:5px;border:1px solid #665063;border-radius:9px;background:linear-gradient(145deg,#273549f0,#141d30);overflow-wrap:anywhere}
      .rel-alvo-kit summary{cursor:pointer}.rel-alvo-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:6px 0}.rel-destino-slot{display:grid;align-content:start;gap:4px;min-width:0;text-align:center}.rel-destino-slot [data-rel-fparte]{display:grid;justify-items:center;align-content:center;gap:3px;min-width:0}.rel-destino-slot [data-rel-fparte] img{width:clamp(24px,4.3vw,46px)!important;height:clamp(24px,4.3vw,46px)!important}.rel-destino-slot[data-rel-raridade]{border-left:4px solid var(--rel-raridade)}.rel-destino-slot.ativo{outline:1px solid #f0c172;outline-offset:-1px}.rel-slot-raridade{color:var(--rel-raridade);font-weight:700}
      .rel-efeitos-conjunto{margin-top:6px}.rel-efeitos-conjunto summary{cursor:pointer}.rel-conjuntos{margin:8px 0}.rel-conjuntos ul{padding-left:19px;margin:5px 0}.rel-conjuntos li{margin:4px 0}.rel-alvo-acoes{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.rel-filtro{margin:8px 0}.rel-filtro b{min-width:51px;color:#ffe0ae}
      .rel-escolha-equipe button{min-height:42px}.rel-escolha-equipe [data-rel-item] button{min-height:39px}
      @media(orientation:landscape) and (max-width:1450px){.rel-escolha-equipe .rel-picker{padding-right:35px}}
      @media(max-width:620px) and (orientation:portrait){.rel-escolha-equipe{grid-template-columns:1fr}.rel-alvo-portrait{height:clamp(165px,35dvh,300px)}}
      @media(max-height:480px) and (orientation:landscape){
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{height:calc(100dvh - 6px);padding-inline:6px}
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{position:relative}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.modal-head{min-height:36px!important;padding:2px 6px 2px 156px!important;margin-bottom:3px;flex-wrap:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.modal-head h3{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.exp-abas{position:absolute;top:8px;left:8px;width:auto;max-width:none;margin:0;z-index:3;flex-wrap:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.exp-abas button{min-height:30px!important;font-size:11px!important;padding:2px 5px!important}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe) #exp-fechar{width:34px;min-width:34px;height:34px;min-height:34px;padding:0}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe) #exp-recursos{min-width:0}
        .rel-escolha-equipe{grid-template-columns:minmax(185px,1.04fr) minmax(0,1fr);gap:5px}
        .rel-escolha-equipe :is(.rel-alvo,.rel-picker){padding:5px}
        .rel-escolha-equipe .rel-picker{padding-right:30px}
        .rel-alvo-ident{margin-bottom:3px}
        .rel-alvo-portrait{height:clamp(82px,27dvh,142px);margin-bottom:2px;padding:2px 4px}
        .rel-alvo-ident p{margin:2px 0;line-height:1.12}.rel-alvo-ident h3{font-size:14px}
        .rel-alvo-stats{gap:3px}.rel-alvo-stats span{font-size:10px;padding:1px 3px}
        .rel-alvo-kit{font-size:10px;margin:2px 0 4px;gap:3px}.rel-alvo-kit details{padding:2px}
        .rel-alvo-slots{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;margin:3px 0}
        .rel-destino-slot{padding:2px;font-size:9px;gap:2px}.rel-destino-slot [data-rel-fparte]{display:grid;justify-items:center;align-content:center;gap:1px;min-width:0;font-size:9px!important;line-height:1!important;padding:2px!important}
        .rel-destino-slot [data-rel-fparte] img{width:25px!important;height:25px!important}.rel-destino-slot small{line-height:1.1}
        .rel-alvo-acoes{margin:3px 0;gap:3px}.rel-picker-head p{margin:1px 0 3px}.rel-picker-head h3{font-size:14px}
        .rel-formacao{gap:3px;margin:3px 0}
        .rel-forma-arte{height:32px}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-picker-acoes button{font-size:11px!important;min-height:32px;white-space:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-alvo .rel-destino-slot small{font-size:10px!important}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-forma-card{padding:2px;min-height:48px}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-forma-card :is(strong,small,span,b){font-size:10px!important;line-height:1.08}
        .rel-escolher-reserva{margin:2px 0;flex-wrap:nowrap}.rel-escolher-reserva span{white-space:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-escolher-reserva :is(span,select){font-size:11px!important;line-height:1.12}
        .rel-escolher-reserva select{min-height:30px;min-width:0}

        .rel-filtros-compactos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}
        .rel-filtros-compactos label{display:grid;gap:1px;min-width:0}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-filtros-compactos :is(label,span){font-size:11px!important;line-height:1.15}
        .rel-filtros-compactos select{background:#241c30;color:#fff4e5;border:1px solid #8e735d;border-radius:6px;min-height:32px;width:100%;min-width:0;padding:2px}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-alvo :is(h3,h4,p){font-size:13px!important;line-height:1.2}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-alvo :is(label,small,.rel-alvo-stats span){font-size:11px!important;line-height:1.1}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-picker-head :is(h3,p){font-size:12px!important;line-height:1.15}
        #modal-exp .rel-escolha-equipe :is(.rel-filtro,.rel-alvo,.rel-picker-head) button{min-height:32px;padding:2px 4px;font-size:10px}
        #modal-exp .rel-alvo button[data-rel-fparte]{min-height:38px}
        #modal-exp[data-tela="reliquias"] .rel-alvo .rel-melhorar-slot{min-height:26px;padding:1px 2px;font-size:10px!important}
        #modal-exp .rel-alvo-escolha :is(select,button){min-height:30px!important;font-size:11px}
      }
      </style><div class="rel-escolha-equipe">
      <aside class="rel-alvo" data-rel-uid-card="${esc(membro.uid)}">
      <div class="rel-alvo-ident">${st.contextoEquipe ? `<div class="rel-alvo-escolha"><button type="button" class="btn-sec" data-rel-voltar-equipe="1">${st.voltaFichaUid ? '← Ficha' : '← Equipe'}</button></div>` : ''}
      <div class="rel-alvo-nome"><span class="rel-kicker">${emFormacao ? 'Em formação' : 'Reserva'} · Relíquias equipadas</span><h3>${esc(membro.especie)}</h3>${!formacao.includes(membro.uid) ? '<span class="rel-fora-indicador">Fora da formação</span>' : ''}<p>Nv.${ficha.nivel} · F${formaFicha} · T${ficha.tier} · ${ficha.estrelas}★ · ${esc(ficha.classe)} · <img class="rel-elemento-ico" src="${icoEl(elMembro)}" alt="" onerror="this.hidden=true">${esc(nomeElemento(elMembro))}</p>
      <div class="rel-alvo-stats" aria-label="Atributos do Onírico na Mini"><span data-rel-stat="hp">HP ${efetivoMini?.hp.total ?? ficha.hp}</span><span data-rel-stat="atk">ATQ ${efetivoMini?.atk.total ?? ficha.ataque}</span><span data-rel-stat="def">DEF ${efetivoMini?.def.total ?? ficha.defesa}</span><span>VEL base ${ficha.velocidade}</span></div></div></div>
      <div class="rel-alvo-cena">${acoesEquipar}<div class="rel-alvo-portrait">${retrato ? `<img src="${esc(retrato)}"${filtroDe(membro)} alt="${esc(membro.especie)}">` : ''}</div></div>
      <div class="rel-alvo-slots" role="group" aria-label="Relíquias equipadas">${slots}</div>
      <section class="rel-troca-rapida" aria-label="Troca rápida de Oníricos"><span class="rel-kicker">Troca rápida · Oníricos em formação</span>
        <div class="rel-formacao" role="group" aria-label="Oníricos na formação">${cardsFormacao}</div>
        ${selMembros}
      </section>
      <div class="rel-alvo-kit" aria-label="Habilidades">${habilidades}</div>
      ${conjuntoDetalhes}
      ${st.avisoArma?.uid === membro.uid && armas.equipadas[membro.uid] ? `<p data-rel-arma-aviso role="status" tabindex="-1" style="color:#a7f3d0">${esc(st.avisoArma.texto)}</p>` : ''}
      <details class="rel-opcoes"><summary>Mais opções</summary>
        <p id="rel-preset-info">${qtdPreset ? `Conjunto salvo: ${qtdPreset} ${qtdPreset === 1 ? 'relíquia' : 'relíquias'}.` : 'Nenhum conjunto salvo.'}
          ${podeSalvarPreset ? '' : 'Equipe ao menos uma relíquia para salvar.'} A Arma Única não faz parte do conjunto.</p>
        <button type="button" class="btn-sec" data-rel-preset-save="${esc(membro.uid)}" aria-describedby="rel-preset-info" ${podeSalvarPreset ? '' : 'disabled'}>Salvar conjunto</button>
        <button type="button" class="btn-sec" data-rel-preset-load="${esc(membro.uid)}" aria-describedby="rel-preset-info" ${qtdPreset ? '' : 'disabled'}>Aplicar conjunto</button>
        ${st.avisoPreset?.uid === membro.uid ? `<p data-rel-preset-aviso role="status" tabindex="-1" style="color:#fde68a">${esc(st.avisoPreset.texto)}</p>` : ''}
        ${armaHtml}
      </details></aside>
      <section class="rel-picker" aria-label="Bolsa de Relíquias"><div class="rel-picker-head"><div><span class="rel-kicker">Inventário</span><h3>Bolsa de Relíquias</h3><p>Escolha ${st.parte ? `uma peça de <b>${esc(PARTES_RELIQUIA[st.parte]?.nome || st.parte)}</b>` : 'uma relíquia'} para <b>${esc(membro.especie)}</b> · ${rel.bolsa.length}/${rel.capacidade} peças</p></div><div class="rel-picker-acoes">${botaoInvocar}${botaoForja}${botaoCapacidade}${botaoFerramentas}</div></div>
        ${filtrosCompactos}${estadoBolsa}${dica}
        ${areaFerramentas}
        <div class="rel-bolsa-lista">${listaHtml || (rel.bolsa.length
          ? '<p>Nenhuma relíquia corresponde aos filtros.</p>'
          : '<p>Nenhuma relíquia na bolsa.</p>')}</div>
        ${itens.length>limite ? `<button class="btn-sec" data-rel-mais="1">Mostrar mais (${itens.length - limite})</button>` : ''}
        <section class="rel-forja-dica"><h4>Forja Escarlate</h4><p>Use <b>Melhorar</b> ao lado da peça equipada.</p></section>
      </section></div>`;
  }

  return `<div class="bl">${botaoInvocar}${botaoForja}${botaoCapacidade}${dica}${botaoFerramentas}${areaFerramentas}
    ${selMembros}${estadoBolsa}
    ${listaHtml || '<p>Nenhuma relíquia na bolsa.</p>'}
    ${itens.length > limite ? `<button type="button" class="btn-sec" data-rel-mais="1">Mostrar mais (${itens.length - limite})</button>` : ''}
  </div>`;
}

// Duplo clique em Forjar/Reforçar Arma Única: o botão recriado continua
// habilitado (fragmentos cobrem outro reforço) e refocado na mesma posição,
// então o 2º clique consumia fragmentos de novo. Trava curta por espécie.
const travaArmaUnica = criarTravaAcaoRepetida();

export function tratarCliqueReliquias(d, { save, salvar, mostrarToast, render, st, focarItem, getSave, origem }) {
  if (d.relAmpliarBolsa) { abrirExpansaoBolsaReliquias({ save, salvar, render, mostrarToast }); return true; }
  if (d.relInvocarAbrir) {
    abrirInvocacoesReliquias({ save, salvar, mostrarToast, render, st, origem: document.querySelector('#modal-exp [data-rel-invocar-abrir]') });
    return true;
  }
  if (d.relFundir) { abrirFusaoReliquias({ save, salvar, render, getSave }); return true; }
  if (tocarTravaSecundarioReliquia(d, { save, salvar, mostrarToast, render, focarItem })) return true;
  if (d.relToggleFerramentas) {
    st.ferramentasAbertas = !st.ferramentasAbertas;
    render(true);
    document.querySelector('#modal-exp [data-rel-toggle-ferramentas]')?.focus({ preventScroll: true });
    return true;
  }
  if (d.relLimparFiltros) { limparFiltrosBolsaReliquias(st); render(true); return true; }
  if (d.relToggleGuia || d.relToggleFontes) {
    const modal = origem?.closest('#modal-exp');
    const painel = d.relToggleGuia ? 'rel-guia' : 'rel-fontes';
    const chave = d.relToggleGuia ? 'guiaAberto' : 'fontesAberto';
    st[chave] = !st[chave];
    render();
    modal?.querySelector(`[aria-controls="${painel}"]`)?.focus();
    return true;
  }
  if (d.relUid) {
    if (!(save?.idle?.equipe || []).some((m) => m.uid === d.relUid)) return true;
    if (st.uid !== d.relUid) {
      delete st.avisoArma;
      delete st.avisoPreset;
    }
    st.uid = d.relUid;
    st.focoReforco = null;
    // O atalho nasce numa peça visível da Bolsa geral. Preservar seus
    // filtros/página garante que a peça continue visível para receber foco.
    if (d.relMudarOnirico) st.elemento = null;
    const modal = d.relMudarOnirico ? origem?.closest('#modal-exp') : null;
    render(!d.relFoco);
    if (d.relFoco) focarItem?.(d.relFoco);
    else if (modal) {
      const selecionado = [...modal.querySelectorAll('[data-rel-mudar-onirico]')]
        .find((botao) => botao.dataset.relUid === d.relUid);
      selecionado?.focus();
    }
    return true;
  }
  if (d.relFel !== undefined) { st.focoReforco = null; st.elemento = d.relFel || null; st.limite = 0; render(true); return true; }
  if (d.relFparte !== undefined) {
    const modal = origem?.matches('.rel-destino-slot button[data-rel-fparte]') ? origem.closest('#modal-exp') : null;
    st.focoReforco = null;
    st.parte = d.relFparte || null;
    st.limite = 0;
    render(true);
    if (modal) {
      const slot = [...modal.querySelectorAll('.rel-destino-slot button[data-rel-fparte]')]
        .find((botao) => botao.dataset.relFparte === d.relFparte);
      slot?.focus();
    }
    return true;
  }
  if (d.relFrar !== undefined) { st.focoReforco = null; st.raridade = d.relFrar || null; st.limite = 0; render(true); return true; }
  if (d.relMais) {
    const limiteAnterior = Math.max(ABA_RELIQUIAS_TAMANHO, st.limite || 0);
    const modal = origem?.closest('#modal-exp');
    st.limite = limiteAnterior + ABA_RELIQUIAS_TAMANHO;
    render();
    modal?.querySelectorAll('[data-rel-item]')[limiteAnterior]?.focus();
    return true;
  }
  if (d.relEq) {
    const r = equiparReliquia(save, st.uid, d.relEq);
    if (r.ok) {
      salvar();
      // N387: transferência de outro Onírico passa a ser avisada (antes era silenciosa).
      mostrarToast(r.transferidaDe ? `💎 Relíquia equipada! (transferida de ${r.transferidaDe.especie || 'outro Onírico'}.)` : '💎 Relíquia equipada!');
      render();
    }
    else mostrarToast(r.motivo || 'Não foi possível equipar.');
    return true;
  }
  if (d.relMelhorar) {
    const item = save?.idle?.reliquias?.bolsa?.find(x => x.id === d.relMelhorar);
    const uid = d.relMelhorarUid || null;
    if (!item || (uid && save.idle.reliquias.equipadas?.[uid]?.[item.parte] !== item.id)) {
      mostrarToast('Esta relíquia já não está disponível neste espaço.');
      return true;
    }
    abrirForjaReforco(item.id, { save, salvar, render, getSave, uid, origem });
    return true;
  }
  if (d.relDeseqTodas) {
    // Um comando de uma renderização antiga não pode alterar outro Onírico.
    if (d.relDeseqTodas !== st.uid) return true;
    const r = desequiparTodasReliquias(save, st.uid);
    if (r.ok) {
      salvar();
      // N395: "Desequipar tudo" inclui a Arma Única; o toast conta tudo.
      const base = r.quantidade === 1 ? '1 relíquia desequipada.' : `${r.quantidade} relíquias desequipadas.`;
      mostrarToast(r.armaUnica ? `${base} + Arma Única.` : base);
      render();
    } else mostrarToast(r.motivo || 'Não foi possível desequipar.');
    return true;
  }
  if (d.relDeseq) {
    const [uid, parte] = d.relDeseq.split(':');
    const r = desequiparReliquia(save, uid, parte);
    if (r.ok) { salvar(); mostrarToast('Relíquia desequipada.'); render(); }
    else mostrarToast(r.motivo || 'Erro ao desequipar.');
    return true;
  }
  if (d.relRec) {
    const r = equiparReliquiasRecomendadas(save, d.relRec);
    if (r.ok && r.equipadas?.length) {
      salvar();
      // N387: avisar se alguma peça veio de outro Onírico.
      mostrarToast(`✨ ${r.equipadas.length} relíquia(s) recomendada(s) equipada(s)!${r.transferencias?.length ? ` (${r.transferencias.length} transferida(s) de outro(s) Onírico(s).)` : ''}`);
      render();
    }
    else mostrarToast(r.motivo || 'Nenhuma relíquia compatível disponível na bolsa.');
    return true;
  }
  if (d.relPresetSave || d.relPresetLoad) {
    const uid = d.relPresetSave || d.relPresetLoad;
    const modal = origem?.closest('#modal-exp');
    const mostrarResultado = texto => {
      st.avisoPreset = { uid, texto };
      mostrarToast(texto);
      render();
      const detalhes = modal?.querySelector('.rel-opcoes');
      if (detalhes) detalhes.open = true;
      detalhes?.querySelector('[data-rel-preset-aviso]')?.focus();
    };
    if (d.relPresetSave) {
      const r = salvarPredefinicaoReliquias(save, uid, 'padrao');
      if (r.ok) salvar();
      mostrarResultado(r.ok ? '💾 Predefinição salva!' : r.motivo || 'Nenhuma relíquia equipada para salvar.');
      return true;
    }
    if (!contarSlotsPreset(reliquiasDe(save).predefinicoes[uid]?.padrao)) {
      mostrarResultado('Nenhum conjunto salvo para aplicar.');
      return true;
    }
    const r = aplicarPredefinicaoReliquias(save, uid, 'padrao');
    // N270: slots fora do preset foram des-equipados; N387: transferências avisadas.
    const extras = [
      ...(r.desequipadas?.length ? [`${r.desequipadas.length} extra(s) desequipada(s)`] : []),
      ...(r.transferencias?.length ? [`${r.transferencias.length} transferida(s) de outro(s) Onírico(s).`] : []),
    ];
    const sufixo = extras.length ? ` (${extras.join(' · ')})` : '';
    if (r.ok || r.equipadas?.length) salvar();
    if (r.ok) {
      mostrarResultado(`📥 Predefinição aplicada!${sufixo}`);
    } else if (r.equipadas?.length) {
      const total = r.equipadas.length + (r.falhas?.length || 0);
      mostrarResultado(`📥 Predefinição aplicada parcialmente: ${r.equipadas.length} de ${total} relíquia(s) equipada(s).${sufixo}`);
    } else {
      mostrarResultado(r.motivo || 'Nenhuma predefinição salva.');
    }
    return true;
  }
  if (d.relTrancar) {
    const item = reliquiasDe(save).bolsa.find((x) => x.id === d.relTrancar);
    if (item) {
      trancarReliquia(save, item.id, !item.trancada);
      salvar();
      render();
    }
    return true;
  }
  if (d.relDesm) {
    const item = save?.idle?.reliquias?.bolsa?.find(x => x.id === d.relDesm);
    if (!item || origem?.disabled) return true;
    confirmarDesmontagemReliquia(item, {
      origem,
      validarPartida: () => !getSave || getSave() === save,
      desmontar: () => desmontarReliquia(save, item.id),
      aoDesmontar: r => { salvar(); mostrarToast(`🗑️ Desmontada! +${r.ouroGanho || 0} ouro.`); render(); },
    });
    return true;
  }
  if (d.relCriarArma || d.relRefArma) {
    if (!travaArmaUnica(`arma:${d.relCriarArma || d.relRefArma}`)) return true;
    const criar = Boolean(d.relCriarArma);
    const modal = origem?.closest('#modal-exp');
    const r = criar ? criarArmaUnica(save, d.relCriarArma) : reforcarArmaUnica(save, d.relRefArma);
    const texto = r.ok
      ? criar ? '⚔️ Arma Única forjada!' : `⬆️ Arma Única reforçada para +${r.reforco}!`
      : r.motivo || 'Fragmentos insuficientes.';
    if (r.ok) { salvar(); render(); }
    const opcoes = modal?.querySelector('details.rel-opcoes');
    const aviso = opcoes?.querySelector('[data-rel-arma-oficina-aviso]');
    if (aviso) {
      opcoes.open = true;
      aviso.hidden = false;
      aviso.textContent = texto;
      const continuar = r.ok && !criar && opcoes.querySelector('[data-rel-ref-arma]:not(:disabled)');
      (continuar || aviso).focus();
    } else mostrarToast(texto);
    return true;
  }
  if (d.relEqArma) {
    const [uid, esp] = d.relEqArma.split(':');
    const r = equiparArmaUnica(save, uid, esp);
    if (r.ok) {
      salvar();
      const antes = r.desequipadaDe && [...(save.idle.equipe || []), ...(Array.isArray(save.idle.banco) ? save.idle.banco : [])]
        .find(m => m?.uid === r.desequipadaDe);
      const texto = r.desequipadaDe ? `⚔️ Arma Única transferida de ${antes?.especie || 'outro Onírico'}.` : '⚔️ Arma Única equipada!';
      st.avisoArma = { uid, texto };
      mostrarToast(texto);
      const modal = origem?.closest('#modal-exp');
      render();
      modal?.querySelector('[data-rel-arma-aviso]')?.focus();
    }
    else mostrarToast(r.motivo || 'Não foi possível equipar.');
    return true;
  }
  return false;
}
