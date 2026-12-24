/* SMART SUNFLOWER CARE — VERIFIED FIREBASE SESSION */

import { auth, db } from "./firebase-config.js";
import {
    getActiveProfile,
    observeAuth,
    logoutAccount
} from "./firebase-auth-service.js";
import {
    doc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

let account = null;
let initialization = null;
let stopAuth = null;
let stopProfile = null;
let generation = 0;

function emitSessionChange(reason) {
    window.dispatchEvent(new CustomEvent("sunflowerAccountSessionUpdated", {
        detail: { valid: Boolean(getSessionAccount()), reason }
    }));
}

function stopObservers() {
    if (stopAuth) stopAuth();
    if (stopProfile) stopProfile();
    stopAuth = null;
    stopProfile = null;
}

function invalidate(reason) {
    generation++;
    account = null;
    stopObservers();
    emitSessionChange(reason);
}

function getSessionAccount() {
    if (!account || auth.currentUser?.uid !== account.uid ||
        account.status !== "active") return null;
    return { ...account };
}

function bindObservers(uid) {

    stopAuth = observeAuth(user => {
        if (user?.uid !== uid) invalidate("auth-changed");
    }, () => invalidate("auth-error"));

    stopProfile = onSnapshot(
        doc(db, "users", uid),
        { includeMetadataChanges: true },
        snapshot => {
            if (!account || auth.currentUser?.uid !== uid) return;
            // Do not replace a server-verified role with a cached profile.
            if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
            const profile = snapshot.data();
            if (!snapshot.exists() || profile.status !== "active" ||
                !["admin", "user"].includes(profile.role)) {
                invalidate("account-inactive-or-unavailable");
                return;
            }
            if (profile.role !== account.role) {
                // A role change must be checked again before a page can proceed.
                invalidate("role-changed");
                return;
            }
            const next = {
                uid,
                name: profile.name,
                email: auth.currentUser.email,
                role: profile.role,
                status: profile.status
            };
            if (JSON.stringify(next) !== JSON.stringify(account)) {
                account = Object.freeze(next);
                emitSessionChange("profile-updated");
            }
        },
        () => invalidate("profile-error")
    );
}

async function initializeSession() {
    if (getSessionAccount()) return getSessionAccount();
    if (initialization) return initialization;
    const request = ++generation;
    initialization = (async () => {
        await auth.authStateReady();
        const user = auth.currentUser;
        if (request !== generation || !user) return null;
        const profile = await getActiveProfile(user);
        if (request !== generation || auth.currentUser?.uid !== user.uid) return null;
        stopObservers();
        account = Object.freeze({ ...profile });
        bindObservers(user.uid);
        return getSessionAccount();
    })();
    try {
        return await initialization;
    } finally {
        initialization = null;
    }
}

async function logoutSession() {
    invalidate("signed-out");
    await logoutAccount();
}

export { initializeSession, getSessionAccount, logoutSession };
