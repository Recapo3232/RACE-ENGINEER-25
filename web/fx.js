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
 set(on){FX.on=on;LS("re25snd",on?"1":"0");const c=ac();if(c)master.gain.setTargetAtTime(on?.9:0,c.currentTime,.03);if(!on&&ENG.cur){ENG.cur.stop();ENG.cur=null}else if(on&&window.AN&&AN.playing)ENG.playing(true);if(on)FX.toggle(true);document.querySelectorAll(".sndt").forEach(b=>b.innerHTML=sndLbl())}
});
const sndLbl=()=>{const t=FX.on?"🔊 SONIDO":"🔈 SILENCIO";return window.RE25_tr&&window.I18N&&I18N.lang=="en"?RE25_tr(t):t};

/* ---------- motores (sintetizados a partir de rpm, acelerador, freno, marcha y velocidad) ----------
   Caracteres de referencia (onboards 2022–2025): Mercedes suave y lleno, casi sin petardeo al levantar;
   Honda RBPT más áspero/metálico y con mucho petardeo en reducciones; Ferrari intermedio; Renault áspero y "granulado".
   Timbre grave: el sonido de estos V6 tiene el contenido de frecuencia general bajo y se nota cada pistón. */
const TEAMS={
 mer:{n:"Mercedes",c:"#27f4d2",half:.45,low:.9,rough:.2,f1:[330,6,1],f2:[1150,3,1.4],bright:.9,drive:1.5,pops:4,turbo:.9,seed:41},
 ren:{n:"Renault",c:"#ffd800",half:.8,low:1.1,rough:.42,f1:[290,7,.9],f2:[1350,5,1.6],bright:.95,drive:2.3,pops:12,turbo:1,seed:53},
 fer:{n:"Ferrari",c:"#e8002d",half:.55,low:.8,rough:.28,f1:[380,6,1.1],f2:[1500,4,1.4],bright:1.05,drive:1.9,pops:9,turbo:.8,seed:11},
 hon:{n:"Red Bull (Honda RBPT)",c:"#3671c6",half:.7,low:.85,rough:.4,f1:[350,5,1],f2:[1800,5,2],bright:1.1,drive:2.4,pops:20,turbo:1.1,seed:23}};
