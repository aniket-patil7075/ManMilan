import { ImageSource } from 'expo-image';

export type NotificationType = 'view' | 'interest' | 'shortlist';

export interface NotificationItemData {
  id: string;
  avatar: ImageSource | number | string;
  name: string;
  message: string;
  timestamp: string;
  type: NotificationType;
  targetRoute?: string;
  read?: boolean;
}

export interface NotificationSectionData {
  id: string;
  title: string;
  items: NotificationItemData[];
}
