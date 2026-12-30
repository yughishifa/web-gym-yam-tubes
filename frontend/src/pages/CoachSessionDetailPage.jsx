import { useEffect, useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { fetchMemberRiwayat, saveSessionProgress, updateBimbinganSesi } from '../services/coachApi'
import { buildPairNotes } from '../utils/coachNotes'
import { formatJam, formatSessionCode, formatTanggalIndo } from '../utils/format'

function formatWaktuCatatan(value) {
  if (!value) return '-'
  const hasTime = /[T\s]\d{2}:\d{2}/.test(String(value))
  return hasTime
    ? `${formatTanggalIndo(value)} · ${formatJam(value)}`
    : formatTanggalIndo(value)
}

export default function CoachSessionDetailPage({
  coachId,
  sessions,
  selectedSessionId,
  selectedMemberId,
  useMock,
  onSelectSession,
  onNoteSaved,
}) {
  const [catatan, setCatatan] = useState('')
  const [saving, setSaving] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [dbNotes, setDbNotes] = useState([])
  const [historyError, setHistoryError] = useState('')
  const [historyReloadKey, setHistoryReloadKey] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const session =
    sessions.find((item) => item.idSesi === selectedSessionId) || sessions[0] || null

  const resolvedMemberId = session?.idMember ?? selectedMemberId ?? null
  const activeCoachId = coachId != null && coachId !== '' ? Number(coachId) : null
  const currentStatus = session?.statusSesi || 'SCHEDULED'
  const isScheduled = currentStatus === 'SCHEDULED'
  const isCancelled = currentStatus === 'CANCELLED'

  useEffect(() => {
    let active = true

    async function loadRiwayat() {
      if (useMock || !resolvedMemberId || !activeCoachId) {
        if (active) {
          setDbNotes([])
          setHistoryError('')
        }
        return
      }

      if (active) {
        setLoadingHistory(true)
        setHistoryError('')
      }
      try {
        const rows = await fetchMemberRiwayat(resolvedMemberId, activeCoachId)
        if (active) setDbNotes(buildPairNotes(rows, activeCoachId))
      } catch (err) {
        if (!active) return
        setDbNotes([])
        setHistoryError(getErrorMessage(err))
      } finally {
        if (active) setLoadingHistory(false)
      }
    }

    loadRiwayat()
    return () => {
      active = false
    }
  }, [useMock, resolvedMemberId, activeCoachId, historyReloadKey])

  const notes = useMemo(() => {
    if (useMock) {
      const localNotes = Array.isArray(session?.riwayatCatatan)
        ? session.riwayatCatatan
        : []
      return localNotes.map((item, index) => ({
        key: item.id ?? `mock-${index}`,
        idSesi: session?.idSesi,
        label: 'Catatan Coach',
        badgeClass: 'gy-badge--soft-scheduled',
        teks: item.teks,
        tanggal: item.tanggal || session?.tanggalSesi || '',
      }))
    }
    return dbNotes
  }, [useMock, dbNotes, session?.idSesi, session?.riwayatCatatan, session?.tanggalSesi])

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

    if (!useMock && (!resolvedMemberId || !activeCoachId)) {
      setError('memberId dan coachId wajib diisi sebelum menyimpan catatan.')
      return
    }

    setSaving(true)
    try {
      let updatedRow = null
      if (!useMock) {
        updatedRow = await saveSessionProgress({
          idSesi: session.idSesi,
          memberId: Number(resolvedMemberId),
          coachId: Number(activeCoachId),
          catatan: trimmed,
        })
      }

      const effectiveStatus = updatedRow?.statusSesi || currentStatus
      if (onNoteSaved) onNoteSaved(session.idSesi, trimmed, effectiveStatus)
      setCatatan('')

      if (!useMock) {
        setHistoryReloadKey((prev) => prev + 1)
      }

      setFeedback(
        useMock
          ? 'Catatan bimbingan disimpan (simulasi mode mock).'
          : 'Catatan bimbingan berhasil disimpan.'
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleMarkCompleted() {
    if (!session || !isScheduled || completing || saving) return
    setFeedback('')
    setError('')

    setCompleting(true)
    try {
      let updatedRow = null
      const trimmed = catatan.trim()
      if (!useMock) {
        const payload = { idSesi: session.idSesi, statusSesi: 'COMPLETED' }
        if (trimmed) payload.catatanBimbingan = trimmed
        updatedRow = await updateBimbinganSesi(payload)
      }

      const savedNote = trimmed || updatedRow?.catatanBimbingan || null
      if (onNoteSaved) onNoteSaved(session.idSesi, savedNote, updatedRow?.statusSesi || 'COMPLETED')
      setCatatan('')

      if (!useMock) {
        setHistoryReloadKey((prev) => prev + 1)
      }

      setFeedback(
        useMock
          ? 'Sesi ditandai selesai (mode mock).'
          : 'Sesi berhasil ditandai selesai.'
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setCompleting(false)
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
            placeholder={isCancelled ? 'Sesi ini sudah dibatalkan.' : 'Tulis catatan sesi di sini...'}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            disabled={saving || completing || isCancelled}
          />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="gy-btn gy-btn--primary"
              disabled={saving || completing || isCancelled}
            >
              {saving ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
            {isScheduled && (
              <button
                type="button"
                className="gy-btn gy-btn--secondary"
                onClick={handleMarkCompleted}
                disabled={saving || completing}
              >
                {completing ? 'Memproses...' : 'Tandai Selesai'}
              </button>
            )}
          </div>
          {!useMock && (
            <p className="gy-helper-text">
              {isCancelled
                ? 'Sesi ini telah dibatalkan dan tidak dapat diberi catatan.'
                : 'Simpan Catatan mempertahankan status sesi saat ini. Klik Tandai Selesai untuk menyelesaikan sesi.'}
            </p>
          )}
        </form>

        <div className="gy-card">
          <h3 className="gy-card-title">Riwayat Catatan</h3>
          {historyError && !useMock ? (
            <div className="gy-banner gy-banner--error" role="alert">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
                <span>{historyError}</span>
                <button
                  type="button"
                  className="gy-btn gy-btn--secondary gy-btn--small"
                  onClick={() => setHistoryReloadKey((prev) => prev + 1)}
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          ) : loadingHistory && !useMock ? (
            <p className="gy-subtitle" style={{ marginBottom: 0 }}>
              Memuat riwayat catatan...
            </p>
          ) : notes.length === 0 ? (
            <p className="gy-subtitle" style={{ marginBottom: 0 }}>
              {useMock
                ? 'Belum ada catatan untuk sesi ini.'
                : 'Belum ada catatan antara kamu dan member ini.'}
            </p>
          ) : (
            <div className="gy-notes-list">
              {notes.map((item) => (
                <div key={item.key} style={{ borderBottom: '1px solid #f1f3f7', paddingBottom: '12px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '6px',
                    }}
                  >
                    <span className={`gy-badge ${item.badgeClass}`}>{item.label}</span>
                    <span style={{ fontSize: '12px', color: '#6c707c' }}>
                      Sesi {formatSessionCode(item.idSesi)}
                    </span>
                  </div>
                  <div className="gy-note-date">{formatWaktuCatatan(item.tanggal)}</div>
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
