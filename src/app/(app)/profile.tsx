import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { APP_INFO } from '@/lib/information';
import { ApiError, apiPost, getStoredRefreshToken } from '@/services/api';
import { useChatStore } from '@/store/chatStore';
import { useTodoStore } from '@/store/todoStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';

/**
 * Layar Profil & Pengaturan FX Intelligence:
 * - Ubah nama & ganti password lewat API
 * - Tema Gelap/Terang
 * - Pengaturan Notifikasi: Pengingat tugas & Ringkasan harian (07.30 & 20.00)
 * - Keluar & Hapus akun
 */
export default function ProfileSettingsScreen() {
  const colors = useThemeColors();
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const user = useUiStore((state) => state.user);
  const updateProfileName = useUiStore((state) => state.updateProfileName);
  const logoutSession = useUiStore((state) => state.logoutSession);
  const deleteAccount = useUiStore((state) => state.deleteAccount);

  const reminderTasksEnabled = useUiStore((state) => state.reminderTasksEnabled);
  const reminderDigestEnabled = useUiStore((state) => state.reminderDigestEnabled);
  const aiPersonalization = useUiStore((state) => state.aiPersonalization);
  const setReminderTasksEnabled = useUiStore((state) => state.setReminderTasksEnabled);
  const setReminderDigestEnabled = useUiStore((state) => state.setReminderDigestEnabled);
  const requestAndEnableReminders = useUiStore((state) => state.requestAndEnableReminders);

  const resetChat = useChatStore((state) => state.resetChat);
  const resetTodos = useTodoStore((state) => state.resetTodos);

  const [editNameVisible, setEditNameVisible] = useState(false);
  const [nameInput, setNameInput] = useState(user.name);
  const [nameError, setNameError] = useState<string | undefined>();
  const [savingName, setSavingName] = useState(false);

  const [changePwVisible, setChangePwVisible] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwFeedback, setPwFeedback] = useState<string | undefined>();
  const [savingPw, setSavingPw] = useState(false);

  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [deleteError, setDeleteError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  const isDark = theme === 'dark';

  const handleSaveName = async () => {
    if (nameInput.trim().length < 2) {
      setNameError('Nama minimal 2 karakter.');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(nameInput);
      setNameError(undefined);
      setEditNameVisible(false);
    } catch (err) {
      setNameError(err instanceof ApiError ? err.message : 'Gagal mengubah nama.');
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePassword = async () => {
    if (!oldPw || newPw.length < 8 || newPw.length > 72) {
      setPwFeedback('Password lama wajib diisi dan password baru 8–72 karakter.');
      return;
    }
    setSavingPw(true);
    try {
      const currentRefreshToken = await getStoredRefreshToken();
      await apiPost('/users/me/change-password', {
        currentPassword: oldPw,
        newPassword: newPw,
        ...(currentRefreshToken ? { currentRefreshToken } : {}),
      });
      setOldPw('');
      setNewPw('');
      setPwFeedback(undefined);
      setChangePwVisible(false);
    } catch (err) {
      setPwFeedback(
        err instanceof ApiError ? err.message : 'Gagal memperbarui password.',
      );
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    resetChat();
    resetTodos();
    await logoutSession();
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError(undefined);
    try {
      if (user.hasPassword !== false) {
        if (!deletePw) {
          setDeleteError('Masukkan password untuk konfirmasi.');
          setDeleting(false);
          return;
        }
        await deleteAccount({ password: deletePw });
      } else {
        await deleteAccount({ confirm: 'HAPUS' });
      }
      resetChat();
      resetTodos();
      setDeleteConfirmVisible(false);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError ? err.message : 'Gagal menghapus akun.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.navigate('/(app)')}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Icon name="arrow-left" variant="solid" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[Typography.titleSm, { color: colors.textPure }]}>
          Profil &amp; Pengaturan
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBlocks}>
          {/* Identitas Pengguna */}
          <View style={styles.identityBlock}>
            <Avatar name={user.name} size={64} />
            <View style={styles.identityText}>
              <Text style={[Typography.headlineMd, { color: colors.textPure }]}>
                {user.name}
              </Text>
              <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
                {user.email}
              </Text>
              <Text style={[Typography.monoXs, { color: colors.textTertiary }]}>
                {user.timezone}
              </Text>
            </View>
          </View>

          {/* Grup 1: AKUN */}
          <View style={styles.section}>
            <Text style={[Typography.monoXs, styles.sectionTitle, { color: colors.textSecondary }]}>
              AKUN
            </Text>
            <View
              style={[
                styles.groupCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: Radius.md,
                },
              ]}
            >
              <SettingsRow
                label="Ubah nama"
                showDivider
                onPress={() => {
                  setNameInput(user.name);
                  setNameError(undefined);
                  setEditNameVisible(true);
                }}
              />
              <SettingsRow
                label="Ganti password"
                onPress={() => {
                  setPwFeedback(undefined);
                  setChangePwVisible(true);
                }}
              />
            </View>
          </View>

          {/* Grup 2: PENGINGAT */}
          <View style={styles.section}>
            <Text style={[Typography.monoXs, styles.sectionTitle, { color: colors.textSecondary }]}>
              PENGINGAT
            </Text>
            <View
              style={[
                styles.groupCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: Radius.md,
                },
              ]}
            >
              <SettingsRow
                label="Pengingat tugas"
                showDivider
                rightElement={
                  <View style={styles.themeControls}>
                    <Icon name="bell" variant="regular" size={16} color={colors.textSecondary} />
                    <Toggle
                      value={reminderTasksEnabled}
                      onValueChange={(next) => {
                        if (next) void requestAndEnableReminders();
                        setReminderTasksEnabled(next);
                      }}
                      accessibilityLabel="Aktifkan pengingat tugas"
                    />
                  </View>
                }
              />

              <SettingsRow
                label="Ringkasan harian (07.30 & 20.00)"
                rightElement={
                  <View style={styles.themeControls}>
                    <Icon
                      name="calendar-days"
                      variant="regular"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Toggle
                      value={reminderDigestEnabled}
                      onValueChange={(next) => {
                        if (next) void requestAndEnableReminders();
                        setReminderDigestEnabled(next);
                      }}
                      accessibilityLabel="Aktifkan ringkasan harian"
                    />
                  </View>
                }
              />
            </View>
          </View>

          {/* Grup 3: PREFERENSI */}
          <View style={styles.section}>
            <Text style={[Typography.monoXs, styles.sectionTitle, { color: colors.textSecondary }]}>
              PREFERENSI
            </Text>
            <View
              style={[
                styles.groupCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: Radius.md,
                },
              ]}
            >
              <SettingsRow
                label="Personalisasi AI"
                subtitleMono={`${aiPersonalization.aiName} · ${aiPersonalization.languageStyle}`}
                showDivider
                onPress={() => router.push('/(app)/personalization')}
              />

              <SettingsRow
                label="Tema"
                subtitleMono={isDark ? 'Gelap' : 'Terang'}
                showDivider
                rightElement={
                  <View style={styles.themeControls}>
                    <Icon
                      name={isDark ? 'moon' : 'sun'}
                      variant="regular"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Toggle
                      value={isDark}
                      onValueChange={() => toggleTheme()}
                      accessibilityLabel="Ubah tema Gelap atau Terang"
                    />
                  </View>
                }
              />

              <SettingsRow
                label="Bahasa"
                valueText="Indonesia"
                showDivider
                onPress={() => {}}
              />

              <SettingsRow
                label="Tentang aplikasi"
                valueMono={`v${APP_INFO.version}`}
                onPress={() => router.push('/(app)/about')}
              />
            </View>
          </View>
        </View>

        {/* Aksi Bawah */}
        <View style={styles.footer}>
          <Button
            label="Keluar"
            variant="secondary"
            leftIcon="right-from-bracket"
            leftIconVariant="solid"
            iconSize={16}
            fullWidth
            onPress={() => void handleLogout()}
          />

          <Button
            label="Hapus akun"
            variant="ghost"
            leftIcon="trash-can"
            leftIconVariant="regular"
            iconSize={16}
            underline
            onPress={() => {
              setDeletePw('');
              setDeleteError(undefined);
              setDeleteConfirmVisible(true);
            }}
          />
        </View>
      </ScrollView>

      {/* BottomSheet Ubah Nama */}
      <BottomSheet
        visible={editNameVisible}
        onClose={() => setEditNameVisible(false)}
        title="Ubah Nama"
      >
        <TextField
          label="Nama tampilan"
          value={nameInput}
          onChangeText={(text) => {
            setNameInput(text);
            if (nameError) setNameError(undefined);
          }}
          placeholder="Nama kamu"
          error={nameError}
        />
        <Button
          label="Simpan Nama"
          variant="primary"
          fullWidth
          loading={savingName}
          onPress={() => void handleSaveName()}
        />
      </BottomSheet>

      {/* BottomSheet Ganti Password */}
      <BottomSheet
        visible={changePwVisible}
        onClose={() => setChangePwVisible(false)}
        title="Ganti Password"
      >
        <TextField
          label="Password saat ini"
          value={oldPw}
          onChangeText={setOldPw}
          placeholder="Masukkan password saat ini"
          isPassword
        />
        <TextField
          label="Password baru"
          value={newPw}
          onChangeText={setNewPw}
          placeholder="Minimal 8 karakter"
          isPassword
          error={pwFeedback}
        />
        <Button
          label="Perbarui Password"
          variant="primary"
          fullWidth
          loading={savingPw}
          onPress={() => void handleSavePassword()}
        />
      </BottomSheet>

      {/* BottomSheet Konfirmasi Hapus Akun */}
      <BottomSheet
        visible={deleteConfirmVisible}
        onClose={() => setDeleteConfirmVisible(false)}
        title="Hapus Akun"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          Akun dan seluruh data tugas serta riwayat obrolan akan dihapus permanen.
        </Text>
        {user.hasPassword !== false ? (
          <TextField
            label="Konfirmasi password"
            value={deletePw}
            onChangeText={setDeletePw}
            placeholder="Masukkan password kamu"
            isPassword
            error={deleteError}
          />
        ) : deleteError ? (
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            {deleteError}
          </Text>
        ) : null}
        <View style={styles.confirmButtons}>
          <View style={styles.confirmBtnHalf}>
            <Button
              label="Batal"
              variant="secondary"
              fullWidth
              onPress={() => setDeleteConfirmVisible(false)}
            />
          </View>
          <View style={styles.confirmBtnHalf}>
            <Button
              label="Ya, Hapus"
              variant="primary"
              fullWidth
              loading={deleting}
              onPress={() => void handleConfirmDeleteAccount()}
            />
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: Layout.headerHeight,
    borderBottomWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconBtn: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.section,
    gap: Spacing.section,
  },
  topBlocks: {
    gap: Spacing.section,
  },
  identityBlock: {
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  identityText: {
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  section: {
    gap: Spacing.gutterSm,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.gutterXs,
  },
  groupCard: {
    borderWidth: BorderWidth.hairline,
    overflow: 'hidden',
  },
  themeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.gutterMd,
    paddingTop: Spacing.gutterLg,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: Spacing.gutterSm,
  },
  confirmBtnHalf: {
    flex: 1,
  },
});
