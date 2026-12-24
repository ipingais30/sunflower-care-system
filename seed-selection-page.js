
"use strict";

/* =========================================
   SEED KNOWLEDGE BASE
========================================= */

const seeds = [

    {
        id: "mammoth",
        name: "Mammoth Sunflower",
        icon: "🌻",
        purpose: ["seeds","decoration"],
        space: ["large"],
        height: "tall",
        heightText: "Approximately 2.4 - 3.6 m",
        colour: "yellow",
        bloom: "Approximately 80 - 120 days",
        spacing: "45 - 60 cm",
        plantSpacing: 60,
        rowSpacing: 75,
        bloomMin: 80,
        bloomMax: 120,
        difficulty: "Intermediate",
        description:
            "A giant sunflower variety suitable for large gardens and seed production."
    },

    {
        id: "teddy",
        name: "Teddy Bear Sunflower",
        icon: "🌻",
        purpose: ["decoration","container"],
        space: ["small","medium"],
        height: "short",
        heightText: "Approximately 45 - 90 cm",
        colour: "yellow",
        bloom: "Approximately 60 - 85 days",
        spacing: "30 - 45 cm",
        plantSpacing: 30,
        rowSpacing: 45,
        bloomMin: 60,
        bloomMax: 85,
        difficulty: "Beginner",
        description:
            "A compact sunflower with fluffy double flowers, suitable for decorative gardens."
    },

    {
        id: "sunspot",
        name: "Sunspot Sunflower",
        icon: "🌻",
        purpose: ["container","decoration"],
        space: ["small","medium"],
        height: "short",
        heightText: "Approximately 45 - 90 cm",
        colour: "yellow",
        bloom: "Approximately 60 - 80 days",
        spacing: "30 - 45 cm",
        plantSpacing: 30,
        rowSpacing: 45,
        bloomMin: 60,
        bloomMax: 80,
        difficulty: "Beginner",
        description:
            "A dwarf sunflower suitable for containers, balconies and small gardens."
    },

    {
        id: "velvet",
        name: "Velvet Queen Sunflower",
        icon: "🌺",
        purpose: ["decoration","commercial"],
        space: ["medium","large"],
        height: "medium",
        heightText: "Approximately 1.2 - 1.8 m",
        colour: "red",
        bloom: "Approximately 70 - 100 days",
        spacing: "30 - 45 cm",
        plantSpacing: 45,
        rowSpacing: 60,
        bloomMin: 70,
        bloomMax: 100,
        difficulty: "Intermediate",
        description:
            "An ornamental sunflower known for its deep red and burgundy petals."
    },

    {
        id: "autumn",
        name: "Autumn Beauty Sunflower",
        icon: "🌻",
        purpose: ["decoration","commercial"],
        space: ["medium","large"],
        height: "tall",
        heightText: "Approximately 1.5 - 2.4 m",
        colour: "mixed",
        bloom: "Approximately 75 - 100 days",
        spacing: "45 - 60 cm",
        plantSpacing: 45,
        rowSpacing: 60,
        bloomMin: 75,
        bloomMax: 100,
        difficulty: "Intermediate",
        description:
            "A colourful branching sunflower producing yellow, orange and reddish flowers."
    },

    {
        id: "procut",
        name: "ProCut Orange Sunflower",
        icon: "🌻",
        purpose: ["commercial","decoration"],
        space: ["medium","large"],
        height: "medium",
        heightText: "Approximately 1.2 - 1.8 m",
        colour: "orange",
        bloom: "Approximately 50 - 65 days",
        spacing: "15 - 30 cm",
        plantSpacing: 20,
        rowSpacing: 30,
        bloomMin: 50,
        bloomMax: 65,
        difficulty: "Intermediate",
        description:
            "A pollenless sunflower commonly selected for commercial cut-flower production."
    }

];

/* =========================================
   STORAGE CONFIGURATION
========================================= */

const historyKey = "sunflowerSeedHistory";

const favouriteKey = "sunflowerFavouriteSeeds";

const sunlightKey = "sunflowerSunlightHistory";

const transferKey = "sunflowerSelectedSeed";

let currentRecommendation = null;

let recommendationSaved = false;

let recommendedSeedId = null;

let importedSunlight = null;

let submitting = false;

let transferring = false;

let formVersion = 0;

const seedElement = id =>
    document.getElementById(id);

const purposeLabels = {
    decoration: "Garden Decoration",
    commercial: "Commercial Cut Flowers",
    seeds: "Seed Production",
    container: "Container Gardening"
};

const spaceLabels = {
    small: "Small Space / Balcony",
    medium: "Medium Garden",
    large: "Large Garden / Farm"
};

/* =========================================
   GENERAL HELPERS
========================================= */

function safeText(value,fallback = "Not recorded") {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return fallback;
    }

    return String(value);

}

function uniqueId() {

    if (
        window.crypto &&
        typeof window.crypto.randomUUID === "function"
    ) {
        return window.crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);

}

function validNumber(value,min,max) {

    if (
        value === null ||
        value === undefined ||
        value === "" ||
        typeof value === "boolean"
    ) {
        return false;
    }

    const number = Number(value);

    return Number.isFinite(number) &&
        number >= min &&
        number <= max;

}

function findSeed(id) {

    return seeds.find(seed => seed.id === id);

}

function resolveSeed(record) {

    if (!record) return null;

    return findSeed(
        record.seedId || record.varietyId
    ) || seeds.find(seed =>
        seed.name === record.name ||
        seed.name === record.variety
    ) || null;

}

function createElement(tag,className,text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;

}

function createButton(text,className,handler) {

    const button = createElement(
        "button",
        "seed-btn " + (className || ""),
        text
    );

    button.type = "button";

    button.addEventListener("click",handler);

    return button;

}

function showEmpty(container,message) {

    container.appendChild(
        createElement("div","seed-empty",message)
    );

}

/* =========================================
   POPUP FUNCTIONS
========================================= */

function notify(title,message,icon = "info") {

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

    window.alert(title + "\n\n" + message);

    return Promise.resolve();

}

