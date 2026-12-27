import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { ChatsSkeleton } from '@/components/loaders/ScreenSkeletons';
import { SearchBar } from '@/features/home/components/SearchBar';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { useChatActionsStore } from '@/store/useChatActionsStore';
import { chatsApi } from '@/services/api/manmilanApi';
import { ChatsHeader } from '../components/ChatsHeader';
import { ConversationItem } from '../components/ConversationItem';
import { Conversation } from '../types';

export const ChatsScreen: React.FC = () => {
  const router = useRouter();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const currentUserId = useAuthStore(state => state.user?.id);
  const deletedConversationIds = useChatActionsStore(state => state.deletedConversationIds);
  const clearedConversationIds = useChatActionsStore(state => state.clearedConversationIds);
  const markChatDeleted = useChatActionsStore(state => state.markChatDeleted);
  const markChatCleared = useChatActionsStore(state => state.markChatCleared);
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [refreshing, setRefreshing] = useState(false);
  const chatNavLockRef = useRef(false);

  const fetchConversations = useCallback(async (): Promise<Conversation[] | null> => {
    if (!isAuthenticated) return [];
    try {
      const list = await chatsApi.getConversations();
      return list.map((conv, idx) => {
        const partnerName = conv.partner.profile?.displayName || 'Match';
        const last = conv.lastMessage;
        const isUnread = Boolean(
          last && !last.isRead && currentUserId && last.senderId !== currentUserId
        );
        return {
          id: conv.id,
          partnerUserId: conv.partner.id,
          name: partnerName,
          avatarSource: {
            uri:
              conv.partner.profile?.avatarUrl ||
              USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
          },
          lastMessage: last?.content || 'Say hello to your new match!',
          timestamp: new Date(conv.lastMessageAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          unreadCount: isUnread ? 1 : undefined,
          isOnline: Boolean(!conv.isBlocked && conv.partner.profile?.isOnline),
        };
      });
    } catch {
      // Keep local list if offline
      return null;
    }
  }, [isAuthenticated, currentUserId]);

  const loadConversations = useCallback(async () => {
    const next = await fetchConversations();
    if (next) {
      setConversations(next);
    }
  }, [fetchConversations]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setConversations([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      fetchConversations()
        .then(next => {
          if (active && next) {
            setConversations(next);
          }
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, [fetchConversations, isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;
      void loadConversations();
    }, [isAuthenticated, loadConversations])
  );

  const filteredConversations = useMemo(() => {
    const visible = conversations
      .filter(item => !deletedConversationIds.includes(item.id))
      .map(item =>
        clearedConversationIds.includes(item.id)
          ? { ...item, lastMessage: 'No messages yet', unreadCount: undefined }
          : item
      );

    if (!searchQuery.trim()) {
      return visible;
    }
    const query = searchQuery.toLowerCase().trim();
    return visible.filter(
      item =>
        item.name.toLowerCase().includes(query) || item.lastMessage.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery, deletedConversationIds, clearedConversationIds]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const handleConversationPress = (conversation: Conversation) => {
    if (chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    // Mark as read
    setConversations(prev =>
      prev.map(c => (c.id === conversation.id ? { ...c, unreadCount: undefined } : c))
    );
    if (isAuthenticated) {
      chatsApi.markRead(conversation.id).catch(() => {});
    }

    const avatarUri =
      typeof conversation.avatarSource === 'string'
        ? conversation.avatarSource
        : typeof conversation.avatarSource === 'object' &&
            conversation.avatarSource !== null &&
            'uri' in conversation.avatarSource &&
            conversation.avatarSource.uri
          ? String(conversation.avatarSource.uri)
          : '';

    router.push({
      pathname: '/chat/[id]',
      params: {
        id: conversation.id,
        partnerUserId: conversation.partnerUserId || '',
        partnerName: conversation.name,
        partnerAvatar: avatarUri,
        isOnline: conversation.isOnline ? '1' : '0',
      },
    } as never);
  };

  const handleClearChat = (conversation: Conversation) => {
    Alert.alert('Clear Chat?', `Clear all messages with ${conversation.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Chat',
        style: 'destructive',
        onPress: async () => {
          markChatCleared(conversation.id);
          setConversations(prev =>
            prev.map(c =>
              c.id === conversation.id
                ? { ...c, lastMessage: 'No messages yet', unreadCount: undefined }
                : c
            )
          );
          if (isAuthenticated) {
            await chatsApi.clearChat(conversation.id).catch(() => {});
          }
        },
      },
    ]);
  };

  const handleDeleteChat = (conversation: Conversation) => {
    Alert.alert('Delete Chat?', `Permanently delete your conversation with ${conversation.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          markChatDeleted(conversation.id);
          setConversations(prev => prev.filter(c => c.id !== conversation.id));
          if (isAuthenticated) {
            await chatsApi.deleteConversation(conversation.id).catch(() => {});
          }
        },
      },
    ]);
  };

  const handleConversationLongPress = (conversation: Conversation) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Open Chat', 'Clear Chat', 'Delete Chat'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 3,
        },
        idx => {
          if (idx === 1) handleConversationPress(conversation);
          else if (idx === 2) handleClearChat(conversation);
          else if (idx === 3) handleDeleteChat(conversation);
        }
      );
    } else {
      Alert.alert(conversation.name, 'Chat options', [
        { text: 'Clear Chat', onPress: () => handleClearChat(conversation) },
        {
          text: 'Delete Chat',
          style: 'destructive',
          onPress: () => handleDeleteChat(conversation),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const handleCompose = () => {
    Alert.alert('New Chat', 'Select a matched partner to start a conversation.');
  };

  return (
    <ScreenWrapper
      scrollable={false}
      style={styles.container}
      contentContainerStyle={styles.container}
    >
      {/* Screen Header */}
      <ChatsHeader title="Chats" onComposePress={handleCompose} />

      {/* Search Input */}
      <View style={styles.searchSection}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search" />
      </View>

      {/* Conversations List */}
      {isLoading ? (
        <ChatsSkeleton />
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => (
            <ConversationItem
              conversation={item}
              onPress={() => handleConversationPress(item)}
              onLongPress={() => handleConversationLongPress(item)}
              showDivider={index < filteredConversations.length - 1}
            />
          )}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              title="No Conversations"
              description={
                searchQuery.trim()
                  ? `No messages found matching "${searchQuery}".`
                  : 'Your conversations will appear here once you match and start chatting.'
              }
            />
          }
        />
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  searchSection: {
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 96,
  },
});
