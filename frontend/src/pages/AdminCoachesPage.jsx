import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { toggleCoachAvailabilityAdmin } from '../services/adminApi'

const EMPTY_FORM = {
  nama: '',
  email: '',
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
    setShowForm(false)
    setEditingId(null)
    setActionError('')
  }

  async function handleToggle(coach) {
    setFeedback('')
    setActionError('')
    const nextValue = !coach.ketersediaan
    setTogglingId(coach.idCoach)

    try {
      if (!useMock) {
        await toggleCoachAvailabilityAdmin(coach.idCoach, nextValue)
      }
      if (onToggleAvailability) onToggleAvailability(coach.idCoach, nextValue)
      setFeedback(
        useMock
          ? `Status ${coach.nama} diperbarui (mode mock).`
          : `Status ketersediaan ${coach.nama} diperbarui di backend.`
      )
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setTogglingId(null)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    setFeedback('')
    setActionError('')

    if (!form.nama.trim() || !form.spesialisasi.trim()) {
      setActionError('Nama coach dan spesialisasi wajib diisi.')
      return
    }

    if (onSaveCoach) {
      onSaveCoach(
        {
          nama: form.nama.trim(),
          email: form.email.trim(),
          noHp: form.noHp.trim(),
          spesialisasi: form.spesialisasi.trim(),
          bio: form.bio.trim(),
          ketersediaan: Boolean(form.ketersediaan),
        },
        editingId
      )
    }

    setFeedback(
      editingId
        ? 'Data coach diperbarui (penyimpanan lokal).'
        : 'Coach baru ditambahkan (penyimpanan lokal).'
    )
    closeForm()
  }

  function handleConfirmDelete(idCoach) {
    if (onDeleteCoach) onDeleteCoach(idCoach)
    setConfirmDeleteId(null)
    setFeedback('Data coach dihapus (penyimpanan lokal).')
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
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="gy-btn gy-btn--primary gy-btn--small" onClick={openAddForm}>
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
                value={form.noHp}
                onChange={(e) => setForm((prev) => ({ ...prev, noHp: e.target.value }))}
              />
            </div>
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-coach-admin-bio">Bio Singkat</label>
            <textarea
              id="gy-coach-admin-bio"
              className="gy-textarea gy-textarea--bio"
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
                onClick={() => setForm((prev) => ({ ...prev, ketersediaan: !prev.ketersediaan }))}
              >
                <span className="gy-switch-thumb" />
              </button>
              <span>{form.ketersediaan ? 'Tersedia untuk sesi baru' : 'Tidak tersedia'}</span>
            </label>
          </div>

          <div className="gy-form-actions">
            <button type="submit" className="gy-btn gy-btn--primary">
              {editingId ? 'Simpan Perubahan' : 'Simpan Coach'}
            </button>
            <button type="button" className="gy-btn gy-btn--secondary" onClick={closeForm}>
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
              filtered.map((coach) => (
                <tr key={coach.idCoach}>
                  <td>
                    <span className="gy-cell-strong">{coach.nama || `Coach #${coach.idCoach}`}</span>
                    <span className="gy-cell-sub">{coach.email || coach.noHp || `ID Pengguna: ${coach.idPengguna ?? '-'}`}</span>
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
                      disabled={togglingId === coach.idCoach}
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
                          onClick={() => handleConfirmDelete(coach.idCoach)}
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          className="gy-action-link"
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
                          onClick={() => openEditForm(coach)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="gy-action-link gy-action-link--danger"
                          onClick={() => setConfirmDeleteId(coach.idCoach)}
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!useMock && (
        <p className="gy-helper-text">
          Catatan: daftar dan toggle ketersediaan terhubung ke backend; tambah/edit/hapus profil coach sementara disimpan lokal karena endpoint CRUD belum dibuka di server.
        </p>
      )}
    </section>
  )
}