async function confirmSeedAction(title,message) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({
            titleText: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, continue",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#ca8a04",
            cancelButtonColor: "#475569",
            background: "#1e293b",
            color: "#ffffff"
        });

        return result.isConfirmed;

    }

    return window.confirm(title + "\n\n" + message);

}

function showDetails(title,message) {

    if (typeof Swal !== "undefined") {

        const content = createElement(
            "div",
            "",
            message
        );

        content.style.whiteSpace = "pre-line";
        content.style.textAlign = "left";
        content.style.lineHeight = "1.8";

        Swal.fire({
            titleText: title,
            html: content,
            icon: "info",
            background: "#1e293b",
            color: "#ffffff",
            confirmButtonColor: "#ca8a04"
        });

    } else {

        window.alert(title + "\n\n" + message);

    }

}

/* =========================================
   STORAGE FUNCTIONS
========================================= */

function readStorage(key,fallback = []) {

    try {

        const raw = localStorage.getItem(key);

        return raw === null
            ? fallback
            : JSON.parse(raw);

    } catch {

        return fallback;

    }

}

function readArray(key) {

    const data = readStorage(key,[]);

    return Array.isArray(data) ? data : [];

}

function saveStorage(key,data) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(data)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Unable to save your information. Check browser storage availability.",
            "error"
        );

        return false;

    }

}

function getSeedHistory() {

    return readArray(historyKey).filter(record =>
        record &&
        typeof record === "object" &&
        !Array.isArray(record)
    );

}

function getFavourites() {

    const saved = readArray(favouriteKey);

    return seeds.filter(seed =>
        saved.includes(seed.id)
    ).map(seed => seed.id);

}

function getLatestSunlight() {

    const record = readArray(sunlightKey)[0];

    if (
        !record ||
        !validNumber(record.hours,0,24)
    ) {
        return null;
    }

    return record;

}

/* =========================================
   COMPATIBILITY CLASSIFICATION
========================================= */

function getMatchLevel(score) {

    if (!validNumber(score,0,100)) {
        return "unknown";
    }

    score = Number(score);

    if (score >= 80) return "strong";

    if (score >= 60) return "moderate";

    return "weak";

}

function getMatchColour(score) {

    const level = getMatchLevel(score);

    if (level === "strong") return "#22c55e";

    if (level === "moderate") return "#facc15";

    if (level === "weak") return "#ef4444";

    return "#94a3b8";

}

function scoreText(score) {

    return validNumber(score,0,100)
        ? Number(score) + "%"
        : "Not assessed";

}

/* =========================================
   UPDATE STATISTICS
========================================= */

function updateStatistics() {

    const history = getSeedHistory();

    seedElement("totalVarieties").textContent =
        seeds.length;

    seedElement("totalRecommendations").textContent =
        history.length;

    seedElement("totalFavourites").textContent =
        getFavourites().length;

    const latest = history[0];

    const element = seedElement("latestScore");

    if (latest && validNumber(latest.score,0,100)) {

        element.textContent = scoreText(latest.score);

        element.style.color =
            getMatchColour(latest.score);

    } else {

        element.textContent = "—";

        element.style.color = "#facc15";

    }

}

/* =========================================
   INTEGRATION STATUS
========================================= */

function updateIntegrationStatus() {

    const sunlight = getLatestSunlight();

    const sunlightStatus =
        seedElement("sunlightStatus");

    const importButtons = [
        seedElement("useSunlightButton"),
        seedElement("integrationImportButton")
    ];

    if (sunlight) {

        sunlightStatus.textContent =
            "DATA AVAILABLE";

        sunlightStatus.className =
            "integration-status ready";

        seedElement("sunlightIntegrationInfo")
            .textContent =

            safeText(sunlight.location,"Planting area") +
            " | " + sunlight.hours +
            " hours of direct sunlight | " +
            safeText(sunlight.date,"Date unavailable");

        importButtons.forEach(button => {
            button.disabled = false;
        });

    } else {

        sunlightStatus.textContent =
            "NO SAVED ASSESSMENT";

        sunlightStatus.className =
            "integration-status pending";

        seedElement("sunlightIntegrationInfo")
            .textContent =
            "Complete and save a sunlight assessment first.";

        importButtons.forEach(button => {
            button.disabled = true;
        });

    }

    const transfer = readStorage(transferKey,null);

    const plannerStatus =
        seedElement("plannerStatus");

    const selected = transfer &&
        typeof transfer === "object"
        ? findSeed(transfer.seedId)
        : null;

    if (selected) {

        plannerStatus.textContent =
            "SELECTION PREPARED";

        plannerStatus.className =
            "integration-status ready";

        seedElement("plannerIntegrationInfo")
            .textContent =

            selected.name +
            " | Example spacing: " +
            selected.plantSpacing + " cm × " +
            selected.rowSpacing + " cm. " +
            "Ready for planner import.";

        seedElement("continuePlannerButton")
            .disabled = false;

    } else {

        plannerStatus.textContent =
            "NO SELECTION";

        plannerStatus.className =
            "integration-status pending";

        seedElement("plannerIntegrationInfo")
            .textContent =
            "Choose a recommended, catalogue or favourite variety.";

        seedElement("continuePlannerButton")
            .disabled = true;

    }

    seedElement("historyIntegrationInfo")
        .textContent =

        getSeedHistory().length +
        " saved seed recommendation(s) available " +
        "to the dashboard and activity history.";

}

/* =========================================
   IMPORT SUNLIGHT ASSESSMENT
========================================= */

