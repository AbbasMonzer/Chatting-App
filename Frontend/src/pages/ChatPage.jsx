import { useCallback, useEffect, useState } from 'react'
import { logout } from '../api/auth'
import { getConversations, getMessages, openConversation, sendMessage } from '../api/conversations'
import { createSocket } from '../api/socket'
import Sidebar from '../components/Sidebar'
import ChatWindow from '../components/ChatWindow'
import './ChatPage.css'

// ChatPage holds all the chat data; Sidebar and ChatWindow only show it
function ChatPage({ user, onLogout }) {
  const [conversations, setConversations] = useState([]) // newest first
  const [activeId, setActiveId] = useState(null) // the open chat
  const [messagesById, setMessagesById] = useState({}) // { conversationId: [messages] }
  const [onlineIds, setOnlineIds] = useState([]) // ids of users who are online

  // A new message arrived (from the live connection, or from our own send)
  const addMessage = useCallback(({ message, conversation }) => {
    // Move that chat to the top of the list, with its new last message
    setConversations((prev) => [conversation, ...prev.filter((c) => c.id !== conversation.id)])

    setMessagesById((prev) => {
      const list = prev[conversation.id]
      // Not loaded yet (it will load when opened), or we already have it: nothing to do
      if (!list || list.some((m) => m.id === message.id)) return prev
      return { ...prev, [conversation.id]: [...list, message] }
    })
  }, [])

  // Load the chat list once
  useEffect(() => {
    getConversations().then(setConversations).catch(() => {})
  }, [])

  // Open the live connection while this page is shown
  useEffect(() => {
    const socket = createSocket()
    socket.on('message:new', addMessage)
    socket.on('presence:list', setOnlineIds)
    socket.on('presence:online', (id) => setOnlineIds((prev) => (prev.includes(id) ? prev : [...prev, id])))
    socket.on('presence:offline', (id) => setOnlineIds((prev) => prev.filter((x) => x !== id)))

    // The connection dropped and came back (phone screen locked, server restarted).
    // Messages sent meanwhile never reached us: reload the list, and forget loaded messages
    // so the open chat loads them again (see the effect below).
    const reloadAfterReconnect = () => {
      getConversations().then(setConversations).catch(() => {})
      setMessagesById({})
    }
    socket.io.on('reconnect', reloadAfterReconnect)

    return () => {
      // close it when leaving the page (e.g. logout)
      socket.io.off('reconnect', reloadAfterReconnect)
      socket.disconnect()
    }
  }, [addMessage])

  // Load the open chat's messages whenever we don't have them yet
  useEffect(() => {
    if (!activeId || messagesById[activeId]) return
    getMessages(activeId)
      .then((messages) => setMessagesById((prev) => ({ ...prev, [activeId]: messages })))
      .catch(() => setMessagesById((prev) => ({ ...prev, [activeId]: [] })))
  }, [activeId, messagesById])

  const startChat = async (userId) => {
    const conversation = await openConversation(userId)
    setConversations((prev) => (prev.some((c) => c.id === conversation.id) ? prev : [conversation, ...prev]))
    setActiveId(conversation.id)
  }

  const handleSend = async (text) => {
    addMessage(await sendMessage(activeId, text))
  }

  const handleLogout = async () => {
    await logout().catch(() => {}) // even if the server is down, leave the chat page
    onLogout()
  }

  const activeConversation = conversations.find((c) => c.id === activeId)

  return (
    // "has-active" lets the phone layout show the chat instead of the list
    <div className={`chat-page ${activeConversation ? 'has-active' : ''}`}>
      <Sidebar
        user={user}
        conversations={conversations}
        activeId={activeId}
        onlineIds={onlineIds}
        onSelect={setActiveId}
        onStartChat={startChat}
        onLogout={handleLogout}
      />
      <ChatWindow
        key={activeId} // a fresh message box for each chat
        user={user}
        conversation={activeConversation}
        messages={messagesById[activeId]}
        online={activeConversation ? onlineIds.includes(activeConversation.otherUser.id) : false}
        onSend={handleSend}
        onBack={() => setActiveId(null)}
      />
    </div>
  )
}

export default ChatPage
