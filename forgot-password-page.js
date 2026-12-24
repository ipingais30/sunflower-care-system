import {auth} from "./firebase-config.js";
import {sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
const get=id=>document.getElementById(id);
get("recovery-form").addEventListener("submit",async event=>{
 event.preventDefault(); const button=get("recovery-button");button.disabled=true;
 try {await sendPasswordResetEmail(auth,get("recovery-email").value.trim());get("recovery-message").textContent="If an account exists for this address, check your email for the reset link.";}
 catch(e){get("recovery-message").textContent=e.code==="auth/user-not-found"?"If an account exists for this address, check your email for the reset link.":"Unable to send the request. Check your connection and try again later.";}
 finally{button.disabled=false;}
});
