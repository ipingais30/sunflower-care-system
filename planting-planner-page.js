

/* ACCOUNT SESSION PROTECTION */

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

if (!requireAccount()) {

    throw new Error(
        "Valid account session required."
    );

}
/* SUNFLOWER VARIETIES */

const varieties = {
    mammoth: {
        name: "Mammoth Sunflower",
        plant: 60, row: 75,
        minDays: 80, maxDays: 120
    },
    teddy: {
        name: "Teddy Bear Sunflower",
        plant: 30, row: 45,
        minDays: 60, maxDays: 85
    },
    sunspot: {
        name: "Sunspot Sunflower",
        plant: 30, row: 45,
        minDays: 60, maxDays: 80
    },
    velvet: {
        name: "Velvet Queen Sunflower",
        plant: 45, row: 60,
        minDays: 70, maxDays: 100
    },
    autumn: {
        name: "Autumn Beauty Sunflower",
        plant: 45, row: 60,
        minDays: 75, maxDays: 100
    },
    procut: {
        name: "ProCut Orange Sunflower",
        plant: 20, row: 30,
        minDays: 50, maxDays: 65
    },
    custom: {
        name: "Custom Variety",
        plant: 45, row: 60,
        minDays: null, maxDays: null
    }
};
/* STORAGE KEYS */

const storageKey = "sunflowerPlantingPlans";
const seedHistoryKey = "sunflowerSeedHistory";
const sunlightKey = "sunflowerSunlightHistory";
const soilKey = "sunflowerSoilHistory";
const activePlanKey = "sunflowerActivePlantingPlanId";

let currentPlan = null;
let importedSeed = null;
let importedSunlight = null;
let importedSoil = null;

const canvas = document.getElementById("gardenCanvas");
const ctx = canvas.getContext("2d");

function get(id) {
    return document.getElementById(id);
}

function validNumber(value, min, max) {
    return value !== null &&
        value !== undefined &&
        String(value).trim() !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) >= min &&
        Number(value) <= max;
}

function number(value) {
    return Number(value || 0).toLocaleString("en-MY", {
        maximumFractionDigits: 2
    });
}

function money(value) {
    return new Intl.NumberFormat("en-MY", {
        style: "currency",
        currency: "MYR"
    }).format(Number(value) || 0);
}

function setToday() {
    const today = new Date();

    get("plantingDate").value =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");
}

function notify(title, message, icon) {
    if (typeof Swal !== "undefined") {
        return Swal.fire({
            titleText: title,
            text: message,
            icon: icon,
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"
        });
    }

    alert(title + "\n" + message);
    return Promise.resolve();
}

async function askConfirmation(title, message) {
    if (typeof Swal !== "undefined") {
        const result = await Swal.fire({
            titleText: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, continue",
            confirmButtonColor: "#ca8a04",
            background: "#1e293b",
            color: "#ffffff"
        });

        return result.isConfirmed;
    }

    return confirm(message);
}

/* STORAGE FUNCTIONS */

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

function getHistory() {
    return readStorage(storageKey);
}

function saveHistory(data) {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(data)
        );
        return true;
    } catch {
        notify(
            "Storage Error",
            "Unable to save planting plans.",
            "error"
        );
        return false;
    }
}

function setActivePlan(id) {
    try {
        localStorage.setItem(activePlanKey, String(id));
        return true;
    } catch {
        notify(
            "Storage Error",
            "Unable to select the active planting plan.",
            "error"
        );
        return false;
    }
}

function removeActivePlan(id) {
    try {
        if (
            id === undefined ||
            localStorage.getItem(activePlanKey) === String(id)
        ) {
            localStorage.removeItem(activePlanKey);
        }
    } catch {
        /* Storage may be unavailable. */
    }
}

/* OVERVIEW STATISTICS */

function updateOverview() {
    const history = getHistory();
    const latest = history[0];

    get("totalPlans").textContent = number(history.length);

    get("latestCapacity").textContent =
        latest ? number(latest.capacity) : "--";

    get("latestSeeds").textContent =
        latest ? number(latest.seedsNeeded) : "--";

    get("latestBudget").textContent =
        latest ? money(latest.totalCost) : "--";
}

/* CONNECTED DATA */

