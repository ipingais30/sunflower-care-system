/* Signature visuals; runs only after existing authorization completes.
   No authentication, storage, cloud requests or record mutation. */
(() => {
"use strict";
const paths={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 pest:'<rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 10v10M8 10H4m12 0h4M8 15H4m12 0h4M9 6 7 3m8 3 2-3M4 20l4-3m12 3-4-3"/>',
 drop:'<path d="M12 3c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z"/><path d="M8 15a4 4 0 0 0 4 4"/>',
 spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
 seed:'<path d="M12 21V10M12 14C5 14 3 8 3 4c5 0 9 3 9 10Zm0-2c0-6 4-9 9-9 0 5-3 9-9 9ZM7 21h10"/>',
 plan:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12m6-12v12"/>',
 flask:'<path d="M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10"/>',
 weather:'<path d="M7 17a4 4 0 1 1 1-8 6 6 0 0 1 11 3 3 3 0 1 1 0 5H7Z"/><path d="m9 20-1 2m7-2-1 2M5 2v2M2 5h2"/>',
 flower:'<circle cx="12" cy="10" r="3"/><path d="M12 7c-3-5 3-7 4-2 5-1 6 5 1 6 3 4-1 8-5 4-4 4-8 0-5-4-5-1-4-7 1-6 1-5 7-3 4 2ZM12 15v7m0-3c3-3 5-2 7-3m-7 4c-3-3-5-2-7-3"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12a2 2 0 0 0 4 0"/>',
 chat:'<path d="M4 4h16v13h-9l-5 4v-4H4zM8 9h8M8 13h5"/>',
 list:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6m-6 4h6m-6 4h4"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 settings:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v6m0-9h.01"/>',
 shield:'<path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
 users:'<circle cx="10" cy="7" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M17 4a3 3 0 0 1 0 6m2 4a6 6 0 0 1 3 5"/>',
 alert:'<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
 box:'<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5M12 13v8M7.5 5.5l9 5"/>',
 tool:'<path d="M14 6a5 5 0 0 0-5 6L3 18l3 3 6-6a5 5 0 0 0 6-6l-3 3-3-3 2-3Z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 chart:'<path d="M3 3v18h18M7 17v-5m5 5V8m5 9V5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 4v3"/>',
 collapse:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m7-12-3 4 3 4"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'
};
const files={'index':'dashboard','sunlight':'sun','pest-disease':'pest','watering':'drop','recommendations':'spark','seed-selection':'seed','planting-planner':'plan','fertilizer-soil':'flask','weather':'weather','harvest':'flower','notifications':'bell','chatbox':'chat','history':'list','profile':'user','settings':'settings','about':'info','admin':'shield','users':'users','change-password':'lock'};
const em={'🌱':'seed','⚠':'alert','📦':'box','🔔':'bell','💧':'drop','🛠':'tool','⏰':'clock','📋':'list','🌻':'flower','☀':'sun','📊':'chart','👥':'users','👤':'user','🛡':'shield','🔐':'lock','🔒':'lock','🤖':'chat','📐':'plan','🧪':'flask','🐛':'pest','✨':'spark','🌦':'weather'};
function makeIcon(key){
 const el=document.createElement('span');el.className='sig-icon';el.setAttribute('aria-hidden','true');
 el.innerHTML='<svg viewBox="0 0 24 24" focusable="false">'+(paths[key]||paths.info)+'</svg>';
 return el;
}
function replaceIcon(el,key){
 if(!el||el.querySelector('.sig-icon'))return;
 el.replaceChildren(makeIcon(key));
}
function textIcon(el,key){
 if(!el||el.querySelector('.sig-icon'))return;
 for(const n of [...el.childNodes])if(n.nodeType===Node.TEXT_NODE&&n.textContent.trim()){
   const content=n.textContent.trim();
   if(content==='🔔'||content==='☰')n.replaceWith(makeIcon(key));
 }
}
function apply(){
 const side=document.querySelector('#sidebar,#sn-sidebar');
 if(side){
  const brand=side.querySelector('.brand-icon,.sn-brand-icon');
  if(brand){brand.classList.add('sig-brand-mark');replaceIcon(brand,'flower');}
  side.querySelectorAll('a.nav-link,a.sn-link').forEach(a=>{
   const url=a.getAttribute('href')?.split('/').pop()?.replace(/\.html.*$/,'');
   const ic=a.querySelector('.nav-icon,.sn-icon');
   if(!ic||!files[url])return;
   if(!a.title)a.title=a.textContent.replace(ic.textContent,'').trim();
   replaceIcon(ic,files[url]);
   [...a.childNodes].forEach(n=>{if(n.nodeType===Node.TEXT_NODE&&n.textContent.trim()){
    const s=document.createElement('span');s.className='sig-nav-text';s.textContent=n.textContent.trim();n.replaceWith(s);
   }else if(n.nodeType===Node.ELEMENT_NODE&&n!==ic&&n.tagName==='SPAN'&&!n.id)n.classList.add('sig-nav-text');});
  });
  const left=document.querySelector('.topbar-left,.sn-topbar-left');
  if(left&&!left.querySelector('.sig-collapse')){
   const b=document.createElement('button');b.type='button';b.className='sig-collapse';b.setAttribute('aria-controls',side.id);b.setAttribute('aria-expanded','true');b.setAttribute('aria-label','Collapse navigation');b.title='Collapse navigation';b.append(makeIcon('collapse'));
   b.addEventListener('click',()=>{const compact=document.body.classList.toggle('sig-compact');b.setAttribute('aria-expanded',String(!compact));b.setAttribute('aria-label',compact?'Expand navigation':'Collapse navigation');b.title=b.getAttribute('aria-label');});
   left.prepend(b);
  }
 }
 textIcon(document.querySelector('#notificationLink,#sn-notification-link'),'bell');
 textIcon(document.querySelector('#menuButton,#sn-menu-button'),'menu');
 document.querySelectorAll('.stat-icon,.module-icon,[class$="-stat-icon"],.welcome-icon').forEach(el=>{
  const value=el.textContent.trim().replace(/\uFE0F/g,'');const key=em[value];if(key){el.classList.add('sig-icon-box');replaceIcon(el,key);}
 });
 document.querySelectorAll('body[data-sf-auth] .brand-icon').forEach(el=>{el.classList.add('sig-brand-mark');replaceIcon(el,'flower');});
}
function start(){
 apply();
 // Only examine additions after initial paint; never observe text or user data.
 let pending=false;const obs=new MutationObserver(records=>{
  if(pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!(n.classList?.contains('sig-icon'))&&(n.matches?.('.stat-icon,.module-icon,[class$="-stat-icon"]')||n.querySelector?.('.stat-icon,.module-icon,[class$="-stat-icon"]')))))return;
  pending=true;requestAnimationFrame(()=>{pending=false;apply()});
 });
 obs.observe(document.body,{childList:true,subtree:true});
}
if(!document.documentElement.hasAttribute('data-sunflower-loading'))start();
else{
 const ready=new MutationObserver(()=>{if(!document.documentElement.hasAttribute('data-sunflower-loading')){ready.disconnect();start();}});
 ready.observe(document.documentElement,{attributes:true,attributeFilter:['data-sunflower-loading']});
}
})();

