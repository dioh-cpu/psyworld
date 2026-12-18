import sys, os, asyncio, time, json
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
KBPS = float(os.environ.get('KBPS', '0'))
LAB = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
W, H, dpr, dur = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]); KBPS = float(sys.argv[5]) if len(sys.argv) > 5 else KBPS; os.makedirs('shots', exist_ok=True)
mob = W < 900
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=dpr, is_mobile=mob, has_touch=mob)
        pg.set_default_timeout(15000)
        vistos = set(); livre = [0.0]; pedidos = []; t0 = time.monotonic()
        cdp = await pg.context.new_cdp_session(pg)
        if KBPS: await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 80, 'downloadThroughput': KBPS*1000/8, 'uploadThroughput': 1000000})
        pg.on('request', lambda r: pedidos.append(r.url.split('/')[-1] + '@' + str(round(time.monotonic()-t0,1))) if '.mp4' in r.url and '/vfx/' in r.url else None)
        erros = []
        pg.on('pageerror', lambda e: erros.append('PE '+str(e)[:200]))
        pg.on('console', lambda m: erros.append(m.type+' '+m.text[:200]) if m.type in ('error','warning') else None)
        await pg.add_init_script("""localStorage.setItem('cw_batalha_vel','1'); window.__v=[]; const o=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ try{ const s=this.currentSrc||this.src||''; if(/vfx/.test(s)&&!/idle|loop/.test(s)) window.__v.push([Math.round(performance.now()), s.split('/').pop()]); }catch(e){} return o.apply(this, arguments); }; window.__l=[]; const L=HTMLMediaElement.prototype.load; HTMLMediaElement.prototype.load=function(){ try{ const s=(this.src||'').split('/').pop(); if(/mp4/.test(s)){ const t0=Math.round(performance.now()); const el=this; window.__l.push(['load',t0,s,el.isConnected]); el.addEventListener('canplay',()=>window.__l.push(['canplay',Math.round(performance.now()),s]),{once:true}); el.addEventListener('error',()=>window.__l.push(['err',Math.round(performance.now()),s]),{once:true}); } }catch(e){} return L.apply(this, arguments); };""")
        await pg.goto(LAB)
        print('VERSAO', await pg.evaluate("() => fetch('regiao1-vfx.js',{cache:'no-store'}).then(r=>r.text()).then(t=>t.includes('aquecerClipesVfx'))"))
        g = pg.locator('#conta-gate'); await g.locator('[data-acao=local]').click(); await g.locator('[data-ini=Brasinha]').click(); await g.locator('[data-acao=comecar-local]').click()
        await pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()')
        await pg.evaluate("""() => { const s=window.regiao1.save(); s.idle.exp.tut.trilha_interativa='concluido'; const b=s.idle.equipe[0]; b.nivel=5;
          const extra=[['Gotalume','g1'],['Sementil','s1'],['Ignavor','i1']].map(([e,u])=>({...JSON.parse(JSON.stringify(b)), especie:e, uid:u, inicial:false, origem:'banner'}));
          s.idle.equipe.push(...extra); s.idle.formacao=[b.uid,'g1','s1','i1']; s.idle.campanhaMini=s.idle.campanhaMini||{}; s.idle.campanhaMini.capitulosConcluidos={1:true,2:true,3:true,4:true}; window.regiao1.salvar(); }""")
        await pg.reload(); await pg.wait_for_function('!!window.regiao1 && !!window.regiao1.save()'); await pg.wait_for_timeout(2500)
        await pg.evaluate("""async () => { const V = await import(new URL('regiao1-vfx.js', location.href).href); window.__h=[]; const F=V.FX_HABILIDADES; for (const k of Object.keys(F)) { let v=F[k]; Object.defineProperty(F,k,{get(){ const u=window.__h.at(-1), t=Math.round(performance.now()); if(!u||u[1]!==k||t-u[0]>300) window.__h.push([t,k]); return v; }, set(n){v=n;}, configurable:true, enumerable:true}); } }""")
        await pg.evaluate("() => { document.querySelectorAll('.modal-bg.aberto').forEach(m=>m.classList.remove('aberto')); window.regiaoExp.abrir('torres', 0, 'descanso'); }")
        await pg.wait_for_timeout(1200)
        btn = pg.locator('#modal-exp [data-tor-lutar-el]:enabled'); print('torres', await btn.count())
        await btn.first.click(); await pg.wait_for_timeout(1500)
        auto = pg.locator('#tela-batalha [data-auto]')
        print('auto', await auto.count())
        if await auto.count() and await auto.is_visible() and not await auto.evaluate("el => el.classList.contains('on')"): await auto.click()
        await pg.wait_for_timeout(dur * 1000)
        await pg.screenshot(path='shots/torre-%d-%d.png' % (W, int(KBPS))); print('PEDIDOS', pedidos)
        print('PLAYS', json.dumps(await pg.evaluate('window.__v')))
        print('CASTS', json.dumps(await pg.evaluate('window.__h')))
        print('LOADS', json.dumps(await pg.evaluate('window.__l')))
        print('ERROS', erros[:15])
        print('T0OFF', await pg.evaluate('performance.now()'), round(time.monotonic()-t0,1))
        await b.close()
asyncio.run(main())
