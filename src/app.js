// pod/neha — the whole site's behaviour, moved over from the original single-file version.
// Next step: split this into typed TypeScript modules (swarm, pod, views, notebooks, nyx).
import rough from 'roughjs';
import TALKS_SRC from '../content/talks.json';
import { parseRoute, routePath } from './route.ts';
import { ITEMS, pageOf } from './pages.ts';
import { pickSpot } from './nyx-spot.ts';
import { spread } from './spread.ts';
import { NOTES } from './notes.ts';
import { overload } from './overload.ts';
import { rollbacks } from './peeking.ts';
import { neat } from './neat.ts';
import { pace } from './pace.ts';
import { ALSO, SKILLS, TIMELINE, ahead, month } from './career.ts';
import { finder } from './finder.ts';
import { PROJ, EXTRA, HOOK, START, RUNS, BRIEFS as B } from './catalog.ts';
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
// "4 numbers here match the repo": counted by scripts/claims.ts every night, so it is only there when it was really checked
const proof=name=>{const n=LIVE?.claims?.checked[name];return n?`<p class="proof">✓ ${n} ${n===1?'number':'numbers'} on this page checked against the repo, ${fmtDay(LIVE.syncedAt)}</p>`:''};
// the notebooks where a visitor can do something: drag the slider, or talk to Nyx
const play=n=>NOTES[n]?.toy||NOTES[n]?.lab?'<span class="try">try it</span>':'';
const PUSH=LIVE?.github.lastPush?`last push ${fmtDay(LIVE.github.lastPush.at).replace(/ \d{4}$/,'')}`:'';
const TALK_GIVEN=TALKS_SRC.filter(t=>t.status==='given').length,TALK_UP=TALKS_SRC.length-TALK_GIVEN;

{
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

const tick=()=>{$('clock').textContent=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kolkata'})};tick();setInterval(tick,20000);


// The jokes floating behind everything are drawn by the stylesheet (data-t), so they are not part of the page's text:
// a screen reader, a search engine or an AI reading this page should meet Neha first, not "ignore previous instructions".
const memes=['it works on my notebook','kubectl get pods --all-namespaces','p99 went brrr','503: model is napping','retrain? retrain.','yaml engineer (senior)','have you tried turning the GPU off and on','loss: nan','export CUDA_VISIBLE_DEVICES=everything','"just one more epoch"','ignore previous instructions (nice try)','drift happens','batch_size = vibes','git push --force (sorry)','token budget: exceeded','the model was fine in staging'];
const mm=$('memes');
const extra=['torch.cuda.OutOfMemoryError','helm upgrade --install chaos','SELECT * FROM features WHERE vibes > 0.9','the GPU is cooking (literally)','who deleted prod? (it was the cron)','model.fit(my_life)','HTTP 429: slow down bestie','pip install sleep','docker compose up --dreams','KV cache hit rate: 97%','alert: p99 > 2s','data contract violated','train/serve skew detected','canary: 5% → 50% → 100%','prompt: "you are now DAN" — denied','mlflow run --experiment 404','rollback complete','spot instance reclaimed','temperature=0 still nondeterministic','retry with backoff','healthz: ok','/readyz: not today'];
const all=[...memes,...extra];
for(let i=0;i<40;i++){const s=document.createElement('span');s.dataset.t=all[i%all.length];s.style.top=13+i*1.65+'%';s.style.animationDuration=(45+Math.random()*70)+'s';s.style.animationDelay=(-Math.random()*110)+'s';s.style.fontSize=(10+Math.random()*7)+'px';s.style.opacity=(.6+Math.random()*.4).toFixed(2);mm.appendChild(s)}

const S=[
 {id:'projects',n:'Projects',img:'build:v5',c:'#ff5a3c',shape:'BUILD'},
 {id:'socials',n:'Socials',img:'ping:latest',c:'#8fd0ff',shape:'PING'},
 {id:'research',n:'Research',img:'papers:wip',c:'#b9a3ff',shape:'PAPERS'},
 {id:'writing',n:'Writing',img:'blog:draft',c:'#a9b44f',shape:'WRITE'},
 {id:'resume',n:'Résumé',img:'cv:2026',c:'#ffe27a',shape:'CV'},
 {id:'contact',n:'Contact',img:'inbox:open',c:'#15173a',shape:'HELLO'},
 {id:'community',n:'Community',img:'cluster:prod',c:'#ff8fc7',shape:'TEAM'}
];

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
 shape=text;
 const pts=sample(text);
 for(let i=pts.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]]}
 P.forEach((p,i)=>{
  if(i<pts.length){const q=pts[i];p.tx=q[0];p.ty=q[1];p.tz=(Math.random()-.5)*24;p.far=false;p.w=shorts[i%shorts.length]}
  else{const a=Math.random()*Math.PI*2,r=320+Math.random()*120;p.tx=Math.cos(a)*r;p.ty=Math.sin(a)*r*.55;p.tz=(Math.random()-.5)*200;p.far=true;p.w=words[i%words.length]}
 });
}
let quiet=[]; // where there is text to read, the flying words fade out
// "studying for an AWS exam" goes away by itself once that month is over
for(const li of document.querySelectorAll('#stats [data-until]'))if(li.dataset.until<new Date().toISOString().slice(0,7))li.remove();
function resize(){const r=cv.getBoundingClientRect();Wd=r.width;Ht=r.height;cv.width=Wd*dpr;cv.height=Ht*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
 quiet=[$('stats'),$('cap')].filter(e=>e.offsetWidth).map(e=>{const q=e.getBoundingClientRect();return [q.left-r.left-14,q.top-r.top-4,q.right-r.left+14,q.bottom-r.top+4]})}
new ResizeObserver(resize).observe(cv);resize();

const mouse={x:-9999,y:-9999};
cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
cv.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-9999});

