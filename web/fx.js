/* ===================== Race Engineer 25 · Intro, transiciones y sonido =====================
   Todo el audio se sintetiza en tiempo real con Web Audio (sin archivos ni grabaciones).
   Motor: V6 1.6 turbo híbrido, 4 tiempos → 3 explosiones por vuelta del cigüeñal.
   Frecuencia de encendido = rpm/60 × 3 (a 11.000 rpm ≈ 550 Hz). Las órdenes de motor
   (0,5 · 1 · 1,5 · 3 · 4,5 · 6 …) se generan como armónicos de rpm/120 (un ciclo completo). */
(function(){
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let ctx=null,master=null,NB=null;
const FX={on:LS("re25snd")!=="0"};window.FX=FX;FX._tap=()=>{const c=ac(),d=c.createMediaStreamDestination();master.connect(d);return d.stream};
function ac(){if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ctx=new C({latencyHint:"interactive"})}catch(e){return null}
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=8;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.15;
  master=ctx.createGain();master.gain.value=FX.on?.9:0;master.connect(comp);comp.connect(ctx.destination)}
 if(ctx.state=="suspended")ctx.resume().catch(()=>{});return ctx}
const unlock=()=>{ac()};["pointerdown","keydown","touchstart"].forEach(e=>document.addEventListener(e,unlock,{capture:true,passive:true}));
function noiseBuf(){if(NB)return NB;const n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return NB=b}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function tone(f,dur,type,vol,f2,when,dest){const c=ac();if(!c||!FX.on)return;const t=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);env(g,t,.004,vol||.2,dur);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+dur+.06)}
function noise(dur,f,q,vol,f2,when,type){const c=ac();if(!c||!FX.on)return;const t=c.currentTime+(when||0),s=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf();bp.type=type||"bandpass";bp.Q.value=q;bp.frequency.setValueAtTime(f,t);if(f2)bp.frequency.exponentialRampToValueAtTime(f2,t+dur);env(g,t,Math.min(.025,dur/3),vol,dur);s.connect(bp);bp.connect(g);g.connect(master);s.start(t,Math.random()*1.5);s.stop(t+dur+.06)}

/* ---------- efectos de interfaz ---------- */
Object.assign(FX,{
 tick(){tone(2400,.03,"square",.022,1500);noise(.018,5200,2.5,.035)},
 press(){tone(170,.13,"sine",.22,80);tone(1250,.045,"triangle",.05);noise(.05,2600,1.2,.06)},
 whoosh(){noise(.34,260,.8,.2,3800);noise(.22,5000,1.5,.04,1200,.05);tone(95,.26,"sine",.07,42)},
 slide(p){tone(420+p*1100,.022,"triangle",.035)},
 toggle(on){tone(on?760:1140,.055,"sine",.08);tone(on?1140:760,.07,"sine",.07,null,.055)},
 chime(){tone(1046.5,.16,"sine",.07);tone(1568,.26,"sine",.06,null,.08);tone(2093,.3,"sine",.025,null,.16)},
 del(){tone(520,.09,"triangle",.07,260);tone(300,.14,"triangle",.06,150,.08)},
 light(){tone(1046,.1,"sine",.07);tone(523,.16,"square",.03)},
 mapOpen(n){noise(.5,180,.9,.16,2600);tone(55,.5,"sine",.22,110);tone(880,.35,"sine",.03,1760,.1);const k=Math.min(24,n||16);for(let i=0;i<k;i++)tone(700+i*55,.05,"triangle",.035,null,.32+i*.045)},
 mapClose(){noise(.35,2400,.9,.12,200);tone(120,.3,"sine",.12,50)},
 ping(){tone(1480,.32,"sine",.09,1320);tone(1480,.28,"sine",.03,1320,.13);tone(2960,.08,"sine",.02);noise(.015,6000,2,.04)},
 boom(){noise(.9,180,.7,.35,60);tone(60,.6,"sine",.25,32);noise(.25,3000,.6,.12,600)},
 set(on){FX.on=on;LS("re25snd",on?"1":"0");const c=ac();if(c)master.gain.setTargetAtTime(on?.9:0,c.currentTime,.03);if(!on&&ENG.cur){ENG.cur.stop();ENG.cur=null}else if(on&&window.AN&&AN.playing)ENG.playing(true);if(on)FX.toggle(true);document.querySelectorAll(".sndx").forEach(b=>b.innerHTML=sndLbl())}
});
const sndLbl=()=>{const t=FX.on?"🔊 SONIDO":"🔈 SILENCIO";return window.RE25_tr&&window.I18N&&I18N.lang=="en"?RE25_tr(t):t};

/* ---------- motor a partir de una grabación real (síntesis por granos) ----------
   El audio lo carga el usuario una vez (queda guardado solo en su dispositivo). Al cargarlo se mide, cada 50 ms,
   la frecuencia de giro (orden 1 = rpm/60) y el nivel. En la reproducción se encadenan fragmentos de 100 ms
   de la grabación con las rpm y la carga más parecidas a las del auto, ajustando levemente el tono. */
