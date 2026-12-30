import { useCallback, useEffect, useState } from 'react'

// Layouts & Guards
import AdminLayout from './components/AdminLayout'
import CoachLayout from './components/CoachLayout'
import MemberLayout from './components/MemberLayout'
import RoleGuard from './components/RoleGuard'

// Services
import {
  createAdminCoach,
  createAdminPackage,
  deleteAdminCoach,
  deleteAdminPackage,
  createAdminMember,
  updateAdminMember,
  deleteAdminMember,
  fetchAdminCoaches,
  fetchAdminCoachesList,
  fetchAdminMembers,
  fetchAdminPackages,
  fetchAdminPackagesList,
  fetchAdminPayments,
  getLocalAdminCoaches,
  getLocalAdminMembers,
  getLocalAdminPackages,
  MOCK_ADMIN_COACHES,
  MOCK_ADMIN_MEMBERS,
  MOCK_ADMIN_PACKAGES,
  MOCK_ADMIN_PAYMENTS,
  saveLocalAdminCoaches,
  saveLocalAdminMembers,
  saveLocalAdminPackages,
  saveLocalAdminPayments,
  updateAdminCoach,
  updateAdminPackage,
} from './services/adminApi'
import { getErrorMessage } from './services/apiClient'
import {
  fetchCoachMembers,
  fetchCoachProfile,
  fetchCoaches,
  fetchMemberRiwayat,
  getLocalCoachProfile,
  getLocalCoachSessions,
  MOCK_COACH_PROFILE,
  MOCK_COACH_SESSIONS,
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
import MemberSchedulePage from './pages/MemberSchedulePage'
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
  paket: 'Kelola Paket',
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

function keepLatestSessionPerMember(sessions) {
  const byMemberLatest = new Map()
  for (const item of sessions) {
    const key = Number(item.idMember)
    const existing = byMemberLatest.get(key)
    if (!existing || Number(item.idSesi) > Number(existing.idSesi)) {
      byMemberLatest.set(key, item)
    }
  }
  return Array.from(byMemberLatest.values()).sort(
    (a, b) => Number(b.idSesi || 0) - Number(a.idSesi || 0)
  )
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
  const [prefillCoachId, setPrefillCoachId] = useState(null)
  const [selectedSessionId, setSelectedSessionId] = useState(null)
  const [selectedMemberId, setSelectedMemberId] = useState(null)
  const [bmiRefreshKey, setBmiRefreshKey] = useState(0)
  const [useMock, setUseMock] = useState(false)

  // Coach State
  const [coachProfile, setCoachProfile] = useState(MOCK_COACH_PROFILE)
  const [coachSessions, setCoachSessions] = useState([])
  const [coachMembers, setCoachMembers] = useState([])
  const [loadingMembers, setLoadingMembers] = useState(false)
  const [membersError, setMembersError] = useState('')
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState('')

  // Admin State (dibaca dari DB di mode non-mock, localStorage/MOCK hanya di mode mock)
  const [adminMembers, setAdminMembers] = useState(() =>
    useMock ? getLocalAdminMembers() || MOCK_ADMIN_MEMBERS : []
  )
  const [adminCoaches, setAdminCoaches] = useState(() =>
    useMock ? getLocalAdminCoaches() || MOCK_ADMIN_COACHES : []
  )
  const [adminPackages, setAdminPackages] = useState(() =>
    useMock ? getLocalAdminPackages() || MOCK_ADMIN_PACKAGES : []
  )
  const [adminPayments, setAdminPayments] = useState(() => (useMock ? MOCK_ADMIN_PAYMENTS : []))
  const [adminMembersError, setAdminMembersError] = useState('')
  const [adminCoachesError, setAdminCoachesError] = useState('')
  const [adminPackagesError, setAdminPackagesError] = useState('')
  const [adminPaymentsError, setAdminPaymentsError] = useState('')
  const [adminLoading, setAdminLoading] = useState(false)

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

    if (useMock) {
      const mockList =
        Array.isArray(localSessions) && localSessions.length > 0
          ? keepLatestSessionPerMember(localSessions)
          : MOCK_COACH_SESSIONS
      setCoachSessions(mockList)
      setSelectedSessionId((prev) => prev ?? mockList[0]?.idSesi ?? null)
      setCoachProfile({
        ...MOCK_COACH_PROFILE,
        nama: user?.nama || MOCK_COACH_PROFILE.nama,
        ...(localProfile || {}),
      })
      setCoachLoading(false)
      return
    }

    try {
      const [list, backendProfile] = await Promise.all([
        fetchCoaches(),
        coachId ? fetchCoachProfile(coachId).catch(() => null) : Promise.resolve(null),
      ])
      const matched = Array.isArray(list)
        ? list.find((item) => Number(item.idCoach) === Number(coachId))
        : null
      const serverCoach = backendProfile || matched

      const mergedProfile = {
        ...MOCK_COACH_PROFILE,
        ...(serverCoach || {}),
        nama: user?.nama || MOCK_COACH_PROFILE.nama,
        spesialisasi:
          serverCoach?.spesialisasi ?? localProfile?.spesialisasi ?? MOCK_COACH_PROFILE.spesialisasi,
        bio: serverCoach?.bio ?? localProfile?.bio ?? '',
        ketersediaan: serverCoach?.ketersediaan ?? localProfile?.ketersediaan ?? true,
      }

      setCoachProfile(mergedProfile)
      if (coachId && serverCoach) {
        saveLocalCoachProfile(coachId, mergedProfile)
      }
    } catch (err) {
      setCoachError(getErrorMessage(err))
    } finally {
      setCoachLoading(false)
    }
  }, [coachId, role, useMock, user?.nama])

  const loadCoachMembers = useCallback(async () => {
    if (role !== 'COACH') return

    if (!coachId) {
      setCoachMembers([])
      setCoachSessions([])
      setMembersError('ID profil coach belum ditemukan di session login.')
      return
    }

    if (useMock) {
      setCoachMembers([])
      setCoachSessions(MOCK_COACH_SESSIONS)
      setMembersError('')
      return
    }

    setLoadingMembers(true)
    setMembersError('')
    try {
      const rows = await fetchCoachMembers(coachId)
      const memberList = Array.isArray(rows) ? rows : []
      setCoachMembers(memberList)

      if (memberList.length === 0) {
        setCoachSessions([])
        setSelectedSessionId(null)
        return
      }

      const historyGroups = await Promise.all(
        memberList.map(async (member) => {
          try {
            const sesiRows = await fetchMemberRiwayat(member.idMember)
            return (Array.isArray(sesiRows) ? sesiRows : [])
              .filter((s) => Number(s.idCoach) === Number(coachId))
              .map((s) => ({
                idSesi: s.idSesi,
                idMember: s.idMember,
                idCoach: s.idCoach,
                namaMember: member.nama,
                tanggalSesi: s.tanggalSesi,
                statusSesi: s.statusSesi || 'SCHEDULED',
                riwayatCatatan: s.catatanBimbingan
                  ? [
                    {
                      id: `db-${s.idSesi}`,
                      tanggal: s.tanggalSesi || new Date().toISOString(),
                      teks: s.catatanBimbingan,
                    },
                  ]
                  : [],
              }))
          } catch {
            return []
          }
        })
      )

      const uniqueSessions = keepLatestSessionPerMember(historyGroups.flat())
      setCoachSessions(uniqueSessions)
      saveLocalCoachSessions(coachId, uniqueSessions)
      setSelectedSessionId((prev) => {
        if (prev && uniqueSessions.some((s) => Number(s.idSesi) === Number(prev))) {
          return prev
        }
        return uniqueSessions[0]?.idSesi ?? null
      })
    } catch (err) {
      setMembersError(getErrorMessage(err))
      setCoachMembers([])
      setCoachSessions([])
    } finally {
      setLoadingMembers(false)
    }
  }, [coachId, role, useMock])

  const refreshAdminPayments = useCallback(async () => {
    if (useMock) {
      setAdminPayments(MOCK_ADMIN_PAYMENTS)
      setAdminPaymentsError('')
      return
    }
    const list = await fetchAdminPayments()
    setAdminPayments(Array.isArray(list) ? list : [])
    setAdminPaymentsError('')
  }, [useMock])

  const loadAdminData = useCallback(async () => {
    if (role !== 'ADMIN') return

    if (useMock) {
      setAdminMembers(getLocalAdminMembers() || MOCK_ADMIN_MEMBERS)
      setAdminCoaches(getLocalAdminCoaches() || MOCK_ADMIN_COACHES)
      setAdminPackages(getLocalAdminPackages() || MOCK_ADMIN_PACKAGES)
      setAdminPayments(MOCK_ADMIN_PAYMENTS)
      setAdminMembersError('')
      setAdminCoachesError('')
      setAdminPackagesError('')
      setAdminPaymentsError('')
      setAdminLoading(false)
      return
    }

    setAdminLoading(true)
    setAdminMembersError('')
    setAdminCoachesError('')
    setAdminPackagesError('')
    setAdminPaymentsError('')

    try {
      const fetchMembersFn = typeof fetchAdminMembers === 'function' ? fetchAdminMembers : null
      const fetchCoachesFn =
        typeof fetchAdminCoachesList === 'function' ? fetchAdminCoachesList : fetchAdminCoaches
      const fetchPackagesFn =
        typeof fetchAdminPackagesList === 'function' ? fetchAdminPackagesList : fetchAdminPackages

      const [membersRes, coachesRes, packagesRes, paymentsRes] = await Promise.allSettled([
        fetchMembersFn ? fetchMembersFn(adminId) : Promise.resolve(MOCK_ADMIN_MEMBERS),
        fetchCoachesFn(adminId),
        fetchPackagesFn(adminId),
        fetchAdminPayments(),
      ])

      if (membersRes.status === 'fulfilled') {
        setAdminMembers(Array.isArray(membersRes.value) ? membersRes.value : [])
      } else {
        setAdminMembersError(getErrorMessage(membersRes.reason))
        setAdminMembers([])
      }

      if (coachesRes.status === 'fulfilled') {
        setAdminCoaches(Array.isArray(coachesRes.value) ? coachesRes.value : [])
      } else {
        setAdminCoachesError(getErrorMessage(coachesRes.reason))
        setAdminCoaches(MOCK_ADMIN_COACHES)
      }

      if (packagesRes.status === 'fulfilled') {
        setAdminPackages(Array.isArray(packagesRes.value) ? packagesRes.value : [])
      } else {
        setAdminPackagesError(getErrorMessage(packagesRes.reason))
        setAdminPackages(MOCK_ADMIN_PACKAGES)
      }

      if (paymentsRes.status === 'fulfilled') {
        setAdminPayments(Array.isArray(paymentsRes.value) ? paymentsRes.value : [])
      } else {
        setAdminPaymentsError(getErrorMessage(paymentsRes.reason))
        setAdminPayments(MOCK_ADMIN_PAYMENTS)
      }
    } catch (e) {
      const msg = getErrorMessage(e)
      setAdminMembersError(msg)
      setAdminCoachesError(msg)
      setAdminPackagesError(msg)
      setAdminPaymentsError(msg)
      setAdminMembers([])
      setAdminCoaches(MOCK_ADMIN_COACHES)
      setAdminPackages(MOCK_ADMIN_PACKAGES)
      setAdminPayments(MOCK_ADMIN_PAYMENTS)
    } finally {
      setAdminLoading(false)
    }
  }, [adminId, role, useMock])

  useEffect(() => {
    loadCoachData()
  }, [loadCoachData])

  useEffect(() => {
    loadCoachMembers()
  }, [loadCoachMembers])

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
    const id = paket?.idPaket ?? paket?.id ?? null
    setSelectedPackageId(id)
  }

  function handlePaymentSubmitted() {
    setSelectedPackageId(null)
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
    setPrefillCoachId(null)
    setSelectedMemberId(null)
    setSelectedSessionId(null)
    setShowLogoutPage(true)
    setAuthPage('login')
  }

  function handleStartScheduleWithCoach(coachIdTarget) {
    setPrefillCoachId(Number(coachIdTarget))
    setMemberPage('jadwal')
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

  function handleNoteSaved(sesiId, teks, nextStatus) {
    setCoachSessions((prev) => {
      const updated = prev.map((item) => {
        if (Number(item.idSesi) !== Number(sesiId)) return item
        const updatedItem = {
          ...item,
          statusSesi: nextStatus || item.statusSesi,
        }
        if (useMock && teks) {
          const today = new Date().toISOString().slice(0, 10)
          updatedItem.riwayatCatatan = [
            { id: `note-${Date.now()}`, tanggal: today, teks },
            ...(item.riwayatCatatan || []),
          ]
        }
        return updatedItem
      })
      if (useMock) saveLocalCoachSessions(coachId, updated)
      return updated
    })
  }

  function handleOpenSession(sesiId) {
    setSelectedSessionId(sesiId)
    setCoachPage('jadwal')
  }

  function handleSelectMemberProgress(memberIdTarget) {
    setSelectedMemberId(memberIdTarget)
    const matchingSession = coachSessions.find(
      (item) => Number(item.idMember) === Number(memberIdTarget)
    )
    if (matchingSession) {
      setSelectedSessionId(matchingSession.idSesi)
    }
    setCoachPage('jadwal')
  }

  // --- Admin Handlers ---
  async function handleSaveAdminMember(payload, editingId) {
    if (useMock) {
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
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    if (editingId) {
      await updateAdminMember(editingId, payload, adminId)
    } else {
      await createAdminMember(payload, adminId)
    }
    await loadAdminData()
  }

  async function handleDeleteAdminMember(idMember) {
    if (useMock) {
      setAdminMembers((prev) => {
        const updated = prev.filter((item) => item.idMember !== idMember)
        saveLocalAdminMembers(updated)
        return updated
      })
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    await deleteAdminMember(idMember, adminId)
    await loadAdminData()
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

  async function handleSaveAdminCoach(payload, editingId) {
    if (useMock) {
      setAdminCoaches((prev) => {
        const updated = editingId
          ? prev.map((item) => (item.idCoach === editingId ? { ...item, ...payload } : item))
          : [...prev, { idCoach: nextId(prev, 'idCoach'), idPengguna: Date.now(), ...payload }]
        saveLocalAdminCoaches(updated)
        return updated
      })
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    if (editingId) {
      await updateAdminCoach(editingId, payload, adminId)
    } else {
      await createAdminCoach(payload, adminId)
    }
    await loadAdminData()
  }

  async function handleDeleteAdminCoach(targetCoachId) {
    if (useMock) {
      setAdminCoaches((prev) => {
        const updated = prev.filter((item) => item.idCoach !== targetCoachId)
        saveLocalAdminCoaches(updated)
        return updated
      })
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    await deleteAdminCoach(targetCoachId, adminId)
    await loadAdminData()
  }

  async function handlePaymentVerified(pembayaranId, approved, verifierAdminId) {
    if (!useMock) {
      await refreshAdminPayments()
      return
    }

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

  async function handleSaveAdminPackage(payload, editingId) {
    if (useMock) {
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
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    if (editingId) {
      await updateAdminPackage(editingId, payload, adminId)
    } else {
      await createAdminPackage(payload, adminId)
    }
    await loadAdminData()
  }

  async function handleDeleteAdminPackage(idPaket) {
    if (useMock) {
      setAdminPackages((prev) => {
        const updated = prev.filter((item) => item.idPaket !== idPaket)
        saveLocalAdminPackages(updated)
        return updated
      })
      return
    }
    if (!adminId) throw new Error('ID profil admin belum ditemukan di session login.')
    await deleteAdminPackage(idPaket, adminId)
    await loadAdminData()
  }

  // --- Role Content Renderers ---
  function renderAdminContent() {
    const adminError =
      adminMembersError || adminCoachesError || adminPackagesError || adminPaymentsError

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
            onDisableMock={() => setUseMock(false)}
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
            error={adminPaymentsError}
            onPaymentVerified={handlePaymentVerified}
            onRefresh={refreshAdminPayments}
          />
        )
      case 'members':
        return (
          <AdminMembersPage
            members={adminMembers}
            packages={adminPackages}
            useMock={useMock}
            error={adminMembersError}
            onCreateMember={(payload) => handleSaveAdminMember(payload, null)}
            onUpdateMember={(idMember, payload) => handleSaveAdminMember(payload, idMember)}
            onDeleteMember={handleDeleteAdminMember}
            onRefresh={loadAdminData}
          />
        )
      case 'coaches':
        return (
          <AdminCoachesPage
            coaches={adminCoaches}
            loading={adminLoading}
            error={adminCoachesError}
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
            error={adminPackagesError}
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
            members={coachMembers}
            loading={coachLoading}
            error={coachError}
            useMock={useMock}
            availabilityOnly={coachPage === 'ketersediaan'}
            onEnableMock={() => setUseMock(true)}
            onRetry={() => {
              loadCoachData()
              loadCoachMembers()
            }}
            onAvailabilityChange={handleCoachAvailabilityChange}
            onOpenSession={handleOpenSession}
            onGoToMembers={() => setCoachPage('members')}
          />
        )
      case 'jadwal':
        return (
          <CoachSessionDetailPage
            coachId={coachId}
            sessions={coachSessions}
            selectedSessionId={selectedSessionId}
            selectedMemberId={selectedMemberId}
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
            members={coachMembers}
            loading={loadingMembers}
            error={membersError}
            onRetry={loadCoachMembers}
            onViewProgress={handleSelectMemberProgress}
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
            memberId={memberId}
            selectedPackageId={selectedPackageId}
            useMock={useMock}
            bmiRefreshKey={bmiRefreshKey}
            onNavigate={handleMemberDashboardNavigate}
          />
        )
      case 'bmi':
        return (
          <BmiPage
            memberId={memberId}
            useMock={useMock}
            onActiveBmiUpdated={() => setBmiRefreshKey((prev) => prev + 1)}
          />
        )
      case 'coach':
        return (
          <CoachSelectionPage
            memberId={memberId}
            coaches={useMock ? adminCoaches : undefined}
            onSelectCoach={handleStartScheduleWithCoach}
            useMock={useMock}
          />
        )
      case 'paket':
        return (
          <PackagesPage
            memberId={memberId}
            packages={adminPackages}
            selectedPackageId={selectedPackageId}
            useMock={useMock}
            onSelectPackage={handleSelectPackage}
            onNavigate={setMemberPage}
          />
        )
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
              onPaymentSubmitted={handlePaymentSubmitted}
            />
          </RoleGuard>
        )
      case 'jadwal':
        return (
          <RoleGuard user={user} allowedRoles={['MEMBER']}>
            <MemberSchedulePage
              memberId={memberId}
              prefillCoachId={prefillCoachId}
              useMock={useMock}
              onGoToCoach={() => setMemberPage('coach')}
            />
          </RoleGuard>
        )
      default:
        return (
          <div className="gy-state-box">
            <p className="gy-state-title">{MEMBER_TITLES[memberPage] || 'Halaman'}</p>
            <p>Halaman ini belum dihubungkan.</p>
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