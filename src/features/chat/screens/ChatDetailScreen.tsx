import React, { useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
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
  const { colors, isDark } = useTheme();
  const [partner] = useState<ChatPartner>(INITIAL_PARTNER);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSender: true,
    };

    setMessages(prev => [...prev, newMessage]);
    setInputText('');

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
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
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />

        {/* Bottom Composer */}
        <ChatComposer
          value={inputText}
          onChangeText={setInputText}
          onSend={handleSend}
          onMicPress={handleMicPress}
          onAttachPress={handleAttachPress}
          onEmojiPress={handleEmojiPress}
        />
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
});
