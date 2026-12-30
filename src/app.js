// pod/neha — the whole site's behaviour, moved over from the original single-file version.
// The line on the home page lives in line.ts, Nyx's body in nyx.ts.
import rough from 'roughjs';
import TALKS_SRC from '../content/talks.json';
import { parseRoute, routePath } from './route.ts';
import { ITEMS, pageOf } from './pages.ts';
import { pickSpot } from './nyx-spot.ts';
import { shelfHTML, onShelf, rows } from './shelf.ts';
import { cvPage, stepItem, steps } from './cv.ts';
import { PROJECT_PLAN, projectItem } from './projects.ts';
import { RESEARCH_PLAN, studyItem } from './research.ts';
import { THREATS, communityPage, entries, esc as escHTML, icon, kiteHTML, kitesPage, mailPage, pencilPage, securityPage, together } from './more.ts';
import { NOTES } from './notes.ts';
import { overload } from './overload.ts';
import { rollbacks } from './peeking.ts';
import { neat } from './neat.ts';
import { pace } from './pace.ts';
import { line } from './line.ts';
import { puppet } from './nyx.ts';
import { ABOUT } from './about.ts';
import { SCHOOL, SKILLS } from './career.ts';
import { finder } from './finder.ts';
import { mailbox } from './mail.ts';
import { openSource } from './open-source.ts';
import { RUNS, BRIEFS as B } from './catalog.ts';
import { nyxChat } from './nyx-chat.ts';
import AGES from '../nyx/ages.json';
import CACHE from '../nyx/cache.json';
import { growUp } from './nyx-ages.ts';
import { lookInside } from './nyx-look.ts';
import VERSIONS from '../nyx/versions.json';
import { IDEAS, REASONS, addTo, asksWhy, letter, letterBody, readName, readReason, saysNothing, isQuestion, wantsIdeas, wantsNoName } from './letter.ts';

