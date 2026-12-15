import { midiaR2Preview } from './regiao1-midia-r2-preview.js';
import { confirmarGastoDiamantes } from './regiao1-confirmar-diamantes.js';
import { renderInimigosTorre } from './regiao1-torre-encontros.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
// Interface de Torres Elementais, Únicas, Sazonais, de Estrelas e Fusão.
import {
  TORRES_CFG,
  ESSENCIAS_PARES,
  docesGraduaisAndar,
  xpAndarTorre,
  TORRES_ELEMENTAIS_CATALOGO,
  TORRES_ELEMENTAIS_POR_ID,
  catalogoTorresUnicasAtivas,
  torresDe,
  andarTorreElementalDesbloqueado,
  iniciarAndarTorreElemental,
  concluirAndarTorreElemental,
  usosRestantesTreinoTorre,
  concluirTreinoDiarioTorre,
  andarTorreUnicaDesbloqueado,
  podeFazerTorreUnicaHoje,
  saldoTicketTorre,
  comprarTicketTorre,
  iniciarAndarTorreUnica,
  concluirAndarTorreUnica,
  trocarPoUnicoPorFragmento,
  resgatarEscolhaFragmentoUnico,
  liberacaoTorres,
} from './regiao1-torres-regras.js';
import { NOME_ELEMENTO } from '../core.js';
import { eventoAtivo as halloweenAtivo, halloweenCapitulo8Concluido } from './regiao1-halloween-regras.js';
import { TORRE_NATAL_PREVIA } from './regiao1-torres-feriados.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import * as regrasExpansao from './regiao1-exp-regras.js';
import { renderTorreEstrelas, renderFusao, tratarCliqueTorreEstrelas } from './regiao1-torre-estrelas-ui.js';
import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { abrirExpansaoBolsaReliquias } from './regiao1-capacidade-reliquias-ui.js';
import { abrirFusaoReliquias } from './regiao1-fusao-reliquias-ui.js';
import { ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS, saldoFragmentosArmaUniversais } from './regiao1-fragmentos-armas-universais.js';
import { CUSTO_PROVISORIO_ARMA_UNIVERSAL, dadosAndarProvaUniversal, resgatarArmaProvaUniversal } from './regiao1-torre-prova-universal.js';
import { armaUnicaDaLinhagem } from './regiao1-reliquias-regras.js';
import { criarTravaAcaoRepetida } from './regiao1-criacao-regras.js';

const TORRE_INICIAIS = 'armas-iniciais';
// Duplo clique na troca de Pó Único / resgate de escolha caía no botão
// recriado na mesma posição após o render e convertia 2× (10 de Pó, ou 2
// escolhas pendentes) num gesto só. Mesma trava do N367, por ação+linhagem.
const travaFragmentoUnico = criarTravaAcaoRepetida();
const unicaVisivel = id => catalogoTorresUnicasAtivas().find(t => t.id === id);
const podeTrocarFormaFinal = (save, especie) => [save?.idle?.equipe,save?.idle?.banco].some(e =>
  Array.isArray(e) && e.some(u => u?.especie === especie && (u.formaFase == null || Number(u.formaFase) === 3)));
const saldoUniversal = save => saldoFragmentosArmaUniversais(save);
const ofertasArmasIniciais = save => `<div class="bl" data-tor-troca-universal>
  <b>⚔️ Armas das cinco formas finais</b>
  <p>Saldo: <b>${num(saldoUniversal(save))}</b> fragmentos universais · Cada arma custa ${CUSTO_PROVISORIO_ARMA_UNIVERSAL}.</p>
  <p>Vença fases da Torre para ter chance de ganhar um fragmento universal.</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px">${Object.entries(ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS).map(([esp, lg]) => {
    const tem = Boolean(save?.idle?.armasUnicas?.possuidas?.[lg]);
    const liberar = podeTrocarFormaFinal(save, esp);
    const disponivel = !tem && liberar && saldoUniversal(save) >= CUSTO_PROVISORIO_ARMA_UNIVERSAL;
    return `<div><strong>${esc(armaUnicaDaLinhagem(lg).nome)}</strong><br><small>${esc(esp)}</small><br>
      <button class="btn-sec" type="button" data-tor-resgatar-universal="${esc(esp)}" ${disponivel ? '' : 'disabled'}>${tem ? 'Já possui' : !liberar ? 'Requer a forma final' : 'Resgatar por ' + CUSTO_PROVISORIO_ARMA_UNIVERSAL}</button></div>`;
  }).join('')}</div></div>`;

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ARENA_FALLBACK = 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp';
const ELEMENTOS_18 = ['fogo', 'agua', 'planta', 'terra', 'luz', 'trevas', 'lutador', 'voador', 'veneno', 'psiquico', 'inseto', 'pedra', 'fantasma', 'eletrico', 'gelo', 'dragao', 'aco', 'fada'];
const icoEl = (el) => `../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${el === 'sombra' ? 'trevas' : el}.png`;
const ASSETS = '../../../assets/confusion/interface/';
const FACHADA_BACKUP = `${ASSETS}telas-v2/torres.webp`;
const CAPA_TORRE = (id, tipo) => {
  const fachada = tipo === 'el'
    ? `${ASSETS}expansao1/fachadas/torres/${id}.png`
    : tipo === 'un' ? `${ASSETS}torres/${id}/fachada.webp` : FACHADA_BACKUP;
  const remota = midiaR2Preview(fachada);
  const principal = remota ? "--torre-r2:url('" + esc(remota) + "');" : '';
  return `style="${principal}--torre-fachada:url('${esc(fachada)}');--torre-fallback:url('${FACHADA_BACKUP}')"`;
};
function instalarCssTorres() {
  if (typeof document === 'undefined' || document.getElementById('estilo-menu-torres')) return;
  const css = document.createElement('link');
  css.id = 'estilo-menu-torres';
  css.rel = 'stylesheet';
  css.href = new URL('./regiao1-torres-menu.css', import.meta.url).href;
  document.head.append(css);
}


const botaoAutoFormar = (tipo, id, andar) => typeof regrasExpansao.autoFormarParaFase === 'function'
  ? `<button class="btn-sec" data-tor-auto-formar="${esc(tipo)}:${esc(id)}:${andar}" aria-label="Auto formar com melhores Oníricos para este andar">✨ Auto formar</button>` : '';

const num = (n) => Number(n).toLocaleString('pt-BR');
const textoEssencia = ({ par, tamanho, qtd }) =>
  `${ESSENCIAS_PARES[par]?.nome || `Essência ${par}`} ${tamanho === 'media' ? 'média' : tamanho} ×${qtd}`;
