import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'

export default function CoachMembersPage({ members, useMock, onViewProgress }) {
  const [query, setQuery] = useState('')

  const keyword = query.trim().toLowerCase()
  const filtered = members.filter((member) => {
    if (!keyword) return true
    return (
      String(member.nama || '').toLowerCase().includes(keyword) ||
      String(member.target || '').toLowerCase().includes(keyword)
    )
  })

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan data mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      <div className="gy-search-wrap">
        <input
          type="search"
          className="gy-input"
          placeholder="Cari nama member..."
          aria-label="Cari nama member"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="gy-table-wrap">
        <table className="gy-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Target</th>
              <th>Sesi Bulan Ini</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                  {keyword
                    ? `Tidak ditemukan member dengan kata kunci "${query}".`
                    : 'Belum ada member bimbingan.'}
                </td>
              </tr>
            ) : (
              filtered.map((member) => (
                <tr key={member.idMember}>
                  <td className="gy-cell-strong">{member.nama}</td>
                  <td>{member.target}</td>
                  <td>{member.sesiBulanIni} sesi</td>
                  <td>
                    <StatusBadge status={member.status} tone="soft" />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="gy-action-link gy-action-link--primary"
                      onClick={() => onViewProgress && onViewProgress(member.latestSessionId)}
                    >
                      Lihat Progress
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!useMock && (
        <p className="gy-helper-text">
          Catatan: daftar member bimbingan sementara masih memakai data mock karena endpoint khusus coach belum tersedia di backend.
        </p>
      )}
    </section>
  )
}