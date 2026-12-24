

(function () {

"use strict";
/* ACCOUNT SESSION PROTECTION */

{
    const accountStorage =
        window.SunflowerAccountStorage;

    if (
        !accountStorage ||
        !accountStorage.hasValidSession()
    ) {
        document.body.style.display = "none";

        window.location.replace("login.html");

        throw new Error(
            "Valid account session required."
        );
    }
}

const get = id => document.getElementById(id);

const modules = [

    {
        id: "sunlight",
        name: "Sunlight Advisor",
        icon: "☀️",
        file: "sunlight.html",
        key: "sunflowerSunlightHistory",
        title: r => r.location || r.areaName ||
            r.area || "Sunlight Assessment",
        summary: r => "Sunlight: " + val(r.hours) +
            " hours | Score: " + val(r.score) +
            "% | Risk: " + val(r.risk)
    },

    {
        id: "disease",
        name: "Pest & Disease",
        icon: "🐛",
        file: "pest-disease.html",
        key: "sunflowerDiseaseHistory",
        title: r => r.area || r.areaName ||
            "Pest & Disease Assessment",
        summary: r => val(r.diagnosis) +
            " | Affected plants: " + val(r.affected) +
            " | Risk: " + val(r.risk)
    },

    {
        id: "watering",
        name: "Watering Assessments",
        icon: "💧",
        file: "watering.html",
        key: "sunflowerWateringAssessments",
        title: r => r.area || r.areaName ||
            "Watering Assessment",
        summary: r => "Soil: " + val(r.soil) +
            " | Status: " + val(r.status) +
            " | Risk: " + val(r.risk)
    },

    {
        id: "water-usage",
        name: "Water Usage",
        icon: "🚿",
        file: "watering.html",
        key: "sunflowerWateringHistory",
        title: r => r.area || "Watering Activity",
        summary: r => "Recorded water usage: " +
            num(r.volume) + " L | Method: " + val(r.method),
        protected: true
    },

    {
        id: "watering-schedule",
        name: "Watering Schedules",
        icon: "📅",
        file: "watering.html",
        key: "sunflowerWateringSchedules",
        title: r => r.area || "Watering Schedule",
        summary: r => "Planned volume: " +
            num(r.volume) + " L | Due: " +
            displayDate(r.dueAt) + " | Repeat: " +
            val(r.repeat || "none"),
        protected: true
    },

    {
        id: "maintenance",
        name: "Maintenance Tasks",
        icon: "🛠️",
        file: "watering.html",
        key: "sunflowerMaintenanceTasks",
        title: r => r.name || "Maintenance Task",
        summary: r => "Area: " + val(r.area) +
            " | Category: " + val(r.category) +
            " | Due: " + displayDate(r.dueAt),
        protected: true
    },

    {
        id: "care",
        name: "Care Recommendations",
        icon: "📋",
        file: "recommendations.html",
        key: "sunflowerCareHistory",
        title: r => r.name || r.areaName ||
            "Care Recommendations",
        summary: r => "Focus: " + val(r.focus) +
            " | Recommendations: " +
            (Array.isArray(r.recommendations)
                ? r.recommendations.length : 0)
    },

    {
        id: "care-task",
        name: "Care Checklist",
        icon: "✅",
        file: "recommendations.html",
        key: "sunflowerCareTasks",
        title: r => r.title || r.name || "Care Task",
        summary: r => "Category: " + val(r.category) +
            " | " + (r.completed ? "Completed" : "Pending"),
        protected: true
    },

    {
        id: "seed",
        name: "Seed Selection",
        icon: "🌱",
        file: "seed-selection.html",
        key: "sunflowerSeedHistory",
        title: r => r.name || r.variety ||
            "Seed Recommendation",
        summary: r => "Compatibility: " + val(r.score) +
            "% | Purpose: " + val(r.purpose)
    },

    {
        id: "planting",
        name: "Planting Planner",
        icon: "📐",
        file: "planting-planner.html",
        key: "sunflowerPlantingPlans",
        title: r => r.planName || "Planting Plan",
        summary: r => "Capacity: " + num(r.capacity) +
            " plants | Seeds: " + num(r.seedsNeeded) +
            " | Budget: RM " + num(r.totalCost),
        protected: true
    },

    {
        id: "soil",
        name: "Soil Assessments",
        icon: "🪴",
        file: "fertilizer-soil.html",
        key: "sunflowerSoilHistory",
        title: r => r.areaName || "Soil Assessment",
        summary: r => "pH: " + val(r.ph) +
            " | Score: " + val(r.score) +
            "% | " + val(r.status)
    },

    {
        id: "fertilizer",
        name: "Fertilizer Calculations",
        icon: "🧪",
        file: "fertilizer-soil.html",
        key: "sunflowerFertilizerHistory",
        title: r => r.name || "Fertilizer Calculation",
        summary: r => "Quantity: " + num(r.quantity) +
            " kg | Planned rate: " + val(r.plannedRate) +
            " g/m² | " + val(r.risk)
    },

    {
        id: "weather",
        name: "Weather Assessments",
        icon: "🌦️",
        file: "weather.html",
        key: "sunflowerWeatherHistory",
        title: r => r.location || "Weather Assessment",
        summary: r => "Temperature: " +
            val(r.temperature) + " °C | Rain probability: " +
            val(r.rainProbability) + "% | " + val(r.status)
    },

    {
        id: "harvest",
        name: "Harvest Readiness",
        icon: "🌻",
        file: "harvest.html",
        key: "sunflowerHarvestHistory",
        title: r => r.batchName || "Harvest Assessment",
        summary: r => "Readiness: " + val(r.score) +
            "% | " + val(r.status)
    },

    {
        id: "yield",
        name: "Seed Yield Estimates",
        icon: "⚖️",
        file: "harvest.html",
        key: "sunflowerYieldHistory",
        title: r => r.batchName
            ? r.batchName + " — Yield Estimate"
            : "Seed Yield Estimation",
        summary: r => "Estimated usable seeds: " +
            num(r.usableSeeds) + " | Estimated weight: " +
            num(r.totalWeight) + " kg"
    },

    {
        id: "inventory",
        name: "Seed Inventory",
        icon: "📦",
        file: "harvest.html",
        key: "sunflowerSeedInventory",
        title: r => r.name || "Seed Batch",
        summary: r => "Original weight: " +
            num(r.weight) + " kg | Remaining: " +
            num(r.remaining) + " kg",
        protected: true
    },

    {
        id: "notifications",
        name: "Notifications",
        icon: "🔔",
        file: "notifications.html",
        key: "sunflowerNotifications",
        title: r => r.title || "System Notification",
        summary: r => val(r.message),
        protected: true
    },

    {
        id: "reminders",
        name: "Scheduled Reminders",
        icon: "⏰",
        file: "notifications.html",
        key: "sunflowerReminders",
        title: r => r.title || "Scheduled Reminder",
        summary: r => "Due: " + displayDate(r.dueAt) +
            " | Repeat: " + val(r.repeat || "none"),
        protected: true
    },

    {
        id: "chat",
        name: "Chat Assistant",
        icon: "🤖",
        file: "chatbox.html",
        key: "sunflowerChatHistory",
        title: r => r.role === "user"
            ? "User Question"
            : "Assistant Response",
        summary: r => {
            const text = String(r.text || r.content || "");
            return text.slice(0, 180) +
                (text.length > 180 ? "..." : "");
        },
        protected: true
    }

];

const watchedKeys = new Set(
    modules.map(module => module.key)
);

watchedKeys.add("sunflowerActivePlantingPlanId");
watchedKeys.add("sunflowerSettings");
watchedKeys.add("sunflowerNotificationSettings");

let allActivities = [];
let filteredActivities = [];
let plantingPlans = [];
let storageErrors = [];
let currentPage = 1;
let pageSize = 10;
let lastFingerprint = null;
let refreshTimer = null;
let syncBusy = false;

const priorityOrder = {
    high: 3,
    medium: 2,
    low: 1,
    normal: 0
};

function val(value) {

    return value === null ||
        value === undefined ||
        value === ""
        ? "Not recorded"
        : String(value);

}

function num(value) {

    if (value === null ||
        value === undefined ||
        value === "") {
        return "Not recorded";
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number.toLocaleString("en-MY", {
            maximumFractionDigits: 3
        })
        : "Not recorded";

}

function readArray(key) {

    try {

        const raw = localStorage.getItem(key);

        if (raw === null) return [];

        const data = JSON.parse(raw);

        if (!Array.isArray(data)) {

            storageErrors.push(key);

            return [];

        }

        return data;

    } catch {

        storageErrors.push(key);

        return [];

    }

}

function writeArray(key, records) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(records)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Unable to update the saved records.",
            "error"
        );

        return false;

    }

}

