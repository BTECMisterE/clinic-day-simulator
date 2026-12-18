// Game layer for Clinic Day Simulator: XP, ranks, badges and pop-ups.
// Everything is saved on this device only, by student number. Nothing is sent anywhere.
// Add ?game=off to the page link to turn the whole layer off.
(function(){
'use strict';
var OFF=/(^|[?&])game=off(&|$)/.test(location.search);
var KEY='clinicday1_game';
var XP_STEP=10,XP_PERFECT=25,XP_SHIFT=50;
var RANKS=[['Trainee',0],['Student MA',150],['Rooming Rookie',400],['Clinical MA',800],['Senior MA',1400],['Lead MA',2200],['Clinic Champion',3200]];
var FRONT=['in','ns','out'],PHONE=['nu','er','mv'],EXAM=['room','sk'];
var BADGES=[
 ['first','First Shift','Finish any shift'],
 ['flawless','Flawless','Every step right on one task'],
 ['perfect','Perfect Shift','Every step right on a whole shift'],
 ['safety','Safety First','5 tasks in a row with no unsafe choices'],
 ['desk','Front Desk Ace','A perfect check-in, scheduling or checkout task'],
 ['phone','Phone Pro','A perfect phone task'],
 ['exam','Exam Room Expert','A perfect rooming or skill task'],
 ['notes','Charting Champ','10 chart notes done right']
];
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};

function load(){var d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!d||typeof d!=='object'||!d.p||typeof d.p!=='object')d={v:1,p:{}};return d}
function store(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function player(d,n){var p=d.p[n];if(!p||typeof p!=='object')p=d.p[n]={};p.xp=Math.max(0,+p.xp||0);if(!p.badges||typeof p.badges!=='object')p.badges={};p.safe=+p.safe||0;p.notes=+p.notes||0;if(!Array.isArray(p.seen))p.seen=[];return p}
function rankOf(xp){var i=0;while(i+1<RANKS.length&&xp>=RANKS[i+1][1])i++;var cur=RANKS[i],nx=RANKS[i+1];return{i:i,name:cur[0],from:cur[1],to:nx?nx[1]:null,next:nx?nx[0]:null}}
function today(){var t=new Date();return t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2)}
function gid(S){if(!S.gid)S.gid=Date.now().toString(36)+Math.random().toString(36).slice(2,7);return S.gid}
function seen(p,k){if(p.seen.indexOf(k)>=0)return true;p.seen.push(k);if(p.seen.length>300)p.seen=p.seen.slice(-300);return false}
function badge(p,id,ev){if(p.badges[id])return;p.badges[id]=today();var b=BADGES.filter(function(x){return x[0]===id})[0];ev.push({t:'badge',name:b[1],why:b[2]})}

// Adds XP to player p and records level-ups in ev.
function gain(p,amt,why,ev){amt=Math.round(amt);if(amt<=0)return;var before=rankOf(p.xp);p.xp+=amt;ev.push({t:'xp',amt:amt,why:why});var after=rankOf(p.xp);if(after.i>before.i)ev.push({t:'rank',name:after.name})}

// Called when a task is finished and scored. R is the list of scored steps.
function onTask(S,t,R){if(OFF||!S||S.demo||!t||!Array.isArray(R)||!R.length)return;var d=load(),p=player(d,S.n),ev=[];if(seen(p,gid(S)+':'+S.i))return;
 var m=S.mode==='practice'?0.5:1,right=R.filter(function(x){return x.ok}).length,all=right===R.length;
 gain(p,right*XP_STEP*m,right+' of '+R.length+' steps right',ev);
 if(all)gain(p,XP_PERFECT*m,'every step right',ev);
 var unsafe=R.filter(function(x){return /unsafe choices/i.test(x.s)})[0];
 if(unsafe){if(unsafe.ok){p.safe++;if(p.safe>=5)badge(p,'safety',ev)}else p.safe=0}
 p.notes+=R.filter(function(x){return x.ok&&/\bnote\b/i.test(x.s)}).length;if(p.notes>=10)badge(p,'notes',ev);
 if(all){badge(p,'flawless',ev);if(FRONT.indexOf(t.k)>=0)badge(p,'desk',ev);if(PHONE.indexOf(t.k)>=0)badge(p,'phone',ev);if(EXAM.indexOf(t.k)>=0)badge(p,'exam',ev)}
 store(d);show(ev);hud(S)}

