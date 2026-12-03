import { LOTES_REFORCO, planoReforco, reforcarReliquiaLote } from './regiao1-reforco-lote.js';
import { exibirReforcoReliquia } from './regiao1-reforco-lote-ui.js';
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
  armaUnicaDaLinhagem,
  criarArmaUnica,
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
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { formacaoDe } from './regiao1-exp-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icoEl = (el) => `../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${el === 'sombra' ? 'trevas' : el}.png`;
const IMG = (p) => `../../../${p}`;

const ICO_PARTE = { coroa: '👑', amuleto: '📿', anel: '💍', talisma: '🔮' };
const IMG_LOOT = '../../../assets/confusion/interface/feedback-rodada/icones-loot';
function iconeReliquia(parte, raridade) {
  const p = Object.hasOwn(ICO_PARTE, parte) ? parte : null;
  if (!p) return '💎';
  const r = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'].includes(raridade) ? raridade : null;
  const caminho = r ? `${IMG_LOOT}/raridades/${p}-${r}.png` : `${IMG_LOOT}/${p}-base.png`;
  return `<img src="${caminho}" alt="" style="width:24px;height:24px;object-fit:contain;vertical-align:middle" onerror="this.replaceWith(document.createTextNode('${ICO_PARTE[p]}'))">`;
}
function iconeEssencia(tamanho) {
  return `<img src="${IMG_LOOT}/essencia-${tamanho}.png" alt="" style="width:24px;height:24px;object-fit:contain;vertical-align:middle" onerror="this.style.display='none'">`;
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
const elementoMembro = (m) => m?.elemento || ELEMENTO_DA_ESPECIE[m?.especie] || 'neutro';

const NOME_RAR = {
  comum: 'Comum',
  incomum: 'Incomum',
  rara: 'Rara',
  epica: 'Épica',
  lendaria: 'Lendária',
  mitica: 'Mítica',
};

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
  const fmt = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  if (String(attr).endsWith('_flat') || attr === 'velocidade') return `${rot} +${fmt(val)}`;
  return `${rot} +${fmt(val * 100)}%`;
}

function descreverEfeitoConjunto(id, pecas, efeito) {
  if (id === 'cacador') {
    if (pecas === 4) return '+30% XP e ouro na Mini, antes da média da formação. O drop raro não está disponível na Mini.';
    return '+15% XP e ouro na Mini, antes da média da formação.';
  }
  return efeito.desc;
}

function blocoConjuntosReliquias(save, uid, inventario, equipadas) {
  const porId = new Map(inventario.map((it) => [it.id, it]));
  const quantidades = {};
  for (const id of Object.values(equipadas)) {
    const conjunto = porId.get(id)?.conjunto;
    if (conjunto) quantidades[conjunto] = (quantidades[conjunto] || 0) + 1;
  }
  const ativos = new Map(conjuntosAtivosDoOnirico(save, uid).map((c) => [c.conjunto, c.pecas]));
  const linhas = Object.entries(quantidades).flatMap(([id, quantidade]) => {
    const def = CONJUNTOS_RELIQUIAS[id];
    if (!def) return [];
    return [[2, def.pecas2], [4, def.pecas4]].filter(([, e]) => e).map(([pecas, efeito]) => {
      const estado = ativos.get(id) === pecas ? 'Ativo' : ativos.has(id) && quantidade >= pecas ? 'Substituído por 4 peças' : 'Inativo';
      return `<li><b>${esc(def.nome)} · bônus de ${pecas} peças · ${esc(estado)}</b><br>${quantidade} equipada(s). ${esc(descreverEfeitoConjunto(id, pecas, efeito))}</li>`;
    });
  }).join('');
  return linhas ? `<div class="rel-conjuntos" aria-label="Bônus dos conjuntos"><h4>Bônus dos conjuntos</h4><ul>${linhas}</ul></div>` : '';
}

function corRar(r) {
  return COR_RAR[String(r || '').toLowerCase()] || '#cbd5e1';
}

function renderListaFontes(fontes) {
  return (fontes || []).map((f) => `• <b style="color:#fff3e7">${esc(f.modo)}</b> — ${esc(f.local)}: ${esc(f.detalhe)}`).join('<br>');
}

