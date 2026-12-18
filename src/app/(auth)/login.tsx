import { Link } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { LogoMark } from '@/components/ui/svg/LogoMark';
import { Layout, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/api';
import { useThemeColors, useUiStore } from '@/store/uiStore';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const colors = useThemeColors();
  const loginWithEmail = useUiStore((state) => state.loginWithEmail);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    let valid = true;

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Masukkan alamat email yang valid.');
      valid = false;
    } else {
      setEmailError(undefined);
    }

    if (!password) {
      setPasswordError('Password wajib diisi.');
      valid = false;
    } else {
      setPasswordError(undefined);
    }

    if (!valid) return;

    setSubmitError(undefined);
    setLoading(true);
    try {
      await loginWithEmail(trimmedEmail, password);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Gagal masuk. Periksa koneksi ke server.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.main}>
            {/* Header LogoMark + Judul */}
            <View style={styles.header}>
              <LogoMark size={44} />
              <View style={styles.headerText}>
                <Text
                  style={[
                    Typography.headlineMd,
                    styles.centeredText,
                    { color: colors.textPure },
                  ]}
                >
                  FX Intelligence
                </Text>
                <Text
                  style={[
                    Typography.bodySm,
                    styles.centeredText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Masuk untuk melanjutkan rencana dan obrolanmu.
                </Text>
              </View>
            </View>

            {/* Form Login */}
            <View style={styles.form}>
              <TextField
                label="Email"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError(undefined);
                  if (submitError) setSubmitError(undefined);
                }}
                placeholder="rizky@contoh.id"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={emailError}
              />

              <TextField
                label="Password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (passwordError) setPasswordError(undefined);
                  if (submitError) setSubmitError(undefined);
                }}
                placeholder="Masukkan password"
                isPassword
                autoComplete="current-password"
                error={passwordError}
              />

              {submitError ? (
                <View style={styles.errorBanner}>
                  <Icon name="circle-info" variant="solid" size={14} color={colors.textPure} />
                  <Text style={[Typography.monoXs, { color: colors.textPure, flex: 1 }]}>
                    {submitError}
                  </Text>
                </View>
              ) : null}

              <Button
                label="Masuk"
                variant="primary"
                fullWidth
                loading={loading}
                onPress={() => void handleLogin()}
              />
            </View>
          </View>

          {/* Footer Ajakan Daftar */}
          <View style={styles.footer}>
            <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
              Belum punya akun?{' '}
            </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable
                hitSlop={10}
                style={styles.inlineLink}
                accessibilityRole="link"
                accessibilityLabel="Daftar"
              >
                <Text
                  style={[
                    Typography.bodySm,
                    styles.linkText,
                    { color: colors.textPure },
                  ]}
                >
                  Daftar
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutterXl,
    paddingVertical: Spacing.section,
  },
  main: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.section,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  headerText: {
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  centeredText: {
    textAlign: 'center',
  },
  form: {
    gap: Spacing.gutterLg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  footer: {
    paddingTop: Spacing.gutterLg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: Layout.minTouchTarget,
  },
  inlineLink: {
    minHeight: Layout.minTouchTarget,
    justifyContent: 'center',
  },
  linkText: {
    textDecorationLine: 'underline',
  },
});
