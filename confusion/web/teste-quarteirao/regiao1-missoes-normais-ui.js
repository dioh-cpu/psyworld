import {
  CAMPANHA_MINI_CFG, statusCapitulosMini,
} from './regiao1-campanha-mini-regras.js';

const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tituloFase = (fase) => fase.nome.startsWith(fase.id + ' ·') ? fase.nome.slice(fase.id.length + 3) : fase.nome;
const tipoFase = { normal: 'Batalha', elite: 'Elite', chefe: 'Chefe do capítulo', escondida: 'Fase escondida' };
const estadoFase = (f) => f.vencida ? 'Concluída' : f.desbloqueada ? 'Disponível' : 'Bloqueada';
const fasesDe = (cap) => cap.escondidaAberta ? [...cap.fasesStatus, cap.escondidaStatus] : cap.fasesStatus;

// statusCapitulo normaliza as chaves da campanha. Use apenas um contêiner local para ler saves antigos sem tocar neles.
export function planoMissoesNormais(save, selecao = {}) {
  const instantaneo = { idle: { campanhaMini: { ...save?.idle?.campanhaMini } } };
  const caps = statusCapitulosMini(instantaneo);
  const proxima = caps.flatMap((cap) => cap.fasesStatus).find((f) => f.desbloqueada && !f.vencida) || null;
  const cap = caps.find((c) => c.capitulo === selecao.capitulo)
    || caps.find((c) => c.capitulo === proxima?.capitulo) || caps.findLast((c) => c.desbloqueado) || caps[0];
  const fases = fasesDe(cap);
  const fase = fases.find((f) => f.id === selecao.fase) || fases.find((f) => f.id === proxima?.id)
    || fases.find((f) => f.desbloqueada && !f.vencida) || fases[0];
  const cm = instantaneo.idle.campanhaMini;
  return { caps, cap, fases, fase, proxima, premioRecebido: Boolean(cm.primeiraVitoriaPagas[fase.id]) };
}

// Ajusta só a lista aninhada; scrollIntoView moveria também o corpo do
// modal e poderia tirar o filtro ou o atalho do objetivo da tela.
export function mostrarSelecaoMissoesNormais(modal) {
  const lista = modal.querySelector('[data-mis-normal-lista]');
  const atual = lista?.querySelector('[data-mis-normal-fase][aria-pressed="true"]');
  if (!atual || !lista.clientHeight) return;
  const { top } = lista.getBoundingClientRect();
  const { top: cima, bottom: baixo } = atual.getBoundingClientRect();
  const inicio = top + lista.clientTop;
  const fim = inicio + lista.clientHeight;
  if (cima < inicio) lista.scrollTop += cima - inicio;
  else if (baixo > fim) lista.scrollTop += baixo - fim;
}

