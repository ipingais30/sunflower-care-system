/* =========================================
   SMART SUNFLOWER CARE
   FIREBASE AUTHENTICATION SERVICE
========================================= */

import { auth, db } from "./firebase-config.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    doc,
    getDocFromServer,
    runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

/* EMAIL NORMALIZATION */

function normalizeEmail(email) {
    return String(email).trim().toLowerCase();
}

/* CUSTOM ACCOUNT ERROR */

function accountError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

/* GET ACTIVE ACCOUNT PROFILE */

async function getActiveProfile(user = auth.currentUser) {

    if (!user) {
        throw accountError(
            "account/not-signed-in",
            "Please sign in to continue."
        );
    }

    const reference = doc(db, "users", user.uid);
    const snapshot = await getDocFromServer(reference);

    if (!snapshot.exists()) {
        throw accountError(
            "account/profile-missing",
            "Account profile was not found."
        );
    }

    const profile = snapshot.data();

    if (profile.status !== "active") {
        throw accountError(
            "account/inactive",
            "Your account is inactive. Please contact the administrator."
        );
    }

    if (!["admin", "user"].includes(profile.role)) {
        throw accountError(
            "account/invalid-role",
            "Invalid account role."
        );
    }

    return {
        uid: user.uid,
        name: profile.name,
        email: user.email,
        role: profile.role,
        status: profile.status
    };
}

/* REGISTER STANDARD USER */

async function registerAccount(name, email, password) {

    const cleanName = String(name).trim();
    const cleanEmail = normalizeEmail(email);

    if (!cleanName || cleanName.length > 80) {
        throw accountError(
            "account/invalid-name",
            "Please enter a valid name."
        );
    }

    let credential;

    try {

        credential = await createUserWithEmailAndPassword(
            auth,
            cleanEmail,
            password
        );

    } catch (error) {

        // Recover an incomplete registration only when
        // the correct account credentials are supplied.

        if (error.code !== "auth/email-already-in-use") {
            throw error;
        }

        credential = await signInWithEmailAndPassword(
            auth,
            cleanEmail,
            password
        );
    }

    const user = credential.user;
    const reference = doc(db, "users", user.uid);

    try {

        await runTransaction(db, async transaction => {

            const snapshot = await transaction.get(reference);

            if (snapshot.exists()) {
                throw accountError(
                    "auth/email-already-in-use",
                    "This account is already registered."
                );
            }

            transaction.set(reference, {
                name: cleanName,
                email: user.email,
                role: "user",
                status: "active"
            });

        });

        return await getActiveProfile(user);

    } finally {

        // Registration does not automatically
        // grant access to the dashboard.

        await signOut(auth);
    }
}

/* LOGIN ACCOUNT */

async function loginAccount(email, password) {

    const credential = await signInWithEmailAndPassword(
        auth,
        normalizeEmail(email),
        password
    );

    try {

        return await getActiveProfile(credential.user);

    } catch (error) {

        await signOut(auth);
        throw error;

    }
}

/* GET CURRENT ACCOUNT */

async function getCurrentAccount() {

    await auth.authStateReady();

    if (!auth.currentUser) {
        return null;
    }

    return await getActiveProfile(auth.currentUser);
}

/* AUTHENTICATION STATE OBSERVER */

function observeAuth(callback, errorCallback) {
    return onAuthStateChanged(auth, callback, errorCallback);
}

/* LOGOUT ACCOUNT */

async function logoutAccount() {
    await signOut(auth);
}

/* PASSWORD RESET */

async function resetPassword(email) {

    await sendPasswordResetEmail(
        auth,
        normalizeEmail(email)
    );

}

/* EXPORT AUTHENTICATION SERVICES */

export {
    registerAccount,
    loginAccount,
    logoutAccount,
    getCurrentAccount,
    getActiveProfile,
    observeAuth,
    resetPassword
};