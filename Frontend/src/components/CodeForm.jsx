import { useState } from 'react'

function CodeForm({ email, onVerify, onResend, onBack }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      await onVerify(code)
    } catch (err) {
      setError(err.message)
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
      setError(err.message)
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
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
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
