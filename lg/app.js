(function(){
"use strict";
var D=null,ST=null,CH=null,DT=null,QZ=null,GL=null,GD=null,NS=null,shown=0,PAGE=20,CUR=null,PL=[],CK={},CMPV=false,IMP=[],LF=0,HASHKEEP=false;
var REDUCE=false;try{REDUCE=matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
var LEVELS=[[0,"씨앗"],[50,"새싹 주린이"],[150,"차트 좀 보는 주린이"],[300,"눌림목 헌터"],[600,"공포에 사는 사람"],[1000,"레버가치 고수"],[2000,"전설의 저점 사냥꾼"]];
var BONUS={7:20,30:100,100:300},PTS_OK=10,PTS_NO=2;
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function rich(s){return esc(s).replace(/&lt;b&gt;/g,"<b>").replace(/&lt;\/b&gt;/g,"</b>").replace(/\n/g,"<br>")}
function pct(v,nd){if(v==null)return "-";var n=Number(v);return (n>0?"+":"")+n.toFixed(nd==null?1:nd)+"%"}
function cls(v){return v>0?"pos":(v<0?"neg":"")}
function get(u){return LG.getJSON(u)}
var LG=window.LG;
/* ---- 이 기기에만 저장 ---- */
var MEM={my:[],pts:0,last:"",streak:0,qdone:{},preds:[],best:0};
try{var m=JSON.parse(localStorage.getItem("lgp1")||"{}");for(var k in m)MEM[k]=m[k]}catch(e){}
function save(){try{localStorage.setItem("lgp1",JSON.stringify(MEM))}catch(e){}}
/* ---- 탭 ---- */
var CURTAB="today";
function tab(id,opts){
  opts=opts||{};if(LG.TABS.indexOf(id)<0)id="today";CURTAB=id;document.body.classList.toggle("at-home",id==="today");
  document.querySelectorAll(".main > section").forEach(function(s){s.classList.toggle("on",s.id===id)});
  document.querySelectorAll("#mainTabs button[data-t]").forEach(function(b){b.setAttribute("aria-selected",b.dataset.t===id?"true":"false");b.tabIndex=b.dataset.t===id?0:-1});
  document.querySelectorAll(".mnav [data-t]").forEach(function(b){b.setAttribute("aria-current",b.dataset.t===id?"true":"false")});
  document.querySelectorAll(".mnav [data-action=tools]").forEach(function(b){b.setAttribute("aria-current",(id==="calc"||id==="lev"||id==="tax")?"true":"false")});
  if(opts.write!==false){try{if(!PL.length&&!HASHKEEP){if(opts.push&&location.hash!=="#"+id)history.pushState({lg:1,tab:id},"","#"+id);else history.replaceState({lg:1,tab:id},"","#"+id)}}catch(e){}}
  if(id==="my"){ensureStocks().then(renderMy)}if(id==="find")ensureStocks();if(id==="play")ensurePlay();if(id==="lev"){renderLev();ensureLevReal()}if(id==="tax")renderTax();
  if(id==="score"){ensureLedger();LG.loadModule("perfx").catch(function(){})}if(id==="learn")ensureLearn();
  if(id==="start")LG.loadModule("join").catch(function(){});
  closeSheet(true);
}
document.querySelectorAll("#mainTabs button[data-t]").forEach(function(b){b.addEventListener("click",function(){tab(b.dataset.t,{push:true})});
  b.addEventListener("keydown",function(e){var bs=[].slice.call(document.querySelectorAll("#mainTabs button[data-t]")),i=bs.indexOf(b),j=-1;
    if(e.key==="ArrowRight")j=(i+1)%bs.length;else if(e.key==="ArrowLeft")j=(i-1+bs.length)%bs.length;else if(e.key==="Home")j=0;else if(e.key==="End")j=bs.length-1;
    if(j>=0){e.preventDefault();bs[j].focus();tab(bs[j].dataset.t,{push:true})}})});
document.querySelectorAll(".mnav button[data-t]").forEach(function(b){b.addEventListener("click",function(){tab(b.dataset.t,{push:true});try{window.scrollTo({top:0,behavior:REDUCE?"auto":"smooth"})}catch(e){}})})
/* ---- 날씨 ---- */
function gauge(v){
  v=Math.max(0,Math.min(100,Number(v)||0));var a=Math.PI*(1-v/100),cx=150,cy=140,r=110;
  var x=cx+r*0.78*Math.cos(a),y=cy-r*0.78*Math.sin(a);
  var seg=[["#b42318",0,25],["#f79009",25,45],["#eab308",45,55],["#84cc16",55,75],["#15803d",75,100]];
  var p=seg.map(function(s){var a0=Math.PI*(1-s[1]/100),a1=Math.PI*(1-s[2]/100);
    return '<path d="M'+(cx+r*Math.cos(a0))+' '+(cy-r*Math.sin(a0))+' A'+r+' '+r+' 0 0 1 '+(cx+r*Math.cos(a1))+' '+(cy-r*Math.sin(a1))+'" stroke="'+s[0]+'" stroke-width="16" fill="none"/>'}).join("");
  return '<svg class="gauge" viewBox="0 0 300 175" role="img" aria-label="공포·탐욕 지수 '+v.toFixed(0)+'">'+p+
   '<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="'+cx+'" cy="'+cy+'" r="7" fill="currentColor"/>'+
   '<text x="'+cx+'" y="170" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">'+v.toFixed(0)+'</text></svg>';
}
function gl(g){return String(g||"D").charAt(0)}
function li(x){return '<li data-t="'+esc(x.t)+'" tabindex="0" role="button"><span style="font-size:22px">'+esc(x.l)+'</span><span class="nm"><b>'+esc(x.n)+'</b><small>'+esc(x.v)+'</small>'+(x.s==null?'':'<div class="sbar"><i style="width:'+Math.max(2,Math.min(100,x.s))+'%"></i></div>')+'</span><span style="text-align:right"><span class="gb g-'+gl(x.g)+'">'+esc(x.g)+'</span><small style="display:block">'+(x.s==null?"":x.s.toFixed(1))+'점</small></span></li>'}
function bindList(root){root.querySelectorAll("li[data-t]").forEach(function(e){
  function go(){openStock(e.dataset.t)}
  e.addEventListener("click",go);e.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();go()}})})}
/* ---- 오늘: 레이더(현재 신호 구간 · 원장 신규 · 보류)와 시장을 분리 ---- */
var G=undefined,FULLN=0,RADAR_T=null;
function lane(x){return LG.radar.lane(x&&x.c)}
function liWhy(x){return '<li data-t="'+esc(x.t)+'" tabindex="0" role="button" class="why"><span class="lamp" aria-hidden="true">'+esc(x.l)+'</span><span class="nm"><b>'+esc(x.n)+'</b><small>'+esc(x.v||"")+'</small>'+(x.x?'<em>'+esc(x.x)+'</em>':'')+'</span><span class="gr"><span class="gb g-'+gl(x.g)+'">'+esc(x.g)+'</span><small>'+(x.s==null?"":x.s.toFixed(1))+'점</small></span></li>'}
var DFAIL=false;
function asOfText(){
  if(!D)return DFAIL?"현재 조건 확인 불가":"불러오는 중";
  var u=D.published_at||D.updated||"",t=LG.radar.stampKst(u);if(t==null)return "기준 시각 확인 중";
  var today=LG.radar.kstDay();return (u.slice(0,10)===today?"":u.slice(5,10).replace("-","/")+" ")+u.slice(11,16)+" 기준";
}
function renderRadar(){
  var box=$("#sigs");if(!box)return;
  var s=D?(D.signals||[]).filter(function(x){return lane(x)==="sig"}):null;
  $("#radarAsOf").textContent=asOfText();
  var hs=$("#hsSig b");if(hs)hs.textContent=s?s.length:"—";
  var rt=$("#radarToggle");if(rt){rt.disabled=!s||!s.length}
  /* 원장 신규: null=확인 불가, []=0건 */
  var nw=$("#radarNew"),rows=null,day=LG.radar.kstDay();
  if(G===undefined)nw.innerHTML='<span>오늘 원장 신규 <b>확인 중</b></span>';
  else{rows=G===null?null:LG.radar.publicRowsForDay(G,day);
    nw.innerHTML=rows===null?'<span>오늘 원장 신규 <b>확인 불가</b></span>':'<span>오늘 원장 신규 <b>'+rows.length+'</b>건</span>'}
  nw.insertAdjacentHTML("beforeend",'<a class="rlink" href="#score" id="radarScore">원장·성과 검증 ›</a>');
  $("#radarScore").addEventListener("click",function(e){e.preventDefault();tab("score",{push:true});window.scrollTo(0,0)});
  /* 대표 한 줄: 신규 공개 기록 → 현재 구간 첫 행 → 검색 */
  var lead=$("#radarLead"),x=null,tag="";
  if(rows&&rows.length){var r0=rows[0],c=(s||[]).filter(function(y){return y.t===r0.t})[0];x=c||{t:r0.t,n:r0.n+"("+r0.t+")",g:r0.g,s:r0.s,l:"🆕",v:"원장 신규 기록"};tag="원장 신규"}
  else if(s&&s.length){x=s[0];tag="신호 구간"}
  if(x){lead.innerHTML='<button type="button" class="leadrow" data-t="'+esc(x.t)+'"><span class="lt">'+esc(tag)+'</span><span class="ln"><b>'+esc(x.n)+'</b><small>'+esc(x.v||"")+'</small></span><span class="gb g-'+gl(x.g)+'">'+esc(x.g)+'</span><span class="lgo">조건 보기 ›</span></button>';
    lead.querySelector("button").addEventListener("click",function(){openStock(x.t)})}
  else if(D)lead.innerHTML='<button type="button" class="leadrow empty" id="leadFind"><span class="ln"><b>오늘은 신호 구간 종목이 없어요</b><small>조건이 다 맞을 때만 알려 드려요</small></span><span class="lgo">내 종목 확인 ›</span></button>',$("#leadFind").addEventListener("click",function(){tab("find",{push:true});var q=$("#q");if(q)q.focus()});
  var st=$("#radarState"),bits=[];
  if(D){if(D.market_date)bits.push("미국 일봉 "+D.market_date.slice(5).replace("-","/"));
    var c=D.counts||{};bits.push("조회 가능 "+(c.web||D.n_stocks||"—")+"종목");
    if(D.status&&D.status!=="complete")bits.push(D.status==="partial"?"일부만 갱신됐어요":D.status==="skipped"?"이번 스캔은 건너뛰었어요":"스캔 확인 필요");
    if(G&&!LG.radar.sameScan(D,G))bits.push("원장과 현재 자료의 기준 시각이 달라요")}
  if(!D&&DFAIL){st.innerHTML='현재 자료를 불러오지 못했어요. <button type="button" class="btn ghost" id="retryMain">다시 시도</button>';var rb=$("#retryMain");if(rb)rb.addEventListener("click",function(){DFAIL=false;loadMain(true)})}
  else st.textContent=bits.join(" · ");
  renderFull();
}
function renderFull(){
  var f=$("#radarFull"),s=D?(D.signals||[]).filter(function(x){return lane(x)==="sig"}):[],rt=$("#radarToggle");
  if(!f)return;
  if(!FULLN){f.hidden=true;if(rt){rt.setAttribute("aria-expanded","false");rt.textContent="전체 보기"}return}
  f.hidden=false;if(rt){rt.setAttribute("aria-expanded","true");rt.textContent="접기"}
  var n=Math.min(FULLN,s.length);
  f.innerHTML='<div class="fh"><h2>현재 신호 구간 <span class="tag">'+s.length+'</span></h2><p class="mute">신호 구간은 지금 네 조건이 켜진 종목이에요. 알림 발송 여부와는 달라요.</p></div><ul class="res">'+s.slice(0,n).map(li).join("")+'</ul>'+
    (n<s.length?'<button type="button" class="btn ghost wide" id="fullMore">5개 더 보기 ('+n+'/'+s.length+')</button>':'')+'<button type="button" class="btn ghost wide" id="fullFold">접기</button>';
  bindList(f);
  var mo=$("#fullMore");if(mo)mo.addEventListener("click",function(){FULLN+=5;renderFull();var l=f.querySelectorAll("li")[n];if(l)l.focus()});
  $("#fullFold").addEventListener("click",function(){FULLN=0;renderFull();var t=$("#radarToggle");if(t){t.focus();t.scrollIntoView({block:"center",behavior:REDUCE?"auto":"smooth"})}});
}
function toggleFull(){FULLN=FULLN?0:5;renderFull();if(FULLN){LG.track("radar_expand");var f=$("#radarFull");if(f)f.scrollIntoView({block:"start",behavior:REDUCE?"auto":"smooth"})}}
function renderNear(){
  var b=$("#near");if(!b||!D)return;
  var n=(D.near||[]).filter(function(x){return lane(x)==="near"||lane(x)==="unknown"}),h=(D.hold||[]).filter(function(x){return lane(x)==="hold"});
  var c=D.counts||{};
  b.innerHTML='<h2>보류·문턱 종목</h2><p class="mute">조건을 통과하고도 알림이 멈춘 이유, 문턱에서 모자란 점수를 그대로 보여 드려요.</p>'+
   (h.length?'<h3 class="sub3">⏸ 알림 보류 <span class="tag">'+h.length+(c.hold>h.length?' / 전체 '+c.hold:'')+'</span></h3><ul class="res">'+h.slice(0,5).map(liWhy).join("")+'</ul>':'')+
   (n.length?'<h3 class="sub3">🟡 문턱 <span class="tag">'+n.length+(c.near>n.length?' / 전체 '+c.near:'')+'</span></h3><ul class="res">'+n.slice(0,5).map(liWhy).join("")+'</ul>':'')+
   (!h.length&&!n.length?'<p>지금은 없어요.</p>':'')+
   '<details class="gl"><summary>나머지 보기</summary><ul class="res">'+h.slice(5).concat(n.slice(5)).map(liWhy).join("")+'</ul></details>';
  bindList(b);
}
function renderMarket(){
  if(!D)return;
  var m=D.market||{},w=$("#weather");
  var fear=m.fg!=null?(m.fg<=25?"극단적 공포":m.fg<=45?"공포":m.fg<55?"중립":m.fg<75?"탐욕":"극단적 탐욕"):"";
  w.innerHTML='<h2>시장 날씨</h2>'+(m.fg!=null?gauge(m.fg)+'<p style="text-align:center;margin:4px 0 0"><b>'+esc(m.label||fear)+'</b></p>'+
    '<p class="mute" style="text-align:center">공포·탐욕 지수 (0 공포 ~ 100 탐욕)'+(m.date?' · 미국장 마감 '+esc(m.date.slice(5).replace("-","/"))+' 기준':'')+'</p>':'<p class="mute">시장 자료가 아직 없어요.</p>')+
    (m.temp?'<div class="note">'+esc(m.temp.replace(/^🌡\s*/,""))+'</div>':"")+
    (m.peak?'<div class="note">'+esc(m.peak)+'</div>':"")+
    '<p class="mute">사람들이 겁먹은 구간은 저점반전 신호가 나올 후보가 늘어나는 때이기도 해요. 다만 더 떨어질 수도 있어요.</p>';
  var fm=$("#mktFear");if(fm)fm.textContent=m.fg!=null?(m.label||fear)+" "+Math.round(m.fg):"—";
  var h=D.hot||[],hh=$("#hot");
  if(h.length){hh.style.display="block";hh.innerHTML='<h2>🔥 봇에서 많이 조회한 종목</h2><p class="mute">최근 7일 텔레그램 봇 조회 순위예요. 조회한 사람은 기록하지 않아요. 신호와는 별개예요.</p>'+h.map(function(x){return '<button class="chip" data-t="'+esc(x.t)+'">'+esc(x.n)+' · '+x.c+'회</button>'}).join("");
    hh.querySelectorAll("button").forEach(function(e){e.addEventListener("click",function(){openStock(e.dataset.t)})})}
  else{hh.style.display="none";hh.innerHTML=""}
}
function renderToday(){renderHomeChips();renderHomeMy();renderWide();renderRadar();renderNear();renderMarket();renderTodayPlay();
  var sg=$("#sigs");if(sg&&G!==undefined)sg.setAttribute("aria-busy","false")}

