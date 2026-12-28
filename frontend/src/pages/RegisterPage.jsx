import { useState } from 'react'
import { getErrorMessage } from '../services/apiClient'
import { registerMember } from '../services/authApi'

export default function RegisterPage({ onRegister, onShowLogin }) {
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [noHp, setNoHp] = useState('')
  const [jenisKelamin, setJenisKelamin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await registerMember({
        nama: nama.trim(),
        email: email.trim(),
        password,
        noHp: noHp.trim() || null,
        jenisKelamin: jenisKelamin || null,
      })
      onRegister(user)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="gy-auth-page">
      <section className="gy-auth-card" aria-labelledby="register-title">
        <p className="gy-auth-brand">GYM YAM</p>
        <h1 id="register-title" className="gy-auth-title">Buat akun member</h1>
        <p className="gy-auth-subtitle">Daftar untuk mulai menggunakan layanan Gym YAM.</p>
        <form onSubmit={handleSubmit}>
          <div className="gy-field">
            <label className="gy-label" htmlFor="register-name">Nama</label>
            <input
              id="register-name"
              className="gy-input"
              autoComplete="name"
              value={nama}
              onChange={(event) => setNama(event.target.value)}
              required
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="register-email">Email</label>
            <input
              id="register-email"
              className="gy-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="register-password">Password</label>
            <input
              id="register-password"
              className="gy-input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="register-phone">Nomor HP (opsional)</label>
            <input
              id="register-phone"
              className="gy-input"
              type="tel"
              autoComplete="tel"
              value={noHp}
              onChange={(event) => setNoHp(event.target.value)}
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="register-gender">Jenis kelamin (opsional)</label>
            <select
              id="register-gender"
              className="gy-input"
              value={jenisKelamin}
              onChange={(event) => setJenisKelamin(event.target.value)}
            >
              <option value="">Pilih jika ingin diisi</option>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          {error && <p className="gy-auth-error" role="alert">{error}</p>}
          <button className="gy-btn gy-btn--primary gy-btn--full" type="submit" disabled={loading}>
            {loading ? 'Mendaftarkan...' : 'Daftar'}
          </button>
        </form>
        <p className="gy-auth-switch">
          Sudah punya akun?{' '}
          <button type="button" className="gy-auth-link" onClick={onShowLogin}>
            Masuk
          </button>
        </p>
      </section>
    </main>
  )
}
