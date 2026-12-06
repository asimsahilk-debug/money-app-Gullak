/* Gullak 2.0 — all app logic. Edit, push to main, and GitHub builds a new version. */
(function(){
"use strict";
/* ===== Gullak 2.0 ===== */
const BUILD='__BUILD__',REPO='__REPO__';
const NATIVE=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const Plug=n=>NATIVE&&window.Capacitor.registerPlugin?window.Capacitor.registerPlugin(n):null;
const SMS=Plug('SmsReader'),CApp=Plug('App'),CBrowser=Plug('Browser'),ShareIn=Plug('ShareIn'),Updater=Plug('Updater');
const KEY='moneyApp.v1';
let syncT=null,autoDone=false;

const EC={food:['Groceries','🛒','#4E9A2A'],eat:['Eating out','🍔','#D85A30'],chai:['Chai and snacks','☕','#C98410'],travel:['Travel','🛺','#2F7FD1'],rent:['Rent','🏠','#8C6A55'],tools:['Software and tools','💻','#6C63D9'],bills:['Bills and recharge','📱','#179A74'],shop:['Shopping','🛍️','#CF4E7B'],health:['Health and fitness','💪','#D9443F'],learn:['Learning','📚','#534AB7'],family:['Gifts and family','🎁','#993556'],other:['Other','📦','#8C6A55']};
const ICC={client:['Client work','💼','#3B6D11'],otheri:['Other income','🪙','#BA7517']};
const CUSTOM_COL=['#2F7FD1','#D85A30','#4E9A2A','#6C63D9','#CF4E7B','#179A74','#C98410','#D9443F'];
const SRC_COL=['#3B6D11','#BA7517','#993556','#185FA5','#534AB7','#0F6E56','#A32D2D','#5F5E5A'];
const IG={dairy:['Dairy and breakfast','🥛'],fruitveg:['Fruits and vegetables','🥦'],staples:['Atta, rice and dal','🌾'],snacks:['Snacks','🍪'],drinks:['Drinks','🥤'],frozen:['Ready to eat','🍜'],meat:['Meat and eggs','🍗'],bakery:['Bakery and sweets','🍰'],household:['Household','🧴'],personal:['Personal care','🧼'],baby:['Baby care','🍼'],pharmacy:['Medicines','💊'],food:['Food','🍛'],other:['Other','📦']};
const KIND2CAT={grocery:'food',restaurant:'eat',shopping:'shop',pharmacy:'health',other:'other'};

const ST={entries:[],subs:[],loans:[],reviews:[],qa:[],pending:[],seen:[],lastScan:0,update:null,
  settings:{name:'',budget:30000,limits:{},customCats:[],monthBudgets:{},sheetUrl:'',geminiKey:'',gemModel:'',sources:[],srcMap:{}}};
const UI={tab:'home',month:ym(new Date()),open:{}};
let A=null,B=null,T=null,OV=null,busy=false;

/* ---------- icons ---------- */
const P={home:'<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11h13V9"/>',ins:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5a8 8 0 0 1 5.5 5.5H15z"/>',earn:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2"/>',rev:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 10h7"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',fwd:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M6 9l6 6 6-6"/>',send:'<path d="M12 19V5M6 11l6-6 6 6"/>',trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'};
const I=(n,s=22,w=2)=>`<svg class="i" viewBox="0 0 24 24" style="width:${s}px;height:${s}px;stroke-width:${w}">${P[n]}</svg>`;

/* ---------- basics ---------- */
function toast(t,act){document.querySelectorAll('.toast').forEach(x=>x.remove());const el=document.createElement('div');el.className='toast';el.innerHTML=`<span>${esc(t)}</span>`;
  if(act){const b=document.createElement('button');b.textContent=act.label;b.onclick=()=>{el.remove();act.fn()};el.appendChild(b)}document.body.appendChild(el);setTimeout(()=>el.remove(),act?4500:2200)}
function allCats(kind){const base=kind=='i'?ICC:EC;const o={...base};(ST.settings.customCats||[]).filter(c=>c.kind==kind).forEach((c,i)=>o[c.k]=[c.name,c.emoji||'🏷️',c.col||CUSTOM_COL[i%8]]);return o}
function cat(k){return allCats('e')[k]||allCats('i')[k]||['Other','📦','#8C6A55']}
function icn(k,s=40){const c=cat(k);return `<span class="ic" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.48)}px;background:${c[2]}24">${c[1]}</span>`}
function budgetFor(m){return (ST.settings.monthBudgets||{})[m]??ST.settings.budget??30000}
function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
function sum(a,fn=x=>+x.a||0){return a.reduce((s,x)=>s+fn(x),0)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({entries:ST.entries,subs:ST.subs,loans:ST.loans,settings:ST.settings,reviews:ST.reviews,qa:ST.qa.slice(-30),pending:ST.pending,seen:ST.seen.slice(-1500),lastScan:ST.lastScan}))}catch(e){toast('Phone storage is full')}
  if(ST.settings.sheetUrl){clearTimeout(syncT);syncT=setTimeout(syncSheet,4000)}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d){ST.entries=d.entries||[];ST.subs=d.subs||[];ST.loans=d.loans||[];ST.reviews=d.reviews||[];ST.qa=d.qa||[];ST.pending=d.pending||[];ST.seen=d.seen||[];ST.lastScan=d.lastScan||0;ST.settings={...ST.settings,...(d.settings||{})}}}catch(e){}
  const S=ST.settings;S.sources=S.sources||[];S.srcMap=S.srcMap||{};S.limits=S.limits||{};S.customCats=S.customCats||[];S.monthBudgets=S.monthBudgets||{}}
async function put(col,id,data){const arr=ST[col];const i=arr.findIndex(x=>x.id==id);const o={...data,id};if(i>=0)arr[i]=o;else arr.push(o);persist();render()}
async function del(col,id){ST[col]=ST[col].filter(x=>x.id!=id);persist();render()}
function openUrlSafe(u){openUrl(u)}

/* ---------- income sources ---------- */
function srcById(k){return (ST.settings.sources||[]).find(s=>s.k==k)}
function srcInfo(k){const s=srcById(k);return s?{name:s.name,col:s.col}:{name:'Untagged',col:'#8C6A55'}}
function srcOf(e){return e.s&&srcById(e.s)?e.s:'_none'}
function addSource(name){const S=ST.settings;const ex=S.sources.find(s=>norm(s.name)==norm(name));if(ex)return ex.k;const k='s'+Date.now().toString(36);S.sources.push({k,name:name.trim(),col:SRC_COL[S.sources.length%SRC_COL.length]});persist();return k}
function guessSource(name){const n=norm(name);if(!n)return null;const M=ST.settings.srcMap||{};if(M[n]&&srcById(M[n]))return M[n];const hit=(ST.settings.sources||[]).find(s=>n.includes(norm(s.name))||norm(s.name).includes(n.split(' ')[0]));return hit?hit.k:null}
function learnSource(name,k){if(!name||!k)return;ST.settings.srcMap[norm(name)]=k}

/* ---------- numbers ---------- */
function monthData(m){const es=ST.entries.filter(e=>e.month==m);const ex=es.filter(e=>e.t=='e'),inc=es.filter(e=>e.t=='i');
  const spent=sum(ex),income=sum(inc),budget=budgetFor(m);const now=new Date(),cm=ym(now);
  const cur=m==cm,days=dim(m),dayNow=now.getDate();const daysLeft=cur?days-dayNow+1:0;const elapsed=cur?dayNow:(m<cm?days:0);
  const spendDays=new Set(ex.map(e=>e.date)).size;const byCat={};ex.forEach(e=>byCat[e.c]=(byCat[e.c]||0)+(+e.a||0));
  const want=sum(ex.filter(e=>e.nw=='Want')),biz=sum(ex.filter(e=>e.bp=='Business'));
  const pay={};ex.forEach(e=>pay[e.pay||'Other']=(pay[e.pay||'Other']||0)+(+e.a));
  return {es,ex,inc,spent,income,budget,left:budget-spent,saved:income-spent,cur,days,daysLeft,elapsed,noSpend:Math.max(0,elapsed-spendDays),byCat,want,biz,pay}}
function earnData(m){const inc=ST.entries.filter(e=>e.t=='i'&&e.month==m);const by={};inc.forEach(e=>{const k=srcOf(e);by[k]=(by[k]||0)+(+e.a||0)});
  const total=sum(inc);const list=Object.keys(by).map(k=>({k,amt:by[k],...srcInfo(k)})).sort((a,b)=>b.amt-a.amt);return {total,list,inc}}
function months(n,end=UI.month){const o=[];for(let i=n-1;i>=0;i--)o.push(addMonths(end+'-01',-i).slice(0,7));return o}
function srcStats(k){const all=ST.entries.filter(e=>e.t=='i'&&srcOf(e)==k).sort((a,b)=>a.date.localeCompare(b.date));
  const ms=months(6,ym(new Date()));const per=ms.map(m=>sum(all.filter(e=>e.month==m)));const paidMs=per.filter(x=>x>0);const avg=paidMs.length?sum(paidMs,x=>x)/paidMs.length:0;
  const last=all.length?all[all.length-1].date:null;const cm=ym(new Date());
  const firstDays=[...new Set(all.filter(e=>e.month<cm).map(e=>e.month))].map(m=>Math.min(...all.filter(e=>e.month==m).map(e=>+e.date.slice(8)))).sort((a,b)=>a-b);
  let usual=null;if(firstDays.length>=2)usual=firstDays[Math.floor(firstDays.length/2)];
  const paidThis=all.some(e=>e.month==cm);const late=usual&&!paidThis?new Date().getDate()-usual:0;
  return {avg,last,usual,late:late>1?late:0,paidThis}}