/* ---- 종목 카드 ---- */
function bars(x){
  return x.it.map(function(it,i){var ok=x.ok[i],val=it[2],mx=it[3];
    var bar=(val!=null&&mx)?'<div class="bar'+(ok?'':' no')+'"><i style="width:'+Math.max(2,Math.min(100,val/mx*100))+'%"></i></div>':'';
    return '<div><span>'+(ok?"✅":"⬜")+'</span><span class="bw"><b>'+esc(it[0])+'</b>'+(val!=null&&mx?' <span class="mute">'+val.toFixed(1)+' / '+mx+(it[4]!=null?' (기준 '+it[4].toFixed(0)+')':'')+'</span>':'')+(it[1]?'<em>'+esc(it[1])+'</em>':'')+bar+'</span></div>'}).join("");
}
function findS(t){return ST?ST.items.filter(function(i){return i.t===t})[0]:null}
var ROUTESEQ=0;
function openStock(t,opts){
  opts=opts||{};
  if(!ST){var seq=++ROUTESEQ;ensureStocks().then(function(){if(seq===ROUTESEQ)openStock(t,opts)});return}
  if(!findS(t)){if(opts.fromRoute)notFound(t);return}
  ++ROUTESEQ;LG.track("stock_open");var i=PL.indexOf(t);if(i>=0)PL.splice(i,1);PL.unshift(t);if(PL.length>4)PL.pop();
  var had=!!(history.state&&history.state.pl);CMPV=false;
  try{var st={pl:PL.slice()},u="#s="+PL.join(",");if(had)history.replaceState(st,"",u);else history.pushState(st,"",u)}catch(e){}
  renderPanel();var P=$("#panel");if(P&&window.innerWidth>=1000)P.scrollTop=0;
}
function notFound(t){var r=$("#res");tab("find",{write:false});if(r)r.innerHTML='<li class="nf">'+esc(t)+' — 현재 조회 대상에서 찾지 못했어요. 이름으로 검색해 보세요.</li>';var q=$("#q");if(q){q.focus()}}
function syncState(){try{if(history.state&&history.state.pl)history.replaceState({pl:PL.slice()},"","#s="+PL.join(","))}catch(e){}}
function removeCard(t){var i=PL.indexOf(t);if(i>=0)PL.splice(i,1);if(!PL.length){closeAll();return}syncState();renderPanel()}
function closeAll(){if(history.state&&history.state.pl){history.back()}else{PL=[];CMPV=false;renderPanel()}}
window.addEventListener("popstate",function(e){var st=e.state;PL=(st&&st.pl)?st.pl.slice():[];CMPV=!!(st&&st.cmp);renderPanel()});
function cardHTML(t){var x=findS(t);if(!x)return"";var mine=MEM.my.indexOf(t)>=0;
  return '<div class="card pcard" data-t="'+esc(t)+'"><button class="x" data-a="x" aria-label="닫기">✕</button><h2>'+esc(x.l)+' '+esc(x.n)+' <span class="gb g-'+gl(x.g)+'">'+esc(x.g)+'</span></h2><p><b>'+esc(x.v)+'</b></p><p>'+esc(x.x)+'</p>'+
   '<p class="mute">'+esc(x.k)+' · '+esc(x.g)+' '+(x.s==null?"":x.s.toFixed(1))+'점'+(x.p!=null?' · 기준 가격 '+x.p:'')+(x.dd!=null?' · 고점 대비 '+x.dd+'%':'')+'</p><div class="cond">'+bars(x)+'</div>'+
   (x.k==="레버리지"?'<div class="note warn">⚠️ 레버리지 상품이에요. 오르내림만 반복해도 원금이 줄어드는 구조라 초보자에게는 어려운 상품이에요.</div>':'')+
   '<label class="cmp"><input type="checkbox" data-a="ck"'+(CK[t]===false?'':' checked')+'> 비교에 넣기</label>'+
   '<div><button class="btn ghost" data-a="chart">📈 차트</button><button class="btn ghost" data-a="pro">🔬 전문가 보기</button><button class="btn ghost" data-a="my">'+(mine?'⭐ 담았어요 (빼기)':'☆ 내 종목에 담기')+'</button><button class="btn ghost" data-a="card">📤 카드 이미지</button>'+(D&&D.pg&&D.pg.indexOf(t)>=0?'<a class="btn ghost" href="s/'+encodeURIComponent(t)+'/" style="text-decoration:none">📄 종목 페이지</a>':'')+'</div>'+
   '<div class="ex"></div><p class="mute">조건이 맞았다는 뜻이지 사라는 뜻이 아니에요. 판단과 책임은 본인에게 있어요.</p></div>';
}
function renderWide(){
  var P=$("#panel");if(!P||PL.length)return;
  var s=D&&innerWidth>=1000?(D.signals||[]).filter(function(x){return lane(x)==="sig"}).slice(0,6):[];
  P.innerHTML='<div class="card pempty">'+(s.length?'<h2>지금 신호 구간</h2><ul class="res">'+s.map(li).join("")+'</ul>':'')+'<p>종목을 누르면 이 자리에 정보가 열려요. 최대 4개까지 비교할 수 있어요.</p></div>';bindList(P);
}
function renderPanel(){
  var P=$("#panel");document.body.classList.toggle("pl-open",PL.length>0);
  if(!PL.length){renderWide();return}
  var head='<div class="ph"><button class="btn ghost back" data-a="back">← 닫기</button><b>종목 정보 '+PL.length+'/4</b><span>'+(PL.length>=2&&!CMPV?'<button class="btn ghost" data-a="cmp">⚖ 비교하기</button>':'')+'<button class="btn ghost" data-a="close">모두 닫기</button></span></div>';
  if(CMPV){renderCompare(P,head);return}
  P.innerHTML=head+PL.map(cardHTML).join("");
}
$("#panel").addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b)return;var a=b.dataset.a,c=b.closest(".pcard"),t=c?c.dataset.t:null;
  if(a==="x")removeCard(t);else if(a==="back"||a==="close")closeAll();
  else if(a==="cmp"){CMPV=true;try{history.pushState({pl:PL.slice(),cmp:1},"","#s="+PL.join(","))}catch(x){}renderPanel()}
  else if(a==="cback"){if(history.state&&history.state.cmp)history.back();else{CMPV=false;renderPanel()}}
  else if(a==="chart")showChart(t,c.querySelector(".ex"));else if(a==="pro")showPro(t,c.querySelector(".ex"));
  else if(a==="my"){toggleMy(t);b.textContent=MEM.my.indexOf(t)>=0?"⭐ 담았어요 (빼기)":"☆ 내 종목에 담기"}
  else if(a==="card")stockCard(findS(t))});
$("#panel").addEventListener("change",function(e){var b=e.target;if(b.dataset&&b.dataset.a==="ck"){CK[b.closest(".pcard").dataset.t]=b.checked}});
$("#scrim").addEventListener("click",closeAll);
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&PL.length)closeAll()});
function toggleMy(t){var i=MEM.my.indexOf(t);if(i>=0)MEM.my.splice(i,1);else MEM.my.push(t);save();renderHomeMy();if($("#my").classList.contains("on"))renderMy()}
function load(name,key,fn,el){if(window[key])return fn(window[key]);get(name).then(function(d){window[key]=d;fn(d)}).catch(function(){if(el)el.innerHTML='<p class="mute">불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요.</p>'})}
function showChart(t,ex){
  ex.innerHTML='<p class="mute">차트를 불러오는 중…</p>';
  load("charts.json","_CH",function(d){var c=(d.items||{})[t];
    if(!c||c.p.length<5){ex.innerHTML='<p class="mute">이 종목은 차트 자료가 아직 부족해요.</p>';return}
    ex.innerHTML='<canvas class="chart" role="img" aria-label="최근 '+c.p.length+'거래일 종가"></canvas><p class="mute">최근 '+c.p.length+'거래일 종가'+(c.s?' · 점선은 봇의 방어선 '+c.s:'')+'</p>';
    draw(ex.querySelector("canvas"),c)},ex)}
function draw(cv,c){
  var dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr;var g=cv.getContext("2d");g.scale(dpr,dpr);
  var cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue("--mute").trim(),br=cs.getPropertyValue("--brand").trim(),wn=cs.getPropertyValue("--warn").trim();
  var P=c.p.slice(),mn=Math.min.apply(null,P),mx=Math.max.apply(null,P);if(c.s){mn=Math.min(mn,c.s)}
  var pad=(mx-mn)*0.08||1;mn-=pad;mx+=pad;var L=8,R=52,T=8,B=20,X=function(i){return L+(w-L-R)*i/(P.length-1)},Y=function(v){return T+(h-T-B)*(1-(v-mn)/(mx-mn))};
  g.font="11px sans-serif";g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=.5;
  for(var k=0;k<4;k++){var v=mn+(mx-mn)*k/3,y=Y(v);g.globalAlpha=.25;g.beginPath();g.moveTo(L,y);g.lineTo(w-R,y);g.stroke();g.globalAlpha=1;g.fillText(v>=100?v.toFixed(0):v.toFixed(2),w-R+4,y+4)}
  if(c.s){g.strokeStyle=wn;g.setLineDash([5,4]);g.lineWidth=1.5;g.beginPath();g.moveTo(L,Y(c.s));g.lineTo(w-R,Y(c.s));g.stroke();g.setLineDash([])}
  g.strokeStyle=br;g.lineWidth=2;g.beginPath();P.forEach(function(v,i){i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v))});g.stroke();
  g.fillStyle=br;g.beginPath();g.arc(X(P.length-1),Y(P[P.length-1]),4,0,7);g.fill();
  g.fillStyle=ink;var d=c.d;[0,Math.floor(d.length/2),d.length-1].forEach(function(i){var s=d[i];s=s.slice(2,4)+"/"+s.slice(4);var tx=Math.max(0,Math.min(w-R-28,X(i)-14));g.fillText(s,tx,h-4)});
}
function showPro(t,ex){
  ex.innerHTML='<p class="mute">불러오는 중…</p>';
  load("detail.json","_DT",function(d){var x=(d.items||{})[t];if(!x){ex.innerHTML="";return}
    function ul(a){return a&&a.length?'<ul class="why">'+a.map(function(s){return '<li>'+esc(s)+'</li>'}).join("")+'</ul>':'<p class="mute">없음</p>'}
    var h='<div class="note"><b>🧱 눌림목 (35점)</b>'+ul(x.sw)+'<b>💎 펀더멘털 (40점)</b>'+ul(x.fw)+'<b>📈 상승 모멘텀 (25점)</b>'+ul(x.tw)+'</div>';
    if(x.red&&x.red.length)h+='<div class="note warn"><b>⚠️ 주의할 점</b>'+ul(x.red)+'</div>';
    if(x.gm&&x.gm.length)h+='<div class="note"><b>알림이 보류되는 이유</b>'+ul(x.gm)+'</div>';
    var rule=[];if(x.stop)rule.push("방어선 "+x.stop);
    if(x.earn)rule.push(x.earn);if(x.ana)rule.push(x.ana);if(x.tgt)rule.push("애널리스트 목표가 "+x.tgt);if(x.reg)rule.push("추세 환경: "+x.reg);
    if(rule.length)h+='<div class="note">🧭 '+rule.map(esc).join("<br>🧭 ")+'</div>';
    ex.innerHTML=h},ex)}
