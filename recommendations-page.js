

(function () {

"use strict";

// STORAGE KEYS

const keys = {

    history: "sunflowerCareHistory",
    tasks: "sunflowerCareTasks",
    plans: "sunflowerPlantingPlans",
    activePlan: "sunflowerActivePlantingPlanId",
    schedules: "sunflowerWateringSchedules",
    maintenance: "sunflowerMaintenanceTasks",
    reminders: "sunflowerReminders",
    settings: "sunflowerSettings"

};

const sources = {

    seed: {
        name: "Smart Seed Selection",
        key: "sunflowerSeedHistory",
        file: "seed-selection.html",
        icon: "🌱"
    },

    planting: {
        name: "Smart Planting Planner",
        key: "sunflowerPlantingPlans",
        file: "planting-planner.html",
        icon: "📐"
    },

    sunlight: {
        name: "Sunlight Advisor",
        key: "sunflowerSunlightHistory",
        file: "sunlight.html",
        icon: "☀️"
    },

    disease: {
        name: "Pest & Disease Control",
        key: "sunflowerDiseaseHistory",
        file: "pest-disease.html",
        icon: "🛡️"
    },

    soil: {
        name: "Soil Assessment",
        key: "sunflowerSoilHistory",
        file: "fertilizer-soil.html",
        icon: "🪴"
    },

    fertilizer: {
        name: "Fertilizer Assessment",
        key: "sunflowerFertilizerHistory",
        file: "fertilizer-soil.html",
        icon: "🧪"
    },

    weather: {
        name: "Weather & Risk Advisory",
        key: "sunflowerWeatherHistory",
        file: "weather.html",
        icon: "🌦️"
    },

    watering: {
        name: "Watering & Maintenance",
        key: "sunflowerWateringAssessments",
        file: "watering.html",
        icon: "💧"
    },

    harvest: {
        name: "Harvest Assessment",
        key: "sunflowerHarvestHistory",
        file: "harvest.html",
        icon: "🌻"
    }

};

let recommendations = [];
let currentAnalysis = null;
let importedPlan = null;
let maintenanceTransfer = null;

const get = id => document.getElementById(id);

// GENERAL UTILITIES

function readArray(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(data)

            ? data.filter(item =>
                item && typeof item === "object")

            : [];

    } catch {

        return [];

    }

}

function readObject(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "{}"
        );

        return data &&
            typeof data === "object" &&
            !Array.isArray(data)
            ? data : {};

    } catch {

        return {};

    }

}

function saveArray(key, data) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(data)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Your records could not be saved.",
            "error"
        );

        return false;

    }

}

function uniqueId() {

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);

}

function notify(title, message, icon = "success") {

    if (typeof Swal !== "undefined") {

        return Swal.fire({

            title,
            text: message,
            icon,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"

        });

    }

    alert(title + "\n" + message);

    return Promise.resolve();

}

async function confirmAction(message) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({

            title: "Confirm Action",
            text: message,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Confirm",
            confirmButtonColor: "#ca8a04",
            background: "#1e293b",
            color: "#ffffff"

        });

        return result.isConfirmed;

    }

    return confirm(message);

}

function textValue(value, fallback = "Not recorded") {

    return value === undefined ||
        value === null ||
        value === ""

        ? fallback

        : String(value);

}

function numericValue(value) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) return NaN;

    return Number(value);

}

function normalize(value) {

    return String(value ?? "")
        .trim()
        .toLowerCase();

}

function field(id) {

    return get(id).value.trim();

}

function formatNumber(value) {

    const number = numericValue(value);

    return Number.isFinite(number)

        ? number.toLocaleString("en-MY", {
            maximumFractionDigits: 2
        })

        : "--";

}

function localDate(date = new Date()) {

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1)
            .padStart(2, "0") + "-" +
        String(date.getDate())
            .padStart(2, "0");

}

function localTime(date = new Date()) {

    return String(date.getHours())
        .padStart(2, "0") + ":" +
        String(date.getMinutes())
            .padStart(2, "0");

}

function recordDate(record) {

    return record.createdAt ||
        record.savedAt ||
        record.date ||
        record.weatherTime ||
        "";

}

function matchesSearch(record, query) {

    return !query ||
        normalize(JSON.stringify(record))
            .includes(normalize(query));

}

function element(tag, text, className) {

    const item = document.createElement(tag);

    if (text !== undefined) {

        item.textContent = text;

    }

    if (className) {

        item.className = className;

    }

    return item;

}

function makeButton(label, style, callback) {

    const button = element(
        "button",
        label,
        style
    );

    button.type = "button";

    button.addEventListener("click", callback);

    return button;

}

function makeLink(label, href, style = "") {

    const link = element(
        "a",
        label,
        "module-button " + style
    );

    link.href = href;

    return link;

}

function createEmpty(message) {

    return element("div", message, "empty");

}

// PLANTING PLAN CONNECTION

function planArea(plan) {

    return String(
        plan.areaName ||
        plan.planName ||
        ""
    ).trim();

}

function availablePlans() {

    return readArray(keys.plans).filter(plan =>

        plan.id != null &&
        planArea(plan)

    );

}

function selectedPlan() {

    return availablePlans().find(plan =>

        String(plan.id) === field("planSelect")

    ) || null;

}

function planSnapshot(plan) {

    return {

        id: String(plan.id),
        planName: plan.planName || "Planting Plan",
        areaName: planArea(plan),
        variety: plan.variety || "",
        varietyId: plan.varietyId || "",
        usableArea: plan.usableArea ?? null,
        capacity: plan.capacity ?? null,
        plantingDate: plan.plantingDate || "",
        importedAt: new Date().toISOString()

    };

}

function refreshPlans() {

    const select = get("planSelect");

    const previous = select.value;

    const plans = availablePlans();

    let activeId = "";

    try {

        activeId =
            localStorage.getItem(keys.activePlan) || "";

    } catch {}

    select.replaceChildren();

    const placeholder = element(
        "option",
        "No planting plan selected"
    );

    placeholder.value = "";

    select.appendChild(placeholder);

    plans.forEach(plan => {

        const option = element(

            "option",

            textValue(plan.planName) +
            " — " + planArea(plan)

        );

        option.value = String(plan.id);

        select.appendChild(option);

    });

    if (plans.some(plan =>
        String(plan.id) === previous)) {

        select.value = previous;

    } else if (plans.some(plan =>
        String(plan.id) === activeId)) {

        select.value = activeId;

    }

    if (
        importedPlan &&
        !plans.some(plan =>
            String(plan.id) === importedPlan.id)
    ) {

        importedPlan = null;

        get("analysisMode").value = "all";

        get("planConnectionStatus").textContent =
            "The previously imported plan is no longer available.";

        resetAnalysis();

    }

    renderPlan();

}

