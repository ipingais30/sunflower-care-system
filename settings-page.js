

(function () {

"use strict";

const get = id => document.getElementById(id);

const SETTINGS_KEY = "sunflowerSettings";

const NOTIFICATION_KEY =
    "sunflowerNotificationSettings";

const CHAT_KEY =
    "sunflowerChatContextEnabled";

const BACKUP_KEY =
    "sunflowerLastBackup:" +
    encodeURIComponent(
        window.SunflowerAccountStorage
            .getCurrentAccount()?.email || ""
    );

const categories = {
    sunlight: "sunlightAlerts",
    disease: "diseaseAlerts",
    soil: "soilAlerts",
    fertilizer: "fertilizerAlerts",
    weather: "weatherAlerts",
    harvest: "harvestAlerts",
    maintenance: "maintenanceAlerts"
};

const cultivationKeys = [

    "sunflowerSunlightHistory",

    "sunflowerDiseaseHistory",

    "sunflowerWateringAssessments",

    "sunflowerWateringHistory",

    "sunflowerWateringSchedules",

    "sunflowerMaintenanceTasks",

    "sunflowerCareHistory",

    "sunflowerCareTasks",

    "sunflowerSeedHistory",

    "sunflowerFavouriteSeeds",

    "sunflowerPlantingPlans",

    "sunflowerSoilHistory",

    "sunflowerFertilizerHistory",

    "sunflowerWeatherHistory",

    "sunflowerHarvestHistory",

    "sunflowerYieldHistory",

    "sunflowerSeedInventory",

    "sunflowerNotifications",

    "sunflowerReminders",

    "sunflowerProcessedNotifications"

];

const activityKeys = cultivationKeys.filter(

    key => key !== "sunflowerFavouriteSeeds" &&

        key !== "sunflowerProcessedNotifications"

).concat("sunflowerChatHistory");

const backupKeys = [

    ...cultivationKeys,

    SETTINGS_KEY,

    NOTIFICATION_KEY,

    CHAT_KEY

];

let baseline = "";

let dirty = false;

// STORAGE HELPERS

function readStorage(key,fallback) {

    try {

        const raw = localStorage.getItem(key);

        return raw === null
            ? fallback
            : JSON.parse(raw);

    } catch {

        return fallback;

    }

}

function readObject(key) {

    const data = readStorage(key,{});

    return data &&
        typeof data === "object" &&
        !Array.isArray(data)
        ? data
        : {};

}

function readArray(key) {

    const data = readStorage(key,[]);

    return Array.isArray(data)
        ? data
        : [];

}

function getSession() {

    try {

        const accountStorage =
            window.SunflowerAccountStorage;

        if (
            !accountStorage ||
            typeof accountStorage.hasValidSession !== "function" ||
            !accountStorage.hasValidSession()
        ) {

            get("settingsMain").hidden = true;

            document.documentElement.style.visibility = "hidden";

            window.location.replace("login.html");

            return null;
        }

        return accountStorage.getCurrentAccount();

    } catch {

        get("settingsMain").hidden = true;

        document.documentElement.style.visibility = "hidden";

        window.location.replace("login.html");

        return null;
    }
}
if (!getSession()) return;

// POPUP HELPERS

function notify(title,message,icon = "success") {

    if (typeof Swal !== "undefined") {

        Swal.fire({

            titleText: title,

            text: message,

            icon: icon,

            background: "#1e293b",

            color: "#ffffff",

            confirmButtonColor: "#ca8a04"

        });

    } else {

        alert(title + "\n" + message);

    }

}

async function confirmAction(title,message,buttonText) {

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

// DEFAULT SETTINGS

function defaultSettings() {

    const session = getSession();

    return {

        username: session
            ? session.name || ""
            : "",

        temperature: "Celsius",

        notifications: true,

        reminders: true,

        chatContext: true,

        modulePreferences: {

            sunlight: true,

            disease: true,

            soil: true,

            fertilizer: true,

            weather: true,

           harvest: true,
maintenance: true

        }

    };

}

// LOAD ACCOUNT INFORMATION

function renderAccount() {

    const session = getSession();

    if (!session) return;

    const name = session.name || "Sunflower User";

    get("accountName").textContent = name;

    get("accountEmail").value = session.email;

    get("accountEmailText").textContent =
        session.email;

    get("accountRole").textContent =

        session.role === "admin"

            ? "Administrator"

            : "Regular User";

    get("adminLink").hidden =
        session.role !== "admin";

    const initials = String(name)

        .trim()

        .split(/\s+/)

        .slice(0,2)

        .map(word => word.charAt(0))

        .join("")

        .toUpperCase();

    get("accountAvatar").textContent =
        initials || "U";

}

// FORM VALUES

function getFormSettings() {

    const modulePreferences = {};

    Object.entries(categories).forEach(

        ([category,id]) => {

            modulePreferences[category] =
                get(id).checked;

        }

    );

    return {

        username: get("username").value.trim(),

        temperature:

            get("temperature").value === "Fahrenheit"

                ? "Fahrenheit"

                : "Celsius",

        notifications:
            get("notifications").checked,

        reminders:
            get("reminders").checked,

        chatContext:
            get("chatContext").checked,

        modulePreferences

    };

}

function applySettings(settings) {

    get("username").value =
        settings.username || "";

    get("temperature").value =

        settings.temperature === "Fahrenheit"

            ? "Fahrenheit"

            : "Celsius";

    get("notifications").checked =
        settings.notifications !== false;

    get("reminders").checked =
        settings.reminders !== false;

    get("chatContext").checked =
        settings.chatContext !== false;

    Object.entries(categories).forEach(

        ([category,id]) => {

            get(id).checked =

                settings.modulePreferences[category]

                    !== false;

        }

    );

    updatePreview();

}

// LOAD SAVED SETTINGS

function loadSettings() {

    const defaults = defaultSettings();

    const saved = readObject(SETTINGS_KEY);

    const notificationSettings =
        readObject(NOTIFICATION_KEY);

    const masterEnabled =
        saved.notifications !== false;

    const modulePreferences = {};

    Object.keys(categories).forEach(category => {

        if (!masterEnabled &&
            saved.modulePreferences &&
            typeof saved.modulePreferences[category]
                === "boolean") {

            modulePreferences[category] =
                saved.modulePreferences[category];

        } else {

            modulePreferences[category] =

                typeof notificationSettings[category]
                    === "boolean"

                    ? notificationSettings[category]

                    : true;

        }

    });

    const settings = {

        ...defaults,

        username:

            typeof saved.username === "string"

                ? saved.username

                : defaults.username,

        temperature:

            saved.temperature === "Fahrenheit"

                ? "Fahrenheit"

                : "Celsius",

        notifications: masterEnabled,

        reminders: saved.reminders !== false,

        chatContext:

            saved.chatContext !== false,

        modulePreferences

    };

    applySettings(settings);

    baseline = JSON.stringify(getFormSettings());

    dirty = false;

    setStatus("All settings are up to date.");

}

// LIVE PREVIEW

function updatePreview() {

    const settings = getFormSettings();

    const enabled = settings.notifications

        ? Object.values(
            settings.modulePreferences
        ).filter(Boolean).length

        : 0;

    get("enabledModules").textContent =
        enabled + " / " + Object.keys(categories).length;

    const fahrenheit =
        settings.temperature === "Fahrenheit";

    get("temperatureStat").textContent =

        fahrenheit ? "°F" : "°C";

    get("temperaturePreview").textContent =

        fahrenheit ? "86°F" : "30°C";

    get("chatStat").textContent =

        settings.chatContext ? "ON" : "OFF";

    Object.values(categories).forEach(id => {

        get(id).disabled =
            !settings.notifications;

    });

    get("enableAllAlerts").disabled =
        !settings.notifications;

    get("disableAllAlerts").disabled =
        !settings.notifications;

}

function setStatus(message,type = "") {

    const status = get("saveStatus");

    status.textContent = message;

    status.className =

        "save-status" +

        (type ? " " + type : "");

}

function checkChanges() {

    updatePreview();

    dirty =

        JSON.stringify(getFormSettings()) !== baseline;

    setStatus(

        dirty

            ? "⚠ You have unsaved changes."

            : "All settings are up to date.",

        dirty ? "unsaved" : ""

    );

}

// SAVE ALL SETTINGS

function saveSettings(showPopup = true) {

    if (!getSession()) return false;

    const settings = getFormSettings();

    if (settings.username.length > 80) {

        notify(

            "Invalid Display Name",

            "Display name must not exceed 80 characters.",

            "warning"

        );

        return false;

    }

    const notificationSettings = {

        ...readObject(NOTIFICATION_KEY)

    };

    Object.keys(categories).forEach(category => {

        notificationSettings[category] =

            settings.notifications &&

            settings.modulePreferences[category];

    });

    const savedSettings = {

        ...readObject(SETTINGS_KEY),

        username: settings.username,

        temperature: settings.temperature,

        notifications: settings.notifications,

        reminders: settings.reminders,
chatContext: settings.chatContext,
        modulePreferences:
            settings.modulePreferences,

        updatedAt: new Date().toISOString()

    };

    const writes = [

    [
        SETTINGS_KEY,
        JSON.stringify(savedSettings)
    ],

    [
        NOTIFICATION_KEY,
        JSON.stringify(notificationSettings)
    ]

];

    const previousValues = [];

    try {

        writes.forEach(([key]) => {

            previousValues.push([

                key,

                localStorage.getItem(key)

            ]);

        });

        writes.forEach(([key,value]) => {

            localStorage.setItem(key,value);

        });

    } catch {

        let rollbackFailed = false;

        previousValues.forEach(([key,value]) => {

            try {

                if (value === null) {

                    localStorage.removeItem(key);

                } else {

                    localStorage.setItem(key,value);

                }

            } catch {

                rollbackFailed = true;

            }

        });

        setStatus(

            rollbackFailed

                ? "Save failed. Some preferences may have changed."

                : "Unable to save settings.",

            "error"

        );

        notify(

            "Storage Error",

            "Unable to save all preferences. Please reload and check your settings.",

            "error"

        );

        return false;

    }

    baseline = JSON.stringify(getFormSettings());

    dirty = false;

    setStatus(

        "✓ Settings saved successfully at " +

        new Date().toLocaleString()

    );

    renderStorage();

    if (showPopup) {

        notify(

            "Settings Saved",

            "Your system preferences have been updated successfully."

        );

    }

    return true;

}

// RESTORE DEFAULT SETTINGS

async function restoreDefaults() {

    if (!getSession()) return;

    const confirmed = await confirmAction(

        "Restore Default Settings?",

        "This will reset system preferences without deleting accounts or cultivation records.",

        "Restore Defaults"

    );

    if (!confirmed || !getSession()) return;

    applySettings(defaultSettings());

    checkChanges();

    if (saveSettings(false)) {

        notify(

            "Default Settings Restored",

            "System preferences have been reset. Your saved records remain unchanged."

        );

    }

}

// DISCARD UNSAVED CHANGES

async function discardChanges() {

    if (!dirty) {

        notify(

            "No Unsaved Changes",

            "Your current settings are already saved.",

            "info"

        );

        return;

    }

    const confirmed = await confirmAction(

        "Discard Changes?",

        "Unsaved preferences will be replaced by the last saved settings.",

        "Discard Changes"

    );

    if (!confirmed) return;

    loadSettings();

}

// STORAGE SIZE HELPERS

function formatSize(bytes) {

    if (bytes < 1024) {

        return bytes + " B";

    }

    if (bytes < 1024 * 1024) {

        return (bytes / 1024).toFixed(2) + " KB";

    }

    return (

        bytes / (1024 * 1024)

    ).toFixed(2) + " MB";

}

function storageCategory(key) {

    if (

        key === "sunflowerUsers" ||

        key === "sunflowerCurrentUser" ||

        key.startsWith("sunflowerPictureUID_") ||

        /profile|avatar|account/i.test(key)

    ) {

        return "Account & Profile Data";

    }

    if (

        key === SETTINGS_KEY ||

        key === NOTIFICATION_KEY ||

        key === CHAT_KEY ||

        key === BACKUP_KEY

    ) {

        return "System Preferences";

    }

    if (key === "sunflowerChatHistory") {

        return "Chat Conversations";

    }

    if (

        key === "sunflowerNotifications" ||

        key === "sunflowerReminders" ||

        key === "sunflowerProcessedNotifications"

    ) {

        return "Notifications & Reminders";

    }

    if (cultivationKeys.includes(key)) {

        return "Cultivation Records";

    }

    return "Other System Data";

}
function collectStorage() {

    const accountStorage =
        window.SunflowerAccountStorage;

    if (!getSession()) {
        throw new Error("Invalid account session.");
    }

    const groups = {};

    let totalBytes = 0;
    let totalKeys = 0;

    const supportedKeys =
        accountStorage.getSupportedKeys();

    supportedKeys.forEach(key => {

        const value = accountStorage.getItem(key);

        if (value === null) return;

        const scopedKey =
            accountStorage.getScopedKey(key);

        const bytes =
            (scopedKey.length + value.length) * 2;

        const category = storageCategory(key);

        if (!groups[category]) {

            groups[category] = {
                keys: 0,
                bytes: 0
            };
        }

        groups[category].keys++;

        groups[category].bytes += bytes;

        totalKeys++;

        totalBytes += bytes;

    });

    const totalRecords = activityKeys.reduce(

        (sum,key) =>
            sum + readArray(key).length,

        0
    );

    return {
        groups,
        totalBytes,
        totalKeys,
        totalRecords
    };
}

function element(tag,className,text) {

    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined) {

        node.textContent = text;

    }

    return node;

}

// RENDER STORAGE OVERVIEW

function renderStorage() {

    let data;

    try {

        data = collectStorage();

    } catch {

        get("storageStat").textContent =

            "Unavailable";

        return;

    }

    get("storageStat").textContent =

        formatSize(data.totalBytes);

    get("dataSize").textContent =

        formatSize(data.totalBytes);

    get("storageKeys").textContent =

        data.totalKeys;

    get("storedRecords").textContent =

        data.totalRecords;

    const chart = get("storageChart");

    const table = get("storageTable");

    chart.replaceChildren();

    table.replaceChildren();

    const entries = Object.entries(data.groups)

        .sort((a,b) => b[1].bytes - a[1].bytes);

    if (!entries.length) {

        chart.appendChild(element(

            "p",

            "small",

            "No account data available."

        ));

    }

    entries.forEach(([name,group]) => {

        const percentage = data.totalBytes

            ? group.bytes / data.totalBytes * 100

            : 0;

        const row = element(

            "div",

            "storage-row"

        );

        const label = element(

            "div",

            "storage-label"

        );

        label.append(

            element("span","",name),

            element(

                "strong",

                "",

                formatSize(group.bytes) +

                " (" + percentage.toFixed(1) + "%)"

            )

        );

        const track = element(

            "div",

            "storage-track"

        );

        const fill = element(

            "div",

            "storage-fill"

        );

        fill.style.width = percentage + "%";

        track.appendChild(fill);

        row.append(label,track);

        chart.appendChild(row);

        const tableRow = element("tr");

        tableRow.append(

            element("td","",name),

            element("td","",group.keys),

            element(

                "td",

                "",

                formatSize(group.bytes)

            )

        );

        table.appendChild(tableRow);

    });

    get("wateringScheduleCount").textContent =

        readArray("sunflowerWateringSchedules")

            .filter(item => item && !item.completed)

            .length;

    get("maintenanceTaskCount").textContent =

        readArray("sunflowerMaintenanceTasks")

            .filter(item => item && !item.completed)

            .length;

    get("chatMessageCount").textContent =

        readArray("sunflowerChatHistory").length;

    const lastBackup = readStorage(

        BACKUP_KEY,

        null

    );

    const backupDate = new Date(lastBackup);

    get("lastBackup").textContent =

        lastBackup &&

        Number.isFinite(backupDate.getTime())

            ? "Last backup requested: " +

                backupDate.toLocaleString()

            : "No backup download recorded.";

}

// DOWNLOAD HELPER
async function clearMyAccountData() {

    const account = getSession();

    if (!account) return;

    const email = get("clearAccountEmail")
        .value.trim().toLowerCase();

    if (email !== account.email.toLowerCase()) {

        notify(
            "Confirmation Required",
            "Please enter your registered email correctly.",
            "warning"
        );

        return;
    }

    const confirmed = await confirmAction(

        "Permanently Clear Account Data?",

        "All supported records and preferences belonging to your account will be deleted. This action cannot be undone.",

        "Permanently Delete"
    );

    if (!confirmed) return;

    const currentAccount = getSession();

    if (
        !currentAccount ||
        currentAccount.email !== account.email
    ) {
        return;
    }

    const button = get("clearAccountData");

    button.disabled = true;

    try {

        const accountStorage =
            window.SunflowerAccountStorage;

        const engine =
            window.SunflowerNotificationEngine;

        if (engine && typeof engine.stop === "function") {
            engine.stop();
        }

        accountStorage.clearAccountData({

            confirmed: true,

            email: currentAccount.email,

            keys: accountStorage.getSupportedKeys()

        });

        localStorage.removeItem(BACKUP_KEY);

        get("clearAccountEmail").value = "";

        loadSettings();

        renderStorage();

        notify(

            "Account Data Cleared",

            "Your supported account records and preferences have been removed.",

            "success"
        );

    } catch (error) {

        console.error(error);

        notify(

            "Data Deletion Error",

            "Unable to complete data deletion. Refresh the page and check your remaining records.",

            "error"
        );

    } finally {

        button.disabled = false;

    }
}

get("clearAccountData").addEventListener(
    "click",
    clearMyAccountData
);
// DOWNLOAD Account Data Backup
async function downloadBackup() {

    const account = getSession();

    if (!account) return;

    if (dirty) {

        notify(
            "Unsaved Settings",
            "Please save or discard your changes before exporting.",
            "warning"
        );

        return;
    }

    const confirmed = await confirmAction(

        "Download Account Backup?",

        "This backup contains your account records, preferences and chat history. Keep the exported file private.",

        "Download Backup"
    );

    if (!confirmed) return;

    const currentAccount = getSession();

    if (
        !currentAccount ||
        currentAccount.email !== account.email ||
        dirty
    ) {
        return;
    }

    try {

        const accountStorage =
            window.SunflowerAccountStorage;

        accountStorage.downloadBackup();

try {

    localStorage.setItem(
        BACKUP_KEY,
        JSON.stringify(
            new Date().toISOString()
        )
    );

} catch (error) {

    console.warn(
        "Unable to save backup timestamp.",
        error
    );
}
        renderStorage();

        notify(
            "Backup Download Requested",
            "Your account backup has been prepared."
        );

    } catch (error) {

        console.error(error);

        notify(
            "Backup Error",
            "Unable to download your account backup.",
            "error"
        );

    }

}
function dateFilename() {

    return new Date().toISOString().slice(0, 10);

}

function downloadFile(content, filename, type) {

    const blob = new Blob([content], { type });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);

}
async function restoreAccountBackup() {

    const account = getSession();

    if (!account) return;

    if (dirty) {

        notify(
            "Unsaved Settings",
            "Save or discard your changes before restoring.",
            "warning"
        );

        return;

    }

    const input = get("restoreFile");
    const file = input.files[0];
    const button = get("restoreBackup");

    if (!file) {

        notify(
            "Backup Required",
            "Please select a JSON backup file.",
            "warning"
        );

        return;

    }

    if (
        !file.name.toLowerCase().endsWith(".json") ||
        file.size > 20 * 1024 * 1024
    ) {

        notify(
            "Invalid Backup",
            "Select a JSON backup smaller than 20 MB.",
            "warning"
        );

        return;

    }

    button.disabled = true;

    let restored = false;

    try {

        const backup = JSON.parse(await file.text());

        const accountStorage =
            window.SunflowerAccountStorage;

        const entries =
            accountStorage.validateAccountBackup(backup);

        const confirmed = await confirmAction(

            "Restore Account Backup?",

            "This will replace " + entries.length +
            " matching storage groups in your current account. " +
            "Close other system tabs before continuing.",

            "Restore Data"

        );

        if (!confirmed) return;

        const currentAccount = getSession();

        if (
            !currentAccount ||
            currentAccount.email !== account.email ||
            dirty
        ) {

            return;

        }

        const result = accountStorage.restoreAccountData(

            backup,

            { confirmed: true }

        );

        restored = true;

        input.value = "";

        loadSettings();

        renderStorage();

        notify(

            "Backup Restored",

            result.restored +
            " storage groups restored successfully."

        );

    } catch (error) {

        notify(

            restored
                ? "Refresh Required"
                : "Restore Error",

            restored
                ? "Data was restored. Reload the page to refresh the display."
                : error.message || "Unable to restore backup.",

            restored ? "warning" : "error"

        );

    } finally {

        button.disabled = false;

    }

}

get("restoreBackup").addEventListener(

    "click",

    restoreAccountBackup

);
// DOWNLOAD STORAGE SUMMARY

function downloadStorageSummary() {

    if (!getSession()) return;

    try {

        const data = collectStorage();

        const lines = [

            "SMART SUNFLOWER CARE SYSTEM",

            "LOCAL STORAGE SUMMARY",

            "====================================",

            "",

            "Generated: " +

                new Date().toLocaleString(),

            "",

            "Account Storage Keys: " +

                data.totalKeys,

            "Saved activity records: " +

                data.totalRecords,

            "Estimated Account Data Size: " +

                formatSize(data.totalBytes),

            "",

            "Account Storage Distribution",

            ""

        ];

        Object.entries(data.groups).forEach(

            ([name,group]) => {

                lines.push(

                    name + ": " +

                    group.keys + " keys | " +

                    formatSize(group.bytes)

                );

            }

        );

        lines.push(

            "",

            "Storage values are approximate.",

            "This summary does not contain account",

            "passwords or individual record contents.",

            "Data is stored in the current browser."

        );

        downloadFile(

            lines.join("\n"),

            "sunflower-storage-summary-" +

                dateFilename() + ".txt",

            "text/plain;charset=utf-8"

        );

    } catch {

        notify(

            "Export Error",

            "Unable to prepare the storage summary.",

            "error"

        );

    }

}

// EVENT LISTENERS

const preferenceInputs = [

    "username",

    "temperature",

    "notifications",

    "reminders",

    "chatContext",

    ...Object.values(categories)

];

preferenceInputs.forEach(id => {

    get(id).addEventListener(

        "input",

        checkChanges

    );

    get(id).addEventListener(

        "change",

        checkChanges

    );

});

get("enableAllAlerts").addEventListener(

    "click",

    function() {

        Object.values(categories).forEach(id => {

            get(id).checked = true;

        });

        checkChanges();

    }

);

get("disableAllAlerts").addEventListener(

    "click",

    function() {

        Object.values(categories).forEach(id => {

            get(id).checked = false;

        });

        checkChanges();

    }

);

get("saveButton").addEventListener(

    "click",

    () => saveSettings()

);

get("heroSave").addEventListener(

    "click",

    () => saveSettings()

);

get("resetButton").addEventListener(

    "click",

    restoreDefaults

);

get("heroReset").addEventListener(

    "click",

    restoreDefaults

);

get("discardButton").addEventListener(

    "click",

    discardChanges

);

get("refreshStorage").addEventListener(

    "click",

    function() {

        if (!getSession()) return;

        renderStorage();

        notify(

            "Storage Overview Updated",

            "The estimated local storage statistics have been refreshed."

        );

    }

);

get("downloadBackup").addEventListener(

    "click",

    downloadBackup

);

get("downloadSummary").addEventListener(

    "click",

    downloadStorageSummary

);

window.addEventListener(

    "beforeunload",

    function(event) {

        if (!dirty) return;

        event.preventDefault();

        event.returnValue = "";

    }

);

window.addEventListener("storage",event => {

    if (!getSession()) return;

    renderAccount();

    renderStorage();

    if (

        event.key === null ||

        event.key === SETTINGS_KEY ||

        event.key === NOTIFICATION_KEY ||

        event.key === CHAT_KEY

    ) {

        if (!dirty) {

            loadSettings();

        } else {

            setStatus(

                "Settings changed in another tab. Saving here may overwrite those preferences.",

                "unsaved"

            );

        }

    }

});

document.addEventListener(

    "visibilitychange",

    function() {

        if (!document.hidden && getSession()) {

            renderAccount();

            renderStorage();

            if (!dirty) {

                loadSettings();

            }

        }

    }

);
// AUTOMATIC ACCOUNT DATA REFRESH

function refreshAccountData() {

    if (document.hidden) return;

    if (!getSession()) return;

    renderAccount();

    renderStorage();
}

window.addEventListener(
    "sunflowerAccountDataUpdated",
    refreshAccountData
);

window.addEventListener(
    "sunflowerAccountSessionUpdated",
    refreshAccountData
);

window.addEventListener(
    "pageshow",
    refreshAccountData
);

setInterval(
    refreshAccountData,
    3000
);
// INITIALIZE SETTINGS PAGE

renderAccount();

loadSettings();

renderStorage();

})();

