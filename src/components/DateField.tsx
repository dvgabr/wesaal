import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { format, parseISO } from 'date-fns';
import { dateLocale } from '../utils/dateLocale';
import { CalendarDays } from 'lucide-react-native';
import { createElement, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {themedStyles, colors, fonts, radii, activeTextDirection, activeTextAlign} from '../theme';
import { tapFeedback } from '../utils/haptics';
import { toDateKey } from '../utils/time';
import { useTranslation } from '../i18n/useTranslation';

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maximumDate?: Date;
}

function formatReadable(value: string, language: 'ar' | 'en'): string | null {
  if (!value) return null;
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, 'd MMMM yyyy', { locale: dateLocale(language) });
}

export function DateField({ label, value, onChange, maximumDate }: DateFieldProps) {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);
  const readable = formatReadable(value, language);
  const current = value ? parseISO(value) : new Date();

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS !== 'ios') setOpen(false);
    if (event.type === 'set' && selected) onChange(toDateKey(selected));
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      {Platform.OS === 'web' ? (
        // On the web the date is shown in Arabic, with the browser's own picker
        // laid invisibly over the field so a tap still opens a calendar.
        <View style={styles.trigger}>
          <CalendarDays size={18} color={colors.primary} strokeWidth={1.8} />
          <Text style={[styles.value, !readable && styles.placeholder]}>
            {readable ?? t('ui.pickDate')}
          </Text>
          {createElement('input', {
            type: 'date',
            value,
            max: maximumDate ? toDateKey(maximumDate) : undefined,
            'aria-label': label,
            onChange: (event: { target: { value: string } }) => onChange(event.target.value),
            style: {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0,
              cursor: 'pointer',
              border: 'none',
              background: 'transparent',
            },
          })}
        </View>
      ) : (
        <Pressable
          onPress={() => {
            tapFeedback();
            setOpen((previous) => !previous);
          }}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed]}
        >
          <CalendarDays size={18} color={colors.primary} strokeWidth={1.8} />
          <Text style={[styles.value, !readable && styles.placeholder]}>
            {readable ?? t('ui.pickDate')}
          </Text>
        </Pressable>
      )}

      {open && Platform.OS !== 'web' ? (
        <View style={Platform.OS === 'ios' ? styles.iosPicker : undefined}>
          <DateTimePicker
            value={current}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={maximumDate}
            onChange={handleChange}
            locale={language === 'en' ? 'en' : 'ar'}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: {
    gap: 8,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  trigger: {
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: c.tile,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    gap: 10,
  },
  triggerPressed: {
    backgroundColor: c.accentSoft,
  },
  value: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
    flex: 1,
  },
  placeholder: {
    color: c.textMuted,
  },
  iosPicker: {
    backgroundColor: c.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    paddingVertical: 4,
  },
}));
