import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useCashier } from '../context/CashierContext';
import cashierApi, { asArray } from '../services/cashierApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateShort,
  readVal,
  todayIsoDate,
} from '../utils/cashierHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export function CashierAttendanceScreen() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [tRes, hRes] = await Promise.allSettled([
        cashierApi.getMyTodayStatus(),
        cashierApi.getMyAttendanceHistory('month'),
      ]);
      if (tRes.status === 'fulfilled') setToday(tRes.value.data || null);
      if (hRes.status === 'fulfilled') setHistory(asArray(hRes.value.data));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const hasIn = Boolean(today?.inTime || today?.InTime || today?.checkInTime);
  const hasOut = Boolean(today?.outTime || today?.OutTime || today?.checkOutTime);

  const handlePunch = async (kind) => {
    try {
      setBusy(true);
      if (kind === 'in') await cashierApi.punchIn();
      else await cashierApi.punchOut();
      await loadData(false);
    } catch (err) {
      Alert.alert('Punch Failed', err?.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>Today's Shift Punch</Text>
          <Badge
            text={readVal(today, 'todayStatus', 'status', 'dutyStatus')}
            variant={hasIn ? 'success' : 'warning'}
          />
        </View>
        <Text style={styles.subText}>
          In: {readVal(today, 'inTime', 'InTime', 'checkInTime')} • Out:{' '}
          {readVal(today, 'outTime', 'OutTime', 'checkOutTime')}
        </Text>
        <View style={styles.btnRow}>
          <Button
            title="Check In"
            size="sm"
            disabled={busy || hasIn}
            onPress={() => handlePunch('in')}
            style={styles.flexOne}
          />
          <Button
            title="Check Out"
            size="sm"
            variant="outline"
            disabled={busy || !hasIn || hasOut}
            onPress={() => handlePunch('out')}
            style={styles.flexOne}
          />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Attendance History ({history.length})</Text>
      {history.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No personal attendance history found.</Text>
        </Card>
      ) : (
        history.map((row, idx) => (
          <Card key={row.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(row, 'date', 'displayDate', 'rawDate')}</Text>
                <Text style={styles.subText}>
                  In: {readVal(row, 'inTime', 'checkIn')} • Out:{' '}
                  {readVal(row, 'outTime', 'checkOut')}
                </Text>
              </View>
              <Badge text={readVal(row, 'status')} variant={badgeVariantForStatus(row.status)} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

export function CashierLeaveScreen() {
  const [leaves, setLeaves] = useState([]);
  const [categories, setCategories] = useState([]);
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState(todayIsoDate);
  const [endDate, setEndDate] = useState(todayIsoDate);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [lRes, cRes] = await Promise.allSettled([
        cashierApi.getMyLeaveHistory(),
        cashierApi.getLeaveCategories(),
      ]);
      if (lRes.status === 'fulfilled') setLeaves(asArray(lRes.value.data));
      if (cRes.status === 'fulfilled') setCategories(cRes.value || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleApply = async () => {
    if (!reason.trim()) {
      Alert.alert('Reason Required', 'Please provide a leave reason.');
      return;
    }
    try {
      setBusy(true);
      await cashierApi.applyLeave({ leaveType, startDate, endDate, reason: reason.trim() });
      setReason('');
      await loadData(false);
      Alert.alert('Submitted', 'Leave request sent for approval.');
    } catch (err) {
      Alert.alert('Submit Failed', err?.message || 'Unable to submit leave.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>Apply Staff Leave</Text>
        <View style={styles.chipWrap}>
          {(categories.length > 0
            ? categories.map((c) => c.name || c.categoryName || 'Casual Leave')
            : ['Casual Leave', 'Sick Leave', 'Earned Leave']
          ).map((lt) => (
            <TouchableOpacity
              key={lt}
              style={[styles.chip, leaveType === lt && styles.chipActive]}
              onPress={() => setLeaveType(lt)}
            >
              <Text style={[styles.chipText, leaveType === lt && styles.chipTextActive]}>
                {lt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="End Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input label="Reason" placeholder="Enter reason..." value={reason} onChangeText={setReason} multiline />
        <Button
          title={busy ? 'Submitting...' : 'Submit Leave Request'}
          disabled={busy}
          onPress={handleApply}
        />
      </Card>

      <Text style={styles.sectionTitle}>Leave History ({leaves.length})</Text>
      {leaves.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No leave requests applied yet.</Text>
        </Card>
      ) : (
        leaves.map((lv, idx) => (
          <Card key={lv.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(lv, 'leaveType', 'category')}</Text>
                <Text style={styles.subText}>
                  {formatDateShort(lv.startDate)} - {formatDateShort(lv.endDate)}
                </Text>
                <Text style={styles.subText}>{readVal(lv, 'reason', 'remarks')}</Text>
              </View>
              <Badge text={readVal(lv, 'status')} variant={badgeVariantForStatus(lv.status)} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

export function CashierReimbursementsScreen() {
  const [claims, setClaims] = useState([]);
  const [category, setCategory] = useState('Supplies');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayIsoDate);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await cashierApi.getMyClaims();
      setClaims(list || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleSubmit = async () => {
    const amt = Number(amount || 0);
    if (amt <= 0 || !description.trim()) {
      Alert.alert('Validation', 'Enter valid amount and description.');
      return;
    }
    try {
      setBusy(true);
      await cashierApi.submitReimbursementClaim({
        category,
        amount: amt,
        description: description.trim(),
        expenseDate,
      });
      setAmount('');
      setDescription('');
      await loadData(false);
      Alert.alert('Submitted', 'Reimbursement claim submitted.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to submit claim.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>New Reimbursement Claim</Text>
        <View style={styles.chipWrap}>
          {['Supplies', 'Counter Packaging', 'Maintenance', 'Travel', 'Other'].map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input label="Amount (INR)" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        <Input label="Expense Date (YYYY-MM-DD)" value={expenseDate} onChangeText={setExpenseDate} />
        <Input label="Description" value={description} onChangeText={setDescription} multiline />
        <Button title={busy ? 'Submitting...' : 'Submit Claim'} disabled={busy} onPress={handleSubmit} />
      </Card>

      <Text style={styles.sectionTitle}>My Claims ({claims.length})</Text>
      {claims.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No reimbursement claims submitted yet.</Text>
        </Card>
      ) : (
        claims.map((cl, idx) => (
          <Card key={cl.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>
                  {readVal(cl, 'category')} • {formatCurrencyInr(cl.amount)}
                </Text>
                <Text style={styles.subText}>{readVal(cl, 'description', 'remarks')}</Text>
              </View>
              <Badge text={readVal(cl, 'status')} variant={badgeVariantForStatus(cl.status)} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

export function CashierHolidaysScreen() {
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await cashierApi.getHolidays();
      setHolidays(list || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      {holidays.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No published holidays found.</Text>
        </Card>
      ) : (
        holidays.map((h, idx) => (
          <Card key={h.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(h, 'holidayName', 'name', 'title')}</Text>
                <Text style={styles.subText}>
                  {formatDateShort(h.startDate || h.holidayDate || h.date)} •{' '}
                  {readVal(h, 'holidayType', 'type')}
                </Text>
              </View>
              <Badge text={readVal(h, 'status') === '--' ? 'Holiday' : h.status} variant="info" />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

export function CashierProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const { assignedOutlet } = useCashier();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePasswordChange = async () => {
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      Alert.alert('Invalid Password', 'Ensure new password is 6+ characters and matches.');
      return;
    }
    try {
      setBusy(true);
      await cashierApi.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Updated', 'Password changed successfully.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to change password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.title}>Cashier Account Profile</Text>
        <Text style={styles.subText}>Name: {user?.name || user?.fullName || 'Canteen Cashier'}</Text>
        <Text style={styles.subText}>Staff ID: {user?.identifier || user?.staffId || '--'}</Text>
        <Text style={styles.subText}>Email: {user?.email || '--'}</Text>
        <Text style={styles.subText}>
          Assigned Counter: {assignedOutlet?.name || '--'} ({assignedOutlet?.code || '--'})
        </Text>
        <Text style={styles.subText}>
          Operating Hours: {assignedOutlet?.openingTime || '08:00'} - {assignedOutlet?.closingTime || '16:30'}
        </Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Change Password</Text>
        <Input label="Current Password" isPassword value={currentPassword} onChangeText={setCurrentPassword} />
        <Input label="New Password" isPassword value={newPassword} onChangeText={setNewPassword} />
        <Input label="Confirm New Password" isPassword value={confirmPassword} onChangeText={setConfirmPassword} />
        <Button title={busy ? 'Updating...' : 'Update Password'} disabled={busy} onPress={handlePasswordChange} />
      </Card>

      <Button
        title="Sign Out of Cashier POS"
        variant="danger"
        onPress={() => (typeof onLogout === 'function' ? onLogout() : logout())}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8 },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