function renderPlan() {

    const plan = selectedPlan();

    get("importPlan").disabled = !plan;

    get("planVariety").textContent = plan

        ? textValue(plan.variety, "Unknown")

        : "--";

    get("planNameDisplay").textContent = plan

        ? textValue(plan.planName)

        : "No plan selected";

    get("planAreaDisplay").textContent = plan

        ? formatNumber(plan.usableArea) + " m²"

        : "-- m²";

    get("planLocation").textContent = plan

        ? planArea(plan)

        : "No planting area selected";

    get("planCapacity").textContent = plan

        ? formatNumber(plan.capacity)

        : "--";

    get("planDateDisplay").textContent = plan

        ? "Planting date: " +
            textValue(plan.plantingDate)

        : "No planting date recorded";

}

get("planSelect").addEventListener(
    "change",
    renderPlan
);

get("importPlan").addEventListener(
    "click",
    async function () {

        const plan = selectedPlan();

        if (!plan) return;

        if (!await confirmAction(

            "Connect care recommendations to " +
            planArea(plan) + " using " +
            textValue(plan.planName) + "?"

        )) return;

        const current = selectedPlan();

        if (
            !current ||
            JSON.stringify(current) !== JSON.stringify(plan)
        ) {

            return notify(
                "Plan Changed",
                "Select and import the plan again.",
                "warning"
            );

        }

        importedPlan = planSnapshot(current);

        get("careName").value =
            (importedPlan.planName + " Care Plan")
                .slice(0, 100);

        get("careArea").value =
            importedPlan.areaName;

        get("customTaskArea").value =
            importedPlan.areaName;

        get("analysisMode").value = "plan";

        try {

            localStorage.setItem(
                keys.activePlan,
                importedPlan.id
            );

        } catch {}

        get("planConnectionStatus").textContent =

            "Connected plan: " +
            importedPlan.planName +
            "\nPlanting area: " +
            importedPlan.areaName +
            "\nVariety: " +
            importedPlan.variety +
            "\nImported: " +
            new Date().toLocaleString();

        updateAnalysisMode();
        resetAnalysis();
        renderSources();
        renderMaintenanceOverview();

        notify(
            "Planting Plan Connected",
            "Matching cultivation records will be used in the next analysis."
        );

    }
);

get("disconnectPlan").addEventListener(
    "click",
    function () {

        importedPlan = null;

        get("planSelect").value = "";
        get("analysisMode").value = "all";
        get("careArea").value = "";

        get("planConnectionStatus").textContent =
            "Planting plan disconnected.";

        renderPlan();
        updateAnalysisMode();
        resetAnalysis();
        renderSources();
        renderMaintenanceOverview();

    }
);

// ANALYSIS SCOPE

function currentScope() {

    const mode = field("analysisMode");

    if (mode === "plan") {

        return {

            mode,
            area: importedPlan
                ? importedPlan.areaName
                : "",

            plan: importedPlan
                ? {...importedPlan}
                : null

        };

    }

    return {

        mode,

        area: mode === "area"
            ? field("careArea")
            : "",

        plan: null

    };

}

function updateAnalysisMode() {

    const scope = currentScope();

    get("areaField").hidden =
        scope.mode !== "area";

    get("careArea").required =
        scope.mode === "area";

    if (scope.mode === "plan") {

        get("analysisModeInfo").textContent =
            scope.plan

                ? "Connected plan analysis: " +
                  scope.plan.planName +
                  ". Records linked to this plan or matching its area will be considered."

                : "Import a planting plan before generating this analysis.";

    } else if (scope.mode === "area") {

        get("analysisModeInfo").textContent =

            "Only records with a matching planting area " +
            "will be considered. Records explicitly linked " +
            "to other areas are excluded.";

    } else {

        get("analysisModeInfo").textContent =

            "General overview uses the latest saved " +
            "record from each module. Records may " +
            "belong to different planting areas.";

    }

}

function recordPlanId(record, category) {

    if (category === "planting") {

        return record.id != null
            ? String(record.id)
            : "";

    }

    return String(

        record.plantingPlanId ||
        record.planId ||
        record.planContext?.id ||
        record.plantingPlan?.id ||
        ""

    );

}

function recordAreas(record, category) {

    const values = [

        record.areaName,
        record.plantingAreaName,
        record.planContext?.areaName,
        record.plantingPlanName,
        record.planContext?.planName

    ];

    if (typeof record.area === "string") {

        values.push(record.area);

    }

    if (category === "planting") {

        values.push(record.planName);

    }

    if (category === "sunlight") {

        values.push(record.location);

    }

    if (category === "harvest") {

        values.push(record.batchName);

    }

    if (category === "weather") {

        values.push(record.location);

    }

    return values.filter(value =>

        typeof value === "string" &&
        value.trim()

    );

}

function matchesScope(record, category, scope) {

    if (scope.mode === "all") return true;

    if (!scope.area) return false;

    const linkedId =
        recordPlanId(record, category);

    if (scope.mode === "plan" && scope.plan) {

        if (linkedId) {

            return linkedId === scope.plan.id;

        }

    }

    const acceptedAreas = [

        normalize(scope.area)

    ];

    if (scope.plan) {

        acceptedAreas.push(
            normalize(scope.plan.planName)
        );

    }

    return recordAreas(record, category)
        .some(area =>
            acceptedAreas.includes(normalize(area)));

}

function matchingRecords(category, scope) {

    return readArray(sources[category].key)

        .filter(record =>
            matchesScope(record, category, scope));

}

function latestRecord(category, scope) {

    return matchingRecords(category, scope)[0]
        || null;

}

function displayArea(record, category) {

    if (!record) return "Not recorded";

    return textValue(

        recordAreas(record, category)[0] ||
        record.location ||
        record.batchName ||
        record.name

    );

}

