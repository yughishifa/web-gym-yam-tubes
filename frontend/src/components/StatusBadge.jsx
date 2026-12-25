const STATUS_CONFIG = {
  // StatusLangganan (Java enum)
  ACTIVE: { label: 'Aktif', variant: 'active' },
  PENDING: { label: 'Menunggu', variant: 'waiting' },
  EXPIRED: { label: 'Berakhir', variant: 'expired' },
  CANCELLED: { label: 'Dibatalkan', variant: 'expired' },

  // StatusPembayaran (Java enum)
  WAITING_VERIFICATION: { label: 'Menunggu', variant: 'waiting' },
  VERIFIED: { label: 'Terverifikasi', variant: 'active' },
  REJECTED: { label: 'Ditolak', variant: 'rejected' },
  UNPAID: { label: 'Belum Bayar', variant: 'expired' },

  // StatusSesi (Java enum)
  SCHEDULED: { label: 'Terjadwal', variant: 'scheduled' },
  COMPLETED: { label: 'Selesai', variant: 'active' },

  // Ketersediaan Coach
  AVAILABLE: { label: 'Tersedia', variant: 'active' },
  UNAVAILABLE: { label: 'Tidak Tersedia', variant: 'expired' },
}

export default function StatusBadge({ status, tone = 'solid' }) {
  const key = String(status || '').trim().toUpperCase()
  const config = STATUS_CONFIG[key] || { label: status || '-', variant: 'expired' }
  const variantClass =
    tone === 'soft'
      ? `gy-badge--soft-${config.variant}`
      : `gy-badge--${config.variant}`

  return <span className={`gy-badge ${variantClass}`}>{config.label}</span>
}