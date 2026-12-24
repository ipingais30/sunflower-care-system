

/* SYSTEM CONFIGURATION */

const storageKey = "sunflowerWeatherHistory";

const plantingKey = "sunflowerPlantingPlans";

const activePlanKey = "sunflowerActivePlantingPlanId";

const soilKey = "sunflowerSoilHistory";

const wateringKey = "sunflowerWateringSchedules";

const activeWeatherKey = "sunflowerActiveWeatherAssessmentId";

let currentLocation = null;

let currentAssessment = null;

let currentWeatherData = null;

let connectedPlan = null;

let searchResults = [];

let busy = false;

function get(id) {

    return document.getElementById(id);

}

function uniqueId() {

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 10);

}

function normalize(value) {

    return String(value || "").trim().toLowerCase();

}

function readArray(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(data)
            ? data.filter(item =>
                item && typeof item === "object"
            )
            : [];

    } catch {

        return [];

    }

}

function readValue(key) {

    try {

        return localStorage.getItem(key);

    } catch {

        return null;

    }

}

function notify(title, message, icon = "info") {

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

async function askConfirmation(
    title,
    message,
    buttonText = "Continue"
) {

    if (typeof Swal !== "undefined") {

        const result = await Swal.fire({

            titleText: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: buttonText,
            confirmButtonColor: "#ca8a04",
            background: "#1e293b",
            color: "#ffffff"

        });

        return result.isConfirmed;

    }

    return confirm(message);

}

/* FORMAT UTILITIES */

function formatValue(value, unit = "") {

    return Number.isFinite(value)

        ? value.toLocaleString("en-MY", {

            maximumFractionDigits: 2

        }) + unit

        : "Unavailable";

}

function formatTemperature(value) {

    if (!Number.isFinite(value)) {

        return "Unavailable";

    }

    let settings = {};

    try {

        settings = JSON.parse(
            localStorage.getItem("sunflowerSettings") || "{}"
        ) || {};

    } catch {}

    const preference = normalize(settings.temperature);

    if (
        preference === "fahrenheit" ||
        preference === "f" ||
        preference === "°f"
    ) {

        return formatValue(
            value * 9 / 5 + 32,
            "°F"
        );

    }

    return formatValue(value, "°C");

}

function formatDate(value) {

    if (!value) return "Unavailable";

    return String(value).replace("T", " ");

}

function uvLevel(value) {

    if (!Number.isFinite(value)) return "";

    if (value < 3) return "Low";

    if (value < 6) return "Moderate";

    if (value < 8) return "High";

    if (value < 11) return "Very High";

    return "Extreme";

}

/* CONNECTED PLANTING PLANS */

function getPlantingPlans() {

    return readArray(plantingKey).filter(plan =>

        plan.id !== undefined &&
        plan.id !== null &&
        String(plan.id).trim() !== "" &&
        plan.planName &&
        Number.isFinite(Number(plan.usableArea)) &&
        Number(plan.usableArea) > 0

    );

}

function getPlanArea(plan) {

    return plan.areaName ||
        plan.planName ||
        "Unknown planting area";

}

function loadPlanOptions() {

    const plans = getPlantingPlans();

    const select = get("planSelect");

    const previous = select.value;

    const activeId = readValue(activePlanKey);

    select.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = plans.length

        ? "Select a planting plan"

        : "No saved planting plans available";

    select.appendChild(placeholder);

    plans.forEach(plan => {

        const option = document.createElement("option");

        option.value = String(plan.id);

        option.textContent =

            plan.planName +

            " — " +

            (plan.variety || "Unknown variety") +

            (String(plan.id) === activeId
                ? " (Active Plan)"
                : "");

        select.appendChild(option);

    });

    const preferred = connectedPlan

        ? String(connectedPlan.id)

        : previous || activeId || "";

    if (plans.some(plan =>

        String(plan.id) === preferred

    )) {

        select.value = preferred;

    }

    get("importPlanButton").disabled =

        busy || !plans.length || !select.value;

    get("disconnectPlanButton").disabled =

        busy || !connectedPlan;

}

function getMatchingSoil(plan) {

    if (!plan) return null;

    const records = readArray(soilKey);

    return records.find(record =>

        String(record.planId || "") === String(plan.id)

    ) || records.find(record =>

        normalize(record.areaName) ===

        normalize(getPlanArea(plan))

    ) || null;

}

function refreshConnections() {

    const plans = getPlantingPlans();

    const soils = readArray(soilKey);

    const schedules = readArray(wateringKey);

    const pending = schedules.filter(record =>

        record.completed !== true

    );

    get("plannerConnection").textContent =

        plans.length + " saved planting plan(s).";

    get("soilConnection").textContent =

        soils.length + " saved soil assessment(s).";

    get("wateringConnection").textContent =

        pending.length + " pending watering schedule(s).";

    loadPlanOptions();

    if (connectedPlan) {

        const existing = plans.find(plan =>

            String(plan.id) === String(connectedPlan.id)

        );

        if (!existing) {

            connectedPlan = null;

            invalidateAssessment();

        } else if (

            JSON.stringify(existing) !==

            JSON.stringify(connectedPlan)

        ) {

            connectedPlan = existing;

            invalidateAssessment();

        }

    }

    displayConnectedPlan();

}

function displayConnectedPlan() {

    const summary = get("planSummary");

    get("disconnectPlanButton").disabled =

        busy || !connectedPlan;

    if (!connectedPlan) {

        summary.classList.add("hidden");

        get("planStatus").textContent =

            "No planting plan connected. Weather can still be assessed independently.";

        get("weatherPlanLabel").textContent =

            "Standalone weather assessment";

        return;

    }

    summary.classList.remove("hidden");

    get("planStatus").textContent =

        "Connected to planting plan: " +

        connectedPlan.planName;

    get("connectedPlanName").textContent =

        connectedPlan.planName;

    get("connectedAreaName").textContent =

        "Planting area: " + getPlanArea(connectedPlan);

    get("connectedVariety").textContent =

        connectedPlan.variety || "Unknown";

    get("connectedArea").textContent =

        formatValue(
            Number(connectedPlan.usableArea),
            " m²"
        );

    get("connectedCapacity").textContent =

        formatValue(
            Number(connectedPlan.capacity),
            " plants"
        );

    get("connectedDate").textContent =

        connectedPlan.plantingDate || "Not specified";

    get("weatherPlanLabel").textContent =

        "Connected cultivation area: " +

        getPlanArea(connectedPlan);

    const soil = getMatchingSoil(connectedPlan);

    if (soil) {

        get("connectedSoilInfo").textContent =

            "Matching soil assessment: " +

            (soil.status || "Unknown status") +

            " | pH: " +

            formatValue(soil.ph) +

            " | Drainage: " +

            (soil.drainage || "Unknown") +

            " | Recorded: " +

            (soil.date || "Unknown date");

    } else {

        get("connectedSoilInfo").textContent =

            "No matching soil assessment found for this planting area.";

    }

}

get("planSelect").addEventListener("change", function() {

    get("importPlanButton").disabled =

        busy || !this.value;

});

get("importPlanButton").addEventListener(
    "click", async function() {

    if (busy) return;

    const selected = getPlantingPlans().find(plan =>

        String(plan.id) === get("planSelect").value

    );

    if (!selected) {

        notify(
            "Planting Plan Required",
            "Select a valid saved planting plan.",
            "warning"
        );

        return;

    }

    const confirmed = await askConfirmation(

        "Connect Planting Plan?",

        "Plan: " + selected.planName +

        "\nArea: " + getPlanArea(selected) +

        "\nVariety: " + (selected.variety || "Unknown") +

        "\n\nConfirm the actual geographic location separately before saving weather information.",

        "Connect Plan"

    );

    if (!confirmed || busy) return;

    const freshPlan = getPlantingPlans().find(plan =>

        String(plan.id) === String(selected.id)

    );

    if (!freshPlan) {

        refreshConnections();

        return;

    }

    connectedPlan = freshPlan;

    invalidateAssessment();

    displayConnectedPlan();

    loadPlanOptions();

    displayHistory();

    notify(

        "Planting Plan Connected",

        "Search for the actual planting location or refresh weather data before saving.",

        "success"

    );

});

get("disconnectPlanButton").addEventListener(
    "click", function() {

    if (busy) return;

    connectedPlan = null;

    get("planSelect").value = "";

    invalidateAssessment();

    displayConnectedPlan();

    displayHistory();

});

get("refreshConnections").addEventListener(
    "click", function() {

    if (busy) return;

    refreshConnections();

    displayHistory();

    notify(
        "Connected Data Updated",
        "Saved cultivation records have been refreshed.",
        "success"
    );

});

/* LOADING STATE */

function setBusy(value, message) {

    busy = value;

    [

        "searchButton",
        "locationInput",
        "locationResults",
        "gpsButton",
        "selectButton",
        "planSelect",
        "refreshConnections"

    ].forEach(id => {

        get(id).disabled = value;

    });

    get("importPlanButton").disabled =

        value || !get("planSelect").value;

    get("disconnectPlanButton").disabled =

        value || !connectedPlan;

    get("refreshButton").disabled =

        value || !currentLocation;

    get("saveButton").disabled =

        value ||

        !currentAssessment ||

        currentAssessment.saved === true;

    get("loadingStatus").textContent = message;

    get("loadingStatus").style.color =

        value ? "#facc15" : "#94a3b8";

}

/* WEATHER API CONNECTION */

async function fetchJSON(url) {

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 20000);

    try {

        const response = await fetch(url, {

            signal: controller.signal,

            cache: "no-store"

        });

        if (!response.ok) {

            throw new Error("Weather service error.");

        }

        const data = await response.json();

        if (data.error) {

            throw new Error("Weather data unavailable.");

        }

        return data;

    } finally {

        clearTimeout(timeout);

    }

}

