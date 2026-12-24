/* Cloud cultivation records — one private, revisioned document per supported key.
   Local mirror is retained, upload commits are verified, conflicts are never overwritten. */
import { db } from "./firebase-config.js";
import { collection, doc, getDocsFromServer, runTransaction } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
const encoder = new TextEncoder();
export async function fingerprint(value) {
    const bytes = encoder.encode(value === null ? "null" : "string:" + value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
}
export function classify(localHash, serverHash, baseline, localPresent, serverPresent) {
    if (localHash === serverHash) return "same";
    if (!baseline) return !localPresent ? "pull" : !serverPresent ? "push" : "conflict";
    if (localHash === baseline.hash) return "pull";
    if (serverHash === baseline.hash) return "push";
    return "conflict";
}
export async function initializeCloudRecords(storage) {
    const account = storage.getCurrentAccount();
    if (!account || !crypto.subtle || !navigator.locks) throw new Error("Cloud sync requires a supported browser using HTTPS.");
    const uid = account.uid;
    const keys = storage.getSupportedKeys();
    const metadataKey = "sunflowerCloudMeta:" + encodeURIComponent(uid);
    const assertAccount = () => {
        if (stopped || storage.getCurrentAccount()?.uid !== uid) throw new Error("Account changed or page closed.");
    };
    let release;
    const held = new Promise(resolve => {release = resolve;});
    const lock = await new Promise((resolve,reject) => {
        navigator.locks.request("sunflower-cloud:"+uid,{ifAvailable:true}, async lock=>{
            resolve(Boolean(lock));
            if(lock) await held;
        }).catch(reject);
    });
    if(!lock) throw new Error("Close other Smart Sunflower Care tabs on this device, then retry.");
    let stopped=false, timer, saving=null, dirty=false, conflict=false;
    const stop=()=>{stopped=true;clearInterval(timer);release();};
    window.addEventListener("pagehide",stop,{once:true});
    window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
    window.addEventListener("sunflowerAccountSessionUpdated",e=>{if(!e.detail?.valid)stop();});
    let metadata;
    try {
        metadata=JSON.parse(localStorage.getItem(metadataKey)||"{}");
        if(!metadata || typeof metadata!=="object" || Array.isArray(metadata)) throw new Error();
    } catch{stop();throw new Error("Cloud sync metadata is damaged. Preserve a backup and contact support.");}
    function persist(key,rev,hash){
        const next={...metadata,[key]:{rev,hash}};
        localStorage.setItem(metadataKey,JSON.stringify(next));
        metadata=next;
    }
    const ref=key=>doc(db,"users",uid,"records",key);
    function readRecord(snapshot) {
        if(!snapshot.exists())return {rev:0,value:null};
        const data=snapshot.data();
        if(!Number.isSafeInteger(data.rev)||data.rev<1 || !(data.value===null||typeof data.value==="string"))throw new Error("Unexpected cloud record format.");
        return {rev:data.rev,value:data.value};
    }
    async function upload(key,value,expectedRev){
        assertAccount();
        if(value!==null && (value.length>200000 || encoder.encode(value).length>800000))throw new Error(key+" exceeds the cloud size limit. Your local copy remains intact.");
        const hash=await fingerprint(value);
        const result=await runTransaction(db,async tx=>{
            assertAccount();
            const remote=readRecord(await tx.get(ref(key)));
            // Recovery after a commit followed by a closed tab.
            if(remote.value===value)return remote.rev;
            if(remote.rev!==expectedRev)throw Object.assign(new Error("Data changed on another device: "+key),{code:"cloud/conflict"});
            tx.set(ref(key),{rev:remote.rev+1,value});
            return remote.rev+1;
        });
        assertAccount();
        persist(key,result,hash);
    }
    let status, syncButton;
    function report(message, warning=false){
        if(status)status.textContent=message;
        if(box){box.hidden=!warning;box.style.display=warning?"flex":"none";}
    }
    function localValue(key){assertAccount();return storage.getItem(key);}
    try {
        const snapshot=await getDocsFromServer(collection(db,"users",uid,"records"));
        assertAccount();
        const remote=new Map(snapshot.docs.map(item=>[item.id,readRecord(item)]));
        const planned=[];
        for(const key of keys){
            const server=remote.get(key)||{rev:0,value:null};
            const value=localValue(key);
            const [localHash,serverHash]=await Promise.all([fingerprint(value),fingerprint(server.value)]);
            const action=classify(localHash,serverHash,metadata[key],value!==null,server.rev!==0);
            if(action==="conflict")throw Object.assign(new Error("Different versions of "+key+" exist on this device and in Firebase. Neither version was overwritten. Download a local backup before resolving."),{code:"cloud/conflict"});
            planned.push({key,server,value,localHash,serverHash,action});
        }
        for(const item of planned){
            const {key,server,value,serverHash,action}=item;
            assertAccount();
            if(localValue(key)!==value)throw new Error("Local records changed during startup. Retry.");
            if(action==="push")await upload(key,value,server.rev);
            else{
                if(action==="pull"){
                    if(server.value===null)storage.removeItem(key);else storage.setItem(key,server.value);
                }
                persist(key,server.rev,serverHash);
            }
        }
    } catch(e){stop();throw e;}
    // On-page uploads only. Remote versions are loaded at next page load, not
    // injected into modules that may hold an older in-memory array.
    async function flush(){
        if(stopped||conflict)throw new Error("Cloud sync paused. Reload the page.");
        if(saving)return saving;
        saving=(async()=>{
            try{
                assertAccount();
                let pending=0;
                for(const key of keys){
                    const value=localValue(key);
                    const base=metadata[key];
                    if(!base)throw new Error("Missing cloud baseline.");
                    const hash=await fingerprint(value);
                    if(hash===base.hash)continue;
                    dirty=true;pending++;report("Saving to Firebase…");
                    await upload(key,value,base.rev);
                }
                dirty=false;
                // A module may have changed data while another write was in flight.
                for(const key of keys){
                    if(await fingerprint(localValue(key))!==metadata[key].hash){dirty=true;break;}
                }
                report(dirty?"Changes waiting to sync":"Cloud checked · "+new Date().toLocaleTimeString());
            }catch(error){
                dirty=true;
                if(error.code==="cloud/conflict")conflict=true;
                report(conflict?"Cloud conflict — backup locally, then reload":"Not synced — local data preserved; retry",true);
                throw error;
            }
        })();
        try{await saving;}finally{saving=null;}
    }
    const box=document.createElement("div");
    box.hidden=true;
    box.id="sunflower-cloud-status";
    box.style.cssText="position:fixed;bottom:12px;right:12px;z-index:8000;background:#17263b;color:#fff;padding:8px 10px;border:1px solid #64748b;border-radius:10px;font:12px Arial,sans-serif;box-shadow:0 2px 8px #0004;max-width:calc(100vw - 24px);display:none;gap:8px;align-items:center;flex-wrap:wrap";
    status=document.createElement("span");status.setAttribute("role","alert");status.textContent="Cloud connected";
    syncButton=document.createElement("button");syncButton.type="button";syncButton.textContent="Sync & refresh";
    syncButton.style.cssText="background:#facc15;color:#0f172a;border:0;border-radius:6px;padding:6px;cursor:pointer";
    syncButton.addEventListener("click",async()=>{
        syncButton.disabled=true;
        try{
            await flush();
            if(dirty){report("More changes waiting — retry",true);return;}
            location.reload();
        }catch(e){if(conflict)report("Conflict — download backup from Settings before reloading",true);}
        finally{syncButton.disabled=false;}
    });
    box.append(status,syncButton);document.body.appendChild(box);
    // Native localStorage writes are durable. A page change before upload is
    // recovered at the next startup using the stored hashes and revisions.
    timer=setInterval(()=>{if(!document.hidden&&!stopped&&!conflict)flush().catch(()=>{});},10000);
    window.addEventListener("beforeunload",event=>{
        if(!stopped&&(dirty||saving)){event.preventDefault();event.returnValue="";}
    });
    return {flush,stop};
}
