
(function(){

"use strict";

const get = id => document.getElementById(id);

const USER_KEY = "sunflowerUsers";
const SESSION_KEY = "sunflowerCurrentUser";

const accountStorage = window.SunflowerAccountStorage;

let allUsers = [];
let filteredUsers = [];
let currentPage = 1;

const pageSize = 8;

let selectedEdit = null;
let selectedPassword = null;
let redirecting = false;
let busy = false;

function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
}

function accountRole(user) {
    return user.role === "admin" ? "admin" : "user";
}

function isActive(user) {
    return user.status === "active";
}

function readUsers(){return allUsers;}
function findAccount(users,email) {

    return users.findIndex(user =>
        normalizeEmail(user.email) ===
        normalizeEmail(email)
    );

}

function verifyAdmin(){
    const account=accountStorage.getCurrentAccount();
    if (!account || account.role!=="admin") {location.replace("login.html");return null;}
    return account;
}
const initialAdmin = verifyAdmin();

if (!initialAdmin) return;

function isCurrentUser(user) {

    return user.uid === initialAdmin.uid;

}

function activeAdminCount(users) {

    return users.filter(user =>
        accountRole(user) === "admin" &&
        isActive(user)
    ).length;

}

function protectedAdmin(user,users) {

    return isCurrentUser(user) ||
        (
            accountRole(user) === "admin" &&
            isActive(user) &&
            activeAdminCount(users) <= 1
        );

}

function notify(title,message,icon="success") {

    if (window.Swal) {

        return Swal.fire({
            titleText:title,
            text:message,
            icon,
            background:"#1e293b",
            color:"#ffffff",
            confirmButtonColor:"#ca8a04"
        });

    }

    alert(title + "\n" + message);

}

async function confirmAction(title,message,buttonText,target=document.body) {

    if (window.Swal) {

        const result = await Swal.fire({
            titleText:title,
            text:message,
            icon:"warning",
            showCancelButton:true,
            confirmButtonText:buttonText,
            confirmButtonColor:"#ca8a04",
            target,
            heightAuto:false,
            keydownListenerCapture:true,
            allowOutsideClick:false,
            background:"#1e293b",
            color:"#ffffff"
        });

        return result.isConfirmed;

    }

    return confirm(title + "\n\n" + message);

}

async function confirmFormAction(dialogId,title,message,buttonText) {

    const dialog = get(dialogId);
    if (busy || !dialog.open) return false;
    busy = true;
    try {
        const confirmed = await confirmAction(
            title,message,buttonText,dialog
        );
        return confirmed && dialog.open && !!verifyAdmin();
    } finally {
        busy = false;
    }
}

function element(tag,className,text) {

    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined) node.textContent = text;

    return node;
}

function makeButton(text,className,action) {

    const button = element(
        "button",
        "user-btn " + className,
        text
    );

    button.type = "button";
    button.addEventListener("click",action);

    return button;
}

function dateText(value) {

    if (!value) return "Not recorded";

    const date = new Date(value);

    return Number.isFinite(date.getTime())
        ? date.toLocaleString("en-MY", {timeZone:"Asia/Kuala_Lumpur", dateStyle:"medium", timeStyle:"medium"})
        : String(value);

}

function registrationDate(user) {

    return user.createdAt ||
        user.registeredAt ||
        "";

}

function validPassword(password) {

    return password.length >= 8 &&
        password.length <= 128 &&
        Boolean(password.trim());

}

function renderStatistics() {

    const admins = allUsers.filter(user =>
        accountRole(user) === "admin"
    ).length;

    const active = allUsers.filter(isActive).length;

    const month = date => new Intl.DateTimeFormat("en-MY",{timeZone:"Asia/Kuala_Lumpur",year:"numeric",month:"numeric"}).format(date);
    const now = new Date();

    const newAccounts = allUsers.filter(user => {

        const date = new Date(registrationDate(user));

        return Number.isFinite(date.getTime()) &&
            month(date) === month(now);

    }).length;

    get("totalUsers").textContent = allUsers.length;
    get("totalAdmins").textContent = admins;
    get("regularUsers").textContent = allUsers.length - admins;
    get("activeUsers").textContent = active;
    get("inactiveUsers").textContent = allUsers.length - active;
    get("newUsers").textContent = newAccounts;

}

