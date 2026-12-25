import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { chatsApi } from '@/services/api/manmilanApi';
import { ChatDetailHeader } from '../components/ChatDetailHeader';
import { MessageBubble } from '../components/MessageBubble';
import { ChatComposer } from '../components/ChatComposer';
import { ChatMessage, ChatPartner } from '../types';
import { USER_PROFILE_PHOTOS } from '@/constants';

const INITIAL_PARTNER: ChatPartner = {
  id: '1',
  name: 'Shanaya',
  avatarSource: { uri: USER_PROFILE_PHOTOS[0] },
  isOnline: true,
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    text: 'Hello! How are you?',
    time: '11:43',
    isSender: true,
  },
  {
    id: '2',
    text: 'Hey! I am great and you?',
    time: '11:40',
    isSender: false,
    replyTo: {
      sender: 'Shanaya',
      text: 'Hello! How are you?',
    },
  },
  {
    id: '3',
    text: 'I am great as well!',
    time: '11:43',
    isSender: true,
  },
  {
    id: '4',
    text: 'Btw Are you free on Sunday?\nWanna hang out',
    time: '11:45',
    isSender: false,
  },
  {
    id: '5',
    text: 'in evening?',
    time: '11:45',
    isSender: false,
  },
  {
    id: '6',
    text: 'Of course! Let’s meet',
    time: '11:43',
    isSender: true,
  },
];

