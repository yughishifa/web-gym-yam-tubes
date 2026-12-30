import { apiRequest } from './apiClient'
import {
  getAdminProfileId,
  getCurrentUser,
  readLocalObject,
  writeLocalObject,
} from '../utils/session'

const KEYS = {
  members: 'gym_yam_admin_members',
  coaches: 'gym_yam_admin_coaches',
  payments: 'gym_yam_admin_payments',
  packages: 'gym_yam_admin_packages',
}

export const MOCK_ADMIN_PACKAGES = [
  {
    idPaket: 1,
    namaPaket: 'Bronze',
    harga: 150000,
    durasiHari: 30,
    deskripsiLayanan: 'Bronze (30 hari)',
  },
  {
    idPaket: 2,
    namaPaket: 'Silver',
    harga: 275000,
    durasiHari: 60,
    deskripsiLayanan: 'Silver (60 hari)',
  },
  {
    idPaket: 3,
    namaPaket: 'Gold',
    harga: 390000,
    durasiHari: 90,
    deskripsiLayanan: 'Gold (90 hari)',
  },
]

export const MOCK_ADMIN_MEMBERS = [
  {
    idMember: 101,
    idPengguna: 11,
    nama: 'Budi Santoso',
    email: 'budi@gymyam.local',
    noHp: '081234567801',
    jenisKelamin: 'Laki-laki',
    beratKg: 78,
    tinggiCm: 173,
    namaPaket: 'Silver',
    statusLangganan: 'ACTIVE',
  },
  {
    idMember: 102,
    idPengguna: 12,
    nama: 'Ani Lestari',
    email: 'ani@gymyam.local',
    noHp: '081234567802',
    jenisKelamin: 'Perempuan',
    beratKg: 54,
    tinggiCm: 162,
    namaPaket: 'Gold',
    statusLangganan: 'ACTIVE',
  },
  {
    idMember: 103,
    idPengguna: 13,
    nama: 'Joko Riyadi',
    email: 'joko@gymyam.local',
    noHp: '081234567803',
    jenisKelamin: 'Laki-laki',
    beratKg: 66,
    tinggiCm: 170,
    namaPaket: 'Bronze',
    statusLangganan: 'PENDING',
  },
  {
    idMember: 104,
    idPengguna: 14,
    nama: 'Siti Rahma',
    email: 'siti@gymyam.local',
    noHp: '081234567804',
    jenisKelamin: 'Perempuan',
    beratKg: 60,
    tinggiCm: 165,
    namaPaket: 'Bronze',
    statusLangganan: 'EXPIRED',
  },
]

export const MOCK_ADMIN_COACHES = [
  {
    idCoach: 1,
    idPengguna: 2,
    nama: 'Rudi Santoso',
    email: 'rudi@gymyam.local',
    noHp: '081299001101',
    spesialisasi: 'Kardio & Kekuatan',
    bio: 'Fokus program fat loss dan latihan beban progresif.',
    ketersediaan: true,
  },
  {
    idCoach: 2,
    idPengguna: 22,
    nama: 'Dina Pratiwi',
    email: 'dina@gymyam.local',
    noHp: '081299001102',
    spesialisasi: 'Mobilitas & Fleksibilitas',
    bio: 'Pendekatan koreksi postur dan latihan fungsional harian.',
    ketersediaan: true,
  },
  {
    idCoach: 3,
    idPengguna: 23,
    nama: 'Bagas Pratama',
    email: 'bagas@gymyam.local',
    noHp: '081299001103',
    spesialisasi: 'Hipertrofi & Massa Otot',
    bio: 'Menyusun split latihan dan panduan beban terukur.',
    ketersediaan: false,
  },
]

