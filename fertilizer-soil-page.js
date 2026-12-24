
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
/* STORAGE CONFIGURATION */

const soilKey = "sunflowerSoilHistory";
const fertilizerKey = "sunflowerFertilizerHistory";
const plantingKey = "sunflowerPlantingPlans";

let currentSoil = null;
let currentFertilizer = null;
let connectedPlan = null;

const get = id => document.getElementById(id);

function setText(id, value) {
    get(id).textContent = value;
}

function uniqueId() {
    return Date.now().toString() +
        Math.random().toString(36).slice(2,10);
}

function formatNumber(value) {

    if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(Number(value))
    ) {
        return "--";
    }

    return Number(value).toLocaleString("en-MY", {
        maximumFractionDigits: 4
    });

}

function formatKg(value) {
    return formatNumber(value) + " kg";
}

function notify(title, message, icon = "info") {

    if (typeof Swal !== "undefined") {

        return Swal.fire({
            titleText: title,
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

async function confirmAction(title, message) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({
            titleText: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, continue",
            confirmButtonColor: "#ef4444",
            background: "#1e293b",
            color: "#ffffff"
        });

        return result.isConfirmed;

    }

    return confirm(message);

}

function readStorage(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(data)
            ? data.filter(item =>
                item &&
                typeof item === "object" &&
                !Array.isArray(item)
            )
            : [];

    } catch {

        return [];

    }

}

function saveStorage(key, data) {

    try {

        localStorage.setItem(key, JSON.stringify(data));

        return true;

    } catch {

        notify(
            "Storage Error",
            "Unable to save your information.",
            "error"
        );

        return false;

    }

}

/* OVERVIEW STATISTICS */

function soilColour(score) {

    return score >= 80
        ? "#22c55e"
        : score >= 60
            ? "#facc15"
            : "#ef4444";

}

function updateOverview() {

    const soil = readStorage(soilKey);
    const fertilizer = readStorage(fertilizerKey);

    setText("totalSoil", soil.length);
    setText("totalFertilizer", fertilizer.length);

    const latest = soil[0];

    setText(
        "latestSoilScore",
        latest ? latest.score + "%" : "--"
    );

    setText(
        "latestSoilStatus",
        latest ? latest.status : "No assessment available"
    );

    get("latestSoilScore").style.color =
        latest ? soilColour(latest.score) : "#facc15";

    const highRisk =
        soil.filter(record => Number(record.score) < 60).length +
        fertilizer.filter(record =>
            Number(record.plannedRate) > Number(record.labelRate)
        ).length;

    setText("highRiskCount", highRisk);

    get("highRiskCount").style.color =
        highRisk ? "#ef4444" : "#22c55e";

}

/* PLANTING PLAN INTEGRATION */

function getPlantingPlans() {

    return readStorage(plantingKey).filter(plan =>

        plan.id &&
        typeof plan.planName === "string" &&
        plan.planName.trim() &&
        Number.isFinite(Number(plan.usableArea)) &&
        Number(plan.usableArea) >= 0.1 &&
        Number(plan.usableArea) <= 1000000

    );

}

function getSelectedPlan() {

    return getPlantingPlans().find(plan =>
        String(plan.id) === get("planSelector").value
    ) || null;

}

function displayPlanPreview(plan) {

    setText("linkedName", plan ? plan.planName : "--");

    setText(
        "linkedVariety",
        plan ? plan.variety || "--" : "--"
    );

    setText(
        "linkedArea",
        plan ? formatNumber(plan.usableArea) + " m²" : "--"
    );

    setText(
        "linkedCapacity",
        plan ? formatNumber(plan.capacity) : "--"
    );

    setText(
        "linkedSeeds",
        plan ? formatNumber(plan.seedsNeeded) : "--"
    );

    setText(
        "linkedDate",
        plan ? plan.plantingDate || "--" : "--"
    );

    get("importPlanButton").disabled = !plan;

}

function updatePlanImport() {

    const selector = get("planSelector");
    const previous = selector.value;
    const plans = getPlantingPlans();

    selector.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = plans.length
        ? "Select a planting plan"
        : "No saved planting plans available";

    selector.appendChild(placeholder);

    plans.forEach(plan => {

        const option = document.createElement("option");

        option.value = String(plan.id);

        option.textContent =
            plan.planName + " | " +
            formatNumber(plan.usableArea) + " m²";

        selector.appendChild(option);

    });

    if (plans.some(plan => String(plan.id) === previous)) {

        selector.value = previous;

    } else if (connectedPlan) {

        selector.value = connectedPlan.plantingPlanId;

    }

    selector.disabled = plans.length === 0;

    displayPlanPreview(getSelectedPlan());

    if (connectedPlan) {

        const saved = plans.find(plan =>
            String(plan.id) === connectedPlan.plantingPlanId
        );

        if (
            !saved ||
            saved.planName !== connectedPlan.plantingPlanName ||
(saved.areaName || saved.planName) !== connectedPlan.areaName ||
            Number(saved.usableArea) !== connectedPlan.plantingArea ||
            saved.variety !== connectedPlan.variety ||
            saved.capacity !== connectedPlan.plantCapacity ||
            saved.plantingDate !== connectedPlan.plantingDate
        ) {

            disconnectPlantingPlan(
                "The connected plan was removed or changed. Import it again."
            );

        }

    }

}

function updateConnectionStatus(message) {

    if (connectedPlan) {

        setText(
            "planImportInfo",
            "✓ Connected to " +
            connectedPlan.plantingPlanName +
            " | " +
            connectedPlan.variety +
            " | " +
            formatNumber(connectedPlan.plantingArea) +
            " m²"
        );

        get("planImportInfo").style.color = "#86efac";
        get("planImportInfo").style.borderColor = "#166534";

        setText(
            "fertilizerPlanInfo",
            connectedPlan.plantingPlanName +
            " — " +
            formatNumber(connectedPlan.plantingArea) +
            " m²"
        );

    } else {

        setText(
            "planImportInfo",
            message ||
            "No planting plan connected. Manual assessments remain available."
        );

        get("planImportInfo").style.color = "#cbd5e1";
        get("planImportInfo").style.borderColor = "#475569";

        setText(
            "fertilizerPlanInfo",
            "Enter an area manually or import a planting plan."
        );

    }

}

function importPlantingPlan(plan, showMessage = true) {

    if (!plan) return;
try {

    localStorage.setItem(
        "sunflowerActivePlantingPlanId",
        String(plan.id)
    );

} catch {

    notify(
        "Storage Error",
        "Unable to synchronize the active planting plan.",
        "error"
    );

    return;

}

    connectedPlan = {

        plantingPlanId: String(plan.id),

        plantingPlanName: plan.planName,

areaName: plan.areaName || plan.planName,

        variety: plan.variety || "Unknown Variety",

        varietyId: plan.varietyId || "",

        plantingArea: Number(plan.usableArea),

        plantCapacity: plan.capacity,

        seedsNeeded: plan.seedsNeeded,

        plantingDate: plan.plantingDate,

        importedAt: new Date().toISOString()

    };

    get("planSelector").value = String(plan.id);

    get("areaName").value = connectedPlan.areaName;

    get("plantingArea").value = Number(plan.usableArea);

    resetSoilResults();
    resetFertilizerResults();

    displayPlanPreview(plan);
    updateConnectionStatus();

    if (showMessage) {

        notify(
            "Planting Plan Connected",
            plan.planName +
            " has been imported into both assessment forms.",
            "success"
        );

    }

}

function disconnectPlantingPlan(message) {

    connectedPlan = null;

    resetSoilResults();
    resetFertilizerResults();

    updateConnectionStatus(message);

}

get("planSelector").addEventListener("change", () => {

    displayPlanPreview(getSelectedPlan());

});

get("importPlanButton").addEventListener("click", async () => {

    const plan = getSelectedPlan();

    if (!plan) {

        notify(
            "Planting Plan Required",
            "Select a saved planting plan.",
            "warning"
        );

        return;

    }

    const confirmed = await confirmAction(
        "Import Planting Plan?",
        "Import " + plan.planName +
        " and replace the current area name and planting area?"
    );

    if (!confirmed) return;

    const latest = getPlantingPlans().find(item =>
        String(item.id) === String(plan.id)
    );

    if (latest) {

        importPlantingPlan(latest);

    } else {

        updatePlanImport();

        notify(
            "Plan Unavailable",
            "The selected plan is no longer available.",
            "warning"
        );

    }

});

get("refreshPlans").addEventListener("click", () => {

    updatePlanImport();

    notify(
        "Planting Plans Refreshed",
        "Available saved planting plans have been updated.",
        "success"
    );

});

get("disconnectPlan").addEventListener("click", () => {

    disconnectPlantingPlan(
        "Planting plan disconnected. Imported values remain available for manual use."
    );

});
function importIncomingPlan() {

    const params = new URLSearchParams(location.search);

    const incomingId =
        params.get("plan") ||
        params.get("planId") ||
        params.get("plantingPlanId");

    let activePlanId = "";

    try {

        activePlanId = localStorage.getItem(
            "sunflowerActivePlantingPlanId"
        ) || "";

    } catch {

        activePlanId = "";

    }

    const selectedId = incomingId || activePlanId;

    if (!selectedId) return;

    const plan = getPlantingPlans().find(item =>
        String(item.id) === String(selectedId)
    );

    if (plan) {

        importPlantingPlan(plan, false);

    } else {

        notify(
            "Planting Plan Unavailable",
            "The requested or active planting plan is no longer available. Select another saved plan.",
            "warning"
        );

    }

}

function getSoilContext(areaName) {

    if (
        connectedPlan &&
        areaName === connectedPlan.areaName
    ) {

        return { ...connectedPlan };

    }

    return {};

}

function getFertilizerContext(area) {

    if (
        connectedPlan &&
        area === connectedPlan.plantingArea
    ) {

        return {
            ...connectedPlan,
            areaName: connectedPlan.areaName
        };

    }

    return {};

}


/* SMART SOIL ASSESSMENT */

get("soilForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const areaName = get("areaName").value.trim();
    const soilType = get("soilType").value;
    const ph = Number(get("ph").value);
    const drainage = get("drainage").value;
    const organic = get("organic").value;

    if (
        !areaName ||
        !this.checkValidity() ||
        !Number.isFinite(ph) ||
        ph < 0 ||
        ph > 14
    ) {

        notify(
            "Invalid Input",
            "Complete all soil assessment details.",
            "error"
        );

        return;

    }

    let score = 0;
    let phResult = "";
    const advice = [];

    if (ph >= 6 && ph <= 7.5) {

        score += 40;

        phResult = "Generally suitable pH range for sunflowers.";

    } else if (ph >= 5.5 && ph < 6) {

        score += 25;

        phResult = "Slightly acidic soil.";

        advice.push(
            "Obtain a soil test before adjusting soil acidity."
        );

    } else if (ph > 7.5 && ph <= 8) {

        score += 25;

        phResult = "Moderately alkaline soil.";

        advice.push(
            "Review nutrient availability and soil management options."
        );

    } else {

        score += 5;

        phResult = "Soil pH may be unsuitable for sunflowers.";

        advice.push(
            "Obtain a reliable soil test before attempting pH correction."
        );

    }

    const soilRules = {

        loam: [
            25,
            "Loam soil generally provides balanced drainage and moisture retention."
        ],

        sandy: [
            15,
            "Consider appropriate organic matter to improve moisture retention."
        ],

        clay: [
            12,
            "Review drainage and soil compaction before planting."
        ],

        silt: [
            18,
            "Protect soil structure and prevent excessive compaction."
        ],

        unknown: [
            10,
            "Identify the soil type for a more reliable assessment."
        ]

    };

    const rule = soilRules[soilType];

    if (!rule) return;

    score += rule[0];

    advice.push(rule[1]);

    if (drainage === "good") {

        score += 25;

        advice.push(
            "Maintain good drainage and avoid waterlogging."
        );

    } else if (drainage === "moderate") {

        score += 15;

        advice.push(
            "Inspect the planting area for standing water after rainfall."
        );

    } else {

        score += 5;

        advice.push(
            "Improve drainage before planting to reduce root stress."
        );

    }

    if (organic === "high") {

        score += 10;

    } else if (organic === "moderate") {

        score += 8;

    } else if (organic === "low") {

        score += 3;

        advice.push(
            "Consider appropriate mature compost based on soil conditions."
        );

    } else {

        score += 5;

        advice.push(
            "Consider testing soil organic matter."
        );

    }

    if (ph < 5.5 || ph > 8 || drainage === "poor") {

        score = Math.min(score, 59);

    }

    const status = score >= 80
        ? "Generally Suitable"
        : score >= 60
            ? "Needs Improvement"
            : "Poor Soil Suitability";

    const color = soilColour(score);

    currentSoil = {

        id: uniqueId(),

        areaName,
        soilType,
        ph,
        drainage,
        organic,
        score,
        status,

        advice: advice.join(" "),

        ...getSoilContext(areaName),

        date: new Date().toLocaleString(),

        createdAt: new Date().toISOString()

    };

    setText("soilScore", score + "%");

    get("soilScore").style.color = color;

    get("progressBar").style.width = score + "%";

    get("progressBar").style.background = color;

    setText("soilStatus", status);

    get("soilStatus").style.color = color;

    get("phMarker").style.display = "block";

    get("phMarker").style.left = (ph / 14 * 100) + "%";

    setText("phValue", "pH " + ph);

    setText("phResult", phResult);

    setText("soilAdvice", currentSoil.advice);

    setText(
        "soilPlanResult",
        currentSoil.plantingPlanId
            ? currentSoil.plantingPlanName +
              " | " + currentSoil.variety
            : "Manual soil assessment."
    );

    get("saveSoilButton").disabled = false;

    if (score < 60) {

        notify(
            "Soil Suitability Warning",
            "Review the identified soil limitations before planting.",
            "warning"
        );

    }

});

