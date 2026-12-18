// Clipe de habilidade que não ficou pronto no prazo (rede lenta, primeira vez
// que a habilidade roda) caía no efeito de reserva e ficava bloqueado por 60 s.
// Como a IA usa a H2/H3 logo nos primeiros turnos, antes de a pré-carga chegar
// nelas, essas habilidades quase nunca mostravam o vídeo. Aqui o vídeo
// continua baixando em segundo plano (ou já começa a baixar no início da luta):
// quando fica pronto, sai do bloqueio e o próximo uso da habilidade toca esse
// vídeo já carregado, sem baixar o mesmo arquivo duas vezes.
export function criarAquecedorClipes({ bloqueio, maximo = 6, prazoMs = 30000, agendar = setTimeout } = {}) {
  const aquecendo = new Map();
  const prontos = new Map();
  const esperando = new Map();
  const soltar = (v) => { try { v.removeAttribute('src'); v.load(); } catch {} };
  const avisar = (src) => { const fila = esperando.get(src); esperando.delete(src); for (const f of fila || []) f(); };
  const guardar = (src, v) => {
    bloqueio?.delete(src);
    const antigo = prontos.get(src); if (antigo && antigo !== v) soltar(antigo);
    prontos.delete(src); prontos.set(src, v);
    while (prontos.size > maximo) { const [velho, el] = prontos.entries().next().value; prontos.delete(velho); soltar(el); }
  };
  const tomar = (src) => {
    const v = prontos.get(src); if (!v) return null;
    prontos.delete(src); try { v.currentTime = 0; } catch {}
    return v;
  };
  const aguardar = (src, ms) => {
    if (prontos.has(src)) return Promise.resolve(true);
    if (!aquecendo.has(src)) return Promise.resolve(undefined);
    return new Promise((fim) => {
      let feito = false;
      const sair = () => { if (feito) return; feito = true; fim(prontos.has(src)); };
      if (!esperando.has(src)) esperando.set(src, []);
      esperando.get(src).push(sair);
      agendar(sair, ms);
    });
  };
  return {
    // v: o <video> que estourou o prazo ou que acabou de ser criado (fora do DOM). src: chave do bloqueio.
    aquecer(v, src) {
      if (!v || !src || aquecendo.has(src) || prontos.has(src) || aquecendo.size >= maximo) { soltar(v); return false; }
      aquecendo.set(src, v);
      let encerrado = false;
      const fim = (ok) => {
        if (encerrado) return; encerrado = true;
        aquecendo.delete(src);
        if (ok) guardar(src, v); else soltar(v);
        avisar(src);
      };
      v.addEventListener('canplay', () => fim(true), { once: true });
      v.addEventListener('error', () => fim(false), { once: true });
      agendar(() => fim(false), prazoMs);
      return true;
    },
    // Vídeo já pronto que o próprio VFX baixou antes da habilidade rodar.
    guardar(src, v) { if (v && src) guardar(src, v); },
    // Entrega (uma vez) o vídeo pronto, voltando ao começo.
    tomar,
    // Para quem vai tocar: undefined se esse clipe não está aqui; senão espera
    // até ms pelo download em andamento e entrega o vídeo (ou null, sem baixar de novo).
    esperar(src, ms) { return aguardar(src, ms).then((r) => (r === undefined ? undefined : tomar(src))); },
    // Como esperar, mas só diz se ficou pronto (true/false), sem tirar o vídeo da fila.
    aguardar,
    estado: () => ({ aquecendo: [...aquecendo.keys()], prontos: [...prontos.keys()] }),
  };
}
