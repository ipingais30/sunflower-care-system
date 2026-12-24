
"use strict";

/* STORAGE CONFIGURATION */

const NOTIFICATION_KEY = "sunflowerNotifications";

const SETTINGS_KEY = "sunflowerSettings";

const NOTIFICATION_SETTINGS_KEY =
    "sunflowerNotificationSettings";

let activeAccount = null;

let pictureCache;

let pictureEmail;

let logoutPending = false;

let redirecting = false;

let engineStarted = false;

let engineError = "";

let syncPending = false;

/* STORAGE HELPERS */

function get(id) {
    return document.getElementById(id);
}
const dashboardStorageIssues = new Set();

function readStorage(key, fallback) {

    try {

        const value = localStorage.getItem(key);

        if (value === null) return fallback;

        return JSON.parse(value);

    } catch (error) {

        dashboardStorageIssues.add(key);

        return fallback;

    }

}

function readArray(key) {

    const data = readStorage(key, []);

    if (!Array.isArray(data)) {

    dashboardStorageIssues.add(key);

    return [];

}

    const seen = new Set();

    return data.filter(item => {

        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {
            return false;
        }

        const validId =
            typeof item.id === "string" ||
            typeof item.id === "number";

        if (!validId || !String(item.id).trim()) {
            return true;
        }

        const signature = JSON.stringify(item);

        if (seen.has(signature)) {
            return false;
        }

        seen.add(signature);

        return true;

    });

}

function normalizeEmail(email) {

    return String(email || "")
        .trim()
        .toLowerCase();

}
function isValidNumeric(value) {

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return false;
    }

    if (
        typeof value === "string" &&
        !value.trim()
    ) {
        return false;
    }

    return Number.isFinite(Number(value));

}

function getNumber(value) {

    if (!isValidNumeric(value)) {
        return 0;
    }

    return Math.max(0, Number(value));

}


function formatNumber(value, decimals = 0) {

    return getNumber(value).toLocaleString("en-MY", {

        maximumFractionDigits: decimals

    });

}

function safeText(value, fallback = "Not recorded") {

    if (
        value === undefined ||
        value === null ||
        value === ""
    ) {

        return fallback;

    }

    return String(value);

}
function timestamp(value) {

    if (
        typeof value !== "string" &&
        typeof value !== "number"
    ) {
        return -Infinity;
    }

    if (
        typeof value === "string" &&
        !value.trim()
    ) {
        return -Infinity;
    }

    if (
        typeof value === "number" &&
        !Number.isFinite(value)
    ) {
        return -Infinity;
    }

    const time = new Date(value).getTime();

    return Number.isFinite(time)
        ? time
        : -Infinity;

}
function recordDate(record) {

    if (
        !record ||
        typeof record !== "object" ||
        Array.isArray(record)
    ) {
        return "";
    }

    const candidates = [

        record.createdAt,
        record.retrievedAt,
        record.date,
        record.time,
        record.collectionDate,
        record.updatedAt,
        record.savedAt

    ];

    for (const value of candidates) {

        if (Number.isFinite(timestamp(value))) {
            return value;
        }

    }

    return "";

}
function latest(key) {

    const records = readArray(key);

    let latestRecord = null;
    let latestTime = -Infinity;

    for (const record of records) {

        const time = timestamp(recordDate(record));

        if (latestRecord === null || time > latestTime) {

            latestRecord = record;
            latestTime = time;

        }

    }

    return latestRecord;

}


function formatDate(value) {

    const time = timestamp(value);

    return Number.isFinite(time)

        ? new Date(time).toLocaleString("en-MY")

        : safeText(value, "Date unavailable");

}

/* ACCOUNT VALIDATION */
function getCurrentUser() {
    const account = window.SunflowerAccountStorage?.getCurrentAccount();
    if (!account || (activeAccount && activeAccount.uid !== account.uid)) return null;
    activeAccount = account;
    return account;
}

function invalidSession() {
    if (redirecting) return;
    redirecting = true;
    get("mainWrapper").hidden = true;
    get("sidebar").hidden = true;
    try { getNotificationEngine()?.stop(); } catch { /* fail closed */ }
    engineStarted = false;
    window.location.replace("login.html");
}
/* PROFILE PICTURE */

function updateProfilePicture(user) {

    const button = get("profileButton");

    const initials = String(user.name || "User").trim().split(/\s+/).slice(0,2)
                .map(part => Array.from(part)[0] || "").join("").toUpperCase() || "U";
            const email = normalizeEmail(user.email);

    try {

        const picture = localStorage.getItem(

            "sunflowerPictureUID_" + user.uid

        );

        if (
            picture === pictureCache &&
            email === pictureEmail && (button.querySelector("img") || button.textContent === initials)
        ) {

            return;

        }

        pictureCache = picture;

        pictureEmail = email;

        button.textContent = initials;

        if (
            picture &&
            /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i
                .test(picture)
        ) {

            const image = document.createElement("img");

            image.alt = "Profile Picture";

            image.onerror = function () {

                if (button.contains(image)) {

                    button.textContent = initials;

                }

            };

            image.src = picture;

            button.replaceChildren(image);

        }

    } catch {

        button.textContent = initials;

        pictureCache = undefined;

    }

}

/* INITIALIZE ACCOUNT */

function initializeAccount() {

    if (logoutPending || redirecting) return false;

    const user = getCurrentUser();

    if (!user) {

        invalidSession();

        return false;

    }

    get("welcomeName").textContent =
        safeText(user.name, "User");

    get("navUsername").textContent =
        safeText(user.name, "User");

    get("profileEmail").textContent =
        user.email;

    const isAdmin = user.role === "admin";

    get("accountRole").textContent = isAdmin

        ? "Administrator"

        : "User Account";

    get("adminNavigation").hidden = !isAdmin;

    get("adminLink").hidden = !isAdmin;

    get("adminSection").hidden = !isAdmin;

    updateProfilePicture(user);

    get("sidebar").hidden = false;

    get("mainWrapper").hidden = false;

    return true;

}

