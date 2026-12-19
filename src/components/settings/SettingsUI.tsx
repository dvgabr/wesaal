import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import {colors, fonts, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import { Card } from '../Card';
import { PressableScale } from '../PressableScale';
import { Toggle } from '../Toggle';

export type SettingsTone = 'neutral' | 'ok' | 'danger';
export type SettingsStatusTone = 'primary' | 'muted' | 'danger';

interface SettingsSectionProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  status?: string;
  statusTone?: SettingsStatusTone;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** One titled card of settings, with the same soft header used everywhere. */
export function SettingsSection({
  icon: Icon,
  title,
  hint,
  status,
  statusTone = 'primary',
  children,
  style,
}: SettingsSectionProps) {
  return (
    <Card style={[styles.section, style]}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Icon size={16} color={colors.primary} strokeWidth={1.8} />
        </View>
        <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
        </View>
        {status ? (
          <View
            style={[
              styles.statusPill,
              statusTone === 'muted' && styles.statusPillMuted,
              statusTone === 'danger' && styles.statusPillDanger,
            ]}
          >
            <Text
              style={[
                styles.statusLabel,
                statusTone === 'muted' && styles.statusLabelMuted,
                statusTone === 'danger' && styles.statusLabelDanger,
              ]}
            >
              {status}
            </Text>
          </View>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

export function SettingsStat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

interface SettingsSwitchRowProps {
  title: string;
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}

export function SettingsSwitchRow({
  title,
  hint,
  value,
  onValueChange,
  accessibilityLabel,
}: SettingsSwitchRowProps) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Toggle value={value} onValueChange={onValueChange} accessibilityLabel={accessibilityLabel} />
    </View>
  );
}

interface SettingsLinkRowProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  onPress: () => void;
  accessibilityLabel?: string;
  tone?: 'primary' | 'danger';
}

/** A whole-row tap target for navigating to another screen or a danger action. */
export function SettingsLinkRow({
  icon: Icon,
  title,
  hint,
  onPress,
  accessibilityLabel,
  tone = 'primary',
}: SettingsLinkRowProps) {
  const danger = tone === 'danger';
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={styles.linkPressable}
    >
      <View style={styles.linkRow}>
        <View style={[styles.linkIcon, danger && styles.linkIconDanger]}>
          <Icon
            size={18}
            color={danger ? colors.danger : colors.primary}
            strokeWidth={1.8}
          />
        </View>
        <View style={styles.linkText}>
          <Text style={[styles.linkTitle, danger && styles.linkTitleDanger]}>{title}</Text>
          {hint ? <Text style={styles.linkHint}>{hint}</Text> : null}
        </View>
        <ChevronLeft size={18} color={colors.textMuted} strokeWidth={1.9} />
      </View>
    </PressableScale>
  );
}

interface SettingsNoteProps {
  icon: LucideIcon;
  text: string;
  tone?: SettingsTone;
}

export function SettingsNote({ icon: Icon, text, tone = 'neutral' }: SettingsNoteProps) {
  const tint =
    tone === 'danger' ? colors.danger : tone === 'ok' ? colors.primary : colors.textMuted;
  return (
    <View style={styles.noteBox}>
      <Icon size={14} color={tint} strokeWidth={1.8} />
      <Text style={[styles.noteText, tone === 'danger' && styles.noteTextDanger]}>{text}</Text>
    </View>
  );
}

const styles = themedStyles((c) => ({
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
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  sectionHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  statusPill: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
  },
  statusPillMuted: { backgroundColor: c.tile, borderColor: c.border },
  statusPillDanger: { backgroundColor: c.tile, borderColor: c.danger },
  statusLabel: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 18,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  statusLabelMuted: { color: c.textMuted, fontFamily: fonts.semibold },
  statusLabelDanger: { color: c.danger },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statValue: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.primary,
    fontVariant: ['tabular-nums'],
    writingDirection: activeTextDirection(),
  },
  statLabel: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  switchText: { flex: 1, gap: 2 },
  rowTitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  rowHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  linkPressable: { width: '100%' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: c.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkIconDanger: { backgroundColor: c.tile },
  linkText: { flex: 1, gap: 1 },
  linkTitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    lineHeight: 23,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  linkTitleDanger: { color: c.danger },
  linkHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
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
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  noteTextDanger: { color: c.danger },
}));
