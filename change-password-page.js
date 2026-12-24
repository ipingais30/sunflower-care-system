

(function () {

"use strict";

const get = id => document.getElementById(id);

const SESSION_KEY = "sunflowerCurrentUser";

const USERS_KEY = "sunflowerUsers";

let activeEmail = "";

let busy = false;

// NORMALIZE EMAIL

function normalizeEmail(email) {

    return String(email || "")
        .trim()
        .toLowerCase();

}

// READ SESSION

function getAccount(){return window.SunflowerAccountStorage.getCurrentAccount();}
function requireAccount() {

    try {

        const account = getAccount();

        if (!account) {

            document.documentElement.style.visibility = "hidden";

            window.location.replace("login.html");

            return null;

        }

        if (

            activeEmail &&

            normalizeEmail(account.email) !== activeEmail

        ) {

            window.location.reload();

            return null;

        }

        const accountStorage =
            window.SunflowerAccountStorage;

        if (

            !accountStorage ||

            typeof accountStorage.hasValidSession !== "function" ||

            !accountStorage.hasValidSession()

        ) {

            document.documentElement.style.visibility = "hidden";

            window.location.replace("login.html");

            return null;

        }

        return account;

    } catch {

        document.documentElement.style.visibility = "hidden";

        window.location.replace("login.html");

        return null;

    }

}
// POPUP NOTIFICATIONS

function notify(type,message) {

    if (window.Swal) {

        return Swal.fire({

            icon: type,

            title: type === "success"

                ? "Success"

                : type === "error"

                ? "Error"

                : "Notice",

            text: message,

            confirmButtonColor: "#ca8a04",

            allowOutsideClick: false

        });

    }

    window.alert(message);

    return Promise.resolve();

}

// CONFIRM PASSWORD CHANGE

async function confirmUpdate() {

    if (window.Swal) {

        const result = await Swal.fire({

            icon: "warning",

            title: "Update Password?",

            text:
                "Your current login session will end. You will need to sign in again using your new password.",

            showCancelButton: true,

            confirmButtonText: "Yes, Update Password",

            cancelButtonText: "Cancel",

            confirmButtonColor: "#ca8a04",

            cancelButtonColor: "#475569",

            allowOutsideClick: false

        });

        return result.isConfirmed;

    }

    return window.confirm(

        "Update your password and sign out?"

    );

}

// FORMAT LAST UPDATE DATE

function formatDate(value) {

    if (!value) {

        return "Not Recorded";

    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "Not Recorded";

    }

    return date.toLocaleString();

}

// ACCOUNT INITIALS

function initials(name) {

    return String(name || "Sunflower User")

        .trim()

        .split(/\s+/)

        .filter(Boolean)

        .slice(0,2)

        .map(part => Array.from(part)[0] || "")

        .join("")

        .toUpperCase() || "SU";

}

// DISPLAY ACCOUNT

function renderAccount(account) {

    const role = account.role === "admin"

        ? "Administrator"

        : "Regular User";

    get("heroName").textContent =
        account.name || "Sunflower User";

    get("accountName").textContent =
        account.name || "Sunflower User";

    get("accountEmail").textContent =
        account.email;

    get("accountRole").textContent =
        role;

    get("detailEmail").textContent =
        account.email;

    get("detailRole").textContent =
        role;

    get("statRole").textContent =

        account.role === "admin"

            ? "Admin"

            : "User";

    get("detailUpdated").textContent =

        formatDate(account.passwordUpdatedAt);

    const updated = account.passwordUpdatedAt

        ? new Date(account.passwordUpdatedAt)

        : null;

    get("statUpdated").textContent =

        updated && !Number.isNaN(updated.getTime())

            ? updated.toLocaleDateString()

            : "Not Recorded";

    const avatar = get("accountAvatar");

    avatar.textContent = initials(account.name);

    try {

        const picture = localStorage.getItem(

            "sunflowerPictureUID_" + account.uid

        );

        if (

            picture &&

            /^data:image\/(?:jpeg|png|webp);base64,/i

            .test(picture)

        ) {

            const image = document.createElement("img");

            image.src = picture;

            image.alt = "Account profile picture";

            image.onerror = function () {

                avatar.textContent = initials(account.name);

            };

            avatar.replaceChildren(image);

        }

    } catch {

        // Initials remain available if image storage fails.

    }

}

// UPDATE REQUIREMENT STATUS

function setRequirement(id,passed) {

    const row = get(id);

    row.classList.toggle("passed",passed);

    row.querySelector(".requirement-icon")

        .textContent = passed ? "✅" : "⬜";

}

// PASSWORD STRENGTH ESTIMATION

function evaluateStrength(password) {

    if (!password) {

        return {

            score: 0,

            label: "Not Entered",

            color: "#94a3b8"

        };

    }

    let score = 0;

    if (password.length >= 8) score += 20;

    if (password.length >= 12) score += 25;

    if (password.length >= 16) score += 15;

    if (/[A-Z]/.test(password)) score += 10;

    if (/[a-z]/.test(password)) score += 10;

    if (/[0-9]/.test(password)) score += 10;

    if (/[^A-Za-z0-9\s]/.test(password)) score += 10;

    const commonPattern =

        /password|123456|qwerty|letmein|admin/i

        .test(password);

    const repeatedCharacters =

        /^(.)\1+$/.test(password);

    if (

        password.length < 8 ||

        commonPattern ||

        repeatedCharacters ||

        !password.trim()

    ) {

        score = Math.min(score,25);

    }

    score = Math.max(0,Math.min(100,score));

    if (score < 40) {

        return {

            score: score,

            label: "Weak",

            color: "#ef4444"

        };

    }

    if (score < 65) {

        return {

            score: score,

            label: "Fair",

            color: "#f59e0b"

        };

    }

    if (score < 85) {

        return {

            score: score,

            label: "Good",

            color: "#38bdf8"

        };

    }

    return {

        score: score,

        label: "Strong",

        color: "#22c55e"

    };

}

// UPDATE LIVE PASSWORD INDICATORS

function updateIndicators() {

    const current = get("currentPassword").value;

    const password = get("newPassword").value;

    const confirmation = get("confirmPassword").value;

    const validLength =

        password.length >= 8 &&

        password.length <= 128 &&

        Boolean(password.trim());

    const different =

        Boolean(current) &&

        Boolean(password) &&

        current !== password;

    const matching =

        Boolean(password) &&

        Boolean(confirmation) &&

        password === confirmation;

    setRequirement(

        "requireLength",

        validLength

    );

    setRequirement(

        "requireDifferent",

        different

    );

    setRequirement(

        "requireMatch",

        matching

    );

    setRequirement(

        "recommendLong",

        password.length >= 12

    );

    setRequirement(

        "recommendUpper",

        /[A-Z]/.test(password)

    );

    setRequirement(

        "recommendLower",

        /[a-z]/.test(password)

    );

    setRequirement(

        "recommendNumber",

        /[0-9]/.test(password)

    );

    setRequirement(

        "recommendSymbol",

        /[^A-Za-z0-9\s]/.test(password)

    );

    const strength = evaluateStrength(password);

    get("strengthText").textContent =
        strength.label;

    get("strengthText").style.color =
        strength.color;

    get("statStrength").textContent =
        strength.label;

    get("statStrength").style.color =
        strength.color;

    get("strengthBar").style.width =
        strength.score + "%";

    get("strengthBar").style.background =
        strength.color;

    get("strengthProgress").setAttribute(

        "aria-valuenow",

        strength.score

    );

    const matchMessage = get("matchMessage");

    if (!confirmation) {

        matchMessage.textContent = "";

    } else if (matching) {

        matchMessage.textContent =
            "✓ Passwords match.";

        matchMessage.style.color =
            "#22c55e";

    } else {

        matchMessage.textContent =
            "✕ Passwords do not match.";

        matchMessage.style.color =
            "#ef4444";

    }

    get("updateButton").disabled =

        busy ||

        !current ||

        !validLength ||

        !different ||

        !matching;

    get("resetButton").disabled = busy;

}

// SHOW AND HIDE PASSWORDS

document.querySelectorAll(".toggle-password")

    .forEach(button => {

        button.addEventListener("click",function () {

            const input = get(this.dataset.target);

            const visible = input.type === "password";

            input.type = visible ? "text" : "password";

            this.textContent = visible ? "Hide" : "Show";

            this.setAttribute(

                "aria-pressed",

                String(visible)

            );

            this.setAttribute(

                "aria-label",

                (visible ? "Hide " : "Show ") +

                input.id.replace(/([A-Z])/g," $1").toLowerCase()

            );

        });

    });

// CLEAR PASSWORD FORM

function clearForm() {

    get("passwordForm").reset();

    document.querySelectorAll(".password-input")

        .forEach(input => {

            input.type = "password";

        });

    document.querySelectorAll(".toggle-password")

        .forEach(button => {

            button.textContent = "Show";

            button.setAttribute("aria-pressed","false");

            button.setAttribute(

                "aria-label",

                "Show " +

                button.dataset.target

                    .replace(/([A-Z])/g," $1")

                    .toLowerCase()

            );

        });

    updateIndicators();

}

// PASSWORD UPDATE

async function updatePassword(event) {

    event.preventDefault();

    if (busy) return;

    const account = requireAccount();

    if (!account) return;

    const current = get("currentPassword").value;

    const password = get("newPassword").value;

    const confirmation = get("confirmPassword").value;

    if (

        password.length < 8 ||

        password.length > 128 ||

        !password.trim()

    ) {

        await notify(

            "warning",

            "Enter a password containing 8 to 128 characters."

        );

        return;

    }

    if (password !== confirmation) {

        await notify(

            "error",

            "Your new passwords do not match."

        );

        return;

    }

    if (password === current) {

        await notify(

            "warning",

            "Your new password must be different from your current password."

        );

        return;

    }

    busy = true;

    updateIndicators();

    let passwordSaved = false;

    try {

        const confirmed = await confirmUpdate();

        if (!confirmed) {

            return;

        }

        const latestAccount = requireAccount();

        if (!latestAccount) return;

        await (await import("./firebase-management.js")).changePassword(current,password);
        passwordSaved=true;
        clearForm();

        await notify(

            "success",

            "Password updated successfully! Please sign in again using your new password."

        );

        await window.SunflowerPage.logout();
        window.location.replace("login.html");

    } catch (error) {

        if (passwordSaved) {

            clearForm();

            await notify(

                "warning",

                "Your password was saved, but the session could not be fully cleared. Please sign in again using your new password."

            );

            window.location.replace("login.html");

        } else {

            await notify(

                "error",

                ["auth/wrong-password","auth/invalid-credential"].includes(error.code) ? "Your current password is incorrect." : "Unable to update your password. Check your connection and password requirements."

            );

        }

    } finally {

        busy = false;

        updateIndicators();

    }

}

// INITIALIZATION

const account = requireAccount();

if (!account) return;

activeEmail = normalizeEmail(account.email);

renderAccount(account);

clearForm();

// FORM EVENTS

[

    "currentPassword",

    "newPassword",

    "confirmPassword"

].forEach(id => {

    get(id).addEventListener(

        "input",

        updateIndicators

    );

});

get("passwordForm").addEventListener(

    "submit",

    updatePassword

);

get("resetButton").addEventListener(

    "click",

    clearForm

);

// SESSION VALIDATION

window.addEventListener("storage",function (event) {

    if (

        event.key === SESSION_KEY ||

        event.key === USERS_KEY ||

        event.key === null

    ) {

        const latest = requireAccount();

        if (!latest) return;

        clearForm();

        renderAccount(latest);

    }

});

document.addEventListener(

    "visibilitychange",

    function () {

        if (!document.hidden && !busy) {

            const latest = requireAccount();

            if (latest) {

                renderAccount(latest);

            }

        }

    }

);

window.addEventListener("pageshow",function (event) {

    if (event.persisted) {

        if (requireAccount()) {

            clearForm();

        }

    }

});

})();

