import { confirmarGastoDiamantes } from './regiao1-confirmar-diamantes.js';
// Interface de Domadores Auxiliares (4 Oníricos + 1 Domador de Apoio sem ocupar vaga)
import {
  DOMADORES_CFG,
  DOMADORES_POR_ID,
  domadorDesbloqueavelPorProgresso,
  listarDomadores,
  desbloquearDomador,
  selecionarDomadorAtivo,
  usarPocaoXpDomador,
  xpTotalDomadorAuxiliar,
  xpParaProximoNivelDomador,
} from './regiao1-domadores-regras.js';
import { CSS_DOMADORES_PAINEL } from './regiao1-domadores-painel-css.js';
import { hwDe } from './regiao1-halloween-regras.js';
import { criarTravaAcaoRepetida } from './regiao1-criacao-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IMG = (p) => `../../../${p}`;

function retratoDomador(d) {
  if (d.id === 'azazel') return IMG('assets/confusion/interface/descanso-v1/avatar-azazel.webp');
  if (d.arte?.retrato) return IMG(d.arte.retrato);
  return IMG('assets/confusion/interface/descanso-v1/avatar-azazel.webp');
}

function fmtPassiva(p) {
  if (!p) return '';
  const partes = [];
  if (p.vidaPct) partes.push(`Vida +${Math.round(p.vidaPct * 100)}%`);
  if (p.ataquePct) partes.push(`Ataque +${Math.round(p.ataquePct * 100)}%`);
  if (p.defesaPct) partes.push(`Defesa +${Math.round(p.defesaPct * 100)}%`);
  if (p.critico) partes.push(`Crítico +${Math.round(p.critico * 100)}%`);
  return partes.join(' · ');
}

export function resumoDomadorAtivoHtml(save) {
  const lista = listarDomadores(save);
  const ativo = lista.find((d) => d.ativo) || lista[0];
  if (!ativo) return '';
  return `<div class="bl" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
    <div style="display:flex;align-items:center;gap:8px">
      <img src="${retratoDomador(ativo)}" alt="${esc(ativo.nome)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1px solid #38bdf8" />
      <div style="font-size:12px">
        <b>🛡️ Domador de Apoio: ${esc(ativo.nome)}</b> <span class="tag">Nv.${ativo.nivel}</span> <span class="mut">(não ocupa vaga)</span>
        <div style="font-size:11px;color:#fde68a">${esc(fmtPassiva(ativo.passivaAtual))}</div>
      </div>
    </div>
    <button class="btn-sec" data-aba="1">Trocar Domador →</button>
  </div>`;
}