/* NUTRIENT DEFICIENCY CHECKER */

const nutrientData = {

    nitrogen: {
        name: "Possible Nitrogen Deficiency",
        advice:
            "Pale older leaves may indicate nitrogen deficiency. Confirm soil nutrient levels before selecting fertilizer."
    },

    phosphorus: {
        name: "Possible Phosphorus Deficiency",
        advice:
            "Purple or dark leaves may indicate phosphorus stress. Temperature and plant genetics may also cause similar symptoms."
    },

    potassium: {
        name: "Possible Potassium Deficiency",
        advice:
            "Scorched leaf edges may indicate potassium deficiency. Check soil moisture, salinity and nutrient levels."
    },

    iron: {
        name: "Possible Iron Deficiency",
        advice:
            "Yellow young leaves with green veins may indicate limited iron availability. Check soil pH and confirm the cause."
    },

    magnesium: {
        name: "Possible Magnesium Deficiency",
        advice:
            "Yellowing between veins on older leaves may indicate magnesium deficiency. Consider soil or tissue testing."
    },

    unknown: {
        name: "Uncertain Nutrient Condition",
        advice:
            "Inspect soil conditions and obtain suitable testing before applying fertilizer."
    }

};

get("nutrientForm").addEventListener("submit", event => {

    event.preventDefault();

    const result = nutrientData[get("symptom").value];

    if (!result) return;

    setText("nutrientResult", result.name);

    setText("nutrientAdvice", result.advice);

});

