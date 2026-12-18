import { useCallback, useEffect, useState } from 'react'
import { logout } from '../api/auth'
import {
  addMembers,
  createGroup,
  getConversations,
  getMessages,
  openConversation,
  removeMember,
  renameGroup,
  sendMessage,
} from '../api/conversations'
import { createSocket } from '../api/socket'
import Sidebar from '../components/Sidebar'
import ChatWindow from '../components/ChatWindow'
import NewGroupForm from '../components/NewGroupForm'
import GroupInfo from '../components/GroupInfo'
import UserProfile from '../components/UserProfile'
import ProfilePage from './ProfilePage'
import './ChatPage.css'

// The loaded messages, plus any that arrived live while they were loading
const mergeMessages = (loaded, live = []) => [
  ...loaded,
  ...live.filter((message) => !loaded.some((m) => m.id === message.id)),
]

// ChatPage holds all the chat data; the other components only show it
function ChatPage({ user, onUserChange, onLogout }) {
  const [conversations, setConversations] = useState([]) // newest first
  const [activeId, setActiveId] = useState(null) // the open chat
  const [panel, setPanel] = useState(null) // shown on the right instead of the chat: 'profile', 'newGroup', 'groupInfo' or 'person'
  const [personId, setPersonId] = useState(null) // whose profile the 'person' panel shows
  // Each chat's messages: { conversationId: { status, messages } }.
  // status is undefined until they're loaded, then 'ready', or 'error' if loading failed.
  const [chats, setChats] = useState({})
  const [onlineIds, setOnlineIds] = useState([]) // ids of your contacts who are online

  // A new message arrived (from the live connection, or from our own send)
  const addMessage = useCallback(({ message, conversation }) => {
    // Move that chat to the top of the list, with its new last message
    setConversations((prev) => [conversation, ...prev.filter((c) => c.id !== conversation.id)])

    // Keep it even if the chat isn't loaded yet: it may be loading right now,
    // and the loaded messages get merged with these (see mergeMessages)
    setChats((prev) => {
      const chat = prev[conversation.id]
      if (chat?.messages.some((m) => m.id === message.id)) return prev // we already have it
      return { ...prev, [conversation.id]: { ...chat, messages: [...(chat?.messages ?? []), message] } }
    })
  }, [])

  const reloadConversations = useCallback(() => {
    getConversations().then(setConversations).catch(() => {})
  }, [])

  // Load the chat list once
  useEffect(() => {
    reloadConversations()
  }, [reloadConversations])

  // Open the live connection while this page is shown
  useEffect(() => {
    const socket = createSocket()
    socket.on('message:new', addMessage)
    socket.on('conversations:changed', reloadConversations) // a group was created or changed
    socket.on('presence:list', setOnlineIds)
    socket.on('presence:online', (id) => setOnlineIds((prev) => (prev.includes(id) ? prev : [...prev, id])))
    socket.on('presence:offline', (id) => setOnlineIds((prev) => prev.filter((x) => x !== id)))

    // The server closed our connection (we logged out in another tab, or the session expired),
    // or refused it (we aren't logged in any more): show the login page
    socket.on('disconnect', (reason) => reason === 'io server disconnect' && onLogout())
    socket.on('connect_error', () => !socket.active && onLogout()) // active = it will retry by itself

    // The connection dropped and came back (phone screen locked, server restarted).
    // Messages sent meanwhile never reached us: reload the list, and forget loaded messages
    // so the open chat loads them again (see the effect below).
    const reloadAfterReconnect = () => {
      reloadConversations()
      setChats({})
    }
    socket.io.on('reconnect', reloadAfterReconnect)

    return () => {
      // close it when leaving the page (e.g. logout)
      socket.io.off('reconnect', reloadAfterReconnect)
      socket.disconnect()
    }
  }, [addMessage, reloadConversations, onLogout])

  // Load the open chat's messages when we don't have them yet
  const needsLoad = activeId !== null && !chats[activeId]?.status
  useEffect(() => {
    if (!needsLoad) return
    getMessages(activeId)
      .then((messages) =>
        setChats((prev) => ({
          ...prev,
          [activeId]: { status: 'ready', messages: mergeMessages(messages, prev[activeId]?.messages) },
        }))
      )
      .catch(() =>
        setChats((prev) => ({
          ...prev,
          [activeId]: { status: 'error', messages: prev[activeId]?.messages ?? [] },
        }))
      )
  }, [activeId, needsLoad])

  // Forget the failed load, so the effect above tries again
  const retryLoad = () =>
    setChats((prev) => ({ ...prev, [activeId]: { ...prev[activeId], status: undefined } }))

  // Show a chat on the right, closing any panel
  const openChat = (id) => {
    setActiveId(id)
    setPanel(null)
  }

  // Someone else's profile: the other person in a private chat, or a group member
  const openPerson = (userId) => {
    setPersonId(userId)
    setPanel('person')
  }

  const startChat = async (userId) => {
    const conversation = await openConversation(userId)
    setConversations((prev) => (prev.some((c) => c.id === conversation.id) ? prev : [conversation, ...prev]))
    openChat(conversation.id)
  }

  const handleSend = async (text) => {
    addMessage(await sendMessage(activeId, text))
  }

  const handleCreateGroup = async (name, userIds) => {
    const conversation = await createGroup(name, userIds)
    setConversations((prev) => [conversation, ...prev.filter((c) => c.id !== conversation.id)])
    openChat(conversation.id)
  }

  // After a group change, the server answers with the group as it is now
  const replaceConversation = (conversation) =>
    setConversations((prev) => prev.map((c) => (c.id === conversation.id ? conversation : c)))

  const handleRemoveMember = async (memberId) => {
    const conversation = await removeMember(activeId, memberId)
    if (conversation) return replaceConversation(conversation)
    // We left the group: drop it and go back to the list
    setConversations((prev) => prev.filter((c) => c.id !== activeId))
    openChat(null)
  }

  const handleLogout = async () => {
    await logout().catch(() => {}) // even if the server is down, leave the chat page
    onLogout()
  }

  const activeConversation = conversations.find((c) => c.id === activeId)
  // Looked up on every render, so the profile shows a new name or bio once the chat list reloads
  const person = activeConversation?.members.find((member) => member.id === personId)
  const closePanel = () => setPanel(null)

  // The right side: a panel, or the open chat
  let right
  if (panel === 'profile') {
    right = <ProfilePage user={user} onUserChange={onUserChange} onBack={closePanel} />
  } else if (panel === 'newGroup') {
    right = <NewGroupForm user={user} onCreate={handleCreateGroup} onBack={closePanel} />
  } else if (panel === 'groupInfo' && activeConversation?.isGroup) {
    right = (
      <GroupInfo
        user={user}
        conversation={activeConversation}
        onlineIds={onlineIds}
        onRename={async (name) => replaceConversation(await renameGroup(activeId, name))}
        onAddMember={async (userId) => replaceConversation(await addMembers(activeId, [userId]))}
        onRemoveMember={handleRemoveMember}
        onOpenMember={openPerson}
        onBack={closePanel}
      />
    )
  } else if (panel === 'person' && person) {
    right = (
      <UserProfile
        person={person}
        online={onlineIds.includes(person.id)}
        onMessage={() => startChat(person.id)}
        // Back to where it was opened from: the group's info, or the private chat
        onBack={() => setPanel(activeConversation.isGroup ? 'groupInfo' : null)}
      />
    )
  } else {
    right = (
      <ChatWindow
        key={activeId} // a fresh message box for each chat
        user={user}
        conversation={activeConversation}
        chat={chats[activeId]}
        online={onlineIds.includes(activeConversation?.otherUser?.id)} // private chats only
        onSend={handleSend}
        onRetry={retryLoad}
        onOpenInfo={() =>
          activeConversation.isGroup ? setPanel('groupInfo') : openPerson(activeConversation.otherUser.id)
        }
        onBack={() => setActiveId(null)}
      />
    )
  }

  // On phones, "has-active" shows the right side (a chat or a panel) instead of the list
  const hasActive = activeConversation || panel === 'profile' || panel === 'newGroup'

  return (
    <div className={`chat-page ${hasActive ? 'has-active' : ''}`}>
      <Sidebar
        user={user}
        conversations={conversations}
        activeId={activeId}
        onlineIds={onlineIds}
        onSelect={openChat}
        onStartChat={startChat}
        onOpenProfile={() => setPanel('profile')}
        onNewGroup={() => setPanel('newGroup')}
        onLogout={handleLogout}
      />
      {right}
    </div>
  )
}

export default ChatPage
