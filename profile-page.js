

(function () {

"use strict";

const get = id => document.getElementById(id);

const SESSION_KEY = "sunflowerCurrentUser";

const USERS_KEY = "sunflowerUsers";

let savedUser = null;

let pictureSource = null;

let pictureKey = "";

let saving = false;

// STORAGE HELPERS

function readJSON(key,fallback) {

    try {

        const value = localStorage.getItem(key);

        return value === null
            ? fallback
            : JSON.parse(value);

    } catch {

        return fallback;

    }

}

function readArray(key) {

    const value = readJSON(key,[]);

    return Array.isArray(value)
        ? value
        : [];

}

function normalizeEmail(email) {

    return String(email || "")
        .trim()
        .toLowerCase();

}

// POPUP HELPERS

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

            confirmButtonColor: "#ca8a04"

        });

    }

    window.alert(message);

    return Promise.resolve();

}

async function confirmAction(message,buttonText) {

    if (window.Swal) {

        const result = await Swal.fire({

            icon: "warning",

            title: "Are you sure?",

            text: message,

            showCancelButton: true,

            confirmButtonText: buttonText,

            cancelButtonText: "Cancel",

            confirmButtonColor: "#dc2626",

            cancelButtonColor: "#475569"

        });

        return result.isConfirmed;

    }

    return window.confirm(message);

}

// SESSION VALIDATION
function getCurrentAccount() {

    return window.SunflowerAccountStorage
        ?.getCurrentAccount() || null;

}

function requireAccount() {

    const account = getCurrentAccount();

    if (!account) {

        window.location.replace("login.html");

        return null;

    }

    return account;

}

function sameAccount() {

    const current = requireAccount();

    if (!current || !savedUser) {

        return false;

    }

    if (

        normalizeEmail(current.email) !==

        normalizeEmail(savedUser.email)

    ) {

        window.location.reload();

        return false;

    }

    return true;

}

// PROFILE IMAGE VALIDATION

function validPicture(source) {

    return typeof source === "string" &&

        /^data:image\/(?:jpeg|png|webp);base64,/i

        .test(source);

}

function readPicture() {

    try {

        const source = localStorage.getItem(
            pictureKey
        );

        return validPicture(source)
            ? source
            : null;

    } catch {

        return null;

    }

}

function initials(name) {

    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!parts.length) {

        return "👤";

    }

    return parts

        .slice(0,2)

        .map(part =>
            Array.from(part)[0] || ""
        )

        .join("")

        .toUpperCase();

}

function displayPicture(source) {

    const avatar = get("profileAvatar");

    avatar.replaceChildren();

    if (validPicture(source)) {

        const image = document.createElement(
            "img"
        );

        image.src = source;

        image.alt = "Account profile picture";

        image.onerror = function () {

            avatar.textContent =
                initials(savedUser.name);

            pictureSource = null;

            updateCompletion();

        };

        avatar.appendChild(image);

    } else {

        avatar.textContent =
            initials(savedUser.name);

    }

    get("removePicture").disabled =
        !validPicture(source);

    get("uploadPicture").textContent =
        validPicture(source)

        ? "📷 Change Picture"

        : "📷 Upload Picture";

}

// PROFILE COMPLETION

function updateCompletion() {

    const checks = [

        {

            id: "nameCheck",

            complete: Boolean(
                savedUser.name.trim()
            )

        },

        {

            id: "emailCheck",

            complete: Boolean(
                savedUser.email.trim()
            )

        },

        {

            id: "roleCheck",

            complete: ["admin","user"]
                .includes(savedUser.role)

        },

        {

            id: "pictureCheck",

            complete: validPicture(
                pictureSource
            )

        }

    ];

    let completed = 0;

    checks.forEach(check => {

        get(check.id).textContent =
            check.complete ? "✅" : "⬜";

        if (check.complete) {

            completed++;

        }

    });

    const percentage = Math.round(

        completed / checks.length * 100

    );

    get("statCompletion").textContent =
        percentage + "%";

    get("completionText").textContent =
        percentage + "%";

    get("completionBar").style.width =
        percentage + "%";

    get("completionProgress").setAttribute(

        "aria-valuenow",

        percentage

    );

}

// RENDER ACCOUNT

function renderAccount() {

    const admin = savedUser.role === "admin";

    const roleName = admin

        ? "Administrator"

        : "Regular User";

    get("welcomeName").textContent =
        savedUser.name || "Sunflower User";

    get("identityName").textContent =
        savedUser.name || "Sunflower User";

    get("identityEmail").textContent =
        savedUser.email;

    get("fullName").value =
        savedUser.name;

    get("email").value =
        savedUser.email;

    get("role").value =
        roleName;

    get("detailRole").textContent =
        roleName;

    get("statRole").textContent =
        admin ? "Admin" : "User";

    get("roleBadge").textContent =
        admin ? "🛡️ Administrator" : "👤 Regular User";

    get("roleBadge").classList.toggle(

        "admin-role",

        admin

    );

    get("adminAccess").hidden =
        !admin;

    get("roleDescription").textContent =
        admin

        ? "Your Firebase account has access to the administration dashboard and user management tools."

        : "Your Firebase account has access to regular cultivation management modules.";

    pictureKey =

        "sunflowerPictureUID_" + savedUser.uid;

    pictureSource = readPicture();

    displayPicture(pictureSource);

    updateCompletion();

    updateNameCounter();

    updateFormState();

}

