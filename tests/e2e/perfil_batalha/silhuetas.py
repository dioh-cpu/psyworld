"""Confere caixas da arte parada contra a leitura de Canvas usada no jogo."""

import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path('assets/confusion/interface')
tela = Path('confusion/web/teste-quarteirao/regiao1-batalha-tela.js')
arquivos = sorted(
    [
        *base.glob('batalha/poses/*/horizontal.png'),
        *base.glob('estrategia/reinos/01/oniricos/*/0[123].png'),
        base / 'eventos/semanais/nebulimperatriz/oniricos/nebulimperatriz-f5-banner-transparente.webp',
    ]
)
servidor = subprocess.Popen([sys.executable, str(Path(__file__).with_name('medir.py')), 'servir', '8439'])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium')
        )
        pg = browser.new_page()
        pg.goto('http://127.0.0.1:8439/confusion/web/teste-quarteirao/arena-teste.html')
        valores = pg.evaluate(
            """async arquivos => {
          const {medirSilhuetaDaArte} = await import('./regiao1-batalha-tela.js');
          const caixas = [];
          for (const arq of arquivos) {
            const img = new Image();
            // Query de verificação força o caminho normal de Canvas.
            await new Promise((ok, erro) => {
              img.onload = ok; img.onerror = erro; img.src = '/' + arq + '?conferir';
            });
            const {naturalWidth:w, naturalHeight:h} = img;
            const a = medirSilhuetaDaArte(img);
            const alt = Math.max(8, Math.round(96*h/w));
            caixas.push([w,h,a.x0*96,a.y0*alt,a.x1*96,a.y1*alt].map(Math.round));
            const pronta = new Image();
            await new Promise((ok, erro) => {
              pronta.onload=ok; pronta.onerror=erro; pronta.src='/'+arq;
            });
            const b = medirSilhuetaDaArte(pronta, true);
            if (JSON.stringify(a)!==JSON.stringify(b)) throw Error(arq);
          }
          return caixas;
        }""",
            list(map(str, arquivos)),
        )
        browser.close()
finally:
    servidor.terminate()
    servidor.wait()

linhas = '\n'.join(f"  '{p.relative_to(base)}': {json.dumps(v)}," for p, v in zip(arquivos, valores))
if '--listar' in sys.argv:
    print(linhas)
elif linhas not in tela.read_text():
    raise SystemExit('Confira as medidas de Canvas e as artes antes de atualizar a tabela.')
else:
    print(len(arquivos), 'caixas idênticas')
