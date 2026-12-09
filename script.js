document.addEventListener("DOMContentLoaded", function () {

    const alertBox = document.querySelector(".alert-box");

    if (alertBox) {
        const alertButton = alertBox.querySelector(".primary-btn");

        alertButton.addEventListener("click", function () {
            showToast("💧 Opening watering and maintenance page...");
        });
    }

    const cards = document.querySelectorAll(".dashboard-card, .action-card");

    cards.forEach(function (card) {
        card.addEventListener("click", function () {
            card.style.transform = "scale(0.98)";

            setTimeout(function () {
                card.style.transform = "";
            }, 150);
        });
    });

    console.log("Smart Sunflower Care System Loaded");
});

// =========================
// GROWTH PAGE FUNCTIONS
// =========================

const growthSlider = document.getElementById("growthSlider");
const growthPercent = document.getElementById("growthPercent");
const growthBar = document.getElementById("growthBar");
const saveGrowthBtn = document.getElementById("saveGrowthBtn");
const nextStageBtn = document.getElementById("nextStageBtn");
const updateConditionBtn = document.getElementById("updateConditionBtn");

const leafSelect = document.getElementById("leafSelect");
const rootSelect = document.getElementById("rootSelect");
const leafStatus = document.getElementById("leafStatus");
const rootStatus = document.getElementById("rootStatus");

const stageTitle = document.getElementById("stageTitle");
const growthMessage = document.getElementById("growthMessage");

let currentStage = 2;


// UPDATE GROWTH WHILE SLIDING
if (growthSlider) {
    growthSlider.addEventListener("input", function () {
        const value = growthSlider.value;

        growthPercent.textContent = value + "%";
        growthBar.style.width = value + "%";
    });
}


// SAVE GROWTH BUTTON
if (saveGrowthBtn) {
    saveGrowthBtn.addEventListener("click", function () {
        const value = growthSlider.value;

        localStorage.setItem("sunflowerGrowth", value);

        growthMessage.textContent =
            "✅ Growth progress saved at " + value + "%.";

       showToast("🌻 Growth progress saved successfully!");
    });
}


// NEXT STAGE BUTTON
if (nextStageBtn) {
    nextStageBtn.addEventListener("click", function () {

        const stages = [
            "",
            "Seedling Established",
            "Bud Formation",
            "Seed Filling",
            "Full Bloom"
        ];

        if (currentStage < 4) {
            currentStage++;

            document.querySelectorAll(".journey-step").forEach(function (step) {
                step.classList.remove("active-stage");
            });

            const activeStep = document.getElementById(
                "stage" + currentStage
            );

            if (activeStep) {
                activeStep.classList.add("active-stage");
            }

            stageTitle.textContent =
                "Current Stage: " + stages[currentStage];

            showToast("🌻 Sunflower moved to the next growth stage!");
        } else {
            showToast("🌻 Your sunflower is already at Full Bloom!");        }
    });
}


// UPDATE PLANT CONDITION
if (updateConditionBtn) {
    updateConditionBtn.addEventListener("click", function () {

        const leafValue = leafSelect.value;
        const rootValue = rootSelect.value;

        leafStatus.textContent = leafValue;
        rootStatus.textContent = rootValue;


        if (leafValue === "Healthy") {
            leafStatus.className = "condition-status healthy";
        } else {
            leafStatus.className = "condition-status warning";
        }


        if (rootValue === "Healthy") {
            rootStatus.className = "condition-status healthy";
        } else {
            rootStatus.className = "condition-status warning";
        }


        growthMessage.textContent =
            "🌻 Plant condition updated successfully.";

        showToast("🌱 Plant condition updated!");
    });
}


// LOAD SAVED GROWTH
if (growthSlider) {
    const savedGrowth = localStorage.getItem("sunflowerGrowth");

    if (savedGrowth) {
        growthSlider.value = savedGrowth;
        growthPercent.textContent = savedGrowth + "%";
        growthBar.style.width = savedGrowth + "%";
    }
}