// CONNECTED SOURCE DISPLAY

function renderSources() {

    const list = get("sourceList");

    const scope = currentScope();

    list.replaceChildren();

    Object.entries(sources).forEach(
        ([category, source]) => {

            const total =
                readArray(source.key).length;

            const matching =
                matchingRecords(category, scope).length;

            const row = element(
                "div",
                undefined,
                "source-row"
            );

            const title = element(

                "a",

                source.icon + " " + source.name

            );

            title.href = source.file;
            title.style.color = "#cbd5e1";
            title.style.textDecoration = "none";

            const count = element(

                "span",

                scope.mode === "all"

                    ? total + " records"

                    : matching + " / " + total + " matching",

                "source-count"

            );

            row.append(title, count);

            list.appendChild(row);

        }
    );

}

function renderMaintenanceOverview() {

    const scope = currentScope();

    const schedules = readArray(keys.schedules)

        .filter(item =>

            !item.completed &&
            matchesScope(item, "watering", scope)

        );

    const tasks = readArray(keys.maintenance)

        .filter(item =>

            !item.completed &&
            matchesScope(item, "watering", scope)

        );

    const overdue = [...schedules, ...tasks]

        .filter(item =>

            new Date(item.dueAt).getTime() < Date.now()

        );

    get("pendingWatering").textContent =
        schedules.length;

    get("pendingMaintenance").textContent =
        tasks.length;

    get("overdueActivities").textContent =
        overdue.length;

}

// RECOMMENDATION ENGINE

function riskPriority(value) {

    const risk = normalize(value);

    if (risk.includes("high")) return "high";

    if (/medium|moderate/.test(risk)) return "medium";

    if (risk.includes("low")) return "low";

    return "info";

}

function addRecommendation(
    category,
    priority,
    title,
    message,
    action,
    record,
    scope
) {

    recommendations.push({

        id: uniqueId(),

        category,
        priority,
        title,
        message,
        action,

        sourceDate: record

            ? textValue(recordDate(record))

            : "No matching assessment saved",

        sourceRecordId: record?.id ?? null,

        area: record

            ? displayArea(record, category)

            : textValue(scope.area),

        planId: scope.plan?.id ||

            (record
                ? recordPlanId(record, category)
                : null) ||

            null,

        planContext: scope.plan
            ? {...scope.plan}
            : null

    });

}