const IDB=(mode,f)=>new Promise((res,rej)=>{const r=indexedDB.open("re25",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onerror=()=>rej(r.error);
 r.onsuccess=()=>{const tx=r.result.transaction("kv",mode),st=tx.objectStore("kv"),q=f(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)}});
const GR={buf:null,ana:null,ready:false,loading:null};
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const p=i+k,q=p+len/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function analyze(d,sr){const N=4096,M=8192,hop=Math.round(.05*sr),win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),pos=[],f=[],lev=[];
 const re=new Float32Array(M),im=new Float32Array(M),L=new Float32Array(M/2);
 for(let i=0;i+N<d.length;i+=hop){re.fill(0);im.fill(0);let e=0;for(let k=0;k<N;k++){const v=d[i+k];re[k]=v*win[k];e+=v*v}fft(re,im);for(let k=0;k<M/2;k++)L[k]=Math.log(Math.hypot(re[k],im[k])+1e-9);
  let best=0,bf=180;for(let c=110;c<=215;c+=.5){let sc=0;for(let h=1;h<=6;h++){const j=Math.round(c*h*M/sr);sc+=Math.max(L[j-1],L[j],L[j+1])}if(sc>best||c==110){best=sc;bf=c}}
  pos.push(i+N/2);f.push(bf);lev.push(Math.sqrt(e/N))}
 const fm=f.map((_,i)=>{const w=f.slice(Math.max(0,i-2),i+3).sort((a,b)=>a-b);return w[w.length>>1]});
 const ll=lev.map(v=>Math.log(v+1e-6)),so=[...ll].sort((a,b)=>a-b),lo=so[Math.floor(so.length*.05)],hi=so[Math.floor(so.length*.95)];
 return{pos,f:fm,ln:ll.map(v=>Math.max(0,Math.min(1,(v-lo)/((hi-lo)||1)))),sr}}
async function grLoad(ab){const c=ac();if(!c)return false;const a=await c.decodeAudioData(ab.slice(0));const n=a.length,d=new Float32Array(n);
 for(let ch=0;ch<a.numberOfChannels;ch++){const x=a.getChannelData(ch);for(let i=0;i<n;i++)d[i]+=x[i]/a.numberOfChannels}
 let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(d[i]));if(pk>0)for(let i=0;i<n;i++)d[i]/=pk*1.05;
 const b=c.createBuffer(1,n,a.sampleRate);b.copyToChannel(d,0);GR.buf=b;GR.ana=analyze(d,a.sampleRate);GR.ready=true;return true}
GR.init=()=>GR.loading||(GR.loading=IDB("readonly",st=>st.get("motor")).then(ab=>ab?grLoad(ab):false).catch(()=>false));
function Engine(){if(!GR.ready)return null;const c=ac();if(!c)return null;const A=GR.ana,NF=A.f.length,G=.1,H=.05,HC=new Float32Array(64).map((_,i)=>Math.sin(Math.PI*i/63)**2);
 const out=c.createGain();out.gain.value=0;out.connect(master);let tf=180,tt=0,tv=0,last=-1,next=c.currentTime+.06,lg=null,cutT=0,alive=true;
 const step=Math.max(1,Math.round(H*A.sr/((A.pos[1]-A.pos[0])||1)));
 const grain=at=>{let bk=0,bd=1e9;const want=.25+.75*tt;for(let k=0;k<NF;k++){let d=Math.abs(Math.log(A.f[k]/tf))*25+Math.abs(A.ln[k]-want)*1.2;if(last>=0&&(k==last+1||k==last+step))d-=.45;if(d<bd){bd=d;bk=k}}
  last=bk;const r=Math.max(.6,Math.min(1.35,tf/A.f[bk])),src=c.createBufferSource(),g=c.createGain();src.buffer=GR.buf;src.playbackRate.value=r;g.gain.value=0;
  g.gain.setValueCurveAtTime(HC,at,G);src.connect(g);g.connect(out);const off=Math.max(0,A.pos[bk]/A.sr-G*r/2);src.start(at,off,G*r+.02);src.onended=()=>{try{g.disconnect()}catch(e){}}};
 const tick=()=>{if(!alive)return;if(next<c.currentTime)next=c.currentTime+.02;while(next<c.currentTime+.13){grain(next);next+=H}};const iv=setInterval(tick,25);
 return{key:"on",
  set(rpm,thr,br,v,g){const t=c.currentTime;tf=Math.max(60,Math.min(230,rpm/60));tt=Math.max(0,Math.min(1,thr));tv=v;const tg=.9*(.42+.58*tt);
   if(lg!=null&&g!=lg&&g>0&&lg>0&&g>lg){cutT=t+.04;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(tg*.3,t);out.gain.setTargetAtTime(tg,t+.035,.02)}
   else if(t>cutT)out.gain.setTargetAtTime(tg,t,.05);lg=g;tick()},
  stop(){alive=false;clearInterval(iv);const t=c.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.06);setTimeout(()=>{try{out.disconnect()}catch(e){}},600)}}}

