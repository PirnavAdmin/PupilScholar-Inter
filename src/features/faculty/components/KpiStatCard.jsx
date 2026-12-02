import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function KpiStatCard({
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
        <View style={[styles.iconWrap, { backgroundColor: color + '1A' }]}>
          <Ionicons name={icon} size={20} color={color} />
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
  card: {
    width: '48.2%',
    marginVertical: spacing.xs,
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