/* ---- 비교 ---- */
var COL=["#0f766e","#c2410c","#7c3aed","#1d4ed8"];
function renderCompare(P,head){
  var xs=PL.filter(function(t){return CK[t]!==false}).map(findS).filter(Boolean);
  if(xs.length<2){P.innerHTML=head+'<div class="card"><p>비교하려면 종목을 2개 이상 "비교에 넣기"로 체크해 주세요.</p><button class="btn" data-a="cback">← 돌아가기</button></div>';return}
  var th=xs.map(function(x,i){return '<th><span class="sw" style="background:'+COL[i]+'"></span>'+esc(x.n)+'</th>'}).join("");
  function row(nm,f){return '<tr><td>'+nm+'</td>'+xs.map(function(x){return '<td>'+f(x)+'</td>'}).join("")+'</tr>'}
  var rs=[row("등급·점수",function(x){return '<span class="gb g-'+gl(x.g)+'">'+esc(x.g)+'</span> '+(x.s==null?"":x.s.toFixed(1))+'점'}),row("판정",function(x){return esc(x.l)+" "+esc(x.v)}),row("종류",function(x){return esc(x.k)}),row("고점 대비",function(x){return x.dd==null?"-":x.dd+"%"})];
  xs[0].it.forEach(function(it,k){rs.push(row(esc(it[0]),function(x){var y=x.it[k];if(!y)return "-";return (x.ok[k]?"✅ ":"⬜ ")+(y[2]==null?"":y[2].toFixed(1)+" / "+y[3])}))});
  P.innerHTML=head+'<div class="card"><h2>⚖ 종목 비교</h2><div class="cmpt"><table><thead><tr><th></th>'+th+'</tr></thead><tbody>'+rs.join("")+'</tbody></table></div><h2 style="margin-top:14px">최근 흐름 (시작을 100으로)</h2><div id="cmpch"><p class="mute">차트를 불러오는 중…</p></div><button class="btn" data-a="cback">← 돌아가기</button></div>';
  load("charts.json","_CH",function(d){var el=$("#cmpch");if(!el)return;var ser=xs.map(function(x,i){var c=(d.items||{})[x.t];return c&&c.p.length>=5?{n:x.n,d:c.d,p:c.p,c:COL[i]}:null}).filter(Boolean);
    if(ser.length<2){el.innerHTML='<p class="mute">차트 자료가 부족한 종목이 있어요.</p>';return}
    el.innerHTML='<canvas class="chart" role="img" aria-label="종목 비교 차트"></canvas><p class="mute">'+ser.map(function(s){return '<span class="sw" style="background:'+s.c+'"></span>'+esc(s.n)}).join(" &nbsp; ")+'</p>';drawMulti(el.querySelector("canvas"),ser)},$("#cmpch"));
}
function drawMulti(cv,ser){
  var common=ser[0].d.filter(function(x){return ser.every(function(s){return s.d.indexOf(x)>=0})});
  var rows=ser.map(function(s){var idx=common.length>=10?common.map(function(x){return s.p[s.d.indexOf(x)]}):s.p.slice(-Math.min.apply(null,ser.map(function(q){return q.p.length})));return idx.map(function(v){return v/idx[0]*100})});
  var n=rows[0].length,dates=common.length>=10?common:ser[0].d.slice(-n);
  var dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr;var g=cv.getContext("2d");g.scale(dpr,dpr);
  var ink=getComputedStyle(document.documentElement).getPropertyValue("--mute").trim();
  var all=[].concat.apply([],rows),mn=Math.min.apply(null,all),mx=Math.max.apply(null,all),pad=(mx-mn)*.08||1;mn-=pad;mx+=pad;
  var L=8,R=40,T=8,B=20,X=function(i){return L+(w-L-R)*i/(n-1)},Y=function(v){return T+(h-T-B)*(1-(v-mn)/(mx-mn))};
  g.font="11px sans-serif";g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=.5;
  for(var k=0;k<4;k++){var v=mn+(mx-mn)*k/3,y=Y(v);g.globalAlpha=.25;g.beginPath();g.moveTo(L,y);g.lineTo(w-R,y);g.stroke();g.globalAlpha=1;g.fillText(v.toFixed(0),w-R+4,y+4)}
  g.globalAlpha=.5;g.setLineDash([3,3]);g.beginPath();g.moveTo(L,Y(100));g.lineTo(w-R,Y(100));g.stroke();g.setLineDash([]);g.globalAlpha=1;
  rows.forEach(function(r,j){g.strokeStyle=ser[j].c;g.lineWidth=2;g.beginPath();r.forEach(function(v,i){i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v))});g.stroke()});
  g.fillStyle=ink;[0,Math.floor(n/2),n-1].forEach(function(i){var s=dates[i];s=s.slice(2,4)+"/"+s.slice(4);g.fillText(s,Math.max(0,Math.min(w-R-28,X(i)-14)),h-4)});
}
/* ---- 검색 ---- */
function norm(s){return String(s||"").toLowerCase().replace(/\s+/g,"")}
function core(n){return norm(String(n).replace(/\([^)]*\)/g,""))}
function matchStocks(raw){var q=norm(raw);if(!ST||!q)return [];
  var r=ST.items.filter(function(i){return norm(i.t)===q||core(i.n)===q});
  if(!r.length)r=ST.items.filter(function(i){return norm(i.t).indexOf(q)===0||norm(i.n).indexOf(q)>=0});
  if(!r.length&&q.length>=4){r=ST.items.filter(function(i){var c=core(i.n);return (c.length>=2&&q.indexOf(c)>=0)||(i.t.length>=3&&new RegExp("(^|[^a-z0-9])"+i.t.toLowerCase().replace(/[^a-z0-9]/g,"")+"($|[^a-z0-9])").test(raw.toLowerCase()))})}
  return r}
function search(){
  if(!ST)return;var raw=$("#q").value,q=norm(raw),ul=$("#res");
  if(!q){ul.innerHTML="";return}
  var r=matchStocks(raw);
  if(r.length===1&&(norm(r[0].t)===q||core(r[0].n)===q||q.length>=4)){ul.innerHTML=li(r[0]);bindList(ul);openStock(r[0].t);return}
  r=r.slice(0,12);
  ul.innerHTML=r.length?r.map(li).join(""):'<li class="plain">찾는 종목이 없어요. 봇이 보는 약 '+ST.items.length+'개 종목 중에서만 찾을 수 있어요.</li>';
  bindList(ul);
}
/* ---- 홈: 검색 · 내 종목 (2026-12-26 첫 화면 개편) ---- */
var HERR=false;
function laneOf(t){if(!D)return "";function has(a){return (a||[]).some(function(x){return x.t===t})}
  return has((D.signals||[]).filter(function(x){return lane(x)==="sig"}))?"sig":has(D.hold)?"hold":has(D.near)?"near":""}
function homeSearch(){
  var q=$("#hq"),ul=$("#homeRes"),st=$("#hqSt"),ch=$("#hsChips"),raw=q?q.value:"";if(!q||!ul)return;
  $("#hqX").hidden=!raw;
  if(!norm(raw)){ul.hidden=true;ul.innerHTML="";st.textContent="";ch.hidden=false;return}
  ch.hidden=true;
  if(!ST){st.textContent=HERR?"종목 목록을 불러오지 못했어요. 잠시 뒤에 다시 검색해 주세요.":"종목 목록을 불러오는 중이에요…";return}
  var r=matchStocks(raw),n=r.length;ul.hidden=false;
  st.textContent=n?(n>6?n+"개 중 6개를 보여 드려요. 이름을 더 적으면 좁혀져요.":""):"";
  ul.innerHTML=n?r.slice(0,6).map(li).join(""):'<li class="plain">봇이 보는 '+ST.items.length+'종목 안에는 없어요. 다른 이름이나 티커로 찾아보세요.</li>';
  bindList(ul);
}
function goHomeSearch(){ensureStocks().then(function(){HERR=false;homeSearch()},function(){HERR=true;homeSearch()})}
function renderHomeChips(){
  var b=$("#hsChips");if(!b||!D)return;var h=(D.hot||[]).slice(0,5);
  if(!h.length){b.innerHTML="";return}
  b.innerHTML='<span>많이 찾는 종목</span>'+h.map(function(x){return '<button type="button" data-t="'+esc(x.t)+'">'+esc(String(x.n).replace(/\([^)]*\)/g,""))+'</button>'}).join("");
  b.querySelectorAll("button").forEach(function(e){e.addEventListener("click",function(){openStock(e.dataset.t)})});
}
function renderHomeMy(){
  var b=$("#homeMy");if(!b)return;
  if(!MEM.my.length){b.className="card hm0";b.innerHTML='<p><b>내 종목을 담아 두세요</b><span>검색한 종목에서 ☆를 누르면 다음부터 여기에 바로 보여요. 로그인은 필요 없어요.</span></p>';return}
  b.className="card";
  if(!ST){b.innerHTML='<div class="hmh"><h2>내 종목 '+MEM.my.length+'</h2></div><ul class="res">'+MEM.my.slice(0,3).map(function(t){return '<li class="plain"><span class="nm"><b>'+esc(t)+'</b><small>불러오는 중…</small></span></li>'}).join("")+'</ul>';return}
  var L={sig:0,hold:1,near:2,"":3},r=MEM.my.map(findS).filter(Boolean);
  r.sort(function(x,y){return L[laneOf(x.t)]-L[laneOf(y.t)]||(y.s||0)-(x.s||0)});
  b.innerHTML='<div class="hmh"><h2>내 종목 '+r.length+'</h2><button type="button" id="hmAll">모두 보기 ›</button></div><ul class="res">'+r.slice(0,3).map(li).join("")+'</ul>';
  bindList(b);$("#hmAll").addEventListener("click",function(){tab("my",{push:true});window.scrollTo(0,0)});
}
(function(){var q=$("#hq");if(!q)return;var comp=false;
  q.addEventListener("compositionstart",function(){comp=true});q.addEventListener("compositionend",function(){comp=false;goHomeSearch()});
  q.addEventListener("input",function(){homeSearch();goHomeSearch()});
  q.addEventListener("focus",function(){ensureStocks().catch(function(){});LG.track("home_search")});
  q.addEventListener("keydown",function(e){if(e.key!=="Enter"||e.isComposing||comp)return;e.preventDefault();ensureStocks().then(function(){var r=matchStocks(q.value);homeSearch();if(r.length){q.blur();openStock(r[0].t)}},function(){HERR=true;homeSearch()})});
  $("#hqX").addEventListener("click",function(){q.value="";homeSearch();q.focus()})})();
function renderMy(){
  var ul=$("#mylist");if(!ST){ul.innerHTML='<li class="plain">불러오는 중…</li>';return}
  var r=MEM.my.map(findS).filter(Boolean);
  ul.innerHTML=r.length?r.map(li).join(""):'<li class="plain">아직 없어요. 종목 카드에서 ☆ 버튼을 눌러 담아 보세요.</li>';
  bindList(ul);
  var b=$("#mybanner");b.innerHTML="";
  if(IMP.length){var nm=IMP.map(function(t){return findS(t).n}).join(", ");b.innerHTML='<div class="note"><b>링크에서 '+IMP.length+'종목을 찾았어요</b><br>'+esc(nm)+'<br><button class="btn" id="impOk">내 종목에 합치기</button><button class="btn ghost" id="impNo">무시</button></div>';
    $("#impOk").addEventListener("click",function(){IMP.forEach(function(t){if(MEM.my.indexOf(t)<0)MEM.my.push(t)});IMP=[];save();renderHomeMy();renderMy()});
    $("#impNo").addEventListener("click",function(){IMP=[];renderMy()})}
  var tl=$("#mytools");
  if(r.length){var link="https://levergachi.github.io/#my="+MEM.my.join(","),tgcmd="관심 "+MEM.my.slice(0,20).join(", ");
    tl.innerHTML='<div class="note"><b>🔗 내 종목 링크</b><br><span class="mute">이 링크를 북마크하거나 카톡 나에게 보내 두면, 다른 폰이나 브라우저에서 열어 그대로 불러올 수 있어요.</span><input type="text" id="mylink" readonly value="'+esc(link)+'" style="margin:8px 0;font-size:14px"><button class="btn" id="mycopy">링크 복사</button><button class="btn ghost" id="mycmp">⚖ 담은 종목 비교</button></div>'+
     '<div class="note"><b>✈️ 텔레그램으로 알림 받기</b><br><span class="mute">아래 문장을 텔레그램 봇에 보내면 이 종목들이 봇의 관심 종목에 등록돼요. 평일 아침에 등급이 바뀐 종목과 3일 안 실적 발표를 알려 드려요(최대 20개). 봇 가입 방법은 <a href="https://open.kakao.com/o/gq92qKDi" target="_blank" rel="noopener">오픈채팅</a>에서 안내해요.</span><input type="text" id="tgcmd" readonly value="'+esc(tgcmd)+'" style="margin:8px 0;font-size:14px"><button class="btn" id="tgopen">문장 복사하고 봇 열기</button></div>';
    $("#mycopy").addEventListener("click",function(){var i=$("#mylink");i.select();var ok=false;try{if(navigator.clipboard){navigator.clipboard.writeText(link).catch(function(){try{document.execCommand("copy")}catch(e){}});ok=true}else ok=document.execCommand("copy")}catch(e){}$("#mycopy").textContent=ok?"복사했어요":"선택됐어요, 길게 눌러 복사"});
    $("#tgopen").addEventListener("click",function(){var i=$("#tgcmd");i.select();try{if(navigator.clipboard)navigator.clipboard.writeText(tgcmd).catch(function(){try{document.execCommand("copy")}catch(e){}});else document.execCommand("copy")}catch(e){}$("#tgopen").textContent="복사했어요 · 봇 대화창에 붙여 넣어 보내세요";window.open("https://t.me/lever_stock_bot?start=web","_blank","noopener")});
    $("#mycmp").addEventListener("click",function(){var a=MEM.my.slice(0,4);PL=a.slice().reverse();PL=a;CK={};openStock(a[0]);if(PL.length>=2){CMPV=true;try{history.pushState({pl:PL.slice(),cmp:1},"","#s="+PL.join(","))}catch(e){}renderPanel()}})}
  else tl.innerHTML="";
}
/* ---- 놀이터 ---- */
function kst(d){var t=new Date((d||new Date()).getTime()+9*3600*1000);return t.toISOString().slice(0,10)}
function lvl(p){var i=0;LEVELS.forEach(function(l,k){if(p>=l[0])i=k});return i}
function addPts(n,msgs){var a=lvl(MEM.pts);MEM.pts+=n;var b=lvl(MEM.pts);if(b>a&&msgs)msgs.push("🎉 레벨이 올랐어요! '"+LEVELS[b][1]+"'")}
function attend(msgs){var t=kst();if(MEM.last===t)return;var y=kst(new Date(Date.now()-86400000));MEM.streak=(MEM.last===y)?MEM.streak+1:1;MEM.last=t;MEM.best=Math.max(MEM.best||0,MEM.streak);
  if(BONUS[MEM.streak]){msgs.push("🔥 "+MEM.streak+"일 연속 출석이에요! 보너스 +"+BONUS[MEM.streak]+"점");addPts(BONUS[MEM.streak],msgs)}}
function myBox(){var i=lvl(MEM.pts),nx=LEVELS[i+1];var done=Object.keys(MEM.qdone).length,okq=Object.keys(MEM.qdone).filter(function(k){return MEM.qdone[k].ok}).length;
  var pr=(MEM.preds||[]).filter(function(p){return p.res==="win"||p.res==="lose"}),pw=pr.filter(function(p){return p.res==="win"}).length;
  return '<h2>🎮 내 기록</h2><div class="lvl"><b style="font-size:20px">'+esc(LEVELS[i][1])+'</b><span class="mute">'+MEM.pts+'점'+(nx?' · 다음 레벨까지 '+(nx[0]-MEM.pts)+'점':' · 최고 레벨')+'</span></div>'+
   '<div class="row" style="margin-top:10px"><div class="stat"><span>연속 출석</span><b>🔥 '+(MEM.streak||0)+'일</b></div><div class="stat"><span>퀴즈 정답</span><b>'+okq+' / '+done+'</b></div><div class="stat"><span>예측 적중</span><b>'+(pr.length?pw+' / '+pr.length:'-')+'</b></div></div>'}