// =========================
// MONITORING PAGE FUNCTIONS
// =========================

const temperatureSlider = document.getElementById("temperatureSlider");
const humiditySlider = document.getElementById("humiditySlider");
const soilSlider = document.getElementById("soilSlider");

const temperatureValue = document.getElementById("temperatureValue");
const humidityValue = document.getElementById("humidityValue");
const soilValue = document.getElementById("soilValue");

const temperatureStatus = document.getElementById("temperatureStatus");
const humidityStatus = document.getElementById("humidityStatus");
const soilStatus = document.getElementById("soilStatus");

const temperatureResult = document.getElementById("temperatureResult");
const humidityResult = document.getElementById("humidityResult");
const soilResult = document.getElementById("soilResult");

const environmentTitle = document.getElementById("environmentTitle");
const environmentMessage = document.getElementById("environmentMessage");

const saveReadingBtn = document.getElementById("saveReadingBtn");
const resetReadingBtn = document.getElementById("resetReadingBtn");


function updateEnvironment() {

    if (!temperatureSlider || !humiditySlider || !soilSlider) {
        return;
    }

    const temperature = Number(temperatureSlider.value);
    const humidity = Number(humiditySlider.value);
    const soil = Number(soilSlider.value);

    temperatureValue.textContent = temperature + "°C";
    humidityValue.textContent = humidity + "%";
    soilValue.textContent = soil + "%";


    // TEMPERATURE
    if (temperature >= 20 && temperature <= 30) {
        temperatureStatus.textContent = "Ideal sunflower climate";
        temperatureResult.textContent = "Good";
    } else if (temperature < 20) {
        temperatureStatus.textContent = "Temperature is too cold";
        temperatureResult.textContent = "Too Cold";
    } else {
        temperatureStatus.textContent = "Temperature is too hot";
        temperatureResult.textContent = "Too Hot";
    }


    // HUMIDITY
    if (humidity >= 40 && humidity <= 70) {
        humidityStatus.textContent = "Balanced air moisture";
        humidityResult.textContent = "Good";
    } else if (humidity < 40) {
        humidityStatus.textContent = "Air is too dry";
        humidityResult.textContent = "Too Dry";
    } else {
        humidityStatus.textContent = "Humidity is too high";
        humidityResult.textContent = "Too Humid";
    }


    // SOIL MOISTURE
    if (soil >= 45 && soil <= 70) {
        soilStatus.textContent = "Soil moisture is healthy";
        soilResult.textContent = "Good";
    } else if (soil < 45) {
        soilStatus.textContent = "Soil is dry — watering required";
        soilResult.textContent = "Needs Water";
    } else {
        soilStatus.textContent = "Soil is too wet";
        soilResult.textContent = "Too Wet";
    }


    // OVERALL ENVIRONMENT STATUS
    const temperatureGood =
        temperature >= 20 && temperature <= 30;

    const humidityGood =
        humidity >= 40 && humidity <= 70;

    const soilGood =
        soil >= 45 && soil <= 70;


    if (temperatureGood && humidityGood && soilGood) {

        environmentTitle.textContent =
            "Your sunflower environment is healthy.";

        environmentMessage.textContent =
            "Temperature, humidity and soil moisture are currently within the recommended range.";

    } else {

        environmentTitle.textContent =
            "Your sunflower environment needs attention.";

        environmentMessage.textContent =
            "One or more environmental conditions are outside the recommended range. Adjust the values or check the care recommendations.";
    }
}


// LIVE SLIDER UPDATE
if (temperatureSlider) {
    temperatureSlider.addEventListener("input", updateEnvironment);
}

if (humiditySlider) {
    humiditySlider.addEventListener("input", updateEnvironment);
}

if (soilSlider) {
    soilSlider.addEventListener("input", updateEnvironment);
}


