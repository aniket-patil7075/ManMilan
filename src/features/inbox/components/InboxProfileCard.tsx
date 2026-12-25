import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { InboxProfile } from '../types';

export interface InboxProfileCardProps {
  profile: InboxProfile;
  onSendMessage?: () => void;
  onCallPress?: () => void;
  onMorePress?: () => void;
  onPress?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
}

export const InboxProfileCard: React.FC<InboxProfileCardProps> = ({
  profile,
  onSendMessage,
  onCallPress,
  onMorePress,
  onPress,
  onAccept,
  onDecline,
}) => {
  const { colors } = useTheme();
  const { name, profession, age, height, income, location, languages, imageSource, status } =
    profile;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Profile of ${name}`}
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
          {status === 'accepted' ? (
            <>
              {/* Send Message Button */}
              <Pressable
                onPress={onSendMessage}
                accessibilityRole="button"
                accessibilityLabel={`Send message to ${name}`}
                style={({ pressed }) => [styles.sendMessageButton, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Ionicons name="chatbubble" size={15} color="#FFFFFF" />
                <Text style={styles.sendMessageText}>Send Message</Text>
              </Pressable>

              {/* Call Button */}
              <Pressable
                onPress={onCallPress}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Call ${name}`}
                style={({ pressed }) => [
                  styles.callButton,
                  { backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons name="call-outline" size={18} color="#FD4C82" />
              </Pressable>
            </>
          ) : status === 'received' ? (
            <>
              <Pressable
                onPress={onAccept}
                accessibilityRole="button"
                accessibilityLabel={`Accept request from ${name}`}
                style={({ pressed }) => [styles.acceptButton, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>Accept</Text>
              </Pressable>

              <Pressable
                onPress={onDecline}
                accessibilityRole="button"
                accessibilityLabel={`Decline request from ${name}`}
                style={({ pressed }) => [styles.declineButton, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Ionicons name="close" size={16} color="#6B7280" />
                <Text style={styles.declineBtnText}>Decline</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.sentStatusBadge}>
              <Ionicons name="checkmark-done" size={15} color="#FD4C82" />
              <Text style={styles.sentStatusText}>Interest Sent</Text>
            </View>
          )}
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
  sendMessageButton: {
    flex: 1,
    height: 36,
    backgroundColor: '#FD4C82',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  sendMessageText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  acceptButton: {
    flex: 1,
    height: 36,
    backgroundColor: '#FD4C82',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  declineButton: {
    flex: 1,
    height: 36,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginLeft: 10,
  },
  declineBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    marginLeft: 6,
  },
  sentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  sentStatusText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#FD4C82',
    marginLeft: 6,
  },
});
