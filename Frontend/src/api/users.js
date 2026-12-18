import { apiRequest } from './client'

export const searchUsers = async (search) =>
  (await apiRequest(`/api/users?search=${encodeURIComponent(search)}`)).users

export const updateProfile = async ({ username, bio }) =>
  (await apiRequest('/api/users/me', { method: 'PATCH', body: { username, bio } })).user
