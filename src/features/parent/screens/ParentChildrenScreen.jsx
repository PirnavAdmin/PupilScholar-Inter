import React from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useParent } from '../context/ParentContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentChildrenScreen({ navigation }) {
  const { childrenList, activeChildId, selectChild, loading, refreshChildren } =
    useParent();

  return (
    <View style={styles.container}>
      <FlatList
        data={childrenList}
        keyExtractor={(item) => String(item.studentId || item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshChildren} />
        }
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>
            Enrolled Children ({childrenList.length})
          </Text>
        }
        renderItem={({ item }) => {
          const id = item.studentId || item.id;
          const isActive = String(id) === String(activeChildId);
          return (
            <Card
              style={[styles.card, isActive && styles.activeCard]}
              padding={spacing.md}
            >
              <View style={styles.topRow}>
                <View style={styles.avatar}>
                  <Text style={styles.initial}>
                    {(item.name || 'S').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.department} • {item.semester} • Roll: {item.rollNumber}
                  </Text>
                  <Text style={styles.meta}>
                    Adm: {item.admissionNumber} • Section: {item.section}
                  </Text>
                </View>
                <Badge
                  text={isActive ? 'Viewing' : 'Enrolled'}
                  variant={isActive ? 'success' : 'neutral'}
                />
              </View>

              <View style={styles.statsRow}>
                <Text style={styles.statText}>
                  Attendance: {item.attendanceRate}%
                </Text>
                <Text style={styles.statText}>SGPA: {item.sgpa}</Text>
                <Text style={styles.statText}>
                  Due: ₹{Number(item.pendingDue || 0).toLocaleString('en-IN')}
                </Text>
              </View>

              {!isActive && (
                <Button
                  title="Switch to This Child"
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    selectChild(id);
                    navigation.navigate('ParentDashboard');
                  }}
                  style={{ marginTop: spacing.sm }}
                />
              )}
            </Card>
          );
        }}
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
  activeCard: {
    borderWidth: 1.5,
    borderColor: colors.success,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  initial: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
});
