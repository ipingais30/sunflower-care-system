/* =========================================
   SMART SUNFLOWER CARE
   FIREBASE CONFIGURATION
========================================= */

import { initializeApp }
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth }
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore }
from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

/* FIREBASE PROJECT CONFIGURATION */

const firebaseConfig = {
    apiKey: "AIzaSyA3Ckd8J-sYDHtY-3MzTlFtZgsoQ3b9lJ0",
    authDomain: "smart-sunflower-care.firebaseapp.com",
    projectId: "smart-sunflower-care",
    storageBucket: "smart-sunflower-care.firebasestorage.app",
    messagingSenderId: "731217133117",
    appId: "1:731217133117:web:1e40092e0364429c38f454"
};

/* INITIALIZE FIREBASE */

const app = initializeApp(firebaseConfig);

/* INITIALIZE SERVICES */

const auth = getAuth(app);
const db = getFirestore(app);

/* EXPORT SERVICES */

export { app, auth, db };

console.log("Smart Sunflower Firebase initialized.");