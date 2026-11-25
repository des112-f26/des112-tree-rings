/* Tree Rings · Time: the page logic. Plain JavaScript, no libraries, no build step. Notes and moments are kept in this browser (localStorage). */
(function(){
var NS="http://www.w3.org/2000/svg",DAY=864e5,EN="en-US";
function $(i){return document.getElementById(i);}
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e;}
function pad(n){return (n<10?"0":"")+n;}
function mid(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
function t0(){return mid(new Date());}
function keyOf(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function parseKey(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
function dd(a,b){return Math.round((mid(a)-mid(b))/DAY);}
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);return localStorage.getItem(k)===v;}catch(e){return false;}}
function ymd(ms){return new Date(ms).toLocaleDateString(EN,{year:"numeric",month:"short",day:"numeric"});}
var h24=new Intl.DateTimeFormat([],{hour:"numeric"}).resolvedOptions().hour12===false;
function timeStr(d){return (d||new Date()).toLocaleTimeString(EN,{hour:"2-digit",minute:"2-digit",hourCycle:h24?"h23":"h12"});}
/* the big time: AM or PM is set small, so the Day / Hour switch always fits beside it */
function setClk(s){var e=$("clock");if(e.textContent===s)return;var m=/^(.*\d)(\s*[AP]M)$/i.exec(s);
  e.textContent=m?m[1]:s;
  if(m){var sm=document.createElement("small");sm.textContent=m[2];e.appendChild(sm);}}

/* ---------- state ---------- */
var start=null,sv=lsGet("trStart2");
if(sv&&/^\d{4}-\d{2}-\d{2}$/.test(sv))start=parseKey(sv);
else{var so=lsGet("trStart");if(so&&!isNaN(+so))start=mid(new Date(+so));}
if(!start){var tt=t0();start=new Date(tt.getFullYear(),tt.getMonth(),tt.getDate()-29);}
if(start>t0())start=t0();
lsSet("trStart2",keyOf(start));
var local={};
try{local=JSON.parse(lsGet("trNotes2")||"{}")||{};}catch(e){local={};}
try{var old=JSON.parse(lsGet("trNotes")||"{}")||{};
  Object.keys(old).forEach(function(k){var d=new Date(+k);if(!isNaN(d)&&typeof old[k]==="string"&&old[k]){var kk=keyOf(d);if(!local[kk])local[kk]=old[k];}});
  lsSet("trNotes2",JSON.stringify(local));localStorage.removeItem("trNotes");}catch(e){}
var dbNotes={},dbOK=false,dbCol=null;
/* How each day felt (Fast, Normal or Slow) and what a person wrote later about a day. Like the notes, they are kept in this browser
   and also with the account when it is there. A reflection is a separate list: the original note is never changed by it. */
var FKEYS=["Fast","Normal","Slow"],localFeel={},localRefl={},dbFeel={},dbRefl={},DAYRE=/^\d{4}-\d{2}-\d{2}$/;
try{var fj=JSON.parse(lsGet("trFeel")||"{}");if(fj&&typeof fj==="object")Object.keys(fj).forEach(function(k){if(DAYRE.test(k)&&FKEYS.indexOf(fj[k])>=0)localFeel[k]=fj[k];});}catch(e){}
function okRefl(a){return Array.isArray(a)?a.filter(function(r){return r&&typeof r.text==="string"&&r.text&&typeof r.t==="number"&&isFinite(r.t);})
  .map(function(r){return {t:r.t,text:r.text.slice(0,120)};}).sort(function(x,y){return x.t-y.t;}).slice(-30):[];}
try{var rj=JSON.parse(lsGet("trRefl")||"{}");if(rj&&typeof rj==="object")Object.keys(rj).forEach(function(k){if(DAYRE.test(k)){var l=okRefl(rj[k]);if(l.length)localRefl[k]=l;}});}catch(e){}
function feelFor(k){if(dbOK&&Object.prototype.hasOwnProperty.call(dbFeel,k))return dbFeel[k];return localFeel[k]||"";}
function reflFor(k){if(dbOK&&Object.prototype.hasOwnProperty.call(dbRefl,k))return dbRefl[k];return localRefl[k]||[];}
/* the hint "Click a ring to explore a day." is for a first visit: it stays until a ring is clicked, and for the first few visits at most */
var visits=(parseInt(lsGet("trVisits"),10)||0)+1,ringSeen=lsGet("trRing")==="1";lsSet("trVisits",String(visits));
var extra=0,xcap=30,sel=-1,tour=-1,lightOpen=false,rpOn=false,rp=null,rt=0,page=0,lastReal=0;
/* the replay: stops are today's moments, rpHold is how long the light still waits at one, rpLit is the one on show */
var rpStops=[],rpI=0,rpHold=0,rpLit=null,rpT=12,rpD=0,rpLast=0;
var FEELS=["Slow","Normal","Fast"];
var moments=[],momView="none",momT=null,momAt=0,momOpener=null,hintOn=lsGet("trHint")!=="1",hintT=null,rec=null;
var LBL="Watch a day in 12 seconds";
/* the dial's view: "day" is one circle for 24 hours, "hour" is one circle for the 60 minutes of the current hour */
var dialMode="day";
function real(){return Math.max(1,dd(t0(),start)+1);}
function count(){return real()+extra;}
function cur(){return real()-1;}
function dayD(i){return new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);}
function dk(i){return keyOf(dayD(i));}
/* the year is added only for a day outside this year, so "that exact date" is never a guess */
function fmt(i){var d=dayD(i),o={weekday:"long",month:"long",day:"numeric"};if(d.getFullYear()!==t0().getFullYear())o.year="numeric";return d.toLocaleDateString(EN,o);}
function fmtMD(i){return dayD(i).toLocaleDateString(EN,{month:"long",day:"numeric"});}
function noteFor(k){if(dbOK&&Object.prototype.hasOwnProperty.call(dbNotes,k))return dbNotes[k];return local[k]||"";}
lastReal=real();

/* ---------- views (details open in place) ---------- */
var VIEWS={n:["Main","Tour","Info","Rec"],d:["Main","Entry","Edit","Info"],t:["List","Add","Info"]},cvw={n:"Main",d:"Main",t:"List"},IP={n:["nIT","nIB","nIA"],d:["dIT","dIB","dIA"],t:["tIT","tIB","tIA"]};
function setView(p,name,focus){if(p==="n"&&name!=="Rec"&&rec)recReset();cvw[p]=name;
  VIEWS[p].forEach(function(v){var e=$(p+v),on=v===name;e.classList.toggle("off",!on);if(on)e.removeAttribute("inert");else e.setAttribute("inert","");});
  if(focus!==false&&name!=="Main"&&name!=="List"){var f=$(p+name).querySelector("button:not([disabled]):not([hidden]),textarea,input");if(f)f.focus({preventScroll:true});}}
function closeView(p){setView(p,p==="t"?"List":"Main",false);}
function mkBtn(t,f){var b=document.createElement("button");b.type="button";b.textContent=t;b.onclick=f;return b;}
function info(p,title,lines,acts){var ids=IP[p];if(p==="n")pauseReplay();$(ids[0]).textContent=title;var b=$(ids[1]);b.innerHTML="";
  lines.forEach(function(t){var q=document.createElement("p");q.textContent=t;b.appendChild(q);});
  var a=$(ids[2]);a.innerHTML="";
  (acts||[]).forEach(function(x){a.appendChild(mkBtn(x[0],function(){closeView(p);x[1]();}));});
  a.appendChild(mkBtn("Done",function(){closeView(p);}));
  setView(p,"Info");fitInfo($(p+"Info"));}
/* on a very small panel the heading steps aside (it is still read aloud) so the text and Done stay inside; if that is still not enough the text shrinks a little */
function fitInfo(v){v.classList.remove("nt");v.style.removeProperty("--ip");
  var f=v.firstElementChild,l=v.lastElementChild,b=v.querySelector(".vb");if(!f||!l||!b)return;
  function over(t){return l.getBoundingClientRect().bottom-t.getBoundingClientRect().top>v.clientHeight+1;}
  if(!over(f))return;
  v.classList.add("nt");
  var fs=parseFloat(getComputedStyle(b.firstElementChild||b).fontSize)||18;
  while(over(b)&&fs>13){fs-=.5;v.style.setProperty("--ip",fs+"px");}}

/* ---------- ring geometry ---------- */
/* How far a day's ring sits from the one inside it depends on how that day felt: Fast pulls it closer, Slow pushes it away.
   The whole tree keeps the same size, so the days are compared with each other. */
var FW={Fast:.5,Normal:1,Slow:2};
function feelW(i){return i>0&&i<real()?FW[feelFor(dk(i))]||1:1;}
/* a ring never wobbles far enough to cross its neighbours, even where two rings sit close together */
function lims(G){var n=G.rad.length,L=[],i;
  for(i=0;i<n;i++){var a=i>0?G.rad[i]-G.rad[i-1]:G.g,b=i<n-1?G.rad[i+1]-G.rad[i]:G.g;L[i]=.32*Math.min(a,b);}
  G.lim=L;return G;}
function geom(n){var g=Math.min(14,244/Math.max(n-1,1)),rad=[6],i;
  for(i=1;i<n;i++)rad[i]=rad[i-1]+g*feelW(i)*(1+.22*Math.sin(i*1.9)+.12*Math.sin(i*.7+1));
  if(n>1){var k=(n-1)*g/(rad[n-1]-6);for(i=1;i<n;i++)rad[i]=6+(rad[i]-6)*k;}
  return lims({g:g,rad:rad,amp:Math.min(g*.28,3.2)});}
function wob(G,i,t){var j=Math.min(Math.floor(i),G.rad.length-1),a=Math.min(G.amp,G.rad[j]*.18,G.lim?G.lim[j]:9);
  return a*(.55*Math.sin(2*t+.5+i*.09)+.3*Math.sin(3*t+1.7+i*.13)+.15*Math.sin(5*t+.3+i*.2));}
function ringW(G,i){var gp=i>0?G.rad[i]-G.rad[i-1]:G.g;return Math.min(Math.max(G.g*.62,1.2),Math.max(gp*.9,.8))*(.85+.25*Math.sin(i*2.3+.5));}
/* a ring's tap zone runs from halfway to the ring inside it to halfway to the ring outside it, so the zones never overlap
   and every ring can be tapped on its own line, even a tight ring (a Fast day) that sits next to a wide one (a Slow day) */
