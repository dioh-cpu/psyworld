import { origensMidiaR2, midiaR2SemDuplicataPreview, midiaR2Preview, aplicarMidiaComReserva } from './regiao1-midia-r2-preview.js';
// Poses de ataque na arena. Cada Onírico ilustrado tem `ataque-0N.png` ao lado da arte da forma N (mesmo quadro e mesma escala;
// todas viradas para a DIREITA). A arena troca para a pose no momento do golpe e volta ao repouso sem piscar: a pose é uma
// segunda imagem, já decodificada, sobreposta à de repouso e alinhada pelo mesmo ponto dos pés; só a visibilidade muda.
import { dadosVisualNebulimperatriz, IDLE_SHINY_NEBULIMPERATRIZ } from './regiao1-nebulimperatriz-arena.js';
import { LINHAS } from '../species.js';
import { CAIXAS_ANIMACOES } from './regiao1-animacoes-caixas.js';
import { ehIdleR2, ehInicialComVisualNovo, idleVisualInicial, IDLE_SHINY_BRASINHA_R2, urlIdleVisualInicial } from './regiao1-iniciais-visuais.js';

// Caminho da pose de ataque a partir da arte da forma em uso (ou da espécie, nas linhas iniciais). null = sem pose cadastrada.
// Poses com enquadramento diferente da arte de repouso (o corpo encolhe na troca): ficam desligadas até a arte ser refeita
const POSE_DESLIGADA = new Set(['Ignavor', 'Brasinha', 'Ignaraz', 'Abobrisco']); // Sem trocar para as poses antigas durante ataques do Abobrisco.
export function arteAtaque(especie, arte) {
  if (POSE_DESLIGADA.has(especie)) return null;
  if (especie === 'Abyssar') return null; // a pose antiga não combina com a arte da capa; as habilidades dele são os vídeos
  const lin = LINHAS.find((l) => l.inicial === especie || l.atual === especie || l.evolucao === especie);
  if (lin) { const f = [lin.inicial, lin.atual, lin.evolucao].indexOf(especie) + 1; return `assets/confusion/interface/estrategia/reinos/existentes/${lin.id}/ataque-0${f}.png`; }
  const m = /^(.*\/)0([123])(?:-[^/]+)?\.(?:png|webp)$/.exec(arte || '');
  return m ? `${m[1]}ataque-0${m[2]}.png` : null;
}

const decodificadas = new Map(); // caminho → Promise<HTMLImageElement|null>
export function carregarPose(src) {
  if (!decodificadas.has(src)) {
    const carregar = (url, remoto = false) => {
      const im = new Image();
      if (remoto) im.crossOrigin = 'anonymous';
      im.src = url;
      return im.decode().then(() => im, () => null);
    };
    const remotos = origensMidiaR2(src);
    decodificadas.set(src, (async () => {
      if (!remotos.length) return carregar(src);
      for (const remoto of remotos) {
        let prazo;
        const escolha = await Promise.race([
          carregar(remoto,true),
          new Promise(ok => { prazo = setTimeout(() => ok(null),1800); }),
        ]);
        clearTimeout(prazo);
        if (escolha) return escolha;
      }
      return midiaR2SemDuplicataPreview(src) ? null : carregar(src);
    })());
  }
  return decodificadas.get(src);
}
// Criaturas cuja pose não existe (preenchido em tempo de execução, para o relatório de pendências)
export const SEM_POSE = new Set();

