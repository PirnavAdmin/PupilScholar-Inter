import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const ROLES = [
  {
    key: 'STUDENT',
    label: 'Student',
    icon: 'school-outline',
    idLabel: 'Roll Number / Email',
    placeholder: 'e.g. 24021001',
  },
  {
    key: 'FACULTY',
    label: 'Teaching Staff',
    icon: 'people-outline',
    idLabel: 'Faculty ID / Email',
    placeholder: 'e.g. FAC-102',
  },
  {
    key: 'NON_TEACHING',
    label: 'Non-Teaching',
    icon: 'briefcase-outline',
    idLabel: 'Staff ID / Email',
    placeholder: 'e.g. NTS-001',
  },
  {
    key: 'TRANSPORT_MANAGER',
    label: 'Transport Mgr',
    icon: 'git-network-outline',
    idLabel: 'Manager ID / Email',
    placeholder: 'e.g. TM-201',
  },
  {
    key: 'DRIVER',
    label: 'Bus Driver',
    icon: 'bus-outline',
    idLabel: 'Driver ID / Mobile',
    placeholder: 'e.g. DRV-101',
  },
  {
    key: 'PARENT',
    label: 'Parent',
    icon: 'people-circle-outline',
    idLabel: 'Parent Email / Mobile',
    placeholder: 'e.g. parent@college.edu',
  },
  {
    key: 'PRINCIPAL',
    label: 'Principal',
    icon: 'ribbon-outline',
    idLabel: 'Principal ID / Email',
    placeholder: 'e.g. principal@pirnav.edu',
  },
  {
    key: 'EXAM_CELL',
    label: 'Exam Cell',
    icon: 'document-text-outline',
    idLabel: 'Exam Incharge ID / Email',
    placeholder: 'e.g. examcell@pirnav.edu',
  },
];

/**
 * Login Screen
 * Features:
 * - Role selection grid (Student, Teaching Staff, Transport Manager, Driver)
 * - TextInput for ID/Email/Mobile and Password with validation
 * - Authentication state handling via AuthContext
 */
export default function LoginScreen({ navigation, onLogin }) {
  const [role, setRole] = useState('TRANSPORT_MANAGER');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const selectedRoleConfig = ROLES.find((r) => r.key === role) || ROLES[0];

  useEffect(() => {
    setErrors({});
  }, [role]);

  const validate = () => {
    const newErrors = {};
    if (!identifier.trim()) {
      newErrors.identifier = `${selectedRoleConfig.label} ID or email is required`;
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 4) {
      newErrors.password = 'Password must be at least 4 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      if (onLogin) {
        await onLogin({ role, identifier, password });
      } else {
        const targetDrawer =
          role === 'DRIVER'
            ? 'DriverDrawer'
            : role === 'TRANSPORT_MANAGER'
            ? 'TransportManagerDrawer'
            : role === 'FACULTY'
            ? 'FacultyPortal'
            : role === 'NON_TEACHING'
            ? 'NonTeachingPortal'
            : role === 'PARENT'
            ? 'ParentPortal'
            : role === 'PRINCIPAL'
            ? 'PrincipalPortal'
            : role === 'EXAM_CELL'
            ? 'ExamCellPortal'
            : 'MainDrawer';
        navigation.replace(targetDrawer, {
          user: { role, identifier, name: selectedRoleConfig.label },
        });
      }
    } catch (error) {
      Alert.alert(
        'Login Failed',
        error.message || 'Invalid credentials. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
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
        {/* Top Branding Section */}
        <View style={styles.headerContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="school" size={44} color={colors.white} />
          </View>
          <Text style={styles.title}>PupilScholar-Inter</Text>
          <Text style={styles.subtitle}>
            College & Fleet Management System
          </Text>
        </View>

        {/* Main Card with Form */}
        <Card style={styles.formCard} padding={spacing.lg}>
          <Text style={styles.roleHeading}>Select Portal</Text>

          {/* 2x2 Role Selector Grid */}
          <View style={styles.roleGrid}>
            {ROLES.map((item) => {
              const isSelected = role === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => setRole(item.key)}
                  activeOpacity={0.8}
                  style={[
                    styles.roleCard,
                    isSelected && styles.roleCardActive,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={isSelected ? colors.white : colors.primary}
                  />
                  <Text
                    style={[
                      styles.roleCardText,
                      isSelected && styles.roleCardTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Input Fields */}
          <Input
            label={selectedRoleConfig.idLabel}
            placeholder={selectedRoleConfig.placeholder}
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
          />

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() =>
              Alert.alert(
                'Password Reset',
                'Please contact your college or transport administrator to reset your password.'
              )
            }
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <Button
            title={`Sign In as ${selectedRoleConfig.label}`}
            onPress={handleLogin}
            loading={isLoading}
            variant="primary"
            size="lg"
            style={styles.loginButton}
          />
        </Card>

        {/* Footer Note */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>
            PupilScholar Cloud • Secure Campus Network
          </Text>
        </View>
      </ScrollView>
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
  roleHeading: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs + 2,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.xs + 2,
  },
  roleCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  roleCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleCardText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  roleCardTextActive: {
    color: colors.white,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginVertical: spacing.sm,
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
});
