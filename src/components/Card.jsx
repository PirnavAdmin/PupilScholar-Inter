import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, borderRadius, shadows, spacing } from '../utils/theme';

/**
 * Reusable Card Component
 * Props:
 * - children: ReactNode
 * - style: ViewStyle
 * - onPress: Function (if provided, renders as TouchableOpacity)
 * - variant: 'elevated' | 'outlined' | 'flat'
 * - padding: number (default: spacing.md)
 */
export default function Card({
  children,
  style,
  onPress,
  variant = 'elevated',
  padding = spacing.md,
  ...rest
}) {
  const cardStyles = [
    styles.base,
    { padding },
    variant === 'elevated' && styles.elevated,
    variant === 'outlined' && styles.outlined,
    variant === 'flat' && styles.flat,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={onPress}
        style={cardStyles}
        {...rest}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyles} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    marginVertical: 5,
  },
  elevated: {
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.small,
  },
  outlined: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  flat: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
