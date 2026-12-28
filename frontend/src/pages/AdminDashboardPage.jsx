import StatusBadge from '../components/StatusBadge'
import { formatPaymentCode, formatRupiahAdmin } from '../services/adminApi'
import { formatTanggalIndo } from '../utils/format'

export default function AdminDashboardPage({
  members,
  coaches,
  payments,
  packages,
  loading,
  error,
  useMock,
  onEnableMock,
  onRetry,
  onNavigate,
}) {
  if (loading) {
    return <div className="gy-state-box">Memuat ringkasan dashboard admin...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Dashboard Admin</p>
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

  const activeMembers = members.filter((m) => String(m.statusLangganan).toUpperCase() === 'ACTIVE').length
  const availableCoaches = coaches.filter((c) => Boolean(c.ketersediaan)).length
  const pendingPayments = payments.filter(
    (p) => String(p.statusBayar).toUpperCase() === 'WAITING_VERIFICATION'
  )
  const verifiedTotal = payments
    .filter((p) => String(p.statusBayar).toUpperCase() === 'VERIFIED')
    .reduce((sum, p) => sum + Number(p.jumlahBayar || 0), 0)

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan mode mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      <div className="gy-stats-grid">
        <div className="gy-stat-card">
          <span className="gy-stat-label">Total Member</span>
          <span className="gy-stat-value">{members.length}</span>
          <span className="gy-stat-hint">{activeMembers} langganan aktif</span>
        </div>
        <div className="gy-stat-card">
          <span className="gy-stat-label">Personal Coach</span>
          <span className="gy-stat-value">{coaches.length}</span>
          <span className="gy-stat-hint">{availableCoaches} tersedia sekarang</span>
        </div>
        <div className="gy-stat-card gy-stat-card--accent">
          <span className="gy-stat-label">Menunggu Verifikasi</span>
          <span className="gy-stat-value">{pendingPayments.length}</span>
          <span className="gy-stat-hint">Pembayaran perlu ditinjau</span>
        </div>
        <div className="gy-stat-card">
          <span className="gy-stat-label">Paket Membership</span>
          <span className="gy-stat-value">{packages.length}</span>
          <span className="gy-stat-hint">Masuk: {formatRupiahAdmin(verifiedTotal)}</span>
        </div>
      </div>

      <div className="gy-admin-dashboard-grid">
        <div>
          <div className="gy-section-header">
            <h2 className="gy-section-heading">Antrean Verifikasi Pembayaran</h2>
            <button
              type="button"
              className="gy-action-link gy-action-link--primary"
              onClick={() => onNavigate && onNavigate('pembayaran')}
            >
              Kelola Semua
            </button>
          </div>
          <div className="gy-table-wrap">
            <table className="gy-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Member</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingPayments.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                      Tidak ada pembayaran yang menunggu verifikasi.
                    </td>
                  </tr>
                ) : (
                  pendingPayments.slice(0, 5).map((item) => (
                    <tr key={item.idPembayaran}>
                      <td className="gy-cell-strong">{formatPaymentCode(item.idPembayaran)}</td>
                      <td>
                        {item.namaMember}
                        <span className="gy-cell-sub">
                          {item.namaPaket || '-'} · {formatTanggalIndo(item.tanggalBayar)}
                        </span>
                      </td>
                      <td>{formatRupiahAdmin(item.jumlahBayar)}</td>
                      <td>
                        <StatusBadge status={item.statusBayar} tone="soft" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="gy-card">
          <div className="gy-section-header">
            <h3 className="gy-card-title" style={{ margin: 0 }}>Ringkasan Paket</h3>
            <button
              type="button"
              className="gy-action-link gy-action-link--primary"
              onClick={() => onNavigate && onNavigate('paket')}
            >
              Kelola Paket
            </button>
          </div>
          {packages.length === 0 ? (
            <p className="gy-subtitle" style={{ marginBottom: 0 }}>
              Belum ada paket membership terdaftar.
            </p>
          ) : (
            <div className="gy-summary-list">
              {packages.map((pkg) => (
                <div key={pkg.idPaket} className="gy-summary-row">
                  <div>
                    <strong>{pkg.namaPaket}</strong>
                    <span className="gy-cell-sub">{pkg.durasiHari} hari</span>
                  </div>
                  <strong>{formatRupiahAdmin(pkg.harga)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {!useMock && (
        <p className="gy-helper-text">
          Catatan: daftar paket dan coach diambil dari backend; data member dan antrean pembayaran sementara memakai data lokal karena endpoint list admin belum tersedia di server.
        </p>
      )}
    </section>
  )
}