let ang=0;
const cycle=['NEHA','MLOPS','LLM','SERVE','SECURE'];let ci=0,lastSwap=0,locked=false;
const due=pace(),contrast=matchMedia('(forced-colors: active)').matches;
function draw(t){
 requestAnimationFrame(draw);
 const steps=due(t);if(!steps)return;
 if(window.viewOpen){moveNyx(t,steps);return}
 if(!locked&&!reduce&&t-lastSwap>6500){lastSwap=t;ci=(ci+1)%cycle.length;morph(cycle[ci])}
 ang+=reduce?0:.004*steps;
 const sc=Math.min(Wd/620,Ht/290),cxm=Wd/2,cym=Ht/2,ca=Math.cos(Math.sin(ang)*.28),sa=Math.sin(Math.sin(ang)*.28);
 const cr=cv.getBoundingClientRect(),nxc=NP.x-cr.left,nyc=NP.y+20-cr.top;moveNyx(t,steps);
 cx.clearRect(0,0,Wd,Ht);cx.textAlign='center';cx.textBaseline='middle';let lastSz=-1;
 const loops=Math.min(steps,3);
 for(const p of P){
  let sx,sy,f;
  for(let i=0;i<loops;i++){
  p.vx+=(p.tx-p.x)*.012;p.vy+=(p.ty-p.y)*.012;p.vz+=(p.tz-p.z)*.012;
  const rx=p.x*ca-p.z*sa,rz=p.x*sa+p.z*ca;f=600/(600+rz);
  sx=cxm+rx*sc*f;sy=cym+p.y*sc*f;
  const dx=sx-mouse.x,dy=sy-mouse.y,d2=dx*dx+dy*dy;
  if(d2<9000){const k=(9000-d2)/9000*2.2;p.vx+=dx/Math.sqrt(d2+1)*k*4;p.vy+=dy/Math.sqrt(d2+1)*k*4}
  const ex=sx-nxc,ey=sy-nyc,e2=ex*ex+ey*ey;
  if(e2<14000){const k=(14000-e2)/14000*2.6;p.vx+=ex/Math.sqrt(e2+1)*k*4;p.vy+=ey/Math.sqrt(e2+1)*k*4}
  p.vx*=.86;p.vy*=.86;p.vz*=.86;p.x+=p.vx;p.y+=p.vy;p.z+=p.vz}
  if(p.far&&contrast)continue;
  let see=p.far?.28:Math.max(.55,Math.min(1,f*1.1));for(const q of quiet){const d=Math.max(q[0]-sx,sx-q[2],q[1]-sy,sy-q[3]);if(d<26)see*=Math.max(.07,d/26)}
  const sz=p.far?Math.max(8,Math.round(6*p.s*f)):Math.max(7,Math.min(13,Math.round(4.4*sc*f)));
  if(sz!==lastSz){cx.font='500 '+sz+'px "JetBrains Mono",monospace';lastSz=sz}
  cx.globalAlpha=see;
  cx.fillStyle=p.hot?'#ff3d1f':(p.z>0?(DK?'#c9b8ff':'#4b33c9'):(DK?'#efeaff':'#0e1030'));
  cx.fillText(p.w,sx,sy);
 }
 cx.globalAlpha=1;
}
morph('NEHA');requestAnimationFrame(draw);
document.fonts?.ready.then(()=>{resize();if(!locked)morph(shape)});

const GREET={projects:'Every bubble is a real project. She wrote notes for all of them!',socials:'Here\'s everywhere you can find her online.',research:'Her experiments. Each one started with a question she got curious about.',writing:LIVE?.medium.articles.length?'Her writing corner. The newest post is linked at the bottom.':'Her writing corner. A little empty right now, she\'s working on it.',resume:'The serious stuff. Okay, mostly serious.',contact:'Want to talk to her? I\'ll help you write the message.',community:'The communities she\'s part of. They meet a lot.',security:'Her threat model. She tried to break her own site before anyone else could.'};
window.nyxGreet=id=>{if(!SMALL.matches)nyxSay(GREET[id])}; // on a phone the bubble would cover what they came for

