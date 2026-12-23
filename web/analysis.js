/* ===================== Race Engineer 25 · Análisis de vueltas (app Android) ===================== */
(function(){
if(!window.RE)return;
const GT={0:0,2:1,13:2,3:3,29:4,30:5,27:6,5:7,4:8,6:9,17:10,7:11,10:12,9:13,26:14,11:15,20:16,12:17,15:18,19:19,16:20,31:21,32:22,14:23,39:11,40:10,41:14};
const J=s=>{try{return JSON.parse(s)}catch(e){return null}};
const STN=s=>s>=1&&s<=4?"Práctica":s>=5&&s<=14?"Clasif.":s>=15&&s<=17?"Carrera":s==18?"Contrarreloj":"—";
const trN=t=>GT[t]!=null?CN[GT[t]][0]:"Circuito "+t;
const STEP=5,TC={};
let AN={track:null,a:null,b:null,mode:"delta",zoom:null,cur:null,rot:0,sp:1,rt:0,playing:false,follow:true,fz:160};

/* ---------- datos ---------- */
function allLaps(){return(J(RE.laps("0"))||[]).filter(l=>l.tr&&l.ms>0)}
function trace(id){if(TC[id])return TC[id];const r=J(RE.trace(id));if(!r||!r.d||r.d.length<20)return null;
 const n=r.d.length,keep=[];let last=-1;for(let i=0;i<n;i++){if(r.d[i]>last){keep.push(i);last=r.d[i]}}
 const C=k=>r[k]?keep.map(i=>r[k][i]):null,o={d:C("d"),v:C("v"),t:C("t"),b:C("b"),g:C("g"),x:C("x"),z:C("z"),m:C("m"),s:C("s")};
 // tiempo en la vuelta: del juego si existe, si no integrado desde la velocidad
 if(!o.m||o.m[o.m.length-1]<=o.m[0]){o.m=[0];for(let i=1;i<o.d.length;i++){const v=Math.max(20,(o.v[i]+o.v[i-1])/2)/3.6;o.m.push(o.m[i-1]+(o.d[i]-o.d[i-1])/v*1000)}}
 return TC[id]=o}
function resample(tr,len){const N=Math.floor(len/STEP)+1,out={d:[],t:[],v:[],th:[],br:[],g:[],x:[],z:[],st:[]};let j=0;
 for(let k=0;k<N;k++){const D=k*STEP;while(j<tr.d.length-2&&tr.d[j+1]<D)j++;const d0=tr.d[j],d1=tr.d[j+1]??d0,f=d1>d0?Math.max(0,Math.min(1,(D-d0)/(d1-d0))):0,L=(a)=>a?a[j]+(a[j+1]??a[j])*0+((a[j+1]??a[j])-a[j])*f:0;
  out.d.push(D);out.t.push(L(tr.m));out.v.push(L(tr.v));out.th.push(L(tr.t));out.br.push(L(tr.b));out.g.push(f<.5?tr.g[j]:(tr.g[j+1]??tr.g[j]));out.x.push(L(tr.x)/10);out.z.push(L(tr.z)/10);out.st.push(L(tr.s))}
 return out}
function corners(track,len){const i=GT[track];if(i==null||!CIRD[i])return[];const d=CIRD[i],P=[];for(let k=0;k<d.p.length;k+=2)P.push([d.p[k],d.p[k+1]]);
 const cum=[0];for(let k=1;k<P.length;k++)cum.push(cum[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));const tot=cum[cum.length-1]+Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1]);
 return d.c.map((c,k)=>({n:k+1,d:cum[c[2]]/tot*len}))}
const at=(R,D)=>Math.max(0,Math.min(R.d.length-1,Math.round(D/STEP)));

/* ---------- análisis ---------- */
function brakeZones(R){const Z=[];let i=0;const n=R.d.length;
 while(i<n){if(R.br[i]>=20&&(i==0||R.br[i-1]<20)){let s=i;let quiet=true;for(let k=Math.max(0,i-8);k<i;k++)if(R.br[k]>=20)quiet=false;
   if(quiet){let e=i,mx=0;while(e<n-1&&!(R.br[e]<5&&R.br[Math.min(n-1,e+1)]<5)){mx=Math.max(mx,R.br[e]);e++}
    let mi=e,mv=R.v[e];for(let k=e;k<Math.min(n,e+60);k++){if(R.v[k]<mv){mv=R.v[k];mi=k}if(R.th[k]>60&&k>e+3)break}
    let full=mi;while(full<n-1&&R.th[full]<90)full++;Z.push({s,e,mx,mi,mv,full,vin:R.v[s]});i=e}}i++}
 return Z}