// NAME COUNTER

function updateNameCounter() {

    get("nameCounter").textContent =

        get("fullName").value.length +

        " / 80";

}

function updateFormState() {

    const changed =

        get("fullName").value.trim() !==

        savedUser.name;

    get("saveProfile").disabled =

        !changed || saving;

    get("resetProfile").disabled =

        !changed || saving;

}

// SAVE PERSONAL INFORMATION

async function saveProfile(event) {

    event.preventDefault();

    if (saving || !sameAccount()) {

        return;

    }

    const newName = get("fullName")
        .value.trim();

    if (!newName || newName.length > 80) {

        await notify(

            "warning",

            "Please enter a valid name between 1 and 80 characters."

        );

        return;

    }

    saving=true; updateFormState();
    try {
        await (await import("./firebase-management.js")).saveName(newName);
        await notify("success","Your profile has been saved to Firebase.");
        location.reload();
    } catch(error) {
        await notify("error","Unable to save your profile. Please retry.");
    } finally {saving=false;updateFormState();}
}

// UPLOAD PROFILE PICTURE
// UPLOAD PROFILE PICTURE

function uploadPicture(file) {

    if (!file || !sameAccount()) {

        return;

    }

    const allowedTypes = [

        "image/jpeg",

        "image/png",

        "image/webp"

    ];

    if (!allowedTypes.includes(file.type)) {

        notify(

            "warning",

            "Please select a JPG, PNG or WEBP image."

        );

        return;

    }

    if (file.size > 1024 * 1024) {

        notify(

            "warning",

            "Profile picture must not exceed 1 MB."

        );

        return;

    }

    const reader = new FileReader();

    get("uploadPicture").disabled = true;

    get("removePicture").disabled = true;

    reader.onerror = function () {

        get("uploadPicture").disabled = false;

        get("removePicture").disabled =
            !pictureSource;

        notify(

            "error",

            "Unable to read the selected image."

        );

    };

    reader.onload = function () {

        const source = reader.result;

        if (!validPicture(source)) {

            get("uploadPicture").disabled = false;

            get("removePicture").disabled =
                !pictureSource;

            notify(

                "error",

                "The selected image is invalid."

            );

            return;

        }

        const preview = new Image();

        preview.onerror = function () {

            get("uploadPicture").disabled = false;

            get("removePicture").disabled =
                !pictureSource;

            notify(

                "error",

                "The selected file could not be displayed as an image."

            );

        };

        preview.onload = async function () {

            if (!sameAccount()) return;

            try {

                localStorage.setItem(

                    pictureKey,

                    source

                );

            } catch {

                get("uploadPicture").disabled = false;

                get("removePicture").disabled =
                    !pictureSource;

                await notify(

                    "error",

                    "Unable to save your picture. Browser storage may be full."

                );

                return;

            }

            pictureSource = source;

            displayPicture(source);

            updateCompletion();

            get("uploadPicture").disabled = false;

            await notify(

                "success",

                "Profile picture updated successfully."

            );

            window.location.reload();

        };

        preview.src = source;

    };

    reader.readAsDataURL(file);

}

// REMOVE PROFILE PICTURE

async function removePicture() {

    if (!pictureSource || !sameAccount()) {

        return;

    }

    const confirmed = await confirmAction(

        "Remove your current profile picture?",

        "Yes, Remove"

    );

    if (!confirmed || !sameAccount()) {

        return;

    }

    try {

        localStorage.removeItem(pictureKey);

    } catch {

        await notify(

            "error",

            "Unable to remove your profile picture."

        );

        return;

    }

    pictureSource = null;

    get("profilePicture").value = "";

    displayPicture(null);

    updateCompletion();

    await notify(

        "success",

        "Profile picture removed successfully."

    );

    window.location.reload();

}

// ACTIVITY DATA SOURCES

const activitySources = [

    {

        icon: "☀️",

        name: "Sunlight Assessments",

        keys: ["sunflowerSunlightHistory"],

        file: "sunlight.html"

    },

    {

        icon: "🐛",

        name: "Pest & Disease Assessments",

        keys: ["sunflowerDiseaseHistory"],

        file: "pest-disease.html"

    },

    {

        icon: "💧",

        name: "Watering & Maintenance",

        keys: [

            "sunflowerWateringAssessments",

            "sunflowerWateringHistory",

            "sunflowerWateringSchedules",

            "sunflowerMaintenanceTasks"

        ],

        file: "watering.html"

    },

    {

        icon: "📋",

        name: "Care Recommendations",

        keys: [

            "sunflowerCareHistory",

            "sunflowerCareTasks"

        ],

        file: "recommendations.html"

    },

    {

        icon: "🌱",

        name: "Seed Recommendations",

        keys: ["sunflowerSeedHistory"],

        file: "seed-selection.html"

    },

    {

        icon: "📐",

        name: "Planting Plans",

        keys: ["sunflowerPlantingPlans"],

        file: "planting-planner.html"

    },

    {

        icon: "🧪",

        name: "Soil & Fertilizer Records",

        keys: [

            "sunflowerSoilHistory",

            "sunflowerFertilizerHistory"

        ],

        file: "fertilizer-soil.html"

    },

    {

        icon: "🌦️",

        name: "Weather Assessments",

        keys: ["sunflowerWeatherHistory"],

        file: "weather.html"

    },

    {

        icon: "🌻",

        name: "Harvest & Seed Records",

        keys: [

            "sunflowerHarvestHistory",

            "sunflowerYieldHistory",

            "sunflowerSeedInventory"

        ],

        file: "harvest.html"

    }

];

