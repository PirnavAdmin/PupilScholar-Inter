import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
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

export default function AssignmentsScreen() {
  const [segment, setSegment] = useState('VEHICLE'); // 'VEHICLE' | 'STUDENT'
  const [vehicleAssignments, setVehicleAssignments] = useState([]);
  const [studentAssignments, setStudentAssignments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Assign Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [fieldOne, setFieldOne] = useState('');
  const [fieldTwo, setFieldTwo] = useState('');
  const [fieldThree, setFieldThree] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAssignments = useCallback(async () => {
    try {
      const [vehRes, stuRes] = await Promise.all([
        transportManagerApi.getVehicleAssignments(),
        transportManagerApi.getStudentAssignments(),
      ]);
      setVehicleAssignments(Array.isArray(vehRes.data) ? vehRes.data : []);
      setStudentAssignments(Array.isArray(stuRes.data) ? stuRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load assignments.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAssignments();
    }, [loadAssignments])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAssignments();
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!fieldOne.trim() || !fieldTwo.trim() || !fieldThree.trim()) {
      Alert.alert('Validation', 'Please fill all fields.');
      return;
    }
    setSaving(true);
    try {
      if (segment === 'VEHICLE') {
        await transportManagerApi.createVehicleAssignment({
          vehicleNumber: fieldOne.trim().toUpperCase(),
          driverName: fieldTwo.trim(),
          routeCode: fieldThree.trim().toUpperCase(),
          attendantName: 'Assigned Attendant',
        });
      } else {
        await transportManagerApi.createStudentAssignment({
          studentName: fieldOne.trim(),
          rollNo: fieldTwo.trim(),
          routeCode: fieldThree.trim().toUpperCase(),
          stopName: 'Main Stop',
        });
      }
      setModalVisible(false);
      setFieldOne('');
      setFieldTwo('');
      setFieldThree('');
      await loadAssignments();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const data = segment === 'VEHICLE' ? vehicleAssignments : studentAssignments;

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {['VEHICLE', 'STUDENT'].map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setSegment(tab)}
              style={[styles.segmentBtn, segment === tab && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  segment === tab && styles.segmentTextActive,
                ]}
              >
                {tab === 'VEHICLE'
                  ? `Vehicle Assignments (${vehicleAssignments.length})`
                  : `Student Transport (${studentAssignments.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button
          title={segment === 'VEHICLE' ? '+ Assign Vehicle to Route' : '+ Assign Student'}
          variant="success"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) =>
          segment === 'VEHICLE' ? (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.vehicleNumber}</Text>
                <Badge text={item.routeCode} variant="info" />
              </View>
              <Text style={styles.meta}>Driver: {item.driverName}</Text>
              <Text style={styles.meta}>Attendant: {item.attendantName || 'N/A'}</Text>
            </Card>
          ) : (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.studentName}</Text>
                <Badge
                  text={item.feeStatus || 'ACTIVE'}
                  variant={item.feeStatus === 'PAID' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.meta}>
                Roll: {item.rollNo} • Route: {item.routeCode}
              </Text>
              <Text style={styles.meta}>Pickup Stop: {item.stopName}</Text>
            </Card>
          )
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>
              {segment === 'VEHICLE' ? 'New Vehicle Assignment' : 'Assign Student Transport'}
            </Text>
            <Input
              label={segment === 'VEHICLE' ? 'Vehicle Registration' : 'Student Full Name'}
              placeholder={segment === 'VEHICLE' ? 'e.g. TS-07-UB-1920' : 'e.g. R. Karthik'}
              value={fieldOne}
              onChangeText={setFieldOne}
            />
            <Input
              label={segment === 'VEHICLE' ? 'Driver Name' : 'Student Roll Number'}
              placeholder={segment === 'VEHICLE' ? 'e.g. K. Narsimha' : 'e.g. 24021099'}
              value={fieldTwo}
              onChangeText={setFieldTwo}
            />
            <Input
              label="Route Code"
              placeholder="e.g. R-07"
              value={fieldThree}
              onChangeText={setFieldThree}
              autoCapitalize="characters"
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
                title="Save"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleSave}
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
  headerPanel: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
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
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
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
