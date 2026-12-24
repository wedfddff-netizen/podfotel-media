const {chromium}=require(process.env.NP+'/playwright');const http=require('http'),fs=require('fs');
http.createServer((q,r)=>{const f='/home/user/g4'+q.url.split('?')[0];try{const b=fs.readFileSync(f);r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}catch(e){r.statusCode=404;r.end()}}).listen(8097);
(async()=>{const b=await chromium.launch();for(const m of ['m','d','t']){const ph=m==='m';const c=await b.newContext({viewport:ph?{width:390,height:760}:m==='t'?{width:813,height:906}:{width:1366,height:768},isMobile:ph,hasTouch:ph});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('PE '+e.message));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url().slice(0,120)));
await p.goto('http://localhost:8097/index3.html',{waitUntil:'load'});await p.waitForTimeout(3500);
const shot=n=>p.screenshot({path:'c'+m+n+'.jpg',type:'jpeg',quality:60});await shot(0);
const act=()=>p.evaluate(()=>document.querySelector('s-pf-worlds').active);const log=[await act()];
await p.click('.w__next');await p.waitForTimeout(2200);log.push(await act());await shot(1);
await p.click('.w__next');await p.waitForTimeout(2200);log.push(await act());
await p.click('.w__say>div[data-on] .pf-btn');await p.waitForTimeout(1800);
log.push(await p.evaluate(()=>Math.round(document.querySelector('#gra').getBoundingClientRect().top)));await shot(2);
log.push(await p.evaluate(async()=>{const g=document.querySelector('s-pf-game');const a=g.x;await new Promise(r=>setTimeout(r,300));return a!==g.x}));
await p.evaluate(()=>{const g=document.querySelector('s-pf-game');g.x=0.5;g.press(null,true)});await p.waitForTimeout(1000);log.push(await p.textContent('.gm__score'));
await p.evaluate(()=>scrollBy(0,innerHeight*.6));await p.waitForTimeout(900);await shot(3);
await p.evaluate(()=>scrollBy(0,innerHeight*.7));await p.waitForTimeout(1200);await shot(4);
await p.evaluate(()=>scrollTo(0,document.querySelector('#gra').offsetTop-innerHeight*.5));await p.waitForTimeout(1500);await shot(5);
log.push(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
console.log(m,JSON.stringify(log),er.join('\n'))}process.exit(0)})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)})
