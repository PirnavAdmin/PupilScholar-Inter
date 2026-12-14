import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import Cms3DIcon from './Cms3DIcon';
import { colors } from '../../../utils/theme';

export default function FacultyNotificationBell({ navigation }) {
  const { unreadNotifications, setUnreadNotifications } = useFaculty();

  useEffect(() => {
    let active = true;
    const syncCount = async () => {
      try {
        const res = await facultyApi.getUnreadNotificationCount();
        const cnt = Number(
          res?.data?.unreadCount ?? res?.data?.count ?? res?.unreadCount ?? res?.data
        );
        if (active && Number.isFinite(cnt) && cnt >= 0) {
          setUnreadNotifications(cnt);
        }
      } catch {
        // non-blocking unread badge sync
      }
    };
    syncCount();
    const timer = setInterval(syncCount, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [setUnreadNotifications]);

  const handleOpenScreen = () => {
    if (!navigation) return;
    navigation.navigate('FacultyNotifications');
  };

  return (
    <TouchableOpacity
      onPress={handleOpenScreen}
      style={styles.bellBtn}
      accessibilityLabel="Notifications"
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
    >
      <View style={styles.bellIconPill}>
        <Cms3DIcon name="notifications" size={19} />
      </View>
      {unreadNotifications > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadNotifications > 99 ? '99+' : unreadNotifications}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bellBtn: {
    position: 'relative',
  },
  bellIconPill: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9.5,
    fontWeight: '800',
  },
});