const chipsPremios = (premios) => premios.map((texto) => `<span class="tag">${esc(texto)}</span>`).join('');
function premiosHalloweenPrimeiraVitoria(torre, andar) {
  const premios = [`${docesGraduaisAndar(andar, torre.totalAndares)} doces de Halloween`];
  if (andar % TORRES_CFG.marcoIntervalo === 0) premios.push(`${TORRES_CFG.marcoTicketsEvento} Tickets de Evento`);
  return premios;
}

function renderizarFeriados(save) {
  const halloween = halloweenAtivo();
  const halloweenLiberada = halloween && halloweenCapitulo8Concluido(save);
  const [ano, mes, dia] = TORRE_NATAL_PREVIA.bannerEm.split('-');
  return `<section class="bl torre-feriados" aria-label="Torres de feriados">
    <div class="torre-feriado">
      <h4>🎃 Torre de Halloween</h4>
      <p>${halloween ? 'Edição de teste da Lab em andamento.' : 'Fora da temporada na Lab.'}</p>
      ${halloweenLiberada ? '<button class="btn-pri" data-desc-ir="torre">Abrir Torre de Halloween</button>' : halloween ? '<p>Requer o capítulo 8 da Campanha Mini.</p>' : ''}
    </div>
    <div class="torre-feriado" data-tor-feriado="${esc(TORRE_NATAL_PREVIA.id)}" data-estado="${esc(TORRE_NATAL_PREVIA.estado)}">
      <h4>🎄 ${esc(TORRE_NATAL_PREVIA.nome)}</h4>
      <p><b>Em preparação</b></p>
      <p>Banner de Natal previsto para <time datetime="${esc(TORRE_NATAL_PREVIA.bannerEm)}">${dia}/${mes}/${ano}</time>. A torre ainda não está disponível.</p>
    </div>
  </section>`;
}

export function podeLutarElemental(save, torreId, andar) {
  return verificarVagasReliquias(save).ok && andarTorreElementalDesbloqueado(save, torreId, andar)
    && (!save.idle?.torres?.elementais?.[torreId]?.pagas?.[String(andar)] || saldoTicketTorre(save, torreId) > 0);
}

export function podeLutarUnica(save, torreId, andar) {
  return verificarVagasReliquias(save).ok && andarTorreUnicaDesbloqueado(save, torreId, andar)
    && (podeFazerTorreUnicaHoje(save, torreId, andar) || saldoTicketTorre(save, torreId) > 0);
}

const torresNoFiltro = (elemento) => ELEMENTOS_18.includes(elemento)
  ? TORRES_ELEMENTAIS_CATALOGO.filter((torre) => torre.elementos.includes(elemento))
  : TORRES_ELEMENTAIS_CATALOGO;
const torreElementalSelecionada = (st, torres) => torres.find((torre) => torre.id === st.torreElId) || torres[0];

function botaoSaltoAndar(tipo, atual, total, salto) {
  const destino = Math.max(1, Math.min(total, atual + salto));
  const voltar = salto < 0;
  const delta = Math.abs(destino - atual) || Math.abs(salto);
  const texto = voltar ? `« -${delta}` : `+${delta} »`;
  const rotulo = destino !== atual ? `${voltar ? 'Voltar' : 'Avançar'} para o andar ${destino}`
    : voltar ? 'Primeiro andar selecionado' : 'Último andar selecionado';
  return `<button type="button" class="btn-sec" data-tor-andar-${tipo}="${destino}" aria-label="${rotulo}"${destino === atual ? ' disabled' : ''} style="padding:4px 7px;font-size:11px">${texto}</button>`;
}

function selecionarTorreElemental(save, st, anterior, proxima) {
  st.torreElId = proxima.id;
  if (anterior?.id === proxima.id) return;
  const maior = Number(torresDe(save).elementais[proxima.id]?.maiorAndar) || 0;
  st.andarEl = Math.min(proxima.totalAndares, maior + 1);
}

export function selecionarTorreDaEssencia(save, st, parEssencia) {
  const proxima = TORRES_ELEMENTAIS_CATALOGO.find(torre => torre.parEssencia === parEssencia);
  if (!proxima) return false;
  const anterior = torreElementalSelecionada(st, torresNoFiltro(st.elementoFiltro));
  if (!proxima.elementos.includes(st.elementoFiltro)) st.elementoFiltro = 'todos';
  selecionarTorreElemental(save, st, anterior, proxima);
  return true;
}