const VG=[0,105,140,172,203,236,270,305,345];/* km/h a ~11.800 rpm por marcha (estimado para vueltas sin rpm registradas) */
const old=LS("re25eng");
const ENG={sel:old=="off"?"off":"on",cur:null,run:false,GR,
 chips(){return`<span class="engs" title="Motor a partir de una grabación, siguiendo las rpm, el acelerador y la marcha registrados">${[["off","Sin motor","#55555c"],["on","Con motor","#e10600"]].map(([k,n,col])=>`<button class="eng${ENG.sel==k?" on":""}" style="--tc:${col}" onclick="ENG.pick('${k}')"><i></i>${n}</button>`).join("")}<button class="eng" style="--tc:#9aa0ff" onclick="ENG.file()"><i></i>${GR.ready?"Cambiar audio":"Cargar audio"}</button></span>`},
 file(){const i=document.createElement("input");i.type="file";i.accept="audio/*,.mp3,.m4a,.wav,.ogg";i.onchange=async()=>{const f=i.files&&i.files[0];if(!f)return;try{toast("Analizando el audio del motor…")}catch(e){}
   try{const ab=await f.arrayBuffer();await grLoad(ab);await IDB("readwrite",st=>st.put(ab,"motor"));GR.loading=Promise.resolve(true);ENG.sel="on";LS("re25eng","on");try{toast("Audio de motor cargado")}catch(e){}
    document.querySelectorAll(".engs").forEach(e=>e.outerHTML=ENG.chips());if(window.AN&&AN.playing)ENG.playing(true);else ENG.demo()}catch(e){try{toast("No se pudo leer ese audio")}catch(x){}}};i.click()},
 pick(k){ENG.sel=k;LS("re25eng",k);document.querySelectorAll(".eng").forEach(b=>{const oc=b.getAttribute("onclick")||"";if(oc.includes("pick"))b.classList.toggle("on",oc.includes("'"+k+"'"))});if(ENG.cur){ENG.cur.stop();ENG.cur=null}
  if(k=="off"){FX.tick();return}if(!FX.on)FX.set(true);if(!GR.ready){ENG.file();return}if(window.AN&&AN.playing)ENG.playing(true);else ENG.demo()},
 playing(b){ENG.run=b;MUS.duck=b&&ENG.sel!="off"?.35:1;MUS.apply();if(b&&FX.on&&ENG.sel!="off"){if(!ENG.cur){if(GR.ready)ENG.cur=Engine();else GR.init().then(()=>{if(ENG.run&&!ENG.cur&&GR.ready)ENG.cur=Engine()})}}else if(ENG.cur){ENG.cur.stop();ENG.cur=null}},
 frame(A,T,t){if(!ENG.run||!ENG.cur)return;const raw=window.AN_raw,Z=(k,d)=>{const v=T&&raw?raw(T,k,t):null;return v==null?d:v};
  const v=Z("v",0),g=Math.round(Z("g",1)),thr=Z("t",0)/100,br=Z("b",0)/100;let rpm=T&&T.r?Z("r",0):0;
  if(!(rpm>1000))rpm=11800*v/(VG[Math.max(1,Math.min(8,g))]||300);
  ENG.cur.set(rpm,thr,br,v,g)},
 /* muestra corta: acelera en 1ª y 2ª y suelta */
 demo(){const e=Engine();if(!e)return;let t0=performance.now();const iv=setInterval(()=>{const s=(performance.now()-t0)/1000;let rpm,thr=1,g=1;
  if(s<.15){rpm=7000;thr=.3}else if(s<.85){rpm=8000+(s-.15)/.7*4000;g=1}else if(s<1.6){rpm=9800+(s-.85)/.75*2200;g=2}else if(s<2.3){rpm=12000-(s-1.6)/.7*5000;thr=0;g=s<1.9?2:1}else{clearInterval(iv);e.stop();return}
  e.set(rpm,thr,0,40+s*90,g)},25)}};
/* sonido de motor desactivado: con la grabación disponible no se logró un resultado limpio */
ENG.sel="off";ENG.chips=()=>"";ENG.playing=b=>{ENG.run=b};ENG.frame=()=>{};ENG.pick=()=>{};
try{IDB("readwrite",st=>st.delete("motor")).catch(()=>{})}catch(e){}
window.ENG=ENG;

/* ---------- sonidos de la interfaz (delegados) ---------- */
let lastSl=0;
document.addEventListener("click",e=>{const b=e.target.closest("button,.cc,[onclick]");if(!b||b.closest("#intro")||b.classList.contains("eng")||b.classList.contains("sndt"))return;const oc=b.getAttribute("onclick")||"";if(/selc|dpOpen|dpBack|cTog/.test(oc))return;if(b.closest("nav"))return;
 const tx=(b.textContent||"").toLowerCase();if(/borrar|eliminar/.test(tx))FX.del();else if(b.classList.contains("btn")&&!b.classList.contains("s"))FX.press();else FX.tick()},true);
document.addEventListener("input",e=>{const r=e.target;if(r.type!="range"||r.classList.contains("musv"))return;const n=performance.now();if(n-lastSl<38)return;lastSl=n;const p=(r.value-(r.min||0))/((r.max||100)-(r.min||0)||1);FX.slide(p)},true);
document.addEventListener("change",e=>{const r=e.target;if(r.tagName=="SELECT")FX.tick();else if(r.type=="checkbox")FX.toggle(r.checked)},true);
/* avisos (toast): se detecta cuando aparece o cambia el texto */
const hookT=t=>{if(t._fx)return;t._fx=1;new MutationObserver(()=>{const n=performance.now();if(t.classList.contains("on")&&n-(t._ft||0)>250){t._ft=n;(/borrad|eliminad/i.test(t.textContent)?FX.del:FX.chime)()}}).observe(t,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["class"]})};
{const t0=document.getElementById("toast");if(t0)hookT(t0);new MutationObserver(m=>{const t=document.getElementById("toast");if(t)hookT(t)}).observe(document.body,{childList:true})}

