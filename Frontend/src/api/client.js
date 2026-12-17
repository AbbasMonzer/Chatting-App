import axios from 'axios'

// One axios instance with the settings every request needs
const api = axios.create({
  // The backend address: set VITE_API_URL in Frontend/.env when the backend moves
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000',
  withCredentials: true, // send the session cookie
})

// Every request to the backend goes through here
export async function apiRequest(path, { method = 'GET', body } = {}) {
  try {
    const res = await api.request({ url: path, method, data: body })
    return res.data
  } catch (err) {
    // Turn the backend's { message } into an error the forms can show
    throw new Error(err.response?.data?.message ?? 'Something went wrong', { cause: err })
  }
}