function resetNutrientResults() {

    setText("nutrientResult", "Waiting for Analysis");

    setText(
        "nutrientAdvice",
        "Select an observed symptom to receive guidance."
    );

}

get("nutrientForm").addEventListener(
    "reset", resetNutrientResults
);

get("nutrientForm").addEventListener(
    "change", resetNutrientResults
);

/* SMART FERTILIZER CALCULATOR */

get("fertilizerForm").addEventListener(
    "submit", function(event) {

    event.preventDefault();

    const name = get("fertilizerName").value.trim();

    const area = Number(get("plantingArea").value);

    const labelRate = Number(get("labelRate").value);

    const plannedRate = Number(get("plannedRate").value);

    const nitrogen = Number(get("nitrogen").value);

    const phosphorus = Number(get("phosphorus").value);

    const potassium = Number(get("potassium").value);

    const values = [
        area,
        labelRate,
        plannedRate,
        nitrogen,
        phosphorus,
        potassium
    ];

    if (
        !name ||
        !this.checkValidity() ||
        !values.every(Number.isFinite) ||
        area <= 0 ||
        labelRate <= 0 ||
        plannedRate < 0
    ) {

        notify(
            "Invalid Input",
            "Complete all fertilizer information correctly.",
            "error"
        );

        return;

    }

    if (nitrogen + phosphorus + potassium > 100.00000001) {

        notify(
            "Invalid NPK Composition",
            "Combined NPK percentages cannot exceed 100%.",
            "error"
        );

        return;

    }

    const quantity = area * plannedRate / 1000;

    const labelQuantity = area * labelRate / 1000;

    const nitrogenAmount = quantity * nitrogen / 100;

    const phosphorusAmount = quantity * phosphorus / 100;

    const potassiumAmount = quantity * potassium / 100;

    let risk;
    let color;
    let advice;

    if (plannedRate > labelRate) {

        risk = "HIGH — Above Label Rate";

        color = "#ef4444";

        advice =
            "The planned application exceeds the entered label rate. Reduce the planned quantity and verify product instructions.";

    } else if (plannedRate === 0) {

        risk = "No Application Planned";

        color = "#94a3b8";

        advice =
            "No fertilizer application is currently planned.";

    } else {

        risk = "Within Entered Label Rate";

        color = "#22c55e";

        advice =
            "The planned rate does not exceed the entered label rate. Confirm soil nutrient requirements and product suitability before application.";

    }

    const context = getFertilizerContext(area);

    const soilRecords = readStorage(soilKey);

    const relatedSoil = context.plantingPlanId
        ? soilRecords.find(record =>
            record.plantingPlanId === context.plantingPlanId
        )
        : null;

    if (relatedSoil && Number(relatedSoil.score) < 60) {

        advice +=
            " The connected planting plan has a saved poor soil suitability assessment. Review soil limitations before applying fertilizer.";

    }

    currentFertilizer = {

        id: uniqueId(),

        name,
        area,
        labelRate,
        plannedRate,
        quantity,
        labelQuantity,
        nitrogen,
        phosphorus,
        potassium,
        nitrogenAmount,
        phosphorusAmount,
        potassiumAmount,
        risk,
        advice,

        ...context,

        relatedSoilId: relatedSoil
            ? relatedSoil.id || null
            : null,

        date: new Date().toLocaleString(),

        createdAt: new Date().toISOString()

    };

    setText("fertilizerQuantity", formatKg(quantity));

    setText("labelQuantity", formatKg(labelQuantity));

    setText(
        "nitrogenResult",
        nitrogen + "% | " + formatKg(nitrogenAmount)
    );

    setText(
        "phosphorusResult",
        phosphorus + "% | " + formatKg(phosphorusAmount)
    );

    setText(
        "potassiumResult",
        potassium + "% | " + formatKg(potassiumAmount)
    );

    get("nitrogenBar").style.width = nitrogen + "%";

    get("phosphorusBar").style.width = phosphorus + "%";

    get("potassiumBar").style.width = potassium + "%";

    setText("fertilizerRisk", risk);

    get("fertilizerRisk").style.color = color;

    get("fertilizerRiskBox").style.borderColor = color;

    setText(
        "rateComparison",
        "Planned application: " +
        formatNumber(plannedRate / labelRate * 100) +
        "% of the entered label rate."
    );

    setText("fertilizerAdvice", advice);

    setText(
        "fertilizerPlanResult",
        context.plantingPlanId
            ? context.plantingPlanName +
              " | " + formatNumber(area) + " m²"
            : "Manual fertilizer calculation."
    );

    get("saveFertilizerButton").disabled = false;

    if (plannedRate > labelRate) {

        notify(
            "Fertilizer Application Warning",
            "The planned application exceeds the entered product label rate.",
            "warning"
        );

    }

});

