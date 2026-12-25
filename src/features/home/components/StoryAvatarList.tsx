import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { LOGGED_IN_USER_PHOTO } from '@/constants';

export interface StoryUser {
  id: string;
  name: string;
  avatar: ImageSource | string;
  isOnline?: boolean;
  hasNewStory?: boolean;
}

export interface StoryAvatarListProps {
  stories: StoryUser[];
  onSelectStory: (userId: string) => void;
  onAddStory?: () => void;
}

export const StoryAvatarList: React.FC<StoryAvatarListProps> = ({
  stories,
  onSelectStory,
  onAddStory,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Your Story item */}
        <Pressable
          onPress={onAddStory}
          accessibilityRole="button"
          accessibilityLabel="Add to your story"
          style={styles.storyItem}
        >
          <View style={styles.avatarWrapper}>
            <Image
              source={{ uri: LOGGED_IN_USER_PHOTO }}
              style={styles.avatar}
              contentFit="cover"
            />
            <View style={[styles.plusBadge, { borderColor: colors.surface }]}>
              <Ionicons name="add" size={14} color="#FFFFFF" />
            </View>
          </View>
          <Text style={[styles.nameText, { color: colors.textSecondary }]} numberOfLines={1}>
            Your Story
          </Text>
        </Pressable>

        {/* Other Users' Stories */}
        {stories.map(user => (
          <Pressable
            key={user.id}
            onPress={() => onSelectStory(user.id)}
            accessibilityRole="button"
            accessibilityLabel={`View ${user.name}'s story`}
            style={styles.storyItem}
          >
            <View
              style={[
                styles.storyRing,
                user.hasNewStory ? styles.activeRing : styles.inactiveRing,
                {
                  borderColor: user.hasNewStory
                    ? '#FD4C82'
                    : isDark
                      ? colors.borderSubtle
                      : '#E5E7EB',
                },
              ]}
            >
              <Image
                source={typeof user.avatar === 'string' ? { uri: user.avatar } : user.avatar}
                style={styles.avatarInner}
                contentFit="cover"
              />
              {user.isOnline ? (
                <View style={[styles.onlineBadge, { borderColor: colors.surface }]} />
              ) : null}
            </View>
            <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
              {user.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
  },
  scrollContent: {
    paddingRight: 16,
    gap: 16,
  },
  storyItem: {
    alignItems: 'center',
    width: 62,
  },
  avatarWrapper: {
    position: 'relative',
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  plusBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FD4C82',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  storyRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeRing: {},
  inactiveRing: {},
  avatarInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
  },
  nameText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});
