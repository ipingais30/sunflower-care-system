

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
// STORAGE KEYS

const keys = {
    assessments: "sunflowerWateringAssessments",
    schedules: "sunflowerWateringSchedules",
    tasks: "sunflowerMaintenanceTasks",
    history: "sunflowerWateringHistory",
    weather: "sunflowerWeatherHistory",
    reminders: "sunflowerReminders",
    plans: "sunflowerPlantingPlans",
    activePlan: "sunflowerActivePlantingPlanId",
    soil: "sunflowerSoilHistory",
    settings: "sunflowerSettings"
};

const get = id => document.getElementById(id);

let currentAssessment = null;
let currentCalculation = null;
let scheduleCalculation = null;
let editingTask = null;
let importedPlan = null;
let importedSoil = null;
let confirmedWeather = null;

// GENERAL FUNCTIONS

function read(key) {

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

function save(key, data) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(data)
        );

        return true;

    } catch {

        popup(
            "Storage Error",
            "Unable to save data in this browser.",
            "error"
        );

        return false;

    }

}

function uid() {

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);

}

function popup(title, text, icon = "success") {

    if (typeof Swal !== "undefined") {

        return Swal.fire({
            title,
            text,
            icon,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"
        });

    }

    alert(title + "\n" + text);

    return Promise.resolve();

}

async function confirmAction(
    message,
    title = "Are you sure?",
    button = "Confirm"
) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({
            title,
            text: message,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: button,
            confirmButtonColor: "#ca8a04",
            background: "#1e293b",
            color: "#ffffff"
        });

        return result.isConfirmed;

    }

    return confirm(message);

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

function formatDate(value) {

    if (!value) return "Not recorded";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? String(value)
        : date.toLocaleString("en-MY");

}

function number(value) {

    const amount = Number(value);

    return Number.isFinite(amount)
        ? amount.toLocaleString("en-MY", {
            maximumFractionDigits: 2
        })
        : "--";

}

function displayValue(value, suffix) {

    return value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(Number(value))
        ? "--"
        : number(value) + suffix;

}

function text(id) {
    return get(id).value.trim();
}

function numeric(id) {
    return Number(get(id).value);
}

function normalize(value) {

    return String(value || "")
        .trim()
        .toLowerCase();

}

function validVolume(value) {

    return Number.isFinite(value) &&
        value > 0 &&
        value <= 1000000000;

}

function setField(id, value) {

    get(id).value = value;

    get(id).dispatchEvent(
        new Event("input", {bubbles: true})
    );

}

function matchesSearch(record, query) {

    if (!query) return true;

    return normalize(JSON.stringify(record))
        .includes(normalize(query));

}

// PLANTING PLAN INTEGRATION

function planArea(plan) {

    return String(
        plan.areaName || plan.planName || ""
    ).trim();

}

function validPlans() {

    return read(keys.plans).filter(plan =>

        plan.id != null &&
        planArea(plan) &&
        Number.isFinite(Number(plan.usableArea)) &&
        Number(plan.usableArea) >= 0.01 &&
        Number(plan.usableArea) <= 1000000

    );

}

function selectedPlan() {

    return validPlans().find(plan =>

        String(plan.id) ===
        get("connectedPlanSelect").value

    ) || null;

}

function planContextFor(area) {

    if (!importedPlan) return null;

    if (
        normalize(area) !==
        normalize(importedPlan.areaName)
    ) return null;

    const exists = validPlans().some(plan =>

        String(plan.id) === importedPlan.id

    );

    return exists ? {...importedPlan} : null;

}

function planFields(context) {

    return {
        planId: context ? context.id : null,
        planContext: context || null
    };

}
function findSoil() {

    const plan = selectedPlan();

    const records = read(keys.soil);

    if (plan) {

        const exact = records.find(record => {

            const recordId =
                record.plantingPlanId ||
                record.planId;

            return recordId &&
                String(recordId) === String(plan.id);

        });

        if (exact) return exact;

    }

    const area = plan
        ? planArea(plan)
        : text("advisorArea");

    if (!area) return null;

    return records.find(record =>

        !record.plantingPlanId &&
        !record.planId &&
        normalize(record.areaName) === normalize(area)

    ) || null;

}

function latestWeather() {

    return read(keys.weather)[0] || null;

}

function weatherSignature(weather) {

    return weather
        ? JSON.stringify(weather)
        : "";

}

