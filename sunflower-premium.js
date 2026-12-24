/* Smart Sunflower Care — visual-only motion.
   Never authenticates, reads localStorage, changes records or changes the real
   number in a stat node. The temporary number is rendered via a CSS pseudo-element. */
(() => {
    "use strict";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const active = new Map();
    const last = new WeakMap();
    let started = false;
    function clear(el) {
        const frame = active.get(el);
        if (frame !== undefined) cancelAnimationFrame(frame);
        active.delete(el);
        el.classList.remove("sf-count-animating");
        el.removeAttribute("data-sf-count");
        el.style.removeProperty("--sf-count-color");
    }
    function numeric(text) {
        const match = text.trim().match(/^((?:RM\s*)?)(\d+(?:,\d{3})*(?:\.\d+)?)(\s*(?:kg|%|m²)?)$/i);
        if (!match) return null;
        const end = Number(match[2].replace(/,/g,""));
        if (!Number.isFinite(end) || end < 0) return null;
        return {prefix:match[1], end, suffix:match[3], decimals:(match[2].split(".")[1]||"").length};
    }
    function animateNumber(el) {
        const value = el.textContent.trim();
        const oldValue = last.get(el);
        if (value === oldValue) return;
        last.set(el,value);
        let startValue = numeric(el.getAttribute("data-sf-count") || oldValue || "0")?.end ?? 0;
        clear(el);
        const data = numeric(value);
        if (!data || reduce.matches || document.hidden || data.end === startValue) return;
        if (data.end === 0 && oldValue === undefined) return;
        const actualColor = getComputedStyle(el).color;
        el.style.setProperty("--sf-count-color",actualColor);
        const formatter = new Intl.NumberFormat("en-MY",{maximumFractionDigits:data.decimals,minimumFractionDigits:data.decimals});
        const begin = performance.now();
        const show = number => el.setAttribute("data-sf-count",data.prefix+formatter.format(number)+data.suffix);
        show(startValue);
        el.classList.add("sf-count-animating");
        function tick(now) {
            if (reduce.matches || document.hidden || !el.isConnected || el.textContent.trim() !== value) { clear(el);return; }
            let t=Math.min(1,(now-begin)/720);
            show(startValue+(data.end-startValue)*(1-Math.pow(1-t,3)));
            if (t < 1) active.set(el,requestAnimationFrame(tick)); else clear(el);
        }
        active.set(el,requestAnimationFrame(tick));
    }
    function observeBell() {
        const badge=document.getElementById("notificationBadge") || document.getElementById("sn-notification-count");
        if(!badge) return;
        const link=badge.parentElement;
        let previous=0;
        const update=()=>{
            const n=badge.hidden?0:Number.parseInt(badge.textContent,10)||0;
            if(n>previous && !reduce.matches && !document.hidden) {
                link.classList.remove("sf-bell-ring");
                void link.offsetWidth;
                link.classList.add("sf-bell-ring");
            }
            previous=n;
        };
        link.addEventListener("animationend",e=>{if(e.target===link&&e.animationName==="sf-bell-nudge")link.classList.remove("sf-bell-ring");});
        new MutationObserver(update).observe(badge,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
        update();
    }
    function start() {
        if (started || document.documentElement.hasAttribute("data-sunflower-loading")) return;
        started=true;
        const page=document.body.dataset.sfPage;
        const selector=page==="index"?".stats-grid .stat-value":page==="admin"?".admin-stats .stat-value":page==="users"?".user-stats .stat-value":null;
        if(selector) document.querySelectorAll(selector).forEach(el=>{
            new MutationObserver(()=>animateNumber(el)).observe(el,{childList:true,characterData:true,subtree:true});
            animateNumber(el);
        });
        observeBell();
    }
    const root=document.documentElement;
    if (root.hasAttribute("data-sunflower-loading")) {
        const observer=new MutationObserver(()=>{
            if(!root.hasAttribute("data-sunflower-loading")){observer.disconnect();start();}
        });
        observer.observe(root,{attributes:true,attributeFilter:["data-sunflower-loading"]});
    } else start();
    document.addEventListener("visibilitychange",()=>{if(document.hidden) [...active.keys()].forEach(clear);});
    if (typeof reduce.addEventListener==="function") reduce.addEventListener("change",()=>{if(reduce.matches)[...active.keys()].forEach(clear);});
})();
