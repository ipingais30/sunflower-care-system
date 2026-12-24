/* SMART SUNFLOWER CARE — FIREBASE AUTHENTICATION SERVICE */
import { auth, db } from "./firebase-config.js";
import {
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
    onAuthStateChanged, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
    doc, getDocFromServer, runTransaction, serverTimestamp, Timestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

function normalizeEmail(email) { return String(email).trim().toLowerCase(); }
function accountError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}
async function getActiveProfile(user = auth.currentUser) {
    if (!user) throw accountError("account/not-signed-in", "Please sign in to continue.");
    const snapshot = await getDocFromServer(doc(db, "users", user.uid));
    if (!snapshot.exists()) throw accountError("account/profile-missing", "Account profile was not found.");
    const profile = snapshot.data();
    if (profile.status !== "active") throw accountError("account/inactive", "Your account is inactive. Please contact the administrator.");
    if (!["admin", "user"].includes(profile.role)) throw accountError("account/invalid-role", "Invalid account role.");
    return { uid:user.uid, name:profile.name, email:user.email, role:profile.role, status:profile.status };
}
async function registerAccount(name, email, password) {
    const cleanName = String(name).trim();
    const cleanEmail = normalizeEmail(email);
    if (!cleanName || cleanName.length > 80) throw accountError("account/invalid-name", "Please enter a valid name.");
    let credential;
    try {
        credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    } catch (error) {
        if (error.code !== "auth/email-already-in-use") throw error;
        credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    }
    const user = credential.user;
    const reference = doc(db, "users", user.uid);
    try {
        await runTransaction(db, async transaction => {
            const snapshot = await transaction.get(reference);
            if (snapshot.exists()) throw accountError("auth/email-already-in-use", "This account is already registered.");
            transaction.set(reference, {
                name:cleanName, email:user.email, role:"user", status:"active",
                registeredAt:serverTimestamp(), updatedAt:serverTimestamp(), statusUpdatedAt:serverTimestamp()
            });
        });
        return await getActiveProfile(user);
    } finally { await signOut(auth); }
}
async function recordSignIn(user) {
    const token = await user.getIdTokenResult();
    const seconds = Number(token.claims.auth_time);
    if (!Number.isSafeInteger(seconds) || seconds <= 0) throw new Error("Missing authentication time.");
    const time = Timestamp.fromMillis(seconds * 1000);
    await runTransaction(db, async tx => {
        if (auth.currentUser?.uid !== user.uid) return;
        const ref = doc(db,"users",user.uid);
        const snapshot = await tx.get(ref);
        if (!snapshot.exists() || snapshot.data().status !== "active") return;
        const old = snapshot.data().lastSignInAt;
        if (old && old.toMillis() >= time.toMillis()) return;
        tx.update(ref,{lastSignInAt:time});
    });
}
async function loginAccount(email, password) {
    const credential = await signInWithEmailAndPassword(auth, normalizeEmail(email), password);
    try {
        const profile = await getActiveProfile(credential.user);
        // Activity bookkeeping must not invalidate an otherwise valid login.
        try { await recordSignIn(credential.user); }
        catch (error) { console.warn("Sign-in time could not be recorded:", error.code || error.message); }
        return profile;
    } catch (error) { await signOut(auth); throw error; }
}
async function getCurrentAccount() {
    await auth.authStateReady();
    if (!auth.currentUser) return null;
    return await getActiveProfile(auth.currentUser);
}
function observeAuth(callback, errorCallback) { return onAuthStateChanged(auth, callback, errorCallback); }
async function logoutAccount() { await signOut(auth); }
async function resetPassword(email) { await sendPasswordResetEmail(auth, normalizeEmail(email)); }
export { registerAccount, loginAccount, logoutAccount, getCurrentAccount, getActiveProfile, observeAuth, resetPassword };
