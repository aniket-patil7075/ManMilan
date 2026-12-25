import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchBar } from '@/features/home/components/SearchBar';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { chatsApi } from '@/services/api/manmilanApi';
import { ChatsHeader } from '../components/ChatsHeader';
import { ConversationItem } from '../components/ConversationItem';
import { Conversation } from '../types';

const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    name: 'Shanaya',
    avatarSource: { uri: USER_PROFILE_PHOTOS[0] },
    lastMessage: 'Of course! Let’s meet.',
    timestamp: 'Now',
    unreadCount: 1,
  },
  {
    id: '2',
    name: 'Anshika',
    avatarSource: { uri: USER_PROFILE_PHOTOS[5] },
    lastMessage: 'Hey! I am great and you?',
    timestamp: '5 Min',
    unreadCount: 3,
  },
  {
    id: '3',
    name: 'Ishani',
    avatarSource: { uri: USER_PROFILE_PHOTOS[7] },
    lastMessage: 'Btw Are you free on Sunday?',
    timestamp: '10 Min',
    unreadCount: 2,
  },
  {
    id: '4',
    name: 'Manasvi',
    avatarSource: { uri: USER_PROFILE_PHOTOS[1] },
    lastMessage: 'Sure! We can catch up later.',
    timestamp: '9:08 AM',
  },
  {
    id: '5',
    name: 'Vrinda',
    avatarSource: { uri: USER_PROFILE_PHOTOS[6] },
    lastMessage: 'Maria Stanton sent you an image',
    timestamp: 'Yesterday',
  },
  {
    id: '6',
    name: 'Isha',
    avatarSource: { uri: USER_PROFILE_PHOTOS[2] },
    lastMessage: 'Hello! How are you?',
    timestamp: 'Nov 5',
  },
];

export const ChatsScreen: React.FC = () => {
  const router = useRouter();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const currentUserId = useAuthStore(state => state.user?.id);
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [refreshing, setRefreshing] = useState(false);

  const fetchConversations = useCallback(async (): Promise<Conversation[] | null> => {
    if (!isAuthenticated) return null;
    try {
      const list = await chatsApi.getConversations();
      if (list.length === 0) return null;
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
    fetchConversations().then(next => {
      if (active && next) {
        setConversations(next);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchConversations]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) {
      return conversations;
    }
    const query = searchQuery.toLowerCase().trim();
    return conversations.filter(
      item =>
        item.name.toLowerCase().includes(query) || item.lastMessage.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const handleConversationPress = (conversation: Conversation) => {
    // Mark as read
    setConversations(prev =>
      prev.map(c => (c.id === conversation.id ? { ...c, unreadCount: undefined } : c))
    );
    if (isAuthenticated) {
      chatsApi.markRead(conversation.id).catch(() => {});
    }
    router.push(`/chat/${conversation.id}` as never);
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
      <FlatList
        data={filteredConversations}
        keyExtractor={item => item.id}
        renderItem={({ item, index }) => (
          <ConversationItem
            conversation={item}
            onPress={() => handleConversationPress(item)}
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
            description={`No messages found matching "${searchQuery}".`}
          />
        }
      />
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
