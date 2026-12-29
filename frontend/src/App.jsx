import { useCallback, useEffect, useState } from 'react'

// Layouts & Guards
import AdminLayout from './components/AdminLayout'
import CoachLayout from './components/CoachLayout'
import MemberLayout from './components/MemberLayout'
import RoleGuard from './components/RoleGuard'

// Services
import {
  fetchAdminCoaches,
  fetchAdminPackages,
  getLocalAdminCoaches,
  getLocalAdminMembers,
  getLocalAdminPackages,
  getLocalAdminPayments,
  MOCK_ADMIN_COACHES,
  MOCK_ADMIN_MEMBERS,
  MOCK_ADMIN_PACKAGES,
  MOCK_ADMIN_PAYMENTS,
  saveLocalAdminCoaches,
  saveLocalAdminMembers,
  saveLocalAdminPackages,
  saveLocalAdminPayments,
} from './services/adminApi'
import { getErrorMessage } from './services/apiClient'
import {
  fetchCoaches,
  getLocalCoachProfile,
  getLocalCoachSessions,
  MOCK_COACH_PROFILE,
  MOCK_COACH_SESSIONS,
  MOCK_COACHED_MEMBERS,
  saveLocalCoachProfile,
  saveLocalCoachSessions,
} from './services/coachApi'

// Pages
import AdminCoachesPage from './pages/AdminCoachesPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminMembersPage from './pages/AdminMembersPage'
import AdminPackagesPage from './pages/AdminPackagesPage'
import AdminPaymentsPage from './pages/AdminPaymentsPage'
import BmiPage from './pages/BmiPage'
import CoachDashboardPage from './pages/CoachDashboardPage'
import CoachMembersPage from './pages/CoachMembersPage'
import CoachProfilePage from './pages/CoachProfilePage'
import CoachSelectionPage from './pages/CoachSelectionPage'
import CoachSessionDetailPage from './pages/CoachSessionDetailPage'
import GuestBmiPage from './pages/GuestBmiPage'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import MemberDashboardPage from './pages/MemberDashboardPage'
import PackagesPage from './pages/PackagesPage'
import PaymentPage from './pages/PaymentPage'
import RegisterPage from './pages/RegisterPage'
import SubscriptionPage from './pages/SubscriptionPage'

// Utils & Styles
import {
  clearCurrentUser,
  getAdminProfileId,
  getCoachProfileId,
  getCurrentUser,
  getMemberProfileId,
  saveCurrentUser,
} from './utils/session'
import './styles/gymyam.css'

const MEMBER_TITLES = {
  dashboard: 'Dashboard',
  bmi: 'Hitung BMI',
  paket: 'Paket Membership',
  langganan: 'Langganan Saya',
  pembayaran: 'Pembayaran',
  coach: 'Pilih Coach',
  jadwal: 'Jadwal Sesi',
}

const COACH_TITLES = {
  dashboard: 'Dashboard Coach',
  members: 'Member Bimbingan',
  jadwal: 'Detail Sesi Bimbingan',
  ketersediaan: 'Ketersediaan',
  profil: 'Profil Coach',
}

const ADMIN_TITLES = {
  dashboard: 'Dashboard Admin',
  pembayaran: 'Verifikasi Pembayaran',
  members: 'Kelola Member',
  coaches: 'Kelola Coach',
  paket: 'Kelola Paket Membership',
}

const GUEST_ROUTE_MAP = {
  '/': 'landing',
  '/login': 'login',
  '/register': 'register',
}

const MEMBER_ROUTE_MAP = {
  '/member/bmi': 'bmi',
  '/member/packages': 'paket',
  '/member/payments': 'pembayaran',
  '/member/subscription': 'langganan',
  '/member/coach': 'coach',
  '/member/schedule': 'jadwal',
}

function nextId(list, key) {
  const max = list.reduce((acc, item) => Math.max(acc, Number(item[key] || 0)), 0)
  return max + 1
}

