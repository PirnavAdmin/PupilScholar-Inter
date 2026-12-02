import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import MetricGridCard from '../components/MetricGridCard';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const STATUS_FILTERS = ['All', 'Pending', 'In Progress', 'Completed'];

const PRIORITY_OPTIONS = [
  { label: 'All Priorities', value: 'ALL' },
  { label: 'Urgent', value: 'Urgent' },
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

const CATEGORY_OPTIONS = [
  { label: 'Office Administration', value: 'Office Administration' },
  { label: 'Examination Support', value: 'Examination Support' },
  { label: 'Documentation & Records', value: 'Documentation' },
  { label: 'Student Support', value: 'Student Support' },
  { label: 'Facility & Maintenance', value: 'Facility & Maintenance' },
  { label: 'Stores & Inventory', value: 'Stores & Inventory' },
];

const TASK_STATUS_OPTIONS = [
  { label: 'Pending', value: 'Pending' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Completed', value: 'Completed' },
];

function priorityBadgeVariant(p) {
  const clean = String(p || '').toLowerCase();
  if (clean === 'urgent' || clean === 'high') return 'danger';
  if (clean === 'medium') return 'warning';
  return 'info';
}

function statusBadgeVariant(s) {
  if (s === 'Completed') return 'success';
  if (s === 'In Progress') return 'info';
  return 'warning';
}

export default function NonTeachingTasksScreen() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [prioritySheetOpen, setPrioritySheetOpen] = useState(false);

  // Add Task Modal
  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    category: 'Office Administration',
    priority: 'Medium',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
  });
  const [modalSheet, setModalSheet] = useState(null);
  const [statusTargetTask, setStatusTargetTask] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getMyTasks();
      setTasks(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.warn('Tasks load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const stats = useMemo(() => {
    return {
      total: tasks.length,
      pending: tasks.filter((t) => t.status === 'Pending').length,
      inProgress: tasks.filter((t) => t.status === 'In Progress').length,
      completed: tasks.filter((t) => t.status === 'Completed').length,
    };
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${t.title || ''} ${t.description || ''} ${t.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const handleUpdateStatus = async (taskId, nextStatus) => {
    try {
      const res = await nonTeachingApi.updateTaskStatus(taskId, nextStatus);
      if (Array.isArray(res?.data)) setTasks(res.data);
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update task status.');
    }
  };

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) {
      Alert.alert('Required Field', 'Please enter a task title.');
      return;
    }
    setCreating(true);
    try {
      await nonTeachingApi.createTask(newTask);
      await loadTasks();
      setAddOpen(false);
      setNewTask({
        title: '',
        description: '',
        category: 'Office Administration',
        priority: 'Medium',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      });
    } catch (err) {
      Alert.alert('Create Failed', err?.message || 'Unable to create task.');
    } finally {
      setCreating(false);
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
              loadTasks();
            }}
          />
        }
      >
        {/* 2x2 KPI Summary */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Total Duties" value={stats.total} icon="list-outline" color={colors.primary} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Pending" value={stats.pending} icon="alert-circle-outline" color={colors.warning} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="In Progress" value={stats.inProgress} icon="time-outline" color={colors.secondary} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Completed" value={stats.completed} icon="checkmark-done-outline" color={colors.success} />
          </View>
        </View>

        {/* Filters Card */}
        <Card style={styles.filterCard}>
          <Input
            label="Search Work Orders"
            placeholder="Title, description, or category..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            icon="search-outline"
            style={{ marginBottom: spacing.sm }}
          />

          <View style={styles.chipWrap}>
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.actionBar}>
            <TouchableOpacity style={styles.priorityBtn} onPress={() => setPrioritySheetOpen(true)}>
              <Text style={styles.priorityBtnText}>
                Priority: {priorityFilter === 'ALL' ? 'All' : priorityFilter}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
            <Button
              title="+ Add Task"
              size="sm"
              onPress={() => setAddOpen(true)}
            />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Assigned Tasks ({filtered.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading work orders...</Text>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <View style={styles.emptyBox}>
              <Ionicons name="checkmark-done-circle-outline" size={38} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No matching work orders</Text>
              <Text style={styles.emptyText}>Try switching filters or tap + Add Task to log a reminder.</Text>
            </View>
          </Card>
        ) : (
          filtered.map((task) => (
            <Card key={task.id} style={styles.taskCard}>
              <View style={styles.taskHeader}>
                <View style={styles.badgeGroup}>
                  <Badge text={task.priority || 'Medium'} variant={priorityBadgeVariant(task.priority)} />
                  <Text style={styles.catText}>{task.category || 'General'}</Text>
                </View>
                <TouchableOpacity onPress={() => setStatusTargetTask(task)}>
                  <Badge text={`${task.status} ▾`} variant={statusBadgeVariant(task.status)} />
                </TouchableOpacity>
              </View>
              <Text style={styles.taskTitle}>{task.title}</Text>
              {task.description ? <Text style={styles.taskDesc}>{task.description}</Text> : null}
              <View style={styles.taskFoot}>
                <Text style={styles.footText}>Due: {task.dueDate || 'TBA'}</Text>
                <Text style={styles.footText}>By: {task.assignedBy || 'Office'}</Text>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <OptionSheetModal
        visible={prioritySheetOpen}
        title="Filter by Priority"
        options={PRIORITY_OPTIONS}
        selectedValue={priorityFilter}
        onSelect={(item) => setPriorityFilter(item.value)}
        onClose={() => setPrioritySheetOpen(false)}
        searchable={false}
      />

      <OptionSheetModal
        visible={Boolean(statusTargetTask)}
        title="Update Task Status"
        options={TASK_STATUS_OPTIONS}
        selectedValue={statusTargetTask?.status}
        onSelect={(item) => handleUpdateStatus(statusTargetTask.id, item.value)}
        onClose={() => setStatusTargetTask(null)}
        searchable={false}
      />

      {/* Create Task Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Create Work Order / Reminder</Text>
              <TouchableOpacity onPress={() => setAddOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <Input
                label="Task Title *"
                placeholder="e.g., Courier dispatch to Regional Board"
                value={newTask.title}
                onChangeText={(v) => setNewTask((p) => ({ ...p, title: v }))}
              />
              <Input
                label="Description / Details"
                placeholder="Instructions or room details..."
                value={newTask.description}
                onChangeText={(v) => setNewTask((p) => ({ ...p, description: v }))}
                multiline
              />
              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setModalSheet({
                    title: 'Select Department Category',
                    options: CATEGORY_OPTIONS,
                    value: newTask.category,
                    onSelect: (o) => setNewTask((p) => ({ ...p, category: o.value })),
                  })
                }
              >
                <Text style={styles.selectLabel}>Category</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{newTask.category}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setModalSheet({
                    title: 'Priority Level',
                    options: PRIORITY_OPTIONS.filter((p) => p.value !== 'ALL'),
                    value: newTask.priority,
                    onSelect: (o) => setNewTask((p) => ({ ...p, priority: o.value })),
                  })
                }
              >
                <Text style={styles.selectLabel}>Priority</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{newTask.priority}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <Input
                label="Due Date (YYYY-MM-DD)"
                value={newTask.dueDate}
                onChangeText={(v) => setNewTask((p) => ({ ...p, dueDate: v }))}
              />

              <Button title="Create Task" onPress={handleCreateTask} loading={creating} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {modalSheet ? (
        <OptionSheetModal
          visible
          title={modalSheet.title}
          options={modalSheet.options}
          selectedValue={modalSheet.value}
          onSelect={modalSheet.onSelect}
          onClose={() => setModalSheet(null)}
          searchable={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs, marginBottom: spacing.xs },
  kpiCell: { width: '50%', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
  filterCard: { marginBottom: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  actionBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  priorityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  priorityBtnText: { ...typography.caption, fontWeight: '600', color: colors.text },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  taskCard: { marginBottom: spacing.sm },
  taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  badgeGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  catText: { ...typography.caption, color: colors.textSecondary },
  taskTitle: { ...typography.subtitle, fontSize: 15, color: colors.text, marginBottom: 4 },
  taskDesc: { ...typography.caption, color: colors.textSecondary, lineHeight: 18, marginBottom: 8 },
  taskFoot: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 },
  footText: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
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