async function importSunlight() {

    const latest = getLatestSunlight();

    if (!latest) {

        notify(
            "No Sunlight Assessment",
            "Complete and save an assessment in Smart Sunlight Advisor first.",
            "info"
        );

        return;

    }

    const version = formVersion;

    const location = safeText(
        latest.location,
        "Unnamed planting area"
    );

    const confirmed = await confirmSeedAction(

        "Import Sunlight Assessment?",

        "Location: " + location +
        "\nDirect sunlight: " + latest.hours +
        " hours\nRecorded: " +
        safeText(latest.date) +
        "\n\nConfirm that this assessment applies to your current planting area."

    );

    if (!confirmed || version !== formVersion) {
        return;
    }

    const current = getLatestSunlight();

    if (
        !current ||
        JSON.stringify(current) !== JSON.stringify(latest)
    ) {

        notify(
            "Assessment Changed",
            "The saved sunlight assessment has changed. Please import it again.",
            "warning"
        );

        return;

    }

    importedSunlight = {
        source: "sunlight-advisor",
        location: latest.location || "",
        hours: Number(latest.hours),
        risk: latest.risk || "",
        status: latest.status || "",
        assessmentDate: latest.date || "",
        importedAt: new Date().toISOString()
    };

    seedElement("sunlight").value =
        Number(latest.hours);

    seedElement("areaName").value =
        String(latest.location || "").slice(0,100);

    formVersion++;

    resetRecommendation();

    seedElement("sunlightSource").textContent =

        "Imported from " + location +
        " | " + latest.hours +
        " hours | " + safeText(latest.date);

    seedElement("seedFinder").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    notify(
        "Sunlight Imported",
        "The sunlight assessment has been imported into the seed finder.",
        "success"
    );

}

seedElement("useSunlightButton")
    .addEventListener("click",importSunlight);

seedElement("integrationImportButton")
    .addEventListener("click",importSunlight);

/* =========================================
   RESET RECOMMENDATION
========================================= */

function resetRecommendation() {

    currentRecommendation = null;

    recommendationSaved = false;

    recommendedSeedId = null;

    seedElement("resultIcon").textContent = "🌻";

    seedElement("resultName").textContent =
        "Waiting for Selection";

    seedElement("score").textContent = "--%";

    seedElement("score").style.color = "#facc15";

    seedElement("progressBar").style.width = "0%";

    seedElement("matchStatus").textContent =
        "Complete the seed finder";

    seedElement("matchStatus").style.color =
        "#94a3b8";

    seedElement("reason").textContent =
        "Complete the seed finder to receive recommendations.";

    seedElement("plantingInfo").textContent =
        "Variety information will appear here.";

    seedElement("resultSource").textContent =
        "No assessment generated.";

    seedElement("alternatives").textContent =
        "No recommendations yet.";

    seedElement("saveButton").disabled = true;

    seedElement("saveButton").textContent =
        "💾 Save Recommendation";

    seedElement("planButton").disabled = true;

    seedElement("favouriteResultButton").disabled = true;

    updateResultFavouriteButton();

}

/* =========================================
   SMART SEED MATCHING ENGINE
========================================= */

function rankSeeds(preferences) {

    return seeds.map(seed => {

        let score = 0;

        const reasons = [];

        if (seed.purpose.includes(preferences.purpose)) {

            score += 30;

            reasons.push(
                "Matches your planting purpose"
            );

        }

        if (seed.space.includes(preferences.space)) {

            score += 25;

            reasons.push(
                "Suitable for your available space"
            );

        }

        if (
            preferences.height === "any" ||
            seed.height === preferences.height
        ) {

            score += 15;

            if (preferences.height !== "any") {
                reasons.push(
                    "Matches your preferred height"
                );
            }

        }

        if (
            preferences.colour === "any" ||
            seed.colour === preferences.colour
        ) {

            score += 10;

            if (preferences.colour !== "any") {
                reasons.push(
                    "Matches your preferred colour"
                );
            }

        }

        if (preferences.sunlight >= 6) {

            score += 15;

            reasons.push(
                "Generally suitable sunlight availability"
            );

        } else if (preferences.sunlight >= 4) {

            score += 7;

        }

        if (
            preferences.experience !== "beginner" ||
            seed.difficulty === "Beginner"
        ) {

            score += 5;

        }

        if (!seed.space.includes(preferences.space)) {
            score = Math.min(score,65);
        }

        if (preferences.sunlight < 4) {
            score = Math.min(score,45);
        }

        return {
            ...seed,
            score,
            reasons
        };

    }).sort((a,b) => b.score - a.score);

}

function buildReason(seed,preferences,ranked) {

    let reason = seed.reasons.length
        ? seed.reasons.join(". ") + "."
        : "Closest available match in the catalogue.";

    if (preferences.sunlight < 6) {

        reason +=
            " Warning: Your location may not receive enough direct sunlight for healthy flowering.";

    }

    if (!seed.space.includes(preferences.space)) {

        reason +=
            " Consider a larger planting area or a compact variety.";

    }

    if (!seed.purpose.includes(preferences.purpose)) {

        reason +=
            " This variety does not fully match your intended planting purpose.";

    }

    if (seed.score < 60) {

        reason +=
            " This is a weak preference match. Review your planting conditions.";

    }

    if (
        ranked.filter(item =>
            item.score === seed.score
        ).length > 1
    ) {

        reason +=
            " Other varieties have the same compatibility score. Compare them before deciding.";

    }

    return reason;

}

function buildPlantingInfo(seed) {

    return seed.description +
        " Height: " + seed.heightText +
        ". Flowering: " + seed.bloom +
        ". Example spacing: " + seed.spacing +
        ". Difficulty: " + seed.difficulty + ".";

}

/* =========================================
   GENERATE RECOMMENDATION
========================================= */

