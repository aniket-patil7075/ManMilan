import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

export interface StepIndicatorDotsProps {
  total?: number;
  currentStep?: number;
  style?: ViewStyle;
}

export const StepIndicatorDots: React.FC<StepIndicatorDotsProps> = ({
  total = 4,
  currentStep = 0,
  style,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;
        return (
          <View
            key={`step-dot-${index}`}
            style={[
              styles.dot,
              {
                width: isActive ? 26 : 8,
                backgroundColor: isActive
                  ? '#FD4C82'
                  : isCompleted
                    ? 'rgba(253, 76, 130, 0.45)'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.16)'
                      : '#E4E2EA',
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
});