function renderTodayPlay(){
  var q=todayQuiz();var d=q&&MEM.qdone[q.id];
  $("#todayplay").innerHTML='<h2>🎮 오늘의 놀이</h2><p>'+(q?(d?'오늘의 퀴즈를 풀었어요. 🔥 연속 '+(MEM.streak||0)+'일':'오늘의 퀴즈가 기다리고 있어요.'):'오늘의 퀴즈와 나스닥 예측이 놀이터에서 기다려요.')+'</p><button class="btn" id="goPlay">놀이터 가기</button>';
  $("#goPlay").addEventListener("click",function(){tab("play");window.scrollTo(0,0)});
}
function todayQuiz(){if(!QZ||!D)return null;var id=D.quiz_id;var l=QZ.items.filter(function(x){return x.id===id})[0];return l||QZ.items[Math.floor(Date.now()/86400000)%QZ.items.length]}
function renderPlay(){$("#me").innerHTML=myBox();renderQuiz();renderPred()}
function renderQuiz(){
  var q=todayQuiz(),el=$("#quiz");if(!q){el.innerHTML='<h2>📝 오늘의 퀴즈</h2><p class="mute">불러오는 중…</p>';return}
  var d=MEM.qdone[q.id],marks="①②③④";
  el.innerHTML='<h2>📝 오늘의 퀴즈 <span class="tag">'+esc(q.cat)+'</span></h2><p><b>Q. '+esc(q.q)+'</b></p>'+q.opts.map(function(o,i){
    var c=d?(i===q.a?" ok":(i===d.pick?" no":"")):"";return '<button class="opt'+c+'" data-i="'+i+'"'+(d?" disabled":"")+'>'+marks[i]+' '+esc(o)+'</button>'}).join("")+
    (d?'<div class="note"><b>'+(d.ok?"정답이에요! +"+PTS_OK+"점":"아쉬워요. +"+PTS_NO+"점")+'</b><br>'+esc(q.why)+(q.bot?'<br><span class="mute">🤖 '+esc(q.bot)+'</span>':'')+'</div>'+(d.msgs&&d.msgs.length?'<div class="note">'+d.msgs.map(esc).join("<br>")+'</div>':''):'');
  if(!d)el.querySelectorAll(".opt").forEach(function(b){b.addEventListener("click",function(){
    var i=+b.dataset.i,ok=i===q.a,msgs=[];attend(msgs);addPts(ok?PTS_OK:PTS_NO,msgs);MEM.qdone[q.id]={pick:i,ok:ok,at:kst(),msgs:msgs};save();renderPlay();renderTodayPlay()})});
}
function nextBiz(ds){var d=new Date(ds+"T00:00:00Z");do{d=new Date(d.getTime()+86400000)}while(d.getUTCDay()===0||d.getUTCDay()===6);return d.toISOString().slice(0,10)}
function settle(){
  if(!NS)return;var rows=NS.rows||{},ds=Object.keys(rows).sort(),ch=false;
  (MEM.preds||[]).forEach(function(p){if(p.res)return;
    if(rows[p.target]!=null){var up=rows[p.target]>p.base;p.res=((p.dir==="up")===up)?"win":"lose";p.close=rows[p.target];ch=true;
      var msgs=[];attend(msgs);addPts(p.res==="win"?PTS_OK:PTS_NO,msgs);p.msgs=msgs}
    else if(ds.length&&ds[ds.length-1]>p.target){p.res="void";ch=true}});
  if(ch)save();
}
function renderPred(){
  var el=$("#pred");if(!NS){el.innerHTML='<h2>🔮 오늘 밤 나스닥</h2><p class="mute">불러오는 중…</p>';return}
  settle();var rows=NS.rows||{},ds=Object.keys(rows).sort(),last=ds[ds.length-1],tg=last?nextBiz(last):null;
  var mine=(MEM.preds||[]).filter(function(p){return p.target===tg})[0];
  var hist=(MEM.preds||[]).slice(-5).reverse().map(function(p){return '<li class="plain"><span class="nm">'+esc(p.target.slice(5))+' · '+(p.dir==="up"?"상승":"하락")+' 예측<small>'+(p.res==="win"?"✅ 맞혔어요 (종가 "+p.close+")":p.res==="lose"?"❌ 빗나갔어요 (종가 "+p.close+")":p.res==="void"?"휴장이라 무효예요":"결과 대기 중")+'</small></span></li>'}).join("");
  el.innerHTML='<h2>🔮 오늘 밤 나스닥</h2><p>나스닥100(QQQ)이 <b>'+(tg?esc(tg.slice(5))+' 미국 장</b>에서':'다음 장에서</b>')+' 전 거래일 종가'+(last?'('+rows[last]+')':'')+'보다 오를까요, 내릴까요?</p>'+
   (mine?'<div class="note">'+(mine.dir==="up"?"📈 상승":"📉 하락")+'으로 예측했어요. 장이 끝난 뒤 결과가 반영돼요.</div>':'<button class="btn" id="pUp">📈 오른다</button><button class="btn ghost" id="pDn">📉 내린다</button>')+
   (hist?'<ul class="res" style="margin-top:12px">'+hist+'</ul>':'')+'<p class="mute">재미로 하는 예측이에요. 투자 판단 근거가 아니에요.</p>';
  function vote(dir){var msgs=[];MEM.preds=(MEM.preds||[]);MEM.preds.push({target:tg,dir:dir,base:rows[last],at:kst()});save();renderPlay()}
  if(!mine&&tg){$("#pUp").addEventListener("click",function(){vote("up")});$("#pDn").addEventListener("click",function(){vote("down")})}
}
/* ---- 성적표 ---- */
function renderPerf(){
  var p=D.perf||{},k=p.kinds||{},el=$("#perf"),first=p.first_r3_date;
  var rows=Object.keys(k).map(function(n){var v=k[n];return '<tr><td>'+esc(n)+'</td><td class="r">'+v.n+'</td><td class="r '+cls(v.avg)+'">'+pct(v.avg)+'</td><td class="r">'+(v.plus_pct==null?"-":v.plus_pct.toFixed(0)+"%")+'</td><td class="r">'+v.brk+'</td></tr>'}).join("");
  el.innerHTML='<h2>신호 성적표</h2><p class="mute">'+esc(p.first_bar||"")+' ~ '+esc(p.last_bar||"")+' · 신호 '+p.n+'건 · 틀린 신호도 모두 포함</p>'+
   '<div class="row"><div class="stat"><span>평균 수익률</span><b class="'+cls(p.avg)+'">'+pct(p.avg)+'</b></div>'+
   '<div class="stat"><span>중앙값</span><b class="'+cls(p.med)+'">'+pct(p.med)+'</b></div>'+
   '<div class="stat"><span>수익 중인 신호</span><b>'+(p.plus_pct==null?"-":p.plus_pct.toFixed(0)+"%")+'</b></div>'+
   '<div class="stat"><span>같은 기간 S&amp;P500</span><b class="'+cls(p.spy_avg)+'">'+pct(p.spy_avg)+'</b></div></div>'+
   '<div class="note"><b>솔직하게 말씀드려요.</b> '+perfSay(p)+(first?' 첫 3개월 경과일은 '+esc(first)+'이에요.':'')+' 3개월·6개월 결과가 쌓이면 이 표에 그대로 더할게요.</div>'+
   '<table><thead><tr><th>종류</th><th class="r">건수</th><th class="r">평균</th><th class="r">수익 비율</th><th class="r">방어선 이탈</th></tr></thead><tbody>'+rows+'</tbody></table>'+
   (p.pm&&p.pm.n?'<div class="note">💰 신호가 뜰 때마다 100만 원씩 샀다면: 지금 합계 <b class="'+cls(p.pm.pnl)+'">'+pct(p.pm.pct)+'</b> (같은 기간 S&amp;P500에 넣었다면 '+pct(p.pm.spy_pct)+'). 수수료·세금·환율은 반영하지 않은 단순 계산이에요.</div>':'')+
   '<div><button class="btn ghost" id="bScore">📤 성적표 이미지 저장</button></div>'+
   '<details><summary>계산 방식</summary><p class="mute">신호가 뜬 날 기준가에서 지금(방어선을 이탈했다면 이탈 시점)까지의 변화율이에요. 방어선 이탈 '+p.brk+'건은 이탈 시점의 수익률로 고정돼요.</p></details>';
  $("#bScore").addEventListener("click",scoreCard);
  var tb=$("#ledger tbody");tb.innerHTML="";shown=0;more();renderLfil();
}
function perfSay(p){
  var a=p.avg,sp=p.spy_avg,t="";
  if(a==null)return "아직 집계할 신호가 없어요.";
  t+="지금까지 신호의 평균 수익률은 "+pct(a)+(a<0?"로 마이너스예요.":"예요.");
  if(sp!=null&&p.bot_avg_same!=null){var df=p.spy_diff!=null?p.spy_diff:(p.bot_avg_same-sp);t+=" 같은 표본("+(p.spy_n||p.n_have||"-")+"건)으로 비교하면 같은 기간 S&P500 "+pct(sp)+" 대비 "+(df>=0?"+":"")+Number(df).toFixed(2)+"%p예요."}
  if(p.n_r3!=null)t+=" 3개월이 지난 신호는 "+p.n_r3+"건이에요.";
  return t;
}
function LL(){var L=D.ledger||[];if(!LF)return L;var cut=Date.now()-LF*86400000;return L.filter(function(x){return Date.parse(x.d)<=cut})}
function renderLfil(){
  var L=D.ledger||[],opts=[[0,"전체"],[30,"30일 지난 신호"],[90,"90일 지난 신호"]];
  $("#lfil").innerHTML=opts.map(function(o){var cut=Date.now()-o[0]*86400000,r=L.filter(function(x){return o[0]===0||Date.parse(x.d)<=cut});var v=r.map(function(x){return x.r}).filter(function(z){return z!=null}),avg=v.length?v.reduce(function(a,b){return a+b},0)/v.length:null,pl=v.length?v.filter(function(z){return z>0}).length/v.length*100:null;
    return '<button class="chip" data-f="'+o[0]+'" aria-pressed="'+(LF===o[0])+'">'+o[1]+' '+r.length+'건'+(v.length?' · 평균 '+pct(avg)+' · 수익 '+pl.toFixed(0)+'%':'')+'</button>'}).join("");
  $("#lfil").querySelectorAll("button").forEach(function(b){b.addEventListener("click",function(){LF=+b.dataset.f;renderLfil();var tb=$("#ledger tbody");tb.innerHTML="";shown=0;more()})});
}
function more(){
  var L=LL(),tb=$("#ledger tbody"),end=Math.min(shown+PAGE,L.length);
  for(var i=shown;i<end;i++){var x=L[i];var tr=document.createElement("tr");
    tr.innerHTML='<td>'+x.no+'</td><td>'+esc(x.n)+'</td><td>'+esc((x.d||"").slice(5))+'</td><td class="r '+cls(x.r)+'">'+pct(x.r)+'</td><td>'+esc(x.st)+'</td>';tb.appendChild(tr)}
  shown=end;$("#more").style.display=shown<L.length?"inline-block":"none";
}
$("#more").addEventListener("click",more);
/* ---- 배우기 ---- */
function renderLearn(){
  if(GD)$("#guide").innerHTML=GD.pages.map(function(p,i){return '<details'+(i===0?' open':'')+'><summary><b>'+esc(p.title)+'</b></summary><p>'+rich(p.body)+'</p></details>'}).join("");
  gloss();
}
function gloss(){
  if(!GL)return;var q=norm($("#gq").value);
  var r=GL.items.filter(function(x){return !q||norm(x.term).indexOf(q)>=0||norm(x.short).indexOf(q)>=0});
  $("#gl").innerHTML=r.map(function(x){return '<details><summary><b>'+esc(x.term)+'</b> <span class="mute">'+esc(x.short)+'</span></summary><p>'+esc(x.easy)+'</p>'+(x.bot?'<p class="mute">🤖 '+esc(x.bot)+'</p>':'')+'</details>'}).join("")||'<p class="mute">찾는 용어가 없어요.</p>';
}
$("#gq").addEventListener("input",gloss);
/* ---- 이미지 카드 ---- */
function wrapText(g,t,x,y,mw,lh){var line="",out=y;for(var i=0;i<t.length;i++){var s=line+t[i];if(g.measureText(s).width>mw&&line){g.fillText(line,x,out);line=t[i];out+=lh}else line=s}if(line){g.fillText(line,x,out);out+=lh}return out}
function saveCanvas(cv,name){
  cv.toBlob(function(b){if(!b)return;var f=new File([b],name,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[f]})&&/Mobi|Android/i.test(navigator.userAgent)){navigator.share({files:[f],title:"레버가치 저점반전 신호"}).catch(function(){})}
    else{var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000)}},"image/png");
}
function baseCard(){var cv=document.createElement("canvas");cv.width=1080;cv.height=1350;var g=cv.getContext("2d");g.fillStyle="#0f766e";g.fillRect(0,0,1080,1350);g.fillStyle="#fff";g.fillRect(40,40,1000,1270);
  g.fillStyle="#0f766e";g.font="bold 34px sans-serif";g.fillText("레버가치 저점반전 신호",80,115);return [cv,g]}
function foot(g){g.fillStyle="#667085";g.font="26px sans-serif";g.fillText("levergachi.github.io · 참고 정보예요, 매수·매도 권유가 아니에요",80,1265)}
function stockCard(x){
  var a=baseCard(),cv=a[0],g=a[1];g.fillStyle="#17202a";g.font="bold 64px sans-serif";g.fillText(x.n,80,230);
  g.font="46px sans-serif";g.fillText(x.l+" "+x.v,80,320);g.fillStyle="#475467";g.font="36px sans-serif";var y=wrapText(g,x.x,80,390,920,50);
  y+=30;x.it.forEach(function(it,i){g.fillStyle=x.ok[i]?"#15803d":"#98a2b3";g.font="bold 44px sans-serif";g.fillText((x.ok[i]?"✔ ":"▫ ")+it[0],80,y+60);g.fillStyle="#475467";g.font="32px sans-serif";g.fillText(it[1]?it[1].slice(0,30):"",110,y+104);y+=130});
  g.fillStyle="#17202a";g.font="bold 40px sans-serif";g.fillText(x.g+" "+(x.s==null?"":x.s.toFixed(1))+"점",80,Math.min(y+70,1210));foot(g);saveCanvas(cv,"levergachi-"+x.t+".png")}