function notify(title, message, icon = "success") {

    if (typeof Swal !== "undefined") {

        Swal.fire({
            titleText: title,
            text: message,
            icon: icon,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"
        });

    } else {

        alert(title + "\n" + message);

    }

}

async function confirmAction(title, message) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({
            titleText: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, Delete",
            confirmButtonColor: "#ef4444",
            background: "#1e293b",
            color: "#ffffff"
        });

        return result.isConfirmed;

    }

    return confirm(message);

}

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) element.className = className;

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;

}

function makeButton(text, className, action) {

    const button = createElement(
        "button",
        className,
        text
    );

    button.type = "button";

    button.addEventListener("click", action);

    return button;

}

function localDate(date) {

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(date.getDate()).padStart(2, "0");

}

function parseDate(value) {

    if (value === null ||
        value === undefined ||
        value === "") return null;

    if (typeof value === "number") {

        const date = new Date(value);

        return Number.isFinite(date.getTime())
            ? date : null;

    }

    const text = String(value).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {

        const date = new Date(text + "T00:00:00");

        return Number.isFinite(date.getTime()) &&
            localDate(date) === text
            ? date : null;

    }

    const match = text.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i
    );

    if (match) {

        const first = Number(match[1]);
        const second = Number(match[2]);

        const monthFirst = new Intl.DateTimeFormat(
            undefined,
            {day: "numeric", month: "numeric"}
        ).formatToParts(new Date(2020, 10, 23))
        .find(part =>
            part.type === "day" ||
            part.type === "month"
        )?.type === "month";

        let day;
        let month;

        if (first > 12) {

            day = first;
            month = second;

        } else if (second > 12) {

            month = first;
            day = second;

        } else {

            day = monthFirst ? second : first;
            month = monthFirst ? first : second;

        }

        let hour = Number(match[4] || 0);
        const minute = Number(match[5] || 0);
        const seconds = Number(match[6] || 0);
        const period = String(match[7] || "").toUpperCase();

        if (period && (hour < 1 || hour > 12)) {
            return null;
        }

        if (period === "PM" && hour < 12) hour += 12;
        if (period === "AM" && hour === 12) hour = 0;

        if (hour > 23 || minute > 59 || seconds > 59) {
            return null;
        }

        const date = new Date(
            Number(match[3]),
            month - 1,
            day,
            hour,
            minute,
            seconds
        );

        return date.getDate() === day &&
            date.getMonth() === month - 1
            ? date : null;

    }

    const date = new Date(text);

    return Number.isFinite(date.getTime())
        ? date : null;

}

