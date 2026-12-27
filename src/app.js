// pod/neha — the whole site's behaviour, moved over from the original single-file version.
// Next step: split this into typed TypeScript modules (swarm, pod, views, notebooks, nyx).
import rough from 'roughjs';
import TALKS_SRC from '../content/talks.json';
import { parseRoute, routePath } from './route.ts';
import { ITEMS, pageOf } from './pages.ts';
import { NOTES } from './notes.ts';
import { overload } from './overload.ts';
import { rollbacks } from './peeking.ts';
import { neat } from './neat.ts';
import { pace } from './pace.ts';
import { ALSO, SKILLS, TIMELINE, ahead, month } from './career.ts';
import { finder } from './finder.ts';
import { dots, home as drawHome } from './home.ts';
import { mailbox } from './mail.ts';
import { openSource } from './open-source.ts';
import { PROJ, EXTRA, HOOK, START, RUNS, BRIEFS as B } from './catalog.ts';
import { nyxChat } from './nyx-chat.ts';
import { lookInside } from './nyx-look.ts';
import VERSIONS from '../nyx/versions.json';
import TRAINING from '../nyx/training.json';
import { REASONS, addTo, asksWhy, letter, letterBody, readName, readReason, saysNothing, wantsNoName } from './letter.ts';

// Filled in every night by scripts/ingest.ts (GitHub + Medium), after the data contract passes.
// Missing locally if you haven't run `npm run ingest`; the site then falls back to built-in data.
const LIVE=Object.values(import.meta.glob('./data/live.json',{eager:true,import:'default'}))[0]||null;
const OSS=openSource(LIVE?.openSource); // only what GitHub says is still true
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
const GIVEN=TALKS_SRC.filter(t=>t.status==='given').length;
// the button that leads to the code, the same one everywhere
const REPO=(name,cls='')=>`<a class="btn repo ${cls}" href="https://github.com/NehaSama4833/${name}" target="_blank" rel="noopener"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>View repo ↗</a>`;

