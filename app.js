'use strict';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const asDate=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const nice=(s,y)=>asDate(s).toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short',...(y?{year:'numeric'}:{})}).replace(/,/g,'');
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const I=(d,x='')=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`;
const ICON={back:I('<path d="M15 5l-7 7 7 7"/>'),gear:I('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'),star:I('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>'),tick:I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),up:I('<path d="M12 19V6M6 11.5L12 5.5l6 6"/>'),down:I('<path d="M12 5v13M6 12.5l6 6 6-6"/>'),x:I('<path d="M6 6l12 12M18 6L6 18"/>'),
 play:I('<path d="M8 5.500v13l10.5-6.500z" fill="currentColor"/>'),stop:I('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>'),again:I('<path d="M4 11V9.500A3.5 3.5 0 017.5 6H20M16.5 2.5L20 6l-3.5 3.500M20 13v1.5a3.5 3.5 0 01-3.5 3.500H4M7.5 21.5L4 18l3.5-3.5"/>'),
 spk:I('<path d="M4 9.500v5h3.5L12 18.500v-13L7.5 9.500z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 010 6M18.2 6.3a8 8 0 010 11.4"/>'),mute:I('<path d="M4 9.500v5h3.5L12 18.500v-13L7.5 9.500z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>')};

/* ---------- data, kept on this device ---------- */
const KEY='workout-log-data',TIMER='workout-log-timer';
const START=['Bench Press','Incline Bench Press','Dumbbell Bench Press','Overhead Press','Lateral Raise','Triceps Pushdown','*Dips','*Pull-Up','*Chin-up','Lat Pulldown','Barbell Row','Seated Cable Row','Face Pull','Barbell Curl','Hammer Curl','Squat','Leg Press','Romanian Deadlift','Deadlift','Leg Curl','Calf Raise','Cable Crunch','*Hanging Leg Raise'];
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,40)||'x';
const SET={theme:'auto',text:100,sound:'chime',volume:45,buzz:false,auto:false,order:'desc',backup:'',bwcopy:'text'};
function fresh(){const ex={};for(const s of START){const n=s.replace('*','');ex[slug(n)]={name:n,mode:s[0]==='*'?'bw':'kg',note:''}}return{v:1,exercises:ex,workouts:{},routine:{},settings:{...SET}}}
function tidy(d){ // accepts only the shape this app writes
  if(!d||typeof d!=='object'||typeof d.exercises!=='object'||typeof d.workouts!=='object')throw Error('shape');
  const o={v:1,exercises:{},workouts:{},routine:{},settings:{...SET,bwcopy:'formula',...d.settings}},id=/^[a-z0-9]{1,60}$/;
  for(const[k,e]of Object.entries(d.exercises))if(id.test(k)&&e.name)o.exercises[k]={name:String(e.name),mode:['kg','bw','bw2'].includes(e.mode)?e.mode:'kg',note:String(e.note||''),...(e.fav?{fav:true}:{}),...(e.hidden?{hidden:true}:{})};
  for(const[k,w]of Object.entries(d.workouts)){if(!id.test(k)||!/^\d{4}-\d\d-\d\d$/.test(w.date)||!Array.isArray(w.entries))continue;
    o.workouts[k]={date:w.date,at:String(w.at||w.date),active:!!w.active,copied:!!w.copied,note:String(w.note||''),...(w.imported?{imported:true}:{}),entries:w.entries.filter(e=>o.exercises[e.x]).map(e=>({x:e.x,mode:['kg','bw','bw2'].includes(e.mode)?e.mode:'kg',note:String(e.note||''),sets:e.sets.map(s=>({w:String(s.w??''),r:String(s.r??''),f:!!s.f,...(s.d?{d:true}:{})}))}))}}
  for(let i=0;i<7;i++){const r=d.routine?.[i];if(r)o.routine[i]={name:String(r.name||''),ex:(r.ex||[]).filter(x=>o.exercises[x])}}
  return o;
}
let D;
function read(){const t=localStorage.getItem(KEY);if(!t)return fresh();try{return tidy(JSON.parse(t))}catch{localStorage.setItem(KEY+'-damaged',t);return fresh()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch{toast('Couldn’t save. Your phone’s browser storage may be full or turned off.')}}
D=read();
addEventListener('storage',e=>{if(e.key===KEY){D=read();if(!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))render()}});
const P=()=>D.settings;

/* ---------- workout helpers ---------- */
const filled=e=>e.sets.filter(s=>s.r!=='');
const real=w=>w.entries.filter(e=>filled(e).length);
const name=e=>D.exercises[e.x]?.name||e.x;
const list=()=>Object.entries(D.workouts).map(([id,w])=>({id,...w})).sort((a,b)=>(b.date+b.at).localeCompare(a.date+a.at));
const active=()=>list().find(w=>w.active);
const before=id=>{const m=D.workouts[id],k=m.date+m.at;return list().filter(w=>w.id!==id&&w.date+w.at<k)};
const val=w=>parseFloat(w)||0;
function load(mode,w){const n=val(w);if(mode==='kg')return w===''?'No weight':n+' kg';const b=mode==='bw2'?'2×BW':'BW';return n?`${b} ${n<0?'−':'+'} ${Math.abs(n)} kg`:b}
function groups(e){const g=[];for(const s of filled(e)){const l=g[g.length-1];if(l&&val(l.w)===val(s.w)&&(l.w==='')===(s.w===''))l.s.push(s);else g.push({w:s.w,s:[s]})}return g}
const summary=e=>groups(e).map(g=>load(e.mode,g.w)+' × '+g.s.map(s=>s.r+(s.f?'*':'')).join(', '));
function lastTime(x,id){for(const w of before(id)){const e=w.entries.find(e=>e.x===x);if(e&&filled(e).length)return{w,e}}}
function lastWeight(x,id,mode){for(const w of before(id)){const e=w.entries.find(e=>e.x===x&&e.mode===mode),s=e&&filled(e)[0];if(s&&(s.w!==''||mode!=='kg'))return s.w}return''}
/* beat = more weight, or the same weight for more reps, than the same set last time */
function beat(e,i,l){const a=e.sets[i],b=l&&l.e.mode===e.mode&&filled(l.e)[i];if(!a||a.r===''||!b||(e.mode==='kg'&&(a.w===''||b.w==='')))return false;return val(a.w)>val(b.w)||(val(a.w)===val(b.w)&&+a.r>+b.r)}
const ups=(e,id)=>{const l=lastTime(e.x,id);return l?e.sets.filter((s,i)=>beat(e,i,l)).length:0};
const upTag=n=>n?`<span class="tag up">${n} set${n>1?'s':''} up on last time</span>`:'';

/* ---------- export ---------- */
const cellText=t=>{t=String(t||'').replace(/\s+/g,' ').trim().replace(/^[=+\-@]/,'· $&');return t[0]==='"'?'"'+t.replace(/"/g,'""')+'"':t};
/* one spreadsheet row per exercise and weight: date, exercise, weight, reps for sets 1 to 5, exercise note, workout note */
function rows(w){
  const r=[];
  for(const e of real(w)){let first=true;
    for(const g of groups(e))for(let i=0;i<g.s.length;i+=5){
      const n=val(g.w),add=n?(n>0?'+':'')+n:'',bw=P().bwcopy==='formula'?(e.mode==='bw2'?'=BW*2':'=BW'):(e.mode==='bw2'?'2xBW':'BW'),wt=e.mode==='kg'?(g.w===''?'':String(n)):bw+add;
      const reps=g.s.slice(i,i+5).map(s=>s.r+(s.f?'*':''));while(reps.length<5)reps.push('');
      r.push([r.length?'':w.date,name(e),wt,...reps,first?cellText(e.note):'',r.length?'':cellText(w.note)]);first=false}}
  return r;
}
const oldest=ids=>list().filter(w=>ids.includes(w.id)).reverse();
let manual='';
async function clip(text){
  try{await navigator.clipboard.writeText(text);return true}catch{}
  const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok;
}
async function copy(ids){
  const r=oldest(ids).flatMap(rows);if(!r.length)return toast('Nothing logged in that workout yet.');
  const text=r.map(x=>x.join('\t')).join('\n');
  if(await clip(text)){
    for(const i of ids)D.workouts[i].copied=true;save();
    picking=false;manual='';render();
    toast(`${ids.length>1?ids.length+' workouts copied':'Copied'}. Paste into the first empty row of your spreadsheet.`);
  }else{manual=text;render();toast('Your phone blocked the copy. Select the text in the box and copy it.')}
}
function csv(ids){
  const q=v=>{v=String(v);if(/^[=+\-@]/.test(v)&&isNaN(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const kind={kg:'Weight',bw:'Bodyweight + added',bw2:'2x bodyweight + added'},out=[['Date','Exercise','Load type','Weight (kg)','Set','Reps','To failure','Exercise note','Workout note']];
  for(const w of oldest(ids))real(w).forEach((e,j)=>filled(e).forEach((s,i)=>out.push([w.date,name(e),kind[e.mode],s.w===''?(e.mode==='kg'?'':0):val(s.w),i+1,s.r,s.f?'Yes':'No',i?'':e.note,i||j?'':w.note||''])));
  file(`workouts-${iso(new Date())}.csv`,'﻿'+out.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv');
}
function file(n,text,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type}));a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);toast(`Saved ${n} to your downloads.`)}
function backup(){P().backup=iso(new Date());save();file(`workout-log-backup-${P().backup}.json`,JSON.stringify(D),'application/json');render()}
const stale=()=>{const n=list().filter(w=>!w.active&&!w.imported&&w.date>=(P().backup||'0')).length;return n>=5&&(!P().backup||Date.now()-asDate(P().backup)>30*864e5)};

/* ---------- screens; the page's hash is the route, so the phone's back button works ---------- */
let view='h',rid='',rx='',q='',picking=false,chosen=new Set(),shown=25,sure='',editing=false,pending=null;
const go=r=>{if(location.hash.slice(1)===r){parse();render()}else location.hash=r};
const back=r=>location.replace('#'+r);
function parse(){const p=location.hash.slice(1).split('-');view=SCREENS[p[0]]?p[0]:'h';rid=p[1]||'';rx=p[2]||'';q='';sure='';manual='';pending=null;picking=editing=false;chosen.clear()}
addEventListener('hashchange',()=>{parse();render();scrollTo(0,0)});
const head=(t,to,extra='')=>`<div class="head"><button class="round soft" data-a="up" data-to="${to}" aria-label="Back">${ICON.back}</button><h1>${esc(t)}</h1>${extra}</div>`;
const seg=(k,opts,cur,label)=>`<div class="seg" role="group" aria-label="${label}">${opts.map(([v,t])=>`<button data-a="pref" data-k="${k}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${t}</button>`).join('')}</div>`;
const toggle=(k,t,s,on)=>`<button class="line" role="switch" aria-checked="${!!on}" data-a="flip" data-k="${k}"><span>${t}<small>${s}</small></span><i class="sw"></i></button>`;
const search=p=>`<input id="q" type="search" autocomplete="off" placeholder="${p}" aria-label="${p}" value="${esc(q)}">`;
const exs=()=>Object.entries(D.exercises).map(([id,e])=>({id,...e})).sort((a,b)=>a.name.localeCompare(b.name));
const match=e=>q.trim().toLowerCase().split(/\s+/).every(t=>e.name.toLowerCase().includes(t));
const exists=()=>exs().find(e=>e.name.toLowerCase()===q.trim().toLowerCase());
const star=e=>`<button class="ic ${e.fav?'on':''}" data-a="fav" data-x="${e.id}" aria-pressed="${!!e.fav}" aria-label="Favourite ${esc(e.name)}">${ICON.star}</button>`;

const wnote=w=>`<label class="f">Workout notes, optional<textarea id="wnote" rows="2" placeholder="Such as fasted, energy, sleep">${esc(w.note)}</textarea></label>`;
const SCREENS={h:home,p:picker,e:exercise,y:history,w:detail,s:settings,r:routine,d:day,m:manage,x:editEx};
function render(){
  look();wake();
  if('pwe'.includes(view)&&!D.workouts[rid])view='h';
  if(view==='e'&&!D.exercises[rx])view='p';if(view==='x'&&!D.exercises[rid])view='m';
  SCREENS[view]();
}
function home(){
  const a=active(),r=D.routine[new Date().getDay()];
  app.innerHTML=`<div class="home"><div class="head" style="margin:0;justify-content:flex-end"><button class="round soft" data-a="to" data-to="s" aria-label="Settings">${ICON.gear}</button></div>${ART}
  <h1>Workout Log</h1><p class="dim mt">${esc(new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'}).replace(/,/g,''))}${r?.ex.length&&r.name?', '+esc(r.name):''}</p>
  <button class="pill start" id="begin" data-a="begin">${a?'Resume workout':'Start workout'}</button><button class="pill two" data-a="to" data-to="y">Workout history</button></div>`;
}
function picker(){
  const w=D.workouts[rid],r=real(w);
  app.innerHTML=head(w.active?'Choose an exercise':'Add an exercise',w.active?'h':'w-'+rid)+search('Search exercises')+
  `<div id="sofar">${r.length?`<h2>Done so far</h2><ul>${r.map(e=>`<li><button class="go" data-a="ex" data-x="${e.x}"><b>${esc(name(e))}</b><small>${esc(summary(e).join(' · '))}</small>${upTag(ups(e,rid))}</button></li>`).join('')}</ul>`:''}
  ${w.active?wnote(w)+`<button class="pill ${r.length?'':'two'}" id="endw" data-a="endw">${r.length?'Finish workout':'Cancel workout'}</button>`:''}</div><div id="found"></div>`;
  found();
}
function found(){
  if(view==='d')return dayFound();if(view==='m')return manageFound();
  const w=D.workouts[rid],used=new Set(real(w).map(e=>e.x)),all=exs().filter(e=>!used.has(e.id)&&!e.hidden),seen={};
  for(const o of list())if(o.id!==rid)for(const e of real(o))seen[e.x]??=o.date;
  const li=e=>`<li><button class="go" data-a="ex" data-x="${e.id}"><b>${esc(e.name)}</b>${seen[e.id]?`<small>Last done ${esc(nice(seen[e.id]))}</small>`:''}</button>${star(e)}</li>`;
  let h='';$('#sofar').hidden=!!q.trim();
  if(q.trim()){h=`<ul>${all.filter(match).map(li).join('')}</ul>`;const x=exists();
    if(!x)h+=`<button class="pill two" data-a="newex">Add “${esc(q.trim())}” as a new exercise</button>`;else if(used.has(x.id))h+='<p class="dim mt">Already in this workout.</p>';else if(x.hidden)h+=`<ul>${li(x)}</ul>`}
  else{const left=new Set(all.map(e=>e.id)),take=f=>{const t=f.filter(e=>e&&left.delete(e.id));return t},by=id=>all.find(e=>e.id===id),day=D.routine[asDate(w.date).getDay()];
    const sec=(t,l)=>l.length?`<h2>${esc(t)}</h2><ul>${l.map(li).join('')}</ul>`:'';
    h=sec(day?.name?'Today’s session, '+day.name:'Today’s session',take((day?.ex||[]).map(by)))+sec('Favourites',take(all.filter(e=>e.fav)))+sec('Recent',take(Object.keys(seen).sort((a,b)=>seen[b].localeCompare(seen[a])).map(by)).slice(0,8));
    for(const e of Object.keys(seen))if(by(e)&&!h.includes(`data-a="ex" data-x="${e}"`))left.add(e);
    h+=sec('All exercises',all.filter(e=>left.has(e.id)))+'<p class="dim mt">To add a new exercise, type its name in the search box.</p>'}
  $('#found').innerHTML=h;
}
function entry(){
  const w=D.workouts[rid];let e=w.entries.find(e=>e.x===rx);
  if(!e){const x=D.exercises[rx],l=lastTime(rx,rid),wt=lastWeight(rx,rid,x.mode);
    e={x:rx,mode:x.mode,note:'',sets:Array.from({length:l?Math.max(filled(l.e).length,1):3},()=>({w:wt,r:'',f:false}))};w.entries.push(e)}
  return e;
}
const changed=()=>{const w=D.workouts[rid];if(!w.active)w.copied=false;save()};
function exercise(){
  const x=D.exercises[rx],e=entry(),l=lastTime(rx,rid),w=D.workouts[rid],lr=l&&l.e.mode===e.mode?filled(l.e):[];
  app.innerHTML=head(x.name,(w.active?'p-':'w-')+rid,star({id:rx,...x}))+
  (editing?`<label class="f" style="margin:0 0 14px">Notes, shown every time you pick this exercise<textarea id="xnote" rows="4">${esc(x.note)}</textarea></label><div class="pair" style="margin-bottom:16px"><button class="pill" style="margin:0" data-a="savenote">Save</button><button class="pill two" style="margin:0" data-a="edit">Cancel</button></div>`
   :`<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:14px"><p class="note" style="flex:1;margin:0">${esc(x.note)||'No notes yet.'}</p><button class="mini" data-a="edit">Edit notes</button></div>`)+
  `<div class="last">${l?`<span>Last time, ${esc(nice(l.w.date))}</span>${summary(l.e).map(s=>`<strong>${esc(s)}</strong>`).join('')}${l.e.note?`<span>${esc(l.e.note)}</span>`:''}`:'<strong>First time</strong><span>Nothing logged for this exercise yet.</span>'}</div>
  <div class="seg" role="group" aria-label="Weight type">${[['kg','kg'],['bw','BW + kg'],['bw2','2× BW + kg']].map(([m,t])=>`<button data-a="mode" data-m="${m}" aria-pressed="${e.mode===m}">${t}</button>`).join('')}</div>
  <div class="set hd"><span></span><span>${e.mode==='kg'?'Weight, kg':'Added kg'}</span><span>Reps</span><span>Failed</span><span>Done</span></div>
  ${e.sets.map((s,i)=>`<div class="set"><b>${i+1}</b><input data-f="w" data-i="${i}" id="w${i}" inputmode="decimal" autocomplete="off" aria-label="Set ${i+1} weight" placeholder="${e.mode==='kg'?'':'0'}" value="${esc(s.w)}"><input data-f="r" data-i="${i}" id="r${i}" inputmode="numeric" autocomplete="off" aria-label="Set ${i+1} reps" placeholder="${esc(lr[i]?.r||'')}" value="${esc(s.r)}"><button class="fail" data-a="fail" data-i="${i}" aria-pressed="${!!s.f}" aria-label="Set ${i+1} taken to failure">Fail</button><button class="tick" data-a="tick" data-i="${i}" id="t${i}"></button></div>`).join('')}
  <p class="dim sm mt" id="legend"></p>
  <div class="flow mt"><button class="mini" data-a="addset">Add set</button>${e.sets.length>1?'<button class="mini" data-a="delset">Remove last set</button>':''}</div>
  <label class="f">Exercise note for this session, optional<input data-f="n" id="snote" autocomplete="off" value="${esc(e.note)}"></label>
  <button class="pill" id="endx" data-a="endx" style="margin-top:18px">${w.active?'Finish exercise':'Done editing'}</button>`;
  marks();
}
function marks(){ // tick buttons: dark = logged, green arrow = beat the same set last time
  const e=entry(),l=lastTime(rx,rid);let n=0;
  e.sets.forEach((s,i)=>{const b=$('#t'+i),u=beat(e,i,l);n+=u;b.className='tick'+(u?' up':s.r!==''?' on':'');b.innerHTML=u?ICON.up:ICON.tick;b.setAttribute('aria-label',`Set ${i+1} ${u?'done, beat last time':s.r!==''?'done':'not done. Tap to log the same reps as last time'}`)});
  $('#legend').innerHTML=n?upTag(n):l&&l.e.mode===e.mode?'Tap Done to log the grey reps. A green arrow means you beat that set from last time.':'';
}
function setDone(i){const s=entry().sets[i];if(s.r===''||s.d)return;s.d=true;if(P().auto&&D.workouts[rid].active)begin()}
function history(){
  const asc=P().order==='asc';let all=list().filter(w=>!w.active);if(asc)all.reverse();const fresh=all.filter(w=>!w.copied);
  app.innerHTML=head('Workout history','h')+(all.length?`<div class="flow"><button class="mini" data-a="order">${asc?'Oldest first':'Newest first'}</button><button class="mini" data-a="${picking?'cancelpick':'pick'}" id="pick">${picking?'Cancel':'Export selected'}</button></div>`:'')+
  (picking?`<div class="flow mt"><button class="mini" data-a="allpick">Select all</button>${fresh.length?`<button class="mini" data-a="freshpick">Not copied yet (${fresh.length})</button>`:''}</div>`:'')+after()+
  (all.length?`<ul class="mt">${all.slice(0,shown).map(w=>{const inner=`<b>${esc(nice(w.date))}</b><small>${esc(real(w).map(name).join(', '))}</small>${w.copied?'':'<span class="tag">Not copied yet</span>'}`;
    return picking?`<li><label class="go" for="c${w.id}">${inner}</label><input type="checkbox" id="c${w.id}" data-c="${w.id}" ${chosen.has(w.id)?'checked':''}></li>`:`<li><button class="go" data-a="to" data-to="w-${w.id}">${inner}</button><button class="mini" data-a="copy" data-id="${w.id}" aria-label="Copy ${esc(nice(w.date))}">Copy</button></li>`}).join('')}</ul>${all.length>shown?'<button class="pill two" data-a="more">Show more</button>':''}`:'<p class="dim">Finished workouts will show here.</p>')+
  (picking?`<div class="pair" style="position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));background:var(--bg);padding:10px 0;margin-top:10px"><button class="pill" style="margin:0" id="confirm" data-a="confirm"></button><button class="pill two" style="margin:0" id="csv" data-a="csvpick">Save as CSV</button></div>`:'');
  count();
}
const after=()=>(manual?`<label class="f">Select all and copy<textarea id="manual" rows="6" readonly>${esc(manual)}</textarea></label>`:'');
function count(){const c=$('#confirm');if(!c)return;const n=chosen.size;c.textContent=n?`Copy ${n} workout${n>1?'s':''}`:'Copy for spreadsheet';c.disabled=$('#csv').disabled=!n}
function detail(){
  const w=D.workouts[rid],r=real(w);if(w.active){view='p';return picker()}
  app.innerHTML=head(nice(w.date,1),'y')+`<div class="pair"><button class="pill" style="margin:0" id="copyw" data-a="copy" data-id="${rid}">Copy for spreadsheet</button><button class="pill two" style="margin:0" data-a="csv1">Save as CSV</button></div>
  ${after()}
  ${stale()?'<div class="info"><p class="sm">It’s been a while since your last backup. Your workouts are only stored on this phone.</p><button class="mini mt" data-a="backup">Back up now</button></div>':''}
  <h2>Exercises</h2><ul>${r.map(e=>`<li><button class="go" data-a="ex" data-x="${e.x}"><b>${esc(name(e))}</b><small>${esc(summary(e).join(' · '))}</small>${e.note?`<small>${esc(e.note)}</small>`:''}${upTag(ups(e,rid))}</button></li>`).join('')}</ul>
  <p class="dim sm mt">Tap an exercise to fix it.</p><button class="mini mt" data-a="to" data-to="p-${rid}">Add exercise</button>
  ${wnote(w)}
  <label class="f">Workout date<input type="date" id="date" value="${w.date}"></label>
  <button class="pill two bad" data-a="del" style="margin-top:22px">${sure==='del'?'Tap again to delete for good':'Delete workout'}</button>`;
}
function settings(){
  const s=P();
  app.innerHTML=head('Settings','h')+`<h2 style="margin-top:0">Workouts</h2>
  <button class="line" data-a="to" data-to="r"><span>Weekly routine<small>Choose which exercises show on each day</small></span></button>
  <button class="line" data-a="to" data-to="m"><span>Exercises<small>Add, rename, favourite, hide and edit notes</small></span></button>
  <h2>Rest timer</h2>${toggle('auto','Start automatically','Starts each time you log a set',s.auto)}${navigator.vibrate?toggle('buzz','Vibrate','Buzzes along with the sound',s.buzz):''}
  <p class="dim sm mt">Sound. Set the volume from the speaker on the timer bar.</p>${seg('sound',[['chime','Chime'],['tap','Wood tap'],['beep','Beep']],s.sound,'Timer sound')}
  <p class="dim sm mt">Long and low for each minute, short and high for an extra 30 seconds, up to 3 minutes.</p>
  <h2>Display</h2>${seg('theme',[['auto','Match phone'],['light','Light'],['dark','Dark']],s.theme,'Theme')}
  <p class="dim sm mt">Text size</p>${seg('text',[[90,'Small'],[100,'Normal'],[115,'Large'],[130,'Largest']],s.text,'Text size')}<p class="dim sm mt" id="awake"></p>
  <h2>Your data</h2><p class="dim sm">Workouts are stored only on this device, in this browser. Keep a backup somewhere safe. ${s.backup?'Last backup: '+esc(nice(s.backup,1))+'.':'No backup saved yet.'}</p>
  <div class="pair"><button class="pill" data-a="backup">Back up</button><button class="pill two" data-a="restore">Restore</button></div><input type="file" id="file" accept=".json,application/json" hidden>
  ${pending?`<div class="info"><p>This backup has ${Object.keys(pending.workouts).length} workouts. Restoring replaces the ${list().length} on this phone.</p><div class="pair"><button class="pill" data-a="dorestore">Replace</button><button class="pill two" data-a="norestore">Cancel</button></div></div>`:''}
  <p class="dim sm mt">Bodyweight lifts copy to a spreadsheet as</p>${seg('bwcopy',[['text','BW+10'],['formula','=BW+10']],s.bwcopy,'Bodyweight format')}<p class="dim sm mt">Use =BW+10 only if your spreadsheet has a cell or formula named BW.</p>
  ${list().length?'<button class="pill two" data-a="csvall">Save everything as CSV</button>':''}`;awake();
}
const WEEK=[1,2,3,4,5,6,0];
function routine(){app.innerHTML=head('Weekly routine','s')+`<p class="dim">These show at the top of the list when you start a workout on that day.</p><ul class="mt">${WEEK.map(i=>{const r=D.routine[i];return`<li><button class="go" data-a="to" data-to="d-${i}"><b>${DAYS[i]}${r?.name?', '+esc(r.name):''}</b><small>${r?.ex.length?esc(r.ex.map(x=>D.exercises[x].name).join(', ')):'Rest day'}</small></button></li>`}).join('')}</ul>`}
const today=()=>D.routine[rid]??={name:'',ex:[]};
function day(){
  if(!DAYS[rid]){view='r';return routine()}const r=today();
  app.innerHTML=head(DAYS[rid],'r')+`<label class="f" style="margin:0">Session name, optional<input id="dname" autocomplete="off" placeholder="Such as Push or Legs" value="${esc(r.name)}"></label>
  <h2>Exercises</h2>${r.ex.length?`<ul>${r.ex.map((x,i)=>`<li><span class="go"><b>${esc(D.exercises[x].name)}</b></span><button class="ic" data-a="dup" data-i="${i}" aria-label="Move ${esc(D.exercises[x].name)} up" ${i?'':'disabled'}>${ICON.up}</button><button class="ic" data-a="ddel" data-i="${i}" aria-label="Remove ${esc(D.exercises[x].name)}">${ICON.x}</button></li>`).join('')}</ul>`:'<p class="dim">Rest day. Search below to add exercises.</p>'}
  <h2>Add an exercise</h2>${search('Search exercises')}<div id="found"></div>`;dayFound();
}
function dayFound(){const r=today(),l=exs().filter(e=>!e.hidden&&!r.ex.includes(e.id)&&match(e));l.sort((a,b)=>!!b.fav-!!a.fav);
  $('#found').innerHTML=`<ul>${l.map(e=>`<li><button class="go" data-a="dadd" data-x="${e.id}"><b>${esc(e.name)}</b></button>${star(e)}</li>`).join('')}</ul>${q.trim()&&!exists()?`<button class="pill two" data-a="newex">Add “${esc(q.trim())}” as a new exercise</button>`:''}`}
function manage(){app.innerHTML=head('Exercises','s')+search('Search, or type a new name')+'<div id="found"></div>';manageFound()}
function manageFound(){const l=exs().filter(match);l.sort((a,b)=>!!b.fav-!!a.fav);
  $('#found').innerHTML=(q.trim()&&!exists()?`<button class="pill two" data-a="newex">Add “${esc(q.trim())}” as a new exercise</button>`:'')+`<ul class="mt">${l.map(e=>`<li><button class="go" data-a="to" data-to="x-${e.id}"><b>${esc(e.name)}</b>${e.hidden?'<small>Hidden</small>':e.note?`<small>${esc(e.note)}</small>`:''}</button>${star(e)}</li>`).join('')}</ul>`}
function editEx(){const x=D.exercises[rid];
  app.innerHTML=head(x.name,'m',star({id:rid,...x}))+`<label class="f" style="margin:0">Name<input id="xname" autocomplete="off" value="${esc(x.name)}"></label><label class="f">Notes<textarea id="xnote" rows="4">${esc(x.note)}</textarea></label>
  <p class="f dim sm mt">Weight type</p><div class="seg">${[['kg','kg'],['bw','BW + kg'],['bw2','2× BW + kg']].map(([m,t])=>`<button data-a="xmode" data-m="${m}" aria-pressed="${x.mode===m}">${t}</button>`).join('')}</div>
  <button class="line mt" role="switch" aria-checked="${!!x.hidden}" data-a="hide"><span>Hide from lists<small>Past workouts keep it</small></span><i class="sw"></i></button><button class="pill" data-a="savex">Save</button>`}

let toastId;function toast(t){const b=$('#toast');b.textContent=t;b.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>b.hidden=true,5000)}
const prune=w=>{w.entries=w.entries.filter(e=>filled(e).length)};
const act={
  to(b){go(b.dataset.to)},up(b){back(b.dataset.to)},
  begin(){const a=active();if(a)return go('p-'+a.id);const id='w'+Date.now().toString(36);D.workouts[id]={date:iso(new Date()),at:new Date().toISOString(),active:true,copied:false,note:'Started '+new Date().toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'})+'. ',entries:[]};save();navigator.storage?.persist?.();go('p-'+id)},
  ex(b){go('e-'+rid+'-'+b.dataset.x)},
  fav(b){const x=D.exercises[b.dataset.x];x.fav=!x.fav;save();if(view==='e'||view==='x'){b.classList.toggle('on',x.fav);b.setAttribute('aria-pressed',x.fav)}else{const y=scrollY;found();scrollTo(0,y)}},
  newex(){const n=q.trim();let id=slug(n);while(D.exercises[id])id+='2';D.exercises[id]={name:n,mode:'kg',note:''};
    if(view==='d'){today().ex.push(id);q='';save();day()}else{save();go(view==='m'?'x-'+id:'e-'+rid+'-'+id)}toast('Exercise added.')},
  endw(){const w=D.workouts[rid],id=rid;prune(w);if(!w.entries.length){delete D.workouts[id];save();return back('h')}w.active=false;save();halt();back('w-'+id)},
  endx(){const w=D.workouts[rid],id=rid;const keep=w.entries.filter(e=>filled(e).length);if(!w.active&&!keep.length)return toast('A workout needs at least one set. Delete it from its page instead.');w.entries=keep;save();back((w.active?'p-':'w-')+id)},
  edit(){editing=!editing;exercise();if(editing)$('#xnote').focus()},
  savenote(){D.exercises[rx].note=$('#xnote').value.trim();save();editing=false;exercise()},
  mode(b){const e=entry(),m=b.dataset.m;if(m===e.mode)return;e.mode=m;D.exercises[rx].mode=m;const wt=lastWeight(rx,rid,m);for(const s of e.sets)if(s.r===''){s.w=wt;delete s.own}changed();exercise()},
  fail(b){const s=entry().sets[b.dataset.i];s.f=!s.f;b.setAttribute('aria-pressed',s.f);changed()},
  tick(b){const i=+b.dataset.i,s=entry().sets[i];if(s.r===''){const r=$('#r'+i).placeholder;if(!r)return $('#r'+i).focus();s.r=r;$('#r'+i).value=r}setDone(i);changed();marks()},
  addset(){const e=entry();e.sets.push({w:e.sets.at(-1).w,r:'',f:false});changed();exercise()},
  delset(){entry().sets.pop();changed();exercise()},
  order(){P().order=P().order==='asc'?'desc':'asc';save();history()},
  pick(){picking=true;history()},cancelpick(){picking=false;chosen.clear();history()},
  allpick(){list().forEach(w=>w.active||chosen.add(w.id));shown=1e4;history()},freshpick(){chosen=new Set(list().filter(w=>!w.active&&!w.copied).map(w=>w.id));shown=1e4;history()},
  confirm(){const c=[...chosen];copy(c).then(()=>{if(!picking)chosen.clear()})},csvpick(){csv([...chosen]);picking=false;chosen.clear();history()},csv1(){csv([rid])},csvall(){csv(list().filter(w=>!w.active).map(w=>w.id))},
  more(){shown+=50;history()},copy(b){copy([b.dataset.id])},
  del(){if(sure!=='del'){sure='del';return detail()}delete D.workouts[rid];save();back('y');toast('Workout deleted.')},
  pref(b){const k=b.dataset.k,v=b.dataset.v;P()[k]=k==='text'?+v:v;save();look();settings();if(k==='sound'){if(began)queue();signal(3)}},
  flip(b){const k=b.dataset.k;P()[k]=!P()[k];save();b.setAttribute('aria-checked',P()[k]);if(k==='buzz')buzz(3)},
  backup,restore(){$('#file').click()},norestore(){pending=null;settings()},
  dorestore(){D=pending;pending=null;save();look();face();settings();toast(`Restored ${list().length} workouts.`)},
  dadd(b){today().ex.push(b.dataset.x);q='';save();day()},ddel(b){today().ex.splice(b.dataset.i,1);save();day()},dup(b){const l=today().ex,i=+b.dataset.i;[l[i-1],l[i]]=[l[i],l[i-1]];save();day()},
  xmode(b){keepEx();D.exercises[rid].mode=b.dataset.m;save();editEx()},hide(){keepEx();const x=D.exercises[rid];x.hidden=!x.hidden;save();editEx()},savex(){keepEx();save();back('m')}
};
function keepEx(){const x=D.exercises[rid],n=$('#xname').value.trim();if(n)x.name=n;x.note=$('#xnote').value.trim()}
app.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(b&&act[b.dataset.a])act[b.dataset.a](b)});
app.addEventListener('input',ev=>{
  const t=ev.target,f=t.dataset.f;
  if(t.id==='q'){q=t.value;return found()}
  if(t.id==='wnote'){const w=D.workouts[rid];w.note=t.value;if(!w.active)w.copied=false;return save()}
  if(t.id==='dname'){today().name=t.value.trim();return save()}
  if(!f)return;const e=entry();
  if(f==='n')e.note=t.value;
  else{const i=+t.dataset.i,s=e.sets[i];
    if(f==='r'){s.r=t.value.replace(/\D/g,'');if(!s.r)delete s.d}
    else{s.w=t.value.replace(',','.').replace(/[^\d.\-]/g,'');s.own=true;e.sets.forEach((o,j)=>{if(j>i&&!o.own&&o.r===''){o.w=s.w;$('#w'+j).value=s.w}})}
    marks()}
  changed();
});
app.addEventListener('change',async ev=>{
  const t=ev.target,f=t.dataset.f;
  if(t.dataset.c){t.checked?chosen.add(t.dataset.c):chosen.delete(t.dataset.c);return count()}
  if(t.id==='date'&&t.value){const w=D.workouts[rid];w.date=t.value;w.copied=false;save();return render()}
  if(t.id==='file'&&t.files[0]){try{const d=tidy(JSON.parse(await t.files[0].text()));pending=d;if(!list().length)act.dorestore();else settings()}catch{toast('That file isn’t a Workout Log backup.')}return}
  if(f==='w'||f==='r'){const i=+t.dataset.i;t.value=entry().sets[i][f];if(f==='r'){setDone(i);save()}}
});
app.addEventListener('focusin',ev=>{if(/^[wr]$/.test(ev.target.dataset.f||''))ev.target.select()});
app.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(ev.target.dataset.f||ev.target.id==='q')){ev.preventDefault();ev.target.blur()}});

