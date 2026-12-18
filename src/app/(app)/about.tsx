import { router } from 'expo-router';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/svg/LogoMark';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { APP_INFO, getAppInformationRows } from '@/lib/information';
import { useThemeColors } from '@/store/uiStore';

/**
 * Layar Tentang Aplikasi: menampilkan identitas aplikasi dan detail build APK
 * yang datanya dikelola dari src/lib/information.ts.
 */
export default function AboutAppScreen() {
  const colors = useThemeColors();
  const rows = getAppInformationRows();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.navigate('/(app)/profile')}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke Profil"
        >
          <Icon name="arrow-left" variant="solid" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[Typography.titleSm, { color: colors.textPure }]}>
          Tentang Aplikasi
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Kartu Brand Utama */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: Radius.md,
            },
          ]}
        >
          <LogoMark size={48} />
          <Text style={[Typography.headlineMd, styles.heroTitle, { color: colors.textPure }]}>
            {APP_INFO.appName}
          </Text>
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            v{APP_INFO.version} (Build {APP_INFO.buildNumber}) · {APP_INFO.buildType}
          </Text>
          <Text style={[Typography.bodySm, styles.heroTagline, { color: colors.textSecondary }]}>
            {APP_INFO.tagline}
          </Text>
          <Text style={[Typography.bodySm, styles.heroDesc, { color: colors.textPrimary }]}>
            {APP_INFO.description}
          </Text>
        </View>

        {/* Daftar Informasi Aplikasi & Build APK */}
        <View style={styles.section}>
          <Text style={[Typography.monoXs, styles.sectionTitle, { color: colors.textSecondary }]}>
            INFORMASI APLIKASI &amp; BUILD
          </Text>
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Radius.md,
              },
            ]}
          >
            {rows.map((item, idx) => (
              <View
                key={`${item.label}-${idx}`}
                style={[
                  styles.infoRow,
                  idx < rows.length - 1 && {
                    borderBottomWidth: BorderWidth.hairline,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
                  {item.label}
                </Text>
                <Text
                  style={[
                    item.mono ? Typography.monoXs : Typography.bodySm,
                    styles.infoValue,
                    { color: colors.textPrimary },
                  ]}
                  selectable
                >
                  {item.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: Layout.headerHeight,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: BorderWidth.hairline,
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
    padding: Spacing.gutterLg,
    gap: Spacing.gutterXl,
    paddingBottom: Spacing.section,
  },
  heroCard: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterXl,
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  heroTitle: {
    marginTop: Spacing.gutterSm,
    textAlign: 'center',
  },
  heroTagline: {
    marginTop: Spacing.gutterXs,
    textAlign: 'center',
  },
  heroDesc: {
    marginTop: Spacing.gutterSm,
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    gap: Spacing.gutterSm,
  },
  sectionTitle: {
    letterSpacing: 1,
    paddingHorizontal: Spacing.gutterXs,
  },
  infoCard: {
    borderWidth: BorderWidth.hairline,
    overflow: 'hidden',
  },
  infoRow: {
    minHeight: Layout.minTouchTarget + 4,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
  },
});
