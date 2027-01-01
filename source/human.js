// One person: skeleton, face, eyes, hands and the small habits that make a body look alive.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const q1=new T.Quaternion,q2=new T.Quaternion,q3=new T.Quaternion,a1=V(),a2=V(),a3=V(),a4=V(),a5=V(),a6=V(),m1=new T.Matrix4;
export {V,clamp,rnd,pick};
const noise=(t,s)=>(Math.sin(t*.73+s*12.9)+Math.sin(t*1.31+s*7.1)*.6+Math.sin(t*.37+s*3.7)*.9)/2.5;
class Spring{ // smooth, slightly late, never robotic
 constructor(v=0,f=1.6,d=1){this.x=v;this.v=0;this.to=v;this.f=f;this.d=d}
 step(dt){const w=this.f*6.283;this.v=(this.v+w*w*dt*(this.to-this.x))/(1+2*this.d*w*dt+w*w*dt*dt);this.x+=this.v*dt;return this.x}
}
class Spring3{constructor(v,f=1.6,d=.85){this.a=[v.x,v.y,v.z].map(n=>new Spring(n,f,d))}
 to(v){this.a[0].to=v.x;this.a[1].to=v.y;this.a[2].to=v.z}set f(n){for(const s of this.a)s.f=n}
 step(dt,o){return o.set(this.a[0].step(dt),this.a[1].step(dt),this.a[2].step(dt))}kick(x,y,z){this.a[0].v+=x;this.a[1].v+=y;this.a[2].v+=z}}
// hand poses: position, finger direction, palm direction (left hand; the right is mirrored), finger curl, index curl
const H=(p,f,n,c,i=c)=>({p:V(...p),f:V(...f).normalize(),n:V(...n).normalize(),c,i});
const SIT={
 rest:H([.17,.835,.39],[-.35,-.06,.9],[0,-1,0],.3),wide:H([.25,.835,.36],[-.5,-.05,.8],[0,-1,0],.25),fold:H([.055,.825,.40],[-.82,0,.5],[0,-1,.1],.45),
 type:H([.085,.875,.37],[-.12,-.2,1],[0,-1,0],.5),lap:H([.13,.63,.24],[-.45,-.2,.85],[0,-1,0],.35),
 open:H([.25,1.0,.33],[.2,.25,.9],[-.55,.8,.1],.28,.12),offer:H([.17,.95,.42],[-.05,.12,1],[-.25,1,0],.25,.1),
 point:H([.16,1.03,.40],[-.05,.1,1],[-.3,-.9,0],1.25,.05),steeple:H([.035,.98,.30],[-.18,.9,.35],[-1,0,.1],.12),
 chest:H([.05,1.0,.155],[-.9,.25,.1],[0,0,-1],.25),chop:H([.15,.98,.38],[-.1,.15,1],[-1,0,0],.15),pinch:H([.14,1.06,.34],[-.2,.5,.8],[-.6,-.3,.4],.75,.95),
 chin:H([.045,1.05,.155],[-.25,.95,-.02],[0,.05,-1],1.0,.5),shrug:H([.31,.98,.25],[.5,.25,.75],[-.1,1,0],.3,.15),wave:H([.27,1.06,.33],[.1,.6,.7],[0,-.2,1],.2)};
const STAND={
 clasp:H([.05,.99,.08],[-.62,-.74,.1],[0,0,-1],.42),side:H([.255,.95,.03],[.0,-1,.1],[-1,0,0],.4),ear:H([.10,1.57,.035],[-.15,.95,-.1],[-1,0,0],.9,.25),
 cuff:H([.06,1.10,.25],[-.9,.05,.3],[0,-.5,-1],.6),back:H([.10,.99,-.14],[-.6,-.7,-.1],[0,0,1],.5),
 open:H([.25,1.22,.28],[.25,.1,.9],[-.5,.85,.1],.3,.15),offer:H([.2,1.18,.36],[.05,.05,1],[-.3,1,0],.28,.12),point:H([.2,1.28,.36],[.1,.1,1],[-.3,-.9,0],1.25,.05),
 chest:H([.06,1.4,.16],[-.9,.25,.1],[0,0,-1],.3),chop:H([.17,1.2,.33],[-.05,.1,1],[-1,0,0],.18),tie:H([.02,1.36,.15],[-.5,.75,.1],[0,0,-1],.8)};
