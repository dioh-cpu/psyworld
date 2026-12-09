import { TORRES_ELEMENTAIS_CATALOGO, TORRES_UNICAS_CATALOGO } from './regiao1-torres-regras.js';

const fmt = new Intl.NumberFormat('pt-BR');
const saldo = (x) => Number.isFinite(Number(x)) ? Math.max(0, Math.floor(Number(x))) : 0;
const icone = (nome) => `../../../assets/confusion/interface/kit-v2/recursos/${nome}.png`;
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function saldosTicketsHud(save) {
  const idle = save?.idle, exp = idle?.exp, hw = idle?.hw;
  return {
    invocacao: [
      ['Permanente', saldo(exp?.tickets)], ['Semanal', saldo(exp?.ticketsSemanais)],
      ['Halloween (sazonal)', saldo(hw?.tickets)],
    ],
    torres: [
      ...[...TORRES_ELEMENTAIS_CATALOGO, ...TORRES_UNICAS_CATALOGO]
        .map(t => [t.nome || t.id, saldo(idle?.torres?.tickets?.[t.id])]).filter(([,n]) => n > 0),
    ],
  };
}

export function sincronizarSaldosHud(save, raiz = document) {
  const valores = {
    ouro: fmt.format(saldo(save?.recompensas?.gold)),
    diamante: fmt.format(saldo(save?.recompensas?.diamantes)),
    doce: fmt.format(saldo(save?.idle?.hw?.doces)),
  };
  for (const no of raiz.querySelectorAll('[data-cw-saldo]')) {
    const valor = valores[no.dataset.cwSaldo];
    if (typeof valor === 'string' && no.textContent !== valor) no.textContent = valor;
  }
}

export function sincronizarSaldosENiveisHud(save, raiz = document) {
  sincronizarSaldosHud(save, raiz);
  const equipe = new Map((save?.idle?.equipe || []).map(m => [m.uid, m.nivel || 1]));
  for (const no of raiz.querySelectorAll('[data-cw-nivel-uid]')) {
    const nivel = equipe.get(no.dataset.cwNivelUid);
    if (nivel != null && no.textContent !== `Nv.${nivel}`) no.textContent = `Nv.${nivel}`;
  }
}


export function renderRecursosHud(save) {
  const { invocacao, torres } = saldosTicketsHud(save);
  const linhas = (pares) => pares.map(([nome,n]) => `<div><dt>${esc(nome)}</dt><dd>${fmt.format(n)}</dd></div>`).join('');
  const moeda = (nome, chave, quantidade, iconeSrc) => `<span class="modal-rec-pill" title="${nome}"><img class="kit-rec-ico" src="${iconeSrc || icone(chave)}" alt="${nome}"> <span data-cw-saldo="${chave}">${fmt.format(saldo(quantidade))}</span></span>`;
  return `${moeda('Ouro', 'ouro', save?.recompensas?.gold)}
    ${moeda('Diamantes', 'diamante', save?.recompensas?.diamantes)}
    ${moeda('Doces de Halloween', 'doce', save?.idle?.hw?.doces, '../../../assets/confusion/interface/eventos/halloween/itens/doce.webp')}
    <details class="cw-tickets-hud"><summary class="modal-rec-pill"><img class="kit-rec-ico" src="${icone('ticket')}" alt=""> Tickets <span aria-hidden="true">▾</span></summary>
      <div class="cw-tickets-painel" tabindex="0" aria-label="Saldos de tickets"><b>Tickets de invocação</b><dl>${linhas(invocacao)}</dl>
        ${torres.length ? `<b>Tickets de Torres</b><dl>${linhas(torres)}</dl>` : ''}</div>
    </details>`;
}