function rnd(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return s/2147483647}}
function Engine(key){const c=ac();if(!c)return null;const P=TEAMS[key],N=96,re=new Float32Array(N),im=new Float32Array(N),R=rnd(P.seed);
 for(let n=1;n<N;n++){let a;const k=n/6;/* armónico n = orden n/2 del motor; 6,12,18… = encendido (orden 3,6,9) */
  if(n%6==0)a=1/Math.pow(k,1.45);else if(n%3==0)a=P.half*.75/Math.pow(k+.4,1.35);else if(n<6)a=P.low*.55*(n==2?1:.7);else if(n%2==0)a=P.rough*.4/Math.pow(k+.5,1.5);else a=P.rough*.28/Math.pow(k+.5,1.6);
  a*=.75+R()*.5;const ph=R()*Math.PI*2;re[n]=a*Math.cos(ph);im[n]=a*Math.sin(ph)}
 const wave=c.createPeriodicWave(re,im),out=c.createGain();out.gain.value=0;out.connect(master);
 const lp=c.createBiquadFilter();lp.type="lowpass";lp.Q.value=.8;lp.connect(out);
 const pk=(f,q,g)=>{const b=c.createBiquadFilter();b.type="peaking";b.frequency.value=f;b.Q.value=q;b.gain.value=g*4;return b};
 const fa=pk(P.f1[0],P.f1[2],P.f1[1]/1.5),fb=pk(P.f2[0],P.f2[2],P.f2[1]/1.5);fa.connect(fb);fb.connect(lp);
 const sh=c.createWaveShaper(),cv=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1023.5-1;cv[i]=Math.tanh(P.drive*x)/Math.tanh(P.drive)}sh.curve=cv;sh.oversample="2x";sh.connect(fa);
 const pre=c.createGain();pre.gain.value=.5;pre.connect(sh);
 const o1=c.createOscillator(),o2=c.createOscillator(),g1=c.createGain(),g2=c.createGain();o1.setPeriodicWave(wave);o2.setPeriodicWave(wave);o2.detune.value=3;g1.gain.value=.5;g2.gain.value=.42;o1.connect(g1);o2.connect(g2);g1.connect(pre);g2.connect(pre);
 // escape: ruido filtrado en la frecuencia de encendido y pulsado por cada explosión
 const ns=c.createBufferSource();ns.buffer=noiseBuf();ns.loop=true;const bn=c.createBiquadFilter();bn.type="bandpass";bn.Q.value=1.3;const ng=c.createGain();ng.gain.value=0;
 const fm=c.createOscillator();fm.type="sine";const fmd=c.createGain();fmd.gain.value=0;fm.connect(fmd);fmd.connect(ng.gain);ns.connect(bn);bn.connect(ng);ng.connect(sh);
 // turbo (silbido que sube con la carga), MGU-K (zumbido eléctrico proporcional a la velocidad), viento
 const ot=c.createOscillator(),tg=c.createGain();ot.type="sine";tg.gain.value=0;ot.connect(tg);tg.connect(out);
 const ok=c.createOscillator(),kg=c.createGain();ok.type="triangle";kg.gain.value=0;ok.connect(kg);kg.connect(out);
 const nw=c.createBufferSource();nw.buffer=noiseBuf();nw.loop=true;const lw=c.createBiquadFilter();lw.type="lowpass";lw.frequency.value=650;const wg=c.createGain();wg.gain.value=0;nw.connect(lw);lw.connect(wg);wg.connect(master);
 [o1,o2,ns,fm,ot,ok,nw].forEach(s=>s.start());
 let lg=null,last=0,tgt=0,cutT=0;
 const E={key:key,
  set(rpm,thr,br,v,g){const t=c.currentTime,tc=.028;rpm=Math.max(3800,Math.min(13500,rpm));thr=Math.max(0,Math.min(1,thr));br=Math.max(0,Math.min(1,br));
   const base=rpm/120;o1.frequency.setTargetAtTime(base,t,tc);o2.frequency.setTargetAtTime(base,t,tc);fm.frequency.setTargetAtTime(rpm/20,t,tc);bn.frequency.setTargetAtTime(rpm/20,t,tc);
   const r=rpm/12000;pre.gain.setTargetAtTime(.3+thr*.6,t,.04);lp.frequency.setTargetAtTime(Math.min(9000,(620+thr*2300+r*1100)*P.bright),t,.05);
   tgt=.13*(.28+.72*Math.pow(thr,.8))*(.5+.5*r);if(t>cutT)out.gain.setTargetAtTime(tgt,t,.035);
   const nb=.015+thr*.1*P.rough*2;ng.gain.setTargetAtTime(nb,t,.04);fmd.gain.setTargetAtTime(nb*.9,t,.04);
   ot.frequency.setTargetAtTime(1500+thr*r*3000,t,.12);tg.gain.setTargetAtTime(thr*thr*r*.05*P.turbo,t,.1);
   ok.frequency.setTargetAtTime(60+v*9,t,.05);kg.gain.setTargetAtTime((br>.15?.07:thr*.03)*Math.min(1,v/280),t,.06);
   wg.gain.setTargetAtTime(.05*Math.pow(Math.min(1,v/330),2),t,.1);
   // petardeo al soltar el acelerador
   const now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):0;last=now;
   if(thr<.1&&rpm>6200&&Math.random()<P.pops*dt)E.pop(1);
   if(lg!=null&&g!=lg&&g>0&&lg>0){if(g>lg){cutT=t+.035;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(tgt*.22,t);out.gain.setTargetAtTime(tgt,t+.03,.018);tone(150,.035,"square",.03)}
    else{const n=2+Math.round(P.pops/9+Math.random()*2);for(let i=0;i<n;i++)setTimeout(()=>E.pop(1.3),20+i*(35+Math.random()*40))}}
   lg=g},
  pop(k){const s=(.1+Math.random()*.22)*.8;noise(.008+Math.random()*.025,500+Math.random()*1500,.7,s*(k||1)*(.6+P.pops/30),null,0,Math.random()<.5?"highpass":"bandpass");if(Math.random()<.4)tone(70+Math.random()*60,.05,"sine",s*.5)},
  stop(){const t=c.currentTime;[out,wg].forEach(g=>{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.06)});setTimeout(()=>{[o1,o2,ns,fm,ot,ok,nw].forEach(s=>{try{s.stop()}catch(e){}});out.disconnect();wg.disconnect()},500)}};
 return E}

