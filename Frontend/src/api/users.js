import { apiRequest } from './client'

export const searchUsers = async (search) =>
  (await apiRequest(`/api/users?search=${encodeURIComponent(search)}`)).users
