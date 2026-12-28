export const SESSION_STORAGE_KEY = 'gym_user'

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveCurrentUser(user) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
}

export function clearCurrentUser() {
  localStorage.removeItem(SESSION_STORAGE_KEY)
}

export function getMemberProfileId(user) {
  return user?.idProfil ?? user?.idMember ?? null
}

export function readLocalList(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeLocalList(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Abaikan jika storage penuh atau diblokir browser
  }
}

export function getCoachProfileId(user) {
  return user?.idProfil ?? user?.idCoach ?? null
}

export function readLocalObject(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeLocalObject(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Abaikan jika storage penuh atau diblokir browser
  }
}

export function getAdminProfileId(user) {
  return user?.idProfil ?? user?.idAdmin ?? null
}