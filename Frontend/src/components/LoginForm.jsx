import { useState } from 'react'
import { login } from '../api/auth'
import PasswordInput from './PasswordInput'

function LoginForm({ onAuth }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // One handler for every field: the input's name says which one changed
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser from reloading the page
    setError('')
    setLoading(true)
    try {
      onAuth(await login(form)) // App switches to ChatPage
    } catch (err) {
      setError(err.message) // e.g. "Invalid email or password"
      setLoading(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>
        Email
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="you@mail.com"
          autoComplete="email"
          required
        />
      </label>

      <label>
        Password
        <PasswordInput
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Your password"
          autoComplete="current-password"
          required
        />
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}

      <button className="submit-button" disabled={loading}>
        {loading ? 'Logging in...' : 'Log in'}
      </button>
    </form>
  )
}

export default LoginForm
