import { useEffect, useState } from 'react'
import { getMe } from './api/auth'
import AuthPage from './pages/AuthPage'
import ChatPage from './pages/ChatPage'

function App() {
  const [user, setUser] = useState(null) // who is logged in (null = nobody)
  const [loading, setLoading] = useState(true) // still asking the backend?

  // Runs once when the website opens: is someone already logged in?
  useEffect(() => {
    getMe()
      .then(setUser)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p>Loading...</p>

  return user
    ? <ChatPage user={user} onLogout={() => setUser(null)} />
    : <AuthPage onAuth={setUser} />
}

export default App