function hitIn(G,i){return i>0?(G.rad[i-1]+G.rad[i])/2:0;}
function hitOut(G,i){var n=G.rad.length;return i<n-1?(G.rad[i]+G.rad[i+1])/2:G.rad[i]+G.g/2;}
function hitR(G,i){return (hitIn(G,i)+hitOut(G,i))/2;}
function hitW(G,i){return Math.max(hitOut(G,i)-hitIn(G,i),.5);}
/* a pinned day's dot sits on its ring; the angles step round the tree so neighbouring dots never sit on top of each other */
function pinXY(G,i){var a=-Math.PI/4+i*2.39996,r=G.rad[i]+wob(G,i,a);return [Math.cos(a)*r,Math.sin(a)*r];}
function pth(G,base,i){var d="";for(var k=0;k<120;k++){var t=k*Math.PI/60,r=base+wob(G,i,t);d+=(k?"L":"M")+(Math.cos(t)*r).toFixed(1)+" "+(Math.sin(t)*r).toFixed(1);}return d+"Z";}
function col(i,n){var c=n-1-extra;if(i===c)return "hsl(100,32%,38%)";if(i>c)return "hsl(100,22%,26%)";if(i>=c-3)return "hsl("+(90-(c-i)*15)+",30%,"+(30+(i-c+3)*2)+"%)";return "hsl("+(26+i%3*2)+","+(38+(i%2)*8)+"%,"+(18+(i%2)*7+i/n*8)+"%)";}

function draw(svg,tap){
  hideTip();
  svg.innerHTML="";svg._dg=null;svg._dg2=null;svg._dsig="";svg._cl=null;var n=count(),G=geom(n),rs=[],sp=[],ht=[],ps=[],i;svg._G=G;svg._n=n;
  var df=el("defs",{},svg),g=el("radialGradient",{id:"gl"+svg.id},df);
  el("stop",{offset:"0","stop-color":"#fff6c2"},g);el("stop",{offset:".25","stop-color":"#ffd84a","stop-opacity":".85"},g);el("stop",{offset:"1","stop-color":"#ffd84a","stop-opacity":"0"},g);
  el("circle",{r:3.6,fill:"#3b2a1a"},svg);
  for(i=0;i<n-1;i++)sp.push(el("path",{d:pth(G,(G.rad[i]+G.rad[i+1])/2,i+.5),fill:"none",stroke:"rgba(236,212,168,.3)","stroke-width":.6,"pointer-events":"none"},svg));
  for(i=0;i<n;i++){(function(i){
    var w=ringW(G,i);
    var c=el("path",{d:pth(G,G.rad[i],i),"class":"ring tap",stroke:col(i,n),"stroke-width":w,"pointer-events":"none"},svg);c._w=w;rs.push(c);
    var h=el("circle",{r:hitR(G,i),"class":"hit","stroke-width":hitW(G,i)},svg);ht.push(h);
    h.addEventListener("click",function(){ringTap(i,tap);});
  })(i);}
  for(i=0;i<n;i++){if(noteFor(dk(i)))ps.push(mkPin(svg,G,i,tap));}
  svg._anc=ps.length?ps[0].g:null;
  var ct=el("circle",{r:9,fill:"transparent","class":"lhit",tabindex:0,role:"button","aria-label":"First ring"},svg);
  function ctGo(){if(tap)pick(0);else if(tour>=0){tour=0;tourUpdate();}else showStart();}
  if(!svg._anc)svg._anc=ct;
  ct.addEventListener("click",ctGo);ct.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();ctGo();}});
  /* data-lg marks the three parts of the light, so Feel 10 Seconds can hide them while it runs */
  var gl=el("circle",{r:26,fill:"url(#gl"+svg.id+")","data-lg":1,"pointer-events":"none"},svg),lt=el("circle",{r:4.2,fill:"#fff3b0","data-lg":1,"pointer-events":"none"},svg);
  var lh=el("circle",{r:40,fill:"transparent","class":"lhit","data-lg":1,tabindex:0,role:"button","aria-label":tap?"Show the current time":"Save a moment"},svg);
  /* on the Now ring a tap goes to whichever is nearer: the light, or a marker that sits close to it */
  function lhGo(e){if(tap){toggleLight();return;}
    /* while the replay is stopped on a moment, the light and the lit marker are one thing: tapping it opens that record */
    if(rpOn&&rpLit){var on=rpLit,k=(svg._cl||[]).filter(function(x){return x.c.list.indexOf(on)>=0;})[0];
      if(k){recOpen(k.c.list,k.c.list.indexOf(on),false);return;}}
    var c=e&&e.type==="click"&&(e.clientX||e.clientY)?hitCluster(svg,e.clientX,e.clientY):null;
    if(c)recOpenCluster(c);else openMoment();}
  lh.addEventListener("click",lhGo);
  lh.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();lhGo();}});
  svg._lh=lh;svg._lt=lt;svg._gl=gl;
  /* Day: the light is where the time of day is. Hour: it is at the current minute, so at 21:02 it sits just past the top, at minute 2 */
  svg._mv=function(rate){var f=rate!==undefined?rate:(svg.id==="s1"&&dialMode==="hour")?new Date().getMinutes()/60:(Date.now()-t0())/DAY,a=f*2*Math.PI-Math.PI/2,r=G.rad[n-1]+wob(G,n-1,a),x=Math.cos(a)*r,y=Math.sin(a)*r;
    [gl,lt,lh].forEach(function(e){e.setAttribute("cx",x);e.setAttribute("cy",y);});svg._p={x:x,y:y,a:a};placeLabel(svg);};
  svg._rs=rs;svg._sp=sp;svg._ht=ht;svg._ps=ps;fitHit(svg);svg._mv(rpOn?rt:undefined);return rs;
}
/* ---------- pinned days: a dot on the ring, a preview on hover or focus, the full entry on click ---------- */
function shortDate(i){var d=dayD(i),o={weekday:"short",month:"short",day:"numeric"};if(d.getFullYear()!==t0().getFullYear())o.year="numeric";return d.toLocaleDateString(EN,o);}
function preview(t){var c=t.slice(0,44);if(t.length>44){var j=c.lastIndexOf(" ");c=(j>20?c.slice(0,j):c)+"…";}return c;}
function mkPin(svg,G,i,tap){
  var gp=el("g",{"class":"pin",tabindex:0,role:"button"},svg),xy=pinXY(G,i),
      p={g:gp,i:i,h:el("circle",{cx:xy[0],cy:xy[1],r:12,"class":"ph"},gp),gl:el("circle",{cx:xy[0],cy:xy[1],r:10,"class":"pg"},gp),d:el("circle",{cx:xy[0],cy:xy[1],r:7,"class":"pd"},gp)};
  gp.setAttribute("aria-label","Pinned day, "+fmt(i)+". Note: "+noteFor(dk(i))+". Open the entry.");
  gp.addEventListener("click",function(e){e.stopPropagation();pinGo(i,tap);});
  gp.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pinGo(i,tap);}});
  /* a mouse shows the preview on hover and the keyboard on focus; a touch screen simply opens the entry, which shows the same date and note */
  gp.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse"||e.pointerType==="pen")showTip(svg,p);});
  gp.addEventListener("pointerleave",hideTip);
  gp.addEventListener("focus",function(){if(gp.matches&&gp.matches(":focus-visible"))showTip(svg,p);});
  gp.addEventListener("blur",hideTip);
  return p;}
function pinGo(i,tap){hideTip();endRingHint();
  if(!tap&&tour>=0){tour=i;tourUpdate();return;}
  if(!tap)go(1);
  pick(i);openEntry();}
function showTip(svg,p){var fig=svg.parentNode,tip=fig.querySelector(".tip"),t=noteFor(dk(p.i)),W=fig.clientWidth,H=fig.clientHeight;if(!tip||!t||!W||!H)return;
  hideTip();tip.innerHTML="";
  var b=document.createElement("b"),s=document.createElement("span");b.textContent=shortDate(p.i);s.textContent=preview(t);tip.appendChild(b);tip.appendChild(s);tip.hidden=false;
  var S=Math.min(W,H)/600,xy=pinXY(svg._G,p.i),px=(W-600*S)/2+(xy[0]+300)*S,py=(H-600*S)/2+(xy[1]+300)*S,tw=tip.offsetWidth,th=tip.offsetHeight,
      x=Math.min(Math.max(px-tw/2,4),Math.max(4,W-tw-4)),y=py-th-12;
  if(y<4)y=Math.min(py+12,Math.max(4,H-th-4));
  tip.style.left=x+"px";tip.style.top=y+"px";}
function hideTip(){var a=document.querySelectorAll(".tip");for(var k=0;k<a.length;k++)a[k].hidden=true;}
function placePin(svg,p){var xy=pinXY(svg._G,p.i);[p.h,p.gl,p.d].forEach(function(c){c.setAttribute("cx",xy[0]);c.setAttribute("cy",xy[1]);});}
/* every ring, hit area and dot moves to its place in the current geometry (used while the rings glide to a new spacing) */
function applyGeom(svg){var G=svg._G,n=svg._n,i;if(!svg._rs||svg._rs.length!==n)return;
  for(i=0;i<n;i++){var c=svg._rs[i],w=ringW(G,i);c._w=w;c.setAttribute("d",pth(G,G.rad[i],i));c.setAttribute("stroke-width",w);
    svg._ht[i].setAttribute("r",hitR(G,i));svg._ht[i].setAttribute("stroke-width",hitW(G,i));}
  for(i=0;i<n-1;i++)svg._sp[i].setAttribute("d",pth(G,(G.rad[i]+G.rad[i+1])/2,i+.5));
  svg._ps.forEach(function(p){placePin(svg,p);});}
/* after an answer the rings glide to their new spacing (at once if the person prefers less motion) */
var animId=0;
function stopAnim(){if(animId){cancelAnimationFrame(animId);animId=0;}}
function morph(){stopAnim();
  var svs=[$("s1"),$("s2")],n=count(),to=geom(n),red=window.matchMedia&&window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(red||document.hidden||!window.requestAnimationFrame||svs.some(function(s){return !s._G||s._n!==n||!s._rs;})){redrawRings();labels();return;}
  var from=svs.map(function(s){return s._G.rad.slice();}),T0=null,D=700;
  function step(now){if(T0===null)T0=now;var u=Math.min(1,(now-T0)/D),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
    svs.forEach(function(s,k){var G=s._G,i;for(i=0;i<n;i++)G.rad[i]=from[k][i]+(to.rad[i]-from[k][i])*e;lims(G);applyGeom(s);});
    style();
    if(u<1)animId=requestAnimationFrame(step);else{animId=0;labels();svs.forEach(function(s){if(s._mv)s._mv(rpOn?rt:undefined);});}}
  animId=requestAnimationFrame(step);}