function createAvatar(user) {

    const initials = String(user.name || "User")
        .trim()
        .split(/\s+/)
        .slice(0,2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();

    const avatar = element(
        "div",
        "account-avatar",
        initials || "U"
    );

    return avatar;

}

function applyFilters(resetPage=true) {

    if (resetPage) currentPage = 1;

    const search = get("searchInput")
        .value.trim().toLowerCase();

    const role = get("roleFilter").value;
    const status = get("statusFilter").value;
    const sort = get("sortFilter").value;

    filteredUsers = allUsers.filter(user => {

        const text = (
            String(user.name || "") + " " +
            String(user.email || "")
        ).toLowerCase();

        if (search && !text.includes(search)) return false;

        if (role !== "all" &&
            accountRole(user) !== role) return false;

        if (status === "active" &&
            !isActive(user)) return false;

        if (status === "inactive" &&
            isActive(user)) return false;

        return true;

    });

    if (sort === "latest") filteredUsers.sort((a,b) => (Date.parse(registrationDate(b)) || 0) - (Date.parse(registrationDate(a)) || 0));

    if (sort === "az" || sort === "za") {

        filteredUsers.sort((a,b) => {

            const result = String(a.name || "")
                .localeCompare(String(b.name || ""));

            return sort === "az" ? result : -result;

        });

    }

    renderUsers();

}

function renderUsers() {

    const list = get("userList");

    list.replaceChildren();

    const total = filteredUsers.length;

    const pages = Math.max(
        1,
        Math.ceil(total / pageSize)
    );

    currentPage = Math.max(
        1,
        Math.min(currentPage,pages)
    );

    const start = (currentPage - 1) * pageSize;

    const visible = filteredUsers.slice(
        start,
        start + pageSize
    );

    get("resultCount").textContent =
        "Showing " +
        (total ? start + 1 : 0) +
        "–" +
        Math.min(start + pageSize,total) +
        " of " + total + " accounts";

    get("pageInfo").textContent =
        "Page " + currentPage + " of " + pages;

    get("previousPage").disabled = currentPage <= 1;
    get("nextPage").disabled = currentPage >= pages;
    get("exportButton").disabled = total === 0;

    if (!visible.length) {

        list.appendChild(element(
            "div",
            "user-empty",
            "👥 No matching accounts. Change your filters."
        ));

        return;
    }

    visible.forEach(user => {

        const active = isActive(user);
        const current = isCurrentUser(user);
        const role = accountRole(user);

        const card = element(
            "article",
            "account-card" +
            (current ? " current" : "") +
            (!active ? " inactive" : "")
        );

        const header = element("div","account-header");

        const content = element("div","account-content");

        content.append(

            element(
                "div",
                "account-name",
                user.name || "Unnamed User"
            ),

            element(
                "div",
                "account-email",
                user.email
            ),

            element(
                "span",
                "account-badge " + role,
                role === "admin"
                    ? "Administrator"
                    : "Regular User"
            ),

            element(
                "span",
                "account-badge " +
                    (active ? "active" : "inactive"),
                active ? "● Active" : "● Deactivated"
            )

        );

        if (current) {

            content.appendChild(element(
                "span",
                "account-badge active",
                "Your Account"
            ));

        }

        header.append(createAvatar(user),content);

        const details = element("div","account-details");

        const fields = [

            [
                "Registered Date",
                dateText(registrationDate(user))
            ],

            [
                "Last Sign In",
                dateText(user.lastSignInAt)
            ],

            [
                "Last Updated",
                dateText(user.updatedAt)
            ],

            [
                "Account Status",
                active ? "Active" : "Deactivated"
            ],

            [
                "Status Updated",
                dateText(user.statusUpdatedAt)
            ],

            [
                "Cultivation Data",
                "Preserved"
            ]

        ];

        fields.forEach(([label,value]) => {

            const row = element("div","account-detail");

            row.append(
                element("span","",label),
                element("span","",value)
            );

            details.appendChild(row);

        });

        const actions = element("div","account-actions");

        const edit = makeButton(
            "✏️ Edit",
            "",
            () => openEditDialog(user.email)
        );

        const reset = makeButton(
            current ? "🔑 Change Password" : "🔑 Reset Password",
            "secondary",
            () => openPasswordDialog(user.email)
        );

        const statusButton = makeButton(

            active ? "🚫 Deactivate" : "✅ Reactivate",

            active ? "danger" : "success",

            () => changeAccountStatus(user.email,!active)

        );

        statusButton.disabled = current || role === "admin";
        edit.disabled = role === "admin" && !current;

        actions.append(edit,reset,statusButton);

        card.append(header,details,actions);

        if (protectedAdmin(user,allUsers)) {

            card.appendChild(element(
                "p",
                "small",
                "🛡️ Protected administrator account"
            ));

        }

        list.appendChild(card);

    });

}

/* ADD ACCOUNT */

function openAddDialog(){
    notify("Register a new account","Ask the user to register on the sign-up page with their own email and password. Administrator accounts must be configured in Firebase Console.","info");
}
function openEditDialog(email){
    const user=readUsers()[findAccount(readUsers(),email)];
    if(!user || (user.role==="admin" && !isCurrentUser(user))) return;
    selectedEdit={...user};
    get("editName").value=user.name; get("editEmail").value=user.email;
    get("editRole").value=user.role; get("editRole").disabled=true;
    get("roleNote").textContent="Account roles are managed only in Firebase Console.";
    get("editError").textContent=""; get("editDialog").showModal();
}
get("editForm").addEventListener("submit",async event=>{
    event.preventDefault();
    if(busy || !verifyAdmin() || !selectedEdit) return;
    const name=get("editName").value.trim();
    if(!name || name.length>80){get("editError").textContent="Enter a valid name.";return;}
    busy=true;
    try{
        const api=await import("./firebase-management.js");
        await api.editUser(selectedEdit,{name});
        get("editDialog").close(); await refreshData();
        notify("Account Updated","User information saved to Firebase.");
    }catch(e){get("editError").textContent=e.message;}finally{busy=false;}
});
function openPasswordDialog(email){
    const user=readUsers()[findAccount(readUsers(),email)];
    if(!user) return;
    if(isCurrentUser(user)) location.href="change-password.html";
    else notify("Password recovery","Ask this user to use Forgot Password on the login page. Firebase sends a private recovery link to their own email.","info");
}
async function changeAccountStatus(email,activate){
    const user=readUsers()[findAccount(readUsers(),email)];
    if(busy || !verifyAdmin() || !user || user.role!=="user" || isCurrentUser(user))return;
    busy=true;
    try{
        if(!await confirmAction(activate?"Reactivate Account?":"Deactivate Account?",user.email+" — saved records will be preserved.",activate?"Reactivate":"Deactivate"))return;
        const api=await import("./firebase-management.js");
        await api.editUser(user,{status:activate?"active":"inactive"});
        await refreshData();
        notify("Account Updated",activate?"Account reactivated.":"Access through the app has been deactivated.");
    }catch(e){notify("Account Update Failed",e.message,"error");}finally{busy=false;}
}
/* EXPORT USER DIRECTORY */

function csvCell(value) {

    let text = String(value ?? "");

    if (/^\s*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g,'""') + '"';

}

async function exportUsers() {

    if (!verifyAdmin()) return;

    if (!await refreshData()) return;

    if (!filteredUsers.length) return;

    const rows = [

        [
            "Full Name",
            "Email Address",
            "Account Role",
            "Account Status",
            "Registration Date (MYT)",
            "Last Sign In (MYT)",
            "Last Updated (MYT)",
            "Status Updated (MYT)"
        ],

        ...filteredUsers.map(user => [

            user.name || "",

            user.email,

            accountRole(user) === "admin"
                ? "Administrator"
                : "Regular User",

            isActive(user)
                ? "Active"
                : "Deactivated",

            dateText(registrationDate(user)),
            dateText(user.lastSignInAt),
            dateText(user.updatedAt),
            dateText(user.statusUpdatedAt)

        ])

    ];

    const csv = "\uFEFF" + rows.map(row =>
        row.map(csvCell).join(",")
    ).join("\r\n");

    const blob = new Blob(
        [csv],
        {type:"text/csv;charset=utf-8"}
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "sunflower-user-list-" +
        new Date().toISOString().slice(0,10) +
        ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url),1000);

}

