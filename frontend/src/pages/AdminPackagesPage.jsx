import { useState } from 'react'
import { formatRupiahAdmin } from '../services/adminApi'

const EMPTY_FORM = {
  namaPaket: '',
  harga: '',
  durasiHari: '30',
}

export default function AdminPackagesPage({
  packages,
  loading,
  error,
  useMock,
  onEnableMock,
  onRetry,
  onSavePackage,
  onDeletePackage,
}) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [formError, setFormError] = useState('')

  function openAddForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFeedback('')
    setFormError('')
    setShowForm(true)
  }

  function openEditForm(pkg) {
    setEditingId(pkg.idPaket)
    setForm({
      namaPaket: pkg.namaPaket || '',
      harga: String(pkg.harga ?? ''),
      durasiHari: String(pkg.durasiHari ?? ''),
    })
    setFeedback('')
    setFormError('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setFormError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setFeedback('')

    const namaPaket = form.namaPaket.trim()
    const harga = Number(form.harga)
    const durasiHari = Number(form.durasiHari)

    if (!namaPaket) {
      setFormError('Nama paket wajib diisi.')
      return
    }
    if (!Number.isFinite(harga) || harga <= 0) {
      setFormError('Harga paket harus lebih dari 0.')
      return
    }
    if (!Number.isInteger(durasiHari) || durasiHari <= 0) {
      setFormError('Durasi hari harus berupa bilangan bulat lebih dari 0.')
      return
    }

    if (onSavePackage) {
      onSavePackage(
        {
          namaPaket,
          harga,
          durasiHari,
          deskripsiLayanan: `${namaPaket} (${durasiHari} hari)`,
        },
        editingId
      )
    }

    setFeedback(
      editingId
        ? 'Paket membership berhasil diperbarui (penyimpanan lokal).'
        : 'Paket membership baru ditambahkan (penyimpanan lokal).'
    )
    closeForm()
  }

  function handleConfirmDelete(idPaket) {
    if (onDeletePackage) onDeletePackage(idPaket)
    setConfirmDeleteId(null)
    setFeedback('Paket membership dihapus (penyimpanan lokal).')
  }

  if (loading) {
    return <div className="gy-state-box">Memuat daftar paket membership...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Paket Membership</p>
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

      <div className="gy-section-header" style={{ marginBottom: '18px' }}>
        <p className="gy-subtitle" style={{ margin: 0 }}>
          Kelola tier langganan yang tampil di katalog member.
        </p>
        <button type="button" className="gy-btn gy-btn--primary gy-btn--small" onClick={openAddForm}>
          + Tambah Paket
        </button>
      </div>

      {showForm && (
        <form className="gy-card gy-form-card" onSubmit={handleSubmit}>
          <h2 className="gy-card-title">{editingId ? 'Edit Paket Membership' : 'Tambah Paket Membership'}</h2>

          {formError && (
            <div className="gy-banner gy-banner--error">
              <span>{formError}</span>
            </div>
          )}

          <div className="gy-form-grid-2">
            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-pkg-nama">Nama Paket</label>
              <input
                id="gy-pkg-nama"
                type="text"
                className="gy-input"
                placeholder="Contoh: Platinum"
                value={form.namaPaket}
                onChange={(e) => setForm((prev) => ({ ...prev, namaPaket: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-pkg-harga">Harga (IDR)</label>
              <input
                id="gy-pkg-harga"
                type="number"
                className="gy-input"
                placeholder="150000"
                value={form.harga}
                onChange={(e) => setForm((prev) => ({ ...prev, harga: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-pkg-durasi">Durasi (hari)</label>
              <input
                id="gy-pkg-durasi"
                type="number"
                min="1"
                step="1"
                className="gy-input"
                value={form.durasiHari}
                onChange={(e) => setForm((prev) => ({ ...prev, durasiHari: e.target.value }))}
              />
            </div>
          </div>

          <div className="gy-form-actions">
            <button type="submit" className="gy-btn gy-btn--primary">
              {editingId ? 'Simpan Perubahan' : 'Simpan Paket'}
            </button>
            <button type="button" className="gy-btn gy-btn--secondary" onClick={closeForm}>
              Batal
            </button>
          </div>
        </form>
      )}

      {packages.length === 0 ? (
        <div className="gy-state-box">
          <p className="gy-state-title">Belum Ada Paket Membership</p>
          <p>Tambahkan paket baru agar member dapat memilih langganan.</p>
        </div>
      ) : (
        <div className="gy-admin-pkg-grid">
          {packages.map((pkg) => (
            <div key={pkg.idPaket} className="gy-card gy-admin-pkg-card">
              <div>
                <h3 className="gy-admin-pkg-name">{pkg.namaPaket}</h3>
                <p className="gy-admin-pkg-price">{formatRupiahAdmin(pkg.harga)}</p>
                <p className="gy-admin-pkg-meta">
                  Durasi: {pkg.durasiHari} hari · ID #{pkg.idPaket}
                </p>
              </div>

              {confirmDeleteId === pkg.idPaket ? (
                <div className="gy-confirm-inline">
                  <span>Hapus paket ini?</span>
                  <button
                    type="button"
                    className="gy-action-link gy-action-link--danger"
                    onClick={() => handleConfirmDelete(pkg.idPaket)}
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
                    className="gy-btn gy-btn--secondary gy-btn--small"
                    onClick={() => openEditForm(pkg)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="gy-btn gy-btn--danger gy-btn--small"
                    onClick={() => setConfirmDeleteId(pkg.idPaket)}
                  >
                    Hapus
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!useMock && (
        <p className="gy-helper-text">
          Catatan: daftar paket dimuat dari GET /api/packages; perubahan tambah/edit/hapus sementara disimpan lokal sampai endpoint CRUD paket tersedia di backend.
        </p>
      )}
    </section>
  )
}