{
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- where Nyx is: big at the top of the home page, small on top of her button everywhere else. She never stands on the text ----
const nyxEl=$('nyx'),spot=$('nyxspot');
const NP={sc:.36,x:innerWidth+160,y:innerHeight*.5,vx:0,vy:0,pin:0,there:''};window.NP=NP;
// where she belongs right now: [place, x, y, size]
function place(){
 const w=nyxEl.offsetWidth,h=nyxEl.offsetHeight,phone=innerWidth<=820,little=phone?.42:.29,panel=chat.box(),over=(x,top)=>[x,top+6+h*little*.01,little];
 if(panel)return ['chat',...over(panel.left+54,panel.top)];
 if(!window.viewOpen){const r=spot.getBoundingClientRect();if(r.width&&r.bottom>innerHeight*.3)return ['top',phone?r.right-w*.42:r.left+r.width/2,r.bottom-h/2,1]}
 if(phone&&!window.viewOpen)return ['away',innerWidth+w*.5,innerHeight*.7,little]; // on a phone people read first
 const b=$('askbtn').getBoundingClientRect();
 return b.width?['button',...over(b.left+b.width/2,b.top)]:['corner',...over(innerWidth-70,innerHeight)];
}
window.nyxSettle=()=>{};
const chat=nyxChat({go:(view,item)=>window.go(view,item),write:text=>{window.letterStart=text;window.go('contact')},mood:(m,ms)=>window.nyxMood?.(m,ms),moved:()=>say.classList.remove('on')});
window.nyxChat=chat.open;window.nyxAsk=q=>{chat.open(null);setTimeout(()=>chat.ask(q),350)};window.nyxJob=from=>{chat.open(from);setTimeout(()=>chat.ask('Does she fit my job?'),350)};$('askbtn').addEventListener('click',e=>chat.open(e.currentTarget));
function moveNyx(t,steps){
 const [where,x,y,size]=place();
 if(!NP.pin){
  if(where!==NP.there){NP.there=where;NP.home=false}
  if(NP.home){NP.x=x;NP.y=y;NP.vx=NP.vy=0} // once she has arrived she scrolls along with the page
  else for(let i=0;i<steps;i++){
   if(reduce){NP.x=x;NP.y=y}
   NP.vx=(NP.vx+(x-NP.x)*.03)*.84;NP.vy=(NP.vy+(y-NP.y)*.03)*.84;NP.x+=NP.vx;NP.y+=NP.vy;
   if(Math.hypot(x-NP.x,y-NP.y)<1.5&&Math.hypot(NP.vx,NP.vy)<.6){NP.home=true;break}
  }
  NP.sc+=(size-NP.sc)*(1-.86**steps);
 }
 nyxEl.classList.toggle('peek',!NP.pin&&where!=='top'&&NP.sc<.6);
 const w=nyxEl.offsetWidth,h=nyxEl.offsetHeight,bob=reduce||where!=='top'?0:Math.sin(t/900)*5;
 nyxEl.style.transform=`translate(${NP.x-w/2}px,${NP.y-h/2+bob}px) scale(${NP.sc.toFixed(3)})`;
 const left=NP.x>innerWidth*.5,off=w*NP.sc*.42;
 say.style.translate=`${Math.max(8,Math.min(innerWidth-(say.offsetWidth||230)-8,left?NP.x-off-(say.offsetWidth||230):NP.x+off))}px ${Math.max(70,NP.y-h*NP.sc*.4)}px`; // not left and top: moving those makes the browser lay out the page again
 say.style.borderRadius=left?'16px 16px 4px 16px':'16px 16px 16px 4px';
}
const due=pace();requestAnimationFrame(function loop(t){requestAnimationFrame(loop);const steps=due(t);if(steps)moveNyx(t,steps)});
const say=$('say');let sayT;
function nyxSay(t){say.textContent=t;window.nyxMood?.('talk',2600);say.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>say.classList.remove('on'),4200)}
window.nyxSay=nyxSay;
// drag Nyx anywhere; double-click and she goes back to her place
let drag=null,eatClick=false;
nyxEl.addEventListener('pointerdown',e=>{if(e.button>0)return;drag={sx:e.clientX,sy:e.clientY,ox:NP.x,oy:NP.y,moved:false};try{nyxEl.setPointerCapture(e.pointerId)}catch{}});
nyxEl.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;nyxEl.classList.add('grab');
 NP.x=Math.max(30,Math.min(innerWidth-30,drag.ox+dx));NP.y=Math.max(40,Math.min(innerHeight-40,drag.oy+dy));NP.vx=NP.vy=0;NP.pin=1});
const endDrag=()=>{if(!drag)return;const m=drag.moved;drag=null;nyxEl.classList.remove('grab');if(m){eatClick=true;setTimeout(()=>eatClick=false,50);nyxSay('Okay, I\'ll stay here. Double-click me and I go back.')}};
nyxEl.addEventListener('pointerup',endDrag);nyxEl.addEventListener('pointercancel',endDrag);
nyxEl.addEventListener('click',e=>{if(eatClick){e.stopImmediatePropagation();eatClick=false}},true);
nyxEl.addEventListener('dblclick',()=>{NP.pin=0;NP.home=false});
let DK=document.documentElement.classList.contains('dark');
const thBtn=$('theme');
const setTheme=d=>{DK=d;document.documentElement.classList.toggle('dark',d);thBtn.setAttribute('aria-pressed',d);thBtn.setAttribute('aria-label',d?'Turn night off':'Turn night on');thBtn.title=d?'Day':'Night';try{localStorage.setItem('theme',d?'dark':'light')}catch{};window.onTheme?.(d)};
setTheme(DK);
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
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const view=$('view'),vb=$('vbody');
const GH='https://github.com/NehaSama4833/';
// the headline of each page, and one line that says what it is
const STAGES={
 projects:['Projects','15 things I built, each to answer one question.'],
 research:['Research','Small experiments with real numbers and honest limits.'],
 writing:['Writing','Articles, and lab notes you can read in two minutes.'],
 community:['Community','The people part.'],
 resume:['Résumé','The serious stuff. Okay, mostly serious.'],
 contact:['Contact','Tell me what you\'re building.'],
 socials:['All my links','Everywhere else you can find me.'],
 security:['Security','What protects this site, and what I haven\'t fixed yet.']
};
let timers=[];const later=(f,ms)=>timers.push(setInterval(f,ms));
const clear=()=>{timers.forEach(clearInterval);timers=[]};

