

let currentAssessment = null;

const storageKey = "sunflowerSunlightHistory";

const sunElement = function(id) {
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

async function confirmSunAction(title, message) {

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

/* STORAGE */

function getHistory() {

    try {

        const data = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
        );

        return Array.isArray(data)
            ? data.filter(record =>
                record && typeof record === "object"
            )
            : [];

    } catch {

        return [];

    }

}

function saveSunHistory(history) {

    try {

        localStorage.setItem(
            storageKey,
            JSON.stringify(history)
        );

        return true;

    } catch {

        notify(
            "Storage Error",
            "Unable to update assessment records.",
            "error"
        );

        return false;

    }

}

/* RISK CLASSIFICATION */

function getSunRisk(hours) {

    if (!Number.isFinite(hours) ||
        hours < 0 || hours > 24) {

        return "unknown";

    }

    if (hours < 4) {
        return "high";
    }

    if (hours < 6) {
        return "moderate";
    }

    return "low";

}

/* UPDATE STATISTICS */

function updateStatistics() {

    const history = getHistory();

    const validRecords = history.filter(function(record) {

        return record.hours !== null &&
            record.hours !== "" &&
            getSunRisk(Number(record.hours)) !== "unknown";

    });

    sunElement("totalAssessments").textContent =
        history.length;

    const totalHours = validRecords.reduce(
        function(total, record) {

            return total + Number(record.hours);

        }, 0
    );

    sunElement("averageSunlight").textContent =
        validRecords.length
        ? (totalHours / validRecords.length).toFixed(1) + " h"
        : "—";

    const highRisk = validRecords.filter(
        function(record) {

            return getSunRisk(
                Number(record.hours)
            ) === "high";

        }
    ).length;

    sunElement("highRiskCount").textContent =
        highRisk;

    const latest = history[0];

    sunElement("latestScore").textContent =
        latest &&
        latest.score !== null &&
        Number.isFinite(Number(latest.score))
        ? latest.score + "%"
        : "—";

}

/* RESET RESULTS */

function resetSunResults(message) {

    currentAssessment = null;

    sunElement("score").textContent = "--%";

    sunElement("score").style.color = "#facc15";

    sunElement("progressBar").style.width = "0%";

    sunElement("status").textContent =
        message || "Waiting for Assessment";

    sunElement("status").style.color = "#ffffff";

    sunElement("risk").textContent =
        "Not analyzed yet.";

    sunElement("sunlightTarget").textContent =
        "Most sunflowers require approximately " +
        "6 to 8 hours of direct sunlight daily.";

    sunElement("recommendation").textContent =
        "Complete the assessment to receive recommendations.";

    sunElement("saveButton").disabled = true;

}

/* SUNLIGHT ANALYSIS */

sunElement("sunlightForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const location =
        sunElement("location").value.trim();

    const hoursInput =
        sunElement("hours").value;

    const hours = Number(hoursInput);

    const area = sunElement("area").value;

    const shade = sunElement("shade").value;

    const stage = sunElement("stage").value;

    if (!location ||
        hoursInput === "" ||
        !Number.isFinite(hours) ||
        hours < 0 ||
        hours > 24) {

        notify(
            "Invalid Input",
            "Please enter valid assessment details.",
            "error"
        );

        return;

    }

    if (hours > 13) {

        const proceed = await confirmSunAction(
            "Unusually Long Sunlight Duration",
            "More than 13 hours of direct sunlight is " +
            "unusual in Malaysia. Please verify your " +
            "observation before continuing."
        );

        if (!proceed) return;

        if (
            sunElement("location").value.trim() !== location ||
            sunElement("hours").value !== hoursInput ||
            sunElement("area").value !== area ||
            sunElement("shade").value !== shade ||
            sunElement("stage").value !== stage
        ) {

            resetSunResults("Please Analyze Again");

            return;

        }

    }

    const score = Math.min(
        100,
        Math.round(hours / 8 * 100)
    );

    let status;
    let risk;
    let color;
    let recommendation;

    if (hours >= 6) {

        status = "Suitable Sunlight";

        risk = "Low sunlight deficiency risk";

        color = "#22c55e";

        recommendation =
            "Your planting area receives a generally " +
            "suitable amount of direct sunlight. " +
            "Maintain appropriate watering and soil care.";

    } else if (hours >= 4) {

        status = "Needs Improvement";

        risk = "Moderate sunlight deficiency risk";

        color = "#facc15";

        recommendation =
            "Consider selecting a brighter planting " +
            "location to achieve at least six hours " +
            "of direct sunlight daily.";

    } else {

        status = "Insufficient Sunlight";

        risk = "High sunlight deficiency risk";

        color = "#ef4444";

        recommendation =
            "Consider relocating your sunflowers " +
            "to a sunnier area. Insufficient light " +
            "may reduce flowering and development.";

    }

    if (area === "indoor") {

        recommendation +=
            " Indoor plants may require a suitable " +
            "horticultural grow light.";

    }

    if (area === "balcony") {

        recommendation +=
            " Check whether nearby buildings block " +
            "direct sunlight during the day.";

    }

    if (area === "farm") {

        recommendation +=
            " Assess sunlight across different " +
            "sections of the planting area.";

    }

    if (area === "greenhouse") {

        recommendation +=
            " Check whether greenhouse coverings " +
            "reduce available sunlight.";

    }

    if (shade === "heavy") {

        recommendation +=
            " Review nearby trees and structures " +
            "that may cause excessive shade.";

    }

    if (shade === "partial") {

        recommendation +=
            " Observe when shade covers your planting " +
            "area and confirm actual direct sunlight hours.";

    }

    if (stage === "seedling") {

        recommendation +=
            " Gradually introduce indoor-raised " +
            "seedlings to strong outdoor sunlight.";

    }

    if (stage === "vegetative") {

        recommendation +=
            " Maintain suitable light conditions " +
            "to support leaf and stem development.";

    }

    if (stage === "flowering") {

        recommendation +=
            " Maintain adequate sunlight throughout " +
            "the flowering period.";

    }

    if (stage === "mature") {

        recommendation +=
            " Continue monitoring plant condition " +
            "as the sunflower approaches harvest.";

    }

    const additionalHours = Math.max(0, 6 - hours);

    sunElement("score").textContent =
        score + "%";

    sunElement("score").style.color = color;

    sunElement("progressBar").style.width =
        score + "%";

    sunElement("progressBar").style.background =
        color;

    sunElement("status").textContent = status;

    sunElement("status").style.color = color;

    sunElement("risk").textContent = risk;

    sunElement("sunlightTarget").textContent =
        additionalHours > 0
        ? "Aim for approximately " +
          additionalHours.toFixed(1) +
          " additional hours of direct sunlight " +
          "to reach the general six-hour target."
        : "Your recorded sunlight meets the " +
          "general minimum six-hour target.";

    sunElement("recommendation").textContent =
        recommendation;

    currentAssessment = {

        location,
        hours,
        area,
        shade,
        stage,
        score,
        status,
        risk,
        recommendation,

        date: new Date().toLocaleString()

    };

    sunElement("saveButton").disabled = false;

    if (hours < 4) {

        notify(
            "Sunlight Warning",
            "Your planting area may receive " +
            "insufficient direct sunlight.",
            "warning"
        );

    }

});

