import { useState } from 'react'
import { login, verifyLogin } from '../api/auth'
import PasswordInput from './PasswordInput'
import CodeForm from './CodeForm'

function LoginForm({ onAuth }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('') // the email we sent a code to ('' = not sent yet)

  // One handler for every field: the input's name says which one changed
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser from reloading the page
    setError('')
    setLoading(true)
    try {
      setSentTo(await login(form)) // right password: a code is on its way, ask for it next
    } catch (err) {
      setError(err.message) // e.g. "Invalid email or password"
    }
    setLoading(false)
  }

  // Step 2. Back returns to this form with what you typed still in it.
  if (sentTo) {
    return (
      <CodeForm
        email={sentTo}
        onVerify={async (code) => onAuth(await verifyLogin({ email: sentTo, code }))}
        onResend={() => login(form)}
        onBack={() => setSentTo('')}
      />
    )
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
