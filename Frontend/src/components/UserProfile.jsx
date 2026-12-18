import { useState } from 'react'
import Avatar from './Avatar'
import PanelHeader from './PanelHeader'

// Someone else's profile, read-only (yours is ProfilePage).
// It shows what the server sends about other people: username and bio, never the email.
function UserProfile({ person, online, onMessage, onBack }) {
  const [error, setError] = useState('')

  const message = async () => {
    setError('')
    try {
      await onMessage() // opens your private chat with them
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="panel">
      <PanelHeader title="Profile" onBack={onBack} />
      <div className="panel-form">
        <div className="profile-top">
          <Avatar name={person.username} online={online} big />
          <div>
            <div className="profile-name">{person.username}</div>
            <div className="profile-detail">{online ? 'Online' : 'Offline'}</div>
          </div>
        </div>

        <div className="field">
          <h3 className="field-title">Bio</h3>
          <p className="profile-bio">{person.bio || 'No bio yet'}</p>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="button" className="submit-button" onClick={message}>
          Send message
        </button>
      </div>
    </section>
  )
}

export default UserProfile
