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

export default function ExamCellResultsScreen() {
  const [results, setResults] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [publishingId, setPublishingId] = useState(null);

  const loadResults = useCallback(async () => {
    try {
      const res = await examCellApi.getResults();
      setResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load results readiness.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadResults();
    }, [loadResults])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadResults();
    setRefreshing(false);
  };

  const handlePublish = async (item) => {
    setPublishingId(item.id);
    try {
      await examCellApi.publishResult(item.id);
      await loadResults();
      Alert.alert('Published', `${item.examName} results are now live for students & parents.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={results}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Results Processing & Publication</Text>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <Text style={styles.title}>{item.examName}</Text>
              <Badge
                text={item.status}
                variant={
                  item.status === 'Published'
                    ? 'success'
                    : item.readiness === 'READY'
                    ? 'info'
                    : 'warning'
                }
              />
            </View>
            <Text style={styles.meta}>
              Pass Rate: {item.passRate} • Topper: {item.topRanker}
            </Text>

            {item.readiness === 'READY' && item.status !== 'Published' && (
              <Button
                title="Publish Results"
                variant="success"
                size="sm"
                loading={publishingId === item.id}
                onPress={() => handlePublish(item)}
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
});
