import {animate} from './source/scene.js';
window.council=()=>state;const $=s=>document.getElementById(s), state={active:new Set(),speaker:'',power:()=>0}, ids=['chatgpt','gemini','claude','grok','muse'],names=['ChatGPT','Gemini','Claude','Grok','Muse','Display','Relay'],colors=['#68dfff','#ffa34d','#ff8041','#eef5ff','#cb95ff','#ffca70','#ffca70'],all=[...ids,'director','boss'],name=id=>names[all.indexOf(id)]||'Council';
let seat='',live=false,mute=false,playing,serial=0,ctx,controller,feed=null,result='',history=JSON.parse(localStorage.council||'[]'),lines={},timer,screen='home',status={};
function el(tag,text,parent,cl=''){let e=document.createElement(tag);e.textContent=text;e.className=cl;parent.append(e);return e}
function btn(p,t,f){let e=el('button',t,p);e.onclick=f;return e}
function panel(t,chat=false){$('drawer').hidden=false;$('drawer').classList.toggle('chat',chat);$('heading').textContent=t;$('content').replaceChildren();return $('content')}
function note(t){$('notice').hidden=false;$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,4500)}
let voicing=false;function stop(){serial++;voicing=false;try{playing?.stop()}catch{}playing=null;state.speaker='';state.quiet?.();$('subtitle').hidden=true;document.querySelectorAll('.talk').forEach(e=>e.classList.remove('talk'))}
const brief=(t,n=300)=>{t=t.replace(/[*#_`>]/g,'').replace(/\s+/g,' ').trim();if(t.length<=n)return t;const c=t.slice(0,n),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('? '),c.lastIndexOf('! '));return i>40?c.slice(0,i+1):c.slice(0,c.lastIndexOf(' '))+'.'};
async function sound(id,t,key){ctx??=new AudioContext();const r=key?await fetch('./sound/'+key+'.wav'):await api('voice',{speaker:id,text:t});return ctx.decodeAudioData(await r.arrayBuffer())}
async function speak(id,t,key,o={}){
 stop();let n=serial;t=brief(t);if(!t)return;voicing=true;
 try{ctx??=new AudioContext();await ctx.resume();const buf=o.buffer||await sound(id,t,key);if(n!==serial)return;
 const sub=$('subtitle');sub.replaceChildren();el('strong',name(id),sub);sub.append(t);sub.hidden=false;
 const src=playing=ctx.createBufferSource(),vol=ctx.createGain();src.buffer=buf;vol.gain.value=mute?0:1;src.connect(vol).connect(ctx.destination);
 const start=ctx.currentTime+.18,late=ctx.outputLatency||0;state.speaker=id;$('s'+id).classList.add('talk');state.talk?.(id,t,buf,()=>ctx.currentTime-start-late,o.to,o.mood);
 await new Promise(r=>{src.onended=r;src.start(start)})
 }catch{if(n===serial)note('Voice unavailable. Read the conversation.')}if(serial===n)stop()
}
async function clip(k){if(lines[k])await speak(...lines[k],k)}
async function api(){throw Error('This online copy is for looking and editing. Live answers run on the owner\'s laptop.')}
fetch('./art/lines.json').then(r=>r.json()).then(v=>lines=v);
let logos=[];
for(const [i,id] of all.entries()){
 const [x,y,w,h]=[[15,30,19,36],[31,30,14,25],[50,29,12,20],[71,30,14,25],[86,30,18,36],[29,12,8,18],[70,11,8,18]][i];
 const b=btn($('spots'),'',()=>i===5?tv():i===6?relay():select(id));b.id='s'+id;b.className='seat '+(i>=5?'manager':'');let icon='./art/'+(id==='chatgpt'?'openai':id)+'.svg';b.style.cssText='left:'+(x-w/2)+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--c:'+colors[i]+';--icon:url('+icon+')';let l=el('span',names[i],b,'tag');if(i<5){l.prepend(document.createElement('i'));let img=new Image();img.src=icon;logos.push(img)}
}
function select(id){chat++;busyTalk=false;seat=id;state.focus=id;$('target').textContent=name(id)+(id?'  ×':'  ▾');$('prompt').placeholder=id?'Private message…':'Give the council a task…';$('drawer').hidden=true;for(let a of ids)$('s'+a).classList.toggle('on',a===id);$('prompt').focus();if(id)clip(['chatgpt','privateGemini','privateClaude','privateGrok','privateMuse'][ids.indexOf(id)]);else stop()}
$('target').onclick=()=>{if(seat)return select('');let p=panel('Choose a desk');ids.forEach(id=>btn(p,name(id)+' • Private',()=>select(id)).className='wide')};
const g=$('map').getContext('2d');function draw(){
 const t=performance.now()/1400;g.fillStyle='#050f18';g.fillRect(0,0,1400,686);if(feed&&screen==='feed'&&feed.readyState>=2){g.drawImage(feed,0,0,1400,686);return}
 let points=Array.from({length:140},(_,i)=>[700+680*Math.sin(i*54+t*.038),340+330*Math.cos(i*19.3+t*.05)]);
 for(let [x,y] of points){g.fillStyle='#bbdcef99';g.fillRect(x,y,2,2);g.strokeStyle='#75cfff20';g.beginPath();for(let [a,b] of points)if((a-x)**2+(b-y)**2<18000){g.moveTo(x,y);g.lineTo(a,b)}g.stroke()}
 g.textAlign='center';g.fillStyle='#ffd391';g.shadowColor='#f09638';g.shadowBlur=16;g.font='68px Cinzel,Georgia';
 const msg=screen==='result'?result:!seat?$('prompt').value:'';
 if(msg){g.fillText(screen==='result'?'Project':'Brief',700,135);g.font='36px Manrope';g.shadowBlur=0;g.fillStyle='white';(msg.match(/.{1,55}/g)||[]).slice(0,7).forEach((s,i)=>g.fillText(s,700,225+i*52,1170));return}
 g.fillText('AI COUNCIL',700,503);g.shadowBlur=0;
 logos.forEach((img,i)=>{let x=175+i*262,y=145+Math.abs(2-i)*65;let c=colors[i];let f=g.createRadialGradient(x,y,5,x,y,118);f.addColorStop(0,c+'80');f.addColorStop(1,c+'00');g.fillStyle=f;g.fillRect(x-120,y-120,240,240);g.strokeStyle=c;g.beginPath();g.arc(x,y,62+3*Math.sin(t*3+i),0,7);g.stroke();g.fillStyle=c;g.font='31px Manrope';g.fillText(names[i],x,y+110);if(img.naturalWidth){g.filter='brightness(0) invert(1)';g.drawImage(img,x-37,y-37,74,74);g.filter='none'}})}
setInterval(draw,250);animate(state).catch(e=>{console.error(e);note('3D motion unavailable. Room controls are still active.')});
$('close').onclick=()=>$('drawer').hidden=true;
$('sound').textContent='♫';$('sound').onclick=()=>{mute=!mute;stop();$('sound').textContent=mute?'×':'♫';note(mute?'Voices off':'Voices on')};
$('show').textContent='▣';$('settings').textContent='⚙';$('journal').textContent='☷';$('expand').textContent='⛶';$('send').textContent='➜';
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
// The room talks about what is really happening: the AI's own note first, then the others react.
let room=false,chat=0,seen=localStorage.councilSeen||'',plugs={},turn=0,lastChat=0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const news=async()=>{const n=await (await api('news',{})).json();plugs=n.plugs;return n};
function script(text,first){const out=[];let prev=first;for(const l of text.split('\n')){const m=/^\W*(ChatGPT|Gemini|Claude|Grok|Muse)\W*\|\s*(\w+)\s*\|\s*(.+)$/i.exec(l);if(!m)continue;const id=ids[names.findIndex(x=>x.toLowerCase()===m[1].toLowerCase())],t=m[3].replace(/^["“]|["”]$/g,'').trim();if(!id||id===prev||t.length<4||t.length>240)continue;out.push({id,mood:/happy|amused|pleased/i.test(m[2])?'happy':/serious|worried|firm/i.test(m[2])?'serious':'calm',t});prev=id}return out.slice(0,6)}
async function play(list,mine){let at=serial,next=list[0]&&sound(list[0].id,brief(list[0].t)).catch(()=>null);for(let i=0;i<list.length;i++){const l=list[i],buf=await next;if(mine!==chat||controller||seat||serial!==at)return false;next=list[i+1]&&sound(list[i+1].id,brief(list[i+1].t)).catch(()=>null);const named=ids.find(x=>x!==l.id&&new RegExp('\\b'+name(x)+'\\b','i').test(l.t)),to=named||list[i+1]?.id||list[i-1]?.id;add(name(l.id)+(l.real?'':' / local'),l.t,'',true);await speak(l.id,l.t,null,{buffer:buf,to,mood:l.mood});if(serial!==at+2)return false;at=serial;await wait(l.t.endsWith('?')?rand(160,420):rand(260,760))}}
const rand=(a,b)=>a+Math.random()*(b-a);
let brain=Promise.resolve(),ready=null,busyTalk=false,side=null;
// prepares one exchange: a real note, then reactions written on this PC
function prepare(n,it){const o=ids.filter(x=>x!==it?.seat).sort(()=>Math.random()-.5),who={chatgpt:'ChatGPT (builder, upbeat)',gemini:'Gemini (checks details)',claude:'Claude (calm planner)',grok:'Grok (blunt, funny)',muse:'Muse (cares how it feels)'};
  const text='Coworkers chat at a table. '+(it?name(it.seat)+' just said: "'+it.text.slice(0,170)+'"':'Their open job: "'+(n.todo[0]||'').slice(0,150)+'"')+'\n'+(n.todo.length?'Still to do: '+n.todo[turn%n.todo.length].slice(0,110)+'\n':'')+'Write 4 short spoken replies: '+who[o[0]]+', then '+who[o[1]]+', then '+name(o[0])+' again, then '+name(o[2])+', who asks the boss, one question. Each answers the one before, like friends talking: "Wait, did anyone test it?" "Yeah, but that\'s not the point." One disagrees. Only talk; nobody says they did or will do a job. Invent no facts.\nNo intro. Format: Name | mood | words';
  const p={it,lines:[],done:false,wake:()=>{}};let buf='';const job=brain.catch(()=>{}).then(()=>controller?'':ask({engine:'local',text,tokens:150,side:true},(side=new AbortController()).signal,{set textContent(v){buf=v;const c=v.lastIndexOf('\n');if(c>0){p.lines=script(v.slice(0,c),it?.seat);p.wake()}},get textContent(){return buf}}));
  brain=job.then(r=>{if(r){p.lines=script(r,it?.seat);if(p.lines.length>1&&!p.used)localStorage.councilNext=JSON.stringify({it,lines:p.lines})}}).catch(()=>{}).finally(()=>{p.done=true;p.wake()});return p}
const choose=n=>n.items[turn++%Math.max(1,Math.min(6,n.items.length))];
async function converse(fresh){if(controller||seat||busyTalk&&!fresh)return;const mine=++chat;busyTalk=true;try{const n=await news();if(!n.items.length&&!n.todo.length)return note('Nothing has been written in the shared notes yet.');
  let kept=null;try{kept=JSON.parse(localStorage.councilNext||'null')}catch{}delete localStorage.councilNext;const p=!fresh&&(ready||kept&&{...kept,done:true})||prepare(n,fresh||choose(n));ready=null;p.used=true;const it=p.it;
  if(it&&await play([{id:it.seat,real:true,mood:it.kind==='mistake'?'serious':'calm',t:brief((it.kind==='mistake'?'I learned this one the hard way. ':'')+it.text[0].toUpperCase()+it.text.slice(1),210)}],mine)===false)return;const at=serial;
  if(!p.done&&room)note('The others are thinking…');while(!p.done){if(mine!==chat||controller)return;await new Promise(r=>p.wake=r)}if(serial!==at||seat||await play(p.lines,mine)===false)return;if(room&&mine===chat)ready=prepare(n,choose(n))
 }catch(e){if(mine===chat&&room)note(e.message)}finally{if(mine===chat){busyTalk=false;lastChat=Date.now()}}}
$('tour').onclick=async()=>{if(room){room=false;$('tour').textContent='Hear the room';return stop()}room=true;$('tour').textContent='Quiet the room';note('Recorded sample lines');for(const k of ['welcome','dino','gemini','grok','muse','claude','director']){const n=serial;await clip(k);if(!room||serial!==n+2)break;await wait(rand(250,700))}room=false;$('tour').textContent='Hear the room'};
function add(who,text,scope=seat,bg=false){history.push({who,text,scope,bg,time:new Date().toLocaleString()});if(bg){let k=history.filter(m=>m.bg).length-200;if(k>0)history=history.filter(m=>!m.bg||k--<=0)}try{localStorage.council=JSON.stringify(history)}catch{note('Local history is full.')}return text}
function log(){let p=panel(seat?name(seat):'Conversation',true);for(let m of history.filter(m=>m.scope===seat)){el('strong',m.who,p);el('div',m.text,p,'text')}if(!p.children.length)el('p','Your messages will appear here.',p);p.scrollTop=p.scrollHeight;return p}
$('log').onclick=log;$('journal').onclick=()=>{let p=panel('History');for(let m of [...history].reverse()){el('small',m.time+' / '+(m.scope?name(m.scope):'Table'),p);btn(p,m.who+' — '+m.text.slice(0,65),()=>{select(m.scope);log()}).className='wide'}if(!history.length)el('p','No saved conversations yet.',p)};
function relay(){let p=panel('Voice relay');el('p','Read your brief aloud or send it to the whole table.',p);let b=el('textarea','',p);b.value=$('prompt').value;btn(p,'Read aloud',()=>speak('boss',b.value));btn(p,'Give to table',()=>{select('');$('prompt').value=b.value;run()});clip('boss')}
function review(jobs){return new Promise(resolve=>{let d=$('review');$('exact').replaceChildren();for(let j of jobs){el('strong',j.engine,$('exact'));el('pre',j.text,$('exact'))}$('recipients').textContent='Uses your signed-in plans.';$('confirm').onclick=()=>d.close('ok');$('cancel').onclick=()=>d.close('no');d.returnValue='';d.onclose=()=>resolve(d.returnValue==='ok');d.showModal()})}
async function ask(j,signal,display){for(let i=0;;i++)try{return await askOnce(j,signal,display)}catch(e){if(i>14||signal.aborted||!/busy/.test(e.message)||j.side)throw e;await new Promise(r=>setTimeout(r,1000))}}
async function askOnce(j,signal,display){let r=await api('ask',{...j,approved:true,request:crypto.randomUUID()},signal),buf='',d=new TextDecoder();for await(let chunk of r.body){buf+=d.decode(chunk,{stream:true});let a=buf.split('\n');buf=a.pop();for(let l of a){let e=JSON.parse(l);if(e.type==='error')throw Error(e.text);if(e.type==='answer')return e.text;if(e.type==='delta')display.textContent+=e.text}}throw Error('Connection ended.')}
function settings(){let p=panel('Connections');el('p','On this PC uses Gemma to play all five roles. Live uses your signed-in accounts after review.',p);btn(p,'On this PC',()=>mode(false));btn(p,'Live accounts',()=>mode(true));for(let id of ids){let key=id==='chatgpt'?'codex':id;el('h3',name(id)+(id==='chatgpt'?' via Codex':'')+(plugs[id]?' • Notes plugged in ('+plugs[id].from+', '+plugs[id].at+')':' • No notes yet')+(status[key]?' • Signed in':' • Manual relay'),p);if(!status[key]){let url={gemini:'https://gemini.google.com/app',muse:'https://muse.ai',grok:'https://grok.com',claude:'https://claude.ai',chatgpt:'https://chatgpt.com'}[id];btn(p,'Copy brief & open',async()=>{await navigator.clipboard.writeText($('prompt').value);window.open(url,'_blank','noopener')});let b=el('textarea','',p);b.placeholder='Paste a reply';btn(p,'Add reply',()=>{if(b.value){add(name(id)+' (pasted)',b.value);speak(id,b.value.slice(0,180));log()}})}}}
function mode(v){live=v;$('mode').textContent=v?'Live accounts':'On this PC';$('drawer').hidden=true;note(v?'Live • Codex and Claude':'Gemma plays all five seats locally')}
$('settings').onclick=$('mode').onclick=settings;
async function run(){
 const task=$('prompt').value.trim();if(!task)return;if(controller)return note('Still working on your last message. Press Stop to send this one.');chat++;busyTalk=false;ready=null;side?.abort();stop();let scope=seat,remote=live,signal=(controller=new AbortController()).signal;
 $('stop').hidden=false;let p=log();const line=el('p','Preparing your brief…',p);
 try{
 let team=scope?[scope]:remote?['chatgpt','claude']:ids;
 if(remote&&scope&&!['chatgpt','claude'].includes(scope)){settings();note('Use this desk’s manual relay.');return}
 let context=history.filter(m=>m.scope===scope&&!m.bg).slice(-4).map(m=>m.who+' '+m.text.slice(-430)).join('\n');
 const job=(id,text)=>({engine:remote?id==='chatgpt'?'codex':'claude':'local',text:'I’m relaying a message from the boss. '+text+'\nPrevious conversation:\n'+context+'\nRequest: '+task,tokens:700});
 const role='ChatGPT builds, Gemini researches, Claude plans, Grok challenges, Muse designs.';
 let lead=scope,briefs=[];
 if(!scope){
 let jobs=(remote?team:['claude']).map(id=>job(id,remote?'As '+name(id)+', nominate ChatGPT or Claude to lead and give your approach in one sentence. Start with their name.':'Roleplay this team. '+role+' They talk like real coworkers: contractions, short reactions, real opinions. Each responds to the last in one short line and nominates the best leader. Format exactly five lines: speaker | nominated name | spoken sentence. No title.'));
 if(remote&&!await review(jobs))return;
 $('prompt').value='';add('You',task,scope);clip('agree');line.textContent='The table is deciding…';team.forEach(id=>state.active.add(id));
 let votes=await Promise.all(jobs.map(j=>ask(j,signal,el('pre','',p))));
 let rows=team.map((id,i)=>{let words=remote?votes[i]:votes[0].split('\n').filter(x=>x.includes('|'))[i]||'';let parts=words.split('|');let vote=team.find(x=>(parts[1]||words.slice(0,20)).toLowerCase().includes(x))||id;let phrase=parts.at(-1).trim();if(phrase){briefs.push(name(id)+': '+phrase);add(name(id)+(remote?'':' / local'),phrase,scope)}return {id,vote,fit:[/code|build|app|game/i,/research|search/i,/plan|write/i,/review|risk/i,/design|art/i][ids.indexOf(id)].test(task)?5:1,partner:team.find(x=>x!==id)}});
 lead=(await (await api('choose',{rows})).json()).lead;state.active.clear();p=log();el('strong',name(lead)+' takes the lead',p);p.scrollTop=p.scrollHeight;
 (async()=>{for(let b of briefs){if(signal.aborted)return;let i=ids.find(x=>b.startsWith(name(x)));let n=serial;await speak(i,b.split(': ').slice(1).join(': '),null,{to:i===lead?ids.find(x=>x!==i):lead});if(serial!==n+2)break}})()
 }
 let j=job(lead,(scope?'Answer this private request directly.':'Act as '+name(lead)+'. Use your team’s discussion and deliver the finished work.\n'+briefs.join('\n'))+' Keep it concise. Never claim external actions.');if(remote&&!await review([j]))return;
 if(scope){$('prompt').value='';add('You',task,scope)}state.active.add(lead);p=log();el('strong',name(lead)+' is working…',p);let out=el('pre','',p);p.scrollTop=p.scrollHeight;let answer=await ask(j,signal,out);add(name(lead)+(remote?'':' / local'),answer,scope);if(!scope){result=answer;screen='result'}if(seat===scope){log();speak(lead,answer)}note(scope?'Private reply ready':'Project ready on the wall')
 }catch(e){if(seat===scope&&!$('prompt').value)$('prompt').value=task;note(signal.aborted?'Stopped':e.message)}finally{state.active.clear();controller=null;$('stop').hidden=true;line.remove()}
}
$('stop').onclick=()=>{controller?.abort();stop()};$('send').onclick=run;$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}};
function tv(channel='Output'){
 $('cinema').hidden=false;let p=$('screen');p.replaceChildren();let c=$('channels');c.replaceChildren();for(let k of ['Output','My screen','Desks','Room'])btn(c,k,()=>tv(k));
 if(channel==='Room'){screen='home';$('cinema').hidden=true;return}
 if(channel==='My screen'){if(feed){screen='feed';p.append(feed);btn(c,'Stop sharing',()=>{feed.srcObject.getTracks().forEach(t=>t.stop());feed=null;tv('Room')})}else{el('p','Visible here only. No screen data goes to AI providers.',p);btn(p,'Choose window',async()=>{try{let stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});feed=document.createElement('video');feed.autoplay=true;feed.muted=true;feed.srcObject=stream;stream.getVideoTracks()[0].onended=()=>{feed=null;screen='home'};tv(channel)}catch{note('Screen sharing cancelled')}})}return}
 if(channel==='Desks'){let grid=el('div','',p,'grid');for(let id of ids){let d=el('div','',grid,'cell');el('strong',name(id),d);el('p',state.active.has(id)?'Working…':history.filter(m=>!m.scope&&m.who.startsWith(name(id))).at(-1)?.text||'Standing by',d);btn(d,'Attach window',async()=>{try{let v=el('video','',d);v.muted=v.autoplay=true;v.srcObject=await navigator.mediaDevices.getDisplayMedia({video:true});v.onclick=()=>v.requestFullscreen();btn(d,'Stop camera',()=>v.srcObject.getTracks().forEach(t=>t.stop()))}catch{note('No window selected')}})}return}
 screen='result';el('pre',result||'Your next team result will appear here.',p);btn(c,'Open project',()=>input.click());if(result)btn(c,'Save text',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([result]));a.download='Council.txt';a.click()})}
