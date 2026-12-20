import { Pencil, Plus, Users } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Memorial } from '../store/types';
import {themedStyles, colors, fonts, radii, activeTextDirection, activeTextAlign} from '../theme';
import { PressableScale } from './PressableScale';
import { useHeroDark } from './HeroDarkContext';
import { useTranslation } from '../i18n/useTranslation';

interface MemorialSwitcherProps {
  memorials: Memorial[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onEdit: (memorial: Memorial) => void;
  /** Opens the view where every memorial is listed together. */
  onSeeAll?: () => void;
}

/**
 * One row of the people being remembered. It stays quiet: the active name is
 * filled, the rest are outlined, and adding another is a single tap.
 */
export function MemorialSwitcher({
  memorials,
  activeId,
  onSelect,
  onAdd,
  onEdit,
  onSeeAll,
}: MemorialSwitcherProps) {
  const { t } = useTranslation();
  const onDark = useHeroDark();
  if (memorials.length === 0) return null;
  const active = memorials.find((memorial) => memorial.id === activeId) ?? memorials[0];

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {memorials.map((memorial) => {
          const selected = memorial.id === active?.id;
          return (
            <PressableScale
              key={memorial.id}
              onPress={() => onSelect(memorial.id)}
              haptic
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('switcher.choose', { name: memorial.name })}
            >
              <View
                style={[
                  styles.chip,
                  onDark && styles.chipOnDark,
                  selected && (onDark ? styles.chipActiveOnDark : styles.chipActive),
                ]}
              >
                <Text
                  style={[
                    styles.label,
                    onDark && styles.labelOnDark,
                    selected && (onDark ? styles.labelActiveOnDark : styles.labelActive),
                  ]}
                  numberOfLines={1}
                >
                  {memorial.name}
                </Text>
              </View>
            </PressableScale>
          );
        })}

        <PressableScale onPress={onAdd} haptic accessibilityRole="button" accessibilityLabel={t('switcher.addRecord')}>
          <View style={[styles.addChip, onDark && styles.pillOnDark]}>
            <Plus size={14} color={onDark ? colors.onBlock : colors.primary} strokeWidth={2.1} />
            <Text style={[styles.addLabel, onDark && styles.labelOnDark]}>{t('switcher.add')}</Text>
          </View>
        </PressableScale>

        {onSeeAll ? (
          <PressableScale
            onPress={onSeeAll}
            haptic
            accessibilityRole="button"
            accessibilityLabel={t('switcher.seeAll')}
          >
            <View style={[styles.seeAll, onDark && styles.pillOnDark]}>
              <Users size={13} color={onDark ? colors.onBlock : colors.textSecondary} strokeWidth={1.9} />
              <Text style={[styles.seeAllLabel, onDark && styles.labelOnDark]}>
                {t('switcher.seeAll')}
              </Text>
            </View>
          </PressableScale>
        ) : null}
      </ScrollView>

      {active ? (
        <PressableScale
          onPress={() => onEdit(active)}
          accessibilityRole="button"
          accessibilityLabel={t('switcher.edit', { name: active.name })}
          scaleTo={0.94}
        >
          <View style={[styles.editButton, onDark && styles.pillOnDark]}>
            <Pencil size={13} color={onDark ? colors.onBlock : colors.textSecondary} strokeWidth={1.9} />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { gap: 8, paddingHorizontal: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    maxWidth: 160,
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipOnDark: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  chipActiveOnDark: { backgroundColor: c.accent, borderColor: c.accent },
  pillOnDark: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.24)',
  },
  labelOnDark: { color: c.onBlock },
  labelActiveOnDark: { fontFamily: fonts.semibold, color: c.onAccent },
  label: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  labelActive: { fontFamily: fonts.semibold, color: c.white },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  seeAllLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
  },
  addLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.primary,
    textAlign: activeTextAlign(),
    writingDirection: activeTextDirection(),
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