function displayDate(value) {

    const date = parseDate(value);

    return date
        ? date.toLocaleString()
        : val(value);

}

function recordDate(record, module) {

    const candidates = module.id === "water-usage"
        ? [
            record.date,
            record.createdAt,
            record.timestamp,
            record.time
        ]
        : [
            record.createdAt,
            record.savedAt,
            record.timestamp,
            record.date,
            record.time,
            record.collectionDate
        ];

    return candidates.find(value =>
        parseDate(value) !== null
    ) || candidates.find(value =>
        value !== undefined &&
        value !== null &&
        value !== ""
    ) || "";

}

function getPlanContext(module, record) {

    const nested =
        record.planContext &&
        typeof record.planContext === "object"
        ? record.planContext
        : {};

    const id = String(

        module.id === "planting"
            ? record.id || ""
            : record.plantingPlanId ||
              record.planId ||
              nested.plantingPlanId ||
              nested.planId ||
              nested.id ||
              ""

    );

    const plan = plantingPlans.find(item =>
        String(item.id) === id
    );

    const name =
        plan?.planName ||
        record.plantingPlanName ||
        record.planName ||
        nested.plantingPlanName ||
        nested.planName ||
        "";

    const area =
        plan?.areaName ||
        record.areaName ||
        nested.areaName ||
        record.area ||
        record.location ||
        record.batchName ||
        "";

    const variety =
        plan?.variety ||
        record.variety ||
        nested.variety ||
        "";

    return {

        id,

        name: name || (
            id ? "Unavailable Planting Plan" : ""
        ),

        area,

        variety,

        exists: Boolean(plan),

        linked: Boolean(id)

    };

}

function getActivityStatus(module, record) {

    if (module.id === "notifications") {

        return record.read === true
            ? "read"
            : "unread";

    }

    if (module.id === "reminders") {

        if (record.completed === true) {
            return "completed";
        }

        const due = parseDate(record.dueAt);

        const deliveredDue =
            parseDate(record.lastDeliveredDueAt);

        const sameOccurrence =
            due && deliveredDue &&
            due.getTime() === deliveredDue.getTime();

        if (

            sameOccurrence ||

            (
                record.delivered === true &&
                !deliveredDue &&
                due &&
                due.getTime() <= Date.now()
            )

        ) {

            return "delivered";

        }

        if (due && due.getTime() <= Date.now()) {
            return "due";
        }

        return "pending";

    }

    if ([
        "watering-schedule",
        "maintenance",
        "care-task"
    ].includes(module.id)) {

        if (record.completed === true) {
            return "completed";
        }

        const due = parseDate(record.dueAt);

        if (due && due.getTime() <= Date.now()) {
            return "due";
        }

        return "pending";

    }

    return "recorded";

}

function getPriority(module, record) {

    const category = module.id;

    if (record.completed === true) return "normal";

    if ([
        "chat",
        "inventory",
        "yield",
        "planting",
        "seed",
        "water-usage"
    ].includes(category)) {

        return "normal";

    }
if (category === "fertilizer") {

    const planned = Number(record.plannedRate);
    const label = Number(record.labelRate);

    if (
        record.plannedRate == null ||
        record.labelRate == null ||
        String(record.plannedRate).trim() === "" ||
        String(record.labelRate).trim() === "" ||
        !Number.isFinite(planned) ||
        !Number.isFinite(label) ||
        planned < 0 ||
        label <= 0
    ) {
        return "normal";
    }

    return planned > label ? "high" : "normal";

}

if (category === "soil") {

    const score = Number(record.score);

    if (
        record.score == null ||
        String(record.score).trim() === "" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100
    ) {
        return "normal";
    }

    if (score < 60) return "high";
    if (score < 80) return "medium";
    return "low";

}
    

    if (
        category === "care" &&
        Array.isArray(record.recommendations)
    ) {

        const priorities = record.recommendations.map(
            item => String(
                item?.priority || ""
            ).toLowerCase()
        );

        if (priorities.includes("high")) return "high";
        if (priorities.includes("medium")) return "medium";
        if (priorities.includes("low")) return "low";

    }

    const priority = String(
        record.priority || ""
    ).toLowerCase();

    if (["high", "medium", "low"].includes(priority)) {

        return priority;

    }

    const status = String(
        record.risk || record.status || ""
    ).toLowerCase();

    if (/\b(high|warning|poor|severe|excess)\b/.test(status)) {

        return "high";

    }

    if (
        /\b(medium|moderate|improvement|inspection|incomplete|approaching)\b/
            .test(status)
    ) {

        return "medium";

    }

    if (status === "likely ready for harvest") {
        return "medium";
    }

    if (/\b(low|suitable)\b/.test(status)) {
        return "low";
    }

    return "normal";

}

