import { useUserSearch } from '../hooks/useUserSearch'
import Avatar from './Avatar'

function PeoplePicker({ label, skipIds, onPick }) {
  const { search, setSearch, results, isSearching } = useUserSearch()
  const shown = results?.filter((person) => !skipIds.includes(person.id))

  return (
    <div>
      <input
        type="search"
        placeholder="Search people by username"
        aria-label={label}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      {isSearching && (
        <ul className="member-list">
          {!shown ? (
            <li className="list-empty">Searching...</li>
          ) : shown.length === 0 ? (
            <li className="list-empty">No one found</li>
          ) : (
            shown.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  className="chat-item"
                  onClick={() => {
                    onPick(person)
                    setSearch('')
                  }}
                >
                  <Avatar name={person.username} />
                  <span className="chat-item-name">{person.username}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

export default PeoplePicker
