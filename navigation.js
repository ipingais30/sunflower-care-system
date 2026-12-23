
(function () {

    "use strict";

    const USERS_KEY = "sunflowerUsers";
    const SESSION_KEY = "sunflowerCurrentUser";
    const NOTIFICATION_KEY = "sunflowerNotifications";
    const ENGINE_FILE = "notification-engine.js";

    function initializeNavigation() {

        const currentPage = (
            window.location.pathname.split("/").pop()
            || "index.html"
        ).toLowerCase();

        const excludedPages = [
            "index.html",
            "login.html",
            "signup.html",
            "forgot-password.html"
        ];

        if (excludedPages.includes(currentPage)) return;

        if (document.getElementById("sn-sidebar")) return;

        let loggingOut = false;
        let redirecting = false;
        let lastPicture = undefined;
        let lastPictureEmail = "";
        let engineLoading = false;
        let engineFailed = false;

        const get = id => document.getElementById(id);

        /* ========================================
           GENERAL UTILITIES
        ======================================== */

        function normalizeEmail(email) {

            return String(email || "")
                .trim()
                .toLowerCase();

        }

        function readStorage(key, fallback) {

            try {

                const value = localStorage.getItem(key);

                return value === null
                    ? fallback
                    : JSON.parse(value);

            } catch {

                return fallback;

            }

        }

        /* ========================================
           NOTIFICATION ENGINE MANAGEMENT
        ======================================== */

        function stopNotificationEngine() {

            const engine =
                window.SunflowerNotificationEngine;

            if (
                engine &&
                typeof engine.stop === "function"
            ) {

                engine.stop();

            }

        }

        function startNotificationEngine() {

            if (loggingOut || redirecting) return;

            /*
                Notification Centre already has
                its own assessment scanner.
            */

            if (currentPage === "notifications.html") {

                return;

            }

            if (!getRegisteredAccount()) return;

            const engine =
                window.SunflowerNotificationEngine;

            if (engine) {

                if (typeof engine.start === "function") {

                    engine.start();

                }

                return;

            }

            if (engineLoading || engineFailed) return;

            engineLoading = true;

            const script = document.createElement("script");

            script.id = "sn-notification-engine";

            script.src = ENGINE_FILE;

            script.async = true;

            script.onload = function () {

                engineLoading = false;

                if (
                    loggingOut ||
                    redirecting ||
                    !getRegisteredAccount()
                ) {

                    stopNotificationEngine();

                    return;

                }

                const loadedEngine =
                    window.SunflowerNotificationEngine;

                if (
                    loadedEngine &&
                    typeof loadedEngine.start === "function"
                ) {

                    loadedEngine.start();

                    updateNotifications();

                    console.info(
                        "Shared Navigation: Notification Engine connected."
                    );

                } else {

                    engineFailed = true;

                    console.warn(
                        "Notification Engine API unavailable."
                    );

                }

            };

            script.onerror = function () {

                engineLoading = false;

                engineFailed = true;

                console.warn(
                    "Unable to load notification-engine.js. Navigation remains available."
                );

            };

            document.head.appendChild(script);

        }

        /* ========================================
           ACCOUNT VALIDATION
        ======================================== */

        function redirectToLogin() {

            if (redirecting) return;

            redirecting = true;

            stopNotificationEngine();

            try {

                localStorage.removeItem(SESSION_KEY);

            } catch {

                // Continue to login.

            }

            document.documentElement.style.visibility =
                "hidden";

            window.location.replace("login.html");

        }

        function getRegisteredAccount() {

            const session = readStorage(
                SESSION_KEY,
                null
            );

            const users = readStorage(
                USERS_KEY,
                []
            );

            if (
                !session ||
                typeof session.email !== "string" ||
                !session.email.trim() ||
                !Array.isArray(users)
            ) {

                return null;

            }

            const account = users.find(function (item) {

    return item &&
        normalizeEmail(item.email) ===
        normalizeEmail(session.email) &&
        item.status !== "inactive";

});

return account || null;

        }

        const initialAccount = getRegisteredAccount();

        if (!initialAccount) {

            redirectToLogin();

            return;

        }

        const activeEmail =
            normalizeEmail(initialAccount.email);
const initialLoginAt =
    readStorage(SESSION_KEY, null)?.loginAt || "";

        const initialPassword =
            initialAccount.password;

        const initialPasswordUpdatedAt =
            initialAccount.passwordUpdatedAt || "";

        const isAdmin =
            initialAccount.role === "admin";

        const adminPages = [
            "admin.html",
            "users.html"
        ];

        /* ========================================
           SESSION SYNCHRONIZATION
        ======================================== */

        function synchronizeSession(account) {

            const session = readStorage(
                SESSION_KEY,
                null
            );

            const updatedSession = {

                ...session,

                name: account.name || "User",

                email: account.email,

                role: account.role === "admin"
                    ? "admin"
                    : "user"

            };

            if (
                JSON.stringify(session) !==
                JSON.stringify(updatedSession)
            ) {

                localStorage.setItem(
                    SESSION_KEY,
                    JSON.stringify(updatedSession)
                );

            }

        }

        try {

            synchronizeSession(initialAccount);

        } catch {

            redirectToLogin();

            return;

        }

        /* ========================================
           ADMIN PAGE PROTECTION
        ======================================== */

        if (
            adminPages.includes(currentPage) &&
            !isAdmin
        ) {

            stopNotificationEngine();

            window.location.replace("index.html");

            return;

        }

        /* ========================================
           MENU CONFIGURATION
        ======================================== */

        const menuGroups = [

            {
                label: "OVERVIEW",
                links: [
                    ["🏠", "Dashboard", "index.html"]
                ]
            },

            {
                label: "CULTIVATION MANAGEMENT",
                links: [
                    ["☀️", "Sunlight Advisor", "sunlight.html"],
                    ["🐛", "Pest & Disease Control", "pest-disease.html"],
                    ["💧", "Watering & Maintenance", "watering.html"],
                    ["✨", "Care Recommendations", "recommendations.html"]
                ]
            },

            {
                label: "PLANTING MANAGEMENT",
                links: [
                    ["🌱", "Smart Seed Selection", "seed-selection.html"],
                    ["📐", "Planting Planner", "planting-planner.html"],
                    ["🧪", "Fertilizer & Soil", "fertilizer-soil.html"],
                    ["🌦️", "Weather & Risk Advisory", "weather.html"],
                    ["🌻", "Harvest & Seed Collection", "harvest.html"]
                ]
            },

            {
                label: "SMART ASSISTANCE",
                links: [
                    ["🔔", "Notification Centre", "notifications.html"],
                    ["🤖", "Smart Chat Assistant", "chatbox.html"],
                    ["📋", "Activity History", "history.html"]
                ]
            },

            {
                label: "ACCOUNT & SYSTEM",
                links: [
                    ["👤", "My Profile", "profile.html"],
                    ["⚙️", "Settings", "settings.html"],
                    ["ℹ️", "About System", "about.html"]
                ]
            }

        ];

        if (isAdmin) {

            menuGroups.push({

                label: "ADMINISTRATION",

                links: [
                    ["🛡️", "Admin Dashboard", "admin.html"],
                    ["👥", "User Management", "users.html"]
                ]

            });

        }

        let pageTitle = "Smart Sunflower Care";

        /* ========================================
           CREATE SHARED SIDEBAR
        ======================================== */

        const sidebar = document.createElement("aside");

        sidebar.id = "sn-sidebar";

        sidebar.innerHTML = `
            <div class="sn-brand">
                <div class="sn-brand-icon">🌻</div>
                <div>
                    <small>GARDEN INTELLIGENCE</small>
                    <h2>Smart Sunflower Care</h2>
                </div>
            </div>
        `;

        const navigation = document.createElement("nav");

        navigation.setAttribute(
            "aria-label",
            "Main navigation"
        );

        menuGroups.forEach(function (group) {

            const label = document.createElement("div");

            label.className = "sn-menu-label";

            label.textContent = group.label;

            navigation.appendChild(label);

            group.links.forEach(function (item) {

                const link = document.createElement("a");

                link.href = item[2];

                link.className = "sn-link";

                const icon = document.createElement("span");

                icon.className = "sn-icon";

                icon.textContent = item[0];

                const title = document.createElement("span");

                title.textContent = item[1];

                link.append(icon, title);

                if (item[2] === "notifications.html") {

                    link.id = "sn-sidebar-notification-link";

                    const badge =
                        document.createElement("span");

                    badge.id =
                        "sn-sidebar-notification-count";

                    badge.hidden = true;

                    badge.textContent = "0";

                    badge.style.cssText = `
                        background: #facc15;
                        color: #0f172a;
                        border-radius: 20px;
                        padding: 3px 7px;
                        font-size: 11px;
                        font-weight: bold;
                        margin-left: auto;
                        flex-shrink: 0;
                    `;

                    link.appendChild(badge);

                }

                if (currentPage === item[2]) {

                    link.classList.add("sn-active");

                    link.setAttribute(
                        "aria-current",
                        "page"
                    );

                    pageTitle = item[1];

                }

                navigation.appendChild(link);

            });

        });

        sidebar.appendChild(navigation);

        const footer = document.createElement("div");

        footer.className = "sn-sidebar-footer";

        footer.innerHTML = `
            Smart Cultivation Management<br>
            Sunflower Care System
        `;

        sidebar.appendChild(footer);

        if (currentPage === "change-password.html") {

            pageTitle = "Change Password";

        }

        /* ========================================
           CREATE SHARED TOPBAR
        ======================================== */

        const topbar = document.createElement("div");

        topbar.id = "sn-topbar";

        topbar.innerHTML = `

            <div class="sn-topbar-left">

                <button type="button"
                    class="sn-menu-button"
                    id="sn-menu-button"
                    aria-label="Open navigation"
                    aria-controls="sn-sidebar"
                    aria-expanded="false">

                    ☰

                </button>

                <div>

                    <div class="sn-page-title"
                        id="sn-page-title"></div>

                    <div class="sn-date"
                        id="sn-date"></div>

                </div>

            </div>

            <div class="sn-topbar-right">

                <a href="notifications.html"
                    class="sn-icon-button"
                    id="sn-notification-link"
                    aria-label="Notifications">

                    🔔

                    <span id="sn-notification-count"
                        hidden>0</span>

                </a>

                <div class="sn-profile">

                    <button type="button"
                        class="sn-icon-button sn-profile-button"
                        id="sn-profile-button"
                        aria-label="Account menu"
                        aria-controls="sn-profile-dropdown"
                        aria-expanded="false">

                        👤

                    </button>

                    <div id="sn-profile-dropdown" hidden>

                        <div class="sn-profile-info">

                            <strong id="sn-username"></strong>

                            <p id="sn-email"></p>

                            <span class="sn-account-role"
                                id="sn-role"></span>

                        </div>

                        <a href="profile.html">
                            👤 Edit Profile
                        </a>

                        <a href="change-password.html">
                            🔒 Change Password
                        </a>

                        <a href="settings.html">
                            ⚙️ Settings
                        </a>

                        <a href="admin.html"
                            id="sn-admin-link" hidden>
                            🛡️ Admin Dashboard
                        </a>

                        <a href="login.html"
                            class="sn-logout"
                            id="sn-logout">
                            ↪ Logout
                        </a>

                    </div>

                </div>

            </div>

        `;

        const overlay = document.createElement("div");

        overlay.id = "sn-overlay";

        /* ========================================
           HIDE ORIGINAL PAGE HEADER
        ======================================== */

        const oldHeaders = Array.from(
            document.body.children
        ).filter(function (element) {

            return element.tagName === "HEADER" ||
                element.classList.contains("navbar");

        });

        oldHeaders.forEach(function (element) {

            element.style.setProperty(
                "display",
                "none",
                "important"
            );

        });

        /* ========================================
           INSERT SHARED NAVIGATION
        ======================================== */

        document.body.classList.add("sn-enabled");

        document.body.prepend(
            sidebar,
            overlay,
            topbar
        );

        get("sn-page-title").textContent = pageTitle;

        /* ========================================
           CURRENT DATE
        ======================================== */

        function updateDate() {

            get("sn-date").textContent =
                new Date().toLocaleDateString("en-MY", {

                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"

                });

        }

        /* ========================================
           PROFILE PICTURE
        ======================================== */

        function updateProfilePicture(account) {

            const profileButton =
                get("sn-profile-button");

            const email =
                normalizeEmail(account.email);

            let picture = null;

            try {

                picture = localStorage.getItem(

                    "sunflowerPicture_" + email

                );

            } catch {

                picture = null;

            }

            if (
                picture === lastPicture &&
                email === lastPictureEmail
            ) {

                return;

            }

            lastPicture = picture;

            lastPictureEmail = email;

            profileButton.textContent = "👤";

            if (
                picture &&
                /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i
                    .test(picture)
            ) {

                const image =
                    document.createElement("img");

                image.alt = "Profile Picture";

                image.onerror = function () {

                    if (
                        profileButton.contains(image)
                    ) {

                        profileButton.textContent = "👤";

                    }

                };

                image.src = picture;

                profileButton.replaceChildren(image);

            }

        }

        /* ========================================
           VALIDATE AND UPDATE ACCOUNT
        ======================================== */

        function updateProfile() {

            if (loggingOut || redirecting) return false;

            const account = getRegisteredAccount();

            if (!account) {

                redirectToLogin();

                return false;

            }

            if (
    normalizeEmail(account.email) !== activeEmail ||

    (readStorage(SESSION_KEY, null)?.loginAt || "")
        !== initialLoginAt
) {
                redirecting = true;

                stopNotificationEngine();

                window.location.reload();

                return false;

            }

            if (
                account.password !== initialPassword ||
                (account.passwordUpdatedAt || "") !==
                    initialPasswordUpdatedAt
            ) {

                redirectToLogin();

                return false;

            }

            const currentIsAdmin =
                account.role === "admin";

            try {

                synchronizeSession(account);

            } catch {

                redirectToLogin();

                return false;

            }

            if (
                adminPages.includes(currentPage) &&
                !currentIsAdmin
            ) {

                redirecting = true;

                stopNotificationEngine();

                window.location.replace("index.html");

                return false;

            }

            if (currentIsAdmin !== isAdmin) {

                redirecting = true;

                stopNotificationEngine();

                window.location.reload();

                return false;

            }

            get("sn-username").textContent =
                account.name || "User";

            get("sn-email").textContent =
                account.email;

            get("sn-role").textContent =
                currentIsAdmin
                    ? "Administrator"
                    : "User Account";

            get("sn-admin-link").hidden =
                !currentIsAdmin;

            updateProfilePicture(account);

            return true;

        }

        /* ========================================
           NOTIFICATION STATISTICS
        ======================================== */

        function getNotificationStatistics() {

            const engine =
                window.SunflowerNotificationEngine;

            if (
                engine &&
                typeof engine.getStatistics === "function"
            ) {

                try {

                    return engine.getStatistics();

                } catch {

                    // Use local storage as fallback.

                }

            }

            const data = readStorage(
                NOTIFICATION_KEY,
                []
            );

            const notifications =
                Array.isArray(data)
                    ? data.filter(function (item) {

                        return item &&
                            typeof item === "object";

                    })
                    : [];

            const unread = notifications.filter(

                item => item.read !== true

            );

            return {

                total: notifications.length,

                unread: unread.length,

                high: unread.filter(
                    item => item.priority === "high"
                ).length,

                medium: unread.filter(
                    item => item.priority === "medium"
                ).length,

                low: unread.filter(
                    item => item.priority === "low"
                ).length

            };

        }

        /* ========================================
           UPDATE NOTIFICATION BADGES
        ======================================== */

        function updateNotifications() {

            if (loggingOut || redirecting) return;

            const statistics =
                getNotificationStatistics();

            const unread =
                Number(statistics.unread) || 0;

            const high =
                Number(statistics.high) || 0;

            const displayCount =
                unread > 99 ? "99+" : String(unread);

            const badge = get(
                "sn-notification-count"
            );

            const sidebarBadge = get(
                "sn-sidebar-notification-count"
            );

            badge.textContent = displayCount;

            badge.hidden = unread === 0;

            badge.style.backgroundColor =
                high > 0
                    ? "#ef4444"
                    : "#facc15";

            badge.style.color =
                high > 0
                    ? "#ffffff"
                    : "#0f172a";

            if (sidebarBadge) {

                sidebarBadge.textContent =
                    displayCount;

                sidebarBadge.hidden =
                    unread === 0;

                sidebarBadge.style.backgroundColor =
                    high > 0
                        ? "#ef4444"
                        : "#facc15";

                sidebarBadge.style.color =
                    high > 0
                        ? "#ffffff"
                        : "#0f172a";

            }

            const description =

                "Notifications: " +

                unread +

                " unread, " +

                high +

                " high priority";

            const notificationLink = get(
                "sn-notification-link"
            );

            notificationLink.setAttribute(
                "aria-label",
                description
            );

            notificationLink.title = description;

            const sidebarLink = get(
                "sn-sidebar-notification-link"
            );

            if (sidebarLink) {

                sidebarLink.setAttribute(
                    "aria-label",
                    description
                );

                sidebarLink.title = description;

            }

        }

        /* ========================================
           NOTIFICATION ENGINE EVENTS
        ======================================== */

        window.addEventListener(

            "sunflowerNotificationsUpdated",

            function () {

                if (
                    loggingOut ||
                    redirecting
                ) {

                    return;

                }

                updateNotifications();

            }

        );

        /* ========================================
           MOBILE SIDEBAR
        ======================================== */

        function toggleSidebar(force) {

            const open =
                typeof force === "boolean"
                    ? force
                    : !sidebar.classList.contains("sn-open");

            sidebar.classList.toggle(
                "sn-open",
                open
            );

            overlay.classList.toggle(
                "sn-show",
                open
            );

            get("sn-menu-button").setAttribute(
                "aria-expanded",
                String(open)
            );

            get("sn-menu-button").setAttribute(
                "aria-label",
                open
                    ? "Close navigation"
                    : "Open navigation"
            );

        }

        get("sn-menu-button").addEventListener(

            "click",

            function () {

                toggleProfile(false);

                toggleSidebar();

            }

        );

        overlay.addEventListener(

            "click",

            function () {

                toggleSidebar(false);

            }

        );

        sidebar.querySelectorAll("a")
            .forEach(function (link) {

                link.addEventListener(

                    "click",

                    function () {

                        toggleSidebar(false);

                    }

                );

            });

        /* ========================================
           PROFILE DROPDOWN
        ======================================== */

        function toggleProfile(force) {

            const dropdown =
                get("sn-profile-dropdown");

            const open =
                typeof force === "boolean"
                    ? force
                    : dropdown.hidden;

            dropdown.hidden = !open;

            get("sn-profile-button").setAttribute(
                "aria-expanded",
                String(open)
            );

        }

        get("sn-profile-button").addEventListener(

            "click",

            function () {

                toggleSidebar(false);

                toggleProfile();

            }

        );

        document.addEventListener(

            "click",

            function (event) {

                if (
                    event.target instanceof Element &&
                    !event.target.closest(".sn-profile")
                ) {

                    toggleProfile(false);

                }

            }

        );

        document.addEventListener(

            "keydown",

            function (event) {

                if (event.key === "Escape") {

                    toggleSidebar(false);

                    toggleProfile(false);

                }

            }

        );

        /* ========================================
           LOGOUT CONFIRMATION
        ======================================== */

        async function confirmLogout() {

            if (window.Swal) {

                const result = await Swal.fire({

                    title: "Logout?",

                    text:
                        "Are you sure you want to logout? Your saved cultivation records will remain available in this browser.",

                    icon: "warning",

                    showCancelButton: true,

                    confirmButtonText: "Yes, Logout",

                    cancelButtonText: "Cancel",

                    confirmButtonColor: "#ca8a04",

                    cancelButtonColor: "#475569",

                    background: "#1e293b",

                    color: "#ffffff",

                    allowOutsideClick: false

                });

                return result.isConfirmed;

            }

            return window.confirm(

                "Are you sure you want to logout?"

            );

        }

        /* ========================================
           LOGOUT FUNCTION
        ======================================== */

        async function logout() {

            if (loggingOut || redirecting) return;

            loggingOut = true;

            try {

                const confirmed =
                    await confirmLogout();

                if (!confirmed) return;
const latestSession =
    readStorage(SESSION_KEY, null);

if (
    !latestSession ||

    normalizeEmail(latestSession.email) !== activeEmail ||

    (latestSession.loginAt || "") !== initialLoginAt
) {

    return;

}

                /*
                    Stop automatic notification
                    scanning before ending the session.
                */

                stopNotificationEngine();

                localStorage.removeItem(
                    SESSION_KEY
                );

                redirecting = true;

                if (window.Swal) {

                    try {

                        await Swal.fire({

                            title: "Logged Out",

                            text:
                                "You have successfully signed out.",

                            icon: "success",

                            confirmButtonColor: "#ca8a04",

                            background: "#1e293b",

                            color: "#ffffff",

                            allowOutsideClick: false

                        });

                    } catch {

                        // Continue to login.

                    }

                }

                window.location.replace("login.html");

            } catch {

                window.alert(

                    "Unable to complete logout. Please try again."

                );

            } finally {

                loggingOut = false;

                if (!redirecting) {

                    if (updateProfile()) {

                        startNotificationEngine();

                    }

                }

            }

        }

        get("sn-logout").addEventListener(

            "click",

            function (event) {

                event.preventDefault();

                logout();

            }

        );

        /* ========================================
           REFRESH SHARED NAVIGATION
        ======================================== */

        function refreshNavigation() {

            if (loggingOut || redirecting) return;

            if (!updateProfile()) return;

            updateNotifications();

            updateDate();

        }

        /* ========================================
           CROSS-TAB STORAGE EVENTS
        ======================================== */

        window.addEventListener(

            "storage",

            function (event) {

                if (

                    event.key === null ||

                    event.key === USERS_KEY ||

                    event.key === SESSION_KEY ||

                    event.key === NOTIFICATION_KEY ||

                    (
                        typeof event.key === "string" &&
                        event.key.startsWith(
                            "sunflowerPicture_"
                        )
                    )

                ) {

                    refreshNavigation();

                }

            }

        );

        /* ========================================
           PAGE VISIBILITY INTEGRATION
        ======================================== */

        window.addEventListener(

            "pageshow",

            function () {

                refreshNavigation();

                if (!redirecting) {

                    startNotificationEngine();

                }

            }

        );

        document.addEventListener(

            "visibilitychange",

            function () {

                if (!document.hidden) {

                    refreshNavigation();

                    if (!redirecting) {

                        startNotificationEngine();

                    }

                }

            }

        );

        /* ========================================
           AUTOMATIC LOCAL REFRESH
        ======================================== */

        const navigationTimer = window.setInterval(

            function () {

                if (!document.hidden) {

                    refreshNavigation();

                }

            },

            3000

        );

        /* ========================================
           PAGE EXIT MANAGEMENT
        ======================================== */

        window.addEventListener(

            "pagehide",

            function (event) {

                stopNotificationEngine();

                if (!event.persisted) {

                    window.clearInterval(
                        navigationTimer
                    );

                }

            }

        );

        /* ========================================
           INITIALIZE SHARED NAVIGATION
        ======================================== */

        refreshNavigation();

        if (!redirecting) {

            startNotificationEngine();

        }

        console.info(
            "Smart Sunflower Shared Navigation initialized."
        );

    }

    /* ========================================
       INITIALIZE WHEN DOCUMENT IS READY
    ======================================== */

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initializeNavigation,

            { once: true }

        );

    } else {

        initializeNavigation();

    }

})();
