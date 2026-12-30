import { DiscoverParams } from '@/services/api/manmilanApi';
import { FilterCriteria } from '../types';

export interface FilterableProfile {
  age: number;
  location?: string;
  religion?: string;
  caste?: string;
  nativeDistrict?: string;
  maritalStatus?: string;
  height?: string;
  education?: string;
  profession?: string;
  occupation?: string;
  income?: string;
  diet?: string;
  isVerified?: boolean;
  hasPhoto?: boolean;
}

const EDUCATION_MAP: Record<string, string[]> = {
  Bachelors: ['bachelors', 'b.tech', 'b.e', 'bca', 'b.sc', 'b.com', 'bba', 'b.a', 'graduate'],
  Masters: ['masters', 'm.tech', 'm.e', 'mca', 'm.sc', 'm.com', 'mba', 'm.a', 'post-graduate'],
  Doctorate: ['doctorate', 'phd'],
  'CA / CS': ['ca', 'cs'],
  Medical: ['medical', 'mbbs', 'md', 'bds', 'doctor'],
};

const PROFESSION_MAP: Record<string, string[]> = {
  'Tech & IT': ['tech', 'it', 'software', 'developer', 'engineer', 'data', 'architect'],
  Finance: ['finance', 'bank', 'account', 'ca', 'investment', 'analyst'],
  Healthcare: ['health', 'doctor', 'physician', 'medical', 'surgeon', 'nurse'],
  Business: ['business', 'entrepreneur', 'founder', 'director', 'owner'],
  'Civil Services': ['civil', 'govt', 'public', 'ias', 'ips', 'officer'],
  Creative: ['creative', 'design', 'art', 'media', 'writer', 'photography'],
};

