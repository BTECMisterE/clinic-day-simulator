// Game layer for Clinic Day Simulator: XP, ranks, badges and pop-ups.
// Saved on this device by Google account. account.js copies it to the student's account.
// A student who is not signed in ('guest') earns no XP.
(function(){
'use strict';
var KEY='clinicday1_game';
var XP_STEP=10,XP_PERFECT=25,XP_SHIFT=50;
// Ranks: [name, XP to reach, real-world reward]. Type a reward between the quotes and it shows
// to the student on the rank-up pop-up and the shift report. Leave '' for no reward.
var RANKS=[
 ['Trainee',0,''],
 ['Student MA',150,''],
 ['Rooming Rookie',400,''],
 ['Clinical MA',800,''],
 ['Senior MA',1400,''],
 ['Lead MA',2200,''],
 ['Clinic Champion',3200,'']
];
var FRONT=['in','ns','out'],PHONE=['nu','er','mv'],EXAM=['room','sk'];
var BADGES=[
 ['first','First Shift','Finish any shift'],
 ['flawless','Flawless','Every step right on one task'],
 ['perfect','Perfect Shift','Every step right on a whole shift'],
 ['safety','Safety First','5 tasks in a row with no unsafe choices'],
 ['desk','Front Desk Ace','A perfect check-in, scheduling or checkout task'],
 ['phone','Phone Pro','A perfect phone task'],
 ['exam','Exam Room Expert','A perfect rooming or skill task'],
 ['notes','Charting Champ','10 chart notes done right'],
 ['roll','On a Roll','Play 3 days in a row'],
 ['draw','Smooth Draw','A perfect full blood draw in the phlebotomy lab'],
 ['trace','Clean Tracing','A perfect full 12-lead in the EKG lab'],
 ['claim','Clean Claim','A perfect round at the insurance desk'],
 ['specimen','Clean Result','A perfect station in the specimen testing lab'],
 ['visits','Visit Ready','A perfect patient visit with the right supplies'],
 ['breath','Deep Breath','A perfect station in the respiratory lab']
];
// Daily quests: [id, text, goal, bonus XP]. Each day picks 3, the same for the whole class.
var QUESTS=[
 ['tasks','Finish 2 tasks',2,30],
 ['perfect','Get every step right on a task',1,40],
 ['exam','Finish an exam-room task',1,30],
 ['desk','Finish a front-desk task',1,30],
 ['phone','Finish a phone task',1,30],
 ['xp','Earn 100 XP',100,40],
 ['safe','Finish a skill with no unsafe choices',1,30],
 ['shift','Finish a whole shift',1,50],
 ['notes','Get 2 chart notes right',2,30]
];
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};

function load(){var d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!d||typeof d!=='object'||!d.p||typeof d.p!=='object')d={v:1,p:{}};return d}
function store(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}if(window.ACCT)ACCT.changed()}
var off=function(S){return!S||S.demo||!S.n||S.n==='guest'};
function player(d,n){var p=d.p[n];if(!p||typeof p!=='object')p=d.p[n]={};p.xp=Math.max(0,+p.xp||0);if(!p.badges||typeof p.badges!=='object')p.badges={};p.safe=+p.safe||0;p.notes=+p.notes||0;if(!Array.isArray(p.seen))p.seen=[];return p}
function rankOf(xp){var i=0;while(i+1<RANKS.length&&xp>=RANKS[i+1][1])i++;var cur=RANKS[i],nx=RANKS[i+1];return{i:i,name:cur[0],from:cur[1],reward:cur[2]||'',to:nx?nx[1]:null,next:nx?nx[0]:null,nextReward:nx?nx[2]||'':''}}
function today(o){var t=new Date();if(o)t.setDate(t.getDate()+o);return t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2)}
// The 3 quests for a date, picked by a fixed shuffle so every device agrees.
function questsFor(day){var h=0;for(var i=0;i<day.length;i++)h=(h*31+day.charCodeAt(i))>>>0;var a=QUESTS.slice(),out=[];while(out.length<3){h=(h*1103515245+12345)>>>0;out.push(a.splice(h%a.length,1)[0])}return out}
function dayOf(p){var d=today();if(!p.day||p.day.d!==d)p.day={d:d,c:{},done:[]};return p.day}
// Adds n to counter k for today and pays any quest that is now complete.
function tick(p,k,n,ev){if(!n)return;var D=dayOf(p);D.c[k]=(D.c[k]||0)+n;questsFor(D.d).forEach(function(q){if(q[0]===k&&D.done.indexOf(k)<0&&D.c[k]>=q[2]){D.done.push(k);ev.push({t:'quest',name:q[1],amt:q[3]});addXp(p,q[3],ev)}})}
// Day streak: counts days in a row with at least one finished task.
function streak(p,ev){var d=today();if(!p.streak)p.streak={last:'',n:0};if(p.streak.last===d)return;p.streak.n=p.streak.last===today(-1)?p.streak.n+1:1;p.streak.last=d;if(p.streak.n>=3)badge(p,'roll',ev)}
function gid(S){if(!S.gid)S.gid=Date.now().toString(36)+Math.random().toString(36).slice(2,7);return S.gid}
function seen(p,k){if(p.seen.indexOf(k)>=0)return true;p.seen.push(k);if(p.seen.length>300)p.seen=p.seen.slice(-300);return false}
function badge(p,id,ev){if(p.badges[id])return;p.badges[id]=today();var b=BADGES.filter(function(x){return x[0]===id})[0];ev.push({t:'badge',name:b[1],why:b[2]})}