function scoreCard(){
  var p=D.perf,a=baseCard(),cv=a[0],g=a[1];g.fillStyle="#17202a";g.font="bold 64px sans-serif";g.fillText("신호 성적표",80,230);
  g.fillStyle="#667085";g.font="32px sans-serif";g.fillText((p.first_bar||"")+" ~ "+(p.last_bar||"")+" · 신호 "+p.n+"건 · 틀린 신호 포함",80,290);
  var items=[["평균 수익률",pct(p.avg)],["중앙값",pct(p.med)],["수익 중인 신호",(p.plus_pct==null?"-":p.plus_pct.toFixed(0)+"%")],["같은 기간 S&P500",pct(p.spy_avg)]];
  items.forEach(function(it,i){var x=80+(i%2)*480,y=360+Math.floor(i/2)*210;g.fillStyle="#eef2f6";g.fillRect(x,y,440,180);g.fillStyle="#667085";g.font="32px sans-serif";g.fillText(it[0],x+30,y+60);g.fillStyle="#17202a";g.font="bold 64px sans-serif";g.fillText(it[1],x+30,y+140)});
  g.fillStyle="#475467";g.font="34px sans-serif";var y=wrapText(g,"아직 3개월이 지나지 않은 신호가 대부분이에요. 맞은 것도 틀린 것도 그대로 공개해요.",80,860,920,50);foot(g);saveCanvas(cv,"levergachi-score.png")}
