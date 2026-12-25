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
}

export default function StatusBadge({ status }) {
  const key = String(status || '').trim().toUpperCase()
  const config = STATUS_CONFIG[key] || { label: status || '-', variant: 'expired' }

  return (
    <span className={`gy-badge gy-badge--${config.variant}`}>
      {config.label}
    </span>
  )
}