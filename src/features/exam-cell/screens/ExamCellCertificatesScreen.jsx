import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { examCellApi } from '../services/examCellApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function ExamCellCertificatesScreen() {
  const [certs, setCerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingId, setLoadingId] = useState(null);

  const loadCertificates = useCallback(async () => {
    try {
      const res = await examCellApi.getCertificates();
      setCerts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load certificates.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCertificates();
    }, [loadCertificates])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCertificates();
    setRefreshing(false);
  };

  const handleAction = async (item, action) => {
    setLoadingId(item.id);
    try {
      if (action === 'APPROVE') {
        await examCellApi.approveCertificate(item.id);
      } else {
        await examCellApi.issueCertificate(item.id);
      }
      await loadCertificates();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={certs}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Certificate Requests ({certs.length})</Text>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.name}>{item.studentName}</Text>
                <Text style={styles.meta}>
                  {item.certificateType} • Roll: {item.rollNo}
                </Text>
                <Text style={styles.meta}>Requested: {item.requestedDate}</Text>
              </View>
              <Badge
                text={item.status}
                variant={
                  item.status === 'ISSUED'
                    ? 'success'
                    : item.status === 'APPROVED'
                    ? 'info'
                    : 'warning'
                }
              />
            </View>

            <View style={styles.btnRow}>
              {item.status === 'REQUESTED' && (
                <Button
                  title="Approve"
                  variant="primary"
                  size="sm"
                  loading={loadingId === item.id}
                  onPress={() => handleAction(item, 'APPROVE')}
                  style={{ flex: 1 }}
                />
              )}
              {item.status === 'APPROVED' && (
                <Button
                  title="Issue Certificate"
                  variant="success"
                  size="sm"
                  loading={loadingId === item.id}
                  onPress={() => handleAction(item, 'ISSUE')}
                  style={{ flex: 1 }}
                />
              )}
            </View>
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
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  btnRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
});
