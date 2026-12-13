// Arena descartável. Não cria perfil, não entra em conta, não grava partida.
async ({ idles, velocidade, auto, acao }) => {
  const [T, R, { pref }] = await Promise.all([
    import('./regiao1-batalha-tela.js'),
    import('./regiao1-estrategia-regras.js'),
    import('./regiao1-sfx.js'),
  ]);
  pref.velocidade = velocidade;
  if (pref.reduzir || pref.volume !== 0.6) throw Error('Preferências diferentes');
  const tela = T.criarTelaBatalha();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();
  const fases = {},
    videos = new Set(),
    anteriores = new WeakMap(),
    clipes = [],
    canvas = {},
    impactos = [];
  const idle = (v) => v.classList.contains('anim-loop') && /idle/.test(v.currentSrc || v.src);
  const media = HTMLMediaElement.prototype,
    play = media.play,
    load = media.load;
  const ac = new AudioContext();
  await ac.resume();
  let fase,
    ultimo,
    continua = true,
    inicio;
  const autoplay = Object.getOwnPropertyDescriptor(media, 'autoplay');
  // Mesma mídia, canplay, caixa e primeiro quadro. A marcha continua rodando em B.
  if (!idles)
    Object.defineProperty(media, 'autoplay', {
      ...autoplay,
      set(v) {
        autoplay.set.call(this, this.classList.contains('anim-loop') ? false : v);
      },
    });
  let potencia = 0;
  const vistos = new WeakSet();
  media.play = function (...args) {
    if (!idles && idle(this)) {
      this.pause();
      return Promise.resolve();
    }
    if (!this.muted && !vistos.has(this)) {
      vistos.add(this);
      const t0 = inicio;
      const d = {
        fase: fase.nome,
        arquivo: this.src.split('/').slice(-2).join('/'),
        chamada: now() - t0,
        taxa: this.playbackRate,
      };
      clipes.push(d);
      this.addEventListener(
        'playing',
        () => {
          d.playing = now() - t0;
          d.mudo = this.muted;
        },
        { once: true },
      );
      this.addEventListener('waiting', () => (d.esperas = (d.esperas || 0) + 1));
      this.requestVideoFrameCallback?.(() => {
        d.frame = now() - t0;
      });
      this.addEventListener(
        'pause',
        () => {
          d.fim = this.currentTime;
          d.duracao = this.duration;
        },
        { once: true },
      );
      // Mede em paralelo no sinal capturado, sem redirecionar a saída do jogo.
      try {
        const stream = this.captureStream();
        const fonte = ac.createMediaStreamSource(stream);
        const medidor = ac.createAnalyser();
        medidor.fftSize = 1024;
        fonte.connect(medidor);
        const a = new Float32Array(1024);
        const timer = setInterval(() => {
          if (!continua || !this.src) {
            clearInterval(timer);
            fonte.disconnect();
            return;
          }
          medidor.getFloatTimeDomainData(a);
          potencia = 0;
          for (const x of a) potencia = Math.max(potencia, Math.abs(x));
          if (potencia > 0.001) {
            d.som ??= now() - t0;
            d.ultimoSom = now() - t0;
          }
        }, 8);
      } catch (e) {
        d.falhaAudio = e.message;
      }
      return play.apply(this, args).catch((e) => {
        d.erro = e.name;
        throw e;
      });
    }
    return play.apply(this, args);
  };
  for (const nome of ['drawImage', 'getImageData', 'putImageData']) {
    const proto = CanvasRenderingContext2D.prototype,
      fn = proto[nome];
    proto[nome] = function (...args) {
      const t = now(),
        r = fn.apply(this, args),
        dt = now() - t;
      const m = (canvas[fase.nome + '-' + nome] ??= { n: 0, ms: 0, maior: 0 });
      m.ms += dt;
      m.n++;
      m.maior = Math.max(m.maior, dt);
      return r;
    };
  }
  function registrar(v) {
    videos.add(v);
    const d = v.getVideoPlaybackQuality().droppedVideoFrames;
    fase.descartados += Math.max(0, d - (anteriores.get(v) ?? 0));
    anteriores.set(v, d);
  }
  media.load = function (...args) {
    if (this instanceof HTMLVideoElement) {
      registrar(this);
      if (!this.src) anteriores.delete(this);
    }
    return load.apply(this, args);
  };
  document.addEventListener(
    'loadstart',
    (e) => {
      if (e.target instanceof HTMLVideoElement && e.target.src) {
        registrar(e.target);
        fase.fontes.push(e.target.src.replace(location.origin, ''));
      }
    },
    true,
  );
  function marcar(nome) {
    inicio = now();
    fase = fases[nome] = {
      nome,
      frames: [],
      pausas: 0,
      descartados: 0,
      ativos: 0,
      loops: 0,
      ocultos: 0,
      fontes: [],
    };
  }
  function frame(t) {
    if (!continua) return;
    if (ultimo) {
      const dt = t - ultimo;
      fase.frames.push(dt);
      if (dt > 50) fase.pausas++;
    }
    ultimo = t;
    let n = 0,
      loops = 0;
    for (const v of videos) {
      registrar(v);
      if (!v.paused && !v.ended && v.readyState >= 2) {
        n++;
        if (idle(v)) {
          loops++;
          if (v.closest('.un.morto,.un-fig[data-clipe-no-lugar]')) fase.ocultos++;
        }
      }
    }
    fase.ativos = Math.max(fase.ativos, n);
    fase.loops = Math.max(fase.loops, loops);
    requestAnimationFrame(frame);
  }
  const oponentes = ['Cervomusgo', 'Florivel', 'Ignaraz', 'Vaelirion'].map((especie) => [
    especie,
    48,
    null,
    { forma: 3, especieFixa: true },
  ]);
  const aliados = ['Nebulimperatriz', 'Bronzelo', 'Calquélon', 'Lavândria'].map((especie, i) => ({
    especie,
    nivel: i ? 40 : 65,
    formaFase: i ? 2 : 3,
    ...(i ? {} : { tier: 6 }),
  }));
  if (acao === 'aco') [aliados[1], aliados[0]] = [aliados[0], aliados[1]];
  if (acao === 'pedra') aliados[0] = { especie: 'Xistolim', nivel: 65, formaFase: 1 };
  if (acao === 'aco') {
    aliados[0].nivel = 65;
    aliados[1].nivel = 40;
  }
  marcar('preparar');
  await new Promise((r) =>
    requestAnimationFrame((t) => {
      frame(t);
      r();
    }),
  );
  marcar('entrada');
  tela.abrir({
    titulo: 'Arena 4×4',
    aliados,
    inimigos: oponentes,
    ondas: [oponentes],
    campanhaMini: true,
    previaHudMini302: true,
    regiao: 1,
    auto: false,
    semente: 421,
    semShiny: true,
    arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
  });
  const b = tela.batalha();
  await sleep(1150);
  const formacao = [...document.querySelectorAll('.un')].map((n) => [
    n.dataset.especie,
    n.querySelector('video')?.src.split('/').slice(-2).join('/'),
  ]);
  const ator = R.atorAtual(b)?.id;
  marcar('semClipe');
  await sleep(1000);
  marcar('habilidade');
  const tecla = document.querySelector(
    auto ? '[data-auto]' : acao === 'basico' ? '[data-acao="atacar"]' : '[data-hab="0"]',
  );
  if (!tecla || tecla.disabled || ator !== 'a0')
    throw Error(JSON.stringify({ ator, formacao, botao: tecla?.outerHTML.slice(0, 100) }));
  for (const barra of document.querySelectorAll('.un.i .un-hp i')) {
    let antes = barra.style.width;
    new MutationObserver(() => {
      if (fase.nome === 'habilidade' && barra.style.width !== antes) {
        antes = barra.style.width;
        impactos.push([now() - inicio, barra.closest('.un').dataset.un, antes, potencia]);
      }
    }).observe(barra, { attributes: true, attributeFilter: ['style'] });
  }
  tecla.click();
  await sleep(auto ? 330 : 80);
  const evento = b.evento?.hab?.id || b.evento?.tipo;
  if (auto) document.querySelector('[data-auto]').click();
  for (let i = 0; i < (acao === 'polen' ? 125 : 12); i++) {
    if (i > 10 && !document.querySelector('.fx-clipe-no-lugar') && clipes[0]?.playing) break;
    await sleep(90);
  }
  await sleep(400);
  const alvos = b.evento?.alvos?.map((a) => a.id);
  // Fornece à tela o estado da troca de onda sem aguardar uma luta inteira.
  marcar('onda');
  if (!auto && b.ondasRestantes.length) {
    for (const u of b.inimigos) u.hp = 0;
    b.inimigos = b.ondasRestantes.shift();
    b.ordem = [...b.aliados, ...b.inimigos];
    b.onda = 2;
    b.fila = [];
    b.antes = [{ tipo: 'onda', de: 1, para: 2, total: 2 }];
    tela.render();
  }
  await sleep(1600);
  marcar('minimizar');
  tela.minimizar();
  await sleep(100);
  const restantes = document.querySelectorAll('.un video.anim-loop').length;
  marcar('volta');
  tela.restaurar();
  await sleep(1150);
  continua = false;
  delete fases.preparar;
  const rede = performance
    .getEntriesByType('resource')
    .filter((r) => /\.(mp4|webm)/.test(r.name))
    .map((r) => [r.name.replace(location.origin, ''), r.transferSize]);
  for (const m of Object.values(fases)) {
    const f = m.frames.sort((a, b) => a - b);
    m.p95 = f[Math.ceil(0.95 * f.length) - 1];
    m.max = f.at(-1);
    m.n = f.length;
    delete m.frames;
  }
  return { formacao, ator, evento, alvos, restantes, onda: b.onda, clipes, impactos, canvas, fases, rede };
};
