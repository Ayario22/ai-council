// Turns a spoken line plus its sound into timed words and mouth shapes.
import {LipsyncEn} from 'lipsync';
const en=new LipsyncEn;
export function lips(text,buf){
 const d=buf.getChannelData(0),hop=Math.round(buf.sampleRate*.01),e=[];for(let i=0;i<d.length;i+=hop){let s=0;for(let j=i;j<Math.min(d.length,i+hop);j++)s+=d[j]*d[j];e.push(Math.sqrt(s/hop))}
 const max=Math.max(...e,.001),on=e.map(v=>v>max*.055),pauses=[];let run=0;for(let i=0;i<on.length;i++){if(on[i]){if(run>=11&&i-run>5)pauses.push((i-run/2)/100);run=0}else run++}
 pauses.push(e.length/100-.05);const cum=[0];for(const v of on)cum.push(cum.at(-1)+(v?1:.04));const total=cum.at(-1);let k=0;const at=u=>{const g=u*total;k=0;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;cum[m]<g?lo=m+1:hi=m}return lo/100};
 const list=text.split(/\s+/).filter(Boolean).map(w=>{const r=en.wordsToVisemes(en.preProcessText(w).trim()||'a');const len=r.visemes.length?r.times.at(-1)+r.durations.at(-1):1;return{w,r,len}}),sum=list.reduce((a,x)=>a+x.len+.25,0);let p=0;const words=[],vis=[];
 for(const x of list){const a=at(p/sum),b=at((p+x.len)/sum),i0=Math.floor(a*100),en1=e.slice(i0,Math.max(i0+1,Math.floor(b*100))),pk=Math.max(...en1)/max;words.push({w:x.w,t:a,pk,len:x.w.length});
  x.r.visemes.forEach((v,i)=>{if(v==='sil')return;const t=at((p+x.r.times[i])/sum),t2=at((p+x.r.times[i]+x.r.durations[i])/sum),vol=Math.sqrt((e[Math.floor((t+t2)*50)]||0)/max);vis.push({v,t,d:Math.max(.045,t2-t),a:/PP|FF/.test(v)?1:.35+.65*vol})});p+=x.len+.25}
 const m=words.reduce((a,x)=>a+x.pk,0)/words.length;let lastS=-1;for(const x of words){const s=x.pk>m*1.06&&(x.len>3||/^(i|i'm|you|we|no|yes|not|one)\b/i.test(x.w))&&x.t-lastS>.45;x.strong=s;if(s)lastS=x.t}
 return{words,vis,pauses,length:buf.duration}
}