seedElement("seedForm")
.addEventListener("submit",async function(event) {

    event.preventDefault();

    if (submitting) return;

    const sunlightInput =
        seedElement("sunlight").value;

    if (!validNumber(sunlightInput,0,24)) {

        notify(
            "Invalid Sunlight",
            "Please enter direct sunlight hours between 0 and 24.",
            "error"
        );

        return;

    }

    const preferences = {

        areaName:
            seedElement("areaName").value.trim(),

        purpose:
            seedElement("purpose").value,

        space:
            seedElement("space").value,

        sunlight:
            Number(sunlightInput),

        height:
            seedElement("height").value,

        colour:
            seedElement("colour").value,

        experience:
            seedElement("experience").value

    };

    const version = formVersion;

    submitting = true;

    try {

        if (preferences.sunlight > 13) {

            const proceed = await confirmSeedAction(

                "Unusual Sunlight Duration",

                "More than 13 hours of direct sunlight is unusual in Malaysia. Verify your observation before continuing."

            );

            if (!proceed || version !== formVersion) {
                return;
            }

        }

        const ranked = rankSeeds(preferences);

        const best = ranked[0];

        const reason = buildReason(
            best,
            preferences,
            ranked
        );

        const plantingInfo = buildPlantingInfo(best);

        const source = importedSunlight
            ? {...importedSunlight}
            : {
                source: "manual",
                hours: preferences.sunlight,
                location: preferences.areaName
            };

        currentRecommendation = {

            id: uniqueId(),

            name: best.name,

            seedId: best.id,

            variety: best.name,

            varietyId: best.id,

            score: best.score,

            ...preferences,

            reason,

            plantingInfo,

            sunlightSource: source,

            plantSpacing: best.plantSpacing,

            rowSpacing: best.rowSpacing,

            bloomMin: best.bloomMin,

            bloomMax: best.bloomMax,

            alternatives: ranked.slice(1,3).map(seed => ({
                name: seed.name,
                seedId: seed.id,
                score: seed.score
            })),

            date: new Date().toLocaleString(),

            createdAt: new Date().toISOString()

        };

        recommendationSaved = false;

        recommendedSeedId = best.id;

        renderRecommendation(best,ranked,preferences);

        if (preferences.sunlight < 4) {

            notify(
                "Low Sunlight Warning",
                "Consider improving sunlight availability before planting.",
                "warning"
            );

        }

    } finally {

        submitting = false;

    }

});

/* =========================================
   RENDER RECOMMENDATION
========================================= */

function renderRecommendation(best,ranked,preferences) {

    const record = currentRecommendation;

    const colour = getMatchColour(best.score);

    const level = getMatchLevel(best.score);

    seedElement("resultIcon").textContent =
        best.icon;

    seedElement("resultName").textContent =
        best.name;

    seedElement("score").textContent =
        best.score + "%";

    seedElement("score").style.color = colour;

    seedElement("progressBar").style.width =
        best.score + "%";

    seedElement("progressBar").style.background =
        colour;

    seedElement("matchStatus").textContent =

        level === "strong"
        ? "Strong Preference Match"
        : level === "moderate"
        ? "Moderate Preference Match"
        : "Weak Preference Match";

    seedElement("matchStatus").style.color =
        colour;

    seedElement("reason").textContent =
        record.reason;

    seedElement("plantingInfo").textContent =
        record.plantingInfo;

    const source = record.sunlightSource;

    seedElement("resultSource").textContent =

        source.source === "sunlight-advisor"

        ? "Imported sunlight assessment: " +
            safeText(source.location) +
            " | " + source.hours + " hours | " +
            safeText(source.assessmentDate)

        : "Manually entered sunlight: " +
            preferences.sunlight + " hours.";

    const alternatives =
        seedElement("alternatives");

    alternatives.replaceChildren();

    ranked.slice(1,3).forEach(seed => {

        const item = createElement(
            "div",
            "alternative-item"
        );

        item.appendChild(
            createElement("div","",seed.name)
        );

        const score = createElement(
            "span",
            "",
            seed.score + "% match"
        );

        score.style.color =
            getMatchColour(seed.score);

        item.appendChild(score);

        item.appendChild(
            createButton(
                "📐 Plan With This Variety",
                "seed-secondary",
                function() {

                    if (
                        !currentRecommendation ||
                        currentRecommendation.id !== record.id
                    ) return;

                    const alternative = {

                        ...record,

                        id: uniqueId(),

                        name: seed.name,

                        seedId: seed.id,

                        variety: seed.name,

                        varietyId: seed.id,

                        score: seed.score,

                        reason: buildReason(
                            seed,
                            preferences,
                            ranked
                        ),

                        plantingInfo:
                            buildPlantingInfo(seed),

                        plantSpacing:
                            seed.plantSpacing,

                        rowSpacing:
                            seed.rowSpacing,

                        bloomMin: seed.bloomMin,

                        bloomMax: seed.bloomMax,

                        alternatives: ranked
                            .filter(item => item.id !== seed.id)
                            .slice(0,2)
                            .map(item => ({
                                name: item.name,
                                seedId: item.id,
                                score: item.score
                            }))

                    };

                    transferToPlanner(
                        seed.id,
                        "alternative-recommendation",
                        alternative
                    );

                }
            )
        );

        alternatives.appendChild(item);

    });

    seedElement("saveButton").disabled = false;

    seedElement("planButton").disabled = false;

    seedElement("favouriteResultButton").disabled =
        false;

    updateResultFavouriteButton();

}

/* =========================================
   SAVE RECOMMENDATION
========================================= */

function persistRecommendation(record) {

    if (!record || !resolveSeed(record)) {
        return false;
    }

    const history = getSeedHistory();

    if (
        record.id &&
        history.some(item => item.id === record.id)
    ) {
        return true;
    }

    const savedRecord = {

        ...record,

        id: record.id || uniqueId(),

        date: new Date().toLocaleString(),

        createdAt: new Date().toISOString()

    };

    history.unshift(savedRecord);

    if (!saveStorage(historyKey,history)) {
        return false;
    }

    displayHistory();

    updateStatistics();

    updateIntegrationStatus();

    return true;

}

seedElement("saveButton")
.addEventListener("click",function() {

    if (
        !currentRecommendation ||
        recommendationSaved
    ) return;

    if (!persistRecommendation(currentRecommendation)) {
        return;
    }

    recommendationSaved = true;

    this.disabled = true;

    this.textContent =
        "✓ Recommendation Saved";

    notify(
        "Recommendation Saved",
        "Your seed recommendation is now available to connected system modules.",
        "success"
    );

});

/* =========================================
   PLANTING PLANNER DATA TRANSFER
========================================= */

