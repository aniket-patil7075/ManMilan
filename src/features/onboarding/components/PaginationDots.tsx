import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

export interface PaginationDotsProps {
  total?: number;
  activeIndex?: number;
  style?: ViewStyle;
}

export const PaginationDots: React.FC<PaginationDotsProps> = ({
  total = 3,
  activeIndex = 0,
  style,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index === activeIndex;
        return (
          <View
            key={`dot-${index}`}
            style={[
              styles.dot,
              isActive
                ? styles.activeDot
                : {
                    width: 7,
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#E2E8F0',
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
  activeDot: {
    width: 24,
    backgroundColor: '#FD4C82',
  },
});
