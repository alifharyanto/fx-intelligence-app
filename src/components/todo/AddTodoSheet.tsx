import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { getZonedParts, isOverdue } from '@/lib/relativeDate';
import { SaveTodoInput } from '@/store/todoStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { TodoCategoryItem, TodoItem } from '@/types';

LocaleConfig.locales.id = {
  monthNames: [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ],
  monthNamesShort: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ],
  dayNames: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  dayNamesShort: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  today: 'Hari ini',
};
LocaleConfig.defaultLocale = 'id';

type DatePreset = 'none' | 'today' | 'tomorrow' | 'after_tomorrow' | 'calendar';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDaysYmd(baseYmd: string, delta: number): string {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function buildIsoFromYmdTime(
  ymd: string,
  hour: number,
  minute: number,
  tz: string,
): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const approxUtc = Date.UTC(y, (m ?? 1) - 1, d ?? 1, hour, minute, 0, 0);
  const p = getZonedParts(new Date(approxUtc), tz);
  const zonedAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
  const offsetMs = zonedAsUtc - approxUtc;
  return new Date(approxUtc - offsetMs).toISOString();
}

export interface AddTodoSheetProps {
  visible: boolean;
  editingTodo: TodoItem | null;
  categories: TodoCategoryItem[];
  onClose: () => void;
  onSave: (input: SaveTodoInput, editingId?: string) => Promise<void>;
  onCreateCategory: (name: string) => Promise<{ created: boolean; category: TodoCategoryItem }>;
  onDeleteCategory: (category: TodoCategoryItem) => Promise<void>;
}

/**
 * Sheet Tambah / Ubah Tugas dengan pemilih kalender (react-native-calendars),
 * pemilih jam + opsi "Tanpa jam", serta manajemen kategori dinamis.
 */
