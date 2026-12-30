import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

export interface CustomDatePickerFieldProps {
  label?: string;
  placeholder?: string;
  value?: string;
  onSelect: (formattedDate: string) => void;
  error?: string;
  leftIcon?: React.ReactNode;
  rightBadge?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  required?: boolean;
  minAgeYears?: number;
  maxAgeYears?: number;
}

type PickerMode = 'calendar' | 'month' | 'year';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseDobString(dob?: string): Date | null {
  if (!dob || dob.length !== 10) return null;
  const parts = dob.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year) || year < 1940) return null;
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) return null;
  return dt;
}

function formatDob(year: number, monthIndex: number, day: number): string {
  const dd = String(day).padStart(2, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  return `${dd}/${mm}/${year}`;
}

export const CustomDatePickerField: React.FC<CustomDatePickerFieldProps> = ({
  label,
  placeholder = 'Select date of birth',
  value,
  onSelect,
  error,
  leftIcon,
  rightBadge,
  containerStyle,
  required,
  minAgeYears = 18,
  maxAgeYears = 75,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark, spacing, borderRadius, typography } = useTheme();

  const today = useMemo(() => new Date(), []);
  const maxAllowedDate = useMemo(
    () => new Date(today.getFullYear() - minAgeYears, today.getMonth(), today.getDate()),
    [today, minAgeYears]
  );
  const minYear = today.getFullYear() - maxAgeYears;
  const maxYear = maxAllowedDate.getFullYear();

  const parsedValue = useMemo(() => parseDobString(value), [value]);

  const [modalVisible, setModalVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>('calendar');
  const [viewYear, setViewYear] = useState(() =>
    parsedValue ? parsedValue.getFullYear() : Math.min(maxYear, today.getFullYear() - 25)
  );
  const [viewMonth, setViewMonth] = useState(() => (parsedValue ? parsedValue.getMonth() : 0));

  const yearsList = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { key: string; day: number | null; disabled: boolean }[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `empty-start-${i}`, day: null, disabled: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const candidate = new Date(viewYear, viewMonth, d);
      const isTooYoung = candidate.getTime() > maxAllowedDate.getTime();
      cells.push({
        key: `day-${d}`,
        day: d,
        disabled: isTooYoung,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `empty-end-${cells.length}`, day: null, disabled: true });
    }
    return cells;
  }, [viewYear, viewMonth, maxAllowedDate]);

  const handleOpen = () => {
    const initialDate = parsedValue;
    setViewYear(
      initialDate ? initialDate.getFullYear() : Math.min(maxYear, today.getFullYear() - 25)
    );
    setViewMonth(initialDate ? initialDate.getMonth() : 0);
    setPickerMode('calendar');
    setModalVisible(true);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > minYear) {
        setViewYear(prev => prev - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < maxYear) {
        setViewYear(prev => prev + 1);
        setViewMonth(0);
      }
    } else {
      const nextMonthStart = new Date(viewYear, viewMonth + 1, 1);
      if (nextMonthStart.getTime() <= maxAllowedDate.getTime()) {
        setViewMonth(prev => prev + 1);
      }
    }
  };

  const handlePickDay = (day: number) => {
    onSelect(formatDob(viewYear, viewMonth, day));
    setModalVisible(false);
  };

  const hasValue = Boolean(value);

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
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}, ${hasValue ? value : placeholder}` : placeholder}
        style={[
          styles.fieldContainer,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : isDark ? colors.border : '#D1D5DB',
            borderRadius: borderRadius.md + 2,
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

        <View style={styles.rightWrap}>
          {rightBadge}
          <Ionicons name="calendar-outline" size={18} color="#FD4C82" />
        </View>
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.error, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}

      <Modal
        transparent
        animationType="slide"
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={[styles.backdrop, { backgroundColor: colors.backdrop }]}
            onPress={() => setModalVisible(false)}
            accessibilityLabel="Close calendar"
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
            <View style={styles.handleWrapper}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#D1D5DB' },
                ]}
              />
            </View>

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  Select Date of Birth
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.textSecondary }]}>
                  Minimum age required: {minAgeYears} years
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                hitSlop={8}
                style={[styles.closeBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </Pressable>
            </View>

            {/* Month / Year Navigation Controls */}
            <View style={styles.navBar}>
              <Pressable
                onPress={handlePrevMonth}
                style={[styles.navArrowBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
                accessibilityLabel="Previous month"
              >
                <Ionicons name="chevron-back" size={18} color={colors.text} />
              </Pressable>

              <View style={styles.navPills}>
                <Pressable
                  onPress={() => setPickerMode(prev => (prev === 'month' ? 'calendar' : 'month'))}
                  style={[
                    styles.navSelectorPill,
                    {
                      backgroundColor:
                        pickerMode === 'month'
                          ? 'rgba(253, 76, 130, 0.16)'
                          : isDark
                            ? '#23222A'
                            : '#F3F4F6',
                      borderColor: pickerMode === 'month' ? '#FD4C82' : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.navSelectorText,
                      { color: pickerMode === 'month' ? '#FD4C82' : colors.text },
                    ]}
                  >
                    {MONTH_NAMES[viewMonth]}
                  </Text>
                  <Ionicons
                    name={pickerMode === 'month' ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={pickerMode === 'month' ? '#FD4C82' : colors.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setPickerMode(prev => (prev === 'year' ? 'calendar' : 'year'))}
                  style={[
                    styles.navSelectorPill,
                    {
                      backgroundColor:
                        pickerMode === 'year'
                          ? 'rgba(253, 76, 130, 0.16)'
                          : isDark
                            ? '#23222A'
                            : '#F3F4F6',
                      borderColor: pickerMode === 'year' ? '#FD4C82' : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.navSelectorText,
                      { color: pickerMode === 'year' ? '#FD4C82' : colors.text },
                    ]}
                  >
                    {viewYear}
                  </Text>
                  <Ionicons
                    name={pickerMode === 'year' ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={pickerMode === 'year' ? '#FD4C82' : colors.textSecondary}
                  />
                </Pressable>
              </View>

              <Pressable
                onPress={handleNextMonth}
                style={[styles.navArrowBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
                accessibilityLabel="Next month"
              >
                <Ionicons name="chevron-forward" size={18} color={colors.text} />
              </Pressable>
            </View>

            {/* Body View: Year Grid | Month Grid | Day Calendar */}
            {pickerMode === 'year' ? (
              <FlatList
                data={yearsList}
                keyExtractor={y => String(y)}
                numColumns={4}
                showsVerticalScrollIndicator={false}
                style={styles.yearGridList}
                columnWrapperStyle={styles.gridRowGap}
                renderItem={({ item: year }) => {
                  const isSelected = year === viewYear;
                  return (
                    <Pressable
                      onPress={() => {
                        setViewYear(year);
                        setPickerMode('calendar');
                      }}
                      style={[
                        styles.gridOptionChip,
                        {
                          backgroundColor: isSelected ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.gridOptionText,
                          { color: isSelected ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {year}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            ) : pickerMode === 'month' ? (
              <View style={styles.monthGrid}>
                {SHORT_MONTHS.map((mName, idx) => {
                  const isSelected = idx === viewMonth;
                  return (
                    <Pressable
                      key={mName}
                      onPress={() => {
                        setViewMonth(idx);
                        setPickerMode('calendar');
                      }}
                      style={[
                        styles.monthOptionChip,
                        {
                          backgroundColor: isSelected ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.gridOptionText,
                          { color: isSelected ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {mName}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.calendarWrap}>
                <View style={styles.weekdaysRow}>
                  {WEEKDAYS.map(wd => (
                    <Text key={wd} style={[styles.weekdayLabel, { color: colors.textSecondary }]}>
                      {wd}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarCells.map(cell => {
                    if (cell.day === null) {
                      return <View key={cell.key} style={styles.dayCell} />;
                    }
                    const isSelected =
                      Boolean(parsedValue) &&
                      parsedValue!.getFullYear() === viewYear &&
                      parsedValue!.getMonth() === viewMonth &&
                      parsedValue!.getDate() === cell.day;

                    return (
                      <Pressable
                        key={cell.key}
                        disabled={cell.disabled}
                        onPress={() => handlePickDay(cell.day!)}
                        style={[
                          styles.dayCell,
                          isSelected ? styles.dayCellSelected : undefined,
                          cell.disabled ? { opacity: 0.28 } : undefined,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            { color: isSelected ? '#FFFFFF' : colors.text },
                            isSelected ? { fontWeight: '700' } : undefined,
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>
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
    height: 52,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  rightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 20,
  },
  handleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navSelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  navSelectorText: {
    fontSize: 14,
    fontWeight: '700',
  },
  calendarWrap: {
    paddingBottom: 6,
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  dayCellSelected: {
    backgroundColor: '#FD4C82',
    borderRadius: 20,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
  },
  yearGridList: {
    maxHeight: 270,
  },
  gridRowGap: {
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  gridOptionChip: {
    width: '23%',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    paddingVertical: 8,
  },
  monthOptionChip: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  gridOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
