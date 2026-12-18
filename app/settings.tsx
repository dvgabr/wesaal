import { parseISO } from 'date-fns';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  BellRing,
  Check,
  HeartHandshake,
  Info,
  Lock,
  Moon,
  Palette,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AddMemorialModal, type MemorialDraft } from '../src/components/AddMemorialModal';
import { Card } from '../src/components/Card';
import { Chip } from '../src/components/Chip';
import { DateField } from '../src/components/DateField';
import { Dropdown } from '../src/components/Dropdown';
import { Field } from '../src/components/Field';
import { Ornament } from '../src/components/Ornament';
import { PressableScale } from '../src/components/PressableScale';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { Screen } from '../src/components/Screen';
import { SegmentedControl } from '../src/components/SegmentedControl';
import { Toggle } from '../src/components/Toggle';
import { RELATIONSHIPS } from '../src/data/relationships';
import { genderFromRelationship, useActiveMemorial, useMemorialStore } from '../src/store/useMemorialStore';
import { themedStyles, colors, fonts, radii } from '../src/theme';
import { biometricCapability, confirmScreenUnlock } from '../src/utils/biometrics';
import { deletionMessage } from '../src/utils/memorialCopy';
import { formatHijri } from '../src/utils/hijri';
import {
  getPermissionState,
  getScheduledReminderCount,
  permissionLabels,
  previewReminder,
  requestPermission,
  sendTestMemorialNotification,
  syncMemorialNotifications,
} from '../src/utils/notifications';
import type { Gender } from '../src/utils/text';

const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
  { key: 'male', label: 'ذكر' },
  { key: 'female', label: 'أنثى' },
];

const THRESHOLDS = [
  { days: 1, label: 'يوم' },
  { days: 2, label: 'يومان' },
  { days: 3, label: '3 أيام' },
  { days: 7, label: '7 أيام' },
];

/** Hours the user may pick for their own Friday reminder. */
const FRIDAY_HOURS = [15, 16, 17, 18];