function collectActivities() {

    const activities = [];

    modules.forEach(module => {

        const records = readArray(module.key);

        records.forEach((record, index) => {

            if (
                !record ||
                typeof record !== "object" ||
                Array.isArray(record)
            ) {

                return;

            }

            const rawDate = recordDate(record, module);
            const parsed = parseDate(rawDate);
            const context = getPlanContext(module, record);

            activities.push({

                module,

                record,

                index,

                signature: JSON.stringify(record),

                title: String(module.title(record)),

                summary: String(module.summary(record)),

                rawDate,

                date: parsed,

                timestamp: parsed
                    ? parsed.getTime()
                    : null,

                priority: getPriority(module, record),

                status: getActivityStatus(module, record),

                plan: context

            });

        });

    });

    return activities;

}

function updateStatistics() {

    const today = localDate(new Date());

    const categories = new Set(
        allActivities.map(item => item.module.id)
    );

    const todayCount = allActivities.filter(item =>
        item.date &&
        localDate(item.date) === today
    ).length;

    get("totalRecords").textContent =
        num(allActivities.length);

    get("activeModules").textContent =
        categories.size;

    get("todayRecords").textContent =
        todayCount;

    get("highRiskRecords").textContent =
        allActivities.filter(item =>
            item.priority === "high"
        ).length;

    get("connectedCategories").textContent =
        modules.length;

    get("planCount").textContent =
        plantingPlans.length;

    get("linkedCount").textContent =
        allActivities.filter(item =>
            item.plan.linked
        ).length;

    get("syncState").textContent =
        storageErrors.length ? "Warning" : "Active";

    get("syncState").className =
        "connection-value " +
        (
            storageErrors.length
                ? "status-warning"
                : "status-online"
        );

    get("storageWarning").textContent =
        storageErrors.length
            ? "Some record sources could not be read: " +
              [...new Set(storageErrors)].join(", ")
            : "";

}

function updateEngineStatus() {

    const engine = window.SunflowerNotificationEngine;

    if (!engine || typeof engine.getStatus !== "function") {

        get("engineStatus").textContent =
            "Shared notification engine not detected. " +
            "Stored notifications remain available.";

    } else {

        try {

            const status = engine.getStatus();

            get("engineStatus").textContent =
                "Engine v" + val(status.version) +
                " | Automatic alerts: " +
                (
                    status.enabled
                        ? "Enabled"
                        : "Disabled"
                ) +
                " | Scheduled reminders: " +
                (
                    status.remindersEnabled
                        ? "Enabled"
                        : "Paused"
                ) +
                (
                    status.lastError
                        ? " | Engine error reported"
                        : ""
                );

        } catch {

            get("engineStatus").textContent =
                "Unable to read notification engine status.";

        }

    }

    const reminders = allActivities.filter(item =>
        item.module.id === "reminders"
    );

    const count = status => reminders.filter(item =>
        item.status === status
    ).length;

    get("reminderSummary").textContent =
        "Pending: " + count("pending") +
        " | Due: " + count("due") +
        " | Delivered: " + count("delivered") +
        " | Completed: " + count("completed");

}

function renderPlanOptions() {

    const select = get("planFilter");

    const previous = select.value || "all";

    select.replaceChildren();

    function add(value, label) {

        const option = document.createElement("option");

        option.value = value;
        option.textContent = label;

        select.appendChild(option);

    }

    add("all", "All Planting Plans");

    add("unlinked", "Unlinked Activities");

    const knownIds = new Set();

    plantingPlans.forEach(plan => {

        if (plan.id === undefined ||
            plan.id === null ||
            plan.id === "") return;

        const id = String(plan.id);

        if (knownIds.has(id)) return;

        knownIds.add(id);

        add(
            "plan:" + id,
            (plan.planName || "Unnamed Plan") +
            (plan.areaName ? " — " + plan.areaName : "")
        );

    });

    allActivities.forEach(item => {

        if (!item.plan.id ||
            knownIds.has(item.plan.id)) return;

        knownIds.add(item.plan.id);

        add(
            "plan:" + item.plan.id,
            item.plan.name + " (Historical reference)"
        );

    });

    select.value = [...select.options].some(
        option => option.value === previous
    ) ? previous : "all";

}

function updatePlanOverview() {

    const selected = get("planFilter").value;

    const panel = get("planOverview");

    panel.replaceChildren();

    if (selected === "all") {

        panel.appendChild(createElement(
            "strong",
            "",
            "All Planting Plans"
        ));

        panel.appendChild(createElement(
            "p",
            "small",
            "Showing records from every planting plan, " +
            "including activities without a saved plan reference."
        ));

        return;

    }

    if (selected === "unlinked") {

        const count = allActivities.filter(item =>
            !item.plan.linked
        ).length;

        panel.appendChild(createElement(
            "strong",
            "",
            "Unlinked Activities"
        ));

        panel.appendChild(createElement(
            "p",
            "small",
            count + " records do not contain an explicit " +
            "planting plan ID. Area names alone are not " +
            "treated as confirmed plan connections."
        ));

        return;

    }

    const id = selected.slice(5);

    const plan = plantingPlans.find(item =>
        String(item.id) === id
    );

    const activities = allActivities.filter(item =>
        item.plan.id === id
    );

    const context = activities[0]?.plan || {};

    panel.appendChild(createElement(
        "strong",
        "",
        plan?.planName ||
        context.name ||
        "Historical Planting Plan"
    ));

    panel.appendChild(createElement(
        "p",
        "small",
        "Area: " + val(plan?.areaName || context.area) +
        " | Variety: " + val(plan?.variety || context.variety) +
        " | Connected records: " + activities.length
    ));

    if (plan) {

        panel.appendChild(createElement(
            "p",
            "small",
            "Capacity: " + num(plan.capacity) +
            " plants | Planting date: " +
            displayDate(plan.plantingDate)
        ));

    } else {

        panel.appendChild(createElement(
            "p",
            "small status-warning",
            "The original planting plan is unavailable. " +
            "Historical references are preserved."
        ));

    }

}