function getLatestSeedSelection() {
    return readStorage(seedHistoryKey).find(record =>
        Object.prototype.hasOwnProperty.call(
            varieties, record.seedId
        ) &&
        validNumber(record.score, 0, 100)
    ) || null;
}

function getLatestSunlight() {
    return readStorage(sunlightKey).find(record =>
        validNumber(record.hours, 0, 24)
    ) || null;
}

function getLatestSoil() {
    return readStorage(soilKey).find(record =>
        validNumber(record.ph, 0, 14) &&
        validNumber(record.score, 0, 100)
    ) || null;
}

function setConnectionStatus(id, text, type) {
    const element = get(id);

    element.textContent = text;

    element.className =
        "connection-status" + (type ? " " + type : "");
}

function updateConnections() {
    const seed = getLatestSeedSelection();
    const sunlight = getLatestSunlight();
    const soil = getLatestSoil();

    get("importSeedButton").disabled = !seed;
    get("importSunlightButton").disabled = !sunlight;
    get("importSoilButton").disabled = !soil;

    if (seed) {
        setConnectionStatus(
            "seedStatus", "Data Available", "connected"
        );

        get("seedConnectionInfo").textContent =
            varieties[seed.seedId].name +
            " | Compatibility: " + seed.score + "%" +
            " | Saved: " + (seed.date || "Unknown");
    } else {
        setConnectionStatus("seedStatus", "No Data", "");

        get("seedConnectionInfo").textContent =
            "Save a recommendation in Smart Seed Selection first.";
    }

    if (sunlight) {
        setConnectionStatus(
            "sunlightStatus",
            "Data Available",
            Number(sunlight.hours) < 6
                ? "warning" : "connected"
        );

        get("sunlightConnectionInfo").textContent =
            (sunlight.location || "Unnamed area") +
            " | Direct sunlight: " + sunlight.hours +
            " hours | Saved: " +
            (sunlight.date || "Unknown");
    } else {
        setConnectionStatus("sunlightStatus", "No Data", "");

        get("sunlightConnectionInfo").textContent =
            "Save an assessment in Smart Sunlight Advisor first.";
    }

    if (soil) {
        setConnectionStatus(
            "soilStatus", "Data Available",
            Number(soil.score) < 60
                ? "warning" : "connected"
        );

        get("soilConnectionInfo").textContent =
            (soil.areaName || "Unnamed area") +
            " | pH: " + soil.ph +
            " | Score: " + soil.score + "%" +
            " | Saved: " + (soil.date || "Unknown");
    } else {
        setConnectionStatus("soilStatus", "No Data", "");

        get("soilConnectionInfo").textContent =
            "Save a soil assessment in Fertilizer & Soil Assistant first.";
    }
}

/* IMPORTED DATA DISPLAY */

function updateImportedInfo() {
    get("seedImportInfo").textContent = importedSeed
        ? "🌱 Seed: " + importedSeed.name +
          " | Compatibility: " + importedSeed.score + "%" +
          " | Saved: " + (importedSeed.date || "Unknown")
        : "No seed recommendation imported.";

    get("sunlightImportInfo").textContent = importedSunlight
        ? "☀️ Sunlight: " + importedSunlight.hours +
          " hours | Area: " +
          (importedSunlight.location || "Unknown") +
          " | Saved: " + (importedSunlight.date || "Unknown")
        : "No sunlight assessment imported.";

    get("soilImportInfo").textContent = importedSoil
        ? "🪴 Soil: pH " + importedSoil.ph +
          " | Score: " + importedSoil.score + "%" +
          " | Area: " + (importedSoil.areaName || "Unknown") +
          " | Saved: " + (importedSoil.date || "Unknown")
        : "No soil assessment imported.";
}

function normalizeArea(value) {
    return String(value || "").trim().toLowerCase();
}

async function confirmAreaImport(area) {
    const currentArea = get("areaName").value.trim();

    if (
        currentArea &&
        area &&
        normalizeArea(currentArea) !== normalizeArea(area)
    ) {
        return askConfirmation(
            "Different Planting Area",
            "The assessment belongs to " + area +
            ", but your current area is " + currentArea +
            ". Import only if this assessment is relevant."
        );
    }

    return true;
}

/* IMPORT SEED SELECTION */

