/* ===================== Race Engineer 25 · Análisis de vueltas (app Android) ===================== */
(function(){
if(!window.RE)return;
const GT={0:0,2:1,13:2,3:3,29:4,30:5,27:6,5:7,4:8,6:9,17:10,7:11,10:12,9:13,26:14,11:15,20:16,12:17,15:18,19:19,16:20,31:21,32:22,14:23,39:11,40:10,41:14};
const J=s=>{try{return JSON.parse(s)}catch(e){return null}};
const STN=s=>s>=1&&s<=4?"Práctica":s>=5&&s<=14?"Clasif.":s>=15&&s<=17?"Carrera":s==18?"Contrarreloj":"—";
const trN=t=>GT[t]!=null?CN[GT[t]][0]:"Circuito "+t;
const STEP=5,TC={};
let AN={track:null,a:null,b:null,mode:"delta",zoom:null,cur:null,rot:0,sp:1,rt:0,playing:false,follow:true,fz:70,cw:400,cfull:false};

/* ---------- datos ---------- */
function allLaps(){return(J(RE.laps("0"))||[]).filter(l=>l.tr&&l.ms>0)}
function trace(id){if(TC[id])return TC[id];const r=J(RE.trace(id));if(!r||!r.d||r.d.length<20)return null;
 const n=r.d.length,keep=[];let last=-1;for(let i=0;i<n;i++){if(r.d[i]>=0&&r.d[i]>last){keep.push(i);last=r.d[i]}}if(keep.length<20)return null;
 const C=k=>r[k]?keep.map(i=>r[k][i]):null,o={d:C("d"),v:C("v"),t:C("t"),b:C("b"),g:C("g"),x:C("x"),z:C("z"),m:C("m"),s:C("s"),e:C("e"),r:C("r")};
 // tiempo en la vuelta: del juego si existe, si no integrado desde la velocidad
 if(!o.m||o.m[o.m.length-1]<=o.m[0]){o.m=[0];for(let i=1;i<o.d.length;i++){const v=Math.max(20,(o.v[i]+o.v[i-1])/2)/3.6;o.m.push(o.m[i-1]+(o.d[i]-o.d[i-1])/v*1000)}}
 return TC[id]=o}
function resample(tr,len){const N=Math.floor(len/STEP)+1,out={d:[],t:[],v:[],th:[],br:[],g:[],x:[],z:[],st:[],e:[]};let j=0;
 for(let k=0;k<N;k++){const D=k*STEP;while(j<tr.d.length-2&&tr.d[j+1]<D)j++;const d0=tr.d[j],d1=tr.d[j+1]??d0,f=d1>d0?Math.max(j==0?-3:0,Math.min(1,(D-d0)/(d1-d0))):0,L=(a)=>a?a[j]+(a[j+1]??a[j])*0+((a[j+1]??a[j])-a[j])*f:0;
  out.d.push(D);out.t.push(L(tr.m));out.v.push(L(tr.v));out.th.push(L(tr.t));out.br.push(L(tr.b));out.g.push(f<.5?tr.g[j]:(tr.g[j+1]??tr.g[j]));out.x.push(L(tr.x)/10);out.z.push(L(tr.z)/10);out.st.push(L(tr.s));out.e.push(tr.e&&tr.e[j]>=0?L(tr.e):-1)}
 /* antes de la primera muestra el tiempo se estima con la velocidad (la vuelta empieza en 0 en la línea) */
 for(let k=0;k<N&&out.d[k]<tr.d[0];k++)out.t[k]=Math.max(0,tr.m[0]-(tr.d[0]-out.d[k])/Math.max(1,(tr.v[0]||1)/3.6)*1000);
 out.hasE=out.e.some(v=>v>=0);return out}
function corners(track,len,R){const i=GT[track];if(i==null||!CIRD[i])return[];const d=CIRD[i],P=[];for(let k=0;k<d.p.length;k+=2)P.push([d.p[k],d.p[k+1]]);
 const cum=[0];for(let k=1;k<P.length;k++)cum.push(cum[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));const tot=cum[cum.length-1]+Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1]);
 const base=d.c.map((c,k)=>({n:k+1,d:cum[c[2]]/tot*len}));if(!R||!R.x||R.x.length<50)return base;
 /* ajuste del dibujo del circuito sobre la trayectoria real (traslación, giro, escala y posible espejo, refinado por puntos más cercanos):
    así cada curva cae donde realmente pasó el auto y no en una proporción del dibujo */
 try{const N=R.x.length,W=[];for(let i=0;i<N;i++)W.push([R.x[i],R.z[i]]);const M=P.length,fr=P.map((_,k)=>cum[k]/tot);
  const fit=(pairs,mir)=>{let mx=0,my=0,wx=0,wy=0;const n=pairs.length;pairs.forEach(([a,b])=>{const ax=a[0],ay=mir?-a[1]:a[1];mx+=ax;my+=ay;wx+=b[0];wy+=b[1]});mx/=n;my/=n;wx/=n;wy/=n;
   let sxx=0,sxy=0,ss=0;pairs.forEach(([a,b])=>{const ax=a[0]-mx,ay=(mir?-a[1]:a[1])-my,bx=b[0]-wx,by=b[1]-wy;sxx+=ax*bx+ay*by;sxy+=ax*by-ay*bx;ss+=ax*ax+ay*ay});
   const th=Math.atan2(sxy,sxx),sc=Math.hypot(sxx,sxy)/(ss||1),c=Math.cos(th),si=Math.sin(th);
   return q=>{const ax=q[0]-mx,ay=(mir?-q[1]:q[1])-my;return[wx+sc*(ax*c-ay*si),wy+sc*(ax*si+ay*c)]}};
  const near=(q,j0,win)=>{let bj=j0,bd=1e18;for(let o=-win;o<=win;o++){const j=((j0+o)%N+N)%N,dx=W[j][0]-q[0],dy=W[j][1]-q[1],dd=dx*dx+dy*dy;if(dd<bd){bd=dd;bj=j}}return[bj,bd]};
  let best=null;for(const mir of [false,true]){let idx=fr.map(f=>Math.min(N-1,Math.round(f*(N-1)))),T=null,err=0;
   for(let it=0;it<8;it++){T=fit(P.map((q,k)=>[q,W[idx[k]]]),mir);err=0;idx=P.map((q,k)=>{const[j,dd]=near(T(q),idx[k],Math.round(N*(it<3?.08:.03)));err+=dd;return j})}
   if(!best||err<best.err)best={err,T,idx}}
  const rms=Math.sqrt(best.err/M);if(rms>40)return base;
  return d.c.map((c,k)=>{const j0=best.idx[c[2]],[j]=near(best.T(P[c[2]]),j0,Math.round(N*.02));return{n:k+1,d:R.d[j]}})}catch(e){return base}}
const at=(R,D)=>Math.max(0,Math.min(R.d.length-1,Math.round(D/STEP)));

/* ---------- análisis ---------- */
function brakeZones(R){const Z=[];let i=0;const n=R.d.length;
 while(i<n){if(R.br[i]>=20&&(i==0||R.br[i-1]<20)){let s=i;let quiet=true;for(let k=Math.max(0,i-8);k<i;k++)if(R.br[k]>=20)quiet=false;
   if(quiet){let e=i,mx=0;while(e<n-1&&!(R.br[e]<5&&R.br[Math.min(n-1,e+1)]<5)){mx=Math.max(mx,R.br[e]);e++}
    let mi=e,mv=R.v[e];for(let k=e;k<Math.min(n,e+60);k++){if(R.v[k]<mv){mv=R.v[k];mi=k}if(R.th[k]>60&&k>e+3)break}
    let full=mi;while(full<n-1&&R.th[full]<90)full++;Z.push({s,e,mx,mi,mv,full,vin:R.v[s]});i=e}}i++}
 return Z}
function analyze(A,B,len,track){const C=AN.C&&AN.A===A?AN.C:corners(track,len,A),Z=brakeZones(A);const out=[];
 Z.forEach((z,k)=>{const D=A.d[z.s],c=C.reduce((b,c)=>!b||Math.abs(c.d-A.d[z.mi])<Math.abs(b.d-A.d[z.mi])?c:b,null),cn=c&&Math.abs(c.d-A.d[z.mi])<len*.04?c.n:null;
  const r={k:k+1,cn,d:D,vin:z.vin,mv:z.mv,mx:z.mx,full:A.d[z.full]};
  if(B){const zb=brakeZones(B).filter(q=>Math.abs(B.d[q.s]-D)<70).sort((p,q)=>Math.abs(B.d[p.s]-D)-Math.abs(B.d[q.s]-D))[0];if(zb){r.bd=B.d[zb.s]-D;r.bmv=zb.mv;r.bfull=B.d[zb.full]-A.d[z.full];
   const i0=Math.max(0,z.s-20),i1=Math.min(A.d.length-1,z.full+20);r.dt=((A.t[i1]-B.t[i1])-(A.t[i0]-B.t[i0]))/1000}}
  out.push(r)});return out}