/* NOTIFICATION ENGINE INTEGRATION */

function getNotificationEngine() {

    return window.SunflowerNotificationEngine || null;

}

async function initializeNotificationEngine() {

    if (logoutPending || redirecting) return false;

    if (!initializeAccount()) return false;

    const engine = getNotificationEngine();

    if (!engine) {
        engineError = "Notification Engine is unavailable.";
        updateEngineStatus();
        return false;
    }

    if (engineStarted) return true;

    try {

        if (typeof engine.start === "function") {
            await engine.start();
        }

        if (
            logoutPending ||
            redirecting ||
            !initializeAccount()
        ) {

            if (typeof engine.stop === "function") {
                engine.stop();
            }

            engineStarted = false;
            return false;
        }

        engineStarted = true;
        engineError = "";

        updateEngineStatus();

        return true;

    } catch (error) {

        engineStarted = false;

        engineError =
            "Unable to initialize Notification Engine.";

        console.error(error);

        if (!redirecting && !logoutPending) {
            updateEngineStatus();
        }

        return false;
    }
}
/* SYNCHRONIZE NOTIFICATIONS */

async function synchronizeNotifications(showPopup = false) {

    if (
        syncPending ||
        logoutPending ||
        redirecting
    ) {
        return;
    }

    if (!initializeAccount()) return;

    syncPending = true;

    const button = get("syncNotificationsButton");

    button.disabled = true;
    button.textContent = "Synchronizing...";

    try {

        const ready =
            await initializeNotificationEngine();

        if (logoutPending || redirecting) return;

        if (!initializeAccount()) return;

        if (!ready) {
            throw new Error(
                "Notification Engine is unavailable."
            );
        }

        const engine = getNotificationEngine();

        if (
            !engine ||
            typeof engine.requestSync !== "function"
        ) {
            throw new Error(
                "Manual synchronization is unavailable."
            );
        }

        await engine.requestSync();

        if (logoutPending || redirecting) return;

        if (!initializeAccount()) return;

        engineError = "";

        refreshDashboard();

        if (showPopup && !redirecting) {

            await showMessage(
                "Synchronization Requested",
                "The dashboard has requested notification synchronization.",
                "success"
            );
        }

    } catch (error) {

        if (logoutPending || redirecting) return;

        if (!initializeAccount()) return;

        engineError = safeText(
            error.message,
            "Notification synchronization failed."
        );

        console.error(error);

        updateEngineStatus();

        if (showPopup) {

            await showMessage(
                "Synchronization Unavailable",
                engineError,
                "warning"
            );
        }

    } finally {

        syncPending = false;

        button.disabled = false;

        button.textContent =
            "🔄 Synchronize Notifications";
    }
}
/* ENGINE STATUS */

function updateEngineStatus() {

    const engine = getNotificationEngine();

    const settings =
        readStorage(SETTINGS_KEY, {}) || {};

    const moduleSettings =
        readStorage(NOTIFICATION_SETTINGS_KEY, {}) || {};

    const categories = [

        "sunlight",
        "disease",
        "soil",
        "fertilizer",
        "weather",
        "harvest"

    ];

    const enabledCategories = categories.filter(key =>

        moduleSettings[key] !== false &&
        settings.modulePreferences?.[key] !== false

    ).length;

    const notificationsEnabled =
        settings.notifications !== false &&
        enabledCategories > 0;

    const remindersEnabled =
        settings.reminders !== false;

    const status = get("engineStatus");

    if (!engine || engineError) {

        status.textContent = "Check Connection";

        status.style.color = "#f87171";

    } else {

        status.textContent = engineStarted

            ? "Connected"

            : "Loaded";

        status.style.color = "#22c55e";

    }

    const alertStatus = get("automaticAlertStatus");

    alertStatus.textContent = notificationsEnabled

        ? enabledCategories + " of 6 modules enabled"

        : "Disabled in Settings";

    alertStatus.style.color = notificationsEnabled

        ? "#22c55e"

        : "#facc15";

    const reminderStatus = get("reminderStatus");

    reminderStatus.textContent = remindersEnabled

        ? "Enabled in Settings"

        : "Paused in Settings";

    reminderStatus.style.color = remindersEnabled

        ? "#22c55e"

        : "#facc15";

    if (engineError) {

        get("engineMessage").textContent =
            engineError;

    } else if (!engine) {

        get("engineMessage").textContent =

            "The notification-engine.js connection could not be detected. Check the script file.";

    } else if (
        !notificationsEnabled &&
        !remindersEnabled
    ) {

        get("engineMessage").textContent =

            "Automatic assessment alerts and scheduled reminders are disabled in System Settings.";

    } else {

        get("engineMessage").textContent =

            "The Notification Engine is connected. Alerts and reminders depend on saved records and enabled preferences while the website is running.";

    }

}

/* MODULE CONFIGURATION */

