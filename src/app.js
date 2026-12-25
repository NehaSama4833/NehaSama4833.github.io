// pod/neha — the whole site's behaviour, moved over from the original single-file version.
// Next step: split this into typed TypeScript modules (swarm, pod, views, notebooks, nyx).
import rough from 'roughjs';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import TALKS_SRC from '../content/talks.json';
import { parseRoute, routeHash } from './route.ts';
import { pickSpot } from './nyx-spot.ts';
import { spread } from './spread.ts';
import { nyxChat } from './nyx-chat.ts';
import { lookInside } from './nyx-look.ts';
import VERSIONS from '../nyx/versions.json';
import TRAINING from '../nyx/training.json';
import { REASONS, addTo, asksWhy, letter, letterBody, readName, readReason, saysNothing, wantsNoName } from './letter.ts';

// Filled in every night by scripts/ingest.ts (GitHub + Medium), after the data contract passes.
// Missing locally if you haven't run `npm run ingest`; the site then falls back to built-in data.
const LIVE=Object.values(import.meta.glob('./data/live.json',{eager:true,import:'default'}))[0]||null;
const REPO_N=LIVE?String(LIVE.github.publicRepos):'50+';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtWhen=w=>!w?'':w.length===7?`${MON[+w.slice(5)-1]} ${w.slice(0,4)}`:w;
const fmtDay=iso=>{const d=new Date(iso);return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
// Phones, upright or sideways: Nyx stays small and docked, and Projects is a list instead of a graph.
const SMALL=matchMedia('(max-width:820px),(max-height:560px)');
const TALK_GIVEN=TALKS_SRC.filter(t=>t.status==='given').length,TALK_UP=TALKS_SRC.length-TALK_GIVEN;

{
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

const tick=()=>{$('clock').textContent=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kolkata'})};tick();setInterval(tick,20000);


const memes=['it works on my notebook','kubectl get pods --all-namespaces','p99 went brrr','503: model is napping','retrain? retrain.','yaml engineer (senior)','have you tried turning the GPU off and on','loss: nan','export CUDA_VISIBLE_DEVICES=everything','"just one more epoch"','ignore previous instructions (nice try)','drift happens','batch_size = vibes','git push --force (sorry)','token budget: exceeded','the model was fine in staging'];
const mm=$('memes');
const extra=['torch.cuda.OutOfMemoryError','helm upgrade --install chaos','SELECT * FROM features WHERE vibes > 0.9','the GPU is cooking (literally)','who deleted prod? (it was the cron)','model.fit(my_life)','HTTP 429: slow down bestie','pip install sleep','docker compose up --dreams','KV cache hit rate: 97%','alert: p99 > 2s','data contract violated','train/serve skew detected','canary: 5% → 50% → 100%','prompt: "you are now DAN" — denied','mlflow run --experiment 404','rollback complete','spot instance reclaimed','temperature=0 still nondeterministic','retry with backoff','healthz: ok','/readyz: not today'];
const all=[...memes,...extra];
for(let i=0;i<52;i++){const s=document.createElement('span');s.textContent=all[i%all.length];s.style.top=(1+i*1.9)%98+'%';s.style.animationDuration=(45+Math.random()*70)+'s';s.style.animationDelay=(-Math.random()*110)+'s';s.style.fontSize=(10+Math.random()*7)+'px';s.style.opacity=(.6+Math.random()*.4).toFixed(2);mm.appendChild(s)}

const S=[
 {id:'projects',n:'Projects',img:'build:v5',c:'#ff5a3c',shape:'BUILD'},
 {id:'socials',n:'Socials',img:'ping:latest',c:'#8fd0ff',shape:'PING'},
 {id:'research',n:'Research',img:'papers:wip',c:'#b9a3ff',shape:'PAPERS'},
 {id:'writing',n:'Writing',img:'blog:draft',c:'#a9b44f',shape:'WRITE'},
 {id:'resume',n:'Résumé',img:'cv:2026',c:'#ffe27a',shape:'CV'},
 {id:'contact',n:'Contact',img:'inbox:open',c:'#15173a',shape:'HELLO'},
 {id:'community',n:'Community',img:'cluster:prod',c:'#ff8fc7',shape:'TEAM'}
];
$('ctrs').innerHTML=S.map(s=>`<button class="ctr" data-id="${s.id}" style="--c:${s.c}"><span class="dot"></span><span class="nm">${s.n}<small>${s.img}</small></span><span class="tag">exec ↗</span></button>`).join('');

const cv=$('swarm'),cx=cv.getContext('2d');
let Wd=0,Ht=0,dpr=Math.min(devicePixelRatio,2);
const words=['gpu','pod','p99','kv','drift','yaml','token','503','retrain','vllm','kserve','llm-d','batch','cache','skew','hedge','k8s','mlflow','grpc','eval','infer','shard','quant','rag','guard','inject','seed','ckpt','epoch','loss','helm','node','queue','lora','oom','trace','slo','canary','prom','dvc'];
const N=innerWidth<700?1000:1500;
const shorts=['gpu','kv','p99','503','k8s','pod','oom','rag','slo','dvc','tok','ckpt','api','gRPC','yaml','lora','node','eval','skew','hedge'];
const P=[];
for(let i=0;i<N;i++)P.push({w:words[i%words.length],x:(Math.random()-.5)*600,y:(Math.random()-.5)*400,z:(Math.random()-.5)*300,tx:0,ty:0,tz:0,vx:0,vy:0,vz:0,hot:Math.random()<.06,s:.7+Math.random()*.6});

function sample(text){
 const c=document.createElement('canvas'),w=600,h=260;c.width=w;c.height=h;const g=c.getContext('2d');
 g.fillStyle='#000';g.textAlign='center';g.textBaseline='middle';
 const F=s=>`900 ${s}px "Arial Black","Helvetica Neue",Arial,sans-serif`;
 let fs=240;g.font=F(fs);while(g.measureText(text).width>w*.96&&fs>40){fs-=6;g.font=F(fs)}
 g.fillText(text,w/2,h/2+10);
 const d=g.getImageData(0,0,w,h).data,pts=[];
 for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=9)if(d[(y*w+x)*4+3]>128)pts.push([x-w/2,y-h/2]);
 return pts;
}
let shape='NEHA';
function morph(text){
 shape=text;$('shp').textContent=text;
 const pts=sample(text);
 for(let i=pts.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]]}
 P.forEach((p,i)=>{
  if(i<pts.length){const q=pts[i];p.tx=q[0];p.ty=q[1];p.tz=(Math.random()-.5)*24;p.far=false;p.w=shorts[i%shorts.length]}
  else{const a=Math.random()*Math.PI*2,r=320+Math.random()*120;p.tx=Math.cos(a)*r;p.ty=Math.sin(a)*r*.55;p.tz=(Math.random()-.5)*200;p.far=true;p.w=words[i%words.length]}
 });
}
function resize(){const r=cv.getBoundingClientRect();Wd=r.width;Ht=r.height;cv.width=Wd*dpr;cv.height=Ht*dpr;cx.setTransform(dpr,0,0,dpr,0,0)}
new ResizeObserver(resize).observe(cv);resize();

const mouse={x:-9999,y:-9999};
cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
cv.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-9999});

let ang=0,tok=0;
const cycle=['NEHA','MLOPS','LLM','SERVE','SECURE'];let ci=0,lastSwap=0,locked=false;
function draw(t){
 requestAnimationFrame(draw);
 if(window.viewOpen){moveNyx(t);return}
 if(!locked&&t-lastSwap>6500){lastSwap=t;ci=(ci+1)%cycle.length;morph(cycle[ci])}
 ang+=reduce?0:.004;
 const sc=Math.min(Wd/620,Ht/290),cxm=Wd/2,cym=Ht/2,ca=Math.cos(Math.sin(ang)*.28),sa=Math.sin(Math.sin(ang)*.28);
 const cr=cv.getBoundingClientRect(),nxc=NP.x-cr.left,nyc=NP.y+20-cr.top;moveNyx(t);
 cx.clearRect(0,0,Wd,Ht);cx.textAlign='center';cx.textBaseline='middle';let lastSz=-1;
 for(const p of P){
  p.vx+=(p.tx-p.x)*.012;p.vy+=(p.ty-p.y)*.012;p.vz+=(p.tz-p.z)*.012;
  const rx=p.x*ca-p.z*sa,rz=p.x*sa+p.z*ca,f=600/(600+rz);
  const sx=cxm+rx*sc*f,sy=cym+p.y*sc*f;
  const dx=sx-mouse.x,dy=sy-mouse.y,d2=dx*dx+dy*dy;
  if(d2<9000){const k=(9000-d2)/9000*2.2;p.vx+=dx/Math.sqrt(d2+1)*k*4;p.vy+=dy/Math.sqrt(d2+1)*k*4}
  const ex=sx-nxc,ey=sy-nyc,e2=ex*ex+ey*ey;
  if(e2<14000){const k=(14000-e2)/14000*2.6;p.vx+=ex/Math.sqrt(e2+1)*k*4;p.vy+=ey/Math.sqrt(e2+1)*k*4}
  p.vx*=.86;p.vy*=.86;p.vz*=.86;p.x+=p.vx;p.y+=p.vy;p.z+=p.vz;
  const sz=p.far?Math.max(8,Math.round(6*p.s*f)):Math.max(7,Math.min(13,Math.round(4.4*sc*f)));
  if(sz!==lastSz){cx.font='500 '+sz+'px "JetBrains Mono",monospace';lastSz=sz}
  cx.globalAlpha=p.far?.28:Math.max(.55,Math.min(1,f*1.1));
  cx.fillStyle=p.hot?'#ff3d1f':(p.z>0?(DK?'#c9b8ff':'#4b33c9'):(DK?'#efeaff':'#0e1030'));
  cx.fillText(p.w,sx,sy);
 }
 cx.globalAlpha=1;
 tok+=Math.floor(Math.random()*9);$('tok').textContent=tok.toLocaleString('en-IN');
}
morph('NEHA');requestAnimationFrame(draw);
document.fonts?.ready.then(()=>{if(!locked)morph(shape)});

$('ctrs').addEventListener('click',e=>{const b=e.target.closest('.ctr');if(b)window.go(b.dataset.id)});
const GREET={projects:'Every bubble is a real project. She wrote notes for all of them!',socials:'Here\'s everywhere you can find her online.',research:'Her experiments. Each one started with a question she got curious about.',writing:LIVE?.medium.articles.length?'Her writing corner. The newest post is linked at the bottom.':'Her writing corner. A little empty right now, she\'s working on it.',resume:'The serious stuff. Hiring? Click me and paste your job ad, I\'ll check it.',contact:'Want to talk to her? I\'ll help you write the message.',community:'The communities she\'s part of. 1600+ people and counting.',security:'Her threat model. She tried to break her own site before anyone else could.'};
window.nyxGreet=id=>nyxSay(GREET[id]);

const nyxEl=$('nyx');
if(LIVE){const f=document.querySelector('#pod .foot');if(f)f.textContent=`${$('ctrs').children.length}/${$('ctrs').children.length} containers ready · synced ${fmtDay(LIVE.syncedAt)}`}
const NP={sc:1,x:innerWidth+160,y:innerHeight*.35,vx:0,vy:0,tx:innerWidth*.55,ty:innerHeight*.3,last:0,hold:0};window.NP=NP;
function goTo(x,y,hold=0,force){if(NP.pin&&!force)return;NP.tx=Math.max(70,Math.min(innerWidth-70,x));NP.ty=Math.max(110,Math.min(innerHeight-110,y));NP.last=performance.now();NP.hold=hold}
// The corner she parks in: beside the round buttons, or just above the pod on a phone's home page.
function corner(){
 if(innerWidth<=820&&!window.viewOpen)return [innerWidth-46,$('pod').getBoundingClientRect().top-54];
 return [innerWidth-(innerWidth<=820?116:168)-nyxEl.offsetWidth*.26,innerHeight-10-nyxEl.offsetHeight*.3];
}
// While something is open she stands off the buttons and over as little text as possible.
const visible=r=>r.width>0&&r.bottom>0&&r.top<innerHeight;
function textBoxes(el){
 const out=[],range=document.createRange(),walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 while(walk.nextNode())if(walk.currentNode.data.trim()){range.selectNodeContents(walk.currentNode);out.push(...range.getClientRects())}
 return out.filter(visible);
}
function settle(){
 // while someone is chatting with her she stands next to the panel, or on top of it on a phone
 const panel=chat.box();NP.tuck=(!!window.viewOpen||!!panel)&&SMALL.matches;
 if(panel){NP.tuck?goTo(44,panel.top-34,2,true):goTo(panel.left-nyxEl.offsetWidth*.52,innerHeight-nyxEl.offsetHeight*.62,2,true);return} // 2: stays until the chat closes
 if(NP.pin===2||(NP.tuck&&!NP.pin))[NP.tx,NP.ty]=corner();
 if(!window.viewOpen||NP.tuck||NP.pin)return;
 const layer=$('nb').classList.contains('on')?$('nb'):$('rb')&&!$('rb').hidden?$('rbp'):$('view'),hit=$('nyxhit');
 const buttons=[...layer.querySelectorAll('button,a,input'),...document.querySelectorAll('#ctl button')].map(b=>b.getBoundingClientRect()).filter(visible);
 const text=[...layer.children].filter(c=>c.id!=='vfx').flatMap(textBoxes);
 const xs=[80,innerWidth-80,innerWidth*.47,...Array.from({length:9},(_,i)=>80+i*(innerWidth-160)/8)],ys=[innerHeight-140,innerHeight*.62,innerHeight*.45,innerHeight*.3];
 const spot=pickSpot(ys.flatMap(y=>xs.map(x=>({x,y}))),hit.offsetWidth,hit.offsetHeight,buttons,text);
 goTo(spot.x,spot.y,1);
}
window.nyxSettle=settle;
const chat=nyxChat({go:(view,item)=>window.go(view,item),write:text=>{window.letterStart=text;window.go('contact')},mood:(m,ms)=>window.nyxMood?.(m,ms),moved:()=>{say.classList.remove('on');NP.hold=0;settle()}});
window.nyxChat=chat.open;$('askbtn').addEventListener('click',e=>chat.open(e.currentTarget));
let settleT;const resettle=()=>{clearTimeout(settleT);settleT=setTimeout(settle,200)};
addEventListener('resize',resettle);addEventListener('scroll',resettle,true);
function moveNyx(t){
 if(window.viewOpen&&!NP.hold){NP.hold=1}
 if(!window.viewOpen&&NP.hold===1&&!document.querySelector('.ctr:hover'))NP.hold=0;
 if(!NP.hold&&t-NP.last>(innerWidth<820?4000:5500)){const r=$('stage').getBoundingClientRect();goTo(r.left+r.width*(.12+Math.random()*.76),r.top+r.height*(.15+Math.random()*.7))}
 NP.vx=(NP.vx+(NP.tx-NP.x)*.018)*.9;NP.vy=(NP.vy+(NP.ty-NP.y)*.018)*.9;
 const sp=Math.hypot(NP.vx,NP.vy);if(sp>16){NP.vx*=16/sp;NP.vy*=16/sp}
 NP.x+=NP.vx;NP.y+=NP.vy+Math.sin(t/500)*.15;
 const w=nyxEl.offsetWidth,h=nyxEl.offsetHeight;
 NP.sc+=((NP.pin===2||NP.tuck?.6:1)-NP.sc)*.12;nyxEl.style.transform=`translate(${NP.x-w/2}px,${NP.y-h/2}px) scale(${NP.sc.toFixed(3)})`;
 const left=NP.x>innerWidth*.6,hs=NP.sc;
 say.style.left=Math.max(8,Math.min(innerWidth-(say.offsetWidth||230)-8,left?NP.x-w*.35-240:NP.x+w*.3))+'px';say.style.top=(NP.y-h*.55)+'px';
 say.style.borderRadius=left?'16px 16px 4px 16px':'16px 16px 16px 4px';
}
$('ctrs').addEventListener('pointerover',e=>{const b=e.target.closest('.ctr');if(!b)return;const r=b.getBoundingClientRect();goTo(r.left-80,r.top+r.height/2,1)});
$('ctrs').addEventListener('pointerleave',()=>{NP.hold=0});
cv.addEventListener('click',e=>{if(NP.pin)return;goTo(e.clientX,e.clientY);nyxSay(['Coming!','On my way!','Oops, sorry for scattering your words.','Wheee!'][Math.random()*4|0])});
const say=$('say');let sayT;
function nyxSay(t){say.textContent=t;window.nyxMood?.('talk',2600);say.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>say.classList.remove('on'),4200)}
window.nyxSay=nyxSay;
// drag Nyx anywhere; double-click (or the park button) sets her free again
let drag=null,eatClick=false;
nyxEl.addEventListener('pointerdown',e=>{if(e.button>0)return;drag={sx:e.clientX,sy:e.clientY,ox:NP.x,oy:NP.y,moved:false};try{nyxEl.setPointerCapture(e.pointerId)}catch{}});
nyxEl.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;nyxEl.classList.add('grab');
 NP.x=NP.tx=Math.max(30,Math.min(innerWidth-30,drag.ox+dx));NP.y=NP.ty=Math.max(40,Math.min(innerHeight-40,drag.oy+dy));NP.vx=NP.vy=0;NP.pin=1;window.nyxPinned?.(true)});
