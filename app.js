import {backend} from './backend.js';
const $=s=>document.querySelector(s);
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
let pdips=null,unsubP=null,pvArgs=[],hist=[],hrange=4,cfg=null,imgs={},weekStart=null,dips={},others=[],tab='ins',unsubD=null,unsubO=null,authed=false;
const lget=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const fmt=d=>MONTHS[d.getMonth()]+' '+d.getDate();
function mondayOf(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function cycleWeek(ws){const n=Math.round((ws-pd(cfg.start))/(7*864e5));return ((n%4)+4)%4+1}
function fmtTime(ts){const d=new Date(ts),t=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?t:d.toLocaleDateString('en-US',{weekday:'long'})+' '+t}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function showModal(html){$('#box').innerHTML=html;$('#modal').classList.add('on')}
function hideModal(){$('#modal').classList.remove('on')}
function ask(title,label,def){return new Promise(res=>{showModal(`<h2>${title}</h2><input type="text" id="mi" value="${esc(def||'')}" placeholder="${label}" autocomplete="off"><div class="row2"><button class="btn2" id="mc">Cancel</button><button class="btn" id="mo">OK</button></div>`);const i=$('#mi');setTimeout(()=>i.focus(),50);$('#mc').onclick=()=>{hideModal();res(null)};$('#mo').onclick=()=>{const v=i.value.trim();if(!v)return;hideModal();res(v)}})}
function yes(title,text){return new Promise(res=>{showModal(`<h2>${title}</h2><p>${text}</p><div class="row2"><button class="btn2" id="mc">No</button><button class="btn" id="mo">Yes</button></div>`);$('#mc').onclick=()=>{hideModal();res(false)};$('#mo').onclick=()=>{hideModal();res(true)}})}
function partize(){
  const by={};cfg.items.forEach(i=>by[i.id]=i);const parts={};
  cfg.items.filter(i=>i.type==='insert').forEach(i=>{const b=i.id.replace(/[LR]$/,'');if(!parts[b]||/L$/.test(i.id))parts[b]=Object.assign({},i,{id:b,hand:'',every:7})});
  cfg.items=cfg.items.concat(Object.values(parts));
  Object.keys(cfg.weeks).forEach(w=>{const seen=new Set();cfg.weeks[w]=cfg.weeks[w].map(id=>by[id]&&by[id].type==='insert'?id.replace(/[LR]$/,''):id).filter(id=>seen.has(id)?false:(seen.add(id),true))});
}
function pad(n){return String(n).padStart(2,'0')}
function localDT(ts){const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function dipForm(title,withWhat,qty){return new Promise(res=>{
  showModal(`<h2>${title}</h2>`+(qty?['L','R'].map(h=>`<label class="fl">${h==='L'?'Left Hand':'Right Hand'} - how many?</label><div class="qc" data-h="${h}"><button type="button" class="chip" data-v="4">4</button><button type="button" class="chip" data-v="8">8</button><input type="number" class="qn" inputmode="numeric" min="0" placeholder="Type #"></div>`).join(''):'')+(withWhat?`<label class="fl">What was dipped</label><input type="text" id="fw" placeholder="Liners, parts, anything" autocomplete="off">`:'')+`<label class="fl">Initials or name</label><input type="text" id="fi" value="${esc(lget('dipname')||'')}" maxlength="30" autocomplete="off"><label class="fl">When was it dipped</label><div class="chips" id="fc"><button type="button" class="chip on" data-m="0">Just now</button><button type="button" class="chip" data-m="30">30 minutes ago</button><button type="button" class="chip" data-m="60">1 hour ago</button><button type="button" class="chip" data-m="120">2 hours ago</button><button type="button" class="chip" data-m="x">Pick date and time</button></div><input type="datetime-local" id="fd" value="${localDT(Date.now())}" style="display:none;margin-top:8px"><label class="fl">Notes (optional)</label><textarea id="fn" rows="3" placeholder="Anything worth noting"></textarea><div class="err" id="fe"></div><div class="row2"><button class="btn2" id="mc">Cancel</button><button class="btn" id="mo">Save</button></div>`);
  let mins='0';
  document.querySelectorAll('.qc').forEach(r=>{const inp=r.querySelector('.qn');r.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{const on=c.classList.contains('on');r.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));if(!on)c.classList.add('on');inp.value=''});inp.oninput=()=>r.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'))});
  const qv=h=>{const r=document.querySelector('.qc[data-h="'+h+'"]');const c=r.querySelector('.chip.on');const v=c?c.dataset.v:r.querySelector('.qn').value;const n=parseInt(v,10);return isNaN(n)?0:n};
  document.querySelectorAll('#fc .chip').forEach(c=>c.onclick=()=>{mins=c.dataset.m;document.querySelectorAll('#fc .chip').forEach(x=>x.classList.toggle('on',x===c));$('#fd').style.display=mins==='x'?'block':'none'});
  $('#mc').onclick=()=>{hideModal();res(null)};
  $('#mo').onclick=()=>{
    const w=withWhat?$('#fw').value.trim():'',n=$('#fi').value.trim(),t=mins==='x'?new Date($('#fd').value).getTime():Date.now()-Number(mins)*60000,note=$('#fn').value.trim();
    if(withWhat&&!w){$('#fe').textContent='Enter what was dipped.';return}
    if(qty&&qv('L')+qv('R')<1){$('#fe').textContent='Pick or type how many were dipped.';return}
    if(!n){$('#fe').textContent='Enter your initials or name.';return}
    if(isNaN(t)){$('#fe').textContent='Pick a date and time.';return}
    lset('dipname',n);hideModal();res(qty?{what:w,name:n,ts:t,note,left:qv('L'),right:qv('R')}:{what:w,name:n,ts:t,note});
  };
})}

function loginView(msg){
  $('#app').innerHTML=`<div class="login"><h1>Dept 386 Dip List</h1><p>Enter the 8-character code</p><input type="password" id="pin" maxlength="8" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="current-password"><div class="err" id="err">${msg||''}</div><button class="btn" id="go">Open</button></div>`;
  const go=async()=>{const p=$('#pin').value.trim();if(p.length<8){$('#err').textContent='The code is 8 characters.';return}$('#go').disabled=true;try{await backend.login(p)}catch(e){$('#err').textContent='Wrong code. Try again.';$('#go').disabled=false;$('#pin').value=''}};
  $('#go').onclick=go;$('#pin').onkeydown=e=>{if(e.key==='Enter')go()};
}
function seedView(){
  $('#app').innerHTML=`<div class="login"><h1>No list loaded yet</h1><p>Choose the dip list data file to load it once. After that everyone sees it.</p><input type="file" id="f" accept=".json"><div class="err" id="err"></div></div>`;
  $('#f').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#err').textContent='Loading, please wait...';try{const o=JSON.parse(await f.text());await backend.seed(o);location.reload()}catch(x){$('#err').textContent='Could not load that file: '+x.message}};
}
async function start(){
  $('#app').innerHTML='<div class="login"><p>Loading...</p></div>';
  try{cfg=await backend.getConfig();try{const r=await fetch('schedule.json?'+Date.now(),{cache:'no-store'});if(r.ok){const o=await r.json();cfg.weeks=o.weeks;cfg.items.forEach(i=>{if(o.every&&o.every[i.id])i.every=o.every[i.id];if(o.nums&&o.nums[i.id]!=null)i.num=String(o.nums[i.id]);if(o.fix&&o.fix[i.id])Object.assign(i,o.fix[i.id])});(o.extra||[]).forEach(x=>{if(!cfg.items.find(i=>i.id===x.id))cfg.items.push(x)})}}catch(_){}}catch(e){$('#app').innerHTML='<div class="login"><p>Could not reach the list. Check the connection and reopen.</p></div>';return}
  if(!cfg){seedView();return}
  partize();
  try{imgs=await backend.getImages()}catch(e){imgs={}}
  const t=mondayOf(new Date()),s=pd(cfg.start);weekStart=t<s?s:t;
  watch();render();
}
function watch(){
  if(unsubD)unsubD();if(unsubO)unsubO();
  const w=iso(weekStart);dips={};others=[];
  unsubD=backend.watchDips(w,m=>{dips=m;render()});
  unsubO=backend.watchOther(w,a=>{others=a;render()});
  if(unsubP){unsubP();unsubP=null}pdips=null;
  const pv=addDays(weekStart,-7);
  if(pv>=pd(cfg.start))unsubP=backend.watchDips(iso(pv),m=>{pdips=m;render()});
}
function pastDue(){
  const t=mondayOf(new Date()),st=pd(cfg.start),cur=t<st?st:t;
  if(pdips===null||weekStart>cur)return [];
  const by={};cfg.items.forEach(i=>by[i.id]=i);
  return (cfg.weeks[String(cycleWeek(addDays(weekStart,-7)))]||[]).filter(id=>!pdips[id]).map(id=>by[id]).filter(Boolean);
}
function pdCard(i){return `<div class="card pdc"><div class="top">${photo(i)}<div style="flex:1"><div class="nm">${esc(i.name)}</div><div class="sub">${i.type==='spindle'?'':esc(i.hand||'')}</div></div>${i.type==='spindle'?`<div class="snum"><small>SPINDLE</small><b>${esc(i.num)}</b></div>`:''}</div><button class="btn" data-mkp="${i.id}">MARK AS DIPPED</button></div>`}
function pdSection(){const l=pastDue();if(!l.length)return '';return `<div class="pdh"><b>PAST DUE FROM LAST WEEK (${l.length})</b><span>Scheduled the week of ${fmt(addDays(weekStart,-7))} and not marked dipped</span></div>${l.map(pdCard).join('')}<div class="pdh pdh2"><b>THIS WEEK</b></div>`}
function items(type){const ids=cfg.weeks[String(cycleWeek(weekStart))];const by={};cfg.items.forEach(i=>by[i.id]=i);return ids.map(i=>by[i]).filter(i=>i.type===type)}
function counts(){const a=items('insert'),b=items('spindle');const d=x=>x.filter(i=>dips[i.id]).length;return{ia:d(a),it:a.length,sa:d(b),st:b.length}}
function render(){
  if(!authed||!cfg)return;
  const c=counts(),done=c.ia+c.sa,total=c.it+c.st,w=cycleWeek(weekStart),end=addDays(weekStart,6);
  const range=fmt(weekStart)+(weekStart.getFullYear()!==end.getFullYear()?', '+weekStart.getFullYear():'')+' through '+fmt(end)+', '+end.getFullYear();
  const wide=window.innerWidth>=900;if(wide&&(tab==='ins'||tab==='sp'))tab='all';if(!wide&&tab==='all')tab='ins';
  let body='';
  if(tab==='all'){
    body=`<div class="cols"><section><h2>Inserts <span>${c.ia} of ${c.it} dipped</span></h2><div class="grid">${items('insert').map(card).join('')}</div></section><section><h2>Spindles <span>${c.sa} of ${c.st} dipped</span></h2><div class="grid">${items('spindle').map(card).join('')}</div></section></div>`;
  }else if(tab==='ins'||tab==='sp'){
    body=items(tab==='ins'?'insert':'spindle').map(card).join('');
  }else if(tab==='ot'){
    body=`<div class="card"><div class="nm" style="margin-bottom:8px">Anything else dipped the week of ${fmt(weekStart)}</div><div class="sub" style="font-weight:400;color:#4a5361;margin-bottom:8px">Add anything that is not on the list.</div><button class="btn" id="addo">ADD A DIP</button></div>`+others.map(o=>`<div class="card"><div class="top" style="margin:0"><div style="flex:1"><div class="nm">${esc(o.what)}</div><div class="sub">Dipped by ${esc(o.name)} at ${fmtTime(o.ts)}${o.note?'<br>Note: '+esc(o.note):''}</div></div><button class="btn2" data-del="${o.id}" style="padding:8px 12px">Remove</button></div></div>`).join('');
  }else if(tab==='hi'){
    const rows=histRows();
    body=`<div class="card"><div class="nm" style="margin-bottom:8px">Completion history</div><div class="sub" style="font-weight:400;color:#4a5361;margin-bottom:10px">Oldest first. Shows what was dipped, when, and by who.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${[[1,'This week'],[4,'Last 4 weeks'],[8,'Last 8 weeks'],[26,'Last 6 months'],[0,'Everything']].map(([n,l])=>`<button class="chip ${hrange===n?'on':''}" data-hr="${n}">${l}</button>`).join('')}</div><button class="btn" id="phi">PRINT HISTORY</button></div>`+
    (histGroups().length?histGroups().map(g=>`<div class="hwk"><b>${esc(g.title)}</b><span>${esc(g.sub)}</span></div>`+g.days.map(d=>`<div class="hdy"><span>${esc(d.lab)}</span><span>${d.rows.length} dipped</span></div><div class="card" style="margin-top:0;border-radius:0 0 10px 10px">${d.rows.map(r=>`<div class="hrw"><span class="ht">${esc(r.time)}</span><span class="hw"><b>${esc(r.what)}</b>${r.note?'<br><small>Note: '+esc(r.note)+'</small>':''}</span><span class="hm">${esc(r.name)}</span></div>`).join('')}</div>`).join('')+missBox(g,false)).join(''):`<div class="card"><div class="sub">Nothing has been marked dipped in this range yet.</div></div>`);
  }
  if(tab==='all'||tab==='ins'||tab==='sp')body=pdSection()+body;
  $('#app').innerHTML=`<div class="stick"><div class="hdr"><small>Dept 386 Dip List · Week ${w} of 4</small><h1>${range}</h1><div class="nav"><button id="pv">◀</button><button id="nx">▶</button><button id="td">Current week</button><span class="sp"></span><button id="pr">Print</button><button id="lo">Log out</button></div><div class="bar"><i style="width:${total?Math.round(done/total*100):0}%"></i></div><div class="cnt">${done} of ${total} dipped for the week of ${fmt(weekStart)}</div></div>
  <div class="tabs">${wide?`<div class="tab ${tab==='all'?'on':''}" data-t="all">Dip list ${done}/${total}</div>`:`<div class="tab ${tab==='ins'?'on':''}" data-t="ins">Inserts ${c.ia}/${c.it}</div><div class="tab ${tab==='sp'?'on':''}" data-t="sp">Spindles ${c.sa}/${c.st}</div>`}<div class="tab ${tab==='ot'?'on':''}" data-t="ot">Add Dip ${others.length||''}</div><div class="tab ${tab==='hi'?'on':''}" data-t="hi">History</div></div></div>${body}<div class="note">Signed in as ${esc(lget('dipname')||'(no name yet)')}. <a href="#" id="chn">Change name</a></div>`;
  pvArgs=[range,w];bind();printView(range,w);
}
function photo(i){const s=imgs[i.img];return `<div class="ph"${s?` data-big="${i.img}"`:''}>${s?`<img src="${s}" alt="">`:''}</div>`}
function card(i){
  const d=dips[i.id];
  const sub=i.hand||'';
  return `<div class="card${d?' isdone':''}"><div class="top">${photo(i)}<div style="flex:1"><div class="nm">${esc(i.name)}</div><div class="sub">${sub}</div></div>${i.type==='spindle'?`<div class="snum"><small>SPINDLE</small><b>${esc(i.num)}</b></div>`:''}</div>`+
   (d?`<div class="done"><span>✓ Dipped by ${esc(d.name)} at ${fmtTime(d.ts)}${d.left!=null?'<br><b>Left Hand '+d.left+' · Right Hand '+d.right+'</b>':''}${d.note?'<br>Note: '+esc(d.note):''}</span><button data-un="${i.id}">Undo</button></div>`:`<button class="btn" data-mk="${i.id}">MARK AS DIPPED</button>`)+`</div>`;
}
function printView(range,w){
  const M=d=>`${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()}`;
  const end=addDays(weekStart,6),rng=`${M(weekStart)} – ${M(end)}`;
  const short=weekStart.toLocaleDateString('en-US',{month:'long',day:'numeric'}).toUpperCase();
  const hole=s=>`<div style="position:absolute;top:50%;width:9px;height:9px;margin-top:-4.5px;border:2px solid #000;border-radius:50%;background:#fff;${s}:6px"></div>`;
  const tag=n=>`<div style="position:relative;width:112px;height:62px;border:3px solid #000;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;flex:none;background:#fff">${hole('left')}${hole('right')}${esc(n)}</div>`;
  const CB='<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:none;align-self:center"><div style="width:28px;height:28px;border:2.5px solid #000"></div><span style="font-size:8px;font-weight:800;letter-spacing:.06em">DONE</span></div>';
  const nl=l=>`<span style="display:flex;align-items:flex-end;gap:4px;height:18px"><span style="width:34px">${l}</span><span style="flex:1;border-bottom:1.5px solid #000;height:13px"></span></span>`;
  const CHK='<svg width="22" height="18" viewBox="0 0 22 18"><path d="M2 10 L8 16 L20 2" fill="none" stroke="#000" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const COLS={spindle:'96px 330px 100px 210px',insert:'96px 236px 200px 204px'};
  const qb=l=>`<span style="display:flex;align-items:flex-end;gap:6px"><span style="width:84px">${l}</span><span style="font-size:10px;font-weight:600">Qty</span><span style="flex:1;border-bottom:1.5px solid #000;height:15px"></span></span>`;
  const TOP='<div style="white-space:nowrap;font-size:11px;font-weight:600;letter-spacing:.08em;color:#222">DIP SCHEDULE · COATINGS DEPT 386 · MUSTANG METALLIZERS</div>';
  const dateBlk=`<div style="text-align:center;line-height:1.25"><div style="font-size:10px;font-weight:700;letter-spacing:.1em;white-space:nowrap">DIP SCHEDULE FOR</div><div style="font-size:14px;font-weight:800;white-space:nowrap">${rng}</div></div>`;
  const wkbar=(left,right)=>`<div class="qw"><span style="font-size:26px;font-weight:800;letter-spacing:.02em;white-space:nowrap">${left}</span>${right}</div>`;
  const row=i=>{const sp=i.type==='spindle';
    return `<div class="pr" style="grid-template-columns:${COLS[i.type]}"><div style="padding-left:8px"><div class="pp">${imgs[i.img]?`<img src="${imgs[i.img]}">`:''}</div></div>`+
    `<div style="padding-left:8px;display:flex;align-items:center;gap:14px">${sp?tag(i.num):''}<div style="font-weight:800;font-size:19px;line-height:1.15">${esc(i.name)}</div></div>`+
    (sp?`<div style="text-align:center;font-weight:800;font-size:16px">${esc(i.hand||'N/A')}</div>`:`<div style="padding:0 8px;display:flex;flex-direction:column;gap:10px;font-size:14px;font-weight:800">${qb('Left Hand')}${qb('Right Hand')}</div>`)+
    `<div style="padding-left:8px;display:flex;align-items:stretch;gap:10px;height:44px">${CB}<div style="display:flex;flex-direction:column;justify-content:space-between;font-size:11px;color:#222;font-weight:600;flex:1;padding-right:8px">${nl('Name')}${nl('Time')}</div></div></div>`};
  const th=sp=>`<div class="pth" style="grid-template-columns:${COLS[sp?'spindle':'insert']}"><div style="padding-left:8px;width:100px;text-align:center">PHOTO</div><div style="padding-left:8px">${sp?'SPINDLE # / PART NAME':'INSERT PART NAME'}</div>${sp?'<div style="text-align:center">HAND</div>':'<div style="padding-left:8px">HAND / HOW MANY DIPPED</div>'}<div style="padding-left:8px;display:flex;gap:10px;align-items:center"><span style="width:28px;display:flex;justify-content:center">${CHK}</span><span style="flex:1;text-align:center;padding-left:38px;padding-right:8px">DIPPED BY</span></div></div>`;
  const foot=(t,n)=>`<div class="pft"><div style="flex:1;border-bottom:1px solid #14181f;height:22px;display:flex;align-items:flex-end">${t}</div><b>${n}</b></div>`;
  const titleRow=(t,r)=>`<div class="qt"><h1>${t}</h1>${r}</div>`;
  const meta=`<div class="pmeta"><span>PLANT<b>Plant 1</b></span><span>ROTATION<b>Week ${w} of 4</b></span></div>`;
  const page=(title,chunk,n)=>`<div class="pg">${TOP}${wkbar('WEEK OF '+short,dateBlk)}${titleRow(title,meta)}<div style="height:8px"></div><div>${th(chunk[0].type==='spindle')}${chunk.map(row).join('')}</div>${foot('Notes / carry-over:',n?'Page '+n+' of 6':'Extra page')}</div>`;
  const G='display:grid;grid-template-columns:1fr 120px 100px 170px;gap:14px;align-items:end';
  const ul='<span style="border-bottom:1.5px solid #14181f;height:16px"></span>';
  const hd=t=>`<div style="font-size:11px;font-weight:800;letter-spacing:.08em">${t}</div>`;
  const other=`<div class="pg">${TOP}${wkbar('OTHER ITEMS DIPPED',`<div style="display:flex;align-items:flex-end;gap:8px;font-size:12px;font-weight:700"><span>WEEK OF</span><span style="width:190px;border-bottom:1.5px solid #000;height:18px;text-align:center;font-weight:800;font-size:13px">${rng}</span></div>`)}`+
    titleRow('<span style="font-size:20px">Not on the schedule. Write in anything else that was dipped.</span>','<div class="pmeta"><span>PLANT<b>Plant 1</b></span></div>')+
    `<div style="height:8px"></div><div><div style="${G};border-bottom:1px solid #000;padding-bottom:5px;height:26px;box-sizing:border-box">${hd('WHAT WAS DIPPED')}${hd('DATE')}${hd('TIME')}${hd('NAME')}</div>`+
    Array.from({length:17},()=>`<div style="${G};height:46px;padding-bottom:6px;box-sizing:border-box">${ul}${ul}${ul}${ul}</div>`).join('')+`</div>${foot('Notes:','Page 6 of 6')}</div>`;
  const ins=items('insert'),sp=items('spindle').sort((a,b)=>(+a.num)-(+b.num));
  const hand='';
  let html='',n=1;
  [ins.slice(0,6),ins.slice(6,11),ins.slice(11)].forEach(c=>{if(c.length)html+=page('Inserts',c,n++)});
  n=4;[sp.slice(0,6),sp.slice(6)].forEach(c=>{if(c.length)html+=page((w%2?'Odd':'Even')+' Spindles',c,n++)});
  html+=other;
  const pdl=pastDue();
  for(let q=0;q<pdl.length;q+=6)html+=page('Past Due From Last Week',pdl.slice(q,q+6),0);
  $('#print').innerHTML=html;
}
function histFrom(){if(!hrange)return '0000-00-00';return iso(addDays(mondayOf(new Date()),-7*(hrange-1)))}
async function loadHist(){try{hist=await backend.getHistory(histFrom())}catch(e){hist=[]}}
function histRows(){
  const by={};cfg.items.forEach(i=>by[i.id]=i);const from=histFrom();
  return hist.filter(x=>x.week>=from).map(x=>{
    let what;if(x.kind==='other')what='Other: '+x.what;else{const i=by[x.item];what=i?(i.type==='spindle'?'Spindle '+i.num+' · '+i.name:i.name+(x.left!=null?' · Left Hand '+x.left+' · Right Hand '+x.right:(i.hand?' · '+i.hand:''))):x.item}
    return {id:x.item,ts:x.ts,week:x.week,kind:x.kind,time:new Date(x.ts).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}),what,name:x.name||'',note:x.note||''};
  }).sort((a,b)=>a.ts-b.ts);
}
function histGroups(){
  const rows=histRows(),wk={},by={};cfg.items.forEach(i=>by[i.id]=i);
  rows.forEach(r=>{(wk[r.week]=wk[r.week]||[]).push(r)});
  const st=pd(cfg.start),cur0=mondayOf(new Date()),cur=cur0<st?st:cur0,f=histFrom();let s0=f==='0000-00-00'?st:pd(f);if(s0<st)s0=st;
  const keys=[];for(let d=new Date(s0);d<=cur;d=addDays(d,7))keys.push(iso(d));
  return keys.filter(k=>wk[k]||k<iso(cur)).map(k=>{
    const ws=pd(k),cw=cycleWeek(ws),ids=cfg.weeks[String(cw)]||[],list=wk[k]||[],doneIds=new Set(list.filter(r=>r.kind==='item').map(r=>r.id)),days=[];
    list.forEach(r=>{const lab=new Date(r.ts).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});let d=days[days.length-1];if(!d||d.lab!==lab){d={lab,rows:[]};days.push(d)}d.rows.push(r)});
    const missed=k<iso(cur)?ids.filter(id=>!doneIds.has(id)).map(id=>by[id]).filter(Boolean).sort((a,b)=>(a.type===b.type?(+a.num||0)-(+b.num||0):(a.type==='insert'?-1:1))).map(i=>i.type==='spindle'?'Spindle '+i.num+' · '+i.name:i.name+(i.hand?' · '+i.hand:'')):null;
    return {title:'WEEK OF '+fmt(ws).toUpperCase(),sub:fmt(ws)+' · Week '+cw+' of 4 · '+doneIds.size+' of '+ids.length+' dipped',days,missed};
  });
}
function missBox(g,pr){return g.missed===null?'':g.missed.length?`<div class="${pr?'hpm':'hmiss'}"><h3>NOT DIPPED THIS WEEK (${g.missed.length})</h3>${g.missed.map(m=>`<div>${esc(m)}</div>`).join('')}</div>`:`<div class="${pr?'hpk':'hok'}">Everything scheduled this week was dipped.</div>`}
function printHistory(){
  const groups=histGroups(),lab={1:'This week',4:'Last 4 weeks',8:'Last 8 weeks',26:'Last 6 months',0:'All history'}[hrange];
  $('#print').innerHTML=`<div class="hpr"><div style="font-size:12px;font-weight:600;letter-spacing:.08em;color:#4a5361">COATINGS DEPT 386 · MUSTANG METALLIZERS</div><h1>Dip Completion History</h1><div class="pbn" style="margin-bottom:10px"><span style="font-size:16px;font-weight:800">${lab.toUpperCase()} · OLDEST FIRST</span><span style="font-size:13px;font-weight:600">Printed ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</span></div>${groups.map(g=>`<div class="hpw"><b>${esc(g.title)}</b><span>${esc(g.sub)}</span></div>`+g.days.map(d=>`<div class="hpd"><span>${esc(d.lab)}</span><span>${d.rows.length} dipped</span></div><table>${d.rows.map(r=>`<tr><td style="width:84px">${esc(r.time)}</td><td><b>${esc(r.what)}</b>${r.note?'<div class="hn">Note: '+esc(r.note)+'</div>':''}</td><td style="width:60px">${esc(r.name)}</td></tr>`).join('')}</table>`).join('')+missBox(g,true)).join('')||'<div>Nothing dipped in this range.</div>'}</div>`;
  const back=()=>{window.removeEventListener('afterprint',back);printView(...pvArgs)};window.addEventListener('afterprint',back);
  window.print();
}
function bind(){
  document.querySelectorAll('[data-hr]').forEach(e=>e.onclick=async()=>{hrange=+e.dataset.hr;await loadHist();render()});
  if($('#phi'))$('#phi').onclick=printHistory;
  document.querySelectorAll('[data-t]').forEach(e=>e.onclick=async()=>{tab=e.dataset.t;if(tab==='hi')await loadHist();render()});
  $('#pv').onclick=()=>{const p=addDays(weekStart,-7);if(p<pd(cfg.start))return;weekStart=p;watch();render()};
  $('#nx').onclick=()=>{weekStart=addDays(weekStart,7);watch();render()};
  $('#td').onclick=()=>{const t=mondayOf(new Date()),s=pd(cfg.start);weekStart=t<s?s:t;watch();render()};
  $('#pr').onclick=()=>window.print();
  $('#lo').onclick=()=>backend.logout();
  $('#chn').onclick=async e=>{e.preventDefault();const n=await ask('Your initials or name','Initials or name',lget('dipname'));if(n){lset('dipname',n);render()}};
  document.querySelectorAll('[data-big]').forEach(p=>p.onclick=()=>{showModal(`<img src="${imgs[p.dataset.big]}" alt="" style="width:100%;border-radius:8px"><div class="row2" style="margin-top:12px"><button class="btn" id="mc">Close</button></div>`);$('#mc').onclick=hideModal;$('#modal').onclick=e=>{if(e.target.id==='modal')hideModal()}});
  document.querySelectorAll('[data-mk]').forEach(b=>b.onclick=async()=>{const it=cfg.items.find(x=>x.id===b.dataset.mk),q=it&&it.type==='insert';const f=await dipForm('Mark as dipped',false,q);if(!f)return;try{await backend.setDip(iso(weekStart),b.dataset.mk,q?{name:f.name,ts:f.ts,note:f.note,left:f.left,right:f.right}:{name:f.name,ts:f.ts,note:f.note})}catch(e){alert('Could not save. Check the connection.')}});
  document.querySelectorAll('[data-mkp]').forEach(b=>b.onclick=async()=>{const it=cfg.items.find(x=>x.id===b.dataset.mkp),q=it&&it.type==='insert';const f=await dipForm('Mark as dipped',false,q);if(!f)return;try{await backend.setDip(iso(addDays(weekStart,-7)),b.dataset.mkp,q?{name:f.name,ts:f.ts,note:f.note,left:f.left,right:f.right}:{name:f.name,ts:f.ts,note:f.note})}catch(e){alert('Could not save. Check the connection.')}});
  document.querySelectorAll('[data-un]').forEach(b=>b.onclick=async()=>{if(await yes('Undo this?','Remove the check mark for this item?'))backend.clearDip(iso(weekStart),b.dataset.un)});
  const a=$('#addo');if(a)a.onclick=async()=>{const f=await dipForm('Add another item dipped',true);if(!f)return;try{await backend.addOther(iso(weekStart),{what:f.what,name:f.name,ts:f.ts,note:f.note})}catch(e){alert('Could not save. Check the connection.')}};
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(await yes('Remove this?','Remove this item from the list?'))backend.delOther(b.dataset.del)});
}
backend.onAuth(ok=>{authed=ok;if(ok)start();else{if(unsubD)unsubD();if(unsubO)unsubO();loginView()}});
if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller;let rl=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload();}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{
    r.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{});});
    setInterval(()=>r.update().catch(()=>{}),5*60*1000);
  }).catch(()=>{});
}
