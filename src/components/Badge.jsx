import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, typography, spacing } from '../utils/theme';

/**
 * Reusable Badge Component
 * Props:
 * - text: string
 * - variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
 * - style: ViewStyle
 */
export default function Badge({ text, variant = 'neutral', style }) {
  const getBadgeColors = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successLight, text: colors.success };
      case 'warning':
        return { bg: colors.warningLight, text: colors.warning };
      case 'danger':
        return { bg: colors.dangerLight, text: colors.danger };
      case 'info':
        return { bg: colors.secondaryLight, text: colors.secondary };
      case 'neutral':
      default:
        return { bg: colors.surface, text: colors.textSecondary };
    }
  };

  const { bg, text: textColor } = getBadgeColors();

  return (
    <View style={[styles.container, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: textColor }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
