import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface MatchListItemProps {
  id: string;
  name: string;
  profession: string;
  age: number;
  height: string;
  income: string;
  location: string;
  languages: string;
  imageSource: ImageSource | number | string;
  isInterestSent?: boolean;
  onSendInterest?: () => void;
  onChatPress?: () => void;
  onMorePress?: () => void;
  onPress?: () => void;
}

export const MatchListItem: React.FC<MatchListItemProps> = ({
  name,
  profession,
  age,
  height,
  income,
  location,
  languages,
  imageSource,
  isInterestSent = false,
  onSendInterest,
  onChatPress,
  onMorePress,
  onPress,
}) => {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Match profile of ${name}`}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: colors.background, opacity: pressed ? 0.95 : 1 },
      ]}
    >
      {/* Profile Photo */}
      <Image source={imageSource} style={styles.image} contentFit="cover" transition={200} />

      {/* Profile Information & Actions */}
      <View style={styles.detailsContainer}>
        {/* Name and Menu Row */}
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Pressable
            onPress={onMorePress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="More options"
            style={styles.moreButton}
          >
            <Ionicons name="ellipsis-vertical" size={18} color="#9CA3AF" />
          </Pressable>
        </View>

        {/* Profession */}
        <Text style={[styles.profession, { color: colors.textSecondary }]} numberOfLines={1}>
          {profession}
        </Text>

        {/* 2x2 Metadata Grid */}
        <View style={styles.metadataGrid}>
          <View style={styles.metadataRow}>
            <Text style={[styles.metaText, styles.leftCol]} numberOfLines={1}>
              {age} Yrs, {height}
            </Text>
            <Text style={[styles.metaText, styles.rightCol]} numberOfLines={1}>
              {income}
            </Text>
          </View>
          <View style={styles.metadataRow}>
            <Text style={[styles.metaText, styles.leftCol]} numberOfLines={1}>
              {location}
            </Text>
            <Text style={[styles.metaText, styles.rightCol]} numberOfLines={1}>
              {languages}
            </Text>
          </View>
        </View>

        {/* Actions Row */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={onSendInterest}
            accessibilityRole="button"
            accessibilityLabel={isInterestSent ? 'Interest sent' : 'Send interest'}
            style={({ pressed }) => [
              styles.sendInterestButton,
              isInterestSent && styles.interestSentButton,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Ionicons
              name={isInterestSent ? 'checkmark' : 'heart'}
              size={15}
              color={isInterestSent ? '#FD4C82' : '#FFFFFF'}
            />
            <Text style={[styles.sendInterestText, isInterestSent && styles.interestSentText]}>
              {isInterestSent ? 'Interest Sent' : 'Send Interest'}
            </Text>
          </Pressable>

          <Pressable
            onPress={onChatPress}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Chat with ${name}`}
            style={({ pressed }) => [
              styles.chatButton,
              { backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="chatbubble-outline" size={18} color="#FD4C82" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  image: {
    width: 112,
    height: 132,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  detailsContainer: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    flex: 1,
  },
  moreButton: {
    padding: 2,
  },
  profession: {
    fontSize: 13,
    marginTop: 2,
    marginBottom: 6,
    fontWeight: '400',
  },
  metadataGrid: {
    marginVertical: 2,
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '400',
  },
  leftCol: {
    flex: 1.1,
  },
  rightCol: {
    flex: 1,
    textAlign: 'left',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  sendInterestButton: {
    flex: 1,
    height: 36,
    backgroundColor: '#FD4C82',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  interestSentButton: {
    backgroundColor: '#FFF1F5',
    borderWidth: 1,
    borderColor: '#FD4C82',
  },
  sendInterestText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  interestSentText: {
    color: '#FD4C82',
  },
  chatButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
});
