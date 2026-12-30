import { useCallback, useEffect, useMemo, useState } from 'react'
import { getErrorMessage } from '../services/apiClient'
import { fetchCoaches } from '../services/coachApi'

function isCoachAvailable(coach) {
  return coach?.ketersediaan === true || coach?.ketersediaan === 1
}

export default function CoachSelectionPage({
  memberId,
  coaches: coachesProp,
  onSelectCoach,
  useMock = false,
}) {
  const [query, setQuery] = useState('')
  const [dbCoaches, setDbCoaches] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  const loadDbCoaches = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const list = await fetchCoaches()
      setDbCoaches(Array.isArray(list) ? list : [])
    } catch (err) {
      setDbCoaches([])
      setLoadError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (useMock) return
    loadDbCoaches()
  }, [useMock, memberId, loadDbCoaches])

  const coaches = useMemo(
    () => (useMock ? (Array.isArray(coachesProp) ? coachesProp : []) : dbCoaches),
    [useMock, coachesProp, dbCoaches]
  )

  const filteredCoaches = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return coaches

    return coaches.filter((coach) =>
      `${coach.nama || ''} ${coach.spesialisasi || ''}`.toLowerCase().includes(keyword)
    )
  }, [coaches, query])

  function handleChoose(coach) {
    if (!isCoachAvailable(coach)) return
    setActionError('')
    try {
      if (typeof onSelectCoach === 'function') {
        onSelectCoach(Number(coach.idCoach))
      }
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  return (
    <section>
      <p className="gy-subtitle">
        Temukan coach yang sesuai dengan fokus latihan dan kebutuhanmu.
      </p>

      <div className="gy-banner gy-banner--info">
        <span>
          Klik "Pilih &amp; Buat Jadwal" untuk melanjutkan ke form Jadwal Sesi dengan coach yang sudah terisi.
        </span>
      </div>

      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Mode mock aktif: data hanya berlaku sementara di frontend.</span>
        </div>
      )}

      {actionError && (
        <div className="gy-banner gy-banner--error" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      {loadError && (
        <div className="gy-banner gy-banner--error" role="alert">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
            <span>{loadError}</span>
            <button
              type="button"
              className="gy-btn gy-btn--secondary gy-btn--small"
              onClick={loadDbCoaches}
              disabled={loading}
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      <div className="gy-search-wrap">
        <label className="gy-label" htmlFor="coach-search">Cari coach atau spesialisasi</label>
        <input
          id="coach-search"
          className="gy-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Contoh: kardio, fleksibilitas"
        />
      </div>

      {loading ? (
        <div className="gy-state-box">
          <p className="gy-state-title">Memuat daftar coach...</p>
        </div>
      ) : filteredCoaches.length === 0 ? (
        <div className="gy-state-box">
          <p className="gy-state-title">
            {coaches.length === 0 && !loadError ? 'Belum ada coach terdaftar' : 'Coach tidak ditemukan'}
          </p>
          <p>
            {coaches.length === 0 && !loadError
              ? 'Saat ini belum ada data coach di database.'
              : 'Coba kata kunci nama atau spesialisasi yang lain.'}
          </p>
        </div>
      ) : (
        <div className="gy-coach-choice-grid">
          {filteredCoaches.map((coach) => {
            const namaCoach = coach.nama || `Coach #${coach.idCoach}`
            const isAvailable = isCoachAvailable(coach)

            return (
              <article
                key={coach.idCoach}
                className="gy-coach-choice-card"
              >
                <div className="gy-coach-choice-head">
                  <div className="gy-coach-avatar" aria-hidden="true">
                    {namaCoach.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                  </div>
                  <span
                    className={`gy-coach-availability ${
                      isAvailable ? 'gy-coach-availability--available' : ''
                    }`}
                  >
                    {isAvailable ? 'Tersedia' : 'Belum tersedia'}
                  </span>
                </div>
                <h2 className="gy-coach-choice-name">{namaCoach}</h2>
                <p className="gy-coach-specialty">{coach.spesialisasi || '-'}</p>
                <p className="gy-coach-bio">
                  {coach.bio || 'Siap membantu menyusun program latihan sesuai targetmu.'}
                </p>
                <button
                  type="button"
                  className="gy-btn gy-btn--primary gy-btn--full"
                  onClick={() => handleChoose(coach)}
                  disabled={!isAvailable}
                >
                  {isAvailable ? 'Pilih & Buat Jadwal' : 'Tidak Tersedia'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
