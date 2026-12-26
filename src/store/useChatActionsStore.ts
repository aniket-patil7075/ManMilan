import { create } from 'zustand';

interface ChatActionsState {
  deletedConversationIds: string[];
  clearedConversationIds: string[];
  deletedMessageIds: string[];
  markChatDeleted: (conversationId: string) => void;
  markChatCleared: (conversationId: string) => void;
  unmarkChatCleared: (conversationId: string) => void;
  markMessageDeleted: (messageId: string) => void;
}

/**
 * Keeps ChatsScreen and ChatDetailScreen synchronized immediately after
 * clearing chat history, deleting single messages, or deleting a conversation.
 */
export const useChatActionsStore = create<ChatActionsState>(set => ({
  deletedConversationIds: [],
  clearedConversationIds: [],
  deletedMessageIds: [],

  markChatDeleted: conversationId =>
    set(state => ({
      deletedConversationIds: state.deletedConversationIds.includes(conversationId)
        ? state.deletedConversationIds
        : [...state.deletedConversationIds, conversationId],
    })),

  markChatCleared: conversationId =>
    set(state => ({
      clearedConversationIds: state.clearedConversationIds.includes(conversationId)
        ? state.clearedConversationIds
        : [...state.clearedConversationIds, conversationId],
    })),

  unmarkChatCleared: conversationId =>
    set(state => ({
      clearedConversationIds: state.clearedConversationIds.filter(id => id !== conversationId),
    })),

  markMessageDeleted: messageId =>
    set(state => ({
      deletedMessageIds: state.deletedMessageIds.includes(messageId)
        ? state.deletedMessageIds
        : [...state.deletedMessageIds, messageId],
    })),
}));