/* RESET RESULTS */

function resetSoilResults() {

    currentSoil = null;

    setText("soilScore", "--%");

    get("soilScore").style.color = "#facc15";

    get("progressBar").style.width = "0%";

    setText("soilStatus", "Waiting for Assessment");

    get("soilStatus").style.color = "#ffffff";

    get("phMarker").style.display = "none";

    setText("phValue", "pH --");

    setText("phResult", "Not analyzed yet.");

    setText(
        "soilAdvice",
        "Complete the soil assessment to receive recommendations."
    );

    setText(
        "soilPlanResult",
        connectedPlan
            ? "Selected plan: " + connectedPlan.plantingPlanName
            : "No planting plan connected."
    );

    get("saveSoilButton").disabled = true;

}

function resetFertilizerResults() {

    currentFertilizer = null;

    [
        "fertilizerQuantity",
        "labelQuantity",
        "nitrogenResult",
        "phosphorusResult",
        "potassiumResult"
    ].forEach(id => setText(id, "--"));

    [
        "nitrogenBar",
        "phosphorusBar",
        "potassiumBar"
    ].forEach(id => get(id).style.width = "0%");

    setText(
        "fertilizerRisk",
        "Waiting for Calculation"
    );

    get("fertilizerRisk").style.color = "#facc15";

    get("fertilizerRiskBox").style.borderColor = "#334155";

    setText(
        "rateComparison",
        "No application rate calculated."
    );

    setText(
        "fertilizerAdvice",
        "Complete the calculator to receive guidance."
    );

    setText(
        "fertilizerPlanResult",
        connectedPlan
            ? "Selected plan: " + connectedPlan.plantingPlanName
            : "No planting plan connected."
    );

    get("saveFertilizerButton").disabled = true;

}