get("importSeedButton").addEventListener("click", function() {
    const seed = getLatestSeedSelection();

    if (!seed) {
        updateConnections();
        return;
    }

    const variety = varieties[seed.seedId];

    importedSeed = {
        seedId: seed.seedId,
        name: variety.name,
        score: Number(seed.score),
        purpose: seed.purpose || "",
        space: seed.space || "",
        sunlight: validNumber(seed.sunlight, 0, 24)
            ? Number(seed.sunlight) : null,
        date: seed.date || "",
        sourceId: seed.id || null
    };

    get("variety").value = seed.seedId;
    get("plantSpacing").value = variety.plant;
    get("rowSpacing").value = variety.row;

    if (!get("areaName").value.trim() && seed.areaName) {
        get("areaName").value =
            String(seed.areaName).slice(0, 100);
    }

    clearResults();
    updateImportedInfo();

    notify(
        "Seed Recommendation Imported",
        variety.name + " and example spacing have been imported.",
        "success"
    );
});

/* IMPORT SUNLIGHT */

get("importSunlightButton").addEventListener(
    "click", async function() {

    const sunlight = getLatestSunlight();

    if (!sunlight) {
        updateConnections();
        return;
    }

    if (!await confirmAreaImport(sunlight.location)) return;

    importedSunlight = {
sourceId: sunlight.id || null,
        location: sunlight.location || "",
        hours: Number(sunlight.hours),
        risk: sunlight.risk || "",
        status: sunlight.status || "",
        score: validNumber(sunlight.score, 0, 100)
            ? Number(sunlight.score) : null,
        date: sunlight.date || ""
    };

    if (!get("areaName").value.trim()) {
        get("areaName").value =
            String(sunlight.location || "").slice(0, 100);
    }

    clearResults();
    updateImportedInfo();

    notify(
        "Sunlight Assessment Imported",
        "Direct sunlight information has been added to your plan.",
        "success"
    );
});

/* IMPORT SOIL */

get("importSoilButton").addEventListener(
    "click", async function() {

    const soil = getLatestSoil();

    if (!soil) {
        updateConnections();
        return;
    }

    if (!await confirmAreaImport(soil.areaName)) return;

    importedSoil = {
sourceId: soil.id || null,
sourcePlanId: soil.plantingPlanId ||
    soil.planId || null,
        areaName: soil.areaName || "",
        ph: Number(soil.ph),
        score: Number(soil.score),
        status: soil.status || "",
        soilType: soil.soilType || "",
        drainage: soil.drainage || "",
        advice: soil.advice || "",
        date: soil.date || ""
    };

    if (!get("areaName").value.trim()) {
        get("areaName").value =
            String(soil.areaName || "").slice(0, 100);
    }

    clearResults();
    updateImportedInfo();

    notify(
        "Soil Assessment Imported",
        "Soil suitability information has been added to your plan.",
        "success"
    );
});

get("clearImportedButton").addEventListener("click", function() {
    importedSeed = null;
    importedSunlight = null;
    importedSoil = null;

    clearResults();
    updateImportedInfo();

    notify(
        "Imported Information Cleared",
        "Your manually entered planting configuration has been retained.",
        "success"
    );
});

get("refreshConnections").addEventListener("click", function() {
    updateConnections();

    notify(
        "Data Refreshed",
        "Available cultivation records have been refreshed.",
        "success"
    );
});

/* AUTOMATIC VARIETY SPACING */

get("variety").addEventListener("change", function() {
    const selected = varieties[this.value];

    if (!selected) return;

    get("plantSpacing").value = selected.plant;
    get("rowSpacing").value = selected.row;

    if (
        importedSeed &&
        importedSeed.seedId !== this.value
    ) {
        importedSeed = null;
    }

    clearResults();
    updateImportedInfo();
});

/* DATE CALCULATOR */

function calculateDate(dateString, days) {
    const date = new Date(dateString + "T12:00:00");

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    date.setDate(date.getDate() + days);

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

/* GARDEN VISUALIZATION */

function drawEmptyLayout() {
    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "22px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "Generate a planting plan",
        canvas.width / 2,
        canvas.height / 2
    );
}