function refreshPlans() {

    const select = get("connectedPlanSelect");

    const previous = select.value;

    const plans = validPlans();

    let activeId = "";

    try {
        activeId =
            localStorage.getItem(keys.activePlan) || "";
    } catch {}

    select.replaceChildren();

    const placeholder =
        document.createElement("option");

    placeholder.value = "";
    placeholder.textContent =
        "Select a planting plan";

    select.appendChild(placeholder);

    plans.forEach(plan => {

        const option =
            document.createElement("option");

        option.value = String(plan.id);

        option.textContent =
            (plan.planName || "Planting Plan") +
            " — " + planArea(plan);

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
importedSoil = null;
confirmedWeather = null;

get("useSavedWeather").checked = false;

if (scheduleCalculation) {

    scheduleCalculation = null;

    get("scheduleConnection").textContent =
        "Previous calculator result disconnected. " +
        "Review the entered water volume.";

}

        get("connectionStatus").textContent =
            "The imported planting plan no longer exists. " +
            "Previously entered values have been retained.";

        invalidateAssessment();
        invalidateCalculation();

    }

    renderConnections();

}

function renderConnections() {

    const plan = selectedPlan();
    const soil = findSoil();
    const weather = latestWeather();

    get("importConnectedPlan").disabled = !plan;

    get("importConnectedSoil").disabled =
        !soil ||
        !["good", "moderate", "poor"]
            .includes(soil.drainage);

    get("importConnectedWeather").disabled =
        !weather;

    get("connectedPlanInfo").textContent = plan

        ? "Plan: " + plan.planName +
          "\nArea: " + planArea(plan) +
          "\nVariety: " +
          (plan.variety || "Unknown") +
          "\nUsable area: " +
          number(plan.usableArea) + " m²" +
          "\nEstimated capacity: " +
          (plan.capacity ?? "Unknown") + " plants" +
          "\nPlanting date: " +
          (plan.plantingDate || "Not recorded")

        : "No planting plan selected.";

    get("connectedSoilInfo").textContent = soil

        ? "Area: " + soil.areaName +
          "\nSoil type: " +
          (soil.soilType || "Unknown") +
          "\npH: " + (soil.ph ?? "Unknown") +
          "\nDrainage: " + soil.drainage +
          "\nSuitability: " +
          (soil.status || "Unknown") +
          "\nAssessment date: " +
          (soil.date || "Unknown")

        : "No matching soil assessment found.";

    get("connectedWeatherInfo").textContent = weather

        ? "Location: " +
          (weather.location || "Unknown") +
          "\nTemperature: " +
          displayValue(weather.temperature, " °C") +
          "\nRain probability: " +
          displayValue(weather.rainProbability, "%") +
          "\nRisk: " +
          (weather.status || "Unknown") +
          "\nForecast time: " +
          (weather.weatherTime || "Unknown")

        : "No saved weather forecast.";

    renderFormConnections();

}

function renderFormConnections() {

    const advisorPlan =
        planContextFor(text("advisorArea"));

    const calculatorPlan =
        planContextFor(text("calculatorArea"));

    let advisorMessage = advisorPlan

        ? "Connected plan: " +
          advisorPlan.planName +
          " | " + advisorPlan.variety

        : "Manual assessment mode.";

    if (
        importedSoil &&
        normalize(importedSoil.areaName) ===
        normalize(text("advisorArea")) &&
        importedSoil.drainage === text("drainage")
    ) {

        advisorMessage +=

            "\nImported soil: " +
            importedSoil.soilType +
            " | pH " + importedSoil.ph +
            " | " + importedSoil.drainage +
            " drainage";

    }

    get("advisorConnection").textContent =
        advisorMessage;

    get("calculatorConnection").textContent =
        calculatorPlan

        ? "Connected plan: " +
          calculatorPlan.planName +
          " | Planned usable area: " +
          number(calculatorPlan.usableArea) +
          " m². You may adjust the irrigation area."

        : "Enter planting area manually or import a plan.";

}

get("connectedPlanSelect").addEventListener(
    "change",
    renderConnections
);
function applyPlantingPlan(plan, showMessage = true) {

    if (!plan) return;

    if (editingTask) {
        resetTaskForm();
    }

    importedPlan = {

        id: String(plan.id),
        planName: plan.planName || "Planting Plan",
        areaName: planArea(plan),
        variety: plan.variety || "",
        varietyId: plan.varietyId || "",
        usableArea: Number(plan.usableArea),
        capacity: plan.capacity ?? null,
        plantingDate: plan.plantingDate || "",
        importedAt: new Date().toISOString()

    };

    importedSoil = null;
    confirmedWeather = null;
    scheduleCalculation = null;

    get("useSavedWeather").checked = false;

    get("scheduleVolume").value = "";

    get("scheduleConnection").textContent =
        "No calculator result connected.";

    get("connectedPlanSelect").value = importedPlan.id;

    [
        "advisorArea",
        "calculatorArea",
        "scheduleArea",
        "taskArea",
        "recordArea"
    ].forEach(id =>
        setField(id, importedPlan.areaName)
    );

    setField(
        "landArea",
        Math.round(importedPlan.usableArea * 100) / 100
    );

    try {

        localStorage.setItem(
            keys.activePlan,
            importedPlan.id
        );

    } catch {}

    get("connectionStatus").textContent =
        "Connected to " +
        importedPlan.planName +
        " | " + importedPlan.variety +
        " | " +
        number(importedPlan.usableArea) + " m²";

    renderConnections();

    if (showMessage) {

        popup(
            "Planting Plan Imported",
            "Planting area and irrigation area have been filled."
        );

    }

}

get("importConnectedPlan").addEventListener(
    "click",
    async function () {

        const plan = selectedPlan();

        if (!plan) return;

        const approved = await confirmAction(

            "Import " + planArea(plan) +
            " and " + plan.usableArea +
            " m² into the watering forms? " +
            "Existing area names will be replaced.",

            "Import Planting Plan",
            "Import Data"

        );

        if (!approved) return;

        const current = selectedPlan();

        if (
            !current ||
            JSON.stringify(current) !==
            JSON.stringify(plan)
        ) {

            return popup(
                "Plan Changed",
                "Please select and import the plan again.",
                "warning"
            );

        }

        applyPlantingPlan(current);

    }
);

function importActivePlantingPlan() {

    let activeId = "";

    try {

        activeId = localStorage.getItem(
            keys.activePlan
        ) || "";

    } catch {

        return;

    }

    if (!activeId) return;

    const plan = validPlans().find(item =>
        String(item.id) === String(activeId)
    );

    if (plan) {

        applyPlantingPlan(plan, false);

    }

}

// SOIL INTEGRATION

get("importConnectedSoil").addEventListener(
    "click",
    async function () {

        const soil = findSoil();

        if (!soil) return;

        if (!await confirmAction(

            "Import " + soil.drainage +
            " drainage from the assessment for " +
            soil.areaName +
            "? Confirm that the assessment is still relevant.",

            "Import Soil Assessment",
            "Import Data"

        )) return;

        if (!["good", "moderate", "poor"]
            .includes(soil.drainage)) return;

        const current = findSoil();

        if (
            !current ||
            JSON.stringify(current) !== JSON.stringify(soil)
        ) {

            return popup(
                "Soil Data Changed",
                "Please import the assessment again.",
                "warning"
            );

        }

        const plan = selectedPlan();

if (
    plan &&
    (
        !importedPlan ||
        String(plan.id) !== importedPlan.id
    )
) {    return popup(
        "Different Planting Plan",
        "Import the selected planting plan first.",
        "warning"
    );
}

const targetArea = plan
    ? planArea(plan)
    : soil.areaName;

setField("advisorArea", targetArea);
        setField("drainage", soil.drainage);

importedSoil = {

    areaName: targetArea,
    sourceId: soil.id || null,
    plantingPlanId: soil.plantingPlanId ||
        soil.planId || null,
            soilType: soil.soilType || "Unknown",
            ph: soil.ph ?? null,
            drainage: soil.drainage,
            score: soil.score ?? null,
            status: soil.status || "",
            assessmentDate: soil.date || "",
            importedAt: new Date().toISOString()

        };

        invalidateAssessment();
        renderFormConnections();

        popup(

            "Soil Data Imported",

            "Drainage has been imported. " +
            "Select current soil moisture manually."

        );

    }
);

// WEATHER INTEGRATION

function renderWeather() {

    const weather = latestWeather();

    if (!weather) {

        get("weatherLocation").textContent =
            "No saved weather information.";

        get("weatherTemp").textContent = "--";
        get("weatherRain").textContent = "--";
        get("weatherHumidity").textContent = "--";

        get("weatherAdvice").textContent =
            "Save a forecast in the weather module first.";

        return;

    }

    get("weatherLocation").textContent =

        "Location: " +
        (weather.location || "Unknown") +
        "\nForecast time: " +
        (weather.weatherTime || "Not recorded") +
        "\nRisk status: " +
        (weather.status || "Not recorded");

    get("weatherTemp").textContent =
        displayValue(weather.temperature, " °C");

    get("weatherRain").textContent =
        displayValue(weather.rainProbability, "%");

    get("weatherHumidity").textContent =
        displayValue(weather.humidity, "%");

    get("weatherAdvice").textContent =

        weather.wateringAdvice ||
        "Review current soil and weather conditions.";

}

get("importConnectedWeather").addEventListener(
    "click",
    async function () {

        const weather = latestWeather();

        if (!weather) return;

        const area = text("advisorArea");

        if (!area) {

            return popup(
                "Planting Area Required",
                "Enter or import a planting area first.",
                "warning"
            );

        }

        if (!await confirmAction(

            "Use the saved forecast for " +
            (weather.location || "Unknown location") +
            " in " + area +
            "? Verify its location and forecast date: " +
            (weather.weatherTime || "Unknown"),

            "Connect Weather Data",
            "Use Forecast"

        )) return;

        if (
            weatherSignature(latestWeather()) !==
            weatherSignature(weather) ||
            normalize(text("advisorArea")) !==
            normalize(area)
        ) {

            return popup(
                "Data Changed",
                "Please confirm the weather information again.",
                "warning"
            );

        }

        confirmedWeather = {
            area: normalize(area),
            signature: weatherSignature(weather)
        };

        get("useSavedWeather").checked = true;

        invalidateAssessment();

        popup(
            "Weather Data Connected",
            "The next watering assessment will consider this forecast."
        );

    }
);

get("refreshWeather").addEventListener(
    "click",
    function () {

        renderWeather();
        renderConnections();
        invalidateAssessment();

        popup(
            "Weather Data Refreshed",
            "Latest saved weather information has been loaded."
        );

    }
);

get("refreshConnectedData").addEventListener(
    "click",
    function () {

        refreshPlans();
        renderWeather();
        invalidateAssessment();

        popup(
            "Connected Data Refreshed",
            "Planting, soil and weather information has been refreshed."
        );

    }
);

get("disconnectPlan").addEventListener(
    "click",
    function () {

        importedPlan = null;
        importedSoil = null;
        confirmedWeather = null;
        scheduleCalculation = null;

        get("connectedPlanSelect").value = "";
        get("useSavedWeather").checked = false;

        get("connectionStatus").textContent =
            "Imported data disconnected. " +
            "Previously entered form values are retained.";

        get("scheduleConnection").textContent =
            "No calculator result connected.";

        invalidateAssessment();
        invalidateCalculation();
        renderConnections();

    }
);

// SMART WATERING ADVISOR

function invalidateAssessment() {

    currentAssessment = null;

    get("saveAssessment").hidden = true;

    get("advisorResult").textContent =
        "Complete the assessment to receive watering advice.";

    get("advisorResult").style.color = "";

}

get("advisorForm").addEventListener(
    "input",
    function (event) {

        invalidateAssessment();

        if (event.target.id === "advisorArea") {

            confirmedWeather = null;
            get("useSavedWeather").checked = false;

        }

        if (
            importedSoil &&
            (
                normalize(text("advisorArea")) !==
                normalize(importedSoil.areaName) ||
                text("drainage") !== importedSoil.drainage
            )
        ) {

            importedSoil = null;

        }

        renderConnections();

    }
);

get("advisorForm").addEventListener(
    "reset",
    function () {

        importedSoil = null;
        confirmedWeather = null;

        invalidateAssessment();

        setTimeout(renderConnections, 0);

    }
);

get("advisorForm").addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const area = text("advisorArea");
        const stage = text("plantStage");
        const soil = text("soilCondition");
        const weather = text("weatherCondition");
        const drainage = text("drainage");

        if (!area || !soil) return;

        const useWeather =
            get("useSavedWeather").checked;

        const savedWeather =
            useWeather ? latestWeather() : null;

        if (savedWeather) {

            const signature =
                weatherSignature(savedWeather);

            if (
                !confirmedWeather ||
                confirmedWeather.area !== normalize(area) ||
                confirmedWeather.signature !== signature
            ) {

                if (!await confirmAction(

                    "Confirm that the saved forecast for " +
                    (savedWeather.location || "Unknown location") +
                    " is relevant to " + area +
                    ". Forecast time: " +
                    (savedWeather.weatherTime || "Unknown"),

                    "Verify Weather Information",
                    "Confirm Forecast"

                )) return;

                if (
                    signature !==
                    weatherSignature(latestWeather()) ||
                    area !== text("advisorArea") ||
                    stage !== text("plantStage") ||
                    soil !== text("soilCondition") ||
                    weather !== text("weatherCondition") ||
                    drainage !== text("drainage") ||
                    !get("useSavedWeather").checked
                ) {

                    return popup(
                        "Assessment Changed",
                        "Please analyze the watering assessment again.",
                        "warning"
                    );

                }

                confirmedWeather = {
                    area: normalize(area),
                    signature
                };

            }

        }

        let status;
        let advice;
        let risk;

        if (soil === "wet") {

            status = "Avoid Additional Watering";
            risk = "High";

            advice =
                "The observed soil is wet or waterlogged. " +
                "Avoid additional irrigation and inspect " +
                "drainage to reduce root stress.";

        } else if (soil === "dry") {

            status = "Watering May Be Required";
            risk = "Medium";

            advice =
                "Check moisture around the root zone. " +
                "If the soil is genuinely dry, apply " +
                "appropriate irrigation gradually.";

        } else if (soil === "slightly-dry") {

            status = "Monitor Soil Moisture";
            risk = "Medium";

            advice =
                "Check root-zone moisture before deciding " +
                "whether irrigation is needed.";

        } else {

            status = "Watering Not Immediately Required";
            risk = "Low";

            advice =
                "The observed soil is moist. Continue " +
                "monitoring before applying more water.";

        }

        if (
            stage === "Germination" ||
            stage === "Seedling"
        ) {

            advice +=
                "\n\nYoung plants require consistent " +
                "moisture without waterlogging.";

        }

        if (stage === "Flowering") {

            advice +=
                "\n\nMonitor moisture carefully during " +
                "flowering to reduce water stress.";

        }

        if (stage === "Seed Development") {

            advice +=
                "\n\nMonitor moisture during seed development " +
                "and avoid prolonged waterlogging.";

        }

        if (stage === "Maturity") {

            advice +=
                "\n\nAdjust irrigation according to actual " +
                "seed maturity and harvest plans.";

        }

        if (weather === "hot") {

            advice +=
                "\n\nHot weather can increase water loss. " +
                "Inspect soil more frequently.";

        }

        if (weather === "rainy") {

            advice +=
                "\n\nCheck effective rainfall before " +
                "adding irrigation.";

        }

        if (drainage === "poor") {

            advice +=
                "\n\nPoor drainage increases waterlogging risk. " +
                "Inspect drainage before irrigation.";

            if (soil === "wet") {

                risk = "High";

            } else if (risk === "Low") {

                risk = "Medium";

            }

        }

        const planContext = planContextFor(area);

        if (planContext) {

            advice +=

                "\n\nConnected planting plan: " +
                planContext.planName +
                "\nVariety: " + planContext.variety +
                "\nUsable area: " +
                number(planContext.usableArea) + " m²";

        }

        let soilContext = null;

        if (
            importedSoil &&
            normalize(importedSoil.areaName) ===
            normalize(area) &&
            importedSoil.drainage === drainage
        ) {

            soilContext = {...importedSoil};

            advice +=

                "\n\nImported soil assessment:" +
                "\nSoil type: " + soilContext.soilType +
                "\npH: " + soilContext.ph +
                "\nDrainage: " + soilContext.drainage +
                "\nAssessment date: " +
                soilContext.assessmentDate;

            if (soilContext.soilType === "sandy") {

                advice +=
                    "\nSandy soil may dry more quickly. " +
                    "Check moisture regularly.";

            }

            if (soilContext.soilType === "clay") {

                advice +=
                    "\nClay soil may retain water longer. " +
                    "Avoid excessive irrigation.";

            }

        }

        let weatherContext = null;

        if (useWeather) {

            if (savedWeather) {

                weatherContext = {

                    location: savedWeather.location,
                    rainProbability: savedWeather.rainProbability,
                    temperature: savedWeather.temperature,
                    humidity: savedWeather.humidity,
                    status: savedWeather.status,
                    weatherTime: savedWeather.weatherTime,
                    savedDate: savedWeather.date || "",
                    confirmedAt: new Date().toISOString()

                };

                advice +=

                    "\n\nSaved forecast location: " +
                    (savedWeather.location || "Unknown") +
                    "\nForecast time: " +
                    (savedWeather.weatherTime || "Unknown");

                if (
                    savedWeather.rainProbability != null &&
                    Number(savedWeather.rainProbability) >= 70
                ) {

                    advice +=
                        "\nHigh saved rain probability. " +
                        "Review the latest forecast before irrigation.";

                }

                if (
                    Number(savedWeather.temperature) >= 35
                ) {

                    advice +=
                        "\nHigh saved temperature. " +
                        "Monitor root-zone moisture more frequently.";

                }

                advice +=
                    "\nForecast rainfall is not measured rainfall. " +
                    "Confirm current local conditions.";

            } else {

                advice +=
                    "\n\nNo saved weather forecast found.";

            }

        }

        currentAssessment = {

            id: uid(),
            area,
            stage,
            soil,
            weather,
            drainage,
            status,
            risk,
            advice,
            weatherContext,
            soilContext,
            ...planFields(planContext),
            date: new Date().toISOString()

        };

        get("advisorResult").textContent =

            status +
            "\nRisk Level: " + risk +
            "\n\n" + advice;

        get("advisorResult").style.color =

            risk === "High"
                ? "#fca5a5"
                : risk === "Medium"
                    ? "#fde68a"
                    : "#86efac";

        get("saveAssessment").hidden = false;

    }
);