function toggleLight(){lightOpen=!lightOpen;labels();}
/* the light can look small, but its tap area is always about 48px across */
function fitHit(svg){var fig=svg.parentNode,W=fig.clientWidth,H=fig.clientHeight;if(!W||!H||!svg._lh)return;
  var S=Math.min(W,H)/600;
  svg._lh.setAttribute("r",Math.min(80,Math.max(24/S,16)));
  svg._lt.setAttribute("r",Math.max(4.2,3/S));
  svg._gl.setAttribute("r",Math.max(26,14/S));
  /* a pinned day's dot is always 10 to 17 px across, with a tap area of 18 px or more */
  var pr=Math.max(5,Math.min(8.5,Math.min(W,H)*.021)),hr=Math.max(pr+3.5,9.5);
  (svg._ps||[]).forEach(function(p){p.d.setAttribute("r",pr/S);p.gl.setAttribute("r",pr*1.75/S);p.h.setAttribute("r",hr/S);});}
function place(svg,lab,show){var fig=svg.parentNode,W=fig.clientWidth,H=fig.clientHeight;
  if(!show||!svg._p||!W||!H){lab.hidden=true;return;}
  lab.hidden=false;
  var S=Math.min(W,H)/600;
  if(lab.id==="hint"){ /* on a very small ring the hint shrinks so it stops short of the far side and never sits on a marker there */
    lab.style.fontSize="";var lim=2*svg._G.rad[svg._n-1]*S-52,w0=lab.offsetWidth;
    if(w0>lim){var pd=1.7*(parseFloat(getComputedStyle(document.documentElement).fontSize)||18),f0=parseFloat(getComputedStyle(lab).fontSize)||18;
      lab.style.fontSize=Math.max(11,f0*Math.max(.5,(lim-pd)/(w0-pd)))+"px";}}
  var p=svg._p,px=(W-600*S)/2+(p.x+300)*S,py=(H-600*S)/2+(p.y+300)*S,c=Math.cos(p.a),sn=Math.sin(p.a),
      hw=lab.offsetWidth/2,hh=lab.offsetHeight/2,d=26+Math.abs(c)*hw+Math.abs(sn)*hh,
      cx=Math.min(Math.max(px-c*d,hw),W-hw),cy=Math.min(Math.max(py-sn*d,hh),H-hh);
  lab.style.left=(cx-hw)+"px";lab.style.top=(cy-hh)+"px";}
function placeLabel(svg){
  if(svg.id==="s1"){place(svg,$("hint"),hintOn&&!rpOn&&momView==="none"&&!rec);return;}
  var lab=svg.parentNode.querySelector(".lab"),show=lightOpen&&!rpOn;
  if(show)lab.textContent="Now · "+timeStr();
  place(svg,lab,show);}
function labels(){var fig=$("fig1"),mom=$("mom"),pl=$("plate"),W=fig.clientWidth,H=fig.clientHeight;
  if(W&&H){var S=Math.min(W,H)/600,rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||18,rho=250*S-16;
    mom.classList.toggle("tight",Math.min(W,H)<250);pl.classList.toggle("tight",Math.min(W,H)<250);
    mom.style.setProperty("--ring",Math.min(W,H)+"px");mom.style.maxWidth=W+"px";mom.style.left=(fig.offsetLeft+W/2)+"px";mom.style.top=(fig.offsetTop+H/2)+"px";
    /* the record plate is kept inside the outer ring, so the dial and its markers stay visible around it */
    pl.style.setProperty("--pw",Math.max(96,Math.min(21*rem,1.75*rho))+"px");
    pl.style.setProperty("--pf",Math.max(.79*rem,Math.min(1.12*rem,Math.min(W,H)/260*.95*rem))+"px");}
  fitHit($("s1"));fitHit($("s2"));renderDial($("s1"));hourUI();placeLabel($("s1"));placeLabel($("s2"));fitDates();if(cvw.d==="Entry")fitEntry();
  if((rec||rpLit)&&W&&H)recFit();}
/* the chosen ring is thick, bright and glowing, and it is drawn above its neighbours; pinned days are small solid dots, so the two never look alike */
function style(){["s1","s2"].forEach(function(id){var s=$(id),rs=s._rs;if(!rs)return;var si=-1;
  rs.forEach(function(c,k){
    var on=(id==="s2"&&k===sel)||(id==="s1"&&k===tour),dim=(id==="s1"&&tour>=0&&!on);if(on)si=k;
    c.style.strokeWidth=on?c._w*(id==="s1"?2.8:2.6):c._w;
    c.style.stroke=on?"#f6e3b8":"";c.style.opacity=dim?".42":"";
    c.style.filter=on?"drop-shadow(0 0 4px rgba(246,227,184,.95))":"";});
  if(si>=0&&s._anc&&s._anc.parentNode===s&&rs[si].nextSibling!==s._anc)s.insertBefore(rs[si],s._anc);
  (s._ps||[]).forEach(function(p){p.g.classList.toggle("on",(id==="s2"&&p.i===sel)||(id==="s1"&&p.i===tour));});});}
function ringTap(i,tap){endRingHint();hideTip();if(tap){pick(i);return;}if(tour>=0){tour=i;tourUpdate();return;}go(1);pick(i);}
function redrawRings(){stopAnim();draw($("s1"),false);draw($("s2"),true);style();}
/* the first-visit hint goes away for good once a ring has been clicked */
function ringHintOn(){return !ringSeen&&visits<=5;}
function syncCaps(){var on=ringHintOn(),a=document.querySelectorAll(".cap .ch");for(var k=0;k<a.length;k++)a[k].hidden=!on;}
function endRingHint(){if(ringSeen)return;ringSeen=true;lsSet("trRing","1");syncCaps();}

/* ---------- Now page ---------- */
function tourText(i){var c=cur(),d=fmtMD(i);
  if(i===c)return "Ring "+(i+1)+" is today, the newest ring, where the golden light shows the time.";
  if(i>c)return "Ring "+(i+1)+" is "+d+", a day that has not happened yet.";
  if(i===0)return "Ring 1 is "+d+", the day the tree began.";
  return "Ring "+(i+1)+" is "+d+". Each ring represents one day.";}
function tourUpdate(){if(tour<0)return;var n=count();tour=Math.max(0,Math.min(n-1,tour));
  $("tourT").textContent=tourText(tour);$("tPrev").disabled=tour<=0;$("tNext").disabled=tour>=n-1;style();}
