import { useState } from 'react'
import Avatar from './Avatar'
import PanelHeader from './PanelHeader'
import PeoplePicker from './PeoplePicker'

function NewGroupForm({ user, onCreate, onBack }) {
  const [name, setName] = useState('')
  const [people, setPeople] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onCreate(name, people.map((person) => person.id))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <section className="panel">
      <PanelHeader title="New group" onBack={onBack} />
      <form className="panel-form" onSubmit={handleSubmit}>
        <label>
          Group name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} required />
        </label>

        <div className="field">
          <h3 className="field-title">People ({people.length})</h3>
          <PeoplePicker
            label="Search people to add"
            skipIds={[user.id, ...people.map((person) => person.id)]}
            onPick={(person) => setPeople([...people, person])}
          />
          <ul className="member-list">
            {people.map((person) => (
              <li key={person.id} className="member">
                <Avatar name={person.username} />
                <span className="member-name">{person.username}</span>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setPeople(people.filter((p) => p.id !== person.id))}
                  aria-label={`Remove ${person.username}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button className="submit-button" disabled={saving}>
          {saving ? 'Creating...' : 'Create group'}
        </button>
      </form>
    </section>
  )
}

export default NewGroupForm
