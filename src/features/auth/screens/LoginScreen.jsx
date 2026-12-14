import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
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
  WARDEN: 'WardenPortal',
  INVENTORY: 'InventoryPortal',
  CANTEEN_MANAGER: 'CanteenManagerPortal',
  CASHIER: 'CashierPortal',
  CANTEEN_STAFF: 'CanteenStaffPortal',
  SUPER_ADMIN: 'SuperAdminPortal',
  FACULTY: 'FacultyPortal',
  NON_TEACHING: 'NonTeachingPortal',
  PARENT: 'ParentPortal',
  PRINCIPAL: 'PrincipalPortal',
  EXAM_CELL: 'ExamCellPortal',
  STUDENT: 'MainDrawer',
  ADMIN: 'AdminPortal',
};

/**
 * Unified Login Screen
 * - Authenticates with ID / Email / Mobile + Password
 * - Automatically redirects to the portal assigned by backend credentials
 * - Offers Save / Not Now credential prompt for local auto-fill + OS cloud autofill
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
    if (isLoading || !validate()) return;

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
    <>
      <StatusBar style="dark" backgroundColor="#F3F8FB" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <View style={styles.content}>
            <View style={styles.branding}>
              <View style={styles.brandMark}>
                <Image
                  source={require('../../../../assets/icon.png')}
                  style={styles.brandImage}
                  accessibilityLabel="PupilScholar Inter"
                />
              </View>
              <Text style={styles.brandName}>PupilScholar-Inter</Text>
              <Text style={styles.brandSubtitle}>College & Fleet Management System</Text>
            </View>

            <Card style={styles.formCard} padding={spacing.lg}>
              <Text style={styles.eyebrow}>WELCOME BACK</Text>
              <Text style={styles.heading}>Sign in to PupilScholar</Text>
              <Text style={styles.intro}>
                Enter your credentials to continue to your assigned portal.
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
                icon="mail-outline"
                keyboardType="email-address"
                error={errors.identifier}
                autoCapitalize="none"
                autoComplete="username"
                textContentType="username"
                importantForAutofill="yes"
                returnKeyType="next"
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
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />

              <View style={styles.optionsRow}>
                {hasSavedCredentials ? (
                  <TouchableOpacity onPress={handleClearSaved} style={styles.clearSavedBtn}>
                    <Ionicons name="trash-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.clearSavedText}>Clear saved</Text>
                  </TouchableOpacity>
                ) : (
                  <View />
                )}

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() =>
                    Alert.alert(
                      'Password Reset',
                      'Please contact your college or transport administrator to reset your password.'
                    )
                  }
                  hitSlop={8}
                >
                  <Text style={styles.forgotPasswordText}>Forgot password?</Text>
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
    </>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#F3F8FB',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  branding: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  brandMark: {
    width: 94,
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: '#D9EAF0',
    backgroundColor: colors.white,
    marginBottom: spacing.md,
    shadowColor: '#0F3D59',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  brandImage: {
    width: 66,
    height: 66,
    borderRadius: 15,
  },
  brandName: {
    color: colors.primary,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  brandSubtitle: {
    ...typography.subtitle,
    marginTop: 5,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#E4EDF2',
    padding: spacing.lg,
    shadowColor: '#17324D',
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 5,
  },
  eyebrow: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.7,
    marginBottom: spacing.xs,
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginBottom: 5,
  },
  intro: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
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
    color: colors.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  loginButton: {
    minHeight: 58,
    marginTop: spacing.xs,
    borderRadius: borderRadius.md,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: spacing.xl,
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