const modules = [

    {
        icon: "☀️",
        name: "Smart Sunlight Advisor",
        description:
            "Analyze sunlight exposure and identify unsuitable planting conditions.",
        file: "sunlight.html"
    },

    {
        icon: "🐛",
        name: "Smart Pest & Disease Control",
        description:
            "Assess plant symptoms and receive possible pest and disease recommendations.",
        file: "pest-disease.html"
    },

    {
        icon: "💧",
        name: "Watering & Maintenance",
        description:
            "Manage watering requirements and routine cultivation maintenance activities.",
        file: "watering.html"
    },

    {
        icon: "✨",
        name: "Care Recommendations",
        description:
            "Explore sunflower care guidance and improve cultivation practices.",
        file: "recommendations.html"
    },

    {
        icon: "🌱",
        name: "Smart Seed Selection",
        description:
            "Discover suitable sunflower varieties based on planting space and purpose.",
        file: "seed-selection.html"
    },

    {
        icon: "📐",
        name: "Smart Planting Planner",
        description:
            "Estimate planting capacity, seed requirements, land layout and cultivation costs.",
        file: "planting-planner.html"
    },

    {
        icon: "🧪",
        name: "Smart Fertilizer & Soil Assistant",
        description:
            "Assess soil suitability, nutrient symptoms and fertilizer application quantities.",
        file: "fertilizer-soil.html"
    },

    {
        icon: "🌦️",
        name: "Live Weather & Risk Advisory",
        description:
            "Access weather forecasts and review potential cultivation risks.",
        file: "weather.html"
    },

    {
        icon: "🌻",
        name: "Smart Harvest & Seed Collection",
        description:
            "Assess harvest readiness, estimate seed yield and manage collected seed inventory.",
        file: "harvest.html"
    },

    {
        icon: "🔔",
        name: "Smart Notification Centre",
        description:
            "Review cultivation alerts, scheduled reminders and notification preferences.",
        file: "notifications.html"
    },

    {
        icon: "🤖",
        name: "Smart Sunflower Chat Assistant",
        description:
            "Ask cultivation questions and receive rule-based guidance using saved assessments.",
        file: "chatbox.html"
    },

    {
        icon: "📋",
        name: "Activity History",
        description:
            "Access the system history page and review available saved records.",
        file: "history.html"
    }

];

/* CREATE MODULE CARDS */

function renderModules() {

    const grid = get("moduleGrid");

    grid.replaceChildren();

    modules.forEach(function (module) {

        const card = document.createElement("a");

        card.href = module.file;

        card.className = "module-card";

        const icon = document.createElement("div");

        icon.className = "module-icon";

        icon.textContent = module.icon;

        const title = document.createElement("h3");

        title.textContent = module.name;

        const description = document.createElement("p");

        description.textContent = module.description;

        const open = document.createElement("span");

        open.className = "module-open";

        open.textContent = "Open Module →";

        card.append(

            icon,
            title,
            description,
            open

        );

        grid.appendChild(card);

    });

}

/* ACTIVITY SOURCE CONFIGURATION */

const activitySources = [

    {
        key: "sunflowerSunlightHistory",
        icon: "☀️",
        title: "Sunlight Assessment",
        file: "sunlight.html",
        detail: r =>
            safeText(r.location || r.area) +
            " · " +
            safeText(r.hours) + " hours"
    },

    {
        key: "sunflowerDiseaseHistory",
        icon: "🐛",
        title: "Pest & Disease Assessment",
        file: "pest-disease.html",
        detail: r =>
            safeText(r.area) +
            " · " +
            safeText(r.diagnosis)
    },

    {
        key: "sunflowerWateringAssessments",
        icon: "💧",
        title: "Watering Assessment",
        file: "watering.html",
        detail: r =>
            safeText(r.area) +
            " · " +
            safeText(r.status)
    },

    {
        key: "sunflowerWateringHistory",
        icon: "🚿",
        title: "Water Usage Record",
        file: "watering.html",
        detail: r =>
            safeText(r.area) +
            " · " +
            formatNumber(r.volume, 2) + " L"
    },

    {
        key: "sunflowerWateringSchedules",
        icon: "📅",
        title: "Watering Schedule",
        file: "watering.html",
        detail: r =>
            safeText(r.area) +
            " · " +
            (r.completed ? "Completed" : "Pending")
    },

    {
        key: "sunflowerMaintenanceTasks",
        icon: "🛠️",
        title: "Maintenance Task",
        file: "watering.html",
        detail: r =>
            safeText(r.name) +
            " · " +
            (r.completed ? "Completed" : "Pending")
    },

    {
        key: "sunflowerCareHistory",
        icon: "✨",
        title: "Care Recommendations",
        file: "recommendations.html",
        detail: r =>
            safeText(r.name) +
            " · " +
            (
                Array.isArray(r.recommendations)
                    ? r.recommendations.length
                    : 0
            ) +
            " recommendations"
    },

    {
        key: "sunflowerCareTasks",
        icon: "✅",
        title: "Care Checklist Task",
        file: "recommendations.html",
        detail: r =>
            safeText(r.title) +
            " · " +
            (r.completed ? "Completed" : "Pending")
    },

    {
        key: "sunflowerSeedHistory",
        icon: "🌱",
        title: "Seed Selection",
        file: "seed-selection.html",
        detail: r =>
            safeText(
                r.name ||
                (
                    typeof r.variety === "object" &&
                    r.variety !== null

                        ? r.variety.name

                        : r.variety
                ),

                "Seed recommendation"
            ) +
            " · Match: " +
            safeText(r.score, "Unavailable") +
            (r.score != null ? "%" : "")
    },

    {
        key: "sunflowerPlantingPlans",
        icon: "📐",
        title: "Planting Plan",
        file: "planting-planner.html",
        detail: r =>
            safeText(r.planName) +
            " · " +
            formatNumber(r.capacity) +
            " estimated plants"
    },

    {
        key: "sunflowerSoilHistory",
        icon: "🧪",
        title: "Soil Assessment",
        file: "fertilizer-soil.html",
        detail: r =>
            safeText(r.areaName) +
            " · " +
            safeText(r.status)
    },

    {
        key: "sunflowerFertilizerHistory",
        icon: "🧪",
        title: "Fertilizer Calculation",
        file: "fertilizer-soil.html",
        detail: r =>
            safeText(r.name) +
            " · " +
            safeText(r.quantity) + " kg"
    },

    {
        key: "sunflowerWeatherHistory",
        icon: "🌦️",
        title: "Saved Weather Assessment",
        file: "weather.html",
        detail: r =>
            safeText(r.location) +
            " · " +
            safeText(r.status)
    },

    {
        key: "sunflowerHarvestHistory",
        icon: "🌻",
        title: "Harvest Assessment",
        file: "harvest.html",
        detail: r =>
            safeText(r.batchName) +
            " · " +
            safeText(r.status)
    },

    {
        key: "sunflowerYieldHistory",
        icon: "⚖️",
        title: "Seed Yield Estimate",
        file: "harvest.html",
        detail: r =>
            formatNumber(r.totalWeight, 3) +
            " kg estimated yield"
    },

    {
        key: "sunflowerSeedInventory",
        icon: "📦",
        title: "Seed Inventory",
        file: "harvest.html",
        detail: r =>
            safeText(r.name) +
            " · " +
            formatNumber(r.remaining, 3) +
            " kg remaining"
    },

    {
        key: "sunflowerNotifications",
        icon: "🔔",
        title: "System Notification",
        file: "notifications.html",
        detail: r => safeText(r.title)
    },

    {
        key: "sunflowerReminders",
        icon: "⏰",
        title: "Scheduled Reminder",
        file: "notifications.html",
        detail: r =>
            safeText(r.title) +
            " · " +
            formatDate(r.dueAt)
    },

    {
        key: "sunflowerChatHistory",
        icon: "🤖",
        title: "Smart Assistant Activity",
        file: "chatbox.html",
        detail: r =>
            r.role === "user"

                ? "User question recorded"

                : "Assistant response recorded"
    }

];