export function AddTodoSheet({
  visible,
  editingTodo,
  categories,
  onClose,
  onSave,
  onCreateCategory,
  onDeleteCategory,
}: AddTodoSheetProps) {
  const colors = useThemeColors();
  const theme = useUiStore((state) => state.theme);
  const timezone = useUiStore((state) => state.user.timezone);

  const todayParts = useMemo(() => getZonedParts(new Date(), timezone), [timezone]);
  const todayYmd = `${todayParts.year}-${pad2(todayParts.month)}-${pad2(todayParts.day)}`;
  const tomorrowYmd = addDaysYmd(todayYmd, 1);
  const afterTomorrowYmd = addDaysYmd(todayYmd, 2);

  const initialParts = editingTodo?.deadline
    ? getZonedParts(editingTodo.deadline, timezone)
    : null;

  const [title, setTitle] = useState(editingTodo?.title ?? '');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [selectedYmd, setSelectedYmd] = useState<string | null>(() => {
    if (editingTodo) {
      return initialParts
        ? `${initialParts.year}-${pad2(initialParts.month)}-${pad2(initialParts.day)}`
        : null;
    }
    return todayYmd;
  });
  const [showCalendar, setShowCalendar] = useState(false);
  const [hasTime, setHasTime] = useState<boolean>(() =>
    editingTodo ? Boolean(editingTodo.deadline && editingTodo.deadlineHasTime) : true,
  );
  const [hour, setHour] = useState<number>(() =>
    editingTodo && initialParts && editingTodo.deadlineHasTime
      ? initialParts.hour
      : 18,
  );
  const [minute, setMinute] = useState<number>(() =>
    editingTodo && initialParts && editingTodo.deadlineHasTime
      ? initialParts.minute
      : 0,
  );
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(
    editingTodo?.category || categories[0]?.name || 'Pribadi',
  );
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catError, setCatError] = useState<string | undefined>();
  const [deleteCatTarget, setDeleteCatTarget] = useState<TodoCategoryItem | null>(null);
  const [saving, setSaving] = useState(false);

  const activePreset: DatePreset = useMemo(() => {
    if (!selectedYmd) return 'none';
    if (showCalendar) return 'calendar';
    if (selectedYmd === todayYmd) return 'today';
    if (selectedYmd === tomorrowYmd) return 'tomorrow';
    if (selectedYmd === afterTomorrowYmd) return 'after_tomorrow';
    return 'calendar';
  }, [selectedYmd, showCalendar, todayYmd, tomorrowYmd, afterTomorrowYmd]);

  const computedDeadlineIso = useMemo(() => {
    if (!selectedYmd) return null;
    const h = hasTime ? hour : 23;
    const m = hasTime ? minute : 59;
    return buildIsoFromYmdTime(selectedYmd, h, m, timezone);
  }, [selectedYmd, hasTime, hour, minute, timezone]);

  const pastWarning = useMemo(() => {
    if (!computedDeadlineIso) return false;
    return isOverdue(computedDeadlineIso, hasTime, new Date(), timezone);
  }, [computedDeadlineIso, hasTime, timezone]);

  const pickerDateValue = useMemo(() => {
    const d = new Date();
    d.setHours(hour, minute, 0, 0);
    return d;
  }, [hour, minute]);

  const handleTimeChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (event.type === 'set' && date) {
      setHour(date.getHours());
      setMinute(date.getMinutes());
      setHasTime(true);
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCatError('Nama kategori wajib diisi.');
      return;
    }
    if (trimmed.length > 20) {
      setCatError('Maksimal 20 karakter.');
      return;
    }
    try {
      const res = await onCreateCategory(trimmed);
      setSelectedCategory(res.category.name);
      setAddingCategory(false);
      setNewCategoryName('');
      setCatError(undefined);
    } catch {
      setCatError('Gagal menambah kategori.');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setTitleError('Judul tugas wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          deadline: computedDeadlineIso,
          deadlineHasTime: selectedYmd ? hasTime : false,
          category: selectedCategory,
        },
        editingTodo?.id,
      );
      onClose();
    } catch {
      setTitleError('Gagal menyimpan tugas. Silakan coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editingTodo ? 'Ubah Tugas' : 'Tambah Tugas'}
    >
      <TextField
        label="Judul tugas"
        value={title}
        onChangeText={(text) => {
          setTitle(text);
          if (titleError) setTitleError(undefined);
        }}
        placeholder="Misal: Kerjakan modul Basis Data"
        error={titleError}
      />

      {/* Pilihan Tenggat */}
      <View style={styles.section}>
        <Text style={[Typography.labelMd, { color: colors.textPrimary }]}>Tenggat</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {[
            { key: 'today' as const, label: 'Hari ini', ymd: todayYmd },
            { key: 'tomorrow' as const, label: 'Besok', ymd: tomorrowYmd },
            { key: 'after_tomorrow' as const, label: 'Lusa', ymd: afterTomorrowYmd },
          ].map((preset) => {
            const active = activePreset === preset.key && !showCalendar;
            return (
              <Pressable
                key={preset.key}
                onPress={() => {
                  setSelectedYmd(preset.ymd);
                  setShowCalendar(false);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.borderStrong,
                    borderRadius: Radius.full,
                  },
                ]}
              >
                <Text
                  style={[
                    Typography.monoXs,
                    { color: active ? colors.onPrimary : colors.textPrimary },
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => {
              if (!selectedYmd) setSelectedYmd(todayYmd);
              setShowCalendar((prev) => !prev);
            }}
            style={[
              styles.chip,
              {
                backgroundColor:
                  activePreset === 'calendar' || showCalendar
                    ? colors.primary
                    : colors.background,
                borderColor:
                  activePreset === 'calendar' || showCalendar
                    ? colors.primary
                    : colors.borderStrong,
                borderRadius: Radius.full,
              },
            ]}
          >
            <Icon
              name="calendar"
              variant="regular"
              size={12}
              color={
                activePreset === 'calendar' || showCalendar
                  ? colors.onPrimary
                  : colors.textPrimary
              }
            />
            <Text
              style={[
                Typography.monoXs,
                {
                  color:
                    activePreset === 'calendar' || showCalendar
                      ? colors.onPrimary
                      : colors.textPrimary,
                },
              ]}
            >
              {activePreset === 'calendar' && selectedYmd
                ? selectedYmd
                : 'Kalender'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setSelectedYmd(null);
              setShowCalendar(false);
              setShowTimePicker(false);
            }}
            style={[
              styles.chip,
              {
                backgroundColor:
                  activePreset === 'none' ? colors.primary : colors.background,
                borderColor:
                  activePreset === 'none' ? colors.primary : colors.borderStrong,
                borderRadius: Radius.full,
              },
            ]}
          >
            <Text
              style={[
                Typography.monoXs,
                { color: activePreset === 'none' ? colors.onPrimary : colors.textSecondary },
              ]}
            >
              Tanpa tanggal
            </Text>
          </Pressable>
        </ScrollView>

        {/* Kalender Monokrom */}
        {showCalendar ? (
          <View
            style={[
              styles.calendarBox,
              { borderColor: colors.borderStrong, borderRadius: Radius.md },
            ]}
          >
            <Calendar
              key={theme}
              current={selectedYmd ?? todayYmd}
              onDayPress={(day) => {
                setSelectedYmd(day.dateString);
                setShowCalendar(false);
              }}
              markedDates={
                selectedYmd
                  ? {
                      [selectedYmd]: {
                        selected: true,
                        selectedColor: colors.primary,
                        selectedTextColor: colors.onPrimary,
                      },
                    }
                  : undefined
              }
              theme={{
                backgroundColor: colors.surface,
                calendarBackground: colors.surface,
                textSectionTitleColor: colors.textSecondary,
                selectedDayBackgroundColor: colors.primary,
                selectedDayTextColor: colors.onPrimary,
                todayTextColor: colors.textPure,
                dayTextColor: colors.textPrimary,
                textDisabledColor: colors.textTertiary,
                arrowColor: colors.textPure,
                monthTextColor: colors.textPure,
                textDayFontFamily: 'Geist_400Regular',
                textMonthFontFamily: 'Geist_600SemiBold',
                textDayHeaderFontFamily: 'GeistMono_500Medium',
              }}
            />
          </View>
        ) : null}

        {/* Baris Jam + Opsi Tanpa Jam */}
        {selectedYmd ? (
          <View
            style={[
              styles.timeRow,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderRadius: Radius.sm,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                if (!hasTime) setHasTime(true);
                setShowTimePicker((prev) => !prev);
              }}
              style={styles.timeLeft}
            >
              <Icon name="clock" variant="regular" size={14} color={colors.textPure} />
              <Text style={[Typography.monoXs, { color: colors.textPure }]}>
                {hasTime ? `Jam ${pad2(hour)}.${pad2(minute)}` : 'Tanpa jam (23.59)'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setHasTime((prev) => !prev);
                setShowTimePicker(false);
              }}
              style={[
                styles.noTimeBtn,
                {
                  borderColor: !hasTime ? colors.primary : colors.borderStrong,
                  backgroundColor: !hasTime ? colors.primary : 'transparent',
                  borderRadius: Radius.full,
                },
              ]}
            >
              <Text
                style={[
                  Typography.monoXs,
                  { color: !hasTime ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                Tanpa jam
              </Text>
            </Pressable>
          </View>
        ) : null}

        {showTimePicker && selectedYmd ? (
          <View style={styles.pickerWrap}>
            {Platform.OS === 'web' ? (
              <View style={styles.webTimeRow}>
                <TextInput
                  value={pad2(hour)}
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={(v) => {
                    const n = Number.parseInt(v, 10);
                    if (!Number.isNaN(n) && n >= 0 && n <= 23) {
                      setHour(n);
                      setHasTime(true);
                    }
                  }}
                  style={[
                    Typography.monoSm,
                    styles.webTimeInput,
                    { color: colors.textPure, borderColor: colors.borderStrong },
                  ]}
                />
                <Text style={[Typography.monoSm, { color: colors.textSecondary }]}>:</Text>
                <TextInput
                  value={pad2(minute)}
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={(v) => {
                    const n = Number.parseInt(v, 10);
                    if (!Number.isNaN(n) && n >= 0 && n <= 59) {
                      setMinute(n);
                      setHasTime(true);
                    }
                  }}
                  style={[
                    Typography.monoSm,
                    styles.webTimeInput,
                    { color: colors.textPure, borderColor: colors.borderStrong },
                  ]}
                />
              </View>
            ) : (
              <DateTimePicker
                value={pickerDateValue}
                mode="time"
                is24Hour
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                themeVariant={theme}
                onChange={handleTimeChange}
              />
            )}
          </View>
        ) : null}

        {pastWarning ? (
          <View style={styles.warnRow}>
            <Icon name="circle-info" variant="solid" size={14} color={colors.textSecondary} />
            <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
              Tanggal atau jam yang dipilih sudah lewat dari waktu sekarang.
            </Text>
          </View>
        ) : null}
      </View>

      {/* Kategori Dinamis */}
      <View style={styles.section}>
        <Text style={[Typography.labelMd, { color: colors.textPrimary }]}>Kategori</Text>

        <View style={styles.catWrap}>
          {categories.map((cat) => {
            const active = cat.name.toLowerCase() === selectedCategory.toLowerCase();
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.name)}
                onLongPress={() => setDeleteCatTarget(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.borderStrong,
                    borderRadius: Radius.full,
                  },
                ]}
              >
                <Text
                  style={[
                    Typography.monoXs,
                    { color: active ? colors.onPrimary : colors.textPrimary },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => {
              setAddingCategory((prev) => !prev);
              setCatError(undefined);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderStrong,
                borderRadius: Radius.full,
              },
            ]}
            accessibilityLabel="Tambah kategori baru"
          >
            <Icon name="plus" variant="solid" size={12} color={colors.textPure} />
            <Text style={[Typography.monoXs, { color: colors.textPure }]}>Tambah</Text>
          </Pressable>
        </View>

        {addingCategory ? (
          <View style={styles.addCatBox}>
            <View style={styles.addCatRow}>
              <TextInput
                value={newCategoryName}
                onChangeText={(t) => {
                  setNewCategoryName(t);
                  if (catError) setCatError(undefined);
                }}
                placeholder="Nama kategori (maks 20)"
                placeholderTextColor={colors.textTertiary}
                maxLength={20}
                style={[
                  Typography.bodySm,
                  styles.addCatInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.borderStrong,
                    color: colors.textPure,
                    borderRadius: Radius.sm,
                  },
                ]}
              />
              <Button label="Tambah" variant="secondary" onPress={() => void handleAddCategory()} />
            </View>
            {catError ? (
              <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
                {catError}
              </Text>
            ) : null}
          </View>
        ) : null}

        {deleteCatTarget ? (
          <View
            style={[
              styles.deleteCatConfirm,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderStrong,
                borderRadius: Radius.sm,
              },
            ]}
          >
            <Text style={[Typography.bodySm, { color: colors.textPrimary, flex: 1 }]}>
              {`Hapus kategori "${deleteCatTarget.name}"?`}
            </Text>
            <Button
              label="Batal"
              variant="ghost"
              onPress={() => setDeleteCatTarget(null)}
            />
            <Button
              label="Hapus"
              variant="secondary"
              onPress={() => {
                const target = deleteCatTarget;
                setDeleteCatTarget(null);
                if (selectedCategory === target.name) {
                  setSelectedCategory('Pribadi');
                }
                void onDeleteCategory(target);
              }}
            />
          </View>
        ) : null}
      </View>

      <Button
        label="Simpan"
        variant="primary"
        fullWidth
        loading={saving}
        onPress={() => void handleSubmit()}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.gutterSm,
  },
  chipRow: {
    gap: Spacing.gutterSm,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 36,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calendarBox: {
    borderWidth: BorderWidth.hairline,
    overflow: 'hidden',
  },
  timeRow: {
    minHeight: Layout.minTouchTarget,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    flex: 1,
    minHeight: Layout.minTouchTarget,
  },
  noTimeBtn: {
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: 4,
  },
  pickerWrap: {
    alignItems: 'center',
  },
  webTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  webTimeInput: {
    width: 48,
    height: 36,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.sm,
    textAlign: 'center',
  },
  warnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
  },
  addCatBox: {
    gap: Spacing.gutterXs,
  },
  addCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  addCatInput: {
    flex: 1,
    minHeight: Layout.minTouchTarget,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
  },
  deleteCatConfirm: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
});
