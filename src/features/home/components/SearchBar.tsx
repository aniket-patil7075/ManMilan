import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search',
  onClear,
}) => {
  const { colors, borderRadius, isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          borderRadius: borderRadius.md,
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.border : '#D1D5DB',
        },
      ]}
    >
      <Ionicons name="search-outline" size={20} color="#9CA3AF" style={styles.icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        style={[styles.input, { color: colors.text }]}
        returnKeyType="search"
      />
      {value.length > 0 ? (
        <Pressable onPress={onClear || (() => onChangeText(''))} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color="#9CA3AF" />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
});