/* ---------- Gemini ---------- */
const GEM='https://generativelanguage.googleapis.com/v1beta/';
async function pickModel(force){const S=ST.settings;if(S.gemModel&&S.gemFast&&!force)return S.gemModel;
  const r=await fetch(GEM+'models?pageSize=200',{headers:{'x-goog-api-key':S.geminiKey}});
  if(r.status==400||r.status==401||r.status==403)throw {code:'badkey'};if(!r.ok)throw {code:'net'};
  const j=await r.json();const names=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/',''));
  const ver=n=>{const m=n.match(/gemini-(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):0};const top=a=>a.sort((x,y)=>ver(y)-ver(x))[0];
  const pick=top(names.filter(n=>/^gemini-\d+(\.\d+)?-flash$/.test(n)))||top(names.filter(n=>/flash/.test(n)&&!/(preview|exp|tts|image|live|audio|embedding|lite)/.test(n)))||top(names.filter(n=>/flash/.test(n)&&!/(tts|image|live|audio|embedding)/.test(n)));
  const fast=top(names.filter(n=>/^gemini-\d+(\.\d+)?-flash-lite$/.test(n)))||top(names.filter(n=>/flash-lite/.test(n)&&!/(tts|image|live|audio|embedding)/.test(n)))||pick;
  if(!pick)throw {code:'nomodel'};S.gemModel=pick;S.gemFast=fast;S.gemThink={};persist();return pick}
/* thinking settings, from least to most: try the quickest the model accepts */
function thinkOpts(model){if(/gemini-2\./.test(model))return [{thinkingBudget:0},null];if(/lite/.test(model))return [{thinkingLevel:'minimal'},{thinkingLevel:'low'},null];return [{thinkingLevel:'minimal'},{thinkingLevel:'low'},null]}
async function gem(parts,json=true,opt={},retry=true){const S=ST.settings;if(!S.geminiKey)throw {code:'nokey'};if(!navigator.onLine)throw {code:'offline'};
  await pickModel();const model=opt.fast?(S.gemFast||S.gemModel):S.gemModel;S.gemThink=S.gemThink||{};
  const opts=thinkOpts(model);let i=S.gemThink[model]||0;
  for(;i<opts.length;i++){const gc={temperature:json?0.1:0.5,maxOutputTokens:json?8192:2048};if(json)gc.responseMimeType='application/json';if(opts[i])gc.thinkingConfig=opts[i];
    const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),opt.timeout||60000);let r;
    try{r=await fetch(GEM+'models/'+model+':generateContent',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json','x-goog-api-key':S.geminiKey},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:gc})})}
    catch(e){clearTimeout(tm);if(e.name=='AbortError')throw {code:'slow'};throw {code:'net'}}clearTimeout(tm);
    if(r.status==400){const t=await r.text();if(/API_KEY|api key/i.test(t))throw {code:'badkey'};if(/think/i.test(t)&&i<opts.length-1){S.gemThink[model]=i+1;persist();continue}throw {code:'bad',msg:t.slice(0,200)}}
    if(r.status==404&&retry){S.gemModel='';S.gemFast='';await pickModel(true);return gem(parts,json,opt,false)}
    if(r.status==429)throw {code:'limit'};if(r.status==401||r.status==403)throw {code:'badkey'};if(r.status>=500)throw {code:'busy'};if(!r.ok)throw {code:'net'};
    const j=await r.json();const txt=((j.candidates||[])[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim();if(!txt)throw {code:'empty'};
    if(!json)return txt;const clean=txt.replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');return JSON.parse(clean)}
  throw {code:'bad'}}
function gemErr(e){const c=e&&e.code;return c=='nokey'?'Add your free Gemini key in Settings first.':c=='badkey'?'Your Gemini key isn’t working. Check it in Settings.':c=='limit'?'Gemini’s free limit is used up for now. Try again in a minute.':c=='offline'?'You’re offline. Connect to the internet and try again.':c=='nomodel'?'No Gemini model found for your key.':c=='slow'?'Gemini is taking too long right now. Try again, or try a clearer, smaller screenshot.':c=='busy'?'Gemini is busy right now. Try again in a moment.':'Couldn’t read that. Try again.'}
function catKeysText(){const e=allCats('e'),i=allCats('i');return 'Expense categories: '+Object.entries(e).map(([k,c])=>k+'='+c[0]).join(', ')+'. Income categories: '+Object.entries(i).map(([k,c])=>k+'='+c[0]).join(', ')+'.'}

/* ---------- files ---------- */
function readAsDataURL(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
async function shrinkImage(dataUrl,max=1600,q=.8){const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=dataUrl});
  const sc=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}
async function fileToBill(file){const mime=file.type||'';if(/pdf/.test(mime)){if(file.size>15e6)throw {code:'big'};const d=await readAsDataURL(file);return {mime:'application/pdf',data:d.split(',')[1],name:file.name}}
  if(!/^image\//.test(mime))throw {code:'type'};const d=await shrinkImage(await readAsDataURL(file));return {mime:'image/jpeg',data:d.split(',')[1],preview:d,name:file.name}}

/* ---------- layout pieces ---------- */
function monthChip(){return `<button class="chip" data-a="month">${mName(UI.month,true)}${UI.month.slice(0,4)!=String(new Date().getFullYear())?' '+UI.month.slice(2,4):''} ${I('down',14,2.4)}</button>`}
function head(cap,title,right=''){return `<div class="r sb" style="margin-bottom:14px"><div class="f1"><div class="cap">${cap}</div><div class="h1 ell">${title}</div></div><div class="r" style="gap:7px">${right}</div></div>`}
function entryRow(e){const inc=e.t=='i';let sub;if(inc){const s=srcInfo(srcOf(e));sub=(srcOf(e)=='_none'?cat(e.c)[0]:s.name)}else sub=e.items&&e.items.length?e.items.length+' items · '+cat(e.c)[0].toLowerCase():cat(e.c)[0];
  if(e.src&&/^SMS/.test(e.src))sub+=' · SMS';
  return `<button class="row" data-a="edit" data-id="${e.id}">${inc?`<span class="ic" style="background:${srcInfo(srcOf(e)).col}24;color:${srcInfo(srcOf(e)).col};font-weight:600;font-size:16px">${esc((srcInfo(srcOf(e)).name||'?')[0].toUpperCase())}</span>`:icn(e.c)}<div class="f1"><div class="ell">${esc(e.n||cat(e.c)[0])}</div><div class="m ell">${esc(sub)}</div></div><span class="amt ${inc?'inc':''}">${inc?'+':'−'}${f(e.a)}</span></button>`}
function sortDesc(a){return a.slice().sort((x,y)=>(y.date+String(y.created||0).padStart(15,'0')).localeCompare(x.date+String(x.created||0).padStart(15,'0')))}
function groupedList(es,limit){const g={};sortDesc(es).slice(0,limit||1e9).forEach(e=>(g[e.date]=g[e.date]||[]).push(e));
  return Object.keys(g).map(d=>`<div class="r sb" style="margin:14px 2px 6px"><span class="serif" style="font-size:16px">${dLabel(d)}</span><span class="m">${sum(g[d].filter(e=>e.t=='e'))?f(sum(g[d].filter(e=>e.t=='e'))):''}</span></div><div class="tile list">${g[d].map(entryRow).join('')}</div>`).join('')}

/* ---------- HOME ---------- */
function home(){const m=UI.month,D=monthData(m),p=D.budget?Math.min(100,D.spent/D.budget*100):0,now=new Date();
  const capTxt=D.cur?now.toLocaleString('en-IN',{weekday:'long',day:'numeric',month:'short'}):mName(m);
  let h=head(capTxt,esc(ST.settings.name||'Gullak'),monthChip()+`<button class="av" data-a="settings" aria-label="Settings">${esc((ST.settings.name||'G')[0].toUpperCase())}</button>`);
  if(ST.update)h+=`<button class="tile pad r" data-a="update" style="width:100%;margin-bottom:12px;background:var(--goodBg);border-color:transparent"><span style="font-size:22px">⬆️</span><div class="f1"><div style="font-weight:600">Update available</div><div class="m">Version 2.0.${ST.update.n}. Tap to update, your data stays.</div></div>${I('fwd',18)}</button>`;
  h+=pendingCard();
  const over=D.left<0;
  h+=`<div class="pot"><div class="neck"><div class="lip"><div class="slot"></div></div><div class="throat"></div></div><div class="lay1"></div><div class="lay2"></div>
  <div class="clay" style="border-radius:34px 34px 28px 28px;padding:18px;margin-top:-2px"><div class="dots"></div><div style="position:relative">
  <div class="lt" style="font-size:12.5px">${D.cur?'In your gullak this month':over?'Over budget in '+mName(m,true):'Left over in '+mName(m,true)}</div>
  <div class="serif" style="font-size:40px;line-height:1.15;margin:3px 0 12px;${over?'color:#FFD0C2':''}">${over?'−'+f(-D.left):f(D.left)}</div>
  <div class="pbar"><div style="width:${p}%;${over?'background:#FF9C86':''}"></div></div>
  <button data-a="budget" class="lt" style="font-size:12.5px;margin-top:7px;display:block">${f(D.spent)} spent of ${f(D.budget)}${D.cur?' · '+D.daysLeft+' day'+(D.daysLeft==1?'':'s')+' left':''} <span style="opacity:.7">✎</span></button>
  ${D.cur?`<div class="cream r sb" style="padding:11px 13px;margin-top:14px"><span style="font-size:13px">Safe to spend today</span><span class="serif" style="font-size:20px">${D.left>0?f(D.left/D.daysLeft):'₹0'}</span></div>`:''}
  </div></div></div>`;
  const mu=mostUsed().slice(0,2);
  h+=`<div class="cap" style="margin-bottom:7px">Quick add</div><div class="g4" style="margin-bottom:14px">
  <button class="qa" data-a="bill"><span class="e" style="background:#FBEADF">🧾</span><span class="t">From bill</span></button>
  <button class="qa" data-a="type"><span class="e" style="background:#EEEDFE">✍️</span><span class="t">Type it</span></button>
  ${mu.map((x,i)=>`<button class="qa" data-a="quick" data-i="${i}"><span class="e" style="background:${cat(x.c)[2]}24">${cat(x.c)[1]}</span><span class="t">${esc(x.n)} ${f(x.a)}</span></button>`).join('')}
  ${mu.length<2?`<button class="qa" data-a="addinc"><span class="e" style="background:#EAF3DE">💼</span><span class="t">Income</span></button>`:''}
  ${mu.length<1?`<button class="qa" data-a="add"><span class="e" style="background:#F1E3D1">✏️</span><span class="t">Expense</span></button>`:''}</div>`;
  if(D.cur){const dow=(now.getDay()+6)%7;const mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dow);const days=[...Array(7)].map((_,i)=>ymd(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i)));
    const amts=days.map(d=>sum(ST.entries.filter(e=>e.t=='e'&&e.date==d)));const mx=Math.max(...amts,1);const tot=sum(amts,x=>x);const hi=amts.indexOf(Math.max(...amts));
    h+=`<div class="tile pad" style="margin-bottom:10px"><div class="r sb" style="margin-bottom:9px"><span class="cap">This week</span><span class="m">${f(tot)} · avg ${f(tot/(dow+1))}/day</span></div>
    <div class="week">${amts.map((a,i)=>`<div style="height:${i>dow?6:Math.max(8,a/mx*100)}%;${i==dow?'background:var(--clay);border-bottom:3px solid var(--clayD)':i==hi&&a>0?'background:var(--barHi)':''}${i>dow?';opacity:.45':''}"></div>`).join('')}</div>
    <div class="wlab">${['M','T','W','T','F','S','S'].map((d,i)=>`<span style="${i==dow?'color:var(--tx);font-weight:600':''}">${d}</span>`).join('')}</div></div>`}
  const E=earnData(m),prev=earnData(addMonths(m+'-01',-1).slice(0,7)).total;const ch=prev?Math.round((E.total-prev)/prev*100):null;
  h+=`<button class="tile pad" data-a="tab" data-t="earn" style="display:block;width:100%;margin-bottom:14px"><div class="r sb"><span class="cap">Earned in ${mName(m,true)}</span>${ch!==null&&E.total?`<span style="font-size:12px;color:${ch>=0?'var(--good)':'var(--bad)'}">${ch>=0?'↑':'↓'} ${Math.abs(ch)}%</span>`:''}</div>
  ${E.total?`<div class="serif" style="font-size:22px;color:var(--good);margin:2px 0 8px">${f(E.total)}</div><div class="sbar">${E.list.map(s=>`<span style="width:${s.amt/E.total*100}%;background:${s.col}"></span>`).join('')}</div>
  <div class="r" style="gap:12px;margin-top:8px;flex-wrap:wrap">${E.list.slice(0,3).map(s=>`<span class="leg"><i style="background:${s.col}"></i>${esc(s.name)} ${f(s.amt)}</span>`).join('')}</div>`
  :`<div class="m" style="margin-top:6px">No income logged yet. Tap + and switch to Income.</div>`}</button>`;
  const recent=sortDesc(D.es).slice(0,6);
  h+=`<div class="r sb" style="margin-bottom:2px"><span class="serif" style="font-size:18px">${D.cur?'Recent':'Entries'}</span>${D.es.length?`<button class="m" data-a="all">See all ›</button>`:''}</div>`;
  h+=recent.length?groupedList(recent):`<div class="tile empty" style="margin-top:8px">Nothing logged ${D.cur?'yet this month':'in '+mName(m)}.<br><span class="m">Tap the clay + to add your first expense.</span></div>`;
  return h}
function pendingCard(){const P=ST.pending;if(!P.length)return'';const x=P[P.length-1];
  return `<div class="tile pad" style="margin-bottom:12px;border-color:var(--onEdge)"><div class="r sb" style="margin-bottom:8px"><span class="cap">${P.length} payment${P.length>1?'s':''} found in SMS</span>${P.length>1?`<button class="m" data-a="pendall" style="text-decoration:underline">Review all</button>`:''}</div>
  <div class="r">${icn(x.c)}<div class="f1"><div class="ell" style="font-weight:600">${x.t=='i'?'+':'−'}${f(x.a)} · ${esc(x.n)}</div><div class="m ell">${esc(x.bank)} · ${dLabel(x.date)}${dup(x)?' · maybe logged':''}</div></div>
  <button class="round" data-a="pskip" data-id="${x.id}" aria-label="Skip">${I('x',18)}</button><button class="round" data-a="pok" data-id="${x.id}" aria-label="Add" style="background:var(--clay);color:#FFF3E8;border-bottom-color:var(--clayD)">${I('check',18,2.4)}</button></div></div>`}

/* ---------- INSIGHTS ---------- */
function donut(byCat,total){const r=40,c=2*Math.PI*r;let off=0;const keys=Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]);
  return `<svg width="112" height="112" viewBox="0 0 104 104" aria-label="Spending by category"><circle cx="52" cy="52" r="${r}" fill="none" stroke="var(--chipbg)" stroke-width="16"/>${total?keys.map(k=>{const l=byCat[k]/total*c;const s=`<circle cx="52" cy="52" r="${r}" fill="none" stroke="${cat(k)[2]}" stroke-width="16" stroke-dasharray="${Math.max(l-1.2,.5)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 52 52)"/>`;off+=l;return s}).join(''):''}
  <text x="52" y="50" text-anchor="middle" style="font-size:${f(total).length>8?11:13}px;font-weight:600;fill:var(--tx);font-family:var(--serif)">${f(total)}</text><text x="52" y="64" text-anchor="middle" style="font-size:9px;fill:var(--tx2)">spent</text></svg>`}
function itemStats(ex){const groups={},items={};ex.forEach(e=>(e.items||[]).forEach(it=>{const p=+it.p||0;groups[it.g||'other']=(groups[it.g||'other']||0)+p;
  const k=norm(it.n).replace(/\b\d+(\.\d+)?\s*(g|gm|kg|ml|l|ltr|pcs|pc|x)\b/g,'').replace(/\s+/g,' ').trim()||norm(it.n);const o=items[k]||(items[k]={n:it.n,q:0,p:0,g:it.g});o.q+=(+it.q||1);o.p+=p}));
  return {groups,items:Object.values(items).sort((a,b)=>b.p-a.p)}}
function insights(){const m=UI.month,D=monthData(m),lim=ST.settings.limits||{};const keys=Object.keys(D.byCat).sort((a,b)=>D.byCat[b]-D.byCat[a]);
  let h=head('Where it went','Insights',monthChip());
  h+=`<div class="tile pad r" style="gap:14px">${donut(D.byCat,D.spent)}<div class="f1" style="font-size:13px;line-height:1.95">${keys.slice(0,5).map(k=>{const L=+lim[k]||0,over=L&&D.byCat[k]>L;return `<div class="r sb"><span class="ell">${cat(k)[1]} ${esc(cat(k)[0])}</span><b class="amt" style="font-size:13.5px;${over?'color:var(--bad)':''}">${f(D.byCat[k])}${over?' !':''}</b></div>`}).join('')||'<span class="m">Nothing spent yet.</span>'}</div></div>
  <button class="m" data-a="cats" style="display:block;margin:8px 4px 12px">All categories and limits ›</button>`;
  const wantP=D.spent?Math.round(D.want/D.spent*100):0;
  h+=`<div class="g2" style="margin-bottom:10px"><div class="tile pad"><div class="cap">Wants</div><div class="serif" style="font-size:21px;${wantP>40?'color:var(--warn)':''}">${wantP}%</div><div class="m">of spending</div></div>
  <div class="tile pad"><div class="cap">No-spend days</div><div class="serif" style="font-size:21px">${D.noSpend} of ${D.elapsed}</div><div class="m">days</div></div>
  <div class="tile pad"><div class="cap">Daily average</div><div class="serif" style="font-size:21px">${f(D.elapsed?D.spent/D.elapsed:0)}</div><div class="m">per day</div></div>
  <div class="tile pad"><div class="cap">Business spend</div><div class="serif" style="font-size:21px">${f(D.biz)}</div><div class="m">for tax time</div></div></div>`;
  const IS=itemStats(D.ex);const gk=Object.keys(IS.groups).sort((a,b)=>IS.groups[b]-IS.groups[a]);
  h+=`<div class="tile pad" style="margin-bottom:10px"><div class="r sb" style="margin-bottom:6px"><span class="cap">🧾 What you actually buy</span><span class="m">from bills</span></div>
  ${IS.items.length?`<div class="wrap" style="margin:6px 0 8px">${gk.slice(0,6).map(g=>`<span class="chip" style="font-size:12px;padding:6px 10px">${(IG[g]||IG.other)[1]} ${esc((IG[g]||IG.other)[0])} <b>${f(IS.groups[g])}</b></span>`).join('')}</div>
  ${IS.items.slice(0,6).map(it=>`<div class="r sb" style="padding:5px 0;font-size:13.5px"><span class="ell f1">${(IG[it.g]||IG.other)[1]} ${esc(it.n)}</span><span class="m">${it.q}× · <b style="color:var(--tx)">${f(it.p)}</b></span></div>`).join('')}`
  :`<div class="m" style="line-height:1.5">Add a bill with “From bill” and you’ll see exactly what you buy, like snacks, milk and household items.</div>`}</div>`;
  const act=ST.subs.filter(s=>s.active!==false);const mon=sum(act,s=>s.billing=='y'?s.cost/12:+s.cost);const waste=act.filter(s=>s.using=='No'||s.using=='Barely').length;
  h+=`<button class="tile pad r" data-a="subs" style="width:100%;margin-bottom:10px"><span class="ic" style="background:var(--chipbg)">🔁</span><div class="f1"><div style="font-weight:600">Subscriptions</div><div class="m">${act.length?f(mon)+'/mo · '+act.length+' active'+(waste?' · '+waste+' you barely use':''):'Add rent, Adobe, Spotify and more'}</div></div>${I('fwd',18)}</button>`;
  const payT=sum(Object.values(D.pay),x=>x);const PC={UPI:'#6C63D9',Card:'#2F7FD1',Cash:'#4E9A2A','Bank transfer':'#8C6A55',Other:'#B39580'};
  h+=`<div class="tile pad" style="margin-bottom:10px"><div class="cap" style="margin-bottom:8px">How you paid</div>${payT?`<div class="sbar" style="height:12px;margin-bottom:9px">${Object.keys(D.pay).map(k=>`<span style="width:${D.pay[k]/payT*100}%;background:${PC[k]||'#B39580'}"></span>`).join('')}</div><div class="r" style="flex-wrap:wrap;gap:12px">${Object.keys(D.pay).map(k=>`<span class="leg"><i style="background:${PC[k]||'#B39580'}"></i>${esc(k)} ${Math.round(D.pay[k]/payT*100)}%</span>`).join('')}</div>`:'<div class="m">Nothing yet.</div>'}</div>`;
  const ms=months(6);const md=ms.map(x=>{const y=monthData(x);return{m:x,s:y.spent,i:y.income}});const mx=Math.max(1,...md.map(x=>Math.max(x.s,x.i)));
  h+=`<div class="tile pad" style="margin-bottom:10px"><div class="r sb" style="margin-bottom:10px"><span class="cap">Last 6 months</span><span class="r" style="gap:10px"><span class="leg"><i style="background:var(--clay)"></i>Spent</span><span class="leg"><i style="background:var(--good)"></i>Earned</span></span></div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;align-items:end;height:110px">${md.map(x=>`<button data-a="gomonth" data-m="${x.m}" style="display:flex;gap:3px;align-items:flex-end;justify-content:center;height:100%;${x.m==UI.month?'':'opacity:.55'}"><div style="width:11px;border-radius:4px 4px 1px 1px;background:var(--clay);height:${Math.max(2,x.s/mx*104)}px"></div><div style="width:11px;border-radius:4px 4px 1px 1px;background:var(--good);height:${Math.max(2,x.i/mx*104)}px"></div></button>`).join('')}</div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;text-align:center;font-size:11px;color:var(--cap);margin-top:5px">${md.map(x=>`<span style="${x.m==UI.month?'color:var(--tx);font-weight:600':''}">${mName(x.m,true)}</span>`).join('')}</div></div>`;
  const top=D.ex.slice().sort((a,b)=>b.a-a.a).slice(0,5);
  h+=`<div class="tile list" style="padding-top:10px"><div class="cap">Biggest expenses</div>${top.length?top.map(entryRow).join(''):'<div class="m" style="padding:8px 0">Nothing yet.</div>'}</div>`;
  return h}

/* ---------- EARNINGS ---------- */
function earnings(){const m=UI.month,E=earnData(m),prev=earnData(addMonths(m+'-01',-1).slice(0,7)).total;const diff=E.total-prev;
  let h=head('Your income','Earnings',monthChip());
  h+=`<div class="clay" style="border-bottom:5px solid var(--clayD);margin-bottom:6px"><div class="dots"></div><div style="position:relative"><div class="lt" style="font-size:12.5px">Earned in ${mName(m)}</div>
  <div class="serif" style="font-size:36px;margin:2px 0 10px">${f(E.total)}</div>
  <div style="display:flex;height:14px;border-radius:7px;overflow:hidden;gap:2px;background:var(--clayD);padding:2px">${E.total?E.list.map(s=>`<span style="width:${s.amt/E.total*100}%;min-width:6px;background:${s.col};border-radius:4px;filter:brightness(1.5) saturate(.8)"></span>`).join(''):''}</div>
  <div class="lt" style="font-size:12.5px;margin-top:8px">${prev||E.total?(diff>=0?'↑ ':'↓ ')+f(Math.abs(diff))+' vs '+mName(addMonths(m+'-01',-1).slice(0,7),true)+' · ':''}${E.list.filter(s=>s.k!='_none').length} source${E.list.filter(s=>s.k!='_none').length==1?'':'s'}</div></div></div>`;
  const un=ST.entries.filter(e=>e.t=='i'&&srcOf(e)=='_none');
  if(un.length)h+=`<button class="warnbox r" data-a="tagall" style="width:100%;margin-top:10px">🏷️ <span class="f1">${un.length} payment${un.length>1?'s':''} without a source. Tag them so each client shows up.</span>${I('fwd',16)}</button>`;
  h+=`<div class="r sb" style="margin:16px 2px 7px"><span class="cap">By source</span><button class="m" data-a="sources">Manage ›</button></div>`;
  const srcs=(ST.settings.sources||[]).map(s=>({k:s.k,name:s.name,col:s.col,amt:(E.list.find(x=>x.k==s.k)||{}).amt||0}));const nonek=E.list.find(x=>x.k=='_none');if(nonek)srcs.push(nonek);
  srcs.sort((a,b)=>b.amt-a.amt);
  h+=srcs.length?`<div class="tile list">${srcs.map(s=>{const st=s.k=='_none'?null:srcStats(s.k);const sub=!st?'Not tagged to a source':st.late&&m==ym(new Date())?`<span style="color:var(--clay);font-weight:600">Usually pays by ${st.usual}${ord(st.usual)} · ${st.late} days late</span>`:(st.avg?'Avg '+fk(st.avg)+'/mo':'')+(st.last?' · paid '+pd(st.last).toLocaleString('en-IN',{day:'numeric',month:'short'}):'');
    return `<button class="row" data-a="${s.k=='_none'?'tagall':'source'}" data-k="${s.k}"><span class="ic" style="background:${s.col}24;color:${s.col};font-weight:700;font-size:16px">${esc(s.name[0].toUpperCase())}</span><div class="f1"><div class="ell">${esc(s.name)}</div><div class="m ell">${sub}</div></div><div style="text-align:right"><div class="amt">${f(s.amt)}</div><div class="m">${E.total?Math.round(s.amt/E.total*100):0}%</div></div></button>`}).join('')}</div>`
  :`<div class="tile empty">Add who pays you, like Jack or Raju, and each one gets its own color.</div>`;
  h+=`<button class="chip" data-a="newsrc" style="margin:10px 0 14px">${I('plus',16,2.4)} Add source</button>`;
  const ms=months(6);const per=ms.map(x=>({m:x,...earnData(x)}));const mx=Math.max(1,...per.map(x=>x.total));
  h+=`<div class="tile pad"><div class="cap" style="margin-bottom:10px">Last 6 months</div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:9px;align-items:end;height:100px">
  ${per.map(x=>`<button data-a="gomonth" data-m="${x.m}" style="display:flex;flex-direction:column-reverse;gap:2px;height:100%;${x.m==m?'':'opacity:.6'}">${x.list.map(s=>`<div style="height:${Math.max(3,s.amt/mx*96)}px;background:${s.col};border-radius:4px"></div>`).join('')}</button>`).join('')}</div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:9px;text-align:center;font-size:11px;color:var(--cap);margin-top:5px">${per.map(x=>`<span style="${x.m==m?'color:var(--tx);font-weight:600':''}">${mName(x.m,true)}</span>`).join('')}</div>
  <div class="m" style="margin-top:8px">${f(sum(per,x=>x.total))} in 6 months · avg ${f(sum(per,x=>x.total)/6)}/month</div></div>`;
  return h}
function ord(n){return [,'st','nd','rd'][n%10]&&![11,12,13].includes(n)?[,'st','nd','rd'][n%10]:'th'}
function fk(n){return n>=1000?'₹'+(Math.round(n/100)/10).toLocaleString('en-IN')+'k':f(n)}

/* ---------- REVIEWS ---------- */
function reviewsTab(){const m=UI.month,key=!!ST.settings.geminiKey;const rs=ST.reviews.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const SC={Great:['var(--goodBg)','var(--good)'],Good:['#E6F1FB','#185FA5'],Okay:['var(--warnBg)','var(--warn)'],Rough:['var(--badBg)','var(--bad)']};
  let h=head('Feedback on your money','Reviews',monthChip());
  h+=`<div class="clay" style="border-bottom:5px solid var(--clayD)"><div class="dots"></div><div style="position:relative"><div class="serif" style="font-size:19px">Review my month</div><div class="lt" style="font-size:12.5px;margin:3px 0 12px">Honest feedback on ${mName(m)}${D_cur(m)?' so far':''}, from your real numbers</div>
  <button class="cream" data-a="review" style="display:block;width:100%;padding:12px;text-align:center;font-weight:600" ${busy?'disabled':''}>${busy=='review'?'Reading your month…':'Review '+mName(m,true)}</button></div></div>`;
  h+=`<div class="tile r" style="padding:8px 8px 8px 14px;margin:12px 0"><input id="ask" placeholder="Ask anything… “food spend in Nov?”" style="border:none;padding:6px 0;background:transparent" enterkeyhint="send"><button data-a="ask" aria-label="Ask" style="width:38px;height:38px;border-radius:50%;background:var(--clay);color:#FFF3E8;display:flex;align-items:center;justify-content:center;flex-shrink:0">${I('send',18,2.4)}</button></div>`;
  if(busy=='ask')h+=`<div class="bub" style="margin-bottom:10px;color:var(--tx2)">Thinking…</div>`;
  ST.qa.slice(-3).reverse().forEach(x=>h+=`<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"><div class="q">${esc(x.q)}</div><div class="bub md">${md2h(x.a)}</div></div>`);
  if(!key)h+=`<div class="warnbox" style="margin-bottom:12px">Reviews and questions use Gemini, which is free. <button data-a="keysetup" style="font-weight:600;text-decoration:underline">Set it up in 2 minutes</button></div>`;
  h+=rs.map(r=>{const sc=SC[r.score]||SC.Good;const open=UI.open[r.id];return `<div class="tile pad" style="margin-bottom:10px"><button data-a="revopen" data-id="${esc(r.id)}" style="display:block;width:100%"><div class="r sb"><span class="serif" style="font-size:16.5px">${esc(r.title)}</span>${r.score?`<span style="font-size:11.5px;padding:3px 10px;border-radius:999px;background:${sc[0]};color:${sc[1]}">${esc(r.score)}</span>`:''}</div>
  ${r.summary&&!open?`<div style="font-size:13.5px;line-height:1.6;color:var(--tx2);margin-top:6px">${esc(r.summary)}</div>`:''}</button>
  ${r.fix?`<div class="warnbox" style="margin-top:10px">🎯 ${esc(r.fix)}</div>`:''}
  ${open?`<div class="md" style="margin-top:6px">${md2h(r.body||'')}</div>`:r.body?`<button data-a="revopen" data-id="${esc(r.id)}" style="margin-top:8px;font-size:13px;color:var(--clay);font-weight:600">Read full review ›</button>`:''}</div>`}).join('');
  h+=`<button class="m" data-a="askclaude" style="display:block;margin:10px auto 0;text-decoration:underline">Or copy a summary to ask Claude</button>`;
  return h}
function D_cur(m){return m==ym(new Date())}
function compactData(){const cm=ym(new Date());const ms=months(6,cm);
  const agg=ms.map(m=>{const D=monthData(m),E=earnData(m);return {month:m,budget:D.budget,spent:Math.round(D.spent),earned:Math.round(E.total),byCategory:Object.fromEntries(Object.entries(D.byCat).map(([k,v])=>[cat(k)[0],Math.round(v)])),bySource:Object.fromEntries(E.list.map(s=>[s.name,Math.round(s.amt)])),wantsPct:D.spent?Math.round(D.want/D.spent*100):0,noSpendDays:D.noSpend}});
  const from=addMonths(today(),-3);const lines=sortDesc(ST.entries.filter(e=>e.date>=from)).slice(0,400).map(e=>[e.date,e.t=='i'?'IN':'OUT',Math.round(e.a),e.n,e.t=='i'?srcInfo(srcOf(e)).name:cat(e.c)[0],e.nw||'',e.items&&e.items.length?'items: '+e.items.slice(0,25).map(i=>i.n+' '+Math.round(i.p)).join('; '):''].join(' | '));
  const subs=ST.subs.filter(s=>s.active!==false).map(s=>s.name+' ₹'+s.cost+'/'+(s.billing=='y'?'yr':'mo')+(s.using&&s.using!='Yes'?' (using: '+s.using+')':''));
  const loans=ST.loans.filter(l=>!l.settled).map(l=>(l.dir=='lent'?'lent to ':'borrowed from ')+l.person+' ₹'+l.a+(l.due?' due '+l.due:''));
  return 'Today: '+today()+'\nMonthly totals (last 6 months, rupees): '+JSON.stringify(agg)+'\nCategory limits: '+JSON.stringify(Object.fromEntries(Object.entries(ST.settings.limits||{}).map(([k,v])=>[cat(k)[0],v])))+'\nSubscriptions: '+(subs.join('; ')||'none')+'\nOpen loans: '+(loans.join('; ')||'none')+'\nEntries, last 3 months (date | IN/OUT | amount | name | category or income source | need/want | bill items):\n'+lines.join('\n')}
async function doReview(){const m=UI.month;if(!ST.settings.geminiKey){sheetKey();return}busy='review';render();
  try{const D=monthData(m);const j=await gem([{text:`You are a warm, honest, practical money mentor for ${ST.settings.name||'the user'}, a young freelancer in India. Review their spending for ${mName(m)}${D.cur?' (month still in progress, '+D.daysLeft+' days left)':''}. Use ONLY the numbers below. Be specific and direct, simple English, no lecturing, no generic tips. Rupees with Indian formatting (₹1,25,000).
Return JSON: {"title": "${mName(m,false).split(' ')[0]} review", "score": "Great"|"Good"|"Okay"|"Rough", "summary": "1-2 sentences", "fix": "ONE specific measurable rule for ${D.cur?'the rest of this month':'next month'}", "body": "markdown using only '## ' headings, '- ' bullets, **bold** and simple | tables |. Sections: ## The numbers (small table), ## What went well, ## What hurt, ## Category check, ## What you buy (only if bill items exist), ## Income, ## Subscriptions, ## Budget tweaks"}
${compactData()}`}]);
    const r={id:'ai-'+m,title:String(j.title||mName(m)+' review'),type:'Monthly',period:m,date:today(),score:j.score,summary:j.summary,fix:j.fix,body:j.body};
    ST.reviews=ST.reviews.filter(x=>x.id!=r.id);ST.reviews.push(r);UI.open[r.id]=true;persist()}catch(e){toast(gemErr(e))}busy=false;render()}
async function doAsk(){const el=document.getElementById('ask');const q=(el&&el.value||'').trim();if(!q){toast('Type a question first');return}if(!ST.settings.geminiKey){sheetKey();return}
  busy='ask';ST._q=q;render();try{const a=await gem([{text:`You answer questions about ${ST.settings.name||'the user'}'s own money in the Gullak app. Use ONLY the data below; if it can't answer, say what's missing. Be short (2-5 sentences or a small list), exact with numbers, rupees with Indian formatting. Hinglish questions are fine; answer in the language asked.
${compactData()}
Question: ${q}`}],false,{timeout:60000});ST.qa.push({q,a,at:Date.now()});persist()}catch(e){toast(gemErr(e))}busy=false;render()}
function summaryText(m){const D=monthData(m),E=earnData(m);const keys=Object.keys(D.byCat).sort((a,b)=>D.byCat[b]-D.byCat[a]);
  return `Review my spending for ${mName(m)} like an honest, practical money mentor. I'm in India; amounts are in rupees.\n\nBudget ₹${D.budget} | Spent ₹${Math.round(D.spent)} | Earned ₹${Math.round(E.total)} (${E.list.map(s=>s.name+' ₹'+Math.round(s.amt)).join(', ')||'none'}) | Saved ₹${Math.round(D.saved)}\nWants: ${D.spent?Math.round(D.want/D.spent*100):0}% | No-spend days: ${D.noSpend} of ${D.elapsed}\nBy category: ${keys.map(k=>cat(k)[0]+' ₹'+Math.round(D.byCat[k])).join('; ')||'none'}\nBiggest: ${D.ex.slice().sort((a,b)=>b.a-a.a).slice(0,8).map(e=>e.n+' ₹'+e.a).join('; ')||'none'}\n\nTell me what went well, what hurt, and ONE rule for next month.`}

/* ---------- ADD / EDIT ---------- */
function openAdd(e,opt={}){const t=today();
  A=e?{id:e.id,t:e.t||'e',amt:String(e.a||''),n:e.n||'',c:e.c,nw:e.nw||'Need',bp:e.bp||'Personal',pay:e.pay||'UPI',date:e.date||t,s:e.s||null,receipt:e.receipt||false,src:e.src,created:e.created,items:e.items||null,fees:e.fees||null,store:e.store}
    :{t:opt.t||'e',amt:opt.a?String(opt.a):'',n:opt.n||'',c:opt.c||(opt.t=='i'?'client':null),nw:'Need',bp:'Personal',pay:'UPI',date:opt.date||t,s:opt.s||null,src:opt.src};
  showOV('add');setTimeout(()=>{const a=document.getElementById('amt');if(a&&!A.id){a.focus()}},60)}
function addView(){const cc=allCats(A.t),inc=A.t=='i',t=today(),y=ymd(new Date(Date.now()-864e5));
  const dl=A.date==t?'Today':A.date==y?'Yesterday':pd(A.date).toLocaleString('en-IN',{day:'numeric',month:'short'});
  const tg=(k,v,l)=>`<button class="chip ${A[k]==v?'on':''}" data-a="aset" data-k="${k}" data-v="${v}">${l||v}</button>`;
  let h=`<div class="hd"><button class="round" data-a="close" aria-label="Close">${I('x',18)}</button><div class="seg"><button class="${!inc?'on':''}" data-a="atype" data-v="e">Expense</button><button class="${inc?'on':''}" data-a="atype" data-v="i">Income</button></div><button class="chip" data-a="adate">${dl} ${I('down',14,2.4)}</button></div>
  <div class="clay" style="padding:18px 16px;border-bottom:5px solid var(--clayD);text-align:center"><div class="dots"></div><div style="position:relative">
  <div class="lt" style="font-size:12px">${inc?'Amount received':'Amount'}</div>
  <div class="amtin"><span>₹</span><input id="amt" inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="0" value="${esc(A.amt)}" size="${Math.max(1,(A.amt||'0').length)}"></div>
  <input id="nm" class="nmin" style="margin-top:10px" placeholder="${inc?'Who paid? Jack, Upwork…':'What was it for? Swiggy dinner…'}" value="${esc(A.n)}" autocomplete="off" enterkeyhint="done">
  <div id="sug" class="r" style="flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px"></div></div></div>`;
  if(!inc&&!A.id)h+=`<div class="r" style="gap:7px;margin-top:12px"><button class="chip" data-a="bill" style="flex:1;justify-content:center">🧾 From bill</button><button class="chip" data-a="type" style="flex:1;justify-content:center">✍️ Type it</button></div>`;
  if(inc){h+=`<div class="cap" style="margin:16px 0 7px">Who paid you</div><div class="chips">${(ST.settings.sources||[]).map(s=>`<button class="chip ${A.s==s.k?'on':''}" data-a="asrc" data-k="${s.k}"><i style="width:9px;height:9px;border-radius:3px;background:${s.col};display:inline-block"></i>${esc(s.name)}</button>`).join('')}<button class="chip" data-a="newsrc" data-from="add" style="border-style:dashed">${I('plus',15,2.4)} New source</button></div>`}
  else{const mu=A.id?[]:mostUsed();if(mu.length)h+=`<div class="cap" style="margin:16px 0 7px">⚡ Most used</div><div class="chips">${mu.map((x,i)=>`<button class="chip" data-a="afav" data-i="${i}">${cat(x.c)[1]} ${esc(x.n)} ${f(x.a)}</button>`).join('')}</div>`}
  h+=`<div class="cap" style="margin:16px 0 7px">Category</div><div class="chips" id="catrow">${Object.keys(cc).map(k=>`<button class="chip ${A.c==k?'on':''}" data-a="acat" data-v="${k}">${cc[k][1]} ${esc(cc[k][0])}</button>`).join('')}<button class="chip" data-a="newcat" style="border-style:dashed">${I('plus',15,2.4)} New</button></div>`;
  if(!inc)h+=`<div class="cap" style="margin:16px 0 7px">Details</div><div class="wrap">${tg('nw','Need')}${tg('nw','Want')}<span style="width:6px"></span>${tg('pay','UPI')}${tg('pay','Cash')}${tg('pay','Card')}${tg('pay','Bank transfer','Bank')}</div><div class="wrap" style="margin-top:7px">${tg('bp','Personal')}${tg('bp','Business')}
    <label class="chip" style="${A.receipt?'color:var(--good)':''}">📎 ${A.receipt?'Receipt added':'Receipt'}<input type="file" id="rcpt" accept="image/*" style="display:none"></label>${A.receipt&&A.id?`<button class="chip" data-a="rview">View</button>`:''}</div>`;
  if(A.items&&A.items.length)h+=`<button class="tile pad r" data-a="aitems" style="width:100%;margin-top:14px">🧾<div class="f1"><div style="font-weight:600">${A.items.length} items${A.store?' from '+esc(A.store):''}</div><div class="m ell">${esc(A.items.slice(0,4).map(i=>i.n).join(', '))}</div></div>${I('fwd',18)}</button>`;
  h+=`<div class="err" id="aerr"></div>${A.id?`<button class="btn red" data-a="adel" style="margin-top:6px">${I('trash',18)} Delete entry</button>`:''}
  <div class="savebar"><button class="btn" data-a="asave" id="asave">${I('check',20,2.4)} ${A.id?'Update':'Save'}${A.amt?' '+f(+A.amt):''}</button></div>`;
  return h}
function bindAdd(){const a=document.getElementById('amt'),n=document.getElementById('nm');if(!a)return;
  a.addEventListener('input',()=>{let v=a.value.replace(/[^\d.]/g,'');const p=v.split('.');if(p.length>2)v=p[0]+'.'+p.slice(1).join('');if(p[1]&&p[1].length>2)v=p[0]+'.'+p[1].slice(0,2);if(v.length>9)v=v.slice(0,9);a.value=v;a.size=Math.max(1,v.length||1);A.amt=v;aerr('');const s=document.getElementById('asave');if(s)s.innerHTML=I('check',20,2.4)+' '+(A.id?'Update':'Save')+(v&&+v?' '+f(+v):'')});
  a.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();n.focus()}});
  n.addEventListener('input',()=>{A.n=n.value;sug()});n.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();n.blur();if(A.c||A.t=='i')saveEntry()}});
  n.addEventListener('blur',()=>{if(A.t=='i'&&!A.s){const g=guessSource(A.n);if(g){A.s=g;document.querySelectorAll('[data-a=asrc]').forEach(x=>x.classList.toggle('on',x.dataset.k==g))}}else if(!A.c&&A.n){const g=guessCat(A.n);if(g){A.c=g;document.querySelectorAll('[data-a=acat]').forEach(x=>x.classList.toggle('on',x.dataset.v==g))}}});
  const r=document.getElementById('rcpt');if(r)r.addEventListener('change',async ev=>{const fl=ev.target.files[0];if(!fl)return;try{A.receiptData=await shrinkImage(await readAsDataURL(fl),1200,.7);A.receipt=true;rerenderKeep()}catch(e){toast('Couldn’t read that image')}})}