function projects(){
 const fresh=(LIVE?.github.portfolio||[]).filter(r=>!window.hasNote?.(r.name)&&r.name.toLowerCase()!=='nehasama4833.github.io'&&r.url.startsWith('https://github.com/NehaSama4833/')).slice(0,4);
 const row=(name,question,finding)=>`<li><a class="nd" data-r="${name}" href="/projects/${name}/"><b>${NOTES[name].title}${START.includes(name)?'<i class="pen">start here</i>':play(name)}</b><span class="q2">${question}</span><span class="r2">${finding}</span></a></li>`;
 vb.innerHTML=`<div class="plist">${PROJ.map(cl=>`<section><h3>${cl.c}</h3><ul>${cl.items.map(([n,,found])=>row(n,NOTES[n].q,found)).join('')}</ul></section>`).join('')}<section><h3>This website</h3><ul>${row('pod-neha',NOTES['pod-neha'].q,'It rebuilds and checks itself every night.')}</ul></section></div>`
 +(fresh.length?`<aside class="fresh" aria-label="New projects from GitHub"><h3>Fresh from GitHub</h3>${fresh.map(r=>`<a href="${escHTML(r.url)}" target="_blank" rel="noopener"><b>${escHTML(r.name)} ↗</b>${r.description?`<span>${escHTML(r.description)}</span>`:''}</a>`).join('')}</aside>`:'');
}

