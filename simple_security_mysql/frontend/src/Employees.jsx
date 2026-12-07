import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

const EMPTY = { id: '', name: '', age: '', department: '', salary: '' }

export default function Employees({ auth, onLogout }) {
  const [employees, setEmployees] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleError = useCallback(
    (err) => {
      if (err.status === 401) onLogout()
      else setError(err.message)
    },
    [onLogout],
  )

  const load = useCallback(async () => {
    try {
      setEmployees(await api.listEmployees(auth))
    } catch (err) {
      handleError(err)
    }
  }, [auth, handleError])

  useEffect(() => {
    load()
  }, [load])

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value })
  }

  function resetForm() {
    setForm(EMPTY)
    setEditingId(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const body = {
      name: form.name.trim(),
      age: Number(form.age),
      department: form.department.trim(),
      salary: form.salary,
    }
    try {
      if (editingId === null) {
        await api.createEmployee(auth, { id: Number(form.id), ...body })
      } else {
        await api.updateEmployee(auth, editingId, body)
      }
      resetForm()
      await load()
    } catch (err) {
      handleError(err)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(employee) {
    setError('')
    setEditingId(employee.id)
    setForm({ ...employee, id: String(employee.id) })
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete employee ${id}?`)) return
    setError('')
    try {
      await api.deleteEmployee(auth, id)
      if (editingId === id) resetForm()
      await load()
    } catch (err) {
      handleError(err)
    }
  }

  return (
    <main className="dashboard">
      <header>
        <h1>Employees</h1>
        <div>
          <span className="user">Signed in as {auth.username}</span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <form className="card employee-form" onSubmit={handleSubmit}>
        <h2>{editingId === null ? 'Add employee' : `Edit employee ${editingId}`}</h2>
        <div className="grid">
          <label>
            Employee ID
            <input
              type="number"
              min="1"
              max="2147483647"
              value={form.id}
              onChange={update('id')}
              disabled={editingId !== null}
              required
            />
          </label>
          <label>
            Name
            <input value={form.name} onChange={update('name')} maxLength={255} required />
          </label>
          <label>
            Age
            <input type="number" min="0" max="150" value={form.age} onChange={update('age')} required />
          </label>
          <label>
            Department
            <input value={form.department} onChange={update('department')} maxLength={255} required />
          </label>
          <label>
            Salary
            <input type="number" min="0" step="0.01" value={form.salary} onChange={update('salary')} required />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {editingId === null ? 'Add' : 'Save'}
          </button>
          {editingId !== null && (
            <button type="button" className="secondary" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="card">
        {employees.length === 0 ? (
          <p>No employees yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Age</th>
                <th>Department</th>
                <th>Salary</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>{e.id}</td>
                  <td>{e.name}</td>
                  <td>{e.age}</td>
                  <td>{e.department}</td>
                  <td>{e.salary}</td>
                  <td>
                    <div className="row-actions">
                      <button className="secondary" onClick={() => startEdit(e)}>Edit</button>
                      <button className="danger" onClick={() => handleDelete(e.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