function analyzeCategory(category, scope) {

    const record = latestRecord(category, scope);

    const add = (
        priority,
        title,
        message,
        action
    ) => addRecommendation(

        category,
        priority,
        title,
        message,
        action,
        record,
        scope

    );

    if (!record) {

        add(

            "info",

            "Assessment Required",

            "No matching saved record is available for " +
            sources[category].name + ".",

            "Complete and save a relevant assessment " +
            "in the connected module."

        );

        return;

    }

    const risk = normalize(
        record.risk || record.status
    );

    switch (category) {

        case "seed": {

            const score =
                numericValue(record.score);

            if (
                !Number.isFinite(score) ||
                score < 0 ||
                score > 100
            ) {

                add(

                    "info",

                    "Verify Seed Selection",

                    "A valid seed suitability score is unavailable.",

                    "Review the selected variety and complete a new seed assessment."

                );

                break;

            }

            const priority =
                score < 50 ? "high" :
                score < 75 ? "medium" : "low";

            add(

                priority,

                score < 75

                    ? "Review Seed Suitability"

                    : "Maintain Suitable Seed Selection",

                "Recommended variety: " +
                textValue(record.variety || record.name) +
                ". Suitability score: " +
                score + "%.",

                score < 75

                    ? "Review available space, sunlight, cultivation purpose and seed supplier instructions."

                    : "Confirm seed availability and supplier planting instructions before cultivation."

            );

            break;

        }

        case "planting": {

            const capacity =
                numericValue(record.capacity);

            const seeds =
                numericValue(record.seedsNeeded);

            if (
                !Number.isFinite(capacity) ||
                capacity < 1 ||
                !Number.isFinite(seeds) ||
                seeds < 1
            ) {

                add(

                    "info",

                    "Review Planting Calculation",

                    "The saved planting capacity or seed requirement is incomplete.",

                    "Review planting area, spacing and germination assumptions."

                );

                break;

            }

            const compatibility =
                numericValue(record.compatibilityScore);

            const priority =
                Number.isFinite(compatibility) &&
                compatibility < 60

                    ? "medium"

                    : "low";

            add(

                priority,

                "Review Planting Preparation",

                "Planned variety: " +
                textValue(record.variety) +
                ". Estimated capacity: " +
                formatNumber(capacity) +
                " plants. Estimated seeds required: " +
                formatNumber(seeds) + ".",

                "Confirm actual planting space, seed supply, " +
                "row spacing and cultivation resources. " +
                "Planned capacity is not an actual plant count."

            );

            break;

        }

        case "sunlight": {

            const hours =
                numericValue(record.hours);

            if (
                !Number.isFinite(hours) ||
                hours < 0 ||
                hours > 24
            ) {

                add(

                    "info",

                    "Verify Sunlight Record",

                    "The saved sunlight duration is invalid.",

                    "Complete a new sunlight assessment."

                );

            } else if (
                hours < 4 ||
                risk.includes("high")
            ) {

                add(

                    "high",

                    "Improve Sunlight Exposure",

                    "Recorded direct sunlight: " +
                    hours + " hours daily.",

                    "Inspect shading and identify a more suitable planting area."

                );

            } else if (
                hours < 6 ||
                /medium|moderate/.test(risk)
            ) {

                add(

                    "medium",

                    "Review Sunlight Availability",

                    "Recorded sunlight may be below the preferred range.",

                    "Observe direct sunlight throughout the day and reduce avoidable shading."

                );

            } else {

                add(

                    "low",

                    "Maintain Sunlight Conditions",

                    "Recorded sunlight is within the general suitable range.",

                    "Continue checking sunlight as seasonal conditions change."

                );

            }

            break;

        }

        case "disease": {

            add(

                riskPriority(risk),

                "Review Plant Health Assessment",

                "Possible condition: " +
                textValue(record.diagnosis) +
                ". Recorded risk: " +
                textValue(record.risk) + ".",

                textValue(

                    record.treatment,

                    "Inspect affected plants and verify symptoms before treatment."

                ) +

                " Confirm the cause before selecting treatment."

            );

            break;

        }

        case "soil": {

            const score =
                numericValue(record.score);

            if (
                !Number.isFinite(score) ||
                score < 0 ||
                score > 100
            ) {

                add(

                    "info",

                    "Soil Assessment Incomplete",

                    "A valid soil suitability score is unavailable.",

                    "Complete a new soil assessment."

                );

                break;

            }

            add(

                score < 60 ? "high" :
                score < 80 ? "medium" : "low",

                score < 80

                    ? "Improve Soil Conditions"

                    : "Maintain Soil Quality",

                "Saved suitability score: " +
                score + "%. Soil pH: " +
                textValue(record.ph) +
                ". Drainage: " +
                textValue(record.drainage) + ".",

                textValue(

                    record.advice,

                    "Review drainage and measured soil conditions."

                )

            );

            break;

        }

        case "fertilizer": {

            const planned =
                numericValue(record.plannedRate);

            const label =
                numericValue(record.labelRate);

            if (
                !Number.isFinite(planned) ||
                !Number.isFinite(label) ||
                planned < 0 ||
                label <= 0
            ) {

                add(

                    "info",

                    "Verify Fertilizer Rates",

                    "Saved fertilizer rates are incomplete.",

                    "Check the product label and repeat the calculation."

                );

                break;

            }

            const excessive = planned > label;

            add(

                excessive ? "high" : "low",

                excessive

                    ? "Reduce Excessive Fertilizer Application"

                    : "Review Fertilizer Application",

                "Planned rate: " +
                planned + " g/m². Entered label rate: " +
                label + " g/m².",

                excessive

                    ? "Do not apply the excessive planned quantity. Recalculate using verified product instructions."

                    : "Confirm product instructions and actual soil nutrient requirements before application."

            );

            break;

        }

        case "weather": {

            add(

                riskPriority(record.status),

                "Review Current Weather Conditions",

                "Saved weather risk: " +
                textValue(record.status) +
                ". Forecast location: " +
                textValue(record.location) +
                ". Weather valid at: " +
                textValue(record.weatherTime) + ".",

                textValue(

                    record.protectionAdvice,

                    "Review weather protection requirements."

                ) +

                " Refresh the forecast, verify its location " +
                "and check official weather warnings."

            );

            break;

        }

        case "watering": {

            const priority =
                riskPriority(record.risk);

            add(

                priority,

                priority === "high"

                    ? "Inspect Watering and Drainage Risks"

                    : "Review Irrigation Requirements",

                "Saved soil condition: " +
                textValue(record.soil) +
                ". Watering status: " +
                textValue(record.status) +
                ". Recorded risk: " +
                textValue(record.risk) + ".",

                textValue(

                    record.advice,

                    "Inspect current root-zone moisture before irrigation."

                ) +

                " Verify current soil conditions before acting."

            );

            break;

        }

        case "harvest": {

            const status =
                normalize(record.status);

            let priority = "info";

            let title =
                "Review Harvest Readiness";

            if (status.includes("warning")) {

                priority = "high";

                title = "Inspect Harvest Quality";

            } else if (

                status.includes("inspection") ||
                status.includes("approaching") ||
                status === "likely ready for harvest"

            ) {

                priority = "medium";

                title = "Prepare Harvest Activities";

            } else if (

                status === "not ready for harvest"

            ) {

                priority = "low";

                title = "Continue Maturity Assessment";

            }

            add(

                priority,

                title,

                "Saved harvest status: " +
                textValue(record.status) +
                ". Readiness score: " +
                textValue(record.score) + "%.",

                textValue(

                    record.advice,

                    "Inspect representative flower heads and verify seed maturity."

                )

            );

            break;

        }

    }

}

// ANALYSIS GENERATION

get("analysisForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const name = field("careName");

        const scope = currentScope();

        const focus = field("focus");

        if (!name) {

            return notify(

                "Care Plan Required",

                "Enter a care plan name.",

                "warning"

            );

        }

        if (
            scope.mode === "area" &&
            !scope.area
        ) {

            return notify(

                "Planting Area Required",

                "Enter the planting area name.",

                "warning"

            );

        }

        if (
            scope.mode === "plan" &&
            !scope.plan
        ) {

            return notify(

                "Planting Plan Required",

                "Import a saved planting plan first.",

                "warning"

            );

        }

        if (scope.plan) {

            const currentPlan =
                availablePlans().find(plan =>

                    String(plan.id) === scope.plan.id

                );

            if (
                !currentPlan ||
                planArea(currentPlan) !== scope.plan.areaName ||
                currentPlan.variety !== scope.plan.variety ||
                currentPlan.usableArea !== scope.plan.usableArea ||
                currentPlan.capacity !== scope.plan.capacity
            ) {

                return notify(

                    "Plan Updated",

                    "Import the latest planting plan again before analysis.",

                    "warning"

                );

            }

        }

        recommendations = [];

        const categories = focus === "all"

            ? Object.keys(sources)

            : [focus];

        categories.forEach(category =>

            analyzeCategory(category, scope)

        );

        const priorityOrder = {

            high: 0,
            medium: 1,
            info: 2,
            low: 3

        };

        recommendations.sort((a, b) =>

            priorityOrder[a.priority] -
            priorityOrder[b.priority]

        );

        currentAnalysis = {

            id: uniqueId(),

            name,
            focus,

            notes: field("careNotes"),

            mode: scope.mode,

            areaName: scope.area,

            planId: scope.plan?.id || null,

            planContext: scope.plan,

            recommendations: recommendations.slice(),

            date: new Date().toLocaleString(),

            createdAt: new Date().toISOString()

        };

        get("priorityFilter").value = "all";
        get("categoryFilter").value = "all";
        get("recommendationSearch").value = "";

        get("analysisStatus").textContent =

            name + " — " +
            recommendations.length +
            " recommendations generated." +

            (scope.area
                ? " Area: " + scope.area + "."
                : " General system overview.") +

            " Verify source dates and current conditions.";

        get("saveAnalysis").disabled = false;

        get("exportAnalysis").disabled = false;

        get("addPriorityTasks").disabled =

            !recommendations.some(item =>

                item.priority === "high" ||
                item.priority === "medium"

            );

        renderRecommendations();
        renderSources();
        renderMaintenanceOverview();
        updateStats();

        notify(

            "Analysis Completed",

            "Your connected care recommendations are ready."

        );

    }
);

