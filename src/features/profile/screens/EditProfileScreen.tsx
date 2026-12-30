import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GAN_OPTIONS,
  HEIGHT_OPTIONS,
  LOGGED_IN_USER_PHOTO,
  MAHARASHTRA_DISTRICTS,
  MANGLIK_STATUS_OPTIONS,
  MARATHI_CASTE_OPTIONS,
  MARATHI_MOTHER_TONGUE_OPTIONS,
  MARATHI_RELIGION_OPTIONS,
  NADI_OPTIONS,
  NAKSHATRA_OPTIONS,
  RASHI_OPTIONS,
} from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { profilesApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import { CustomSelectField } from '@/components/inputs/CustomSelectField';
import { CustomDatePickerField } from '@/components/inputs/CustomDatePickerField';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

const MARITAL_OPTIONS = ['Never Married', 'Divorced', 'Awaiting Divorce', 'Widowed'];

const DIET_OPTIONS = ['Vegetarian', 'Non-Veg', 'Eggetarian', 'Vegan', 'Jain'];

const DEGREE_OPTIONS = [
  'B.Tech / B.E.',
  'M.Tech / M.E.',
  'BCA / MCA',
  'B.Sc / M.Sc',
  'B.Com / M.Com',
  'BBA / MBA',
  'MBBS / MD',
  'CA / CS',
  'PhD / Doctorate',
  'Diploma / Other',
];

const OCCUPATION_OPTIONS = [
  'Software Professional',
  'Doctor / Healthcare',
  'Engineer',
  'Finance / Banking',
  'Business / Entrepreneur',
  'Manager / Consultant',
  'Civil Services / Govt',
  'Teacher / Academic',
  'Other',
];

const EMPLOYED_IN_OPTIONS = [
  'Private Sector',
  'Govt / Public',
  'Business',
  'Defense',
  'Not Working',
];

const INCOME_OPTIONS = [
  'Under ₹3 Lakhs',
  '₹3 - 5 Lakhs',
  '₹5 - 10 Lakhs',
  '₹10 - 15 Lakhs',
  '₹15 - 25 Lakhs',
  '₹25 - 50 Lakhs',
  '₹50 Lakhs - 1 Crore',
  'Above ₹1 Crore',
];

const FAMILY_TYPE_OPTIONS = ['Nuclear Family', 'Joint Family', 'Extended Family'];
const FAMILY_VALUES_OPTIONS = ['Moderate & Progressive', 'Traditional', 'Liberal', 'Orthodox'];

const INTEREST_OPTIONS = [
  '✈️ Travel',
  '💻 Tech & Code',
  '📸 Photography',
  '🏋️ Fitness',
  '☕ Coffee',
  '🎬 Movies',
  '🎵 Music',
  '📚 Reading',
  '🍳 Cooking',
  '🎨 Art & Design',
  '🧘 Yoga',
  '⚽ Sports',
];

const MAX_BIO_LENGTH = 400;

export const EditProfileScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { isAuthenticated, user } = useAuthStore();
  const { draft, updateDraft } = useOnboardingDraftStore();

  const [fullName, setFullName] = useState(draft.fullName || 'Ashish Singh');
  const [displayName, setDisplayName] = useState(
    draft.displayName || draft.fullName || 'Ashish Singh'
  );
  const [gender, setGender] = useState<'Male' | 'Female'>(draft.gender || 'Male');
  const [dateOfBirth, setDateOfBirth] = useState(draft.dateOfBirth || '');
  const [height, setHeight] = useState(draft.height || '');
  const [maritalStatus, setMaritalStatus] = useState(draft.maritalStatus || 'Never Married');
  const [religion, setReligion] = useState(draft.religion || 'Hindu');
  const [caste, setCaste] = useState(draft.caste || '');
  const [subCaste, setSubCaste] = useState(draft.subCaste || '');
  const [motherTongue, setMotherTongue] = useState(draft.motherTongue || 'Marathi');
  const [diet, setDiet] = useState(draft.diet || 'Vegetarian');
  const [currentCity, setCurrentCity] = useState(draft.currentCity || '');
  const [hometown, setHometown] = useState(draft.hometown || '');
  const [nativeDistrict, setNativeDistrict] = useState(draft.nativeDistrict || '');
  const [gotra, setGotra] = useState(draft.gotra || '');
  const [devak, setDevak] = useState(draft.devak || '');
  const [kuldaiwat, setKuldaiwat] = useState(draft.kuldaiwat || '');
  const [mamaSurname, setMamaSurname] = useState(draft.mamaSurname || '');
  const [rashi, setRashi] = useState(draft.rashi || '');
  const [nakshatra, setNakshatra] = useState(draft.nakshatra || '');
  const [nadi, setNadi] = useState(draft.nadi || '');
  const [gan, setGan] = useState(draft.gan || '');
  const [manglikStatus, setManglikStatus] = useState(draft.manglikStatus || '');
  const [birthTime, setBirthTime] = useState(draft.birthTime || '');
  const [birthPlace, setBirthPlace] = useState(draft.birthPlace || '');
  const [bio, setBio] = useState(draft.bio || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(draft.profileImageUri);

  const [highestDegree, setHighestDegree] = useState(draft.highestDegree || '');
  const [college, setCollege] = useState(draft.college || '');
  const [occupation, setOccupation] = useState(draft.occupation || '');
  const [employedIn, setEmployedIn] = useState(draft.employedIn || '');
  const [annualIncome, setAnnualIncome] = useState(draft.annualIncome || '');
  const [workLocation, setWorkLocation] = useState(draft.workLocation || '');

  const [familyType, setFamilyType] = useState(draft.familyType || 'Nuclear Family');
  const [familyValues, setFamilyValues] = useState(draft.familyValues || 'Moderate & Progressive');
  const [fatherOccupation, setFatherOccupation] = useState(draft.fatherOccupation || '');
  const [motherOccupation, setMotherOccupation] = useState(draft.motherOccupation || '');
  const [siblings, setSiblings] = useState(draft.siblings || '');

  const [interests, setInterests] = useState<string[]>(draft.interests || []);

  const [prefMinAge, setPrefMinAge] = useState(String(draft.preferredMinAge || 23));
  const [prefMaxAge, setPrefMaxAge] = useState(String(draft.preferredMaxAge || 29));
  const [prefHeight, setPrefHeight] = useState(draft.preferredHeight || '5\' 2" - 5\' 8"');
  const [prefEducation, setPrefEducation] = useState(
    draft.preferredEducation || 'Graduate / Post-Graduate'
  );
  const [prefDiet, setPrefDiet] = useState(draft.preferredDiet || 'Vegetarian / Eggetarian');
  const [prefCities, setPrefCities] = useState(
    draft.preferredCities || 'Pune, Mumbai, Thane, Nashik'
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    profilesApi
      .getMyProfile()
      .then(remote => {
        if (!active) return;
        setFullName(remote.fullName || '');
        setDisplayName(remote.displayName || remote.fullName || '');
        setGender(remote.gender || 'Male');
        setDateOfBirth(remote.dateOfBirth || '');
        setHeight(remote.height || '');
        setMaritalStatus(remote.maritalStatus || 'Never Married');
        setReligion(remote.religion || 'Hindu');
        setCaste(remote.caste || '');
        setSubCaste(remote.subCaste || '');
        setMotherTongue(remote.motherTongue || 'Marathi');
        setDiet(remote.diet || 'Vegetarian');
        setCurrentCity(remote.currentCity || '');
        setHometown(remote.hometown || '');
        setNativeDistrict(remote.nativeDistrict || '');
        setGotra(remote.gotra || '');
        setDevak(remote.devak || '');
        setKuldaiwat(remote.kuldaiwat || '');
        setMamaSurname(remote.mamaSurname || '');
        setRashi(remote.rashi || '');
        setNakshatra(remote.nakshatra || '');
        setNadi(remote.nadi || '');
        setGan(remote.gan || '');
        setManglikStatus(remote.manglikStatus || '');
        setBirthTime(remote.birthTime || '');
        setBirthPlace(remote.birthPlace || '');
        setBio(remote.bio || '');
        if (remote.avatarUrl) setAvatarUri(remote.avatarUrl);

        setHighestDegree(remote.highestDegree || '');
        setCollege(remote.college || '');
        setOccupation(remote.occupation || '');
        setEmployedIn(remote.employedIn || '');
        setAnnualIncome(remote.annualIncome || '');
        setWorkLocation(remote.workLocation || '');

        if (remote.familyType) setFamilyType(remote.familyType);
        if (remote.familyValues) setFamilyValues(remote.familyValues);
        setFatherOccupation(remote.fatherOccupation || '');
        setMotherOccupation(remote.motherOccupation || '');
        setSiblings(remote.siblings || '');

        if (remote.interests && remote.interests.length > 0) {
          setInterests(remote.interests);
        }
      })
      .catch(() => {
        // Keep draft values if offline
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/profile' as never);
    }
  };

  const handleChangePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Allow photo library access to update your avatar.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        const pickedUri = result.assets[0].uri;
        setAvatarUri(pickedUri);
        updateDraft({ profileImageUri: pickedUri });

        if (isAuthenticated) {
          setIsUploadingPhoto(true);
          try {
            const uploaded = await profilesApi.uploadAvatar(pickedUri);
            if (uploaded.avatarUrl) {
              setAvatarUri(uploaded.avatarUrl);
              updateDraft({ profileImageUri: uploaded.avatarUrl });
            }
          } catch {
            // Keep local URI if upload is unavailable
          } finally {
            setIsUploadingPhoto(false);
          }
        }
      }
    } catch {
      Alert.alert('Error', 'Unable to pick photo from gallery.');
    }
  };

  const toggleInterest = (tag: string) => {
    setInterests(prev =>
      prev.includes(tag) ? prev.filter(item => item !== tag) : [...prev, tag].slice(0, 10)
    );
  };

  const handleSave = async () => {
    const cleanFullName = fullName.trim();
    const cleanDisplayName = displayName.trim() || cleanFullName;

    if (cleanFullName.length < 2) {
      Alert.alert('Validation Error', 'Full Name must be at least 2 characters.');
      return;
    }

    const parsedMinAge = Math.max(18, Math.min(80, Number(prefMinAge) || 23));
    const parsedMaxAge = Math.max(parsedMinAge, Math.min(80, Number(prefMaxAge) || 29));
    const parsedCities = prefCities
      .split(',')
      .map(c => c.trim())
      .filter(Boolean);

    updateDraft({
      fullName: cleanFullName,
      displayName: cleanDisplayName,
      gender,
      dateOfBirth: dateOfBirth.trim(),
      height,
      maritalStatus,
      religion,
      caste: caste.trim(),
      subCaste: subCaste.trim(),
      motherTongue,
      diet,
      currentCity: currentCity.trim(),
      hometown: hometown.trim(),
      nativeDistrict: nativeDistrict.trim(),
      gotra: gotra.trim(),
      devak: devak.trim(),
      kuldaiwat: kuldaiwat.trim(),
      mamaSurname: mamaSurname.trim(),
      rashi,
      nakshatra,
      nadi,
      gan,
      manglikStatus,
      birthTime: birthTime.trim(),
      birthPlace: birthPlace.trim(),
      bio: bio.trim(),
      profileImageUri: avatarUri,
      highestDegree,
      college: college.trim(),
      occupation,
      employedIn,
      annualIncome,
      workLocation: workLocation.trim(),
      familyType,
      familyValues,
      fatherOccupation: fatherOccupation.trim(),
      motherOccupation: motherOccupation.trim(),
      siblings: siblings.trim(),
      interests,
      preferredMinAge: parsedMinAge,
      preferredMaxAge: parsedMaxAge,
      preferredHeight: prefHeight.trim(),
      preferredEducation: prefEducation.trim(),
      preferredDiet: prefDiet.trim(),
      preferredCities: prefCities.trim(),
    });

    if (isAuthenticated) {
      setIsSaving(true);
      try {
        await profilesApi.updateMyProfile({
          fullName: cleanFullName,
          displayName: cleanDisplayName,
          gender,
          ...(dateOfBirth.trim() ? { dateOfBirth: dateOfBirth.trim() } : {}),
          ...(height ? { height } : {}),
          maritalStatus,
          ...(religion ? { religion } : {}),
          ...(caste.trim() ? { caste: caste.trim() } : {}),
          ...(subCaste.trim() ? { subCaste: subCaste.trim() } : {}),
          ...(motherTongue ? { motherTongue } : {}),
          ...(diet ? { diet } : {}),
          ...(currentCity.trim() ? { currentCity: currentCity.trim() } : {}),
          ...(hometown.trim() ? { hometown: hometown.trim() } : {}),
          ...(nativeDistrict.trim() ? { nativeDistrict: nativeDistrict.trim() } : {}),
          ...(gotra.trim() ? { gotra: gotra.trim() } : {}),
          ...(devak.trim() ? { devak: devak.trim() } : {}),
          ...(kuldaiwat.trim() ? { kuldaiwat: kuldaiwat.trim() } : {}),
          ...(mamaSurname.trim() ? { mamaSurname: mamaSurname.trim() } : {}),
          ...(rashi ? { rashi } : {}),
          ...(nakshatra ? { nakshatra } : {}),
          ...(nadi ? { nadi } : {}),
          ...(gan ? { gan } : {}),
          ...(manglikStatus ? { manglikStatus } : {}),
          ...(birthTime.trim() ? { birthTime: birthTime.trim() } : {}),
          ...(birthPlace.trim() ? { birthPlace: birthPlace.trim() } : {}),
          ...(bio.trim() ? { bio: bio.trim() } : {}),
          ...(highestDegree ? { highestDegree } : {}),
          ...(college.trim() ? { college: college.trim() } : {}),
          ...(occupation ? { occupation } : {}),
          ...(employedIn ? { employedIn } : {}),
          ...(annualIncome ? { annualIncome } : {}),
          ...(workLocation.trim() ? { workLocation: workLocation.trim() } : {}),
          familyType,
          familyValues,
          ...(fatherOccupation.trim() ? { fatherOccupation: fatherOccupation.trim() } : {}),
          ...(motherOccupation.trim() ? { motherOccupation: motherOccupation.trim() } : {}),
          ...(siblings.trim() ? { siblings: siblings.trim() } : {}),
          interests,
          preferredMinAge: parsedMinAge,
          preferredMaxAge: parsedMaxAge,
          ...(prefHeight.trim() ? { preferredHeight: prefHeight.trim() } : {}),
          ...(prefEducation.trim() ? { preferredEducation: prefEducation.trim() } : {}),
          ...(prefDiet.trim() ? { preferredDiet: prefDiet.trim() } : {}),
          ...(parsedCities.length > 0 ? { preferredCities: parsedCities } : {}),
        });

        if (user) {
          useAuthStore.setState({ user: { ...user, name: cleanDisplayName } });
        }
      } catch (err) {
        setIsSaving(false);
        const msg =
          (err as { message?: string })?.message ||
          'Changes saved locally, but server sync failed.';
        Alert.alert('Sync Notice', msg, [{ text: 'OK', onPress: handleBack }]);
        return;
      } finally {
        setIsSaving(false);
      }
    }

    Alert.alert('Profile Updated', 'Your profile details have been updated.', [
      { text: 'OK', onPress: handleBack },
    ]);
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const fieldBg = isDark ? '#23222A' : '#F9FAFB';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScreenWrapper
        scrollable
        keyboardAvoiding
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 92 },
        ]}
      >
        {/* Top Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[
              styles.headerIconBtn,
              {
                backgroundColor: isDark ? '#23222A' : '#F3F4F6',
                borderColor: cardBorder,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.text }]}>Edit Profile</Text>

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            hitSlop={8}
            style={({ pressed }) => [styles.headerSaveBtn, { opacity: pressed ? 0.75 : 1 }]}
          >
            {isSaving ? (
              <InlineButtonSkeleton tone="accent" />
            ) : (
              <Text style={styles.headerSaveText}>Save</Text>
            )}
          </Pressable>
        </View>

        {/* Photo Card */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.photoRow}>
            <View style={styles.avatarWrap}>
              <Image
                source={{ uri: avatarUri || LOGGED_IN_USER_PHOTO }}
                style={styles.avatar}
                contentFit="cover"
              />
              {isUploadingPhoto && (
                <View style={styles.uploadOverlay}>
                  <InlineButtonSkeleton tone="onPrimary" />
                </View>
              )}
            </View>
            <View style={styles.photoMeta}>
              <Text style={[styles.photoHeading, { color: colors.text }]}>Profile Photo</Text>
              <Text style={[styles.photoHint, { color: colors.textSecondary }]}>
                Clear, front-facing photos get 3x more responses.
              </Text>
              <Pressable
                onPress={handleChangePhoto}
                style={({ pressed }) => [
                  styles.changePhotoBtn,
                  {
                    backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons name="camera-outline" size={16} color="#FD4C82" />
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Basic Info & Bio */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="person-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Identity & About Me</Text>
          </View>

          <CustomTextInput
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Enter your full name"
            required
          />

          <CustomTextInput
            label="Display Name"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Name shown to matches"
          />

          <Text style={[styles.fieldLabel, { color: colors.text }]}>Gender</Text>
          <View style={styles.segmentedRow}>
            {(['Male', 'Female'] as const).map(option => {
              const selected = gender === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setGender(option)}
                  style={[
                    styles.segmentChip,
                    {
                      backgroundColor: selected ? '#FD4C82' : fieldBg,
                      borderColor: selected ? '#FD4C82' : cardBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name={option === 'Male' ? 'male-outline' : 'female-outline'}
                    size={16}
                    color={selected ? '#FFFFFF' : colors.textSecondary}
                  />
                  <Text
                    style={[styles.segmentChipText, { color: selected ? '#FFFFFF' : colors.text }]}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.bioHeaderRow}>
            <Text style={[styles.fieldLabel, { color: colors.text, marginBottom: 0 }]}>
              About Me
            </Text>
            <Text style={[styles.charCount, { color: colors.textSecondary }]}>
              {bio.length}/{MAX_BIO_LENGTH}
            </Text>
          </View>
          <TextInput
            value={bio}
            onChangeText={text => setBio(text.slice(0, MAX_BIO_LENGTH))}
            placeholder="Write a warm introduction about yourself, your values, and what you look for..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[
              styles.bioInput,
              {
                backgroundColor: fieldBg,
                borderColor: cardBorder,
                color: colors.text,
              },
            ]}
          />
        </View>

        {/* Personal & Cultural Details */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="id-card-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Personal & Background</Text>
          </View>

          <CustomDatePickerField
            label="Date of Birth"
            value={dateOfBirth}
            onSelect={setDateOfBirth}
            placeholder="Select date of birth"
          />

          <CustomSelectField
            label="Height"
            value={height}
            options={HEIGHT_OPTIONS}
            onSelect={setHeight}
            placeholder="Select height"
          />

          <CustomSelectField
            label="Marital Status"
            value={maritalStatus}
            options={MARITAL_OPTIONS}
            onSelect={setMaritalStatus}
            placeholder="Select marital status"
          />

          <CustomSelectField
            label="Religion"
            value={religion}
            options={MARATHI_RELIGION_OPTIONS}
            onSelect={setReligion}
            placeholder="Select religion"
          />

          <CustomSelectField
            label="Caste / Community"
            value={caste}
            options={MARATHI_CASTE_OPTIONS}
            onSelect={setCaste}
            placeholder="Select Marathi caste / samaj"
          />

          <CustomTextInput
            label="Sub-Caste (Optional)"
            value={subCaste}
            onChangeText={setSubCaste}
            placeholder="e.g., 96 Kuli, Deshastha, Chitpavan"
          />

          <CustomSelectField
            label="Mother Tongue"
            value={motherTongue}
            options={MARATHI_MOTHER_TONGUE_OPTIONS}
            onSelect={setMotherTongue}
            placeholder="Select language"
          />

          <CustomSelectField
            label="Diet"
            value={diet}
            options={DIET_OPTIONS}
            onSelect={setDiet}
            placeholder="Select dietary habit"
          />

          <CustomTextInput
            label="Current City"
            value={currentCity}
            onChangeText={setCurrentCity}
            placeholder="e.g., Pune, Maharashtra"
          />

          <CustomSelectField
            label="Native District (Mul Gaon)"
            value={nativeDistrict}
            options={MAHARASHTRA_DISTRICTS}
            onSelect={setNativeDistrict}
            placeholder="Select native district"
          />

          <CustomTextInput
            label="Hometown / Taluka"
            value={hometown}
            onChangeText={setHometown}
            placeholder="e.g., Satara, Maharashtra"
          />
        </View>

        {/* Education & Career */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="briefcase-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Education & Career</Text>
          </View>

          <CustomSelectField
            label="Highest Degree"
            value={highestDegree}
            options={DEGREE_OPTIONS}
            onSelect={setHighestDegree}
            placeholder="Select qualification"
          />

          <CustomTextInput
            label="College / University"
            value={college}
            onChangeText={setCollege}
            placeholder="e.g., COEP Technological University"
          />

          <CustomSelectField
            label="Occupation / Role"
            value={occupation}
            options={OCCUPATION_OPTIONS}
            onSelect={setOccupation}
            placeholder="Select profession"
          />

          <CustomSelectField
            label="Employed In"
            value={employedIn}
            options={EMPLOYED_IN_OPTIONS}
            onSelect={setEmployedIn}
            placeholder="Select sector"
          />

          <CustomSelectField
            label="Annual Income"
            value={annualIncome}
            options={INCOME_OPTIONS}
            onSelect={setAnnualIncome}
            placeholder="Select income range"
          />

          <CustomTextInput
            label="Work Location"
            value={workLocation}
            onChangeText={setWorkLocation}
            placeholder="e.g., Bangalore"
          />
        </View>

        {/* Hobbies & Interests */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="sparkles-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Hobbies & Interests ({interests.length}/10)
            </Text>
          </View>

          <View style={styles.interestsWrap}>
            {INTEREST_OPTIONS.map(tag => {
              const selected = interests.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleInterest(tag)}
                  style={[
                    styles.interestChip,
                    {
                      backgroundColor: selected ? '#FD4C82' : fieldBg,
                      borderColor: selected ? '#FD4C82' : cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.interestChipText, { color: selected ? '#FFFFFF' : colors.text }]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Family Background */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="people-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Family Details</Text>
          </View>

          <CustomSelectField
            label="Family Type"
            value={familyType}
            options={FAMILY_TYPE_OPTIONS}
            onSelect={setFamilyType}
          />

          <CustomSelectField
            label="Family Values"
            value={familyValues}
            options={FAMILY_VALUES_OPTIONS}
            onSelect={setFamilyValues}
          />

          <CustomTextInput
            label="Father's Occupation"
            value={fatherOccupation}
            onChangeText={setFatherOccupation}
            placeholder="e.g., Retired Bank Manager"
          />

          <CustomTextInput
            label="Mother's Occupation"
            value={motherOccupation}
            onChangeText={setMotherOccupation}
            placeholder="e.g., Homemaker / Teacher"
          />

          <CustomTextInput
            label="Siblings"
            value={siblings}
            onChangeText={setSiblings}
            placeholder="e.g., 1 Younger Sister (Married)"
          />

          <CustomTextInput
            label="Kuldaiwat (Family Deity)"
            value={kuldaiwat}
            onChangeText={setKuldaiwat}
            placeholder="e.g., Khandoba (Jejuri), Tuljabhavani"
          />

          <CustomTextInput
            label="Mama's Surname (Ajol)"
            value={mamaSurname}
            onChangeText={setMamaSurname}
            placeholder="e.g., Patil, Deshpande"
          />
        </View>

        {/* Patrika & Horoscope Details */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="moon-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Patrika & Horoscope Details
            </Text>
          </View>

          <CustomTextInput
            label="Gotra"
            value={gotra}
            onChangeText={setGotra}
            placeholder="e.g., Kashyap, Vasishtha, Bharadwaj"
          />

          <CustomTextInput
            label="Devak"
            value={devak}
            onChangeText={setDevak}
            placeholder="e.g., Suryaphul, Audumbar, Panchpalvi"
          />

          <CustomSelectField
            label="Rashi (Moon Sign)"
            value={rashi}
            options={RASHI_OPTIONS}
            onSelect={setRashi}
            placeholder="Select Rashi"
          />

          <CustomSelectField
            label="Nakshatra"
            value={nakshatra}
            options={NAKSHATRA_OPTIONS}
            onSelect={setNakshatra}
            placeholder="Select Nakshatra"
          />

          <CustomSelectField
            label="Nadi"
            value={nadi}
            options={NADI_OPTIONS}
            onSelect={setNadi}
            placeholder="Select Nadi"
          />

          <CustomSelectField
            label="Gan"
            value={gan}
            options={GAN_OPTIONS}
            onSelect={setGan}
            placeholder="Select Gan"
          />

          <CustomSelectField
            label="Manglik Status"
            value={manglikStatus}
            options={MANGLIK_STATUS_OPTIONS}
            onSelect={setManglikStatus}
            placeholder="Select Manglik status"
          />

          <CustomTextInput
            label="Birth Time"
            value={birthTime}
            onChangeText={setBirthTime}
            placeholder="e.g., 07:35 AM"
          />

          <CustomTextInput
            label="Birth Place"
            value={birthPlace}
            onChangeText={setBirthPlace}
            placeholder="e.g., Pune, Maharashtra"
          />
        </View>

        {/* Partner Preferences */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="heart-half-outline" size={18} color="#FD4C82" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Partner Preferences</Text>
          </View>

          <View style={styles.ageRow}>
            <View style={styles.ageField}>
              <CustomTextInput
                label="Min Age"
                value={prefMinAge}
                onChangeText={setPrefMinAge}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
            <View style={styles.ageField}>
              <CustomTextInput
                label="Max Age"
                value={prefMaxAge}
                onChangeText={setPrefMaxAge}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          </View>

          <CustomTextInput
            label="Preferred Height Range"
            value={prefHeight}
            onChangeText={setPrefHeight}
            placeholder={'e.g., 5\' 2" - 5\' 8"'}
          />

          <CustomTextInput
            label="Preferred Education"
            value={prefEducation}
            onChangeText={setPrefEducation}
            placeholder="e.g., Graduate / Post-Graduate"
          />

          <CustomTextInput
            label="Preferred Diet"
            value={prefDiet}
            onChangeText={setPrefDiet}
            placeholder="e.g., Vegetarian / Eggetarian"
          />

          <CustomTextInput
            label="Preferred Cities (comma separated)"
            value={prefCities}
            onChangeText={setPrefCities}
            placeholder="e.g., Pune, Mumbai, Bangalore"
          />
        </View>
      </ScreenWrapper>

      {/* Sticky Save Footer */}
      <View
        style={[
          styles.stickyFooter,
          {
            paddingBottom: Math.max(insets.bottom, 14),
            backgroundColor: isDark ? 'rgba(20, 19, 24, 0.96)' : 'rgba(255, 255, 255, 0.96)',
            borderTopColor: cardBorder,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          style={[
            styles.cancelFooterBtn,
            { backgroundColor: isDark ? '#23222A' : '#F3F4F6', borderColor: cardBorder },
          ]}
        >
          <Text style={[styles.cancelFooterText, { color: colors.text }]}>Cancel</Text>
        </Pressable>

        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={({ pressed }) => [
            styles.saveFooterBtn,
            { opacity: pressed || isSaving ? 0.85 : 1 },
          ]}
        >
          {isSaving ? (
            <InlineButtonSkeleton tone="onPrimary" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.saveFooterText}>Save Changes</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerSaveBtn: {
    minWidth: 58,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  headerSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FD4C82',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarWrap: {
    position: 'relative',
    width: 82,
    height: 82,
    borderRadius: 41,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FD4C82',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoMeta: {
    flex: 1,
  },
  photoHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  photoHint: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  changePhotoBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  changePhotoText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 4,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  segmentChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  segmentChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  bioHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  charCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  bioInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 104,
    fontSize: 14,
    lineHeight: 20,
  },
  interestsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  interestChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  ageRow: {
    flexDirection: 'row',
    gap: 12,
  },
  ageField: {
    flex: 1,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: 'row',
    gap: 12,
  },
  cancelFooterBtn: {
    flex: 0.9,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFooterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveFooterBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveFooterText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