/* PRIORITY HELPERS */

function normalizePriority(value) {

    const text = String(value || "")
        .toLowerCase()
        .trim();

    if (
        text.includes("high") ||
        text.includes("severe") ||
        text.includes("critical")
    ) {

        return "high";

    }

    if (
        text.includes("medium") ||
        text.includes("moderate")
    ) {

        return "medium";

    }

    if (
        text.includes("low") ||
        text === "mild"
    ) {

        return "low";

    }

    return "unknown";

}

/* PENDING TASKS */

function getPendingTasks() {

    const watering = readArray(

        "sunflowerWateringSchedules"

    ).filter(item => item.completed === false);

    const maintenance = readArray(

        "sunflowerMaintenanceTasks"

    ).filter(item => item.completed === false);

    const tasks = [

        ...watering.map(item => ({

            icon: "💧",

            title:
                "Watering — " +
                safeText(item.area, "Planting area"),

            detail:
                formatNumber(item.volume, 2) +
                " L · " +
                safeText(item.repeat, "none"),

            due: item.dueAt,

            priority: "medium",

            type: "Watering"

        })),

        ...maintenance.map(item => ({

            icon: "🛠️",

            title:
                safeText(item.name, "Maintenance"),

            detail:
                safeText(item.area) +
                " · " +
                safeText(item.category, "Maintenance"),

            due: item.dueAt,

            priority:
                normalizePriority(item.priority),

            type: "Maintenance"

        }))

    ];

    return {

        watering,

        maintenance,

        tasks

    };

}

/* DASHBOARD STATISTICS */

function updateStatistics() {

    const latestPlan = latest(

        "sunflowerPlantingPlans"

    );

    if (latestPlan) {

        get("plantingCapacity").textContent =

            formatNumber(latestPlan.capacity);

        get("plantingDescription").textContent =

            "Estimated plants · " +

            safeText(latestPlan.planName, "Latest plan");

    } else {

        get("plantingCapacity").textContent = "—";

        get("plantingDescription").textContent =

            "No planting plan saved";

    }

    const inventory = readArray(

        "sunflowerSeedInventory"

    );

    const totalStock = inventory.reduce(

        (total, batch) =>

            total + getNumber(batch.remaining),

        0

    );

    get("seedStock").textContent =

        formatNumber(totalStock, 3) + " kg";

    get("stockDescription").textContent =

        inventory.length + " recorded seed batches";

    const notifications = readArray(

        NOTIFICATION_KEY

    );

    const unread = notifications.filter(

        item => item.read === false

    );

    const highPriority = unread.filter(

        item =>

            normalizePriority(item.priority) === "high"

    );

    get("riskCount").textContent =

        formatNumber(highPriority.length);

    get("unreadCount").textContent =

        formatNumber(unread.length);

    const pending = getPendingTasks();

    get("pendingWatering").textContent =

        formatNumber(pending.watering.length);

    get("pendingMaintenance").textContent =

        formatNumber(pending.maintenance.length);

    const overdue = pending.tasks.filter(item => {

        const due = timestamp(item.due);

        return Number.isFinite(due) &&
            due < Date.now();

    });

    get("overdueTasks").textContent =

        formatNumber(overdue.length);

    const totalRecords = activitySources.reduce(

        (total, source) =>

            total + readArray(source.key).length,

        0

    );

    get("totalRecords").textContent =

        formatNumber(totalRecords);

}

/* NOTIFICATION BADGE */

function updateNotificationBadge() {

    const notifications = readArray(

        NOTIFICATION_KEY

    );

    const unread = notifications.filter(

        item => item.read === false

    ).length;

    const badge = get("notificationBadge");

    badge.textContent = unread > 99

        ? "99+"

        : String(unread);

    badge.hidden = unread === 0;

    get("notificationLink").setAttribute(

        "aria-label",

        "Notifications: " + unread + " unread"

    );

}

/* CREATE ACTIVITY ROW */

function createActivityRow(item) {

    const row = document.createElement(

        item.file ? "a" : "div"

    );

    row.className = "activity-row";

    if (item.file) {

        row.href = item.file;

    }

    const icon = document.createElement("div");

    icon.className = "activity-icon";

    icon.textContent = item.icon || "📋";

    const content = document.createElement("div");

    content.className = "activity-content";

    const title = document.createElement("div");

    title.className = "activity-title";

    title.textContent = safeText(item.title);

    const detail = document.createElement("div");

    detail.className = "activity-detail";

    detail.textContent = safeText(item.detail, "");

    content.append(title, detail);

    if (item.date) {

        const date = document.createElement("div");

        date.className = "activity-date";

        date.textContent = formatDate(item.date);

        content.appendChild(date);

    }

    if (item.priority) {

        const priority = normalizePriority(

            item.priority

        );

        const badge = document.createElement("span");

        badge.className = "priority " + priority;

        badge.textContent = item.badgeText ||

            (
                priority === "unknown"

                    ? "NOT CLASSIFIED"

                    : priority.toUpperCase()
            );

        content.appendChild(badge);

    }

    row.append(icon, content);

    return row;

}

