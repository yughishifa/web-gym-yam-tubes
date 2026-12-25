import { useCallback, useEffect, useState } from 'react'
import AdminLayout from './components/AdminLayout'
import CoachLayout from './components/CoachLayout'
import MemberLayout from './components/MemberLayout'
import RoleGuard from './components/RoleGuard'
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
import AdminCoachesPage from './pages/AdminCoachesPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminMembersPage from './pages/AdminMembersPage'
import AdminPackagesPage from './pages/AdminPackagesPage'
import AdminPaymentsPage from './pages/AdminPaymentsPage'
import CoachDashboardPage from './pages/CoachDashboardPage'
import CoachMembersPage from './pages/CoachMembersPage'
import CoachProfilePage from './pages/CoachProfilePage'
import CoachSessionDetailPage from './pages/CoachSessionDetailPage'
import PackagesPage from './pages/PackagesPage'
import PaymentPage from './pages/PaymentPage'
import SubscriptionPage from './pages/SubscriptionPage'
import {
  getAdminProfileId,
  getCoachProfileId,
  getCurrentUser,
  getMemberProfileId,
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

const DEV_MEMBER_USER = {
  idPengguna: 1,
  idProfil: 1,
  nama: 'Member Demo',
  email: 'member@demo.local',
  role: 'MEMBER',
}

const DEV_COACH_USER = {
  idPengguna: 2,
  idProfil: 1,
  nama: 'Rudi Santoso',
  email: 'rudi@gymyam.local',
  role: 'COACH',
}

const DEV_ADMIN_USER = {
  idPengguna: 3,
  idProfil: 1,
  nama: 'Admin Gym YAM',
  email: 'admin@gymyam.local',
  role: 'ADMIN',
}

function nextId(list, key) {
  const max = list.reduce((acc, item) => Math.max(acc, Number(item[key] || 0)), 0)
  return max + 1
}

export default function App() {
  const [user, setUser] = useState(() => getCurrentUser())
  const [memberPage, setMemberPage] = useState('paket')
  const [coachPage, setCoachPage] = useState('dashboard')
  const [adminPage, setAdminPage] = useState('dashboard')
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const [selectedSessionId, setSelectedSessionId] = useState(42)
  const [useMock, setUseMock] = useState(false)

  // State Coach
  const [coachProfile, setCoachProfile] = useState(MOCK_COACH_PROFILE)
  const [coachSessions, setCoachSessions] = useState(MOCK_COACH_SESSIONS)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState('')

  // State Admin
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

  function handleSelectPackage(paket) {
    setSelectedPackageId(paket.idPaket)
    setMemberPage('pembayaran')
  }

  function handleUseDevMember() {
    setUser(DEV_MEMBER_USER)
    setMemberPage('paket')
    setUseMock(true)
  }

  function handleUseDevCoach() {
    setUser(DEV_COACH_USER)
    setCoachPage('dashboard')
    setUseMock(true)
  }

  function handleUseDevAdmin() {
    setUser(DEV_ADMIN_USER)
    setAdminPage('dashboard')
    setUseMock(true)
  }

  function handleLogout() {
    setUser(null)
    setUseMock(false)
    setSelectedPackageId(null)
  }

  // Handler Coach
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

  // Handler Admin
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
    let targetMemberId = null
    setAdminPayments((prev) => {
      const updated = prev.map((item) => {
        if (item.idPembayaran !== pembayaranId) return item
        targetMemberId = item.idMember
        return {
          ...item,
          idAdmin: verifierAdminId ?? item.idAdmin ?? null,
          statusBayar: approved ? 'VERIFIED' : 'REJECTED',
        }
      })
      saveLocalAdminPayments(updated)
      return updated
    })

    if (approved && targetMemberId != null) {
      setAdminMembers((prev) => {
        const updated = prev.map((m) =>
          Number(m.idMember) === Number(targetMemberId)
            ? { ...m, statusLangganan: 'ACTIVE' }
            : m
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

  function renderDevBar() {
    if (!import.meta.env.DEV) return null
    return (
      <div className="gy-dev-bar" aria-label="Switcher Pratinjau Dev">
        <span className="gy-dev-bar-label">Dev:</span>
        <button
          type="button"
          className={`gy-dev-chip ${role === 'MEMBER' ? 'gy-dev-chip--active' : ''}`}
          onClick={handleUseDevMember}
        >
          Member
        </button>
        <button
          type="button"
          className={`gy-dev-chip ${role === 'COACH' ? 'gy-dev-chip--active' : ''}`}
          onClick={handleUseDevCoach}
        >
          Coach
        </button>
        <button
          type="button"
          className={`gy-dev-chip ${role === 'ADMIN' ? 'gy-dev-chip--active' : ''}`}
          onClick={handleUseDevAdmin}
        >
          Admin
        </button>
      </div>
    )
  }

  if (role === 'ADMIN') {
    let adminContent = null

    if (adminPage === 'dashboard') {
      adminContent = (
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
    } else if (adminPage === 'pembayaran') {
      adminContent = (
        <AdminPaymentsPage
          adminId={adminId}
          payments={adminPayments}
          useMock={useMock}
          onPaymentVerified={handlePaymentVerified}
        />
      )
    } else if (adminPage === 'members') {
      adminContent = (
        <AdminMembersPage
          members={adminMembers}
          packages={adminPackages}
          useMock={useMock}
          onSaveMember={handleSaveAdminMember}
          onDeleteMember={handleDeleteAdminMember}
        />
      )
    } else if (adminPage === 'coaches') {
      adminContent = (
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
    } else if (adminPage === 'paket') {
      adminContent = (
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
    }

    return (
      <>
        <AdminLayout
          activeMenu={adminPage}
          pageTitle={ADMIN_TITLES[adminPage] || 'Dashboard Admin'}
          onNavigate={setAdminPage}
          onLogout={handleLogout}
        >
          <RoleGuard
            user={user}
            allowedRoles={['ADMIN']}
            onUseDevAccount={handleUseDevAdmin}
            devActionLabel="Pratinjau sebagai Admin (Mode Dev)"
          >
            {adminContent}
          </RoleGuard>
        </AdminLayout>
        {renderDevBar()}
      </>
    )
  }

  if (role === 'COACH') {
    let coachContent = null

    if (coachPage === 'dashboard' || coachPage === 'ketersediaan') {
      coachContent = (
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
    } else if (coachPage === 'jadwal') {
      coachContent = (
        <CoachSessionDetailPage
          sessions={coachSessions}
          selectedSessionId={selectedSessionId}
          useMock={useMock}
          onSelectSession={setSelectedSessionId}
          onNoteSaved={handleNoteSaved}
        />
      )
    } else if (coachPage === 'profil') {
      coachContent = (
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
    } else if (coachPage === 'members') {
      coachContent = (
        <CoachMembersPage
          members={MOCK_COACHED_MEMBERS}
          useMock={useMock}
          onViewProgress={handleOpenSession}
        />
      )
    }

    return (
      <>
        <CoachLayout
          activeMenu={coachPage}
          pageTitle={COACH_TITLES[coachPage] || 'Dashboard Coach'}
          onNavigate={setCoachPage}
          onLogout={handleLogout}
        >
          <RoleGuard
            user={user}
            allowedRoles={['COACH']}
            onUseDevAccount={handleUseDevCoach}
            devActionLabel="Pratinjau sebagai Coach (Mode Dev)"
          >
            {coachContent}
          </RoleGuard>
        </CoachLayout>
        {renderDevBar()}
      </>
    )
  }

  let memberContent = null
  if (memberPage === 'paket') {
    memberContent = (
      <PackagesPage
        useMock={useMock}
        onEnableMock={() => setUseMock(true)}
        onSelectPackage={handleSelectPackage}
      />
    )
  } else if (memberPage === 'langganan') {
    memberContent = (
      <RoleGuard user={user} allowedRoles={['MEMBER']} onUseDevMember={handleUseDevMember}>
        <SubscriptionPage
          memberId={memberId}
          useMock={useMock}
          onEnableMock={() => setUseMock(true)}
          onGoToPackages={() => setMemberPage('paket')}
        />
      </RoleGuard>
    )
  } else if (memberPage === 'pembayaran') {
    memberContent = (
      <RoleGuard user={user} allowedRoles={['MEMBER']} onUseDevMember={handleUseDevMember}>
        <PaymentPage
          memberId={memberId}
          initialPackageId={selectedPackageId}
          useMock={useMock}
          onEnableMock={() => setUseMock(true)}
        />
      </RoleGuard>
    )
  } else {
    memberContent = (
      <div className="gy-state-box">
        <p className="gy-state-title">{MEMBER_TITLES[memberPage] || 'Halaman'}</p>
        <p>Halaman ini berada di area tugas Anggota 1 dan akan dihubungkan saat integrasi.</p>
      </div>
    )
  }

  return (
    <>
      <MemberLayout
        activeMenu={memberPage}
        pageTitle={MEMBER_TITLES[memberPage] || 'GYM YAM'}
        roleLabel={role === 'MEMBER' ? 'Member' : 'Guest'}
        onNavigate={setMemberPage}
        onLogout={handleLogout}
      >
        {memberContent}
      </MemberLayout>
      {renderDevBar()}
    </>
  )
}