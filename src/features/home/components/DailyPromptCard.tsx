import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface PromptOption {
  id: string;
  text: string;
}

export interface DailyPromptCardProps {
  question?: string;
  options?: PromptOption[];
  onAnswerSelected?: (optionId: string) => void;
}

const DEFAULT_OPTIONS: PromptOption[] = [
  { id: '1', text: '🏖️ Road trips & exploring' },
  { id: '2', text: '☕ Cozy home & cooking' },
  { id: '3', text: '🌿 Quiet walks & books' },
];

export const DailyPromptCard: React.FC<DailyPromptCardProps> = ({
  question = 'What is your vision of an ideal weekend with your partner?',
  options = DEFAULT_OPTIONS,
  onAnswerSelected,
}) => {
  const { colors, isDark } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = (id: string, text: string) => {
    setSelectedId(id);
    onAnswerSelected?.(id);
    Alert.alert(
      'Compatibility Updated! ✨',
      `You selected "${text}". We've found 3 new partners who share your weekend vibe!`,
      [{ text: 'Awesome!', style: 'default' }]
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? colors.surface : '#FFF1F5',
          borderColor: isDark ? colors.borderSubtle : '#FCE7F3',
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.badge}>
          <Ionicons name="sparkles" size={14} color="#FD4C82" />
          <Text style={styles.badgeText}>Daily Compatibility</Text>
        </View>
        <Text style={[styles.badgeSub, { color: colors.textSecondary }]}>Question of the day</Text>
      </View>

      <Text style={[styles.questionText, { color: colors.text }]}>{question}</Text>

      <View style={styles.optionsContainer}>
        {options.map(option => {
          const isSelected = selectedId === option.id;
          return (
            <Pressable
              key={option.id}
              onPress={() => handleSelect(option.id, option.text)}
              accessibilityRole="button"
              accessibilityLabel={option.text}
              style={[
                styles.optionButton,
                {
                  backgroundColor: isSelected ? '#FD4C82' : isDark ? colors.background : '#FFFFFF',
                  borderColor: isSelected ? '#FD4C82' : isDark ? colors.borderSubtle : '#F3F4F6',
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  {
                    color: isSelected ? '#FFFFFF' : colors.text,
                    fontWeight: isSelected ? '600' : '400',
                  },
                ]}
              >
                {option.text}
              </Text>
              {isSelected ? <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 14,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FD4C82',
    letterSpacing: 0.2,
  },
  badgeSub: {
    fontSize: 11,
    fontWeight: '400',
  },
  questionText: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 14,
  },
  optionsContainer: {
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 13,
  },
});