// Called when the shift report opens.
function onEnd(S){if(OFF||!S||S.demo)return;var d=load(),p=player(d,S.n),ev=[];if(!seen(p,gid(S)+':end')){
 var all=(S.res||[]).reduce(function(a,r){return a.concat(r||[])},[]);
 if(all.length){gain(p,XP_SHIFT*(S.mode==='practice'?0.5:1),'shift finished',ev);badge(p,'first',ev);if(all.every(function(x){return x.ok}))badge(p,'perfect',ev)}
 store(d);show(ev)}
 hud(S);var box=document.getElementById('gEnd');if(box)box.innerHTML=trophies(p)}

function trophies(p){var r=rankOf(p.xp);
 var head='<h2>Your rank</h2><p class="gRank"><b>'+esc(r.name)+'</b> &middot; '+p.xp+' XP'+(r.to?' &middot; '+(r.to-p.xp)+' XP to '+esc(r.next):' &middot; top rank')+'</p>';
 var list=BADGES.map(function(b){var got=p.badges[b[0]];return'<li class="gB'+(got?' got':'')+'"><b>'+esc(b[1])+'</b><span>'+esc(b[2])+'</span><i>'+(got?'Earned':'Locked')+'</i></li>'}).join('');
 return head+'<h2>Badges</h2><ul class="gBadges">'+list+'</ul>'}

// Rank and XP bar in the top bar.
function hud(S){var bar=document.getElementById('bar');if(!bar)return;var h=document.getElementById('gHud');
 if(OFF||!S||S.demo){if(h)h.hidden=true;return}
 if(!h){h=document.createElement('span');h.id='gHud';var out=document.getElementById('out');bar.insertBefore(h,out||null)}
 var p=player(load(),S.n),r=rankOf(p.xp),pct=r.to?Math.round((p.xp-r.from)/(r.to-r.from)*100):100,key=r.name+'|'+p.xp;
 h.hidden=false;if(h.dataset.k===key)return;h.dataset.k=key;
 h.innerHTML='<span>'+esc(r.name)+'</span><span class="gBar" role="progressbar" aria-label="XP to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></span><span><b>'+p.xp+'</b> XP</span>'}

// Pop-ups for XP, new ranks and badges.
function show(ev){var xp=ev.filter(function(e){return e.t==='xp'});if(xp.length>1)ev=[{t:'xp',amt:xp.reduce(function(a,e){return a+e.amt},0),why:xp.map(function(e){return e.why}).join(', ')}].concat(ev.filter(function(e){return e.t!=='xp'}));if(!ev.length)return;var box=document.getElementById('gToasts');if(!box){box=document.createElement('div');box.id='gToasts';box.setAttribute('aria-live','polite');document.body.appendChild(box)}
 ev.forEach(function(e,i){var el=document.createElement('div');el.className='gT gT-'+e.t;
  el.innerHTML=e.t==='xp'?'<b>+'+e.amt+' XP</b> '+esc(e.why):e.t==='rank'?'<b>New rank:</b> '+esc(e.name):'<b>Badge earned:</b> '+esc(e.name)+'<br><span>'+esc(e.why)+'</span>';
  setTimeout(function(){box.appendChild(el);setTimeout(function(){el.remove()},4200)},i*450)})}

var css=document.createElement('style');css.textContent=
 '#gHud{display:inline-flex;align-items:center;gap:8px;font-weight:600}'+
 '#gHud .gBar{display:inline-block;width:90px;height:8px;border-radius:4px;background:#4a4a52;overflow:hidden}'+
 '#gHud .gBar span{display:block;height:100%;background:#f2c94c}'+
 '#gToasts{position:fixed;right:16px;top:64px;display:flex;flex-direction:column;gap:8px;z-index:60;max-width:300px;pointer-events:none}'+
 '.gT{background:#17171a;color:#fff;border-left:5px solid #f2c94c;border-radius:8px;padding:10px 14px;box-shadow:0 4px 14px rgba(0,0,0,.25);animation:gIn .25s ease-out}'+
 '.gT-rank{border-left-color:#6fcf97}.gT-badge{border-left-color:#56ccf2}.gT span{font-weight:400;font-size:14px}'+
 '@keyframes gIn{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}'+
 '@media (prefers-reduced-motion:reduce){.gT{animation:none}}'+
 '#gEnd{margin-top:20px}#gEnd h2{margin-top:18px}.gRank{font-size:18px}.gBadges{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}'+
 '.gB{border:1px solid #c9cbd0;border-radius:8px;padding:8px 10px;opacity:.55}.gB.got{opacity:1;border-color:#f2c94c;border-width:2px}'+
 '.gB b,.gB span,.gB i{display:block}.gB span{font-size:14px}.gB i{font-size:13px;font-style:normal;margin-top:4px}';
document.head.appendChild(css);

window.CDG={off:OFF,onTask:onTask,onEnd:onEnd,hud:hud,rankOf:rankOf,_load:load};
})();