const VG=[0,105,140,172,203,236,270,305,345];/* km/h a ~11.800 rpm por marcha (estimado para vueltas sin rpm registradas) */
const ENG={sel:({rbr:"hon",mcl:"mer"})[LS("re25eng")]||(TEAMS[LS("re25eng")]||LS("re25eng")=="off"?LS("re25eng"):"mer"),cur:null,run:false,TEAMS,
 chips(){return`<span class="engs" title="Sonido sintetizado a partir de las rpm, el acelerador, el freno y la marcha registrados">${[["off","Sin motor","#55555c"],...Object.entries(TEAMS).map(([k,p])=>[k,p.n,p.c])].map(([k,n,col])=>`<button class="eng${ENG.sel==k?" on":""}" style="--tc:${col}" onclick="ENG.pick('${k}')"><i></i>${n}</button>`).join("")}</span>`},
 pick(k){ENG.sel=k;LS("re25eng",k);document.querySelectorAll(".eng").forEach(b=>b.classList.toggle("on",b.getAttribute("onclick").includes("'"+k+"'")));if(ENG.cur){ENG.cur.stop();ENG.cur=null}
  if(k!="off"){if(!FX.on)FX.set(true);if(window.AN&&AN.playing)ENG.playing(true);else ENG.demo(k)}else FX.tick()},
 playing(b){ENG.run=b;if(b&&FX.on&&ENG.sel!="off"){if(!ENG.cur||ENG.cur.key!=ENG.sel){if(ENG.cur)ENG.cur.stop();ENG.cur=Engine(ENG.sel)}}else if(ENG.cur){ENG.cur.stop();ENG.cur=null}},
 frame(A,T,t){if(!ENG.run||!ENG.cur)return;const raw=window.AN_raw,Z=(k,d)=>{const v=T&&raw?raw(T,k,t):null;return v==null?d:v};
  const v=Z("v",0),g=Math.round(Z("g",1)),thr=Z("t",0)/100,br=Z("b",0)/100;let rpm=T&&T.r?Z("r",0):0;
  if(!(rpm>1000))rpm=11800*v/(VG[Math.max(1,Math.min(8,g))]||300);
  ENG.cur.set(rpm,thr,br,v,g)},
 /* muestra corta al elegir motor: acelera en 1ª y 2ª y suelta */
 demo(k){const e=Engine(k);if(!e)return;let t0=performance.now();const iv=setInterval(()=>{const s=(performance.now()-t0)/1000;let rpm,thr=1,g=1;
  if(s<.15){rpm=5000;thr=.2}else if(s<.75){rpm=7600+(s-.15)/.6*4400;g=1}else if(s<1.45){rpm=9800+(s-.75)/.7*2200;g=2}else if(s<2.1){rpm=12000-(s-1.45)/.65*6200;thr=0;g=s<1.75?2:1}else{clearInterval(iv);e.stop();return}
  e.set(rpm,thr,0,40+s*90,g)},25)}};
window.ENG=ENG;

/* ---------- sonidos de la interfaz (delegados) ---------- */
let lastSl=0;
document.addEventListener("click",e=>{const b=e.target.closest("button,.cc,[onclick]");if(!b||b.closest("#intro")||b.classList.contains("eng")||b.classList.contains("sndt"))return;const oc=b.getAttribute("onclick")||"";if(/selc|dpOpen|dpBack|cTog/.test(oc))return;if(b.closest("nav"))return;
 const tx=(b.textContent||"").toLowerCase();if(/borrar|eliminar/.test(tx))FX.del();else if(b.classList.contains("btn")&&!b.classList.contains("s"))FX.press();else FX.tick()},true);
document.addEventListener("input",e=>{const r=e.target;if(r.type!="range")return;const n=performance.now();if(n-lastSl<38)return;lastSl=n;const p=(r.value-(r.min||0))/((r.max||100)-(r.min||0)||1);FX.slide(p)},true);
document.addEventListener("change",e=>{const r=e.target;if(r.tagName=="SELECT")FX.tick();else if(r.type=="checkbox")FX.toggle(r.checked)},true);
/* avisos (toast): se detecta cuando aparece o cambia el texto */
const hookT=t=>{if(t._fx)return;t._fx=1;new MutationObserver(()=>{const n=performance.now();if(t.classList.contains("on")&&n-(t._ft||0)>250){t._ft=n;(/borrad|eliminad/i.test(t.textContent)?FX.del:FX.chime)()}}).observe(t,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["class"]})};
{const t0=document.getElementById("toast");if(t0)hookT(t0);new MutationObserver(m=>{const t=document.getElementById("toast");if(t)hookT(t)}).observe(document.body,{childList:true})}

