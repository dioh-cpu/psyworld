import { ARTE_DA_ESPECIE, ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { arteDaFormaAliado, prepararAliadoDaArena, spriteVisualArena } from './regiao1-batalha-tela.js';
import { apresentacaoElemento, marcaElementos } from './regiao1-icone-elemento.js';
import { bonusDoMembro } from './regiao1-halloween-regras.js';
import { classeDaEspecie, formaEfetiva, infoClasse } from './regiao1-progressao.js';
import { objetivoComposicaoMini } from './regiao1-mini-objetivo-time.js';
import { arteVisualInicial, ehShinyInicial, elementoDaRoupaInicial, idleVisualInicial, shinyInicialComArtePropria, shinyInicialComAssetProprio, estiloPreviaIdleInicial, urlIdleVisualInicial } from './regiao1-iniciais-visuais.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { prepararArteBanner } from './regiao1-banner-enquadramento.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function equipeDaPreviaMini(save) {
  if (!save?.idle) return Array(4).fill(null);
  const slots = Array(4).fill(null);
  for (const { m, vaga } of membrosFormacao(save.idle)) slots[vaga] = m;
  return slots;
}

export const idsDaPreviaMini = (slots) => slots.map(m => m?.uid || null);

// Comparar por indivíduo, não por nome: dois Oníricos da mesma espécie
// podem ter stats diferentes e ocupar vagas distintas.
export const vagasMudadasPreviaMini = (antes, depois) =>
  depois.flatMap((uid, vaga) => uid !== antes[vaga] ? [vaga] : []);

// Veja o requisito antes de clicar, sem alterar a formação manual ou os
// critérios da estrela. A classificação é a mesma usada na arena.
export function avisoComposicaoPreviaMini(fase, slots, equipe) {
  const objetivo = objetivoComposicaoMini(fase?.condicaoEstrela3);
  if (!objetivo || fase?.escondida) return '';
  // N186 — a classificação é a mesma usada na arena: vale o primário (com o
  // override `elemento` do membro, como em prepararAliadoDaArena) ou o
  // secundário do catálogo.
  const confere = (m) => {
    if (!m?.especie) return false;
    if (objetivo.campo === 'classe') return classeDaEspecie(m.especie) === objetivo.valor;
    const primario = elementoDaRoupaInicial(m) || m.elemento || ELEMENTO_DA_ESPECIE[m.especie] || 'neutro';
    return primario === objetivo.valor || ESPECIES[m.especie]?.elementoSecundario === objetivo.valor;
  };
  const presentes = (slots || []).filter(confere).length;
  if (presentes >= objetivo.minimo) return '';
  const disponiveis = (equipe || []).filter(confere).length;
  if (disponiveis >= objetivo.minimo) {
    return '3ª estrela: falta cumprir a condição na formação atual. Auto formar inclui os Oníricos necessários quando a equipe pode comportar a troca.';
  }
  const alvo = objetivo.campo === 'classe' ? infoClasse(objetivo.valor).nome : `elemento ${apresentacaoElemento(objetivo.valor).nome}`;
  return `3ª estrela: sua coleção tem ${disponiveis} de ${objetivo.minimo} Oníricos do requisito (${alvo}). Você pode lutar, mas precisa completar a condição para ganhar essa estrela.`;
}

function artePrevia(m, estatico = false) {
  const forma = formaEfetiva(m.especie, m.formaFase);
  // Inicial F1 com visual novo: a arte/idle da variante (normal, grátis ou
  // shiny) vence a arte antiga persistida, como nas outras superfícies.
  const arteNova = forma === 1 ? arteVisualInicial(m) : null;
  const arte = arteNova || [m.arteForma, m.arte, arteDoIndividuo(m), arteDaFormaAliado(m.especie, forma), ARTE_DA_ESPECIE[m.especie]]
    .find(x => typeof x === 'string' && x.startsWith('assets/')) || null;
  if (!arte) return '';
  const marcaSementil = m.especie === 'Sementil' && forma === 1 ? ' data-cm-idle-sementil' : '';
  // Shiny sem arte própria (ex.: Nebulimperatriz) recebe o filtro brilhante
  // também na arte parada; sem ele a prévia mostrava a cor normal.
  const filtroArte = ehShinyInicial(m) && !shinyInicialComArtePropria(m) ? attrsBrilhante(m) : '';
  // data-arte-banner: corta só o transparente (no retrato de 24px a arte 16:9 virava um ponto).
  if (estatico) return `<img src="../../../${esc(arte)}" alt="" decoding="async"${marcaSementil}${filtroArte} data-arte-banner onerror="this.remove()">`;
  // Idle novo é vídeo WebM: a prévia toca o idle real da variante em vez da
  // arte parada. Com movimento reduzido, fica a arte parada da variante.
  const idle = forma === 1 ? idleVisualInicial(m) : null;
  const reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (idle && !reduzirMovimento) {
    // Shiny sem idle próprio toca o idle normal: sem o
      // filtro brilhante a prévia mostrava a cor normal. Sem capa (poster): a
      // arte parada é outra pose; até o primeiro quadro fica só o fundo.
        const filtro = ehShinyInicial(m) && !shinyInicialComAssetProprio(m) ? attrsBrilhante(m) : '';
          return `<video src="${esc(urlIdleVisualInicial(idle))}" data-espera-idle${estiloPreviaIdleInicial(idle)} autoplay muted loop playsinline preload="auto"${marcaSementil}${filtro} onloadeddata="this.removeAttribute('data-espera-idle')" onerror="this.remove()"></video>`;
  }
  const lado = spriteVisualArena({ ...m, arte, lado:'a', formaVisual: forma });
  return `<img src="${esc(lado.src)}" alt=""${lado.escalaX < 0 ? ' data-cm-espelha' : ''}${marcaSementil || (lado.idleSementil ? ' data-cm-idle-sementil' : '')}${filtroArte} data-arte-banner onerror="this.remove()">`;
}

export function prepararEquipeDaMini(m) {
  return { uid: m.uid, especie: m.especie, nivel: m.nivel || 1, bonus: bonusDoMembro(m) };
}

export function atributosPreviaMini(save, slots) {
  if (!save?.idle) return [];
  // O resolvedor de relíquias normaliza contêineres; simular numa cópia
  // assegura que só olhar a equipe não altere o progresso ou equipamento.
  const copia = { ...save, idle: {
    ...save.idle,
    reliquias: structuredClone(save.idle.reliquias),
    armasUnicas: structuredClone(save.idle.armasUnicas),
  } };
  return slots.map((m, i) => m ? prepararAliadoDaArena(prepararEquipeDaMini(m), i, { save: copia, campanhaMini: true }) : null);
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function renderEquipePreviaMini(slots, feedback = null, save = null, painel = false) {
  prepararArteBanner();
  const atributos = atributosPreviaMini(save, slots);
  const ativos = slots.filter(Boolean).length;
  const mensagem = feedback?.erro ? feedback.erro
    : feedback ? feedback.vagas.length
      ? (feedback.vagas.length === 1 ? '1 vaga atualizada.' : `${feedback.vagas.length} vagas atualizadas.`)
      : 'Formação mantida. A sugestão é a mesma para esta fase.'
      : '';
  return `<aside class="cm-equipe-pre" data-cm-equipe-pre aria-label="Equipe atual">
    <header><h4>Equipe atual</h4><span aria-label="${ativos} de 4 vagas ocupadas">${ativos}/4</span></header>
    ${mensagem ? `<p class="cm-eq-retorno" role="status">${esc(mensagem)}</p>` : ''}
    ${feedback?.risco ? `<button type="button" class="cm-btn" data-cm-auto-formar="${esc(feedback.fase)}" data-cm-forcar-objetivo="1" title="Inclui o Onírico abaixo do nível recomendado, dificultando terminar com todos vivos">Incluir mesmo assim</button>` : ''}
    <ol>${slots.map((m,i) => {
      const alterada = feedback?.vagas.includes(i);
      const u = atributos[i];
      const tipo = u ? apresentacaoElemento(u.elemento) : null;
      const anterior = feedback?.nomesAntes?.[i] || 'Vazia';
      return `<li data-cm-equipe-vaga="${i+1}" aria-label="Vaga ${i+1}${alterada ? ` alterada, antes ${esc(anterior)}` : ''}: ${m ? esc(m.especie) : 'vazia'}" ${alterada ? `data-cm-vaga-alterada title="Antes: ${esc(anterior)}"` : ''} ${m ? 'data-cm-vaga-ocupada' : ''}>
        <span class="cm-eq-retrato">${m ? artePrevia(m, painel) : ''}<span aria-hidden="true">${m ? '◇' : '+'}</span></span>
        <span class="cm-eq-texto"><small class="cm-eq-vaga-label">Vaga ${i+1}${alterada ? ' · Alterada' : ''}</small><b>${m ? esc(m.especie) : 'Vazia'}</b>${m ? `<small data-cw-nivel-uid="${esc(m.uid)}">Nv.${esc(m.nivel || 1)}</small>` : ''}</span>
        ${u ? `<span class="cm-eq-tipo">${painel ? marcaElementos(u.elemento, u.elementoSecundario) : `<span style="color:${tipo.cor}">${esc(tipo.nome)}</span>`} · ${esc(infoClasse(m.especie).nome)}</span>
        <dl class="cm-eq-stats" aria-label="Atributos no início da batalha">${[
          ['HP',u.hpMax],['ATQ',u.atk],['DEF',u.def],['VEL',u.velocidadeNivel * (1 + (u.velMutacao || 0))],
        ].map(([k, n]) => `<div><dt>${k}</dt><dd>${numero.format(n)}</dd></div>`).join('')}</dl>` : ''}
        ${m ? `<button type="button" class="cm-eq-ficha" data-cm-ficha-uid="${esc(m.uid)}" aria-label="Ficha de ${esc(m.especie)} da vaga ${i+1}">Ficha</button>` : ''}
      </li>`;
    }).join('')}</ol>
  </aside>`;
}

export const CSS_EQUIPE_PREVIA_MINI = `
.cm-body:has(.cm-mapa-wrap.cm-com-equipe){max-width:none;margin-inline:0;padding-inline:clamp(8px,1.1vw,20px)}
.cm-mapa-wrap.cm-com-equipe{grid-template-columns:minmax(0,1fr) clamp(220px,23vw,330px) clamp(170px,16vw,290px)}
.cm-com-equipe .cm-mapa-col,.cm-com-equipe .cm-ficha{min-width:0}
.cm-com-equipe .cm-ficha h4 span:first-child{overflow-wrap:anywhere;min-width:0}
.cm-com-equipe .cm-ficha-scroll{overscroll-behavior:contain}
.cm-com-equipe .cm-mapa-viewport{min-width:0}
.cm-com-equipe .cm-mapa-viewport .cm-mapa-canvas{min-width:340px}
.cm-equipe-pre{min-height:0;min-width:0;display:flex;flex-direction:column;align-self:start;max-height:100%;overflow:auto;overscroll-behavior:contain;
  padding:9px;gap:7px;border:1px solid #776757;border-radius:10px;background:linear-gradient(145deg,#292225,#151021);box-sizing:border-box;color:#fff2e5}
.cm-equipe-pre header{display:flex;justify-content:space-between;align-items:center;gap:4px;color:#ffdfac}
.cm-equipe-pre h4,.cm-equipe-pre p,.cm-equipe-pre ol{margin:0}
.cm-equipe-pre h4{font:700 clamp(13px,1.55vw,22px)/1.2 Georgia,serif}
.cm-equipe-pre header span{font-size:12px;color:#f7e4cb}
.cm-equipe-pre ol{list-style:none;display:grid;align-content:start;gap:5px;padding:0}
.cm-equipe-pre li{display:grid;grid-template-columns:clamp(34px,4.9vw,63px) minmax(0,1fr);gap:6px;align-items:center;border:1px solid #75626b;background:#231d30;
  border-radius:7px;min-width:0;padding:3px}
.cm-equipe-pre li:not([data-cm-vaga-ocupada]){border-style:dashed;background:#201a28}
.cm-equipe-pre li[data-cm-vaga-alterada]{border-color:#a9dfdc;background:#203740}
.cm-eq-retrato{display:grid;place-items:center;aspect-ratio:1;background:radial-gradient(ellipse,#4a3a44,#242232);border-radius:5px;overflow:hidden;color:#d3bcb2;font-size:16px}
.cm-eq-retrato img,.cm-eq-retrato video{display:block;width:100%;height:100%;max-height:63px;object-fit:contain}
.cm-eq-retrato video[data-espera-idle]{opacity:0}
.cm-eq-retrato img[data-cm-espelha]{transform:scaleX(-1)}
/* A cauda e a respiração do idle quase desaparecem no retrato de 24 px. */
.cm-equipe-pre li:has([data-cm-idle-sementil]){grid-template-columns:clamp(46px,4.9vw,63px) minmax(0,1fr)}
.cm-eq-retrato:has(img) span,.cm-eq-retrato:has(video) span{display:none}
.cm-eq-texto>b,.cm-eq-texto>small{display:block;overflow-wrap:anywhere}
.cm-eq-texto>b{font-size:clamp(11px,1.4vw,16px);line-height:1.17}
.cm-eq-texto>small,.cm-eq-retorno{color:#e7d6c8;font-size:11px;line-height:1.18}
.cm-eq-tipo{grid-column:1/-1;font-size:11px;color:#f2decd;overflow-wrap:anywhere}
.cm-eq-stats{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin:0;font:11px/1.2 system-ui}
.cm-eq-stats div{background:#332a40;border-radius:3px;padding:2px;min-width:0}
.cm-eq-stats dt{color:#f2decd;font-size:9px}
.cm-eq-stats dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.cm-eq-ficha{grid-column:1/-1;justify-self:stretch;min-height:29px;border:1px solid #a3a8c3;border-radius:4px;color:#fff;background:#3b3953;cursor:pointer}
.cm-eq-ficha:focus-visible{outline:2px solid #fff;outline-offset:1px}
.cm-eq-retorno{padding:5px;border-left:2px solid #a9dfdc;background:#243741;color:#e7fff9}
@media(max-width:920px),(max-height:460px){
  .cm-mapa-wrap.cm-com-equipe{grid-template-columns:minmax(0,1fr) clamp(166px,29vw,246px) clamp(130px,23vw,175px);gap:5px}
  .cm-equipe-pre{padding:5px;gap:4px}
  .cm-equipe-pre ol{gap:3px}
  .cm-equipe-pre li{grid-template-columns:31px minmax(0,1fr);gap:3px;padding:2px}
  .cm-eq-texto>small,.cm-eq-retorno{font-size:10px}
  .cm-eq-ficha{min-height:44px}
  .cm-eq-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cm-eq-tipo{font-size:10px}
  .cm-eq-stats dt{font-size:8px}
  .cm-eq-stats dd{font-size:10px}
  .cm-com-equipe .cm-acoes:has([data-cm-auto-formar]){grid-template-columns:repeat(2,minmax(0,1fr))}
  .cm-com-equipe .cm-acoes .cm-btn{min-height:44px;white-space:normal}
}
@media (orientation:landscape) and (min-width:571px) and (max-height:390px){
  .cm-com-equipe.vale-outono .cm-mapa-viewport .cm-mapa-canvas{min-width:0}
  .cm-equipe-pre ol{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cm-equipe-pre li{position:relative;grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center;gap:1px;padding:1px}
  .cm-equipe-pre li::before{position:absolute;top:1px;left:3px;font-size:8px;color:#e8d6c8;content:attr(data-cm-equipe-vaga)}
  .cm-equipe-pre li[data-cm-vaga-alterada]::after{position:absolute;top:0;right:2px;font-size:10px;color:#c1f9f3;content:'↻'}
  .cm-equipe-pre li[data-cm-vaga-ocupada]{grid-template-columns:minmax(0,1fr)}
  .cm-equipe-pre li:has([data-cm-idle-sementil]){grid-template-columns:minmax(0,1fr)}
  .cm-eq-retrato{width:24px;height:24px}
  .cm-eq-retrato:has([data-cm-idle-sementil]){width:min(46px,100%);height:auto}
  .cm-eq-tipo,.cm-eq-stats{width:100%}
  .cm-eq-texto>b{font-size:9px;line-height:1.06}
  .cm-eq-texto>small{font-size:8px}
  .cm-eq-vaga-label{display:none!important}
  #modal-campanha-mini .cm-shell:has(.cm-com-equipe) .cm-top{flex-wrap:nowrap}
  #modal-campanha-mini .cm-shell:has(.cm-com-equipe) .cm-dir{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap}
  #modal-campanha-mini .cm-shell:has(.cm-com-equipe) .cm-dir>.modal-recursos{flex-wrap:nowrap;flex:none}
  #modal-campanha-mini .cm-shell:has(.cm-com-equipe) .cm-dir>:is(a,button){flex:none}
  #modal-campanha-mini .cm-shell:has(.cm-com-equipe) .cm-top>div:nth-child(2){max-width:32%}
  .cm-com-equipe .cm-baus{display:grid;grid-template-columns:minmax(48px,.8fr) repeat(3,minmax(0,1fr));gap:3px;padding:4px}
  .cm-com-equipe .cm-baus>span{font-size:10px!important;overflow-wrap:anywhere}
  .cm-com-equipe .cm-baus .cm-bau-cartao{min-height:44px;min-width:0;padding:3px;gap:2px;overflow-wrap:anywhere}
  .cm-com-equipe .cm-baus .cm-bau-arte{width:22px;height:19px;flex:none}
}
/* Em paisagem baixa, duas linhas de ações e a repetição zeravam a área de
   detalhes da fase (inclusive o baú). Mantém as ações numa única linha. */
@media (orientation:landscape) and (min-width:571px) and (max-height:340px){
  .cm-com-equipe .cm-acoes:has([data-cm-auto-formar]){grid-template-columns:repeat(4,minmax(0,1fr))}
  .cm-com-equipe .cm-acoes .cm-btn{font-size:9px;overflow-wrap:anywhere}
  .cm-com-equipe .cm-ficha{overflow-y:auto}
  .cm-com-equipe .cm-ficha-scroll{min-height:44px}
}
@media(max-width:570px),(max-width:680px) and (orientation:portrait){
  .cm-mapa-wrap.cm-com-equipe{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;overflow:visible;flex:none}
  .cm-com-equipe .cm-mapa-viewport{min-height:210px}
  .cm-com-equipe .cm-ficha{overflow:visible}
  .cm-equipe-pre{max-height:none;overflow:visible}
  .cm-equipe-pre ol{grid-template-columns:repeat(2,minmax(0,1fr))}
}
`;