$("tPrev").onclick=function(){tour--;tourUpdate();};
$("tNext").onclick=function(){tour++;tourUpdate();};
function endTour(){tour=-1;closeView("n");style();}
$("tDone").onclick=endTour;
function showStart(){info("n","Where it began",["The first ring is "+fmt(0)+".","Since then "+real()+" rings have grown, one for each day."],[["Open that day",function(){go(1);pick(0);}]]);}
var STAT=[
  function(){if(rpOn)endReplay();tour=cur();setView("n","Tour");tourUpdate();},
  function(){var d=new Date(),f=(d-t0())/DAY,h=d.getHours()+d.getMinutes()/60;
    function ph(a,b){return h>=b?"done":h>=a?"in progress":"not yet";}
    info("n","Today so far",[Math.round(f*100)+"% of the day has passed.","Morning "+ph(0,12)+", afternoon "+ph(12,18)+", evening "+ph(18,24)+"."],[["Watch it in 12 seconds",function(){$("fast").click();}]]);},
  function(){var s=Math.max(0,24*3600-(Date.now()-t0())/1000);
    info("n","Left today",["Today ends at midnight, in "+Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m.","Then a new ring grows."],[["Preview tomorrow's ring",function(){extra=Math.min(extra+1,xcap);build();go(1);pick(count()-1);}]]);}
];
document.querySelectorAll(".st").forEach(function(b){b.onclick=function(){STAT[+b.dataset.st]();};});
$("today").onclick=function(){go(1);pick(cur());};
/* Day / Hour: tap the time, or either side of the switch. Anything open on the Now page is put away first, so nothing stale is left on the dial */
function setDial(mode){if((mode!=="day"&&mode!=="hour")||mode===dialMode)return;
  if(rpOn)endReplay();
  if(tour>=0){tour=-1;style();}
  if(cvw.n!=="Main")closeView("n");
  dialMode=mode;
  [["dDay","day"],["dHour","hour"]].forEach(function(x){var b=$(x[0]),on=x[1]===mode;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");});
  $("s1").setAttribute("aria-label",mode==="hour"?"Tree rings. The outer ring is one hour, with a moving light and the moments saved in this hour.":"Tree rings. The outer ring is a 24-hour dial with a moving light and your saved moments.");
  clock();labels();}
$("dDay").onclick=function(){setDial("day");};
$("dHour").onclick=function(){setDial("hour");};
$("clock").onclick=function(){setDial(dialMode==="day"?"hour":"day");};
/* the 12 / 24-hour choice lives in the Now page's info, so the time itself can switch the dial */
function setH24(){h24=!h24;if(rpOn){frame();if(rpLit)rpShow();}else clock();labels();}
$("hN").onclick=function(){
  info("n","The Now page",dialMode==="hour"
    ?["Each ring represents one day. The outer ring is now one hour, with minute 00 at the top.","Only moments saved in this hour are shown. Tap the time, or Day, to go back to the whole day."]
    :["Each ring represents one day. Click a ring to open that day.","The outer ring is a 24-hour dial, midnight at the top. Tap the time to see just this hour.","Tap the light to save a moment: hollow is slow, solid is normal, a diamond is fast."],
    [[h24?"Use 12-hour clock":"Use 24-hour clock",setH24]]);};

/* ---------- moments: tap the golden light, then tap Slow, Normal or Fast ---------- */
function okTime(s){var m=/^(\d{2}):(\d{2})$/.exec(s||"");return !!m&&+m[1]<24&&+m[2]<60;}
try{var mj=JSON.parse(lsGet("trMoments")||"[]");
  if(Array.isArray(mj))moments=mj.filter(function(m){return m&&typeof m.t==="number"&&isFinite(m.t)&&FEELS.indexOf(m.feel)>=0;})
    .map(function(m){var d=new Date(m.t);return {t:m.t,feel:m.feel,
      day:/^\d{4}-\d{2}-\d{2}$/.test(m.day)?m.day:keyOf(d),
      time:okTime(m.time)?m.time:pad(d.getHours())+":"+pad(d.getMinutes())};})
    .sort(function(a,b){return a.t-b.t;}).slice(-500);}catch(e){moments=[];}
function hm(s){var p=s.split(":");return new Date(2000,0,1,+p[0],+p[1]).toLocaleTimeString(EN,{hour:"numeric",minute:"2-digit",hourCycle:h24?"h23":"h12"});}
function hmMin(m){m=Math.floor(m)%1440;return hm(pad(Math.floor(m/60))+":"+pad(m%60));}
function dayLabel(k){var d=parseKey(k),n=dd(t0(),d);if(n===0)return "Today";if(n===1)return "Yesterday";
  return d.toLocaleDateString(EN,d.getFullYear()===t0().getFullYear()?{weekday:"short",month:"short",day:"numeric"}:{weekday:"short",month:"short",day:"numeric",year:"numeric"});}
function momCount(){var n=moments.length;$("momB").textContent=n+(n===1?" moment":" moments");}
function lockNow(on){["#p0 .hd","#fig1","#p0 .pn"].forEach(function(s){var e=document.querySelector(s);if(on)e.setAttribute("inert","");else e.removeAttribute("inert");});}
var MVIEWS=[["ask","mAsk"],["done","mDone"],["empty","mEmpty"],["feelAsk","fAsk"],["feelRun","fRun"],["feelRes","fRes"]];
/* the card's look: gold for saving a moment, a calm cream edge for Feel 10 Seconds, and nothing but the Stop button while it runs */
function momSkin(v){var fe=v.indexOf("feel")===0,m=$("mom");
  m.classList.toggle("calm",fe);m.classList.toggle("bare",v==="feelRun");
  $("scrim").classList.toggle("lite",v==="feelRun");$("p0").classList.toggle("feel",v==="feelRun");
  m.setAttribute("aria-label",fe?"Feel 10 seconds":"Save a moment");}
function momShow(v){clearTimeout(momT);momT=null;
  if(momView==="none")momOpener=document.activeElement;
  momView=v;momAt=Date.now();
  MVIEWS.forEach(function(x){$(x[1]).hidden=x[0]!==v;});
  momSkin(v);
  $("mom").hidden=false;$("scrim").hidden=false;lockNow(true);labels();
  var f=v==="feelAsk"?"fStart":v==="feelRun"?"fStop":v==="feelRes"?"fAgain":"";
  if(f)$(f).focus({preventScroll:true});else if(v!=="done")$("mom").focus({preventScroll:true});}
function momClose(){if(momView==="none")return;clearTimeout(momT);momT=null;momView="none";
  momSkin("none");
  $("mom").hidden=true;$("scrim").hidden=true;lockNow(false);labels();
  var o=momOpener;momOpener=null;
  if(page===0&&o&&o.focus&&document.contains(o)){try{o.focus({preventScroll:true});}catch(e){}}}
function endHint(mark){hintOn=false;clearTimeout(hintT);if(mark)lsSet("trHint","1");placeLabel($("s1"));}
if(hintOn)hintT=setTimeout(function(){endHint(false);},12000);
function openMoment(){
  if(rpOn)endReplay();
  if(tour>=0){tour=-1;style();}
  if(cvw.n!=="Main")closeView("n");
  endHint(true);
  $("mTime").textContent=timeStr();
  momShow("ask");}
function saveMoment(f){
  if(momView!=="ask"||FEELS.indexOf(f)<0)return;
  var d=new Date(),m={t:d.getTime(),day:keyOf(d),time:pad(d.getHours())+":"+pad(d.getMinutes()),feel:f};
  moments.push(m);if(moments.length>500)moments=moments.slice(-500);
  var ok=lsSet("trMoments",JSON.stringify(moments));
  momCount();
  $("mDoneS").textContent=hm(m.time)+" · Time felt "+f.toLowerCase()+(ok?"":". This browser will not keep it after a refresh.");
  momShow("done");
  momT=setTimeout(momClose,ok?1700:3600);}
document.querySelectorAll("[data-feel]").forEach(function(b){b.onclick=function(){saveMoment(b.dataset.feel);};});
/* a tap within 0.45 s of a card appearing is taken for a double-tap and ignored (a clock set back counts as old, never as stuck) */
function momYoung(){var d=Date.now()-momAt;return d>=0&&d<450;}
/* a tap on the dim area closes the cards, but never a Feel 10 Seconds run or its result, so a stray tap cannot lose them */
$("scrim").onclick=function(){if(!momYoung()&&momView!=="feelRun"&&momView!=="feelRes")momClose();};
$("hint").onclick=openMoment;
$("eDone").onclick=momClose;
momCount();

/* ---------- Feel 10 Seconds ----------
   The question card, then Start. While it runs only a round Stop button shows (the clock, the light and the bar are hidden, the rings stay as they are).
   Stop shows the real time, rounded to 0.1 s, and how far from 10 s that is; the difference comes from the rounded time so the two always add up to 10. */
var feelT0=0;
function openFeel(){
  if(rpOn)endReplay();
  if(tour>=0){tour=-1;style();}
  if(cvw.n!=="Main")closeView("n");
  momShow("feelAsk");}
function feelStart(){
  if(momView!=="feelAsk"||momYoung())return;
  momShow("feelRun");feelT0=performance.now();}
function feelStop(){
  var ms=performance.now()-feelT0;
  if(momView!=="feelRun"||ms<350)return;
  var t=Math.round(ms/100),d=t-100;
  $("fT").textContent=(t/10).toFixed(1)+" seconds";
  $("fYw").hidden=d===0;
  $("fD").textContent=d===0?"Right on time":(Math.abs(d)/10).toFixed(1)+" seconds "+(d<0?"early":"late");
  momShow("feelRes");}
$("feel").onclick=openFeel;
$("fStart").onclick=feelStart;
$("fStop").onclick=feelStop;
$("fAgain").onclick=function(){if(momView==="feelRes"&&!momYoung())momShow("feelAsk");};
$("fBack").onclick=function(){if(momView==="feelRes"&&!momYoung())momClose();};
$("fX").onclick=function(){if(momView==="feelAsk")momClose();};

/* ---------- the outer ring as a 24-hour dial: four ticks, and one marker for every moment ---------- */
var GOLD="#ffd84a",CREAM="#f1e2c0",INK="#14100c";
function minOf(m){var p=m.time.split(":");return +p[0]*60+ +p[1];}
/* the dial shows every saved moment by its time of day; the Hour view shows only the moments from the current hour, by minute.
   hh is the hour being shown (0-23) in the Hour view, or -1 for the whole day. */
function dialSet(hh){var hr=hh>=0;
  return moments.filter(function(m){return !hr||Math.floor(minOf(m)/60)===hh;})
    .map(function(m){var v=minOf(m);return {m:m,min:hr?v%60:v};})
    .sort(function(a,b){return a.min-b.min||a.m.t-b.m.t;});}
function rangeStr(h){return pad(h)+":00–"+pad((h+1)%24)+":00";}
/* markers too close to tap apart form a group; Previous and Next step through the group */
function clusters(Rpx,hh){var arr=dialSet(hh),n=arr.length,per=hh>=0?60:1440;if(!n||!(Rpx>0))return [];
  var best=0,bg=-1,i;
  for(i=0;i<n;i++){var nx=i===n-1?arr[0].min+per:arr[i+1].min,gp=nx-arr[i].min;if(gp>bg){bg=gp;best=(i+1)%n;}}
  var win=28/(2*Math.PI*Rpx)*per,out=[],c=null;
  for(i=0;i<n;i++){var e=arr[(best+i)%n],u=e.min+(best+i>=n?per:0);
    if(!c||u-c.lo>win){c={lo:u,hi:u,sum:0,list:[]};out.push(c);}
    c.hi=u;c.sum+=u;c.list.push(e.m);}
  out.forEach(function(k){k.mid=(k.sum/k.list.length)%per;k.span=k.hi-k.lo;});
  return out;}
/* slow = hollow circle, normal = solid circle, fast = diamond; the selected one turns gold */
function glyph(g,m,x,y,u,on,dim){var k=on?1.35:1,c=on?GOLD:CREAM,e;
  if(m.feel==="Fast"){var d=5.6*u*k;
    e=el("path",{d:"M"+x+" "+(y-d)+"L"+(x+d)+" "+y+"L"+x+" "+(y+d)+"L"+(x-d)+" "+y+"Z",fill:c,stroke:INK,"stroke-width":.8*u,"stroke-linejoin":"round","pointer-events":"none"},g);}
  else{var hollow=m.feel==="Slow";
    e=el("circle",{cx:x,cy:y,r:4.2*u*k,fill:hollow?INK:c,stroke:hollow?c:INK,"stroke-width":(hollow?1.6:.8)*u,"pointer-events":"none"},g);}
  e.setAttribute("data-t",m.t);e.setAttribute("data-f",m.feel);if(dim)e.setAttribute("opacity",".3");return e;}
function renderDial(svg){
  if(!svg||svg.id!=="s1"||!svg._G||!svg._lt)return;
  var fig=svg.parentNode,W=fig.clientWidth,H=fig.clientHeight;if(!W||!H)return;
  /* the lit marker is the opened record, or the moment the replay is stopped at; during the replay other days' markers dim */
  var S=Math.min(W,H)/600,u=1/S,G=svg._G,n=svg._n,R=G.rad[n-1],on=rec?rec.list[rec.i]:(rpOn&&rpLit?rpLit:null),
      play=rpOn,today=play?keyOf(new Date()):"",
      hour=dialMode==="hour"&&!play,hh=hour?new Date().getHours():-1,per=hour?60:1440,
      uk=u*Math.max(1,Math.min(1.4,R*S/150)),Rpx=R*S,mg=Math.min(W,H)/2-Rpx,
      /* the four marks are large (15px or more on a phone) and sit just inside the ring; on a very small ring they go outside instead */
      fs=Rpx<18?0:Math.max(15,Math.min(26,Rpx*.14)),
      where=!fs?"":Rpx>=fs*4.6?"in":mg>=fs*1.5+14?"out":"",
      sig=[W,H,n,moments.length,on?on.t:0,play?1:0,hh,h24?1:0,Math.round((G.lim?G.lim[n-1]:0)*100)].join("|");
  if(svg._dsig===sig)return;svg._dsig=sig;
  if(svg._dg&&svg._dg.parentNode)svg._dg.parentNode.removeChild(svg._dg);
  if(svg._dg2&&svg._dg2.parentNode)svg._dg2.parentNode.removeChild(svg._dg2);svg._dg2=null;
  var g=el("g",{"class":"dial",role:"group","aria-label":hour?"Hour dial for "+rangeStr(hh).replace("–"," to ")+". The top is minute 00. Ticks mark 00, 15, 30 and 45.":"24-hour dial. Midnight is at the top. Ticks mark 00, 06, 12 and 18."},svg);
  svg._dg=g;svg.insertBefore(g,svg._lt);
  /* the middle label of the Hour view: it must fit between the left and right marks */
  var hf=0;
  if(hour&&where==="in"){var half=Rpx-(fs/2+10)-fs*.5-6;hf=Math.min(28,2*half/6.3,Rpx*.2);if(hf<13)hf=0;}
  svg._dh=hh;svg._hf=hf;
  function ang(min){return min/per*2*Math.PI-Math.PI/2;}
  function at(min){var a=ang(min),r=R+wob(G,n-1,a);return {x:Math.cos(a)*r,y:Math.sin(a)*r};}
  var QL=hour?["00","15","30","45"]:["00","06","12","18"];
  [0,1,2,3].forEach(function(i){var a=ang(i*per/4),wb=wob(G,n-1,a),r0=R+wb+3*uk,r1=r0+7*uk;
    el("line",{x1:Math.cos(a)*r0,y1:Math.sin(a)*r0,x2:Math.cos(a)*r1,y2:Math.sin(a)*r1,stroke:CREAM,"stroke-opacity":.5,"stroke-width":1.3*uk,"stroke-linecap":"round","pointer-events":"none"},g);
    if(where){
      var rc=where==="in"?R+wb-(fs/2+10)*u:r1+(4+(Math.abs(Math.cos(a))>.5?.62:.4)*fs)*u,
          tx=el("text",{x:Math.cos(a)*rc,y:Math.sin(a)*rc,dy:".35em","text-anchor":"middle",fill:CREAM,"font-size":fs*u,"stroke-width":fs*u*.26,"pointer-events":"none","aria-hidden":"true","class":"hr"},g);
      tx.textContent=QL[i];}});
  dialSet(hh).forEach(function(e){if(e.m!==on){var p=at(e.min);glyph(g,e.m,p.x,p.y,uk,false,play&&e.m.day!==today);}});
  /* the lit marker is drawn above the light itself, so its shape stays readable when the light is on it */
  if(on&&(!hour||Math.floor(minOf(on)/60)===hh)){var q=at(hour?minOf(on)%60:minOf(on)),g2=el("g",{"class":"dsel","aria-hidden":"true"},svg);svg._dg2=g2;svg.insertBefore(g2,svg._lh);
    el("circle",{cx:q.x,cy:q.y,r:13*uk,fill:"url(#gl"+svg.id+")","pointer-events":"none"},g2);glyph(g2,on,q.x,q.y,uk,true);}
  var out=[];
  clusters(R*S,hh).forEach(function(c){var p=at(c.mid),px=(W-600*S)/2+(p.x+300)*S,py=(H-600*S)/2+(p.y+300)*S,
      span=c.span/per*2*Math.PI*R*S,rp=Math.max(15,Math.min(30,span/2+10)),k=c.list.length,
      lab=k>1?k+" moments around "+hmMin(hour?hh*60+c.mid:c.mid):hm(c.list[0].time)+", time felt "+c.list[0].feel.toLowerCase();
    var hc=el("circle",{cx:p.x,cy:p.y,r:rp*u,fill:"transparent","class":"lhit",tabindex:0,role:"button","aria-label":lab},g);
    hc.addEventListener("click",function(){recOpenCluster(c);});
    hc.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();recOpenCluster(c);}});
    out.push({px:px,py:py,rpx:rp,c:c});});
  svg._cl=out;}
/* the Hour view's middle label ("21:00–22:00"); it gives way to a record, a card, or a ring too small to hold it */
function hourUI(){var h=$("hrng"),s=$("s1"),show=s._dh>=0&&s._hf>0&&$("plate").hidden&&momView==="none";
  h.hidden=!show;if(!show)return;
  h.textContent=rangeStr(s._dh);h.style.fontSize=s._hf+"px";}
/* a tap on the light also lands on any marker beside it; the nearer centre wins, and a tie goes to the light */
function hitCluster(svg,cx,cy){
  var fig=svg.parentNode,r=fig.getBoundingClientRect(),W=fig.clientWidth,H=fig.clientHeight,p=svg._p;
  if(!svg._cl||!p||!W||!H)return null;
  var S=Math.min(W,H)/600,x=cx-r.left,y=cy-r.top,lx=(W-600*S)/2+(p.x+300)*S,ly=(H-600*S)/2+(p.y+300)*S,
      dl=Math.hypot(x-lx,y-ly),best=null,bd=1e9;
  /* a marker right under the light (saved a moment ago) is part of the light: the light keeps the tap */
  svg._cl.forEach(function(k){var d=Math.hypot(x-k.px,y-k.py);if(d<=k.rpx&&d<dl&&d<bd&&Math.hypot(k.px-lx,k.py-ly)>=12){bd=d;best=k.c;}});
  return best;}

/* ---------- a record in the middle of the ring ---------- */
function recOpenCluster(c){var li=0;c.list.forEach(function(m,k){if(m.t>c.list[li].t)li=k;});recOpen(c.list,li,false);}
function recOpen(list,i,all){
  if(rpOn)endReplay();
  if(tour>=0){tour=-1;style();}
  if(momView!=="none")momClose();
  rec={list:list.slice(),i:i,all:!!all};
  recRender();
  if(cvw.n!=="Rec")setView("n","Rec");}
function recRender(){var m=rec.list[rec.i],n=rec.list.length;
  $("rT").textContent=hm(m.time);$("rF").textContent="Time felt "+m.feel.toLowerCase();$("rD").textContent=dayLabel(m.day);
  $("plate").hidden=false;
  $("rPrev").hidden=$("rNext").hidden=n<2;
  $("rPrev").disabled=rec.i<=0;$("rNext").disabled=rec.i>=n-1;
  $("rN").textContent=n<2?(rec.all?"This is your only moment so far.":"Tap another marker to see it."):(rec.i+1)+" of "+n+(rec.all?" moments":" moments around this time");
  labels();}
/* one line, "4:57 PM · Time felt slow", when it fits; otherwise the time and the feeling stack */
function recFit(){var rl=$("rl");rl.classList.remove("two");
  if($("rF").offsetTop>=$("rT").offsetTop+$("rT").offsetHeight-2)rl.classList.add("two");}
function recReset(){rec=null;$("plate").hidden=true;renderDial($("s1"));hourUI();placeLabel($("s1"));}
$("rPrev").onclick=function(){if(rec&&rec.i>0){rec.i--;recRender();}};
$("rNext").onclick=function(){if(rec&&rec.i<rec.list.length-1){rec.i++;recRender();}};
$("rDone").onclick=function(){closeView("n");};
$("momB").onclick=function(){
  if(!moments.length){if(rpOn)endReplay();if(tour>=0){tour=-1;style();}if(cvw.n!=="Main")closeView("n");momShow("empty");return;}
  /* every moment is browsed, so the whole-day dial is shown for them */
  setDial("day");
  recOpen(moments,moments.length-1,true);};

/* ---------- watch a day in 12 seconds ----------
   The light runs from midnight round the outer ring. It stops at each moment saved today: that marker turns gold and the
   ring shows its time and feeling. Stops share the 12 seconds (about 1.2 s each, shorter when there are many), so the
   whole day still takes about 12 seconds. A day with no moments is just the time passing. At the end it returns to now. */
function frame(){["s1","s2"].forEach(function(s){$(s)._mv(rt);});$("pf").style.width=(rt*100)+"%";
  var m=Math.min(1439,Math.floor(rt*1440+1e-6));setClk(timeStr(new Date(2000,0,1,Math.floor(m/60),m%60)));}
function rpUI(){$("fast").classList.toggle("run",rpOn);$("rpBack").hidden=!rpOn;$("feel").hidden=rpOn;$("fast").textContent=rpOn?(rp?"Pause":"Resume"):LBL;}
function rpShow(){var m=rpLit,pl=$("plate");
  if(m){$("rT").textContent=hm(m.time);$("rF").textContent="Time felt "+m.feel.toLowerCase();$("rD").textContent=dayLabel(m.day);pl.hidden=false;}
  else if(!rec)pl.hidden=true;
  labels();}
function rpTick(){var now=performance.now(),dt=Math.min(now-rpLast,120);rpLast=now;
  if(rpHold>0){rpHold-=dt;if(rpHold>0)return;dt=-rpHold;rpHold=0;rpLit=null;rpShow();}
  var nx=rpI<rpStops.length?rpStops[rpI].f:2,step=dt/1000/rpT;
  if(rt+step>=nx){rt=nx;rpLit=rpStops[rpI].m;rpI++;rpHold=rpD;frame();rpShow();return;}
  rt+=step;if(rt>=1){endReplay();return;}frame();}
function playReplay(){clearInterval(rp);rpLast=performance.now();rp=setInterval(rpTick,33);rpUI();}
function pauseReplay(){if(!rpOn||!rp)return;clearInterval(rp);rp=null;rpUI();}
function endReplay(){clearInterval(rp);rp=null;rpOn=false;rt=0;rpLit=null;rpStops=[];rpI=0;rpHold=0;rpUI();
  $("rprow").style.minHeight="";
  if(!rec)$("plate").hidden=true;clock();labels();}
$("fast").onclick=function(){
  if(rpOn){if(rp)pauseReplay();else playReplay();return;}
  /* the replay runs round the whole day, so it always starts from the Day view */
  setDial("day");
  var key=keyOf(new Date()),st=moments.filter(function(m){return m.day===key;})
        .map(function(m){return {f:minOf(m)/1440,m:m};}).sort(function(a,b){return a.f-b.f||a.m.t-b.m.t;}),
      n=st.length,d=n?Math.max(.6,Math.min(1.2,6.5/n)):0;
  rpStops=st;rpI=0;rpHold=0;rpLit=null;rpD=d*1000;rpT=Math.max(5,12-n*d);
  /* the button row keeps its height while it plays (Feel 10 Seconds steps aside, and the label gets shorter), so the rings never change size */
  var row=$("rprow");row.style.minHeight=row.getBoundingClientRect().height+"px";
  rpOn=true;rt=0;labels();frame();playReplay();};
$("rpBack").onclick=function(){endReplay();$("fast").focus({preventScroll:true});};
function clock(){var d=new Date(),f=(d-t0())/DAY,left=24*3600-(d-t0())/1000;
  if(real()!==lastReal){lastReal=real();build();if(page===2&&cvw.t==="List")tlRender();}
  $("today").textContent=d.toLocaleDateString(EN,{weekday:"long",month:"long",day:"numeric"});
  $("st1").textContent=real();$("st2").textContent=Math.round(f*100)+"%";
  $("st3").textContent=Math.floor(left/3600)+"h "+Math.floor(left%3600/60)+"m";
  if(momView==="ask")$("mTime").textContent=timeStr(d);
  if(rpOn)return;
  setClk(timeStr());$("pf").style.width=(f*100)+"%";$("bar").setAttribute("aria-valuenow",Math.round(f*100));
  ["s1","s2"].forEach(function(i){var s=$(i);if(s._mv)s._mv();});
  /* when the hour turns over, the Hour view moves on to the next hour (a record left open from the last one is put away) */
  var s1=$("s1");if(dialMode==="hour"&&s1._dh>=0&&s1._dh!==d.getHours()){if(rec&&cvw.n==="Rec")closeView("n");labels();}}

/* ---------- Days page ---------- */
function renderSub(){var c=cur(),age=c-sel;
  $("d2s").textContent="Ring "+(sel+1)+" of "+count()+" · "+(sel>c?"a day still to come":sel===c?"today, the newest ring":age===1?"yesterday":age+" days ago");}
function anyNote(){return Object.keys(local).some(function(k){return local[k];})||Object.keys(dbNotes).length>0;}
/* the day shown on the panel: its date, how long ago, its note, how it felt, and the buttons. With no notes at all it says how to add the first one. */
function renderDay(){if(sel<0)return;var t=noteFor(dk(sel)),n=count(),first=!t&&!anyNote();
  $("d2").textContent=fmt(sel);$("dmk").hidden=!t;
  $("dnote").textContent=t||(first?"No notes yet. Tap “Add a note” to save your first one.":"No note for this day yet.");$("dnote").classList.toggle("empty",!t);
  $("dnb").textContent=t?"Open entry":"Add a note";$("dnb").classList.toggle("pri",first);
  $("prev").disabled=sel<=0;$("next").disabled=sel>=n-1&&extra>=xcap;
  renderFeel();renderSub();fitText($("d2"),18);}
/* a short message over the foot of the ring */
var flashT=null;
function flash(t){var e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(flashT);flashT=setTimeout(function(){e.hidden=true;},2600);}
/* a date always stays on one line: it steps down in size only as far as it must */
function rowW(w){var a=null,b=null;for(var k=0;k<w.children.length;k++){var c=w.children[k];if(c.hidden||!c.offsetWidth)continue;if(!a)a=c;b=c;}
  return a?b.getBoundingClientRect().right-a.getBoundingClientRect().left:0;}
function fitText(e,min){var w=e.parentNode,box=w&&w.parentNode;e.style.fontSize="";if(!box||!box.clientWidth)return;
  /* the row shrinks to its own content, so the room it has is the width of the panel around it */
  var cs=getComputedStyle(box),room=box.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0)-2,
      fs=parseFloat(getComputedStyle(e).fontSize)||30;
  while(rowW(w)>room&&fs>min){fs-=1;e.style.fontSize=fs+"px";}}
function fitDates(){fitText($("d2"),18);fitText($("enD"),18);if(editMode==="note")fitText($("eD"),18);}
function popDate(){var e=$("d2");e.classList.remove("pop");void e.offsetWidth;e.classList.add("pop");}
function pick(i){var n=count();if(i<0||i>=n)return;var ch=i!==sel;sel=i;if(cvw.d!=="Main")setView("d","Main",false);renderDay();style();if(ch)popDate();}
/* xcap is how many days past today can be previewed: 30, or more for a moment when "View this day" reaches a later date */
function build(){if(!extra)xcap=30;extra=Math.min(extra,xcap);if(sel<0||sel>=count())sel=cur();$("st1").textContent=real();redrawRings();renderDay();if(tour>=0)tourUpdate();labels();}
function notesChanged(){redrawRings();
  /* the day behind an open entry is kept up to date too, so it is right when the entry is closed */
  if(sel>=0){renderDay();if(cvw.d==="Entry"){if(noteFor(dk(sel))){renderEntry();fitEntry();}else closeView("d");}}
  if(page===2&&cvw.t==="List")card();labels();}
$("prev").onclick=function(){pick(sel-1);};
$("next").onclick=function(){if(sel<count()-1)pick(sel+1);else if(extra<xcap){extra++;build();pick(count()-1);}};
$("tod").onclick=function(){if(extra){extra=0;build();}pick(cur());};
$("seetl").onclick=function(){toTl(dayD(sel));};
var rmArm=false,rmT=null;
function disarm(){rmArm=false;clearTimeout(rmT);$("nDel").textContent="Delete";$("cRm").textContent="Remove";$("cRm").removeAttribute("aria-label");}
function arm(btn,txt){rmArm=true;btn.textContent=txt;clearTimeout(rmT);rmT=setTimeout(disarm,3000);}
/* The one editor is used for two things: the note of a day, and a reflection added to an older day later. A reflection never touches the note. */
var editMode="note",editBack="Main",NMAX=90,RMAX=120;
function openEdit(mode,back){mode=mode==="refl"?"refl":"note";editMode=mode;editBack=back||"Main";disarm();
  var t=noteFor(dk(sel)),isR=mode==="refl",dtl=$("eD").parentNode,ta=$("nTxt"),cx=$("eCtx");
  dtl.classList.toggle("q",isR);
  $("eD").textContent=isR?"What has changed since this day?":fmt(sel);
  /* a reflection editor shows the note it is about; a note editor says so when deleting the note would also delete reflections */
  var nr=!isR&&t?reflFor(dk(sel)).length:0;
  cx.hidden=!(isR||nr);if(isR)cx.textContent="Your note from "+shortDate(sel)+": "+t;else if(nr)cx.textContent="Deleting this note also deletes its reflections.";
  ta.maxLength=isR?RMAX:NMAX;ta.value=isR?"":t;
  ta.placeholder=isR?"Write one or two sentences":"One sentence to remember this day";
  ta.setAttribute("aria-label",isR?"What has changed since this day?":"Note for this day");
  $("nCnt").textContent=ta.value.length+" / "+ta.maxLength;$("nSave").disabled=!ta.value.trim();$("nDel").hidden=isR||!t;setView("d","Edit");}
$("dnb").onclick=function(){if(noteFor(dk(sel)))openEntry();else openEdit("note","Main");};
$("nTxt").addEventListener("input",function(){var v=this.value;$("nCnt").textContent=v.length+" / "+this.maxLength;$("nSave").disabled=!v.trim();});
/* back from the editor: to the entry it was opened from, or to the day */
function leaveEdit(){if(editBack==="Entry"&&noteFor(dk(sel))){setView("d","Entry",false);renderEntry();fitEntry();}else closeView("d");}
$("nCancel").onclick=function(){disarm();leaveEdit();};
async function saveNote(k,t){
  if(t)local[k]=t;else delete local[k];
  lsSet("trNotes2",JSON.stringify(local));
  if(!dbCol)return "device";
  try{var r=dbCol.doc("n-"+k);if(t)await r.set({day:k,text:t});else await r.delete();
    if(t)dbNotes[k]=t;else delete dbNotes[k];dbOK=true;return "db";}
  catch(e){return "device";}}
$("nSave").onclick=async function(){var b=this,k=dk(sel);
  if(editMode==="refl"){var r=$("nTxt").value.trim().slice(0,RMAX);if(!r)return;b.disabled=true;
    var w2=await addRefl(k,r);rIdx=-1;setView("d","Entry",false);renderEntry();fitEntry();
    flash(w2==="db"?"Saved. Your original note is unchanged.":"Saved on this device. Your original note is unchanged.");b.disabled=false;return;}
  var t=$("nTxt").value.trim().slice(0,NMAX);if(!t)return;b.disabled=true;
  var w=await saveNote(k,t);leaveEdit();notesChanged();flash(w==="db"?"Saved.":"Saved on this device.");b.disabled=false;};
/* a reflection belongs to its note: when the note is deleted its reflections go with it, so nothing is kept that can no longer be seen */
async function delRefl(k){delete localRefl[k];lsSet("trRefl",JSON.stringify(localRefl));
  if(dbOK)delete dbRefl[k];
  if(!dbCol)return;
  try{await dbCol.doc("r-"+k).delete();}catch(e){}}
$("nDel").onclick=async function(){if(!rmArm){arm(this,"Tap again to delete");return;}
  var k=dk(sel),had=reflFor(k).length>0;
  disarm();var w=await saveNote(k,"");if(had)await delRefl(k);closeView("d");notesChanged();
  flash((had?"Note and reflections deleted":"Note deleted")+(w==="db"?".":" on this device."));};
$("hD").onclick=function(){info("d","The Days page",["Each ring represents one day. Click a ring to see its date. A bright dot marks a pinned day with a note.","Tell how a day felt. Fast days put the rings closer together, and slow days put them farther apart.","Later day after today previews a new ring."],[]);};

/* ---------- how a day felt: Fast, Normal or Slow ---------- */
function renderFeel(){var c=cur(),f=feelFor(dk(sel)),fut=sel>c;
  $("dq").textContent=fut?"This day has not happened yet.":sel===c?"Did today feel fast or slow?":sel===c-1?"Did yesterday feel fast or slow?":"Did this day feel fast or slow?";
  Array.prototype.forEach.call($("fo").children,function(b){b.setAttribute("aria-pressed",b.dataset.df===f?"true":"false");b.disabled=fut;});}
var FMSG={Fast:"Saved. The rings are closer.",Normal:"Saved. The rings are evenly spaced.",Slow:"Saved. The rings are wider.","":"Answer removed."};
async function saveFeel(k,f){
  if(f)localFeel[k]=f;else delete localFeel[k];
  lsSet("trFeel",JSON.stringify(localFeel));
  if(dbOK){if(f)dbFeel[k]=f;else delete dbFeel[k];}
  if(!dbCol)return "device";
  try{var r=dbCol.doc("f-"+k);if(f)await r.set({day:k,feel:f});else await r.delete();dbOK=true;return "db";}
  catch(e){return "device";}}
/* a second tap on the chosen answer takes it back */
function answerFeel(f){if(sel<0||sel>cur()||FKEYS.indexOf(f)<0)return;var k=dk(sel),nw=feelFor(k)===f?"":f;
  saveFeel(k,nw);morph();renderFeel();flash(FMSG[nw]);}
Array.prototype.forEach.call($("fo").children,function(b){b.onclick=function(){answerFeel(b.dataset.df);};});

/* ---------- the full entry of a pinned day, and reflections ---------- */
var rIdx=-1;
/* "Nov 16 · 7 days later": when the reflection was written, and how long after the day */
function reflWhen(r,k){var d=new Date(r.t),n=dd(d,parseKey(k)),o={month:"short",day:"numeric"};if(d.getFullYear()!==t0().getFullYear())o.year="numeric";
  return d.toLocaleDateString(EN,o)+" · "+(n<=0?"Same day":n===1?"1 day later":n+" days later");}
function renderEntry(){var k=dk(sel),t=noteFor(k),L=reflFor(k),c=cur(),old=sel<c,fe=feelFor(k);
  $("enD").textContent=fmt(sel);
  $("enS").textContent=rel(sel-c)+(fe?" · Time felt "+fe.toLowerCase():"");
  $("enN").textContent=t;
  $("enQ").textContent=old?"What has changed since this day?":sel===c?"Come back on another day to see what has changed.":"This day has not happened yet.";
  $("enR").hidden=!old;$("enAdd").hidden=!old;
  if(rIdx<0||rIdx>=L.length)rIdx=L.length-1;
  if(old){var r=L[rIdx];$("enT").textContent=r?r.text:"No reflection yet.";$("enT").classList.toggle("none",!r);$("enM").textContent=r?reflWhen(r,k):"";
    $("enPg").hidden=L.length<2;$("enCt").textContent=(rIdx+1)+" of "+L.length;$("enPv").disabled=rIdx<=0;$("enNx").disabled=rIdx>=L.length-1;
    $("enAdd").textContent=L.length?"Add another":"Add a reflection";}}
/* The entry always fits the panel. It starts with room for the whole note and the whole reflection and gives up a little at a time:
   lines of the reflection, then the line about how long ago, then spacing, then lines of the note.
   A text that is cut short can be tapped to read all of it: the other text then folds to one line. */
var enExp="";
function fitEntry(){var v=$("dEntry");if(cvw.d!=="Entry")return;
  var seq=enExp==="note"?[[6,1,2],[5,1,2],[4,1,2],[3,1,2],[2,1,2],[1,1,2]]
         :enExp==="refl"?[[1,6,2],[1,5,2],[1,4,2],[1,3,2],[1,2,2],[1,1,2]]
         :[[4,5,0],[4,4,0],[3,4,0],[3,3,0],[3,2,0],[3,2,1],[2,2,1],[2,1,1],[2,1,2],[1,1,2]],i;
  function over(){var f=v.firstElementChild,l=v.lastElementChild;return l.getBoundingClientRect().bottom-f.getBoundingClientRect().top>v.clientHeight+1;}
  /* while one text is open in full, the other keeps only its heading, so the open one has all the room */
  v.classList.toggle("xn",enExp==="note");v.classList.toggle("xr",enExp==="refl");
  for(i=0;i<seq.length;i++){v.style.setProperty("--nn",seq[i][0]);v.style.setProperty("--nr",seq[i][1]);v.classList.toggle("c1",seq[i][2]>=1);v.classList.toggle("c2",seq[i][2]>=2);if(!over())break;}
  [["enN","note",$("enN").parentNode],["enT","refl",$("enR")]].forEach(function(a){var e=$(a[0]),open=enExp===a[1],other=enExp!==""&&!open;
    a[2].classList.toggle("cl",open||other||e.scrollHeight>e.clientHeight+1);a[2].classList.toggle("ex",open);e.setAttribute("aria-expanded",open?"true":"false");});}
function toggleExp(w){var card=w==="note"?$("enN").parentNode:$("enR");if(!card.classList.contains("cl"))return;enExp=enExp===w?"":w;fitEntry();}
/* the whole card is the tap target (its own buttons keep their own job) */
$("enN").parentNode.onclick=function(e){if(!e.target.closest("button"))toggleExp("note");};
$("enR").onclick=function(e){if(!e.target.closest("button"))toggleExp("refl");};
["enN","enT"].forEach(function(id){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();$(id).click();}});});
function openEntry(){if(sel<0||!noteFor(dk(sel)))return;hideTip();rIdx=-1;enExp="";renderEntry();setView("d","Entry");fitEntry();}
async function addRefl(k,text){var L=reflFor(k).slice();L.push({t:Date.now(),text:text});L=L.slice(-30);
  localRefl[k]=L;lsSet("trRefl",JSON.stringify(localRefl));
  if(dbOK)dbRefl[k]=L;
  if(!dbCol)return "device";
  try{await dbCol.doc("r-"+k).set({day:k,list:L});dbRefl[k]=L;dbOK=true;return "db";}
  catch(e){return "device";}}