/* ---------- Dominio de Pista: despliegue del mapa y selección de curvas ---------- */
if(typeof dpOpen=="function"){const o=dpOpen;dpOpen=function(i){if(!(typeof DP!="undefined"&&DP.busy)){let n=16;try{n=CIRD[i].c.length}catch(e){}FX.mapOpen(n)}return o.apply(this,arguments)}}
if(typeof dpBack=="function"){const o=dpBack;dpBack=function(){FX.mapClose();return o.apply(this,arguments)}}
if(typeof selc=="function"){const o=selc;selc=function(){FX.ping();return o.apply(this,arguments)}}
/* ---------- transición entre secciones ---------- */
const _go=go;go=function(k){const prev=page;_go(k);addSnd();if(k===prev||!R[k])return;FX.whoosh();const m=$("#main");m.classList.remove("pgin");void m.offsetWidth;m.classList.add("pgin");
 const b=document.createElement("div");b.className="pgbar";document.body.appendChild(b);setTimeout(()=>b.remove(),700)};
function addSnd(){const h=document.querySelector("#main .hud");if(h&&!h.querySelector(".sndt"))h.insertAdjacentHTML("beforeend",`<span class="hbx">${window.I18N?`<span class="sndt lngt" onclick="I18N.set(I18N.lang=='en'?'es':'en')">${I18N.lbl()}</span>`:""}<span class="sndt" onclick="FX.set(!FX.on)">${sndLbl()}</span></span>`)}
addSnd();

/* ---------- intro y pantalla de inicio ---------- */
const LOGO=`<svg viewBox="0 0 360 120" class="lgs"><g transform="skewX(-14)"><rect x="34" y="22" width="16" height="76" fill="#e10600"/><rect x="58" y="22" width="16" height="76" fill="#e10600" opacity=".75"/><rect x="82" y="22" width="16" height="76" fill="#e10600" opacity=".45"/></g>
 <text x="108" y="60" style="font:900 italic 40px system-ui,Segoe UI,sans-serif;fill:#fff;letter-spacing:1px">RACE</text><text x="108" y="94" style="font:800 italic 24px system-ui,Segoe UI,sans-serif;fill:#d8d8de;letter-spacing:2px">ENGINEER</text>
 <text x="268" y="96" style="font:900 italic 66px system-ui,Segoe UI,sans-serif;fill:none;stroke:#e10600;stroke-width:2.6">25</text></svg>`;
function startTrack(){try{const list=CIRD.map((c,i)=>i).filter(i=>CIRD[i]&&CIRD[i].p&&CIRD[i].p.length>40),i=list[Math.floor(Math.random()*list.length)],p=CIRD[i].p;let d="";for(let k=0;k<p.length;k+=2)d+=(k?"L":"M")+p[k]+" "+p[k+1];
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<p.length;k+=2){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);y0=Math.min(y0,p[k+1]);y1=Math.max(y1,p[k+1])}const pd=40;
  return{svg:`<svg class="ist" viewBox="${x0-pd} ${y0-pd} ${x1-x0+2*pd} ${y1-y0+2*pd}"><path id="istp" d="${d}Z" fill="none" stroke="#2a2a31" stroke-width="16" stroke-linejoin="round"/><path id="istq" d="${d}Z" fill="none" stroke="#e10600" stroke-width="3.5" stroke-linejoin="round"/><circle id="istd" r="9" fill="#fff"/></svg>`,name:(window.CN&&CN[i]?CN[i][0]:"")}}catch(e){return{svg:"",name:""}}}
