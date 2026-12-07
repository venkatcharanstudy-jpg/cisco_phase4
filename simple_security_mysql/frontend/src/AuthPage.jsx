import { useState } from 'react'
import { api } from './api.js'

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  function switchMode(next) {
    setMode(next)
    setError('')
    setNotice('')
    setPassword('')
    setConfirm('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (isRegister && password !== confirm) {
      setError('Passwords do not match')
      return
    }

    setBusy(true)
    try {
      if (isRegister) {
        await api.register({ username, password })
        switchMode('login')
        setNotice('Registration successful. Please log in.')
      } else {
        const auth = { username, password }
        const user = await api.login(auth)
        onLogin({ ...auth, username: user.username })
      }
    } catch (err) {
      setError(
        err.status === 401
          ? 'Invalid credentials. Only registered users can log in.'
          : err.message,
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <form className="card" onSubmit={handleSubmit}>
        <h1>{isRegister ? 'Create account' : 'Sign in'}</h1>

        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            minLength={isRegister ? 3 : undefined}
            pattern={isRegister ? '[A-Za-z0-9_.\\-]+' : undefined}
            title={isRegister ? 'Letters, numbers, dot, underscore or hyphen' : undefined}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            minLength={isRegister ? 6 : undefined}
            required
          />
        </label>

        {isRegister && (
          <label>
            Confirm password
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Register' : 'Login'}
        </button>

        <p className="switch">
          {isRegister ? 'Already registered?' : 'New user?'}{' '}
          <button
            type="button"
            className="link"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </form>
    </main>
  )
}
