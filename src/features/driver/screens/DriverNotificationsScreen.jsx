import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function DriverNotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await driverApi.getNotifications();
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to load notifications.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await driverApi.markAllNotificationsRead();
      await loadNotifications();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.title}>Driver Alerts</Text>
            <Button
              title="Mark All Read"
              variant="outline"
              size="sm"
              onPress={handleMarkAllRead}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Card
            style={[styles.card, !item.isRead && styles.unreadCard]}
            padding={spacing.md}
          >
            <View style={styles.topRow}>
              <Badge
                text={item.isRead ? 'Read' : 'New'}
                variant={item.isRead ? 'neutral' : 'success'}
              />
              <Text style={styles.timeText}>{item.time}</Text>
            </View>
            <Text style={styles.notifTitle}>{item.title}</Text>
            <Text style={styles.notifMsg}>{item.message}</Text>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    fontSize: 16,
  },
  card: {
    marginBottom: spacing.xs + 2,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timeText: {
    ...typography.caption,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  notifMsg: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
  },
});