// Adds XP to player p and records level-ups in ev.
function addXp(p,amt,ev){var before=rankOf(p.xp);p.xp+=amt;var after=rankOf(p.xp);if(after.i>before.i)ev.push({t:'rank',name:after.name,reward:after.reward})}
function gain(p,amt,why,ev){amt=Math.round(amt);if(amt<=0)return;ev.push({t:'xp',amt:amt,why:why});addXp(p,amt,ev);tick(p,'xp',amt,ev)}

// Called when a task is finished and scored. R is the list of scored steps. S.max caps how many steps earn XP.
function onTask(S,t,R){if(off(S)||!t||!Array.isArray(R)||!R.length)return;var d=load(),p=player(d,S.n),ev=[];if(seen(p,gid(S)+':'+S.i))return;
 var m=S.mode==='practice'?0.5:1,right=R.filter(function(x){return x.ok}).length,all=right===R.length;
 gain(p,Math.min(right,S.max||right)*XP_STEP*m,right+' of '+R.length+' steps right',ev);
 if(all)gain(p,XP_PERFECT*m,'every step right',ev);
 var unsafe=R.filter(function(x){return /unsafe choices/i.test(x.s)})[0];
 if(unsafe){if(unsafe.ok){p.safe++;if(p.safe>=5)badge(p,'safety',ev)}else p.safe=0}
 p.notes+=R.filter(function(x){return x.ok&&/\bnote\b/i.test(x.s)}).length;if(p.notes>=10)badge(p,'notes',ev);
 var nOk=R.filter(function(x){return x.ok&&/\bnote\b/i.test(x.s)}).length;
 streak(p,ev);tick(p,'tasks',1,ev);tick(p,'notes',nOk,ev);if(all)tick(p,'perfect',1,ev);if(unsafe&&unsafe.ok)tick(p,'safe',1,ev);
 tick(p,'exam',EXAM.indexOf(t.k)>=0?1:0,ev);tick(p,'desk',FRONT.indexOf(t.k)>=0?1:0,ev);tick(p,'phone',PHONE.indexOf(t.k)>=0?1:0,ev);
 if(all){badge(p,'flawless',ev);if(FRONT.indexOf(t.k)>=0)badge(p,'desk',ev);if(PHONE.indexOf(t.k)>=0)badge(p,'phone',ev);if(EXAM.indexOf(t.k)>=0)badge(p,'exam',ev)}
 store(d);show(ev);hud(S);revBox(p)}

// Gives one badge outside a shift, such as from a practice module.
function award(n,id){if(off({n:n}))return;var d=load(),ev=[];badge(player(d,n),id,ev);store(d);show(ev)}

// CMAC study progress: q is right and wrong counts by question, ex is past exams (see study/study.js).
function saveStudy(n,s){if(off({n:n}))return;var d=load();player(d,n).study=s;store(d)}
// Keeps the more practiced count for each question, and every exam from both computers.
function joinStudy(a,b){var q={},ex={};[b,a].forEach(function(s){for(var k in s.q||{})if(!q[k]||s.q[k][0]+s.q[k][1]>=q[k][0]+q[k][1])q[k]=s.q[k];(s.ex||[]).forEach(function(e){ex[e[0]]=e})});return{q:q,ex:Object.keys(ex).sort(function(x,y){return x-y}).slice(-20).map(function(k){return ex[k]})}}