get("soilForm").addEventListener("input", event => {

   if (
    event.target.id === "areaName" &&
    connectedPlan &&
    get("areaName").value.trim() !==
    connectedPlan.areaName
) {

    disconnectPlantingPlan(
        "Planting area name changed. Plan disconnected."
    );

}
    resetSoilResults();

});

get("fertilizerForm").addEventListener("input", event => {

    if (
        event.target.id === "plantingArea" &&
        connectedPlan &&
        Number(get("plantingArea").value) !==
        connectedPlan.plantingArea
    ) {

        disconnectPlantingPlan(
            "Planting area changed. Plan disconnected."
        );

    }

    resetFertilizerResults();

});

get("soilForm").addEventListener("reset", () => {

    disconnectPlantingPlan(
        "Soil assessment reset. Planting plan disconnected."
    );

});

get("fertilizerForm").addEventListener("reset", () => {

    disconnectPlantingPlan(
        "Calculator reset. Planting plan disconnected."
    );

});

/* SAVE RECORDS */

function saveRecord(key, record, buttonId, title) {

    if (!record) return;

    const history = readStorage(key);

    if (history.some(item => item.id === record.id)) {

        get(buttonId).disabled = true;

        notify(
            "Already Saved",
            "This record has already been saved.",
            "info"
        );

        return;

    }

    history.unshift(record);

    if (saveStorage(key, history)) {

        get(buttonId).disabled = true;

        displayHistory();

        notify(
            title,
            "Your record has been saved successfully.",
            "success"
        );

    }

}