export const ChatDetailScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const currentUserId = useAuthStore(state => state.user?.id);
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const blockUser = useBlockStore(state => state.blockUser);
  const unblockUser = useBlockStore(state => state.unblockUser);
  const [partner, setPartner] = useState<ChatPartner>(INITIAL_PARTNER);
  const [remoteBlocked, setRemoteBlocked] = useState<{
    isBlocked: boolean;
    isBlockedByMe: boolean;
  }>({ isBlocked: false, isBlockedByMe: false });
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const localBlockEntry = useMemo(() => {
    return blockedUsers.find(
      b =>
        b.userId === partner.id ||
        b.profileId === partner.id ||
        (!isAuthenticated && id && (b.userId === id || b.profileId === id))
    );
  }, [blockedUsers, partner.id, isAuthenticated, id]);

  const isBlockedByMe = Boolean(localBlockEntry) || remoteBlocked.isBlockedByMe;
  const isBlockedEitherWay = isBlockedByMe || remoteBlocked.isBlocked;

  useEffect(() => {
    if (!isAuthenticated || !id) return;

    Promise.all([chatsApi.getConversations().catch(() => []), chatsApi.getMessages(id)])
      .then(([convs, remoteMessages]) => {
        const currentConv = convs.find(c => c.id === id);
        if (currentConv) {
          setPartner({
            id: currentConv.partner.id,
            name: currentConv.partner.profile?.displayName || 'Match',
            avatarSource: {
              uri: currentConv.partner.profile?.avatarUrl || USER_PROFILE_PHOTOS[0],
            },
            isOnline: Boolean(currentConv.partner.profile?.isOnline),
          });
          setRemoteBlocked({
            isBlocked: Boolean(currentConv.isBlocked),
            isBlockedByMe: Boolean(currentConv.isBlockedByMe),
          });
        }

        if (remoteMessages.length > 0) {
          setMessages(
            remoteMessages.map(m => ({
              id: m.id,
              text: m.content,
              time: new Date(m.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              isSender: currentUserId ? m.senderId === currentUserId : false,
            }))
          );
        }

        chatsApi.markRead(id).catch(() => {});
      })
      .catch(() => {
        // Keep demo messages if conversation ID is local mock
      });
  }, [id, isAuthenticated, currentUserId]);

  const handleSend = async () => {
    if (!inputText.trim() || isBlockedEitherWay) return;
    const textToSend = inputText.trim();
    const tempId = Date.now().toString();

    const optimisticMessage: ChatMessage = {
      id: tempId,
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSender: true,
    };

    setMessages(prev => [...prev, optimisticMessage]);
    setInputText('');

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    if (isAuthenticated && id) {
      try {
        const saved = await chatsApi.sendMessage(id, textToSend);
        setMessages(prev => prev.map(m => (m.id === tempId ? { ...m, id: saved.id } : m)));
      } catch {
        // Message remains locally visible if offline
      }
    }
  };

  const handleVideoCall = () => {
    Alert.alert('Video Call', `Starting video call with ${partner.name}...`);
  };

  const handleVoiceCall = () => {
    Alert.alert('Voice Call', `Call ${partner.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call Now',
        onPress: () => {
          Linking.openURL('tel:+919876543210').catch(() => {
            Alert.alert('Error', 'Unable to initiate voice call on this device.');
          });
        },
      },
    ]);
  };

  const handleMicPress = () => {
    Alert.alert('Voice Note', 'Hold to record voice message.');
  };

  const handleAttachPress = () => {
    Alert.alert('Attachment', 'Select photo, document, or audio to send.');
  };

  const handleEmojiPress = () => {
    setInputText(prev => prev + '😊');
  };

  const handleUnblockFromChat = () => {
    Alert.alert('Unblock User', `Unblock ${partner.name} to resume messaging?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: async () => {
          const entryToRemove = localBlockEntry || {
            id: `block-${partner.id}`,
            userId: partner.id,
            name: partner.name,
            reason: 'Blocked',
            avatarUri: USER_PROFILE_PHOTOS[0],
            dateLabel: '',
          };
          await unblockUser(entryToRemove, isAuthenticated);
          setRemoteBlocked({ isBlocked: false, isBlockedByMe: false });
        },
      },
    ]);
  };

  const handleMorePress = () => {
    Alert.alert(partner.name, 'Conversation options', [
      {
        text: 'View Profile',
        onPress: () => router.push(`/profile/${partner.id}` as never),
      },
      isBlockedByMe
        ? {
            text: 'Unblock User',
            onPress: handleUnblockFromChat,
          }
        : {
            text: 'Block User',
            style: 'destructive',
            onPress: () => {
              Alert.alert(
                `Block ${partner.name}?`,
                'They will no longer be able to send you messages.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Block User',
                    style: 'destructive',
                    onPress: async () => {
                      const avatarStr =
                        typeof partner.avatarSource === 'object' &&
                        partner.avatarSource !== null &&
                        'uri' in partner.avatarSource
                          ? String(partner.avatarSource.uri)
                          : undefined;
                      await blockUser({
                        userId: isAuthenticated ? partner.id : id || partner.id,
                        profileId: partner.id,
                        name: partner.name,
                        avatarUri: avatarStr,
                        reason: 'Blocked from chat',
                        isAuthenticated,
                      });
                      setRemoteBlocked({ isBlocked: true, isBlockedByMe: true });
                    },
                  },
                ]
              );
            },
          },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Screen Header */}
      <ChatDetailHeader
        partner={partner}
        onBackPress={() => router.back()}
        onProfilePress={() => router.push(`/profile/${partner.id}` as never)}
        onVideoPress={handleVideoCall}
        onCallPress={handleVoiceCall}
        onMorePress={handleMorePress}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        style={styles.keyboardContainer}
      >
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          ListHeaderComponent={
            <View style={styles.dateSeparator}>
              <View
                style={[
                  styles.dateLine,
                  { backgroundColor: isDark ? colors.borderSubtle : '#E5E7EB' },
                ]}
              />
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                11 August, 2021
              </Text>
              <View
                style={[
                  styles.dateLine,
                  { backgroundColor: isDark ? colors.borderSubtle : '#E5E7EB' },
                ]}
              />
            </View>
          }
          ListFooterComponent={
            isBlockedEitherWay ? (
              <View style={styles.blockedHistoryNoticeWrap}>
                <View
                  style={[
                    styles.blockedHistoryNotice,
                    {
                      backgroundColor: isDark ? '#1F1E24' : '#F3F4F6',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                    },
                  ]}
                >
                  <Text style={[styles.blockedHistoryText, { color: colors.textSecondary }]}>
                    {isBlockedByMe
                      ? 'You blocked this user.'
                      : 'You cannot send messages to this user.'}
                  </Text>
                  {isBlockedByMe ? (
                    <Pressable onPress={handleUnblockFromChat} hitSlop={8}>
                      <Text style={styles.unblockLinkText}>Tap to unblock</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : undefined
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />

        {/* Bottom Composer (hidden when blocked) */}
        {!isBlockedEitherWay ? (
          <ChatComposer
            value={inputText}
            onChangeText={setInputText}
            onSend={handleSend}
            onMicPress={handleMicPress}
            onAttachPress={handleAttachPress}
            onEmojiPress={handleEmojiPress}
          />
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 12,
  },
  dateSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    paddingHorizontal: 24,
  },
  dateLine: {
    flex: 1,
    height: 1,
  },
  dateText: {
    fontSize: 13,
    marginHorizontal: 12,
    fontWeight: '400',
  },
  blockedHistoryNoticeWrap: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    alignItems: 'center',
  },
  blockedHistoryNotice: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  blockedHistoryText: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  unblockLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
});
