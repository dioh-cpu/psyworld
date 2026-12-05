// Executar com Playwright + Chromium: node tests/e2e/regiao1-iniciais-mobile.e2e.mjs
// CW_CHROMIUM aponta para um Chromium instalado; CW_SCREENSHOTS é um diretório opcional para capturas.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const screenshots = process.env.CW_SCREENSHOTS;
if (screenshots) fs.mkdirSync(screenshots, { recursive: true });
const mim={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.webm':'video/webm','.json':'application/json','.svg':'image/svg+xml','.mp4':'video/mp4'};
(async()=>{
 const srv=http.createServer((rq,rs)=>{const pathname=decodeURIComponent(new URL(rq.url,'http://127.0.0.1').pathname);const f = path.join(root,pathname);
 if (!f.startsWith(root) || !fs.statSync(f,{throwIfNoEntry:false})?.isFile()) return rs.writeHead(404).end();const len=fs.statSync(f).size;const type=mim[path.extname(f)]||'application/octet-stream';
 if (rq.headers.range?.startsWith('bytes=')) {
   const [a,b]=rq.headers.range.slice(6).split('-');const start=Number(a),end=b?Math.min(len-1,Number(b)):len-1;
   rs.writeHead(206,{'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${len}`});
   fs.createReadStream(f,{start,end}).pipe(rs);return;
 }
 rs.writeHead(200,{'Content-Type':type,'Content-Length':len,'Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(rs);});
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const origin='http://127.0.0.1:'+srv.address().port;
 const br=await chromium.launch({executablePath:process.env.CW_CHROMIUM,args:['--no-sandbox','--no-zygote','--disable-webgl','--disable-gpu']});
 try {
 const tamanhos = [[1600,720],[568,320],[640,300],[667,320],[740,360],[844,390],[800,360]];
 for(const [width,height] of tamanhos.filter(([w,h]) => !process.argv[2] || process.argv[2] === `${w}x${h}`)){
  const reduz=width===800; const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:width<1000,deviceScaleFactor:width===800?2:1,reducedMotion:reduz?'reduce':'no-preference'}),p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await c.route('**/*',route=>{
    const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
    if(u.pathname.endsWith('/regiao1-conta.js')){
      const f=path.join(root,u.pathname),src=fs.readFileSync(f,'utf8'),needle="const lab = u.origin === 'https://dioh-cpu.github.io' && u.pathname === '/psyworld/confusion/web/teste-quarteirao/regiao1.html';";
      if(!src.includes(needle))throw Error('Adapter mismatch');
      return route.fulfill({contentType:'text/javascript',body:src.replace(needle,"const lab = u.origin === location.origin && u.hostname === '127.0.0.1' && u.pathname === '/confusion/web/teste-quarteirao/regiao1.html';")});
    }return route.continue();
  });

 const posted = [];
 p.on('request',r=>{if(r.method()==='POST')posted.push(r.url())});
 await p.goto(origin+'/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1',{waitUntil:'domcontentloaded'});
 const login=p.locator('#conta-gate.vis [data-acao="local"]');
 await login.click({timeout:12000});
 if (width === 800) await p.evaluate(() => document.documentElement.style.setProperty('--hud-scale','1.35'));
 const gate=p.locator('#conta-gate.vis .cg[data-etapa="iniciais"]');
 await gate.waitFor();
 const card=(nome)=>gate.locator(`[data-ini="${nome}"]`), cta=gate.locator('[data-confirmar-escolha]');
 assert.equal(await cta.isDisabled(),true);assert.equal(await gate.locator('.ini').count(),3);
 assert.equal(await gate.locator('.ini-previa').isHidden(),true);
 assert.ok(await gate.evaluate(g=>g.scrollWidth===g.clientWidth));
 if(reduz){
   assert.equal(await gate.locator('.ini-palco video').count(),0);
   await p.waitForFunction(()=>[...document.querySelectorAll('#conta-gate .ini-palco img')].every(i=>i.complete&&i.naturalWidth));
   assert.match(await card('Sementil').locator('.ini-palco img').getAttribute('src'),/arena-idle-rest.webp/);
 }else{
   await p.waitForFunction(()=>[...document.querySelectorAll('#conta-gate .ini-palco video')].every(v=>v.currentTime>0.05));
   assert.equal(await gate.locator('.ini-palco video').count(),2);
   await p.waitForFunction(()=>document.querySelector('#conta-gate [data-ini="Sementil"] .ini-palco img')?.naturalWidth>0);
   assert.match(await card('Sementil').locator('.ini-palco img').getAttribute('src'),/arena-idle-loop.webp/);
 }
 const nickBotao = gate.locator('[data-ini-nick]');
 const painelNick = gate.getByRole('dialog', { name: 'Escolher nick' });
 const campoNick = painelNick.getByLabel('Nick do Domador');
 const nomeSalvo = () => p.evaluate(() => window.regiao1?.save?.()?.conta?.nome);
 const textoNick = 'João do Vale Nebuloso';
 await nickBotao.focus();
 await p.keyboard.press('Enter');
 await painelNick.waitFor();
 assert.ok(await campoNick.evaluate(i => i === document.activeElement));
 const painelBox = await painelNick.boundingBox();
 assert.ok(painelBox.y >= 0 && painelBox.y + painelBox.height <= height);
 if (screenshots) await p.screenshot({path:path.join(screenshots,`escolher-nick-${width}x${height}.png`)});
 await campoNick.fill('Descartado pelo Escape');
 await p.keyboard.press('Escape');
 await painelNick.waitFor({ state:'hidden' });
 await p.waitForFunction(() => document.activeElement?.hasAttribute('data-ini-nick'));
 assert.equal(await nickBotao.textContent(), 'Escolher nick');
 await nickBotao.tap();
 await campoNick.fill('Descartado pelo botão');
 await painelNick.getByRole('button', { name:'Cancelar', exact:true }).tap();
 assert.equal(await nickBotao.textContent(), 'Escolher nick');
 assert.equal(await nomeSalvo(), undefined);
 await nickBotao.tap();
 await campoNick.fill('<nick inválido>');
 await painelNick.getByRole('button', { name:'Usar nick',exact:true }).tap();
 assert.equal(await campoNick.getAttribute('aria-invalid'), 'true');
 await campoNick.fill(textoNick);
 await p.keyboard.press('Enter');
 await painelNick.waitFor({state:'hidden'});
 assert.equal(await nickBotao.textContent(), `Nick: ${textoNick}`);
 assert.equal(await nomeSalvo(), undefined);
 assert.equal(await cta.isDisabled(), true);
 if (width === 740) {
   await nickBotao.tap();
   await painelNick.getByRole('button',{name:'Usar padrão',exact:true}).tap();
   assert.equal(await nickBotao.textContent(), 'Escolher nick');
 }
 const initial=()=>p.evaluate(()=>window.regiao1?.save?.()?.conta?.inicial || null);
 assert.equal(await initial(),null);
 if (screenshots) await p.screenshot({path:path.join(screenshots,`escolha-combinada-${width}x${height}${reduz?'-reduz':''}.png`)});
 const medir = () => gate.evaluate(g => {
   const miolo = g.querySelector('.ini-miolo'); const area = miolo.getBoundingClientRect();
   const elements = [...g.querySelectorAll('.ini,.ini-hab-acao,.ini-hab-ficha>div,.ini-demonstracao,.ini-demonstracao button,[data-ini-nick],[data-confirmar-escolha]')];
   const findings = elements.map(el => {
     const b = el.getBoundingClientRect(), nome = el.dataset.ini || el.dataset.iniHabilidade || el.className || el.tagName;
     const centro = document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     return { nome, x:b.x, y:b.y, width:b.width, height:b.height, hit: el.contains(centro) };
   });
   return { top:miolo.scrollTop, vertical:miolo.scrollHeight-miolo.clientHeight,horizontal:miolo.scrollWidth-miolo.clientWidth,
     area:{top:area.top,bottom:area.bottom},view:{w:innerWidth,h:innerHeight},findings };
 });
 function semRolar(m){
   assert.equal(m.top,0,JSON.stringify(m));assert.equal(m.vertical,0,JSON.stringify(m));assert.equal(m.horizontal,0,JSON.stringify(m));
   for(const b of m.findings) {
     assert.ok(b.x >= -1 && b.y >= -1 && b.x + b.width <= m.view.w+1 && b.y+b.height <= m.view.h+1 && b.hit, JSON.stringify(m));
     if(!['DIV','ini-demonstracao'].includes(b.nome)) assert.ok(b.width>=44&&b.height>=44, JSON.stringify(m));
   }
 }
 semRolar(await medir());
 const cases=[['Brasinha','brasa_imperial','Brasa Imperial','Um inimigo','Sangramento'],['Gotalume','veu_gelado','Véu Gelado','Todos os aliados','Cura base: 24%'],['Sementil','espora_verde','Espora Verde','Todos os aliados','Escudo de 12%']];
 for(const [nome,id,nomeHab,alvo,efeito] of cases){
   await card(nome).click();
   assert.equal(await cta.isDisabled(),false);assert.equal(await cta.textContent(),`Começar com ${nome}`);
   assert.equal(await card(nome).getAttribute('aria-pressed'),'true');
   assert.equal(await gate.locator('.ini[aria-pressed="true"]').count(),1);
   assert.equal(await gate.locator('[data-ini-habilidade]').count(),4);
   semRolar(await medir());
   for (const b of await gate.locator('[data-ini-habilidade]').all()) {
     await b.tap();semRolar(await medir());
   }
   await gate.locator('[data-ini-habilidade="'+id+'"]').tap();
   await gate.locator('[data-ini-rever]').tap();
   const medidas = await medir();semRolar(medidas);
   console.log('VISIBLE',width,height,nome,medidas.vertical, medidas.horizontal, medidas.findings.map(x=>x.nome+':'+Math.round(x.height)).join('|'));
   const ficha=gate.locator('.ini-hab-ficha'), demo=ficha.locator('video');
   assert.ok((await ficha.innerText()).includes(nomeHab));assert.ok((await ficha.innerText()).includes(alvo));assert.ok((await ficha.innerText()).includes(efeito));
   if(!reduz) await p.waitForFunction(()=>{const v=document.querySelector('#conta-gate .ini-hab-ficha video');return v?.currentTime>0.02;},null,{timeout:9000});
   else { assert.equal(await demo.evaluate(v=>v.autoplay),false); await p.waitForFunction(()=>document.querySelector('#conta-gate .ini-hab-ficha video')?.currentTime>0.02); }
   const info=await ficha.innerText();
   if (nome==='Brasinha') assert.match(info,/Sangramento por 2 turnos \(chance base: 60%\)/);
   if (nome==='Sementil') assert.match(info,/Cura base: 5%/);
   if (nome==='Gotalume') assert.match(info,/Remove efeitos negativos/);
   await p.waitForTimeout(100);
   if (screenshots) await p.screenshot({path:path.join(screenshots,`combinado-${nome}-${width}x${height}.png`)});
   console.log('KIT',width,nome,info.replaceAll('\n',' | '));
   assert.equal(await initial(),null);
 }
 if(!reduz) await p.waitForTimeout(650);
 if (screenshots) await p.screenshot({path:path.join(screenshots,`habilidade-combinada-${width}x${height}${reduz?'-reduz':''}.png`)});
 const escolhido=width===844?'Gotalume':width===740?'Brasinha':'Sementil';
 await card(escolhido).click();await cta.click();
 await p.locator('#conta-gate').waitFor({state:'hidden'});
 await p.locator('[data-desc-ir="campanhaMini"]:visible').first().waitFor({timeout:15000});
 assert.equal(await initial(),escolhido);
 const esperado = width === 740 ? undefined : textoNick;
 assert.equal(await nomeSalvo(), esperado);
 const perfil = p.locator('.ref-perfil b:visible');
 await perfil.waitFor();
 assert.equal(await perfil.textContent(), esperado || 'Azazel');
 const saldo=await p.evaluate(()=>window.regiao1.save().recompensas.diamantes);assert.equal(saldo,20000);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.regiao1?.save?.().conta?.inicial);
 assert.equal(await initial(),escolhido);assert.equal(await nomeSalvo(), esperado);assert.equal(await p.evaluate(()=>window.regiao1.save().recompensas.diamantes),20000);assert.deepEqual(posted,[]);
 assert.deepEqual(errs,[]);
 console.log('PASS escolha real',width,height,'reduz',reduz,escolhido,esperado ?? 'padrão',saldo);
 await c.close();
 } }finally{await br.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
