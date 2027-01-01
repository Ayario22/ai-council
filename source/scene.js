// The council room in 3D. Built into public/scene.js.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Human,V,rnd,pick,clamp} from './human.js';
import {lips} from './lips.js';
import {dress,syncPortraits} from './portraits.js';
const C={chatgpt:0x59d5ff,gemini:0xff5a36,claude:0xff8a4a,grok:0xdfeaff,muse:0xa46bff};
const SEATS=[['chatgpt',-1.2,.72,.1,.25],['gemini',-1.22,-.55,0,-.35],['claude',0,-1.98,0,1],['grok',1.22,-.55,0,-.35],['muse',1.2,.72,-.1,.25],['director',-1.55,-2.75,-.3,3],['boss',1.55,-2.75,.3,3]];
function paint(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const wood=(a,b,w=512,h=1024)=>paint(w,h,(g)=>{g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<520;i++){g.globalAlpha=rnd(.03,.2);g.strokeStyle=Math.random()<.5?b:'#000';g.lineWidth=rnd(.5,3);const x=rnd(0,w),k=rnd(4,26),p=rnd(0,6);g.beginPath();for(let y=0;y<=h;y+=24)g.lineTo(x+Math.sin(y*.006+p)*k,y);g.stroke()}});
const city=()=>paint(512,768,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#050b1c');s.addColorStop(.6,'#122544');s.addColorStop(1,'#3a2a2c');g.fillStyle=s;g.fillRect(0,0,w,h);for(let l=0;l<3;l++)for(let x=-10;x<w;){const bw=rnd(26,64),bh=rnd(.25,.72-l*.13)*h;g.fillStyle=['#0b1426','#0a101d','#070b14'][l];g.fillRect(x,h-bh,bw,bh);for(let a=x+4;a<x+bw-5;a+=7)for(let b=h-bh+6;b<h;b+=10)if(Math.random()<.34){g.fillStyle=pick(['#ffd28acc','#ffe9bd99','#9fd4ff88','#ffb35aaa']);g.fillRect(a,b,3.4,5)}x+=bw+rnd(0,6)}});
const REALISM=[['room','initRoom'],['furniture','initFurniture'],['lighting','initLighting'],['props','initProps'],['camera','initCamera'],['characters','initCharacters']];
async function realismPresent(){
 const files=REALISM.map(([file])=>file),want=new Set(files.map(file=>file+'.js'));
 if(!/\.github\.io$/i.test(location.hostname)){
  try{
   const res=await fetch(new URL('./realism/',import.meta.url),{cache:'no-store'});
   if(res.ok){const text=await res.text(),hit=new Set(files.filter(file=>text.includes(file+'.js')));if(hit.size||/<a[\s>]/i.test(text))return hit}
  }catch{}
 }
 try{
  const res=await fetch('https://api.github.com/repos/Ayario22/ai-council/contents/source/realism?ref=main',{cache:'no-store'});
  if(res.ok){const list=await res.json();if(Array.isArray(list))return new Set(list.filter(item=>item&&item.type==='file'&&want.has(item.name)).map(item=>item.name.slice(0,-3)))}
 }catch{}
 return null;
}
export async function animate(state){
 const canvas=document.querySelector('#stage'),R=new T.WebGLRenderer({canvas,antialias:devicePixelRatio<1.5,powerPreference:'high-performance'});
 R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;
 const S=new T.Scene;S.background=new T.Color(0x07080b);S.fog=new T.Fog(0x0a0807,8,17);
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment,.05).texture;S.environmentIntensity=.2;
 const cam=new T.PerspectiveCamera(31,16/9,.1,40),home=V(0,1.66,4.1),homeT=V(0,1.06,-1.1),cp=home.clone(),ct=homeT.clone();
 // Optional realism modules. Skip files that are not on disk yet so missing imports never 404.
 const present=await realismPresent();
 for(const [file,fn] of REALISM){
  if(present&&!present.has(file))continue;
  const mod=await import('./realism/'+file+'.js').catch(()=>null);
  if(!mod)continue;
  try{const init=mod[fn]||mod.init;if(typeof init==='function')await init(S,R,cam)}catch{}
 }
 const M=(o)=>new T.MeshStandardMaterial(o),Lm=(o)=>new T.MeshLambertMaterial(o),box=(w,h,d,m,x,y,z,r=.01,p=S)=>{const e=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)),m);e.position.set(x,y,z);e.receiveShadow=true;p.add(e);return e},cyl=(a,b,h,m,x,y,z,p=S,n=28)=>{const e=new T.Mesh(new T.CylinderGeometry(a,b,h,n),m);e.position.set(x,y,z);p.add(e);return e};
 // room shell
 const dark=wood('#21120b','#5b331b');dark.wrapS=dark.wrapT=T.RepeatWrapping;const panel=Lm({map:dark}),black=M({color:0x0c0c0e,roughness:.55}),brass=M({color:0xc89545,metalness:1,roughness:.3}),glow=new T.MeshBasicMaterial({color:new T.Color(3.2,1.75,.62)}),leather=M({color:0x100f10,roughness:.45}),metal=M({color:0x17181b,metalness:.75,roughness:.36});
 const floor=new T.Mesh(new T.PlaneGeometry(14,14),Lm({map:dark,color:0x8a8a8a}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;S.add(floor);
 box(11,3.9,.1,panel,0,1.95,-3.75);box(11,.08,9,Lm({color:0x0d0a08}),0,3.55,0);
 for(const x of [-4.6,-3.9,-2.35,2.35,3.9,4.6])box(.09,3.5,.1,panel,x,1.75,-3.66);
 for(const x of [-2.02,2.02])box(.018,3.3,.02,glow,x,1.75,-3.66);box(4.02,.018,.02,glow,0,3.3,-3.66);
 const books=[0x3b1712,0x1d2b36,0x46351b,0x20201f,0x4c2a16].map(c=>Lm({color:c}));const tc=city();for(const s of [-1,1]){const w=new T.Mesh(new T.PlaneGeometry(1.35,2.6),new T.MeshBasicMaterial({map:tc,color:0xbfc8d8}));w.position.set(s*3.12,1.8,-3.64);S.add(w);for(const k of [-.68,0,.68])box(.035,2.7,.05,black,s*3.12+k,1.8,-3.6);
  const side=new T.Mesh(new T.PlaneGeometry(6,3.5),panel);side.position.set(s*4.2,1.75,-.8);side.rotation.y=-s*Math.PI/2;S.add(side);for(let i=0;i<3;i++){box(.28,.03,1.5,panel,s*4.05,.9+i*.62,-2);box(.02,.012,1.5,glow,s*3.93,.88+i*.62,-2);for(let j=0;j<9;j++)box(.18,rnd(.2,.34),rnd(.03,.07),books[j%5],s*4.05,1.05+i*.62,-2.62+j*.14)}}
 // wall screen shows the same live display the site already draws
 const map=document.querySelector('#map'),tv=new T.CanvasTexture(map);tv.colorSpace=T.SRGBColorSpace;tv.generateMipmaps=false;tv.minFilter=T.LinearFilter;const screen=new T.Mesh(new T.PlaneGeometry(3.1,1.52),new T.MeshBasicMaterial({map:tv,color:new T.Color(1.25,1.25,1.25)}));screen.position.set(0,2.22,-3.58);S.add(screen);box(3.2,1.62,.06,black,0,2.22,-3.63);
 // table
 const top=wood('#2b150c','#7a4320',512,1024);const tt=M({map:top,roughness:.2,metalness:.05,envMapIntensity:1.5});const tb=box(1.66,.07,5.1,tt,0,.735,1.05,.03);tb.castShadow=true;box(1.68,.012,5.12,brass,0,.694,1.05,.005);box(1.1,.66,4.3,Lm({color:0x140b07}),0,.34,1.05);
 const glass=M({color:0xffffff,transparent:true,opacity:.2,roughness:.03,metalness:.1,envMapIntensity:4}),whisky=M({color:0xc8640f,transparent:true,opacity:.86,roughness:.1,emissive:0x5a2402});
 const tumbler=(x,z)=>{cyl(.034,.03,.092,glass,x,.818,z);cyl(.029,.027,.034,whisky,x,.792,z)};
 const laptop=(id,x,z,ry)=>{const g=new T.Group;g.position.set(x,.772,z);g.rotation.y=ry;S.add(g);box(.33,.014,.22,metal,0,.006,0,.006,g);const lid=new T.Group;lid.position.set(0,.012,.11);lid.rotation.x=.3;g.add(lid);box(.33,.215,.009,metal,0,.108,0,.004,lid);const sc=new T.Mesh(new T.PlaneGeometry(.31,.19),new T.MeshBasicMaterial({color:new T.Color(C[id]).multiplyScalar(.55)}));sc.position.set(0,.11,-.006);sc.rotation.y=Math.PI;lid.add(sc);
  const im=new Image;im.onload=()=>{const c=paint(128,128,(k)=>{k.drawImage(im,14,14,100,100);k.globalCompositeOperation='source-in';k.fillStyle='#'+C[id].toString(16).padStart(6,'0');k.fillRect(0,0,128,128)});const l=new T.Mesh(new T.PlaneGeometry(.07,.07),new T.MeshBasicMaterial({map:c,transparent:true,color:new T.Color(1.7,1.7,1.7)}));l.position.set(0,.115,.0056);lid.add(l)};im.src='./art/'+(id==='chatgpt'?'openai':id)+'.svg';
  return sc};
 // globe lamp, decanter, books, small rocket
 cyl(.1,.12,.07,black,-.05,.805,.62);const gl=new T.Mesh(new T.SphereGeometry(.1,28,20),new T.MeshStandardMaterial({color:0xff9c33,transparent:true,opacity:.34,roughness:.05,emissive:0xff7a12,emissiveIntensity:.7}));gl.position.set(-.05,.935,.62);S.add(gl);cyl(.006,.006,.12,glow,-.05,.935,.62);const fl=new T.PointLight(0xff9a3d,1.5,3,2);fl.position.set(-.05,1.02,.62);S.add(fl);
 cyl(.045,.05,.12,glass,.17,.83,.42);cyl(.042,.046,.07,whisky,.17,.808,.42);cyl(.015,.02,.06,glass,.17,.92,.42);tumbler(.32,.2);tumbler(-.42,.25);tumbler(-.45,-1);tumbler(.47,-1.02);tumbler(.3,-1.33);tumbler(-.5,1.55);
 const white=M({color:0xe4e6ea,roughness:.35});cyl(.016,.016,.16,white,.5,.85,.22);const tip=new T.Mesh(new T.ConeGeometry(.016,.04,20),white);tip.position.set(.5,.95,.22);S.add(tip);for(let i=0;i<3;i++){const f=box(.035,.04,.003,metal,.5+Math.cos(i*2.09)*.018,.79,.22+Math.sin(i*2.09)*.018,.001);f.rotation.y=-i*2.09}
 // light: warm lamp over the table, city blue from behind, soft fill on the faces
 const key=new T.SpotLight(0xffdcb4,24,9,.95,.9,1.7);key.position.set(0,3.4,.9);key.target.position.set(0,.7,-.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.02;key.shadow.radius=5;S.add(key,key.target);
 const fill=new T.DirectionalLight(0xffe9d6,1.35);fill.position.set(.8,2.4,5);S.add(fill);const rimA=new T.SpotLight(0x6fa8ff,16,7,.8,.9,1.6);rimA.position.set(-3.2,2.9,-2.6);rimA.target.position.set(-.8,1.1,0);const rimB=new T.SpotLight(0xffa04d,16,7,.8,.9,1.6);rimB.position.set(3.2,2.9,-2.6);rimB.target.position.set(.8,1.1,0);S.add(rimA,rimA.target,rimB,rimB.target);S.add(new T.HemisphereLight(0xffd9b0,0x2a1a12,.55));
 // people
 const L=new GLTFLoader,TL=new T.TextureLoader,pic=(f,n=1)=>{const t=TL.load('./people/'+f);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,n);return t},weave=pic('weave.webp',28),people={},order=[];const chair=(x,z,ry)=>{const g=new T.Group;g.position.set(x,0,z);g.rotation.y=ry;S.add(g);box(.54,.1,.52,leather,0,.4,.02,.045,g);const b=box(.5,.6,.09,leather,0,.77,-.27,.045,g);b.rotation.x=-.1;b.castShadow=true;for(const s of [-1,1])box(.055,.05,.36,leather,s*.3,.63,-.02,.02,g);cyl(.03,.03,.3,metal,0,.2,0,g);cyl(.27,.29,.03,metal,0,.05,0,g)};
 const world={camera:home,lookAt(p){const sp=state.speaker&&people[state.speaker];if(sp===p){const to=people[state.to];return to&&to!==p?to.headPos:cam.position}if(sp){const lag=(state.since||0)+p.lag;return performance.now()>lag?sp.headPos:(p.last||cam.position)}
   if(p.working&&p.lap)return p.lap;if(p.stand)return p.scan??=V(p.at.x*.4,1.2,1.5);
   const u=(performance.now()/1000+(p.n||0)*1.9+(p.seed||0)*.07)%12;if(u<4.2&&p.lap)return p.lap;if(u<8.1)return cam.position;const o=pick(order.filter(x=>x!==p));return o&&o.headPos?o.headPos:cam.position},someone(p){return pick(order.filter(o=>o!==p))||cam.position}};
 const load=async([id,x,z,tx,tz],n)=>{const g=await L.loadAsync('./people/'+id+'.json'),face=Math.atan2(tx-x,tz-z),stand=id==='director'||id==='boss';
  if(!stand)chair(x-Math.sin(face)*.02,z-Math.cos(face)*.02,face);const h=new Human(g,{id,n,bump:pic(id+'_bump.webp'),weave,at:V(x,0,z),face,stand,lag:rnd(140,620)});
  if(stand)shades(h);else{const d=V(Math.sin(face),0,Math.cos(face)),c=V(x,0,z).addScaledVector(d,.56);h.sc=laptop(id,c.x,c.z,face);h.lap=V(c.x,.9,c.z);await dress(h,TL)}
  h.headPos=V(x,stand?1.68:1.25,z);people[id]=h;order.push(h);S.add(h.root)};
 const lens=new T.MeshPhysicalMaterial({color:0x040405,roughness:.06,metalness:.3,envMapIntensity:5,clearcoat:1});
 function shades(h){const hd=h.B.Head,e=h.B.LeftEye.position,g=new T.Group;g.position.set(0,e.y,e.z);hd.add(g);const sh=new T.Shape;sh.moveTo(-.026,.016);sh.lineTo(.025,.018);sh.quadraticCurveTo(.031,.016,.029,.004);sh.quadraticCurveTo(.022,-.022,.002,-.022);sh.quadraticCurveTo(-.022,-.022,-.026,.016);const geo=new T.ExtrudeGeometry(sh,{depth:.0025,bevelSize:.0015,bevelThickness:.0015,bevelSegments:2,curveSegments:14});
  for(const s of [-1,1]){const m=new T.Mesh(geo,lens);m.scale.x=s;m.position.set(s*.033,.001,.021);m.rotation.y=s*.16;g.add(m);const arm=box(.0035,.006,.115,lens,s*.066,.01,-.04,.001,g);arm.rotation.y=s*.07}box(.02,.005,.004,lens,0,.008,.026,.001,g);const ear=new T.Mesh(new T.SphereGeometry(.007,10,8),M({color:0x15130f,roughness:.5}));ear.position.set(-.074,-.008,-.1);g.add(ear)}
 const tasks=SEATS.map((s,i)=>load(s,i));
 function size(){const w=Math.round(Math.min(1500,canvas.clientWidth||1280)*q);R.setSize(w,Math.round(w*9/16),false)}let q=1;addEventListener('resize',size);size();
 await Promise.all(tasks);document.querySelector('#base').style.visibility='hidden';document.body.classList.add('real');
 // talking: words, lips and timing come from the sound itself
 state.talk=(id,text,buffer,clock,to,mood)=>{const h=people[id];if(!h)return;const l=lips(text,buffer);state.to=to;state.since=performance.now();for(const o of order){o.last=o.gaze;o.lag=rnd(120,700)}h.speak({...l,clock,mood,ask:/\?\s*$/.test(text)});
  // listeners answer with their bodies at the natural pauses
  for(const p of l.pauses)for(const o of order)if(o!==h&&Math.random()<(o.id===to?.75:.28))state.later.push([p+rnd(.05,.4),o,Math.random()<.72?'nod':Math.random()<.5?'brow':'smile'])};
 state.later=[];state.quiet=()=>{for(const o of order)if(o.say)o.hush();state.later=[]};state.react=(id,k)=>people[id]?.react(k);state.people=people;
 const tags=()=>{for(const h of order){const b=document.querySelector('#s'+h.id);if(!b)continue;const p=h.headPos.clone();p.y+=.16;p.project(cam);const f=h.headPos.clone();f.y-=.42;f.project(cam);const x=(p.x+1)*50,y=(1-p.y)*50,y2=(1-f.y)*50;b.style.left=x-7+'%';b.style.top=y+'%';b.style.width='14%';b.style.height=Math.max(8,y2-y)+'%'}
  const a=V(-1.55,2.98,-3.58).project(cam),b=V(1.55,1.46,-3.58).project(cam),w=document.querySelector('#wall').style;w.left=(a.x+1)*50+'%';w.top=(1-a.y)*50+'%';w.width=(b.x-a.x)*50+'%';w.height=(a.y-b.y)*50+'%'};
 let last=performance.now(),acc=0,frames=0,mark=last,tick=0,tvAt=0;state.fps=0;
 const step=(now,force)=>{const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
  const sp=people[state.speaker];if(sp?.say){const c=sp.say.clock();state.later=state.later.filter(([at,o,k])=>c<at||(o.react(k),false))}
  for(const h of order){h.working=state.active.has(h.id);h.update(dt,t,world);if(h.sc&&tick%20===0)h.sc.material.color.set(C[h.id]).multiplyScalar(h.working?.9+Math.random()*.25:.5)}syncPortraits(people);
  const fo=people[state.focus];const wantP=fo?fo.headPos.clone().add(V(Math.sin(fo.face),.1,Math.cos(fo.face)).multiplyScalar(1.25)).lerp(home,.25):home,wantT=fo?fo.headPos.clone().add(V(0,-.12,0)):homeT;cp.lerp(wantP,1-Math.exp(-dt*1.9));ct.lerp(wantT,1-Math.exp(-dt*2.3));
  cam.position.copy(cp).add(V(Math.sin(t*.21)*.035,Math.sin(t*.33)*.014,Math.sin(t*.17)*.03));cam.lookAt(ct);fl.intensity=1.45+Math.sin(t*9)*.05+Math.sin(t*23)*.04;
  if(now-tvAt>240){tvAt=now;tv.needsUpdate=true}R.shadowMap.needsUpdate=tick%5===0;R.render(S,cam);if(tick++%8===0)tags()};
 state.step=step;state.cam=cam;
 function frame(now){requestAnimationFrame(frame);if(document.hidden){mark=now;frames=0;return}if(now-last<30)return;if(now-last>1000){mark=now;frames=0}if(now-mark>3000){state.fps=frames*1000/(now-mark);frames=0;mark=now;if(state.fps<22&&q>.75){q-=.1;size()}else if(state.fps>29&&q<1){q=Math.min(1,q+.04);size()}}step(now);frames++}
 requestAnimationFrame(frame);
}
