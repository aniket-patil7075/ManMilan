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
  occupation: string;
  employedIn: string;
  annualIncome: string;
  workLocation: string;
  maritalStatus: string;
  height: string;
  religion: string;
  motherTongue: string;
  diet: string;
  currentCity: string;
  displayName: string;
  profileImageUri: string | null;
  bio: string;
  interests: string[];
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
  occupation: '',
  employedIn: '',
  annualIncome: '',
  workLocation: '',
  maritalStatus: 'Never Married',
  height: '',
  religion: '',
  motherTongue: '',
  diet: 'Vegetarian',
  currentCity: '',
  displayName: '',
  profileImageUri: null,
  bio: '',
  interests: [],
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
