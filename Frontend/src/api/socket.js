import { io } from 'socket.io-client'
import { API_URL } from './client'

// A live connection to the backend; it sends the session cookie to prove who we are
export const createSocket = () => io(API_URL, { withCredentials: true })