/* ---------- rest timer: sounds are queued on the audio clock, so a busy page can't delay them ---------- */
let ctx,began=0,held=0,nodes=[],tick,block=0;
function audio(){const A=window.AudioContext||window.webkitAudioContext;if(!ctx&&A)ctx=new A();if(ctx&&ctx.state!=='running')ctx.resume()}
function tone(at,len,freq,peak,type,rise){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+rise);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+len+.02);return o}
function chime(half,at){ // half = number of 30 second blocks: long per minute, short for the extra half
  const v=.7*(P().volume/100)**1.600,made=[];if(v<.0005)return made;
  for(const long of[...Array(half>>1).fill(true),...(half%2?[false]:[])]){
    if(P().sound==='tap'){made.push(tone(at,long?.16:.09,long?520:1040,v,'triangle',.004));at+=long?.45:.3}
    else if(P().sound==='beep'){made.push(tone(at,long?.5:.16,long?880:1175,v*.65,'square',.01));at+=long?.68:.32}
    else{const f=long?587:880,l=long?.9:.4;made.push(tone(at,l,f,v*.85,'sine',.03),tone(at,l*.6,f*2,v*.13,'sine',.03));at+=long?.75:.4}}
  return made;
}
const buzz=h=>{if(P().buzz)try{navigator.vibrate?.([...Array(h>>1).fill(350),...(h%2?[100]:[])].flatMap(n=>[n,200]))}catch{}};
let hitId;function flash(){const b=$('#bar');b.classList.add('hit');clearTimeout(hitId);hitId=setTimeout(()=>b.classList.remove('hit'),2000)}
let trial=[];async function signal(h){audio();for(const n of trial)try{n.stop(0)}catch{}trial=[];buzz(h);try{if(ctx.state!=='running')await ctx.resume();trial=chime(h,ctx.currentTime+.05)}catch{}}
function hush(){for(const n of nodes)try{n.stop(0);n.disconnect()}catch{}nodes=[]}
function queue(){if(!ctx)return;hush();for(let h=1;h<=6;h++){const d=(began+h*3e4-Date.now())/1000;if(d>0)nodes.push(...chime(h,ctx.currentTime+d))}}
const secs=()=>Math.floor((began?Date.now()-began:held)/1000);
function face(){const s=secs(),on=!!began;$('#time').textContent=Math.floor(s/60)+':'+pad(s%60);const h=Math.floor(s/30);if(on&&h>block){block=h;if(h<=6&&s%30<2){flash();buzz(h)}}}
function buttons(){const on=!!began,a=$('#again');$('#bar').classList.toggle('on',on);$('#stop').disabled=!on&&!held;$('#stop').setAttribute('aria-label',on?'Stop timer':'Reset timer to zero');a.innerHTML=on||held?ICON.again:ICON.play;a.setAttribute('aria-label',on||held?'Restart timer':'Start timer')}
const keepTimer=()=>{try{localStorage.setItem(TIMER,JSON.stringify({began,held}))}catch{}};
function begin(){audio();began=Date.now();held=0;block=0;clearTimeout(hitId);$('#bar').classList.remove('hit');if(ctx)(ctx.state==='running'?Promise.resolve():ctx.resume()).then(()=>began&&queue()).catch(()=>{});run()}
function run(){clearInterval(tick);tick=setInterval(face,200);face();buttons();keepTimer();wake()}
function halt(){if(!began)return;held=Date.now()-began;began=0;hush();clearInterval(tick);face();buttons();keepTimer();wake()}
$('#again').onclick=begin;$('#stop').innerHTML=ICON.stop;$('#stop').onclick=()=>{if(began)return halt();held=0;face();buttons();keepTimer()};
try{const t=JSON.parse(localStorage.getItem(TIMER));if(t?.began&&Date.now()-t.began<18e5){began=t.began;block=Math.floor(secs()/30);run();addEventListener('pointerdown',()=>{audio();ctx?.resume().then(()=>began&&queue())},{once:true})}else if(t?.held)held=t.held}catch{}
const vol=()=>{$('#volume').value=P().volume;$('#volout').textContent=P().volume?P().volume+'%':'Silent';$('#spk').innerHTML=P().volume?ICON.spk:ICON.mute};
$('#spk').onclick=()=>{const v=$('#vol');v.hidden=!v.hidden;$('#spk').setAttribute('aria-expanded',!v.hidden)};
$('#volume').oninput=e=>{P().volume=+e.target.value;vol()};$('#volume').onchange=()=>{save();if(began)queue();signal(3)};
app.addEventListener('pointerdown',()=>{$('#toast').hidden=true;$('#vol').hidden=true;$('#spk').setAttribute('aria-expanded',false)});