/* ---------- Dominio de Pista: despliegue del mapa y selección de curvas ---------- */
if(typeof dpOpen=="function"){const o=dpOpen;dpOpen=function(i){if(!(typeof DP!="undefined"&&DP.busy)){let n=16;try{n=CIRD[i].c.length}catch(e){}FX.mapOpen(n)}return o.apply(this,arguments)}}
/* red de seguridad: si una animación de entrada/salida queda a medias (ventana minimizada, cambio de tamaño, clic durante la transición), se restaura la lista */
const dpFix=()=>{try{if(typeof DP!="undefined")DP.busy=0;document.querySelectorAll("body>.cc").forEach(x=>x.remove());const sel=$("#sel"),cv=$("#cv");if(sel&&cv&&!sel.classList.contains("hide")){const g=$("#cg");if(g)[...g.children].forEach(x=>{x.getAnimations().forEach(a=>a.cancel());x.style.opacity="";x.style.visibility="";x.style.transform=""})}
 const hd=$("#hd");if(hd&&cv&&!cv.classList.contains("hide")){hd.style.visibility="";const P=$("#pg");if(P){P.getAnimations().forEach(a=>a.cancel());P.style.opacity=1}}}catch(e){}};
if(typeof dpBack=="function"){const o=dpBack;dpBack=function(){if(typeof DP!="undefined"&&DP.busy)return;FX.mapClose();const t=setTimeout(dpFix,2200);return Promise.resolve(o.apply(this,arguments)).catch(()=>{}).finally(()=>{clearTimeout(t);dpFix()})}}
if(typeof dpOpen=="function"){const o2=dpOpen;dpOpen=function(){if(typeof DP!="undefined"&&DP.busy)return;const t=setTimeout(dpFix,2600);return Promise.resolve(o2.apply(this,arguments)).catch(()=>{dpFix()}).finally(()=>clearTimeout(t))}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(dpFix,300)});addEventListener("resize",()=>{if(typeof DP!="undefined"&&DP.busy)setTimeout(dpFix,800)});
if(typeof selc=="function"){const o=selc;selc=function(){FX.tick();return o.apply(this,arguments)}}
/* ---------- transición entre secciones ---------- */
const _go=go;go=function(k){const prev=page;_go(k);addSnd();if(k===prev||!R[k])return;FX.whoosh();const m=$("#main");m.classList.remove("pgin");void m.offsetWidth;m.classList.add("pgin");
 const b=document.createElement("div");b.className="pgbar";document.body.appendChild(b);setTimeout(()=>b.remove(),700)};
function addSnd(){const h=document.querySelector("#main .hud");if(h&&!h.querySelector(".sndt"))h.insertAdjacentHTML("beforeend",`<span class="hbx">${window.I18N?`<span class="sndt lngt" onclick="I18N.set(I18N.lang=='en'?'es':'en')">${I18N.lbl()}</span>`:""}<span class="sndt sndx" onclick="FX.set(!FX.on)">${sndLbl()}</span>${musCtl()}</span>`)}

/* ---------- música ("Press Start" · HSG Sound, libre de derechos) ---------- */
const MUS={on:LS("re25mus")!=="0",vol:LS("re25musv")!=null?+LS("re25musv"):.35,buf:null,src:null,g:null,an:null,menu:false,duck:1,loading:null,
 ok:!!window.RE25_MUSIC,
 load(){if(MUS.loading)return MUS.loading;const c=ac();if(!c||!MUS.ok)return MUS.loading=Promise.resolve(false);
  MUS.g=c.createGain();MUS.g.gain.value=0;MUS.an=c.createAnalyser();MUS.an.fftSize=1024;MUS.an.smoothingTimeConstant=.6;MUS.g.connect(MUS.an);MUS.an.connect(c.destination);
  const bin=atob(RE25_MUSIC),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return MUS.loading=c.decodeAudioData(u.buffer).then(b=>{MUS.buf=b;MUS.apply();return true}).catch(()=>{MUS.ok=false;return false})},
 level(){return MUS.on?Math.min(1,MUS.vol*(MUS.menu?1.8:1))*MUS.duck*.8:0},
 apply(){if(!MUS.buf)return;const c=ac();const v=MUS.level();if(v>0&&!MUS.src){const s=c.createBufferSource();s.buffer=MUS.buf;s.loop=true;s.connect(MUS.g);s.start();MUS.src=s}
  MUS.g.gain.setTargetAtTime(v,c.currentTime,.35);if(v==0&&MUS.src){const s=MUS.src;MUS.src=null;setTimeout(()=>{if(!MUS.src||MUS.src!==s)try{s.stop()}catch(e){}},1800)}},
 set(on){MUS.on=on;LS("re25mus",on?"1":"0");MUS.load();MUS.apply();FX.toggle(on);document.querySelectorAll(".musc").forEach(b=>b.innerHTML=musLbl())},
 setVol(v){MUS.vol=v;LS("re25musv",String(v));if(!MUS.on&&v>0)MUS.set(true);else MUS.apply()},
 bass(){if(!MUS.an||!MUS.src)return 0;const d=MUS._d||(MUS._d=new Uint8Array(MUS.an.frequencyBinCount));MUS.an.getByteFrequencyData(d);return(d[1]+d[2]+d[3]+d[4])/1020}};
