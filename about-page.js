

(function () {

"use strict";

const get = id => document.getElementById(id);

// PROJECT DEVELOPER INFORMATION

const projectDeveloper = "Project Student";

get("developerName").textContent =
    projectDeveloper;

// CURRENT ACCOUNT

function getSession() {

    try {

        const accountStorage =
            window.SunflowerAccountStorage;

        if (

            !accountStorage ||

            typeof accountStorage.hasValidSession !== "function" ||

            !accountStorage.hasValidSession()

        ) {

            return null;

        }

        return accountStorage.getCurrentAccount();

    } catch {

        return null;

    }

}
// MAIN SYSTEM FEATURES

const features = [

    {
        icon: "🏠",
        name: "Smart Dashboard",
        category: "SYSTEM OVERVIEW",
        file: "index.html",
        description:
            "Provides a centralized overview of saved cultivation information, planting capacity, seed inventory, notifications and available system modules."
    },

    {
        icon: "☀️",
        name: "Smart Sunlight Advisor",
        category: "CULTIVATION MANAGEMENT",
        file: "sunlight.html",
        description:
            "Assesses user-entered sunlight exposure, planting environment and shade conditions to provide sunlight suitability guidance and risk awareness."
    },

    {
        icon: "🐛",
        name: "Smart Pest & Disease Control",
        category: "CULTIVATION MANAGEMENT",
        file: "pest-disease.html",
        description:
            "Uses recorded plant symptoms and severity information to suggest possible pest or disease conditions, management actions and prevention guidance."
    },

    {
        icon: "💧",
        name: "Watering & Maintenance",
        category: "CULTIVATION MANAGEMENT",
        file: "watering.html",
        description:
            "Provides watering assessments, irrigation volume calculations, watering schedules, maintenance tasks and actual water usage records."
    },

    {
        icon: "📋",
        name: "Care Recommendations",
        category: "CULTIVATION MANAGEMENT",
        file: "recommendations.html",
        description:
            "Reviews available saved assessments to generate prioritized cultivation recommendations and organized care checklists."
    },

    {
        icon: "🌱",
        name: "Smart Seed Selection",
        category: "PLANTING MANAGEMENT",
        file: "seed-selection.html",
        description:
            "Helps users compare sunflower varieties and identify potentially suitable seeds based on planting purpose, available space and preferred characteristics."
    },

    {
        icon: "📐",
        name: "Smart Planting Planner",
        category: "PLANTING MANAGEMENT",
        file: "planting-planner.html",
        description:
            "Calculates estimated planting capacity, row arrangements, seed requirements and cultivation costs based on user-entered land dimensions and spacing."
    },

    {
        icon: "🧪",
        name: "Smart Fertilizer & Soil Assistant",
        category: "PLANTING MANAGEMENT",
        file: "fertilizer-soil.html",
        description:
            "Assesses entered soil conditions, provides nutrient information and calculates fertilizer quantities based on user-entered application rates."
    },

    {
        icon: "🌦️",
        name: "Live Weather & Risk Advisory",
        category: "PLANTING MANAGEMENT",
        file: "weather.html",
        description:
            "Retrieves external weather information and forecasts to provide rule-based cultivation risk guidance for watering, plant protection and maintenance."
    },

    {
        icon: "🌻",
        name: "Smart Harvest & Seed Collection",
        category: "PLANTING MANAGEMENT",
        file: "harvest.html",
        description:
            "Supports harvest readiness assessments, estimated harvest dates, seed yield calculations, seed quality observations and collected seed inventory."
    },

    {
        icon: "🔔",
        name: "Smart Notification Centre",
        category: "SMART ASSISTANCE",
        file: "notifications.html",
        description:
            "Organizes in-app risk notifications, saved cultivation alerts and scheduled reminders according to available notification preferences."
    },

    {
        icon: "🤖",
        name: "Smart Chat Assistant",
        category: "SMART ASSISTANCE",
        file: "chatbox.html",
        description:
            "Provides rule-based cultivation assistance using predefined responses and relevant saved system records when context access is enabled."
    },

    {
        icon: "📊",
        name: "Activity History",
        category: "SMART ASSISTANCE",
        file: "history.html",
        description:
            "Consolidates saved activity records from connected modules and provides search, filtering, record review and supported export functions."
    },

    {
        icon: "🛡️",
        name: "Admin Dashboard",
        category: "SYSTEM ADMINISTRATION",
        file: "admin.html",
        adminOnly: true,
        description:
            "Provides prototype administrators with local account management, cultivation statistics, system activity summaries and module management tools."
    }

];

// ELEMENT HELPER

function element(tag,className,text) {

    const node = document.createElement(tag);

    if (className) {

        node.className = className;

    }

    if (text !== undefined) {

        node.textContent = text;

    }

    return node;

}

// RENDER SYSTEM FEATURES

function renderFeatures() {

    const grid = get("featureGrid");

    const search = get("featureSearch")
        .value.trim().toLowerCase();

    const session = getSession();

    grid.replaceChildren();

    const filtered = features

        .map((feature,index) => ({

            ...feature,

            number: index + 1

        }))

        .filter(feature => {

            const searchable = (

                feature.name + " " +

                feature.category + " " +

                feature.description

            ).toLowerCase();

            return searchable.includes(search);

        });

    get("moduleCount").textContent =
        features.length;

    get("featureCount").textContent =

        "Showing " +

        filtered.length +

        " of " +

        features.length +

        " system features";

    if (!filtered.length) {

        grid.appendChild(element(

            "div",

            "empty-message",

            "No matching system features found."

        ));

        return;

    }

    filtered.forEach(feature => {

        const card = element(

            "article",

            "feature-card"

        );

        const top = element(

            "div",

            "feature-top"

        );

        const icon = element(

            "div",

            "feature-icon",

            feature.icon

        );

        const number = element(

            "span",

            "feature-number",

            "MODULE " +

            String(feature.number).padStart(2,"0")

        );

        top.append(icon,number);

        const title = element(

            "h3",

            "",

            feature.name

        );

        const description = element(

            "p",

            "",

            feature.description

        );

        const category = element(

            "div",

            "feature-category",

            feature.category

        );

        card.append(

            top,

            title,

            description,

            category

        );

        if (feature.adminOnly &&
            (!session || session.role !== "admin")) {

            const restricted = element(

                "div",

                "feature-link",

                "🔒 Administrator Access Only"

            );

            restricted.style.color = "#94a3b8";

            card.appendChild(restricted);

        } else {

            const link = element(

                "a",

                "feature-link",

                "Open Module →"

            );

            link.href = feature.file;

            card.appendChild(link);

        }

        grid.appendChild(card);

    });

}

// PRINT SYSTEM INFORMATION

function printSystemInformation() {

    const search = get("featureSearch");

    const previousSearch = search.value;

    const faqItems = Array.from(

        document.querySelectorAll(".faq-item")

    );

    const previousStates = faqItems.map(

        item => item.open

    );

    search.value = "";

    renderFeatures();

    faqItems.forEach(item => {

        item.open = true;

    });

    function restorePrintState() {

        search.value = previousSearch;

        faqItems.forEach((item,index) => {

            item.open = previousStates[index];

        });

        renderFeatures();

        window.removeEventListener(

            "afterprint",

            restorePrintState

        );

    }

    window.addEventListener(

        "afterprint",

        restorePrintState

    );

    window.print();

}

// EVENT LISTENERS

get("featureSearch").addEventListener(

    "input",

    renderFeatures

);

get("printButton").addEventListener(

    "click",

    printSystemInformation

);

get("backToTop").addEventListener(

    "click",

    function() {

        window.scrollTo({

            top: 0,

            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "auto" : "smooth"

        });

    }

);

window.addEventListener("storage",event => {

    if (event.key === null ||

        event.key === "sunflowerCurrentUser") {

        renderFeatures();

    }

});

document.addEventListener(

    "visibilitychange",

    function() {

        if (!document.hidden) {

            renderFeatures();

        }

    }

);

// INITIALIZE ABOUT PAGE

renderFeatures();

})();

