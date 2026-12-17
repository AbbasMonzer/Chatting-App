import { useEffect, useState } from 'react'
import { searchUsers } from '../api/users'
import { formatTime } from '../utils/formatTime'
import Avatar from './Avatar'

// The left column: your name, the search box, and your chats
function Sidebar({ user, conversations, activeId, onlineIds, onSelect, onStartChat, onLogout }) {
  const [search, setSearch] = useState('')
  const [results, setResults] = useState(null) // null = the search is still running
  const isSearching = search.trim() !== ''

  // Search 300ms after the user stops typing, instead of on every key
  useEffect(() => {
    if (!isSearching) return
    let cancelled = false // ignore answers that arrive after the text changed again
    const timer = setTimeout(() => {
      searchUsers(search)
        .then((users) => !cancelled && setResults(users))
        .catch(() => !cancelled && setResults([]))
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, isSearching])

  const startChat = (userId) => {
    setSearch('')
    onStartChat(userId)
  }

  const preview = (conversation) => {
    const last = conversation.lastMessage
    if (!last) return 'No messages yet'
    return (last.senderId === user.id ? 'You: ' : '') + last.text
  }

  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <Avatar name={user.username} />
        <span className="sidebar-username">{user.username}</span>
        <button className="icon-button" onClick={onLogout} aria-label="Log out" title="Log out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2" /><path d="M9 12h12l-3 -3" /><path d="M18 15l3 -3" /></svg>
        </button>
      </header>

      <input
        className="search-input"
        type="search"
        placeholder="Search people by username"
        aria-label="Search people by username"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setResults(null) // hide the old results while the new search runs
        }}
      />

      <ul className="chat-list">
        {isSearching ? (
          // Search results: click someone to start (or open) a chat
          results === null ? (
            <li className="list-empty">Searching...</li>
          ) : results.length === 0 ? (
            <li className="list-empty">No one found</li>
          ) : (
            results.map((person) => (
              <li key={person.id}>
                <button className="chat-item" onClick={() => startChat(person.id)}>
                  <Avatar name={person.username} online={onlineIds.includes(person.id)} />
                  <span className="chat-item-text">
                    <span className="chat-item-name">{person.username}</span>
                    <span className="chat-item-preview">{person.bio || 'Start a chat'}</span>
                  </span>
                </button>
              </li>
            ))
          )
        ) : conversations.length === 0 ? (
          <li className="list-empty">No chats yet. Search for someone above to start talking.</li>
        ) : (
          // Your chats, newest first
          conversations.map((conversation) => (
            <li key={conversation.id}>
              <button
                className={`chat-item ${conversation.id === activeId ? 'active' : ''}`}
                onClick={() => onSelect(conversation.id)}
              >
                <Avatar
                  name={conversation.otherUser.username}
                  online={onlineIds.includes(conversation.otherUser.id)}
                />
                <span className="chat-item-text">
                  <span className="chat-item-name">{conversation.otherUser.username}</span>
                  <span className="chat-item-preview">{preview(conversation)}</span>
                </span>
                {conversation.lastMessage && (
                  <span className="chat-item-time">{formatTime(conversation.lastMessage.createdAt)}</span>
                )}
              </button>
            </li>
          ))
        )}
      </ul>
    </aside>
  )
}

export default Sidebar
