import { apiRequest } from './apiClient'

function extractArray(res) {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res?.data?.data)) return res.data.data
  return []
}

function extractObject(res) {
  if (res?.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    return res.data
  }
  return res && typeof res === 'object' ? res : null
}

export function calculateBmiLocal(beratKg, tinggiCm) {
  const weight = Number(beratKg)
  const heightCm = Number(tinggiCm)
  if (!Number.isFinite(weight) || !Number.isFinite(heightCm) || weight <= 0 || heightCm <= 0) {
    return null
  }
  const heightM = heightCm / 100
  const bmi = Math.round((weight / (heightM * heightM)) * 100) / 100
  let kategori = 'Obesitas'
  if (bmi < 18.5) kategori = 'Kurus'
  else if (bmi < 25) kategori = 'Normal'
  else if (bmi < 30) kategori = 'Gemuk'
  return { bmi, kategori }
}

export async function fetchMemberBmi(memberId) {
  if (!memberId) throw new Error('memberId tidak valid.')
  const res = await apiRequest(`/api/member/bmi?memberId=${encodeURIComponent(memberId)}`, {
    method: 'GET',
  })
  return extractObject(res)
}

export async function setActiveMemberBmi({ memberId, beratKg, tinggiCm }) {
  if (!memberId) throw new Error('memberId tidak valid.')
  const res = await apiRequest('/api/member/bmi', {
    method: 'PATCH',
    body: JSON.stringify({
      memberId: Number(memberId),
      beratKg: Number(beratKg),
      tinggiCm: Number(tinggiCm),
    }),
  })
  return extractObject(res)
}

export async function fetchBmiRiwayat(memberId) {
  if (!memberId) throw new Error('memberId tidak valid.')
  const res = await apiRequest(`/api/bmi/riwayat?memberId=${encodeURIComponent(memberId)}`, {
    method: 'GET',
  })
  return extractArray(res)
}

export async function saveBmiRiwayat({ memberId, beratKg, tinggiCm }) {
  if (!memberId) throw new Error('memberId tidak valid.')
  const res = await apiRequest('/api/bmi/riwayat', {
    method: 'POST',
    body: JSON.stringify({
      memberId: Number(memberId),
      beratKg: Number(beratKg),
      tinggiCm: Number(tinggiCm),
    }),
  })
  return extractObject(res)
}

export async function deleteBmiRiwayat(idBmi, memberId) {
  if (!idBmi || !memberId) throw new Error('idBmi atau memberId tidak valid.')
  return apiRequest(
    `/api/bmi/riwayat?idBmi=${encodeURIComponent(idBmi)}&memberId=${encodeURIComponent(memberId)}`,
    { method: 'DELETE' }
  )
}