function SectionHeader({
  icon: Icon,
  title,
  hint,
  badge,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  badge?: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Icon size={16} color={colors.primary} strokeWidth={1.8} />
      </View>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      </View>
      {badge ? (
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeLabel}>{badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();

  const user = useMemorialStore((state) => state.user);
  const notifications = useMemorialStore((state) => state.notifications);
  const theme = useMemorialStore((state) => state.theme);
  const recentMessageIds = useMemorialStore((state) => state.recentMessageIds);
  const updateUser = useMemorialStore((state) => state.updateUser);
  const memorials = useMemorialStore((state) => state.memorials);
  const updateMemorial = useMemorialStore((state) => state.updateMemorial);
  const addMemorial = useMemorialStore((state) => state.addMemorial);
  const deleteMemorial = useMemorialStore((state) => state.deleteMemorial);
  const setActiveMemorial = useMemorialStore((state) => state.setActiveMemorial);
  const setNotifications = useMemorialStore((state) => state.setNotifications);
  const setTheme = useMemorialStore((state) => state.setTheme);
  const biometrics = useMemorialStore((state) => state.biometrics);
  const setBiometrics = useMemorialStore((state) => state.setBiometrics);
  const rememberMessage = useMemorialStore((state) => state.rememberMessage);
  const resetEverything = useMemorialStore((state) => state.resetEverything);
  const favorites = useMemorialStore((state) => state.favorites);
  const readTotal = useMemorialStore((state) => state.readTotal);
  const memorial = useActiveMemorial();

  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [lockNote, setLockNote] = useState<string | null>(null);
  const [editingMemorial, setEditingMemorial] = useState<string | null>(null);
  const [scheduledCount, setScheduledCount] = useState<number | null>(null);

  const syncContext = useMemo(() => {
    if (!user || !memorial) return null;
    return {
      userName: user.name,
      userGender: user.gender,
      memorial,
      settings: notifications,
      history: recentMessageIds,
    };
  }, [user, memorial, notifications, recentMessageIds]);

  useEffect(() => {
    void getScheduledReminderCount().then(setScheduledCount);
  }, []);

  const resync = async () => {
    if (!syncContext) return;
    const permission = await getPermissionState();
    setNotifications({ permission });
    if (permission !== 'granted') {
      setScheduledCount(0);
      return;
    }
    const result = await syncMemorialNotifications(syncContext);
    result.usedIds.forEach((id) => rememberMessage(id));
    setScheduledCount(result.scheduled);
  };

  const handleToggle = async (next: boolean) => {
    setTestMessage(null);
    if (!next) {
      setNotifications({ enabled: false });
      setScheduledCount(0);
      return;
    }
    const permission = await requestPermission();
    setNotifications({ enabled: true, permission });
    if (permission === 'granted') await resync();
  };

  const handleTest = async () => {
    if (!syncContext) return;
    const result = await sendTestMemorialNotification(syncContext);
    setTestMessage(
      result === 'scheduled'
        ? 'سيصل الإشعار التجريبي بعد خمس ثوانٍ.'
        : result === 'denied'
          ? 'الإشعارات غير مسموحة. اسمح بها من إعدادات الجهاز أولاً.'
          : 'الإشعارات التجريبية تعمل على الموبايل فقط.',
    );
  };

  const confirmReset = () => {
    const run = () => {
      resetEverything();
      router.replace('/onboarding');
    };
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window === 'undefined'
          ? false
          : window.confirm('سيتم حذف كل البيانات من هذا الجهاز. متابعة؟');
      if (confirmed) run();
      return;
    }
    Alert.alert('بدء من جديد', 'سيتم حذف بياناتك وذكرياتك وأرقام التسبيح من هذا الجهاز.', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: run },
    ]);
  };

  const permission = notifications.permission;

  const handleBiometricToggle = async (next: boolean) => {
    setLockNote(null);
    if (!next) {
      setBiometrics({ enabled: false });
      setLockNote('تم إيقاف القفل.');
      return;
    }
    const capability = await biometricCapability();
    if (!capability.available) {
      setBiometrics({ enabled: false, unavailable: true });
      setLockNote('لم يُفعَّل القفل: لا توجد بصمة مسجّلة على هذا الجهاز.');
      return;
    }
    const confirmed = await confirmScreenUnlock();
    if (!confirmed) {
      setBiometrics({ enabled: false, unavailable: false });
      setLockNote('لم يُفعَّل القفل لأن التحقق لم يكتمل.');
      return;
    }
    setBiometrics({ enabled: true, unavailable: false });
    setLockNote('القفل مفعّل. ستُطلب البصمة عند فتح الذكريات والرسائل.');
  };

  const editingMemorialRecord = memorials.find((item) => item.id === editingMemorial) ?? null;

  const closeSwitcher = () => {
    setSwitcherOpen(false);
    setEditingMemorial(null);
  };

  const handleSaveMemorial = (draft: MemorialDraft) => {
    const name = draft.name.trim();
    if (!name || !draft.dateOfDeath) return;
    if (editingMemorialRecord) {
      updateMemorial(editingMemorialRecord.id, {
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
    } else {
      const id = addMemorial({
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
      setActiveMemorial(id);
    }
    closeSwitcher();
  };

  const handleDeleteMemorial = (id: string) => {
    const target = memorials.find((item) => item.id === id);
    if (!target) return;
    const snapshot = useMemorialStore.getState();
    const question = deletionMessage(target.name, {
      memories: snapshot.memories.filter((item) => item.memorialId === id).length,
      letters: snapshot.letters.filter((item) => item.memorialId === id).length,
      sadaqah: snapshot.sadaqah.filter((item) => item.memorialId === id).length,
      tasbih: snapshot.tasbihByMemorial[id]?.overall ?? 0,
    });
    const remove = () => {
      deleteMemorial(id);
      closeSwitcher();
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(question)) remove();
      return;
    }
    Alert.alert('حذف السجل', question, [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: remove },
    ]);
  };

  const initial = (user?.name ?? '').trim().charAt(0) || 'و';

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
        >
          <ArrowRight size={18} color={colors.text} strokeWidth={2} />
          <Text style={styles.backLabel}>الإعدادات</Text>
        </Pressable>
        <View style={styles.savedPill}>
          <Check size={11} color={colors.primary} strokeWidth={2.4} />
          <Text style={styles.savedHint}>يُحفظ تلقائياً</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroName} numberOfLines={1}>
                {user?.name || 'بدون اسم'}
              </Text>
              <Text style={styles.heroMeta} numberOfLines={1}>
                {memorial ? `في ذكرى ${memorial.name}` : 'لم تُضف سجلاً بعد'}
              </Text>
            </View>
            <View style={styles.heroBadge}>
              <Sparkles size={14} color={colors.accent} strokeWidth={1.9} />
            </View>
          </View>

          <Ornament width={30} />

          <View style={styles.stats}>
            <Stat value={memorials.length} label="سجل" />
            <View style={styles.statDivider} />
            <Stat value={favorites.length} label="مفضلة" />
            <View style={styles.statDivider} />
            <Stat value={readTotal} label="قراءة" />
          </View>
        </Card>

        <Card style={styles.section}>
          <SectionHeader
            icon={UserRound}
            title="بياناتي"
            hint="الاسم والصيغة التي تظهر في الترحيب والتذكيرات."
          />
          <Field
            label="اسمك"
            value={user?.name ?? ''}
            onChangeText={(name) => updateUser({ name })}
            placeholder="اسمك"
            maxLength={30}
          />
          <View style={styles.block}>
            <Text style={styles.blockLabel}>جنسك</Text>
            <SegmentedControl
              segments={GENDER_SEGMENTS}
              value={user?.gender ?? 'male'}
              onChange={(gender) => updateUser({ gender })}
              accessibilityLabel="جنسك"
            />
          </View>
        </Card>

        {memorial ? (
          <Card style={styles.section}>
            <SectionHeader
              icon={HeartHandshake}
              title="من أتذكّر"
              hint="تفاصيل الشخص الذي تُهدي له الدعاء والصدقة."
            />
            <Field
              label="الاسم"
              value={memorial.name}
              onChangeText={(name) => updateMemorial(memorial.id, { name })}
              placeholder="الاسم"
              maxLength={30}
            />
            <Dropdown
              label="صلة القرابة"
              accessibilityLabel="صلة القرابة"
              value={memorial.relationship}
              options={RELATIONSHIPS.map((item) => ({ value: item.label, label: item.label }))}
              onChange={(label) =>
                updateMemorial(memorial.id, {
                  relationship: label,
                  gender: genderFromRelationship(label, memorial.gender),
                })
              }
            />

            <View style={styles.block}>
              <Text style={styles.blockLabel}>الصيغة المناسبة</Text>
              <SegmentedControl
                segments={GENDER_SEGMENTS}
                value={memorial.gender}
                onChange={(gender) => updateMemorial(memorial.id, { gender })}
                accessibilityLabel="الصيغة المناسبة"
              />
              <Text style={styles.blockHint}>
                تتحدّد من صلة القرابة، ويمكنك تغييرها إن أردت صيغة أخرى.
              </Text>
            </View>

            <DateField
              label="تاريخ الوفاة"
              value={memorial.dateOfDeath}
              onChange={(dateOfDeath) => updateMemorial(memorial.id, { dateOfDeath })}
              maximumDate={new Date()}
            />
          </Card>
        ) : null}

        <Card style={styles.section}>
          <SectionHeader
            icon={UsersRound}
            title="سجلاتي"
            hint="يمكنك أن تتذكّر أكثر من شخص، ولكل سجل ذكرياته وأدعيته وتسبيحه."
            badge={`${memorials.length}`}
          />

          {memorials.map((item) => {
            const active = item.id === memorial?.id;
            const hijri = item.dateOfDeath ? formatHijri(parseISO(item.dateOfDeath)) : '';
            const letter = item.name.trim().charAt(0) || '•';
            return (
              <View key={item.id} style={[styles.memorialRow, active && styles.memorialRowActive]}>
                <Pressable
                  style={styles.memorialMain}
                  onPress={() => setActiveMemorial(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`تفعيل سجل ${item.name}`}
                >
                  <View style={[styles.memorialAvatar, active && styles.memorialAvatarActive]}>
                    <Text style={[styles.memorialAvatarText, active && styles.memorialAvatarTextActive]}>
                      {letter}
                    </Text>
                  </View>
                  <View style={styles.memorialText}>
                    <Text style={styles.memorialName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.memorialMeta} numberOfLines={1}>
                      {item.relationship}
                      {hijri ? ` · ${hijri}` : ''}
                    </Text>
                  </View>
                  {active ? (
                    <View style={styles.activePill}>
                      <Check size={12} color={colors.white} strokeWidth={2.6} />
                      <Text style={styles.activeLabel}>الحالي</Text>
                    </View>
                  ) : null}
                </Pressable>
                <Pressable
                  style={styles.memorialEdit}
                  onPress={() => {
                    setEditingMemorial(item.id);
                    setSwitcherOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`تعديل سجل ${item.name}`}
                >
                  <Pencil size={14} color={colors.textSecondary} strokeWidth={1.9} />
                </Pressable>
              </View>
            );
          })}

          <PressableScale
            onPress={() => {
              setEditingMemorial(null);
              setSwitcherOpen(true);
            }}
            haptic
            accessibilityRole="button"
            accessibilityLabel="إضافة سجل جديد"
          >
            <View style={styles.addRow}>
              <Plus size={15} color={colors.primary} strokeWidth={2.1} />
              <Text style={styles.addLabel}>إضافة سجل</Text>
            </View>
          </PressableScale>
        </Card>

        <Card style={styles.section}>
          <SectionHeader
            icon={Lock}
            title="قفل الشاشة"
            hint="حماية إضافية لشاشة الذكريات والرسائل على هذا الجهاز."
          />
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.blockLabel}>قفل الشاشة ببصمة الجهاز</Text>
              <Text style={styles.sectionHint}>
                يحمي شاشة الذكريات والرسائل عند فتحها على هذا الجهاز. لا يشفّر النسخة الاحتياطية،
                فلها كلمة مرور خاصة بها.
              </Text>
            </View>
            <Toggle
              value={biometrics.enabled}
              onValueChange={handleBiometricToggle}
              accessibilityLabel="قفل الشاشة ببصمة الجهاز"
            />
          </View>
          {biometrics.unavailable ? (
            <View style={styles.noteBox}>
              <Info size={14} color={colors.textMuted} strokeWidth={1.8} />
              <Text style={styles.noteText}>
                البصمة غير متاحة على هذا الجهاز، أو لم تُسجَّل عليه بعد. يبقى القفل مفتوحًا حتى
                تتوفر.
              </Text>
            </View>
          ) : null}
          {lockNote ? (
            <View style={styles.noteBox}>
              <ShieldCheck size={14} color={colors.primary} strokeWidth={1.8} />
              <Text style={styles.noteText}>{lockNote}</Text>
            </View>
          ) : null}
        </Card>

        <Card style={styles.section}>
          <SectionHeader
            icon={Palette}
            title="المظهر"
            hint="اختر الألوان التي تريح عينك. الهوية الفاتحة هي الأصل."
          />
          <View style={styles.themeOptions}>
            {(['light', 'night'] as const).map((value) => {
              const active = theme === value;
              const Icon = value === 'light' ? Sun : Moon;
              return (
                <PressableScale
                  key={value}
                  onPress={() => setTheme(value)}
                  haptic
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={value === 'light' ? 'الوضع الفاتح' : 'الوضع الهادئ'}
                  style={styles.themeOptionWrap}
                >
                  <View style={[styles.themeOption, active && styles.themeOptionActive]}>
                    <Icon
                      size={18}
                      color={active ? colors.primary : colors.textMuted}
                      strokeWidth={1.8}
                    />
                    <Text style={[styles.themeOptionLabel, active && styles.themeOptionLabelActive]}>
                      {value === 'light' ? 'فاتح' : 'هادئ'}
                    </Text>
                    <Text style={styles.themeOptionHint}>
                      {value === 'light' ? 'الأصل' : 'ليلاً'}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </Card>

        <Card style={styles.section}>
          <SectionHeader
            icon={BellRing}
            title="تذكيرات لطيفة"
            hint="نرسل تذكيراً هادئاً إذا مرّ وقت طويل دون أن تفتح التطبيق."
          />

          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.blockLabel}>تفعيل التذكيرات</Text>
              <Text style={styles.sectionHint}>تبقى كلها محلية على جهازك، بلا حساب ولا خادم.</Text>
            </View>
            <Toggle
              value={notifications.enabled}
              onValueChange={(next) => void handleToggle(next)}
              accessibilityLabel="تذكيرات لطيفة"
            />
          </View>

          {notifications.enabled ? (
            <>
              <View style={styles.block}>
                <Text style={styles.blockLabel}>ذكّرني إذا غبت</Text>
                <View style={styles.chips}>
                  {THRESHOLDS.map((threshold) => (
                    <Chip
                      key={threshold.days}
                      label={threshold.label}
                      compact
                      selected={notifications.thresholdDays === threshold.days}
                      onPress={() => setNotifications({ thresholdDays: threshold.days })}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={styles.switchText}>
                  <Text style={styles.blockLabel}>ساعات هادئة</Text>
                  <Text style={styles.sectionHint}>
                    {`لا شيء يصل بين الساعة ${notifications.quietHours.fromHour}:00 والساعة ${notifications.quietHours.toHour}:00؛ يُؤجَّل إلى الصباح.`}
                  </Text>
                </View>
                <Toggle
                  value={notifications.quietHours.enabled}
                  onValueChange={(enabled) =>
                    setNotifications({ quietHours: { ...notifications.quietHours, enabled } })
                  }
                  accessibilityLabel="ساعات هادئة"
                />
              </View>

              <View style={styles.switchRow}>
                <View style={styles.switchText}>
                  <Text style={styles.blockLabel}>تذكير الجمعة</Text>
                  <Text style={styles.sectionHint}>
                    التطبيق لا يحسب مواقيت الصلاة. اختر الساعة من جدول مسجدك.
                  </Text>
                </View>
                <Toggle
                  value={notifications.fridayReminder.enabled}
                  onValueChange={(enabled) =>
                    setNotifications({
                      fridayReminder: { ...notifications.fridayReminder, enabled },
                    })
                  }
                  accessibilityLabel="تذكير الجمعة"
                />
              </View>

              {notifications.fridayReminder.enabled ? (
                <View style={styles.chips}>
                  {FRIDAY_HOURS.map((hour) => (
                    <Chip
                      key={hour}
                      label={`${hour}:00`}
                      compact
                      selected={notifications.fridayReminder.hour === hour}
                      onPress={() =>
                        setNotifications({
                          fridayReminder: { ...notifications.fridayReminder, hour, minute: 0 },
                        })
                      }
                    />
                  ))}
                </View>
              ) : null}

              <View style={styles.switchRow}>
                <View style={styles.switchText}>
                  <Text style={styles.blockLabel}>ذكرى الرحيل الهجرية</Text>
                  <Text style={styles.sectionHint}>تذكير سنوي في نفس اليوم من الشهر الهجري.</Text>
                </View>
                <Toggle
                  value={notifications.anniversaryEnabled}
                  onValueChange={(anniversaryEnabled) => setNotifications({ anniversaryEnabled })}
                  accessibilityLabel="ذكرى الرحيل الهجرية"
                />
              </View>

              {syncContext ? (
                <View style={styles.previewBlock}>
                  <Text style={styles.previewLabel}>مثال على التذكير</Text>
                  <Text style={styles.previewText}>
                    {previewReminder(syncContext, notifications.thresholdDays)}
                  </Text>
                </View>
              ) : null}

              <View style={styles.permissionRow}>
                <View style={styles.permissionIcon}>
                  <Bell
                    size={14}
                    color={permission === 'granted' ? colors.primary : colors.textMuted}
                    strokeWidth={1.9}
                  />
                </View>
                <View style={styles.permissionTextBlock}>
                  <Text style={styles.permissionText}>{permissionLabels[permission]}</Text>
                  <Text style={styles.permissionHint}>
                    {scheduledCount ? `${scheduledCount} تذكير في الانتظار` : 'لا تذكيرات في الانتظار'}
                  </Text>
                </View>
              </View>

              <PrimaryButton
                label="إرسال إشعار تجريبي"
                variant="quiet"
                onPress={() => void handleTest()}
                icon={<Send size={16} color={colors.primary} strokeWidth={1.9} />}
              />
              {testMessage ? <Text style={styles.testMessage}>{testMessage}</Text> : null}
            </>
          ) : null}
        </Card>

        <Card style={styles.section}>
          <SectionHeader
            icon={ShieldCheck}
            title="النسخ الاحتياطي"
            hint="نسخة مشفّرة بكلمة مرور تحمل سجلاتك وذكرياتك ورسائلك. الصور لا تُضمَّن."
          />
          <PrimaryButton
            label="إدارة النسخة الاحتياطية"
            variant="quiet"
            onPress={() => router.push('/backup')}
            icon={<ShieldCheck size={16} color={colors.primary} strokeWidth={1.9} />}
          />
        </Card>

        <Card style={styles.section}>
          <SectionHeader icon={Info} title="عن التطبيق" hint="تطبيق هادئ للدعاء لمن رحل." />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLine}>وصال · الإصدار {Constants.expoConfig?.version ?? '1.0.0'}</Text>
            <Text style={styles.aboutHint}>وقتٌ يُحسب، ودعاءٌ يتجدّد، وذكرى تبقى.</Text>
          </View>
          <Pressable
            onPress={confirmReset}
            style={styles.resetRow}
            accessibilityRole="button"
            accessibilityLabel="بدء من جديد"
          >
            <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
            <Text style={styles.resetLabel}>بدء من جديد</Text>
          </Pressable>
        </Card>
      </ScrollView>

      <AddMemorialModal
        visible={switcherOpen}
        memorial={editingMemorialRecord}
        onClose={closeSwitcher}
        onSave={handleSaveMemorial}
        onDelete={handleDeleteMemorial}
        canDelete={memorials.length > 1}
      />
    </Screen>
  );
}

const styles = themedStyles((c) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 10,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backLabel: {
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: 'rtl',
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  savedHint: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 16,
    color: c.primary,
    writingDirection: 'rtl',
  },
  content: { paddingHorizontal: 20, paddingBottom: 30, gap: 12 },
  hero: { gap: 10, paddingVertical: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: c.white,
    writingDirection: 'rtl',
  },
  heroText: { flex: 1, gap: 2 },
  heroName: {
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 28,
    color: c.text,
    writingDirection: 'rtl',
  },
  heroMeta: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  heroBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingVertical: 9,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: c.border,
  },
  statValue: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: 'rtl',
  },
  statLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  section: { gap: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderText: { flex: 1, gap: 1 },
  sectionTitle: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    writingDirection: 'rtl',
  },
  sectionHint: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  sectionBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  sectionBadgeLabel: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 18,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: 'rtl',
  },
  block: { gap: 8 },
  blockLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  blockHint: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  memorialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  memorialRowActive: { borderColor: c.primarySoft, backgroundColor: c.primaryFaint },
  memorialMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  memorialAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memorialAvatarActive: { backgroundColor: c.primary },
  memorialAvatarText: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  memorialAvatarTextActive: { color: c.white },
  memorialText: { flex: 1, gap: 1 },
  memorialName: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 22,
    color: c.text,
    writingDirection: 'rtl',
  },
  memorialMeta: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: c.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activeLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 16,
    color: c.white,
    writingDirection: 'rtl',
  },
  memorialEdit: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.primarySoft,
    backgroundColor: c.primaryFaint,
  },
  addLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.primary,
    writingDirection: 'rtl',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  switchText: { flex: 1, gap: 2 },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: c.tile,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noteText: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  themeOptions: { flexDirection: 'row', gap: 8 },
  themeOptionWrap: { flex: 1 },
  themeOption: {
    alignItems: 'center',
    gap: 2,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    backgroundColor: c.surface,
    paddingVertical: 11,
  },
  themeOptionActive: { borderColor: c.primarySoft, backgroundColor: c.primaryFaint },
  themeOptionLabel: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  themeOptionLabelActive: { color: c.primary },
  themeOptionHint: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  previewBlock: { gap: 6, backgroundColor: c.tile, borderRadius: 14, padding: 12 },
  previewLabel: {
    textAlign: 'right',
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  previewText: {
    textAlign: 'right',
    fontFamily: fonts.dua,
    fontSize: 15,
    lineHeight: 28,
    color: c.text,
    writingDirection: 'rtl',
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: c.tile,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  permissionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionTextBlock: { flex: 1, gap: 1 },
  permissionText: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  permissionHint: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  testMessage: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.primary,
    writingDirection: 'rtl',
  },
  aboutRow: { gap: 2 },
  aboutLine: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 21,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  aboutHint: {
    textAlign: 'right',
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
    paddingVertical: 10,
  },
  resetLabel: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.danger,
    writingDirection: 'rtl',
  },
}));