function analyze(A,B,len,track){const C=corners(track,len),Z=brakeZones(A);const out=[];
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
function anRender(){const L=allLaps(),o=$("#anx");if(!L.length){o.innerHTML=`<div class="card">Todavía no hay vueltas con telemetría. Conectá la Xbox en <a href="#" onclick="go('live');return false">Conexión Xbox</a> y completá al menos una vuelta.</div>`;return}
 const tracks=[...new Set(L.map(l=>l.track))];if(!tracks.includes(AN.track))AN.track=L[L.length-1].track;
 const TL=L.filter(l=>l.track==AN.track).reverse(),valid=TL.filter(l=>!l.inv&&l.type=="fly").sort((a,b)=>a.ms-b.ms);
 if(!TL.find(l=>l.id==AN.a))AN.a=TL[0].id;if(AN.b!==""&&!TL.find(l=>l.id==AN.b)){const bb=valid.find(l=>l.id!=AN.a);AN.b=bb?bb.id:""}
 const lab=l=>`${new Date(l.ts).toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit"})} · ${STN(l.stype)} · V${l.lap} · ${fmtT(l.ms)}${l.inv?" ✕":""}${l.type!="fly"?" ("+(l.type=="out"?"salida":l.type=="in"?"entrada":"boxes")+")":""}${valid[0]&&l.id==valid[0].id?" ★":""}`;
 const la=TL.find(l=>l.id==AN.a),lb=TL.find(l=>l.id==AN.b);const len=la.tlen||lb&&lb.tlen||Math.max(...trace(la.id)?.d||[5000]);
 const ta=trace(la.id),tb=lb&&trace(lb.id);if(!ta){o.innerHTML=`<div class="card">No se pudo leer el trazado de esa vuelta.</div>`;return}
 const A=resample(ta,len),B=tb?resample(tb,len):null;AN.A=A;AN.B=B;AN.len=len;AN.C=corners(AN.track,len);
 const sec=(l,R)=>l.s1&&l.s2?[0,l.s1,l.s1+l.s2,l.ms]:null,sa=sec(la),sb=lb&&sec(lb);
 const dz=s=>{const ms=[0,la.s1,la.s1+la.s2,la.ms];const f=t=>{let k=A.t.findIndex(x=>x>=t);return k<0?len:A.d[k]};return[f(ms[s]),f(ms[s+1])]};
 const rows=analyze(A,B,len,AN.track),tp=B?tips(rows):[];
 o.innerHTML=`<div class="card g"><div><label>Circuito</label><select onchange="AN_set('track',+this.value)">${tracks.map(t=>`<option value="${t}"${t==AN.track?" selected":""}>${trN(t)}</option>`).join("")}</select></div>
 <div><label><span style="color:var(--r)">■</span> Vuelta analizada</label><select onchange="AN_set('a',this.value)">${TL.map(l=>`<option value="${l.id}"${l.id==AN.a?" selected":""}>${lab(l)}</option>`).join("")}</select></div>
 <div><label><span style="color:#cfcfd6">■</span> Referencia</label><select onchange="AN_set('b',this.value)"><option value="">Sin referencia</option>${TL.filter(l=>l.id!=AN.a).map(l=>`<option value="${l.id}"${l.id==AN.b?" selected":""}>${lab(l)}</option>`).join("")}</select></div></div>
 <div class="gst ansum"><div><b class="mono">${fmtT(la.ms)}</b><span>vuelta analizada</span></div><div><b class="mono">${lb?fmtT(lb.ms):"—"}</b><span>referencia</span></div><div><b class="mono ${lb?(la.ms<=lb.ms?"ok":"bad"):""}">${lb?(la.ms<=lb.ms?"−":"+")+(Math.abs(la.ms-lb.ms)/1000).toFixed(3):"—"}</b><span>diferencia</span></div>
 ${[0,1,2].map(k=>`<div><b class="mono">${sa?fmtT(sa[k+1]-sa[k]):"—"}</b><span>S${k+1}${sb&&sa?` <em class="${(sa[k+1]-sa[k])<=(sb[k+1]-sb[k])?"ok":"bad"}">${((sa[k+1]-sa[k])-(sb[k+1]-sb[k]))>0?"+":"−"}${(Math.abs((sa[k+1]-sa[k])-(sb[k+1]-sb[k]))/1000).toFixed(3)}</em>`:""}</span></div>`).join("")}</div>
 <div class="anzm">${[["Vuelta",null],...(sa?[["S1",dz(0)],["S2",dz(1)],["S3",dz(2)]]:[])].map(([n,z])=>`<button class="${JSON.stringify(z)==JSON.stringify(AN.zoom)?"on":""}" onclick='AN_set("zoom",${JSON.stringify(z)})'>${n}</button>`).join("")}<span class="anmd">${[["delta","Diferencia"],["speed","Velocidad"],["gear","Marcha"]].filter(m=>B||m[0]!="delta").map(m=>`<button class="${AN.mode==m[0]?"on":""}" onclick="AN_set('mode','${m[0]}')">${m[1]}</button>`).join("")}<button onclick="AN_set('rot',(AN.rot+90)%360)" title="Girar mapa">⟳</button></span></div>
 <div class="ang"><div class="card anmap"><div class="rpc"><button id="rpb" class="btn sm" onclick="RP_toggle()">${AN.playing?"❚❚ Pausa":"▶ Reproducir"}</button>${[.5,1,2,4].map(x=>`<button class="rps${AN.sp==x?" on":""}" onclick="AN.sp=${x};document.querySelectorAll('.rps').forEach(b=>b.classList.toggle('on',b.textContent=='${x}x'))">${x}x</button>`).join("")}<button class="rps${AN.follow?" on":""}" onclick="AN.follow=!AN.follow;anRender()" title="Cámara que sigue al auto">🎥 Seguir</button>${AN.follow?`<button class="rps" onclick="AN.fz=Math.max(60,(AN.fz||220)/1.5);RP_frame()">＋</button><button class="rps" onclick="AN.fz=Math.min(900,(AN.fz||220)*1.5);RP_frame()">－</button>`:""}<span id="rpt" class="mono rpt">0.000</span></div>
 <input type="range" id="rpr" class="rr" min="0" max="${Math.round(A.t[A.t.length-1])}" value="${Math.round(AN.rt||0)}" style="--p:0%" oninput="AN.rt=+this.value;RP_frame()">
 <div id="anm"></div><div id="edbw"></div><div class="rph"><div id="rha"></div>${B?'<div id="rhb"></div>':""}</div><div class="anleg">${AN.mode=="delta"&&B?'<span><i style="background:#35e06b"></i>ganás tiempo</span><span><i style="background:#ff3b30"></i>perdés tiempo</span><span><i style="background:#cfcfd6"></i>referencia</span>':AN.mode=="speed"?'<span><i style="background:linear-gradient(90deg,#3aa0ff,#35e06b,#ffd21f,#ff3b30)"></i>lenta → rápida</span>':'<span>Color por marcha</span>'}</div></div>
 <div class="card"><div id="anr" class="anrd mono">Tocá o pasá el dedo sobre los gráficos para ver cada punto de la vuelta en el mapa.</div><div id="anc"></div></div></div>
 ${tp.length?`<div class="card gcard"><div class="gtt">DÓNDE ESTÁ EL TIEMPO</div><ul>${tp.join("")}</ul></div>`:""}${B?segCard(A,B):""}
 <div class="card"><b>Zonas de frenada</b><div class="sub" style="margin:2px 0 8px">Detectadas en la vuelta analizada${B?" y comparadas con la referencia":""}. "≈ C" indica la curva más cercana del mapa.</div><div style="overflow-x:auto"><table class="antb"><tr><th>#</th><th>Curva</th><th>Inicio</th><th>V. entrada</th><th>V. mínima</th>${B?"<th>Punto de frenada</th><th>V. mín. ref.</th><th>Tiempo</th>":""}</tr>
 ${rows.map(r=>`<tr><td class="v">${r.k}</td><td>${r.cn?"≈ C"+r.cn:"—"}</td><td class="v">${Math.round(r.d)} m</td><td class="v">${Math.round(r.vin)}</td><td class="v">${Math.round(r.mv)}</td>${B?`<td>${r.bd==null?"—":Math.abs(r.bd)<5?"igual":r.bd>0?`<span class="bad">${Math.round(r.bd)} m antes</span>`:`<span class="ok">${Math.round(-r.bd)} m después</span>`}</td><td class="v">${r.bmv!=null?Math.round(r.bmv):"—"}</td><td class="v ${r.dt==null?"":r.dt>0?"bad":"ok"}">${r.dt==null?"—":(r.dt>0?"+":"−")+Math.abs(r.dt).toFixed(2)}</td>`:""}</tr>`).join("")}</table></div></div>`;
 drawMap();$("#edbw").innerHTML=edgeBar();drawCharts();RP_frame()}
window.AN_set=(k,v)=>{AN[k]=v;if(k=="a"||k=="b"||k=="track")AN.rt=0;if(k=="track"){AN.a=null;AN.b=null;AN.zoom=null}if(k=="a"){AN.b=null;AN.zoom=null}if(k=="b"&&v===""&&AN.mode=="delta")AN.mode="speed";if(k=="b"&&v&&AN.mode!="delta")AN.mode="delta";AN.cur=null;anRender()};
window.AN=AN;window.anRender=()=>anRender();

function rng(){const z=AN.zoom||[0,AN.len];return[Math.max(0,z[0]-60),Math.min(AN.len,z[1]+60)]}
/* ---------- pista: bordes calibrados o aproximados ---------- */
const EK=t=>"re25edge_"+t,getE=t=>{try{return JSON.parse(localStorage.getItem(EK(t))||"{}")}catch(e){return{}}},setE=(t,o)=>{try{localStorage.setItem(EK(t),JSON.stringify(o))}catch(e){}};
/* la calibración guarda la geometría del borde (no la vuelta), así sobrevive aunque se borren las vueltas */
window.AN_edge=(side)=>{const e=getE(AN.track);if(side=="clear"){setE(AN.track,{w:e.w});toast("Bordes de pista borrados")}else{const tr=trace(AN.a);if(!tr){toast("Esa vuelta no tiene trazado");return}
 const len=AN.len,R=resample(tr,len);e[side]=AN.a;e[side+"g"]={len,x:R.x.map(v=>Math.round(v*10)),z:R.z.map(v=>Math.round(v*10))};setE(AN.track,e);toast(side=="L"?"Borde izquierdo guardado":"Borde derecho guardado")}anRender()};
const edgeG=(e,k,len)=>{const g=e[k+"g"];if(!g)return null;const N=Math.floor(len/STEP)+1,f=g.x.length/N;const x=[],z=[];for(let i=0;i<N;i++){const j=Math.min(g.x.length-1,Math.round(i*f));x.push(g.x[j]/10);z.push(g.z[j]/10)}return{x,z}};
const _expAll=expAll;expAll=function(){const E={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("re25edge_"))E[k]=localStorage.getItem(k)}
 dl(`race-engineer-25_${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({app:"RE25",ver:4,setups:H.map(pack),times:T,edges:E},null,1));toast("Copia guardada (incluye los bordes calibrados)")};
const _imp=impFile;impFile=function(inp){const f=inp.files[0];if(f){const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);let n=0;Object.entries(o.edges||{}).forEach(([k,v])=>{if(/^re25edge_-?\d+$/.test(k)){localStorage.setItem(k,v);n++}});if(n)setTimeout(()=>toast(n+" circuitos calibrados importados"),2600)}catch(e){}};r.readAsText(f)}_imp(inp)};
window.AN_width=w=>{const e=getE(AN.track);e.w=w;setE(AN.track,e);anRender()};
function trackModel(len){const e=getE(AN.track),N=AN.A.d.length;
 const gl=edgeG(e,"L",len),gr=edgeG(e,"R",len),LR=gl&&gr?[gl,gr]:e.L&&e.R&&trace(e.L)&&trace(e.R)?[resample(trace(e.L),len),resample(trace(e.R),len)]:null;
 if(LR){const[L,Rr]=LR,HW=1.0;/* el juego envía el centro del auto: con la rueda sobre la línea, el borde está ~1 m más afuera */
  const Lp=[],Rp=[],C=[];for(let i=0;i<L.x.length;i++){const lx=L.x[i],lz=L.z[i],rx=Rr.x[i],rz=Rr.z[i],dx=lx-rx,dz=lz-rz,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;Lp.push([lx+ux*HW,lz+uz*HW]);Rp.push([rx-ux*HW,rz-uz*HW]);C.push([(lx+rx)/2,(lz+rz)/2])}
  return{cal:true,L:Lp,R:Rp,C}}
 // aproximado: promedio de las vueltas grabadas en el circuito, con ancho fijo
 const ids=allLaps().filter(l=>l.track==AN.track).slice(-10).map(l=>l.id),RS=ids.map(id=>trace(id)).filter(Boolean).map(t=>resample(t,len));if(!RS.length)RS.push(AN.A);
 let C=[];for(let i=0;i<N;i++){let x=0,z=0,n=0;RS.forEach(R=>{if(i<R.x.length){x+=R.x[i];z+=R.z[i];n++}});C.push([x/n,z/n])}
 const W=+(e.w||14),sm=C.map((p,i)=>{let x=0,z=0,n=0;for(let k=-3;k<=3;k++){const q=C[(i+k+N)%N];x+=q[0];z+=q[1];n++}return[x/n,z/n]});
 const L=[],Rr=[];for(let i=0;i<N;i++){const a=sm[(i-1+N)%N],b=sm[(i+1)%N],tx=b[0]-a[0],tz=b[1]-a[1],tl=Math.hypot(tx,tz)||1,nx=-tz/tl*W/2,nz=tx/tl*W/2;L.push([sm[i][0]+nx,sm[i][1]+nz]);Rr.push([sm[i][0]-nx,sm[i][1]-nz])}
 return{cal:false,L,R:Rr,C:sm,W}}
function drawMap(){const A=AN.A,B=AN.B,[d0,d1]=rng(),i0=at(A,d0),i1=at(A,d1),r=AN.rot*Math.PI/180,co=Math.cos(r),si=Math.sin(r),tm=trackModel(AN.len);AN.tm=tm;
 const Q=p=>[p[0]*co-p[1]*si,p[0]*si+p[1]*co],P=(R,i)=>Q([R.x[i],R.z[i]]);
 const pts=[];for(let i=i0;i<=i1;i++){pts.push(Q(tm.L[i]),Q(tm.R[i]))}
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys),pad=Math.max(Mx-mx,My-my)*.04+8;
 AN.map={mx:mx-pad,my:my-pad,W:Mx-mx+2*pad,H:My-my+2*pad,P};
 const path=(arr,a,b)=>{let d="";for(let i=a;i<=b;i++){const q=Q(arr[i]);d+=(i==a?"M":"L")+q[0].toFixed(2)+" "+q[1].toFixed(2)}return d};
 const full=!AN.zoom,a=i0,b=i1;let poly=path(tm.L,a,b);for(let i=b;i>=a;i--){const q=Q(tm.R[i]);poly+="L"+q[0].toFixed(2)+" "+q[1].toFixed(2)}if(full)poly+="Z";
 let s=`<svg viewBox="${AN.map.mx} ${AN.map.my} ${AN.map.W} ${AN.map.H}" class="anms" preserveAspectRatio="xMidYMid meet"><path d="${poly}" fill="#2b2b31" stroke="none"/>
 <path d="${path(tm.L,a,b)}${full?"Z":""}" class="ane" fill="none" stroke="#e8e8ee"/><path d="${path(tm.R,a,b)}${full?"Z":""}" class="ane" fill="none" stroke="#e8e8ee"/>
 <path d="${path(tm.C,a,b)}" class="anc" fill="none" stroke="#7b7b85"/>`;
 if(B){let p="";for(let i=a;i<=b;i++){const q=P(B,i);p+=(i==a?"M":"L")+q[0].toFixed(2)+" "+q[1].toFixed(2)}s+=`<path d="${p}" id="lnB" fill="none" stroke="#cfcfd6" stroke-opacity=".8" stroke-linejoin="round"/>`}
 const vmin=Math.min(...A.v.slice(a,b+1)),vmax=Math.max(...A.v.slice(a,b+1)),GC=["#888","#3aa0ff","#2ad0c8","#35e06b","#a3e635","#ffd21f","#ff9f1c","#ff3b30","#ff4fd8"];
 s+=`<g id="lnA" stroke-linecap="round">`;for(let i=a;i<b;i++){let c;if(AN.mode=="delta"&&B){const w=4,x0=Math.max(a,i-w),x1=Math.min(b,i+w),g=(A.t[x1]-B.t[x1])-(A.t[x0]-B.t[x0]);c=g>8?"#ff3b30":g<-8?"#35e06b":"#ffd21f"}else if(AN.mode=="gear")c=GC[Math.max(0,Math.min(8,A.g[i]))];else c=`hsl(${220-(A.v[i]-vmin)/Math.max(1,vmax-vmin)*220},90%,55%)`;
  const p=P(A,i),q=P(A,i+1);s+=`<line x1="${p[0].toFixed(2)}" y1="${p[1].toFixed(2)}" x2="${q[0].toFixed(2)}" y2="${q[1].toFixed(2)}" stroke="${c}"/>`}s+=`</g><g id="ancn"></g>`;
 s+=`<circle id="anpb" fill="#cfcfd6" stroke="#000" style="display:none"/><circle id="anpa" fill="#e10600" stroke="#fff" style="display:none"/></svg>`;
 $("#anm").innerHTML=s;setView(AN.map.mx,AN.map.my,AN.map.W,AN.map.H)}
/* grosores según el zoom: la pista se dibuja en metros reales, las líneas no bajan de un mínimo en pantalla */
function setView(x,y,w,h){const sv=$("#anm svg");if(!sv)return;sv.setAttribute("viewBox",`${x} ${y} ${w} ${h}`);const px=sv.clientWidth||400,u=Math.max(w/px,h/(sv.clientHeight||px));AN.vu=u;
 sv.querySelectorAll(".ane").forEach(e=>e.setAttribute("stroke-width",Math.max(.25,1.2*u)));sv.querySelectorAll(".anc").forEach(e=>{e.setAttribute("stroke-width",Math.max(.15,u));e.setAttribute("stroke-dasharray",`${4*u} ${4*u}`)});
 const la=$("#lnA");if(la)la.setAttribute("stroke-width",Math.max(1,3*u));const lb=$("#lnB");if(lb)lb.setAttribute("stroke-width",Math.max(.7,1.8*u));
 [["#anpa",6],["#anpb",5]].forEach(([k,r])=>{const c=$(k);if(c){c.setAttribute("r",Math.max(1.4,r*u));c.setAttribute("stroke-width",1.2*u)}});
 const A=AN.A,[d0,d1]=rng();let g="";const sw=u*3.2;AN.C.forEach(c=>{if(c.d<d0||c.d>d1)return;const i=at(A,c.d),p=AN.map.P(A,i),q=AN.map.P(A,Math.min(A.d.length-1,i+2)),tx=q[0]-p[0],ty=q[1]-p[1],tl=Math.hypot(tx,ty)||1;
  const off=Math.max(sw*4,(AN.tm.W||14)*.9),nx=-ty/tl*off,ny=tx/tl*off;g+=`<g transform="translate(${(p[0]+nx).toFixed(2)} ${(p[1]+ny).toFixed(2)})"><circle r="${sw*1.9}" fill="#0b0b0d" stroke="#e10600" stroke-width="${sw*.35}"/><text y="${sw*.75}" text-anchor="middle" style="font:700 ${sw*2}px ui-monospace,monospace;fill:#fff">${c.n}</text></g>`});$("#ancn").innerHTML=g}
function edgeBar(){const e=getE(AN.track),tm=AN.tm;return`<div class="edb"><span class="${tm&&tm.cal?"ok":""}">${tm&&tm.cal?"✓ Bordes de pista calibrados":"Bordes aproximados"}</span>${tm&&!tm.cal?`<label>Ancho <input type="range" min="10" max="20" step="1" value="${e.w||14}" onchange="AN_width(+this.value)"> <b class="mono">${e.w||14} m</b></label>`:""}<button class="rps" onclick="AN_edge('L')">Esta vuelta = borde izq.${e.L==AN.a?" ✓":""}</button><button class="rps" onclick="AN_edge('R')">Esta vuelta = borde der.${e.R==AN.a?" ✓":""}</button>${e.L||e.R?`<button class="rps" onclick="AN_edge('clear')">Borrar bordes</button>`:""}<button class="rps" onclick="$('#edh').classList.toggle('on')">?</button><div id="edh" class="edh">El juego envía la posición exacta del auto, pero no los límites de la pista. Sin calibrar, el asfalto se dibuja alrededor del promedio de tus vueltas con el ancho elegido: sirve para comparar trazadas entre vueltas, pero los bordes no son exactos. Para bordes reales, hacé una vuelta lenta con las ruedas de ese lado apoyadas sobre la línea blanca izquierda (sin pisar el piano ni salirte) y otra igual sobre la derecha. Pueden ser inválidas. La app compensa el medio ancho del auto. Marcá cada una acá. Se hace una sola vez por circuito.</div></div>`}

function drawCharts(){const A=AN.A,B=AN.B,[d0,d1]=rng(),i0=at(A,d0),i1=at(A,d1),W=Math.max(360,Math.min(900,($("#anc").clientWidth||700))),L=40,Rr=10,X=d=>L+(d-d0)/(d1-d0)*(W-L-Rr);
 const panels=[];if(B)panels.push({k:"delta",n:"Diferencia acumulada (s) · arriba = la analizada va detrás",h:80,f:R=>null});panels.push({k:"v",n:"Velocidad (km/h)",h:130},{k:"th",n:"Acelerador (%)",h:60,lo:0,hi:100},{k:"br",n:"Freno (%)",h:60,lo:0,hi:100},{k:"g",n:"Marcha",h:60,lo:0,hi:8});
 let y=6,s="";const geo=[];
 panels.forEach(p=>{const top=y,bot=y+p.h;let lo=p.lo,hi=p.hi,dv=[];
  if(p.k=="delta"){for(let i=i0;i<=i1;i++)dv.push((A.t[i]-B.t[i])/1000);const m=Math.max(.05,...dv.map(Math.abs));lo=-m;hi=m}
  else if(lo==null){const all=A[p.k].slice(i0,i1+1).concat(B?B[p.k].slice(i0,i1+1):[]);lo=Math.max(0,Math.min(...all)-10);hi=Math.max(...all)+10}
  const Y=v=>bot-(v-lo)/(hi-lo||1)*(p.h);geo.push({...p,top,bot,lo,hi,Y});
  s+=`<rect x="${L}" y="${top}" width="${W-L-Rr}" height="${p.h}" fill="#101013" stroke="#26262b"/><text x="${L+4}" y="${top+11}" style="font:10px ui-monospace,monospace;fill:#8d8d96">${p.n}</text>`;
  [lo,hi].forEach(v=>s+=`<text x="${L-4}" y="${Y(v)+3}" text-anchor="end" style="font:9px ui-monospace,monospace;fill:#6d6d76">${p.k=="delta"?(v>0?"+":"")+v.toFixed(2):Math.round(v)}</text>`);
  const line=(R,k,col,w,da)=>{let d="";for(let i=i0;i<=i1;i++)d+=(i==i0?"M":"L")+X(R.d[i]).toFixed(1)+" "+Y(R[k][i]).toFixed(1);return`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"${da?` stroke-dasharray="${da}"`:""}/>`};
  if(p.k=="delta"){let d="";for(let i=i0;i<=i1;i++)d+=(i==i0?"M":"L")+X(A.d[i]).toFixed(1)+" "+Y(dv[i-i0]).toFixed(1);s+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#555" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="#ffd21f" stroke-width="1.8"/>`}
  else{if(B)s+=line(B,p.k,"#cfcfd6",1.3);s+=line(A,p.k,"#e10600",1.8)}
  y=bot+8});
 AN.C.forEach(c=>{if(c.d<d0||c.d>d1)return;s+=`<line x1="${X(c.d)}" x2="${X(c.d)}" y1="6" y2="${y-8}" stroke="#e1060033"/><text x="${X(c.d)}" y="${y+6}" text-anchor="middle" style="font:700 9px ui-monospace,monospace;fill:#ff8a85">${c.n}</text>`});
 s+=`<line id="ancl" x1="0" x2="0" y1="6" y2="${y-8}" stroke="#fff" stroke-width="1" style="display:none"/>`;
 $("#anc").innerHTML=`<svg viewBox="0 0 ${W} ${y+12}" class="ancs" id="ancs">${s}</svg>`;AN.geo={X,d0,d1,L,W,Rr};
 const sv=$("#ancs"),mv=e=>{const r=sv.getBoundingClientRect(),px=(e.touches?e.touches[0].clientX:e.clientX)-r.left,vx=px/r.width*W;if(vx<L||vx>W-Rr)return;const D=d0+(vx-L)/(W-L-Rr)*(d1-d0);AN.playing&&RP_toggle();AN.rt=AN.A.t[at(AN.A,D)];RP_frame();e.cancelable&&e.touches&&e.preventDefault()};
 sv.addEventListener("pointermove",mv);sv.addEventListener("pointerdown",mv);sv.addEventListener("touchmove",mv,{passive:false})}