get("saveAssessment").addEventListener(
    "click",
    function () {

        if (!currentAssessment) return;

        const data = read(keys.assessments);

        if (data.some(item =>
            item.id === currentAssessment.id)) return;

        data.unshift(currentAssessment);

        if (!save(keys.assessments, data)) return;

        currentAssessment = null;

        this.hidden = true;

        renderAll();

        popup(
            "Assessment Saved",
            "Your watering assessment has been recorded."
        );

    }
);

// WATER REQUIREMENT CALCULATOR

function invalidateCalculation() {

    currentCalculation = null;

    get("waterResult").textContent = "-- L";

    get("waterDetails").textContent =
        "Enter your irrigation parameters.";

    get("useCalculation").hidden = true;

}

get("calculatorForm").addEventListener(
    "input",
    function () {

        invalidateCalculation();
        renderFormConnections();

    }
);

get("calculatorForm").addEventListener(
    "reset",
    function () {

        invalidateCalculation();

        setTimeout(renderFormConnections, 0);

    }
);

get("calculatorForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const areaName = text("calculatorArea");
        const area = numeric("landArea");
        const depth = numeric("waterDepth");
        const rainfall = numeric("effectiveRainfall");
        const efficiency = numeric("efficiency");

        if (
            !areaName ||
            ![area, depth, rainfall, efficiency]
                .every(Number.isFinite) ||
            area <= 0 ||
            area > 1000000 ||
            depth <= 0 ||
            depth > 200 ||
            rainfall < 0 ||
            rainfall > 500 ||
            efficiency <= 0 ||
            efficiency > 100
        ) {

            return popup(
                "Invalid Input",
                "Please enter valid irrigation parameters.",
                "error"
            );

        }

        const netDepth = Math.max(
            0,
            depth - rainfall
        );

        const netVolume = area * netDepth;

        const grossVolume = Math.round(

            netVolume / (efficiency / 100) * 100

        ) / 100;

        const planContext = planContextFor(areaName);

        currentCalculation = {

            areaName,
            area,
            depth,
            rainfall,
            efficiency,
            netDepth,
            netVolume,
            grossVolume,
            ...planFields(planContext),
            calculatedAt: new Date().toISOString()

        };

        get("waterResult").textContent =
            number(grossVolume) + " L";

        let details =

            "Planting area: " + number(area) + " m²" +
            "\nNet application depth: " +
            number(netDepth) + " mm" +
            "\nNet water volume: " +
            number(netVolume) + " L" +
            "\nIrrigation efficiency: " +
            efficiency + "%";

        if (planContext) {

            details +=

                "\n\nConnected plan: " +
                planContext.planName +
                "\nVariety: " + planContext.variety +
                "\nEstimated capacity: " +
                (planContext.capacity ?? "Unknown");

        }

        if (grossVolume === 0) {

            details +=

                "\n\nEntered effective rainfall meets or " +
                "exceeds the selected application depth.";

        }

        details +=

            "\n\nThis is an estimate, not a measured requirement.";

        get("waterDetails").textContent = details;

        get("useCalculation").hidden =
            !validVolume(grossVolume);

    }
);

