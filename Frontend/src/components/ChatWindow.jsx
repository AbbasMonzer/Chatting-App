import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../utils/formatTime'
import Avatar from './Avatar'

// The right side: the open conversation and the message box
function ChatWindow({ user, conversation, messages, online, onSend, onBack }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null) // an empty div under the last message

  // Whenever messages change, scroll so the newest one is visible
  useEffect(() => {
    bottomRef.current?.scrollIntoView()
  }, [messages])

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

  return (
    <section className="chat-window">
      <header className="chat-header">
        <button className="icon-button back-button" onClick={onBack} aria-label="Back to chats">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l14 0" /><path d="M5 12l6 6" /><path d="M5 12l6 -6" /></svg>
        </button>
        <Avatar name={conversation.otherUser.username} online={online} />
        <div>
          <div className="chat-header-name">{conversation.otherUser.username}</div>
          <div className="chat-header-status">{online ? 'Online' : 'Offline'}</div>
        </div>
      </header>

      <div className="messages">
        {messages === undefined && <p className="messages-note">Loading messages...</p>}
        {messages?.length === 0 && <p className="messages-note">Say hello to {conversation.otherUser.username}!</p>}
        {messages?.map((message) => (
          <div key={message.id} className={`message ${message.senderId === user.id ? 'mine' : ''}`}>
            <p>{message.text}</p>
            <span className="message-time">{formatTime(message.createdAt)}</span>
          </div>
        ))}
        <div ref={bottomRef}></div>
      </div>

      {error && <p className="send-error" role="alert">{error}</p>}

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
