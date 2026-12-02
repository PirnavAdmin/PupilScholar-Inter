import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const SUPPORT_CATEGORIES = [
  { label: 'IT & Network Infrastructure', value: 'IT & Network Infrastructure' },
  { label: 'Electrical & Power Backup', value: 'Electrical & Power Backup' },
  { label: 'Plumbing & Sanitation', value: 'Plumbing & Sanitation' },
  { label: 'HVAC / Air Conditioning', value: 'HVAC / Air Conditioning' },
  { label: 'Furniture & Civil Maintenance', value: 'Furniture & Civil Maintenance' },
  { label: 'Campus Security & Access', value: 'Campus Security & Access' },
];

const PRIORITIES = [
  { label: 'Urgent', value: 'Urgent' },
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

function statusVariant(s) {
  if (s === 'Resolved') return 'success';
  if (s === 'In Progress') return 'info';
  return 'warning';
}

function priorityVariant(p) {
  if (p === 'Urgent' || p === 'High') return 'danger';
  if (p === 'Medium') return 'warning';
  return 'info';
}

export default function NonTeachingSupportScreen() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [newOpen, setNewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sheetCfg, setSheetCfg] = useState(null);
  const [form, setForm] = useState({
    subject: '',
    category: 'IT & Network Infrastructure',
    priority: 'Medium',
    description: '',
  });

  const loadTickets = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getSupportTickets();
      setTickets(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.warn('Support load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets])
  );

  const handleSubmit = async () => {
    if (!form.subject.trim() || !form.description.trim()) {
      Alert.alert('Missing Details', 'Please provide both Subject and Description.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await nonTeachingApi.createSupportTicket(form);
      setNewOpen(false);
      setForm({
        subject: '',
        category: 'IT & Network Infrastructure',
        priority: 'Medium',
        description: '',
      });
      await loadTickets();
      Alert.alert('Ticket Submitted', `Support ticket #${res?.data?.id || ''} logged successfully.`);
    } catch (err) {
      Alert.alert('Submit Failed', err?.message || 'Unable to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadTickets();
            }}
          />
        }
      >
        <Card style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Employee Helpdesk & Support</Text>
              <Text style={styles.bannerSub}>Raise facility repair, IT network, or security queries.</Text>
            </View>
            <Button title="+ Raise Ticket" size="sm" onPress={() => setNewOpen(true)} />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>My Support Tickets ({tickets.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading tickets...</Text>
          </Card>
        ) : tickets.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No support tickets raised yet.</Text>
          </Card>
        ) : (
          tickets.map((t) => (
            <Card key={t.id} style={styles.ticketCard}>
              <View style={styles.ticketTop}>
                <View style={styles.idWrap}>
                  <Text style={styles.ticketId}>#{t.id}</Text>
                  <Badge text={t.priority || 'Medium'} variant={priorityVariant(t.priority)} />
                </View>
                <Badge text={t.status || 'Open'} variant={statusVariant(t.status)} />
              </View>
              <Text style={styles.subject}>{t.subject}</Text>
              <Text style={styles.metaText}>{t.category} • Logged {t.createdAt}</Text>
              <Text style={styles.desc}>{t.description}</Text>

              {t.response ? (
                <View style={styles.replyBox}>
                  <Ionicons name="chatbox-ellipses-outline" size={16} color={colors.primary} />
                  <Text style={styles.replyText}>Helpdesk: {t.response}</Text>
                </View>
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={newOpen} transparent animationType="slide" onRequestClose={() => setNewOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Submit Support Ticket</Text>
              <TouchableOpacity onPress={() => setNewOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <Input
                label="Subject / Issue Summary *"
                placeholder="e.g., Printer fault in Admin Counter"
                value={form.subject}
                onChangeText={(v) => setForm((p) => ({ ...p, subject: v }))}
              />

              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setSheetCfg({
                    title: 'Support Category',
                    options: SUPPORT_CATEGORIES,
                    value: form.category,
                    onSelect: (o) => setForm((p) => ({ ...p, category: o.value })),
                  })
                }
              >
                <Text style={styles.selectLabel}>Category</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{form.category}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setSheetCfg({
                    title: 'Priority Level',
                    options: PRIORITIES,
                    value: form.priority,
                    onSelect: (o) => setForm((p) => ({ ...p, priority: o.value })),
                  })
                }
              >
                <Text style={styles.selectLabel}>Priority</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{form.priority}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <Input
                label="Location & Description *"
                placeholder="Room/block number and issue details..."
                value={form.description}
                onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
                multiline
              />
              <Button title="Submit Support Query" onPress={handleSubmit} loading={submitting} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {sheetCfg ? (
        <OptionSheetModal
          visible
          title={sheetCfg.title}
          options={sheetCfg.options}
          selectedValue={sheetCfg.value}
          onSelect={sheetCfg.onSelect}
          onClose={() => setSheetCfg(null)}
          searchable={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  bannerCard: { marginBottom: spacing.md },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bannerTitle: { ...typography.subtitle, color: colors.text },
  bannerSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  ticketCard: { marginBottom: spacing.sm },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  idWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ticketId: { ...typography.caption, fontWeight: '800', color: colors.primary },
  subject: { ...typography.subtitle, fontSize: 15, color: colors.text, marginBottom: 4 },
  metaText: { ...typography.caption, color: colors.textMuted, marginBottom: 6 },
  desc: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  replyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
  },
  replyText: { flex: 1, ...typography.caption, color: colors.text },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetTitle: { ...typography.title, color: colors.text },
  selectBox: {
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  selectLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: 2 },
  selectInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectVal: { ...typography.body, fontWeight: '600', color: colors.text },
});