async function transferToPlanner(
    seedId,
    source,
    recommendation = null
) {

    if (transferring) return;

    const seed = findSeed(seedId);

    if (!seed) {

        notify(
            "Invalid Variety",
            "This sunflower variety is unavailable.",
            "error"
        );

        return;

    }

    transferring = true;

    const version = formVersion;

    try {

        const validRecommendation =

            recommendation &&
            resolveSeed(recommendation)?.id === seed.id

            ? recommendation
            : null;

        let message =

            "Selected variety: " + seed.name +

            "\nExample plant spacing: " +
            seed.plantSpacing + " cm" +

            "\nExample row spacing: " +
            seed.rowSpacing + " cm" +

            "\nEstimated flowering period: " +
            seed.bloomMin + "–" +
            seed.bloomMax + " days.";

        if (validRecommendation) {

            message +=

                "\nCompatibility: " +
                scoreText(validRecommendation.score) +

                "\nPlanting area: " +
                safeText(
                    validRecommendation.areaName,
                    "Not specified"
                );

            if (
                validNumber(
                    validRecommendation.sunlight,
                    0,
                    24
                ) &&
                Number(validRecommendation.sunlight) < 6
            ) {

                message +=
                    "\n\nWarning: Sunlight availability may be insufficient.";

            }

        }

        message +=

            "\n\nThis prepares a seed selection for the Planting Planner. Review all spacing and cultivation assumptions before saving a plan.";

        const confirmed = await confirmSeedAction(
            "Continue to Planting Planner?",
            message
        );

        if (!confirmed) return;

        if (
            (
                source === "smart-recommendation" ||
                source === "alternative-recommendation"
            ) &&
            version !== formVersion
        ) {

            notify(
                "Selection Changed",
                "Please generate a new recommendation before continuing.",
                "warning"
            );

            return;

        }

        /*
           Save generated recommendations before transfer.

           Catalogue and favourite selections are not
           automatically recorded as scored recommendations.
        */

        if (
            validRecommendation &&
            (
                source === "smart-recommendation" ||
                source === "alternative-recommendation"
            )
        ) {

            if (!persistRecommendation(validRecommendation)) {
                return;
            }

            if (
                currentRecommendation &&
                currentRecommendation.id ===
                    validRecommendation.id
            ) {

                recommendationSaved = true;

                seedElement("saveButton").disabled = true;

                seedElement("saveButton").textContent =
                    "✓ Recommendation Saved";

            }

        }

        const transferData = {

            id: uniqueId(),

            seedId: seed.id,

            varietyId: seed.id,

            name: seed.name,

            variety: seed.name,

            source: source,

            sourceModule: "seed-selection.html",

            targetModule: "planting-planner.html",

            recommendationId:

                validRecommendation
                ? validRecommendation.id || null
                : null,

            score:

                validRecommendation &&
                validNumber(validRecommendation.score,0,100)

                ? Number(validRecommendation.score)
                : null,

            areaName:

                validRecommendation
                ? validRecommendation.areaName || ""
                : "",

            purpose:

                validRecommendation
                ? validRecommendation.purpose || ""
                : "",

            space:

                validRecommendation
                ? validRecommendation.space || ""
                : "",

            sunlight:

                validRecommendation &&
                validNumber(validRecommendation.sunlight,0,24)

                ? Number(validRecommendation.sunlight)
                : null,

            sunlightSource:

                validRecommendation
                ? validRecommendation.sunlightSource || null
                : null,

            plantSpacing: seed.plantSpacing,

            rowSpacing: seed.rowSpacing,

            bloomMin: seed.bloomMin,

            bloomMax: seed.bloomMax,

            spacing: seed.spacing,

            difficulty: seed.difficulty,

            description: seed.description,

            createdAt: new Date().toISOString(),

            consumed: false

        };

        if (!saveStorage(transferKey,transferData)) {
            return;
        }

        updateIntegrationStatus();

        await notify(

            "Seed Selection Prepared",

            seed.name +
            " has been saved for Planting Planner import. Review the selected variety in the planner.",

            "success"

        );

        window.location.href =
            "planting-planner.html?seed=" +
            encodeURIComponent(seed.id);

    } finally {

        transferring = false;

    }

}

seedElement("planButton")
.addEventListener("click",function() {

    if (!currentRecommendation) return;

    transferToPlanner(
        currentRecommendation.seedId,
        "smart-recommendation",
        currentRecommendation
    );

});

seedElement("continuePlannerButton")
.addEventListener("click",function() {

    const transfer = readStorage(transferKey,null);

    if (!transfer || !findSeed(transfer.seedId)) {

        updateIntegrationStatus();

        notify(
            "No Selection",
            "Choose a sunflower variety first.",
            "info"
        );

        return;

    }

    window.location.href =

        "planting-planner.html?seed=" +

        encodeURIComponent(transfer.seedId);

});

/* =========================================
   FAVOURITE MANAGEMENT
========================================= */

function updateResultFavouriteButton() {

    const button =
        seedElement("favouriteResultButton");

    if (!recommendedSeedId) {

        button.textContent =
            "☆ Add Recommended Seed to Favourites";

        return;

    }

    button.textContent =

        getFavourites().includes(recommendedSeedId)

        ? "★ Remove Recommended Seed from Favourites"

        : "☆ Add Recommended Seed to Favourites";

}

function toggleFavourite(id) {

    if (!findSeed(id)) return;

    let favourites = getFavourites();

    if (favourites.includes(id)) {

        favourites = favourites.filter(
            item => item !== id
        );

    } else {

        favourites.push(id);

    }

    if (!saveStorage(favouriteKey,favourites)) {
        return;
    }

    displayCatalogue();

    displayFavourites();

    updateStatistics();

    updateResultFavouriteButton();

}

seedElement("favouriteResultButton")
.addEventListener("click",function() {

    if (recommendedSeedId) {
        toggleFavourite(recommendedSeedId);
    }

});

/* =========================================
   VARIETY DETAILS
========================================= */