/* ---------- theme, text size, screen lock ---------- */
const darkq=matchMedia('(prefers-color-scheme:dark)');darkq.addEventListener('change',()=>look());
function look(){const d=P().theme==='dark'||(P().theme==='auto'&&darkq.matches),r=document.documentElement;r.dataset.theme=d?'dark':'light';r.style.fontSize=P().text+'%';$('meta[name=theme-color]').content=d?'#141519':'#ffffff';vol()}
let lock=null,lockBad=!navigator.wakeLock,asking=false;
async function wake(){
  if(!(began||active())){lock?.release().catch(()=>{});lock=null;return}
  if(lock||asking||document.hidden||!navigator.wakeLock)return;asking=true;
  try{lock=await navigator.wakeLock.request('screen');lockBad=false;lock.addEventListener('release',()=>lock=null)}catch{lockBad=true}asking=false;awake();
}
function awake(){const p=$('#awake');if(p)p.textContent=lockBad?'This browser can’t keep the screen on. Set a longer screen timeout on your phone so you don’t miss the timer.':'The screen stays on during workouts and while the timer runs.'}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;wake();if(began){face();ctx?.resume().then(queue).catch(()=>{})}});

const disc=(x,y,r,c,h='var(--bg)')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*.68}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${r*.07}"/><circle cx="${x}" cy="${y}" r="${r*.22}" fill="${h}"/>`;
const ART=`<svg class="art" viewBox="0 0 396 250" aria-hidden="true">
<rect x="14" y="196" width="368" height="10" rx="5" fill="#9aa0ab" transform="rotate(-8 198 200)"/>
${disc(60,86,34,'#1ba7e5')}${disc(330,72,44,'#f9d02f')}${disc(258,54,26,'#9b87f5')}${disc(118,178,52,'#12b07a')}${disc(196,112,66,'#f0594e')}${disc(292,158,48,'#fb7a1e')}${disc(124,60,24,'#ff85d6')}${disc(362,190,24,'#ff85d6')}${disc(30,186,22,'#9b87f5')}
<g transform="translate(196 190) rotate(-14)"><rect x="-38" y="-6" width="76" height="12" rx="6" fill="#6d727d"/><rect x="-58" y="-24" width="22" height="48" rx="8" fill="#30333b"/><rect x="36" y="-24" width="22" height="48" rx="8" fill="#30333b"/><rect x="-70" y="-15" width="14" height="30" rx="6" fill="#565b66"/><rect x="56" y="-15" width="14" height="30" rx="6" fill="#565b66"/></g></svg>`;
parse();render();face();buttons();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
