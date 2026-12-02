import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDownUp,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleUserRound,
  Eye,
  LoaderCircle,
  Plus,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import api from "./api.js";
import { validateEmployee } from "./validation.js";

const EMPTY_EMPLOYEE = { eid: "", name: "", age: "", salary: "", designation: "" };
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function apiErrorMessage(error) {
  if (error.response?.status === 409) return "That employee ID is already in use.";
  if (error.response?.status === 404) return "This employee no longer exists. Refresh the list and try again.";
  if (error.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((item) => item.msg).join(" ");
  }
  if (error.code === "ECONNABORTED" || !error.response || error.response.status >= 502 || (error.response.status === 500 && !error.response.data)) {
    return "Could not reach the API. Check that FastAPI is running on port 8001.";
  }
  return "The request could not be completed. Please try again.";
}

function App() {
  const [employees, setEmployees] = useState([]);
  const [showEmployees, setShowEmployees] = useState(false);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("eid");
  const [sortDirection, setSortDirection] = useState("asc");
  const [panel, setPanel] = useState(null);
  const [activeEmployee, setActiveEmployee] = useState(EMPTY_EMPLOYEE);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [lookupId, setLookupId] = useState("");

  async function loadEmployees() {
    setLoading(true);
    setError("");
    try {
      const employeeResponse = await api.get("/employees");
      setEmployees(employeeResponse.data);
      setApiOnline(true);
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
      setApiOnline(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    api.get("/health").then(() => {
      if (active) setApiOnline(true);
    }).catch((requestError) => {
      if (active) {
        setApiOnline(false);
        setError(apiErrorMessage(requestError));
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!panel) return undefined;
    function handleEscape(event) {
      if (event.key === "Escape" && !saving) setPanel(null);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [panel, saving]);

  const visibleEmployees = employees
    .filter((employee) => {
      const searchable = `${employee.eid} ${employee.name} ${employee.designation}`.toLowerCase();
      return searchable.includes(query.trim().toLowerCase());
    })
    .sort((left, right) => {
      const leftValue = left[sortBy];
      const rightValue = right[sortBy];
      const order = typeof leftValue === "string"
        ? leftValue.localeCompare(rightValue)
        : Number(leftValue) - Number(rightValue);
      return sortDirection === "asc" ? order : -order;
    });

  const averageSalary = employees.length
    ? employees.reduce((sum, employee) => sum + Number(employee.salary), 0) / employees.length
    : 0;
  const designations = new Set(employees.map((employee) => employee.designation)).size;

  function openCreate() {
    setActiveEmployee(EMPTY_EMPLOYEE);
    setFieldErrors({});
    setPanel("create");
  }

  async function openDetails(employee) {
    setError("");
    try {
      const response = await api.get(`/employees/${employee.eid}`);
      setActiveEmployee(response.data);
      setPanel("details");
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    }
  }

  function updateField(event) {
    const { name, value } = event.target;
    setActiveEmployee((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  function chooseAction(event) {
    setError("");
    switch (event.target.value) {
      case "add":
        openCreate();
        break;
      case "all":
        setShowEmployees(true);
        setQuery("");
        loadEmployees();
        break;
      case "id":
        setLookupId("");
        setFieldErrors({});
        setPanel("lookup");
        break;
      case "hide":
        setShowEmployees(false);
        break;
      default:
        break;
    }
  }

  async function findEmployee(event) {
    event.preventDefault();
    const eid = Number(lookupId);
    if (!Number.isSafeInteger(eid) || eid < 1) {
      setFieldErrors({ eid: "Enter a positive whole-number employee ID." });
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const response = await api.get(`/employees/${eid}`);
      setActiveEmployee(response.data);
      setPanel("details");
    } catch (requestError) {
      setFieldErrors({ eid: requestError.response?.status === 404
        ? `No employee found with ID ${eid}.`
        : apiErrorMessage(requestError) });
    } finally {
      setSaving(false);
    }
  }

  async function saveEmployee(event) {
    event.preventDefault();
    const validationErrors = validateEmployee(activeEmployee);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSaving(true);
    setError("");
    const payload = {
      name: activeEmployee.name.trim().replace(/\s+/g, " "),
      age: Number(activeEmployee.age),
      salary: Number(activeEmployee.salary),
      designation: activeEmployee.designation.trim().replace(/\s+/g, " "),
    };

    try {
      await api.post("/employees", { ...payload, eid: Number(activeEmployee.eid) });
      setNotice(`Employee ${activeEmployee.eid} added.`);
      setPanel(null);
      if (showEmployees) await loadEmployees();
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function toggleSort(field) {
    if (field === sortBy) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
      return;
    }
    setSortBy(field);
    setSortDirection("asc");
  }

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#directory" aria-label="People Desk home">
            <span className="brand-mark"><UsersRound size={19} strokeWidth={2.2} /></span>
            <span>people<span className="brand-dot">.</span>desk</span>
          </a>
          <div className="topbar-right">
            <span className={`api-status ${apiOnline ? "is-online" : "is-offline"}`}>
              <span className="status-dot" />
              {apiOnline ? "API connected" : "API unavailable"}
            </span>
            <span className="topbar-divider" />
            <span className="workspace-label">PEOPLE OPERATIONS</span>
          </div>
        </div>
      </header>

      <main className="workspace" id="directory">
        <section className="page-heading">
          <div>
            <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Employees</strong></div>
            <h1>Employee directory</h1>
            <p className="page-subtitle">Manage your team, roles, and employee records.</p>
          </div>
          <div className="heading-actions">
            <label className="action-dropdown" htmlFor="employee-action">
              <span>Employee action</span>
              <select id="employee-action" value="" onChange={chooseAction} disabled={loading || saving}>
                <option value="" disabled>Select an action</option>
                <option value="add">Add employee</option>
                <option value="all">Display all employees</option>
                <option value="id">Get employee by ID</option>
                <option value="hide" disabled={!showEmployees}>Hide employees</option>
              </select>
            </label>
          </div>
        </section>

        {showEmployees && <section className="metrics" aria-label="Employee statistics">
          <div className="metric">
            <span className="metric-icon metric-icon-green"><UsersRound size={17} /></span>
            <div><span className="metric-label">TEAM MEMBERS</span><strong>{loading ? "--" : employees.length}</strong></div>
          </div>
          <div className="metric">
            <span className="metric-icon metric-icon-coral"><BriefcaseBusiness size={17} /></span>
            <div><span className="metric-label">DESIGNATIONS</span><strong>{loading ? "--" : designations}</strong></div>
          </div>
          <div className="metric">
            <span className="metric-icon metric-icon-amber"><ArrowDownUp size={17} /></span>
            <div><span className="metric-label">AVERAGE SALARY</span><strong>{loading ? "--" : money.format(averageSalary)}</strong></div>
          </div>
          <span className="metrics-note"><ShieldCheck size={15} /> Records sync with MySQL</span>
        </section>}

        {error && (
          <div className="notice notice-error" role="alert">
            <AlertCircle size={17} /><span>{error}</span>
            <button className="icon-button notice-close" type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={17} /></button>
          </div>
        )}
        {notice && (
          <div className="notice notice-success" role="status">
            <Check size={17} /><span>{notice}</span>
            <button className="icon-button notice-close" type="button" onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={17} /></button>
          </div>
        )}

        {showEmployees && <section className="directory-panel" id="employee-directory" aria-labelledby="directory-title">
          <div className="directory-toolbar">
            <div className="directory-title-wrap">
              <h2 id="directory-title">All employees</h2>
              <span className="record-count">{employees.length}</span>
            </div>
            <label className="search-box">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, ID, or role"
                aria-label="Search employees"
              />
              {query && <button className="icon-button search-clear" type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}
            </label>
          </div>

          <div className="table-scroll">
            <table className="employee-table">
              <thead>
                <tr>
                  <th><button className="sort-heading" type="button" onClick={() => toggleSort("name")}>EMPLOYEE <ChevronDown size={13} className={sortBy === "name" && sortDirection === "desc" ? "sort-desc" : ""} /></button></th>
                  <th><button className="sort-heading" type="button" onClick={() => toggleSort("designation")}>DESIGNATION <ChevronDown size={13} className={sortBy === "designation" && sortDirection === "desc" ? "sort-desc" : ""} /></button></th>
                  <th><button className="sort-heading" type="button" onClick={() => toggleSort("age")}>AGE <ChevronDown size={13} className={sortBy === "age" && sortDirection === "desc" ? "sort-desc" : ""} /></button></th>
                  <th><button className="sort-heading" type="button" onClick={() => toggleSort("salary")}>SALARY <ChevronDown size={13} className={sortBy === "salary" && sortDirection === "desc" ? "sort-desc" : ""} /></button></th>
                  <th className="actions-heading">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="table-message" colSpan="5"><LoaderCircle className="spin" size={19} /> Loading employee records...</td></tr>
                ) : visibleEmployees.length === 0 ? (
                  <tr>
                    <td className="table-message empty-message" colSpan="5">
                      <CircleUserRound size={28} />
                      <strong>{query ? "No matching employees" : "No employees yet"}</strong>
                      <span>{query ? "Try a different search term." : "Add your first employee to start building the directory."}</span>
                      {!query && <button className="button button-primary button-small" type="button" onClick={openCreate}><Plus size={15} /> Add employee</button>}
                    </td>
                  </tr>
                ) : visibleEmployees.map((employee) => (
                  <tr key={employee.eid}>
                    <td>
                      <button className="employee-identity" type="button" onClick={() => openDetails(employee)}>
                        <span className="avatar" aria-hidden="true">{employee.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                        <span className="employee-name-block"><strong>{employee.name}</strong><small>EMP-{String(employee.eid).padStart(4, "0")}</small></span>
                      </button>
                    </td>
                    <td><span className="designation-value">{employee.designation}</span></td>
                    <td><span className="age-value">{employee.age}</span><span className="age-unit"> yrs</span></td>
                    <td className="salary-value">{money.format(employee.salary)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-button" type="button" title="View employee" aria-label={`View ${employee.name}`} onClick={() => openDetails(employee)}><Eye size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            <span>Showing <strong>{visibleEmployees.length}</strong> of <strong>{employees.length}</strong> employees</span>
            <button className="refresh-button" type="button" onClick={loadEmployees} disabled={loading}><ArrowDownUp size={14} /> Refresh list</button>
          </div>
        </section>}

        <footer className="workspace-footer"><span>PEOPLE.DESK <span className="footer-separator">/</span> EMPLOYEE MANAGEMENT</span><span>FastAPI <span className="footer-separator">·</span> MySQL</span></footer>
      </main>

      {panel && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setPanel(null); }}>
          <section className={`dialog ${panel === "details" ? "dialog-detail" : ""}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
            <div className="dialog-header">
              <div>
                <span className="dialog-kicker">{panel === "create" ? "NEW RECORD" : panel === "lookup" ? "EMPLOYEE LOOKUP" : "EMPLOYEE PROFILE"}</span>
                <h2 id="dialog-title">{panel === "create" ? "Add employee" : panel === "lookup" ? "Get employee by ID" : activeEmployee.name}</h2>
              </div>
              <button className="icon-button dialog-close" type="button" onClick={() => setPanel(null)} disabled={saving} aria-label="Close dialog"><X size={19} /></button>
            </div>

            {panel === "lookup" && (
              <form className="employee-form" onSubmit={findEmployee} noValidate>
                <Field label="Employee ID" name="eid" value={lookupId} onChange={(event) => { setLookupId(event.target.value); setFieldErrors({}); }} error={fieldErrors.eid} placeholder="e.g. 1001" type="number" min="1" disabled={saving} />
                <div className="dialog-actions">
                  <button className="button button-quiet" type="button" onClick={() => setPanel(null)} disabled={saving}>Cancel</button>
                  <button className="button button-primary" type="submit" disabled={saving}>
                    {saving ? <LoaderCircle className="spin" size={16} /> : <Search size={16} />}
                    {saving ? "Searching..." : "Find employee"}
                  </button>
                </div>
              </form>
            )}

            {panel === "create" && (
              <form className="employee-form" onSubmit={saveEmployee} noValidate>
                <Field label="Employee ID" name="eid" value={activeEmployee.eid} onChange={updateField} error={fieldErrors.eid} placeholder="e.g. 1001" type="number" min="1" hint="Enter a unique ID. It will not be generated automatically." />
                <Field label="Full name" name="name" value={activeEmployee.name} onChange={updateField} error={fieldErrors.name} placeholder="e.g. Asha Kumar" maxLength={100} />
                <div className="form-two-col">
                  <Field label="Age" name="age" value={activeEmployee.age} onChange={updateField} error={fieldErrors.age} placeholder="e.g. 32" type="number" min="18" max="100" />
                  <Field label="Salary (INR)" name="salary" value={activeEmployee.salary} onChange={updateField} error={fieldErrors.salary} placeholder="e.g. 75000" type="number" min="0" step="0.01" />
                </div>
                <Field label="Designation" name="designation" value={activeEmployee.designation} onChange={updateField} error={fieldErrors.designation} placeholder="e.g. Software Engineer" maxLength={100} />
                <div className="dialog-actions">
                  <button className="button button-quiet" type="button" onClick={() => setPanel(null)} disabled={saving}>Cancel</button>
                  <button className="button button-primary" type="submit" disabled={saving}>
                    {saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}
                    {saving ? "Saving..." : "Add employee"}
                  </button>
                </div>
              </form>
            )}

            {panel === "details" && (
              <div className="detail-content">
                <div className="detail-profile">
                  <span className="avatar avatar-large">{activeEmployee.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                  <div><h3>{activeEmployee.name}</h3><span>EMP-{String(activeEmployee.eid).padStart(4, "0")}</span></div>
                </div>
                <dl className="detail-list">
                  <div><dt>Designation</dt><dd>{activeEmployee.designation}</dd></div>
                  <div><dt>Age</dt><dd>{activeEmployee.age} years</dd></div>
                  <div><dt>Salary</dt><dd>{money.format(activeEmployee.salary)}</dd></div>
                </dl>
                <div className="dialog-actions">
                  <button className="button button-quiet" type="button" onClick={() => setPanel(null)}>Close</button>
                </div>
              </div>
            )}

          </section>
        </div>
      )}
    </div>
  );
}

function Field({ label, name, value, onChange, error, hint, ...inputProps }) {
  const inputId = `employee-${name}`;
  return (
    <div className={`form-field ${error ? "has-error" : ""}`}>
      <label htmlFor={inputId}>{label}<span className="required-marker">*</span></label>
      <input id={inputId} name={name} value={value} onChange={onChange} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined} required {...inputProps} />
      {error && <span className="field-error" id={`${inputId}-error`}>{error}</span>}
      {!error && hint && <span className="field-hint" id={`${inputId}-hint`}>{hint}</span>}
    </div>
  );
}

export default App;