function cursor(D){const A=AN.A,B=AN.B,i=at(A,D),{X}=AN.geo,l=$("#ancl");l.setAttribute("x1",X(A.d[i]));l.setAttribute("x2",X(A.d[i]));l.style.display="";
 const pa=AN.map.P(A,i),ca=$("#anpa");ca.setAttribute("cx",pa[0]);ca.setAttribute("cy",pa[1]);ca.style.display="";
 if(B){const pb=AN.map.P(B,i),cb=$("#anpb");cb.setAttribute("cx",pb[0]);cb.setAttribute("cy",pb[1]);cb.style.display=""}
 const g=v=>v<0?"R":v==0?"N":v,dt=B?(A.t[i]-B.t[i])/1000:null;
 $("#anr").innerHTML=`<span>${Math.round(A.d[i])} m</span><span style="color:#ff6b62">${Math.round(A.v[i])} km/h · ${g(A.g[i])}ª · A ${Math.round(A.th[i])}% · F ${Math.round(A.br[i])}%</span>${B?`<span style="color:#cfcfd6">${Math.round(B.v[i])} km/h · ${g(B.g[i])}ª · A ${Math.round(B.th[i])}% · F ${Math.round(B.br[i])}%</span><span class="${dt>0?"bad":"ok"}">${dt>0?"+":"−"}${Math.abs(dt).toFixed(3)} s</span>`:""}`}


