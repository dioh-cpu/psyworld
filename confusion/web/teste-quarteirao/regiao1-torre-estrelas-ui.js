// Abas "Torre de Estrelas" e "Fusão" do painel de Torres (02/12/2026).
import {
  TORRE_ESTRELAS_CFG,
  TORRE_ESTRELAS_CATALOGO,
  torreEstrelasDe,
  torreEstrelasLiberada,
  tentativasRestantesTorreEstrelas,
  andarTorreEstrelasDesbloqueado,
  iniciarAndarTorreEstrelas,
  concluirAndarTorreEstrelas,
} from './regiao1-torre-estrelas-regras.js';
import { FUSAO_CFG, gruposFusao, fundir } from './regiao1-fusao-regras.js';
import { fragmentosMiticosDe, tierDe, estrelasDe, textoEstrelas, custoEvoluirEstrela, evoluirEstrela, corEstrela } from './regiao1-progressao.js';
import { rotuloMutacao, mutacaoDe, MUTACAO_CFG, NOME_MUTACAO, DESCRICAO_MUTACAO } from './regiao1-mutacao-regras.js';
import { NOME_ELEMENTO } from '../core.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ARENA = 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp';
const num = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
const pct = (x) => `${Math.round(x * 1000) / 10}%`.replace('.', ',');
const CAIXA = 'box-sizing:border-box;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:linear-gradient(145deg,rgba(31,20,43,.96),rgba(13,10,25,.96));border:1px solid rgba(243,194,122,.35);color:#fff3e7';
const SELO_MUT = (m) => {
  const rot = rotuloMutacao(m);
  if (!rot) return '';
  const id = mutacaoDe(m) || 'shiny';
  const cor = id === 'corrupcao' ? '#f87171' : id === 'bencao' ? '#fde68a' : '#a5f3fc';
  return ` <span class="tag" data-mutacao="${id}" style="color:${cor};border-color:${cor}">${esc(rot)}</span>`;
};

function chipsFragmentos(save) {
  const f = fragmentosMiticosDe(save);
  return [1, 2, 3, 4, 5].map((t) => `<span class="tag" data-frag-mitico="${t}" style="background:rgba(12,8,24,.82);color:#fff3e7">✦ T${t}: <b>${f[t]}</b></span>`).join(' ');
}