/* WEATHER CONDITION DATABASE */

function weatherInfo(code) {

    if (code === 0) {

        return {name: "Clear Sky", icon: "☀️"};

    }

    if (code === 1) {

        return {name: "Mainly Clear", icon: "🌤️"};

    }

    if (code === 2) {

        return {name: "Partly Cloudy", icon: "⛅"};

    }

    if (code === 3) {

        return {name: "Overcast", icon: "☁️"};

    }

    if ([45,48].includes(code)) {

        return {name: "Fog", icon: "🌫️"};

    }

    if ([51,53,55,56,57].includes(code)) {

        return {name: "Drizzle", icon: "🌦️"};

    }

    if ([61,63,65,66,67].includes(code)) {

        return {name: "Rain", icon: "🌧️"};

    }

    if ([80,81,82].includes(code)) {

        return {name: "Rain Showers", icon: "🌧️"};

    }

    if ([71,73,75,77,85,86].includes(code)) {

        return {name: "Snow", icon: "❄️"};

    }

    if ([95,96,99].includes(code)) {

        return {name: "Thunderstorm", icon: "⛈️"};

    }

    return {

        name: "Unknown Conditions",

        icon: "🌐"

    };

}

/* MANUAL LOCATION SEARCH */

get("searchForm").addEventListener(
    "submit", async function(event) {

    event.preventDefault();

    if (busy) return;

    const name = get("locationInput").value.trim();

    if (name.length < 2) {

        notify(
            "Invalid Location",
            "Enter at least two characters.",
            "warning"
        );

        return;

    }

    searchResults = [];

    get("locationResults").classList.add("hidden");

    get("selectButton").classList.add("hidden");

    setBusy(true, "Searching for locations...");

    try {

        const url =

            "https://geocoding-api.open-meteo.com/v1/search" +

            "?name=" + encodeURIComponent(name) +

            "&count=10&language=en&format=json";

        const data = await fetchJSON(url);

        searchResults = Array.isArray(data.results)

            ? data.results.filter(place =>

                Number.isFinite(place.latitude) &&

                Number.isFinite(place.longitude)

            )

            : [];

        if (!searchResults.length) {

            setBusy(false, "No matching locations found.");

            notify(

                "Location Not Found",

                "Try a nearby city or town.",

                "warning"

            );

            return;

        }

        const select = get("locationResults");

        select.replaceChildren();

        searchResults.forEach((place, index) => {

            const option = document.createElement("option");

            option.value = index;

            option.textContent = [

                place.name,
                place.admin1,
                place.country

            ].filter(Boolean).join(", ");

            select.appendChild(option);

        });

        select.classList.remove("hidden");

        get("selectButton").classList.remove("hidden");

        setBusy(false, "Select your planting location.");

    } catch {

        setBusy(false, "Unable to search locations.");

        notify(

            "Connection Error",

            "Check your internet connection and try again.",

            "error"

        );

    }

});

get("selectButton").addEventListener(
    "click", function() {

    if (busy) return;

    const place = searchResults[
        Number(get("locationResults").value)
    ];

    if (!place) return;

    loadWeather({

        name: [

            place.name,
            place.admin1,
            place.country

        ].filter(Boolean).join(", "),

        latitude: place.latitude,

        longitude: place.longitude,

        source: "manual"

    });

});

