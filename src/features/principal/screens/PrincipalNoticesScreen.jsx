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
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function PrincipalNoticesScreen() {
  const [notices, setNotices] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState('All Staff & Students');
  const [description, setDescription] = useState('');
  const [posting, setPosting] = useState(false);

  const loadNotices = useCallback(async () => {
    try {
      const res = await principalApi.getNotices();
      setNotices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load notices.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotices();
    }, [loadNotices])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotices();
    setRefreshing(false);
  };

  const handlePublish = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Validation', 'Please enter notice title and message.');
      return;
    }
    setPosting(true);
    try {
      await principalApi.createNotice({
        title: title.trim(),
        targetAudience: audience.trim() || 'All',
        description: description.trim(),
        priority: 'Normal',
      });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      await loadNotices();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={notices}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Notices & Circulars</Text>
            <Button
              title="+ Post Notice"
              variant="primary"
              size="sm"
              onPress={() => setModalOpen(true)}
              style={{ backgroundColor: PRINCIPAL_TEAL }}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <Badge
                text={item.priority || 'Normal'}
                variant={item.priority === 'High' ? 'danger' : 'info'}
              />
              <Text style={styles.date}>{item.date}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.audience}>Audience: {item.targetAudience || 'All'}</Text>
            <Text style={styles.desc}>{item.description}</Text>
          </Card>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Publish Notice</Text>
            <Input
              label="Title"
              placeholder="Notice title"
              value={title}
              onChangeText={setTitle}
            />
            <Input
              label="Target Audience"
              placeholder="All Staff & Students"
              value={audience}
              onChangeText={setAudience}
            />
            <Input
              label="Description"
              placeholder="Enter notice message"
              value={description}
              onChangeText={setDescription}
            />
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Publish"
                variant="success"
                size="sm"
                loading={posting}
                onPress={handlePublish}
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
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  date: {
    ...typography.caption,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  audience: {
    fontSize: 12,
    fontWeight: '600',
    color: PRINCIPAL_TEAL,
    marginTop: 2,
  },
  desc: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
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
