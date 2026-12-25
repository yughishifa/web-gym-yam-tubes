import { useCallback, useEffect, useState } from 'react'
import CoachLayout from './components/CoachLayout'
import MemberLayout from './components/MemberLayout'
import RoleGuard from './components/RoleGuard'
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
import CoachDashboardPage from './pages/CoachDashboardPage'
import CoachMembersPage from './pages/CoachMembersPage'
import CoachProfilePage from './pages/CoachProfilePage'
import CoachSessionDetailPage from './pages/CoachSessionDetailPage'
import PackagesPage from './pages/PackagesPage'
import PaymentPage from './pages/PaymentPage'
import SubscriptionPage from './pages/SubscriptionPage'
import {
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

export default function App() {
  const [user, setUser] = useState(() => getCurrentUser())
  const [memberPage, setMemberPage] = useState('paket')
  const [coachPage, setCoachPage] = useState('dashboard')
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const [selectedSessionId, setSelectedSessionId] = useState(42)
  const [useMock, setUseMock] = useState(false)

  const [coachProfile, setCoachProfile] = useState(MOCK_COACH_PROFILE)
  const [coachSessions, setCoachSessions] = useState(MOCK_COACH_SESSIONS)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState('')

  const role = String(user?.role || '').toUpperCase()
  const memberId = getMemberProfileId(user)
  const coachId = getCoachProfileId(user)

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
        ketersediaan:
          matched?.ketersediaan ?? localProfile?.ketersediaan ?? true,
      })
    } catch (err) {
      setCoachError(getErrorMessage(err))
    } finally {
      setCoachLoading(false)
    }
  }, [coachId, role, useMock, user?.nama])

  useEffect(() => {
    loadCoachData()
  }, [loadCoachData])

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

  function handleLogout() {
    setUser(null)
    setUseMock(false)
    setSelectedPackageId(null)
  }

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
      </div>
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