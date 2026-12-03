import { useEffect, useRef, useState } from 'react';
import { ArrowDownUp, ArrowRight, Building2, Check, ChevronLeft, ChevronRight, CircleAlert, Layers3, LoaderCircle, Mail, Plus, RefreshCw, Search, Users, X } from 'lucide-react';
import { api } from './api.js';

const PAGE_SIZE = 8;
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

function Modal({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="modal-title">
    <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog" title="Close"><X size={20} /></button></div>
    {children}
  </dialog>;
}

function CreateForm({ kind, departments, onClose, onCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const employee = kind === 'employee';
  const close = () => { if (!busy) onClose(); };
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = values.get('name').trim();
    if (!name) { setError('Enter a name that is not only spaces.'); return; }
    setBusy(true);
    setError('');
    try {
      const payload = employee
        ? { name, email: values.get('email').trim(), department_id: Number(values.get('department_id')) }
        : { name };
      const record = await (employee ? api.addEmployee(payload) : api.addDepartment(payload));
      onCreated(record, kind);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <Modal title={`Add ${kind}`} onClose={close}>
    <form onSubmit={submit}>
      <label>{employee ? 'Full name' : 'Department name'}<input name="name" placeholder={employee ? 'e.g. Alex Morgan' : 'e.g. Engineering'} required maxLength={100} autoFocus disabled={busy} /></label>
      {employee && <>
        <label>Email address<input name="email" type="email" placeholder="alex@company.com" required maxLength={254} disabled={busy} /></label>
        <label>Department<select name="department_id" required defaultValue="" disabled={busy}><option value="" disabled>Select department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
      </>}
      {error && <div className="notice error" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close} disabled={busy}>Cancel</button><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Plus size={17} />}{busy ? 'Saving...' : `Add ${kind}`}</button></div>
    </form>
  </Modal>;
}

export default function App() {
  const [view, setView] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');

  async function load() {
    setLoading(true);
    const results = await Promise.allSettled([api.employees(), api.departments()]);
    const failures = {};
    results.forEach((result, index) => {
      const resource = index === 0 ? 'employees' : 'departments';
      if (result.status === 'fulfilled') (index === 0 ? setEmployees : setDepartments)(result.value);
      else failures[resource] = result.reason.message;
    });
    setErrors(failures);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  const isEmployees = view === 'employees';
  const departmentName = (id) => departments.find((department) => department.id === id)?.name || `Department #${id}`;
  const departmentCount = (id) => employees.filter((employee) => employee.department_id === id).length;
  const term = query.trim().toLowerCase();
  const records = (isEmployees ? employees : departments).filter((record) => {
    const text = isEmployees ? `${record.name} ${record.email} ${record.id} ${departmentName(record.department_id)}` : `${record.name} ${record.id}`;
    return text.toLowerCase().includes(term) && (!isEmployees || !filter || record.department_id === Number(filter));
  }).sort((first, second) => sort === 'name' ? first.name.localeCompare(second.name) : second.id - first.id);
  const pageCount = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = records.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasErrors = Object.keys(errors).length > 0;
  const activeError = errors[view];

  function navigate(next) {
    setView(next); setQuery(''); setFilter(''); setPage(1); setSelected(null);
  }
  function created(record, kind) {
    if (kind === 'employee') setEmployees((previous) => [...previous, record]);
    else setDepartments((previous) => [...previous, record]);
    setCreating(null); setQuery(''); setFilter(''); setPage(1); setSort('newest');
    setMessage(`${record.name} was added successfully.`);
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate('employees'); }}><span className="brand-mark"><Layers3 size={24} /></span><span>people<span className="brand-light">desk</span><small>WORKSPACE</small></span></a>
      <div className="nav-label">ORGANIZATION</div>
      <nav aria-label="Main navigation">
        <button className={isEmployees ? 'nav-item active' : 'nav-item'} onClick={() => navigate('employees')} aria-current={isEmployees ? 'page' : undefined}><Users size={19} /><span>Employees</span><span className="nav-count">{errors.employees ? '-' : employees.length}</span></button>
        <button className={!isEmployees ? 'nav-item active' : 'nav-item'} onClick={() => navigate('departments')} aria-current={!isEmployees ? 'page' : undefined}><Building2 size={19} /><span>Departments</span><span className="nav-count">{errors.departments ? '-' : departments.length}</span></button>
      </nav>
      <div className="sidebar-bottom"><span className="workspace-icon">W</span><div>My organization<small>Local workspace</small></div></div>
    </aside>

    <div className="main-shell">
      <header className="topbar"><div>Workspace <ChevronRight size={14} /><strong>{isEmployees ? 'Employees' : 'Departments'}</strong></div><span className={`connection ${hasErrors ? 'offline' : ''}`}><span />{loading ? 'Connecting' : hasErrors ? 'Connection issue' : 'Gateway connected'}</span></header>
      <main>
        <div className="page-heading"><div><div className="eyebrow">YOUR ORGANIZATION, CONNECTED</div><h1>{isEmployees ? 'People directory' : 'Departments'}</h1><p>{isEmployees ? 'A place for everyone on your team.' : 'The teams that make things happen.'}</p></div><button className="button primary" onClick={() => setCreating(isEmployees ? 'employee' : 'department')} disabled={loading || Boolean(activeError) || (isEmployees && (Boolean(errors.departments) || !departments.length))}><Plus size={18} />Add {isEmployees ? 'employee' : 'department'}</button></div>

        <section className="metrics" aria-label="Organization summary">
          <div className="metric"><span className="metric-icon mint"><Users size={21} /></span><div><span>Total employees</span><strong>{loading ? '...' : errors.employees ? '-' : employees.length}<small>People</small></strong></div></div>
          <div className="metric"><span className="metric-icon peach"><Building2 size={21} /></span><div><span>Departments</span><strong>{loading ? '...' : errors.departments ? '-' : departments.length}<small>Teams</small></strong></div></div>
          <div className="metric"><span className="metric-icon lavender"><Layers3 size={21} /></span><div><span>Workspace status</span><strong className="status-metric">{loading ? 'Connecting' : hasErrors ? 'Needs attention' : 'Connected'}<small>API gateway</small></strong></div></div>
        </section>

        {message && <div className="notice success" role="status"><Check size={18} /><span>{message}</span><button className="icon-button" onClick={() => setMessage('')} aria-label="Dismiss notification" title="Dismiss"><X size={17} /></button></div>}
        {hasErrors && <div className="notice error" role="alert"><CircleAlert size={19} /><div>{Object.entries(errors).map(([resource, error]) => <p key={resource}><strong>{resource === 'employees' ? 'Employees' : 'Departments'}:</strong> {error}</p>)}<small>Previously loaded records, if shown, may be out of date.</small></div></div>}
        {!loading && !errors.departments && !departments.length && isEmployees && <div className="notice tip"><Building2 size={19} /><span>Create a department before adding your first employee.</span><button className="text-button" onClick={() => setCreating('department')}>Add department <ArrowRight size={16} /></button></div>}

        <section className="directory" aria-label={isEmployees ? 'Employee directory' : 'Department directory'}>
          <div className="section-heading"><h2>{isEmployees ? 'All employees' : 'All departments'} <span>{records.length}</span></h2><button className="icon-button" title="Refresh directory" aria-label="Refresh directory" onClick={load} disabled={loading}><RefreshCw size={18} className={loading ? 'spin' : ''} /></button></div>
          <div className="toolbar"><div className="search-field"><Search size={18} /><input type="search" aria-label={isEmployees ? 'Search employees' : 'Search departments'} placeholder={isEmployees ? 'Search by name, email or ID...' : 'Search departments...'} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></div><div className="filters">{isEmployees && <select aria-label="Filter by department" value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}><option value="">All departments</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select>}<label className="sort-field"><ArrowDownUp size={15} /><select aria-label="Sort records" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="newest">Newest first</option><option value="name">Name A-Z</option></select></label></div></div>

          <div className="table-wrap"><table><thead><tr><th>{isEmployees ? 'EMPLOYEE' : 'DEPARTMENT'}</th>{isEmployees ? <><th>EMAIL ADDRESS</th><th>DEPARTMENT</th></> : <th>EMPLOYEES</th>}<th>ID</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>
            {!loading && visible.map((record) => <tr key={record.id}><td><button className="person-button" onClick={() => setSelected(record)}><span className={`avatar tone-${record.id % 4}`}>{isEmployees ? initials(record.name) : <Building2 size={20} />}</span><span>{record.name}</span></button></td>{isEmployees ? <><td className="email-cell">{record.email}</td><td><span className="department-badge">{departmentName(record.department_id)}</span></td></> : <td>{errors.employees ? 'Unavailable' : `${departmentCount(record.id)} people`}</td>}<td className="id-cell">#{String(record.id).padStart(3, '0')}</td><td><button className="icon-button" aria-label={`View ${record.name}`} title="View details" onClick={() => setSelected(record)}><ArrowRight size={17} /></button></td></tr>)}
          </tbody></table></div>
          {(loading || !visible.length) && <div className="empty-state">{loading ? <LoaderCircle size={30} className="spin" /> : activeError ? <CircleAlert size={30} /> : isEmployees ? <Users size={30} /> : <Building2 size={30} />}<h3>{loading ? 'Loading your workspace...' : activeError ? 'Directory unavailable' : query || filter ? 'No matching records' : isEmployees ? 'Your team starts here' : 'Make room for your teams'}</h3><p>{loading ? 'Fetching records from the gateway.' : activeError ? 'Check the connection and refresh to try again.' : query || filter ? 'Try another search or department.' : isEmployees ? 'Add your first employee to the directory.' : 'Add your first department to get started.'}</p>{!loading && (query || filter) && <button className="button secondary" onClick={() => { setQuery(''); setFilter(''); setPage(1); }}>Clear filters</button>}</div>}
          <footer className="table-footer"><span>{loading ? 'Loading records' : records.length ? `${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, records.length)} of ${records.length} ${view}` : `0 ${view}`}</span><div><button className="icon-button" title="Previous page" aria-label="Previous page" disabled={currentPage === 1 || loading} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={18} /></button><span>Page {currentPage} of {pageCount}</span><button className="icon-button" title="Next page" aria-label="Next page" disabled={currentPage === pageCount || loading} onClick={() => setPage(currentPage + 1)}><ChevronRight size={18} /></button></div></footer>
        </section>
        <footer className="page-footer"><span><Layers3 size={14} /> People Desk</span><span>One workspace. Every team.</span></footer>
      </main>
    </div>
    {creating && <CreateForm kind={creating} departments={departments} onClose={() => setCreating(null)} onCreated={created} />}
    {selected && <Modal title={isEmployees ? 'Employee details' : 'Department details'} onClose={() => setSelected(null)}><div className="profile"><span className={`avatar large tone-${selected.id % 4}`}>{isEmployees ? initials(selected.name) : <Building2 size={28} />}</span><h3>{selected.name}</h3><span className="id-cell">Record #{selected.id}</span></div><dl>{isEmployees ? <><div><dt><Mail size={16} /> Email address</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div><div><dt><Building2 size={16} /> Department</dt><dd>{departmentName(selected.department_id)}</dd></div></> : <div><dt><Users size={16} /> Employees</dt><dd>{errors.employees ? 'Unavailable' : departmentCount(selected.id)}</dd></div>}</dl>{!isEmployees && <div className="modal-actions"><button className="button primary" onClick={() => { navigate('employees'); setFilter(String(selected.id)); }}>View employees <ArrowRight size={17} /></button></div>}</Modal>}
  </div>;
}