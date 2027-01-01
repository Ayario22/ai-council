// Photoreal likeness cards for the five council seats. Each card follows the Head bone.
import * as T from 'three';
const IDS=new Set(['chatgpt','gemini','claude','grok','muse']);
const FACE=/^(Hair|Brow|Lash|Eye|Teeth|Tongue)$/;
const fit={
 chatgpt:{h:.33,x:.004,y:.078,z:.128},
 gemini:{h:.325,x:0,y:.08,z:.13},
 claude:{h:.335,x:0,y:.08,z:.128},
 grok:{h:.33,x:0,y:.082,z:.13},
 muse:{h:.34,x:0,y:.078,z:.128}
};
function cardGeo(w,h){
 const g=new T.PlaneGeometry(w,h,18,22),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-(x*x)*1.55-(y*y)*.12)}
 g.computeVertexNormals();return g;
}
function hideHead(mesh){
 const mat=mesh.material,prev=mat.onBeforeCompile;
 mat.onBeforeCompile=(shader,renderer)=>{
  prev?.call(mat,shader,renderer);
  shader.uniforms.uPortraitHead={value:new T.Vector3()};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPortraitPos;').replace('#include <skinning_vertex>','#include <skinning_vertex>\nvPortraitPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPortraitPos;\nuniform vec3 uPortraitHead;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec3 d=vPortraitPos-uPortraitHead;if(d.y>-.04&&d.y<.30&&dot(d.xz,d.xz)<.022)discard;}');
  mesh.userData.portraitShader=shader;
 };
 mat.customProgramCacheKey=()=>'portrait-hide-head';
 mat.needsUpdate=true;
}
export async function dress(h,TL){
 if(!IDS.has(h.id)||!h.B?.Head)return;
 let tex;try{tex=await TL.loadAsync('./people/portrait-'+h.id+'.webp')}catch{return}
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.premultiplyAlpha=false;
 h.root.traverse(x=>{
  if(!x.isMesh)return;
  const n=x.material?.name||'';
  if(FACE.test(n))x.visible=false;
  if(n==='Skin')hideHead(x);
 });
 const o=fit[h.id],aspect=(tex.image?.width||3)/(tex.image?.height||4),height=o.h,width=height*aspect;
 const mat=new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.1,depthWrite:true,roughness:.78,metalness:0,envMapIntensity:.22,color:new T.Color(0xffe6d0),emissive:new T.Color(0xfff1e0),emissiveMap:tex,emissiveIntensity:.42,side:T.DoubleSide});
 const card=new T.Mesh(cardGeo(width,height),mat);
 card.name='Portrait';card.castShadow=true;card.receiveShadow=true;card.frustumCulled=false;
 card.position.set(o.x,o.y,o.z);h.B.Head.add(card);h.portrait=card;
}
export function syncPortraits(people){
 for(const h of Object.values(people)){
  if(!h.portrait)continue;
  h.root.traverse(x=>{const s=x.userData?.portraitShader;if(s)h.B.Head.getWorldPosition(s.uniforms.uPortraitHead.value)});
 }
}
