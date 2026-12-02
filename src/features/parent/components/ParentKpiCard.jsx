import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentKpiCard({
  title,
  value,
  subtitle,
  icon = 'stats-chart-outline',
  color = colors.primary,
  onPress,
}) {
  return (
    <Card style={styles.card} padding={spacing.md} onPress={onPress}>
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: color + '1A' }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <Text style={[styles.value, { color }]} numberOfLines={1}>
          {value}
        </Text>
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
  card: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
    marginLeft: spacing.xs,
    flexShrink: 1,
  },
  title: {
    ...typography.subtitle,
    fontSize: 13.5,
    color: colors.text,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
