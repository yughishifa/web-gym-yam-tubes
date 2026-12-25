import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  formatPaymentCode,
  formatRupiahAdmin,
  verifyPayment,
} from '../services/adminApi'
import { formatTanggalIndo } from '../utils/format'

const FILTERS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'WAITING_VERIFICATION', label: 'Menunggu' },
  { key: 'VERIFIED', label: 'Terverifikasi' },
  { key: 'REJECTED', label: 'Ditolak' },
]

export default function AdminPaymentsPage({
  adminId,
  payments,
  useMock,
  onPaymentVerified,
}) {
  const [filter, setFilter] = useState('WAITING_VERIFICATION')
  const [query, setQuery] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  async function handleDecision(payment, approved) {
    setFeedback('')
    setActionError('')
    setProcessingId(payment.idPembayaran)

    try {
      if (!useMock) {
        if (!adminId) {
          setActionError('ID profil admin belum ditemukan di session login.')
          return
        }
        await verifyPayment(payment.idPembayaran, adminId, approved)
      }

      if (onPaymentVerified) {
        onPaymentVerified(payment.idPembayaran, approved, adminId)
      }

      setFeedback(
        approved
          ? `Pembayaran ${formatPaymentCode(payment.idPembayaran)} disetujui — status langganan diaktifkan.`
          : `Pembayaran ${formatPaymentCode(payment.idPembayaran)} ditolak.`
      )
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  const keyword = query.trim().toLowerCase()
  const filtered = payments.filter((item) => {
    const matchStatus = filter === 'ALL' || String(item.statusBayar).toUpperCase() === filter
    const matchKeyword =
      !keyword ||
      String(item.namaMember || '').toLowerCase().includes(keyword) ||
      String(item.namaPaket || '').toLowerCase().includes(keyword) ||
      formatPaymentCode(item.idPembayaran).toLowerCase().includes(keyword)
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
            placeholder="Cari kode pembayaran atau member..."
            aria-label="Cari pembayaran"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="gy-filter-group">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`gy-chip-btn ${filter === f.key ? 'gy-chip-btn--active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="gy-table-wrap">
        <table className="gy-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Member</th>
              <th>Paket</th>
              <th>Jumlah</th>
              <th>Tanggal</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  Tidak ada transaksi pada filter ini.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isWaiting = String(item.statusBayar).toUpperCase() === 'WAITING_VERIFICATION'
                const busy = processingId === item.idPembayaran

                return (
                  <tr key={item.idPembayaran}>
                    <td className="gy-cell-strong">{formatPaymentCode(item.idPembayaran)}</td>
                    <td>{item.namaMember}</td>
                    <td>{item.namaPaket || '-'}</td>
                    <td>{formatRupiahAdmin(item.jumlahBayar)}</td>
                    <td>{formatTanggalIndo(item.tanggalBayar)}</td>
                    <td>
                      <StatusBadge status={item.statusBayar} tone="soft" />
                    </td>
                    <td>
                      {isWaiting ? (
                        <div className="gy-row-actions">
                          <button
                            type="button"
                            className="gy-btn gy-btn--success gy-btn--small"
                            disabled={busy}
                            onClick={() => handleDecision(item, true)}
                          >
                            {busy ? '...' : 'Setujui'}
                          </button>
                          <button
                            type="button"
                            className="gy-btn gy-btn--danger gy-btn--small"
                            disabled={busy}
                            onClick={() => handleDecision(item, false)}
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#6c707c' }}>Selesai ditinjau</span>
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
          Catatan: aksi Setujui/Tolak memanggil endpoint PATCH /api/payments/verify dengan pembayaranId, adminId, dan disetujui. Daftar antrean sementara masih memakai data lokal karena endpoint GET list pembayaran admin belum tersedia.
        </p>
      )}
    </section>
  )
}