import { useState } from 'react'
import MemberLayout from './components/MemberLayout'
import RoleGuard from './components/RoleGuard'
import PackagesPage from './pages/PackagesPage'
import PaymentPage from './pages/PaymentPage'
import SubscriptionPage from './pages/SubscriptionPage'
import { getCurrentUser, getMemberProfileId } from './utils/session'
import './styles/gymyam.css'

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  bmi: 'Hitung BMI',
  paket: 'Paket Membership',
  langganan: 'Langganan Saya',
  pembayaran: 'Pembayaran',
  coach: 'Pilih Coach',
  jadwal: 'Jadwal Sesi',
}

export default function App() {
  const [user, setUser] = useState(() => getCurrentUser())
  const [activePage, setActivePage] = useState('paket')
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const [useMock, setUseMock] = useState(false)

  const memberId = getMemberProfileId(user)

  function handleSelectPackage(paket) {
    setSelectedPackageId(paket.idPaket)
    setActivePage('pembayaran')
  }

  function handleUseDevMember() {
    setUser({
      idPengguna: 1,
      idProfil: 1,
      nama: 'Member Demo',
      email: 'member@demo.local',
      role: 'MEMBER',
    })
    setUseMock(true)
  }

  function handleLogout() {
    setUser(null)
    setUseMock(false)
    setSelectedPackageId(null)
  }

  function renderPage() {
    if (activePage === 'paket') {
      return (
        <PackagesPage
          useMock={useMock}
          onEnableMock={() => setUseMock(true)}
          onSelectPackage={handleSelectPackage}
        />
      )
    }

    if (activePage === 'langganan') {
      return (
        <RoleGuard user={user} allowedRoles={['MEMBER']} onUseDevMember={handleUseDevMember}>
          <SubscriptionPage
            memberId={memberId}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
            onGoToPackages={() => setActivePage('paket')}
          />
        </RoleGuard>
      )
    }

    if (activePage === 'pembayaran') {
      return (
        <RoleGuard user={user} allowedRoles={['MEMBER']} onUseDevMember={handleUseDevMember}>
          <PaymentPage
            memberId={memberId}
            initialPackageId={selectedPackageId}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
          />
        </RoleGuard>
      )
    }

    return (
      <div className="gy-state-box">
        <p className="gy-state-title">{PAGE_TITLES[activePage] || 'Halaman'}</p>
        <p>Halaman ini berada di area tugas Anggota 1 dan akan dihubungkan saat integrasi.</p>
      </div>
    )
  }

  return (
    <MemberLayout
      activeMenu={activePage}
      pageTitle={PAGE_TITLES[activePage] || 'GYM YAM'}
      roleLabel={user?.role === 'MEMBER' ? 'Member' : 'Guest'}
      onNavigate={setActivePage}
      onLogout={handleLogout}
    >
      {renderPage()}
    </MemberLayout>
  )
}