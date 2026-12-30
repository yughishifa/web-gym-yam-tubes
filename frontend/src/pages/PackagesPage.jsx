import { useEffect, useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import { getErrorMessage } from '../services/apiClient'
import { fetchPackages, MOCK_PACKAGES, getPackageFeatures } from '../services/membershipApi'

const PENDING_DRAFT_KEY_PREFIX = 'gym_yam_pending_pkg_'

function formatRupiah(value) {
  const num = Number(value || 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function getPendingPackageDraft(memberId) {
  try {
    const raw = localStorage.getItem(`${PENDING_DRAFT_KEY_PREFIX}${memberId ?? 'demo'}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setPendingPackageDraft(memberId, draft) {
  try {
    const key = `${PENDING_DRAFT_KEY_PREFIX}${memberId ?? 'demo'}`
    if (!draft) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // abaikan error storage
  }
}

export default function PackagesPage({
  memberId,
  packages,
  selectedPackageId = null,
  useMock = false,
  onSelectPackage,
  onNavigate,
}) {
  const [pickedId, setPickedId] = useState(selectedPackageId)
  const [remotePackages, setRemotePackages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const [conflictPrompt, setConflictPrompt] = useState(null) // { currentDraft, nextPaket }

  useEffect(() => {
    if (useMock) return
    let active = true

    Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
    })

    fetchPackages()
      .then((rows) => {
        if (!active) return
        setRemotePackages(Array.isArray(rows) ? rows : [])
      })
      .catch((err) => {
        if (!active) return
        setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [useMock, reloadTick])

  const effectivePackages = useMemo(() => {
    if (useMock) {
      return Array.isArray(packages) && packages.length > 0 ? packages : MOCK_PACKAGES
    }
    if (remotePackages.length > 0) return remotePackages
    if (Array.isArray(packages) && packages.length > 0) return packages
    return error ? MOCK_PACKAGES : []
  }, [useMock, remotePackages, packages, error])

  const activeId = selectedPackageId ?? pickedId

  function goToPayment(paket) {
    const id = paket.idPaket ?? paket.id
    setPickedId(id)
    setPendingPackageDraft(memberId, {
      idPaket: id,
      namaPaket: paket.namaPaket,
      harga: paket.harga,
      unpaid: true,
    })
    onSelectPackage?.(paket)
    onNavigate?.('pembayaran')
  }

  function handleChoose(paket) {
    const nextId = paket.idPaket ?? paket.id
    const draft = getPendingPackageDraft(memberId)

    if (draft?.unpaid && Number(draft.idPaket) !== Number(nextId)) {
      setConflictPrompt({ currentDraft: draft, nextPaket: paket })
      return
    }

    goToPayment(paket)
  }

  function handleKeepCurrentDraft() {
    if (!conflictPrompt) return
    const current = effectivePackages.find(
      (p) => Number(p.idPaket ?? p.id) === Number(conflictPrompt.currentDraft.idPaket)
    )
    setConflictPrompt(null)
    if (current) {
      goToPayment(current)
    } else {
      onNavigate?.('pembayaran')
    }
  }

  function handleSwitchPackage() {
    if (!conflictPrompt) return
    const nextPaket = conflictPrompt.nextPaket
    setConflictPrompt(null)
    goToPayment(nextPaket)
  }

  return (
    <section>
      {!useMock && error && (
        <div
          className="gy-banner gy-banner--info"
          style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', gap: '12px' }}
        >
          <span>Menggunakan data paket fallback ({error}).</span>
          <button
            type="button"
            className="gy-btn gy-btn--secondary gy-btn--small"
            onClick={() => setReloadTick((prev) => prev + 1)}
          >
            Muat Ulang
          </button>
        </div>
      )}

      <div className="gy-banner gy-banner--info" style={{ marginBottom: '20px' }}>
        <span>
          Pilih paket untuk langsung melanjutkan ke menu <strong>Pembayaran</strong>. Status aktif
          langganan akan diperbarui setelah verifikasi pembayaran.
        </span>
      </div>

      {conflictPrompt && (
        <div className="gy-card" style={{ marginBottom: '16px', border: '1px solid #d97706' }}>
          <h3 className="gy-card-title" style={{ marginBottom: '6px' }}>
            Pilihan Paket Belum Dibayar
          </h3>
          <p style={{ marginTop: 0 }}>
            Kamu masih memilih paket <strong>{conflictPrompt.currentDraft.namaPaket}</strong> yang
            belum dibayar. Ubah pilihan paket ke <strong>{conflictPrompt.nextPaket.namaPaket}</strong>{' '}
            atau bayar paket <strong>{conflictPrompt.currentDraft.namaPaket}</strong>?
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="gy-btn gy-btn--primary"
              onClick={handleSwitchPackage}
            >
              Ubah Pilihan Paket
            </button>
            <button
              type="button"
              className="gy-btn gy-btn--secondary"
              onClick={handleKeepCurrentDraft}
            >
              Bayar Paket {conflictPrompt.currentDraft.namaPaket}
            </button>
          </div>
        </div>
      )}

      {!useMock && loading && effectivePackages.length === 0 ? (
        <div className="gy-card">
          <p className="gy-subtitle" style={{ marginBottom: 0 }}>Memuat paket membership...</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px',
          }}
        >
          {effectivePackages.map((paket, idx) => {
            const id = paket.idPaket ?? paket.id ?? idx + 1
            const isSelected = Number(activeId) === Number(id)
            const isPremium =
              Boolean(paket?.isPremium) ||
              String(paket?.namaPaket || '').toLowerCase().includes('gold')
            const durasi = paket?.durasiHari ?? paket?.durasi ?? 30
            const benefits =
              Array.isArray(paket?.fitur) && paket.fitur.length > 0
                ? paket.fitur
                : getPackageFeatures(paket.namaPaket)

            return (
              <div
                key={id}
                className="gy-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: isSelected ? '2px solid var(--gy-primary, #2563eb)' : undefined,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <h3 className="gy-card-title" style={{ marginBottom: 0 }}>
                      {paket.namaPaket || `Paket #${id}`}
                    </h3>
                    {isPremium && <StatusBadge status="Pilihan premium" tone="soft" />}
                  </div>

                  <div className="gy-cell-strong" style={{ fontSize: '1.35rem', marginBottom: '4px' }}>
                    {formatRupiah(paket.harga)}
                  </div>
                  <p className="gy-helper-text" style={{ marginBottom: '14px' }}>
                    Durasi: {durasi} hari
                  </p>

                  <ul style={{ paddingLeft: '18px', margin: '0 0 18px 0' }}>
                    {benefits.map((item) => (
                      <li key={item} style={{ marginBottom: '6px' }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className={isSelected ? 'gy-btn gy-btn--secondary' : 'gy-btn gy-btn--primary'}
                  onClick={() => handleChoose(paket)}
                >
                  {isSelected ? 'Paket Terpilih · Lanjut Bayar' : 'Pilih Paket'}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}