function tips(rows){return rows.filter(r=>r.dt!=null&&r.dt>.04).sort((a,b)=>b.dt-a.dt).slice(0,3).map(r=>{const w=[];const nm=r.cn?`curva ${r.cn}`:`la frenada ${r.k}`;
 if(r.bd!=null&&r.bd>8)w.push(`frenás ${Math.round(r.bd)} m antes que en la referencia`);if(r.bd!=null&&r.bd<-8)w.push(`frenás ${Math.round(-r.bd)} m más tarde y probablemente te pasás`);
 if(r.bmv!=null&&r.mv<r.bmv-3)w.push(`llevás ${Math.round(r.bmv-r.mv)} km/h menos de velocidad mínima`);if(r.bfull!=null&&r.bfull>10)w.push(`volvés a acelerar a fondo ${Math.round(r.bfull)} m más tarde`);
 if(!w.length)w.push("la diferencia está en la trazada o en la salida");return`<li><b>${nm[0].toUpperCase()+nm.slice(1)}</b>: perdés <b class="bad">${r.dt.toFixed(2)} s</b>. ${w.join(", ")}.</li>`})}

/* ---------- interfaz ---------- */
R.lap=function(){M.innerHTML=`<h2>Análisis de Vueltas</h2><p class="sub">Compará tus vueltas grabadas: velocidad, pedales, marchas, trazada y dónde ganás o perdés tiempo.</p><div id="anx"></div>`;anRender()};
function anRender(){const L=allLaps(),o=$("#anx");if(!L.length){o.innerHTML=`<div class="card">Todavía no hay vueltas con telemetría. Conectá el juego en <a href="#" onclick="go('live');return false">Conexión al Juego</a> y completá al menos una vuelta.</div>`;return}
 const tracks=[...new Set(L.map(l=>l.track))];if(!tracks.includes(AN.track))AN.track=L[L.length-1].track;
 const TL=L.filter(l=>l.track==AN.track).reverse(),valid=TL.filter(l=>!l.inv&&l.type=="fly").sort((a,b)=>a.ms-b.ms);
 if(!TL.find(l=>l.id==AN.a))AN.a=TL[0].id;if(AN.b!==""&&!TL.find(l=>l.id==AN.b)){const bb=valid.find(l=>l.id!=AN.a);AN.b=bb?bb.id:""}
 const lab=l=>`${new Date(l.ts).toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit"})} · ${STN(l.stype)} · V${l.lap} · ${fmtT(l.ms)}${l.inv?" ✕":""}${l.type!="fly"?" ("+(l.type=="out"?"salida":l.type=="in"?"entrada":"boxes")+")":""}${valid[0]&&l.id==valid[0].id?" ★":""}`;
 const la=TL.find(l=>l.id==AN.a),lb=TL.find(l=>l.id==AN.b);const len=la.tlen||lb&&lb.tlen||Math.max(...trace(la.id)?.d||[5000]);
 const ta=trace(la.id),tb=lb&&trace(lb.id);if(!ta){o.innerHTML=`<div class="card">No se pudo leer el trazado de esa vuelta.</div>`;return}
 const A=resample(ta,len),B=tb?resample(tb,len):null;AN.A=A;AN.B=B;AN.TA=ta;AN.TB=tb;AN.ers=A.hasE&&la.stype!=18;AN.la=la;AN.lb=lb;AN.len=len;AN.C=corners(AN.track,len,A);
 const sec=(l,R)=>l.s1&&l.s2?[0,l.s1,l.s1+l.s2,l.ms]:null,sa=sec(la),sb=lb&&sec(lb);
 const dz=s=>{const ms=[0,la.s1,la.s1+la.s2,la.ms];const f=t=>{let k=A.t.findIndex(x=>x>=t);return k<0?len:A.d[k]};return[f(ms[s]),f(ms[s+1])]};
 const rows=analyze(A,B,len,AN.track),tp=B?tips(rows):[];
 o.innerHTML=`<div class="card g"><div><label>Circuito</label><select onchange="AN_set('track',+this.value)">${tracks.map(t=>`<option value="${t}"${t==AN.track?" selected":""}>${trN(t)}</option>`).join("")}</select></div>
 <div><label><span style="color:var(--r)">■</span> Vuelta analizada</label><select onchange="AN_set('a',this.value)">${TL.map(l=>`<option value="${l.id}"${l.id==AN.a?" selected":""}>${lab(l)}</option>`).join("")}</select></div>
 <div><label><span style="color:#cfcfd6">■</span> Referencia</label><select onchange="AN_set('b',this.value)"><option value="">Sin referencia</option>${TL.filter(l=>l.id!=AN.a).map(l=>`<option value="${l.id}"${l.id==AN.b?" selected":""}>${lab(l)}</option>`).join("")}</select></div></div>
 <div class="gst ansum"><div><b class="mono">${fmtT(la.ms)}</b><span>vuelta analizada</span></div><div><b class="mono">${lb?fmtT(lb.ms):"—"}</b><span>referencia</span></div><div><b class="mono ${lb?(la.ms<=lb.ms?"ok":"bad"):""}">${lb?(la.ms<=lb.ms?"−":"+")+(Math.abs(la.ms-lb.ms)/1000).toFixed(3):"—"}</b><span>diferencia</span></div>
 ${[0,1,2].map(k=>`<div><b class="mono">${sa?fmtT(sa[k+1]-sa[k]):"—"}</b><span>S${k+1}${sb&&sa?` <em class="${(sa[k+1]-sa[k])<=(sb[k+1]-sb[k])?"ok":"bad"}">${((sa[k+1]-sa[k])-(sb[k+1]-sb[k]))>0?"+":"−"}${(Math.abs((sa[k+1]-sa[k])-(sb[k+1]-sb[k]))/1000).toFixed(3)}</em>`:""}</span></div>`).join("")}</div>
 <div class="anzm">${[["Vuelta",null],...(sa?[["S1",dz(0)],["S2",dz(1)],["S3",dz(2)]]:[])].map(([n,z])=>`<button class="${JSON.stringify(z)==JSON.stringify(AN.zoom)?"on":""}" onclick='AN_set("zoom",${JSON.stringify(z)})'>${n}</button>`).join("")}<span class="anmd">${[["delta","Diferencia"],["speed","Velocidad"],["gear","Marcha"]].filter(m=>B||m[0]!="delta").map(m=>`<button class="${AN.mode==m[0]?"on":""}" onclick="AN_set('mode','${m[0]}')">${m[1]}</button>`).join("")}<button onclick="AN_set('rot',(AN.rot+90)%360)" title="Girar mapa">⟳</button></span></div>
 <div class="ang"><div class="card anmap"><div class="rpc"><button id="rpb" class="btn sm" onclick="RP_toggle()">${AN.playing?"❚❚ Pausa":"▶ Reproducir"}</button>${[.5,1,2,4].map(x=>`<button class="rps rpsp${AN.sp==x?" on":""}" onclick="AN.sp=${x};document.querySelectorAll('.rpsp').forEach(b=>b.classList.toggle('on',b.textContent=='${x}x'))">${x}x</button>`).join("")}<button class="rps${AN.follow?" on":""}" onclick="AN.follow=!AN.follow;anRender()" title="Cámara que sigue al auto">🎥 Seguir</button>${AN.follow?`<button class="rps" onclick="AN.fz=Math.max(25,(AN.fz||70)/1.4);RP_frame()">＋</button><button class="rps" onclick="AN.fz=Math.min(900,(AN.fz||70)*1.4);RP_frame()">－</button>`:""}${window.ENG?ENG.chips():""}<span id="rpt" class="mono rpt">0.000</span></div>
 <input type="range" id="rpr" class="rr" min="0" max="${Math.round(A.t[A.t.length-1])}" value="${Math.round(AN.rt||0)}" style="--p:0%" oninput="AN.rt=+this.value;RP_frame()">
 <div id="anm"></div><div id="edbw"></div><div class="anleg">${AN.mode=="delta"&&B?'<span><i style="background:#35e06b"></i>ganás tiempo</span><span><i style="background:#ff3b30"></i>perdés tiempo</span><span><i style="background:#cfcfd6"></i>referencia</span>':AN.mode=="speed"?'<span><i style="background:linear-gradient(90deg,#3aa0ff,#35e06b,#ffd21f,#ff3b30)"></i>lenta → rápida</span>':'<span>Color por marcha</span>'}</div></div>
 <div class="card"><div id="anr" class="anrd mono">Mové la barra de los gráficos para ver cada punto de la vuelta en el mapa.</div><div id="anc"></div></div></div>
 <div class="rph"><div id="rha"></div>${B?'<div id="rhb"></div>':""}</div>
 ${tp.length?`<div class="card gcard"><div class="gtt">DÓNDE ESTÁ EL TIEMPO</div><ul>${tp.join("")}</ul></div>`:""}${B?segCard(A,B):""}
 ${rows.length?`<div class="card bzk"><div class="gtt">ZONAS DE FRENADA <small>${rows.length} detectadas${B?" · comparadas con la referencia":""} · tocá una para verla</small></div><div class="bzl">${rows.map(r=>{const vt=Math.max(...rows.map(q=>q.vin)),a=r.mv/vt*100,b=r.vin/vt*100;return`<button class="bzi" onclick="AN_go(${r.d})"><span class="bzn">${r.cn?"C"+r.cn:"#"+r.k}</span><span class="bzm"><span class="bzt"><b>${Math.round(r.vin)}</b> → <b>${Math.round(r.mv)}</b> km/h <em>${Math.round(r.d)} m</em></span><span class="bzb"><i style="left:${a}%;width:${b-a}%"></i></span>${B?`<span class="bzr">${r.bd==null?"":Math.abs(r.bd)<5?"Mismo punto de frenada":r.bd>0?`<span class="bad">Frenás ${Math.round(r.bd)} m antes</span>`:`<span class="ok">Frenás ${Math.round(-r.bd)} m después</span>`}${r.bmv!=null?` · ref. ${Math.round(r.bmv)} km/h`:""}</span>`:""}</span>${B&&r.dt!=null?`<span class="bzd ${r.dt>0?"bad":"ok"}">${r.dt>0?"+":"−"}${Math.abs(r.dt).toFixed(2)}</span>`:""}</button>`}).join("")}</div></div>`:""}`;
 drawMap();$("#edbw").innerHTML=edgeBar();drawCharts();RP_frame()}
