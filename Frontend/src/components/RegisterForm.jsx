import { useState } from 'react'
import { register, verifyRegister } from '../api/auth'
import PasswordInput from './PasswordInput'
import CodeForm from './CodeForm'

function RegisterForm({ onAuth }) {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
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
      setSentTo(await register(form)) // a code is on its way: ask for it next
    } catch (err) {
      setError(err.message) // the backend's message, e.g. "Username already taken"
    }
    setLoading(false)
  }

  // Step 2. Back returns to this form with what you typed still in it.
  if (sentTo) {
    return (
      <CodeForm
        email={sentTo}
        onVerify={async (code) => onAuth(await verifyRegister({ email: sentTo, code }))}
        onResend={() => register(form)}
        onBack={() => setSentTo('')}
      />
    )
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>
        Username
        <input
          type='text'
          name="username"
          value={form.username}
          onChange={handleChange}
          placeholder="abbas_m"
          autoComplete="username"
          minLength={5}
          maxLength={20}
          required
        />
      </label>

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
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}

      <button className="submit-button" disabled={loading}>
        {loading ? 'Creating account...' : 'Create account'}
      </button>
    </form>
  )
}

export default RegisterForm