// SAVE READING
if (saveReadingBtn) {
    saveReadingBtn.addEventListener("click", function () {

        const reading = {
            temperature: temperatureSlider.value,
            humidity: humiditySlider.value,
            soil: soilSlider.value,
            date: new Date().toLocaleString()
        };

        localStorage.setItem(
            "sunflowerLatestReading",
            JSON.stringify(reading)
        );

        let history =
            JSON.parse(localStorage.getItem("sunflowerHistory")) || [];

        history.push(reading);

        localStorage.setItem(
            "sunflowerHistory",
            JSON.stringify(history)
        );

        showToast("🌡️ Environmental reading saved successfully!");
    });
}


// RESET VALUES
if (resetReadingBtn) {
    resetReadingBtn.addEventListener("click", function () {

        temperatureSlider.value = 24;
        humiditySlider.value = 55;
        soilSlider.value = 42;

        updateEnvironment();

        showToast("🔄 Monitoring values have been reset.");
    });
}


// LOAD LATEST SAVED READING
if (temperatureSlider && humiditySlider && soilSlider) {

    const savedReading =
        JSON.parse(localStorage.getItem("sunflowerLatestReading"));

    if (savedReading) {
        temperatureSlider.value = savedReading.temperature;
        humiditySlider.value = savedReading.humidity;
        soilSlider.value = savedReading.soil;
    }

    updateEnvironment();
}

// =========================
// WATERING PAGE FUNCTIONS
// =========================

const waterPlantBtn = document.getElementById("waterPlantBtn");
const resetWaterBtn = document.getElementById("resetWaterBtn");

const wateringMoisture = document.getElementById("wateringMoisture");
const wateringMoistureBar = document.getElementById("wateringMoistureBar");

const wateringTitle = document.getElementById("wateringTitle");
const wateringMessage = document.getElementById("wateringMessage");

const wateringAlertTitle = document.getElementById("wateringAlertTitle");
const wateringAlertMessage = document.getElementById("wateringAlertMessage");

const lastWateredText = document.getElementById("lastWateredText");

const maintenanceChecks =
    document.querySelectorAll(".maintenance-check");

const maintenanceStatus =
    document.getElementById("maintenanceStatus");

const saveMaintenanceBtn =
    document.getElementById("saveMaintenanceBtn");


let currentMoisture = 42;


// UPDATE WATERING DISPLAY
function updateWateringDisplay() {

    if (!wateringMoisture) {
        return;
    }

    wateringMoisture.textContent = currentMoisture + "%";
    wateringMoistureBar.style.width = currentMoisture + "%";


    if (currentMoisture < 45) {

        wateringTitle.textContent = "Watering Required";

        wateringMessage.textContent =
            "Soil moisture is low. Your sunflower needs water.";

        wateringAlertTitle.textContent =
            "⚠️ Watering attention needed";

        wateringAlertMessage.textContent =
            "Current soil moisture is below the recommended level.";

    } else if (currentMoisture <= 70) {

        wateringTitle.textContent = "Moisture Level Healthy";

        wateringMessage.textContent =
            "Your sunflower currently has enough soil moisture.";

        wateringAlertTitle.textContent =
            "✅ Watering level is healthy";

        wateringAlertMessage.textContent =
            "No watering is required at the moment.";

    } else {

        wateringTitle.textContent = "Soil Too Wet";

        wateringMessage.textContent =
            "Avoid adding more water until the soil dries slightly.";

        wateringAlertTitle.textContent =
            "⚠️ Avoid overwatering";

        wateringAlertMessage.textContent =
            "The soil currently contains too much moisture.";
    }
}


