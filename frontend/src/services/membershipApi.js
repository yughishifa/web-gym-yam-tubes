import { apiRequest } from './apiClient'
import { readLocalList, writeLocalList } from '../utils/session'

export const PACKAGE_FEATURES = {
  bronze: ['Akses area gym', 'Loker harian'],
  silver: ['Semua fitur Bronze', 'Kelas grup', 'Konsultasi BMI'],
  gold: ['Semua fitur Silver', 'Sesi coach 4x/bulan'],
}

export const MOCK_PACKAGES = [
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
    harga: 300000,
    durasiHari: 90,
    deskripsiLayanan: 'Silver (90 hari)',
  },
  {
    idPaket: 3,
    namaPaket: 'Gold',
    harga: 500000,
    durasiHari: 180,
    deskripsiLayanan: 'Gold (180 hari)',
  },
]

export const MOCK_ACTIVE_SUBSCRIPTION = {
  idLangganan: 10,
  idMember: 1,
  idPaket: 2,
  namaPaket: 'Silver',
  harga: 300000,
  durasiHari: 90,
  tanggalMulai: '2026-10-14',
  tanggalSelesai: '2027-01-12',
  statusLangganan: 'ACTIVE',
}

export const MOCK_SUBSCRIPTION_HISTORY = [
  {
    idLangganan: 10,
    namaPaket: 'Silver',
    tanggalMulai: '2026-10-14',
    tanggalSelesai: '2027-01-12',
    statusLangganan: 'ACTIVE',
  },
  {
    idLangganan: 9,
    namaPaket: 'Bronze',
    tanggalMulai: '2026-07-01',
    tanggalSelesai: '2026-07-30',
    statusLangganan: 'EXPIRED',
  },
  {
    idLangganan: 8,
    namaPaket: 'Bronze',
    tanggalMulai: '2026-05-01',
    tanggalSelesai: '2026-05-30',
    statusLangganan: 'EXPIRED',
  },
]

export const MOCK_PAYMENT_HISTORY = [
  {
    idPembayaran: 1,
    tanggalBayar: '2026-12-12T10:00:00',
    jumlahBayar: 300000,
    statusBayar: 'WAITING_VERIFICATION',
  },
  {
    idPembayaran: 0,
    tanggalBayar: '2026-10-14T10:00:00',
    jumlahBayar: 300000,
    statusBayar: 'VERIFIED',
  },
  {
    idPembayaran: 'PAY-00A',
    tanggalBayar: '2026-07-01T10:00:00',
    jumlahBayar: 150000,
    statusBayar: 'REJECTED',
  },
]

export function getPackageFeatures(namaPaket) {
  const key = String(namaPaket || '').trim().toLowerCase()
  return PACKAGE_FEATURES[key] || ['Akses fasilitas sesuai paket yang dipilih']
}

export async function fetchPackages() {
  return apiRequest('/api/packages')
}

export async function fetchActiveSubscription(memberId) {
  return apiRequest(`/api/memberships/active?memberId=${encodeURIComponent(memberId)}`)
}

export async function fetchSubscriptionHistory(memberId) {
  return apiRequest(`/api/memberships/history?memberId=${encodeURIComponent(memberId)}`)
}

export async function fetchMemberPayments(memberId) {
  const query = memberId != null ? `?memberId=${encodeURIComponent(memberId)}` : ''
  return apiRequest(`/api/payments${query}`)
}

export async function subscribePackage(memberId, paketId, buktiPembayaran) {
  const body = {
    memberId: Number(memberId),
    paketId: Number(paketId),
  }
  if (buktiPembayaran != null) {
    body.buktiPembayaran = buktiPembayaran
  }
  return apiRequest('/api/memberships/subscribe', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getLocalSubscriptionHistory(memberId) {
  return readLocalList(`gym_yam_sub_history_${memberId ?? 'demo'}`)
}

export function saveLocalSubscriptionHistory(memberId, entry) {
  const key = `gym_yam_sub_history_${memberId ?? 'demo'}`
  const existing = readLocalList(key)
  writeLocalList(key, [entry, ...existing])
}

// TODO: Ganti ke GET /api/payments?memberId=... saat endpoint tersedia di backend
export function getLocalPaymentHistory(memberId) {
  return readLocalList(`gym_yam_pay_history_${memberId ?? 'demo'}`)
}

export function saveLocalPaymentHistory(memberId, entry) {
  const key = `gym_yam_pay_history_${memberId ?? 'demo'}`
  const existing = readLocalList(key)
  writeLocalList(key, [entry, ...existing])
}