function aerr(t){const e=document.getElementById('aerr');if(e)e.textContent=t}
function rerenderKeep(){const y=document.getElementById('ov').scrollTop;renderOV();document.getElementById('ov').scrollTop=y}
function sug(){const el=document.getElementById('sug');if(!el)return;const q=A.n.trim().toLowerCase();if(!q){el.innerHTML='';return}
  const h=hist().filter(x=>x.t==A.t&&x.n.toLowerCase().includes(q)&&x.n.toLowerCase()!=q).sort((a,b)=>b.n.toLowerCase().startsWith(q)-a.n.toLowerCase().startsWith(q)).slice(0,4);
  el.innerHTML=h.map(x=>`<button class="chip" data-a="asug" data-n="${esc(x.n)}" style="font-size:12.5px;padding:6px 11px;background:#FFF3E8;color:#3A2418;border-color:#E5C2A4">${A.t=='i'?'💼':cat(x.c)[1]} ${esc(x.n)}</button>`).join('')}
async function saveEntry(){const a=+A.amt;if(!a||a<=0){aerr('Enter an amount first');document.getElementById('amt')?.focus();return}
  if(A.t=='i'&&!A.c)A.c='client';if(!A.c){aerr('Pick a category');document.getElementById('catrow')?.scrollIntoView({block:'center'});return}
  const id=A.id||uid('e');const nm=A.n.trim()||(A.t=='i'&&A.s?srcInfo(A.s).name:cat(A.c)[0]);
  const o={n:nm,a:Math.round(a*100)/100,c:A.c,t:A.t,date:A.date,month:A.date.slice(0,7),src:A.src||'Manual',created:A.created||Date.now(),receipt:!!A.receipt};
  if(A.t=='e'){o.nw=A.nw;o.bp=A.bp;o.pay=A.pay;if(A.items){o.items=A.items;o.fees=A.fees||[];o.store=A.store}}else{if(A.s){o.s=A.s;if(A.n.trim())learnSource(A.n,A.s)}}
  const wasNew=!A.id,rd=A.receiptData;closeOV();await put('entries',id,o);if(rd)RDB.set(id,rd);UI.month=o.month;
  toast(wasNew?(o.t=='i'?'Income saved ':'Saved ')+f(o.a):'Updated');render()}
