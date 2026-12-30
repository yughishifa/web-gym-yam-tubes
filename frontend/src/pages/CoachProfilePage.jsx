import { useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { updateCoachProfile } from '../services/coachApi'

export default function CoachProfilePage({
  coachId,
  profile,
  loading,
  error,
  useMock,
  onEnableMock,
  onRetry,
  onSaveProfile,
}) {
  const [spesialisasi, setSpesialisasi] = useState(profile?.spesialisasi || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [ketersediaan, setKetersediaan] = useState(Boolean(profile?.ketersediaan))
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    setSpesialisasi(profile?.spesialisasi || '')
    setBio(profile?.bio || '')
    setKetersediaan(Boolean(profile?.ketersediaan))
  }, [profile])

  async function handleSubmit(event) {
    event.preventDefault()
    setFeedback('')
    setSaveError('')

    const trimmedSpesialisasi = spesialisasi.trim()
    const trimmedBio = bio.trim()

    if (!trimmedSpesialisasi) {
      setSaveError('Spesialisasi tidak boleh kosong.')
      return
    }

    if (!useMock && !coachId) {
      setSaveError('ID profil coach belum ditemukan di session login.')
      return
    }

    setSaving(true)
    try {
      let updatedFromServer = null
      if (!useMock) {
        updatedFromServer = await updateCoachProfile({
          coachId: Number(coachId),
          spesialisasi: trimmedSpesialisasi,
          bio: trimmedBio,
          ketersediaan: Boolean(ketersediaan),
        })
      }

      const nextProfile = {
        ...profile,
        ...(updatedFromServer && typeof updatedFromServer === 'object' ? updatedFromServer : {}),
        idCoach: updatedFromServer?.idCoach ?? profile?.idCoach ?? Number(coachId),
        spesialisasi: updatedFromServer?.spesialisasi ?? trimmedSpesialisasi,
        bio: updatedFromServer?.bio ?? trimmedBio,
        ketersediaan:
          typeof updatedFromServer?.ketersediaan === 'boolean'
            ? updatedFromServer.ketersediaan
            : Boolean(ketersediaan),
      }

      if (onSaveProfile) {
        onSaveProfile(nextProfile)
      }

      setFeedback(
        useMock
          ? 'Profil coach disimpan (simulasi mode mock).'
          : 'Profil coach berhasil disimpan ke database.'
      )
    } catch (err) {
      setSaveError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="gy-state-box">Memuat profil coach...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Profil Coach</p>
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

  const displayName = profile?.nama || 'Personal Coach'
  const initial = displayName.trim().charAt(0).toUpperCase() || 'C'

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

      {saveError && (
        <div className="gy-banner gy-banner--error">
          <span>{saveError}</span>
        </div>
      )}

      <div className="gy-profile-grid">
        <div className="gy-card gy-profile-summary">
          <div className="gy-avatar-circle" aria-hidden="true">
            {initial}
          </div>
          <h2 className="gy-profile-name">{displayName}</h2>
          <p className="gy-profile-role">Personal Coach</p>
          <StatusBadge
            status={ketersediaan ? 'AVAILABLE' : 'UNAVAILABLE'}
            tone="soft"
          />
        </div>

        <form className="gy-card" onSubmit={handleSubmit}>
          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-coach-spesialisasi">
              Spesialisasi
            </label>
            <input
              id="gy-coach-spesialisasi"
              type="text"
              className="gy-input"
              value={spesialisasi}
              onChange={(e) => setSpesialisasi(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-coach-bio">
              Bio
            </label>
            <textarea
              id="gy-coach-bio"
              className="gy-textarea gy-textarea--bio"
              placeholder="Ceritakan pengalaman dan pendekatan latihan kamu."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="gy-field">
            <span className="gy-label">Ketersediaan</span>
            <label className="gy-toggle-row">
              <button
                type="button"
                role="switch"
                aria-checked={ketersediaan}
                className={`gy-switch ${ketersediaan ? 'gy-switch--on' : ''}`}
                onClick={() => setKetersediaan((prev) => !prev)}
                disabled={saving}
              >
                <span className="gy-switch-thumb" />
              </button>
              <span>
                {ketersediaan ? 'Tersedia untuk sesi baru' : 'Tidak tersedia untuk sesi baru'}
              </span>
            </label>
          </div>

          <button type="submit" className="gy-btn gy-btn--primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>
      </div>
    </section>
  )
}