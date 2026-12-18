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

const mergeMessages = (loaded, live = []) => [
  ...loaded,
  ...live.filter((message) => !loaded.some((m) => m.id === message.id)),
]

function ChatPage({ user, onUserChange, onLogout }) {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [panel, setPanel] = useState(null)
  const [personId, setPersonId] = useState(null)
  const [chats, setChats] = useState({})
  const [onlineIds, setOnlineIds] = useState([])

  const addMessage = useCallback(({ message, conversation }) => {
    setConversations((prev) => [conversation, ...prev.filter((c) => c.id !== conversation.id)])

    setChats((prev) => {
      const chat = prev[conversation.id]
      if (chat?.messages.some((m) => m.id === message.id)) return prev
      return { ...prev, [conversation.id]: { ...chat, messages: [...(chat?.messages ?? []), message] } }
    })
  }, [])

  const reloadConversations = useCallback(() => {
    getConversations().then(setConversations).catch(() => {})
  }, [])

  useEffect(() => {
    reloadConversations()
  }, [reloadConversations])

  useEffect(() => {
    const socket = createSocket()
    socket.on('message:new', addMessage)
    socket.on('conversations:changed', reloadConversations)
    socket.on('presence:list', setOnlineIds)
    socket.on('presence:online', (id) => setOnlineIds((prev) => (prev.includes(id) ? prev : [...prev, id])))
    socket.on('presence:offline', (id) => setOnlineIds((prev) => prev.filter((x) => x !== id)))

    socket.on('disconnect', (reason) => reason === 'io server disconnect' && onLogout())
    socket.on('connect_error', () => !socket.active && onLogout())

    const reloadAfterReconnect = () => {
      reloadConversations()
      setChats({})
    }
    socket.io.on('reconnect', reloadAfterReconnect)

    return () => {
      socket.io.off('reconnect', reloadAfterReconnect)
      socket.disconnect()
    }
  }, [addMessage, reloadConversations, onLogout])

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

  const retryLoad = () =>
    setChats((prev) => ({ ...prev, [activeId]: { ...prev[activeId], status: undefined } }))

  const openChat = (id) => {
    setActiveId(id)
    setPanel(null)
  }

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

  const replaceConversation = (conversation) =>
    setConversations((prev) => prev.map((c) => (c.id === conversation.id ? conversation : c)))

  const handleRemoveMember = async (memberId) => {
    const conversation = await removeMember(activeId, memberId)
    if (conversation) return replaceConversation(conversation)
    setConversations((prev) => prev.filter((c) => c.id !== activeId))
    openChat(null)
  }

  const handleLogout = async () => {
    await logout().catch(() => {})
    onLogout()
  }

  const activeConversation = conversations.find((c) => c.id === activeId)
  const person = activeConversation?.members.find((member) => member.id === personId)
  const closePanel = () => setPanel(null)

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
        onBack={() => setPanel(activeConversation.isGroup ? 'groupInfo' : null)}
      />
    )
  } else {
    right = (
      <ChatWindow
        key={activeId}
        user={user}
        conversation={activeConversation}
        chat={chats[activeId]}
        online={onlineIds.includes(activeConversation?.otherUser?.id)}
        onSend={handleSend}
        onRetry={retryLoad}
        onOpenInfo={() =>
          activeConversation.isGroup ? setPanel('groupInfo') : openPerson(activeConversation.otherUser.id)
        }
        onBack={() => setActiveId(null)}
      />
    )
  }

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
