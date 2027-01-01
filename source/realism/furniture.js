// Photoreal conference table and leather chairs. Falls back to the original furniture if maps fail.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const TEX='./art/furniture/';
const TABLE={w:1.66,d:5.1,x:0,z:1.05,top:.77};

async function loadMap(file,srgb=false){
 const res=await fetch(TEX+file);
 if(!res.ok)throw new Error(file);
 const bmp=await createImageBitmap(await res.blob());
 const t=new T.Texture(bmp);
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=8;
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
 t.needsUpdate=true;
 t.flipY=true;
 return t;
}

function tiled(src,rx,ry,rot=0){
 const t=src.clone();
 t.repeat.set(rx,ry);
 t.center.set(.5,.5);
 t.rotation=rot;
 t.needsUpdate=true;
 return t;
}

function pbr(maps,{rx=1,ry=1,rot=0,physical=false,normalScale=1,aoMapIntensity=.85,...opts}={}){
 const mat=physical?new T.MeshPhysicalMaterial(opts):new T.MeshStandardMaterial(opts);
 if(maps.diff)mat.map=tiled(maps.diff,rx,ry,rot);
 if(maps.nor){mat.normalMap=tiled(maps.nor,rx,ry,rot);mat.normalScale=new T.Vector2(normalScale,normalScale)}
 if(maps.rough)mat.roughnessMap=tiled(maps.rough,rx,ry,rot);
 if(maps.ao){mat.aoMap=tiled(maps.ao,rx,ry,rot);mat.aoMapIntensity=aoMapIntensity}
 if(maps.metal)mat.metalnessMap=tiled(maps.metal,rx,ry,rot);
 return mat;
}

function mesh(geo,mat,x,y,z,p){
 const e=new T.Mesh(geo,mat);
 e.position.set(x,y,z);
 e.castShadow=true;
 e.receiveShadow=true;
 p.add(e);
 return e;
}

function rbox(w,h,d,mat,x,y,z,p,r=.02,seg=4){
 return mesh(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.05,h/2.05,d/2.05)),mat,x,y,z,p);
}

async function loadMaterials(){
 const [wd,wn,wr,wa,ld,ln,lr,sd,sn,sr,md,mn,mr,mm]=await Promise.all([
  loadMap('walnut_diff.webp',true),loadMap('walnut_nor.webp'),loadMap('walnut_rough.webp'),loadMap('walnut_ao.webp'),
  loadMap('leather_diff.webp',true),loadMap('leather_nor.webp'),loadMap('leather_rough.webp'),
  loadMap('marble_diff.webp',true),loadMap('marble_nor.webp'),loadMap('marble_rough.webp'),
  loadMap('metal_diff.webp',true),loadMap('metal_nor.webp'),loadMap('metal_rough.webp'),loadMap('metal_metal.webp')
 ]);
 const walnut={diff:wd,nor:wn,rough:wr,ao:wa};
 const leather={diff:ld,nor:ln,rough:lr};
 const marble={diff:sd,nor:sn,rough:sr};
 const metal={diff:md,nor:mn,rough:mr,metal:mm};
 return {
  wood:pbr(walnut,{rx:1.55,ry:4.6,rot:Math.PI/2,physical:true,color:0x8d6844,roughness:.92,metalness:0,clearcoat:.72,clearcoatRoughness:.16,envMapIntensity:1.55,normalScale:.7}),
  woodBase:pbr(walnut,{rx:1.05,ry:4.1,rot:Math.PI/2,color:0x6a4a30,roughness:.88,metalness:0,envMapIntensity:1,normalScale:.65}),
  marble:pbr(marble,{rx:.9,ry:2.4,physical:true,roughness:.12,metalness:.04,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:2.4,normalScale:.2}),
  leather:pbr(leather,{rx:2.4,ry:2.4,physical:true,color:0xc4b0a0,roughness:.95,metalness:0,sheen:.7,sheenRoughness:.42,sheenColor:new T.Color(0x4a2c1c),envMapIntensity:1.05,normalScale:1.2}),
  metal:pbr(metal,{rx:2,ry:2,physical:true,color:0xd8dde3,roughness:.38,metalness:1,envMapIntensity:2.4,normalScale:.35}),
  plastic:new T.MeshStandardMaterial({color:0x1a1b1e,roughness:.55,metalness:.15})
 };
}