/* AUTOMATIC GPS LOCATION */

get("gpsButton").addEventListener(
    "click", async function() {

    if (busy) return;

    if (!navigator.geolocation) {

        notify(

            "GPS Unavailable",

            "Please use manual location search.",

            "warning"

        );

        return;

    }

    if (connectedPlan) {

        const confirmed = await askConfirmation(

            "Use Current Device Location?",

            "Confirm that your device location represents the connected planting area.",

            "Use GPS"

        );

        if (!confirmed || busy) return;

    }

    setBusy(true, "Requesting device location...");

    navigator.geolocation.getCurrentPosition(

        function(position) {

            loadWeather({

                name: "Current GPS Location",

                latitude: position.coords.latitude,

                longitude: position.coords.longitude,

                source: "gps"

            });

        },

        function(error) {

            setBusy(false, "GPS location unavailable.");

            const message = error.code === 3

                ? "Location detection timed out. Try manual search."

                : "Allow location access or search for your city manually.";

            notify(

                "Location Access Unavailable",

                message,

                "warning"

            );

        },

        {

            enableHighAccuracy: false,

            timeout: 15000,

            maximumAge: 300000

        }

    );

});

/* RETRIEVE WEATHER DATA */

async function loadWeather(locationData) {

    currentAssessment = null;

    currentWeatherData = null;

    currentLocation = locationData;

    clearWeather();

    get("locationName").textContent =

        "📍 " + locationData.name;

    setBusy(true, "Retrieving weather information...");

    try {

        const params = new URLSearchParams({

            latitude: locationData.latitude,

            longitude: locationData.longitude,

            current:

                "temperature_2m," +

                "relative_humidity_2m," +

                "weather_code," +

                "wind_speed_10m",

            daily:

                "weather_code," +

                "temperature_2m_max," +

                "temperature_2m_min," +

                "precipitation_probability_max," +

                "precipitation_sum," +

                "wind_gusts_10m_max," +

                "uv_index_max",

            temperature_unit: "celsius",

            wind_speed_unit: "kmh",

            precipitation_unit: "mm",

            timezone: "auto",

            forecast_days: "7"

        });

        const url =

            "https://api.open-meteo.com/v1/forecast?" +

            params.toString();

        const data = await fetchJSON(url);

        if (

            !data.current ||

            !data.daily ||

            !Array.isArray(data.daily.time) ||

            !data.daily.time.length

        ) {

            throw new Error("Weather data unavailable.");

        }

        currentWeatherData = data;

        displayWeather(data, locationData);

        analyzeRisk(data, locationData);

        setBusy(

            false,

            "Weather information retrieved successfully. Refresh to request updated data."

        );

    } catch {

        currentAssessment = null;

        currentWeatherData = null;

        clearWeather();

        get("locationName").textContent =

            "📍 " + locationData.name;

        setBusy(false, "Unable to retrieve weather data.");

        notify(

            "Weather Service Error",

            "Check your internet connection or try another location.",

            "error"

        );

    }

}

/* RESET WEATHER DISPLAY */

function clearWeather() {

    const placeholders = {

        locationName: "Weather data unavailable",

        weatherIcon: "🌐",

        temperature: "--",

        condition: "Waiting for Weather Data",

        updatedTime: "Weather valid at: --",

        retrievedTime: "Retrieved at: --",

        humidity: "--%",

        rainProbability: "--%",

        windSpeed: "-- km/h",

        uvIndex: "--",

        maxTemp: "--",

        minTemp: "--",

        rainfall: "-- mm",

        windGust: "-- km/h",

        overviewTemp: "--",

        overviewRain: "--",

        overviewRisk: "--",

        overviewLocation: "No weather data available",

        overviewRiskScore: "Waiting for assessment",

        forecastList: "Weather forecast unavailable.",

        riskScore: "-- / 100",

        riskStatus: "Not Analyzed",

        riskDetails: "Waiting for weather data.",

        wateringAdvice: "Waiting for weather data.",

        protectionAdvice: "Waiting for weather data.",

        maintenanceAdvice: "Waiting for weather data.",

        varietyAdvice: "Waiting for cultivation and weather data.",

        soilWeatherAdvice: "Waiting for cultivation and weather data.",

        rainVolumeAdvice: "Waiting for cultivation and weather data.",

        workflowStatus: "Save a new weather assessment to continue."

    };

    Object.keys(placeholders).forEach(id => {

        get(id).textContent = placeholders[id];

    });

    get("overviewRisk").style.color = "#facc15";

    get("riskScore").style.color = "#facc15";

    get("riskStatus").style.color = "#ffffff";

    get("riskBar").style.width = "0%";

    get("saveButton").disabled = true;

}

function invalidateAssessment() {

    currentAssessment = null;

    currentWeatherData = null;

    clearWeather();

    if (currentLocation) {

        get("locationName").textContent =

            "📍 " + currentLocation.name;

        get("refreshButton").disabled = busy;

    }

    get("loadingStatus").textContent =

        "Planting context changed. Retrieve or refresh weather data.";

}

/* DISPLAY CURRENT WEATHER */

function displayWeather(data, locationData) {

    const current = data.current;

    const daily = data.daily;

    const weather = weatherInfo(current.weather_code);

    get("locationName").textContent =

        "📍 " + locationData.name;

    get("weatherIcon").textContent = weather.icon;

    get("temperature").textContent =

        formatTemperature(current.temperature_2m);

    get("condition").textContent = weather.name;

    get("humidity").textContent =

        formatValue(current.relative_humidity_2m, "%");

    get("rainProbability").textContent =

        formatValue(daily.precipitation_probability_max?.[0], "%");

    get("windSpeed").textContent =

        formatValue(current.wind_speed_10m, " km/h");

    const uv = daily.uv_index_max?.[0];

    get("uvIndex").textContent =

        Number.isFinite(uv)

        ? uv + " — " + uvLevel(uv)

        : "Unavailable";

    get("maxTemp").textContent =

        formatTemperature(daily.temperature_2m_max?.[0]);

    get("minTemp").textContent =

        formatTemperature(daily.temperature_2m_min?.[0]);

    get("rainfall").textContent =

        formatValue(daily.precipitation_sum?.[0], " mm");

    get("windGust").textContent =

        formatValue(daily.wind_gusts_10m_max?.[0], " km/h");

    get("updatedTime").textContent =

        "Weather valid at: " +

        formatDate(current.time) +

        " (" + (data.timezone || "local time") + ")";

    get("retrievedTime").textContent =

        "Retrieved at: " + new Date().toLocaleString();

    get("overviewTemp").textContent =

        formatTemperature(current.temperature_2m);

    get("overviewLocation").textContent =

        locationData.name;

    get("overviewRain").textContent =

        formatValue(daily.precipitation_probability_max?.[0], "%");

    displayForecast(daily);

    displayConnectedPlan();

}

