import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing } from '../utils/theme';

/**
 * Reusable Badge Component
 * Props:
 * - text: string
 * - variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
 * - style: ViewStyle
 */
export default function Badge({ text, label, variant = 'neutral', style }) {
  const displayText = text ?? label ?? '';
  const getBadgeColors = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successLight, text: colors.success, border: '#BBF7D0' };
      case 'warning':
        return { bg: colors.warningLight, text: colors.warning, border: '#FDE68A' };
      case 'danger':
        return { bg: colors.dangerLight, text: colors.danger, border: '#FECACA' };
      case 'info':
        return { bg: colors.secondaryLight, text: colors.secondary, border: '#BAE6FD' };
      case 'neutral':
      default:
        return { bg: colors.surface, text: colors.textSecondary, border: colors.border };
    }
  };

  const { bg, text: textColor, border } = getBadgeColors();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: bg, borderColor: border },
        style,
      ]}
    >
      <Text style={[styles.text, { color: textColor }]} numberOfLines={1}>
        {displayText}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
