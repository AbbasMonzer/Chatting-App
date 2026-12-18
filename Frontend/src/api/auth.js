import { apiRequest } from './client'

export const register = async ({ username, email, password }) =>
  (await apiRequest('/api/auth/register', { method: 'POST', body: { username, email, password } })).email

export const verifyRegister = async ({ email, code }) =>
  (await apiRequest('/api/auth/register/verify', { method: 'POST', body: { email, code } })).user

export const login = async ({ email, password }) =>
  (await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } })).email

export const verifyLogin = async ({ email, code }) =>
  (await apiRequest('/api/auth/login/verify', { method: 'POST', body: { email, code } })).user

export const logout = () => apiRequest('/api/auth/logout', { method: 'POST' })

export const getMe = () =>
  apiRequest('/api/auth/me')
    .then((data) => data.user)
    .catch(() => null)
