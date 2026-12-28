import { useState } from 'react'
import { getPackageFeatures, MOCK_PACKAGES } from '../services/membershipApi'
import { formatRupiah } from '../utils/format'

export default function PackagesPage({ onSelectPackage }) {
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const selectedPackage = MOCK_PACKAGES.find((item) => item.idPaket === selectedPackageId)

  function handleSelect(paket) {
    setSelectedPackageId(paket.idPaket)
    if (onSelectPackage) onSelectPackage(paket)
  }

  return (
    <section>
      <p className="gy-subtitle">Pilih paket yang sesuai dengan kebutuhan dan target latihanmu.</p>
      <div className="gy-banner gy-banner--info">
        <span>Ini tampilan demo frontend. Pilihan paket belum diproses menjadi langganan.</span>
      </div>

      {selectedPackage && (
        <div className="gy-banner gy-banner--success" role="status">
          <span>
            Paket {selectedPackage.namaPaket} dipilih. Langganan dan pembayaran belum dibuat.
          </span>
        </div>
      )}

      <div className="gy-packages-grid">
        {MOCK_PACKAGES.map((paket) => {
          const isGold = String(paket.namaPaket).toLowerCase() === 'gold'
          const isSelected = paket.idPaket === selectedPackageId
          const features = getPackageFeatures(paket.namaPaket)

          return (
            <article
              key={paket.idPaket}
              className={`gy-package-card ${isGold ? 'gy-package-card--featured' : ''} ${
                isSelected ? 'gy-package-card--selected' : ''
              }`}
            >
              {isGold && <span className="gy-package-badge">Pilihan premium</span>}
              <h2 className="gy-package-name">{paket.namaPaket}</h2>
              <div className="gy-package-price">{formatRupiah(paket.harga)}</div>
              <div className="gy-package-duration">Durasi: {paket.durasiHari} hari</div>
              <hr className="gy-divider" />
              <ul className="gy-feature-list">
                {features.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <button
                type="button"
                className={`gy-btn ${isSelected ? 'gy-btn--secondary' : 'gy-btn--primary'} gy-btn--full`}
                onClick={() => handleSelect(paket)}
                aria-pressed={isSelected}
              >
                {isSelected ? 'Paket Dipilih' : 'Pilih Paket'}
              </button>
            </article>
          )
        })}
      </div>
    </section>
  )
}