// Controle de pose de uma unidade na arena. `base` = <img> de repouso já recortada (objectViewBox) pela arena; `bbox` devolve a
// caixa do conteúdo (frações do quadro). lado 'a' fica voltado para a direita; 'i', para a esquerda (espelho).
export function criarPose({ fig, base, src, lado, escalaX = 1, zoom = 1, bbox, especie }) {
  const caminho = `../../../${src}`;
  let ov = null, falhou = false, tempo = 0;
  async function preparar() {
    if (ov || falhou) return Boolean(ov);
    const im = await carregarPose(caminho);
    if (!im) { falhou = true; SEM_POSE.add(especie); return false; }
    ov = im.cloneNode();
    ov.className = 'pose-ataque';
    ov.alt = '';
    ov.draggable = false;
    ov.style.visibility = 'hidden';
    fig.append(ov);
    return true;
  }
  function mostrar(ligar, ms = 0) {
    clearTimeout(tempo);
    const animAtivo = fig?.dataset?.animAtivo === '1';
    if (animAtivo) {
      // Quando o loop de vídeo estiver tocando, arte parada e pose de ataque permanecem escondidas
      if (fig?.dataset) delete fig.dataset.poseAtiva;
      if (ov) ov.style.visibility = 'hidden';
      if (base) base.style.visibility = 'hidden';
      return;
    }
    if (!ov) { if (ligar) preparar(); return; }
    if (!ligar) {
      if (fig?.dataset) delete fig.dataset.poseAtiva;
      ov.style.visibility = 'hidden';
      if (base && fig?.dataset?.esperaIdle !== '1') base.style.visibility = 'visible';
      return;
    }
    const b = bbox(), bw = base.offsetWidth, bh = base.offsetHeight, nw = base.naturalWidth, nh = base.naturalHeight;
    if (!b || !bw || !bh || !nw) return;
    const sx = bw / ((b.x1 - b.x0) * nw), sy = bh / ((b.y1 - b.y0) * nh), W = nw * sx, H = nh * sy, ox = b.x0 * W, oy = b.y0 * H;
    const sinal = lado === 'a' ? 1 : -1;
    if (fig?.dataset) fig.dataset.poseAtiva = '1';
    ov.style.cssText = `position:absolute;left:${base.offsetLeft - ox}px;top:${base.offsetTop - oy}px;width:${W}px;height:${H}px;max-width:none;object-fit:fill;pointer-events:none;transform-origin:${ox + bw / 2}px ${oy + bh}px;transform:scale(${sinal * Math.abs(escalaX) * zoom},${zoom});visibility:visible`;
    base.style.visibility = 'hidden'; // as duas imagens já estão decodificadas: a troca acontece no mesmo quadro
    const vLoop = fig?.querySelector?.('video.anim-loop');
    if (vLoop) vLoop.style.visibility = 'hidden';
    if (ms) tempo = setTimeout(() => mostrar(false), ms);
  }
  return { preparar, mostrar, existe: () => Boolean(ov) };
}

// Animações em vídeo transparente (WebM VP9 com alfa) entregues em assets/confusion/animacoes/<especie>/{idle,andar}-{frente,direita,costas,esquerda}.webm.
// Padrão de animações v2:
// - Preferência: 4 vistas (esquerda, direita, frente, costas) — NÃO espelhar quando esquerda existir.
// - Vídeos legados de 3 vistas (sem esquerda): espelhar `direita` SOMENTE se a espécie for simétrica.
// - Mesma escala e linha dos pés (bottom:0 / object-position:center bottom) entre `idle` e `andar`.
// Espécies sem vídeo publicado mantêm a arte parada + pose de ataque sem disparar 404.
// Por forma: '<slug>-f1'/'-f2'/'-f3' (cada evolução tem o próprio loop); '<slug>' sozinho vale para todas as formas
export const ANIMACOES_V2_ESPECIES = new Set([
  'cervomusgo-f1', 'cervomusgo-f2', 'cervomusgo-f3',
  // Identidades/formas confirmadas nos README do lote banner permanente e do
  // reparo de animações iniciais. Cada forma recebe seu próprio loop.
  'ambarasa-f2', 'brasinha-f1', 'bronzelo-f2', 'calquelon-f2', 'cobrabufalo-f2', 'colmeiro-f2',
  'falesario-f2', 'florivel-f3', 'ignaraz-f3', 'ignavor-f2', 'latonhorn-f2',
  'gotalume-f1', 'lavandria-f2', 'melifalcao-f2', 'sementil-f1', 'tatuveludo-f2', 'trovoresta-f2',
  'vaelirion-f3', 'ventassol-f2', 'vesprata-f2', 'voltabelha-f2', 'xistolim-f1', 'zunifaisca-f2',
]);
// Metadados por slug: { temEsquerda?: boolean, simetrica?: boolean } (padrão: temEsquerda=true, simetrica=true)
export const ANIMACOES_V2_META = new Map([
  // Os vídeos têm frente, direita e costas; por decisão do usuário, a vista
  // esquerda usa o vídeo da direita espelhado no runtime.
  ...[
    'ambarasa-f2', 'brasinha-f1', 'bronzelo-f2', 'calquelon-f2', 'cobrabufalo-f2', 'colmeiro-f2',
    'falesario-f2', 'florivel-f3', 'ignaraz-f3', 'ignavor-f2', 'latonhorn-f2',
    'gotalume-f1', 'lavandria-f2', 'melifalcao-f2', 'sementil-f1', 'tatuveludo-f2', 'trovoresta-f2',
    'ventassol-f2', 'vesprata-f2', 'voltabelha-f2', 'xistolim-f1', 'zunifaisca-f2',
  ].map((slug) => [slug, { temEsquerda: false, simetrica: true }]),
  // Neste lote os nomes direita/costas vieram trocados nos dois clipes.
  ['vaelirion-f3', { temEsquerda: false, simetrica: true, arquivos: { direita: 'costas', costas: 'direita' } }],
]);

