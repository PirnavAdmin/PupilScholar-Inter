import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function KpiStatCard({
  title,
  value,
  subtitle,
  badge,
  icon = 'stats-chart-outline',
  color = colors.primary,
  fullWidth = false,
  onPress,
}) {
  return (
    <Card style={[styles.card, fullWidth && styles.cardFull]} padding={spacing.md} onPress={onPress}>
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: color + '1A' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.rightWrap}>
          {badge ? (
            <View style={[styles.badgePill, { backgroundColor: color + '14' }]}>
              <Text style={[styles.badgeText, { color }]} numberOfLines={1}>
                {badge}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.value, { color }]} numberOfLines={1}>
            {value}
          </Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.2%',
    marginVertical: spacing.xs,
  },
  cardFull: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightWrap: {
    alignItems: 'flex-end',
    flexShrink: 1,
    marginLeft: spacing.xs,
  },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
  },
  title: {
    ...typography.subtitle,
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
});
