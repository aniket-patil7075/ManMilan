import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface FilterChipOption {
  id: string;
  label: string;
  iconName?: keyof typeof Ionicons.glyphMap;
}

export interface QuickFilterChipsProps {
  options: FilterChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export const QuickFilterChips: React.FC<QuickFilterChipsProps> = ({
  options,
  selectedId,
  onSelect,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {options.map(option => {
          const isSelected = option.id === selectedId;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.chip,
                isSelected
                  ? styles.chipSelected
                  : [
                      styles.chipUnselected,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isDark ? colors.borderSubtle : '#E5E7EB',
                      },
                    ],
              ]}
            >
              {option.iconName ? (
                <Ionicons
                  name={option.iconName}
                  size={15}
                  color={isSelected ? '#FFFFFF' : isDark ? colors.textSecondary : '#6B7280'}
                  style={styles.chipIcon}
                />
              ) : null}
              <Text
                style={[
                  styles.chipText,
                  {
                    color: isSelected ? '#FFFFFF' : colors.text,
                    fontWeight: isSelected ? '600' : '500',
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  scrollContent: {
    paddingRight: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
  },
  chipUnselected: {},
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    fontSize: 13,
  },
});
