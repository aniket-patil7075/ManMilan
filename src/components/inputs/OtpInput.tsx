import React, { useEffect, useRef, useState } from 'react';
import {
  NativeSyntheticEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme';

export interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (otp: string) => void;
  error?: string;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  length = 4,
  value,
  onChange,
  error,
  autoFocus = true,
  style,
}) => {
  const { colors, isDark, borderRadius } = useTheme();
  const inputRefs = useRef<(TextInputInstance | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const digits = Array.from({ length }).map((_, i) => value[i] || '');

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChangeText = (text: string, index: number) => {
    // Handle paste of multiple digits
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length > 1) {
      const newOtp = cleaned.slice(0, length);
      onChange(newOtp);
      const nextFocus = Math.min(newOtp.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      setFocusedIndex(nextFocus);
      return;
    }

    const digit = cleaned.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    const newOtp = newDigits.join('');
    onChange(newOtp);

    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      setFocusedIndex(index + 1);
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<{ key: string }>, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
        inputRefs.current[index - 1]?.focus();
        setFocusedIndex(index - 1);
      }
    }
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.boxesRow}>
        {Array.from({ length }).map((_, index) => {
          const isFocused = focusedIndex === index;
          const digit = digits[index] || '';

          return (
            <Pressable
              key={`otp-box-${index}`}
              onPress={() => {
                inputRefs.current[index]?.focus();
                setFocusedIndex(index);
              }}
              style={[
                styles.box,
                {
                  borderRadius: borderRadius.md + 2, // 14px
                  backgroundColor: isFocused ? colors.surface : isDark ? '#1F1E24' : '#F1F2F6',
                  borderColor: isFocused
                    ? colors.primary
                    : error
                      ? colors.error
                      : isDark
                        ? colors.border
                        : 'transparent',
                  borderWidth: isFocused || error ? 1.5 : 1,
                },
              ]}
            >
              <TextInput
                ref={el => {
                  inputRefs.current[index] = el;
                }}
                value={digit}
                onChangeText={text => handleChangeText(text, index)}
                onKeyPress={e => handleKeyPress(e, index)}
                onFocus={() => setFocusedIndex(index)}
                keyboardType="number-pad"
                maxLength={length}
                selectTextOnFocus
                accessibilityLabel={`Digit ${index + 1} of ${length}`}
                style={[styles.input, { color: colors.text }]}
                caretHidden
              />
            </Pressable>
          );
        })}
      </View>

      {error ? <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 320,
    gap: 14,
  },
  box: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
  },
  errorText: {
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
});
