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
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const REMEMBERED_IDENTIFIER_KEY = '@pupilscholar_remembered_identifier';

export default function LoginScreen({ navigation, onLogin }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(REMEMBERED_IDENTIFIER_KEY)
      .then((savedIdentifier) => {
        if (mounted && savedIdentifier) {
          setIdentifier(savedIdentifier);
          setRemember(true);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const validate = () => {
    const nextErrors = {};
    if (!identifier.trim()) nextErrors.identifier = 'Email or mobile number is required';
    if (!password) nextErrors.password = 'Password is required';
    else if (password.length < 4) nextErrors.password = 'Password must be at least 4 characters';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async () => {
    if (isLoading || !validate()) return;
    setIsLoading(true);
    try {
      if (onLogin) {
        // The backend identifies the portal from the credentials and returns
        // the role used by the existing role-based navigation.
        await onLogin({ role: 'STUDENT', identifier: identifier.trim(), password });
      } else {
        navigation?.replace('MainDrawer', {
          user: { role: 'STUDENT', identifier: identifier.trim(), name: 'Student' },
        });
      }
      try {
        if (remember) {
          await AsyncStorage.setItem(REMEMBERED_IDENTIFIER_KEY, identifier.trim());
        } else {
          await AsyncStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
        }
      } catch {
        // Remembering the identifier is optional and must not block sign in.
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials. Please try again.');
    } finally {
      setIsLoading(false);
    }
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
            <Text style={styles.intro}>Use your registered email address.</Text>

            <Input
              label="Email Address"
              placeholder="Enter your Email Address"
              value={identifier}
              onChangeText={(value) => {
                setIdentifier(value);
                if (errors.identifier) setErrors((current) => ({ ...current, identifier: null }));
              }}
              icon="mail"
              keyboardType="email-address"
              error={errors.identifier}
              autoCapitalize="none"
              autoComplete="username"
              returnKeyType="next"
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errors.password) setErrors((current) => ({ ...current, password: null }));
              }}
              isPassword
              icon="lock-closed"
              error={errors.password}
              autoComplete="current-password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <View style={styles.optionsRow}>
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remember }}
                activeOpacity={0.75}
                onPress={() => setRemember((value) => !value)}
                style={styles.rememberButton}
              >
                <View style={[styles.checkbox, remember && styles.checkboxChecked]}>
                  {remember && <Ionicons name="checkmark" size={15} color={colors.white} />}
                </View>
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>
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

          <Text style={styles.footerText}>PupilScholar Cloud  ·  Secure Campus Network</Text>
        </View>
      </ScrollView>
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
  rememberButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
  },
  checkbox: {
    width: 21,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  checkboxChecked: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondary,
  },
  rememberText: {
    color: colors.text,
    fontSize: 14,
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
});