// WATER PLANT BUTTON
if (waterPlantBtn) {

    waterPlantBtn.addEventListener("click", function () {

        currentMoisture += 20;

        if (currentMoisture > 100) {
            currentMoisture = 100;
        }

        updateWateringDisplay();

        const date = new Date().toLocaleString();

        localStorage.setItem("lastWatered", date);
        localStorage.setItem(
            "wateringMoisture",
            currentMoisture
        );

        lastWateredText.textContent = date;


        // SAVE WATERING TO HISTORY
        let history =
            JSON.parse(localStorage.getItem("sunflowerHistory")) || [];

        history.push({
            type: "Watering",
            details:
                "Plant watered. Soil moisture updated to " +
                currentMoisture +
                "%.",
            date: date
        });

        localStorage.setItem(
            "sunflowerHistory",
            JSON.stringify(history)
        );

        showToast("💧 Plant watered successfully!");
    });
}


// RESET WATERING
if (resetWaterBtn) {

    resetWaterBtn.addEventListener("click", function () {

        currentMoisture = 42;

        updateWateringDisplay();

        localStorage.setItem(
            "wateringMoisture",
            currentMoisture
        );

        showToast("🔄 Soil moisture has been reset.");
    });
}


// MAINTENANCE COUNTER
function updateMaintenanceCounter() {

    if (!maintenanceStatus) {
        return;
    }

    let completed = 0;

    maintenanceChecks.forEach(function (check) {
        if (check.checked) {
            completed++;
        }
    });

    maintenanceStatus.textContent =
        completed + " / 4 Completed";
}


maintenanceChecks.forEach(function (check) {

    check.addEventListener("change", function () {
        updateMaintenanceCounter();
    });

});


// SAVE MAINTENANCE
if (saveMaintenanceBtn) {

    saveMaintenanceBtn.addEventListener("click", function () {

        let completedTasks = [];

        maintenanceChecks.forEach(function (check) {

            if (check.checked) {
                completedTasks.push(check.dataset.task);
            }

        });


        if (completedTasks.length === 0) {

            showWarning("Please complete at least one maintenance task.");

            return;
        }


        const date = new Date().toLocaleString();

        let history =
            JSON.parse(localStorage.getItem("sunflowerHistory")) || [];

        history.push({
            type: "Maintenance",
            details:
                completedTasks.join(", "),
            date: date
        });

        localStorage.setItem(
            "sunflowerHistory",
            JSON.stringify(history)
        );


        showToast("🌱 Maintenance tasks saved successfully!");
    });
}


// LOAD SAVED WATERING INFORMATION
if (wateringMoisture) {

    const savedMoisture =
        localStorage.getItem("wateringMoisture");

    if (savedMoisture !== null) {
        currentMoisture = Number(savedMoisture);
    }

    const savedLastWatered =
        localStorage.getItem("lastWatered");

    if (savedLastWatered) {
        lastWateredText.textContent = savedLastWatered;
    }

    updateWateringDisplay();
}

// =========================
// CARE RECOMMENDATIONS PAGE
// =========================

const careScore = document.getElementById("careScore");
const careScoreTitle = document.getElementById("careScoreTitle");
const careScoreMessage = document.getElementById("careScoreMessage");

const careTemperature = document.getElementById("careTemperature");
const careHumidity = document.getElementById("careHumidity");
const careSoil = document.getElementById("careSoil");

const generateCareBtn = document.getElementById("generateCareBtn");

const waterRecommendationTitle =
    document.getElementById("waterRecommendationTitle");

const waterRecommendationText =
    document.getElementById("waterRecommendationText");

const temperatureRecommendationTitle =
    document.getElementById("temperatureRecommendationTitle");

const temperatureRecommendationText =
    document.getElementById("temperatureRecommendationText");

const humidityRecommendationTitle =
    document.getElementById("humidityRecommendationTitle");

const humidityRecommendationText =
    document.getElementById("humidityRecommendationText");

const dailyCareTip = document.getElementById("dailyCareTip");
const newTipBtn = document.getElementById("newTipBtn");


