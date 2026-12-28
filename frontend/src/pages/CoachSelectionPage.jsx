import { useMemo, useState } from 'react'

export default function CoachSelectionPage({ coaches, selectedCoachId, onSelectCoach }) {
  const [query, setQuery] = useState('')

  const filteredCoaches = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return coaches

    return coaches.filter((coach) =>
      `${coach.nama} ${coach.spesialisasi}`.toLowerCase().includes(keyword)
    )
  }, [coaches, query])

  const selectedCoach = coaches.find((coach) => coach.idCoach === selectedCoachId)

  return (
    <section>
      <p className="gy-subtitle">
        Temukan coach yang sesuai dengan fokus latihan dan kebutuhanmu.
      </p>
      <div className="gy-banner gy-banner--info">
        <span>Daftar ini menggunakan data demo frontend. Pilihan belum dikirim ke backend.</span>
      </div>

      {selectedCoach && (
        <div className="gy-banner gy-banner--success" role="status">
          <span>{selectedCoach.nama} dipilih sebagai coach pilihanmu (simulasi frontend).</span>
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

      {filteredCoaches.length === 0 ? (
        <div className="gy-state-box">
          <p className="gy-state-title">Coach tidak ditemukan</p>
          <p>Coba kata kunci nama atau spesialisasi yang lain.</p>
        </div>
      ) : (
        <div className="gy-coach-choice-grid">
          {filteredCoaches.map((coach) => {
            const isSelected = coach.idCoach === selectedCoachId
            const isAvailable = Boolean(coach.ketersediaan)

            return (
              <article
                key={coach.idCoach}
                className={`gy-coach-choice-card ${
                  isSelected ? 'gy-coach-choice-card--selected' : ''
                }`}
              >
                <div className="gy-coach-choice-head">
                  <div className="gy-coach-avatar" aria-hidden="true">
                    {coach.nama.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                  </div>
                  <span
                    className={`gy-coach-availability ${
                      isAvailable ? 'gy-coach-availability--available' : ''
                    }`}
                  >
                    {isAvailable ? 'Tersedia' : 'Belum tersedia'}
                  </span>
                </div>
                <h2 className="gy-coach-choice-name">{coach.nama}</h2>
                <p className="gy-coach-specialty">{coach.spesialisasi}</p>
                <p className="gy-coach-bio">
                  {coach.bio || 'Siap membantu menyusun program latihan sesuai targetmu.'}
                </p>
                <button
                  type="button"
                  className={`gy-btn ${isSelected ? 'gy-btn--secondary' : 'gy-btn--primary'} gy-btn--full`}
                  onClick={() => onSelectCoach(coach.idCoach)}
                  disabled={!isAvailable}
                  aria-pressed={isSelected}
                >
                  {isSelected ? 'Coach Dipilih' : isAvailable ? 'Pilih Coach' : 'Tidak Tersedia'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
