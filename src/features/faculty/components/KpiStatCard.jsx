import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Cms3DIcon from './Cms3DIcon';
import { colors, spacing, borderRadius } from '../../../utils/theme';

export default function KpiStatCard({
  title,
  value,
  subtitle,
  badge,
  icon = 'stats-chart-outline',
  icon3d,
  color = colors.primary,
  fullWidth = false,
  onPress,
}) {
  return (
    <Card
      style={[styles.card, fullWidth && styles.cardFull]}
      padding={spacing.md - 2}
      onPress={onPress}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: `${color}15` }]}>
          {icon3d ? (
            <Cms3DIcon name={icon3d} size={26} />
          ) : (
            <Ionicons name={icon} size={18} color={color} />
          )}
        </View>
        {badge ? (
          <View style={[styles.badgePill, { backgroundColor: `${color}12`, borderColor: `${color}30` }]}>
            <Text style={[styles.badgeText, { color }]} numberOfLines={1}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.value, { color }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.6%',
    marginVertical: 5,
  },
  cardFull: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 6,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    flexShrink: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
});