function generateRecommendations() {

    if (!careScore) {
        return;
    }

    const savedReading =
        JSON.parse(localStorage.getItem("sunflowerLatestReading"));

    let temperature = 24;
    let humidity = 55;
    let soil = 42;

    if (savedReading) {
        temperature = Number(savedReading.temperature);
        humidity = Number(savedReading.humidity);
        soil = Number(savedReading.soil);
    }

    careTemperature.textContent = temperature + "°C";
    careHumidity.textContent = humidity + "%";
    careSoil.textContent = soil + "%";


    let score = 100;


    // SOIL RECOMMENDATION
    if (soil < 45) {

        score -= 20;

        waterRecommendationTitle.textContent =
            "Water Now";

        waterRecommendationText.textContent =
            "Soil moisture is low. Give your sunflower a moderate amount of water.";

    } else if (soil <= 70) {

        waterRecommendationTitle.textContent =
            "Watering Level is Good";

        waterRecommendationText.textContent =
            "Soil moisture is within the recommended range. No watering is needed now.";

    } else {

        score -= 15;

        waterRecommendationTitle.textContent =
            "Avoid Overwatering";

        waterRecommendationText.textContent =
            "Soil is too wet. Allow the soil to dry before watering again.";
    }


    // TEMPERATURE RECOMMENDATION
    if (temperature < 20) {

        score -= 15;

        temperatureRecommendationTitle.textContent =
            "Environment Too Cold";

        temperatureRecommendationText.textContent =
            "Move the sunflower to a warmer area with better sunlight.";

    } else if (temperature <= 30) {

        temperatureRecommendationTitle.textContent =
            "Temperature Looks Good";

        temperatureRecommendationText.textContent =
            "Current temperature is suitable for sunflower growth.";

    } else {

        score -= 15;

        temperatureRecommendationTitle.textContent =
            "Protect From Excess Heat";

        temperatureRecommendationText.textContent =
            "Temperature is high. Check soil moisture and protect the plant from extreme heat.";
    }


    // HUMIDITY RECOMMENDATION
    if (humidity < 40) {

        score -= 10;

        humidityRecommendationTitle.textContent =
            "Humidity Too Low";

        humidityRecommendationText.textContent =
            "The air is dry. Continue monitoring soil moisture and plant condition.";

    } else if (humidity <= 70) {

        humidityRecommendationTitle.textContent =
            "Humidity is Balanced";

        humidityRecommendationText.textContent =
            "Current air moisture is within the recommended range.";

    } else {

        score -= 10;

        humidityRecommendationTitle.textContent =
            "Humidity Too High";

        humidityRecommendationText.textContent =
            "Humidity is high. Improve airflow around the sunflower.";
    }


    if (score < 0) {
        score = 0;
    }


    careScore.textContent = score;


    if (score >= 85) {

        careScoreTitle.textContent =
            "Excellent Condition";

        careScoreMessage.textContent =
            "Your sunflower is currently growing in very healthy conditions.";

    } else if (score >= 65) {

        careScoreTitle.textContent =
            "Good Condition";

        careScoreMessage.textContent =
            "Your sunflower is doing well, but some conditions may need attention.";

    } else {

        careScoreTitle.textContent =
            "Needs Attention";

        careScoreMessage.textContent =
            "Several conditions should be improved to support healthier sunflower growth.";
    }
}


// GENERATE BUTTON
if (generateCareBtn) {

    generateCareBtn.addEventListener("click", function () {

        generateRecommendations();

        showToast("✨ Care recommendations generated successfully!");
    });
}


// RANDOM CARE TIPS
const careTips = [
    "🌻 Check the soil before adding more water.",
    "☀️ Sunflowers grow best with plenty of sunlight.",
    "💧 Avoid watering again when the soil is already wet.",
    "🍃 Remove damaged leaves to keep the plant healthy.",
    "🌱 Check the soil condition regularly.",
    "🐛 Inspect the sunflower for pests or leaf damage."
];


