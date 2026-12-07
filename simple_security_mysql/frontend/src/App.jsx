import { useCallback, useState } from 'react'
import AuthPage from './AuthPage.jsx'
import Employees from './Employees.jsx'

export default function App() {
  // Credentials stay in memory only; a page refresh requires logging in again.
  const [auth, setAuth] = useState(null)
  const logout = useCallback(() => setAuth(null), [])

  return auth ? <Employees auth={auth} onLogout={logout} /> : <AuthPage onLogin={setAuth} />
}
