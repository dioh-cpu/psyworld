import { NOME_ELEMENTO } from '../core.js';
import { EFEITOS } from './regiao1-batalha-habilidades.js';

const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const n = (valor) => fmt.format(valor);
const pct = (valor) => `${n(valor * 100)}%`;
const unidade = (valor, singular, plural = singular + 's') => `${n(valor)} ${valor === 1 ? singular : plural}`;
const alvo = {
  um: 'Um inimigo', todos: 'Todos os inimigos vivos', aleatorio: 'Inimigos vivos sorteados a cada golpe',
  aliado: 'Um aliado vivo; sem seleção, prioriza quem tem a menor porcentagem de HP',
  aliados: 'Todos os aliados vivos, incluindo quem usa', si: 'O próprio Onírico',
};

function efeitoTexto(e) {
  switch (e.id) {
    case 'sangramento': return `Causa ${pct(e.valorMult || .45)} do Ataque de quem usou em dano por turno (mín. 2).`;
    case 'queimadura': return 'Causa 60% do Ataque de quem usou em dano por turno (mín. 3).';
    case 'veneno': return 'Causa 5% do HP máximo do alvo em dano por turno (mín. 3).';
    case 'regeneracao': return `Recupera ${pct(.07 * (e.fatorForma ?? 1))} do HP máximo do alvo por turno (mín. 2, limitado ao HP perdido).`;
    case 'ataque_alto': return `Aumenta o Ataque em ${pct((Number(e.valor) > 0 ? Number(e.valor) : .3) * (e.fatorForma ?? 1))}.`;
    case 'ataque_baixo': return 'Reduz o Ataque em 30%.';
    case 'defesa_alta': return `Aumenta a Defesa em ${pct((Number(e.valor) > 0 ? Number(e.valor) : .3) * (e.fatorForma ?? 1))}.`;
    case 'defesa_baixa': return 'Reduz a Defesa em 30%.';
    case 'paralisia': return 'A cada turno, 50% de chance de o alvo perder a vez.';
    case 'confusao': return 'A cada turno, 50% de chance de o alvo se atrapalhar e perder a vez.';
    case 'atordoamento':
    case 'congelamento': return 'Impede o alvo de agir.';
    case 'sono': return 'Impede o alvo de agir; acaba se ele sofrer dano.';
    case 'silencio': return 'Impede o uso de habilidades, mas não ataques básicos.';
    case 'provocado': return 'O inimigo mira em quem provocou ao usar golpes de alvo único. Golpes em área não mudam.';
    case 'provocacao': return 'Aumenta a chance de o alvo receber ataques escolhidos automaticamente.';
    case 'escudo': return `Absorve dano equivalente a ${pct(e.pct || .1)} do HP máximo do alvo, antes dos bônus de Luz e de cura.`;
    case 'invencivel': return 'Impede que o alvo receba dano.';
    case 'veloz': return 'Reduz imediatamente em 1 rodada as outras recargas em andamento.';
    case 'panico': {
      if (e.velocidade != null) return `+${pct(e.velocidade)} de Velocidade (uma rodada a menos nas recargas em andamento), +${pct(e.critico)} de chance de crítico e ${pct(e.rouboVida)} de roubo de vida sobre HP retirado. O sangramento permanece.`;
      const panico = EFEITOS.panico;
      return `Reduz imediatamente em 2 rodadas as outras recargas em andamento e recupera ${pct(panico.rouboVida)} do HP que retira dos inimigos. Cada golpe tem ${pct(panico.sangraNoGolpe.chance)} de chance base de causar sangramento por ${unidade(panico.sangraNoGolpe.turnos, 'turno')}.`;
    }
    default: return '';
  }
}

function descreverEfeito(e, proprio = false) {
  const efeito = EFEITOS[e.id];
  return [`${efeito?.nome || e.id}${proprio ? ' em si' : ''} · ${unidade(e.turnos || 2, 'turno')}` +
    (efeito?.debuff && !proprio || (e.chance ?? 1) < 1 ? ` · ${pct(e.chance ?? 1)} de chance base` : ''),
  efeitoTexto(e)];
}

