import { getCurrentUser } from '../utils/session'

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')

export async function apiRequest(path, options = {}) {
  const user = getCurrentUser()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  // Forward-compatible jika backend menambahkan JWT / Bearer token nanti
  if (user?.token) {
    headers.Authorization = `Bearer ${user.token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const rawText = await response.text()
  let payload = null
  if (rawText) {
    try {
      payload = JSON.parse(rawText)
    } catch {
      payload = null
    }
  }

  if (!response.ok || payload?.success === false) {
    const error = new Error(
      payload?.message || `Permintaan gagal (${response.status}).`
    )
    error.status = payload?.status ?? response.status
    throw error
  }

  return payload?.data ?? null
}

export function getErrorMessage(error) {
  if (error?.name === 'TypeError') {
    return `Tidak dapat terhubung ke backend (${API_BASE_URL}). Pastikan GymHttpServer sudah berjalan.`
  }
  return error?.message || 'Terjadi kesalahan saat memuat data.'
}