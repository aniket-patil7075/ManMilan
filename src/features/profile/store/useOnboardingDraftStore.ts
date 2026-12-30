import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';

export interface OnboardingDraft {
  profileFor: string;
  fullName: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  mobileNo: string;
  email: string;
  highestDegree: string;
  college: string;
  occupation: string;
  employedIn: string;
  annualIncome: string;
  workLocation: string;
  maritalStatus: string;
  height: string;
  religion: string;
  caste: string;
  subCaste: string;
  motherTongue: string;
  diet: string;
  currentCity: string;
  hometown: string;
  nativeDistrict: string;
  gotra: string;
  devak: string;
  kuldaiwat: string;
  mamaSurname: string;
  rashi: string;
  nakshatra: string;
  nadi: string;
  gan: string;
  manglikStatus: string;
  birthTime: string;
  birthPlace: string;
  displayName: string;
  profileImageUri: string | null;
  bio: string;
  interests: string[];
  familyType: string;
  familyValues: string;
  fatherOccupation: string;
  motherOccupation: string;
  siblings: string;
  preferredMinAge: number;
  preferredMaxAge: number;
  preferredHeight: string;
  preferredEducation: string;
  preferredDiet: string;
  preferredCities: string;
}

interface OnboardingDraftState {
  draft: OnboardingDraft;
  updateDraft: (patch: Partial<OnboardingDraft>) => void;
  hydrateDraft: () => Promise<void>;
  resetDraft: () => Promise<void>;
}

const INITIAL_DRAFT: OnboardingDraft = {
  profileFor: 'Myself',
  fullName: '',
  gender: 'Male',
  dateOfBirth: '',
  mobileNo: '',
  email: '',
  highestDegree: '',
  college: '',
  occupation: '',
  employedIn: '',
  annualIncome: '',
  workLocation: '',
  maritalStatus: 'Never Married',
  height: '',
  religion: 'Hindu',
  caste: '',
  subCaste: '',
  motherTongue: 'Marathi',
  diet: 'Vegetarian',
  currentCity: '',
  hometown: '',
  nativeDistrict: '',
  gotra: '',
  devak: '',
  kuldaiwat: '',
  mamaSurname: '',
  rashi: '',
  nakshatra: '',
  nadi: '',
  gan: '',
  manglikStatus: '',
  birthTime: '',
  birthPlace: '',
  displayName: '',
  profileImageUri: null,
  bio: '',
  interests: [],
  familyType: 'Nuclear Family',
  familyValues: 'Moderate & Progressive',
  fatherOccupation: '',
  motherOccupation: '',
  siblings: '',
  preferredMinAge: 23,
  preferredMaxAge: 29,
  preferredHeight: '5\' 2" - 5\' 8"',
  preferredEducation: 'Graduate / Post-Graduate',
  preferredDiet: 'Vegetarian / Eggetarian',
  preferredCities: 'Pune, Mumbai, Thane, Nashik',
};

/**
 * Shared draft store for the 4-step profile onboarding wizard so user inputs
 * persist seamlessly across steps and app sessions.
 */
export const useOnboardingDraftStore = create<OnboardingDraftState>((set, get) => ({
  draft: INITIAL_DRAFT,
  updateDraft: patch => {
    const nextDraft = { ...get().draft, ...patch };
    set({ draft: nextDraft });
    asyncStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, nextDraft).catch(() => {});
  },
  hydrateDraft: async () => {
    const saved = await asyncStorage.getItem<Partial<OnboardingDraft>>(
      STORAGE_KEYS.USER_PREFERENCES
    );
    if (saved) {
      set({ draft: { ...INITIAL_DRAFT, ...saved } });
    }
  },
  resetDraft: async () => {
    set({ draft: INITIAL_DRAFT });
    await asyncStorage.removeItem(STORAGE_KEYS.USER_PREFERENCES).catch(() => {});
  },
}));
