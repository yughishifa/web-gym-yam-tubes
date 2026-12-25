import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'

const EMPTY_FORM = {
  nama: '',
  email: '',
  noHp: '',
  jenisKelamin: 'Laki-laki',
  beratKg: '',
  tinggiCm: '',
  namaPaket: 'Bronze',
  statusLangganan: 'PENDING',
}

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'ACTIVE', label: 'Aktif' },
  { key: 'PENDING', label: 'Menunggu' },
  { key: 'EXPIRED', label: 'Berakhir' },
]

export default function AdminMembersPage({
  members,
  packages,
  useMock,
  onSaveMember,
  onDeleteMember,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [formError, setFormError] = useState('')

  const packageNames = packages.length > 0 ? packages.map((p) => p.namaPaket) : ['Bronze', 'Silver', 'Gold']

  function openAddForm() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, namaPaket: packageNames[0] || 'Bronze' })
    setFormError('')
    setFeedback('')
    setShowForm(true)
  }

  function openEditForm(member) {
    setEditingId(member.idMember)
    setForm({
      nama: member.nama || '',
      email: member.email || '',
      noHp: member.noHp || '',
      jenisKelamin: member.jenisKelamin || 'Laki-laki',
      beratKg: member.beratKg ?? '',
      tinggiCm: member.tinggiCm ?? '',
      namaPaket: member.namaPaket || packageNames[0] || 'Bronze',
      statusLangganan: member.statusLangganan || 'PENDING',
    })
    setFormError('')
    setFeedback('')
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

    const nama = form.nama.trim()
    const email = form.email.trim()
    if (!nama || !email || !email.includes('@')) {
      setFormError('Nama lengkap dan email yang valid wajib diisi.')
      return
    }

    const beratVal = form.beratKg === '' ? null : Number(form.beratKg)
    const tinggiVal = form.tinggiCm === '' ? null : Number(form.tinggiCm)
    if ((beratVal !== null && (!Number.isFinite(beratVal) || beratVal <= 0))
      || (tinggiVal !== null && (!Number.isFinite(tinggiVal) || tinggiVal <= 0))) {
      setFormError('Berat (kg) dan tinggi (cm) harus berupa angka lebih dari 0.')
      return
    }

    if (onSaveMember) {
      onSaveMember(
        {
          nama,
          email,
          noHp: form.noHp.trim(),
          jenisKelamin: form.jenisKelamin,
          beratKg: beratVal,
          tinggiCm: tinggiVal,
          namaPaket: form.namaPaket,
          statusLangganan: form.statusLangganan,
        },
        editingId
      )
    }

    setFeedback(
      editingId
        ? 'Data member berhasil diperbarui (penyimpanan lokal).'
        : 'Member baru berhasil ditambahkan (penyimpanan lokal).'
    )
    closeForm()
  }

  function handleConfirmDelete(idMember) {
    if (onDeleteMember) onDeleteMember(idMember)
    setConfirmDeleteId(null)
    setFeedback('Data member dihapus (penyimpanan lokal).')
  }

  const keyword = query.trim().toLowerCase()
  const filtered = members.filter((item) => {
    const matchStatus =
      statusFilter === 'ALL' || String(item.statusLangganan).toUpperCase() === statusFilter
    const matchKeyword =
      !keyword ||
      String(item.nama || '').toLowerCase().includes(keyword) ||
      String(item.email || '').toLowerCase().includes(keyword) ||
      String(item.noHp || '').toLowerCase().includes(keyword)
    return matchStatus && matchKeyword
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

      <div className="gy-toolbar">
        <div className="gy-search-wrap">
          <input
            type="search"
            className="gy-input"
            placeholder="Cari nama, email, atau nomor HP..."
            aria-label="Cari member"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="gy-filter-group">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`gy-chip-btn ${statusFilter === f.key ? 'gy-chip-btn--active' : ''}`}
              onClick={() => setStatusFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
          <button type="button" className="gy-btn gy-btn--primary gy-btn--small" onClick={openAddForm}>
            + Tambah Member
          </button>
        </div>
      </div>

      {showForm && (
        <form className="gy-card gy-form-card" onSubmit={handleSubmit}>
          <h2 className="gy-card-title">{editingId ? 'Edit Data Member' : 'Tambah Member Baru'}</h2>

          {formError && (
            <div className="gy-banner gy-banner--error">
              <span>{formError}</span>
            </div>
          )}

          <div className="gy-form-grid-2">
            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-nama">Nama Lengkap</label>
              <input
                id="gy-member-nama"
                type="text"
                className="gy-input"
                value={form.nama}
                onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-email">Email</label>
              <input
                id="gy-member-email"
                type="email"
                className="gy-input"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-hp">No. HP</label>
              <input
                id="gy-member-hp"
                type="text"
                className="gy-input"
                placeholder="08xxxxxxxxxx"
                value={form.noHp}
                onChange={(e) => setForm((prev) => ({ ...prev, noHp: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-jk">Jenis Kelamin</label>
              <select
                id="gy-member-jk"
                className="gy-select"
                value={form.jenisKelamin}
                onChange={(e) => setForm((prev) => ({ ...prev, jenisKelamin: e.target.value }))}
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-berat">Berat (kg)</label>
              <input
                id="gy-member-berat"
                type="number"
                step="0.1"
                className="gy-input"
                value={form.beratKg}
                onChange={(e) => setForm((prev) => ({ ...prev, beratKg: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-tinggi">Tinggi (cm)</label>
              <input
                id="gy-member-tinggi"
                type="number"
                step="0.1"
                className="gy-input"
                value={form.tinggiCm}
                onChange={(e) => setForm((prev) => ({ ...prev, tinggiCm: e.target.value }))}
              />
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-paket">Paket</label>
              <select
                id="gy-member-paket"
                className="gy-select"
                value={form.namaPaket}
                onChange={(e) => setForm((prev) => ({ ...prev, namaPaket: e.target.value }))}
              >
                {packageNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div className="gy-field">
              <label className="gy-label" htmlFor="gy-member-status">Status Langganan</label>
              <select
                id="gy-member-status"
                className="gy-select"
                value={form.statusLangganan}
                onChange={(e) => setForm((prev) => ({ ...prev, statusLangganan: e.target.value }))}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="EXPIRED">EXPIRED</option>
              </select>
            </div>
          </div>

          <div className="gy-form-actions">
            <button type="submit" className="gy-btn gy-btn--primary">
              {editingId ? 'Simpan Perubahan' : 'Simpan Member'}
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
              <th>Member</th>
              <th>Kontak</th>
              <th>Fisik</th>
              <th>Paket</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  {keyword || statusFilter !== 'ALL'
                    ? 'Tidak ada member yang sesuai filter.'
                    : 'Belum ada data member.'}
                </td>
              </tr>
            ) : (
              filtered.map((member) => (
                <tr key={member.idMember}>
                  <td>
                    <span className="gy-cell-strong">{member.nama}</span>
                    <span className="gy-cell-sub">{member.jenisKelamin || '-'}</span>
                  </td>
                  <td>
                    {member.email}
                    <span className="gy-cell-sub">{member.noHp || '-'}</span>
                  </td>
                  <td>
                    {member.beratKg != null ? `${member.beratKg} kg` : '-'} /{' '}
                    {member.tinggiCm != null ? `${member.tinggiCm} cm` : '-'}
                  </td>
                  <td>{member.namaPaket || '-'}</td>
                  <td>
                    <StatusBadge status={member.statusLangganan} tone="soft" />
                  </td>
                  <td>
                    {confirmDeleteId === member.idMember ? (
                      <div className="gy-confirm-inline">
                        <span>Hapus?</span>
                        <button
                          type="button"
                          className="gy-action-link gy-action-link--danger"
                          onClick={() => handleConfirmDelete(member.idMember)}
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
                          onClick={() => openEditForm(member)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="gy-action-link gy-action-link--danger"
                          onClick={() => setConfirmDeleteId(member.idMember)}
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
          Catatan: endpoint CRUD member admin belum tersedia di GymHttpServer.java; perubahan sementara disimpan di browser (localStorage).
        </p>
      )}
    </section>
  )
}