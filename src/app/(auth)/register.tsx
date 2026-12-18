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

export default function RegisterScreen() {
  const colors = useThemeColors();
  const registerWithEmail = useUiStore((state) => state.registerWithEmail);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const handleRegister = async () => {
    const nextErrors: typeof errors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Nama lengkap minimal 2 karakter.';
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Masukkan alamat email yang valid.';
    }
    if (password.length < 8 || password.length > 72) {
      nextErrors.password = 'Password harus 8 hingga 72 karakter.';
    }
    if (!confirmPassword || confirmPassword !== password) {
      nextErrors.confirmPassword = 'Konfirmasi password tidak sama.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitError(undefined);
    setLoading(true);
    try {
      await registerWithEmail(trimmedName, trimmedEmail, password);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Gagal mendaftar. Periksa koneksi ke server.',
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
                  Buat akun baru
                </Text>
                <Text
                  style={[
                    Typography.bodySm,
                    styles.centeredText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Mulai atur tugas dan obrolanmu dengan FX Intelligence.
                </Text>
              </View>
            </View>

            {/* Form Register 4 Field */}
            <View style={styles.form}>
              <TextField
                label="Nama lengkap"
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  if (errors.fullName) setErrors((e) => ({ ...e, fullName: undefined }));
                }}
                placeholder="Rizky Pratama"
                autoComplete="name"
                error={errors.fullName}
              />

              <TextField
                label="Email"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
                }}
                placeholder="rizky@contoh.id"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={errors.email}
              />

              <TextField
                label="Password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
                }}
                placeholder="Minimal 8 karakter"
                isPassword
                autoComplete="new-password"
                error={errors.password}
              />

              <TextField
                label="Konfirmasi password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword) {
                    setErrors((e) => ({ ...e, confirmPassword: undefined }));
                  }
                }}
                placeholder="Ulangi password"
                isPassword
                autoComplete="new-password"
                error={errors.confirmPassword}
              />

              {submitError ? (
                <View style={styles.errorBanner}>
                  <Icon name="circle-info" variant="solid" size={14} color={colors.textPure} />
                  <Text style={[Typography.monoXs, { color: colors.textPure, flex: 1 }]}>
                    {submitError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.submitWrap}>
                <Button
                  label="Daftar"
                  variant="primary"
                  fullWidth
                  loading={loading}
                  onPress={() => void handleRegister()}
                />
              </View>
            </View>
          </View>

          {/* Footer Ajakan Masuk */}
          <View style={styles.footer}>
            <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
              Sudah punya akun?{' '}
            </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable
                hitSlop={10}
                style={styles.inlineLink}
                accessibilityRole="link"
                accessibilityLabel="Masuk"
              >
                <Text
                  style={[
                    Typography.bodySm,
                    styles.linkText,
                    { color: colors.textPure },
                  ]}
                >
                  Masuk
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
    gap: Spacing.gutterXl,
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
    gap: Spacing.gutterMd,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  submitWrap: {
    marginTop: Spacing.gutterXs,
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
