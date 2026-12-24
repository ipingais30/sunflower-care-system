

const storageKey = "sunflowerDiseaseHistory";

let currentDiagnosis = null;
let previewURL = null;

const pestElement = function(id) {
    return document.getElementById(id);
};

/* POPUP FUNCTIONS */

function notify(title, message, icon) {

    if (typeof Swal !== "undefined") {

        return Swal.fire({
            title: title,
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

async function confirmPestAction(title, message) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({

            title: title,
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

/* DISEASE KNOWLEDGE BASE */

const diseases = [

    {
        name: "Possible Powdery Mildew",

        symptoms: {
            white: 5,
            yellow: 1
        },

        cause:
            "Possible fungal infection affecting leaf surfaces.",

        treatment:
            "Inspect affected leaves, remove heavily infected material where appropriate and improve airflow. Consult a specialist about approved fungicides if needed.",

        prevention:
            "Maintain suitable plant spacing and avoid overcrowding."
    },

    {
        name: "Possible Sunflower Rust",

        symptoms: {
            rust: 5,
            yellow: 1
        },

        cause:
            "Possible rust fungal infection.",

        treatment:
            "Inspect both sides of affected leaves and seek confirmation before applying any treatment. Remove severely infected material where appropriate.",

        prevention:
            "Use suitable resistant varieties when available and reduce prolonged leaf wetness."
    },

    {
        name: "Possible Aphid Infestation",

        symptoms: {
            insects: 3,
            sticky: 4,
            yellow: 1
        },

        cause:
            "Possible sap-feeding insect infestation.",

        treatment:
            "Inspect leaf undersides and stems. For small infestations, consider gentle water spraying where suitable. Use approved pest-control products only according to their labels.",

        prevention:
            "Inspect plants regularly and protect beneficial insects."
    },

    {
        name: "Possible Leaf-Chewing Pests",

        symptoms: {
            holes: 5,
            insects: 2
        },

        cause:
            "Possible caterpillars, beetles or other leaf-chewing insects.",

        treatment:
            "Inspect damaged leaves and identify the pest before treatment. Remove visible pests manually when practical.",

        prevention:
            "Inspect planting areas regularly and use appropriate physical barriers when suitable."
    },

    {
        name: "Possible White Mold or Stem Rot",

        symptoms: {
            mold: 5,
            rot: 4,
            wilting: 2
        },

        cause:
            "Possible fungal disease affecting stems or other plant tissues.",

        treatment:
            "Avoid spreading affected material. Seek agricultural advice promptly, especially if symptoms are spreading across multiple plants.",

        prevention:
            "Improve drainage and airflow, avoid overcrowding and follow suitable crop rotation practices."
    },

    {
        name: "Possible Water or Root Stress",

        symptoms: {
            wilting: 4,
            dry: 3,
            yellow: 1
        },

        cause:
            "Possible insufficient water, excessive watering, root damage or heat stress.",

        treatment:
            "Check soil moisture and drainage before adjusting watering. Inspect roots and stems for signs of damage or disease.",

        prevention:
            "Maintain appropriate watering practices and well-drained soil."
    },

    {
        name: "Possible Nutrient or Environmental Stress",

        symptoms: {
            yellow: 2,
            dry: 2
        },

        cause:
            "Possible nutrient imbalance, unsuitable soil conditions or environmental stress.",

        treatment:
            "Review soil conditions, sunlight and watering practices. Consider soil testing before adding fertilizer.",

        prevention:
            "Maintain suitable soil conditions and follow fertilizer product instructions."
    }

];

/* SYMPTOM LABELS */

const symptomLabels = {

    yellow: "Yellow leaves",

    white: "White powder on leaves",

    rust: "Orange or brown raised spots",

    holes: "Holes or chewed leaves",

    insects: "Small insects",

    sticky: "Sticky residue",

    wilting: "Wilting leaves",

    rot: "Rotting stems",

    mold: "Cotton-like fungal growth",

    dry: "Dry leaf edges"

};

/* STORAGE */

function getHistory() {

    try {

        const data = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
        );

        return Array.isArray(data)
            ? data.filter(record =>
                record && typeof record === "object")
            : [];

    } catch {

        return [];

    }

}

function savePestHistory(history) {

    try {

        localStorage.setItem(
            storageKey,
            JSON.stringify(history)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Unable to update diagnosis records.",
            "error"
        );

        return false;

    }

}

/* STATISTICS */

function updateStatistics() {

    const history = getHistory();

    pestElement("totalAssessments").textContent =
        history.length;

    const totalAffected = history.reduce(
        function(total, record) {

            const affected = Number(record.affected);

            return total + (
                Number.isInteger(affected) &&
                affected > 0
                    ? affected
                    : 0
            );

        }, 0
    );

    pestElement("totalAffected").textContent =
        totalAffected.toLocaleString();

    const highRisk = history.filter(
        function(record) {

            return String(record.risk)
                .toUpperCase() === "HIGH";

        }
    ).length;

    pestElement("highRiskCount").textContent =
        highRisk;

    const latest = history[0];

    const risk = latest
        ? String(latest.risk || "").toUpperCase()
        : "";

    const latestRisk = pestElement("latestRisk");

    latestRisk.textContent =
        ["HIGH", "MEDIUM", "LOW"].includes(risk)
        ? risk
        : "—";

    latestRisk.style.color =
        risk === "HIGH" ? "#f87171" :
        risk === "MEDIUM" ? "#facc15" :
        risk === "LOW" ? "#4ade80" :
        "#facc15";

}

/* SYMPTOM COUNTER */

function updateSymptomCounter() {

    const checkboxes = document.querySelectorAll(
        "#diagnosisForm .symptom input"
    );

    let selected = 0;

    checkboxes.forEach(function(checkbox) {

        checkbox.closest(".symptom")
            .classList.toggle(
                "selected",
                checkbox.checked
            );

        if (checkbox.checked) {

            selected++;

        }

    });

    pestElement("symptomCounter").textContent =
        selected + " of " +
        checkboxes.length +
        " symptoms selected";

}

/* PHOTO PREVIEW */

function clearPhotoPreview() {

    if (previewURL) {

        URL.revokeObjectURL(previewURL);

        previewURL = null;

    }

    const preview = pestElement("preview");

    preview.removeAttribute("src");

    preview.style.display = "none";

    pestElement("photoName").textContent = "";

}

pestElement("photo")
.addEventListener("change", function() {

    const file = this.files[0];

    clearPhotoPreview();

    if (!file) return;

    const allowedTypes = [

        "image/jpeg",
        "image/png",
        "image/webp"

    ];

    if (!allowedTypes.includes(file.type) ||
        file.size > 5 * 1024 * 1024) {

        this.value = "";

        notify(
            "Invalid Image",
            "Select a JPG, PNG or WEBP image no larger than 5 MB.",
            "error"
        );

        return;

    }

    previewURL = URL.createObjectURL(file);

    const preview = pestElement("preview");

    preview.src = previewURL;

    preview.style.display = "block";

    pestElement("photoName").textContent =
        file.name + " | " +
        (file.size / 1024 / 1024).toFixed(2) +
        " MB";

});

pestElement("preview")
.addEventListener("error", function() {

    if (!previewURL) return;

    clearPhotoPreview();

    pestElement("photo").value = "";

    notify(
        "Image Error",
        "The selected image could not be displayed.",
        "error"
    );

});

/* RESET DIAGNOSIS */

function resetDiagnosis() {

    currentDiagnosis = null;

    pestElement("diagnosisIcon").textContent = "🛡️";

    pestElement("result").textContent =
        "Waiting for Assessment";

    pestElement("risk").textContent =
        "Risk Level: --";

    pestElement("risk").className = "risk";

    pestElement("cause").textContent =
        "Select symptoms to begin analysis.";

    pestElement("treatment").textContent =
        "Treatment recommendations will appear here.";

    pestElement("prevention").textContent =
        "Prevention advice will appear here.";

    pestElement("summary").textContent =
        "No assessment completed.";

    pestElement("nextAction").textContent =
        "Complete an assessment to receive recommended next actions.";

    pestElement("saveButton").disabled = true;

}

/* PLANT HEALTH ANALYSIS */

pestElement("diagnosisForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const area =
        pestElement("area").value.trim();

    const affected =
        Number(pestElement("affected").value);

    const severity =
        pestElement("severity").value;

    const symptoms = Array.from(

        document.querySelectorAll(
            "#diagnosisForm .symptom input:checked"
        )

    ).map(function(item) {

        return item.value;

    });

    if (!area ||
        !Number.isInteger(affected) ||
        affected < 1 ||
        affected > 1000000) {

        notify(
            "Invalid Input",
            "Please enter valid planting area details.",
            "error"
        );

        return;

    }

    if (symptoms.length === 0) {

        notify(
            "No Symptoms Selected",
            "Please select at least one observed symptom.",
            "warning"
        );

        return;

    }

    const matches = diseases.map(function(disease) {

        let score = 0;

        symptoms.forEach(function(symptom) {

            score += disease.symptoms[symptom] || 0;

        });

        return {

            ...disease,

            score: score

        };

    }).sort(function(a, b) {

        return b.score - a.score;

    });

    const best = matches[0];

    let diagnosis = best.name;

    let cause = best.cause;

    let treatment = best.treatment;

    let prevention = best.prevention;

    if (best.score < 3 ||
        (matches[1].score > 0 &&
        best.score === matches[1].score)) {

        diagnosis = "Uncertain Plant Condition";

        const possibleConditions = matches
            .filter(item => item.score > 0)
            .slice(0, 2)
            .map(item => item.name);

        cause =
            "Several conditions may produce similar symptoms. " +
            "Possible causes include " +
            possibleConditions.join(" and ") +
            ".";

        treatment =
            "Inspect plants more closely and obtain specialist " +
            "advice before applying any chemical treatment.";

        prevention =
            "Maintain appropriate watering, drainage, " +
            "plant spacing and regular inspections.";

    } else if (matches[1].score >= 4) {

        cause +=
            " Another possible condition is " +
            matches[1].name + ".";

    }

    let risk;
    let icon;
    let nextAction;

    if (severity === "severe" ||
        symptoms.includes("rot") ||
        symptoms.includes("mold")) {

        risk = "HIGH";

        icon = "🚨";

        nextAction =
            "Prioritize inspection of the affected area. " +
            "Seek agricultural advice promptly and avoid " +
            "spreading potentially infected material.";

    } else if (
        severity === "moderate" ||
        symptoms.length >= 3
    ) {

        risk = "MEDIUM";

        icon = "⚠️";

        nextAction =
            "Inspect affected plants more closely, " +
            "record symptom changes and verify the " +
            "possible condition before treatment.";

    } else {

        risk = "LOW";

        icon = "🔍";

        nextAction =
            "Continue regular inspections and monitor " +
            "whether symptoms worsen or spread.";

    }

    pestElement("diagnosisIcon").textContent = icon;

    pestElement("result").textContent = diagnosis;

    pestElement("risk").textContent =
        "Risk Level: " + risk;

    pestElement("risk").className =
        "risk " + risk.toLowerCase();

    pestElement("cause").textContent = cause;

    pestElement("treatment").textContent = treatment;

    pestElement("prevention").textContent = prevention;

    pestElement("summary").textContent =
        area + " | " +
        affected + " affected plant(s) | " +
        severity + " observed damage | " +
        symptoms.length + " selected symptom(s).";

    pestElement("nextAction").textContent =
        nextAction;

    currentDiagnosis = {

        area,

        affected,

        severity,

        symptoms,

        diagnosis,

        risk,

        cause,

        treatment,

        prevention,

        nextAction,

        date: new Date().toLocaleString()

    };

    pestElement("saveButton").disabled = false;

    if (risk === "HIGH") {

        notify(
            "High Risk Warning",
            "Inspect the affected planting area promptly and seek agricultural advice.",
            "warning"
        );

    }

});

/* SAVE DIAGNOSIS */

pestElement("saveButton")
.addEventListener("click", function() {

    if (!currentDiagnosis) return;

    const history = getHistory();

    history.unshift(currentDiagnosis);

    if (!savePestHistory(history)) return;

    currentDiagnosis = null;

    this.disabled = true;

    displayHistory();

    updateStatistics();

    notify(
        "Diagnosis Saved",
        "Your plant health assessment has been saved.",
        "success"
    );

});

/* DISPLAY HISTORY */

function displayHistory() {

    const history = getHistory();

    const search = pestElement("historySearch")
        .value.trim().toLowerCase();

    const filter = pestElement("historyFilter").value;

    const list = pestElement("historyList");

    list.replaceChildren();

    const filtered = history.filter(function(record) {

        const area = String(record.area || "")
            .toLowerCase();

        const diagnosis = String(record.diagnosis || "")
            .toLowerCase();

        const risk = String(record.risk || "")
            .toUpperCase();

        const matchesSearch =
            area.includes(search) ||
            diagnosis.includes(search);

        const matchesFilter =
            filter === "all" ||
            risk === filter;

        return matchesSearch && matchesFilter;

    });

    if (filtered.length === 0) {

        const empty = document.createElement("div");

        empty.className = "pest-empty";

        empty.textContent = history.length
            ? "No matching diagnosis records."
            : "No diagnosis records available.";

        list.appendChild(empty);

        return;

    }

    filtered.forEach(function(record) {

        const item = document.createElement("div");

        item.className = "pest-history-item";

        const risk = String(record.risk || "")
            .toUpperCase();

        item.style.borderLeftColor =
            risk === "HIGH" ? "#ef4444" :
            risk === "MEDIUM" ? "#facc15" :
            risk === "LOW" ? "#22c55e" :
            "#64748b";

        const title = document.createElement("strong");

        title.textContent =
            record.area || "Unnamed Planting Area";

        item.appendChild(title);

        const symptoms = Array.isArray(record.symptoms)
            ? record.symptoms.map(function(symptom) {

                return symptomLabels[symptom] ||
                    symptom;

            }).join(", ")
            : "Not recorded";

        const details = [

            "Possible Condition: " +
                (record.diagnosis || "Not recorded"),

            "Affected Plants: " +
                (record.affected ?? "Not recorded"),

            "Damage Severity: " +
                (record.severity || "Not recorded"),

            "Risk Level: " +
                (record.risk || "Not recorded"),

            "Observed Symptoms: " + symptoms,

            "Date: " +
                (record.date || "Not recorded")

        ];

        details.forEach(function(detail) {

            const line = document.createElement("div");

            line.textContent = detail;

            item.appendChild(line);

        });

        const actions = document.createElement("div");

        actions.className = "pest-history-actions";

        const viewButton = document.createElement("button");

        viewButton.type = "button";

        viewButton.className =
            "pest-btn pest-secondary";

        viewButton.textContent =
            "View Treatment & Prevention";

        viewButton.addEventListener("click", function() {

            const message =

                "Possible Cause: " +
                (record.cause || "Not recorded") +

                "\n\nTreatment: " +
                (record.treatment || "Not recorded") +

                "\n\nPrevention: " +
                (record.prevention || "Not recorded") +

                "\n\nNext Action: " +
                (record.nextAction ||
                    "Review current plant conditions.");

            if (typeof Swal !== "undefined") {

                const content =
                    document.createElement("div");

                content.style.whiteSpace = "pre-line";

                content.style.textAlign = "left";

                content.style.lineHeight = "1.7";

                content.textContent = message;

                Swal.fire({

                    title: record.diagnosis ||
                        "Saved Diagnosis",

                    html: content,

                    icon: "info",

                    background: "#1e293b",

                    color: "#ffffff",

                    confirmButtonColor: "#ca8a04"

                });

            } else {

                alert(message);

            }

        });

        const deleteButton =
            document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className =
            "pest-btn pest-danger";

        deleteButton.textContent = "Delete Record";

        deleteButton.addEventListener(
            "click",
            async function() {

                const confirmed = await confirmPestAction(

                    "Delete Diagnosis?",

                    "This saved diagnosis record will be removed."

                );

                if (!confirmed) return;

                const latestHistory = getHistory();

                const index = latestHistory.findIndex(
                    function(savedRecord) {

                        return JSON.stringify(savedRecord) ===
                            JSON.stringify(record);

                    }
                );

                if (index === -1) {

                    displayHistory();

                    updateStatistics();

                    return;

                }

                latestHistory.splice(index, 1);

                if (!savePestHistory(latestHistory)) return;

                displayHistory();

                updateStatistics();

                notify(
                    "Record Deleted",
                    "The diagnosis record has been removed.",
                    "success"
                );

            }
        );

        actions.append(viewButton, deleteButton);

        item.appendChild(actions);

        list.appendChild(item);

    });

}

/* SEARCH AND FILTER */

pestElement("historySearch")
.addEventListener("input", displayHistory);

pestElement("historyFilter")
.addEventListener("change", displayHistory);

/* CLEAR HISTORY */

pestElement("clearButton")
.addEventListener("click", async function() {

    if (getHistory().length === 0) {

        notify(
            "No Records",
            "There are no saved diagnosis records.",
            "info"
        );

        return;

    }

    const confirmed = await confirmPestAction(

        "Clear Diagnosis History?",

        "All saved diagnosis records will be deleted."

    );

    if (!confirmed) return;

    if (!savePestHistory([])) return;

    displayHistory();

    updateStatistics();

    notify(
        "History Cleared",
        "All diagnosis records have been removed.",
        "success"
    );

});

/* FORM CHANGES */

pestElement("diagnosisForm")
.addEventListener("input", function() {

    updateSymptomCounter();

    resetDiagnosis();

});

pestElement("diagnosisForm")
.addEventListener("reset", function() {

    clearPhotoPreview();

    resetDiagnosis();

    setTimeout(updateSymptomCounter, 0);

});

/* CROSS-TAB UPDATES */

window.addEventListener("storage", function(event) {

    if (event.key === storageKey ||
        event.key === null) {

        displayHistory();

        updateStatistics();

    }

});

/* INITIALIZE */

updateSymptomCounter();

displayHistory();

updateStatistics();

