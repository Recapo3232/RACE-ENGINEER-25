/* ===================== Race Engineer 25 · Idioma (español / inglés) =====================
   La app se escribe en español. En inglés, cada texto que aparece en pantalla se traduce al vuelo
   con un diccionario (window.RE25_EN, generado desde web/i18n/*.tsv). Los números se normalizan
   como "#" para que una misma frase sirva con cualquier valor. */
(function(){
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const NUM=/\d+(?:[.,:]\d+)*/g,LET=/[A-Za-zÁÉÍÓÚáéíóúñÑ]{2}/;
const D=new Map(Object.entries(window.RE25_EN||{})),U=new Map();D.forEach((v,k)=>{const K=k.toUpperCase();if(!D.has(K))U.set(K,v.toUpperCase())});
/* frases para las partes variables de las plantillas (nombres de rectas y curvas) */
const PH=[["de la recta final","of the final straight"],["la Hangar Straight y la Wellington Straight","the Hangar Straight and the Wellington Straight"],["la contrarrecta tras","the back straight after"],["la recta trasera hasta la chicane final","the back straight to the final chicane"],
 ["la recta final de más de # km","the final straight of over # km"],["la recta de meta","the main straight"],["recta de meta","main straight"],["la recta trasera","the back straight"],["recta trasera","back straight"],["la recta final","the final straight"],
 ["la recta del Strip","the Strip straight"],["la recta Raffles","the Raffles straight"],["la recta de Kemmel","the Kemmel straight"],["la recta hasta la Roggia","the straight to the Roggia"],["la recta hasta Tosa","the straight to Tosa"],["la subida a meta","the climb to the line"],
 ["la recta","the straight"],["las rectas","the straights"],["la horquilla del Fairmont","the Fairmont hairpin"],["la horquilla","the hairpin"],["la chicane final","the final chicane"],["la salida de la chicane final","the exit of the final chicane"],["la salida de","the exit of"],
 ["la chicane","the chicane"],["el castillo","the castle"],["el túnel","the tunnel"],["la sección del estadio","the stadium section"],["el estadio Foro Sol","the Foro Sol stadium"],["el sector del hotel","the hotel section"],["la sección del puente","the bridge section"],
 ["la sección rápida","the fast section"],["las chicanes rápidas","the fast chicanes"],["las curvas rápidas","the fast corners"],["las curvas del sector","the corners of sector"],["las curvas","the corners"],["las eses del sector","the esses of sector"],["las eses","the esses"],
 ["la curva rápida","the fast corner"],["la larga","the long"],["la Piscina","the Swimming Pool"],["el Pinheirinho","Pinheirinho"],["la Senna S","the Senna S"],["la Rascasse","Rascasse"],["la Rivazza","Rivazza"],["el Rettifilo","the Rettifilo"],["la Roggia","the Roggia"],
 ["de la recta final","of the final straight"],["en el sector","in sector"],["del sector","of sector"],["la T","T"],["de T","of T"],["de el","of the"]].map(([a,b])=>[new RegExp("(^|[^A-Za-zÁÉÍÓÚáéíóúñ])"+a.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/#/g,"(\\d+(?:[.,]\\d+)?)")+"(?=$|[^A-Za-zÁÉÍÓÚáéíóúñ])","g"),b]);
const ph=s=>{PH.forEach(([re,b])=>{s=s.replace(re,(m,p,...g)=>{let i=0;const nums=g.filter(x=>typeof x=="string"&&/^\d/.test(x));return p+b.replace(/#/g,()=>nums[i++]??"#")})});return s.replace(/ y /g," and ").replace(/, y /g,", and ")};
function look(core){const nums=core.match(NUM)||[],key=core.replace(NUM,"#");let v=D.get(key);if(v==null&&key===key.toUpperCase())v=U.get(key);if(v==null)return null;let i=0;return v.replace(/#/g,()=>nums[i++]??"#")}
const RULES=[
 [/^([▲▼✓●·]) (.+)$/,(m,a,b)=>a+" "+tr(b)],
 [/^A \(rojo\): (.+) · B \(gris\): (.+?)( · .+)?$/,(m,a,b,c)=>`A (red): ${tr(a)} · B (grey): ${tr(b)}${c?" · "+tr(c.slice(3)):""}`],
 [/^diferencial cerrado y traseros exigidos\. Dosificá el acelerador en (.+)\.$/,(m,a)=>`locked differential and stressed rears. Feed the throttle in at ${ph(a)}.`],
 [/^el coche va a ser rápido en (.+); usalo para pegarte al rival antes de la recta\.$/,(m,a)=>`the car will be quick through ${ph(a)}; use it to close up on your rival before the straight.`],
 [/^vas a perder tiempo en (.+)\. Defendé por dentro antes de (.+) y evitá batallas en recta\.$/,(m,a,b)=>`you'll lose time on ${ph(a)}. Defend the inside before ${ph(b)} and avoid fights on the straights.`],
 [/^vas a salir bien de (.+)\.$/,(m,a)=>`you'll get good exits from ${ph(a)}.`],
 [/^vas a ser fuerte en (.+)\. Atacá con DRS en (.+)\.$/,(m,a,b)=>`you'll be strong on ${ph(a)}. Attack with DRS at ${tr(b)}.`],
 [/^con esta carga (.+) va a ser delicada: entrá un poco más lento y priorizá la salida\.$/,(m,a)=>`with this downforce ${ph(a)} will be tricky: go in a little slower and prioritize the exit.`],
 [/^Error: (.+)$/,(m,a)=>"Error: "+a],
 [/^Todavía no registraste vueltas en (.+)\.$/,(m,a)=>`You haven't logged any laps at ${tr(a)} yet.`],
 [/^Ranking de setups en (.+)$/,(m,a)=>"Setup ranking at "+tr(a)],
 [/^Guardado: (.+)$/,(m,a)=>"Saved: "+tr(a)],
 [/^Vuelta registrada: (.+) en (.+)$/,(m,a,b)=>`Lap recorded: ${a} at ${tr(b)}`],
 [/^(.+) \(en el límite\)$/,(m,a)=>tr(a)+" (at the limit)"]];
const CACHE=new Map();
function tr(s){if(s==null)return s;s=String(s);const vv=s.match(/^(\s*)V(\d+)(\s*)$/);if(vv)return vv[1]+"L"+vv[2]+vv[3];if(!LET.test(s))return s;const c0=CACHE.get(s);if(c0!==undefined)return c0;
 const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),core=m[2];let r=look(core);
 if(r==null)for(const [re,f] of RULES){const x=core.match(re);if(x){r=f(...x);break}}
 if(r==null&&core.includes(" · ")){const p=core.split(" · "),q=p.map(tr);if(q.some((x,i)=>x!==p[i]))r=q.join(" · ")}
 if(r==null){const p=core.split(/(?<=[.!?:])\s+(?=[A-ZÁÉÍÓÚ¿])/);if(p.length>1){const q=p.map(tr);if(q.some((x,i)=>x!==p[i]))r=q.join(" ")}}
 const out=r==null?s:m[1]+r+m[3];if(CACHE.size>8000)CACHE.clear();CACHE.set(s,out);return out}
const SKIP=new Set(["SCRIPT","STYLE","TEXTAREA","CODE"]);
function walk(n){if(n.nodeType==3){const p=n.parentNode;if(p&&SKIP.has(p.nodeName))return;const v=n.nodeValue,t=tr(v);if(t!==v)n.nodeValue=t;return}
 if(n.nodeType!=1||SKIP.has(n.nodeName))return;if(n.hasAttribute){for(const a of ["placeholder","title","aria-label"])if(n.hasAttribute(a)){const v=n.getAttribute(a),t=tr(v);if(t!==v)n.setAttribute(a,t)}}
 for(let c=n.firstChild;c;c=c.nextSibling)walk(c)}
let OB=null;
const I18N={lang:LS("re25lang")=="en"?"en":"es",tr:s=>I18N.lang=="en"?tr(s):s,
 start(){if(OB)return;OB=new MutationObserver(ms=>{for(const m of ms){if(m.type=="characterData")walk(m.target);else if(m.type=="attributes"){const v=m.target.getAttribute(m.attributeName);if(v!=null){const t=tr(v);if(t!==v)m.target.setAttribute(m.attributeName,t)}}else m.addedNodes.forEach(walk)}});
  OB.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title"]});walk(document.body)},
 stop(){if(OB){OB.disconnect();OB=null}},
 set(l){if(l==I18N.lang)return;I18N.lang=l;LS("re25lang",l);document.documentElement.lang=l;if(l=="en")I18N.start();else I18N.stop();
  try{nav();if(R[page])go(page)}catch(e){}if(l=="en")walk(document.body);document.querySelectorAll(".lngt").forEach(b=>b.innerHTML=I18N.lbl());const it=document.getElementById("intro");if(it)it.querySelectorAll(".ilang button").forEach(b=>b.classList.toggle("on",b.dataset.l==l))},
 lbl:()=>I18N.lang=="en"?"🌐 EN":"🌐 ES"};
window.I18N=I18N;window.RE25_tr=tr;
["alert","confirm","prompt"].forEach(k=>{const f=window[k];if(f)window[k]=function(m,...a){return f.call(window,I18N.lang=="en"?tr(m):m,...a)}});
document.documentElement.lang=I18N.lang;if(I18N.lang=="en")I18N.start();
})();