function showEmptyState(container, message) {

    const empty = document.createElement("div");

    empty.className = "empty-state";

    empty.textContent = message;

    container.replaceChildren(empty);

}
/* WEATHER DATA FRESHNESS */

function isWeatherAssessmentFresh(record) {

    const recordedAt = timestamp(
        record.retrievedAt ||
        record.createdAt ||
        record.savedAt ||
        record.date
    );

    const age = Date.now() - recordedAt;

    return Number.isFinite(recordedAt) &&
        age >= 0 &&
        age <= 3600000;

}
/* ACTIVE PLANTING PLAN RISK CONTEXT */

function getActiveRiskPlan() {

    try {

        const activeId = localStorage.getItem(
            "sunflowerActivePlantingPlanId"
        );

        if (!activeId) return null;

        return readArray("sunflowerPlantingPlans")
            .find(plan =>
                String(plan.id) === String(activeId)
            ) || null;

    } catch {

        return null;

    }

}
/* CROSS-MODULE RISK MATCHING */

function getRiskRecordForPlan(key, plan) {

    if (!plan) {
        return latest(key);
    }

    const records = readArray(key);

    const planId = String(plan.id);

    const areaName = String(
        plan.areaName || plan.planName || ""
    ).trim().toLowerCase();

    const linked = [];
    const matched = [];

    records.forEach(record => {

        const recordPlanId =
            record.plantingPlanId ||
            record.planId ||
            record.planContext?.id;

        if (recordPlanId) {

            if (String(recordPlanId) === planId) {
                linked.push(record);
            }

            return;

        }

        if (key === "sunflowerWeatherHistory") {
            return;
        }

        const recordArea = String(
            record.areaName ||
            record.area ||
            record.location ||
            ""
        ).trim().toLowerCase();

        if (areaName && recordArea === areaName) {
            matched.push(record);
        }

    });

    const candidates = linked.length
        ? linked
        : matched;

    candidates.sort((a, b) =>
        timestamp(recordDate(b)) -
        timestamp(recordDate(a))
    );

    return candidates[0] || null;

}
/* INTELLIGENT RECOMMENDATION ENGINE */

function getPersonalizedAdvice(item) {

    if (item.priority === "unknown") {

        return "Update or verify your assessment before taking action.";

    }

    const advice = {

        "Sunlight Conditions":
            "Review sunlight exposure and planting location using the Sunlight Advisor.",

        "Pest & Disease Risk":
            "Inspect affected plants and review the saved pest and disease assessment.",

        "Soil Suitability":
            "Review soil pH, drainage and soil preparation before planting.",

        "Weather Risk":
            "Refresh the weather assessment before scheduling outdoor cultivation activities.",

        "Watering Conditions":
            "Check current soil moisture and review the watering schedule.",

        "Fertilizer Application":
            "Review your fertilizer application rate and follow the product label instructions."

    };

    return advice[item.title] ||
        "Review the latest cultivation assessment.";

}
/* DISPLAY PERSONALIZED RECOMMENDATIONS */

function renderPersonalizedRecommendations(results, activePlan) {

    const container = get("personalizedRecommendations");

    if (!container) return;

    container.replaceChildren();

    get("personalizedContext").textContent = activePlan

        ? "Recommendations for " +
          safeText(activePlan.planName) +
          ". Verify assessment relevance before taking action."

        : "Recommendations from your latest module assessments. Records may represent different planting areas.";

    const recommendations = results.filter(item =>
        item.priority === "high" ||
        item.priority === "medium" ||
        item.priority === "unknown"
    );

    const ranks = {
        high: 3,
        medium: 2,
        unknown: 1
    };

    recommendations.sort((a, b) =>
        ranks[b.priority] - ranks[a.priority]
    );

    if (!recommendations.length) {

        showEmptyState(
            container,
            results.length
                ? "No immediate concerns identified in available assessments. Continue regular monitoring."
                : "Complete relevant cultivation assessments to receive personalized recommendations."
        );

        return;

    }

    recommendations.forEach(item => {

        container.appendChild(

            createActivityRow({

                icon: item.icon,
                title: item.title,
                detail: getPersonalizedAdvice(item),
                priority: item.priority,
                file: item.file,
                date: item.date

            })

        );

    });

}
/* INTELLIGENT CULTIVATION SUMMARY */

function renderCultivationSummary(results, activePlan, totalSources) {

    const container = get("intelligentCultivationSummary");

    if (!container) return;

    const high = results.filter(item =>
        item.priority === "high"
    ).length;

    const medium = results.filter(item =>
        item.priority === "medium"
    ).length;

    const unknown = results.filter(item =>
        item.priority === "unknown"
    ).length;

    const missing = Math.max(
        0, totalSources - results.length
    );

    const pending = getPendingTasks().tasks;
    const now = Date.now();

    const overdue = pending.filter(task => {

        const due = timestamp(task.due);

        return Number.isFinite(due) && due < now;

    }).length;

    let advice;

    if (!results.length) {

        advice = "Complete relevant cultivation assessments.";

    } else if (high > 0) {

        advice = "Review high-risk assessments first.";

    } else if (medium > 0) {

        advice = "Review assessments requiring improvement.";

    } else if (unknown > 0 || missing > 0) {

        advice = "Complete or verify available assessments.";

    } else {

        advice = "Continue regular cultivation monitoring.";

    }

    container.textContent =

        (
            activePlan
                ? "Active Plan: " +
                  safeText(activePlan.planName)
                : "General Cultivation Overview"
        ) +

        " | High Risk: " + high +
        " | Medium Risk: " + medium +
        " | Unclassified: " + unknown +
        " | Modules with Data: " +
        results.length + "/" + totalSources +
        " | Account-wide Pending Tasks: " + pending.length +
        " | Overdue Tasks: " + overdue +
        " | Recommended Action: " + advice;

}
/* RISK SUMMARY */

