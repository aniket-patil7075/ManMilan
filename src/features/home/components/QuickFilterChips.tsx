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
  fitRow?: boolean;
}

export const QuickFilterChips: React.FC<QuickFilterChipsProps> = ({
  options,
  selectedId,
  onSelect,
  fitRow = false,
}) => {
  const { colors, isDark } = useTheme();

  const renderChips = () =>
    options.map(option => {
      const isSelected = option.id === selectedId;
      return (
        <Pressable
          key={option.id}
          onPress={() => onSelect(option.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          style={[
            styles.chip,
            fitRow && styles.fitChip,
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
              size={fitRow ? 13 : 15}
              color={isSelected ? '#FFFFFF' : isDark ? colors.textSecondary : '#6B7280'}
              style={fitRow ? styles.fitChipIcon : styles.chipIcon}
            />
          ) : null}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit={fitRow}
            minimumFontScale={0.82}
            style={[
              fitRow ? styles.fitChipText : styles.chipText,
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
    });

  if (fitRow) {
    return <View style={[styles.container, styles.fitRowContainer]}>{renderChips()}</View>;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderChips()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexShrink: 0,
    marginBottom: 12,
  },
  fitRowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scrollContent: {
    alignItems: 'center',
    paddingRight: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  fitChip: {
    flex: 1,
    paddingHorizontal: 6,
  },
  chipSelected: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
  },
  chipUnselected: {},
  chipIcon: {
    marginRight: 6,
  },
  fitChipIcon: {
    marginRight: 4,
  },
  chipText: {
    fontSize: 13,
  },
  fitChipText: {
    fontSize: 12,
    flexShrink: 1,
  },
});