/* Signature 3.1 — visual-only interaction; authorization stays unchanged. */
(() => {
    "use strict";
    if(document.body?.dataset.sfPage!=="index")return;
    function install(){
        const img=document.querySelector(".sf-premium-hero .signature-flower");
        const holder=img?.closest(".sf-hero-illustration");
        const hero=holder?.closest(".sf-premium-hero");
        if(!img||!holder||!hero||img.parentElement.classList.contains("sig-flower-button"))return;
        const button=document.createElement("button");
        button.type="button";
        button.className="sig-flower-button";
        button.setAttribute("aria-label","Sunflower — release a gentle breeze");
        button.title="Tap for a sunflower breeze";
        holder.removeAttribute("aria-hidden");
        holder.querySelectorAll(".sf-hero-particle").forEach(el=>el.setAttribute("aria-hidden","true"));
        img.replaceWith(button);
        button.append(img);
        const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
        const rand=(min,max)=>min+Math.random()*(max-min);
        let busy=false,layer=null,timer=null;
        function clear(){
            if(timer!==null){clearTimeout(timer);timer=null;}
            if(layer){layer.remove();layer=null;}
            button.classList.remove("sig-gust-active");
            busy=false;
        }
        function gust(){
            if(busy)return;
            busy=true;
            if(reduced.matches){
                button.classList.add("sig-gust-active");
                timer=setTimeout(clear,500);
                return;
            }
            // Locate the displayed flower head, accounting for contain sizing.
            const b=img.getBoundingClientRect(), h=hero.getBoundingClientRect();
            const aspect=(img.naturalWidth&&img.naturalHeight)?img.naturalWidth/img.naturalHeight:1;
            const imageHeight=Math.min(b.height,b.width/aspect);
            const imageWidth=imageHeight*aspect;
            const x=b.left-h.left+(b.width-imageWidth)/2+imageWidth*.50;
            const y=b.top-h.top+(b.height-imageHeight)/2+imageHeight*.25;
            layer=document.createElement("div");
            layer.className="sig-gust-layer";layer.setAttribute("aria-hidden","true");
            const fragment=document.createDocumentFragment();
            const travel=Math.min(260,h.width*.43);
            const fall=Math.max(90,h.height-y+24);
            const count=h.width<620?13:21;
            for(let i=0;i<count;i++){
                const p=document.createElement("span");
                p.className="sig-gust-petal";
                const speed=rand(.55,1.05), swing=rand(-12,18);
                Object.entries({
                    left:(x+rand(-imageWidth*.20,imageWidth*.18))+"px",
                    top:(y+rand(-imageHeight*.12,imageHeight*.12))+"px",
                    "--petal-size":rand(7,14)+"px",
                    "--petal-duration":rand(2.05,3.05)+"s",
                    "--petal-delay":rand(.08,.6)+"s",
                    "--petal-x1":(-travel*.38*speed)+"px",
                    "--petal-y1":rand(-48,-8)+"px",
                    "--petal-x2":(-travel*.71*speed+swing)+"px",
                    "--petal-y2":(fall*.36+rand(0,20))+"px",
                    "--petal-x3":(-travel*speed)+"px",
                    "--petal-y3":fall+"px",
                    "--petal-r0":rand(-45,45)+"deg",
                    "--petal-r1":rand(-155,180)+"deg",
                    "--petal-r2":rand(-260,330)+"deg",
                    "--petal-r3":rand(-430,480)+"deg"
                }).forEach(([k,v])=>p.style.setProperty(k,v));
                fragment.append(p);
            }
            for(let i=0;i<4;i++){
                const w=document.createElement("span");
                w.className="sig-gust-wisp";
                w.style.left=(x+rand(-20,20))+"px";
                w.style.top=(y+rand(-35,48))+"px";
                w.style.setProperty("--wisp-width",rand(68,125)+"px");
                w.style.setProperty("--wisp-delay",(i*.16)+"s");
                fragment.append(w);
            }
            layer.append(fragment);hero.append(layer);
            button.classList.add("sig-gust-active");
            timer=setTimeout(clear,3750);
        }
        button.addEventListener("click",gust);
        window.addEventListener("pagehide",clear);
        reduced.addEventListener?.("change",clear);
    }
    const root=document.documentElement;
    if(!root.hasAttribute("data-sunflower-loading"))install();
    else{
        const ready=new MutationObserver(()=>{
            if(!root.hasAttribute("data-sunflower-loading")){ready.disconnect();install();}
        });
        ready.observe(root,{attributes:true,attributeFilter:["data-sunflower-loading"]});
    }
})();
