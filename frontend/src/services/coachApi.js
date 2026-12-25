import { apiRequest } from './apiClient'
import { readLocalObject, writeLocalObject } from '../utils/session'

export const MOCK_COACH_PROFILE = {
  idCoach: 1,
  idPengguna: 2,
  nama: 'Rudi Santoso',
  spesialisasi: 'Kardio & Kekuatan',
  bio: '',
  ketersediaan: true,
}

export const MOCK_COACH_SESSIONS = [
  {
    idSesi: 42,
    idMember: 101,
    namaMember: 'Budi Santoso',
    tanggalSesi: '2026-12-12T09:00:00',
    statusSesi: 'SCHEDULED',
    riwayatCatatan: [
      {
        id: 'n-2',
        tanggal: '2026-12-10',
        teks: 'Fokus pada pola makan, latihan kardio 20 menit.',
      },
      {
        id: 'n-1',
        tanggal: '2026-12-03',
        teks: 'Latihan kekuatan dasar, perlu peregangan lebih lama.',
      },
    ],
  },
  {
    idSesi: 43,
    idMember: 102,
    namaMember: 'Ani Lestari',
    tanggalSesi: '2026-12-12T11:00:00',
    statusSesi: 'COMPLETED',
    riwayatCatatan: [
      {
        id: 'n-3',
        tanggal: '2026-12-12',
        teks: 'Mobilitas bahu dan pinggul membaik, lanjutkan peregangan dinamis.',
      },
    ],
  },
  {
    idSesi: 44,
    idMember: 103,
    namaMember: 'Joko Riyadi',
    tanggalSesi: '2026-12-12T16:00:00',
    statusSesi: 'SCHEDULED',
    riwayatCatatan: [
      {
        id: 'n-4',
        tanggal: '2026-12-08',
        teks: 'Naikkan beban bench press secara bertahap 2,5 kg minggu depan.',
      },
    ],
  },
]

export const MOCK_COACHED_MEMBERS = [
  {
    idMember: 101,
    nama: 'Budi Santoso',
    target: 'Menurunkan berat badan',
    sesiBulanIni: 4,
    status: 'ACTIVE',
    latestSessionId: 42,
  },
  {
    idMember: 102,
    nama: 'Ani Lestari',
    target: 'Fleksibilitas',
    sesiBulanIni: 2,
    status: 'ACTIVE',
    latestSessionId: 43,
  },
  {
    idMember: 103,
    nama: 'Joko Riyadi',
    target: 'Massa otot',
    sesiBulanIni: 3,
    status: 'ACTIVE',
    latestSessionId: 44,
  },
]

export async function fetchCoaches() {
  return apiRequest('/api/coaches')
}

export async function updateCoachAvailability(coachId, tersedia) {
  return apiRequest('/api/coaches/availability', {
    method: 'PATCH',
    body: JSON.stringify({
      coachId: Number(coachId),
      tersedia: Boolean(tersedia),
    }),
  })
}

export async function saveSessionProgress(sesiId, catatanBimbingan) {
  return apiRequest('/api/bookings/progress', {
    method: 'PATCH',
    body: JSON.stringify({
      sesiId: Number(sesiId),
      catatanBimbingan,
    }),
  })
}

// TODO: Ganti ke endpoint update profil coach saat tersedia di backend
export function getLocalCoachProfile(coachId) {
  return readLocalObject(`gym_yam_coach_profile_${coachId ?? 'demo'}`, null)
}

export function saveLocalCoachProfile(coachId, profile) {
  writeLocalObject(`gym_yam_coach_profile_${coachId ?? 'demo'}`, profile)
}

// TODO: Ganti ke GET /api/bookings?coachId=... saat tersedia di backend
export function getLocalCoachSessions(coachId) {
  return readLocalObject(`gym_yam_coach_sessions_${coachId ?? 'demo'}`, null)
}

export function saveLocalCoachSessions(coachId, sessions) {
  writeLocalObject(`gym_yam_coach_sessions_${coachId ?? 'demo'}`, sessions)
}