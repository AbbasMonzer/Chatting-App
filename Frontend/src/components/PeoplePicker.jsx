import { useUserSearch } from '../hooks/useUserSearch'
import Avatar from './Avatar'

// A search box for people: click someone to pick them. People in skipIds aren't offered.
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
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} // Enter here must not submit the form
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
                    setSearch('') // ready for the next person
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