const KEEP=/^(viseme_|eyeBlink|eyeLook|eyeWide|eyeSquint|brow|jawOpen|mouthSmile|mouthPress|mouthFrown|cheekSquint|mouthUpperUp|noseSneer|mouthClose)/;
// Tunable motion. Keep these grouped so later appearance edits can leave them alone.
const MOTION={
 breathIdle:1.22,breathSpeak:1.72,breathSpine:.011,breathChest:.024,breathShoulder:.03,breathHip:.004,
 blinkClose:.075,blinkHold:.04,blinkOpen:.15,blinkGapMin:1.7,blinkGapMax:5.8,doubleBlink:.2,
 saccadeMin:.22,saccadeMax:1.05,lipHz:16,lipAttack:.09,lipRelease:.12,jawMax:.42,
 headMicro:.028,weight:.018,idleHand:.01
};
const BONE_ALIAS={
 Hips:['Hips','hips','pelvis','Pelvis','mixamorigHips','mixamorig:Hips'],
 Spine:['Spine','spine','mixamorigSpine','mixamorig:Spine'],
 Spine1:['Spine1','spine1','Chest','chest','mixamorigSpine1','mixamorig:Spine1'],
 Spine2:['Spine2','spine2','UpperChest','upperChest','mixamorigSpine2','mixamorig:Spine2'],
 Neck:['Neck','neck','mixamorigNeck','mixamorig:Neck'],
 Head:['Head','head','mixamorigHead','mixamorig:Head'],
 Jaw:['Jaw','jaw','mixamorigJaw'],
 LeftShoulder:['LeftShoulder','leftShoulder','mixamorigLeftShoulder','mixamorig:LeftShoulder'],
 RightShoulder:['RightShoulder','rightShoulder','mixamorigRightShoulder','mixamorig:RightShoulder'],
 LeftArm:['LeftArm','LeftUpperArm','leftUpperArm','mixamorigLeftArm','mixamorig:LeftArm'],
 RightArm:['RightArm','RightUpperArm','rightUpperArm','mixamorigRightArm','mixamorig:RightArm'],
 LeftForeArm:['LeftForeArm','LeftLowerArm','leftLowerArm','mixamorigLeftForeArm','mixamorig:LeftForeArm'],
 RightForeArm:['RightForeArm','RightLowerArm','rightLowerArm','mixamorigRightForeArm','mixamorig:RightForeArm'],
 LeftHand:['LeftHand','leftHand','mixamorigLeftHand','mixamorig:LeftHand'],
 RightHand:['RightHand','rightHand','mixamorigRightHand','mixamorig:RightHand'],
 LeftUpLeg:['LeftUpLeg','LeftUpperLeg','leftUpperLeg','mixamorigLeftUpLeg'],
 RightUpLeg:['RightUpLeg','RightUpperLeg','rightUpperLeg','mixamorigRightUpLeg'],
 LeftLeg:['LeftLeg','LeftLowerLeg','leftLowerLeg','mixamorigLeftLeg'],
 RightLeg:['RightLeg','RightLowerLeg','rightLowerLeg','mixamorigRightLeg'],
 LeftFoot:['LeftFoot','leftFoot','mixamorigLeftFoot'],RightFoot:['RightFoot','rightFoot','mixamorigRightFoot'],
 LeftToeBase:['LeftToeBase','LeftToes','mixamorigLeftToeBase'],RightToeBase:['RightToeBase','RightToes','mixamorigRightToeBase'],
 LeftEye:['LeftEye','leftEye','EyeLeft'],RightEye:['RightEye','rightEye','EyeRight']
};
const MORPH_ALIAS={
 eyeBlinkLeft:['eyeBlinkLeft','eyeBlink_L','blinkLeft'],eyeBlinkRight:['eyeBlinkRight','eyeBlink_R','blinkRight'],
 jawOpen:['jawOpen','JawOpen','mouthOpen'],
 viseme_aa:['viseme_aa','viseme_AA','aa'],viseme_E:['viseme_E','E'],viseme_I:['viseme_I','I'],viseme_O:['viseme_O','O'],viseme_U:['viseme_U','U']
};
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
function bindBones(B){
 const low={};for(const [k,b] of Object.entries(B))low[k.toLowerCase().replace(/^mixamorig:?/,'')]=b;
 for(const [canon,names] of Object.entries(BONE_ALIAS)){
  if(B[canon])continue;
  for(const n of names)if(B[n]){B[canon]=B[n];break}
  if(!B[canon]&&low[canon.toLowerCase()])B[canon]=low[canon.toLowerCase()];
 }
 for(const side of ['Left','Right'])for(const finger of ['Thumb','Index','Middle','Ring','Pinky'])for(let i=1;i<5;i++){
  const canon=side+'Hand'+finger+i;if(B[canon])continue;
  const hit=B[side+finger+i]||B[side+'Hand'+finger+'0'+i]||low[(side+'hand'+finger+i).toLowerCase()];
  if(hit)B[canon]=hit;
 }
}
// light goes a little way into real skin and comes back red; this is what stops faces looking like plastic
function skin(m,bump){m.roughness=.54;m.metalness=0;m.envMapIntensity=.38;m.bumpMap=bump;m.bumpScale=1.85;m.onBeforeCompile=h=>{
 h.fragmentShader=h.fragmentShader.replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 irradiance = dotNL * directLight.color; float ndl = dot( geometryNormal, directLight.direction ); vec3 soft = saturate( ( vec3( ndl ) + vec3( .42, .16, .09 ) ) / ( 1. + vec3( .42, .16, .09 ) ) ); reflectedLight.directDiffuse += max( soft - vec3( dotNL ), 0. ) * directLight.color * BRDF_Lambert( material.diffuseColor ) * vec3( 1., .62, .5 );'))
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + ( texture2D( bumpMap, vBumpMapUv ).r - .5 ) * -.35, .3, .8 );')}}
export class Human{
 constructor(gltf,o){
  Object.assign(this,o);this.seed=Math.random()*40+o.n*9;this.root=new T.Group;this.root.add(gltf.scene);this.root.position.copy(o.at);this.root.rotation.y=o.face;
  this.B={};this.M={};gltf.scene.traverse(x=>{
   if(x.isBone)this.B[x.name]=x;
   if(x.isMesh){x.frustumCulled=false;x.castShadow=!/Lash|Brow|Teeth|Tongue|Eye/.test(x.material.name);x.receiveShadow=/Skin|Suit/.test(x.material.name);if(/Teeth|Tongue/.test(x.material.name))(this.mouth??=[]).push(x);const m=x.material;
    if(/Hair|Brow|Lash/.test(m.name)){m.transparent=false;m.alphaTest=m.name==='Hair'?.22:.28;m.side=T.DoubleSide;m.alphaToCoverage=true;m.depthWrite=true}
    if(m.name==='Eye'){m.transparent=true;m.roughness=.18;m.metalness=0;m.envMapIntensity=.85;m.color=new T.Color(0xffffff)}
    if(m.name==='Skin')skin(m,o.bump);if(m.name==='Suit'){m.roughness=.91;m.metalness=0;m.envMapIntensity=.18;m.bumpMap=o.weave;m.bumpScale=.42}if(m.name==='Hair'){m.roughness=.62;m.metalness=0;m.envMapIntensity=.28;m.bumpMap=null;m.bumpScale=0}
    if(x.morphTargetDictionary){ // faces move on the processor, only the points that change, so a small laptop keeps up
     const g=x.geometry=x.geometry.clone(),d=x.morphTargetDictionary,pos=g.attributes.position,n=pos.count,base=new Float32Array(n*3);for(let i=0;i<n;i++){base[i*3]=pos.getX(i);base[i*3+1]=pos.getY(i);base[i*3+2]=pos.getZ(i)}
     const at=new T.BufferAttribute(base.slice(),3).setUsage(T.DynamicDrawUsage),f={mesh:x,base,at,val:[],old:[],sets:[]};
     for(const [k,i] of Object.entries(d)){if(!KEEP.test(k))continue;const m=g.morphAttributes.position[i],ix=[],dl=[];for(let j=0;j<n;j++){const X=m.getX(j),Y=m.getY(j),Z=m.getZ(j);if(X*X+Y*Y+Z*Z>1e-9){ix.push(j*3);dl.push(X,Y,Z)}}if(ix.length){(this.M[k]??=[]).push([f.val,f.sets.length]);f.val.push(0);f.old.push(0);f.sets.push([new Uint32Array(ix),new Float32Array(dl)])}}
     g.morphAttributes={};x.morphTargetInfluences=undefined;x.morphTargetDictionary=undefined;g.setAttribute('position',at);if(f.sets.length)(this.skin??=[]).push(f)}}});
  bindBones(this.B);
  this.rest={};for(const [k,b] of Object.entries(this.B))this.rest[k]=b.quaternion.clone();
  this.hipY=this.B.Hips?this.B.Hips.position.y:.535;this.hipZ=this.B.Hips?this.B.Hips.position.z:0;
  this.root.updateMatrixWorld(true);this.setupHands();this.keepHead();
  const P=this.P=o.stand?STAND:SIT,home=o.stand?'clasp':'rest';this.home=home;this.hand={};
  for(const s of ['L','R'])this.hand[s]={name:home,pos:new Spring3(this.mir(P[home].p,s),1.5,.82),f:new Spring3(this.mir(P[home].f,s),1.7,.9),n:new Spring3(this.mir(P[home].n,s),1.7,.9),c:new Spring(.4,2.2),i:new Spring(.4,2.4),until:0};
  this.lean=new Spring(o.stand?0:.07,.45);this.side=new Spring(0,.4);this.twist=new Spring(0,.55);this.slump=new Spring(0,.4);
  this.hy=new Spring(0,1.25,.95);this.hp=new Spring(0,1.3,.95);this.tilt=new Spring(0,.7);this.ey=new Spring(0,7);this.ep=new Spring(0,7);this.nod=new Spring(0,2.3,.45);this.shake=new Spring(0,2.1,.35);this.shr=new Spring(0,1.3);this.sway=new Spring(0,.28);
  this.smile=new Spring(.1,.8);this.brow=new Spring(0,1.8);this.frown=new Spring(0,1.1);this.squint=new Spring(0,1);this.talk=new Spring(0,6);
  this.gaze=V(0,1.2,0);this.focus=null;this.aside=null;this.nextBlink=rnd(.4,3.2+o.n*.35);this.blinkT=9;this.blinkDur=.27;this.nextGaze=rnd(.4,2.4+o.n*.2);this.nextPose=rnd(1.2,5+o.n*.4);this.nextMove=rnd(1.1,6+o.n*.3);this.breath=this.seed*.37+o.n*1.13;this.breathHz=rnd(.92,1.12);this.vis={};this.say=null;this.working=false;this.queue=[];if(o.stand){this.t=0;this.pose('clasp','LR',0)}
 }
 mir(v,s){return s==='L'?v.clone():V(-v.x,v.y,v.z)}
 keepHead(){
  this.root.traverse(x=>{if(!x.isMesh)return;const n=x.material?.name||'';if(/Skin|Hair|Eye|Brow|Lash/.test(n))x.visible=true});
  if(this.id!=='gemini'||!this.B.Head||this.B.Head.getObjectByName('HairCap'))return;
  const cap=new T.Mesh(new T.SphereGeometry(.108,28,18,0,Math.PI*2,0,Math.PI*.56),new T.MeshStandardMaterial({name:'Hair',color:0x1b1612,roughness:.7,metalness:0,envMapIntensity:.25}));
  cap.name='HairCap';cap.position.set(0,.078,-.012);cap.rotation.x=.18;cap.castShadow=true;cap.receiveShadow=true;this.B.Head.add(cap);
 }
 setupHands(){ // learn which way each finger bends from the body itself
  this.curl={L:[],R:[]};for(const [s,w] of [['L','Left'],['R','Right']]){
   if(!this.B[w+'Hand']||!this.B[w+'HandMiddle1']||!this.B[w+'HandIndex1']||!this.B[w+'HandPinky1'])continue;
   const g=n=>this.B[w+'Hand'+n]?this.B[w+'Hand'+n].getWorldPosition(V()):V(),h=this.B[w+'Hand'].getWorldPosition(V());
   const f=g('Middle1').sub(h).normalize(),side=g('Index1').sub(g('Pinky1')).normalize(),n=f.clone().cross(side).normalize();if(s==='R')n.negate();
   const ax=f.clone().cross(n).normalize();
   for(const k of ['Index','Middle','Ring','Pinky'])for(let i=1;i<4;i++){const b=this.B[w+'Hand'+k+i];if(!b)continue;this.curl[s].push({b,k,i,r:b.quaternion.clone(),ax:ax.clone().applyQuaternion(b.getWorldQuaternion(q1).invert()).normalize(),ph:Math.random()*6+this.seed})}
   const th=this.B[w+'HandThumb2'];if(th)this.curl[s].push({b:th,k:'Thumb',i:2,r:th.quaternion.clone(),ax:ax.clone().applyQuaternion(th.getWorldQuaternion(q1).invert()).normalize(),ph:0})}
 }
 turn(b,axis,ang){b.parent.getWorldQuaternion(q1);q2.setFromAxisAngle(axis,ang);b.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1));b.updateMatrixWorld(true)}
 aim(b,child,dir){b.getWorldPosition(a5);child.getWorldPosition(a6).sub(a5).normalize();q2.setFromUnitVectors(a6,a5.copy(dir).normalize());b.parent.getWorldQuaternion(q1);b.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1));b.updateMatrixWorld(true)}
 reach(A,Bn,C,target,pole){ // two-bone reach with a natural elbow or knee
  const p=A.getWorldPosition(V()),l1=Bn.position.length(),l2=C.position.length(),d=target.clone().sub(p);let L=clamp(d.length(),.08,(l1+l2)*.995);d.normalize();
  const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c),per=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  this.aim(A,Bn,a1.copy(d).multiplyScalar(c).addScaledVector(per,s));this.aim(Bn,C,a1.copy(p).addScaledVector(d,L).sub(Bn.getWorldPosition(a2)))}
 orient(s,f,n){const w=s==='L'?'Left':'Right',h=this.B[w+'Hand'],fa=this.B[w+'ForeArm'];
  const basis=()=>{const o=h.getWorldPosition(V()),x=this.B[w+'HandMiddle1'].getWorldPosition(V()).sub(o).normalize(),sd=this.B[w+'HandIndex1'].getWorldPosition(V()).sub(this.B[w+'HandPinky1'].getWorldPosition(V()));const nn=x.clone().cross(sd).normalize();if(s==='R')nn.negate();return [x,nn]};
  let [cf,cn]=basis();const ax=h.getWorldPosition(V()).sub(fa.getWorldPosition(V())).normalize(),p1=cn.clone().addScaledVector(ax,-cn.dot(ax)).normalize(),p2=n.clone().addScaledVector(ax,-n.dot(ax)).normalize();
  let tw=Math.atan2(a1.copy(p1).cross(p2).dot(ax),p1.dot(p2));this.turn(fa,ax,clamp(tw,-1.9,1.9)*.55);
  [cf,cn]=basis();const t1=f.clone().normalize(),t2=n.clone().addScaledVector(t1,-n.dot(t1)).normalize(),t3=t1.clone().cross(t2),c3=cf.clone().cross(cn);
  const q=new T.Quaternion().setFromRotationMatrix(m1.makeBasis(t1,t2,t3)).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(cf,cn,c3)).invert());
  h.parent.getWorldQuaternion(q1);h.quaternion.premultiply(q3.copy(q1).invert().multiply(q).multiply(q1));h.updateMatrixWorld(true)}
 pose(name,sides='LR',hold=2,speed=1.5){for(const s of sides){const h=this.hand[s],p=this.P[name];if(!p)continue;h.name=name;h.pos.f=speed*rnd(.85,1.15);h.pos.to(this.mir(p.p,s).add(V(0,s==='R'&&name==='fold'?.035:0,s==='R'&&/^(clasp|cuff)$/.test(name)?.035:0)).add(V(rnd(-.02,.02),this.stand||p.p.y>.9?rnd(-.025,.025):0,rnd(-.015,.02))));h.f.to(this.mir(p.f,s));h.n.to(this.mir(p.n,s));h.c.to=p.c*rnd(.85,1.15);h.i.to=p.i;h.until=this.t+hold}}
 look(t,hold=3){this.aside=t;this.asideEnd=this.t+hold}
 speak(line){this.say=line;this.saidIdx=0;this.nod.v-=.25;this.shr.to=.5;setTimeout(()=>this.shr.to=0,420);this.smile.to=line.mood==='happy'?.5:.14;this.frown.to=line.mood==='serious'?.35:0;if(line.ask)this.brow.to=.35}
 hush(){this.say=null;this.smile.to=rnd(.05,.22);this.brow.to=0;this.frown.to=0;if(this.t)this.pose(this.home,'LR',rnd(2,5),1.1)}
 react(kind){if(kind==='nod'){this.nod.v+=rnd(1.1,1.9);setTimeout(()=>this.nod.v+=rnd(.7,1.3),rnd(260,380))}if(kind==='no'){this.shake.v+=2.2}if(kind==='brow'){this.brow.to=.7;setTimeout(()=>this.brow.to=0,rnd(500,1100))}if(kind==='smile'){this.smile.to=.55;setTimeout(()=>this.smile.to=.12,rnd(1500,3000))}}
 word(w,strong,to){ // the body follows the words
  const k=w.toLowerCase().replace(/[^a-z']/g,'');const s=pick(['L','R','R']);
  if(/^(no|not|don't|never|can't|won't|nothing)$/.test(k))this.shake.v+=1.5;else if(/^(yes|yeah|right|good|agreed|exactly|sure|done|okay)$/.test(k))this.nod.v+=1.5;else if(strong)this.nod.v+=rnd(.5,1);
  if(!strong){if(Math.random()<.1)this.pose(pick(['offer','open',this.stand?'open':'rest']),s,rnd(.7,1.3),rnd(1.3,1.8));return}this.brow.v+=rnd(1,3.5);
  if(/^(i|i'm|i'll|i've|me|my|mine)$/.test(k)&&Math.random()<.6)return this.pose('chest',s,1.1,2);
  if(/^(you|your|you're|you'll)$/.test(k)&&Math.random()<.65)return this.pose(pick(['offer','point']),s,1.2,2.1);
  if(/^(one|first|only|single|exact|exactly|detail)$/.test(k))return this.pose(this.stand?'point':'pinch',s,1.2,2);
  if(/^(maybe|know|why|how|what|anything)$/.test(k)&&!this.stand){this.shr.to=.7;setTimeout(()=>this.shr.to=0,600);return this.pose('shrug','LR',1,1.9)}
  if(/^(we|our|all|everyone|everything|team|together|whole)$/.test(k))return this.pose('open','LR',1.4,1.8);
  const h=this.hand[s];if(h.until>this.t&&h.pos.a[1].x>(this.stand?1.1:.88))h.pos.kick(0,-rnd(.5,.9),rnd(.05,.25));else if(Math.random()<.62)this.pose(pick(['offer','open','chop',this.stand?'open':'steeple']),pick([s,s,'LR']),rnd(1,2),rnd(1.5,2.1))}
 idle(){ // what people do when they think nobody is watching
  const r=Math.random();
  if(this.stand){if(r<.14){this.pose('ear','R',rnd(2,3.6),1.5);this.look(V(this.at.x*1.6,1.6,1),2.5)}else if(r<.26)this.pose('cuff','LR',rnd(1.6,2.6),1.3);else if(r<.34)this.pose('tie','R',1.8,1.3);else if(r<.5)this.pose('side','LR',rnd(5,10),.8);else if(r<.6)this.pose('back','LR',rnd(6,12),.9);else this.pose('clasp','LR',rnd(6,14),.9);this.sway.to=rnd(-1,1);return}
  if(this.working||r<.3)this.pose('type','LR',rnd(4,9),1.4);else if(r<.45)this.pose('chin','R',rnd(3,7),1.1);else if(r<.6)this.pose('fold','LR',rnd(5,10),1);else if(r<.68)this.pose('steeple','LR',rnd(3,6),1);else if(r<.78)this.pose('lap','LR',rnd(4,8),.9);else this.pose(pick(['rest','wide']),pick(['L','R','LR']),rnd(4,9),.9)}
 turnK(k,axis,ang){const b=this.B[k];if(b&&b.parent)this.turn(b,axis,ang)}
 update(dt,t,world){
  this.t=t;if((this.fr||0)%20===0)this.keepHead();const B=this.B,S=this.say,X=a2.set(1,0,0).applyQuaternion(this.root.quaternion).clone(),Y=V(0,1,0),Z=V(0,0,1).applyQuaternion(this.root.quaternion),n=k=>noise(t*(.82+this.n*.03),this.seed+k);
  for(const k of ['Spine','Spine1','Spine2','Neck','Head','Jaw','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftEye','RightEye'])if(B[k]&&this.rest[k])B[k].quaternion.copy(this.rest[k]);
  // posture drifts and resets like a person in a chair, never a loop
  if(t>this.nextPose){this.nextPose=t+rnd(4.5,12);this.lean.to=this.stand?rnd(-.02,.03):S?rnd(.1,.2):pick([.05,.09,.16,-.07]);this.side.to=rnd(-.07,.07);this.slump.to=rnd(0,.07);this.tilt.to=rnd(-.1,.1);if(this.stand)this.sway.to=rnd(-1,1)}
  if(t>this.nextMove&&!S){this.nextMove=t+rnd(3.6,9.5);if(Object.values(this.hand).every(h=>h.until<t))this.idle()}
  for(const s of ['L','R'])if(this.hand[s].until<t&&S&&this.hand[s].name!=='rest'&&this.hand[s].name!=='clasp')this.pose(this.home,s,rnd(.35,1.1),1.15);
  this.breath+=dt*(S?MOTION.breathSpeak:MOTION.breathIdle)*this.breathHz*(.94+.12*Math.sin(t*.11+this.seed));
  const br=Math.sin(this.breath)*.76+Math.sin(this.breath*.49+this.seed)*.24,sw=this.sway.step(dt);
  // where to look: eyes first, then the head, then the chest
  let tg=world.lookAt(this);if(t>this.nextGaze){this.nextGaze=t+(S?rnd(1.1,3):rnd(1.8,5.6));const r=Math.random();if(S?r<.34:r<.28)this.look(this.at.clone().add(a3.set(rnd(-.9,.9),this.stand?rnd(.9,1.7):rnd(.75,1.5),0)).addScaledVector(Z,rnd(.7,1.6)).clone(),S?rnd(.35,.95):rnd(.65,1.8));else if(!S&&r<.52)this.look(world.someone(this),rnd(.8,2.1));else if(r<.68)this.look(world.camera,rnd(.8,1.9))}
  if(this.aside){if(t>this.asideEnd)this.aside=null;else tg=this.aside.isVector3?this.aside:(this.aside.headPos||tg)}this.gaze=tg&&tg.isVector3?tg:world.camera;
  this.twist.step(dt);this.lean.step(dt);this.side.step(dt);this.slump.step(dt);
  if(B.Hips){B.Hips.position.y=(this.stand?this.hipY-.012-Math.abs(sw)*.008:.535)+br*MOTION.breathHip;B.Hips.position.z=this.hipZ;B.Hips.position.x=this.stand?sw*.032:this.side.x*MOTION.weight+n(7)*.006}this.root.updateMatrixWorld(true);
  const ln=this.lean.x+n(1)*.014,sd=this.side.x+n(2)*.014-(this.stand?sw*.045:0);
  this.turnK('Spine',X,ln*.55);this.turnK('Spine',Z,sd*.6);this.turnK('Spine1',X,ln*.3+this.slump.x*.5+br*MOTION.breathSpine);this.turnK('Spine1',Y,this.twist.x*.5);this.turnK('Spine2',X,this.slump.x*.5-br*MOTION.breathChest+ln*.1);this.turnK('Spine2',Y,this.twist.x*.5);this.turnK('Spine2',Z,-sd*.25);
  const shr=this.shr.step(dt)*.16+br*MOTION.breathShoulder;this.turnK('LeftShoulder',Z,shr);this.turnK('RightShoulder',Z,-shr);
  (B.Head||this.root).getWorldPosition(this.headPos??=V());this.headPos.y+=.08;
  const d=a4.copy(this.gaze).sub(this.headPos).applyQuaternion(q1.copy(this.root.quaternion).invert());let yaw=clamp(Math.atan2(d.x,d.z),-1.75,1.75),pit=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-.75,.6);
  this.twist.to=clamp(yaw*.32,-.44,.44);const jump=Math.abs(yaw-(this.ly??yaw))+Math.abs(pit-(this.lp??pit));if(jump>.26&&Math.random()<.72)this.nextBlink=Math.min(this.nextBlink,t+.04);this.ly=yaw;this.lp=pit;
  const rest=yaw-this.twist.x;this.hy.to=rest*.8;this.hp.to=pit*.74;const hy=this.hy.step(dt)+n(3)*MOTION.headMicro+this.shake.step(dt)*.9,hp=this.hp.step(dt)+n(4)*MOTION.headMicro*.8-this.nod.step(dt)*1.3,tl=this.tilt.step(dt)+n(5)*.018+(S?.ask?.05:0);
  for(const [k,w] of [['Neck',.45],['Head',.55]]){const b=B[k];if(!b)continue;this.turn(b,Y,hy*w);a3.copy(X).applyAxisAngle(Y,this.twist.x+hy*w);this.turn(b,a3.clone(),-(hp+ln*.75+this.slump.x*.6)*w);this.turn(b,Z,tl*w)}
  if(t>(this.sac??0)){this.sac=t+rnd(MOTION.saccadeMin,MOTION.saccadeMax);this.sx=rnd(-.04,.04);this.sy=rnd(-.024,.024)}
  this.ey.to=clamp(rest-hy+this.sx,-.55,.55);this.ep.to=clamp(pit-hp+this.sy,-.4,.35);const ey=this.ey.step(dt)/.55,ep=this.ep.step(dt)/.42;
  if(!this.M.eyeLookInLeft){this.turnK('LeftEye',Y,ey*.45);this.turnK('RightEye',Y,ey*.45);this.turnK('LeftEye',X,-ep*.35);this.turnK('RightEye',X,-ep*.35)}
  // legs
  for(const [w,s] of [['Left',1],['Right',-1]]){const U=B[w+'UpLeg'],K=B[w+'Leg'],F=B[w+'Foot'],To=B[w+'ToeBase'];if(!U||!K||!F)continue;
   if(this.stand){const f=this.root.localToWorld(V(s*.135,.095,-.01+s*.02));this.reach(U,K,F,f,Z.clone().addScaledVector(X,s*.25));if(To)this.aim(F,To,Z.clone().addScaledVector(X,s*.28).addScaledVector(Y,-.5))}
   else{this.aim(U,K,Z.clone().addScaledVector(X,s*(.14+.02*n(6+s))).addScaledVector(Y,-.1));this.aim(K,F,Y.clone().multiplyScalar(-1).addScaledVector(Z,s>0?.1:-.06));if(To)this.aim(F,To,Z.clone().addScaledVector(Y,-.5))}}
  // arms and hands
  const hit=V(),f=V(),nn=V();for(const [s,w,g] of [['L','Left',1],['R','Right',-1]]){if(!B[w+'Arm']||!B[w+'ForeArm']||!B[w+'Hand'])continue;const h=this.hand[s],free=h.name!=='rest'&&h.name!=='wide'&&h.name!=='fold'&&h.name!=='type';
   if(h.name==='chin'){this.root.worldToLocal(a3.copy(this.headPos));h.pos.to(a3.set(g*.045,a3.y-.235,a3.z+.115))}h.pos.step(dt,hit);h.f.step(dt,f).normalize();h.n.step(dt,nn).normalize();hit.x+=n(8+g)*MOTION.idleHand;hit.y+=n(10+g)*MOTION.idleHand+br*.004;if(free){if(this.stand)hit.x+=sw*.03}
   const typing=h.name==='type';if(typing){hit.y+=Math.abs(Math.sin(t*7+g+this.seed))*.005;hit.x+=Math.sin(t*1.7+g+this.n)*.012}
   if(!this.stand)hit.y=Math.max(hit.y,.6+.195*clamp((hit.z-.24)/.07,0,1));else if(hit.y<1.4){const e=(hit.z-.02)/.145;if(e*e<1)hit.x=g*Math.max(g*hit.x,.25*Math.sqrt(1-e*e)*clamp((1.4-hit.y)/.1,0,1))}
   this.reach(B[w+'Arm'],B[w+'ForeArm'],B[w+'Hand'],this.root.localToWorld(hit),X.clone().multiplyScalar(g*(h.name==='ear'?.9:.62)).addScaledVector(Y,-.8).addScaledVector(Z,-.35));
   if(B[w+'HandMiddle1']&&B[w+'HandIndex1']&&B[w+'HandPinky1'])this.orient(s,f.applyQuaternion(this.root.quaternion).clone(),nn.applyQuaternion(this.root.quaternion).clone());
   const c=clamp(h.c.step(dt),0,.72),ix=clamp(h.i.step(dt),0,.8);for(const k of this.curl[s]){let v=(k.k==='Index'?ix:c*(k.k==='Pinky'?1.08:k.k==='Ring'?1.03:1))*(k.i===1?.7:k.i===2?.92:.58)+n(k.ph)*.02;if(typing&&k.i===1)v+=Math.max(0,Math.sin(t*(9+k.ph)+k.ph*5))*.22;if(k.k==='Thumb')v=c*.28;k.b.quaternion.copy(k.r).multiply(q1.setFromAxisAngle(k.ax,clamp(v,0,1.05)))}}
  // face
  if(t>this.nextBlink){this.blinkT=0;const dbl=Math.random()<MOTION.doubleBlink;this.blinkDur=MOTION.blinkClose+MOTION.blinkHold+MOTION.blinkOpen+(dbl?.2:0);this.nextBlink=t+(dbl?rnd(.34,.48):rnd(MOTION.blinkGapMin,MOTION.blinkGapMax))}
  this.blinkT+=dt;const bt=this.blinkT,c0=MOTION.blinkClose,h0=c0+MOTION.blinkHold,o0=h0+MOTION.blinkOpen;
  let bl=bt<c0?smooth(bt/c0):bt<h0?1:bt<o0?1-smooth((bt-h0)/MOTION.blinkOpen):0;
  if(this.blinkDur>.4&&bt>o0+.04){const u=bt-(o0+.04);bl=u<c0?smooth(u/c0):u<c0+MOTION.blinkHold?1:u<c0+MOTION.blinkHold+MOTION.blinkOpen?1-smooth((u-c0-MOTION.blinkHold)/MOTION.blinkOpen):0}
  const sm=this.smile.step(dt)+n(20)*.04,bw=this.brow.step(dt)+n(21)*.06,fr=this.frown.step(dt)+Math.max(0,n(22))*.07,sq=this.squint.step(dt);
  const set=(k,v)=>{const names=MORPH_ALIAS[k]||[k];for(const name of names){const a=this.M[name];if(a){for(const [arr,i] of a)arr[i]=v;return}}};const lidL=clamp(bl+Math.max(0,-ep)*.32,0,1),lidR=clamp(bl*.97+Math.max(0,-ep)*.3,0,1);
  set('eyeBlinkLeft',lidL);set('eyeBlinkRight',lidR);set('eyeLookOutLeft',Math.max(0,ey));set('eyeLookInRight',Math.max(0,ey));set('eyeLookInLeft',Math.max(0,-ey));set('eyeLookOutRight',Math.max(0,-ey));
  for(const s of ['Left','Right']){set('eyeLookUp'+s,Math.max(0,ep));set('eyeLookDown'+s,Math.max(0,-ep));set('mouthSmile'+s,clamp(sm*(s==='Left'?1:.86),0,1));set('cheekSquint'+s,clamp(sm*.5,0,1));set('browDown'+s,clamp(fr,0,1));set('browOuterUp'+s,clamp(bw*.6*(s==='Left'?1:.8),0,1));set('eyeSquint'+s,clamp(sm*.25+sq+fr*.3,0,1));set('eyeWide'+s,clamp(bw*.3,0,.5))}
  set('browInnerUp',clamp(bw*.7,0,1));
  const now=S?S.clock():-1,want={};if(S){for(const v of S.vis){const t0=v.t-MOTION.lipAttack,t1=v.t+v.d+MOTION.lipRelease;if(now>t0&&now<t1){const inn=smooth((now-t0)/MOTION.lipAttack),out=smooth((t1-now)/MOTION.lipRelease);want[v.v]=Math.max(want[v.v]||0,Math.min(inn,out)*v.a)}}
   while(S.words[this.saidIdx]&&S.words[this.saidIdx].t<=now+.12){const w=S.words[this.saidIdx++];this.word(w.w,w.strong)}}
  const lip=1-Math.exp(-dt*MOTION.lipHz);let open=0,sum=0;for(const k of ['aa','E','I','O','U','PP','SS','TH','DD','FF','kk','nn','RR','CH']){const c=this.vis[k]||0,v=c+((want[k]||0)-c)*lip;this.vis[k]=v;sum+=v}
  const scale=sum>1.15?1.15/sum:1;for(const k of ['aa','E','I','O','U','PP','SS','TH','DD','FF','kk','nn','RR','CH']){const v=this.vis[k]*scale;set('viseme_'+k,v*.88);open+=v*({aa:.34,O:.22,E:.16,I:.1,U:.1}[k]||.03)}
  const jaw=clamp(open*.62,0,MOTION.jawMax);set('jawOpen',jaw);if(!S&&open<.03)set('mouthClose',.12);this.turnK('Jaw',X,jaw*.55);
  for(const m of this.mouth||[])m.visible=!!S||open>.02;this.fr=(this.fr||0)+1;if(!S&&bl===0&&this.blinkT>.32&&(this.fr+this.n)%2)return;
  for(const f of this.skin||[]){if(f.mesh.visible===false&&!S)continue;let ch=false;for(let i=0;i<f.val.length;i++)if(Math.abs(f.val[i]-f.old[i])>.004){ch=true;break}if(!ch)continue;const o=f.at.array;o.set(f.base);for(let i=0;i<f.val.length;i++){const v=f.old[i]=f.val[i];if(v<.004)continue;const [ix,dl]=f.sets[i];for(let j=0,k=0;j<ix.length;j++,k+=3){const q=ix[j];o[q]+=dl[k]*v;o[q+1]+=dl[k+1]*v;o[q+2]+=dl[k+2]*v}}f.at.needsUpdate=true}

 }
}