/* ---- 등급 분포 · 갱신 시각 ---- */
function renderDist(){
  var el=$("#dist");if(!ST||!D){return}
  var c={S:0,A:0,B:0,C:0,D:0},n=0;ST.items.forEach(function(x){var k=gl(x.g);if(c[k]!=null){c[k]++;n++}});if(!n)return;
  var col={S:"#7c3aed",A:"#0f766e",B:"#b45309",C:"#667085",D:"#98a2b3"};
  el.innerHTML='<h2>오늘의 등급 분포</h2><div class="dist">'+["S","A","B","C","D"].map(function(k){return c[k]?'<i style="width:'+(c[k]/n*100)+'%;background:'+col[k]+'">'+(c[k]/n>.06?k:"")+'</i>':""}).join("")+'</div>'+
   '<p class="mute">'+["S","A","B","C","D"].map(function(k){return k+" "+c[k]}).join(" · ")+' (총 '+n+'종목). S·A등급이 신호 후보예요. 조건이 하나라도 모자라면 A등급이어도 알림이 보류돼요.</p>';
}
function renderStale(){
  var u=(D&&D.updated)||"",m=/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(u);if(!m){$("#upd").textContent="";return}
  var age=(Date.now()-Date.UTC(+m[1],+m[2]-1,+m[3],+m[4]-9,+m[5]))/60000;
  var txt=age<60?Math.max(1,Math.round(age))+"분 전":age<1440?Math.round(age/60)+"시간 전":Math.floor(age/1440)+"일 전";
  $("#upd").textContent="자료 기준 "+u+" ("+txt+")";$("#stale").innerHTML="";
  var kd=new Date(Date.now()+9*3600*1000).getUTCDay();
  if(age>36*60&&kd>=2&&kd<=5)$("#stale").innerHTML='<div class="stale">⚠️ 자료가 '+txt+' 기준이에요. 갱신이 늦어지고 있을 수 있어요. 텔레그램 봇 알림이 더 정확해요.</div>';
}
/* ---- 물림 탈출 계산기 ---- */
var CAL={loss:30,k:1},CALR=[0.5,1,2,3];
function fmtp(v){return v>=100?String(Math.round(v)):(Math.round(v*10)/10).toFixed(1)}
function needUp(x){return x>=100?0:x/(100-x)*100}
function ev(n){LG.track(/^lev/.test(n)?"lev_result":/^tax/.test(n)?"tax_result":"calc_result")}
function calcUrl(){return LG.share.buildUrl("recovery",{loss:CAL.loss,k:CAL.k})}
function renderCalc(){
  if(!$("#mNeed"))return;
  var x=CAL.loss,need=needUp(x),mx=Math.max(x,need),nl=x/(1+CAL.k),nn=needUp(nl),left=Math.round(1000*(100-x)/100);
  if(document.activeElement!==$("#mLoss"))$("#mLoss").value=-x;
  $("#mRange").value=-x;
  $("#mNeed").textContent="+"+fmtp(need)+"%";
  $("#mLossTxt").textContent="-"+x+"%";$("#mNeedTxt").textContent="+"+fmtp(need)+"%";
  var b1=$("#mLossTxt").nextElementSibling,b2=$("#mNeedTxt").nextElementSibling;
  if(b1)b1.style.width=Math.max(4,x/mx*100)+"%";
  if(b2)b2.style.width=Math.max(4,need/mx*100)+"%";
  $("#mStory").innerHTML="1,000만 원이 <b>"+left.toLocaleString("ko-KR")+"만 원</b>이 됐어요. 여기서 본전(1,000만 원)이 되려면 <b>+"+fmtp(need)+"%</b>가 필요해요."+(need-x>=10?" 떨어진 폭(-"+x+"%)보다 올라야 하는 폭이 "+fmtp(need-x)+"%p 더 커요.":"");
  $("#mAvgLoss").textContent="-"+fmtp(nl)+"%";
  $("#mAvgNeed").textContent="+"+fmtp(nn)+"%";
  var txt="내 종목 -"+x+"% → 본전까지 +"+fmtp(need)+"%";
  if($("#mX"))$("#mX").href="https://twitter.com/intent/tweet?text="+encodeURIComponent(txt+" (레버가치 물림 탈출 계산기)")+"&url="+encodeURIComponent(calcUrl());
  if($("#mTh"))$("#mTh").href="https://www.threads.net/intent/post?text="+encodeURIComponent(txt+" "+calcUrl());
  document.querySelectorAll("#mPre .chip").forEach(function(c){c.setAttribute("aria-pressed",+c.dataset.v===x?"true":"false")});
  document.querySelectorAll("#mAvg .chip").forEach(function(c){c.setAttribute("aria-pressed",+c.dataset.k===CAL.k?"true":"false")});
  var pr=$("#mPrincipal"),P=pr?num(pr.value):NaN,ok=isFinite(P)&&P>0&&P<=1e7;
  if($("#mNow"))$("#mNow").textContent=ok?fmtMan(P*(100-x)/100):"—";
  if($("#mPnl"))$("#mPnl").textContent=ok?"−"+fmtMan(P*x/100):"—";
  if($("#mAdd"))$("#mAdd").textContent=ok?fmtMan(P*CAL.k)+" 추가 · 총 "+fmtMan(P*(1+CAL.k)):"원금을 넣으면 금액으로도 보여 드려요";
}
function num(v){var t=String(v==null?"":v).trim().replace(/,/g,"");if(!/^-?\d+(\.\d+)?$/.test(t))return NaN;var n=Number(t);return isFinite(n)?n:NaN}
function fmtMan(v){return (Math.round(v*10)/10).toLocaleString("ko-KR")+"만원"}
function initCalc(){
  if(!$("#mPre"))return;
  $("#mPre").innerHTML=[10,20,30,40,50,70,80].map(function(v){return '<button class="chip" type="button" data-v="'+v+'" aria-pressed="false">-'+v+'%</button>'}).join("");
  $("#mAvg").innerHTML=CALR.map(function(k){return '<button class="chip" type="button" data-k="'+k+'" aria-pressed="false">'+(k===1?"같은 금액":k+"배")+'</button>'}).join("");
  $("#mPre").addEventListener("click",function(e){var b=e.target.closest("[data-v]");if(!b)return;CAL.loss=+b.dataset.v;renderCalc();ev("preset")});
  $("#mAvg").addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b)return;CAL.k=+b.dataset.k;renderCalc();ev("avgbuy")});
  $("#mLoss").addEventListener("input",function(){var v=num(this.value),hint=$("#mHint");if(!isFinite(v)||Math.abs(v)<1||Math.abs(v)>95||Math.round(v)!==v){if(hint)hint.textContent="1~95 사이 정수로 넣어 주세요 (예: -30)";return}if(hint)hint.textContent="";CAL.loss=Math.abs(v);renderCalc();ev("input")});
  if($("#mPrincipal"))$("#mPrincipal").addEventListener("input",function(){renderCalc()});
  $("#mLoss").addEventListener("blur",function(){renderCalc()});
  $("#mRange").addEventListener("input",function(){CAL.loss=Math.abs(+this.value);renderCalc()});
  $("#mLink").addEventListener("click",function(){var u=calcUrl(),ok=false;try{if(navigator.clipboard){navigator.clipboard.writeText(u).catch(function(){});ok=true}else{document.execCommand("copy")}}catch(e){}$("#mLink").textContent=ok?"복사했어요":"길게 눌러 복사: "+u;ev("link")});
  $("#mShare").addEventListener("click",function(){var t="내 종목 -"+CAL.loss+"% → 본전까지 +"+fmtp(needUp(CAL.loss))+"%",u=calcUrl();
    if(navigator.share){navigator.share({title:"레버가치 물림 탈출 계산기",text:t,url:u}).catch(function(){})}else{document.querySelector("#mLink").click()}
    ev("share")});
  $("#mImg").addEventListener("click",function(){calcCard();ev("img")});
  $("#mToday").addEventListener("click",function(){tab("today");window.scrollTo(0,0)});
  $("#goCalc").addEventListener("click",function(){tab("calc",{push:true});window.scrollTo(0,0)});
  renderCalc();
}
function calcCard(){
  var a=baseCard(),cv=a[0],g=a[1],x=CAL.loss,need=needUp(x),nl=x/(1+CAL.k),nn=needUp(nl),left=Math.round(1000*(100-x)/100);
  g.fillStyle="#17202a";g.font="bold 60px sans-serif";g.fillText("물림 탈출 계산기",80,235);
  g.fillStyle="#667085";g.font="34px sans-serif";g.fillText("내 종목이 -"+x+"%일 때, 본전까지는?",80,300);
  g.fillStyle="#475467";g.font="bold 42px sans-serif";g.fillText("지금 내 종목",80,420);
  g.fillStyle="#1d4ed8";g.font="bold 130px sans-serif";g.fillText("-"+x+"%",80,545);
  g.fillStyle="#475467";g.font="bold 42px sans-serif";g.fillText("본전까지 필요",80,635);
  g.fillStyle="#c2410c";g.font="bold 155px sans-serif";g.fillText("+"+fmtp(need)+"%",80,790);
  g.fillStyle="#eef2f6";g.fillRect(80,835,920,200);
  g.fillStyle="#17202a";g.font="bold 38px sans-serif";g.fillText("1,000만 원 → "+left.toLocaleString("ko-KR")+"만 원",110,890);
  g.fillStyle="#17202a";g.font="bold 36px sans-serif";g.fillText("본전(1,000만 원)까지 +"+fmtp(need)+"% 필요",110,945);
  g.fillStyle="#667085";g.font="30px sans-serif";g.fillText("물타기(같은 돈) -"+fmtp(nl)+"% · 본전 +"+fmtp(nn)+"%",110,1000);
  g.fillStyle="#0f766e";g.fillRect(80,1075,920,140);
  g.fillStyle="#fff";g.font="bold 38px sans-serif";g.fillText("내 종목은? levergachi.github.io",110,1130);
  g.font="30px sans-serif";g.fillText("텔레그램 무료 신호 @lever_stock_bot",110,1180);
  g.fillStyle="#667085";g.font="24px sans-serif";g.fillText("참고 정보예요 · 매수·매도 권유가 아니에요",80,1265);saveCanvas(cv,"levergachi-buried-"+x+".png");
}
/* ---- 3배 vs 본주 시뮬레이터 ---- */
var LEV={p:0,term:1,vol:1,splits:1,mu:0.08,fee:0.015,res:null,lj:null};
var LEVPAIRS=[{lev:"SOXL",und:"SMH",L:3},{lev:"TQQQ",und:"QQQ",L:3},{lev:"TECL",und:"XLK",L:3},{lev:"LABU",und:"XBI",L:3}];
function levP(){return LEVPAIRS[LEV.p]}
function levT(){return window.LevMath.TERMS[LEV.term]}
function levV(){return window.LevMath.VOLS[LEV.vol]}
function man(m){var w=Math.round(m*1000);return w.toLocaleString("ko-KR")+"만원"}
function levState(){return levP().lev+","+levT().k+","+levV().k+","+LEV.splits+","+Math.round(LEV.mu*100)+","+Math.round(LEV.fee*10000)}
function levUrl(){return LG.share.buildUrl("lev",{hash:levState()})}
function levHash(){return "#lev="+levState()}
function levPick(sel,v,attr){attr=attr||"v";document.querySelectorAll(sel+" .chip").forEach(function(c){c.setAttribute("aria-pressed",String(c.dataset[attr])===String(v)?"true":"false")})}
function renderLevChips(){
  if(!$("#levPair")||!window.LevMath)return;
  $("#levPair").innerHTML=LEVPAIRS.map(function(p,i){return '<button class="chip" type="button" data-v="'+i+'">'+esc(p.lev)+"↔"+esc(p.und)+'</button>'}).join("");
  $("#levTerm").innerHTML=window.LevMath.TERMS.map(function(t,i){return '<button class="chip" type="button" data-v="'+i+'">'+esc(t.label)+'</button>'}).join("");
  $("#levVol").innerHTML=window.LevMath.VOLS.map(function(v,i){return '<button class="chip" type="button" data-v="'+i+'">'+esc(v.label)+" "+Math.round(v.sigma*100)+"%</button>"}).join("");
  $("#levSplit").innerHTML=window.LevMath.SPLITS.map(function(n){return '<button class="chip" type="button" data-v="'+n+'">'+(n===1?"한 번에":n+"번")+'</button>'}).join("");
  $("#levMu").innerHTML=[-0.10,0,0.08,0.20].map(function(m){return '<button class="chip" type="button" data-v="'+m+'">본주 연 '+(m>0?"+":"")+Math.round(m*100)+"%</button>"}).join("");
}
function renderLev(){
  if(!$("#levBe")||!window.LevMath)return;
  var M=window.LevMath,p=levP(),t=levT(),v=levV();
  var r=M.simulate({L:p.L,muA:LEV.mu,sigma:v.sigma,days:t.days,splits:LEV.splits,fee:LEV.fee});
  LEV.res=r;
  var be=M.breakeven(v.sigma,p.L,LEV.fee);
  $("#levBe").textContent="연 "+(be*100).toFixed(1)+"%";
  $("#levBeSub").textContent="변동성 "+Math.round(v.sigma*100)+"% · 비용 연 "+Math.round(LEV.fee*1000)/10+"% 기준 · 2,400번 중 가운데 값이 본주를 앞서려면";
  $("#levName").textContent=p.lev+" "+p.L+"배";
  $("#levUndName").textContent=p.und+" 본주";
  $("#levMed").textContent=man(r.lev.p50);
  $("#levMed").className="m "+(r.lev.p50>=1?"pos":"neg");
  $("#levUndMed").textContent=man(r.und.p50);
  $("#levUndMed").className="m "+(r.und.p50>=1?"pos":"neg");
  $("#levBand").textContent="하위 10% "+man(r.lev.p10)+" · 상위 10% "+man(r.lev.p90);
  $("#levUndBand").textContent="하위 10% "+man(r.und.p10)+" · 상위 10% "+man(r.und.p90);
  $("#levLose").textContent="약 "+Math.round(r.probLevBelow*100)+"%";
  $("#levLoss").textContent="약 "+Math.round(r.lev.lossProb*100)+"%";
  var dg=r.dragAnnual*100;
  $("#levDrag").textContent=(dg>0?"-":"+")+Math.abs(dg).toFixed(1)+"%p";
  $("#levDrag").className=dg>0?"neg":"pos";
  var gap=r.und.p50>0?(r.lev.p50/r.und.p50-1)*100:0;
  var head=LEV.mu<be?"가정한 본주 연 수익률 "+(LEV.mu>0?"+":"")+Math.round(LEV.mu*100)+"%는 이 문턱보다 낮아요.":"가정한 본주 연 수익률 "+(LEV.mu>0?"+":"")+Math.round(LEV.mu*100)+"%는 이 문턱을 넘어요.";
  var gcls=gap>=0?"pos":"neg";
  LEV.lastSay=head;
  $("#levSay").innerHTML=esc(head)+" 그래서 "+esc(t.label)+" 뒤 "+esc(p.lev)+" 중간값은 "+man(r.lev.p50)+", "+esc(p.und)+"는 "+man(r.und.p50)+"으로 본주보다 <b class=\""+gcls+"\">"+(gap>=0?"+":"" )+gap.toFixed(1)+"%</b> "+(gap>=0?"높게 끝나요.":"낮게 끝나요.");
  levPick("#levPair",LEV.p);levPick("#levTerm",LEV.term);levPick("#levVol",LEV.vol);levPick("#levSplit",LEV.splits);levPick("#levMu",LEV.mu);levPick("#levFee",LEV.fee,"fee");
  var txt=levP().lev+" "+levT().label+" 중간 "+man(r.lev.p50)+" vs "+levP().und+" "+man(r.und.p50)+". 본주 연 "+(be*100).toFixed(1)+"%는 올라야 3배가 이겨요";
  if($("#levX"))$("#levX").href="https://twitter.com/intent/tweet?text="+encodeURIComponent(txt+" (레버가치 3배 비교기)")+"&url="+encodeURIComponent(levUrl());
  if($("#levTh"))$("#levTh").href="https://www.threads.net/intent/post?text="+encodeURIComponent(txt+" "+levUrl());
  $("#levFan").setAttribute("aria-label",p.lev+" 3배와 "+p.und+" 본주에 1,000만원을 넣었을 때 "+t.label+" 뒤 결과 분포");
  drawLevFan();
  renderLevReal();
}
function drawLevFan(){
  var cv=$("#levFan");if(!cv||!LEV.res||!cv.clientWidth)return;
  var fan=LEV.res.fan,t=levT(),n=fan.idx.length,p=levP(),r=LEV.res;
  var dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  var g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);
  var cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue("--mute").trim(),up=cs.getPropertyValue("--up").trim(),br=cs.getPropertyValue("--brand").trim(),ln=cs.getPropertyValue("--line").trim();
  var L0=52,R=6,T=12,B=26;
  var all=fan.lev.p10.concat(fan.lev.p90,[1]);
  var lo=Math.log(Math.max(0.03,Math.min.apply(null,all))),hi=Math.log(Math.max.apply(null,all));
  var pad=(hi-lo)*0.10||0.05;lo-=pad;hi+=pad;
  function X(i){return L0+(w-L0-R)*i/(n-1)}
  function Y(v){return T+(h-T-B)*(1-(Math.log(Math.max(v,0.02))-lo)/(hi-lo))}
  g.font="11px -apple-system,sans-serif";
  [0.25,0.5,1,2,4,8].forEach(function(v){if(v<Math.exp(lo)||v>Math.exp(hi))return;var y=Y(v);g.strokeStyle=ln;g.lineWidth=1;g.beginPath();g.moveTo(L0,y);g.lineTo(w-R,y);g.stroke();g.fillStyle=v===1?br:ink;g.fillText(man(v),2,y+4)});
  g.fillStyle=up;g.globalAlpha=.16;g.beginPath();
  for(var i=0;i<n;i++)g.lineTo(X(i),Y(fan.lev.p90[i]));
  for(i=n-1;i>=0;i--)g.lineTo(X(i),Y(fan.lev.p10[i]));
  g.closePath();g.fill();g.globalAlpha=1;
  g.strokeStyle=br;g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();
  for(i=0;i<n;i++){if(i)g.lineTo(X(i),Y(fan.und.p50[i]));else g.moveTo(X(i),Y(fan.und.p50[i]))}g.stroke();g.setLineDash([]);
  g.strokeStyle=up;g.lineWidth=2.6;g.beginPath();
  for(i=0;i<n;i++){if(i)g.lineTo(X(i),Y(fan.lev.p50[i]));else g.moveTo(X(i),Y(fan.lev.p50[i]))}g.stroke();
  g.fillStyle=ink;g.fillText("시작",L0-2,h-4);g.fillText(t.label+" 뒤",w-R-38,h-4);
}
function renderLevReal(){
  var el=$("#levReal");if(!el)return;
  var p=levP();
  if(!LEV.lj){el.innerHTML='<p class="mute">불러오는 중…</p>';return}
  var row=null;LEV.lj.pairs.forEach(function(x){if(x.lev===p.lev)row=x});
  if(!row){el.innerHTML='<p class="mute">이 쌍은 실제 기록이 아직 없어요.</p>';$("#levRealNote").textContent="";return}
  $("#levRealNote").innerHTML="실제 종가로 본 최근 "+row.days+"거래일("+esc(row.from)+" ~ "+esc(row.to)+") 기록이에요. 날마다 "+row.L+"배로 리셋되는 실제 상품과 그 결과를 나란히 놓았어요.";
  el.innerHTML=
   '<div><b>'+esc(row.lev)+' '+row.L+'배</b> <b class="'+(row.levRet>=0?"pos":"neg")+'">'+(row.levRet>0?"+":"")+row.levRet.toFixed(1)+'%</b> <span class="mute">(변동성 연 '+Math.round(row.levVol)+'%)</span></div>'+
   '<div><b>'+esc(row.und)+' 본주</b> <b class="'+(row.undRet>=0?"pos":"neg")+'">'+(row.undRet>0?"+":"")+row.undRet.toFixed(1)+'%</b> <span class="mute">(변동성 연 '+Math.round(row.undVol)+'%)</span></div>'+
   '<div>본주 수익률의 '+row.L+'배라면 <b>'+row.naive.toFixed(1)+'%</b> · 실제는 그보다 <b class="'+(row.gap>=0?"pos":"neg")+'">'+Math.abs(row.gap).toFixed(1)+'%p '+(row.gap>=0?"높았어요":"낮았어요")+'</b></div>';
}
function levCard(){
  var r=LEV.res;if(!r||!window.LevMath)return;
  var p=levP(),t=levT(),v=levV(),be=window.LevMath.breakeven(v.sigma,p.L,LEV.fee);
  var a=baseCard(),cv=a[0],g=a[1];
  g.fillStyle="#17202a";g.font="bold 54px sans-serif";g.fillText(p.lev+" "+p.L+"배 vs "+p.und+" 본주",80,225);
  g.fillStyle="#667085";g.font="32px sans-serif";g.fillText(t.label+" · 변동성 "+Math.round(v.sigma*100)+"% · 분할 "+LEV.splits+"회 · 1,000만원",80,282);
  g.fillStyle="#475467";g.font="bold 36px sans-serif";g.fillText("2,400번 중 가운데 결과",80,380);
  g.fillStyle="#c2410c";g.font="bold 88px sans-serif";g.fillText(p.lev+" "+man(r.lev.p50),80,486);
  g.fillStyle="#0f766e";g.font="bold 74px sans-serif";g.fillText(p.und+" "+man(r.und.p50),80,584);
  g.fillStyle="#eef2f6";g.fillRect(80,640,920,300);
  g.fillStyle="#17202a";g.font="bold 40px sans-serif";g.fillText("본주가 연 "+(be*100).toFixed(1)+"%는 올라야",110,710);
  g.fillText("3배 가운데 값이 본주를 이겨요",110,762);
  g.fillStyle="#667085";g.font="34px sans-serif";
  g.fillText("3배가 본주보다 낮을 확률 "+Math.round(r.probLevBelow*100)+"%",110,836);
  g.fillText("3배가 원금보다 낮을 확률 "+Math.round(r.lev.lossProb*100)+"%",110,886);
  foot(g);saveCanvas(cv,"levergachi-lev-"+p.lev+".png");
}
function initLev(){
  if(!$("#levPair")||!window.LevMath)return;
  renderLevChips();
  function bind(id,fn){var el=$(id);if(el)el.addEventListener("click",function(e){var b=e.target.closest("[data-v]");if(!b)return;fn(b.dataset.v);renderLev();ev("lev");try{if($("#lev").classList.contains("on")&&!PL.length)history.replaceState(history.state,"",levHash())}catch(x){}})}
  bind("#levPair",function(v){LEV.p=+v});
  bind("#levTerm",function(v){LEV.term=+v});
  bind("#levVol",function(v){LEV.vol=+v});
  bind("#levSplit",function(v){LEV.splits=+v});
  bind("#levMu",function(v){LEV.mu=+v});
  if($("#levFee"))$("#levFee").addEventListener("click",function(e){var b=e.target.closest("[data-fee]");if(!b)return;var f=+b.dataset.fee;if(isFinite(f)&&f>=0)LEV.fee=f;renderLev();ev("lev");try{if($("#lev").classList.contains("on")&&!PL.length)history.replaceState(history.state,"",levHash())}catch(x){}});
  if($("#levImg"))$("#levImg").addEventListener("click",function(){levCard();ev("lev-img")});
  if($("#levShare"))$("#levShare").addEventListener("click",function(){var r=LEV.res,tt=levP().lev+" "+levT().label+" 중간 "+man(r.lev.p50)+" vs "+levP().und+" "+man(r.und.p50);
    if(navigator.share){navigator.share({title:"레버가치 3배 비교기",text:tt,url:levUrl()}).catch(function(){})}else{$("#levLink").click()}ev("lev-share")});
  if($("#levLink"))$("#levLink").addEventListener("click",function(){var u=levUrl(),ok=false;try{if(navigator.clipboard){navigator.clipboard.writeText(u).catch(function(){});ok=true}else{document.execCommand("copy")}}catch(e){}$("#levLink").textContent=ok?"복사했어요":"길게 눌러 복사: "+u;ev("lev-link")});
  if($("#goLev"))$("#goLev").addEventListener("click",function(){tab("lev",{push:true});window.scrollTo(0,0)});
}
/* ---- 연말 양도세·손익통산 계산기 ---- */
var TAX={gain:1000,loss:250,multi:false,res:null,timer:0};
var TAXG=[0,250,500,1000,2000],TAXL=[0,100,250,500,1000];
function taxMan(m){var v=Math.round(m*10)/10;return v.toLocaleString("ko-KR")+"만원"}
function taxShort(m){var v=Math.round(m*10)/10;return v.toLocaleString("ko-KR")+"만"}
function taxWonTxt(w){w=Math.round(w);if(!w)return "0원";if(w>=10000){var m=w/10000;return (Math.abs(m-Math.round(m))<1e-9?Math.round(m):Math.round(m*10)/10).toLocaleString("ko-KR")+"만원"}return w.toLocaleString("ko-KR")+"원"}
function taxHash(){return "#tax="+TAX.gain+","+TAX.loss+","+(TAX.multi?1:0)}
function taxUrl(){return LG.share.buildUrl("tax")}
function renderTaxChips(){
  if(!$("#taxGainPre"))return;
  function chips(list,attr){return list.map(function(v){return '<button class="chip" type="button" data-'+attr+'="'+v+'" aria-pressed="false">'+(v?v.toLocaleString("ko-KR")+"만":"0")+'</button>'}).join("")}
  $("#taxGainPre").innerHTML=chips(TAXG,"g");
  $("#taxLossPre").innerHTML=chips(TAXL,"l");
  $("#taxMulti").innerHTML='<button class="chip" type="button" data-m="0" aria-pressed="true">한 증권사만</button><button class="chip" type="button" data-m="1" aria-pressed="false">여러 증권사 합산</button>';
}
function renderTax(){
  if(!$("#taxSaved")||!window.TaxMath)return;
  var M=window.TaxMath,r=M.compute({gain:TAX.gain,loss:TAX.loss,multiBroker:TAX.multi});
  TAX.res=r;
  if(document.activeElement!==$("#taxGain"))$("#taxGain").value=TAX.gain;
  if(document.activeElement!==$("#taxLoss"))$("#taxLoss").value=TAX.loss;
  document.querySelectorAll("#taxGainPre .chip").forEach(function(c){c.setAttribute("aria-pressed",+c.dataset.g===TAX.gain?"true":"false")});
  document.querySelectorAll("#taxLossPre .chip").forEach(function(c){c.setAttribute("aria-pressed",+c.dataset.l===TAX.loss?"true":"false")});
  document.querySelectorAll("#taxMulti .chip").forEach(function(c){c.setAttribute("aria-pressed",(c.dataset.m==="1")===TAX.multi?"true":"false")});
  var sv=$("#taxSaved");
  sv.textContent=r.savedWon>0?taxWonTxt(r.savedWon):"0원";
  sv.className=r.savedWon>0?"":"zero";
  $("#taxBefore").textContent=taxWonTxt(r.taxBeforeWon);
  $("#taxAfter").textContent=taxWonTxt(r.taxAfterWon);
  $("#taxBeforeSub").textContent=taxShort(r.taxableBeforeMan)+" × 22%";
  $("#taxAfterSub").textContent=taxShort(r.taxableAfterMan)+" × 22%";
  $("#taxOffset").textContent=r.offsetMan>0?"−"+taxMan(r.offsetMan):"0원";
  $("#taxBase").textContent=taxMan(r.taxableAfterMan);
  $("#taxZeroAt").textContent=r.zeroAtLossMan>0?taxMan(r.zeroAtLossMan):"0원";
  var say;
  if(r.mode==="no-tax"){
    say="이익이 기본공제 250만원 이하라 지금 낼 세금은 0원이에요. 손실을 확정해도 줄 세금이 없고, 남는 손실은 내년으로 넘어가지 않아요.";
  }else if(r.mode==="nothing-to-save"){
    say="아직 확정한 손실이 없어요. 정리할 종목이 있다면 연내에 팔아 두는 만큼 세금이 줄어요. 확정 손실 100만원당 22만원이에요.";
  }else if(r.mode==="full"){
    say="이익 "+taxMan(r.gainMan)+" − 손실 "+taxMan(r.offsetMan)+" = "+taxMan(r.netAfterMan)+", 여기서 250만원을 빼면 "+taxMan(r.taxableAfterMan)+"에 22% → "+taxWonTxt(r.taxAfterWon)+". 손실 "+taxMan(r.offsetMan)+"을 연내에 확정하면 세금이 "+taxWonTxt(r.savedWon)+" 줄어요.";
  }else{
    say=(r.lossMan>r.gainMan?"확정 손실이 이익보다 커서 예상세액은 0원이에요. 남는 "+taxMan(r.wastedLossMan)+"은 내년으로 넘어가지 않아요. ":"")+"추가 손실 "+taxMan(r.zeroAtLossMan)+"을 가정하면 예상세액이 0원이에요. 그보다 더 확정해도 세금은 더 줄지 않아요. 매도 권유가 아니에요.";
  }
  $("#taxSay").textContent=say;
  var mn=$("#taxMultiNote");
  if(mn){
    if(TAX.multi){
      var e=M.brokerExample(400,400);
      mn.style.display="block";
      mn.innerHTML="<b>합산 모드예요. ①에 모든 증권사 이익을 더해서 넣으세요.</b><br>250만원 공제는 증권사마다 따로가 아니라 <b>합쳐서 한 번</b>이에요. A증권 +400만, B증권 +400만이면 합산 800만 − 250만 = 550만 × 22% = <b>"+taxWonTxt(e.combinedTaxMan*10000)+"</b>. 증권사별로 공제된다고 보고 세운 계획("+taxWonTxt(e.splitTaxMan*10000)+")보다 <b>"+taxWonTxt(e.extraMan*10000)+" 더</b> 나와요.";
    }else{mn.style.display="none";mn.innerHTML=""}
  }
  var txt="올해 이익 "+taxMan(r.gainMan)+", 손실 "+taxMan(r.lossMan)+" 확정하면 세금 "+taxWonTxt(r.taxBeforeWon)+" → "+taxWonTxt(r.taxAfterWon)+" ("+taxWonTxt(r.savedWon)+" 절세). 12/29까지";
  if($("#taxX"))$("#taxX").href="https://twitter.com/intent/tweet?text="+encodeURIComponent(txt+" (레버가치 연말 양도세 계산기)")+"&url="+encodeURIComponent(taxUrl());
  if($("#taxTh"))$("#taxTh").href="https://www.threads.net/intent/post?text="+encodeURIComponent(txt+" "+taxUrl());
  var sec=$("#tax");
  if(sec&&sec.classList.contains("on")){try{history.replaceState(history.state,"",taxHash())}catch(e){}}
}
function renderTaxDday(){
  if(!window.TaxMath||document.hidden)return;if(CURTAB!=="tax"&&CURTAB!=="today")return;
  var r=window.TaxMath.remain();
  var d=$("#todayTaxD");if(d)d.textContent=r.closed?"마감":"D-"+r.days;
  var v=$("#taxDval");if(!v)return;
  v.textContent=r.label;
  var box=$("#taxd");if(box)box.className="taxd"+(r.closed?" closed":"");
  var c=$("#taxDtime");if(c)c.textContent=r.closed?"마감이 지났어요":window.TaxMath.remainText(r)+" 남음";
  $("#taxDsub").textContent=r.closed
    ? "지금 파는 건 2027년 귀속이 돼요. 신고는 2027년 5월이에요."
    : "미국 12/29(화)장 기준 예시 · 증권사별 결제 마감 시각은 앱 공지를 확인하세요";
}
function taxCard(){
  var r=TAX.res;if(!r)return;
  var d=window.TaxMath.remain();
  var a=baseCard(),cv=a[0],g=a[1];
  g.fillStyle="#17202a";g.font="bold 60px sans-serif";g.fillText("연말 양도세 계산",80,235);
  g.fillStyle="#667085";g.font="32px sans-serif";g.fillText("2026년 귀속 · 미국 12/29(화) 마감 "+(d.closed?"지남":"· "+d.label),80,298);
  g.fillStyle="#475467";g.font="bold 40px sans-serif";g.fillText("그대로 두면 세금",80,415);
  g.fillStyle="#1d4ed8";g.font="bold 104px sans-serif";g.fillText(taxWonTxt(r.taxBeforeWon),80,535);
  g.fillStyle="#475467";g.font="bold 40px sans-serif";g.fillText("연내에 손실 "+taxMan(r.offsetMan)+" 확정하면",80,630);
  g.fillStyle="#0f766e";g.font="bold 104px sans-serif";g.fillText(taxWonTxt(r.taxAfterWon),80,745);
  g.fillStyle="#eef2f6";g.fillRect(80,795,920,255);
  g.fillStyle="#17202a";g.font="bold 46px sans-serif";g.fillText("아끼는 세금 "+taxWonTxt(r.savedWon),110,880);
  g.fillStyle="#667085";g.font="32px sans-serif";g.fillText("이익 "+taxMan(r.gainMan)+" − 손실 "+taxMan(r.offsetMan)+" − 공제 250만원",110,940);
  g.fillText("× 22% (소득세 20% + 지방세 2%)",110,988);
  g.fillStyle="#0f766e";g.fillRect(80,1090,920,120);
  g.fillStyle="#fff";g.font="bold 36px sans-serif";g.fillText("12/29까지 · levergachi.github.io 양도세 계산기",110,1165);
  foot(g);saveCanvas(cv,"levergachi-tax-"+Math.round(r.gainMan)+"-"+Math.round(r.lossMan)+".png");
}
function initTax(){
  if(!$("#taxGain")||!window.TaxMath)return;
  renderTaxChips();
  function bindNum(sel,key){var el=$(sel);if(!el)return;
    el.addEventListener("input",function(){var raw=String(this.value).trim(),v=raw===""?0:num(raw),hint=$("#taxHint");
      if(!isFinite(v)||v<0){if(hint)hint.textContent="0 이상 만원 단위 숫자로 넣어 주세요. 음수(손실 초과)는 지원하지 않아요.";return}
      if(hint)hint.textContent="";TAX[key]=Math.min(1000000,Math.round(v*100)/100);renderTax();ev("tax-input")});
    el.addEventListener("blur",function(){renderTax()})}
  bindNum("#taxGain","gain");bindNum("#taxLoss","loss");
  $("#taxGainPre").addEventListener("click",function(e){var b=e.target.closest("[data-g]");if(!b)return;TAX.gain=+b.dataset.g;renderTax();ev("tax-preset")});
  $("#taxLossPre").addEventListener("click",function(e){var b=e.target.closest("[data-l]");if(!b)return;TAX.loss=+b.dataset.l;renderTax();ev("tax-preset")});
  $("#taxMulti").addEventListener("click",function(e){var b=e.target.closest("[data-m]");if(!b)return;TAX.multi=b.dataset.m==="1";renderTax();ev("tax-multi")});
  if($("#taxImg"))$("#taxImg").addEventListener("click",function(){taxCard();ev("tax-img")});
  if($("#taxShare"))$("#taxShare").addEventListener("click",function(){var r=TAX.res;if(!r)return;
    var t="올해 이익 "+taxMan(r.gainMan)+" · 손실 "+taxMan(r.lossMan)+" 확정 → 세금 "+taxWonTxt(r.taxAfterWon)+" (절세 "+taxWonTxt(r.savedWon)+")";
    if(navigator.share){navigator.share({title:"레버가치 연말 양도세 계산기",text:t,url:taxUrl()}).catch(function(){})}else{$("#taxLink").click()}ev("tax-share")});
  if($("#taxLink"))$("#taxLink").addEventListener("click",function(){var u=taxUrl(),ok=false;try{if(navigator.clipboard){navigator.clipboard.writeText(u).catch(function(){});ok=true}else{document.execCommand("copy")}}catch(e){}$("#taxLink").textContent=ok?"복사했어요":"길게 눌러 복사: "+u;ev("tax-link")});
  if($("#goTax"))$("#goTax").addEventListener("click",function(){tab("tax",{push:true});window.scrollTo(0,0)});
  if($("#taxToLev"))$("#taxToLev").addEventListener("click",function(e){e.preventDefault();tab("lev");window.scrollTo(0,0)});
  renderTax();renderTaxDday();
  if(TAX.timer)clearInterval(TAX.timer);
  TAX.timer=setInterval(renderTaxDday,1000);
}
/* ---- 지연 로드: 필요한 화면에서만 ---- */
var STP=null,PLAYP=null,LEARNP=null,LEVRP=null,LEDGERP=null;
function ensureStocks(){if(ST)return Promise.resolve(ST);if(STP)return STP;
  STP=get("stocks.json").then(function(s){ST=s;search();homeSearch();renderHomeMy();if(CURTAB==="my")renderMy();renderDist();return s},function(e){STP=null;throw e});return STP}
