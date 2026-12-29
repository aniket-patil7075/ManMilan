import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { ChatsSkeleton } from '@/components/loaders/ScreenSkeletons';
import { SearchBar } from '@/features/home/components/SearchBar';
import { FilterChipOption, QuickFilterChips } from '@/features/home/components/QuickFilterChips';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useMuteStore } from '@/store/useMuteStore';
import { useChatActionsStore } from '@/store/useChatActionsStore';
import { chatsApi } from '@/services/api/manmilanApi';
import { ChatsHeader } from '../components/ChatsHeader';
import { ConversationItem } from '../components/ConversationItem';
import { Conversation } from '../types';

type ChatFilterSegment = 'all' | 'unread' | 'online' | 'verified';

const CHAT_FILTER_OPTIONS: FilterChipOption[] = [
  { id: 'all', label: 'All', iconName: 'chatbubbles-outline' },
  { id: 'unread', label: 'Unread', iconName: 'mail-unread-outline' },
  { id: 'online', label: 'Online', iconName: 'radio-button-on-outline' },
  { id: 'verified', label: 'Verified', iconName: 'checkmark-circle-outline' },
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatConversationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startMsgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startToday - startMsgDay) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) return 'Yesterday';
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export const ChatsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const currentUserId = useAuthStore(state => state.user?.id);
  const mutedUsers = useMuteStore(state => state.mutedUsers);
  const deletedConversationIds = useChatActionsStore(state => state.deletedConversationIds);
  const clearedConversationIds = useChatActionsStore(state => state.clearedConversationIds);
  const markChatDeleted = useChatActionsStore(state => state.markChatDeleted);
  const markChatCleared = useChatActionsStore(state => state.markChatCleared);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ChatFilterSegment>('all');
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
        const isLastMessageMine = Boolean(last && currentUserId && last.senderId === currentUserId);
        const isUnread = Boolean(
          last && !last.isRead && currentUserId && last.senderId !== currentUserId
        );
        return {
          id: conv.id,
          partnerUserId: conv.partner.id,
          name: partnerName,
          occupation: conv.partner.profile?.occupation ?? undefined,
          avatarSource: {
            uri:
              conv.partner.profile?.avatarUrl ||
              USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
          },
          lastMessage: last?.content || 'Say hello to your new match!',
          isLastMessageMine,
          timestamp: formatConversationTime(conv.lastMessageAt),
          unreadCount: isUnread ? 1 : undefined,
          isOnline: Boolean(!conv.isBlocked && conv.partner.profile?.isOnline),
          isVerified: Boolean(conv.partner.isVerified),
          isBlocked: Boolean(conv.isBlocked),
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

  const enrichedConversations = useMemo(() => {
    const mutedSet = new Set(mutedUsers.map(m => m.userId));
    return conversations
      .filter(item => !deletedConversationIds.includes(item.id))
      .map(item => {
        const isCleared = clearedConversationIds.includes(item.id);
        return {
          ...item,
          lastMessage: isCleared ? 'No messages yet' : item.lastMessage,
          isLastMessageMine: isCleared ? false : item.isLastMessageMine,
          unreadCount: isCleared ? undefined : item.unreadCount,
          isMuted: Boolean(item.partnerUserId && mutedSet.has(item.partnerUserId)),
        };
      });
  }, [conversations, deletedConversationIds, clearedConversationIds, mutedUsers]);

  const onlineContacts = useMemo(
    () => enrichedConversations.filter(item => item.isOnline && !item.isBlocked),
    [enrichedConversations]
  );

  const unreadTotal = useMemo(
    () => enrichedConversations.reduce((acc, item) => acc + (item.unreadCount || 0), 0),
    [enrichedConversations]
  );

  const filteredConversations = useMemo(() => {
    let visible = enrichedConversations;

    if (activeFilter === 'unread') {
      visible = visible.filter(item => Boolean(item.unreadCount && item.unreadCount > 0));
    } else if (activeFilter === 'online') {
      visible = visible.filter(item => Boolean(item.isOnline));
    } else if (activeFilter === 'verified') {
      visible = visible.filter(item => Boolean(item.isVerified));
    }

    if (!searchQuery.trim()) {
      return visible;
    }
    const query = searchQuery.toLowerCase().trim();
    return visible.filter(
      item =>
        item.name.toLowerCase().includes(query) || item.lastMessage.toLowerCase().includes(query)
    );
  }, [enrichedConversations, activeFilter, searchQuery]);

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
    router.push('/(tabs)/matches' as never);
  };

  const subtitleText = isLoading
    ? 'Syncing messages...'
    : enrichedConversations.length === 0
      ? 'Start chatting with your matches'
      : unreadTotal > 0
        ? `${enrichedConversations.length} conversations • ${unreadTotal} unread`
        : `${enrichedConversations.length} ${enrichedConversations.length === 1 ? 'conversation' : 'conversations'}`;

  return (
    <ScreenWrapper
      scrollable={false}
      style={styles.container}
      contentContainerStyle={styles.container}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Screen Header */}
      <ChatsHeader title="Chats" subtitle={subtitleText} onComposePress={handleCompose} />

      {/* Search Input */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search conversations..."
        />
      </View>

      {/* Filter Chips */}
      <QuickFilterChips
        options={CHAT_FILTER_OPTIONS}
        selectedId={activeFilter}
        onSelect={id => setActiveFilter(id as ChatFilterSegment)}
        fitRow
      />

      {/* Active Now Online Strip */}
      {!isLoading && onlineContacts.length > 0 && !searchQuery.trim() ? (
        <View style={styles.activeStripWrap}>
          <Text style={[styles.sectionCaption, { color: colors.textMuted }]}>ACTIVE NOW</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeStripRow}
          >
            {onlineContacts.map(contact => {
              const firstName = contact.name.split(' ')[0] || contact.name;
              return (
                <Pressable
                  key={`online-${contact.id}`}
                  onPress={() => handleConversationPress(contact)}
                  style={({ pressed }) => [styles.activeUserItem, { opacity: pressed ? 0.78 : 1 }]}
                >
                  <View style={styles.activeAvatarWrap}>
                    <Image
                      source={contact.avatarSource}
                      style={[
                        styles.activeAvatar,
                        { backgroundColor: isDark ? '#252430' : '#F3F4F6' },
                      ]}
                      contentFit="cover"
                    />
                    <View style={[styles.activeGreenDot, { borderColor: colors.background }]} />
                  </View>
                  <Text
                    style={[styles.activeUserName, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {firstName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Conversations List */}
      <View style={styles.listArea}>
        {isLoading ? (
          <ChatsSkeleton />
        ) : (
          <FlatList
            data={filteredConversations}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <ConversationItem
                conversation={item}
                onPress={() => handleConversationPress(item)}
                onLongPress={() => handleConversationLongPress(item)}
              />
            )}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                iconName="chatbubbles-outline"
                title="No Conversations"
                description={
                  searchQuery.trim()
                    ? `No messages found matching "${searchQuery}".`
                    : activeFilter !== 'all'
                      ? 'No conversations match this filter. Switch back to All to see everyone.'
                      : 'Your conversations will appear here once you match and start chatting.'
                }
              />
            }
          />
        )}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  searchSection: {
    flexShrink: 0,
    marginBottom: 10,
  },
  activeStripWrap: {
    flexShrink: 0,
    marginBottom: 12,
  },
  sectionCaption: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  activeStripRow: {
    alignItems: 'center',
    gap: 14,
    paddingRight: 8,
  },
  activeUserItem: {
    alignItems: 'center',
    width: 58,
  },
  activeAvatarWrap: {
    position: 'relative',
  },
  activeAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#10B981',
  },
  activeGreenDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
    borderWidth: 2.5,
  },
  activeUserName: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 5,
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 96,
  },
});
