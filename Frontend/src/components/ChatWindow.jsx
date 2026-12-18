import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../utils/formatTime'
import Avatar from './Avatar'

// The right side: the open conversation and the message box
function ChatWindow({ user, conversation, chat, online, onSend, onRetry, onOpenInfo, onBack }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null) // an empty div under the last message

  // Whenever messages change, scroll so the newest one is visible
  useEffect(() => {
    bottomRef.current?.scrollIntoView()
  }, [chat])

  if (!conversation) {
    return (
      <section className="chat-window chat-window-empty">
        <p>Pick a chat on the left, or search for someone to start talking.</p>
      </section>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || sending) return

    setSending(true)
    setError('')
    try {
      await onSend(trimmed)
      setText('') // only clear the box once the message was saved
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const isGroup = conversation.isGroup
  // Under the name: online or not, or for a group, who is in it
  const status = isGroup
    ? conversation.members.map((member) => (member.id === user.id ? 'You' : member.username)).join(', ')
    : online
      ? 'Online'
      : 'Offline'
  // The (i) button on the right opens the group's info, or the other person's profile
  const infoLabel = isGroup ? 'Group info' : 'View profile'

  return (
    <section className="chat-window">
      <header className="chat-header">
        <button className="icon-button back-button" onClick={onBack} aria-label="Back to chats">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l14 0" /><path d="M5 12l6 6" /><path d="M5 12l6 -6" /></svg>
        </button>
        <Avatar name={conversation.name} online={online} />
        <div className="chat-header-text">
          <div className="chat-header-name">{conversation.name}</div>
          <div className="chat-header-status">{status}</div>
        </div>
        <button className="icon-button" onClick={onOpenInfo} aria-label={infoLabel} title={infoLabel}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 9h.01" /><path d="M11 12h1v4h1" /></svg>
        </button>
      </header>

      <div className="messages">
        {chat?.status === 'error' ? (
          <p className="messages-note">
            Couldn't load the messages.{' '}
            <button type="button" className="text-button" onClick={onRetry}>
              Try again
            </button>
          </p>
        ) : chat?.status !== 'ready' ? (
          <p className="messages-note">Loading messages...</p>
        ) : chat.messages.length === 0 ? (
          <p className="messages-note">Say hello to {conversation.name}!</p>
        ) : (
          chat.messages.map((message) => {
            const mine = message.senderId === user.id
            return (
              <div key={message.id} className={`message ${mine ? 'mine' : ''}`}>
                {isGroup && !mine && <span className="message-sender">{message.senderName}</span>}
                <p>{message.text}</p>
                <span className="message-time">{formatTime(message.createdAt)}</span>
              </div>
            )
          })
        )}
        <div ref={bottomRef}></div>
      </div>

      {error && <p className="error-line" role="alert">{error}</p>}

      <form className="message-form" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message"
          aria-label="Message"
          maxLength={2000}
          autoFocus
        />
        <button className="send-button" disabled={sending || !text.trim()} aria-label="Send">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14l11 -11" /><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5" /></svg>
        </button>
      </form>
    </section>
  )
}

export default ChatWindow
