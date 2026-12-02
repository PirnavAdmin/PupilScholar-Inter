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

export default function ExamCellMarksScreen() {
  const [evaluations, setEvaluations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadEvaluations = useCallback(async () => {
    try {
      const res = await examCellApi.getEvaluations();
      setEvaluations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load marks evaluations.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEvaluations();
    }, [loadEvaluations])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvaluations();
    setRefreshing(false);
  };

  const handleVerify = async (item) => {
    setLoading(true);
    try {
      await examCellApi.verifyEvaluation(item.id);
      await loadEvaluations();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (item) => {
    setLoading(true);
    try {
      await examCellApi.approveEvaluation(item.id);
      await loadEvaluations();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAll = async () => {
    setLoading(true);
    try {
      await examCellApi.verifyAllEvaluations();
      await loadEvaluations();
      Alert.alert('Verified', 'All submitted marks entries have been verified.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={evaluations}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.title}>Marks Entry & Verification</Text>
            <Button
              title="Verify All"
              variant="success"
              size="sm"
              loading={loading}
              onPress={handleVerifyAll}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.subject}>{item.subject}</Text>
                <Text style={styles.meta}>
                  {item.examName} • Section {item.section}
                </Text>
                <Text style={styles.meta}>Faculty: {item.faculty || '--'}</Text>
              </View>
              <Badge
                text={item.status}
                variant={
                  item.status === 'APPROVED' || item.status === 'VERIFIED'
                    ? 'success'
                    : item.status === 'SUBMITTED'
                    ? 'info'
                    : 'warning'
                }
              />
            </View>

            <View style={styles.actionsRow}>
              {item.status === 'SUBMITTED' && (
                <Button
                  title="Verify"
                  variant="primary"
                  size="sm"
                  onPress={() => handleVerify(item)}
                  style={{ flex: 1 }}
                />
              )}
              {item.status === 'VERIFIED' && (
                <Button
                  title="Approve"
                  variant="success"
                  size="sm"
                  onPress={() => handleApprove(item)}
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
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  subject: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
