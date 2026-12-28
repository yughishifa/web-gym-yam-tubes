import { apiRequest } from './apiClient'

export function login(email, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function registerMember(details) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(details),
  })
}
