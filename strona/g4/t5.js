const {chromium}=require(process.env.NP+'/playwright');const http=require('http'),fs=require('fs');
http.createServer((q,r)=>{const f='/home/user/g5'+q.url.split('?')[0];try{const b=fs.readFileSync(f);r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}catch(e){r.statusCode=404;r.end()}}).listen(8098);
(async()=>{const b=await chromium.launch();const m=process.argv[2]||'d';const ph=m==='m';const c=await b.newContext({viewport:ph?{width:390,height:760}:m==='t'?{width:813,height:906}:{width:1366,height:768},isMobile:ph,hasTouch:ph});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push('PE '+e.message));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url().slice(0,120)));
await p.goto('http://localhost:8098/index4.html',{waitUntil:'load'});await p.waitForTimeout(2500);
let n=0;const shot=async()=>{await p.screenshot({path:'/home/user/g5/'+m+String(n++).padStart(2,'0')+'.jpg',type:'jpeg',quality:62})};
await shot();await p.evaluate(()=>scrollBy(0,3));await p.waitForTimeout(3500);
// miejsca: swiat 0..5 oraz sceny filmu
const pos=await p.evaluate(()=>{const w=document.querySelector('s-pf-worlds');const o=[];for(const n of [1,2,2.75,3,3.95,4.45,5])o.push(w.box.top+w.box.run*n/w.end);const T=e=>e.getBoundingClientRect().top+scrollY;o.push(T(document.querySelector('#gra')));document.querySelectorAll('.fm').forEach((f,i,a)=>{const h=innerHeight,room=f.offsetHeight-h-(i<a.length-1?h:0);for(const q of {pack:[.05,.45,.7,.82,.95],lap:[.1,.5,.95],gate:[.3,.9],seat:[.1,.5,.95]}[f.dataset.scene])o.push(T(f)+room*q)});document.querySelectorAll('.prt figure').forEach(f=>o.push(T(f)-innerHeight*.15));o.push(T(document.querySelector('.lch'))-0);return o});
const from=Number(process.argv[3]||0),to=Number(process.argv[4]||99);n=1+from;
for(const y of pos.slice(from,to)){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(1300);await shot()}
console.log(m,pos.length,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),er.slice(0,8).join('\n'));process.exit(0)})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)});