function drawFlower(x, y, radius) {
    ctx.fillStyle = "#facc15";

    for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;

        ctx.beginPath();

        ctx.arc(
            x + Math.cos(angle) * radius * 0.65,
            y + Math.sin(angle) * radius * 0.65,
            radius * 0.45,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.beginPath();
    ctx.fillStyle = "#78350f";

    ctx.arc(
        x, y, radius * 0.55,
        0, Math.PI * 2
    );

    ctx.fill();
}

function drawGarden(plan) {
    get("layoutDescription").textContent =
        "Estimated arrangement: " +
        number(plan.rows) + " rows × " +
        number(plan.plantsPerRow) +
        " plants per row. Total capacity: " +
        number(plan.capacity) +
        " planting positions. Large layouts use a simplified " +
        "visual representation. Reserved space is shown " +
        "as a single access strip.";

    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const margin = 55;

    const scale = Math.min(
        (canvas.width - margin * 2) / plan.length,
        (canvas.height - margin * 2) / plan.width
    );

    const gardenWidth = plan.length * scale;
    const gardenHeight = plan.width * scale;

    const startX = (canvas.width - gardenWidth) / 2;
    const startY = (canvas.height - gardenHeight) / 2;

    ctx.fillStyle = "#cbd5e1";

    ctx.fillRect(
        startX, startY,
        gardenWidth, gardenHeight
    );

    const plantingHeight = plan.usableWidth * scale;

    ctx.fillStyle = "#60452d";

    ctx.fillRect(
        startX, startY,
        gardenWidth, plantingHeight
    );

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;

    ctx.strokeRect(
        startX, startY,
        gardenWidth, gardenHeight
    );

    const visualRows = Math.min(plan.rows, 15);
    const visualCols = Math.min(plan.plantsPerRow, 30);

    if (visualRows > 0 && visualCols > 0) {
        const cellWidth = gardenWidth / visualCols;
        const cellHeight = plantingHeight / visualRows;

        const radius = Math.min(
            cellWidth, cellHeight, 32
        ) * 0.30;

        for (let row = 0; row < visualRows; row++) {
            for (let col = 0; col < visualCols; col++) {
                drawFlower(
                    startX + (col + 0.5) * cellWidth,
                    startY + (row + 0.5) * cellHeight,
                    radius
                );
            }
        }
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "Length: " + plan.length + " m",
        canvas.width / 2,
        startY - 15
    );

    ctx.fillText(
        "Width: " + plan.width + " m",
        canvas.width / 2,
        startY + gardenHeight + 25
    );
}

/* SMART PLANTING CALCULATOR */

get("plannerForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const planName = get("planName").value.trim();
    const areaName = get("areaName").value.trim();
    const varietyId = get("variety").value;
    const variety = varieties[varietyId];

    const length = Number(get("length").value);
    const width = Number(get("width").value);
    const plantSpacing = Number(get("plantSpacing").value);
    const rowSpacing = Number(get("rowSpacing").value);
    const reserved = Number(get("reserved").value);
    const germination = Number(get("germination").value);
    const seedPrice = Number(get("seedPrice").value);
    const fertilizerCost = Number(get("fertilizerCost").value);
    const otherCost = Number(get("otherCost").value);
    const plantingDate = get("plantingDate").value;

    if (
        !planName ||
        !areaName ||
        !plantingDate ||
        !variety ||
        !this.checkValidity() ||
        calculateDate(plantingDate, 0) === "Invalid date"
    ) {
        notify(
            "Invalid Input",
            "Please complete all planting details correctly.",
            "error"
        );
        return;
    }

    const values = [
        length, width, plantSpacing, rowSpacing,
        reserved, germination, seedPrice,
        fertilizerCost, otherCost
    ];

    if (!values.every(Number.isFinite)) {
        notify(
            "Invalid Numbers",
            "Please enter valid numerical values.",
            "error"
        );
        return;
    }

    const landArea = length * width;
    const usableWidth = width * (1 - reserved / 100);
    const usableArea = length * usableWidth;

    const rows = Math.floor(
        usableWidth / (rowSpacing / 100) + 0.000000001
    );

    const plantsPerRow = Math.floor(
        length / (plantSpacing / 100) + 0.000000001
    );

    const capacity = rows * plantsPerRow;

    if (capacity < 1) {
        clearResults();

        notify(
            "Insufficient Planting Space",
            "Increase the available area or review suitable spacing.",
            "warning"
        );

        return;
    }

    const seedsNeeded = Math.ceil(
        capacity / (germination / 100)
    );

    const seedCost = seedsNeeded * seedPrice;
    const totalCost = seedCost + fertilizerCost + otherCost;
    const costPerPlant = totalCost / capacity;

    const floweringDate = variety.minDays !== null
        ? calculateDate(plantingDate, variety.minDays) +
          " to " +
          calculateDate(plantingDate, variety.maxDays)
        : "Refer to your seed supplier's flowering period.";

    let advice =
        "Your proposed layout provides " +
        number(capacity) +
        " planting positions. Prepare approximately " +
        number(seedsNeeded) +
        " seeds, including extra seeds for possible " +
        "germination failure. Avoid overcrowding.";

    const warnings = [];

    if (
        plantSpacing < variety.plant ||
        rowSpacing < variety.row
    ) {
        warnings.push(
            "Selected spacing is below the planner's example " +
            "spacing. Verify supplier instructions."
        );
    }

    if (reserved === 0) {
        warnings.push(
            "Consider reserving access space for maintenance."
        );
    }

    if (germination < 60) {
        warnings.push(
            "Consider testing seed quality before large-scale planting."
        );
    }

    if (importedSeed && importedSeed.score < 60) {
        warnings.push(
            "The imported seed recommendation has a weak " +
            "preference match. Review your seed selection."
        );
    }

    if (importedSunlight) {
        if (importedSunlight.hours < 6) {
            warnings.push(
                "The imported sunlight assessment indicates " +
                "less than six hours of direct sunlight."
            );
        }

        if (
            importedSunlight.location &&
            normalizeArea(importedSunlight.location) !==
            normalizeArea(areaName)
        ) {
            warnings.push(
                "The sunlight assessment has a different area name. " +
                "Verify its relevance."
            );
        }
    }

    if (importedSoil) {
        if (importedSoil.score < 60) {
            warnings.push(
                "The imported soil assessment indicates poor " +
                "soil suitability. Review soil preparation first."
            );
        } else if (importedSoil.score < 80) {
            warnings.push(
                "The imported soil assessment indicates " +
                "that improvements may be needed."
            );
        }

        if (
            importedSoil.areaName &&
            normalizeArea(importedSoil.areaName) !==
            normalizeArea(areaName)
        ) {
            warnings.push(
                "The soil assessment has a different area name. " +
                "Verify its relevance."
            );
        }
    }

    if (warnings.length) {
        advice += " Important considerations: " +
            warnings.join(" ");
    }

    currentPlan = {
        id: Date.now().toString() +
            Math.random().toString(36).slice(2, 8),

        planName,
        areaName,
        variety: variety.name,
        varietyId,
        length,
        width,
        plantSpacing,
        rowSpacing,
        reserved,
        germination,
        seedPrice,
        fertilizerCost,
        otherCost,
        plantingDate,
        landArea,
        usableWidth,
        usableArea,
        rows,
        plantsPerRow,
        capacity,
        seedsNeeded,
        seedCost,
        totalCost,
        costPerPlant,
        floweringDate,
        advice,
        warnings,

        compatibilityScore: importedSeed
            ? importedSeed.score : null,

        sunlightHours: importedSunlight
            ? importedSunlight.hours
            : importedSeed
                ? importedSeed.sunlight : null,

        soilScore: importedSoil
            ? importedSoil.score : null,

        seedContext: importedSeed
            ? { ...importedSeed } : null,

        sunlightContext: importedSunlight
            ? { ...importedSunlight } : null,

        soilContext: importedSoil
            ? { ...importedSoil } : null,

        createdAt: new Date().toISOString(),
        date: new Date().toLocaleString()
    };

    displayPlan(currentPlan);

    get("saveButton").disabled = false;
    get("printButton").disabled = false;

    updateWorkflow();
});

