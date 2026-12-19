import { xpPara, xpTotal, fatorRitmoXp } from './regiao1-progressao.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { formaExibidaDoIndividuo } from './regiao1-nomes-formas.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
import { attrsBrilhante } from './regiao1-brilhante.js';

function estadoXp(m) {
  const nivel = Math.max(1, Math.floor(Number(m.nivel) || 1));
  const base = xpTotal(nivel);
  const bruto = Number(m.xp);
  const xp = Number.isFinite(bruto) ? Math.max(base, bruto) : base;
  const progresso = Math.max(0, Math.min(100, (xp - base) * 100 / xpPara(nivel)));
  return { nivel, xp, progresso };
}

// Captura o elenco que entrou na luta, mas lê seu XP imediatamente antes do
// pagamento. XP de poções/Idle enquanto a arena estava minimizada não vaza aqui.
export function capturarXpDaBatalha(save, aliados = null) {
  const equipe = save?.idle?.equipe || [];
  const participantes = aliados || (save?.idle ? membrosFormacao(save.idle).map(({ m }) => m) : []);
  return [...new Map(participantes.filter(a => a?.uid).map(a => [a.uid, a])).values()].flatMap(a => {
    const m = equipe.find(m => m.uid === a.uid);
    if (!m) return [];
    const forma = formaExibidaDoIndividuo(m);
    // Shiny sem arte própria mostra a arte normal: o retrato precisa do filtro
    // brilhante (inicial F1 shiny já vem com a arte shiny colorida, sem filtro).
    const brilhante = (m.shiny === true || m.brilhante === true) && !shinyInicialComArtePropria(m);
    return [{ uid: m.uid, nome: forma?.nome || m.especie, especie: m.especie, brilhante, arte: arteVisualInicial(m) || m.arte || forma?.arte || a.arte || arteDoIndividuo(m) || ARTE_DA_ESPECIE[m.especie], ...estadoXp(m) }];
  });
}

// O save guarda XP na unidade da tabela; acima do Nv.100 cada ponto dessa unidade custa
// fatorRitmoXp(n) pontos de XP ganho (ritmo v2). O placar mostra o XP ganho de verdade,
// o mesmo número do prêmio "XP por Onírico", somando nível a nível.
export function xpGanhoReal(xpAntes, xpDepois) {
  let total = 0;
  let x = Math.max(0, Number(xpAntes) || 0);
  const fim = Math.max(x, Number(xpDepois) || 0);
  let nivel = 1;
  while (xpTotal(nivel + 1) <= x) nivel++;
  while (x < fim) {
    const limite = Math.min(fim, xpTotal(nivel + 1));
    total += (limite - x) * fatorRitmoXp(nivel);
    x = limite;
    nivel++;
  }
  return Math.round(total);
}

export function medirXpDaBatalha(save, antes) {
  const equipe = save?.idle?.equipe || [];
  return antes.flatMap(a => {
    const m = equipe.find(m => m.uid === a.uid);
    if (!m) return [];
    const depois = estadoXp(m);
    return [{ uid: a.uid, nome: a.nome, especie: a.especie, brilhante: a.brilhante === true, arte: a.arte, antes: a, depois, ganho: xpGanhoReal(a.xp, depois.xp) }];
  });
}

export const CSS_RESULTADO_XP = `
.rb-xp-membros{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;list-style:none;margin:0;padding:0;text-align:left}
.rb-xp-membro{min-width:0;display:grid;grid-template-columns:32px minmax(0,1fr);gap:4px 6px;padding:6px 8px;background:#111c33;border-radius:7px}
.rb-xp-membro img{width:32px;height:32px;object-fit:contain;grid-column:1;grid-row:1}
.rb-xp-identidade{grid-column:2;display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;font-size:11px}
.rb-xp-identidade b{color:#f8fafc}.rb-xp-identidade small{color:#a7e6ff}
.rb-xp-faixas{grid-column:1/-1;display:grid;gap:4px;font-size:10.5px;color:#cbd5e1}
.rb-xp-barra{height:6px;margin-top:2px;border-radius:9px;background:#293853;position:relative;overflow:hidden;display:block}
.rb-xp-barra>i{height:100%;position:absolute;top:0}.rb-xp-barra>.antes{background:#8e9aac}.rb-xp-barra>.avanco{background:#38bdf8}
@media(max-width:380px){.rb-xp-membros{grid-template-columns:1fr}}
`;

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const pct = valor => num.format(valor < 100 ? Math.floor(valor * 10) / 10 : 100);
function barra(anterior, atual) {
  return `<span aria-hidden="true" class="rb-xp-barra"><i class="antes" style="left:0;width:${anterior}%"></i>${atual > anterior ? `<i class="avanco" style="left:${anterior}%;width:${atual-anterior}%" data-rb-xp-avanco></i>` : ''}</span>`;
}

export function renderXpDaBatalha(dados) {
  if (!Array.isArray(dados) || !dados.length) return '';
  return `<section class="rb-sec" aria-label="XP dos Oníricos" data-rb-xp-real><div class="rb-sec-tit">XP dos Oníricos</div><ul class="rb-xp-membros">${dados.map(({ uid, arte, nome, especie, brilhante, antes, depois, ganho }) => {
    const subiu = antes.nivel < depois.nivel;
    const a = antes.progresso, d = depois.progresso;
    const src = arte && (/^(?:https?:\/\/|\.\.\/)/.test(arte) ? arte : `../../../${arte}`);
    return `<li class="rb-xp-membro" data-rb-xp-uid="${esc(uid)}" data-rb-xp-ganho="${ganho}">
      ${src ? `<img src="${esc(src)}" data-arte-banner${brilhante ? attrsBrilhante({ especie: especie || nome, shiny: true }) : ''} alt="" onerror="this.remove()">` : ''}
      <div class="rb-xp-identidade"><b>${esc(nome)}</b><small>Nv. ${antes.nivel}${subiu ? ` → ${depois.nivel}` : ''} · ${ganho > 0 ? '+' : ''}${num.format(ganho)} XP</small></div>
      <div class="rb-xp-faixas">${subiu
        ? `<div>Antes · Nv. ${antes.nivel} · ${pct(a)}%${barra(a, ganho > 0 ? 100 : a)}</div><div>Agora · Nv. ${depois.nivel} · ${pct(d)}%${ganho > 0 ? barra(0, d) : barra(d, d)}</div>`
        : `<div>Antes ${pct(a)}% → Agora ${pct(d)}%${barra(a, ganho > 0 ? d : a)}</div>`}</div></li>`;
  }).join('')}</ul></section>`;
}