/* DAILY WEATHER RISK CALCULATION */

function dailyRisk(rainfall, gust, temperature, code) {

    let score = 0;

    const risks = [];

    const complete = [

        rainfall,
        gust,
        temperature,
        code

    ].every(Number.isFinite);

    if (Number.isFinite(rainfall)) {

        if (rainfall >= 30) {

            score += 40;

            risks.push(

                "High daily rainfall forecast. Check drainage and potential waterlogging."

            );

        } else if (rainfall >= 10) {

            score += 20;

            risks.push(

                "Moderate rainfall expected. Monitor soil moisture."

            );

        }

    }

    if (Number.isFinite(gust)) {

        if (gust >= 50) {

            score += 40;

            risks.push(

                "Strong wind gusts expected. Inspect plant supports before windy conditions."

            );

        } else if (gust >= 30) {

            score += 20;

            risks.push(

                "Moderate wind gusts expected. Inspect plant supports."

            );

        }

    }

    if (Number.isFinite(temperature)) {

        if (temperature >= 38) {

            score += 40;

            risks.push(

                "Very high temperatures may cause heat stress."

            );

        } else if (temperature >= 35) {

            score += 20;

            risks.push(

                "High temperatures may increase plant water demand."

            );

        }

    }

    if ([95,96,99].includes(code)) {

        score += 40;

        risks.push(

            "Thunderstorms forecast. Avoid outdoor maintenance during lightning."

        );

    }

    return {

        score: Math.min(score, 100),

        risks,

        complete

    };

}

function riskLevel(score, complete) {

    if (score >= 40) {

        return {

            status: "HIGH WEATHER RISK",

            short: "HIGH",

            color: "#ef4444",

            css: "forecast-high"

        };

    }

    if (score >= 15) {

        return {

            status: "MODERATE WEATHER RISK",

            short: "MODERATE",

            color: "#facc15",

            css: "forecast-moderate"

        };

    }

    if (!complete) {

        return {

            status: "INCOMPLETE WEATHER DATA",

            short: "INCOMPLETE",

            color: "#94a3b8",

            css: "forecast-unknown"

        };

    }

    return {

        status: "LOW WEATHER RISK",

        short: "LOW",

        color: "#22c55e",

        css: "forecast-low"

    };

}

/* DISPLAY SEVEN DAY FORECAST */

function createElement(tag, text, className = "") {

    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {

        element.className = className;

    }

    return element;

}

function displayForecast(daily) {

    const list = get("forecastList");

    list.replaceChildren();

    daily.time.slice(0, 7).forEach((date, index) => {

        const day = document.createElement("div");

        day.className = "forecast-day";

        const dayDate = new Date(date + "T12:00:00");

        const weather = weatherInfo(

            daily.weather_code?.[index]

        );

        const assessment = dailyRisk(

            daily.precipitation_sum?.[index],

            daily.wind_gusts_10m_max?.[index],

            daily.temperature_2m_max?.[index],

            daily.weather_code?.[index]

        );

        const level = riskLevel(

            assessment.score,

            assessment.complete

        );

        const risk = createElement(

            "div",

            level.short === "INCOMPLETE"

                ? "INCOMPLETE DATA"

                : level.short + " RISK",

            "forecast-risk " + level.css

        );

        if (!assessment.complete &&

            level.short !== "INCOMPLETE") {

            risk.textContent += " *";

            risk.title = "Some forecast variables are unavailable.";

        }

        day.append(

            createElement(

                "strong",

                index === 0

                    ? "Today"

                    : dayDate.toLocaleDateString("en-GB", {

                        weekday: "short"

                    })

            ),

            createElement(

                "div",

                dayDate.toLocaleDateString("en-GB", {

                    day: "numeric",

                    month: "short"

                }),

                "small"

            ),

            createElement("div", weather.icon, "forecast-icon"),

            createElement("div", weather.name, "small"),

            createElement(

                "div",

                formatTemperature(daily.temperature_2m_max?.[index]),

                "forecast-temp"

            ),

            createElement(

                "div",

                "Min: " + formatTemperature(daily.temperature_2m_min?.[index]),

                "small"

            ),

            createElement(

                "div",

                "🌧️ " + formatValue(daily.precipitation_probability_max?.[index], "%"),

                "small"

            ),

            createElement(

                "div",

                "Rain: " + formatValue(daily.precipitation_sum?.[index], " mm"),

                "small"

            ),

            createElement(

                "div",

                "Gust: " + formatValue(daily.wind_gusts_10m_max?.[index], " km/h"),

                "small"

            ),

            risk

        );

        list.appendChild(day);

    });

}

/* CULTIVATION-SPECIFIC ANALYSIS */

