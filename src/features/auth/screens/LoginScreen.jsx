import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { normalizeUserRole } from '../../../services/api';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const ROLE_DRAWER_MAP = {
  DRIVER: 'DriverDrawer',
  TRANSPORT_MANAGER: 'TransportManagerDrawer',
  FACULTY: 'FacultyPortal',
  NON_TEACHING: 'NonTeachingPortal',
  PARENT: 'ParentPortal',
  PRINCIPAL: 'PrincipalPortal',
  EXAM_CELL: 'ExamCellPortal',
  STUDENT: 'MainDrawer',
  ADMIN: 'MainDrawer',
};

/**
 * Unified Login Screen
 * - Authenticates with ID / Email / Mobile + Password
 * - Automatically redirects to the portal assigned by backend credentials
 * - Offers Save / Don't Save credential prompt for local auto-fill + OS cloud autofill
 */
export default function LoginScreen({ navigation, onLogin }) {
  const { login: contextLogin, completeLogin } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [hasSavedCredentials, setHasSavedCredentials] = useState(false);

  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [pendingAuthResult, setPendingAuthResult] = useState(null);
  const [pendingCredentials, setPendingCredentials] = useState(null);
  const [isFinalizing, setIsFinalizing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSavedCredentials() {
      const saved = await storage.getSavedCredentials();
      if (active && saved?.identifier && saved?.password) {
        setIdentifier(saved.identifier);
        setPassword(saved.password);
        setHasSavedCredentials(true);
      }
    }
    loadSavedCredentials();
    return () => {
      active = false;
    };
  }, []);

  const validate = () => {
    const newErrors = {};
    if (!identifier.trim()) {
      newErrors.identifier = 'User ID, email, or mobile is required';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 4) {
      newErrors.password = 'Password must be at least 4 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const finalizePortalRedirect = async (authResult) => {
    if (completeLogin && authResult?.token) {
      await completeLogin(authResult);
      return;
    }
    const resolvedRole = normalizeUserRole(authResult?.user?.role);
    const targetRoute = ROLE_DRAWER_MAP[resolvedRole] || 'MainDrawer';
    navigation.replace(targetRoute, {
      user: authResult?.user || { role: resolvedRole, identifier },
    });
  };

  const handleLogin = async () => {
    if (!validate()) return;

    const cleanIdentifier = identifier.trim();
    const loginFn = onLogin || contextLogin;
    setIsLoading(true);
    try {
      const authResult = await loginFn({
        identifier: cleanIdentifier,
        password,
        deferCommit: true,
      });

      const saved = await storage.getSavedCredentials();
      const matchesSaved =
        saved &&
        saved.identifier === cleanIdentifier &&
        saved.password === password;

      if (matchesSaved) {
        await finalizePortalRedirect(authResult);
        return;
      }

      setPendingAuthResult(authResult);
      setPendingCredentials({ identifier: cleanIdentifier, password });
      setSaveModalVisible(true);
    } catch (error) {
      Alert.alert(
        'Login Failed',
        error?.message || 'Invalid credentials. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveChoice = async (shouldSave) => {
    if (isFinalizing) return;
    setIsFinalizing(true);
    try {
      if (shouldSave && pendingCredentials) {
        await storage.saveSavedCredentials(pendingCredentials);
        setHasSavedCredentials(true);
      }
      setSaveModalVisible(false);
      if (pendingAuthResult) {
        await finalizePortalRedirect(pendingAuthResult);
      }
    } catch (error) {
      Alert.alert('Login Error', error?.message || 'Unable to open portal.');
    } finally {
      setIsFinalizing(false);
      setPendingAuthResult(null);
      setPendingCredentials(null);
    }
  };

  const handleClearSaved = async () => {
    await storage.clearSavedCredentials();
    setHasSavedCredentials(false);
    setIdentifier('');
    setPassword('');
    setErrors({});
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="school" size={42} color={colors.white} />
          </View>
          <Text style={styles.title}>PupilScholar-Inter</Text>
          <Text style={styles.subtitle}>College & Fleet Management System</Text>
        </View>

        <Card style={styles.formCard} padding={spacing.lg}>
          <Text style={styles.cardHeading}>Sign In</Text>
          <Text style={styles.cardSubheading}>
            Enter your credentials to continue to your assigned portal
          </Text>

          <Input
            label="ID / Email / Mobile"
            placeholder="Enter your ID, email, or mobile"
            value={identifier}
            onChangeText={(text) => {
              setIdentifier(text);
              if (errors.identifier) {
                setErrors((prev) => ({ ...prev, identifier: null }));
              }
            }}
            icon="person-outline"
            error={errors.identifier}
            autoCapitalize="none"
            autoComplete="username"
            textContentType="username"
            importantForAutofill="yes"
          />

          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: null }));
              }
            }}
            isPassword
            icon="lock-closed-outline"
            error={errors.password}
            autoComplete="current-password"
            textContentType="password"
            importantForAutofill="yes"
          />

          <View style={styles.helperRow}>
            {hasSavedCredentials ? (
              <TouchableOpacity onPress={handleClearSaved} style={styles.clearSavedBtn}>
                <Ionicons name="trash-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.clearSavedText}>Clear saved</Text>
              </TouchableOpacity>
            ) : (
              <View />
            )}

            <TouchableOpacity
              onPress={() =>
                Alert.alert(
                  'Password Reset',
                  'Please contact your college or transport administrator to reset your password.'
                )
              }
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={isLoading}
            variant="primary"
            size="lg"
            style={styles.loginButton}
          />
        </Card>

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>
            PupilScholar Cloud • Secure Campus Network
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={saveModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => handleSaveChoice(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.modalIconWrap}>
                  <Ionicons name="key-outline" size={20} color={colors.primary} />
                </View>
                <Text style={styles.modalTitle}>Save password?</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleSaveChoice(false)}
                disabled={isFinalizing}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.credPreviewCard}>
              <View style={styles.credPreviewRow}>
                <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
                <Text
                  style={styles.credPreviewText}
                  numberOfLines={1}
                  ellipsizeMode="middle"
                >
                  {pendingCredentials?.identifier}
                </Text>
              </View>
              <View style={styles.credDivider} />
              <View style={styles.credPreviewRow}>
                <Ionicons name="lock-closed-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.credPasswordDots}>••••••••••</Text>
              </View>
            </View>

            <Text style={styles.modalBody}>
              Auto-fill your credentials on future logins.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtnSecondary}
                onPress={() => handleSaveChoice(false)}
                disabled={isFinalizing}
              >
                <Text style={styles.modalBtnSecondaryText}>Not Now</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnPrimary}
                onPress={() => handleSaveChoice(true)}
                disabled={isFinalizing}
              >
                <Text style={styles.modalBtnPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.header,
    color: colors.primary,
    marginBottom: 4,
  },
  subtitle: {
    ...typography.subtitle,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
  },
  cardHeading: {
    ...typography.title,
    color: colors.text,
    marginBottom: 4,
  },
  cardSubheading: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  helperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  clearSavedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  clearSavedText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  forgotPasswordText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '600',
  },
  loginButton: {
    marginTop: spacing.sm,
  },
  footerContainer: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  modalIconWrap: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...typography.subtitle,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  credPreviewCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm + 2,
  },
  credPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
  },
  credDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  credPreviewText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  credPasswordDots: {
    fontSize: 14,
    letterSpacing: 2,
    color: colors.textSecondary,
  },
  modalBody: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md + 2,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  modalBtnSecondary: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  modalBtnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  modalBtnPrimary: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  modalBtnPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
});