export function detalhesHabilidadeEquipe(h, ficha) {
  const nomeElemento = (id) => NOME_ELEMENTO[id] || id;
  const dados = [
    ['Tipo', h.tipo === 'dano' ? (h.distancia ? 'Dano à distância' : 'Dano corpo a corpo') :
      (h.tipo === 'cura' ? 'Cura' : 'Apoio')],
    ['Alvo', h.alvo === 'aleatorio' && h.maxAlvos ? `Até ${h.maxAlvos} inimigos vivos sorteados por uso` : (alvo[h.alvo] || h.alvo || 'Alvo da habilidade')],
    ['Elemento', nomeElemento(h.elemento || ficha.elemento)],
    ['Recarga base', h.cd > 0 ? unidade(h.cd, 'rodada') : 'Sem recarga'],
  ];
  const detalhes = [];
  if (h.tipo === 'dano') {
    const escala = h.alvo === 'aleatorio' ? 'por golpe' : 'por alvo';
    const ataque = Number(ficha.ataque);
    const referencia = Number.isFinite(ataque)
      ? ` · referência de ${n(ataque * h.mult)} com o Ataque mostrado na Equipe` : '';
    dados.push(['Dano bruto de referência', `${n(h.mult)} × Ataque ${escala}${referencia}.`]);
    detalhes.push(['Dano real', `Varia com a afinidade do elemento do Onírico (${nomeElemento(ficha.elemento)}), defesa e escudos do alvo, crítico, variação do golpe, efeitos e equipamentos.`]);
    if (h.pctVidaMax) detalhes.push(['Dano adicional', `Soma ${pct(h.pctVidaMax)} do HP máximo do alvo; contra chefes, essa parte é limitada a ${n(h.limiteChefe || 4)} × Ataque.`]);
    if (h.alvo === 'aleatorio') detalhes.push(['Golpes', `Até ${unidade(h.golpes || 1, 'golpe')}; pode acertar o mesmo inimigo mais de uma vez.`]);
    if (h.bonusVagaVazia) detalhes.push(['Vagas vazias', `+ ${pct(h.bonusVagaVazia)} de dano por vaga inimiga sem inimigo vivo (até 3 vagas).`]);
    if (h.reinicia) detalhes.push(['Repetição', `Se derrotar um inimigo e ainda houver outro ${h.maxAlvos ? 'alvo sorteado vivo' : 'vivo'}, repete a sequência até ${unidade(h.reinicia.max, 'vez', 'vezes')}, com ${pct(h.reinicia.fator)} do dano da sequência anterior a cada repetição.`]);
    if (h.enxame) detalhes.push(['Enxame', `Atinge todos os inimigos no começo de cada rodada seguinte, por ${unidade(h.enxame.turnos, 'rodada')}: ${n(h.enxame.mult)} × Ataque por alvo e ${pct(h.enxame.chance)} de chance base de veneno por 3 turnos se tirar HP.`]);
  } else {
    const cura = h.tipo === 'cura' ? h.mult : h.cura;
    const luz = ficha.elemento === 'luz';
    if (h.reviver) detalhes.push(['Ressurreição', `Se houver um aliado caído que ainda não foi substituído, traz esse aliado de volta com ${pct(h.reviver)} do HP máximo em vez de curar um aliado vivo.`]);
    if (cura) detalhes.push(['Cura', `Recupera ${pct(cura)} do HP máximo do alvo + 60% do Ataque de quem usa${luz ? ', com bônus de 50% por ser de Luz' : ''}, antes de equipamentos. Limitada ao HP perdido.`]);
    if (h.limpa) detalhes.push(['Purificação', 'Remove os efeitos negativos do alvo.']);
    if (h.escudo && h.escudoAtk != null) detalhes.push(['Escudo', `Só em quem usa: absorve ${pct(h.escudo)} do HP máximo + ${pct(h.escudoAtk)} do Ataque efetivo de quem usa. Dura ${unidade(h.escudoTurnos || 3, 'turno')} próprios.`]);
    else if (h.escudo) detalhes.push(['Escudo', `Absorve dano equivalente a ${pct(h.escudo)} do HP máximo do alvo${luz ? ', com bônus de 50% por ser de Luz' : ''}, antes de equipamentos. Dura ${unidade(h.escudoTurnos || 3, 'turno')}.`]);
    if (h.venenoAoAbsorver) detalhes.push(['Veneno no escudo', `Enquanto o escudo absorve um golpe direto, ${pct(h.venenoAoAbsorver.chance)} de chance de envenenar quem acertou, por ${unidade(h.venenoAoAbsorver.turnos, 'turno')}.`]);
  }
  if (h.provocaInimigos) detalhes.push(['Provocação', `Por ${unidade(h.provocaInimigos, 'turno')}, inimigos vivos miram o Abyssar nos golpes que escolhem alvo. Ataques em área continuam em área.`]);
  if (h.adiantaSuprema) detalhes.push(['Suprema', 'Adianta a carga ou a recarga em um turno, uma vez por uso.']);
  detalhes.push(...(h.efeitos || []).map((e) => descreverEfeito(e, h.alvo === 'si')));
  detalhes.push(...(h.efeitosSi || []).map((e) => descreverEfeito(e, true)));
  if (h.enxame || h.efeitos?.some((e) => h.alvo !== 'si' && EFEITOS[e.id]?.debuff)) {
    detalhes.push(['Chance real de efeitos negativos', 'A precisão, a resistência, a imunidade e o bônus de Trevas podem alterar a aplicação.']);
  }
  return { dados, detalhes };
}

