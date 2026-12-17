import { apiRequest } from './client'

export const getConversations = async () =>
  (await apiRequest('/api/conversations')).conversations

// Returns the chat with this user, creating it if needed
export const openConversation = async (userId) =>
  (await apiRequest('/api/conversations', { method: 'POST', body: { userId } })).conversation

// You become the new group's admin
export const createGroup = async (name, userIds) =>
  (await apiRequest('/api/conversations/groups', { method: 'POST', body: { name, userIds } })).conversation

// Admin only, like addMembers
export const renameGroup = async (conversationId, name) =>
  (await apiRequest(`/api/conversations/${conversationId}`, { method: 'PATCH', body: { name } })).conversation

export const addMembers = async (conversationId, userIds) =>
  (await apiRequest(`/api/conversations/${conversationId}/members`, { method: 'POST', body: { userIds } }))
    .conversation

// The admin removes someone, or you remove yourself to leave. Returns the group, or null if you left
export const removeMember = async (conversationId, userId) =>
  (await apiRequest(`/api/conversations/${conversationId}/members/${userId}`, { method: 'DELETE' })).conversation

export const getMessages = async (conversationId) =>
  (await apiRequest(`/api/conversations/${conversationId}/messages`)).messages

// Returns { message, conversation }
export const sendMessage = (conversationId, text) =>
  apiRequest(`/api/conversations/${conversationId}/messages`, { method: 'POST', body: { text } })