function renderModules() {

    const grid = get("moduleGrid");

    grid.replaceChildren();

    modules.forEach(module => {

        const count = allActivities.filter(item =>
            item.module.id === module.id
        ).length;

        const button = createElement(
            "button",
            "module-card"
        );

        button.type = "button";

        button.append(

            createElement(
                "div",
                "module-icon",
                module.icon
            ),

            createElement(
                "div",
                "module-name",
                module.name
            ),

            createElement(
                "div",
                "module-count",
                String(count)
            ),

            createElement(
                "div",
                "small",
                "Saved records"
            )

        );

        button.addEventListener("click", () => {

            resetFilters(false);

            get("categoryFilter").value = module.id;

            applyFilters();

            get("activitySection").scrollIntoView({
                behavior: "smooth"
            });

        });

        grid.appendChild(button);

    });

}

function renderChart() {

    const chart = get("activityChart");

    chart.replaceChildren();

    const counts = modules.map(module => ({

        module,

        count: allActivities.filter(item =>
            item.module.id === module.id
        ).length

    })).filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count);

    if (!counts.length) {

        chart.appendChild(createElement(
            "div",
            "empty",
            "No saved activities available for comparison."
        ));

        return;

    }

    const max = counts[0].count;

    counts.forEach(item => {

        const row = createElement("div", "bar-row");

        const label = createElement("div", "bar-label");

        label.append(

            createElement(
                "span",
                "",
                item.module.icon + " " + item.module.name
            ),

            createElement(
                "strong",
                "",
                String(item.count)
            )

        );

        const track = createElement("div", "bar-track");

        const fill = createElement("div", "bar-fill");

        fill.style.width =
            (item.count / max * 100) + "%";

        track.appendChild(fill);

        row.append(label, track);

        chart.appendChild(row);

    });

}

function applyFilters(resetPage = true) {

    const search = get("searchInput")
        .value.trim().toLowerCase();

    const category = get("categoryFilter").value;
    const priority = get("priorityFilter").value;
    const status = get("statusFilter").value;
    const plan = get("planFilter").value;
    const start = get("startDate").value;
    const end = get("endDate").value;
    const sort = get("sortFilter").value;

    pageSize = Number(get("pageSizeFilter").value) || 10;

    if (resetPage) currentPage = 1;

    updatePlanOverview();

    if (start && end && start > end) {

        filteredActivities = [];

        renderActivities();

        get("resultCount").textContent =
            "Invalid date range: From Date is after To Date.";

        return;

    }

    filteredActivities = allActivities.filter(item => {

        const searchable = (

            item.title + " " +
            item.summary + " " +
            item.module.name + " " +
            item.status + " " +
            item.plan.name + " " +
            item.plan.area + " " +
            item.plan.variety + " " +
            JSON.stringify(item.record)

        ).toLowerCase();

        if (search && !searchable.includes(search)) {

            return false;

        }

        if (
            category !== "all" &&
            item.module.id !== category
        ) {

            return false;

        }

        if (
            priority !== "all" &&
            item.priority !== priority
        ) {

            return false;

        }

        if (
            status !== "all" &&
            item.status !== status
        ) {

            return false;

        }

        if (plan === "unlinked" && item.plan.linked) {

            return false;

        }

        if (
            plan.startsWith("plan:") &&
            item.plan.id !== plan.slice(5)
        ) {

            return false;

        }

        if (start || end) {

            if (!item.date) return false;

            const date = localDate(item.date);

            if (start && date < start) return false;

            if (end && date > end) return false;

        }

        return true;

    });

    filteredActivities.sort((a, b) => {

        if (sort === "name") {

            return a.title.localeCompare(b.title);

        }

        if (sort === "priority") {

            const difference =
                priorityOrder[b.priority] -
                priorityOrder[a.priority];

            if (difference !== 0) return difference;

        }

        if (a.timestamp === null &&
            b.timestamp === null) return 0;

        if (a.timestamp === null) return 1;

        if (b.timestamp === null) return -1;

        return sort === "oldest"
            ? a.timestamp - b.timestamp
            : b.timestamp - a.timestamp;

    });

    renderActivities();

}

function resetFilters(render = true) {

    get("searchInput").value = "";
    get("categoryFilter").value = "all";
    get("priorityFilter").value = "all";
    get("statusFilter").value = "all";
    get("planFilter").value = "all";
    get("startDate").value = "";
    get("endDate").value = "";
    get("sortFilter").value = "latest";
    get("pageSizeFilter").value = "10";

    currentPage = 1;

    if (render) applyFilters();

}