get("saveSoilButton").addEventListener("click", () => {

    saveRecord(
        soilKey,
        currentSoil,
        "saveSoilButton",
        "Soil Assessment Saved"
    );

});

get("saveFertilizerButton").addEventListener("click", () => {

    saveRecord(
        fertilizerKey,
        currentFertilizer,
        "saveFertilizerButton",
        "Fertilizer Calculation Saved"
    );

});

/* HISTORY MANAGEMENT */

function createLine(parent, value) {

    const line = document.createElement("div");

    line.textContent = value;

    parent.appendChild(line);

}

function createButton(text, className, action) {

    const button = document.createElement("button");

    button.textContent = text;

    button.className = className;

    button.type = "button";

    button.addEventListener("click", action);

    return button;

}

function getSoilDetails(record) {

    return [

        "Area: " + record.areaName,

        "Soil Type: " + record.soilType,

        "Measured pH: " + record.ph,

        "Drainage: " + record.drainage,

        "Organic Matter: " + record.organic,

        "Suitability: " + record.score + "%",

        "Status: " + record.status,

        "Connected Plan: " +
        (record.plantingPlanName || "Manual assessment"),

        "Saved: " + record.date

    ];

}

function getFertilizerDetails(record) {

    return [

        "Product: " + record.name,

        "Planting Area: " +
        formatNumber(record.area) + " m²",

        "Label Rate: " +
        formatNumber(record.labelRate) + " g/m²",

        "Planned Rate: " +
        formatNumber(record.plannedRate) + " g/m²",

        "Planned Quantity: " +
        formatKg(record.quantity),

        "Label Quantity: " +
        formatKg(record.labelQuantity),

        "Nitrogen: " +
        formatKg(record.nitrogenAmount),

        "Phosphate: " +
        formatKg(record.phosphorusAmount),

        "Potash: " +
        formatKg(record.potassiumAmount),

        "Risk: " + record.risk,

        "Connected Plan: " +
        (record.plantingPlanName || "Manual calculation"),

        "Saved: " + record.date

    ];

}

