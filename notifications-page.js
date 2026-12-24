
(function () {

"use strict";

const KEYS = {
    notifications: "sunflowerNotifications",
    reminders: "sunflowerReminders",
    settings: "sunflowerSettings",
    preferences: "sunflowerNotificationSettings",
    plans: "sunflowerPlantingPlans",
    activePlan: "sunflowerActivePlantingPlanId",
    watering: "sunflowerWateringSchedules",
    maintenance: "sunflowerMaintenanceTasks",
    session: "sunflowerCurrentUser"
};

const categories = {
    sunlight: {
        name: "Sunlight Advisor",
        icon: "☀️",
        page: "sunlight.html",
        key: "sunflowerSunlightHistory"
    },
    disease: {
        name: "Pest & Disease Control",
        icon: "🛡️",
        page: "pest-disease.html",
        key: "sunflowerDiseaseHistory"
    },
    soil: {
        name: "Soil Assistant",
        icon: "🌱",
        page: "fertilizer-soil.html",
        key: "sunflowerSoilHistory"
    },
    fertilizer: {
        name: "Fertilizer Assistant",
        icon: "🧪",
        page: "fertilizer-soil.html",
        key: "sunflowerFertilizerHistory"
    },
    weather: {
        name: "Weather & Risk Advisory",
        icon: "🌦️",
        page: "weather.html",
        key: "sunflowerWeatherHistory"
    },
    maintenance: {
        name: "Watering & Maintenance",
        icon: "💧",
        page: "watering.html",
        key: "sunflowerWateringAssessments"
    },
    harvest: {
        name: "Harvest & Seed Collection",
        icon: "🌻",
        page: "harvest.html",
        key: "sunflowerHarvestHistory"
    },
    custom: {
        name: "Custom Reminder",
        icon: "📅",
        page: null
    }
};

const moduleNames = Object.keys(categories)
    .filter(key => key !== "custom");

const PAGE_SIZE = 8;

let currentPage = 1;
let syncing = false;
let settingsDirty = false;
let editingReminderId = null;
let lastRenderSignature = "";

const get = id => document.getElementById(id);

function read(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function records(key) {
    const data = read(key, []);
    return Array.isArray(data)
        ? data.filter(item =>
            item && typeof item === "object"
        )
        : [];
}

function objectData(key) {
    const data = read(key, {});
    return data &&
        typeof data === "object" &&
        !Array.isArray(data)
        ? data : {};
}

function save(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch {
        popup(
            "Storage Error",
            "Your changes could not be saved.",
            "error"
        );
        return false;
    }
}

function uid() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function sameId(a, b) {
    return a != null &&
        b != null &&
        String(a) === String(b);
}

function element(tag, className, value) {
    const node = document.createElement(tag);

    if (className) node.className = className;

    if (value !== undefined && value !== null) {
        node.textContent = String(value);
    }

    return node;
}

function button(label, className, action) {
    const node = element("button", className, label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
}

function popup(title, message, icon = "success") {
    if (window.Swal) {
        return Swal.fire({
            title: title,
            text: message,
            icon: icon,
            background: "#1e293b",
            color: "#f8fafc",
            confirmButtonColor: "#ca8a04"
        });
    }

    alert(title + "\n" + message);
    return Promise.resolve();
}

async function confirmAction(title, message) {
    if (window.Swal) {
        const result = await Swal.fire({
            title: title,
            text: message,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Confirm",
            background: "#1e293b",
            color: "#f8fafc",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#475569"
        });

        return result.isConfirmed;
    }

    return confirm(title + "\n" + message);
}

function timestamp(value) {
    const result = new Date(value).getTime();
    return Number.isFinite(result) ? result : 0;
}

function formatDate(value) {
    const time = timestamp(value);

    return time
        ? new Date(time).toLocaleString()
        : "Unavailable";
}

function priorityOf(item) {
    return ["high", "medium", "low"]
        .includes(item.priority)
        ? item.priority : "medium";
}

function engine() {
    return window.SunflowerNotificationEngine;
}

function masterEnabled() {
    return objectData(KEYS.settings).notifications
        !== false;
}

function remindersEnabled() {
    return objectData(KEYS.settings).reminders
        !== false;
}

function preferences() {
    const global = objectData(KEYS.settings);
    const legacy = objectData(KEYS.preferences);
    const modulePrefs = global.modulePreferences || {};

    const result = {};

    moduleNames.forEach(key => {
        result[key] =
            typeof modulePrefs[key] === "boolean"
                ? modulePrefs[key]
                : legacy[key] !== false;
    });

    return result;
}

function findLinkedTask(item) {

    const sources = [
        {
            key: KEYS.watering,
            type: "watering"
        },
        {
            key: KEYS.maintenance,
            type: "maintenance"
        }
    ];

    for (const source of sources) {

        const tasks = records(source.key);

        const task = tasks.find(task =>

            sameId(task.reminderId, item.id) ||

            (
                (
                    !item.linkedTaskType ||
                    item.linkedTaskType === source.type
                ) &&
                (
                    sameId(task.id, item.linkedTaskId) ||
                    sameId(task.id, item.sourceId)
                )
            )
        );

        if (task) {
            return {
                task: task,
                key: source.key,
                type: source.type
            };
        }
    }

    return null;
}

function isLinked(item) {
    return Boolean(
        findLinkedTask(item) ||
        item.linkedTaskId ||
        item.sourceModule === "watering.html"
    );
}

function reminderStatus(item) {

    if (item.completed === true) {
        return "completed";
    }

    const due = timestamp(item.dueAt);

    const lastDelivered = timestamp(
        item.lastDeliveredDueAt
    );

    if (
        due &&
        lastDelivered === due
    ) {
        return "delivered";
    }

    if (
        item.delivered === true &&
        !lastDelivered &&
        due &&
        due <= Date.now()
    ) {
        return "delivered";
    }

    if (due && due <= Date.now()) {
        return "due";
    }

    return "pending";
}

function moduleLink(item) {

    const category = categories[item.category];

    const page = isLinked(item)
        ? "watering.html"
        : category && category.page;

    if (!page) return null;

    const link = element(
        "a",
        "module-link",
        "Open Module"
    );

    link.href = page;

    link.addEventListener("click", function () {

        const planId =
            item.planId || item.plantingPlanId;

        if (!planId) return;

        const exists = records(KEYS.plans)
            .some(plan => sameId(plan.id, planId));

        if (exists) {
            try {
                localStorage.setItem(
                    KEYS.activePlan,
                    String(planId)
                );
            } catch {}
        }

    });

    return link;
}

function displayModules() {

    const list = get("moduleList");
    list.replaceChildren();

    const prefs = preferences();

    let assessmentCount = 0;

    moduleNames.forEach(key => {

        const info = categories[key];
        const count = records(info.key).length;

        assessmentCount += count;

        const card = element("a", "module-card");
        card.href = info.page;

        const enabled =
            masterEnabled() && prefs[key];

        const status = element(
            "div",
            "module-status",
            enabled
                ? "✓ Automatic alerts enabled"
                : "Automatic alerts disabled"
        );

        status.style.color =
            enabled ? "#4ade80" : "#94a3b8";

        card.append(
            element("div", "module-icon", info.icon),
            element("strong", "", info.name),
            element(
                "p",
                "small",
                count + " saved assessment(s)"
            ),
            status
        );

        list.appendChild(card);
    });

    get("sourceCount").textContent =
        moduleNames.length;

    get("assessmentCount").textContent =
        assessmentCount;

    get("masterStatus").textContent =
        masterEnabled()
            ? "● Automatic assessment notifications enabled"
            : "● Automatic assessment notifications disabled";

    get("masterStatus").style.color =
        masterEnabled() ? "#4ade80" : "#facc15";

    get("reminderStatus").textContent =
        remindersEnabled()
            ? "Scheduled reminder delivery is enabled."
            : "Scheduled reminder delivery is paused.";

    get("createReminderButton").disabled =
        !remindersEnabled();

    const activeEngine = engine();

    get("engineStatus").textContent =
        activeEngine &&
        typeof activeEngine.sync === "function"
            ? "● Shared Notification Engine connected"
            : "● Notification Engine unavailable";

    get("engineStatus").style.color =
        activeEngine ? "#4ade80" : "#ef4444";
}

function updateStatistics() {

    const notifications = records(KEYS.notifications);
    const reminders = records(KEYS.reminders);

    const active = reminders.filter(
        item => item.completed !== true
    );

    get("totalCount").textContent =
        notifications.length;

    get("unreadCount").textContent =
        notifications.filter(
            item => item.read !== true
        ).length;

    get("highCount").textContent =
        notifications.filter(
            item => item.read !== true &&
                item.priority === "high"
        ).length;

    get("reminderCount").textContent =
        active.length;

    get("dueCount").textContent =
        active.filter(
            item => reminderStatus(item) === "due"
        ).length;

    get("deliveredCount").textContent =
        active.filter(
            item => reminderStatus(item) === "delivered"
        ).length;

    get("recurringCount").textContent =
        active.filter(
            item => ["daily", "weekly"]
                .includes(item.repeat)
        ).length;

    get("linkedCount").textContent =
        active.filter(isLinked).length;
}

function emitUpdate() {

    window.dispatchEvent(
        new CustomEvent("sunflowerNotificationsUpdated")
    );

    window.dispatchEvent(
        new CustomEvent("sunflowerRemindersUpdated")
    );

}

function displayNotifications() {

    const search = get("searchNotification")
        .value.trim().toLowerCase();

    const category = get("categoryFilter").value;
    const status = get("statusFilter").value;
    const sort = get("sortFilter").value;

    let items = records(KEYS.notifications);

    items = items.filter(item => {

        const searchable = [
            item.title,
            item.message,
            item.category,
            item.source,
            item.planName,
            item.areaName,
            item.variety
        ].join(" ").toLowerCase();

        if (search && !searchable.includes(search)) {
            return false;
        }

        if (
            category !== "all" &&
            item.category !== category
        ) {
            return false;
        }

        if (status === "read") {
            return item.read === true;
        }

        if (status === "unread") {
            return item.read !== true;
        }

        if (
            ["high", "medium", "low"].includes(status)
        ) {
            return priorityOf(item) === status;
        }

        return true;
    });

    const rank = {
        high: 3,
        medium: 2,
        low: 1
    };

    items.sort((a, b) => {

        if (sort === "oldest") {
            return timestamp(a.createdAt) -
                timestamp(b.createdAt);
        }

        if (sort === "priority") {

            const difference =
                rank[priorityOf(b)] -
                rank[priorityOf(a)];

            if (difference) return difference;
        }

        return timestamp(b.createdAt) -
            timestamp(a.createdAt);
    });

    const totalPages = Math.max(
        1,
        Math.ceil(items.length / PAGE_SIZE)
    );

    currentPage = Math.min(
        Math.max(currentPage, 1),
        totalPages
    );

    const list = get("notificationList");
    list.replaceChildren();

    get("notificationResultCount").textContent =
        items.length + " notification(s) found";

    get("pageInfo").textContent =
        "Page " + currentPage + " of " + totalPages;

    get("previousPage").disabled =
        currentPage <= 1;

    get("nextPage").disabled =
        currentPage >= totalPages;

    if (!items.length) {

        list.appendChild(
            element(
                "div",
                "empty",
                "No notifications found."
            )
        );

        return;
    }

    const start = (currentPage - 1) * PAGE_SIZE;

    items.slice(start, start + PAGE_SIZE)
        .forEach(item => {

            const priority = priorityOf(item);

            const info =
                categories[item.category] ||
                categories.custom;

            const card = element(
                "article",
                "notification " + priority +
                (item.read === true ? " read" : "")
            );

            card.append(
                element(
                    "h3",
                    "",
                    info.icon + " " +
                    (item.title || "Notification")
                ),
                element(
                    "span",
                    "notice-badge badge-" + priority,
                    priority.toUpperCase() + " PRIORITY"
                ),
                element(
                    "span",
                    "notice-badge " +
                    (item.read !== true
                        ? "badge-unread" : ""),
                    item.read === true ? "READ" : "UNREAD"
                ),
                element(
                    "div",
                    "small",
                    "Source: " +
                    (item.source || info.name)
                ),
                element(
                    "div",
                    "small",
                    "Created: " + formatDate(item.createdAt)
                ),
                element(
                    "p",
                    "notification-message",
                    item.message || ""
                )
            );

            if (item.dueAt) {
                card.appendChild(
                    element(
                        "p",
                        "small",
                        "Scheduled: " +
                        formatDate(item.dueAt)
                    )
                );
            }

            [
                ["Planting Plan", item.planName],
                ["Area", item.areaName],
                ["Variety", item.variety],
                ["Assessment Date", item.assessmentDate]
            ].forEach(([label, value]) => {

                if (value) {
                    card.appendChild(
                        element(
                            "div",
                            "small",
                            label + ": " + value
                        )
                    );
                }

            });

            if (
                item.category === "weather" &&
                item.source !== "Scheduled Reminder"
            ) {

                const retrieved =
                    timestamp(item.weatherRetrievedAt);

                if (
                    !retrieved ||
                    Date.now() - retrieved > 3600000 ||
                    retrieved > Date.now()
                ) {
                    card.appendChild(
                        element(
                            "p",
                            "small",
                            "⚠️ Refresh the weather forecast before acting."
                        )
                    );
                }
            }

            const toolbar = element("div", "toolbar");

            toolbar.appendChild(
                button(
                    item.read === true
                        ? "Mark Unread" : "Mark Read",
                    "secondary",
                    () => toggleRead(item.id)
                )
            );

            const link = moduleLink(item);

            if (link) toolbar.appendChild(link);

            toolbar.appendChild(
                button(
                    "Delete",
                    "danger",
                    () => deleteNotification(item.id)
                )
            );

            card.appendChild(toolbar);
            list.appendChild(card);

        });
}

function toggleRead(id) {

    const items = records(KEYS.notifications);

    const item = items.find(
        entry => sameId(entry.id, id)
    );

    if (!item) return;

    item.read = item.read !== true;

    if (save(KEYS.notifications, items)) {
        refresh(true);
        emitUpdate();
    }
}

async function deleteNotification(id) {

    if (!await confirmAction(
        "Delete Notification?",
        "The notification will be removed."
    )) return;

    const items = records(KEYS.notifications)
        .filter(item => !sameId(item.id, id));

    if (save(KEYS.notifications, items)) {
        refresh(true);
        emitUpdate();
    }
}

get("markAllButton").onclick = function () {

    const items = records(KEYS.notifications)
        .map(item => ({...item, read: true}));

    if (save(KEYS.notifications, items)) {
        refresh(true);
        emitUpdate();
    }
};

get("clearReadButton").onclick = async function () {

    if (!await confirmAction(
        "Clear Read Notifications?",
        "All read notifications will be removed."
    )) return;

    const items = records(KEYS.notifications)
        .filter(item => item.read !== true);

    if (save(KEYS.notifications, items)) {
        refresh(true);
        emitUpdate();
    }
};

get("clearAllButton").onclick = async function () {

    if (!await confirmAction(
        "Clear All Notifications?",
        "This removes notifications, not scheduled reminders."
    )) return;

    if (save(KEYS.notifications, [])) {
        refresh(true);
        emitUpdate();
    }
};

function displayReminders() {

    const filter = get("reminderFilter").value;

    const items = records(KEYS.reminders)
        .filter(item => {

            if (filter === "all") return true;

            if (filter === "linked") {
                return isLinked(item);
            }

            if (filter === "recurring") {
                return ["daily", "weekly"]
                    .includes(item.repeat);
            }

            return reminderStatus(item) === filter;
        })
        .sort((a, b) => {

            const completedDifference =
                Number(a.completed === true) -
                Number(b.completed === true);

            return completedDifference ||
                timestamp(a.dueAt) - timestamp(b.dueAt);
        });

    const list = get("reminderList");
    list.replaceChildren();

    get("reminderResultCount").textContent =
        items.length + " reminder(s) found";

    if (!items.length) {

        list.appendChild(
            element(
                "div",
                "empty",
                "No scheduled reminders found."
            )
        );

        return;
    }

    items.forEach(item => {

        const priority = priorityOf(item);
        const status = reminderStatus(item);

        const info =
            categories[item.category] ||
            categories.custom;

        const linked = isLinked(item);
        const linkedTask = findLinkedTask(item);

        const card = element(
            "article",
            "notification " + priority
        );

        card.append(
            element(
                "h3",
                "",
                info.icon + " " +
                (item.title || "Scheduled Reminder")
            ),
            element(
                "span",
                "notice-badge badge-" + priority,
                priority.toUpperCase() + " PRIORITY"
            ),
            element(
                "span",
                "notice-badge badge-" + status,
                status.toUpperCase()
            )
        );

        if (linked) {

            card.appendChild(
                element(
                    "span",
                    "notice-badge badge-unread",
                    "LINKED ACTIVITY"
                )
            );
        }

        const repeatText = item.repeat === "daily"
            ? "Every Day"
            : item.repeat === "weekly"
                ? "Every Week"
                : "One Time";

        card.append(
            element(
                "div",
                "small",
                "Category: " + info.name
            ),
            element(
                "div",
                "small",
                "Scheduled: " + formatDate(item.dueAt)
            ),
            element(
                "div",
                "small",
                "Repeat: " + repeatText
            ),
            element(
                "p",
                "notification-message",
                item.message || ""
            )
        );

        if (linkedTask) {

            card.appendChild(
                element(
                    "p",
                    "small",
                    "Linked activity: " +
                    (
                        linkedTask.task.name ||
                        linkedTask.task.area ||
                        "Watering / Maintenance"
                    )
                )
            );

        }

        if (item.planName) {

            card.appendChild(
                element(
                    "div",
                    "small",
                    "Planting Plan: " + item.planName
                )
            );
        }

        if (item.deliveredAt || item.lastTriggeredAt) {

            card.appendChild(
                element(
                    "div",
                    "small",
                    "Last delivered: " +
                    formatDate(
                        item.deliveredAt ||
                        item.lastTriggeredAt
                    )
                )
            );
        }

        const toolbar = element("div", "toolbar");

        if (linked) {

            const link = moduleLink(item);

            if (link) {
                link.textContent = "Manage Linked Activity";
                toolbar.appendChild(link);
            }

            card.appendChild(
                element(
                    "p",
                    "small",
                    "Edit or complete linked activities in Watering & Maintenance."
                )
            );

            if (item.completed === true && !linkedTask) {

                toolbar.appendChild(
                    button(
                        "Delete",
                        "danger",
                        () => deleteReminder(item.id)
                    )
                );
            }

        } else {

            if (item.completed !== true) {

                toolbar.append(
                    button(
                        "Edit",
                        "secondary",
                        () => editReminder(item.id)
                    ),
                    button(
                        "Finish Reminder",
                        "secondary",
                        () => finishReminder(item.id)
                    )
                );
            }

            const link = moduleLink(item);

            if (link) toolbar.appendChild(link);

            toolbar.appendChild(
                button(
                    "Delete",
                    "danger",
                    () => deleteReminder(item.id)
                )
            );
        }

        card.appendChild(toolbar);
        list.appendChild(card);

    });
}

function localDateString(date) {

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(date.getDate()).padStart(2, "0");
}

function localTimeString(date) {

    return String(date.getHours()).padStart(2, "0") +
        ":" +
        String(date.getMinutes()).padStart(2, "0");
}

function initializeReminderDate() {

    const date = new Date(Date.now() + 60000);

    get("reminderDate").value =
        localDateString(date);

    get("reminderTime").value =
        localTimeString(date);
}

function resetReminderForm() {

    editingReminderId = null;

    get("reminderForm").reset();

    get("createReminderButton").textContent =
        "Create Reminder";

    initializeReminderDate();
}

get("reminderForm").addEventListener(
    "reset",
    function () {

        editingReminderId = null;

        get("createReminderButton").textContent =
            "Create Reminder";

        setTimeout(initializeReminderDate, 0);
    }
);

get("reminderForm").addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        if (!remindersEnabled()) {

            popup(
                "Reminders Disabled",
                "Enable scheduled reminders in System Settings.",
                "warning"
            );

            return;
        }

        const title =
            get("reminderTitle").value.trim();

        const category =
            get("reminderCategory").value;

        const due = new Date(
            get("reminderDate").value + "T" +
            get("reminderTime").value
        );

        if (!title) {

            popup(
                "Missing Title",
                "Enter a reminder title.",
                "warning"
            );

            return;
        }

        if (
            !Number.isFinite(due.getTime()) ||
            due.getTime() <= Date.now()
        ) {

            popup(
                "Invalid Schedule",
                "Select a future date and time.",
                "warning"
            );

            return;
        }

        const items = records(KEYS.reminders);

        const editing = editingReminderId !== null;

        const existing = editing
            ? items.find(item =>
                sameId(item.id, editingReminderId)
            )
            : null;

        if (editing && (!existing || isLinked(existing))) {

            popup(
                "Reminder Unavailable",
                "This reminder cannot be edited here.",
                "warning"
            );

            return;
        }

        const reminder = {
            ...(existing || {}),
            id: existing ? existing.id : uid(),
            title: title,
            category: category,
            priority: get("reminderPriority").value,
            repeat: get("reminderRepeat").value,
            message: get("reminderMessage").value.trim(),
            dueAt: due.toISOString(),
            completed: false,
            delivered: false,
            createdAt: existing
                ? existing.createdAt
                : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (
            !existing ||
            timestamp(existing.dueAt) !== due.getTime()
        ) {

            delete reminder.lastDeliveredDueAt;
            delete reminder.lastTriggeredAt;
            delete reminder.deliveredAt;
            delete reminder.lastDeliveredAt;

        } else {

            reminder.delivered =
                existing.delivered === true;
        }

        delete reminder.completedAt;

        const updated = editing
            ? items.map(item =>
                sameId(item.id, reminder.id)
                    ? reminder : item
            )
            : [reminder, ...items];

        if (!save(KEYS.reminders, updated)) return;

        resetReminderForm();
        refresh(true);
        emitUpdate();

        await synchronize(false);

        popup(
            editing ? "Reminder Updated" : "Reminder Created",
            "Scheduled for " + formatDate(reminder.dueAt)
        );
    }
);

function editReminder(id) {

    const item = records(KEYS.reminders)
        .find(entry => sameId(entry.id, id));

    if (
        !item ||
        isLinked(item) ||
        item.completed === true
    ) return;

    editingReminderId = item.id;

    get("reminderTitle").value =
        item.title || "";

    get("reminderCategory").value =
        item.category || "custom";

    get("reminderPriority").value =
        priorityOf(item);

    get("reminderRepeat").value =
        item.repeat || "none";

    get("reminderMessage").value =
        item.message || "";

    const due = new Date(item.dueAt);

    if (Number.isFinite(due.getTime())) {

        get("reminderDate").value =
            localDateString(due);

        get("reminderTime").value =
            localTimeString(due);
    }

    get("createReminderButton").textContent =
        "Update Reminder";

    get("reminderForm").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

async function finishReminder(id) {

    const original = records(KEYS.reminders)
        .find(item => sameId(item.id, id));

    if (!original || isLinked(original)) return;

    if (!await confirmAction(
        "Finish Reminder?",
        "Future occurrences of this reminder will stop."
    )) return;

    const items = records(KEYS.reminders);

    const item = items.find(
        entry => sameId(entry.id, id)
    );

    if (!item || isLinked(item)) return;

    item.completed = true;
    item.completedAt = new Date().toISOString();

    if (save(KEYS.reminders, items)) {

        refresh(true);
        emitUpdate();

        popup(
            "Reminder Completed",
            "The reminder has been stopped."
        );
    }
}

async function deleteReminder(id) {

    const original = records(KEYS.reminders)
        .find(item => sameId(item.id, id));

    if (!original) return;

    if (
        isLinked(original) &&
        (
            original.completed !== true ||
            findLinkedTask(original)
        )
    ) {

        popup(
            "Linked Reminder",
            "Manage this reminder from Watering & Maintenance.",
            "warning"
        );

        return;
    }

    if (!await confirmAction(
        "Delete Reminder?",
        "This scheduled reminder will be removed."
    )) return;

    const current = records(KEYS.reminders);

    const item = current.find(
        entry => sameId(entry.id, id)
    );

    if (!item) return;

    if (
        isLinked(item) &&
        (
            item.completed !== true ||
            findLinkedTask(item)
        )
    ) return;

    const items = current.filter(
        entry => !sameId(entry.id, id)
    );

    if (save(KEYS.reminders, items)) {

        if (sameId(editingReminderId, id)) {
            resetReminderForm();
        }

        refresh(true);
        emitUpdate();
    }
}

function displaySettings() {

    if (settingsDirty) return;

    const list = get("settingsList");
    list.replaceChildren();

    const prefs = preferences();

    moduleNames.forEach(key => {

        const info = categories[key];

        const row = element("div", "setting-row");

        const description = element(
            "div",
            "",
            info.icon + " " + info.name
        );

        const label = element("label", "switch");

        const input = document.createElement("input");

        input.type = "checkbox";
        input.checked = prefs[key];
        input.dataset.category = key;

        input.setAttribute(
            "aria-label",
            info.name + " notifications"
        );

        input.addEventListener("change", function () {
            settingsDirty = true;
        });

        label.append(
            input,
            element("span", "slider")
        );

        row.append(description, label);
        list.appendChild(row);
    });
}

get("saveSettingsButton").onclick =
async function () {

    const global = objectData(KEYS.settings);
    const legacy = objectData(KEYS.preferences);

    const updated = {
        ...(global.modulePreferences || {})
    };

    document.querySelectorAll(
        "#settingsList input[data-category]"
    ).forEach(input => {

        updated[input.dataset.category] =
            input.checked;

        legacy[input.dataset.category] =
            input.checked;
    });

    global.modulePreferences = updated;

    if (!save(KEYS.settings, global)) return;

    if (!save(KEYS.preferences, legacy)) {

        popup(
            "Partial Settings Update",
            "System settings were saved, but the preference copy failed.",
            "warning"
        );

        return;
    }

    settingsDirty = false;

    window.dispatchEvent(
        new CustomEvent("sunflowerSettingsUpdated")
    );

    displayModules();

    await synchronize(false);

    popup(
        "Preferences Saved",
        "Notification preferences have been updated."
    );
};

function refresh(force = false) {

    const signature = JSON.stringify({
        notifications: records(KEYS.notifications),
        reminders: records(KEYS.reminders),
        watering: records(KEYS.watering),
        maintenance: records(KEYS.maintenance),
        settings: objectData(KEYS.settings),
        minute: Math.floor(Date.now() / 60000)
    });

    if (!force && signature === lastRenderSignature) {
        return;
    }

    lastRenderSignature = signature;

    updateStatistics();
    displayNotifications();
    displayReminders();
    displayModules();
}

async function synchronize(showPopup = false) {

    if (syncing) return;

    const activeEngine = engine();

    if (
        !activeEngine ||
        typeof activeEngine.sync !== "function"
    ) {

        get("syncStatus").textContent =
            "Notification Engine could not be loaded.";

        displayModules();

        if (showPopup) {

            popup(
                "Engine Unavailable",
                "Check that notification-engine.js exists in the project folder.",
                "error"
            );
        }

        return;
    }

    syncing = true;
    get("syncButton").disabled = true;

    const previousIds = new Set(
        records(KEYS.notifications)
            .map(item => String(item.id))
    );

    try {

        get("syncStatus").textContent =
            "Synchronizing cultivation alerts and reminders...";

        await activeEngine.sync();

        const status =
            typeof activeEngine.getStatus === "function"
                ? activeEngine.getStatus()
                : {};

        if (status.validSession === false) {
            throw new Error("A valid login session is required.");
        }

        if (status.lastError) {
            throw new Error(String(status.lastError));
        }

        const added = records(KEYS.notifications)
            .filter(item =>
                !previousIds.has(String(item.id))
            ).length;

        if (added > 0 || showPopup) {

            get("newAlertCount").textContent =
                added;
        }

        get("syncStatus").textContent =
            "Last checked: " +
            new Date().toLocaleString() +
            " | " +
            added + " new notification(s).";

        refresh(true);

        if (showPopup) {

            popup(
                "Synchronization Complete",
                added + " new notification(s) found."
            );
        }

    } catch (error) {

        get("syncStatus").textContent =
            "Synchronization failed: " + error.message;

        if (showPopup) {

            popup(
                "Synchronization Failed",
                error.message,
                "error"
            );
        }

    } finally {

        syncing = false;
        get("syncButton").disabled = false;

    }
}

function resetPageAndRender() {

    currentPage = 1;
    displayNotifications();
}

get("searchNotification").addEventListener(
    "input",
    resetPageAndRender
);

[
    "categoryFilter",
    "statusFilter",
    "sortFilter"
].forEach(id => {

    get(id).addEventListener(
        "change",
        resetPageAndRender
    );
});

get("resetFilterButton").onclick = function () {

    get("searchNotification").value = "";
    get("categoryFilter").value = "all";
    get("statusFilter").value = "all";
    get("sortFilter").value = "latest";

    resetPageAndRender();
};

get("previousPage").onclick = function () {

    currentPage--;
    displayNotifications();
};

get("nextPage").onclick = function () {

    currentPage++;
    displayNotifications();
};

get("reminderFilter").addEventListener(
    "change",
    displayReminders
);

get("syncButton").onclick = function () {
    synchronize(true);
};

window.addEventListener(
    "sunflowerNotificationsUpdated",
    () => refresh()
);

window.addEventListener(
    "sunflowerRemindersUpdated",
    () => refresh()
);

window.addEventListener(
    "storage",
    function (event) {

        if (
            event.key === KEYS.settings ||
            event.key === KEYS.preferences ||
            event.key === null
        ) {

            displaySettings();
        }

        refresh();

        const sourceKeys = moduleNames.map(
            key => categories[key].key
        );

        if (
            event.key === null ||
            event.key === KEYS.settings ||
            event.key === KEYS.preferences ||
            event.key === KEYS.watering ||
            event.key === KEYS.maintenance ||
            event.key === KEYS.reminders ||
            event.key === KEYS.plans ||
            sourceKeys.includes(event.key)
        ) {

            if (!document.hidden) {
                synchronize(false);
            }
        }
    }
);

document.addEventListener(
    "visibilitychange",
    function () {

        if (!document.hidden) {

            displaySettings();
            refresh(true);
            synchronize(false);
        }
    }
);

window.addEventListener(
    "pageshow",
    function () {

        refresh(true);
        synchronize(false);
    }
);

window.addEventListener(
    "beforeunload",
    function (event) {

        if (settingsDirty) {

            event.preventDefault();
            event.returnValue = "";
        }
    }
);

initializeReminderDate();
displaySettings();
displayModules();
refresh(true);
synchronize(false);

setInterval(function () {

    if (document.hidden) return;

    synchronize(false);
    refresh();

}, 5000);

})();