function resetAnalysis() {

    currentAnalysis = null;

    recommendations = [];

    get("analysisStatus").textContent =
        "Generate an analysis to view your care recommendations.";

    get("saveAnalysis").disabled = true;

    get("exportAnalysis").disabled = true;

    get("addPriorityTasks").disabled = true;

    get("priorityFilter").value = "all";

    get("categoryFilter").value = "all";

    renderRecommendations();

    updateStats();

}

get("resetAnalysis").addEventListener(
    "click",
    function () {

        get("analysisForm").reset();

        if (importedPlan) {

            get("analysisMode").value = "plan";

            get("careArea").value =
                importedPlan.areaName;

        }

        updateAnalysisMode();
        resetAnalysis();
        renderSources();
        renderMaintenanceOverview();

    }
);

get("analysisForm").addEventListener(
    "input",
    function () {

        if (currentAnalysis) {

            resetAnalysis();

        }

        updateAnalysisMode();
        renderSources();
        renderMaintenanceOverview();

    }
);

// RECOMMENDATION DISPLAY

function taskSource(item) {

    return [

        item.category,
        item.title,
        item.area,
        item.sourceDate,
        item.action

    ].join("|");

}

function renderRecommendations() {

    const list = get("recommendationList");

    list.replaceChildren();

    const priority = field("priorityFilter");

    const category = field("categoryFilter");

    const query = field("recommendationSearch");

    const filtered = recommendations.filter(item =>

        (
            priority === "all" ||
            item.priority === priority
        ) &&

        (
            category === "all" ||
            item.category === category
        ) &&

        matchesSearch(item, query)

    );

    if (!filtered.length) {

        list.appendChild(

            createEmpty(
                "No recommendations to display."
            )

        );

        return;

    }

    filtered.forEach(item => {

        const source = sources[item.category];

        const card = element(

            "article",

            undefined,

            "recommendation " + item.priority

        );

        const badge = element(

            "span",

            item.priority === "info"

                ? "INFORMATION REQUIRED"

                : item.priority.toUpperCase() +
                    " PRIORITY",

            "priority " + item.priority

        );

        const title = element(

            "h3",

            source.icon + " " + item.title

        );

        const message = element(
            "p",
            item.message
        );

        const action = element(

            "div",

            "Recommended Action: " + item.action,

            "info-box"

        );

        const details = element(

            "p",

            "Source: " + source.name +
            " | Area / Record: " + item.area +
            " | Recorded: " + item.sourceDate,

            "small"

        );

        const buttons = element(
            "div",
            undefined,
            "button-row"
        );

        buttons.appendChild(

            makeLink(
                "Open Module →",
                source.file
            )

        );

        buttons.appendChild(

            makeButton(

                "+ Add to Checklist",

                "secondary",

                () => {

                    const result =
                        addRecommendationTask(item);

                    notify(

                        result ? "Task Added" : "Task Not Added",

                        result

                            ? "The action has been added to your checklist."

                            : "The action may already exist or could not be saved.",

                        result ? "success" : "info"

                    );

                }

            )

        );

        buttons.appendChild(

            makeButton(

                "Create Maintenance Task",

                "success",

                () => openMaintenanceDialog({

                    title: item.title,
                    action: item.action,
                    area: item.area,
                    category: item.category,
                    priority: item.priority,
                    planId: item.planId,
                    planContext: item.planContext,
                    sourceId: taskSource(item)

                })

            )

        );

        card.append(
            badge,
            title,
            message,
            action,
            details,
            buttons
        );

        list.appendChild(card);

    });

}

[
    "priorityFilter",
    "categoryFilter",
    "recommendationSearch"
].forEach(id =>

    get(id).addEventListener(
        "input",
        renderRecommendations
    )

);

// SAVE CARE ANALYSIS

get("saveAnalysis").addEventListener(
    "click",
    function () {

        if (!currentAnalysis) return;

        const history = readArray(keys.history);

        if (history.some(item =>

            item.id === currentAnalysis.id

        )) {

            return notify(

                "Already Saved",

                "This care plan is already saved.",

                "info"

            );

        }

        history.unshift(currentAnalysis);

        if (!saveArray(keys.history, history)) return;

        get("saveAnalysis").disabled = true;

        renderHistory();

        notify(

            "Care Plan Saved",

            "Your connected recommendations have been saved."

        );

    }
);

// CARE ACTION CHECKLIST

function addTask(
    title,
    category,
    sourceId,
    metadata = {}
) {

    const tasks = readArray(keys.tasks);

    if (
        sourceId &&
        tasks.some(task => task.sourceId === sourceId)
    ) return false;

    tasks.unshift({

        id: uniqueId(),

        title,
        category,

        sourceId: sourceId || null,

        completed: false,

        date: new Date().toLocaleString(),

        createdAt: new Date().toISOString(),

        ...metadata

    });

    if (!saveArray(keys.tasks, tasks)) return false;

    renderTasks();

    return true;

}

function addRecommendationTask(item) {

    return addTask(

        item.action,

        item.category,

        taskSource(item),

        {

            recommendationTitle: item.title,

            priority: item.priority,

            area: item.area,

            planId: item.planId || null,

            planContext: item.planContext || null,

            sourceDate: item.sourceDate

        }

    );

}

get("addPriorityTasks").addEventListener(
    "click",
    function () {

        let added = 0;

        recommendations.filter(item =>

            item.priority === "high" ||
            item.priority === "medium"

        ).forEach(item => {

            if (addRecommendationTask(item)) {

                added++;

            }

        });

        notify(

            "Checklist Updated",

            added + " new priority care tasks added.",

            added ? "success" : "info"

        );

    }
);