/* DISPLAY PLANTING RESULTS */

function displayPlan(plan) {
    get("planTitle").textContent =
        plan.planName + " | " +
        (plan.areaName || plan.planName) +
        " | " + plan.variety;

    get("landArea").textContent =
        number(plan.landArea) + " m²";

    get("usableArea").textContent =
        number(plan.usableArea) + " m²";

    get("capacity").textContent = number(plan.capacity);
    get("seedsNeeded").textContent = number(plan.seedsNeeded);
    get("rows").textContent = number(plan.rows);
    get("plantsPerRow").textContent = number(plan.plantsPerRow);

    get("plannedDateResult").textContent =
        calculateDate(plan.plantingDate, 0);

    get("floweringDate").textContent = plan.floweringDate;

    get("compatibilityResult").textContent =
        validNumber(plan.compatibilityScore, 0, 100)
            ? plan.compatibilityScore +
              "% preference match from Smart Seed Selection."
            : "No imported recommendation.";

    if (plan.sunlightContext) {
        get("sunlightResult").textContent =
            plan.sunlightContext.hours +
            " hours of direct sunlight | Area: " +
            (plan.sunlightContext.location || "Unknown") +
            " | Saved: " +
            (plan.sunlightContext.date || "Unknown");
    } else if (validNumber(plan.sunlightHours, 0, 24)) {
        get("sunlightResult").textContent =
            plan.sunlightHours +
            " hours entered during seed selection. " +
            "No separate sunlight assessment imported.";
    } else {
        get("sunlightResult").textContent =
            "No imported sunlight assessment.";
    }

    get("soilResult").textContent = plan.soilContext
        ? "pH " + plan.soilContext.ph +
          " | Score: " + plan.soilContext.score + "%" +
          " | " + plan.soilContext.status +
          " | Area: " + (plan.soilContext.areaName || "Unknown")
        : "No imported soil assessment.";

    get("advice").textContent = plan.advice;

    get("seedCost").textContent = money(plan.seedCost);
    get("fertilizerResult").textContent = money(plan.fertilizerCost);
    get("otherResult").textContent = money(plan.otherCost);
    get("totalCost").textContent = money(plan.totalCost);
    get("costPerPlant").textContent = money(plan.costPerPlant);

    drawGarden(plan);
}

