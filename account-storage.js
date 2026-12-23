(function () {

    "use strict";

    if (window.SunflowerAccountStorage) return;

    const USERS_KEY = "sunflowerUsers";
    const SESSION_KEY = "sunflowerCurrentUser";

    const PREFIX = "sunflowerAccount:";

    const nativeGet = Storage.prototype.getItem;
    const nativeSet = Storage.prototype.setItem;
    const nativeRemove = Storage.prototype.removeItem;

    const storage = window.localStorage;

    /* ========================================
       ACCOUNT DATA CONFIGURATION
    ======================================== */

    const ACCOUNT_KEYS = new Set([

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

        "sunflowerSelectedSeed",

        "sunflowerPlantingPlans",

        "sunflowerActivePlantingPlanId",

        "sunflowerSoilHistory",

        "sunflowerFertilizerHistory",

        "sunflowerWeatherHistory",

        "sunflowerActiveWeatherAssessmentId",

        "sunflowerHarvestHistory",

        "sunflowerYieldHistory",

        "sunflowerSeedInventory",

        "sunflowerNotifications",

        "sunflowerProcessedNotifications",

        "sunflowerReminders",

        "sunflowerNotificationSettings",

        "sunflowerChatHistory",

        "sunflowerSettings"

    ]);

    /* ========================================
       GENERAL UTILITIES
    ======================================== */

    function normalizeEmail(email) {

        return String(email || "")
            .trim()
            .toLowerCase();

    }

    function parseJSON(value, fallback) {

        try {

            return value === null
                ? fallback
                : JSON.parse(value);

        } catch {

            return fallback;

        }

    }

    function readGlobal(key, fallback) {

        return parseJSON(

            nativeGet.call(storage, key),

            fallback

        );

    }

    /* ========================================
       ACCOUNT VALIDATION
    ======================================== */

    function getRegisteredAccount() {

        const session = readGlobal(
            SESSION_KEY,
            null
        );

        const users = readGlobal(
            USERS_KEY,
            []
        );

        if (
            !session ||
            !session.email ||
            !Array.isArray(users)
        ) {

            return null;

        }

        const email = normalizeEmail(
            session.email
        );

        return users.find(account =>

    account &&

    normalizeEmail(account.email) === email &&

    account.status !== "inactive"

) || null;
    }

    const initialAccount = getRegisteredAccount();

    const activeEmail = initialAccount
        ? normalizeEmail(initialAccount.email)
        : "";
const initialLoginAt =
    readGlobal(SESSION_KEY, null)?.loginAt || "";
    const initialPassword = initialAccount
        ? initialAccount.password
        : null;

    const initialPasswordUpdatedAt = initialAccount
        ? initialAccount.passwordUpdatedAt || ""
        : "";

    /* ========================================
       SESSION MANAGEMENT
    ======================================== */

    function getCurrentAccount() {

        const account = getRegisteredAccount();

        if (!account || !activeEmail) {

            return null;

        }

        if (

            normalizeEmail(account.email) !== activeEmail ||

            (readGlobal(SESSION_KEY, null)?.loginAt || "")
    !== initialLoginAt ||

account.password !== initialPassword ||

(account.passwordUpdatedAt || "") !==
    initialPasswordUpdatedAt

        ) {

            return null;

        }

        return {

            name: account.name || "User",

            email: normalizeEmail(account.email),

            role: account.role === "admin"
                ? "admin"
                : "user"

        };

    }

    function hasValidSession() {

        return Boolean(getCurrentAccount());

    }

    function requireAccount() {

        const account = getCurrentAccount();

        if (!account) {

            throw new Error(

                "Account session is unavailable or has changed."

            );

        }

        return account;

    }

    /* ========================================
       ACCOUNT STORAGE KEY
    ======================================== */

    function isAccountKey(key) {

        return ACCOUNT_KEYS.has(String(key));

    }

    function getAccountPrefix(email) {

        return PREFIX +

            encodeURIComponent(
                normalizeEmail(email)
            ) +

            ":";

    }

    function getScopedKey(key) {

        const account = requireAccount();

        return getAccountPrefix(account.email) +
            String(key);

    }

    /* ========================================
       ACCOUNT STORAGE OPERATIONS
    ======================================== */

    function getItem(key) {

        key = String(key);

        if (!isAccountKey(key)) {

            return nativeGet.call(storage, key);

        }

        if (!hasValidSession()) {

            return null;

        }

        return nativeGet.call(

            storage,

            getScopedKey(key)

        );

    }

    function setItem(key, value) {

        key = String(key);

        if (!isAccountKey(key)) {

            nativeSet.call(storage, key, value);

            return;

        }

        const scopedKey = getScopedKey(key);
const protectedHistoryKeys = [

    "sunflowerPlantingPlans",
    "sunflowerSoilHistory",
    "sunflowerFertilizerHistory",
    "sunflowerWateringAssessments",
    "sunflowerWateringHistory",
    "sunflowerWateringSchedules",
    "sunflowerMaintenanceTasks",
    "sunflowerHarvestHistory",
    "sunflowerYieldHistory",
    "sunflowerSeedInventory"

];

if (protectedHistoryKeys.includes(key)) {

    const previousValue = nativeGet.call(
        storage,
        scopedKey
    );

    if (previousValue !== null) {

        let previousData;

        try {

            previousData = JSON.parse(previousValue);

        } catch {

            throw new Error(
                "Existing storage data is corrupted. Overwrite blocked."
            );

        }

        if (!Array.isArray(previousData)) {

            throw new Error(
                "Invalid existing storage format. Overwrite blocked."
            );

        }

    }

    let incomingData;

    try {

        incomingData = JSON.parse(String(value));

    } catch {

        throw new Error(
            "Invalid storage data."
        );

    }

    if (!Array.isArray(incomingData)) {

        throw new Error(
            "Invalid storage format."
        );

    }

}
        nativeSet.call(

            storage,

            scopedKey,

            String(value)

        );

    }

    function removeItem(key) {

        key = String(key);

        if (!isAccountKey(key)) {

            nativeRemove.call(storage, key);

            return;

        }

        nativeRemove.call(

            storage,

            getScopedKey(key)

        );

    }

    /* ========================================
       JSON DATA MANAGEMENT
    ======================================== */

    function read(key, fallback = null) {

        return parseJSON(

            getItem(key),

            fallback

        );

    }

    function write(key, value) {

        setItem(

            key,

            JSON.stringify(value)

        );

        return true;

    }

    function readArray(key) {

        const data = read(key, []);

        return Array.isArray(data)
            ? data
            : [];

    }

    function readObject(key) {

        const data = read(key, {});

        return data &&
            typeof data === "object" &&
            !Array.isArray(data)

            ? data

            : {};

    }

    /* ========================================
       ACCOUNT DATA STATISTICS
    ======================================== */

    function getStatistics() {

        const account = requireAccount();

        const categories = {};

        let totalRecords = 0;

        let usedKeys = 0;

        ACCOUNT_KEYS.forEach(key => {

            const raw = getItem(key);

            if (raw === null) return;

            usedKeys++;

            const data = parseJSON(raw, null);

            if (Array.isArray(data)) {

                categories[key] = data.length;

                totalRecords += data.length;

            }

        });

        return {

            email: account.email,

            role: account.role,

            totalRecords,

            usedKeys,

            supportedKeys: ACCOUNT_KEYS.size,

            categories

        };

    }

    /* ========================================
       LEGACY DATA DETECTION
    ======================================== */

    function getLegacyDataSummary() {

        const categories = [];

        let totalRecords = 0;

        ACCOUNT_KEYS.forEach(key => {

            const raw = nativeGet.call(
                storage,
                key
            );

            if (raw === null) return;

            const data = parseJSON(raw, null);

            const count = Array.isArray(data)
                ? data.length
                : null;

            if (count !== null) {

                totalRecords += count;

            }

            categories.push({

                key,

                records: count

            });

        });

        return {

            available: categories.length > 0,

            totalRecords,

            totalKeys: categories.length,

            categories

        };

    }

    /* ========================================
       LEGACY DATA IMPORT

       Import is never performed automatically.
       Original data remains untouched.
    ======================================== */

    function importLegacyData(options = {}) {

        const account = requireAccount();

        if (options.confirmed !== true) {

            throw new Error(

                "Explicit confirmation is required."

            );

        }

        if (account.role !== "admin") {

            throw new Error(

                "Only an administrator can initiate legacy data import."

            );

        }

        const selectedKeys = Array.isArray(options.keys)

            ? options.keys.filter(isAccountKey)

            : [...ACCOUNT_KEYS];

        const imported = [];

        const skipped = [];

        const missing = [];

        const failed = [];

        selectedKeys.forEach(key => {

            const original = nativeGet.call(
                storage,
                key
            );

            if (original === null) {

                missing.push(key);

                return;

            }

            const destination = getScopedKey(key);

            const existing = nativeGet.call(

                storage,

                destination

            );

            if (existing !== null) {

                skipped.push(key);

                return;

            }

            try {

                nativeSet.call(

                    storage,

                    destination,

                    original

                );

                imported.push(key);

            } catch {

                failed.push(key);

            }

        });

        window.dispatchEvent(

            new CustomEvent(

                "sunflowerAccountDataUpdated",

                {

                    detail: {

                        action: "legacy-import",

                        email: account.email,

                        imported: imported.length

                    }

                }

            )

        );

        return {

            email: account.email,

            imported,

            skipped,

            missing,

            failed

        };

    }

    /* ========================================
       ACCOUNT DATA EXPORT
    ======================================== */

    function exportAccountData() {

        const account = requireAccount();

        const records = {};

        ACCOUNT_KEYS.forEach(key => {

            const raw = getItem(key);

            if (raw !== null) {

                records[key] = raw;

            }

        });

        return {

            system: "Smart Sunflower Care System",

            version: "1.0.0",

            account: {

                name: account.name,

                email: account.email

            },

            exportedAt: new Date().toISOString(),

            records

        };

    }

    /* ========================================
       DOWNLOAD ACCOUNT BACKUP
    ======================================== */
function validateAccountBackup(backup) {

    const account = requireAccount();

    if (
        !backup ||
        backup.system !== "Smart Sunflower Care System" ||
        backup.version !== "1.0.0" ||
        !backup.records ||
        typeof backup.records !== "object" ||
        Array.isArray(backup.records)
    ) {

        throw new Error("Invalid or unsupported backup file.");

    }

    if (
        normalizeEmail(backup.account?.email) !== account.email
    ) {

        throw new Error("This backup belongs to another account.");

    }

    const entries = Object.entries(backup.records);

    if (!entries.length) {

        throw new Error("The backup contains no records.");

    }

    const referenceKeys = [

        "sunflowerSelectedSeed",
        "sunflowerActivePlantingPlanId",
        "sunflowerActiveWeatherAssessmentId"

    ];

    entries.forEach(([key, value]) => {

        if (
            !ACCOUNT_KEYS.has(key) ||
            typeof value !== "string"
        ) {

            throw new Error("Unsupported backup record: " + key);

        }

        if (referenceKeys.includes(key)) return;

        const parsed = JSON.parse(value);

        if (
            key === "sunflowerSettings" ||
            key === "sunflowerNotificationSettings"
        ) {

            if (
                !parsed ||
                typeof parsed !== "object" ||
                Array.isArray(parsed)
            ) {

                throw new Error("Invalid settings format.");

            }

        } else if (key === "sunflowerProcessedNotifications") {

            if (!parsed || typeof parsed !== "object") {

                throw new Error("Invalid notification data.");

            }

        } else if (!Array.isArray(parsed)) {

            throw new Error("Invalid record format: " + key);

        }

    });

    return entries;

}

function restoreAccountData(backup, options = {}) {

    if (options.confirmed !== true) {

        throw new Error("Restore confirmation is required.");

    }

    const account = requireAccount();

    const entries = validateAccountBackup(backup);

    const previousValues = entries.map(([key]) => {

        const scopedKey = getScopedKey(key);

        return [
            scopedKey,
            nativeGet.call(storage, scopedKey)
        ];

    });

    const applied = [];

    try {

        entries.forEach(([key, value], index) => {

            nativeSet.call(
                storage,
                previousValues[index][0],
                value
            );

            applied.push(previousValues[index]);

        });

    } catch {

        let rollbackFailed = false;

        applied.reverse().forEach(([key, value]) => {

            try {

                if (value === null) {

                    nativeRemove.call(storage, key);

                } else {

                    nativeSet.call(storage, key, value);

                }

            } catch {

                rollbackFailed = true;

            }

        });

        throw new Error(
            rollbackFailed
                ? "Restore failed. Check your remaining records."
                : "Restore failed. Previous data was preserved."
        );

    }

    window.dispatchEvent(

        new CustomEvent("sunflowerAccountDataUpdated", {

            detail: {

                action: "restore",
                email: account.email,
                restored: entries.length

            }

        })

    );

    return {

        restored: entries.length

    };

}
    function downloadBackup() {

        const backup = exportAccountData();

        const blob = new Blob(

            [JSON.stringify(backup, null, 2)],

            {

                type: "application/json"

            }

        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =

            "sunflower-account-backup-" +

            new Date().toISOString().slice(0, 10) +

            ".json";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

    }

    /* ========================================
       CLEAR SELECTED ACCOUNT DATA
    ======================================== */

    function clearAccountData(options = {}) {

        const account = requireAccount();

        if (

            options.confirmed !== true ||

            normalizeEmail(options.email) !== account.email

        ) {

            throw new Error(

                "Account confirmation is required."

            );

        }

        const selectedKeys = Array.isArray(options.keys)

            ? options.keys.filter(isAccountKey)

            : [...ACCOUNT_KEYS];

        const removed = [];

        selectedKeys.forEach(key => {

            const scopedKey = getScopedKey(key);

            if (

                nativeGet.call(
                    storage,
                    scopedKey
                ) !== null

            ) {

                nativeRemove.call(

                    storage,

                    scopedKey

                );

                removed.push(key);

            }

        });

        window.dispatchEvent(

            new CustomEvent(

                "sunflowerAccountDataUpdated",

                {

                    detail: {

                        action: "clear",

                        email: account.email,

                        removed: removed.length

                    }

                }

            )

        );

        return removed;

    }

    /* ========================================
       LOCAL STORAGE COMPATIBILITY LAYER

       Existing modules can continue using
       localStorage.getItem(), setItem()
       and removeItem() for supported keys.
    ======================================== */

    Storage.prototype.getItem = function (key) {

        if (

            this === storage &&

            isAccountKey(key)

        ) {

            return getItem(key);

        }

        return nativeGet.call(this, key);

    };

    Storage.prototype.setItem = function (key, value) {

        if (

            this === storage &&

            isAccountKey(key)

        ) {

            setItem(key, value);

            return;

        }

        return nativeSet.call(this, key, value);

    };

    Storage.prototype.removeItem = function (key) {

        if (

            this === storage &&

            isAccountKey(key)

        ) {

            removeItem(key);

            return;

        }

        return nativeRemove.call(this, key);

    };

    /* ========================================
       CROSS-TAB DATA SYNCHRONIZATION
    ======================================== */

    window.addEventListener(

        "storage",

        function (event) {

            if (event.storageArea !== storage) return;

            if (

                event.key === SESSION_KEY ||

                event.key === USERS_KEY ||

                event.key === null

            ) {

                window.dispatchEvent(

                    new CustomEvent(

                        "sunflowerAccountSessionUpdated",

                        {

                            detail: {

                                valid: hasValidSession()

                            }

                        }

                    )

                );

                return;

            }

            if (!activeEmail || !hasValidSession()) {

                return;

            }

            const prefix = getAccountPrefix(activeEmail);

            if (

                typeof event.key !== "string" ||

                !event.key.startsWith(prefix)

            ) {

                return;

            }

            const originalKey = event.key.slice(

                prefix.length

            );

            if (!isAccountKey(originalKey)) return;

            /*
                Existing module listeners receive
                the original logical storage key.
            */

            window.dispatchEvent(

                new StorageEvent("storage", {

                    key: originalKey,

                    oldValue: event.oldValue,

                    newValue: event.newValue,

                    storageArea: storage,

                    url: event.url

                })

            );

            window.dispatchEvent(

                new CustomEvent(

                    "sunflowerAccountDataUpdated",

                    {

                        detail: {

                            action: "storage-update",

                            key: originalKey,

                            email: activeEmail

                        }

                    }

                )

            );

        }

    );

    /* ========================================
       PUBLIC ACCOUNT STORAGE API
    ======================================== */

    window.SunflowerAccountStorage = Object.freeze({

        version: "1.0.0",

        getCurrentAccount,

        hasValidSession,

        isAccountKey,

        getScopedKey,

        getItem,

        setItem,

        removeItem,

        read,

        write,

        readArray,

        readObject,

        getStatistics,

        getLegacyDataSummary,

        importLegacyData,

        exportAccountData,

validateAccountBackup,

restoreAccountData,

        downloadBackup,

        clearAccountData,

        getSupportedKeys: function () {

            return [...ACCOUNT_KEYS];

        }

    });

    /* ========================================
       INITIALIZATION
    ======================================== */

    console.info(

        "Sunflower Account Storage v1.0.0 initialized."

    );

    console.info(

        "Supported account storage keys:",

        ACCOUNT_KEYS.size

    );

    console.info(

        "Valid account session:",

        hasValidSession()

    );

})();