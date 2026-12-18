import { useState } from 'react'

// Step 2 of signing up or logging in: type the 6-digit code we emailed
function CodeForm({ email, onVerify, onResend, onBack }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser from reloading the page
    setError('')
    setNotice('')
    setLoading(true)
    try {
      await onVerify(code) // App switches to ChatPage
    } catch (err) {
      setError(err.message) // e.g. "Wrong code"
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    setNotice('')
    try {
      await onResend()
      setNotice('We sent you a new code')
    } catch (err) {
      setError(err.message) // e.g. "Wait a minute before asking for another"
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <p className="code-hint">
        We emailed a 6-digit code to <strong>{email}</strong>. It works for 10 minutes.
      </p>

      <label>
        Code
        <input
          name="code"
          value={code}
          // Keep digits only, so a code pasted with spaces still works
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric" // number keyboard on phones
          autoComplete="one-time-code" // phones can offer the code from the email
          placeholder="123456"
          pattern="[0-9]{6}"
          title="The 6 digits from the email"
          required
          autoFocus
        />
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}

      <button className="submit-button" disabled={loading}>
        {loading ? 'Checking...' : 'Continue'}
      </button>

      <div className="code-actions">
        <button type="button" className="text-button" onClick={onBack}>
          Back
        </button>
        <button type="button" className="text-button" onClick={handleResend}>
          Send a new code
        </button>
      </div>
    </form>
  )
}

export default CodeForm
