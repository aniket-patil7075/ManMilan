import { ImageSource } from 'expo-image';

export interface Conversation {
  id: string;
  partnerUserId?: string;
  name: string;
  occupation?: string;
  avatarSource: ImageSource | number | string;
  lastMessage: string;
  isLastMessageMine?: boolean;
  timestamp: string;
  unreadCount?: number;
  isOnline?: boolean;
  isVerified?: boolean;
  isBlocked?: boolean;
  isMuted?: boolean;
}

export type ChatMessageType = 'TEXT' | 'IMAGE' | 'AUDIO' | 'DOCUMENT';

export interface ChatMessage {
  id: string;
  text: string;
  time: string;
  createdAt?: string;
  isSender: boolean;
  type?: ChatMessageType;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
  durationMs?: number;
  isUploading?: boolean;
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
