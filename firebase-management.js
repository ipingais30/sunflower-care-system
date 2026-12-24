import { auth, db } from "./firebase-config.js";
import { getSessionAccount } from "./firebase-session.js";
import { collection, getDocsFromServer, doc, runTransaction, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
function requireAccount(admin = false) {
    const account = getSessionAccount();
    if (!account || (admin && account.role !== "admin")) throw new Error("Access denied.");
    return account;
}
async function listUsers() {
    requireAccount(true);
    const snapshot = await getDocsFromServer(collection(db, "users"));
    requireAccount(true);
    return snapshot.docs.map(item => {
        const data = item.data();
        const iso = value => value?.toDate?.().toISOString() || "";
        return {uid:item.id, name:data.name, email:data.email, role:data.role, status:data.status,
            registeredAt:iso(data.registeredAt), lastSignInAt:iso(data.lastSignInAt),
            updatedAt:iso(data.updatedAt), statusUpdatedAt:iso(data.statusUpdatedAt)};
    });
}
async function editUser(target, changes) {
    const account = requireAccount(true);
    if (target.role !== "user" && target.uid !== account.uid) throw new Error("Protected administrator.");
    const ref = doc(db, "users", target.uid);
    await runTransaction(db, async tx => {
        requireAccount(true);
        const snapshot = await tx.get(ref);
        const data = snapshot.data();
        if (!snapshot.exists() || ["name","role","email","status"].some(key => data[key] !== target[key])) throw new Error("Account changed. Refresh and try again.");
        if (target.uid === account.uid && Object.keys(changes).some(key => key !== "name")) throw new Error("Protected account.");
        const next = {};
        if (typeof changes.name === "string" && changes.name !== data.name) next.name = changes.name;
        if (changes.status && changes.status !== data.status) {
            next.status = changes.status;
            next.statusUpdatedAt = serverTimestamp();
        }
        if (Object.keys(next).length) tx.update(ref, {...next, updatedAt:serverTimestamp()});
    });
}
async function saveName(name) {
    const account = requireAccount();
    if (!name.trim() || name.length > 80) throw new Error("Invalid name.");
    await updateDoc(doc(db,"users",account.uid),{name:name.trim(),updatedAt:serverTimestamp()});
}
async function changePassword(current, password) {
    const account = requireAccount();
    const user = auth.currentUser;
    if (!user || user.uid !== account.uid) throw new Error("Session changed.");
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email,current));
    if (auth.currentUser?.uid !== account.uid || !getSessionAccount()) throw new Error("Session changed.");
    await updatePassword(user,password);
}
export { listUsers, editUser, saveName, changePassword };
