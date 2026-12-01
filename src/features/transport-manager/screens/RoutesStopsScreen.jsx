import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function RoutesStopsScreen() {
  const [routes, setRoutes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRoutes = useCallback(async () => {
    try {
      const res = await transportManagerApi.getRoutes();
      setRoutes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load routes.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRoutes();
    }, [loadRoutes])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRoutes();
    setRefreshing(false);
  };

  const handleAddRoute = async () => {
    if (!code.trim() || !name.trim()) {
      Alert.alert('Validation', 'Please enter route code and route name.');
      return;
    }
    setSaving(true);
    try {
      await transportManagerApi.createRoute({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        distanceKm: Number(distanceKm) || 18.0,
      });
      setModalVisible(false);
      setCode('');
      setName('');
      setDistanceKm('');
      await loadRoutes();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={routes}
        keyExtractor={(item) => String(item.id || item.code)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.title}>Active Routes ({routes.length})</Text>
            <Button
              title="+ Add Route"
              variant="success"
              size="sm"
              onPress={() => setModalVisible(true)}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <Badge text={item.code} variant="info" />
              <Text style={styles.distance}>{item.distanceKm} km</Text>
            </View>
            <Text style={styles.routeName}>{item.name}</Text>
            <Text style={styles.meta}>
              Stops: {item.stopsCount} • Students: {item.assignedStudents} • Vehicle:{' '}
              {item.vehicleNumber}
            </Text>
          </Card>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Create Transport Route</Text>
            <Input
              label="Route Code"
              placeholder="e.g. R-09"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              icon="map-outline"
            />
            <Input
              label="Route Name"
              placeholder="e.g. Uppal → Tarnaka → Campus"
              value={name}
              onChangeText={setName}
              icon="navigate-outline"
            />
            <Input
              label="Distance (km)"
              placeholder="e.g. 22.5"
              value={distanceKm}
              onChangeText={setDistanceKm}
              keyboardType="numeric"
              icon="speedometer-outline"
            />
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Create"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleAddRoute}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  distance: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  routeName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  meta: {
    ...typography.caption,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