// Joins progress from another computer (far) into this one. XP comes from whichever is further along.
function merge(n,far){if(!far||typeof far!=='object')return;var d=load(),a=player(d,n),t={p:{f:far}},b=player(t,'f'),hi=b.xp>a.xp?b:a,lo=hi===b?a:b,o=JSON.parse(JSON.stringify(hi)),k;
 for(k in lo.badges)if(!o.badges[k]||lo.badges[k]<o.badges[k])o.badges[k]=lo.badges[k];
 o.notes=Math.max(a.notes,b.notes);o.safe=Math.max(a.safe,b.safe);o.seen=lo.seen.filter(function(x){return hi.seen.indexOf(x)<0}).concat(hi.seen).slice(-300);
 if(lo.streak&&(!o.streak||lo.streak.last>o.streak.last||(lo.streak.last===o.streak.last&&lo.streak.n>o.streak.n)))o.streak=lo.streak;
 if(lo.day&&(!o.day||lo.day.d>o.day.d))o.day=lo.day;else if(lo.day&&o.day&&lo.day.d===o.day.d){for(k in lo.day.c)o.day.c[k]=Math.max(o.day.c[k]||0,lo.day.c[k]);lo.day.done.forEach(function(x){if(o.day.done.indexOf(x)<0)o.day.done.push(x)})}
 if(a.study||b.study)o.study=joinStudy(a.study||{},b.study||{});
 d.p[n]=o;store(d)}

// Called when the shift report opens.
function onEnd(S){var bx=document.getElementById('gEnd');if(off(S)){if(bx)bx.innerHTML='';return}var d=load(),p=player(d,S.n),ev=[];if(!seen(p,gid(S)+':end')){
 var all=(S.res||[]).reduce(function(a,r){return a.concat(r||[])},[]);
 if(all.length){gain(p,XP_SHIFT*(S.mode==='practice'?0.5:1),'shift finished',ev);badge(p,'first',ev);if(all.every(function(x){return x.ok}))badge(p,'perfect',ev);tick(p,'shift',1,ev)}
 store(d);show(ev)}
 hud(S);var box=document.getElementById('gEnd');if(box)box.innerHTML=trophies(p)}

function questHTML(p){var D=dayOf(p),st=p.streak&&(p.streak.last===today()||p.streak.last===today(-1))?p.streak.n:0;
 return'<h2>Today\'s quests</h2><ul class="gQ">'+questsFor(D.d).map(function(q){var c=Math.min(D.c[q[0]]||0,q[2]),ok=D.done.indexOf(q[0])>=0;return'<li class="'+(ok?'got':'')+'"><span>'+(ok?'Done':c+' / '+q[2])+'</span>'+esc(q[1])+' <i>+'+q[3]+' XP</i></li>'}).join('')+'</ul><p class="small">Day streak: <b>'+st+'</b> '+(st===1?'day':'days')+'. New quests every day.</p>'}
// Quest panel on the task review screen, above Next task.
function revBox(p){var v=document.getElementById('vRev'),nx=document.getElementById('nx');if(!v||!nx)return;var b=document.getElementById('gRev');if(!b){b=document.createElement('div');b.id='gRev';v.insertBefore(b,nx)}b.innerHTML=questHTML(p)}
function trophies(p){var r=rankOf(p.xp);
 var head='<h2>Your rank</h2><p class="gRank"><b>'+esc(r.name)+'</b> &middot; '+p.xp+' XP'+(r.to?' &middot; '+(r.to-p.xp)+' XP to '+esc(r.next):' &middot; top rank')+'</p>';
 var list=BADGES.map(function(b){var got=p.badges[b[0]];return'<li class="gB'+(got?' got':'')+'"><b>'+esc(b[1])+'</b><span>'+esc(b[2])+'</span><i>'+(got?'Earned':'Locked')+'</i></li>'}).join('');
 if(r.reward)head+='<p>Your reward: <b>'+esc(r.reward)+'</b>. Show this screen to your teacher.</p>';if(r.nextReward)head+='<p>Next reward at '+esc(r.next)+': '+esc(r.nextReward)+'</p>';
 return head+questHTML(p)+'<h2>Badges</h2><ul class="gBadges">'+list+'</ul>'}