function updateStats() {

    const tasks = readArray(keys.tasks);

    const completed = tasks.filter(task =>

        task.completed === true

    ).length;

    get("totalRecommendations").textContent =
        recommendations.length;

    get("highCount").textContent =

        recommendations.filter(item =>

            item.priority === "high"

        ).length;

    get("pendingCount").textContent =
        tasks.length - completed;

    get("completedCount").textContent =
        completed;

    const percentage = tasks.length

        ? Math.round(
            completed / tasks.length * 100
        )

        : 0;

    get("progressText").textContent =
        percentage + "% Completed";

    get("taskProgress").style.width =
        percentage + "%";

}

function renderTasks() {

    const list = get("taskList");

    const query = field("taskSearch");

    const filter = field("taskFilter");

    const tasks = readArray(keys.tasks)

        .filter(task =>

            (
                filter === "all" ||

                (
                    filter === "pending" &&
                    !task.completed
                ) ||

                (
                    filter === "completed" &&
                    task.completed
                )
            ) &&

            matchesSearch(task, query)

        );

    list.replaceChildren();

    if (!tasks.length) {

        list.appendChild(

            createEmpty(
                "No matching care tasks."
            )

        );

    }

    const maintenance =
        readArray(keys.maintenance);

    tasks.forEach(task => {

        const row = element(
            "div",
            undefined,
            "task-item"
        );

        const checkbox =
            document.createElement("input");

        checkbox.type = "checkbox";

        checkbox.checked =
            task.completed === true;

        checkbox.setAttribute(

            "aria-label",

            "Mark care task completed"

        );

        const content = element(

            "div",

            undefined,

            "task-content" +

            (task.completed ? " completed" : "")

        );

        const title = element(
            "strong",
            task.title
        );

        const details = element(

            "div",

            "Category: " +
            textValue(task.category, "Custom") +

            " | Area: " +
            textValue(task.area) +

            " | Added: " +
            textValue(task.date),

            "small"

        );

        content.append(title, details);

        const linked = maintenance.find(item =>

            item.id === task.maintenanceTaskId ||

            item.careTaskId === task.id ||

            (
                task.sourceId &&
                item.careSourceId === task.sourceId
            )

        );

        if (linked) {

            content.appendChild(

                element(

                    "p",

                    "Maintenance task: " +

                    (
                        linked.completed
                            ? "Completed"
                            : "Scheduled"
                    ),

                    "small green"

                )

            );

        }

        checkbox.addEventListener(
            "change",
            function () {

                const updated =
                    readArray(keys.tasks);

                const selected = updated.find(item =>

                    item.id === task.id

                );

                if (selected) {

                    selected.completed =
                        checkbox.checked;

                    selected.completedDate =
                        checkbox.checked

                            ? new Date().toLocaleString()

                            : null;

                    selected.completedAt =
                        checkbox.checked

                            ? new Date().toISOString()

                            : null;

                    saveArray(keys.tasks, updated);

                }

                renderTasks();

            }
        );

        const actions = element(
            "div",
            undefined,
            "button-row"
        );

        if (!task.completed && !linked) {

            actions.appendChild(

                makeButton(

                    "Schedule Task",

                    "success",

                    () => openMaintenanceDialog({

                        title:
                            task.recommendationTitle ||
                            task.title,

                        action: task.title,

                        area: task.area || "",

                        category: task.category,

                        priority:
                            task.priority || "medium",

                        planId: task.planId || null,

                        planContext:
                            task.planContext || null,

                        sourceId: task.sourceId,

                        careTaskId: task.id

                    })

                )

            );

        }

        if (linked) {

            actions.appendChild(

                makeLink(

                    "Open Maintenance",

                    "watering.html",

                    "secondary"

                )

            );

        }

        actions.appendChild(

            makeButton(

                "Delete",

                "danger",

                async () => {

                    if (!await confirmAction(

                        "Delete this checklist item? " +
                        "Existing maintenance tasks will remain."

                    )) return;

                    if (saveArray(

                        keys.tasks,

                        readArray(keys.tasks).filter(item =>

                            item.id !== task.id

                        )

                    )) {

                        renderTasks();

                    }

                }

            )

        );

        content.appendChild(actions);

        row.append(checkbox, content);

        list.appendChild(row);

    });

    updateStats();

}

get("taskForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const title = field("taskName");

        const area = field("customTaskArea");

        if (!title) return;

        const planContext =

            importedPlan &&
            normalize(area) ===
                normalize(importedPlan.areaName)

                ? {...importedPlan}

                : null;

        if (addTask(

            title,

            "Custom",

            null,

            {

                area,

                priority: "medium",

                planId: planContext?.id || null,

                planContext

            }

        )) {

            get("taskName").value = "";

            notify(

                "Task Added",

                "Your custom care task has been saved."

            );

        }

    }
);

get("clearCompleted").addEventListener(
    "click",
    async function () {

        if (!await confirmAction(

            "Remove all completed care checklist items?"

        )) return;

        if (saveArray(

            keys.tasks,

            readArray(keys.tasks).filter(task =>

                !task.completed

            )

        )) {

            renderTasks();

        }

    }
);

get("taskSearch").addEventListener(
    "input",
    renderTasks
);

get("taskFilter").addEventListener(
    "change",
    renderTasks
);

// MAINTENANCE TASK INTEGRATION

function openMaintenanceDialog(data) {

    const existing = readArray(keys.maintenance)

        .find(item =>

            (
                data.sourceId &&
                item.careSourceId === data.sourceId
            ) ||

            (
                data.careTaskId &&
                item.careTaskId === data.careTaskId
            )

        );

    if (existing) {

        return notify(

            "Task Already Scheduled",

            "This care action already has a maintenance task.",

            "info"

        );

    }

    maintenanceTransfer = {...data};

    get("maintenanceForm").reset();

    get("maintenanceName").value =

        String(data.title || "Care Maintenance")
            .slice(0, 100);

    get("maintenanceArea").value =

        data.planContext?.areaName ||

        (
            data.area &&
            data.area !== "Not recorded"

                ? String(data.area).slice(0, 100)

                : ""
        );

    get("maintenancePriority").value =

        ["high", "medium", "low"]
            .includes(data.priority)

            ? data.priority

            : "medium";

    get("maintenanceNotes").value =

        String(data.action || "")
            .slice(0, 500);

    const future = new Date(
        Date.now() + 3600000
    );

    get("maintenanceDate").min =
        localDate();

    get("maintenanceDate").value =
        localDate(future);

    get("maintenanceTime").value =
        localTime(future);

    const enabled =
        readObject(keys.settings).reminders !== false;

    get("maintenanceReminder").disabled =
        !enabled;

    get("maintenanceReminder").checked =
        enabled;

    get("maintenanceDialog").showModal();

}