function makeTable(m){
 const g=new T.Group();
 g.name='realFurnitureTable';
 const topH=.052,topY=TABLE.top-topH/2;
 rbox(TABLE.w,topH,TABLE.d,m.wood,TABLE.x,topY,TABLE.z,g,.018,5);
 rbox(.34,.006,4.42,m.marble,TABLE.x,TABLE.top+.001,TABLE.z,g,.004,3);
 rbox(TABLE.w+.012,.01,TABLE.d+.012,m.metal,TABLE.x,TABLE.top-topH-.004,TABLE.z,g,.004,2);
 rbox(1.08,.62,4.22,m.woodBase,TABLE.x,.33,TABLE.z,g,.03,4);
 rbox(1.18,.04,4.36,m.metal,TABLE.x,.035,TABLE.z,g,.01,2);
 return g;
}

function makeChair(m){
 const g=new T.Group();
 g.name='realFurnitureChair';
 rbox(.52,.085,.5,m.leather,0,.408,.02,g,.04,5);
 const back=rbox(.5,.56,.075,m.leather,0,.78,-.255,g,.04,5);
 back.rotation.x=-.12;
 rbox(.46,.16,.05,m.leather,0,.58,-.22,g,.03,3);
 for(const s of [-1,1]){
  rbox(.05,.045,.34,m.leather,s*.295,.635,-.01,g,.018,3);
  rbox(.028,.22,.028,m.metal,s*.295,.51,-.01,g,.008,2);
 }
 mesh(new T.CylinderGeometry(.028,.032,.28,20),m.metal,0,.22,0,g);
 mesh(new T.CylinderGeometry(.055,.055,.03,20),m.metal,0,.355,0,g);
 mesh(new T.CylinderGeometry(.07,.078,.025,20),m.metal,0,.055,0,g);
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5,arm=rbox(.045,.028,.27,m.metal,Math.sin(a)*.13,.048,Math.cos(a)*.13,g,.01,2);
  arm.rotation.y=a;
  mesh(new T.CylinderGeometry(.022,.022,.018,12),m.plastic,Math.sin(a)*.26,.02,Math.cos(a)*.26,g);
 }
 return g;
}

function near(a,b,e=.025){return Math.abs(a-b)<e}

function isLegacyTable(o){
 if(!o.isMesh)return false;
 const {x,y,z}=o.position;
 if(!near(x,0,.03)||!near(z,1.05,.03))return false;
 return near(y,.735)||near(y,.694)||near(y,.34);
}

function isLegacyChair(o){
 if(!o.isGroup||o.userData.realFurniture)return false;
 if(!near(o.position.y,0,.01)||o.children.length<5||o.children.length>8)return false;
 if(!o.children.every(c=>c.isMesh))return false;
 return o.children.some(c=>c.geometry&&c.geometry.type==='CylinderGeometry');
}

function collectLegacy(scene){
 const table=[],chairs=[];
 for(const o of scene.children){
  if(isLegacyTable(o))table.push(o);
  else if(isLegacyChair(o))chairs.push(o);
 }
 return {table,chairs};
}

function upgrade(scene,mats){
 if(scene.userData.realFurniture)return true;
 const {table,chairs}=collectLegacy(scene);
 if(table.length<3||chairs.length<5)return false;
 const root=new T.Group();
 root.name='realFurniture';
 root.userData.realFurniture=true;
 root.add(makeTable(mats));
 for(const c of chairs){
  const n=makeChair(mats);
  n.position.copy(c.position);
  n.rotation.y=c.rotation.y;
  root.add(n);
  c.visible=false;
 }
 for(const t of table)t.visible=false;
 scene.add(root);
 scene.userData.realFurniture=true;
 return true;
}

export async function initFurniture(scene){
 let mats;
 try{mats=await loadMaterials()}
 catch{
  return;
 }
 const started=performance.now();
 const tick=()=>{
  try{if(upgrade(scene,mats))return}
  catch{
   return;
  }
  if(performance.now()-started<25000)requestAnimationFrame(tick);
 };
 tick();
}

export {initFurniture as init};
