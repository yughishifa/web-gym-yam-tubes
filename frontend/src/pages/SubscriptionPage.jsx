import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  fetchActiveSubscription,
  fetchSubscriptionHistory,
  getLocalSubscriptionHistory,
  MOCK_ACTIVE_SUBSCRIPTION,
  MOCK_SUBSCRIPTION_HISTORY,
} from '../services/membershipApi'
import { formatTanggalIndo, hitungProgressLangganan } from '../utils/format'

export default function SubscriptionPage({
  memberId,
  useMock,
  onEnableMock,
  onGoToPackages,
}) {
  const [active, setActive] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    if (useMock) {
      const localHistory = getLocalSubscriptionHistory(memberId)
      setActive(MOCK_ACTIVE_SUBSCRIPTION)
      setHistory([...localHistory, ...MOCK_SUBSCRIPTION_HISTORY])
      setLoading(false)
      return
    }

    if (!memberId) {
      setActive(null)
      setHistory([])
      setError('ID profil member belum ditemukan di session login.')
      setLoading(false)
      return
    }

    try {
      const [activeData, historyData] = await Promise.all([
        fetchActiveSubscription(memberId),
        fetchSubscriptionHistory(memberId),
      ])
      setActive(activeData)
      setHistory(Array.isArray(historyData) ? historyData : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [memberId, useMock])

  async function handleRefresh() {
    if (useMock || !memberId || refreshing) return
    setRefreshing(true)
    try {
      const [activeData, historyData] = await Promise.all([
        fetchActiveSubscription(memberId),
        fetchSubscriptionHistory(memberId),
      ])
      setActive(activeData)
      setHistory(Array.isArray(historyData) ? historyData : [])
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [loadData])

  const progress = active
    ? hitungProgressLangganan(active.tanggalMulai, active.tanggalSelesai, active.durasiHari)
    : { sisaHari: 0, persentase: 0 }

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan data mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      {loading && (
        <div className="gy-state-box">Memuat status langganan kamu...</div>
      )}

      {!loading && error && (
        <div className="gy-state-box">
          <p className="gy-state-title">Gagal Memuat Langganan</p>
          <p>{error}</p>
          <div className="gy-state-actions">
            <button
              type="button"
              className="gy-btn gy-btn--primary gy-btn--small"
              onClick={loadData}
            >
              Coba Lagi
            </button>
            {onEnableMock && (
              <button
                type="button"
                className="gy-btn gy-btn--secondary gy-btn--small"
                onClick={onEnableMock}
              >
                Lihat dengan Data Mock
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          {active ? (
            <div className="gy-card gy-sub-card">
              <div className="gy-sub-header">
                <h2 className="gy-sub-title">Paket {active.namaPaket}</h2>
                <span className="gy-sub-remaining">Sisa {progress.sisaHari} hari</span>
              </div>

              <StatusBadge status={active.statusLangganan} />

              <div className="gy-sub-dates">
                <div>Tanggal mulai: {formatTanggalIndo(active.tanggalMulai)}</div>
                <div>Tanggal selesai: {formatTanggalIndo(active.tanggalSelesai)}</div>
              </div>

              <div className="gy-progress-track" role="progressbar" aria-valuenow={progress.persentase} aria-valuemin={0} aria-valuemax={100}>
                <div
                  className="gy-progress-fill"
                  style={{ width: `${progress.persentase}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="gy-state-box">
              <p className="gy-state-title">Belum Ada Langganan Aktif</p>
              <p>Pilih paket membership dan selesaikan verifikasi pembayaran untuk mengaktifkan akses.</p>
              <div className="gy-state-actions">
                <button
                  type="button"
                  className="gy-btn gy-btn--primary gy-btn--small"
                  onClick={onGoToPackages}
                >
                  Pilih Paket Membership
                </button>
              </div>
            </div>
          )}

          <div className="gy-sub-actions">
            <button
              type="button"
              className="gy-btn gy-btn--secondary"
              onClick={onGoToPackages}
            >
              Perpanjang Langganan
            </button>
          </div>

          <div className="gy-section-header">
            <h3 className="gy-section-heading" style={{ margin: 0 }}>Riwayat Langganan</h3>
            {!useMock && (
              <button
                type="button"
                className="gy-btn gy-btn--secondary gy-btn--small"
                disabled={refreshing}
                onClick={handleRefresh}
              >
                {refreshing ? 'Memuat...' : 'Muat Ulang'}
              </button>
            )}
          </div>
          <div className="gy-table-wrap">
            <table className="gy-table">
              <thead>
                <tr>
                  <th>Paket</th>
                  <th>Mulai</th>
                  <th>Selesai</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                      Belum ada riwayat langganan.
                    </td>
                  </tr>
                ) : (
                  history.map((row) => (
                    <tr key={`${row.idLangganan}-${row.tanggalMulai}`}>
                      <td>{row.namaPaket}</td>
                      <td>{formatTanggalIndo(row.tanggalMulai)}</td>
                      <td>{formatTanggalIndo(row.tanggalSelesai)}</td>
                      <td>
                        <StatusBadge status={row.statusLangganan} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}