// Photoreal table props and set dressing. Loaded by the optional realism hook in scene.js.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const SEATS=[['chatgpt',-1.2,.72,.1,.25],['gemini',-1.22,-.55,0,-.35],['claude',0,-1.98,0,1],['grok',1.22,-.55,0,-.35],['muse',1.2,.72,-.1,.25],['director',-1.55,-2.75,-.3,3],['boss',1.55,-2.75,.3,3]];
const NAMES={chatgpt:'ChatGPT',gemini:'Gemini',claude:'Claude',grok:'Grok',muse:'Muse',director:'Display',boss:'Relay'};
const TABLE_Y=.77;
const loader=new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function cloneScene(src){
 const c=src.clone(true);
 c.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=true;o.receiveShadow=true;
  if(Array.isArray(o.material))o.material=o.material.map(m=>m.clone());
  else if(o.material)o.material=o.material.clone();
 });
 return c;
}
function polish(root){
 root.traverse(o=>{
  if(!o.isMesh||!o.material)return;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const m of mats){
   m.envMapIntensity=Math.max(m.envMapIntensity||1,1.15);
   const glass=m.transparent||/glass/i.test(m.name||'');
   if(!glass)continue;
   const p=new T.MeshPhysicalMaterial({
    color:m.color?m.color.clone():new T.Color(0xffffff),
    map:m.map||null,normalMap:m.normalMap||null,roughnessMap:m.roughnessMap||null,metalnessMap:m.metalnessMap||null,
    metalness:0,roughness:.045,transmission:.94,thickness:.014,ior:1.5,transparent:true,opacity:1,
    envMapIntensity:1.6,side:T.DoubleSide
   });
   if(Array.isArray(o.material))o.material=o.material.map(x=>x===m?p:x);else o.material=p;
  }
 });
}
function bounds(obj){obj.updateMatrixWorld(true);return new T.Box3().setFromObject(obj)}
function sit(obj,x,y,z,height){
 let box=bounds(obj),size=box.getSize(new T.Vector3());
 if(height&&size.y>1e-4)obj.scale.multiplyScalar(height/size.y);
 box=bounds(obj);const c=box.getCenter(new T.Vector3());
 obj.position.x+=x-c.x;obj.position.z+=z-c.z;obj.position.y+=y-box.min.y;
 return obj;
}
function fitWidth(obj,x,y,z,width){
 let box=bounds(obj),size=box.getSize(new T.Vector3());
 const span=Math.max(size.x,size.z);
 if(width&&span>1e-4)obj.scale.multiplyScalar(width/span);
 box=bounds(obj);const c=box.getCenter(new T.Vector3());
 obj.position.x+=x-c.x;obj.position.z+=z-c.z;obj.position.y+=y-box.min.y;
 return obj;
}
function hang(obj,x,y,z,ry,height){
 obj.rotation.y=ry;
 let box=bounds(obj),size=box.getSize(new T.Vector3());
 if(height&&size.y>1e-4)obj.scale.multiplyScalar(height/size.y);
 box=bounds(obj);const c=box.getCenter(new T.Vector3());
 obj.position.x+=x-c.x;obj.position.y+=y-c.y;obj.position.z+=z-c.z;
 return obj;
}
function hidePlaceholderLaptops(scene){
 const go=()=>{
  if(!document.body.classList.contains('real'))return setTimeout(go,80);
  scene.traverse(o=>{
   if(!o.isMesh||!o.geometry?.parameters)return;
   if(o.geometry.parameters.width===.31&&o.geometry.parameters.height===.19){
    let g=o;while(g.parent&&g.parent!==scene)g=g.parent;
    if(g.parent===scene)g.visible=false;
   }
  });
 };
 go();
}
function extract(root,name){
 const src=root.getObjectByName(name);if(!src)return null;
 const g=new T.Group();g.add(cloneScene(src));
 const box=bounds(g),c=box.getCenter(new T.Vector3());
 g.children[0].position.x-=c.x;g.children[0].position.z-=c.z;g.children[0].position.y-=box.min.y;
 return g;
}
function nameTexture(label){
 const c=document.createElement('canvas');c.width=512;c.height=640;const g=c.getContext('2d');
 g.fillStyle='#f4efe4';g.fillRect(0,0,512,640);
 g.fillStyle='#1a140f';g.fillRect(28,28,456,584);
 g.fillStyle='#f7f1e4';g.fillRect(40,40,432,560);
 g.fillStyle='#1b140e';g.font='700 72px Cinzel, Georgia, serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText(label,256,300,410);
 g.strokeStyle='#c89545';g.lineWidth=4;g.beginPath();g.moveTo(120,360);g.lineTo(392,360);g.stroke();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function paintName(root,label){
 const tex=nameTexture(label);
 root.traverse(o=>{
  if(!o.isMesh||!o.material)return;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const m of mats){
   if(/glass/i.test(m.name||'')){o.visible=false;continue}
   if(/artwork/i.test(m.name||'')){m.map=tex;m.color=new T.Color(0xffffff);m.needsUpdate=true}
  }
 });
}
function waterFill(radius,height){
 const m=new T.MeshPhysicalMaterial({color:0xd7eef8,roughness:.08,transmission:.55,thickness:.04,ior:1.33,transparent:true,opacity:.55,envMapIntensity:1.2});
 const mesh=new T.Mesh(new T.CylinderGeometry(radius*.82,radius*.78,height,24),m);
 mesh.position.y=height/2+.004;mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}

