import { apiRequest } from './client'

export const searchUsers = async (search) =>
  (await apiRequest(`/api/users?search=${encodeURIComponent(search)}`)).users

// Saves your username and bio; returns your updated user
export const updateProfile = async ({ username, bio }) =>
  (await apiRequest('/api/users/me', { method: 'PATCH', body: { username, bio } })).user
