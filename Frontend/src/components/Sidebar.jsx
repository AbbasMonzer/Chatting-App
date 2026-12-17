import { useState } from 'react'
import { useUserSearch } from '../hooks/useUserSearch'
import { formatTime } from '../utils/formatTime'
import Avatar from './Avatar'

// The left column: your name, the search box, and your chats
function Sidebar({
  user,
  conversations,
  activeId,
  onlineIds,
  onSelect,
  onStartChat,
  onOpenProfile,
  onNewGroup,
  onLogout,
}) {
  const { search, setSearch, results, isSearching } = useUserSearch()
  const [error, setError] = useState('')

  const startChat = async (userId) => {
    setError('')
    try {
      await onStartChat(userId)
      setSearch('')
    } catch (err) {
      setError(err.message) // e.g. the server is down: say so instead of doing nothing
    }
  }

  const preview = (conversation) => {
    const last = conversation.lastMessage
    if (!last) return 'No messages yet'
    if (last.senderId === user.id) return `You: ${last.text}`
    // In groups, say who wrote it
    return conversation.isGroup && last.senderName ? `${last.senderName}: ${last.text}` : last.text
  }

  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <button
          className="profile-button"
          onClick={onOpenProfile}
          aria-label={`Your profile (${user.username})`}
          title="Your profile"
        >
          <Avatar name={user.username} />
          <span className="sidebar-username">{user.username}</span>
        </button>
        <button className="icon-button" onClick={onNewGroup} aria-label="New group" title="New group">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 21v-2a4 4 0 0 1 4 -4h4c.96 0 1.84 .338 2.53 .901" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /><path d="M16 19h6" /><path d="M19 16v6" /></svg>
        </button>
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
          setError('')
        }}
      />
      {error && <p className="error-line" role="alert">{error}</p>}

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
                  name={conversation.name}
                  online={onlineIds.includes(conversation.otherUser?.id)} // private chats only
                />
                <span className="chat-item-text">
                  <span className="chat-item-name">{conversation.name}</span>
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