export const CSS_MISSOES_NORMAIS = `
#modal-exp .mc-normais { box-sizing:border-box; min-width:0; min-height:0; max-width:1320px; width:100%; margin:0 auto;
  display:grid; grid-template-rows:auto minmax(0,1fr); gap:8px; color:#f6ede0; }
#modal-exp .mc-normais :is(h4,h5,p) { margin:0; }
#modal-exp .mc-normal-topo { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:6px 14px;
  padding:clamp(8px,1.8vw,18px); border:1px solid #cfa16e7f; border-radius:12px; background:linear-gradient(120deg,#34261eee,#111827ef 76%); }
#modal-exp .mc-normal-topo h4 { color:#ffe7ad; font:700 clamp(15px,2.2vw,28px)/1.16 Georgia,serif; }
#modal-exp .mc-normal-rotulo { font-size:10px; color:#f5dda7; font-weight:700; text-transform:uppercase; letter-spacing:.09em; }
#modal-exp .mc-normal-topo p { font-size:clamp(11px,1.1vw,14px); color:#e3d8c8; }
#modal-exp .mc-normal-grade { display:grid; grid-template-columns:minmax(0,.9fr) minmax(0,1.4fr); gap:8px; min-height:0; }
#modal-exp .mc-normal-lista, #modal-exp .mc-normal-detalhe { box-sizing:border-box; min-width:0; min-height:0;
  display:flex; flex-direction:column; gap:7px; padding:clamp(8px,1.4vw,15px); border-radius:10px;
  border:1px solid #c0a57b57; background:#111927f5; }
#modal-exp .mc-normal-lista select { display:block; box-sizing:border-box; width:100%; min-height:44px; margin-top:3px;
  padding:3px 6px; background:#171f30; color:#fff3dc; border:1px solid #b28b5d; border-radius:6px; font-size:clamp(11px,1.2vw,14px); }
#modal-exp .mc-normal-fases { list-style:none; margin:0; padding:2px 4px; display:grid; align-content:start; gap:5px;
  overflow:auto; overscroll-behavior:contain; max-height:clamp(108px,48dvh,438px); scrollbar-gutter:stable; }
#modal-exp .mc-normal-fases button { display:grid; align-items:center; text-align:left; grid-template-columns:auto minmax(0,1fr) auto; gap:6px;
  box-sizing:border-box; width:100%; min-height:44px; padding:4px 6px; border:1px solid #74634898; border-radius:6px;
  background:#1c2937; color:#fdf3e2; cursor:pointer; }
#modal-exp .mc-normal-fases button[aria-pressed="true"] { background:#3a2c24; border-color:#f1bb73; box-shadow:inset 3px 0 #f1bb73; }
#modal-exp .mc-normal-fases button b { font-size:12px; overflow-wrap:anywhere; }
#modal-exp .mc-normal-fases button small { font-size:10px; color:#d4d9df; }
#modal-exp .mc-normal-fases button[data-estado="Concluída"] small { color:#adf5ba; }
#modal-exp .mc-normal-fases button[data-estado="Disponível"] small { color:#f7d798; }
#modal-exp .mc-normal-fase-id { color:#f7d798; font-weight:750; font-size:11px; font-variant-numeric:tabular-nums; }
#modal-exp .mc-normal-progresso { width:100%; height:7px; accent-color:#e9b861; }
#modal-exp .mc-normal-detalhe { overflow:auto; scrollbar-gutter:stable; overscroll-behavior:contain; }
#modal-exp .mc-normal-detalhe h4 { color:#ffe5a7; font:700 clamp(16px,2vw,25px)/1.15 Georgia,serif; }
#modal-exp .mc-normal-detalhe h5 { color:#f1d6a1; font-size:12px; margin-bottom:3px; }
#modal-exp .mc-normal-detalhe p, #modal-exp .mc-normal-detalhe li { font-size:clamp(11px,1.15vw,14px); line-height:1.3; }
#modal-exp .mc-normal-detalhe ul { margin:4px 0; padding-left:18px; }
#modal-exp .mc-normal-caixa { padding:6px 8px; border:1px solid #cab89035; border-radius:6px; background:#212b395e; }
#modal-exp .mc-normal-recompensas { display:flex; flex-wrap:wrap; gap:4px; }
#modal-exp .mc-normal-recompensas span { border-radius:4px; background:#47392a; padding:4px 6px; color:#ffedb8; font-size:11px; }
#modal-exp .mc-normal-acoes { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
#modal-exp .mc-normais :is(button,select):focus-visible { outline:2px solid #ffe7ab; outline-offset:1px; }
#modal-exp .mc-normais :is(.mc-normal-topo,.mc-normal-acoes) button { min-height:44px; }
@media(max-height:450px) and (orientation:landscape) {
  #modal-exp .mc-normais { min-height:100%; height:100%; gap:5px; }
  #modal-exp .mc-normal-topo { padding:5px 7px; }
  #modal-exp .mc-normal-grade { gap:5px; }
  #modal-exp .mc-normal-lista, #modal-exp .mc-normal-detalhe { gap:4px; padding:5px 6px; }
  #modal-exp .mc-normal-fases { max-height:none; min-height:0; }
}
@media(max-height:340px) and (orientation:landscape) {
  /* Em telas muito baixas, o corpo da página rola sem esmagar as áreas clicáveis internas. */
  #modal-exp .mc-normais { height:auto; min-height:auto; grid-template-rows:auto auto; }
  #modal-exp .mc-normal-grade { align-items:start; }
  #modal-exp .mc-normal-fases { max-height:145px; min-height:44px; }
  #modal-exp .mc-normal-detalhe { overflow:visible; }
}
@media(max-width:520px) and (orientation:portrait) {
  #modal-exp .mc-normal-grade { grid-template-columns:minmax(0,1fr); }
  #modal-exp .mc-normal-fases { max-height:200px; }
}
`;

function rotulosRecompensas(fase) {
  // Não mantém uma segunda tabela de pagamentos. Os valores são decididos pela fase real.
  const rotulos = ['🪙 Ouro', '💎 Diamantes', '✨ XP por Onírico', '🧪 Poção de XP'];
  if (fase.tipo === 'chefe') {
    rotulos.push(`🎟️ ${CAMPANHA_MINI_CFG.ticketsPorCapitulo} Tickets Permanentes na conclusão do capítulo`);
    if (fase.capitulo % CAMPANHA_MINI_CFG.ticketsSemanaisCada === 0) rotulos.push(`🎫 ${CAMPANHA_MINI_CFG.ticketsSemanaisQtd} Tickets Semanais`);
  }
  return rotulos.map((p) => `<span>${esc(p)}</span>`).join('');
}