/* SAVE ASSESSMENT */

sunElement("saveButton")
.addEventListener("click", function() {

    if (!currentAssessment) return;

    const history = getHistory();

    history.unshift(currentAssessment);

    if (!saveSunHistory(history)) return;

    currentAssessment = null;

    this.disabled = true;

    displayHistory();

    updateStatistics();

    notify(
        "Assessment Saved",
        "Your sunlight assessment has been saved.",
        "success"
    );

});

/* FORM CHANGES */

sunElement("sunlightForm")
.addEventListener("input", function() {

    resetSunResults("Waiting for Assessment");

});

sunElement("sunlightForm")
.addEventListener("reset", function() {

    resetSunResults();

});

/* DISPLAY HISTORY */

function displayHistory() {

    const history = getHistory();

    const search = sunElement("historySearch")
        .value.trim().toLowerCase();

    const filter = sunElement("historyFilter").value;

    const list = sunElement("historyList");

    list.replaceChildren();

    const filteredHistory = history.map(
        function(record, index) {

            return {
                record: record,
                originalIndex: index
            };

        }
    ).filter(function(entry) {

        const record = entry.record;

        const matchesSearch = String(
            record.location || ""
        ).toLowerCase().includes(search);

        const risk = getSunRisk(
            Number(record.hours)
        );

        const matchesFilter =
            filter === "all" || filter === risk;

        return matchesSearch && matchesFilter;

    });

    if (filteredHistory.length === 0) {

        const empty = document.createElement("div");

        empty.className = "sun-empty";

        empty.textContent = history.length
            ? "No matching assessment records."
            : "No assessment records available.";

        list.appendChild(empty);

        return;

    }

    filteredHistory.forEach(function(entry) {

        const record = entry.record;

        const item = document.createElement("div");

        item.className = "sun-history-item";

        const riskLevel = getSunRisk(
            Number(record.hours)
        );

        item.style.borderLeftColor =
            riskLevel === "high"
            ? "#ef4444"
            : riskLevel === "moderate"
            ? "#facc15"
            : riskLevel === "low"
            ? "#22c55e"
            : "#64748b";

        const title = document.createElement("strong");

        title.textContent =
            record.location || "Unnamed Planting Area";

        item.appendChild(title);

        const details = [

            "Direct Sunlight: " + record.hours + " hours",

            "Suitability Score: " + record.score + "%",

            "Status: " + record.status,

            "Risk: " + record.risk,

            "Planting Location: " + record.area,

            "Shade Conditions: " + record.shade,

            "Development Stage: " + record.stage,

            "Date: " + record.date

        ];

        details.forEach(function(detail) {

            const line = document.createElement("div");

            line.textContent = detail;

            item.appendChild(line);

        });

        const actions = document.createElement("div");

        actions.className = "sun-history-actions";

        const viewButton = document.createElement("button");

        viewButton.type = "button";

        viewButton.className = "sun-btn sun-secondary";

        viewButton.textContent = "View Recommendation";

        viewButton.addEventListener("click", function() {

            notify(
                record.location || "Assessment",
                record.recommendation ||
                "No recommendation available.",
                "info"
            );

        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "sun-btn sun-danger";

        deleteButton.textContent = "Delete Record";

        deleteButton.addEventListener(
            "click",
            async function() {

                const confirmed = await confirmSunAction(
                    "Delete Assessment?",
                    "This saved assessment will be removed."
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

                if (!saveSunHistory(latestHistory)) return;

                displayHistory();

                updateStatistics();

                notify(
                    "Record Deleted",
                    "The assessment has been removed.",
                    "success"
                );

            }
        );

        actions.appendChild(viewButton);

        actions.appendChild(deleteButton);

        item.appendChild(actions);

        list.appendChild(item);

    });

}

/* SEARCH AND FILTER */

sunElement("historySearch")
.addEventListener("input", displayHistory);

sunElement("historyFilter")
.addEventListener("change", displayHistory);

/* CLEAR ALL HISTORY */

sunElement("clearButton")
.addEventListener("click", async function() {

    if (getHistory().length === 0) {

        notify(
            "No Records",
            "There are no saved assessments to clear.",
            "info"
        );

        return;

    }

    const confirmed = await confirmSunAction(
        "Clear Assessment History?",
        "All saved sunlight assessments will be deleted."
    );

    if (!confirmed) return;

    if (!saveSunHistory([])) return;

    displayHistory();

    updateStatistics();

    notify(
        "History Cleared",
        "All sunlight assessment records have been removed.",
        "success"
    );

});

/* UPDATE FROM OTHER TABS */

window.addEventListener("storage", function(event) {

    if (event.key === storageKey || event.key === null) {

        displayHistory();

        updateStatistics();

    }

});

/* INITIALIZE */

displayHistory();

updateStatistics();