window.AN_corners=corners;window.AN_seg=(a,b,c)=>{if(AN.playing)RP_toggle();AN.zoom=[a,b];AN.cur=null;if(AN.A)AN.rt=AN.A.t[at(AN.A,c!=null?Math.max(a,c-180):a)];anRender();const m=$("#anm");m&&m.scrollIntoView({behavior:"smooth",block:"center"})};
window.AN_set=(k,v)=>{AN[k]=v;if(k=="a"||k=="b"||k=="track")AN.rt=0;if(k=="track"){AN.a=null;AN.b=null;AN.zoom=null}if(k=="a"){AN.b=null;AN.zoom=null}if(k=="b"&&v===""&&AN.mode=="delta")AN.mode="speed";if(k=="b"&&v&&AN.mode!="delta")AN.mode="delta";AN.cur=null;anRender()};
window.AN_go=d=>{if(AN.playing)RP_toggle();AN.rt=AN.A.t[at(AN.A,Math.max(0,d-80))];RP_frame();const m=$("#anm");m&&m.scrollIntoView({behavior:"smooth",block:"center"})};window.AN=AN;window.anRender=()=>anRender();

function rng(){const z=AN.zoom||[0,AN.len];return[Math.max(0,z[0]-60),Math.min(AN.len,z[1]+60)]}
/* ---------- pista: bordes calibrados o aproximados ---------- */
const EK=t=>"re25edge_"+t,getE=t=>{let o={};try{o=JSON.parse(localStorage.getItem(EK(t))||"{}")}catch(e){}if(!o.Lg&&!o.L&&window.RE25_EDGES&&RE25_EDGES[t]){const b=RE25_EDGES[t];o={...b,...o,Lg:b.Lg,Rg:b.Rg,builtin:1}}return o},setE=(t,o)=>{try{localStorage.setItem(EK(t),JSON.stringify(o))}catch(e){}};
/* la calibración guarda la geometría del borde (no la vuelta), así sobrevive aunque se borren las vueltas */
window.AN_edge=(side)=>{const e=getE(AN.track);if(side=="clear"){setE(AN.track,{w:e.w});toast("Bordes de pista borrados")}else{const tr=trace(AN.a);if(!tr){toast("Esa vuelta no tiene trazado");return}
 const len=AN.len,R=resample(tr,len);e[side]=AN.a;e[side+"g"]={len,x:R.x.map(v=>Math.round(v*10)),z:R.z.map(v=>Math.round(v*10))};setE(AN.track,e);toast(side=="L"?"Borde izquierdo guardado":"Borde derecho guardado")}anRender()};
const edgeG=(e,k,len)=>{const g=e[k+"g"];if(!g)return null;const N=Math.floor(len/STEP)+1,f=g.x.length/N;let x=[],z=[];for(let i=0;i<N;i++){const j=Math.min(g.x.length-1,Math.round(i*f));x.push(g.x[j]/10);z.push(g.z[j]/10)}
 /* saneo: un punto que se aparta más de 2 m de sus vecinos (típico al cruzar la línea) se reemplaza por la interpolación */
 for(let it=0;it<3;it++)for(let i=0;i<N;i++){const m=i==0?[2*x[1]-x[2],2*z[1]-z[2]]:i==N-1?[2*x[N-2]-x[N-3],2*z[N-2]-z[N-3]]:[(x[i-1]+x[i+1])/2,(z[i-1]+z[i+1])/2];if(Math.hypot(x[i]-m[0],z[i]-m[1])>2){x[i]=m[0];z[i]=m[1]}}
 /* cierre de la vuelta: el final del borde se empalma suavemente con el comienzo en la línea de meta */
 if(N>60){const px=2*x[N-1]-x[N-2],pz=2*z[N-1]-z[N-2],dx=x[0]-px,dz=z[0]-pz;if(Math.hypot(dx,dz)<12){const K=40;for(let k=1;k<=K;k++){const i=N-1-K+k,f=k/(K+1);x[i]+=dx*f;z[i]+=dz*f}}}
 return{x,z}};