function analyzeCultivationContext(rainfall, gust, weatherCode) {

    let varietyAdvice =

        "No planting plan connected. Inspect sunflower supports according to the actual variety.";

    let soilAdvice =

        "Inspect soil moisture and drainage before irrigation.";

    let rainVolumeAdvice =

        "Connect a planting plan to estimate rainfall volume.";

    let estimatedRainVolume = null;

    let soilContext = null;

    const thunderstorm = [95,96,99].includes(weatherCode);

    if (connectedPlan) {

        const variety = connectedPlan.variety || "Selected variety";

        const varietyId = normalize(connectedPlan.varietyId);

        const tallVariety =

            ["mammoth", "autumn"].includes(varietyId) ||

            /mammoth|autumn beauty/i.test(variety);

        if (thunderstorm) {

            varietyAdvice =

                variety +

                ": Prepare suitable plant supports before storms arrive. Avoid outdoor work during thunderstorms.";

        } else if (gust >= 30 && tallVariety) {

            varietyAdvice =

                variety +

                " may be vulnerable to strong wind because of its taller growth habit. Inspect stakes and supports before windy conditions.";

        } else if (gust >= 30) {

            varietyAdvice =

                "Inspect the stability of " +

                variety +

                " and secure loose equipment before strong winds.";

        } else if (!Number.isFinite(gust)) {

            varietyAdvice =

                "Wind information is incomplete. Check local conditions before performing outdoor activities.";

        } else {

            varietyAdvice =

                "Continue routine inspections of " +

                variety +

                " and monitor changes in weather.";

        }

        const soil = getMatchingSoil(connectedPlan);

        if (soil) {

            soilContext = {

                areaName: soil.areaName || "",

                soilType: soil.soilType || "",

                ph: soil.ph ?? null,

                drainage: soil.drainage || "",

                status: soil.status || "",

                score: soil.score ?? null,

                date: soil.date || ""

            };

            if (

                normalize(soil.drainage) === "poor" &&

                rainfall >= 10

            ) {

                soilAdvice =

                    "The matching soil assessment reports poor drainage. Forecast rainfall may increase waterlogging risk. Inspect drainage before rain and avoid unnecessary watering.";

            } else if (rainfall >= 30) {

                soilAdvice =

                    "Heavy rainfall is forecast. Inspect drainage and monitor the planting area for water accumulation.";

            } else {

                soilAdvice =

                    "Saved soil condition: " +

                    (soil.status || "Unknown") +

                    ". Drainage: " +

                    (soil.drainage || "Unknown") +

                    ". Verify current soil conditions before irrigation.";

            }

        } else {

            soilAdvice =

                "No matching soil assessment was found. Complete a soil assessment to improve cultivation context.";

        }

        const area = Number(connectedPlan.usableArea);

        if (

            Number.isFinite(area) &&

            area > 0 &&

            Number.isFinite(rainfall) &&

            rainfall >= 0

        ) {

            estimatedRainVolume = area * rainfall;

            rainVolumeAdvice =

                formatValue(rainfall, " mm") +

                " of forecast rainfall across " +

                formatValue(area, " m²") +

                " represents approximately " +

                formatValue(estimatedRainVolume, " litres") +

                " of theoretical rainfall volume. Actual effective rainfall may differ.";

        } else {

            rainVolumeAdvice =

                "Rainfall or planting area information is incomplete.";

        }

    }

    get("varietyAdvice").textContent = varietyAdvice;

    get("soilWeatherAdvice").textContent = soilAdvice;

    get("rainVolumeAdvice").textContent = rainVolumeAdvice;

    return {

        varietyAdvice,

        soilAdvice,

        rainVolumeAdvice,

        estimatedRainVolume,

        soilContext

    };

}

/* SMART WEATHER RISK ASSESSMENT */

function analyzeRisk(data, locationData) {

    const current = data.current;

    const daily = data.daily;

    const rainProbability =

        daily.precipitation_probability_max?.[0];

    const rainfall = daily.precipitation_sum?.[0];

    const gust = daily.wind_gusts_10m_max?.[0];

    const maxTemperature = daily.temperature_2m_max?.[0];

    const humidity = current.relative_humidity_2m;

    const weatherCode = daily.weather_code?.[0];

    const thunderstorm =

        [95,96,99].includes(weatherCode) ||

        [95,96,99].includes(current.weather_code);

    const base = dailyRisk(

        rainfall,

        gust,

        maxTemperature,

        thunderstorm ? 95 : weatherCode

    );

    let score = base.score;

    const risks = [...base.risks];

    const complete = [

        rainProbability,

        rainfall,

        gust,

        maxTemperature,

        humidity,

        weatherCode

    ].every(Number.isFinite);

    if (Number.isFinite(humidity) && humidity >= 85) {

        score += 15;

        risks.push(

            "High current humidity. Persistent wet foliage may increase fungal disease risk."

        );

    }

    score = Math.min(score, 100);

    const level = riskLevel(score, complete);

    if (!complete) {

        risks.push(

            "Some weather variables are unavailable. This assessment may be incomplete."

        );

    }

    if (!risks.length) {

        risks.push(

            "No major risks identified by the current screening rules."

        );

    }

    get("riskScore").textContent = score + " / 100";

    get("riskScore").style.color = level.color;

    get("riskStatus").textContent = level.status;

    get("riskStatus").style.color = level.color;

    get("riskBar").style.width = score + "%";

    get("riskBar").style.background = level.color;

    get("overviewRisk").textContent = level.short;

    get("overviewRisk").style.color = level.color;

    get("overviewRiskScore").textContent =

        "Risk score: " + score + "/100" +

        (!complete ? " — Partial data" : "");

    const details = get("riskDetails");

    details.replaceChildren();

    risks.forEach(risk => {

        const item = createElement(

            "div",

            risk,

            "risk-item"

        );

        item.style.borderLeftColor = level.color;

        details.appendChild(item);

    });

    /* WATERING ADVISORY */

    let wateringAdvice;

    if (thunderstorm) {

        wateringAdvice =

            "Thunderstorms are present or forecast. Avoid outdoor watering during lightning. Inspect soil moisture when conditions become safe.";

    } else if (

        !Number.isFinite(rainProbability) ||

        !Number.isFinite(rainfall)

    ) {

        wateringAdvice =

            "Rainfall information is incomplete. Check soil moisture and local weather before watering.";

    } else if (rainProbability >= 70 || rainfall >= 10) {

        wateringAdvice =

            "Rain is likely or significant rainfall is forecast. Check soil moisture and postpone unnecessary irrigation.";

    } else if (maxTemperature >= 35) {

        wateringAdvice =

            "High temperatures are expected. Inspect soil moisture and water when necessary, preferably during cooler hours.";

    } else {

        wateringAdvice =

            "Continue normal moisture checks. Water according to actual soil conditions and plant requirements.";

    }

    /* PLANT PROTECTION ADVISORY */

    let protectionAdvice;

    if (thunderstorm) {

        protectionAdvice =

            "Prepare plant supports before storms arrive. Do not perform outdoor maintenance during thunderstorms.";

    } else if (gust >= 30) {

        protectionAdvice =

            "Inspect sunflower stakes and supports. Secure loose garden equipment before strong winds.";

    } else if (rainfall >= 30) {

        protectionAdvice =

            "Inspect drainage channels and protect planting areas from excessive water accumulation.";

    } else {

        protectionAdvice =

            "Continue routine plant inspections and monitor changing weather conditions.";

    }

    /* MAINTENANCE ADVISORY */

    let maintenanceAdvice;

    if (thunderstorm) {

        maintenanceAdvice =

            "Reschedule outdoor maintenance until thunderstorms have passed and conditions are safe.";

    } else if (rainfall >= 10) {

        maintenanceAdvice =

            "Review fertilizer and maintenance plans. Avoid applying fertilizer immediately before heavy rainfall and follow product label instructions.";

    } else if (humidity >= 85) {

        maintenanceAdvice =

            "Inspect leaves for fungal symptoms and maintain suitable airflow between plants.";

    } else if (maxTemperature >= 35) {

        maintenanceAdvice =

            "Plan outdoor maintenance during cooler hours and avoid unnecessary exposure to extreme heat.";

    } else {

        maintenanceAdvice =

            "Review your normal maintenance schedule and monitor updated weather forecasts.";

    }

    if (!complete) {

        const warning =

            " Some weather data is missing. Verify local conditions before taking action.";

        wateringAdvice += warning;

        protectionAdvice += warning;

        maintenanceAdvice += warning;

    }

    get("wateringAdvice").textContent = wateringAdvice;

    get("protectionAdvice").textContent = protectionAdvice;

    get("maintenanceAdvice").textContent = maintenanceAdvice;

    const context = analyzeCultivationContext(

        rainfall,

        gust,

        thunderstorm ? 95 : weatherCode

    );

    /* CURRENT WEATHER ASSESSMENT */

    currentAssessment = {

        id: uniqueId(),

        location: locationData.name,

        locationSource: locationData.source || "manual",

        planId: connectedPlan

            ? String(connectedPlan.id)

            : null,

        planName: connectedPlan

            ? connectedPlan.planName

            : "",

        areaName: connectedPlan

            ? getPlanArea(connectedPlan)

            : "",

        variety: connectedPlan

            ? connectedPlan.variety || ""

            : "",

        varietyId: connectedPlan

            ? connectedPlan.varietyId || ""

            : "",

        plantingArea: connectedPlan

            ? Number(connectedPlan.usableArea)

            : null,

        capacity: connectedPlan &&

            Number.isFinite(Number(connectedPlan.capacity))

            ? Number(connectedPlan.capacity)

            : null,

        plantingDate: connectedPlan

            ? connectedPlan.plantingDate || ""

            : "",

        temperature: current.temperature_2m ?? null,

        humidity: humidity ?? null,

        rainProbability: rainProbability ?? null,

        rainfall: rainfall ?? null,

        windSpeed: current.wind_speed_10m ?? null,

        gust: gust ?? null,

        maxTemperature: maxTemperature ?? null,

        minTemperature: daily.temperature_2m_min?.[0] ?? null,

        uvIndex: daily.uv_index_max?.[0] ?? null,

        weatherCode: weatherCode ?? null,

        condition: weatherInfo(current.weather_code).name,

        status: level.status,

        score,

        complete,

        risks,

        wateringAdvice,

        protectionAdvice,

        maintenanceAdvice,

        varietyAdvice: context.varietyAdvice,

        soilAdvice: context.soilAdvice,

        rainVolumeAdvice: context.rainVolumeAdvice,

        estimatedRainVolume: context.estimatedRainVolume,

        soilContext: context.soilContext,

        weatherTime: current.time,

        timezone: data.timezone,

        date: new Date().toLocaleString(),

        retrievedAt: new Date().toISOString(),

        createdAt: new Date().toISOString(),

        saved: false

    };

    get("workflowStatus").textContent =

        "Weather assessment ready. Save the assessment before continuing to connected modules.";

}