export const CSS_HABILIDADES_EQUIPE = `
  #modal-exp .eq-palco-leitura .eq-hab-lista > li:has(.eq-hab-botao) { display:block; padding:0; }
  #modal-exp .eq-hab-botao { display:grid; grid-template-columns:clamp(28px,4.2vw,64px) minmax(0,1fr) auto; align-items:center;
    gap:clamp(4px,1vw,12px); width:100%; min-height:44px; padding:3px; background:transparent; color:#fff1dd;
    border:1px solid transparent; border-radius:7px; text-align:left; cursor:pointer; overflow-wrap:anywhere; }
  #modal-exp .eq-hab-botao:hover { background:#dcc3a227; border-color:#cfae79; }
  #modal-exp .eq-hab-botao:focus-visible, #modal-exp .eq-hab-dialog button:focus-visible { outline:2px solid #ffe2ad; outline-offset:-2px; }
  #modal-exp .eq-hab-seta { color:#eabf79; font-size:17px; line-height:1; }
  #modal-exp .eq-hab-dialog { box-sizing:border-box; position:fixed; margin:auto; padding:0; width:min(540px, calc(100vw - 32px));
    max-height:calc(100dvh - 24px); border:1px solid #cfae79; border-radius:14px; color:#fff1dd;
    background:#17151f; box-shadow:0 15px 58px #000b; overflow:auto; overscroll-behavior:contain; }
  #modal-exp .eq-hab-dialog::backdrop { background:#07060bc9; }
  #modal-exp .eq-hab-dialog header { position:sticky; top:0; display:flex; align-items:center; justify-content:space-between; gap:12px;
    padding:8px 12px; background:#201a27; border-bottom:1px solid #cb93655e; }
  #modal-exp .eq-hab-dialog h2 { margin:0; color:#ffe2ad; font-size:clamp(16px,3vw,22px); }
  #modal-exp .eq-hab-dialog header button { min-height:44px; padding:4px 9px; border:1px solid #cfae79; border-radius:7px;
    color:#fff1dd; background:#332736; cursor:pointer; white-space:nowrap; }
  #modal-exp .eq-hab-dialog-body { padding:8px 12px 12px; }
  #modal-exp .eq-hab-dialog dl { margin:0; font-size:clamp(12px,2vw,14px); line-height:1.4; }
  #modal-exp .eq-hab-dialog dl > div { display:grid; grid-template-columns:minmax(85px,30%) minmax(0,1fr); gap:7px; padding:4px 0;
    border-bottom:1px solid #e0b18029; }
  #modal-exp .eq-hab-dialog dt { color:#f4d49f; font-weight:700; }
  #modal-exp .eq-hab-dialog dd { margin:0; overflow-wrap:anywhere; }
  #modal-exp .eq-hab-dialog h3 { margin:10px 0 3px; font-size:16px; color:#ffe2ad; }
`;

export function renderHabilidadeEquipe(h, ficha, arteHtml, esc) {
  const { dados, detalhes } = detalhesHabilidadeEquipe(h, ficha);
  const recarga = dados.find(([chave]) => chave === 'Recarga base')?.[1];
  const resumoEfeito = (e, proprio) => `${EFEITOS[e.id]?.nome || e.id}${proprio ? ' em si' : ''} (${e.turnos || 2}t)`;
  const resumo = [
    ...(h.efeitos || []).map((e) => resumoEfeito(e, h.alvo === 'si')),
    ...(h.efeitosSi || []).map((e) => resumoEfeito(e, true)),
  ].join(' · ');
  const pares = (lista) => `<dl>${lista.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>`;
  return `<li data-eq-hab="${esc(h.id)}">
    <button type="button" class="eq-hab-botao" data-eq-hab-abrir aria-haspopup="dialog" aria-label="Detalhes de ${esc(h.nome)}">
      ${arteHtml}<span><b>${esc(h.nome)}</b><small>${h.cd > 0 ? `Recarga: ${esc(recarga)}` : 'Sem recarga'}</small>${resumo ? `<small class="eq-hab-efeito">${esc(resumo)}</small>` : ''}</span>
      <span class="eq-hab-seta" aria-hidden="true">›</span>
    </button>
    <template data-eq-hab-conteudo><header><h2 id="eq-hab-titulo">${esc(h.nome)}</h2><button type="button" data-eq-hab-fechar autofocus>Fechar</button></header>
    <div class="eq-hab-dialog-body">${pares(dados)}${detalhes.length ? `<h3>O que faz</h3>${pares(detalhes)}` : ''}</div></template>
  </li>`;
}

export function instalarDetalhesHabilidadesEquipe(modal) {
  const dialog = document.createElement('dialog');
  dialog.className = 'eq-hab-dialog';
  dialog.setAttribute('aria-labelledby', 'eq-hab-titulo');
  modal.append(dialog);
  let acionador = null;
  modal.addEventListener('click', (event) => {
    const botao = event.target.closest('[data-eq-hab-abrir]');
    if (!botao || modal.dataset.tela !== 'equipe' || dialog.open) return;
    const modelo = botao.parentElement.querySelector('template[data-eq-hab-conteudo]');
    if (!modelo) return;
    acionador = botao;
    dialog.replaceChildren(modelo.content.cloneNode(true));
    dialog.scrollTop = 0;
    dialog.showModal();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-eq-hab-fechar]')) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    // Escape do jogo não deve fechar a Equipe sob o diálogo.
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (acionador?.isConnected) acionador.focus({ preventScroll: true });
    acionador = null;
  });
}
