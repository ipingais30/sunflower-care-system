
(function () {

"use strict";
function requireAccount() {

    const accountStorage =
        window.SunflowerAccountStorage;

    if (
        !accountStorage ||
        !accountStorage.hasValidSession()
    ) {

        document.body.style.display = "none";

        window.location.replace("login.html");

        return false;

    }

    return true;
}

if (!requireAccount()) return;


const chatKey = "sunflowerChatHistory";
const contextPreferenceKey =
    "sunflowerSettings";

function readContextPreference() {

    const settings = readStorage(
        contextPreferenceKey,
        {}
    );

    return !settings ||
        settings.chatContext !== false;
}

function saveContextPreference(enabled) {

    const accountStorage =
        window.SunflowerAccountStorage;

    if (
        !accountStorage ||
        !accountStorage.hasValidSession()
    ) {
        window.location.replace("login.html");
        return false;
    }

    const settings = readStorage(
        contextPreferenceKey,
        {}
    );

    return writeStorage(
        contextPreferenceKey,
        {
            ...settings,
            chatContext: Boolean(enabled),
            updatedAt: new Date().toISOString()
        }
    );
}

const modules = {

    sunlight: {
        name: "Smart Sunlight Advisor",
        label: "Sunlight",
        file: "sunlight.html",
        key: "sunflowerSunlightHistory",
        icon: "☀️"
    },

    disease: {
        name: "Smart Pest & Disease Control",
        label: "Pest & Disease",
        file: "pest-disease.html",
        key: "sunflowerDiseaseHistory",
        icon: "🐛"
    },

    watering: {
        name: "Watering & Maintenance",
        label: "Watering Assessments",
        file: "watering.html",
        key: "sunflowerWateringAssessments",
        icon: "💧"
    },

    waterHistory: {
        name: "Water Usage History",
        label: "Water Usage",
        file: "watering.html",
        key: "sunflowerWateringHistory",
        icon: "💧"
    },

    maintenance: {
        name: "Maintenance Tasks",
        label: "Maintenance Tasks",
        file: "watering.html",
        key: "sunflowerMaintenanceTasks",
        icon: "🛠️"
    },

    schedules: {
        name: "Watering Schedules",
        label: "Watering Schedules",
        file: "watering.html",
        key: "sunflowerWateringSchedules",
        icon: "📅"
    },

    recommendations: {
        name: "Care Recommendations",
        label: "Care Recommendations",
        file: "recommendations.html",
        key: "sunflowerCareHistory",
        icon: "📋"
    },

    careTasks: {
        name: "Care Action Checklist",
        label: "Care Checklist",
        file: "recommendations.html",
        key: "sunflowerCareTasks",
        icon: "✓"
    },

    seed: {
        name: "Smart Seed Selection",
        label: "Seed Selection",
        file: "seed-selection.html",
        key: "sunflowerSeedHistory",
        icon: "🌱"
    },

    planting: {
        name: "Smart Planting Planner",
        label: "Planting Plans",
        file: "planting-planner.html",
        key: "sunflowerPlantingPlans",
        icon: "📐"
    },

    soil: {
        name: "Smart Fertilizer & Soil Assistant",
        label: "Soil Assessments",
        file: "fertilizer-soil.html",
        key: "sunflowerSoilHistory",
        icon: "🧪"
    },

    fertilizer: {
        name: "Smart Fertilizer & Soil Assistant",
        label: "Fertilizer Records",
        file: "fertilizer-soil.html",
        key: "sunflowerFertilizerHistory",
        icon: "🧪"
    },

    weather: {
        name: "Live Weather & Risk Advisory",
        label: "Weather Assessments",
        file: "weather.html",
        key: "sunflowerWeatherHistory",
        icon: "🌦️"
    },

    harvest: {
        name: "Smart Harvest & Seed Collection",
        label: "Harvest Assessments",
        file: "harvest.html",
        key: "sunflowerHarvestHistory",
        icon: "🌻"
    },

    yield: {
        name: "Seed Yield Estimator",
        label: "Yield Estimates",
        file: "harvest.html",
        key: "sunflowerYieldHistory",
        icon: "⚖️"
    },

    inventory: {
        name: "Smart Seed Inventory",
        label: "Seed Inventory",
        file: "harvest.html",
        key: "sunflowerSeedInventory",
        icon: "📦"
    },

    notifications: {
        name: "Smart Notification Centre",
        label: "Notifications",
        file: "notifications.html",
        key: "sunflowerNotifications",
        icon: "🔔"
    },

    reminders: {
        name: "Scheduled Reminders",
        label: "Reminders",
        file: "notifications.html",
        key: "sunflowerReminders",
        icon: "📅"
    }

};

const topics = [

    ["☀️ Sunlight Requirements",
    "How much sunlight do sunflowers need?"],

    ["💧 Watering Advice",
    "How often should I water sunflowers?"],

    ["🐛 Pest & Disease",
    "What are common sunflower diseases?"],

    ["🌱 Seed Selection",
    "Which sunflower variety should I choose?"],

    ["📐 Planting Planner",
    "How should I plan a sunflower farm?"],

    ["🧪 Fertilizer & Soil",
    "What fertilizer should I use?"],

    ["🌦️ Weather Risks",
    "How does weather affect sunflowers?"],

    ["🌻 Harvesting",
    "When should I harvest sunflower seeds?"],

    ["📦 Seed Storage",
    "How should I store sunflower seeds?"],

    ["🛠️ Maintenance Tasks",
    "Show my maintenance tasks"],

    ["💧 Water Usage",
    "Show my water usage"],

    ["📋 Care Recommendations",
    "Show my care recommendations"],

    ["📦 Seed Inventory",
    "Show my seed inventory"],

    ["⚖️ Seed Yield",
    "Show my seed yield estimate"],

    ["🔔 Notifications",
    "Show my notifications"],

    ["📊 Cultivation Analysis",
    "Analyze my saved cultivation records"]

];

const suggestions = [

    "Why are my leaves turning yellow?",

    "How often should I water?",

    "Which seeds are best?",

    "When should I harvest?",

    "Show my water usage",

    "Show my maintenance tasks",

    "Analyze my saved cultivation records"

];

const welcomeMessage =

    "Hello! 🌻 Welcome to the Smart Sunflower Assistant.\n\n" +

    "I can help you with:\n\n" +

    "• Sunlight and watering requirements\n" +
    "• Pest and disease problems\n" +
    "• Seed selection and planting planning\n" +
    "• Fertilizer and soil conditions\n" +
    "• Weather risks and harvesting\n" +
    "• Maintenance tasks and water usage\n" +
    "• Saved cultivation record analysis\n\n" +

    "You can ask questions using English or Bahasa Melayu keywords.\n\n" +

    "How can I help you today?";

let messages = [];

let busy = false;

let pendingReply = null;

function get(id) {
    return document.getElementById(id);
}

function readStorage(key, fallback) {

    if (!requireAccount()) return fallback;

    try {

        const value =
            window.SunflowerAccountStorage.getItem(key);

        return value === null
            ? fallback
            : JSON.parse(value);

    } catch {

        return fallback;

    }

}
function readArray(key) {

    const data = readStorage(key, []);

    return Array.isArray(data)

        ? data.filter(item =>
            item && typeof item === "object")

        : [];

}

function writeStorage(key, data) {

    if (!requireAccount()) return false;

    try {

        window.SunflowerAccountStorage.setItem(
            key,
            JSON.stringify(data)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Your account data could not be saved.",
            "error"
        );

        return false;

    }

}
function notify(title, message, icon) {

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
            confirmButtonText: "Confirm",
            confirmButtonColor: "#ef4444",
            background: "#1e293b",
            color: "#ffffff"

        });

        return result.isConfirmed;

    }

    return confirm(message);

}