export function renderizarPainelDomadores(save) {
  const lista = listarDomadores(save);
  const pocs = hwDe(save)?.pocoes || {};
  const portes = [['p', 'P'], ['m', 'M'], ['g', 'G']];
  const fmt = new Intl.NumberFormat('pt-BR');

  const topo = `<header class="dom-aux-intro">
    <h4 id="dom-aux-titulo">Domadores Auxiliares</h4>
    <p>Um aliado de apoio para os quatro Oníricos, sem ocupar vaga na formação.</p>
  </header>`;

  const cards = lista.map((d) => {
    const estado = d.ativo ? 'ativo' : d.desbloqueado ? 'disponivel' : 'bloqueado';
    const status = d.ativo ? 'Em apoio' : d.desbloqueado ? 'Disponível' : 'Bloqueado';
    const xpMax = xpParaProximoNivelDomador(d.nivel);
    const progresso = Math.max(0, Math.min(xpMax, d.xp - xpTotalDomadorAuxiliar(d.nivel)));
    const habs = (d.habilidades || []).map((hb) => `<li class="dom-aux-skill">
      <span aria-hidden="true">${esc(hb.icone || '✨')}</span>
      <div><div class="dom-aux-skill-head"><b>${esc(hb.nome)}</b><span class="dom-aux-recarga">Recarga ${hb.cd} ${hb.cd === 1 ? 'turno' : 'turnos'}</span></div>
      <p>${esc(hb.desc || '')}</p></div>
    </li>`).join('');

    const acoes = d.desbloqueado
      ? `<div class="dom-aux-acoes">
          <button class="${d.ativo ? 'btn-sec' : 'btn-pri'}" data-dom-sel="${esc(d.id)}" ${d.ativo ? 'disabled' : ''}>${d.ativo ? '✓ Em apoio' : 'Escolher como apoio'}</button>
          <div class="dom-aux-botoes" role="group" aria-label="Poções de XP do auxiliar">
            ${portes.map(([id, rotulo]) => {
              const pocao = `pocao_xp_${id}`;
              const qtd = Number(pocs[pocao]) || 0;
              return `<button class="btn-sec" data-dom-xp="${esc(d.id)}:${pocao}" ${qtd > 0 && d.nivel < DOMADORES_CFG.nivelMax ? '' : 'disabled'}>🧪 XP ${rotulo} · ${fmt.format(qtd)}</button>`;
            }).join('')}
          </div>
        </div>`
      : `<div class="dom-aux-acoes">
          <p>${esc(d.obtencao?.descricao || 'Bloqueado')}</p>
          <div class="dom-aux-botoes">
            ${d.elegivelPorProgresso ? `<button class="btn-pri" data-dom-desbl="${esc(d.id)}:0">Desbloquear grátis</button>` : ''}
            ${d.obtencao?.custoDiamantes ? `<button class="btn-sec" data-dom-desbl="${esc(d.id)}:1">Desbloquear · ${fmt.format(d.obtencao.custoDiamantes)} 💎</button>` : ''}
          </div>
        </div>`;

    return `<article class="dom-aux-card" data-domador="${esc(d.id)}" aria-labelledby="dom-aux-nome-${esc(d.id)}">
      <div class="dom-aux-heroi">
        <figure class="dom-aux-retrato"><img src="${esc(d.id !== 'azazel' && d.arte?.idle ? IMG(d.arte.idle) : retratoDomador(d))}" alt="" /></figure>
        <div class="dom-aux-ident">
          <span class="dom-aux-status" data-estado="${estado}">${status}</span>
          <h4 id="dom-aux-nome-${esc(d.id)}" tabindex="-1">${esc(d.nome)}</h4>
          <p>${esc(d.titulo)}</p>
          <div class="dom-aux-nivel"><b>Nv. ${d.nivel}/${DOMADORES_CFG.nivelMax}</b>
            ${d.nivel < DOMADORES_CFG.nivelMax ? `<progress value="${progresso}" max="${xpMax}" aria-label="XP de ${esc(d.nome)}"></progress><span>${fmt.format(progresso)} / ${fmt.format(xpMax)} XP</span>` : '<span>Nível máximo</span>'}
          </div>
        </div>
      </div>
      <section class="dom-aux-passiva" aria-label="Passiva">
        <h5>Passiva · ${esc(d.passiva?.nome)}</h5><p>${esc(fmtPassiva(d.passivaAtual))}</p>
        <small>${esc(d.passiva?.desc || '')}</small>
      </section>
      ${acoes}
      <section class="dom-aux-habilidades" aria-label="Habilidades">
        <h5>Habilidades</h5><ul class="dom-aux-skill-list">${habs}</ul>
      </section>
    </article>`;
  }).join('');

  return `<style>${CSS_DOMADORES_PAINEL}</style><section class="dom-aux" aria-labelledby="dom-aux-titulo">${topo}<div class="dom-aux-lista">${cards}</div></section>`;
}

const travaPocaoDomador = criarTravaAcaoRepetida();

export function tratarCliqueDomadores(d, { save, salvar, mostrarToast, render, getSave = () => globalThis.regiao1?.save?.() ?? save, origem = globalThis.document?.activeElement }) {
  if (d.domSel) {
    const r = selecionarDomadorAtivo(save, d.domSel);
    if (r.ok) { salvar(); mostrarToast(`🛡️ ${r.domador.nome} selecionado como Domador de apoio!`); render(); }
    else mostrarToast(r.motivo || 'Não foi possível selecionar.');
    return true;
  }
  if (d.domDesbl) {
    const [id, pagarStr] = d.domDesbl.split(':');
    const concluir = (pagarDiamantes) => {
      const r = desbloquearDomador(save, id, { pagarDiamantes });
      if (r.ok) { salvar(); mostrarToast(`🔓 ${r.domador.nome} desbloqueado!`); render(); }
      else mostrarToast(r.motivo || 'Requisitos não atendidos.');
    };
    const def = Object.hasOwn(DOMADORES_POR_ID, id) ? DOMADORES_POR_ID[id] : null;
    const custo = def?.obtencao?.custoDiamantes;
    if (pagarStr !== '1' || !custo || domadorDesbloqueavelPorProgresso(save, id) ||
        save?.idle?.domadores?.desbloqueados?.[id]) {
      concluir(false);
      return true;
    }
    confirmarGastoDiamantes({
      titulo: 'Desbloquear Domador',
      descricao: def.nome,
      custo,
      saldo: Number(save?.recompensas?.diamantes) || 0,
      botaoOrigem: origem,
      validar: () => getSave() === save && Number(save?.recompensas?.diamantes) >= custo,
      aoConfirmar: () => concluir(true),
    });
    return true;
  }
  if (d.domXp) {
    // Duplo clique usava a poção 2×: o botão recriado continua habilitado
    // enquanto houver saldo e o Domador não estiver no nível máximo.
    if (!travaPocaoDomador(`domXp:${d.domXp}`)) return true;
    const [id, pocId] = d.domXp.split(':');
    const r = usarPocaoXpDomador(save, id, pocId, 1);
    if (r.ok) { salvar(); mostrarToast(`✨ +${r.xpGanho} XP para o Domador (Nv.${r.nivel})!`); render(); }
    else mostrarToast(r.motivo || 'Sem poções.');
    return true;
  }
  return false;
}
