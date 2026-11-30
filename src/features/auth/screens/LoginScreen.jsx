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

/**
 * Login Screen
 * Features:
 * - Role selection tabs (Student / Faculty / Admin)
 * - TextInput for ID and Password with validation
 * - Authentication state handling
 */
export default function LoginScreen({ navigation, onLogin }) {
  const [role, setRole] = useState('STUDENT'); // 'STUDENT' | 'FACULTY' | 'ADMIN'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Clear errors when role changes
  useEffect(() => {
    setErrors({});
  }, [role]);

  const validate = () => {
    const newErrors = {};
    if (!identifier.trim()) {
      newErrors.identifier =
        role === 'STUDENT' ? 'Roll Number is required' : 'Faculty / Staff ID is required';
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
        // Fallback direct navigation
        navigation.replace('MainDrawer', {
          user: { role, identifier, name: 'Ponnapula Naveen' },
        });
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials. Please try again.');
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
          <Text style={styles.subtitle}>Intermediate College Management System</Text>
        </View>

        {/* Main Card with Form */}
        <Card style={styles.formCard} padding={spacing.lg}>
          {/* Role Selection Tabs */}
          <View style={styles.roleTabsContainer}>
            {['STUDENT', 'FACULTY', 'ADMIN'].map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setRole(item)}
                style={[
                  styles.roleTab,
                  role === item && styles.roleTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.roleTabText,
                    role === item && styles.roleTabTextActive,
                  ]}
                >
                  {item.charAt(0) + item.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Input Fields */}
          <Input
            label={role === 'STUDENT' ? 'Roll / Hall Ticket Number' : 'Employee ID'}
            placeholder={role === 'STUDENT' ? 'e.g. 24021001' : 'e.g. FAC-102'}
            value={identifier}
            onChangeText={(text) => {
              setIdentifier(text);
              if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: null }));
            }}
            icon="person-outline"
            error={errors.identifier}
            autoCapitalize="characters"
          />

          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
            }}
            isPassword
            icon="lock-closed-outline"
            error={errors.password}
          />

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => Alert.alert('Password Reset', 'Please contact your college administrator to reset your password.')}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={isLoading}
            variant="primary"
            size="lg"
            style={styles.loginButton}
          />
        </Card>

        {/* Footer Note */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>PupilScholar Cloud • Secure Campus Network</Text>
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
  roleTabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  roleTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  roleTabActive: {
    backgroundColor: colors.primary,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  roleTabTextActive: {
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
