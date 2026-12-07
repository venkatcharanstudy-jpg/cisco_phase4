const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

function basicAuth({ username, password }) {
  const bytes = new TextEncoder().encode(`${username}:${password}`)
  return `Basic ${btoa(String.fromCharCode(...bytes))}`
}

async function request(path, { auth, method = 'GET', body } = {}) {
  const headers = {}
  if (auth) headers.Authorization = basicAuth(auth)
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the API server')
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    const message = Array.isArray(detail)
      ? detail.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join(', ')
      : detail || `Request failed (${response.status})`
    const error = new Error(message)
    error.status = response.status
    throw error
  }
  return data
}

export const api = {
  register: (user) => request('/register', { method: 'POST', body: user }),
  login: (auth) => request('/login', { method: 'POST', auth }),
  listEmployees: (auth) => request('/employees', { auth }),
  createEmployee: (auth, employee) =>
    request('/employees', { method: 'POST', auth, body: employee }),
  updateEmployee: (auth, id, employee) =>
    request(`/employees/${id}`, { method: 'PUT', auth, body: employee }),
  deleteEmployee: (auth, id) =>
    request(`/employees/${id}`, { method: 'DELETE', auth }),
}
