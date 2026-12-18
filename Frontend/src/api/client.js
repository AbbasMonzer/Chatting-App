import axios from 'axios'

export const API_URL =
  import.meta.env.VITE_API_URL ?? `${window.location.protocol}//${window.location.hostname}:5000`

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
})

export async function apiRequest(path, { method = 'GET', body } = {}) {
  try {
    const res = await api.request({ url: path, method, data: body })
    return res.data
  } catch (err) {
    if (err.response?.status === 401 && !path.startsWith('/api/auth/')) window.location.reload()

    throw new Error(err.response?.data?.message ?? 'Something went wrong', { cause: err })
  }
}
