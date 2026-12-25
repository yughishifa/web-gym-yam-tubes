import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { updateCoachAvailability } from '../services/coachApi'
import { formatJam } from '../utils/format'

export default function CoachDashboardPage({
  coachId,
  available,
  sessions,
  members,
  loading,
  error,
  useMock,
  availabilityOnly = false,
  onEnableMock,
  onRetry,
  onAvailabilityChange,
  onOpenSession,
  onGoToMembers,
}) {
  const [updating, setUpdating] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  async function handleToggleAvailability() {
    setFeedback('')
    setActionError('')
    const nextValue = !available
    setUpdating(true)

    try {
      if (!useMock) {
        if (!coachId) {
          setActionError('ID profil coach belum ditemukan di session login.')
          return
        }
        await updateCoachAvailability(coachId, nextValue)
      }
      if (onAvailabilityChange) onAvailabilityChange(nextValue)
      setFeedback(
        nextValue
          ? 'Status diperbarui: kamu sekarang tersedia untuk sesi baru.'
          : 'Status diperbarui: kamu sedang tidak tersedia untuk sesi baru.'
      )
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return <div className="gy-state-box">Memuat dashboard coach...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Data Coach</p>
        <p>{error}</p>
        <div className="gy-state-actions">
          {onRetry && (
            <button
              type="button"
              className="gy-btn gy-btn--primary gy-btn--small"
              onClick={onRetry}
            >
              Coba Lagi
            </button>
          )}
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
    )
  }

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan mode mock sementara (backend tidak terhubung).</span>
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

      <div className="gy-availability-card">
        <div>
          <h2 className="gy-availability-title">Status Ketersediaan</h2>
          <p className="gy-availability-desc">
            {available
              ? 'Saat ini kamu: Tersedia untuk sesi baru'
              : 'Saat ini kamu: Tidak tersedia untuk sesi baru'}
          </p>
        </div>

        <button
          type="button"
          className={`gy-availability-btn ${available ? 'gy-availability-btn--on' : 'gy-availability-btn--off'}`}
          onClick={handleToggleAvailability}
          disabled={updating}
        >
          {updating ? 'Menyimpan...' : available ? 'Tersedia' : 'Tidak Tersedia'}
        </button>
      </div>

      {!availabilityOnly && (
        <>
          <div className="gy-coach-section">
            <h3 className="gy-section-heading">Sesi Hari Ini</h3>
            <div className="gy-table-wrap">
              <table className="gy-table">
                <thead>
                  <tr>
                    <th>Jam</th>
                    <th>Member</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                        Belum ada jadwal sesi hari ini.
                      </td>
                    </tr>
                  ) : (
                    sessions.map((sesi) => {
                      const isDone = String(sesi.statusSesi).toUpperCase() === 'COMPLETED'
                      return (
                        <tr key={sesi.idSesi}>
                          <td>{formatJam(sesi.tanggalSesi)}</td>
                          <td>{sesi.namaMember}</td>
                          <td>
                            <StatusBadge status={sesi.statusSesi} />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="gy-action-link"
                              onClick={() => onOpenSession && onOpenSession(sesi.idSesi)}
                            >
                              {isDone ? 'Lihat' : 'Buka'}
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="gy-coach-section">
            <h3 className="gy-section-heading">Member Bimbingan Aktif</h3>
            <div className="gy-card">
              {members.length === 0 ? (
                <p className="gy-subtitle" style={{ marginBottom: 0 }}>
                  Belum ada member bimbingan aktif.
                </p>
              ) : (
                <>
                  <div className="gy-active-members-list">
                    {members.map((member) => (
                      <div key={member.idMember} className="gy-active-member-row">
                        <span>{member.nama}</span>
                        <span className="gy-inline-sep">|</span>
                        <span>Target: {String(member.target || '').toLowerCase()}</span>
                        <span className="gy-inline-sep">|</span>
                        <span>{member.sesiBulanIni} sesi bulan ini</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="gy-btn gy-btn--secondary"
                    onClick={onGoToMembers}
                  >
                    Lihat Semua Member
                  </button>
                </>
              )}
            </div>
          </div>

          {!useMock && (
            <p className="gy-helper-text">
              Catatan: tombol ketersediaan sudah terhubung ke backend; daftar sesi & member bimbingan sementara masih memakai data mock karena endpoint filter per coach belum tersedia.
            </p>
          )}
        </>
      )}
    </section>
  )
}