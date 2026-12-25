/* ===================== Race Engineer 25 · App Android: recepción de telemetría ===================== */
(function(){
if(!window.RE)return;
const GT={0:0,2:1,13:2,3:3,29:4,30:5,27:6,5:7,4:8,6:9,17:10,7:11,10:12,9:13,26:14,11:15,20:16,12:17,15:18,19:19,16:20,31:21,32:22,14:23,39:11,40:10,41:14};
const GW=w=>w>=4?2:w==3?1:0;
const GS=s=>s>=1&&s<=4?3:s>=5&&s<=14?0:s>=15&&s<=17?1:s==18?2:3;
const STN=s=>s>=1&&s<=4?"Práctica":s>=5&&s<=9?"Clasificación":s>=10&&s<=14?"Clasificación sprint":s==15?"Carrera":s>=16&&s<=17?"Carrera":s==18?"Contrarreloj":"Sin sesión";
const WXN=["Despejado","Nubes ligeras","Nublado","Lluvia ligera","Lluvia fuerte","Tormenta"];
const SK=["wf","wr","don","doff","cf","cr","tf","tr","sf","sr","af","ab","rhf","rhr","bp","bb","pfr","pfl","prr","prl"];
const J=s=>{try{return JSON.parse(s)}catch(e){return null}};
const trName=t=>GT[t]!=null?CN[GT[t]][0]:(t>=0?"Circuito "+t:"—");
let ST=null,LAPS=[],SYNC=+(localStorage.getItem("re25sync")||0);

/* --- utilidades nativas --- */
dl=(name,txt)=>toast(RE.saveFile(name,txt));
cpTxt=t=>{RE.copy(t);toast("Código copiado")};
window.reBack=()=>{const d=$("#drw");if(d&&d.classList.contains("on")){cdr();return true}const c=$("#cpan");if(c&&c.classList.contains("on")){cTog(false);return true}if(page!="motor"){go("motor");return true}return false};

/* --- sincronización de vueltas con el Registro de Tiempos --- */
function sync(){const L=J(RE.laps(String(SYNC)))||[];if(!L.length)return;let n=0,last=null;
 L.forEach(l=>{SYNC=Math.max(SYNC,l.ts);const tr=GT[l.track];if(tr==null||l.type!="fly"||l.inv||!(l.ms>0))return;if(T.some(x=>x.id=="tel_"+l.id))return;
  T.push({id:"tel_"+l.id,tr,ms:l.ms,sid:"",sn:"Setup del juego",ses:GS(l.stype),wx:GW(l.weather),d:new Date(l.ts).toISOString(),nt:`Telemetría · vuelta ${l.lap}${l.s1?` · S1 ${fmtT(l.s1)} S2 ${fmtT(l.s2)} S3 ${fmtT(l.s3)}`:""}`,src:"tel",gs:l.setup||null,lid:l.id});n++;last=l});
 localStorage.setItem("re25sync",String(SYNC));if(n){saveT();toast(n>1?`${n} vueltas registradas`:`Vuelta registrada: ${fmtT(last.ms)} en ${trName(last.track)}`);if(page=="tiem")tRender()}}
setInterval(()=>{try{sync()}catch(e){}},4000);setTimeout(()=>{try{sync()}catch(e){}},800);

/* --- abrir el setup que usaste en el juego --- */
window.gameSetup=function(arr,track,stype,weather){const tr=GT[track];if(tr==null||!arr)return;const s={tr,wx:GW(weather),st:GS(stype)==1?4:0,style:0};const r=calc(s);
 const v={...r.v};SK.forEach((k,i)=>{const p=PM[k];v[k]=+Math.max(p.min,Math.min(p.max,+arr[i])).toFixed(dec(k))});
 sel={...s};cur={sel:{...s},...r,v0:{...r.v},v};cur.sc=SCF(v,s);go("motor");toast("Setup del juego cargado: los valores en amarillo difieren del setup generado")};

/* --- sección Conexión --- */
const dot=c=>`<span class="lvdot" style="background:${c};box-shadow:0 0 12px ${c}"></span>`;
function stateOf(s){if(!s)return["#666","Sin datos"];if(s.error)return["#ff3b30","Error: "+s.error];if(!s.listening)return["#666","Recepción detenida"];
 if(s.age<0||s.age>3000)return["#e8c33a",s.packets?"Sin datos hace "+Math.round(s.age/1000)+" s (¿el juego está en pausa o en el menú?)":"Esperando datos del juego…"];
 if(s.format!=2025)return["#ff3b30",`Llegan datos en formato ${s.format}: cambiá UDP Format a 2025 en el juego`];return["#35e06b","Recibiendo telemetría"]}
R.live=function(){M.innerHTML=`<h2>Conexión al Juego</h2><p class="sub">Recibe la telemetría de F1 25 desde el juego y guarda cada vuelta automáticamente.</p>
 <div class="card lvst"><div id="lvs"></div></div><div id="lvc"></div><div id="lvd"></div><div id="lvl"></div>`;lvRender(true)};
function lvRender(full){if(page!="live")return;const s=ST=J(RE.status());if(!s)return;const [c,t]=stateOf(s),on=c=="#35e06b";
 $("#lvs").innerHTML=`<div class="lvh">${dot(c)}<b>${t}</b></div><div class="gst" style="margin:12px 0 0"><div><b class="mono">${s.ip||(s.pc?"sin red":"sin WiFi")}</b><span>${s.pc?"IP de la PC":"IP del celular"}</span></div><div><b class="mono">${s.port}</b><span>puerto UDP</span></div><div><b>${s.pps}</b><span>paquetes/s</span></div><div><b>${s.saved}</b><span>vueltas en esta sesión</span></div></div>
 <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${s.listening?`<button class="btn sm s" onclick="RE.stop();setTimeout(()=>lvRender(true),400)">Detener recepción</button>`:`<button class="btn sm" onclick="RE.start();setTimeout(()=>lvRender(true),800)">Iniciar recepción</button>`}</div>`;
 if(full||!on)$("#lvc").innerHTML=on?"":`<div class="card gcard"><div class="gtt">CONFIGURACIÓN EN EL JUEGO</div><ol class="lvsteps"><li>Todos los dispositivos deben estar conectados a la <b>misma red</b> (la consola o la PC del juego pueden ir por cable).</li><li>En F1 25: <b>Ajustes → Ajustes de telemetría</b>.</li>
 <li><table class="gt"><tr><td>UDP Telemetry</td><td class="v">On</td></tr><tr><td>UDP Broadcast Mode</td><td class="v">Off</td></tr><tr><td>UDP IP Address</td><td class="v" style="color:#ffd21f">${s.ip||(s.pc?"(conectá la PC a la red)":"(conectá el celular al WiFi)")}</td></tr><tr><td>UDP Port</td><td class="v">${s.port}</td></tr><tr><td>UDP Send Rate</td><td class="v">20Hz</td></tr><tr><td>UDP Format</td><td class="v">2025</td></tr></table></li>
 <li>Entrá a una sesión: el indicador de arriba se pone verde.</li></ol><div class="sub" style="margin:8px 0 0">${s.pc?"Si la IP de la PC cambia, actualizala en el juego. Una posibilidad es fijarla en el router (reserva de DHCP). Si Windows pregunta por el firewall, permití el acceso en redes privadas.":"Si la IP del celular cambia, actualizala en el juego. Una posibilidad es fijarla en el router (reserva de DHCP)."}</div></div>`;
 $("#lvd").innerHTML=s.track<0&&!s.packets?"":`<div class="card"><div class="lvh2"><b>${trName(s.track)}</b><span class="sub" style="margin:0">${STN(s.stype)} · ${WXN[s.weather]||""} · Pista ${s.ttemp}° · Aire ${s.atemp}°</span></div>
 <div class="lvg"><div class="lvbig"><span>Vuelta</span><b class="mono">${s.lap||"—"}${s.tlaps>1?" / "+s.tlaps:""}</b></div><div class="lvbig"><span>Tiempo actual${s.inv?' <em class="bad">inválida</em>':""}</span><b class="mono">${fmtT(s.cur)}</b></div><div class="lvbig"><span>Última vuelta</span><b class="mono">${s.last?fmtT(s.last):"—"}</b></div><div class="lvbig"><span>Posición</span><b class="mono">${s.pos||"—"}</b></div></div>
 <div class="lvg"><div class="lvbig"><span>Velocidad</span><b class="mono">${s.speed}<small> km/h</small></b></div><div class="lvbig"><span>Marcha</span><b class="mono">${s.gear<0?"R":s.gear==0?"N":s.gear}</b></div>
 <div class="lvbig"><span>Acelerador / Freno</span><div class="lvbar"><i style="width:${s.thr}%;background:#35e06b"></i></div><div class="lvbar"><i style="width:${s.brk}%;background:#e10600"></i></div></div>
 <div class="lvbig"><span>Neumáticos (°C · psi)</span><div class="lvty">${[2,3,0,1].map(k=>`<div style="border-color:${s.tsurf[k]>105?"#ff3b30":s.tsurf[k]<80?"#3aa0ff":"#35e06b"}">${s.tsurf[k]}°<small>${s.tpress[k]}</small></div>`).join("")}</div></div></div></div>`;
 if(full){const L=(J(RE.laps("0"))||[]).slice(-40).reverse();LAPS=L;
  $("#lvl").innerHTML=`<div class="card"><b>Vueltas recibidas</b><div class="sub" style="margin:2px 0 8px">Las vueltas válidas se suman solas al Registro de Tiempos. Espacio usado: ${(s.bytes/1048576).toFixed(1)} MB.</div>${L.length?`<table><tr><th>Circuito</th><th>Sesión</th><th>Vuelta</th><th>Tiempo</th><th>Sectores</th><th></th></tr>${L.map((l,k)=>`<tr><td>${trName(l.track)}</td><td>${STN(l.stype)}</td><td class="v">${l.lap}</td><td class="v${l.inv?" bad":""}">${fmtT(l.ms)}${l.inv?" ✕":""}${l.type!="fly"?` <span class="sub" style="margin:0">(${l.type=="out"?"salida":l.type=="in"?"entrada":"boxes"})</span>`:""}</td><td class="mono" style="font-size:11px">${l.s1?fmtT(l.s1)+" · "+fmtT(l.s2)+" · "+fmtT(l.s3):"—"}</td><td>${l.setup&&GT[l.track]!=null?`<button class="btn sm s" onclick="const l=LAPS_[${k}];gameSetup(l.setup,l.track,l.stype,l.weather)">Ver setup</button>`:""}</td></tr>`).join("")}</table>`:'<div class="sub" style="margin:0">Todavía no se recibió ninguna vuelta completa.</div>'}
  <div style="margin-top:10px"><button class="btn sm s" onclick="if(confirm('¿Borrar todas las vueltas y trazados recibidos? Los tiempos ya pasados al Registro se conservan.')){RE.clearData();lvRender(true)}">Borrar datos de telemetría</button></div></div>`;window.LAPS_=L}}
setInterval(()=>{if(page=="live"&&!document.hidden)lvRender(false)},500);
setInterval(()=>{if(page=="live"&&!document.hidden)lvRender(true)},10000);
ICO.live='<path d="M5 12a7 7 0 0 1 14 0"/><path d="M8.5 12a3.5 3.5 0 0 1 7 0"/><circle cx="12" cy="12" r="1.2"/><path d="M12 13v8"/>';
SEC.splice(1,0,["live","Conexión al Juego"]);
/* indicador de conexión en la barra superior */
const _hud=hud;hud=function(){const s=J(RE.status()),[c]=stateOf(s);return _hud().replace("[SYS.ACTIVE]",`<span onclick="go('live')" style="cursor:pointer">${dot(c)} <b class="hst">${c=="#35e06b"?"CONECTADO":"SIN DATOS"}</b></span>`)};
document.head.insertAdjacentHTML("beforeend",`<style>.lvdot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:8px;vertical-align:middle}.lvh{display:flex;align-items:center;font-size:16px}.lvh2{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.lvg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}.lvbig{background:#17171b;border:1px solid #2b2b31;border-radius:8px;padding:10px}.lvbig span{display:block;font-size:11px;color:var(--m);margin-bottom:4px}.lvbig b{font-size:22px;color:#fff}.lvbig small{font-size:12px;color:var(--m)}
.lvbar{height:8px;background:#0b0b0d;border-radius:4px;overflow:hidden;margin:6px 0}.lvbar i{display:block;height:100%}.lvty{display:grid;grid-template-columns:1fr 1fr;gap:4px}.lvty div{border:2px solid;border-radius:6px;text-align:center;font:700 13px ui-monospace,monospace;color:#fff;padding:3px}.lvty small{display:block;font-size:10px;color:var(--m)}
.lvsteps{padding-left:18px;line-height:1.6}#lvl table{width:100%}@media(max-width:700px){.lvst .gst{grid-template-columns:1fr 1fr}#lvl td:nth-child(5),#lvl th:nth-child(5),#lvl td:nth-child(2),#lvl th:nth-child(2){display:none}#lvl td,#lvl th{padding:6px 4px}}.lvsteps li{margin:6px 0}</style>`);
nav();if(location.hash=="#live")go("live");
})();