function isProtected(item) {

    return Boolean(

        item.module.protected ||

        item.plan.linked ||

        item.record.reminderId ||

        item.record.linkedTaskId

    );

}

function createModuleLink(item) {

    const link = createElement(
        "a",
        "history-link secondary",
        "Open Module →"
    );

    link.href = item.module.file;

    if (item.plan.id && item.plan.exists) {

        const supported = [
            "fertilizer-soil.html",
            "harvest.html"
        ];

        if (supported.includes(item.module.file)) {

            link.href += "?planId=" +
                encodeURIComponent(item.plan.id);

        }

        link.addEventListener("click", () => {

            try {

                localStorage.setItem(
                    "sunflowerActivePlantingPlanId",
                    item.plan.id
                );

            } catch {

                // Module navigation remains available.

            }

        });

    }

    return link;

}

function renderActivities() {

    const list = get("activityList");

    list.replaceChildren();

    const total = filteredActivities.length;

    const pages = Math.max(
        1,
        Math.ceil(total / pageSize)
    );

    currentPage = Math.max(
        1,
        Math.min(currentPage, pages)
    );

    const start = (currentPage - 1) * pageSize;

    const visible = filteredActivities.slice(
        start,
        start + pageSize
    );

    get("resultCount").textContent =
        "Showing " + (total ? start + 1 : 0) +
        "–" + Math.min(start + pageSize, total) +
        " of " + total + " records";

    get("pageInfo").textContent =
        "Page " + currentPage + " of " + pages;

    get("previousPage").disabled =
        currentPage <= 1;

    get("nextPage").disabled =
        currentPage >= pages;

    get("exportButton").disabled = total === 0;
    get("printButton").disabled = total === 0;

    if (!visible.length) {

        const empty = createElement("div", "empty");

        empty.append(

            createElement("div", "empty-icon", "📭"),

            createElement(
                "h3",
                "",
                "No matching activities"
            ),

            createElement(
                "p",
                "",
                "Save a cultivation record or change your filters."
            )

        );

        list.appendChild(empty);

        return;

    }

    visible.forEach(item => {

        const card = createElement(
            "article",
            "activity-item " + item.priority
        );

        const header = createElement(
            "div",
            "activity-header"
        );

        const icon = createElement(
            "div",
            "activity-icon",
            item.module.icon
        );

        const content = createElement(
            "div",
            "activity-content"
        );

        content.append(

            createElement(
                "div",
                "activity-title",
                item.title
            ),

            createElement(
                "span",
                "history-badge",
                item.module.name
            ),

            createElement(
                "span",
                "history-badge " + item.priority,
                item.priority === "normal"
                    ? "GENERAL ACTIVITY"
                    : item.priority.toUpperCase() +
                      " PRIORITY"
            ),

            createElement(
                "span",
                "history-badge " + item.status,
                item.status.toUpperCase()
            )

        );

        if (item.plan.linked) {

            content.appendChild(createElement(

                "span",

                "history-badge connected",

                "🔗 " + item.plan.name

            ));

        }

        content.append(

            createElement(
                "p",
                "activity-summary",
                item.summary
            ),

            createElement(
                "div",
                "small",
                "Recorded: " + displayDate(item.rawDate)
            )

        );

        if (item.plan.area) {

            content.appendChild(createElement(
                "div",
                "small",
                "Area: " + item.plan.area
            ));

        }

        if (item.plan.linked && !item.plan.exists) {

            content.appendChild(createElement(
                "div",
                "small status-warning",
                "Historical plan reference"
            ));

        }

        header.append(icon, content);

        const toolbar = createElement(
            "div",
            "toolbar"
        );

        toolbar.append(

            makeButton(
                "View Details",
                "",
                () => viewDetails(item)
            ),

            createModuleLink(item)

        );

        if (!isProtected(item)) {

            toolbar.appendChild(makeButton(
                "Delete Record",
                "danger",
                () => deleteRecord(item)
            ));

        } else {

            toolbar.appendChild(createElement(
                "span",
                "history-badge",
                "🔒 Managed by source module"
            ));

        }

        card.append(header, toolbar);

        list.appendChild(card);

    });

}

function readableLabel(key) {

    return String(key)

        .replace(/([a-z])([A-Z])/g, "$1 $2")

        .replace(/_/g, " ")

        .replace(/^./, char => char.toUpperCase());

}

function readableValue(value) {

    if (value === null || value === undefined) {

        return "Not recorded";

    }

    if (typeof value === "boolean") {

        return value ? "Yes" : "No";

    }

    if (typeof value === "object") {

        return JSON.stringify(value, null, 2);

    }

    return String(value);

}

function viewDetails(item) {

    get("detailsTitle").textContent = item.title;

    const content = get("detailsContent");

    content.replaceChildren();

    const fields = [

        ["Category", item.module.name],

        ["Recorded", displayDate(item.rawDate)],

        ["Priority", item.priority],

        ["Activity Status", item.status],

        ["Planting Plan", item.plan.name || "Unlinked"],

        ["Planting Plan ID", item.plan.id || "Not linked"],

        ["Cultivation Area", item.plan.area || "Not recorded"],

        ["Variety", item.plan.variety || "Not recorded"],

        ["Original Module", item.module.file],

        ["Summary", item.summary],

        ...Object.entries(item.record)

    ];

    fields.forEach(([key, value]) => {

        const row = createElement(
            "div",
            "detail-row"
        );

        row.append(

            createElement(
                "div",
                "detail-label",
                readableLabel(key)
            ),

            createElement(
                "div",
                "detail-value",
                readableValue(value)
            )

        );

        content.appendChild(row);

    });

    if (isProtected(item)) {

        content.appendChild(createElement(

            "p",

            "small",

            "Manage this record in its original module " +
            "to preserve related system data."

        ));

    }

    const toolbar = createElement("div", "toolbar");

    toolbar.appendChild(createModuleLink(item));

    content.appendChild(toolbar);

    get("detailsDialog").showModal();

}