function intro(){if(window.RE25_NOINTRO)return;const lastI=+(LS("re25intro")||0);LS("re25intro",String(Date.now()));if(Date.now()-lastI<60000)return;const red=matchMedia("(prefers-reduced-motion: reduce)").matches,T=[];const at=(ms,f)=>T.push(setTimeout(f,ms));
 const st=startTrack(),xb=window.RE&&RE.status?(()=>{try{const s=JSON.parse(RE.status());return s.age>=0&&s.age<3000}catch(e){return false}})():null;
 const o=document.createElement("div");o.id="intro";o.innerHTML=`<div class="igrid"></div><div class="ispd"></div>
 <div class="ilights">${[0,1,2,3,4].map(i=>`<div class="ipod"><i></i><i></i></div>`).join("")}</div><div class="ilogo">${LOGO}</div><div class="iflash"></div>
 <div class="istart"><div class="istbg">${st.svg}</div><div class="istc"><div class="islogo">${LOGO}</div><p class="isub">SETUPS · TELEMETRÍA · ANÁLISIS DE VUELTAS</p>
 <button class="igo">ENTRAR</button><div class="iopts">${window.I18N?`<span class="ilang">${[["es","ES"],["en","EN"]].map(([l,n])=>`<button data-l="${l}" class="${I18N.lang==l?"on":""}" onclick="I18N.set('${l}');FX.tick()">${n}</button>`).join("")}</span>`:""}<button class="sndt" onclick="FX.set(!FX.on)">${sndLbl()}</button>${xb!=null?`<span class="ixb"><i style="background:${xb?"#35e06b":"#55555c"}"></i>XBOX ${xb?"CONECTADA":"SIN DATOS"}</span>`:""}</div>
 ${st.name?`<p class="itn">${st.name}</p>`:""}</div></div><p class="iskip">Tocá para saltar</p>`;
 document.body.appendChild(o);document.documentElement.classList.add("noscr");
 let stage=0,eng=null,iv=null;
 const showStart=()=>{if(stage>=2)return;stage=2;T.forEach(clearTimeout);if(iv)clearInterval(iv);if(eng){eng.stop();eng=null}o.classList.add("s-start");trace()};
 const trace=()=>{const q=o.querySelector("#istq"),d=o.querySelector("#istd");if(!q)return;const L=q.getTotalLength();q.style.strokeDasharray=L;q.style.strokeDashoffset=L;q.getBoundingClientRect();q.style.transition="stroke-dashoffset 2.6s cubic-bezier(.6,0,.2,1)";q.style.strokeDashoffset=0;
  const t0=performance.now(),loop=n=>{if(!o.isConnected)return;const s=((n-t0)/9000)%1,p=q.getPointAtLength(s*L);d.setAttribute("cx",p.x);d.setAttribute("cy",p.y);requestAnimationFrame(loop)};requestAnimationFrame(loop)};
 const enter=()=>{if(stage>=3)return;stage=3;FX.press();if(FX.on&&ENG.sel!="off"){const e=Engine(ENG.sel);if(e){let t0=performance.now();const i2=setInterval(()=>{const s=(performance.now()-t0)/1000;if(s>.9){clearInterval(i2);e.stop();return}const r=s<.25?6000+s/.25*5600:11600-(s-.25)/.65*5400;e.set(r,s<.25?1:0,0,0,1)},25)}}
  FX.whoosh();o.classList.add("s-out");document.documentElement.classList.remove("noscr");setTimeout(()=>o.remove(),750);const m=$("#main");m.classList.remove("pgin");void m.offsetWidth;m.classList.add("pgin")};
 o.querySelector(".igo").onclick=e=>{e.stopPropagation();enter()};o.querySelector(".iopts").onclick=e=>e.stopPropagation();
 o.addEventListener("click",()=>{if(stage<2)showStart()});
 if(red){showStart();return}
 // secuencia de largada: 5 luces, motor revolucionado, luces afuera, logo que se viene encima
 at(250,()=>{o.classList.add("s-lights");if(FX.on&&ENG.sel!="off"){eng=Engine(ENG.sel)}let t0=performance.now();if(eng)iv=setInterval(()=>{const s=(performance.now()-t0)/1000;
  let rpm,thr,g=1;if(s<2.15){rpm=s<.3?4200+s*9000:10300+Math.sin(s*9)*500+Math.sin(s*23)*160;thr=s<.3?.6:.55}else{const u=s-2.15;if(u<.55){rpm=9300+u/.55*2700;thr=1}else if(u<1.15){g=2;rpm=9700+(u-.55)/.6*2300;thr=1}else{g=3;rpm=9900+(u-1.15)*2600;thr=1}}
  eng&&eng.set(rpm,thr,0,s<2.15?0:(s-2.15)*120,g)},25)});
 for(let i=0;i<5;i++)at(450+i*330,()=>{o.querySelectorAll(".ipod")[i].classList.add("on");FX.light()});
 at(2400,()=>{o.classList.add("s-go");FX.boom()});
 at(2470,()=>o.classList.add("s-logo"));
 at(3550,()=>{o.classList.add("s-hit");FX.whoosh()});
 at(4050,()=>{if(eng){eng.stop();eng=null}if(iv)clearInterval(iv);showStart()})}

const css=`html.noscr,html.noscr body{overflow:hidden}
#main.pgin>*{animation:pgUp .46s cubic-bezier(.2,.8,.2,1) both}#main.pgin>*:nth-child(2){animation-delay:.04s}#main.pgin>*:nth-child(3){animation-delay:.08s}#main.pgin>*:nth-child(4){animation-delay:.12s}#main.pgin>*:nth-child(5){animation-delay:.16s}#main.pgin>*:nth-child(n+6){animation-delay:.2s}
@keyframes pgUp{from{opacity:0;transform:translateX(26px) skewX(-3deg);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
.pgbar{position:fixed;left:0;top:0;height:3px;width:100%;z-index:60;pointer-events:none;background:linear-gradient(90deg,transparent,#e10600 40%,#fff 50%,#e10600 60%,transparent);animation:pgBar .6s cubic-bezier(.6,0,.2,1) forwards}
@keyframes pgBar{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
nav button svg{transition:transform .2s cubic-bezier(.3,1.6,.5,1)}nav button:active svg{transform:scale(.86)}nav button.on svg{animation:navPop .38s cubic-bezier(.3,1.6,.5,1)}@keyframes navPop{0%{transform:scale(.7)}100%{transform:none}}
.btn,.rps,.eng,.bzi{transition:transform .12s,box-shadow .2s,background .2s}.btn:active,.rps:active,.eng:active{transform:scale(.95)}
.hbx{display:inline-flex;gap:6px}.ilang{display:inline-flex;border:1px solid #2b2b31;border-radius:99px;overflow:hidden}.ilang button{background:#141418;color:#8d8d96;border:0;padding:5px 12px;font:12px ui-monospace,monospace;letter-spacing:1px;cursor:pointer}.ilang button.on{background:#e10600;color:#fff}.sndt{cursor:pointer;color:#e8e8ee;border:1px solid #2b2b31;border-radius:99px;padding:1px 9px;background:#141418;font:11px ui-monospace,monospace;letter-spacing:1px}
.engs{flex-basis:100%;order:20;display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.eng{display:inline-flex;align-items:center;gap:6px;background:#141418;border:1px solid #2b2b31;color:#bdbdc6;border-radius:99px;padding:4px 11px;font:12px ui-monospace,monospace;cursor:pointer}.eng i{width:9px;height:9px;border-radius:50%;background:var(--tc);box-shadow:0 0 0 2px #0008}.eng.on{border-color:var(--tc);color:#fff;box-shadow:0 0 14px -2px var(--tc);background:#1b1b21}
#intro{position:fixed;inset:0;z-index:1000;background:#050506;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:system-ui,Segoe UI,sans-serif;user-select:none;-webkit-tap-highlight-color:transparent}
.igrid{position:absolute;inset:-50%;background:linear-gradient(#ffffff08 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,#ffffff08 1px,transparent 1px) 0 0/44px 44px;transform:perspective(500px) rotateX(62deg) translateY(10%);animation:grd 1.2s linear infinite;opacity:.0;transition:opacity 1s}
#intro.s-lights .igrid{opacity:1}@keyframes grd{to{background-position:0 44px,0 0}}
.ispd{position:absolute;inset:0;opacity:0;background:repeating-linear-gradient(90deg,transparent 0 46px,#e1060033 46px 48px,transparent 48px 120px,#ffffff14 120px 121px);filter:blur(1px);transform:scale(1.4)}
#intro.s-logo .ispd{opacity:1;animation:spd .35s linear infinite;transition:opacity .3s}@keyframes spd{from{background-position:0 0}to{background-position:-240px 0}}
.ilights{position:absolute;top:22%;display:flex;gap:min(3vw,18px);padding:12px 16px;background:#0e0e11;border:1px solid #222;border-radius:10px;opacity:0;transform:translateY(-30px);transition:.45s cubic-bezier(.2,.9,.2,1)}
#intro.s-lights .ilights{opacity:1;transform:none}#intro.s-go .ilights{opacity:0;transform:translateY(-40px) scale(.9);transition:.5s .25s}
.ipod{display:flex;flex-direction:column;gap:8px;padding:8px;background:#000;border-radius:8px}.ipod i{width:min(9vw,42px);height:min(9vw,42px);border-radius:50%;background:#1b0606;box-shadow:inset 0 3px 8px #000}
.ipod.on i{background:radial-gradient(circle at 40% 35%,#ff8a80,#ff1a0d 45%,#9b0400);box-shadow:0 0 22px 4px #ff1a0d88,inset 0 -3px 6px #0006}#intro.s-go .ipod i{background:#1b0606;box-shadow:inset 0 3px 8px #000;transition:background .05s}
.ilogo{position:absolute;width:min(86vw,560px);opacity:0;transform:scale(.06);filter:blur(10px)}.ilogo svg{width:100%;display:block;filter:drop-shadow(0 0 22px #e1060055)}
#intro.s-logo .ilogo{opacity:1;transform:scale(1);filter:none;transition:transform .85s cubic-bezier(.16,1,.3,1),opacity .25s,filter .6s}
#intro.s-hit .ilogo{transform:scale(18) translateY(2%);opacity:0;filter:blur(6px);transition:transform .55s cubic-bezier(.7,0,.84,0),opacity .45s .12s,filter .5s}
.iflash{position:absolute;inset:0;background:radial-gradient(circle,#fff,#e10600 60%,transparent);opacity:0;pointer-events:none}#intro.s-go .iflash{animation:fl .5s ease-out}#intro.s-hit .iflash{animation:fl .6s .25s ease-out}@keyframes fl{0%{opacity:0}20%{opacity:.55}100%{opacity:0}}
.istart{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transform:scale(1.08);transition:opacity .6s,transform .9s cubic-bezier(.16,1,.3,1)}
#intro.s-start .istart{opacity:1;pointer-events:auto;transform:none}#intro.s-start .ilights,#intro.s-start .ilogo,#intro.s-start .iskip{display:none}
.istbg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.4}.ist{width:min(92vw,760px);height:min(80vh,620px)}#istd{filter:drop-shadow(0 0 8px #fff)}
.istc{position:relative;text-align:center;padding:20px;width:min(90vw,460px)}.islogo svg{width:100%;filter:drop-shadow(0 0 18px #e1060066)}
.isub{color:#9a9aa4;font:12px ui-monospace,monospace;letter-spacing:2.5px;margin:6px 0 26px}
.igo{position:relative;overflow:hidden;background:#e10600;color:#fff;border:0;border-radius:10px;padding:14px 56px;font:800 italic 18px system-ui,sans-serif;letter-spacing:4px;cursor:pointer;box-shadow:0 0 0 0 #e1060088;animation:igp 1.8s infinite}
.igo:after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(90deg,transparent,#ffffff66,transparent);transform:skewX(-20deg);animation:igs 2.4s infinite}
@keyframes igp{0%{box-shadow:0 0 0 0 #e1060088}70%{box-shadow:0 0 0 18px #e1060000}100%{box-shadow:0 0 0 0 #e1060000}}@keyframes igs{0%,40%{left:-60%}80%,100%{left:130%}}
.iopts{display:flex;gap:10px;justify-content:center;align-items:center;margin-top:20px;flex-wrap:wrap}.iopts .sndt{font-size:12px;padding:5px 12px}.ixb{font:11px ui-monospace,monospace;color:#9a9aa4;letter-spacing:1px;display:inline-flex;align-items:center;gap:6px}.ixb i{width:8px;height:8px;border-radius:50%}
.itn{position:fixed;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom,0px));color:#55555e;font:11px ui-monospace,monospace;letter-spacing:2px;text-transform:uppercase}
.iskip{position:absolute;bottom:calc(20px + env(safe-area-inset-bottom,0px));color:#ffffff40;font:11px ui-monospace,monospace;letter-spacing:2px;margin:0}
#intro.s-out{animation:iout .7s cubic-bezier(.7,0,.3,1) forwards;pointer-events:none}@keyframes iout{0%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}100%{clip-path:polygon(0 0,0 0,-30% 100%,0 100%)}}
#intro.s-out .istc{transform:translateX(30vw) skewX(-10deg);opacity:0;transition:.45s cubic-bezier(.7,0,.3,1)}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
intro();
})();