get("useCalculation").addEventListener(
    "click",
    async function () {

        if (!currentCalculation) return;

        const calculation = {...currentCalculation};

        if (!await confirmAction(

            "Transfer " +
            number(calculation.grossVolume) +
            " L to the watering schedule for " +
            calculation.areaName + "?",

            "Transfer Water Calculation",
            "Use Calculation"

        )) return;

        if (
            !currentCalculation ||
            currentCalculation.calculatedAt !==
            calculation.calculatedAt
        ) return;

        get("scheduleArea").value =
            calculation.areaName;

        get("scheduleVolume").value =
            calculation.grossVolume;

        scheduleCalculation = calculation;

        get("scheduleConnection").textContent =

            "Connected calculator result: " +
            number(calculation.grossVolume) +
            " L | " +
            number(calculation.area) + " m²" +
            " | Efficiency: " +
            calculation.efficiency + "%";

        get("scheduleSection").scrollIntoView({
            behavior: "smooth"
        });

    }
);

get("scheduleForm").addEventListener(
    "input",
    function () {

        if (
            scheduleCalculation &&
            (
                normalize(text("scheduleArea")) !==
                normalize(scheduleCalculation.areaName) ||
                numeric("scheduleVolume") !==
                scheduleCalculation.grossVolume
            )
        ) {

            scheduleCalculation = null;

            get("scheduleConnection").textContent =
                "Manual schedule values. " +
                "Previous calculator result disconnected.";

        }

    }
);

// NOTIFICATION CENTRE INTEGRATION

function remindersEnabled() {

    const settings = readObject(keys.settings);

    return settings.reminders !== false;

}