async function deleteRecord(item) {

    if (isProtected(item)) return;

    const confirmed = await confirmAction(

        "Delete Activity Record?",

        "This permanently removes the selected record from " +
        item.module.name +
        ". Existing notifications or historical snapshots may remain."

    );

    if (!confirmed) return;

    const records = readArray(item.module.key);

    let index = -1;

    if (item.record.id !== undefined) {

        index = records.findIndex(record =>
            record &&
            record.id === item.record.id &&
            JSON.stringify(record) === item.signature
        );

    } else {

        if (
            JSON.stringify(records[item.index]) ===
            item.signature
        ) {

            index = item.index;

        } else {

            index = records.findIndex(record =>
                JSON.stringify(record) === item.signature
            );

        }

    }

    if (index === -1) {

        notify(

            "Record Changed",

            "The record has been updated or is no longer available.",

            "warning"

        );

        refreshData(true);

        return;

    }

    records.splice(index, 1);

    if (writeArray(item.module.key, records)) {

        refreshData(true);

        notify(

            "Record Deleted",

            "The selected activity has been removed."

        );

    }

}

function csvCell(value) {

    let text = String(value ?? "");

    if (
        /^[\s]*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)
    ) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g, '""') + '"';

}

function exportReport() {

    refreshData(true);

    if (!filteredActivities.length) {

        notify(
            "No Records",
            "There are no matching activities to export.",
            "warning"
        );

        return;

    }

    const rows = [

        [

            "Category",
            "Activity",
            "Priority",
            "Activity Status",
            "Recorded Date",
            "Planting Plan ID",
            "Planting Plan",
            "Area",
            "Variety",
            "Original Module",
            "Summary",
            "Full Record"

        ],

        ...filteredActivities.map(item => [

            item.module.name,

            item.title,

            item.priority,

            item.status,

            displayDate(item.rawDate),

            item.plan.id,

            item.plan.name || "Unlinked",

            item.plan.area,

            item.plan.variety,

            item.module.file,

            item.summary,

            JSON.stringify(item.record)

        ])

    ];

    const csv = "\uFEFF" + rows.map(row =>

        row.map(csvCell).join(",")

    ).join("\r\n");

    const blob = new Blob(

        [csv],

        {type: "text/csv;charset=utf-8"}

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "sunflower-activity-report-" +
        localDate(new Date()) +
        ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}

function selectedLabel(id) {

    return get(id).selectedOptions[0]?.textContent || "All";

}

function printReport() {

    refreshData(true);

    if (!filteredActivities.length) return;

    const report = get("printReport");

    report.replaceChildren();

    report.append(

        createElement(
            "h1",
            "",
            "Smart Sunflower Care System"
        ),

        createElement(
            "h2",
            "",
            "Cultivation Activity Report"
        ),

        createElement(
            "p",
            "",
            "Generated: " + new Date().toLocaleString()
        ),

        createElement(
            "p",
            "",
            "Total matching records: " +
            filteredActivities.length
        ),

        createElement(
            "p",
            "",
            "Category: " +
            selectedLabel("categoryFilter")
        ),

        createElement(
            "p",
            "",
            "Planting plan: " +
            selectedLabel("planFilter")
        ),

        createElement(
            "p",
            "",
            "Priority: " +
            selectedLabel("priorityFilter")
        ),

        createElement(
            "p",
            "",
            "Activity status: " +
            selectedLabel("statusFilter")
        ),

        createElement(
            "p",
            "",
            "Search: " +
            (get("searchInput").value || "Any")
        ),

        createElement(
            "p",
            "",
            "Date range: " +
            (get("startDate").value || "Any") +
            " to " +
            (get("endDate").value || "Any")
        ),

        createElement("hr")

    );

    filteredActivities.forEach((item, index) => {

        const row = createElement(
            "div",
            "print-record"
        );

        row.append(

            createElement(
                "strong",
                "",
                (index + 1) + ". " + item.title
            ),

            createElement(
                "div",
                "",
                "Category: " + item.module.name
            ),

            createElement(
                "div",
                "",
                "Priority: " + item.priority
            ),

            createElement(
                "div",
                "",
                "Status: " + item.status
            ),

            createElement(
                "div",
                "",
                "Recorded: " + displayDate(item.rawDate)
            ),

            createElement(
                "div",
                "",
                "Planting plan: " +
                (item.plan.name || "Unlinked")
            ),

            createElement(
                "div",
                "",
                "Area: " + val(item.plan.area)
            ),

            createElement(
                "div",
                "",
                "Variety: " + val(item.plan.variety)
            ),

            createElement(
                "p",
                "",
                item.summary
            )

        );

        report.appendChild(row);

    });

    report.appendChild(createElement(

        "p",

        "",

        "This report contains saved system records and " +
        "does not represent independently verified plant measurements."

    ));

    window.print();

}

function getFingerprint() {

    try {

        return JSON.stringify(

            [...watchedKeys].map(key => [

                key,

                localStorage.getItem(key)

            ])

        );

    } catch {

        return null;

    }

}

function refreshData(force = false) {

    const fingerprint = getFingerprint();

    const statusChanged = allActivities.some(item =>

        item.status !== getActivityStatus(
            item.module,
            item.record
        )

    );

    if (

        !force &&

        fingerprint !== null &&

        fingerprint === lastFingerprint &&

        !statusChanged

    ) {

        updateEngineStatus();

        return;

    }

    storageErrors = [];

    plantingPlans = readArray(
        "sunflowerPlantingPlans"
    ).filter(record =>
        record &&
        typeof record === "object" &&
        !Array.isArray(record)
    );

    allActivities = collectActivities();

    lastFingerprint = fingerprint;

    updateStatistics();

    renderPlanOptions();

    renderModules();

    renderChart();

    applyFilters(false);

    updateEngineStatus();

    get("refreshStatus").textContent =

        "Last updated: " +
        new Date().toLocaleString() +
        " | " +
        allActivities.length +
        " activity records found.";

}

async function synchronizeRecords() {

    if (syncBusy) return;

    syncBusy = true;

    const button = get("refreshButton");

    button.disabled = true;

    button.textContent = "Synchronizing...";

    let engineMessage = "";

    try {

        const engine = window.SunflowerNotificationEngine;

        if (engine && typeof engine.sync === "function") {

            await engine.sync();

            const status = typeof engine.getStatus === "function"
                ? engine.getStatus()
                : {};

            if (status.lastError) {

                engineMessage =
                    " Notification engine reported an error.";

            } else if (status.validSession === false) {

                engineMessage =
                    " Notification sync requires a valid session.";

            }

        } else {

            engineMessage =
                " Shared notification engine was not detected.";

        }

        refreshData(true);

        notify(

            "Activity History Updated",

            allActivities.length +
            " saved activity records were loaded." +
            engineMessage,

            storageErrors.length || engineMessage
                ? "warning"
                : "success"

        );

    } catch {

        refreshData(true);

        notify(

            "Synchronization Warning",

            "Stored records were refreshed, but notification " +
            "synchronization could not be completed.",

            "warning"

        );

    } finally {

        syncBusy = false;

        button.disabled = false;

        button.textContent = "🔄 Synchronize Records";

    }

}

function queueRefresh() {

    clearTimeout(refreshTimer);

    refreshTimer = setTimeout(() => {

        if (!document.hidden) {

            refreshData();

        }

    }, 250);

}

function useActivePlan() {

    let id = "";

    try {

        id = localStorage.getItem(
            "sunflowerActivePlantingPlanId"
        ) || "";

    } catch {

        notify(
            "Storage Error",
            "Unable to read the active planting plan.",
            "error"
        );

        return;

    }

    const exists = plantingPlans.some(plan =>
        String(plan.id) === id
    );

    if (!id || !exists) {

        notify(

            "No Active Planting Plan",

            "Select or save a planting plan in Planting Planner first.",

            "warning"

        );

        return;

    }

    get("planFilter").value = "plan:" + id;

    applyFilters();

}

modules.forEach(module => {

    const option = document.createElement("option");

    option.value = module.id;

    option.textContent = module.name;

    get("categoryFilter").appendChild(option);

});

get("refreshButton").addEventListener(
    "click",
    synchronizeRecords
);

get("activePlanButton").addEventListener(
    "click",
    useActivePlan
);

get("searchInput").addEventListener(
    "input",
    () => applyFilters()
);

[

    "categoryFilter",

    "priorityFilter",

    "statusFilter",

    "planFilter",

    "startDate",

    "endDate",

    "sortFilter",

    "pageSizeFilter"

].forEach(id => {

    get(id).addEventListener(
        "change",
        () => applyFilters()
    );

});

get("resetFilters").addEventListener(
    "click",
    () => resetFilters()
);

get("previousPage").addEventListener(
    "click",
    () => {

        currentPage--;

        renderActivities();

        get("activitySection").scrollIntoView({
            behavior: "smooth"
        });

    }
);

get("nextPage").addEventListener(
    "click",
    () => {

        currentPage++;

        renderActivities();

        get("activitySection").scrollIntoView({
            behavior: "smooth"
        });

    }
);

get("closeDetails").addEventListener(
    "click",
    () => get("detailsDialog").close()
);

get("exportButton").addEventListener(
    "click",
    exportReport
);

get("printButton").addEventListener(
    "click",
    printReport
);

window.addEventListener("storage", event => {

    if (
        event.key === null ||
        watchedKeys.has(event.key)
    ) {

        queueRefresh();

    }

});

[

    "sunflowerNotificationsUpdated",

    "sunflowerRemindersUpdated",

    "sunflowerWateringUpdated",

    "sunflowerMaintenanceUpdated",

    "sunflowerSettingsUpdated"

].forEach(eventName => {

    window.addEventListener(
        eventName,
        queueRefresh
    );

});

document.addEventListener(
    "visibilitychange",
    () => {

        if (!document.hidden) {

            refreshData(true);

        }

    }
);

window.addEventListener("pageshow", () => {

    refreshData(true);

});

setInterval(() => {

    if (!document.hidden) {

        refreshData();

    }

}, 5000);

refreshData(true);

})();