async function deleteRecord(key, record) {

    const confirmed = await confirmAction(
        "Delete Record?",
        "This saved record will be permanently removed."
    );

    if (!confirmed) return;

    const history = readStorage(key);

    const index = history.findIndex(item =>
        record.id
            ? item.id === record.id
            : JSON.stringify(item) === JSON.stringify(record)
    );

    if (index < 0) {

        displayHistory();

        return;

    }

    history.splice(index, 1);

    if (saveStorage(key, history)) {

        if (
            key === soilKey &&
            currentSoil &&
            currentSoil.id === record.id
        ) {

            resetSoilResults();

        }

        if (
            key === fertilizerKey &&
            currentFertilizer &&
            currentFertilizer.id === record.id
        ) {

            resetFertilizerResults();

        }

        displayHistory();

        notify(
            "Record Deleted",
            "The selected record has been removed.",
            "success"
        );

    }

}

function renderHistory(type) {

    const isSoil = type === "soil";

    const key = isSoil ? soilKey : fertilizerKey;

    const list = get(
        isSoil ? "soilHistory" : "fertilizerHistory"
    );

    const search = get(
        isSoil ? "soilSearch" : "fertilizerSearch"
    ).value.toLowerCase().trim();

    const filter = get(
        isSoil ? "soilFilter" : "fertilizerFilter"
    ).value;

    const records = readStorage(key).filter(record => {

        const searchable = [

            record.areaName,
            record.name,
            record.plantingPlanName,
            record.variety,
            record.status,
            record.risk

        ].join(" ").toLowerCase();

        if (!searchable.includes(search)) return false;

        if (filter === "all") return true;

        if (isSoil) {

            const score = Number(record.score);

            if (filter === "good") return score >= 80;

            if (filter === "moderate") {
                return score >= 60 && score < 80;
            }

            if (filter === "poor") return score < 60;

        } else {

            const planned = Number(record.plannedRate);

            const label = Number(record.labelRate);

            if (filter === "high") return planned > label;

            if (filter === "none") return planned === 0;

            if (filter === "within") {
                return planned > 0 && planned <= label;
            }

        }

        return false;

    });

    list.replaceChildren();

    if (!records.length) {

        const empty = document.createElement("div");

        empty.className = "empty";

        empty.textContent = "No matching saved records.";

        list.appendChild(empty);

        return;

    }

    records.forEach(record => {

        const item = document.createElement("div");

        item.className = "history-item";

        const highRisk = isSoil
            ? Number(record.score) < 60
            : Number(record.plannedRate) > Number(record.labelRate);

        item.style.borderLeftColor =
            highRisk ? "#ef4444" : "#facc15";

        const title = document.createElement("strong");

        title.textContent = isSoil
            ? "🪴 " + record.areaName
            : "🧪 " + record.name;

        item.appendChild(title);

        const details = isSoil
            ? getSoilDetails(record)
            : getFertilizerDetails(record);

        details.forEach(line => createLine(item, line));

        const actions = document.createElement("div");

        actions.className = "history-actions";

        actions.appendChild(
            createButton(
                "View Details",
                "secondary",
                () => notify(
                    isSoil
                        ? "Soil Assessment Details"
                        : "Fertilizer Calculation Details",
                    details.join("\n") +
                    "\n\nRecommendations:\n" +
                    (record.advice || "No additional advice."),
                    "info"
                )
            )
        );

        actions.appendChild(
            createButton(
                "Delete Record",
                "danger",
                () => deleteRecord(key, record)
            )
        );

        item.appendChild(actions);

        list.appendChild(item);

    });

}