const _expAll=expAll;expAll=function(){const E={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("re25edge_"))E[k]=localStorage.getItem(k)}
 let tl=[],tt={};try{if(window.RE&&RE.laps){tl=(J(RE.laps("0"))||[]);const wt=tl.filter(l=>l.tr).slice(-150).map(l=>l.id);wt.forEach(id=>{const x=J(RE.trace(id));if(x)tt[id]=x});tl.forEach(l=>{if(!tt[l.id])l.tr=0})}}catch(e){}
 dl(`race-engineer-25_${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({app:"RE25",ver:5,setups:H.map(pack),times:T,edges:E,tlaps:tl,traces:tt}));toast(tl.length?`Copia guardada (incluye bordes calibrados y ${Object.keys(tt).length} vueltas con telemetría)`:"Copia guardada (incluye los bordes calibrados)")};
const _imp=impFile;impFile=function(inp){const f=inp.files[0];if(f){const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);let n=0;Object.entries(o.edges||{}).forEach(([k,v])=>{if(/^re25edge_-?\d+$/.test(k)){localStorage.setItem(k,v);n++}});if(n)setTimeout(()=>toast(n+" circuitos calibrados importados"),2600);
  if(o.tlaps&&o.tlaps.length&&window.RE&&RE.importLaps){const k=+RE.importLaps(JSON.stringify({laps:o.tlaps,traces:o.traces||{}}));const mx=Math.max(...o.tlaps.map(l=>+l.ts||0));if(mx>+(localStorage.getItem("re25sync")||0))localStorage.setItem("re25sync",String(mx));
   setTimeout(()=>toast(k>0?k+" vueltas con telemetría importadas":k==0?"Las vueltas con telemetría ya estaban importadas":"No se pudieron importar las vueltas con telemetría"),k>0?4800:4800);if(page=="lap")setTimeout(anRender,300)}}catch(e){}};r.readAsText(f)}_imp(inp)};
window.AN_width=w=>{const e=getE(AN.track);e.w=w;setE(AN.track,e);anRender()};
function trackModel(len){const e=getE(AN.track),N=AN.A.d.length;
 const gl=edgeG(e,"L",len),gr=edgeG(e,"R",len),LR=gl&&gr?[gl,gr]:e.L&&e.R&&trace(e.L)&&trace(e.R)?[resample(trace(e.L),len),resample(trace(e.R),len)]:null;
 if(!gl&&LR&&e.L&&e.R){/* migración: guardar la geometría de calibraciones hechas con versiones anteriores */const q=k=>{const R=resample(trace(e[k]),len);return{len,x:R.x.map(v=>Math.round(v*10)),z:R.z.map(v=>Math.round(v*10))}};e.Lg=q("L");e.Rg=q("R");setE(AN.track,e)}
 if(LR){const[L,Rr]=LR,HW=1.0;/* el juego envía el centro del auto: con la rueda sobre la línea, el borde está ~1 m más afuera */
  const n=L.x.length,cx=[],cz=[],hw=[];for(let i=0;i<n;i++){cx.push((L.x[i]+Rr.x[i])/2);cz.push((L.z[i]+Rr.z[i])/2);hw.push(Math.hypot(L.x[i]-Rr.x[i],L.z[i]-Rr.z[i])/2)}
  /* suavizado: el centro con un filtro corto (respeta las curvas) y el ancho con uno largo (el ancho real cambia despacio) */
  const sm=e.smooth!==false,G=(a,s_)=>{const r=Math.ceil(s_*2.5),w=[];for(let k=-r;k<=r;k++)w.push(Math.exp(-k*k/(2*s_*s_)));return a.map((_,i)=>{let m=0,q=0;for(let k=-r;k<=r;k++){const j=(i+k+n)%n;m+=a[j]*w[k+r];q+=w[k+r]}return m/q})};
  const Cx=sm?G(cx,1.6):cx,Cz=sm?G(cz,1.6):cz,Hw=sm?G(G(hw,6),6):hw;
  const Lp=[],Rp=[],C=[];for(let i=0;i<n;i++){const a=(i-1+n)%n,b=(i+1)%n,tx=Cx[b]-Cx[a],tz=Cz[b]-Cz[a],tl=Math.hypot(tx,tz)||1,nx=-tz/tl,nz=tx/tl,sg=((L.x[i]-cx[i])*nx+(L.z[i]-cz[i])*nz)>=0?1:-1,
   lx=Cx[i]+nx*Hw[i]*sg,lz=Cz[i]+nz*Hw[i]*sg,rx=Cx[i]-nx*Hw[i]*sg,rz=Cz[i]-nz*Hw[i]*sg,dx=lx-rx,dz=lz-rz,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;Lp.push([lx+ux*HW,lz+uz*HW]);Rp.push([rx-ux*HW,rz-uz*HW]);C.push([(lx+rx)/2,(lz+rz)/2])}
  if(e.auto!==false)autoFit(Lp,Rp,len);return{cal:true,L:Lp,R:Rp,C}}
 // aproximado: promedio de las vueltas grabadas en el circuito, con ancho fijo
 const ids=allLaps().filter(l=>l.track==AN.track).slice(-10).map(l=>l.id),RS=ids.map(id=>trace(id)).filter(Boolean).map(t=>resample(t,len));if(!RS.length)RS.push(AN.A);
 let C=[];for(let i=0;i<N;i++){let x=0,z=0,n=0;RS.forEach(R=>{if(i<R.x.length){x+=R.x[i];z+=R.z[i];n++}});C.push([x/n,z/n])}
 const W=+(e.w||14),sm=C.map((p,i)=>{let x=0,z=0,n=0;for(let k=-3;k<=3;k++){const q=C[(i+k+N)%N];x+=q[0];z+=q[1];n++}return[x/n,z/n]});
 const L=[],Rr=[];for(let i=0;i<N;i++){const a=sm[(i-1+N)%N],b=sm[(i+1)%N],tx=b[0]-a[0],tz=b[1]-a[1],tl=Math.hypot(tx,tz)||1,nx=-tz/tl*W/2,nz=tx/tl*W/2;L.push([sm[i][0]+nx,sm[i][1]+nz]);Rr.push([sm[i][0]-nx,sm[i][1]-nz])}
 return{cal:false,L,R:Rr,C:sm,W}}

/* autoajuste: solo si el centro del auto quedó claramente fuera de la línea blanca (auto afuera de la pista, no un piano en el vértice)
   el borde se corre una parte del exceso. Nunca achica la pista; transición suave. Ignora boxes y los primeros/últimos 60 m de cada vuelta. */
function autoFit(Lp,Rp,len){const N=Lp.length,ids=allLaps().filter(l=>l.track==AN.track&&l.type!="in"&&l.type!="pit").slice(-30).map(l=>l.id),RS=ids.map(id=>trace(id)).filter(Boolean).map(t=>resample(t,len));
 const eL=new Float32Array(N),eR=new Float32Array(N);
 for(let i=0;i<N;i++){const ux=Lp[i][0]-Rp[i][0],uz=Lp[i][1]-Rp[i][1],w=Math.hypot(ux,uz)||1,nx=ux/w,nz=uz/w;
  if(i<12||i>N-13)continue;RS.forEach(R=>{if(i>=R.x.length)return;for(let k=-2;k<=2;k++){const j=i+k;if(j<0||j>=R.x.length)continue;const px=R.x[j]-Rp[i][0],pz=R.z[j]-Rp[i][1],lat=px*nx+pz*nz,along=Math.abs(px*nz-pz*nx);if(along>STEP*.75)continue;
   const TOL=.4,K=.6;if(lat>w+TOL)eL[i]=Math.max(eL[i],Math.min(4,(lat-w-TOL)*K+.3));if(lat<-TOL)eR[i]=Math.max(eR[i],Math.min(4,(-lat-TOL)*K+.3))}})}
 const sm=a=>{const o=new Float32Array(N);for(let i=0;i<N;i++){let m=0;for(let k=-5;k<=5;k++)m=Math.max(m,a[(i+k+N)%N]*(.5+.5*Math.cos(Math.PI*k/6)));o[i]=m}return o};
 const aL=sm(eL),aR=sm(eR);let n=0;
 for(let i=0;i<N;i++){if(aL[i]<.05&&aR[i]<.05)continue;n++;const ux=Lp[i][0]-Rp[i][0],uz=Lp[i][1]-Rp[i][1],w=Math.hypot(ux,uz)||1,nx=ux/w,nz=uz/w;Lp[i]=[Lp[i][0]+nx*aL[i],Lp[i][1]+nz*aL[i]];Rp[i]=[Rp[i][0]-nx*aR[i],Rp[i][1]-nz*aR[i]]}
 AN.fitN=n}
window.AN_smooth=v=>{const e=getE(AN.track);e.smooth=v;setE(AN.track,e);anRender()};window.AN_auto=v=>{const e=getE(AN.track);e.auto=v;setE(AN.track,e);anRender()};
function drawMap(){const A=AN.A,B=AN.B,[d0,d1]=AN.follow?[0,AN.len]:rng(),i0=at(A,d0),i1=at(A,d1),r=AN.rot*Math.PI/180,co=Math.cos(r),si=Math.sin(r),tm=trackModel(AN.len);AN.tm=tm;
 const Q=p=>[p[0]*co-p[1]*si,p[0]*si+p[1]*co],P=(R,i)=>Q([R.x[i],R.z[i]]);
 const pts=[];for(let i=i0;i<=i1;i++){pts.push(Q(tm.L[i]),Q(tm.R[i]))}
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys),pad=Math.max(Mx-mx,My-my)*.04+8;
 AN.map={mx:mx-pad,my:my-pad,W:Mx-mx+2*pad,H:My-my+2*pad,P};
 const path=(arr,a,b)=>{let d="";for(let i=a;i<=b;i++){const q=Q(arr[i]);d+=(i==a?"M":"L")+q[0].toFixed(2)+" "+q[1].toFixed(2)}return d};
 const full=!AN.zoom||AN.follow,a=i0,b=i1;let poly=path(tm.L,a,b);for(let i=b;i>=a;i--){const q=Q(tm.R[i]);poly+="L"+q[0].toFixed(2)+" "+q[1].toFixed(2)}if(full)poly+="Z";
 const q4=(p,q,r_,t_)=>[p,q,r_,t_].map((v,k)=>(k?"L":"M")+Q(v)[0].toFixed(2)+" "+Q(v)[1].toFixed(2)).join("")+"Z",gap=full?`<path d="${q4(tm.L[b],tm.L[0],tm.R[0],tm.R[b])}" fill="#2b2b31" stroke="#2b2b31" stroke-width=".3"/>`:"";
 let s=`<svg viewBox="${AN.map.mx} ${AN.map.my} ${AN.map.W} ${AN.map.H}" class="anms" preserveAspectRatio="xMidYMid meet"><path d="${poly}" fill="#2b2b31" stroke="none"/>${gap}
 <path d="${path(tm.L,a,b)}${full?"Z":""}" class="ane" fill="none" stroke="#e8e8ee"/><path d="${path(tm.R,a,b)}${full?"Z":""}" class="ane" fill="none" stroke="#e8e8ee"/>
 <path d="${path(tm.C,a,b)}" class="anc" fill="none" stroke="#7b7b85"/>`;
 if(B){let p="";for(let i=a;i<=b;i++){const q=P(B,i);p+=(i==a?"M":"L")+q[0].toFixed(2)+" "+q[1].toFixed(2)}s+=`<path d="${p}" id="lnB" fill="none" stroke="#cfcfd6" stroke-opacity=".8" stroke-linejoin="round"/>`}
 const vmin=Math.min(...A.v.slice(a,b+1)),vmax=Math.max(...A.v.slice(a,b+1)),GC=["#888","#3aa0ff","#2ad0c8","#35e06b","#a3e635","#ffd21f","#ff9f1c","#ff3b30","#ff4fd8"];
 s+=`<g id="lnA" stroke-linecap="round">`;for(let i=a;i<b;i++){let c;if(AN.mode=="delta"&&B){const w=4,x0=Math.max(a,i-w),x1=Math.min(b,i+w),g=(A.t[x1]-B.t[x1])-(A.t[x0]-B.t[x0]);c=g>8?"#ff3b30":g<-8?"#35e06b":"#ffd21f"}else if(AN.mode=="gear")c=GC[Math.max(0,Math.min(8,A.g[i]))];else c=`hsl(${220-(A.v[i]-vmin)/Math.max(1,vmax-vmin)*220},90%,55%)`;
  const p=P(A,i),q=P(A,i+1);s+=`<line x1="${p[0].toFixed(2)}" y1="${p[1].toFixed(2)}" x2="${q[0].toFixed(2)}" y2="${q[1].toFixed(2)}" stroke="${c}"/>`}s+=`</g><g id="ancn"></g>`;
 s+=`<circle id="anpb" fill="#cfcfd6" stroke="#000" style="display:none"/><circle id="anpa" fill="#e10600" stroke="#fff" style="display:none"/></svg>`;
 if(AN.follow){const N=tm.C.length,mp=[];for(let i=0;i<N;i+=2)mp.push(Q(tm.C[i]));const xs2=mp.map(p=>p[0]),ys2=mp.map(p=>p[1]),a2=Math.min(...xs2),b2=Math.min(...ys2),w2=Math.max(...xs2)-a2,h2=Math.max(...ys2)-b2,pd=Math.max(w2,h2)*.08,u2=Math.max(w2,h2)/100;
  s+=`<svg class="anmm" viewBox="${a2-pd} ${b2-pd} ${w2+2*pd} ${h2+2*pd}" preserveAspectRatio="xMidYMid meet"><path d="${mp.map((p,k)=>(k?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join("")}Z" fill="none" stroke="#e8e8ee" stroke-width="${u2*2.2}" stroke-linejoin="round" opacity=".85"/><circle id="mmd" r="${u2*5}" fill="#e10600" stroke="#fff" stroke-width="${u2*1.5}"/></svg>`}
 $("#anm").innerHTML=s;setView(AN.map.mx,AN.map.my,AN.map.W,AN.map.H)}
/* grosores según el zoom: la pista se dibuja en metros reales, las líneas no bajan de un mínimo en pantalla */
function setView(x,y,w,h){const sv=$("#anm svg");if(!sv)return;sv.setAttribute("viewBox",`${x} ${y} ${w} ${h}`);
 if(AN._vw===w&&AN._vh===h&&AN._vsv===sv)return;AN._vw=w;AN._vh=h;AN._vsv=sv;
 const px=sv.clientWidth||400,u=Math.max(w/px,h/(sv.clientHeight||px));AN.vu=u;
 sv.querySelectorAll(".ane").forEach(e=>e.setAttribute("stroke-width",Math.max(.2,1.2*u)));sv.querySelectorAll(".anc").forEach(e=>{e.setAttribute("stroke-width",Math.max(.12,.8*u));e.setAttribute("stroke-dasharray",`${4*u} ${4*u}`)});
 const la=$("#lnA");if(la)la.setAttribute("stroke-width",Math.max(.45,2.4*u));const lb=$("#lnB");if(lb)lb.setAttribute("stroke-width",Math.max(.3,1.5*u));
 [["#anpa",3.4],["#anpb",2.8]].forEach(([k,r])=>{const c=$(k);if(c){c.setAttribute("r",Math.max(.75,r*u));c.setAttribute("stroke-width",.9*u)}});
 const A=AN.A,[d0,d1]=rng();let g="";const sw=u*3.2;if(0)AN.C.forEach(c=>{if(c.d<d0||c.d>d1)return;const i=at(A,c.d),p=AN.map.P(A,i),q=AN.map.P(A,Math.min(A.d.length-1,i+2)),tx=q[0]-p[0],ty=q[1]-p[1],tl=Math.hypot(tx,ty)||1;
  const off=Math.max(sw*4,(AN.tm.W||14)*.9),nx=-ty/tl*off,ny=tx/tl*off;g+=`<g transform="translate(${(p[0]+nx).toFixed(2)} ${(p[1]+ny).toFixed(2)})"><circle r="${sw*1.9}" fill="#0b0b0d" stroke="#e10600" stroke-width="${sw*.35}"/><text y="${sw*.75}" text-anchor="middle" style="font:700 ${sw*2}px ui-monospace,monospace;fill:#fff">${c.n}</text></g>`});$("#ancn").innerHTML=g}
function edgeBar(){const e=getE(AN.track),tm=AN.tm;return`<div class="edb"><span class="${tm&&tm.cal?"ok":""}">${tm&&tm.cal?(e.builtin&&!e.L?"✓ Bordes calibrados (incluidos en la app)":"✓ Bordes de pista calibrados"):"Bordes aproximados"}</span>${tm&&!tm.cal?`<label>Ancho <input type="range" min="10" max="20" step="1" value="${e.w||14}" onchange="AN_width(+this.value)"> <b class="mono">${e.w||14} m</b></label>`:""}${tm&&tm.cal?`<label class="edau"><input type="checkbox" ${e.auto!==false?"checked":""} onchange="AN_auto(this.checked)"> Autoajustar bordes a mis vueltas${e.auto!==false&&AN.fitN?` (${Math.round(AN.fitN*STEP)} m corregidos)`:""}</label><label class="edau"><input type="checkbox" ${e.smooth!==false?"checked":""} onchange="AN_smooth(this.checked)"> Suavizar bordes</label>`:""}<button class="rps" onclick="AN_edge('L')">Esta vuelta = borde izq.${e.L==AN.a?" ✓":""}</button><button class="rps" onclick="AN_edge('R')">Esta vuelta = borde der.${e.R==AN.a?" ✓":""}</button>${e.L||e.R?`<button class="rps" onclick="AN_edge('clear')">Borrar bordes</button>`:""}<button class="rps" onclick="$('#edh').classList.toggle('on')">?</button><div id="edh" class="edh">El juego envía la posición exacta del auto, pero no los límites de la pista. Sin calibrar, el asfalto se dibuja alrededor del promedio de tus vueltas con el ancho elegido: sirve para comparar trazadas entre vueltas, pero los bordes no son exactos. Para bordes reales, hacé una vuelta lenta con las ruedas de ese lado apoyadas sobre la línea blanca izquierda (sin pisar el piano ni salirte) y otra igual sobre la derecha. Pueden ser inválidas. La app compensa el medio ancho del auto. Marcá cada una acá. Se hace una sola vez por circuito.</div></div>`}

const CH={v:"#ffffff",th:"#35e06b",br:"#ff3b30",st:"#4aa8ff",g:"#9aa0ff",e:"#ffd21f"},REF="#ffd21f",REFE="#cfcfd6";
function drawCharts(){const A=AN.A,B=AN.B,[d0,d1]=rng(),i0=at(A,d0),i1=at(A,d1),host=$("#anc"),VW=Math.max(300,host.clientWidth||700),LW=38,PW=VW-LW;
 const win=AN.cfull?(d1-d0):Math.min(d1-d0,AN.cw),k=PW/win,TW=(d1-d0)*k,X=d=>(d-d0)*k;
 const panels=[];if(B)panels.push({k:"delta",n:"Diferencia (s)",h:64});panels.push({k:"v",n:"Velocidad (km/h)",h:96},{k:"th",n:"Acelerador (%)",h:58,lo:0,hi:100},{k:"br",n:"Freno (%)",h:58,lo:0,hi:100},{k:"st",n:"Volante",h:58,lo:-100,hi:100},{k:"g",n:"Marcha",h:52,lo:0,hi:8});
 if(AN.ers)panels.push({k:"e",n:"Batería ERS (%)",h:58,lo:0,hi:100});
 /* alto de los gráficos: en pantalla ancha ocupan el mismo alto que la columna del mapa */
 const HDR=17,GAP=8,base=panels.reduce((a,p)=>a+p.h+HDR+GAP,4)+16;try{const cd=host.closest(".card"),gr=cd&&cd.parentElement,oth=gr&&[...gr.children].find(c=>c!==cd&&c.classList.contains("card"));
  if(oth&&window.ResizeObserver&&AN._roEl!==oth){if(AN._ro)AN._ro.disconnect();AN._roEl=oth;let lh=oth.offsetHeight,tm=0;AN._ro=new ResizeObserver(()=>{if(Math.abs(oth.offsetHeight-lh)<6)return;lh=oth.offsetHeight;clearTimeout(tm);tm=setTimeout(()=>{if(page=="lap"&&AN.A&&document.contains(oth))drawChartsG()},120)});AN._ro.observe(oth)}
  if(oth&&getComputedStyle(gr).gridTemplateColumns.split(" ").length>1){const over=host.getBoundingClientRect().top-cd.getBoundingClientRect().top+90,avail=oth.offsetHeight-over;if(avail>base+30){const f=(avail-panels.length*(HDR+GAP)-20)/panels.reduce((a,p)=>a+p.h,0);panels.forEach(p=>p.h=Math.round(p.h*Math.min(f,2.6)))}}}catch(e){}
 let y=4,ax="",pl="";
 panels.forEach(p=>{const top=y+HDR,bot=top+p.h;p.pt=top;let lo=p.lo,hi=p.hi,dv=[];
  if(p.k=="delta"){for(let i=i0;i<=i1;i++)dv.push((A.t[i]-B.t[i])/1000);const m=Math.max(.05,...dv.map(Math.abs));lo=-m;hi=m}
  else if(lo==null){const all=A[p.k].slice(i0,i1+1).concat(B?B[p.k].slice(i0,i1+1):[]);lo=Math.max(0,Math.min(...all)-10);hi=Math.max(...all)+10}
  const Y=v=>bot-(v-lo)/(hi-lo||1)*p.h;
  ax+=`<text x="${LW-4}" y="${top+10}" text-anchor="end" class="cax">${p.k=="delta"?"+"+hi.toFixed(2):Math.round(hi)}</text><text x="${LW-4}" y="${bot-1}" text-anchor="end" class="cax">${p.k=="delta"?lo.toFixed(2):Math.round(lo)}</text>`;
  pl+=`<rect x="0" y="${top}" width="${TW}" height="${p.h}" fill="#08080a" stroke="#34343c"/>`;
  const line=(R,key,col,w,fill)=>{let d="";for(let i=i0;i<=i1;i++){const v=R[key][i];d+=(i==i0?"M":"L")+X(R.d[i]).toFixed(1)+" "+Y(key=="e"&&v<0?0:v).toFixed(1)}return(fill?`<path d="${d}L${X(R.d[i1]).toFixed(1)} ${bot}L${X(R.d[i0]).toFixed(1)} ${bot}Z" fill="${col}" fill-opacity="${B?.06:.11}"/>`:"")+`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/>`};
  if(p.k=="delta"){let d="";for(let i=i0;i<=i1;i++)d+=(i==i0?"M":"L")+X(A.d[i]).toFixed(1)+" "+Y(dv[i-i0]).toFixed(1);
   pl+=`<clipPath id="cpu"><rect x="0" y="${top}" width="${TW}" height="${Y(0)-top}"/></clipPath><clipPath id="cpd"><rect x="0" y="${Y(0)}" width="${TW}" height="${bot-Y(0)}"/></clipPath><line x1="0" x2="${TW}" y1="${Y(0)}" y2="${Y(0)}" stroke="#555" stroke-dasharray="3 3"/><path d="${d}L${TW} ${Y(0)}L0 ${Y(0)}Z" fill="#ff3b30" fill-opacity=".25" clip-path="url(#cpu)"/><path d="${d}L${TW} ${Y(0)}L0 ${Y(0)}Z" fill="#35e06b" fill-opacity=".25" clip-path="url(#cpd)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.4"/>`}
  else{if(p.k=="st")pl+=`<line x1="0" x2="${TW}" y1="${Y(0)}" y2="${Y(0)}" stroke="#333"/>`;if(B)pl+=line(B,p.k,p.k=="e"?REFE:REF,1.4);pl+=line(A,p.k,CH[p.k],1.9,p.k!="g")}
  pl+=`<text class="cpn" x="6" y="${top-5}" data-top="${top}">${p.n}</text>`;
  y=bot+GAP});
 const H=y+14;AN.C.forEach(c=>{if(c.d<d0||c.d>d1)return;pl+=`<line x1="${X(c.d)}" x2="${X(c.d)}" y1="4" y2="${H-18}" stroke="#e1060040"/><text x="${X(c.d)}" y="${H-4}" text-anchor="middle" style="font:700 10px ui-monospace,monospace;fill:#ff8a85">C${c.n}</text>`});
 host.innerHTML=`<div class="chd"><span class="sub" style="margin:0">${AN.cfull?"Vuelta completa":"Ventana de "+win+" m alrededor del auto"}</span><span><button class="rps${AN.cfull?"":" on"}" onclick="AN.cfull=false;drawChartsG()">Ventana</button><button class="rps${AN.cfull?" on":""}" onclick="AN.cfull=true;drawChartsG()">Vuelta completa</button>${AN.cfull?"":`<button class="rps" onclick="AN.cw=Math.max(150,AN.cw/1.5);drawChartsG()">＋</button><button class="rps" onclick="AN.cw=Math.min(3000,AN.cw*1.5);drawChartsG()">－</button>`}</span></div>
 <input type="range" id="ancr" class="rr" min="0" max="${Math.round(A.t[A.t.length-1])}" step="10" value="${Math.round(AN.rt||0)}" oninput="if(AN.playing)RP_toggle();AN.rt=+this.value;RP_frame()"><div class="chw"><svg width="${LW}" height="${H}" class="chax">${ax}</svg><svg id="ancs" class="ancs" width="${PW}" height="${H}" viewBox="0 0 ${PW} ${H}">${pl}<line id="ancl" x1="0" x2="0" y1="4" y2="${H-18}" stroke="#fff" stroke-width="1"/><g id="anct"></g></svg></div>`;
 AN.geo={X,d0,d1,k,PW,TW,H,win,panels};
 const sv=$("#ancs"),mv=e=>{const r=sv.getBoundingClientRect(),px=(e.touches?e.touches[0].clientX:e.clientX)-r.left,vx=AN.geo.vx+px/r.width*PW;const D=d0+vx/k;if(AN.playing)RP_toggle();AN.rt=AN.A.t[at(AN.A,D)];RP_frame();e.cancelable&&e.touches&&e.preventDefault()};
 sv.addEventListener("pointerdown",e=>{if(e.pointerType=="mouse")mv(e)});sv.addEventListener("pointermove",e=>{if(e.pointerType=="mouse"&&e.buttons)mv(e)})}
window.drawChartsG=()=>{drawCharts();RP_frame()};
/* línea de cursor + desplazamiento de la ventana + valores */
function chartCursor(ia,dA,fa){const G=AN.geo,A=AN.A,B=AN.B;if(!G)return;if(dA==null){dA=A.d[ia];fa=ia}const x=G.X(dA),fb=B?fiD(B,dA):0;let vx=AN.cfull?0:Math.max(0,Math.min(G.TW-G.PW,x-G.PW/2));G.vx=vx;
 const sv=$("#ancs");sv.setAttribute("viewBox",`${vx} 0 ${G.PW} ${G.H}`);sv.querySelectorAll(".cpn").forEach(t=>t.setAttribute("x",vx+6));
 const l=$("#ancl");l.setAttribute("x1",x);l.setAttribute("x2",x);
 const fx=x+6>vx+G.PW-120?x-124:x+6,val=(k,R)=>{const f=R===A?fa:fb,v=k=="g"?R.g[Math.round(f)]:lerpR(R,k,f);return k=="g"?(v<0?"R":v==0?"N":v):k=="e"?(R.e[Math.round(f)]<0?"—":Math.round(v)+"%"):Math.round(v)+(k=="th"||k=="br"?"%":k=="v"?" km/h":"")};
 let t="";const dtv=B?(lerpR(A,"t",fa)-lerpR(B,"t",fb))/1000:0;G.panels.forEach(p=>{if(p.k=="delta"){const y=p.pt;t+=`<rect x="${fx}" y="${y+4}" width="118" height="17" rx="3" fill="#000000c0"/><text x="${fx+5}" y="${y+16}" style="font:11px ui-monospace,monospace;fill:${dtv>0?"#ff6b62":"#35e06b"}">Diferencia: ${dtv>0?"+":"−"}${Math.abs(dtv).toFixed(3)} s</text>`}else{const y=p.pt;t+=`<rect x="${fx}" y="${y+4}" width="118" height="${B?30:17}" rx="3" fill="#000000c0"/><text x="${fx+5}" y="${y+16}" style="font:11px ui-monospace,monospace;fill:${CH[p.k]}">Analizada: ${val(p.k,A)}</text>${B?`<text x="${fx+5}" y="${y+30}" style="font:11px ui-monospace,monospace;fill:${p.k=="e"?REFE:REF}">Referencia: ${val(p.k,B)}</text>`:""}`}});$("#anct").innerHTML=t}

/* ---------- reproducción de la vuelta ---------- */
function idxT(R,t){let lo=0,hi=R.t.length-1;if(t<=R.t[0])return 0;if(t>=R.t[hi])return hi;while(hi-lo>1){const m=(lo+hi)>>1;if(R.t[m]<t)lo=m;else hi=m}return hi}
const WHEEL=`<g class="whg"><path d="M-30 -10 C-30 -20 -24 -22 -16 -22 L16 -22 C24 -22 30 -20 30 -10 L28 8 C27 14 22 16 17 13 L11 9 L-11 9 L-17 13 C-22 16 -27 14 -28 8 Z" fill="#141418" stroke="currentColor" stroke-width="2.2"/><rect x="-12" y="-17" width="24" height="12" rx="2" fill="#0b0b0d" stroke="#555" stroke-width="1"/><circle cx="-21" cy="-8" r="2.4" fill="currentColor"/><circle cx="21" cy="-8" r="2.4" fill="currentColor"/><circle cx="-19" cy="2" r="2" fill="#3aa0ff"/><circle cx="19" cy="2" r="2" fill="#35e06b"/><rect x="-4" y="-21" width="8" height="2.5" fill="currentColor"/></g>`;
function hudBuild(){const mk=(id,col,name)=>`<div class="rhc" id="${id}" style="--c:${col}"><div class="rhn"><span>● ${name}</span><b class="rdt"></b></div><div class="rhi"><svg class="rspk" viewBox="0 0 100 40" preserveAspectRatio="none"><polyline class="spT" fill="none" stroke="#35e06b" stroke-width="1.4" vector-effect="non-scaling-stroke"/><polyline class="spB" fill="none" stroke="#ff3b30" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>
 <div class="rbars">${[["T","#35e06b"],["B","#ff3b30"],...(AN.ers?[["ERS","#3aa0ff"]]:[])].map(([n,c])=>`<div class="rbar"><em>0</em><div class="rpp"><i style="background:${c}"></i></div><span>${n}</span></div>`).join("")}</div>
 <svg class="rpw" viewBox="-34 -28 68 50" overflow="visible" style="color:${col}">${WHEEL}</svg><div class="rhg"><b>N</b><small>KM/H</small><span>0</span></div></div></div>`;
 $("#rha").innerHTML=mk("hA","#ff4b40","Analizada");if($("#rhb"))$("#rhb").innerHTML=mk("hB","#ffd21f","Referencia")}
function hudSet(id,R,i,dt,st,T,t){const h=$("#"+id);if(!h)return;const Z=(k,rk)=>{const v=T?rawAt(T,k,t):null;return v==null?R[rk][i]:v},gv=Z("g","g"),g=gv<0?"R":gv==0?"N":gv,th=Z("t","th"),br=Z("b","br"),sp=Z("v","v"),ev=AN.ers?Z("e","e"):0;
 const bs=h.querySelectorAll(".rbar"),vals=[th,br,...(AN.ers?[ev<0?0:ev]:[])];bs.forEach((b,k)=>{b.firstChild.textContent=Math.round(vals[k]);b.querySelector("i").style.height=vals[k]+"%"});
 h.querySelector(".whg").setAttribute("transform",`rotate(${((st??R.st[i])||0)*1.1})`);h.querySelector(".rhg b").textContent=g;h.querySelector(".rhg span").textContent=Math.round(sp);
 let pt="",pb="";if(T&&T.m){for(let k=0;k<=60;k++){const tt=t-3000+k*50,x=(k/60*100).toFixed(1);pt+=x+","+(38-(tt<0?0:rawAt(T,"t",tt))*.36).toFixed(1)+" ";pb+=x+","+(38-(tt<0?0:rawAt(T,"b",tt))*.36).toFixed(1)+" "}}
 else{const a=Math.max(0,i-60);for(let k=a;k<=i;k++){const x=((k-a)/60*100).toFixed(1);pt+=x+","+(38-R.th[k]*.36).toFixed(1)+" ";pb+=x+","+(38-R.br[k]*.36).toFixed(1)+" "}}h.querySelector(".spT").setAttribute("points",pt);h.querySelector(".spB").setAttribute("points",pb);
 const d=h.querySelector(".rdt");d.textContent=dt==null?"":(dt>0?"+":"−")+Math.abs(dt).toFixed(3);d.className="rdt "+(dt>0?"bad":"ok")}
const lerpP=(R,t)=>{const i=idxT(R,t),h=Math.max(0,i-1),f=R.t[i]>R.t[h]?Math.max(0,Math.min(1,(t-R.t[h])/(R.t[i]-R.t[h]))):0,p=AN.map.P(R,h),q=AN.map.P(R,i);return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]};
/* volante: del registro original (cada 0,04 s), interpolado por tiempo, no de la grilla de 5 m */
/* valores continuos: registro original interpolado por tiempo (mismo ritmo que la animación) */
const rawAt=(T,k,t)=>{if(!T||!T[k]||!T.m)return null;const m=T.m;let lo=0,hi=m.length-1;if(t<=m[0])return T[k][0];if(t>=m[hi])return T[k][hi];while(hi-lo>1){const q=(lo+hi)>>1;if(m[q]<t)lo=q;else hi=q}const f=(t-m[lo])/((m[hi]-m[lo])||1);return k=="g"?(f<.5?T[k][lo]:T[k][hi]):T[k][lo]+(T[k][hi]-T[k][lo])*f};
const fiT=(R,t)=>{const i=idxT(R,t),h=Math.max(0,i-1);return h+(R.t[i]>R.t[h]?Math.max(0,Math.min(1,(t-R.t[h])/(R.t[i]-R.t[h]))):0)},lerpR=(R,k,fi)=>{const h=Math.floor(fi),i=Math.min(R.d.length-1,h+1),f=fi-h;return R[k][h]+(R[k][i]-R[k][h])*f},fiD=(R,d)=>Math.max(0,Math.min(R.d.length-1,d/STEP));
window.AN_raw=rawAt;
const steerAt=(T,R,i,t)=>{if(T&&T.s&&T.m){let lo=0,hi=T.m.length-1;if(t<=T.m[0])return T.s[0];if(t>=T.m[hi])return T.s[hi];while(hi-lo>1){const m=(lo+hi)>>1;if(T.m[m]<t)lo=m;else hi=m}const f=(t-T.m[lo])/((T.m[hi]-T.m[lo])||1);return T.s[lo]+(T.s[hi]-T.s[lo])*f}return R.st[i]||0};
window.RP_frame=function(){const A=AN.A,B=AN.B;if(!A||!$("#rpr"))return;const t=Math.max(0,Math.min(A.t[A.t.length-1],AN.rt||0));const ia=idxT(A,t),ib=B?idxT(B,t):0;AN._t=t;const cr=$("#ancr");if(cr&&document.activeElement!==cr)cr.value=Math.round(t);
 const r=$("#rpr");r.value=Math.round(t);r.style.setProperty("--p",(t/A.t[A.t.length-1]*100)+"%");$("#rpt").textContent=fmtT(t);
 const pa=lerpP(A,t),ca=$("#anpa");ca.setAttribute("cx",pa[0]);ca.setAttribute("cy",pa[1]);ca.style.display="";
 if(B){const pb=lerpP(B,t),cb=$("#anpb");cb.setAttribute("cx",pb[0]);cb.setAttribute("cy",pb[1]);cb.style.display=""}
 if(!$("#hA"))hudBuild();const fa=fiT(A,t),dA=lerpR(A,"d",fa),dt=B?(t-lerpR(B,"t",fiD(B,dA)))/1000:null;hudSet("hA",A,ia,dt,steerAt(AN.TA,A,ia,t),AN.TA,t);if(B)hudSet("hB",B,ib,null,steerAt(AN.TB,B,ib,t),AN.TB,t);
 chartCursor(ia,dA,fa);
 if(window.ENG)ENG.frame(A,AN.TA,t,fa);
 const gg=v=>v<0?"R":v==0?"N":v;$("#anr").innerHTML=`<span>${Math.round(A.d[ia])} m</span><span style="color:#ff6b62">${Math.round(A.v[ia])} km/h · ${gg(A.g[ia])}ª</span>${B?`<span style="color:#ffd21f">${Math.round(B.v[ia])} km/h · ${gg(B.g[ia])}ª</span><span class="${dt>0?"bad":"ok"}">${dt>0?"+":"−"}${Math.abs(dt).toFixed(3)} s</span>`:""}`;
 if(AN.follow){const w=AN.fz||70;setView(pa[0]-w/2,pa[1]-w/2,w,w)}
 const mm=$("#mmd");if(mm){mm.setAttribute("cx",pa[0]);mm.setAttribute("cy",pa[1])}};