function showVarietyDetails(seed) {

    const message =

        seed.description +

        "\n\nHeight: " + seed.heightText +

        "\nColour: " + seed.colour +

        "\nFlowering: " + seed.bloom +

        "\nExample Spacing: " + seed.spacing +

        "\nPlanner Plant Spacing: " +
        seed.plantSpacing + " cm" +

        "\nPlanner Row Spacing: " +
        seed.rowSpacing + " cm" +

        "\nDifficulty: " + seed.difficulty +

        "\nSuitable Space: " +

        seed.space.map(item =>
            spaceLabels[item] || item
        ).join(", ") +

        "\n\nVerify specifications with your seed supplier.";

    showDetails(seed.name,message);

}

/* =========================================
   SEED CATALOGUE
========================================= */

function displayCatalogue() {

    const catalogue =
        seedElement("seedCatalogue");

    const search =
        seedElement("search").value
            .toLowerCase().trim();

    const filter =
        seedElement("filter").value;

    const colourFilter =
        seedElement("colourFilter").value;

    const favourites = getFavourites();

    catalogue.replaceChildren();

    const filtered = seeds.filter(seed =>

        seed.name.toLowerCase().includes(search) &&

        (filter === "all" ||
            seed.height === filter) &&

        (colourFilter === "all" ||
            seed.colour === colourFilter)

    );

    seedElement("catalogueCount").textContent =

        "Showing " + filtered.length +
        " of " + seeds.length + " varieties";

    if (!filtered.length) {

        showEmpty(
            catalogue,
            "No matching sunflower varieties found."
        );

        return;

    }

    filtered.forEach(seed => {

        const card = createElement(
            "article",
            "seed-variety-card"
        );

        card.append(

            createElement(
                "div",
                "seed-flower-icon",
                seed.icon
            ),

            createElement("h3","",seed.name),

            createElement("p","",seed.description)

        );

        const details = [

            "Height: " + seed.heightText,

            "Flowering: " + seed.bloom,

            "Example Spacing: " + seed.spacing,

            "Difficulty: " + seed.difficulty,

            "Purpose: " + seed.purpose.map(item =>
                purposeLabels[item] || item
            ).join(", ")

        ];

        details.forEach(detail => {

            card.appendChild(
                createElement(
                    "div",
                    "seed-detail",
                    detail
                )
            );

        });

        card.append(

            createElement(
                "span",
                "seed-tag",
                seed.colour.toUpperCase()
            ),

            createElement(
                "span",
                "seed-tag",
                seed.height.toUpperCase()
            )

        );

        card.appendChild(
            createButton(

                favourites.includes(seed.id)
                ? "★ Remove Favourite"
                : "☆ Add to Favourites",

                favourites.includes(seed.id)
                ? "seed-secondary"
                : "",

                () => toggleFavourite(seed.id)

            )
        );

        card.appendChild(
            createButton(
                "View Variety Details",
                "seed-secondary",
                () => showVarietyDetails(seed)
            )
        );

        card.appendChild(
            createButton(
                "📐 Use in Planting Planner",
                "seed-success",
                () => transferToPlanner(
                    seed.id,
                    "seed-catalogue"
                )
            )
        );

        catalogue.appendChild(card);

    });

}

/* =========================================
   DISPLAY FAVOURITES
========================================= */

function displayFavourites() {

    const list =
        seedElement("favouriteList");

    const favourites = getFavourites();

    list.replaceChildren();

    const selected = seeds.filter(seed =>
        favourites.includes(seed.id)
    );

    if (!selected.length) {

        showEmpty(
            list,
            "No favourite seeds saved."
        );

        return;

    }

    selected.forEach(seed => {

        const item = createElement(
            "div",
            "seed-history-item"
        );

        item.append(

            createElement(
                "strong",
                "",
                "⭐ " + seed.name
            ),

            createElement(
                "p",
                "",
                seed.description
            )

        );

        const actions = createElement(
            "div",
            "seed-history-actions"
        );

        actions.append(

            createButton(
                "View Details",
                "seed-secondary",
                () => showVarietyDetails(seed)
            ),

            createButton(
                "📐 Create Planting Plan",
                "seed-success",
                () => transferToPlanner(
                    seed.id,
                    "favourite-seed"
                )
            ),

            createButton(
                "Remove Favourite",
                "seed-danger",
                () => toggleFavourite(seed.id)
            )

        );

        item.appendChild(actions);

        list.appendChild(item);

    });

}

/* =========================================
   VARIETY COMPARISON
========================================= */

function setupComparison() {

    ["compareOne","compareTwo"].forEach(id => {

        const select = seedElement(id);

        select.replaceChildren();

        seeds.forEach(seed => {

            const option = createElement(
                "option",
                "",
                seed.name
            );

            option.value = seed.id;

            select.appendChild(option);

        });

    });

    seedElement("compareTwo").selectedIndex = 1;

}

function resetComparison() {

    const result =
        seedElement("comparisonResult");

    result.replaceChildren(

        createElement(
            "p",
            "seed-small",
            "Select two varieties and press Compare Varieties."
        )

    );

}

seedElement("compareOne")
.addEventListener("change",resetComparison);

seedElement("compareTwo")
.addEventListener("change",resetComparison);

