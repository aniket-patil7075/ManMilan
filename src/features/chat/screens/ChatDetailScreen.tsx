import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { useMuteStore } from '@/store/useMuteStore';
import { useChatActionsStore } from '@/store/useChatActionsStore';
import { BackendMessageType, chatsApi, profilesApi } from '@/services/api/manmilanApi';
import { ChatDetailSkeleton } from '@/components/loaders/ScreenSkeletons';
import { ChatDetailHeader } from '../components/ChatDetailHeader';
import { MessageBubble } from '../components/MessageBubble';
import { ChatComposer } from '../components/ChatComposer';
import { ChatMessage, ChatPartner } from '../types';
import { USER_PROFILE_PHOTOS } from '@/constants';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function getLocalDayKey(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(date.getTime()) ? new Date() : date;
  const year = valid.getFullYear();
  const month = String(valid.getMonth() + 1).padStart(2, '0');
  const day = String(valid.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatChatDateLabel(iso?: string): string {
  const raw = iso ? new Date(iso) : new Date();
  const msgDate = Number.isNaN(raw.getTime()) ? new Date() : raw;
  const now = new Date();

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMsgDay = new Date(
    msgDate.getFullYear(),
    msgDate.getMonth(),
    msgDate.getDate()
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfMsgDay) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${msgDate.getDate()} ${MONTH_NAMES[msgDate.getMonth()]}, ${msgDate.getFullYear()}`;
}

export const ChatDetailScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, partnerUserId, partnerName, partnerAvatar, isOnline } = useLocalSearchParams<{
    id?: string;
    partnerUserId?: string;
    partnerName?: string;
    partnerAvatar?: string;
    isOnline?: string;
  }>();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const currentUserId = useAuthStore(state => state.user?.id);
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const blockUser = useBlockStore(state => state.blockUser);
  const unblockUser = useBlockStore(state => state.unblockUser);
  const mutedUsers = useMuteStore(state => state.mutedUsers);
  const muteUser = useMuteStore(state => state.muteUser);
  const unmuteUser = useMuteStore(state => state.unmuteUser);
  const markChatCleared = useChatActionsStore(state => state.markChatCleared);
  const unmarkChatCleared = useChatActionsStore(state => state.unmarkChatCleared);
  const markChatDeleted = useChatActionsStore(state => state.markChatDeleted);
  const markMessageDeleted = useChatActionsStore(state => state.markMessageDeleted);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    !partnerUserId && id ? id : null
  );
  const [partner, setPartner] = useState<ChatPartner>(() => ({
    id: partnerUserId || id || '',
    name: partnerName?.trim() || 'Chat',
    avatarSource: { uri: partnerAvatar || USER_PROFILE_PHOTOS[0] },
    isOnline: isOnline === '1',
  }));
  const [remoteBlocked, setRemoteBlocked] = useState<{
    isBlocked: boolean;
    isBlockedByMe: boolean;
  }>({ isBlocked: false, isBlockedByMe: false });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(isAuthenticated && id));
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [inputText, setInputText] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [attachMenuVisible, setAttachMenuVisible] = useState(false);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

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
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      if (!isAuthenticated || (!id && !partnerUserId)) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const convs = await chatsApi.getConversations().catch(() => []);
        if (!active) return;

        let currentConv = convs.find(
          c =>
            (id && c.id === id) ||
            (partnerUserId && c.partner.id === partnerUserId) ||
            (id && c.partner.id === id)
        );

        if (!currentConv && partnerUserId) {
          currentConv =
            (await chatsApi.getOrCreateConversation(partnerUserId).catch(() => null)) || undefined;
          if (!active) return;
        }

        const resolvedConvId = currentConv?.id || (!partnerUserId ? id : undefined);
        if (resolvedConvId) {
          setActiveConversationId(resolvedConvId);
        }

        if (currentConv) {
          setPartner({
            id: currentConv.partner.id,
            name: currentConv.partner.profile?.displayName || partnerName?.trim() || 'Member',
            avatarSource: {
              uri:
                currentConv.partner.profile?.avatarUrl || partnerAvatar || USER_PROFILE_PHOTOS[0],
            },
            isOnline: Boolean(!currentConv.isBlocked && currentConv.partner.profile?.isOnline),
          });
          setRemoteBlocked({
            isBlocked: Boolean(currentConv.isBlocked),
            isBlockedByMe: Boolean(currentConv.isBlockedByMe),
          });
        } else if (!partnerName && id) {
          const remoteProfile = await profilesApi.getProfileById(id).catch(() => null);
          if (active && remoteProfile) {
            setPartner({
              id: remoteProfile.userId || remoteProfile.id,
              name: remoteProfile.displayName || remoteProfile.fullName || 'Member',
              avatarSource: {
                uri: remoteProfile.avatarUrl || partnerAvatar || USER_PROFILE_PHOTOS[0],
              },
              isOnline: Boolean(remoteProfile.isOnline),
            });
          }
        }

        if (resolvedConvId) {
          const remoteMessages = await chatsApi.getMessages(resolvedConvId).catch(() => []);
          if (!active) return;

          const { clearedConversationIds: clearedIds, deletedMessageIds: deletedIds } =
            useChatActionsStore.getState();
          if (clearedIds.includes(resolvedConvId)) {
            setMessages([]);
          } else {
            setMessages(
              remoteMessages
                .filter(m => !deletedIds.includes(m.id))
                .map(m => ({
                  id: m.id,
                  text: m.content,
                  time: new Date(m.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  createdAt: m.createdAt,
                  isSender: currentUserId ? m.senderId === currentUserId : false,
                  type: m.type || 'TEXT',
                  attachmentUrl: m.attachmentUrl ?? undefined,
                  attachmentName: m.attachmentName ?? undefined,
                  attachmentMime: m.attachmentMime ?? undefined,
                  attachmentSize: m.attachmentSize ?? undefined,
                  durationMs: m.durationMs ?? undefined,
                }))
            );
          }

          chatsApi.markRead(resolvedConvId).catch(() => {});
        } else {
          setMessages([]);
        }
      } catch {
        // Keep current messages on transient network error
      } finally {
        if (active) setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [id, partnerUserId, partnerName, partnerAvatar, isAuthenticated, currentUserId]);

  const handleSend = async () => {
    if (!inputText.trim() || isBlockedEitherWay) return;
    const textToSend = inputText.trim();
    const tempId = Date.now().toString();

    const nowIso = new Date().toISOString();

    const optimisticMessage: ChatMessage = {
      id: tempId,
      text: textToSend,
      time: new Date(nowIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: nowIso,
      isSender: true,
    };

    setMessages(prev => [...prev, optimisticMessage]);
    setInputText('');
    const targetClearId = activeConversationId || id;
    if (targetClearId) {
      unmarkChatCleared(targetClearId);
    }

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    if (isAuthenticated) {
      try {
        let convId = activeConversationId || (!partnerUserId ? id : null);
        if (!convId && (partnerUserId || partner.id)) {
          const ensured = await chatsApi.getOrCreateConversation(partnerUserId || partner.id);
          convId = ensured.id;
          setActiveConversationId(ensured.id);
        }
        if (convId) {
          const saved = await chatsApi.sendMessage(convId, textToSend);
          setMessages(prev =>
            prev.map(m =>
              m.id === tempId
                ? { ...m, id: saved.id, createdAt: saved.createdAt || m.createdAt }
                : m
            )
          );
        }
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        const msg = (err as { message?: string })?.message;
        if (statusCode === 403 && msg) {
          setMessages(prev => prev.filter(m => m.id !== tempId));
          Alert.alert('Messaging Restricted', msg);
        }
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

  const uploadChatAttachment = async (payload: {
    uri: string;
    fileName?: string;
    mimeType?: string;
    type: BackendMessageType;
    durationMs?: number;
  }) => {
    if (isBlockedEitherWay) return;

    const nowIso = new Date().toISOString();
    const tempId = `att-${Date.now()}`;
    const previewLabel =
      payload.type === 'IMAGE'
        ? '📷 Photo'
        : payload.type === 'AUDIO'
          ? '🎤 Voice message'
          : `📄 ${payload.fileName || 'Document'}`;

    const optimisticMessage: ChatMessage = {
      id: tempId,
      text: previewLabel,
      time: new Date(nowIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: nowIso,
      isSender: true,
      type: payload.type,
      attachmentUrl: payload.uri,
      attachmentName: payload.fileName,
      attachmentMime: payload.mimeType,
      durationMs: payload.durationMs,
      isUploading: isAuthenticated,
    };

    setMessages(prev => [...prev, optimisticMessage]);
    const targetClearId = activeConversationId || id;
    if (targetClearId) {
      unmarkChatCleared(targetClearId);
    }
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    if (!isAuthenticated) return;

    setIsUploadingAttachment(true);
    try {
      let convId = activeConversationId || (!partnerUserId ? id : null);
      if (!convId && (partnerUserId || partner.id)) {
        const ensured = await chatsApi.getOrCreateConversation(partnerUserId || partner.id);
        convId = ensured.id;
        setActiveConversationId(ensured.id);
      }
      if (!convId) {
        throw new Error('Conversation could not be initialized.');
      }

      const saved = await chatsApi.uploadAttachment(convId, payload);
      setMessages(prev =>
        prev.map(m =>
          m.id === tempId
            ? {
                ...m,
                id: saved.id,
                text: saved.content,
                createdAt: saved.createdAt || m.createdAt,
                type: saved.type || payload.type,
                attachmentUrl: saved.attachmentUrl || m.attachmentUrl,
                attachmentName: saved.attachmentName || m.attachmentName,
                attachmentMime: saved.attachmentMime || m.attachmentMime,
                attachmentSize: saved.attachmentSize ?? m.attachmentSize,
                durationMs: saved.durationMs ?? m.durationMs,
                isUploading: false,
              }
            : m
        )
      );
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      const msg =
        (err as { message?: string })?.message ||
        'Unable to upload attachment right now. Please try again.';
      Alert.alert('Upload Failed', msg);
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handlePickPhoto = async (source: 'library' | 'camera') => {
    setAttachMenuVisible(false);
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          `Please allow ${source === 'camera' ? 'camera' : 'photo library'} access to share photos.`
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });

      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      await uploadChatAttachment({
        uri: asset.uri,
        fileName: asset.fileName || `photo-${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        type: 'IMAGE',
      });
    } catch {
      Alert.alert('Error', 'Could not select the photo.');
    }
  };

  const handlePickDocument = async () => {
    setAttachMenuVisible(false);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/*',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;
      const doc = result.assets[0];
      const mime = doc.mimeType || 'application/pdf';
      const resolvedType: BackendMessageType = mime.startsWith('image/') ? 'IMAGE' : 'DOCUMENT';

      await uploadChatAttachment({
        uri: doc.uri,
        fileName: doc.name || `document-${Date.now()}.pdf`,
        mimeType: mime,
        type: resolvedType,
      });
    } catch {
      Alert.alert('Error', 'Could not select the document.');
    }
  };

  const handleMicPress = async () => {
    if (isBlockedEitherWay || isUploadingAttachment) return;

    if (recorderState.isRecording) {
      const recordedDuration = recorderState.durationMillis;
      try {
        await audioRecorder.stop();
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        }).catch(() => {});

        const recordedUri = audioRecorder.uri;
        if (!recordedUri) {
          Alert.alert('Recording Failed', 'No audio file was captured.');
          return;
        }
        await uploadChatAttachment({
          uri: recordedUri,
          fileName: `voice-note-${Date.now()}.m4a`,
          mimeType: 'audio/mp4',
          type: 'AUDIO',
          durationMs: recordedDuration,
        });
      } catch {
        Alert.alert('Recording Failed', 'Could not save voice note.');
      }
      return;
    }

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Microphone Permission',
          'Please allow microphone access to record voice notes.'
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch {
      Alert.alert('Microphone Error', 'Unable to start audio recording on this device.');
    }
  };

  const handleCancelRecording = async () => {
    if (!recorderState.isRecording) return;
    try {
      await audioRecorder.stop();
    } catch {
      // Ignore cleanup error
    } finally {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      }).catch(() => {});
    }
  };

  const handleAttachPress = () => {
    if (isBlockedEitherWay || isUploadingAttachment) return;
    setAttachMenuVisible(true);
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

  const handleDeleteSingleMessage = (message: ChatMessage) => {
    Alert.alert('Delete Message?', 'Remove this message from the chat?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setMessages(prev => prev.filter(m => m.id !== message.id));
          markMessageDeleted(message.id);
          const convId = activeConversationId || (!partnerUserId ? id : null);
          if (isAuthenticated && convId) {
            await chatsApi.deleteMessage(convId, message.id).catch(() => {});
          }
        },
      },
    ]);
  };

  const handleClearChat = () => {
    setMenuVisible(false);
    Alert.alert('Clear Chat?', `Clear all messages with ${partner.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Chat',
        style: 'destructive',
        onPress: async () => {
          setMessages([]);
          const convId = activeConversationId || (!partnerUserId ? id : null);
          if (convId) {
            markChatCleared(convId);
            if (isAuthenticated) {
              await chatsApi.clearChat(convId).catch(() => {});
            }
          }
        },
      },
    ]);
  };

  const handleDeleteConversation = () => {
    setMenuVisible(false);
    Alert.alert('Delete Chat?', `Permanently delete this conversation with ${partner.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete Chat',
        style: 'destructive',
        onPress: async () => {
          const convId = activeConversationId || (!partnerUserId ? id : null);
          if (convId) {
            markChatDeleted(convId);
            if (isAuthenticated) {
              await chatsApi.deleteConversation(convId).catch(() => {});
            }
          }
          router.replace('/(tabs)/chats' as never);
        },
      },
    ]);
  };

  const muteTargetId = isAuthenticated ? partner.id : id || partner.id;
  const isPartnerMuted = mutedUsers.some(m => m.userId === muteTargetId);

  const handleToggleMute = async () => {
    setMenuVisible(false);
    if (isPartnerMuted) {
      await unmuteUser(muteTargetId, isAuthenticated);
      Alert.alert('Unmuted', `Notifications resumed for ${partner.name}.`);
    } else {
      const avatarStr =
        typeof partner.avatarSource === 'object' &&
        partner.avatarSource !== null &&
        'uri' in partner.avatarSource
          ? String(partner.avatarSource.uri)
          : undefined;
      await muteUser({
        userId: muteTargetId,
        name: partner.name,
        avatarUri: avatarStr,
        isAuthenticated,
      });
      Alert.alert('Muted', `${partner.name} added to Muted Users.`);
    }
  };

  const handleToggleBlock = () => {
    setMenuVisible(false);
    if (isBlockedByMe) {
      handleUnblockFromChat();
      return;
    }
    Alert.alert(`Block ${partner.name}?`, 'They will no longer be able to send you messages.', [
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
    ]);
  };

  const handleMorePress = () => {
    setMenuVisible(true);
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
        {isLoading ? (
          <ChatDetailSkeleton />
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={({ item, index }) => {
              const showDateDivider =
                index === 0 ||
                getLocalDayKey(messages[index - 1]?.createdAt) !== getLocalDayKey(item.createdAt);

              return (
                <View>
                  {showDateDivider ? (
                    <View style={styles.dateSeparator}>
                      <View
                        style={[
                          styles.dateLine,
                          { backgroundColor: isDark ? colors.borderSubtle : '#E5E7EB' },
                        ]}
                      />
                      <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                        {formatChatDateLabel(item.createdAt)}
                      </Text>
                      <View
                        style={[
                          styles.dateLine,
                          { backgroundColor: isDark ? colors.borderSubtle : '#E5E7EB' },
                        ]}
                      />
                    </View>
                  ) : null}
                  <MessageBubble
                    message={item}
                    onLongPress={() => handleDeleteSingleMessage(item)}
                    onImagePress={uri => setPreviewImageUri(uri)}
                  />
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyChatWrap}>
                <Text style={[styles.emptyChatText, { color: colors.textMuted }]}>
                  No messages yet. Say hello to start the conversation.
                </Text>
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
        )}

        {/* Bottom Composer (hidden when blocked) */}
        {!isBlockedEitherWay ? (
          <ChatComposer
            value={inputText}
            onChangeText={setInputText}
            onSend={handleSend}
            onMicPress={() => void handleMicPress()}
            onAttachPress={handleAttachPress}
            onEmojiPress={handleEmojiPress}
            isRecording={recorderState.isRecording}
            recordingDurationMs={recorderState.durationMillis}
            isUploading={isUploadingAttachment}
            onCancelRecording={() => void handleCancelRecording()}
          />
        ) : null}
      </KeyboardAvoidingView>

      {/* Attachment Options Sheet */}
      <Modal
        transparent
        visible={attachMenuVisible}
        animationType="fade"
        onRequestClose={() => setAttachMenuVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setAttachMenuVisible(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheetCard,
              {
                backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Share Attachment</Text>

            <Pressable onPress={() => void handlePickPhoto('library')} style={styles.sheetOption}>
              <Ionicons name="images-outline" size={20} color="#FD4C82" />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>
                Photo from Library
              </Text>
            </Pressable>

            <Pressable onPress={() => void handlePickPhoto('camera')} style={styles.sheetOption}>
              <Ionicons name="camera-outline" size={20} color="#FD4C82" />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>Take Photo</Text>
            </Pressable>

            <Pressable onPress={() => void handlePickDocument()} style={styles.sheetOption}>
              <Ionicons name="document-text-outline" size={20} color="#FD4C82" />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>
                Document (PDF, Word, Text)
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Full-Screen Photo Preview Modal */}
      <Modal
        transparent
        visible={Boolean(previewImageUri)}
        animationType="fade"
        onRequestClose={() => setPreviewImageUri(null)}
      >
        <View style={styles.imagePreviewBackdrop}>
          <Pressable
            onPress={() => setPreviewImageUri(null)}
            style={[styles.imagePreviewCloseBtn, { top: Math.max(insets.top, 16) + 8 }]}
            hitSlop={12}
          >
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </Pressable>
          {previewImageUri ? (
            <Image
              source={{ uri: previewImageUri }}
              style={styles.fullPreviewImage}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>

      {/* Conversation Options Sheet */}
      <Modal
        transparent
        visible={menuVisible}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setMenuVisible(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheetCard,
              {
                backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{partner.name}</Text>

            <Pressable
              onPress={() => {
                setMenuVisible(false);
                router.push(`/profile/${partner.id}` as never);
              }}
              style={styles.sheetOption}
            >
              <Ionicons name="person-outline" size={20} color={colors.text} />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>View Profile</Text>
            </Pressable>

            <Pressable onPress={() => void handleToggleMute()} style={styles.sheetOption}>
              <Ionicons
                name={isPartnerMuted ? 'volume-high-outline' : 'volume-mute-outline'}
                size={20}
                color={colors.text}
              />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>
                {isPartnerMuted ? 'Unmute Notifications' : 'Mute Notifications'}
              </Text>
            </Pressable>

            <Pressable onPress={handleClearChat} style={styles.sheetOption}>
              <Ionicons name="backspace-outline" size={20} color="#F59E0B" />
              <Text style={[styles.sheetOptionText, { color: colors.text }]}>Clear Chat</Text>
            </Pressable>

            <Pressable onPress={handleDeleteConversation} style={styles.sheetOption}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
              <Text style={[styles.sheetOptionText, { color: '#EF4444' }]}>Delete Chat</Text>
            </Pressable>

            <Pressable onPress={handleToggleBlock} style={styles.sheetOption}>
              <Ionicons name="ban-outline" size={20} color="#EF4444" />
              <Text style={[styles.sheetOptionText, { color: '#EF4444' }]}>
                {isBlockedByMe ? 'Unblock User' : 'Block User'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
  emptyChatWrap: {
    paddingHorizontal: 28,
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyChatText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.45,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  sheetOptionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  imagePreviewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePreviewCloseBtn: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullPreviewImage: {
    width: '94%',
    height: '78%',
  },
});