window.MUS=MUS;
const musLbl=()=>{const t=MUS.on?"♪ MÚSICA":"♪ SIN MÚSICA";return window.RE25_tr&&window.I18N&&I18N.lang=="en"?RE25_tr(t):t};
const musCtl=()=>MUS.ok?`<span class="musb"><span class="sndt musc" onclick="MUS.set(!MUS.on)">${musLbl()}</span><input type="range" class="musv" min="0" max="100" value="${Math.round(MUS.vol*100)}" oninput="MUS.setVol(this.value/100)" title="Volumen de la música"></span>`:"";
MUS.load();

/* auto que pasa a fondo y se aleja (efecto Doppler) a partir de la grabación del motor */
function flyby(){if(!GR.ready||!FX.on)return;const c=ac();if(!c)return;const A=GR.ana,NF=A.f.length,D=7.5,tp=1.5,G=.1,H=.05,HC=new Float32Array(64).map((_,i)=>Math.sin(Math.PI*i/63)**2);
 const out=c.createGain(),pan=c.createStereoPanner?c.createStereoPanner():null,lp=c.createBiquadFilter();lp.type="lowpass";out.gain.value=1.1;
 if(pan){out.connect(pan);pan.connect(lp)}else out.connect(lp);lp.connect(master);const t0=c.currentTime+.05;let last=-1;
 for(let t=0;t<D;t+=H){const x=(t-tp),g=x<0?1/(1+(x/.5)**2):1/(1+(x/1.1)**2),dop=1-.085*Math.tanh(x/.16),rpm=11300+(x>.9?-900+Math.min(900,(x-.9)*900):Math.min(300,t*250)),f=rpm/60;
  let bk=0,bd=1e9;for(let k=0;k<NF;k++){let d=Math.abs(Math.log(A.f[k]/f))*25+Math.abs(A.ln[k]-.9);if(k==last+1)d-=.45;if(d<bd){bd=d;bk=k}}last=bk;
  const r=Math.max(.6,Math.min(1.4,f/A.f[bk]*dop)),s=c.createBufferSource(),gg=c.createGain();s.buffer=GR.buf;s.playbackRate.value=r;gg.gain.value=0;gg.gain.setValueCurveAtTime(HC.map(v=>v*g),t0+t,G);s.connect(gg);gg.connect(out);s.start(t0+t,Math.max(0,A.pos[bk]/A.sr-G*r/2),G*r+.02);s.onended=()=>{try{gg.disconnect()}catch(e){}}
  if(pan)pan.pan.setValueAtTime(Math.tanh(x/.45)*.85,t0+t);lp.frequency.setValueAtTime(1400+9000*g,t0+t)}
 setTimeout(()=>{try{out.disconnect()}catch(e){}},(D+1.5)*1000)}
window.RE25_flyby=flyby;
addSnd();

/* ---------- intro y pantalla de inicio ---------- */
const LOGO=`<svg viewBox="0 0 360 120" class="lgs"><g transform="skewX(-14)"><rect x="34" y="22" width="16" height="76" fill="#e10600"/><rect x="58" y="22" width="16" height="76" fill="#e10600" opacity=".75"/><rect x="82" y="22" width="16" height="76" fill="#e10600" opacity=".45"/></g>
 <text x="108" y="60" style="font:900 italic 40px system-ui,Segoe UI,sans-serif;fill:#fff;letter-spacing:1px">RACE</text><text x="108" y="94" style="font:800 italic 24px system-ui,Segoe UI,sans-serif;fill:#d8d8de;letter-spacing:2px">ENGINEER</text>
 <text x="268" y="96" style="font:900 italic 66px system-ui,Segoe UI,sans-serif;fill:none;stroke:#e10600;stroke-width:2.6">25</text></svg>`;
function startTrack(){try{const list=CIRD.map((c,i)=>i).filter(i=>CIRD[i]&&CIRD[i].p&&CIRD[i].p.length>40),i=list[Math.floor(Math.random()*list.length)],p=CIRD[i].p;let d="";for(let k=0;k<p.length;k+=2)d+=(k?"L":"M")+p[k]+" "+p[k+1];
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<p.length;k+=2){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);y0=Math.min(y0,p[k+1]);y1=Math.max(y1,p[k+1])}const pd=40;
  return{svg:`<svg class="ist" viewBox="${x0-pd} ${y0-pd} ${x1-x0+2*pd} ${y1-y0+2*pd}"><path id="istp" d="${d}Z" fill="none" stroke="#2a2a31" stroke-width="16" stroke-linejoin="round"/><path id="istq" d="${d}Z" fill="none" stroke="#e10600" stroke-width="3.5" stroke-linejoin="round"/><circle id="istg" r="22" fill="#ffffff22"/><circle id="istd" r="9" fill="#fff"/></svg>`,name:(window.CN&&CN[i]?CN[i][0]:"")}}catch(e){return{svg:"",name:""}}}