function quickAdd(x){const id=uid('e');const t=today();put('entries',id,{n:x.n,a:+x.a,c:x.c,t:'e',date:t,month:t.slice(0,7),nw:'Need',bp:'Personal',pay:'UPI',src:'Quick',created:Date.now()});UI.month=t.slice(0,7);render();
  toast('Added '+x.n+' '+f(x.a),{label:'Undo',fn:()=>del('entries',id)})}

/* ---------- BILL ---------- */
function openBill(entry){B=entry?{stage:'edit',entryId:entry.id,res:{store:entry.store||entry.n,date:entry.date,billTotal:+entry.a,items:(entry.items||[]).map(i=>({...i,id:uid('i')})),fees:(entry.fees||[]).map(x=>({...x,id:uid('f')}))},c:entry.c,nw:entry.nw||'Need',pay:entry.pay||'UPI',bp:entry.bp||'Personal',date:entry.date,use:'items'}
  :{stage:'pick',c:'food',nw:'Need',pay:'UPI',bp:'Personal',date:today(),use:'bill'};showOV('bill')}
function billView(){const key=!!ST.settings.geminiKey;let h=`<div class="hd"><button class="round" data-a="${B.stage=='edit'&&!B.entryId&&B.file?'billback':'close'}" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">${B.entryId?'Bill items':'From bill'}</span><span style="width:38px"></span></div>`;
  if(B.stage=='pick'||B.stage=='error'){
    h+=`<div class="g3" style="margin-bottom:8px"><label class="qa"><span class="e" style="background:#FBEADF">🖼️</span><span class="t">Gallery</span><input type="file" accept="image/*" data-bill style="display:none"></label>
    <label class="qa"><span class="e" style="background:#EEEDFE">📄</span><span class="t">PDF / Files</span><input type="file" accept="image/*,application/pdf" data-bill style="display:none"></label>
    <label class="qa"><span class="e" style="background:#EAF3DE">📷</span><span class="t">Camera</span><input type="file" accept="image/*" capture="environment" data-bill style="display:none"></label></div>
    <div class="m" style="text-align:center;margin-bottom:14px">${NATIVE?'Or share a bill from Blinkit, Gmail or WhatsApp to Gullak':'Photos, screenshots and PDF invoices all work'}</div>`;
    if(B.stage=='error')h+=`<div class="warnbox" style="margin-bottom:12px">${esc(B.err)}<div class="r" style="gap:8px;margin-top:8px">${B.file?`<button class="chip" data-a="billretry">Try again</button>`:''}<button class="chip" data-a="billmanual">Enter items by hand</button></div></div>`;
    if(!key)h+=`<div class="tile pad"><div style="font-weight:600;margin-bottom:4px">✨ Turn on free bill reading</div><div class="m" style="line-height:1.5;margin-bottom:10px">Gullak uses Google Gemini to read every item and price. It’s free and takes about 2 minutes to set up.</div><button class="btn" data-a="keysetup">Set up Gemini</button><button class="m" data-a="billmanual" style="display:block;margin:10px auto 0;text-decoration:underline">Or add items by hand</button></div>`;
    else h+=`<button class="m" data-a="billmanual" style="display:block;margin:4px auto;text-decoration:underline">Add items by hand instead</button>`;
    return h}
  if(B.stage=='reading')return h+`<div class="tile pad r" style="gap:14px">${B.file&&B.file.preview?`<img class="thumb" src="${B.file.preview}" alt="">`:'<span class="ic" style="width:64px;height:64px;font-size:30px;background:var(--chipbg)">📄</span>'}<div class="f1"><div style="font-weight:600">Reading your bill…</div><div class="m">Gemini is finding every item and price. <span id="rdsec"></span></div></div></div><button class="btn ghost" data-a="billcancel" style="margin-top:14px">Cancel</button>`;
  const R=B.res,its=R.items,fees=R.fees;const itemsT=sum(its,i=>+i.p||0),feesT=sum(fees,x=>+x.p||0),calc=Math.round((itemsT+feesT)*100)/100;const billT=+R.billTotal||0;
  const match=!billT||Math.abs(calc-billT)<=1;const total=match?(billT||calc):(B.use=='bill'?billT:calc);B.total=total;
  h+=`<div class="clay" style="padding:14px 16px;border-bottom:5px solid var(--clayD);margin-bottom:4px"><div class="dots"></div><div class="r sb" style="position:relative"><button data-a="billmeta" style="text-align:left" class="f1"><div class="lt ell" style="font-size:12px">${esc(R.store||'Bill')} · ${pd(B.date).toLocaleString('en-IN',{day:'numeric',month:'short'})}${B.file?' · read by Gemini':''} ✎</div><div class="serif" style="font-size:30px">${f(total)}</div></button>
  ${its.length?(match?`<span style="background:#FFF3E8;color:#3B6D11;font-size:11.5px;padding:4px 10px;border-radius:999px;font-weight:600">✓ Total matches</span>`:`<span style="background:#FFF3E8;color:#854F0B;font-size:11.5px;padding:4px 10px;border-radius:999px;font-weight:600">Check total</span>`):''}</div></div>`;
  if(!match)h+=`<div class="warnbox" style="margin:10px 0">Items add up to <b>${f(calc)}</b>, the bill says <b>${f(billT)}</b>. Something may be missing or misread.<div class="r" style="gap:7px;margin-top:8px"><button class="chip ${B.use=='bill'?'on':''}" data-a="buse" data-v="bill">Save ${f(billT)}</button><button class="chip ${B.use=='items'?'on':''}" data-a="buse" data-v="items">Save ${f(calc)}</button></div></div>`;
  const g={};its.forEach(it=>(g[it.g||'other']=g[it.g||'other']||[]).push(it));
  Object.keys(g).sort((a,b)=>sum(g[b],i=>+i.p||0)-sum(g[a],i=>+i.p||0)).forEach(k=>{const ig=IG[k]||IG.other;h+=`<div class="cap" style="margin:14px 2px 6px">${ig[1]} ${esc(ig[0])} · ${f(sum(g[k],i=>+i.p||0))}</div><div class="tile list">${g[k].map(it=>`<div class="row"><button class="f1" data-a="bitem" data-id="${it.id}" style="text-align:left"><div class="ell">${esc(it.n)}</div>${+it.q>1?`<div class="m">× ${it.q}</div>`:''}</button><span class="amt">${f(it.p)}</span><button data-a="bitem" data-id="${it.id}" aria-label="Edit" style="color:var(--tx3)">${I('edit',17)}</button><button data-a="bdel" data-id="${it.id}" aria-label="Remove" style="color:var(--tx3)">${I('x',17)}</button></div>`).join('')}</div>`});
  if(!its.length)h+=`<div class="tile empty" style="margin-top:10px">No items yet. Add them below.</div>`;
  if(fees.length)h+=`<div class="cap" style="margin:14px 2px 6px">Charges and discounts</div><div class="tile list">${fees.map(x=>`<div class="row"><button class="f1" data-a="bfee" data-id="${x.id}" style="text-align:left">${esc(x.n)}</button><span class="amt" style="${x.p<0?'color:var(--good)':''}">${x.p<0?'−':''}${f(Math.abs(x.p))}</span><button data-a="bfdel" data-id="${x.id}" aria-label="Remove" style="color:var(--tx3)">${I('x',17)}</button></div>`).join('')}</div>`;
  h+=`<div class="r" style="gap:7px;margin:10px 0 4px"><button class="chip" data-a="bitem" data-id="">${I('plus',15,2.4)} Add item</button><button class="chip" data-a="bfee" data-id="">${I('plus',15,2.4)} Fee or discount</button></div>`;
  if(!B.entryId){const cc=allCats('e');const tg=(k,v,l)=>`<button class="chip ${B[k]==v?'on':''}" data-a="bset" data-k="${k}" data-v="${v}">${l||v}</button>`;
    h+=`<div class="cap" style="margin:16px 0 7px">Save under</div><div class="chips">${Object.keys(cc).map(k=>`<button class="chip ${B.c==k?'on':''}" data-a="bset" data-k="c" data-v="${k}">${cc[k][1]} ${esc(cc[k][0])}</button>`).join('')}</div>
    <div class="wrap" style="margin-top:8px">${tg('nw','Need')}${tg('nw','Want')}<span style="width:6px"></span>${tg('pay','UPI')}${tg('pay','Cash')}${tg('pay','Card')}${tg('bp','Business')}</div>`}
  h+=`<div class="savebar"><button class="btn" data-a="bsave">${I('check',20,2.4)} ${B.entryId?'Save items':'Save as one '+f(total)+' entry'}</button></div>`;
  return h}
function bindBill(){document.querySelectorAll('input[data-bill]').forEach(inp=>inp.addEventListener('change',async ev=>{const fl=ev.target.files[0];if(!fl)return;await startBill(fl)}))}
async function startBill(fileOrObj){try{B.file=fileOrObj.data?fileOrObj:await fileToBill(fileOrObj)}catch(e){B.stage='error';B.err=e.code=='big'?'That PDF is too big. Use one under 15 MB.':e.code=='type'?'That file type isn’t supported. Use a photo, screenshot or PDF.':'Couldn’t open that file.';renderOV();return}
  if(!ST.settings.geminiKey){B.stage='pick';renderOV();sheetKey();return}readBill()}
async function readBill(){B.stage='reading';renderOV();const my=B.file;const t0=Date.now();const tick=setInterval(()=>{const el=document.getElementById('rdsec');if(!el||B.stage!='reading'){clearInterval(tick);return}el.textContent=Math.round((Date.now()-t0)/1000)+'s'},1000);
  try{const j=await gem([{text:`You read shopping bills, invoices and order screenshots from India (Blinkit, Zepto, Swiggy Instamart, BigBasket, Amazon, Flipkart, restaurants, Swiggy/Zomato orders, pharmacies, kirana bills). Today is ${today()}.
Return JSON only: {"store": string, "date": "YYYY-MM-DD" or null, "bill_total": number (final amount actually paid, rupees), "kind": "grocery"|"restaurant"|"shopping"|"pharmacy"|"other",
"items":[{"name": short clean product name with pack size if shown, "qty": number, "price": number (total charged for this line in rupees after item discounts), "group": one of dairy, fruitveg, staples, snacks, drinks, frozen, meat, bakery, household, personal, baby, pharmacy, food, other}],
"fees":[{"name": e.g. "Delivery fee", "Handling fee", "Small cart fee", "Tip", "Taxes", "Coupon discount", "amount": number (negative for discounts)}]}
Rules: never list the subtotal, grand total, MRP savings or payment lines as items. If a line shows MRP and a lower selling price, use the price charged. Restaurant dishes use group "food". If nothing is readable, return empty items.`},{inline_data:{mime_type:my.mime,data:my.data}}],true,{fast:true,timeout:my.mime=='application/pdf'?60000:40000});
    if(B.file!==my||B.stage!='reading')return;
    const items=(j.items||[]).filter(i=>i&&i.name).map(i=>({id:uid('i'),n:String(i.name).slice(0,80),q:+i.qty||1,p:Math.round((+i.price||0)*100)/100,g:IG[i.group]?i.group:'other'}));
    const fees=(j.fees||[]).filter(x=>x&&x.name&&+x.amount).map(x=>({id:uid('f'),n:String(x.name).slice(0,40),p:Math.round(+x.amount*100)/100}));
    if(!items.length){B.stage='error';B.err='Couldn’t find any items on that bill. Try a clearer photo, or enter them by hand.';renderOV();return}
    B.res={store:j.store||'Bill',billTotal:+j.bill_total||0,items,fees};if(j.date&&/^\d{4}-\d{2}-\d{2}$/.test(j.date)&&j.date<=today())B.date=j.date;
    B.c=KIND2CAT[j.kind]||guessCat(j.store||'')||'food';B.use='bill';B.stage='edit';renderOV()}
  catch(e){if(B.file!==my)return;if(e&&e.code=='nokey'){B.stage='pick';renderOV();sheetKey();return}B.stage='error';B.err=gemErr(e);renderOV()}}
async function saveBill(){const R=B.res;if(!R.items.length&&!R.fees.length){toast('Add at least one item');return}const total=B.total;if(!total||total<=0){toast('The total is ₹0');return}
  const items=R.items.map(({id,...x})=>x),fees=R.fees.map(({id,...x})=>x);
  if(B.entryId){const e=ST.entries.find(x=>x.id==B.entryId);if(e){const o={...e,items,fees,store:R.store};delete o.id;closeOV();await put('entries',e.id,o);toast('Items saved')}return}
  const id=uid('e');const o={n:R.store||'Bill',a:total,c:B.c,t:'e',date:B.date,month:B.date.slice(0,7),nw:B.nw,bp:B.bp,pay:B.pay,src:'Bill',created:Date.now(),items,fees,store:R.store,receipt:!!(B.file&&B.file.preview)};
  const pv=B.file&&B.file.preview;closeOV();await put('entries',id,o);if(pv)RDB.set(id,pv);UI.month=o.month;toast('Saved '+f(total)+' · '+items.length+' items');render()}
function sheetItem(id){const it=id?B.res.items.find(i=>i.id==id):{id:'',n:'',q:1,p:'',g:'other'};sheet(`<div class="grab"></div><div class="serif" style="font-size:19px;margin-bottom:10px">${id?'Edit item':'Add item'}</div>
  <input id="itn" placeholder="Item name" value="${esc(it.n)}"><div class="r" style="gap:8px;margin-top:8px"><input id="itq" inputmode="decimal" placeholder="Qty" value="${it.q}" style="width:90px"><input id="itp" inputmode="decimal" placeholder="Price ₹ (line total)" value="${it.p}"></div>
  <div class="lbl">Type</div><select id="itg">${Object.entries(IG).map(([k,v])=>`<option value="${k}" ${it.g==k?'selected':''}>${v[1]} ${v[0]}</option>`).join('')}</select><div class="err" id="iterr"></div>
  <button class="btn" data-a="itsave" data-id="${it.id}">Save</button>${id?`<button class="btn red" data-a="bdel" data-id="${id}" style="margin-top:8px">Remove item</button>`:''}`);setTimeout(()=>document.getElementById(id?'itp':'itn')?.focus(),60)}
function sheetFee(id){const x=id?B.res.fees.find(i=>i.id==id):{id:'',n:'',p:''};sheet(`<div class="grab"></div><div class="serif" style="font-size:19px;margin-bottom:10px">${id?'Edit':'Fee or discount'}</div>
  <input id="fen" placeholder="Delivery fee, Tip, Coupon…" value="${esc(x.n)}"><input id="fep" inputmode="decimal" placeholder="Amount ₹ (use − for a discount)" value="${x.p}" style="margin-top:8px"><div class="err" id="feerr"></div><button class="btn" data-a="fesave" data-id="${x.id}">Save</button>`)}

/* ---------- TYPE IT ---------- */
function openType(){T={text:'',stage:'idle',rows:[]};showOV('type');setTimeout(()=>document.getElementById('tx')?.focus(),60)}
function typeView(){let h=`<div class="hd"><button class="round" data-a="close" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">Type it</span><span style="width:38px"></span></div>
  <textarea id="tx" rows="3" placeholder="chai 20, auto 60, lunch 180, kal swiggy pe 450" style="font-size:16px">${esc(T.text)}</textarea>
  <div class="m" style="margin:7px 2px 12px">Hindi, English or both · tap 🎤 on your keyboard to speak${ST.settings.geminiKey?'':' · works best with Gemini on'}</div>
  <button class="btn" data-a="tread" ${T.stage=='reading'?'disabled':''}>${T.stage=='reading'?'Reading…':'✍️ Read it'}</button>`;
  if(T.rows.length){const tot=sum(T.rows,r=>r.t=='e'?+r.a:0);h+=`<div class="cap" style="margin:18px 2px 6px">Found ${T.rows.length} entr${T.rows.length==1?'y':'ies'}</div><div class="tile list">${T.rows.map(r=>{const d=ymd(new Date(Date.now()-r.off*864e5));return `<div class="row">${r.t=='i'?'<span class="ic" style="background:var(--goodBg)">💼</span>':icn(r.c)}<button class="f1" data-a="trow" data-id="${r.id}" style="text-align:left"><div class="ell">${esc(r.n)}</div><div class="m">${esc(r.t=='i'?(r.s?srcInfo(r.s).name:'Income'):cat(r.c)[0])} · ${r.off?`<b style="color:var(--clay)">${dLabel(d)}</b>`:'Today'}</div></button><span class="amt ${r.t=='i'?'inc':''}">${f(r.a)}</span><button data-a="tdel" data-id="${r.id}" aria-label="Remove" style="color:var(--tx3)">${I('x',17)}</button></div>`}).join('')}</div>
  <div class="m" style="margin:8px 2px">Tap any line to fix it before adding</div><div class="savebar"><button class="btn" data-a="tsave">${I('check',20,2.4)} Add all ${T.rows.length}${tot?' · '+f(tot):''}</button></div>`}
  else if(T.stage=='done')h+=`<div class="warnbox" style="margin-top:14px">Couldn’t find any amounts. Write it like “chai 20, auto 60”.</div>`;
  return h}
function localParse(text){const out=[];text.split(/,|\n|;| and | aur | & /i).map(s=>s.trim()).filter(Boolean).forEach(p=>{const m=p.match(/(\d[\d,]*(?:\.\d+)?)/);if(!m)return;const a=+m[1].replace(/,/g,'');if(!a)return;
  let off=/\b(kal|yesterday)\b/i.test(p)?1:/\b(parso|parson)\b/i.test(p)?2:0;let n=p.replace(m[0],'').replace(/\b(kal|yesterday|parso|parson|aaj|today|rs|inr|rupees?|pe|par|ka|ki|ke|me|mein|for|on|spent|paid|diye|liya|ko)\b|₹/gi,' ').replace(/\s+/g,' ').trim();
  const inc=/\b(received|got paid|salary|mila|aaya|payment from)\b/i.test(p);n=n?n.replace(/\b\w/g,c=>c.toUpperCase()):(inc?'Income':'Expense');
  let c=guessCat(n)||(/lunch|dinner|breakfast|khana|food|biryani|thali/i.test(n)?'eat':/auto|cab|bus|train|metro/i.test(n)?'travel':/milk|doodh|sabzi|vegetable|atta|rice|dal/i.test(n)?'food':'other');
  out.push({id:uid('r'),n,a,t:inc?'i':'e',c:inc?'client':c,off,nw:'Need',s:inc?guessSource(n):null})});return out}
