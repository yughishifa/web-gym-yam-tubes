import { useCallback, useEffect, useRef, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import {
  fetchMemberPayments,
  fetchPackages,
  getLocalPaymentHistory,
  MOCK_PACKAGES,
  MOCK_PAYMENT_HISTORY,
  saveLocalPaymentHistory,
  saveLocalSubscriptionHistory,
  subscribePackage,
} from '../services/membershipApi'
import { formatPaymentCode, formatRupiah, formatTanggalIndo } from '../utils/format'
import { setPendingPackageDraft } from './PackagesPage'

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

export default function PaymentPage({
  memberId,
  initialPackageId,
  useMock,
  onEnableMock,
  onPaymentSubmitted,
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
  const [refreshingPayments, setRefreshingPayments] = useState(false)

  const [proofFile, setProofFile] = useState(null)
  const [proofPreview, setProofPreview] = useState('')

  const submitLockRef = useRef(false)
  const fileInputRef = useRef(null)

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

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
      const [data, payResult] = await Promise.all([
        fetchPackages(),
        memberId
          ? fetchMemberPayments(memberId).catch(() => null)
          : Promise.resolve(null),
      ])
      const list = Array.isArray(data) ? data : []
      setPackages(list)
      setSelectedPaketId((prev) => {
        if (prev && list.some((p) => String(p.idPaket) === String(prev))) return prev
        if (initialPackageId && list.some((p) => String(p.idPaket) === String(initialPackageId))) {
          return String(initialPackageId)
        }
        return list[0] ? String(list[0].idPaket) : ''
      })
      setPayments(Array.isArray(payResult) ? payResult : localHistory)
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

  const hasPendingPayment = payments.some((row) => {
    const status = String(row?.statusBayar || '').trim().toUpperCase()
    return status === 'WAITING_VERIFICATION' || status === 'PENDING'
  })

  function handleFileChange(event) {
    setSubmitError('')
    const file = event.target.files?.[0]
    if (!file) return

    const isJpegOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
    const hasValidExt = /\.(jpg|jpeg|png)$/i.test(file.name);
    if (!isJpegOrPng && !hasValidExt) {
      setSubmitError('Bukti transfer harus berupa file gambar JPG/PNG.')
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

  async function handleRefreshPayments() {
    if (refreshingPayments) return
    setRefreshingPayments(true)
    try {
      if (!useMock && memberId) {
        const fresh = await fetchMemberPayments(memberId)
        if (Array.isArray(fresh)) setPayments(fresh)
      }
    } catch (err) {
      setSubmitError(getErrorMessage(err))
    } finally {
      setRefreshingPayments(false)
    }
  }

  function handleRemoveFile() {
    if (proofPreview) URL.revokeObjectURL(proofPreview)
    setProofFile(null)
    setProofPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitLockRef.current || submitting) return

    setSubmitMessage('')
    setSubmitError('')

    if (!selectedPackage) {
      setSubmitError('Pilih paket membership terlebih dahulu.')
      return
    }

    if (hasPendingPayment) {
      setSubmitError(
        'Masih ada pembayaran berstatus "Menunggu". Tunggu verifikasi Admin terlebih dahulu.'
      )
      return
    }

    if (!proofFile) {
      setSubmitError('Bukti transfer wajib diunggah sebelum melanjutkan pembayaran.')
      return
    }

    submitLockRef.current = true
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
        setPendingPackageDraft(memberId, null)
        onPaymentSubmitted?.(newSub, newPayment)
        setSubmitMessage('Simulasi berhasil: pengajuan pembayaran berstatus "Menunggu".')
        handleRemoveFile()
        return
      }

      if (!memberId) {
        setSubmitError('ID profil member belum ditemukan di session login.')
        return
      }

      const buktiDataUrl = await fileToDataUrl(proofFile)
      const result = await subscribePackage(memberId, selectedPackage.idPaket, buktiDataUrl)
      const langganan = result?.langganan
      const pembayaran = result?.pembayaran

      if (pembayaran) {
        saveLocalPaymentHistory(memberId, pembayaran)
        setPayments((prev) => [pembayaran, ...prev])
      }
      if (langganan) {
        saveLocalSubscriptionHistory(memberId, langganan)
      }

      setPendingPackageDraft(memberId, null)
      onPaymentSubmitted?.(langganan, pembayaran)
      setSubmitMessage('Pengajuan pembayaran berhasil dikirim dan berstatus "Menunggu".')
      handleRemoveFile()
    } catch (err) {
      setSubmitError(getErrorMessage(err))
    } finally {
      submitLockRef.current = false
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

      {hasPendingPayment && (
        <div className="gy-banner gy-banner--info">
          <span>
            Kamu sudah memiliki pengajuan pembayaran berstatus <strong>Menunggu</strong>. Tombol
            bayar dikunci sampai Admin memverifikasi pembayaran tersebut.
          </span>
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
              disabled={packages.length === 0 || submitting || hasPendingPayment}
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
            <span className="gy-label">Bukti Transfer (wajib)</span>
            <label className="gy-upload-box" htmlFor="gy-bukti-upload">
              {proofPreview ? (
                <img
                  src={proofPreview}
                  alt="Pratinjau bukti transfer"
                  className="gy-upload-preview"
                />
              ) : (
                <span>Klik untuk unggah gambar</span>
              )}
              <input
                ref={fileInputRef}
                id="gy-bukti-upload"
                type="file"
                accept="image/jpeg,image/png"
                required={!hasPendingPayment}
                disabled={submitting}
                className="gy-upload-input"
                onChange={handleFileChange}
              />
            </label>
            {proofFile && (
              <div className="gy-upload-meta">
                <span>{proofFile.name}</span>
                <button
                  type="button"
                  className="gy-link-danger"
                  onClick={handleRemoveFile}
                  disabled={submitting}
                >
                  Hapus
                </button>
              </div>
            )}
            <p className="gy-helper-text">
              File bukti wajib diunggah (JPG/PNG, maks. 2 MB). Saat ini masih disimpan sebagai
              pratinjau lokal karena endpoint backend belum menerima upload bukti.
            </p>
          </div>

          <button
            type="submit"
            className="gy-btn gy-btn--primary gy-btn--full"
            disabled={!selectedPackage || !proofFile || hasPendingPayment || submitting}
          >
            {hasPendingPayment
              ? 'Menunggu Verifikasi Admin'
              : submitting
                ? 'Memproses...'
                : 'Bayar Sekarang'}
          </button>
        </form>

        <div className="gy-card">
          <div className="gy-section-header">
            <h2 className="gy-card-title" style={{ margin: 0 }}>Riwayat Pembayaran</h2>
            {!useMock && (
              <button
                type="button"
                className="gy-btn gy-btn--secondary gy-btn--small"
                disabled={refreshingPayments}
                onClick={handleRefreshPayments}
              >
                {refreshingPayments ? 'Memuat...' : 'Muat Ulang'}
              </button>
            )}
          </div>
          <div className="gy-table-wrap">
            <table className="gy-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tanggal</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                  <th>Bukti</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: 'center', color: '#6c707c', padding: '24px' }}
                    >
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
            Status &quot;Menunggu&quot; berubah menjadi &quot;Terverifikasi&quot; setelah Admin
            mengecek pembayaran.
          </p>
        </div>
      </div>
    </section>
  )
}