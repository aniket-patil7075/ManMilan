import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

export interface CustomSelectFieldProps {
  label?: string;
  placeholder?: string;
  value?: string;
  options: string[];
  onSelect: (option: string) => void;
  error?: string;
  leftIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  required?: boolean;
  searchable?: boolean;
}

export const CustomSelectField: React.FC<CustomSelectFieldProps> = ({
  label,
  placeholder = 'Select',
  value,
  options,
  onSelect,
  error,
  leftIcon,
  containerStyle,
  required,
  searchable,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark, spacing, borderRadius, typography } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const hasValue = Boolean(value);
  const showSearch = searchable ?? options.length > 5;

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return options;
    return options.filter(opt => opt.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const handleOpenModal = () => {
    setSearchQuery('');
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSearchQuery('');
  };

  const handleSelectOption = (option: string) => {
    onSelect(option);
    handleCloseModal();
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <View style={[styles.labelRow, { marginBottom: spacing.xs + 2 }]}>
          <Text
            style={[
              typography.subtitle2,
              { color: isDark ? colors.textSecondary : '#374151', fontWeight: '500' },
            ]}
          >
            {label}
          </Text>
          {required ? <Text style={{ color: colors.error, marginLeft: 2 }}>*</Text> : null}
        </View>
      ) : null}

      <Pressable
        onPress={handleOpenModal}
        accessibilityRole="combobox"
        accessibilityLabel={label ? `${label}, ${hasValue ? value : placeholder}` : placeholder}
        style={[
          styles.fieldContainer,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : isDark ? colors.border : '#D1D5DB',
            borderRadius: borderRadius.md + 2, // 14px
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <View style={styles.valueRow}>
          {leftIcon ? <View style={{ marginRight: spacing.sm }}>{leftIcon}</View> : null}
          <Text
            style={[
              styles.valueText,
              {
                color: hasValue ? colors.text : colors.textMuted,
              },
            ]}
            numberOfLines={1}
          >
            {hasValue ? value : placeholder}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.error, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}

      {/* Bottom Sheet Selection Modal */}
      <Modal
        transparent
        animationType="slide"
        visible={modalVisible}
        onRequestClose={handleCloseModal}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <Pressable
            style={[styles.backdrop, { backgroundColor: colors.backdrop }]}
            onPress={handleCloseModal}
            accessibilityLabel="Close options sheet"
          />

          <View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: isDark ? '#16151A' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            {/* Grab Handle */}
            <View style={styles.handleWrapper}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#D1D5DB' },
                ]}
              />
            </View>

            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {label ? `Select ${label}` : 'Select Option'}
              </Text>
              <Pressable
                onPress={handleCloseModal}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close picker"
                style={[styles.closeBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </Pressable>
            </View>

            {/* Optional Search Input */}
            {showSearch ? (
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: isDark ? '#1F1E24' : '#F3F4F6',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                  },
                ]}
              >
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={`Search ${label ? label.toLowerCase() : 'options'}...`}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {searchQuery ? (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Options List */}
            <View style={styles.modalListContainer}>
              <FlatList
                data={filteredOptions}
                keyExtractor={item => item}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.emptySearch}>
                    <Text style={[styles.emptySearchText, { color: colors.textSecondary }]}>
                      No matching options found
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isSelected = item === value;
                  return (
                    <Pressable
                      onPress={() => handleSelectOption(item)}
                      style={({ pressed }) => [
                        styles.optionRow,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(253, 76, 130, 0.16)'
                              : '#FFF1F5'
                            : pressed
                              ? colors.ripple
                              : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: isSelected ? '#FD4C82' : colors.text,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {item}
                      </Text>
                      {isSelected ? (
                        <View style={styles.selectedCheck}>
                          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </Pressable>
                  );
                }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    minHeight: 52,
  },
  valueRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  valueText: {
    fontSize: 15,
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '72%',
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 20,
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4.5,
    borderRadius: 2.5,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 6,
  },
  modalListContainer: {
    maxHeight: 340,
    width: '100%',
  },
  emptySearch: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptySearchText: {
    fontSize: 14,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginVertical: 2,
  },
  optionText: {
    fontSize: 15,
  },
  selectedCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