// Rank and XP bar in the top bar.
function hud(S){var bar=document.getElementById('bar');if(!bar)return;var h=document.getElementById('gHud');
 if(off(S)){if(h)h.hidden=true;return}
 if(!h){h=document.createElement('span');h.id='gHud';var out=document.getElementById('out');bar.insertBefore(h,out||null)}
 var p=player(load(),S.n),r=rankOf(p.xp),pct=r.to?Math.round((p.xp-r.from)/(r.to-r.from)*100):100,key=r.name+'|'+p.xp;
 h.hidden=false;if(h.dataset.k===key)return;h.dataset.k=key;
 h.innerHTML='<span>'+esc(r.name)+'</span><span class="gBar" role="progressbar" aria-label="XP to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></span><span><b>'+p.xp+'</b> XP</span>'}

// Pop-ups for XP, new ranks and badges.
function show(ev){var xp=ev.filter(function(e){return e.t==='xp'});if(xp.length>1)ev=[{t:'xp',amt:xp.reduce(function(a,e){return a+e.amt},0),why:xp.map(function(e){return e.why}).join(', ')}].concat(ev.filter(function(e){return e.t!=='xp'}));if(!ev.length)return;var box=document.getElementById('gToasts');if(!box){box=document.createElement('div');box.id='gToasts';box.setAttribute('aria-live','polite');document.body.appendChild(box)}
 ev.forEach(function(e,i){var el=document.createElement('div');el.className='gT gT-'+e.t;
  el.innerHTML=e.t==='xp'?'<b>+'+e.amt+' XP</b> '+esc(e.why):e.t==='rank'?'<b>New rank:</b> '+esc(e.name)+(e.reward?'<br><span>Reward: '+esc(e.reward)+'. Tell your teacher.</span>':''):e.t==='quest'?'<b>Quest done:</b> '+esc(e.name)+' <span>+'+e.amt+' XP</span>':'<b>Badge earned:</b> '+esc(e.name)+'<br><span>'+esc(e.why)+'</span>';
  setTimeout(function(){box.appendChild(el);setTimeout(function(){el.remove()},4200)},i*450)})}

var css=document.createElement('style');css.textContent=
 '#gHud{display:inline-flex;align-items:center;gap:8px;font-weight:600}'+
 '#gHud .gBar{display:inline-block;width:90px;height:8px;border-radius:4px;background:#4a4a52;overflow:hidden}'+
 '#gHud .gBar span{display:block;height:100%;background:#f2c94c}'+
 '#gToasts{position:fixed;right:16px;top:64px;display:flex;flex-direction:column;gap:8px;z-index:60;max-width:300px;pointer-events:none}'+
 '.gT{background:#17171a;color:#fff;border-left:5px solid #f2c94c;border-radius:8px;padding:10px 14px;box-shadow:0 4px 14px rgba(0,0,0,.25);animation:gIn .25s ease-out}'+
 '.gT-rank{border-left-color:#6fcf97}.gT-quest{border-left-color:#bb6bd9}'+
 '.gQ{list-style:none;padding:0;margin:0 0 6px}.gQ li{padding:6px 0;border-bottom:1px solid #dcdde0}.gQ li span{display:inline-block;min-width:56px;font-weight:700}.gQ li i{font-style:normal;color:#6b6b72;font-size:14px}.gQ li.got{color:#2e7d32}#gRev{margin:14px 0}'+
 '.gT-badge{border-left-color:#56ccf2}.gT span{font-weight:400;font-size:14px}'+
 '@keyframes gIn{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}'+
 '@media (prefers-reduced-motion:reduce){.gT{animation:none}}'+
 '#gEnd{margin-top:20px}#gEnd h2{margin-top:18px}.gRank{font-size:18px}.gBadges{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}'+
 '.gB{border:1px solid #c9cbd0;border-radius:8px;padding:8px 10px;opacity:.55}.gB.got{opacity:1;border-color:#f2c94c;border-width:2px}'+
 '.gB b,.gB span,.gB i{display:block}.gB span{font-size:14px}.gB i{font-size:13px;font-style:normal;margin-top:4px}';
document.head.appendChild(css);

window.CDG={gid:gid,merge:merge,saveStudy:saveStudy,get:function(n){return player(load(),n)},onTask:onTask,onEnd:onEnd,award:award,hud:hud,rankOf:rankOf,_load:load};
})();