$("enBack").onclick=function(){closeView("d");};
$("enEd").onclick=function(){openEdit("note","Entry");};
$("enAdd").onclick=function(){if(sel<cur())openEdit("refl","Entry");};
$("enPv").onclick=function(){if(rIdx>0){rIdx--;renderEntry();fitEntry();}};
$("enNx").onclick=function(){if(rIdx<reflFor(dk(sel)).length-1){rIdx++;renderEntry();fitEntry();}};

/* ---------- Timeline page ---------- */
function off(n){var t=t0();return new Date(t.getFullYear(),t.getMonth(),t.getDate()+n).getTime();}
function evSamples(){return [{t:"Trip to the lake",time:off(-60)},{t:"Started this project",time:off(-21)},{t:"Dinner with family",time:off(-3)},{t:"Share the first draft",time:off(5)},{t:"Plan the next version",time:off(30)}];}
/* the events are kept in this browser, so they are still here after a refresh; the five samples are written only the first time */
function loadEv(){var raw=lsGet("trEv"),a=null;if(raw!==null){try{a=JSON.parse(raw);}catch(e){a=null;}}
  if(Array.isArray(a))return a.filter(function(e){return e&&typeof e.t==="string"&&e.t&&typeof e.time==="number"&&isFinite(e.time);})
    .map(function(e){return {t:e.t.slice(0,60),time:e.time,img:typeof e.img==="string"&&e.img.indexOf("data:image/")===0?e.img:""};});
  return evSamples();}
