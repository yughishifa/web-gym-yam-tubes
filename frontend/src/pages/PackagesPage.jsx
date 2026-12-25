import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../services/apiClient'
import {
  fetchPackages,
  getPackageFeatures,
  MOCK_PACKAGES,
} from '../services/membershipApi'
import { formatRupiah } from '../utils/format'

export default function PackagesPage({ useMock, onEnableMock, onSelectPackage }) {
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    if (useMock) {
      setPackages(MOCK_PACKAGES)
      setLoading(false)
      return
    }

    try {
      const data = await fetchPackages()
      setPackages(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [useMock])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <section>
      <p className="gy-subtitle">Pilih paket yang sesuai kebutuhan kamu</p>

      {useMock && (
        <div className="gy-banner gy-banner--info">
          <span>Menampilkan data mock sementara (backend tidak terhubung).</span>
        </div>
      )}

      {loading && (
        <div className="gy-state-box">Memuat daftar paket membership...</div>
      )}

      {!loading && error && (
        <div className="gy-state-box">
          <p className="gy-state-title">Gagal Memuat Paket</p>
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
      )}

      {!loading && !error && packages.length === 0 && (
        <div className="gy-state-box">
          <p className="gy-state-title">Belum Ada Paket Membership</p>
          <p>Admin belum menambahkan paket Bronze, Silver, atau Gold.</p>
        </div>
      )}

      {!loading && !error && packages.length > 0 && (
        <div className="gy-packages-grid">
          {packages.map((paket) => {
            const isGold = String(paket.namaPaket || '').toLowerCase() === 'gold'
            const features = getPackageFeatures(paket.namaPaket)

            return (
              <article
                key={paket.idPaket}
                className={`gy-package-card ${isGold ? 'gy-package-card--featured' : ''}`}
              >
                <h2 className="gy-package-name">{paket.namaPaket}</h2>
                <div className="gy-package-price">{formatRupiah(paket.harga)}</div>
                <div className="gy-package-duration">Durasi: {paket.durasiHari} hari</div>

                <hr className="gy-divider" />

                <ul className="gy-feature-list">
                  {features.map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>

                <button
                  type="button"
                  className="gy-btn gy-btn--primary gy-btn--full"
                  onClick={() => onSelectPackage && onSelectPackage(paket)}
                >
                  Pilih Paket
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}