/* REFRESH DIRECTORY */

async function refreshData(showPopup=false) {

    const account = verifyAdmin();

    if (!account) return false;

    try {

        allUsers = await (await import("./firebase-management.js")).listUsers();
        if(!verifyAdmin()) return false;

        get("adminWelcome").textContent =
            "Administrator: " +
            (account.name || "System Admin");

        get("integrationStatus").textContent =
            "● Firebase User Directory Connected";

        get("integrationStatus").style.color = "#22c55e";

        renderStatistics();

        applyFilters(false);

        get("refreshStatus").textContent =
            "Last refreshed: " +
            new Date().toLocaleString() +
            " | " +
            allUsers.length +
            " registered Firebase accounts.";

        if (showPopup) {

            notify(
                "User Directory Updated",
                allUsers.length + " accounts loaded."
            );

        }

        return true;

    } catch (e) {

        allUsers=[]; filteredUsers=[]; renderStatistics(); renderUsers();
        get("refreshStatus").textContent =
            "Unable to refresh: " + e.message;

        return false;

    }

}

/* EVENT LISTENERS */

get("addUserButton").addEventListener(
    "click",openAddDialog
);

get("refreshButton").addEventListener(
    "click",() => refreshData(true)
);

get("searchInput").addEventListener(
    "input",() => applyFilters()
);