async function typeRead(){const tx=document.getElementById('tx');T.text=(tx&&tx.value||'').trim();if(!T.text){toast('Write something first');return}
  if(!ST.settings.geminiKey){T.rows=localParse(T.text);T.stage='done';renderOV();return}
  T.stage='reading';renderOV();
  try{const j=await gem([{text:`Turn this note about money into separate entries. It may be Hindi, Hinglish or English. Today is ${today()}.
Return JSON {"entries":[{"name": short Title Case name, "amount": number in rupees, "type": "expense"|"income", "category": category key, "days_ago": 0 for today, 1 for yesterday or "kal" (when past tense), 2 for "parso", "need_or_want": "Need"|"Want"}]}.
${catKeysText()} Restaurants, Swiggy, Zomato, lunch or dinner outside = eat. Auto, Ola, Uber, Rapido, petrol, metro = travel. Milk, vegetables, Blinkit, Zepto = food.
Note: """${T.text}"""`}],true,{fast:true,timeout:25000});
    T.rows=(j.entries||[]).filter(e=>+e.amount>0).map(e=>{const inc=e.type=='income';const cc=allCats(inc?'i':'e');return {id:uid('r'),n:String(e.name||'Entry').slice(0,60),a:+e.amount,t:inc?'i':'e',c:cc[e.category]?e.category:(inc?'client':guessCat(e.name)||'other'),off:Math.max(0,Math.min(30,+e.days_ago||0)),nw:e.need_or_want=='Want'?'Want':'Need',s:inc?guessSource(e.name):null}})}
  catch(e){T.rows=localParse(T.text);toast(gemErr(e)+' Used the simple reader instead.')}T.stage='done';renderOV()}
async function typeSave(){const n=T.rows.length;let i=0;for(const r of T.rows){const d=ymd(new Date(Date.now()-r.off*864e5));const o={n:r.n,a:r.a,c:r.c,t:r.t,date:d,month:d.slice(0,7),src:'Typed',created:Date.now()+i++};
  if(r.t=='e'){o.nw=r.nw;o.bp='Personal';o.pay='UPI'}else if(r.s)o.s=r.s;ST.entries.push({...o,id:uid('e')})}persist();closeOV();UI.month=ym(new Date());render();toast('Added '+n+' entr'+(n==1?'y':'ies'))}
