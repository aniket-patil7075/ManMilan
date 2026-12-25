import { ImageSource } from 'expo-image';

export type InboxTabType = 'accepted' | 'sent' | 'received';

export interface InboxProfile {
  id: string;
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
}
