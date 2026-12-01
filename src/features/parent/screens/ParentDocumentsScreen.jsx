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
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentDocumentsScreen() {
  const { activeChild, activeChildId } = useParent();
  const [docs, setDocs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [docTitle, setDocTitle] = useState('');

  const loadDocs = useCallback(async () => {
    try {
      const res = await parentApi.getCertificates(activeChildId);
      setDocs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load certificates.');
    }
  }, [activeChildId]);

  useFocusEffect(
    useCallback(() => {
      loadDocs();
    }, [loadDocs])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDocs();
    setRefreshing(false);
  };

  const handleRequest = async () => {
    if (!docTitle.trim()) {
      Alert.alert('Validation', 'Please enter document or certificate name.');
      return;
    }
    await parentApi.requestCertificate({ title: docTitle.trim() });
    setModalVisible(false);
    setDocTitle('');
    await loadDocs();
    Alert.alert('Requested', 'Certificate request submitted to Admin Office.');
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={docs}
        keyExtractor={(item, idx) => String(item.id || item.certificateId || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>
              Documents ({activeChild?.name || 'Student'})
            </Text>
            <Button
              title="+ Request"
              variant="success"
              size="sm"
              onPress={() => setModalVisible(true)}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <Text style={styles.title}>{item.title || item.certificateName}</Text>
              <Badge
                text={item.status || 'Issued'}
                variant={item.status === 'Issued' ? 'success' : 'warning'}
              />
            </View>
            <Text style={styles.meta}>
              Ref: {item.certificateNumber || '--'} • {item.issuedDate || '--'}
            </Text>
          </Card>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Request Certificate</Text>
            <Input
              label="Certificate Type"
              placeholder="e.g. Bonafide / Transfer Certificate"
              value={docTitle}
              onChangeText={setDocTitle}
              icon="document-text-outline"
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
                title="Submit Request"
                variant="success"
                size="sm"
                onPress={handleRequest}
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
  sectionTitle: {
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
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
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