/* WORKFLOW INTEGRATION */

function isCurrentPlanSaved() {
    return currentPlan &&
        getHistory().some(plan => plan.id === currentPlan.id);
}

function updateWorkflow() {
    const saved = Boolean(isCurrentPlanSaved());

    document.querySelectorAll(".workflow-button")
        .forEach(button => {
            button.disabled = !saved;
        });

    if (!currentPlan) {
        get("workflowInfo").textContent =
            "No planting plan selected.";
    } else if (!saved) {
        get("workflowInfo").textContent =
            "Save your generated planting plan before continuing.";
    } else {
        get("workflowInfo").textContent =
            "Selected plan: " + currentPlan.planName +
            " | Area: " +
            (currentPlan.areaName || currentPlan.planName) +
            " | Usable area: " +
            number(currentPlan.usableArea) + " m²" +
            " | Estimated capacity: " +
            number(currentPlan.capacity) + " plants.";
    }
}

document.querySelectorAll(".workflow-button")
.forEach(button => {
    button.addEventListener("click", function() {
        if (!isCurrentPlanSaved()) {
            updateWorkflow();

            notify(
                "Save Required",
                "Please save or load an existing planting plan first.",
                "warning"
            );

            return;
        }

        if (setActivePlan(currentPlan.id)) {
            location.href = this.dataset.module;
        }
    });
});

/* SAVE PLANTING PLAN */

get("saveButton").addEventListener("click", function() {
    if (!currentPlan) return;

    const history = getHistory();

    if (history.some(plan => plan.id === currentPlan.id)) {
        this.disabled = true;
        updateWorkflow();

        notify(
            "Already Saved",
            "This planting plan is already saved.",
            "info"
        );

        return;
    }

    currentPlan.date = new Date().toLocaleString();
    currentPlan.savedAt = new Date().toISOString();

    history.unshift(currentPlan);

    if (!saveHistory(history)) return;

    this.disabled = true;

    const activeSaved = setActivePlan(currentPlan.id);

    displayHistory();
    updateWorkflow();

    if (activeSaved) {
        notify(
            "Planting Plan Saved",
            "Your planting plan and imported cultivation " +
            "information have been saved successfully.",
            "success"
        );
    }
});

/* PRINT AND SAVE PDF */

get("printButton").addEventListener("click", function() {
    if (currentPlan) {
        window.print();
    }
});

/* DISPLAY SAVED HISTORY */

