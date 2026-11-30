const rows = document.getElementById("employee-rows");
const emptyState = document.getElementById("empty-state");
const notice = document.getElementById("notice");
const search = document.getElementById("search");
const dialog = document.getElementById("employee-dialog");
const form = document.getElementById("employee-form");
const formError = document.getElementById("form-error");
let employees = [];
let editingId = null;

function icons() {
    if (window.lucide) window.lucide.createIcons();
}

function showNotice(message, success = false) {
    notice.textContent = message;
    notice.classList.toggle("success", success);
}

async function request(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    return data;
}

function cell(row, text, className = "") {
    const element = row.insertCell();
    element.textContent = text;
    element.className = className;
    return element;
}

function renderEmployees() {
    const query = search.value.trim().toLowerCase();
    const filtered = employees.filter(employee => [employee.name, employee.desig, employee.id].some(value => String(value).toLowerCase().includes(query)));
    rows.replaceChildren();
    document.getElementById("total").textContent = employees.length;
    document.getElementById("results-label").textContent = `${filtered.length} ${filtered.length === 1 ? "employee" : "employees"}`;
    emptyState.hidden = filtered.length > 0;
    emptyState.replaceChildren();
    if (!filtered.length) {
        const title = document.createElement("strong");
        title.textContent = query ? "No matching employees" : "No employees yet";
        emptyState.append(title, document.createTextNode(query ? "Try a different search." : "Add your first employee to get started."));
    }
    filtered.forEach(employee => {
        const row = rows.insertRow();
        const person = cell(row, "");
        const personContent = document.createElement("div");
        personContent.className = "person";
        const avatar = document.createElement("span");
        avatar.className = "avatar";
        avatar.textContent = String(employee.name).trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "?";
        const details = document.createElement("div");
        const name = document.createElement("div");
        name.className = "person-name";
        name.textContent = employee.name;
        const id = document.createElement("div");
        id.className = "employee-id";
        id.textContent = `ID ${employee.id}`;
        details.append(name, id);
        personContent.append(avatar, details);
        person.append(personContent);
        cell(row, employee.desig, "designation");
        cell(row, employee.age, "number");
        cell(row, Number(employee.salary).toLocaleString(), "number");
        const actions = cell(row, "", "actions");
        [["pencil", "Edit", () => openForm(employee)], ["trash-2", "Delete", () => deleteEmployee(employee)]].forEach(([icon, label, action]) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `icon-button ${label === "Delete" ? "delete" : ""}`;
            button.title = `${label} ${employee.name}`;
            button.setAttribute("aria-label", button.title);
            const symbol = document.createElement("i");
            symbol.setAttribute("data-lucide", icon);
            button.append(symbol);
            button.addEventListener("click", action);
            actions.append(button);
        });
    });
    icons();
}

async function loadEmployees() {
    try {
        employees = await request("/employees/");
        renderEmployees();
    } catch (error) {
        emptyState.hidden = true;
        showNotice(`Could not load employees: ${error.message}`);
    }
}

function openForm(employee = null) {
    form.reset();
    formError.textContent = "";
    editingId = employee ? employee.id : null;
    document.getElementById("dialog-title").textContent = employee ? "Edit employee" : "Add employee";
    form.elements.id.disabled = employee !== null;
    if (employee) Object.keys(employee).forEach(key => { if (form.elements[key]) form.elements[key].value = employee[key]; });
    dialog.showModal();
}

async function deleteEmployee(employee) {
    if (!confirm(`Delete ${employee.name}?`)) return;
    try {
        await request(`/employees/${employee.id}/`, {method: "DELETE"});
        showNotice("Employee deleted.", true);
        await loadEmployees();
    } catch (error) { showNotice(error.message); }
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    const employee = {
        id: Number(form.elements.id.value),
        name: form.elements.name.value.trim(),
        age: Number(form.elements.age.value),
        salary: Number(form.elements.salary.value),
        desig: form.elements.desig.value.trim(),
    };
    if (!employee.name || !employee.desig) { formError.textContent = "Name and designation are required."; return; }
    const save = document.getElementById("save-button");
    save.disabled = true;
    formError.textContent = "";
    try {
        await request(editingId === null ? "/employees/" : `/employees/${editingId}/`, {
            method: editingId === null ? "POST" : "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(employee),
        });
        dialog.close();
        showNotice(editingId === null ? "Employee added." : "Employee updated.", true);
        await loadEmployees();
    } catch (error) { formError.textContent = error.message; }
    finally { save.disabled = false; }
});

document.getElementById("add-button").addEventListener("click", () => openForm());
document.getElementById("close-dialog").addEventListener("click", () => dialog.close());
document.getElementById("cancel-dialog").addEventListener("click", () => dialog.close());
search.addEventListener("input", renderEmployees);
icons();
loadEmployees();