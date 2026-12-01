import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Alert } from 'react-native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { spacing, typography, borderRadius } from '../../../utils/theme';

export default function VehicleFormModal({
  visible,
  onClose,
  onSubmit,
  initialVehicle = null,
  loading = false,
}) {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [model, setModel] = useState('');
  const [capacity, setCapacity] = useState('');
  const [fuelType, setFuelType] = useState('Diesel');

  useEffect(() => {
    if (initialVehicle) {
      setRegistrationNumber(initialVehicle.registrationNumber || '');
      setModel(initialVehicle.model || '');
      setCapacity(String(initialVehicle.capacity || ''));
      setFuelType(initialVehicle.fuelType || 'Diesel');
    } else {
      setRegistrationNumber('');
      setModel('');
      setCapacity('');
      setFuelType('Diesel');
    }
  }, [initialVehicle, visible]);

  const handleSave = () => {
    if (!registrationNumber.trim() || !model.trim() || !capacity.trim()) {
      Alert.alert('Validation', 'Please fill registration number, model, and seating capacity.');
      return;
    }
    onSubmit({
      registrationNumber: registrationNumber.trim().toUpperCase(),
      model: model.trim(),
      capacity: Number(capacity) || 40,
      fuelType: fuelType.trim() || 'Diesel',
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <Card style={styles.modalCard} padding={spacing.lg}>
          <Text style={styles.title}>
            {initialVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
          </Text>

          <Input
            label="Registration Number"
            placeholder="e.g. TS-09-UC-4455"
            value={registrationNumber}
            onChangeText={setRegistrationNumber}
            autoCapitalize="characters"
            icon="bus-outline"
          />
          <Input
            label="Vehicle Model"
            placeholder="e.g. Ashok Leyland Lynx"
            value={model}
            onChangeText={setModel}
            icon="car-outline"
          />
          <Input
            label="Seating Capacity"
            placeholder="e.g. 42"
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="numeric"
            icon="people-outline"
          />
          <Input
            label="Fuel Type"
            placeholder="Diesel / CNG / Electric"
            value={fuelType}
            onChangeText={setFuelType}
            icon="water-outline"
          />

          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="outline"
              size="sm"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button
              title={initialVehicle ? 'Update' : 'Add Vehicle'}
              variant="success"
              size="sm"
              loading={loading}
              onPress={handleSave}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