function saveEv(){return lsSet("trEv",JSON.stringify(ev.map(function(e){return {t:e.t,time:e.time,img:e.img||""};})));}
var ev=loadEv();if(lsGet("trEv")===null)saveEv();
var warnEv=null,warnTxt="";
var filt="All",tlFirst=0,tlInit=false,selEv=null,photo="",farT=null;
var MON=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"],ROW=3.3,RG=.3,MAXD=366;
var LQ=window.matchMedia?window.matchMedia("(min-aspect-ratio:1/1) and (min-width:35.5em) and (max-height:35em)"):null;
function rem(){return parseFloat(getComputedStyle(document.documentElement).fontSize)||18;}
/* the Now marker is in every list, so the line from an event to Now can always be lit: a memory comes before it, a plan after it */
function items(){var nowT=+t0(),base=ev.filter(function(e){return filt==="All"||(filt==="Memories")===(e.time<nowT);}).sort(function(a,b){return a.time-b.time;}),out=[],placed=false;
  base.forEach(function(e){if(!placed&&e.time>=nowT){out.push({now:1});placed=true;}out.push({e:e});});
  if(!placed)out.push({now:1});
  return out;}
/* rows per page: what is left of the box once the pager and the open space kept for the card are taken out (a short landscape screen puts the card beside the list, so it keeps none) */
function perPage(){var r=rem(),land=!!(LQ&&LQ.matches),gap=.4*r,res=land?0:(parseFloat(getComputedStyle($("tSlot")).minHeight)||10.9*r),
  area=$("tList").clientHeight-$("tPg").offsetHeight-gap-(land?0:gap+res)-4;   /* 4px of margin, so a rounding difference never changes the count */
  return Math.max(1,Math.floor((area+RG*r)/((ROW+RG)*r)));}