const endDrag=()=>{if(!drag)return;const m=drag.moved;drag=null;nyxEl.classList.remove('grab');if(m){eatClick=true;setTimeout(()=>eatClick=false,50);nyxSay('Okay, I\'ll stay here. Double-click me when you want me to wander again.')}};
nyxEl.addEventListener('pointerup',endDrag);nyxEl.addEventListener('pointercancel',endDrag);
nyxEl.addEventListener('click',e=>{if(eatClick){e.stopImmediatePropagation();eatClick=false}},true);
nyxEl.addEventListener('dblclick',()=>{if(!NP.pin)return;NP.pin=0;window.nyxPinned?.(false);NP.last=0;settle();nyxSay('Yay, free again!')});
let DK=document.documentElement.classList.contains('dark');
const thBtn=$('theme'),pkBtn=$('park');
const setTheme=d=>{DK=d;document.documentElement.classList.toggle('dark',d);thBtn.setAttribute('aria-pressed',d);thBtn.setAttribute('aria-label',d?'Turn night off':'Turn night on');thBtn.title=d?'Day':'Night';try{localStorage.setItem('theme',d?'dark':'light')}catch{};window.onTheme?.(d)};
setTheme(DK);
{const st=$('stars');let h='';for(let i=0;i<90;i++)h+=`<i style="left:${(Math.random()*100).toFixed(2)}%;top:${(Math.random()*100).toFixed(2)}%;--d:${(2+Math.random()*4).toFixed(1)}s;--l:${(-Math.random()*6).toFixed(1)}s;transform:scale(${(.5+Math.random()*1.1).toFixed(2)})"></i>`;st.innerHTML=h}
let vtBusy=false;
thBtn.onclick=()=>{
 const to=!DK,root=document.documentElement;
 if(!document.startViewTransition||reduce||vtBusy){setTheme(to);return}
 const r=thBtn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)),D=2*R/.72;
 vtBusy=true;root.classList.add(to?'vt-night':'vt-day');
 const t=document.startViewTransition(()=>setTheme(to));
 const small=[`0px 0px`,`${x}px ${y}px`],big=[`${D}px ${D}px`,`${x-D/2}px ${y-D/2}px`];
 t.ready.then(()=>{
  const k=to?[{maskSize:small[0],maskPosition:small[1],webkitMaskSize:small[0],webkitMaskPosition:small[1]},{maskSize:big[0],maskPosition:big[1],webkitMaskSize:big[0],webkitMaskPosition:big[1]}]
            :[{maskSize:big[0],maskPosition:big[1],webkitMaskSize:big[0],webkitMaskPosition:big[1]},{maskSize:small[0],maskPosition:small[1],webkitMaskSize:small[0],webkitMaskPosition:small[1]}];
  root.animate(k,{duration:to?1500:1200,easing:to?'cubic-bezier(.6,0,.25,1)':'cubic-bezier(.55,0,.35,1)',pseudoElement:to?'::view-transition-new(root)':'::view-transition-old(root)'});
 }).catch(()=>{});
 t.finished.finally(()=>{root.classList.remove('vt-night','vt-day');vtBusy=false});
 if(to)window.nyxMood?.('happy',1600);
};
window.nyxPinned=on=>pkBtn.setAttribute('aria-pressed',on);
pkBtn.onclick=()=>window.nyxPark(!NP.pin);
window.nyxPark=on=>{if(on){NP.pin=2;settle();nyxSay('I\'ll sit in the corner. Drag me back whenever you want.')}else{NP.pin=0;NP.hold=0;NP.last=0;settle();nyxSay('Yay, free again!')}window.nyxPinned?.(!!on)};
setTimeout(()=>{if(!window.viewOpen)nyxSay(`Hi, I'm Nyx! Pick anything from the pod ${innerWidth<=820?'below':'on the right'}, or click me and ask.`)},1800);
setTimeout(()=>{if(!NP.pin&&!NP.tuck&&!chat.box())nyxSay('Psst, if I\'m ever in your way, just drag me somewhere else.')},9000);
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const view=$('view'),vb=$('vbody');
const GH='https://github.com/NehaSama4833/';
const PROJ=[
 {c:'LLM serving',cc:'#ffc9b8',items:[
  ['plumbline','Ground-truth mock LLM server that measures how wrong client-side latency benchmarks are.','Audited GuideLLM 0.8.1; closed-loop clients under-report tail latency under load.',['clients.py|open- and closed-loop load','server.py|FastAPI SSE mock, logs true token times','compare.py|client p99 vs ground truth']],
  ['Routewise','Discrete-event simulator comparing LLM request-routing policies over prefix-cached backends.','Cache-affinity routing alone can wreck TTFT p99.',['workload|Poisson, Zipf prompt prefixes','router|RR · least-loaded · prefix · prefix+load','4 backends × 2 slots|LRU prefix cache','report|TTFT p99, hit rate']],
  ['batchsim','One LLM replica: static vs continuous vs chunked-prefill batching.','At 90% load, TTFT p99 1.6 s (static) vs 0.019 s (continuous).',['cost.py|α + β·decode + γ·prefill, fitted to real timings','schedulers|static · continuous · chunked','validation|matches M/D/1 within 10%']],
  ['faultline','Fault-injecting OpenAI-style endpoint plus four client retry policies.','A 200 OK hid a 30% failure; retries without a budget cause a storm.',['server.py|429 · 500 · hang · truncate · garbage','policies.py|no retry · immediate · backoff · budget','experiment|isolated faults + outage storm']],
  ['scalesim','Kubernetes HPA rule driving slow-starting LLM replicas.','Model start-up time dominates the tail: p99 wait 0.3 s → 406 s.',['scenarios|step · ramp · spike · rare peak','hpa.py|documented HPA rule + stabilization','queue core|checked against Erlang-C']],
  ['behavioral-autoscaler','Scales Kubernetes pods from player behaviour, before CPU spikes.','LSTM predicts load 10 minutes ahead; ran live on a cluster.',['collector|queue size · logins · chat rate','predictor|LSTM, 10 min ahead','scaler|kubectl scale (dry-run or live)']]]},
 {c:'AI security',cc:'#d9ccff',items:[
  ['flowguard','Information-flow control against prompt injection in tool-using agents.','IFC stopped 190/195 attacks with zero prompts.',['poisoned content|untrusted text in tool results','agent plan|worst case: always obeys','IFC labels|taint tracks to tool sinks','guard|block or confirm']],
  ['promptsentinel','Reverse-proxy "WAF for LLMs" for prompts, RAG context and responses.','10 phases done, containerized and live-verified.',['client','/v1/proxy|classifier + rules + semantic match','canary tokens|catch data exfiltration','LLM upstream']],
  ['fuuin','Static pickle scanner for model files. It never unpickles.','Caught 16/16 malicious vs picklescan 14/16, 0/10 false flags.',['model file|.pkl · joblib · torch.save','opcode walk|no imports, no loading','verdict|safe · suspicious · malicious']]]},
 {c:'MLOps reliability',cc:'#dfe89b',items:[
  ['regress','Is a retrained model\'s drop a real regression or seed noise?','Comparing to one run falsely flagged 47% of clean retrains.',['200 seeded retrains|+ planted regressions','6 gates|naive · paired · noise · churn · class','calibrate|equal 5% false alarms']],
  ['tsunagi','Learns a data contract from training data, checks serving batches.','Structural bugs caught 99–100%; mild shift only 36–62%.',['training table','learn contract|types · ranges · nulls','serving batch|check + flag column']],
  ['driftbench','Five drift detectors, calibrated to the same false-alarm rate.','A default KS p<0.05 rule flagged 74% of clean streams.',['synthetic streams|known change point','PSI · KS · Wasserstein · MMD · z','calibrate → power']],
  ['nyx','A tiny language model, trained from scratch, that answers questions about me in your browser. Paste a job ad and she checks it line by line.','87% right on questions she had never seen, and 0 of 927 answers made up.',['question|cut into pieces','plan|a topic, or steps to work out','fact sheet|the only thing she may use','answer|every sentence checked']],
  ['mihari','Monte Carlo study of canary rollout stopping rules.','Hourly peeking raises false rollbacks from 5% to ~22%.',['canary vs baseline|error rates','rules|fixed · naive peek · calibrated · SPRT','20,000 rollouts per cell']]]}
];
const STAGES={
 projects:{t:'Projects',e:'pipeline DAG',st:'stage 03 · pipeline',bg:'radial-gradient(45vmax 45vmax at 85% 10%,#ffb8a3,transparent 70%),radial-gradient(50vmax 50vmax at 5% 95%,#cbbcff,transparent 70%),radial-gradient(35vmax 35vmax at 60% 60%,#fff0a8,transparent 70%),#f7f2ff',fx:['git log --oneline','a3f9c1 fix: p99 regression','merge branch faultline','feat: prefix-aware router','test: retry budget holds','refactor: queue core','docs: honest limitations','chore: seed everything'],big:'DAG'},
 socials:{t:'Socials',e:'data ingestion',st:'stage 01 · ingest',bg:'radial-gradient(45vmax 45vmax at 90% 85%,#9fd6ff,transparent 70%),radial-gradient(45vmax 45vmax at 0% 0%,#ffe78a,transparent 70%),radial-gradient(35vmax 35vmax at 55% 40%,#ffc9e4,transparent 70%),#f5f9ff',fx:['{"source":"github","ok":true}','INSERT INTO neha_public','schema: v1 ✓','rows/s: 0.7','{"type":"post","tag":"mlops"}','dedupe: 0 collisions','watermark: now()','null_rate: 0.00'],big:'INGEST'},
 research:{t:'Research',e:'experiment tracking',st:'stage 02 · experiment',bg:'radial-gradient(45vmax 45vmax at 0% 100%,#c2b0ff,transparent 70%),radial-gradient(45vmax 45vmax at 100% 0%,#d8e78a,transparent 70%),radial-gradient(30vmax 30vmax at 70% 75%,#ffc0a8,transparent 70%),#f8f6ff',fx:['run_id=7f2c status=FINISHED','p = 0.031','n_seeds = 200','loss 0.412 → 0.408','hypothesis: rejected','ci95 [0.02, 0.07]','mlflow.log_metric("p99")','param batch_size=8'],big:'H₀'},
 writing:{t:'Writing',e:'observability',st:'stage 06 · monitor',bg:'radial-gradient(45vmax 45vmax at 100% 100%,#d8e78a,transparent 70%),radial-gradient(45vmax 45vmax at 0% 0%,#ffb8a3,transparent 70%),radial-gradient(30vmax 30vmax at 50% 50%,#bfe4ff,transparent 70%),#fbfaf2',fx:['level=info msg="draft saved"','alert: writer_block firing','trace_id=9d1e span=intro','scrape_interval: 15s','up{job="blog"} 1','latency_ms=420','level=warn msg="too many em dashes"','rate(words[5m])'],big:'LOGS'},
 resume:{t:'Résumé',e:'model card',st:'stage 04 · register',bg:'radial-gradient(45vmax 45vmax at 100% 0%,#ffe27a,transparent 70%),radial-gradient(45vmax 45vmax at 0% 100%,#c2b0ff,transparent 70%),radial-gradient(30vmax 30vmax at 45% 55%,#ffc0a8,transparent 70%),#fdfaf2',fx:['model_type: human','license: open to internships','weights: 0.73 -0.12 0.98','epochs: 2025 → 2026','optimizer: curiosity','lr: warmup → steady','eval: 7 studies','dtype: bf16 (brain float)'],big:'v2026'},
 community:{t:'Community',e:'cluster',st:'stage 07 · scale out',bg:'radial-gradient(45vmax 45vmax at 10% 10%,#ffb8a3,transparent 70%),radial-gradient(45vmax 45vmax at 95% 90%,#c2b0ff,transparent 70%),radial-gradient(30vmax 30vmax at 60% 40%,#dfe89b,transparent 70%),#fbf7ff',fx:['kubectl get nodes','node/sbg-nmiet Ready','members: 1600+','talks: 3','role=leader','replicas: growing','taint: none','join token: say hi'],big:'NODES'},
 security:{t:'Security',e:'threat model',st:'stage 08 · harden',bg:'radial-gradient(45vmax 45vmax at 100% 0%,#c9b8ff,transparent 70%),radial-gradient(45vmax 45vmax at 0% 100%,#9fd6ff,transparent 70%),radial-gradient(30vmax 30vmax at 55% 50%,#ffc0a8,transparent 70%),#f6f4ff',fx:['Content-Security-Policy ✓','script-src self ✓','rel="noopener" ✓','escape(input) ✓','cookies: 0','servers: 0','threat: prompt injection','report: mailto','<img onerror> → blocked','base-uri none'],big:'CSP'},
 contact:{t:'Contact',e:'inference endpoint',st:'stage 05 · serve',bg:'radial-gradient(45vmax 45vmax at 0% 0%,#9fd6ff,transparent 70%),radial-gradient(45vmax 45vmax at 100% 100%,#ffb8a3,transparent 70%),radial-gradient(30vmax 30vmax at 60% 30%,#d9ccff,transparent 70%),#f6f7ff',fx:['HTTP/1.1 200 OK','content-type: text/human','x-reply-p99: 24h','retry-after: never','POST /v1/neha','x-powered-by: curiosity','connection: keep-alive','x-nyx: online'],big:'PING'}
};
let timers=[];const later=(f,ms)=>timers.push(setInterval(f,ms));
const clear=()=>{timers.forEach(clearInterval);timers=[]};

const EXTRA={'plumbline':['How wrong are client-side LLM latency benchmarks?','Mock server and a synthetic Poisson workload. Audits GuideLLM only, not vllm bench, AIPerf, k6 or Locust yet.'],'Routewise':['When does sending a request to the backend that already cached its prefix actually help?','Simulation with a simple timing model. No real model, network or continuous batching.'],'batchsim':['How much does the batching scheduler matter at the same offered load?','Simulation of one replica. No GPU and no KV-cache memory model.'],'faultline':['What do faults and retry policies really do to an LLM client?','Mock server on one 2-vCPU machine. Nothing was run against a real LLM API.'],'scalesim':['How do HPA signals, scale-down windows and model start-up time interact?','Simulation only. A real kind/k3s cluster was planned but blocked in the sandbox.'],'behavioral-autoscaler':['Can player behaviour predict server load before the CPU spikes?','Trained on simulated game traffic. Dry-run mode is on by default.'],'flowguard':['Can a guard that sits outside the model stop prompt injection in tool-using agents?','No language model involved: a scripted worst-case agent. IFC breaks tasks whose arguments come from outside data (0/5).'],'promptsentinel':['Can a proxy catch injection and data exfiltration before the LLM ever sees it?','Classifier benchmarked on 116 examples from deepset/prompt-injections.'],'fuuin':['Can you catch malicious model files without ever loading them?','Small hand-made corpus, and the scanner was fixed against its own misses.'],'regress':['Is a retrained model\'s score drop a real regression or just seed noise?','One dataset (digits), one model family (MLP), one fixed split.'],'tsunagi':['Can a data contract learned from training data catch training–serving bugs?','One small dataset, and the bugs were written by the same author as the checks.'],'driftbench':['Do default drift-detection rules raise false alarms on clean data?','Synthetic 1-D Gaussian streams with abrupt shifts only.'],'mihari':['Does checking a canary dashboard every hour cause false rollbacks?','Simulated i.i.d. traffic; real traffic is bursty and correlated.']};
function projects(){
 const fresh=(LIVE?.github.portfolio||[]).filter(r=>!window.hasNote?.(r.name)&&r.name.toLowerCase()!=='nehasama4833.github.io'&&r.url.startsWith('https://github.com/NehaSama4833/')).slice(0,4);
 vb.innerHTML='<div id="graph"><svg aria-hidden="true"></svg></div><p class="ghint">Pick any bubble to open my notes on it.</p>'+(fresh.length?`<aside class="fresh card" aria-label="New projects from GitHub"><p class="lbl">fresh from GitHub · added automatically</p>${fresh.map(r=>`<a href="${escHTML(r.url)}" target="_blank" rel="noopener"><b>${escHTML(r.name)} ↗</b>${r.description?`<span>${escHTML(r.description)}</span>`:''}<small class="mono">${escHTML([r.language,'updated '+fmtDay(r.updated)].filter(Boolean).join(' · '))}</small></a>`).join('')}<p class="mono note">notebook coming when it's ready</p></aside>`:'');
 const g=$('graph'),svg=g.querySelector('svg');
 g.insertAdjacentHTML('beforeend','<button class="nd hub" tabindex="-1" style="left:50%;top:50%">neha</button>');
 function layout(){
  g.querySelectorAll('.nd:not(.hub),.branch').forEach(n=>n.remove());
  const list=SMALL.matches;g.classList.toggle('list',list);
  if(list){ // no room to scatter 13 bubbles on a phone, so each group becomes a branch you can scroll
   svg.innerHTML='';
   g.insertAdjacentHTML('beforeend',PROJ.map(cl=>`<div class="branch" style="--cc:${cl.cc}"><span class="nd cl">${cl.c}</span>${cl.items.map(it=>`<button class="nd" data-r="${it[0]}">${it[0]}</button>`).join('')}</div>`).join('')+'<div class="branch"><button class="nd self" data-r="pod-neha">pod/neha<small>this website · you are here</small></button></div>');
   return;
  }
  const W=g.clientWidth,H=g.clientHeight,cx=W*.47,cy=H*.5,R=Math.min(W*.27,H*.3),r=Math.min(W*.17,H*.27);
  const ang=[Math.PI*1.03,-Math.PI*.3,Math.PI*.32],nodes=[];
  const add=(x,y,html,line)=>{g.insertAdjacentHTML('beforeend',html);const n={x,y,line,el:g.lastElementChild};nodes.push(n);return n};
  PROJ.forEach((cl,ci)=>{
   const a=ang[ci],x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R;
   const group=add(x,y,`<span class="nd cl" style="--cc:${cl.cc};animation-delay:${.15+ci*.1}s,${ci}s">${cl.c}</span>`,n=>`<path class="c" d="M${cx},${cy} Q${(cx+n.x)/2},${(cy+n.y)/2-30} ${n.x},${n.y}"/>`);
   const n=cl.items.length,spread=Math.PI*(n>4?1.25:.95);
   cl.items.forEach((it,i)=>{
    const b=a-spread/2+spread*(n===1?.5:i/(n-1)),px=Math.max(70,Math.min(W-70,x+Math.cos(b)*r)),py=Math.max(30,Math.min(H-30,y+Math.sin(b)*r*.9));
    add(px,py,`<button class="nd" data-r="${it[0]}" style="animation-delay:${.5+ci*.15+i*.06}s,${(i+ci)*.7}s">${it[0]}<small>${cl.c.toLowerCase()}</small></button>`,n=>`<path d="M${group.x},${group.y} L${n.x},${n.y}" style="animation-delay:${.4+i*.08}s"/>`);
   });
  });
  add(Math.min(W-100,W*.88),H*.5,'<button class="nd self" data-r="pod-neha" style="animation-delay:.9s,1.4s">pod/neha<small>this website · you are here</small></button>',n=>`<path class="self" d="M${cx},${cy} Q${(cx+n.x)/2},${cy+40} ${n.x},${n.y}"/>`);
  // on smaller windows some would overlap: nudge those apart, around the hub and the GitHub card
  const o=g.getBoundingClientRect(),still=[g.querySelector('.hub'),vb.querySelector('.fresh')].filter(Boolean).map(el=>{const q=el.getBoundingClientRect();return {x:(q.left+q.right)/2-o.left,y:(q.top+q.bottom)/2-o.top,w:el.offsetWidth,h:el.offsetHeight,fixed:true}});
  spread([...nodes.map(n=>({x:n.x,y:n.y,w:n.el.offsetWidth,h:n.el.offsetHeight})),...still],W,H).slice(0,nodes.length).forEach(({x,y},i)=>{const n=nodes[i];n.x=x;n.y=y;n.el.style.left=x+'px';n.el.style.top=y+'px'});
  svg.innerHTML=nodes.map(n=>n.line(n)).join('');
 }
 layout();const ro=new ResizeObserver(layout);ro.observe(g);timers.push({ro});
 const FLAT=PROJ.flatMap((cl,ci)=>cl.items.map((it,i)=>({ci,i,cl,it})));
 function openProj(k){
  const {cl,it}=FLAT[k],[name,desc,stat,arch]=it,[q,lim]=EXTRA[name]||['',''];
  let pv=$('pv');if(!pv){vb.insertAdjacentHTML('beforeend','<section id="pv" aria-label="Project"></section>');pv=$('pv')}
  pv.style.setProperty('--pc',cl.cc);
  pv.innerHTML=`<div class="pvh"><div><p class="pvm"><button class="back" id="pvb">← all projects</button><span class="pill" style="background:${cl.cc}">${cl.c}</span><span class="mono">${String(k+1).padStart(2,'0')} / ${FLAT.length}</span></p>
   <h3>${name}</h3><p class="pvd">${desc}</p></div>
   <div class="pvq"><p class="lbl">the question</p><blockquote>${q}</blockquote><p class="lbl">the finding</p><p class="find">${stat}</p></div></div>
   <div class="pipe" id="pipe"><svg id="pipesvg" aria-hidden="true"></svg>${arch.map((st,i)=>{const [a,b]=st.split('|');return `<div class="stp" style="animation-delay:${.15+i*.12}s"><span class="sn">${String(i+1).padStart(2,'0')}</span><b>${a}</b><span>${b||''}</span></div>`}).join('')}</div>
   <div class="pvf"><p class="lim"><b>Honest limits.</b> ${lim}</p><div class="pvn"><button class="btn ghost" id="pvp">← prev</button><button class="btn ghost" id="pvn">next →</button><a class="btn" href="${GH+name}" target="_blank" rel="noopener">View repo ↗</a></div></div>`;
  requestAnimationFrame(()=>pv.classList.add('on'));
  const pipe=$('pipe'),sv=$('pipesvg');
  const wire=()=>{const pr=pipe.getBoundingClientRect(),cs=[...pipe.querySelectorAll('.stp')].map(c=>c.getBoundingClientRect());let h='';
   for(let i=0;i<cs.length-1;i++){const a=cs[i],b=cs[i+1];let d;
    if(Math.abs(a.top-b.top)<20){const x1=a.right-pr.left,y=a.top+a.height/2-pr.top,x2=b.left-pr.left;d=`M${x1},${y} C${x1+30},${y} ${x2-30},${y} ${x2},${y}`}
    else{const x1=a.left+a.width/2-pr.left,y1=a.bottom-pr.top,x2=b.left+b.width/2-pr.left,y2=b.top-pr.top;d=`M${x1},${y1} C${x1},${y1+20} ${x2},${y2-20} ${x2},${y2}`}
    h+=`<path class="wire" d="${d}"/><path class="flow" d="${d}"/>`+[0,1,2].map(j=>`<circle r="4" class="pk"><animateMotion dur="1.8s" begin="${j*.6}s" repeatCount="indefinite" path="${d}"/></circle>`).join('')}
   sv.innerHTML=h};
  const ro=new ResizeObserver(wire);ro.observe(pipe);setTimeout(wire,700);
  $('pvb').onclick=()=>{pv.classList.remove('on');ro.disconnect()};
  $('pvp').onclick=()=>{ro.disconnect();openProj((k-1+FLAT.length)%FLAT.length)};
  $('pvn').onclick=()=>{ro.disconnect();openProj((k+1)%FLAT.length)};
  window.nyxSay?.({plumbline:'The flagship. Benchmarks lie; this proves it.',flowguard:'My bodyguard, basically.',fuuin:'Never unpickle strangers.',regress:'Seed noise is not a regression.'}[name]||name+'. One of my favourites.');
 }
 g.addEventListener('click',e=>{const n=e.target.closest('.nd[data-r]');if(!n)return;
  window.hasNote(n.dataset.r)?window.go('projects',n.dataset.r):openProj(FLAT.findIndex(f=>f.it[0]===n.dataset.r))});
}