export function renderizarPainelTorres(save, aba, st, { agora = new Date() } = {}) {
  instalarCssTorres();
  if (aba === 2) return renderTorreEstrelas(save, st);
  if (aba === 3) return renderFusao(save, st);
  const liberacoes = liberacaoTorres(save);
  const avisoBloqueio = (nome, capitulo) => `<div class="torres-bloqueadas" role="status" data-torres-bloqueadas="${capitulo}" style="box-sizing:border-box;width:min(460px,calc(100% - 24px));margin:10px auto;padding:14px 16px;border-radius:12px;background:linear-gradient(145deg,rgba(31,20,43,.96),rgba(13,10,25,.96));text-align:center">
    <h4 style="margin:0 0 6px;color:#fde68a">🔒 ${esc(nome)} bloqueada</h4>
    <p style="margin:0;color:#fff3e7">Conclua o Capítulo ${capitulo} da Campanha Mini para liberar este conteúdo.</p>
  </div>`;
  const subTorre = st.subTorre === 'feriados' ? 'feriados' : 'unicas';
  const subAbasHtml = aba === 0 ? '' : `<div class="torres-subabas torres-subabas-lisas" aria-label="Tipos de torre" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
    <button class="${subTorre === 'unicas' ? 'btn-pri' : 'btn-sec'}" data-tor-sub="unicas" aria-pressed="${subTorre === 'unicas'}" style="padding:5px 10px;font-size:11.5px">⚔️ Únicas${liberacoes.unica.liberada ? '' : ' 🔒'}</button>
    <button class="${subTorre === 'feriados' ? 'btn-pri' : 'btn-sec'}" data-tor-sub="feriados" aria-pressed="${subTorre === 'feriados'}" style="padding:5px 10px;font-size:11.5px">🎉 Feriados</button>
  </div>`;
  if (aba === 0 && !liberacoes.elemental.liberada) return avisoBloqueio('Torres Elementais', liberacoes.elemental.liberaEm);
  if (aba === 1 && subTorre === 'feriados') return subAbasHtml + renderizarFeriados(save);
  if (aba === 1 && !liberacoes.unica.liberada) return subAbasHtml + avisoBloqueio('Torre Única', liberacoes.unica.liberaEm);
  const t = torresDe(save);
  const gateVagas = verificarVagasReliquias(save);
  const armas = save?.idle?.armasUnicas || { fragmentos: {}, poUnico: 0, escolhasPendentes: 0 };

  if (aba === 0) {
    const elFiltro = st.elementoFiltro || 'todos';
    const catalogoFiltrado = torresNoFiltro(elFiltro);
    const torre = torreElementalSelecionada(st, catalogoFiltrado) || TORRES_ELEMENTAIS_CATALOGO[0];
    const maior = Number(t.elementais[torre.id]?.maiorAndar) || 0;
    const pct = Math.min(100, Math.round((maior / Math.max(1, torre.totalAndares)) * 100));
    const proxAndar = Math.min(torre.totalAndares, maior + 1);
    const andarSel = Math.max(1, Math.min(torre.totalAndares, st.andarEl || proxAndar));
    const andarDef = torre.andares[andarSel - 1];
    const desbl = andarTorreElementalDesbloqueado(save, torre.id, andarSel);
    const pago = Boolean(t.elementais[torre.id]?.pagas?.[String(andarSel)]);
    const treinos = usosRestantesTreinoTorre(save);
    const motivoTreino = andarSel > maior ? 'Vença este andar primeiro' : treinos <= 0 ? 'Limite de hoje atingido' : '';
    const resumoTreino = `Essência · Grátis · ${treinos}/${TORRES_CFG.treinosDiariosMax}/dia`;

    const filtrosEl = `<button class="${elFiltro === 'todos' ? 'btn-pri' : 'btn-sec'}" data-tor-filtro-el="todos" aria-pressed="${elFiltro === 'todos'}" style="padding:3px 7px;font-size:10.5px">Todos (${TORRES_ELEMENTAIS_CATALOGO.length})</button>`
      + ELEMENTOS_18.map((el) => {
        const tem = TORRES_ELEMENTAIS_CATALOGO.some((x) => (x.elementos || []).includes(el));
        return `<button class="${elFiltro === el ? 'btn-pri' : 'btn-sec'}" data-tor-filtro-el="${el}" aria-pressed="${elFiltro === el}" style="padding:3px 6px;font-size:10.5px;display:inline-flex;align-items:center;gap:3px;${tem ? '' : 'opacity:.65'}" title="${esc(NOME_ELEMENTO[el] || el)}"><img src="${icoEl(el)}" alt="" style="width:13px;height:13px;object-fit:contain" onerror="this.style.display='none'">${esc(NOME_ELEMENTO[el] || el)}</button>`;
      }).join('');

    const seletores = catalogoFiltrado.length
      ? catalogoFiltrado.map((x) => {
        const m = Number(t.elementais[x.id]?.maiorAndar) || 0;
        const pCard = Math.min(100, Math.round((m / Math.max(1, x.totalAndares)) * 100));
        const elsHtml = x.elementos.map((e) => `<span style="display:inline-flex;align-items:center;gap:2px"><img src="${icoEl(e)}" alt="" style="width:12px;height:12px;object-fit:contain" onerror="this.style.display='none'">${esc(NOME_ELEMENTO[e] || e)}</span>`).join(' · ');
        const ativo = x.id === torre.id;
        return `<button class="torre-card ${ativo ? 'btn-pri ativo' : 'btn-sec'}" aria-pressed="${ativo ? 'true' : 'false'}" data-tor-el="${esc(x.id)}" data-torre="${esc(x.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%"><b>🗼 ${esc(x.nome)}</b><small style="background:#160c24;color:#fff3e7;padding:1px 7px;border-radius:999px">${m}/${x.totalAndares}</small></div>
          <div style="font-size:10px;color:#d6dbe4;display:flex;gap:4px;flex-wrap:wrap">${elsHtml}</div>
          <div style="width:100%;height:5px;border-radius:999px;background:rgba(0,0,0,.45);overflow:hidden;margin-top:2px"><div style="width:${pCard}%;height:100%;background:linear-gradient(90deg,#f59e0b,#fde047)"></div></div>
        </button>`;
      }).join('')
      : `<div class="mut" style="font-size:11.5px;padding:4px 0">Nenhuma torre encontrada para este elemento.</div>`;

    const iniIdx = Math.max(1, andarSel - 4);
    const fimIdx = Math.min(torre.totalAndares, iniIdx + 9);
    const andaresBtns = [];
    for (let a = iniIdx; a <= fimIdx; a++) {
      const ok = andarTorreElementalDesbloqueado(save, torre.id, a);
      const venc = a <= maior;
      andaresBtns.push(`<button class="${a === andarSel ? 'btn-pri' : 'btn-sec'}" data-tor-andar-el="${a}" aria-pressed="${a === andarSel}" style="padding:4px 8px;font-size:11px;${ok ? '' : 'opacity:.5'}">${a % 10 === 0 ? '👑 ' : ''}${a}${venc ? ' ✓' : ok ? '' : ' 🔒'}</button>`);
    }

    const p1 = andarDef.recompensaPrimeiraVitoria;
    const halloween = halloweenAtivo(agora);
    const xpBase = xpAndarTorre(andarSel);
    const premiosAndar = [
      `${num(pago ? 100 : p1.ouro)} ouro`,
      `${pago ? Math.round(xpBase * 0.5) : xpBase} XP de formação`,
      ...(!pago ? [`${p1.diamantes} diamantes`, textoEssencia(p1.essencia)] : []),
      ...(!pago && halloween ? premiosHalloweenPrimeiraVitoria(torre, andarSel) : []),
      ...(andarSel % 10 === 0 ? ['1 Fragmento de Sonho do chefe (garantido)'] : []),
      ...(andarDef.inimigos?.length ? ['Fragmento de Sonho: 1% por inimigo'] : []),
      ...(halloween && andarDef.inimigos?.length ? ['Chance de doces de Halloween por inimigo'] : []),
    ];
    const tickets = saldoTicketTorre(save, torre.id);
    const rotuloLuta = !desbl ? '🔒 Bloqueado' : !pago ? `⚔️ Lutar Andar ${andarSel}`
      : tickets > 0 ? '⚔️ Repetir · 1 Ticket na vitória' : '✓ Andar vencido · Sem Tickets';
    const diamantes = Number(save?.recompensas?.diamantes) || 0;
    const elsBadges = torre.elementos.map((e) => `<span class="tag" style="display:inline-flex;align-items:center;gap:4px;background:rgba(12,8,24,.82);color:#fff3e7;border-color:rgba(243,194,122,.45)"><img src="${icoEl(e)}" alt="" style="width:14px;height:14px;object-fit:contain" onerror="this.style.display='none'">${esc(NOME_ELEMENTO[e] || e)}</span>`).join('');
    return `<div class="bl torres-lista">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <b style="color:#fde68a">🗼 Torres Elementais (${TORRES_ELEMENTAIS_CATALOGO.length} × ${torre.totalAndares} andares · 18 elementos)</b>
        <span class="tag">💠 Treino diário de Essência: ${treinos}/${TORRES_CFG.treinosDiariosMax}</span>
      </div>
      <details class="torre-filtro-painel"><summary>Filtrar por elemento <strong>${elFiltro === 'todos' ? 'Todos' : esc(NOME_ELEMENTO[elFiltro] || elFiltro)}</strong></summary>
        <div class="torre-filtros torre-filtros-lisos" aria-label="Filtrar torres por elemento">${filtrosEl}</div></details>
      <div class="torre-seletores">${seletores}</div>
    </div>
    <div class="bl torre-capa torres-detalhe" ${CAPA_TORRE(torre.id, 'el')}>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:210px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
            <h4 style="margin:0;font-size:15px;color:#fde68a;text-shadow:0 1px 3px rgba(0,0,0,.9)">🗼 ${esc(torre.nome)} · Andar ${andarSel}/${torre.totalAndares} ${andarDef.chefe ? '👑 Chefe' : ''}</h4>
            ${elsBadges}
          </div>
          <div style="font-size:12px;color:#fff3e7;text-shadow:0 1px 2px rgba(0,0,0,.85)">Nível recomendado: <b>${andarDef.nivel}</b> · Progresso da torre: <b>${maior}/${torre.totalAndares} (${pct}%)</b></div>
          <div style="width:100%;max-width:340px;height:7px;border-radius:999px;background:rgba(0,0,0,.55);border:1px solid rgba(243,194,122,.35);overflow:hidden;margin:6px 0">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#d97706,#fde047)"></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:11.5px">
            <b data-tor-premios-elemental>${pago ? 'Recompensas da repetição' : 'Recompensas da 1ª vitória'}</b>
            ${chipsPremios(premiosAndar)}
          </div>
        </div>
        <div class="torre-acoes" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button class="btn-sec" data-tor-treino="${esc(torre.id)}:${andarSel}" ${motivoTreino ? 'disabled' : ''} title="${motivoTreino || resumoTreino}">💠 Treino · ${motivoTreino || resumoTreino}</button>
          ${botaoAutoFormar('el', torre.id, andarSel)}
        <button class="btn-pri" data-tor-lutar-el="${esc(torre.id)}:${andarSel}" ${podeLutarElemental(save, torre.id, andarSel) && gateVagas.ok ? '' : 'disabled'}${!desbl ? ' aria-describedby="tor-el-motivo-luta"' : ''}>${rotuloLuta}</button>
        ${!gateVagas.ok ? `<button class="btn-sec" data-tor-liberar-vagas>🎒 Bolsa de Relíquias · ${gateVagas.livres}/5 livres</button>` : ''}
        <button class="btn-sec" data-tor-comprar-ticket="el:${esc(torre.id)}" ${diamantes >= TORRES_CFG.precoTicketDiamantes ? '' : 'disabled'} title="Comprar 1 Ticket desta torre · Limite: ${TORRES_CFG.ticketsDiariosLimite}/dia">🎟️ Comprar Ticket · ${TORRES_CFG.precoTicketDiamantes}💎 (saldo: ${tickets})</button>
        </div>
      </div>
        ${renderInimigosTorre(andarDef.inimigos, 1, desbl)}
      <div class="torre-paginacao" aria-label="Navegar andares">
        ${botaoSaltoAndar('el', andarSel, torre.totalAndares, -10)}
        ${andaresBtns.join('')}
        ${botaoSaltoAndar('el', andarSel, torre.totalAndares, 10)}
      </div>
      ${!desbl ? `<p id="tor-el-motivo-luta" role="status">Vença o andar ${andarSel - 1} para liberar este andar.</p>` : ''}
    </div>`;
  }

  const unicasAtivas = catalogoTorresUnicasAtivas();
  const torre = unicaVisivel(st.torreUnId) || unicasAtivas[0];
  const provaUniversal = torre.id === TORRE_INICIAIS;
  const maior = Number(t.unicas[torre.id]?.maiorAndar) || 0;
  const pct = Math.min(100, Math.round((maior / Math.max(1, torre.totalAndares)) * 100));
  const proxAndar = Math.min(torre.totalAndares, maior + 1);
  const andarSel = Math.max(1, Math.min(torre.totalAndares, st.andarUn || proxAndar));
  const andarDef = torre.andares[andarSel - 1];
  const desbl = andarTorreUnicaDesbloqueado(save, torre.id, andarSel);
  const podeHoje = podeFazerTorreUnicaHoje(save, torre.id, andarSel);
  const tickets = saldoTicketTorre(save, torre.id);

  const seletores = unicasAtivas.map((x) => {
    const m = Number(t.unicas[x.id]?.maiorAndar) || 0;
    const pCard = Math.min(100, Math.round((m / Math.max(1, x.totalAndares)) * 100));
    const ativo = x.id === torre.id;
    return `<button class="torre-card ${ativo ? 'btn-pri' : 'btn-sec'}" data-tor-un="${esc(x.id)}" aria-pressed="${ativo}">
      <div style="display:flex;justify-content:space-between;width:100%"><b>⚔️ ${esc(x.nome)}</b><small style="background:#160c24;color:#fff3e7;padding:1px 7px;border-radius:999px">${m}/${x.totalAndares}</small></div>
      <div style="width:100%;height:5px;border-radius:999px;background:rgba(0,0,0,.45);overflow:hidden"><div style="width:${pCard}%;height:100%;background:linear-gradient(90deg,#c084fc,#fde047)"></div></div>
    </button>`;
  }).join('');

  const iniIdx = provaUniversal ? 1 : Math.max(1, andarSel - 4);
  const fimIdx = Math.min(torre.totalAndares, iniIdx + 9);
  const andaresBtns = [];
  for (let a = iniIdx; a <= fimIdx; a++) {
    const ok = andarTorreUnicaDesbloqueado(save, torre.id, a);
    const feitoHoje = !podeFazerTorreUnicaHoje(save, torre.id, a);
    andaresBtns.push(`<button class="${a === andarSel ? 'btn-pri' : 'btn-sec'}" data-tor-andar-un="${a}" aria-pressed="${a === andarSel}" style="padding:4px 8px;font-size:11px;${ok ? '' : 'opacity:.5'}">${a % 10 === 0 ? '👑 ' : ''}${a}${feitoHoje ? ' ✓' : ok ? '' : ' 🔒'}</button>`);
  }

  // (N115) A troca de Pó e a Escolha Livre usam a linhagem selecionada aqui;
  // sem seleção, o padrão é a 1ª do pool (comportamento anterior).
  const poolLinhagens = torre.poolLinhagens || [];
  const linhagemAlvo = poolLinhagens.includes(st.linhagemTroca) ? st.linhagemTroca : (poolLinhagens[0] || 'brasinha');
  const botoesLinhagem = poolLinhagens.map((lg) => `<button class="${lg === linhagemAlvo ? 'btn-pri' : 'btn-sec'}" data-tor-linhagem-troca="${esc(lg)}" aria-pressed="${lg === linhagemAlvo}" style="padding:3px 7px;font-size:10.5px">${esc(lg)}</button>`).join('');
  const diamantes = Number(save?.recompensas?.diamantes) || 0;
  const fragEntradas = Object.entries(armas.fragmentos || {}).filter(([, q]) => q > 0);
  const fragLista = fragEntradas.slice(0, 8).map(([k, q]) => `<span class="tag">${esc(k)}: ${q}</span>`).join(' ');
  const fragForaDoResumo = Math.max(0, fragEntradas.length - 8);
  const fragAlvo = num(armas.fragmentos?.[linhagemAlvo] || 0);

  const rp = torre.recompensaPropria || { nome: 'Pó Único', ouroBase: 400 };
  const primeiraUnica = !t.unicas[torre.id]?.pagas?.[String(andarSel)];
  const diamantesAndar = (rp.diamantes || 0) + (primeiraUnica ? TORRES_CFG.diamantesPorAndar : 0);
  const dadosProva = provaUniversal ? dadosAndarProvaUniversal(andarSel) : null;
  const premiosUnica = dadosProva ? [`${(dadosProva.chance * 100).toLocaleString('pt-BR')}% de chance de 1 Fragmento Universal por vitória`] : [
    `${num((rp.ouroBase || 400) + andarSel * 35)} ouro`,
    `${xpAndarTorre(andarSel)} XP de formação`,
    `1× ${rp.nome}`,
    '1 Fragmento de Arma Única ou 1 Pó Único se a linhagem sorteada não estiver na coleção',
    ...(rp.essenciaPar ? [textoEssencia({ par: rp.essenciaPar, tamanho: andarSel <= 30 ? 'menor' : andarSel <= 70 ? 'media' : 'maior', qtd: 1 })] : []),
    ...(rp.moedasCalabouco ? [`${rp.moedasCalabouco} moedas de calabouço`] : []),
    ...(diamantesAndar ? [`${diamantesAndar} diamantes`] : []),
    ...(rp.escolhaACadaAndares && andarSel % rp.escolhaACadaAndares === 0 ? ['1 Escolha Livre de Fragmento'] : []),
    ...(primeiraUnica && halloweenAtivo(agora) ? premiosHalloweenPrimeiraVitoria(torre, andarSel) : []),
  ];

  return `${subAbasHtml}<div class="bl torres-unicas-lista">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <b style="color:#fde68a">⚔️ Torres Únicas (${unicasAtivas.length} × ${torre.totalAndares} andares · Nv. ${torre.andares[0].nivel}–${torre.andares.at(-1).nivel} · 1 vitória grátis/dia por andar)</b>
      ${provaUniversal ? `<span class="tag">Fragmentos universais: ${num(saldoUniversal(save))}</span>` : `<span class="tag">✨ Pó Único: ${armas.poUnico || 0}${armas.escolhasPendentes ? ` · 🎁 Escolhas: ${armas.escolhasPendentes}` : ''}</span>`}
    </div>
    <div class="torre-seletores">${seletores}</div>
  </div>
  <div class="bl torre-capa torres-unicas-detalhe" ${CAPA_TORRE(provaUniversal ? 'ascensao' : torre.id, 'un')}>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:210px">
        <h4 style="margin:0;font-size:15px;color:#fde68a;text-shadow:0 1px 3px rgba(0,0,0,.9)">⚔️ ${esc(torre.nome)} · Andar ${andarSel}/${torre.totalAndares} ${andarDef.chefe ? '👑 Chefe' : ''}</h4>
        <div style="font-size:12px;color:#d6dbe4;margin-top:3px;text-shadow:0 1px 2px rgba(0,0,0,.85)">${esc(torre.desc)}</div>
        <div style="width:100%;max-width:340px;height:7px;border-radius:999px;background:rgba(0,0,0,.55);border:1px solid rgba(243,194,122,.35);overflow:hidden;margin:6px 0">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#c084fc,#fde047)"></div>
        </div>
        <div style="font-size:11.5px;color:#fef08a;margin-top:4px;text-shadow:0 1px 2px rgba(0,0,0,.85)">Nível ${andarDef.nivel}</div>
        <div data-tor-premios-unica style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:11.5px"><b>${primeiraUnica ? 'Recompensas da 1ª vitória' : 'Recompensas da repetição'}</b> ${chipsPremios(premiosUnica)}</div>
      </div>
      ${botaoAutoFormar('un', torre.id, andarSel)}
        <button class="btn-pri" data-tor-lutar-un="${esc(torre.id)}:${andarSel}" ${desbl && (podeHoje || tickets > 0) && gateVagas.ok ? '' : 'disabled'}${!desbl ? ' aria-describedby="tor-un-motivo-luta"' : ''}>${!desbl ? '🔒 Bloqueado' : podeHoje ? `⚔️ Lutar Andar ${andarSel}` : tickets > 0 ? `⚔️ Repetir · 1 Ticket (saldo: ${tickets})` : '✓ Feito hoje · Sem Tickets'}</button>
        ${!gateVagas.ok ? `<button class="btn-sec" data-tor-liberar-vagas>🎒 Bolsa de Relíquias · ${gateVagas.livres}/5 livres</button>` : ''}
        <button class="btn-sec" data-tor-comprar-ticket="un:${esc(torre.id)}" ${diamantes >= TORRES_CFG.precoTicketDiamantes ? '' : 'disabled'} title="Comprar 1 Ticket desta torre · Limite: ${TORRES_CFG.ticketsDiariosLimite}/dia">🎟️ Comprar Ticket · ${TORRES_CFG.precoTicketDiamantes}💎 (saldo: ${tickets})</button>
    </div>
        ${renderInimigosTorre(andarDef.inimigos, 2, desbl)}
    <div class="torre-paginacao" aria-label="Navegar andares">
      ${provaUniversal ? '' : botaoSaltoAndar('un', andarSel, torre.totalAndares, -10)}
      ${andaresBtns.join('')}
      ${provaUniversal ? '' : botaoSaltoAndar('un', andarSel, torre.totalAndares, 10)}
    </div>
    ${!desbl ? `<p id="tor-un-motivo-luta" role="status">Vença o andar ${andarSel - 1} para liberar este andar.</p>` : ''}
  </div>
  ${provaUniversal ? ofertasArmasIniciais(save) : `<div class="bl">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <b style="color:#fff3e7">✨ Troca de Pó Único (${TORRES_CFG.custoPoPorFragmento}:1)</b>
        <div style="margin-top:4px">${fragLista || '<span class="mut">Nenhum fragmento de arma única obtido ainda.</span>'}
          ${fragForaDoResumo ? `<small class="mut">+${fragForaDoResumo} fora do resumo. Selecione uma linhagem para ver seu saldo.</small>` : ''}
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px" aria-label="Escolher linhagem do fragmento">${botoesLinhagem}</div>
        <p style="margin:4px 0 0" data-tor-frag-selecionado="${esc(linhagemAlvo)}">Fragmentos de ${esc(linhagemAlvo)}: <b>${fragAlvo}</b></p>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn-sec" data-tor-trocar-po="${esc(linhagemAlvo)}" ${(armas.poUnico || 0) >= TORRES_CFG.custoPoPorFragmento ? '' : 'disabled'}>Trocar 5 Pó → 1 Frag (${esc(linhagemAlvo)})</button>
        ${(armas.escolhasPendentes || 0) > 0 ? `<button class="btn-pri" data-tor-resgatar-escolha="${esc(linhagemAlvo)}">🎁 Resgatar Escolha (${esc(linhagemAlvo)})</button>` : ''}
      </div>
    </div>
  </div>`}`;
}

