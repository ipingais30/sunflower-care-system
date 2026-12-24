
(function () {

    "use strict";

    const get = id => document.getElementById(id);

    const accountStorage =
        window.SunflowerAccountStorage;

    let redirecting = false;

    let importing = false;

    let legacySignature = "";

    let refreshTimer = null;

    /* ========================================
       ADMIN ACCOUNT VALIDATION
    ======================================== */

    function verifyAdmin() {

        if (redirecting) return null;

        const account = accountStorage
            ? accountStorage.getCurrentAccount()
            : null;

        if (!account || account.role !== "admin") {

            redirecting = true;

            get("adminMain").hidden = true;

            const engine =
                window.SunflowerNotificationEngine;

            if (
                engine &&
                typeof engine.stop === "function"
            ) {

                engine.stop();

            }

            window.location.replace(

                account ? "index.html" : "login.html"

            );

            return null;

        }

        return account;

    }

    const initialAdmin = verifyAdmin();

    if (!initialAdmin) return;

    /* ========================================
       GENERAL UTILITIES
    ======================================== */

    function normalizeEmail(email) {

        return String(email || "")
            .trim()
            .toLowerCase();

    }

    function readStorage(key, fallback) {

    try {

        const raw = localStorage.getItem(key);

        return raw === null
            ? fallback
            : JSON.parse(raw);

    } catch {

        throw new Error(
            "Unable to read saved data: " + key
        );

    }

}

function readArray(key) {

    const data = readStorage(key, []);

    if (!Array.isArray(data)) {

        throw new Error(
            "Invalid saved record structure: " + key
        );

    }

    if (data.some(item =>
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
    )) {

        throw new Error(
            "Invalid saved record entry: " + key
        );

    }

    return data;

}

    function displayValue(
        value,
        fallback = "Not recorded"
    ) {

        return value === undefined ||
            value === null ||
            value === ""

            ? fallback

            : String(value);

    }

    function element(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {

            node.className = className;

        }

        if (text !== undefined) {

            node.textContent = text;

        }

        return node;

    }

    function notify(title, message, icon) {

        if (window.Swal) {

            return Swal.fire({

                titleText: title,

                text: message,

                icon,

                background: "#1e293b",

                color: "#ffffff",

                confirmButtonColor: "#ca8a04"

            });

        }

        window.alert(title + "\n" + message);

        return Promise.resolve();

    }

    async function confirmAction(title, message) {

        if (window.Swal) {

            const result = await Swal.fire({

                titleText: title,

                text: message,

                icon: "warning",

                showCancelButton: true,

                confirmButtonText: "Confirm",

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

            title + "\n\n" + message

        );

    }

    /* ========================================
       STORAGE CATEGORY LABELS
    ======================================== */

    const storageLabels = {

        sunflowerSunlightHistory:
            "Sunlight Assessments",

        sunflowerDiseaseHistory:
            "Pest & Disease Assessments",

        sunflowerWateringAssessments:
            "Watering Assessments",

        sunflowerWateringHistory:
            "Watering Activities",

        sunflowerWateringSchedules:
            "Watering Schedules",

        sunflowerMaintenanceTasks:
            "Maintenance Tasks",

        sunflowerCareHistory:
            "Care Recommendations",

        sunflowerCareTasks:
            "Care Checklist Tasks",

        sunflowerSeedHistory:
            "Seed Recommendations",

        sunflowerFavouriteSeeds:
            "Favourite Seed Varieties",

        sunflowerSelectedSeed:
            "Selected Seed Transfer",

        sunflowerPlantingPlans:
            "Planting Plans",

        sunflowerActivePlantingPlanId:
            "Active Planting Plan",

        sunflowerSoilHistory:
            "Soil Assessments",

        sunflowerFertilizerHistory:
            "Fertilizer Calculations",

        sunflowerWeatherHistory:
            "Weather Assessments",

        sunflowerActiveWeatherAssessmentId:
            "Active Weather Assessment",

        sunflowerHarvestHistory:
            "Harvest Assessments",

        sunflowerYieldHistory:
            "Seed Yield Estimates",

        sunflowerSeedInventory:
            "Seed Inventory",

        sunflowerNotifications:
            "Notifications",

        sunflowerProcessedNotifications:
            "Notification Processing Records",

        sunflowerReminders:
            "Scheduled Reminders",

        sunflowerNotificationSettings:
            "Notification Preferences",

        sunflowerChatHistory:
            "Chat Messages",

        sunflowerSettings:
            "Account Settings"

    };

    /* ========================================
       CULTIVATION DATA SOURCES
    ======================================== */

    const sources = [

        {
            key: "sunflowerSunlightHistory",
            group: "Sunlight",
            icon: "☀️",
            title: "Sunlight Assessment",
            describe: r =>
                displayValue(r.location || r.area) +
                " | " + displayValue(r.hours) +
                " hours | " + displayValue(r.risk)
        },

        {
            key: "sunflowerDiseaseHistory",
            group: "Pest & Disease",
            icon: "🐛",
            title: "Pest & Disease Assessment",
            describe: r =>
                displayValue(r.area) +
                " | " + displayValue(r.diagnosis)
        },

        {
            key: "sunflowerWateringAssessments",
            group: "Watering & Maintenance",
            icon: "💧",
            title: "Watering Assessment",
            describe: r =>
                displayValue(r.area) +
                " | " + displayValue(r.status)
        },

        {
            key: "sunflowerWateringHistory",
            group: "Watering & Maintenance",
            icon: "💧",
            title: "Watering Activity",
            describe: r =>
                displayValue(r.area) +
                " | " + displayValue(r.volume) +
                " litres"
        },

        {
            key: "sunflowerMaintenanceTasks",
            group: "Watering & Maintenance",
            icon: "🛠️",
            title: "Maintenance Task",
            describe: r =>
                displayValue(r.name) +
                " | " +
                (r.completed ? "Completed" : "Pending")
        },

        {
            key: "sunflowerWateringSchedules",
            group: "Watering & Maintenance",
            icon: "📅",
            title: "Watering Schedule",
            describe: r =>
                displayValue(r.area) +
                " | " + displayValue(r.volume) +
                " litres"
        },

        {
            key: "sunflowerCareHistory",
            group: "Care Recommendations",
            icon: "📋",
            title: "Care Recommendation",
            describe: r =>
                displayValue(r.name) +
                " | " + displayValue(r.focus)
        },

        {
            key: "sunflowerCareTasks",
            group: "Care Recommendations",
            icon: "✅",
            title: "Care Checklist Task",
            describe: r =>
                displayValue(r.title) +
                " | " +
                (r.completed ? "Completed" : "Pending")
        },

        {
            key: "sunflowerSeedHistory",
            group: "Seed Selection",
            icon: "🌱",
            title: "Seed Recommendation",
            describe: r =>
                displayValue(r.name) +
                " | Compatibility: " +
                displayValue(r.score) + "%"
        },

        {
            key: "sunflowerPlantingPlans",
            group: "Planting Planner",
            icon: "📐",
            title: "Planting Plan",
            describe: r =>
                displayValue(r.planName) +
                " | Capacity: " +
                displayValue(r.capacity) + " plants"
        },

        {
            key: "sunflowerSoilHistory",
            group: "Fertilizer & Soil",
            icon: "🪴",
            title: "Soil Assessment",
            describe: r =>
                displayValue(r.areaName) +
                " | " + displayValue(r.status)
        },

        {
            key: "sunflowerFertilizerHistory",
            group: "Fertilizer & Soil",
            icon: "🧪",
            title: "Fertilizer Calculation",
            describe: r =>
                displayValue(r.name) +
                " | " + displayValue(r.quantity) + " kg"
        },

        {
            key: "sunflowerWeatherHistory",
            group: "Weather Advisory",
            icon: "🌦️",
            title: "Saved Weather Assessment",
            describe: r =>
                displayValue(r.location) +
                " | " + displayValue(r.status)
        },

        {
            key: "sunflowerHarvestHistory",
            group: "Harvest & Seed Collection",
            icon: "🌻",
            title: "Harvest Assessment",
            describe: r =>
                displayValue(r.batchName) +
                " | " + displayValue(r.status)
        },

        {
            key: "sunflowerYieldHistory",
            group: "Harvest & Seed Collection",
            icon: "⚖️",
            title: "Seed Yield Estimate",
            describe: r =>
                "Estimated yield: " +
                displayValue(r.totalWeight) + " kg"
        },

        {
            key: "sunflowerSeedInventory",
            group: "Harvest & Seed Collection",
            icon: "📦",
            title: "Seed Inventory Batch",
            describe: r =>
                displayValue(r.name) +
                " | Remaining: " +
                displayValue(r.remaining) + " kg"
        }

    ];

    /* ========================================
       MAIN SYSTEM MODULES
    ======================================== */

    const modules = [

        {
            name: "Smart Dashboard",
            icon: "🏠",
            file: "index.html",
            description:
                "View cultivation statistics and system overview."
        },

        {
            name: "Smart Sunlight Advisor",
            icon: "☀️",
            file: "sunlight.html",
            group: "Sunlight",
            description:
                "Assess sunlight exposure and potential risks."
        },

        {
            name: "Smart Pest & Disease Control",
            icon: "🐛",
            file: "pest-disease.html",
            group: "Pest & Disease",
            description:
                "Review symptoms and possible plant diseases."
        },

        {
            name: "Watering & Maintenance",
            icon: "💧",
            file: "watering.html",
            group: "Watering & Maintenance",
            description:
                "Manage irrigation, schedules and maintenance tasks."
        },

        {
            name: "Care Recommendations",
            icon: "📋",
            file: "recommendations.html",
            group: "Care Recommendations",
            description:
                "Generate care advice and manage cultivation checklists."
        },

        {
            name: "Smart Seed Selection",
            icon: "🌱",
            file: "seed-selection.html",
            group: "Seed Selection",
            description:
                "Compare sunflower varieties and seed compatibility."
        },

        {
            name: "Smart Planting Planner",
            icon: "📐",
            file: "planting-planner.html",
            group: "Planting Planner",
            description:
                "Calculate planting capacity, seed requirements and costs."
        },

        {
            name: "Smart Fertilizer & Soil Assistant",
            icon: "🧪",
            file: "fertilizer-soil.html",
            group: "Fertilizer & Soil",
            description:
                "Assess soil suitability and fertilizer application."
        },

        {
            name: "Live Weather & Risk Advisory",
            icon: "🌦️",
            file: "weather.html",
            group: "Weather Advisory",
            description:
                "Access weather forecasts and cultivation risk advice."
        },

        {
            name: "Smart Harvest & Seed Collection",
            icon: "🌻",
            file: "harvest.html",
            group: "Harvest & Seed Collection",
            description:
                "Assess harvest readiness and manage seed inventory."
        },

        {
            name: "Smart Notification Centre",
            icon: "🔔",
            file: "notifications.html",
            key: "sunflowerNotifications",
            description:
                "Review notifications and cultivation reminders."
        },

        {
            name: "Smart Chat Assistant",
            icon: "🤖",
            file: "chatbox.html",
            key: "sunflowerChatHistory",
            description:
                "Access rule-based sunflower cultivation assistance."
        },

        {
            name: "Activity History",
            icon: "📊",
            file: "history.html",
            description:
                "Review saved activities across connected modules."
        },

        {
            name: "Admin Dashboard",
            icon: "🛡️",
            file: "admin.html",
            description:
                "Manage accounts and review administration statistics."
        }

    ];

    /* ========================================
       COLLECT ACCOUNT STATISTICS
    ======================================== */

    function collectData(directory) {

        const users = directory
            .filter(user =>
                typeof user.email === "string" &&
                user.email.trim()
            );

        const notifications = readArray(
            "sunflowerNotifications"
        );

        const reminders = readArray(
            "sunflowerReminders"
        );

        const maintenance = readArray(
            "sunflowerMaintenanceTasks"
        );

        const inventory = readArray(
            "sunflowerSeedInventory"
        );

        const groups = {};

        const activities = [];

        let totalRecords = 0;

        sources.forEach(source => {

            const records = readArray(source.key);

            groups[source.group] =

                (groups[source.group] || 0) +
                records.length;

            totalRecords += records.length;

            records.forEach(record => {

                const dates = [
    record.createdAt,
    record.savedAt,
    record.retrievedAt,
    record.timestamp,
    record.date,
    record.time,
    record.collectionDate
];

const toTimestamp = value => {

    if (
        value == null ||
        String(value).trim() === ""
    ) return NaN;

    return typeof value === "number"
        ? new Date(value).getTime()
        : Date.parse(value);

};

const rawDate = dates.find(value =>
    Number.isFinite(toTimestamp(value))
) ?? "";

const timestamp = toTimestamp(rawDate);

                activities.push({

                    title: source.title,

                    icon: source.icon,

                    description: source.describe(record),

                    date: rawDate,

                    timestamp: Number.isFinite(timestamp)
                        ? timestamp
                        : 0

                });

            });

        });

        activities.sort(

            (a,b) => b.timestamp - a.timestamp

        );

        const admins = users.filter(

            user => user.role === "admin"

        ).length;

        const highAlerts = notifications.filter(

            item => item.read !== true &&
                item.priority === "high"

        ).length;

        const stock = inventory.reduce((sum,item) => {

            const amount = Number(item.remaining);

            return sum + (

                Number.isFinite(amount)

                    ? Math.max(0,amount)

                    : 0

            );

        },0);

        return {

            users,

            admins,

            regularUsers: users.length - admins,

            totalRecords,

            groups,

            activities,

            highAlerts,

            notificationCount: notifications.length,

            reminderCount: reminders.length,

            chatCount: readArray(
                "sunflowerChatHistory"
            ).length,

            pendingReminders: reminders.filter(

                item => item.completed !== true

            ).length,

            pendingMaintenance: maintenance.filter(

                item => item.completed !== true

            ).length,

            stock

        };

    }

    /* ========================================
       RENDER ACCOUNT STATISTICS
    ======================================== */

    function renderStatistics(data) {

        get("userCount").textContent =
            data.users.length;

        get("adminCount").textContent =
            data.admins;

        get("regularUserCount").textContent =
            data.regularUsers;

        get("recordCount").textContent =
            data.totalRecords;

        get("alertCount").textContent =
            data.highAlerts;

        get("pendingReminderCount").textContent =
            data.pendingReminders;

        get("pendingMaintenanceCount").textContent =
            data.pendingMaintenance;

        get("seedStock").textContent =

            data.stock.toLocaleString(undefined,{

                maximumFractionDigits:3

            }) + " kg";

    }

    /* ========================================
       SYSTEM INTEGRATION STATUS
    ======================================== */

    function setStatus(id, text, success) {

        const node = get(id);

        node.textContent = text;

        node.style.color = success
            ? "#22c55e"
            : "#facc15";

    }

    function renderIntegrationStatus() {

        const account = verifyAdmin();

        if (!account) return;

        setStatus(

            "storageStatus",

            "Connected",

            true

        );

        setStatus(

            "sessionStatus",

            accountStorage.hasValidSession()

                ? "Valid Session"

                : "Invalid Session",

            accountStorage.hasValidSession()

        );

        let scoped = false;

        try {

            scoped = accountStorage.getScopedKey(

                "sunflowerPlantingPlans"

            ).startsWith("sunflowerAccount:");

        } catch {}

        setStatus(

            "isolationStatus",

            scoped
                ? "Namespace Configured"
                : "Unavailable",

            scoped

        );

        get("storageVersion").textContent =

            "v" + accountStorage.version;

        const engine =
            window.SunflowerNotificationEngine;

        if (
            !engine ||
            typeof engine.getStatus !== "function"
        ) {

            setStatus(

                "engineStatus",

                "Waiting for Engine",

                false

            );

            return;

        }

        try {

            const status = engine.getStatus();

            if (status.lastError) {

                setStatus(
                    "engineStatus",
                    "Engine Error",
                    false
                );

            } else if (status.validSession === false) {

                setStatus(
                    "engineStatus",
                    "Session Unavailable",
                    false
                );

            } else if (status.running) {

                setStatus(
                    "engineStatus",
                    "Running",
                    true
                );

            } else {

                setStatus(
                    "engineStatus",
                    "Connected / Idle",
                    true
                );

            }

        } catch {

            setStatus(
                "engineStatus",
                "Status Unavailable",
                false
            );

        }

    }

    /* ========================================
       CULTIVATION ACTIVITY CHART
    ======================================== */

    function renderChart(data) {

        const chart = get("activityChart");

        chart.replaceChildren();

        const max = Math.max(

            1,

            ...Object.values(data.groups)

        );

        Object.entries(data.groups).forEach(

            ([name,count]) => {

                const row = element(
                    "div","chart-row"
                );

                const label = element(
                    "div","chart-label"
                );

                label.append(

                    element("span","",name),

                    element(
                        "strong","",
                        count + " records"
                    )

                );

                const track = element(
                    "div","chart-track"
                );

                const fill = element(
                    "div","chart-fill"
                );

                fill.style.width =

                    (count / max * 100) + "%";

                track.appendChild(fill);

                row.append(label,track);

                chart.appendChild(row);

            }

        );

    }

    /* ========================================
       ACCOUNT STORAGE STATISTICS
    ======================================== */

    function renderStorageStatistics() {

        const stats = accountStorage.getStatistics();

        get("supportedKeys").textContent =
            stats.supportedKeys;

        get("usedKeys").textContent =
            stats.usedKeys;

        get("storedItems").textContent =
            stats.totalRecords;

        const table = get("storageTable");

        table.replaceChildren();

        accountStorage.getSupportedKeys()
            .forEach(key => {

                const raw = accountStorage.getItem(key);

                let countText = "Not saved";

                if (raw !== null) {

                    if (

                        Object.prototype.hasOwnProperty.call(

                            stats.categories,

                            key

                        )

                    ) {

                        countText =

                            stats.categories[key] +
                            " entries";

                    } else {

                        countText = "Saved value";

                    }

                }

                const row = element("tr");

                row.append(

                    element(

                        "td","",

                        storageLabels[key] || key

                    ),

                    element(

                        "td","",

                        countText

                    )

                );

                table.appendChild(row);

            });

    }

    /* ========================================
       REGISTERED USER OVERVIEW
    ======================================== */

    function renderUsers(data) {

        const table = get("recentUsers");

        table.replaceChildren();

        const users = data.users
            .slice()
            .reverse()
            .slice(0,10);

        if (!users.length) {

            const row = element("tr");

            const cell = element(

                "td",

                "admin-empty",

                "No registered accounts found."

            );

            cell.colSpan = 5;

            row.appendChild(cell);

            table.appendChild(row);

            return;

        }

        users.forEach((user,index) => {

            const row = element("tr");

            const role = element("td");

            const isAdmin = user.role === "admin";

            const current =

                normalizeEmail(user.email) ===
                normalizeEmail(initialAdmin.email);

            role.appendChild(

                element(

                    "span",

                    isAdmin ? "role-admin" : "role-user",

                    isAdmin ? "Administrator" : "User"

                )

            );

            const sessionCell = element("td");

            if (current) {

                sessionCell.appendChild(

                    element(

                        "span",

                        "admin-status",

                        "Current Account"

                    )

                );

            } else {

                sessionCell.textContent = "Not monitored";

            }

            row.append(

                element("td","",index + 1),

                element(
                    "td","",
                    displayValue(user.name)
                ),

                element(
                    "td","",
                    displayValue(user.email)
                ),

                role,

                sessionCell

            );

            table.appendChild(row);

        });

    }

    /* ========================================
       RECENT CULTIVATION ACTIVITIES
    ======================================== */

    function renderActivities(data) {

        const list = get("recentActivities");

        list.replaceChildren();

        const activities = data.activities.slice(0,8);

        if (!activities.length) {

            list.appendChild(

                element(

                    "div",

                    "admin-empty",

                    "📭 No cultivation records saved in this account."

                )

            );

            return;

        }

        activities.forEach(activity => {

            const card = element(
                "div","activity-item"
            );

            const icon = element(
                "div","activity-icon",activity.icon
            );

            const content = element(
                "div","activity-content"
            );

            const title = element(
                "div","activity-title",activity.title
            );

            const description = element(

                "div",

                "activity-description",

                activity.description

            );

            const date = element(

                "p",

                "small",

                "Recorded: " +

                (activity.timestamp

                    ? new Date(
                        activity.timestamp
                    ).toLocaleString()

                    : displayValue(activity.date))

            );

            content.append(title,description,date);

            card.append(icon,content);

            list.appendChild(card);

        });

    }

    /* ========================================
       MODULE OVERVIEW
    ======================================== */

    function renderModules(data) {

        const grid = get("moduleGrid");

        grid.replaceChildren();

        modules.forEach(module => {

            const card = element(
                "div","module-card"
            );

            const icon = element(
                "div","module-icon",module.icon
            );

            const title = element(
                "h3","",module.name
            );

            const description = element(
                "p","",module.description
            );

            let countText = "System page";

            if (module.group) {

                countText =

                    (data.groups[module.group] || 0) +

                    " saved records";

            } else if (module.key) {

                const count =
                    readArray(module.key).length;

                countText = count +

                    (module.key === "sunflowerChatHistory"

                        ? " saved messages"

                        : " saved notifications");

            } else if (module.file === "history.html") {

                countText =

                    (

                        data.totalRecords +

                        data.notificationCount +

                        data.reminderCount +

                        data.chatCount

                    ) +

                    " activity entries";

            } else if (module.file === "admin.html") {

                countText = "Administrator access";

            }

            const count = element(

                "div",

                "module-count",

                countText

            );

            const link = element(

                "a",

                "module-link",

                "Open Module →"

            );

            link.href = module.file;

            card.append(

                icon,

                title,

                description,

                count,

                link

            );

            grid.appendChild(card);

        });

    }

    /* ========================================
       LEGACY DATA DETECTION
    ======================================== */

    function updateImportButton() {

        const selected = get("legacySelection")
            .querySelectorAll(

                "input[type='checkbox']:checked"

            );

        get("importLegacyButton").disabled =

            importing ||

            selected.length === 0 ||

            get("importConfirmation").value.trim() !==
                "IMPORT MY DATA";

    }

    function renderLegacyData(force = false) {

        const summary =
            accountStorage.getLegacyDataSummary();

        get("legacyKeys").textContent =
            summary.totalKeys;

        get("legacyRecords").textContent =
            summary.totalRecords;

        get("legacyStatus").textContent =

            summary.available
                ? "Detected"
                : "No Legacy Data";

        get("legacyStatus").style.color =

            summary.available
                ? "#facc15"
                : "#22c55e";

        get("legacyControls").hidden =
            !summary.available;

        const signature = JSON.stringify(

            summary.categories.map(item => ({

                key: item.key,

                records: item.records,

                existing:

                    accountStorage.getItem(item.key)
                        !== null

            }))

        );

        if (
            !force &&
            signature === legacySignature
        ) {

            updateImportButton();

            return;

        }

        legacySignature = signature;

        const selection = get("legacySelection");

        selection.replaceChildren();

        get("importConfirmation").value = "";

        if (!summary.available) {

            get("legacyMessage").textContent =

                "No legacy storage categories were detected.";

            updateImportButton();

            return;

        }

        summary.categories.forEach((item,index) => {

            const row = element(

                "div",

                "legacy-option"

            );

            const input =
                document.createElement("input");

            input.type = "checkbox";

            input.id = "legacy-category-" + index;

            input.value = item.key;

            const existing =

                accountStorage.getItem(item.key)
                    !== null;

            input.disabled = existing;

            const label =
                document.createElement("label");

            label.htmlFor = input.id;

            const title = element(

                "strong",

                "",

                storageLabels[item.key] || item.key

            );

            const description = element(

                "div",

                "small",

                existing

                    ? "Skipped: account already contains this category."

                    : item.records === null

                        ? "Saved configuration or value"

                        : item.records + " legacy entries"

            );

            label.append(title,description);

            row.append(input,label);

            selection.appendChild(row);

        });

        get("legacyMessage").textContent =

            "Legacy categories detected. No data has been imported automatically.";

        updateImportButton();

    }

    /* ========================================
       MANUAL LEGACY DATA IMPORT
    ======================================== */

    async function importLegacyData() {

        if (importing || !verifyAdmin()) return;

        const keys = Array.from(

            get("legacySelection")
                .querySelectorAll(

                    "input[type='checkbox']:checked:not(:disabled)"

                )

        ).map(input => input.value);

        if (!keys.length) {

            notify(

                "No Categories Selected",

                "Select the legacy categories that belong to your account.",

                "warning"

            );

            return;

        }

        if (

            get("importConfirmation").value.trim() !==
                "IMPORT MY DATA"

        ) {

            notify(

                "Confirmation Required",

                "Type IMPORT MY DATA to continue.",

                "warning"

            );

            return;

        }

        importing = true;

        updateImportButton();

        try {

            const confirmed = await confirmAction(

                "Import Legacy Data?",

                "Copy " + keys.length +

                " selected categories into your administrator account? Continue only if all selected data belongs to you."

            );

            if (!confirmed || !verifyAdmin()) return;

            const result =
                accountStorage.importLegacyData({

                    confirmed: true,

                    keys

                });

            refreshData(false,true);

            const message =

                "Imported: " + result.imported.length +

                " | Skipped: " + result.skipped.length +

                " | Missing: " + result.missing.length +

                " | Failed: " + result.failed.length;

            get("legacyMessage").textContent = message;

            const engine =
                window.SunflowerNotificationEngine;

            if (
                engine &&
                typeof engine.requestSync === "function"
            ) {

                engine.requestSync();

            }

            await notify(

                result.failed.length

                    ? "Import Completed With Errors"

                    : "Import Finished",

                message +

                ". Original legacy data has been preserved.",

                result.failed.length

                    ? "warning"

                    : "success"

            );

        } catch (error) {

            notify(

                "Import Failed",

                error.message ||
                    "Unable to import selected categories.",

                "error"

            );

        } finally {

            importing = false;

            updateImportButton();

        }

    }

    /* ========================================
       ACCOUNT BACKUP
    ======================================== */

    async function downloadBackup() {

        if (!verifyAdmin()) return;

        const confirmed = await confirmAction(

            "Download Account Backup?",

            "The JSON backup may contain personal information, chat messages and cultivation records. Keep the file private."

        );

        if (!confirmed || !verifyAdmin()) return;

        try {

            accountStorage.downloadBackup();

            get("backupStatus").textContent =

                "Backup download requested: " +

                new Date().toLocaleString();

            notify(

                "Backup Prepared",

                "Your account backup download has been requested. Check your browser downloads.",

                "success"

            );

        } catch (error) {

            notify(

                "Backup Failed",

                error.message ||
                    "Unable to prepare account backup.",

                "error"

            );

        }

    }

    /* ========================================
       ADMINISTRATION SUMMARY EXPORT
    ======================================== */

    async function downloadSummary() {

        const account = verifyAdmin();

        if (!account) return;

        try {

            const directory = await (await import("./firebase-management.js")).listUsers();
            if (!verifyAdmin()) return;
            const data = collectData(directory);

            const stats =
                accountStorage.getStatistics();

            const legacy =
                accountStorage.getLegacyDataSummary();

            const lines = [

                "SMART SUNFLOWER CARE SYSTEM",

                "ADMINISTRATION SUMMARY",

                "===================================",

                "",

                "Generated: " +
                    new Date().toLocaleString(),

                "",

                "REGISTERED ACCOUNT STATISTICS",

                "Registered accounts: " +
                    data.users.length,

                "Administrators: " +
                    data.admins,

                "Standard users: " +
                    data.regularUsers,

                "",

                "CURRENT ADMINISTRATOR CULTIVATION DATA",

                "Cultivation records: " +
                    data.totalRecords,

                "Unread high priority alerts: " +
                    data.highAlerts,

                "Pending reminders: " +
                    data.pendingReminders,

                "Pending maintenance: " +
                    data.pendingMaintenance,

                "Available seed stock: " +
                    data.stock.toFixed(3) + " kg",

                "",

                "ACCOUNT STORAGE STATISTICS",

                "Supported keys: " +
                    stats.supportedKeys,

                "Used keys: " +
                    stats.usedKeys,

                "Stored array entries: " +
                    stats.totalRecords,

                "Storage version: " +
                    accountStorage.version,

                "",

                "LEGACY STORAGE SUMMARY",

                "Legacy categories: " +
                    legacy.totalKeys,

                "Legacy array entries: " +
                    legacy.totalRecords,

                "",

                "MODULE RECORD COUNTS"

            ];

            Object.entries(data.groups).forEach(

                ([name,count]) => {

                    lines.push(name + ": " + count);

                }

            );

            lines.push(

                "",

                "SYSTEM INFORMATION",

                "System type: Web Prototype",

                "Storage: Account-scoped Firestore mirror",

                "Weather provider: Open-Meteo",

                "Chat assistant: Rule-based",

                "",

                "Account counts cover registered accounts",

                "in the current browser.",

                "Cultivation statistics cover only the",

                "current administrator account.",

                "",

                "This report excludes account passwords",

                "and other users' private cultivation records.",

                "",

                "Client-side storage is not secure",

                "server-side authorization."

            );

            const blob = new Blob(

                [lines.join("\n")],

                {

                    type:"text/plain;charset=utf-8"

                }

            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =

                "sunflower-admin-summary-" +

                new Date().toISOString().slice(0,10) +

                ".txt";

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(

                () => URL.revokeObjectURL(url),

                1000

            );

        } catch (error) {

            notify(

                "Export Failed",

                error.message ||
                    "Unable to export administration summary.",

                "error"

            );

        }

    }

    /* ========================================
       REFRESH ADMIN DASHBOARD
    ======================================== */

    async function refreshData(
        showPopup = false,
        forceLegacy = false
    ) {

        const account = verifyAdmin();

        if (!account) return;

        try {

            const directory = await (await import("./firebase-management.js")).listUsers();
            if (!verifyAdmin()) return;
            const data = collectData(directory);

            get("adminWelcome").textContent =

                "Welcome, " +

                displayValue(

                    account.name,

                    "System Administrator"

                ) + "!";

            get("adminIdentity").textContent =

                displayValue(account.name) +

                " | " +

                displayValue(account.email) +

                " | Administrator";

            renderStatistics(data);

            renderIntegrationStatus();

            renderChart(data);

            renderStorageStatistics();

            renderUsers(data);

            renderActivities(data);

            renderModules(data);

            renderLegacyData(forceLegacy);

            get("lastRefresh").textContent =

                new Date().toLocaleString();

            get("adminMessage").textContent =

                "Dashboard refreshed using registered account statistics and current-account cultivation data.";

            if (showPopup) {

                notify(

                    "Dashboard Refreshed",

                    "Administration statistics and account storage information have been updated.",

                    "success"

                );

            }

        } catch (error) {

            get("adminMessage").textContent =

                "Dashboard refresh failed: " +

                displayValue(error.message);

            if (showPopup) {

                notify(

                    "Refresh Failed",

                    displayValue(error.message),

                    "error"

                );

            }

        }

    }

    /* ========================================
       DEBOUNCED DATA REFRESH
    ======================================== */

    function requestRefresh() {

        if (redirecting) return;

        clearTimeout(refreshTimer);

        refreshTimer = setTimeout(() => {

            refreshData();

        },150);

    }

    /* ========================================
       BUTTON EVENT LISTENERS
    ======================================== */

    get("refreshButton").addEventListener(

        "click",

        () => refreshData(true)

    );

    get("downloadButton").addEventListener(

        "click",

        downloadSummary

    );

    get("downloadTool").addEventListener(

        "click",

        downloadSummary

    );

    get("backupButton").addEventListener(

        "click",

        downloadBackup

    );

    get("legacySelection").addEventListener(

        "change",

        updateImportButton

    );

    get("importConfirmation").addEventListener(

        "input",

        updateImportButton

    );

    get("importLegacyButton").addEventListener(

        "click",

        importLegacyData

    );

    /* ========================================
       CROSS-TAB SESSION SYNCHRONIZATION
    ======================================== */

    window.addEventListener(

        "storage",

        event => {

            if (

                event.key === null ||

                event.key === "sunflowerUsers" ||

                event.key === "sunflowerCurrentUser"

            ) {

                if (verifyAdmin()) {

                    requestRefresh();

                }

                return;

            }

            if (

                typeof event.key === "string" &&

                event.key.startsWith("sunflower")

            ) {

                requestRefresh();

            }

        }

    );

    /* ========================================
       ACCOUNT STORAGE EVENTS
    ======================================== */

    window.addEventListener(

        "sunflowerAccountSessionUpdated",

        () => {

            if (verifyAdmin()) {

                requestRefresh();

            }

        }

    );

    window.addEventListener(

        "sunflowerAccountDataUpdated",

        requestRefresh

    );

    window.addEventListener(

        "sunflowerNotificationsUpdated",

        requestRefresh

    );

    window.addEventListener(

        "sunflowerRemindersUpdated",

        requestRefresh

    );

    /* ========================================
       PAGE VISIBILITY
    ======================================== */

    document.addEventListener(

        "visibilitychange",

        () => {

            if (!document.hidden) {

                refreshData();

            }

        }

    );

    window.addEventListener(

        "pageshow",

        () => refreshData()

    );

    /* ========================================
       AUTOMATIC INTEGRATION STATUS REFRESH
    ======================================== */

    let statusTimer = null;

    function startStatusTimer() {

        if (statusTimer !== null) return;

        statusTimer = window.setInterval(

            () => {

                if (!document.hidden && verifyAdmin()) {

                    renderIntegrationStatus();

                }

            },

            3000

        );

    }

    window.addEventListener(

        "pagehide",

        () => {

            clearTimeout(refreshTimer);

            if (statusTimer !== null) {

                clearInterval(statusTimer);

                statusTimer = null;

            }

        }

    );

    window.addEventListener(

        "pageshow",

        startStatusTimer

    );

    /* ========================================
       INITIALIZE ADMIN DASHBOARD
    ======================================== */

    refreshData();

    startStatusTimer();

    console.info(

        "Smart Sunflower Admin Dashboard initialized."

    );

})();
