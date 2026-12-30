import { useState } from 'react'

const EMPTY_FORM = {
  nama: '',
  email: '',
  password: '',
  noHp: '',
  jenisKelamin: 'Laki-laki',
  beratKg: '',
  tinggiCm: '',
  idPaket: '',
  namaPaket: '',
  statusLangganan: 'ACTIVE',
}

const STATUS_META = {
  ACTIVE: { label: 'Aktif', bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  PENDING: { label: 'Menunggu', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  EXPIRED: { label: 'Berakhir', bg: '#ffe4e6', color: '#be123c', border: '#fecdd3' },
}

const S = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  toolbar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  search: {
    flex: '1 1 260px',
    maxWidth: 360,
    padding: '9px 14px',
    fontSize: 14,
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    outline: 'none',
    backgroundColor: '#fff',
    color: '#0f172a',
  },
  filterGroup: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  filterBtn: (active) => ({
    padding: '7px 14px',
    fontSize: 13,
    fontWeight: 500,
    borderRadius: 999,
    border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
    backgroundColor: active ? '#eff6ff' : '#fff',
    color: active ? '#1d4ed8' : '#475569',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  }),
  addBtn: {
    padding: '8px 16px',
    fontSize: 13,
    fontWeight: 600,
    borderRadius: 10,
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#fff',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  alertOk: {
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid #bbf7d0',
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    fontSize: 13,
  },
  alertErr: {
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid #fecdd3',
    backgroundColor: '#fff1f2',
    color: '#be123c',
    fontSize: 13,
  },
  tableWrap: {
    width: '100%',
    overflowX: 'auto',
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
  },
  table: {
    width: '100%',
    minWidth: 760,
    borderCollapse: 'collapse',
    fontSize: 14,
    textAlign: 'left',
  },
  th: {
    padding: '12px 18px',
    fontSize: 13,
    fontWeight: 600,
    color: '#334155',
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '14px 18px',
    color: '#334155',
    borderBottom: '1px solid #f1f5f9',
    verticalAlign: 'top',
  },
  primaryText: {
    fontWeight: 600,
    color: '#0f172a',
    whiteSpace: 'nowrap',
  },
  subText: {
    marginTop: 3,
    fontSize: 12,
    color: '#64748b',
    whiteSpace: 'nowrap',
  },
  badge: (meta) => ({
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
    backgroundColor: meta.bg,
    color: meta.color,
    border: `1px solid ${meta.border}`,
    whiteSpace: 'nowrap',
  }),
  actionWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    whiteSpace: 'nowrap',
  },
  editBtn: {
    padding: '5px 10px',
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 8,
    border: '1px solid #bfdbfe',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    cursor: 'pointer',
  },
  delBtn: {
    padding: '5px 10px',
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 8,
    border: '1px solid #fecdd3',
    backgroundColor: '#fff1f2',
    color: '#be123c',
    cursor: 'pointer',
  },
  footnote: {
    fontSize: 12,
    color: '#64748b',
    margin: 0,
  },
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 24,
    boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.15)',
  },
  modalTitle: {
    margin: '0 0 16px 0',
    fontSize: 18,
    fontWeight: 700,
    color: '#0f172a',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 12,
    marginBottom: 12,
  },
  label: {
    display: 'block',
    marginBottom: 4,
    fontSize: 12,
    fontWeight: 600,
    color: '#334155',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '8px 10px',
    fontSize: 14,
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    outline: 'none',
    backgroundColor: '#fff',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 20,
  },
  cancelBtn: {
    padding: '8px 14px',
    fontSize: 13,
    fontWeight: 500,
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#fff',
    color: '#334155',
    cursor: 'pointer',
  },
}

function formatGenderLabel(value) {
  const normalized = String(value ?? '').trim().toLowerCase()
  if (normalized === 'p' || normalized === 'perempuan' || normalized === 'female') {
    return 'Perempuan'
  }
  if (
    normalized === 'l' ||
    normalized === 'laki-laki' ||
    normalized === 'laki laki' ||
    normalized === 'male'
  ) {
    return 'Laki-laki'
  }
  return value ? String(value) : '-'
}

function normalizeMember(raw, index = 0) {
  if (!raw || typeof raw !== 'object') {
    return {
      idMember: `member-${index}`,
      idPengguna: null,
      nama: '',
      email: '',
      noHp: '',
      jenisKelamin: '',
      beratKg: null,
      tinggiCm: null,
      idPaket: null,
      namaPaket: '',
      statusLangganan: 'PENDING',
    }
  }

  const beratRaw = raw.beratKg ?? raw.berat_kg
  const tinggiRaw = raw.tinggiCm ?? raw.tinggi_cm
  const paketIdRaw = raw.idPaket ?? raw.id_paket

  return {
    idMember: raw.idMember ?? raw.id_member ?? raw.memberId ?? `member-${index}`,
    idPengguna: raw.idPengguna ?? raw.id_pengguna ?? null,
    nama: raw.nama ?? raw.namaLengkap ?? raw.user?.nama ?? '',
    email: raw.email ?? raw.user?.email ?? '',
    noHp: raw.noHp ?? raw.no_hp ?? raw.telepon ?? '',
    jenisKelamin: raw.jenisKelamin ?? raw.jenis_kelamin ?? '',
    beratKg: beratRaw === '' || beratRaw === undefined ? null : beratRaw,
    tinggiCm: tinggiRaw === '' || tinggiRaw === undefined ? null : tinggiRaw,
    idPaket: paketIdRaw === '' || paketIdRaw === undefined ? null : paketIdRaw,
    namaPaket: raw.namaPaket ?? raw.nama_paket ?? '',
    statusLangganan: String(
      raw.statusLangganan ?? raw.status_langganan ?? 'PENDING'
    ).toUpperCase(),
  }
}

