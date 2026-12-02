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

export default function ExamCellPromotionsScreen() {
  const [students, setStudents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [promotingId, setPromotingId] = useState(null);

  const loadPromotions = useCallback(async () => {
    try {
      const res = await examCellApi.getEligiblePromotions();
      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load eligible students.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPromotions();
    }, [loadPromotions])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPromotions();
    setRefreshing(false);
  };

  const handlePromote = async (item) => {
    setPromotingId(item.id);
    try {
      await examCellApi.promoteStudent(item.id);
      await loadPromotions();
      Alert.alert('Promoted', `${item.studentName} promoted to ${item.targetClass}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPromotingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={students}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Student Promotions Queue</Text>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.name}>{item.studentName}</Text>
                <Text style={styles.meta}>
                  Roll: {item.rollNo} • Score: {item.percentage}%
                </Text>
                <Text style={styles.target}>
                  {item.currentClass} → {item.targetClass}
                </Text>
              </View>
              <Badge
                text={item.status}
                variant={item.status === 'PROMOTED' ? 'success' : 'info'}
              />
            </View>

            {item.status !== 'PROMOTED' && (
              <Button
                title="Promote Student"
                variant="success"
                size="sm"
                loading={promotingId === item.id}
                onPress={() => handlePromote(item)}
                style={{ marginTop: spacing.sm }}
              />
            )}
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
  target: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
    marginTop: 4,
  },
});