get("cancelMaintenance").addEventListener(
    "click",
    function () {

        get("maintenanceDialog").close();

        maintenanceTransfer = null;

    }
);

get("maintenanceDialog").addEventListener(
    "close",
    function () {

        maintenanceTransfer = null;

    }
);

get("maintenanceForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        if (!maintenanceTransfer) return;

        const transfer = {...maintenanceTransfer};

        const name = field("maintenanceName");

        const area = field("maintenanceArea");

        const priority =
            field("maintenancePriority");

        const notes =
            field("maintenanceNotes");

        const due = new Date(

            field("maintenanceDate") + "T" +
            field("maintenanceTime")

        );

        if (

            !name ||
            !area ||
            Number.isNaN(due.getTime()) ||
            due.getTime() <= Date.now()

        ) {

            alert(
                "Enter a valid task, planting area and future due time."
            );

            return;

        }

        const tasks = readArray(keys.maintenance);

        if (tasks.some(item =>

            (
                transfer.sourceId &&
                item.careSourceId === transfer.sourceId
            ) ||

            (
                transfer.careTaskId &&
                item.careTaskId === transfer.careTaskId
            )

        )) {

            get("maintenanceDialog").close();

            return notify(

                "Already Scheduled",

                "A linked maintenance task already exists.",

                "info"

            );

        }

        const planContext =

            transfer.planContext &&

            normalize(area) ===

                normalize(transfer.planContext.areaName)

                ? transfer.planContext

                : null;

        const reminderEnabled =

            get("maintenanceReminder").checked &&

            readObject(keys.settings).reminders !== false;

        const task = {

            id: uniqueId(),

            name,

            area,

            category: "General Maintenance",

            priority,

            dueAt: due.toISOString(),

            notes,

            completed: false,

            reminderId: null,

            reminderEnabled,

            planId: planContext?.id || null,

            planContext,

            careTaskId: transfer.careTaskId || null,

            careSourceId: transfer.sourceId || null,

            sourceModule: "recommendations.html",

            createdAt: new Date().toISOString()

        };

        tasks.unshift(task);

        if (!saveArray(keys.maintenance, tasks)) return;

        let reminderSaved = true;

        if (reminderEnabled) {

            const reminders =
                readArray(keys.reminders);

            const reminder = {

                id: uniqueId(),

                title: "Maintenance: " + name,

                category: "maintenance",

                priority,

                repeat: "none",

                message:
                    "Area: " + area + ". " + notes,

                dueAt: task.dueAt,

                completed: false,

                sourceId: task.id,

                createdAt: new Date().toISOString()

            };

            reminders.unshift(reminder);

            reminderSaved =
                saveArray(keys.reminders, reminders);

            if (reminderSaved) {

                task.reminderId = reminder.id;

                if (!saveArray(keys.maintenance, tasks)) {

                    reminder.completed = true;

                    saveArray(keys.reminders, reminders);

                    reminderSaved = false;

                }

            }

        }

        const checklist = readArray(keys.tasks);

        const linkedTasks = checklist.filter(item =>

            item.id === transfer.careTaskId ||

            (
                transfer.sourceId &&
                item.sourceId === transfer.sourceId
            )

        );

        linkedTasks.forEach(item => {

            item.maintenanceTaskId = task.id;

        });

        const checklistSaved =

            !linkedTasks.length ||

            saveArray(keys.tasks, checklist);

        get("maintenanceDialog").close();

        renderTasks();

        renderMaintenanceOverview();

        notify(

            "Maintenance Task Created",

            reminderSaved && checklistSaved

                ? "Your care action is now available in Watering & Maintenance."

                : "The task was saved, but some linked information could not be saved.",

            reminderSaved && checklistSaved

                ? "success"

                : "warning"

        );

    }
);

// CARE RECOMMENDATION HISTORY

function renderHistory() {

    const list = get("historyList");

    const query = field("historySearch");

    const history = readArray(keys.history)

        .filter(record =>
            matchesSearch(record, query));

    list.replaceChildren();

    if (!history.length) {

        list.appendChild(

            createEmpty(
                "No matching saved care recommendations."
            )

        );

        return;

    }

    history.forEach(record => {

        const card = element(
            "details",
            undefined,
            "history-item"
        );

        const summary = element(

            "summary",

            textValue(record.name) +
            " — " + textValue(record.date)

        );

        card.appendChild(summary);

        card.appendChild(

            element(

                "p",

                "Analysis mode: " +
                textValue(record.mode, "General overview") +

                " | Area: " +
                textValue(record.areaName) +

                " | Focus: " +
                textValue(record.focus),

                "small"

            )

        );

        if (record.planContext) {

            card.appendChild(

                element(

                    "p",

                    "Connected plan: " +
                    textValue(record.planContext.planName) +

                    " | Variety: " +
                    textValue(record.planContext.variety),

                    "small"

                )

            );

        }

        card.appendChild(

            element(

                "p",

                "Notes: " +
                textValue(record.notes, "None"),

                "small"

            )

        );

        const items = Array.isArray(
            record.recommendations
        )

            ? record.recommendations

            : [];

        items.filter(item => item).forEach(item => {

            const detail = element(

                "div",

                undefined,

                "info-box"

            );

            detail.append(

                element(

                    "strong",

                    "[" +
                    textValue(item.priority)
                        .toUpperCase() +

                    "] " +

                    textValue(item.title)

                ),

                element(
                    "p",
                    textValue(item.message)
                ),

                element(

                    "p",

                    "Action: " +
                    textValue(item.action)

                ),

                element(

                    "p",

                    "Area: " +
                    textValue(item.area) +

                    " | Recorded: " +
                    textValue(item.sourceDate),

                    "small"

                )

            );

            card.appendChild(detail);

        });

        const buttons = element(
            "div",
            undefined,
            "button-row"
        );

        buttons.appendChild(

            makeButton(

                "Download Report",

                "secondary",

                () => downloadReport(record)

            )

        );

        buttons.appendChild(

            makeButton(

                "Delete Care Plan",

                "danger",

                async () => {

                    if (!await confirmAction(

                        "Delete this saved care plan?"

                    )) return;

                    if (saveArray(

                        keys.history,

                        readArray(keys.history).filter(item =>

                            item.id !== record.id

                        )

                    )) {

                        renderHistory();

                    }

                }

            )

        );

        card.appendChild(buttons);

        list.appendChild(card);

    });

}