function getLatest(moduleName) {

    const module = modules[moduleName];

    if (!module || !module.key) {
        return null;
    }

    return readArray(module.key)[0] || null;

}

function valueOrUnknown(value) {

    return value === undefined ||
        value === null ||
        value === ""

        ? "Not recorded"

        : String(value);

}

function validNumber(value) {

    if (value === null ||
        value === undefined ||
        value === "") {

        return null;

    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;

}
function contextEnabled() {

    const enabled = readContextPreference();

    get("useContext").checked = enabled;

    return enabled;

}

function contextDisabledReply(link) {

    return createReply(

        "Saved system data is currently disabled.\n\n" +

        "Enable the saved assessments option in " +

        "Connected System Data to review your records.",

        link ? [link] : []

    );

}

// PERSONALIZED SYSTEM RECORDS

function savedContext(topic) {

    if (!contextEnabled()) return "";

    const record = getLatest(topic);

    if (!record) return "";

    let fields = [];

    switch (topic) {

        case "sunlight":

            fields = [
                ["Area", record.location],
                ["Sunlight", valueOrUnknown(record.hours) + " hours"],
                ["Risk", record.risk],
                ["Recommendation", record.recommendation]
            ];

            break;

        case "disease":

            fields = [
                ["Area", record.area],
                ["Possible condition", record.diagnosis],
                ["Risk", record.risk],
                ["Suggested action", record.treatment]
            ];

            break;

        case "watering":

            fields = [
                ["Area", record.area],
                ["Planting stage", record.stage],
                ["Observed soil condition", record.soil],
                ["Risk", record.risk],
                ["Recommendation", record.advice]
            ];

            break;

        case "seed":

            fields = [
                ["Recommended variety", record.name],
                ["Match score", valueOrUnknown(record.score) + "%"]
            ];

            break;

        case "planting":

            fields = [
                ["Plan", record.planName],
                ["Estimated planting capacity", record.capacity],
                ["Seeds required", record.seedsNeeded],
                ["Estimated cost", "RM " + valueOrUnknown(record.totalCost)],
                ["Estimated flowering", record.floweringDate]
            ];

            break;

        case "soil":

            fields = [
                ["Area", record.areaName],
                ["Soil pH", record.ph],
                ["Suitability", record.status],
                ["Recommendation", record.advice]
            ];

            break;

        case "fertilizer":

            fields = [
                ["Product", record.name],
                ["Planned rate", valueOrUnknown(record.plannedRate) + " g/m²"],
                ["Entered label rate", valueOrUnknown(record.labelRate) + " g/m²"],
                ["Risk", record.risk]
            ];

            break;

        case "weather":

            fields = [
                ["Location", record.location],
                ["Temperature", valueOrUnknown(record.temperature) + " °C"],
                ["Rain probability", valueOrUnknown(record.rainProbability) + "%"],
                ["Risk", record.status],
                ["Weather valid at", record.weatherTime],
                ["Advice", record.wateringAdvice]
            ];

            break;

        case "harvest":

            fields = [
                ["Batch", record.batchName],
                ["Readiness score", valueOrUnknown(record.score) + "%"],
                ["Status", record.status],
                ["Recommendation", record.advice]
            ];

            break;

        case "yield":

            fields = [
                ["Flower heads", record.flowerCount],
                ["Estimated usable seeds", record.usableSeeds],
                ["Estimated weight", valueOrUnknown(record.totalWeight) + " kg"]
            ];

            break;

        default:
            return "";

    }

    let text = "\n\n📊 Latest saved record — " +
        modules[topic].label + ":\n";

    fields.forEach(function(field) {

        text += field[0] + ": " +
            valueOrUnknown(field[1]) + "\n";

    });

    text += "Recorded: " +
        valueOrUnknown(record.date) +

        "\nThis is a saved assessment, not a live measurement.";

    if (topic === "weather") {

        text += "\nRefresh weather information before acting.";

    }

    return text;

}

function createReply(text, links = [], context = []) {

    context.forEach(function(topic) {
        text += savedContext(topic);
    });

    return {

        text: text,

        links: [...new Set(links)]

    };

}

// ANALYZE CULTIVATION RECORDS

function analyzeRecords() {

    if (!contextEnabled()) {

        return contextDisabledReply();

    }

    const checks = [

        ["sunlight", "Sunlight"],
        ["disease", "Pest and disease"],
        ["watering", "Watering"],
        ["soil", "Soil suitability"],
        ["fertilizer", "Fertilizer"],
        ["weather", "Weather"],
        ["harvest", "Harvest"]

    ];

    const available = checks.filter(function(item) {

        return getLatest(item[0]) !== null;

    });

    if (!available.length) {

        return createReply(

            "No saved risk assessments were found.\n\n" +

            "Complete and save an assessment in one " +

            "of the connected cultivation modules first.",

            ["sunlight", "disease", "watering", "soil", "weather"]

        );

    }

    let text =

        "📊 Cultivation Record Summary\n\n" +

        "Available assessment categories: " +

        available.length + " / " + checks.length +

        "\n\n";

    let warnings = 0;

    const links = [];

    available.forEach(function(item) {

        const topic = item[0];

        const record = getLatest(topic);

        const status = String(

            record.risk || record.status || ""

        ).toLowerCase();

        let warning =

            /high|moderate|medium|warning|poor|improvement|incomplete|inspection|excess/.test(status);

        if (topic === "fertilizer") {

            const planned = validNumber(record.plannedRate);

            const label = validNumber(record.labelRate);

            warning = warning ||

                (planned !== null &&
                label !== null &&
                planned > label);

        }

        if (topic === "soil") {

            const score = validNumber(record.score);

            warning = warning ||
                (score !== null && score < 80);

        }

        if (topic === "sunlight") {

            const hours = validNumber(record.hours);

            warning = warning ||
                (hours !== null && hours < 6);

        }

        if (warning) {

            warnings++;

            text += "⚠️ ";

            links.push(topic);

        } else {

            text += "• ";

        }

        text += item[1] + ": " +

            (record.risk ||
            record.status ||
            "Record available") +

            "\nRecorded: " +

            valueOrUnknown(record.date) +

            "\n\n";

    });

    const missing = checks.filter(function(item) {

        return !getLatest(item[0]);

    });

    if (missing.length) {

        text += "Missing assessments:\n" +

            missing.map(item => item[1]).join(", ") +

            "\n\n";

    }

    text += warnings > 0

        ? "I identified " + warnings +
          " categories that may require further review."

        : "No configured risk flags were identified in " +
          "the available latest records.";

    text +=

        "\n\nThese records may represent different farms " +

        "or planting areas. Confirm current conditions. " +

        "This summary does not guarantee plant health.";

    return createReply(

        text,

        [...links, "recommendations", "notifications"]

    );

}

// WATER USAGE ANALYSIS

function analyzeWaterUsage() {

    if (!contextEnabled()) {

        return contextDisabledReply("waterHistory");

    }

    const records = readArray(
        modules.waterHistory.key
    );

    let total = 0;

    const areas = new Map();

    records.forEach(function(record) {

        const volume = validNumber(record.volume);

        if (volume === null || volume < 0) return;

        total += volume;

        const area = record.area || "Unknown area";

        areas.set(
            area,
            (areas.get(area) || 0) + volume
        );

    });

    let text =

        "💧 Recorded Water Usage\n\n" +

        "Saved watering records: " + records.length +

        "\nTotal recorded water usage: " +

        total.toFixed(2) + " litres\n\n";

    if (areas.size) {

        text += "Water usage by planting area:\n";

        [...areas.entries()]

            .sort((a, b) => b[1] - a[1])

            .slice(0, 10)

            .forEach(function(item) {

                text += "• " + item[0] + ": " +

                    item[1].toFixed(2) + " L\n";

            });

    } else {

        text += "No valid water usage records available.";

    }

    text +=

        "\n\nThis total is calculated from saved " +

        "watering records, not physical sensors.";

    return createReply(

        text,

        ["watering"]

    );

}

// MAINTENANCE ANALYSIS

function analyzeMaintenance() {

    if (!contextEnabled()) {

        return contextDisabledReply("maintenance");

    }

    const tasks = readArray(
        modules.maintenance.key
    );

    const pending = tasks.filter(
        item => !item.completed
    );

    const completed = tasks.filter(
        item => item.completed
    );

    const overdue = pending.filter(function(item) {

        const due = new Date(item.dueAt).getTime();

        return Number.isFinite(due) &&
            due < Date.now();

    });

    const schedules = readArray(
        modules.schedules.key
    ).filter(item => !item.completed);

    let text =

        "🛠️ Maintenance Task Summary\n\n" +

        "Total tasks: " + tasks.length +

        "\nPending tasks: " + pending.length +

        "\nCompleted tasks: " + completed.length +

        "\nOverdue tasks: " + overdue.length +

        "\nActive watering schedules: " +

        schedules.length + "\n\n";

    if (overdue.length) {

        text += "⚠️ Overdue maintenance activities:\n";

        overdue.slice(0, 5).forEach(function(item) {

            text += "• " +

                valueOrUnknown(item.name) +

                " — " +

                valueOrUnknown(item.area) + "\n";

        });

    } else {

        text += "No overdue maintenance tasks were found.";

    }

    return createReply(

        text,

        ["maintenance", "notifications"]

    );

}

// CARE RECOMMENDATION ANALYSIS

function analyzeCare() {

    if (!contextEnabled()) {

        return contextDisabledReply("recommendations");

    }

    const record = getLatest("recommendations");

    const tasks = readArray(
        modules.careTasks.key
    );

    const pending = tasks.filter(
        item => !item.completed
    );

    let text =

        "📋 Care Recommendation Summary\n\n" +

        "Pending checklist actions: " +

        pending.length +

        "\nCompleted checklist actions: " +

        (tasks.length - pending.length) +

        "\n\n";

    if (!record) {

        text +=

            "No saved care recommendation report " +

            "was found. Generate and save one first.";

    } else {

        const recommendations =

            Array.isArray(record.recommendations)

                ? record.recommendations.filter(
                    item => item && typeof item === "object"
                )

                : [];

        const high = recommendations.filter(

            item => String(item.priority).toLowerCase() === "high"

        );

        text +=

            "Latest report: " +

            valueOrUnknown(record.name) +

            "\nRecorded: " +

            valueOrUnknown(record.date) +

            "\nRecommendations: " +

            recommendations.length +

            "\nHigh priority actions: " +

            high.length + "\n\n";

        high.slice(0, 5).forEach(function(item) {

            text += "⚠️ " +

                valueOrUnknown(item.title) +

                "\nAction: " +

                valueOrUnknown(item.action) +

                "\n\n";

        });

    }

    text +=

        "\nReview the original report and verify " +

        "current cultivation conditions.";

    return createReply(

        text,

        ["recommendations"]

    );

}

// SEED INVENTORY

function analyzeInventory() {

    if (!contextEnabled()) {

        return contextDisabledReply("inventory");

    }

    const inventory = readArray(
        modules.inventory.key
    );

    const total = inventory.reduce(

        function(sum, batch) {

            const remaining = validNumber(batch.remaining);

            return sum +

                (remaining !== null

                    ? Math.max(0, remaining)

                    : 0);

        }, 0

    );

    return createReply(

        "📦 Saved Seed Inventory\n\n" +

        "Recorded batches: " + inventory.length +

        "\nAvailable seed stock: " +

        total.toFixed(3) + " kg\n\n" +

        "This total represents saved remaining stock, " +

        "not a physical measurement.",

        ["inventory"]

    );

}

// NOTIFICATION ANALYSIS

function analyzeNotifications() {

    let text =

        "🔔 Smart Notification Centre\n\n" +

        "Review cultivation risk notifications, " +

        "scheduled reminders and notification preferences.\n\n" +

        "Reminders do not provide background push notifications.";

    if (contextEnabled()) {

        const notifications = readArray(
            modules.notifications.key
        );

        const reminders = readArray(
            modules.reminders.key
        );

        const unread = notifications.filter(
            item => !item.read
        );

        const high = unread.filter(
            item => item.priority === "high"
        );

        text +=

            "\n\nTotal notifications: " +

            notifications.length +

            "\nUnread notifications: " +

            unread.length +

            "\nUnread high priority: " +

            high.length +

            "\nPending reminders: " +

            reminders.filter(
                item => !item.completed
            ).length;

        if (high.length) {

            text += "\n\nHigh priority notifications:\n";

            high.slice(0, 5).forEach(function(item) {

                text += "⚠️ " +

                    valueOrUnknown(item.title) +

                    "\n";

            });

        }

    }

    return createReply(

        text,

        ["notifications"]

    );

}

// RULE-BASED KNOWLEDGE ENGINE

function generateResponse(question) {

    const q = question.toLowerCase()

        .replace(/[^\p{L}\p{N}\s]/gu, " ")

        .replace(/\s+/g, " ")

        .trim();

    function has(pattern) {
        return pattern.test(q);
    }

    if (has(
        /analy[sz]e my|saved records|saved cultivation|my assessments|rekod saya|rekod aku|analisis rekod|data saya|data aku|my farm status/
    )) {

        return analyzeRecords();

    }

    if (has(
        /water usage|water consumption|water history|penggunaan air|jumlah air|rekod siraman/
    )) {

        return analyzeWaterUsage();

    }

    if (has(
        /maintenance task|maintenance schedule|watering schedule|pending task|overdue task|tugas penyelenggaraan|jadual siraman/
    )) {

        return analyzeMaintenance();

    }

    if (has(
        /care recommendation|care checklist|cadangan penjagaan|senarai penjagaan/
    )) {

        return analyzeCare();

    }

    if (has(
        /inventory|seed stock|stok benih|inventori|stok biji/
    )) {

        return analyzeInventory();

    }

    if (has(
        /notification|reminder|alert|notifikasi|peringatan|amaran/
    )) {

        return analyzeNotifications();

    }

    if (has(
        /seed yield|yield estimate|estimated yield|anggaran hasil|hasil benih/
    )) {

        if (!contextEnabled()) {

            return contextDisabledReply("yield");

        }

        if (!getLatest("yield")) {

            return createReply(

                "No saved seed yield estimate was found.\n\n" +

                "Open the Harvest module and calculate " +

                "an estimated seed yield first.",

                ["yield"]

            );

        }

        return createReply(

            "⚖️ Seed Yield Estimate\n\n" +

            "The following result is an estimate, " +

            "not an actual harvested quantity.",

            ["yield"],

            ["yield"]

        );

    }

    if (has(
        /are you ai|real ai|chatgpt|artificial intelligence|ai sebenar|kau ai|awak ai/
    )) {

        return createReply(

            "I am a rule-based sunflower knowledge assistant, " +

            "not a generative AI model.\n\n" +

            "I recognize supported keywords, provide predefined " +

            "cultivation knowledge and review saved system records.\n\n" +

            "I do not use an external AI API or independently " +

            "inspect plants."

        );

    }

    if (has(
        /yellow leaves|leaves turning yellow|leaf yellow|daun kuning|daun kekuningan|daun jadi kuning/
    )) {

        return createReply(

            "🌿 Yellow Sunflower Leaves\n\n" +

            "Possible causes include:\n\n" +

            "1. Excessive watering or poor drainage.\n" +
            "2. Nitrogen deficiency.\n" +
            "3. Insufficient sunlight.\n" +
            "4. Pest or disease problems.\n" +
            "5. Natural aging of older leaves.\n\n" +

            "Check soil moisture, drainage and affected leaves " +

            "before applying fertilizer or treatment.\n\n" +

            "Daun kuning tidak semestinya bermaksud pokok " +

            "kekurangan baja.",

            ["disease", "soil", "watering"],

            ["disease", "soil", "watering"]

        );

    }

    if (has(
        /powdery mildew|white powder|white spots|serbuk putih|tompok putih|kulat putih/
    )) {

        return createReply(

            "🐛 Possible Powdery Mildew\n\n" +

            "White powder-like patches may indicate powdery " +

            "mildew, although other causes are possible.\n\n" +

            "• Improve air circulation between plants.\n" +
            "• Inspect nearby leaves for similar symptoms.\n" +
            "• Avoid unnecessary wetting of foliage.\n" +
            "• Confirm disease identification before treatment.\n\n" +

            "Use only locally approved treatments according " +

            "to their product labels.",

            ["disease"],

            ["disease"]

        );

    }

    if (has(
        /aphid|insect|pest|caterpillar|holes in leaves|serangga|ulat|perosak|daun berlubang|kutu daun/
    )) {

        return createReply(

            "🐛 Sunflower Pest Management\n\n" +

            "Common pests include aphids, caterpillars " +

            "and other leaf-feeding insects.\n\n" +

            "Inspect leaf undersides, stems and flower heads. " +

            "Look for insects, sticky residue and feeding damage.\n\n" +

            "Identify the pest before selecting treatment. " +

            "Protect pollinators and follow local product labels.",

            ["disease"],

            ["disease"]

        );

    }

    if (has(
        /seed storage|store seeds|storing seeds|dry seeds|seed drying|simpan benih|penyimpanan benih|keringkan benih/
    )) {

        return createReply(

            "📦 Sunflower Seed Storage\n\n" +

            "1. Separate damaged or moldy seeds.\n" +
            "2. Dry seeds in a clean, ventilated location.\n" +
            "3. Confirm suitable moisture before sealed storage.\n" +
            "4. Label variety and collection date.\n" +
            "5. Store in a cool, dry location.\n" +
            "6. Perform a germination test before planting.\n\n" +

            "Visual dryness alone does not establish " +

            "safe long-term storage moisture.",

            ["harvest", "inventory"]

        );

    }

    if (has(
        /harvest|harvesting|mature seeds|seed collection|tuai|penuaian|menuai|kutip benih/
    )) {

        return createReply(

            "🌻 Sunflower Harvest Readiness\n\n" +

            "Common signs of seed maturity:\n\n" +

            "• Back of the flower head turns yellow-brown or brown.\n" +
            "• Petals dry or fall off.\n" +
            "• Seeds become firm and fully developed.\n" +
            "• Flower heads begin drying.\n\n" +

            "Harvest timing depends on variety and growing " +

            "conditions. Inspect representative flower heads.\n\n" +

            "Separate heads showing mold or rot and confirm " +

            "seed moisture before storage.",

            ["harvest"],

            ["harvest"]

        );

    }

    if (has(
        /spacing|planting plan|farm plan|planting distance|planting capacity|how many plants|jarak tanaman|jarak pokok|berapa pokok|rancang tanaman|plan a sunflower farm/
    )) {

        return createReply(

            "📐 Sunflower Planting Planning\n\n" +

            "Before planting, determine:\n\n" +

            "1. Available land area.\n" +
            "2. Selected sunflower variety.\n" +
            "3. Plant and row spacing.\n" +
            "4. Access paths and maintenance space.\n" +
            "5. Expected seed germination percentage.\n" +
            "6. Seed and cultivation costs.\n\n" +

            "Use supplier spacing recommendations and " +

            "the Smart Planting Planner to estimate capacity.",

            ["planting"],

            ["planting"]

        );

    }

    if (has(
        /water|watering|irrigation|soil moisture|overwater|underwater|siram|penyiraman|air pokok|tanah kering|tanah basah/
    )) {

        return createReply(

            "💧 Sunflower Watering Advice\n\n" +

            "Watering frequency depends on soil moisture, " +

            "planting stage, weather and container size.\n\n" +

            "• Keep newly planted seeds evenly moist, not waterlogged.\n" +
            "• Water established plants deeply when needed.\n" +
            "• Check soil moisture before watering again.\n" +
            "• Morning watering is often preferable.\n" +
            "• Reduce watering when sufficient rainfall occurs.\n\n" +

            "Jangan siram mengikut jadual tetap tanpa " +

            "memeriksa kelembapan tanah.",

            ["watering", "weather"],

            ["watering", "weather"]

        );

    }

    if (has(
        /sunlight|sun exposure|sun hours|shade|direct sun|cahaya|teduh|berapa jam matahari/
    )) {

        return createReply(

            "☀️ Sunflower Sunlight Requirements\n\n" +

            "Most sunflowers grow best with approximately " +

            "6–8 hours or more of direct sunlight daily.\n\n" +

            "Insufficient sunlight may contribute to weak " +

            "stems, reduced flowering and slower development.\n\n" +

            "Select an open planting area with minimal shade " +

            "and observe actual sunlight exposure.\n\n" +

            "Bunga matahari biasanya memerlukan sekitar " +

            "6 jam atau lebih cahaya matahari langsung.",

            ["sunlight"],

            ["sunlight"]

        );

    }

    if (has(
        /fertilizer|fertiliser|npk|nitrogen|phosphorus|potassium|baja|nutrient|nutrien/
    )) {

        return createReply(

            "🧪 Sunflower Fertilizer Advice\n\n" +

            "• Nitrogen supports vegetative growth.\n" +
            "• Phosphorus supports energy transfer and root development.\n" +
            "• Potassium supports water regulation and plant health.\n\n" +

            "Avoid excessive fertilizer application. " +

            "Select fertilizer according to soil test " +

            "results and product instructions.\n\n" +

            "There is no single fertilizer rate suitable " +

            "for every sunflower farm.",

            ["fertilizer"],

            ["soil", "fertilizer"]

        );

    }

    if (has(
        /weather|rain|storm|wind|temperature|humidity|heat|cuaca|hujan|ribut|angin|suhu|kelembapan|panas/
    )) {

        return createReply(

            "🌦️ Weather Risk Advisory\n\n" +

            "• Heavy rain may cause waterlogging.\n" +
            "• Strong wind may damage stems.\n" +
            "• Extreme heat may increase water stress.\n" +
            "• Persistent humidity may favor some diseases.\n\n" +

            "Review current forecasts and official weather " +

            "warnings before planning farm activities.\n\n" +

            "Open the weather module to refresh live forecast data.",

            ["weather"],

            ["weather"]

        );

    }

    if (has(
        /disease|fungus|fungal|mold|rot|wilting|wilt|rust|penyakit|kulat|layu|reput/
    )) {

        return createReply(

            "🐛 Sunflower Disease Assistance\n\n" +

            "Possible problems include powdery mildew, " +

            "rust, stem rot and root-related stress.\n\n" +

            "Inspect affected leaves, stems and roots. " +

            "Record visible symptoms, affected plant count " +

            "and severity using the Pest & Disease module.\n\n" +

            "A symptom-based assessment is not a confirmed diagnosis.",

            ["disease"],

            ["disease"]

        );

    }

    if (has(
        /soil|soil ph|drainage|clay|sandy|loam|tanah|saliran|ph tanah/
    )) {

        return createReply(

            "🌱 Suitable Soil Conditions\n\n" +

            "Sunflowers generally prefer well-drained soil " +

            "with suitable nutrient availability.\n\n" +

            "A soil pH around 6.0–7.5 is a useful general " +

            "reference range, although requirements may vary.\n\n" +

            "Avoid prolonged waterlogging and use measured " +

            "soil test results before making major amendments.",

            ["soil"],

            ["soil"]

        );

    }

    if (has(
        /seed|variety|varieties|mammoth|teddy bear|sunspot|velvet queen|autumn beauty|procut|benih|biji|varieti/
    )) {

        return createReply(

            "🌱 Sunflower Seed Selection\n\n" +

            "• Mammoth: Tall plants and seed production.\n" +
            "• Teddy Bear: Compact ornamental flowers.\n" +
            "• Sunspot: Smaller gardens and containers.\n" +
            "• Velvet Queen: Dark reddish ornamental flowers.\n" +
            "• Autumn Beauty: Mixed ornamental colors.\n" +
            "• ProCut Orange: Cut-flower production.\n\n" +

            "Select seeds according to planting space, " +

            "sunlight, desired height and cultivation purpose. " +

            "Confirm characteristics with your seed supplier.",

            ["seed"],

            ["seed"]

        );

    }

    if (/^(hi|hello|hey|hai|helo|assalamualaikum|salam|good morning|good evening)$/.test(q)) {

        return createReply(

            "Hello! 🌻 How can I help you today?\n\n" +

            "Ask me about sunlight, watering, soil, fertilizer, " +

            "sunflower varieties, plant diseases or harvesting."

        );

    }

    if (/^(thanks|thank you|tq|terima kasih|thank you very much)$/.test(q)) {

        return createReply(

            "You're welcome! 🌻\n\n" +

            "Feel free to ask another sunflower cultivation question."

        );

    }

    return createReply(

        "I'm sorry, I couldn't confidently match your question " +

        "to my supported knowledge topics.\n\n" +

        "Try asking a more specific question:\n\n" +

        "• How often should I water sunflowers?\n" +
        "• Why are my leaves turning yellow?\n" +
        "• Which sunflower seeds should I choose?\n" +
        "• Show my maintenance tasks.\n" +
        "• Analyze my saved cultivation records.\n\n" +

        "I am designed specifically for sunflower cultivation."

    );

}

// CONVERSATION STATISTICS

function updateStatistics() {

    get("totalMessages").textContent =
        messages.length;

    get("totalQuestions").textContent =

        messages.filter(
            item => item.role === "user"
        ).length;

    get("totalTopics").textContent =
        topics.length;

    get("totalRecords").textContent =

        Object.values(modules).reduce(

            function(total, module) {

                return total +
                    readArray(module.key).length;

            }, 0

        );

}

// CHAT MESSAGE INTERFACE

function createMessage(role, text, links = []) {

    return {

        role: role,
        text: text,
        links: links,
        time: new Date().toISOString()

    };

}

function saveChat() {

    if (messages.length > 200) {

        messages = messages.slice(-200);

    }

    writeStorage(chatKey, messages);

    updateStatistics();

}

function renderMessage(message) {

    const row = document.createElement("div");

    const role = message.role === "user"
        ? "user"
        : "bot";

    row.className = "chat-message " + role;

    const avatar = document.createElement("div");

    avatar.className = "chat-avatar";

    avatar.textContent = role === "user"
        ? "👤"
        : "🤖";

    const content = document.createElement("div");

    content.className = "chat-message-content";

    const bubble = document.createElement("div");

    bubble.className = "chat-bubble";

    bubble.textContent = message.text;

    content.appendChild(bubble);

    if (role === "bot" &&
        Array.isArray(message.links)) {

        const addedFiles = new Set();

        message.links.forEach(function(moduleName) {

            const module = modules[moduleName];

            if (!module ||
                addedFiles.has(module.file)) {

                return;

            }

            addedFiles.add(module.file);

            const link = document.createElement("a");

            link.className = "chat-module-link";

            link.href = module.file;

            link.textContent =

                module.icon + " Open " +

                module.name + " →";

            content.appendChild(link);

        });

    }

    const time = document.createElement("div");

    time.className = "chat-message-time";

    const date = new Date(message.time);

    time.textContent =

        Number.isNaN(date.getTime())

            ? ""

            : date.toLocaleTimeString([], {

                hour: "2-digit",
                minute: "2-digit"

            });

    content.appendChild(time);

    if (role === "user") {

        row.append(content, avatar);

    } else {

        row.append(avatar, content);

    }

    get("chatMessages").appendChild(row);

}

function scrollToBottom() {

    const chat = get("chatMessages");

    chat.scrollTop = chat.scrollHeight;

}

function renderChat() {

    get("chatMessages").replaceChildren();

    messages.forEach(renderMessage);

    updateStatistics();

    scrollToBottom();

}

function showTyping() {

    const row = document.createElement("div");

    row.className = "chat-message bot";

    row.id = "typingIndicator";

    const avatar = document.createElement("div");

    avatar.className = "chat-avatar";

    avatar.textContent = "🤖";

    const bubble = document.createElement("div");

    bubble.className = "chat-bubble";

    const typing = document.createElement("div");

    typing.className = "chat-typing";

    typing.setAttribute(
        "aria-label",
        "Preparing response"
    );

    for (let i = 0; i < 3; i++) {

        typing.appendChild(
            document.createElement("span")
        );

    }

    bubble.appendChild(typing);

    row.append(avatar, bubble);

    get("chatMessages").appendChild(row);

    scrollToBottom();

}

function removeTyping() {

    const indicator = get("typingIndicator");

    if (indicator) {

        indicator.remove();

    }

}

function setBusy(value) {

    busy = value;

    get("sendButton").disabled = value;

    get("assistantStatus").textContent = value

        ? "● Preparing response..."

        : "● Ready to assist";

    document.querySelectorAll(

        ".chat-topic, .chat-suggestion"

    ).forEach(function(button) {

        button.disabled = value;

    });

}

function sendMessage(text) {

    text = String(text || "").trim();

    if (!text || busy) return;

    if (text.length > 1000) {

        notify(

            "Message Too Long",

            "Please limit your question to 1000 characters.",

            "warning"

        );

        return;

    }

    messages.push(
        createMessage("user", text)
    );

    saveChat();

    renderChat();

    get("messageInput").value = "";

    setBusy(true);

    showTyping();

    pendingReply = setTimeout(function() {

        removeTyping();

        try {

            const reply = generateResponse(text);

            messages.push(

                createMessage(

                    "bot",

                    reply.text,

                    reply.links

                )

            );

        } catch {

            messages.push(

                createMessage(

                    "bot",

                    "I could not process that question. " +

                    "Please try a specific cultivation topic."

                )

            );

        }

        saveChat();

        renderChat();

        setBusy(false);

        pendingReply = null;

    }, 700);

}

// CONVERSATION MANAGEMENT

async function resetConversation() {

    const confirmed = await confirmAction(

        "Reset Conversation?",

        "Your current saved conversation will be removed. " +

        "Download it first if you want to keep a copy."

    );

    if (!confirmed) return;

    if (pendingReply !== null) {

        clearTimeout(pendingReply);

        pendingReply = null;

    }

    setBusy(false);

    messages = [

        createMessage("bot", welcomeMessage)

    ];

    saveChat();

    renderChat();

    get("messageInput").value = "";

}

function exportConversation() {

    const content =

        "SMART SUNFLOWER CHAT ASSISTANT\n" +

        "Rule-based assistant conversation\n" +

        "Exported: " + new Date().toLocaleString() +

        "\n\n" +

        messages.map(function(message) {

            const date = new Date(message.time);

            return (

                message.role === "user"

                    ? "USER"

                    : "SUNFLOWER ASSISTANT"

            ) +

            "\nTime: " +

            (Number.isNaN(date.getTime())

                ? "Not recorded"

                : date.toLocaleString()) +

            "\n\n" + message.text +

            "\n\n-------------------------\n\n";

        }).join("");

    const blob = new Blob(

        [content],

        {type: "text/plain;charset=utf-8"}

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "sunflower-conversation.txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);

}

// KNOWLEDGE TOPICS

function renderTopics() {

    const list = get("topicList");

    list.replaceChildren();

    topics.forEach(function(topic) {

        const button = document.createElement("button");

        button.type = "button";

        button.className = "chat-btn chat-topic";

        button.textContent = topic[0];

        button.addEventListener("click", function() {

            sendMessage(topic[1]);

        });

        list.appendChild(button);

    });

}

function renderSuggestions() {

    const list = get("suggestionList");

    list.replaceChildren();

    suggestions.forEach(function(question) {

        const button = document.createElement("button");

        button.type = "button";

        button.className = "chat-btn chat-suggestion";

        button.textContent = question;

        button.addEventListener("click", function() {

            sendMessage(question);

        });

        list.appendChild(button);

    });

}

// CONNECTED SYSTEM DATA

function renderContext() {

    const list = get("contextList");

    list.replaceChildren();

    Object.values(modules).forEach(function(module) {

        const row = document.createElement("div");

        row.className = "chat-context-row";

        const title = document.createElement("span");

        title.textContent =

            module.icon + " " + module.label;

        const count = document.createElement("span");

        count.className = "chat-context-count";

        count.textContent =

            readArray(module.key).length;

        row.append(title, count);

        list.appendChild(row);

    });

    updateStatistics();

}

// EVENT LISTENERS

get("chatForm").addEventListener(

    "submit", function(event) {

        event.preventDefault();

        sendMessage(
            get("messageInput").value
        );

    }

);

get("messageInput").addEventListener(

    "keydown", function(event) {

        if (event.key === "Enter" &&

            !event.shiftKey &&

            !event.isComposing) {

            event.preventDefault();

            sendMessage(this.value);

        }

    }

);

get("newChat").addEventListener(

    "click", resetConversation

);

get("clearChat").addEventListener(

    "click", resetConversation

);

get("exportChat").addEventListener(

    "click", exportConversation

);

get("refreshContext").addEventListener(

    "click", function() {

        renderContext();

        notify(

            "System Data Refreshed",

            "Available saved record counts have been updated.",

            "success"

        );

    }

);
get("useContext").addEventListener(

    "change", function() {

        const saved = saveContextPreference(
            this.checked
        );

        if (!saved) {

            this.checked = readContextPreference();

        }

    }

);
window.addEventListener(

    "storage", function(event) {

        const keys = Object.values(modules)
            .map(module => module.key);

        if (
            keys.includes(event.key) ||
            event.key === null
        ) {

            renderContext();

        }

        if (
            event.key === contextPreferenceKey ||
            event.key === null
        ) {

            get("useContext").checked =
                readContextPreference();

        }

    }

);
document.addEventListener(

    "visibilitychange", function() {

        if (!document.hidden) {

            get("useContext").checked =
                readContextPreference();

            renderContext();

        }

    }

);

// INITIALIZE ASSISTANT

get("useContext").checked =

    readContextPreference();

messages = readArray(chatKey)

    .filter(function(message) {

        return ["user", "bot"].includes(message.role) &&

            typeof message.text === "string";

    })

    .slice(-200);

if (!messages.length) {

    messages = [

        createMessage("bot", welcomeMessage)

    ];

    saveChat();

}

renderTopics();

renderSuggestions();

renderContext();

renderChat();

})();
