# Perfil das batalhas 2D

Execute a partir da raiz do checkout em Linux com Python 3, aiohttp, Playwright e Chromium com suporte a VP9, Opus e H.264. Defina `PLAYWRIGHT_CHROMIUM_EXECUTABLE` se o navegador estiver fora de `/usr/bin/chromium`. O servidor local usa HTTP com Range e cache. O script abre a Arena de Teste no Chromium com contextos descartáveis. Não há conta nem save.

## Medição

```sh
p=tests/e2e/perfil_batalha
python3 "$p/medir.py" > /tmp/ab.jsonl
python3 "$p/medir.py" --idles 1 > /tmp/normal.jsonl
python3 "$p/medir.py" --vel 1 --idles 1 --reps 1 --uma --telas 568x320 914x411 > /tmp/vel1.jsonl
python3 "$p/medir.py" --auto --idles 1 --reps 1 --uma --telas 914x411 > /tmp/auto.jsonl
for golpe in basico aco pedra; do
  python3 "$p/medir.py" --acao "$golpe" --perfil --idles 1 --reps 1 --uma --telas 568x320 > "/tmp/$golpe.jsonl"
  mv 568x320-1-frio.cpuprofile "/tmp/$golpe.cpuprofile"
done
python3 "$p/resumir.py" /tmp/{ab,normal,vel1,auto,basico,aco,pedra}.jsonl > /tmp/medidas.csv
```

Para comparar duas revisões, rode o mesmo `medir.py` por caminho absoluto, com o diretório atual na raiz de cada uma. Mantenha a máquina livre de outras cargas. O padrão alterna a ordem A/B em três repetições por resolução. Cada par frio/quente usa um contexto novo, seguido de outra página no mesmo contexto. `--uma` executa só o caso frio.

- A arena compartilhada abre no modo Campanha Mini com quatro aliados, quatro oponentes, duas ondas, semente 421, volume 60%, velocidade ×3 e movimento normal. O braço B pausa só o repouso no primeiro quadro carregado. Mantém a caixa e o próprio elemento que o Pólen Errante usa. A reprodução pausada pode mudar a quantidade de bytes requisitados pelo navegador. Compare também o cache quente.
- A entrada cobre os primeiros 1.150 ms. A janela sem clipe mede 1 s na espera do jogador. O ataque básico é uma execução separada com a ação real. A janela de habilidade começa no clique. Na série principal, a tela recebe o estado de passagem à segunda onda para isolar 1.600 ms de transição. A volta cobre 1.150 ms após restaurar. Em Auto, a IA decide o golpe e a transição é natural.
- O p95 usa o posto superior dos intervalos de `requestAnimationFrame` em cada janela. Pausas contam intervalos acima de 50 ms. Vídeos ativos são elementos em reprodução com quadro disponível. Descartes são deltas de `getVideoPlaybackQuality()`. A coluna de idles ocultos conta um por vídeo em reprodução e quadro da tela coberto pela habilidade ou com a unidade morta.
- O JSONL inclui URLs e bytes transferidos, tempos de JS, layout e estilos via CDP, leituras e escritas de Canvas, `playing`, primeiro callback de vídeo e mudanças de HP. O áudio é observado em cópia do sinal com `captureStream` e Web Audio, sem mudar a saída. O primeiro pico absoluto acima de 0,001 é amostrado a cada 8 ms em janelas de 1.024 amostras. O impacto é a primeira alteração de largura da barra de HP. Uma diferença negativa significa que a faixa já começou antes do impacto. O teste não distingue instrumentos ou sons específicos na faixa do clipe nem mede latência de alto-falante.
- Os arquivos de mídia são os do checkout. Tempos de rede e decodificação do Chromium local não representam um Android nem o acesso pela CDN da Lab. Um clipe a 24 quadros/s em ×3 pede 72 quadros/s, mais do que uma tela de 60 Hz consegue mostrar.

## Regressões

```sh
node --test confusion/web/teste-quarteirao/regiao1-perf-mobile.test.mjs
python3 tests/e2e/perfil_batalha/silhuetas.py
python3 tests/e2e/perfil_batalha/conferir.py
```

A conferência de silhuetas refaz o cálculo com Canvas e compara a geometria de cada arte com a tabela da arena. Ao trocar uma arte, use `--listar` para obter as medidas atualizadas. A regressão de batalha confere o Pólen com três impactos e com KO no primeiro, com redirecionamento dos raios restantes, estabilidade do idle, ressurreição e restauração da janela.

Com FFmpeg disponível, `node tests/e2e/perfil_batalha/chroma.mjs` decodifica os dois MP4 originais em memória, compara cada byte RGBA após o recorte e mede o tempo do cálculo em nove passagens alternadas. Esse tempo exclui a decodificação e a leitura e escrita do Canvas.
