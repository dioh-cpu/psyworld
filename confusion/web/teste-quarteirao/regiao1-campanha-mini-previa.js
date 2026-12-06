import { marcaElementos } from './regiao1-icone-elemento.js';
import { ELEMENTOS, NOME_ELEMENTO } from '../core.js';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { multiplicadorElementalDeCombate } from './regiao1-estrategia-regras.js';
import { medirSilhuetaDaArte, retratoDoEncontro } from './regiao1-batalha-tela.js';
import { CHEFES_R2 } from './regiao2-altos-ambar.js';
const RETRATOS_CHEFES_R2 = new Map(Object.values(CHEFES_R2).map(({ nome, sprite }) => [nome, sprite.replace(/^([.][.]\/)+/, '')]));

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nomeEl = (el) => NOME_ELEMENTO[el] || 'Normal';
const chaveTipos = ({ elemento, elementoSecundario }) => elementoSecundario ? `${elemento}/${elementoSecundario}` : elemento;
const nomeTipos = (tipos) => tipos.split('/').map(nomeEl).join(' / ');
const multContra = (elemento, alvo) => multiplicadorElementalDeCombate({ elemento }, alvo);

export function enquadrarRetratoPrevia(img) {
  medirSilhuetaDaArte(img);
  img.dataset.carregado = '1';
}

export function previaFase(fase) {
  const listas = fase.ondas?.length ? fase.ondas : [fase.inimigos || []];
  const ondas = listas.map((grupo) => grupo.slice(0, 6).map(([especie, nivel, el, op = {}]) => {
    const f = retratoDoEncontro(especie, nivel, op, fase.capitulo, true);
    const elemento = (!f.substituido && el) || ELEMENTO_DA_ESPECIE[f.especie] || 'neutro';
    const secundario = ESPECIES[f.especie]?.elementoSecundario;
    return { nome: f.nome, nivel, elemento, ...(secundario && secundario !== elemento ? { elementoSecundario: secundario } : {}), retrato: RETRATOS_CHEFES_R2.get(f.nome) || f.retrato, chefe: !!op.chefe, elite: !!op.elite };
  }));
  const inimigos = ondas.flat();
  const ataques = ELEMENTOS.map((ataque) => {
    const vulneraveis = inimigos.filter((i) => multContra(ataque, i) > 1);
    return {
      ataque, contra: [...new Set(vulneraveis.map(chaveTipos))], cobertura: vulneraveis.length,
      resistem: inimigos.filter((i) => multContra(ataque, i) < 1).length,
    };
  }).filter((d) => d.cobertura > 0).sort((a, b) =>
    b.cobertura - a.cobertura || a.resistem - b.resistem || nomeEl(a.ataque).localeCompare(nomeEl(b.ataque), 'pt-BR')
  );
  // A recomendação geral é resumida; as fraquezas do chefe aparecem à parte.
  const chefesUnicos = new Map(inimigos.filter(i => i.chefe).map(i => [`${i.nome}:${chaveTipos(i)}`, i]));
  const chefes = [...chefesUnicos.values()].map((i) => ({
    nome: i.nome, elemento: i.elemento, ...(i.elementoSecundario ? { elementoSecundario: i.elementoSecundario } : {}),
    fraquezas: ELEMENTOS.filter(ataque => multContra(ataque, i) > 1),
  }));
  return { ondas, ataques, chefes };
}