function intro(){if(window.RE25_NOINTRO)return;const lastI=+(LS("re25intro")||0);LS("re25intro",String(Date.now()));if(Date.now()-lastI<60000)return;const red=matchMedia("(prefers-reduced-motion: reduce)").matches,T=[];const at=(ms,f)=>T.push(setTimeout(f,ms));
 const st=startTrack(),xb=window.RE&&RE.status?(()=>{try{const s=JSON.parse(RE.status());return s.age>=0&&s.age<3000}catch(e){return false}})():null;
 const o=document.createElement("div");o.id="intro";o.innerHTML=`<div class="igrid"></div><div class="ispd"></div>
 <div class="ilights">${[0,1,2,3,4].map(i=>`<div class="ipod"><i></i><i></i></div>`).join("")}</div><div class="ilogo">${LOGO}</div><div class="iflash"></div><div class="ipulse"></div>
 <div class="istart"><div class="istbg">${st.svg}</div><div class="istc"><div class="islogo">${LOGO}</div><p class="isub">SETUPS · TELEMETRÍA · ANÁLISIS DE VUELTAS</p>
 <span class="igwrap"><button class="igo">ENTRAR</button></span><div class="iopts">${window.I18N?`<span class="ilang">${[["es","ES"],["en","EN"]].map(([l,n])=>`<button data-l="${l}" class="${I18N.lang==l?"on":""}" onclick="I18N.set('${l}');FX.tick()">${n}</button>`).join("")}</span>`:""}<button class="sndt sndx" onclick="FX.set(!FX.on)">${sndLbl()}</button>${musCtl()}${xb!=null?`<span class="ixb"><i style="background:${xb?"#35e06b":"#55555c"}"></i>JUEGO ${xb?"CONECTADO":"SIN DATOS"}</span>`:""}</div>
 <p class="itn">${st.name?st.name+" · ":""}Música: «Press Start» · HSG Sound</p></div></div><p class="iskip">Tocá para saltar</p>`;
 document.body.appendChild(o);document.documentElement.classList.add("noscr");
 let stage=0,eng=null,iv=null;
 const showStart=()=>{if(stage>=2)return;stage=2;T.forEach(clearTimeout);if(iv)clearInterval(iv);if(eng){eng.stop();eng=null}o.classList.add("s-start");trace();MUS.menu=true;MUS.load().then(()=>MUS.apply());};
 const trace=()=>{const q=o.querySelector("#istq"),d=o.querySelector("#istd");if(!q)return;const L=q.getTotalLength();q.style.strokeDasharray=L;q.style.strokeDashoffset=L;q.getBoundingClientRect();q.style.transition="stroke-dashoffset 2.6s cubic-bezier(.6,0,.2,1)";q.style.strokeDashoffset=0;
  const P=[];for(let i=0;i<=400;i++){const p=q.getPointAtLength(i/400*L);P.push(p.x,p.y)}const dg=o.querySelector("#istg"),ip=o.querySelector(".ipulse"),lg=o.querySelector(".islogo");let env=0,avg=0;
  const t0=performance.now(),loop=n=>{if(!o.isConnected||stage>=3)return;const s=((n-t0)/9000)%1*400,i=Math.floor(s),f=s-i,x=P[2*i]+(P[2*i+2]-P[2*i])*f,y=P[2*i+1]+(P[2*i+3]-P[2*i+1])*f;d.setAttribute("cx",x);d.setAttribute("cy",y);if(dg){dg.setAttribute("cx",x);dg.setAttribute("cy",y)}
   const b=MUS.bass();avg=avg*.97+b*.03;const hit=Math.max(0,b-avg*1.08)*4;env=Math.max(env*.88,Math.min(1,hit));ip.style.opacity=(.06+env*.5).toFixed(3);lg.style.transform=`scale(${(1+env*.035).toFixed(4)})`;requestAnimationFrame(loop)};requestAnimationFrame(loop)};
 const enter=()=>{if(stage>=3)return;stage=3;FX.press();if(FX.on&&ENG.sel!="off"){const e=Engine();if(e){let t0=performance.now();const i2=setInterval(()=>{const s=(performance.now()-t0)/1000;if(s>.9){clearInterval(i2);e.stop();return}const r=s<.25?6000+s/.25*5600:11600-(s-.25)/.65*5400;e.set(r,s<.25?1:0,0,0,1)},25)}}
  FX.whoosh();MUS.menu=false;MUS.apply();o.classList.add("s-out");document.documentElement.classList.remove("noscr");setTimeout(()=>o.remove(),750);const m=$("#main");m.classList.remove("pgin");void m.offsetWidth;m.classList.add("pgin")};
 o.querySelector(".igo").onclick=e=>{e.stopPropagation();enter()};o.querySelector(".iopts").onclick=e=>e.stopPropagation();
 o.addEventListener("click",()=>{if(stage<2)showStart()});
 if(red){showStart();return}
 // secuencia de largada: 5 luces, motor revolucionado, luces afuera, logo que se viene encima
 at(250,()=>{o.classList.add("s-lights");let t0=performance.now();if(FX.on&&ENG.sel!="off")iv=setInterval(()=>{if(!eng&&GR.ready)eng=Engine();const s=(performance.now()-t0)/1000;
  let rpm,thr,g=1;if(s<2.15){rpm=s<.3?4200+s*9000:10300+Math.sin(s*9)*500+Math.sin(s*23)*160;thr=s<.3?.6:.55}else{const u=s-2.15;if(u<.55){rpm=9300+u/.55*2700;thr=1}else if(u<1.15){g=2;rpm=9700+(u-.55)/.6*2300;thr=1}else{g=3;rpm=9900+(u-1.15)*2600;thr=1}}
  eng&&eng.set(rpm,thr,0,s<2.15?0:(s-2.15)*120,g)},25)});
 for(let i=0;i<5;i++)at(450+i*330,()=>{o.querySelectorAll(".ipod")[i].classList.add("on");FX.light()});
 at(2400,()=>{o.classList.add("s-go");FX.boom()});
 at(2470,()=>o.classList.add("s-logo"));
 at(3550,()=>{o.classList.add("s-hit");FX.whoosh()});
 at(4050,()=>{if(eng){eng.stop();eng=null}if(iv)clearInterval(iv);showStart()})}

const css=`html.noscr,html.noscr body{overflow:hidden}
#main.pgin>*{animation:pgUp .46s cubic-bezier(.2,.8,.2,1) both}#main.pgin>*:nth-child(2){animation-delay:.04s}#main.pgin>*:nth-child(3){animation-delay:.08s}#main.pgin>*:nth-child(4){animation-delay:.12s}#main.pgin>*:nth-child(5){animation-delay:.16s}#main.pgin>*:nth-child(n+6){animation-delay:.2s}
@keyframes pgUp{from{opacity:0;transform:translateX(26px) skewX(-3deg)}to{opacity:1;transform:none}}
.pgbar{position:fixed;left:0;top:0;height:3px;width:100%;z-index:60;pointer-events:none;background:linear-gradient(90deg,transparent,#e10600 40%,#fff 50%,#e10600 60%,transparent);animation:pgBar .6s cubic-bezier(.6,0,.2,1) forwards}
@keyframes pgBar{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
nav button svg{transition:transform .2s cubic-bezier(.3,1.6,.5,1)}nav button:active svg{transform:scale(.86)}nav button.on svg{animation:navPop .38s cubic-bezier(.3,1.6,.5,1)}@keyframes navPop{0%{transform:scale(.7)}100%{transform:none}}
.btn,.rps,.eng,.bzi{transition:transform .12s,box-shadow .2s,background .2s}.btn:active,.rps:active,.eng:active{transform:scale(.95)}
.hbx{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}.musb{display:inline-flex;align-items:center;gap:6px}.musv{width:90px;accent-color:#e10600;height:16px;margin:0}.ilang{display:inline-flex;border:1px solid #2b2b31;border-radius:99px;overflow:hidden}.ilang button{background:#141418;color:#8d8d96;border:0;padding:5px 12px;font:12px ui-monospace,monospace;letter-spacing:1px;cursor:pointer}.ilang button.on{background:#e10600;color:#fff}.sndt{white-space:nowrap;cursor:pointer;color:#e8e8ee;border:1px solid #2b2b31;border-radius:99px;padding:1px 9px;background:#141418;font:11px ui-monospace,monospace;letter-spacing:1px}
.engs{flex-basis:100%;order:20;display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.eng{display:inline-flex;align-items:center;gap:6px;background:#141418;border:1px solid #2b2b31;color:#bdbdc6;border-radius:99px;padding:4px 11px;font:12px ui-monospace,monospace;cursor:pointer}.eng i{width:9px;height:9px;border-radius:50%;background:var(--tc);box-shadow:0 0 0 2px #0008}.eng.on{border-color:var(--tc);color:#fff;box-shadow:0 0 14px -2px var(--tc);background:#1b1b21}
#intro{position:fixed;inset:0;z-index:1000;background:#050506;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:system-ui,Segoe UI,sans-serif;user-select:none;-webkit-tap-highlight-color:transparent}
.igrid{position:absolute;inset:-50%;background:linear-gradient(#ffffff08 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,#ffffff08 1px,transparent 1px) 0 0/44px 44px;transform:perspective(500px) rotateX(62deg) translateY(10%);animation:grd 1.2s linear infinite;will-change:transform;opacity:.0;transition:opacity 1s}
#intro.s-lights .igrid{opacity:1}@keyframes grd{from{transform:perspective(500px) rotateX(62deg) translateY(10%)}to{transform:perspective(500px) rotateX(62deg) translateY(calc(10% + 44px))}}
.ispd{position:absolute;top:0;bottom:0;left:0;right:-240px;opacity:0;will-change:transform;background:repeating-linear-gradient(90deg,transparent 0 46px,#e1060033 46px 48px,transparent 48px 120px,#ffffff14 120px 121px);transform:scale(1.4)}
#intro.s-logo .ispd{opacity:1;animation:spd .35s linear infinite;transition:opacity .3s}@keyframes spd{from{transform:scale(1.4) translateX(0)}to{transform:scale(1.4) translateX(-240px)}}
.ilights{position:absolute;top:22%;display:flex;gap:min(3vw,18px);padding:12px 16px;background:#0e0e11;border:1px solid #222;border-radius:10px;opacity:0;transform:translateY(-30px);transition:.45s cubic-bezier(.2,.9,.2,1)}
#intro.s-lights .ilights{opacity:1;transform:none}#intro.s-go .ilights{opacity:0;transform:translateY(-40px) scale(.9);transition:.5s .25s}
.ipod{display:flex;flex-direction:column;gap:8px;padding:8px;background:#000;border-radius:8px}.ipod i{width:min(9vw,42px);height:min(9vw,42px);border-radius:50%;background:#1b0606;box-shadow:inset 0 3px 8px #000}
.ipod.on i{background:radial-gradient(circle at 40% 35%,#ff8a80,#ff1a0d 45%,#9b0400);box-shadow:0 0 22px 4px #ff1a0d88,inset 0 -3px 6px #0006}#intro.s-go .ipod i{background:#1b0606;box-shadow:inset 0 3px 8px #000;transition:background .05s}
.ilogo{position:absolute;width:min(86vw,560px);opacity:0;transform:scale(.06);filter:blur(10px)}.ilogo svg{width:100%;display:block}
#intro.s-logo .ilogo{opacity:1;transform:scale(1);filter:none;transition:transform .85s cubic-bezier(.16,1,.3,1),opacity .25s,filter .6s}
#intro.s-hit .ilogo{transform:scale(18) translateY(2%);opacity:0;filter:blur(6px);transition:transform .55s cubic-bezier(.7,0,.84,0),opacity .45s .12s,filter .5s}
.iflash{position:absolute;inset:0;background:radial-gradient(circle,#fff,#e10600 60%,transparent);opacity:0;pointer-events:none}#intro.s-go .iflash{animation:fl .5s ease-out}#intro.s-hit .iflash{animation:fl .6s .25s ease-out}@keyframes fl{0%{opacity:0}20%{opacity:.55}100%{opacity:0}}
.istart{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transform:scale(1.08);transition:opacity .6s,transform .9s cubic-bezier(.16,1,.3,1)}
#intro.s-start .istart{opacity:1;pointer-events:auto;transform:none}#intro.s-start .ilights,#intro.s-start .ilogo,#intro.s-start .iskip{display:none}
.istbg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.4}.ist{width:min(92vw,760px);height:min(80vh,620px)}
.istc{position:relative;text-align:center;padding:20px;width:min(90vw,460px)}.islogo{will-change:transform}.islogo svg{width:100%}.ipulse{position:absolute;inset:0;pointer-events:none;opacity:0;will-change:opacity;background:radial-gradient(ellipse at 50% 45%,#e1060066,transparent 62%)}#intro:not(.s-start) .ipulse{display:none}
.isub{color:#9a9aa4;font:12px ui-monospace,monospace;letter-spacing:2.5px;margin:6px 0 26px}
.igo{position:relative;overflow:hidden;background:#e10600;color:#fff;border:0;border-radius:10px;padding:14px 56px;font:800 italic 18px system-ui,sans-serif;letter-spacing:4px;cursor:pointer}.igwrap:before{content:"";position:absolute;inset:-2px;border-radius:12px;border:2px solid #e10600;animation:igp 1.8s infinite;will-change:transform,opacity;pointer-events:none}.igwrap{display:inline-block;position:relative}
.igo:after{content:"";position:absolute;top:0;bottom:0;width:40%;left:0;background:linear-gradient(90deg,transparent,#ffffff66,transparent);transform:translateX(-150%) skewX(-20deg);animation:igs 2.4s infinite;will-change:transform}
@keyframes igp{0%{transform:scale(1);opacity:.9}70%{transform:scale(1.18,1.5);opacity:0}100%{opacity:0}}@keyframes igs{0%,40%{transform:translateX(-150%) skewX(-20deg)}80%,100%{transform:translateX(330%) skewX(-20deg)}}
.iopts{display:flex;gap:10px;justify-content:center;align-items:center;margin-top:20px;flex-wrap:wrap}.iopts .sndt{font-size:12px;padding:5px 12px}.ixb{font:11px ui-monospace,monospace;color:#9a9aa4;letter-spacing:1px;display:inline-flex;align-items:center;gap:6px}.ixb i{width:8px;height:8px;border-radius:50%}
.itn{position:fixed;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom,0px));color:#55555e;font:11px ui-monospace,monospace;letter-spacing:2px;text-transform:uppercase}
.iskip{position:absolute;bottom:calc(20px + env(safe-area-inset-bottom,0px));color:#ffffff40;font:11px ui-monospace,monospace;letter-spacing:2px;margin:0}
#intro.s-out{animation:iout .7s cubic-bezier(.7,0,.3,1) forwards;pointer-events:none}@keyframes iout{0%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}100%{clip-path:polygon(0 0,0 0,-30% 100%,0 100%)}}
#intro.s-out .istc{transform:translateX(30vw) skewX(-10deg);opacity:0;transition:.45s cubic-bezier(.7,0,.3,1)}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
intro();
})();