export const MOCK_ADMIN_PAYMENTS = [
  {
    idPembayaran: 501,
    idMember: 103,
    namaMember: 'Joko Riyadi',
    namaPaket: 'Bronze',
    jumlahBayar: 150000,
    tanggalBayar: '2026-12-24T14:20:00',
    statusBayar: 'WAITING_VERIFICATION',
  },
  {
    idPembayaran: 502,
    idMember: 104,
    namaMember: 'Siti Rahma',
    namaPaket: 'Silver',
    jumlahBayar: 400000,
    tanggalBayar: '2026-12-25T09:15:00',
    statusBayar: 'WAITING_VERIFICATION',
  },
  {
    idPembayaran: 503,
    idMember: 101,
    namaMember: 'Budi Santoso',
    namaPaket: 'Silver',
    jumlahBayar: 400000,
    tanggalBayar: '2026-12-10T11:05:00',
    statusBayar: 'VERIFIED',
  },
  {
    idPembayaran: 504,
    idMember: 102,
    namaMember: 'Ani Lestari',
    namaPaket: 'Gold',
    jumlahBayar: 750000,
    tanggalBayar: '2026-12-08T16:40:00',
    statusBayar: 'VERIFIED',
  },
]

export function formatRupiahAdmin(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 'Rp0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatPaymentCode(id) {
  const num = Number(id)
  if (Number.isFinite(num)) return `#PAY-${String(num).padStart(4, '0')}`
  return id ? `#PAY-${id}` : '-'
}

function extractArrayResponse(res) {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res?.data?.data)) return res.data.data
  return []
}

// --- Endpoint live & kompatibilitas ---

export async function fetchPackages() {
  const res = await apiRequest('/api/packages', { method: 'GET' })
  return extractArrayResponse(res)
}

export async function fetchAdminPackages() {
  return fetchPackages()
}

export async function fetchAdminCoachesList(adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  const res = await apiRequest(`/api/admin/coaches${query}`, { method: 'GET' })
  return extractArrayResponse(res)
}

export async function fetchAdminCoaches() {
  const res = await apiRequest('/api/coaches', { method: 'GET' })
  return extractArrayResponse(res)
}

export async function fetchAdminPayments(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  const res = await apiRequest(`/api/payments${query}`, { method: 'GET' })
  return extractArrayResponse(res)
}

export async function verifyPayment(pembayaranId, adminId, disetujui) {
  return apiRequest('/api/payments/verify', {
    method: 'PATCH',
    body: JSON.stringify({
      pembayaranId: Number(pembayaranId),
      adminId: Number(adminId),
      disetujui: Boolean(disetujui),
    }),
  })
}

