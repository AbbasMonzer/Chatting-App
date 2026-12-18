import { useState } from 'react'
import { updateProfile } from '../api/users'
import Avatar from '../components/Avatar'
import PanelHeader from '../components/PanelHeader'

function ProfilePage({ user, onUserChange, onBack }) {
  const [form, setForm] = useState({ username: user.username, bio: user.bio })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setSaved(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const updated = await updateProfile(form)
      onUserChange(updated)
      setForm({ username: updated.username, bio: updated.bio })
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel">
      <PanelHeader title="Your profile" onBack={onBack} />
      <form className="panel-form" onSubmit={handleSubmit}>
        <div className="profile-top">
          <Avatar name={user.username} big />
          <div>
            <div className="profile-name">{user.username}</div>
            <div className="profile-detail">{user.email}</div>
            <div className="profile-detail">Joined {new Date(user.createdAt).toLocaleDateString()}</div>
          </div>
        </div>

        <label>
          Username
          <input
            name="username"
            value={form.username}
            onChange={handleChange}
            minLength={5}
            maxLength={20}
            pattern="[A-Za-z0-9_]+"
            title="Letters, numbers and underscores"
            autoComplete="username"
            required
          />
        </label>

        <label>
          Bio
          <textarea
            name="bio"
            value={form.bio}
            onChange={handleChange}
            maxLength={150}
            rows={3}
            placeholder="A few words about you"
          />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        {saved && <p className="form-success" role="status">Saved</p>}

        <button className="submit-button" disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </form>
    </section>
  )
}

export default ProfilePage