// Filled in every night by scripts/ingest.ts (GitHub + Medium), after the data contract passes.
// Missing locally if you haven't run `npm run ingest`; the site then falls back to built-in data.
const LIVE=Object.values(import.meta.glob('./data/live.json',{eager:true,import:'default'}))[0]||null;
const OSS=openSource(LIVE?.openSource); // only what GitHub says is still true
const REPO_N=LIVE?String(LIVE.github.publicRepos):'50+';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtWhen=w=>!w?'':w.length===7?`${MON[+w.slice(5)-1]} ${w.slice(0,4)}`:w;
const fmtDay=iso=>{const d=new Date(iso);return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
// Phones, upright or sideways: Nyx stays small and docked.
const SMALL=matchMedia('(max-width:820px),(max-height:560px)');
// "4 numbers here match the repo": counted by scripts/claims.ts every night, so it is only there when it was really checked
const proof=name=>{const n=LIVE?.claims?.checked[name];return n?`<p class="proof">✓ ${n} ${n===1?'number':'numbers'} on this page checked against the repo, ${fmtDay(LIVE.syncedAt)}</p>`:''};
// the button that leads to the code, the same one everywhere
const REPO=(name,cls='')=>`<a class="btn repo ${cls}" href="https://github.com/NehaSama4833/${name}" target="_blank" rel="noopener"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>View repo ↗</a>`;

{
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the line across the home page, with the seven pages lying on it ----
const links=[...document.querySelectorAll('.ctr')];let pointT;
// what Nyx says about a thing when you point at it
const HINT={projects:'Everything she built, and what broke on the way.',research:'She got curious. It got out of hand.',resume:'She ironed a shirt for this one.',contact:'I check the mail. She answers it.',writing:'What she saw while things were breaking.',community:'It started with one person and a match.',socials:'She\'s up there somewhere.'};
// and what she says when someone pulls the line she's standing on
const PULLED={pull:['Hey! I\'m walking here.','Again? Really?','Oh no. Hold on.'],big:['The loss was almost zero. Almost.','Great. Now it\'s learning again.','I had one job. Standing.'],calm:['See? It goes down eventually.','And we\'re back. Until you do it again.','Converged. Please don\'t.']};let quiet=0,pulls=0;
const LINE=line($('line'),links,reduce,id=>{clearTimeout(pointT);if(id&&!SMALL.matches&&!window.viewOpen)pointT=setTimeout(()=>nyxSay(HINT[id]),420)},what=>{clearTimeout(pointT);if(performance.now()<quiet)return;quiet=performance.now()+(what==='calm'?9000:2600);window.nyxMood?.(what==='calm'?'happy':'think',1600);nyxSay(PULLED[what][pulls++%PULLED[what].length])});

// "About me": her own words, in a box over the page
{const box=$('about');$('abouttext').innerHTML=ABOUT.map(p=>`<p>${p}</p>`).join('');box.querySelector('img').src=$('face').getAttribute('src');
$('me').onclick=()=>box.showModal();box.querySelector('.x').onclick=()=>box.close();box.addEventListener('keydown',e=>e.stopPropagation());box.addEventListener('click',e=>{if(e.target===box||e.target.closest('a'))box.close()})}

const due=pace();
function draw(t){requestAnimationFrame(draw);const steps=due(t);if(steps)moveNyx(t,steps)}
requestAnimationFrame(draw);


puppet();const nyxEl=$('nyx');
// on the home page she comes in from the left, so she never flies across the menu
const fromLeft=innerWidth>820&&!parseRoute(location.pathname,ITEMS).view&&!parseRoute(location.hash,ITEMS).view;
const NP={sc:1,x:fromLeft?-90:innerWidth+160,y:innerHeight*(fromLeft?.1:.35),vx:0,vy:0,tx:innerWidth*(fromLeft?.46:.55),ty:innerHeight*.3,last:0,hold:0};window.NP=NP;
function goTo(x,y,hold=0,force){if(NP.pin&&!force)return;NP.tx=Math.max(70,Math.min(innerWidth-70,x));NP.ty=Math.max(110,Math.min(innerHeight-(SMALL.matches?46:110),y));NP.last=performance.now();NP.hold=hold}
// The corner she parks in: beside the round buttons, or just above the pod on a phone's home page.
function corner(){
 if(SMALL.matches&&!window.viewOpen)return [(innerWidth-26)/2,innerHeight-52]; // between the two groups of buttons
 return [innerWidth-(innerWidth<=820?116:168)-nyxEl.offsetWidth*.26,innerHeight-10-nyxEl.offsetHeight*.3];
}
// While something is open she stands off the buttons and over as little text as possible.
const visible=r=>r.width>0&&r.bottom>0&&r.top<innerHeight;
function textBoxes(el){
 const out=[],range=document.createRange(),walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 while(walk.nextNode())if(walk.currentNode.data.trim()){range.selectNodeContents(walk.currentNode);out.push(...range.getClientRects())}
 return out.filter(visible);
}
// what she shouldn't stand on, in whatever is open right now
function around(){
 const layer=$('nb').classList.contains('on')?$('nb'):$('rb')&&!$('rb').hidden?$('rbp'):$('view');
 return {buttons:[...layer.querySelectorAll('button,a,input'),...document.querySelectorAll('#ctl button')].map(b=>b.getBoundingClientRect()).filter(visible),text:[...layer.children].flatMap(textBoxes)};
}
function settle(){
 // while someone is chatting with her she stands next to the panel, or on top of it on a phone
 const panel=chat.box();NP.tuck=(!!window.viewOpen||!!panel)&&SMALL.matches;
 if(panel){NP.tuck?goTo(44,panel.top-34,2,true):goTo(panel.left-nyxEl.offsetWidth*.52,innerHeight-nyxEl.offsetHeight*.62,2,true);return} // 2: stays until the chat closes
 if(NP.pin===2||(NP.tuck&&!NP.pin))[NP.tx,NP.ty]=corner();
 if(NP.pin===2&&window.viewOpen&&!SMALL.matches){ // parked: the corner without words. She stays where she sat if that's still free
  const {buttons,text}=around(),hit=$('nyxhit'),[x,y]=corner(),at=(x,y)=>({x,y}),low=innerHeight-60,mid=innerHeight*.5;
  const seat=pickSpot([...(NP.seat?[NP.seat]:[]),at(x,y),at(44,low),at(44,mid),at(innerWidth-44,mid),at(44,innerHeight*.3)],hit.offsetWidth*.5+12,hit.offsetHeight*.5,buttons,text);
  NP.seat=seat;NP.tx=seat.x;NP.ty=seat.y}
 else NP.seat=null;
 if(!window.viewOpen||NP.tuck||NP.pin)return;
 const {buttons,text}=around(),hit=$('nyxhit');
 const xs=[80,innerWidth-80,innerWidth*.47,...Array.from({length:17},(_,i)=>80+i*(innerWidth-160)/16)],ys=[innerHeight-140,innerHeight*.7,innerHeight*.62,innerHeight*.53,innerHeight*.45,innerHeight*.37,innerHeight*.3];
 const spot=pickSpot(ys.flatMap(y=>xs.map(x=>({x,y}))),hit.offsetWidth+36,hit.offsetHeight+8,buttons,text,.12);
 if(spot){goTo(spot.x,spot.y,1);return}
 // no room on this page: she makes herself small, and stays off the middle of every button, because that's where people click
 NP.tuck=true;const mids=buttons.map(b=>{const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2,w=Math.min(b.right-b.left,90)/2,h=Math.min(b.bottom-b.top,50)/2;return {left:x-w,right:x+w,top:y-h,bottom:y+h}}),[cxx,cyy]=corner();
 const small=pickSpot([{x:cxx,y:cyy},...ys.flatMap(y=>xs.map(x=>({x,y})))],hit.offsetWidth*.6,hit.offsetHeight*.6,mids,text);goTo(small.x,small.y,1);
}
window.nyxSettle=settle;
const chat=nyxChat({go:(view,item)=>window.go(view,item),write:text=>{window.letterStart=text;window.go('contact')},mood:(m,ms)=>window.nyxMood?.(m,ms),moved:()=>{say.classList.remove('on');NP.hold=0;settle()}});
window.nyxChat=chat.open;window.nyxThink=chat.think;window.nyxAsk=q=>{chat.open(null);setTimeout(()=>chat.ask(q),350)};window.nyxJob=from=>{chat.open(from);setTimeout(()=>chat.ask('Does she fit my job?'),350)};$('askbtn').addEventListener('click',e=>chat.open(e.currentTarget));
let settleT;const resettle=()=>{clearTimeout(settleT);settleT=setTimeout(settle,200)};
addEventListener('resize',resettle);addEventListener('scroll',resettle,true);
let nyxW=0,nyxH=0,told='';const measure=()=>{nyxW=nyxEl.offsetWidth;nyxH=nyxEl.offsetHeight;told=''};measure();addEventListener('resize',measure);
function moveNyx(t,steps=1){
 if(window.viewOpen&&!NP.hold)NP.hold=1;
 if(!window.viewOpen&&NP.hold===1)NP.hold=0;
 const strolls=!window.viewOpen&&!NP.hold&&!NP.pin,road=strolls?LINE:NP.hold===1&&!NP.pin&&!window.itemOpen&&window.nyxRoad?.near&&window.nyxRoad,size=road?Math.max(.3,132*road.size/nyxH):NP.pin===2||NP.tuck||SMALL.matches&&!window.viewOpen?innerWidth<350?.38:.5:!window.viewOpen?.66:1;
 if(road){let p;for(let i=0;i<steps;i++)p=road.step();NP.tx=p[0];NP.ty=p[1]-nyxH*size*.487;if(road.playing&&NP.y>NP.ty){NP.y+=(NP.ty-NP.y)*.45;NP.vy=Math.min(NP.vy,0)}} // she walks along the line, wherever there is one
 for(let i=0;i<steps;i++){
  NP.vx=(NP.vx+(NP.tx-NP.x)*.018)*.9;NP.vy=(NP.vy+(NP.ty-NP.y)*.018)*.9;
  const sp=Math.hypot(NP.vx,NP.vy);if(sp>16){NP.vx*=16/sp;NP.vy*=16/sp}
  NP.x+=NP.vx;NP.y+=NP.vy;
 }
 NP.sc+=(size-NP.sc)*(1-.9**steps);
 const now=`translate(${(NP.x-nyxW/2).toFixed(1)}px,${(NP.y-nyxH/2).toFixed(1)}px) scale(${NP.sc.toFixed(3)}) rotate(${(NP.vx*.9).toFixed(1)}deg)`;
 if(now===told)return;told=now; // standing still costs nothing
 nyxEl.style.transform=now;nyxEl.classList.toggle('strolls',strolls);say.classList.toggle('away',NP.x<0||NP.x>innerWidth); // no speech bubble without a robot
 const left=NP.x>innerWidth*.6,wide=nyxW*NP.sc;
 say.style.translate=`${Math.max(8,Math.min(innerWidth-(say.offsetWidth||230)-8,left?NP.x-wide*.35-240:NP.x+wide*(road?.95:.3)))}px ${NP.y-nyxH*NP.sc*(road?.42:.55)}px`; // not left and top: moving those makes the browser lay out the page again
 say.style.borderRadius=left?'16px 16px 4px 16px':'16px 16px 16px 4px';
}
const say=$('say');let sayT;
function nyxSay(t){say.textContent=t;window.nyxMood?.('talk',2600);say.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>say.classList.remove('on'),4200)}
window.nyxSay=nyxSay;
// drag Nyx anywhere; double-click (or the park button) sets her free again
let drag=null,eatClick=false;
nyxEl.addEventListener('pointerdown',e=>{if(e.button>0)return;drag={sx:e.clientX,sy:e.clientY,ox:NP.x,oy:NP.y,moved:false};try{nyxEl.setPointerCapture(e.pointerId)}catch{}});
nyxEl.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;nyxEl.classList.add('grab');
 NP.x=NP.tx=Math.max(30,Math.min(innerWidth-30,drag.ox+dx));NP.y=NP.ty=Math.max(40,Math.min(innerHeight-40,drag.oy+dy));NP.vx=NP.vy=0;NP.pin=1;window.nyxPinned?.(true)});