/* REFRESH WEATHER */

get("refreshButton").addEventListener(
    "click", function() {

    if (currentLocation && !busy) {

        loadWeather(currentLocation);

    }

});

/* WEATHER HISTORY STORAGE */

function readHistory() {

    return readArray(storageKey);

}

function writeHistory(data) {

    try {

        localStorage.setItem(

            storageKey,

            JSON.stringify(data)

        );

        return true;

    } catch {

        notify(

            "Storage Error",

            "Unable to save weather records.",

            "error"

        );

        return false;

    }

}

function updateHistoryOverview() {

    const history = readHistory();

    get("overviewHistory").textContent = history.length;

    const highRisk = history.filter(record =>

        String(record.status || "")

            .toUpperCase()

            .includes("HIGH WEATHER RISK")

    ).length;

    get("overviewHighRisk").textContent =

        highRisk + " high risk records";

}

/* SAVE WEATHER ASSESSMENT */

async function saveAssessment() {

    if (!currentAssessment || busy) return false;

    if (currentAssessment.saved) return true;

    const assessment = currentAssessment;

    const age = Date.now() -

        new Date(assessment.retrievedAt).getTime();

    if (age > 60 * 60 * 1000) {

        notify(

            "Weather Refresh Required",

            "This assessment is more than one hour old. Refresh weather data before saving.",

            "warning"

        );

        return false;

    }

    if (assessment.planId) {

        const existingPlan = getPlantingPlans().find(plan =>

            String(plan.id) === assessment.planId

        );

        if (!existingPlan) {

            refreshConnections();

            notify(

                "Planting Plan Unavailable",

                "The connected planting plan no longer exists.",

                "warning"

            );

            return false;

        }

        const confirmed = await askConfirmation(

            "Confirm Planting Location",

            "Planting area: " + assessment.areaName +

            "\nWeather location: " + assessment.location +

            "\n\nConfirm that this weather location represents your planting area.",

            "Save Assessment"

        );

        if (!confirmed) return false;

    }

    if (

        currentAssessment !== assessment ||

        busy ||

        assessment.saved

    ) {

        return Boolean(currentAssessment?.saved);

    }

    if (assessment.planId) {

        const freshPlan = getPlantingPlans().find(plan =>

            String(plan.id) === assessment.planId

        );

        if (

            !freshPlan ||

            JSON.stringify(freshPlan) !==

            JSON.stringify(connectedPlan)

        ) {

            refreshConnections();

            return false;

        }

    }

    const history = readHistory();

    const duplicate = history.find(record =>

        assessment.locationSource !== "gps" &&

        record.location === assessment.location &&

        String(record.planId || "") ===

            String(assessment.planId || "") &&

        record.weatherTime === assessment.weatherTime &&

        record.timezone === assessment.timezone &&

        record.temperature === assessment.temperature &&

        record.humidity === assessment.humidity &&

        record.rainProbability === assessment.rainProbability &&

        record.rainfall === assessment.rainfall &&

        record.gust === assessment.gust &&

        record.maxTemperature === assessment.maxTemperature &&

        record.status === assessment.status &&

        record.plantingArea === assessment.plantingArea &&

        record.variety === assessment.variety &&

        JSON.stringify(record.soilContext || null) ===

            JSON.stringify(assessment.soilContext || null)

    );

    if (duplicate) {

        currentAssessment.saved = true;

        currentAssessment.id = duplicate.id || assessment.id;

        get("saveButton").disabled = true;

        get("workflowStatus").textContent =

            "An identical assessment is already available in weather history.";

        await notify(

            "Assessment Already Saved",

            "An identical weather assessment is already in your history.",

            "info"

        );

        return true;

    }

    const savedRecord = {

        ...assessment,

        saved: true,

        savedAt: new Date().toISOString()

    };

    history.unshift(savedRecord);

    if (!writeHistory(history)) return false;

    currentAssessment = savedRecord;

    get("saveButton").disabled = true;

    get("workflowStatus").textContent =

        "Weather assessment saved successfully. Connected modules can access this record.";

    displayHistory();

    await notify(

        "Weather Assessment Saved",

        "Weather data and cultivation context have been saved successfully.",

        "success"

    );

    return true;

}

