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
import canteenManagerApi, { asArray } from '../services/canteenManagerApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateShort,
  readVal,
  todayIsoDate,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export function CanteenMgrMyAttendanceScreen() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [tRes, hRes] = await Promise.allSettled([
        canteenManagerApi.getMyTodayStatus(),
        canteenManagerApi.getMyAttendanceHistory('month'),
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
      if (kind === 'in') await canteenManagerApi.punchIn();
      else await canteenManagerApi.punchOut();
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
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[colors.primary]} />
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
                  In: {readVal(row, 'inTime', 'checkIn')} • Out: {readVal(row, 'outTime', 'checkOut')}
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

export function CanteenMgrLeaveScreen() {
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
        canteenManagerApi.getMyLeaveHistory(),
        canteenManagerApi.getLeaveCategories(),
      ]);
      if (lRes.status === 'fulfilled') setLeaves(asArray(lRes.value.data));
      if (cRes.status === 'fulfilled') {
        const cats = cRes.value || [];
        setCategories(cats);
        if (cats.length > 0) setLeaveType(cats[0].categoryName || cats[0].name || 'Casual Leave');
      }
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
    if (!reason.trim() || endDate < startDate) {
      Alert.alert('Invalid Entry', 'Provide valid dates and a leave reason.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.applyLeave({ leaveType, startDate, endDate, reason: reason.trim() });
      setReason('');
      await loadData(false);
      Alert.alert('Submitted', 'Leave application submitted.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to submit leave request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[colors.primary]} />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>Apply Staff Leave</Text>
        <View style={styles.chipWrap}>
          {(categories.length > 0 ? categories : [{ name: 'Casual Leave' }, { name: 'Sick Leave' }]).map(
            (c, i) => {
              const label = c.categoryName || c.name || `Leave ${i + 1}`;
              return (
                <TouchableOpacity
                  key={c.id ?? i}
                  style={[styles.chip, leaveType === label && styles.chipActive]}
                  onPress={() => setLeaveType(label)}
                >
                  <Text style={[styles.chipText, leaveType === label && styles.chipTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>
        <Input label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="End Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input label="Reason *" value={reason} onChangeText={setReason} />
        <Button title={busy ? 'Submitting...' : 'Apply Leave'} onPress={handleApply} disabled={busy} />
      </Card>

      <Text style={styles.sectionTitle}>Leave History ({leaves.length})</Text>
      {leaves.map((lv, idx) => (
        <Card key={lv.id ?? idx} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={styles.title}>{readVal(lv, 'leaveType', 'type')}</Text>
              <Text style={styles.subText}>
                {formatDateShort(lv.startDate || lv.fromDate)} →{' '}
                {formatDateShort(lv.endDate || lv.toDate)}
              </Text>
            </View>
            <Badge text={readVal(lv, 'status')} variant={badgeVariantForStatus(lv.status)} />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

export function CanteenMgrReimbursementsScreen() {
  const { user } = useAuth();
  const [claims, setClaims] = useState([]);
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await canteenManagerApi.getMyClaims();
      setClaims(list);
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
    if (amt <= 0 || !purpose.trim()) {
      Alert.alert('Invalid Entry', 'Enter amount and purpose.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.submitReimbursementClaim({
        facultyId: user?.staffId || user?.id,
        facultyName: user?.name || user?.fullName || 'Canteen Manager',
        department: 'Campus Canteen',
        expenseDate: todayIsoDate(),
        expenseCategory: category,
        category,
        amount: amt,
        paymentMethod: 'Personal funds',
        purpose: purpose.trim(),
        declaration: true,
      });
      setAmount('');
      setPurpose('');
      await loadData(false);
      Alert.alert('Submitted', 'Expense claim submitted.');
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
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[colors.primary]} />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>Submit Expense Claim</Text>
        <View style={styles.chipWrap}>
          {['Food', 'Equipment', 'Office Supplies', 'Travel', 'Other'].map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input label="Amount (INR) *" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        <Input label="Purpose *" value={purpose} onChangeText={setPurpose} />
        <Button title={busy ? 'Submitting...' : 'Submit Claim'} onPress={handleSubmit} disabled={busy} />
      </Card>

      <Text style={styles.sectionTitle}>My Claims ({claims.length})</Text>
      {claims.map((cl, idx) => (
        <Card key={cl.id ?? idx} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={styles.title}>
                {formatCurrencyInr(cl.amount)} • {readVal(cl, 'expenseCategory', 'category')}
              </Text>
              <Text style={styles.subText}>{readVal(cl, 'purpose', 'description')}</Text>
            </View>
            <Badge text={readVal(cl, 'status')} variant={badgeVariantForStatus(cl.status)} />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

export function CanteenMgrHolidaysScreen() {
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await canteenManagerApi.getHolidays();
      setHolidays(list);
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
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[colors.primary]} />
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

export function CanteenMgrProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();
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
      await canteenManagerApi.changePassword({ currentPassword, newPassword, confirmPassword });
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
        <Text style={styles.title}>Canteen Manager Profile</Text>
        <Text style={styles.subText}>Name: {user?.name || user?.fullName || 'Canteen Manager'}</Text>
        <Text style={styles.subText}>Employee ID: {user?.identifier || user?.staffId || '--'}</Text>
        <Text style={styles.subText}>Email: {user?.email || '--'}</Text>
        <Text style={styles.subText}>Campus: {user?.campusName || 'Main Campus'}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Security Password</Text>
        <Input label="Current Password" isPassword value={currentPassword} onChangeText={setCurrentPassword} />
        <Input label="New Password" isPassword value={newPassword} onChangeText={setNewPassword} />
        <Input label="Confirm New Password" isPassword value={confirmPassword} onChangeText={setConfirmPassword} />
        <Button
          title={busy ? 'Updating...' : 'Update Password'}
          onPress={handlePasswordChange}
          disabled={busy}
        />
      </Card>

      <Button
        title="Sign Out of Canteen Manager"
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