if (newTipBtn) {

    newTipBtn.addEventListener("click", function () {

        const randomTip =
            careTips[Math.floor(Math.random() * careTips.length)];

        dailyCareTip.textContent = randomTip;
    });
}


// LOAD RECOMMENDATIONS AUTOMATICALLY
if (careScore) {
    generateRecommendations();
}

// =========================
// HISTORY PAGE FUNCTIONS
// =========================

const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const totalRecords = document.getElementById("totalRecords");
const monitoringRecords = document.getElementById("monitoringRecords");
const wateringRecords = document.getElementById("wateringRecords");
const maintenanceRecords = document.getElementById("maintenanceRecords");


function loadHistory() {

    if (!historyList) {
        return;
    }

    let history =
        JSON.parse(localStorage.getItem("sunflowerHistory")) || [];


    historyList.innerHTML = "";


    let monitoringCount = 0;
    let wateringCount = 0;
    let maintenanceCount = 0;


    if (history.length === 0) {

        historyList.innerHTML = `
            <div class="empty-history">
                <div>📭</div>
                <h3>No history recorded yet</h3>
                <p>
                    Save monitoring readings or watering activities
                    to create your sunflower history.
                </p>
            </div>
        `;

        totalRecords.textContent = "0";
        monitoringRecords.textContent = "0";
        wateringRecords.textContent = "0";
        maintenanceRecords.textContent = "0";

        return;
    }


    history.slice().reverse().forEach(function (item) {

        let icon = "📌";
        let title = "Activity";
        let details = "";

        // MONITORING RECORD
        if (
            item.temperature !== undefined &&
            item.humidity !== undefined &&
            item.soil !== undefined
        ) {

            icon = "🌡️";
            title = "Environmental Reading";

            details =
                "Temperature: " + item.temperature + "°C, " +
                "Humidity: " + item.humidity + "%, " +
                "Soil Moisture: " + item.soil + "%";

            monitoringCount++;
        }


        // WATERING RECORD
        else if (item.type === "Watering") {

            icon = "💧";
            title = "Plant Watered";
            details = item.details;

            wateringCount++;
        }


        // MAINTENANCE RECORD
        else if (item.type === "Maintenance") {

            icon = "🌱";
            title = "Maintenance Completed";
            details = item.details;

            maintenanceCount++;
        }


        const historyItem = document.createElement("div");

        historyItem.className = "history-item";

        historyItem.innerHTML = `
            <div class="history-item-left">

                <div class="history-icon">
                    ${icon}
                </div>

                <div>
                    <h3>${title}</h3>
                    <p>${details}</p>
                </div>

            </div>

            <div class="history-date">
                ${item.date || "No date"}
            </div>
        `;

        historyList.appendChild(historyItem);

    });


    totalRecords.textContent = history.length;
    monitoringRecords.textContent = monitoringCount;
    wateringRecords.textContent = wateringCount;
    maintenanceRecords.textContent = maintenanceCount;
}


// CLEAR HISTORY
if (clearHistoryBtn) {

    clearHistoryBtn.addEventListener("click", async function () {

        const confirmClear = await showConfirm(
            "Are you sure you want to clear all history?",
            "Yes, Clear History"
        );

        if (confirmClear) {

            localStorage.removeItem("sunflowerHistory");

            loadHistory();

            showSuccess("History cleared successfully!");
        }
    });
}

// LOAD HISTORY AUTOMATICALLY
if (historyList) {
    loadHistory();
}

// =========================
// TOAST NOTIFICATION
// =========================

function showToast(message) {

    const toast = document.getElementById("toast");

    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(function () {
        toast.classList.remove("show");
    }, 2500);
}

// MOBILE HAMBURGER MENU

function toggleMobileMenu() {
    const nav = document.querySelector(".navbar nav");

    nav.classList.toggle("mobile-open");
}