function parseHeightInches(heightStr?: string): number | null {
  if (!heightStr) return null;
  const ftIn = heightStr.match(/(\d+)\s*'\s*(\d+)/);
  if (ftIn) return Number(ftIn[1]) * 12 + Number(ftIn[2]);
  const cm = heightStr.match(/(\d{3})\s*cm/i);
  if (cm) return Math.round(Number(cm[1]) / 2.54);
  return null;
}

function getHeightBounds(range?: string): [number, number] | null {
  switch (range) {
    case '5\'0" - 5\'4"':
      return [60, 64];
    case '5\'5" - 5\'8"':
      return [65, 68];
    case '5\'9" - 6\'0"':
      return [69, 72];
    case '6\'1"+':
      return [73, 96];
    default:
      return null;
  }
}

function parseIncomeLakhs(incomeStr?: string): [number, number] | null {
  if (!incomeStr) return null;
  const lower = incomeStr.toLowerCase();
  if (lower.includes('crore')) return [100, 9999];
  if (lower.includes('under')) {
    const n = Number(incomeStr.match(/(\d+)/)?.[1] ?? 3);
    return [0, n];
  }
  if (lower.includes('above')) {
    const n = Number(incomeStr.match(/(\d+)/)?.[1] ?? 50);
    return [n, 9999];
  }
  const nums = (incomeStr.match(/\d+/g) || []).map(Number);
  if (nums.length >= 2) return [nums[0], nums[1]];
  if (nums.length === 1) return [nums[0], nums[0] + 10];
  return null;
}

function getIncomeBounds(bucket?: string): [number, number] | null {
  switch (bucket) {
    case '₹5L - ₹10L':
      return [5, 10];
    case '₹10L - ₹20L':
      return [10, 20];
    case '₹20L - ₹50L':
      return [20, 50];
    case '₹50L+':
      return [50, 9999];
    default:
      return null;
  }
}

function cleanLocationToken(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (['any', 'anywhere', 'all', 'all cities'].includes(lower)) return '';
  return trimmed.split(',')[0].trim();
}

/**
 * Builds clean query params for GET /api/v1/profiles/discover from FilterCriteria.
 */
export function buildDiscoverParams(filters: FilterCriteria, search?: string): DiscoverParams {
  const cityToken = cleanLocationToken(filters.location);
  return {
    minAge: filters.minAge,
    maxAge: filters.maxAge,
    ...(cityToken ? { location: cityToken } : {}),
    distance: filters.distance,
    ...(filters.religion && filters.religion !== 'Any' ? { religion: filters.religion } : {}),
    ...(filters.caste && !['Any', 'Open to Any'].includes(filters.caste)
      ? { caste: filters.caste }
      : {}),
    ...(filters.nativeDistrict && filters.nativeDistrict !== 'Any'
      ? { nativeDistrict: filters.nativeDistrict }
      : {}),
    ...(filters.maritalStatus && filters.maritalStatus !== 'Any'
      ? { maritalStatus: filters.maritalStatus }
      : {}),
    ...(filters.height && filters.height !== 'Any' ? { height: filters.height } : {}),
    ...(filters.education && filters.education !== 'Any' ? { education: filters.education } : {}),
    ...(filters.profession && filters.profession !== 'Any'
      ? { profession: filters.profession }
      : {}),
    ...(filters.income && filters.income !== 'Any' ? { income: filters.income } : {}),
    ...(filters.diet && filters.diet !== 'Any' ? { diet: filters.diet } : {}),
    ...(filters.verifiedOnly ? { verifiedOnly: true } : {}),
    ...(filters.withPhotoOnly !== undefined ? { withPhotoOnly: filters.withPhotoOnly } : {}),
    ...(filters.kundliMatch ? { kundliMatch: true } : {}),
    ...(search?.trim() ? { search: search.trim() } : {}),
  };
}

/**
 * Applies full FilterCriteria matching locally (used for demo fallback and inbox tabs).
 */
export function matchesAllCriteria(item: FilterableProfile, filters: FilterCriteria): boolean {
  if (item.age < filters.minAge || item.age > filters.maxAge) return false;

  const cityToken = cleanLocationToken(filters.location).toLowerCase();
  if (cityToken && item.location) {
    const loc = item.location.toLowerCase();
    const isBengaluruAlias =
      (cityToken === 'bengaluru' || cityToken === 'bangalore') &&
      (loc.includes('bengaluru') || loc.includes('bangalore'));
    if (!isBengaluruAlias && !loc.includes(cityToken)) return false;
  }

  if (filters.religion && filters.religion !== 'Any' && item.religion) {
    if (item.religion.toLowerCase() !== filters.religion.toLowerCase()) return false;
  }

  if (
    filters.caste &&
    !['any', 'open to any'].includes(filters.caste.toLowerCase()) &&
    item.caste
  ) {
    if (!item.caste.toLowerCase().includes(filters.caste.toLowerCase())) return false;
  }

  if (filters.maritalStatus && filters.maritalStatus !== 'Any' && item.maritalStatus) {
    if (item.maritalStatus.toLowerCase() !== filters.maritalStatus.toLowerCase()) return false;
  }

  const heightBounds =
    filters.height && filters.height !== 'Any' ? getHeightBounds(filters.height) : null;
  if (heightBounds && item.height) {
    const inches = parseHeightInches(item.height);
    if (inches !== null && (inches < heightBounds[0] || inches > heightBounds[1])) return false;
  }

  if (filters.education && filters.education !== 'Any' && item.education) {
    const edu = item.education.toLowerCase();
    const terms = EDUCATION_MAP[filters.education] || [filters.education.toLowerCase()];
    if (!terms.some(t => edu.includes(t))) return false;
  }

  const roleText = (item.profession || item.occupation || '').toLowerCase();
  if (filters.profession && filters.profession !== 'Any' && roleText) {
    const terms = PROFESSION_MAP[filters.profession] || [filters.profession.toLowerCase()];
    if (!terms.some(t => roleText.includes(t))) return false;
  }

  const incomeBounds =
    filters.income && filters.income !== 'Any' ? getIncomeBounds(filters.income) : null;
  if (incomeBounds && item.income) {
    const range = parseIncomeLakhs(item.income);
    if (range !== null && (range[1] < incomeBounds[0] || range[0] > incomeBounds[1])) return false;
  }

  if (filters.diet && filters.diet !== 'Any' && item.diet) {
    if (item.diet.toLowerCase() !== filters.diet.toLowerCase()) return false;
  }

  if (filters.verifiedOnly && item.isVerified === false) return false;
  if (filters.withPhotoOnly && item.hasPhoto === false) return false;

  return true;
}
