import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  createBimbinganSesi,
  fetchCoaches,
  fetchMemberCoach,
  fetchMemberRiwayat,
  updateBimbinganSesi,
} from '../services/coachApi'
import { formatJam, formatSessionCode, formatTanggalIndo } from '../utils/format'

function isCoachAvailable(coach) {
  return coach?.ketersediaan === true || coach?.ketersediaan === 1
}

export default function MemberSchedulePage({
  memberId,
  prefillCoachId,
  useMock = false,
  onGoToCoach,
}) {
  const [sessions, setSessions] = useState([])
  const [coaches, setCoaches] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [coachIdInput, setCoachIdInput] = useState(prefillCoachId ? String(prefillCoachId) : '')
  const [tanggalSesi, setTanggalSesi] = useState('')
  const [catatanAwal, setCatatanAwal] = useState('')
  const [booking, setBooking] = useState(false)
  const [cancellingId, setCancellingId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [bookingError, setBookingError] = useState('')

  useEffect(() => {
    if (prefillCoachId) {
      setCoachIdInput(String(prefillCoachId))
    }
  }, [prefillCoachId])

  const loadRiwayat = useCallback(async () => {
    if (!memberId && !useMock) {
      setSessions([])
      return
    }
    setLoading(true)
    setError('')
    try {
      if (useMock) {
        setCoaches([
          { idCoach: 1, nama: 'Rudi S.', spesialisasi: 'Kardio & Kekuatan', ketersediaan: true },
          { idCoach: 2, nama: 'Siti A.', spesialisasi: 'Yoga & Fleksibilitas', ketersediaan: true },
        ])
        return
      }

      const results = await Promise.allSettled([
        fetchMemberRiwayat(memberId),
        fetchCoaches(),
        fetchMemberCoach(memberId),
      ])
      const sessionRes = results[0]
      const coachRes = results[1]
      const sessionCoachRes = results[2]

      if (sessionRes.status === 'fulfilled') {
        setSessions(Array.isArray(sessionRes.value) ? sessionRes.value : [])
      } else {
        setError(getErrorMessage(sessionRes.reason))
      }

      if (coachRes.status === 'fulfilled') {
        setCoaches(Array.isArray(coachRes.value) ? coachRes.value : [])
      }

      if (sessionCoachRes.status === 'fulfilled' && sessionCoachRes.value?.idCoach) {
        setCoachIdInput((prev) => prev || String(sessionCoachRes.value.idCoach))
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [memberId, useMock])

  useEffect(() => {
    loadRiwayat()
  }, [loadRiwayat])

  function findCoachName(idCoach) {
    const found = coaches.find((c) => Number(c.idCoach) === Number(idCoach))
    return found?.nama || `Coach #${idCoach}`
  }

  async function handleBookSession(event) {
    event.preventDefault()
    setFeedback('')
    setBookingError('')

    const parsedCoachId = Number(coachIdInput)
    if (!memberId && !useMock) {
      setBookingError('ID profil member belum ditemukan di session login.')
      return
    }
    if (!coachIdInput || !parsedCoachId || parsedCoachId <= 0) {
      setBookingError('Pilih coach terlebih dahulu.')
      return
    }

    const targetCoach = coaches.find((c) => Number(c.idCoach) === parsedCoachId)
    if (targetCoach && !isCoachAvailable(targetCoach)) {
      setBookingError(`Coach ${targetCoach.nama || ''} sedang tidak tersedia. Pilih coach lain.`)
      return
    }

    if (!tanggalSesi) {
      setBookingError('Tanggal & jam sesi wajib diisi.')
      return
    }

    setBooking(true)
    try {
      const isoDate = tanggalSesi.length === 16 ? `${tanggalSesi}:00` : tanggalSesi
      if (!useMock) {
        await createBimbinganSesi({
          memberId: Number(memberId),
          coachId: parsedCoachId,
          tanggalSesi: isoDate,
          catatanAwal: catatanAwal.trim(),
        })
        await loadRiwayat()
      } else {
        setSessions((prev) => [
          {
            idSesi: `mock-${Date.now()}`,
            idMember: Number(memberId),
            idCoach: parsedCoachId,
            tanggalSesi: isoDate,
            statusSesi: 'SCHEDULED',
            catatanAwal: catatanAwal.trim(),
            catatanBimbingan: null,
            namaCoach: findCoachName(parsedCoachId),
          },
          ...prev,
        ])
      }

      setTanggalSesi('')
      setCatatanAwal('')
      setFeedback(
        useMock
          ? 'Jadwal sesi ditambahkan (simulasi mode mock).'
          : 'Jadwal sesi bimbingan berhasil dibuat dengan status Terjadwal.'
      )
    } catch (err) {
      setBookingError(getErrorMessage(err))
    } finally {
      setBooking(false)
    }
  }

  async function handleCancelSession(sesi) {
    setFeedback('')
    setBookingError('')
    setCancellingId(sesi.idSesi)

    try {
      if (useMock) {
        setSessions((prev) =>
          prev.map((item) =>
            item.idSesi === sesi.idSesi ? { ...item, statusSesi: 'CANCELLED' } : item
          )
        )
        setFeedback('Jadwal sesi dibatalkan (mode mock).')
      } else {
        await updateBimbinganSesi({
          idSesi: Number(sesi.idSesi),
          memberId: Number(memberId),
          statusSesi: 'CANCELLED',
        })
        await loadRiwayat()
        setFeedback(`Jadwal sesi ${formatSessionCode(sesi.idSesi)} berhasil dibatalkan.`)
      }
    } catch (err) {
      setBookingError(getErrorMessage(err))
    } finally {
      setCancellingId(null)
    }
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

      {(error || bookingError) && (
        <div className="gy-banner gy-banner--error">
          <span>{bookingError || error}</span>
        </div>
      )}

      <div className="gy-card" style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <h3 className="gy-card-title" style={{ marginBottom: 0 }}>
            Ajukan Jadwal Sesi Baru
          </h3>
          {onGoToCoach && (
            <button
              type="button"
              className="gy-btn gy-btn--secondary gy-btn--small"
              onClick={onGoToCoach}
            >
              Pilih Coach
            </button>
          )}
        </div>

        <form onSubmit={handleBookSession}>
          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-member-coach-id">
              Coach (Wajib)
            </label>
            <select
              id="gy-member-coach-id"
              className="gy-input"
              value={coachIdInput}
              onChange={(e) => setCoachIdInput(e.target.value)}
              disabled={booking}
            >
              <option value="">-- Pilih Coach --</option>
              {coaches.map((coach) => {
                const available = isCoachAvailable(coach)
                const isCurrent = String(coach.idCoach) === String(coachIdInput)
                return (
                  <option
                    key={coach.idCoach}
                    value={String(coach.idCoach)}
                    disabled={!available && !isCurrent}
                  >
                    {coach.nama || `Coach #${coach.idCoach}`}
                    {coach.spesialisasi ? ` — ${coach.spesialisasi}` : ''}
                    {available ? '' : ' (Tidak tersedia)'}
                  </option>
                )
              })}
            </select>
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-member-tanggal-sesi">
              Tanggal & Jam Sesi (Wajib)
            </label>
            <input
              id="gy-member-tanggal-sesi"
              type="datetime-local"
              className="gy-input"
              value={tanggalSesi}
              onChange={(e) => setTanggalSesi(e.target.value)}
              disabled={booking}
            />
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-member-catatan-awal">
              Target / Catatan Awal
            </label>
            <textarea
              id="gy-member-catatan-awal"
              className="gy-textarea"
              placeholder="Contoh: Fokus teknik squat dan mobilitas punggung."
              value={catatanAwal}
              onChange={(e) => setCatatanAwal(e.target.value)}
              disabled={booking}
            />
          </div>

          <button type="submit" className="gy-btn gy-btn--primary" disabled={booking}>
            {booking ? 'Menyimpan...' : 'Buat Jadwal Sesi'}
          </button>
        </form>
      </div>

      <div className="gy-coach-section">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <h3 className="gy-section-heading" style={{ marginBottom: 0 }}>
            Riwayat & Jadwal Sesi Saya
          </h3>
          {!useMock && memberId && (
            <button
              type="button"
              className="gy-btn gy-btn--secondary gy-btn--small"
              onClick={loadRiwayat}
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
                <th>Kode Sesi</th>
                <th>Coach</th>
                <th>Tanggal & Jam</th>
                <th>Status</th>
                <th>Catatan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {!memberId && !useMock ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                    ID profil member belum ditemukan di session login.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                    Memuat jadwal sesi...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                    Belum ada jadwal sesi bimbingan.
                  </td>
                </tr>
              ) : (
                sessions.map((sesi) => {
                  const status = sesi.statusSesi || (sesi.catatanBimbingan ? 'COMPLETED' : 'SCHEDULED')
                  const canCancel = status === 'SCHEDULED' && Boolean(memberId)
                  return (
                    <tr key={sesi.idSesi}>
                      <td className="gy-cell-strong">{formatSessionCode(sesi.idSesi)}</td>
                      <td>{sesi.namaCoach || findCoachName(sesi.idCoach)}</td>
                      <td>
                        {formatTanggalIndo(sesi.tanggalSesi)} · {formatJam(sesi.tanggalSesi)}
                      </td>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                      <td>
                        <div>
                          <strong>Catatan awal:</strong> {sesi.catatanAwal || '-'}
                        </div>
                        <div style={{ marginTop: '4px' }}>
                          <strong>Catatan coach:</strong> {sesi.catatanBimbingan || '-'}
                        </div>
                      </td>
                      <td>
                        {canCancel ? (
                          <button
                            type="button"
                            className="gy-btn gy-btn--secondary gy-btn--small"
                            onClick={() => handleCancelSession(sesi)}
                            disabled={cancellingId != null}
                          >
                            {cancellingId === sesi.idSesi ? 'Membatalkan...' : 'Batalkan'}
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
