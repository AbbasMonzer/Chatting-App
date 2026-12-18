import { useState } from 'react'
import Avatar from './Avatar'
import PanelHeader from './PanelHeader'
import PeoplePicker from './PeoplePicker'

// A group's details: its name, its people (click a name to see their profile), and leaving it.
// Only the admin may rename it, add people and remove them.
function GroupInfo({ user, conversation, onlineIds, onRename, onAddMember, onRemoveMember, onOpenMember, onBack }) {
  const isAdmin = conversation.adminId === user.id
  const [name, setName] = useState(conversation.name)
  const [error, setError] = useState('')

  // Runs one change (rename, add, remove, leave) and shows its error, if any
  const run = async (change) => {
    setError('')
    try {
      await change()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = (member) =>
    window.confirm(`Remove ${member.username} from the group?`) && run(() => onRemoveMember(member.id))

  const leave = () => window.confirm(`Leave "${conversation.name}"?`) && run(() => onRemoveMember(user.id))

  return (
    <section className="panel">
      <PanelHeader title="Group info" onBack={onBack} />
      <div className="panel-form">
        {isAdmin ? (
          <form
            className="rename-form"
            onSubmit={(e) => {
              e.preventDefault()
              run(() => onRename(name))
            }}
          >
            <label>
              Group name
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} required />
            </label>
            <button className="submit-button">Rename</button>
          </form>
        ) : (
          <h2 className="panel-group-name">{conversation.name}</h2>
        )}

        <div className="field">
          <h3 className="field-title">Members ({conversation.members.length})</h3>
          <ul className="member-list">
            {conversation.members.map((member) => (
              <li key={member.id} className="member">
                <Avatar name={member.username} online={onlineIds.includes(member.id)} />
                {member.id === user.id ? (
                  <span className="member-name">You</span>
                ) : (
                  <button
                    type="button"
                    className="member-name member-link"
                    onClick={() => onOpenMember(member.id)}
                    title="View profile"
                  >
                    {member.username}
                  </button>
                )}
                {member.id === conversation.adminId && <span className="member-tag">Admin</span>}
                {isAdmin && member.id !== user.id && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => remove(member)}
                    aria-label={`Remove ${member.username}`} // screen readers hear who, not just "Remove"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {isAdmin && (
          <div className="field">
            <h3 className="field-title">Add people</h3>
            <PeoplePicker
              label="Search people to add"
              skipIds={conversation.members.map((member) => member.id)}
              onPick={(person) => run(() => onAddMember(person.id))}
            />
          </div>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="button" className="danger-button" onClick={leave}>
          Leave group
        </button>
      </div>
    </section>
  )
}

export default GroupInfo