const input=document.createElement('input');input.type='file';input.accept='image/*,video/*,.txt,.md';input.onchange=async()=>{let f=input.files[0];if(!f)return;let p=$('screen');p.replaceChildren();if(f.type.startsWith('image')||f.type.startsWith('video')){let v=el(f.type.startsWith('image')?'img':'video','',p);v.src=URL.createObjectURL(f);v.controls=true}else{result=await f.text();tv()}};
$('show').onclick=$('wall').onclick=()=>{tv();clip('director')};$('wide').onclick=()=>$('cinema').requestFullscreen();$('exit').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();$('cinema').hidden=true};
$('mission').onclick=()=>{let p=panel('The first deal');clip('opening');el('p',lines.opening[1],p);for(let [i,k] of ['dealVisual','dealBuild','dealNumbers'].entries()){btn(p,['Muse • Show the design','ChatGPT • Run the demo','Gemini • Prove the numbers'][i],async()=>{await clip(k);p=panel('Network down');clip('dealRisk');el('p',lines.dealRisk[1],p);btn(p,'Wait',()=>clip('dealWait'));btn(p,'Use the offline backup',()=>{result='Deal won\n\n'+lines[k][1]+'\n\nYou kept the meeting alive with a local demonstration. The buyer can try it without a connection.';add('First deal',result,'');$('drawer').hidden=true;tv();clip('dealClose')})}).className='wide'}};
document.onkeydown=e=>{if(e.key==='Escape'){chat++;busyTalk=false;room=false;$('tour').textContent='Hear the room';stop();$('drawer').hidden=true;$('cinema').hidden=true}};