get("historySearch").addEventListener(
    "input",
    renderHistory
);

get("clearHistory").addEventListener(
    "click",
    async function () {

        if (!await confirmAction(

            "Delete all saved recommendation history? " +
            "Checklist and maintenance tasks will remain."

        )) return;

        if (saveArray(keys.history, [])) {

            renderHistory();

            notify(

                "History Cleared",

                "Saved recommendation history has been removed."

            );

        }

    }
);

// EXPORT CARE REPORT

function downloadReport(record) {

    if (!record) return;

    const items = Array.isArray(
        record.recommendations
    )

        ? record.recommendations.filter(item => item)

        : [];

    const content = [

        "SMART SUNFLOWER CARE SYSTEM",

        "SMART CARE RECOMMENDATION REPORT",

        "========================================",

        "Care Plan: " + textValue(record.name),

        "Date: " + textValue(record.date),

        "Analysis Mode: " +
            textValue(record.mode, "General overview"),

        "Planting Area: " +
            textValue(record.areaName),

        "Connected Plan: " +
            textValue(record.planContext?.planName),

        "Focus: " + textValue(record.focus),

        "Notes: " + textValue(record.notes, "None"),

        "",

        ...items.map((item, index) => [

            (index + 1) + ". " + item.title,

            "Priority: " + item.priority,

            "Category: " + item.category,

            "Area: " + item.area,

            "Source Date: " + item.sourceDate,

            "Assessment: " + item.message,

            "Recommended Action: " + item.action,

            "----------------------------------------",

            ""

        ].join("\n")),

        "Recommendations are based on saved records " +
        "and predefined rules.",

        "Verify current cultivation conditions before acting."

    ].join("\n");

    const blob = new Blob(

        [content],

        {type: "text/plain;charset=utf-8"}

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =

        "sunflower-care-report-" +

        localDate() + ".txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() =>

        URL.revokeObjectURL(url),

        1000

    );

}

get("exportAnalysis").addEventListener(
    "click",
    function () {

        downloadReport(currentAnalysis);

    }
);

// ESSENTIAL CARE GUIDE

const guides = [

    {

        category: "seed",

        title: "Seed Selection",

        description:
            "Choose sunflower varieties according to available space, cultivation purpose and sunlight conditions."

    },

    {

        category: "planting",

        title: "Planting Preparation",

        description:
            "Plan row spacing, seed requirements and usable planting area before cultivation."

    },

    {

        category: "sunlight",

        title: "Sunlight Management",

        description:
            "Most sunflowers benefit from at least six hours of direct sunlight daily."

    },

    {

        category: "disease",

        title: "Disease Prevention",

        description:
            "Inspect plants regularly, maintain suitable spacing and verify symptoms before treatment."

    },

    {

        category: "soil",

        title: "Soil Improvement",

        description:
            "Review measured soil pH, drainage and organic matter before selecting soil improvements."

    },

    {

        category: "fertilizer",

        title: "Fertilizer Management",

        description:
            "Follow verified product label rates and avoid unnecessary nutrient applications."

    },

    {

        category: "weather",

        title: "Weather Protection",

        description:
            "Review current forecasts and official warnings before outdoor cultivation activities."

    },

    {

        category: "watering",

        title: "Watering Management",

        description:
            "Inspect root-zone moisture, avoid waterlogging and adjust irrigation according to actual rainfall."

    },

    {

        category: "harvest",

        title: "Harvest Preparation",

        description:
            "Inspect seed maturity, separate damaged seeds and confirm suitable storage moisture."

    }

];

function renderGuides() {

    const list = get("guideList");

    list.replaceChildren();

    guides.forEach(guide => {

        const source =
            sources[guide.category];

        const card = element(

            "article",

            undefined,

            "guide-item"

        );

        card.append(

            element(
                "div",
                source.icon,
                "guide-icon"
            ),

            element(
                "h3",
                guide.title
            ),

            element(
                "p",
                guide.description,
                "small"
            ),

            makeLink(
                "Open Module →",
                source.file
            )

        );

        list.appendChild(card);

    });

}

// REFRESH AND SYNCHRONIZATION

get("refreshData").addEventListener(
    "click",
    function () {

        refreshPlans();

        updateAnalysisMode();

        renderSources();

        renderMaintenanceOverview();

        renderTasks();

        renderHistory();

        resetAnalysis();

        notify(

            "System Data Refreshed",

            "Generate a new analysis using the latest available records."

        );

    }
);

window.addEventListener(
    "storage",
    function (event) {

        const sourceKeys = Object.values(sources)

            .map(source => source.key);

        if (

            sourceKeys.includes(event.key) ||

            event.key === keys.activePlan ||

            event.key === null

        ) {

            refreshPlans();

            updateAnalysisMode();

            renderSources();

            resetAnalysis();

        }

        if (

            event.key === keys.tasks ||

            event.key === keys.maintenance ||

            event.key === null

        ) {

            renderTasks();

        }

        if (

            event.key === keys.history ||

            event.key === null

        ) {

            renderHistory();

        }

        renderMaintenanceOverview();

    }
);

window.addEventListener(
    "pageshow",
    function () {

        refreshPlans();

        updateAnalysisMode();

        renderSources();

        renderTasks();

        renderHistory();

        renderMaintenanceOverview();

    }
);

document.addEventListener(
    "visibilitychange",
    function () {

        if (!document.hidden) {

            refreshPlans();

            updateAnalysisMode();

            renderSources();

            renderTasks();

            renderHistory();

            renderMaintenanceOverview();

        }

    }
);

// INITIALIZATION

refreshPlans();

updateAnalysisMode();

renderSources();

renderMaintenanceOverview();

renderRecommendations();

renderTasks();

renderHistory();

renderGuides();

updateStats();

})();