function createReminder(
    title,
    message,
    dueAt,
    priority,
    repeat,
    sourceId
) {

    const reminders = read(keys.reminders);

    const reminder = {

        id: uid(),
        title,
        category: "maintenance",
        priority,
        repeat,
        message,
        dueAt,
        completed: false,
        sourceId: sourceId || null,
        createdAt: new Date().toISOString()

    };

    reminders.unshift(reminder);

    return save(keys.reminders, reminders)
        ? reminder.id
        : null;

}

function stopReminder(id) {

    if (!id) return true;

    const reminders = read(keys.reminders);

    const reminder = reminders.find(
        item => item.id === id
    );

    if (!reminder) return true;

    reminder.completed = true;

    return save(keys.reminders, reminders);

}

function updateReminder(
    id,
    title,
    message,
    dueAt,
    priority,
    repeat = "none",
    sourceId = null
) {

    const reminders = read(keys.reminders);

    const reminder = reminders.find(
        item => item.id === id
    );

    if (!reminder) {

        return createReminder(
            title,
            message,
            dueAt,
            priority,
            repeat,
            sourceId
        );

    }

    reminder.title = title;
    reminder.message = message;
    reminder.dueAt = dueAt;
    reminder.priority = priority;
    reminder.repeat = repeat;
    reminder.completed = false;
    reminder.sourceId = sourceId;

    return save(keys.reminders, reminders)
        ? id
        : null;

}

// WATERING SCHEDULE

get("scheduleForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const area = text("scheduleArea");
        const volume = numeric("scheduleVolume");
        const repeat = text("scheduleRepeat");
        const notes = text("scheduleNotes");

        const due = new Date(

            text("scheduleDate") + "T" +
            text("scheduleTime")

        );

        if (
            !area ||
            !validVolume(volume) ||
            Number.isNaN(due.getTime()) ||
            due.getTime() <= Date.now()
        ) {

            return popup(
                "Invalid Schedule",
                "Enter a valid area, volume and future time.",
                "warning"
            );

        }

        const planContext = planContextFor(area);

        const calculationContext =
            scheduleCalculation &&
            normalize(scheduleCalculation.areaName) ===
            normalize(area) &&
            scheduleCalculation.grossVolume === volume

            ? {...scheduleCalculation}

            : null;

        const wantsReminder =

            get("scheduleReminder").checked &&
            remindersEnabled();

        const schedule = {

            id: uid(),
            area,
            volume,
            dueAt: due.toISOString(),
            repeat,
            notes,
            completed: false,
            reminderId: null,
            reminderEnabled: wantsReminder,
            calculationContext,
            ...planFields(planContext),
            createdAt: new Date().toISOString()

        };

        const schedules = read(keys.schedules);
const duplicateSchedule = schedules.some(item =>

    item.completed === false &&

    normalize(item.area) === normalize(schedule.area) &&

    new Date(item.dueAt).getTime() ===
        new Date(schedule.dueAt).getTime() &&

    Number(item.volume) === Number(schedule.volume) &&

    item.repeat === schedule.repeat &&

    String(item.planId ?? item.planContext?.id ?? "") ===
        String(schedule.planId ?? schedule.planContext?.id ?? "")

);

if (duplicateSchedule) {

    return popup(
        "Duplicate Schedule",
        "An identical pending watering schedule already exists for this planting area.",
        "warning"
    );

}

        schedules.unshift(schedule);

        if (!save(keys.schedules, schedules)) return;

        let linked = true;

        if (wantsReminder) {

            schedule.reminderId = createReminder(

                "Watering Reminder: " + area,

                "Review soil conditions before applying " +
                number(volume) +
                " L of planned irrigation. " + notes,

                schedule.dueAt,
                "medium",
                repeat,
                schedule.id

            );

            linked = Boolean(schedule.reminderId);

            if (linked && !save(keys.schedules, schedules)) {

                stopReminder(schedule.reminderId);

                linked = false;

            }

        }

        this.reset();

        scheduleCalculation = null;

        get("scheduleConnection").textContent =
            "No calculator result connected.";

        setDefaults();
        renderAll();

        popup(

            "Schedule Saved",

            !linked

                ? "Schedule saved, but reminder linking failed."

                : wantsReminder

                    ? "Watering schedule and reminder created."

                    : "Watering schedule saved without a reminder.",

            linked ? "success" : "warning"

        );

    }
);

async function completeSchedule(id) {

    const schedule = read(keys.schedules)
        .find(item => item.id === id);

    if (!schedule || schedule.completed) return;

    let volume;

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({

            title: "Record Actual Water Used",

            text: "Enter the actual volume applied in litres.",

            input: "number",

            inputValue: schedule.volume,

            inputAttributes: {
                min: "0.01",
                max: "1000000000",
                step: "0.01"
            },

            showCancelButton: true,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04",

            inputValidator: value => {

                if (!validVolume(Number(value))) {

                    return "Enter a valid positive water volume.";

                }

            }

        });

        if (!result.isConfirmed) return;

        volume = Number(result.value);

    } else {

        const value = prompt(
            "Actual water used (litres):",
            schedule.volume
        );

        if (value === null) return;

        volume = Number(value);

    }

    if (!validVolume(volume)) return;

    const schedules = read(keys.schedules);

    const item = schedules.find(
        entry => entry.id === id
    );

    if (
        !item ||
        item.completed ||
        item.dueAt !== schedule.dueAt
    ) {

        return popup(
            "Schedule Changed",
            "Please refresh and select the schedule again.",
            "warning"
        );

    }

    const occurrenceId =
        item.id + ":" + item.dueAt;

    const history = read(keys.history);

    if (!history.some(entry =>
        entry.occurrenceId === occurrenceId)) {

        history.unshift({

            id: uid(),
            occurrenceId,
            area: item.area,
            volume,
            date: localDate(),
            method: "Scheduled Watering",
            notes: item.notes,
            ...planFields(item.planContext || null),
            calculationContext:
                item.calculationContext || null,
            createdAt: new Date().toISOString()

        });

        if (!save(keys.history, history)) return;

    }

    if (item.repeat === "none") {

        item.completed = true;

        item.completedAt =
            new Date().toISOString();

    } else {

        const next = new Date(item.dueAt);

        const interval =
            item.repeat === "weekly" ? 7 : 1;

        do {

            next.setDate(
                next.getDate() + interval
            );

        } while (next.getTime() <= Date.now());

        item.dueAt = next.toISOString();

    }

    if (!save(keys.schedules, schedules)) {

        renderAll();

        return;

    }

    let reminderSaved = true;

    if (item.completed) {

        reminderSaved =
            stopReminder(item.reminderId);

    } else if (
        remindersEnabled() &&
        (
            item.reminderEnabled === true ||
            item.reminderId
        )
    ) {

        const reminderId = updateReminder(

            item.reminderId,

            "Watering Reminder: " + item.area,

            "Review soil conditions before applying " +
            number(item.volume) +
            " L of planned irrigation. " +
            (item.notes || ""),

            item.dueAt,
            "medium",
            item.repeat,
            item.id

        );

        reminderSaved = Boolean(reminderId);

        if (reminderSaved) {

            item.reminderId = reminderId;

            reminderSaved =
                save(keys.schedules, schedules);

        }

    } else {

        reminderSaved =
            stopReminder(item.reminderId);

    }

    renderAll();

    popup(

        "Watering Recorded",

        reminderSaved

            ? "Actual water usage has been saved."

            : "Water usage saved. Review the linked reminder.",

        reminderSaved ? "success" : "warning"

    );

}