function ensurePlay(){if(PLAYP)return PLAYP.then(renderPlay);
  PLAYP=Promise.allSettled([get("quiz.json").then(function(q){QZ=q}),get("nasdaq.json").then(function(n){NS=n})]).then(function(){renderTodayPlay()});
  renderPlay();return PLAYP.then(renderPlay)}
function ensureLearn(){if(!LEARNP)LEARNP=Promise.allSettled([get("guide.json").then(function(g){GD=g}),get("glossary.json").then(function(g){GL=g})]).then(renderLearn);return LEARNP}
function ensureLevReal(){if(!LEVRP)LEVRP=get("lev.json").then(function(d){LEV.lj=d;renderLevReal()},function(){LEVRP=null;var n=$("#levRealNote");if(n)n.textContent="실제 기록을 불러오지 못했어요."});return LEVRP}
function renderLedger(g){var el=$("#sigled");if(!el||!g||!g.items)return;el.style.display="block";
  var hist=/^https:\/\/github\.com\/levergachi\/levergachi\.github\.io\/commits\//.test(g.history||"")?g.history:LG.links.ledgerHistory;
  el.innerHTML='<h2>📜 신호 원장</h2><p>공개 원장 시작 '+esc(g.start)+' · 전체 '+g.n+'건 (이관 '+g.n_mig+'건 · 공개 '+(g.n-g.n_mig)+'건)</p><p class="mute">'+esc(g.about)+'</p><p><a class="btn ghost" href="signals.json" style="text-decoration:none">원장 원본(signals.json)</a><a class="btn ghost" href="'+esc(hist)+'" target="_blank" rel="noopener noreferrer" style="text-decoration:none">GitHub 변경 이력</a></p>'}
function ensureLedger(){if(G)renderLedger(G);return LEDGERP||Promise.resolve()}
/* ---- 시트(계산 · 더보기) ---- */
var SHEET_FROM=null;
function openSheet(kind,from){
  var sh=$("#lgSheet"),body=$("#lgSheetBody"),title=$("#lgSheetTitle");if(!sh)return;
  SHEET_FROM=from||document.activeElement;
  if(kind==="tools"){title.textContent="내 돈 계산기";body.innerHTML=
    '<button type="button" class="srow" data-go="calc"><i>🕳</i><span><b>물림 탈출</b><small>내 손실률로 본전까지 몇 %</small></span></button>'+
    '<button type="button" class="srow" data-go="lev"><i>⚡</i><span><b>원복·3배 비교</b><small>본주 vs 일간 3배, 같은 가정 2,400번</small></span></button>'+
    '<button type="button" class="srow" data-go="tax"><i>💸</i><span><b>해외주식 양도세</b><small>올해 확정 손익으로 예상세액</small></span></button>'}
  else{title.textContent="더보기";body.innerHTML=
    '<div class="sgrid">'+[["find","🔎","종목 검색"],["market","🌤","시장 한눈에"],["play","🎮","놀이터"],["score","📊","원장·성과 검증"],["learn","📘","배우기"],["start","🚀","가입 방법"]].map(function(x){return '<button type="button" class="stile" data-go="'+x[0]+'"><i>'+x[1]+'</i><b>'+x[2]+'</b></button>'}).join("")+'</div>'+
    '<h3 class="sub3">레버가치 채널</h3><div class="chan">'+
    [["youtube","▶","유튜브"],["instagram","📷","인스타"],["threads","🧵","쓰레드"],["blog","📝","블로그"],["cafe","☕","미주미 카페"],["telegram","✈️","신호봇"],["kakao","💬","카카오 오픈채팅"]].map(function(x){return '<a href="'+LG.links[x[0]]+'" target="_blank" rel="noopener noreferrer"><i>'+x[1]+'</i>'+x[2]+'</a>'}).join("")+'</div>'}
  sh.hidden=false;document.body.classList.add("sheet-open");
  requestAnimationFrame(function(){sh.classList.add("on");var f=body.querySelector("button,a");if(f)f.focus()});
  body.querySelectorAll("[data-go]").forEach(function(b){b.addEventListener("click",function(){var g=b.dataset.go;closeSheet(true);
    if(g==="market"){tab("today",{push:true});openMarket(true)}else{tab(g,{push:true});window.scrollTo(0,0)}
    if(g==="find"){var q=$("#q");if(q)setTimeout(function(){q.focus()},60)}})});
}
function closeSheet(silent){var sh=$("#lgSheet");if(!sh||sh.hidden)return;sh.classList.remove("on");document.body.classList.remove("sheet-open");sh.hidden=true;
  if(!silent&&SHEET_FROM&&SHEET_FROM.focus)try{SHEET_FROM.focus()}catch(e){}}
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var sh=$("#lgSheet");if(sh&&!sh.hidden){closeSheet();e.preventDefault()}}});
(function(){var sc=$("#lgSheetScrim"),cx=$("#lgSheetX");if(sc)sc.addEventListener("click",function(){closeSheet()});if(cx)cx.addEventListener("click",function(){closeSheet()});
  document.querySelectorAll(".mnav [data-action]").forEach(function(b){b.addEventListener("click",function(e){var a=b.dataset.action;
    if(a==="tools"||a==="more"){e.preventDefault();openSheet(a,b)}})})})();
/* ---- 검색 열기 ---- */
(function(){var so=$("#searchOpen");if(so)so.addEventListener("click",function(){var hq=$("#hq");if(CURTAB==="today"&&hq){window.scrollTo(0,0);hq.focus();return}tab("find",{push:true});window.scrollTo(0,0);ensureStocks();var q=$("#q");if(q)q.focus()})})();
(function(){var q=$("#q");if(!q)return;var comp=false;q.addEventListener("compositionstart",function(){comp=true});q.addEventListener("compositionend",function(){comp=false;ensureStocks().then(search)});
  q.addEventListener("input",function(){if(!comp)ensureStocks().then(search)});q.addEventListener("focus",function(){ensureStocks()})})();