window.RP_view=function(){const m=AN.map;setView(m.mx,m.my,m.W,m.H)};
let RPL=0;function RP_loop(ts){if(!AN.playing||page!="lap"){AN.playing=false;if(window.ENG)ENG.playing(false);const b=$("#rpb");if(b)b.textContent="▶ Reproducir";return}
 if(RPL)AN.rt+=(ts-RPL)*AN.sp;RPL=ts;const end=AN.A.t[AN.A.t.length-1];if(AN.rt>=end){AN.rt=end;RP_frame();AN.playing=false;if(window.ENG)ENG.playing(false);$("#rpb").textContent="▶ Reproducir";return}RP_frame();requestAnimationFrame(RP_loop)}
window.RP_toggle=function(){AN.playing=!AN.playing;if(window.ENG)ENG.playing(AN.playing);const b=$("#rpb");if(b)b.textContent=AN.playing?"❚❚ Pausa":"▶ Reproducir";if(AN.playing){if(AN.rt>=AN.A.t[AN.A.t.length-1]-50)AN.rt=0;if(AN.zoom){AN.zoom=null;anRender();AN.playing=true;$("#rpb").textContent="❚❚ Pausa"}RPL=0;requestAnimationFrame(RP_loop)}};

/* ---------- tiempo por curva ---------- */
function segCard(A,B){const C=AN.C,len=AN.len;if(C.length<2)return"";const S=[];
 for(let k=0;k<C.length;k++){const a=k==0?0:(C[k-1].d+C[k].d)/2,b=k==C.length-1?len:(C[k].d+C[k+1].d)/2,ia=at(A,a),ib=at(A,b),d0=k==0?0:(A.t[ia]-B.t[ia]);S.push({n:C[k].n,a,b,c:C[k].d,dt:((A.t[ib]-B.t[ib])-d0)/1000})}
 const mx=Math.max(.05,...S.map(x=>Math.abs(x.dt)));
 return`<div class="card"><b>Tiempo por curva</b><div class="sub" style="margin:2px 0 8px">Diferencia de la vuelta analizada contra la referencia en cada tramo. Tocá una curva para acercar el mapa y los gráficos.</div><div class="sgl">${S.map(x=>`<button onclick='AN_seg(${Math.round(x.a)},${Math.round(x.b)},${Math.round(x.c)})'><span>Curva ${x.n}</span><i class="sgb"><em style="${x.dt>0?"left:50%":"right:50%"};width:${Math.abs(x.dt)/mx*50}%;background:${x.dt>0?"#ff3b30":"#35e06b"}"></em></i><b class="mono ${x.dt>0.005?"bad":x.dt<-0.005?"ok":""}">${x.dt>0?"+":"−"}${Math.abs(x.dt).toFixed(3)}</b></button>`).join("")}</div></div>`}

ICO.lap='<path d="M3 3v18h18"/><path d="M7 15l3-4 3 2 5-7"/><circle cx="18" cy="6" r="1.5"/>';
const li=SEC.findIndex(x=>x[0]=="live");SEC.splice(li+1,0,["lap","Análisis de Vueltas"]);
document.head.insertAdjacentHTML("beforeend",`<style>.gst.ansum{grid-template-columns:repeat(6,1fr)!important;margin:0 0 10px}.ansum em{font-style:normal;margin-left:4px}@media(max-width:800px){.gst.ansum{grid-template-columns:repeat(3,1fr)!important}}
.anzm{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;align-items:center}.anzm button{background:#17171b;border:1px solid #2b2b31;color:#ccc;border-radius:16px;padding:5px 12px;font:12px ui-monospace,monospace;cursor:pointer}.anzm button.on{background:var(--r);border-color:var(--r);color:#fff}.anmd{margin-left:auto;display:flex;gap:6px}
.ang{display:grid;grid-template-columns:minmax(280px,1fr) 1.7fr;gap:12px}@media(max-width:1000px){.ang{grid-template-columns:1fr}}.anms{width:100%;height:min(62vh,520px);display:block;background:#15301c;border-radius:6px}.anleg{display:flex;gap:12px;flex-wrap:wrap;font:11px ui-monospace,monospace;color:var(--m);margin-top:6px}.anleg i{display:inline-block;width:18px;height:4px;margin-right:5px;vertical-align:middle}
.ancs{width:100%;display:block;user-select:none}#ancr{width:100%;margin:6px 0 8px;touch-action:none}.anrd{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;min-height:20px;margin-bottom:6px;color:var(--m)}.antb{width:100%}.antb td,.antb th{white-space:nowrap}
.rpc{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.rps{background:#17171b;border:1px solid #2b2b31;color:#ccc;border-radius:14px;padding:4px 10px;font:12px ui-monospace,monospace;cursor:pointer}.rps.on{border-color:var(--r);color:#fff;background:#e1060033}.rpt{margin-left:auto;font-size:18px;color:#fff}
#rpr{margin:2px 0 10px}#anm{position:relative}.anmm{position:absolute;top:8px;right:8px;width:28%;max-width:150px;aspect-ratio:1;background:#0b0b0dd9;border:1px solid #2b2b31;border-radius:8px;pointer-events:none}.bzk{border:1px solid #e1060055;background:linear-gradient(180deg,#1a0c0d,#111114)}.bzk .gtt small{font-weight:400;color:var(--m);margin-left:6px;letter-spacing:0}.bzl{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px;margin-top:8px}.bzi{display:flex;align-items:center;gap:10px;text-align:left;background:#0d0d10;border:1px solid #2b2b31;border-left:3px solid #e10600;border-radius:8px;padding:8px 10px;color:#e8e8ee;cursor:pointer;font:inherit}.bzi:active{background:#1a1a1f}.bzn{font:800 15px ui-monospace,monospace;color:#ff6b62;min-width:34px}.bzm{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0}.bzt{font:12px ui-monospace,monospace}.bzt b{font-size:14px}.bzt em{float:right;font-style:normal;color:var(--m)}.bzb{position:relative;height:6px;background:#1c1c22;border-radius:3px}.bzb i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#3aa0ff,#ffd21f,#ff3b30)}.bzr{font-size:11px;color:var(--m)}.bzd{font:800 14px ui-monospace,monospace}.rph{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}@media(max-width:600px){.rph{grid-template-columns:1fr}}.rhc{border:1px solid var(--c);border-radius:8px;padding:6px 8px;background:#101013;color:var(--c)}.rhn{font:700 11px ui-monospace,monospace;display:flex;justify-content:space-between}.rspk{flex:1;min-width:50px;height:44px;background:#0b0b0d;border-radius:4px}.rbars{display:flex;gap:4px}.rbar{display:flex;flex-direction:column;align-items:center;font:700 9px ui-monospace,monospace;color:#bbb}.rbar em{font-style:normal;color:#fff}.rbar .rpp{height:38px;width:12px}
.cax{font:9px ui-monospace,monospace;fill:#6d6d76}@media(min-width:1300px){.cax{font-size:12px;fill:#a4a4ae}.cpn{font-size:12px!important;font-weight:700;fill:#e2e2e8!important}}.cpn{font:10px ui-monospace,monospace;fill:#8d8d96;text-transform:uppercase;letter-spacing:1px}.chw{display:flex}.chax{flex:none}.chd{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px}.chd span{display:flex;gap:4px}.edau{display:flex;align-items:center;gap:6px;text-transform:none;margin:0;color:#ccc}.edau input{width:auto}
.rhi{display:flex;align-items:center;gap:8px;margin-top:4px}.rpp{width:10px;height:46px;background:#0b0b0d;border:1px solid #2b2b31;border-radius:3px;display:flex;align-items:flex-end;overflow:hidden}.rpp i{display:block;width:100%}.rpw{width:64px;height:48px;flex:none}
.rhg{display:flex;flex-direction:column;align-items:center;line-height:1;min-width:44px}.rhg b{font:800 30px ui-monospace,monospace;color:#fff}.rhg small{font:9px ui-monospace,monospace;color:var(--m)}.rhg span{font:700 16px ui-monospace,monospace;color:#fff}
.edb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:12px;color:var(--m)}.edb label{display:flex;align-items:center;gap:6px;text-transform:none;margin:0}.edb input{width:90px}.edh{display:none;font-size:12px;line-height:1.5;color:#ccc;background:#17171b;border-radius:6px;padding:8px;width:100%}.edh.on{display:block}
.lat{position:relative;height:6px;background:linear-gradient(90deg,#fff 0 3%,#2b2b31 3% 97%,#fff 97%);border-radius:3px;margin:6px 0 14px}.lat i{position:absolute;top:-3px;width:4px;height:12px;margin-left:-2px;background:#e10600;border-radius:2px}.lat span{position:absolute;top:8px;left:0;font:10px ui-monospace,monospace;color:var(--m);white-space:nowrap}
.sgl{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 14px}.sgl button{display:grid;grid-template-columns:70px 1fr 62px;align-items:center;gap:8px;background:none;border:0;border-bottom:1px solid #222;padding:6px 2px;color:#ccc;font:13px system-ui,sans-serif;cursor:pointer;text-align:left}.sgl button:hover{background:#17171b}
.sgb{position:relative;height:8px;background:#17171b;border-radius:4px}.sgb:after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#555}.sgb em{position:absolute;top:0;bottom:0;border-radius:4px}.sgl b{text-align:right}</style>`);
nav();if(location.hash=="#lap")go("lap");
})();