export async function toggleAdminCoachAvailability(coachId, ketersediaan, adminIdOverride) {
  if (!coachId) throw new Error('coachId tidak valid.')
  const resolvedAdminId = adminIdOverride ?? getAdminProfileId(getCurrentUser())
  return apiRequest(`/api/admin/coaches/${encodeURIComponent(coachId)}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(resolvedAdminId != null ? { adminId: Number(resolvedAdminId) } : {}),
      ketersediaan: Boolean(ketersediaan),
    }),
  })
}

export async function toggleCoachAvailabilityAdmin(coachId, ketersediaan) {
  if (!coachId) throw new Error('coachId tidak valid.')
  return apiRequest('/api/coach/availability', {
    method: 'PATCH',
    body: JSON.stringify({
      coachId: Number(coachId),
      ketersediaan: Boolean(ketersediaan),
    }),
  })
}

// --- Admin Members CRUD ---

export async function fetchAdminMembers(adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  const res = await apiRequest(`/api/admin/members${query}`, { method: 'GET' })
  return extractArrayResponse(res)
}

export async function createAdminMember(payload, adminId) {
  return apiRequest('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({
      adminId: Number(adminId),
      nama: payload.nama,
      email: payload.email,
      password: payload.password,
      noHp: payload.noHp,
      jenisKelamin: payload.jenisKelamin,
      beratKg: payload.beratKg,
      tinggiCm: payload.tinggiCm,
      idPaket: payload.idPaket,
      namaPaket: payload.namaPaket,
      statusLangganan: payload.statusLangganan,
    }),
  })
}

export async function updateAdminMember(idMember, payload, adminId) {
  const resolvedAdminId = adminId ?? getAdminProfileId(getCurrentUser())
  const body = {
    ...(resolvedAdminId != null ? { adminId: Number(resolvedAdminId) } : {}),
    nama: payload.nama,
    email: payload.email,
    noHp: payload.noHp,
    jenisKelamin: payload.jenisKelamin,
    beratKg: payload.beratKg,
    tinggiCm: payload.tinggiCm,
    idPaket: payload.idPaket,
    namaPaket: payload.namaPaket,
    statusLangganan: payload.statusLangganan,
  }
  if (payload.password && payload.password.trim().length > 0) {
    body.password = payload.password.trim()
  }
  return apiRequest(`/api/admin/members/${encodeURIComponent(idMember)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function deleteAdminMember(idMember, adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  return apiRequest(`/api/admin/members/${encodeURIComponent(idMember)}${query}`, {
    method: 'DELETE',
  })
}

// --- Admin Coaches CRUD ---

export async function createAdminCoach(payload, adminId) {
  return apiRequest('/api/admin/coaches', {
    method: 'POST',
    body: JSON.stringify({
      adminId: Number(adminId),
      nama: payload.nama,
      email: payload.email,
      password: payload.password,
      noHp: payload.noHp,
      spesialisasi: payload.spesialisasi,
      bio: payload.bio,
      ketersediaan: payload.ketersediaan,
    }),
  })
}

export async function updateAdminCoach(idCoach, payload, adminId) {
  const body = {
    adminId: Number(adminId),
    nama: payload.nama,
    email: payload.email,
    noHp: payload.noHp,
    spesialisasi: payload.spesialisasi,
    bio: payload.bio,
  }
  if (payload.ketersediaan !== undefined) {
    body.ketersediaan = payload.ketersediaan
  }
  if (payload.password && payload.password.trim().length > 0) {
    body.password = payload.password.trim()
  }
  return apiRequest(`/api/admin/coaches/${encodeURIComponent(idCoach)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function deleteAdminCoach(idCoach, adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  return apiRequest(`/api/admin/coaches/${encodeURIComponent(idCoach)}${query}`, {
    method: 'DELETE',
  })
}

// --- Admin Packages CRUD ---

export async function fetchAdminPackagesList(adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  const res = await apiRequest(`/api/admin/packages${query}`, { method: 'GET' })
  return extractArrayResponse(res)
}

export async function createAdminPackage(payload, adminId) {
  return apiRequest('/api/admin/packages', {
    method: 'POST',
    body: JSON.stringify({
      adminId: Number(adminId),
      namaPaket: payload.namaPaket,
      harga: Number(payload.harga),
      durasiHari: Number(payload.durasiHari),
    }),
  })
}

export async function updateAdminPackage(idPaket, payload, adminId) {
  return apiRequest(`/api/admin/packages/${encodeURIComponent(idPaket)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      adminId: Number(adminId),
      namaPaket: payload.namaPaket,
      harga: Number(payload.harga),
      durasiHari: Number(payload.durasiHari),
    }),
  })
}

export async function deleteAdminPackage(idPaket, adminId) {
  const query = adminId != null ? `?adminId=${encodeURIComponent(adminId)}` : ''
  return apiRequest(`/api/admin/packages/${encodeURIComponent(idPaket)}${query}`, {
    method: 'DELETE',
  })
}

// --- Local storage helpers ---

export function getLocalAdminMembers() {
  return readLocalObject(KEYS.members, null)
}

export function saveLocalAdminMembers(list) {
  writeLocalObject(KEYS.members, list)
}

export function getLocalAdminCoaches() {
  return readLocalObject(KEYS.coaches, null)
}

export function saveLocalAdminCoaches(list) {
  writeLocalObject(KEYS.coaches, list)
}

export function getLocalAdminPayments() {
  return readLocalObject(KEYS.payments, null)
}

export function saveLocalAdminPayments(list) {
  writeLocalObject(KEYS.payments, list)
}

export function getLocalAdminPackages() {
  return readLocalObject(KEYS.packages, null)
}

export function saveLocalAdminPackages(list) {
  writeLocalObject(KEYS.packages, list)
}