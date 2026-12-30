import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  calculateBmiLocal,
  deleteBmiRiwayat,
  fetchBmiRiwayat,
  fetchMemberBmi,
  saveBmiRiwayat,
  setActiveMemberBmi,
} from '../services/bmiApi'
import { formatJam, formatTanggalIndo } from '../utils/format'

const LOCAL_BMI_HISTORY_KEY = 'gymyam_bmi_history_v1'

function readLocalHistory(memberId) {
  try {
    const raw = localStorage.getItem(LOCAL_BMI_HISTORY_KEY)
    const map = raw ? JSON.parse(raw) : {}
    return Array.isArray(map[String(memberId || 'guest')]) ? map[String(memberId || 'guest')] : []
  } catch {
    return []
  }
}

function writeLocalHistory(memberId, list) {
  try {
    const raw = localStorage.getItem(LOCAL_BMI_HISTORY_KEY)
    const map = raw && typeof JSON.parse(raw) === 'object' ? JSON.parse(raw) : {}
    map[String(memberId || 'guest')] = list
    localStorage.setItem(LOCAL_BMI_HISTORY_KEY, JSON.stringify(map))
  } catch {
    // Abaikan error storage
  }
}

export default function BmiPage({ memberId = null, useMock = false, onActiveBmiUpdated }) {
  const [beratInput, setBeratInput] = useState('')
  const [tinggiInput, setTinggiInput] = useState('')
  const [calcResult, setCalcResult] = useState(null)
  const [savedCalcKey, setSavedCalcKey] = useState('')

  const [activeBmi, setActiveBmi] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const canPersist = Boolean(memberId) && !useMock

  const loadBmiData = useCallback(async () => {
    if (!canPersist) {
      setActiveBmi(null)
      setHistory(readLocalHistory(memberId))
      setError('')
      return
    }

    setLoading(true)
    setError('')
    try {
      const [current, rows] = await Promise.all([
        fetchMemberBmi(memberId).catch(() => null),
        fetchBmiRiwayat(memberId).catch(() => []),
      ])
      setActiveBmi(current)
      setHistory(Array.isArray(rows) ? rows : [])
      if (current?.beratKg != null) setBeratInput((prev) => prev || String(current.beratKg))
      if (current?.tinggiCm != null) setTinggiInput((prev) => prev || String(current.tinggiCm))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [canPersist, memberId])

  useEffect(() => {
    loadBmiData()
  }, [loadBmiData])

  function handleCalculate(e) {
    e.preventDefault()
    setError('')
    setFeedback('')

    const parsed = calculateBmiLocal(beratInput, tinggiInput)
    if (!parsed) {
      setError('Masukkan berat badan (kg) dan tinggi badan (cm) yang valid.')
      return
    }

    setCalcResult({
      beratKg: Number(beratInput),
      tinggiCm: Number(tinggiInput),
      nilaiBmi: parsed.bmi,
      kategori: parsed.kategori,
    })
    setSavedCalcKey('')
  }

  async function handleSaveHistory() {
    if (!calcResult) return
    setError('')
    setFeedback('')
    setSaving(true)

    try {
      if (!canPersist) {
        const latest = history[0]
        if (
          latest &&
          Number(latest.beratKg) === Number(calcResult.beratKg) &&
          Number(latest.tinggiCm) === Number(calcResult.tinggiCm)
        ) {
          setFeedback('Data BMI ini sudah tersimpan di riwayat terakhir (tidak diduplikat).')
          return
        }
        const item = {
          idBmi: `local-${Date.now()}`,
          beratKg: calcResult.beratKg,
          tinggiCm: calcResult.tinggiCm,
          nilaiBmi: calcResult.nilaiBmi,
          kategori: calcResult.kategori,
          tanggalHitung: new Date().toISOString(),
        }
        const next = [item, ...history]
        setHistory(next)
        writeLocalHistory(memberId, next)
        setSavedCalcKey(`${calcResult.beratKg}|${calcResult.tinggiCm}`)
        setFeedback('Hasil BMI disimpan ke riwayat lokal (mode guest/mock).')
        return
      }

      const saved = await saveBmiRiwayat({
        memberId,
        beratKg: calcResult.beratKg,
        tinggiCm: calcResult.tinggiCm,
      })
      const alreadyInHistory =
        saved?.idBmi != null &&
        history.some((item) => Number(item.idBmi) === Number(saved.idBmi))
      await loadBmiData()
      setSavedCalcKey(`${calcResult.beratKg}|${calcResult.tinggiCm}`)
      setFeedback(
        alreadyInHistory
          ? 'Data BMI ini sudah ada di riwayat terakhir (tidak diduplikat). BMI Dashboard baru berubah setelah kamu klik "Tetapkan sebagai BMI Aktif".'
          : 'Hasil BMI berhasil disimpan ke riwayat (bmi_record). BMI Dashboard baru berubah setelah kamu klik "Tetapkan sebagai BMI Aktif".'
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleSetActiveBmi(sourceItem = null) {
    const target = sourceItem || calcResult
    if (!target) return
    setError('')
    setFeedback('')
    setSaving(true)

    try {
      if (!canPersist) {
        const nextActive = {
          beratKg: Number(target.beratKg),
          tinggiCm: Number(target.tinggiCm),
          nilaiBmi: Number(target.nilaiBmi),
          kategori: target.kategori,
        }
        setActiveBmi(nextActive)
        onActiveBmiUpdated?.(nextActive)
        const existsInLocal = history.some(
          (item) =>
            Number(item.beratKg) === nextActive.beratKg &&
            Number(item.tinggiCm) === nextActive.tinggiCm
        )
        if (!existsInLocal) {
          const nextHistory = [
            { ...nextActive, idBmi: `local-${Date.now()}`, tanggalHitung: new Date().toISOString() },
            ...history,
          ]
          setHistory(nextHistory)
          writeLocalHistory(memberId, nextHistory)
        }
        setFeedback('BMI aktif diperbarui secara lokal (mode guest/mock).')
        return
      }

      const updated = await setActiveMemberBmi({
        memberId,
        beratKg: target.beratKg,
        tinggiCm: target.tinggiCm,
      })
      setActiveBmi(updated)
      onActiveBmiUpdated?.(updated)
      const rows = await fetchBmiRiwayat(memberId).catch(() => null)
      if (Array.isArray(rows)) setHistory(rows)
      setSavedCalcKey(`${Number(target.beratKg)}|${Number(target.tinggiCm)}`)
      setFeedback(
        'BMI aktif berhasil diperbarui. BMI di Dashboard dan kartu BMI Aktif sudah mengikuti data ini.'
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteHistory(idBmi) {
    setError('')
    setFeedback('')
    setSaving(true)
    try {
      if (!canPersist) {
        const next = history.filter((item) => item.idBmi !== idBmi)
        setHistory(next)
        writeLocalHistory(memberId, next)
        setFeedback('Catatan riwayat lokal dihapus.')
        return
      }

      await deleteBmiRiwayat(idBmi, memberId)
      setHistory((prev) => prev.filter((item) => item.idBmi !== idBmi))
      setFeedback('Catatan riwayat BMI dihapus.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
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

      <div className="gy-card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <h3 className="gy-card-title" style={{ marginBottom: '4px' }}>BMI Aktif (Dashboard)</h3>
            <p className="gy-helper-text" style={{ marginBottom: 0 }}>
              Angka ini yang tampil di Dashboard. Diperbarui saat kamu klik "Tetapkan sebagai BMI Aktif" atau "Jadikan Aktif".
            </p>
          </div>
          {activeBmi?.nilaiBmi != null ? (
            <div style={{ textAlign: 'right' }}>
              <div className="gy-cell-strong">{activeBmi.nilaiBmi}</div>
              <div className="gy-helper-text" style={{ marginBottom: '4px' }}>
                {activeBmi.beratKg} kg · {activeBmi.tinggiCm} cm
              </div>
              <StatusBadge status={activeBmi.kategori || 'Normal'} tone="soft" />
            </div>
          ) : (
            <span className="gy-helper-text">Belum ditetapkan</span>
          )}
        </div>
      </div>

      <div className="gy-card" style={{ marginBottom: '20px' }}>
        <h3 className="gy-card-title">Kalkulator BMI</h3>
        <form onSubmit={handleCalculate}>
          <div className="gy-field">
            <label className="gy-label" htmlFor="bmi-weight">Berat Badan (kg)</label>
            <input
              id="bmi-weight"
              type="number"
              step="0.1"
              min="1"
              className="gy-input"
              placeholder="Contoh: 55.5"
              value={beratInput}
              onChange={(e) => setBeratInput(e.target.value)}
            />
          </div>
          <div className="gy-field">
            <label className="gy-label" htmlFor="bmi-height">Tinggi Badan (cm)</label>
            <input
              id="bmi-height"
              type="number"
              step="0.1"
              min="1"
              className="gy-input"
              placeholder="Contoh: 162"
              value={tinggiInput}
              onChange={(e) => setTinggiInput(e.target.value)}
            />
          </div>
          <button type="submit" className="gy-btn gy-btn--primary">
            Hitung BMI
          </button>
        </form>

        {calcResult && (
          <div className="gy-card" style={{ marginTop: '16px', background: '#f8f9fb' }}>
            <div className="gy-cell-strong" style={{ marginBottom: '6px' }}>
              Hasil: {calcResult.nilaiBmi} ({calcResult.kategori})
            </div>
            <p className="gy-helper-text" style={{ marginBottom: '12px' }}>
              {calcResult.beratKg} kg · {calcResult.tinggiCm} cm
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                className="gy-btn gy-btn--secondary gy-btn--small"
                disabled={saving || savedCalcKey === `${calcResult.beratKg}|${calcResult.tinggiCm}`}
                onClick={handleSaveHistory}
              >
                {savedCalcKey === `${calcResult.beratKg}|${calcResult.tinggiCm}`
                  ? 'Tersimpan di Riwayat'
                  : 'Simpan ke Riwayat'}
              </button>
              <button
                type="button"
                className="gy-btn gy-btn--primary gy-btn--small"
                disabled={saving}
                onClick={() => handleSetActiveBmi(calcResult)}
              >
                Tetapkan sebagai BMI Aktif
              </button>
            </div>
            <p className="gy-helper-text" style={{ marginTop: '10px', marginBottom: 0 }}>
              "Simpan ke Riwayat" hanya menambah tabel riwayat. "Tetapkan sebagai BMI Aktif" mengubah BMI di Dashboard dan otomatis masuk riwayat tanpa menggandakan data yang sudah disimpan.
            </p>
          </div>
        )}
      </div>

      <div className="gy-coach-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 className="gy-section-heading" style={{ marginBottom: 0 }}>Riwayat BMI</h3>
          {canPersist && (
            <button
              type="button"
              className="gy-btn gy-btn--secondary gy-btn--small"
              onClick={loadBmiData}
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
                <th>Tanggal</th>
                <th>Berat / Tinggi</th>
                <th>BMI</th>
                <th>Kategori</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>Memuat riwayat BMI...</td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>Belum ada riwayat BMI.</td>
                </tr>
              ) : (
                history.map((item) => {
                  const isCurrentActive =
                    activeBmi?.nilaiBmi != null &&
                    Number(item.beratKg) === Number(activeBmi.beratKg) &&
                    Number(item.tinggiCm) === Number(activeBmi.tinggiCm)

                  return (
                    <tr key={item.idBmi}>
                      <td>
                        {item.tanggalHitung
                          ? `${formatTanggalIndo(item.tanggalHitung)} · ${formatJam(item.tanggalHitung)}`
                          : '-'}
                      </td>
                      <td>{item.beratKg} kg · {item.tinggiCm} cm</td>
                      <td className="gy-cell-strong">{item.nilaiBmi}</td>
                      <td><StatusBadge status={item.kategori} tone="soft" /></td>
                      <td style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {isCurrentActive ? (
                          <StatusBadge status="ACTIVE" tone="soft" />
                        ) : (
                          <button
                            type="button"
                            className="gy-action-link gy-action-link--primary"
                            disabled={saving}
                            onClick={() => handleSetActiveBmi(item)}
                          >
                            Jadikan Aktif
                          </button>
                        )}
                        <button
                          type="button"
                          className="gy-action-link"
                          disabled={saving}
                          onClick={() => handleDeleteHistory(item.idBmi)}
                        >
                          Hapus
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
    </section>
  )
}