/* ---------- reproducción de la vuelta ---------- */
function idxT(R,t){let lo=0,hi=R.t.length-1;if(t<=R.t[0])return 0;if(t>=R.t[hi])return hi;while(hi-lo>1){const m=(lo+hi)>>1;if(R.t[m]<t)lo=m;else hi=m}return hi}
function wheel(st,col){return`<svg viewBox="-20 -20 40 40" class="rpw"><g transform="rotate(${(st||0)*0.9})"><path d="M-16 -4 a16 16 0 0 1 32 0 L12 6 L4 8 L-4 8 L-12 6Z" fill="#1d1d22" stroke="${col}" stroke-width="2.4"/><rect x="-4" y="-9" width="8" height="4" fill="${col}"/><rect x="-6" y="-1" width="12" height="7" rx="1.5" fill="#0b0b0d" stroke="#444"/></g></svg>`}
function hudCar(R,i,col,name,dt){const g=R.g[i]<0?"R":R.g[i]==0?"N":R.g[i];return`<div class="rhc" style="border-color:${col}"><div class="rhn" style="color:${col}">${name}${dt!=null?` <b class="${dt>0?"bad":"ok"}">${dt>0?"+":"−"}${Math.abs(dt).toFixed(3)}</b>`:""}</div><div class="rhi"><div class="rpp"><i style="height:${R.br[i]}%;background:#e10600"></i></div><div class="rpp"><i style="height:${R.th[i]}%;background:#35e06b"></i></div>${wheel(R.st[i],col)}<div class="rhg"><b>${g}</b><span>${Math.round(R.v[i])}<small> km/h</small></span></div></div></div>`}
window.RP_frame=function(){const A=AN.A,B=AN.B;if(!A||!$("#rpr"))return;const t=Math.max(0,Math.min(A.t[A.t.length-1],AN.rt||0));const ia=idxT(A,t),ib=B?idxT(B,t):0;
 const r=$("#rpr");r.value=Math.round(t);r.style.setProperty("--p",(t/A.t[A.t.length-1]*100)+"%");$("#rpt").textContent=fmtT(t);
 const pa=AN.map.P(A,ia),ca=$("#anpa");ca.setAttribute("cx",pa[0]);ca.setAttribute("cy",pa[1]);ca.style.display="";
 if(B){const pb=AN.map.P(B,ib),cb=$("#anpb");cb.setAttribute("cx",pb[0]);cb.setAttribute("cy",pb[1]);cb.style.display=""}
 const dt=B?(A.t[ia]-B.t[ia])/1000:null;$("#rha").innerHTML=hudCar(A,ia,"#ff4b40","Analizada",dt);if(B)$("#rhb").innerHTML=hudCar(B,ib,"#cfcfd6","Referencia",null);
 const {X,d0,d1}=AN.geo,l=$("#ancl");if(A.d[ia]>=d0&&A.d[ia]<=d1){l.setAttribute("x1",X(A.d[ia]));l.setAttribute("x2",X(A.d[ia]));l.style.display=""}else l.style.display="none";
 const gg=v=>v<0?"R":v==0?"N":v;$("#anr").innerHTML=`<span>${Math.round(A.d[ia])} m</span><span style="color:#ff6b62">${Math.round(A.v[ia])} km/h · ${gg(A.g[ia])}ª · A ${Math.round(A.th[ia])}% · F ${Math.round(A.br[ia])}%</span>${B?`<span style="color:#cfcfd6">${Math.round(B.v[ia])} km/h · ${gg(B.g[ia])}ª · A ${Math.round(B.th[ia])}% · F ${Math.round(B.br[ia])}%</span><span class="${dt>0?"bad":"ok"}">${dt>0?"+":"−"}${Math.abs(dt).toFixed(3)} s</span>`:""}`;
 if(AN.follow){const w=AN.fz||160;setView(pa[0]-w/2,pa[1]-w/2,w,w)}
 const tm=AN.tm;if(tm&&tm.cal){const L=AN.map.P({x:tm.L.map(p=>p[0]),z:tm.L.map(p=>p[1])},ia),Rr=AN.map.P({x:tm.R.map(p=>p[0]),z:tm.R.map(p=>p[1])},ia),w=Math.hypot(L[0]-Rr[0],L[1]-Rr[1])||1,dl=Math.hypot(pa[0]-L[0],pa[1]-L[1]);$("#rha .rhn").insertAdjacentHTML("afterend",`<div class="lat"><i style="left:${Math.max(0,Math.min(100,dl/w*100))}%"></i><span>${dl.toFixed(1)} m del borde izq. · ${(w-dl).toFixed(1)} m del der.</span></div>`)}};