const DATES=['2025-11-01','2026-01-12','2026-01-12','2026-02-01','2026-02-08','2026-02-09','2026-02-19','2026-03-07','2026-03-17','2026-03-27','2026-03-27','2026-03-27','2026-04-20','2026-04-29','2026-05-15','2026-06-03','2026-07-23','2026-07-30','2026-08-01','2026-08-10','2026-08-13','2026-09-06','2026-10-14',...Array(11).fill('2026-10-31'),...Array(10).fill('2026-11-06'),'2026-11-13','2026-11-14','2026-12-18'];
function heat(){ // a dot is a day, and it's dark when I made a new repo that day
 const dates=LIVE?.github.createdDates||DATES,cnt={};dates.forEach(d=>cnt[d]=(cnt[d]||0)+1);
 const weeks=innerWidth<700?26:52,today=new Date(),start=new Date(today);start.setHours(0,0,0,0);start.setDate(start.getDate()-((start.getDay()+6)%7)-(weeks-1)*7);let cells='',n=0;
 for(let w=0;w<weeks;w++)for(let d=0;d<7;d++){const t=new Date(start);t.setDate(t.getDate()+w*7+d);if(t>today)break;const k=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`,c=cnt[k]||0;n+=c;
  cells+=`<circle cx="${w*14+7}" cy="${d*14+7}" r="${c?Math.min(6.6,4+c*.35):2.2}"${c?`><title>${fmtDay(k+'T00:00:00')}: ${c} new repo${c>1?'s':''}</title></circle>`:' class="off"/>'}`}
 return `<section class="heat2"><h3>Every dot is a day</h3><p class="tell">The big ones are days I started something new. ${n} times in the last ${weeks===52?'year':'six months'}.</p><div class="wide"><svg class="dots" viewBox="0 0 ${weeks*14} 98" role="img" aria-label="${n} new repositories in the last ${weeks} weeks">${cells}</svg></div></section>`;
}
function socials(){
 const L=[['GitHub','NehaSama4833','https://github.com/NehaSama4833',`${REPO_N} public repos${PUSH?`, ${PUSH}`:''}`],['LinkedIn','neha-sharma-b08737316','https://www.linkedin.com/in/neha-sharma-b08737316','what I\'m up to'],['X','@Nehaa_4833','https://x.com/Nehaa_4833','whatever broke today'],['Medium','@neharakeshsharma2207','https://medium.com/@neharakeshsharma2207','longer posts'],['Sessionize','NehaSharma','https://sessionize.com/NehaSharma/','my talks'],['Email','nehasharma.byte@gmail.com','mailto:nehasharma.byte@gmail.com','fastest way to reach me']];
 vb.innerHTML=`<ul class="rows links2">${L.map(([n,h,u,m])=>`<li><a class="src" href="${u}"${u.startsWith('mailto')?'':' target="_blank" rel="noopener"'}><b>${n}</b><span>${h}</span><i>${m}</i></a></li>`).join('')}</ul>${heat()}`;
}

function research(){
 const row=([n,s,q,found])=>`<li><a class="nd run" data-r="${n}" href="/research/${n.replace(/-$/,'')}/"><b>${n.replace(/-$/,'')}</b><span class="q2">${q}</span><span class="r2">${s==='run'?'<i class="pen">still running</i>':found}</span></a></li>`;
 vb.innerHTML=`<div class="plist"><section><h3>Running right now</h3><ul>${RUNS.filter(r=>r[1]==='run').map(row).join('')}</ul></section><section><h3>Finished</h3><ul>${RUNS.filter(r=>r[1]!=='run').map(row).join('')}</ul></section></div>
 <div class="rb" id="rb" role="dialog" aria-modal="true" aria-labelledby="rbq" hidden><div class="rbs" id="rbs"></div><article class="rbp card" id="rbp"></article></div>`;
 const rb=$('rb'),rbp=$('rbp'),behind=[vb.firstElementChild,view.querySelector('.vtop')];
 window.closeBrief=()=>{rb.classList.remove('on');behind.forEach(b=>b.inert=false);setTimeout(()=>{if(!rb.classList.contains('on'))rb.hidden=true},300)};
 window.openBrief=n=>{const r=RUNS.find(x=>x[0]===n),d=B[n],run=r[1]==='run',mx=d.bars?Math.max(...d.bars.map(b=>b[1]))||1:1;
  rbp.innerHTML=`<header><div><b class="mono">${n}</b> <span class="mono k">${d.m}</span></div><button class="copylink mono" type="button">copy link</button><button class="x" id="rbx" aria-label="Close brief">×</button></header>
  <span class="pill ${r[1]}">${run?'running · no public repo yet':'finished · '+d.run}</span>
  <h3 id="rbq">${d.q}</h3>${run?'':REPO(r[4])}
  ${run?`<p class="lbl">why it matters</p><p>${d.why}</p><p class="lbl">where it is now</p><p>${d.now}</p><p class="note">I\'ll share the results once I trust them. No numbers until then!</p>`:
  `<p class="lbl">what I did</p><p>${d.set}</p>
  <figure class="rbc"><figcaption class="lbl">${d.ct}</figcaption>${d.bars.map(([l,v,h])=>`<div class="br${h?' hi':''}"><span>${l}</span><i style="--w:${Math.max(v/mx*100,v?2:0)}%"></i><b>${v}${d.u}</b></div>`).join('')}</figure>
  <p class="lbl">what I found</p><ol>${d.f.map(x=>`<li>${x}</li>`).join('')}</ol>
  <p class="lim"><b>Honest limits.</b> ${d.lim}</p>${proof(n)}`}`;
  rb.hidden=false;rbp.scrollTop=0; // scrolling to the top also lays it out, so the slide-in has a starting point
  rb.classList.add('on');behind.forEach(b=>b.inert=true);$('rbx').onclick=()=>window.up();0};
 $('rbs').onclick=()=>window.up();
}

// This site's own deploys: one column per run, as tall as the seconds it took. Nothing here is made up:
// the nightly job reads them from GitHub (scripts/ingest.ts).
const RAN={nightly:'nightly run',push:'after a change',manual:'started by hand'},ENDED={passed:'live in',failed:'failed after',cancelled:'cancelled after'};
const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
function runNote(runs,when){const ok=runs.filter(r=>r.result==='passed'),last=ok.findLast(r=>r.trigger==='nightly');
 return `<b>Usually live in ${middle(ok.map(r=>r.seconds))} s.</b>${last?` Last nightly run: ${when(last.at)}, ${last.seconds} s.`:''}`}
function runChart(runs,day,when){
 const lbl='<p class="lbl">how many seconds each update took</p>';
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
// the notebooks worth reading first: a question each, and an answer with its honest limits
const READS=['plumbline','faultline','flowguard','mihari','fuuin','regress','driftbench','batchsim'];
function writing(){
 const ARTS=(LIVE?.medium.articles||[]).filter(a=>a.url.startsWith('https://medium.com/'));
 const runs=LIVE?.pipeline?.runs||[],steps=LIVE?.log||[],ist=(iso,o)=>new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',hour12:false,...o});
 const day=iso=>ist(iso,{day:'numeric',month:'short'}),when=iso=>ist(iso,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' IST';
 vb.innerHTML=`<div class="wr">
 <section class="arts">${ARTS.slice(0,3).map(a=>`<a class="art" href="${escHTML(a.url)}" target="_blank" rel="noopener"><b>${escHTML(a.title)}</b><span class="mono">${ist(a.date,{day:'numeric',month:'long',year:'numeric'})}, on Medium</span><span class="btn">Read it ↗</span></a>`).join('')||'<p>Medium is having a nap. My articles are at <a href="https://medium.com/@neharakeshsharma2207" target="_blank" rel="noopener">medium.com/@neharakeshsharma2207 ↗</a></p>'}</section>
 <section class="plist"><h3>Lab notes</h3><ul>${READS.map(n=>`<li><a class="nd two" href="/projects/${n}/"><b>${NOTES[n].title}</b><span class="q2">${NOTES[n].q}</span></a></li>`).join('')}</ul></section>
 <section class="behind"><h3>This website looks after itself</h3><p>Every night it picks up my newest repos and articles, checks the numbers on it against my code, and puts itself live again. This is the real thing, not a drawing.</p></section>
 ${runChart(runs,day,when)}
 <div class="pan card logs"><p class="lbl">${steps.length?`what it did last time, step by step · ${when(steps[0].at)}`:'what it did last time'}</p>${steps.map(l=>`<div><span class="mono t">${ist(l.at,{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span><span class="lv ${l.level==='warn'?'w':'i'}">${l.level==='warn'?'WARN':'INFO'}</span>${escHTML(l.text)}</div>`).join('')||'<div>No log yet. The nightly run writes one.</div>'}</div>
 </div>`;
 readRunsWith(runs,when);
}

function community(){
 const ROLES=[['Google Developer Groups on Campus','cloud lead','I run the cloud track for Google\'s developer community on campus.'],['ACM chapter','mentor','I mentor juniors in my college\'s ACM chapter.'],['HerTechEra, AWS User Group Pune','volunteer','I help out at a women-in-tech community in Pune.'],['AMAR Media','social sector lead','A media team linked to the Salesian Sisters of Don Bosco. I lead the social sector work.']];
 vb.innerHTML=`<section class="crowd2"><h3>In February 2026 this was just me</h3><div class="all">${dots('.'.repeat(1600),innerWidth<700?40:80).replace('</svg>','<path class="me2" d="M8 -4C1 -5 -4 1 -4 7s5 12 12 11 11-5 10-12S13 -6 5 -3"/></svg>')}</div>
  <p class="tell">I started an AWS Cloud Club at my college with zero members. I was one of the first 400 students worldwide to lead one. Today it's called AWS Student Builder Group, there are <b>1,600+</b> of us, and we do something every month.</p></section>
 <section><h3>I get up and talk, too</h3><ul class="rows">${TALKS_SRC.map(t=>`<li><div class="ev"><b>${escHTML(t.title)}</b><span>${escHTML(t.about||'')}</span><i>${escHTML([t.where,fmtWhen(t.when)].filter(Boolean).join(' · '))}</i></div></li>`).join('')}</ul>
  <p class="acts"><button class="btn big" type="button" id="invite">Invite me to your event</button><a class="btn big ghost" href="https://sessionize.com/NehaSharma/" target="_blank" rel="noopener">Speaker profile ↗</a></p></section>
 <section><h3>And I help out here</h3><ul class="rows">${ROLES.map(([n,r,d])=>`<li><div><b>${n}</b><span>${d}</span><i>${r}</i></div></li>`).join('')}</ul></section>`;
 vb.className='vbody stack2';$('invite').onclick=()=>window.go('contact');
}

function resume(){
 const today=new Date(),next=TIMELINE.filter(x=>ahead(x.when,today)),done=TIMELINE.filter(x=>!ahead(x.when,today)&&(x.kind!=='open source'||OSS.some(o=>o.to===x.to)));
 const step=x=>`<li class="k-${x.kind.replace(' ','-')}"><span class="mono">${x.kind==='next'?'May 2027':month(x.when)}</span><div><b>${x.to?`<a href="${x.to}"${x.to.startsWith('/')?'':' target="_blank" rel="noopener"'}>${x.what}${x.to.startsWith('/')?'':'&nbsp;↗'}</a>`:x.what}</b><i>${x.more}</i></div></li>`;
 vb.innerHTML=`<div class="mc cv2"><div class="mcl">
 <div class="who"><img src="/me.jpg" width="96" height="96" alt="Neha, smiling" decoding="async"><p>Computer engineering student in Pune, class of 2028. I like ML infrastructure, LLM serving and AI security, and I'm <b>looking for a 3 to 6 month internship from May or June 2027</b>.</p></div>
 <div class="getcv"><a class="btn big" href="/Neha-Sharma-Resume.pdf" download>Download résumé (PDF)</a><button class="btn big ghost" id="cvjob" type="button">Check your job ad with Nyx</button></div>
 <div class="spec">
  <div class="blk"><h3>Education</h3><b>B.E. Computer Engineering</b><span>NMIET, Pune (SPPU), class of 2028. CGPA 9 as of 2nd year.</span><b>Diploma</b><span>Before the degree. 91%.</span></div>
  ${OSS.length?`<div class="blk"><h3>Open source</h3>${OSS.map(o=>`<a href="${o.to}" target="_blank" rel="noopener"><b>${o.name}&nbsp;↗</b></a><span>${o.what}</span>`).join('')}</div>`:''}
  <div class="blk"><h3>People</h3><b>AWS Student Builder Group</b><span>I lead it. From zero to 1,600+ members.</span><b>Also</b><span>GDGoC cloud lead, ACM mentor, HerTechEra volunteer, talks at our meetups and at two other places.</span></div>
  <div class="blk wide"><h3>What I use</h3><div class="tags">${SKILLS.map(([t,p])=>p.length?`<button type="button" aria-expanded="false" data-skill="${t}">${t}</button>`:`<span>${t}</span>`).join('')}</div><p class="where" id="where" aria-live="polite">Click one, I'll show you where I used it.</p></div>
 </div></div>
 <div class="th"><h3>How I got here</h3>
 <ol class="tl">${next.map(step).join('')}${done.map(step).join('')}</ol><p class="also">${ALSO}</p>
  <div class="cta"><a class="btn ghost" href="mailto:nehasharma.byte@gmail.com?subject=About%20your%20r%C3%A9sum%C3%A9">Email me</a><a class="btn ghost" href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn ↗</a><a class="btn ghost" href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub ↗</a><a class="btn ghost" href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></div></div></div>`;
 vb.querySelector('.tags').onclick=e=>{const b=e.target.closest('[data-skill]');if(!b)return;const open=b.getAttribute('aria-expanded')==='true';
  for(const o of vb.querySelectorAll('[data-skill]'))o.setAttribute('aria-expanded','false');if(open){$('where').textContent='Click one, I\'ll show you where I used it.';return}
  b.setAttribute('aria-expanded','true');$('where').innerHTML=`<b>${b.dataset.skill}</b>: ${SKILLS.find(([t])=>t===b.dataset.skill)[1].map(([n,to])=>`<a href="${to}"${to.startsWith('/')?'':' target="_blank" rel="noopener"'}>${n}${to.startsWith('/')?'':'&nbsp;↗'}</a>`).join(', ')}`};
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
 const TM=[['your browser','a tampered library or an injected script','no CDN, pinned versions, strict CSP'],['the contact chat','script injection through what you type','escaping, tested'],['Nyx (her own tiny LLM)','prompt injection, or saying wrong things about me','she can only state what\'s on her fact sheet, and a test blocks the deploy if that breaks'],['the nightly data','hidden HTML in a repo description or feed, or broken data','escaping, a link allow-list, and a data contract that blocks the deploy'],['my reputation','a number on this site that isn\'t true','every result links to its repo, and 97 of the numbers get checked against it every night']];
 vb.innerHTML=`<div class="full secwrap"><div class="secg">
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
  <p class="lede">Internships, research, talks, or just a good conversation about tech. Bonus points for strong opinions about slow computers. I reply within a day.</p>
  <button class="mail" id="mailcp">nehasharma.byte@gmail.com<span id="mailst">copy ↗</span></button>
  <div class="socs"><a href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub</a><a href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn</a><a href="https://x.com/Nehaa_4833" target="_blank" rel="noopener">X</a><a href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call ↗</a></div>
  <p class="note">no idea how to start?<br>Nyx writes it for you →</p>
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
 const CHEER={'Hiring an intern':'Oh nice! She works on ML infrastructure, LLM serving and AI security, so she\'d love to hear about it.','Research collab':'Ooh, she\'ll be excited. She loves a good open question.','Speaking invite':'Yay! She\'s spoken at a school and a university already, and she does it at her own meetups too.','Just saying hi':'Hi back! Honestly, those are the best messages.'};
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
const R={projects,socials,research,writing,resume,contact,community,security};
window.openView=id=>{
 const [title,about]=STAGES[id];curId=id;
 $('vtitle').textContent=title;$('vstage').textContent=about;
 vb.className='vbody';clear();R[id]();vb.scrollTop=0;view.scrollTop=0;
 for(const c of document.querySelectorAll('.ctr'))c.dataset.id===id?c.setAttribute('aria-current','page'):c.removeAttribute('aria-current');
 view.classList.add('on');window.viewOpen=true;
};
window.closeView=()=>{view.classList.remove('on');window.viewOpen=false;document.querySelector('.ctr[aria-current]')?.removeAttribute('aria-current');setTimeout(()=>{if(!view.classList.contains('on')){clear();vb.innerHTML=''}},400)};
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
 return `<div class="pg"><span class="dt">${d.date}</span><h1>${d.title}</h1>
  <p style="margin-top:8px"><span class="q">${d.q}</span></p>${d.repo?REPO(d.repo,'early'):''}<p class="h">why I care</p><p>${d.why}</p>
  <p class="h">look inside her head</p><div id="look"></div></div>
  <div class="rings" aria-hidden="true"></div>
  <div class="pg"><p class="h" style="margin-top:0">how she learned</p><svg class="dia" id="learn" role="img" aria-label="Her score on a practice exam during the first training session: ${TRAINING.practice.map(([m,p])=>`${p}% after ${m} minutes`).filter((_,i)=>i%4===1||!i).join(', ')}, 97% after 40 minutes"></svg>
  <p class="side">Practice exam score, starting from random numbers. No GPU.</p>
  <p class="h">her versions</p><svg class="dia" id="vers" role="img" aria-label="${VERSIONS.map(v=>`${v.version}, ${v.status}: ${MARKS.map(([c,name])=>`${pct(part(v,c))} ${name}`).join(', ')}`).join('. ')}"></svg>
  <p class="h">the release gate</p><ul class="gate"><li>made nothing up: <b>${NOW.invented.found} of ${NOW.invented.answers}</b> answers</li><li>at least 80% right on questions she never studied: <b>${pct(part(NOW,'r'))}</b></li>${NOW.thinking?`<li>at least 80% right when she has to think in steps: <b>${pct([...NOW.thinking].filter(x=>x==='r').length/NOW.thinking.length)}</b></li>`:''}${g?`<li>not worse than ${before}${g.worse>g.better?`, or the gap could be luck: better on ${g.better} questions, worse on ${g.worse}. <b>Luck does that 1 time in ${Math.round(1/g.luck)}.</b>`:`: better on <b>${g.better}</b> questions, worse on ${g.worse}`}</li>`:''}</ul>
  <p class="side" style="margin-top:6px">Why not just "higher score wins"? <a href="/projects/regress/">regress</a> taught me that two scores always differ a little. Only a gap too big to be luck stops a release.</p>
  <div class="sticky"><span class="tape"></span><b>honest limits</b>${[...d.sticky,`off topic about 1 time in ${Math.round(1/part(NOW,'w'))}`].map(x=>`– ${x}<br>`).join('')}</div>
  ${REPO(d.repo,'stamp')}</div>`}
let stopLooking=null;
window.hasNote=n=>!!NOTES[n];
window.openNote=n=>{
 const d=NOTES[n],b=$('book');stopLooking?.();stopLooking=null;
 b.innerHTML=d.lab?labPages(d):`<div class="pg"><span class="dt">${d.date}</span><h1 class="${d.title.length>11?'long':''}">${d.title}${d.kanji?`<small>${d.kanji}</small>`:''}</h1>
  <p style="margin-top:8px"><span class="q">${d.q}</span></p>${d.repo?REPO(d.repo,'early'):''}
  <p class="h">why I care</p><p>${d.why}</p>
  <p class="h">what I built</p><ul>${d.built.map(x=>`<li>${x}</li>`).join('')}</ul>
  <div class="sticky"><span class="tape"></span><b>honest limits</b>${d.sticky.map(x=>`– ${x}<br>`).join('')}</div></div>
  <div class="rings" aria-hidden="true"></div>
  <div class="pg"><p class="h" style="margin-top:0">how it works</p><svg class="dia" id="dia" viewBox="0 0 640 360" role="img" aria-label="Hand-drawn architecture diagram of ${d.title}"></svg>
  <p class="h">result: ${d.res}</p>${d.bars?`<svg class="dia" id="bars" role="img" aria-label="${d.res}: ${d.bars.map(([l,,t])=>`${l} ${t}`).join(', ')}" style="max-width:540px"></svg>${d.toy?toyHTML(n):''}`:''}
  <p class="side" style="margin-top:4px">${d.x1}</p>
  <p class="side" style="margin-top:6px">${d.x2}</p>${proof(n)}
  ${d.repo?REPO(d.repo,'stamp'):''}</div>`;
 if(d.lab){learning($('learn'));versionBars($('vers'));stopLooking=lookInside($('look'),odds)}else{diagram($('dia'),d.dia);if(d.bars)bars($('bars'),d);if(d.toy)toy(n,d)}
 $('nb').classList.add('on');b.scrollTop=0;pagesEnd(b);
 setTimeout(()=>{if(d.lab){animate($('learn'),.1);animate($('vers'),1.2);return}animate($('dia'),.1);if(d.bars)animate($('bars'),1.6)},350);
 window.nyxSettle();setTimeout(window.nyxSettle,1000);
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
{const checked=Object.values(LIVE?.claims?.checked||{}).reduce((x,y)=>x+y,0),at=LIVE&&new Date(LIVE.syncedAt).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).replace(',',' at').replace(' at at',' at');drawHome({synced:at&&at+' IST',checked,exam:VERSIONS.find(v=>v.status==='live').results})}
$('showme').onclick=()=>$('queue').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
// the menu on a phone
{const m=$('menu'),bar=$('bar'),set=on=>{bar.classList.toggle('open',on);m.setAttribute('aria-expanded',on);m.textContent=on?'Close':'Menu'};m.onclick=()=>set(!bar.classList.contains('open'));bar.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});addEventListener('keydown',e=>{if(e.key==='Escape')set(false)})}
mailbox(()=>window.go('contact'));
finder({go:(path,item)=>window.go(path,item),job:()=>window.nyxJob(null),ask:q=>window.nyxAsk(q),night:()=>$('theme').click()});
sync();
}

// Paper is white, so the night stays on the screen.
addEventListener('beforeprint',()=>document.documentElement.classList.replace('dark','was-dark'));
addEventListener('afterprint',()=>document.documentElement.classList.replace('was-dark','dark'));

// ---- Nyx's body comes last: first the page has to work, then the robot ----
const wakeNyx=()=>import('./nyx-3d.js').then(m=>m.nyx3d()).catch(()=>document.documentElement.classList.add('no-nyx'));
document.readyState==='complete'?wakeNyx():addEventListener('load',()=>setTimeout(wakeNyx,30));