export function renderTorreEstrelas(save, st) {
  const tier = Math.max(1, Math.min(5, Number(st.tesTier) || 1));
  const torre = TORRE_ESTRELAS_CATALOGO[tier - 1];
  const est = torreEstrelasDe(save);
  const maior = Number(est.maiorAndar[tier]) || 0;
  const andarSel = Math.max(1, Math.min(torre.totalAndares, Number(st.tesAndar) || Math.min(torre.totalAndares, maior + 1)));
  const andarDef = torre.andares[andarSel - 1];
  const liberada = torreEstrelasLiberada(save, tier);
  const tent = tentativasRestantesTorreEstrelas(save, tier);
  const abasTier = TORRE_ESTRELAS_CATALOGO.map((t) => {
    const lib = torreEstrelasLiberada(save, t.tier);
    return `<button class="${t.tier === tier ? 'btn-pri' : 'btn-sec'}" data-tes-tier="${t.tier}" aria-pressed="${t.tier === tier}" style="padding:5px 10px;font-size:11.5px">⭐ T${t.tier}${lib ? ` · ${Number(est.maiorAndar[t.tier]) || 0}/${t.totalAndares}` : ` 🔒 Cap. ${t.liberaEmCapitulo}`}</button>`;
  }).join('');
  const andares = torre.andares.map((a) => {
    const ok = andarTorreEstrelasDesbloqueado(save, tier, a.andar);
    return `<button class="${a.andar === andarSel ? 'btn-pri' : 'btn-sec'}" data-tes-andar="${a.andar}" aria-pressed="${a.andar === andarSel}" style="padding:4px 7px;font-size:11px;${ok ? '' : 'opacity:.5'}">${a.chefe ? '👑 ' : ''}${a.andar}${a.andar <= maior ? ' ✓' : ok ? '' : ' 🔒'}</button>`;
  }).join('');
  const inimigos = andarDef.inimigos.map(([esp, nv, el, o]) => `<li>${esc(o?.nome || esp)} · Nv.${nv} · ${esc(NOME_ELEMENTO[el] || el)}${o?.chefe ? ' 👑' : ''}</li>`).join('');
  const corpoTorre = liberada
    ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">${andares}</div>
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">
        <div style="flex:1;min-width:200px">
          <h4 style="margin:0 0 4px;color:#fde68a">${esc(torre.nome)} · Andar ${andarSel}/${torre.totalAndares}${andarDef.chefe ? ' · 👑 Chefe' : ''}</h4>
          <div style="font-size:12px">Nível recomendado <b>${andarDef.nivel}</b> · Chance de Fragmento Mítico T${tier}: <b>${pct(andarDef.chanceFragmento)}</b> por vitória</div>
          <ul style="margin:6px 0 0 16px;padding:0;font-size:11.5px">${inimigos}</ul>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
          <span class="tag">Tentativas hoje: <b>${tent}/${TORRE_ESTRELAS_CFG.tentativasPorDia}</b></span>
          <button class="btn-pri" data-tes-lutar="${tier}:${andarSel}" ${andarTorreEstrelasDesbloqueado(save, tier, andarSel) && tent > 0 ? '' : 'disabled'}>⚔️ Lutar</button>
        </div>
      </div>`
    : `<p style="margin:6px 0 0" data-tes-bloqueada="${tier}">🔒 Conclua o Capítulo ${torre.liberaEmCapitulo} da Campanha Mini para liberar a ${esc(torre.nome)}.</p>`;

  // Subir estrelas dos Oníricos deste tier
  const frags = fragmentosMiticosDe(save)[tier];
  const doTier = (save?.idle?.equipe || []).filter((m) => m?.uid && tierDe(m) === tier)
    .sort((a, b) => estrelasDe(b) - estrelasDe(a) || (b.nivel || 1) - (a.nivel || 1));
  const linhas = doTier.length ? doTier.map((m) => {
    const c = custoEvoluirEstrela(estrelasDe(m));
    const pode = c && frags >= c.fragmentos && (save.recompensas?.gold || 0) >= c.gold;
    return `<div class="tes-linha" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-top:1px solid rgba(243,194,122,.15);flex-wrap:wrap">
      <span><b>${esc(m.especie)}</b> Nv.${m.nivel || 1} · <span style="color:${corEstrela(estrelasDe(m))}">${esc(textoEstrelas(estrelasDe(m)))}</span>${SELO_MUT(m)}</span>
      ${c ? `<button class="${pode ? 'btn-pri' : 'btn-sec'}" data-tes-estrela="${esc(m.uid)}" ${pode ? '' : 'disabled'} style="padding:4px 9px;font-size:11px">★ ${c.para}★ · ${c.fragmentos} ✦ + ${num(c.gold)}g</button>` : '<span class="tag">30★ máximo</span>'}
    </div>`;
  }).join('') : `<p class="mut" style="margin:4px 0 0;font-size:12px">Você não tem Oníricos T${tier}.</p>`;

  return `<div style="${CAIXA}" class="tes-painel">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
        <b style="color:#fde68a">⭐ Torre de Estrelas</b><span style="display:flex;gap:4px;flex-wrap:wrap">${chipsFragmentos(save)}</span>
      </div>
      <p style="margin:6px 0;font-size:12px">Estrelas só sobem com Fragmentos Míticos do mesmo tier do Onírico. Cada torre tem ${TORRE_ESTRELAS_CFG.andares} andares e ${TORRE_ESTRELAS_CFG.tentativasPorDia} tentativas por dia.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${abasTier}</div>
      ${corpoTorre}
    </div>
    <div style="${CAIXA}" class="tes-estrelas">
      <b style="color:#fde68a">★ Subir estrelas · Oníricos T${tier}</b> <span class="tag">✦ T${tier}: ${frags} · ${num(save.recompensas?.gold)}g</span>
      ${linhas}
    </div>`;
}

export function renderFusao(save, st) {
  const grupos = gruposFusao(save);
  const ult = st.fusUltimo;
  const chanceMut = Object.values(MUTACAO_CFG.chances.fusaoRepetida).reduce((a, b) => a + b, 0);
  const resultado = ult ? `<div style="${CAIXA};border-color:#fde68a" data-fus-resultado>
      <b>✨ Nasceu ${esc(ult.especie)} T${ult.tier}</b>${SELO_MUT(ult)}
      <div style="font-size:12px;margin-top:3px">${ult.repetiu ? (ult.mutacao ? `A espécie repetiu e veio com ${esc(NOME_MUTACAO[ult.mutacao])}: ${esc(DESCRICAO_MUTACAO[ult.mutacao])}.` : 'A espécie repetiu, mas sem mutação desta vez.') : 'Espécie nova para a coleção do mesmo elemento.'}${ult.shiny ? ' Saiu Shiny: +30% de HP, ATQ e DEF.' : ''}</div>
    </div>` : '';
  const cards = grupos.length ? grupos.map((g) => {
    const chave = `${g.especie}|${g.tier}`;
    const confirmando = st.fusConfirmar === chave;
    const sug = g.membros.slice(0, FUSAO_CFG.copias);
    const temOuro = (save.recompensas?.gold || 0) >= g.custo;
    const nomes = g.candidatos.map((n) => (n === g.especie ? `<b>${esc(n)}</b>` : esc(n))).join(', ');
    return `<div style="${CAIXA}" class="fus-card" data-fus-grupo="${esc(chave)}">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
        <b style="color:#fde68a">${esc(g.especie)} · T${g.tier} · ${esc(NOME_ELEMENTO[g.elemento] || g.elemento)}</b>
        <span class="tag">${g.qtd} cópias livres · ${num(g.custo)}g</span>
      </div>
      <div style="font-size:11.5px;margin:5px 0">Pode sair (${g.candidatos.length}, chance igual de ${pct(1 / g.candidatos.length)}): ${nomes}. Se sair ${esc(g.especie)} de novo, ${pct(chanceMut)} de chance de mutação e ${pct(MUTACAO_CFG.chancesShiny.fusaoRepetida)} de Shiny.</div>
      ${confirmando
        ? `<div style="font-size:12px;margin-bottom:5px">Consome: ${sug.map((m) => `${esc(m.especie)} Nv.${m.nivel || 1}`).join(', ')}.</div>
           <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn-pri" data-fus-confirmar="${esc(chave)}">✅ Confirmar fusão</button><button class="btn-sec" data-fus-cancelar="1">Cancelar</button></div>`
        : `<button class="${temOuro ? 'btn-pri' : 'btn-sec'}" data-fus-fundir="${esc(chave)}" ${temOuro ? '' : 'disabled'}>🔮 Fundir 4 cópias</button>${temOuro ? '' : ` <small>Falta ouro (${num(g.custo)}g).</small>`}`}
    </div>`;
  }).join('') : `<div style="${CAIXA}" data-fus-vazio><p style="margin:0;font-size:12px">Nenhuma espécie com 4 cópias livres. Não contam: Oníricos na formação ativa, o inicial, cópias com estrelas e Oníricos de Halloween ou do Passe.</p></div>`;
  return `<div style="${CAIXA}" class="fus-topo">
      <b style="color:#fde68a">🔮 Fusão</b> <span class="tag">${num(save.recompensas?.gold)}g</span>
      <p style="margin:6px 0 0;font-size:12px">Junte 4 cópias da mesma espécie e tier para gerar 1 Onírico aleatório do mesmo tier e do mesmo elemento. Custo: ${Object.entries(FUSAO_CFG.ouroPorTier).map(([t, v]) => `T${t} ${num(v)}g`).join(' · ')}.</p>
    </div>${resultado}${cards}`;
}

export function tratarCliqueTorreEstrelas(d, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st }) {
  if (d.tesTier) { st.tesTier = Number(d.tesTier); st.tesAndar = null; render(); return true; }
  if (d.tesAndar) { st.tesAndar = Number(d.tesAndar); render(); return true; }
  if (d.tesEstrela) {
    const idx = (save.idle?.equipe || []).findIndex((m) => m.uid === d.tesEstrela);
    const r = evoluirEstrela(save, idx);
    if (r.ok) { salvar(); mostrarToast(`★ ${save.idle.equipe[idx].especie} subiu para ${r.para}★!`); } else mostrarToast(r.motivo);
    render();
    return true;
  }
  if (d.fusFundir) { st.fusConfirmar = d.fusFundir; render(); return true; }
  if (d.fusCancelar) { st.fusConfirmar = null; render(); return true; }
  if (d.fusConfirmar) {
    const g = gruposFusao(save).find((x) => `${x.especie}|${x.tier}` === d.fusConfirmar);
    st.fusConfirmar = null;
    if (!g) { mostrarToast('As cópias mudaram. Tente de novo.'); render(); return true; }
    const r = fundir(save, g.sugeridos);
    if (r.ok) {
      salvar();
      st.fusUltimo = { ...r.onirico, repetiu: r.repetiu };
      mostrarToast(`🔮 Fusão concluída: ${r.onirico.especie} T${r.onirico.tier}${r.mutacao ? ` com ${NOME_MUTACAO[r.mutacao]}` : ''}${r.shiny ? ' ✦ Shiny' : ''}!`);
    } else mostrarToast(r.motivo);
    render();
    return true;
  }
  if (d.tesLutar) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const [tStr, aStr] = d.tesLutar.split(':');
    const tier = Number(tStr), andarNum = Number(aStr);
    const ini = iniciarAndarTorreEstrelas(save, tier, andarNum);
    if (!ini.ok) { mostrarToast(ini.motivo); render(); return true; }
    salvar();
    render();
    tela.abrir({
      titulo: `${ini.torre.nome} · Andar ${andarNum}`,
      sub: ini.andar.chefe ? 'Guardião Estelar' : `Nível ${ini.andar.nivel}`,
      arena: ARENA,
      aliados: aliadosDoSave(),
      inimigos: ini.andar.inimigos,
      ritmo: 420,
      save,
      regiao: 1,
      onFim: (venceu, _f, _m, resumo) => {
        const res = concluirAndarTorreEstrelas(save, tier, andarNum, resumo || { venceu: Boolean(venceu) }, { batalhaId: ini.batalhaId });
        salvar();
        if (res.venceu) st.tesAndar = Math.min(TORRE_ESTRELAS_CFG.andares, andarNum + 1);
        render();
        const p = res.premios || {};
        mostrarResultadoBatalha({
          titulo: res.venceu ? `⭐ ${ini.torre.nome} · Andar ${andarNum}` : `💀 Derrota no Andar ${andarNum}`,
          subtitulo: res.venceu ? (p.fragmentosMiticos ? `✦ +1 Fragmento Mítico T${tier}!` : 'Sem Fragmento Mítico desta vez.') : ini.torre.nome,
          venceu: Boolean(res.venceu),
          save,
          premios: { ouro: p.ouro || 0, xpFormacao: p.xpFormacao || 0 },
          resumo: resumo || { venceu: Boolean(venceu) },
          podeProxima: Boolean(res.venceu && andarNum < TORRE_ESTRELAS_CFG.andares && tentativasRestantesTorreEstrelas(save, tier) > 0),
          rotuloProxima: `Andar ${andarNum + 1} →`,
          onProxima: () => tratarCliqueTorreEstrelas({ tesLutar: `${tier}:${andarNum + 1}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st }),
          podeRepetir: tentativasRestantesTorreEstrelas(save, tier) > 0,
          onRepetir: () => tratarCliqueTorreEstrelas({ tesLutar: `${tier}:${andarNum}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st }),
          rotuloVoltar: '⭐ Voltar à Torre de Estrelas',
        });
      },
    });
    return true;
  }
  return false;
}
