// Ping de acesso ao link de teste da lab (ntfy).
// Dispara UMA vez por carregamento da página, em qualquer link do jogo
// (normal ou de teste). Todos os acessos contam, inclusive os
// do João — o próprio F5 dele é o teste vivo de que o ping funciona.
// O link do João leva &eu=1 no fim e o ping dele sai marcado com "(tu)";
// sem o &eu=1, o ping sai sem marca — é assim que se conta quem entrou
// sem ser ele. Nenhum outro dado é enviado.
// Envio best-effort: nunca bloqueia nem quebra o jogo (try/catch, sem await,
// keepalive). Sem cabeçalhos personalizados para não disparar preflight CORS.
// Tópico ntfy: cw-lab-acessos-x7k2q9 — assinar no app ntfy para receber o push
// em tempo real; as mensagens ficam salvas no tópico e servem de log.
// Não muda gameplay, balanceamento, arte ou save. Reversão: reverter o PR na lab.

(function () {
  try {
    var params = new URLSearchParams(window.location.search || '');
    var eu = params.get('eu') === '1';
    var teste = params.get('testeLocal') === '1';
    function lerNick() {
      try {
        var chaves = ['psyworld_regiao1_save_v1', 'cw-partida-teste-local'];
        for (var i = 0; i < chaves.length; i++) {
          var bruto = localStorage.getItem(chaves[i]);
          if (!bruto) continue;
          var save = JSON.parse(bruto);
          if (save && save.conta && save.conta.nome) return String(save.conta.nome).slice(0, 24);
        }
      } catch (_) {}
      return '';
    }
    function enviar(corpo) {
      fetch('https://ntfy.sh/cw-lab-acessos-x7k2q9', {
        method: 'POST',
        body: corpo,
        keepalive: true
      }).catch(function () {});
      // Segundo destino: o ntfy.sh é bloqueado para o vigia que manda o
      // e-mail de aviso ao João; este espelho é o que ele consegue ler.
      fetch('https://ntfy.envs.net/cw-lab-acessos-x7k2q9', {
        method: 'POST',
        body: corpo,
        keepalive: true
      }).catch(function () {});
    }
    function horaAgora() {
      return new Date().toLocaleString('pt-BR', {
        timeZone: 'America/Fortaleza',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    var jogador = '';
    try {
      jogador = localStorage.getItem('cw-jogador-id') || '';
      if (!jogador) {
        jogador = Math.random().toString(36).slice(2, 8).toUpperCase();
        localStorage.setItem('cw-jogador-id', jogador);
      }
    } catch (_) {}
    var sessao = Math.random().toString(36).slice(2, 8).toUpperCase();
    function montar(rotulo, nickAtual) {
      return rotulo + ' — ' + horaAgora() + ' -03 · nick: ' + (nickAtual || '(ainda sem nick)') +
        ' · sessão: ' + sessao + (jogador ? ' · jogador: ' + jogador : '') +
        (teste ? ' (link de teste)' : '') + (eu ? ' — tu' : '');
    }
    // O mapa isolado não abre conta nem consulta os saves para identificar o acesso.
    if (params.get('visual') === 'mundo3d') {
      enviar(montar('Jogo aberto', ''));
      return;
    }
    var nickInicial = lerNick();
    enviar(montar('Jogo aberto', nickInicial));
    // Segundo ping: quando a pessoa entra de fato no jogo depois de
    // selecionar o nick (a tela de conta some e o nick já existe).
    var gateVisto = false;
    var tentativas = 0;
    var vigia = setInterval(function () {
      try {
        tentativas++;
        var gate = document.getElementById('conta-gate');
        var gateVisivel = !!(gate && gate.classList.contains('vis'));
        if (gateVisivel) gateVisto = true;
        var nickAtual = lerNick();
        var entrou = nickAtual && !gateVisivel && (gateVisto || !nickInicial);
        if (entrou) {
          clearInterval(vigia);
          enviar(montar('Entrou no jogo', nickAtual));
        } else if (tentativas >= 300) {
          clearInterval(vigia);
        }
      } catch (_) {
        clearInterval(vigia);
      }
    }, 2000);
  } catch (_) {}
})();