get("saveButton").addEventListener(
    "click", saveAssessment
);

/* CONNECTED MODULE WORKFLOW */

async function openConnectedModule(page) {

    if (busy) {

        notify(

            "Please Wait",

            "Weather information is currently being retrieved.",

            "info"

        );

        return;

    }

    const allowedPages = [

        "watering.html",

        "fertilizer-soil.html",

        "pest-disease.html",

        "recommendations.html",

        "notifications.html",

        "history.html",

        "harvest.html"

    ];

    if (!allowedPages.includes(page)) return;

    if (currentAssessment && !currentAssessment.saved) {

        const saveFirst = await askConfirmation(

            "Save Weather Assessment First?",

            "Save the current weather assessment before opening the connected module.",

            "Save and Continue"

        );

        if (!saveFirst) return;

        const saved = await saveAssessment();

        if (!saved) return;

    }

    try {

        if (connectedPlan) {

            localStorage.setItem(

                activePlanKey,

                String(connectedPlan.id)

            );

        } else {

            localStorage.removeItem(activePlanKey);

        }

        if (

            currentAssessment &&

            currentAssessment.saved &&

            readHistory().some(record =>

                String(record.id) ===

                String(currentAssessment.id)

            )

        ) {

            localStorage.setItem(

                activeWeatherKey,

                String(currentAssessment.id)

            );

        } else {

            localStorage.removeItem(activeWeatherKey);

        }

    } catch {

        notify(

            "Storage Error",

            "Unable to transfer cultivation context.",

            "error"

        );

        return;

    }

    window.location.href = page;

}

/* WEATHER HISTORY SEARCH AND FILTER */

function displayHistory() {

    const history = readHistory();

    const list = get("historyList");

    const search = normalize(get("historySearch").value);

    const filter = get("historyFilter").value;

    const planFilter = get("historyPlanFilter").value;

    list.replaceChildren();

    const filtered = history.filter(record => {

        const searchable = [

            record.location,

            record.planName,

            record.areaName,

            record.variety

        ].map(normalize).join(" ");

        const status = normalize(record.status);

        if (!searchable.includes(search)) return false;

        if (planFilter === "connected" && !record.planId) {

            return false;

        }

        if (planFilter === "standalone" && record.planId) {

            return false;

        }

        if (planFilter === "active") {

            if (!connectedPlan) return false;

            if (

                String(record.planId || "") !==

                String(connectedPlan.id)

            ) return false;

        }

        if (filter === "all") return true;

        if (filter === "incomplete") {

            return record.complete === false ||

                status.includes("incomplete");

        }

        return status.startsWith(filter + " ");

    });

    get("historyCount").textContent =

        "Showing " + filtered.length +

        " of " + history.length +

        " saved assessments";

    updateHistoryOverview();

    if (!filtered.length) {

        list.textContent =

            "No matching saved weather assessments.";

        return;

    }

    filtered.forEach(record => {

        const item = document.createElement("div");

        item.className = "history-item";

        const status = String(record.status || "");

        const upperStatus = status.toUpperCase();

        if (upperStatus.startsWith("HIGH")) {

            item.style.borderLeftColor = "#ef4444";

        } else if (upperStatus.startsWith("MODERATE")) {

            item.style.borderLeftColor = "#facc15";

        } else if (upperStatus.startsWith("LOW")) {

            item.style.borderLeftColor = "#22c55e";

        } else {

            item.style.borderLeftColor = "#94a3b8";

        }

        item.appendChild(

            createElement(

                "strong",

                "📍 " + (record.location || "Unknown Location")

            )

        );

        const details = [

            "Planting Plan: " +

                (record.planName || "Standalone Assessment"),

            "Planting Area: " +

                (record.areaName || "Not connected"),

            "Sunflower Variety: " +

                (record.variety || "Not specified"),

            "Temperature: " +

                formatTemperature(record.temperature),

            "Humidity: " +

                formatValue(record.humidity, "%"),

            "Rain Probability: " +

                formatValue(record.rainProbability, "%"),

            "Expected Rainfall: " +

                formatValue(record.rainfall, " mm"),

            "Wind Speed: " +

                formatValue(record.windSpeed, " km/h"),

            "Maximum Wind Gust: " +

                formatValue(record.gust, " km/h"),

            "Risk Score: " +

                formatValue(record.score, "/100"),

            "Risk Assessment: " + status,

            "Data Completeness: " +

                (record.complete === true

                    ? "Complete"

                    : record.complete === false

                        ? "Partial"

                        : "Unknown"),

            "Weather Valid At: " +

                formatDate(record.weatherTime) +

                " " + (record.timezone || ""),

            "Saved: " +

                (record.date || record.savedAt || "--")

        ];

        details.forEach(detail => {

            item.appendChild(

                createElement("div", detail)

            );

        });

        const actions = document.createElement("div");

        actions.className = "history-actions";

        const viewButton = createElement(

            "button",

            "View Weather Advisory",

            "secondary"

        );

        viewButton.addEventListener("click", () => {

            viewWeatherRecord(record);

        });

        const deleteButton = createElement(

            "button",

            "Delete Record",

            "danger"

        );

        deleteButton.addEventListener("click", () => {

            deleteRecord(record);

        });

        actions.append(viewButton, deleteButton);

        item.appendChild(actions);

        list.appendChild(item);

    });

}

/* VIEW SAVED WEATHER ADVISORY */

function viewWeatherRecord(record) {

    const message =

        "Historical assessment — refresh weather before taking action." +

        "\n\nPLANTING PLAN\n" +

        (record.planName || "Standalone Assessment") +

        "\n\nPLANTING AREA\n" +

        (record.areaName || "Not connected") +

        "\n\nWATERING ADVISORY\n" +

        (record.wateringAdvice || "Unavailable") +

        "\n\nPLANT PROTECTION\n" +

        (record.protectionAdvice || "Unavailable") +

        "\n\nMAINTENANCE ADVISORY\n" +

        (record.maintenanceAdvice || "Unavailable") +

        "\n\nVARIETY PROTECTION\n" +

        (record.varietyAdvice || "Unavailable") +

        "\n\nSOIL & DRAINAGE\n" +

        (record.soilAdvice || "Unavailable") +

        "\n\nRAINFALL VOLUME\n" +

        (record.rainVolumeAdvice || "Unavailable") +

        "\n\nIDENTIFIED RISKS\n" +

        (Array.isArray(record.risks)

            ? record.risks.join("\n")

            : "Unavailable");

    if (typeof Swal !== "undefined") {

        const content = document.createElement("div");

        content.style.whiteSpace = "pre-line";

        content.style.textAlign = "left";

        content.style.lineHeight = "1.7";

        content.style.fontSize = "14px";

        content.textContent = message;

        Swal.fire({

            titleText: record.location || "Weather Advisory",

            html: content,

            icon: "info",

            background: "#1e293b",

            color: "#ffffff",

            confirmButtonColor: "#ca8a04",

            confirmButtonText: "Close"

        });

    } else {

        alert(message);

    }

}

