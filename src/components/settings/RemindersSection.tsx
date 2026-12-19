import { Bell, BellRing, Info, Send } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { MAX_CUSTOM_LINE } from '../../data/notificationCopy';
import { ANNIVERSARY_CALENDARS, type HijriOffset } from '../../utils/anniversary';
import { hourLabel } from '../../utils/clock';
import {
  MAX_DAILY_COUNT,
  MIN_DAILY_COUNT,
  clampDailyCount,
  dailyReminderTimes,
  dailyTimesLine,
} from '../../utils/reminderSchedule';
import { colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import {
  getPermissionState,
  getScheduledReminderCount,
  permissionLabels,
  previewDailyReminder,
  previewReminder,
  requestPermission,
  sendTestMemorialNotification,
  syncMemorialNotifications,
} from '../../utils/notifications';
import { useActiveMemorial, useMemorialStore } from '../../store/useMemorialStore';
import { Chip } from '../Chip';
import { Field } from '../Field';
import { PrimaryButton } from '../PrimaryButton';
import { SettingsNote, SettingsSection, SettingsSwitchRow } from './SettingsUI';

const THRESHOLDS = [
  { days: 1, label: 'يوم' },
  { days: 2, label: 'يومان' },
  { days: 3, label: '3 أيام' },
  { days: 7, label: '7 أيام' },
];

/** Hours the user may pick for their own Friday reminder. */
const FRIDAY_HOURS = [15, 16, 17, 18];

/** How many times a day he may ask for; the floor and the ceiling live in reminderSchedule. */
const DAILY_COUNTS = Array.from(
  { length: MAX_DAILY_COUNT - MIN_DAILY_COUNT + 1 },
  (_, index) => MIN_DAILY_COUNT + index,
);

type TestTone = 'ok' | 'warning' | 'muted';

const HijriOffsetChips: { offset: HijriOffset; label: string }[] = [
  { offset: -1, label: 'قبل بيوم' },
  { offset: 0, label: 'زي الحساب' },
  { offset: 1, label: 'بعد بيوم' },
];

export function RemindersSection() {
  const user = useMemorialStore((state) => state.user);
  const notifications = useMemorialStore((state) => state.notifications);
  const recentMessageIds = useMemorialStore((state) => state.recentMessageIds);
  const setNotifications = useMemorialStore((state) => state.setNotifications);
  const rememberMessage = useMemorialStore((state) => state.rememberMessage);
  const memorial = useActiveMemorial();

  const [testMessage, setTestMessage] = useState<{ text: string; tone: TestTone } | null>(null);
  const [scheduledCount, setScheduledCount] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);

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
    let cancelled = false;
    void getScheduledReminderCount().then((count) => {
      if (!cancelled) setScheduledCount(count);
    });
    return () => {
      cancelled = true;
    };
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
    if (!syncContext) {
      setTestMessage({ text: 'أضف سجلاً أولاً لتجربة التذكير.', tone: 'muted' });
      return;
    }
    setTesting(true);
    try {
      const result = await sendTestMemorialNotification(syncContext);
      if (result === 'scheduled') {
        setTestMessage({ text: 'سيصل الإشعار التجريبي بعد خمس ثوانٍ.', tone: 'ok' });
      } else if (result === 'denied') {
        setTestMessage({
          text: 'الإشعارات غير مسموحة. اسمح بها من إعدادات الجهاز أولاً.',
          tone: 'warning',
        });
      } else {
        setTestMessage({ text: 'الإشعارات التجريبية تعمل على الموبايل فقط.', tone: 'muted' });
      }
    } finally {
      setTesting(false);
    }
  };

  // Exactly what will be scheduled, shown before anything is saved.
  const dailyTimes = dailyReminderTimes(notifications.dailyReminder.count, notifications.quietHours);

  const permission = notifications.permission;
  const permissionTone =
    permission === 'granted'
      ? colors.primary
      : permission === 'denied'
        ? colors.danger
        : colors.textMuted;

  return (
    <SettingsSection
      icon={BellRing}
      title="تذكيرات لطيفة"
      hint="نرسل تذكيراً هادئاً إذا مرّ وقت طويل دون أن تفتح التطبيق."
      status={notifications.enabled ? 'مفعّلة' : 'متوقفة'}
      statusTone={notifications.enabled ? 'primary' : 'muted'}
    >
      <SettingsSwitchRow
        title="تفعيل التذكيرات"
        hint="تبقى كلها محلية على جهازك، بلا حساب ولا خادم."
        value={notifications.enabled}
        onValueChange={(next) => void handleToggle(next)}
        accessibilityLabel="تذكيرات لطيفة"
      />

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

          <SettingsSwitchRow
            title="ساعات هادئة"
            hint={`لا شيء يصل بين الساعة ${hourLabel(notifications.quietHours.fromHour)} والساعة ${hourLabel(notifications.quietHours.toHour)}؛ يُؤجَّل إلى الصباح.`}
            value={notifications.quietHours.enabled}
            onValueChange={(enabled) =>
              setNotifications({ quietHours: { ...notifications.quietHours, enabled } })
            }
            accessibilityLabel="ساعات هادئة"
          />

          <SettingsSwitchRow
            title="تذكير الجمعة"
            hint="التطبيق لا يحسب مواقيت الصلاة. اختر الساعة من جدول مسجدك."
            value={notifications.fridayReminder.enabled}
            onValueChange={(enabled) =>
              setNotifications({
                fridayReminder: { ...notifications.fridayReminder, enabled },
              })
            }
            accessibilityLabel="تذكير الجمعة"
          />

          <SettingsSwitchRow
            title="تذكير كل يوم"
            hint={`من ${MIN_DAILY_COUNT} لـ${MAX_DAILY_COUNT} إشعار في اليوم، موزّعين على ساعاتك الصاحية وبره الساعات الهادية. يصل حتى لو لم تفتح التطبيق.`}
            value={notifications.dailyReminder.enabled}
            onValueChange={(enabled) =>
              setNotifications({ dailyReminder: { ...notifications.dailyReminder, enabled } })
            }
            accessibilityLabel="تذكير كل يوم"
          />

          {notifications.dailyReminder.enabled ? (
            <>
              <View style={styles.block}>
                <Text style={styles.blockLabel}>كم مرة في اليوم؟</Text>
                <View style={styles.chips}>
                  {DAILY_COUNTS.map((count) => (
                    <Chip
                      key={count}
                      label={`${count}`}
                      compact
                      selected={clampDailyCount(notifications.dailyReminder.count) === count}
                      onPress={() =>
                        setNotifications({ dailyReminder: { ...notifications.dailyReminder, count } })
                      }
                    />
                  ))}
                </View>
                <View style={styles.previewBlock}>
                  <Text style={styles.previewLabel}>هتوصل في الأوقات دي</Text>
                  <Text style={styles.timesText}>{dailyTimesLine(dailyTimes)}</Text>
                </View>
              </View>
              <Field
                label="تذكيرك بكلماتك (اختياري)"
                value={notifications.customLine}
                onChangeText={(customLine) => setNotifications({ customLine })}
                placeholder="مثال: متنسانيش من دعوة يا {userName}"
                maxLength={MAX_CUSTOM_LINE}
                helper="لو كتبت سطرًا هنا، هيُستخدم في تذكير اليوم بدل كلام التطبيق. {userName} بيتحوّل لاسمك، و{name} لاسم من تتذكّره."
              />
              {syncContext ? (
                <View style={styles.previewBlock}>
                  <Text style={styles.previewLabel}>هيظهر كده</Text>
                  <Text style={styles.previewText}>{previewDailyReminder(syncContext)}</Text>
                </View>
              ) : null}
            </>
          ) : null}

          {notifications.fridayReminder.enabled ? (
            <View style={styles.chips}>
              {FRIDAY_HOURS.map((hour) => (
                <Chip
                  key={hour}
                  label={hourLabel(hour)}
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

          <SettingsSwitchRow
            title="ذكرى الرحيل"
            hint="تذكير سنوي في نفس اليوم من السنة: بالتاريخ الهجري أو الميلادي أو الاتنين."
            value={notifications.anniversaryEnabled}
            onValueChange={(anniversaryEnabled) => setNotifications({ anniversaryEnabled })}
            accessibilityLabel="ذكرى الرحيل"
          />

          {notifications.anniversaryEnabled ? (
            <View style={styles.block}>
              <Text style={styles.blockLabel}>بأي تاريخ؟</Text>
              <View style={styles.chips}>
                {ANNIVERSARY_CALENDARS.map((option) => (
                  <Chip
                    key={option.key}
                    label={option.label}
                    compact
                    selected={notifications.anniversaryCalendar === option.key}
                    onPress={() => setNotifications({ anniversaryCalendar: option.key })}
                  />
                ))}
              </View>
              {notifications.anniversaryCalendar === 'gregorian' ? null : (
                <>
                  <Text style={styles.blockLabel}>فرق اليوم في الهجري</Text>
                  <Text style={styles.blockHint}>
                    لو تاريخ الرحلة عندك بيختلف يوم عن حساب التقويم، حرّكه من هنا.
                  </Text>
                  <View style={styles.chips}>
                    {HijriOffsetChips.map((option) => (
                      <Chip
                        key={option.offset}
                        label={option.label}
                        compact
                        selected={notifications.hijriOffsetDays === option.offset}
                        onPress={() => setNotifications({ hijriOffsetDays: option.offset })}
                      />
                    ))}
                  </View>
                </>
              )}
            </View>
          ) : null}

          {syncContext ? (
            <View style={styles.previewBlock}>
              <Text style={styles.previewLabel}>مثال على التذكير</Text>
              <Text style={styles.previewText}>
                {previewReminder(syncContext, notifications.thresholdDays)}
              </Text>
            </View>
          ) : (
            <SettingsNote icon={Info} text="أضف سجلاً أولاً لترى مثال التذكير." />
          )}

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
            <View style={[styles.permissionDot, { backgroundColor: permissionTone }]} />
          </View>

          <PrimaryButton
            label="إرسال إشعار تجريبي"
            variant="quiet"
            loading={testing}
            onPress={() => void handleTest()}
            icon={<Send size={16} color={colors.primary} strokeWidth={1.9} />}
          />
          {testMessage ? (
            <Text
              style={[
                styles.testMessage,
                testMessage.tone === 'warning' && styles.testMessageWarning,
                testMessage.tone === 'muted' && styles.testMessageMuted,
              ]}
            >
              {testMessage.text}
            </Text>
          ) : null}
        </>
      ) : (
        <SettingsNote
          icon={Info}
          text="التذكيرات متوقفة. فعّلها لجدولة تنبيه هادئ عند الغياب."
        />
      )}
    </SettingsSection>
  );
}

const styles = themedStyles((c) => ({
  block: { gap: 8 },
  blockLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  blockHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  previewBlock: { gap: 6, backgroundColor: c.tile, borderRadius: 14, padding: 12 },
  previewLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  timesText: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  previewText: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.dua,
    fontSize: 15,
    lineHeight: 28,
    color: c.text,
    writingDirection: activeTextDirection(),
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
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  permissionHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  permissionDot: { width: 8, height: 8, borderRadius: 4 },
  testMessage: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  testMessageWarning: { color: c.danger },
  testMessageMuted: { color: c.textMuted },
}));