async function load(path){return (await loader.loadAsync(path)).scene}

export async function addProps(scene){
 const [frames,glasses,notepads,pens,carafe,laptop,succulent,plant,gilt,modern,wood]=await Promise.all([
  load('./props/models/nameplate_frame.glb'),
  load('./props/models/mint_glass.glb'),
  load('./props/models/office_notepads.glb'),
  load('./props/models/stationery.glb'),
  load('./props/models/chemistry_beakers.glb'),
  load('./props/models/laptop.glb'),
  load('./props/models/plant_succulent.glb'),
  load('./props/models/plant_potted.glb'),
  load('./props/models/wall_frame_gilt.glb'),
  load('./props/models/wall_frame_modern.glb'),
  load('./props/models/wall_frame_wood.glb')
 ]);
 polish(glasses);polish(carafe);

 const seated=SEATS.filter(([id])=>id!=='director'&&id!=='boss');
 const plateAt={
  chatgpt:[-.52,1.18],gemini:[-.52,-.18],claude:[0,-1.12],grok:[.52,-.18],muse:[.52,1.18],
  director:[-.38,-1.36],boss:[.38,-1.36]
 };
 const padAt={
  chatgpt:[-.42,.58,'office_notepads_yellow_pad',-.18],
  gemini:[-.42,-.72,'office_notepads_a4_stack',.12],
  claude:[.22,-1.12,'office_notepads_note_stack',.08],
  grok:[.42,-.72,'office_notepads_a4_stack',-.1],
  muse:[.42,.58,'office_notepads_yellow_pad',.16]
 };
 const glassAt={
  chatgpt:[-.68,.48],gemini:[-.68,-.88],claude:[-.28,-1.18],grok:[.68,-.88],muse:[.68,.48]
 };
 const penName={chatgpt:'stationery_supplies_pen_blue',gemini:'stationery_supplies_pen_red',claude:'stationery_supplies_pen_fancy',grok:'stationery_supplies_pencil_new_a',muse:'stationery_supplies_pen_blue'};

 for(const [id] of SEATS){
  const plate=cloneScene(frames);paintName(plate,NAMES[id]);
  const [x,z]=plateAt[id];
  plate.rotation.y=-Math.PI/2 + (id==='claude'||id==='director'||id==='boss'?0: (x<0? .12:-.12));
  sit(plate,x,TABLE_Y,z,.2);
  scene.add(plate);
 }
 for(const [id] of seated){
  const glass=cloneScene(glasses);polish(glass);
  const [x,z]=glassAt[id];
  sit(glass,x,TABLE_Y,z,.118);
  glass.add(waterFill(.028,.07));
  scene.add(glass);
  const [px,pz,pad,rot]=padAt[id];
  const note=extract(notepads,pad);if(note){note.rotation.y=rot;sit(note,px,TABLE_Y,pz,.012);scene.add(note)}
  const pen=extract(pens,penName[id]);if(pen){pen.rotation.y=rot+.7;sit(pen,px+.08,TABLE_Y,pz+.05,.01);scene.add(pen)}
 }

 const jug=extract(carafe,'chemistry_set_beaker_large')||cloneScene(carafe);
 polish(jug);sit(jug,.02,TABLE_Y,-.18,.24);jug.add(waterFill(.042,.14));scene.add(jug);

 for(const [id,x,z,tx,tz] of seated){
  const face=Math.atan2(tx-x,tz-z);
  const lx=x+Math.sin(face)*.56, lz=z+Math.cos(face)*.56;
  const lap=cloneScene(laptop);
  lap.rotation.y=face+Math.PI;
  fitWidth(lap,lx,TABLE_Y,lz,.33);
  scene.add(lap);
 }
 hidePlaceholderLaptops(scene);

 const sucL=cloneScene(succulent);sit(sucL,-.68,TABLE_Y,1.48,.2);scene.add(sucL);
 const sucR=cloneScene(succulent);sit(sucR,.68,TABLE_Y,-1.38,.2);scene.add(sucR);
 const plantL=cloneScene(plant);sit(plantL,-3.35,0,-2.85,.78);scene.add(plantL);
 const plantR=cloneScene(plant);sit(plantR,3.35,0,-2.85,.78);scene.add(plantR);

 const artGilt=cloneScene(gilt);hang(artGilt,-2.05,1.72,-3.56,0,.46);scene.add(artGilt);
 const artWood=cloneScene(wood);hang(artWood,2.05,1.72,-3.56,Math.PI,.42);scene.add(artWood);
 const artModern=cloneScene(modern);hang(artModern,-4.05,1.92,-1.9,Math.PI/2,.62);scene.add(artModern);
 const artModernR=cloneScene(modern);hang(artModernR,4.05,1.92,-1.9,-Math.PI/2,.62);scene.add(artModernR);
 return scene;
}

export async function initProps(scene){
 try{await addProps(scene)}catch(e){console.warn('props',e)}
}
export const init=initProps;