function renderRiskSummary() {

    const container = get("riskSummary");
    container.replaceChildren();

    const activePlan = getActiveRiskPlan();
get("riskContextInfo").textContent = activePlan
    ? "Active Planting Plan: " +
      safeText(activePlan.planName) +
      " | Area: " +
      safeText(activePlan.areaName || activePlan.planName) +
      ". Linked records are prioritized. Area-name matches are not verified plan links."
    : "General Risk Overview: Latest assessments may represent different planting areas and dates.";

    const sources = [

        {
            key: "sunflowerSunlightHistory",
            icon: "☀️",
            title: "Sunlight Conditions",
            file: "sunlight.html",
            detail: r =>
                safeText(r.location || r.area) +
                " · " +
                safeText(r.hours) + " hours",
            priority: r =>
                normalizePriority(r.risk)
        },

        {
            key: "sunflowerDiseaseHistory",
            icon: "🐛",
            title: "Pest & Disease Risk",
            file: "pest-disease.html",
            detail: r =>
                safeText(r.area) +
                " · " +
                safeText(r.diagnosis),
            priority: r =>
                normalizePriority(r.risk)
        },

        {
            key: "sunflowerSoilHistory",
            icon: "🧪",
            title: "Soil Suitability",
            file: "fertilizer-soil.html",
            detail: r =>
                safeText(r.areaName) +
                " · pH " +
                safeText(r.ph) +
                " · " +
                safeText(r.status),
            priority: r => {

                if (!isValidNumeric(r.score)) {

    return "unknown";

}
                const score = Number(r.score);
if (score < 0 || score > 100) {
    return "unknown";
}

                if (score < 60) return "high";

                if (score < 80) return "medium";

                return "low";

            }
        },

        {
            key: "sunflowerWeatherHistory",
            icon: "🌦️",
            title: "Weather Risk",
            file: "weather.html",
            detail: r => {

    const outdated =
        !isWeatherAssessmentFresh(r);

    return safeText(r.location) +
        " · " +
        safeText(r.status) +
        (
            outdated
                ? " · Outdated or unverified data. Refresh weather assessment."
                : ""
        );

},

priority: r => {

    if (!isWeatherAssessmentFresh(r)) {

        return "unknown";

    }

        return normalizePriority(r.status);
}
},

{
    key: "sunflowerWateringAssessments",
            icon: "💧",
            title: "Watering Conditions",
            file: "watering.html",
            detail: r =>
                safeText(r.area) +
                " · " +
                safeText(r.status),
            priority: r =>
                normalizePriority(r.risk)
        },

        {
            key: "sunflowerFertilizerHistory",
            icon: "🧪",
            title: "Fertilizer Application",
            file: "fertilizer-soil.html",
            detail: r =>
                safeText(r.name) +
                " · " +
                safeText(r.risk),
            priority: r => {

               if (
    !isValidNumeric(r.plannedRate) ||
    !isValidNumeric(r.labelRate) ||
    Number(r.plannedRate) < 0 ||
    Number(r.labelRate) <= 0
) {

    return "unknown";

}

                return Number(r.plannedRate) >
                    Number(r.labelRate)

                        ? "high"

                        : "low";

            }
        }

    ];

    const results = [];

    const riskRank = {
        high: 3,
        medium: 2,
        low: 1,
        unknown: 0
    };

    sources.forEach(source => {

        const record = getRiskRecordForPlan(
    source.key,
    activePlan
);

        if (!record) return;

        const priority =
            normalizePriority(source.priority(record));

        results.push({

            icon: source.icon,
            title: source.title,
            detail: source.detail(record),
            date: recordDate(record),
            priority,
            file: source.file

        });

    });
renderPersonalizedRecommendations(
    results,
    activePlan
);
renderCultivationSummary(
    results,
    activePlan,
    sources.length
);
    if (!results.length) {

        showEmptyState(
            container,
            "No cultivation assessments saved. Complete an assessment to view risk information."
        );

        return;

    }

    results.sort((a, b) =>

        riskRank[b.priority] -
        riskRank[a.priority]

    );

    const high = results.filter(
        item => item.priority === "high"
    ).length;

    const medium = results.filter(
        item => item.priority === "medium"
    ).length;

    const low = results.filter(
        item => item.priority === "low"
    ).length;

    const unknown = results.filter(
        item => item.priority === "unknown"
    ).length;

    const summary = document.createElement("div");

    summary.className = "insight-note";

    summary.textContent =
        "High Risk: " + high +
        " | Medium Risk: " + medium +
        " | Low Risk: " + low +
        " | Unclassified: " + unknown +
        " | Modules with Data: " +
        results.length + "/" + sources.length;

    container.appendChild(summary);

    results.forEach(item => {

        container.appendChild(
            createActivityRow(item)
        );

    });

}

/* UPCOMING TASKS */