function displayHistory() {

    updateOverview();

    renderHistory("soil");

    renderHistory("fertilizer");

}

async function clearHistory(key) {

    if (!readStorage(key).length) {

        notify(
            "No Saved Records",
            "There are no records to clear.",
            "info"
        );

        return;

    }

    const confirmed = await confirmAction(
        "Clear History?",
        "All records in this category will be permanently deleted."
    );

    if (!confirmed) return;

    if (saveStorage(key, [])) {

        if (key === soilKey) {

            resetSoilResults();

        } else {

            resetFertilizerResults();

        }

        displayHistory();

        notify(
            "History Cleared",
            "All records in this category have been removed.",
            "success"
        );

    }

}

get("clearSoilButton").addEventListener("click", () => {

    clearHistory(soilKey);

});

get("clearFertilizerButton").addEventListener("click", () => {

    clearHistory(fertilizerKey);

});

get("soilSearch").addEventListener("input", () => {

    renderHistory("soil");

});

get("soilFilter").addEventListener("change", () => {

    renderHistory("soil");

});

get("fertilizerSearch").addEventListener("input", () => {

    renderHistory("fertilizer");

});

get("fertilizerFilter").addEventListener("change", () => {

    renderHistory("fertilizer");

});

/* AUTOMATIC DATA REFRESH */

window.addEventListener("storage", event => {

    if (
        event.key === plantingKey ||
        event.key === null
    ) {

        updatePlanImport();

    }

    if (
        event.key === soilKey ||
        event.key === fertilizerKey ||
        event.key === null
    ) {

        displayHistory();

    }

});

document.addEventListener("visibilitychange", () => {

    if (!document.hidden) {

        updatePlanImport();

        displayHistory();

    }

});

/* INITIALIZE SYSTEM */

updatePlanImport();

importIncomingPlan();

displayHistory();