async function deleteSchedule(id) {

    if (!await confirmAction(

        "Delete this watering schedule and stop its reminder?"

    )) return;

    const schedules = read(keys.schedules);

    const item = schedules.find(
        entry => entry.id === id
    );

    if (!item) return;

    if (!stopReminder(item.reminderId)) return;

    if (!save(

        keys.schedules,

        schedules.filter(entry => entry.id !== id)

    )) return;

    renderAll();

}

// MAINTENANCE TASK MANAGER

get("taskForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const name = text("taskName");
        const area = text("taskArea");

        const due = new Date(

            text("taskDate") + "T" +
            text("taskTime")

        );

        if (
            !name ||
            !area ||
            Number.isNaN(due.getTime()) ||
            due.getTime() <= Date.now()
        ) {

            return popup(
                "Invalid Task",
                "Enter a task, area and future due time.",
                "warning"
            );

        }

        const tasks = read(keys.tasks);

        const existing = tasks.find(
            item => item.id === editingTask
        );

        if (
            editingTask &&
            (!existing || existing.completed)
        ) {

            resetTaskForm();

            return popup(
                "Task Unavailable",
                "Please create a new task.",
                "warning"
            );

        }

        let planContext = planContextFor(area);

        if (
            existing &&
            normalize(existing.area) === normalize(area)
        ) {

            planContext =
                existing.planContext || planContext;

        }

        const wantsReminder =

            get("taskReminder").checked &&
            remindersEnabled();

        const task = {

            id: existing ? existing.id : uid(),
            name,
            area,
            category: text("taskCategory"),
            priority: text("taskPriority"),
            dueAt: due.toISOString(),
            notes: text("taskNotes"),
            completed: false,

            reminderId: existing
                ? existing.reminderId
                : null,

            reminderEnabled: wantsReminder,

            ...planFields(planContext),

            createdAt: existing
                ? existing.createdAt
                : new Date().toISOString(),

            updatedAt: new Date().toISOString()

        };
const duplicateTask = tasks.some(item =>

    item.completed === false &&

    String(item.id) !== String(task.id) &&

    normalize(item.name) === normalize(task.name) &&

    normalize(item.area) === normalize(task.area) &&

    item.category === task.category &&

    new Date(item.dueAt).getTime() ===
        new Date(task.dueAt).getTime() &&

    String(item.planId ?? item.planContext?.id ?? "") ===
        String(task.planId ?? task.planContext?.id ?? "")

);

if (duplicateTask) {

    return popup(
        "Duplicate Maintenance Task",
        "An identical pending maintenance task already exists.",
        "warning"
    );

}
        const updated = existing

            ? tasks.map(item =>
                item.id === task.id ? task : item)

            : [task, ...tasks];

        if (!save(keys.tasks, updated)) return;

        let reminderSaved = true;

        if (wantsReminder) {

            const reminderId = updateReminder(

                task.reminderId,

                "Maintenance: " + task.name,

                "Area: " + task.area +
                ". " + task.notes,

                task.dueAt,
                task.priority,
                "none",
                task.id

            );

            reminderSaved = Boolean(reminderId);

            if (reminderSaved) {

                task.reminderId = reminderId;

            }

        } else {

            reminderSaved =
                stopReminder(task.reminderId);

            if (reminderSaved) {

                task.reminderId = null;

            }

        }

        const linkSaved = save(keys.tasks, updated);

        resetTaskForm();
        renderAll();

        popup(

            existing ? "Task Updated" : "Task Added",

            reminderSaved && linkSaved

                ? "Maintenance task saved successfully."

                : "Task saved. Review its notification reminder.",

            reminderSaved && linkSaved
                ? "success"
                : "warning"

        );

    }
);

function resetTaskForm() {

    editingTask = null;

    get("taskForm").reset();

    get("taskSubmit").textContent =
        "Add Maintenance Task";

    get("cancelEdit").hidden = true;

    setDefaults();

}

get("cancelEdit").addEventListener(
    "click",
    resetTaskForm
);

function editTask(id) {

    const task = read(keys.tasks).find(
        item => item.id === id
    );

    if (!task || task.completed) return;

    editingTask = id;

    get("taskName").value = task.name;
    get("taskArea").value = task.area;
    get("taskCategory").value = task.category;
    get("taskPriority").value = task.priority;

    const due = new Date(task.dueAt);

    get("taskDate").value = localDate(due);
    get("taskTime").value = localTime(due);
    get("taskNotes").value = task.notes || "";

    get("taskReminder").checked =
        Boolean(task.reminderId) &&
        remindersEnabled();

    get("taskSubmit").textContent =
        "Update Task";

    get("cancelEdit").hidden = false;

    get("taskForm").scrollIntoView({
        behavior: "smooth"
    });

}

async function completeTask(id) {

    if (!await confirmAction(

        "Mark this maintenance task as completed?"

    )) return;

    const tasks = read(keys.tasks);

    const task = tasks.find(
        item => item.id === id
    );

    if (!task || task.completed) return;

    task.completed = true;

    task.completedAt =
        new Date().toISOString();

    if (!save(keys.tasks, tasks)) return;

    const stopped =
        stopReminder(task.reminderId);

    if (editingTask === id) {
        resetTaskForm();
    }

    renderAll();

    popup(

        "Task Completed",

        stopped

            ? "Maintenance activity recorded successfully."

            : "Task completed. Review its linked reminder.",

        stopped ? "success" : "warning"

    );

}

async function deleteTask(id) {

    if (!await confirmAction(

        "Delete this maintenance task?"

    )) return;

    const tasks = read(keys.tasks);

    const task = tasks.find(
        item => item.id === id
    );

    if (!task) return;

    if (!stopReminder(task.reminderId)) return;

    if (!save(

        keys.tasks,

        tasks.filter(item => item.id !== id)

    )) return;

    if (editingTask === id) {
        resetTaskForm();
    }

    renderAll();

}

// MANUAL WATERING HISTORY

get("recordForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const area = text("recordArea");
        const volume = numeric("recordVolume");
        const date = text("recordDate");

        if (
            !area ||
            !validVolume(volume) ||
            !date ||
            date > localDate()
        ) {

            return popup(
                "Invalid Record",
                "Enter a valid area, volume and non-future date.",
                "warning"
            );

        }

        const history = read(keys.history);

        history.unshift({

            id: uid(),
            area,
            volume,
            date,
            method: text("recordMethod"),
            notes: text("recordNotes"),
            ...planFields(planContextFor(area)),
            createdAt: new Date().toISOString()

        });

        if (!save(keys.history, history)) return;

        this.reset();

        setDefaults();
        renderAll();

        popup(
            "Watering Saved",
            "Actual watering activity has been recorded."
        );

    }
);