// ELEMENT HELPER

function createElement(tag,className,text) {

    const node = document.createElement(tag);

    if (className) {

        node.className = className;

    }

    if (text !== undefined) {

        node.textContent = text;

    }

    return node;

}

// RENDER CULTIVATION ACTIVITY

function renderActivity() {

    const grid = get("activityGrid");

    grid.replaceChildren();

    const records = activitySources.map(

        source => ({

            ...source,

            count: source.keys.reduce(

                (total,key) =>

                    total + readArray(key)

                    .filter(item =>

                        item &&

                        typeof item === "object"

                    ).length,

                0

            )

        })

    );

    const total = records.reduce(

        (sum,record) => sum + record.count,

        0

    );

    const maximum = Math.max(

        1,

        ...records.map(record => record.count)

    );

    get("statRecords").textContent =

        total.toLocaleString();

    const notifications = readArray(

        "sunflowerNotifications"

    );

    const unread = notifications.filter(

        item => item && item.read === false

    ).length;

    get("statNotifications").textContent =

        unread.toLocaleString();

    records.forEach(record => {

        const card = createElement(

            "article",

            "activity-card"

        );

        const icon = createElement(

            "div",

            "activity-icon",

            record.icon

        );

        const count = createElement(

            "div",

            "activity-number",

            record.count.toLocaleString()

        );

        const name = createElement(

            "div",

            "activity-name",

            record.name

        );

        const track = createElement(

            "div",

            "activity-bar-track"

        );

        const fill = createElement(

            "div",

            "activity-bar-fill"

        );

        fill.style.width =

            (record.count / maximum * 100) + "%";

        track.appendChild(fill);

        const link = createElement(

            "a",

            "activity-link",

            "Open Module →"

        );

        link.href = record.file;

        card.append(

            icon,

            count,

            name,

            track,

            link

        );

        grid.appendChild(card);

    });

    get("lastRefresh").textContent =

        "Last refreshed: " +

        new Date().toLocaleString() +

        " | Counts include saved assessments, tasks, plans and inventory entries.";

}

// LOGOUT

async function logoutAccount() {

    if (!sameAccount()) return;

    const confirmed = await confirmAction(

        "Do you want to sign out of your current account?",

        "Yes, Logout"

    );

    if (!confirmed || !sameAccount()) {

        return;

    }

    try {

        await window.SunflowerPage.logout();

        window.location.replace(

            "login.html"

        );

    } catch {

        await notify(

            "error",

            "Unable to sign out. Please try again."

        );

    }

}

// INITIALIZATION

savedUser = requireAccount();

if (!savedUser) return;

renderAccount();

renderActivity();

// EVENT LISTENERS

get("profileForm").addEventListener(

    "submit",

    saveProfile

);

get("fullName").addEventListener(

    "input",

    function () {

        updateNameCounter();

        updateFormState();

    }

);

get("resetProfile").addEventListener(

    "click",

    function () {

        get("fullName").value =
            savedUser.name;

        updateNameCounter();

        updateFormState();

    }

);

get("uploadPicture").addEventListener(

    "click",

    function () {

        get("profilePicture").click();

    }

);

get("profilePicture").addEventListener(

    "change",

    function () {

        const file = this.files[0];

        this.value = "";

        uploadPicture(file);

    }

);

get("removePicture").addEventListener(

    "click",

    removePicture

);

get("refreshActivity").addEventListener(

    "click",

    renderActivity

);

get("logoutButton").addEventListener(

    "click",

    logoutAccount

);

// REFRESH WHEN BROWSER DATA CHANGES

window.addEventListener(

    "storage",

    function (event) {

        if (!sameAccount()) return;

        if (

            event.key === SESSION_KEY ||

            event.key === USERS_KEY ||

            event.key === pictureKey ||

            event.key === null

        ) {

            window.location.reload();

            return;

        }

        renderActivity();

    }

);

document.addEventListener(

    "visibilitychange",

    function () {

        if (document.hidden) return;

        if (!sameAccount()) return;

        const latest = getCurrentAccount();

        if (

            latest.name !== savedUser.name ||

            latest.role !== savedUser.role ||

            readPicture() !== pictureSource

        ) {

            window.location.reload();

            return;

        }

        renderActivity();

    }

);

window.addEventListener(

    "pageshow",

    function (event) {

        if (event.persisted && sameAccount()) {

            window.location.reload();

        }

    }

);

})();