const DATES=['2025-11-01','2026-01-12','2026-01-12','2026-02-01','2026-02-08','2026-02-09','2026-02-19','2026-03-07','2026-03-17','2026-03-27','2026-03-27','2026-03-27','2026-04-20','2026-04-29','2026-05-15','2026-06-03','2026-07-23','2026-07-30','2026-08-01','2026-08-10','2026-08-13','2026-09-06','2026-10-14',...Array(11).fill('2026-10-31'),...Array(10).fill('2026-11-06'),'2026-11-13','2026-11-14','2026-12-18'];
const kpis=a=>`<div class="kpis">${a.map(([n,l,c])=>`<div class="card"><b style="${c?'color:'+c:''}">${n}</b><span>${l}</span></div>`).join('')}</div>`;
function heat(){
 const dates=LIVE?.github.createdDates||DATES,cnt={};dates.forEach(d=>cnt[d]=(cnt[d]||0)+1);
 const weeks=61,today=new Date(),start=new Date(today);start.setHours(0,0,0,0);start.setDate(start.getDate()-((start.getDay()+6)%7)-(weeks-1)*7);let cells='';
 const inRange=dates.filter(d=>new Date(d+'T00:00:00')>=start);
 const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,2).filter(([,c])=>c>1);
 for(let w=0;w<weeks;w++)for(let d=0;d<7;d++){const t=new Date(start);t.setDate(t.getDate()+w*7+d);const k=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`,c=cnt[k]||0;
  cells+=`<i style="grid-column:${w+1};grid-row:${d+1};background:${c?['','#c9b8ff','#9d86ff','#ff8a6e','#ff5a3c'][Math.min(4,c>5?4:c>2?3:c)]:'rgba(21,23,58,.06)'}"${c?` title="${k}: ${c} repo${c>1?'s':''}"`:''}></i>`}
 return `<div class="heat card"><div class="hh"><p class="lbl">ingest history · public repos created per day</p><span class="mono">${MON[start.getMonth()]} ${start.getFullYear()} → ${MON[today.getMonth()]} ${today.getFullYear()} · ${inRange.length} rows</span></div><div class="hg">${cells}</div><div class="hh">${top.map(([d,c])=>`<span class="mono">${fmtDay(d+'T00:00:00')}: ${c} repos in one day</span>`).join('')}</div></div>`;
}
function socials(){
 const S=[['GH','GitHub','NehaSama4833','https://github.com/NehaSama4833','#c9b8ff',`${REPO_N} public repos`],['in','LinkedIn','neha-sharma-b08737316','https://www.linkedin.com/in/neha-sharma-b08737316','#8fd0ff','what I\'m up to'],['X','X','@Nehaa_4833','https://x.com/Nehaa_4833','#ffc9b8','thinking out loud about MLOps'],['S','Sessionize','NehaSharma','https://sessionize.com/NehaSharma/','#ffe27a','speaker profile'],['M','Medium','@neharakeshsharma2207','https://medium.com/@neharakeshsharma2207','#e3e3e3','longer posts'],['@','Email','nehasharma.byte@gmail.com','mailto:nehasharma.byte@gmail.com','#dfe89b','fastest way to reach me']];
 const R=[['github','repo','plumbline — ground-truth LLM latency'],['github','repo','flowguard — IFC vs prompt injection'],['x','post','notes on p99 and tail latency'],['linkedin','role','AWS Student Builder Group leader'],['github','oss','llm-d #3285 dashboard docs'],['github','oss','llm-d router #3895 plugin types'],['linkedin','role','GDGoC cloud lead'],['github','repo','regress — seed noise vs regression'],['x','post','prompt injection is a systems problem'],...TALKS_SRC.map(t=>['talks',t.status==='upcoming'?'booked':'given',`${t.title} · ${t.where.split(' · ')[0]}`]),...(LIVE?.github.portfolio||[]).slice(0,3).map(r=>['github','repo',`${r.name}${r.description?' — '+r.description:''}`]),...(LIVE?.medium.articles||[]).slice(0,2).map(a=>['medium','post',a.title]),['github','repo','batchsim — continuous batching'],['email','open','internships · ML infra · AI security']];
 vb.innerHTML=`<div class="full">${kpis([['6','sources'],[REPO_N,'public repos'],[String(TALKS_SRC.length),`talks · ${TALK_GIVEN} given, ${TALK_UP} booked`],[LIVE?'nightly':'live','freshness','#4d5a12']])}
 <div class="ing"><div class="srcs">${S.map(([ic,n,h,u,c,m],i)=>`<a class="src card" href="${u}" target="_blank" rel="noopener" style="--sc:${c};--d:${i*.4}s"><span class="ic">${ic}</span><span><b>${n}</b><span>${h}</span><span class="m">${m}</span></span><em>● live</em></a>`).join('')}</div>
 <div class="rcol"><div class="ds card"><header><b>dataset: neha_public_v1</b><span class="mono" style="font-size:12px;color:var(--dim)">rows ingested <b id="rc" style="color:var(--ink)">0</b> · schema ok</span></header><div class="tw"><table><thead><tr><th>source</th><th>type</th><th>record</th></tr></thead><tbody id="rows"></tbody></table></div><p class="sample">These rows are a small preview of what's on each one. Click a card to visit the real thing.</p></div>${heat()}</div></div></div>`;
 let k=0,n=0;const tb=$('rows');
 const add=()=>{const r=R[k++%R.length];const tr=document.createElement('tr');tr.className='new';tr.innerHTML=`<td>${escHTML(r[0])}</td><td>${escHTML(r[1])}</td><td>${escHTML(r[2])}</td>`;tb.prepend(tr);while(tb.rows.length>9)tb.deleteRow(-1);$('rc').textContent=(++n).toLocaleString()};
 for(let i=0;i<7;i++)add();later(add,1400);
}