async function deleteRecord(id) {

    if (!await confirmAction(

        "Delete this watering record?"

    )) return;

    if (!save(

        keys.history,

        read(keys.history).filter(
            item => item.id !== id
        )

    )) return;

    renderAll();

}

async function deleteAssessment(id) {

    if (!await confirmAction(

        "Delete this watering assessment?"

    )) return;

    if (!save(

        keys.assessments,

        read(keys.assessments).filter(
            item => item.id !== id
        )

    )) return;

    renderAll();

}

get("clearHistory").addEventListener(
    "click",
    async function () {

        if (!await confirmAction(

            "Delete all watering activity records? " +
            "Saved schedules and tasks will remain."

        )) return;

        if (save(keys.history, [])) {
            renderAll();
        }

    }
);

get("clearAssessments").addEventListener(
    "click",
    async function () {

        if (!await confirmAction(

            "Delete all saved watering assessments?"

        )) return;

        if (save(keys.assessments, [])) {
            renderAll();
        }

    }
);

// SAFE TABLE RENDERING

function addCell(row, value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "";

    row.appendChild(cell);

    return cell;

}

function addButton(cell, label, style, action) {

    const button =
        document.createElement("button");

    button.type = "button";
    button.className = style;
    button.textContent = label;

    button.addEventListener("click", action);

    cell.appendChild(button);

}

function emptyTable(body, columns, message) {

    const row = document.createElement("tr");

    const cell = addCell(row, message);

    cell.colSpan = columns;
    cell.className = "empty";

    body.appendChild(row);

}

function statusOf(item) {

    if (item.completed) return "completed";

    return new Date(item.dueAt).getTime() < Date.now()

        ? "overdue"

        : "pending";

}

function statusCell(row, item) {

    const cell = addCell(row, "");

    const status = statusOf(item);

    const badge =
        document.createElement("span");

    badge.className = "status " + status;

    badge.textContent =

        status.charAt(0).toUpperCase() +
        status.slice(1);

    cell.appendChild(badge);

}

function areaLabel(item) {

    let label = item.area || "Unknown Area";

    if (item.planContext) {

        label +=

            "\nPlan: " +
            (item.planContext.planName || "Saved Plan");

    }

    return label;

}

function showDetails(title, record) {

    let details = "";

    Object.entries(record).forEach(([key, value]) => {

        if (
            value == null ||
            key === "id" ||
            key === "reminderId"
        ) return;

        const label = key.replace(
            /([A-Z])/g,
            " $1"
        );

        details +=

            label.charAt(0).toUpperCase() +
            label.slice(1) + ": " +

            (
                typeof value === "object"
                    ? JSON.stringify(value, null, 2)
                    : String(value)
            ) +

            "\n\n";

    });

    if (typeof Swal !== "undefined") {

        const content =
            document.createElement("div");

        content.style.textAlign = "left";
        content.style.whiteSpace = "pre-wrap";
        content.style.overflowWrap = "anywhere";
        content.style.maxHeight = "420px";
        content.style.overflowY = "auto";
        content.style.fontSize = "13px";

        content.textContent = details;

        return Swal.fire({

            title,
            html: content,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"

        });

    }

    alert(title + "\n\n" + details);

}

function renderSchedules() {

    const body = get("scheduleTable");

    body.replaceChildren();

    const query = text("scheduleSearch");

    const schedules = read(keys.schedules)
        .filter(item => matchesSearch(item, query));

    if (!schedules.length) {

        return emptyTable(
            body,
            6,
            "No matching watering schedules."
        );

    }

    schedules.forEach(item => {

        const row = document.createElement("tr");

        addCell(row, areaLabel(item));

        addCell(
            row,
            number(item.volume) + " L"
        );

        addCell(
            row,
            formatDate(item.dueAt)
        );

        addCell(
            row,
            item.repeat || "none"
        );

        statusCell(row, item);

        const actions = addCell(row, "");

        addButton(
            actions,
            "View",
            "secondary",
            () => showDetails("Watering Schedule", item)
        );

        if (!item.completed) {

            addButton(
                actions,
                "Complete",
                "success",
                () => completeSchedule(item.id)
            );

        }

        addButton(
            actions,
            "Delete",
            "danger",
            () => deleteSchedule(item.id)
        );

        body.appendChild(row);

    });

}

function renderTasks() {

    const body = get("taskTable");

    body.replaceChildren();

    const filter = text("taskFilter");
    const query = text("taskSearch");

    const tasks = read(keys.tasks).filter(item => {

        const status = statusOf(item);

        const matchesStatus =

            filter === "all" ||

            (
                filter === "pending" &&
                !item.completed
            ) ||

            status === filter;

        return matchesStatus &&
            matchesSearch(item, query);

    });

    if (!tasks.length) {

        return emptyTable(
            body,
            6,
            "No matching maintenance tasks."
        );

    }

    tasks.forEach(item => {

        const row = document.createElement("tr");

        addCell(
            row,
            item.name + "\n" +
            (item.category || "")
        );

        addCell(row, areaLabel(item));

        addCell(
            row,
            String(item.priority || "medium")
                .toUpperCase()
        );

        addCell(
            row,
            formatDate(item.dueAt)
        );

        statusCell(row, item);

        const actions = addCell(row, "");

        addButton(
            actions,
            "View",
            "secondary",
            () => showDetails("Maintenance Task", item)
        );

        if (!item.completed) {

            addButton(
                actions,
                "Complete",
                "success",
                () => completeTask(item.id)
            );

            addButton(
                actions,
                "Edit",
                "secondary",
                () => editTask(item.id)
            );

        }

        addButton(
            actions,
            "Delete",
            "danger",
            () => deleteTask(item.id)
        );

        body.appendChild(row);

    });

}

function renderHistory() {

    const body = get("historyTable");

    body.replaceChildren();

    const query = text("historySearch");

    const history = read(keys.history)
        .filter(item => matchesSearch(item, query));

    if (!history.length) {

        return emptyTable(
            body,
            6,
            "No matching watering activities."
        );

    }

    history.forEach(item => {

        const row = document.createElement("tr");

        addCell(row, areaLabel(item));

        addCell(
            row,
            number(item.volume) + " L"
        );

        addCell(row, item.date);
        addCell(row, item.method);
        addCell(row, item.notes || "-");

        const actions = addCell(row, "");

        addButton(
            actions,
            "View",
            "secondary",
            () => showDetails("Watering Activity", item)
        );

        addButton(
            actions,
            "Delete",
            "danger",
            () => deleteRecord(item.id)
        );

        body.appendChild(row);

    });

}

