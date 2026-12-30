import { OnboardingDraft } from '@/features/profile/store/useOnboardingDraftStore';
import { BackendProfile, SavedFilterPreferences } from '@/services/api/manmilanApi';
import { FilterCriteria } from '../types';

export interface CompatibilityItem {
  id: string;
  label: string;
  category: 'Preferences' | 'Background' | 'Lifestyle' | 'Interests';
  icon: string;
  isMatched: boolean;
  yourValue: string;
  theirValue: string;
  reason: string;
  sharedTags?: string[];
}

export interface CompatibilityBreakdown {
  score: number;
  matchedCount: number;
  notMatchedCount: number;
  totalCount: number;
  sharedInterests: string[];
  items: CompatibilityItem[];
}

function normalize(value?: string | null): string {
  return (value || '').trim().toLowerCase();
}

function isFlexiblePref(value?: string | null): boolean {
  const n = normalize(value);
  return !n || n === 'any' || n === 'no preference' || n === 'open to all';
}

function parseHeightInches(height?: string | null): number | null {
  if (!height) return null;
  const ftIn = height.match(/(\d)\s*['’ft]+\s*(\d{1,2})?/i);
  if (ftIn) {
    const feet = Number(ftIn[1]);
    const inches = Number(ftIn[2] || 0);
    return feet * 12 + inches;
  }
  const cm = height.match(/(\d{3})\s*cm/i);
  if (cm) {
    return Math.round(Number(cm[1]) / 2.54);
  }
  return null;
}

function matchesHeightPref(partnerHeight?: string | null, prefHeight?: string | null): boolean {
  if (isFlexiblePref(prefHeight)) return true;
  if (!partnerHeight) return false;
  const targetIn = parseHeightInches(partnerHeight);
  if (!targetIn) return normalize(partnerHeight) === normalize(prefHeight);

  const parts = String(prefHeight).split(/-|to/i);
  if (parts.length >= 2) {
    const minIn = parseHeightInches(parts[0]);
    const maxIn = parseHeightInches(parts[1]);
    if (minIn && maxIn) {
      return targetIn >= minIn && targetIn <= maxIn;
    }
  }
  const singlePrefIn = parseHeightInches(prefHeight);
  if (singlePrefIn) {
    return Math.abs(targetIn - singlePrefIn) <= 4;
  }
  return normalize(partnerHeight).includes(normalize(prefHeight));
}

function matchesCityPref(partnerCity?: string | null, prefCity?: string | null): boolean {
  if (isFlexiblePref(prefCity)) return true;
  if (!partnerCity) return false;
  const p = normalize(partnerCity);
  const tokens = String(prefCity)
    .split(/[,/]/)
    .map(t => t.trim().toLowerCase())
    .filter(Boolean);
  return tokens.some(token => p.includes(token) || token.includes(p.split(',')[0].trim()));
}

function matchesDegreePref(partnerDegree?: string | null, prefDegree?: string | null): boolean {
  if (isFlexiblePref(prefDegree)) return true;
  if (!partnerDegree) return false;
  const p = normalize(partnerDegree);
  const pref = normalize(prefDegree);
  if (p.includes(pref) || pref.includes(p)) return true;
  const groups = [
    ['b.tech', 'b.e', 'bachelor', 'b.sc', 'b.com', 'b.a', 'b.des', 'b.arch', 'graduate'],
    ['m.tech', 'mba', 'm.sc', 'm.a', 'master', 'post graduate', 'pgdm', 'mca'],
    ['phd', 'doctorate', 'md'],
  ];
  return groups.some(g => g.some(k => p.includes(k)) && g.some(k => pref.includes(k)));
}

export function evaluateCompatibility(
  partner: Partial<BackendProfile>,
  myProfile?: Partial<BackendProfile> | null,
  draft?: Partial<OnboardingDraft> | null,
  filters?: Partial<FilterCriteria> | Partial<SavedFilterPreferences> | null
): CompatibilityBreakdown {
  const minAge = filters?.minAge ?? draft?.preferredMinAge ?? 21;
  const maxAge = filters?.maxAge ?? draft?.preferredMaxAge ?? 35;
  const prefCity =
    filters?.location?.trim() ||
    draft?.preferredCities?.trim() ||
    myProfile?.currentCity ||
    draft?.currentCity ||
    '';
  const prefReligion =
    'religion' in (filters || {}) && !isFlexiblePref((filters as FilterCriteria)?.religion)
      ? (filters as FilterCriteria).religion
      : myProfile?.religion || draft?.religion || '';
  const yourMotherTongue = myProfile?.motherTongue || draft?.motherTongue || 'Marathi';
  const prefCaste =
    'caste' in (filters || {}) && !isFlexiblePref((filters as FilterCriteria)?.caste)
      ? (filters as FilterCriteria).caste
      : myProfile?.caste || draft?.caste || '';
  const yourGotra = myProfile?.gotra || draft?.gotra || '';
  const yourNadi = myProfile?.nadi || draft?.nadi || '';
  const prefDiet = !isFlexiblePref(filters?.diet)
    ? filters?.diet
    : !isFlexiblePref(draft?.preferredDiet)
      ? draft?.preferredDiet
      : myProfile?.diet || draft?.diet || '';
  const prefEducation = !isFlexiblePref(filters?.education)
    ? filters?.education
    : !isFlexiblePref(draft?.preferredEducation)
      ? draft?.preferredEducation
      : myProfile?.highestDegree || draft?.highestDegree || '';
  const prefMarital =
    'maritalStatus' in (filters || {}) &&
    !isFlexiblePref((filters as FilterCriteria)?.maritalStatus)
      ? (filters as FilterCriteria).maritalStatus
      : myProfile?.maritalStatus || draft?.maritalStatus || 'Never Married';
  const prefHeight = !isFlexiblePref(filters?.height)
    ? filters?.height
    : draft?.preferredHeight || 'Any';

  const myInterests =
    myProfile?.interests && myProfile.interests.length > 0
      ? myProfile.interests
      : draft?.interests || [];
  const theirInterests = partner.interests || [];
  const myInterestsLower = new Set(myInterests.map(i => i.trim().toLowerCase()));
  const sharedInterests = theirInterests.filter(tag =>
    myInterestsLower.has(tag.trim().toLowerCase())
  );

  const items: CompatibilityItem[] = [];

  // 1. Age Preference
  const partnerAge = partner.age ?? null;
  const ageMatched = partnerAge !== null && partnerAge >= minAge && partnerAge <= maxAge;
  items.push({
    id: 'age',
    label: 'Age Preference',
    category: 'Preferences',
    icon: 'calendar-outline',
    isMatched: ageMatched,
    yourValue: `${minAge} - ${maxAge} yrs`,
    theirValue: partnerAge !== null ? `${partnerAge} yrs` : 'Not shared',
    reason: ageMatched
      ? `Within your preferred ${minAge}-${maxAge} age range`
      : partnerAge !== null
        ? `Age ${partnerAge} is outside your ${minAge}-${maxAge} preference`
        : 'Age is not specified on profile',
  });

  // 2. Location / City
  const cityMatched = matchesCityPref(partner.currentCity, prefCity);
  items.push({
    id: 'location',
    label: 'City & Location',
    category: 'Preferences',
    icon: 'location-outline',
    isMatched: cityMatched,
    yourValue: prefCity || 'Any City',
    theirValue: partner.currentCity || 'Not shared',
    reason: !prefCity
      ? 'Open to any city location'
      : cityMatched
        ? 'Matches your preferred city'
        : 'Lives in a different city from your preference',
  });

  // 3. Religion
  const religionMatched =
    isFlexiblePref(prefReligion) ||
    (Boolean(partner.religion) && normalize(partner.religion) === normalize(prefReligion));
  items.push({
    id: 'religion',
    label: 'Religion & Community',
    category: 'Background',
    icon: 'sparkles-outline',
    isMatched: religionMatched,
    yourValue: prefReligion || 'Any',
    theirValue: partner.religion
      ? partner.caste
        ? `${partner.religion} (${partner.caste})`
        : partner.religion
      : 'Not shared',
    reason: isFlexiblePref(prefReligion)
      ? 'Open to all religious backgrounds'
      : religionMatched
        ? 'Shares your religious background'
        : 'Different religion from your profile',
  });

  // 4. Caste & Samaj
  const casteMatched =
    isFlexiblePref(prefCaste) ||
    (Boolean(partner.caste) && normalize(partner.caste).includes(normalize(prefCaste)));
  items.push({
    id: 'caste',
    label: 'Caste & Community',
    category: 'Background',
    icon: 'people-outline',
    isMatched: casteMatched,
    yourValue: prefCaste || 'Open to Any',
    theirValue: [partner.caste, partner.subCaste].filter(Boolean).join(' • ') || 'Not shared',
    reason: isFlexiblePref(prefCaste)
      ? 'Open to all Marathi communities'
      : casteMatched
        ? 'Matches your community preference'
        : 'Different caste / community from preference',
  });

  // 5. Patrika & Gotra / Nadi Compatibility
  const sameGotra =
    Boolean(yourGotra && partner.gotra) && normalize(yourGotra) === normalize(partner.gotra);
  const sameNadi =
    Boolean(yourNadi && partner.nadi) && normalize(yourNadi) === normalize(partner.nadi);
  const patrikaMatched = !sameGotra && !sameNadi;
  items.push({
    id: 'patrika',
    label: 'Patrika & Gotra',
    category: 'Background',
    icon: 'moon-outline',
    isMatched: patrikaMatched,
    yourValue:
      [yourGotra, yourNadi ? `${yourNadi} Nadi` : ''].filter(Boolean).join(' • ') || 'Not set',
    theirValue:
      [partner.gotra, partner.nadi ? `${partner.nadi} Nadi` : ''].filter(Boolean).join(' • ') ||
      'Not shared',
    reason: sameGotra
      ? 'Same Gotra — check family Patrika guidance'
      : sameNadi
        ? 'Same Nadi — Gun Milan review recommended'
        : 'Compatible Gotra and Nadi alignment',
  });

  // 6. Mother Tongue
  const tongueMatched =
    isFlexiblePref(yourMotherTongue) ||
    (Boolean(partner.motherTongue) &&
      normalize(partner.motherTongue) === normalize(yourMotherTongue));
  items.push({
    id: 'motherTongue',
    label: 'Mother Tongue',
    category: 'Background',
    icon: 'language-outline',
    isMatched: tongueMatched,
    yourValue: yourMotherTongue || 'Any',
    theirValue: partner.motherTongue || 'Not shared',
    reason: isFlexiblePref(yourMotherTongue)
      ? 'No strict language restriction set'
      : tongueMatched
        ? 'Same native language'
        : 'Different mother tongue',
  });

  // 5. Diet & Lifestyle
  const dietMatched =
    isFlexiblePref(prefDiet) ||
    (Boolean(partner.diet) && normalize(partner.diet) === normalize(prefDiet));
  items.push({
    id: 'diet',
    label: 'Diet & Lifestyle',
    category: 'Lifestyle',
    icon: 'leaf-outline',
    isMatched: dietMatched,
    yourValue: prefDiet || 'Any',
    theirValue: partner.diet || 'Not shared',
    reason: isFlexiblePref(prefDiet)
      ? 'Flexible dietary preference'
      : dietMatched
        ? 'Matches your dietary preference'
        : 'Different dietary preference',
  });

  // 6. Education
  const eduMatched = matchesDegreePref(partner.highestDegree, prefEducation);
  items.push({
    id: 'education',
    label: 'Education',
    category: 'Background',
    icon: 'school-outline',
    isMatched: eduMatched,
    yourValue: prefEducation || 'Any Degree',
    theirValue: partner.highestDegree || 'Not shared',
    reason: isFlexiblePref(prefEducation)
      ? 'Open to all educational qualifications'
      : eduMatched
        ? 'Matches your education preference'
        : 'Different qualification level from preference',
  });

  // 7. Marital Status
  const maritalMatched =
    isFlexiblePref(prefMarital) ||
    (Boolean(partner.maritalStatus) && normalize(partner.maritalStatus) === normalize(prefMarital));
  items.push({
    id: 'maritalStatus',
    label: 'Marital Status',
    category: 'Preferences',
    icon: 'heart-circle-outline',
    isMatched: maritalMatched,
    yourValue: prefMarital || 'Any',
    theirValue: partner.maritalStatus || 'Not shared',
    reason: maritalMatched ? 'Same marital status alignment' : 'Different marital status',
  });

  // 8. Height
  const heightMatched = matchesHeightPref(partner.height, prefHeight);
  items.push({
    id: 'height',
    label: 'Height',
    category: 'Preferences',
    icon: 'resize-outline',
    isMatched: heightMatched,
    yourValue: prefHeight || 'Any',
    theirValue: partner.height || 'Not shared',
    reason: isFlexiblePref(prefHeight)
      ? 'Open to any height'
      : heightMatched
        ? 'Within your preferred height range'
        : 'Outside your height preference',
  });

  // 9. Interests & Family Values
  const yourValues = myProfile?.familyValues || draft?.familyValues || '';
  const valuesMatch =
    Boolean(yourValues && partner.familyValues) &&
    normalize(yourValues) === normalize(partner.familyValues);
  const interestsMatched =
    sharedInterests.length > 0 ||
    valuesMatch ||
    (myInterests.length === 0 && theirInterests.length > 0);
  items.push({
    id: 'interests',
    label: 'Interests & Values',
    category: 'Interests',
    icon: 'flame-outline',
    isMatched: interestsMatched,
    yourValue: myInterests.length > 0 ? myInterests.slice(0, 3).join(', ') : yourValues || 'Open',
    theirValue:
      theirInterests.length > 0
        ? theirInterests.slice(0, 3).join(', ')
        : partner.familyValues || 'Not shared',
    reason:
      sharedInterests.length > 0
        ? `${sharedInterests.length} shared interest${sharedInterests.length > 1 ? 's' : ''}`
        : valuesMatch
          ? `Shared ${partner.familyValues} family values`
          : 'Different listed hobbies & interests',
    sharedTags: sharedInterests,
  });

  const matchedCount = items.filter(item => item.isMatched).length;
  const totalCount = items.length;
  const score = Math.round((matchedCount / totalCount) * 100);

  return {
    score,
    matchedCount,
    notMatchedCount: totalCount - matchedCount,
    totalCount,
    sharedInterests,
    items,
  };
}