function painelComoFuncionaHtml() {
  const topicos = Array.isArray(GUIA_SISTEMA_RELIQUIAS?.topicos) ? GUIA_SISTEMA_RELIQUIAS.topicos : [];
  return `<div class="bl" style="border:1.5px solid rgba(253,230,138,.48);background:linear-gradient(180deg,rgba(32,19,48,.96),rgba(14,9,24,.98))">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
      <b style="color:#fde68a;font-size:13px">📖 ${esc(GUIA_SISTEMA_RELIQUIAS?.titulo || 'Como funcionam as Relíquias e a Arma Única')}</b>
      <button class="btn-sec" data-rel-toggle-guia="1" style="padding:2px 8px;font-size:11px">Fechar</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;font-size:11.5px;color:#f1e7dd;line-height:1.45">
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">1. 4 Relíquias + 1 Arma Única</b><br>
        ${esc(topicos[0] || 'Cada Onírico equipa 4 Relíquias (Coroa, Amuleto, Anel, Talismã) do mesmo elemento + 1 Arma Única exclusiva.')}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">2. Conjuntos (2 e 4 peças) e Reforço</b><br>
        ${esc(topicos.slice(1, 3).join(' '))}
      </div>
      <div style="background:rgba(10,6,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 9px">
        <b style="color:#fff3e7">3. Arma Única e Farm Livre</b><br>
        ${esc(topicos.slice(3).join(' '))}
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
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;font-size:11.5px;color:#f1e7dd;line-height:1.45">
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
          <div style="background:rgba(10,6,20,.85);border:1px solid rgba(203,213,225,.28);border-radius:8px;padding:6px;text-align:center">
            <div style="font-size:10.5px;color:#f1e7dd">${iconeEssencia('menor')} Menor</div>
            <div style="font-size:16px;font-weight:800;color:#fff3e7">${s.menor}</div>
          </div>
          <div style="background:rgba(10,6,20,.85);border:1px solid rgba(56,189,248,.38);border-radius:8px;padding:6px;text-align:center">
            <div style="font-size:10.5px;color:#7dd3fc">${iconeEssencia('media')} Média</div>
            <div style="font-size:16px;font-weight:800;color:#fff3e7">${s.media}</div>
          </div>
          <div style="background:rgba(10,6,20,.85);border:1px solid rgba(253,224,71,.45);border-radius:8px;padding:6px;text-align:center">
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
      <div style="font-size:12px;color:#fff3e7;line-height:1.45"><b style="color:#fde68a">💠 Essências Elementais</b> são usadas para despertar e evoluir seus Oníricos. Cada par de elementos tem sua própria Torre Elemental.</div>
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
  const contexto = Boolean(membro);
  const filtroElemento = contexto ? (st.elemento || (st.contextoEquipe ? elMembro : 'todos')) : null;
  const alvosPorElemento = new Map();
  for (const m of col) {
    const el = elementoMembro(m);
    if (m?.uid && !alvosPorElemento.has(el)) alvosPorElemento.set(el, m);
  }
  const foraDaFormacao = col.filter((m) => m?.uid && !formacao.includes(m.uid));
  const selMembros = contexto ? `<label class="rel-escolher-reserva"><span>Fora da formação</span>
    <select data-rel-alvo aria-label="Escolher Onírico fora da formação" ${foraDaFormacao.length ? '' : 'disabled'}>
      <option value="" ${formacao.includes(st.uid) ? 'selected' : ''} disabled>${foraDaFormacao.length ? 'Escolher reserva' : 'Nenhuma reserva'}</option>
      ${foraDaFormacao.map((m) => `<option value="${esc(m.uid)}" ${m.uid === st.uid ? 'selected' : ''}>${esc(m.especie)} · ${esc(nomeElemento(elementoMembro(m)))} · Nv.${Number(m.nivel) || 1} · T${Number(m.tier) || 1}</option>`).join('')}
    </select></label>` : '<p class="mut">Você ainda não tem Oníricos para equipar.</p>';
  const retratoDe = (m) => {
    if (!m) return '';
    const frontal = arteDoOnirico?.(m);
    const caminho = frontal || m.arte || arteDoIndividuo(m);
    return frontal || (caminho ? IMG(caminho) : '');
  };

  let armaHtml = '';
  if (membro) {
    const armaDef = armaUnicaDaLinhagem(membro.especie);
    const armaKey = armaDef?.linhagem;
    const armaPos = armaKey ? armas.criadas?.[armaKey] : null;
    const frags = armaKey ? (armas.fragmentos?.[armaKey] || 0) : 0;
    const armaEquipada = armas.equipadas?.[membro.uid] === armaKey;
    armaHtml = armaDef ? `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:linear-gradient(135deg,rgba(44,24,62,.88),rgba(16,10,28,.95));border:1.5px solid ${armaEquipada ? '#fde047' : 'rgba(243,194,122,.38)'};display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px">
      <div>
        <b style="color:#fde68a">⚔️ Arma Única (5º espaço exclusivo):</b> <b style="color:#fff3e7">${esc(armaDef.nome)}</b> ${armaPos ? `<span class="tag">+${armaPos.reforco || 0}</span>` : '<span style="color:#f1e7dd">(não forjada)</span>'}
        <div style="font-size:11px;color:#f1e7dd;margin-top:2px">Fragmentos: <b style="color:#fff3e7">${frags}/10</b> · Obtidos nas Torres Únicas</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${!armaPos ? `<button class="btn-pri" data-rel-criar-arma="${esc(membro.especie)}" ${frags >= 10 ? '' : 'disabled'}>🔨 Forjar (10 frags)</button>` : `
          <button class="btn-sec" data-rel-ref-arma="${esc(membro.especie)}">⬆️ Reforçar</button>
          <button class="btn-pri" data-rel-eq-arma="${esc(membro.uid)}:${esc(membro.especie)}" ${armaEquipada ? 'disabled' : ''}>${armaEquipada ? '✓ Equipada' : 'Equipar Arma'}</button>
        `}
      </div>
    </div>` : '';

  }

  const filtrosParte = [['', 'Todas'], ...Object.values(PARTES_RELIQUIA).map((p) => [p.id, `${ICO_PARTE[p.id] || ''} ${p.nome}`.trim()])]
    .map(([v, rot]) => `<button class="${(st.parte || '') === v ? 'btn-pri' : 'btn-sec'}" data-rel-fparte="${esc(v)}" style="padding:3px 7px;font-size:11px">${esc(rot)}</button>`).join('');
  const filtrosRar = [['', 'Todas'], ...RARIDADES_ORDEM.map((r) => [r, NOME_RAR[r] || r])]
    .map(([v, rot]) => `<button class="${(st.raridade || '') === v ? 'btn-pri' : 'btn-sec'}" data-rel-frar="${esc(v)}" style="padding:3px 7px;font-size:11px">${esc(rot)}</button>`).join('');

  const equipadasPorId = new Map();
  for (const [uid, slots] of Object.entries(rel.equipadas || {})) {
    for (const rid of Object.values(slots || {})) if (rid) equipadasPorId.set(rid, uid);
  }

  const itens = filtrarReliquias(save, {
    ...(st.parte ? { parte: st.parte } : {}),
    ...(filtroElemento && filtroElemento !== 'todos' ? { elemento: filtroElemento } : {}),
    ...(st.raridade ? { raridade: st.raridade } : {}),
  }).reverse(); // Mais recentes primeiro, inclusive o último drop da Campanha Mini.
  const limite = Math.max(ABA_RELIQUIAS_TAMANHO, st.limite || 0);

  const listaHtml = itens.slice(0, limite).map((it) => {
    const acoesReforco = LOTES_REFORCO.map(n => {
      const plano = planoReforco(save, it.id, n);
      return `<button type="button" class="btn-sec" ${n === 1 ? 'data-rel-ref' : 'data-rel-ref-lote'}="${esc(it.id)}" data-rel-ref-qtd="${n}" ${plano.ouro == null ? 'disabled' : ''} title="${esc(plano.motivo || 'Fortalecer relíquia')}">+${n}${plano.ouro == null ? '' : ` · ${plano.ouro.toLocaleString('pt-BR')} ouro`}</button>`;
    }).join('');
    const defConjunto = CONJUNTOS_RELIQUIAS[it.conjunto];
    const efeitosConjunto = [[2, defConjunto?.pecas2], [4, defConjunto?.pecas4]]
      .filter(([, e]) => e)
      .map(([pecas, efeito]) => `<div><b>${pecas} peças:</b> ${esc(descreverEfeitoConjunto(it.conjunto, pecas, efeito))}</div>`).join('');
    const donoUid = equipadasPorId.get(it.id) || null;
    const equipadaNoAtual = Boolean(membro && donoUid === membro.uid);
    const podeEq = Boolean(membro && it.elemento === elMembro && !equipadaNoAtual);
    const precisaOutro = Boolean(membro && it.elemento !== elMembro);
    const alvoCompativel = precisaOutro ? alvosPorElemento.get(it.elemento) : null;
    const infoElemento = precisaOutro
      ? `<div data-rel-requer-elemento="${esc(it.elemento)}" style="color:#ffe1ac;font-weight:700;margin-top:4px">Só equipa em Oníricos de ${esc(nomeElemento(it.elemento))}.${alvoCompativel ? '' : ' Nenhum compatível na sua coleção.'}</div>`
      : '';
    const secs = (it.secundarios || []).map((s) => `${s.trancado === true ? '🔒 ' : ''}${fmtAttr(s.attr, s.valor)}`).join(' · ');
    const cor = corRar(it.raridade);
    return `<div data-rel-item="${esc(it.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;margin-top:6px;border-radius:9px;background:rgba(12,8,24,.86);border:1px solid rgba(255,255,255,.14);border-left:4px solid ${cor};flex-wrap:wrap">
      <div style="font-size:11.5px;min-width:180px;flex:1">
        <b style="color:#fff3e7">${iconeReliquia(it.parte, it.raridade)} ${esc(PARTES_RELIQUIA[it.parte]?.nome || it.parte)} +${it.reforco || 0}</b>
        · <span class="tag" style="color:${cor};border-color:${cor}">${esc(NOME_RAR[it.raridade] || it.raridade)}</span>
        · <span class="tag">${esc(NOME_ELEMENTO[it.elemento] || it.elemento)}</span>
        · <span style="color:#f1e7dd">${esc(CONJUNTOS_RELIQUIAS[it.conjunto]?.nome || it.conjunto)}</span>${donoUid ? ` · <span style="color:#4ade80;font-weight:700">✓ ${contexto && !equipadaNoAtual ? esc(col.find((m) => m.uid === donoUid)?.especie || 'Outro Onírico') : 'Equipada'}</span>` : ''}
        <div style="color:#fde68a;font-weight:700;margin-top:3px">${esc(fmtAttr(it.principal?.attr, valorPrincipalReliquia(it)))}${secs ? ` <span style="color:#f1e7dd;font-weight:400">| ${esc(secs)}</span>` : ''}</div>
        ${infoElemento}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${alvoCompativel && !st.contextoEquipe ? `<button class="btn-sec" data-rel-uid="${esc(alvoCompativel.uid)}" data-rel-foco="${esc(it.id)}">Selecionar ${esc(alvoCompativel.especie)}</button>` : ''}
        <button class="btn-pri" data-rel-eq="${esc(it.id)}" ${podeEq ? '' : 'disabled'} title="${equipadaNoAtual ? 'Já equipada neste Onírico' : podeEq ? 'Equipar no Onírico selecionado' : 'Só equipa em Onírico do mesmo elemento'}">${equipadaNoAtual ? '✓ Equipada' : contexto && donoUid && podeEq ? 'Transferir' : 'Equipar'}</button>
        <div role="group" aria-label="Fortalecer relíquia">${acoesReforco}</div>
        <button class="btn-sec" data-rel-trancar="${esc(it.id)}">${it.trancada ? '🔒' : '🔓'}</button>
        <button class="btn-sec" data-rel-desm="${esc(it.id)}" ${it.trancada || donoUid ? 'disabled' : ''}>🗑️</button>
      </div>
      ${renderTravasSecundariosReliquia(save, it, fmtAttr)}
      ${efeitosConjunto ? `<details class="rel-efeitos-conjunto"><summary>Bônus de ${esc(defConjunto.nome)}</summary>${efeitosConjunto}</details>` : ''}
    </div>`;
  }).join('');

  const ferramentasAbertas = Boolean(st.ferramentasAbertas);
  const ferramentas = !st.contextoEquipe && ferramentasAbertas ? `<div class="bl">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <b style="color:#fde68a">💎 Bolsa de Relíquias (${rel.bolsa.length}/${rel.capacidade}) · Moedas de Calabouço: ${Math.max(0, Number(save.idle?.calaboucos?.moedas) || 0)}</b>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="btn-sec" data-rel-fundir="1">Fundir relíquias</button>
        <button class="${st.guiaAberto ? 'btn-pri' : 'btn-sec'}" data-rel-toggle-guia="1" style="padding:4px 9px;font-size:11px">📖 Como funciona</button>
        <button class="${st.fontesAberto ? 'btn-pri' : 'btn-sec'}" data-rel-toggle-fontes="1" style="padding:4px 9px;font-size:11px">🗺️ Onde conseguir</button>
      </div>
    </div>
  </div>
  ${st.guiaAberto ? painelComoFuncionaHtml() : ''}
  ${st.fontesAberto ? painelOndeConseguirHtml(elMembro) : ''}` : '';

  const botaoInvocar = '<button type="button" class="btn-pri" data-rel-invocar-abrir="1">Invocar relíquias</button>';
  const botaoFerramentas = !st.contextoEquipe ? `<button type="button" class="btn-sec rel-abrir-ferramentas" data-rel-toggle-ferramentas="1" aria-expanded="${ferramentasAbertas}" aria-controls="rel-ferramentas">Forja e guia ${ferramentasAbertas ? '▴' : '▾'}</button>` : '';
  const dica = tutorialHtml ? `<details class="rel-dica"><summary>Dica: Relíquias e conjuntos</summary>${tutorialHtml}</details>` : '';
  const areaFerramentas = !st.contextoEquipe ? `<div id="rel-ferramentas" ${ferramentasAbertas ? '' : 'hidden'}>${ferramentas}</div>` : '';

  if (contexto) {
    const ficha = fichaOnirico(membro, save);
    const retrato = retratoDe(membro);
    const cardsFormacao = formacao.map((uid, vaga) => {
      const o = col.find((m) => uid && m.uid === uid);
      if (!o) return `<div class="rel-forma-card rel-forma-vazio" data-rel-vaga-vazia="${vaga + 1}"><b>${vaga + 1}</b><span>Vaga vazia</span></div>`;
      const arte = retratoDe(o);
      const resumo = `Nv.${Number(o.nivel) || 1} · T${Number(o.tier) || 1} · ${nomeElemento(elementoMembro(o))}`;
      return `<button type="button" class="rel-forma-card" data-rel-uid="${esc(uid)}" data-rel-mudar-onirico="1" data-rel-formacao-vaga="${vaga + 1}" aria-pressed="${uid === membro.uid}" aria-label="Vaga ${vaga + 1} · ${esc(o.especie)} · ${esc(resumo)}">
        <b class="rel-forma-vaga" aria-hidden="true">${vaga + 1}</b>
        <span class="rel-forma-arte">${arte ? `<img src="${esc(arte)}" alt="" decoding="async">` : ''}</span>
        <strong>${esc(o.especie)}</strong><small>${esc(resumo)}</small></button>`;
    }).join('');
    const es = [...new Set([elMembro, ...rel.bolsa.map((item) => item.elemento)].filter(Boolean))];
    const botoesEl = [['todos', 'Todos'], ...es.map((el) => [el, nomeElemento(el)])].map(([el,nome]) =>
      `<button type="button" class="${filtroElemento === el ? 'btn-pri' : 'btn-sec'}" data-rel-fel="${esc(el)}" aria-pressed="${filtroElemento === el}">${esc(nome)}</button>`).join('');
    const opcaoFiltro = (escolha, [valor, nome]) => `<option value="${esc(valor)}" ${escolha === valor ? 'selected' : ''}>${esc(nome)}</option>`;
    const selectFiltro = (chave, nome, atual, opcoes) => `<label><span>${nome}</span><select aria-label="${nome}" data-rel-filtro="${chave}">${opcoes.map((o) => opcaoFiltro(atual, o)).join('')}</select></label>`;
    const filtrosCompactos = `<div class="rel-filtros-compactos">${selectFiltro('relFparte', 'Parte', st.parte || '', [['','Todas'], ...Object.values(PARTES_RELIQUIA).map((p)=>[p.id,p.nome])])}${selectFiltro('relFel', 'Elemento', filtroElemento, [['todos','Todos'],...es.map((el)=>[el,nomeElemento(el)])])}${selectFiltro('relFrar', 'Raridade', st.raridade || '', [['','Todas'],...RARIDADES_ORDEM.map((r)=>[r,NOME_RAR[r] || r])])}</div>`;
    const equipadasDoMembro = rel.equipadas[membro.uid] || {};
    const temEquipadas = Object.keys(PARTES_RELIQUIA).some((parte) => Boolean(equipadasDoMembro[parte]));
    const conjuntoDetalhes = blocoConjuntosReliquias(save, membro.uid, rel.bolsa, equipadasDoMembro);
    const slots = Object.values(PARTES_RELIQUIA).map((p) => {
      const atual = rel.bolsa.find((item) => item.id === equipadasDoMembro[p.id]);
      const foco = st.parte === p.id;
      return `<div class="rel-destino-slot ${foco ? 'ativo' : ''}"><button type="button" class="${foco ? 'btn-pri' : 'btn-sec'}" data-rel-fparte="${esc(p.id)}" aria-pressed="${foco}">${iconeReliquia(p.id, atual?.raridade)} ${esc(p.nome)}${foco ? '<span class="rel-slot-ativo-label"> · Ativa</span>' : ''}</button><small>${atual ? esc(`${NOME_RAR[atual.raridade] || atual.raridade} +${atual.reforco || 0} · ${fmtAttr(atual.principal?.attr, valorPrincipalReliquia(atual))}`) : 'Vazia'}</small>${atual ? `<button type="button" class="btn-sec rel-melhorar-slot" data-rel-melhorar="${esc(atual.id)}" aria-label="Melhorar ${esc(p.nome)}">Melhorar</button>` : ''}${atual && foco ? `<button class="btn-sec" data-rel-deseq="${esc(membro.uid)}:${esc(p.id)}">Tirar</button>` : ''}</div>`;
    }).join('');
    const habilidades = ficha.habilidades.map((h) => `<details><summary>${esc(h.icone)} ${esc(h.nome)}</summary><small>Recarga: ${h.recarga} turno(s)${h.efeitos.length ? ` · ${h.efeitos.map((e) => esc(e.nome)).join(' · ')}` : ''}</small></details>`).join('');
    return `<style>
      .rel-escolha-equipe{display:grid;grid-template-columns:minmax(230px,.92fr) minmax(0,1.35fr);gap:12px;align-items:start;color:#fff1e5}
      .rel-formacao{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:5px 0;min-width:0}
      .rel-forma-card{position:relative;min-width:0;display:grid;justify-items:center;gap:1px;align-content:center;text-align:center;padding:4px;border:1px solid #755d69;border-radius:8px;color:#fff4e9;background:radial-gradient(ellipse at 48% 20%,#48415d,#1b1525 80%)}
      .rel-forma-card[aria-pressed="true"]{border:2px solid #ffcf83;box-shadow:inset 0 0 12px #e5ad5540}
      .rel-forma-card strong,.rel-forma-card small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .rel-forma-card small{color:#e6cbbb}.rel-forma-vaga{position:absolute;left:4px;top:3px;background:#20172bcc;border-radius:3px;padding:0 4px;z-index:1}
      .rel-forma-arte{display:block;width:100%;height:clamp(40px,6vw,80px)}.rel-forma-arte img{display:block;width:100%;height:100%;object-fit:contain}
      .rel-forma-vazio{opacity:.75;border-style:dashed;justify-content:center;align-content:center;min-height:50px}
      .rel-escolher-reserva{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font-size:12px;margin:4px 0}
      .rel-escolher-reserva select{max-width:100%;color:#fff4e5;background:#241c30;border:1px solid #8e735d;border-radius:6px;min-height:34px;padding:3px}
      .rel-fora-indicador{color:#ffe099;font-weight:700;font-size:12px}
      .rel-filtros-compactos{display:none}.rel-dica{margin:3px 0 5px}.rel-dica summary{cursor:pointer}
      .rel-picker-head{display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:5px 8px}.rel-picker-head>div{min-width:0}.rel-picker-acoes{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
      #rel-ferramentas:not([hidden]){display:grid;gap:6px;margin:5px 0 10px}.rel-abrir-ferramentas{flex-shrink:0}
      @media(orientation:landscape){
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{width:min(98vw,1400px)!important;max-width:none!important;height:min(96dvh,1000px);padding-bottom:6px}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>:is(.modal-head,.exp-abas,.exp-corpo){max-width:none}
        #modal-exp[data-tela="reliquias"] .exp-corpo:has(.rel-escolha-equipe){display:flex;flex-direction:column;overflow:hidden;min-height:0;padding-bottom:0}
        .rel-escolha-equipe{flex:1 1 auto;min-height:0;align-items:stretch}
        .rel-escolha-equipe .rel-alvo,.rel-escolha-equipe .rel-picker{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin}
      }
      .rel-escolha-equipe :is(aside,section){min-width:0;background:linear-gradient(150deg,#302437f2,#1c1728fa);border:1px solid #987755;border-radius:14px;padding:12px}
      .rel-escolha-equipe h3,.rel-escolha-equipe h4{margin:0;color:#ffe2b0}.rel-escolha-equipe p{margin:5px 0 9px}
      .rel-alvo-portrait{display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse,#62445977,#120e1b 80%);border:1px solid #725641;border-radius:10px;margin:8px 0;height:clamp(110px,30dvh,240px);overflow:hidden}
      .rel-alvo-portrait img{display:block;width:100%;height:100%;object-fit:contain}
      .rel-alvo-stats,.rel-filtro{display:flex;gap:5px;flex-wrap:wrap;align-items:center}.rel-alvo-stats span{background:#20182a;border:1px solid #564451;padding:4px 6px;border-radius:6px}
      .rel-alvo-kit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:6px 0 9px}.rel-alvo-kit details,.rel-destino-slot{padding:5px;border:1px solid #665063;border-radius:7px;background:#181523;overflow-wrap:anywhere}
      .rel-alvo-kit summary{cursor:pointer}.rel-alvo-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:6px 0}.rel-destino-slot{display:grid;gap:4px}.rel-destino-slot.ativo{border-color:#f0c172}
      .rel-efeitos-conjunto{margin-top:6px}.rel-efeitos-conjunto summary{cursor:pointer}.rel-conjuntos{margin:8px 0}.rel-conjuntos ul{padding-left:19px;margin:5px 0}.rel-conjuntos li{margin:4px 0}.rel-alvo-acoes{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.rel-filtro{margin:8px 0}.rel-filtro b{min-width:51px;color:#ffe0ae}
      .rel-escolha-equipe button{min-height:42px}.rel-escolha-equipe [data-rel-item] button{min-height:39px}
      @media(orientation:landscape) and (max-width:1450px){.rel-escolha-equipe .rel-picker{padding-right:35px}}
      @media(max-width:620px) and (orientation:portrait){.rel-escolha-equipe{grid-template-columns:1fr}.rel-alvo-portrait{height:115px}}
      @media(max-height:480px) and (orientation:landscape){
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{height:calc(100dvh - 6px);padding-inline:6px}
        #modal-exp[data-tela="reliquias"]:has(.rel-escolha-equipe)>.exp-card{position:relative}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.modal-head{min-height:36px!important;padding:2px 6px 2px 156px!important;margin-bottom:3px;flex-wrap:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.modal-head h3{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.exp-abas{position:absolute;top:8px;left:8px;width:auto;max-width:none;margin:0;z-index:3;flex-wrap:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe)>.exp-abas button{min-height:30px!important;font-size:11px!important;padding:2px 5px!important}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe) #exp-fechar{width:34px;min-width:34px;height:34px;min-height:34px;padding:0}
        #modal-exp[data-tela="reliquias"] .exp-card:has(.rel-escolha-equipe) #exp-recursos{min-width:0}
        .rel-escolha-equipe{grid-template-columns:minmax(185px,.9fr) minmax(0,1.2fr);gap:5px}
        .rel-escolha-equipe :is(.rel-alvo,.rel-picker){padding:5px}
        .rel-escolha-equipe .rel-picker{padding-right:30px}
        .rel-alvo-ident{display:grid;grid-template-columns:minmax(55px,.6fr) minmax(0,1.4fr);gap:3px 5px;align-items:center;margin-bottom:3px}
        .rel-alvo-escolha{grid-column:1/-1}.rel-alvo-ident .rel-alvo-portrait{margin:0;height:58px;border-radius:6px}
        .rel-alvo-ident p{margin:2px 0;line-height:1.12}.rel-alvo-ident h3{font-size:14px}
        .rel-alvo-stats{gap:3px}.rel-alvo-stats span{font-size:10px;padding:1px 3px}
        .rel-alvo-kit{font-size:10px;margin:2px 0 4px;gap:3px}.rel-alvo-kit details{padding:2px}
        .rel-alvo-slots{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;margin:3px 0}
        .rel-destino-slot{padding:2px;font-size:9px;gap:2px}.rel-destino-slot [data-rel-fparte]{display:grid;justify-items:center;align-content:center;gap:1px;min-width:0;font-size:9px!important;line-height:1!important;padding:2px!important}
        .rel-destino-slot [data-rel-fparte] img{width:21px!important;height:21px!important}.rel-destino-slot small{line-height:1.1}
        .rel-alvo-acoes{margin:3px 0;gap:3px}.rel-picker-head p{margin:1px 0 3px}.rel-picker-head h3{font-size:14px}
        .rel-formacao{gap:3px;margin:3px 0}
        .rel-forma-arte{height:40px}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-forma-card{padding:2px;min-height:48px}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-forma-card :is(strong,small,span,b){font-size:10px!important;line-height:1.08}
        .rel-escolher-reserva{margin:2px 0;flex-wrap:nowrap}.rel-escolher-reserva span{white-space:nowrap}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-escolher-reserva :is(span,select){font-size:11px!important;line-height:1.12}
        .rel-escolher-reserva select{min-height:30px;min-width:0}
        .rel-filtros-visuais{display:none}
        .rel-filtros-compactos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}
        .rel-filtros-compactos label{display:grid;gap:1px;min-width:0}
        #modal-exp[data-tela="reliquias"] .exp-corpo .rel-filtros-compactos :is(label,span){font-size:11px!important;line-height:1.15}
        .rel-filtros-compactos select{background:#241c30;color:#fff4e5;border:1px solid #8e735d;border-radius:6px;min-height:32px;width:100%;min-width:0;padding:2px}
        .rel-slot-ativo-label{display:none}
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
      <div class="rel-alvo-portrait">${retrato ? `<img src="${esc(retrato)}" alt="${esc(membro.especie)}">` : ''}</div>
      <div><h3>${esc(membro.especie)}</h3>${!formacao.includes(membro.uid) ? '<span class="rel-fora-indicador">Fora da formação</span>' : ''}<p>Nv.${ficha.nivel} · T${ficha.tier} · ${ficha.estrelas}★ · ${esc(ficha.classe)} · ${esc(nomeElemento(elMembro))}</p>
      <div class="rel-alvo-stats"><span>HP ${ficha.hp}</span><span>ATQ ${ficha.ataque}</span><span>DEF ${ficha.defesa}</span><span>VEL ${ficha.velocidade}</span></div></div></div>
      <h4>Relíquias equipadas</h4><div class="rel-alvo-slots">${slots}</div><div class="rel-alvo-acoes"><button type="button" class="btn-pri" data-rel-rec="${esc(membro.uid)}" title="Prioriza raridade, atributos, reforço e, em empate, o conjunto da classe">Auto equipar</button><button type="button" class="btn-sec" data-rel-deseq-todas="${esc(membro.uid)}" ${temEquipadas ? '' : 'disabled'}>Desequipar tudo</button></div>
      <div class="rel-alvo-kit" aria-label="Habilidades">${habilidades}</div>
      ${conjuntoDetalhes}
      <details class="rel-opcoes"><summary>Mais opções</summary><button class="btn-sec" data-rel-preset-save="${esc(membro.uid)}">Salvar conjunto</button>
      <button class="btn-sec" data-rel-preset-load="${esc(membro.uid)}">Aplicar conjunto</button>${armaHtml}</details></aside>
      <section class="rel-picker" aria-label="Bolsa de Relíquias"><div class="rel-picker-head"><div><h3>Bolsa de Relíquias</h3><p><b>${esc(PARTES_RELIQUIA[st.parte]?.nome || 'Todas as partes')}</b> para ${esc(membro.especie)} · ${rel.bolsa.length}/${rel.capacidade} peças</p></div><div class="rel-picker-acoes">${botaoInvocar}${botaoFerramentas}</div></div>
        <div class="rel-formacao" role="group" aria-label="Oníricos na formação">${cardsFormacao}</div>
        ${selMembros}
        <div class="rel-filtros-visuais"><div class="rel-filtro" aria-label="Parte"><b>Parte</b>${filtrosParte}</div><div class="rel-filtro" aria-label="Elemento"><b>Elemento</b>${botoesEl}</div><div class="rel-filtro" aria-label="Raridade"><b>Raridade</b>${filtrosRar}</div></div>
        ${filtrosCompactos}${dica}
        ${areaFerramentas}
        ${listaHtml || '<p>Nenhuma relíquia corresponde aos filtros.</p>'}
        ${itens.length>limite ? `<button class="btn-sec" data-rel-mais="1">Mostrar mais (${itens.length - limite})</button>` : ''}
      </section></div>`;
  }

  return `<div class="bl">${botaoInvocar}${dica}${botaoFerramentas}${areaFerramentas}
    ${selMembros}
    ${listaHtml || '<p>Nenhuma relíquia na bolsa.</p>'}
    ${itens.length > limite ? `<button type="button" class="btn-sec" data-rel-mais="1">Mostrar mais (${itens.length - limite})</button>` : ''}
  </div>`;
}

function abrirReforcoDaEquipada({ save, uid, item, salvar, render }) {
  if (document.querySelector('dialog:is([data-rel-ref-escolher],[data-rel-ref-feedback])[open]')) return;
  const dlg = document.createElement('dialog');
  dlg.dataset.relRefEscolher = '';
  dlg.setAttribute('aria-labelledby', 'rel-ref-escolher-titulo');
  dlg.style.cssText = 'box-sizing:border-box;width:min(430px,calc(100vw - 24px));max-height:86dvh;overflow:auto;background:#231a32;color:#fff4ea;border:1px solid #cdad73;border-radius:12px;padding:14px;font:14px system-ui';
  const origem = document.activeElement;
  const parte = PARTES_RELIQUIA[item.parte]?.nome || 'Relíquia';
  const opcoes = LOTES_REFORCO.map((qtd) => ({ qtd, ...planoReforco(save, item.id, qtd) }));
  const restaurar = () => {
    const alvo = origem?.isConnected && origem.dataset.relMelhorar === item.id ? origem : Array.from(document.querySelectorAll('[data-rel-melhorar]')).find((b) => b.dataset.relMelhorar === item.id);
    alvo?.focus({ preventScroll: true });
  };
  dlg.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
      <h2 id="rel-ref-escolher-titulo" style="margin:0">Melhorar relíquia</h2>
      <button type="button" class="btn-sec" data-rel-ref-sair>Fechar</button>
    </div>
    <p>${iconeReliquia(item.parte, item.raridade)} <b>${esc(parte)} · ${esc(NOME_RAR[item.raridade] || item.raridade)} +${Number(item.reforco) || 0}</b><br>
    ${esc(fmtAttr(item.principal?.attr, valorPrincipalReliquia(item)))} · Limite +${nivelMaximoReliquia(item.raridade)}<br>
    Saldo: ${(Number(save.recompensas?.gold) || 0).toLocaleString('pt-BR')} ouro</p>
    <div role="group" aria-label="Escolha quantos níveis fortalecer" style="display:flex;flex-wrap:wrap;gap:6px">
      ${opcoes.map((op) => `<button type="button" class="btn-pri" style="padding:6px;min-height:44px" data-rel-ref-escolha="${op.qtd}" ${op.ok ? '' : 'disabled'} title="${esc(op.motivo || 'Aplicar reforço')}">+${op.qtd} · ${op.ouro == null ? 'Fora do limite' : op.ouro.toLocaleString('pt-BR') + ' ouro'}</button>`).join('')}
    </div>
    ${opcoes.some((op) => op.ouro != null && !op.ok) ? '<p>Saldo insuficiente para as opções desativadas.</p>' : ''}`;
  let enviado = false;
  dlg.querySelector('[data-rel-ref-sair]').onclick = () => dlg.close();
  dlg.addEventListener('close', () => { dlg.remove(); if (!enviado) restaurar(); }, { once: true });
  dlg.addEventListener('click', (e) => {
    const botao = e.target.closest?.('button[data-rel-ref-escolha]');
    const qtd = Number(botao?.dataset.relRefEscolha);
    if (!botao || botao.disabled || enviado || !LOTES_REFORCO.includes(qtd)) return;
    enviado = true;
    const atual = window.regiao1?.save?.() || save;
    const mesmoItem = atual === save && save.idle?.reliquias?.equipadas?.[uid]?.[item.parte] === item.id;
    const r = mesmoItem ? reforcarReliquiaLote(save, item.id, qtd)
      : { ok: false, motivo: 'A relíquia selecionada mudou. Abra o menu novamente.' };
    dlg.close();
    if (r.ok) { salvar(); render(true); }
    exibirReforcoReliquia(r, fmtAttr, restaurar);
  });
  document.body.append(dlg);
  dlg.showModal();
}

export function tratarCliqueReliquias(d, { save, salvar, mostrarToast, render, st, focarItem }) {
  if (d.relInvocarAbrir) {
    abrirInvocacoesReliquias({ save, salvar, mostrarToast, render, st, origem: document.querySelector('#modal-exp [data-rel-invocar-abrir]') });
    return true;
  }
  if (d.relFundir) { abrirFusaoReliquias({ save, salvar, render, getSave: () => window.regiao1?.save?.() || save }); return true; }
  if (tocarTravaSecundarioReliquia(d, { save, salvar, mostrarToast, render, focarItem })) return true;
  if (d.relToggleFerramentas) {
    st.ferramentasAbertas = !st.ferramentasAbertas;
    render(true);
    document.querySelector('#modal-exp [data-rel-toggle-ferramentas]')?.focus({ preventScroll: true });
    return true;
  }
  if (d.relToggleGuia) { st.guiaAberto = !st.guiaAberto; render(); return true; }
  if (d.relToggleFontes) { st.fontesAberto = !st.fontesAberto; render(); return true; }
  if (d.relUid) {
    if (!(save?.idle?.equipe || []).some((m) => m.uid === d.relUid)) return true;
    st.uid = d.relUid;
    if (d.relFoco || d.relMudarOnirico) st.elemento = null;
    render(!d.relFoco);
    if (d.relFoco) focarItem?.(d.relFoco);
    return true;
  }
  if (d.relFel !== undefined) { st.elemento = d.relFel || null; st.limite = 0; render(true); return true; }
  if (d.relFparte !== undefined) { st.parte = d.relFparte || null; st.limite = 0; render(true); return true; }
  if (d.relFrar !== undefined) { st.raridade = d.relFrar || null; st.limite = 0; render(true); return true; }
  if (d.relMais) { st.limite = Math.max(ABA_RELIQUIAS_TAMANHO, st.limite || 0) + ABA_RELIQUIAS_TAMANHO; render(); return true; }
  if (d.relEq) {
    const r = equiparReliquia(save, st.uid, d.relEq);
    if (r.ok) { salvar(); mostrarToast('💎 Relíquia equipada!'); render(); }
    else mostrarToast(r.motivo || 'Não foi possível equipar.');
    return true;
  }
  if (d.relMelhorar) {
    const r = reliquiasDe(save);
    const item = r.bolsa.find((x) => x.id === d.relMelhorar);
    if (!item || r.equipadas[st.uid]?.[item.parte] !== item.id) return true;
    abrirReforcoDaEquipada({ save, uid: st.uid, item, salvar, render });
    return true;
  }
  if (d.relDeseqTodas) {
    // Um comando de uma renderização antiga não pode alterar outro Onírico.
    if (d.relDeseqTodas !== st.uid) return true;
    const r = desequiparTodasReliquias(save, st.uid);
    if (r.ok) {
      salvar();
      mostrarToast(r.quantidade === 1 ? '1 relíquia desequipada.' : `${r.quantidade} relíquias desequipadas.`);
      render(true);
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
    if (r.ok && r.equipadas?.length) { salvar(); mostrarToast(`✨ ${r.equipadas.length} relíquia(s) recomendada(s) equipada(s)!`); render(); }
    else mostrarToast(r.motivo || 'Nenhuma relíquia compatível disponível na bolsa.');
    return true;
  }
  if (d.relPresetSave) {
    const r = salvarPredefinicaoReliquias(save, d.relPresetSave, 'padrao');
    if (r.ok) { salvar(); mostrarToast('💾 Predefinição salva!'); render(); }
    return true;
  }
  if (d.relPresetLoad) {
    const r = aplicarPredefinicaoReliquias(save, d.relPresetLoad, 'padrao');
    if (r.ok) { salvar(); mostrarToast('📥 Predefinição aplicada!'); render(); }
    else mostrarToast(r.motivo || 'Nenhuma predefinição salva.');
    return true;
  }
  if (d.relRef || d.relRefLote) {
    if (document.querySelector('dialog[data-rel-ref-feedback][open]')) return true;
    const id = d.relRef || d.relRefLote, origem = document.activeElement;
    const r = reforcarReliquiaLote(save, id, Number(d.relRefQtd || 1));
    if (r.ok) { salvar(); render(); }
    exibirReforcoReliquia(r, fmtAttr, () => {
      const alvo = origem?.isConnected ? origem : [...document.querySelectorAll('[data-rel-ref]')].find(b => b.dataset.relRef === id);
      alvo?.focus({ preventScroll: true });
    });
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
    const r = desmontarReliquia(save, d.relDesm);
    if (r.ok) { salvar(); mostrarToast(`🗑️ Desmontada! +${r.ouroGanho || 0} ouro.`); render(); }
    else mostrarToast(r.motivo || 'Não foi possível desmontar.');
    return true;
  }
  if (d.relCriarArma) {
    const r = criarArmaUnica(save, d.relCriarArma);
    if (r.ok) { salvar(); mostrarToast('⚔️ Arma Única forjada!'); render(); }
    else mostrarToast(r.motivo || 'Fragmentos insuficientes.');
    return true;
  }
  if (d.relRefArma) {
    const r = reforcarArmaUnica(save, d.relRefArma);
    if (r.ok) { salvar(); mostrarToast('⬆️ Arma Única reforçada!'); render(); }
    else mostrarToast(r.motivo || 'Recursos insuficientes.');
    return true;
  }
  if (d.relEqArma) {
    const [uid, esp] = d.relEqArma.split(':');
    const r = equiparArmaUnica(save, uid, esp);
    if (r.ok) { salvar(); mostrarToast('⚔️ Arma Única equipada!'); render(); }
    else mostrarToast(r.motivo || 'Não foi possível equipar.');
    return true;
  }
  return false;
}