// Depois de trocar a seleção, mantenha focalizável o controle equivalente do novo HTML.
function renderNavegacaoTorres(render, chave, valor, manterFaixa = false) {
  if (typeof document === 'undefined') return render();
  const raiz = document.querySelector('#modal-exp[data-tela="torres"]');
  if (!raiz) return render();
  const faixa = raiz.querySelector('.torre-seletores');
  const x = faixa?.scrollLeft || 0;
  const ativo = document.activeElement;
  const tinhaFoco = ativo?.dataset?.[chave] === valor;
  render();
  if (manterFaixa) {
    const lista = raiz.querySelector('.torre-seletores');
    if (lista) lista.scrollLeft = x;
  }
  if (!tinhaFoco) return;
  const alvo = chave === 'torFiltroEl'
    ? raiz.querySelector('.torre-filtro-painel > summary')
    : Array.from(raiz.querySelectorAll('button')).find((b) => b.dataset[chave] === valor && b.getAttribute('aria-pressed') === 'true');
  alvo?.focus({ preventScroll: true });
  // O salto redesenha retratos e paginação. Reposicione só a rolagem
  // vertical do painel se o botão que recebeu foco ficou cortado.
  if (alvo && (chave === 'torAndarEl' || chave === 'torAndarUn')) {
    const corpo = raiz.querySelector('#exp-corpo');
    if (!corpo) return;
    const area = corpo.getBoundingClientRect();
    const botao = alvo.getBoundingClientRect();
    if (botao.top < area.top) corpo.scrollTop += botao.top - area.top - 4;
    else if (botao.bottom > area.bottom) corpo.scrollTop += botao.bottom - area.bottom + 4;
  }
}