export function renderizarMissoesNormais(save, st = {}) {
  const { caps, cap, fases, fase, proxima, premioRecebido } = planoMissoesNormais(save, st);
  const feitas = cap.fasesStatus.filter((f) => f.vencida).length;
  const faseAtual = proxima?.id === fase.id;
  const bloqueio = !cap.desbloqueado
    ? `Conclua o Capítulo ${cap.capitulo - 1} para liberar estas fases.`
    : `Vença a fase ${fase.capitulo}-${fase.numero - 1} para continuar.`;
  const pronto = proxima
    ? `<div><span class="mc-normal-rotulo">Próximo objetivo</span><h4>Vencer a fase ${esc(proxima.id)}</h4>
      <p>${esc(tituloFase(proxima))} · Nv. recomendado ${esc(proxima.nivel)}</p></div>
      <button type="button" class="btn-pri" data-mis-normal-ir="${esc(proxima.id)}" data-mis-normal-atalho>Ir ao objetivo</button>`
    : '<div><span class="mc-normal-rotulo">Campanha Mini</span><h4>Campanha concluída</h4><p>Revisite as fases para conquistar estrelas e abrir caminhos escondidos.</p></div>';
  return `<div class="mc-normais" data-mis-normais>
    <header class="mc-normal-topo">${pronto}</header>
    <div class="mc-normal-grade">
      <section class="mc-normal-lista" aria-label="Roteiro por capítulo">
        <label class="mc-normal-rotulo">Capítulo<select data-mis-normal-cap>${caps.map((c) =>
          `<option value="${c.capitulo}" ${c.capitulo === cap.capitulo ? 'selected' : ''}>${c.capitulo} · ${esc(c.nome)}${c.desbloqueado ? '' : ' (bloqueado)'}</option>`).join('')}</select></label>
        <div class="mc-normal-rotulo">${feitas}/${cap.fasesStatus.length} fases vencidas · ${cap.estrelas}/${cap.estrelasMax}★</div>
        <progress class="mc-normal-progresso" value="${feitas}" max="${cap.fasesStatus.length}" aria-label="Fases vencidas no capítulo"></progress>
        <ol class="mc-normal-fases" data-mis-normal-lista aria-label="Fases do capítulo">${fases.map((f) => `<li>
          <button type="button" data-mis-normal-fase="${esc(f.id)}" data-estado="${estadoFase(f)}" aria-pressed="${f.id === fase.id}">
            <span class="mc-normal-fase-id">${esc(f.id)}</span><b>${esc(tipoFase[f.tipo] || tituloFase(f))}</b>
            <small>${f.id === proxima?.id ? 'Próxima' : f.vencida ? `✓ ${f.estrelas}★` : f.desbloqueada ? 'Disponível' : '🔒 Bloqueada'}</small>
          </button></li>`).join('')}</ol>
      </section>
      <section class="mc-normal-detalhe" aria-labelledby="mc-normal-titulo">
        <span class="mc-normal-rotulo">${esc(tipoFase[fase.tipo] || 'Fase')} · ${faseAtual ? 'Próximo objetivo' : estadoFase(fase)}</span>
        <h4 id="mc-normal-titulo">${esc(fase.id)} · ${esc(tituloFase(fase))}</h4>
        <p>Nível recomendado: ${esc(fase.nivel)} · ${fase.ondas?.length || 1} onda(s)${fase.vencida ? ` · Melhor resultado: ${fase.estrelas}★` : ''}</p>
        <div class="mc-normal-caixa">
          <h5>Objetivos de 3 estrelas</h5>
          <ul><li>Vencer a batalha.</li><li>Terminar com todos os aliados vivos.</li>
            ${fase.condicaoEstrela3?.texto ? `<li>${esc(fase.condicaoEstrela3.texto)}.</li>` : ''}</ul>
        </div>
        ${!faseAtual ? `<div class="mc-normal-acoes">${fase.desbloqueada
          ? `<button type="button" class="btn-pri" data-mis-normal-ir="${esc(fase.id)}">Abrir fase na Campanha Mini</button>`
          : `<p>🔒 ${esc(bloqueio)}</p>`}</div>` : ''}
        <div class="mc-normal-caixa">
          <h5>Recompensa base da primeira vitória${premioRecebido ? ' · recebida' : ''}</h5>
          <div class="mc-normal-recompensas">${rotulosRecompensas(fase)}</div>
          ${fase.tipo === 'elite' || fase.tipo === 'escondida' ? `<p>Relíquia ${fase.tipo === 'elite' ? 'comum' : 'rara'}, se houver espaço na bolsa.</p>` : ''}
          ${fase.tipo === 'chefe' ? '<p>Inclui essências do capítulo.</p>' : ''}
        </div>
      </section>
    </div>
  </div>`;
}