export default function AdminMembersPage({
  members = [],
  packages = [],
  onCreateMember,
  onUpdateMember,
  onDeleteMember,
  onRefresh,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [feedback, setFeedback] = useState('')

  const normalizedMembers = (Array.isArray(members) ? members : []).map((m, idx) =>
    normalizeMember(m, idx)
  )

  const keyword = query.trim().toLowerCase()
  const filtered = normalizedMembers.filter((item) => {
    const matchStatus =
      statusFilter === 'ALL' || item.statusLangganan === statusFilter
    if (!matchStatus) return false
    if (!keyword) return true
    return (
      String(item.nama).toLowerCase().includes(keyword) ||
      String(item.email).toLowerCase().includes(keyword) ||
      String(item.noHp).toLowerCase().includes(keyword)
    )
  })

  function openCreateModal() {
    setEditingMember(null)
    const defaultPkg = Array.isArray(packages) && packages.length > 0 ? packages[0] : null
    setForm({
      ...EMPTY_FORM,
      idPaket: defaultPkg?.idPaket ?? '',
      namaPaket: defaultPkg?.namaPaket ?? '',
    })
    setErrorMsg('')
    setFeedback('')
    setModalOpen(true)
  }

  function openEditModal(member) {
    setEditingMember(member)
    const matchedPkg =
      (Array.isArray(packages) ? packages : []).find(
        (p) =>
          (member.idPaket != null && Number(p.idPaket) === Number(member.idPaket)) ||
          (member.namaPaket &&
            String(p.namaPaket).toLowerCase() === String(member.namaPaket).toLowerCase())
      ) || null

    setForm({
      nama: member.nama || '',
      email: member.email || '',
      password: '',
      noHp: member.noHp || '',
      jenisKelamin:
        formatGenderLabel(member.jenisKelamin) === 'Perempuan'
          ? 'Perempuan'
          : 'Laki-laki',
      beratKg: member.beratKg ?? '',
      tinggiCm: member.tinggiCm ?? '',
      idPaket: matchedPkg?.idPaket ?? member.idPaket ?? '',
      namaPaket: matchedPkg?.namaPaket ?? member.namaPaket ?? '',
      statusLangganan: member.statusLangganan || 'PENDING',
    })
    setErrorMsg('')
    setFeedback('')
    setModalOpen(true)
  }

  function handlePackageChange(e) {
    const selectedId = e.target.value
    const found = (Array.isArray(packages) ? packages : []).find(
      (p) => String(p.idPaket) === String(selectedId)
    )
    setForm((prev) => ({
      ...prev,
      idPaket: selectedId,
      namaPaket: found?.namaPaket ?? prev.namaPaket,
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMsg('')
    setFeedback('')

    if (!form.nama.trim() || !form.email.trim()) {
      setErrorMsg('Nama dan email member wajib diisi.')
      return
    }

    const payload = {
      nama: form.nama.trim(),
      email: form.email.trim().toLowerCase(),
      ...(!editingMember && form.password.trim()
        ? { password: form.password.trim() }
        : {}),
      noHp: form.noHp.trim(),
      jenisKelamin: form.jenisKelamin,
      beratKg: form.beratKg === '' ? null : Number(form.beratKg),
      tinggiCm: form.tinggiCm === '' ? null : Number(form.tinggiCm),
      idPaket: form.idPaket === '' ? null : Number(form.idPaket),
      namaPaket: form.namaPaket,
      statusLangganan: form.statusLangganan,
    }

    setSubmitting(true)
    try {
      if (editingMember) {
        await onUpdateMember?.(editingMember.idMember, payload)
        setFeedback('Data member berhasil diperbarui.')
      } else {
        await onCreateMember?.(payload)
        setFeedback('Member baru berhasil ditambahkan.')
      }
      setModalOpen(false)
      await onRefresh?.()
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal menyimpan data member.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(member) {
    const label = member.nama || member.email || `#${member.idMember}`
    if (!window.confirm(`Hapus member "${label}"?`)) return

    setErrorMsg('')
    setFeedback('')
    try {
      await onDeleteMember?.(member.idMember)
      setFeedback('Member berhasil dihapus.')
      await onRefresh?.()
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal menghapus member.')
    }
  }

  return (
    <div style={S.page}>
      <div style={S.toolbar}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, email, atau nomor HP..."
          style={S.search}
        />

        <div style={S.filterGroup}>
          {[
            { key: 'ALL', label: 'Semua' },
            { key: 'ACTIVE', label: 'Aktif' },
            { key: 'PENDING', label: 'Menunggu' },
            { key: 'EXPIRED', label: 'Berakhir' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              style={S.filterBtn(statusFilter === tab.key)}
            >
              {tab.label}
            </button>
          ))}

          <button type="button" onClick={openCreateModal} style={S.addBtn}>
            + Tambah Member
          </button>
        </div>
      </div>

      {feedback && <div style={S.alertOk}>{feedback}</div>}
      {errorMsg && !modalOpen && <div style={S.alertErr}>{errorMsg}</div>}

      <div style={S.tableWrap}>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>Member</th>
              <th style={S.th}>Kontak</th>
              <th style={S.th}>Fisik</th>
              <th style={S.th}>Paket</th>
              <th style={S.th}>Status</th>
              <th style={S.th}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  style={{ ...S.td, textAlign: 'center', color: '#64748b', padding: 32 }}
                >
                  Belum ada data member yang sesuai.
                </td>
              </tr>
            ) : (
              filtered.map((member, index) => {
                const statusInfo = STATUS_META[member.statusLangganan] || {
                  label: member.statusLangganan || '-',
                  bg: '#f1f5f9',
                  color: '#475569',
                  border: '#e2e8f0',
                }
                const berat = member.beratKg != null ? `${member.beratKg} kg` : '-'
                const tinggi = member.tinggiCm != null ? `${member.tinggiCm} cm` : '-'
                const genderLabel = formatGenderLabel(member.jenisKelamin)

                return (
                  <tr key={member.idMember ?? index}>
                    <td style={S.td}>
                      <div style={S.primaryText}>{member.nama || '-'}</div>
                      <div style={S.subText}>{genderLabel}</div>
                    </td>
                    <td style={S.td}>
                      <div style={{ color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {member.email || '-'}
                      </div>
                      <div style={S.subText}>{member.noHp || '-'}</div>
                    </td>
                    <td style={{ ...S.td, whiteSpace: 'nowrap' }}>
                      {berat} / {tinggi}
                    </td>
                    <td style={{ ...S.td, whiteSpace: 'nowrap' }}>
                      {member.namaPaket || '-'}
                    </td>
                    <td style={S.td}>
                      <span style={S.badge(statusInfo)}>{statusInfo.label}</span>
                    </td>
                    <td style={S.td}>
                      <div style={S.actionWrap}>
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          style={S.editBtn}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          style={S.delBtn}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <p style={S.footnote}>
        Daftar, tambah, edit, dan hapus member terhubung ke endpoint /api/admin/members di backend.
      </p>

      {modalOpen && (
        <div style={S.backdrop}>
          <div style={S.modal}>
            <h3 style={S.modalTitle}>
              {editingMember ? 'Edit Member' : 'Tambah Member'}
            </h3>

            {errorMsg && (
              <div style={{ ...S.alertErr, marginBottom: 12 }}>{errorMsg}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={S.formGrid}>
                <div>
                  <label style={S.label}>Nama</label>
                  <input
                    type="text"
                    required
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    style={S.input}
                  />
                </div>
              </div>

              <div style={S.formGrid}>
                <div>
                  <label style={S.label}>No. HP</label>
                  <input
                    type="text"
                    value={form.noHp}
                    onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Jenis Kelamin</label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value })}
                    style={S.input}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div style={S.formGrid}>
                <div>
                  <label style={S.label}>Berat (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.beratKg}
                    onChange={(e) => setForm({ ...form, beratKg: e.target.value })}
                    style={S.input}
                  />
                </div>
                <div>
                  <label style={S.label}>Tinggi (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.tinggiCm}
                    onChange={(e) => setForm({ ...form, tinggiCm: e.target.value })}
                    style={S.input}
                  />
                </div>
              </div>

              <div style={S.formGrid}>
                <div>
                  <label style={S.label}>Paket Membership</label>
                  <select
                    value={form.idPaket}
                    onChange={handlePackageChange}
                    style={S.input}
                  >
                    <option value="">Tanpa Paket</option>
                    {(Array.isArray(packages) ? packages : []).map((pkg) => (
                      <option key={pkg.idPaket} value={pkg.idPaket}>
                        {pkg.namaPaket}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Status Langganan</label>
                  <select
                    value={form.statusLangganan}
                    onChange={(e) =>
                      setForm({ ...form, statusLangganan: e.target.value })
                    }
                    style={S.input}
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="PENDING">Menunggu</option>
                    <option value="EXPIRED">Berakhir</option>
                  </select>
                </div>
              </div>

              {!editingMember && (
                <div>
                  <label style={S.label}>Password (opsional)</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    style={S.input}
                  />
                </div>
              )}

              <div style={S.modalFooter}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  style={S.cancelBtn}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ ...S.addBtn, opacity: submitting ? 0.6 : 1 }}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}