const slugAnim = (esp) => String(esp || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function resolverAnimacaoOnirico(especie, acao = 'idle', direcao = 'direita', forma = null) {
  const base = slugAnim(especie), comForma = forma ? `${base}-f${forma}` : null;
  const sl = comForma && ANIMACOES_V2_ESPECIES.has(comForma) ? comForma : base; // nunca usa o loop de outra forma
  if (!sl || !ANIMACOES_V2_ESPECIES.has(sl)) return null;
  const meta = ANIMACOES_V2_META.get(sl) || {};
  const temEsquerda = meta.temEsquerda !== false;
  const simetrica = meta.simetrica !== false;
  const dir = ['frente', 'costas', 'direita', 'esquerda'].includes(direcao) ? direcao : 'direita';
  // Estes dois arquivos do lote antigo têm todos os quadros vazios. Mantém
  // a arte estática nessas vistas, em vez de recortar um alfa que não existe.
  if (sl === 'trovoresta-f2' && acao === 'idle' && (dir === 'frente' || dir === 'costas')) return null;
  const url = (d) => `../../../assets/confusion/animacoes/${sl}/${acao}-${meta.arquivos?.[d] || d}.webm`;
  if (dir === 'esquerda') {
    if (temEsquerda) {
      return {
        url: url('esquerda'),
        espelhar: false,
        fallbackSimetrico: simetrica ? url('direita') : null,
      };
    }
    if (!simetrica) return null; // criatura assimétrica sem vista esquerda dedicada: não espelhar
    return {
      url: url('direita'),
      espelhar: true,
      fallbackSimetrico: null,
    };
  }
  return {
    url: url(dir),
    espelhar: false,
    fallbackSimetrico: null,
  };
}

export function urlAnimacaoOnirico(especie, acao = 'idle', direcao = 'direita', forma = null) {
  return resolverAnimacaoOnirico(especie, acao, direcao, forma)?.url || null;
}

// Conferência visual na arena (idle/andar separados): nestes arquivos
// "direita" o focinho está para a esquerda. Não muda as vistas do Refúgio.
const CLIP_DIREITA_OLHA_ESQUERDA_ARENA = {
  'florivel-f3': ['idle', 'andar'],
  'latonhorn-f2': ['andar'],
  'lavandria-f2': ['andar'],
  'vesprata-f2': ['idle', 'andar'],
  'voltabelha-f2': ['idle', 'andar'],
  'zunifaisca-f2': ['idle'],
};
// Piloto do Vale: somente F1 e somente as ações/vistas entregues.
// O catálogo geral (Refúgio, Equipe e Idle em tempo real) continua intacto.
const LOOPS_VALE_ARENA = new Map([
  // Recorte da região de alfa conjunta com folga. Ignorar a margem externa
  // alinha ao chão como o PNG, sem alterar a escala entre repouso e marcha.
  ['Hortinha', { idle: 'inset(2.2876% 2.1875%)', escala: 1.15 }],
  ['Mentinho', { idle: 'inset(2.0833% 2.2436% 2.381%)', andar: 'inset(2.0833% 2.2436% 2.381%)' }],
  ['Manguito', { idle: 'inset(2.5362% 2.7344%)', andar: 'inset(2.5362% 2.7344%)' }],
  ['Musguito', { andar: 'inset(3.9773% 2.5%)' }],
]);

const BRASINHA_NORMAL_LATERAL = 'brasinha-f1/idle-normal-lateral-20261209.webm';

export function resolverAnimacaoArena(especie, acao, direcao, forma, visual = 0, { visualInicial = 'normal', shiny = false } = {}) {
  // Inicial F1 com visual novo: idle lateral (normal, roupa grátis ou shiny
  // com asset próprio) em toda a arena; shiny sem idle próprio usa o idle
  // da roupa com o filtro de cor do brilhante.
  if (ehInicialComVisualNovo(especie) && forma === 1 && acao === 'idle'
      && ['direita', 'esquerda'].includes(direcao)) {
    const idle = idleVisualInicial({ especie, formaFase: 1, visualInicial, shiny });
    if (idle) return {
      url: urlIdleVisualInicial(idle),
      espelhar: direcao === 'esquerda', fallbackSimetrico: null, exigirAlfa: true, pilotoVale: true,
      ...(idle === IDLE_SHINY_BRASINHA_R2 ? { paletaShinyPropria: true } : {}),
    };
  }
  if (especie === 'Nebulimperatriz' && ['idle', 'idle-escudo'].includes(acao) && ['direita', 'esquerda'].includes(direcao)) {
    if (visual === null) return {
      url: `../../../${IDLE_SHINY_NEBULIMPERATRIZ}`, espelhar: direcao === 'esquerda',
      exigirAlfa: true, caixaAlfa: 'inset(5% 18% 7% 15%)', paletaShinyPropria: true,
    };
    const v = dadosVisualNebulimperatriz(visual);
    const escudo = acao === 'idle-escudo';
    return { url: `../../../${escudo ? v.idleEscudo : v.idle}`, espelhar: direcao === 'esquerda',
      exigirAlfa: true, caixaAlfa: escudo ? v.caixaEscudo : v.caixaIdle };
  }
  if (especie === 'Carvalhópio') {
    if (forma !== 3 || acao !== 'idle' || !['direita', 'esquerda'].includes(direcao)) return null;
    return { url: '../../../assets/confusion/animacoes/carvalhopio-oracular-f4/idle-direita.webm',
      espelhar: direcao === 'esquerda', fallbackSimetrico: null, exigirAlfa: true, pilotoVale: true };
  }
  const previa = { Coffrimorde: 'coffrimorde', 'Corvessério': 'corvesserio' }[especie];
  if (previa) {
    if (forma !== 3 || !['idle', 'andar'].includes(acao) || !['direita', 'esquerda'].includes(direcao)) return null;
    return { url: `../../../assets/confusion/animacoes/${previa}-f3/${acao}-direita.webm`,
      espelhar: direcao === 'esquerda', fallbackSimetrico: null, exigirAlfa: true, pilotoVale: true };
  }
  const vale = LOOPS_VALE_ARENA.get(especie);
  if (vale) {
    if (forma !== 1 || !['direita', 'esquerda'].includes(direcao) || !['idle', 'andar'].includes(acao) || !Object.hasOwn(vale, acao)) return null;
    return {
      url: `../../../assets/confusion/animacoes/${slugAnim(especie)}/${acao}-direita.webm`,
      espelhar: direcao === 'esquerda', fallbackSimetrico: null, exigirAlfa: true,
      caixaAlfa: vale[acao], escala: vale.escala, pilotoVale: true,
    };
  }
  if (especie !== 'Abyssar') {
    const lateral = ['direita', 'esquerda'].includes(direcao);
    const slug = `${slugAnim(especie)}-f${forma}`;
    const r = resolverAnimacaoOnirico(especie, acao, direcao, forma);
    // O andar lateral legado perde a cauda dentro do vídeo. Na arena, use o idle reparado também na entrada.
    if (r && lateral && slug === 'ignaraz-f3' && ['idle', 'andar'].includes(acao)) {
      const idle = resolverAnimacaoOnirico(especie, 'idle', direcao, forma);
      return { ...idle, url: idle.url + '?v=ignaraz-f3-cauda-20261204', exigirAlfa: true, pilotoVale: true };
    }
    // Remaster publicado de uma única vista lateral, em vez da folha tripla.
    if (r && lateral && slug === 'trovoresta-f2' && ['idle','andar'].includes(acao)) {
      return { ...r, url: r.url + '?v=trovoresta-f2-hd', exigirAlfa: true, pilotoVale: true };
    }

    if (r && lateral && slug === 'sementil-f1' && ['idle','andar'].includes(acao)) {
      // A versão anterior cortava o focinho na extração. A nova caixa é comum aos
      // dois vídeos, mantém linha dos pés e só mostra mídia com alfa decodificado.
      return { ...r, url: r.url + '?v=remaster-f1', exigirAlfa: true, pilotoVale: true };
    }
    if (r && lateral && slug === 'cobrabufalo-f2' && ['idle','andar'].includes(acao)) {
      return { ...r, url: r.url + '?v=cobrabufalo-f2-hd', exigirAlfa: true, pilotoVale: true };
    }
    return r && lateral && CLIP_DIREITA_OLHA_ESQUERDA_ARENA[slug]?.includes(acao)
      // A inversão só vale quando o resolvedor realmente escolheu aquele arquivo.
      && r.url.endsWith(`/${acao}-direita.webm`) ? { ...r, espelhar: !r.espelhar } : r;
  }
  if (forma !== 3 || acao !== 'idle' || !['direita', 'esquerda'].includes(direcao)) return null;
  return {
    url: '../../../assets/confusion/animacoes/abyssar-f3/idle-direita.webm',
    espelhar: direcao === 'esquerda', fallbackSimetrico: null, exigirAlfa: true,
  };
}

// Caixa do alfa do clipe (tools/medir_caixas_animacoes.py), em inset CSS e proporção largura/altura.
export function caixaDoClipe(url) {
  if ((url || '') === IDLE_SHINY_BRASINHA_R2) {
    // 1280×720, união do alfa >=16 [76,0,1259,720]: o arco do golpe toca o
    // topo, então nada é cortado. O corpo (alfa >100 em metade dos quadros)
    // vai de y=124 a 661; o ajuste põe as patas no pé do quadro, como o Normal.
    return { inset: 'inset(0% 1.6406% 0% 5.9375%)', proporcao: 1.6431,
      ajusteChao: '0 8.1944%' };
  }
  if ((url || '').split(/[?#]/, 1)[0].endsWith('/animacoes/brasinha-f1/idle-gratis-lateral.webm')) {
    // 640×360, alfa do recorte chroma; corpo ocupa quase todo o quadro.
    return { inset: 'inset(0.6% 4.2% 0.3% 14.7%)', proporcao: 1.46, ajusteChao: '0 1%' };
  }
  if ((url || '').split(/[?#]/, 1)[0].endsWith(`/animacoes/${BRASINHA_NORMAL_LATERAL}`)) {
    // 640×448, união do alfa >=16 [15,18,624,432]. As patas do corpo
    // ancoram em y=408; manter as faíscas abaixo delas sem elevar o corpo.
    return { inset: 'inset(4.0179% 2.5% 3.5714% 2.3438%)', proporcao: 1.471,
      ajusteChao: '0 5.7971%' };
  }
  const m = /animacoes\/([^/]+)\/(?:idle|andar)-([a-z]+)\.webm(?:[?#].*)?$/.exec(url || '');
  const c = m && CAIXAS_ANIMACOES[`${m[1]}/${m[2]}`];
  if (!c) return null;
  const [w, h, x0, y0, x1, y1] = c;
  const pct = (v) => `${+(v * 100).toFixed(4)}%`;
  return { inset: `inset(${pct(y0 / h)} ${pct(1 - x1 / w)} ${pct(1 - y1 / h)} ${pct(x0 / w)})`, proporcao: +((x1 - x0) / (y1 - y0)).toFixed(4) };
}

export function temFundoTransparente(video) {
  // Alguns decodificadores exibem WebM VP9 mas descartam o alfa. Neles,
  // continuamos mostrando a arte parada em vez de um retângulo preto.
  if (video.readyState < 2) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(video, 0, 0, 2, 2);
    const pixels = ctx.getImageData(0, 0, 2, 2).data;
    return [3, 7, 11, 15].some((i) => pixels[i] < 248);
  } catch { return false; }
}

// Carregamento travado (sem error e sem canplay: rede/decodificador) também
// é falha do loop: sem prazo, a origem ficava igual, o retry do pintar() não
// recarregava e a arte parada durava o resto da batalha. Mesmo prazo da
// bolha do Véu da Rainha e do carregarVideo no VFX.
export const PRAZO_LOOP_ANIMACAO_MS = 2500;

// O teto de falhas do loop expira: três timeouts transitórios no começo da
// batalha (rede lenta, troca de aba) não podem deixar a arte parada até o
// fim — ex.: idle normal e shiny da Nebulimperatriz. Expirado o prazo, o
// pintar() tenta de novo; falhar de novo renova, carregar limpa. Mesmo
// prazo do bloqueio de clipes do VFX (criarBloqueioClipesVfx).
export const MAX_FALHAS_LOOP_ANIMACAO = 3;
export const PRAZO_FALHAS_LOOP_ANIMACAO_MS = 60000;
export function criarFalhasLoopAnimacao({ max = MAX_FALHAS_LOOP_ANIMACAO, prazoMs = PRAZO_FALHAS_LOOP_ANIMACAO_MS, agora = () => Date.now() } = {}) {
  const falhas = new Map();
  return {
    registrar(url) {
      const e = falhas.get(url);
      falhas.set(url, { n: (e?.n || 0) + 1, ultima: agora() });
    },
    bloqueado(url) {
      const e = falhas.get(url);
      if (!e || e.n < max) return false;
      if (agora() - e.ultima >= prazoMs) { falhas.delete(url); return false; }
      return true;
    },
    limpar(url) { falhas.delete(url); },
  };
}

export function criarLoopAnimacao({ fig, base, especie, lado = 'a', forma = null, visual = 0, visualInicial = 'normal', shiny = false, ocultarBaseAteIdle = false }) {
  let rotaMidia = null, origemLogica = null;
  let vid = null, acaoAtual = null, ativo = false, tentouFallback = false, alfaDecodificado = null;
  // Inicial com visual novo: até o idle novo tocar fica só a sombra. A arte
  // parada é outra pose e parecia uma animação antiga trocando pela nova;
  // ela só volta se o vídeo falhar de vez ou o loop for desfeito.
  let mostrarBase = !ocultarBaseAteIdle;
  // data-espera-idle impede que o load da arte (recorte) ou o fim de uma pose a reexibam.
  if (!mostrarBase && base) { base.style.visibility = 'hidden'; if (fig?.dataset) fig.dataset.esperaIdle = '1'; }
  const liberarBase = () => { mostrarBase = true; if (fig?.dataset) delete fig.dataset.esperaIdle; };
  // Falha de rede num clipe (idle/idle-escudo da Nebulimperatriz) não pode
  // matar o loop pelo resto da batalha: esgotada a reserva R2, o erro limpa
  // a origem lógica e a próxima chamada da mesma ação recarrega, até um teto
  // por arquivo (como a bolha do Véu da Rainha).
  const falhasPorUrl = criarFalhasLoopAnimacao();
  let prazoCarregamento = null;
  const limparPrazoCarregamento = () => { clearTimeout(prazoCarregamento); prazoCarregamento = null; };
  function armarPrazoCarregamento(origem) {
    limparPrazoCarregamento();
    prazoCarregamento = setTimeout(() => {
      prazoCarregamento = null;
      if (!vid || ativo || origemLogica !== origem) return;
      // Travou na rota remota: a reserva local ganha o próprio prazo antes
      // de contar como falha do arquivo.
      if (rotaMidia?.tentarReserva()) { armarPrazoCarregamento(origem); return; }
      if (!mostrarBase) return; // rede lenta: segue carregando o idle novo, só a sombra
      falhasPorUrl.registrar(origem);
      origemLogica = null;
      rotaMidia?.cancelar();
      rotaMidia = null;
      vid.removeAttribute('src');
      acaoAtual = null;
      sincronizarVisibilidade(false);
    }, PRAZO_LOOP_ANIMACAO_MS);
  }
  const direcaoPadrao = lado === 'i' ? 'esquerda' : 'direita';

  function aplicarTransform(espelhar, escala = 1) {
    if (!vid) return;
    vid.style.transform = escala === 1
      ? `translateX(-50%)${espelhar ? ' scaleX(-1)' : ''}`
      : `translateX(-50%) scale(${espelhar ? -escala : escala},${escala})`;
    vid.style.transformOrigin = escala === 1 ? '' : '50% 100%';
  }

  function sincronizarVisibilidade(ligado) {
    ativo = Boolean(ligado);
    if (ativo) {
      if (fig?.dataset) {
        fig.dataset.animAtivo = '1';
        delete fig.dataset.poseAtiva;
      }
      if (vid) { vid.style.display = 'block'; vid.style.visibility = 'visible'; }
      if (base) base.style.visibility = 'hidden';
      fig?.querySelectorAll?.('img').forEach((im) => { im.style.visibility = 'hidden'; });
    } else {
      if (fig?.dataset) delete fig.dataset.animAtivo;
      if (vid) { vid.style.display = 'none'; vid.style.visibility = 'hidden'; }
      if (base && mostrarBase && fig?.dataset?.poseAtiva !== '1') base.style.visibility = 'visible';
    }
  }

  function definirAcao(acao = 'idle', direcao = direcaoPadrao, { fallbackEstatico = false } = {}) {
    const res = resolverAnimacaoArena(especie, acao, direcao, forma, visual, { visualInicial, shiny });
    if (!res) {
      // Uma ação ainda sem clipe aprovado volta à arte parada. Assim o
      // repouso não substitui a marcha, nem a marcha substitui o repouso.
      if (fallbackEstatico || vid?.dataset?.pilotoVale === '1') destruir();
      else if (!ativo && !mostrarBase) { liberarBase(); sincronizarVisibilidade(false); }
      return false;
    }
    if (acaoAtual === `${acao}:${direcao}` && vid && ativo) return true;
    acaoAtual = `${acao}:${direcao}`;
    tentouFallback = false;
    if (!vid) {
      vid = document.createElement('video');
      vid.className = 'anim-loop';
      vid.autoplay = true;
      vid.loop = true;
      vid.muted = true;
      vid.defaultMuted = true;
      vid.playsInline = true;
      // Mesma escala e linha dos pés entre idle e caminhada
      vid.style.cssText = 'position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:100%;object-fit:contain;object-position:center bottom;pointer-events:none;transform:translateX(-50%);display:none;visibility:hidden;z-index:2';
      const aoPronto = () => {
        if (!vid) return;
        limparPrazoCarregamento();
        if (vid.dataset.exigirAlfa === '1') {
          alfaDecodificado ??= temFundoTransparente(vid);
          if (alfaDecodificado !== true) {
            if (alfaDecodificado === false && rotaMidia?.tentarReserva()) {
              armarPrazoCarregamento(origemLogica);
              return;
            }
            if (alfaDecodificado === false) liberarBase();
            sincronizarVisibilidade(false);
            if (alfaDecodificado === false) vid.pause();
            return;
          }
        }
        falhasPorUrl.limpar(origemLogica);
        sincronizarVisibilidade(true);
        vid.play().catch(() => {});
      };
      vid.addEventListener('canplay', aoPronto);
      vid.addEventListener('playing', aoPronto);
      vid.addEventListener('error', () => {
        limparPrazoCarregamento();
        if (rotaMidia?.tentarReserva()) { armarPrazoCarregamento(origemLogica); return; }
        if (vid && !tentouFallback && vid.dataset.fallbackSimetrico) {
          tentouFallback = true;
          const fb = vid.dataset.fallbackSimetrico;
          delete vid.dataset.fallbackSimetrico;
          aplicarTransform(true);
          vid.setAttribute('src', fb);
          vid.load();
          armarPrazoCarregamento(origemLogica);
          return;
        }
        if (origemLogica) {
          falhasPorUrl.registrar(origemLogica);
          // Sem limpar, definirAcao da mesma ação via a origem igual e nunca
          // recarregava: a arte parada ficava até o escudo cair e voltar.
          origemLogica = null;
          rotaMidia?.cancelar();
          rotaMidia = null;
          vid.removeAttribute('src');
          acaoAtual = null;
        }
        liberarBase();
        sincronizarVisibilidade(false);
      });
      fig.append(vid);
    }
    vid.toggleAttribute('data-paleta-shiny-propria', Boolean(res.paletaShinyPropria));
    aplicarTransform(res.espelhar, res.escala);
    vid.style.setProperty('--escala-loop', res.escala || 1);
    if (res.pilotoVale) vid.dataset.pilotoVale = '1';
    // Recorta o quadro do vídeo pela caixa medida do alfa, como a arena faz
    // com a arte parada: mesma altura de referência e pés na linha da sombra.
    const caixa = caixaDoClipe(res.url);
    vid.style.translate = caixa?.ajusteChao || '';
    if (caixa) {
      vid.style.setProperty('object-view-box', caixa.inset);
      vid.style.setProperty('--proporcao-video', caixa.proporcao);
      vid.classList.add('com-caixa');
    } else {
      vid.classList.remove('com-caixa');
      vid.style.removeProperty('--proporcao-video');
      if (res.caixaAlfa) vid.style.setProperty('object-view-box', res.caixaAlfa);
      else vid.style.removeProperty('object-view-box');
    }
    if (res.exigirAlfa) vid.dataset.exigirAlfa = '1';
    else delete vid.dataset.exigirAlfa;
    if (res.fallbackSimetrico) vid.dataset.fallbackSimetrico = res.fallbackSimetrico;
    else delete vid.dataset.fallbackSimetrico;
    if (falhasPorUrl.bloqueado(res.url)) {
      // Arte parada, sem insistir no arquivo quebrado; limpa origem/ação para
      // a volta à outra ação (ex.: idle-escudo) recarregar em vez de ficar oculta.
      limparPrazoCarregamento();
      origemLogica = null;
      rotaMidia?.cancelar();
      rotaMidia = null;
      vid.removeAttribute('src');
      acaoAtual = null;
      liberarBase();
      sincronizarVisibilidade(false);
      return false;
    }
    if (origemLogica !== res.url) {
      origemLogica = res.url;
      rotaMidia?.cancelar();
      alfaDecodificado = null;
      // Não descubra um quadro vazio ou sem alfa durante a troca dos clipes.
      if (fallbackEstatico || res.pilotoVale) sincronizarVisibilidade(false);
      if (ehIdleR2(res.url)) {
        // Sem mídia duplicada no Pages: falha volta à arte da variante.
        // CORS vem antes de src para liberar a leitura do alfa via canvas.
        rotaMidia = null;
        vid.crossOrigin = 'anonymous';
        vid.setAttribute('src', res.url);
        vid.load();
      } else {
        rotaMidia = aplicarMidiaComReserva(vid, {
          remota: midiaR2Preview(res.url), local: res.url, aoFallback: () => { alfaDecodificado = null; },
        });
      }
      armarPrazoCarregamento(res.url);
    }
    return true;
  }

  function destruir() {
    if (!mostrarBase) { liberarBase(); if (!vid) sincronizarVisibilidade(false); }
    if (!vid) return;
    limparPrazoCarregamento();
    sincronizarVisibilidade(false);
    rotaMidia?.cancelar();
    rotaMidia = null;
    origemLogica = null;
    try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch {}
    vid.remove();
    vid = null;
    acaoAtual = null;
    alfaDecodificado = null;
  }

  return { definirAcao, destruir, ativo: () => ativo };
}