const endDrag=()=>{if(!drag)return;const m=drag.moved;drag=null;nyxEl.classList.remove('grab');if(m){eatClick=true;setTimeout(()=>eatClick=false,50);nyxSay('Okay, I\'ll stay here. Double-click me and I go back to my place.')}};
nyxEl.addEventListener('pointerup',endDrag);nyxEl.addEventListener('pointercancel',endDrag);
nyxEl.addEventListener('click',e=>{if(eatClick){e.stopImmediatePropagation();eatClick=false}},true);
nyxEl.addEventListener('dblclick',()=>{if(!NP.pin)return;NP.pin=0;window.nyxPinned?.(false);NP.last=0;settle();nyxSay('Back to my place!')});
let DK=document.documentElement.classList.contains('dark');
const thBtn=$('theme'),pkBtn=$('park');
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
  root.animate(k,{duration:to?1500:1200,fill:'both',easing:to?'cubic-bezier(.6,0,.25,1)':'cubic-bezier(.55,0,.35,1)',pseudoElement:to?'::view-transition-new(root)':'::view-transition-old(root)'});
 }).catch(()=>{});
 t.finished.finally(()=>{root.classList.remove('vt-night','vt-day');vtBusy=false});
 if(to)window.nyxMood?.('happy',1600);
};
window.nyxPinned=on=>pkBtn.setAttribute('aria-pressed',on);
pkBtn.onclick=()=>window.nyxPark(!NP.pin);
window.nyxPark=on=>{if(on){NP.pin=2;settle();nyxSay('I\'ll sit in the corner. Drag me back whenever you want.')}else{NP.pin=0;NP.hold=0;NP.last=0;settle();nyxSay('Back to my place!')}window.nyxPinned?.(!!on)};
// she says hello once she's there, not on the way
let waits=12;setTimeout(function hello(){
 if(window.viewOpen)return;
 if(waits-->0&&(Math.hypot(NP.tx-NP.x,NP.ty-NP.y)>240))return setTimeout(hello,300);
 nyxSay('I\'m Nyx. Neha trained me from scratch. Click me!')},1800);
}
// ---- section ----
{
const $=id=>document.getElementById(id);
const view=$('view'),vb=$('vbody');
const GH='https://github.com/NehaSama4833/';
// what every page is called, and what it says at the top
const STAGES={
 projects:{t:'Projects',st:'Things I broke. Each one has a notebook. Only got two minutes? Start with the <i class="star">★</i> ones.'},
 research:{t:'Research',st:'Things I measured. The coloured bar is the one to look at. Dotted means still running: no numbers until I trust them.'},
 resume:{t:'Résumé',st:'The serious one. Every date on these stairs is real.'},
 contact:{t:'Contact',st:'I do reply, usually within a day.'},
 writing:{t:'Writing',st:'Notes to self. You can read them too.'},
 community:{t:'Community',st:'It got crowded.'},
 socials:{t:'Socials',st:'If you must. Somebody has to hold the strings.'},
 security:{t:'Security',st:'No server, no cookies, no third-party scripts. There isn\'t much to steal here, but I looked anyway.'}
};
const clear=()=>{window.nyxRoad?.stop();window.nyxRoad=null;document.body.classList.remove('line-ended')};

// Projects, Research and Résumé: everything stands on one long line, and Nyx walks on it
function stand(page){
 const hint=$('vstage').innerHTML;
 window.nyxRoad=onShelf(page,$('shelf'),vb,matchMedia('(prefers-reduced-motion:reduce)').matches,words=>{words?$('vstage').textContent=words:$('vstage').innerHTML=hint},by=>{if(window.nyxRoad)window.NP.y=Math.max(vb.getBoundingClientRect().top+40,window.NP.y+by)},near=>{document.body.classList.toggle('line-ended',!near);if(!near)window.nyxSettle()}); // she scrolls along with the page, until the line ends
}
function projects(){
 const fresh=(LIVE?.github.portfolio||[]).filter(r=>!window.hasNote?.(r.name)&&r.name.toLowerCase()!=='nehasama4833.github.io'&&r.url.startsWith('https://github.com/NehaSama4833/')).slice(0,4);
 vb.innerHTML=shelfHTML(PROJECT_PLAN,projectItem)+(fresh.length?`<aside class="fresh" aria-label="New projects from GitHub"><p>Fresh from GitHub, no notebook yet:</p>${fresh.map(r=>`<a href="${escHTML(r.url)}" target="_blank" rel="noopener"><b>${escHTML(r.name)} ↗</b>${r.description?` <span>${escHTML(r.description)}</span>`:''}</a>`).join('')}</aside>`:'');
 stand(rows(PROJECT_PLAN));
}

function socials(){
 const kites=[{id:'github',name:'GitHub',who:'NehaSama4833',what:`${REPO_N} public repos`,to:'https://github.com/NehaSama4833'},{id:'linkedin',name:'LinkedIn',who:'neha-sharma-b08737316',what:'what I\'m up to',to:'https://www.linkedin.com/in/neha-sharma-b08737316'},{id:'x',name:'X',who:'@Nehaa_4833',what:'whatever broke today',to:'https://x.com/Nehaa_4833'},{id:'sessionize',name:'Sessionize',who:'NehaSharma',what:'speaker profile',to:'https://sessionize.com/NehaSharma/'},{id:'builder',name:'Builder Center',who:'@NehaSharma4833',what:'the AWS crowd',to:'https://builder.aws.com/community/@NehaSharma4833'},{id:'devto',name:'dev.to',who:'@neha_sharmaa',what:'the dev crowd',to:'https://dev.to/neha_sharmaa'},{id:'medium',name:'Medium',who:'@Nehaa_4833',what:'the nice font',to:'https://medium.com/@Nehaa_4833'},{id:'email',name:'Email',who:'nehasharma.byte@gmail.com',what:'fastest way to reach me',to:'mailto:nehasharma.byte@gmail.com'}];
 vb.innerHTML=kiteHTML(kites);stand(kitesPage(kites.map(k=>k.id)));
}

function research(){
 vb.innerHTML=`${shelfHTML(RESEARCH_PLAN,studyItem)}
 <div class="rb" id="rb" role="dialog" aria-modal="true" aria-labelledby="rbq" hidden><div class="rbs" id="rbs"></div><article class="rbp" id="rbp"></article></div>`;
 const rb=$('rb'),rbp=$('rbp'),behind=[vb.firstElementChild,view.querySelector('.vtop')];
 window.closeBrief=()=>{rb.classList.remove('on');behind.forEach(b=>b.inert=false);setTimeout(()=>{if(!rb.classList.contains('on'))rb.hidden=true},300)};
 window.openBrief=n=>{const r=RUNS.find(x=>x[0]===n),d=B[n],run=r[1]==='run',mx=d.bars?Math.max(...d.bars.map(b=>b[1]))||1:1;
  rbp.innerHTML=`<header><div><b>${n}</b> <span class="k">${d.m}</span></div><button class="copylink" type="button">copy link</button><button class="x" id="rbx" aria-label="Close brief">×</button></header>
  <p class="state">${run?'Still running, no public repo yet':'Finished. '+d.run}</p>
  <h3 id="rbq">${d.q}</h3>${run?'':REPO(r[4])}
  ${run?`<p class="lbl">why it matters</p><p>${d.why}</p><p class="lbl">where it is now</p><p>${d.now}</p><p class="note">I\'ll share the results once I trust them. No numbers until then!</p>`:
  `<p class="lbl">what I did</p><p>${d.set}</p>
  <figure class="rbc"><figcaption class="lbl">${d.ct}</figcaption>${d.bars.map(([l,v,h])=>`<div class="br${h?' hi':''}"><span>${l}</span><i style="--w:${Math.max(v/mx*100,v?2:0)}%"></i><b>${v}${d.u}</b></div>`).join('')}</figure>
  <p class="lbl">what I found</p><ol>${d.f.map(x=>`<li>${x}</li>`).join('')}</ol>
  <p class="lim"><b>Honest limits.</b> ${d.lim}</p>${proof(n)}`}`;
  rb.hidden=false;rbp.scrollTop=0; // scrolling to the top also lays it out, so the slide-in has a starting point
  rb.classList.add('on');behind.forEach(b=>b.inert=true);$('rbx').onclick=()=>window.up()};
 $('rbs').onclick=()=>window.up();
 stand(rows(RESEARCH_PLAN));
}

// This site's own deploys: one column per run, as tall as the seconds it took. Nothing here is made up:
// the nightly job reads them from GitHub (scripts/ingest.ts).
const RAN={nightly:'nightly run',push:'after a change',manual:'started by hand'},ENDED={passed:'live in',failed:'failed after',cancelled:'cancelled after'};
const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
function runNote(runs,when){const ok=runs.filter(r=>r.result==='passed'),last=ok.findLast(r=>r.trigger==='nightly');
 return `<b>Usually live in ${middle(ok.map(r=>r.seconds))} s.</b>${last?` Last nightly run: ${when(last.at)}, ${last.seconds} s.`:''}`}
function runChart(runs,day,when){
 const lbl='<h4>How many seconds each update took</h4>';
 if(!runs.some(r=>r.result==='passed'))return `<section class="chartp">${lbl}<p class="read">GitHub didn\'t share the run history last night. It\'ll be back after the next run.</p></section>`;
 const max=Math.max(...runs.map(r=>r.seconds)),step=max>150?60:30,top=Math.ceil(max/step)*step,ticks=Array.from({length:top/step+1},(_,i)=>i*step),off=runs.some(r=>r.result!=='passed');
 return `<section class="chartp">${lbl}<p class="read" id="runread">${runNote(runs,when)}</p>
 <div class="plot" id="runplot" tabindex="0" role="group" aria-label="The last ${runs.length} runs. Left and right arrow keys go through them one by one.">${ticks.map(t=>`<i class="gl" style="bottom:${t/top*100}%"><b>${t}</b></i>`).join('')}<div class="cols">${runs.map((r,i)=>`<span class="col ${r.result==='passed'?r.trigger:'off'}" data-i="${i}"><i style="height:${Math.max(2,r.seconds/top*100)}%"></i></span>`).join('')}</div></div>
 <div class="xax"><span>${day(runs[0].at)}</span><span>${runs.length} runs</span><span>${day(runs.at(-1).at)}</span></div>
 <div class="leg"><span class="nightly">nightly</span><span class="push">after a change</span>${off?'<span class="off">cancelled or failed</span>':''}</div>
 <div class="sr"><table><caption>Pipeline runs</caption><tr><th>When</th><th>Why</th><th>Result</th></tr>${runs.map(r=>`<tr><td>${when(r.at)}</td><td>${RAN[r.trigger]}</td><td>${ENDED[r.result]} ${r.seconds} seconds</td></tr>`).join('')}</table></div></section>`;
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
 const ARTS=(LIVE?.medium.articles||[]).filter(a=>/^https:\/\/([a-z0-9-]+\.)?medium\.com\//.test(a.url));
 const runs=LIVE?.pipeline?.runs||[],steps=LIVE?.log||[],ist=(iso,o)=>new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',hour12:false,...o});
 const day=iso=>ist(iso,{day:'numeric',month:'short'}),when=iso=>ist(iso,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' IST';
 vb.innerHTML=`<div id="shelf"><svg class="drawn" aria-hidden="true"></svg></div><div class="wr">
 <section><h3>Articles</h3>${ARTS.slice(0,3).map(a=>`<a class="art" href="${escHTML(a.url)}" target="_blank" rel="noopener"><b>${escHTML(a.title)}</b><span>${ist(a.date,{day:'numeric',month:'long',year:'numeric'})}, on Medium ↗</span></a>`).join('')}<p>Same articles, three places. Pick the one you like: <a href="https://builder.aws.com/community/@NehaSharma4833" target="_blank" rel="noopener">Builder Center ↗</a>, <a href="https://dev.to/neha_sharmaa" target="_blank" rel="noopener">dev.to ↗</a> or <a href="https://medium.com/@Nehaa_4833" target="_blank" rel="noopener">Medium ↗</a>.</p></section>
 <section class="reads"><h3>Two-minute reads</h3><ul>${READS.map(n=>`<li><a href="/projects/${n}/">${icon(n)}<span>${NOTES[n].q}</span></a></li>`).join('')}</ul></section>
 <section class="behind"><h3>Behind the scenes</h3><p>This website looks after itself. Every night it picks up my newest repos and articles, checks the numbers on it against my code, and puts itself live again. This is the real thing, not a drawing.</p></section>
 ${runChart(runs,day,when)}
 <section class="logs"><h4>${steps.length?`What it did last time, ${when(steps[0].at)}`:'What it did last time'}</h4>${steps.map(l=>`<div><span class="t">${ist(l.at,{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span>${l.level==='warn'?'<b>Careful:</b> ':''}${escHTML(l.text)}</div>`).join('')||'<div>No log yet. The nightly run writes one.</div>'}</section>
 </div>`;
 stand(pencilPage);
 readRunsWith(runs,when);
}

function community(){
 const list=together(TALKS_SRC.map(x=>({...x,when:fmtWhen(x.when)})));
 vb.innerHTML=`<div class="cv fire"><div class="cvtop"><h3>In February 2026 this was just me</h3><p>I started an AWS Cloud Club at my college with zero members. We got into action in April. Today it's called AWS Student Builder Group, there are <b>1,600+</b> of us, and we do something every month. Every dot is one of us.</p></div>${entries(list,['Groups','Talks'])}<p class="more"><a href="https://sessionize.com/NehaSharma/" target="_blank" rel="noopener">My speaker profile ↗</a></p></div>`;
 stand(communityPage(list));
}

function resume(){
 const list=steps(OSS.map(o=>o.to)),out=(to,text)=>`<a href="${to}"${to.startsWith('/')||to.startsWith('mailto:')?'':' target="_blank" rel="noopener"'}>${text}</a>`;
 vb.innerHTML=`<div class="cv"><div class="cvtop"><img src="/me.jpg" width="96" height="96" alt="Neha, smiling" decoding="async"><p>Computer Science and Engineering student at NMIET, Pune. Class of 2028. Looking for a 3 to 6 month internship in ML infrastructure or AI security, from May or June 2027.</p>
 <div class="getcv"><a class="btn" href="/Neha-Sharma-Resume.pdf" download>Download résumé (PDF)</a><button id="cvjob" type="button">Check your job ad with Nyx</button></div></div>
 <div id="shelf" class="stairs"><svg class="drawn" aria-hidden="true"></svg>${list.map(stepItem).join('')}</div>
 <div class="cvmore">
  <section><h3>Education</h3><p><b>B.E. Computer Science and Engineering</b>NMIET, Pune (SPPU). Class of 2028.<br>CGPA 9, as of 2nd year.</p><p><b>${SCHOOL.what}</b>MSBTE, ${SCHOOL.when}. 91%.</p></section>
  <section><h3>Stack</h3><p class="tags">${SKILLS.map(([t,p])=>p.length?`<button type="button" aria-expanded="false" data-skill="${t}">${t}</button>`:`<span>${t}</span>`).join(' ')}</p><p id="where" aria-live="polite">Click one, I'll show you where I used it.</p></section>
  <section><h3>Talks</h3><p><b>From Notebook to Production</b>AWKUM, Pakistan, 2026</p><p><b>AI for school students</b>Auxilium Convent</p><p><b>Our own meetups</b>AWS Student Builder Group</p></section>
  ${OSS.length?`<section><h3>Open source</h3>${OSS.map(o=>`<p><b>${out(o.to,o.name)}</b>${o.what}</p>`).join('')}</section>`:''}
  <section><h3>Community</h3><p>AWS Student Builder Group leader<br>Cloud lead at GDGoC<br>Mentor in the ACM chapter<br>Social sector lead at AMAR Media<br>HerTechEra volunteer, AWS User Group Pune</p></section>
  <section><h3>Model card</h3><p><b>Trained on</b>${REPO_N} public repos and a lot of late nights</p><p><b>Known limitations</b>Might benchmark a question that really didn't need benchmarking.</p></section>
  <section class="hi"><h3>Say hi</h3><p>${[['mailto:nehasharma.byte@gmail.com?subject=About%20your%20r%C3%A9sum%C3%A9','Email me'],['https://www.linkedin.com/in/neha-sharma-b08737316','LinkedIn'],['https://github.com/NehaSama4833','GitHub'],['https://app.cal.com/neha-mvyelq','Book a call']].map(([to,text])=>out(to,text)).join(' ')}</p></section>
 </div></div>`;
 vb.querySelector('.tags').onclick=e=>{const b=e.target.closest('[data-skill]');if(!b)return;const open=b.getAttribute('aria-expanded')==='true';
  for(const o of vb.querySelectorAll('[data-skill]'))o.setAttribute('aria-expanded','false');if(open){$('where').textContent='Click one, I\'ll show you where I used it.';return}
  b.setAttribute('aria-expanded','true');$('where').innerHTML=`${b.dataset.skill}: ${SKILLS.find(([t])=>t===b.dataset.skill)[1].map(([n,to])=>out(to,n)).join(', ')}`};
 stand(cvPage(list));
}

function security(){
 const OK=[['Strict Content Security Policy','Scripts can only come from this site itself, and inline scripts are blocked completely. Forms can\'t post anywhere.'],
  ['No CDN, no third-party scripts','rough.js and the fonts are bundled into the site when it\'s built, pinned to exact versions. There\'s no outside server that could swap them.'],
  ['No server, no database, no login','The whole site is static files. There\'s nothing on a backend to break into, because there is no backend.'],
  ['The contact chat stays in your browser','Everything you type is escaped before it\'s shown, and your message never gets sent anywhere. I tried script injection on it myself, and nothing ran.'],
  ['Safe outside links','Every link that opens a new tab uses rel="noopener", so other sites can\'t take control of this tab.'],
  ['No cookies, no analytics','I don\'t track you. Your light or dark choice is saved in your own browser, and that\'s it.'],
  ['Outside data is treated as untrusted','Every night a pipeline pulls my latest repos and posts from GitHub and Medium. Text gets escaped before it touches the page, links have to match an allow-list, and if anything looks wrong the deploy stops and the old site stays up.']];
 const OPEN=[['\'unsafe-inline\' is still allowed for styles','Scripts are fully locked down, but some animations set inline styles. Moving those into CSS classes will let me remove it.'],
  ['My email is public','Bots can read it, but I\'d rather real people can reach me.'],
  ['No anti-framing header','GitHub Pages can\'t send one. Low risk, since nothing here changes anything when clicked.']];
 vb.innerHTML=`${entries(THREATS)}<div class="cvmore safe">
  <section class="all"><h3>What I protect</h3><div class="three">${OK.map(([t,d])=>`<p><b>${t}</b>${d}</p>`).join('')}</div></section>
  <section class="all"><h3>Still open</h3><div class="three">${OPEN.map(([t,d])=>`<p><b>${t}</b>${d}</p>`).join('')}</div></section>
  <section class="all"><h3>Found something?</h3><p>Please tell me! I'll reply within a day, fix it, and credit you here if you'd like.</p><p><a class="btn" href="mailto:nehasharma.byte@gmail.com?subject=Security%20report%3A%20pod%2Fneha">Report a bug</a></p></section></div>`;
 stand(securityPage());
}

function contact(){
 vb.innerHTML=`<div class="cx"><div class="cl">
  <h3>Say hi</h3>
  <p class="lede">I'm open to internships, research collaborations, talks, or just a good conversation about tech. Bonus points if you have strong opinions about p99. Ghosting incidents so far: zero.</p>
  <button class="mail" id="mailcp" type="button">nehasharma.byte@gmail.com<span id="mailst">copy</span></button>
  <p class="socs"><a href="https://github.com/NehaSama4833" target="_blank" rel="noopener">GitHub</a><a href="https://www.linkedin.com/in/neha-sharma-b08737316" target="_blank" rel="noopener">LinkedIn</a><a href="https://x.com/Nehaa_4833" target="_blank" rel="noopener">X</a><a href="https://app.cal.com/neha-mvyelq" target="_blank" rel="noopener">Book a call</a></p>
 </div><div id="shelf"><svg class="drawn" aria-hidden="true"></svg></div>
 <div class="chat letter"><div class="ch"><b>Your letter to me</b><span>Nyx helps you write it</span></div>
  <div class="log" id="clog" aria-live="polite"></div>
  <div class="chips" id="chips"></div>
  <form class="say" id="cform"><input id="cin" placeholder="Messy is fine, I'll tidy it…" autocomplete="off" maxlength="2000" aria-label="Message to Nyx"><button class="btn" type="submit">Send</button></form>
  <div class="err" id="cerr"></div></div></div>`;
 const log=$('clog'),chips=$('chips'),MAIL='nehasharma.byte@gmail.com',narrow=matchMedia('(max-width:820px)');
 // on a phone the whole page scrolls, not a small window inside it
 const down=(to=null)=>{if(narrow.matches&&!log.querySelector('.b.u'))return; // the first hello doesn't move the page
  const box=narrow.matches?vb:log;box.scrollTop=to?to.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-10:box.scrollHeight};
 const fresh=()=>({reason:'',name:'',org:'',named:false,msgs:[],again:false,box:null,sync:null,used:[],open:null});let st=fresh(),busy=false;
 const bub=(who,text='')=>{const d=document.createElement('div');d.className='b '+who;d.textContent=text;log.append(d);down();return d}; // plain text, never HTML
 // she can also need a moment: then text is a promise of [what she says, what happens next]
 function nyx(text,after){busy=true;const d=bub('n');d.innerHTML='<span class="typing"><i></i><i></i><i></i></span>';window.nyxMood?.('think',900);
  const say=(text,after)=>{if(!d.isConnected)return;d.textContent='';const words=text.split(' ');let i=0;window.nyxMood?.('talk',words.length*70+400);
   const tick=()=>{if(!d.isConnected)return;d.textContent+=(i?' ':'')+words[i++];down();
    if(i<words.length)setTimeout(tick,28+Math.random()*34);else{busy=false;after&&after()}};tick()};
  if(text instanceof Promise)text.then(r=>{if(r)say(...r);else{d.remove();busy=false;after()}});else setTimeout(()=>say(text,after),500)}
 const setChips=a=>{chips.innerHTML=a.map(c=>`<button type="button" class="chip">${c}</button>`).join('');if(!st.box)down();window.nyxSettle()};
 const CHEER={'Hiring an intern':'Oh nice! She works on ML infrastructure, LLM serving and AI security, so she\'d love to hear about it.','Research collab':'Ooh, she\'ll be excited. She loves a good open question.','Speaking invite':'Yay! She\'s spoken at a school and a university already, and she does it at her own meetups too.','Just saying hi':'Hi back! Honestly, those are the best messages.'};
 const ASK={'Hiring an intern':'What\'s the role, and when would it start?','Research collab':'What are you working on?','Speaking invite':'What\'s the event, and when is it?'};
 // whatever is still missing comes next: a name, then the message, then the finished letter
 const next=before=>{
  if(!st.named)return nyx(before+(st.msgs.length?' Who should I sign it from?':' What\'s your name?'));
  if(!st.msgs.length)return nyx(before+' '+(ASK[st.reason]||'What would you like to tell her?'),()=>setChips(left()));
  const own=letter(st.reason,st.name,st.org,st.msgs).text,tidy=letter(st.reason,st.name,st.org,st.msgs,neat(st.msgs,st.reason)).text;
  nyx(`${before} Here's your letter, change anything you like.${own===tidy?'':' I fixed the typing, but your own words are one click away.'} I can't send emails myself, so pick a button and press send.`,showLetter)};
 const left=()=>(IDEAS[st.reason]||IDEAS.any).filter(x=>!st.used.includes(x)); // ideas she hasn't used yet
 const ideas=()=>nyx(left().length?'Good question! Pick one, or type something messy and I\'ll tidy it.':'I\'m out of ideas. Just type something messy, I\'ll tidy it.',()=>setChips([...left(),...(st.box?['Start over']:[])]));
 const hello=n=>/^neha$/i.test(n.split(' ')[0])?'Another Neha! I like you already.':'Nice to meet you, '+called(n)+'!';
 const called=n=>/&|^(dr|prof|mr|mrs|ms)\b/i.test(n)?n:n.split(' ')[0];
 function showLetter(){
  const write=()=>{const own=letter(st.reason,st.name,st.org,st.msgs).text,tidy=letter(st.reason,st.name,st.org,st.msgs,neat(st.msgs,st.reason)).text;return {own,tidy}};
  let both=write(),mine=false;const {subject}=letter(st.reason,st.name,st.org,st.msgs),card=bub('n req'),phone=matchMedia('(pointer:coarse)').matches;
  card.innerHTML=`<div class="mono lt">your letter · nothing is sent yet</div><b>To:</b> ${MAIL}<br><b>Subject:</b> <span></span><textarea aria-label="Your letter to Neha. You can edit it."></textarea><div class="ltb"><a class="btn${phone?' ghost':''}" target="_blank" rel="noopener">Open in Gmail ↗</a><a class="btn${phone?'':' ghost'}">Mail app</a><button class="btn ghost" type="button">Copy</button><button class="btn ghost ownw" type="button" hidden>Use my own words</button></div>`;
  card.querySelector('span').textContent=subject;
  const box=card.querySelector('textarea'),[gmail,app]=card.querySelectorAll('a'),[copy,swap]=card.querySelectorAll('button');box.value=both.tidy;
  const sync=()=>{const s=encodeURIComponent(subject),b=encodeURIComponent(box.value.replace(/\n/g,'\r\n'));app.href=`mailto:${MAIL}?subject=${s}&body=${b}`;gmail.href=`https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=${s}&body=${b}`;copy.textContent='Copy';box.style.height='auto';box.style.height=Math.min(narrow.matches?900:300,box.scrollHeight+2)+'px'};
  // tidied up or in their own words, until they change something themselves
  const offer=()=>{swap.hidden=both.own===both.tidy;swap.textContent=mine?'Use the tidy version':'Use my own words'};offer();
  swap.onclick=()=>{mine=!mine;box.value=mine?both.own:both.tidy;offer();sync()};
  st.more=t=>{const was=box.value;if(was===both.own||was===both.tidy){st.msgs.push(t);both=write();box.value=mine?both.own:both.tidy;offer()}else box.value=addTo(was,t,x=>neat([x],''));sync();return box.value!==was};
  box.oninput=()=>{swap.hidden=true;sync()};sync();st.box=box;st.sync=sync;
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(`To: ${MAIL}\nSubject: ${subject}\n\n${box.value}`);copy.textContent='Copied ✓'}catch{box.focus();box.select();copy.textContent='Press Ctrl+C'}};
  setChips(['Give me an idea','Start over']);down(card);window.nyxMood?.('happy',1600);vb.querySelector('.thing')?.classList.add('on')} // the mailbox can't wait
 // A question she can answer herself doesn't need a letter. This is the same brain as in the other chat, loaded when the first question comes.
 const SKIP=/^(unknown|offtopic|nyxemail|contact|email|collab|huh|ok|private|others|care)$/;
 function answer(t){nyx(window.nyxThink(t).then(r=>!r.topic||SKIP.test(r.topic)||/not on my sheet|don't know that/i.test(r.text)?null:
   /^(nyx|site|hi$|howareyou|thanks|bye|joke|human|compliment|insult|rules|inject|impersonate)/.test(r.topic)?[r.text,()=>{if(!st.reason)setChips(REASONS)}]:
   [`${r.text} Do you still want to ask her?`,()=>{st.open=t;setChips(['Yes, put it in my letter','No, that answers it'])}]).catch(()=>null),()=>rules(t))}
 function handle(t,picked=false){
  if(busy)return;chips.innerHTML='';bub('u',t);
  const open=st.open;st.open=null;
  if(open&&/^yes\b/i.test(t))return rules(open);
  if(open&&/^no\b/i.test(t))return nyx('Glad I could help! Anything else you want to tell her?',()=>setChips(st.reason?left():REASONS));
  if(wantsIdeas(t))return ideas();
  if(!picked&&isQuestion(t)&&!asksWhy(t))return answer(t);
  rules(t)}
 function rules(t){
  if(/^(start over|restart|reset)$/i.test(t)){st=fresh();return nyx('Let\'s start fresh. What brings you here?',()=>setChips(REASONS))}
  if(st.box)return nyx(st.more(letterBody(t)||t)?'Added it to your letter. Have a look:':'What should I add?',()=>{setChips(['Give me an idea','Start over']);down(st.box.closest('.b'))});
  if(!st.reason){
   const known=REASONS.includes(t),who=!known&&/\b(i'?m|i am|my name is|this is)\b/i.test(t)?readName(t):null,said=who?who.rest:t;st.reason=known?t:readReason(t)||'Something else';
   if(who){st.name=who.name;st.org=who.org;st.named=true}
   if(!known&&said.split(' ').length>2&&letterBody(said))st.msgs.push(said);
   return next(CHEER[st.reason]||(st.msgs.length?'Got it, I\'ll put that in a letter.':'Interesting! I like the unusual ones.'))}
  if(!st.named){
   const who=readName(t);
   if(who){st.name=who.name;st.org=who.org;st.named=true;if(letterBody(who.rest))st.msgs.push(who.rest);return next(st.msgs.length&&!/^neha\b/i.test(st.name)?`Thanks, ${called(st.name)}!`:hello(st.name))}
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
 stand(mailPage);
 chips.addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c||busy)return;st.used.push(c.textContent);handle(c.textContent,true)});
 $('cin').oninput=()=>$('cerr').textContent='';
 $('cform').onsubmit=e=>{e.preventDefault();const v=$('cin').value.trim();if(!v){$('cerr').textContent='Oops, you forgot to type something.';return}if(busy)return;$('cin').value='';handle(v)};
 $('mailcp').onclick=async()=>{try{await navigator.clipboard.writeText('nehasharma.byte@gmail.com');$('mailst').textContent='copied ✓'}catch{$('mailst').textContent='select to copy'}};
}

const R={projects,socials,research,writing,resume,contact,community,security};
window.openView=id=>{
 const s=STAGES[id],r=(document.querySelector(`.ctr[data-id="${id}"]`)||$('ctrs')).getBoundingClientRect(); // Security has a page but no button
 view.style.setProperty('--ox',(r.left+r.width/2)+'px');view.style.setProperty('--oy',(r.top+r.height/2)+'px');
 $('vtitle').textContent=s.t;$('vstage').innerHTML=s.st;clear();R[id]();vb.scrollTop=0;
 view.classList.add('on');window.viewOpen=true;window.nyxSettle();setTimeout(window.nyxSettle,900);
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
function growing(svg,ages,at){ // how much of the exam she got right at every age. The slider under it is the time axis
 const rc=rough.svg(svg),few=small(svg),W=few?390:600,L=52,R=W-22,x=i=>L+i/(ages.length-1)*(R-L),y=p=>140-p/100*118;svg.textContent='';svg.setAttribute('viewBox',`0 0 ${W} 170`);
 [0,50,100].forEach(p=>{svg.appendChild(rc.line(L-8,y(p),R+8,y(p),{stroke:p?'#cfd3e6':pen,strokeWidth:p?1:1.6,roughness:.6,seed:4}));T(svg,L-14,y(p)+6,`${p}%`,{a:'end',s:18,w:400})});
 svg.appendChild(rc.linearPath(ages.map((a,i)=>[x(i),y(a.right)]),{stroke:'#7a63f5',strokeWidth:2.6,roughness:.5,bowing:.4,seed:4}));
 ages.forEach((a,i)=>{const on=i===at;svg.appendChild(rc.circle(x(i),y(a.right),on?17:9,{fill:on?'#ff5a3c':'#fffdf6',fillStyle:'solid',stroke:pen,strokeWidth:1.3,roughness:.6,seed:4}));T(svg,x(i),164,a.short,{s:few?17:19,w:on?700:400,c:on?red:'#5b5a7a'})});
 const a=ages[at];T(svg,x(at)+(at?-10:14),y(a.right)-13,`${Math.round(a.right)}% right`,{a:at?'end':'start',s:24,w:700,c:red});
 return [L/W,R/W]}
function shrinking(svg){ // her KV cache with fewer and fewer bits: the exam score, and how many answers stayed word for word the same
 const rc=rough.svg(svg),few=small(svg),W=few?390:600,L=52,R=W-(few?18:120),x=i=>L+8+i/(CACHE.length-1)*(R-L-16),y=p=>140-p/100*118;svg.setAttribute('viewBox',`0 0 ${W} ${few?196:172}`);
 [0,50,100].forEach(p=>{svg.appendChild(rc.line(L-8,y(p),R,y(p),{stroke:p?'#cfd3e6':pen,strokeWidth:p?1:1.6,roughness:.6}));T(svg,L-14,y(p)+6,`${p}%`,{a:'end',s:18,w:400})});
 [[c=>c.right,'#7a63f5','exam score'],[c=>100-c.otherWords,'#ff5a3c','same words']].forEach(([v,stroke,name],k)=>{svg.appendChild(rc.linearPath(CACHE.map((c,i)=>[x(i),y(v(c))]),{stroke,strokeWidth:2.6,roughness:.5,bowing:.4}));
  if(few){svg.appendChild(rc.line(52+k*130,187,76+k*130,187,{stroke,strokeWidth:3,roughness:.4}));T(svg,82+k*130,193,name,{a:'start',s:18,w:400,c:'#5b5a7a'})}else T(svg,R+4,y(v(CACHE.at(-1)))+(k?18:4),name,{a:'start',s:21,w:700,c:k?red:'#5a45c9'})});
 CACHE.forEach((c,i)=>T(svg,x(i),163,i?String(c.bits):few?'32':'32 bits',{s:few?17:19,w:400,c:'#5b5a7a'}))}
function versionBars(svg){ // one row per version: how much of the exam she got right, and what happened with the rest
 const rc=rough.svg(svg),few=small(svg),W=few?228:380,row=38,end=VERSIONS.length*row+4;svg.setAttribute('viewBox',`0 0 ${few?390:600} ${end+20}`);
 VERSIONS.forEach((v,i)=>{const y=i*row+3;let x=46;T(svg,0,y+22,v.version,{a:'start',s:27,w:700});
  MARKS.forEach(([c,,fill])=>{const w=part(v,c)*W;svg.appendChild(rc.rectangle(x,y,w,28,{fill,fillStyle:c==='w'?'cross-hatch':'hachure',hachureGap:c==='r'?7:5,stroke:pen,strokeWidth:1.3,roughness:.9}));x+=w});
  svg.appendChild(rc.rectangle(54,y+4,62,20,{fill:'#fffdf6',fillStyle:'solid',stroke:'none'}));T(svg,85,y+20,pct(part(v,'r')),{s:20,w:700});
  T(svg,60+W,y+21,v.status==='live'?'live now':v.status,{a:'start',s:23,w:700,c:v.status==='live'?red:'#7a7896'})});
 MARKS.forEach(([,name,fill],j)=>{const k=(few?[46,116,212]:[46,126,236])[j];svg.appendChild(rc.rectangle(k,end+3,11,11,{fill,fillStyle:'solid',stroke:pen,strokeWidth:1,roughness:.5}));T(svg,k+17,end+15,name,{a:'start',s:18,w:400,c:'#5b5a7a'})})}
const bitsAt=n=>CACHE.find(c=>c.bits===n),CACHED=`Her KV cache is what she remembers while she answers. I rounded it from 32 bits per number down to 1 and gave her the same ${CACHE[0].questions} questions every time. At 2 bits it's ${Math.round(CACHE[0].bytes/bitsAt(2).bytes)} times smaller and she still gets ${Math.round(bitsAt(2).right)}% right instead of ${Math.round(CACHE[0].right)}%. But ${Math.round(bitsAt(2).otherWords)}% of her answers came out in other words, and the score alone would have hidden that. At 1 bit she falls apart.`;
function labPages(d){const g=NOW.gate,before=g?.against;
 return `<div class="pg"><span class="dt">${d.date}</span><h1>${d.title}</h1>
  <p style="margin-top:8px"><span class="q">${d.q}</span></p>${d.repo?REPO(d.repo,'early'):''}<p class="h">why I care</p><p>${d.why}</p>
  <p class="h">look inside her head</p><div id="look"></div></div>
  <div class="rings" aria-hidden="true"></div>
  <div class="pg"><p class="h" style="margin-top:0">watch her learn</p><p class="side past">I kept her brain while she trained for 40 minutes, no GPU. Every dot is a real Nyx, and the last one is today's. Pull the slider and ask them something. The young ones have their safety checks off, so don't believe a word they say.</p><div id="grow"></div>
  <p class="h">her versions</p><svg class="dia" id="vers" role="img" aria-label="${VERSIONS.map(v=>`${v.version}, ${v.status}: ${MARKS.map(([c,name])=>`${pct(part(v,c))} ${name}`).join(', ')}`).join('. ')}"></svg>
  <p class="h">how small can her memory get?</p><p class="side">${CACHED}</p><svg class="dia" id="cache" role="img" aria-label="${CACHE.map(c=>`${c.bits} bits: ${c.right}% right, ${Math.round(100-c.otherWords)}% of the answers word for word the same`).join('; ')}"></svg>
  <p class="h">the release gate</p><ul class="gate"><li>made nothing up: <b>${NOW.invented.found} of ${NOW.invented.answers}</b> answers</li><li>at least 80% right on questions she never studied: <b>${pct(part(NOW,'r'))}</b></li>${[['thinking','when she has to think in steps'],['herself','about how she was made'],['people','on the things people ask on X']].filter(([k])=>NOW[k]).map(([k,about])=>`<li>at least 80% right ${about}: <b>${pct([...NOW[k]].filter(x=>x==='r').length/NOW[k].length)}</b></li>`).join('')}${g?`<li>not worse than ${before}${g.worse>g.better?`, or the gap could be luck: better on ${g.better} questions, worse on ${g.worse}. <b>Luck does that 1 time in ${Math.round(1/g.luck)}.</b>`:`: better on <b>${g.better}</b> questions, worse on ${g.worse}`}</li>`:''}</ul>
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
 if(d.lab){versionBars($('vers'));shrinking($('cache'));const stop=[lookInside($('look'),odds),growUp($('grow'),AGES,100*part(NOW,'r'),growing)];stopLooking=()=>stop.forEach(f=>f())}else{diagram($('dia'),d.dia);if(d.bars)bars($('bars'),d);if(d.toy)toy(n,d)}
 $('nb').classList.add('on');b.scrollTop=0;pagesEnd(b);
 setTimeout(()=>{if(d.lab){animate($('vers'),.4);return}animate($('dia'),.1);if(d.bars)animate($('bars'),1.6)},350);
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
 const note=to.view==='projects'&&!!to.item;window.itemOpen=!!to.item;
 home.inert=!!to.view;$('view').inert=!to.view||note;$('nb').inert=!note;
 if(moved)to.view?window.openView(to.view):window.closeView();
 if(item&&to.item)note?window.openNote(to.item):window.openBrief(to.item);
 window.nyxSettle();
 document.title=pageOf(to).title;
 // the keyboard follows: into what just opened, or back to what opened the thing that just closed
 if(landing||!item)return;
 if(!to.view)(home.querySelector(`[data-id="${from.view}"]`)||home.querySelector('.ctr')).focus();
 else if(!moved&&!to.item)$('view').querySelector(`[data-r="${from.item}"]`)?.focus({preventScroll:true});
 else setTimeout(()=>{if(at===to)$(note?'nbback':to.item?'rbx':'vback')?.focus()},550); // unless it has been closed again by then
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
mailbox(()=>window.go('contact'));
finder({go:(path,item)=>window.go(path,item),job:()=>window.nyxJob(null),ask:q=>window.nyxAsk(q),night:()=>$('theme').click()});
sync();
}

// Paper is white, so the night stays on the screen.
addEventListener('beforeprint',()=>document.documentElement.classList.replace('dark','was-dark'));
addEventListener('afterprint',()=>document.documentElement.classList.replace('was-dark','dark'));
