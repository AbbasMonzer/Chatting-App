import { apiRequest } from './client'

export const register = async ({ username, email, password }) =>
  (await apiRequest('/api/auth/register', { method: 'POST', body: { username, email, password } })).user

export const login = async ({ email, password }) =>
  (await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } })).user

export const logout = () => apiRequest('/api/auth/logout', { method: 'POST' })

// Returns the logged-in user, or null if nobody is (or the backend is down)
export const getMe = () =>
  apiRequest('/api/auth/me')
    .then((data) => data.user)
    .catch(() => null)