function sheetTRow(id){const r=T.rows.find(x=>x.id==id);if(!r)return;const cc=allCats(r.t);sheet(`<div class="grab"></div><div class="serif" style="font-size:19px;margin-bottom:10px">Fix entry</div>
  <input id="trn" value="${esc(r.n)}" placeholder="Name"><input id="tra" inputmode="decimal" value="${r.a}" placeholder="Amount ₹" style="margin-top:8px">
  <div class="lbl">${r.t=='i'?'Income type':'Category'}</div><select id="trc">${Object.entries(cc).map(([k,c])=>`<option value="${k}" ${r.c==k?'selected':''}>${c[1]} ${esc(c[0])}</option>`).join('')}</select>
  ${r.t=='i'?`<div class="lbl">Source</div><select id="trs"><option value="">None</option>${(ST.settings.sources||[]).map(s=>`<option value="${s.k}" ${r.s==s.k?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`:''}
  <div class="lbl">When</div><select id="tro">${[0,1,2,3,4,5,6].map(o=>`<option value="${o}" ${r.off==o?'selected':''}>${dLabel(ymd(new Date(Date.now()-o*864e5)))}</option>`).join('')}</select>
  <button class="btn" data-a="trsave" data-id="${id}" style="margin-top:14px">Done</button>`)}

/* ---------- ALL ENTRIES / SUBS / LOANS / SETTINGS ---------- */
function allView(){const D=monthData(UI.month);const q=(OV.q||'').toLowerCase(),fl=OV.f||'all';let es=D.es.filter(e=>(fl=='all'||(fl=='e'?e.t=='e':e.t=='i'))&&(!q||(e.n||'').toLowerCase().includes(q)||cat(e.c)[0].toLowerCase().includes(q)||(e.items||[]).some(i=>i.n.toLowerCase().includes(q))));
  return `<div class="hd"><button class="round" data-a="close" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">${mName(UI.month)}</span>${monthChip()}</div>
  <div class="tile r" style="padding:4px 12px;margin-bottom:10px">${I('search',18)}<input id="srch" placeholder="Search entries and bill items" value="${esc(OV.q||'')}" style="border:none;background:transparent;padding:9px 0"></div>
  <div class="r" style="gap:7px"><button class="chip ${fl=='all'?'on':''}" data-a="allf" data-v="all">All</button><button class="chip ${fl=='e'?'on':''}" data-a="allf" data-v="e">Spent ${f(D.spent)}</button><button class="chip ${fl=='i'?'on':''}" data-a="allf" data-v="i">Earned ${f(D.income)}</button></div>
  ${es.length?groupedList(es):'<div class="tile empty" style="margin-top:12px">Nothing here.</div>'}`}
function daysTo(d){return Math.round((pd(d)-pd(today()))/864e5)}
function subsView(){const act=ST.subs.filter(s=>s.active!==false);const mon=sum(act,s=>s.billing=='y'?s.cost/12:+s.cost);const waste=act.filter(s=>s.using=='No'||s.using=='Barely');const wasteY=sum(waste,s=>s.billing=='y'?+s.cost:s.cost*12);
  const list=ST.subs.slice().sort((a,b)=>(b.active!==false)-(a.active!==false)||(a.next||'9').localeCompare(b.next||'9'));
  return `<div class="hd"><button class="round" data-a="close" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">Subscriptions</span><button class="chip" data-a="subedit" data-id="">${I('plus',15,2.4)} Add</button></div>
  <div class="clay" style="border-bottom:5px solid var(--clayD);margin-bottom:12px"><div class="dots"></div><div style="position:relative"><div class="lt" style="font-size:12.5px">You pay every month</div><div class="serif" style="font-size:34px;margin:2px 0 4px">${f(mon)}</div><div class="lt" style="font-size:12.5px">${f(mon*12)} a year · ${act.length} active</div>
  ${waste.length?`<div class="cream" style="padding:11px 13px;margin-top:12px;font-size:13px">You barely use <b>${waste.length}</b> of these. Cancelling saves <b>${f(wasteY)}</b> a year.</div>`:''}</div></div>
  ${list.length?`<div class="tile list">${list.map(s=>{const dd=s.next?daysTo(s.next):null,soon=dd!==null&&dd>=0&&dd<=7,off=s.active===false;
    return `<button class="row" data-a="subedit" data-id="${s.id}" style="${off?'opacity:.5':''}">${icn(s.cat||'tools')}<div class="f1"><div class="ell">${esc(s.name)}${s.auto&&!off?' <span class="m">· auto</span>':''}</div><div class="m ell" style="${soon?'color:var(--clay);font-weight:600':''}">${off?'Cancelled':s.next?(dd<0?'Renewed':dd==0?'Renews today':dd==1?'Renews tomorrow':'Renews in '+dd+' days')+' · '+pd(s.next).toLocaleString('en-IN',{day:'numeric',month:'short'}):'No date'}${s.using&&s.using!='Yes'?' · '+s.using.toLowerCase()+' used':''}</div></div><div style="text-align:right"><div class="amt">${f(s.cost)}</div><div class="m">${s.billing=='y'?'yearly':'monthly'}</div></div></button>`}).join('')}</div>`
  :`<div class="tile empty">Add rent, Adobe, Spotify, your phone plan and anything else you pay regularly. Turn on auto-add and it logs itself.</div>`}`}
function loansView(){const open=ST.loans.filter(l=>!l.settled);const owed=sum(open.filter(l=>l.dir=='lent')),owe=sum(open.filter(l=>l.dir=='borrowed'));
  return `<div class="hd"><button class="round" data-a="close" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">Lent and borrowed</span><button class="chip" data-a="loanedit" data-id="">${I('plus',15,2.4)} Add</button></div>
  <div class="g2" style="margin-bottom:12px"><div class="goodbox"><div class="cap" style="color:inherit">People owe you</div><div class="serif" style="font-size:21px">${f(owed)}</div></div><div class="warnbox" style="background:var(--badBg);color:var(--bad)"><div class="cap" style="color:inherit">You owe</div><div class="serif" style="font-size:21px">${f(owe)}</div></div></div>
  ${open.length?`<div class="tile list">${open.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).map(l=>{const od=l.due&&l.due<today();return `<button class="row" data-a="loanedit" data-id="${l.id}"><span class="ic" style="background:${l.dir=='lent'?'var(--goodBg)':'var(--badBg)'}">${l.dir=='lent'?'↗️':'↙️'}</span><div class="f1"><div class="ell">${esc(l.person)}</div><div class="m" style="${od?'color:var(--bad);font-weight:600':''}">${l.dir=='lent'?'Owes you':'You owe'}${l.due?' · '+(od?'overdue since ':'due ')+pd(l.due).toLocaleString('en-IN',{day:'numeric',month:'short'}):''}</div></div><span class="amt">${f(l.a)}</span></button>`}).join('')}</div>`:'<div class="tile empty">Nothing open. Nice.</div>'}`}
function settingsView(){const S=ST.settings;const r=(a,ic,t,s,bg='var(--chipbg)')=>`<button class="row" data-a="${a}"><span class="ic" style="background:${bg}">${ic}</span><div class="f1"><div>${t}</div>${s?`<div class="m ell">${s}</div>`:''}</div>${I('fwd',17)}</button>`;
  const open=ST.loans.filter(l=>!l.settled);const act=ST.subs.filter(s=>s.active!==false).length;
  return `<div class="hd"><button class="round" data-a="close" aria-label="Back">${I('back',18)}</button><span class="serif" style="font-size:19px">Settings</span><span style="width:38px"></span></div>
  <div class="cap" style="margin-bottom:7px">AI bill reading</div><div class="tile pad" style="margin-bottom:14px"><div class="r sb"><div class="r"><span class="ic" style="background:#E6F1FB">✨</span><div><div>Google Gemini</div><div class="m" style="${S.geminiKey?'color:var(--good)':''}">${S.geminiKey?'Connected · free'+(S.gemFast?' · bills: '+esc(S.gemFast):''):'Not set up'}</div></div></div><button class="chip" data-a="keysetup">${S.geminiKey?'Change':'Set up'}</button></div>
  <div class="m" style="margin-top:9px;line-height:1.5;font-size:11.5px">Only the bills, typed notes and questions you send go to Google, plus the spending numbers a review or question needs. On the free tier Google may use them to improve its products. Everything else stays on your phone.</div></div>
  <div class="cap" style="margin-bottom:7px">Money</div><div class="tile list" style="margin-bottom:14px">
  ${r('name','👤','Your name',esc(S.name))}${r('budget','💰','Monthly budget',f(S.budget))}${r('sources','💼','Income sources',(S.sources||[]).map(s=>esc(s.name)).join(', ')||'None yet','#EAF3DE')}${r('subs','🔁','Subscriptions',act+' active')}${r('loans','🤝','Lent and borrowed',open.length?f(sum(open.filter(l=>l.dir=='lent')))+' owed to you':'Nothing open','#FAEEDA')}${r('cats','🏷️','Categories and limits',Object.keys(S.limits||{}).filter(k=>+S.limits[k]).length+' limits set','#EEEDFE')}</div>
  <div class="cap" style="margin-bottom:7px">App</div><div class="tile list" style="margin-bottom:14px">
  ${r('sms','📋','Paste bank SMS','Add from copied messages')}${r('sheet','📗','Google Sheet backup',S.sheetUrl?'On':'Off · optional')}${r('backup','💾','Backup and restore','Copy all your data, or restore it')}${r('export','📤','Export as spreadsheet','CSV for Sheets or Excel')}${r('importcsv','📥','Import entries','From a CSV')}${r('share','🔗','Share Gullak','Send the download link')}${NATIVE?r('checkupd','⬆️','Version 2.0.'+esc(BUILD),ST.update?'<span style="color:var(--clay);font-weight:600">Update available · 2.0.'+ST.update.n+'</span>':'Check for updates'):''}</div>`}

/* ---------- sheets ---------- */
function sheet(html){const s=document.getElementById('sh');s.innerHTML=`<div class="sheet" role="dialog">${html}</div>`;s.classList.add('show')}
function closeSheet(){const s=document.getElementById('sh');s.classList.remove('show');s.innerHTML=''}
function shTitle(t){return `<div class="grab"></div><div class="r sb" style="margin-bottom:12px"><span class="serif" style="font-size:19px">${t}</span><button data-a="shclose" aria-label="Close" style="padding:4px">${I('x',20)}</button></div>`}
function sheetKey(){const S=ST.settings;sheet(shTitle('Free bill reading with Gemini')+`<div class="md" style="margin-bottom:8px"><p>Gullak uses Google Gemini to read bills, typed notes and your monthly review. It’s free. You need your own key:</p><ul><li>Open <b>aistudio.google.com/apikey</b> and sign in with your Google account</li><li>Tap <b>Create API key</b>, then copy it</li><li>Paste it below</li></ul></div>
  <button class="btn ghost" data-a="openkey" style="margin-bottom:10px">Open Google AI Studio</button><input id="gk" placeholder="Paste your key (starts with AIza…)" value="${esc(S.geminiKey||'')}" autocomplete="off" spellcheck="false"><div class="err" id="gkerr"></div>
  <button class="btn" data-a="keysave" id="keysave">Save and test</button>${S.geminiKey?`<button class="btn red" data-a="keydel" style="margin-top:8px">Remove key</button>`:''}
  <div class="m" style="margin-top:10px;line-height:1.5;font-size:11.5px">Your key stays on this phone. On the free tier, Google may use what you send to improve its products.</div>`)}
function sheetMonth(){const cm=ym(new Date());const set=new Set(months(12,cm));ST.entries.forEach(e=>set.add(e.month));const L=[...set].filter(m=>m<=cm).sort().reverse();
  sheet(shTitle('Pick a month')+`<div class="g3">${L.map(m=>`<button class="chip ${m==UI.month?'on':''}" data-a="setmonth" data-m="${m}" style="justify-content:center">${mName(m,true)} ${m.slice(2,4)}</button>`).join('')}</div>`)}
function sheetDate(){const t=today(),y=ymd(new Date(Date.now()-864e5));sheet(shTitle('When was it?')+`<div class="r" style="gap:8px;margin-bottom:10px"><button class="chip ${A.date==t?'on':''}" data-a="setdate" data-v="${t}">Today</button><button class="chip ${A.date==y?'on':''}" data-a="setdate" data-v="${y}">Yesterday</button></div><input type="date" id="dpick" value="${A.date}" max="${t}"><button class="btn" data-a="setdate" data-v="" style="margin-top:10px">Use this date</button>`)}
function sheetBudget(){sheet(shTitle('Monthly budget')+`<div class="m" style="margin-bottom:8px">How much you want to spend in a month</div><input id="bud" inputmode="numeric" value="${budgetFor(UI.month)}"><label class="r m" style="gap:8px;margin-top:10px"><input type="checkbox" id="budthis" style="width:auto"> Only for ${mName(UI.month)}</label><div class="err" id="berr"></div><button class="btn" data-a="budsave">Save budget</button>`)}
function sheetCats(){const cc=allCats('e'),L=ST.settings.limits||{},D=monthData(UI.month);sheet(shTitle('Categories and limits')+`<div class="m" style="margin-bottom:8px">Leave blank for no limit. Amber at 80%, red when you go over.</div>${Object.keys(cc).map(k=>{const v=D.byCat[k]||0,l=+L[k]||0,pc=l?v/l*100:0;return `<div class="row">${icn(k,36)}<div class="f1"><div class="ell" style="font-size:14px">${esc(cc[k][0])}</div><div class="m">${f(v)} in ${mName(UI.month,true)}</div>${l?`<div class="bar" style="height:5px;border-radius:3px;background:var(--chipbg);margin-top:4px"><div style="height:5px;border-radius:3px;width:${Math.min(100,pc)}%;background:${pc>100?'var(--bad)':pc>=80?'#EF9F27':'var(--good)'}"></div></div>`:''}</div><input data-lim="${k}" inputmode="numeric" placeholder="No limit" value="${L[k]||''}" style="width:110px;text-align:right">${String(k).startsWith('c')&&!EC[k]?`<button data-a="catdel" data-k="${k}" aria-label="Remove category" style="color:var(--tx3)">${I('trash',17)}</button>`:''}</div>`}).join('')}<button class="btn" data-a="limsave" style="margin-top:12px">Save limits</button>`)}
function sheetNewCat(){sheet(shTitle('New category')+`<div class="r" style="gap:8px"><input id="ncemo" maxlength="2" placeholder="🏷️" style="width:64px;text-align:center"><input id="ncname" placeholder="Gym, Pets, Rent…"></div><div class="err" id="ncerr"></div><button class="btn" data-a="ncok">Add category</button>`);setTimeout(()=>document.getElementById('ncname')?.focus(),60)}
function sheetSources(){const S=ST.settings;sheet(shTitle('Income sources')+(S.sources.length?`<div class="tile list">${S.sources.map(s=>`<button class="row" data-a="source" data-k="${s.k}"><span class="ic" style="background:${s.col}24;color:${s.col};font-weight:700">${esc(s.name[0].toUpperCase())}</span><div class="f1">${esc(s.name)}</div>${I('fwd',17)}</button>`).join('')}</div>`:'<div class="empty">No sources yet.</div>')+`<button class="btn" data-a="newsrc" style="margin-top:12px">${I('plus',18,2.4)} Add source</button>`)}
function sheetNewSrc(from){sheet(shTitle('New income source')+`<div class="m" style="margin-bottom:8px">A client, a platform, or anything that pays you</div><input id="srcname" placeholder="Jack, Raju, YouTube…"><div class="err" id="srcerr"></div><button class="btn" data-a="srcok" data-from="${from||''}">Add source</button>`);setTimeout(()=>document.getElementById('srcname')?.focus(),60)}
function sheetSource(k){const s=srcById(k);if(!s)return;const st=srcStats(k);const pays=sortDesc(ST.entries.filter(e=>e.t=='i'&&e.s==k)).slice(0,12);
  sheet(shTitle(esc(s.name))+`<div class="m" style="margin-bottom:10px">${st.avg?'Avg '+f(st.avg)+'/month · ':''}${st.usual?'usually pays by the '+st.usual+ord(st.usual):''}</div>
  <input id="srcren" value="${esc(s.name)}"><div class="lbl">Color</div><div class="r" style="gap:8px;flex-wrap:wrap">${SRC_COL.map(c=>`<button data-a="srccol" data-k="${k}" data-c="${c}" style="width:34px;height:34px;border-radius:50%;background:${c};${s.col==c?'outline:3px solid var(--tx);outline-offset:2px':''}" aria-label="Color"></button>`).join('')}</div>
  <button class="btn" data-a="srcsave" data-k="${k}" style="margin-top:14px">Save</button>
  ${pays.length?`<div class="lbl">Recent payments</div><div class="tile list">${pays.map(entryRow).join('')}</div>`:''}
  <button class="btn red" data-a="srcdel" data-k="${k}" style="margin-top:12px">Delete source</button>`)}
function sheetTag(){const un=sortDesc(ST.entries.filter(e=>e.t=='i'&&srcOf(e)=='_none')).slice(0,40);const S=ST.settings;
  sheet(shTitle('Tag your income')+(S.sources.length?'':`<div class="warnbox" style="margin-bottom:10px">Add a source first, like Jack or Raju.</div>`)+`<div class="m" style="margin-bottom:8px">Pick who paid. Gullak remembers the name and tags future payments from them.</div>
  ${un.map(e=>`<div class="tile pad" style="margin-bottom:8px"><div class="r sb"><div class="f1"><div class="ell">${esc(e.n)}</div><div class="m">${dLabel(e.date)}</div></div><span class="amt inc">${f(e.a)}</span></div><div class="chips" style="margin:8px -12px 0;padding:0 12px">${S.sources.map(s=>`<button class="chip" data-a="tagset" data-id="${e.id}" data-k="${s.k}" style="font-size:12.5px;padding:6px 10px"><i style="width:8px;height:8px;border-radius:2px;background:${s.col};display:inline-block"></i>${esc(s.name)}</button>`).join('')}<button class="chip" data-a="tagnew" data-id="${e.id}" style="font-size:12.5px;padding:6px 10px;border-style:dashed">+ “${esc(e.n.slice(0,16))}”</button></div></div>`).join('')||'<div class="empty">All tagged.</div>'}`)}
function sheetSub(s){const x=s||{name:'',cost:'',billing:'m',next:today(),cat:'tools',bp:'Personal',using:'Yes',auto:true,active:true};window._sub={...x};const cc=allCats('e');
  const seg=(k,opts)=>`<div class="r" style="gap:7px;flex-wrap:wrap">${opts.map(([v,l])=>`<button class="chip ${x[k]==v?'on':''}" data-a="sseg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  sheet(shTitle(s?'Edit subscription':'New subscription')+`<input id="sname" placeholder="Name, like Adobe or Rent" value="${esc(x.name)}"><input id="scost" inputmode="numeric" placeholder="Cost ₹" value="${x.cost}" style="margin-top:8px">
  <div class="lbl">Billing</div>${seg('billing',[['m','Monthly'],['y','Yearly']])}<div class="lbl">Next payment</div><input id="snext" type="date" value="${x.next||''}">
  <div class="lbl">Category</div><select id="scat">${Object.keys(cc).map(k=>`<option value="${k}" ${x.cat==k?'selected':''}>${cc[k][1]} ${esc(cc[k][0])}</option>`).join('')}</select>
  <div class="lbl">Still using it?</div>${seg('using',[['Yes','Yes'],['Barely','Barely'],['No','No']])}<div class="lbl">Personal or business</div>${seg('bp',[['Personal','Personal'],['Business','Business']])}
  <button class="row" data-a="stog" data-k="auto" style="margin-top:8px"><div class="f1"><div>Auto-add as expense</div><div class="m">Logs itself on the payment date</div></div><span class="sw ${x.auto?'on':''}" id="sw-auto"></span></button>
  <button class="row" data-a="stog" data-k="active"><div class="f1"><div>Active</div><div class="m">Turn off when you cancel it</div></div><span class="sw ${x.active!==false?'on':''}" id="sw-active"></span></button>
  <div class="err" id="serr"></div><button class="btn" data-a="subsave" data-id="${s?s.id:''}">Save</button>${s?`<button class="btn red" data-a="subdel" data-id="${s.id}" style="margin-top:8px">Delete</button>`:''}`)}
function sheetLoan(l){const x=l||{person:'',a:'',dir:'lent',date:today(),due:'',settled:false};window._loan={...x};
  sheet(shTitle(l?'Edit':'Lent or borrowed')+`<div class="r" style="gap:7px">${[['lent','I lent'],['borrowed','I borrowed']].map(([v,t])=>`<button class="chip ${x.dir==v?'on':''}" data-a="lseg" data-v="${v}">${t}</button>`).join('')}</div>
  <input id="lp" placeholder="Person" value="${esc(x.person)}" style="margin-top:10px"><input id="la" inputmode="numeric" placeholder="Amount ₹" value="${x.a}" style="margin-top:8px"><div class="lbl">Pay back by (optional)</div><input id="ld" type="date" value="${x.due||''}">
  <div class="err" id="lerr"></div><button class="btn" data-a="loansave" data-id="${l?l.id:''}">Save</button>${l?`<button class="btn ghost" data-a="loanpaid" data-id="${l.id}" style="margin-top:8px">Mark as settled</button><button class="btn red" data-a="loandel" data-id="${l.id}" style="margin-top:8px">Delete</button>`:''}`)}
function sheetSmsPaste(){window._sms=[];sheet(shTitle('Paste bank SMS')+`<div class="m" style="margin-bottom:8px">Long-press a bank or UPI message, tap Copy, and paste it here. You can paste several.</div><textarea id="smstxt" rows="5" placeholder="Rs.450.00 debited from A/c XX1234 to ZOMATO on 22-11-26…"></textarea><button class="btn" data-a="smsread" style="margin-top:10px">Read messages</button><div id="smsout"></div>`)}
function renderSmsList(){const L=window._sms,el=document.getElementById('smsout');if(!el)return;if(!L.length){el.innerHTML='<div class="empty">No amount found. Paste the full bank message.</div>';return}
  el.innerHTML=`<div class="lbl">${L.length} found</div>`+L.map((x,i)=>`<div class="tile pad" style="margin-bottom:8px;${x.keep?'':'opacity:.45'}"><div class="r">${icn(x.c,36)}<div class="f1"><div class="ell" style="font-weight:600">${x.t=='i'?'+':'−'}${f(x.a)} · ${esc(x.n)}</div><div class="m">${esc(x.bank)} · ${dLabel(x.date)}${dup(x)?' · maybe logged':''}</div></div><button class="round" data-a="smskeep" data-i="${i}">${x.keep?I('check',18,2.4):I('x',18)}</button></div></div>`).join('')+`<button class="btn" data-a="smsadd">Add ${L.filter(x=>x.keep).length}</button>`}
function sheetSmsIntro(){sheet(shTitle('SMS reading (beta)')+`<div class="md"><p>Gullak can pick up payment messages from your bank and offer to log them. Messages never leave your phone.</p><p>If Android blocks it: long-press the Gullak icon → <b>App info</b> → <b>⋮</b> → <b>Allow restricted settings</b>, then <b>Permissions → SMS → Allow</b>.</p></div><button class="btn" data-a="smsallow" style="margin-top:8px">Allow SMS access</button>`)}
function sheetBackup(){const j=JSON.stringify({app:'gullak',v:2,exported:new Date().toISOString(),entries:ST.entries,subs:ST.subs,loans:ST.loans,settings:{...ST.settings,geminiKey:''}});
  sheet(shTitle('Backup and restore')+`<div class="lbl" style="margin-top:0">Backup</div><div class="m" style="margin-bottom:8px">${ST.entries.length} entries. Copy this and keep it in your notes or a WhatsApp message to yourself.</div><textarea id="bkout" rows="4" readonly style="font-size:11px;font-family:monospace">${esc(j)}</textarea><button class="btn" data-a="bkcopy" style="margin-top:8px">${I('copy',18)} Copy backup</button>
  <div class="lbl">Restore</div><div class="m" style="margin-bottom:8px">Paste a backup here. This replaces everything in the app.</div><textarea id="bkin" rows="4" style="font-size:11px;font-family:monospace"></textarea><div class="err" id="bkerr"></div><button class="btn red" data-a="restore">Restore from backup</button>`)}
function sheetExport(){const rows=[['Date','Item','Amount','Type','Category','Source','Need/Want','Business/Personal','Paid via','Items']].concat(sortDesc(ST.entries).reverse().map(e=>[e.date,e.n,e.a,e.t=='i'?'Income':'Expense',cat(e.c)[0],e.t=='i'?srcInfo(srcOf(e)).name:(e.src||''),e.nw||'',e.bp||'',e.pay||'',(e.items||[]).map(i=>i.n+' '+i.p).join('; ')]));
  const csv=rows.map(r=>r.map(v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');window._csv=csv;
  sheet(shTitle('Export entries')+`<div class="m" style="margin-bottom:8px">${ST.entries.length} entries. Paste into Google Sheets or Excel.</div><textarea rows="7" readonly style="font-size:11px;font-family:monospace">${esc(csv)}</textarea><button class="btn" data-a="csvcopy" style="margin-top:10px">${I('copy',18)} Copy CSV</button>`)}
function sheetShare(){const a=releasesUrl(),w=siteUrl();sheet(shTitle('Share Gullak')+`<div class="m" style="margin-bottom:10px">Everyone gets their own copy. Their data stays on their phone.</div>${a?`<div class="lbl" style="margin-top:0">Android app</div><div class="tile pad m" style="word-break:break-all">${esc(a)}</div><button class="btn" data-a="sharecopy" data-t="${esc(a)}" style="margin-top:8px">${I('copy',18)} Copy Android link</button>`:''}<div class="lbl">iPhone or browser</div><div class="tile pad m" style="word-break:break-all">${esc(w)}</div><button class="btn ghost" data-a="sharecopy" data-t="${esc(w)}" style="margin-top:8px">${I('copy',18)} Copy web link</button>`)}
function sheetSheet(){const S=ST.settings;sheet(shTitle('Google Sheet backup')+`<div class="m" style="line-height:1.5;margin-bottom:10px">Optional. Copies your data to a Google Sheet you own. Follow SETUP-SHEET.md on Gullak’s GitHub page, then paste the web app link.</div><input id="shurl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(S.sheetUrl||'')}"><div class="err" id="sherr"></div><button class="btn" data-a="sheetsave">Save</button>${S.sheetUrl?`<button class="btn ghost" data-a="syncnow" style="margin-top:8px">Back up now</button>`:''}`)}
function sheetImport(){sheet(shTitle('Import entries')+`<div class="m" style="margin-bottom:8px">Paste a CSV (Date, Item, Amount, Type, Category…). Entries already here are skipped.</div><textarea id="csvin" rows="7" style="font-size:12px;font-family:monospace"></textarea><div class="err" id="csverr"></div><button class="btn" data-a="csvimport">Import</button>`)}

function sheetUpdate(){const u=ST.update;if(!u)return;sheet(shTitle('Update available')+`<div style="margin-bottom:14px"><div class="serif" style="font-size:22px">Gullak 2.0.${u.n}</div><div class="m">You have 2.0.${esc(BUILD)}. Your entries and settings stay as they are.</div></div>
  <div id="updbox"><button class="btn" data-a="doupdate">${I('send',18,2.4)} Update now</button></div><button class="m" data-a="updbrowser" style="display:block;margin:12px auto 0;text-decoration:underline">Download in the browser instead</button>`)}
async function doUpdate(){const u=ST.update,box=document.getElementById('updbox');if(!u)return;
  if(u.apk){openUrl(u.apk);box.innerHTML=`<div class="goodbox" style="margin-bottom:8px">Downloading in your browser. When it finishes, tap the download and then <b>Update</b>. Your data stays.</div><button class="btn ghost" data-a="doupdate">Download again</button>`;return}
  openUrl(u.url);return;
  try{const c=await Updater.canInstall();if(!c.allowed){box.innerHTML=`<div class="warnbox" style="margin-bottom:10px">One-time step: Android needs you to let Gullak install its own updates. Tap below, turn on <b>Allow from this source</b>, then come back here.</div><button class="btn" data-a="allowinstall">Open setting</button><button class="btn ghost" data-a="doupdate" style="margin-top:8px">I’ve allowed it, update now</button>`;return}}catch(e){}
  box.innerHTML=`<div class="m" style="margin-bottom:8px" id="updpct">Downloading… 0%</div><div style="height:10px;border-radius:5px;background:var(--chipbg);overflow:hidden"><div id="updbar" style="height:10px;width:0;background:var(--clay)"></div></div>`;
  let h;try{h=await Updater.addListener('progress',p=>{const el=document.getElementById('updpct'),b=document.getElementById('updbar');if(p.pct>=0){if(el)el.textContent='Downloading… '+p.pct+'%';if(b)b.style.width=p.pct+'%'}else if(el)el.textContent='Downloading…'});
    await Updater.download({url:u.apk});const el=document.getElementById('updbox');if(el)el.innerHTML=`<div class="goodbox" style="margin-bottom:8px">Downloaded. Tap <b>Update</b> on the Android screen to install.</div><button class="btn ghost" data-a="doupdate">Open installer again</button>`}
  catch(e){const el=document.getElementById('updbox');if(el)el.innerHTML=`<div class="warnbox" style="margin-bottom:10px">The download didn’t finish. Check your internet and try again.</div><button class="btn" data-a="doupdate">Try again</button>`}
  finally{try{h&&h.remove()}catch(e){}}}

/* ---------- welcome ---------- */
function welcome(){return `<div style="min-height:88vh;display:flex;flex-direction:column;justify-content:center">
  <div class="pot" style="width:150px;margin:0 0 26px"><div class="neck" style="width:62px"><div class="lip" style="height:12px"><div class="slot" style="width:28px;height:4px"></div></div><div class="throat" style="height:8px;margin:0 6px"></div></div><div class="lay2" style="height:30px;left:4px;right:4px;bottom:-5px"></div><div class="clay" style="height:96px;border-radius:30px;display:flex;align-items:center;justify-content:center"><div class="dots"></div><span class="serif" style="font-size:44px;position:relative">₹</span></div></div>
  <div class="cap" style="color:var(--clay);margin-bottom:6px">Gullak</div><div class="h1" style="font-size:30px;line-height:1.2;margin-bottom:8px">Know where your money goes</div><div class="m" style="font-size:15px;line-height:1.5;margin-bottom:22px">Set a monthly budget, add spends in a tap, read bills with AI, and see who pays you what. Everything stays on your phone.</div>
  <div class="lbl">What should we call you?</div><input id="wname" placeholder="Your first name" autocomplete="given-name">
  <div class="lbl">Monthly spending budget (₹)</div><input id="wbud" inputmode="numeric" placeholder="30000">
  <div class="err" id="werr"></div><button class="btn" data-a="wdone" style="margin-top:4px;font-size:16px">Get started</button></div>`}

/* ---------- render ---------- */
function dockHtml(){const c=(t,ic,l)=>`<button class="cell ${UI.tab==t?'on':''}" data-a="tab" data-t="${t}"><span>${I(ic,24,UI.tab==t?2.3:2)}</span>${l}</button>`;
  return `<div class="dock">${c('home','home','Home')}${c('ins','ins','Insights')}<span></span>${c('earn','earn','Earnings')}${c('rev','rev','Reviews')}<button class="plus" data-a="add" aria-label="Add entry">${I('plus',28,2.4)}</button></div>`}
function render(){if(!ST.settings.name){document.getElementById('app').innerHTML=welcome();document.getElementById('dock').innerHTML='';return}
  const V={home,ins:insights,earn:earnings,rev:reviewsTab}[UI.tab]||home;document.getElementById('app').innerHTML=V();document.getElementById('dock').innerHTML=dockHtml();
  if(UI.tab=='rev'){const a=document.getElementById('ask');if(a){if(busy=='ask')a.value=ST._q||'';a.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();doAsk()}})}}
  if(OV)renderOV()}
function showOV(k){OV={k};renderOV();document.getElementById('ov').scrollTop=0}
function renderOV(){const el=document.getElementById('ov');if(!OV){el.classList.remove('show');el.innerHTML='';return}
  const V={add:addView,bill:billView,type:typeView,all:allView,subs:subsView,loans:loansView,settings:settingsView}[OV.k];el.innerHTML=`<div class="ovin">${V()}</div>`;el.classList.add('show');
  if(OV.k=='add'){bindAdd();sug()}if(OV.k=='bill')bindBill();if(OV.k=='type'){const t=document.getElementById('tx');t&&t.addEventListener('input',()=>T.text=t.value)}
  if(OV.k=='all'){const s=document.getElementById('srch');s&&s.addEventListener('input',()=>{OV.q=s.value;const p=s.selectionStart;renderOV();const n=document.getElementById('srch');n.focus();n.setSelectionRange(p,p)})}}
function closeOV(){OV=null;renderOV();if(document.activeElement)document.activeElement.blur()}
function go(t){UI.tab=t;closeOV();render();window.scrollTo(0,0)}

/* ---------- events ---------- */
document.addEventListener('click',async ev=>{const sh=document.getElementById('sh');if(ev.target===sh){closeSheet();return}
  const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,d=b.dataset;const S=ST.settings;
  switch(a){
  case'tab':go(d.t);break;
  case'month':sheetMonth();break;
  case'setmonth':UI.month=d.m;closeSheet();render();break;
  case'gomonth':UI.month=d.m;render();break;
  case'settings':showOV('settings');break;
  case'close':closeOV();break;
  case'shclose':closeSheet();break;
  case'add':openAdd();break;
  case'addinc':openAdd(null,{t:'i'});break;
  case'edit':{const e=ST.entries.find(x=>x.id==d.id);if(e){closeSheet();openAdd(e)}break}
  case'quick':{const x=mostUsed()[+d.i];if(x)quickAdd(x);break}
  case'all':OV={k:'all'};renderOV();break;
  case'allf':OV.f=d.v;renderOV();break;
  case'atype':A.t=d.v;A.c=d.v=='i'?'client':null;rerenderKeep();break;
  case'aset':A[d.k]=d.v;b.parentNode.querySelectorAll(`[data-a=aset][data-k="${d.k}"]`).forEach(x=>x.classList.toggle('on',x===b));break;
  case'acat':A.c=d.v;aerr('');document.querySelectorAll('[data-a=acat]').forEach(x=>x.classList.toggle('on',x===b));break;
  case'asrc':A.s=A.s==d.k?null:d.k;document.querySelectorAll('[data-a=asrc]').forEach(x=>x.classList.toggle('on',x===b&&A.s));if(A.s&&!A.n){A.n='';}break;
  case'afav':{const x=mostUsed()[+d.i];if(x){A.n=x.n;A.amt=String(x.a);A.c=x.c;rerenderKeep();aerr('')}break}
  case'asug':{const x=hist().find(h=>h.n==d.n);A.n=d.n;if(x){if(A.t=='i'){A.s=guessSource(d.n)||A.s}else if(allCats('e')[x.c])A.c=x.c;if(!A.amt)A.amt=String(x.a)}rerenderKeep();break}
  case'adate':sheetDate();break;
  case'setdate':{let v=d.v;if(!v){v=document.getElementById('dpick').value}if(v&&v<=today()){A.date=v;closeSheet();rerenderKeep()}break}
  case'asave':await saveEntry();break;
  case'adel':if(d.ok){const id=A.id;const old=ST.entries.find(x=>x.id==id);closeOV();await del('entries',id);RDB.del(id);toast('Deleted',{label:'Undo',fn:()=>{ST.entries.push(old);persist();render()}})}else{d.ok=1;b.textContent='Tap again to delete'}break;
  case'aitems':{const e=ST.entries.find(x=>x.id==A.id);if(e){openBill(e)}break}
  case'rview':{const src=A.receiptData||await RDB.get(A.id);if(src){sheet(`<div class="grab"></div><img src="${src}" style="width:100%;border-radius:16px" alt="Receipt">`)}else toast('Receipt not found');break}
  case'newcat':sheetNewCat();break;
  case'ncok':{const name=document.getElementById('ncname').value.trim(),em=document.getElementById('ncemo').value.trim()||'🏷️';if(!name){document.getElementById('ncerr').textContent='Type a name';return}
    const cs=S.customCats;const k='c'+Date.now().toString(36);const kind=A?A.t:'e';cs.push({k,name,emoji:em,kind,col:CUSTOM_COL[cs.length%8]});persist();closeSheet();if(A){A.c=k;rerenderKeep()}toast('Category added');break}
  case'catdel':S.customCats=S.customCats.filter(c=>c.k!=d.k);delete S.limits[d.k];persist();sheetCats();break;
  case'bill':closeOV();openBill();break;
  case'type':closeOV();openType();break;
  case'billmanual':B.res={store:'Bill',billTotal:0,items:[],fees:[]};B.use='items';B.stage='edit';renderOV();break;
  case'billretry':readBill();break;
  case'billcancel':B.file=null;B.stage='pick';renderOV();break;
  case'billback':B.stage='pick';B.file=null;renderOV();break;
  case'buse':B.use=d.v;rerenderKeep();break;
  case'bset':B[d.k]=d.v;b.parentNode.querySelectorAll(`[data-a=bset][data-k="${d.k}"]`).forEach(x=>x.classList.toggle('on',x===b));break;
  case'bitem':sheetItem(d.id);break;
  case'itsave':{const n=document.getElementById('itn').value.trim(),q=+document.getElementById('itq').value||1,p=+document.getElementById('itp').value,g=document.getElementById('itg').value;
    if(!n||!(p>=0)||document.getElementById('itp').value===''){document.getElementById('iterr').textContent='Add a name and a price';return}
    if(d.id){const it=B.res.items.find(i=>i.id==d.id);Object.assign(it,{n,q,p,g})}else B.res.items.push({id:uid('i'),n,q,p,g});if(B.use=='bill'&&!B.res.billTotal)B.use='items';closeSheet();rerenderKeep();break}
  case'bdel':{const i=B.res.items.findIndex(x=>x.id==d.id);if(i<0)break;const [it]=B.res.items.splice(i,1);closeSheet();rerenderKeep();toast('Removed '+it.n,{label:'Undo',fn:()=>{B.res.items.splice(i,0,it);rerenderKeep()}});break}
  case'bfee':sheetFee(d.id);break;
  case'fesave':{const n=document.getElementById('fen').value.trim(),p=+document.getElementById('fep').value;if(!n||!p){document.getElementById('feerr').textContent='Add a name and an amount';return}
    if(d.id)Object.assign(B.res.fees.find(x=>x.id==d.id),{n,p});else B.res.fees.push({id:uid('f'),n,p});closeSheet();rerenderKeep();break}
  case'bfdel':B.res.fees=B.res.fees.filter(x=>x.id!=d.id);rerenderKeep();break;
  case'billmeta':sheet(shTitle('Bill details')+`<input id="bmst" value="${esc(B.res.store||'')}" placeholder="Store"><input type="date" id="bmdt" value="${B.date}" max="${today()}" style="margin-top:8px"><input id="bmtot" inputmode="decimal" value="${B.res.billTotal||''}" placeholder="Bill total ₹" style="margin-top:8px"><button class="btn" data-a="bmsave" style="margin-top:10px">Done</button>`);break;
  case'bmsave':{B.res.store=document.getElementById('bmst').value.trim()||'Bill';const dt=document.getElementById('bmdt').value;if(dt&&dt<=today())B.date=dt;B.res.billTotal=+document.getElementById('bmtot').value||0;B.use=B.res.billTotal?'bill':'items';closeSheet();rerenderKeep();break}
  case'bsave':await saveBill();break;
  case'tread':await typeRead();break;
  case'tdel':T.rows=T.rows.filter(r=>r.id!=d.id);rerenderKeep();break;
  case'trow':sheetTRow(d.id);break;
  case'trsave':{const r=T.rows.find(x=>x.id==d.id);r.n=document.getElementById('trn').value.trim()||r.n;r.a=+document.getElementById('tra').value||r.a;r.c=document.getElementById('trc').value;r.off=+document.getElementById('tro').value;const s=document.getElementById('trs');if(s)r.s=s.value||null;closeSheet();rerenderKeep();break}
  case'tsave':await typeSave();break;
  case'earn':go('earn');break;
  case'tagall':sheetTag();break;
  case'tagset':{const e=ST.entries.find(x=>x.id==d.id);if(e){e.s=d.k;learnSource(e.n,d.k);ST.entries.filter(x=>x.t=='i'&&srcOf(x)=='_none'&&norm(x.n)==norm(e.n)).forEach(x=>x.s=d.k);persist();render();sheetTag()}break}
  case'tagnew':{const e=ST.entries.find(x=>x.id==d.id);if(e){const k=addSource(e.n);e.s=k;learnSource(e.n,k);ST.entries.filter(x=>x.t=='i'&&srcOf(x)=='_none'&&norm(x.n)==norm(e.n)).forEach(x=>x.s=k);persist();render();sheetTag()}break}
  case'sources':sheetSources();break;
  case'source':sheetSource(d.k);break;
  case'newsrc':sheetNewSrc(d.from);break;
  case'srcok':{const n=document.getElementById('srcname').value.trim();if(!n){document.getElementById('srcerr').textContent='Type a name';return}const k=addSource(n);closeSheet();if(d.from=='add'&&A){A.s=k;rerenderKeep()}else render();toast(n+' added');break}
  case'srccol':{const s=srcById(d.k);s.col=d.c;persist();render();sheetSource(d.k);break}
  case'srcsave':{const s=srcById(d.k);const n=document.getElementById('srcren').value.trim();if(n)s.name=n;persist();closeSheet();render();break}
  case'srcdel':if(d.ok){S.sources=S.sources.filter(s=>s.k!=d.k);Object.keys(S.srcMap).forEach(n=>{if(S.srcMap[n]==d.k)delete S.srcMap[n]});persist();closeSheet();render()}else{d.ok=1;b.textContent='Tap again. Payments stay, untagged.'}break;
  case'cats':sheetCats();break;
  case'limsave':{const L={};document.querySelectorAll('[data-lim]').forEach(i=>{if(+i.value>0)L[i.dataset.lim]=+i.value});S.limits=L;persist();closeSheet();render();toast('Limits saved');break}
  case'budget':sheetBudget();break;
  case'budsave':{const v=+document.getElementById('bud').value;if(!v||v<0){document.getElementById('berr').textContent='Enter a budget above ₹0';return}if(document.getElementById('budthis').checked)S.monthBudgets[UI.month]=v;else S.budget=v;persist();closeSheet();render();toast('Budget saved');break}
  case'name':sheet(shTitle('Your name')+`<input id="nmv" value="${esc(S.name)}"><button class="btn" data-a="namesave" style="margin-top:10px">Save</button>`);break;
  case'namesave':{const v=document.getElementById('nmv').value.trim();if(v){S.name=v;persist()}closeSheet();render();break}
  case'subs':showOV('subs');break;
  case'subedit':{const s=d.id?ST.subs.find(x=>x.id==d.id):null;sheetSub(s);break}
  case'sseg':window._sub[d.k]=d.v;b.parentNode.querySelectorAll('[data-a=sseg]').forEach(x=>x.classList.toggle('on',x===b));break;
  case'stog':{const k=d.k;window._sub[k]=!(k=='active'?window._sub[k]!==false:window._sub[k]);document.getElementById('sw-'+k).classList.toggle('on',k=='active'?window._sub[k]!==false:!!window._sub[k]);break}
  case'subsave':{const s=window._sub;s.name=document.getElementById('sname').value.trim();s.cost=+document.getElementById('scost').value;s.next=document.getElementById('snext').value;s.cat=document.getElementById('scat').value;
    if(!s.name||!s.cost){document.getElementById('serr').textContent='Add a name and a cost';return}if(s.auto&&!s.next){document.getElementById('serr').textContent='Add the next payment date for auto-add';return}
    const id=d.id||uid('s');const o={...s};delete o.id;closeSheet();await put('subs',id,o);toast('Saved');autoDone=false;runAuto();break}
  case'subdel':if(d.ok){closeSheet();await del('subs',d.id);toast('Deleted')}else{d.ok=1;b.textContent='Tap again to delete'}break;
  case'loans':showOV('loans');break;
  case'loanedit':{const l=d.id?ST.loans.find(x=>x.id==d.id):null;sheetLoan(l);break}
  case'lseg':window._loan.dir=d.v;b.parentNode.querySelectorAll('[data-a=lseg]').forEach(x=>x.classList.toggle('on',x===b));break;
  case'loansave':{const l=window._loan;l.person=document.getElementById('lp').value.trim();l.a=+document.getElementById('la').value;l.due=document.getElementById('ld').value;if(!l.person||!l.a){document.getElementById('lerr').textContent='Add a person and an amount';return}const id=d.id||uid('l');const o={...l};delete o.id;closeSheet();await put('loans',id,o);toast('Saved');break}
  case'loanpaid':{const l=ST.loans.find(x=>x.id==d.id);if(l){const o={...l,settled:true,settledOn:today()};delete o.id;closeSheet();await put('loans',d.id,o);toast('Settled')}break}
  case'loandel':if(d.ok){closeSheet();await del('loans',d.id);toast('Deleted')}else{d.ok=1;b.textContent='Tap again to delete'}break;
  case'keysetup':sheetKey();break;
  case'openkey':openUrl('https://aistudio.google.com/apikey');break;
  case'keysave':{const v=document.getElementById('gk').value.trim();const er=document.getElementById('gkerr');if(!v){er.textContent='Paste your key first';return}const old=S.geminiKey,om=S.gemModel;S.geminiKey=v;S.gemModel='';S.gemFast='';b.textContent='Testing…';
    try{await pickModel(true);persist();closeSheet();render();renderOV();toast('Gemini connected ✓')}catch(e){S.geminiKey=old;S.gemModel=om;er.textContent=e.code=='badkey'?'That key didn’t work. Copy it again from AI Studio.':e.code=='nomodel'?'Key works, but no Gemini Flash model is available on it.':'Couldn’t reach Google. Check your internet.';b.textContent='Save and test'}break}
  case'keydel':S.geminiKey='';S.gemModel='';S.gemFast='';persist();closeSheet();render();renderOV();toast('Key removed');break;
  case'review':await doReview();break;
  case'ask':await doAsk();break;
  case'revopen':UI.open[d.id]=!UI.open[d.id];render();break;
  case'askclaude':{const t=summaryText(UI.month);try{await navigator.clipboard.writeText(t);toast('Summary copied. Paste it in Claude.')}catch(e){}setTimeout(()=>openUrl('https://claude.ai/new'),600);break}
  case'update':sheetUpdate();break;
  case'doupdate':await doUpdate();break;
  case'allowinstall':try{await Updater.openInstallSettings();window._waitInstall=true}catch(e){toast('Open Settings → Apps → Gullak → Install unknown apps')}break;
  case'updbrowser':openUrl(ST.update.apk||ST.update.url);break;
  case'checkupd':{sheet(shTitle('Updates')+'<div class="m" style="padding:10px 0 18px">Checking for a new version…</div>');const st=await checkUpdate();if(st=='new')sheetUpdate();else if(st=='latest')sheet(shTitle('Updates')+`<div style="padding:4px 0 14px"><div style="font-weight:600">You’re on the latest version</div><div class="m">Gullak 2.0.${esc(BUILD)}</div></div><button class="btn ghost" data-a="shclose">Done</button>`);else sheet(shTitle('Updates')+'<div class="warnbox" style="margin-bottom:12px">Couldn’t reach GitHub. Check your internet and try again.</div><button class="btn" data-a="checkupd">Try again</button>');break}
  case'share':sheetShare();break;
  case'sharecopy':try{await navigator.clipboard.writeText(d.t);toast('Link copied')}catch(e){toast('Select the link and copy it')}break;
  case'sheet':sheetSheet();break;
  case'sheetsave':{const v=document.getElementById('shurl').value.trim();if(v&&!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(v)){document.getElementById('sherr').textContent='That doesn’t look like an Apps Script link. It ends in /exec.';return}S.sheetUrl=v;persist();closeSheet();if(v)syncSheet(true);else toast('Sheet backup off');break}
  case'syncnow':closeSheet();syncSheet(true);break;
  case'backup':sheetBackup();break;
  case'bkcopy':try{await navigator.clipboard.writeText(document.getElementById('bkout').value);toast('Backup copied')}catch(e){toast('Select the text and copy it')}break;
  case'restore':{let j;try{j=JSON.parse(document.getElementById('bkin').value)}catch(e){document.getElementById('bkerr').textContent='That isn’t a valid backup.';return}if(!j||!Array.isArray(j.entries)){document.getElementById('bkerr').textContent='That isn’t a Gullak backup.';return}
    const key=S.geminiKey;ST.entries=j.entries;ST.subs=j.subs||[];ST.loans=j.loans||[];ST.settings={...ST.settings,...(j.settings||{}),geminiKey:key||(j.settings||{}).geminiKey||''};const S2=ST.settings;S2.sources=S2.sources||[];S2.srcMap=S2.srcMap||{};S2.limits=S2.limits||{};S2.customCats=S2.customCats||[];S2.monthBudgets=S2.monthBudgets||{};persist();closeSheet();closeOV();render();toast('Restored '+j.entries.length+' entries');break}
  case'export':sheetExport();break;
  case'csvcopy':try{await navigator.clipboard.writeText(window._csv);toast('Copied')}catch(e){toast('Select the text and copy it')}break;
  case'importcsv':sheetImport();break;
  case'csvimport':{const n=importCsv(document.getElementById('csvin').value);if(n<0){document.getElementById('csverr').textContent='Couldn’t read that. The first line should be column names.';return}persist();closeSheet();render();toast('Imported '+n+' entries');break}
  case'sms':sheetSmsPaste();break;
  case'smsread':window._sms=parseSms(document.getElementById('smstxt').value||'').map(x=>({...x,keep:true}));renderSmsList();break;
  case'smskeep':window._sms[+d.i].keep=!window._sms[+d.i].keep;renderSmsList();break;
  case'smsadd':{const L=(window._sms||[]).filter(x=>x.keep);if(window._fromPending){ST.pending=[];window._fromPending=false}closeSheet();let i=0;for(const x of L){const o={n:x.n,a:x.a,c:x.c,t:x.t,date:x.date,month:x.date.slice(0,7),src:'SMS · '+x.bank,created:Date.now()+i++};if(x.t=='e'){o.nw='Need';o.bp='Personal';o.pay='UPI'}else{const g=guessSource(x.n);if(g)o.s=g}ST.entries.push({...o,id:uid('e')})}persist();render();toast('Added '+L.length);break}
  case'smsperm':sheetSmsIntro();break;
  case'smsallow':{closeSheet();const ok=await smsAsk();S.smsOk=ok;persist();render();renderOV();if(ok){toast('SMS reading is on');scanSms()}else toast('Android didn’t allow it. See the steps in this screen.');break}
  case'pok':{const x=ST.pending.find(p=>p.id==d.id);if(!x)break;ST.pending=ST.pending.filter(p=>p.id!=d.id);const o={n:x.n,a:x.a,c:x.c,t:x.t,date:x.date,month:x.date.slice(0,7),src:'SMS · '+x.bank,created:Date.now()};if(x.t=='e'){o.nw='Need';o.bp='Personal';o.pay='UPI'}else{const g=guessSource(x.n);if(g)o.s=g}await put('entries',uid('e'),o);toast('Added '+f(x.a));break}
  case'pskip':ST.pending=ST.pending.filter(p=>p.id!=d.id);persist();render();break;
  case'pendall':window._sms=ST.pending.map(p=>({...p,keep:true}));window._fromPending=true;sheet(shTitle('Payments found in SMS')+'<div id="smsout"></div>');renderSmsList();break;
  case'wdone':{const n=document.getElementById('wname').value.trim(),bv=+document.getElementById('wbud').value;if(!n){document.getElementById('werr').textContent='Tell us your name';return}if(!bv||bv<=0){document.getElementById('werr').textContent='Enter a monthly budget above ₹0';return}S.name=n;S.budget=bv;persist();UI.tab='home';render();break}
  }});

/* ---------- start ---------- */
async function takeShared(x){if(!x||!x.data)return;if(!ST.settings.name)return;closeSheet();openBill();await startBill({mime:/pdf/.test(x.mime||'')?'application/pdf':(x.mime||'image/jpeg'),data:x.data,name:x.name,preview:/^image\//.test(x.mime||'')?'data:'+x.mime+';base64,'+x.data:null})}
async function init(){load();render();if(!ST.settings.name)return;runAuto();
  if(NATIVE){checkUpdate();
    if(ShareIn){try{ShareIn.addListener('shared',x=>takeShared(x));const x=await ShareIn.getShared();if(x&&x.data)takeShared(x)}catch(e){}}
    if(CApp){CApp.addListener('appStateChange',s=>{if(s.isActive){runAuto();if(window._waitInstall&&document.getElementById('updbox')){window._waitInstall=false;doUpdate()}}});
      CApp.addListener('backButton',()=>{if(document.getElementById('sh').classList.contains('show')){closeSheet();return}if(OV){if(OV.k=='bill'&&B&&B.stage=='edit'&&B.file&&!B.entryId){B.stage='pick';B.file=null;renderOV();return}closeOV();return}if(UI.tab!='home'){go('home');return}CApp.exitApp()})}}
  else if('serviceWorker' in navigator&&location.protocol=='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
  if(ST.settings.sheetUrl)fetchReviews()}

/* ===== date + format helpers (from v1) ===== */
function pad(n){return String(n).padStart(2,'0')}
function ym(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function ymd(d){return ym(d)+'-'+pad(d.getDate())}
function today(){return ymd(new Date())}
function pd(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d||1)}
function addMonths(s,n){const d=pd(s);const day=d.getDate();const t=new Date(d.getFullYear(),d.getMonth()+n,1);const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(day,last));return ymd(t)}
function mName(m,short){const d=pd(m+'-01');return d.toLocaleString('en-IN',{month:short?'short':'long'})+(short?'':' '+d.getFullYear())}
function dLabel(s){const t=today(),y=ymd(new Date(Date.now()-864e5));if(s==t)return'Today';if(s==y)return'Yesterday';return pd(s).toLocaleString('en-IN',{weekday:'short',day:'numeric',month:'short'})}
function dim(m){const d=pd(m+'-01');return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()}
const f=n=>(n<0?'−':'')+'₹'+Math.round(Math.abs(n)).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* ===== keyword categories (from v1) ===== */
const KW=[[/zomato|swiggy|dominos|domino|pizza|kfc|mcdonald|burger|restaurant|cafe|eatsure|box8/i,'eat'],[/chai|tea|starbucks|chaayos|snack/i,'chai'],[/ola|uber|rapido|metro|irctc|redbus|petrol|fuel|hpcl|iocl|bpcl|fastag|indigo|airline/i,'travel'],[/blinkit|zepto|bigbasket|dmart|grofers|instamart|reliance smart|jiomart|more retail|grocery|kirana/i,'food'],[/netflix|spotify|adobe|youtube|google|apple|canva|notion|figma|openai|claude|frame\.io|envato|artlist/i,'tools'],[/jio|airtel|vodafone|vi |bsnl|electricity|bescom|tata power|broadband|recharge|gas|bill/i,'bills'],[/amazon|flipkart|myntra|ajio|meesho|nykaa|croma/i,'shop'],[/pharm|apollo|1mg|medplus|hospital|clinic|gym|cult/i,'health'],[/rent|landlord|nobroker/i,'rent'],[/udemy|coursera|school of motion|skillshare|book/i,'learn']];
function guessCat(n){for(const [re,k] of KW)if(re.test(n))return k;return null}
/* ===== receipts store (from v1) ===== */
const RDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open('moneyReceipts',1);r.onupgradeneeded=()=>r.result.createObjectStore('r');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
 async set(k,v){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('r','readwrite');t.objectStore('r').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})},
 async get(k){const d=await this.open();return new Promise(res=>{const q=d.transaction('r').objectStore('r').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})},
 async del(k){try{const d=await this.open();d.transaction('r','readwrite').objectStore('r').delete(k)}catch(e){}}};

/* ===== google sheet backup (from v1) ===== */
/* ---------- optional Google Sheet backup ---------- */
async function syncSheet(manual){const u=ST.settings.sheetUrl;if(!u)return;try{
  await fetch(u,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action:'sync',name:ST.settings.name,build:BUILD,entries:ST.entries,subs:ST.subs,loans:ST.loans,settings:{budget:ST.settings.budget,limits:ST.settings.limits,customCats:ST.settings.customCats,monthBudgets:ST.settings.monthBudgets}})});
  ST.settings.lastSync=Date.now();try{localStorage.setItem(KEY,JSON.stringify({...JSON.parse(localStorage.getItem(KEY)),settings:ST.settings}))}catch(e){}if(manual)toast('Backed up to your Google Sheet');fetchReviews()}catch(e){if(manual)toast('Couldn’t reach your Google Sheet')}}
async function fetchReviews(){const u=ST.settings.sheetUrl;if(!u)return;try{const r=await fetch(u+(u.includes('?')?'&':'?')+'action=reviews');const j=await r.json();if(Array.isArray(j.reviews)){ST.reviews=ST.reviews.filter(r=>String(r.id).startsWith('ai-')).concat(j.reviews.map((x,i)=>({id:'sh-'+(x.id||i),...x})));persist();if(UI.tab=='reviews')render()}}catch(e){}}
/* ===== sms reading (from v1) ===== */
/* ---------- SMS (Android app only) ---------- */
const BANKISH=/\b(debited|credited|sent|paid|spent|withdrawn|received|transferred|txn|purchase)\b/i;
const NOTPAY=/\b(otp|one.?time password|will be debited|is due|due on|due date|reminder|requested|request|collect request|offer|cashback up to|win|loan offer|pre-?approved|emi of|statement|min(imum)? amount|e-?mandate|autopay set|failed|declined|reversed?)\b/i;
async function smsGranted(){if(!SMS)return false;try{return (await SMS.checkPermission()).granted}catch(e){return false}}
async function smsAsk(){if(!SMS)return false;try{const r=await SMS.requestPermission();ST.settings.smsAsked=true;persist();return r.granted}catch(e){return false}}
async function scanSms(){if(!SMS||!(await smsGranted()))return;const first=!ST.lastScan;const since=ST.lastScan||(Date.now()-3*864e5);let msgs=[];
  try{msgs=(await SMS.getMessages({since,limit:300})).messages||[]}catch(e){return}
  let n=0;for(const m of msgs.reverse()){if(ST.seen.includes(m.id))continue;ST.seen.push(m.id);n+=addSmsCandidate(m)}
  ST.lastScan=Date.now();persist();if(n){render();if(!first)toast(n+' new payment'+(n>1?'s':'')+' found in SMS')}}
function addSmsCandidate(m){const body=m.body||'';if(!BANKISH.test(body)||NOTPAY.test(body))return 0;const p=parseSms(body)[0];if(!p)return 0;
  if(m.date){const d=new Date(+m.date);if(!isNaN(d))p.date=ymd(d)}if(p.bank=='Bank'&&m.address){const ad=String(m.address).toUpperCase();const B=[['HDFC','HDFC'],['SBI','SBI'],['ICICI','ICICI'],['AXIS','Axis'],['KOTAK','Kotak'],['PNB','PNB'],['BOB','BOB'],['YESB','Yes Bank'],['IDFC','IDFC'],['INDUS','IndusInd'],['CANBNK','Canara'],['UNION','Union'],['FEDBNK','Federal'],['PAYTM','Paytm'],['AIRBNK','Airtel'],['JUPITR','Jupiter'],['FIBANK','Fi']];const h=B.find(([k])=>ad.includes(k));if(h)p.bank=h[1]}p.id='p'+(m.id||Date.now());p.raw=body;delete p.keep;
  if(ST.pending.find(x=>x.id==p.id))return 0;ST.pending.push(p);return 1}
function listenSms(){if(!SMS)return;try{SMS.addListener('smsReceived',m=>{const id='live'+(m.date||Date.now());if(ST.seen.includes(id))return;ST.seen.push(id);if(addSmsCandidate({...m,id})){persist();render();toast('New payment found in SMS')}})}catch(e){}}

/* ===== updates (from v1) ===== */
/* ---------- updates ---------- */
async function checkUpdate(){if(REPO.startsWith('__'))return 'dev';try{const r=await fetch('https://api.github.com/repos/'+REPO+'/releases/latest',{cache:'no-store'});if(!r.ok)return 'fail';const j=await r.json();const n=parseInt(String(j.tag_name||'').replace(/\D/g,''));const apk=(j.assets||[]).find(a=>/\.apk$/i.test(a.name));if(n>parseInt(BUILD)){ST.update={n,url:j.html_url,apk:apk?apk.browser_download_url:null};render();return 'new'}ST.update=null;return 'latest'}catch(e){return 'fail'}}
function openUrl(u){if(CBrowser&&CBrowser.open)CBrowser.open({url:u});else window.open(u,'_blank')}
function siteUrl(){if(REPO.startsWith('__'))return location.href.split('#')[0];const [o,r]=REPO.split('/');return 'https://'+o.toLowerCase()+'.github.io/'+r+'/'}
function releasesUrl(){return REPO.startsWith('__')?'':'https://github.com/'+REPO+'/releases/latest'}
/* ===== recurring subscriptions (from v1) ===== */
/* auto-add recurring subscriptions on or after their renewal date */
async function runAuto(){if(autoDone)return;autoDone=true;const t=today();let n=0;
  for(const s of ST.subs){if(!s.active||!s.auto||!s.next)continue;let next=s.next,guard=0;
    while(next<=t&&guard<24){guard++;const id='sub-'+s.id+'-'+next;if(!ST.entries.find(e=>e.id==id)){await put('entries',id,{n:s.name,a:+s.cost,c:s.cat||'tools',t:'e',date:next,month:next.slice(0,7),nw:'Need',bp:s.bp||'Personal',pay:s.pay||'UPI',src:'Auto',created:Date.now()});n++}
      next=s.billing=='y'?addMonths(next,12):addMonths(next,1)}
    if(next!=s.next){const o={...s};delete o.id;o.next=next;await put('subs',s.id,o)}}
  if(n)toast(n+' subscription'+(n>1?'s':'')+' added automatically')}
/* ===== most used + history (from v1) ===== */
function mostUsed(){const map={};ST.entries.filter(e=>e.t=='e'&&e.n).forEach(e=>{const k=e.n.trim().toLowerCase();const o=map[k]||(map[k]={n:e.n.trim(),count:0,last:0,a:e.a,c:e.c});o.count++;if((e.created||0)>=o.last){o.last=e.created||0;o.a=e.a;o.c=e.c}});return Object.values(map).sort((a,b)=>b.count-a.count||b.last-a.last).slice(0,4)}
function hist(){const map={};ST.entries.filter(e=>e.n).sort((a,b)=>(a.created||0)-(b.created||0)).forEach(e=>map[e.n.trim().toLowerCase()]={n:e.n.trim(),c:e.c,a:e.a,t:e.t});return Object.values(map)}
/* ===== markdown (from v1) ===== */
function md2h(t){const L=esc(t).split('\n');let h='',inL=false,inT=false;const il=s=>s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  for(let l of L){if(/^\|/.test(l)){if(/^\|[\s-:|]+\|$/.test(l))continue;if(!inT){h+='<table>';inT=true}h+='<tr>'+l.split('|').slice(1,-1).map(c=>'<td>'+il(c.trim())+'</td>').join('')+'</tr>';continue}else if(inT){h+='</table>';inT=false}
    if(/^\s*[-*] /.test(l)){if(!inL){h+='<ul>';inL=true}h+='<li>'+il(l.replace(/^\s*[-*] /,''))+'</li>';continue}else if(inL){h+='</ul>';inL=false}
    if(/^#{1,3} /.test(l))h+='<h3>'+il(l.replace(/^#+ /,''))+'</h3>';else if(l.trim())h+='<p>'+il(l)+'</p>'}
  if(inL)h+='</ul>';if(inT)h+='</table>';return h}
/* ===== sms parsing (from v1) ===== */
function parseSms(txt){const AM=/(?:rs\.?|inr|₹)\s*[\d,]+/i,parts=[];txt.split(/\n\s*\n/).forEach(ch=>{const ls=ch.split(/\n/).map(x=>x.trim()).filter(Boolean);let cur='';ls.forEach(l=>{if(AM.test(l)&&AM.test(cur)){parts.push(cur);cur=l}else cur=cur?cur+' '+l:l});if(cur)parts.push(cur)});const out=[];
  for(const s of parts){const am=s.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i)||s.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:rs|inr)\b/i)||s.match(/\b(?:debited|credited|sent|paid|spent|withdrawn|received)\s+(?:by|with|for|of)?\s*([\d,]+(?:\.\d{1,2})?)\b/i);if(!am)continue;const a=Math.round(parseFloat(am[1].replace(/,/g,'')));if(!a)continue;
    const income=/credited|received|deposited|refund/i.test(s)&&!/debited|sent|paid to|spent|withdrawn/i.test(s);
    const RT=/\b(?:to|at|towards|trf to|for)\s+(?:VPA\s+)?([A-Za-z0-9@._&' -]{2,40}?)(?=\s+(?:on|via|ref|refno|ref no|upi|avl|a\/c|from|using|if|dt)\b|[.,;(]|$)/gi,RF=/\b(?:from|by)\s+(?:VPA\s+)?([A-Za-z0-9@._&' -]{2,40}?)(?=\s+(?:on|via|ref|refno|ref no|upi|avl|a\/c|to|if|dt)\b|[.,;(]|$)/gi;
    const bad=m=>!m||/^(your|you|a\/c|ac|acct|account|bank|.*\bbank)$/i.test(m)||/^(?:a\/c|ac|acct)\b/i.test(m)||/^[x\d* ]+$/i.test(m)||/\b(?:a\/c|acct)\b/i.test(m);
    let mer='';for(const re of (income?[RF,RT]:[RT,RF])){for(const mm of s.matchAll(re)){const c=mm[1].replace(/@.*$/,'').replace(/\b(xx\d+|x\d+|\d{4,})\b/gi,'').trim();if(!bad(c)){mer=c;break}}if(mer)break}
    const bank=(s.match(/\b(HDFC|SBI|ICICI|Axis|Kotak|PNB|BOB|Bank of Baroda|Yes Bank|IDFC|IndusInd|Canara|Union|Federal|AU|Paytm|Airtel Payments|Fi|Jupiter|Slice)\b/i)||[])[1]||'Bank';
    const dm=s.match(/(\d{1,2})[-/ ]?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/ ]?(\d{2,4})?/i)||s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);let date=today();
    if(dm){try{let d,mo,y;if(isNaN(dm[2])){d=+dm[1];mo=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(dm[2].slice(0,3).toLowerCase());y=dm[3]?+dm[3]:new Date().getFullYear()}else{d=+dm[1];mo=+dm[2]-1;y=+dm[3]}if(y<100)y+=2000;const dt=new Date(y,mo,d);if(!isNaN(dt)&&dt<=new Date()&&mo>=0)date=ymd(dt)}catch(e){}}
    const name=mer?mer.split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join(' '):(income?'Money received':'UPI payment');
    out.push({a,t:income?'i':'e',n:name,c:income?'client':(guessCat(mer+' '+s)||'other'),bank,date,raw:s,keep:true})}return out}
function dup(x){return ST.entries.some(e=>e.date==x.date&&+e.a==x.a&&e.t==x.t)}
/* ===== csv import (from v1) ===== */
function parseCsv(t){const rows=[];let row=[],v='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch=='"'){if(t[i+1]=='"'){v+='"';i++}else q=false}else v+=ch}else if(ch=='"')q=true;else if(ch==','){row.push(v);v=''}else if(ch=='\n'||ch=='\r'){if(ch=='\r'&&t[i+1]=='\n')i++;row.push(v);rows.push(row);row=[];v=''}else v+=ch}if(v||row.length){row.push(v);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
function importCsv(t){const R=parseCsv(t||'');if(R.length<2)return -1;const H=R[0].map(h=>h.trim().toLowerCase());const ix=n=>H.findIndex(h=>h.startsWith(n));const iD=ix('date'),iN=ix('item'),iA=ix('amount'),iT=ix('type'),iC=ix('category'),iW=ix('need'),iB=ix('business'),iP=ix('paid'),iS=ix('source');if(iD<0||iA<0)return -1;
  const byName={};Object.entries({...allCats('e'),...allCats('i')}).forEach(([k,c])=>byName[c[0].toLowerCase()]=k);let n=0;
  for(const r of R.slice(1)){const date=(r[iD]||'').trim(),a=+String(r[iA]||'').replace(/[^\d.]/g,'');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!a)continue;const t=/income/i.test(r[iT]||'')?'i':'e';const nm=(r[iN]||'').trim();
    if(ST.entries.some(e=>e.date==date&&+e.a==a&&(e.n||'')==nm))continue;const c=byName[(r[iC]||'').trim().toLowerCase()]||(t=='i'?'client':(guessCat(nm)||'other'));
    const o={id:uid('e'),n:nm||cat(c)[0],a,c,t,date,month:date.slice(0,7),src:(iS>=0&&r[iS])||'Import',created:Date.now()+n};if(t=='e'){o.nw=(r[iW]||'Need').trim()||'Need';o.bp=(r[iB]||'Personal').trim()||'Personal';o.pay=(r[iP]||'UPI').trim()||'UPI'}ST.entries.push(o);n++}return n}

init();
})();