seedElement("compareButton")
.addEventListener("click",function() {

    const first = findSeed(
        seedElement("compareOne").value
    );

    const second = findSeed(
        seedElement("compareTwo").value
    );

    if (
        !first ||
        !second ||
        first.id === second.id
    ) {

        resetComparison();

        notify(
            "Choose Different Varieties",
            "Please select two different sunflower varieties.",
            "warning"
        );

        return;

    }

    const result =
        seedElement("comparisonResult");

    result.replaceChildren();

    const table = createElement(
        "table",
        "seed-table"
    );

    const rows = [

        ["Feature",first.name,second.name],

        ["Height",first.heightText,second.heightText],

        ["Colour",first.colour,second.colour],

        ["Flowering Period",first.bloom,second.bloom],

        ["Example Spacing",first.spacing,second.spacing],

        [
            "Planner Plant Spacing",
            first.plantSpacing + " cm",
            second.plantSpacing + " cm"
        ],

        [
            "Planner Row Spacing",
            first.rowSpacing + " cm",
            second.rowSpacing + " cm"
        ],

        ["Difficulty",first.difficulty,second.difficulty],

        [
            "Planting Purpose",
            first.purpose.map(item =>
                purposeLabels[item] || item
            ).join(", "),
            second.purpose.map(item =>
                purposeLabels[item] || item
            ).join(", ")
        ],

        [
            "Planting Space",
            first.space.map(item =>
                spaceLabels[item] || item
            ).join(", "),
            second.space.map(item =>
                spaceLabels[item] || item
            ).join(", ")
        ],

        ["Description",first.description,second.description]

    ];

    const thead = createElement("thead");

    const tbody = createElement("tbody");

    rows.forEach((row,index) => {

        const tr = createElement("tr");

        row.forEach(value => {

            tr.appendChild(
                createElement(
                    index === 0 ? "th" : "td",
                    "",
                    value
                )
            );

        });

        if (index === 0) {

            thead.appendChild(tr);

        } else {

            tbody.appendChild(tr);

        }

    });

    table.append(thead,tbody);

    result.appendChild(table);

    const actions = createElement(
        "div",
        "seed-grid"
    );

    actions.append(

        createButton(
            "Plan With " + first.name,
            "seed-success",
            () => transferToPlanner(
                first.id,
                "variety-comparison"
            )
        ),

        createButton(
            "Plan With " + second.name,
            "seed-success",
            () => transferToPlanner(
                second.id,
                "variety-comparison"
            )
        )

    );

    result.appendChild(actions);

    result.appendChild(
        createElement(
            "p",
            "seed-small",
            "These are approximate catalogue values. Verify actual specifications with your seed supplier."
        )
    );

});

/* =========================================
   LOAD SAVED RECOMMENDATION
========================================= */

function loadRecommendation(record) {

    const fields = [
        "purpose",
        "space",
        "height",
        "colour",
        "experience"
    ];

    fields.forEach(id => {

        const field = seedElement(id);

        const value = record[id];

        if (
            Array.from(field.options).some(
                option => option.value === value
            )
        ) {

            field.value = value;

        } else {

            field.selectedIndex = 0;

        }

    });

    seedElement("areaName").value =
        String(record.areaName || "").slice(0,100);

    seedElement("sunlight").value =

        validNumber(record.sunlight,0,24)

        ? Number(record.sunlight)

        : "";

    const source = record.sunlightSource;

    if (
        source &&
        source.source === "sunlight-advisor" &&
        validNumber(source.hours,0,24) &&
        Number(source.hours) === Number(record.sunlight)
    ) {

        importedSunlight = {...source};

        seedElement("sunlightSource").textContent =

            "Restored saved sunlight assessment: " +

            safeText(source.location) +

            " | " + source.hours + " hours | " +

            safeText(source.assessmentDate);

    } else {

        importedSunlight = null;

        seedElement("sunlightSource").textContent =
            "Using sunlight hours from a saved recommendation.";

    }

    formVersion++;

    resetRecommendation();

    seedElement("seedFinder").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    notify(
        "Preferences Loaded",
        "Your saved planting preferences have been restored. Generate a new recommendation to review them.",
        "success"
    );

}

/* =========================================
   DISPLAY SELECTION HISTORY
========================================= */

function displayHistory() {

    const history = getSeedHistory();

    const list = seedElement("historyList");

    const search = seedElement("historySearch")
        .value.toLowerCase().trim();

    const filter =
        seedElement("historyFilter").value;

    list.replaceChildren();

    const filtered = history.filter(record => {

        const text = [

            record.name,

            record.variety,

            record.areaName,

            record.sunlightSource?.location

        ].map(value =>
            String(value || "").toLowerCase()
        ).join(" ");

        return text.includes(search) &&

            (
                filter === "all" ||
                filter === getMatchLevel(record.score)
            );

    });

    if (!filtered.length) {

        showEmpty(

            list,

            history.length

            ? "No matching selection records."

            : "No selection records available."

        );

        return;

    }

    filtered.forEach(record => {

        const item = createElement(
            "div",
            "seed-history-item"
        );

        item.style.borderLeftColor =
            getMatchColour(record.score);

        item.appendChild(
            createElement(
                "strong",
                "",
                safeText(
                    record.name || record.variety,
                    "Unknown Variety"
                )
            )
        );

        const details = [

            "Compatibility Score: " +
                scoreText(record.score),

            "Planting Area: " +
                safeText(record.areaName),

            "Purpose: " +
                safeText(
                    purposeLabels[record.purpose] ||
                    record.purpose
                ),

            "Planting Space: " +
                safeText(
                    spaceLabels[record.space] ||
                    record.space
                ),

            "Sunlight: " +

                (
                    validNumber(record.sunlight,0,24)
                    ? record.sunlight + " hours"
                    : "Not recorded"
                ),

            "Data Source: " +

                (
                    record.sunlightSource?.source ===
                        "sunlight-advisor"

                    ? "Sunlight Advisor — " +
                        safeText(
                            record.sunlightSource.location
                        )

                    : record.sunlightSource?.source === "manual"

                    ? "Manual Entry"

                    : "Older Record"
                ),

            "Date: " + safeText(record.date)

        ];

        details.forEach(detail => {

            item.appendChild(
                createElement("div","",detail)
            );

        });

        const actions = createElement(
            "div",
            "seed-history-actions"
        );

        const seed = resolveSeed(record);

        actions.appendChild(
            createButton(
                "View Recommendation",
                "seed-secondary",
                function() {

                    showDetails(

                        safeText(
                            record.name,
                            "Saved Recommendation"
                        ),

                        safeText(
                            record.reason,
                            "Detailed matching reasons were not saved."
                        ) +

                        "\n\n" +

                        safeText(
                            record.plantingInfo,
                            seed
                            ? seed.description
                            : "Variety information unavailable."
                        )

                    );

                }
            )
        );

        actions.appendChild(
            createButton(
                "Reuse Preferences",
                "seed-secondary",
                () => loadRecommendation(record)
            )
        );

        if (seed) {

            actions.appendChild(
                createButton(
                    "📐 Create Planting Plan",
                    "seed-success",
                    () => transferToPlanner(
                        seed.id,
                        "selection-history",
                        record
                    )
                )
            );

        }

        actions.appendChild(
            createButton(
                "Delete Record",
                "seed-danger",
                async function() {

                    const confirmed =
                        await confirmSeedAction(

                            "Delete Recommendation?",

                            "This saved seed selection record will be removed."

                        );

                    if (!confirmed) return;

                    const latestHistory =
                        getSeedHistory();

                    const index =
                        latestHistory.findIndex(saved =>

                            record.id

                            ? saved.id === record.id

                            : JSON.stringify(saved) ===
                                JSON.stringify(record)

                        );

                    if (index === -1) {

                        refreshSavedData();

                        return;

                    }

                    latestHistory.splice(index,1);

                    if (
                        !saveStorage(
                            historyKey,
                            latestHistory
                        )
                    ) return;

                    if (
                        currentRecommendation &&
                        currentRecommendation.id === record.id
                    ) {

                        recommendationSaved = false;

                        seedElement("saveButton").disabled =
                            false;

                        seedElement("saveButton").textContent =
                            "💾 Save Recommendation";

                    }

                    refreshSavedData();

                    notify(
                        "Record Deleted",
                        "The seed recommendation has been removed.",
                        "success"
                    );

                }
            )
        );

        item.appendChild(actions);

        list.appendChild(item);

    });

}