export function renderPreviaFase(fase) {
  if (!fase.desbloqueada) return `<section class="cm-box cm-previa-fase" data-cm-previa-fase="${esc(fase.id)}"><b>🔒 Fase bloqueada</b><p>Avance na campanha para ver os inimigos e as vantagens elementais desta fase.</p></section>`;
  const { ondas, ataques, chefes } = previaFase(fase);
  const dicas = ataques.slice(0, 3).map(({ ataque, contra }) =>
    `<li><strong>${esc(nomeEl(ataque))}</strong> <span>contra ${esc(contra.map(nomeTipos).join(', '))}</span></li>`
  ).join('');
  const dicasChefes = chefes.map(({ nome, fraquezas, ...tipos }) =>
    `<li data-cm-previa-chefe><strong>${esc(nome)} · ${esc(nomeTipos(chaveTipos(tipos)))}</strong> <span>${fraquezas.length
      ? `· Vulnerável a ${esc(fraquezas.map(nomeEl).join(', '))}`
      : '· Sem fraqueza elemental'}</span></li>`
  ).join('');
  return `<section class="cm-box cm-previa-fase" data-cm-previa-fase="${esc(fase.id)}" aria-label="Prévia da fase">
    <div class="cm-previa-meta"><span>Nível recomendado <b>${esc(fase.nivel)}</b></span><span><b>${ondas.length}</b> ${ondas.length === 1 ? 'onda' : 'ondas'}</span></div>
    ${dicas || dicasChefes ? `<div class="cm-previa-dicas"><b>Ataques com vantagem</b><ul>${dicasChefes}${dicas}</ul><small>A vantagem depende do tipo do golpe contra todos os elementos do alvo.</small></div>` : ''}
    <h5>Inimigos por onda</h5>
    ${ondas.map((inimigos, idx) => `<details class="cm-previa-onda" name="cm-previa-ondas" ${idx === 0 ? 'open' : ''}>
      <summary><b>Onda ${idx + 1}</b><span>${inimigos.length} ${inimigos.length === 1 ? 'inimigo' : 'inimigos'}</span></summary>
      <ul>${inimigos.map((i) => `<li class="cm-previa-inimigo${i.chefe ? ' chefe' : ''}">
        <span class="cm-previa-retrato" aria-hidden="true"><span>✦</span><img data-cm-retrato loading="lazy" decoding="async" src="../../../${esc(i.retrato)}" alt=""></span>
        <div><b>${esc(i.nome)}</b><small class="cm-previa-tipos"><span>Nv. ${esc(i.nivel)}</span><span>${marcaElementos(i.elemento, i.elementoSecundario)}</span><span>${i.chefe ? ' · Chefe' : i.elite ? ' · Elite' : ''}</span></small></div>
      </li>`).join('')}</ul>
    </details>`).join('')}
  </section>`;
}

export const CSS_PREVIA_FASE = `
.cm-previa-fase{background:linear-gradient(145deg,#24314b,#131a2d 55%,#15132a);border-color:#8f7859}
.cm-previa-fase p{margin:6px 0 0;color:#e5eaf4}
.cm-previa-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 8px;color:#ead4b4}
.cm-previa-meta b{color:#fff3d0}
.cm-previa-dicas{margin:7px 0;padding:5px 7px;border-radius:6px;border:1px solid #537870;background:#102b29;color:#dbf6ee}
.cm-previa-dicas ul,.cm-previa-onda ul{margin:3px 0 0;padding:0;list-style:none}
.cm-previa-dicas li{margin:2px 0;line-height:1.2}
.cm-previa-dicas strong{color:#b5ffe3}
.cm-previa-dicas small{display:block;color:#c3d8d4;line-height:1.2;margin-top:4px}
.cm-previa-fase h5{font-size:inherit;margin:7px 0 3px;color:#ffe4ae}
.cm-previa-onda{border-top:1px solid #605b69;margin:0}
.cm-previa-onda summary{display:flex;min-height:34px;align-items:center;gap:6px;justify-content:space-between;padding:0 4px;color:#ffe4ae;cursor:pointer;list-style:none}
.cm-previa-onda summary::-webkit-details-marker{display:none}
.cm-previa-onda summary:before{content:'›';font-size:16px}
.cm-previa-onda[open] summary:before{transform:rotate(90deg)}
.cm-previa-onda summary span{margin-left:auto;color:#d4dbea}
.cm-previa-onda summary:focus-visible{outline:2px solid #8cd8ff;outline-offset:-2px}
.cm-previa-onda ul{display:grid;gap:3px}
.cm-previa-inimigo{min-width:0;display:grid;grid-template-columns:39px minmax(0,1fr);align-items:center;gap:7px;padding:3px 5px;background:#1a2237;border:1px solid #494d60;border-radius:6px}
.cm-previa-inimigo.chefe{border-color:#b79b6b}
.cm-previa-inimigo b,.cm-previa-inimigo small{display:block;line-height:1.22;overflow-wrap:anywhere}
.cm-previa-inimigo small{color:#e2d2bf;margin-top:2px}
.cm-previa-inimigo .cm-previa-tipos{display:flex;align-items:center;flex-wrap:wrap;gap:2px 5px}
.cm-previa-tipos>span:empty{display:none}
.cm-previa-retrato{position:relative;display:grid;place-items:center;aspect-ratio:1;min-width:0;background:radial-gradient(#51617e,#141b2a);border-radius:4px;color:#aebfdc;font-size:18px}
.cm-previa-retrato img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.cm-previa-retrato:has(img[data-carregado])>span{visibility:hidden}
.cm-previa-retrato:has(img[hidden])>img{display:none}
@media(max-height:500px){.cm-previa-inimigo{grid-template-columns:32px minmax(0,1fr)}.cm-previa-onda summary{min-height:37px}}
`;