/* DELETE INDIVIDUAL RECORD */

async function deleteRecord(record) {

    const confirmed = await askConfirmation(

        "Delete Weather Record?",

        "This saved weather assessment will be removed.",

        "Delete Record"

    );

    if (!confirmed) return;

    const history = readHistory();

    const index = history.findIndex(item =>

        record.id

            ? String(item.id) === String(record.id)

            : JSON.stringify(item) === JSON.stringify(record)

    );

    if (index === -1) {

        displayHistory();

        notify(

            "Record Not Found",

            "This record is no longer available.",

            "info"

        );

        return;

    }

    history.splice(index, 1);

    if (writeHistory(history)) {

        try {

            if (

                record.id &&

                readValue(activeWeatherKey) === String(record.id)

            ) {

                localStorage.removeItem(activeWeatherKey);

            }

        } catch {}

        if (

            currentAssessment &&

            record.id &&

            String(currentAssessment.id) === String(record.id)

        ) {

            currentAssessment.saved = false;

            get("saveButton").disabled = busy;

            get("workflowStatus").textContent =

                "The current assessment was removed from history.";

        }

        displayHistory();

        notify(

            "Record Deleted",

            "The selected weather record has been removed.",

            "success"

        );

    }

}

/* CLEAR WEATHER HISTORY */

get("clearButton").addEventListener(
    "click", async function() {

    if (!readHistory().length) {

        notify(

            "No Saved Records",

            "There are no weather records to clear.",

            "info"

        );

        return;

    }

    const confirmed = await askConfirmation(

        "Clear Weather History?",

        "All saved weather assessments will be deleted.",

        "Clear History"

    );

    if (confirmed && writeHistory([])) {

        try {

            localStorage.removeItem(activeWeatherKey);

        } catch {}

        if (currentAssessment) {

            currentAssessment.saved = false;

            get("saveButton").disabled = busy;

        }

        get("workflowStatus").textContent =

            "Weather history has been cleared.";

        displayHistory();

        notify(

            "History Cleared",

            "Weather history has been removed.",

            "success"

        );

    }

});

/* EXPORT WEATHER HISTORY */

get("exportButton").addEventListener(
    "click", function() {

    const history = readHistory();

    if (!history.length) {

        notify(

            "No Weather Records",

            "Save a weather assessment before exporting.",

            "warning"

        );

        return;

    }

    let content =

        "SMART SUNFLOWER CARE SYSTEM\n" +

        "WEATHER ASSESSMENT REPORT\n" +

        "Generated: " + new Date().toLocaleString() +

        "\nTotal Records: " + history.length +

        "\n\n";

    history.forEach((record, index) => {

        content +=

            "RECORD " + (index + 1) + "\n" +

            "Location: " + (record.location || "--") + "\n" +

            "Planting Plan: " + (record.planName || "Standalone") + "\n" +

            "Planting Area: " + (record.areaName || "--") + "\n" +

            "Variety: " + (record.variety || "--") + "\n" +

            "Temperature: " + formatValue(record.temperature, "°C") + "\n" +

            "Humidity: " + formatValue(record.humidity, "%") + "\n" +

            "Rain Probability: " + formatValue(record.rainProbability, "%") + "\n" +

            "Rainfall: " + formatValue(record.rainfall, " mm") + "\n" +

            "Risk Score: " + formatValue(record.score, "/100") + "\n" +

            "Risk Status: " + (record.status || "--") + "\n" +

            "Weather Valid At: " + formatDate(record.weatherTime) + "\n" +

            "Timezone: " + (record.timezone || "--") + "\n" +

            "Watering Advice: " + (record.wateringAdvice || "--") + "\n" +

            "Protection Advice: " + (record.protectionAdvice || "--") + "\n" +

            "Maintenance Advice: " + (record.maintenanceAdvice || "--") + "\n" +

            "Recorded: " + (record.date || "--") + "\n" +

            "----------------------------------------\n\n";

    });

    content +=

        "Source: Open-Meteo\n" +

        "Historical weather assessments are not current forecasts.";

    const blob = new Blob(

        [content],

        {type: "text/plain;charset=utf-8"}

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "sunflower-weather-history.txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

});

/* SEARCH AND FILTER EVENTS */

get("historySearch").addEventListener(

    "input", displayHistory

);

get("historyFilter").addEventListener(

    "change", displayHistory

);

get("historyPlanFilter").addEventListener(

    "change", displayHistory

);

/* AUTOMATIC DATA REFRESH */

window.addEventListener("storage", function(event) {

    if (

        event.key === plantingKey ||

        event.key === activePlanKey ||

        event.key === soilKey ||

        event.key === wateringKey ||

        event.key === null

    ) {

        refreshConnections();

        if (

            currentAssessment &&

            connectedPlan &&

            (event.key === soilKey || event.key === null)

        ) {

            invalidateAssessment();

        }

    }

    if (

        event.key === storageKey ||

        event.key === "sunflowerSettings" ||

        event.key === null

    ) {

        displayHistory();

    }

    if (

        event.key === "sunflowerSettings" &&

        currentWeatherData &&

        currentLocation

    ) {

        get("temperature").textContent =

            formatTemperature(

                currentWeatherData.current.temperature_2m

            );

        get("overviewTemp").textContent =

            get("temperature").textContent;

        get("maxTemp").textContent =

            formatTemperature(

                currentWeatherData.daily.temperature_2m_max?.[0]

            );

        get("minTemp").textContent =

            formatTemperature(

                currentWeatherData.daily.temperature_2m_min?.[0]

            );

        displayForecast(currentWeatherData.daily);

    }

});

document.addEventListener(

    "visibilitychange", function() {

        if (!document.hidden && !busy) {

            refreshConnections();

            displayHistory();

        }

    }

);

/* INITIALIZE SYSTEM */

refreshConnections();

displayHistory();