window.RP_view=function(){const m=AN.map;setView(m.mx,m.my,m.W,m.H)};
let RPL=0;function RP_loop(ts){if(!AN.playing||page!="lap"){AN.playing=false;const b=$("#rpb");if(b)b.textContent="▶ Reproducir";return}
 if(RPL)AN.rt+=(ts-RPL)*AN.sp;RPL=ts;const end=AN.A.t[AN.A.t.length-1];if(AN.rt>=end){AN.rt=end;RP_frame();AN.playing=false;$("#rpb").textContent="▶ Reproducir";return}RP_frame();requestAnimationFrame(RP_loop)}
window.RP_toggle=function(){AN.playing=!AN.playing;const b=$("#rpb");if(b)b.textContent=AN.playing?"❚❚ Pausa":"▶ Reproducir";if(AN.playing){if(AN.rt>=AN.A.t[AN.A.t.length-1]-50)AN.rt=0;if(AN.zoom){AN.zoom=null;anRender();AN.playing=true;$("#rpb").textContent="❚❚ Pausa"}RPL=0;requestAnimationFrame(RP_loop)}};

/* ---------- tiempo por curva ---------- */
function segCard(A,B){const C=AN.C,len=AN.len;if(C.length<2)return"";const S=[];
 for(let k=0;k<C.length;k++){const a=k==0?0:(C[k-1].d+C[k].d)/2,b=k==C.length-1?len:(C[k].d+C[k+1].d)/2,ia=at(A,a),ib=at(A,b);S.push({n:C[k].n,a,b,dt:((A.t[ib]-B.t[ib])-(A.t[ia]-B.t[ia]))/1000})}
 const mx=Math.max(.05,...S.map(x=>Math.abs(x.dt)));
 return`<div class="card"><b>Tiempo por curva</b><div class="sub" style="margin:2px 0 8px">Diferencia de la vuelta analizada contra la referencia en cada tramo. Tocá una curva para acercar el mapa y los gráficos.</div><div class="sgl">${S.map(x=>`<button onclick='AN_set("zoom",[${Math.round(x.a)},${Math.round(x.b)}])'><span>Curva ${x.n}</span><i class="sgb"><em style="${x.dt>0?"left:50%":"right:50%"};width:${Math.abs(x.dt)/mx*50}%;background:${x.dt>0?"#ff3b30":"#35e06b"}"></em></i><b class="mono ${x.dt>0.005?"bad":x.dt<-0.005?"ok":""}">${x.dt>0?"+":"−"}${Math.abs(x.dt).toFixed(3)}</b></button>`).join("")}</div></div>`}

ICO.lap='<path d="M3 3v18h18"/><path d="M7 15l3-4 3 2 5-7"/><circle cx="18" cy="6" r="1.5"/>';
const li=SEC.findIndex(x=>x[0]=="live");SEC.splice(li+1,0,["lap","Análisis de Vueltas"]);
document.head.insertAdjacentHTML("beforeend",`<style>.gst.ansum{grid-template-columns:repeat(6,1fr)!important;margin:0 0 10px}.ansum em{font-style:normal;margin-left:4px}@media(max-width:800px){.gst.ansum{grid-template-columns:repeat(3,1fr)!important}}
.anzm{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;align-items:center}.anzm button{background:#17171b;border:1px solid #2b2b31;color:#ccc;border-radius:16px;padding:5px 12px;font:12px ui-monospace,monospace;cursor:pointer}.anzm button.on{background:var(--r);border-color:var(--r);color:#fff}.anmd{margin-left:auto;display:flex;gap:6px}
.ang{display:grid;grid-template-columns:minmax(280px,1fr) 1.7fr;gap:12px}@media(max-width:1000px){.ang{grid-template-columns:1fr}}.anms{width:100%;height:min(62vh,520px);display:block;background:#15301c;border-radius:6px}.anleg{display:flex;gap:12px;flex-wrap:wrap;font:11px ui-monospace,monospace;color:var(--m);margin-top:6px}.anleg i{display:inline-block;width:18px;height:4px;margin-right:5px;vertical-align:middle}
.ancs{width:100%;display:block;touch-action:pan-y;user-select:none}.anrd{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;min-height:20px;margin-bottom:6px;color:var(--m)}.antb{width:100%}.antb td,.antb th{white-space:nowrap}
.rpc{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.rps{background:#17171b;border:1px solid #2b2b31;color:#ccc;border-radius:14px;padding:4px 10px;font:12px ui-monospace,monospace;cursor:pointer}.rps.on{border-color:var(--r);color:#fff;background:#e1060033}.rpt{margin-left:auto;font-size:18px;color:#fff}
#rpr{margin:2px 0 10px}.rph{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.rhc{border:1px solid;border-radius:8px;padding:6px 8px;background:#101013}.rhn{font:700 11px ui-monospace,monospace;display:flex;justify-content:space-between}
.rhi{display:flex;align-items:center;gap:8px;margin-top:4px}.rpp{width:10px;height:46px;background:#0b0b0d;border:1px solid #2b2b31;border-radius:3px;display:flex;align-items:flex-end;overflow:hidden}.rpp i{display:block;width:100%}.rpw{width:46px;height:46px}
.rhg{display:flex;flex-direction:column;line-height:1}.rhg b{font:700 28px ui-monospace,monospace;color:#fff}.rhg span{font:700 13px ui-monospace,monospace;color:#ddd}.rhg small{font-size:9px;color:var(--m)}
.edb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:12px;color:var(--m)}.edb label{display:flex;align-items:center;gap:6px;text-transform:none;margin:0}.edb input{width:90px}.edh{display:none;font-size:12px;line-height:1.5;color:#ccc;background:#17171b;border-radius:6px;padding:8px;width:100%}.edh.on{display:block}
.lat{position:relative;height:6px;background:linear-gradient(90deg,#fff 0 3%,#2b2b31 3% 97%,#fff 97%);border-radius:3px;margin:6px 0 14px}.lat i{position:absolute;top:-3px;width:4px;height:12px;margin-left:-2px;background:#e10600;border-radius:2px}.lat span{position:absolute;top:8px;left:0;font:10px ui-monospace,monospace;color:var(--m);white-space:nowrap}
.sgl{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 14px}.sgl button{display:grid;grid-template-columns:70px 1fr 62px;align-items:center;gap:8px;background:none;border:0;border-bottom:1px solid #222;padding:6px 2px;color:#ccc;font:13px system-ui,sans-serif;cursor:pointer;text-align:left}.sgl button:hover{background:#17171b}
.sgb{position:relative;height:8px;background:#17171b;border-radius:4px}.sgb:after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#555}.sgb em{position:absolute;top:0;bottom:0;border-radius:4px}.sgl b{text-align:right}</style>`);
nav();if(location.hash=="#lap")go("lap");
})();