function tlCenter(){var its=items(),K=perPage(),ni=0;its.forEach(function(x,i){if(x.now)ni=i;});
  tlFirst=Math.max(0,Math.min(ni-Math.floor(K/2),its.length-K));}
function sh(ms,y){return new Date(ms).toLocaleDateString(EN,y?{month:"short",day:"numeric",year:"numeric"}:{month:"short",day:"numeric"});}
/* the years are written only when the dates are not all in this year */
function rangeLab(a,b,short){var ya=new Date(a).getFullYear(),yb=new Date(b).getFullYear(),y=!short&&(ya!==yb||ya!==t0().getFullYear());return a===b?sh(a,y):sh(a,y)+" – "+sh(b,y);}
/* how far a date is from today, worked out from the dates themselves */
function dn(ms){return dd(new Date(ms),t0());}
function rel(n){return n===0?"Today":n===-1?"Yesterday":n===1?"Tomorrow":n<0?(-n)+" days ago":"In "+n+" days";}
function longDate(ms){return new Date(ms).toLocaleDateString(EN,{weekday:"long",year:"numeric",month:"long",day:"numeric"});}
/* the date tile: a small month over a large day, like NOV over 06 */
function mkTile(ms){var d=new Date(ms),s=document.createElement("span"),m=document.createElement("i"),n=document.createElement("b");
  s.className="dtl";s.setAttribute("aria-hidden","true");m.textContent=MON[d.getMonth()];n.textContent=pad(d.getDate());s.appendChild(m);s.appendChild(n);return s;}
function nowRow(){var b=document.createElement("button"),et=document.createElement("span"),c=document.createElement("span");
  b.type="button";b.className="nowrow";b.appendChild(mkTile(+t0()));
  et.className="et";et.innerHTML="<b>Now</b><small>Today</small>";b.appendChild(et);
  c.className="chev";c.setAttribute("aria-hidden","true");c.textContent="›";b.appendChild(c);
  b.setAttribute("aria-label","Now, "+longDate(Date.now())+". Open the Now page");b.onclick=function(){go(0);};return b;}
function evRow(e){var b=document.createElement("button"),et=document.createElement("span"),t=document.createElement("b"),s=document.createElement("small"),
    n=dn(e.time),past=e.time<+t0(),on=e===selEv;
  b.type="button";b.className="evr"+(on?" sel":"");b.style.setProperty("--c",past?"#a07a4e":"#7d9a4f");b.setAttribute("aria-pressed",on?"true":"false");
  b.setAttribute("aria-label",e.t+", "+longDate(e.time)+", "+rel(n).toLowerCase()+(past?", a memory":", a plan"));
  b.appendChild(mkTile(e.time));et.className="et";t.textContent=e.t;s.textContent=rel(n);et.appendChild(t);et.appendChild(s);b.appendChild(et);
  b.onclick=function(){setSel(on?null:e);};return b;}
function tlRender(){var its=items(),K=perPage(),box=$("tl");box.innerHTML="";
  tlFirst=Math.max(0,Math.min(tlFirst,its.length-K));
  var vis=its.slice(tlFirst,tlFirst+K);
  vis.forEach(function(x){box.appendChild(x.now?nowRow():evRow(x.e));});
  var hi=document.createElement("div"),gp=document.createElement("div");hi.id="tlHi";hi.hidden=true;gp.id="tlGap";gp.hidden=true;gp.innerHTML="<b></b><span></span>";box.appendChild(hi);box.appendChild(gp);
  span(its,vis);
  var ds=vis.map(function(x){return x.now?+t0():x.e.time;});
  var wl=$("wl"),dl=ds[ds.length-1];wl.textContent=rangeLab(ds[0],dl);
  if(wl.scrollHeight>wl.clientHeight+1||wl.scrollWidth>wl.clientWidth+1)wl.textContent=rangeLab(ds[0],dl,true);   /* too long for a narrow pager: the years are left off */
  $("wp").disabled=tlFirst<=0;$("wn").disabled=tlFirst+K>=its.length;
  card();}
