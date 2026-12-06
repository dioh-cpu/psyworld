import { retratoDoEncontro } from './regiao1-batalha-tela.js';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { marcaElementos } from './regiao1-icone-elemento.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function renderInimigosTorre(inimigos, regiao, liberado) {
  if (!liberado || !inimigos?.length) return '';
  return `<section class="torre-encontro" aria-label="Inimigos do andar"><h5>Inimigos do andar</h5>
    <ul>${inimigos.map(([especie, nivel, tipo, op = {}]) => {
      const f = retratoDoEncontro(especie, nivel, op, regiao);
      const elemento = (!f.substituido && tipo) || ELEMENTO_DA_ESPECIE[f.especie] || 'neutro';
      const secundario = ESPECIES[f.especie]?.elementoSecundario;
      return `<li data-tor-inimigo class="${op.chefe ? 'torre-inimigo-chefe' : ''}">
        <span class="torre-inimigo-arte" aria-hidden="true">${f.retrato ? `<img src="../../../${esc(f.retrato)}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true">` : ''}</span>
        <span><b>${esc(f.nome)}</b><small>Nv. ${esc(nivel)}${op.chefe ? ' · Chefe' : ''}</small><small>${marcaElementos(elemento, secundario)}</small></span>
      </li>`;
    }).join('')}</ul></section>`;
}
