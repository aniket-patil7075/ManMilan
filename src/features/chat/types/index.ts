import { ImageSource } from 'expo-image';

export interface Conversation {
  id: string;
  partnerUserId?: string;
  name: string;
  avatarSource: ImageSource | number | string;
  lastMessage: string;
  timestamp: string;
  unreadCount?: number;
  isOnline?: boolean;
}

export interface ChatMessage {
  id: string;
  text: string;
  time: string;
  createdAt?: string;
  isSender: boolean;
  replyTo?: {
    sender: string;
    text: string;
  };
}

export interface ChatPartner {
  id: string;
  name: string;
  avatarSource: ImageSource | number | string;
  isOnline?: boolean;
}
