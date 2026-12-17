import { apiRequest } from './client'

export const getConversations = async () =>
  (await apiRequest('/api/conversations')).conversations

// Returns the chat with this user, creating it if needed
export const openConversation = async (userId) =>
  (await apiRequest('/api/conversations', { method: 'POST', body: { userId } })).conversation

export const getMessages = async (conversationId) =>
  (await apiRequest(`/api/conversations/${conversationId}/messages`)).messages

// Returns { message, conversation }
export const sendMessage = (conversationId, text) =>
  apiRequest(`/api/conversations/${conversationId}/messages`, { method: 'POST', body: { text } })