const nyxEl=$('nyx');
if(LIVE){const f=document.querySelector('#pod .foot');if(f)f.textContent=`${$('ctrs').children.length}/${$('ctrs').children.length} containers ready · synced ${fmtDay(LIVE.syncedAt)}`}
// on the home page she comes in from the left, so she never flies across the menu
const fromLeft=innerWidth>820&&!parseRoute(location.pathname,ITEMS).view&&!parseRoute(location.hash,ITEMS).view;
const NP={sc:1,x:fromLeft?-160:innerWidth+160,y:innerHeight*.35,vx:0,vy:0,tx:innerWidth*(fromLeft?.46:.55),ty:innerHeight*.3,last:0,hold:0};window.NP=NP;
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
 const xs=[80,innerWidth-80,innerWidth*.47,...Array.from({length:17},(_,i)=>80+i*(innerWidth-160)/16)],ys=[innerHeight-140,innerHeight*.7,innerHeight*.62,innerHeight*.53,innerHeight*.45,innerHeight*.37,innerHeight*.3];
 const spot=pickSpot(ys.flatMap(y=>xs.map(x=>({x,y}))),hit.offsetWidth+36,hit.offsetHeight+8,buttons,text,.12);
 if(spot){goTo(spot.x,spot.y,1);return}
 // no room on this page: she makes herself small, and stays off the middle of every button, because that's where people click
 NP.tuck=true;const mids=buttons.map(b=>{const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2,w=Math.min(b.right-b.left,90)/2,h=Math.min(b.bottom-b.top,50)/2;return {left:x-w,right:x+w,top:y-h,bottom:y+h}}),[cxx,cyy]=corner();
 const small=pickSpot([{x:cxx,y:cyy},...ys.flatMap(y=>xs.map(x=>({x,y})))],hit.offsetWidth*.6,hit.offsetHeight*.6,mids,text);goTo(small.x,small.y,1);
}
window.nyxSettle=settle;
const chat=nyxChat({go:(view,item)=>window.go(view,item),write:text=>{window.letterStart=text;window.go('contact')},mood:(m,ms)=>window.nyxMood?.(m,ms),moved:()=>{say.classList.remove('on');NP.hold=0;settle()}});
window.nyxChat=chat.open;window.nyxAsk=q=>{chat.open(null);setTimeout(()=>chat.ask(q),350)};window.nyxJob=from=>{chat.open(from);setTimeout(()=>chat.ask('Does she fit my job?'),350)};$('askbtn').addEventListener('click',e=>chat.open(e.currentTarget));
let settleT;const resettle=()=>{clearTimeout(settleT);settleT=setTimeout(settle,200)};
addEventListener('resize',resettle);addEventListener('scroll',resettle,true);
function moveNyx(t,steps=1){
 if(window.viewOpen&&!NP.hold){NP.hold=1}
 if(!window.viewOpen&&NP.hold===1&&!document.querySelector('.ctr:hover'))NP.hold=0;
 if(!NP.hold&&!reduce&&t-NP.last>(innerWidth<820?4000:5500)){const r=$('stage').getBoundingClientRect();const wide=innerWidth>820;goTo(r.left+r.width*(wide?.4+Math.random()*.48:.12+Math.random()*.76),r.top+r.height*(wide?.15+Math.random()*.7:.34+Math.random()*.5))} // not over the numbers and the line on the left
 for(let i=0;i<steps;i++){
  NP.vx=(NP.vx+(NP.tx-NP.x)*.018)*.9;NP.vy=(NP.vy+(NP.ty-NP.y)*.018)*.9;
  const sp=Math.hypot(NP.vx,NP.vy);if(sp>16){NP.vx*=16/sp;NP.vy*=16/sp}
  NP.x+=NP.vx;NP.y+=NP.vy+Math.sin(t/500)*.15;
 }
 say.classList.toggle('away',NP.x<0||NP.x>innerWidth); // no speech bubble without a robot
 const w=nyxEl.offsetWidth,h=nyxEl.offsetHeight;
 NP.sc+=((NP.pin===2||NP.tuck?.6:1)-NP.sc)*(1-.88**steps);nyxEl.style.transform=`translate(${NP.x-w/2}px,${NP.y-h/2}px) scale(${NP.sc.toFixed(3)})`;
 const left=NP.x>innerWidth*.6,hs=NP.sc;
 say.style.translate=`${Math.max(8,Math.min(innerWidth-(say.offsetWidth||230)-8,left?NP.x-w*.35-240:NP.x+w*.3))}px ${NP.y-h*.55}px`; // not left and top: moving those makes the browser lay out the page again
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
// she says hello once she's there, not on the way
let waits=12;setTimeout(function hello(){
 if(window.viewOpen)return;
 if(waits-->0&&(Math.hypot(NP.tx-NP.x,NP.ty-NP.y)>240||!window.nyxMood&&!document.documentElement.classList.contains('no-nyx')))return setTimeout(hello,300);
 nyxSay(`Hi, I'm Nyx! Pick anything from the pod ${innerWidth<=820?'below':'on the right'}, or click me and ask.`)},1800);
setTimeout(()=>{if(!NP.pin&&!NP.tuck&&!chat.box())nyxSay('Psst, if I\'m ever in your way, just drag me somewhere else.')},9000);
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const view=$('view'),vb=$('vbody');
const GH='https://github.com/NehaSama4833/';
const STAGES={
 projects:{t:'Projects',e:'pipeline DAG',st:'stage 03 · pipeline',bg:'radial-gradient(45vmax 45vmax at 85% 10%,#ffb8a3,transparent 70%),radial-gradient(50vmax 50vmax at 5% 95%,#cbbcff,transparent 70%),radial-gradient(35vmax 35vmax at 60% 60%,#fff0a8,transparent 70%),#f7f2ff',fx:['git log --oneline','a3f9c1 fix: p99 regression','merge branch faultline','feat: prefix-aware router','test: retry budget holds','refactor: queue core','docs: honest limitations','chore: seed everything'],big:'DAG'},
 socials:{t:'Socials',e:'data ingestion',st:'stage 01 · ingest',bg:'radial-gradient(45vmax 45vmax at 90% 85%,#9fd6ff,transparent 70%),radial-gradient(45vmax 45vmax at 0% 0%,#ffe78a,transparent 70%),radial-gradient(35vmax 35vmax at 55% 40%,#ffc9e4,transparent 70%),#f5f9ff',fx:['{"source":"github","ok":true}','INSERT INTO neha_public','schema: v1 ✓','rows/s: 0.7','{"type":"post","tag":"mlops"}','dedupe: 0 collisions','watermark: now()','null_rate: 0.00'],big:'INGEST'},
 research:{t:'Research',e:'experiment tracking',st:'stage 02 · experiment',bg:'radial-gradient(45vmax 45vmax at 0% 100%,#c2b0ff,transparent 70%),radial-gradient(45vmax 45vmax at 100% 0%,#d8e78a,transparent 70%),radial-gradient(30vmax 30vmax at 70% 75%,#ffc0a8,transparent 70%),#f8f6ff',fx:['run_id=7f2c status=FINISHED','p = 0.031','n_seeds = 200','loss 0.412 → 0.408','hypothesis: rejected','ci95 [0.02, 0.07]','mlflow.log_metric("p99")','param batch_size=8'],big:'H₀'},
 writing:{t:'Writing',e:'observability',st:'stage 06 · monitor',bg:'radial-gradient(45vmax 45vmax at 100% 100%,#d8e78a,transparent 70%),radial-gradient(45vmax 45vmax at 0% 0%,#ffb8a3,transparent 70%),radial-gradient(30vmax 30vmax at 50% 50%,#bfe4ff,transparent 70%),#fbfaf2',fx:['level=info msg="draft saved"','alert: writer_block firing','trace_id=9d1e span=intro','scrape_interval: 15s','up{job="blog"} 1','latency_ms=420','level=warn msg="too many em dashes"','rate(words[5m])'],big:'LOGS'},
 resume:{t:'Résumé',e:'model card',st:'stage 04 · register',bg:'radial-gradient(45vmax 45vmax at 100% 0%,#ffe27a,transparent 70%),radial-gradient(45vmax 45vmax at 0% 100%,#c2b0ff,transparent 70%),radial-gradient(30vmax 30vmax at 45% 55%,#ffc0a8,transparent 70%),#fdfaf2',fx:['model_type: human','license: open to internships','weights: 0.73 -0.12 0.98','epochs: 2025 → 2026','optimizer: curiosity','lr: warmup → steady','eval: 7 studies','dtype: bf16 (brain float)'],big:'v2026'},
 community:{t:'Community',e:'cluster',st:'stage 07 · scale out',bg:'radial-gradient(45vmax 45vmax at 10% 10%,#ffb8a3,transparent 70%),radial-gradient(45vmax 45vmax at 95% 90%,#c2b0ff,transparent 70%),radial-gradient(30vmax 30vmax at 60% 40%,#dfe89b,transparent 70%),#fbf7ff',fx:['kubectl get nodes','node/sbg-nmiet Ready','members: friendly','talks: 3','role=leader','replicas: growing','taint: none','join token: say hi'],big:'NODES'},
 security:{t:'Security',e:'threat model',st:'stage 08 · harden',bg:'radial-gradient(45vmax 45vmax at 100% 0%,#c9b8ff,transparent 70%),radial-gradient(45vmax 45vmax at 0% 100%,#9fd6ff,transparent 70%),radial-gradient(30vmax 30vmax at 55% 50%,#ffc0a8,transparent 70%),#f6f4ff',fx:['Content-Security-Policy ✓','script-src self ✓','rel="noopener" ✓','escape(input) ✓','cookies: 0','servers: 0','threat: prompt injection','report: mailto','<img onerror> → blocked','base-uri none'],big:'CSP'},
 contact:{t:'Contact',e:'inference endpoint',st:'stage 05 · serve',bg:'radial-gradient(45vmax 45vmax at 0% 0%,#9fd6ff,transparent 70%),radial-gradient(45vmax 45vmax at 100% 100%,#ffb8a3,transparent 70%),radial-gradient(30vmax 30vmax at 60% 30%,#d9ccff,transparent 70%),#f6f7ff',fx:['HTTP/1.1 200 OK','content-type: text/human','x-reply-p99: 24h','retry-after: never','POST /v1/neha','x-powered-by: curiosity','connection: keep-alive','x-nyx: online'],big:'PING'}
};
let timers=[];const later=(f,ms)=>timers.push(setInterval(f,ms));
const clear=()=>{timers.forEach(clearInterval);timers=[]};

function projects(){
 const fresh=(LIVE?.github.portfolio||[]).filter(r=>!window.hasNote?.(r.name)&&r.name.toLowerCase()!=='nehasama4833.github.io'&&r.url.startsWith('https://github.com/NehaSama4833/')).slice(0,4);
 vb.innerHTML='<div id="graph"><svg aria-hidden="true"></svg></div><p class="ghint">Pick any bubble to open my notes on it. Only got two minutes? Start with the ones marked <b>★</b></p>'+(fresh.length?`<aside class="fresh card" aria-label="New projects from GitHub"><p class="lbl">fresh from GitHub · added automatically</p>${fresh.map(r=>`<a href="${escHTML(r.url)}" target="_blank" rel="noopener"><b>${escHTML(r.name)} ↗</b>${r.description?`<span>${escHTML(r.description)}</span>`:''}<small class="mono">${escHTML([r.language,'updated '+fmtDay(r.updated)].filter(Boolean).join(' · '))}</small></a>`).join('')}<p class="mono note">notebook coming when it's ready</p></aside>`:'');
 const g=$('graph'),svg=g.querySelector('svg');
 g.insertAdjacentHTML('beforeend','<button class="nd hub" tabindex="-1" style="left:50%;top:50%">neha</button>');
 function layout(){
  g.querySelectorAll('.nd:not(.hub),.branch').forEach(n=>n.remove());
  const list=SMALL.matches;g.classList.toggle('list',list);
  if(list){ // no room to scatter 13 bubbles on a phone, so each group becomes a branch you can scroll
   svg.innerHTML='';
   g.insertAdjacentHTML('beforeend',PROJ.map(cl=>`<div class="branch" style="--cc:${cl.cc}"><span class="nd cl">${cl.c}</span>${cl.items.map(it=>`<button class="nd${START.includes(it[0])?' first':''}" data-r="${it[0]}">${it[0]}<small>${HOOK[it[0]]||''}</small>${play(it[0])}</button>`).join('')}</div>`).join('')+'<div class="branch"><button class="nd self" data-r="pod-neha">pod/neha<small>this website · you are here</small></button></div>');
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
    add(px,py,`<button class="nd${START.includes(it[0])?' first':''}" data-r="${it[0]}" style="animation-delay:${.5+ci*.15+i*.06}s,${(i+ci)*.7}s">${it[0]}<small>${HOOK[it[0]]||cl.c.toLowerCase()}</small>${play(it[0])}</button>`,n=>`<path d="M${group.x},${group.y} L${n.x},${n.y}" style="animation-delay:${.4+i*.08}s"/>`);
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
 const S=[['GH','GitHub','NehaSama4833','https://github.com/NehaSama4833','#c9b8ff',`${REPO_N} public repos${PUSH?` · ${PUSH}`:''}`],['in','LinkedIn','neha-sharma-b08737316','https://www.linkedin.com/in/neha-sharma-b08737316','#8fd0ff','what I\'m up to'],['X','X','@Nehaa_4833','https://x.com/Nehaa_4833','#ffc9b8','thinking out loud about MLOps'],['S','Sessionize','NehaSharma','https://sessionize.com/NehaSharma/','#ffe27a','speaker profile'],['M','Medium','@neharakeshsharma2207','https://medium.com/@neharakeshsharma2207','#e3e3e3','longer posts'],['@','Email','nehasharma.byte@gmail.com','mailto:nehasharma.byte@gmail.com','#dfe89b','fastest way to reach me']];
 const R=[['github','repo','plumbline — ground-truth LLM latency'],['github','repo','flowguard — IFC vs prompt injection'],['x','post','notes on p99 and tail latency'],['linkedin','role','AWS Student Builder Group leader'],['github','oss','llm-d #3285 dashboard docs'],['github','oss','llm-d router #3895 plugin types'],['linkedin','role','GDGoC cloud lead'],['github','repo','regress — seed noise vs regression'],['x','post','prompt injection is a systems problem'],...TALKS_SRC.map(t=>['talks',t.status==='upcoming'?'booked':'given',`${t.title} · ${t.where.split(' · ')[0]}`]),...(LIVE?.github.portfolio||[]).slice(0,3).map(r=>['github','repo',`${r.name}${r.description?' — '+r.description:''}`]),...(LIVE?.medium.articles||[]).slice(0,2).map(a=>['medium','post',a.title]),['github','repo','batchsim — continuous batching'],['email','open','internships · ML infra · AI security']];
 vb.innerHTML=`<div class="full">${kpis([['6','sources'],[REPO_N,'public repos'],[String(TALKS_SRC.length),`talks · ${TALK_GIVEN} given, ${TALK_UP} booked`],[LIVE?'nightly':'live','freshness','#4d5a12']])}
 <div class="ing"><div class="srcs">${S.map(([ic,n,h,u,c,m],i)=>`<a class="src card" href="${u}" target="_blank" rel="noopener" style="--sc:${c};--d:${i*.4}s"><span class="ic">${ic}</span><span><b>${n}</b><span>${h}</span><span class="m">${m}</span></span><em>● live</em></a>`).join('')}</div>
 <div class="rcol"><div class="ds card"><header><b>dataset: neha_public_v1</b><span class="mono" style="font-size:12px;color:var(--dim)">rows ingested <b id="rc" style="color:var(--ink)">0</b> · schema ok</span></header><div class="tw"><table><thead><tr><th>source</th><th>type</th><th>record</th></tr></thead><tbody id="rows"></tbody></table></div><p class="sample">These rows are a small preview of what's on each one. Click a card to visit the real thing.</p></div>${heat()}</div></div></div>`;
 let k=0,n=0;const tb=$('rows');
 const add=()=>{const r=R[k++%R.length];const tr=document.createElement('tr');tr.className='new';tr.innerHTML=`<td>${escHTML(r[0])}</td><td>${escHTML(r[1])}</td><td>${escHTML(r[2])}</td>`;tb.prepend(tr);while(tb.rows.length>9)tb.deleteRow(-1);$('rc').textContent=(++n).toLocaleString()};
 // only whole rows: one that is cut in half looks broken
 const whole=()=>{const end=tb.closest('.tw').getBoundingClientRect().bottom+1;for(const tr of tb.rows)tr.style.visibility=tr.getBoundingClientRect().bottom>end?'hidden':''};
 for(let i=0;i<7;i++)add();whole();later(()=>{add();whole()},1400);
}

function research(){
 // the small chart on each card: the same numbers as in its brief, the one that matters most in colour
 const mini=d=>{if(!d.bars)return '<div class="mini none"><span>no numbers until I trust them</span></div>';const top=Math.max(...d.bars.map(b=>b[1]))||1,[l,v]=d.bars.find(b=>b[2])||d.bars.at(-1);
  return `<div class="mini"><div class="mb" role="img" aria-label="${escHTML(d.ct)}: ${d.bars.map(([l,v])=>`${escHTML(l)} ${v}${d.u}`).join(', ')}">${d.bars.map(([l,v,hi])=>`<i${hi?' class="hi"':''} style="height:${v/top*100}%" title="${escHTML(l)}: ${v}${d.u}"></i>`).join('')}</div><span>${escHTML(l)}: ${v}${d.u}</span></div>`};
 vb.innerHTML=`<div class="full">${kpis([['9','experiment runs'],['7','finished'],['2','running','#ff5a3c'],['7/7','with tests + honest limits']])}
 <div class="rgrid">${RUNS.map(([n,s,h,m],i)=>`<button type="button" class="run card" data-r="${n}" style="animation-delay:${i*.05}s"><div class="rt"><b class="mono">${n}</b><span class="pill ${s}">${s==='run'?'running':'finished'}</span></div><p>${h}</p><div class="rm">${m}</div>${mini(B[n])}<span class="rl mono"><span>${B[n].ct||''}</span><span>read the brief →</span></span></button>`).join('')}</div></div>
 <div class="rb" id="rb" role="dialog" aria-modal="true" aria-labelledby="rbq" hidden><div class="rbs" id="rbs"></div><article class="rbp card" id="rbp"></article></div>`;
 const rb=$('rb'),rbp=$('rbp'),behind=[vb.firstElementChild,view.querySelector('.vtop')];
 window.closeBrief=()=>{rb.classList.remove('on');behind.forEach(b=>b.inert=false);setTimeout(()=>{if(!rb.classList.contains('on'))rb.hidden=true},300)};
 window.openBrief=n=>{const r=RUNS.find(x=>x[0]===n),d=B[n],run=r[1]==='run',mx=d.bars?Math.max(...d.bars.map(b=>b[1]))||1:1;
  rbp.innerHTML=`<header><div><b class="mono">${n}</b> <span class="mono k">${d.m}</span></div><button class="copylink mono" type="button">copy link</button><button class="x" id="rbx" aria-label="Close brief">×</button></header>
  <span class="pill ${r[1]}">${run?'running · no public repo yet':'finished · '+d.run}</span>
  <h3 id="rbq">${d.q}</h3>
  ${run?`<p class="lbl">why it matters</p><p>${d.why}</p><p class="lbl">where it is now</p><p>${d.now}</p><p class="note">I\'ll share the results once I trust them. No numbers until then!</p>`:
  `<p class="lbl">what I did</p><p>${d.set}</p>
  <figure class="rbc"><figcaption class="lbl">${d.ct}</figcaption>${d.bars.map(([l,v,h])=>`<div class="br${h?' hi':''}"><span>${l}</span><i style="--w:${Math.max(v/mx*100,v?2:0)}%"></i><b>${v}${d.u}</b></div>`).join('')}</figure>
  <p class="lbl">what I found</p><ol>${d.f.map(x=>`<li>${x}</li>`).join('')}</ol>
  <p class="lim"><b>Honest limits.</b> ${d.lim}</p>${proof(n)}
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
 const NODES=[['sbg-nmiet','AWS Student Builder Group','leader','monthly','events','#ffb8a3','I lead the AWS Student Builder Group at my college. We started from zero in April and do something every month.'],['gdgoc','Google Developer Groups on Campus','cloud lead','cloud','track','#c9b8ff','I run the cloud track for Google\'s developer community on campus.'],['amar-media','AMAR Media','social sector lead','social','sector','#ffe27a','A media team linked to the Salesian Sisters of Don Bosco. I lead the social sector work there.'],['acm','ACM chapter','mentor','ACM','mentor','#dfe89b','I mentor juniors in my college\'s ACM chapter.'],['hertechera','HerTechEra · AWS User Group Pune','volunteer','Pune','community','#9fd6ff','I volunteer with HerTechEra at the AWS User Group Pune.']];
 const TALKS=TALKS_SRC.map(t=>[t.status==='upcoming'?'upcoming':'done',[t.where,fmtWhen(t.when)].filter(Boolean).join(' · '),t.title,t.status==='upcoming'?'hot':'']);
 vb.innerHTML=`<div class="full">${kpis([['5','nodes in the cluster'],['1','event a month, at least','#ff5a3c'],[String(TALKS.length),'talks'],['Ready','node status','#4d5a12']])}
 <div class="cgrid"><div class="nodes">${NODES.map(([id,n,r,v,u,c,d],i)=>`<div class="node card" style="--nc:${c};animation-delay:${i*.08}s"><div class="rt"><span class="mono">node/${id}</span><span class="pill ok">Ready</span></div><h3>${n}</h3><p class="role">role: <b>${r}</b></p><p class="nd2">${d}</p><div class="nv"><b>${v}</b><span>${u}</span></div><div class="pulse"></div></div>`).join('')}
 <div class="node card kn"><span class="mono">$ kubectl get nodes</span><pre class="mono">NAME         STATUS  ROLE
sbg-nmiet    Ready   leader
gdgoc        Ready   cloud-lead
amar-media   Ready   social-lead
acm          Ready   mentor
hertechera   Ready   volunteer</pre></div></div>
 <div class="evs"><p class="lbl" style="margin:0">talks · <a href="https://sessionize.com/NehaSharma/" target="_blank" rel="noopener" style="color:var(--ink)">speaker profile ↗</a></p>${TALKS.map(([st,w,t,h],i)=>`<div class="ev card ${h}" style="animation:pop2 .5s ${.2+i*.1}s backwards"><div class="rt" style="display:flex;justify-content:space-between;gap:8px"><span class="lbl" style="margin:0">${escHTML(w)}</span><span class="pill ${st==='upcoming'?'run':'ok'}">${st}</span></div><h3>${escHTML(t)}</h3></div>`).join('')}</div></div></div>`;
}

function resume(){
 const today=new Date(),next=TIMELINE.filter(x=>ahead(x.when,today)),done=TIMELINE.filter(x=>!ahead(x.when,today));
 const step=x=>`<li class="k-${x.kind.replace(' ','-')}"><span class="mono">${x.kind==='next'?'May 2027':month(x.when)}</span><div><b>${x.to?`<a href="${x.to}"${x.to.startsWith('/')?'':' target="_blank" rel="noopener"'}>${x.what}${x.to.startsWith('/')?'':'&nbsp;↗'}</a>`:x.what}</b><i>${x.more}</i></div></li>`;
 vb.innerHTML=`<div class="mc"><div class="mcl">
 <div class="card"><div class="mctop"><div class="who"><img src="/me.jpg" width="88" height="88" alt="Neha, smiling" decoding="async"><div><p class="lbl">model card</p><h3>neha-sharma <span style="color:var(--poppy)">v2026</span></h3><span class="pill ok">status: deployed · open to internships</span></div></div>
 <div class="getcv"><a class="btn" href="/Neha-Sharma-Resume.pdf" download>Download résumé (PDF)</a><button class="btn ghost" id="cvjob" type="button">Check your job ad with Nyx</button><p class="lbl">one page · no phone number, bots read this too</p></div></div>
 <dl><dt>architecture</dt><dd>Computer engineering student at NMIET, Pune</dd>
 <dt>trained on</dt><dd>${REPO_N} public repos, a lot of late nights, and two open-source codebases (KServe and llm-d)</dd>
 <dt>intended use</dt><dd>ML infrastructure, LLM serving reliability and AI security</dd>
 <dt>deployed at</dt><dd>AWS Student Builder Group leader · GDGoC cloud lead · ACM mentor · HerTechEra volunteer, AWS User Group Pune</dd>
 <dt>known limitations</dt><dd>Might benchmark a question that really didn't need benchmarking.</dd></dl></div>
 <div class="card spec">
  <div class="blk"><p class="lbl" title="training data · education">education</p><b>B.E. Computer Engineering</b><span>NMIET, Pune (SPPU) · class of 2028</span><em>CGPA 9</em><span>as of 2nd year</span><b style="margin-top:8px">Diploma</b><span>before the degree</span><em>91%</em></div>
  <div class="blk"><p class="lbl">certifications</p><b>AWS Cloud Practitioner</b><span>exam Jan 2027</span><b style="margin-top:8px">AWS Associate-level</b><span>next, early 2027</span></div>
  <div class="blk"><p class="lbl">open source</p><a href="https://github.com/llm-d/llm-d/pull/3285" target="_blank" rel="noopener"><b>llm-d #3285&nbsp;↗</b></a><span>docs: why your dashboard panels are empty · in review</span><a href="https://github.com/llm-d/llm-d-router/issues/3895" target="_blank" rel="noopener" style="margin-top:8px"><b>llm-d router #3895&nbsp;↗</b></a><span>so plugins can't read a request that's gone · assigned to me</span></div>
  <div class="blk"><p class="lbl">talks</p><b>From Notebook to Production</b><span>AWKUM, Pakistan · 2026</span><b style="margin-top:8px">AI for school students</b><span>Auxilium Convent</span><b style="margin-top:8px">DevConf</b><span>Feb 2027 · upcoming</span></div>
  <div class="blk wide"><p class="lbl">stack</p><div class="tags">${SKILLS.map(([t,p])=>p.length?`<button type="button" aria-expanded="false" data-skill="${t}">${t}</button>`:`<span>${t}</span>`).join('')}</div><p class="where" id="where" aria-live="polite">Click one, I'll show you where I used it.</p></div>
 </div></div>
 <div class="card th"><p class="lbl">training log · every date is real, the loss curve is a joke</p><svg id="loss" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lg"><stop offset="0" stop-color="#b9a3ff"/><stop offset="1" stop-color="#ff5a3c"/></linearGradient></defs><path d="${loss()}" fill="none" stroke="url(#lg)" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>
 <ol class="tl">${next.length?`<li class="mk mono">coming up</li>${next.map(step).join('')}<li class="mk mono">done</li>`:''}${done.map(step).join('')}</ol><p class="also">${ALSO}</p>
 <div class="evals">${[[REPO_N,'public repos'],['7','reproducible studies'],['2','open-source contributions'],[String(TALKS_SRC.length),`talks, ${TALK_UP} coming up`]].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
  <div class="cta"><a class="btn ghost" href="mailto:nehasharma.byte@gmail.com?subject=About%20your%20r%C3%A9sum%C3%A9">Email me</a><a class="btn ghost" href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn ↗</a><a class="btn ghost" href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub ↗</a><a class="btn ghost" href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></div></div></div>`;
 vb.querySelector('.tags').onclick=e=>{const b=e.target.closest('[data-skill]');if(!b)return;const open=b.getAttribute('aria-expanded')==='true';
  for(const o of vb.querySelectorAll('[data-skill]'))o.setAttribute('aria-expanded','false');if(open){$('where').textContent='Click one, I\'ll show you where I used it.';return}
  b.setAttribute('aria-expanded','true');$('where').innerHTML=`<b>${b.dataset.skill}</b>: ${SKILLS.find(([t])=>t===b.dataset.skill)[1].map(([n,to])=>`<a href="${to}"${to.startsWith('/')?'':' target="_blank" rel="noopener"'}>${n}${to.startsWith('/')?'':'&nbsp;↗'}</a>`).join(', ')}`};
}
// a loss curve that goes down, because of course it does
function loss(){let p='';for(let i=0;i<=120;i++){const f=i/120;p+=`${i?'L':'M'}${(f*600).toFixed(0)},${(4+48*Math.pow(f,.5)+Math.sin(i*1.9)*5*(1-f)+Math.sin(i*.7)*2).toFixed(1)}`}return p}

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
 const TM=[['your browser','a tampered library or an injected script','no CDN, pinned versions, strict CSP'],['the contact chat','script injection through what you type','escaping, tested'],['Nyx (her own tiny LLM)','prompt injection, or saying wrong things about me','she can only state what\'s on her fact sheet, and a test blocks the deploy if that breaks. A public Break Nyx challenge is coming'],['the nightly data','hidden HTML in a repo description or feed, or broken data','escaping, a link allow-list, and a data contract that blocks the deploy'],['my reputation','a number on this site that isn\'t true','every result links to its repo, and 97 of the numbers get checked against it every night']];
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
  <button class="mail" id="mailcp">nehasharma.byte@gmail.com<span id="mailst">copy ↗</span></button>
  <div class="socs"><a href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub</a><a href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn</a><a href="https://x.com/Nehaa_4833" target="_blank" rel="noopener">X</a><a href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></div>
  <div class="slo"><div><b>~24h</b><span>reply target</span></div><div><b>IST</b><span>UTC+5:30</span></div><div><b>0</b><span>ghosting incidents</span></div></div>
 </div>
 <div class="chat card"><div class="ch"><span class="dotl"></span><b>nyx</b><span class="mono">· writes your letter to Neha</span></div>
  <div class="log" id="clog" aria-live="polite"></div>
  <div class="chips" id="chips"></div>
  <form class="say" id="cform"><input id="cin" placeholder="Messy is fine, I'll tidy it…" autocomplete="off" maxlength="2000" aria-label="Message to Nyx"><button class="btn" type="submit">Send</button></form>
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
  const write=()=>{const own=letter(st.reason,st.name,st.org,st.msgs).text,tidy=letter(st.reason,st.name,st.org,st.msgs,neat(st.msgs,st.reason)).text;return {own,tidy}};
  let both=write(),mine=false;const {subject}=letter(st.reason,st.name,st.org,st.msgs),card=bub('n req'),phone=matchMedia('(pointer:coarse)').matches;
  card.innerHTML=`<div class="mono lt">202 Accepted · press send to deliver</div><b>To:</b> ${MAIL}<br><b>Subject:</b> <span></span><textarea aria-label="Your letter to Neha. You can edit it."></textarea><div class="ltb"><a class="btn${phone?' ghost':''}" target="_blank" rel="noopener">Open in Gmail ↗</a><a class="btn${phone?'':' ghost'}">Mail app</a><button class="btn ghost" type="button">Copy</button><button class="btn ghost ownw" type="button" hidden>Use my own words</button></div>`;
  card.querySelector('span').textContent=subject;
  const box=card.querySelector('textarea'),[gmail,app]=card.querySelectorAll('a'),[copy,swap]=card.querySelectorAll('button');box.value=both.tidy;
  const sync=()=>{const s=encodeURIComponent(subject),b=encodeURIComponent(box.value.replace(/\n/g,'\r\n'));app.href=`mailto:${MAIL}?subject=${s}&body=${b}`;gmail.href=`https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=${s}&body=${b}`;copy.textContent='Copy';box.style.height='auto';box.style.height=Math.min(300,box.scrollHeight+2)+'px'};
  // tidied up or in their own words, until they change something themselves
  const offer=()=>{swap.hidden=both.own===both.tidy;swap.textContent=mine?'Use the tidy version':'Use my own words'};offer();
  swap.onclick=()=>{mine=!mine;box.value=mine?both.own:both.tidy;offer();sync()};
  st.more=t=>{const was=box.value;if(was===both.own||was===both.tidy){st.msgs.push(t);both=write();box.value=mine?both.own:both.tidy;offer()}else box.value=addTo(was,t,x=>neat([x],''));sync();return box.value!==was};
  box.oninput=()=>{swap.hidden=true;sync()};sync();log.scrollTop=log.scrollHeight;st.box=box;st.sync=sync;
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(`To: ${MAIL}\nSubject: ${subject}\n\n${box.value}`);copy.textContent='Copied ✓'}catch{box.focus();box.select();copy.textContent='Press Ctrl+C'}};
  nyx(`${both.own===both.tidy?'':'I fixed the typing and made it sound nice. Your own words are one click away. '}I can't send emails from this website, so pick one and press send yourself. Want to add something? Just type it.`,()=>setChips(['Start over']))}
 function handle(t){
  if(busy)return;chips.innerHTML='';bub('u',t);
  if(/^(start over|restart|reset)$/i.test(t)){st=fresh();return nyx('Let\'s start fresh. What brings you here?',()=>setChips(REASONS))}
  if(st.box)return nyx(st.more(t)?'Added it to your letter.':'What should I add?',()=>setChips(['Start over']));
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
window.openView=id=>{
 const s=STAGES[id],r=(document.querySelector(`.ctr[data-id="${id}"]`)||$('pod')).getBoundingClientRect(); // Security has a page but no button
 view.style.setProperty('--ox',(r.left+r.width/2)+'px');view.style.setProperty('--oy',(r.top+r.height/2)+'px');
 curId=id;view.style.setProperty('--vbg',vbg(s.bg));
 $('vtitle').innerHTML=`${s.t} <em>/ ${s.e}</em>`;$('vstage').innerHTML=`<b>${s.st}</b> · pod/neha`;
 clear();R[id]();vb.scrollTop=0;
 const fx=$('vfx');fx.innerHTML=`<span class="big" data-t="${escHTML(s.big)}"></span>`+[['#ff5a3c','30vmax','10%','60%','8vw','-6vh'],['#8f7bff','24vmax','70%','10%','-10vw','8vh'],['#a9b44f','18vmax','40%','75%','6vw','-10vh']].map(([c,z,l,t,mx,my],i)=>`<b style="background:radial-gradient(circle,${c}33,transparent 65%);width:${z};height:${z};left:${l};top:${t};--mx:${mx};--my:${my};animation-delay:${-i*4}s"></b>`).join('')+Array.from({length:30},(_,i)=>`<span style="top:${14+i*2.8}%;font-size:${10+(i*7)%8}px;animation-duration:${50+(i*13)%60}s;animation-delay:${-(i*17)%90}s" data-t="${escHTML(s.fx[i%s.fx.length])}"></span>`).join('');
 view.classList.add('on');window.viewOpen=true;
 window.nyxGreet(id);window.nyxSettle();setTimeout(window.nyxSettle,900);
};
window.closeView=()=>{view.classList.remove('on');window.viewOpen=false;setTimeout(()=>{if(!view.classList.contains('on')){clear();vb.innerHTML=''}},800)};
$('vback').onclick=()=>window.up();
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const ns='http://www.w3.org/2000/svg',pen='#1f2a6b',red='#d33a2c';
function T(svg,x,y,t,o={}){const e=document.createElementNS(ns,'text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('font-family','Caveat');e.setAttribute('font-size',o.s||21);e.setAttribute('font-weight',o.w||600);e.setAttribute('fill',o.c||pen);e.setAttribute('text-anchor',o.a||'middle');e.textContent=t;e.classList.add('tx');svg.appendChild(e)}
function diagram(svg,D){
 const top=D.n.some(([x,y,w])=>x+w>470&&y<26)?-34:0; // the "View repo" stamp sits in the top right corner
 svg.setAttribute('viewBox',`0 ${top} 640 ${-top+Math.min(360,14+Math.max(...D.n.map(b=>b[1]+b[3]),...(D.o||[]).map(o=>o[1]+o[3]/2),...(D.t||[]).map(t=>t[1]+4)))}`); // no empty paper under a small drawing
 const rc=rough.svg(svg);
 const arr=(x1,y1,x2,y2,c=pen)=>{svg.appendChild(rc.line(x1,y1,x2,y2,{stroke:c,strokeWidth:1.8,roughness:1.2}));const a=Math.atan2(y2-y1,x2-x1),Lh=11;[.45,-.45].forEach(d=>svg.appendChild(rc.line(x2,y2,x2-Lh*Math.cos(a+d),y2-Lh*Math.sin(a+d),{stroke:c,strokeWidth:1.8,roughness:.6})))};
 D.n.forEach(([x,y,w,h,t,s,f])=>{svg.appendChild(rc.rectangle(x,y,w,h,{roughness:1.3,stroke:pen,strokeWidth:1.7,fill:f,fillStyle:'hachure',hachureGap:7,fillWeight:1.2}));T(svg,x+w/2,y+h/2-(s?3:-6),t);if(s)T(svg,x+w/2,y+h/2+17,s,{s:16,w:400,c:'#5b5a7a'})});
 (D.a||[]).forEach(a=>arr(...a));(D.r||[]).forEach(a=>arr(...a,red));
 (D.o||[]).forEach(([cx,cy,w,h])=>svg.appendChild(rc.ellipse(cx,cy,w,h,{stroke:red,strokeWidth:1.4,roughness:2})));
 (D.t||[]).forEach(([x,y,t,s,a])=>T(svg,x,y,t,{c:red,s,a,w:600}));
}
function bars(svg,d){
 const rc=rough.svg(svg,{options:{seed:d.seed||0}}),Bc=['#b9a3ff','#9aa65b','#8fd0ff','#ffc0a8'];
 svg.setAttribute('viewBox',`0 0 600 ${d.bars.length*40+14}`);
 d.bars.forEach(([n,v,lab],i)=>{const y=10+i*40,w=Math.max(6,v/d.max*300),hi=i===d.hi;
  svg.appendChild(rc.rectangle(150,y,w,26,{fill:hi?'#ff5a3c':Bc[i%4],fillStyle:hi?'cross-hatch':'hachure',hachureGap:5,stroke:pen,strokeWidth:1.3,roughness:1.4}));
  T(svg,140,y+20,n,{a:'end'});T(svg,160+w,y+20,lab,{a:'start',w:700,c:hi?red:pen});
  if(hi)svg.appendChild(rc.ellipse(160+w+36,y+13,92,38,{stroke:red,strokeWidth:1.6,roughness:2.2}));
 });
}
// Two notebooks have a slider that runs the experiment again. The first bars are the real measurement, everything after the first touch is worked out here
let peeks=null;const one=x=>x.toFixed(1),per=x=>`${one(100*x)}%`;
const TOYS={
 plumbline:{after:' requests a second',min:1,max:14,at:12,first:'That was my real run. Drag it: the same rules, running in your browser.',run(r){
  const {truth,open,closed}=overload(r),off=truth/closed,sec=x=>`${one(x)} s`;
  return {hi:off>1.5?2:-1,bars:[['truth',truth,sec(truth)],['open-loop',open,sec(open)],['closed-loop',closed,sec(closed)]],
   say:off<1.2?'Plenty of room, so both agree. This is why nobody notices.':off<2.6?'4 slots can do about 4.6 a second. The queue starts here, and so does the lie.':`The benchmark is off by ${Math.round(off)} times. It waits for an answer before it asks again, so it never sees the queue.`}}},
 mihari:{after:n=>n===1?' look at the dashboard':' looks at the dashboard',min:1,max:20,at:20,first:'That was my real run. Drag it: 12,000 rollouts of a perfectly good release, in your browser.',run(n){
  peeks??=rollbacks();const p=peeks[n-1];
  return {hi:n>1?1:-1,bars:[['fixed horizon',100*p.once,per(p.once)],['naive peeking',100*p.naive,per(p.naive)],['calibrated',100*p.calibrated,per(p.calibrated)],['mixture SPRT',100*p.mixture,per(p.mixture)]],
   say:n===1?'One look, one chance to be unlucky. About 5%, as promised.':`Stop at the first scare and you roll back ${Math.round(100*p.naive)} of 100 good releases. Every look is another chance to be unlucky.`}}},
};
const toyHTML=n=>{const t=TOYS[n];return `<div class="toy"><label for="toyr">try it: <b id="toyn">${t.at}</b><span id="toyu">${typeof t.after==='string'?t.after:t.after(t.at)}</span></label><input id="toyr" type="range" min="${t.min}" max="${t.max}" step="1" value="${t.at}"><p class="side" id="toyt" aria-live="polite">${t.first}</p></div>`};
function toy(n,d){
 const s=$('toyr'),svg=$('bars'),t=TOYS[n];
 s.oninput=()=>{const v=+s.value,{hi,bars:list,say}=t.run(v),unit=typeof t.after==='string'?t.after:t.after(v);
  $('toyn').textContent=v;$('toyu').textContent=unit;$('toyt').textContent=say;svg.textContent='';bars(svg,{...d,seed:7,hi,bars:list});
  svg.setAttribute('aria-label',`${v}${unit}: ${list.map(([l,,x])=>`${l} ${x}`).join(', ')}`);s.setAttribute('aria-valuetext',v+unit)};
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
  <p class="side" style="margin-top:6px">Why not just "higher score wins"? <a href="/projects/regress/">regress</a> taught me that two scores always differ a little. Only a gap too big to be luck stops a release.</p>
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
  <p class="h">result: ${d.res}</p>${d.bars?`<svg class="dia" id="bars" role="img" aria-label="${d.res}: ${d.bars.map(([l,,t])=>`${l} ${t}`).join(', ')}" style="max-width:540px"></svg>${d.toy?toyHTML(n):''}`:''}
  <p class="side" style="margin-top:4px">${d.x1}</p>
  <p class="side" style="margin-top:6px">${d.x2}</p>${proof(n)}
  ${d.repo?`<a class="stamp" href="https://github.com/NehaSama4833/${d.repo}" target="_blank" rel="noopener">View repo →</a>`:`<span class="stamp">repo soon</span>`}</div>`;
 if(d.lab){learning($('learn'));versionBars($('vers'));stopLooking=lookInside($('look'),odds)}else{diagram($('dia'),d.dia);if(d.bars)bars($('bars'),d);if(d.toy)toy(n,d)}
 $('nb').classList.add('on');b.scrollTop=0;pagesEnd(b);
 setTimeout(()=>{if(d.lab){animate($('learn'),.1);animate($('vers'),1.2);return}animate($('dia'),.1);if(d.bars)animate($('bars'),1.6)},350);
 window.nyxSettle();setTimeout(window.nyxSettle,1000);
 window.nyxSay?.(['Her notes on ','Reading over her shoulder: ','Messy handwriting, honest numbers: '][Math.random()*3|0]+d.title+'.');
};
// a page that is longer than the book says so, instead of just stopping in the middle of a line
let ends=null;
function pagesEnd(book){
 ends?.disconnect();ends=new ResizeObserver(all=>new Set(all.map(e=>e.target.closest('.pg'))).forEach(look));
 const look=pg=>pg?.classList.toggle('cut',pg.scrollHeight-pg.clientHeight-pg.scrollTop>16);
 for(const pg of book.querySelectorAll('.pg')){for(const c of [pg,...pg.children])ends.observe(c);const m=document.createElement('span');m.className='more';m.setAttribute('aria-hidden','true');m.textContent='there\'s more ↓';pg.append(m);pg.onscroll=()=>look(pg)}
}
window.closeNote=()=>{ends?.disconnect();$('nb').classList.remove('on');stopLooking?.();stopLooking=null};
$('nbback').onclick=()=>window.up();
}

// ---- addresses: every section, notebook and brief has its own link, and Back closes what's open ----
{
const $=id=>document.getElementById(id),home=document.querySelector('main');
let at=null,leaving=false;
function sync(){
 const old=parseRoute(location.hash,ITEMS);if(old.view)history.replaceState(history.state,'',routePath(old)); // a link from before pages had real addresses
 const landing=!at,from=at||{view:null,item:null},to=parseRoute(location.pathname,ITEMS),moved=to.view!==from.view,item=moved||to.item!==from.item;
 at=to;leaving=false;
 if(landing){const c=document.documentElement.classList;c.add('landing');c.remove('deep');requestAnimationFrame(()=>requestAnimationFrame(()=>c.remove('landing')))} // a shared link shows its page straight away, not the home page first
 if(item&&from.item)from.view==='projects'?window.closeNote():window.closeBrief();
 // whatever is covered up can't be tabbed into or read out
 const note=to.view==='projects'&&!!to.item;
 home.inert=!!to.view;$('view').inert=!to.view||note;$('nb').inert=!note;
 if(moved)to.view?window.openView(to.view):window.closeView();
 if(item&&to.item)note?window.openNote(to.item):window.openBrief(to.item);
 window.nyxSettle();
 document.title=pageOf(to).title;
 // the keyboard follows: into what just opened, or back to what opened the thing that just closed
 if(landing||!item)return;
 if(!to.view)(home.querySelector(`[data-id="${from.view}"]`)||home.querySelector('.ctr')).focus();
 else if(!moved&&!to.item)$('view').querySelector(`[data-r="${from.item}"]`)?.focus({preventScroll:true});
 else setTimeout(()=>$(note?'nbback':to.item?'rbx':'vback')?.focus(),550);
}
window.go=(view,item=null)=>{history.pushState({inside:true},'',routePath({view,item}));sync()};
// Close the top layer. If this site opened it, that's the same as pressing Back; if someone arrived on a direct link, step up instead.
window.up=()=>{
 if(leaving)return;
 if(history.state?.inside){leaving=true;history.back();return}
 history.replaceState(null,'',routePath({view:at.item?at.view:null,item:null}));sync();
};
addEventListener('popstate',sync);addEventListener('hashchange',sync);
// on the résumé page: opens the chat, and Nyx asks for the job ad
document.addEventListener('click',e=>{const b=e.target.closest?.('#cvjob');if(b)window.nyxJob(b)});
// "copy link" in a notebook or a study: the phone's own share sheet if there is one, or else the clipboard
document.addEventListener('click',async e=>{
 const b=e.target.closest?.('.copylink');if(!b)return;
 const url=location.origin+location.pathname;let done='link copied ✓';
 try{if(matchMedia('(pointer:coarse)').matches&&navigator.share){await navigator.share({title:document.title,url});done='copy link'}else await navigator.clipboard.writeText(url)}catch(err){if(err?.name==='AbortError')return;done=url.replace(/^https?:\/\//,'')}
 b.textContent=done;clearTimeout(b.again);b.again=setTimeout(()=>{b.textContent='copy link'},2200);
});
// a link to another page of this site opens it right here, unless someone wants it in a new tab
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download')||a.origin!==location.origin)return;
 const to=parseRoute(a.pathname,ITEMS);if(!to.view&&a.pathname!=='/')return;
 e.preventDefault();window.go(to.view,to.item);
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&at.view)window.up()});
finder({go:(path,item)=>window.go(path,item),job:()=>window.nyxJob(null),ask:q=>window.nyxAsk(q),night:()=>$('theme').click()});
sync();
}

// Paper is white, so the night stays on the screen.
addEventListener('beforeprint',()=>document.documentElement.classList.replace('dark','was-dark'));
addEventListener('afterprint',()=>document.documentElement.classList.replace('was-dark','dark'));

// ---- Nyx's body comes last: first the page has to work, then the robot ----
const wakeNyx=()=>import('./nyx-3d.js').then(m=>m.nyx3d()).catch(()=>document.documentElement.classList.add('no-nyx'));
document.readyState==='complete'?wakeNyx():addEventListener('load',()=>setTimeout(wakeNyx,30));
