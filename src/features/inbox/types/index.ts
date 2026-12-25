import { ImageSource } from 'expo-image';

export type InboxTabType = 'accepted' | 'sent' | 'received';

export interface InboxProfile {
  id: string;
  interestId?: string;
  userId?: string;
  name: string;
  profession: string;
  age: number;
  height: string;
  income: string;
  location: string;
  languages: string;
  imageSource: ImageSource | number | string;
  status: InboxTabType;
  phoneNumber?: string;
  religion?: string;
  maritalStatus?: string;
  education?: string;
  diet?: string;
  isVerified?: boolean;
  hasPhoto?: boolean;
}
