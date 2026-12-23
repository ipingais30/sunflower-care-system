(function () {

    "use strict";

    if (window.SunflowerNotificationEngine) return;

    const KEYS = {
        notifications: "sunflowerNotifications",
        processed: "sunflowerProcessedNotifications",
        settings: "sunflowerSettings",
        preferences: "sunflowerNotificationSettings",
        plans: "sunflowerPlantingPlans",
        reminders: "sunflowerReminders",
        watering: "sunflowerWateringSchedules",
        maintenance: "sunflowerMaintenanceTasks",
        users: "sunflowerUsers",
        session: "sunflowerCurrentUser"
    };

    const MODULES = [
        {
            key: "sunflowerSunlightHistory",
            category: "sunlight",
            name: "Smart Sunlight Advisor",
            page: "sunlight.html"
        },
        {
            key: "sunflowerDiseaseHistory",
            category: "disease",
            name: "Smart Pest & Disease Control",
            page: "pest-disease.html"
        },
        {
            key: "sunflowerSoilHistory",
            category: "soil",
            name: "Smart Soil Assessment",
            page: "fertilizer-soil.html"
        },
        {
            key: "sunflowerFertilizerHistory",
            category: "fertilizer",
            name: "Smart Fertilizer Calculator",
            page: "fertilizer-soil.html"
        },
        {
            key: "sunflowerWeatherHistory",
            category: "weather",
            name: "Live Weather & Risk Advisory",
            page: "weather.html"
        },
        {
            key: "sunflowerHarvestHistory",
            category: "harvest",
            name: "Smart Harvest & Seed Collection",
            page: "harvest.html"
        },
        {
            key: "sunflowerWateringAssessments",
            category: "maintenance",
            name: "Watering & Maintenance",
            page: "watering.html"
        }
    ];

    let running = false;
    let timer = null;
    let lastSync = null;
    let scheduledSync = null;
    let lastError = "";
    let lastReminderSync = null;
    let currentSync = null;

    /* ========================================
       STORAGE UTILITIES
    ======================================== */

    function readStorage(key, fallback) {

        try {

            const raw = localStorage.getItem(key);

            return raw === null
                ? fallback
                : JSON.parse(raw);

        } catch (error) {

            console.warn(
                "Notification Engine: Unable to read",
                key,
                error
            );

            return fallback;

        }

    }

    function readArray(key) {

        const data = readStorage(key, []);

        return Array.isArray(data)
            ? data
            : [];

    }

    function readRecords(key) {

        return readArray(key).filter(function (item) {

            return item &&
                typeof item === "object" &&
                !Array.isArray(item);

        });

    }

    function readObject(key) {

        const data = readStorage(key, {});

        return data &&
            typeof data === "object" &&
            !Array.isArray(data)

                ? data

                : {};

    }

    function writeStorage(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error(
                "Notification Engine: Storage error",
                key,
                error
            );

            lastError =
                "Unable to save " + key;

            return false;

        }

    }

    /* ========================================
       GENERAL UTILITIES
    ======================================== */

    function text(value, fallback = "") {

        if (
            value === null ||
            value === undefined
        ) {

            return fallback;

        }

        return String(value).trim() || fallback;

    }

    function normalize(value) {

        return text(value).toLowerCase();

    }

    function validNumber(value) {

        return value !== null &&
            value !== undefined &&
            value !== "" &&
            Number.isFinite(Number(value));

    }

    function uniqueId() {

        if (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        ) {

            return crypto.randomUUID();

        }

        return Date.now().toString() +
            Math.random().toString(36).slice(2, 12);

    }

    function timestamp(value) {

        if (!value) return NaN;

        return new Date(value).getTime();

    }

    function formatDate(value) {

        const time = timestamp(value);

        return Number.isFinite(time)

            ? new Date(time).toLocaleString("en-MY")

            : "Date unavailable";

    }

    function normalizePriority(value) {

        const priority = normalize(value);

        if (
            priority.includes("high") ||
            priority.includes("urgent") ||
            priority.includes("critical")
        ) {

            return "high";

        }

        if (
            priority.includes("medium") ||
            priority.includes("moderate")
        ) {

            return "medium";

        }

        if (priority.includes("low")) {

            return "low";

        }

        return "medium";

    }

    function normalizeRepeat(value) {

        const repeat = normalize(value);

        if (repeat === "daily") {

            return "daily";

        }

        if (repeat === "weekly") {

            return "weekly";

        }

        return "none";

    }

    function hasValidSession() {

    const accountStorage =
        window.SunflowerAccountStorage;

    if (
        !accountStorage ||
        typeof accountStorage.hasValidSession !== "function" ||
        !accountStorage.hasValidSession()
    ) {

        return false;

    }

    const session = readObject(
        KEYS.session
    );

    const email = normalize(
        session.email
    );

    if (!email) return false;

    return readRecords(KEYS.users)
        .some(function (user) {

            return normalize(user.email) === email &&
                user.status !== "inactive";

        });

}
    /* ========================================
       SYSTEM PREFERENCES
    ======================================== */

    function masterEnabled() {

        return readObject(KEYS.settings)
            .notifications !== false;

    }

    function remindersEnabled() {

        return readObject(KEYS.settings)
            .reminders !== false;

    }

    function getPreferences() {

        const global = readObject(
            KEYS.settings
        );

        const saved = readObject(
            KEYS.preferences
        );

        const globalPreferences =
            global.modulePreferences &&
            typeof global.modulePreferences === "object"

                ? global.modulePreferences

                : {};

        const preferences = {};

        MODULES.forEach(function (module) {

            const category = module.category;

            if (
                typeof globalPreferences[category]
                    === "boolean"
            ) {

                preferences[category] =
                    globalPreferences[category];

            } else {

                preferences[category] =
                    saved[category] !== false;

            }

        });

        return preferences;

    }

    function categoryEnabled(category) {

        return masterEnabled() &&
            getPreferences()[category] !== false;

    }

    function reminderCategoryEnabled(category) {

        if (!remindersEnabled()) {

            return false;

        }

        const preferences = getPreferences();

        return preferences[
            normalize(category)
        ] !== false;

    }

    /* ========================================
       PLANTING PLAN CONTEXT
    ======================================== */

    function getPlanContext(record) {

        const nested =
            record.planContext &&
            typeof record.planContext === "object"

                ? record.planContext

                : {};

        const rawId =
            record.plantingPlanId ??
            record.planId ??
            nested.id ??
            nested.planId ??
            null;

        const planId = rawId === null

            ? null

            : String(rawId);

        const plan = planId

            ? readRecords(KEYS.plans)
                .find(function (item) {

                    return String(item.id) === planId;

                })

            : null;

        return {

            planId: planId,

            planName: text(

                record.plantingPlanName ||
                record.planName ||
                nested.planName ||
                (plan && plan.planName)

            ),

            areaName: text(

                record.areaName ||
                record.batchName ||
                nested.areaName ||
                (plan && plan.areaName) ||
                record.location ||
                record.area,

                "Area not recorded"

            ),

            variety: text(

                record.variety ||
                nested.variety ||
                (plan && plan.variety)

            )

        };

    }

    /* ========================================
       DUPLICATE PREVENTION
    ======================================== */

    function stableSourceId(module, record) {

        if (
            record.id !== undefined &&
            record.id !== null &&
            String(record.id).trim() !== ""
        ) {

            return module.key +
                ":id:" +
                String(record.id);

        }

        return module.key +
            ":" +
            JSON.stringify(record);

    }

    function legacySourceId(module, record) {

        return module.key +
            ":" +
            JSON.stringify(record);

    }

    function reminderSourceId(reminder, dueAt) {

        const due = timestamp(dueAt);

        const normalizedDate =
            Number.isFinite(due)

                ? new Date(due).toISOString()

                : text(dueAt);

        return "reminder:" +
            String(reminder.id) +
            ":" +
            normalizedDate;

    }

    function linkedOccurrenceId(task, type) {

        const due = timestamp(task.dueAt);

        const normalizedDate =
            Number.isFinite(due)

                ? new Date(due).toISOString()

                : text(task.dueAt);

        return "task-reminder:" +
            type +
            ":" +
            String(task.id) +
            ":" +
            normalizedDate;

    }

    /* ========================================
       SMART RISK DETECTION
    ======================================== */

    function evaluateRecord(category, record) {

        const risk = normalize(record.risk);

        const status = normalize(record.status);

        /* SUNLIGHT ADVISOR */

        if (category === "sunlight") {

            const hours = Number(record.hours);

            if (
                risk.includes("high") ||
                (
                    validNumber(record.hours) &&
                    hours < 4
                )
            ) {

                return {

                    title:
                        "Insufficient Sunlight Warning",

                    message:
                        "Recorded direct sunlight: " +
                        text(record.hours, "Unavailable") +
                        " hours. Review sunlight exposure and planting suitability.",

                    priority: "high"

                };

            }

            if (
                risk.includes("moderate") ||
                risk.includes("medium") ||
                (
                    validNumber(record.hours) &&
                    hours < 6
                )
            ) {

                return {

                    title:
                        "Sunlight Improvement Recommended",

                    message:
                        "The saved assessment indicates that direct sunlight exposure may require improvement.",

                    priority: "medium"

                };

            }

        }

        /* PEST AND DISEASE CONTROL */

        if (category === "disease") {

            if (
                risk.includes("high") ||
                risk.includes("medium") ||
                risk.includes("moderate")
            ) {

                return {

                    title:
                        "Pest & Disease Risk Detected",

                    message:
                        "Possible condition: " +
                        text(
                            record.diagnosis,
                            "Further inspection required"
                        ) +
                        ". Review affected plants and confirm the condition before treatment.",

                    priority: risk.includes("high")

                        ? "high"

                        : "medium"

                };

            }

        }

        /* SOIL ASSESSMENT */

        if (category === "soil") {

            const score = Number(record.score);

            const high =
                status.includes("poor") ||
                (
                    validNumber(record.score) &&
                    score < 60
                );

            const medium =
                status.includes("improvement") ||
                (
                    validNumber(record.score) &&
                    score < 80
                );

            if (high || medium) {

                return {

                    title: high

                        ? "Poor Soil Suitability Warning"

                        : "Soil Improvement Recommended",

                    message:
                        "Soil suitability score: " +
                        text(record.score, "Unavailable") +
                        "%. Review soil pH, drainage and organic matter conditions.",

                    priority: high

                        ? "high"

                        : "medium"

                };

            }

        }

        /* FERTILIZER ASSISTANT */

        if (category === "fertilizer") {

            const planned =
                Number(record.plannedRate);

            const label =
                Number(record.labelRate);

            if (
                validNumber(record.plannedRate) &&
                validNumber(record.labelRate) &&
                planned > label
            ) {

                return {

                    title:
                        "Excess Fertilizer Application Warning",

                    message:
                        text(
                            record.name,
                            "Selected fertilizer"
                        ) +
                        ": planned rate of " +
                        planned +
                        " g/m² exceeds the entered label rate of " +
                        label +
                        " g/m². Review the product instructions before application.",

                    priority: "high"

                };

            }

        }

        /* WEATHER AND RISK ADVISORY */

        if (category === "weather") {

            if (
                status.includes("high") ||
                status.includes("moderate") ||
                status.includes("medium")
            ) {

                return {

                    title: status.includes("high")

                        ? "Saved High Weather Risk Assessment"

                        : "Saved Moderate Weather Risk Assessment",

                    message:
                        "Weather location: " +
                        text(
                            record.location,
                            "Unknown location"
                        ) +
                        ". Forecast valid at: " +
                        text(
                            record.weatherTime,
                            "Unavailable"
                        ) +
                        ". " +
                        text(
                            record.wateringAdvice,
                            "Review the saved weather advisory."
                        ) +
                        " Refresh the weather forecast before taking action.",

                    priority: status.includes("high")

                        ? "high"

                        : "medium"

                };

            }

        }

        /* WATERING AND MAINTENANCE */

        if (category === "maintenance") {

            if (
                risk.includes("high") ||
                risk.includes("medium") ||
                risk.includes("moderate")
            ) {

                return {

                    title:
                        "Watering Condition Advisory",

                    message: text(

                        record.advice,

                        "Review observed soil moisture and watering conditions."

                    ),

                    priority: risk.includes("high")

                        ? "high"

                        : "medium"

                };

            }

        }

        /* HARVEST AND SEED COLLECTION */

        if (category === "harvest") {

            if (status.includes("warning")) {

                return {

                    title:
                        "Harvest Quality Warning",

                    message: text(

                        record.advice,

                        "Inspect affected flower heads and separate contaminated seeds."

                    ),

                    priority: "high"

                };

            }

            if (status.includes("further inspection")) {

                return {

                    title:
                        "Harvest Inspection Required",

                    message:
                        "Review flower head maturity, seed condition and possible contamination before harvesting.",

                    priority: "medium"

                };

            }

            if (
                status === "likely ready for harvest"
            ) {

                return {

                    title:
                        "Sunflower Harvest Readiness",

                    message:
                        "The inspected flower heads may be ready for harvesting. Confirm actual seed maturity and moisture.",

                    priority: "medium"

                };

            }

        }

        return null;

    }

    /* ========================================
       CREATE ASSESSMENT NOTIFICATION
    ======================================== */

    function createNotification(module, record, result) {

        const context = getPlanContext(record);

        return {

            id: uniqueId(),

            title: result.title,

            message:
                result.message +
                " Area / location: " +
                context.areaName +
                ".",

            category: module.category,

            priority: result.priority,

            source: module.name,

            sourceId:
                stableSourceId(module, record),

            sourceRecordId:
                record.id ?? null,

            sourceModule: module.page,

            notificationType: "assessment",

            planId: context.planId,

            planName: context.planName,

            areaName: context.areaName,

            variety: context.variety,

            assessmentDate: text(

                record.createdAt ||
                record.savedAt ||
                record.date,

                "Unavailable"

            ),

            weatherRetrievedAt:
                module.category === "weather"

                    ? text(
                        record.retrievedAt ||
                        record.createdAt
                    )

                    : "",

            read: false,

            createdAt:
                new Date().toISOString()

        };

    }

    /* ========================================
       LINKED TASK MANAGEMENT
    ======================================== */

    function getTaskCollections() {

        return {

            watering: readRecords(
                KEYS.watering
            ),

            maintenance: readRecords(
                KEYS.maintenance
            )

        };

    }

    function findLinkedTask(
        reminder,
        collections
    ) {

        const reminderId = text(
            reminder.id
        );

        const sourceId = text(

            reminder.linkedTaskId ||
            reminder.sourceId

        );

        const watering =
            collections.watering.find(function (task) {

                return (

                    reminderId &&
                    text(task.reminderId) === reminderId

                ) || (

                    sourceId &&
                    text(task.id) === sourceId

                );

            });

        if (watering) {

            return {

                type: "watering",

                task: watering

            };

        }

        const maintenance =
            collections.maintenance.find(function (task) {

                return (

                    reminderId &&
                    text(task.reminderId) === reminderId

                ) || (

                    sourceId &&
                    text(task.id) === sourceId

                );

            });

        if (maintenance) {

            return {

                type: "maintenance",

                task: maintenance

            };

        }

        return null;

    }

    /* ========================================
       CREATE LINKED REMINDER
    ======================================== */

    function createLinkedReminder(task, type) {

        const context = getPlanContext(task);

        const watering = type === "watering";

        return {

            id: task.reminderId || uniqueId(),

            title: watering

                ? "Watering Reminder: " +
                    text(
                        task.area,
                        "Planting area"
                    )

                : text(
                    task.name,
                    "Maintenance Reminder"
                ),

            category: "maintenance",

            priority: watering

                ? "medium"

                : normalizePriority(task.priority),

            repeat: watering

                ? normalizeRepeat(task.repeat)

                : "none",

            message: watering

                ? "Scheduled watering for " +
                    text(task.area, "Planting area") +
                    ". Planned water volume: " +
                    text(task.volume, "Not recorded") +
                    " L."

                : "Maintenance activity: " +
                    text(task.name, "Maintenance") +
                    ". Area: " +
                    text(task.area, "Not recorded") +
                    ". " +
                    text(task.notes),

            dueAt: task.dueAt,

            sourceId: String(task.id),

            source: watering

                ? "Watering Schedule"

                : "Maintenance Task",

            sourceModule: "watering.html",

            linkedTaskId: String(task.id),

            linkedTaskType: type,

            planId: context.planId,

            planName: context.planName,

            areaName: context.areaName,

            variety: context.variety,

            completed: false,

            delivered: false,

            managedBy: "notification-engine",

            createdAt:
                new Date().toISOString()

        };

    }

    /* ========================================
       SYNCHRONIZE LINKED REMINDERS
    ======================================== */

    function reconcileLinkedReminders(
        reminders,
        collections
    ) {

        let changed = false;

        const allTasks = [

            ...collections.watering.map(
                task => ({
                    type: "watering",
                    task: task
                })
            ),

            ...collections.maintenance.map(
                task => ({
                    type: "maintenance",
                    task: task
                })
            )

        ];

        allTasks.forEach(function (entry) {

            const task = entry.task;

            const type = entry.type;

            if (
                task.id === null ||
                task.id === undefined
            ) {

                return;

            }

            const linked = reminders.filter(
                function (reminder) {

                    return (

                        task.reminderId &&
                        text(reminder.id) ===
                            text(task.reminderId)

                    ) || (

                        text(reminder.sourceId) ===
                            text(task.id)

                    ) || (

                        text(reminder.linkedTaskId) ===
                            text(task.id) &&
                        reminder.linkedTaskType === type

                    );

                }
            );

            const shouldDisable =
                task.completed === true ||
                task.reminderEnabled === false;

            if (shouldDisable) {

                linked.forEach(function (reminder) {

                    if (reminder.completed !== true) {

                        reminder.completed = true;

                        reminder.completedAt =
                            new Date().toISOString();

                        reminder.completionReason =
                            task.completed === true

                                ? "Linked task completed"

                                : "Linked reminder disabled";

                        changed = true;

                    }

                });

                return;

            }

            if (
                task.reminderEnabled !== true &&
                !task.reminderId &&
                linked.length === 0
            ) {

                return;

            }

            if (
                !Number.isFinite(
                    timestamp(task.dueAt)
                )
            ) {

                return;

            }

            let reminder = linked.find(
                item =>

                    task.reminderId &&
                    text(item.id) ===
                        text(task.reminderId)
            );

            if (!reminder) {

                reminder = linked[0];

            }

            if (!reminder) {

                /*
                    Do not recreate missing reminders while
                    scheduled reminder delivery is paused.
                */

                if (!remindersEnabled()) {

                    return;

                }

                reminder = createLinkedReminder(
                    task,
                    type
                );

                reminders.push(reminder);

                changed = true;

            }

            const previous =
                JSON.stringify(reminder);

            const oldDue =
                timestamp(reminder.dueAt);

            const newDue =
                timestamp(task.dueAt);

            const occurrenceChanged =
                oldDue !== newDue;

            reminder.linkedTaskId =
                String(task.id);

            reminder.linkedTaskType = type;

            reminder.sourceId =
                String(task.id);

            reminder.sourceModule =
                "watering.html";

            reminder.managedBy =
                "notification-engine";

            reminder.repeat =
                type === "watering"

                    ? normalizeRepeat(task.repeat)

                    : "none";

            reminder.priority =
                type === "watering"

                    ? "medium"

                    : normalizePriority(task.priority);

            const updated =
                createLinkedReminder(task, type);

            reminder.title = updated.title;

            reminder.message = updated.message;

            reminder.planId = updated.planId;

            reminder.planName = updated.planName;

            reminder.areaName = updated.areaName;

            reminder.variety = updated.variety;

            reminder.dueAt = task.dueAt;

            if (occurrenceChanged) {

                reminder.completed = false;

                reminder.delivered = false;

                delete reminder.deliveredAt;

                delete reminder.completedAt;

                delete reminder.lastDeliveredDueAt;

                delete reminder.lastTriggeredAt;

                delete reminder.completionReason;

            }

            /*
                Keep only one active reminder for each
                linked task.
            */

            linked.forEach(function (duplicate) {

                if (
                    duplicate !== reminder &&
                    duplicate.completed !== true
                ) {

                    duplicate.completed = true;

                    duplicate.completionReason =
                        "Duplicate linked reminder";

                    duplicate.completedAt =
                        new Date().toISOString();

                    changed = true;

                }

            });

            if (
                previous !== JSON.stringify(reminder)
            ) {

                changed = true;

            }

        });

        /* CANCEL ORPHANED LINKED REMINDERS */

        reminders.forEach(function (reminder) {

            const linked =
                findLinkedTask(
                    reminder,
                    collections
                );

            const explicitlyLinked =
                reminder.linkedTaskType === "watering" ||
                reminder.linkedTaskType === "maintenance" ||
                reminder.sourceModule === "watering.html";

            if (
                explicitlyLinked &&
                !linked &&
                reminder.completed !== true
            ) {

                reminder.completed = true;

                reminder.completedAt =
                    new Date().toISOString();

                reminder.completionReason =
                    "Linked task no longer exists";

                changed = true;

            }

        });

        return changed;

    }

    /* ========================================
       RECURRING REMINDER CALCULATION
    ======================================== */

    function getNextOccurrence(
        dueAt,
        repeat,
        now = Date.now()
    ) {

        const date = new Date(dueAt);

        if (
            !Number.isFinite(date.getTime())
        ) {

            return null;

        }

        const frequency =
            normalizeRepeat(repeat);

        if (frequency === "none") {

            return null;

        }

        const days =
            frequency === "daily"

                ? 1

                : 7;

        const interval =
            days * 24 * 60 * 60 * 1000;

        const elapsed =
            Math.max(
                0,
                now - date.getTime()
            );

        const jumps =
            Math.max(
                1,
                Math.floor(elapsed / interval)
            );

        date.setDate(

            date.getDate() + jumps * days

        );

        while (date.getTime() <= now) {

            date.setDate(

                date.getDate() + days

            );

        }

        return date.toISOString();

    }

    /* ========================================
       CREATE REMINDER NOTIFICATION
    ======================================== */

    function createReminderNotification(
        reminder,
        linked
    ) {

        const task = linked
            ? linked.task
            : null;

        const context = getPlanContext(
            task || reminder
        );

        const dueAt = task

            ? task.dueAt

            : reminder.dueAt;

        const watering =
            linked &&
            linked.type === "watering";

        let message = text(

            reminder.message,

            "Your scheduled cultivation activity is due."

        );

        if (watering) {

            message +=
                " Review current soil moisture and weather before applying the planned water volume.";

        }

        message +=

            " Scheduled time: " +
            formatDate(dueAt) +
            ".";

        if (task) {

            message +=
                " Open Watering & Maintenance to complete the activity.";

        }

        return {

            id: uniqueId(),

            title: text(

                reminder.title,

                "Scheduled Reminder"

            ),

            message: message,

            category: text(

                reminder.category,

                "maintenance"

            ),

            priority: normalizePriority(
                reminder.priority
            ),

            source: "Scheduled Reminder",

            sourceId: reminderSourceId(
                reminder,
                dueAt
            ),

            sourceRecordId:
                reminder.id,

            reminderId:
                reminder.id,

            linkedTaskId: task

                ? String(task.id)

                : null,

            linkedTaskType: linked

                ? linked.type

                : null,

            occurrenceId: task

                ? linkedOccurrenceId(
                    task,
                    linked.type
                )

                : reminderSourceId(
                    reminder,
                    dueAt
                ),

            sourceModule: linked

                ? "watering.html"

                : "notifications.html",

            notificationType:
                "reminder",

            planId:
                context.planId,

            planName:
                context.planName,

            areaName:
                context.areaName,

            variety:
                context.variety,

            dueAt:
                dueAt,

            repeat:
                normalizeRepeat(
                    reminder.repeat
                ),

            read: false,

            createdAt:
                new Date().toISOString()

        };

    }

    /* ========================================
       NOTIFICATION STATISTICS
    ======================================== */

    function getStatistics() {

        const notifications =
            readRecords(KEYS.notifications);

        const unread = notifications.filter(

            item => item.read !== true

        );

        return {

            total: notifications.length,

            unread: unread.length,

            high: unread.filter(

                item =>
                    normalizePriority(
                        item.priority
                    ) === "high"

            ).length,

            medium: unread.filter(

                item =>
                    normalizePriority(
                        item.priority
                    ) === "medium"

            ).length,

            low: unread.filter(

                item =>
                    normalizePriority(
                        item.priority
                    ) === "low"

            ).length,

            reminders: notifications.filter(

                item =>
                    item.notificationType === "reminder" ||
                    Boolean(item.reminderId)

            ).length

        };

    }

    /* ========================================
       REMINDER STATISTICS
    ======================================== */

    function getReminderStatistics() {

        const reminders =
            readRecords(KEYS.reminders);

        const collections =
            getTaskCollections();

        const now = Date.now();

        let pending = 0;

        let due = 0;

        let delivered = 0;

        let completed = 0;

        let recurring = 0;

        let linked = 0;

        reminders.forEach(function (reminder) {

            const connection =
                findLinkedTask(
                    reminder,
                    collections
                );

            if (connection) {

                linked++;

            }

            if (
                normalizeRepeat(reminder.repeat)
                    !== "none"
            ) {

                recurring++;

            }

            if (reminder.delivered === true) {

                delivered++;

            }

            if (reminder.completed === true) {

                completed++;

                return;

            }

            pending++;

            const dueTime = timestamp(

                connection

                    ? connection.task.dueAt

                    : reminder.dueAt

            );

            if (
                Number.isFinite(dueTime) &&
                dueTime <= now
            ) {

                due++;

            }

        });

        return {

            total: reminders.length,

            pending: pending,

            due: due,

            delivered: delivered,

            completed: completed,

            recurring: recurring,

            linked: linked,

            enabled: remindersEnabled(),

            lastSync: lastReminderSync

        };

    }

    /* ========================================
       SYSTEM UPDATE EVENTS
    ======================================== */

    function publishUpdate(added = 0) {

        const statistics = getStatistics();

        window.dispatchEvent(

            new CustomEvent(

                "sunflowerNotificationsUpdated",

                {

                    detail: {

                        ...statistics,

                        added: added,

                        updatedAt:
                            new Date().toISOString()

                    }

                }

            )

        );

    }

    function publishReminderUpdate(added = 0) {

        window.dispatchEvent(

            new CustomEvent(

                "sunflowerRemindersUpdated",

                {

                    detail: {

                        ...getReminderStatistics(),

                        added: added,

                        updatedAt:
                            new Date().toISOString()

                    }

                }

            )

        );

    }

    /* ========================================
       ASSESSMENT NOTIFICATION SCANNER
    ======================================== */

    function scanAssessments(
        processed,
        existing,
        additions
    ) {

        if (!masterEnabled()) {

            return 0;

        }

        const preferences = getPreferences();

        let added = 0;

        MODULES.forEach(function (module) {

            if (
                preferences[module.category] === false
            ) {

                return;

            }

            readRecords(module.key)
                .forEach(function (record) {

                    const result = evaluateRecord(

                        module.category,

                        record

                    );

                    if (!result) return;

                    const sourceId = stableSourceId(

                        module,

                        record

                    );

                    const oldId = legacySourceId(

                        module,

                        record

                    );

                    if (

                        processed.has(sourceId) ||

                        processed.has(oldId) ||

                        existing.has(sourceId) ||

                        existing.has(oldId)

                    ) {

                        processed.add(sourceId);

                        processed.add(oldId);

                        return;

                    }

                    additions.push(

                        createNotification(

                            module,

                            record,

                            result

                        )

                    );

                    /*
                        Store both stable and legacy IDs
                        for compatibility with older pages.
                    */

                    processed.add(sourceId);

                    processed.add(oldId);

                    existing.add(sourceId);

                    existing.add(oldId);

                    added++;

                });

        });

        return added;

    }

    /* ========================================
       CHECK PREVIOUS REMINDER DELIVERY
    ======================================== */

    function alreadyDelivered(
        reminder,
        linked,
        notifications,
        processed,
        existing
    ) {

        const dueAt = linked

            ? linked.task.dueAt

            : reminder.dueAt;

        const sourceId =
            reminderSourceId(
                reminder,
                dueAt
            );

        if (
            processed.has(sourceId) ||
            existing.has(sourceId)
        ) {

            return true;

        }

        if (linked) {

            const occurrence =
                linkedOccurrenceId(

                    linked.task,

                    linked.type

                );

            if (
                processed.has(occurrence) ||
                existing.has(occurrence)
            ) {

                return true;

            }

        }

        const due = timestamp(dueAt);

        const lastDelivered = timestamp(

            reminder.lastDeliveredDueAt

        );

        if (
            Number.isFinite(lastDelivered) &&
            lastDelivered === due
        ) {

            return true;

        }

        if (
            reminder.delivered === true &&
            timestamp(reminder.dueAt) === due
        ) {

            return true;

        }

        return notifications.some(
            function (notification) {

                const sameReminder =

                    text(notification.reminderId) ===
                        text(reminder.id) ||

                    text(notification.sourceRecordId) ===
                        text(reminder.id) ||

                    text(notification.sourceId) ===
                        sourceId;

                const sameOccurrence =
                    timestamp(notification.dueAt) === due;

                const sameLinkedTask =
                    linked &&
                    text(notification.linkedTaskId) ===
                        text(linked.task.id) &&
                    notification.linkedTaskType ===
                        linked.type;

                return sameOccurrence &&
                    (
                        sameReminder ||
                        sameLinkedTask
                    );

            }
        );

    }

    /* ========================================
       MARK REMINDER DELIVERED
    ======================================== */

    function markReminderDelivered(
        reminder,
        linked,
        now
    ) {

        const dueAt = linked

            ? linked.task.dueAt

            : reminder.dueAt;

        const deliveredAt =
            new Date(now).toISOString();

        reminder.delivered = true;

        reminder.deliveredAt =
            deliveredAt;

        reminder.lastTriggeredAt =
            deliveredAt;

        reminder.lastDeliveredDueAt =
            new Date(dueAt).toISOString();

        /*
            Linked tasks remain pending until the user
            completes the actual watering or maintenance
            activity.

            Do not advance a linked schedule simply
            because a notification was delivered.
        */

        if (linked) {

            return;

        }

        const repeat = normalizeRepeat(
            reminder.repeat
        );

        if (repeat === "none") {

            reminder.completed = true;

            reminder.completedAt =
                deliveredAt;

            reminder.completionReason =
                "One-time reminder delivered";

            return;

        }

        /*
            Standalone recurring reminders can advance
            independently because they have no linked task.
        */

        const next = getNextOccurrence(

            dueAt,

            repeat,

            now

        );

        if (next) {

            reminder.dueAt = next;

            reminder.completed = false;

            reminder.delivered = false;

        }

    }

    /* ========================================
       AUTOMATIC REMINDER SCANNER
    ======================================== */

    function scanReminders(
        reminders,
        collections,
        notifications,
        processed,
        existing,
        additions
    ) {

        let changed = false;

        let added = 0;

        if (!remindersEnabled()) {

            return {

                changed: false,

                added: 0

            };

        }

        const now = Date.now();

        reminders.forEach(function (reminder) {

            if (
                !reminder.id ||
                reminder.completed === true
            ) {

                return;

            }

            if (
                !reminderCategoryEnabled(
                    reminder.category || "maintenance"
                )
            ) {

                return;

            }

            const linked = findLinkedTask(

                reminder,

                collections

            );

            if (
                linked &&
                (
                    linked.task.completed === true ||
                    linked.task.reminderEnabled === false
                )
            ) {

                return;

            }

            const dueAt = linked

                ? linked.task.dueAt

                : reminder.dueAt;

            const due = timestamp(dueAt);

            if (
                !Number.isFinite(due) ||
                due > now
            ) {

                return;

            }

            const sourceId =
                reminderSourceId(
                    reminder,
                    dueAt
                );

            const occurrenceId = linked

                ? linkedOccurrenceId(
                    linked.task,
                    linked.type
                )

                : sourceId;

            if (

                alreadyDelivered(

                    reminder,

                    linked,

                    notifications,

                    processed,

                    existing

                )

            ) {

                processed.add(sourceId);

                processed.add(occurrenceId);

                /*
                    Recover reminder state if a notification
                    was saved before the reminder update.
                */

                if (
                    timestamp(
                        reminder.lastDeliveredDueAt
                    ) !== due ||
                    reminder.delivered !== true
                ) {

                    markReminderDelivered(

                        reminder,

                        linked,

                        now

                    );

                    changed = true;

                }

                return;

            }

            const notification =
                createReminderNotification(

                    reminder,

                    linked

                );

            additions.push(notification);

            processed.add(sourceId);

            processed.add(occurrenceId);

            existing.add(sourceId);

            existing.add(occurrenceId);

            markReminderDelivered(

                reminder,

                linked,

                now

            );

            changed = true;

            added++;

        });

        return {

            changed: changed,

            added: added

        };

    }

    /* ========================================
       AUTOMATIC SYNCHRONIZATION
    ======================================== */

    function performSync() {

        if (!hasValidSession()) {

            return {

                success: false,

                added: 0,

                reason: "No valid user session"

            };

        }

        lastError = "";

        const notifications =
            readRecords(KEYS.notifications);

        const reminders =
            readRecords(KEYS.reminders);

        const collections =
            getTaskCollections();

        const processed = new Set(

            readArray(KEYS.processed)

                .filter(
                    item => typeof item === "string"
                )

        );

        const originalProcessedSize =
            processed.size;

        const existing = new Set();

        notifications.forEach(
            function (notification) {

                if (notification.sourceId) {

                    existing.add(
                        notification.sourceId
                    );

                }

                if (notification.occurrenceId) {

                    existing.add(
                        notification.occurrenceId
                    );

                }

            }
        );

        const additions = [];

        /* ASSESSMENT ALERTS */

        const assessmentAdded =
            scanAssessments(

                processed,

                existing,

                additions

            );

        /* LINKED TASK SYNCHRONIZATION */

        const linkedChanged =
            reconcileLinkedReminders(

                reminders,

                collections

            );

        /* DUE REMINDER DELIVERY */

        const reminderResult =
            scanReminders(

                reminders,

                collections,

                notifications,

                processed,

                existing,

                additions

            );

        /*
            Save notifications first.

            Reminder delivery state is only persisted
            after the notification has been saved.
        */

        if (additions.length > 0) {

            const saved = writeStorage(

                KEYS.notifications,

                additions.concat(notifications)

            );

            if (!saved) {

                return {

                    success: false,

                    added: 0,

                    reason:
                        "Notification storage failed"

                };

            }

        }

        if (
            processed.size !== originalProcessedSize
        ) {

            const saved = writeStorage(

                KEYS.processed,

                Array.from(processed)

            );

            if (!saved) {

                publishUpdate(additions.length);

                return {

                    success: false,

                    added: additions.length,

                    reason:
                        "Processed source storage failed"

                };

            }

        }

        if (
            linkedChanged ||
            reminderResult.changed
        ) {

            const saved = writeStorage(

                KEYS.reminders,

                reminders

            );

            if (!saved) {

                publishUpdate(additions.length);

                return {

                    success: false,

                    added: additions.length,

                    reason:
                        "Reminder storage failed"

                };

            }

        }

        lastSync =
            new Date().toISOString();

        if (remindersEnabled()) {

            lastReminderSync = lastSync;

        }

        if (additions.length > 0) {

            publishUpdate(
                additions.length
            );

        }

        if (
            linkedChanged ||
            reminderResult.changed
        ) {

            publishReminderUpdate(

                reminderResult.added

            );

        }

        return {

            success: true,

            added: additions.length,

            assessmentAdded:
                assessmentAdded,

            reminderAdded:
                reminderResult.added,

            remindersUpdated:
                linkedChanged ||
                reminderResult.changed,

            lastSync: lastSync,

            statistics:
                getStatistics(),

            reminderStatistics:
                getReminderStatistics()

        };

    }

    /* ========================================
       SYNCHRONIZATION CONTROLLER
    ======================================== */

    async function sync() {

        if (currentSync) {

            return currentSync;

        }

        running = true;

        currentSync = (async function () {

            try {

                if (

                    typeof navigator !== "undefined" &&

                    navigator.locks &&

                    typeof navigator.locks.request ===
                        "function"

                ) {

                    return await navigator.locks.request(

                        "sunflower-notification-engine",

                        function () {

                            return performSync();

                        }

                    );

                }

                return performSync();

            } catch (error) {

                lastError = text(

                    error.message,

                    "Synchronization failed"

                );

                console.error(

                    "Notification Engine: Sync failed",

                    error

                );

                return {

                    success: false,

                    added: 0,

                    reason: lastError

                };

            }

        })();

        try {

            return await currentSync;

        } finally {

            running = false;

            currentSync = null;

        }

    }

    /* ========================================
       DELAYED SYNCHRONIZATION
    ======================================== */

    function requestSync() {

        if (scheduledSync !== null) {

            clearTimeout(scheduledSync);

        }

        scheduledSync = setTimeout(

            function () {

                scheduledSync = null;

                sync();

            },

            250

        );

    }

    /* ========================================
       MANUAL REMINDER SYNCHRONIZATION
    ======================================== */

    async function syncReminders() {

        return await sync();

    }

    /* ========================================
       ENGINE STATUS
    ======================================== */

    function getStatus() {

        return {

            running: running,

            active: timer !== null,

            enabled: masterEnabled(),

            remindersEnabled:
                remindersEnabled(),

            validSession:
                hasValidSession(),

            connectedModules:
                MODULES.length,

            lastSync:
                lastSync,

            lastReminderSync:
                lastReminderSync,

            lastError:
                lastError,

            preferences:
                getPreferences(),

            statistics:
                getStatistics(),

            reminderStatistics:
                getReminderStatistics(),

            version: "2.0.0"

        };

    }

    /* ========================================
       PAGE VALIDATION
    ======================================== */

    function allowedPage() {

        const page =
            window.location.pathname

                .split("/")

                .pop()

                .toLowerCase();

        const excluded = [

            "notifications.html",

            "login.html",

            "signup.html",

            "forgot-password.html"

        ];

        return !excluded.includes(page);

    }

    /* ========================================
       START ENGINE
    ======================================== */

    function start() {

        if (timer !== null) return;

        /*
            Notification Centre currently has its own
            scanner. Keep it excluded until its integration
            is updated to use this shared engine.
        */

        if (!allowedPage()) return;

        if (!hasValidSession()) return;

        requestSync();

        timer = setInterval(

            function () {

                if (document.hidden) {

                    return;

                }

                if (!hasValidSession()) {

                    stop();

                    return;

                }

                sync();

            },

            5000

        );

        console.info(

            "Sunflower Notification & Reminder Engine started."

        );

    }

    /* ========================================
       STOP ENGINE
    ======================================== */

    function stop() {

        if (timer !== null) {

            clearInterval(timer);

            timer = null;

        }

        if (scheduledSync !== null) {

            clearTimeout(scheduledSync);

            scheduledSync = null;

        }

    }

    /* ========================================
       CROSS-TAB STORAGE INTEGRATION
    ======================================== */

    window.addEventListener(

        "storage",

        function (event) {

            if (timer === null) return;

            const sourceKeys = MODULES.map(

                module => module.key

            );

            if (

                event.key === KEYS.session ||

                event.key === KEYS.users

            ) {

                if (!hasValidSession()) {

                    stop();

                } else {

                    requestSync();

                }

                return;

            }

            if (
                event.key === KEYS.notifications
            ) {

                publishUpdate();

                return;

            }

            if (
                event.key === KEYS.reminders
            ) {

                publishReminderUpdate();

                requestSync();

                return;

            }

            if (

                sourceKeys.includes(event.key) ||

                event.key === KEYS.settings ||

                event.key === KEYS.preferences ||

                event.key === KEYS.plans ||

                event.key === KEYS.watering ||

                event.key === KEYS.maintenance ||

                event.key === null

            ) {

                requestSync();

            }

        }

    );

    /* ========================================
       INTERNAL SYSTEM EVENTS
    ======================================== */

    window.addEventListener(

        "sunflowerWateringUpdated",

        function () {

            if (timer !== null) {

                requestSync();

            }

        }

    );

    window.addEventListener(

        "sunflowerMaintenanceUpdated",

        function () {

            if (timer !== null) {

                requestSync();

            }

        }

    );

    window.addEventListener(

        "sunflowerSettingsUpdated",

        function () {

            if (timer !== null) {

                requestSync();

            }

        }

    );

    /* ========================================
       PAGE VISIBILITY INTEGRATION
    ======================================== */

    document.addEventListener(

        "visibilitychange",

        function () {

            if (document.hidden) return;

            if (!hasValidSession()) {

                stop();

                return;

            }

            if (timer === null) {

                start();

            }

            if (timer !== null) {

                requestSync();

                publishUpdate();

                publishReminderUpdate();

            }

        }

    );

    /* ========================================
       PAGE LIFECYCLE
    ======================================== */

    window.addEventListener(

        "pagehide",

        function () {

            stop();

        }

    );

    window.addEventListener(

        "pageshow",

        function () {

            start();

            if (timer !== null) {

                requestSync();

                publishUpdate();

                publishReminderUpdate();

            }

        }

    );

    /* ========================================
       PUBLIC SYSTEM API
    ======================================== */

    window.SunflowerNotificationEngine = {

        start: start,

        stop: stop,

        sync: sync,

        requestSync: requestSync,

        syncReminders: syncReminders,

        getStatus: getStatus,

        getStatistics: getStatistics,

        getReminderStatistics:
            getReminderStatistics,

        getPreferences:
            getPreferences,

        categoryEnabled:
            categoryEnabled,

        remindersEnabled:
            remindersEnabled,

        reminderCategoryEnabled:
            reminderCategoryEnabled,

        getNextOccurrence:
            getNextOccurrence

    };

    /* ========================================
       INITIALIZE ENGINE
    ======================================== */

    if (
        document.readyState === "loading"
    ) {

        document.addEventListener(

            "DOMContentLoaded",

            start,

            { once: true }

        );

    } else {

        start();

    }

})();