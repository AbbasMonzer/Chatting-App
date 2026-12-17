import axios from 'axios'

// The backend runs on the same computer the page came from (localhost, or its Wi-Fi IP on a phone).
// It must be the same host: the browser drops the session cookie when page and backend are different sites.
// Set VITE_API_URL in Frontend/.env when the backend moves somewhere else.
export const API_URL =
  import.meta.env.VITE_API_URL ?? `${window.location.protocol}//${window.location.hostname}:5000`

// One axios instance with the settings every request needs
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send the session cookie
})

// Every request to the backend goes through here
export async function apiRequest(path, { method = 'GET', body } = {}) {
  try {
    const res = await api.request({ url: path, method, data: body })
    return res.data
  } catch (err) {
    // Our session ended (logged out in another tab, or expired): reload, and App shows the AuthPage
    if (err.response?.status === 401 && !path.startsWith('/api/auth/')) window.location.reload()

    // Turn the backend's { message } into an error the forms can show
    throw new Error(err.response?.data?.message ?? 'Something went wrong', { cause: err })
  }
}