export function destinoFocoAposTreinoTorre(painel, idAndar) {
  const [, andar] = idAndar.split(':');
  return Array.from(painel.querySelectorAll('button[data-tor-treino]:enabled'))
    .find(botao => botao.dataset.torTreino === idAndar)
    ?? Array.from(painel.querySelectorAll('button[data-tor-andar-el][aria-pressed="true"]:enabled'))
      .find(botao => botao.dataset.torAndarEl === andar)
    ?? painel.querySelector('#exp-abas [data-aba="0"][aria-selected="true"], #exp-fechar:not([hidden])');
}

export function focarRetornoResultadoTorre(aba, lutar, andar) {
  const painel = globalThis.document?.querySelector('#modal-exp.aberto[data-tela="torres"]');
  const tab = painel?.querySelector(`#exp-abas [data-aba="${aba}"][aria-selected="true"]`);
  if (!tab) return;
  const alvo = painel.querySelector(`button[${andar}][aria-pressed="true"]:enabled`)
    ?? painel.querySelector(`button[${lutar}]:enabled`)
    ?? tab;
  alvo.focus();
}

function abrirAvisoVagasTorres({ save, salvar, mostrarToast, render }) {
  abrirExpansaoBolsaReliquias({ save, salvar, render, mostrarToast, minimoLivre: 5,
    abrirBolsa: () => globalThis.regiaoExp?.abrir?.('reliquias', 0, 'torres', { voltarAlertaLotacaoTorre: true }),
    abrirFusao: () => abrirFusaoReliquias({ save, salvar, render, getSave: () => globalThis.regiao1?.save?.() || save }),
  });
}

