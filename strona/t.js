const {chromium}=require(process.env.NP+'/playwright');const http=require('http'),fs=require('fs');
http.createServer((q,r)=>{const f='/home/user/g'+q.url.split('?')[0];try{const b=fs.readFileSync(f);r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}catch(e){r.statusCode=404;r.end()}}).listen(8098);
(async()=>{const b=await chromium.launch();for(const m of ['m','d','k']){const ph=m==='m';const c=await b.newContext({viewport:ph?{width:390,height:780}:{width:1366,height:m==='k'?640:900},isMobile:ph,hasTouch:ph});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('PE '+e.message));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url().slice(0,120)));
await p.goto('http://localhost:8098/index.html',{waitUntil:'load'});await p.waitForTimeout(3500);
const shot=n=>p.screenshot({path:m+n+'.jpg',type:'jpeg',quality:62});
await shot(0);
const btn=await p.locator('.gm__push').boundingBox();const cx=btn.x+btn.width/2,cy=btn.y+btn.height/2;
// a miss, far away from the middle
await p.waitForFunction(()=>Math.abs(document.querySelector('s-pf-game').x)>15);
await p.mouse.click(cx,cy);await p.waitForTimeout(150);await shot(1);
const miss=await p.locator('.gm__say p').textContent();
await p.waitForTimeout(1500);
// a real press from outside, timed on the position
await p.evaluate(()=>new Promise(r=>{const g=document.querySelector('s-pf-game');const f=()=>{if(g.state==='swing'&&Math.abs(g.x)<2){const o={bubbles:true,detail:1};g.push.dispatchEvent(new PointerEvent('pointerdown',o));g.push.dispatchEvent(new MouseEvent('click',o));r()}else requestAnimationFrame(f)};f()}));
await p.waitForTimeout(180);await shot(2);await p.waitForTimeout(1200);await shot(3);
const win=await p.evaluate(()=>[document.querySelector('.gm__score').textContent,document.querySelector('.gm__say p').textContent,document.querySelector('s-pf-game').state]);
await p.locator('.gm__push').click();await p.waitForTimeout(300);const st=await p.evaluate(()=>[document.querySelector('s-pf-game').state,document.querySelector('.gm__score').textContent]);
await p.focus('.gm__push');await p.keyboard.press('Space');await p.waitForTimeout(100);const kb=await p.locator('.gm__say p').textContent();
await p.evaluate(()=>scrollTo(0,99999));await p.waitForTimeout(1500);await shot(4);
console.log(m,miss,'|',win.join(' / '),'|',st.join(' '),'|',kb,'| overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),er.join('\n'))}process.exit(0)})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
