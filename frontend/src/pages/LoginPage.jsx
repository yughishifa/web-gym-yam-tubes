import { useState } from 'react'
import { getErrorMessage } from '../services/apiClient'
import { login } from '../services/authApi'

export default function LoginPage({ onLogin, onShowRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await login(email.trim(), password)
      if (!user || !['MEMBER', 'COACH', 'ADMIN'].includes(String(user.role).toUpperCase())) {
        throw new Error('Akun tidak memiliki role yang valid.')
      }
      onLogin(user)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="gy-auth-page">
      <section className="gy-auth-card" aria-labelledby="login-title">
        <p className="gy-auth-brand">GYM YAM</p>
        <h1 id="login-title" className="gy-auth-title">Masuk ke akun</h1>
        <p className="gy-auth-subtitle">Gunakan email dan password akun Gym YAM kamu.</p>
        <form onSubmit={handleSubmit}>
          <div className="gy-field">
            <label className="gy-label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="gy-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="gy-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {error && <p className="gy-auth-error" role="alert">{error}</p>}
          <button className="gy-btn gy-btn--primary gy-btn--full" type="submit" disabled={loading}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
        <p className="gy-auth-switch">
          Belum punya akun?{' '}
          <button type="button" className="gy-auth-link" onClick={onShowRegister}>
            Daftar sebagai member
          </button>
        </p>
      </section>
    </main>
  )
}
