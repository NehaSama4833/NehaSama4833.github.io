// Nyx's body: a small 3D robot in three.js. It is most of what the browser has to download, so app.js loads it last.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function nyx3d(){
const cv=document.getElementById('nyxcv'),box=document.getElementById('nyx');
let r;try{r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch{}
if(!r){document.documentElement.classList.add('no-nyx');return} // locked-down or old browser: everything else still works
r.setPixelRatio(Math.min(devicePixelRatio,2));r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.1,100);
cam.position.set(0,1.72,14.7);cam.lookAt(0,1.62,0);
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
let sharp=0; // while only her head looks over the button she is small, so she is drawn small, too
function size(){const w=cv.clientWidth,h=cv.clientHeight;r.setPixelRatio(sharp||1);r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function detail(){const want=Math.min(devicePixelRatio,2)*(box.classList.contains('peek')?.45:1);if(want!==sharp){sharp=want;size()}}
new ResizeObserver(size).observe(cv);size();
const clk=new THREE.Clock();
let drawn=0;
(function loop(now=0){requestAnimationFrame(loop);const small=box.classList.contains('peek');if(now-drawn<(small?30:10)||window.NP&&window.NP.x>innerWidth+box.offsetWidth*.4)return;drawn=now;detail();/* 60 pictures a second are enough, also on a 120 Hz phone. 30 when she only peeks, none when she is away */const t=clk.getElapsedTime();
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