const RUNS=[['deadheat','run','Does request hedging bias which answers win in LLM serving?','in progress',null],['batch-leak','run','Can batch nondeterminism leak other users\' traffic?','in progress',null],['yuragi-','ok','Does batch size, threads or dtype change predictions?','bf16 flipped 1–2 / 1,797','yuragi-'],['kakunin-','ok','Does a transformer memory calculator match real RSS?','RSS 1.04–2.12× predicted','kakunin-'],['saigen','ok','"I set the seed": is training really reproducible?','unseeded: 6 runs, 6 results','saigen'],['osen','ok','Can detectors catch altered benchmark leaks?','13-gram misses 91%','osen'],['mekiki','ok','Can you estimate accuracy without labels after shift?','fails on blur + rotation','mekiki'],['kioku','ok','Can you cache predictions on approximate inputs?','LSH changes 34–47% of answers','kioku'],['sukima','ok','Workers × threads on a 2-core model server','oversubscribed: 10–50× slower','sukima']];
function research(){
 const B={
 'deadheat':{m:'dead heat · a tie at the finish',q:'Does request hedging bias which answers win in LLM serving?',why:'Request hedging sends the same request twice and keeps whichever response arrives first. It\'s supposed to reduce latency, especially for slower requests. But here\'s something I\'m curious about: does the first response always mean the better response? Or does this quietly favour shorter answers?',now:'I\'m measuring how often the winning answer is different from what a single, normal request would have given. I\'m also turning the checks into a small audit tool called hedgecheck, which I\'ll try on a simulated endpoint first.'},
 'batch-leak':{m:'working title',q:'Can batch nondeterminism leak other users\' traffic?',why:'An LLM\'s answer can shift a tiny bit depending on which other requests happen to share its batch. That got me wondering: if you watched those tiny shifts closely enough, could you learn something about what other people are sending? If yes, that\'s a side channel.',now:'It\'s running on my laptop right now. It grew out of yuragi-, where I measured how much batch size alone moves a model\'s outputs.'},
 'yuragi-':{m:'揺らぎ · fluctuation',q:'Does batch size, thread count or dtype ever change a model\'s prediction?',set:'I ran all 1,797 digit images through a small MLP and a small transformer, changing the batch size (1 to 1,797), the thread count and the number format (fp32, float16, bfloat16), and compared everything against a float64 reference.',ct:'predictions flipped, out of 1,797',u:'',bars:[['fp32 · any batch or threads',0],['float16',0],['bfloat16 · MLP',1],['bfloat16 · transformer',2,1]],f:['In fp32 the logits changed with batch size for almost every sample (by up to 1.9e-5), but no prediction flipped.','bfloat16 flipped 1 (MLP) and 2 (transformer) predictions: exactly the samples whose top-1 margin was under 0.01.','So the drift is real, but tiny. It only matters when the model was already torn between two answers.'],lim:'CPU only, tiny models. GPU kernels pick different algorithms by batch size and can drift much more.',run:'5 tests · ~1 min'},
 'kakunin-':{m:'確認 · verification',q:'Does a transformer memory calculator match the memory a real process uses?',set:'Memory calculators are everywhere, but I wanted to see if one actually matches reality. So I wrote my own (weights, KV cache, activations), ran 36 different setups in fresh processes, and measured how much memory each one really used.',ct:'measured ÷ predicted memory (1.0 = perfect)',u:'×',bars:[['full estimate · median',1.40],['full estimate · worst',2.12],['weights + KV only · median',2.16],['weights + KV only · worst',5.38,1]],f:['Tensor formulas were exact: parameters, weight bytes and KV-cache bytes matched in 36/36 runs, byte for byte.','Real process memory was 1.04–2.12× my full estimate, and up to 5.38× if you only count weights + KV cache.','The "max batch that fits" answer overshot a 1 GiB budget by up to 1.41× when actually run.'],lim:'One small architecture, prefill only, CPU memory. GPU memory behaves differently.',run:'5 tests · ~10 min'},
 'saigen':{m:'再現 · reproduction',q:'"I set the seed": is training actually reproducible?',set:'Everyone says "I set the seed" like it fixes everything. I trained the same model again and again in fresh processes, changed one setting at a time, and hashed the final weights to count how many different results I got.',ct:'distinct results per experiment (1 = reproducible)',u:'',bars:[['same seed · 5 processes',1],['small MLP · 1 vs 2 threads',1],['wide MLP · 1 vs 2 threads',2],['float32 vs float64',2],['one unseeded shuffle · 6 runs',6,1]],f:['Same seed and same thread count gave bit-identical weights across fresh processes.','Thread count only changed the weights once the matrices were big enough. The small network hid it.','One unseeded numpy shuffle gave 6 different results from 6 runs, about as much spread as changing the seed.'],lim:'CPU, one machine, one small dataset. GPU kernels, DataLoader workers and library upgrades were not tested.',run:'5 tests · a few min'},
 'osen':{m:'汚染 · contamination',q:'Can simple detectors catch benchmark leaks that were slightly altered?',set:'If test questions leak into training data, benchmark scores look better than they are. I planted leaks I knew about (copied, reworded, cut, reordered, hidden in longer text) into about 1,000 real paragraphs, then checked which detectors could find them, with every detector allowed the same 5% false alarms.',ct:'leaks caught when 30% of the words are changed',u:'%',bars:[['exact match',0],['13-gram overlap (the usual check)',9,1],['8-gram overlap',35],['5-gram overlap',51],['char 5-gram cosine',61]],f:['The standard 13-gram check missed 91% of leaks once 30% of the words were changed.','Shorter n-grams and character similarity did better, but none caught everything at 5% false alarms.','Character similarity failed on leaks hidden inside longer text (24%), where n-grams were perfect. No detector wins every case.'],lim:'Synthetic edits, not real model memorisation. No paraphrase or translation leaks.',run:'8 tests · ~20 s'},
 'mekiki':{m:'目利き · a discerning eye',q:'Can you estimate a model\'s accuracy without labels after the inputs shift?',set:'Once a model is deployed, you usually don\'t have labels anymore. So I tested methods that guess accuracy from the model\'s own confidence, on images I messed up on purpose (noise, brightness, dropout, blur, rotation), with 3 models and 3 splits.',ct:'ATC estimate error, in accuracy points (lower is better)',u:'',bars:[['no shift',1.2],['label shift',1.2],['brightness',8.5],['pixel dropout',9.2],['gaussian noise',28.6],['rotation',32.5],['blur',36.9,1]],f:['It worked for pixel dropout, brightness and label shift.','It failed badly on blur and rotation: models stayed confident while accuracy collapsed. The worst case guessed ~100% when the truth was 10–13%.','So a model\'s confidence alone isn\'t a safe way to monitor it in production.'],lim:'Tiny images and small models. I did not implement domain-classifier or ensemble estimators.',run:'5 tests · ~1 min'},
 'kioku':{m:'記憶 · memory',q:'Can you cache predictions on near-duplicate inputs without returning wrong answers?',set:'Real traffic repeats itself a lot, so caching sounds like free speed. I replayed 20,000 requests (some exact repeats, most slightly changed) through a classifier behind different caches, and counted how often the cache gave a different answer than the model would have.',ct:'answers changed by the cache (jitter 2.0)',u:'%',bars:[['exact bytes',0],['quantized grid',0],['LSH · 20 bits',4.1],['LSH · 16 bits',5.7],['LSH · 12 bits',16.1],['LSH · 8 bits',46.9,1]],f:['LSH with few bits "hit" 99% of requests but changed 34–47% of the answers.','Quantizing inputs was safe (about 0% changed) but only helped when the jitter was small.','16–20 bit LSH is the middle ground: 66–90% hits, 1.3–5.7% changed answers. The right setting depends on how costly a wrong answer is.'],lim:'Pixel noise on digits stands in for real traffic. Time savings for big models are derived, not measured end to end.',run:'5 tests · ~2 min'},
 'sukima':{m:'隙間 · the gap between',q:'On 2 CPU cores, should a model server use more threads or more worker processes?',set:'I only had 2 CPU cores, so I wanted to know the best way to use them. I tried every mix of worker processes and threads, with a tiny model and a small transformer, and 1 to 16 people sending requests at the same time.',ct:'transformer, 16 clients: requests per second',u:'',bars:[['1 worker × 1 thread',262],['1 × 2',374],['2 × 1',480],['4 × 1',467],['2 × 2 (oversubscribed)',10,1],['4 × 2 (oversubscribed)',27,1]],f:['Oversubscribing the cores was catastrophic: 2 workers × 2 threads fell to 10 req/s (vs 480), with p99 at 2.5 seconds.','With one client, threads helped. With several clients, single-threaded processes won (494 vs 370 req/s).','For a tiny model the server was bound by queues and pickling, not compute.'],lim:'One shared 2-vCPU sandbox, batch size 1, Python queues. Real servers (Triton, vLLM) were not compared.',run:'4 tests · ~8 min'}};
 // the small chart on each card: the same numbers as in its brief, the one that matters most in colour
 const mini=d=>{if(!d.bars)return '<div class="mini none"><span>no numbers until I trust them</span></div>';const top=Math.max(...d.bars.map(b=>b[1]))||1,[l,v]=d.bars.find(b=>b[2])||d.bars.at(-1);
  return `<div class="mini"><div class="mb" role="img" aria-label="${escHTML(d.ct)}: ${d.bars.map(([l,v])=>`${escHTML(l)} ${v}${d.u}`).join(', ')}">${d.bars.map(([l,v,hi])=>`<i${hi?' class="hi"':''} style="height:${v/top*100}%" title="${escHTML(l)}: ${v}${d.u}"></i>`).join('')}</div><span>${escHTML(l)}: ${v}${d.u}</span></div>`};
 vb.innerHTML=`<div class="full">${kpis([['9','experiment runs'],['7','finished'],['2','running','#ff5a3c'],['7/7','with tests + honest limits']])}
 <div class="rgrid">${RUNS.map(([n,s,h,m],i)=>`<button type="button" class="run card" data-r="${n}" style="animation-delay:${i*.05}s"><div class="rt"><b class="mono">${n}</b><span class="pill ${s}">${s==='run'?'running':'finished'}</span></div><p>${h}</p><div class="rm">${m}</div>${mini(B[n])}<span class="rl mono"><span>${B[n].ct||''}</span><span>read the brief →</span></span></button>`).join('')}</div></div>
 <div class="rb" id="rb" role="dialog" aria-modal="true" aria-labelledby="rbq" hidden><div class="rbs" id="rbs"></div><article class="rbp card" id="rbp"></article></div>`;
 const rb=$('rb'),rbp=$('rbp'),behind=[vb.firstElementChild,view.querySelector('.vtop')];
 window.closeBrief=()=>{rb.classList.remove('on');behind.forEach(b=>b.inert=false);setTimeout(()=>{if(!rb.classList.contains('on'))rb.hidden=true},300)};
 window.openBrief=n=>{const r=RUNS.find(x=>x[0]===n),d=B[n],run=r[1]==='run',mx=d.bars?Math.max(...d.bars.map(b=>b[1]))||1:1;
  rbp.innerHTML=`<header><div><b class="mono">${n}</b> <span class="mono k">${d.m}</span></div><button class="x" id="rbx" aria-label="Close brief">×</button></header>
  <span class="pill ${r[1]}">${run?'running · no public repo yet':'finished · '+d.run}</span>
  <h3 id="rbq">${d.q}</h3>
  ${run?`<p class="lbl">why it matters</p><p>${d.why}</p><p class="lbl">where it is now</p><p>${d.now}</p><p class="note">I\'ll share the results once I trust them. No numbers until then!</p>`:
  `<p class="lbl">what I did</p><p>${d.set}</p>
  <figure class="rbc"><figcaption class="lbl">${d.ct}</figcaption>${d.bars.map(([l,v,h])=>`<div class="br${h?' hi':''}"><span>${l}</span><i style="--w:${Math.max(v/mx*100,v?2:0)}%"></i><b>${v}${d.u}</b></div>`).join('')}</figure>
  <p class="lbl">what I found</p><ol>${d.f.map(x=>`<li>${x}</li>`).join('')}</ol>
  <p class="lim"><b>Honest limits.</b> ${d.lim}</p>
  <a class="btn" href="${GH+r[4]}" target="_blank" rel="noopener">Open the repo ↗</a>`}`;
  rb.hidden=false;rbp.scrollTop=0; // scrolling to the top also lays it out, so the slide-in has a starting point
  rb.classList.add('on');behind.forEach(b=>b.inert=true);$('rbx').onclick=()=>window.up();window.nyxSay?.(run?'Still in progress! She only shares numbers once she trusts them.':'Every number here comes straight from her repo.')};
 vb.querySelector('.rgrid').addEventListener('click',e=>{const c=e.target.closest('.run');if(c)window.go('research',c.dataset.r)});
 $('rbs').onclick=()=>window.up();
}

// This site's own deploys: one column per run, as tall as the seconds it took. Nothing here is made up:
// the nightly job reads them from GitHub (scripts/ingest.ts).
const RAN={nightly:'nightly run',push:'after a change',manual:'started by hand'},ENDED={passed:'live in',failed:'failed after',cancelled:'cancelled after'};
const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
function runNote(runs,when){const ok=runs.filter(r=>r.result==='passed'),last=ok.findLast(r=>r.trigger==='nightly');
 return `<b>Usually live in ${middle(ok.map(r=>r.seconds))} s.</b>${last?` Last nightly run: ${when(last.at)}, ${last.seconds} s.`:''}`}
function runChart(runs,day,when){
 const lbl='<p class="lbl">this site\'s pipeline · seconds from start to live</p>';
 if(!runs.some(r=>r.result==='passed'))return `<div class="pan card chartp">${lbl}<p class="read">GitHub didn\'t share the run history last night. It\'ll be back after the next run.</p></div>`;
 const max=Math.max(...runs.map(r=>r.seconds)),step=max>150?60:30,top=Math.ceil(max/step)*step,ticks=Array.from({length:top/step+1},(_,i)=>i*step),off=runs.some(r=>r.result!=='passed');
 return `<div class="pan card chartp">${lbl}<p class="read" id="runread">${runNote(runs,when)}</p>
 <div class="plot" id="runplot" tabindex="0" role="group" aria-label="The last ${runs.length} runs. Left and right arrow keys go through them one by one.">${ticks.map(t=>`<i class="gl" style="bottom:${t/top*100}%"><b>${t}</b></i>`).join('')}<div class="cols">${runs.map((r,i)=>`<span class="col ${r.result==='passed'?r.trigger:'off'}" data-i="${i}"><i style="height:${Math.max(2,r.seconds/top*100)}%"></i></span>`).join('')}</div></div>
 <div class="xax mono"><span>${day(runs[0].at)}</span><span>${runs.length} runs</span><span>${day(runs.at(-1).at)}</span></div>
 <div class="leg"><span class="nightly">nightly</span><span class="push">after a change</span>${off?'<span class="off">cancelled or failed</span>':''}</div>
 <table class="sr"><caption>Pipeline runs</caption><tr><th>When</th><th>Why</th><th>Result</th></tr>${runs.map(r=>`<tr><td>${when(r.at)}</td><td>${RAN[r.trigger]}</td><td>${ENDED[r.result]} ${r.seconds} seconds</td></tr>`).join('')}</table></div>`;
}
// point at a column, tap it, or use the arrow keys, and the line above the chart tells you about that run
function readRunsWith(runs,when){
 const plot=$('runplot'),read=$('runread');if(!plot)return;const cols=[...plot.querySelectorAll('.col')],rest=read.innerHTML;let at=-1;
 const show=i=>{cols[at]?.classList.remove('on');at=i;const r=runs[i];if(!r){read.innerHTML=rest;return}cols[i].classList.add('on');read.textContent=`${when(r.at)} · ${RAN[r.trigger]} · ${ENDED[r.result]} ${r.seconds} s`};
 plot.onpointermove=plot.onpointerdown=e=>{const c=e.target.closest('.col');if(c)show(+c.dataset.i)};plot.onpointerleave=e=>{if(e.pointerType==='mouse')show(-1)};plot.onblur=()=>show(-1);
 plot.onkeydown=e=>{const to={ArrowRight:at+1,ArrowLeft:at<0?runs.length-1:at-1,Home:0,End:runs.length-1}[e.key];if(to===undefined)return;e.preventDefault();show(Math.max(0,Math.min(runs.length-1,to)))};
}
function writing(){
 const ARTS=(LIVE?.medium.articles||[]).filter(a=>a.url.startsWith('https://medium.com/'));
 const L=[['w','review','"I set the seed" and other bedtime stories'],['w','review','drift detectors over-alarm by default'],['i','draft','why your LLM benchmark lies about p99'],['i','draft','retries without a budget: anatomy of a storm'],['i','draft','continuous batching, explained with queues'],['i','idea','prompt injection is a systems problem, not a prompt problem'],['i','idea','canary rollouts and the peeking problem'],['e','blocked','pickle files can run code (please stop)']];
 const runs=LIVE?.pipeline?.runs||[],steps=LIVE?.log||[],ist=(iso,o)=>new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',hour12:false,...o});
 const day=iso=>ist(iso,{day:'numeric',month:'short'}),when=iso=>ist(iso,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' IST';
 const SER=[['LLM serving reliability',4,'#ff8a6e'],['AI security',2,'#9d86ff'],['MLOps reliability',2,'#a9b44f']];
 const TAGS=[['latency',5],['llm-serving',4],['reliability',4],['security',3],['mlops',3],['kubernetes',2],['evals',2],['drift',1],['queues',2],['retries',1]];
 vb.innerHTML=`<div class="obs2">
 <div class="pan card"><p class="lbl">articles published</p><div class="big">${ARTS.length?ARTS.length:'0 <small>/ first one soon</small>'}</div></div>
 <div class="pan card"><p class="lbl">drafts in flight</p><div class="big">${L.length}</div></div>
 <div class="pan card"><p class="lbl">cadence target</p><div class="big">2<small>/week</small></div></div>
 <div class="pan card"><p class="lbl">alert</p>${ARTS.length?'<div class="big" style="color:#4d5a12;font-size:20px;line-height:1.3">writer_block <small>resolved</small></div>':'<div class="big" style="color:#c2361d;font-size:20px;line-height:1.3">writer_block <small>firing</small></div>'}</div>
 <div class="pan card drafts"><p class="lbl">what I\'m working on</p><ul>${L.map(([l,st,t])=>`<li><span class="lv ${l}">${st}</span>${t}</li>`).join('')}</ul></div>
 <div class="pan card logs"><p class="lbl">${steps.length?`this site\'s pipeline · what the last run logged, ${when(steps[0].at)}`:'this site\'s pipeline'}</p>${steps.map(l=>`<div><span class="mono t">${ist(l.at,{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span><span class="lv ${l.level==='warn'?'w':'i'}">${l.level==='warn'?'WARN':'INFO'}</span>${escHTML(l.text)}</div>`).join('')||'<div>No log yet. The nightly run writes one.</div>'}</div>
 ${runChart(runs,day,when)}
 <div class="pan card"><p class="lbl">series (planned)</p>${SER.map(([n,c,col])=>`<div class="ser"><span>${n}</span><i style="width:${c*22}%;background:${col}"></i><b>${c}</b></div>`).join('')}</div>
 <div class="pan card"><p class="lbl">labels</p><div class="cloud">${TAGS.map(([t,c])=>`<span style="font-size:${12+c*3}px;opacity:${.55+c*.09}">${t}</span>`).join('')}</div></div>
 </div><p class="sample latest">${ARTS.length?`Latest: <a href="${escHTML(ARTS[0].url)}" target="_blank" rel="noopener" style="color:var(--ink)">${escHTML(ARTS[0].title)} ↗</a> · the rest are drafts I'm working on.`:"These are drafts I'm working on, not published posts yet. The first one is coming soon, I promise."}</p>`;
 readRunsWith(runs,when);
}

function community(){
 const NODES=[['sbg-nmiet','AWS Student Builder Group','leader','1600+','members','#ffb8a3','I lead the AWS Student Builder Group at my college. We\'re 1600+ members now and still growing.'],['gdgoc','Google Developer Groups on Campus','cloud lead','cloud','track','#c9b8ff','I run the cloud track for Google\'s developer community on campus.'],['amar-media','AMAR Media','social sector lead','social','sector','#ffe27a','A media team linked to the Salesian Sisters of Don Bosco. I lead the social sector work there.'],['acm','ACM chapter','mentor','ACM','mentor','#dfe89b','I mentor juniors in my college\'s ACM chapter.'],['hertechera','HerTechEra · AWS User Group Pune','volunteer','Pune','community','#9fd6ff','I volunteer with HerTechEra at the AWS User Group Pune.']];
 const TALKS=TALKS_SRC.map(t=>[t.status==='upcoming'?'upcoming':'done',[t.where,fmtWhen(t.when)].filter(Boolean).join(' · '),t.title,t.status==='upcoming'?'hot':'']);
 vb.innerHTML=`<div class="full">${kpis([['5','nodes in the cluster'],['1600+','people reached','#ff5a3c'],[String(TALKS.length),'talks'],['Ready','node status','#4d5a12']])}
 <div class="cgrid"><div class="nodes">${NODES.map(([id,n,r,v,u,c,d],i)=>`<div class="node card" style="--nc:${c};animation-delay:${i*.08}s"><div class="rt"><span class="mono">node/${id}</span><span class="pill ok">Ready</span></div><h4>${n}</h4><p class="role">role: <b>${r}</b></p><p class="nd2">${d}</p><div class="nv"><b>${v}</b><span>${u}</span></div><div class="pulse"></div></div>`).join('')}
 <div class="node card kn"><span class="mono">$ kubectl get nodes</span><pre class="mono">NAME         STATUS  ROLE
sbg-nmiet    Ready   leader
gdgoc        Ready   cloud-lead
amar-media   Ready   social-lead
acm          Ready   mentor
hertechera   Ready   volunteer</pre></div></div>
 <div class="evs"><p class="lbl" style="margin:0">talks · <a href="https://sessionize.com/NehaSharma/" target="_blank" rel="noopener" style="color:var(--ink)">speaker profile ↗</a></p>${TALKS.map(([st,w,t,h],i)=>`<div class="ev card ${h}" style="animation:pop2 .5s ${.2+i*.1}s backwards"><div class="rt" style="display:flex;justify-content:space-between;gap:8px"><span class="lbl" style="margin:0">${escHTML(w)}</span><span class="pill ${st==='upcoming'?'run':'ok'}">${st}</span></div><h4>${escHTML(t)}</h4></div>`).join('')}</div></div></div>`;
}

function resume(){
 const M=[['2025-11-01','Sarthi','first Android app'],['2026-01-12','AWS','first cloud deploys'],['2026-07-30','MLOps','first pipeline'],['2026-08-13','autoscaler','LSTM scales k8s'],['2026-09-06','promptsentinel','WAF for LLMs'],['2026-10-31','serving sims','plumbline · batchsim · routewise'],['2026-11-06','studies','7 honest experiments'],['2026-11-14','flowguard','IFC vs injection'],['2026-12-11','open source','first llm-d PR']];
 const STACK=['Python','PyTorch','Kubernetes','AWS','Terraform','TypeScript','Java','C / C++','JavaScript','Android','Git'];
 vb.innerHTML=`<div class="mc"><div class="mcl">
 <div class="card"><div class="mctop"><div><p class="lbl">model card</p><h3>neha-sharma <span style="color:var(--poppy)">v2026</span></h3><span class="pill ok">status: deployed · open to internships</span></div>
 <div class="getcv"><a class="btn" href="/Neha-Sharma-Resume.pdf" download>Download résumé (PDF)</a><p class="lbl">one page · no phone number, bots read this too</p></div></div>
 <dl><dt>architecture</dt><dd>Computer engineering student at NMIET, Pune</dd>
 <dt>trained on</dt><dd>${REPO_N} public repos, a lot of late nights, and two open-source codebases (KServe and llm-d)</dd>
 <dt>intended use</dt><dd>ML infrastructure, LLM serving reliability and AI security</dd>
 <dt>deployed at</dt><dd>AWS Student Builder Group leader (1600+ members) · GDGoC cloud lead · ACM mentor · HerTechEra volunteer, AWS User Group Pune</dd>
 <dt>known limitations</dt><dd>Might benchmark a question that really didn't need benchmarking.</dd></dl></div>
 <div class="card spec">
  <div class="blk"><p class="lbl" title="training data · education">education</p><b>B.E. Computer Engineering</b><span>NMIET, Pune (SPPU) · class of 2028</span><em>CGPA 9</em><span>as of 2nd year</span><b style="margin-top:8px">Diploma</b><span>before the degree</span><em>91%</em></div>
  <div class="blk"><p class="lbl">certifications</p><b>AWS Cloud Practitioner</b><span>exam Jan 2027</span><b style="margin-top:8px">AWS Associate-level</b><span>next, early 2027</span></div>
  <div class="blk"><p class="lbl">open source</p><a href="https://github.com/llm-d/llm-d/pull/3285" target="_blank" rel="noopener"><b>llm-d #3285&nbsp;↗</b></a><span>docs: why your dashboard panels are empty · in review</span><a href="https://github.com/llm-d/llm-d-router/issues/3895" target="_blank" rel="noopener" style="margin-top:8px"><b>llm-d router #3895&nbsp;↗</b></a><span>so plugins can't read a request that's gone · assigned to me</span></div>
  <div class="blk"><p class="lbl">talks</p><b>From Notebook to Production</b><span>AWKUM, Pakistan · 2026</span><b style="margin-top:8px">AI for school students</b><span>Auxilium Convent</span><b style="margin-top:8px">DevConf</b><span>Feb 2027 · upcoming</span></div>
  <div class="blk wide"><p class="lbl">stack</p><div class="tags">${STACK.map(t=>`<span>${t}</span>`).join('')}</div></div>
 </div></div>
 <div class="card th"><p class="lbl">training history · the dates are real, the loss is a joke</p><svg id="loss" role="img" aria-label="A joke training loss curve with real milestones, from Nov 2025 to Dec 2026"></svg>
 <div class="evals">${[[REPO_N,'public repos'],['7','reproducible studies'],['2','open-source contributions'],['1600+','community members led']].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
  <div class="cta"><a class="btn ghost" href="mailto:nehasharma.byte@gmail.com?subject=About%20your%20r%C3%A9sum%C3%A9">Email me</a><a class="btn ghost" href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn ↗</a><a class="btn ghost" href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub ↗</a></div></div></div>`;
 const sv=$('loss');
 const draw=()=>{const W=sv.clientWidth,H=sv.clientHeight;if(!W)return;const X=d=>{const i=M.findIndex(m=>m[0]===d);return 40+i/(M.length-1)*(W-80)};
  let p='',pts=[];for(let i=0;i<=120;i++){const x=18+i/120*(W-36),f=i/120,y=34+(H-96)*Math.pow(f,.55)+Math.sin(i*1.9)*7*(1-f)+Math.sin(i*.7)*3;pts.push([x,Math.max(14,Math.min(H-34,y))])}
  const yAt=x=>{const i=Math.max(0,Math.min(120,Math.round((x-18)/(W-36)*120)));return pts[i][1]};
  p='M'+pts.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' L');
  const len=W*2.2;
  sv.innerHTML=`<path d="${p}" fill="none" stroke="url(#lg)" stroke-width="2.4" stroke-dasharray="${len}" stroke-dashoffset="${len}" style="animation:draw 2.4s ease forwards"/><defs><linearGradient id="lg"><stop offset="0" stop-color="#b9a3ff"/><stop offset="1" stop-color="#ff5a3c"/></linearGradient></defs>`+
  M.map(([d,n,l],i)=>{const x=X(d),y=yAt(x),last=i===M.length-1,up=i%2===0&&!last,ly=up?y-16:y+24,lx=last?x+34:up?x+7:x-7,an=last?'end':up?'start':'end';const dt=new Date(d).toLocaleDateString('en-US',{month:'short',year:'2-digit'});return `<g style="opacity:0;animation:fadein .5s ${(0.4+i*.22).toFixed(2)}s forwards"><title>${n}: ${l}</title><circle cx="${x}" cy="${y}" r="5" style="fill:var(--card)" stroke="#ff5a3c" stroke-width="2"/><text x="${lx}" y="${ly}" text-anchor="${an}" font-family="Geist" font-size="12" font-weight="500" style="fill:var(--ink)">${n}</text><text x="${lx}" y="${ly+13}" text-anchor="${an}" font-family="JetBrains Mono" font-size="10" style="fill:var(--dim)">${dt}</text></g>`}).join('')+
  `<text x="18" y="${H-8}" font-family="JetBrains Mono" font-size="10" style="fill:var(--dim)">Nov 2025</text><text x="${W-18}" y="${H-8}" text-anchor="end" font-family="JetBrains Mono" font-size="10" style="fill:var(--dim)">Dec 2026</text>`};
 const ro=new ResizeObserver(draw);ro.observe(sv);
}

function security(){
 const OK=[['Strict Content Security Policy','Scripts can only come from this site itself, and inline scripts are blocked completely. Forms can\'t post anywhere.'],
  ['No CDN, no third-party scripts','three.js and rough.js are bundled into the site when it\'s built, pinned to exact versions. There\'s no outside server that could swap them.'],
  ['No server, no database, no login','The whole site is static files. There\'s nothing on a backend to break into, because there is no backend.'],
  ['The contact chat stays in your browser','Everything you type is escaped before it\'s shown, and your message never gets sent anywhere. I tried script injection on it myself, and nothing ran.'],
  ['Safe outside links','Every link that opens a new tab uses rel="noopener", so other sites can\'t take control of this tab.'],
  ['No cookies, no analytics','I don\'t track you. Your light or dark choice is saved in your own browser, and that\'s it.'],
  ['Outside data is treated as untrusted','Every night a pipeline pulls my latest repos and posts from GitHub and Medium. Text gets escaped before it touches the page, links have to match an allow-list, and if anything looks wrong the deploy stops and the old site stays up.']];
 const OPEN=[['\'unsafe-inline\' is still allowed for styles','Scripts are fully locked down, but some animations set inline styles. Moving those into CSS classes will let me remove it.'],
  ['My email is public','Bots can read it, but I\'d rather real people can reach me.'],
  ['No anti-framing header','GitHub Pages can\'t send one. Low risk, since nothing here changes anything when clicked.']];
 const TM=[['your browser','a tampered library or an injected script','no CDN, pinned versions, strict CSP'],['the contact chat','script injection through what you type','escaping, tested'],['Nyx (her own tiny LLM)','prompt injection, or saying wrong things about me','she can only state what\'s on her fact sheet, and a test blocks the deploy if that breaks. A public Break Nyx challenge is coming'],['the nightly data','hidden HTML in a repo description or feed, or broken data','escaping, a link allow-list, and a data contract that blocks the deploy'],['my reputation','a number on this site that isn\'t true','every result links to the repo it came from']];
 vb.innerHTML=`<div class="full secwrap">${kpis([['0','servers to hack'],['0','cookies or trackers'],['0','third-party scripts'],['1','way to report a bug','#ff5a3c']])}
 <div class="secg">
  <div class="card sec"><p class="lbl">what I protect</p><ul class="ck">${OK.map(([t,d])=>`<li><b>${t}</b><span>${d}</span></li>`).join('')}</ul></div>
  <div class="secr">
   <div class="card sec"><p class="lbl">threat model</p><div class="tmw"><table class="tm"><thead><tr><th>what</th><th>could go wrong</th><th>what stops it</th></tr></thead><tbody>${TM.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
   <div class="card sec"><p class="lbl">still open · honest limits</p><ul class="op">${OPEN.map(([t,d])=>`<li><b>${t}</b><span>${d}</span></li>`).join('')}</ul></div>
   <div class="card sec rep"><div><p class="lbl">found something?</p><p>Please tell me! I'll reply within a day, fix it, and credit you here if you'd like.</p></div><a class="btn" href="mailto:nehasharma.byte@gmail.com?subject=Security%20report%3A%20pod%2Fneha">Report a bug</a></div>
  </div>
 </div></div>`;
}

function contact(){
 vb.innerHTML=`<div class="cx"><div class="cl">
  <p class="lbl">POST /v1/neha · model: nyx-online</p>
  <h3>Say hi!<br><em>Let's talk tech.</em></h3>
  <p class="lede">Open to internships, research collaborations, talks, or just a good conversation about tech. Bonus points if you have strong opinions about p99. I'll get back to you within a day.</p>
  <button class="mail" id="mailcp" aria-label="Copy email address">nehasharma.byte@gmail.com<span id="mailst">copy ↗</span></button>
  <div class="socs"><a href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub</a><a href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn</a><a href="https://x.com/Nehaa_4833" target="_blank" rel="noopener">X</a><a href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></div>
  <div class="slo"><div><b>~24h</b><span>reply target</span></div><div><b>IST</b><span>UTC+5:30</span></div><div><b>0</b><span>ghosting incidents</span></div></div>
 </div>
 <div class="chat card"><div class="ch"><span class="dotl"></span><b>nyx</b><span class="mono">· writes your letter to Neha</span></div>
  <div class="log" id="clog" aria-live="polite"></div>
  <div class="chips" id="chips"></div>
  <form class="say" id="cform"><input id="cin" placeholder="Type to Nyx…" autocomplete="off" maxlength="2000" aria-label="Message to Nyx"><button class="btn" type="submit">Send</button></form>
  <div class="err" id="cerr"></div></div></div>`;
 const log=$('clog'),chips=$('chips'),MAIL='nehasharma.byte@gmail.com';
 const fresh=()=>({reason:'',name:'',org:'',named:false,msgs:[],again:false,box:null,sync:null});let st=fresh(),busy=false;
 const bub=(who,text='')=>{const d=document.createElement('div');d.className='b '+who;d.textContent=text;log.append(d);log.scrollTop=log.scrollHeight;return d}; // plain text, never HTML
 function nyx(text,after){busy=true;const d=bub('n');d.innerHTML='<span class="typing"><i></i><i></i><i></i></span>';window.nyxMood?.('think',900);
  setTimeout(()=>{if(!d.isConnected)return;d.textContent='';const words=text.split(' ');let i=0;window.nyxMood?.('talk',words.length*70+400);
   const tick=()=>{if(!d.isConnected)return;d.textContent+=(i?' ':'')+words[i++];log.scrollTop=log.scrollHeight;
    if(i<words.length)setTimeout(tick,45+Math.random()*50);else{busy=false;after&&after()}};tick()},650)}
 const setChips=a=>{chips.innerHTML=a.map(c=>`<button type="button" class="chip">${c}</button>`).join('');log.scrollTop=log.scrollHeight;window.nyxSettle()};
 const CHEER={'Hiring an intern':'Oh nice! She works on ML infrastructure, LLM serving and AI security, so she\'d love to hear about it.','Research collab':'Ooh, she\'ll be excited. She loves a good open question.','Speaking invite':'Yay! She\'s spoken at a school and a university already, and DevConf is coming up next.','Just saying hi':'Hi back! Honestly, those are the best messages.'};
 const ASK={'Hiring an intern':'What\'s the role, and when would it start?','Research collab':'What are you working on?','Speaking invite':'What\'s the event, and when is it?'};
 // whatever is still missing comes next: a name, then the message, then the finished letter
 const next=before=>{
  if(!st.named)return nyx(before+(st.msgs.length?' Who should I sign it from?':' What\'s your name?'));
  if(!st.msgs.length)return nyx(before+' '+(ASK[st.reason]||'What would you like to tell her?'));
  nyx(before+' Here\'s your letter. Change anything you like.',showLetter)};
 const called=n=>/&|^(dr|prof|mr|mrs|ms)\b/i.test(n)?n:n.split(' ')[0];
 function showLetter(){
  const {subject,text}=letter(st.reason,st.name,st.org,st.msgs),card=bub('n req'),phone=matchMedia('(pointer:coarse)').matches;
  card.innerHTML=`<div class="mono lt">202 Accepted · press send to deliver</div><b>To:</b> ${MAIL}<br><b>Subject:</b> <span></span><textarea aria-label="Your letter to Neha. You can edit it."></textarea><div class="ltb"><a class="btn${phone?' ghost':''}" target="_blank" rel="noopener">Open in Gmail ↗</a><a class="btn${phone?'':' ghost'}">Mail app</a><button class="btn ghost" type="button">Copy</button></div>`;
  card.querySelector('span').textContent=subject;
  const box=card.querySelector('textarea'),[gmail,app]=card.querySelectorAll('a'),copy=card.querySelector('button');box.value=text;
  const sync=()=>{const s=encodeURIComponent(subject),b=encodeURIComponent(box.value.replace(/\n/g,'\r\n'));app.href=`mailto:${MAIL}?subject=${s}&body=${b}`;gmail.href=`https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=${s}&body=${b}`;copy.textContent='Copy';box.style.height='auto';box.style.height=Math.min(300,box.scrollHeight+2)+'px'};
  box.oninput=sync;sync();log.scrollTop=log.scrollHeight;st.box=box;st.sync=sync;
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(`To: ${MAIL}\nSubject: ${subject}\n\n${box.value}`);copy.textContent='Copied ✓'}catch{box.focus();box.select();copy.textContent='Press Ctrl+C'}};
  nyx('I can\'t send emails from this website, so pick one and press send yourself. Want to add something? Just type it.',()=>setChips(['Start over']))}
 function handle(t){
  if(busy)return;chips.innerHTML='';bub('u',t);
  if(/^(start over|restart|reset)$/i.test(t)){st=fresh();return nyx('Let\'s start fresh. What brings you here?',()=>setChips(REASONS))}
  if(st.box){const was=st.box.value;st.box.value=addTo(was,t);st.sync();return nyx(st.box.value===was?'What should I add?':'Added it to your letter.',()=>setChips(['Start over']))}
  if(!st.reason){
   const known=REASONS.includes(t),who=!known&&/\b(i'?m|i am|my name is|this is)\b/i.test(t)?readName(t):null,said=who?who.rest:t;st.reason=known?t:readReason(t)||'Something else';
   if(who){st.name=who.name;st.org=who.org;st.named=true}
   if(!known&&said.split(' ').length>2&&letterBody(said))st.msgs.push(said);
   return next(CHEER[st.reason]||(st.msgs.length?'Got it, I\'ll put that in a letter.':'Interesting! I like the unusual ones.'))}
  if(!st.named){
   const who=readName(t);
   if(who){st.name=who.name;st.org=who.org;st.named=true;if(letterBody(who.rest))st.msgs.push(who.rest);return next(`${st.msgs.length?'Thanks':'Nice to meet you'}, ${called(st.name)}!`)}
   if(wantsNoName(t)){st.named=true;return next('No problem, you can sign it yourself.')}
   if(asksWhy(t))return nyx('Just to sign your letter, so she knows who wrote it. You can also say "skip".');
   if(saysNothing(t))return nyx('Who should I sign it from? You can also say "skip".');
   if(!letterBody(t))return nyx('Sure, I can draft it! First, who\'s it from?');
   if(st.again&&t.split(' ').length<4){st.name=t.slice(0,40);st.named=true;return next(`Thanks, ${st.name}!`)} // asked twice, so it's probably just an unusual name
   st.again=true;st.msgs.push(t);return nyx('On it, I\'ll turn that into a letter. Who should I sign it from?')}
  if(!letterBody(t))return nyx('Sure! What should it say?');
  st.msgs.push(t);next('Got it!')
 }
 const asked=window.letterStart;window.letterStart=null; // someone already told the other Nyx what they want to say
 if(asked){st.reason=readReason(asked)||'Something else';st.msgs.push(asked);st.again=true;bub('u',asked);nyx('Let\'s write it! Who should I sign it from?')}
 else nyx('Hi! I\'m Nyx, I help Neha with her messages. What brings you here?',()=>setChips(REASONS));
 chips.addEventListener('click',e=>{const c=e.target.closest('.chip');if(c)handle(c.textContent)});
 $('cin').oninput=()=>$('cerr').textContent='';
 $('cform').onsubmit=e=>{e.preventDefault();const v=$('cin').value.trim();if(!v){$('cerr').textContent='Oops, you forgot to type something.';return}if(busy)return;$('cin').value='';handle(v)};
 $('mailcp').onclick=async()=>{try{await navigator.clipboard.writeText('nehasharma.byte@gmail.com');$('mailst').textContent='copied ✓'}catch{$('mailst').textContent='select to copy'}};
}

let curId=null;
// Decorative text is data, never markup: escape it before it goes into innerHTML.
const escHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vbg=b=>document.documentElement.classList.contains('dark')?b.replace(/(#[0-9a-f]{6}),transparent/gi,'$140,transparent').replace(/,#[0-9a-f]{6}$/i,',#06071a'):b;
window.onTheme=()=>{if(curId&&view.classList.contains('on'))view.style.setProperty('--vbg',vbg(STAGES[curId].bg))};
const R={projects,socials,research,writing,resume,contact,community,security};
window.SECTIONS={...Object.fromEntries(Object.keys(R).map(id=>[id,[]])),projects:[...PROJ.flatMap(c=>c.items.map(it=>it[0])),'pod-neha'],research:RUNS.map(r=>r[0])};
window.openView=id=>{
 const s=STAGES[id],r=(document.querySelector(`.ctr[data-id="${id}"]`)||$('pod')).getBoundingClientRect(); // Security has a page but no button
 view.style.setProperty('--ox',(r.left+r.width/2)+'px');view.style.setProperty('--oy',(r.top+r.height/2)+'px');
 curId=id;view.style.setProperty('--vbg',vbg(s.bg));
 $('vtitle').innerHTML=`${s.t} <em>/ ${s.e}</em>`;$('vstage').innerHTML=`<b>${s.st}</b> · pod/neha`;
 clear();R[id]();vb.scrollTop=0;
 const fx=$('vfx');fx.innerHTML=`<span class="big">${escHTML(s.big)}</span>`+[['#ff5a3c','30vmax','10%','60%','8vw','-6vh'],['#8f7bff','24vmax','70%','10%','-10vw','8vh'],['#a9b44f','18vmax','40%','75%','6vw','-10vh']].map(([c,z,l,t,mx,my],i)=>`<b style="background:radial-gradient(circle,${c}33,transparent 65%);width:${z};height:${z};left:${l};top:${t};--mx:${mx};--my:${my};animation-delay:${-i*4}s"></b>`).join('')+Array.from({length:30},(_,i)=>`<span style="top:${(2+i*3.3)%97}%;font-size:${10+(i*7)%8}px;animation-duration:${50+(i*13)%60}s;animation-delay:${-(i*17)%90}s">${escHTML(s.fx[i%s.fx.length])}</span>`).join('');
 view.classList.add('on');window.viewOpen=true;
 window.nyxGreet(id);window.nyxSettle();setTimeout(window.nyxSettle,900);
};
window.closeView=()=>{view.classList.remove('on');window.viewOpen=false;setTimeout(()=>{if(!view.classList.contains('on')){clear();vb.innerHTML=''}},800)};
$('vback').onclick=()=>window.up();
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const L='#d9ccff',Y='#fff1a6',P='#ffd8cc',G='#dfe89b',R='#ffb8a3',B='#cfe8ff';
const N=(x,y,w,h,t,s,f)=>[x,y,w,h,t,s,f];
const NOTES={
 'pod-neha':{date:'Dec 2026',title:'pod/neha',kanji:'= this website',q:'Can my portfolio be a project, not just a page about projects?',
  why:'I didn\'t want a site that only <span class="u">lists</span> what I built. I wanted the site itself to be built like an <span class="hl">MLOps system</span>, tested like one, and <span class="rd">secured</span> like one.',
  built:['a no-scroll home where ~1,500 words swarm into shapes','a pod with 7 containers, each one opening a pipeline stage','Nyx: a 3D robot in Three.js. Drag her, or ask her about me. <a href="#projects/nyx">Her brain has its own notebook</a>','hand-drawn notebooks for every project (Rough.js)','a night mode that spreads from the moon','a security pass: strict CSP, no CDN, XSS tests','a nightly pipeline: ingest → validate → build → deploy'],
  sticky:['heavy for slow phones (3D + 1,500 words)','most code still lives in one big app.js','Nyx\'s brain is tiny (1.1 MB, loaded only if you chat): one topic, English only','tests cover the data, the links, the layout maths and Nyx\'s honesty. Not the rest yet'],
  dia:{n:[N(10,52,160,56,'visitor','any browser',L),N(235,52,180,56,'GitHub Pages','static · no server',Y),N(470,52,160,56,'Vite bundle','three · rough · fonts',P),N(10,160,160,56,'Nyx','Three.js robot',P),N(235,160,180,56,'the pod','7 containers',G),N(470,160,160,56,'notebooks','Rough.js',B),N(235,270,180,56,'contact chat','never leaves your tab',R)],
   a:[[172,80,231,80],[419,80,466,80],[325,112,325,156],[231,188,174,188],[419,188,466,188],[325,220,325,266]],
   o:[[548,80,190,82]],t:[[548,138,'pinned, no CDN ✓',18,'middle'],[440,295,'no backend =',17,'start'],[440,315,'nothing to hack',17,'start']]},
  res:'what your browser downloads (KB, gzipped)',bars:[['JS (three.js inside)',175,'~175 KB'],['fonts',112,'~112 KB'],['CSS',11,'~11 KB']],max:175,hi:0,
  x1:'Things that broke while I built it: a grey blank page, a word swarm nobody could read, a training curve going <span class="u">up</span> instead of down, an invisible panel that blocked every click, and lines that vanished in dark mode. All fixed and tested.',
  x2:'Security: no inline scripts, no CDN, no cookies, no analytics, no server. Every push is typechecked and built by GitHub Actions before it goes live. Full threat model: <a href="#security">Security</a>.',repo:'NehaSama4833.github.io'},

 nyx:{date:'25 Dec 2026',title:'nyx',kanji:'= goddess of the night',q:'Can a language model be tiny enough for your browser and honest enough to talk about me?',
  why:'Chatbots make things up. One that talks about <span class="u">me</span> really can\'t. So Nyx may only say what\'s on <span class="hl">my fact sheet</span>, and she has to pass an exam before every release.',
  sticky:['one topic: me. English only','thinks in five kinds of steps, no more','my own exam: real visitors are harder'],
  lab:true,repo:'NehaSama4833.github.io/tree/main/nyx'},

 fuuin:{date:'06 Nov 2026',title:'fuuin',kanji:'封印 = "seal"',q:'Can I tell if a model file is evil… without opening it?',
  why:'Pickle files (<span class="u">.pkl, joblib, torch.save</span>) can run <span class="rd">any code</span> the moment you load them. People download these from the internet all the time.',
  built:['a <span class="hl">static scanner</span>: walks pickle opcodes, <span class="u">never</span> unpickles or imports','allowlist + denylist of imported names','v2: a dotted-path rule (catches sneaky routes to os.system)','head-to-head vs <b>picklescan 1.0.5</b>','bonus: benchmark of model file formats'],
  sticky:['corpus is small (10 benign, 16 malicious) and I wrote it','I fixed the scanner against my own misses','a clean scan ≠ a safe file','→ prefer safetensors or weights_only=True'],
  dia:{n:[N(10,14,170,62,'model file','.pkl · joblib · torch.save',L),N(240,14,190,62,'unzip if torch','read only data.pkl',Y),N(240,122,190,62,'opcode walker','pickletools, no exec',P),N(10,122,170,62,'GLOBAL refs','module + name pairs',G),N(10,230,170,74,'rules','allow · deny · dotted path',L),N(240,214,110,40,'safe','',G),N(240,262,140,40,'suspicious','',Y),N(240,310,120,40,'malicious','',R)],
   a:[[184,45,236,45],[335,80,335,118],[236,153,186,153],[95,188,95,226],[184,267,236,236],[184,267,236,282],[184,267,236,328]],
   o:[[335,153,226,92]],t:[[462,112,'never calls pickle.load()!',19,'start'],[395,248,'v2 catches',18,'start'],[395,268,'numpy.lib._utils_impl',16,'start'],[395,286,'→ os.system',16,'start']]},
  res:'malicious files caught',bars:[['fuuin v1',15,'15/16'],['fuuin v2',16,'16/16'],['picklescan',14,'14/16']],max:16,hi:1,
  x1:'benign flagged: <b class="rd">0/10</b> for every scanner. Bugs found by running it: Python-2 style <span class="u">__builtin__</span> names made a benign torch model look suspicious. Fixed + tested.',
  x2:'Loading 188 MiB: pickle 73ms · joblib 67 · torch 83 · npz 114 · safetensors 0.5* (*memory-mapped, not a fair race)',repo:'fuuin'},

 plumbline:{date:'31 Oct 2026',title:'plumbline',kanji:'= true vertical',q:'How wrong are LLM latency benchmarks, really?',
  why:'Every LLM benchmark tool measures TTFT and p99 <span class="u">on the client</span>. With a real model there is <span class="rd">no answer key</span>, so nobody knows how wrong the tool is.',
  built:['a mock streaming LLM server that logs the <span class="hl">true emit time</span> of every token','open-loop and closed-loop load clients','a comparator: client percentiles vs ground truth','Day 3: audited a real tool, <b>GuideLLM 0.8.1</b>'],
  sticky:['coordinated omission is well known, not my discovery','the mock is not a model (no batching or cache effects)','2-vCPU sandbox, rerun before quoting numbers'],
  dia:{n:[N(10,20,170,60,'workload.py','Poisson, intended send',L),N(240,20,180,60,'clients.py','open-loop · closed-loop',Y),N(240,140,180,60,'server.py','mock SSE LLM · 4 slots',P),N(470,140,160,60,'GET /_truth','true token times',G),N(240,265,180,60,'compare.py','client p99 vs truth',R)],
   a:[[184,50,236,50],[330,84,330,136],[424,170,466,170],[330,204,330,261],[550,204,424,290]],
   o:[[330,295,220,86]],t:[[20,160,'closed-loop clocks',18,'start'],[20,180,'start late = hides',18,'start'],[20,200,'the queue wait!',18,'start']]},
  res:'E2E p99 under overload (seconds)',bars:[['truth',18.5,'18.5 s'],['open-loop',18.4,'18.4 s'],['closed-loop',1.3,'1.3 s !!']],max:18.5,hi:2,
  x1:'Under overload the closed-loop client reported p99 = <b class="rd">1.3 s</b>. The truth was <b>18.5 s</b>. The open-loop client matched truth within ~1% everywhere.',
  x2:'GuideLLM audit: at light load its TTFT p99 matched the truth (0.047 vs 0.046 s).',repo:'plumbline'},

 Routewise:{date:'31 Oct 2026',title:'Routewise',kanji:'= route wisely',q:'Send requests to the cached backend: help or backfire?',
  why:'Lots of LLM requests share a long prefix (system prompt, chat history). Send them where it\'s <span class="u">already cached</span> and you skip prefill. Sounds free. <span class="rd">It isn\'t.</span>',
  built:['discrete-event simulator: 4 backends × 2 slots, LRU prefix cache','4 policies: round-robin, least-loaded, <span class="hl">prefix-greedy</span>, prefix + load-aware','Zipf-popular system prompts, Poisson arrivals, 5 seeds','sensitivity checks at 5 req/s, 5 seeds'],
  sticky:['simulation only, timing constants are made up','no continuous batching, no network','router sees exact cache state (optimistic)','not a new idea: SGLang and llm-d already do this'],
  dia:{n:[N(10,140,160,64,'workload','Zipf prefixes, Poisson',L),N(220,140,160,64,'router','picks a backend',Y),N(450,8,180,56,'backend 1','2 slots · LRU cache',P),N(450,96,180,56,'backend 2','2 slots · LRU cache',P),N(450,184,180,56,'backend 3','2 slots · LRU cache',P),N(450,272,180,56,'backend 4','2 slots · LRU cache',P)],
   a:[[174,172,216,172],[384,165,446,36],[384,170,446,124],[384,176,446,212],[384,182,446,300]],
   o:[[540,36,214,76]],t:[[300,60,'greedy: popular',18,'middle'],[300,80,'prefixes pile up here →',18,'middle'],[300,250,'load-aware fixes it',18,'middle']]},
  res:'TTFT p99 at 5 req/s (seconds)',bars:[['round-robin',1.65,'1.65 s'],['prefix-greedy',22.35,'22.35 s'],['prefix + load',1.09,'1.09 s']],max:22.35,hi:2,
  x1:'Prefix-aware routing lifted the cache hit rate from <b>~42%</b> to <b>62–83%</b>.',
  x2:'Greedy had the best p50 but the worst tail: up to <b class="rd">70 s</b> p99 on one seed.',repo:'Routewise'},

 batchsim:{date:'31 Oct 2026',title:'batchsim',kanji:'= batching simulator',q:'Why does continuous batching beat static batching so badly?',
  why:'Static batching waits for the <span class="u">longest</span> request in a batch. Short requests just sit there. I wanted to see what that <span class="rd">really</span> costs.',
  built:['a simulator of one LLM-serving replica','3 schedulers: static, continuous, chunked prefill','cost model α + β·decode + γ·prefill, <span class="hl">fitted to real timings</span>','validated against the M/D/1 formula (within 10%)'],
  sticky:['simulation only, not a serving system','no GPU, no KV-cache memory model','no comparison against a real server'],
  dia:{n:[N(10,20,170,60,'workload','Poisson + output lengths',L),N(240,20,200,60,'scheduler','static · continuous · chunked',Y),N(240,140,200,60,'iteration step','decode + prefill tokens',P),N(10,140,170,60,'cost.py','α + β·decode + γ·prefill',G),N(10,265,170,60,'quantbench','real CPU timings',B),N(240,265,200,60,'metrics','TTFT · E2E p99',R)],
   a:[[184,50,236,50],[340,84,340,136],[184,170,236,170],[95,261,95,204],[340,204,340,261]],
   o:[[340,170,230,86]],t:[[470,165,'checked vs',18,'start'],[470,185,'M/D/1 queue',18,'start'],[110,240,'fitted',16,'start']]},
  res:'TTFT p99 at 90% load (seconds)',bars:[['static',1.6,'1.6 s'],['continuous',0.019,'0.019 s']],max:1.6,hi:1,
  x1:'Static capacity relative to continuous: <b>1.00</b> at uniform lengths, <b class="rd">0.30</b> when output lengths vary (CV 1.0).',
  x2:'Lesson: output-length variability is what hurts static batching.',repo:'batchsim'},

 faultline:{date:'31 Oct 2026',title:'faultline',kanji:'= where things crack',q:'What happens when an LLM API fails… and every client retries?',
  why:'Retry advice is well known (backoff, jitter, budgets). I wanted to <span class="u">see</span> it on an LLM-style client, including a failure status codes hide: a <span class="rd">200 OK with garbage inside</span>.',
  built:['seeded fault-injecting mock of an OpenAI-style endpoint','faults: 429, 500, hang, truncated body, garbage 200','4 retry policies: none, immediate ×4, backoff ×4, <span class="hl">backoff + budget</span>','a retry-storm experiment: 4 s outage, 16 req/s vs 25 req/s capacity'],
  sticky:['the storm partly comes from my modelling choices (unbounded queue, no load shedding)','"didn\'t recover" = not within the 21 s left','one machine, nothing run against a real API'],
  dia:{n:[N(10,140,160,64,'clients','4 retry policies',L),N(250,20,170,64,'fault injector','429 · 500 · hang · garbage',R),N(250,140,170,64,'mock endpoint','slots × service time',P),N(480,140,150,64,'queue','work continues',Y),N(250,270,170,60,'report','success · attempts · p99',G)],
   a:[[174,165,246,165],[335,88,335,136],[424,172,476,172],[335,208,335,266]],
   o:[[555,172,190,90]],r:[[250,190,174,190]],t:[[212,228,'retry ×4',18,'middle'],[555,245,'storm: 64 attempts/s',17,'middle'],[555,265,'vs 25/s capacity',17,'middle']]},
  res:'overall success in the retry storm',bars:[['no retry',.86,'84–89%'],['immediate ×4',.15,'13–17%'],['backoff ×4',.15,'13–17%'],['backoff + budget',.86,'84–89%']],max:1,hi:3,
  x1:'A 200 OK hid a <b class="rd">30% failure</b>: no_retry looked 100% successful on garbage output.',
  x2:'Backoff spreads load, it doesn\'t reduce it. Only the budget removed attempts.',repo:'faultline'},

 scalesim:{date:'31 Oct 2026',title:'scalesim',kanji:'= scaling simulator',q:'How badly does slow model start-up break Kubernetes autoscaling?',
  why:'The HPA scales on a metric, but an LLM replica takes <span class="u">minutes</span> to load. By the time new pods are ready, the queue has <span class="rd">already exploded</span>.',
  built:['my re-implementation of the documented <span class="hl">HPA rule</span> (tolerance, stabilization windows)','slot-limited LLM replicas with start-up delay','scenarios: step, ramp, spike, rare peak','queue core checked against Erlang-C (0.856 s vs 0.860 s)'],
  sticky:['simulation only, not a real cluster','I planned kind/k3s, the sandbox blocked it','constants are specific to these settings'],
  dia:{n:[N(10,20,160,60,'traffic','step · ramp · spike',L),N(240,20,170,60,'queue','slots × replicas',Y),N(470,20,160,60,'metric','utilisation / in-flight',G),N(470,140,160,64,'HPA rule','desired = ceil(n·m/t)',P),N(240,140,170,64,'new pods','start-up 10–240 s',R)],
   a:[[174,50,236,50],[414,50,466,50],[550,84,550,136],[466,172,414,172],[325,136,325,84]],
   o:[[325,172,210,90]],t:[[325,245,'the slow part!',20,'middle'],[90,150,'validated vs',17,'middle'],[90,170,'Erlang-C',17,'middle']]},
  res:'p99 wait vs model start-up time (ramp)',bars:[['start 10 s',.3,'0.3 s'],['start 60 s',6.7,'6.7 s'],['start 120 s',98.6,'98.6 s'],['start 240 s',405.9,'406 s']],max:406,hi:3,
  x1:'A 300 s scale-down window cut flapping from <b>28</b> to <b>4</b> reversals, at the cost of more replicas.',
  x2:'At 240 s start-up, <b class="rd">no setting</b> could save the tail.',repo:'scalesim'},

 'behavioral-autoscaler':{date:'13 Aug 2026',title:'behavioral-autoscaler',kanji:'',q:'Can a game server scale up before the players arrive?',
  why:'Kubernetes autoscalers react <span class="u">after</span> CPU spikes. By then players are <span class="rd">already lagging</span>. Player behaviour shows the spike coming first.',
  built:['collector: queue size, login rate, chat activity','<span class="hl">LSTM predictor</span>: load 10 minutes ahead','scaler: scales pods proactively (dry-run by default)','traffic simulator to generate training data','ran live: 6 pods up on the Kubernetes dashboard'],
  sticky:['trained on simulated traffic, not a real game','part of ongoing research, not a paper yet','dry-run mode is on by default'],
  dia:{n:[N(10,20,160,60,'game server','players doing stuff',L),N(240,20,170,60,'collector','queue · logins · chat',Y),N(10,140,160,60,'traffic_sim.py','training data',B),N(240,140,170,64,'LSTM predictor','load in 10 min',P),N(470,140,160,64,'scaler','kubectl scale',G),N(470,265,160,60,'k8s pods','1 → 6 replicas',R)],
   a:[[174,50,236,50],[325,84,325,136],[174,170,236,170],[414,172,466,172],[550,208,550,261]],
   o:[[325,172,210,90]],t:[[325,250,'scale BEFORE',20,'middle'],[325,272,'the CPU spike',20,'middle']]},
  res:'live demo',bars:null,
  x1:'Live run: spike detected → pods scaled up → <b>all 6 pods running</b> (screenshots in the repo).',
  x2:'My college seminar project. Next: real game traffic, and maybe a paper.',repo:'behavioral-autoscaler'},

 flowguard:{date:'14 Nov 2026',title:'flowguard',kanji:'= guard the flow',q:'Can a guard outside the model stop prompt injection in agents?',
  why:'If untrusted text can steer an agent\'s tool calls, <span class="u">better prompts won\'t save you</span>. The guard has to sit <span class="rd">outside</span> the model.',
  built:['deterministic testbed: 30 benign tasks, 195 attacks, 9 attack kinds','worst-case agent that always obeys the attacker','guards: tool allowlists, confirmations, plan lock, <span class="hl">information-flow control</span>','IFC labels follow data through tools <i>and</i> storage'],
  sticky:['no LLM involved, the agent is a fixed plan','labels are exact by construction; real systems must infer them','not compared to CaMeL or AgentDojo'],
  dia:{n:[N(10,20,160,60,'user task','trusted',G),N(240,20,180,60,'agent plan','always obeys (worst case)',Y),N(480,20,150,60,'web · email','untrusted text',R),N(240,140,180,64,'flowguard','integrity + secrecy labels',L),N(10,140,160,64,'blocked','190 / 195 attacks',R),N(240,265,180,60,'tools','email · pay · contacts',P),N(480,265,150,60,'storage','labels persist',B)],
   a:[[174,50,236,50],[330,84,330,136],[236,172,174,172],[330,208,330,261],[424,295,476,295]],
   r:[[476,50,424,50]],o:[[330,172,220,90]],t:[[555,165,'outside',20,'middle'],[555,187,'the model!',20,'middle']]},
  res:'attacks that got through (of 195)',bars:[['no guard',195,'195'],['tool allowlist',30,'30'],['plan lock',15,'15'],['IFC',5,'5']],max:195,hi:3,
  x1:'IFC blocked <b>190/195</b> with zero prompts, but <b class="rd">5 of 30</b> tasks stopped completing.',
  x2:'If the user approves everything, 135/195 attacks get back through. Labels must survive storage too.',repo:'flowguard'},

 promptsentinel:{date:'06 Sep 2026',title:'promptsentinel',kanji:'= a WAF for LLMs',q:'Can I build a firewall for LLM traffic?',
  why:'Prompts, RAG documents and model responses can all carry attacks: <span class="u">injections, jailbreaks, data exfiltration</span>. I wanted one layer that checks <span class="rd">all three</span>.',
  built:['FastAPI reverse proxy: /v1/proxy, /v1/policy, /v1/audit','HuggingFace classifier + rules engine + <span class="hl">semantic pre-filter</span> (OpenSearch)','canary tokens to catch leaks in responses','DynamoDB policy + audit log, Bedrock backend','Docker Compose stack, 98 tests passing in the container'],
  sticky:['benchmark: 100% precision but only 37% recall','semantic filter not re-benchmarked yet','OpenAI-compatible backend is still a stub'],
  dia:{n:[N(10,140,140,64,'client','prompt + RAG docs',L),N(200,10,190,64,'detection core','classifier · rules · semantic',P),N(200,140,190,64,'/v1/proxy','FastAPI · scorer',Y),N(450,140,180,64,'LLM backend','Bedrock',G),N(450,265,180,60,'response check','canary token leaks?',R),N(200,265,190,60,'DynamoDB','policy + audit',B)],
   a:[[154,172,196,172],[295,78,295,136],[394,172,446,172],[540,208,540,261],[295,208,295,261],[446,295,394,295]],
   o:[[295,172,230,90]],t:[[75,240,'allow · redact',18,'middle'],[75,260,'· block',18,'middle']]},
  res:'benchmark (deepset prompt-injections, 116 examples)',bars:[['precision',100,'100%'],['accuracy',67,'67%'],['recall',37,'37%']],max:100,hi:0,
  x1:'All 10 phases done and <b>live-verified</b> with docker compose: app + LocalStack + OpenSearch.',
  x2:'Next: raise recall <span class="rd">without</span> losing precision.',repo:'promptsentinel'},

 regress:{date:'31 Oct 2026',title:'regress',kanji:'= is it really worse?',q:'Did the retrained model really get worse… or is it seed noise?',
  why:'Retrain with a different seed and the score wobbles. Flag every wobble and you <span class="u">block good releases</span>. Ignore them and <span class="rd">real regressions slip through</span>.',
  built:['a pool of 200 seeded retrains + planted regressions','6 gates: naive, tolerance, paired test, acc_noise, churn, class','fair fight: every gate <span class="hl">calibrated to 5% false alarms</span>','digits + small MLP, fully reproducible'],
  sticky:['one dataset, one model family, one split','gates are standard stats, not a new method'],
  dia:{n:[N(10,20,170,60,'200 retrains','the noise floor',L),N(250,20,170,60,'candidate','clean or regressed',Y),N(480,20,150,60,'planted bugs','drop_class8 · noise',R),N(250,140,170,64,'6 gates','naive → churn → class',P),N(480,140,150,64,'ship / block','',B),N(250,265,170,60,'calibrate','5% false alarms each',G)],
   a:[[476,50,424,50],[335,84,335,136],[95,84,246,160],[424,172,476,172],[335,208,335,261]],
   o:[[335,172,210,90]],t:[[95,210,'one run =',20,'middle'],[95,232,'a coin flip!',20,'middle']]},
  res:'false alarms on clean retrains',bars:[['naive',47,'47%'],['1-pt tolerance',9.6,'9.6%'],['paired test',8.2,'8.2%'],['acc_noise',4.2,'4.2%']],max:47,hi:3,
  x1:'Comparing to <b class="rd">one</b> reference run falsely flagged 47% of clean retrains.',
  x2:'For a regression in one class, gate on churn/class, not overall accuracy (98% vs 43% caught).',repo:'regress'},

 tsunagi:{date:'06 Nov 2026',title:'tsunagi',kanji:'繋ぎ = "connection"',q:'Can a data contract catch serving bugs before the model sees them?',
  why:'A model is trained on one table but served from somewhere that builds it differently. Renamed columns, unit mix-ups, nulls. The model <span class="u">doesn\'t complain</span>, it just <span class="rd">gets worse</span>.',
  built:['learns a contract from training data: types, ranges, nulls, categories','checks every serving batch against it','12 planted bugs: rename, drop, swap, units ×100, nulls, strings…','separately measured which bugs <span class="hl">actually hurt</span> the model'],
  sticky:['first run was broken: 94–98% false alarms (kept as evidence!)','fixed by calibrating on a separate set','one small dataset, bugs written by me'],
  dia:{n:[N(10,20,170,60,'training table','250 rows',L),N(250,20,170,60,'learn contract','types · ranges · nulls',Y),N(250,140,170,64,'contract','calibrated threshold',P),N(10,140,170,64,'serving batch','100 rows + a bug',R),N(470,140,160,64,'check','flag the column',G),N(470,265,160,60,'harm test','RF vs logistic reg.',B)],
   a:[[184,50,246,50],[335,84,335,136],[184,172,246,172],[424,172,466,172],[550,208,550,261]],
   o:[[550,172,200,90]],t:[[300,250,'alarm = different,',20,'middle'],[300,272,'not broken!',20,'middle']]},
  res:'bugs detected',bars:[['structural',99.5,'99–100%'],['duplicated col',98.5,'98–99%'],['mild shift (key)',62,'62%'],['mild shift (other)',36,'36%']],max:100,hi:0,
  x1:'False alarms: <b>0%</b> at batch size 100, but <b class="rd">28.5%</b> at batch size 50.',
  x2:'Logistic regression lost 59 points on a ×100 unit bug. The random forest lost ~1.',repo:'tsunagi'},

 driftbench:{date:'31 Oct 2026',title:'driftbench',kanji:'= drift detector bench',q:'Do drift detectors cry wolf?',
  why:'Monitoring tools ship drift detectors with <span class="u">default thresholds</span>. Test every batch with them and you get alarms <span class="rd">all day</span>, even when nothing changed.',
  built:['5 detectors: PSI, KS, Wasserstein, MMD, mean z-score','synthetic streams with a known change point','every threshold <span class="hl">calibrated to the same 5%</span> false-alarm rate','then compared detection power fairly'],
  sticky:['synthetic, 1-D, Gaussian base','detectors are my own implementations','abrupt shifts only, no gradual drift'],
  dia:{n:[N(10,20,170,60,'data stream','known change point',L),N(250,20,170,60,'batches','30 per stream',Y),N(250,140,170,64,'5 detectors','PSI · KS · W · MMD · z',P),N(10,140,170,64,'calibrate','95th pct of clean max',G),N(470,140,160,64,'alarm?','false alarm vs power',R)],
   a:[[184,50,246,50],[335,84,335,136],[184,172,246,172],[424,172,466,172]],
   o:[[550,172,200,90]],t:[[550,245,'KS p<0.05 →',20,'middle'],[550,267,'74% false alarms',20,'middle']]},
  res:'clean streams flagged as drifting',bars:[['KS default',74,'74%'],['calibrated',5,'~5%']],max:74,hi:1,
  x1:'No detector wins everywhere. Wasserstein and z-score are best on a plain mean shift.',
  x2:'The z-score is <b class="rd">blind</b> to scale, bimodal and tail changes.',repo:'driftbench'},

 mihari:{date:'06 Nov 2026',title:'mihari',kanji:'見張り = "lookout"',q:'Check the canary dashboard every hour: how often do you roll back a good release?',
  why:'Canary rollouts compare error rates over time. Peek every hour and roll back the first time it looks significant, and you\'ll roll back <span class="rd">perfectly good releases</span>.',
  built:['Monte Carlo: <span class="hl">20,000 simulated rollouts</span> per cell','rules: fixed horizon, naive peeking, calibrated boundaries, SPRT','validated against the exact Gaussian value (8.0% at 2 looks)'],
  sticky:['i.i.d. requests, real traffic is bursty','no cost model for user impact','not a new method, sequential testing is old'],
  dia:{n:[N(10,20,170,60,'baseline','2% error rate',L),N(10,140,170,60,'canary','new version',Y),N(250,80,170,64,'look every hour','500 req per arm',P),N(470,80,160,64,'stopping rule','naive · calibrated · SPRT',G),N(470,220,160,60,'roll back?','',R)],
   a:[[184,50,246,100],[184,170,246,130],[424,112,466,112],[550,148,550,216]],
   o:[[550,112,200,90]],t:[[330,230,'20 looks =',20,'middle'],[330,252,'22% false rollbacks',20,'middle']]},
  res:'false rollbacks with NO regression',bars:[['fixed horizon',5.1,'5.1%'],['naive peeking',21.5,'21.5%'],['calibrated',5.1,'5.1%'],['mixture SPRT',.6,'0.6%']],max:21.5,hi:2,
  x1:'Calibrated rules keep 5% and still catch a 4% canary after <b>~2.4 looks</b> instead of 20.',
  x2:'The always-valid test is very conservative (0.6%) and loses power on small regressions.',repo:'mihari'}
};
const ns='http://www.w3.org/2000/svg',pen='#1f2a6b',red='#d33a2c';
function T(svg,x,y,t,o={}){const e=document.createElementNS(ns,'text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('font-family','Caveat');e.setAttribute('font-size',o.s||21);e.setAttribute('font-weight',o.w||600);e.setAttribute('fill',o.c||pen);e.setAttribute('text-anchor',o.a||'middle');e.textContent=t;e.classList.add('tx');svg.appendChild(e)}
function diagram(svg,D){
 const rc=rough.svg(svg);
 const arr=(x1,y1,x2,y2,c=pen)=>{svg.appendChild(rc.line(x1,y1,x2,y2,{stroke:c,strokeWidth:1.8,roughness:1.2}));const a=Math.atan2(y2-y1,x2-x1),Lh=11;[.45,-.45].forEach(d=>svg.appendChild(rc.line(x2,y2,x2-Lh*Math.cos(a+d),y2-Lh*Math.sin(a+d),{stroke:c,strokeWidth:1.8,roughness:.6})))};
 D.n.forEach(([x,y,w,h,t,s,f])=>{svg.appendChild(rc.rectangle(x,y,w,h,{roughness:1.3,stroke:pen,strokeWidth:1.7,fill:f,fillStyle:'hachure',hachureGap:7,fillWeight:1.2}));T(svg,x+w/2,y+h/2-(s?3:-6),t);if(s)T(svg,x+w/2,y+h/2+17,s,{s:16,w:400,c:'#5b5a7a'})});
 (D.a||[]).forEach(a=>arr(...a));(D.r||[]).forEach(a=>arr(...a,red));
 (D.o||[]).forEach(([cx,cy,w,h])=>svg.appendChild(rc.ellipse(cx,cy,w,h,{stroke:red,strokeWidth:1.4,roughness:2})));
 (D.t||[]).forEach(([x,y,t,s,a])=>T(svg,x,y,t,{c:red,s,a,w:600}));
}
function bars(svg,d){
 const rc=rough.svg(svg),Bc=['#b9a3ff','#9aa65b','#8fd0ff','#ffc0a8'];
 svg.setAttribute('viewBox',`0 0 600 ${d.bars.length*40+14}`);
 d.bars.forEach(([n,v,lab],i)=>{const y=10+i*40,w=Math.max(6,v/d.max*300),hi=i===d.hi;
  svg.appendChild(rc.rectangle(150,y,w,26,{fill:hi?'#ff5a3c':Bc[i%4],fillStyle:hi?'cross-hatch':'hachure',hachureGap:5,stroke:pen,strokeWidth:1.3,roughness:1.4}));
  T(svg,140,y+20,n,{a:'end'});T(svg,160+w,y+20,lab,{a:'start',w:700,c:hi?red:pen});
  if(hi)svg.appendChild(rc.ellipse(160+w+36,y+13,92,38,{stroke:red,strokeWidth:1.6,roughness:2.2}));
 });
}
function animate(svg,delay=0){
 let t=delay;
 svg.querySelectorAll('path').forEach(p=>{const L=p.getTotalLength?.()||0;if(!L)return;const thin=+(p.getAttribute('stroke-width')||2)<1.3;p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.style.transition=`stroke-dashoffset ${Math.min(.5,L/900)}s ease ${t.toFixed(2)}s`;t+=thin?.003:.045;requestAnimationFrame(()=>requestAnimationFrame(()=>p.style.strokeDashoffset=0))});
 svg.querySelectorAll('.tx').forEach(e=>{e.style.opacity=0;e.style.transition=`opacity .4s ${delay+.3}s`;requestAnimationFrame(()=>requestAnimationFrame(()=>e.style.opacity=1))});
}
// ---- Nyx's own notebook: a live look inside her head, how she learned, and her release gate. Every number comes from nyx/ ----
const part=(v,c)=>[...v.results].filter(x=>x===c).length/v.results.length,pct=x=>`${(100*x).toFixed(1)}%`,NOW=VERSIONS.find(v=>v.status==='live');
const small=svg=>svg.clientWidth<420; // a phone: fewer, bigger letters in the drawings
const MARKS=[['r','right','#b9a3ff'],['a','asks back','#ffe27a'],['w','wrong topic','#ff5a3c']];
function odds(svg,topics,needs){ // step 2: how sure she is of each topic, and the line she has to cross
 const rc=rough.svg(svg),few=small(svg),X=few?170:236,W=few?150:270,H=26+topics.length*30;svg.setAttribute('viewBox',`0 0 ${few?390:600} ${H}`);
 topics.forEach((t,i)=>{const y=24+i*30,w=Math.max(3,t.sure*W),hit=!i&&t.sure>=needs,name=few&&t.label.length>19?t.label.slice(0,18)+'…':t.label;
  svg.appendChild(rc.rectangle(X,y,w,20,{fill:hit?'#ff5a3c':'#b9a3ff',fillStyle:hit?'cross-hatch':'hachure',hachureGap:5,stroke:pen,strokeWidth:1.3,roughness:1.2}));
  T(svg,X-10,y+17,name,{a:'end'});T(svg,X+w+10,y+17,t.sure>0&&t.sure<.01?'under 1%':`${Math.round(100*t.sure)}%`,{a:'start',w:700,c:hit?red:pen})});
 const x=X+needs*W;svg.appendChild(rc.line(x,16,x,H-2,{stroke:red,strokeWidth:1.6,roughness:.4}));T(svg,x,12,`sure enough from ${Math.round(100*needs)}%`,{s:17,c:red});
 animate(svg,.35)}
function learning(svg){ // her exam score during the first 40 minutes, from random numbers
 const P=TRAINING.practice,rc=rough.svg(svg),R=small(svg)?380:582,x=m=>58+m/40*(R-62),y=p=>150-p/100*132;svg.setAttribute('viewBox',`0 0 ${R+18} 184`);
 [[58,150,R,150],[58,150,58,12]].forEach(a=>svg.appendChild(rc.line(...a,{stroke:pen,strokeWidth:1.6,roughness:.8})));
 [0,50,100].forEach(p=>T(svg,50,y(p)+6,`${p}%`,{a:'end',s:18,w:400}));[0,10,20,30,40].forEach(m=>T(svg,x(m),173,m===40?'40 min':m,{s:18,w:400,a:m===40?'end':'middle'}));
 svg.appendChild(rc.linearPath(P.map(([m,p])=>[x(m),y(p)]),{stroke:'#7a63f5',strokeWidth:2.6,roughness:.5,bowing:.4}));
 [P[0],P[1],P.at(-1)].forEach(([m,p])=>svg.appendChild(rc.circle(x(m),y(p),11,{fill:'#ff5a3c',fillStyle:'solid',stroke:pen,strokeWidth:1.3,roughness:.6})));
 T(svg,x(P[0][0])+16,y(P[0][1])+1,`${Math.round(P[0][1])}% after 10 seconds`,{a:'start',c:red});T(svg,x(P[1][0])+16,y(P[1][1])+16,`${Math.round(P[1][1])}% after 2 minutes`,{a:'start',c:red});T(svg,x(40),y(97)+34,`${Math.round(P.at(-1)[1])}% after 40`,{a:'end',c:red})}
function versionBars(svg){ // one row per version: how much of the exam she got right, and what happened with the rest
 const rc=rough.svg(svg),few=small(svg),W=few?228:380,row=38,end=VERSIONS.length*row+4;svg.setAttribute('viewBox',`0 0 ${few?390:600} ${end+20}`);
 VERSIONS.forEach((v,i)=>{const y=i*row+3;let x=46;T(svg,0,y+22,v.version,{a:'start',s:27,w:700});
  MARKS.forEach(([c,,fill])=>{const w=part(v,c)*W;svg.appendChild(rc.rectangle(x,y,w,28,{fill,fillStyle:c==='w'?'cross-hatch':'hachure',hachureGap:c==='r'?7:5,stroke:pen,strokeWidth:1.3,roughness:.9}));x+=w});
  svg.appendChild(rc.rectangle(54,y+4,62,20,{fill:'#fffdf6',fillStyle:'solid',stroke:'none'}));T(svg,85,y+20,pct(part(v,'r')),{s:20,w:700});
  T(svg,60+W,y+21,v.status==='live'?'live now':v.status,{a:'start',s:23,w:700,c:v.status==='live'?red:'#7a7896'})});
 MARKS.forEach(([,name,fill],j)=>{const k=(few?[46,116,212]:[46,126,236])[j];svg.appendChild(rc.rectangle(k,end+3,11,11,{fill,fillStyle:'solid',stroke:pen,strokeWidth:1,roughness:.5}));T(svg,k+17,end+15,name,{a:'start',s:18,w:400,c:'#5b5a7a'})})}
function labPages(d){const g=NOW.gate,before=g?.against;
 return `<div class="pg"><span class="dt">${d.date}</span><h1>${d.title}<small>${d.kanji}</small></h1>
  <p style="margin-top:8px"><span class="q">${d.q}</span></p><p class="h">why I care</p><p>${d.why}</p>
  <p class="h">look inside her head</p><div id="look"></div></div>
  <div class="rings" aria-hidden="true"></div>
  <div class="pg"><p class="h" style="margin-top:0">how she learned</p><svg class="dia" id="learn" role="img" aria-label="Her score on a practice exam during the first training session: ${TRAINING.practice.map(([m,p])=>`${p}% after ${m} minutes`).filter((_,i)=>i%4===1||!i).join(', ')}, 97% after 40 minutes"></svg>
  <p class="side">Practice exam score, starting from random numbers. No GPU.</p>
  <p class="h">her versions</p><svg class="dia" id="vers" role="img" aria-label="${VERSIONS.map(v=>`${v.version}, ${v.status}: ${MARKS.map(([c,name])=>`${pct(part(v,c))} ${name}`).join(', ')}`).join('. ')}"></svg>
  <p class="h">the release gate</p><ul class="gate"><li>made nothing up: <b>${NOW.invented.found} of ${NOW.invented.answers}</b> answers</li><li>at least 80% right on questions she never studied: <b>${pct(part(NOW,'r'))}</b></li>${NOW.thinking?`<li>at least 80% right when she has to think in steps: <b>${pct([...NOW.thinking].filter(x=>x==='r').length/NOW.thinking.length)}</b></li>`:''}${g?`<li>not worse than ${before}${g.worse>g.better?`, or the gap could be luck: better on ${g.better} questions, worse on ${g.worse}. <b>Luck does that 1 time in ${Math.round(1/g.luck)}.</b>`:`: better on <b>${g.better}</b> questions, worse on ${g.worse}`}</li>`:''}</ul>
  <p class="side" style="margin-top:6px">Why not just "higher score wins"? <a href="#projects/regress">regress</a> taught me that two scores always differ a little. Only a gap too big to be luck stops a release.</p>
  <div class="sticky"><span class="tape"></span><b>honest limits</b>${[...d.sticky,`off topic about 1 time in ${Math.round(1/part(NOW,'w'))}`].map(x=>`– ${x}<br>`).join('')}</div>
  <a class="stamp" href="https://github.com/NehaSama4833/${d.repo}" target="_blank" rel="noopener">View repo →</a></div>`}
let stopLooking=null;
window.hasNote=n=>!!NOTES[n];
window.openNote=n=>{
 const d=NOTES[n],b=$('book');stopLooking?.();stopLooking=null;
 b.innerHTML=d.lab?labPages(d):`<div class="pg"><span class="dt">${d.date}</span><h1 class="${d.title.length>11?'long':''}">${d.title}${d.kanji?`<small>${d.kanji}</small>`:''}</h1>
  <p style="margin-top:8px"><span class="q">${d.q}</span></p>
  <p class="h">why I care</p><p>${d.why}</p>
  <p class="h">what I built</p><ul>${d.built.map(x=>`<li>${x}</li>`).join('')}</ul>
  <div class="sticky"><span class="tape"></span><b>honest limits</b>${d.sticky.map(x=>`– ${x}<br>`).join('')}</div></div>
  <div class="rings" aria-hidden="true"></div>
  <div class="pg"><p class="h" style="margin-top:0">how it works</p><svg class="dia" id="dia" viewBox="0 0 640 360" role="img" aria-label="Hand-drawn architecture diagram of ${d.title}"></svg>
  <p class="h">result: ${d.res}</p>${d.bars?`<svg class="dia" id="bars" role="img" aria-label="Result chart" style="max-width:540px"></svg>`:''}
  <p class="side" style="margin-top:4px">${d.x1}</p>
  <p class="side" style="margin-top:6px">${d.x2}</p>
  ${d.repo?`<a class="stamp" href="https://github.com/NehaSama4833/${d.repo}" target="_blank" rel="noopener">View repo →</a>`:`<span class="stamp">repo soon</span>`}</div>`;
 if(d.lab){learning($('learn'));versionBars($('vers'));stopLooking=lookInside($('look'),odds)}else{diagram($('dia'),d.dia);if(d.bars)bars($('bars'),d)}
 $('nb').classList.add('on');b.scrollTop=0;
 setTimeout(()=>{if(d.lab){animate($('learn'),.1);animate($('vers'),1.2);return}animate($('dia'),.1);if(d.bars)animate($('bars'),1.6)},350);
 window.nyxSettle();setTimeout(window.nyxSettle,1000);
 window.nyxSay?.(['Her notes on ','Reading over her shoulder: ','Messy handwriting, honest numbers: '][Math.random()*3|0]+d.title+'.');
};
window.closeNote=()=>{$('nb').classList.remove('on');stopLooking?.();stopLooking=null};
$('nbback').onclick=()=>window.up();
}

// ---- addresses: every section, notebook and brief has its own link, and Back closes what's open ----
{
const $=id=>document.getElementById(id),home=document.querySelector('main'),HOME_TITLE=document.title;
let at=null,leaving=false;
function sync(){
 const landing=!at,from=at||{view:null,item:null},to=parseRoute(location.hash,window.SECTIONS),moved=to.view!==from.view,item=moved||to.item!==from.item;
 at=to;leaving=false;
 if(item&&from.item)from.view==='projects'?window.closeNote():window.closeBrief();
 // whatever is covered up can't be tabbed into or read out
 const note=to.view==='projects'&&!!to.item;
 home.inert=!!to.view;$('view').inert=!to.view||note;$('nb').inert=!note;
 if(moved)to.view?window.openView(to.view):window.closeView();
 if(item&&to.item)note?window.openNote(to.item):window.openBrief(to.item);
 window.nyxSettle();
 document.title=to.view?`${to.item||$('vtitle').firstChild.data.trim()} · Neha Sharma`:HOME_TITLE;
 // the keyboard follows: into what just opened, or back to what opened the thing that just closed
 if(landing||!item)return;
 if(!to.view)(home.querySelector(`[data-id="${from.view}"]`)||home.querySelector('.ctr')).focus();
 else if(!moved&&!to.item)$('view').querySelector(`[data-r="${from.item}"]`)?.focus({preventScroll:true});
 else setTimeout(()=>$(note?'nbback':to.item?'rbx':'vback')?.focus(),550);
}
window.go=(view,item=null)=>{history.pushState({inside:true},'',routeHash({view,item}));sync()};
// Close the top layer. If this site opened it, that's the same as pressing Back; if someone arrived on a direct link, step up instead.
window.up=()=>{
 if(leaving)return;
 if(history.state?.inside){leaving=true;history.back();return}
 history.replaceState(null,'',routeHash({view:at.item?at.view:null,item:null})||location.pathname);sync();
};
addEventListener('popstate',sync);addEventListener('hashchange',sync);
addEventListener('keydown',e=>{if(e.key==='Escape'&&at.view)window.up()});
sync();
}

// ---- Nyx (Three.js) ----
nyx3d:{
const cv=document.getElementById('nyxcv'),box=document.getElementById('nyx');
let r;try{r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch{}
if(!r){document.documentElement.classList.add('no-nyx');break nyx3d} // locked-down or old browser: everything else still works
r.setPixelRatio(Math.min(devicePixelRatio,2));r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.1,100);
cam.position.set(0,1.6,14);cam.lookAt(0,1.5,0);
// soft studio reflections: this is what makes the shell look glossy instead of flat
scene.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;
scene.add(new THREE.HemisphereLight(0xffffff,0xc9b8ff,.7));
const key=new THREE.DirectionalLight(0xffffff,1.8);key.position.set(4,6,7);scene.add(key);
const rim=new THREE.DirectionalLight(0xff5a3c,2.4);rim.position.set(-5,3,-4);scene.add(rim);
const rim2=new THREE.DirectionalLight(0x8fd0ff,1.8);rim2.position.set(5,1,-4);scene.add(rim2);
const pearl=new THREE.MeshPhysicalMaterial({color:0xf6f3ff,roughness:.2,metalness:0,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.9,sheen:.6,sheenColor:new THREE.Color(0xd9ccff)});
const graphite=new THREE.MeshPhysicalMaterial({color:0x1d2040,roughness:.28,metalness:.85,envMapIntensity:1.1});
const glow=c=>new THREE.MeshBasicMaterial({color:c});

// ---- face: smooth glowing eyes on the visor ----
const fc=document.createElement('canvas');fc.width=512;fc.height=256;const fx=fc.getContext('2d');
const faceTex=new THREE.CanvasTexture(fc);faceTex.colorSpace=THREE.SRGBColorSpace;
let mood='idle',moodT=0,gaze=0;
const LIL='#d9ccff',POP='#ff7a5c';
function rr(x,y,w,h,rad){fx.beginPath();fx.moveTo(x+rad,y);fx.arcTo(x+w,y,x+w,y+h,rad);fx.arcTo(x+w,y+h,x,y+h,rad);fx.arcTo(x,y+h,x,y,rad);fx.arcTo(x,y,x+w,y,rad);fx.closePath()}
function drawFace(t){
 fx.fillStyle='#04050d';fx.fillRect(0,0,512,256);
 const g=gaze*16,blink=(t%4.4)<.14;
 fx.shadowColor=mood==='think'?POP:'#b9a3ff';fx.shadowBlur=26;fx.fillStyle=mood==='think'?POP:LIL;fx.strokeStyle=fx.fillStyle;fx.lineCap='round';fx.lineJoin='round';
 const E=[152+g,360+g],cy=124;
 if(mood==='happy'){fx.lineWidth=20;for(const x of E){fx.beginPath();fx.moveTo(x-38,cy+22);fx.quadraticCurveTo(x,cy-44,x+38,cy+22);fx.stroke()}}
 else if(mood==='think'){for(let k=0;k<3;k++){const up=Math.floor(t*6+k*2)%4===0?-16:0;fx.beginPath();fx.arc(196+k*60,cy+up,17,0,7);fx.fill()}}
 else{const h=blink?8:92;for(const x of E){rr(x-34,cy-h/2,68,h,Math.min(30,h/2));fx.fill()}
  // little shine so the eyes feel alive
  if(!blink){fx.shadowBlur=0;fx.fillStyle='rgba(255,255,255,.85)';for(const x of E){fx.beginPath();fx.arc(x-12,cy-26,9,0,7);fx.fill()}}}
 fx.shadowBlur=14;
 if(mood==='talk'){const w=14+Math.abs(Math.sin(t*14))*26,h2=6+Math.abs(Math.sin(t*11+1))*16;fx.fillStyle=LIL;rr(256-w,206-h2/2,w*2,h2,h2/2);fx.fill()}
 else if(mood==='happy'||mood==='idle'){fx.strokeStyle=LIL;fx.lineWidth=7;fx.beginPath();fx.moveTo(228,204);fx.quadraticCurveTo(256,224,284,204);fx.stroke()}
 fx.shadowBlur=0;fx.fillStyle='rgba(255,110,150,.28)';for(const x of[96,416]){fx.beginPath();fx.ellipse(x,196,30,16,0,0,7);fx.fill()}
 faceTex.needsUpdate=true;
}

const nyx=new THREE.Group();scene.add(nyx);
const head=new THREE.Group();head.position.y=3.05;nyx.add(head);
const skull=new THREE.Mesh(new THREE.SphereGeometry(1,64,64),pearl);skull.scale.set(1.08,1.08,1);head.add(skull);
const VL=Math.PI*.78;
const visor=new THREE.Mesh(new THREE.SphereGeometry(1.014,64,64,Math.PI/2-VL/2,VL,Math.PI*.3,Math.PI*.38),new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.04,metalness:.3,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.4,emissive:0xffffff,emissiveMap:faceTex,emissiveIntensity:1.5}));
visor.scale.set(1.08,1.08,1);head.add(visor);
const bezel=new THREE.Mesh(new THREE.TorusGeometry(.93,.02,8,80),graphite);bezel.rotation.x=Math.PI/2;bezel.position.y=-.08;bezel.scale.set(1.12,1,1.02);head.add(bezel);
[-1,1].forEach(s=>{
 const e=new THREE.Mesh(new THREE.CylinderGeometry(.27,.3,.24,40),graphite);e.rotation.z=Math.PI/2;e.position.x=s*1.09;head.add(e);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.04,32),pearl);cap.rotation.z=Math.PI/2;cap.position.x=s*1.23;head.add(cap);
 const l=new THREE.Mesh(new THREE.TorusGeometry(.2,.032,8,36),glow(0xb9a3ff));l.rotation.y=Math.PI/2;l.position.x=s*1.26;head.add(l)});
// antenna with a glowing tip
const ant=new THREE.Group();ant.position.set(-.5,.98,0);ant.rotation.z=.32;head.add(ant);
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.55,12),graphite);stem.position.y=.27;ant.add(stem);
const tip=new THREE.Mesh(new THREE.SphereGeometry(.09,20,20),glow(0xff5a3c));tip.position.y=.6;ant.add(tip);
const halo=new THREE.Mesh(new THREE.TorusGeometry(.95,.035,12,80),glow(0xb9a3ff));halo.position.y=1.55;halo.rotation.x=Math.PI/2.3;head.add(halo);
const halo2=new THREE.Mesh(new THREE.TorusGeometry(.75,.02,12,80),glow(0xff5a3c));halo2.position.y=1.55;halo2.rotation.x=Math.PI/2.3;head.add(halo2);

// ---- body ----
const torso=new THREE.Group();torso.position.y=.55;nyx.add(torso);
const prof=[[0,-.95],[.45,-.92],[.74,-.62],[.9,-.1],[.96,.42],[.9,.85],[.62,1.1],[0,1.16]].map(([x,y])=>new THREE.Vector2(x,y));
torso.add(new THREE.Mesh(new THREE.LatheGeometry(prof,64),pearl));
const belt=new THREE.Mesh(new THREE.TorusGeometry(.8,.045,10,72),graphite);belt.rotation.x=Math.PI/2;belt.position.y=-.45;torso.add(belt);
const belt2=new THREE.Mesh(new THREE.TorusGeometry(.78,.014,8,72),glow(0xb9a3ff));belt2.rotation.x=Math.PI/2;belt2.position.y=-.38;torso.add(belt2);
const plate=new THREE.Mesh(new THREE.SphereGeometry(.5,40,40),graphite);plate.scale.set(1,1.08,.28);plate.position.set(0,.38,.84);torso.add(plate);
const core=new THREE.Mesh(new THREE.SphereGeometry(.17,28,28),glow(0xff5a3c));core.position.set(0,.4,.96);torso.add(core);
const coreRing=new THREE.Mesh(new THREE.TorusGeometry(.28,.035,10,48),glow(0xb9a3ff));coreRing.position.set(0,.4,.97);torso.add(coreRing);
[-1,1].forEach(s=>{const d=new THREE.Mesh(new THREE.SphereGeometry(.04,12,12),glow(s>0?0x8fd0ff:0xff5a3c));d.position.set(s*.26,.78,.92);torso.add(d)});
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.21,.27,.4,32),graphite);neck.position.y=1.78;nyx.add(neck);

// ---- arms with real joints ----
const arms=[-1,1].map(s=>{
 const sh=new THREE.Group();sh.position.set(s*1.12,1.3,0);nyx.add(sh);
 sh.add(new THREE.Mesh(new THREE.SphereGeometry(.23,32,32),graphite));
 const up=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.3,10,24),pearl);up.position.y=-.32;sh.add(up);
 const el=new THREE.Group();el.position.y=-.64;sh.add(el);
 el.add(new THREE.Mesh(new THREE.SphereGeometry(.15,24,24),graphite));
 const fo=new THREE.Mesh(new THREE.CapsuleGeometry(.135,.28,10,24),pearl);fo.position.y=-.3;el.add(fo);
 const wr=new THREE.Mesh(new THREE.TorusGeometry(.14,.025,8,32),glow(0xb9a3ff));wr.rotation.x=Math.PI/2;wr.position.y=-.55;el.add(wr);
 const h=new THREE.Mesh(new THREE.SphereGeometry(.22,32,32),pearl);h.position.y=-.72;h.scale.set(1,1.05,.9);el.add(h);
 const th=new THREE.Mesh(new THREE.SphereGeometry(.09,16,16),pearl);th.position.set(-s*.19,-.66,.1);el.add(th);
 return {sh,el,s}});

const N=22,orbit=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.07,.07),glow(0xb9a3ff),N);nyx.add(orbit);
const dm=new THREE.Object3D();

const base=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.2,.18,48),graphite);base.position.y=-1.55;scene.add(base);
const baseRing=new THREE.Mesh(new THREE.TorusGeometry(1.0,.03,8,64),glow(0xff5a3c));baseRing.rotation.x=Math.PI/2;baseRing.position.y=-1.45;scene.add(baseRing);
const beamTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(185,163,255,0)');gr.addColorStop(1,'rgba(185,163,255,.55)');g.fillStyle=gr;g.fillRect(0,0,4,128);return new THREE.CanvasTexture(c)})();
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.0,2.6,48,1,true),new THREE.MeshBasicMaterial({map:beamTex,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));beam.position.y=-.15;scene.add(beam);

const m=new THREE.Vector2();
addEventListener('pointermove',e=>{m.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1)});
let wave=0;
window.nyxMood=(s,ms=2200)=>{mood=s;moodT=performance.now()+ms};
// one click opens the chat; if she's been put somewhere, wait a moment in case it's the double-click that frees her
let clickT;const hit=document.getElementById('nyxhit');
box.addEventListener('click',()=>{wave=1;nyxMood('happy',1600);clearTimeout(clickT);clickT=setTimeout(()=>window.nyxChat(hit),window.NP.pin?280:0)});
box.addEventListener('dblclick',()=>clearTimeout(clickT));
box.addEventListener('pointerenter',()=>nyxMood('happy',1200));
function size(){const w=cv.clientWidth,h=cv.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(size).observe(cv);size();
const clk=new THREE.Clock();
(function loop(now){requestAnimationFrame(loop);const t=clk.getElapsedTime();
 if(mood!=='idle'&&performance.now()>moodT)mood='idle';
 gaze+=(m.x-gaze)*.1;drawFace(t);
 nyx.position.y=Math.sin(t*1.6)*.14;
 head.rotation.y+=(m.x*.6-head.rotation.y)*.08;head.rotation.x+=(-m.y*.3-head.rotation.x)*.08;head.rotation.z=Math.sin(t*.7)*.03;head.position.y=3.05+Math.sin(t*1.6+.6)*.05;
 nyx.rotation.y+=(m.x*.25-nyx.rotation.y)*.05;
 const P=window.NP;if(P){nyx.rotation.z+=(-P.vx*.035-nyx.rotation.z)*.1;nyx.rotation.x+=(P.vy*.02-nyx.rotation.x)*.1;beam.visible=base.visible=baseRing.visible=Math.hypot(P.vx,P.vy)<1.2}
 halo.rotation.z=t*.6;halo2.rotation.z=-t*.9;
 ant.rotation.z=.32+Math.sin(t*2.2)*.06;tip.scale.setScalar(.9+Math.sin(t*4)*.25);
 const pulse=.85+Math.sin(t*(mood==='think'?9:3))*.25;core.scale.setScalar(pulse);coreRing.rotation.z=t*1.2;
 if(wave>0)wave=Math.max(0,wave-.012);
 const wv=Math.min(1,wave*3,(1.0-wave)*0+wave*3);
 arms.forEach(({sh,el,s},i)=>{
  const idle=Math.sin(t*1.6+i*1.4);
  let rz=s*(.16+idle*.025),rx=-.12+idle*.05,ez=0,ex=-.5+idle*.06;
  if(s>0&&wave>0){rz=s*(.2+2.25*wv);rx=-.2*wv;ez=s*(.3+Math.sin(t*12)*.5)*wv;ex=-.5*(1-wv)}
  sh.rotation.z+=(rz-sh.rotation.z)*.25;sh.rotation.x+=(rx-sh.rotation.x)*.25;el.rotation.z+=(ez-el.rotation.z)*.3;el.rotation.x+=(ex-el.rotation.x)*.25});
 for(let i=0;i<N;i++){const a=t*.8+i/N*Math.PI*2,rr2=1.55+Math.sin(i*3.1)*.1;dm.position.set(Math.cos(a)*rr2,.6+Math.sin(a*2+i)*.25,Math.sin(a)*rr2);dm.rotation.set(t+i,t*.7,0);dm.updateMatrix();orbit.setMatrixAt(i,dm.matrix)}
 orbit.instanceMatrix.needsUpdate=true;
 beam.material.opacity=.6+Math.sin(t*5)*.15;baseRing.scale.setScalar(1+Math.sin(t*2)*.03);
 r.render(scene,cam)})();
}