function renderAssessments() {

    const body = get("assessmentTable");

    body.replaceChildren();

    const query = text("assessmentSearch");

    const records = read(keys.assessments)
        .filter(item => matchesSearch(item, query));

    if (!records.length) {

        return emptyTable(
            body,
            6,
            "No matching watering assessments."
        );

    }

    records.forEach(item => {

        const row = document.createElement("tr");

        addCell(row, areaLabel(item));
        addCell(row, item.soil);
        addCell(row, item.status);

        const riskCell =
            addCell(row, item.risk || "Unknown");

        const risk = normalize(item.risk);

        riskCell.style.color =

            risk === "high"
                ? "#fca5a5"
                : risk === "medium"
                    ? "#fde68a"
                    : risk === "low"
                        ? "#86efac"
                        : "#94a3b8";

        addCell(row, formatDate(item.date));

        const actions = addCell(row, "");

        addButton(
            actions,
            "View",
            "secondary",
            () => showDetails("Watering Assessment", item)
        );

        if (item.id) {

            addButton(
                actions,
                "Delete",
                "danger",
                () => deleteAssessment(item.id)
            );

        }

        body.appendChild(row);

    });

}

// SEARCH AND FILTER EVENTS

get("scheduleSearch").addEventListener(
    "input",
    renderSchedules
);

get("taskSearch").addEventListener(
    "input",
    renderTasks
);

get("taskFilter").addEventListener(
    "change",
    renderTasks
);

get("historySearch").addEventListener(
    "input",
    renderHistory
);

get("assessmentSearch").addEventListener(
    "input",
    renderAssessments
);

// DASHBOARD STATISTICS

function renderStats() {

    const history = read(keys.history);
    const schedules = read(keys.schedules);
    const tasks = read(keys.tasks);

    const total = history.reduce((sum, item) => {

        const volume = Number(item.volume);

        return sum + (

            Number.isFinite(volume)
                ? Math.max(0, volume)
                : 0

        );

    }, 0);

    get("totalWater").textContent =
        number(total) + " L";

    get("pendingSchedules").textContent =

        schedules.filter(
            item => !item.completed
        ).length;

    get("pendingTasks").textContent =

        tasks.filter(
            item => !item.completed
        ).length;

    get("completedTasks").textContent =

        tasks.filter(
            item => item.completed
        ).length;

}

// WATER USAGE CHART

function renderChart() {

    const chart = get("waterChart");

    chart.replaceChildren();

    const totals = new Map();

    read(keys.history).forEach(item => {

        const area = String(
            item.area || "Unknown Area"
        ).trim();

        const key = normalize(area);

        const value = Number(item.volume);

        const volume = Number.isFinite(value)
            ? Math.max(0, value)
            : 0;

        const previous = totals.get(key);

        totals.set(key, {

            area: previous ? previous.area : area,

            volume:
                (previous ? previous.volume : 0) +
                volume

        });

    });

    const entries = Array.from(totals.values())

        .sort((a, b) => b.volume - a.volume);

    if (!entries.length) {

        chart.textContent =
            "No water usage data available.";

        return;

    }

    const maximum = Math.max(

        1,

        ...entries.map(item => item.volume)

    );

    entries.forEach(item => {

        const row =
            document.createElement("div");

        row.className = "chart-row";

        const label =
            document.createElement("div");

        label.className = "chart-label";

        const name =
            document.createElement("span");

        name.textContent = item.area;

        const amount =
            document.createElement("strong");

        amount.textContent =
            number(item.volume) + " L";

        label.append(name, amount);

        const track =
            document.createElement("div");

        track.className = "chart-track";

        const fill =
            document.createElement("div");

        fill.className = "chart-fill";

        fill.style.width =

            (item.volume / maximum * 100) + "%";

        track.appendChild(fill);

        row.append(label, track);

        chart.appendChild(row);

    });

}

// EXPORT WATERING HISTORY

get("exportHistory").addEventListener(
    "click",
    function () {

        const history = read(keys.history);

        if (!history.length) {

            return popup(
                "No Records",
                "There is no watering history to export.",
                "warning"
            );

        }

        const content =

            "SMART SUNFLOWER WATERING HISTORY\n" +

            "Exported: " +
            new Date().toLocaleString() +

            "\n\n" +

            history.map(item =>

                "Area: " + item.area +

                "\nPlanting Plan: " +

                (
                    item.planContext
                        ? item.planContext.planName
                        : "Manual record"
                ) +

                "\nWater Used: " +
                item.volume + " L" +

                "\nDate: " + item.date +

                "\nMethod: " + item.method +

                "\nNotes: " + (item.notes || "-") +

                "\n----------------------------\n"

            ).join("\n");

        const blob = new Blob(

            [content],

            {type: "text/plain;charset=utf-8"}

        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            "sunflower-watering-history.txt";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(

            () => URL.revokeObjectURL(url),

            1000

        );

    }
);

// SYSTEM SETTINGS INTEGRATION

function applyReminderSettings() {

    const enabled = remindersEnabled();

    [
        "scheduleReminder",
        "taskReminder"
    ].forEach(id => {

        const field = get(id);

        field.disabled = !enabled;

        if (!enabled) {

            field.checked = false;

            field.title =
                "Reminders are disabled in System Settings.";

        } else {

            field.title = "";

        }

    });

}

// INITIALIZATION

function setDefaults() {

    const future =
        new Date(Date.now() + 3600000);

    get("scheduleDate").min = localDate();

    get("taskDate").min = localDate();

    get("recordDate").max = localDate();

    if (!get("scheduleDate").value) {

        get("scheduleDate").value =
            localDate(future);

    }

    if (!get("scheduleTime").value) {

        get("scheduleTime").value =
            localTime(future);

    }

    if (!get("taskDate").value) {

        get("taskDate").value =
            localDate(future);

    }

    if (!get("taskTime").value) {

        get("taskTime").value =
            localTime(future);

    }

    if (!get("recordDate").value) {

        get("recordDate").value =
            localDate();

    }

    applyReminderSettings();

}

function renderAll() {

    renderStats();
    renderSchedules();
    renderTasks();
    renderHistory();
    renderAssessments();
    renderChart();

}

window.addEventListener(
    "storage",
    function (event) {

        if (
            event.key === keys.plans ||
            event.key === keys.activePlan ||
            event.key === keys.soil ||
            event.key === keys.weather ||
            event.key === null
        ) {

            refreshPlans();
            renderWeather();

            if (
                confirmedWeather &&
                confirmedWeather.signature !==
                weatherSignature(latestWeather())
            ) {

                confirmedWeather = null;

            }

            invalidateAssessment();

        }

        if (
            event.key === keys.settings ||
            event.key === null
        ) {

            applyReminderSettings();

        }

        renderAll();

    }
);

document.addEventListener(
    "visibilitychange",
    function () {

        if (!document.hidden) {

            refreshPlans();
            renderAll();
            renderWeather();
            setDefaults();

        }

    }
);

window.addEventListener(
    "pageshow",
    function () {

        refreshPlans();
        renderAll();
        renderWeather();
        setDefaults();

    }
);

setInterval(function () {

    if (!document.hidden) {

        renderSchedules();
        renderTasks();

    }

}, 60000);

setDefaults();
refreshPlans();
importActivePlantingPlan();
renderWeather();
renderAll();

})();