export function tratarCliqueTorres(d, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st, getSave = () => globalThis.regiao1?.save?.() ?? save, origem = globalThis.document?.activeElement }) {
  const ctx = { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st };
  if (d.torLiberarVagas !== undefined) {
    abrirAvisoVagasTorres({ save, salvar, mostrarToast, render });
    return true;
  }
  const chaveEstrelas = d.tesTier ? 'tesTier' : d.tesAndar ? 'tesAndar' : null;
  const ctxEstrelas = {
    ...ctx,
    onVoltarResultado: () => focarRetornoResultadoTorre(2, 'data-tes-lutar', 'data-tes-andar'),
  };
  if (chaveEstrelas) ctxEstrelas.render = () => renderNavegacaoTorres(render, chaveEstrelas, d[chaveEstrelas]);
  if (tratarCliqueTorreEstrelas(d, ctxEstrelas)) return true;
  if (d.torAutoFormar) {
    const [tipo, id, numero] = d.torAutoFormar.split(':');
    const andar = Number(numero);
    const fase = tipo === 'el' ? TORRES_ELEMENTAIS_POR_ID[id]?.andares?.[andar - 1]
      : tipo === 'un' ? unicaVisivel(id)?.andares?.[andar - 1] : null;
    if (!fase || typeof regrasExpansao.autoFormarParaFase !== 'function') return true;
    const resultado = regrasExpansao.autoFormarParaFase(save, fase);
    if (resultado.ok) { salvar(); mostrarToast('Formação ajustada para este andar.'); }
    else mostrarToast(resultado.motivo || 'Não foi possível formar a equipe.');
    render();
    return true;
  }
  if (d.torSub) {
    if (d.torSub !== 'unicas' && d.torSub !== 'feriados') return true;
    st.subTorre = d.torSub;
    renderNavegacaoTorres(render, 'torSub', d.torSub);
    return true;
  }
  if (d.torFiltroEl) {
    const anterior = torreElementalSelecionada(st, torresNoFiltro(st.elementoFiltro));
    st.elementoFiltro = d.torFiltroEl;
    const proxima = torreElementalSelecionada({ torreElId: anterior?.id }, torresNoFiltro(st.elementoFiltro));
    if (proxima) selecionarTorreElemental(save, st, anterior, proxima);
    renderNavegacaoTorres(render, 'torFiltroEl', d.torFiltroEl);
    return true;
  }
  if (d.torEl) {
    const visiveis = torresNoFiltro(st.elementoFiltro);
    const proxima = visiveis.find((torre) => torre.id === d.torEl);
    if (!proxima) return true;
    selecionarTorreElemental(save, st, torreElementalSelecionada(st, visiveis), proxima);
    renderNavegacaoTorres(render, 'torEl', d.torEl, true);
    return true;
  }
  if (d.torAndarEl) {
    st.andarEl = Number(d.torAndarEl);
    renderNavegacaoTorres(render, 'torAndarEl', d.torAndarEl, true);
    return true;
  }
  if (d.torUn) {
    const torre = unicaVisivel(d.torUn);
    if (!torre) return true;
    const anterior = unicaVisivel(st.torreUnId) || catalogoTorresUnicasAtivas()[0];
    st.torreUnId = torre.id;
    if (anterior.id !== torre.id) {
      const maior = Number(torresDe(save).unicas[torre.id]?.maiorAndar) || 0;
      st.andarUn = Math.min(torre.totalAndares, maior + 1);
    }
    renderNavegacaoTorres(render, 'torUn', d.torUn, true);
    return true;
  }
  if (d.torAndarUn) {
    st.andarUn = Number(d.torAndarUn);
    renderNavegacaoTorres(render, 'torAndarUn', d.torAndarUn, true);
    return true;
  }
  if (d.torTreino) {
    const [tid, aStr] = d.torTreino.split(':');
    const r = concluirTreinoDiarioTorre(save, tid, Number(aStr));
    if (r.ok) {
      salvar();
      mostrarToast(`💠 Treino concluído! ${textoEssencia(r.premios.essencia)} (${r.usosRestantes} restantes hoje).`);
      render();
      const painel = globalThis.document?.querySelector('#modal-exp.aberto[data-tela="torres"]');
      if (painel) destinoFocoAposTreinoTorre(painel, d.torTreino)?.focus();
    } else mostrarToast(r.motivo || 'Treino indisponível.');
    return true;
  }
  if (d.torLinhagemTroca) {
    // (N115) Escolhe a linhagem do fragmento da troca de Pó / Escolha Livre.
    st.linhagemTroca = d.torLinhagemTroca;
    renderNavegacaoTorres(render, 'torLinhagemTroca', d.torLinhagemTroca, true);
    return true;
  }
  if (d.torComprarTicket) {
    // (N90) Compra 1 Ticket da torre (100💎, limite 10/dia — contrato em
    // TORRES_CFG, aplicado por comprarTicketTorre).
    const [tipo, tid] = String(d.torComprarTicket).split(':');
    const torre = tipo === 'el' && Object.hasOwn(TORRES_ELEMENTAIS_POR_ID, tid) ? TORRES_ELEMENTAIS_POR_ID[tid] : tipo === 'un' ? unicaVisivel(tid) : null;
    if (!torre) return true;
    const nome = torre.nome;
    const custo = TORRES_CFG.precoTicketDiamantes;
    confirmarGastoDiamantes({
      titulo: 'Comprar Ticket de Torre',
      descricao: `1 Ticket · ${nome}`,
      custo,
      saldo: Number(save?.recompensas?.diamantes) || 0,
      botaoOrigem: origem,
      validar: () => getSave() === save && Number(save?.recompensas?.diamantes) >= custo,
      aoConfirmar: () => {
        const r = comprarTicketTorre(save, tid, 1);
        if (r.ok) { salvar(); mostrarToast(`🎟️ +1 Ticket ${nome} (saldo: ${r.saldo} · ${r.restantesHoje} restantes hoje).`); render(); }
        else mostrarToast(r.motivo || 'Não foi possível comprar o ticket.');
      },
    });
    return true;
  }
  if (d.torResgatarUniversal) {
    if (!unicaVisivel(TORRE_INICIAIS) || typeof document === 'undefined') return true;
    if (document.getElementById('tor-frag-confirmacao')?.open) return true;
    const esp = d.torResgatarUniversal;
    if (!Object.hasOwn(ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS, esp)) return true;
    const nome = armaUnicaDaLinhagem(ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS[esp]).nome;
    const dlg = document.createElement('dialog');
    dlg.id = 'tor-frag-confirmacao';
    dlg.setAttribute('aria-labelledby','tor-frag-titulo');
    dlg.style.cssText = 'max-width:min(85vw,26rem);color:#fff3df;background:#231a37;border:1px solid #b48fe3;border-radius:12px';
    dlg.innerHTML = `<h3 id="tor-frag-titulo">Resgatar ${esc(nome)}?</h3><p>Você vai gastar ${CUSTO_PROVISORIO_ARMA_UNIVERSAL} fragmentos universais. Saldo: ${num(saldoUniversal(save))}.</p><button class="btn-sec" type="button" autofocus>Cancelar</button> <button class="btn-pri" type="button">Confirmar resgate</button>`;
    const [cancelar,confirmar] = dlg.querySelectorAll('button');
    cancelar.addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => { dlg.remove(); if (origem?.isConnected) origem.focus({preventScroll:true}); }, {once:true});
    confirmar.addEventListener('click', () => {
      if (confirmar.disabled) return;
      confirmar.disabled = true;
      const antigo = structuredClone(save?.idle?.armasUnicas);
      const res = getSave() === save ? resgatarArmaProvaUniversal(save, esp, {piloto:Boolean(unicaVisivel(TORRE_INICIAIS))})
        : {ok:false,motivo:'A partida mudou. Abra a confirmação novamente.'};
      dlg.close();
      if (!res.ok) { mostrarToast(res.motivo); return; }
      if (salvar() === false) {
        save.idle.armasUnicas = antigo;
        mostrarToast('Não foi possível salvar o resgate. Os fragmentos não foram gastos.');
      } else mostrarToast(`⚔️ ${nome} resgatada.`);
      render();
    });
    document.body.append(dlg);
    dlg.showModal();
    cancelar.focus();
    return true;
  }
  if (d.torTrocarPo) {
    if (unicaVisivel(TORRE_INICIAIS)) return true;
    if (!travaFragmentoUnico(`trocar-po:${d.torTrocarPo}`)) return true;
    const r = trocarPoUnicoPorFragmento(save, d.torTrocarPo, 1);
    if (r.ok) { salvar(); mostrarToast(`⚔️ +1 Fragmento de ${r.linhagem} (Pó restante: ${r.poRestante}).`); render(); }
    else mostrarToast(r.motivo || 'Pó insuficiente.');
    return true;
  }
  if (d.torResgatarEscolha) {
    if (unicaVisivel(TORRE_INICIAIS)) return true;
    if (!travaFragmentoUnico(`resgatar-escolha:${d.torResgatarEscolha}`)) return true;
    const r = resgatarEscolhaFragmentoUnico(save, d.torResgatarEscolha);
    if (r.ok) { salvar(); mostrarToast(`🎁 +1 Fragmento de ${r.linhagem} resgatado!`); render(); }
    else mostrarToast(r.motivo || 'Sem escolhas pendentes.');
    return true;
  }
  if (d.torLutarEl) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const [tid, aStr] = d.torLutarEl.split(':');
    const andarNum = Number(aStr);
    const ini = iniciarAndarTorreElemental(save, tid, andarNum);
    if (!ini.ok) { if (ini.lotada) abrirAvisoVagasTorres(ctx); else mostrarToast(ini.motivo || 'Não foi possível iniciar o andar.'); render(); return true; }
    st.andarEl = andarNum;
    salvar();
    render();
    const aliados = aliadosDoSave();
    tela.abrir({
      titulo: `${ini.torre.nome} · Andar ${andarNum}`,
      sub: ini.andar.chefe ? 'Chefe de Andar' : `Nível ${ini.andar.nivel}`,
      arena: ARENA_FALLBACK,
      aliados,
      inimigos: ini.andar.inimigos,
      ritmo: 420,
      save,
      regiao: 1,
      resultadoDireto: true,
      onFim: (venceu, _f, _m, resumo) => {
        const antesXp = capturarXpDaBatalha(save, aliados);
        const res = concluirAndarTorreElemental(save, tid, andarNum, resumo || { venceu: Boolean(venceu) }, { batalhaId: ini.batalhaId });
        if (res.fugiu) { render(); return; }
        if (!res.ok) { mostrarToast(res.motivo || 'Não foi possível registrar o resultado.'); render(); return; }
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        salvar();
        if (res.venceu) st.andarEl = Math.min(TORRES_CFG.maxAndaresElemental, andarNum + 1);
        render();
        const vagas = verificarVagasReliquias(save);
        mostrarResultadoBatalha({
          titulo: res.venceu ? `🏆 ${ini.torre.nome} · Andar ${andarNum}` : `💀 Derrota no Andar ${andarNum}`,
          subtitulo: vagas.motivo || (res.jaPago ? (res.venceu ? 'Vitória já registrada — sem prêmios.' : 'Resultado já registrado — sem prêmios.') : (res.primeiraVitoria ? 'Primeira vitória neste andar!' : ini.torre.nome)),
          venceu: Boolean(res.venceu),
          save,
          premios: res.premios,
          resumo: resumo || { venceu: Boolean(venceu) },
          xpParticipantes,
          podeProxima: Boolean(res.venceu && podeLutarElemental(save, tid, andarNum + 1)),
          rotuloProxima: `Andar ${andarNum + 1} →`,
          onProxima: () => {
            st.andarEl = andarNum + 1;
            render();
            tratarCliqueTorres({ torLutarEl: `${tid}:${andarNum + 1}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st });
          },
          podeRepetir: podeLutarElemental(save, tid, andarNum),
          onRepetir: () => tratarCliqueTorres({ torLutarEl: `${tid}:${andarNum}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st }),
          rotuloVoltar: '🗼 Voltar às Torres',
          onVoltar: () => focarRetornoResultadoTorre(0, 'data-tor-lutar-el', 'data-tor-andar-el'),
        });
      },
    });
    return true;
  }
  if (d.torLutarUn) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const [tid, aStr] = d.torLutarUn.split(':');
    const andarNum = Number(aStr);
    const ini = iniciarAndarTorreUnica(save, tid, andarNum);
    if (!ini.ok) { if (ini.lotada) abrirAvisoVagasTorres(ctx); else mostrarToast(ini.motivo || 'Não foi possível iniciar o andar.'); render(); return true; }
    st.andarUn = andarNum;
    salvar();
    render();
    const aliados = aliadosDoSave();
    tela.abrir({
      titulo: `${ini.torre.nome} · Andar ${andarNum}`,
      sub: ini.andar.chefe ? 'Chefe Único' : `Nível ${ini.andar.nivel}`,
      arena: ARENA_FALLBACK,
      aliados,
      inimigos: ini.andar.inimigos,
      ritmo: 420,
      save,
      regiao: 2,
      resultadoDireto: true,
      onFim: (venceu, _f, _m, resumo) => {
        const antesXp = capturarXpDaBatalha(save, aliados);
        const res = concluirAndarTorreUnica(save, tid, andarNum, resumo || { venceu: Boolean(venceu) }, { batalhaId: ini.batalhaId });
        if (res.fugiu) { render(); return; }
        if (!res.ok) { mostrarToast(res.motivo || 'Não foi possível registrar o resultado.'); render(); return; }
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        salvar();
        if (res.venceu) st.andarUn = Math.min(ini.torre.totalAndares, andarNum + 1);
        render();
        const vagas = verificarVagasReliquias(save);
        mostrarResultadoBatalha({
          titulo: res.venceu ? `🏆 ${ini.torre.nome} · Andar ${andarNum}` : `💀 Derrota no Andar ${andarNum}`,
          // (N215) Vitória já paga não some em silêncio: mostra a tela com o
          // aviso, igual à Elemental (N214).
          subtitulo: vagas.motivo || (res.jaPago ? (res.venceu ? 'Vitória já registrada — sem prêmios.' : 'Resultado já registrado — sem prêmios.') : (res.venceu ? (ini.usaTicket ? 'Repetição com Ticket concluída' : 'Vitória gratuita do dia concluída') : ini.torre.nome)),
          venceu: Boolean(res.venceu),
          save,
          premios: res.premios,
          resumo: resumo || { venceu: Boolean(venceu) },
          xpParticipantes,
          podeProxima: Boolean(res.venceu && podeLutarUnica(save, tid, andarNum + 1)),
          rotuloProxima: `Andar ${andarNum + 1} →`,
          onProxima: () => {
            st.andarUn = andarNum + 1;
            render();
            tratarCliqueTorres({ torLutarUn: `${tid}:${andarNum + 1}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st });
          },
          podeRepetir: podeLutarUnica(save, tid, andarNum),
          onRepetir: () => tratarCliqueTorres({ torLutarUn: `${tid}:${andarNum}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st }),
          rotuloVoltar: '⚔️ Voltar às Torres',
          onVoltar: () => focarRetornoResultadoTorre(1, 'data-tor-lutar-un', 'data-tor-andar-un'),
        });
      },
    });
    return true;
  }
  return false;
}
