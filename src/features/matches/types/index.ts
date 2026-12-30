import { ImageSource } from 'expo-image';

export interface MatchProfile {
  id: string;
  userId?: string;
  name: string;
  profession: string;
  age: number;
  height: string;
  income: string;
  location: string;
  languages: string;
  imageSource: ImageSource | number | string;
  isInterestSent?: boolean;
  religion?: string;
  caste?: string;
  subCaste?: string;
  nativeDistrict?: string;
  maritalStatus?: string;
  education?: string;
  diet?: string;
  isVerified?: boolean;
  isOnline?: boolean;
  isShortlisted?: boolean;
  matchPercentage?: number;
  hasPhoto?: boolean;
}

export interface FilterCriteria {
  location: string;
  distance: number;
  minAge: number;
  maxAge: number;
  religion?: string;
  caste?: string;
  nativeDistrict?: string;
  maritalStatus?: string;
  height?: string;
  education?: string;
  profession?: string;
  income?: string;
  diet?: string;
  verifiedOnly?: boolean;
  withPhotoOnly?: boolean;
  kundliMatch?: boolean;
}