["roleFilter","statusFilter","sortFilter"]
    .forEach(id => {

        get(id).addEventListener(
            "change",() => applyFilters()
        );

    });

get("resetFilters").addEventListener("click",() => {

    get("searchInput").value = "";
    get("roleFilter").value = "all";
    get("statusFilter").value = "all";
    get("sortFilter").value = "latest";

    applyFilters();

});

get("previousPage").addEventListener("click",() => {

    currentPage--;

    renderUsers();

});

get("nextPage").addEventListener("click",() => {

    currentPage++;

    renderUsers();

});

get("exportButton").addEventListener(
    "click",exportUsers
);

document.querySelectorAll("[data-close]")
    .forEach(button => {

        button.addEventListener("click",() => {

            get(button.dataset.close).close();

        });

    });

document.querySelectorAll("[data-toggle]")
    .forEach(button => {

        button.addEventListener("click",() => {

            const input = get(button.dataset.toggle);

            const show = input.type === "password";

            input.type = show ? "text" : "password";

            button.textContent = show ? "Hide" : "Show";

        });

    });

document.querySelectorAll("dialog")
    .forEach(dialog => {

        dialog.addEventListener("close",() => {

            dialog.querySelector("form")?.reset();

            dialog.querySelectorAll("[data-toggle]")
                .forEach(button => {

                    get(button.dataset.toggle).type =
                        "password";

                    button.textContent = "Show";

                });

            if (dialog.id === "editDialog") {
                selectedEdit = null;
            }

            if (dialog.id === "passwordDialog") {
                selectedPassword = null;
            }

        });

    });

window.addEventListener("storage",event => {

    if (
        event.key === null ||
        event.key === USER_KEY ||
        event.key === SESSION_KEY ||
        event.key?.startsWith("sunflowerPicture_")
    ) {

        refreshData();

    }

});

window.addEventListener(
    "sunflowerAccountSessionUpdated",
    () => refreshData()
);

document.addEventListener("visibilitychange",() => {

    if (!document.hidden) refreshData();

});

window.addEventListener(
    "pageshow",
    () => refreshData()
);

refreshData();

})();
