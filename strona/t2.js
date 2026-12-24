const {chromium}=require(process.env.NP+'/playwright');const http=require('http'),fs=require('fs');
http.createServer((q,r)=>{const f='/home/user/g'+q.url.split('?')[0];try{const b=fs.readFileSync(f);r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}catch(e){r.statusCode=404;r.end()}}).listen(8097);
(async()=>{const b=await chromium.launch();for(const m of ['m','d','k']){const ph=m==='m';const c=await b.newContext({viewport:ph?{width:390,height:760}:{width:1366,height:m==='k'?640:860},isMobile:ph,hasTouch:ph});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('PE '+e.message));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url().slice(0,120)));
await p.goto('http://localhost:8097/index.html',{waitUntil:'load'});await p.waitForTimeout(3500);
const shot=n=>p.screenshot({path:'c'+m+n+'.jpg',type:'jpeg',quality:60});
await shot(0);
const before=await p.evaluate(()=>document.querySelector('s-pf-game').state);
await p.click('[data-cue]');await p.waitForTimeout(330);await shot(1);await p.waitForTimeout(2600);await shot(2);
const st=await p.evaluate(()=>[scrollY,innerHeight,document.querySelector('s-pf-game').state,document.querySelector('s-pf-game').busy,document.querySelector('.lch__stage').offsetHeight]);
await p.evaluate(()=>scrollTo(0,innerHeight*3.4));await p.waitForTimeout(1600);await shot(3);
await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(900);const back=await p.evaluate(()=>[document.querySelector('s-pf-game').busy,scrollY]);
await p.evaluate(()=>scrollTo(0,document.querySelector('#premiera').getBoundingClientRect().top+scrollY-innerHeight*.5));await p.waitForTimeout(1500);await shot(4);
console.log(m,before,JSON.stringify(st),'back',JSON.stringify(back),'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),er.join('\n'))}process.exit(0)})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