/* =========================================
   CLEAR SELECTION HISTORY
========================================= */

seedElement("clearButton")
.addEventListener("click",async function() {

    if (!getSeedHistory().length) {

        notify(
            "No Records",
            "There are no saved recommendations to clear.",
            "info"
        );

        return;

    }

    const confirmed = await confirmSeedAction(

        "Clear Selection History?",

        "All saved recommendations will be deleted. Favourite seeds, prepared seed selections and existing planting plans will not be removed."

    );

    if (!confirmed) return;

    if (!saveStorage(historyKey,[])) return;

    if (currentRecommendation) {

        recommendationSaved = false;

        seedElement("saveButton").disabled = false;

        seedElement("saveButton").textContent =
            "💾 Save Recommendation";

    }

    refreshSavedData();

    notify(
        "History Cleared",
        "All saved selection records have been removed.",
        "success"
    );

});

/* =========================================
   SEED SELECTION GUIDE
========================================= */

function renderGuide() {

    const guide = [

        {
            icon: "🌱",
            title: "Seed Quality",
            text: "Purchase seeds from reliable suppliers. Check packaging, variety information and recommended planting instructions."
        },

        {
            icon: "📏",
            title: "Available Space",
            text: "Select compact varieties for containers and larger varieties for suitable open gardens or cultivation areas."
        },

        {
            icon: "☀️",
            title: "Sunlight Requirements",
            text: "Most sunflower varieties grow best with at least six hours of direct sunlight daily."
        },

        {
            icon: "💐",
            title: "Commercial Flowers",
            text: "Consider flowering period, stem quality, flower appearance and market requirements when selecting commercial cut flowers."
        },

        {
            icon: "🌻",
            title: "Seed Production",
            text: "Choose varieties intended for seed production and confirm their pollination and maturity requirements."
        },

        {
            icon: "📋",
            title: "Planting Preparation",
            text: "Review planting spacing, soil conditions, water availability and supplier guidance before preparing your cultivation plan."
        }

    ];

    const grid = seedElement("guideGrid");

    grid.replaceChildren();

    guide.forEach(item => {

        const card = createElement(
            "div",
            "seed-guide-card"
        );

        card.append(

            createElement(
                "div",
                "seed-guide-icon",
                item.icon
            ),

            createElement(
                "h3",
                "",
                item.title
            ),

            createElement(
                "p",
                "",
                item.text
            )

        );

        grid.appendChild(card);

    });

}

/* =========================================
   FORM EVENTS
========================================= */

seedElement("seedForm")
.addEventListener("input",function(event) {

    formVersion++;

    if (
        event.target.id === "sunlight" ||
        event.target.id === "areaName"
    ) {

        importedSunlight = null;

        seedElement("sunlightSource").textContent =
            "Using manually entered planting area and sunlight hours.";

    }

    resetRecommendation();

});

seedElement("seedForm")
.addEventListener("reset",function() {

    formVersion++;

    importedSunlight = null;

    resetRecommendation();

    seedElement("sunlightSource").textContent =
        "Using manually entered sunlight hours.";

});

/* =========================================
   FILTER EVENTS
========================================= */

seedElement("search")
.addEventListener("input",displayCatalogue);

seedElement("filter")
.addEventListener("change",displayCatalogue);

seedElement("colourFilter")
.addEventListener("change",displayCatalogue);

seedElement("historySearch")
.addEventListener("input",displayHistory);

seedElement("historyFilter")
.addEventListener("change",displayHistory);

/* =========================================
   REFRESH SAVED DATA
========================================= */

function refreshSavedData() {

    displayCatalogue();

    displayFavourites();

    displayHistory();

    updateStatistics();

    updateIntegrationStatus();

    updateResultFavouriteButton();

    if (currentRecommendation) {

        recommendationSaved =
            getSeedHistory().some(record =>
                record.id === currentRecommendation.id
            );

        seedElement("saveButton").disabled =
            recommendationSaved;

        seedElement("saveButton").textContent =

            recommendationSaved

            ? "✓ Recommendation Saved"

            : "💾 Save Recommendation";

    }

}

/* =========================================
   CROSS-TAB INTEGRATION
========================================= */

window.addEventListener("storage",function(event) {

    if (

        event.key === historyKey ||

        event.key === favouriteKey ||

        event.key === sunlightKey ||

        event.key === transferKey ||

        event.key === null

    ) {

        refreshSavedData();

    }

});

window.addEventListener("pageshow",function() {

    refreshSavedData();

});

document.addEventListener(
    "visibilitychange",
    function() {

        if (!document.hidden) {

            refreshSavedData();

        }

    }
);

/* =========================================
   INITIALIZE SYSTEM
========================================= */

setupComparison();

renderGuide();

refreshSavedData();

