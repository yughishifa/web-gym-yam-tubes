import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'

function formatSessionDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function CoachMembersPage({
  members = [],
  loading = false,
  error = '',
  onRetry,
  onViewProgress,
}) {
  const [query, setQuery] = useState('')

  const keyword = query.trim().toLowerCase()
  const filtered = members.filter((member) => {
    if (!keyword) return true
    const summary = `${member.nama || ''} ${member.email || ''} ${member.noHp || ''}`.toLowerCase()
    return summary.includes(keyword)
  })

  return (
    <section>
      {error && (
        <div className="gy-banner gy-banner--error">
          <span>{error}</span>
        </div>
      )}

      <div className="gy-search-wrap" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          type="search"
          className="gy-input"
          placeholder="Cari nama atau email member..."
          aria-label="Cari nama atau email member"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {onRetry && (
          <button
            type="button"
            className="gy-btn gy-btn--secondary gy-btn--small"
            onClick={onRetry}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
        )}
      </div>

      <div className="gy-table-wrap">
        <table className="gy-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Kontak</th>
              <th>Total Sesi</th>
              <th>Sesi Terakhir</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  Memuat daftar member bimbingan...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  {keyword
                    ? `Tidak ditemukan member dengan kata kunci "${query}".`
                    : 'Belum ada member bimbingan di database untuk coach ini.'}
                </td>
              </tr>
            ) : (
              filtered.map((member) => {
                const totalSesi = Number(member.totalSesi ?? 0)
                const statusLabel = totalSesi > 0 ? 'Aktif' : 'Menunggu Sesi'

                return (
                  <tr key={member.idMember}>
                    <td className="gy-cell-strong">
                      <div>{member.nama}</div>
                      <div className="gy-helper-text">
                        {member.jenisKelamin || '-'}
                        {member.beratKg != null ? ` · ${member.beratKg} kg` : ''}
                        {member.tinggiCm != null ? ` · ${member.tinggiCm} cm` : ''}
                      </div>
                    </td>
                    <td>
                      <div>{member.email || '-'}</div>
                      <div className="gy-helper-text">{member.noHp || '-'}</div>
                    </td>
                    <td>
                      <span>{totalSesi} sesi </span>
                      <StatusBadge status={statusLabel} tone="soft" />
                    </td>
                    <td>{formatSessionDate(member.sesiTerakhir)}</td>
                    <td>
                      <button
                        type="button"
                        className="gy-action-link gy-action-link--primary"
                        onClick={() => onViewProgress && onViewProgress(member.idMember)}
                      >
                        Lihat Progress
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}