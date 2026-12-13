"""Lab local, Python com aiohttp e Playwright. stdout em JSONL."""

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

if sys.argv[1:2] == ['servir']:
    from aiohttp import web

    async def resposta(req):
        p = (Path.cwd() / req.path.lstrip('/')).resolve()
        if (
            not (p.is_relative_to(Path.cwd() / 'assets') or p.is_relative_to(Path.cwd() / 'confusion/web'))
            or not p.is_file()
        ):
            raise web.HTTPNotFound()
        return web.FileResponse(p, headers={'Cache-Control': 'public,max-age=3600'})

    app = web.Application()
    app.router.add_get('/{path:.*}', resposta)
    web.run_app(app, host='127.0.0.1', port=int(sys.argv[2]), print=None)
    sys.exit()

parser = argparse.ArgumentParser()
parser.add_argument('--reps', type=int, default=3)
parser.add_argument('--porta', type=int, default=8433)
parser.add_argument('--telas', nargs='+', default=['568x320', '914x411', '1280x800'])
parser.add_argument('--idles', nargs='+', type=int, default=[1, 0])
parser.add_argument('--acao', default='polen', choices=['polen', 'basico', 'aco', 'pedra'])
parser.add_argument('--auto', action='store_true')
parser.add_argument('--vel', type=int, default=3)
parser.add_argument('--perfil', action='store_true')
parser.add_argument('--uma', action='store_true')
args = parser.parse_args()
script = Path(__file__).with_name('cenario.js').read_text()
servidor = subprocess.Popen([sys.executable, __file__, 'servir', str(args.porta)])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'),
            args=['--no-sandbox', '--disable-background-networking'],
            ignore_default_args=['--mute-audio'],
        )
        for tela in args.telas:
            w, h = map(int, tela.split('x'))
            for n in range(args.reps):
                for ativo in args.idles[:: (-1 if n % 2 else 1)]:
                    ctx = browser.new_context(
                        viewport={'width': w, 'height': h},
                        has_touch=w < 1000,
                        is_mobile=w < 1000,
                        reduced_motion='no-preference',
                        locale='pt-BR',
                    )
                    for cache in ['frio', 'quente'][: 1 if args.uma else 2]:
                        page = ctx.new_page()
                        erros = []
                        page.on('pageerror', lambda e: erros.append(str(e)))
                        page.on('response', lambda r: erros.append(r.url) if r.status >= 400 else None)
                        page.goto(
                            f'http://127.0.0.1:{args.porta}/confusion/web/teste-quarteirao/arena-teste.html?onirico=Nebulimperatriz'
                        )
                        page.mouse.click(2, 2)
                        session = ctx.new_cdp_session(page)
                        session.send('Performance.enable')
                        if args.perfil:
                            session.send('Profiler.enable')
                            session.send('Profiler.start')

                        def metricas():
                            return {
                                x['name']: x['value'] for x in session.send('Performance.getMetrics')['metrics']
                            }

                        antes = metricas()
                        dados = page.evaluate(
                            script, dict(idles=bool(ativo), velocidade=args.vel, auto=args.auto, acao=args.acao)
                        )
                        depois = metricas()
                        if args.perfil:
                            Path(f'{tela}-{ativo}-{cache}.cpuprofile').write_text(
                                json.dumps(session.send('Profiler.stop')['profile'])
                            )
                        ms = {
                            k: round((depois[k] - antes[k]) * 1000, 1)
                            for k in ['LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration']
                        }
                        print(
                            json.dumps(
                                dict(
                                    tela=tela,
                                    rep=n,
                                    cache=cache,
                                    idles=ativo,
                                    auto=args.auto,
                                    vel=args.vel,
                                    acao=args.acao,
                                    erros=erros,
                                    ms=ms,
                                    **dados,
                                ),
                                ensure_ascii=False,
                            ),
                            flush=True,
                        )
                        page.close()
                    ctx.close()
        browser.close()
finally:
    servidor.terminate()
    servidor.wait()