export default function App() {
  // Auth & Navigation State
  const [user, setUser] = useState(() => getCurrentUser())
  const [showLogoutPage, setShowLogoutPage] = useState(false)
  const [authPage, setAuthPage] = useState('landing')
  const [memberPage, setMemberPage] = useState('dashboard')
  const [coachPage, setCoachPage] = useState('dashboard')
  const [adminPage, setAdminPage] = useState('dashboard')
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const [selectedCoachId, setSelectedCoachId] = useState(null)
  const [selectedSessionId, setSelectedSessionId] = useState(42)
  const [useMock, setUseMock] = useState(false)

  // Coach State
  const [coachProfile, setCoachProfile] = useState(MOCK_COACH_PROFILE)
  const [coachSessions, setCoachSessions] = useState(MOCK_COACH_SESSIONS)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState('')

  // Admin State
  const [adminMembers, setAdminMembers] = useState(() => getLocalAdminMembers() || MOCK_ADMIN_MEMBERS)
  const [adminCoaches, setAdminCoaches] = useState(() => getLocalAdminCoaches() || MOCK_ADMIN_COACHES)
  const [adminPayments, setAdminPayments] = useState(() => getLocalAdminPayments() || MOCK_ADMIN_PAYMENTS)
  const [adminPackages, setAdminPackages] = useState(() => getLocalAdminPackages() || MOCK_ADMIN_PACKAGES)
  const [adminLoading, setAdminLoading] = useState(false)
  const [adminError, setAdminError] = useState('')

  const role = String(user?.role || '').toUpperCase()
  const memberId = getMemberProfileId(user)
  const coachId = getCoachProfileId(user)
  const adminId = getAdminProfileId(user)

  // --- Data Loaders ---
  const loadCoachData = useCallback(async () => {
    if (role !== 'COACH') return

    setCoachLoading(true)
    setCoachError('')

    const localProfile = getLocalCoachProfile(coachId)
    const localSessions = getLocalCoachSessions(coachId)
    setCoachSessions(Array.isArray(localSessions) ? localSessions : MOCK_COACH_SESSIONS)

    if (useMock) {
      setCoachProfile({
        ...MOCK_COACH_PROFILE,
        nama: user?.nama || MOCK_COACH_PROFILE.nama,
        ...(localProfile || {}),
      })
      setCoachLoading(false)
      return
    }

    try {
      const list = await fetchCoaches()
      const matched = Array.isArray(list)
        ? list.find((item) => Number(item.idCoach) === Number(coachId))
        : null

      setCoachProfile({
        ...MOCK_COACH_PROFILE,
        ...(matched || {}),
        nama: user?.nama || MOCK_COACH_PROFILE.nama,
        spesialisasi:
          localProfile?.spesialisasi ?? matched?.spesialisasi ?? MOCK_COACH_PROFILE.spesialisasi,
        bio: localProfile?.bio ?? matched?.bio ?? '',
        ketersediaan: matched?.ketersediaan ?? localProfile?.ketersediaan ?? true,
      })
    } catch (err) {
      setCoachError(getErrorMessage(err))
    } finally {
      setCoachLoading(false)
    }
  }, [coachId, role, useMock, user?.nama])

  const loadAdminData = useCallback(async () => {
    if (role !== 'ADMIN') return

    setAdminLoading(true)
    setAdminError('')

    const localMembers = getLocalAdminMembers()
    const localCoaches = getLocalAdminCoaches()
    const localPayments = getLocalAdminPayments()
    const localPackages = getLocalAdminPackages()

    setAdminMembers(Array.isArray(localMembers) ? localMembers : MOCK_ADMIN_MEMBERS)
    setAdminPayments(Array.isArray(localPayments) ? localPayments : MOCK_ADMIN_PAYMENTS)

    if (useMock) {
      setAdminCoaches(Array.isArray(localCoaches) ? localCoaches : MOCK_ADMIN_COACHES)
      setAdminPackages(Array.isArray(localPackages) ? localPackages : MOCK_ADMIN_PACKAGES)
      setAdminLoading(false)
      return
    }

    try {
      const [pkgList, coachList] = await Promise.all([
        fetchAdminPackages(),
        fetchAdminCoaches(),
      ])

      const baseCoaches = Array.isArray(localCoaches) ? localCoaches : MOCK_ADMIN_COACHES
      const mergedCoaches = Array.isArray(coachList)
        ? coachList.map((row) => {
            const meta = baseCoaches.find((item) => Number(item.idCoach) === Number(row.idCoach))
            return {
              ...row,
              nama: meta?.nama || `Coach #${row.idCoach}`,
              email: meta?.email || '',
              noHp: meta?.noHp || '',
            }
          })
        : baseCoaches

      setAdminPackages(Array.isArray(pkgList) ? pkgList : MOCK_ADMIN_PACKAGES)
      setAdminCoaches(mergedCoaches)
    } catch (err) {
      setAdminError(getErrorMessage(err))
    } finally {
      setAdminLoading(false)
    }
  }, [role, useMock])

  useEffect(() => {
    loadCoachData()
  }, [loadCoachData])

  useEffect(() => {
    loadAdminData()
  }, [loadAdminData])

  // --- Navigation & Auth Handlers ---
  function handleGuestNavigate(path) {
    setAuthPage(GUEST_ROUTE_MAP[path] || 'landing')
  }

  function handleMemberDashboardNavigate(target) {
    setMemberPage(MEMBER_ROUTE_MAP[target] || target)
  }

  function handleSelectPackage(paket) {
    setSelectedPackageId(paket.idPaket)
  }

  function handleLogin(nextUser) {
    saveCurrentUser(nextUser)
    setUser(nextUser)
    setShowLogoutPage(false)
    setAuthPage('login')
    setUseMock(false)
    setMemberPage('dashboard')
    setCoachPage('dashboard')
    setAdminPage('dashboard')
  }

  function handleLogout() {
    clearCurrentUser()
    setUser(null)
    setUseMock(false)
    setSelectedPackageId(null)
    setShowLogoutPage(true)
    setAuthPage('login')
  }

  // --- Coach Handlers ---
  function handleCoachAvailabilityChange(nextAvailable) {
    setCoachProfile((prev) => {
      const updated = { ...prev, ketersediaan: nextAvailable }
      saveLocalCoachProfile(coachId, updated)
      return updated
    })
  }

  function handleSaveCoachProfile(updatedProfile) {
    setCoachProfile(updatedProfile)
    saveLocalCoachProfile(coachId, updatedProfile)
  }

  function handleNoteSaved(sesiId, teks) {
    const today = new Date().toISOString().slice(0, 10)
    setCoachSessions((prev) => {
      const updated = prev.map((item) => {
        if (item.idSesi !== sesiId) return item
        const newNote = { id: `note-${Date.now()}`, tanggal: today, teks }
        return {
          ...item,
          statusSesi: 'COMPLETED',
          riwayatCatatan: [newNote, ...(item.riwayatCatatan || [])],
        }
      })
      saveLocalCoachSessions(coachId, updated)
      return updated
    })
  }

  function handleOpenSession(sesiId) {
    setSelectedSessionId(sesiId)
    setCoachPage('jadwal')
  }

  // --- Admin Handlers ---
  function handleSaveAdminMember(payload, editingId) {
    setAdminMembers((prev) => {
      const updated = editingId
        ? prev.map((item) => (item.idMember === editingId ? { ...item, ...payload } : item))
        : [
            ...prev,
            {
              idMember: nextId(prev, 'idMember'),
              idPengguna: Date.now(),
              ...payload,
            },
          ]
      saveLocalAdminMembers(updated)
      return updated
    })
  }

  function handleDeleteAdminMember(idMember) {
    setAdminMembers((prev) => {
      const updated = prev.filter((item) => item.idMember !== idMember)
      saveLocalAdminMembers(updated)
      return updated
    })
  }

  function handleToggleAdminCoachAvailability(targetCoachId, nextAvailable) {
    setAdminCoaches((prev) => {
      const updated = prev.map((item) =>
        item.idCoach === targetCoachId ? { ...item, ketersediaan: nextAvailable } : item
      )
      saveLocalAdminCoaches(updated)
      return updated
    })
  }

  function handleSaveAdminCoach(payload, editingId) {
    setAdminCoaches((prev) => {
      const updated = editingId
        ? prev.map((item) => (item.idCoach === editingId ? { ...item, ...payload } : item))
        : [
            ...prev,
            {
              idCoach: nextId(prev, 'idCoach'),
              idPengguna: Date.now(),
              ...payload,
            },
          ]
      saveLocalAdminCoaches(updated)
      return updated
    })
  }

  function handleDeleteAdminCoach(targetCoachId) {
    setAdminCoaches((prev) => {
      const updated = prev.filter((item) => item.idCoach !== targetCoachId)
      saveLocalAdminCoaches(updated)
      return updated
    })
  }

  function handlePaymentVerified(pembayaranId, approved, verifierAdminId) {
    const targetMemberId =
      adminPayments.find((item) => item.idPembayaran === pembayaranId)?.idMember ?? null

    setAdminPayments((prev) => {
      const updated = prev.map((item) =>
        item.idPembayaran === pembayaranId
          ? {
              ...item,
              idAdmin: verifierAdminId ?? item.idAdmin ?? null,
              statusBayar: approved ? 'VERIFIED' : 'REJECTED',
            }
          : item
      )
      saveLocalAdminPayments(updated)
      return updated
    })

    if (approved && targetMemberId != null) {
      setAdminMembers((prev) => {
        const updated = prev.map((member) =>
          Number(member.idMember) === Number(targetMemberId)
            ? { ...member, statusLangganan: 'ACTIVE' }
            : member
        )
        saveLocalAdminMembers(updated)
        return updated
      })
    }
  }

  function handleSaveAdminPackage(payload, editingId) {
    setAdminPackages((prev) => {
      const updated = editingId
        ? prev.map((item) => (item.idPaket === editingId ? { ...item, ...payload } : item))
        : [
            ...prev,
            {
              idPaket: nextId(prev, 'idPaket'),
              ...payload,
            },
          ]
      saveLocalAdminPackages(updated)
      return updated
    })
  }

  function handleDeleteAdminPackage(idPaket) {
    setAdminPackages((prev) => {
      const updated = prev.filter((item) => item.idPaket !== idPaket)
      saveLocalAdminPackages(updated)
      return updated
    })
  }

  // --- Role Content Renderers ---
  function renderAdminContent() {
    switch (adminPage) {
      case 'dashboard':
        return (
          <AdminDashboardPage
            members={adminMembers}
            coaches={adminCoaches}
            payments={adminPayments}
            packages={adminPackages}
            loading={adminLoading}
            error={adminError}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
            onRetry={loadAdminData}
            onNavigate={setAdminPage}
          />
        )
      case 'pembayaran':
        return (
          <AdminPaymentsPage
            adminId={adminId}
            payments={adminPayments}
            useMock={useMock}
            onPaymentVerified={handlePaymentVerified}
          />
        )
      case 'members':
        return (
          <AdminMembersPage
            members={adminMembers}
            packages={adminPackages}
            useMock={useMock}
            onSaveMember={handleSaveAdminMember}
            onDeleteMember={handleDeleteAdminMember}
          />
        )
      case 'coaches':
        return (
          <AdminCoachesPage
            coaches={adminCoaches}
            loading={adminLoading}
            error={adminError}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
            onRetry={loadAdminData}
            onToggleAvailability={handleToggleAdminCoachAvailability}
            onSaveCoach={handleSaveAdminCoach}
            onDeleteCoach={handleDeleteAdminCoach}
          />
        )
      case 'paket':
        return (
          <AdminPackagesPage
            packages={adminPackages}
            loading={adminLoading}
            error={adminError}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
            onRetry={loadAdminData}
            onSavePackage={handleSaveAdminPackage}
            onDeletePackage={handleDeleteAdminPackage}
          />
        )
      default:
        return null
    }
  }

  function renderCoachContent() {
    switch (coachPage) {
      case 'dashboard':
      case 'ketersediaan':
        return (
          <CoachDashboardPage
            coachId={coachId}
            available={Boolean(coachProfile?.ketersediaan)}
            sessions={coachSessions}
            members={MOCK_COACHED_MEMBERS}
            loading={coachLoading}
            error={coachError}
            useMock={useMock}
            availabilityOnly={coachPage === 'ketersediaan'}
            onEnableMock={() => setUseMock(true)}
            onRetry={loadCoachData}
            onAvailabilityChange={handleCoachAvailabilityChange}
            onOpenSession={handleOpenSession}
            onGoToMembers={() => setCoachPage('members')}
          />
        )
      case 'jadwal':
        return (
          <CoachSessionDetailPage
            sessions={coachSessions}
            selectedSessionId={selectedSessionId}
            useMock={useMock}
            onSelectSession={setSelectedSessionId}
            onNoteSaved={handleNoteSaved}
          />
        )
      case 'profil':
        return (
          <CoachProfilePage
            coachId={coachId}
            profile={coachProfile}
            loading={coachLoading}
            error={coachError}
            useMock={useMock}
            onEnableMock={() => setUseMock(true)}
            onRetry={loadCoachData}
            onSaveProfile={handleSaveCoachProfile}
          />
        )
      case 'members':
        return (
          <CoachMembersPage
            members={MOCK_COACHED_MEMBERS}
            useMock={useMock}
            onViewProgress={handleOpenSession}
          />
        )
      default:
        return null
    }
  }

  function renderMemberContent() {
    switch (memberPage) {
      case 'dashboard':
        return (
          <MemberDashboardPage
            user={user}
            onNavigate={handleMemberDashboardNavigate}
          />
        )
      case 'bmi':
        return <BmiPage />
      case 'coach':
        return (
          <CoachSelectionPage
            coaches={MOCK_ADMIN_COACHES}
            selectedCoachId={selectedCoachId}
            onSelectCoach={setSelectedCoachId}
          />
        )
      case 'paket':
        return <PackagesPage onSelectPackage={handleSelectPackage} />
      case 'langganan':
        return (
          <RoleGuard user={user} allowedRoles={['MEMBER']}>
            <SubscriptionPage
              memberId={memberId}
              useMock={useMock}
              onEnableMock={() => setUseMock(true)}
              onGoToPackages={() => setMemberPage('paket')}
            />
          </RoleGuard>
        )
      case 'pembayaran':
        return (
          <RoleGuard user={user} allowedRoles={['MEMBER']}>
            <PaymentPage
              memberId={memberId}
              initialPackageId={selectedPackageId}
              useMock={useMock}
              onEnableMock={() => setUseMock(true)}
            />
          </RoleGuard>
        )
      default:
        return (
          <div className="gy-state-box">
            <p className="gy-state-title">{MEMBER_TITLES[memberPage] || 'Halaman'}</p>
            <p>Halaman ini berada di area tugas Anggota 1 dan akan dihubungkan saat integrasi.</p>
          </div>
        )
    }
  }

  // --- Guest / Auth Screens ---
  if (!['MEMBER', 'COACH', 'ADMIN'].includes(role)) {
    if (showLogoutPage) {
      return (
        <LogoutPage
          onReturnHome={() => {
            setShowLogoutPage(false)
            setAuthPage('landing')
          }}
        />
      )
    }
    if (authPage === 'landing') {
      return <GuestBmiPage onNavigate={handleGuestNavigate} />
    }
    if (authPage === 'register') {
      return (
        <RegisterPage
          onRegister={handleLogin}
          onShowLogin={() => setAuthPage('login')}
        />
      )
    }
    return (
      <LoginPage
        onLogin={handleLogin}
        onShowRegister={() => setAuthPage('register')}
      />
    )
  }

  // --- Authenticated Role Layouts ---
  if (role === 'ADMIN') {
    return (
      <AdminLayout
        activeMenu={adminPage}
        pageTitle={ADMIN_TITLES[adminPage] || 'Dashboard Admin'}
        onNavigate={setAdminPage}
        onLogout={handleLogout}
      >
        <RoleGuard user={user} allowedRoles={['ADMIN']}>
          {renderAdminContent()}
        </RoleGuard>
      </AdminLayout>
    )
  }

  if (role === 'COACH') {
    return (
      <CoachLayout
        activeMenu={coachPage}
        pageTitle={COACH_TITLES[coachPage] || 'Dashboard Coach'}
        onNavigate={setCoachPage}
        onLogout={handleLogout}
      >
        <RoleGuard user={user} allowedRoles={['COACH']}>
          {renderCoachContent()}
        </RoleGuard>
      </CoachLayout>
    )
  }

  return (
    <MemberLayout
      activeMenu={memberPage}
      pageTitle={MEMBER_TITLES[memberPage] || 'GYM YAM'}
      roleLabel={role === 'MEMBER' ? 'Member' : 'Guest'}
      onNavigate={setMemberPage}
      onLogout={handleLogout}
    >
      {renderMemberContent()}
    </MemberLayout>
  )
}