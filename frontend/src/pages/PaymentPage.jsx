import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  fetchPackages,
  getLocalPaymentHistory,
  MOCK_PACKAGES,
  MOCK_PAYMENT_HISTORY,
  saveLocalPaymentHistory,
  saveLocalSubscriptionHistory,
  subscribePackage,
} from '../services/membershipApi'
import { formatPaymentCode, formatRupiah, formatTanggalIndo } from '../utils/format'

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

export default function PaymentPage({
  memberId,
  initialPackageId,
  useMock,
  onEnableMock,
}) {
  const [packages, setPackages] = useState([])
  const [selectedPaketId, setSelectedPaketId] = useState(
    initialPackageId ? String(initialPackageId) : ''
  )
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitMessage, setSubmitMessage] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [proofFile, setProofFile] = useState(null)
  const [proofPreview, setProofPreview] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    const localHistory = getLocalPaymentHistory(memberId)

    if (useMock) {
      setPackages(MOCK_PACKAGES)
      setSelectedPaketId((prev) =>
        prev || String(initialPackageId || MOCK_PACKAGES[0].idPaket)
      )
      setPayments([...localHistory, ...MOCK_PAYMENT_HISTORY])
      setLoading(false)
      return
    }

    try {
      const data = await fetchPackages()
      const list = Array.isArray(data) ? data : []
      setPackages(list)
      setSelectedPaketId((prev) => {
        if (prev && list.some((p) => String(p.idPaket) === String(prev))) return prev
        if (initialPackageId && list.some((p) => String(p.idPaket) === String(initialPackageId))) {
          return String(initialPackageId)
        }
        return list[0] ? String(list[0].idPaket) : ''
      })
      setPayments(localHistory)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [initialPackageId, memberId, useMock])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (initialPackageId) {
      setSelectedPaketId(String(initialPackageId))
    }
  }, [initialPackageId])

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview)
    }
  }, [proofPreview])

  const selectedPackage = packages.find(
    (paket) => String(paket.idPaket) === String(selectedPaketId)
  )

  function handleFileChange(event) {
    setSubmitError('')
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setSubmitError('Bukti transfer harus berupa file gambar (JPG/PNG).')
      event.target.value = ''
      return
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setSubmitError('Ukuran file bukti maksimal 2 MB.')
      event.target.value = ''
      return
    }

    if (proofPreview) URL.revokeObjectURL(proofPreview)
    setProofFile(file)
    setProofPreview(URL.createObjectURL(file))
  }

  function handleRemoveFile() {
    if (proofPreview) URL.revokeObjectURL(proofPreview)
    setProofFile(null)
    setProofPreview('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitMessage('')
    setSubmitError('')

    if (!selectedPackage) {
      setSubmitError('Pilih paket membership terlebih dahulu.')
      return
    }

    setSubmitting(true)

    try {
      if (useMock) {
        const fakeId = Math.floor(Date.now() / 1000) % 1000
        const newPayment = {
          idPembayaran: fakeId,
          tanggalBayar: new Date().toISOString(),
          jumlahBayar: selectedPackage.harga,
          statusBayar: 'WAITING_VERIFICATION',
        }
        const newSub = {
          idLangganan: fakeId,
          namaPaket: selectedPackage.namaPaket,
          tanggalMulai: new Date().toISOString().slice(0, 10),
          tanggalSelesai: null,
          statusLangganan: 'PENDING',
        }
        saveLocalPaymentHistory(memberId, newPayment)
        saveLocalSubscriptionHistory(memberId, newSub)
        setPayments((prev) => [newPayment, ...prev])
        setSubmitMessage('Simulasi berhasil: pengajuan pembayaran berstatus "Menunggu".')
        handleRemoveFile()
        return
      }

      if (!memberId) {
        setSubmitError('ID profil member belum ditemukan di session login.')
        return
      }

      const result = await subscribePackage(memberId, selectedPackage.idPaket)
      const langganan = result?.langganan
      const pembayaran = result?.pembayaran

      if (pembayaran) {
        saveLocalPaymentHistory(memberId, pembayaran)
        setPayments((prev) => [pembayaran, ...prev])
      }
      if (langganan) {
        saveLocalSubscriptionHistory(memberId, langganan)
      }

      setSubmitMessage('Pengajuan pembayaran berhasil dikirim dan berstatus "Menunggu".')
      handleRemoveFile()
    } catch (err) {
      setSubmitError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="gy-state-box">Memuat halaman pembayaran...</div>
  }

  if (error) {
    return (
      <div className="gy-state-box">
        <p className="gy-state-title">Gagal Memuat Paket Pembayaran</p>
        <p>{error}</p>
        <div className="gy-state-actions">
          <button
            type="button"
            className="gy-btn gy-btn--primary gy-btn--small"
            onClick={loadData}
          >
            Coba Lagi
          </button>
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

      {submitMessage && (
        <div className="gy-banner gy-banner--success">
          <span>{submitMessage}</span>
        </div>
      )}

      {submitError && (
        <div className="gy-banner gy-banner--error">
          <span>{submitError}</span>
        </div>
      )}

      <div className="gy-payment-grid">
        <form className="gy-card" onSubmit={handleSubmit}>
          <h2 className="gy-card-title">Bayar Paket</h2>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-paket-select">
              Pilih Paket
            </label>
            <select
              id="gy-paket-select"
              className="gy-select"
              value={selectedPaketId}
              onChange={(e) => setSelectedPaketId(e.target.value)}
              disabled={packages.length === 0 || submitting}
            >
              {packages.map((paket) => (
                <option key={paket.idPaket} value={String(paket.idPaket)}>
                  {paket.namaPaket} - {formatRupiah(paket.harga)}
                </option>
              ))}
            </select>
          </div>

          <div className="gy-field">
            <label className="gy-label" htmlFor="gy-jumlah-bayar">
              Jumlah Bayar
            </label>
            <input
              id="gy-jumlah-bayar"
              type="text"
              className="gy-input-readonly"
              value={selectedPackage ? formatRupiah(selectedPackage.harga) : 'Rp 0'}
              readOnly
            />
          </div>

          <div className="gy-field">
            <span className="gy-label">Bukti Transfer (opsional)</span>
            <label className="gy-upload-box" htmlFor="gy-bukti-upload">
              {proofPreview ? (
                <img src={proofPreview} alt="Pratinjau bukti transfer" className="gy-upload-preview" />
              ) : (
                <span>Klik untuk unggah gambar</span>
              )}
              <input
                id="gy-bukti-upload"
                type="file"
                accept="image/*"
                className="gy-upload-input"
                onChange={handleFileChange}
              />
            </label>
            {proofFile && (
              <div className="gy-upload-meta">
                <span>{proofFile.name}</span>
                <button type="button" className="gy-link-danger" onClick={handleRemoveFile}>
                  Hapus
                </button>
              </div>
            )}
            <p className="gy-helper-text">
              File bukti saat ini disimpan sebagai pratinjau lokal (endpoint backend belum menerima upload bukti).
            </p>
          </div>

          <button
            type="submit"
            className="gy-btn gy-btn--primary gy-btn--full"
            disabled={!selectedPackage || submitting}
          >
            {submitting ? 'Memproses...' : 'Bayar Sekarang'}
          </button>
        </form>

        <div className="gy-card">
          <h2 className="gy-card-title">Riwayat Pembayaran</h2>
          <div className="gy-table-wrap">
            <table className="gy-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tanggal</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}>
                      Belum ada riwayat pembayaran.
                    </td>
                  </tr>
                ) : (
                  payments.map((row, idx) => (
                    <tr key={`${row.idPembayaran}-${idx}`}>
                      <td>{formatPaymentCode(row.idPembayaran)}</td>
                      <td>{formatTanggalIndo(row.tanggalBayar)}</td>
                      <td>{formatRupiah(row.jumlahBayar)}</td>
                      <td>
                        <StatusBadge status={row.statusBayar} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <p className="gy-helper-text">
            Status &quot;Menunggu&quot; berubah menjadi &quot;Terverifikasi&quot; setelah Admin mengecek pembayaran.
          </p>
        </div>
      </div>
    </section>
  )
}