/* ---- 레이더 버튼 ---- */
(function(){var t=$("#radarToggle"),h=$("#hsSig");if(t)t.addEventListener("click",toggleFull);if(h)h.addEventListener("click",function(){if(!FULLN)toggleFull();else{var f=$("#radarFull");if(f)f.scrollIntoView({block:"start",behavior:REDUCE?"auto":"smooth"})}})})();
/* ---- 시장 한눈에: 보일 때 히트맵·뉴스·일정 로드 ---- */
var MKT_OPEN=false;
function openMarket(scroll){var mh=$("#marketHome");if(!mh)return;
  if(!MKT_OPEN){MKT_OPEN=true;ensureStocks().then(renderDist).catch(function(){});["heat","news","cal"].forEach(function(n){LG.loadModule(n).catch(function(){})})}
  if(scroll)mh.scrollIntoView({block:"start",behavior:REDUCE?"auto":"smooth"})}
var MKT_WATCH=false;
function watchMarket(){if(MKT_WATCH)return;MKT_WATCH=true;var mh=$("#marketHome");if(!mh)return;
  if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){openMarket(false);io.disconnect()}})},{rootMargin:"300px 0px"});io.observe(mh)}
  else openMarket(false)}
/* ---- 개미시티: 한 번 눌러 입장. PC(1000px+)만 분할 화면, 실패하면 같은 탭 ---- */
(function(){var a=$("#wbOpen");if(!a)return;
  a.addEventListener("click",function(e){
    try{sessionStorage.setItem("lg_ret1",JSON.stringify({tab:CURTAB,y:Math.round(scrollY)}))}catch(x){}
    if(window.innerWidth<1000||e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
    e.preventDefault();var href=a.href;
    LG.loadModule("embed").then(function(){if(window.__wbEmbed&&window.__wbEmbed.open)window.__wbEmbed.open();else location.assign(href)},function(){location.assign(href)})});
  document.querySelectorAll(".mnav [data-action=city],#mainTabs [data-action=city]").forEach(function(b){b.addEventListener("click",function(e){if(window.innerWidth>=1000){e.preventDefault();a.click()}})});
  var MSG={cityTopic:"오늘의 토론 주제는 광장 토론장에서 바로 볼 수 있어요.",cityRank:"이번 주 XP 랭킹은 게임 안 🏆에서 확인해요.",cityChat:"광장 대화는 입장하면 바로 보여요. 이 페이지는 대화 원문을 받아 오지 않아요."};
  ["cityTopic","cityRank","cityChat"].forEach(function(id){var b=$("#"+id);if(b)b.addEventListener("click",function(){
    document.querySelectorAll(".citytabs button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});
    var body=$("#cityBody");if(body)body.textContent=MSG[id]})});
})();
/* ---- 미주미에서 이어보기 ---- */
var CONTENT=null;
function cafeUrlOk(u){try{var x=new URL(u);return x.protocol==="https:"&&x.hostname==="cafe.naver.com"&&!x.port&&!x.username&&/^\/likeusstock(\/|$)/.test(x.pathname)}catch(e){return false}}
function renderCafe(rt){
  var box=$("#cafeBox");if(!box)return;var fromCafe=(rt.entry&&rt.entry.src==="naver_cafe")||rt.view==="cafe";
  if(!fromCafe&&!rt.post){box.hidden=true;return}
  box.hidden=false;
  var post=CONTENT&&rt.post&&Object.prototype.hasOwnProperty.call(CONTENT.posts||{},rt.post)?CONTENT.posts[rt.post]:null;
  var url=post&&post.url&&cafeUrlOk(post.url)?post.url:null;
  var x=null;if(rt.ticker&&D){x=(D.signals||[]).concat(D.hold||[],D.near||[]).filter(function(y){return y.t===rt.ticker})[0]||null}
  var h='<div class="cafehd"><span class="cafebadge">☕ 미주미에서 이어보기</span>'+(post&&post.date?'<small>글 '+esc(post.date.slice(5).replace("-","/"))+' · 지금 자료 '+esc(asOfText())+'</small>':'<small>지금 자료 '+esc(asOfText())+'</small>')+'</div>';
  if(post&&post.title)h+='<h2>'+esc(post.title)+'</h2>';
  if(x){var L=lane(x),lab=L==="hold"?"알림 보류":L==="sig"?"신호 구간":"문턱";
    h+='<div class="cafex"><b>'+esc(x.n)+' · '+esc(x.g)+' · '+lab+'</b><p>'+esc(x.x||x.v||"")+'</p>'+(L==="hold"?'<p class="mute">왜 보류됐나요? 네 조건을 통과해도 최근 흐름이 꺾여 있으면 봇이 알림을 잠시 멈춰요. 그날과 지금 상태가 다를 수 있어요.</p>':'')+'<button type="button" class="btn ghost" id="cafeCond">조건 펼치기</button></div>'}
  else if(rt.ticker&&D)h+='<p class="mute">'+esc(rt.ticker)+' — 현재 조회 대상에서 찾지 못했어요.</p>';
  h+='<div class="cafeact"><button type="button" class="btn" id="cafeCopy">댓글용 요약 복사</button>'+
    (url?'<a class="btn ghost" id="cafeRead2" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">이 글의 댓글로 돌아가기</a>':'<a class="btn ghost" id="cafeRead2" href="'+LG.links.cafe+'" target="_blank" rel="noopener noreferrer">미주미 글 둘러보기</a>')+
    '<a class="btn ghost" id="cafeJoinB" href="'+LG.links.cafe+'" target="_blank" rel="noopener noreferrer">미주미 홈에서 가입하기</a></div><p class="mute" id="cafeMsg" role="status"></p>';
  box.innerHTML=h;
  var cc=$("#cafeCond");if(cc)cc.addEventListener("click",function(){openStock(x.t)});
  $("#cafeCopy").addEventListener("click",function(){
    var t=x?(x.n+" — "+(lane(x)==="hold"?"조건 통과, 알림 보류":x.v||"")+". "+(x.x||"")+" (레버가치 레이더 "+asOfText()+")"):"−"+CAL.loss+"%라면 본전까지 +"+fmtp(needUp(CAL.loss))+"%가 필요해요. 수수료·세금·환율 제외.";
    copyText(t).then(function(){$("#cafeMsg").textContent="복사했어요. 금액·보유 목록은 넣지 않았어요."},function(){$("#cafeMsg").textContent="복사가 막혔어요. 길게 눌러 복사: "+t})});
}
function copyText(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);return Promise.reject(new Error("no clipboard"))}
/* ---- 라우트 적용 (한 번) ---- */
/* 문서 로드가 끝나기 전에 해시를 쓰면 브라우저가 그 섹션으로 스크롤한다 → 로드 뒤에 정리 */
function afterLoad(fn){if(document.readyState==="complete")fn();else window.addEventListener("load",function(){setTimeout(fn,0)},{once:true})}
function applyRoute(rt){
  var stocksRoute=rt.kind==="stocks"||rt.kind==="import"||(rt.view==="stock"&&rt.ticker);
  if(rt.calc){if(rt.calc.loss)CAL.loss=rt.calc.loss;if(rt.calc.k)CAL.k=rt.calc.k;renderCalc()}
  if(rt.kind==="lev"&&rt.lev){var a=rt.lev,k;
    for(k=0;k<LEVPAIRS.length;k++)if(LEVPAIRS[k].lev===a[0])LEV.p=k;
    for(k=0;k<window.LevMath.TERMS.length;k++)if(window.LevMath.TERMS[k].k===a[1])LEV.term=k;
    for(k=0;k<window.LevMath.VOLS.length;k++)if(window.LevMath.VOLS[k].k===a[2])LEV.vol=k;
    if(window.LevMath.SPLITS.indexOf(+a[3])>=0)LEV.splits=+a[3];
    var mu=num(a[4]||"");if(isFinite(mu)&&mu>=-90&&mu<=200)LEV.mu=mu/100;
    var fee=num(a[5]||"");LEV.fee=isFinite(fee)&&fee>=0&&fee<=1000?fee/10000:0.015}
  if(rt.kind==="tax"&&rt.tax){var g=num(rt.tax[0]),l=num(rt.tax[1]);if(isFinite(g)&&g>=0)TAX.gain=Math.min(1000000,g);if(isFinite(l)&&l>=0)TAX.loss=Math.min(1000000,l);TAX.multi=rt.tax[2]==="1"}
  /* 첫 정규화는 replace: 민감한 입력·UTM을 주소창에서 지운다 */
  HASHKEEP=true;tab(rt.tab,{write:false});HASHKEEP=false;
  if(!stocksRoute)afterLoad(function(){try{history.replaceState({lg:1,tab:rt.tab},"",location.pathname+(rt.tab==="today"?"":"#"+rt.tab))}catch(e){}});
  if(rt.view==="city"){var cp=$("#cityPreview");if(cp){cp.classList.add("focus");$("#today").insertBefore(cp,$("#today").firstChild);setTimeout(function(){cp.scrollIntoView({block:"center",behavior:"auto"});var w=$("#wbOpen");if(w)w.focus()},80)}}
  if(rt.view==="market")setTimeout(function(){openMarket(true)},120);
  if(rt.view==="radar"&&!rt.ticker)setTimeout(function(){var s=$("#sigs");if(s)s.scrollIntoView({block:"start"})},60);
  if(stocksRoute){
    var base=rt.kind==="import"?"my":"find";
    try{history.replaceState({lg:1,tab:base},"",location.pathname)}catch(e){}
    ensureStocks().then(function(){
      if(rt.kind==="import"){IMP=(rt.list||[]).filter(function(t){return findS(t)&&MEM.my.indexOf(t)<0}).slice(0,60);tab("my",{write:false});renderMy();return}
      var list=rt.kind==="stocks"?(rt.list||[]).filter(function(t){return findS(t)}):[rt.ticker];
      if(rt.kind==="view"){if(!findS(rt.ticker)){notFound(rt.ticker);return}}
      if(!list.length)return;
      PL=list.slice(0,4);try{history.pushState({lg:1,pl:PL.slice()},"","#s="+PL.join(","))}catch(e){}renderPanel();LG.track("stock_open");
    },function(){var p=$("#res");if(p)p.innerHTML='<li class="nf">종목 목록을 불러오지 못했어요. <button type="button" class="btn ghost" onclick="location.reload()">다시 시도</button></li>'});
  }
}
/* ---- 첫 자료: data·signals 병렬, 먼저 온 쪽부터 독립 렌더 ---- */
var DSEQ=0;
function loadMain(force){
  var seq=++DSEQ,sg=$("#sigs");if(sg&&!D)sg.setAttribute("aria-busy","true");
  var slow=setTimeout(function(){if(!D)$("#radarAsOf").textContent="기준 시각을 확인하고 있어요"},1500);
  var pd=get("data.json",{force:force}).then(function(d){
    if(seq!==DSEQ)return;if(D&&D.updated&&d.updated&&d.updated<D.updated)return;
    D=d;clearTimeout(slow);renderToday();requestAnimationFrame(watchMarket);renderStale();renderDist();renderPerf();renderCafe(LG.route);
    if(window.__lgPlusQueued!==true){window.__lgPlusQueued=true;idle(function(){ensureStocks().then(function(){LG.loadModule("plus").catch(function(){})},function(){})})}
  },function(){clearTimeout(slow);if(!D){DFAIL=true;renderRadar();
    ["#weather","#near","#perf"].forEach(function(s){var e=$(s);if(e)e.innerHTML='<p class="mute">자료를 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.</p>'})}});
  var pg=get("signals.json",{force:force}).then(function(g){if(seq!==DSEQ)return;G=g;renderLedger(g);if(D)renderToday();else renderRadar()},function(){if(G===undefined)G=null;if(D)renderToday();else renderRadar()});
  LEDGERP=pg;
  return Promise.allSettled([pd,pg]).then(function(){var sg2=$("#sigs");if(sg2)sg2.setAttribute("aria-busy","false")});
}
function idle(fn){if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:2500});else setTimeout(fn,1200)}
/* ---- 갱신: 보이는 동안 5분, 06:10~06:30 KST는 1분 ---- */
var REFRESH=0;
function schedule(){clearTimeout(REFRESH);if(document.hidden)return;
  var k=new Date(Date.now()+9*3600000),mins=k.getUTCHours()*60+k.getUTCMinutes(),ms=(mins>=370&&mins<=390)?60000+Math.random()*8000:300000;
  REFRESH=setTimeout(function(){loadMain(true).then(schedule)},ms)}
document.addEventListener("visibilitychange",function(){if(document.hidden){clearTimeout(REFRESH);return}if(Date.now()-LG.lastOk("data.json")>60000)loadMain(true).then(schedule);else schedule()});
window.addEventListener("pageshow",function(e){if(e.persisted&&Date.now()-LG.lastOk("data.json")>60000)loadMain(true).then(schedule)});
window.addEventListener("popstate",function(e){var st=e.state;if(st&&st.tab&&!st.pl){tab(st.tab,{write:false})}else if(!st){var h=(location.hash||"").slice(1);if(LG.TABS.indexOf(h)>=0)tab(h,{write:false})}});
/* 페이지 안 해시 링크(#start, #lev=… 등): 라우터로 한 번 처리 */
var LASTHASH=location.hash;
window.addEventListener("hashchange",function(){if(location.hash===LASTHASH)return;LASTHASH=location.hash;var rt=LG.parseRoute(location);if(rt.kind==="default")return;applyRoute(rt);window.scrollTo(0,0)});
/* ---- 시작 ---- */
renderPanel();
renderHomeMy();
initCalc();
initLev();
initTax();
(function(){var t=$("#todayplay");if(t&&!QZ)renderTodayPlay()})();
LG.getJSON("lg/content.json").then(function(c){if(c&&c.version===1&&c.posts&&typeof c.posts==="object"){CONTENT=c;renderCafe(LG.route)}}).catch(function(){});
applyRoute(LG.route);
renderCafe(LG.route);
loadMain(false).then(schedule);
if(MEM.my.length)ensureStocks().catch(function(){});
/* 미정산 예측이 있으면 첫 유휴 때 한 번 정산 */
if((MEM.preds||[]).some(function(p){return !p.res}))idle(function(){get("nasdaq.json").then(function(n){NS=n;renderPred()}).catch(function(){})});
window.__lg={tab:tab,openStock:openStock,route:LG.route,state:function(){return {D:!!D,G:G===undefined?"pending":G===null?"fail":"ok",ST:!!ST,tab:CURTAB,PL:PL.slice()}}};

})();
