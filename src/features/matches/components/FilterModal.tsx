import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  GestureResponderEvent,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { FilterCriteria } from '../types';

export interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: FilterCriteria) => void;
  initialFilters?: FilterCriteria;
}

const DEFAULT_FILTERS: FilterCriteria = {
  location: '',
  distance: 40,
  minAge: 22,
  maxAge: 32,
  religion: 'Any',
  caste: 'Any',
  maritalStatus: 'Any',
  height: 'Any',
  education: 'Any',
  profession: 'Any',
  income: 'Any',
  diet: 'Any',
  verifiedOnly: false,
  withPhotoOnly: true,
  kundliMatch: false,
};

const MIN_DISTANCE = 5;
const MAX_DISTANCE = 100;
const MIN_AGE_LIMIT = 18;
const MAX_AGE_LIMIT = 50;
const THUMB_SIZE = 22;

const CASTE_FILTER_OPTIONS = [
  'Any',
  'Maratha',
  '96 Kuli Maratha',
  'Brahmin - Deshastha',
  'Brahmin - Kokanastha',
  'Kunbi',
  'Mali',
  'CKP',
  'Lingayat',
  'Mahar / Neo-Buddhist',
];
const RELIGION_OPTIONS = ['Any', 'Hindu', 'Buddhist', 'Jain', 'Muslim', 'Christian', 'Sikh'];
const MARITAL_STATUS_OPTIONS = ['Any', 'Never Married', 'Divorced', 'Awaiting Divorce', 'Widowed'];
const HEIGHT_OPTIONS = ['Any', '5\'0" - 5\'4"', '5\'5" - 5\'8"', '5\'9" - 6\'0"', '6\'1"+'];
const EDUCATION_OPTIONS = ['Any', 'Bachelors', 'Masters', 'Doctorate', 'CA / CS', 'Medical'];
const PROFESSION_OPTIONS = [
  'Any',
  'Tech & IT',
  'Finance',
  'Healthcare',
  'Business',
  'Civil Services',
  'Creative',
];
const INCOME_OPTIONS = ['Any', '₹5L - ₹10L', '₹10L - ₹20L', '₹20L - ₹50L', '₹50L+'];
const DIET_OPTIONS = ['Any', 'Vegetarian', 'Non-Veg', 'Eggetarian', 'Vegan', 'Jain'];
const LOCATION_QUICK_OPTIONS = ['All Cities', 'Pune', 'Mumbai', 'Thane', 'Nashik', 'Kolhapur'];
const DISTANCE_PRESETS = [15, 30, 50, 100];
const AGE_PRESETS = [
  { label: '21-25', min: 21, max: 25 },
  { label: '25-30', min: 25, max: 30 },
  { label: '28-35', min: 28, max: 35 },
  { label: 'All', min: 18, max: 50 },
];

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  onApply,
  initialFilters = DEFAULT_FILTERS,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  // Unapplied draft overrides on top of initialFilters (resets cleanly on dismiss/apply)
  const [draftOverrides, setDraftOverrides] = useState<Partial<FilterCriteria>>({});

  const location = draftOverrides.location ?? initialFilters.location ?? DEFAULT_FILTERS.location;
  const distance = draftOverrides.distance ?? initialFilters.distance ?? DEFAULT_FILTERS.distance;
  const minAge = draftOverrides.minAge ?? initialFilters.minAge ?? DEFAULT_FILTERS.minAge;
  const maxAge = draftOverrides.maxAge ?? initialFilters.maxAge ?? DEFAULT_FILTERS.maxAge;
  const religion = draftOverrides.religion ?? initialFilters.religion ?? 'Any';
  const caste = draftOverrides.caste ?? initialFilters.caste ?? 'Any';
  const maritalStatus = draftOverrides.maritalStatus ?? initialFilters.maritalStatus ?? 'Any';
  const height = draftOverrides.height ?? initialFilters.height ?? 'Any';
  const education = draftOverrides.education ?? initialFilters.education ?? 'Any';
  const profession = draftOverrides.profession ?? initialFilters.profession ?? 'Any';
  const income = draftOverrides.income ?? initialFilters.income ?? 'Any';
  const diet = draftOverrides.diet ?? initialFilters.diet ?? 'Any';
  const verifiedOnly = draftOverrides.verifiedOnly ?? initialFilters.verifiedOnly ?? false;
  const withPhotoOnly = draftOverrides.withPhotoOnly ?? initialFilters.withPhotoOnly ?? true;
  const kundliMatch = draftOverrides.kundliMatch ?? initialFilters.kundliMatch ?? false;

  const setLocation = (val: string) => setDraftOverrides(prev => ({ ...prev, location: val }));
  const setDistance = (val: number) => setDraftOverrides(prev => ({ ...prev, distance: val }));
  const setMinAge = (val: number) => setDraftOverrides(prev => ({ ...prev, minAge: val }));
  const setMaxAge = (val: number) => setDraftOverrides(prev => ({ ...prev, maxAge: val }));
  const setReligion = (val: string) => setDraftOverrides(prev => ({ ...prev, religion: val }));
  const setCaste = (val: string) => setDraftOverrides(prev => ({ ...prev, caste: val }));
  const setMaritalStatus = (val: string) =>
    setDraftOverrides(prev => ({ ...prev, maritalStatus: val }));
  const setHeight = (val: string) => setDraftOverrides(prev => ({ ...prev, height: val }));
  const setEducation = (val: string) => setDraftOverrides(prev => ({ ...prev, education: val }));
  const setProfession = (val: string) => setDraftOverrides(prev => ({ ...prev, profession: val }));
  const setIncome = (val: string) => setDraftOverrides(prev => ({ ...prev, income: val }));
  const setDiet = (val: string) => setDraftOverrides(prev => ({ ...prev, diet: val }));
  const setVerifiedOnly = (val: boolean) =>
    setDraftOverrides(prev => ({ ...prev, verifiedOnly: val }));
  const setWithPhotoOnly = (val: boolean) =>
    setDraftOverrides(prev => ({ ...prev, withPhotoOnly: val }));
  const setKundliMatch = (val: boolean) =>
    setDraftOverrides(prev => ({ ...prev, kundliMatch: val }));

  const [sliderWidth, setSliderWidth] = useState(300);

  const [slideAnim] = useState(() => new Animated.Value(600));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.5,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(600);
      backdropOpacity.setValue(0);
    }
  }, [isOpen, slideAnim, backdropOpacity]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 600,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setDraftOverrides({});
      onClose();
    });
  };

  const handleClear = () => {
    setDraftOverrides({ ...DEFAULT_FILTERS });
  };

  const handleSave = () => {
    onApply({
      location,
      distance,
      minAge,
      maxAge,
      religion,
      caste,
      maritalStatus,
      height,
      education,
      profession,
      income,
      diet,
      verifiedOnly,
      withPhotoOnly,
      kundliMatch,
    });
    handleDismiss();
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (location && location !== DEFAULT_FILTERS.location) count++;
    if (distance !== DEFAULT_FILTERS.distance) count++;
    if (minAge !== DEFAULT_FILTERS.minAge || maxAge !== DEFAULT_FILTERS.maxAge) count++;
    if (religion && religion !== 'Any') count++;
    if (caste && caste !== 'Any') count++;
    if (maritalStatus && maritalStatus !== 'Any') count++;
    if (height && height !== 'Any') count++;
    if (education && education !== 'Any') count++;
    if (profession && profession !== 'Any') count++;
    if (income && income !== 'Any') count++;
    if (diet && diet !== 'Any') count++;
    if (verifiedOnly) count++;
    if (!withPhotoOnly) count++;
    if (kundliMatch) count++;
    return count;
  }, [
    location,
    distance,
    minAge,
    maxAge,
    religion,
    caste,
    maritalStatus,
    height,
    education,
    profession,
    income,
    diet,
    verifiedOnly,
    withPhotoOnly,
    kundliMatch,
  ]);

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0) {
      setSliderWidth(width);
    }
  };

  // Touch handlers for Distance slider
  const handleDistanceTouch = (e: GestureResponderEvent) => {
    if (sliderWidth <= 0) return;
    const touchX = e.nativeEvent.locationX;
    const clampedX = Math.max(0, Math.min(sliderWidth, touchX));
    const ratio = clampedX / sliderWidth;
    const val = Math.round(MIN_DISTANCE + ratio * (MAX_DISTANCE - MIN_DISTANCE));
    setDistance(val);
  };

  // Touch handlers for Age range slider
  const handleAgeTouch = (e: GestureResponderEvent) => {
    if (sliderWidth <= 0) return;
    const touchX = e.nativeEvent.locationX;
    const clampedX = Math.max(0, Math.min(sliderWidth, touchX));
    const ratio = clampedX / sliderWidth;
    const val = Math.round(MIN_AGE_LIMIT + ratio * (MAX_AGE_LIMIT - MIN_AGE_LIMIT));

    const distToMin = Math.abs(val - minAge);
    const distToMax = Math.abs(val - maxAge);

    if (distToMin < distToMax) {
      if (val < maxAge) {
        setMinAge(Math.max(MIN_AGE_LIMIT, val));
      }
    } else {
      if (val > minAge) {
        setMaxAge(Math.min(MAX_AGE_LIMIT, val));
      }
    }
  };

  if (!isOpen) {
    return null;
  }

  // Calculate percentages for sliders
  const distancePercent = Math.max(
    0,
    Math.min(100, ((distance - MIN_DISTANCE) / (MAX_DISTANCE - MIN_DISTANCE)) * 100)
  );

  const minAgePercent = Math.max(
    0,
    Math.min(100, ((minAge - MIN_AGE_LIMIT) / (MAX_AGE_LIMIT - MIN_AGE_LIMIT)) * 100)
  );
  const maxAgePercent = Math.max(
    0,
    Math.min(100, ((maxAge - MIN_AGE_LIMIT) / (MAX_AGE_LIMIT - MIN_AGE_LIMIT)) * 100)
  );

  const renderChipGroup = (
    options: string[],
    selectedValue: string,
    onSelect: (val: string) => void
  ) => (
    <View style={styles.chipGrid}>
      {options.map(opt => {
        const isSelected = selectedValue === opt;
        return (
          <Pressable
            key={opt}
            onPress={() => onSelect(opt)}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
                borderColor: isSelected
                  ? '#FD4C82'
                  : isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : '#E5E7EB',
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: isSelected ? '#FFFFFF' : isDark ? '#E2E8F0' : '#374151',
                  fontWeight: isSelected ? '700' : '500',
                },
              ]}
            >
              {opt}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalRoot}
      >
        {/* Backdrop (tap to dismiss) */}
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleDismiss}
            accessibilityLabel="Close filter sheet"
            accessibilityRole="button"
          />
        </Animated.View>

        {/* Bottom Sheet Card */}
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#16151A' : '#FFFFFF',
              maxHeight: '90%',
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Grab Handle */}
          <View style={styles.handleContainer}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#D1D5DB' },
              ]}
            />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={handleDismiss}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[styles.iconCloseButton, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            <View style={styles.headerTitleRow}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Filters</Text>
              {activeFilterCount > 0 ? (
                <View style={styles.badgePill}>
                  <Text style={styles.badgePillText}>{activeFilterCount} active</Text>
                </View>
              ) : null}
            </View>

            <Pressable
              onPress={handleClear}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Reset filters"
              style={styles.clearButton}
            >
              <Text style={styles.clearText}>Reset</Text>
            </Pressable>
          </View>

          {/* Scrollable Filter Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* 1. Location & Distance */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Ionicons name="location-sharp" size={18} color="#FD4C82" />
                  <Text style={[styles.sectionLabel, { color: colors.text }]}>
                    Location & Radius
                  </Text>
                </View>
                <Text style={[styles.valueDisplay, { color: colors.textSecondary }]}>
                  Within {distance} km
                </Text>
              </View>

              <View
                style={[
                  styles.inputContainer,
                  {
                    backgroundColor: isDark ? '#1F1E24' : '#F9FAFB',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
                  },
                ]}
              >
                <Ionicons
                  name="search"
                  size={18}
                  color={colors.textMuted}
                  style={styles.inputSearchIcon}
                />
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="All Cities (e.g., Pune, Mumbai)"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              {/* Location Quick Chips */}
              <View style={styles.quickChipsRow}>
                {LOCATION_QUICK_OPTIONS.map(city => {
                  const isSelected =
                    city === 'All Cities' ? location.trim() === '' : location.includes(city);
                  return (
                    <Pressable
                      key={city}
                      onPress={() => setLocation(city === 'All Cities' ? '' : city)}
                      style={[
                        styles.quickPill,
                        isSelected && styles.quickPillActive,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(253, 76, 130, 0.2)'
                              : '#FFEBF2'
                            : isDark
                              ? '#23222A'
                              : '#F3F4F6',
                          borderColor: isSelected ? '#FD4C82' : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickPillText,
                          {
                            color: isSelected ? '#FD4C82' : colors.textSecondary,
                          },
                        ]}
                      >
                        {city}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Distance Slider */}
              <View
                style={styles.sliderWrapper}
                onLayout={handleTrackLayout}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleDistanceTouch}
                onResponderMove={handleDistanceTouch}
              >
                <View
                  style={[
                    styles.sliderTrackBackground,
                    { backgroundColor: isDark ? '#2D2B35' : '#E5E7EB' },
                  ]}
                />
                <View
                  style={[
                    styles.sliderTrackActive,
                    {
                      left: 0,
                      width: `${distancePercent}%`,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.thumbContainer,
                    {
                      left: `${distancePercent}%`,
                      marginLeft: -THUMB_SIZE / 2,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.thumb,
                      {
                        backgroundColor: isDark ? '#1F1E24' : '#FFFFFF',
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Quick Distance Presets */}
              <View style={styles.presetRow}>
                {DISTANCE_PRESETS.map(preset => (
                  <Pressable
                    key={preset}
                    onPress={() => setDistance(preset)}
                    style={[
                      styles.presetChip,
                      distance === preset && styles.presetChipActive,
                      {
                        backgroundColor:
                          distance === preset ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        {
                          color: distance === preset ? '#FFFFFF' : colors.textSecondary,
                        },
                      ]}
                    >
                      {preset} km
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 2. Age Range */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWithIcon}>
                  <Ionicons name="calendar-outline" size={18} color="#FD4C82" />
                  <Text style={[styles.sectionLabel, { color: colors.text }]}>Age Range</Text>
                </View>
                <View style={styles.rangeValuePill}>
                  <Text style={styles.rangeValueText}>
                    {minAge} - {maxAge} yrs
                  </Text>
                </View>
              </View>

              {/* Age Range Slider */}
              <View
                style={styles.sliderWrapper}
                onLayout={handleTrackLayout}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleAgeTouch}
                onResponderMove={handleAgeTouch}
              >
                <View
                  style={[
                    styles.sliderTrackBackground,
                    { backgroundColor: isDark ? '#2D2B35' : '#E5E7EB' },
                  ]}
                />
                <View
                  style={[
                    styles.sliderTrackActive,
                    {
                      left: `${minAgePercent}%`,
                      width: `${maxAgePercent - minAgePercent}%`,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.thumbContainer,
                    {
                      left: `${minAgePercent}%`,
                      marginLeft: -THUMB_SIZE / 2,
                    },
                  ]}
                >
                  <View
                    style={[styles.thumb, { backgroundColor: isDark ? '#1F1E24' : '#FFFFFF' }]}
                  />
                </View>
                <View
                  style={[
                    styles.thumbContainer,
                    {
                      left: `${maxAgePercent}%`,
                      marginLeft: -THUMB_SIZE / 2,
                    },
                  ]}
                >
                  <View
                    style={[styles.thumb, { backgroundColor: isDark ? '#1F1E24' : '#FFFFFF' }]}
                  />
                </View>
              </View>

              {/* Quick Age Presets */}
              <View style={styles.presetRow}>
                {AGE_PRESETS.map(preset => {
                  const isActive = minAge === preset.min && maxAge === preset.max;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() => {
                        setMinAge(preset.min);
                        setMaxAge(preset.max);
                      }}
                      style={[
                        styles.presetChip,
                        isActive && styles.presetChipActive,
                        {
                          backgroundColor: isActive ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 3. Height Preference */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <MaterialCommunityIcons name="human-male-height" size={19} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Height Preference</Text>
              </View>
              {renderChipGroup(HEIGHT_OPTIONS, height, setHeight)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 4. Religion & Community */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="sparkles" size={17} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>
                  Religion & Community
                </Text>
              </View>
              {renderChipGroup(RELIGION_OPTIONS, religion, setReligion)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 4b. Marathi Caste / Samaj */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="people-outline" size={17} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>
                  Caste / Marathi Samaj
                </Text>
              </View>
              {renderChipGroup(CASTE_FILTER_OPTIONS, caste, setCaste)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 5. Marital Status */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="heart-circle-outline" size={19} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Marital Status</Text>
              </View>
              {renderChipGroup(MARITAL_STATUS_OPTIONS, maritalStatus, setMaritalStatus)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 6. Education Qualification */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="school-outline" size={18} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Education Level</Text>
              </View>
              {renderChipGroup(EDUCATION_OPTIONS, education, setEducation)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 7. Profession & Career */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="briefcase-outline" size={18} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>
                  Profession / Industry
                </Text>
              </View>
              {renderChipGroup(PROFESSION_OPTIONS, profession, setProfession)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 8. Annual Income */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="wallet-outline" size={18} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Annual Income</Text>
              </View>
              {renderChipGroup(INCOME_OPTIONS, income, setIncome)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 9. Dietary Lifestyle */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="nutrition-outline" size={18} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Dietary Habits</Text>
              </View>
              {renderChipGroup(DIET_OPTIONS, diet, setDiet)}
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
              ]}
            />

            {/* 10. Verification & Trust Preferences */}
            <View style={styles.section}>
              <View style={styles.sectionTitleWithIcon}>
                <Ionicons name="shield-checkmark" size={18} color="#FD4C82" />
                <Text style={[styles.sectionLabel, { color: colors.text }]}>
                  Trust & Verification
                </Text>
              </View>

              {/* Verified Only Toggle */}
              <View
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor: isDark ? '#1F1E24' : '#F9FAFB',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                  },
                ]}
              >
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleHeaderRow}>
                    <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      Verified Profiles Only
                    </Text>
                  </View>
                  <Text style={[styles.toggleSubtitle, { color: colors.textSecondary }]}>
                    Show matches with ID and mobile verification
                  </Text>
                </View>
                <Switch
                  value={verifiedOnly}
                  onValueChange={setVerifiedOnly}
                  trackColor={{ false: isDark ? '#374151' : '#D1D5DB', true: '#FD4C82' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* With Photo Only Toggle */}
              <View
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor: isDark ? '#1F1E24' : '#F9FAFB',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                  },
                ]}
              >
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleHeaderRow}>
                    <Ionicons name="camera" size={18} color="#3B82F6" />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      Profiles with Photos Only
                    </Text>
                  </View>
                  <Text style={[styles.toggleSubtitle, { color: colors.textSecondary }]}>
                    Hide profiles without public photos
                  </Text>
                </View>
                <Switch
                  value={withPhotoOnly}
                  onValueChange={setWithPhotoOnly}
                  trackColor={{ false: isDark ? '#374151' : '#D1D5DB', true: '#FD4C82' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Kundli Match Toggle */}
              <View
                style={[
                  styles.toggleCard,
                  {
                    backgroundColor: isDark ? '#1F1E24' : '#F9FAFB',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                  },
                ]}
              >
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleHeaderRow}>
                    <Ionicons name="star" size={18} color="#F59E0B" />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>
                      Patrika / Gun Milan Match
                    </Text>
                  </View>
                  <Text style={[styles.toggleSubtitle, { color: colors.textSecondary }]}>
                    Verify Gotra, Nadi & Manglik horoscope compatibility
                  </Text>
                </View>
                <Switch
                  value={kundliMatch}
                  onValueChange={setKundliMatch}
                  trackColor={{ false: isDark ? '#374151' : '#D1D5DB', true: '#FD4C82' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Action Dock */}
          <View
            style={[
              styles.footerDock,
              {
                paddingBottom: Math.max(insets.bottom, 14) + 6,
                backgroundColor: isDark ? '#16151A' : '#FFFFFF',
                borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
              },
            ]}
          >
            <Pressable
              onPress={handleClear}
              style={({ pressed }) => [
                styles.resetButton,
                {
                  backgroundColor: isDark ? '#23222A' : '#F3F4F6',
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.resetButtonText, { color: colors.textSecondary }]}>
                Clear All
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Apply filters"
              style={({ pressed }) => [styles.applyButton, { opacity: pressed ? 0.9 : 1 }]}
            >
              <Text style={styles.applyButtonText}>
                {activeFilterCount > 0 ? `Apply Filters (${activeFilterCount})` : 'Show Matches'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </Pressable>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  sheetContainer: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 24,
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  iconCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  badgePill: {
    backgroundColor: 'rgba(253, 76, 130, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FD4C82',
  },
  clearButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  clearText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FD4C82',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  section: {
    paddingVertical: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  valueDisplay: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  inputSearchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  quickChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  quickPillActive: {},
  quickPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sliderWrapper: {
    height: 38,
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 4,
  },
  sliderTrackBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
  },
  sliderTrackActive: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FD4C82',
  },
  thumbContainer: {
    position: 'absolute',
    width: THUMB_SIZE + 16,
    height: THUMB_SIZE + 16,
    alignItems: 'center',
    justifyContent: 'center',
    top: '50%',
    marginTop: -(THUMB_SIZE + 16) / 2,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 3,
    borderColor: '#FD4C82',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  presetChipActive: {},
  presetChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  rangeValuePill: {
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rangeValueText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  toggleInfo: {
    flex: 1,
    paddingRight: 12,
  },
  toggleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 3,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  toggleSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    lineHeight: 17,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  footerDock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  resetButton: {
    height: 50,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    height: 50,
    backgroundColor: '#FD4C82',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  applyButtonText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
});