function displayHistory() {
    updateOverview();

    let history = getHistory();

    const list = get("historyList");

    const search = get("historySearch")
        .value.toLowerCase().trim();

    const sort = get("historySort").value;

    list.replaceChildren();

    history = history.filter(plan =>
        [
            plan.planName,
            plan.areaName,
            plan.variety
        ].some(value =>
            String(value || "").toLowerCase().includes(search)
        )
    );

    if (sort === "oldest") {
        history.reverse();
    } else if (sort === "capacity") {
        history.sort((a, b) =>
            Number(b.capacity) - Number(a.capacity)
        );
    } else if (sort === "cost") {
        history.sort((a, b) =>
            Number(a.totalCost) - Number(b.totalCost)
        );
    }

    if (!history.length) {
        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent = search
            ? "No matching planting plans found."
            : "No saved planting plans.";

        list.appendChild(empty);
        return;
    }

    history.forEach(plan => {
        const item = document.createElement("div");
        item.className = "history-item";

        const title = document.createElement("strong");
        title.textContent = "🌻 " + plan.planName;
        item.appendChild(title);

        const details = [
            "Area: " + (plan.areaName || plan.planName),
            "Variety: " + plan.variety,
            "Land Area: " + number(plan.landArea) + " m²",
            "Usable Area: " + number(plan.usableArea) + " m²",
            "Plant Capacity: " + number(plan.capacity),
            "Seeds Required: " + number(plan.seedsNeeded),
            "Estimated Cost: " + money(plan.totalCost),
            "Planting Date: " + calculateDate(plan.plantingDate, 0),
            "Flowering Period: " + plan.floweringDate,

            "Seed Compatibility: " +
                (validNumber(plan.compatibilityScore, 0, 100)
                    ? plan.compatibilityScore + "%"
                    : "Not imported"),

            "Sunlight: " +
                (validNumber(plan.sunlightHours, 0, 24)
                    ? plan.sunlightHours + " hours"
                    : "Not imported"),

            "Soil Score: " +
                (validNumber(plan.soilScore, 0, 100)
                    ? plan.soilScore + "%"
                    : "Not imported"),

            "Saved: " + (plan.date || "Unknown")
        ];

        details.forEach(detail => {
            const line = document.createElement("div");
            line.textContent = detail;
            item.appendChild(line);
        });

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const loadButton = document.createElement("button");
        loadButton.type = "button";
        loadButton.textContent = "Load Plan";

        loadButton.addEventListener("click", function() {
            loadPlan(plan);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "danger";
        deleteButton.textContent = "Delete Plan";

        deleteButton.addEventListener("click", function() {
            deletePlan(plan);
        });

        actions.append(loadButton, deleteButton);
        item.appendChild(actions);
        list.appendChild(item);
    });
}

/* LOAD SAVED PLAN */

function loadPlan(plan) {
const savedPlan = getHistory().find(item =>

    plan &&
    plan.id != null &&
    String(plan.id).trim() !== "" &&
    item.id != null &&
    String(item.id) === String(plan.id)

);

if (!savedPlan) {

    displayHistory();
    updateWorkflow();

    notify(
        "Planting Plan Unavailable",
        "This planting plan no longer exists or cannot be retrieved.",
        "warning"
    );

    return;

}

plan = savedPlan;
    if (!Object.prototype.hasOwnProperty.call(
        varieties, plan.varietyId
    )) {
        notify(
            "Invalid Plan",
            "The saved variety is not available.",
            "error"
        );
        return;
    }

    const requiredNumbers = [
        plan.length, plan.width,
        plan.usableWidth, plan.rows,
        plan.plantsPerRow, plan.capacity
    ];

    if (!requiredNumbers.every(value =>
        validNumber(value, 0.000001, 1000000000)
    )) {
        notify(
            "Invalid Plan",
            "This saved planting plan contains invalid dimensions.",
            "error"
        );
        return;
    }
if (!setActivePlan(plan.id)) return;
    get("planName").value = plan.planName || "";
    get("areaName").value = plan.areaName || plan.planName || "";
    get("variety").value = plan.varietyId;

    const fields = [
        "length",
        "width",
        "plantSpacing",
        "rowSpacing",
        "reserved",
        "germination",
        "seedPrice",
        "fertilizerCost",
        "otherCost",
        "plantingDate"
    ];

    fields.forEach(id => {
        get(id).value = plan[id] ?? "";
    });

    importedSeed = plan.seedContext || null;
    importedSunlight = plan.sunlightContext || null;
    importedSoil = plan.soilContext || null;

    currentPlan = plan;

    updateImportedInfo();
    displayPlan(plan);

    get("saveButton").disabled = true;
    get("printButton").disabled = false;

    updateWorkflow();

    get("inputCard").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    notify(
        "Planting Plan Loaded",
        "Your saved planting configuration has been restored.",
        "success"
    );
}

/* DELETE INDIVIDUAL PLAN */

async function deletePlan(plan) {
    const confirmed = await askConfirmation(
        "Delete Planting Plan?",
        "This saved planting plan will be removed."
    );

    if (!confirmed) return;

    const history = getHistory();

    const index = history.findIndex(saved =>
        plan.id
            ? saved.id === plan.id
            : JSON.stringify(saved) === JSON.stringify(plan)
    );

    if (index === -1) {
        displayHistory();
        updateWorkflow();
        return;
    }

    history.splice(index, 1);

    if (!saveHistory(history)) return;

    if (plan.id) {
        removeActivePlan(plan.id);
    }

    if (currentPlan && currentPlan.id === plan.id) {
        clearResults();
    }

    displayHistory();
    updateWorkflow();

    notify(
        "Plan Deleted",
        "The planting plan has been removed.",
        "success"
    );
}

/* CLEAR ALL HISTORY */

get("clearButton").addEventListener("click", async function() {
    if (!getHistory().length) {
        notify(
            "No Saved Plans",
            "There are no planting plans to clear.",
            "info"
        );
        return;
    }

    const confirmed = await askConfirmation(
        "Clear Planting History?",
        "All saved planting plans will be permanently deleted. " +
        "Seed, sunlight and soil records will not be removed."
    );

    if (!confirmed || !saveHistory([])) return;

    removeActivePlan();

    clearResults();
    displayHistory();

    notify(
        "History Cleared",
        "All planting plans have been removed.",
        "success"
    );
});

/* RESET RESULTS */

function clearResults() {
    currentPlan = null;

    [
        "landArea",
        "usableArea",
        "capacity",
        "seedsNeeded",
        "rows",
        "plantsPerRow"
    ].forEach(id => {
        get(id).textContent = "--";
    });

    get("planTitle").textContent =
        "Generate a planting plan to begin.";

    get("plannedDateResult").textContent =
        "Not calculated yet.";

    get("floweringDate").textContent =
        "Not calculated yet.";

    get("compatibilityResult").textContent =
        "Generate a planting plan.";

    get("sunlightResult").textContent =
        "Generate a planting plan.";

    get("soilResult").textContent =
        "Generate a planting plan.";

    get("advice").textContent =
        "Complete the planting configuration.";

    [
        "seedCost",
        "fertilizerResult",
        "otherResult",
        "totalCost",
        "costPerPlant"
    ].forEach(id => {
        get(id).textContent = "RM 0.00";
    });

    get("layoutDescription").textContent =
        "Generate a planting plan to view the layout.";

    get("saveButton").disabled = true;
    get("printButton").disabled = true;

    drawEmptyLayout();
    updateWorkflow();
}

/* FORM EVENTS */

get("plannerForm").addEventListener("input", function() {
    clearResults();
});

get("plannerForm").addEventListener("reset", function() {
    importedSeed = null;
    importedSunlight = null;
    importedSoil = null;

    clearResults();
    updateImportedInfo();

    setTimeout(setToday, 0);
});

get("historySearch").addEventListener(
    "input", displayHistory
);

get("historySort").addEventListener(
    "change", displayHistory
);

/* AUTOMATIC STORAGE REFRESH */

window.addEventListener("storage", function(event) {
    if (
        event.key === storageKey ||
        event.key === null
    ) {
        displayHistory();
        updateWorkflow();

        if (currentPlan && get("saveButton").disabled) {
            get("saveButton").disabled =
                Boolean(isCurrentPlanSaved());
        }
    }

    if (
        event.key === seedHistoryKey ||
        event.key === sunlightKey ||
        event.key === soilKey ||
        event.key === null
    ) {
        updateConnections();
    }
});

document.addEventListener("visibilitychange", function() {
    if (!document.hidden) {
        displayHistory();
        updateConnections();
        updateWorkflow();
    }
});

/* INITIALIZE SYSTEM */

setToday();
drawEmptyLayout();
displayHistory();
updateConnections();
updateImportedInfo();
updateWorkflow();