function renderUpcomingTasks() {

    const container = get("upcomingTasks");

    const pending = getPendingTasks();

    const now = Date.now();

const priorityRank = {
    high: 3,
    medium: 2,
    low: 1,
    unknown: 0
};

function urgencyRank(task) {

    const due = timestamp(task.due);

    if (!Number.isFinite(due)) return 3;

    if (due < now) return 0;

    if (due - now <= 86400000) return 1;

    return 2;

}

const tasks = pending.tasks.sort((a, b) => {

    const urgencyA = urgencyRank(a);
    const urgencyB = urgencyRank(b);

    if (urgencyA !== urgencyB) {
        return urgencyA - urgencyB;
    }

    const priorityDifference =
        (priorityRank[b.priority] || 0) -
        (priorityRank[a.priority] || 0);

    if (urgencyA <= 1 && priorityDifference !== 0) {
        return priorityDifference;
    }

    const first = timestamp(a.due);
    const second = timestamp(b.due);

    if (first !== second) {
        return first < second ? -1 : 1;
    }

    return priorityDifference;

});
    container.replaceChildren();
const overdueCount = tasks.filter(task =>
    urgencyRank(task) === 0
).length;

const dueSoonCount = tasks.filter(task =>
    urgencyRank(task) === 1
).length;

const upcomingCount = tasks.filter(task =>
    urgencyRank(task) === 2
).length;

const unknownCount = tasks.filter(task =>
    urgencyRank(task) === 3
).length;

get("taskPrioritySummary").textContent =

    "Overdue: " + overdueCount +
    " | Due within 24 hours: " + dueSoonCount +
    " | Upcoming: " + upcomingCount +
    " | Date unavailable: " + unknownCount +
    " | Total pending: " + tasks.length +
    " | Showing: " + Math.min(tasks.length, 8);
    if (!tasks.length) {

        showEmptyState(

            container,

            "No pending watering schedules or maintenance tasks."

        );

        return;

    }

    tasks.slice(0, 8).forEach(task => {

        const due = timestamp(task.due);

        const valid = Number.isFinite(due);

        const overdue = valid && due < now;

const dueSoon =
    valid &&
    !overdue &&
    due - now <= 86400000;

        container.appendChild(

            createActivityRow({

                icon: task.icon,

                title: task.title,

                detail: task.detail,

                date: task.due,

                priority: overdue
    ? "high"
    : dueSoon
        ? (task.priority === "high" ? "high" : "medium")
        : valid
            ? task.priority
            : "unknown",

                badgeText: overdue
    ? "OVERDUE"
    : dueSoon
        ? "DUE WITHIN 24 HOURS"
        : valid
            ? "UPCOMING"
            : "DATE UNAVAILABLE",

                file: "watering.html"

            })

        );

    });

}

/* RECENT ACTIVITY */

function renderRecentActivity() {

    const container = get("activityList");

    const activities = [];

    activitySources.forEach(source => {

        readArray(source.key).forEach(record => {

            activities.push({

                icon: source.icon,

                title: source.title,

                detail: source.detail(record),

                date: recordDate(record),

                file: source.file

            });

        });

    });

    activities.sort((a, b) => {

        const first = timestamp(a.date);

        const second = timestamp(b.date);

        if (first === second) return 0;

        return second > first ? 1 : -1;

    });

    container.replaceChildren();

    if (!activities.length) {

        showEmptyState(

            container,

            "No activity records available. Start using the cultivation modules to create records."

        );

        return;

    }

    activities.slice(0, 10).forEach(activity => {

        container.appendChild(

            createActivityRow(activity)

        );

    });

}

/* RECENT NOTIFICATIONS */

function renderRecentNotifications() {

    const container = get("recentNotifications");

    const notifications = readArray(

        NOTIFICATION_KEY

    );

    notifications.sort((a, b) => {

        const first = timestamp(recordDate(a));

        const second = timestamp(recordDate(b));

        if (first === second) return 0;

        return second > first ? 1 : -1;

    });

    container.replaceChildren();

    if (!notifications.length) {

        showEmptyState(

            container,

            "No saved notifications. New assessment alerts and scheduled reminders will appear here when generated."

        );

        return;

    }

    notifications.slice(0, 5).forEach(item => {

        const unread = item.read === false;

        container.appendChild(

            createActivityRow({

                icon: unread ? "🔔" : "✓",

                title:
                    safeText(item.title, "Notification"),

                detail:
                    safeText(item.message, "") +
                    (unread ? " · Unread" : " · Read"),

                date: recordDate(item),

                priority:
                    normalizePriority(item.priority),

                file: "notifications.html"

            })

        );

    });

}

/* CURRENT DATE */

function updateDate() {

    get("currentDate").textContent =

        new Date().toLocaleDateString("en-MY", {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric"

        });

}

/* MOBILE SIDEBAR */

function toggleSidebar(force) {

    const sidebar = get("sidebar");

    const open = typeof force === "boolean"

        ? force

        : !sidebar.classList.contains("open");

    sidebar.classList.toggle("open", open);

    get("overlay").classList.toggle("show", open);

    get("menuButton").setAttribute(

        "aria-expanded",

        String(open)

    );

    get("menuButton").setAttribute(

        "aria-label",

        open ? "Close navigation" : "Open navigation"

    );

}

/* PROFILE DROPDOWN */

function toggleProfile(force) {

    const dropdown = get("profileDropdown");

    const open = typeof force === "boolean"

        ? force

        : dropdown.hidden;

    dropdown.hidden = !open;

    get("profileButton").setAttribute(

        "aria-expanded",

        String(open)

    );

}

get("menuButton").addEventListener(

    "click",

    function () {

        toggleProfile(false);

        toggleSidebar();

    }

);

get("overlay").addEventListener(

    "click",

    function () {

        toggleSidebar(false);

    }

);

get("profileButton").addEventListener(

    "click",

    function () {

        toggleSidebar(false);

        toggleProfile();

    }

);

document.addEventListener(

    "click",

    function (event) {

        if (
            event.target instanceof Element &&
            !event.target.closest(".profile-menu")
        ) {

            toggleProfile(false);

        }

    }

);

document.addEventListener(

    "keydown",

    function (event) {

        if (event.key === "Escape") {

            toggleSidebar(false);

            toggleProfile(false);

        }

    }

);

document.querySelectorAll(".nav-link")

    .forEach(link => {

        link.addEventListener("click", () => {

            toggleSidebar(false);

        });

    });

/* POPUP HELPER */

async function showMessage(title, message, icon) {

    if (window.Swal) {

        return Swal.fire({

            title: title,

            text: message,

            icon: icon,

            confirmButtonColor: "#ca8a04",

            background: "#1e293b",

            color: "#ffffff"

        });

    }

    window.alert(title + "\n\n" + message);

}

/* LOGOUT CONFIRMATION */

