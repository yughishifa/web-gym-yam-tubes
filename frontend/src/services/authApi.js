import { apiRequest } from './apiClient'

export function login(email, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function registerMember(details) {
  return apiRequest('/api/auth/register-member', {
    method: 'POST',
    body: JSON.stringify(details),
  })
}

export function registerCoach(details) {
  return apiRequest('/api/auth/register-coach', {
    method: 'POST',
    body: JSON.stringify(details),
  })
}