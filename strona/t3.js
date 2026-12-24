const {chromium}=require(process.env.NP+'/playwright');const http=require('http'),fs=require('fs');
http.createServer((q,r)=>{const f='/home/user/g'+q.url.split('?')[0];try{const b=fs.readFileSync(f);r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}catch(e){r.statusCode=404;r.end()}}).listen(8097);
(async()=>{const b=await chromium.launch();for(const m of ['m','d','t']){const ph=m==='m';const c=await b.newContext({viewport:ph?{width:390,height:760}:m==='t'?{width:813,height:906}:{width:1366,height:800},isMobile:ph,hasTouch:ph});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('PE '+e.message));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url().slice(0,120)));
await p.goto('http://localhost:8097/index.html',{waitUntil:'load'});await p.waitForTimeout(3500);
const shot=n=>p.screenshot({path:'c'+m+n+'.jpg',type:'jpeg',quality:60});
const G="document.querySelector('s-pf-game')";
await p.waitForFunction(()=>{const g=document.querySelector('s-pf-game');return g.x<-12&&g.x>-19});await shot(0);
await p.evaluate(()=>{const g=document.querySelector('s-pf-game');g.angle=0.02;g.x=0.5;g.draw(1);g.seen=false});await p.waitForTimeout(120);await shot(1);
await p.evaluate(()=>{const g=document.querySelector('s-pf-game');g.seen=true;g.press(null,true)});await p.waitForTimeout(1100);await shot(2);
await p.evaluate(()=>scrollTo(0,innerHeight*1.25));await p.waitForTimeout(1600);await shot(3);
console.log(m,await p.evaluate(()=>[document.querySelector('.gm__score').textContent,document.documentElement.scrollWidth-innerWidth]),er.join('\n'))}process.exit(0)})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
