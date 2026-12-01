import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverGpsScreen() {
  const [gps, setGps] = useState(null);
  const [autoPing, setAutoPing] = useState(false);
  const [latitude, setLatitude] = useState('17.4948');
  const [longitude, setLongitude] = useState('78.3996');
  const [sending, setSending] = useState(false);

  const loadGps = useCallback(async () => {
    try {
      const res = await driverApi.getCurrentGps();
      setGps(res.data);
      if (res.data?.latitude) setLatitude(String(res.data.latitude));
      if (res.data?.longitude) setLongitude(String(res.data.longitude));
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load GPS status.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGps();
    }, [loadGps])
  );

  const sendPing = useCallback(async () => {
    setSending(true);
    try {
      const latNum = parseFloat(latitude) || 17.4948;
      const lngNum = parseFloat(longitude) || 78.3996;
      const res = await driverApi.sendGpsLocation({
        latitude: Number((latNum + (Math.random() - 0.5) * 0.0005).toFixed(6)),
        longitude: Number((lngNum + (Math.random() - 0.5) * 0.0005).toFixed(6)),
        speedKmh: Math.floor(25 + Math.random() * 20),
      });
      setGps(res.data);
      setLatitude(String(res.data.latitude));
      setLongitude(String(res.data.longitude));
    } catch (err) {
      Alert.alert('GPS Error', err.message);
    } finally {
      setSending(false);
    }
  }, [latitude, longitude]);

  useEffect(() => {
    if (!autoPing) return undefined;
    const timer = setInterval(() => {
      sendPing();
    }, 10000);
    return () => clearInterval(timer);
  }, [autoPing, sendPing]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.statusCard} padding={spacing.lg}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Ionicons
              name="navigate-circle"
              size={28}
              color={autoPing ? colors.success : colors.primary}
            />
            <Text style={styles.cardTitle}>Live Vehicle Telemetry</Text>
          </View>
          <Badge
            text={autoPing || gps?.isBroadcasting ? 'Broadcasting' : 'Standby'}
            variant={autoPing || gps?.isBroadcasting ? 'success' : 'neutral'}
          />
        </View>

        <View style={styles.coordGrid}>
          <View style={styles.coordBox}>
            <Text style={styles.coordLabel}>Latitude</Text>
            <Text style={styles.coordValue}>{gps?.latitude || latitude}</Text>
          </View>
          <View style={styles.coordBox}>
            <Text style={styles.coordLabel}>Longitude</Text>
            <Text style={styles.coordValue}>{gps?.longitude || longitude}</Text>
          </View>
        </View>

        <Text style={styles.metaText}>
          Speed: {gps?.speedKmh ?? 0} km/h • Last Ping: {gps?.lastUpdated || 'Not sent'}
        </Text>
      </Card>

      <Card style={styles.controlCard} padding={spacing.md}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Auto-Broadcast Every 10s</Text>
            <Text style={styles.switchSub}>
              Sends periodic vehicle coordinates to Transport Manager dashboard
            </Text>
          </View>
          <Switch
            value={autoPing}
            onValueChange={setAutoPing}
            trackColor={{ false: colors.border, true: colors.success }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      <Card style={styles.controlCard} padding={spacing.md}>
        <Text style={styles.sectionTitle}>Manual Coordinate Ping</Text>
        <Input
          label="Latitude"
          value={latitude}
          onChangeText={setLatitude}
          keyboardType="numeric"
          icon="location-outline"
        />
        <Input
          label="Longitude"
          value={longitude}
          onChangeText={setLongitude}
          keyboardType="numeric"
          icon="location-outline"
        />
        <Button
          title="Send GPS Ping Now"
          variant="primary"
          loading={sending}
          onPress={sendPing}
          style={{ marginTop: spacing.sm }}
          icon={<Ionicons name="send-outline" size={18} color={colors.white} />}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  statusCard: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...typography.title,
    fontSize: 16,
  },
  coordGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  coordBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  coordLabel: {
    ...typography.caption,
  },
  coordValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
  },
  metaText: {
    ...typography.caption,
  },
  controlCard: {
    marginBottom: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  switchSub: {
    ...typography.caption,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 15,
    marginBottom: spacing.xs,
  },
});
