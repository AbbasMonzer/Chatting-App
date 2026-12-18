import { useCallback, useEffect, useState } from 'react'
import { getMe } from './api/auth'
import AuthPage from './pages/AuthPage'
import ChatPage from './pages/ChatPage'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMe()
      .then(setUser)
      .finally(() => setLoading(false))
  }, [])

  const logout = useCallback(() => setUser(null), [])

  if (loading) return <p>Loading...</p>

  return user
    ? <ChatPage user={user} onUserChange={setUser} onLogout={logout} />
    : <AuthPage onAuth={setUser} />
}

export default App
