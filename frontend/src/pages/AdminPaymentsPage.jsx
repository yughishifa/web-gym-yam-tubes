import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  formatPaymentCode,
  formatRupiahAdmin,
  verifyPayment,
} from '../services/adminApi'
import { getAdminProfileId, getCurrentUser } from '../utils/session'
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
  error,
  onPaymentVerified,
  onRefresh,
}) {
  const [filter, setFilter] = useState('WAITING_VERIFICATION')
  const [query, setQuery] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  const resolvedAdminId = adminId ?? getAdminProfileId(getCurrentUser())

  async function handleDecision(payment, approved) {
    setFeedback('')
    setActionError('')
    setProcessingId(payment.idPembayaran)

    try {
      let updated = null
      if (!useMock) {
        if (!resolvedAdminId) {
          setActionError('ID profil admin belum ditemukan di session login.')
          return
        }
        updated = await verifyPayment(payment.idPembayaran, resolvedAdminId, approved)
      }

      if (onPaymentVerified) {
        await onPaymentVerified(payment.idPembayaran, approved, resolvedAdminId)
      }

      const kode = formatPaymentCode(payment.idPembayaran)
      if (!approved) {
        setFeedback(`Pembayaran ${kode} ditolak.`)
      } else if (!useMock && updated && String(updated.statusLangganan || '').toUpperCase() !== 'ACTIVE') {
        setFeedback(`Pembayaran ${kode} disetujui, tetapi paket aktif tidak diganti karena sudah ada pembelian yang lebih baru.`)
      } else {
        const namaPaket = updated?.namaPaket || payment.namaPaket || 'baru'
        setFeedback(`Pembayaran ${kode} disetujui — paket ${namaPaket} menjadi paket aktif.`)
      }
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  async function handleRefresh() {
    if (!onRefresh || refreshing) return
    setRefreshing(true)
    setActionError('')
    try {
      await onRefresh()
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setRefreshing(false)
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

      {(actionError || error) && (
        <div className="gy-banner gy-banner--error">
          <span>{actionError || error}</span>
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
          {!useMock && onRefresh && (
            <button
              type="button"
              className="gy-btn gy-btn--secondary gy-btn--small"
              disabled={refreshing || processingId !== null}
              onClick={handleRefresh}
            >
              {refreshing ? 'Memuat...' : 'Muat Ulang'}
            </button>
          )}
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
          Daftar pembayaran dan status verifikasi diambil serta disimpan langsung ke database.
        </p>
      )}
    </section>
  )
}