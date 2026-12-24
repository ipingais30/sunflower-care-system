/* SMART SUNFLOWER CARE — PROTECTED PAGE BOOTSTRAP
   Initialize Firebase and account storage before running feature scripts. */

const root = document.documentElement;
let closingSession = false;
let blocked = false;
let session;
let cloud;
let storage;

function showError(message) {
    blocked = true;
    root.setAttribute("data-sunflower-loading", "");
    const overlay = document.getElementById("sunflower-page-loading");
    if (overlay) { overlay.hidden = false; overlay.classList.remove("sunflower-loader-exit"); overlay.classList.add("sunflower-loader-error"); }
    const status = document.getElementById("sunflower-page-message");
    if (status) status.textContent = message;
    for (const id of ["sunflower-page-retry", "sunflower-page-login"]) {
        const link = document.getElementById(id);
        if (link) link.hidden = false;
    }
}

function redirectToLogin() {
    blocked = true;
    root.setAttribute("data-sunflower-loading", "");
    try { window.SunflowerNotificationEngine?.stop(); } catch { /* fail closed */ }
    window.location.replace("login.html");
}

function loadScript(entry) {
    const source = typeof entry === "string" ? entry : entry.src;
    const optional = typeof entry === "object" && entry.optional === true;
    return new Promise((resolve, reject) => {
        if (blocked) { reject(new Error("Account session changed.")); return; }
        if (optional && source === "popup.js" && !window.Swal) { resolve(); return; }
        const script = document.createElement("script");
        script.src = source;
        script.async = false;
        script.onload = resolve;
        script.onerror = () => optional ? resolve() : reject(new Error("Module unavailable: " + source));
        document.body.appendChild(script);
    });
}

async function logout() {
    if (closingSession) return;
    closingSession = true;
    try {
        if(cloud) {
            try { await cloud.flush(); } catch (error) {
                if(!window.confirm("Cloud changes have not synced. Your local records remain on this device. Sign out anyway?")){closingSession=false;throw error;}
            }
            cloud.stop();
        }
        await session.logoutSession();
    } catch (error) {
        showError("Unable to sign out. Return to login and try again.");
        throw error;
    }
}

async function start() {
    try {
        const config = JSON.parse(document.getElementById("sunflower-page-config").textContent);
        session = await import("./firebase-session.js");
        const { initializeAccountStorage } = await import("./account-storage.js");

        const accountStorage = await initializeAccountStorage();
        storage=accountStorage;
        const account = accountStorage.getCurrentAccount();
        if (!account) { redirectToLogin(); return; }

        if (config.admin && account.role !== "admin") {
            blocked = true;
            window.location.replace("index.html");
            return;
        }

        Object.defineProperty(window, "SunflowerPage", {
            value: Object.freeze({ logout, showError }),
            writable: false,
            configurable: false
        });

        window.addEventListener("sunflowerAccountSessionUpdated", event => {
            if (!event.detail?.valid && !closingSession) redirectToLogin();
        });

        const cloudModule=await import("./cloud-records.js");
        cloud=await cloudModule.initializeCloudRecords(accountStorage);
        for (const entry of config.scripts) {
            if (!accountStorage.hasValidSession()) { redirectToLogin(); return; }
            await loadScript(entry);
        }

        if (!accountStorage.hasValidSession()) { redirectToLogin(); return; }
        if (blocked) return;
        const overlay = document.getElementById("sunflower-page-loading");
        // Only uncover protected content after all authorization checks succeed.
        root.removeAttribute("data-sunflower-loading");
        if (overlay) {
            overlay.classList.add("sunflower-loader-exit");
            setTimeout(() => { if (!blocked) overlay.hidden = true; }, 240);
        }

    } catch (error) {
        if (error?.code === "account/not-signed-in" ||
            error?.code === "account/inactive" ||
            error?.code === "account/profile-missing" ||
            error?.code === "account/invalid-role") {
            redirectToLogin();
            return;
        }
        showError("Unable to initialize: " + (error.message || "Check your connection and retry."));
        if(storage?.hasValidSession()){
            const overlay=document.getElementById("sunflower-page-loading");
            const button=document.createElement("button");button.textContent="Download local records backup";
            button.onclick=()=>storage.downloadBackup();overlay?.append(button);
        }
        console.error("Protected page initialization failed:", error);
    }
}

start();
