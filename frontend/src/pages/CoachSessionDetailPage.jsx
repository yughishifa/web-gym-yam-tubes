import { useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { saveSessionProgress } from '../services/coachApi'
import { formatJam, formatSessionCode, formatTanggalIndo } from '../utils/format'

export default function CoachSessionDetailPage({
  sessions,
  selectedSessionId,
  useMock,
  onSelectSession,
  onNoteSaved,
}) {
  const [catatan, setCatatan] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const session =
    sessions.find((item) => item.idSesi === selectedSessionId) || sessions[0] || null

  function handleChangeSession(idSesi) {
    setCatatan('')
    setFeedback('')
    setError('')
    if (onSelectSession) onSelectSession(idSesi)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFeedback('')
    setError('')

    const trimmed = catatan.trim()
    if (!trimmed) {
      setError('Catatan bimbingan tidak boleh kosong.')
      return
    }

    setSaving(true)
    try {
      if (!useMock) {
        await saveSessionProgress(session.idSesi, trimmed)
      }
      if (onNoteSaved) onNoteSaved(session.idSesi, trimmed)
      setCatatan('')
      setFeedback(
        useMock
          ? 'Catatan bimbingan disimpan (simulasi mode mock).'
          : 'Catatan bimbingan berhasil disimpan ke backend.'
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!session) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Belum Ada Sesi Bimbingan</p>
        <p>Pilih jadwal sesi dari Dashboard Coach untuk mencatat progress member.</p>
      </div>
    )
  }

  const notes = Array.isArray(session.riwayatCatatan) ? session.riwayatCatatan : []

  return (
    <section>
      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan mode mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      {sessions.length > 1 && (
        <div className="gy-session-switcher">
          <span className="gy-session-switcher-label">Pilih sesi:</span>
          {sessions.map((item) => (
            <button
              key={item.idSesi}
              type="button"
              className={`gy-chip-btn ${item.idSesi === session.idSesi ? 'gy-chip-btn--active' : ''}`}
              onClick={() => handleChangeSession(item.idSesi)}
            >
              {formatSessionCode(item.idSesi)} - {item.namaMember}
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <div className="gy-banner gy-banner--success">
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="gy-banner gy-banner--error">
          <span>{error}</span>
        </div>
      )}

      <div className="gy-card gy-session-header-card">
        <h2 className="gy-session-title">Sesi {formatSessionCode(session.idSesi)}</h2>
        <p className="gy-session-meta">
          Member: {session.namaMember} | Tanggal: {formatTanggalIndo(session.tanggalSesi)} | Jam: {formatJam(session.tanggalSesi)}
        </p>
        <StatusBadge status={session.statusSesi} />
      </div>

      <div className="gy-session-grid">
        <form className="gy-card" onSubmit={handleSubmit}>
          <h3 className="gy-card-title">Catatan Bimbingan</h3>
          <textarea
            className="gy-textarea gy-textarea--tall"
            placeholder="Tulis catatan sesi di sini..."
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            disabled={saving}
          />
          <button
            type="submit"
            className="gy-btn gy-btn--primary"
            disabled={saving}
          >
            {saving ? 'Menyimpan...' : 'Simpan Catatan'}
          </button>
          {!useMock && (
            <p className="gy-helper-text">
              Catatan disimpan melalui endpoint progress sesi; riwayat tampilan multi-catatan dikelola sementara di browser karena tabel backend saat ini hanya menyimpan satu kolom catatan.
            </p>
          )}
        </form>

        <div className="gy-card">
          <h3 className="gy-card-title">Riwayat Catatan</h3>
          {notes.length === 0 ? (
            <p className="gy-subtitle" style={{ marginBottom: 0 }}>
              Belum ada catatan untuk sesi ini.
            </p>
          ) : (
            <div className="gy-notes-list">
              {notes.map((item) => (
                <div key={item.id}>
                  <div className="gy-note-date">{formatTanggalIndo(item.tanggal)}</div>
                  <p className="gy-note-text">{item.teks}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}