/* light the stretch of line between the chosen event and Now, with the gap written beside it; when the other end is on another page the light runs on to the edge of this one */
function span(its,vis){var hi=$("tlHi"),gp=$("tlGap");if(!selEv)return;
  var ei=-1,ni=-1;its.forEach(function(x,i){if(x.e===selEv)ei=i;if(x.now)ni=i;});if(ei<0||ni<0)return;
  var a=Math.min(ei,ni),b=Math.max(ei,ni),lo=tlFirst,up=tlFirst+vis.length-1;if(b<lo||a>up)return;
  var box=$("tl"),rows=box.children;function cy(i){var r=rows[i-lo];return r.offsetTop+r.offsetHeight/2;}
  var H=box.clientHeight,t=a>=lo?cy(a):0,bt=b<=up?cy(b):H,g=Math.abs(dn(selEv.time));
  hi.style.top=t+"px";hi.style.height=Math.max(3,bt-t)+"px";hi.className=(a<lo?"up ":"")+(b>up?"dn":"");hi.hidden=false;
  gp.firstChild.textContent=String(g);gp.lastChild.textContent=g===1?"day":"days";gp.hidden=false;
  var lh=gp.offsetHeight;gp.style.top=Math.max(lh/2,Math.min(H-lh/2,(t+bt)/2))+"px";}
/* the card under the list: the chosen event's title, its full date and, if that day has one, its saved note */
function card(){var e=selEv,c=$("tCard"),b=$("cView");clearTimeout(farT);b.textContent="View this day";
  $("cEmpty").hidden=!!e;$("cBody").hidden=!e;
  if(!e){var none=!items().some(function(x){return x.e;});
    $("cMsg").textContent=none?(filt==="Plans"?"No plans yet.":filt==="Memories"?"No memories yet.":"Nothing here yet.")+" Tap + Add to make one.":"Tap an event to see how far it is from today.";
    c.style.removeProperty("--c");return;}
  var past=e.time<+t0(),note=noteFor(keyOf(new Date(e.time))),th=$("cThumb"),N=$("cN");
  c.style.setProperty("--c",past?"#a07a4e":"#7d9a4f");
  $("cT").textContent=e.t;$("cD").textContent=longDate(e.time);
  N.hidden=!note;N.textContent=note;
  $("cWarn").hidden=!(warnEv===e&&warnTxt);$("cWarn").textContent=warnEv===e?warnTxt:"";
  if(e.img){th.style.backgroundImage='url("'+e.img+'")';th.hidden=false;}else{th.hidden=true;th.style.backgroundImage="";}
  fitCard();}
/* the card is as tall as what it holds, so a long title or note gives up lines until it fits the open space under the list */
function fitCard(){var c=$("tCard"),sl=$("tSlot"),T=$("cT"),N=$("cN"),W=$("cWarn");if(!selEv)return;
  var seq=[[2,4,3,0],[2,3,3,0],[2,2,3,0],[1,3,3,0],[1,2,3,0],[1,1,3,0],[1,1,2,0],[1,1,1,0],[1,1,1,1]];   /* title lines, note lines, lines of the warning, closer spacing */
  for(var i=0;i<seq.length;i++){T.style.setProperty("--tl",seq[i][0]);N.style.setProperty("--nl",seq[i][1]);W.style.setProperty("--wl",seq[i][2]);c.classList.toggle("tight",!!seq[i][3]);
    if(c.getBoundingClientRect().height<=sl.getBoundingClientRect().height+.01)break;}}
function setSel(e){selEv=e;disarm();tlRender();}
function syncFilter(){Array.prototype.forEach.call($("flt").children,function(b){b.className=b.textContent===filt?"on":"";b.style.cssText=b.textContent===filt?"color:var(--bg);background:var(--text);border-color:var(--text)":"";});}
["All","Memories","Plans"].forEach(function(f){$("flt").appendChild(mkBtn(f,function(){filt=f;syncFilter();if(selEv&&!items().some(function(x){return x.e===selEv;}))selEv=null;disarm();tlCenter();tlRender();}));});
$("wp").onclick=function(){tlFirst=Math.max(0,tlFirst-perPage());tlRender();};
$("wn").onclick=function(){tlFirst=tlFirst+perPage();tlRender();};
$("wl").onclick=function(){tlCenter();tlRender();};
/* View this day: open that date in Days. A day before the first ring brings the start of the tree back to it, and a day past the preview adds rings up to it; both reach a year from today */
function openDay(d){var ri=dd(d,start),msg="";
  if(ri<0){if(dd(t0(),d)>MAXD)return false;start=mid(d);lsSet("trStart2",keyOf(start));lastReal=real();build();ri=0;msg="Rings added back to this day.";}
  else if(ri>=count()){var need=ri-real()+1;if(need>MAXD)return false;xcap=Math.max(xcap,need);extra=Math.max(extra,need);build();msg="Rings added up to this day.";}
  go(1);pick(ri);if(msg)flash(msg);return true;}
$("cView").onclick=function(){if(!selEv)return;var b=this;if(openDay(new Date(selEv.time)))return;
  b.textContent="Over a year away";clearTimeout(farT);farT=setTimeout(function(){b.textContent="View this day";},2800);};
$("cRm").onclick=function(){if(!selEv)return;if(!rmArm){arm(this,"Remove?");this.setAttribute("aria-label","Tap again to remove this event");return;}
  disarm();ev.splice(ev.indexOf(selEv),1);selEv=null;saveEv();tlRender();};
function toTl(d){filt="All";syncFilter();go(2);var its=items(),K=perPage(),idx=-1,hit=null,hi=-1,t=+d;
  its.forEach(function(x,i){var xt=x.now?+t0():x.e.time;if(idx<0&&xt>=t)idx=i;if(!x.now&&!hit&&dd(new Date(x.e.time),d)===0){hit=x.e;hi=i;}});
  if(idx<0)idx=its.length-1;
  if(hi>=0)idx=hi;   /* an event on that day is the one to keep in view */
  tlFirst=Math.max(0,Math.min(idx-Math.floor(K/2),its.length-K));tlInit=true;closeView("t");selEv=hit;disarm();tlRender();}
$("tlAddB").onclick=function(){$("aT").value="";$("aD").value=keyOf(t0());photo="";$("aThumb").hidden=true;$("aMsg").textContent="";setView("t","Add");};
$("aP").onclick=function(){$("aF").click();};
/* a photo is made small (it is only shown as a thumbnail), so many events still fit in the browser's storage */
function shrink(f,cb){var rd=new FileReader();
  rd.onload=function(){var im=new Image();
    im.onload=function(){var M=256,s=Math.min(1,M/Math.max(im.width,im.height,1)),c=document.createElement("canvas"),u="";
      c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
      try{c.getContext("2d").drawImage(im,0,0,c.width,c.height);u=c.toDataURL("image/jpeg",.75);}catch(e){u="";}
      cb(u&&u.indexOf("data:image/")===0?u:rd.result);};
    im.onerror=function(){cb(rd.result);};im.src=rd.result;};
  rd.readAsDataURL(f);}
$("aF").onchange=function(){var f=this.files[0];if(!f)return;
  shrink(f,function(u){photo=u;$("aThumb").style.backgroundImage='url("'+photo+'")';$("aThumb").hidden=false;$("aMsg").textContent="Photo ready.";});};
$("aX").onclick=function(){closeView("t");};
$("aGo").onclick=function(){var t=$("aT").value.trim(),d=$("aD").value;
  if(!t||!d){$("aMsg").textContent="Add a title and a date first.";return;}
  var e={t:t,time:parseKey(d).getTime(),img:photo};ev.push(e);
  /* saved with the other events; if the browser is full the photo is left out, and if it still cannot be kept the event stays only until the page is refreshed */
  var ok=saveEv(),w="";
  if(!ok&&e.img){e.img="";ok=saveEv();w=ok?"The photo was too big, so it was left out.":"";}
  if(!ok)w="This event will be gone after a refresh.";
  photo="";$("aF").value="";filt="All";syncFilter();
  closeView("t");var its=items(),K=perPage(),idx=0;its.forEach(function(x,i){if(x.e===e)idx=i;});
  warnEv=w?e:null;warnTxt=w;
  tlFirst=Math.max(0,Math.min(idx-Math.floor(K/2),its.length-K));tlInit=true;setSel(e);};
$("hT").onclick=function(){info("t","The Timeline page",["Each tile is a date. Brown is a memory and green is a plan, with how far away it is under the title.","Tap an event to light the line between it and Now and to open its card. Previous and Next show more."],[]);};

/* ---------- pages ---------- */
var names=["Now","Days","Timeline"],nav=document.querySelector("nav"),btns=[];
names.forEach(function(nm,i){var b=mkBtn(nm,function(){go(i);});nav.appendChild(b);btns.push(b);});
function go(i){page=i;hideTip();momClose();if(cvw.n==="Rec")closeView("n");if(i!==0&&rpOn)endReplay();[0,1,2].forEach(function(k){$("p"+k).classList.toggle("on",k===i);btns[k].className=k===i?"on":"";btns[k].setAttribute("aria-current",k===i?"page":"false");});
  labels();if(i===2){if(!tlInit){tlCenter();tlInit=true;}tlRender();}}
document.addEventListener("keydown",function(e){if(e.key!=="Escape")return;
  hideTip();
  if(momView!=="none"){momClose();return;}
  var p=["n","d","t"][page],home=p==="t"?"List":"Main";
  if(cvw[p]!==home){if(p==="n"&&tour>=0){tour=-1;style();}disarm();closeView(p);}
  else if(p==="t"&&selEv)setSel(null);
  else if(p==="n"&&rpOn)endReplay();});
if(window.ResizeObserver)new ResizeObserver(function(){labels();if(page===2)tlRender();}).observe($("stage"));
else window.addEventListener("resize",function(){labels();if(page===2)tlRender();});
/* the web font can arrive after the first paint: fit the labels and the timeline again when it does */
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener("loadingdone",function(){labels();if(page===2)tlRender();});

syncFilter();syncCaps();build();clock();setInterval(clock,1000);go(0);

/* ---------- saved notes (private to the viewer) ---------- */
(async function(){try{
  var C=window.claude;if(!C||!C.use)return;
  var u=await C.use("user"),d=await C.use("db");if(!u||!d)return;
  var id=await u.id();if(!id)return;
  dbCol=d.collection("data/users/"+id);
  /* notes are the documents "n-<day>", how a day felt "f-<day>", and reflections "r-<day>"; the page is redrawn only when something really differs from what it already shows */
  dbCol.onSnapshot(function(snap){var o={},fo={},ro={};
    snap.docs.forEach(function(x){var v=x.data(),id=x.id;if(!v)return;
      if(id.indexOf("n-")===0){if(typeof v.text==="string"&&v.text)o[id.slice(2)]=v.text;}
      else if(id.indexOf("f-")===0){if(FKEYS.indexOf(v.feel)>=0)fo[id.slice(2)]=v.feel;}
      else if(id.indexOf("r-")===0){var l=okRefl(v.list);if(l.length)ro[id.slice(2)]=l;}});
    var same=dbOK&&JSON.stringify([o,fo,ro])===JSON.stringify([dbNotes,dbFeel,dbRefl]);
    dbNotes=o;dbFeel=fo;dbRefl=ro;dbOK=true;
    if(!same)notesChanged();},function(){dbOK=false;});
}catch(e){}})();
})();
