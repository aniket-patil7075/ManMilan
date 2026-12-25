import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface CustomTextInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputContainerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  labelStyle?: StyleProp<TextStyle>;
  required?: boolean;
  showPasswordToggle?: boolean;
}

export const CustomTextInput = React.forwardRef<TextInputInstance, CustomTextInputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      containerStyle,
      inputContainerStyle,
      inputStyle,
      labelStyle,
      required,
      secureTextEntry,
      showPasswordToggle = true,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) => {
    const { colors, isDark, spacing, borderRadius, typography } = useTheme();
    const [isFocused, setIsFocused] = useState(false);
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const isSecure = secureTextEntry && !isPasswordVisible;

    const borderColor = error
      ? colors.error
      : isFocused
        ? colors.primary
        : isDark
          ? colors.border
          : '#D1D5DB';

    return (
      <View style={[styles.wrapper, containerStyle]}>
        {label ? (
          <View style={[styles.labelRow, { marginBottom: spacing.xs + 2 }]}>
            <Text
              style={[
                typography.subtitle2,
                { color: isDark ? colors.textSecondary : '#374151', fontWeight: '500' },
                labelStyle,
              ]}
            >
              {label}
            </Text>
            {required ? <Text style={{ color: colors.error, marginLeft: 2 }}>*</Text> : null}
          </View>
        ) : null}

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.surface,
              borderColor,
              borderRadius: borderRadius.md + 2, // 14px
              paddingHorizontal: spacing.md,
            },
            inputContainerStyle,
          ]}
        >
          {leftIcon ? <View style={{ marginRight: spacing.sm }}>{leftIcon}</View> : null}

          <TextInput
            ref={ref}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, typography.body1, { color: colors.text }, inputStyle]}
            secureTextEntry={isSecure}
            onFocus={e => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={e => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            {...rest}
          />

          {secureTextEntry && showPasswordToggle ? (
            <Pressable
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
              style={{ marginLeft: spacing.sm }}
            >
              <Ionicons
                name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.textSecondary}
              />
            </Pressable>
          ) : rightIcon ? (
            <View style={{ marginLeft: spacing.sm }}>{rightIcon}</View>
          ) : null}
        </View>

        {error ? (
          <Text style={[typography.caption, { color: colors.error, marginTop: spacing.xs }]}>
            {error}
          </Text>
        ) : helperText ? (
          <Text
            style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.xs }]}
          >
            {helperText}
          </Text>
        ) : null}
      </View>
    );
  }
);

CustomTextInput.displayName = 'CustomTextInput';

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 52,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 0,
    fontSize: 15,
  },
});
