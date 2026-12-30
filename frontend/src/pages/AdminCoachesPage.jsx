import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { toggleAdminCoachAvailability } from '../services/adminApi'

const EMPTY_FORM = {
  nama: '',
  email: '',
  password: '',
  noHp: '',
  spesialisasi: '',
  bio: '',
  ketersediaan: true,
}

export default function AdminCoachesPage({
  coaches,
  loading,
  error,
  useMock,
  onEnableMock,
  onRetry,
  onToggleAvailability,
  onSaveCoach,
  onDeleteCoach,
}) {
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [togglingId, setTogglingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  function openAddForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFeedback('')
    setActionError('')
    setShowForm(true)
  }

  function openEditForm(coach) {
    setEditingId(coach.idCoach)
    setForm({
      nama: coach.nama || '',
      email: coach.email || '',
      password: '',
      noHp: coach.noHp || '',
      spesialisasi: coach.spesialisasi || '',
      bio: coach.bio || '',
      ketersediaan: Boolean(coach.ketersediaan),
    })
    setFeedback('')
    setActionError('')
    setShowForm(true)
  }

  function closeForm() {
    if (submitting) return
    setShowForm(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setActionError('')
  }

  async function handleToggle(coach) {
    if (togglingId !== null || submitting || deletingId !== null) return
    setFeedback('')
    setActionError('')
    const nextValue = !coach.ketersediaan
    setTogglingId(coach.idCoach)

    try {
      if (!useMock) {
        await toggleAdminCoachAvailability(coach.idCoach, nextValue)
      }
      if (onToggleAvailability) onToggleAvailability(coach.idCoach, nextValue)
      setFeedback(
        useMock
          ? `Status ${coach.nama} diperbarui (mode mock).`
          : `Status ketersediaan ${coach.nama} diperbarui di database.`
      )
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setTogglingId(null)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    setFeedback('')
    setActionError('')

    const nama = form.nama.trim()
    const spesialisasi = form.spesialisasi.trim()
    const email = form.email.trim()
    const password = form.password.trim()
    const noHp = form.noHp.trim()
    const bio = form.bio.trim()

    if (!nama || !spesialisasi) {
      setActionError('Nama coach dan spesialisasi wajib diisi.')
      return
    }

    if (!editingId && password && password.length < 8) {
      setActionError('Password minimal 8 karakter.')
      return
    }

    const payload = {
      nama,
      email,
      noHp,
      spesialisasi,
      bio,
      ketersediaan: Boolean(form.ketersediaan),
    }
    if (!editingId && password) {
      payload.password = password
    }

    setSubmitting(true)
    try {
      if (onSaveCoach) {
        await onSaveCoach(payload, editingId)
      }

      setFeedback(
        editingId
          ? useMock
            ? 'Data coach diperbarui (mode mock).'
            : 'Data coach berhasil diperbarui di database.'
          : useMock
            ? 'Coach baru ditambahkan (mode mock).'
            : 'Coach baru berhasil disimpan ke database.'
      )
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmDelete(idCoach) {
    if (deletingId !== null || submitting) return

    setFeedback('')
    setActionError('')
    setDeletingId(idCoach)

    try {
      if (onDeleteCoach) {
        await onDeleteCoach(idCoach)
      }
      setConfirmDeleteId(null)
      setFeedback(
        useMock
          ? 'Data coach dihapus (mode mock).'
          : 'Data coach berhasil dihapus dari database.'
      )
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return <div className="gy-state-box">Memuat daftar personal coach...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Data Coach</p>
        <p>{error}</p>
        <div className="gy-state-actions">
          {onRetry && (
            <button type="button" className="gy-btn gy-btn--primary gy-btn--small" onClick={onRetry}>
              Coba Lagi
            </button>
          )}
          {onEnableMock && (
            <button type="button" className="gy-btn gy-btn--secondary gy-btn--small" onClick={onEnableMock}>
              Lihat dengan Data Mock
            </button>
          )}
        </div>
      </div>
    )
  }

  const keyword = query.trim().toLowerCase()
  const filtered = coaches.filter((c) => {
    if (!keyword) return true
    return (
      String(c.nama || '').toLowerCase().includes(keyword) ||
      String(c.spesialisasi || '').toLowerCase().includes(keyword) ||
      String(c.email || '').toLowerCase().includes(keyword)
    )
  })

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan data mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      {feedback && (
        <div className="gy-banner gy-banner--success">
          <span>{feedback}</span>
        </div>
      )}

      {actionError && (
        <div className="gy-banner gy-banner--error">
          <span>{actionError}</span>
        </div>
      )}

      <div className="gy-toolbar">
        <div className="gy-search-wrap">
          <input
            type="search"
            className="gy-input"
            placeholder="Cari nama atau spesialisasi coach..."
            aria-label="Cari coach"
            value={query}
            disabled={submitting || deletingId !== null}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="gy-btn gy-btn--primary gy-btn--small"
          disabled={submitting || deletingId !== null}
          onClick={openAddForm}
        >
          + Tambah Coach
        </button>
      </div>

      {showForm && (
        <form className="gy-card gy-form-card" onSubmit={handleSubmit}>
          <h2 className="gy-card-title">{editingId ? 'Edit Data Coach' : 'Tambah Personal Coach'}</h2>

          <div className="gy-form-grid-2">
            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-coach-nama">Nama Coach</label>
              <input
                id="gy-coach-nama"
                type="text"
                className="gy-input"
                disabled={submitting}
                value={form.nama}
                onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-coach-spes">Spesialisasi</label>
              <input
                id="gy-coach-spes"
                type="text"
                className="gy-input"
                placeholder="Contoh: Kardio & Kekuatan"
                disabled={submitting}
                value={form.spesialisasi}
                onChange={(e) => setForm((prev) => ({ ...prev, spesialisasi: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-coach-email">Email</label>
              <input
                id="gy-coach-email"
                type="email"
                className="gy-input"
                placeholder="Opsional (otomatis jika dikosongkan)"
                disabled={submitting}
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-coach-hp">No. HP</label>
              <input
                id="gy-coach-hp"
                type="text"
                className="gy-input"
                disabled={submitting}
                value={form.noHp}
                onChange={(e) => setForm((prev) => ({ ...prev, noHp: e.target.value }))}
              />
            </div>

            {!editingId && (
              <div className="gy-field">
                <label className="gy-label" htmlFor="gy-coach-password">Password (Opsional)</label>
                <input
                  id="gy-coach-password"
                  type="password"
                  className="gy-input"
                  placeholder="Minimal 8 karakter"
                  disabled={submitting}
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                />
              </div>
            )}
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-coach-admin-bio">Bio Singkat</label>
            <textarea
              id="gy-coach-admin-bio"
              className="gy-textarea gy-textarea--bio"
              disabled={submitting}
              value={form.bio}
              onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
            />
          </div>

          <div className="gy-field">
            <span className="gy-label">Ketersediaan Awal</span>
            <label className="gy-toggle-row">
              <button
                type="button"
                role="switch"
                aria-checked={form.ketersediaan}
                className={`gy-switch ${form.ketersediaan ? 'gy-switch--on' : ''}`}
                disabled={submitting}
                onClick={() => setForm((prev) => ({ ...prev, ketersediaan: !prev.ketersediaan }))}
              >
                <span className="gy-switch-thumb" />
              </button>
              <span>{form.ketersediaan ? 'Tersedia untuk sesi baru' : 'Tidak tersedia'}</span>
            </label>
          </div>

          <div className="gy-form-actions">
            <button type="submit" className="gy-btn gy-btn--primary" disabled={submitting}>
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Coach'}
            </button>
            <button type="button" className="gy-btn gy-btn--secondary" disabled={submitting} onClick={closeForm}>
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="gy-table-wrap">
        <table className="gy-table">
          <thead>
            <tr>
              <th>Coach</th>
              <th>Spesialisasi</th>
              <th>Status</th>
              <th>Ketersediaan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  {keyword ? `Coach "${query}" tidak ditemukan.` : 'Belum ada data personal coach.'}
                </td>
              </tr>
            ) : (
              filtered.map((coach) => {
                const isDeleting = deletingId === coach.idCoach
                const isToggling = togglingId === coach.idCoach
                const rowBusy = submitting || deletingId !== null || isToggling

                return (
                  <tr key={coach.idCoach}>
                    <td>
                      <span className="gy-cell-strong">{coach.nama || `Coach #${coach.idCoach}`}</span>
                      <span className="gy-cell-sub">
                        {coach.email || coach.noHp || `ID Pengguna: ${coach.idPengguna ?? '-'}`}
                      </span>
                    </td>
                    <td>
                      {coach.spesialisasi}
                      {coach.bio && <span className="gy-cell-sub">{coach.bio}</span>}
                    </td>
                    <td>
                      <StatusBadge
                        status={coach.ketersediaan ? 'AVAILABLE' : 'UNAVAILABLE'}
                        tone="soft"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`gy-switch ${coach.ketersediaan ? 'gy-switch--on' : ''}`}
                        role="switch"
                        aria-checked={Boolean(coach.ketersediaan)}
                        aria-label={`Ubah ketersediaan ${coach.nama || coach.idCoach}`}
                        disabled={rowBusy}
                        onClick={() => handleToggle(coach)}
                      >
                        <span className="gy-switch-thumb" />
                      </button>
                    </td>
                    <td>
                      {confirmDeleteId === coach.idCoach ? (
                        <div className="gy-confirm-inline">
                          <span>Hapus?</span>
                          <button
                            type="button"
                            className="gy-action-link gy-action-link--danger"
                            disabled={isDeleting}
                            onClick={() => handleConfirmDelete(coach.idCoach)}
                          >
                            {isDeleting ? '...' : 'Ya'}
                          </button>
                          <button
                            type="button"
                            className="gy-action-link"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="gy-row-actions">
                          <button
                            type="button"
                            className="gy-action-link gy-action-link--primary"
                            disabled={rowBusy}
                            onClick={() => openEditForm(coach)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="gy-action-link gy-action-link--danger"
                            disabled={rowBusy}
                            onClick={() => {
                              setFeedback('')
                              setActionError('')
                              setConfirmDeleteId(coach.idCoach)
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!useMock && (
        <p className="gy-helper-text">
          Daftar, toggle ketersediaan, tambah, edit, dan hapus profil coach terhubung ke endpoint /api/admin/coaches di backend.
        </p>
      )}
    </section>
  )
}