async function confirmLogout() {

    if (window.Swal) {

        const result = await Swal.fire({

            title: "Logout?",

            text:

                "Are you sure you want to logout? Your saved cultivation records will remain available in this browser.",

            icon: "warning",

            showCancelButton: true,

            confirmButtonText: "Yes, Logout",

            cancelButtonText: "Cancel",

            confirmButtonColor: "#ca8a04",

            cancelButtonColor: "#475569",

            background: "#1e293b",

            color: "#ffffff",

            allowOutsideClick: false

        });

        return result.isConfirmed;

    }

    return window.confirm(

        "Are you sure you want to logout?"

    );

}

/* LOGOUT */
async function logout() {
    if (logoutPending || redirecting || !initializeAccount()) return;
    logoutPending = true;
    try {
        if (!(await confirmLogout())) return;
        if (!getCurrentUser()) { invalidSession(); return; }
        getNotificationEngine()?.stop();
        engineStarted = false;
        await window.SunflowerPage.logout();
        redirecting = true;
        get("mainWrapper").hidden = true;
        get("sidebar").hidden = true;
        try { await showMessage("Logged Out", "You have successfully signed out.", "success"); }
        catch { /* Continue to login. */ }
        window.location.replace("login.html");
    } catch {
        redirecting = true;
        get("mainWrapper").hidden = true;
        get("sidebar").hidden = true;
        window.SunflowerPage.showError("Unable to complete logout. Please return to login and try again.");
    } finally {
        logoutPending = false;
        if (!redirecting) {
            refreshDashboard();
            await initializeNotificationEngine();
        }
    }
}

/* DASHBOARD REFRESH */
function refreshDashboard() {

    if (logoutPending || redirecting) return false;

dashboardStorageIssues.clear();

if (!initializeAccount()) return false;
    

    const errors = [];

    const sections = [

        ["Date", updateDate],
        ["Statistics", updateStatistics],
        ["Notification Badge", updateNotificationBadge],
        ["Notification Engine", updateEngineStatus],
        ["Risk & Recommendations", renderRiskSummary],
        ["Upcoming Tasks", renderUpcomingTasks],
        ["Recent Activity", renderRecentActivity],
        ["Recent Notifications", renderRecentNotifications]

    ];

    sections.forEach(([name, action]) => {

        try {

            action();

        } catch (error) {

            errors.push(name);

            console.error(
                "Dashboard section error: " + name,
                error
            );

        }

    });
if (dashboardStorageIssues.size > 0) {

    errors.push(
        "Storage data (" +
        Array.from(dashboardStorageIssues).join(", ") +
        ")"
    );

}
    get("lastUpdated").textContent = errors.length

        ? "Dashboard partially refreshed. Unable to update: " +
          errors.join(", ")

        : "Dashboard refreshed: " +
          new Date().toLocaleString("en-MY");

    return errors.length === 0;

}


/* MANUAL REFRESH */
get("refreshButton").addEventListener(
    "click",
    async function () {

        if (this.disabled || logoutPending || redirecting) {
            return;
        }

        const originalText = this.textContent;

        this.disabled = true;
        this.textContent = "Refreshing...";

        try {

            await synchronizeNotifications(false);

            if (logoutPending || redirecting) return;

            const refreshed = refreshDashboard();

            if (logoutPending || redirecting) return;

            const successful = refreshed && !engineError;

            const message = !refreshed
                ? "Some dashboard sections could not be refreshed"
                : engineError
                    ? "Dashboard refreshed. Check notification engine."
                    : "Dashboard refreshed";

            if (window.Swal) {

                await Swal.fire({

                    toast: true,
                    position: "top-end",
                    icon: successful ? "success" : "warning",
                    title: message,
                    showConfirmButton: false,
                    timer: 2000,
                    background: "#1e293b",
                    color: "#ffffff"

                });

            } else if (!successful) {

                window.alert(message);

            }

        } catch (error) {

            console.error("Manual refresh failed:", error);

            if (!logoutPending && !redirecting) {

                await showMessage(
                    "Refresh Failed",
                    "Unable to refresh dashboard data. Please try again.",
                    "error"
                );

            }

        } finally {

            this.disabled = false;
            this.textContent = originalText;

        }

    }
);

/* MANUAL NOTIFICATION SYNC */

get("syncNotificationsButton").addEventListener(

    "click",

    function () {

        synchronizeNotifications(true);

    }

);

window.addEventListener("sunflowerAccountSessionUpdated", () => {
    if (!logoutPending && !redirecting) refreshDashboard();
});

/* AUTOMATIC DATA INTEGRATION */

let storageRefreshTimer = null;

window.addEventListener(

    "storage",

    function (event) {

        if (document.hidden) return;

        if (
            event.key === null
        ) {

            clearTimeout(storageRefreshTimer);
            storageRefreshTimer = null;

            refreshDashboard();

            return;

        }

        if (storageRefreshTimer !== null) return;

        storageRefreshTimer = setTimeout(() => {

            storageRefreshTimer = null;

            if (
                !document.hidden &&
                !logoutPending &&
                !redirecting
            ) {

                refreshDashboard();

            }

        }, 200);

    }

);

window.addEventListener(

    "pageshow",

    function () {

        refreshDashboard();

    }

);

document.addEventListener(

    "visibilitychange",

    function () {

        if (!document.hidden) {

            refreshDashboard();

            synchronizeNotifications(false);

        }

    }

);

/* AUTOMATIC DASHBOARD REFRESH */

window.setInterval(

    function () {

        if (
            !document.hidden &&
            !logoutPending &&
            !redirecting
        ) {

            refreshDashboard();

        }

    },

    15000

);

/* INITIALIZE DASHBOARD */

async function initializeDashboard() {

    if (!initializeAccount()) return;

    renderModules();

    refreshDashboard();

    await initializeNotificationEngine();

    await synchronizeNotifications(false);

    refreshDashboard();

}

initializeDashboard().catch(error => {

    console.error(
        "Dashboard initialization failed:",
        error
    );

    if (logoutPending || redirecting) return;

    const status = get("lastUpdated");

    if (status) {

        status.textContent =
            "Dashboard initialization failed. Please reload the page.";

    }

    window.alert(
        "Unable to initialize the dashboard. Please reload the page and try again."
    );

});

